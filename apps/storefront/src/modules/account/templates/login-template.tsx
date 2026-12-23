"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"

import {
  LOGIN_NOTICE_PARAM,
  PAYMENT_RECEIVED,
  PAYMENT_RECEIVED_NOTICE,
  SESSION_EXPIRED_NOTICE,
  readLoginNotice,
} from "@lib/util/login-notice"

import Register from "@modules/account/components/register"
import Login from "@modules/account/components/login"

export enum LOGIN_VIEW {
  SIGN_IN = "sign-in",
  REGISTER = "register",
}

// SFUI-26b (spec 09 กฎ 101; session หลัก 2026-12-02): `?view=register` เปิดฟอร์มสมัครได้โดยไม่มี JS — ส่งฟอร์มแบบไม่มี JS
// POST ไป URL เดิม หน้าใหม่จึง render ฟอร์มสมัครพร้อม state (fieldErrors) ของ action
const VIEW_PARAM = "view"

/** ลิงก์สลับมุมมอง (fallback เมื่อไม่มี JS) — คง query เดิม (return_to, add_variant, notice) */
export const loginViewHref = (countryCode: string, searchParams: URLSearchParams, view: LOGIN_VIEW) => {
  const query = new URLSearchParams(searchParams)
  if (view === LOGIN_VIEW.REGISTER) query.set(VIEW_PARAM, LOGIN_VIEW.REGISTER)
  else query.delete(VIEW_PARAM)
  const qs = query.toString()
  return `/${countryCode}/account${qs ? `?${qs}` : ""}`
}

const LoginTemplate = () => {
  const searchParams = useSearchParams()
  const [currentView, setCurrentView] = useState<string>(
    searchParams.get(VIEW_PARAM) === LOGIN_VIEW.REGISTER ? LOGIN_VIEW.REGISTER : LOGIN_VIEW.SIGN_IN
  )
  // CORE-79 (กฎข้อ 137): อีเมลจากฟอร์มสมัครที่ส่งต่อให้ฟอร์ม login
  const [loginEmail, setLoginEmail] = useState<string>()
  // CORE-95 (กฎข้อ 151b): allow-list ค่าเดียว — ไม่ render ค่าจาก URL
  const notice = readLoginNotice(searchParams.get(LOGIN_NOTICE_PARAM))
  const noticeRef = useRef<HTMLParagraphElement>(null)

  // CORE-118 (กฎข้อ 179): router.push จากขั้น review ที่ scroll ลงไปแล้วพาตำแหน่ง scroll มาด้วย → notice อยู่ใต้ header sticky
  // scroll เฉพาะเมื่อถูกบัง; `nearest` + scroll-margin-top (`--focus-scroll-margin` ของ globals.css) ไม่เลื่อนเมื่อมองเห็นอยู่แล้ว (ห้าม "start")
  useEffect(() => {
    const el = noticeRef.current
    const header = document.querySelector("header")
    if (!el || !header) return
    if (el.getBoundingClientRect().top < header.getBoundingClientRect().bottom) {
      el.scrollIntoView({ block: "nearest" })
    }
  }, [notice])

  const showView = (view: LOGIN_VIEW, email?: string) => {
    setLoginEmail(email)
    setCurrentView(view)
  }

  return (
    <div className="w-full flex flex-col items-start px-8 py-8">
      {notice && (
        <p
          ref={noticeRef}
          role="status"
          className="scroll-mt-(--focus-scroll-margin) max-w-sm w-full mb-6 text-center text-sm leading-6 font-normal text-foreground bg-muted border border-border rounded-rounded p-4"
          // CORE-102 (กฎข้อ 164c): session หมดอายุ — กล่องเดียวกัน testid/ข้อความของตัวเอง
          data-testid={
            notice === PAYMENT_RECEIVED
              ? "login-payment-received-notice"
              : "login-session-expired-notice"
          }
        >
          {notice === PAYMENT_RECEIVED
            ? PAYMENT_RECEIVED_NOTICE
            : SESSION_EXPIRED_NOTICE}
        </p>
      )}
      {currentView === "sign-in" ? (
        <Login
          setCurrentView={showView}
          defaultEmail={loginEmail}
          // ส่งต่อเฉพาะ payment_received (เลือกปลายทางหลัง login — กฎข้อ 151c); session_expired ไม่เปลี่ยนปลายทาง
          notice={notice === PAYMENT_RECEIVED ? notice : null}
        />
      ) : (
        <Register setCurrentView={showView} />
      )}
    </div>
  )
}

export default LoginTemplate
