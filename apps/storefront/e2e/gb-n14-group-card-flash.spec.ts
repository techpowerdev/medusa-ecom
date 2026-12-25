import { APIRequestContext, Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, placeOrder, publishableKey, statusDetail } from "./support/medusa"

// GB-N14 (spec 04 กฎข้อ 67 b–d, f, AC-599): การ์ดกลุ่มบนหน้าแรกไม่แสดงเมื่อสินค้ายังมีราคาแฟลชให้ซื้อ — สินค้าของ test เอง
// P (ไม่มีแฟลช, กลุ่ม G1), Q (แฟลช F + กลุ่ม G2), R (แฟลช F2 `total_cap: 1` + กลุ่ม G3); ขาย R ครบ (manual payment) → การ์ด G3 แสดง
// (สิทธิ์แฟลชหมด — คำตัดสินที่สองของ owner 2026-12-25); จบ F → การ์ด G2 กลับมา (ข้อมูลแฟลชอ่านสดฝั่ง client — no-store)
// หน้าแรก static (ISR 60 วินาที, ADR-017) → reload จนเห็นแคมเปญที่สร้างภายใน 90 วินาที; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r74", taskId: "GB-N14" } })
test.describe.configure({ mode: "serial" })

const HOUR = 60 * 60 * 1000
const FRESH_WITHIN_MS = 90_000

let admin: Headers
let pk: string
let run = ""
let createdAt = 0
const products: Record<"p" | "q" | "r", { productId: string; variantId: string }> = {
  p: { productId: "", variantId: "" },
  q: { productId: "", variantId: "" },
  r: { productId: "", variantId: "" },
}
const groups: Record<"g1" | "g2" | "g3", string> = { g1: "", g2: "", g3: "" }
const flash: Record<"f" | "f2", string> = { f: "", f2: "" }
let poolToken = ""
let orderId = ""

/** แคมเปญกลุ่ม (pool + team) ของสินค้าเดียว ที่ active — จบใน 1 ชม. ให้อยู่ต้นรายการ 50 แคมเปญของหน้าแรก (spec 04 กฎข้อ 28f) */
async function groupCampaign(request: APIRequestContext, name: string, productId: string): Promise<string> {
  const { campaign } = await ok(
    await request.post(`${BACKEND_URL}/admin/group-buy/campaigns`, {
      headers: admin,
      data: {
        name,
        target_type: "orders",
        target_value: 5,
        group_mode: "both",
        team_duration_hours: 24,
        ends_at: new Date(Date.now() + HOUR).toISOString(),
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "each",
          max_quantity: 10,
          value: 10,
          target_rules: [{ attribute: "items.product.id", operator: "in", values: [productId] }],
        },
        rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
      },
    }),
    `create ${name}`
  )
  await ok(
    await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaign.id}/status`, { headers: admin, data: { status: "active" } }),
    `activate ${name}`
  )
  return campaign.id as string
}

const groupCard = (page: Page, id: string): Locator =>
  page.locator(`[data-testid="group-campaign-card"][data-campaign-id="${id}"]`)
const flashPriceOfQ = (page: Page): Locator =>
  page
    .locator(`[data-testid="flash-campaign-card"][data-campaign-id="${flash.f}"]`)
    .locator(`[data-testid="flash-campaign-product"][data-product-id="${products.q.productId}"]`)
    .getByTestId("flash-price")

/** reload หน้าแรกจนเห็นการ์ด G1 + ราคาแฟลชของ Q บนการ์ด F (ภายใน 90 วินาทีนับจากสร้างข้อมูล — ISR) */
async function openHome(page: Page) {
  await expect(async () => {
    await page.goto(`/${CC}`)
    await expect(flashPriceOfQ(page)).toBeVisible({ timeout: 2_000 })
    await expect(groupCard(page, groups.g1)).toBeVisible({ timeout: 2_000 })
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 15_000) })
}

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
  run = `${Date.now()}`
  for (const key of ["p", "q", "r"] as const) {
    products[key] = await createFlashProduct(request, admin, `GBN14${key.toUpperCase()}`, 100)
  }
  flash.f = await createFlashCampaign(request, admin, "GBN14F", products.q.productId, { show_countdown: true, show_remaining: false })
  flash.f2 = await createFlashCampaign(request, admin, "GBN14F2", products.r.productId, { total_cap: 1, show_countdown: false, show_remaining: false })
  groups.g1 = await groupCampaign(request, `GB-N14 G1 ${run}`, products.p.productId)
  groups.g2 = await groupCampaign(request, `GB-N14 G2 ${run}`, products.q.productId)
  groups.g3 = await groupCampaign(request, `GB-N14 G3 ${run}`, products.r.productId)
  const pool = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${groups.g2}/groups`, {
    headers: admin,
    data: { name: "Pool GB-N14" },
  })
  expect(pool.status(), await statusDetail(pool, "create pool G2", 201)).toBe(201)
  const { group } = await pool.json()
  poolToken = group.join_token
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // แคมเปญกลุ่มลบไม่ได้หลัง active → ปิด (ended); แฟลชปิดด้วย ends_at; order ของ R ถือ reservation → ยกเลิกก่อนลบสินค้า
  for (const id of Object.values(groups).filter(Boolean)) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } }),
      `end ${id}`
    )
  }
  for (const id of Object.values(flash).filter(Boolean)) await endFlashCampaign(request, admin, id)
  await deleteAllThenExpectOk(request, admin, [
    orderId && `POST /admin/orders/${orderId}/cancel`,
    ...Object.values(products)
      .map((p) => p.productId)
      .filter(Boolean)
      .map((id) => `/admin/products/${id}`),
  ])
})

