import crypto from "node:crypto"

import { APIRequestContext } from "@playwright/test"

import { stockNotice } from "../src/lib/util/inventory"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { addToCartFromPdp } from "./support/server-action"
import { chooseOption, selectOptions } from "./support/select"
import { THAI } from "./support/thai-text"

// CORE-N22 (spec 01 กฎข้อ 202 b–e, AC-573): เพดานตัวเลือกจำนวน = min(10, สต็อก) บน PDP และ /cart
// + `cart-item-stock-notice` เมื่อจำนวนใน line เกินสต็อกที่เหลือ (สต็อก 0 → select disabled แต่ลบได้)
test.use({ evidenceTarget: { feature: "r73", taskId: "CORE-N22" } })

const STOCK = 3

test("AC-573: สต็อก 3 → PDP/cart มีตัวเลือก 3; สต็อกลดเหลือ 1/0 → notice ไทย, 0 = select disabled และลบได้", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  // suffix สุ่ม — worker ที่รันขนาน (--repeat-each) ได้ Date.now() เดียวกัน
  const handle = `e2e-core-n22-${Date.now()}${crypto.randomInt(1e6)}`
  let productId: string | undefined
  try {
    const product = await createStockedProduct(request, admin, handle)
    productId = product.productId
    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL!, customer)

    const pdpSelect = page.getByTestId("product-quantity-select")
    const cartSelect = page.getByTestId("product-select-button")
    const notice = page.getByTestId("cart-item-stock-notice")

    await step(`PDP สินค้าสต็อก ${STOCK} → product-quantity-select มี ${STOCK} ตัวเลือก (1..${STOCK})`, async () => {
      // สินค้าใหม่ — render PDP ครั้งแรกอาจยังไม่พร้อม (แบบ core-24)
      await expect(async () => {
        await page.goto(`/${CC}/products/${handle}`)
        await expect(page.getByTestId("add-product-button")).toBeEnabled({ timeout: 2_000 })
      }).toPass({ timeout: 30_000 })
      const { options } = await selectOptions(pdpSelect)
      expect(options.map(([value]) => value)).toEqual(["1", "2", "3"])
      await expect(page.getByTestId("product-quantity-select-option")).toHaveCount(0)
      await evidence("01-pdp-options-3")
    })

    await step("เลือก 2 แล้วเพิ่มลงตะกร้า", async () => {
      await chooseOption(pdpSelect, "2")
      await addToCartFromPdp(page, { request, pk, customer, quantity: 2 })
    })

    await step(`/cart → product-select-button มี ${STOCK} ตัวเลือก ไม่มี notice`, async () => {
      await page.goto(`/${CC}/cart`)
      await expect(page.getByTestId("product-row")).toHaveCount(1)
      await expect(cartSelect).toHaveAttribute("data-value", "2")
      const { options } = await selectOptions(cartSelect)
      expect(options.map(([value]) => value)).toEqual(["1", "2", "3"])
      await expect(notice).toHaveCount(0)
      await evidence("02-cart-options-3")
    })

    await step("admin ปรับสต็อกเหลือ 1 → reload → cart-item-stock-notice บอกว่าเหลือ 1 ชิ้น (ไทย)", async () => {
      await setStocked(request, admin, product.inventoryItemId, 1)
      await page.reload()
      await expect(notice).toBeVisible()
      await expect(notice).toHaveText(stockNotice(2, 1)!)
      expect(await notice.textContent()).toContain("1")
      expect(await notice.textContent()).toMatch(THAI)
      await expect(cartSelect).toBeEnabled()
      const { options } = await selectOptions(cartSelect)
      expect(options.map(([value]) => value)).toEqual(["1", "2"])
      await evidence("03-cart-stock-1-notice")
    })

    await step("admin ปรับสต็อกเป็น 0 → reload → notice สินค้าหมด, select disabled, ปุ่มลบยังลบได้", async () => {
      await setStocked(request, admin, product.inventoryItemId, 0)
      await page.reload()
      await expect(notice).toHaveText(stockNotice(2, 0)!)
      expect(await notice.textContent()).toMatch(THAI)
      await expect(cartSelect).toBeDisabled()
      await evidence("04-cart-stock-0-disabled")
      await page.getByTestId("product-delete-button").click()
      await expect(page.getByTestId("product-row")).toHaveCount(0)
    })
  } finally {
    await deleteAllThenExpectOk(request, admin, [productId && `/admin/products/${productId}`])
  }
})

/** สินค้าของ test เอง `manage_inventory: true` stock 3 ที่ location ของ seed (แบบ core-48) */
async function createStockedProduct(request: APIRequestContext, admin: Headers, handle: string) {
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const post = async (path: string, data: object) =>
    ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }), path)
  const { sales_channels } = await get("/admin/sales-channels?limit=1")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  const { stock_locations } = await get("/admin/stock-locations?limit=1")
  const { product } = await post("/admin/products?fields=id,*variants,*variants.inventory_items", {
    title: "เสื้อยืด Medusa",
    handle,
    status: "published",
    shipping_profile_id: shipping_profiles[0].id,
    sales_channels: [{ id: sales_channels[0].id }],
    options: [{ title: "Size", values: ["M"] }],
    variants: [
      {
        title: "M",
        sku: `${handle}-M`.toUpperCase(),
        options: { Size: "M" },
        manage_inventory: true,
        prices: [{ currency_code: "thb", amount: 590 }],
      },
    ],
  })
  const inventoryItemId = product.variants[0].inventory_items[0].inventory_item_id as string
  await post(`/admin/inventory-items/${inventoryItemId}/location-levels`, {
    location_id: stock_locations[0].id,
    stocked_quantity: STOCK,
  })
  return { productId: product.id as string, inventoryItemId }
}

/** ตั้ง `stocked_quantity` ของ inventory item ที่ location แรก (admin API แบบ pay-38c) */
async function setStocked(request: APIRequestContext, admin: Headers, inventoryItemId: string, stocked: number) {
  const { stock_locations } = await ok(
    await request.get(`${BACKEND_URL}/admin/stock-locations?limit=1`, { headers: admin }),
    "stock locations"
  )
  await ok(
    await request.post(`${BACKEND_URL}/admin/inventory-items/${inventoryItemId}/location-levels/${stock_locations[0].id}`, {
      headers: admin,
      data: { stocked_quantity: stocked },
    }),
    "update stock level"
  )
}
