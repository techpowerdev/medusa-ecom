"use client"

import {
  getPromptPayState,
  placeOrder,
  renewPromptPaySession,
} from "@lib/data/cart"
import { checkCartInventory } from "@lib/data/cart-inventory"
import { CartInventoryCheck, stockCheckAction } from "@lib/util/insufficient-inventory"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import { syncAffiliateBefore } from "@lib/util/checkout-affiliate"
import { unauthorizedLoginPath, withSessionExpiredNotice } from "@lib/util/login-notice"
import { convertToLocale } from "@lib/util/money"
import {
  PROMPTPAY_REFUNDED_UNKNOWN,
  PromptPayRefunded,
  promptPayFinishAction,
  promptPayPollWhileFinishing,
} from "@lib/util/promptpay-finish"
import {
  PAYMENT_ALREADY_COMPLETED,
  PROMPTPAY_POLL_MS,
  promptPayAmountChangedAction,
  promptPayFallbackAllowed,
  promptPayFallbackCanPoll,
  promptPayExpiryAction,
  promptPayIntentReadDue,
  promptPayOldIntentAction,
  promptPayPollAction,
  promptPayRecheckCancelOutcome,
  promptPayRecheckCheckAction,
  promptPayRecheckDue,
  promptPayRecheckIntentAction,
  promptPaySession,
  secondsLeft,
} from "@lib/util/payment-session"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@/components/button"
import { useStripe } from "@stripe/react-stripe-js"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import ErrorMessage from "../error-message"
import ReviewPaymentResetNotice from "../payment-button/reset-notice"
import RefundedGoToCart from "../refunded-go-to-cart"
import { PROMPTPAY_CONFIRM_FAILED, openQr } from "./open-qr"
import PromptPayOrderDelayed from "./order-delayed"
import PromptPayQr from "./qr-panel"
import { StripeContext } from "../payment-wrapper/stripe-wrapper"

type Props = {
  cart: HttpTypes.StoreCart
  notReady: boolean
  /** PAY-38 (spec 06 กฎข้อ 38c2): ผลตรวจ FLASH_* / PROMOTION_ENDED → ทางคำนวณราคาใหม่ของ `PaymentButton` */
  onRecalculate: (code: string) => Promise<void>
  "data-testid"?: string
}

type Qr = { image: string; deadline: number }

const PAY_WITH_PROMPTPAY = "ชำระด้วยพร้อมเพย์"

/**
 * CORE-4i-b (กฎข้อ 72): สร้าง session พร้อมเพย์ใหม่ตอน QR หมดอายุ — 409 `PAYMENT_ALREADY_COMPLETED` → already-paid (PAY-6b),
 * ล้มแบบอื่น → ข้อความไทย (`unauthorized` → SIGN_IN_AGAIN_MESSAGE)
 */
export const renewPromptPayQr = async (
  cart: HttpTypes.StoreCart,
  providerId: string
): Promise<{ status: "renewed" | "already-paid" } | { status: "error"; message: string }> => {
  const result = await settleAction(renewPromptPaySession(cart, providerId))
  if ("ok" in result) return { status: "renewed" }
  if (result.error === PAYMENT_ALREADY_COMPLETED) return { status: "already-paid" }
  return { status: "error", message: actionErrorMessage(result.error, "สร้างคิวอาร์โค้ดพร้อมเพย์ใหม่ไม่สำเร็จ กรุณาลองอีกครั้ง") }
}

/**
 * PAY-2 (spec 06): PromptPay — แสดง QR เอง (confirmPromptPayPayment แบบ handleActions: false),
 * poll cart จน webhook สร้าง order (กฎข้อ 3) และหมดอายุ 10 นาทีนับจากสร้าง PaymentIntent
 * → ถ้ายังไม่ชำระ ยกเลิก session แล้วลองใหม่ได้
 */
