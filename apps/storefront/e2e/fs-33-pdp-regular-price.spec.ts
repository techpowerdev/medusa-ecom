import { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import {
  FLASH_LIMIT_IN_CART_TEXT,
  FLASH_LIMIT_USED_TEXT,
  FLASH_SOLD_OUT_TEXT,
  flashQtySplitText,
} from "../src/lib/util/flash-sale"
import { convertToLocale } from "../src/lib/util/money"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { chooseOption } from "./support/select"
import { cartIdOf } from "./support/stripe"
import { THAI } from "./support/thai-text"

// FS-33 (spec 03 กฎข้อ 38, AC-40 e2e): PDP/การ์ดไม่ปิดปุ่มเพราะสิทธิ์/cap flash — ส่วนที่เกินคิดราคาปกติ (backend กฎข้อ 35)
// (a) ใช้สิทธิ์ครบ → ปุ่มกดได้ ราคาปกติ (ไม่มีราคา flash/ขีดฆ่า) + ข้อความ; เพิ่มแล้วตะกร้าเป็นราคาเต็ม; ตะกร้ามีครบสิทธิ์ → ข้อความ "อยู่ในตะกร้าแล้ว"
// (b) cap ครบ + สต็อกมี → flash-sold-out ข้อความใหม่ ปุ่มกดได้ + การ์ด collection ราคาปกติ ไม่มี testid ขึ้นต้น flash- (FS-N4 กฎข้อ 56d)
// (c) S = 1 เลือก 3 → flash-qty-split (FieldError) ปุ่มกดได้; เลือก 1 → ไม่มี (d) ไม่ login → ราคา flash + flash-customer-limit ตามเดิม
// สินค้า/แคมเปญเฉพาะของแต่ละ test ปิดแคมเปญ/ลบสินค้าเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r52", taskId: "FS-33" } })

const PRICE = 1000

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]

/** สินค้า + แคมเปญ flash −20% ตาม `config`; คืน handle ด้วย (PDP เปิดด้วย handle) */
async function flashProduct(request: APIRequestContext, tag: string, config: Record<string, unknown>) {
  const { productId, variantId } = await createFlashProduct(request, admin, tag, 100)
  const campaignId = await createFlashCampaign(request, admin, tag, productId, config)
  const { product } = await ok(await request.get(`${BACKEND_URL}/admin/products/${productId}?fields=handle`, { headers: admin }), "product")
  return { productId, variantId, campaignId, handle: product.handle as string }
}

async function loginCustomer(context: BrowserContext, request: APIRequestContext, baseURL: string) {
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL, customer)
  return customer
}

const storeHeaders = (customer: Customer) => ({ authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk })

/** ปุ่มหลัก (และแถบล่างของมือถือที่ 375 — แสดงเมื่อฟอร์มหลักพ้นจอ) กดได้ */
async function expectButtonsEnabled(page: Page, width: number) {
  await expect(page.getByTestId("add-product-button")).toBeEnabled()
  await expect(page.getByTestId("add-product-button")).not.toHaveAttribute("aria-busy", "true")
  if (width < 1024) {
    // แถบล่างแสดงเมื่อฟอร์มหลักพ้นจอ (CORE-25) — เลื่อนลงสุดหน้า (Radix Select ที่เพิ่งปิดอาจยังล็อก wheel ชั่วครู่)
    await expect(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await expect(page.getByTestId("mobile-cart-button")).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 10_000 })
    await expect(page.getByTestId("mobile-cart-button")).toBeEnabled()
    await page.evaluate(() => window.scrollTo(0, 0))
  }
}

async function expectRegularPrice(page: Page) {
  await expect(page.getByTestId("product-container").getByTestId("flash-price")).toHaveCount(0)
  await expect(page.getByTestId("product-container").getByTestId("flash-original-price")).toHaveCount(0)
  const line = await page.getByTestId("product-price").evaluate((el) => getComputedStyle(el).textDecorationLine)
  expect(line, "product-price ไม่ขีดฆ่า").not.toContain("line-through")
}

