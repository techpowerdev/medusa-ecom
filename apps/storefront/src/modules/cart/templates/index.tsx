import ItemsTemplate from "./items"
import Summary from "./summary"
import EmptyCartMessage from "../components/empty-cart-message"
import SignInPrompt from "../components/sign-in-prompt"
import FlashCodeNotice from "../components/flash-code-notice"
import CartErrorNotice from "../components/cart-error-notice"
import CartCompletedNotice from "../components/cart-completed-notice"
import FlashEndedRefresh from "../components/flash-ended-refresh"
import PendingPromoNotice from "../components/pending-promo-notice"
import { PendingPromoDiscard } from "../components/pending-promo-notice/discard"
import { CartFlashAllocations, StaleFlashPromotion, flashUnitsByLine } from "@lib/util/flash-sale"
import Divider from "@modules/common/components/divider"
import { HttpTypes } from "@medusajs/types"
import type { PublicPromotionCode } from "@lib/util/public-promotion"

const CartTemplate = ({
  cart,
  completedCartId,
  countryCode,
  customer,
  errorNotice,
  flashMaybeEnded,
  flashAllocation,
  publicCodes,
  pendingPromo,
  pendingPromoInvalid,
  signedIn = false,
  shippingOptions,
  stockCaps,
}: {
  cart: HttpTypes.StoreCart | null
  /** PAY-32 (spec 06 กฎข้อ 34c): id ของ cart ที่ complete แล้วที่ cookie ชี้ (`cart` = null) → notice ว่าสั่งซื้อแล้ว + ปุ่มคำสั่งซื้อ
   *  (PAY-33 กฎข้อ 34g: ฟอร์มส่ง id นี้ให้ action ตรวจว่า cookie ยังชี้ใบเดิมก่อนลบ) */
  completedCartId?: string
  countryCode: string
  customer: HttpTypes.StoreCustomer | null
  /** PAY-12 (spec 06 กฎข้อ 14): ข้อความไทยจาก `cartErrorNotice` — null = ไม่แสดง */
  errorNotice?: string | null
  /** FS-28 (spec 03 กฎข้อ 33b): promotion อัตโนมัติที่ flash อาจหมดแล้ว → ให้ Medusa คำนวณ cart ใหม่ตอนโหลดหน้า */
  flashMaybeEnded?: StaleFlashPromotion[] | null
  /** FS-35 (กฎข้อ 40b): allocation ของ cart (route กฎข้อ 37) — `stale` → ให้ Medusa คำนวณ cart ใหม่ครั้งเดียว;
   *  FS-34 (กฎข้อ 39): หน่วยราคา flash ต่อ line ของแถวแยก (แทนคำเตือนเกินโควตา/สิทธิ์ของกฎข้อ 20b, 26b) */
  flashAllocation?: CartFlashAllocations | null
  /** CORE-N32 (spec 01 กฎข้อ 214a): โค้ดสาธารณะ (อ่านครั้งเดียวต่อหน้า) → `Summary` → `DiscountCode` */
  publicCodes?: PublicPromotionCode[]
  /** CORE-N34 (spec 01 กฎข้อ 216b, 219): code จาก cookie `_pending_promo` ที่ผ่าน `PROMO_LINK_CODE` */
  pendingPromo?: string
  /** CORE-N34 (กฎข้อ 216c): cookie มีค่าที่ไม่ผ่านรูปแบบ → ไม่แสดง notice และลบหลังโหลด */
  pendingPromoInvalid?: boolean
  /** มี `_medusa_jwt` (ข้อความ notice กฎข้อ 216b) */
  signedIn?: boolean
  /** EV-29b (spec 02 กฎข้อ 45): option ที่กรองแล้วสำหรับแถวค่าจัดส่งของ `Summary` */
  shippingOptions?: { id: string }[]
  /** CORE-N22 (spec 01 กฎข้อ 202c): variant id → เพดานตามสต็อก */
  stockCaps?: Record<string, number | null>
}) => {
  const flashUnits = flashUnitsByLine(flashAllocation)
  // CORE-N34 (กฎข้อ 219a–b, e): มี JWT + ตะกร้ามีสินค้า → notice อยู่ใน DiscountCode ของสรุป; นอกนั้นบนสุดของ cart-container (ที่เดียว)
  const pendingInSummary = signedIn && !!cart?.items?.length && !!cart.region
  return (
    <div className="py-12">
      <div className="content-container" data-testid="cart-container">
        {pendingPromoInvalid && <PendingPromoDiscard />}
        {pendingPromo && !pendingInSummary && <PendingPromoNotice code={pendingPromo} signedIn={signedIn} />}
        {errorNotice && (
          <CartErrorNotice
            message={errorNotice}
            itemsKey={(cart?.items ?? []).map((item) => `${item.id}:${item.quantity}`).sort().join(",")}
          />
        )}
        {/* CORE-44 (กฎข้อ 102a): คอลัมน์ซ้ายหดได้ (minmax(0,1fr)) และช่วง small–ก่อน large ระยะห่างเล็กลง — คอลัมน์สรุปไม่ล้นที่ 1024 เมื่อมีส่วนลด */}
        {!!cart?.items?.length && (
          <FlashEndedRefresh
            cartId={cart.id}
            stale={flashMaybeEnded}
            promotions={cart.promotions}
            allocation={flashAllocation}
          />
        )}
        {cart?.items?.length ? (
          <div className="grid grid-cols-1 small:grid-cols-[minmax(0,1fr)_360px] gap-x-10 large:gap-x-40">
            <div className="flex flex-col bg-white py-6 gap-y-6">
              {!customer && (
                <>
                  <SignInPrompt />
                  <Divider />
                </>
              )}
              <ItemsTemplate cart={cart} flashUnits={flashUnits} stockCaps={stockCaps} />
            </div>
            <div className="relative" data-testid="cart-summary-column">
              <div className="flex flex-col gap-y-8 sticky top-12">
                {cart && cart.region && (
                  <>
                    <FlashCodeNotice cart={cart} />
                    <div className="bg-white py-6">
                      <Summary
                        cart={cart}
                        shippingOptions={shippingOptions}
                        publicCodes={publicCodes}
                        flashUnits={flashUnits}
                        pendingPromo={pendingInSummary ? pendingPromo : undefined}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {completedCartId && <CartCompletedNotice cartId={completedCartId} countryCode={countryCode} />}
            <EmptyCartMessage />
          </div>
        )}
      </div>
    </div>
  )
}

export default CartTemplate
