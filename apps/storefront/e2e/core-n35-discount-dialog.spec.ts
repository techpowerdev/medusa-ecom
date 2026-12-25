import type { Page } from "@playwright/test"

import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "../src/lib/forms/discount"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { openDiscountDialog } from "./support/discount"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { createPublicPromotion } from "./support/promotion"
import { addToCartFromPdp } from "./support/server-action"
import { THAI } from "./support/thai-text"

// CORE-N35 (spec 01 กฎข้อ 217, AC-657): ช่องกรอกโค้ด + การ์ดโค้ดสาธารณะอยู่ใน dialog `discount-dialog`
// สรุปคำสั่งซื้อเหลือปุ่มเปิด + "มี N โค้ดให้เลือก" + แถวโค้ดที่ใช้แล้ว; ใส่สำเร็จแล้วปิด dialog (focus กลับปุ่มเปิด)
// รายการมาจาก `GET /store/promotion-codes` ที่ storefront cache (ADR-017) → รอโค้ดใหม่ด้วยการ reload (แบบ core-n32)
test.use({ evidenceTarget: { feature: "r76", taskId: "CORE-N35" } })

const RUN = `${Date.now()}`
const PUBTEN = `PUBTEN${RUN}`
const PUBPROD = `PUBPROD${RUN}`
const CACHE_WAIT_MS = 150_000

const card = (page: Page, code: string) => page.locator(`[data-testid="public-promo-card"][data-code="${code}"]`)
const dialogOf = (page: Page) => page.getByTestId("discount-dialog")
const trigger = (page: Page) => page.locator('[data-testid="add-discount-button"]:visible')

/** reload จนการ์ดของ code ขึ้นใน dialog (cache ของรายการหมดอายุ) แล้วปิด dialog — ทุกขั้นเริ่มจาก dialog ปิด */
async function waitForCard(page: Page, path: string, code: string) {
  await expect(async () => {
    await page.goto(path)
    await openDiscountDialog(page)
    await expect(card(page, code)).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: CACHE_WAIT_MS, intervals: [5_000] })
  await page.keyboard.press("Escape")
  await expect(dialogOf(page)).toHaveCount(0)
}

