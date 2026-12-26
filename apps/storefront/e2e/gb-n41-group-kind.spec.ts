import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, stockedProduct, type StockedProduct } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, type Headers, adminHeaders, createCustomer, ok, publishableKey, statusDetail } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N41 (spec 04 กฎ 94, AC-737): ป้ายชนิดกลุ่มใน <header> ของหน้า `/<cc>/g/<token>` มี testid `group-kind` + `data-kind` (pool/team)
// — แคมเปญ live แสดงป้ายตามชนิดของกลุ่ม; admin ปิดแคมเปญแล้ว (หน้าสิ้นสุดของกฎ 89) ไม่มีป้าย
// แคมเปญ `both` ของสินค้าของ test เอง: กลุ่ม pool (admin สร้าง) + ทีม (ลูกค้าสร้างผ่าน store route); หน้าอ่าน no-store จึงไม่ต้องรอ cache
// หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญ (ถ้ายังไม่ปิด) แล้วลบสินค้าของ test
test.use({ evidenceTarget: { feature: "r78", taskId: "GB-N41" } })
test.describe.configure({ mode: "serial" })

const HOUR = 60 * 60 * 1000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

let admin: Headers
let product: StockedProduct | null = null
let campaignId = ""
let ended = false
const tokens: Record<"pool" | "team", string> = { pool: "", team: "" }

test.beforeAll(async ({ request }) => {
  test.setTimeout(120_000)
  admin = await adminHeaders(request)
  product = await stockedProduct(request, admin, 100)
  campaignId = await groupCampaignFor(request, product.productId, {
    mode: "both",
    discount: { type: "percentage", value: 10 },
    target_type: "units",
    target_value: 5,
    endsInMs: 2 * HOUR,
  })
  const pool = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/groups`, { headers: admin, data: {} })
  expect(pool.status(), await statusDetail(pool, "create pool", 201)).toBe(201)
  tokens.pool = (await pool.json()).group.join_token
  const pk = await publishableKey(request, admin)
  const creator = await createCustomer(request, pk)
  const team = await request.post(`${BACKEND_URL}/store/group-buy/groups`, {
    headers: { authorization: `Bearer ${creator.token}`, "x-publishable-api-key": pk },
    data: { campaign_id: campaignId },
  })
  expect(team.status(), await statusDetail(team, "create team", 201)).toBe(201)
  tokens.team = (await team.json()).group.join_token
})

test.afterAll(async ({ request }) => {
  if (campaignId && !ended) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/status`, { headers: admin, data: { status: "ended" } }),
      "end campaign"
    )
  }
  if (product) {
    await deleteAllThenExpectOk(request, admin, [`/admin/products/${product.productId}`])
  }
})

for (const viewport of VIEWPORTS) {
  test(`AC-737 แคมเปญ live: ป้ายชนิดกลุ่มใน header ของหน้ากลุ่ม pool และทีม (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    for (const kind of ["pool", "team"] as const) {
      await step(`เปิดหน้ากลุ่ม ${kind} → group-kind หนึ่งตัวใน header ของหน้า data-kind=${kind} ข้อความไทย`, async () => {
        await page.goto(`/${CC}/g/${tokens[kind]}`)
        const badge = page.getByTestId("group-page").locator("header").getByTestId("group-kind")
        await expect(badge).toBeVisible()
        await expect(badge).toHaveAttribute("data-kind", kind)
        await expect(badge).toContainText(THAI)
        await expect(page.getByTestId("group-kind")).toHaveCount(1)
        await expect(page.getByTestId("group-campaign-ended")).toHaveCount(0)
        await evidence(`group-kind-${kind}-${viewport.width}`)
      })
    }
  })
}

test("AC-737 admin ปิดแคมเปญ → หน้าสิ้นสุดของทั้งกลุ่ม pool และทีมไม่มีป้ายชนิดกลุ่ม", async ({ page, request, step, evidence }) => {
  await step("admin ตั้งแคมเปญเป็น ended", async () => {
    await ok(
      await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/status`, { headers: admin, data: { status: "ended" } }),
      "end campaign"
    )
    ended = true
  })
  for (const kind of ["pool", "team"] as const) {
    await step(`เปิดหน้ากลุ่ม ${kind} → แคมเปญสิ้นสุด ไม่มี group-kind`, async () => {
      await page.goto(`/${CC}/g/${tokens[kind]}`)
      await expect(page.getByTestId("group-campaign-ended")).toBeVisible()
      await expect(page.getByTestId("group-kind")).toHaveCount(0)
      await evidence(`group-kind-ended-${kind}`)
    })
  }
})
