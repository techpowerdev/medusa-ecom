import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { useMemo } from "react"

import OrderItemsPreview from "@modules/common/components/order-items-preview"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { convertToLocale } from "@lib/util/money"
import { formatDate } from "@lib/util/date"
import { orderStatusLabel } from "@lib/util/order-status"
import { HttpTypes } from "@medusajs/types"

type OrderCardProps = {
  order: HttpTypes.StoreOrder
}

const OrderCard = ({ order }: OrderCardProps) => {
  const numberOfLines = useMemo(() => {
    return (
      order.items?.reduce((acc, item) => {
        return acc + item.quantity
      }, 0) ?? 0
    )
  }, [order])

  // order ของกลุ่มมี metadata นี้ตั้งแต่สร้าง draft order (GB-3) — มากับ response ของ list อยู่แล้ว ไม่ query เพิ่ม
  const membershipId = order.metadata?.group_buy_membership_id
  const isGroupBuyOrder = typeof membershipId === "string" && membershipId !== ""

  return (
    <div className="bg-white flex flex-col" data-testid="order-card">
      {/* CORE-N20 (spec 01 กฎข้อ 200c): สถานะ order — ยกเลิก = destructive, อื่นๆ = secondary */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        {/* GB-N10 (spec 04 กฎข้อ 63d): ป้าย "ซื้อกลุ่ม" อยู่ข้างเลข order (flex ย่อยฝั่งซ้าย) — badge สถานะยังชิดขวา */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="uppercase text-base leading-6 font-semibold">
            #<span data-testid="order-display-id">{order.display_id}</span>
          </div>
          {isGroupBuyOrder && (
            <Badge variant="outline" data-testid="order-card-group-buy">
              ซื้อกลุ่ม
            </Badge>
          )}
        </div>
        <Badge
          variant={order.status === "canceled" ? "destructive" : "secondary"}
          data-testid="order-card-status"
        >
          {orderStatusLabel(order)}
        </Badge>
      </div>
      <div className="flex items-center divide-x divide-gray-200 text-xs leading-5 font-normal text-foreground">
        <span className="pr-2" data-testid="order-created-at">
          {formatDate(order.created_at)}
        </span>
        <span className="px-2" data-testid="order-amount">
          {convertToLocale({
            amount: order.total,
            currency_code: order.currency_code,
          })}
        </span>
        <span className="pl-2">{`${numberOfLines} ชิ้น`}</span>
      </div>
      {/* CORE-N27 (spec 01 กฎข้อ 207): รูปสินค้า 64px แทน Thumbnail size="full" (aspect 9/16) */}
      <OrderItemsPreview items={order.items} />
      <div className="flex justify-end">
        <LocalizedClientLink
          href={`/account/orders/details/${order.id}`}
          className={buttonVariants({ variant: "outline" })}
          data-testid="order-details-link"
        >
          ดูรายละเอียด
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default OrderCard
