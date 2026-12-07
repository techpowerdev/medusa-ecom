import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CART_COMPLETED_NOTICE } from "@lib/util/cart-error"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * PAY-32 (spec 06 กฎข้อ 34c, ADR-045 — Q-R58-1 = ก): cookie ชี้ cart ที่ complete แล้ว (webhook สร้าง order แต่ placeOrder ของ browser ไม่จบ)
 * → บอกว่าตะกร้าก่อนหน้าสั่งซื้อแล้ว กันลูกค้าคิดว่าคำสั่งซื้อหายแล้วสั่ง/จ่ายซ้ำ
 * ลิงก์ไปรายการคำสั่งซื้อเป็นการชั่วคราว — PAY-33 (กฎข้อ 34g) เปลี่ยนเป็น `<form action>` + `SubmitButton variant="link"` ที่ลบ cookie
 */
export default function CartCompletedNotice() {
  return (
    <Alert role="status" className="mt-6" data-testid="cart-completed-notice">
      <AlertDescription className="text-foreground">
        <p>{CART_COMPLETED_NOTICE}</p>
        {/* SFUI-19b (spec 09 กฎ 60): ลิงก์หน้าตาปุ่ม = Button asChild ครอบลิงก์; กฎ 84: link ชิดคอลัมน์ → margin ติดลบเท่า padding */}
        <Button asChild variant="link" className="-ml-4">
          <LocalizedClientLink href="/account/orders" data-testid="cart-completed-orders-link">
            ดูคำสั่งซื้อ
          </LocalizedClientLink>
        </Button>
      </AlertDescription>
    </Alert>
  )
}
