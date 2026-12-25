import { LayoutWidgets, withWidgetFirst } from "./widget-layout"

// PAY-10 (spec 06 กฎข้อ 12, qa #471 D-2): widget ต่อท้ายคอลัมน์หลักของหน้า order (ใต้ Payments) → ตั้ง default layout ของ zone ให้ขึ้นก่อน
export const ORDER_DETAILS_LAYOUT_ZONE = "order.details"
// `widget:` + `id` ใน defineWidgetConfig ของ src/admin/widgets/order-refund-blocked.tsx
export const REFUND_BLOCKED_WIDGET_LAYOUT_KEY = "widget:order-refund-blocked"

/** widgets ของ default layout ที่ใส่ widget ไว้บนสุด; null = แอดมินกำหนดตำแหน่งของ widget นี้ไว้แล้ว (ไม่ทับ) */
export function withRefundBlockedWidgetFirst(widgets: LayoutWidgets | undefined | null): LayoutWidgets | null {
  return withWidgetFirst(widgets, REFUND_BLOCKED_WIDGET_LAYOUT_KEY)
}
