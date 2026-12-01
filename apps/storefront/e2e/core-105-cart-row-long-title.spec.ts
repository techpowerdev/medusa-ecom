import crypto from "node:crypto"

import { deleteAllThenExpectOk } from "./support/cleanup"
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

// CORE-105 (spec 01 กฎข้อ 166a, AC-235): `items-table` ของ checkout (`cart/components/item` type="preview") —
// ชื่อสินค้าที่เป็นคำเดียวยาว (ไม่มีช่องว่าง) ตัดบรรทัดในเซลล์ของตัวเอง ราคาต่อชิ้น (`product-unit-price`) อยู่ในจอและใน `items-table`
// หน้าไม่ล้นแนวนอน ที่ 375 และ 390 (ขั้น review — manual payment ของ seed)
test.use({ evidenceTarget: { feature: "r56", taskId: "CORE-105" } })

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 390, height: 844 },
]
// คำเดียว ≥ 60 ตัว ไม่มีช่องว่าง (qa รอบ 52 O-1 ใช้ชื่อแบบนี้)
const TITLE = `Core105${"Supercalifragilistic".repeat(4)}`
const UNIT_PRICE = 12345.67

test("AC-235: ชื่อคำเดียวยาวใน items-table ของ checkout ตัดในเซลล์ ราคาต่อชิ้นไม่ถูกดันออกนอกจอที่ 375/390", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  expect(TITLE.length).toBeGreaterThanOrEqual(60)
  expect(TITLE).not.toMatch(/\s/)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  let productId: string | undefined
  try {
    let variantId = ""
    await step("สินค้าชื่อคำเดียวยาว (admin API, manage_inventory: false)", async () => {
      const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
      const { sales_channels } = await get("/admin/sales-channels?limit=1")
      const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
      const handle = `e2e-core105-${Date.now()}${crypto.randomInt(1e6)}`
      const { product } = await ok(
        await request.post(`${BACKEND_URL}/admin/products?fields=id,*variants`, {
          headers: admin,
          data: {
            title: TITLE,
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
      variantId = product.variants[0].id
    })

    const customer = await createCustomer(request, pk)
    await step("cart ของลูกค้า: ที่อยู่ + Standard + session manual → เปิดขั้น review", async () => {
      const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 2 })
      const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
      const { payment_collection } = await ok(
        await request.post(`${BACKEND_URL}/store/payment-collections`, { headers, data: { cart_id: cartId } }),
        "payment collection"
      )
      await ok(
        await request.post(`${BACKEND_URL}/store/payment-collections/${payment_collection.id}/payment-sessions`, {
          headers,
          data: { provider_id: "pp_system_default" },
        }),
        "payment session"
      )
      await signInAs(context, baseURL!, customer)
      await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])
    })

    for (const viewport of VIEWPORTS) {
      await step(`${viewport.width}: ราคาต่อชิ้นอยู่ในจอและใน items-table, ชื่อตัดในเซลล์ > 1 บรรทัด, หน้าไม่ล้น`, async () => {
        await page.setViewportSize(viewport)
        await page.goto(`/${CC}/checkout?step=review`)
        await expect(page.getByTestId("submit-order-button")).toBeEnabled({ timeout: 30_000 })
        const row = page.getByTestId("items-table").getByTestId("product-row")
        await expect(row).toHaveCount(1)
        await expect(row.getByTestId("product-title")).toHaveText(TITLE)
        await expect(row.getByTestId("product-unit-price")).toBeVisible()
        const m = await page.evaluate(() => {
          const table = document.querySelector('[data-testid="items-table"]')!
          const title = table.querySelector('[data-testid="product-title"]')!
          const price = table.querySelector('[data-testid="product-unit-price"]')!
          return {
            priceRight: price.getBoundingClientRect().right,
            priceLeft: price.getBoundingClientRect().left,
            tableRight: table.getBoundingClientRect().right,
            titleRight: title.getBoundingClientRect().right,
            titleLines: Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)),
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }
        })
        expect(m.innerWidth).toBe(viewport.width)
        expect(m.priceRight, "product-unit-price right ≤ viewport").toBeLessThanOrEqual(viewport.width)
        expect(m.priceRight, "product-unit-price right ≤ items-table right").toBeLessThanOrEqual(m.tableRight + 0.5)
        expect(m.priceLeft, "ราคาอยู่ขวาของชื่อ").toBeGreaterThanOrEqual(m.titleRight - 0.5)
        expect(m.scrollWidth, "scrollWidth ≤ viewport").toBeLessThanOrEqual(viewport.width)
        expect(m.titleLines, "product-title ตัดในเซลล์ > 1 บรรทัด").toBeGreaterThan(1)
        await row.scrollIntoViewIfNeeded()
        await evidence(`review-items-table-${viewport.width}`)
      })
    }
  } finally {
    await deleteAllThenExpectOk(request, admin, [productId && `/admin/products/${productId}`])
  }
})

// CORE-105 (กฎข้อ 166b, qa #725 D-1): เลือกจำนวนด้วยคีย์บอร์ดใน /cart → trigger disabled ระหว่างอัปเดต แล้ว focus กลับ trigger (เท่า develop)
test("AC-236 (คีย์บอร์ด): Enter → ArrowDown → Enter แล้ว focus กลับ product-select-button หลังอัปเดตเสร็จ", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const cartId = await cartReadyForPayment(request, pk, customer)
  await signInAs(context, baseURL!, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

  await step("เลือกจำนวน 2 ด้วยคีย์บอร์ด → ค่าเป็น 2, enable แล้ว, focus อยู่ที่ trigger", async () => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`/${CC}/cart`)
    const trigger = page.getByTestId("cart-container").getByTestId("product-select-button")
    await expect(trigger).toHaveAttribute("data-value", "1")
    // ก่อน hydrate Enter ไม่เปิดเมนู — กดซ้ำจนเปิด (เปิดแล้วไม่กด Enter ซ้ำ: Enter บน item = เลือกค่า — แบบ openWithEnter ของ sfui-16)
    await expect(async () => {
      if ((await trigger.getAttribute("aria-expanded")) !== "true") {
        await trigger.focus()
        await page.keyboard.press("Enter")
      }
      await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 })
    }).toPass()
    const option = (value: string) =>
      page.getByTestId("product-select-button-options").locator(`[data-testid="product-select-button-option"][data-value="${value}"]`)
    // Radix ย้าย focus ใน setTimeout — รอ focus ถึง item ก่อนกดคีย์ถัดไป
    await expect(option("1")).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(option("2")).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(trigger).toHaveAttribute("data-value", "2", { timeout: 30_000 })
    await expect(trigger).toBeEnabled()
    await expect(trigger).toBeFocused()
  })
})
