"use client"
import { Button } from "@/components/button"
import { RadioGroup } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import { isStripeLike, paymentInfoMap } from "@lib/constants"
import { initiatePaymentSession, placeOrder } from "@lib/data/cart"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import {
  PAYMENT_ALREADY_COMPLETED,
  type SessionResetNotice,
  isPromptPay,
  sessionResetShown,
  sessionUnpaidUsable,
} from "@lib/util/payment-session"
import ErrorMessage from "@modules/checkout/components/error-message"
import {
  PlaceOrderNotice,
  usePlaceOrder,
} from "@modules/checkout/components/payment-button"
import PaymentContainer, {
  StripePaymentContainer,
} from "@modules/checkout/components/payment-container"
import { PaymentChoiceContext } from "@modules/checkout/components/payment-wrapper/payment-choice"
import AccountLink from "@modules/common/components/account-link"
import Divider from "@modules/common/components/divider"
import { HttpTypes } from "@medusajs/types"
import { CircleCheck, CreditCard } from "lucide-react"
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation"
import { useCallback, useContext, useEffect, useRef, useState } from "react"

const SESSION_FAILED = "ตั้งค่าการชำระเงินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
const SESSION_RESET = "กรุณาเลือกวิธีชำระเงินอีกครั้ง"
// CORE-96 (กฎข้อ 152a–b): กล่อง "วิธีชำระเงิน" ของสรุปและทางบัตรของขวัญ — < 640px เต็มความกว้าง, ≥ 640px กว้างตามข้อความ
const SUMMARY_METHOD_COLUMN = "flex flex-col w-full sm:w-auto"

/** CORE-N4 (กฎข้อ 185): error ของขั้นนี้ — `signIn` = ผลเป็น `unauthorized` → ลิงก์ "เข้าสู่ระบบ" ใต้ข้อความ */
type SessionError = { message: string; signIn: boolean }

/**
 * CORE-4i-b (กฎข้อ 72): สร้าง session แล้วคืนข้อความไทยเมื่อล้ม (`unauthorized` → SIGN_IN_AGAIN_MESSAGE), สำเร็จ → null
 * CORE-N4 (กฎข้อ 185c): ธง `signIn` ตัดสินจาก code ไม่เทียบข้อความ
 */
export const paymentSessionError = async (
  cart: HttpTypes.StoreCart,
  providerId: string
): Promise<SessionError | null> => {
  const result = await settleAction(
    initiatePaymentSession(cart, { provider_id: providerId })
  )
  return "error" in result
    ? {
        message: actionErrorMessage(result.error, SESSION_FAILED),
        signIn: result.error === "unauthorized",
      }
    : null
}

