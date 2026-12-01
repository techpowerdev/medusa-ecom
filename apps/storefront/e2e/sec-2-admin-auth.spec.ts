import { ADMIN_UI_OPTIONS, loginAdmin } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders } from "./support/medusa"

// SEC-2a (spec 07 กฎข้อ 30c, g / AC-214, ADR-040): loginAdmin ใส่ cookie session จาก Node fetch (ไม่กรอกฟอร์ม) และ adminHeaders
// ได้ token จาก Node fetch — trace "on" เสมอ (ไม่ใช่ retain-on-failure ของ ADR-037) ให้ CI มี trace ของ spec นี้ให้สแกน secret (SEC-2b)
// trace "on" เก็บ response ทุกตัว แต่หน้าแรกของ dashboard (/app → รายการ order) ดึงข้อมูลลูกค้าของ spec อื่นใน DB เดียวกัน
// (CI #705: อีเมลของ pay-19 ลง trace) → ให้ browser ถึง admin API ได้เฉพาะ /admin/users/me (ตัวที่ dashboard ใช้เช็ก session)
test.use({ ...ADMIN_UI_OPTIONS, trace: "on" })
const SESSION_CHECK = "/admin/users/me"

test("AC-214: loginAdmin เปิด /app ได้โดยไม่ผ่านหน้า login และ adminHeaders เรียก /admin/users/me ได้", async ({
  page,
  request,
  step,
}) => {
  const adminResponses: string[] = []
  page.on("response", (res) => {
    const { pathname } = new URL(res.url())
    if (pathname.startsWith("/admin/")) adminResponses.push(pathname)
  })
  await page.route(`${BACKEND_URL}/admin/**`, (route) =>
    new URL(route.request().url()).pathname === SESSION_CHECK ? route.continue() : route.abort()
  )

  await step("loginAdmin ด้วย cookie session → อยู่ใต้ /app ไม่ใช่ /app/login", async () => {
    await loginAdmin(page)
    const { pathname } = new URL(page.url())
    expect(pathname.startsWith("/app")).toBe(true)
    expect(pathname.startsWith("/app/login")).toBe(false)
    await expect(page.locator('input[name="email"]')).toHaveCount(0)
    // trace ไม่มี response ของ admin API อื่น (order/customer ฯลฯ) — มีแค่การเช็ก session
    expect([...new Set(adminResponses)]).toEqual([SESSION_CHECK])
  })

  await step("adminHeaders → GET /admin/users/me ตอบ 200", async () => {
    const res = await request.get(`${BACKEND_URL}/admin/users/me`, { headers: await adminHeaders(request) })
    expect(res.status()).toBe(200)
  })
})
