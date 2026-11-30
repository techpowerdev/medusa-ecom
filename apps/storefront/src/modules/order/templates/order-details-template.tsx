"use client"

import { Button } from "@/components/ui/button"
import { HttpTypes } from "@medusajs/types"
import CartTotals from "@modules/common/components/cart-totals"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import { X } from "lucide-react"
import React from "react"

type OrderDetailsTemplateProps = {
  order: HttpTypes.StoreOrder
  canReturn?: boolean
  /** FS-34 (spec 03 กฎข้อ 39): order item id → หน่วยราคา flash */
  flashUnits?: Record<string, number>
}

const OrderDetailsTemplate: React.FC<OrderDetailsTemplateProps> = ({
  order,
  canReturn = false,
  flashUnits,
}) => {
  return (
    <div className="flex flex-col justify-center gap-y-4">
      {/* SFUI-25b (spec 09 กฎ 92): < small หัวข้อและลิงก์คนละบรรทัด แต่ละอันบรรทัดเดียว; ≥ small แถวเดียวเดิม */}
      <div className="flex flex-col items-start gap-2 small:flex-row small:items-center small:justify-between">
        <h1 className="text-3xl font-semibold tracking-tight" data-testid="order-details-heading">
          รายละเอียดคำสั่งซื้อ
        </h1>
        <LocalizedClientLink
          href="/account/orders"
          className="flex gap-2 items-center whitespace-nowrap text-muted-foreground hover:text-foreground"
          data-testid="back-to-overview-button"
        >
          <X className="size-[15px]" /> กลับไปหน้าคำสั่งซื้อ
        </LocalizedClientLink>
      </div>
      <div
        className="flex flex-col gap-4 h-full bg-white w-full"
        data-testid="order-details-container"
      >
        <OrderDetails order={order} showStatus />
        <Items order={order} flashUnits={flashUnits} />
        {canReturn && (
          // SFUI-19b (spec 09 กฎ 60): ลิงก์ navigation หน้าตาปุ่ม = Button asChild ครอบลิงก์ (focus ที่ <a> ตัวเดียว)
          <Button asChild variant="outline" className="self-start">
            <LocalizedClientLink
              href={`/account/orders/details/${order.id}/return`}
              data-testid="order-return-button"
            >
              ขอคืนสินค้า
            </LocalizedClientLink>
          </Button>
        )}
        <ShippingDetails order={order} />
        {/* SFUI-24a (spec 01 กฎข้อ 158): สรุปยอดตัวเดียวกับ cart/checkout/order-completed (แทน order-summary ของ starter) */}
        <div data-testid="order-summary">
          <h2 className="text-sm leading-6 font-semibold mb-2">สรุปคำสั่งซื้อ</h2>
          <CartTotals totals={order} />
        </div>
        <Help />
      </div>
    </div>
  )
}

export default OrderDetailsTemplate
