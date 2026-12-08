"use client"

import { isManual, isStripeLike } from "@lib/constants"
import { applyPromotions, placeOrder } from "@lib/data/cart"
import { checkCartInventory } from "@lib/data/cart-inventory"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import { syncAffiliateBefore } from "@lib/util/checkout-affiliate"
import { unauthorizedLoginPath, withSessionExpiredNotice } from "@lib/util/login-notice"
import { PROMOTION_ENDED, REVIEW_REFUNDED_NOTICE, recalculatedConflict } from "@lib/util/checkout-error"
import { isCustomerCode } from "@lib/util/price-breakdown"
import {
  PROMPTPAY_FALLBACK_MAX_REQUESTS,
  PROMPTPAY_POLL_MS,
  isPromptPay,
  refundedWithoutSession,
} from "@lib/util/payment-session"
import {
  CheckoutNotice,
  PROCESSING_NOTICE,
  PlaceOrderOutcome,
  checkoutNotice,
} from "@lib/util/place-order-outcome"
import { stripeErrorMessage } from "@lib/util/stripe-error"
import { CartInventoryCheck, stockCheckAction } from "@lib/util/insufficient-inventory"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@/components/button"
import { useElements, useStripe } from "@stripe/react-stripe-js"
import { useParams, useRouter } from "next/navigation"
import React, { useEffect, useRef, useState } from "react"
import ErrorMessage from "../error-message"
import PromptPayPaymentButton from "../promptpay-payment"
import PromptPayOrderDelayed from "../promptpay-payment/order-delayed"
import RefundedGoToCart from "../refunded-go-to-cart"
import ReviewPaymentResetNotice from "./reset-notice"

/**
 * CORE-4i-b (กฎข้อ 72) / CORE-76 (กฎข้อ 134 a2): ผลของ placeOrder — สำเร็จ = redirect ของ Next (ไม่มีผล) → null,
 * action ที่ reject เอง (request ของ action ล้ม) → `failed`
 */
export const completeOrder = async (order: Promise<PlaceOrderOutcome | undefined>): Promise<PlaceOrderOutcome | null> =>
  (await order.catch((): PlaceOrderOutcome => ({ kind: "failed" }))) ?? null

type Shown = CheckoutNotice | { kind: "delayed" }

/**
 * CORE-76: ยืนยันคำสั่งซื้อแล้วแสดงผลจาก kind (ไม่เทียบข้อความ): `unauthorized` → หน้า login `/<cc>/account` พร้อม `return_to` ขั้น review
 * (CORE-103 กฎข้อ 165a; CORE-95 กฎข้อ 151: `paid` → `notice=payment_received` แทน); `processing` → อ่านซ้ำทุก PROMPTPAY_POLL_MS ด้วย placeOrder (cart ที่ complete แล้วได้ order
 * เดิม → หน้า confirmed) รวมไม่เกิน PROMPTPAY_FALLBACK_MAX_REQUESTS ครั้ง (กลไก PAY-6b/6c) แล้ว `paid` → ติดต่อร้าน, ไม่ได้ตัดเงิน → ข้อความ fallback
 * `paid` = ตัดเงินแล้วก่อน complete (บัตรหลัง PaymentIntent succeeded/requires_capture — FS-22);
 * `order(retry)` = เรียก placeOrder ของปุ่ม (retry = รอบอ่านซ้ำของ processing)
 */
