import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"

import { ADMIN_UI_OPTIONS, animationsSettled, loginAdmin, rowAction } from "./support/admin"
import { affiliateRegisterBody } from "./support/affiliate"
import { syntheticPngBase64, withCheckDigit } from "./support/affiliate-payee"
import { BACKEND_URL, expect, test } from "./support/fixtures"

// spec 13 AC-424 (KYC-7a, กฎ 13, 14, 24): drawer "Payee profile" ของแอดมิน (อ่านอย่างเดียว) จาก menuitem ในตาราง Affiliates
// admin UI ล็อก lng=en (ADR-031) — หา element ด้วย data-testid ยกเว้น menuitem ของ ActionMenu (role + ชื่อ) และ searchbox ของ DataTable (ADR-018)
// ข้อมูลปลอมทั้งหมด: เลขผู้เสียภาษีจาก checksum, เลขบัญชีสุ่ม, ip ในช่วงเอกสาร (RFC 5737), ภาพสังเคราะห์;
// ห้ามใส่ค่าเหล่านี้ใน title ของ step/ข้อความ expect (spec 07 กฎ 30d4)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 900 },
  evidenceTarget: { feature: "affiliate-payee", taskId: "KYC-7a" },
})

const TAX_ID = withCheckDigit("110170023070")
// qa #923 D2: UA ของ in-app browser ยาวไม่มีช่องว่าง + อีเมลยาว — ต้องไม่ดัน drawer ล้นแนวนอน
const LONG_USER_AGENT = `KYC7aAgent/1.0[FBAN/FBIOS;FBDV/iPhone15,3;FBMD/iPhone;FBSN/iOS;FBSV/17.4.1;FBSS/3;FBID/phone;FBLC/th_TH;FBOP/5;${"X".repeat(160)}]`
const LONG_EMAIL = `e2e-kyc7a-${"a".repeat(50)}@example.com`

/** affiliate (pending) ที่กรอก payee ครบผ่าน portal API — ที่อยู่กรอกเอง (manual) + อัปเฉพาะบัตรประชาชน */
async function createAffiliateWithPayee(request: APIRequestContext) {
  const code = `e2e-kyc7a-${Date.now().toString(36)}${crypto.randomInt(1e6)}`
  const credentials = { email: `${code}@example.com`, password: crypto.randomBytes(12).toString("hex") }
  const reg = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass/register`, { data: credentials })
  expect(reg.status(), "affiliate auth register").toBe(200)
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await reg.json()).token}` },
    data: await affiliateRegisterBody(request, code),
  })
  expect(created.status(), "affiliate register").toBe(200)
  const { affiliate } = await created.json()
  // token ตอนสมัครยังไม่มี actor_id — login ใหม่เพื่อเรียก /affiliate/me/*
  const login = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, { data: credentials })
  expect(login.status(), "affiliate login").toBe(200)
  const headers = { authorization: `Bearer ${(await login.json()).token}` }

  const current = await request.get(`${BACKEND_URL}/affiliate/me/payee`, { headers })
  expect(current.status(), "อ่าน payee profile").toBe(200)
  const { terms_current_version } = await current.json()
  const accountNumber = `9${crypto.randomInt(1e8, 1e9)}`
  const saved = await request.post(`${BACKEND_URL}/affiliate/me/payee`, {
    headers,
    data: {
      first_name: "ทดสอบ",
      last_name: "เจ็ดเอ",
      tax_id: TAX_ID,
      phone: "081-234-5678",
      contact_email: LONG_EMAIL,
      address: {
        address_line: "99/1 หมู่บ้านทดสอบ",
        // ชื่อไม่มีคำนำหน้า (manual ตัดคำนำหน้า ตำบล/อำเภอ/จังหวัด — spec 13 กฎ 27a)
        subdistrict: "หนองทดสอบ",
        district: "บ้านทดสอบ",
        province: "สวนทดสอบ",
        postal_code: "10999",
        manual: true,
      },
      bank: { bank_code: "TH_KKB", account_number: accountNumber, account_name: "ทดสอบ เจ็ดเอ" },
      accept_terms_version: terms_current_version,
      terms_ip: "203.0.113.7",
      terms_user_agent: LONG_USER_AGENT,
    },
  })
  expect(saved.status(), "บันทึก payee profile").toBe(200)
  const uploaded = await request.post(`${BACKEND_URL}/affiliate/me/payee/documents/id_card`, {
    headers,
    data: { content_base64: syntheticPngBase64([200, 220, 240]) },
  })
  expect(uploaded.status(), "อัปบัตรประชาชน").toBe(200)
  return { id: affiliate.id as string, code, accountNumber, headers }
}

