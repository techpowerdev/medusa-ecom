"use client"

import { dismissPendingPromotion } from "@lib/data/pending-promo"
import React from "react"

/** CORE-N34 (spec 01 กฎข้อ 216c): cookie ไม่ผ่าน `PROMO_LINK_CODE` (ถูกแก้เอง) → ไม่แสดง notice และลบ cookie ครั้งเดียวหลังโหลด (render ตั้ง cookie ไม่ได้) */
export function PendingPromoDiscard() {
  const done = React.useRef(false)
  React.useEffect(() => {
    if (done.current) return
    done.current = true
    dismissPendingPromotion().catch(() => undefined)
  }, [])
  return null
}
