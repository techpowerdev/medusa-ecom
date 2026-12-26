import { retrieveCart } from "@lib/data/cart"
import { getAuthHeaders, getPendingPromoCookie } from "@lib/data/cookies"
import { retrieveCustomer } from "@lib/data/customer"
import { redirectIfStaleSession } from "@lib/data/session"
import { getCartFlashAllocations } from "@lib/data/flash-sales"
import { findOrderIdByCart } from "@lib/data/orders"
import { listPublicPromotionCodes } from "@lib/data/promotions"
import { pendingShippingOptions } from "@lib/data/shipping-pending-options"
import { flashUnitsByLine, mayHaveFlashAllocation } from "@lib/util/flash-sale"
import { isPromoLinkCode } from "@lib/util/public-promotion"
import { CART_ID_RE, CURRENT_PATH_HEADER, loginPathForReturn, safeReturnTo } from "@lib/util/login-return"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { PendingPromoDiscard } from "@modules/cart/components/pending-promo-notice/discard"
import { Metadata } from "next"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "ชำระเงิน",
}

export default async function Checkout(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ step?: string | string[]; cart_id?: string | string[] }>
}) {
  const [{ countryCode }, { step, cart_id }] = await Promise.all([props.params, props.searchParams])

  // CORE-N19 (spec 01 กฎข้อ 199 — ต่อกฎข้อ 164f): ไม่มี `_medusa_jwt` → หน้า login พร้อม `return_to` = path + query ของหน้านี้
  // (header จาก middleware ผ่าน `safeReturnTo`; ไม่ผ่าน → `/<cc>/checkout`) แทน 404 — ตรวจก่อนอ่าน cart จึงไม่ยิง backend
  if (!("authorization" in (await getAuthHeaders()))) {
    const returnTo = safeReturnTo((await headers()).get(CURRENT_PATH_HEADER)) ?? `/${countryCode}/checkout`
    redirect(loginPathForReturn(countryCode, returnTo))
  }

  // CORE-52 (กฎข้อ 110a): fresh — cart ที่ล้างจากแท็บ/อุปกรณ์อื่นไม่ revalidate data cache ของ browser นี้
  // PAY-32 (spec 06 กฎข้อ 34d): includeCompleted — รู้ว่า cart ของ cookie complete แล้ว (ทางหา order ด้านล่าง)
  const cart = await retrieveCart(undefined, undefined, { fresh: true, includeCompleted: true })

  // PAY-12 (spec 06 กฎข้อ 14; qa #481 D-2): กลับจาก /api/payment-return (มี cart_id) แต่ cart ถูก complete แล้ว — cookie ถูกล้าง
  // ตอนไม่มี jwt และ restoreActiveCart ข้าม cart ที่ complete, หรือ cookie ยังชี้ cart ที่ complete → หน้า confirmed ของ order นั้น
  // หา order ไม่พบ → รายการคำสั่งซื้อ (ลูกค้าจ่ายแล้ว — ไม่แสดง 404)
  // PAY-18 (กฎข้อ 20b): cookie ชี้ cart อื่น (cart.id ≠ cart_id) → ทางหา order เดียวกัน ไม่ render ขั้น review ของ cart อื่น
  if (typeof cart_id === "string" && CART_ID_RE.test(cart_id) && (!cart || cart.completed_at || cart.id !== cart_id)) {
    const orderId = await findOrderIdByCart(cart_id)
    redirect(orderId ? `/${countryCode}/order/${orderId}/confirmed` : `/${countryCode}/account/orders`)
  }

  // PAY-32 (กฎข้อ 34d): cookie ชี้ cart ที่ complete แล้ว (ไม่มี cart_id ใน URL) → ทางหา order เดียวกับ PAY-12/18
  if (cart?.completed_at) {
    const orderId = await findOrderIdByCart(cart.id)
    redirect(orderId ? `/${countryCode}/order/${orderId}/confirmed` : `/${countryCode}/account/orders`)
  }

  if (!cart) {
    // CORE-102 (spec 01 กฎข้อ 164f — qa #691 O1): JWT ใช้ไม่ได้ (401) → หน้า login พร้อม notice แทน 404
    await redirectIfStaleSession(countryCode)
    return notFound()
  }

  // CORE-52 (กฎข้อ 110a): ตะกร้าถูกล้าง (เช่นจากอีกแท็บ) → กลับหน้าตะกร้า ไม่แสดงฟอร์ม checkout ของ cart ว่าง
  if (!cart.items?.length) {
    redirect(`/${countryCode}/cart`)
  }

  // FS-34 (spec 03 กฎข้อ 39): allocation ครั้งเดียวต่อหน้า — แถวแยกของ preview + FS-35 (กฎข้อ 40b) `stale` ในขั้น review
  // ขอเฉพาะ cart ที่อาจมี line flash; ล้ม → null (แถวแบบเดิม ไม่บล็อก)
  // EV-29b (spec 02 กฎข้อ 45): option ที่กรองแล้วของแถวค่าจัดส่งใน summary (ขอเฉพาะ cart ไม่ใช่ digital-only ที่มี method;
  // request เดียวกับ `CheckoutForm` (force-cache tag fulfillment) — `CheckoutForm` เป็น sibling จึงส่ง options ของมันมาไม่ได้)
  // CORE-N32 (spec 01 กฎข้อ 214a): โค้ดสาธารณะครั้งเดียวต่อหน้า (cache ADR-017; ล้ม → [])
  // CORE-N34 (spec 01 กฎข้อ 216c, 219b): cookie โค้ดที่รอใช้ (ตรวจรูปแบบทุกครั้ง) → notice ใน DiscountCode ของสรุป
  const [customer, allocation, shippingOptions, publicCodes, pendingRaw] = await Promise.all([
    retrieveCustomer(),
    mayHaveFlashAllocation(cart.items ?? [], cart.promotions) ? getCartFlashAllocations(cart.id) : null,
    pendingShippingOptions(cart),
    listPublicPromotionCodes(),
    getPendingPromoCookie(),
  ])
  const currentStep = typeof step === "string" ? step : undefined

  return (
    <div className="grid grid-cols-1 small:grid-cols-[1fr_416px] content-container gap-x-40 py-12">
      {/* PAY-27 (spec 06 กฎข้อ 29a): ขั้น review คง Elements ของ session ล่าสุดเมื่อ Medusa ลบ session เพราะยอดเปลี่ยน */}
      <PaymentWrapper paymentSessions={cart.payment_collection?.payment_sessions} retainOnEmpty={currentStep === "review"}>
        <CheckoutForm cart={cart} customer={customer} countryCode={countryCode} step={currentStep} allocation={allocation} />
      </PaymentWrapper>
      <CheckoutSummary
        cart={cart}
        flashUnits={flashUnitsByLine(allocation)}
        publicCodes={publicCodes}
        pendingPromo={isPromoLinkCode(pendingRaw) ? pendingRaw : undefined}
        shippingOptions={shippingOptions}
      />
      {!!pendingRaw && !isPromoLinkCode(pendingRaw) && <PendingPromoDiscard />}
    </div>
  )
}
