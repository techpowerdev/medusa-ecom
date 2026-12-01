import { Locator } from "@playwright/test"

import { FLASH_CARD_SOLD_OUT_TEXT } from "../src/lib/util/flash-sale"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey } from "./support/medusa"
import { THAI } from "./support/thai-text"

// FS-41 (spec 03 กฎข้อ 46, AC-48 e2e): ป้าย flash-card-sold-out บนการ์ดสินค้าเป็นสี muted แบบ flash-sold-out ของ PDP (กฎข้อ 42d)
// ไม่ใช่สี destructive — เทียบ computed color กับ element ทดสอบของ theme แบบเดียวกับ e2e ของ FS-37
// สินค้า/แคมเปญ/collection เฉพาะของ test ปิดแคมเปญ/ลบ collection เมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r54", taskId: "FS-41" } })

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

/** computed color ของ element เทียบกับ element ทดสอบที่มี class ของ theme (`text-destructive`, `text-muted-foreground`) */
async function colors(el: Locator) {
  return el.evaluate((node) => {
    const probe = (cls: string) => {
      const span = document.createElement("span")
      span.className = cls
      document.body.appendChild(span)
      const color = getComputedStyle(span).color
      span.remove()
      return color
    }
    return { color: getComputedStyle(node).color, destructive: probe("text-destructive"), muted: probe("text-muted-foreground") }
  })
}

test("แคมเปญ sold_out → การ์ด collection: flash-card-sold-out สี muted ไม่ใช่ destructive (ข้อความเดิม)", async ({ page, request, evidence }) => {
  test.setTimeout(150_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "FS41", 100)
  const campaignId = await createFlashCampaign(request, admin, "FS41", productId, { total_cap: 1 })
  const run = `${Date.now()}`
  const { collection } = await ok(
    await request.post(`${BACKEND_URL}/admin/collections`, {
      headers: admin,
      data: { title: `FS-41 ${run}`, handle: `e2e-fs41-${run}` },
    }),
    "collection"
  )
  try {
    await ok(await request.post(`${BACKEND_URL}/admin/products/${productId}`, { headers: admin, data: { collection_id: collection.id } }), "product collection")
    await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantId, quantity: 1 })

    await page.goto(`/${CC}/collections/${collection.handle}`)
    const card = page.getByTestId("product-wrapper")
    await expect(card).toHaveCount(1)
    const label = card.getByTestId("flash-card-sold-out")
    await expect(label).toHaveText(FLASH_CARD_SOLD_OUT_TEXT)
    await expect(label).toHaveText(THAI)

    const c = await colors(label)
    expect(c.destructive, "element ทดสอบได้สีจริง").not.toBe(c.muted)
    expect(c.color, "flash-card-sold-out ไม่ใช่สี destructive").not.toBe(c.destructive)
    expect(c.color, "flash-card-sold-out สี muted ของ theme").toBe(c.muted)
    await evidence("01-collection-card-sold-out-muted")
  } finally {
    await endFlashCampaign(request, admin, campaignId)
    await deleteAllThenExpectOk(request, admin, [`/admin/collections/${collection.id}`])
  }
})
