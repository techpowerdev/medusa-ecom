import type { LayoutWidgetPreference } from "@medusajs/framework/types"

// PAY-10 + CORE-N28: dashboard 2.23.1 ทิ้ง suffix `.before` ของ zone แล้ววาง widget ต่อท้ายคอลัมน์หลักของ LayoutComposer —
// ตำแหน่งปรับได้ทางเดียวที่ Medusa รองรับคือ layout configuration ของ zone (ปุ่ม "Customize layout"; system default ใช้กับแอดมิน
// ที่ยังไม่บันทึก layout ของตัวเอง) — entry ที่ไม่มี order = 0 จึงใช้ -1 ให้ขึ้นก่อน
export type LayoutWidgets = Record<string, LayoutWidgetPreference>

/** widgets ของ default layout ที่ใส่ `key` (`widget:<id>`) ไว้บนสุด; null = แอดมินกำหนดตำแหน่งของ widget นี้ไว้แล้ว (ไม่ทับ) */
export function withWidgetFirst(widgets: LayoutWidgets | undefined | null, key: string): LayoutWidgets | null {
  if (widgets?.[key]) {
    return null
  }
  return { ...widgets, [key]: { order: -1 } }
}
