import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"

import { ADMIN_UI_OPTIONS, adminText, animationsSettled, loginAdmin, rowAction } from "./support/admin"
import { affiliateRegisterBody } from "./support/affiliate"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { Headers, adminHeaders } from "./support/medusa"

// XP-8a (spec 12 กฎ 7, 22, AC-385): admin ตั้งค่าธรรมเนียมถอน (ส่วน "Withdrawal fee" เหนือตาราง Payouts) และ drawer ข้อมูลรับเงิน
// ที่มี bank code (บัญชีธนาคารอย่างเดียว — ไม่มีช่องประเภทบัญชี, กฎ 41 XP-N18) — ตรวจรูปแบบก่อนส่ง (ไม่ผ่าน = ไม่มี request), dblclick Save = 1 request
// admin ล็อก lng=en; หา element ด้วย data-testid (menuitem ของ ActionMenu หาด้วย role + ชื่อ — ADR-018)
// เลขบัญชีในไฟล์นี้เป็นเลขปลอม และไม่อยู่ใน title ของ step (กฎ 17)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-8a" },
})

const SETTINGS_PATH = "/admin/affiliate/settings"
const en = (key: string) => adminText("en", "ecom-affiliate", key)

async function createActiveAffiliate(request: APIRequestContext, admin: Headers) {
  const code = `e2e-xp8a-${Date.now().toString(36)}${crypto.randomInt(1e6)}`
  const reg = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass/register`, {
    data: { email: `${code}@example.com`, password: crypto.randomBytes(12).toString("hex") },
  })
  expect(reg.status(), "affiliate auth register").toBe(200)
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await reg.json()).token}` },
    data: await affiliateRegisterBody(request, code),
  })
  expect(created.status(), "affiliate register").toBe(200)
  const { affiliate } = await created.json()
  const approved = await request.post(`${BACKEND_URL}/admin/affiliate/affiliates/${affiliate.id}`, {
    headers: admin,
    data: { status: "active" },
  })
  expect(approved.status(), "approve affiliate").toBe(200)
  return affiliate as { id: string; code: string }
}