const Payment = ({
  cart,
  availablePaymentMethods,
  deliveryDone,
}: {
  cart: HttpTypes.StoreCart
  availablePaymentMethods: { id: string }[]
  /** CORE-35 (กฎข้อ 93): จาก checkout-form — deliveryStepDone กับรายการ option ที่กรองแล้ว */
  deliveryDone: boolean
}) => {
  // qa #652 U-2: `requires_more` ของพร้อมเพย์ = PI ที่ QR แสดงอยู่หลัง guard ของ PAY-28 (spec 06 กฎข้อ 30f) — ยังใช้ได้ (แบบ paymentStepDone)
  const activeSession =
    cart.payment_collection?.payment_sessions?.find(sessionUnpaidUsable)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setErrorState] = useState<SessionError | null>(null)
  // ข้อความ error จากทางอื่น (ช่องบัตร, ส่งขั้นนี้) ไม่มีลิงก์ login
  const setError = useCallback(
    (message: string | null) =>
      setErrorState(message ? { message, signIn: false } : null),
    []
  )
  const [paymentComplete, setPaymentComplete] = useState(false)
  // CORE-112 (กฎข้อ 173b): session บัตรใหม่ (secret ใหม่) ทำให้ Elements mount ขั้นนี้ใหม่ — ถ้าเริ่มจาก activeSession อย่างเดียว
  // ตัวเลือกที่ลูกค้าเปลี่ยนหลังเลิกรอ refresh จะเด้งกลับวิธีเดิม จึงเริ่มจากวิธีที่ลูกค้าเลือกล่าสุดเมื่อมี session (ไม่มี session = เดิม)
  const choice = useContext(PaymentChoiceContext)
  // CORE-114 (กฎข้อ 175a): Continue ที่รอ session จาก `Payment` ตัวก่อน remount (wrapper สลับ StripeWrapper ↔ `<div>`) — ทำต่อจากเดิม
  const [resumed] = useState(() => choice?.getContinue() ?? null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(() =>
    activeSession
      ? choice?.get() ?? activeSession.provider_id
      : resumed?.method ?? ""
  )
  // CORE-19b (AC-64): server action สร้าง session คืนผลก่อน router นำ cart ใหม่มาใส่ props — ช่วงนั้นปุ่ม
  // Continue จะเห็น cart เก่า (ยังไม่มี session) แล้วสร้างซ้ำ (PI แรกถูก cancel) และค้างที่ขั้น payment
  // จึงล็อกปุ่มต่อจนกว่า cart ใน props มี session ของ provider ที่เพิ่งสร้าง
  const [awaitingSessionFor, setAwaitingSessionFor] = useState<string | null>(
    resumed?.method ?? null
  )
  // เวลาที่เริ่มรอ (กฎข้อ 71) — remount ไม่เริ่มนับใหม่ (กฎข้อ 175a); null = เริ่มนับเมื่อ timer เริ่ม
  const awaitingSince = useRef<number | null>(resumed?.since ?? null)
  const sessionNotInCartYet =
    awaitingSessionFor !== null &&
    activeSession?.provider_id !== awaitingSessionFor
  // CORE-19e (กฎข้อ 71): RSC refresh อาจไม่มาถึง → ปุ่มต้องไม่ล็อกค้างถาวร
  const [sessionPendingError, setSessionPendingError] = useState(false)
  // CORE-19f (กฎข้อ 75 b): Continue ที่ต้องสร้าง session → ไปขั้น review หลัง cart ใน props มี session นั้นแล้ว
  const continueWhenSessionArrives = useRef(resumed !== null)

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "payment"
  // PAY-27a (spec 06 กฎข้อ 29e): ออกจากขั้น payment แล้วเลิกรอ session (CORE-19b) — session ที่ Medusa ลบระหว่าง review ไม่ล็อกปุ่มเมื่อกลับมา
  if (!isOpen && awaitingSessionFor !== null) setAwaitingSessionFor(null)

  // PAY-14 (spec 06 กฎข้อ 16): session ที่เลือกอยู่ชี้ PI ที่จบแล้ว (เช่น session ชั่วคราวระหว่าง compensation) → สร้าง session ใหม่
  // อัตโนมัติ 1 ครั้ง ให้ backend ตัดสินตามลำดับ middleware ของ ADR-025 (คืนครบ → reset แล้ว retry ใน initiatePaymentSession;
  // จ่ายแล้วยังไม่คืน → PAYMENT_ALREADY_COMPLETED → complete cart แบบรอ order ของ ADR-015 ไม่สร้าง PI ใหม่)
  // PAY-16 (กฎข้อ 18 a): notice ผูกกับวิธีและ client secret ตอนขึ้น — เปลี่ยนวิธีหรือ session ใหม่มาแล้วจึงหายเอง
  const [sessionReset, setSessionReset] = useState<SessionResetNotice | null>(
    null
  )
  const autoRenewed = useRef(false)
  const renewing = useRef(false)
  // CORE-112 (กฎข้อ 173a): radio disabled ตั้งแต่ renew เริ่มจนได้ผล (ref ด้านบนกันเรียกซ้อน — ไม่ render)
  const [renewInFlight, setRenewInFlight] = useState(false)
  // session ที่จบแล้วตอนสร้างใหม่สำเร็จ — cart ใน props ยังชี้ secret นี้ = RSC refresh ยังไม่มา (ไม่ค้าง skeleton ถาวร)
  const [renewedFrom, setRenewedFrom] = useState<SessionResetNotice | null>(
    null
  )
  const activeSecret =
    (activeSession?.data?.client_secret as string | undefined) ?? null
  // cart ที่ refresh มาไม่มี session pending (null) ก็ยังไม่ใช่ session ใหม่ — นับว่ายังรอ (review #541)
  const renewNotInCartYet =
    renewedFrom !== null &&
    (activeSecret === null || activeSecret === renewedFrom.secret)
  const resetShown = sessionResetShown(
    sessionReset,
    selectedPaymentMethod,
    activeSecret
  )
  // PAY-16 (กฎข้อ 18 d): ระหว่างรอ order ของ PAYMENT_ALREADY_COMPLETED (ADR-015) ห้ามเปลี่ยนวิธีชำระ — รวม `delayed` (paidOrder.busy)
  // โดยตั้งใจ: ชำระแล้วแต่ยังไม่มี order → เปลี่ยนวิธีก็ได้ PAYMENT_ALREADY_COMPLETED อีก ลูกค้าต้องติดต่อร้านตาม notice
  const [awaitingPaidOrder, setAwaitingPaidOrder] = useState(false)
  const { countryCode } = useParams()
  const placePaid = () => placeOrder(cart.id, undefined, countryCode as string)
  const paidOrder = usePlaceOrder(true, placePaid)

  const renewSession = async (method: string) => {
    if (renewing.current) return
    renewing.current = true
    setRenewInFlight(true)
    const stale = { method, secret: activeSecret }
    setSessionReset(null)
    setError(null)
    setIsLoading(true)
    const result = await settleAction(
      initiatePaymentSession(cart, { provider_id: method })
    )
    setIsLoading(false)
    renewing.current = false
    setRenewInFlight(false)
    if ("ok" in result) {
      setRenewedFrom(stale)
      router.refresh()
    } else if (result.error === PAYMENT_ALREADY_COMPLETED) {
      setAwaitingPaidOrder(true)
      await paidOrder.start()
      setAwaitingPaidOrder(false)
    } else if (result.error === "unauthorized") {
      setErrorState({
        message: actionErrorMessage(result.error, SESSION_FAILED),
        signIn: true,
      })
    } else {
      setSessionReset(stale)
    }
  }

  // แบบกฎข้อ 71 (CORE-19e): 5 วินาที refresh อีกครั้ง, 10 วินาทีให้ลูกค้าลองใหม่ด้วย notice เดิม (PAY-16 c: ซ่อน skeleton ด้วย)
  useEffect(() => {
    if (!renewNotInCartYet) return
    const refreshTimer = setTimeout(() => router.refresh(), 5_000)
    const giveUpTimer = setTimeout(() => {
      setRenewedFrom(null)
      setSessionReset(renewedFrom)
    }, 10_000)
    return () => {
      clearTimeout(refreshTimer)
      clearTimeout(giveUpTimer)
    }
  }, [renewNotInCartYet, renewedFrom, router])

  const onStaleSession = () => {
    // PAY-16 (กฎข้อ 18 b): ช่องบัตร mount ใหม่ระหว่าง renew แล้วเจอ PI เดิม — ให้ผลของ renew ที่กำลังรอตัดสิน
    if (renewing.current) return
    if (autoRenewed.current) {
      setSessionReset({ method: selectedPaymentMethod, secret: activeSecret })
      return
    }
    autoRenewed.current = true
    renewSession(selectedPaymentMethod)
  }

  const setPaymentMethod = async (method: string) => {
    setError(null)
    setSessionReset(null)
    // CORE-96 (กฎข้อ 152c — spec 06 กฎข้อ 18): เลิกรอ refresh ของ session ที่สร้างใหม่ (ไม่ refresh ซ้ำ/ไม่ขึ้น notice ของวิธีเดิม)
    setRenewedFrom(null)
    setSelectedPaymentMethod(method)
    choice?.set(method)
    setAwaitingSessionFor(null)
    setSessionPendingError(false)
    continueWhenSessionArrives.current = false
    choice?.setContinue(null)
    // PAY-2: PromptPay สร้าง session ทันทีที่เลือกเหมือนบัตร (QR พร้อมในขั้น review)
    if (isStripeLike(method) || isPromptPay(method)) {
      // ล็อกปุ่ม Continue จนสร้าง session เสร็จ — ไม่งั้น handleSubmit สร้างซ้ำ แล้ว PaymentIntent
      // ตัวแรก (ที่หน้าอาจถืออยู่) ถูก cancel → Stripe ตอบ "A processing error occurred"
      setIsLoading(true)
      const failure = await paymentSessionError(cart, method)
      if (failure) {
        setErrorState(failure)
      } else {
        awaitingSince.current = Date.now()
        setAwaitingSessionFor(method)
      }
      setIsLoading(false)
    }
  }

  const paidByGiftcard = !!(
    (cart as unknown as Record<string, unknown>)?.gift_cards &&
    ((cart as unknown as Record<string, unknown>)?.gift_cards as unknown[])
      ?.length > 0 &&
    cart?.total === 0
  )

  const paymentReady = (activeSession && deliveryDone) || paidByGiftcard

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)

      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    router.push(pathname + "?" + createQueryString("step", "payment"), {
      scroll: false,
    })
  }

  const handleSubmit = async () => {
    setIsLoading(true)
    setSessionPendingError(false)
    try {
      const shouldInputPaymentDetails =
        isStripeLike(selectedPaymentMethod) && !activeSession

      const checkActiveSession =
        activeSession?.provider_id === selectedPaymentMethod

      if (!checkActiveSession) {
        // CORE-114 (กฎข้อ 175a): เก็บใน holder ก่อนเรียก action — RSC ที่มากับผลของ action อาจ mount `Payment` ใหม่
        // (session เปลี่ยนชนิด → wrapper สลับ) ก่อนบรรทัดหลัง await ทำงาน; ตัวที่ mount ใหม่อ่านค่านี้ไปขั้น review ต่อ
        const pending = { method: selectedPaymentMethod, since: Date.now() }
        choice?.setContinue(pending)
        const failure = await paymentSessionError(cart, selectedPaymentMethod)
        if (failure) {
          if (choice?.getContinue() === pending) choice.setContinue(null)
          return setErrorState(failure)
        }
        // CORE-19f (กฎข้อ 75 b): cart ใน props ยังไม่มี session นี้ → ไปขั้น review ตอนนี้ส่วนการชำระเงินจะว่าง
        // จึงล็อกรอ session อีกรอบ (refresh/timeout ของกฎข้อ 71) แล้วไปขั้น review เมื่อ cart มี session
        pending.since = Date.now()
        awaitingSince.current = pending.since
        continueWhenSessionArrives.current = true
        return setAwaitingSessionFor(selectedPaymentMethod)
      }

      if (!shouldInputPaymentDetails) {
        return router.push(
          pathname + "?" + createQueryString("step", "review"),
          {
            scroll: false,
          }
        )
      }
    } finally {
      setIsLoading(false)
    }
  }

  // CORE-N6 (กฎข้อ 187b): setter ของ state (คงที่) — ผลเท่า setError(null) ไม่ต้องใส่ใน deps
  useEffect(() => {
    setErrorState(null)
  }, [isOpen])

  // CORE-19e (กฎข้อ 71): ล็อกเกิน 5 วินาที → refresh 1 ครั้ง; 10 วินาที → ปลดล็อก + error
  // cart ได้ session เมื่อใด sessionNotInCartYet เป็น false แล้ว cleanup ยกเลิก timer ทั้งคู่
  // CORE-114 (กฎข้อ 175a): นับจาก `awaitingSince` — `Payment` ที่ mount ใหม่ระหว่างรอไม่เริ่มนับใหม่ (เลย 5 วินาทีแล้วไม่ refresh ซ้ำ)
  useEffect(() => {
    if (!sessionNotInCartYet) {
      awaitingSince.current = null
      return
    }
    const elapsed = Date.now() - (awaitingSince.current ??= Date.now())
    const refreshTimer =
      elapsed < 5_000
        ? setTimeout(() => router.refresh(), 5_000 - elapsed)
        : undefined
    const unlockTimer = setTimeout(() => {
      setAwaitingSessionFor(null)
      setSessionPendingError(true)
      continueWhenSessionArrives.current = false
      choice?.setContinue(null)
    }, Math.max(0, 10_000 - elapsed))
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer)
      clearTimeout(unlockTimer)
    }
  }, [sessionNotInCartYet, router, choice])

  useEffect(() => {
    // ลูกค้ากด "แก้ไข" ขั้นอื่นระหว่างรอ → ไม่ดึงกลับไปขั้น review (review #310)
    if (!isOpen) {
      continueWhenSessionArrives.current = false
      choice?.setContinue(null)
      return
    }
    if (
      continueWhenSessionArrives.current &&
      awaitingSessionFor &&
      !sessionNotInCartYet
    ) {
      continueWhenSessionArrives.current = false
      choice?.setContinue(null)
      router.push(pathname + "?" + createQueryString("step", "review"), {
        scroll: false,
      })
    }
  }, [
    isOpen,
    awaitingSessionFor,
    sessionNotInCartYet,
    router,
    pathname,
    createQueryString,
    choice,
  ])

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <h2
          className={cn(
            "flex flex-row text-2xl font-semibold gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none":
                !isOpen && !paymentReady,
            }
          )}
          data-testid="payment-heading"
        >
          การชำระเงิน
          {!isOpen && paymentReady && <CircleCheck className="size-4" />}
        </h2>
        {!isOpen && paymentReady && (
          <p className="text-sm leading-[1.4rem]">
            {/* SFUI-23 (spec 09 กฎ 84): -mr-4 ให้ข้อความชิดขวาแถวหัวข้อ (padding/พื้นที่กดคงตาม default) */}
            <Button
              variant="link"
              className="-mr-4"
              onClick={handleEdit}
              data-testid="edit-payment-button"
            >
              แก้ไข
            </Button>
          </p>
        )}
      </div>
      <div>
        <div className={isOpen ? "block" : "hidden"}>
          {!paidByGiftcard && availablePaymentMethods?.length && (
            <>
              {/* SFUI-3d (spec 09 กฎ 4, 12): RadioGroup ของ shadcn — ลูกศรเปลี่ยนตัวเลือก; ไม่อยู่ใน <form> (ไม่โดน reset ของ form) */}
              <RadioGroup
                value={selectedPaymentMethod}
                onValueChange={(value: string) => setPaymentMethod(value)}
                // CORE-112 (กฎข้อ 173a): + ระหว่าง renew และรอ refresh ของ session ใหม่ (เพดาน 10 วินาที — กฎข้อ 18c)
                disabled={
                  awaitingPaidOrder ||
                  paidOrder.busy ||
                  renewInFlight ||
                  renewNotInCartYet
                }
              >
                {availablePaymentMethods.map((paymentMethod) => (
                  <div
                    key={paymentMethod.id}
                    // PAY-14: คลิกตัวเลือกที่เลือกอยู่ไม่เรียก onValueChange ของ RadioGroup (Radix เหมือน headless — pay-16-payment-container) → สร้าง session ใหม่จากที่นี่
                    onClick={
                      resetShown && paymentMethod.id === selectedPaymentMethod
                        ? () => renewSession(paymentMethod.id)
                        : undefined
                    }
                  >
                    {isStripeLike(paymentMethod.id) ? (
                      <StripePaymentContainer
                        paymentProviderId={paymentMethod.id}
                        selectedPaymentOptionId={selectedPaymentMethod}
                        paymentInfoMap={paymentInfoMap}
                        setError={setError}
                        setPaymentComplete={setPaymentComplete}
                        clientSecret={
                          activeSession?.provider_id === paymentMethod.id
                            ? (activeSession.data?.client_secret as
                                | string
                                | undefined)
                            : undefined
                        }
                        onStaleSession={onStaleSession}
                        // PAY-16 (กฎข้อ 18 c): notice ขึ้นแล้วไม่แสดง skeleton ค้างคู่กัน (session นี้ใช้ไม่ได้ — รอลูกค้าลองใหม่)
                        fieldsHidden={resetShown}
                      />
                    ) : (
                      <PaymentContainer
                        paymentInfoMap={paymentInfoMap}
                        paymentProviderId={paymentMethod.id}
                        selectedPaymentOptionId={selectedPaymentMethod}
                      />
                    )}
                  </div>
                ))}
              </RadioGroup>
            </>
          )}

          {paidByGiftcard && (
            <div className={SUMMARY_METHOD_COLUMN}>
              <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                วิธีชำระเงิน
              </p>
              <p
                className="text-sm leading-[1.4rem] text-muted-foreground"
                data-testid="payment-method-summary"
              >
                บัตรของขวัญ
              </p>
            </div>
          )}

          <ErrorMessage
            error={error?.message}
            data-testid="payment-method-error-message"
          />
          {/* CORE-N4 (กฎข้อ 185): 401 → ลิงก์ login ที่กลับหน้าเดิม (AccountLink ของ CORE-103) ใต้ข้อความ; CORE-N6 (กฎข้อ 187a): สูง ≥ 24px */}
          {error?.signIn && (
            <AccountLink
              data-testid="sign-in-again-link"
              className="mt-2 flex min-h-6 w-fit items-center text-sm underline"
            >
              เข้าสู่ระบบ
            </AccountLink>
          )}
          <ErrorMessage
            error={
              sessionPendingError
                ? "ระบบยังเตรียมการชำระเงินไม่เสร็จ กรุณาลองอีกครั้ง"
                : null
            }
            data-testid="payment-session-pending-error"
          />
          {resetShown && (
            <div
              role="alert"
              className="pt-2 flex items-center gap-x-3 text-xs leading-5 font-normal"
              data-testid="payment-session-reset-notice"
            >
              <p className="text-sm leading-[1.4rem]">{SESSION_RESET}</p>
              <Button
                variant="link"
                onClick={() => renewSession(selectedPaymentMethod)}
                disabled={isLoading}
                data-testid="payment-session-retry"
              >
                ลองอีกครั้ง
              </Button>
            </div>
          )}
          <PlaceOrderNotice
            shown={paidOrder.shown}
            errorTestId="payment-session-order-error"
          />

          <Button
            // SFUI-19a (spec 09 กฎ 61 — ADR-034 D2): size default 36px; การคลิกหลังกรอกบัตรไม่ตก iframe ของ Stripe พิสูจน์ด้วย
            // elementFromPoint ใน sfui-3d-payment — ไม่แก้ด้วยความสูงปุ่ม
            className="mt-6"
            onClick={handleSubmit}
            isLoading={isLoading || sessionNotInCartYet}
            disabled={
              (isStripeLike(selectedPaymentMethod) && !paymentComplete) ||
              (!selectedPaymentMethod && !paidByGiftcard)
            }
            data-testid="submit-payment-button"
          >
            {!activeSession && isStripeLike(selectedPaymentMethod)
              ? "กรอกข้อมูลการชำระเงิน"
              : "ไปขั้นตอนตรวจสอบคำสั่งซื้อ"}
          </Button>
        </div>

        <div className={isOpen ? "hidden" : "block"}>
          {cart && paymentReady && activeSession ? (
            // CORE-89 (กฎข้อ 145): < 640px ซ้อนกันเต็มความกว้าง; ≥ 640px (`sm` ของ Tailwind — `small` ของ starter คือ 1024px) แถวเดียว
            // CORE-96 (กฎข้อ 152a): คอลัมน์ไม่ fix 1/3 (เดิมเหลือ ~133px ที่ 1024 ตัดทีละคำ) — วิธีชำระกว้างตามข้อความ, รายละเอียดกินที่เหลือ
            // อย่างน้อย 240px; แถวไม่พอ → รายละเอียดขึ้นแถวใหม่ (flex-wrap) แทนการบีบ
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-start gap-y-4 sm:gap-x-8 w-full">
              <div className={SUMMARY_METHOD_COLUMN}>
                <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                  วิธีชำระเงิน
                </p>
                <p
                  className="text-sm leading-[1.4rem] text-muted-foreground"
                  data-testid="payment-method-summary"
                >
                  {paymentInfoMap[activeSession?.provider_id]?.title ||
                    activeSession?.provider_id}
                </p>
              </div>
              <div className="flex flex-col w-full sm:w-auto sm:flex-[1_1_240px]">
                <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                  รายละเอียดการชำระเงิน
                </p>
                <div
                  className="flex gap-2 text-sm leading-[1.4rem] text-muted-foreground items-center"
                  data-testid="payment-details-summary"
                >
                  {/* SFUI-6 (กฎ 19): เดิมเป็น <Container> ของ shim (clsx "bg-white rounded-lg p-4" + class ผู้เรียก) — ใน CSS ของ v3 บน develop .bg-white/.p-4 อยู่หลัง .p-2/.bg-ui-button-neutral-hover จึงชนะ → p-4 พื้นขาว */}
                  <div className="rounded-lg bg-card p-4 flex items-center h-7 w-fit">
                    {paymentInfoMap[selectedPaymentMethod]?.icon || (
                      <CreditCard className="size-4" />
                    )}
                  </div>
                  <p className="text-sm leading-[1.4rem]">
                    จะมีขั้นตอนเพิ่มเติมปรากฏขึ้น
                  </p>
                </div>
              </div>
            </div>
          ) : paidByGiftcard ? (
            <div className={SUMMARY_METHOD_COLUMN}>
              <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                วิธีชำระเงิน
              </p>
              <p
                className="text-sm leading-[1.4rem] text-muted-foreground"
                data-testid="payment-method-summary"
              >
                บัตรของขวัญ
              </p>
            </div>
          ) : null}
        </div>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default Payment
