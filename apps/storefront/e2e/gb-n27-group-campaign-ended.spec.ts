import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, stockedProduct, type StockedProduct } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, type Headers, adminHeaders, ok, statusDetail } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N27 (spec 04 กฎ 81, AC-674): admin ตั้งแคมเปญ `ended` ก่อน `ends_at` ของ Medusa campaign — กลุ่ม pool ยัง `open` และยังไม่หมดเวลา
// หน้า `/<cc>/g/<token>` ต้องรู้จาก `campaign.live` ของ GB-11: ไม่มีฟอร์ม join, ไม่มีลิงก์ไปหน้ารายการ (ที่เป็น 404) และบอกเหตุผลภาษาไทย
// หน้าอ่าน no-store จึงไม่ต้องรอ cache; หา element ด้วย data-testid (ADR-014); afterAll ลบสินค้าของ test (แคมเปญ ended แล้ว)
test.use({ evidenceTarget: { feature: "r77", taskId: "GB-N27" } })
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
  test(`AC-674 แคมเปญที่ admin ปิดก่อนเวลา: ไม่มีฟอร์ม join และไม่มีลิงก์กลุ่มอื่น (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)

    await step("เปิดลิงก์กลุ่มที่ยัง open ของแคมเปญที่ปิดแล้ว → บอกว่าแคมเปญสิ้นสุด ไม่มีปุ่มเข้าร่วม", async () => {
      await page.goto(`/${CC}/g/${token}`)
      await expect(page.getByTestId("group-status")).toHaveAttribute("data-status", "open")
      const unavailable = page.getByTestId("group-join-unavailable")
      await expect(unavailable).toHaveAttribute("data-reason", "campaign_ended")
      await expect(unavailable).toContainText(THAI)
      await expect(page.getByTestId("group-join-button")).toHaveCount(0)
      await expect(page.getByTestId("group-join")).toHaveCount(0)
      await expect(page.getByTestId("group-other-groups-link")).toHaveCount(0)
      // GB-N28 (กฎ 82, AC-676): แคมเปญจบ → ไม่มีลิงก์แชร์
      await expect(page.getByTestId("group-share-link")).toHaveCount(0)
      await expect(page.getByTestId("group-progress")).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
      await evidence(`campaign-ended-${viewport.width}`)
    })
  })
}
