import { getOrderFlashAllocations } from "@lib/data/flash-sales"
import { retrieveOrder } from "@lib/data/orders"
import { flashUnitsByLine, mayHaveFlashAllocation } from "@lib/util/flash-sale"
import { PricedPromotion } from "@lib/util/price-breakdown"
import OrderCompletedTemplate from "@modules/order/templates/order-completed-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ id: string }>
}
export const metadata: Metadata = {
  title: "สั่งซื้อสำเร็จ",
  description: "ขอบคุณสำหรับการสั่งซื้อ",
}

export default async function OrderConfirmedPage(props: Props) {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    return notFound()
  }

  // FS-34 (spec 03 กฎข้อ 39): แถวแยกราคา flash/ปกติ — ขอ allocation เฉพาะ order ที่อาจมี line flash (ล้ม → แถวแบบเดิม)
  const allocation = mayHaveFlashAllocation(order.items ?? [], (order as { promotions?: PricedPromotion[] | null }).promotions) ? await getOrderFlashAllocations(order.id) : null

  return <OrderCompletedTemplate order={order} flashUnits={flashUnitsByLine(allocation)} />
}
