import type { Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"

// SFUI-N25 (spec 09 กฎ 139, AC-758 — owner 2026-12-27 "เรียงตัวเลขอย่างเดียว"): ตัวกรองตัวเลือกบน /store เรียงค่าตัวเลขตามเลข
// เดิม facet เรียง name:asc แบบ string → 1000, 2000, 500 · ค่าข้อความคงลำดับฐาน (L, S) · สินค้าของ test เอง (tag ของ run)
// afterAll ลบสินค้า, option และ tag ของ test
test.use({ evidenceTarget: { feature: "r80", taskId: "SFUI-N25" } })
test.describe.configure({ mode: "serial" })

const CAPACITY = "ความจุ"
const CAPACITIES = ["1000", "2000", "500"]
const SIZE = "ขนาด"
const SIZES = ["S", "L"]

let admin: Headers
let tag = ""
let tagId: string | undefined
const productIds: string[] = []
const optionIds: string[] = []

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  const get = async (path: string) => ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const { sales_channels } = await get("/admin/sales-channels?name=Default%20Sales%20Channel")
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  const run = `${Date.now()}`
  tag = `e2e-sfuin25-${run}`
  const { product_tag } = await ok(
    await request.post(`${BACKEND_URL}/admin/product-tags`, { headers: admin, data: { value: tag } }),
    "create tag"
  )
  tagId = product_tag.id
  const { product } = await ok(
    await request.post(`${BACKEND_URL}/admin/products?fields=id,*options`, {
      headers: admin,
      data: {
        title: `SFUI-N25 ${run}`,
        handle: `sfuin25-facet-${run}`,
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        sales_channels: [{ id: sales_channels[0].id }],
        tags: [{ id: tagId }],
        options: [
          { title: CAPACITY, values: CAPACITIES },
          { title: SIZE, values: SIZES },
        ],
        variants: CAPACITIES.flatMap((capacity) =>
          SIZES.map((size) => ({
            title: `${capacity} ${size}`,
            options: { [CAPACITY]: capacity, [SIZE]: size },
            manage_inventory: false,
            prices: [{ currency_code: "thb", amount: 500 }],
          }))
        ),
      },
    }),
    "create product"
  )
  productIds.push(product.id)
  optionIds.push(...(product.options as { id: string }[]).map((o) => o.id))
})

test.afterAll(async ({ request }) => {
  // ลบสินค้าก่อน option (option ที่ยังผูกสินค้าอยู่ลบไม่ได้)
  await deleteAllThenExpectOk(request, admin, productIds.map((id) => `/admin/products/${id}`))
  await deleteAllThenExpectOk(request, admin, [
    ...optionIds.map((id) => `/admin/product-options/${id}`),
    tagId && `/admin/product-tags/${tagId}`,
  ])
})

const group = (page: Page, title: string) =>
  page
    .locator('[data-slot="accordion-item"]')
    .filter({ has: page.getByTestId("option-refinement-title").filter({ hasText: new RegExp(`^${title}$`) }) })
    .getByTestId("option-refinement")

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-758 ตัวกรอง ${CAPACITY} เรียง 500, 1000, 2000 และ ${SIZE} คง L, S (${viewport.width})`, async ({
    page,
    step,
    evidence,
  }) => {
    await page.setViewportSize(viewport)
    const url = `/${CC}/store?${new URLSearchParams({ "product[refinementList][labels][0]": tag })}`

    await step("กรองด้วย tag ของ run: รอ index อัปเดตจนเห็นตัวกรองของสินค้า", async () => {
      await expect(async () => {
        await page.goto(url)
        await expect(group(page, CAPACITY)).toHaveCount(3, { timeout: 5_000 })
      }).toPass({ intervals: [1_000, 2_000], timeout: 60_000 })
    })

    await step(`${CAPACITY} เรียงตามเลข และ ${SIZE} คงลำดับฐาน`, async () => {
      await expect(group(page, CAPACITY)).toHaveText([/^500\s*\(1\)$/, /^1000\s*\(1\)$/, /^2000\s*\(1\)$/])
      await expect(group(page, SIZE)).toHaveText([/^L\s*\(1\)$/, /^S\s*\(1\)$/])
    })
    await evidence(`01-store-facet-order-${viewport.width}`)
  })
}
