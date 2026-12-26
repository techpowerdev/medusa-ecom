import { Alert, AlertDescription } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import AccountLink from "@modules/common/components/account-link"
import { PendingPromoDismiss } from "./dismiss-button"
import { pendingPromoEmptyCartText, pendingPromoSignInText } from "./messages"

/**
 * CORE-N34 (spec 01 กฎข้อ 216b, 219a): notice โค้ดที่รอใช้เมื่อไม่มี JWT หรือตะกร้าว่าง (ไม่มี `DiscountCode` ในหน้า) — บนสุดของ `cart-container`
 * กรณีมี JWT + ตะกร้ามีสินค้า notice อยู่ใน `DiscountCode` (กฎข้อ 219b) — หน้าเลือก render ที่เดียว (219e)
 */
export default function PendingPromoNotice({ code, signedIn }: { code: string; signedIn: boolean }) {
  return (
    <Alert className="mb-6" data-testid="pending-promo-notice">
      <AlertDescription className="text-foreground">
        <p>{signedIn ? pendingPromoEmptyCartText(code) : pendingPromoSignInText(code)}</p>
        <div className="flex flex-wrap gap-2 mt-1">
          {/* CORE-103 (กฎข้อ 165a): login แล้วกลับหน้านี้ */}
          {!signedIn && (
            <AccountLink className={buttonVariants()} data-testid="pending-promo-sign-in">
              เข้าสู่ระบบ
            </AccountLink>
          )}
          <PendingPromoDismiss />
        </div>
      </AlertDescription>
    </Alert>
  )
}
