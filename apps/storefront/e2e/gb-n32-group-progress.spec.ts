import { Locator } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, joinWith, stockedProduct, type StockedProduct } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, publishableKey, statusDetail, variantOf } from "./support/medusa"

// GB-N32 (spec 04 กฎ 88, AC-703): แถบความคืบหน้าของ `/g/<token>` และแถวหน้ารายการกลุ่มเป็น Progress ของ shadcn (`data-slot="progress"`)
// และ computed style เท่าที่ browser render บน develop ก่อนเปลี่ยน (วัดบน build ของ develop 2026-12-26 — บทเรียน SFUI ใน CLAUDE.md):
// แถบสูง 8px มุมโค้งเต็ม สีพื้นเท่า token `bg-muted` (Chromium คืนเป็น lab(...) — เทียบกับ element ทดสอบที่มี class bg-muted ในหน้าเดียวกัน)
// ส่วนที่เติมสี primary rgb(23, 23, 23) กว้าง 40% ของแถบ (2/5 ชิ้น) · ชื่อ a11y เดิม
// แคมเปญ pool เป้า 5 ชิ้น หนึ่ง pool ที่มีสมาชิกซื้อ 2 ชิ้น · หา element ด้วย data-testid (ADR-014) · afterAll ปิดแคมเปญแล้วลบสินค้า
test.use({ evidenceTarget: { feature: "r77", taskId: "GB-N32" } })
test.describe.configure({ mode: "serial" })

const HOUR = 60 * 60 * 1000
const PRIMARY = "rgb(23, 23, 23)"

let admin: Headers
let product: StockedProduct | undefined
let campaignId = ""
let token = ""

test.beforeAll(async ({ request }) => {
  test.setTimeout(120_000)
  admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  product = await stockedProduct(request, admin, 100)
  const { variantId } = await variantOf(request, pk, product.handle)
  campaignId = await groupCampaignFor(request, product.productId, {
    mode: "pool",
    discount: { type: "percentage", value: 10 },
    target_type: "units",
    target_value: 5,
    endsInMs: 2 * HOUR,
  })
  const res = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/groups`, { headers: admin, data: {} })
  expect(res.status(), await statusDetail(res, "create pool", 201)).toBe(201)
  const { group } = (await res.json()) as { group: { id: string; join_token: string } }
  token = group.join_token
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: { "x-publishable-api-key": pk } }), "regions")
  const regionId = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((x) => x.iso_2 === CC)).id
  await joinWith(request, { admin, pk, variantId, regionId, groupId: group.id, token }, await createCustomer(request, pk), [
    { variant_id: variantId, quantity: 2 },
  ])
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

/** แถบเดียวในกล่อง: Progress ของ shadcn, ชื่อ/ค่า a11y เดิม, computed style เท่า develop, ส่วนที่เติมเห็น 40% ของแถบ (indicator ถูกตัดด้วย overflow hidden) */
async function expectGroupProgress(box: Locator) {
  const bar = box.getByRole("progressbar")
  await expect(bar).toHaveCount(1)
  await expect(bar).toHaveAttribute("data-slot", "progress")
  await expect(bar).toHaveAttribute("aria-label", "ความคืบหน้าของกลุ่ม")
  await expect(bar).toHaveAttribute("aria-valuenow", "40")
  await expect(bar).toHaveAttribute("aria-valuemin", "0")
  await expect(bar).toHaveAttribute("aria-valuemax", "100")
  await expect(bar).toHaveCSS("height", "8px")
  const muted = await bar.page().evaluate(() => {
    const probe = document.createElement("div")
    probe.className = "bg-muted"
    document.body.appendChild(probe)
    const color = getComputedStyle(probe).backgroundColor
    probe.remove()
    return color
  })
  await expect(bar).toHaveCSS("background-color", muted)
  await expect(bar).toHaveCSS("overflow", "hidden")
  const fill = bar.locator("div")
  await expect(fill).toHaveCount(1)
  await expect(fill).toHaveCSS("background-color", PRIMARY)
  // ค่าตำแหน่งอ่านหลัง transition ของ indicator จบ (poll จนนิ่งที่ 40%)
  await expect
    .poll(
      () =>
        bar.evaluate((el) => {
          const b = el.getBoundingClientRect()
          const f = el.firstElementChild!.getBoundingClientRect()
          const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius)
          return { visible: Math.round(((Math.min(f.right, b.right) - Math.max(f.left, b.left)) / b.width) * 100), round: radius >= b.height / 2 }
        }),
      { intervals: [200], timeout: 5_000 }
    )
    .toEqual({ visible: 40, round: true })
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-703 แถบความคืบหน้าของ /g/ และหน้ารายการกลุ่มเป็น Progress ของ shadcn สี/ขนาด/a11y เดิม (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)

    await step("/g/<token>: group-progress", async () => {
      await page.goto(`/${CC}/g/${token}`)
      const box = page.getByTestId("group-progress")
      await expect(box).toContainText("2 / 5")
      await expectGroupProgress(box)
      await evidence(`01-group-page-progress-${viewport.width}`)
    })

    await step("หน้ารายการกลุ่ม: group-list-item-progress", async () => {
      await page.goto(`/${CC}/group-buy/${campaignId}`)
      const box = page.locator(`[data-testid="group-list-item"][data-token="${token}"]`).getByTestId("group-list-item-progress")
      await expect(box).toContainText("2 / 5")
      await expectGroupProgress(box)
      await evidence(`02-group-list-progress-${viewport.width}`)
    })
  })
}

// GB-N40 (spec 04 กฎ 93e, AC-727): indicator ของ Progress (CLI มี `transition-all`) ไม่ animate เมื่อผู้ใช้ตั้ง prefers-reduced-motion
// — ปิดผ่าน class ของ wrapper (ห้ามแก้ ui/progress.tsx); ไม่ reduce → transition ของ CLI คงเดิม (กฎ 88 "ที่ตั้งใจต่าง")
test("AC-727 prefers-reduced-motion → indicator ของแถบความคืบหน้าไม่มี transition (/g/ และหน้ารายการ)", async ({ page, step }) => {
  const indicator = (box: Locator) => box.locator('[data-slot="progress-indicator"]')
  const pages = [
    { path: `/${CC}/g/${token}`, box: () => page.getByTestId("group-progress") },
    {
      path: `/${CC}/group-buy/${campaignId}`,
      box: () => page.locator(`[data-testid="group-list-item"][data-token="${token}"]`).getByTestId("group-list-item-progress"),
    },
  ]
  for (const { path, box } of pages) {
    await step(`${path}: ไม่ reduce → transition-property all (ของ CLI)`, async () => {
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await page.goto(path)
      await expect(indicator(box())).toHaveCSS("transition-property", "all")
    })
    await step(`${path}: reduce → transition-property none`, async () => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await expect(indicator(box())).toHaveCSS("transition-property", "none")
    })
  }
})
