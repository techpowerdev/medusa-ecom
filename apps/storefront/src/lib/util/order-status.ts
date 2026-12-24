import { HttpTypes } from "@medusajs/types"

// สถานะจาก Medusa (enum) → ข้อความไทย; ค่าที่ไม่รู้จักแสดงตามที่ได้รับ
const STATUS_LABELS: Record<string, string> = {
  not_fulfilled: "ยังไม่จัดเตรียม",
  partially_fulfilled: "จัดเตรียมบางส่วน",
  fulfilled: "จัดเตรียมแล้ว",
  partially_shipped: "จัดส่งบางส่วน",
  shipped: "จัดส่งแล้ว",
  partially_delivered: "ส่งถึงบางส่วน",
  delivered: "ส่งถึงแล้ว",
  not_paid: "ยังไม่ชำระ",
  awaiting: "รอชำระเงิน",
  authorized: "อนุมัติการชำระแล้ว",
  partially_authorized: "อนุมัติการชำระบางส่วน",
  captured: "ชำระแล้ว",
  partially_captured: "ชำระบางส่วน",
  partially_refunded: "คืนเงินบางส่วน",
  refunded: "คืนเงินแล้ว",
  requires_action: "ต้องดำเนินการเพิ่มเติม",
  canceled: "ยกเลิกแล้ว",
}

const label = (status: string) => STATUS_LABELS[status] ?? status

type StatusFields = Pick<HttpTypes.StoreOrder, "status" | "fulfillment_status">

/** CORE-N20 (spec 01 กฎข้อ 200a): order ที่ยกเลิก → "ยกเลิกแล้ว"; นอกนั้นตาม `fulfillment_status` */
export const orderStatusLabel = (order: StatusFields) =>
  order.status === "canceled" ? STATUS_LABELS.canceled : label(order.fulfillment_status)

export const paymentStatusLabel = (order: Pick<HttpTypes.StoreOrder, "payment_status">) =>
  label(order.payment_status)
