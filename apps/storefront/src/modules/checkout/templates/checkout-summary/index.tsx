import ItemsPreviewTemplate from "@modules/cart/templates/preview"
import DiscountCode from "@modules/checkout/components/discount-code"
import CartTotals from "@modules/common/components/cart-totals"
import Divider from "@modules/common/components/divider"
import { HttpTypes } from "@medusajs/types"
import { isShippingPending } from "@lib/util/shipping-pending"

const CheckoutSummary = ({
  cart,
  flashUnits,
  shippingOptions,
}: {
  cart: HttpTypes.StoreCart
  /** EV-29b (spec 02 กฎข้อ 45): option ที่กรองแล้ว (`pendingShippingOptions`) — method ค้างที่ถูกกรองออกถือว่ายังไม่เลือก */
  shippingOptions?: { id: string }[]
  /** FS-34 (spec 03 กฎข้อ 39): line id → หน่วยราคา flash */
  flashUnits?: Record<string, number>
}) => {
  return (
    <div className="sticky top-0 flex flex-col-reverse small:flex-col gap-y-8 py-8 small:py-0 ">
      <div className="w-full bg-white flex flex-col">
        <Divider className="my-6 small:hidden" />
        <h2
          className="text-2xl font-semibold flex flex-row items-baseline"
          data-testid="checkout-summary-heading"
        >
          สินค้าในตะกร้า
        </h2>
        <Divider className="my-6" />
        <CartTotals totals={cart} shippingPending={isShippingPending(cart, shippingOptions)} />
        <ItemsPreviewTemplate cart={cart} flashUnits={flashUnits} />
        <div className="my-6">
          <DiscountCode cart={cart} />
        </div>
      </div>
    </div>
  )
}

export default CheckoutSummary
