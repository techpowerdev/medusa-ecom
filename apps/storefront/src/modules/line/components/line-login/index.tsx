"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { loginAffiliateWithLine } from "@lib/data/affiliate-portal"
import { loginWithLine } from "@lib/data/line-auth"
import { linkLineAccount } from "@lib/data/line-link"
import { type LiffClient, loadLiff, readFriendFlag } from "@lib/line/liff-client"
import { type LineActor, lineRedirectUri } from "@lib/util/line-login"
import { LINE_LOGIN_MESSAGES, type LineLoginFailure } from "@lib/util/line-login-messages"
import ErrorMessage from "@modules/checkout/components/error-message"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// LINE-6a (spec 11 กฎ 12b–12e, 12g; ADR-048 D5/D7): หน้า LINE ร้าน — LIFF SDK อย่างเดียวทั้งบน browser ภายนอกและใน LINE app
// 12b init → ยังไม่ล็อกอิน (browser ภายนอก) → liff.login({ redirectUri: URL ของหน้านี้ }) ครั้งเดียว; กลับมายังไม่ล็อกอิน/มี `error` → 12g
// 12c getIDToken → server action แลกเป็น session; 12d สำเร็จ → liff.logout (browser ภายนอก) แล้วไปปลายทาง (12e — server ตัดสิน)
// 12g ล้ม → line-login-error + line-retry-button; browser ภายนอก logout ทันที; ไม่ login ซ้ำอัตโนมัติ (กันวน)
// LINE-6c: getFriendship (กฎ 15 — timeout 3 วิ ล้มแล้วล็อกอินต่อ) ส่ง friend_flag ไปพร้อม id_token; เครื่องใช้ร่วม (13a) อยู่ใน server action
// LINE-6b: LINE ยังไม่มีบัญชี → server action สมัคร (13c) แล้วคืนปลายทาง (`line/complete` หรือหน้า login `line_error`) — ไปแบบเดียวกับสำเร็จ
// LINE-8a: `actor="affiliate"` = หน้า LINE ของ portal (LIFF ID เดียวกัน) — แลกที่ `/auth/affiliate/line` ลิงก์อีเมลไปหน้า login ของ portal
// LINE-7: `intent=link` → เชื่อม LINE กับ customer ที่ล็อกอินอยู่ (กฎ 10, 12c) ด้วย id_token + friend_flag แล้วกลับโปรไฟล์ (`line=linked`/`line_error=<code>`)
// LINE-8b: portal + `intent=link` → เชื่อมกับ affiliate ที่ล็อกอินอยู่ (`/affiliate/me/line` ด้วย `_affiliate_jwt` เดิม — ไม่ล็อกอินแทน/ไม่สลับ session,
// ไม่แตะ session ของร้าน) แล้วกลับ Profile ของ portal; หน้า (server) ตรวจ session ของ actor ก่อนโหลด LIFF

type Props = { countryCode: string; path: string[]; intent: string | null; returnTo: string | null; actor?: LineActor }

const ACTOR_PAGE = {
  customer: { exchange: loginWithLine, title: "เข้าสู่ระบบด้วย LINE", emailLogin: "/account", profile: "/account/profile" },
  affiliate: {
    exchange: loginAffiliateWithLine,
    title: "เข้าสู่ระบบแอฟฟิลิเอตด้วย LINE",
    emailLogin: "/affiliate/login",
    profile: "/affiliate/profile",
  },
} as const

type Failure = Extract<LineLoginFailure, "cancelled" | "failed" | "busy">
type Status = { state: "loading" } | { state: "error"; reason: Failure }

/** เครื่องหมายว่าเพิ่งส่งไป liff.login จากหน้านี้ — กลับมาแล้วยังไม่ล็อกอิน = ยกเลิก (ไม่ login ซ้ำ); หมดอายุ 10 นาที */
const LOGIN_ATTEMPT_KEY = "line-login-attempt"
const LOGIN_ATTEMPT_TTL_MS = 10 * 60 * 1000

const markLoginAttempt = () => sessionStorage.setItem(LOGIN_ATTEMPT_KEY, String(Date.now()))
const takeLoginAttempt = () => {
  const at = Number(sessionStorage.getItem(LOGIN_ATTEMPT_KEY))
  sessionStorage.removeItem(LOGIN_ATTEMPT_KEY)
  return Number.isFinite(at) && at > 0 && Date.now() - at < LOGIN_ATTEMPT_TTL_MS
}

