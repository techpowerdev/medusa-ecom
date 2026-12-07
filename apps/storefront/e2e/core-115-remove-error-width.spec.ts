import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { CART_EDIT_PAID_MESSAGE } from "../src/lib/util/checkout-error"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { THAI } from "./support/thai-text"

// CORE-115 (spec 01 กฎข้อ 176, AC-293): `/cart` (type="full") — ข้อความ `cart-item-remove-error` ทุกความยาวตัดบรรทัดในคอลัมน์จำนวน
// ตารางไม่ล้น `[data-slot=table-container]`, ราคาต่อชิ้นอยู่ในตาราง, หน้าไม่เลื่อนแนวนอน
// ทำให้เกิด error แบบเดียวกับ core-19c (server action ตอบ 500) แล้วแทนข้อความด้วย CART_EDIT_PAID_MESSAGE (ยาวสุดของทางนี้) เพื่อตรวจ layout
test.use({ evidenceTarget: { feature: "r58", taskId: "CORE-115" } })

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 375, height: 812 },
]

/** ลูกค้าใหม่ที่ล็อกอินแล้วและมี cart 2 line ของ t-shirt (seed) — แบบเดียวกับ core-19c */
async function customerWithTwoLines(request: APIRequestContext, context: BrowserContext, baseURL: string) {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers }), "regions")
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
  const { cart } = await ok(
    await request.post(`${BACKEND_URL}/store/carts`, { headers, data: { region_id: region.id } }),
    "create cart"
  )
  const { products } = await ok(
    await request.get(`${BACKEND_URL}/store/products?handle=t-shirt&fields=id,*variants`, { headers }),
    "t-shirt"
  )
  for (const variant of products[0].variants.slice(0, 2)) {
    await ok(
      await request.post(`${BACKEND_URL}/store/carts/${cart.id}/line-items`, {
        headers,
        data: { variant_id: variant.id, quantity: 1 },
      }),
      "add line item"
    )
  }
  await signInAs(context, baseURL, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cart.id, url: baseURL }])
}

/** server action ถัดไป (การลบ line) ตอบ 500 ครั้งเดียว — เปิดหลังหน้าโหลดเสร็จ ก่อนกดลบ (core-19c) */
async function failNextServerAction(page: Page) {
  let failed = 0
  await page.route("**/*", async (route) => {
    if (failed === 0 && isServerAction(route.request())) {
      failed++
      await route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" })
      return
    }
    await route.fallback()
  })
  return () => failed
}

for (const viewport of VIEWPORTS) {
  test(`AC-293: error ของปุ่มลบ (ข้อความยาวสุด) ไม่ดันคอลัมน์ราคาออกนอกตาราง /th/cart (${viewport.width}px)`, async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    await page.setViewportSize(viewport)
    await customerWithTwoLines(request, context, baseURL!)
    await page.goto(`/${CC}/cart`)
    const row = page.getByTestId("product-row").first()
    await expect(page.getByTestId("product-row")).toHaveCount(2)

    await step("กดลบ line แรกโดย server action ตอบ 500 → error ไทย", async () => {
      const failedCount = await failNextServerAction(page)
      await row.getByTestId("product-delete-button").click()
      await expect.poll(failedCount).toBe(1)
      const error = row.getByTestId("cart-item-remove-error")
      await expect(error).toBeVisible({ timeout: 5000 })
      expect((await error.textContent()) ?? "").toMatch(THAI)
    })

    await step("แทนข้อความด้วย CART_EDIT_PAID_MESSAGE → ตารางไม่ล้น ราคาอยู่ในตาราง หน้าไม่เลื่อนแนวนอน", async () => {
      expect(CART_EDIT_PAID_MESSAGE).toMatch(THAI)
      await row.getByTestId("cart-item-remove-error").evaluate((el, text) => {
        el.textContent = text
      }, CART_EDIT_PAID_MESSAGE)
      await expect(row.getByTestId("cart-item-remove-error")).toHaveText(CART_EDIT_PAID_MESSAGE)
      const m = await page.evaluate(() => {
        const container = document.querySelector('[data-slot="table-container"]')!
        const row = container.querySelector('[data-testid="product-row"]')!
        const price = row.querySelector('[data-testid="product-unit-price"]')!
        const error = row.querySelector('[data-testid="cart-item-remove-error"]')!
        return {
          scrollWidth: container.scrollWidth,
          clientWidth: container.clientWidth,
          containerRight: container.getBoundingClientRect().right,
          priceRight: price.getBoundingClientRect().right,
          errorRight: error.getBoundingClientRect().right,
          pageScrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }
      })
      expect(m.innerWidth).toBe(viewport.width)
      expect(m.scrollWidth, "table-container scrollWidth ≤ clientWidth").toBeLessThanOrEqual(m.clientWidth)
      expect(m.priceRight, "product-unit-price right ≤ table-container right").toBeLessThanOrEqual(m.containerRight + 0.5)
      expect(m.errorRight, "cart-item-remove-error right ≤ table-container right").toBeLessThanOrEqual(m.containerRight + 0.5)
      expect(m.pageScrollWidth, "หน้าไม่เลื่อนแนวนอน").toBeLessThanOrEqual(viewport.width)
      await evidence(`0${VIEWPORTS.indexOf(viewport) + 1}-remove-error-${viewport.width}`)
    })
  })
}
