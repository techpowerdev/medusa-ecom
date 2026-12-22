"use client"

import { useLayoutEffect, useRef } from "react"

/**
 * CORE-N5 (spec 01 กฎข้อ 186): login/สมัครสำเร็จด้วยฟอร์ม JS แล้ว layout สลับเป็น dashboard โดยไม่ navigate (Next ไม่ scroll ให้)
 * — ฟอร์มถูก unmount ขณะ action ยัง pending (ล้ม/ต้องยืนยันอีเมล = ฟอร์มยังอยู่) → scroll ขึ้นบนสุดครั้งเดียวใน cleanup ของ
 * `useLayoutEffect` ซึ่งทำงานใน commit เดียวกับที่ dashboard ถูกใส่ (ก่อน paint — ไม่แวบที่ตำแหน่งเดิม); ทาง redirect/ไม่มี JS = โหลดหน้าใหม่อยู่แล้ว
 */
export function useScrollTopOnAuthSwap(isPending: boolean) {
  const pendingRef = useRef(isPending)
  useLayoutEffect(() => {
    pendingRef.current = isPending
  }, [isPending])
  useLayoutEffect(
    () => () => {
      if (pendingRef.current) window.scrollTo(0, 0)
    },
    []
  )
}
