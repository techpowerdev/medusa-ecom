# QA — PAY-31 (PR #713) หน้าจ่าย order กดซ้ำได้หลังบัตรถูกปฏิเสธ + ข้อความพร้อมเพย์

- spec: `docs/spec/06-payments-stripe.md` กฎข้อ 33, AC-233
- ตรวจที่ `d9d8ffa8` (sync develop แล้ว) บน production build, Stripe test mode + `stripe listen`, DB/Redis แยกของ qa

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-233 | unit `stripeErrorMessage` กรณี validation_error: บัตร → `STRIPE_CARD_INVALID`, พร้อมเพย์ → `PROMPTPAY_CONFIRM_FAILED` | pass | vitest 3 ไฟล์ 32 test; สลับ src 4 ไฟล์เป็น develop → ล้ม 4 test (red) |
| AC-233 | unit `openQr` ได้ validation_error → `PROMPTPAY_CONFIRM_FAILED` | pass | `open-qr.test.ts` (ล้มบน develop) |
| AC-233 | unit render `OrderCardButton` จริง: card_error แล้ว ready=false ปุ่มยังไม่ disabled | pass | `pay-31-order-pay-retry.test.ts` (ล้มบน develop) |
| AC-233 | static: literal ข้อความพร้อมเพย์อยู่ที่เดียวใน src | pass | test เดียวกัน (ล้มบน develop) |
| AC-233 | e2e บัตร 4000…0002 → `order-pay-card-error` ไทย → ปุ่ม enabled ภายใน 2 วินาทีโดยไม่แตะช่องบัตร → 4242 → `order-pay-paid` + captured | pass | `e2e/pay-31-order-pay-decline.spec.ts` 1 passed; `qa1-desktop-declined-enabled.png`, `qa1-desktop-paid.png` |
| regression | `e2e/payments-order-pay.spec.ts` | pass | 21 passed |

## Edge case
| กรณี | ผล |
|------|----|
| กดซ้ำทันทีด้วยข้อมูลเดิม — ปุ่มกดได้ภายใน 4–22ms; Stripe.js ตอบ validation_error ฝั่ง client (ไม่ยิง confirm ไป API ไม่ตัดเงิน) แสดง `STRIPE_CARD_INVALID` ไทย (กฎ 33a + 28) | pass (`qa1-mobile375-retry-same-data.png`) |
| ไม่มี PI/payment ซ้ำ — confirm ใช้ PI เดียว, order มี payment 1 รายการ captured | pass |
| กดรัว 3 ครั้ง (decline และหลังเปลี่ยนเป็น 4242) — confirm ไป API ครั้งละ 1 (รวม 2), payment 1 รายการ | pass |
| ล้างเลขบัตรหลัง decline — ปุ่มยังกดได้ ได้ `STRIPE_CARD_INVALID` ไม่มี request ไป API | pass |
| เปลี่ยนเป็นพร้อมเพย์แล้วกลับมาบัตร — สถานะ reset, จ่าย 4242 ได้ payment 1 รายการ | pass |
| พร้อมเพย์ confirm ได้ `validation_error`/`invalid_request_error` (route mock) → `PROMPTPAY_CONFIRM_FAILED` ไทย ไม่ใช่ข้อความบัตร ปุ่มกดได้ | pass (`qa4-promptpay-validation-error.png`) |
| เทียบ checkout — decline ขั้น review แล้ว `submit-order-button` enabled ภายใน 12ms พฤติกรรมตรงกัน | pass |
| มือถือ 375 — flow ผ่าน ข้อความตัดบรรทัดถูก ปุ่มเต็มความกว้าง | pass (`qa1-mobile375-declined-enabled.png`) |
| `stripe events resend` webhook `payment_intent.succeeded` ซ้ำ — 200, payment/capture 1/1 | pass |

ข้อสังเกต UX (ไม่ใช่ defect — checkout เหมือนกัน, spec 33a ยอมรับ): กดซ้ำโดยไม่แก้ช่อง ข้อความเปลี่ยนจาก "บัตรถูกปฏิเสธ…" เป็น "ข้อมูลบัตรไม่ถูกต้อง…" เพราะ Stripe ทำเครื่องหมายช่องเลขบัตรว่า declined

## Defects
ไม่พบ

## Screenshot
`qa1-desktop-declined-enabled.png`, `qa1-desktop-paid.png`, `qa1-mobile375-declined-enabled.png`, `qa1-mobile375-retry-same-data.png`, `qa4-promptpay-validation-error.png` (ตรวจแล้วไม่มีอีเมล/ข้อมูลลูกค้า)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #713
