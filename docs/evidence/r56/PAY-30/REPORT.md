# QA — PAY-30 (PR #716) แก้ตะกร้าหลังจ่ายแล้วแต่ webhook ยังไม่มา

- spec: `docs/spec/06-payments-stripe.md` กฎข้อ 32, AC-232
- production build (backend จาก `.medusa/server`, `next build` + `next start`), DB/Redis แยกของ qa, Stripe test mode
- ฉาก "จ่ายแล้วแต่ webhook ยังไม่มา": ปิด `stripe listen` ก่อนจ่าย → แก้ตะกร้าครบทุก action → ส่ง event `payment_intent.succeeded` ของ PI นั้นเข้า `/hooks/payment/stripe_stripe` (เซ็นด้วย whsec ของ qa) และส่งซ้ำอีกรอบเพื่อทดสอบ replay

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-232 | e2e `pay-30-cart-edit-paid-message.spec.ts`: จ่ายบัตร 4242 → แท็บ /th/cart เลือกจำนวนใหม่ → `product-error-message` = `CART_EDIT_PAID_MESSAGE`, order 1 รายการยอดเดิม | pass | ac232-card-qty-paid.png |
| AC-232 | ลบสินค้าหลังจ่าย (ก่อน webhook) → `cart-item-remove-error` = ข้อความกฎ 32, line ยังอยู่ | pass | ac232-card-delete-paid.png |
| AC-232 | เปลี่ยนวิธีจัดส่ง (ขั้น delivery) → `delivery-option-error-message` = ข้อความกฎ 32 | pass | ac232-card-delivery-paid.png |
| AC-232 | แก้ที่อยู่ (ขั้น address) → `address-error-message` = ข้อความกฎ 32 | pass | ac232-card-address-paid.png |
| AC-232 | พร้อมเพย์ มือถือ 375: จำนวน/ลบ/วิธีส่ง/ที่อยู่ = ข้อความกฎ 32 → webhook → order 1 รายการยอดเดิม | pass | ac232-promptpay-375-qty-paid.png |
| AC-232 | e2e AC-40 (`pay-28-cart-edit-paid-guard`), `core-19c-delete-button-error`, `sfui-21e-action-errors` | pass | 12 passed (`--workers=1`) |
| AC-232 | unit `pay-30-cart-edit-paid-message`, `core-82-medusa-fetch`, `delete-line-item` | pass | vitest 56 passed |

ทุก action ได้ "ได้รับชำระเงินของตะกร้านี้แล้ว ระบบกำลังสร้างคำสั่งซื้อ จึงแก้ไขตะกร้าไม่ได้ในขณะนี้" (ไม่ใช่ "…กรุณาลองใหม่อีกครั้ง"); ตะกร้าไม่เปลี่ยน (total, items+quantity, shipping method, address_1, `completed_at = null`) → webhook มา → ภายใน 30 วินาทีได้ order 1 รายการ ยอดเดิม captured

## Edge / negative
| กรณี | ผล |
|------|----|
| เลือกจำนวนซ้ำสองครั้ง (2 แล้ว 3) ระหว่างรอ webhook | ข้อความกฎ 32 ทั้งสองครั้ง ตะกร้าไม่เปลี่ยน |
| ส่งที่อยู่ซ้ำสองครั้งติดกัน | ข้อความกฎ 32 ทั้งสองครั้ง |
| replay webhook `payment_intent.succeeded` เดิม | 200, order ยังมี 1 รายการ |
| พร้อมเพย์ (สแกนแล้ว ปิดหน้า QR ก่อน poll) | ข้อความกฎ 32 ทุก action, order 1 รายการ |
| regression ตะกร้าที่ยังไม่จ่าย: เปลี่ยนวิธีส่ง, ที่อยู่ + billing แยก, ส่วนลด 10%, จำนวน 2, ลบ | ทำงานปกติ; ที่อยู่/billing บันทึกจริง (ทางใหม่ผ่าน `medusaFetch` + revalidate) |
| e-voucher | ไม่มี action แก้ตะกร้าแบบ e-voucher ใน flow นี้ — ไม่ได้ทดสอบ |

## ข้อสังเกตนอก AC (ไม่ block — บันทึก backlog)
1. ที่ 1280px ตอน `cart-item-remove-error` แสดงข้อความยาว คอลัมน์ "ราคา" ของแถวสินค้าถูกดันออกขอบ (หัวตารางเหลือ "ราค") — layout เดิมของ `DeleteButton` (ภาพ ac232-card-delete-paid.png); 375px ไม่เกิด
2. แท็บตะกร้าเดิมหลัง webhook สร้าง order: reload /th/cart ยังแสดงตะกร้าที่ complete แล้วพร้อมปุ่ม "ไปชำระเงิน" (cookie `_medusa_cart_id` ค้างเพราะ placeOrder ของ browser ถูก abort) — นอกขอบเขต PAY-30
3. log backend มี "PaymentSession … was not found" จาก event ของ PI ของ agent อื่นในบัญชี test เดียวกัน — ไม่เกี่ยวกับ PR

## Defects
ไม่พบใน AC-232

## Screenshot
`ac232-card-qty-paid.png`, `ac232-card-delete-paid.png`, `ac232-card-delivery-paid.png`, `ac232-card-address-paid.png`, `ac232-promptpay-375-qty-paid.png` (อีเมลถูก mask, ตรวจทุกรูปแล้ว)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #716
