import type { APIRequestContext } from "@playwright/test"

import { BACKEND_URL, expect } from "./fixtures"
import type { Headers } from "./medusa"

/**
 * โค้ดส่วนลดแบบกรอกเอง (ไม่ผูก campaign) ลด 10% ทั้ง order — `code` = `<prefix>-<เวลา ms>` (คงตัวพิมพ์ของ prefix)
 * ผู้เรียกลบด้วย `DELETE /admin/promotions/:promotionId` ใน `finally` (CORE-4j, CORE-117)
 */
export async function createPromotion(request: APIRequestContext, admin: Headers, prefix: string) {
  const code = `${prefix}-${Date.now()}`
  const res = await request.post(`${BACKEND_URL}/admin/promotions`, {
    headers: admin,
    data: {
      code,
      type: "standard",
      status: "active",
      is_automatic: false,
      application_method: { type: "percentage", target_type: "order", allocation: "across", value: 10 },
    },
  })
  expect(res.ok(), `create promotion: ${res.status()}`).toBe(true)
  return { code, promotionId: (await res.json()).promotion.id as string }
}

/**
 * CORE-N35 (spec 01 AC-657): โค้ดสาธารณะ (`metadata.storefront_public` — CORE-N29) ลด 10% ของสินค้า
 * `targetProductId` = จำกัดเฉพาะสินค้านั้น (target rule `items.product.id`) — ตะกร้าที่ไม่มีสินค้านั้นใช้ไม่ได้
 * คืน id ให้ผู้เรียกลบใน `finally`
 */
export async function createPublicPromotion(
  request: APIRequestContext,
  admin: Headers,
  code: string,
  { targetProductId }: { targetProductId?: string } = {}
) {
  const res = await request.post(`${BACKEND_URL}/admin/promotions`, {
    headers: admin,
    data: {
      code,
      type: "standard",
      status: "active",
      is_automatic: false,
      metadata: { storefront_public: true },
      application_method: {
        type: "percentage",
        target_type: "items",
        allocation: "across",
        value: 10,
        ...(targetProductId
          ? { target_rules: [{ attribute: "items.product.id", operator: "in", values: [targetProductId] }] }
          : {}),
      },
    },
  })
  expect(res.ok(), `create public promotion: ${res.status()}`).toBe(true)
  return (await res.json()).promotion.id as string
}
