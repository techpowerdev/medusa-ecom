import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Button } from "@/components/button"

export const REVIEW_PAYMENT_RESET_NOTICE =
  "ยังไม่มีวิธีชำระเงินสำหรับยอดปัจจุบัน (ยอดอาจเปลี่ยนเพราะเพิ่มหรือลบโค้ดส่วนลด) กรุณาเลือกวิธีชำระเงินอีกครั้ง"

/**
 * PAY-27 (spec 06 กฎข้อ 29e): ขั้น review ไม่มี session (Medusa ลบเพราะยอดเปลี่ยน) และไม่ renew อัตโนมัติ → notice + ลิงก์กลับไปเลือกวิธีชำระ
 * แทนปุ่ม disabled เปล่า — ลิงก์ navigation = `Button asChild` (spec 09 กฎ 60)
 */
const ReviewPaymentResetNotice = () => (
  <>
    <p role="alert" className="text-sm leading-[1.4rem] text-foreground mb-2" data-testid="review-payment-reset-notice">
      {REVIEW_PAYMENT_RESET_NOTICE}
    </p>
    <Button asChild>
      <LocalizedClientLink href="/checkout?step=payment" data-testid="review-payment-reselect">
        เลือกวิธีชำระเงินอีกครั้ง
      </LocalizedClientLink>
    </Button>
  </>
)

export default ReviewPaymentResetNotice