for (const width of [390, 1280]) {
  test(`AC-599 (${width}px): Q มีราคาแฟลช → ไม่มีการ์ด G2; G1 แสดงราคากลุ่ม; R ยังมีสิทธิ์แฟลช → ไม่มีการ์ด G3`, async ({ page, step, evidence }) => {
    test.setTimeout(FRESH_WITHIN_MS + 60_000)
    await page.setViewportSize({ width, height: 900 })

    await step("เปิดหน้าแรกจนการ์ด F มี flash-price ของ Q และการ์ด G1 แสดง", async () => {
      await openHome(page)
    })

    await step("ไม่มีการ์ด G2 (Q อยู่ในแฟลชที่ยังซื้อได้) และไม่มีการ์ด G3 (R ยังมีสิทธิ์แฟลช)", async () => {
      await expect.poll(() => groupCard(page, groups.g2).count(), { message: "ไม่มีการ์ด G2" }).toBe(0)
      await expect.poll(() => groupCard(page, groups.g3).count(), { message: "ไม่มีการ์ด G3 ก่อนสิทธิ์หมด" }).toBe(0)
    })

    await step("การ์ด G1: group-campaign-price มีราคาขีดฆ่า", async () => {
      const price = groupCard(page, groups.g1).getByTestId("group-campaign-price")
      await expect(price.locator("s")).toHaveCSS("text-decoration-line", "line-through")
      await groupCard(page, groups.g1).scrollIntoViewIfNeeded()
      await evidence(`0${width === 390 ? 1 : 2}-home-g2-hidden-${width}`)
    })
  })
}

test("AC-599: ลิงก์กลุ่มของ pool G2 ยังเปิดหน้ากลุ่มได้", async ({ page, step }) => {
  await step("เปิด /th/g/<token ของ pool G2> → group-join-button แสดง", async () => {
    await page.goto(`/${CC}/g/${poolToken}`)
    await expect(page.getByTestId("group-join-button")).toBeVisible({ timeout: 15_000 })
  })
})

test("AC-599: ขาย R ครบ total_cap → การ์ด G3 แสดง; จบแฟลช F → การ์ด G2 กลับมา", async ({ page, request, step, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 90_000)
  await page.setViewportSize({ width: 1280, height: 900 })

  await step("เปิดหน้าแรก (G3 ยังไม่แสดง)", async () => {
    await openHome(page)
    await expect.poll(() => groupCard(page, groups.g3).count(), { message: "ไม่มีการ์ด G3 ก่อนสิทธิ์หมด" }).toBe(0)
  })

  await step("ขาย R 1 ชิ้นใต้ total_cap = 1 (manual payment) แล้วโหลดหน้าแรกใหม่ → การ์ด G3 แสดง", async () => {
    orderId = (await placeOrder(request, pk, await createCustomer(request, pk), { variant: products.r.variantId, quantity: 1 })).id
    await page.reload()
    await expect(groupCard(page, groups.g3)).toBeVisible({ timeout: 15_000 })
    await expect(groupCard(page, groups.g1)).toBeVisible()
    await expect.poll(() => groupCard(page, groups.g2).count(), { message: "G2 ยังไม่แสดง (F ยังขาย)" }).toBe(0)
    await groupCard(page, groups.g3).scrollIntoViewIfNeeded()
    await evidence("03-home-g3-sold-out-shown")
  })

  await step("จบแฟลช F แล้วโหลดหน้าแรกใหม่ → การ์ด G2 กลับมา", async () => {
    await endFlashCampaign(request, admin, flash.f)
    await page.reload()
    await expect(groupCard(page, groups.g2)).toBeVisible({ timeout: 15_000 })
    await groupCard(page, groups.g2).scrollIntoViewIfNeeded()
    await evidence("04-home-g2-back-after-flash-end")
  })
})
