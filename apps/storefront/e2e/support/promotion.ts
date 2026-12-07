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
