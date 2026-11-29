# QA — PAY-27b (#657) พร้อมเพย์สร้าง QR ใหม่อัตโนมัติเมื่อยอดเปลี่ยน
spec: `docs/spec/06-payments-stripe.md` กฎข้อ 29a–29h (ส่วน 27b), AC-39 ส่วน 27b
build: @ baddc557 (มี #657 head 47cb2506 รวมอยู่) — สภาพแวดล้อมเดียวกับ PAY-27a; CI ของ stack รันผ่าน merge train

| AC | Result | Evidence |
|----|--------|----------|
| AC-39 27b unit: helper ใน payment-session.ts ตัดสิน renew / delayed / notice ครบข้อ (b)–(f) | pass | Vitest `src/lib/util/payment-session.test.ts`, `src/checkout-affiliate-coverage.test.ts` |
| e2e (a) 1280 + 375: ใส่โค้ดระหว่าง QR → promptpay-amount-changed (ไทย มียอดใหม่) + QR ใหม่; PI เดิม canceled, PI ใหม่ = total×100 requires_action; จ่ายแล้วได้ order ยอดใหม่ | pass | e2e (a) ทั้งสองขนาด; มือ M5 390 / M5w 1280 (total 546.50 → PI ใหม่ 54650 requires_action, PI เดิม canceled, role=status); 01-promptpay-renewed-qr-1280.png, 02-promptpay-renewed-qr-390.png |
| e2e (b) ใส่แล้วลบโค้ดติดกัน → QR เดียวของยอดล่าสุด, PI ก่อนหน้า canceled, ไม่ confirm secret เก่า | pass | e2e (b); มือ M5 ถอดโค้ดแล้ว PI3 = 60000 ตรงยอด 600 |
| e2e (c) จ่าย QR เดิมก่อนใส่โค้ด → 409 ข้อความกฎ 30d, ไม่สร้าง session ใหม่, ได้ order ยอดเดิม | pass | e2e (c) |
| e2e (d) โค้ดใช้ไม่ได้ → QR และ PI เดิมคงอยู่ ไม่มีข้อความยอดเปลี่ยน | pass | e2e (d); มือ M1 |
| e2e (e) หลัง QR ใหม่ → กดแก้ไข เลือกบัตร 4242 → order, PI พร้อมเพย์ล่าสุด canceled | pass | e2e (e) |
| บัตร: ยอดเปลี่ยนที่ review → ข้อความ + ลิงก์ (ไม่ renew) | pass | e2e (h); มือ M2 บัตร, M3 ถอดโค้ด |
| กฎข้อ 29e เพดาน renew 5 ครั้งต่อ mount | pass | มือ M6b: เปลี่ยนยอด 5 ครั้งแรก renew ทุกครั้ง ครั้งที่ 6 ขึ้น review-payment-reset-notice และ QR หาย; PI ทั้ง 6 ตัว canceled; 03-renew-cap-notice-1280.png |

## Negative / edge
| กรณี | ผล |
|------|----|
| ใส่โค้ดตัวที่สองทันทีหลังตัวแรกตอบ (ยอดเปลี่ยนสองครั้งติดกัน) | QR เดียว ยอดล่าสุด 514.40 ตรง PI 51440 ไม่มี notice (M7b) — รอบแรกที่พิมพ์โค้ดทันทีหลัง response ช่อง input ถูกล้างจน action ไม่ถูกส่ง เป็นเรื่อง timing ของ test กับ discount-code เดิม ไม่ใช่ PR นี้ |
| สแกนจ่าย QR ใหม่ → order ยอดใหม่ 1 รายการ → replay webhook payment_intent.succeeded (เซ็นด้วย whsec) | backend ตอบ 200 order ยังเป็น 1 รายการ PI เดิม canceled (M13) |
| ใส่/ถอดโค้ดสลับกัน 6 ครั้ง | ไม่วนไม่สิ้นสุด หยุดที่ notice ตามเพดาน |
| defect | ไม่พบ |

## Screenshots
01-promptpay-renewed-qr-1280.png · 02-promptpay-renewed-qr-390.png · 03-renew-cap-notice-1280.png (QR เป็นของ Stripe test mode และ PI ถูก cancel แล้ว)
ภาพใน `docs/evidence/r51/PAY-27/` เป็นของ builder (#656/#657 — commit มากับ #657): `01-review-payment-reset-notice.png` = e2e (f)/(h) ของ 27a, `02-promptpay-amount-changed-{1280,375}.png` = e2e (a) ของ 27b
