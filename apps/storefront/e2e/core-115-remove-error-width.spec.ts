import crypto from "node:crypto"

import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { CART_EDIT_PAID_MESSAGE } from "../src/lib/util/checkout-error"
import { deleteAllThenExpectOk } from "./support/cleanup"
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

/** ลูกค้าใหม่ที่ล็อกอินแล้วและมี cart 2 line ของ t-shirt (seed) — แบบเดียวกับ core-19c
 * CORE-119: `extraVariantIds` = line เพิ่มก่อน t-shirt (quantity 1) */
async function customerWithLines(
  request: APIRequestContext,
  context: BrowserContext,
  baseURL: string,
  extraVariantIds: string[] = []
) {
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
  const tShirt: string[] = products[0].variants.slice(0, 2).map((v: { id: string }) => v.id)
  for (const variantId of [...extraVariantIds, ...tShirt]) {
    await ok(
      await request.post(`${BACKEND_URL}/store/carts/${cart.id}/line-items`, {
        headers,
        data: { variant_id: variantId, quantity: 1 },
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
    await customerWithLines(request, context, baseURL!)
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

// CORE-119 (spec 01 กฎข้อ 180, AC-304): ที่ 1024–1279 กล่องปุ่มลบ + จำนวนกว้าง ≤ 192px — ราคาต่อชิ้นหลักแสน (฿999,999.00) + error ยาวสุด
// ตารางไม่ล้น container; ≥ 1280 คง 256px (review #764: ที่ 1024 กล่อง 256px + ราคาหลักแสนล้น container 5px)
test.describe("AC-304: ราคาหลักแสน + error ของปุ่มลบ /th/cart", () => {
  test.use({ evidenceTarget: { feature: "r59", taskId: "CORE-119" } })

  // ราคา 6 หลักที่กว้างสุด (มีทศนิยม — จำนวนเต็มแสดง "฿999,999" ไม่มี .00) + 2 line ของ t-shirt (seed) ในตารางเดียวกัน:
  // ชื่อของ t-shirt กำหนดความกว้างขั้นต่ำของคอลัมน์ชื่อ — ชุดนี้ซ้ำผลของ review #764 บน develop (1024: scrollWidth 581 > 576)
  const UNIT_PRICE = 999_999.99
  const BOX_MAX = [
    { viewport: { width: 1024, height: 768 }, max: 192 },
    { viewport: { width: 1280, height: 720 }, max: 256 },
  ]
  let productId: string | undefined
  let variantId: string | undefined

  test.afterAll(async ({ request }) => {
    await deleteAllThenExpectOk(request, await adminHeaders(request), [productId && `/admin/products/${productId}`])
  })

  /** สินค้าราคา ฿999,999 ต่อชิ้น (admin API, manage_inventory: false) — สร้างครั้งเดียวใน test แรก ลบใน afterAll */
  async function expensiveVariant(request: APIRequestContext) {
    if (variantId) return variantId
    const admin = await adminHeaders(request)
    const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
    const { sales_channels } = await get("/admin/sales-channels?limit=1")
    const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
    const handle = `e2e-core119-${Date.now()}${crypto.randomInt(1e6)}`
    const { product } = await ok(
      await request.post(`${BACKEND_URL}/admin/products?fields=id,*variants`, {
        headers: admin,
        data: {
          title: "CORE-119 ราคาหลักแสน",
          handle,
          status: "published",
          shipping_profile_id: shipping_profiles[0].id,
          sales_channels: [{ id: sales_channels[0].id }],
          options: [{ title: "Size", values: ["Free"] }],
          variants: [
            {
              title: "Free",
              sku: handle.toUpperCase(),
              options: { Size: "Free" },
              manage_inventory: false,
              prices: [{ currency_code: "thb", amount: UNIT_PRICE }],
            },
          ],
        },
      }),
      "create product"
    )
    productId = product.id
    variantId = product.variants[0].id as string
    return variantId
  }

  for (const { viewport, max } of BOX_MAX) {
    test(`${viewport.width}px: ตารางไม่ล้น ราคาอยู่ในตาราง กล่องปุ่มลบ + จำนวน ≤ ${max}px`, async ({
      page,
      context,
      request,
      baseURL,
      step,
      evidence,
    }) => {
      await page.setViewportSize(viewport)
      await customerWithLines(request, context, baseURL!, [await expensiveVariant(request)])
      await page.goto(`/${CC}/cart`)
      await expect(page.getByTestId("product-row")).toHaveCount(3)
      const row = page.getByTestId("product-row").filter({ has: page.getByTestId("product-unit-price").filter({ hasText: "999,999" }) })
      await expect(row).toHaveCount(1)

      await step("กดลบโดย server action ตอบ 500 → error ไทย แล้วแทนด้วย CART_EDIT_PAID_MESSAGE", async () => {
        const failedCount = await failNextServerAction(page)
        await row.getByTestId("product-delete-button").click()
        await expect.poll(failedCount).toBe(1)
        const error = row.getByTestId("cart-item-remove-error")
        await expect(error).toBeVisible({ timeout: 5000 })
        expect((await error.textContent()) ?? "").toMatch(THAI)
        await error.evaluate((el, text) => {
          el.textContent = text
        }, CART_EDIT_PAID_MESSAGE)
        await expect(error).toHaveText(CART_EDIT_PAID_MESSAGE)
      })

      await step(`ตารางไม่ล้น container, ราคาอยู่ในตาราง, กล่อง ≤ ${max}px`, async () => {
        const m = await page.evaluate(() => {
          const container = document.querySelector('[data-slot="table-container"]')!
          const row = [...container.querySelectorAll('[data-testid="product-row"]')].find((r) =>
            r.querySelector('[data-testid="product-unit-price"]')?.textContent?.includes("999,999")
          )!
          const price = row.querySelector('[data-testid="product-unit-price"]')!
          // ปุ่มลบอยู่ใน wrapper `display: contents` ของ DeleteButton (ไม่มีกล่อง) — กล่องจริงคือ ancestor แรกที่ไม่ใช่ contents
          let box = row.querySelector('[data-testid="product-delete-button"]')!.parentElement!
          while (getComputedStyle(box).display === "contents") box = box.parentElement!
          return {
            scrollWidth: container.scrollWidth,
            clientWidth: container.clientWidth,
            containerRight: container.getBoundingClientRect().right,
            priceRight: price.getBoundingClientRect().right,
            boxWidth: box.getBoundingClientRect().width,
            pageScrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }
        })
        expect(m.innerWidth).toBe(viewport.width)
        expect(m.scrollWidth, "table-container scrollWidth ≤ clientWidth").toBeLessThanOrEqual(m.clientWidth)
        expect(m.priceRight, "product-unit-price right ≤ table-container right").toBeLessThanOrEqual(m.containerRight + 0.5)
        expect(m.boxWidth, "กล่องปุ่มลบ + จำนวนมีความกว้าง").toBeGreaterThan(0)
        expect(m.boxWidth, `กล่องปุ่มลบ + จำนวน ≤ ${max}px`).toBeLessThanOrEqual(max + 0.5)
        expect(m.pageScrollWidth, "หน้าไม่เลื่อนแนวนอน").toBeLessThanOrEqual(viewport.width)
        await evidence(`0${BOX_MAX.findIndex((b) => b.max === max) + 1}-price-999999-${viewport.width}`)
      })
    })
  }
})
