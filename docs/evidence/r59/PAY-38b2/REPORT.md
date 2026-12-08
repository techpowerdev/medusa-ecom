# QA — PAY-38b2 (PR #799) ตรวจสต็อก/สิทธิ์ flash ก่อนตัดเงินระหว่างขั้น review

Spec: `docs/spec/06-payments-stripe.md` กฎข้อ 38c2–e / AC-316–317 · prod build `9e3e37dd` (= develop `2d58ae1d` ที่มี PAY-38b1 + e2e ของ PR) · Stripe test mode · viewport 1280 และ 375 · fault proxy ระหว่าง storefront กับ backend
AC-317 ผ่าน 4/4 ที่ 1280 และ 4/4 ที่ 375 · เคสเพิ่มของ qa 11/11 ทั้งสองขนาด

**ผล: ผ่านทุกข้อ ไม่พบ defect** · ทำซ้ำบั๊กเดิมบน build ก่อน PAY-38b1 ได้

| AC / เคส | ผล | หลักฐาน |
|----|----|----|
| AC-317 (ก) บัตร สต็อกหมด → `STOCK_CHECK_INSUFFICIENT_MESSAGE` ไม่มี charge/refund/order | ผ่าน (1280+375) | ac317-ka-card-stock-375.png |
| AC-317 (ข) พร้อมเพย์ สต็อกหมด → ไม่มี QR ไม่ confirm PI (`requires_payment_method`) | ผ่าน (1280+375) | ac317-kh-promptpay-stock-375.png |
| AC-317 (ค) ตั้งสต็อกกลับ → บัตรได้ order + PI `succeeded` / พร้อมเพย์ QR แสดง | ผ่าน (1280+375) | ผล e2e |
| AC-317 (ง) flash cap เต็ม (บัตร) → `FLASH_SOLD_OUT_MESSAGE` → notice → จ่ายใหม่ราคาปกติ (PI ใหม่ = total×100) | ผ่าน (1280+375) | ac317-ng-card-flash-sold-out-375.png |
| AC-317 (จ) สิทธิ์ต่อคนเกิน (พร้อมเพย์) → `FLASH_LIMIT_EXCEEDED_MESSAGE` + `review-payment-reset-notice` | ผ่าน (1280+375) | ac317-cho-promptpay-flash-limit-375.png |
| ต่อจาก (จ): เลือกพร้อมเพย์ใหม่ → QR PI ใหม่ยอดราคาปกติ, PI เดิมไม่มี charge | ผ่าน (1280+375) | ผล e2e qa |
| กดซ้ำระหว่างตรวจ (หน่วง 3 วินาที) → ปุ่ม disabled ตรวจ 1 ครั้ง ไม่ confirm | ผ่าน (1280+375) | ผล e2e qa |
| บั๊กเดิมบน `e2fb128a` (ก่อน PAY-38b1, บัตร): PI `succeeded` มี charge → refund 1 รายการ ไม่มี order; AC-317 ล้ม 4/4 | ยืนยันบั๊ก | qa6-pre38b1-charged-refunded-375.png |
| backend ล่มตอนตรวจ (ตัด socket/500) บัตร+พร้อมเพย์ → `STOCK_CHECK_FAILED_MESSAGE` ไม่ตัดเงิน ไม่มี QR; เอา fault ออกแล้วจ่ายได้ | ผ่าน (1280+375) | log proxy |
| session หมดตอนตรวจ → login `notice=session_expired` ไม่ตัดเงิน | ผ่าน (1280+375) | ผล e2e qa |
| ตะกร้าผสม voucher หมดระหว่าง review (บัตร) → ข้อความสต็อก ไม่ตัดเงิน ไม่มี order | ผ่าน (1280+375) | ผล e2e qa |
| เปลี่ยนบัตร↔พร้อมเพย์แล้วกดจ่ายทันทีตอนสต็อกหมด → ทั้งสอง PI ไม่มี charge | ผ่าน (1280+375) | ผล e2e qa |

## ข้อสังเกต
- พร้อมเพย์ที่ได้ `FLASH_*` ก่อนแสดง QR → `review-payment-reset-notice` ไม่สร้าง QR ใหม่อัตโนมัติ (ถ้อยคำกฎ 38c2 ระบุสร้าง QR ใหม่) — session หลักตัดสินแก้ถ้อยคำ 38c2 ตามพฤติกรรมจริงใน PR ปิดรอบ
- testid `manual-payment-error-message` ใช้แสดงข้อความ flash ของบัตร/พร้อมเพย์ด้วย (ชื่อชวนเข้าใจผิด)
- เคส backend ล่ม/กดซ้ำ ยังไม่อยู่ใน e2e ของ PR → follow-up ถ้าต้องล็อกใน CI
- screenshot ใช้ 375 เพราะภาพ 1280 มีอีเมลทดสอบในส่วนข้อมูลติดต่อ
