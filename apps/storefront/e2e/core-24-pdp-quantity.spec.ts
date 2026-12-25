import { Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  adminHeaders,
  createCustomer,
  publishableKey,
  signInAs,
  variantOf,
} from "./support/medusa"
import { isAddToCartBody, waitForServerAction } from "./support/server-action"
import { chooseOption, expectSelected, selectOptions } from "./support/select"

// CORE-24: spec 01 AC-94 (กฎข้อ 59) — ตัวเลือกจำนวนบน PDP ทั้งโหมด JS และ no-JS; หา element ด้วย data-testid เท่านั้น
// ข้อมูลตั้งต้นจาก seed (CORE-2): region Thailand, t-shirt
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-24" } })

const PRODUCT = "t-shirt"

/** line ของ cart ปัจจุบันใน browser (cookie `_medusa_cart_id`) อ่านด้วย token ของเจ้าของ cart */
async function cartLines(page: Page, customer: Customer, pk: string) {
  const cartId = (await page.context().cookies()).find((c) => c.name === "_medusa_cart_id")?.value
  expect(cartId, "cart cookie").toBeTruthy()
  const res = await page.request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,*items`, {
    headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
  })
  expect(res.status()).toBe(200)
  const items = (await res.json()).cart.items as { variant_id: string; quantity: number }[]
  return items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity }))
}

test("AC-94: (JS) เลือก 3 ใน product-quantity-select แล้วกดเพิ่มลง cart → cart มี line qty 3", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const { variantId } = await variantOf(request, pk, PRODUCT)
  await signInAs(context, baseURL!, customer)

  await step("PDP มีตัวเลือกจำนวน 1..10 ค่าเริ่มต้น 1", async () => {
    await page.goto(`/${CC}/products/${PRODUCT}`)
    const select = page.getByTestId("product-quantity-select")
    await expectSelected(select, "1")
    expect((await selectOptions(select)).options.map(([, text]) => text)).toEqual(Array.from({ length: 10 }, (_, i) => String(i + 1)))
  })

  await step("เลือก 3 แล้วกดเพิ่มลงตะกร้า (server action)", async () => {
    await chooseOption(page.getByTestId("product-quantity-select"), "3")
    const done = waitForServerAction(page, isAddToCartBody)
    await page.getByTestId("add-product-button").click()
    await done
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
    await evidence("01-js-quantity-3")
  })

  await step("cart มี line ของ variant นั้น quantity=3", async () => {
    expect(await cartLines(page, customer, pk)).toEqual([{ variant_id: variantId, quantity: 3 }])
  })
})

test.describe("ปิด JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  // SFUI-16d (spec 09 กฎ 47a แทนถ้อยคำ spec 01 AC-94 ท่อน no-JS): ปิด JS ไม่มีตัวเลือกจำนวน → submit แล้ว login ได้ qty 1
  test("AC-94: (no-JS, ไม่ล็อกอิน) submit (ไม่เลือกจำนวน) และ login → cart มี qty 1", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    const { variantId } = await variantOf(request, pk, PRODUCT)

    await step("PDP (ไม่มี JS) กดเพิ่มลงตะกร้า → หน้า login คง variant ไม่มี add_quantity", async () => {
      await page.goto(`/${CC}/products/${PRODUCT}`)
      await page.getByTestId("add-product-button").click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/account\\?add_variant=`))
      expect(new URL(page.url()).searchParams.has("add_quantity"), "URL ไม่มี add_quantity").toBe(false)
      await expect(page.getByTestId("login-page")).toBeVisible()
      const html = await (await page.request.get(page.url())).text()
      expect(html).not.toContain('name="add_quantity"')
      await evidence("02-nojs-login-quantity-1")
    })

    await step("ล็อกอิน (ไม่มี JS) → cart มี line ของ variant นั้น quantity=1", async () => {
      await page.getByTestId("email-input").fill(customer.email)
      await page.getByTestId("password-input").fill(customer.password)
      await page.getByTestId("sign-in-button").click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/cart$`))
      expect(await cartLines(page, customer, pk)).toEqual([{ variant_id: variantId, quantity: 1 }])
    })
  })
})

// qa #134 D-1: เลือกจำนวนเกิน stock แล้ว addToCart ล้ม → ต้องเห็นข้อความไทยและปุ่ม/ตัวเลือกจำนวนกลับมาใช้ได้ (ไม่ค้าง isAdding)
// ข้อสังเกตเพิ่ม: variant ที่หมด → ตัวเลือกจำนวน disable พร้อมปุ่ม
// CORE-N22 (กฎข้อ 202b): ตัวเลือกมีเพดานตามสต็อกแล้ว → เปิด PDP ตอน S มี stock 5 (ตัวเลือก 1..5) เลือก 5 แล้วลด stock เหลือ 2
// ก่อนกดเพิ่ม (หน้าที่เปิดอยู่ยังเห็นสต็อกเดิม — แบบสต็อกถูกซื้อตัดหน้า) ให้ backend ปฏิเสธเหมือนเดิม
test("qa D-1: (JS) เลือกจำนวนเกิน stock → add-to-cart-error ภาษาไทย ปุ่มและตัวเลือกจำนวนใช้ต่อได้", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(60_000) // สร้างสินค้าใหม่ + render PDP ครั้งแรก
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  const handle = `e2e-core24-${Date.now()}`
  let inStockVariantId = ""
  let inStockItemId = ""
  let locationId = ""

  await step("admin สร้างสินค้า: S มี stock 5, M stock 0", async () => {
    const get = async (path: string) => (await request.get(`${BACKEND_URL}${path}`, { headers: admin })).json()
    const { sales_channels } = await get("/admin/sales-channels?limit=1")
    const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
    const { stock_locations } = await get("/admin/stock-locations?limit=1")
    const res = await request.post(`${BACKEND_URL}/admin/products?fields=id,*variants,*variants.inventory_items`, {
      headers: admin,
      data: {
        title: `E2E CORE-24 ${handle}`,
        handle,
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        options: [{ title: "Size", values: ["S", "M"] }],
        variants: ["S", "M"].map((size) => ({
          title: size,
          sku: `${handle}-${size}`.toUpperCase(),
          options: { Size: size },
          manage_inventory: true,
          prices: [{ currency_code: "thb", amount: 590 }],
        })),
      },
    })
    expect(res.status()).toBe(200)
    const { product } = await res.json()
    for (const variant of product.variants as { title: string; id: string; inventory_items: { inventory_item_id: string }[] }[]) {
      const level = await request.post(
        `${BACKEND_URL}/admin/inventory-items/${variant.inventory_items[0].inventory_item_id}/location-levels`,
        { headers: admin, data: { location_id: stock_locations[0].id, stocked_quantity: variant.title === "S" ? 5 : 0 } }
      )
      expect(level.status()).toBe(200)
      if (variant.title === "S") {
        inStockVariantId = variant.id
        inStockItemId = variant.inventory_items[0].inventory_item_id
      }
    }
    locationId = stock_locations[0].id
  })

  await signInAs(context, baseURL!, customer)

  await step("เลือก 5 แล้ว stock ลดเหลือ 2 ก่อนกดเพิ่ม → เห็น add-to-cart-error ภาษาไทย ปุ่มและตัวเลือกจำนวนใช้ได้", async () => {
    await expect(async () => {
      await page.goto(`/${CC}/products/${handle}`)
      await expect(page.getByTestId("add-product-button")).toBeEnabled({ timeout: 2_000 })
    }).toPass({ timeout: 15_000 })
    await chooseOption(page.getByTestId("product-quantity-select"), "5")
    const level = await request.post(`${BACKEND_URL}/admin/inventory-items/${inStockItemId}/location-levels/${locationId}`, {
      headers: admin,
      data: { stocked_quantity: 2 },
    })
    expect(level.status()).toBe(200)
    await page.getByTestId("add-product-button").click()
    const error = page.getByTestId("add-to-cart-error")
    await expect(error).toBeVisible()
    await expect(error).toHaveText(/[฀-๿]/)
    await expect(error).not.toContainText("inventory")
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
    await expect(page.getByTestId("product-quantity-select")).toBeEnabled()
    await evidence("03-js-over-stock-error")
  })

  await step("เลือก M (หมด) → ปุ่มและตัวเลือกจำนวน disable", async () => {
    await page.getByTestId("product-options").getByTestId("option-button").filter({ hasText: "M" }).click()
    await expect(page.getByTestId("add-product-button")).toBeDisabled()
    await expect(page.getByTestId("product-quantity-select")).toBeDisabled()
  })

  await step("กลับไปเลือก S เลือก 2 แล้วกดเพิ่ม → ข้อความหาย และ cart มี qty 2", async () => {
    await page.getByTestId("product-options").getByTestId("option-button").filter({ hasText: "S" }).click()
    await chooseOption(page.getByTestId("product-quantity-select"), "2")
    const done = waitForServerAction(page, isAddToCartBody)
    await page.getByTestId("add-product-button").click()
    await done
    await expect(page.getByTestId("add-product-button")).toBeEnabled()
    await expect(page.getByTestId("add-to-cart-error")).toHaveCount(0)
    expect(await cartLines(page, customer, pk)).toEqual([{ variant_id: inStockVariantId, quantity: 2 }])
  })

})
