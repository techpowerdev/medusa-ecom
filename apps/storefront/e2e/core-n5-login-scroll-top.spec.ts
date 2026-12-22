import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey } from "./support/medusa"
import { firstNavScrollY, watchFirstNavScrollY } from "./support/account-nav-scroll"

// CORE-N5 (spec 01 กฎข้อ 186, AC-492): login สำเร็จด้วยฟอร์ม JS (ไม่มี notice/add_variant/return_to) layout สลับเป็น dashboard
// โดยไม่ navigate → dashboard เริ่มที่บนสุดตั้งแต่ frame แรก (prod build; ลูกค้าสร้างผ่าน API ไม่ login)
// หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r66", taskId: "CORE-N5" } })

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 1280, height: 720 },
]

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test(`AC-492: login สำเร็จหลังเลื่อนลงสุด → dashboard อยู่ใต้ header ในจอ และ frame แรก scrollY = 0 (${viewport.width})`, async ({
      page,
      request,
      step,
      evidence,
    }) => {
      const customer = await createCustomer(request, await publishableKey(request, await adminHeaders(request)))
      const form = page.getByTestId("login-page")
      const button = form.getByTestId("sign-in-button")

      await step("เปิด /account กรอกอีเมล/รหัส แล้วเลื่อนลงสุด (scrollY > 0)", async () => {
        await page.goto(`/${CC}/account`)
        await expect(form).toBeVisible()
        await form.getByTestId("email-input").fill(customer.email)
        await form.getByTestId("password-input").fill(customer.password)
        await button.scrollIntoViewIfNeeded()
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
        await expect.poll(() => page.evaluate(() => window.scrollY), { message: "เลื่อนลงแล้วก่อนกด login" }).toBeGreaterThan(0)
        await watchFirstNavScrollY(page)
      })

      await step("กดเข้าสู่ระบบ → dashboard แสดง หัวข้อ/nav อยู่ใต้ header และในจอ; frame แรก scrollY = 0", async () => {
        await button.click()
        const nav = viewport.width < 1024 ? page.getByTestId("mobile-account-nav") : page.getByTestId("account-nav")
        await expect(nav).toBeVisible({ timeout: 30_000 })
        // AC-492 (2): soft — ให้เห็นผลของ (1) ด้วยแม้ (2) ล้ม
        expect.soft(await firstNavScrollY(page), "scrollY ตอน DOM มี nav ของบัญชีครั้งแรก (frame แรก)").toBe(0)
        // เกณฑ์ AC-484: account-page-header ถ้ามี ไม่งั้น overview-page-wrapper (ตามลำดับ DOM) + mobile-account-nav ที่ < 1024
        const heading = page.getByTestId("account-page-header").or(page.getByTestId("overview-page-wrapper")).first()
        await expect(heading).toBeAttached()
        const targets = viewport.width < 1024 ? [heading, nav] : [heading]
        for (const target of targets) {
          await expect
            .poll(
              () =>
                target.evaluate((el) => {
                  const header = document.querySelector("header")!.getBoundingClientRect()
                  const top = el.getBoundingClientRect().top
                  return { belowHeader: top >= header.bottom, inViewport: top < window.innerHeight }
                }),
              { message: "หัวข้อของ dashboard อยู่ใต้ header และในจอ", timeout: 10_000 }
            )
            .toEqual({ belowHeader: true, inViewport: true })
        }
        await evidence(`dashboard-after-login-${viewport.width}`)
      })
    })
  })
}