const PromptPayPaymentButton = (props: Props) => {
  // ไม่มี NEXT_PUBLIC_STRIPE_KEY → ไม่มี <Elements> ให้ useStripe(): แสดง error ชัดแทนหน้าพัง
  const stripeReady = useContext(StripeContext)
  if (!stripeReady) {
    return (
      <>
        <Button disabled data-testid={props["data-testid"]}>
          {PAY_WITH_PROMPTPAY}
        </Button>
        <ErrorMessage
          error="ขณะนี้ชำระด้วยพร้อมเพย์ไม่ได้ กรุณาเลือกวิธีชำระเงินอื่น"
          data-testid="promptpay-payment-error-message"
        />
      </>
    )
  }
  return <PromptPayCheckout {...props} />
}

const PromptPayCheckout = ({ cart, notReady, onRecalculate, "data-testid": dataTestId }: Props) => {
  const stripe = useStripe()
  const router = useRouter()
  const { countryCode } = useParams()
  const [qr, setQr] = useState<Qr | null>(null)
  // ชำระแล้ว (PI succeeded/processing) แต่ webhook ยังไม่ complete cart → poll ต่อโดยไม่มี QR
  const [awaitingOrder, setAwaitingOrder] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [expired, setExpired] = useState(false)
  // PAY-6c (กฎข้อ 8): ทางสำรองครบเพดานแล้วยังไม่มี order / เงินถูกคืนโดย Medusa ระหว่างทางสำรอง
  const [delayed, setDelayed] = useState(false)
  // `promptpay-refunded` (PAY-11: เหตุจาก placeOrder ของทางสำรอง → ไปตะกร้า PAY-15 / PAY-6c: ไม่รู้เหตุ → เริ่มชำระใหม่)
  const [refunded, setRefunded] = useState<PromptPayRefunded | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const finishing = useRef(false)
  // AC-12b: ชำระแล้วแต่ยังไม่มี order (409 / session authorized) → ทุกรอบ poll ลอง complete cart ซ้ำจนได้ order
  const completeFallback = useRef(false)
  // PAY-6c: จำนวน request (complete cart + poll) ของทางสำรองนับจากได้ 409 — เพดาน PROMPTPAY_FALLBACK_MAX_REQUESTS
  const fallbackUsed = useRef(0)
  // PAY-27 (กฎข้อ 29): ยอดเปลี่ยนระหว่างแสดง QR → Medusa ลบ session → ตรวจ PI เดิมแล้วสร้าง session + QR ใหม่อัตโนมัติ
  // checking = ตรวจ PI เดิม/สร้าง session, waiting = รอ props มี session ใหม่ (10 วินาที), retry = ให้ลูกค้ากดลองเอง
  const [renew, setRenew] = useState<"checking" | "waiting" | "retry" | null>(null)
  const [amountChanged, setAmountChanged] = useState(false)
  const renewCount = useRef(0)
  // session ล่าสุดที่เห็นใน props (client secret ของ PI เดิมที่ต้องตรวจก่อนสร้างใหม่ — ข้อ c)
  const previous = useRef<{ secret?: string; providerId?: string }>({})
  const renewedFrom = useRef<string | undefined>(undefined)
  const autoShown = useRef<string | null>(null)
  const mounted = useRef(true)
  // PAY-29 (กฎข้อ 31d): poll ได้ 401 แล้ว — หยุด poll และตรวจ PI ครั้งเดียวต่อ mount
  const sessionLost = useRef(false)
  // PAY-38c (กฎข้อ 38i): ตรวจสต็อก/flash ซ้ำระหว่างแสดง QR — tick ของ poll นับจาก QR ค่าใหม่, single-flight, `failed` ติดกัน
  const recheckTick = useRef(0)
  const recheckBusy = useRef(false)
  const recheckFailures = useRef(0)
  // PAY-N11 (กฎข้อ 50a): การอ่าน PI ของ tick ค้างอยู่ (single-flight)
  const intentReading = useRef(false)

  const session = promptPaySession(cart.payment_collection?.payment_sessions)
  const clientSecret = session?.data?.client_secret as string | undefined
  // PAY-6b: session ถูก authorize แล้ว (guard/webhook) แต่ cart ยังไม่ complete → ชำระแล้ว ไม่ต้องแสดง QR
  const alreadyAuthorized = session?.status === "authorized"
  const polling = !!qr || awaitingOrder
  // ค่าล่าสุดของ render ให้ interval ของ poll และผลตรวจซ้ำที่กลับมาช้าอ่าน (กฎข้อ 38i(5) — ทิ้งผลเมื่อสถานะเปลี่ยน)
  const latest = useRef({ qr, clientSecret, awaitingOrder, submitting, renew: false as boolean })
  useEffect(() => {
    latest.current = { qr, clientSecret, awaitingOrder, submitting, renew: renew !== null }
  })

  // PAY-6c: ครบเพดานทางสำรอง → หยุดยิง request (polling=false ล้าง timer) แล้วให้ติดต่อร้าน
  const giveUp = useCallback(() => {
    setAwaitingOrder(false)
    setDelayed(true)
  }, [])

  /**
   * ทางสำรองยิง request ได้อีกไหม (นับเฉพาะโหมดทางสำรอง) — ครบเพดาน → giveUp
   * poll ต้องเหลือ slot ให้ complete ต่ออีกหนึ่ง (review #136) จึงหยุด poll เมื่อเหลือ < 2
   */
  const takeFallbackSlot = useCallback((kind: "poll" | "complete") => {
    if (!completeFallback.current) return true
    const allowed = kind === "poll" ? promptPayFallbackCanPoll : promptPayFallbackAllowed
    if (!allowed(fallbackUsed.current)) {
      giveUp()
      return false
    }
    fallbackUsed.current++
    return true
  }, [giveUp])

  // เงินถูกคืน (หรือจะถูกคืน) → หยุดทางสำรอง (completeFallback=false: poll ที่ค้างอยู่ได้ "wait" ไม่เขียนทับเหตุ;
  // awaitingOrder=false ล้าง timer poll) แล้วโหลด cart ใหม่ — Medusa คืนเงินและสร้าง session ใหม่ให้
  // (refundPaymentAndRecreatePaymentSessionWorkflow); สิ่งที่แสดงต่อตาม `next`: รู้เหตุ → ไปที่ตะกร้า (PAY-15), ไม่รู้เหตุ → เริ่มชำระใหม่ (PAY-6c)
  const stopRefunded = useCallback((next: PromptPayRefunded) => {
    completeFallback.current = false
    setAwaitingOrder(false)
    setError(null)
    setRefunded(next)
    router.refresh()
  }, [router])

  const finish = useCallback(async () => {
    if (finishing.current) return
    if (!takeFallbackSlot("complete")) return
    finishing.current = true
    let action = promptPayFinishAction(null)
    try {
      // cart ถูก complete โดย webhook แล้ว — complete ซ้ำได้ order เดิมแล้ว redirect ไปหน้า confirmed
      // EV-7d (กฎข้อ 28c): หน้า confirmed ใช้ country ของ URL ปัจจุบัน
      // PAY-11 (กฎข้อ 13): ผลล้มที่ placeOrder คืนเป็นค่า → แยกตาม kind ของ placeOrderOutcome (CORE-76)
      action = promptPayFinishAction(await placeOrder(cart.id, undefined, countryCode as string))
    } catch {
      // network — poll รอบถัดไปจะลองใหม่
    } finally {
      finishing.current = false
    }
    if (action.kind === "refunded") return stopRefunded(action)
    // PAY-29 (กฎข้อ 31c): finish เกิดเฉพาะเมื่อจ่ายแล้ว/รอ order → login พร้อม notice=payment_received
    if (action.kind === "unauthorized") return router.push(unauthorizedLoginPath(countryCode as string, true))
    // เช่นรอ lock ของ completeCartWorkflow ไม่ทัน (CART_COMPLETION_IN_PROGRESS) / network — poll รอบถัดไปจะลองใหม่ (order มีอยู่แล้ว)
    // PAY-N11 (qa #1071 D1): ไม่ใช่ error ของลูกค้า → ไม่ตั้ง error; สถานะรอ order แสดงข้อความเดียวตามกฎข้อ 50d
  }, [cart.id, countryCode, takeFallbackSlot, stopRefunded, router])

  // PAY-6b (spec 06 กฎข้อ 7A, AC-12b): ชำระแล้วแต่ยังไม่มี order → poll ต่อ และเรียก complete cart ของ Medusa เป็นทางสำรอง
  // (กรณี webhook ไม่มาหรือ complete จาก webhook ล้ม) complete ล้ม → finish แสดงข้อความแล้ว poll รอบถัดไปลองใหม่เมื่อ cart complete
  const awaitOrder = useCallback(() => {
    completeFallback.current = true
    fallbackUsed.current = 0
    setAwaitingOrder(true)
    finish()
  }, [finish])

  // PAY-29 (กฎข้อ 31d): session หมดระหว่าง poll (JWT ล้างแล้ว) → ตรวจ PI เดิมแบบ expire(): จ่ายแล้ว → payment_received;
  // ไม่จ่าย/อ่านไม่ได้ → session_expired + return_to ขั้น review (QR เดิมถูกทิ้ง ขั้น review ใช้ session เดิมของ cart ต่อได้)
  const leaveExpiredSession = useCallback(async () => {
    if (sessionLost.current) return
    sessionLost.current = true
    const current = stripe && clientSecret ? await stripe.retrievePaymentIntent(clientSecret).catch(() => null) : null
    const paid = promptPayExpiryAction(current?.paymentIntent?.status) === "keep-polling"
    const login = unauthorizedLoginPath(countryCode as string, paid)
    router.push(paid ? login : withSessionExpiredNotice(login))
  }, [stripe, clientSecret, countryCode, router])

  const expire = useCallback(async () => {
    setQr(null)
    setAmountChanged(false)
    // review PR #48: เช็กสถานะ PI ก่อน — ถ้าชำระแล้วห้ามลบ session (เงินถูกตัดแต่ไม่มี order)
    const current = stripe && clientSecret ? await stripe.retrievePaymentIntent(clientSecret) : null
    if (promptPayExpiryAction(current?.paymentIntent?.status) === "keep-polling") {
      setAwaitingOrder(true)
      return
    }
    // สร้าง session ใหม่ = Medusa ลบ session เดิม → Stripe provider cancel PaymentIntent เดิม (cart ยังอยู่)
    // PAY-6b: guard ของ backend ตอบ 409 PAYMENT_ALREADY_COMPLETED ถ้าชำระไปแล้ว (race) → ไม่แสดงหมดอายุ
    setSubmitting(true) // ระหว่างรอผลห้ามกดปุ่มซ้ำ
    const renewed = await renewPromptPayQr(cart, session!.provider_id)
    setSubmitting(false)
    if (renewed.status === "already-paid") {
      awaitOrder()
      return
    }
    setExpired(true)
    if (renewed.status === "error") {
      setError(renewed.message)
    }
  }, [stripe, clientSecret, cart, session, awaitOrder])

  /**
   * PAY-38c (กฎข้อ 38i(2)–(6), ADR-047 ภาคผนวก): ตรวจซ้ำระหว่างแสดง QR — ① อ่าน PI (จ่ายแล้ว → รอ order ไม่ตรวจ) ② ตรวจสต็อก/flash
   * ③ ไม่ผ่าน → ซ่อน QR ทันทีแล้วยกเลิก PI ด้วย `renewPromptPayQr` เดิม (guard PAY-6 ตรวจ PI ใต้ lock) ไม่เปิด QR ใหม่อัตโนมัติ
   * ผลที่กลับมาหลังสถานะเปลี่ยน (expire, PAY-27, รอ order, finish, unmount, secret ใหม่) ถูกทิ้ง
   */
  const recheckStock = async () => {
    const shown = latest.current.qr
    const secret = clientSecret
    const providerId = session?.provider_id
    if (!stripe || !secret || !providerId || !shown) return
    const intentStatus = () =>
      stripe.retrievePaymentIntent(secret).then(
        (r) => r?.paymentIntent?.status,
        () => undefined
      )
    const stale = () =>
      !mounted.current ||
      latest.current.qr !== shown ||
      latest.current.clientSecret !== secret ||
      latest.current.awaitingOrder ||
      finishing.current ||
      completeFallback.current ||
      sessionLost.current
    recheckBusy.current = true
    try {
      const status = await intentStatus()
      if (stale()) return
      if (promptPayRecheckIntentAction(status) === "await-order") {
        setQr(null)
        return awaitOrder()
      }
      const check = await checkCartInventory(cart.id).catch((): CartInventoryCheck => ({ kind: "failed" }))
      if (stale()) return
      const next = promptPayRecheckCheckAction(check, recheckFailures.current)
      recheckFailures.current = next.failures
      if (next.kind === "login") return leaveExpiredSession()
      if (next.kind !== "cancel") return
      setQr(null)
      setAmountChanged(false)
      setError(null)
      setSubmitting(true)
      const renewed = await renewPromptPayQr(cart, providerId)
      const after = renewed.status === "error" ? await intentStatus() : undefined
      if (!mounted.current) return
      setSubmitting(false)
      const outcome = promptPayRecheckCancelOutcome(next.reason, renewed.status, after)
      if (outcome.kind === "await-order") return awaitOrder()
      if (outcome.kind === "recalculate") return onRecalculate(outcome.code)
      setError(outcome.text)
    } finally {
      recheckBusy.current = false
    }
  }
  // interval ของ poll เรียกฟังก์ชันของ render ล่าสุด (ไม่ใส่ใน deps — ไม่ให้ interval เริ่มนับใหม่ทุก render)
  const recheckRef = useRef(recheckStock)
  useEffect(() => {
    recheckRef.current = recheckStock
  })
  /**
   * PAY-N11 (กฎข้อ 50a/b/e): tick ที่ไม่ใช่รอบตรวจซ้ำ อ่านสถานะ PI ด้วย Stripe.js (ไม่มี request ไป backend)
   * succeeded/processing → ซ่อน QR แล้ว awaitOrder() (ทางเดียวกับ 38i(2)①); ล้ม/สถานะอื่น → QR อยู่ต่อ; ผลที่กลับมาหลังสถานะเปลี่ยนถูกทิ้ง
   */
  const readIntent = async () => {
    const shown = latest.current.qr
    const secret = clientSecret
    if (!stripe || !secret || !shown) return
    intentReading.current = true
    try {
      const status = await stripe.retrievePaymentIntent(secret).then(
        (r) => r?.paymentIntent?.status,
        () => undefined
      )
      if (
        !mounted.current ||
        latest.current.qr !== shown ||
        latest.current.clientSecret !== secret ||
        latest.current.awaitingOrder ||
        finishing.current ||
        completeFallback.current ||
        sessionLost.current
      ) {
        return
      }
      if (promptPayRecheckIntentAction(status) === "await-order") {
        setQr(null)
        awaitOrder()
      }
    } finally {
      intentReading.current = false
    }
  }
  const readIntentRef = useRef(readIntent)
  useEffect(() => {
    readIntentRef.current = readIntent
  })
  // กฎข้อ 38i(1)/(6): นับ tick และ `failed` ติดกันใหม่ทุกครั้งที่ได้ QR ค่าใหม่
  useEffect(() => {
    recheckTick.current = 0
    recheckFailures.current = 0
  }, [qr])

  const showQr = async () => {
    if (alreadyAuthorized) {
      setError(null)
      return awaitOrder()
    }
    if (!stripe || !clientSecret) return
    setSubmitting(true)
    setError(null)
    setExpired(false)
    setRefunded(null)

    // AF-3b (กฎ 23): order สร้างโดย webhook หลังสแกน → sync cookie `aff` ก่อนทั้ง QR เดิม (requires_action) และการ confirm ใหม่ใน openQr
    const current = await syncAffiliateBefore(cart, () => stripe.retrievePaymentIntent(clientSecret))
    // กฎข้อ 29g (review #657): unmount ระหว่างรอ (เช่น กดแก้วิธีชำระ) → ไม่ confirm PI ต่อ
    if (!mounted.current) return
    // PAY-38 (กฎข้อ 38d0/e): PI จ่ายแล้ว/กำลังประมวลผล → ทางจ่ายแล้วเดิมของ openQr ไม่ตรวจ; มิฉะนั้นตรวจสต็อกก่อนเปิด QR
    if (promptPayExpiryAction(current.paymentIntent?.status) !== "keep-polling") {
      // server action reject เอง (network) = ตรวจไม่ได้
      const check = await checkCartInventory(cart.id).catch((): CartInventoryCheck => ({ kind: "failed" }))
      if (!mounted.current) return
      const action = stockCheckAction(check)
      if (action.kind === "login") {
        return router.push(withSessionExpiredNotice(unauthorizedLoginPath(countryCode as string, false)))
      }
      if (action.kind !== "proceed") {
        if (action.kind === "recalculate") await onRecalculate(action.code)
        else setError(action.text)
        return setSubmitting(false)
      }
    }
    const step = await openQr(stripe, clientSecret, cart.email ?? "", current.paymentIntent)
    setSubmitting(false)
    if (step.kind === "paid") return setAwaitingOrder(true)
    if (step.kind === "expired") return expire()
    if (step.kind === "error") return setError(step.message)
    setNow(Date.now())
    setQr({ image: step.image, deadline: step.deadline })
  }

  // กฎข้อ 29g: unmount (เช่น กดแก้วิธีชำระ) → ไม่ทำต่อหลัง await (ไม่สร้าง session/ไม่ confirm PI)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (session && clientSecret) previous.current = { secret: clientSecret, providerId: session.provider_id }
  }, [session, clientSecret])

  // กฎข้อ 29c–d: ตรวจ PI เดิม (ด่านสำรองของ TOCTOU) → จ่ายแล้ว = รอ order แบบติดต่อร้าน; ไม่รู้ = ให้ลองเอง; ไม่ได้จ่าย = สร้าง session ใหม่
  const renewFromAmountChange = useCallback(async () => {
    const { secret, providerId } = previous.current
    if (!providerId) return
    renewedFrom.current = secret
    setQr(null)
    setAmountChanged(false)
    setError(null)
    setRenew("checking")
    const current = stripe && secret ? await stripe.retrievePaymentIntent(secret).catch(() => null) : null
    const action = promptPayOldIntentAction(current?.paymentIntent?.status ?? null)
    if (!mounted.current) return
    if (action === "delayed") {
      setRenew(null)
      return setDelayed(true)
    }
    if (action === "retry") return setRenew("retry")
    const renewed = await renewPromptPayQr(cart, providerId)
    if (!mounted.current) return
    if (renewed.status === "already-paid") {
      setRenew(null)
      return awaitOrder()
    }
    if (renewed.status === "error") {
      setError(renewed.message)
      return setRenew("retry")
    }
    setRenew("waiting")
    router.refresh()
  }, [stripe, cart, router, awaitOrder])

  // กฎข้อ 29b/e/f: session หายจาก props → ซ่อน QR เดิม (PI ถูก cancel แล้ว) แล้ว renew หนึ่งครั้ง หรือให้ notice ของ render ตัดสิน
  useEffect(() => {
    if (renew || submitting) return
    const action = promptPayAmountChangedAction({
      sessionGone: !session,
      qrShown: !!qr,
      awaitingOrder,
      finishing: finishing.current,
      delayed,
      refunded: !!refunded,
      total: cart.total ?? 0,
      renewCount: renewCount.current,
      notReady,
    })
    if (action === "none") return
    setQr(null)
    // review #657: นับเพดานเฉพาะเมื่อ renew ได้จริง (มี provider ของ session เดิม) — ลองเองของลูกค้า (retryRenew) ไม่นับ
    if (action === "renew" && previous.current.providerId) {
      renewCount.current++
      renewFromAmountChange()
    }
  }, [session, qr, renew, submitting, awaitingOrder, delayed, refunded, cart.total, notReady, renewFromAmountChange])

  // กฎข้อ 29d/f: props มี session ใหม่ (secret ต่างจากเดิม) → เปิด QR อัตโนมัติหนึ่งครั้งต่อ secret (secret ล่าสุดของ props เท่านั้น);
  // ไม่มาใน 10 วินาที → ให้ลองเอง (ไม่ค้าง skeleton แบบ PAY-16 c)
  useEffect(() => {
    if (renew !== "waiting") return
    // review #657: session ใหม่มาแต่ปุ่มยังไม่พร้อม → ไม่เปิด QR อัตโนมัติ ลูกค้ากดชำระเองเมื่อพร้อม (ปุ่มเดิม disabled จนกว่าจะพร้อม)
    if (notReady && clientSecret && clientSecret !== renewedFrom.current) return setRenew(null)
    if (clientSecret && clientSecret !== renewedFrom.current && autoShown.current !== clientSecret) {
      autoShown.current = clientSecret
      setRenew(null)
      setAmountChanged(true)
      showQr()
      return
    }
    const timer = setTimeout(() => setRenew("retry"), 10_000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- showQr ของ render นี้ใช้ secret ล่าสุดของ props
  }, [renew, clientSecret, notReady])

  const retryRenew = () => {
    if (clientSecret && clientSecret !== renewedFrom.current) {
      autoShown.current = clientSecret
      setRenew(null)
      setAmountChanged(true)
      return showQr()
    }
    renewFromAmountChange()
  }

  // นับถอยหลัง → ครบ 10 นาทีตัดสินจากสถานะ PI
  useEffect(() => {
    if (!qr) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (secondsLeft(qr.deadline, t) === 0) {
        clearInterval(timer)
        // PAY-N2 (กฎข้อ 40b): session หลุดแล้ว (กำลังไปหน้า login) → ไม่ renew QR
        if (!sessionLost.current) expire()
      }
    }, 1_000)
    return () => clearInterval(timer)
  }, [qr, expire])

  // poll สถานะจน webhook complete cart (ถ้า finish ล้ม รอบถัดไปลองใหม่)
  useEffect(() => {
    if (!polling) return
    const timer = setInterval(async () => {
      if (sessionLost.current) {
        clearInterval(timer)
        return
      }
      if (!takeFallbackSlot("poll")) {
        clearInterval(timer)
        return
      }
      if (latest.current.qr) recheckTick.current++
      // PAY-N2 (กฎข้อ 40c): tick ของรอบนี้จับก่อน await — poll ที่ค้างข้ามรอบไม่อ่าน tick ของรอบอื่น
      const tick = recheckTick.current
      // อ่านสถานะล้ม (network) = ยังไม่รู้ → ถือเป็น pending แล้วรอบถัดไปลองใหม่
      const state = await getPromptPayState(cart.id).catch(() => "pending" as const)
      // PAY-N2 (กฎข้อ 40a): รอบอื่นพบ session หลุดระหว่างรอ → จบรอบนี้ (ไม่ finish/stopRefunded/ตรวจซ้ำ)
      if (sessionLost.current) {
        clearInterval(timer)
        return
      }
      if (state === "unauthorized") {
        clearInterval(timer)
        return leaveExpiredSession()
      }
      // PAY-17 (กฎข้อ 19b): finish() กำลังรอ placeOrder → refunded ของ poll ไม่ตัดสิน ให้ผลของ placeOrder ตัดสิน
      const action = promptPayPollWhileFinishing(promptPayPollAction(state, completeFallback.current), finishing.current)
      if (action === "complete") {
        // PAY-N11 (กฎข้อ 50c): ไม่ค้าง QR ระหว่างรอ placeOrder
        setQr(null)
        setAwaitingOrder(true)
        finish()
      } else if (action === "refunded") {
        clearInterval(timer)
        stopRefunded(PROMPTPAY_REFUNDED_UNKNOWN)
      } else if (action === "fail") {
        clearInterval(timer)
        setQr(null)
        setAwaitingOrder(false)
        setError(PROMPTPAY_CONFIRM_FAILED)
      } else {
        const gate = {
          tick,
          qrShown: !!latest.current.qr,
          poll: action,
          completeFallback: completeFallback.current,
          finishing: finishing.current,
          awaitingOrder: latest.current.awaitingOrder,
          sessionLost: sessionLost.current,
          submitting: latest.current.submitting,
          renewing: latest.current.renew,
          inFlight: recheckBusy.current,
        }
        // PAY-N11 (กฎข้อ 50a): tick ตรวจซ้ำ → 38i อย่างเดียว (ขั้น ① อ่าน PI แล้ว); tick อื่น → อ่าน PI — ไม่เกิน 1 ครั้งต่อ tick
        if (promptPayRecheckDue(gate)) recheckRef.current()
        else if (promptPayIntentReadDue({ ...gate, reading: intentReading.current })) readIntentRef.current()
      }
    }, PROMPTPAY_POLL_MS)
    return () => clearInterval(timer)
  }, [polling, cart.id, finish, takeFallbackSlot, stopRefunded, leaveExpiredSession])

  if (delayed) {
    return <PromptPayOrderDelayed />
  }

  if (awaitingOrder) {
    return (
      <div className="flex flex-col items-start gap-y-2" data-testid="promptpay-awaiting-order">
        <p className="text-sm leading-[1.4rem] font-medium text-foreground" aria-live="polite">
          ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…
        </p>
        <ErrorMessage error={error} data-testid="promptpay-payment-error-message" />
      </div>
    )
  }

  if (qr) {
    return (
      <div className="flex flex-col items-start gap-y-3" data-testid="promptpay-panel">
        {amountChanged && (
          <p role="status" className="text-sm leading-[1.4rem] font-medium text-foreground" data-testid="promptpay-amount-changed">
            ยอดชำระเปลี่ยนเป็น {convertToLocale({ amount: cart.total ?? 0, currency_code: cart.currency_code })}{" "}
            คิวอาร์โค้ดเดิมใช้ไม่ได้แล้ว กรุณาสแกนคิวอาร์โค้ดใหม่
          </p>
        )}
        <PromptPayQr image={qr.image} deadline={qr.deadline} now={now} />
        <ErrorMessage error={error} data-testid="promptpay-payment-error-message" />
      </div>
    )
  }

  if (renew) {
    return (
      <>
        <Button
          disabled={renew !== "retry"}
          isLoading={renew !== "retry"}
          onClick={retryRenew}
          data-testid={renew === "retry" ? "promptpay-retry-button" : dataTestId}
        >
          ลองอีกครั้ง
        </Button>
        <ErrorMessage error={error} data-testid="promptpay-payment-error-message" />
      </>
    )
  }

  // กฎข้อ 29e: session หายแต่ไม่ renew อัตโนมัติ (ยังไม่แสดง QR, ยอด 0, ครบเพดาน) → notice + ลิงก์เลือกวิธีชำระใหม่
  // review #657: renew ของ expire() ล้ม → แสดงข้อความ error คู่กับ notice (ไม่หาย)
  if (!session && !notReady && !refunded && !submitting) {
    return (
      <>
        <ReviewPaymentResetNotice />
        <ErrorMessage error={error} data-testid="promptpay-payment-error-message" />
      </>
    )
  }

  const refundedNotice = refunded && (
    <p className="text-sm leading-[1.4rem] text-muted-foreground mb-2" data-testid="promptpay-refunded">
      {refunded.text}
    </p>
  )

  // PAY-15 (กฎข้อ 17): เหตุที่รู้ยังอยู่ในตะกร้าเดิม → ไม่มีปุ่มเริ่มชำระใหม่ ให้ไปปรับตะกร้าแทน
  if (refunded?.goToCart) {
    return <RefundedGoToCart text={refunded.text} noticeTestId="promptpay-refunded" linkTestId="promptpay-go-to-cart" />
  }

  return (
    <>
      {refundedNotice}
      {expired && (
        <p className="text-sm leading-[1.4rem] text-muted-foreground mb-2" data-testid="promptpay-expired">
          คิวอาร์โค้ดพร้อมเพย์หมดอายุแล้ว ตะกร้าของคุณยังอยู่ กดลองอีกครั้งเพื่อรับคิวอาร์โค้ดใหม่
        </p>
      )}
      <Button
        disabled={notReady || (!alreadyAuthorized && (!stripe || !clientSecret))}
        onClick={showQr}
        isLoading={submitting}
        data-testid={expired || refunded ? "promptpay-retry-button" : dataTestId}
      >
        {refunded ? "เริ่มชำระใหม่" : expired ? "ลองอีกครั้ง" : PAY_WITH_PROMPTPAY}
      </Button>
      <ErrorMessage error={error} data-testid="promptpay-payment-error-message" />
    </>
  )
}

export default PromptPayPaymentButton
