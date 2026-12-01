import { ADMIN_UI_OPTIONS, loginAdmin } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders } from "./support/medusa"

// SEC-2a (spec 07 กฎข้อ 30c, g / AC-214, ADR-040): loginAdmin ใส่ cookie session จาก Node fetch (ไม่กรอกฟอร์ม) และ adminHeaders
// ได้ token จาก Node fetch — trace "on" เสมอ (ไม่ใช่ retain-on-failure ของ ADR-037) ให้ CI มี trace ของ spec นี้ให้สแกน secret (SEC-2b)
test.use({ ...ADMIN_UI_OPTIONS, trace: "on" })

test("AC-214: loginAdmin เปิด /app ได้โดยไม่ผ่านหน้า login และ adminHeaders เรียก /admin/users/me ได้", async ({
  page,
  request,
  step,
}) => {
  await step("loginAdmin ด้วย cookie session → อยู่ใต้ /app ไม่ใช่ /app/login", async () => {
    await loginAdmin(page)
    const { pathname } = new URL(page.url())
    expect(pathname.startsWith("/app")).toBe(true)
    expect(pathname.startsWith("/app/login")).toBe(false)
    await expect(page.locator('input[name="email"]')).toHaveCount(0)
  })

  await step("adminHeaders → GET /admin/users/me ตอบ 200", async () => {
    const res = await request.get(`${BACKEND_URL}/admin/users/me`, { headers: await adminHeaders(request) })
    expect(res.status()).toBe(200)
  })
})
