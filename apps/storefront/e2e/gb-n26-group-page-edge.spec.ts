import { Client } from "pg"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, joinWith, stockedProduct, type StockedProduct, type TeamGroupCtx } from "./support/group-buy"
import {
  STOREFRONT_COUNTRY as CC,
  type Customer,
  Headers,
  adminHeaders,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
  statusDetail,
  variantOf,
} from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N26 (spec 04 กฎ 80, AC-627): หน้า `/<cc>/g/<token>` กรณีขอบ — แคมเปญ pool เป้า 5 ชิ้น 3 ชุด (สินค้าของ test เองชุดละตัว):
// C1 กลุ่ม CLOSED (admin fail ก่อนหมดเวลา), A (ลูกค้า X เข้าร่วม), B (ว่าง) · C2 `max_total_orders: 1` + 1 join (= sold_out) ·
// C3 admin ตั้ง ended แล้วเลื่อน `ends_at` ของ Medusa campaign ให้ผ่านไปแล้ว (แคมเปญจบ → ไม่มีลิงก์กลุ่มอื่น)
// หน้าอ่าน no-store จึงไม่ต้องรอ cache; หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญแล้วลบสินค้าของ test
test.use({ evidenceTarget: { feature: "r75", taskId: "GB-N26" } })
test.describe.configure({ mode: "serial" })

const HOUR = 60 * 60 * 1000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]
const CAMPAIGN = {
  mode: "pool",
  discount: { type: "percentage", value: 10 },
  target_type: "units",
  target_value: 5,
  endsInMs: 2 * HOUR,
} as const

/** เลื่อน `ends_at` ของ Medusa campaign ใน DB ตรง (CI ตั้ง DATABASE_URL) แบบ GB-N23 — แคมเปญที่ไม่ใช่ draft แก้ผ่าน API ไม่ได้ (กฎข้อ 48) */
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
const products: StockedProduct[] = []
const campaignIds: string[] = []
let c1 = ""
let member: Customer
const tok = { closed: "", a: "", b: "", soldOut: "", ended: "" }

