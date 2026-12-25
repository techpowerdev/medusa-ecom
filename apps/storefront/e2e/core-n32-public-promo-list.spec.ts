import type { APIRequestContext, Page } from "@playwright/test"

import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "../src/lib/forms/discount"
import { publicCodeTerms } from "../src/lib/util/public-promotion"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { openDiscountDialog } from "./support/discount"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  type Headers,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { addToCartFromPdp } from "./support/server-action"

// CORE-N32 (spec 01 กฎข้อ 213–214, AC-646): การ์ดโค้ดส่วนลดสาธารณะใน /cart และ checkout + ปุ่ม "ใช้โค้ด"
// รายการมาจาก `GET /store/promotion-codes` (CORE-N29) ที่ storefront cache ~60 วินาที (ADR-017) → รอการ์ดด้วยการ reload
test.use({ evidenceTarget: { feature: "r76", taskId: "CORE-N32" } })

const RUN = `${Date.now()}`
const PUBTEN = `PUBTEN${RUN}`
const PUBPROD = `PUBPROD${RUN}`
const HIDDEN = `HIDDEN${RUN}`
// cache ของรายการ (revalidate 60 วิ แบบ stale-while-revalidate) — รอบที่ช้าสุด ≈ 60 วิ + 1 request
const CACHE_WAIT_MS = 150_000

async function createCode(
  request: APIRequestContext,
  admin: Headers,
  code: string,
  { flag, targetProductId }: { flag: boolean; targetProductId?: string }
): Promise<string> {
  const body = await ok(
    await request.post(`${BACKEND_URL}/admin/promotions`, {
      headers: admin,
      data: {
        code,
        type: "standard",
        status: "active",
        is_automatic: false,
        ...(flag ? { metadata: { storefront_public: true } } : {}),
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "across",
          value: 10,
          ...(targetProductId
            ? { target_rules: [{ attribute: "items.product.id", operator: "in", values: [targetProductId] }] }
            : {}),
        },
      },
    }),
    `create promotion ${code}`
  )
  return body.promotion.id as string
}

const card = (page: Page, code: string) => page.locator(`[data-testid="public-promo-card"][data-code="${code}"]`)

