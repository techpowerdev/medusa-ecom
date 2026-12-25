import { Client } from "pg"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, joinWith, stockedProduct, type StockedProduct, type TeamGroupCtx } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, publishableKey, statusDetail, variantOf } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N23 (spec 04 กฎ 76–77, AC-620): หน้ารายการกลุ่ม `/<cc>/group-buy/<campaign_id>` — แคมเปญ pool เป้า 5 ชิ้น `max_people_per_group` 2
// 3 pool: A 2/5 (1 คน, ends_at เดิม), B 0/5 และ C 3/5 แต่ครบ 2 คน (= full) สร้างหลังเลื่อน `ends_at` ของ Medusa campaign (ADR-004)
// → ลำดับ A, B, C (C ใกล้ครบกว่าแต่เข้าร่วมไม่ได้ → ต่อท้าย), countdown ของ A ≠ B; หน้าอ่าน no-store จึงไม่ต้องรอ cache
// หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญแล้วลบสินค้าของ test
test.use({ evidenceTarget: { feature: "r75", taskId: "GB-N23" } })
test.describe.configure({ mode: "serial" })

const HOUR = 60 * 60 * 1000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

/**
 * เลื่อน `ends_at` ของ Medusa campaign ใน DB ตรง (CI ตั้ง DATABASE_URL) แบบ `moveStartsAt` ของ GB-24 —
 * `POST /admin/campaigns/:id` ถูกล็อกสำหรับแคมเปญกลุ่มที่ไม่ใช่ draft (กฎข้อ 48) และแคมเปญ active แก้ ends_at ไม่ได้
 */
async function moveEndsAt(promotionCampaignId: string, endsAt: Date) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const { rowCount } = await db.query("UPDATE promotion_campaign SET ends_at = $1 WHERE id = $2", [endsAt, promotionCampaignId])
    expect(rowCount, "อัปเดต ends_at").toBe(1)
  } finally {
    await db.end()
  }
}

let admin: Headers
let product: StockedProduct | undefined
let campaignId = ""
const tokens: string[] = []

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  product = await stockedProduct(request, admin, 100)
  const { variantId } = await variantOf(request, pk, product.handle)
  campaignId = await groupCampaignFor(request, product.productId, {
    mode: "pool",
    discount: { type: "percentage", value: 10 },
    target_type: "units",
    target_value: 5,
    max_people_per_group: 2,
    endsInMs: 2 * HOUR,
  })
  const base = `${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}`
  const pool = async () => {
    const res = await request.post(`${base}/groups`, { headers: admin, data: {} })
    expect(res.status(), await statusDetail(res, "create pool", 201)).toBe(201)
    const { group } = await res.json()
    tokens.push(group.join_token)
    return group as { id: string; join_token: string }
  }
  const a = await pool()
  // pool ใหม่ได้ ends_at = ends_at ของ Medusa campaign ตอนสร้าง (pool เดิมไม่เปลี่ยน) → เลื่อนก่อนสร้าง B, C
  const { campaign } = await ok(await request.get(base, { headers: admin }), "get campaign")
  await moveEndsAt(campaign.campaign.id, new Date(Date.now() + 3 * HOUR))
  await pool()
  const c = await pool()

  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: { "x-publishable-api-key": pk } }), "regions")
  const regionId = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((x) => x.iso_2 === CC)).id
  const ctx = (g: { id: string; join_token: string }): TeamGroupCtx => ({ admin, pk, variantId, regionId, groupId: g.id, token: g.join_token })
  await joinWith(request, ctx(a), await createCustomer(request, pk), [{ variant_id: variantId, quantity: 2 }])
  await joinWith(request, ctx(c), await createCustomer(request, pk), [{ variant_id: variantId, quantity: 1 }])
  await joinWith(request, ctx(c), await createCustomer(request, pk), [{ variant_id: variantId, quantity: 2 }])
})

test.afterAll(async ({ request }) => {
  // แคมเปญ active ลบไม่ได้ → ปิด (ended) ก่อนลบสินค้า
  if (campaignId) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/status`, { headers: admin, data: { status: "ended" } }),
      "end campaign"
    )
  }
  await deleteAllThenExpectOk(request, admin, [product && `/admin/products/${product.productId}`])
})

for (const viewport of VIEWPORTS) {
  test(`AC-620 รายการกลุ่มเรียงใกล้ครบก่อน กลุ่มเต็มต่อท้าย นับถอยหลังต่อกลุ่ม (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    const rows = page.getByTestId("group-list-item")

    await step("เปิดหน้ารายการกลุ่มของแคมเปญ", async () => {
      await page.goto(`/${CC}/group-buy/${campaignId}`)
      await expect(page.getByTestId("group-list-page")).toBeVisible()
      await expect(rows).toHaveCount(3)
    })

    await step("ลำดับ 2/5, 0/5, เต็ม และ countdown ของสองแถวแรกต่างกัน", async () => {
      const [a, b, c] = tokens
      await expect(rows.nth(0)).toHaveAttribute("data-token", a)
      await expect(rows.nth(1)).toHaveAttribute("data-token", b)
      await expect(rows.nth(2)).toHaveAttribute("data-token", c)
      await expect(rows.nth(0).getByTestId("group-list-item-progress")).toContainText("2 / 5")
      await expect(rows.nth(1).getByTestId("group-list-item-progress")).toContainText("0 / 5")
      await expect(rows.nth(2).getByTestId("group-list-item-progress")).toContainText("3 / 5")
      const first = await rows.nth(0).getByTestId("group-list-item-countdown").textContent()
      const second = await rows.nth(1).getByTestId("group-list-item-countdown").textContent()
      expect(first, "นับถอยหลังของกลุ่มแรก").toMatch(/\d{2}:\d{2}:\d{2}/)
      expect(second, "นับถอยหลังของกลุ่มที่สอง").toMatch(/\d{2}:\d{2}:\d{2}/)
      expect(first, "นับถอยหลังของแต่ละกลุ่มตาม ends_at ของตัวเอง").not.toBe(second)
    })

    await step("แถวเต็มบอกชัดและไม่มีลิงก์เข้าร่วม; หน้าไม่ล้นแนวนอน", async () => {
      const full = rows.nth(2)
      await expect(full).toHaveAttribute("data-join-state", "full")
      await expect(full.getByTestId("group-list-item-join")).toHaveCount(0)
      await expect(full.getByTestId("group-list-item-state")).toContainText(THAI)
      await expect(rows.nth(0)).toHaveAttribute("data-join-state", "joinable")
      await expect(rows.nth(1)).toHaveAttribute("data-join-state", "joinable")
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
      // ภาพ: แถวเต็มอยู่ในจอ (ขอบล่างของรายการ)
      await full.scrollIntoViewIfNeeded()
      await evidence(`list-${viewport.width}`)
    })

    await step("กดเข้าร่วมแถวแรก → หน้ากลุ่ม /g/<token>", async () => {
      await rows.nth(0).getByTestId("group-list-item-join").click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/g/${tokens[0]}$`))
      await expect(page.getByTestId("group-page")).toBeVisible()
    })
  })
}

test("AC-619 แคมเปญที่ไม่มีอยู่ → หน้า 404", async ({ page }) => {
  const res = await page.goto(`/${CC}/group-buy/gbc_does_not_exist`)
  expect(res?.status(), "status ของหน้า").toBe(404)
})
