import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"
import { firstNavScrollY, watchFirstNavScrollY } from "./support/account-nav-scroll"

// CORE-N3 (spec 01 กฎข้อ 184, AC-484): สมัครสมาชิกสำเร็จ (ฟอร์มสมัครแบบมี JS) layout สลับเป็น dashboard โดยไม่ navigate
// → หัวข้อของ dashboard (`account-page-header` ถ้ามี ไม่งั้น element แรกของ @dashboard = `overview-page-wrapper`)
// ต้องอยู่ใต้ขอบล่างของ <header> และอยู่ในจอ ไม่ว่าก่อนกดสมัคร scroll ไว้เท่าใด (prod build, ไม่ login)
// หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r65", taskId: "CORE-N3" } })

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 1280, height: 720 },
]

const uniqueEmail = () => `coren3-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test(`AC-484: สมัครสำเร็จหลัง scroll ลงไปที่ปุ่มสมัคร → หัวข้อ dashboard อยู่ใต้ header และในจอ (${viewport.width})`, async ({
      page,
      step,
      evidence,
    }) => {
      const form = page.getByTestId("register-page")
      const button = form.getByTestId("register-button")

      await step("เปิดฟอร์มสมัคร กรอกครบ (รหัส ≥ 8) แล้ว scroll ให้ปุ่มสมัครอยู่ในจอ", async () => {
        await page.goto(`/${CC}/account?view=register`)
        await expect(form).toBeVisible()
        await form.getByTestId("first-name-input").fill("สมชาย")
        await form.getByTestId("last-name-input").fill("ใจดี")
        await form.getByTestId("email-input").fill(uniqueEmail())
        await form.getByTestId("password-input").fill("coren3-password")
        await button.scrollIntoViewIfNeeded()
        const scrollY = await page.evaluate(() => window.scrollY)
        expect(scrollY, "scroll ลงไปแล้วก่อนกดสมัคร").toBeGreaterThan(0)
        // CORE-N5 (AC-492 (2)): บันทึก scrollY ตอน DOM มี nav ของบัญชีครั้งแรก
        await watchFirstNavScrollY(page)
      })

      await step("กดสมัคร → dashboard แสดง หัวข้ออยู่ใต้ header และอยู่ในจอ", async () => {
        await button.click()
        // รอ dashboard: nav ของบัญชี (≥ small = account-nav, < small = mobile-account-nav ซึ่งมีหัวข้อ "สวัสดี …")
        const nav = viewport.width < 1024 ? page.getByTestId("mobile-account-nav") : page.getByTestId("account-nav")
        await expect(nav).toBeVisible({ timeout: 30_000 })
        // CORE-N5 (AC-492 (2)): frame แรกของ dashboard ต้องอยู่บนสุดแล้ว (soft — ให้เห็นผลของ AC-484 ด้วย)
        expect.soft(await firstNavScrollY(page), "scrollY ตอน DOM มี nav ของบัญชีครั้งแรก (frame แรก)").toBe(0)
        // หัวข้อของ dashboard ตามกฎ 184: account-page-header ถ้ามี ไม่งั้น element แรกของ @dashboard (overview-page-wrapper)
        // < small เนื้อหาของ overview ซ่อน (`hidden small:block`) — วัดตำแหน่งของ wrapper เอง (attached) และหัวข้อที่เห็นจริงคือ mobile-account-nav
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
        await evidence(`dashboard-after-register-${viewport.width}`)
      })
    })
  })
}
