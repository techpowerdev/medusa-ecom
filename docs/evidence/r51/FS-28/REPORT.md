# QA — FS-28 (#658) flash/โปรโมชันหมดเวลาก่อนชำระ
spec: `docs/spec/03-flash-sale.md` กฎข้อ 33a–33c, AC-35
build: @ baddc557 (head ของ #658) — สภาพแวดล้อมเดียวกับ PAY-27a; CI ของ stack รันผ่าน merge train

| AC | Result | Evidence |
|----|--------|----------|
| AC-35 unit: map PROMOTION_ENDED → ข้อความไทย (ไม่เท่า fallback), promptPayFinishAction นับเป็นรู้เหตุ, helper "อาจค้าง"/"หายไปหลังคำนวณ" | pass | Vitest `src/fs-28-promotion-ended.test.ts`, `src/lib/util/checkout-error.test.ts` |
| (a) 1280 + 375: campaign หมด → เปิด /th/cart → cart-flash-ended-notice, ไม่มีราคาขีดฆ่า, cart-total = ราคาเต็ม; reload ไม่คำนวณซ้ำ | pass | e2e (a) ทั้งสองขนาด; มือ M9 390 (คำนวณใหม่ 1 ครั้งตลอด reload 3 ครั้ง, total 1010); 01-cart-flash-ended-390.png |
| (b) promotion อัตโนมัติที่ไม่ใช่ flash → ไม่มี notice คำนวณใหม่ ≤ 1 ครั้ง | pass | e2e (b) |
| (c) manual: complete ได้ PROMOTION_ENDED → ข้อความ 33a + ราคาปกติ + review-payment-reset-notice (URL ยัง review) | pass | e2e (c) (409 จริงของ backend); มือ M8 ใช้ backend จริง: flash 810 → กดสั่งซื้อ → checkout-promotion-ended + notice, total 1010, ไม่มี order → เลือกใหม่ได้ order 1010; 02-review-promotion-ended-1280.png |
| (d) บัตร 4242 Stripe test: flash หมดระหว่าง complete → checkout-refunded-notice → ไปตะกร้าทันทีแล้ว session ไม่ถูกลบ → refund เต็มจำนวน ไม่มี order → ราคาปกติ | pass | e2e (d); มือ M11 390 ยืนยันกับ Stripe API ตรง: PI succeeded 81000, refund succeeded 81000 (เต็มจำนวน), order 0; log backend ไม่มี PAYMENT_WEBHOOK_SESSION_NOT_FOUND ของ session นี้; 04-card-refunded-notice-390.png |
| เปิด /th/checkout?step=review ตรงหลัง flash หมด | pass | มือ M10: คำนวณใหม่ (adjustment 0), เห็น cart-flash-ended-notice + review-payment-reset-notice, ไม่มีปุ่มสั่งซื้อ, URL ยัง review; 03-checkout-review-flash-ended-1280.png |
| e2e flash เดิม (flash-sale-storefront, fs-21, fs-23, fs-24-card-race-refund) | pass | regression ชุด A |

## Negative / edge
| กรณี | ผล |
|------|----|
| กดสั่งซื้อซ้ำ 2 ครั้งบน tab ที่ค้างหลัง campaign หมด (manual) | ไม่มี order ข้อความ 33a แสดงครั้งเดียว (M8) |
| บัตร: หลัง refunded notice กด "ยืนยันคำสั่งซื้อ" อีกครั้ง | ได้ notice เดิม ไม่มี order Stripe มี refund 81000 รายการเดียว (M12) — nit: ปุ่มยังกดได้ และ summary ยังแสดงราคา flash จนกว่า webhook จะมา |
| replay webhook payment_intent.succeeded หลังคืนเงินแล้ว | backend ตอบ 200 ไม่มี order ไม่คืนเงินซ้ำ แต่เกิด alert PAYMENT_WEBHOOK_SESSION_NOT_FOUND (เตือนผิด เพราะ session ถูก reset หลังคืนเงิน) — พฤติกรรมเดิมของ ADR-015 D ไม่ใช่ FS-28 |
| reload /th/cart ซ้ำหลังคำนวณแล้ว | ไม่คำนวณซ้ำ notice ไม่ขึ้นซ้ำ |
| พร้อมเพย์จ่ายแล้วถูกปฏิเสธ PROMOTION_ENDED | ไม่ได้ทดสอบในเครื่อง (การคืนเงินพร้อมเพย์ใน Stripe test ต้องใช้ secret ของ CI) ให้ CI |
| defect | ไม่พบ |

หมายเหตุสภาพแวดล้อม: บัญชี Stripe test ใช้ร่วมกับ stack อื่น stripe listen จึงส่ง event ของ stack อื่นมาด้วย log ของ qa มี SESSION_NOT_FOUND 19 session ที่ไม่เคยมีใน DB ของ qa (เป็นของ stack อื่น ไม่ใช่ของ PR นี้)

## Screenshots
01-cart-flash-ended-1280.png (ของ builder, e2e (a)) · 01-cart-flash-ended-390.png · 02-review-promotion-ended-1280.png · 03-checkout-review-flash-ended-1280.png · 04-card-refunded-notice-390.png
