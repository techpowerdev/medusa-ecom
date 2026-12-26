import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, stockedProduct, type StockedProduct } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, type Headers, adminHeaders, ok, statusDetail } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N27 (spec 04 กฎ 81, AC-674): admin ตั้งแคมเปญ `ended` ก่อน `ends_at` ของ Medusa campaign — กลุ่ม pool ยัง `open` และยังไม่หมดเวลา
// หน้า `/<cc>/g/<token>` ต้องรู้จาก `campaign.live` ของ GB-11: ไม่มีฟอร์ม join, ไม่มีลิงก์ไปหน้ารายการ (ที่เป็น 404) และบอกเหตุผลภาษาไทย
// GB-N39 (กฎ 89, AC-694): หน้าแสดงแค่สินค้า + "แคมเปญนี้สิ้นสุดแล้ว" (`group-campaign-ended`) + ลิงก์หน้าสินค้า — ไม่มีสถานะ/ความคืบหน้า/นับถอยหลัง;
// หน้ารายการกลุ่ม `/group-buy/<id>` (no-store) ของแคมเปญนี้เป็น 404
// หน้าอ่าน no-store จึงไม่ต้องรอ cache; หา element ด้วย data-testid (ADR-014); afterAll ลบสินค้าของ test (แคมเปญ ended แล้ว)
test.use({ evidenceTarget: { feature: "r77", taskId: "GB-N39" } })
test.describe.configure({ mode: "serial" })

const HOUR = 60 * 60 * 1000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

let admin: Headers
let product: StockedProduct | null = null
let campaignId = ""
let token = ""
let handle = ""

test.beforeAll(async ({ request }) => {
  test.setTimeout(120_000)
  admin = await adminHeaders(request)
  product = await stockedProduct(request, admin, 100)
  campaignId = await groupCampaignFor(request, product.productId, {
    mode: "pool",
    discount: { type: "percentage", value: 10 },
    target_type: "units",
    target_value: 5,
    endsInMs: 2 * HOUR,
  })
  const res = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/groups`, { headers: admin, data: {} })
  expect(res.status(), await statusDetail(res, "create pool", 201)).toBe(201)
  token = (await res.json()).group.join_token
  handle = (await ok(await request.get(`${BACKEND_URL}/admin/products/${product.productId}`, { headers: admin }), "get product")).product.handle
  await ok(
    await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/status`, { headers: admin, data: { status: "ended" } }),
    "end campaign"
  )
})

test.afterAll(async ({ request }) => {
  if (product) {
    await deleteAllThenExpectOk(request, admin, [`/admin/products/${product.productId}`])
  }
})

for (const viewport of VIEWPORTS) {
  test(`AC-674/AC-694 แคมเปญที่ admin ปิดก่อนเวลา: แค่สินค้า + สิ้นสุดแล้ว + ลิงก์หน้าสินค้า (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)

    await step("เปิดลิงก์กลุ่มที่ยัง open ของแคมเปญที่ปิดแล้ว → สินค้า + แคมเปญสิ้นสุด + ลิงก์หน้าสินค้า ไม่มีส่วนของกลุ่ม", async () => {
      await page.goto(`/${CC}/g/${token}`)
      const ended = page.getByTestId("group-campaign-ended")
      await expect(ended).toBeVisible()
      await expect(ended).toContainText(THAI)
      await expect(page.getByTestId("group-product")).toBeVisible()
      await expect(page.getByTestId("group-ended-product-link")).toHaveAttribute("href", `/${CC}/products/${handle}`)
      for (const testid of [
        "group-status",
        "group-progress",
        "group-member-count",
        "group-countdown",
        "group-discount",
        "group-join",
        "group-join-button",
        "group-join-unavailable",
        "group-other-groups-link",
        // GB-N28 (กฎ 82, AC-676): แคมเปญจบ → ไม่มีลิงก์แชร์
        "group-share-link",
      ]) {
        await expect(page.getByTestId(testid), testid).toHaveCount(0)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
      await evidence(`campaign-ended-${viewport.width}`)
    })

    await step("กดลิงก์หน้าสินค้า → ไปหน้าสินค้าของแคมเปญ", async () => {
      await page.getByTestId("group-ended-product-link").click()
      // FS-N7: PDP ใส่ `?v_id=` ทันทีด้วย history.replaceState → ยอม query ต่อท้าย
      await expect(page).toHaveURL(new RegExp(`/${CC}/products/${handle}(\\?|$)`))
    })
  })
}

test("AC-694 หน้ารายการกลุ่มของแคมเปญที่ปิดแล้วเป็น 404", async ({ page, step }) => {
  await step("เปิด /group-buy/<id> ของแคมเปญที่ปิดแล้ว → 404", async () => {
    const res = await page.goto(`/${CC}/group-buy/${campaignId}`)
    expect(res?.status()).toBe(404)
    await expect(page.getByTestId("group-list")).toHaveCount(0)
  })
})
