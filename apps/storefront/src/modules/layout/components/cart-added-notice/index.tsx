"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { CART_ADDED, CART_ADDED_NOTICE, LOGIN_NOTICE_PARAM } from "@lib/util/login-notice"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

/**
 * CORE-104 (spec 01 กฎข้อ 165d, AC-209 — owner 2026-12-01): login แล้วสินค้าที่กดค้างไว้ถูกเพิ่มลงตะกร้า → กลับหน้าที่กดพร้อม
 * `notice=cart_added` (allow-list ค่าเดียว — ไม่ render ค่าจาก URL) แจ้งว่าเพิ่มแล้ว + ลิงก์ไปตะกร้า จากนั้นลบ `notice` ออกจาก URL
 * (replaceState ไม่เพิ่ม history — URL กลับเป็นหน้าเดิมตรงตัว, reload ไม่แจ้งซ้ำ) ข้อความอยู่จนเปลี่ยนหน้า
 * ข้อความนี้แทน cart dropdown ไม่ได้อย่างเดียว (dropdown ซ่อนบนจอเล็ก) — ยิง `notifyCartUpdated` ให้ dropdown อ่าน cart ใหม่เหมือนกดเพิ่มลงตะกร้าตอน login อยู่
 * ต้องใช้ JS — หน้าสินค้าเป็น static (no-JS คงไป `/cart`)
 */
export default function CartAddedNotice() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [shownOn, setShownOn] = useState<string | null>(null)

  // เปลี่ยนหน้า → เลิกแจ้ง (กลับมาหน้าเดิมภายหลังไม่แจ้งซ้ำ)
  useEffect(() => {
    setShownOn((current) => (current === pathname ? current : null))
  }, [pathname])

  useEffect(() => {
    if (searchParams.get(LOGIN_NOTICE_PARAM) !== CART_ADDED) {
      return
    }
    setShownOn(pathname)
    const rest = new URLSearchParams(searchParams.toString())
    rest.delete(LOGIN_NOTICE_PARAM)
    window.history.replaceState(null, "", rest.size ? `${pathname}?${rest}` : pathname)
    // ตะกร้าใน nav (CartDropdown) ยังถือ cart ของหน้า login (ว่าง) — event เดิมของการเพิ่มลงตะกร้าให้อ่านใหม่ (จำนวน + เปิด dropdown เอง)
    notifyCartUpdated()
  }, [pathname, searchParams])

  if (shownOn !== pathname) {
    return null
  }

  return (
    <div className="content-container pt-4">
      <Alert role="status" data-testid="cart-added-notice">
        <AlertDescription className="text-foreground">
          <p>
            {CART_ADDED_NOTICE}{" "}
            <LocalizedClientLink href="/cart" className="underline" data-testid="cart-added-notice-link">
              ดูตะกร้า
            </LocalizedClientLink>
          </p>
        </AlertDescription>
      </Alert>
    </div>
  )
}
