import { getOrderFlashAllocations } from "@lib/data/flash-sales"
import { retrieveGroupBuyOrder } from "@lib/data/group-buy"
import { retrieveOrder } from "@lib/data/orders"
import { retrieveReturnWindowDays } from "@lib/data/returns"
import { flashUnitsByLine, mayHaveFlashAllocation } from "@lib/util/flash-sale"
import { PricedPromotion } from "@lib/util/price-breakdown"
import { canRequestReturn } from "@lib/util/return-request"
import OrderDetailsTemplate from "@modules/order/templates/order-details-template"
import { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

type Props = {
  params: Promise<{ countryCode: string; id: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  // GB-34 (spec 04 กฎข้อ 60c): ไม่พบ → metadata ทั่วไป ให้ page เป็นผู้ redirect/404 (ไม่ยิง GB-8 ซ้ำ)
  if (!order) {
    return { title: "คำสั่งซื้อ" }
  }

  return {
    title: `คำสั่งซื้อ #${order.display_id}`,
    description: `ดูรายละเอียดคำสั่งซื้อของคุณ`,
  }
}

export default async function OrderDetailPage(props: Props) {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    // GB-34 (spec 04 กฎข้อ 60b): draft order ของกลุ่มไม่อยู่ใน store orders → GB-8 ตรวจว่าเป็นของลูกค้า แล้วพาไปหน้าจ่ายเงิน
    const draft = await retrieveGroupBuyOrder(params.id).catch(() => null)
    if (draft) {
      redirect(`/${params.countryCode}/account/orders/${params.id}/pay`)
    }
    notFound()
  }

  // CORE-20: ปุ่มขอคืนสินค้าเฉพาะ order ที่ส่งแล้วและยังอยู่ใน return_window_days ของ region ของ order
  // FS-34 (spec 03 กฎข้อ 39): แถวแยกราคา flash/ปกติ — ขอ allocation เฉพาะ order ที่อาจมี line flash (ล้ม → แถวแบบเดิม)
  const [returnWindowDays, allocation] = await Promise.all([
    retrieveReturnWindowDays(order.region_id),
    mayHaveFlashAllocation(order.items ?? [], (order as { promotions?: PricedPromotion[] | null }).promotions) ? getOrderFlashAllocations(order.id) : null,
  ])
  const canReturn = canRequestReturn(order, returnWindowDays)

  return <OrderDetailsTemplate order={order} canReturn={canReturn} flashUnits={flashUnitsByLine(allocation)} />
}
