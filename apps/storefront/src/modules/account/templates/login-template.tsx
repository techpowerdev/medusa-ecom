"use client"

import { useState } from "react"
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

const LoginTemplate = () => {
  const [currentView, setCurrentView] = useState("sign-in")
  // CORE-79 (กฎข้อ 137): อีเมลจากฟอร์มสมัครที่ส่งต่อให้ฟอร์ม login
  const [loginEmail, setLoginEmail] = useState<string>()
  // CORE-95 (กฎข้อ 151b): allow-list ค่าเดียว — ไม่ render ค่าจาก URL
  const notice = readLoginNotice(useSearchParams().get(LOGIN_NOTICE_PARAM))

  const showView = (view: LOGIN_VIEW, email?: string) => {
    setLoginEmail(email)
    setCurrentView(view)
  }

  return (
    <div className="w-full flex flex-col items-start px-8 py-8">
      {notice && (
        <p
          role="status"
          className="max-w-sm w-full mb-6 text-center text-sm leading-6 font-normal text-foreground bg-muted border border-border rounded-rounded p-4"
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
