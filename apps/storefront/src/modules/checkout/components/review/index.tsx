"use client"

import { STORE_NAME } from "@lib/store-content"
import { reviewNeedsPaymentStep } from "@lib/util/digital-checkout"
import { cn } from "@/lib/utils"

import PaymentButton from "../payment-button"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import { useEffect, useState } from "react"

const Review = ({
  cart,
  deliveryDone,
}: {
  cart: HttpTypes.StoreCart
  /** CORE-35 (กฎข้อ 93): จาก checkout-form — deliveryStepDone กับรายการ option ที่กรองแล้ว */
  deliveryDone: boolean
}) => {
  const searchParams = useSearchParams()

  const isOpen = searchParams.get("step") === "review"
  const router = useRouter()
  const pathname = usePathname()

  // PAY-27 (spec 06 กฎข้อ 29a): จำ provider ของ session ล่าสุดที่เห็นระหว่างขั้น review เปิดต่อเนื่อง (ล้างเมื่อออกจาก review) —
  // เก็บค่าจาก render ก่อนแบบที่ React แนะนำ ไม่มี state ถาวร/cookie
  const providerId = cart.payment_collection?.payment_sessions?.[0]?.provider_id
  const [lastProviderId, setLastProviderId] = useState(isOpen ? providerId : undefined)
  const nextProviderId = isOpen ? (providerId ?? lastProviderId) : undefined
  if (nextProviderId !== lastProviderId) setLastProviderId(nextProviderId)

  // PAY-27 (กฎข้อ 29i, spec 01 กฎข้อ 127): review ที่ไม่มี session ที่ใช้ได้ → step=payment ฝั่ง client (ขั้นก่อนหน้าไม่ครบ server redirect เอง)
  // ยกเว้น session หายหลังเคยเห็นระหว่าง review เปิด (notice ของกฎข้อ 29e) — อยู่ระดับบนสุด ไม่อยู่ใต้ previousStepsCompleted (AC-168 ไม่มี collection)
  const needsPaymentStep = isOpen && reviewNeedsPaymentStep(cart, !!nextProviderId)
  useEffect(() => {
    if (needsPaymentStep) router.replace(`${pathname}?step=payment`, { scroll: false })
  }, [needsPaymentStep, pathname, router])

  const paidByGiftcard = !!(
    (cart as unknown as Record<string, unknown>)?.gift_cards && ((cart as unknown as Record<string, unknown>)?.gift_cards as unknown[])?.length > 0 && cart?.total === 0
  )

  const previousStepsCompleted =
    cart.shipping_address &&
    deliveryDone &&
    (cart.payment_collection || paidByGiftcard)

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <h2
          className={cn(
            "text-2xl font-semibold flex flex-row gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none": !isOpen,
            }
          )}
          data-testid="review-heading"
        >
          ตรวจสอบคำสั่งซื้อ
        </h2>
      </div>
      {isOpen && previousStepsCompleted && (
        <>
          <div className="flex items-start gap-x-1 w-full mb-6">
            <div className="w-full">
              <p
                className="text-sm leading-[1.4rem] font-medium text-foreground mb-1"
                data-testid="review-terms"
              >
                เมื่อกดปุ่มยืนยันคำสั่งซื้อ คุณยืนยันว่าได้อ่าน เข้าใจ และยอมรับข้อกำหนดการใช้งาน
                เงื่อนไขการขาย และนโยบายการคืนสินค้า รวมถึงรับทราบนโยบายความเป็นส่วนตัวของ{" "}
                {STORE_NAME} แล้ว
              </p>
            </div>
          </div>
          {/* FS-34 (spec 03 กฎข้อ 39d): ไม่มีคำเตือน/ด่านเกินสิทธิ์ flash — ส่วนเกินคิดราคาปกติโดย backend */}
          <PaymentButton
            cart={cart}
            deliveryDone={deliveryDone}
            lastProviderId={nextProviderId}
            data-testid="submit-order-button"
          />
        </>
      )}
    </div>
  )
}

export default Review
