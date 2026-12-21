import { ADMIN_UI_OPTIONS, adminText, loginAdmin } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders } from "./support/medusa"

// XP-8a (spec 12 กฎ 22, AC-385): admin ตั้งค่าธรรมเนียมถอน (ส่วน "Withdrawal fee" เหนือตาราง Payouts) — ตรวจช่วงก่อนส่ง (ไม่ผ่าน = ไม่มี request),
// dblclick Save = 1 request; drawer ข้อมูลรับเงินเดิมของแอดมินถูกลบใน spec 13 KYC-10a (AC-433, กฎ 22) — ไฟล์นี้เหลือเฉพาะส่วนค่าธรรมเนียม
// admin ล็อก lng=en; หา element ด้วย data-testid (ADR-018)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-8a" },
})

const SETTINGS_PATH = "/admin/affiliate/settings"
const en = (key: string) => adminText("en", "ecom-affiliate", key)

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
