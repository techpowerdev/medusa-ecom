"use client"

import { useSyncExternalStore } from "react"

const noopSubscribe = () => () => {}

/**
 * AF-28 (spec 05 กฎ 52a): ข้อความลิงก์แนะนำเริ่มต้นของ Profile — `href` เป็น path (`/<countryCode>/r/<code>`) หรือ absolute
 * (ตั้ง NEXT_PUBLIC_BASE_URL); path แปลงเป็น absolute ด้วย origin ของหน้าใน browser แบบเดียวกับ ShareLinkButton
 * → ข้อความ = ค่าที่ปุ่มคัดลอก (SSR แสดง href ก่อน แล้ว hydrate เป็น absolute — useSyncExternalStore ไม่ทำให้ hydration mismatch)
 */
export default function DefaultLink({ href }: { href: string }) {
  const link = useSyncExternalStore(
    noopSubscribe,
    () => new URL(href, window.location.origin).toString(),
    () => href
  )

  return (
    <p className="break-all" data-testid="affiliate-default-link">
      {link}
    </p>
  )
}
