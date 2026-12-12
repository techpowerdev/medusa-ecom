"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { loginWithLine } from "@lib/data/line-auth"
import { type LiffClient, loadLiff, readFriendFlag } from "@lib/line/liff-client"
import { lineRedirectUri } from "@lib/util/line-login"
import { LINE_LOGIN_MESSAGES, type LineLoginFailure } from "@lib/util/line-login-messages"
import ErrorMessage from "@modules/checkout/components/error-message"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// LINE-6a (spec 11 กฎ 12b–12e, 12g; ADR-048 D5/D7): หน้า LINE ร้าน — LIFF SDK อย่างเดียวทั้งบน browser ภายนอกและใน LINE app
// 12b init → ยังไม่ล็อกอิน (browser ภายนอก) → liff.login({ redirectUri: URL ของหน้านี้ }) ครั้งเดียว; กลับมายังไม่ล็อกอิน/มี `error` → 12g
// 12c getIDToken → server action แลกเป็น session; 12d สำเร็จ → liff.logout (browser ภายนอก) แล้วไปปลายทาง (12e — server ตัดสิน)
// 12g ล้ม → line-login-error + line-retry-button; browser ภายนอก logout ทันที; ไม่ login ซ้ำอัตโนมัติ (กันวน)
// LINE-6c: getFriendship (กฎ 15 — timeout 3 วิ ล้มแล้วล็อกอินต่อ) ส่ง friend_flag ไปพร้อม id_token; เครื่องใช้ร่วม (13a) อยู่ใน server action
// สมัครด้วย LINE (13c) เป็นของ LINE-6b

type Props = { countryCode: string; path: string[]; intent: string | null; returnTo: string | null }

type Failure = LineLoginFailure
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

const LineLogin = ({ countryCode, path, intent, returnTo }: Props) => {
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
      // intent=link เป็นของ LINE-7 — หน้านี้ทำเฉพาะล็อกอิน
      if (intent !== null && intent !== "login") return fail("failed")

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
      const result = await loginWithLine({ idToken, countryCode, path, returnTo, friendFlag })
      if (result.state === "error") return fail(result.reason)

      if (!liff.isInClient()) liff.logout()
      window.location.replace(result.redirectTo)
    }

    run().catch(() => fail("failed"))
  }, [countryCode, path, intent, returnTo, fail, login])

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
      <h1 className="text-3xl font-semibold tracking-tight">เข้าสู่ระบบด้วย LINE</h1>
      {/* 12f: ปุ่ม/หน้า LINE ต้องมี JavaScript — ล็อกอินด้วยอีเมลยังใช้ได้ */}
      <noscript>
        <p className="text-center text-sm leading-6 text-foreground" data-testid="line-js-required">
          การเข้าสู่ระบบด้วย LINE ต้องเปิดใช้งานจาวาสคริปต์ในเบราว์เซอร์ กรุณาเปิดใช้งาน หรือเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน
        </p>
      </noscript>
      {status?.state === "loading" && (
        <p className="flex items-center gap-2 text-sm leading-6 text-foreground" data-testid="line-loading">
          <Spinner aria-label="กำลังโหลด" />
          กำลังเข้าสู่ระบบด้วย LINE...
        </p>
      )}
      {status?.state === "error" && (
        <>
          <div className="w-full" data-testid="line-login-error-wrapper" data-reason={status.reason}>
            <ErrorMessage error={LINE_LOGIN_MESSAGES[status.reason]} data-testid="line-login-error" />
          </div>
          {/* no_account: ลองใหม่ได้ผลเดิมจนกว่าจะมีทางสมัครด้วย LINE (LINE-6b) — เหลือลิงก์เข้าสู่ระบบด้วยอีเมล */}
          {status.reason !== "no_account" && (
            <Button className="w-full" onClick={retry} data-testid="line-retry-button">
              ลองใหม่
            </Button>
          )}
        </>
      )}
      <Button asChild variant="link">
        <LocalizedClientLink href="/account" data-testid="line-email-login-link">
          เข้าสู่ระบบด้วยอีเมล
        </LocalizedClientLink>
      </Button>
    </div>
  )
}

export default LineLogin
