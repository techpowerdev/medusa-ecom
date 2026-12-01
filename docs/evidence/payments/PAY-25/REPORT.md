# Evidence QA — PAY-25 (PR #701) ข้อความไทยของ error Stripe ตอนเปิด QR และหน้าจ่าย order

Spec: `docs/spec/06-payments-stripe.md` หัวข้อ Follow-up รอบ 43 — กฎข้อ 28, AC-38
Commit ที่ทดสอบ: `3bb42ff7` (branch `feat/PAY-25-stripe-error-thai`)
สภาพแวดล้อม: production build (backend `NODE_ENV=production` build + `medusa start`, storefront `next build` + `next start`),
Stripe test mode + `stripe listen` (ชุด event เดียวกับ CI) — วันที่ 2026-12-01

## ตาราง AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-38 (unit Vitest) `openQr` + `PayButtons` error อังกฤษ → ข้อความไทย | pass | `pnpm --filter storefront test:unit` 3 ไฟล์ของ PR ผ่าน 30/30; บนโค้ดของ develop ล้ม 7 test (ยืนยันว่าเป็น test ที่ล้มก่อนแก้) |
| AC-38 (ผู้ใช้) checkout เปิด QR พร้อมเพย์ — `confirmPromptPayPayment` คืน error ข้อความอังกฤษ → `promptpay-payment-error-message` เป็นไทย ไม่มีข้อความของ Stripe และไม่มี QR | pass | 01-checkout-promptpay-error-thai.png |
| AC-38 (ผู้ใช้) หน้าจ่าย order บัตร 4000 0000 0000 0002 (`card_error`/`card_declined` จริงจาก Stripe แล้วแทน message เป็นอังกฤษ) → `order-pay-card-error` เป็นไทย | pass | 02-order-pay-card-declined-thai.png |
| AC-38 (ผู้ใช้) หน้าจ่าย order พร้อมเพย์ — confirm คืน error ข้อความอังกฤษ → `promptpay-payment-error-message` เป็นไทย | pass | 03-order-pay-promptpay-error-thai.png |

การตรวจจากมุมผู้ใช้ใช้ spec ชั่วคราวของ qa (`qa-pay-25-stripe-error-thai.spec.ts` ผ่าน 10/10 — ไม่ commit เพราะ AC-38 กำหนดเป็น unit และไม่เพิ่ม e2e ที่ใช้ Stripe ใน CI);
ตรวจความเป็นไทยด้วย regex อักษรไทย + ไม่มีคำละตินนอก allow-list และ assert ว่าไม่มีข้อความอังกฤษที่ฉีดเข้าไปปรากฏบนหน้า

## Regression (e2e เดิมที่อ้างหน้าเดียวกัน)

| Spec | Result |
|------|--------|
| `e2e/payments-order-pay.spec.ts` | pass |
| `e2e/pay-17-stripe-error-thai.spec.ts` | pass |
| `e2e/payments-promptpay-already-paid.spec.ts` | pass |

รวม 24/24 ผ่าน

## Negative / edge case (นอก spec)

| กรณี | Result | หมายเหตุ |
|------|--------|----------|
| บัตร 4000 0000 0000 0127 (`incorrect_cvc`) หน้าจ่าย order | pass | ข้อความไทย "ข้อมูลบัตรไม่ถูกต้อง…" |
| บัตร 4000 0000 0000 0069 (`expired_card`) | pass | ข้อความไทย "บัตรถูกปฏิเสธ…" |
| บัตร 4000 0000 0000 0119 (`processing_error`) | pass | ข้อความไทย fallback ของบัตร |
| Stripe ตอบ `api_error` (500) ตอน confirm บัตร | pass | ข้อความไทย ไม่มี message ของ Stripe |
| พร้อมเพย์หน้าจ่าย order: confirm ล้มด้วย network (abort) | pass | ข้อความไทย ปุ่มไม่ค้าง loading |
| พร้อมเพย์: ดับเบิลคลิกระหว่าง confirm (ตอบช้า 1.5 วินาที) | pass | ยิง confirm ครั้งเดียว error แสดงครั้งเดียว |
| พร้อมเพย์: error แล้วกดใหม่ (Stripe ตอบปกติ) | pass | แสดง QR และ error หายไป |
| บัตร decline แล้วเปลี่ยนเป็นบัตร 4242 | pass | จ่ายสำเร็จ (`order-pay-paid`) |

ข้อสังเกต (ไม่ใช่ defect ของ PR นี้): หน้าจ่าย order หลังบัตรถูก decline ปุ่ม `order-pay-card-button` จะ disabled จนกว่าผู้ใช้แก้เลขบัตร
เพราะ Payment Element ของ Stripe ทำเครื่องหมายช่องเลขบัตรว่า invalid (`complete` = false) ต่างจากขั้น review ของ checkout ที่ปุ่มกดได้ทันที —
ผู้ใช้เห็นทั้งข้อความใต้ช่องบัตร (จาก Stripe, locale th) และข้อความไทยของร้าน จึงยังลองใหม่ได้

## Artifact
- Playwright HTML report (screenshot ทุก step) / trace เฉพาะ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #701
- รูปสำคัญในโฟลเดอร์นี้: 01-checkout-promptpay-error-thai.png, 02-order-pay-card-declined-thai.png, 03-order-pay-promptpay-error-thai.png