export const usePlaceOrder = (paid: boolean, order: (retry: boolean) => Promise<PlaceOrderOutcome | undefined>) => {
  const router = useRouter()
  const { countryCode } = useParams()
  const [shown, setShown] = useState<Shown | null>(null)
  const attempts = useRef(0)

  const place = async () => {
    attempts.current++
    const outcome = await completeOrder(order(attempts.current > 1))
    if (!outcome) return
    if (outcome.kind === "unauthorized") {
      // PAY-29 (spec 06 กฎข้อ 31b): จ่ายแล้ว → payment_received ตัวเดียว (spec 01 กฎข้อ 164g); ไม่จ่าย + 401 (ล้าง JWT แล้ว) → ต่อ session_expired
      const login = unauthorizedLoginPath(countryCode as string, paid)
      router.push(!paid && outcome.expired ? withSessionExpiredNotice(login) : login)
      return
    }
    const next = checkoutNotice(outcome, paid)
    if (next.kind === "processing" && attempts.current >= PROMPTPAY_FALLBACK_MAX_REQUESTS) {
      setShown(paid ? { kind: "delayed" } : checkoutNotice({ kind: "failed" }, paid))
      return
    }
    setShown(next)
  }

  useEffect(() => {
    if (shown?.kind !== "processing") return
    const timer = setTimeout(() => place(), PROMPTPAY_POLL_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown])

  const start = () => {
    attempts.current = 0
    setShown(null)
    return place()
  }

  return { shown, setShown, start, busy: shown?.kind === "processing" || shown?.kind === "delayed" }
}

/** FS-22/CORE-76: notice คืนเงิน, กำลังดำเนินการ และติดต่อร้านเป็น state ของตัวเอง; ข้อความ error ใช้ ErrorMessage เดิม */
export const PlaceOrderNotice = ({ shown, errorTestId }: { shown: Shown | null; errorTestId: string }) => {
  if (shown?.kind === "refunded") {
    return (
      <p role="alert" className="pt-2 text-sm leading-[1.4rem] text-foreground" data-testid="checkout-refunded-notice">
        {shown.text}
      </p>
    )
  }
  if (shown?.kind === "processing") {
    return (
      <p aria-live="polite" className="pt-2 text-sm leading-[1.4rem] text-foreground" data-testid="checkout-processing-notice">
        {PROCESSING_NOTICE}
      </p>
    )
  }
  if (shown?.kind === "delayed") return <PromptPayOrderDelayed />
  return <ErrorMessage error={shown?.kind === "error" ? shown.text : null} data-testid={errorTestId} />
}

type PaymentButtonProps = {
  cart: HttpTypes.StoreCart
  /** CORE-35 (กฎข้อ 93): จาก checkout-form — deliveryStepDone กับรายการ option ที่กรองแล้ว */
  deliveryDone: boolean
  /** PAY-27 (spec 06 กฎข้อ 29a): provider ของ session ล่าสุดที่ `Review` เห็นระหว่างขั้น review เปิดต่อเนื่อง (จำที่ `Review` ที่เดียว) */
  lastProviderId?: string
  "data-testid": string
}

const PaymentButton: React.FC<PaymentButtonProps> = ({
  cart,
  deliveryDone,
  lastProviderId,
  "data-testid": dataTestId,
}) => {
  const notReady =
    !cart ||
    !cart.shipping_address ||
    !cart.billing_address ||
    !cart.email ||
    !deliveryDone

  const paymentSession = cart.payment_collection?.payment_sessions?.[0]
  const router = useRouter()
  // FS-28 (spec 03 กฎข้อ 33a): manual complete ได้ PROMOTION_ENDED → ข้อความอยู่ที่นี่ (รอดการเปลี่ยนแขนงเป็น notice ของ spec 06 กฎข้อ 29e
  // เมื่อ Medusa ลบ session เพราะยอดเปลี่ยน) แล้วให้ Medusa คำนวณ cart ใหม่ด้วยโค้ดของลูกค้า 1 ครั้งต่อ mount (PROMOTION_ENDED)
  // review #658: ข้อความตามผลจริงของการคำนวณใหม่ — ล้ม → ข้อความปรับราคาไม่สำเร็จ และให้คำนวณใหม่อีกเมื่อกดยืนยันครั้งถัดไป
  // FS-35 (กฎข้อ 40a): FLASH_* ทำแบบเดียวกัน (`recalculatedConflict`) แต่คำนวณใหม่ทุกครั้งที่เกิด (FS-40 กฎข้อ 45a); testid คงของเดิมแต่ละ code
  // (PROMOTION_ENDED → checkout-promotion-ended, FLASH_* → manual-payment-error-message ของ AC-22) — กดยืนยันใหม่ล้างข้อความ (ไม่ซ้อนกับ error ของปุ่ม)
  const [recalculatedNotice, setRecalculatedNotice] = useState<{ code: string; text: string } | null>(null)
  const recalculated = useRef(new Set<string>())
  const onRecalculate = async (code: string) => {
    const conflict = recalculatedConflict(code)!
    // FS-40 (กฎข้อ 45a, review #674): FLASH_* คำนวณใหม่ทุกครั้ง (race รอบสองลดสิทธิ์ได้อีก); PROMOTION_ENDED ครั้งเดียวต่อ mount
    if (code === PROMOTION_ENDED && recalculated.current.has(code)) return setRecalculatedNotice({ code, text: conflict.text })
    const codes = (cart.promotions ?? []).flatMap((p) => (p.code && isCustomerCode(p.code, cart.promotions) ? [p.code] : []))
    const result = await settleAction(applyPromotions(codes))
    if ("error" in result) {
      return setRecalculatedNotice({ code, text: actionErrorMessage(result.error, conflict.failedText) })
    }
    recalculated.current.add(code)
    setRecalculatedNotice({ code, text: conflict.text })
    router.refresh()
  }

  // PAY-19 (spec 06 กฎข้อ 21 — Q-P13 = ก): Medusa คืนเงินแล้วไม่มี session เหลือ (reload/Back/หลัง router.refresh ของ PAY-11/15)
  // → ข้อความคืนเงิน + ลิงก์ตะกร้าแทนปุ่ม disabled; ขั้น payment ยังเลือกวิธีชำระใหม่ได้ (PAY-9 สร้าง collection ใหม่)
  if (refundedWithoutSession(cart)) {
    return (
      <RefundedGoToCart text={REVIEW_REFUNDED_NOTICE} noticeTestId="review-refunded-notice" linkTestId="review-refunded-go-to-cart" />
    )
  }

  return (
    <>
      {/* SFUI-21d (spec 09 กฎ 74 a): error ของขั้น review = Alert ผ่าน ErrorMessage ระยะห่างภายนอกที่ wrapper */}
      {recalculatedNotice && (
        <div className="mb-4">
          <ErrorMessage
            error={recalculatedNotice.text}
            data-testid={recalculatedNotice.code === PROMOTION_ENDED ? "checkout-promotion-ended" : "manual-payment-error-message"}
          />
        </div>
      )}
      {paymentBranch()}
    </>
  )

  function paymentBranch() {
    switch (true) {
      // review #656: บัตร `requires_more` (PI ค้าง 3DS) ไม่มี Elements (PaymentWrapper) — useStripe นอก <Elements> throw; Review พาไป step=payment
      case isStripeLike(paymentSession?.provider_id) && paymentSession?.status !== "requires_more":
        return (
          <StripePaymentButton
            notReady={notReady}
            cart={cart}
            onRecalculate={onRecalculate}
            onAttempt={() => setRecalculatedNotice(null)}
            data-testid={dataTestId}
          />
        )
      // PAY-27 (กฎข้อ 29a): session พร้อมเพย์ถูกลบเพราะยอดเปลี่ยน → render PromptPayCheckout ตัวเดิมต่อ ให้มันสร้าง QR ใหม่เอง (ข้อ b–d)
      case isPromptPay(paymentSession?.provider_id ?? lastProviderId):
        return (
          <PromptPayPaymentButton
            notReady={notReady}
            cart={cart}
            onRecalculate={onRecalculate}
            data-testid={dataTestId}
          />
        )
      case isManual(paymentSession?.provider_id):
        return (
          <ManualTestPaymentButton
            cart={cart}
            notReady={notReady}
            onRecalculate={onRecalculate}
            onAttempt={() => setRecalculatedNotice(null)}
            data-testid={dataTestId}
          />
        )
      // PAY-27 (กฎข้อ 29e): session หายระหว่างขั้น review (Medusa ลบเพราะยอดเปลี่ยน) → notice + ลิงก์เลือกวิธีใหม่; ยังไม่พร้อม → ปุ่ม disabled เดิม
      case !notReady && !!lastProviderId && !paymentSession:
        return <ReviewPaymentResetNotice />
      default:
        return <Button disabled>กรุณาเลือกวิธีชำระเงิน</Button>
    }
  }
}

/** PAY-38 (กฎข้อ 38d0/d): PI ของ session บัตรที่จ่ายแล้ว (ชุดเดียวกับที่ `confirmPayment` ถือว่าจ่ายแล้ว); อ่านไม่ได้ → false (ไปตรวจต่อ) */
const CARD_PAID = ["succeeded", "requires_capture"]

const StripePaymentButton = ({
  cart,
  notReady,
  onRecalculate,
  onAttempt,
  "data-testid": dataTestId,
}: {
  cart: HttpTypes.StoreCart
  notReady: boolean
  /** PAY-38 (กฎข้อ 38c2): ผลตรวจ FLASH_* / PROMOTION_ENDED → ทางคำนวณราคาใหม่เดิมของ `PaymentButton` */
  onRecalculate: (code: string) => Promise<void>
  /** เริ่มกดจ่ายใหม่ → ล้างข้อความของ `onRecalculate` ครั้งก่อน */
  onAttempt: () => void
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()
  // EV-7d (กฎข้อ 28c): หน้า confirmed ใช้ country ของ URL ปัจจุบัน
  const { countryCode } = useParams()
  const clientSecret = cart.payment_collection?.payment_sessions?.[0]?.data?.client_secret as string | undefined
  const placeAfterPayment = () => placeOrder(cart.id, undefined, countryCode as string)
  // placeOrder ถูกเรียกหลัง PaymentIntent succeeded/requires_capture เท่านั้น → เงินถูกตัดแล้ว (FS-22)
  const { shown, setShown, start, busy } = usePlaceOrder(true, placeAfterPayment)

  const onPaymentCompleted = async () => {
    await start()
    setSubmitting(false)
  }

  const stripe = useStripe()
  const elements = useElements()

  const disabled = !stripe || !elements ? true : false

  const handlePayment = async () => {
    if (!stripe || !elements || !cart) {
      return
    }

    setSubmitting(true)
    onAttempt()

    // PAY-38 (กฎข้อ 38d0): อ่าน PI ก่อนเสมอ — จ่ายแล้วแต่ webhook/placeOrder ยังไม่จบ → ทางจ่ายแล้วเดิม ไม่ตรวจ (กันเงินค้างไม่มี order)
    const intent = clientSecret
      ? await Promise.resolve()
          .then(() => stripe.retrievePaymentIntent(clientSecret))
          .catch(() => null)
      : null
    if (CARD_PAID.includes(intent?.paymentIntent?.status ?? "")) {
      onPaymentCompleted()
      return
    }

    // PAY-38 (กฎข้อ 38d): ตรวจสต็อก/สิทธิ์ flash ก่อนตัดเงิน — ไม่ใช่ available = ไม่เรียก Stripe
    // server action reject เอง (network) = ตรวจไม่ได้
    const action = stockCheckAction(await checkCartInventory(cart.id).catch((): CartInventoryCheck => ({ kind: "failed" })))
    if (action.kind === "login") {
      router.push(withSessionExpiredNotice(unauthorizedLoginPath(countryCode as string, false)))
      return
    }
    if (action.kind !== "proceed") {
      if (action.kind === "recalculate") await onRecalculate(action.code)
      else setShown({ kind: "error", text: action.text })
      setSubmitting(false)
      return
    }

    // AF-3b (กฎ 23): sync cookie `aff` ก่อนยืนยันการชำระ — webhook อาจ complete cart ก่อน placeOrder
    await syncAffiliateBefore(cart, () =>
      stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/api/payment-return?cart_id=${cart.id}&country_code=${countryCode}`,
          payment_method_data: {
            billing_details: {
              name:
                cart.billing_address?.first_name +
                " " +
                cart.billing_address?.last_name,
              address: {
                city: cart.billing_address?.city ?? undefined,
                country: cart.billing_address?.country_code ?? undefined,
                line1: cart.billing_address?.address_1 ?? undefined,
                line2: cart.billing_address?.address_2 ?? undefined,
                postal_code: cart.billing_address?.postal_code ?? undefined,
                state: cart.billing_address?.province ?? undefined,
              },
              email: cart.email,
              phone: cart.billing_address?.phone ?? undefined,
            },
          },
        },
        // Only leave the site when the selected method actually requires it, so
        // card payments still complete inline.
        redirect: "if_required",
      })
    ).then(({ error, paymentIntent }) => {
      if (error) {
        const pi = error.payment_intent

        if (
          (pi && pi.status === "requires_capture") ||
          (pi && pi.status === "succeeded")
        ) {
          onPaymentCompleted()
          return
        }

        // PAY-17 (spec 06 กฎข้อ 19a): ไม่แสดง error.message ของ Stripe — ข้อความไทยตาม type/code
        setShown({ kind: "error", text: stripeErrorMessage(error) })
        setSubmitting(false)
        return
      }

      if (
        paymentIntent.status === "requires_capture" ||
        paymentIntent.status === "succeeded"
      ) {
        onPaymentCompleted()
        return
      }

      setSubmitting(false)
    })
  }

  return (
    <>
      <Button
        disabled={disabled || notReady || busy}
        onClick={handlePayment}
        isLoading={submitting || shown?.kind === "processing"}
        data-testid={dataTestId}
      >
        ยืนยันคำสั่งซื้อ
      </Button>
      <PlaceOrderNotice shown={shown} errorTestId="stripe-payment-error-message" />
    </>
  )
}

const ManualTestPaymentButton = ({
  cart,
  notReady,
  onRecalculate,
  onAttempt,
}: {
  cart: HttpTypes.StoreCart
  notReady: boolean
  /** FS-28/FS-35 (spec 03 กฎข้อ 33a, 40a): ผล PROMOTION_ENDED/FLASH_* ให้ `PaymentButton` แสดงและคำนวณ cart ใหม่ (ไม่แสดงซ้ำใน error ของปุ่มนี้) */
  onRecalculate: (code: string) => Promise<void>
  /** เริ่มกดยืนยันใหม่ → ล้างข้อความของ `onRecalculate` ครั้งก่อน */
  onAttempt: () => void
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  // EV-7c (กฎข้อ 24c): หน้า confirmed ใช้ country ของ URL ปัจจุบัน
  const { countryCode } = useParams()
  // AF-3b (กฎ 23): ส่ง metadata ของ cart ที่อ่านไว้ → placeOrder sync cookie `aff` ก่อน complete;
  // รอบอ่านซ้ำของ processing ไม่ sync อีก (sync แล้วตอนกดครั้งแรก — cart อาจ complete แล้ว)
  const placeManual = (retry: boolean) => placeOrder(cart.id, retry ? undefined : (cart.metadata ?? null), countryCode as string)
  // FS-28/FS-35 (กฎข้อ 33a, 40a): PROMOTION_ENDED/FLASH_* → ให้ PaymentButton แสดงข้อความและคำนวณ cart ใหม่ — ปุ่มนี้ไม่มีผลให้แสดง
  const placeWatched = (retry: boolean) =>
    placeManual(retry).then(async (outcome) => {
      if (outcome?.kind !== "refunded" || !recalculatedConflict(outcome.code)) return outcome
      // review #658: รอคำนวณ cart ใหม่ก่อนปลดปุ่ม (submitting) — กันกดซ้ำระหว่าง applyPromotions
      await onRecalculate(outcome.code)
      return undefined
    })
  // manual payment ไม่มีการตัดเงิน → refunded แสดงข้อความของ code / สต็อกไม่พอ (CORE-76 กฎข้อ 134a)
  const { shown, start, busy } = usePlaceOrder(false, placeWatched)

  const onPaymentCompleted = async () => {
    await start()
    setSubmitting(false)
  }

  const handlePayment = () => {
    setSubmitting(true)
    onAttempt()

    onPaymentCompleted()
  }

  return (
    <>
      <Button
        disabled={notReady || busy}
        isLoading={submitting || shown?.kind === "processing"}
        onClick={handlePayment}
        data-testid="submit-order-button"
      >
        ยืนยันคำสั่งซื้อ
      </Button>
      <PlaceOrderNotice shown={shown} errorTestId="manual-payment-error-message" />
    </>
  )
}

export default PaymentButton
