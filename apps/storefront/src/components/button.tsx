"use client"

import * as React from "react"
import { cn } from "cn"

import { Button as ShadcnButton } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

// SFUI-7 (spec 09 กฎ 3, 20): Button ของ shadcn + `isLoading` ของ shim เดิม — ระหว่างส่งแสดง "กำลังดำเนินการ..." และ disabled
// SFUI-26j (กฎ 105): ระหว่างส่งมี Spinner ของ shadcn นำหน้าข้อความ (ตัวอย่าง docs: `data-icon="inline-start"`) + aria-label ไทย
// SFUI-N1 (กฎ 115a–b): Spinner ในปุ่มเป็นของตกแต่ง (aria-hidden — ชื่อปุ่ม = ข้อความ ไม่มี role=status ซ้อน) และหยุดหมุนเมื่อ reduce motion
// ตอน loading ไม่ใช้ asChild (Slot ต้องการลูกเป็น element ตัวเดียว ใช้กับข้อความไม่ได้) จึง render เป็น <button> เสมอ
// SFUI-N4 (กฎ 118a): ที่เดียวที่ตัดสิน aria-busy — `isLoading`/`busy` (ปุ่มที่คง children เอง เช่น spinner เป็น icon) → aria-busy="true" + disabled;
// aria-busy ของผู้เรียก OR ด้วย (Booleanish: นับเฉพาะ true/"true"); ไม่ busy → undefined (ไม่ render aria-busy="false")
// SFUI-N13 (กฎ 127, Q-R69-1 = ข): คง disabled ระหว่าง busy แต่จำว่าปุ่มถือ focus ตอนเริ่ม busy (layout effect — หลัง commit ก่อน browser
// ทำ focus fixup ของ element ที่ disabled ในรอบ render ถัดไป) แล้วเมื่อ busy จบคืน focus ให้ปุ่ม เฉพาะเมื่อปุ่มยังอยู่ใน DOM, ผู้เรียกไม่ disabled
// และ focus ยังหลุดอยู่ (body/null) — ผู้ใช้ย้ายไปที่อื่นแล้วไม่ดึงกลับ; unmount ระหว่าง busy ไม่ทำอะไร
// SFUI-N18 (กฎ 134): แทน `transition-all` ของ shadcn ด้วยรายการ property ที่ไม่รวม layout (สีชุดเดียวกับ `transition-colors` ของ Tailwind
// + box-shadow ของ ring + opacity ของ disabled) — เดิม padding `has-[>svg]:px-3` ตอนมี Spinner ค่อยๆ กลับค่าปกติ 150ms หลังจบ loading (ปุ่มกว้างขึ้นแบบ animate — CORE-N37)
// ผ่าน `cn` (package `cn` ของ shadcn — ADR-030 ข้อ 3; แทน clsx + tailwind-merge, merge class กลุ่มเดียวกัน) จึงทับ `transition-all` ของ `ui/button` ได้
// และ transition ที่ผู้เรียกส่งใน className ยังชนะ (SFUI-N21 กฎ 135c: เดิม comment เรียกว่า tailwind-merge)
const TRANSITION = "transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,box-shadow,opacity]"

// ใช้ hook จึงเป็น client component ("use client") — server component ที่ใช้ wrapper ส่งได้แค่ props ที่ serialize ได้ (ไม่มี handler อยู่แล้ว)
function Button({
  isLoading = false,
  busy = false,
  asChild,
  disabled,
  children,
  className,
  ref,
  "aria-busy": ariaBusy,
  ...props
}: React.ComponentProps<typeof ShadcnButton> & { isLoading?: boolean; busy?: boolean }) {
  const isBusy = isLoading || busy || ariaBusy === true || ariaBusy === "true"
  const locked = isLoading || busy
  const node = React.useRef<HTMLButtonElement | null>(null)
  const state = React.useRef({ locked: false, hadFocus: false })
  const setRef = React.useCallback(
    (el: HTMLButtonElement | null) => {
      node.current = el
      if (typeof ref === "function") ref(el)
      else if (ref) ref.current = el
    },
    [ref]
  )

  React.useLayoutEffect(() => {
    const s = state.current
    if (locked === s.locked) return
    s.locked = locked
    const el = node.current
    if (locked) {
      s.hadFocus = el !== null && document.activeElement === el
      return
    }
    const restore = s.hadFocus && !disabled && el?.isConnected
    s.hadFocus = false
    const active = document.activeElement
    if (restore && (active === null || active === document.body)) el.focus({ preventScroll: true })
  }, [locked, disabled])

  return (
    <ShadcnButton
      ref={setRef}
      className={cn(TRANSITION, className)}
      asChild={asChild && !isLoading}
      disabled={disabled || isLoading || busy}
      aria-busy={isBusy ? true : undefined}
      {...props}
    >
      {isLoading ? (
        <>
          <Spinner data-icon="inline-start" aria-label="กำลังโหลด" aria-hidden="true" className="motion-reduce:animate-none" />
          กำลังดำเนินการ...
        </>
      ) : (
        children
      )}
    </ShadcnButton>
  )
}

export { Button }
