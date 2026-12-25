import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { useMemo } from "react"
import { orderPreview } from "@lib/util/order-preview"

import Thumbnail from "@modules/products/components/thumbnail"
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

  const { shown, moreCount } = orderPreview(order.items)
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
      <div className="grid grid-cols-2 small:grid-cols-4 gap-4 my-4">
        {shown.map((i) => {
          return (
            <div
              key={i.id}
              className="flex flex-col gap-y-2"
              data-testid="order-item"
            >
              <Thumbnail thumbnail={i.thumbnail} images={[]} size="full" />
              <div className="flex items-center text-xs leading-5 font-normal text-foreground">
                <span
                  className="text-foreground font-semibold"
                  data-testid="item-title"
                >
                  {i.title}
                </span>
                <span className="ml-2">x</span>
                <span data-testid="item-quantity">{i.quantity}</span>
              </div>
            </div>
          )
        })}
        {moreCount > 0 && (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <span className="text-xs leading-5 font-normal text-foreground">
              + <span data-testid="order-card-more-count">{moreCount}</span>
            </span>
            <span className="text-xs leading-5 font-normal text-foreground">รายการ</span>
          </div>
        )}
      </div>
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
