"use client"

import { Button } from "@/components/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import { applyPendingPromotion, type PendingPromoResult } from "@lib/data/pending-promo"
import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "@lib/forms/discount"
import { settleAction } from "@lib/util/action-result"
import { PROMO_CONFLICT_GROUP_BUY } from "@lib/util/public-promotion"
import AccountLink from "@modules/common/components/account-link"
import React from "react"
import { PendingPromoDismiss } from "./dismiss-button"
import { pendingPromoAppliedText, pendingPromoSignInText } from "./messages"

type Props = {
  code: string
  /** กฎข้อ 219c: conflict แฟลช → ปุ่ม "ใช้โค้ด" เปิด `discount-dialog` ที่หน้ายืนยัน (ส่งปุ่มให้ผู้เรียกคืน focus ตอนยกเลิก) */
  onFlashApply: (code: string, button: HTMLButtonElement | null) => void
  onDismissed: () => void
  /** action โค้ดของ `DiscountCode` ค้างอยู่ (busyRef เดียวกัน — กฎข้อ 98a) */
  busy?: boolean
}

/**
 * CORE-N34 (spec 01 กฎข้อ 216c, 219b–d): notice โค้ดที่รอใช้ในสรุป (มี JWT + ตะกร้ามีสินค้า) — เรียก `applyPendingPromotion` ครั้งเดียวต่อ mount
 * (ref กัน StrictMode/re-render); ผลแสดงใน notice เดิม (ไม่เปิด dialog เอง); ใส่สำเร็จ/ลบ cookie → Next render หน้าใหม่จากผลของ server action เอง
 * (`revalidateTag` ใน `applyPromotions` และการตั้ง cookie — เท่ากับ `router.refresh()`) ผลยังอยู่เพราะ `DiscountCode` คง `noticeCode` ไว้
 */
export function PendingPromoApplier({ code, onFlashApply, onDismissed, busy }: Props) {
  const [result, setResult] = React.useState<PendingPromoResult | null>(null)
  const started = React.useRef(false)
  const applyRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    if (started.current) return
    started.current = true
    settleAction(applyPendingPromotion()).then((r) => {
      const next: PendingPromoResult =
        "error" in r ? { state: "failed", code, message: PROMOTION_FAILED } : r
      setResult(next)
    })
  }, [code])

  if (result?.state === "none") {
    return null
  }

  const dismiss = <PendingPromoDismiss onDismissed={onDismissed} disabled={busy} />
  let body: React.ReactNode
  if (!result) {
    body = <p>กำลังใช้โค้ด {code}</p>
  } else if (result.state === "applied" || result.state === "not_applicable" || result.state === "failed") {
    const message =
      result.state === "applied"
        ? pendingPromoAppliedText(code)
        : result.state === "not_applicable"
          ? PROMOTION_NOT_APPLICABLE
          : result.message
    // spec 09 กฎ 74c: ข้อความผลเป็นข้อความธรรมดาใน notice (ไม่ใช่ error ของฟอร์ม — ไม่ใส่ text-destructive คู่ testid)
    body = <p data-testid="pending-promo-result">{message}</p>
  } else if (result.state === "unauthorized") {
    body = (
      <>
        <p>{pendingPromoSignInText(code)}</p>
        <div className="flex flex-wrap gap-2 mt-1">
          <AccountLink className={buttonVariants()} data-testid="pending-promo-sign-in">
            เข้าสู่ระบบ
          </AccountLink>
          {dismiss}
        </div>
      </>
    )
  } else if (result.reason === "flash") {
    body = (
      <>
        <p>ตะกร้ามีสินค้าราคาแฟลชเซล — กดใช้โค้ด {code} เพื่อยืนยัน</p>
        <div className="flex flex-wrap gap-2 mt-1">
          <Button
            ref={applyRef}
            disabled={busy}
            onClick={() => onFlashApply(code, applyRef.current)}
            data-testid="pending-promo-apply"
          >
            ใช้โค้ด
          </Button>
          {dismiss}
        </div>
      </>
    )
  } else {
    body = (
      <>
        <p>
          โค้ด {code}: {PROMO_CONFLICT_GROUP_BUY}
        </p>
        <div className="flex flex-wrap gap-2 mt-1">{dismiss}</div>
      </>
    )
  }

  return (
    <Alert className="mb-4" data-testid="pending-promo-notice">
      <AlertDescription className="text-foreground">{body}</AlertDescription>
    </Alert>
  )
}