/** reload จนการ์ดของ code ขึ้น (cache ของรายการหมดอายุ) — CORE-N35 (กฎข้อ 217): การ์ดอยู่ใน dialog จึงเปิดก่อนตรวจ */
async function waitForCard(page: Page, path: string, code: string) {
  await expect(async () => {
    await page.goto(path)
    await openDiscountDialog(page)
    await expect(card(page, code)).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: CACHE_WAIT_MS, intervals: [5_000] })
}

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test("AC-646: การ์ดโค้ดสาธารณะใน /cart (390, 1280) + ใช้โค้ด + error ใต้การ์ด + checkout", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(420_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { products } = await ok(
    await request.get(`${BACKEND_URL}/admin/products?handle=sweatshirt&fields=id`, { headers: admin }),
    "sweatshirt"
  )
  const ids: string[] = []
  try {
    ids.push(await createCode(request, admin, PUBTEN, { flag: true }))
    ids.push(await createCode(request, admin, PUBPROD, { flag: true, targetProductId: products[0].id }))
    ids.push(await createCode(request, admin, HIDDEN, { flag: false }))

    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL!, customer)
    await page.goto(`/${CC}/products/t-shirt`)
    await addToCartFromPdp(page, { request, pk, customer })

    await step("390: การ์ด PUBTEN/PUBPROD แสดง ไม่มี HIDDEN; headline ตาม publicCodeTerms; ไม่ล้นแนวนอน", async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await waitForCard(page, `/${CC}/cart`, PUBTEN)
      await expect(page.getByTestId("public-promo-list")).toBeVisible()
      await expect(card(page, PUBPROD)).toBeVisible()
      await expect(card(page, HIDDEN)).toHaveCount(0)
      const terms = publicCodeTerms({
        code: PUBTEN,
        type: "percentage",
        value: 10,
        currency_code: null,
        target: "items",
        allocation: "across",
        max_quantity: null,
        limited_items: false,
        ends_at: null,
      })
      await expect(card(page, PUBTEN).getByTestId("public-promo-headline")).toHaveText(terms.headline)
      await expect(card(page, PUBTEN).getByTestId("public-promo-code")).toHaveText(PUBTEN)
      await expect(card(page, PUBPROD).getByTestId("public-promo-detail")).toHaveText(["เฉพาะสินค้าที่ร่วมรายการ"])
      await expect(card(page, PUBTEN).getByTestId("public-promo-apply")).toBeEnabled()
      expect(await noHorizontalScroll(page), "390: scrollWidth ≤ innerWidth").toBe(true)
      await card(page, PUBTEN).scrollIntoViewIfNeeded()
      await evidence("01-cart-public-promo-390")
    })

    await step("1280: การ์ดชุดเดียวกัน", async () => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`/${CC}/cart`)
      await openDiscountDialog(page)
      await expect(card(page, PUBTEN)).toBeVisible()
      await expect(card(page, PUBPROD)).toBeVisible()
      await expect(card(page, HIDDEN)).toHaveCount(0)
      await evidence("02-cart-public-promo-1280")
    })

    await step("คลิก ใช้โค้ด ของ PUBTEN → discount-row มี PUBTEN, cart-discount > 0, ปุ่ม ใช้แล้ว disabled", async () => {
      await card(page, PUBTEN).getByTestId("public-promo-apply").click()
      await expect(page.getByTestId("discount-row").filter({ hasText: PUBTEN })).toHaveCount(1)
      await expect
        .poll(async () => Number(await page.getByTestId("cart-discount").getAttribute("data-value")))
        .toBeGreaterThan(0)
      // CORE-N35 (กฎข้อ 217f): ใส่สำเร็จแล้ว dialog ปิด — เปิดอีกครั้งเพื่อตรวจปุ่ม "ใช้แล้ว"
      await expect(page.getByTestId("discount-dialog")).toHaveCount(0)
      await openDiscountDialog(page)
      const apply = card(page, PUBTEN).getByTestId("public-promo-apply")
      await expect(apply).toBeDisabled()
      await expect(apply).toHaveText("ใช้แล้ว")
    })

    await step("คลิก ใช้โค้ด ของ PUBPROD (สินค้าไม่อยู่ในตะกร้า) → public-promo-error ใต้การ์ด = PROMOTION_NOT_APPLICABLE", async () => {
      await card(page, PUBPROD).getByTestId("public-promo-apply").click()
      const error = card(page, PUBPROD).getByTestId("public-promo-error")
      await expect(error).toHaveText(PROMOTION_NOT_APPLICABLE)
      expect(PROMOTION_NOT_APPLICABLE).not.toBe(PROMOTION_FAILED)
      await expect(card(page, PUBTEN).getByTestId("public-promo-error")).toHaveCount(0)
      await expect(page.getByTestId("discount-row").filter({ hasText: PUBPROD })).toHaveCount(0)
      await evidence("03-cart-public-promo-applied-1280")
    })

    for (const viewport of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await step(`checkout @${viewport.width}: มี public-promo-list และ PUBTEN เป็น ใช้แล้ว`, async () => {
        await page.setViewportSize(viewport)
        await page.goto(`/${CC}/checkout?step=address`)
        await openDiscountDialog(page)
        await expect(page.getByTestId("public-promo-list")).toBeVisible()
        await expect(card(page, PUBTEN).getByTestId("public-promo-apply")).toHaveText("ใช้แล้ว")
        await expect(card(page, PUBPROD).getByTestId("public-promo-apply")).toBeEnabled()
        expect(await noHorizontalScroll(page), `${viewport.width}: scrollWidth ≤ innerWidth`).toBe(true)
        if (viewport.width === 390) {
          await card(page, PUBPROD).scrollIntoViewIfNeeded()
          await evidence("04-checkout-public-promo-390")
        }
      })
    }
  } finally {
    await deleteAllThenExpectOk(request, admin, ids.map((id) => `/admin/promotions/${id}`))
  }
})
