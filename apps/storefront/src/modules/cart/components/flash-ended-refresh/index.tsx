"use client"

import { applyPromotions } from "@lib/data/cart"
import { getCartFlashAllocations } from "@lib/data/flash-sales"
import { settleAction } from "@lib/util/action-result"
import {
  type CartFlashAllocations,
  FLASH_ALLOCATION_CHANGED_NOTICE,
  type StaleFlashPromotion,
  flashAllocationRefreshOutcome,
  flashAllocationSignature,
  flashRefreshOutcome,
  retryTransientRefresh,
} from "@lib/util/flash-sale"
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
 * FS-35 (กฎข้อ 40b): allocation `stale` (สิทธิ์ลดหลังคำนวณราคา) → กลไกเดียวกันครั้งเดียวต่อ (cart id + ลายเซ็น allocation);
 * notice เฉพาะเมื่อ allocation ที่อ่านหลังคำนวณต่างจากก่อน — ทั้งสองเหตุพร้อมกันเรียก `applyPromotions` ครั้งเดียว
 * FS-38 (กฎข้อ 43): ผลล้มชั่วคราว (409 `PAYMENT_ALREADY_COMPLETED` หลัง race ทางบัตร, lock) → ลองใหม่ตาม backoff จำกัด ก่อนตัดสินแบบเดิม
 * FS-40 (กฎข้อ 45b): หยุดเมื่อ unmount หรือ key เปลี่ยน (loop ใหม่แทน) — รวมช่วงที่ applyPromotions ยังรอผล
 */
const FlashEndedRefresh = ({
  cartId,
  stale,
  promotions,
  allocation,
}: {
  cartId: string
  /** null = ข้อมูล FS-4 ล้ม → ไม่ตัดสิน */
  stale: StaleFlashPromotion[] | null | undefined
  promotions: HttpTypes.StoreCart["promotions"]
  /** FS-35: ผลของ route กฎข้อ 37 — null/undefined = ไม่ได้ขอหรือล้ม → ไม่ตัดสิน */
  allocation?: CartFlashAllocations | null
}) => {
  const router = useRouter()
  const [ended, setEnded] = useState(false)
  const [changed, setChanged] = useState(false)
  const started = useRef<string | null>(null)
  // FS-40 (review #679 nit 2): รุ่นของ loop — key เปลี่ยนระหว่าง retry → loop เดิมหยุด (ไม่ลองซ้ำ ไม่ทำต่อหลังได้ผล)
  const generation = useRef(0)
  // FS-38: หยุดลองใหม่เมื่อ unmount — ไม่ใช้ cleanup ของ effect หลัก: StrictMode เรียก cleanup แล้ว setup ซ้ำ ซึ่ง `started` กันไม่ให้เริ่มรอบใหม่
  // จึงจะยกเลิกรอบแรกโดยไม่มีรอบแทน
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const endedKey = stale?.length ? `fs28-flash-refresh:${cartId}:${stale.map((p) => p.id).join(",")}` : null
  const signature = allocation ? flashAllocationSignature(allocation.lines) : ""
  const allocationKey = allocation?.stale ? `fs35-flash-allocation:${cartId}:${signature}` : null
  const codes = (promotions ?? []).flatMap((p) => (p.code && isCustomerCode(p.code, promotions) ? [p.code] : []))
  const staleCodes = (stale ?? []).map((p) => p.code)

  useEffect(() => {
    const due = [endedKey, allocationKey].filter((k): k is string => !!k && !tried(k))
    const run = due.join("|")
    // StrictMode เรียก effect ซ้ำด้วย key เดิม → run เท่าเดิม ไม่ยกเลิก loop ของตัวเอง
    if (started.current === run) return
    // qa #682 D-1: key เปลี่ยนหรือหมด (due ว่าง) → loop เดิมหยุดเสมอ ก่อนตัดสินว่าจะเริ่ม loop ใหม่หรือไม่
    started.current = run
    const mine = ++generation.current
    if (!due.length) return
    const cancelled = () => !alive.current || generation.current !== mine
    retryTransientRefresh(() => settleAction(applyPromotions(codes)), { cancelled }).then(async (result) => {
      // review #679 nit 1: unmount/key ใหม่ระหว่างที่ applyPromotions ครั้งสุดท้ายยังรอ → ไม่ทำต่อ
      if (!result || cancelled()) return
      if (endedKey && due.includes(endedKey)) {
        const outcome = flashRefreshOutcome(result, staleCodes)
        if (outcome.remember) remember(endedKey)
        if (outcome.notice) setEnded(true)
      }
      if (allocationKey && due.includes(allocationKey)) {
        const after = "error" in result ? null : await getCartFlashAllocations(cartId).catch(() => null)
        // review #682 nit 1: unmount/key ใหม่ระหว่างรอ route allocation → ไม่ทำต่อ
        if (cancelled()) return
        const outcome = flashAllocationRefreshOutcome(result, signature, after)
        if (outcome.remember) remember(allocationKey)
        if (outcome.notice) setChanged(true)
      }
      router.refresh()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ตัดสินจาก key (cart + ชุด promotion / ลายเซ็น allocation) เท่านั้น
  }, [endedKey, allocationKey])

  if (!ended && !changed) return null
  return (
    <>
      {ended && (
        <p role="status" className="text-sm leading-[1.4rem] text-foreground mb-4" data-testid="cart-flash-ended-notice">
          {FLASH_ENDED_NOTICE}
        </p>
      )}
      {changed && (
        <p role="status" className="text-sm leading-[1.4rem] text-foreground mb-4" data-testid="cart-flash-allocation-changed-notice">
          {FLASH_ALLOCATION_CHANGED_NOTICE}
        </p>
      )}
    </>
  )
}

export default FlashEndedRefresh
