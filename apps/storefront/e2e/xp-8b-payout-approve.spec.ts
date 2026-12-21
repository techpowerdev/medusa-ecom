import { APIRequestContext, Page } from "@playwright/test"
import crypto from "node:crypto"
import { Client } from "pg"

import { ADMIN_UI_OPTIONS, ADMIN_UI_OPTIONS_TH, adminText, loginAdmin, rowAction } from "./support/admin"
import { createActiveAffiliate, insertDraftPayouts } from "./support/affiliate"
import { createVerifiedPayee } from "./support/affiliate-payee"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { Headers, adminHeaders } from "./support/medusa"
import { XENDIT_MOCK_URL, xenditMockControl } from "./support/xendit"

// XP-8b (spec 12 กฎ 1, 9, 17; AC-386): ตาราง Payouts — แถวคำขอถอน `requested` (method xendit) มี "Approve & transfer"/"Reject"
// และไม่มี Mark paid/Cancel; Approve ยืนยันด้วยกล่องที่บอกยอดสุทธิ + ปลายทางแบบ mask แล้ว POST …/approve ครั้งเดียว (dblclick)
// backend ชี้ Xendit จำลอง (`XENDIT_API_BASE_URL` — ci.yml step "Start Xendit mock") — mock ตอบ 400 = Xendit ปฏิเสธ → toast + แถวยัง requested
// admin ล็อก lng=en; หา element ด้วย data-testid (menuitem ของ ActionMenu และปุ่มของ usePrompt หาด้วย role + ชื่อ — ADR-018)
// เลขบัญชีเป็นเลขปลอม และไม่อยู่ใน title ของ step/ข้อความ expect (กฎ 17)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-8b" },
})

const TRIGGER = "affiliate-payout-row-actions"
const NS = "ecom-affiliate"
const en = (key: string) => adminText("en", NS, key)
const DAY = 24 * 60 * 60 * 1000

/**
 * ข้อมูลรับเงินแบบธนาคาร (เลขปลอม 4 ตัวท้าย 1234) — profile ครบ + verified ผ่าน helper (spec 13 KYC-5c, spec 12 กฎ 42:
 * ทางอนุมัติอ่านบัญชีจาก profile แทนข้อมูลรับเงินเดิมที่แอดมินตั้ง)
 */
async function setBankPayee(request: APIRequestContext, affiliate: { id: string; email: string; password: string }) {
  await createVerifiedPayee(request, affiliate, {
    bank_code: "TH_KKB",
    account_name: "E2E XP8B",
    account_number: `09${crypto.randomInt(1e4).toString().padStart(4, "0")}1234`,
  })
}

/**
 * คำขอถอน `requested` (method xendit) ใส่ตรงใน DB — ทาง portal (XP-4) ต้องเปิดค่าธรรมเนียมกลางของร้านซึ่ง spec อื่น (XP-8a) แก้อยู่
 * ยอด 530 − ค่าธรรมเนียม 15 = สุทธิ 515 (entry_ids ว่าง: ใช้ดู/อนุมัติ/ปฏิเสธเท่านั้น — workflow approve ไม่อ่าน entry)
 */
async function insertRequestedPayout(affiliateId: string) {
  return insertXenditPayout(affiliateId, { status: "requested", amount: "530", fee: "15", periodDays: 30 })
}

/**
 * payout xendit สถานะใดก็ได้ (ยอด/ค่าธรรมเนียมเป็น string ทศนิยม; net = amount − fee คำนวณใน SQL ด้วย numeric)
 * XP-N20: `wht` = snapshot ภาษีหัก ณ ที่จ่าย (กฎ 43d) → net = amount − wht − fee
 */
