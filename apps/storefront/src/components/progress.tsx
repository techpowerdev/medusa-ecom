import * as React from "react"

import { Progress as UiProgress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

// GB-N32 (spec 04 กฎ 88): แถบความคืบหน้าของกลุ่ม (`/g/` และแถวหน้ารายการกลุ่ม) = Progress ของ shadcn (src/components/ui/progress.tsx ตรงผล CLI)
// ของ CLI ไม่ส่ง `value` ถึง Root ของ Radix → ไม่มี aria-valuenow; wrapper ส่ง `aria-valuenow` เอง (prop ของเราทับค่าของ Radix — ลำดับ spread ของ Radix 1.2)
// สีพื้นคง `bg-muted` เดิมของหน้า (ของ CLI เป็น bg-primary/20 — tailwind-merge ของ `cn` ตัดตัวเดิม); ห้ามส่ง utility ขนาดฟอนต์ของ globals.css (spec 09 กฎ 2)
function Progress({ value, className, ...props }: React.ComponentProps<typeof UiProgress> & { value: number }) {
  return <UiProgress value={value} aria-valuenow={value} className={cn("bg-muted", className)} {...props} />
}

export { Progress }