async function payoutInfoOf(request: APIRequestContext, admin: Headers, id: string) {
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates/${id}`, { headers: admin })
  expect(res.status()).toBe(200)
  return (await res.json()).affiliate.payout_info as Record<string, string> | null
}

test("AC-385, AC-396: ตั้งค่าธรรมเนียมถอน — Not set → 15 โดยไม่ reload, 500/-1 ไม่ส่ง, 1.234 พิมพ์ได้แค่ 1.23, บันทึกล้ม toast i18n", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const posts: unknown[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === SETTINGS_PATH) posts.push(req.postDataJSON())
  })
  const section = page.getByTestId("affiliate-withdrawal-fee-section")
  const value = section.getByTestId("affiliate-withdrawal-fee")
  const drawer = page.getByTestId("affiliate-withdrawal-fee-drawer")

  // DB ใหม่ของ CI ยังไม่มีแถว affiliate_setting → "Not set"; รันซ้ำ (retry/เครื่อง) ค่าอาจถูกตั้งแล้ว — ตรวจตาม GET จริง
  const before = (await (await request.get(`${BACKEND_URL}${SETTINGS_PATH}`, { headers: admin })).json()).withdrawal_fee

  await step("เปิดแท็บ Payouts → ส่วน Withdrawal fee แสดงค่าปัจจุบัน (Not set เมื่อยังไม่ตั้ง)", async () => {
    await loginAdmin(page)
    await page.goto(`${BACKEND_URL}/app/affiliate?tab=payouts`)
    await expect(value).toBeVisible({ timeout: 30_000 })
    if (before === null) {
      await expect(value).toHaveText("Not set")
    } else {
      await expect(value).not.toHaveText("Not set")
    }
    await evidence("01-withdrawal-fee-section")
  })

  const input = drawer.getByTestId("affiliate-withdrawal-fee-input")
  const error = drawer.getByTestId("affiliate-withdrawal-fee-error")
  // ช่องเป็น CurrencyInput (กฎ 27a) — พิมพ์ทีละตัวแบบผู้ใช้
  const type = async (text: string) => {
    await input.clear()
    await input.pressSequentially(text)
  }

  await step("ใส่ 500 / -1 → error ช่วงใต้ช่องและไม่มี request; ใส่ 15 แล้ว dblclick Save → POST 1 ครั้ง และแสดง 15 โดยไม่ reload", async () => {
    await page.evaluate(() => ((window as unknown as { __xp8a: boolean }).__xp8a = true))
    await section.getByTestId("affiliate-withdrawal-fee-edit").click()
    await expect(drawer).toBeVisible()
    await type("500")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").click()
    await expect(error).toHaveText(en("withdrawalFee.errors.range"))
    // XP-N6 (กฎ 27a): ค่าติดลบได้ข้อความช่วง ไม่ใช่ข้อความรูปแบบ
    await type("-1")
    await expect(input).toHaveValue("-1")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").click()
    await expect(error).toHaveText(en("withdrawalFee.errors.range"))
    expect(posts).toEqual([])
    await evidence("02-withdrawal-fee-error")

    await type("15")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").dblclick()
    await expect(drawer).toBeHidden()
    await expect(value).toContainText("15")
    await expect(value).not.toHaveText("Not set")
    await expect.poll(() => posts).toEqual([{ withdrawal_fee: "15" }])
    expect(await page.evaluate(() => (window as unknown as { __xp8a?: boolean }).__xp8a)).toBe(true)
    const after = await request.get(`${BACKEND_URL}${SETTINGS_PATH}`, { headers: admin })
    expect((await after.json()).withdrawal_fee).toBe("15")
  })

  await step("XP-N6: พิมพ์ 1.234 → ช่องเป็น 1.23 (decimalsLimit 2) → Save ส่ง { withdrawal_fee: \"1.23\" } 1 ครั้ง และแสดง 1.23", async () => {
    await section.getByTestId("affiliate-withdrawal-fee-edit").click()
    await expect(drawer).toBeVisible()
    // XP-N6 D1 (qa #870): abbreviation ของ CurrencyInput ต้องปิด — "0.1k" ต้องไม่กลายเป็น 100, "15k" ไม่เป็น 15,000
    for (const [typed, shown] of [
      ["0.1k", "0.1"],
      ["15k", "15"],
      ["1a2b", "12"],
    ]) {
      await type(typed)
      await expect(input).toHaveValue(shown)
    }
    await type("1.234")
    await expect(input).toHaveValue("1.23")
    await expect(error).toHaveCount(0)
    const saved = page.waitForResponse((res) => res.request().method() === "POST" && new URL(res.url()).pathname === SETTINGS_PATH)
    await drawer.getByTestId("affiliate-withdrawal-fee-save").click()
    expect((await saved).status()).toBe(200)
    await expect(drawer).toBeHidden()
    await expect(value).toContainText("1.23")
    expect(posts).toEqual([{ withdrawal_fee: "15" }, { withdrawal_fee: "1.23" }])
    const after = await request.get(`${BACKEND_URL}${SETTINGS_PATH}`, { headers: admin })
    expect((await after.json()).withdrawal_fee).toBe("1.23")
  })

  await step("XP-N6: POST ถูก abort → toast ข้อความ i18n (ไม่ใช่ \"Failed to fetch\") และ drawer ยังเปิด", async () => {
    await page.route(`${BACKEND_URL}${SETTINGS_PATH}`, (route) =>
      route.request().method() === "POST" ? route.abort() : route.fallback(),
    )
    await section.getByTestId("affiliate-withdrawal-fee-edit").click()
    await expect(drawer).toBeVisible()
    await type("20")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").click()
    const toast = page.locator("[data-sonner-toast]")
    await expect(toast.filter({ hasText: en("withdrawalFee.errors.saveFailed") })).toBeVisible()
    await expect(toast.filter({ hasText: "Failed to fetch" })).toHaveCount(0)
    expect(en("withdrawalFee.errors.saveFailed")).not.toBe("Failed to fetch")
    await expect(drawer).toBeVisible()
    await evidence("05-withdrawal-fee-save-failed")
    await page.unroute(`${BACKEND_URL}${SETTINGS_PATH}`)
    const after = await request.get(`${BACKEND_URL}${SETTINGS_PATH}`, { headers: admin })
    expect((await after.json()).withdrawal_fee).toBe("1.23")
  })
})

// XP-N18 (กฎ 41d, AC-427): ไม่มีตัวเลือกประเภทบัญชี (PromptPay ถูกตัด) — ฟอร์มยังส่ง account_type BANK_ACCOUNT
test("AC-385/AC-427: drawer ข้อมูลรับเงิน — bank code ไม่มีช่องประเภทบัญชี, เลขผิดไม่ส่ง, แก้แล้วแทนที่ทั้งก้อน", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const ann = await createActiveAffiliate(request, admin)
  const path = `/admin/affiliate/affiliates/${ann.id}`
  const posts: unknown[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === path) posts.push(req.postDataJSON())
  })
  const row = page.getByTestId("affiliate-affiliates-table").getByRole("row").filter({ hasText: ann.code })
  const drawer = page.getByTestId("affiliate-payout-info-drawer")
  const field = (key: string) => drawer.getByTestId(`affiliate-payout-info-${key}`)
  const choose = async (select: string, option: string) => {
    await drawer.getByTestId(`affiliate-payout-info-${select}`).click()
    await page.getByTestId(`affiliate-payout-info-${select}-${option}`).click()
  }
  const bank = { bank_name: "Kasikorn Bank", account_name: "Ann XP8a", account_number: "1234567890" }

  await step("เปิด drawer ข้อมูลรับเงิน → ไม่มีช่องประเภทบัญชี เลือกธนาคาร + เลข 10 หลัก → dblclick Save = POST 1 ครั้ง", async () => {
    await loginAdmin(page)
    await page.goto(`${BACKEND_URL}/app/affiliate?tab=affiliates`)
    await expect(row.getByTestId("affiliate-status")).toHaveText("active", { timeout: 30_000 })
    await (await rowAction(row, "affiliate-row-actions", "Payout info")).click()
    await expect(drawer).toBeVisible()
    await expect(field("account-type")).toHaveCount(0)
    await choose("bank-code", "TH_KKB")
    await expect(field("bank-code")).toHaveText("Kasikornbank")
    await field("bank_name").fill(bank.bank_name)
    await field("account_name").fill(bank.account_name)
    await field("account_number").fill(bank.account_number)
    await animationsSettled(drawer)
    await evidence("03-payout-info-bank")
    await field("save").dblclick()
    await expect(drawer).toBeHidden()
    const stored = { ...bank, account_type: "BANK_ACCOUNT", bank_code: "TH_KKB" }
    await expect.poll(() => posts).toEqual([{ payout_info: stored }])
    expect(await payoutInfoOf(request, admin, ann.id)).toEqual(stored)
    // กฎ 17: เลขบัญชีเต็มแสดงเฉพาะใน drawer แก้ไข
    await expect(page.locator("body")).not.toContainText(bank.account_number)
  })

  await step("เลขบัญชีผิดรูปแบบ → error และไม่มี request; ช่องว่าง → toast; เปลี่ยนธนาคาร + เลขถูก → บันทึกแทนที่ทั้งก้อน", async () => {
    await (await rowAction(row, "affiliate-row-actions", "Payout info")).click()
    await expect(drawer).toBeVisible()
    await expect(field("bank-code")).toHaveText("Kasikornbank")
    await expect(field("account-type")).toHaveCount(0)
    await field("account_number").fill("123456789")
    await field("save").click()
    await expect(drawer.getByTestId("affiliate-payout-info-error")).toHaveCount(1)
    await animationsSettled(drawer)
    // XP-N6 (กฎ 27b): ช่องครบแต่ผิดรูปแบบ → error ใต้ช่องอย่างเดียว ไม่มี toast "Fill in all payout fields" (ตรวจหลัง animation จบ)
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: en("payoutInfo.fillAll") })).toHaveCount(0)
    await evidence("04-payout-info-account-number-error")
    expect(posts).toHaveLength(1)

    // ช่องว่าง → toast "Fill in all payout fields" (เดิม)
    await field("account_number").fill("")
    await field("save").click()
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: en("payoutInfo.fillAll") })).toBeVisible()
    expect(posts).toHaveLength(1)

    await choose("bank-code", "TH_SCB")
    await field("account_number").fill("123-456-7890-1")
    await expect(drawer.getByTestId("affiliate-payout-info-error")).toHaveCount(0)
    await field("save").click()
    await expect(drawer).toBeHidden()
    const scb = { ...bank, account_type: "BANK_ACCOUNT", bank_code: "TH_SCB", account_number: "12345678901" }
    // API แทนที่ payout_info ทั้งก้อน (XP-N1, กฎ 23) → GET ต้องเท่ากับที่ส่งพอดี ไม่มีค่าเดิมค้าง (AC-403)
    await expect.poll(() => posts.slice(1)).toEqual([{ payout_info: scb }])
    expect(await payoutInfoOf(request, admin, ann.id)).toEqual(scb)
  })
})
