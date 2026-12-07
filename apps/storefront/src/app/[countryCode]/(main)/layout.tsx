import { Metadata } from "next"
import { Suspense } from "react"

import { listCartOptions, retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import { getBaseURL } from "@lib/util/env"
import { StoreCartShippingOption } from "@medusajs/types"
import CartAddedNotice from "@modules/layout/components/cart-added-notice"
import CartMismatchBanner from "@modules/layout/components/cart-mismatch-banner"
import Footer from "@modules/layout/templates/footer"
import Nav from "@modules/layout/templates/nav"
import FreeShippingPriceNudge from "@modules/shipping/components/free-shipping-price-nudge"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function PageLayout(props: { children: React.ReactNode }) {
  const customer = await retrieveCustomer()
  // PAY-32 (spec 06 กฎข้อ 34e): อ่านสด — cart ที่ complete แล้ว (data cache ยังถือค่าก่อน complete) ไม่แสดง nudge/banner
  const cart = await retrieveCart(undefined, undefined, { fresh: true })
  let shippingOptions: StoreCartShippingOption[] = []

  if (cart) {
    const { shipping_options } = await listCartOptions()

    shippingOptions = shipping_options
  }

  return (
    <>
      <Nav />
      {customer && cart && (
        <CartMismatchBanner customer={customer} cart={cart} />
      )}

      {/* CORE-104 (spec 01 กฎข้อ 165d): login แล้วเพิ่มลงตะกร้า → กลับหน้าที่กดพร้อม notice=cart_added (useSearchParams → Suspense) */}
      <Suspense fallback={null}>
        <CartAddedNotice />
      </Suspense>
      {cart && (
        <FreeShippingPriceNudge
          variant="popup"
          cart={cart}
          shippingOptions={shippingOptions}
        />
      )}
      {props.children}
      <Footer />
    </>
  )
}
