import type { Page } from "@playwright/test"

import { SESSION_EXPIRED_NOTICE } from "../src/lib/util/login-notice"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { staleSession } from "./support/session"

// CORE-118 (spec 01 กฎข้อ 179, AC-303): ขั้น review ที่ scroll ลงไปแล้ว session หมด กดยืนยันคำสั่งซื้อ → router.push ไปหน้า login
// พาตำแหน่ง scroll มาด้วย — notice `session_expired` ต้องอยู่ใต้ขอบล่างของ <header> sticky ทั้งก้อน (ไม่ถูกบัง)
// เปิดหน้า login พร้อม notice ตรงๆ → notice ไม่ถูกบังอยู่แล้ว หน้าต้องไม่ scroll เอง (scrollY = 0 — ห้าม block "start")
// setup แบบ pay-29-place-order-session-expired (manual payment — ไม่ใช้ Stripe) หา element ด้วย data-testid
test.use({ evidenceTarget: { feature: "r59", taskId: "CORE-118" } })

const MANUAL = "pp_system_default"
const NOTICE = "login-session-expired-notice"
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]

/** ขอบบนของ notice ≥ ขอบล่างของ header และจุดกลาง notice เป็น notice เอง (ไม่มีอะไรทับ) */
async function expectNoticeBelowHeader(page: Page) {
  const notice = page.getByTestId(NOTICE)
  await expect(notice).toBeVisible({ timeout: 15_000 })
  await expect(notice).toHaveText(SESSION_EXPIRED_NOTICE)
  // effect ของหน้า login scroll หลัง mount — รอให้ตำแหน่งนิ่งก่อนวัด
  await expect
    .poll(
      () =>
        notice.evaluate((el) => {
          const header = document.querySelector("header")!.getBoundingClientRect()
          const r = el.getBoundingClientRect()
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          return { belowHeader: r.top >= header.bottom, hitsNotice: !!hit && el.contains(hit) }
        }),
      { message: "notice อยู่ใต้ header และ elementFromPoint กลาง notice เป็น notice", timeout: 10_000 }
    )
    .toEqual({ belowHeader: true, hitsNotice: true })
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test(`AC-303: ขั้น review scroll ลงสุด + session หมด กดยืนยันคำสั่งซื้อ → notice ไม่ถูก header บัง (${viewport.width})`, async ({
      page,
      context,
      request,
      baseURL,
      step,
      evidence,
    }) => {
      test.setTimeout(120_000)
      const pk = await publishableKey(request, await adminHeaders(request))
      const customer = await createCustomer(request, pk)
      await signInAs(context, baseURL!, customer)

      await step("ขั้น review ด้วย manual payment แล้ว scroll ลงสุด", async () => {
        const cartId = await cartReadyForPayment(request, pk, customer)
        await ok(
          await request.post(`${BACKEND_URL}/store/customers/me`, {
            headers: { "x-publishable-api-key": pk, authorization: `Bearer ${customer.token}` },
            data: { metadata: { active_cart_id: cartId } },
          }),
          "active_cart_id"
        )
        await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
        await page.goto(`/${CC}/checkout?step=payment`)
        await page.getByTestId(`payment-option-${MANUAL}`).click()
        const submit = page.getByTestId("submit-payment-button")
        await expect(submit).toBeEnabled()
        await submit.click()
        await expect(page.getByTestId("submit-order-button")).toBeEnabled({ timeout: 15_000 })
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        await expect.poll(() => page.evaluate(() => window.scrollY), { message: "หน้า review scroll ลงแล้ว" }).toBeGreaterThan(0)
      })

      await step("session หมดแล้วกดยืนยันคำสั่งซื้อ → หน้า login, notice อยู่ใต้ header", async () => {
        await staleSession(context, baseURL!, customer)
        await page.getByTestId("submit-order-button").click()
        await expect(page).toHaveURL(
          (url) => url.pathname === `/${CC}/account` && url.searchParams.get("notice") === "session_expired",
          { timeout: 30_000 }
        )
        await expectNoticeBelowHeader(page)
        await evidence(`01-review-redirect-notice-${viewport.width}`)
      })
    })

    test(`AC-303: เปิด /account?notice=session_expired ตรงๆ → notice ไม่ถูกบังและหน้าไม่ scroll เอง (${viewport.width})`, async ({
      page,
      evidence,
    }) => {
      await page.goto(`/${CC}/account?notice=session_expired`)
      await expectNoticeBelowHeader(page)
      expect(await page.evaluate(() => window.scrollY), "scrollY = 0 (notice มองเห็นอยู่แล้ว ไม่ scroll)").toBe(0)
      await evidence(`02-direct-notice-${viewport.width}`)
    })
  })
}
