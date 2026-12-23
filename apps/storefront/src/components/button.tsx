import * as React from "react"

import { Button as ShadcnButton } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

// SFUI-7 (spec 09 กฎ 3, 20): Button ของ shadcn + `isLoading` ของ shim เดิม — ระหว่างส่งแสดง "กำลังดำเนินการ..." และ disabled
// SFUI-26j (กฎ 105): ระหว่างส่งมี Spinner ของ shadcn นำหน้าข้อความ (ตัวอย่าง docs: `data-icon="inline-start"`) + aria-label ไทย
// SFUI-N1 (กฎ 115a–b): Spinner ในปุ่มเป็นของตกแต่ง (aria-hidden — ชื่อปุ่ม = ข้อความ ไม่มี role=status ซ้อน) และหยุดหมุนเมื่อ reduce motion
// ตอน loading ไม่ใช้ asChild (Slot ต้องการลูกเป็น element ตัวเดียว ใช้กับข้อความไม่ได้) จึง render เป็น <button> เสมอ
// SFUI-N4 (กฎ 118a): ที่เดียวที่ตัดสิน aria-busy — `isLoading`/`busy` (ปุ่มที่คง children เอง เช่น spinner เป็น icon) → aria-busy="true" + disabled;
// aria-busy ของผู้เรียก OR ด้วย (Booleanish: นับเฉพาะ true/"true"); ไม่ busy → undefined (ไม่ render aria-busy="false")
function Button({
  isLoading = false,
  busy = false,
  asChild,
  disabled,
  children,
  "aria-busy": ariaBusy,
  ...props
}: React.ComponentProps<typeof ShadcnButton> & { isLoading?: boolean; busy?: boolean }) {
  const isBusy = isLoading || busy || ariaBusy === true || ariaBusy === "true"
  return (
    <ShadcnButton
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
