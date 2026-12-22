"use client"

import { useEffect, useState, useSyncExternalStore } from "react"

import { Spinner } from "@/components/ui/spinner"
import { isLineLoginEnabled } from "@lib/util/line-login"

// LINE-6c (spec 11 กฎ 12a, 12h; ADR-048 D4): LIFF app มี endpoint `/th` ตัวเดียว — deep link `https://liff.line.me/<id>/line[/<path>]`
// หรือ `/affiliate/line[/<path>]` เปิด `/th?liff.state=<path>` ก่อน → component นี้ import SDK (ผ่าน liff-client) เฉพาะเมื่อ URL มี `liff.state`
// แล้วเรียก `liff.init` อย่างเดียว ให้ SDK พาไปหน้า LINE (หน้านั้น init อีกครั้งแล้วล็อกอิน — กฎ 12b)
// หน้า `/[cc]` เป็น static (force-static) จึงอ่าน query ฝั่ง client (server snapshot = ไม่มี); ไม่มี `liff.state` → ไม่ render และไม่โหลด SDK
const LIFF_STATE_PARAM = "liff.state"

const subscribe = () => () => {}
const hasLiffState = () => isLineLoginEnabled() && new URLSearchParams(window.location.search).has(LIFF_STATE_PARAM)

const LiffStateRedirect = () => {
  const requested = useSyncExternalStore(subscribe, hasLiffState, () => false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!requested) return
    import("@lib/line/liff-client")
      .then(({ loadLiff }) => loadLiff())
      .then((liff) => liff.init({ liffId: process.env.NEXT_PUBLIC_LINE_LIFF_ID ?? "" }))
      // init ที่พาไปหน้าอื่นไม่ resolve; resolve = SDK ไม่ redirect (เช่น liff.state ชี้หน้านี้เอง) หรือ SDK ล้ม → หน้าแรกปกติ
      .then(() => setDone(true))
      .catch(() => setDone(true))
  }, [requested])

  if (!requested || done) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background"
      data-testid="liff-state-redirect"
    >
      <p className="flex items-center gap-2 text-sm leading-6 text-foreground" data-testid="line-loading">
        <Spinner aria-label="กำลังโหลด" className="motion-reduce:animate-none" />
        กำลังเปิดหน้า LINE...
      </p>
    </div>
  )
}

export default LiffStateRedirect
