import crypto from "node:crypto"

import type { Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { call } from "./support/evoucher"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders } from "./support/medusa"
import { THAI } from "./support/thai-text"

// EV-N4 (spec 02 กฎ 47, AC-738 — review #1154): เปลี่ยนตัวเลือกบน PDP ของสินค้า e-voucher แล้ว `evoucher-partner-block` เปลี่ยนตาม variant ที่เลือก
// (`SelectedVariantPartnerBlock` อ่าน `?v_id=` ด้วย useSearchParams — PDP เขียน v_id ด้วย History API ตั้งแต่ FS-N7 spec 03 กฎ 60 จึงต้องมี e2e คุม)
// สินค้าของ test เอง: ตัวเลือก "มูลค่า" 2 ค่า แต่ละ variant มี pool ของ partner คนละราย (วิธีใช้ต่างกัน) + code 2 ใบ (มี stock ให้เลือกได้)
// afterAll (EV-N5 กฎ 48): ลบ pool → partner → สินค้า — pool ก่อนสินค้า (ลบ pool ที่มี code ต้องอ่าน inventory level ของ variant),
// partner หลัง pool (partner ที่ยังมี pool ลบไม่ได้ — 400)
// หา element ด้วย data-testid (ADR-014); ปุ่มตัวเลือกกรองด้วยค่าของ option ที่ test สร้างเอง (แบบ sfui-n21-pdp-variant-gallery)
test.use({ evidenceTarget: { feature: "r78", taskId: "EV-N4" } })
test.describe.configure({ mode: "serial" })

const VALUES = ["500", "1000"] as const
type Value = (typeof VALUES)[number]

let admin: Headers
let productId = ""
let handle = ""
const variantIds = {} as Record<Value, string>
const partners = {} as Record<Value, { name: string; howToUse: string }>
const created = { poolIds: [] as string[], partnerIds: [] as string[] }

test.beforeAll(async ({ request }) => {
  test.setTimeout(120_000)
  admin = await adminHeaders(request)
  const tag = `evn4-${Date.now()}-${crypto.randomInt(1e6)}`
  const { sales_channels } = await call(request, admin, "/admin/sales-channels?name=Default%20Sales%20Channel")
  const { stock_locations } = await call(request, admin, "/admin/stock-locations?limit=1")
  // variant ของ voucher: manage inventory + inventory item เดียว ไม่มี shipping profile (เงื่อนไขสร้าง pool — spec 02 กฎ 43g)
  const { product } = await call(request, admin, "/admin/products", {
    title: `EV-N4 ${tag}`,
    handle: tag,
    status: "published",
    sales_channels: [{ id: sales_channels[0].id }],
    options: [{ title: "มูลค่า", values: [...VALUES] }],
    variants: VALUES.map((value) => ({
      title: `${value} THB`,
      options: { มูลค่า: value },
      manage_inventory: true,
      prices: [{ currency_code: "thb", amount: Number(value) }],
    })),
  })
  productId = product.id
  handle = product.handle
  for (const value of VALUES) {
    const variantId: string = (product.variants as { id: string; title: string }[]).find((v) => v.title === `${value} THB`)!.id
    variantIds[value] = variantId
    const { variant } = await call(request, admin, `/admin/products/${productId}/variants/${variantId}?fields=inventory_items.inventory_item_id`)
    await call(request, admin, `/admin/inventory-items/${variant.inventory_items[0].inventory_item_id}/location-levels`, {
      location_id: stock_locations[0].id,
      stocked_quantity: 0,
    })
    partners[value] = { name: `Partner ${value} ${tag}`, howToUse: `แสดง code ของบัตร ${value} บาทที่แคชเชียร์` }
    const { partner } = await call(request, admin, "/admin/evoucher/partners", { name: partners[value].name })
    created.partnerIds.push(partner.id)
    const { pool } = await call(request, admin, "/admin/evoucher/pools", {
      partner_id: partner.id,
      variant_id: variantId,
      name: `Pool ${value} ${tag}`,
      how_to_use: partners[value].howToUse,
    })
    created.poolIds.push(pool.id)
    const imported = await request.post(`${BACKEND_URL}/admin/evoucher/pools/${pool.id}/import`, {
      headers: admin,
      multipart: {
        file: {
          name: "codes.csv",
          mimeType: "text/csv",
          buffer: Buffer.from([0, 1].map((i) => `${tag}-${value}-${i},${1111 * (i + 1)}\n`).join("")),
        },
      },
    })
    expect(imported.status(), `import codes ${value}`).toBe(200)
  }
})

test.afterAll(async ({ request }) => {
  await deleteAllThenExpectOk(request, admin, [
    ...created.poolIds.map((id) => `/admin/evoucher/pools/${id}`),
    ...created.partnerIds.map((id) => `/admin/evoucher/partners/${id}`),
    productId && `/admin/products/${productId}`,
  ])
})

const option = (page: Page, value: string) =>
  page.getByTestId("product-options").getByTestId("option-button").filter({ hasText: new RegExp(`^${value}$`) })

const expectPartner = async (page: Page, value: Value) => {
  // PDP เขียน v_id ด้วย history.replaceState (FS-N7) — URL มี query อื่นได้ จึงตรวจเฉพาะพารามิเตอร์ v_id
  await expect(page).toHaveURL(new RegExp(`[?&]v_id=${variantIds[value]}(&|$)`))
  const block = page.getByTestId("evoucher-partner-block")
  await expect(block).toHaveCount(1)
  await expect(block.getByTestId("evoucher-partner-name")).toHaveText(partners[value].name)
  await expect(block.getByTestId("evoucher-how-to-use")).toHaveText(partners[value].howToUse)
  await expect(block.getByTestId("evoucher-delivery-note")).toContainText(THAI)
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-738 เปลี่ยนตัวเลือกบน PDP e-voucher → v_id และ partner block เปลี่ยนตาม variant (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/products/${handle}`)
    await expect(page.getByTestId("product-options")).toBeVisible()

    await step(`เลือก ${VALUES[0]} → v_id และ partner block ของ ${VALUES[0]}`, async () => {
      await option(page, VALUES[0]).click()
      await expectPartner(page, VALUES[0])
      await evidence(`01-partner-${VALUES[0]}-${viewport.width}`)
    })

    await step(`เปลี่ยนเป็น ${VALUES[1]} → v_id และ partner block ของ ${VALUES[1]} (ไม่ค้างของเดิม)`, async () => {
      await option(page, VALUES[1]).click()
      await expectPartner(page, VALUES[1])
      await evidence(`02-partner-${VALUES[1]}-${viewport.width}`)
    })

    await step(`กลับเป็น ${VALUES[0]} → partner block กลับเป็นของ ${VALUES[0]}`, async () => {
      await option(page, VALUES[0]).click()
      await expectPartner(page, VALUES[0])
    })
  })
}
