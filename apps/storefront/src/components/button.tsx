import * as React from "react"

import { Button as ShadcnButton } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

// SFUI-7 (spec 09 กฎ 3, 20): Button ของ shadcn + `isLoading` ของ shim เดิม — ระหว่างส่งแสดง "กำลังดำเนินการ..." และ disabled
// SFUI-26j (กฎ 105): ระหว่างส่งมี Spinner ของ shadcn นำหน้าข้อความ (ตัวอย่าง docs: `data-icon="inline-start"`) + aria-label ไทย
// ตอน loading ไม่ใช้ asChild (Slot ต้องการลูกเป็น element ตัวเดียว ใช้กับข้อความไม่ได้) จึง render เป็น <button> เสมอ
function Button({
  isLoading = false,
  asChild,
  disabled,
  children,
  ...props
}: React.ComponentProps<typeof ShadcnButton> & { isLoading?: boolean }) {
  return (
    <ShadcnButton asChild={asChild && !isLoading} disabled={disabled || isLoading} {...props}>
      {isLoading ? (
        <>
          <Spinner data-icon="inline-start" aria-label="กำลังโหลด" />
          กำลังดำเนินการ...
        </>
      ) : (
        children
      )}
    </ShadcnButton>
  )
}

export { Button }
