import type { Locator, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"

// LINE-N11 (spec 11 กฎ 26, AC-370): หน้า `account/line/complete` ของร้านวางฟอร์ม `line-complete-form` ตำแหน่ง/ความกว้างเดียวกับฟอร์ม login (`login-page`)
// — ผู้ใช้มาจากหน้า login จึงไม่กระโดดซ้ายขวา; portal `affiliate/line/complete` อยู่กลางจอ (กันถอย)
// วัดจาก layout ที่ browser render จริง (boundingBox/clientWidth) ไม่อ่านจากชื่อ class (บทเรียน CLAUDE.md เรื่อง computed style)
// cookie pending ค่าใดก็ได้ (หน้าเช็กแค่มี cookie; ค่าที่ไม่ใช่ JWT = ไม่มีอีเมล → ขั้นอีเมล) ไม่มี token จริง/อีเมลใน step (spec 07 กฎ 30d4)
test.use({ evidenceTarget: { feature: "line-login", taskId: "LINE-N11" } })

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]

const box = async (locator: Locator) => {
  await expect(locator).toBeVisible({ timeout: 30_000 })
  const b = await locator.boundingBox()
  expect(b, "อ่านตำแหน่งของฟอร์มได้").not.toBeNull()
  return b!
}

const noHorizontalScroll = async (page: Page) => {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(scrollWidth, "ไม่มี scroll แนวนอน (scrollWidth ≤ clientWidth)").toBeLessThanOrEqual(clientWidth)
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test(`AC-370 (1)(3): ฟอร์มสมัครด้วย LINE อยู่ตำแหน่งและกว้างเท่าฟอร์ม login (${viewport.width})`, async ({
      page,
      context,
      baseURL,
      step,
      evidence,
    }) => {
      let login = { x: 0, width: 0 }
      await step("หน้า login (ไม่มี session) → ตำแหน่งของ login-page", async () => {
        await page.goto(`/${CC}/account`)
        login = await box(page.getByTestId("login-page"))
      })

      await step("หน้า line/complete (มี cookie _line_pending) → ตำแหน่งเดียวกับ login-page", async () => {
        await context.addCookies([{ name: "_line_pending", value: "e2e-line-n11", url: baseURL! }])
        await page.goto(`/${CC}/account/line/complete`)
        const form = await box(page.getByTestId("line-complete-form"))
        await expect(page.getByTestId("line-complete-email-input")).toBeVisible()
        expect(Math.abs(form.x - login.x), "ขอบซ้ายของ line-complete-form ตรงกับ login-page (≤ 1px)").toBeLessThanOrEqual(1)
        expect(Math.abs(form.width - login.width), "ความกว้างของ line-complete-form เท่ากับ login-page (≤ 1px)").toBeLessThanOrEqual(1)
        await noHorizontalScroll(page)
      })
      await evidence(`ac370-store-complete-${viewport.width}`)
    })

    test(`AC-370 (2)(3): ฟอร์มสมัคร affiliate ด้วย LINE อยู่กลางจอ (${viewport.width})`, async ({
      page,
      context,
      baseURL,
      step,
      evidence,
    }) => {
      await step("หน้า affiliate/line/complete (มี cookie _line_affiliate_pending) → ขั้นอีเมล", async () => {
        await context.addCookies([{ name: "_line_affiliate_pending", value: "e2e-line-n11", url: baseURL! }])
        await page.goto(`/${CC}/affiliate/line/complete`)
        const form = await box(page.getByTestId("affiliate-line-complete-form"))
        if (viewport.width === 1280) {
          const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
          expect(
            Math.abs(form.x + form.width / 2 - clientWidth / 2),
            "กลางของ affiliate-line-complete-form ตรงกลางจอ (≤ 1px)"
          ).toBeLessThanOrEqual(1)
        }
        await noHorizontalScroll(page)
      })
      if (viewport.width === 1280) await evidence("ac370-affiliate-complete-1280")
    })
  })
}
