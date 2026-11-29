"use client"

import { applyPromotions } from "@lib/data/cart"
import { settleAction } from "@lib/util/action-result"
import { type StaleFlashPromotion, flashRefreshOutcome } from "@lib/util/flash-sale"
import { isCustomerCode } from "@lib/util/price-breakdown"
import { HttpTypes } from "@medusajs/types"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

export const FLASH_ENDED_NOTICE = "แฟลชเซลสิ้นสุดแล้ว ราคาในตะกร้าปรับเป็นราคาปกติ"

// review #658: sessionStorage throw ได้ (browser ปิด storage) → ถือว่ายังไม่เคยลอง/จำไม่ได้ — `started` ref จำกัดเหลือครั้งเดียวต่อ mount
const tried = (key: string) => {
  try {
    return !!window.sessionStorage.getItem(key)
  } catch {
    return false
  }
}
const remember = (key: string) => {
  try {
    window.sessionStorage.setItem(key, "1")
  } catch {
    // จำไม่ได้ — ลองใหม่เมื่อ mount ครั้งถัดไป
  }
}

/**
 * FS-28 (spec 03 กฎข้อ 33b — Q-R51-5 = ก): ตอนโหลดหน้า cart/checkout ที่มี flash "อาจค้าง" → ให้ Medusa คำนวณ promotion ใหม่ด้วย action เดิม
 * `applyPromotions(<โค้ดของลูกค้า>)` ครั้งเดียวต่อ (cart id + ชุด promotion id) จำใน sessionStorage แล้ว `router.refresh()`;
 * notice เฉพาะเมื่อ promotion ที่อาจค้างหายไปจริง (ไม่ตั้ง timer ที่ `ends_at`)
 */
const FlashEndedRefresh = ({
  cartId,
  stale,
  promotions,
}: {
  cartId: string
  /** null = ข้อมูล FS-4 ล้ม → ไม่ตัดสิน */
  stale: StaleFlashPromotion[] | null | undefined
  promotions: HttpTypes.StoreCart["promotions"]
}) => {
  const router = useRouter()
  const [ended, setEnded] = useState(false)
  const started = useRef<string | null>(null)
  const key = stale?.length ? `fs28-flash-refresh:${cartId}:${stale.map((p) => p.id).join(",")}` : null
  const codes = (promotions ?? []).flatMap((p) => (p.code && isCustomerCode(p.code, promotions) ? [p.code] : []))
  const staleCodes = (stale ?? []).map((p) => p.code)

  useEffect(() => {
    if (!key || started.current === key || tried(key)) return
    started.current = key
    settleAction(applyPromotions(codes)).then((result) => {
      const outcome = flashRefreshOutcome(result, staleCodes)
      if (outcome.remember) remember(key)
      if (outcome.notice) setEnded(true)
      router.refresh()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ตัดสินจาก key (cart + ชุด promotion) เท่านั้น
  }, [key])

  if (!ended) return null
  return (
    <p role="status" className="text-sm leading-[1.4rem] text-foreground mb-4" data-testid="cart-flash-ended-notice">
      {FLASH_ENDED_NOTICE}
    </p>
  )
}

export default FlashEndedRefresh
