"use client"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import CartTotals from "@modules/common/components/cart-totals"
import Divider from "@modules/common/components/divider"
import DiscountCode from "@modules/checkout/components/discount-code"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import type { PublicPromotionCode } from "@lib/util/public-promotion"
import { checkoutStep } from "@lib/util/digital-checkout"
import { isShippingPending } from "@lib/util/shipping-pending"

type SummaryProps = {
  cart: HttpTypes.StoreCart
  /** EV-29b (spec 02 กฎข้อ 45): option ที่กรองแล้ว (`pendingShippingOptions`) — method ค้างที่ถูกกรองออกถือว่ายังไม่เลือก */
  shippingOptions?: { id: string }[]
  /** CORE-N32 (spec 01 กฎข้อ 214a): โค้ดสาธารณะของหน้า → `DiscountCode` */
  publicCodes?: PublicPromotionCode[]
  /** CORE-N33 (spec 01 กฎข้อ 215a): line id → หน่วยราคาแฟลช → `DiscountCode` (เตือนก่อนใช้โค้ด) */
  flashUnits?: Record<string, number>
  /** CORE-N34 (spec 01 กฎข้อ 219b): code ที่รอใช้ → notice ใน `DiscountCode` */
  pendingPromo?: string
}

const Summary = ({ cart, shippingOptions, publicCodes, flashUnits, pendingPromo }: SummaryProps) => {
  const step = checkoutStep(cart)

  return (
    <div className="flex flex-col gap-y-4">
      <h2
        className="font-semibold text-[2rem] leading-[2.75rem]"
        data-testid="cart-summary-title"
      >
        สรุปคำสั่งซื้อ
      </h2>
      <DiscountCode cart={cart} publicCodes={publicCodes} flashUnits={flashUnits} pendingPromo={pendingPromo} />
      <Divider />
      <CartTotals totals={cart} shippingPending={isShippingPending(cart, shippingOptions)} />
      <LocalizedClientLink
        href={"/checkout?step=" + step}
        className={cn(buttonVariants(), "w-full")}
        data-testid="checkout-button"
      >
        ไปชำระเงิน
      </LocalizedClientLink>
    </div>
  )
}

export default Summary
