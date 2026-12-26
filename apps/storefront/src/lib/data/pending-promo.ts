"use server"

import { applyPromotions, retrieveCart } from "@lib/data/cart"
import { getAuthHeaders, getPendingPromoCookie, removePendingPromoCookie } from "@lib/data/cookies"
import { getCartFlashAllocations } from "@lib/data/flash-sales"
import { PROMOTION_FAILED } from "@lib/forms/discount"
import { actionErrorMessage } from "@lib/util/action-result"
import { flashUnitsByLine, mayHaveFlashAllocation } from "@lib/util/flash-sale"
import { isCustomerCode } from "@lib/util/price-breakdown"
import { isPromoLinkCode, promoConflict } from "@lib/util/public-promotion"

/** CORE-N34 (spec 01 กฎข้อ 216c): ผลของการใส่โค้ดจาก cookie `_pending_promo` */
export type PendingPromoResult =
  | { state: "none" }
  | { state: "unauthorized"; code: string }
  | { state: "conflict"; reason: "flash" | "group_buy"; code: string }
  | { state: "applied"; code: string }
  | { state: "not_applicable"; code: string }
  | { state: "failed"; code: string; message: string }

/**
 * CORE-N34 (กฎข้อ 216c): ใส่โค้ดที่รอใช้ให้ cart ของลูกค้า — ไม่มี cookie/ไม่ผ่าน `PROMO_LINK_CODE` (ลบ) → none ไม่เรียก backend;
 * ไม่มี JWT/401 → คง cookie; cart มีแฟลช/ซื้อกลุ่ม → conflict (คง cookie ให้ลูกค้ายืนยัน/ทิ้งเอง);
 * นอกนั้นใส่ด้วยชุด "โค้ดลูกค้าเดิม + code" แล้วลบ cookie ทุกผล (กันวนซ้ำ — ลูกค้าพิมพ์เองได้)
 */
export async function applyPendingPromotion(): Promise<PendingPromoResult> {
  const code = await getPendingPromoCookie()
  if (!code) {
    return { state: "none" }
  }
  if (!isPromoLinkCode(code)) {
    await removePendingPromoCookie()
    return { state: "none" }
  }
  if (!("authorization" in (await getAuthHeaders()))) {
    return { state: "unauthorized", code }
  }

  const cart = await retrieveCart(undefined, undefined, { fresh: true })
  if (!cart?.items?.length) {
    return { state: "none" }
  }
  const allocation = mayHaveFlashAllocation(cart.items, cart.promotions) ? await getCartFlashAllocations(cart.id) : null
  const reason = promoConflict({ promotions: cart.promotions, flashUnits: flashUnitsByLine(allocation) })
  if (reason) {
    return { state: "conflict", reason, code }
  }

  const codes = (cart.promotions ?? []).flatMap((p) => (p.code && isCustomerCode(p.code, cart.promotions) ? [p.code] : []))
  const result = await applyPromotions([...codes, code])
  if ("error" in result) {
    if (result.error === "unauthorized") {
      return { state: "unauthorized", code }
    }
    await removePendingPromoCookie()
    return { state: "failed", code, message: actionErrorMessage(result.error, PROMOTION_FAILED) }
  }
  await removePendingPromoCookie()
  const wanted = code.toLowerCase()
  return result.codes.some((c) => c.toLowerCase() === wanted) ? { state: "applied", code } : { state: "not_applicable", code }
}

/** CORE-N34 (กฎข้อ 216b, 219c): "ไม่ใช้โค้ดนี้" / ใช้โค้ดจากหน้ายืนยันแฟลชแล้ว → ลบ cookie (ไม่มี request ไป backend) */
export async function dismissPendingPromotion(): Promise<void> {
  await removePendingPromoCookie()
}
