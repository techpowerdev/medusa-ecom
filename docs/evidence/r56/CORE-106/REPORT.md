# QA — CORE-106 (PR #723) "ค่าจัดส่ง: คำนวณในขั้นถัดไป"

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 167, AC-237
- production build + Stripe test mode + `stripe listen` ชุด event เดียวกับ CI, DB/Redis แยกของ qa
- e2e: `core-106-shipping-pending`, `sfui-24a-cart-totals`, `thai-ui-cart-order` 4/4; regression (core-26/57/60/64, ev-7d, sfui-24d) 10/10; spec สำรวจของ qa 3/3 (ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-237 | `/th/cart` ยังไม่เลือกวิธีจัดส่ง: "คำนวณในขั้นถัดไป" อักษรไทย ไม่มี ฿0, `data-value=0` + `data-pending=true`, ยอดรวม ฿590 = `total` ของ API | pass | qa-01-cart-pending-1280.png |
| AC-237 | ขั้นที่อยู่ + ขั้น delivery ก่อนเลือก (กฎ 167d) ข้อความเดียวกัน; 375 ไม่ล้น ไม่ทับป้าย บรรทัดเดียว style เท่า `cart-subtotal` | pass | qa-02-delivery-pending-375.png |
| AC-237 | option ราคา ฿0 จริง (สร้างผ่าน admin API) → "฿0" ไม่ใช่ข้อความรอ ทั้ง delivery, review, `/cart`, order | pass | qa-03-cart-zero-option.png |
| AC-237 | เลือก Standard → ยอดเปลี่ยนเป็น ฿10 ทันที → จ่ายบัตร 4242 สำเร็จ: หน้าสั่งซื้อสำเร็จ/รายละเอียดแสดงค่าส่ง ฿10; ยอด review = หน้า order = `order.total` = `payment.amount` = ฿600, PaymentIntent 60000 สตางค์ succeeded | pass | qa-04-order-confirmed-shipping.png |
| AC-237 | cart digital-only ซ่อนแถวค่าจัดส่ง, cart ผสมยังมีแถว (ev-7d) | pass | e2e ev-7d 2/2 |
| AC-237 | e2e เดิมที่อ่าน `cart-shipping` (core-26/57/60/64, sfui-24a รวม cart flash, sfui-24d รวมหน้าจ่าย order กลุ่ม, thai-ui-cart-order) | pass | 14/14 |

## Edge case
| กรณี | ผล |
|------|----|
| โค้ดลดค่าส่ง 100% (core-60): แถวค่าส่งแสดงราคา option + แถวส่วนลดแยก ไม่ใช่ข้อความรอ (กฎ 167c) | pass |
| แก้จำนวนหลังเลือกวิธีส่ง: วิธีส่งยังอยู่ ฿10 ยอด ฿1,190 ตรง API | pass |
| เปลี่ยนรหัสไปรษณีย์หลังเลือก: วิธีส่งยังอยู่ แสดงราคา | pass |
| Store API ลบ shipping method ไม่ได้ (404) — กลับสถานะรอไม่ได้ฝั่งลูกค้า; ที่อยู่ไม่ครบแล้วเข้า `?step=payment/review` ตรง → ถูกส่งกลับขั้นที่อยู่ | ไม่มีปัญหา |
| ไม่ได้ทดสอบ: cart ซื้อกลุ่มก่อนสร้าง order (flow จ่ายผ่าน order ไม่ส่ง prop ตาม 167a — ยืนยันด้วย sfui-24d AC-205), submit ซ้ำ/webhook replay (feature แสดงผลอย่างเดียว) | — |

## ข้อสังเกต (ไม่ใช่ defect)
- O-1: `core-106-shipping-pending.spec.ts` บันทึก `02-checkout-address-shipping-pending.png`/`03-review-shipping-amount.png` แบบทั้งหน้า มีอีเมลลูกค้าสังเคราะห์ (`e2e-core6-…@example.com`) — ไม่ใช้เป็น evidence (ใช้ภาพ crop `cart-totals` แทน); follow-up เปลี่ยนเป็น screenshot ของ element

## Defects
ไม่พบ

## Screenshot
`qa-01-cart-pending-1280.png`, `qa-02-delivery-pending-375.png`, `qa-03-cart-zero-option.png`, `qa-04-order-confirmed-shipping.png` — ไม่มีอีเมล/ข้อมูลลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #723