test.beforeAll(async ({ request }) => {
  test.setTimeout(240_000)
  admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: { "x-publishable-api-key": pk } }), "regions")
  const regionId = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((x) => x.iso_2 === CC)).id

  const setup = async (opts: { max_total_orders?: number } = {}) => {
    const product = await stockedProduct(request, admin, 100)
    products.push(product)
    const { variantId } = await variantOf(request, pk, product.handle)
    const id = await groupCampaignFor(request, product.productId, { ...CAMPAIGN, ...opts })
    campaignIds.push(id)
    const pool = async () => {
      const res = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/groups`, { headers: admin, data: {} })
      expect(res.status(), await statusDetail(res, "create pool", 201)).toBe(201)
      const { group } = await res.json()
      const ctx: TeamGroupCtx = { admin, pk, variantId, regionId, groupId: group.id, token: group.join_token }
      return ctx
    }
    return { id, pool, variantId }
  }
  const one = (variantId: string) => [{ variant_id: variantId, quantity: 1 }]

  // C1: ร้านปิดก่อน + อยู่กลุ่มอื่น
  const s1 = await setup()
  c1 = s1.id
  const closed = await s1.pool()
  const a = await s1.pool()
  const b = await s1.pool()
  await ok(await request.post(`${BACKEND_URL}/admin/group-buy/groups/${closed.groupId}/fail`, { headers: admin }), "fail group")
  member = await createCustomer(request, pk)
  await joinWith(request, a, member, one(s1.variantId))
  Object.assign(tok, { closed: closed.token, a: a.token, b: b.token })

  // C2: แคมเปญรับครบ (sold_out) — กลุ่มยังไม่ครบเป้าและไม่เต็ม
  const s2 = await setup({ max_total_orders: 1 })
  const g2 = await s2.pool()
  await joinWith(request, g2, await createCustomer(request, pk), one(s2.variantId))
  tok.soldOut = g2.token

  // C3: แคมเปญจบแล้ว (ended + ends_at ผ่านไปแล้ว)
  const s3 = await setup()
  const g3 = await s3.pool()
  tok.ended = g3.token
  const base3 = `${BACKEND_URL}/admin/group-buy/campaigns/${s3.id}`
  await ok(await request.post(`${base3}/status`, { headers: admin, data: { status: "ended" } }), "end campaign")
  const { campaign } = await ok(await request.get(base3, { headers: admin }), "get campaign")
  await moveEndsAt(campaign.campaign.id, new Date(Date.now() - HOUR))
})

test.afterAll(async ({ request }) => {
  // แคมเปญ active ลบไม่ได้ → ปิด (ended) ก่อนลบสินค้า; C3 ended แล้ว (ซ้ำ = ข้าม)
  for (const id of campaignIds) {
    await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } })
  }
  await deleteAllThenExpectOk(
    request,
    admin,
    products.map((p) => `/admin/products/${p.productId}`)
  )
})

for (const viewport of VIEWPORTS) {
  test(`AC-627 หน้ากลุ่มกรณีขอบ: ร้านปิดก่อน, สิทธิ์หมด, อยู่กลุ่มอื่น, แคมเปญจบ (${viewport.width})`, async ({ page, context, baseURL, step, evidence }) => {
    await page.setViewportSize(viewport)
    const status = page.getByTestId("group-status")
    const unavailable = page.getByTestId("group-join-unavailable")
    const other = page.getByTestId("group-other-groups-link")

    await step("กลุ่มที่ร้านปิดก่อนกำหนด → ข้อความร้านปิดก่อน + ลิงก์ดูกลุ่มอื่น", async () => {
      await page.goto(`/${CC}/g/${tok.closed}`)
      await expect(status).toHaveAttribute("data-closed-early", "true")
      await expect(status).toHaveAttribute("data-status", "failed")
      await expect(status).toContainText(THAI)
      await expect(page.getByTestId("group-join-button")).toHaveCount(0)
      await expect(other).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
      await evidence(`closed-early-${viewport.width}`)
    })

    await step("คลิกดูกลุ่มอื่น → หน้ารายการกลุ่มของแคมเปญ (ไม่ใช่ 404)", async () => {
      await other.click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/group-buy/${c1}$`))
      await expect(page.getByTestId("group-list-page")).toBeVisible()
    })

    await step("แคมเปญรับครบ → เข้าร่วมไม่ได้ (sold_out) ไม่มีปุ่ม join", async () => {
      await page.goto(`/${CC}/g/${tok.soldOut}`)
      await expect(unavailable).toHaveAttribute("data-reason", "sold_out")
      await expect(unavailable).toContainText(THAI)
      await expect(page.getByTestId("group-join-button")).toHaveCount(0)
      await expect(page.getByTestId("group-progress")).toBeVisible()
      // GB-N28 (กฎ 82, AC-676): เข้าร่วมไม่ได้ → ไม่มีลิงก์แชร์
      await expect(page.getByTestId("group-share-link")).toHaveCount(0)
    })

    await step("แคมเปญจบแล้ว → ไม่มีลิงก์ดูกลุ่มอื่น", async () => {
      await page.goto(`/${CC}/g/${tok.ended}`)
      await expect(page.getByTestId("group-page")).toBeVisible()
      // GB-N39 (กฎ 89): หมดเวลา → หน้าสิ้นสุด (ไม่มีความคืบหน้า)
      await expect(page.getByTestId("group-campaign-ended")).toBeVisible()
      await expect(page.getByTestId("group-progress")).toHaveCount(0)
      await expect(other).toHaveCount(0)
    })

    await step("ลูกค้าที่อยู่กลุ่ม A เปิดลิงก์กลุ่ม B → other_group; กลุ่ม A ของตัวเองยังมีฟอร์ม", async () => {
      await signInAs(context, baseURL!, member)
      await page.goto(`/${CC}/g/${tok.b}`)
      await expect(unavailable).toHaveAttribute("data-reason", "other_group")
      await expect(page.getByTestId("group-join-button")).toHaveCount(0)
      await expect(other).toBeVisible()
      // GB-N28 (กฎ 82, AC-676): ผู้ดูอยู่กลุ่มอื่น แต่เพื่อนยังเข้าร่วมกลุ่ม B ได้ → ลิงก์แชร์ยังแสดง
      await expect(page.getByTestId("group-share-link")).toHaveAttribute("href", new RegExp(`/g/${tok.b}$`))
      await evidence(`other-group-${viewport.width}`)
      await page.goto(`/${CC}/g/${tok.a}`)
      await expect(page.getByTestId("group-join-button")).toBeVisible()
      await expect(unavailable).toHaveCount(0)
    })
  })
}