for (const viewport of VIEWPORTS) {
  test(`(a) ${viewport.width}px: ใช้สิทธิ์ครบ → ปุ่มกดได้ ราคาปกติ + flash-customer-limit-reached; เพิ่มแล้วตะกร้าราคาเต็ม`, async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize(viewport)
    const p = await flashProduct(request, `FS33A${viewport.width}`, { per_customer_limit: 1 })
    try {
      const customer = await loginCustomer(context, request, baseURL!)
      await placeOrder(request, pk, customer, { variant: p.variantId, quantity: 1 })

      await step("PDP: ข้อความใช้สิทธิ์ครบ อักษรไทย, ไม่มีราคา flash, product-price ไม่ขีดฆ่า, ปุ่มกดได้", async () => {
        await page.goto(`/${CC}/products/${p.handle}`)
        const reached = page.getByTestId("flash-customer-limit-reached")
        await expect(reached).toHaveText(FLASH_LIMIT_USED_TEXT)
        await expect(reached).toHaveText(THAI)
        await expectRegularPrice(page)
        await expectButtonsEnabled(page, viewport.width)
        if (viewport.width === 1280) await evidence("01-pdp-limit-used-regular-price")
      })

      await step("กดเพิ่ม → ตะกร้ามี line ราคาปกติ (cart-total = total ของ API ไม่มี adjustment)", async () => {
        await page.getByTestId("add-product-button").click()
        await expect.poll(async () => (await context.cookies()).some((c) => c.name === "_medusa_cart_id"), { timeout: 15_000 }).toBe(true)
        const cartId = await cartIdOf(context)
        await expect
          .poll(
            async () =>
              (await ok(await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,*items`, { headers: storeHeaders(customer) }), "cart"))
                .cart.items.length,
            { timeout: 15_000 }
          )
          .toBe(1)
        const { cart } = await ok(
          await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,total,item_total,*items.adjustments`, { headers: storeHeaders(customer) }),
          "cart"
        )
        expect(cart.items[0].adjustments ?? []).toEqual([])
        expect(Number(cart.item_total)).toBe(PRICE)
        await page.goto(`/${CC}/cart`)
        await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: cart.total, currency_code: "thb" }))
      })

      // review #676: ใช้สิทธิ์ครบจาก order แล้วตะกร้ามีชิ้นราคาปกติ → PDP ยังเป็นข้อความ "ใช้สิทธิ์ครบแล้ว" ไม่ใช่ "อยู่ในตะกร้าแล้ว"
      await step("กลับมา PDP (ตะกร้ามีชิ้นราคาปกติ 1) → ข้อความยังเป็นใช้สิทธิ์ครบ ราคาปกติ ปุ่มกดได้", async () => {
        await page.goto(`/${CC}/products/${p.handle}`)
        await expect(page.getByTestId("add-product-button")).not.toHaveAttribute("aria-busy", "true")
        const reached = page.getByTestId("flash-customer-limit-reached")
        await expect(reached).toHaveText(FLASH_LIMIT_USED_TEXT)
        await expect(reached).not.toHaveText(FLASH_LIMIT_IN_CART_TEXT)
        await expectRegularPrice(page)
        await expectButtonsEnabled(page, viewport.width)
      })
    } finally {
      await endFlashCampaign(request, admin, p.campaignId)
    }
  })

  test(`(a) ${viewport.width}px: ตะกร้ามีครบสิทธิ์แล้ว (แทน AC-30 c) → ปุ่มกดได้ + ข้อความ "อยู่ในตะกร้าแล้ว"`, async ({
    page,
    context,
    request,
    baseURL,
  }) => {
    test.setTimeout(150_000)
    await page.setViewportSize(viewport)
    const p = await flashProduct(request, `FS33C${viewport.width}`, { per_customer_limit: 1 })
    try {
      const customer = await loginCustomer(context, request, baseURL!)
      const cartId = await cartReadyForPayment(request, pk, customer, { variant: p.variantId, quantity: 1 })
      await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
      await page.goto(`/${CC}/products/${p.handle}`)
      await expect(page.getByTestId("flash-customer-limit-reached")).toHaveText(FLASH_LIMIT_IN_CART_TEXT)
      await expectRegularPrice(page)
      await expectButtonsEnabled(page, viewport.width)
    } finally {
      await endFlashCampaign(request, admin, p.campaignId)
    }
  })

  test(`(b) ${viewport.width}px: แคมเปญ sold_out + สต็อกมี → flash-sold-out ข้อความใหม่ ปุ่มกดได้; การ์ด collection ราคาปกติ ไม่มี flash-*`, async ({
    page,
    context,
    request,
    baseURL,
    evidence,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize(viewport)
    const p = await flashProduct(request, `FS33B${viewport.width}`, { total_cap: 1, show_remaining: true })
    const run = `${Date.now()}`
    const { collection } = await ok(
      await request.post(`${BACKEND_URL}/admin/collections`, {
        headers: admin,
        data: { title: `FS-33 ${run}`, handle: `e2e-fs33-${viewport.width}-${run}` },
      }),
      "collection"
    )
    try {
      await ok(await request.post(`${BACKEND_URL}/admin/products/${p.productId}`, { headers: admin, data: { collection_id: collection.id } }), "product collection")
      await placeOrder(request, pk, await createCustomer(request, pk), { variant: p.variantId, quantity: 1 })
      await loginCustomer(context, request, baseURL!)

      await page.goto(`/${CC}/products/${p.handle}`)
      const soldOut = page.getByTestId("flash-sold-out")
      await expect(soldOut).toHaveText(FLASH_SOLD_OUT_TEXT)
      await expect(soldOut).toHaveText(THAI)
      await expectRegularPrice(page)
      await expectButtonsEnabled(page, viewport.width)
      if (viewport.width === 1280) await evidence("02-pdp-sold-out-buyable")

      await page.goto(`/${CC}/collections/${collection.handle}`)
      const card = page.getByTestId("product-wrapper")
      await expect(card).toHaveCount(1)
      await expect(card.getByTestId("price")).toHaveText(convertToLocale({ amount: PRICE, currency_code: "thb" }))
      await expect(card.locator('[data-testid^="flash-"]')).toHaveCount(0)
    } finally {
      await endFlashCampaign(request, admin, p.campaignId)
      await deleteAllThenExpectOk(request, admin, [`/admin/collections/${collection.id}`])
    }
  })

  test(`(c)(d) ${viewport.width}px: S = 1 เลือก 3 → flash-qty-split ปุ่มกดได้; เลือก 1 → ไม่มี; ไม่ login → ราคา flash + flash-customer-limit`, async ({
    page,
    context,
    request,
    baseURL,
    evidence,
  }) => {
    test.setTimeout(150_000)
    await page.setViewportSize(viewport)
    const p = await flashProduct(request, `FS33D${viewport.width}`, { per_customer_limit: 1 })
    try {
      // (d) ไม่ login ก่อน — เห็นราคา flash และจำกัดต่อคนตามกฎข้อ 28b
      await page.goto(`/${CC}/products/${p.handle}`)
      await expect(page.getByTestId("product-container").getByTestId("flash-price")).toBeVisible()
      await expect(page.getByTestId("flash-customer-limit")).toHaveText(THAI)
      await expect(page.getByTestId("flash-customer-limit")).toContainText("1")

      // (c) login สิทธิ์เหลือ 1 → เลือก 3
      await loginCustomer(context, request, baseURL!)
      await page.goto(`/${CC}/products/${p.handle}`)
      await expect(page.getByTestId("product-container").getByTestId("flash-price")).toBeVisible()
      await expect(page.getByTestId("add-product-button")).not.toHaveAttribute("aria-busy", "true")
      await chooseOption(page.getByTestId("product-quantity-select"), "3")
      const split = page.getByTestId("flash-qty-split")
      await expect(split).toHaveText(flashQtySplitText({ flash: 1, regular: 2 }))
      await expect(split).toHaveAttribute("data-slot", "field-error")
      await expect(split).toContainText("1")
      await expect(split).toContainText("2")
      await expectButtonsEnabled(page, viewport.width)
      if (viewport.width === 1280) await evidence("03-pdp-qty-split")
      await chooseOption(page.getByTestId("product-quantity-select"), "1")
      await expect(page.getByTestId("flash-qty-split")).toHaveCount(0)
    } finally {
      await endFlashCampaign(request, admin, p.campaignId)
    }
  })
}