async function insertXenditPayout(
  affiliateId: string,
  {
    status,
    amount,
    fee,
    periodDays,
    failureCode = null,
    wht,
  }: { status: string; amount: string; fee: string; periodDays: number; failureCode?: string | null; wht?: { rate: string; amount: string } },
) {
  const id = `affpay_e2e${crypto.randomBytes(12).toString("hex").slice(0, 23)}`
  const now = new Date()
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query(
      `insert into affiliate_payout
         (id, affiliate_id, amount, raw_amount, fee, raw_fee, net_amount, raw_net_amount, currency, period_from, period_to,
          status, method, entry_ids, failure_code, paid_at, requested_at, created_at, updated_at)
       values ($1, $2, $3::numeric, jsonb_build_object('value', $3::text, 'precision', 20),
               $4::numeric, jsonb_build_object('value', $4::text, 'precision', 20),
               $3::numeric - $4::numeric, jsonb_build_object('value', ($3::numeric - $4::numeric)::text, 'precision', 20),
               'thb', $5, $6, $7, 'xendit', '{}', $8, case when $7 = 'paid' then $6::timestamptz end, $6, $6, $6)`,
      [id, affiliateId, amount, fee, new Date(now.getTime() - periodDays * DAY), now, status, failureCode],
    )
    if (wht) {
      await db.query(
        `update affiliate_payout
            set wht_rate = $2::numeric, raw_wht_rate = jsonb_build_object('value', $2::text, 'precision', 20),
                wht_amount = $3::numeric, raw_wht_amount = jsonb_build_object('value', $3::text, 'precision', 20),
                net_amount = net_amount - $3::numeric,
                raw_net_amount = jsonb_build_object('value', (net_amount - $3::numeric)::text, 'precision', 20)
          where id = $1`,
        [id, wht.rate, wht.amount],
      )
    }
  } finally {
    await db.end()
  }
  return id
}

/**
 * XP-N4 (train #866): ความกว้างของคอลัมน์ Period/Paid at ขึ้นกับวันเวลาที่ render — ตรึงเป็นข้อความที่ยาวที่สุดแบบ deterministic
 * (เวลาเครื่อง admin = Asia/Bangkok — ADMIN_UI_OPTIONS): งวด "Nov 28, 2026 – Dec 28, 2026", paid_at "Dec 28, 2026 10:58 PM" (วันสองหลัก, ชั่วโมงสองหลัก)
 */
const WORST_PERIOD_FROM = new Date("2026-11-28T00:00:00+07:00")
const WORST_PERIOD_TO = new Date("2026-12-28T00:00:00+07:00")
const WORST_PAID_AT = new Date("2026-12-28T22:58:00+07:00")

async function pinWorstCaseDates(ids: string[]) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query(
      `update affiliate_payout set period_from = $2, period_to = $3, paid_at = case when status = 'paid' then $4::timestamptz end
       where id = any($1)`,
      [ids, WORST_PERIOD_FROM, WORST_PERIOD_TO, WORST_PAID_AT],
    )
  } finally {
    await db.end()
  }
}

async function deletePayouts(ids: string[]) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query(`delete from affiliate_payout where id = any($1)`, [ids])
  } finally {
    await db.end()
  }
}

