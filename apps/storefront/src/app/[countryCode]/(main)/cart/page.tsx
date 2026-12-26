import { retrieveCart } from "@lib/data/cart"
import { getAuthHeaders, getCartId, getPendingPromoCookie } from "@lib/data/cookies"
import { retrieveCustomer } from "@lib/data/customer"
import { redirectIfStaleSession } from "@lib/data/session"
import { getCartFlashAllocations, getCartFlashChecks } from "@lib/data/flash-sales"
import { listPublicPromotionCodes } from "@lib/data/promotions"
import { pendingShippingOptions } from "@lib/data/shipping-pending-options"
import { listVariantStockCaps } from "@lib/data/variant-stock"
import { cartErrorNotice } from "@lib/util/cart-error"
import { mayHaveFlashAllocation } from "@lib/util/flash-sale"
import { isPromoLinkCode } from "@lib/util/public-promotion"
import CartTemplate from "@modules/cart/templates"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "ตะกร้าสินค้า",
  description: "ดูสินค้าในตะกร้าของคุณ",
}

export default async function Cart(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ error?: string | string[] }>
}) {
  // PAY-12 (spec 06 กฎข้อ 14): ?error= จาก /api/payment-return → ข้อความไทยตาม allow-list (ค่าอื่นไม่แสดง)
  const errorNotice = cartErrorNotice((await props.searchParams).error)
  // CORE-52 (กฎข้อ 110a): fresh — ปลายทางของ checkout ที่พบตะกร้าว่าง ต้องไม่แสดง item เดิมจาก data cache
  // PAY-32 (spec 06 กฎข้อ 34c): includeCompleted — cookie ชี้ cart ที่ complete แล้ว (webhook สร้าง order แต่ placeOrder ของ browser ไม่จบ)
  // → render แบบไม่มี cart + notice ว่าสั่งซื้อแล้ว (ไม่ลบ cookie ระหว่าง render — กฎข้อ 34f)
  const read = await retrieveCart(undefined, undefined, { fresh: true, includeCompleted: true }).catch((error) => {
    console.error(error)
    return notFound()
  })
  const completed = !!read?.completed_at
  const cart = completed ? null : read
  // CORE-102 (spec 01 กฎข้อ 164f — qa #691 O1): มี cookie cart แต่อ่าน cart ไม่ได้ → ตรวจว่า JWT ใช้ไม่ได้ (401) หรือไม่ ก่อนแสดงตะกร้าว่าง
  const { countryCode } = await props.params
  if (!read && (await getCartId())) {
    await redirectIfStaleSession(countryCode)
  }

  // FS-35 (spec 03 กฎข้อ 40b): allocation ของ cart (ขอเฉพาะเมื่อมี line ที่อาจได้ส่วนลด flash) — `stale` → คำนวณใหม่ครั้งเดียว
  // FS-34 (กฎข้อ 39): request เดียวกันให้แถวแยก "ราคาแฟลชเซล × k / ราคาปกติ × (n−k)" (ล้ม → แถวแบบเดิม)
  // EV-29b (spec 02 กฎข้อ 45): option ที่กรองแล้ว — แถวค่าจัดส่งไม่นับ method ค้างที่ถูกกรองออก (ขอเฉพาะ cart ผสม/จัดส่งที่มี method)
  // CORE-N22 (spec 01 กฎข้อ 202c, e): สต็อกของทุก variant ใน cart — request เดียว ไม่ cache; ล้ม → {} (ไม่จำกัด)
  // CORE-N32 (spec 01 กฎข้อ 214a): โค้ดสาธารณะครั้งเดียวต่อหน้า (cache ADR-017) — ขอเฉพาะเมื่อมีตะกร้าที่มีสินค้า (ที่เดียวที่แสดง)
  // CORE-N34 (spec 01 กฎข้อ 216b–c, 219): cookie โค้ดที่รอใช้ — ตรวจ `PROMO_LINK_CODE` ทุกครั้งที่อ่าน (ไม่ผ่าน → ไม่แสดง แล้วลบหลังโหลด)
  const [pendingRaw, authHeaders] = await Promise.all([getPendingPromoCookie(), getAuthHeaders()])
  const [customer, flash, allocation, shippingOptions, stockCaps, publicCodes] = await Promise.all([
    retrieveCustomer(),
    cart ? getCartFlashChecks(cart) : null,
    cart && mayHaveFlashAllocation(cart.items ?? [], cart.promotions) ? getCartFlashAllocations(cart.id) : null,
    cart ? pendingShippingOptions(cart) : undefined,
    cart ? listVariantStockCaps((cart.items ?? []).flatMap((item) => (item.variant_id ? [item.variant_id] : []))) : undefined,
    cart?.items?.length ? listPublicPromotionCodes() : undefined,
  ])

  return (
    <CartTemplate
      cart={cart}
      completedCartId={read?.completed_at ? read.id : undefined}
      countryCode={countryCode}
      customer={customer}
      errorNotice={errorNotice}
      flashMaybeEnded={flash?.maybeEnded}
      flashAllocation={allocation}
      publicCodes={publicCodes}
      pendingPromo={isPromoLinkCode(pendingRaw) ? pendingRaw : undefined}
      pendingPromoInvalid={!!pendingRaw && !isPromoLinkCode(pendingRaw)}
      signedIn={"authorization" in authHeaders}
      shippingOptions={shippingOptions}
      stockCaps={stockCaps}
    />
  )
}
