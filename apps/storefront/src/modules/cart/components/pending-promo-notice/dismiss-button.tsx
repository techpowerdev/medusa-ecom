"use client"

import { Button } from "@/components/button"
import { dismissPendingPromotion } from "@lib/data/pending-promo"
import React from "react"

/**
 * CORE-N34 (spec 01 กฎข้อ 216b): "ไม่ใช้โค้ดนี้" → server action ลบ cookie (ไม่มี request ไป backend)
 * การลบ cookie ใน server action ทำให้ Next render หน้าใหม่ (notice ของ server component หายเอง); `onDismissed` = notice ฝั่ง client ถอดตัวเอง
 */
export function PendingPromoDismiss({ onDismissed, disabled }: { onDismissed?: () => void; disabled?: boolean }) {
  const [pending, setPending] = React.useState(false)
  const busyRef = React.useRef(false)

  const dismiss = async () => {
    if (busyRef.current) return
    busyRef.current = true
    setPending(true)
    try {
      await dismissPendingPromotion()
      onDismissed?.()
    } catch {
      // ลบไม่สำเร็จ (เครือข่าย) — คง notice ให้กดใหม่ได้
    } finally {
      busyRef.current = false
      setPending(false)
    }
  }

  return (
    <Button
      variant="outline"
      disabled={disabled}
      isLoading={pending}
      onClick={dismiss}
      data-testid="pending-promo-dismiss"
    >
      ไม่ใช้โค้ดนี้
    </Button>
  )
}
