import { APIRequestContext, Locator } from "@playwright/test"

import { ADMIN_UI_OPTIONS, adminText, loginAdmin } from "./support/admin"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders, Headers } from "./support/medusa"

// CORE-N26 (spec 01 กฎข้อ 206, AC-583): widget ของ admin หน้า list/detail ของ promotion บอกว่ายอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT
// ข้อความที่คาดอ่านจาก `src/admin/i18n/json/en` (lng=en — ADR-031); หา element ด้วย data-testid
// หัวข้อหน้า detail ของ dashboard ไม่มี testid → หาด้วย role + ชื่อ (ข้อยกเว้นข้อ 4 — ADR-018) เพื่อรอให้หน้าโหลดเสร็จก่อนนับ widget
// CORE-N28 (กฎ 208, AC-589): `db:migrate` รัน migration script ที่ตั้ง default layout ให้ note ขึ้นบนสุด → note อยู่ก่อนตาราง (list)
// และก่อน heading ของ PromotionGeneralSection (detail) และอยู่ในจอแรกโดยไม่ scroll
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "r73", taskId: "CORE-N26" },
})

const NOTE = "promotion-tax-inclusive-note"
const SHIPPING_NOTE = "promotion-fixed-shipping-note"

async function post(
  request: APIRequestContext,
  admin: Headers,
  path: string,
  data: Record<string, unknown>
) {
  const res = await request.post(`${BACKEND_URL}${path}`, {
    headers: admin,
    data,
  })
  expect(res.ok(), `POST ${path}: ${res.status()}`).toBe(true)
  return (await res.json()).promotion as { id: string; code: string }
}

// ไม่ใช้ `createPromotion` ของ support/promotion.ts — ต้องกำหนด application_method/status เอง (fixed items, ค่าส่ง)
const postPromotion = (
  request: APIRequestContext,
  admin: Headers,
  prefix: string,
  application_method: Record<string, unknown>,
  status = "active"
) =>
  post(request, admin, "/admin/promotions", {
    code: `${prefix}-${Date.now()}`,
    type: "standard",
    status,
    is_automatic: false,
    application_method,
  })

/**
 * AC-589: ขอบบนของ `upper` อยู่สูงกว่าขอบบนของ `lower` — LayoutComposer วาง widget ตามลำดับเดิมก่อนแล้วจัดใหม่เมื่อ layout configuration
 * ของ zone โหลดเสร็จ (request แยก) จึง poll จนกว่าจะจัดเสร็จ ไม่อ่านครั้งเดียว
 */
async function expectAbove(upper: Locator, lower: Locator) {
  await expect
    .poll(
      async () => {
        const [a, b] = [await upper.boundingBox(), await lower.boundingBox()]
        return a && b ? b.y - a.y : null
      },
      { message: "note อยู่สูงกว่า element อ้างอิง", timeout: 10_000 }
    )
    .toBeGreaterThan(0)
}

test("AC-583 + AC-589: หน้า list และ detail ของ promotion แสดงข้อความยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT", async ({
  page,
  request,
  step,
  evidence,
}) => {
  // โหลด admin bundle ครั้งแรกหลัง start (cold)
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const created: string[] = []
  try {
    const fixed = await postPromotion(request, admin, "CORE-N26-FIX", {
      type: "fixed",
      target_type: "items",
      allocation: "each",
      max_quantity: 1,
      value: 100,
      currency_code: "thb",
    })
    created.push(fixed.id)
    const percentage = await postPromotion(request, admin, "CORE-N26-PCT", {
      type: "percentage",
      target_type: "items",
      allocation: "each",
      max_quantity: 1,
      value: 10,
    })
    created.push(percentage.id)
    // กฎ 205b/e: สร้าง fixed ค่าส่งตรงไม่ได้ → สร้าง percentage แบบ draft แล้วเปลี่ยนเป็น fixed (ผลลัพธ์ไม่ active จึงผ่าน)
    const shipping = await postPromotion(
      request,
      admin,
      "CORE-N26-SHIP",
      {
        type: "percentage",
        target_type: "shipping_methods",
        allocation: "across",
        value: 100,
      },
      "draft"
    )
    created.push(shipping.id)
    await post(request, admin, `/admin/promotions/${shipping.id}`, {
      application_method: { type: "fixed", value: 5, currency_code: "thb" },
    })

    await step(
      "หน้า /app/promotions มีข้อความ VAT (ค่า en ของกฎ 206a)",
      async () => {
        await loginAdmin(page)
        await page.goto(`${BACKEND_URL}/app/promotions`)
        await expect(page.getByTestId(NOTE)).toHaveText(
          adminText("en", "ecom-common", "promotionTaxNote.fixed"),
          {
            timeout: 30_000,
          }
        )
        // AC-589: ตารางของ dashboard ไม่มี testid → role ภายใน main (ข้อยกเว้นข้อ 4 — ADR-018)
        const table = page.getByRole("main").getByRole("table")
        await expect(table).toBeVisible()
        await expectAbove(page.getByTestId(NOTE), table)
        expect(await page.evaluate(() => window.scrollY)).toBe(0)
        await expect(page.getByTestId(NOTE)).toBeInViewport({ ratio: 1 })
        await evidence("01-promotion-list-note")
      }
    )

    await step("หน้า detail ของ fixed items มีข้อความ VAT", async () => {
      await page.goto(`${BACKEND_URL}/app/promotions/${fixed.id}`)
      const heading = page
        .getByRole("main")
        .getByRole("heading", { name: fixed.code })
      await expect(heading).toBeVisible({ timeout: 30_000 })
      await expect(page.getByTestId(NOTE)).toHaveText(
        adminText("en", "ecom-common", "promotionTaxNote.fixed")
      )
      // AC-589: note อยู่ก่อน heading ของ section แรก (PromotionGeneralSection) และอยู่ในจอแรก
      await expectAbove(page.getByTestId(NOTE), heading)
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      await expect(page.getByTestId(NOTE)).toBeInViewport({ ratio: 1 })
      await expect(page.getByTestId(SHIPPING_NOTE)).toHaveCount(0)
      await evidence("02-promotion-fixed-detail-note")
    })

    await step("หน้า detail ของ percentage ไม่มีข้อความ", async () => {
      await page.goto(`${BACKEND_URL}/app/promotions/${percentage.id}`)
      await expect(
        page.getByRole("heading", { name: percentage.code })
      ).toBeVisible({ timeout: 30_000 })
      await expect(page.getByTestId(NOTE)).toHaveCount(0)
      await expect(page.getByTestId(SHIPPING_NOTE)).toHaveCount(0)
    })

    await step(
      "หน้า detail ของ fixed ค่าส่งแสดงข้อความของกฎ 205 แทน (กฎ 206b)",
      async () => {
        await page.goto(`${BACKEND_URL}/app/promotions/${shipping.id}`)
        await expect(
          page.getByRole("heading", { name: shipping.code })
        ).toBeVisible({ timeout: 30_000 })
        await expect(page.getByTestId(SHIPPING_NOTE)).toHaveText(
          adminText("en", "ecom-common", "promotionTaxNote.fixedShipping")
        )
        await expect(page.getByTestId(NOTE)).toHaveCount(0)
        await evidence("03-promotion-fixed-shipping-note")
      }
    )
  } finally {
    await deleteAllThenExpectOk(
      request,
      admin,
      created.map((id) => `/admin/promotions/${id}`)
    )
  }
})