test("AC-657: dialog โค้ดส่วนลดที่ /cart และ checkout (390, 1280) — ก่อนเปิดไม่มีการ์ด, error ค้างเปิด, สำเร็จปิด, ใช้แล้ว, ESC", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(600_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { products } = await ok(
    await request.get(`${BACKEND_URL}/admin/products?handle=sweatshirt&fields=id`, { headers: admin }),
    "sweatshirt"
  )
  const ids: string[] = []
  try {
    ids.push(await createPublicPromotion(request, admin, PUBTEN))
    ids.push(await createPublicPromotion(request, admin, PUBPROD, { targetProductId: products[0].id }))

    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL!, customer)
    await page.goto(`/${CC}/products/t-shirt`)
    await addToCartFromPdp(page, { request, pk, customer })
    await waitForCard(page, `/${CC}/cart`, PUBTEN)

    const cases = [
      { path: "cart", viewport: { width: 390, height: 844 } },
      { path: "cart", viewport: { width: 1280, height: 800 } },
      { path: "checkout?step=address", viewport: { width: 390, height: 844 } },
      { path: "checkout?step=address", viewport: { width: 1280, height: 800 } },
    ]
    for (const [index, { path, viewport }] of cases.entries()) {
      const name = `${path.split("?")[0]}-${viewport.width}`
      // ภาพ evidence ≤ 5 รูป: cart 390 (ก่อน/เปิด) + cart 1280 (เปิด) + checkout 390/1280 (เปิด)
      await step(`${name} (1) ก่อนเปิด: ไม่มีการ์ดใน DOM, public-promo-count ไทย`, async () => {
        await page.setViewportSize(viewport)
        await page.goto(`/${CC}/${path}`)
        await expect(trigger(page)).toBeVisible()
        await expect(page.getByTestId("public-promo-list")).toHaveCount(0)
        await expect(page.getByTestId("public-promo-card")).toHaveCount(0)
        await expect(page.getByTestId("discount-dialog")).toHaveCount(0)
        const count = page.locator('[data-testid="public-promo-count"]:visible')
        await expect(count).toHaveText(THAI)
        await expect(trigger(page)).toHaveAttribute("aria-describedby", (await count.getAttribute("id"))!)
        if (index === 0) await evidence(`01-${name}-closed`)
      })

      await step(`${name} (2) เปิด: dialog อยู่ใน viewport ไม่ล้นแนวนอน มีการ์ด ${PUBTEN}`, async () => {
        await trigger(page).click()
        const dialog = dialogOf(page)
        await expect(dialog).toBeVisible()
        await expect(card(page, PUBTEN)).toBeVisible()
        await expect(dialog.getByTestId("public-promo-list")).toContainText("เลือกโค้ดของร้าน")
        // รอ animation zoom-in จบก่อนวัดกรอบ
        await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))))
        const box = (await dialog.boundingBox())!
        const { innerWidth, innerHeight, pageScroll, dialogScroll, dialogClient } = await dialog.evaluate((el) => ({
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          pageScroll: document.documentElement.scrollWidth,
          dialogScroll: el.scrollWidth,
          dialogClient: el.clientWidth,
        }))
        expect(box.x, "ขอบซ้ายกล่อง ≥ 0").toBeGreaterThanOrEqual(0)
        expect(box.y, "ขอบบนกล่อง ≥ 0").toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, "ขอบขวากล่อง ≤ innerWidth").toBeLessThanOrEqual(innerWidth)
        expect(box.y + box.height, "ขอบล่างกล่อง ≤ innerHeight").toBeLessThanOrEqual(innerHeight)
        expect(pageScroll, "หน้า: scrollWidth ≤ innerWidth").toBeLessThanOrEqual(innerWidth)
        expect(dialogScroll, "กล่อง: ไม่ล้นแนวนอน").toBeLessThanOrEqual(dialogClient)
        if (index === 0) await evidence(`02-${name}-open`)
        else if (viewport.width === 1280 || path !== "cart") await evidence(`0${index + 2}-${name}-open`)
      })

      await step(`${name} (3) ${PUBPROD} (สินค้าไม่อยู่ในตะกร้า) → public-promo-error ใต้การ์ด และ dialog ยังเปิด`, async () => {
        await card(page, PUBPROD).getByTestId("public-promo-apply").click()
        await expect(card(page, PUBPROD).getByTestId("public-promo-error")).toHaveText(PROMOTION_NOT_APPLICABLE)
        expect(PROMOTION_NOT_APPLICABLE).not.toBe(PROMOTION_FAILED)
        await expect(dialogOf(page)).toBeVisible()
      })

      await step(`${name} (4) ${PUBTEN} → dialog ปิด, discount-row มีโค้ด, cart-discount > 0, focus ปุ่มเปิด`, async () => {
        await card(page, PUBTEN).getByTestId("public-promo-apply").click()
        await expect(dialogOf(page)).toHaveCount(0)
        await expect(page.getByTestId("discount-row").filter({ hasText: PUBTEN })).toHaveCount(1)
        await expect
          .poll(async () => Number(await page.locator('[data-testid="cart-discount"]:visible').first().getAttribute("data-value")))
          .toBeGreaterThan(0)
        await expect
          .poll(() => page.evaluate(() => document.activeElement?.getAttribute("data-testid")))
          .toBe("add-discount-button")
      })

      await step(`${name} (5) เปิดอีกครั้ง → ${PUBTEN} ใช้แล้ว disabled; ESC ปิด; ลบโค้ดคืนสภาพสำหรับรอบถัดไป`, async () => {
        await trigger(page).click()
        const apply = card(page, PUBTEN).getByTestId("public-promo-apply")
        await expect(apply).toHaveText("ใช้แล้ว")
        await expect(apply).toBeDisabled()
        await page.keyboard.press("Escape")
        await expect(dialogOf(page)).toHaveCount(0)
        await page.getByTestId("discount-row").filter({ hasText: PUBTEN }).getByTestId("remove-discount-button").click()
        await expect(page.getByTestId("discount-row")).toHaveCount(0)
      })
    }
  } finally {
    await deleteAllThenExpectOk(request, admin, ids.map((id) => `/admin/promotions/${id}`))
  }
})
