import { APIRequestContext, Page } from "@playwright/test"
import crypto from "node:crypto"
import { Client } from "pg"

import { ADMIN_UI_OPTIONS, adminText, loginAdmin, rowAction } from "./support/admin"
import { createActiveAffiliate, insertDraftPayouts } from "./support/affiliate"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { Headers, adminHeaders } from "./support/medusa"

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

const XENDIT_MOCK_URL = process.env.XENDIT_API_BASE_URL
const TRIGGER = "affiliate-payout-row-actions"
const NS = "ecom-affiliate"
const en = (key: string) => adminText("en", NS, key)
const DAY = 24 * 60 * 60 * 1000

/** ข้อมูลรับเงินแบบธนาคาร (เลขปลอม 4 ตัวท้าย 1234) — admin API (XP-8a) */
async function setBankPayoutInfo(request: APIRequestContext, admin: Headers, affiliateId: string) {
  const res = await request.post(`${BACKEND_URL}/admin/affiliate/affiliates/${affiliateId}`, {
    headers: admin,
    data: {
      payout_info: {
        bank_name: "Kasikornbank",
        account_name: "E2E XP8B",
        account_number: `09${crypto.randomInt(1e4).toString().padStart(4, "0")}1234`,
        account_type: "BANK_ACCOUNT",
        bank_code: "TH_KBANK",
      },
    },
  })
  expect(res.status(), "ตั้งข้อมูลรับเงิน").toBe(200)
}

/**
 * คำขอถอน `requested` (method xendit) ใส่ตรงใน DB — ทาง portal (XP-4) ต้องเปิดค่าธรรมเนียมกลางของร้านซึ่ง spec อื่น (XP-8a) แก้อยู่
 * ยอด 530 − ค่าธรรมเนียม 15 = สุทธิ 515 (entry_ids ว่าง: ใช้ดู/อนุมัติ/ปฏิเสธเท่านั้น — workflow approve ไม่อ่าน entry)
 */
async function insertRequestedPayout(affiliateId: string) {
  const id = `affpay_e2e${crypto.randomBytes(12).toString("hex").slice(0, 23)}`
  const raw = (value: string) => JSON.stringify({ value, precision: 20 })
  const now = new Date()
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query(
      `insert into affiliate_payout
         (id, affiliate_id, amount, raw_amount, fee, raw_fee, net_amount, raw_net_amount, currency, period_from, period_to,
          status, method, entry_ids, requested_at, created_at, updated_at)
       values ($1, $2, 530, $3, 15, $4, 515, $5, 'thb', $6, $7, 'requested', 'xendit', '{}', $7, $7, $7)`,
      [id, affiliateId, raw("530"), raw("15"), raw("515"), new Date(now.getTime() - 30 * DAY), now],
    )
  } finally {
    await db.end()
  }
  return id
}

async function mockControl(path: string, body: unknown) {
  const res = await fetch(`${XENDIT_MOCK_URL}/__control${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
  expect(res.status, `xendit mock ${path}`).toBe(200)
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
  await setBankPayoutInfo(request, admin, affiliate.id)
  const payoutId = await insertRequestedPayout(affiliate.id)
  const [draftId] = await insertDraftPayouts(affiliate.id, 1, new Date(Date.now() - 1000))
  const approvePath = `/admin/affiliate/payouts/${payoutId}/approve`
  const posts = countPosts(page, approvePath)
  const table = page.getByTestId("affiliate-payouts-table")
  const row = (id: string) => table.getByRole("row").filter({ hasText: id })
  const dialog = page.getByRole("alertdialog")

  await step("แถว requested: สถานะ requested, method Xendit, fee/net และเมนูมี Approve & transfer + Reject ไม่มี Mark paid/Cancel", async () => {
    await openPayouts(page)
    await expect(row(payoutId).getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.requested"))
    await expect(row(payoutId).getByTestId("affiliate-payout-method")).toHaveText(en("payouts.method.xendit"))
    await expect(row(payoutId).getByTestId("affiliate-payout-fee")).toContainText("15.00")
    await expect(row(payoutId).getByTestId("affiliate-payout-net")).toContainText("515.00")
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
    await (await rowAction(row(payoutId), TRIGGER, en("payouts.approve"))).click()
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("515")
    await expect(dialog).toContainText("Kasikornbank •••• 1234")
    // เลขเต็มไม่อยู่ในกล่อง (กฎ 17) — มีเลขเกิน 4 ตัวติดกันไม่ได้นอกจากยอดเงิน
    expect(await dialog.textContent()).not.toMatch(/\d{6,}/)
    await page.waitForTimeout(300) // ให้ animation ของกล่องจบก่อนถ่าย evidence
    await evidence("02-approve-prompt")
    await dialog.getByRole("button", { name: en("approvePrompt.cancel") }).click()
    await expect(dialog).toBeHidden()
    await page.waitForTimeout(500)
    expect(posts).toHaveLength(0)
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
  await setBankPayoutInfo(request, admin, affiliate.id)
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
  await setBankPayoutInfo(request, admin, affiliate.id)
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
    await mockControl("/fail-next", { when: "before", status: 400, on: "create" })
    await dialog.getByRole("button", { name: en("approvePrompt.confirm") }).click()
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: expected })).toBeVisible({ timeout: 30_000 })
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: raw })).toHaveCount(0)
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText(en("payouts.status.requested"))
    await expect(row.getByTestId(TRIGGER)).toHaveCount(1)
    expect((await payoutOf(request, admin, payoutId)).status).toBe("requested")
    await evidence("06-xendit-rejected-toast")
  })
})
