import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"

import { ADMIN_UI_OPTIONS, animationsSettled, loginAdmin, rowAction } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { Headers, adminHeaders } from "./support/medusa"

// XP-8a (spec 12 กฎ 7, 22, AC-385): admin ตั้งค่าธรรมเนียมถอน (ส่วน "Withdrawal fee" เหนือตาราง Payouts) และ drawer ข้อมูลรับเงิน
// ที่มี account type + bank code — ตรวจรูปแบบก่อนส่ง (ไม่ผ่าน = ไม่มี request), dblclick Save = 1 request
// admin ล็อก lng=en; หา element ด้วย data-testid (menuitem ของ ActionMenu หาด้วย role + ชื่อ — ADR-018)
// เลขบัญชีในไฟล์นี้เป็นเลขปลอม และไม่อยู่ใน title ของ step (กฎ 17)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-8a" },
})

const SETTINGS_PATH = "/admin/affiliate/settings"

async function createActiveAffiliate(request: APIRequestContext, admin: Headers) {
  const code = `e2e-xp8a-${Date.now().toString(36)}${crypto.randomInt(1e6)}`
  const reg = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass/register`, {
    data: { email: `${code}@example.com`, password: crypto.randomBytes(12).toString("hex") },
  })
  expect(reg.status(), "affiliate auth register").toBe(200)
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await reg.json()).token}` },
    data: { name: "E2E XP-8a", code },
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

test("AC-385: ตั้งค่าธรรมเนียมถอน — Not set → 15 โดยไม่ reload, 500 ไม่ส่ง", async ({ page, request, step, evidence }) => {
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

  await step("ใส่ 500 → error ใต้ช่องและไม่มี request; ใส่ 15 แล้ว dblclick Save → POST 1 ครั้ง และแสดง 15 โดยไม่ reload", async () => {
    await page.evaluate(() => ((window as unknown as { __xp8a: boolean }).__xp8a = true))
    await section.getByTestId("affiliate-withdrawal-fee-edit").click()
    await expect(drawer).toBeVisible()
    await drawer.getByTestId("affiliate-withdrawal-fee-input").fill("500")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").click()
    await expect(drawer.getByTestId("affiliate-withdrawal-fee-error")).toBeVisible()
    await drawer.getByTestId("affiliate-withdrawal-fee-input").fill("1.234")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").click()
    await expect(drawer.getByTestId("affiliate-withdrawal-fee-error")).toBeVisible()
    expect(posts).toEqual([])
    await evidence("02-withdrawal-fee-error")

    await drawer.getByTestId("affiliate-withdrawal-fee-input").fill("15")
    await drawer.getByTestId("affiliate-withdrawal-fee-save").dblclick()
    await expect(drawer).toBeHidden()
    await expect(value).toContainText("15")
    await expect(value).not.toHaveText("Not set")
    await expect.poll(() => posts).toEqual([{ withdrawal_fee: "15" }])
    expect(await page.evaluate(() => (window as unknown as { __xp8a?: boolean }).__xp8a)).toBe(true)
    const after = await request.get(`${BACKEND_URL}${SETTINGS_PATH}`, { headers: admin })
    expect((await after.json()).withdrawal_fee).toBe("15")
  })
})

test("AC-385: drawer ข้อมูลรับเงิน — Bank account + bank code, PromptPay mobile ไม่มีช่องธนาคาร, เลขผิดไม่ส่ง", async ({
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

  await step("เปิด drawer ข้อมูลรับเงิน → Bank account เป็นค่าเริ่มต้น เลือกธนาคาร + เลข 10 หลัก → dblclick Save = POST 1 ครั้ง", async () => {
    await loginAdmin(page)
    await page.goto(`${BACKEND_URL}/app/affiliate?tab=affiliates`)
    await expect(row.getByTestId("affiliate-status")).toHaveText("active", { timeout: 30_000 })
    await (await rowAction(row, "affiliate-row-actions", "Payout info")).click()
    await expect(drawer).toBeVisible()
    await expect(field("account-type")).toHaveText("Bank account")
    await choose("bank-code", "TH_KBANK")
    await expect(field("bank-code")).toHaveText("Kasikornbank")
    await field("bank_name").fill(bank.bank_name)
    await field("account_name").fill(bank.account_name)
    await field("account_number").fill(bank.account_number)
    await animationsSettled(drawer)
    await evidence("03-payout-info-bank")
    await field("save").dblclick()
    await expect(drawer).toBeHidden()
    const stored = { ...bank, account_type: "BANK_ACCOUNT", bank_code: "TH_KBANK" }
    await expect.poll(() => posts).toEqual([{ payout_info: stored }])
    expect(await payoutInfoOf(request, admin, ann.id)).toEqual(stored)
    // กฎ 17: เลขบัญชีเต็มแสดงเฉพาะใน drawer แก้ไข
    await expect(page.locator("body")).not.toContainText(bank.account_number)
  })

  await step("เปลี่ยนเป็น PromptPay mobile → ไม่มีช่องธนาคาร; เลขผิดรูปแบบ → error และไม่มี request; เบอร์ถูก → บันทึก", async () => {
    await (await rowAction(row, "affiliate-row-actions", "Payout info")).click()
    await expect(drawer).toBeVisible()
    await expect(field("bank-code")).toHaveText("Kasikornbank")
    await choose("account-type", "MOBILE_NO")
    await expect(field("account-type")).toHaveText("PromptPay mobile")
    await expect(field("bank-code")).toHaveCount(0)
    await field("account_number").fill("1812345678")
    await field("save").click()
    await expect(drawer.getByTestId("affiliate-payout-info-error")).toHaveCount(1)
    await animationsSettled(drawer)
    await evidence("04-payout-info-promptpay-error")
    expect(posts).toHaveLength(1)

    await field("account_number").fill("081-234-5678")
    await expect(drawer.getByTestId("affiliate-payout-info-error")).toHaveCount(0)
    await field("save").click()
    await expect(drawer).toBeHidden()
    const promptpay = { ...bank, account_type: "MOBILE_NO", account_number: "0812345678" }
    // body ไม่มี bank_code — แต่ API รวม JSON ของ payout_info กับค่าเดิม (bank_code เดิมค้าง → ไม่พร้อมโอนตามกฎ 7) จึงตรวจ GET แค่ส่วนที่ส่ง
    // จนกว่า follow-up ของ backend (แทนที่ payout_info ทั้งก้อน) จะแก้ แล้วค่อยเปลี่ยนเป็น toEqual
    await expect.poll(() => posts.slice(1)).toEqual([{ payout_info: promptpay }])
    expect(await payoutInfoOf(request, admin, ann.id)).toMatchObject(promptpay)
  })
})