async function payoutOf(request: APIRequestContext, admin: Headers, id: string) {
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/payouts/${id}`, { headers: admin })
  expect(res.status()).toBe(200)
  return (await res.json()).payout as { status: string; destination: Record<string, unknown> | null }
}

async function openPayouts(page: Page) {
  await loginAdmin(page)
  await page.goto(`${BACKEND_URL}/app/affiliate?tab=payouts`)
  await expect(page.getByTestId("affiliate-payouts-table").locator("tbody tr").first()).toBeVisible({ timeout: 30_000 })
}

/** XP-N8 (กฎ 30): request ของ browser ที่ path ขึ้นต้นด้วย prefix (นับเฉพาะช่วงที่ active — prompt อนุมัติต้องไม่ดึงข้อมูลบัญชีเต็ม) */
function watchRequests(page: Page, prefix: string) {
  const seen: string[] = []
  const state = { active: false }
  page.on("request", (req) => {
    const path = new URL(req.url()).pathname
    if (state.active && path.startsWith(prefix)) seen.push(path)
  })
  return { seen, state }
}

/** POST ไปยัง path ของ payout นี้ (นับ request จริงของ browser) */
function countPosts(page: Page, path: string) {
  const posts: string[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === path) posts.push(path)
  })
  return posts
}

test.beforeAll(() => {
  expect(XENDIT_MOCK_URL, "ต้องตั้ง XENDIT_API_BASE_URL (Xendit จำลอง — ci.yml)").toBeTruthy()
})

test("AC-386: แถว requested มี Approve & transfer/Reject ไม่มี Mark paid; ยกเลิกกล่อง = ไม่มี request; ยืนยัน (dblclick) = POST 1 ครั้ง → processing โดยไม่ reload", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const affiliate = await createActiveAffiliate(request, admin, { prefix: "e2e-xp8b" })
  await setBankPayee(request, affiliate)
  const payoutId = await insertRequestedPayout(affiliate.id)
  const [draftId] = await insertDraftPayouts(affiliate.id, 1, new Date(Date.now() - 1000))
  const approvePath = `/admin/affiliate/payouts/${payoutId}/approve`
  const posts = countPosts(page, approvePath)
  const affiliateReads = watchRequests(page, "/admin/affiliate/affiliates/")
  const table = page.getByTestId("affiliate-payouts-table")
  const row = (id: string) => table.getByRole("row").filter({ hasText: id })
  const dialog = page.getByRole("alertdialog")

  await step("แถว requested: สถานะ requested, method Xendit, fee/net และเมนูมี Approve & transfer + Reject ไม่มี Mark paid/Cancel", async () => {
    await openPayouts(page)
    await expect(row(payoutId).getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.requested"))
    await expect(row(payoutId).getByTestId("affiliate-payout-method")).toHaveText(en("payouts.method.xendit"))
    await expect(row(payoutId).getByTestId("affiliate-payout-fee")).toContainText("15.00")
    await expect(row(payoutId).getByTestId("affiliate-payout-net")).toContainText("515.00")
    // XP-N6 (กฎ 27c, AC-396): ป้าย Fee/Net เป็น sr-only นำหน้าค่า (ความกว้างที่เห็นเท่าเดิม — D1 ด้านล่างยังตรวจไม่ล้น)
    await expect(row(payoutId).getByTestId("affiliate-payout-fee").locator(".sr-only")).toHaveText(en("payouts.columns.fee"))
    await expect(row(payoutId).getByTestId("affiliate-payout-net").locator(".sr-only")).toHaveText(en("payouts.columns.net"))
    // N1 (qa #870): Chrome ใช้ title เป็นชื่อของ span → screen reader อ่านซ้ำกับ sr-only; role="presentation" ตัด node นั้นออกจาก a11y tree
    // แต่คง title ไว้ให้ tooltip ค่าเต็มของบรรทัดที่ถูกตัด (D1 ด้านล่างยังตรวจ title)
    for (const id of ["affiliate-payout-fee", "affiliate-payout-net"]) {
      await expect(row(payoutId).getByTestId(id)).toHaveAttribute("role", "presentation")
    }
    // XP-N8 (AC-401, XP-N6 N1): a11y tree ของบรรทัดย่อยมีป้าย en + ค่าเพียงครั้งเดียว (ไม่ซ้ำจาก title)
    await expect(row(payoutId).getByTestId("affiliate-payout-fee")).toMatchAriaSnapshot(
      `- text: ${en("payouts.columns.fee")} −฿15.00`,
    )
    await expect(row(payoutId).getByTestId("affiliate-payout-net")).toMatchAriaSnapshot(
      `- text: ${en("payouts.columns.net")} ฿515.00`,
    )
    await expect(row(draftId).getByTestId("affiliate-payout-method")).toHaveText(en("payouts.method.manual"))
    await expect(row(draftId).getByTestId("affiliate-payout-net")).toHaveCount(0)
    await rowAction(row(payoutId), TRIGGER, en("payouts.approve"))
    const menu = page.getByRole("menu")
    await expect(menu.getByRole("menuitem", { name: en("payouts.approve"), exact: true })).toBeVisible()
    await expect(menu.getByRole("menuitem", { name: en("payouts.reject"), exact: true })).toBeVisible()
    await expect(menu.getByRole("menuitem", { name: en("payouts.markPaid"), exact: true })).toHaveCount(0)
    await expect(menu.getByRole("menuitem", { name: "Cancel", exact: true })).toHaveCount(0)
    await evidence("01-requested-row-menu")
    await page.keyboard.press("Escape")
    await expect(menu).toBeHidden()
  })

  await step("แถว draft (manual) ยังมี Mark paid/Cancel และไม่มี Approve", async () => {
    await rowAction(row(draftId), TRIGGER, en("payouts.markPaid"))
    const menu = page.getByRole("menu")
    await expect(menu.getByRole("menuitem", { name: en("payouts.markPaid"), exact: true })).toBeVisible()
    await expect(menu.getByRole("menuitem", { name: "Cancel", exact: true })).toBeVisible()
    await expect(menu.getByRole("menuitem", { name: en("payouts.approve"), exact: true })).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(menu).toBeHidden()
  })

  await step("Approve → กล่องยืนยันแสดงยอดสุทธิและปลายทางแบบ mask (4 ตัวท้าย) → Keep requested = ไม่มี request", async () => {
    // AC-401 (กฎ 30): ตลอด step นี้ไม่มี request ไป /admin/affiliate/affiliates/ (ปลายทาง mask มาจาก GET payout)
    affiliateReads.state.active = true
    await (await rowAction(row(payoutId), TRIGGER, en("payouts.approve"))).click()
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("515")
    await expect(dialog).toContainText("Kasikornbank •••• 1234")
    // AC-408 (XP-N10 กฎ 34): "••••" กับ 4 ตัวท้ายคั่นด้วย U+00A0 — อ่าน textContent ตรง (toContainText normalize whitespace)
    expect(await dialog.evaluate((el) => el.textContent ?? "")).toContain(`••••${String.fromCharCode(0xa0)}1234`)
    // เลขเต็มไม่อยู่ในกล่อง (กฎ 17) — มีเลขเกิน 4 ตัวติดกันไม่ได้นอกจากยอดเงิน
    expect(await dialog.textContent()).not.toMatch(/\d{6,}/)
    await page.waitForTimeout(300) // ให้ animation ของกล่องจบก่อนถ่าย evidence
    await evidence("02-approve-prompt")
    await dialog.getByRole("button", { name: en("approvePrompt.cancel") }).click()
    await expect(dialog).toBeHidden()
    await page.waitForTimeout(500)
    expect(posts).toHaveLength(0)
    affiliateReads.state.active = false
    expect(affiliateReads.seen).toEqual([])
  })

  await step("Approve → ยืนยันด้วย dblclick → POST approve 1 ครั้ง แถวเป็น processing โดยไม่ reload", async () => {
    await page.evaluate(() => ((window as unknown as { __xp8b: boolean }).__xp8b = true))
    await (await rowAction(row(payoutId), TRIGGER, en("payouts.approve"))).click()
    await dialog.getByRole("button", { name: en("approvePrompt.confirm") }).dblclick()
    await expect(row(payoutId).getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.processing"), {
      timeout: 30_000,
    })
    await expect(row(payoutId).getByTestId(TRIGGER)).toHaveCount(0)
    expect(posts).toHaveLength(1)
    expect(await page.evaluate(() => (window as unknown as { __xp8b?: boolean }).__xp8b)).toBe(true)
    const payout = await payoutOf(request, admin, payoutId)
    expect(payout.status).toBe("processing")
    expect(payout.destination?.account_last4).toBe("1234")
    expect(payout.destination).not.toHaveProperty("account_number")
    await evidence("03-approved-processing")
  })
})

test("AC-386: Reject + เหตุผล → แถว rejected; เหตุผลเกิน 500 ตัว = error และไม่มี request", async ({ page, request, step, evidence }) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const affiliate = await createActiveAffiliate(request, admin, { prefix: "e2e-xp8b" })
  await setBankPayee(request, affiliate)
  const payoutId = await insertRequestedPayout(affiliate.id)
  const rejectPath = `/admin/affiliate/payouts/${payoutId}/reject`
  const bodies: unknown[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === rejectPath) bodies.push(req.postDataJSON())
  })
  const row = page.getByTestId("affiliate-payouts-table").getByRole("row").filter({ hasText: payoutId })
  const dialog = page.getByRole("alertdialog")

  await step("Reject → ใส่เหตุผล 501 ตัว → error ใต้ช่องและไม่มี request", async () => {
    await openPayouts(page)
    await (await rowAction(row, TRIGGER, en("payouts.reject"))).click()
    await expect(dialog).toBeVisible()
    await dialog.getByTestId("affiliate-payout-reject-reason").fill("ก".repeat(501))
    await dialog.getByTestId("affiliate-payout-reject-confirm").click()
    await expect(dialog.getByTestId("affiliate-payout-reject-error")).toHaveText(
      en("rejectPrompt.errors.tooLong").replace("{{max}}", "500"),
    )
    expect(bodies).toHaveLength(0)
  })

  await step("ใส่เหตุผล บัญชีปิด แล้วยืนยัน (dblclick) → POST 1 ครั้ง และแถวเป็น rejected โดยไม่ reload", async () => {
    await dialog.getByTestId("affiliate-payout-reject-reason").fill("บัญชีปิด")
    await evidence("04-reject-prompt")
    await dialog.getByTestId("affiliate-payout-reject-confirm").dblclick()
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.rejected"), { timeout: 30_000 })
    await expect(row.getByTestId(TRIGGER)).toHaveCount(0)
    expect(bodies).toEqual([{ reason: "บัญชีปิด" }])
    await evidence("05-rejected")
  })
})

test("AC-386: Xendit (mock) ตอบ 400 → toast ข้อความตามรหัส XENDIT_PAYOUT_REJECTED และแถวยัง requested", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const affiliate = await createActiveAffiliate(request, admin, { prefix: "e2e-xp8b" })
  await setBankPayee(request, affiliate)
  const payoutId = await insertRequestedPayout(affiliate.id)
  const row = page.getByTestId("affiliate-payouts-table").getByRole("row").filter({ hasText: payoutId })
  const dialog = page.getByRole("alertdialog")
  // ข้อความที่คาดสร้างจาก i18n + error_code ของ mock (ไม่ใช่ข้อความดิบของ API — CORE-83 D1)
  const expected = en("payouts.errors.xenditRejected").replace("{{code}}", "API_VALIDATION_ERROR")
  const raw = "Xendit rejected the payout: API_VALIDATION_ERROR"
  expect(expected).not.toBe(raw)

  await step("mock ตั้งให้ create ถัดไปตอบ 400 → Approve → ยืนยัน → toast error และแถวยัง requested พร้อมเมนู", async () => {
    await openPayouts(page)
    await (await rowAction(row, TRIGGER, en("payouts.approve"))).click()
    await expect(dialog).toBeVisible()
    await xenditMockControl("/fail-next", { when: "before", status: 400, on: "create" })
    await dialog.getByRole("button", { name: en("approvePrompt.confirm") }).click()
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: expected })).toBeVisible({ timeout: 30_000 })
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: raw })).toHaveCount(0)
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.requested"))
    await expect(row.getByTestId(TRIGGER)).toHaveCount(1)
    expect((await payoutOf(request, admin, payoutId)).status).toBe("requested")
    await evidence("06-xendit-rejected-toast")
  })

  await step("affiliate ที่ไม่มีข้อมูลรับเงินพร้อมโอน → Approve แสดง toast และไม่เปิดกล่อง/ไม่มี request", async () => {
    const bare = await createActiveAffiliate(request, admin, { prefix: "e2e-xp8b" })
    const bareId = await insertRequestedPayout(bare.id)
    const posts = countPosts(page, `/admin/affiliate/payouts/${bareId}/approve`)
    await page.reload()
    const bareRow = page.getByTestId("affiliate-payouts-table").getByRole("row").filter({ hasText: bareId })
    await (await rowAction(bareRow, TRIGGER, en("payouts.approve"))).click()
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: en("payouts.errors.payoutInfoRequired") })).toBeVisible()
    await expect(dialog).toHaveCount(0)
    expect(posts).toHaveLength(0)
  })
})

// XP-N14 (spec 12 กฎ 37d–e, AC-414): approve เกินเพดานของปลายทาง (เพดานเดียว — กฎ 41c) → toast ข้อความ i18n ที่แทรกเพดาน และแถวยัง requested
test.describe("XP-N14 เพดานตามปลายทาง", () => {
  test.use({ evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-N14" } })

  // XP-N18 (กฎ 41f): ไม่มีปลายทาง PromptPay แล้ว — คำขอสุทธิเกินเพดานเดียว 700,000 ของบัญชีธนาคาร
  test("AC-414/AC-427: คำขอสุทธิ ฿1,000,000 ปลายทางธนาคาร → Approve → toast เกินเพดาน และแถวยัง requested", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const affiliate = await createActiveAffiliate(request, admin, { prefix: "e2e-xp8b" })
    await setBankPayee(request, affiliate)
    const payoutId = await insertXenditPayout(affiliate.id, { status: "requested", amount: "1000015", fee: "15", periodDays: 30 })
    const row = page.getByTestId("affiliate-payouts-table").getByRole("row").filter({ hasText: payoutId })
    const dialog = page.getByRole("alertdialog")
    const posts = countPosts(page, `/admin/affiliate/payouts/${payoutId}/approve`)
    const raw = "Net amount exceeds the transfer limit of this destination: 700000"

    await step("Approve → ยืนยัน → toast เกินเพดาน, แถวยัง requested, ไม่ส่งคำสั่งโอน", async () => {
      await openPayouts(page)
      // ข้อความที่คาดสร้างจาก i18n + เพดานธนาคาร (ไม่ใช่ข้อความดิบของ API — CORE-83 D1); XP-N15 (AC-415): เพดานจัดรูปแบบแบบ
      // getLocaleAmount ของ dashboard (Intl locale ของ browser, narrowSymbol) — ตัวเดียวกับเงินในตาราง Payouts ไม่ใช่ "700000" ดิบ
      const maximum = await page.evaluate(() =>
        new Intl.NumberFormat([], { style: "currency", currencyDisplay: "narrowSymbol", currency: "thb" }).format(700000)
      )
      expect(maximum).not.toContain("700000")
      const expected = en("payouts.errors.aboveMaximum").replace("{{amount}}", maximum)
      expect(expected).not.toBe(raw)
      await (await rowAction(row, TRIGGER, en("payouts.approve"))).click()
      await expect(dialog).toBeVisible()
      await dialog.getByRole("button", { name: en("approvePrompt.confirm") }).click()
      await expect(page.locator("[data-sonner-toast]").filter({ hasText: expected })).toBeVisible({ timeout: 30_000 })
      await expect(page.locator("[data-sonner-toast]").filter({ hasText: raw })).toHaveCount(0)
      await expect(page.locator("[data-sonner-toast]").filter({ hasText: "700000" })).toHaveCount(0)
      await expect(row.getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.requested"))
      expect(posts).toHaveLength(1)
      const payout = await payoutOf(request, admin, payoutId)
      expect(payout.status).toBe("requested")
      expect(payout.destination).toBeNull()
      await evidence("01-above-maximum-toast")
    })
  })
})

// D1 (qa XP-8b, spec 08 กฎ 45 / AC-46, AC-50; owner 2026-12-19 ใช้บรรทัดย่อยแทนคอลัมน์): ยอด 5–6 หลักทุกสถานะของ xendit
// + งวด 45 วัน + failure_code ยาว ต้องไม่ทำตาราง Payouts ล้นแนวนอนที่ 1280 ทั้ง en และ th (บรรทัดย่อยไม่ขยายคอลัมน์)
for (const lng of ["en", "th"] as const) {
  test.describe(`D1 ${lng}`, () => {
    test.use({ ...(lng === "en" ? ADMIN_UI_OPTIONS : ADMIN_UI_OPTIONS_TH), viewport: { width: 1280, height: 800 } })

    test(`AC-386: ยอด 5–6 หลักทุกสถานะ (${lng}) — ตาราง Payouts ไม่ล้นแนวนอนที่ 1280 และบรรทัดย่อยมีค่าเต็มใน title`, async ({
      page,
      request,
      step,
      evidence,
    }) => {
      test.setTimeout(120_000)
      const admin = await adminHeaders(request)
      // คอลัมน์อื่นเต็มเพดานด้วย: ชื่อ affiliate ยาว (ตัดที่ 126px), reference ยาว (124px), งวด/paid_at ข้อความยาวสุด (pinWorstCaseDates)
      const affiliate = await createActiveAffiliate(request, admin, {
        prefix: "e2e-xp8b",
        // spec 13 กฎ 2: ชื่อ/นามสกุลห้ามมีตัวเลข ช่องละ ≤ 50 — ชื่อรวมยาวกว่าเพดานคอลัมน์ 126px เหมือนเดิม
        firstName: "Xpeightb",
        lastName: "Longname".repeat(6),
      })
      const ids: string[] = await insertDraftPayouts(affiliate.id, 1, new Date(Date.now() - 60_000), {
        reference: `XP8B-${"REF".repeat(30)}`,
        periodDays: 45,
      })
      for (const [status, amount, failureCode] of [
        ["requested", "123456.78", null],
        ["processing", "98765.43", null],
        ["failed", "12345.50", "TEMPORARY_TRANSFER_ERROR"],
        ["paid", "888888.88", null],
        ["rejected", "10000.00", null],
        ["reversed", "77777.77", null],
      ] as const) {
        ids.push(await insertXenditPayout(affiliate.id, { status, amount, fee: "15.5", periodDays: 45, failureCode }))
      }
      await pinWorstCaseDates(ids)
      try {
        const table = page.getByTestId("affiliate-payouts-table")
        await step("เปิดแท็บ Payouts — แถวของ test อยู่หน้าแรก", async () => {
          await openPayouts(page)
          for (const id of ids) await expect(table.getByRole("row").filter({ hasText: id })).toBeVisible()
        })

        await step("ตารางไม่ล้นแนวนอน (scrollWidth ≤ clientWidth + 1 ของกล่องเลื่อน DataTable)", async () => {
          const o = await table.evaluate((el) => {
            let box: HTMLElement | null = el.querySelector("table")?.parentElement ?? null
            for (; box && box !== el; box = box.parentElement) {
              if (["auto", "scroll"].includes(getComputedStyle(box).overflowX)) break
            }
            return box && box !== el ? { scrollWidth: box.scrollWidth, clientWidth: box.clientWidth } : null
          })
          expect(o, "กล่องเลื่อนของ DataTable").not.toBeNull()
          expect(o!.scrollWidth, JSON.stringify(o)).toBeLessThanOrEqual(o!.clientWidth + 1)
        })

        // XP-N4 (train #866): ผ่านในเครื่องแต่ล้นใน CI 2px — font ของ Linux runner กว้างกว่า macOS จึงต้องมีที่ว่างเหลือ ไม่ใช่แค่พอดี
        // วัดความกว้างขั้นต่ำ (table `width: min-content`) ต้องเหลือ ≥ 32px จากกล่อง (ก่อนแก้: en 1045 > 1036; หลังแก้ ~959)
        await step("ความกว้างขั้นต่ำของตารางเหลือที่ว่าง ≥ 32px จากกล่อง (เผื่อ font ต่างเครื่อง)", async () => {
          const m = await table.evaluate((el) => {
            const t = el.querySelector("table") as HTMLTableElement
            const prev = t.style.width
            t.style.width = "min-content"
            const min = t.getBoundingClientRect().width
            t.style.width = prev
            let box: HTMLElement | null = t.parentElement
            for (; box && box !== el; box = box.parentElement) {
              if (["auto", "scroll"].includes(getComputedStyle(box).overflowX)) break
            }
            return { min: Math.ceil(min), box: (box && box !== el ? box : el).clientWidth }
          })
          expect(m.min, JSON.stringify(m)).toBeLessThanOrEqual(m.box - 32)
        })

        await step("ค่าเต็มของบรรทัดย่อยอยู่ใน title (แม้ถูกตัด)", async () => {
          const row = table.getByRole("row").filter({ hasText: ids[1] })
          await expect(row.getByTestId("affiliate-payout-net")).toHaveAttribute("title", /123,441\.28/)
          await expect(row.getByTestId("affiliate-payout-fee")).toHaveAttribute("title", /15\.50/)
          const failed = table.getByRole("row").filter({ hasText: ids[3] })
          await expect(failed.getByTestId("affiliate-payout-failure-code")).toHaveAttribute("title", "TEMPORARY_TRANSFER_ERROR")
          await evidence(`07-five-digit-amounts-${lng}-1280`)
        })
      } finally {
        await deletePayouts(ids)
      }
    })
  })
}

// XP-N20 (spec 12 กฎ 43f, AC-440): บรรทัดย่อยภาษีหัก ณ ที่จ่ายใต้ยอด (แบบ fee) ในตาราง Payouts และใน prompt Approve/Mark paid
// ยอด 123,456.78 อัตรา 3% → ภาษี 3,703.70 (ปัดลงสตางค์ — snapshot ใส่ตรงใน DB แบบ payout อื่นของไฟล์นี้), ค่าธรรมเนียม 15.50 → สุทธิ 119,737.58
test("AC-440: บรรทัดย่อยภาษีใต้ยอดในตาราง Payouts + prompt Approve/Mark paid แสดงภาษีและยอดสุทธิ; ตารางไม่ล้นที่ 1280", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const affiliate = await createActiveAffiliate(request, admin, { prefix: "e2e-xp8b" })
  await setBankPayee(request, affiliate)
  const payoutId = await insertXenditPayout(affiliate.id, {
    status: "requested",
    amount: "123456.78",
    fee: "15.5",
    periodDays: 45,
    wht: { rate: "3", amount: "3703.70" },
  })
  const [draftId] = await insertDraftPayouts(affiliate.id, 1, new Date(Date.now() - 1000))
  // draft manual หลัง XP-N19 มี snapshot ภาษี + net = amount − wht (กฎ 43b) — ตั้งยอด ฿1,234.56 คงที่ใน DB
  // แล้วคาดค่าจากสูตรกฎ 43b (คิดเป็นสตางค์: ภาษี = floor(123456 × 3 / 100) = 3703 → ฿37.03, สุทธิ = 123456 − 3703 → ฿1,197.53) ไม่อ่านจาก API
  const DRAFT_SATANG = 123456
  const draftWhtSatang = Math.floor((DRAFT_SATANG * 3) / 100)
  const draftNetSatang = DRAFT_SATANG - draftWhtSatang
  const toBaht = (satang: number) => (satang / 100).toFixed(2)
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query(
      `update affiliate_payout
          set amount = $2::numeric, raw_amount = jsonb_build_object('value', $2::text, 'precision', 20),
              wht_rate = 3, raw_wht_rate = jsonb_build_object('value', '3', 'precision', 20),
              wht_amount = $3::numeric, raw_wht_amount = jsonb_build_object('value', $3::text, 'precision', 20),
              net_amount = $4::numeric, raw_net_amount = jsonb_build_object('value', $4::text, 'precision', 20)
        where id = $1`,
      [draftId, toBaht(DRAFT_SATANG), toBaht(draftWhtSatang), toBaht(draftNetSatang)],
    )
  } finally {
    await db.end()
  }
  const ids = [payoutId, draftId]
  const posts = countPosts(page, `/admin/affiliate/payouts/${payoutId}/approve`)
  const table = page.getByTestId("affiliate-payouts-table")
  const row = (id: string) => table.getByRole("row").filter({ hasText: id })
  const dialog = page.getByRole("alertdialog")
  const label = en("payouts.withholding").replace("{{rate}}", "3")

  try {
    await step("แถว xendit: บรรทัดย่อยภาษี −฿3,703.70 อยู่ก่อน fee/net (ป้าย sr-only + ค่าเต็มใน title), สุทธิ ฿119,737.58", async () => {
      await openPayouts(page)
      const wht = row(payoutId).getByTestId("affiliate-payout-wht")
      await expect(wht).toContainText("3,703.70")
      await expect(wht.locator(".sr-only")).toHaveText(label)
      await expect(wht).toHaveAttribute("title", `${label} ฿3,703.70`)
      await expect(wht).toHaveAttribute("role", "presentation")
      await expect(row(payoutId).getByTestId("affiliate-payout-net")).toContainText("119,737.58")
      const order = await row(payoutId).evaluate((el) =>
        Array.from(el.querySelectorAll("[data-testid^='affiliate-payout-']")).map((n) => n.getAttribute("data-testid")),
      )
      expect(order.filter((id) => ["affiliate-payout-wht", "affiliate-payout-fee", "affiliate-payout-net"].includes(id!))).toEqual([
        "affiliate-payout-wht",
        "affiliate-payout-fee",
        "affiliate-payout-net",
      ])
      // manual draft ก็มีบรรทัดภาษี + net (กฎ 43b)
      await expect(row(draftId).getByTestId("affiliate-payout-wht")).toBeVisible()
      await expect(row(draftId).getByTestId("affiliate-payout-net")).toBeVisible()
      await evidence("08-wht-sub-lines")
    })

    await step("ตารางไม่ล้นแนวนอนที่ 1280 (AC-46/50)", async () => {
      const o = await table.evaluate((el) => {
        let box: HTMLElement | null = el.querySelector("table")?.parentElement ?? null
        for (; box && box !== el; box = box.parentElement) {
          if (["auto", "scroll"].includes(getComputedStyle(box).overflowX)) break
        }
        return box && box !== el ? { scrollWidth: box.scrollWidth, clientWidth: box.clientWidth } : null
      })
      expect(o, "กล่องเลื่อนของ DataTable").not.toBeNull()
      expect(o!.scrollWidth, JSON.stringify(o)).toBeLessThanOrEqual(o!.clientWidth + 1)
    })

    await step("Approve → กล่องยืนยันมียอดสุทธิ + ภาษี 3% ฿3,703.70 จากยอด ฿123,456.78 → Keep requested = ไม่มี request", async () => {
      await (await rowAction(row(payoutId), TRIGGER, en("payouts.approve"))).click()
      await expect(dialog).toBeVisible()
      await expect(dialog).toContainText("119,737.58")
      await expect(dialog).toContainText("3%")
      await expect(dialog).toContainText("3,703.70")
      await expect(dialog).toContainText("123,456.78")
      await page.waitForTimeout(300)
      await evidence("09-wht-approve-prompt")
      await dialog.getByRole("button", { name: en("approvePrompt.cancel") }).click()
      await expect(dialog).toBeHidden()
      expect(posts).toHaveLength(0)
    })

    await step("Mark paid ของ draft → กล่องมียอดสุทธิและบรรทัดภาษี → ปิดโดยไม่ยืนยัน", async () => {
      await (await rowAction(row(draftId), TRIGGER, en("payouts.markPaid"))).click()
      await expect(dialog).toBeVisible()
      const wht = dialog.getByTestId("affiliate-payout-mark-paid-wht")
      await expect(wht).toContainText("3%")
      // ค่าที่คาดจากสูตร (สตางค์) ด้านบน — ภาษี ฿37.03, ยอดก่อนหัก ฿1,234.56, ยอดที่โอนจริง (สุทธิ) ฿1,197.53 ใน description
      expect([toBaht(draftWhtSatang), toBaht(draftNetSatang)]).toEqual(["37.03", "1197.53"])
      await expect(wht).toContainText("฿37.03")
      await expect(wht).toContainText("฿1,234.56")
      await expect(dialog).toContainText("฿1,197.53")
      await dialog.getByTestId("affiliate-payout-mark-paid-dismiss").click()
      await expect(dialog).toBeHidden()
    })
  } finally {
    await deletePayouts(ids)
  }
})
