import { Locator } from "@playwright/test"

import { FLASH_CARD_SOLD_OUT_TEXT } from "../src/lib/util/flash-sale"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey } from "./support/medusa"
import { THAI } from "./support/thai-text"

// CORE-109 (spec 01 กฎข้อ 170, AC-241): ป้าย flash-card-sold-out บนการ์ด collection อยู่บรรทัดเดียวบนมือถือ (375/390px)
// และไม่ล้นการ์ด — ราคาปกติขึ้นบรรทัดใหม่แทนการหักป้าย; สี/ข้อความคงตาม AC-48 ของ spec 03 (FS-41)
// วัดจาก computed style จริง (line-height + padding) ไม่ใช่ชื่อ class; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r56", taskId: "CORE-109" } })

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

/** ความสูงจริงของป้ายเทียบกับความสูงบรรทัดเดียว (line-height + padding บน/ล่าง) และขอบขวาเทียบการ์ด */
async function measure(label: Locator, card: Locator) {
  const cardRight = await card.evaluate((node) => node.getBoundingClientRect().right)
  return label.evaluate((node, right) => {
    const s = getComputedStyle(node)
    const rect = node.getBoundingClientRect()
    const oneLine = parseFloat(s.lineHeight) + parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)
    return { height: rect.height, oneLine, right: rect.right, cardRight: right }
  }, cardRight)
}

/** computed color ของ element เทียบกับ element ทดสอบที่มี class ของ theme (แบบเดียวกับ FS-41) */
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

test("แคมเปญ sold_out → การ์ด collection ที่ 375×812 และ 390×844: flash-card-sold-out บรรทัดเดียว ไม่ล้นการ์ด สี/ข้อความเดิม", async ({
  page,
  request,
  evidence,
}) => {
  test.setTimeout(150_000)
  const { productId, variantId } = await createFlashProduct(request, admin, "C109", 100)
  const campaignId = await createFlashCampaign(request, admin, "C109", productId, { total_cap: 1 })
  const run = `${Date.now()}`
  const { collection } = await ok(
    await request.post(`${BACKEND_URL}/admin/collections`, {
      headers: admin,
      data: { title: `CORE-109 ${run}`, handle: `e2e-core109-${run}` },
    }),
    "collection"
  )
  try {
    await ok(await request.post(`${BACKEND_URL}/admin/products/${productId}`, { headers: admin, data: { collection_id: collection.id } }), "product collection")
    await placeOrder(request, pk, await createCustomer(request, pk), { variant: variantId, quantity: 1 })

    for (const viewport of [
      { width: 375, height: 812 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport)
      await page.goto(`/${CC}/collections/${collection.handle}`)
      const card = page.getByTestId("product-wrapper")
      await expect(card).toHaveCount(1)
      const label = card.getByTestId("flash-card-sold-out")
      await expect(label).toHaveText(FLASH_CARD_SOLD_OUT_TEXT)
      await expect(label).toHaveText(THAI)

      // qa D-1 #711: prod build วัดได้ 0 ขณะ Next streaming ยังซ่อน element → รอให้มองเห็นก่อน และกันค่า 0 ผ่านลอย
      await expect(label).toBeVisible()
      const m = await measure(label, card)
      expect(m.oneLine, `${viewport.width}px: วัด line-height ได้`).toBeGreaterThan(0)
      expect(m.height, `${viewport.width}px: ป้ายแสดงจริง (สูง > 0)`).toBeGreaterThan(0)
      expect(m.cardRight, `${viewport.width}px: การ์ดแสดงจริง (right > 0)`).toBeGreaterThan(0)
      expect(m.height, `${viewport.width}px: flash-card-sold-out บรรทัดเดียว`).toBeLessThanOrEqual(m.oneLine + 1)
      expect(m.right, `${viewport.width}px: flash-card-sold-out ไม่ล้นขวาของการ์ด`).toBeLessThanOrEqual(m.cardRight)

      const c = await colors(label)
      expect(c.destructive, "element ทดสอบได้สีจริง").not.toBe(c.muted)
      expect(c.color, `${viewport.width}px: flash-card-sold-out สี muted ของ theme`).toBe(c.muted)
      await evidence(`0${viewport.width === 375 ? 1 : 2}-collection-card-${viewport.width}`)
    }
  } finally {
    await endFlashCampaign(request, admin, campaignId)
    await deleteAllThenExpectOk(request, admin, [`/admin/collections/${collection.id}`])
  }
})