test("AC-424: menuitem Payee profile → drawer อ่านอย่างเดียว เลขบัญชีเต็ม, tax id 4 ตัวท้าย, ป้ายที่อยู่กรอกเอง, เอกสารเปิดผ่าน route stream", async ({
  page,
  request,
  step,
  evidence,
}) => {
  // โหลด admin bundle ครั้งแรกหลัง start (cold)
  test.setTimeout(120_000)
  const ann = await createAffiliateWithPayee(request)
  const table = page.getByTestId("affiliate-affiliates-table")
  const row = table.getByRole("row").filter({ hasText: ann.code })
  const drawer = page.getByTestId("affiliate-payee-drawer")

  await step("ล็อกอิน admin เปิดแท็บ Affiliates ค้นด้วย code แล้วกด menuitem Payee profile", async () => {
    await loginAdmin(page)
    await page.goto(`${BACKEND_URL}/app/affiliate`)
    await page.getByTestId("affiliate-admin-tab-affiliates").click()
    await table.getByRole("searchbox").fill(ann.code)
    await expect(row).toHaveCount(1, { timeout: 30_000 })
    await (await rowAction(row, "affiliate-row-actions", "Payee profile")).click()
    await expect(drawer).toBeVisible()
    await expect(drawer.getByTestId("affiliate-payee-name")).toHaveText("ทดสอบ เจ็ดเอ")
    await animationsSettled(drawer)
  })

  await step("drawer แสดงชื่อ/ที่อยู่/เบอร์, tax id เฉพาะ 4 ตัวท้าย, เลขบัญชีเต็ม + ชื่อธนาคาร, terms ip/UA และไม่มีช่องกรอก", async () => {
    await expect(drawer.getByTestId("affiliate-payee-address")).toHaveText(
      "99/1 หมู่บ้านทดสอบ หนองทดสอบ บ้านทดสอบ สวนทดสอบ 10999",
    )
    await expect(drawer.getByTestId("affiliate-payee-phone")).toHaveText("+66812345678")
    await expect(drawer.getByTestId("affiliate-payee-tax-id")).toHaveText(`•••• ${TAX_ID.slice(-4)}`)
    await expect(drawer, "ไม่มีเลขผู้เสียภาษีเต็ม").not.toContainText(TAX_ID)
    await expect(drawer.getByTestId("affiliate-payee-account-number")).toHaveText(ann.accountNumber)
    await expect(drawer.getByTestId("affiliate-payee-bank")).toHaveText("Kasikornbank")
    await expect(drawer.getByTestId("affiliate-payee-terms-ip")).toHaveText("203.0.113.7")
    await expect(drawer.getByTestId("affiliate-payee-terms-user-agent")).toHaveText(LONG_USER_AGENT)
    await expect(drawer.getByTestId("affiliate-payee-verification")).toHaveText("Pending review")
    await expect(drawer.getByTestId("affiliate-payee-address-manual")).toBeVisible()
    await expect(drawer.getByRole("textbox"), "drawer อ่านอย่างเดียว").toHaveCount(0)
    await expect(drawer.getByRole("combobox")).toHaveCount(0)
    await expect(drawer.locator("form")).toHaveCount(0)
    await expect(drawer.getByTestId("affiliate-payee-email")).toHaveText(LONG_EMAIL)
    // qa #923 D2: ค่ายาวไม่มีช่องว่างไม่ทำให้ drawer เลื่อนแนวนอน
    const body = drawer.getByTestId("affiliate-payee-drawer-body")
    const overflow = await body.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
    expect(overflow.scroll, "drawer body ไม่ล้นแนวนอน").toBeLessThanOrEqual(overflow.client)
    await evidence("01-payee-drawer")
  })

  await step("บัตรประชาชนชี้ route stream และเปิดด้วย cookie admin ได้ 200; สมุดบัญชียังไม่อัป → Not uploaded", async () => {
    const idCard = drawer.getByTestId("affiliate-payee-document-id-card")
    const expectedPath = `/admin/affiliate/affiliates/${ann.id}/payee/documents/id_card`
    const href = await idCard.getAttribute("href")
    expect(href && new URL(href, BACKEND_URL).pathname, "href ชี้ route stream").toBe(expectedPath)
    await expect(idCard).toHaveAttribute("target", "_blank")
    // page.request ใช้ cookie ของ context (session admin จาก loginAdmin) — ไม่มี Bearer
    const streamed = await page.request.get(new URL(href!, BACKEND_URL).href)
    expect(streamed.status(), "stream เอกสารด้วย cookie admin").toBe(200)
    expect(streamed.headers()["content-type"]).toBe("image/png")
    const anonymous = await request.get(new URL(href!, BACKEND_URL).href)
    expect(anonymous.status(), "ไม่มี session admin").toBe(401)

    const bankBook = drawer.getByTestId("affiliate-payee-document-bank-book")
    await expect(bankBook).toHaveText("Not uploaded")
    await expect(bankBook).not.toHaveAttribute("href")
    await expect(drawer.getByTestId("affiliate-payee-missing")).toContainText("Bank book document")
  })

  await step("Escape ปิด drawer", async () => {
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
  })

  // review #923: drawer ต้องโหลดใหม่ทุกครั้งที่เปิด (staleTime 0) — ไม่งั้นได้เลขบัญชีเก่าจาก cache (staleTime ของ dashboard 90 วิ) แล้วแอดมินโอนผิดบัญชี
  await step("affiliate แก้บัญชีผ่าน portal แล้วเปิด drawer ใหม่ทันที → เห็นเลขบัญชีใหม่", async () => {
    const newAccount = `8${crypto.randomInt(1e8, 1e9)}`
    const updated = await request.post(`${BACKEND_URL}/affiliate/me/payee`, {
      headers: ann.headers,
      data: { bank: { bank_code: "TH_SCB", account_number: newAccount, account_name: "ทดสอบ เจ็ดเอ" } },
    })
    expect(updated.status(), "แก้บัญชีผ่าน portal").toBe(200)
    await (await rowAction(row, "affiliate-row-actions", "Payee profile")).click()
    await expect(drawer.getByTestId("affiliate-payee-account-number")).toHaveText(newAccount)
    await expect(drawer.getByTestId("affiliate-payee-bank")).toHaveText("Siam Commercial Bank")
  })
})