const LineLogin = ({ countryCode, path, intent, returnTo, actor = "customer" }: Props) => {
  const page = ACTOR_PAGE[actor]
  const exchange = page.exchange
  const linking = intent === "link"
  const [status, setStatus] = useState<Status | null>(null)
  const liffRef = useRef<LiffClient | null>(null)
  const started = useRef(false)

  const fail = useCallback((reason: Failure) => {
    const liff = liffRef.current
    // 12g: ไม่ทิ้ง token ของ LINE ใน localStorage ของ browser ภายนอก
    if (liff && !liff.isInClient()) liff.logout()
    setStatus({ state: "error", reason })
  }, [])

  const login = useCallback((liff: LiffClient) => {
    markLoginAttempt()
    liff.login({ redirectUri: lineRedirectUri(window.location.href) })
  }, [])

  useEffect(() => {
    // StrictMode (dev) เรียก effect สองครั้ง — liff.login ต้องเกิดครั้งเดียว
    if (started.current) return
    started.current = true
    setStatus({ state: "loading" })

    const run = async () => {
      if (intent !== null && intent !== "login" && !linking) return fail("failed")

      const liff = await loadLiff()
      await liff.init({ liffId: process.env.NEXT_PUBLIC_LINE_LIFF_ID ?? "" })
      liffRef.current = liff

      const returnedWithError = new URL(window.location.href).searchParams.has("error")
      const attempted = takeLoginAttempt()
      if (returnedWithError) return fail("cancelled")
      if (!liff.isLoggedIn()) {
        if (attempted) return fail("cancelled")
        return login(liff)
      }

      const idToken = liff.getIDToken()
      if (!idToken) return fail("failed")

      const friendFlag = await readFriendFlag(liff)
      if (linking) {
        // ผลทั้งสำเร็จและล้มแสดงที่โปรไฟล์ — 12d/12g: ไม่ทิ้ง token ของ LINE ใน browser ภายนอกทั้งสองทาง
        const { redirectTo } = await linkLineAccount({ idToken, countryCode, friendFlag, actor })
        if (!liff.isInClient()) liff.logout()
        window.location.replace(redirectTo)
        return
      }
      const result = await exchange({ idToken, countryCode, path, returnTo, friendFlag })
      if (result.state === "error") return fail(result.reason)

      if (!liff.isInClient()) liff.logout()
      window.location.replace(result.redirectTo)
    }

    run().catch(() => fail("failed"))
  }, [countryCode, path, intent, returnTo, fail, login, exchange, linking, actor])

  const retry = () => {
    const liff = liffRef.current
    // ใน LINE app (หรือ SDK ยังไม่พร้อม) = โหลดหน้าใหม่; browser ภายนอก = logout แล้ว login ใหม่
    if (!liff || liff.isInClient()) {
      window.location.reload()
      return
    }
    setStatus({ state: "loading" })
    liff.logout()
    login(liff)
  }

  return (
    <div className="w-full max-w-sm flex flex-col items-center gap-6" data-testid="line-login-page">
      <h1 className="text-3xl font-semibold tracking-tight">{linking ? "เชื่อมบัญชี LINE" : page.title}</h1>
      {/* 12f: ปุ่ม/หน้า LINE ต้องมี JavaScript — ล็อกอินด้วยอีเมลยังใช้ได้ */}
      <noscript>
        <p className="text-center text-sm leading-6 text-foreground" data-testid="line-js-required">
          การเข้าสู่ระบบด้วย LINE ต้องเปิดใช้งานจาวาสคริปต์ในเบราว์เซอร์ กรุณาเปิดใช้งาน หรือเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน
        </p>
      </noscript>
      {status?.state === "loading" && (
        <p className="flex items-center gap-2 text-sm leading-6 text-foreground" data-testid="line-loading">
          <Spinner aria-label="กำลังโหลด" className="motion-reduce:animate-none" />
          {linking ? "กำลังเชื่อมบัญชี LINE..." : "กำลังเข้าสู่ระบบด้วย LINE..."}
        </p>
      )}
      {status?.state === "error" && (
        <>
          <div className="w-full" data-testid="line-login-error-wrapper" data-reason={status.reason}>
            <ErrorMessage error={LINE_LOGIN_MESSAGES[status.reason]} data-testid="line-login-error" />
          </div>
          <Button className="w-full" onClick={retry} data-testid="line-retry-button">
            ลองใหม่
          </Button>
        </>
      )}
      <Button asChild variant="link">
        {linking ? (
          <LocalizedClientLink href={page.profile} data-testid="line-back-to-profile">
            กลับไปหน้าโปรไฟล์
          </LocalizedClientLink>
        ) : (
          <LocalizedClientLink href={page.emailLogin} data-testid="line-email-login-link">
            เข้าสู่ระบบด้วยอีเมล
          </LocalizedClientLink>
        )}
      </Button>
    </div>
  )
}

export default LineLogin
