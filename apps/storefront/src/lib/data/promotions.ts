"use server"

import { sdk } from "@lib/config"
import { CATALOG_REVALIDATE_SECONDS } from "@lib/util/catalog-cache"
import type { PublicPromotionCode } from "@lib/util/public-promotion"

/**
 * CORE-N32 (spec 01 กฎข้อ 214a, ADR-017): โค้ดส่วนลดสาธารณะ (`GET /store/promotion-codes` ของ CORE-N29) — ผลเหมือนกันทุกคน
 * จึงไม่ส่ง JWT และ cache แบบแคตตาล็อก (force-cache + revalidate) → backend ได้ ≤ 1 request/นาที/instance
 * ล้ม/timeout/body ผิดรูป → [] (ไม่แสดงส่วนนี้ ไม่บล็อกหน้า)
 */
export const listPublicPromotionCodes = async (): Promise<PublicPromotionCode[]> => {
  try {
    const { promotion_codes } = await sdk.client.fetch<{ promotion_codes?: PublicPromotionCode[] }>(
      "/store/promotion-codes",
      {
        method: "GET",
        next: { revalidate: CATALOG_REVALIDATE_SECONDS },
        cache: "force-cache",
      }
    )
    return Array.isArray(promotion_codes) ? promotion_codes : []
  } catch {
    return []
  }
}
