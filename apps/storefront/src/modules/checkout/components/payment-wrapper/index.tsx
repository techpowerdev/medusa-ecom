"use client"

import { loadStripe } from "@stripe/stripe-js"
import React, { useState } from "react"
import { PaymentChoiceContext, createPaymentChoice } from "./payment-choice"
import StripeWrapper from "./stripe-wrapper"
import { HttpTypes } from "@medusajs/types"
import { isStripeLike } from "@lib/constants"
import { isPromptPay, promptPaySession } from "@lib/util/payment-session"

type PaymentWrapperProps = {
  // PAY-3b: รับ session ตรง (ไม่ผูกกับ cart) — ใช้ร่วมกับหน้าชำระเงินของ order (payment collection ของ draft order)
  paymentSessions?: HttpTypes.StorePaymentSession[] | null
  /**
   * PAY-27 (spec 06 กฎข้อ 29a): หน้า checkout ส่ง `step === "review"` — `payment_sessions` ว่างแล้วคง Elements ของ session Stripe ล่าสุด
   * (บัตร/พร้อมเพย์) ไม่สลับเป็น `<div>` ที่ทำให้ `Review` mount ใหม่; หน้าจ่าย order ไม่ส่ง = พฤติกรรมเดิม
   */
  retainOnEmpty?: boolean
  children: React.ReactNode
}

const stripeKey =
  process.env.NEXT_PUBLIC_STRIPE_KEY ||
  process.env.NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY

const medusaAccountId = process.env.NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID
const stripePromise = stripeKey
  ? loadStripe(
      stripeKey,
      medusaAccountId ? { stripeAccount: medusaAccountId } : undefined
    )
  : null

const PaymentWrapper: React.FC<PaymentWrapperProps> = ({ paymentSessions, retainOnEmpty = false, children }) => {
  // CORE-112 (spec 01 กฎข้อ 173b): ถือวิธีที่ลูกค้าเลือกไว้เหนือ Elements (key ตาม client secret) — ดู payment-choice.ts
  const [choice] = useState(createPaymentChoice)
  // CORE-52 (review #353): พร้อมเพย์ที่ guard/webhook authorize แล้ว (PAY-6b) ยังอยู่ใน Elements เดิม — หน้า checkout อ่าน cart
  // แบบ fresh (กฎข้อ 110a) ถ้าสลับเป็น `<div>` React จะ mount children ใหม่ state คืนเงิน/รอ order ของ promptpay-payment หาย
  const current =
    paymentSessions?.find((s) => s.status === "pending") ?? promptPaySession(paymentSessions)
  // PAY-27 (กฎข้อ 29a): จำ session Stripe ล่าสุดเฉพาะระหว่าง retainOnEmpty (เก็บค่าจาก render ก่อน) — ออกจาก review หรือมี session
  // ที่ไม่ใช่ Stripe → ลืม (ขั้น payment ต้องไม่ใช้ secret ของ PI ที่ถูก cancel); session ใหม่มา → ใช้ session ใหม่
  const stripeSession = isStripeLike(current?.provider_id) || isPromptPay(current?.provider_id) ? current : undefined
  const [last, setLast] = useState(retainOnEmpty ? stripeSession : undefined)
  const empty = !paymentSessions?.length
  const next = !retainOnEmpty ? undefined : empty ? last : stripeSession
  if (next !== last) setLast(next)
  const paymentSession = empty ? next : current

  // PAY-2: PromptPay ก็ใช้ Stripe.js (confirmPromptPayPayment) ผ่าน Elements เดียวกัน
  if (
    (isStripeLike(paymentSession?.provider_id) ||
      isPromptPay(paymentSession?.provider_id)) &&
    paymentSession &&
    stripePromise
  ) {
    return (
      <PaymentChoiceContext.Provider value={choice}>
        <StripeWrapper
          paymentSession={paymentSession}
          stripeKey={stripeKey}
          stripePromise={stripePromise}
        >
          {children}
        </StripeWrapper>
      </PaymentChoiceContext.Provider>
    )
  }

  return (
    <PaymentChoiceContext.Provider value={choice}>
      <div>{children}</div>
    </PaymentChoiceContext.Provider>
  )
}

export default PaymentWrapper
