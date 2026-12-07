import { Alert, AlertDescription } from "@/components/ui/alert"
import { viewCompletedCartOrders } from "@lib/data/cart"
import { CART_COMPLETED_NOTICE } from "@lib/util/cart-error"
import { SubmitButton } from "@modules/checkout/components/submit-button"

/**
 * PAY-32 (spec 06 กฎข้อ 34c, ADR-045 — Q-R58-1 = ก): cookie ชี้ cart ที่ complete แล้ว (webhook สร้าง order แต่ placeOrder ของ browser ไม่จบ)
 * → บอกว่าตะกร้าก่อนหน้าสั่งซื้อแล้ว กันลูกค้าคิดว่าคำสั่งซื้อหายแล้วสั่ง/จ่ายซ้ำ
 * PAY-33 (กฎข้อ 34g): ปุ่ม "ดูคำสั่งซื้อ" = `<form action>` ของ server action (ส่งได้แบบไม่มี JS) ที่ลบ cookie เมื่อยืนยันแล้ว และพาไปหน้าคำสั่งซื้อ
 */
export default function CartCompletedNotice({ cartId, countryCode }: { cartId: string; countryCode: string }) {
  return (
    <Alert role="status" className="mt-6" data-testid="cart-completed-notice">
      <AlertDescription className="text-foreground">
        <p>{CART_COMPLETED_NOTICE}</p>
        <form action={viewCompletedCartOrders}>
          <input type="hidden" name="cart_id" value={cartId} />
          <input type="hidden" name="country_code" value={countryCode} />
          {/* กฎ 84: link ชิดคอลัมน์ → margin ติดลบเท่า padding; SubmitButton disabled ระหว่างส่ง (กันกดซ้ำ) */}
          <SubmitButton variant="link" className="-ml-4" data-testid="cart-completed-orders-link">
            ดูคำสั่งซื้อ
          </SubmitButton>
        </form>
      </AlertDescription>
    </Alert>
  )
}
