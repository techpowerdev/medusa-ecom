# QA — PAY-28 กันแก้ cart เมื่อ PI ของ session Stripe ชำระแล้ว (PR #652)

spec: `docs/spec/06-payments-stripe.md` กฎข้อ 30, AC-40 · ADR-036 · commit `cdc18304`
(หลัง qa มี commit `be017482` แก้ backend เฉพาะกรณี PI `processing` ตาม review — reviewer ตรวจ red/green แล้ว ส่วนที่ผู้ใช้เห็นไม่เปลี่ยน)
สภาพแวดล้อม: prod build (backend `NODE_ENV=production pnpm --filter backend build` + `medusa start`, storefront `next build` + `next start`),
Stripe test mode จริง (บัตร 4242 / พร้อมเพย์ test), `stripe listen` ใช้ชุด event เดียวกับ CI, Playwright `--workers=1`
Playwright report/trace ฉบับเต็ม: artifact `e2e-evidence` ของ CI (14 วัน)

## ตาราง AC
| AC | Result | Evidence |
|----|--------|----------|
| AC-40 e2e (จ่ายบัตร → ใส่โค้ดระหว่างรอ webhook → ข้อความกฎข้อ 30d → order ยอดเดิม 1 รายการ, payment captured 1 รายการ) | pass | `pay-28-cart-edit-paid-guard.spec.ts` ผ่าน 2/2 (รัน 2 รอบ), 01-card-paid-cart-code-qty-409-1280.png |
| AC-40 (a) ทุก route ของกฎข้อ 30a ได้ 409 `PAYMENT_ALREADY_COMPLETED` และ session เดิมยังอยู่ (Stripe จริง) | pass | QA-1: 9 คำขอ (POST cart แก้ที่อยู่/promo_codes, POST line-items, POST/DELETE line-items/:id, POST/DELETE promotions, POST shipping-methods, POST customer) ได้ 409 ครบ, session 1 ตัว = PI เดิม, ยอด/จำนวนใน cart ไม่เปลี่ยน |
| AC-40 (b) ยังไม่จ่าย → แก้ตะกร้าได้ตามปกติ, Medusa ลบ session และ cancel PI เดิม | pass | QA-2, 05-unpaid-edit-ok-1280.png |
| AC-40 (b) `GET /store/carts/:id`, `POST .../taxes` ไม่ผ่าน guard | pass | QA-4: ทั้งสองตอบ 200 หลังจ่ายแล้ว |
| AC-40 (c) หลัง 409 webhook complete cart → order captured, payment เดียว | pass | QA-1/QA-3/QA-4: order 1 รายการ ยอด = ยอดที่จ่าย (PI amount = total × 100), capture 1 รายการ |
| AC-40 ข้อความไทยกฎข้อ 30d ใน `promotion-error` (ใส่และลบโค้ด) | pass | 01-card-paid-cart-code-qty-409-1280.png, 04-promptpay-paid-code-409-1280.png |
| AC-40 integration http (a)–(d) และ unit | CI | job ของ CI บน PR |
| พร้อมเพย์แสดง QR แล้วใช้โค้ดที่ใช้ไม่ได้ (ยอดเท่าเดิม) → คงขั้น review และ QR เดิม (session `requires_more`, AC-40 (e)) | pass | test ที่ 2 ของ `pay-28-cart-edit-paid-guard.spec.ts` (ครอบ reload ด้วย) |

## สถานการณ์จากมุมผู้ใช้ (แก้ตะกร้าจากอีกแท็บหลังจ่ายบัตร ระหว่างรอ webhook)
ช่วงรอ webhook จำลองแบบแน่นอน: ปิด `stripe listen` ระหว่าง test แล้วส่ง event `payment_intent.succeeded` จริงจาก Stripe API ไป
`/hooks/payment/stripe_stripe` พร้อมลายเซ็นของ whsec (แบบเดียวกับที่ listener ส่ง); `placeOrder` ของ storefront ถูก block (route abort)
| การกระทำ (แท็บที่ 2) | backend | ข้อความใน UI | ผล |
|---|---|---|---|
| เปลี่ยนจำนวน 1 → 2 (`/cart`) | 409 | "แก้ไขจำนวนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" (fallback), จำนวนคงเป็น 1 | pass |
| ลบโค้ดที่ใช้ก่อนจ่าย | 409 | ข้อความกฎข้อ 30d | pass |
| ใส่โค้ดใหม่ | 409 | ข้อความกฎข้อ 30d | pass |
| เปลี่ยนวิธีจัดส่ง Standard → Express | 409 | "เลือกวิธีจัดส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" (fallback) | pass (02) |
| แก้ที่อยู่แล้วกดไปขั้นจัดส่ง | 409 | "บันทึกที่อยู่ไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง" (fallback) | pass (03) |
| webhook มาถึง | — | — | order 1 รายการ ฿541 (ยอดที่จ่ายรวมโค้ดก่อนจ่าย), captured, ไม่มี PI ที่ succeeded แต่ไม่ผูก payment |
| พร้อมเพย์: สแกน QR จ่ายแล้ว → ใส่โค้ด / แก้จำนวนจากอีกแท็บ | 409 | ข้อความกฎข้อ 30d | pass (04); order ฿600 = ยอด QR |

## Negative / edge case (นอก spec)
| กรณี | ผล |
|---|---|
| submit ซ้ำ: `POST /store/carts/:id` พร้อมกัน 2 ครั้งหลังจ่าย | 409 ทั้งคู่, session ยังเป็นตัวเดียว |
| webhook replay: ส่ง `payment_intent.succeeded` เดิมซ้ำหลัง order แล้ว | ยังมี order 1 รายการ, payment 1, capture 1 |
| campaign หมดอายุ: ยังไม่จ่าย | 200 และ Medusa ไม่ใส่โค้ด (`promotions: []` — พฤติกรรมเดิม) |
| campaign หมดอายุ: จ่ายแล้ว | 409 `PAYMENT_ALREADY_COMPLETED` (guard ตอบก่อน) |
| จำนวนเกิน stock (99999): ยังไม่จ่าย | 400 `insufficient_inventory` (เดิม) |
| จำนวนเกิน stock: จ่ายแล้ว | 409 `PAYMENT_ALREADY_COMPLETED` |
| แก้ cart หลัง order ถูกสร้างแล้ว | 409 `PAYMENT_ALREADY_COMPLETED` (ไม่ใช่ 2xx) |

## Regression (`--workers=1`, prod build + Stripe test)
ผ่าน 27, ข้าม 1: core-19f-switch-payment-method, sfui-3d-payment, pay-14-stale-session (6), pay-15-promptpay-go-to-cart,
pay-9-refunded-cart-repay, pay-12-cart-error-notice (2), pay-18-cart-error-notice-clear, payments-promptpay-fallback-cap (2),
payments-promptpay-already-paid (2), payments-promptpay-race, core-40-discount-action-race, core-4j-checkout-discount-address,
core-48-cart-insufficient-stock (2), fs-21-customer-limit (3), pay-28-cart-edit-paid-guard (2) · ข้าม: pay-19-promptpay-refunded-reload
(ต้องใช้ secret ของ CI — รอ CI)
log ของ backend: ไม่มี `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` ของ PI ใน test (บรรทัดที่พบเป็น PI ของ agent อื่นในบัญชี Stripe test เดียวกัน ไม่อยู่ใน DB ของ QA)

## Defect
ไม่มี AC ที่ fail

## ข้อสังเกต (ไม่ใช่ AC fail)
- U-1: หลังจ่ายแล้ว การแก้จำนวน เปลี่ยนวิธีจัดส่ง และแก้ที่อยู่ แสดงข้อความ fallback "…กรุณาลองใหม่อีกครั้ง" ตามที่กฎข้อ 30d ยอมรับไว้
  (action ที่ใช้ `sdk` ไม่ได้เก็บ code) แต่ผู้ใช้จะลองซ้ำทั้งที่จะล้มจนได้ order — เสนอเป็น follow-up ให้ข้อความกฎข้อ 30d ขึ้นทุก action แก้ตะกร้า
- U-2 (จากการอ่านโค้ด ยังไม่ได้ทดสอบ): `modules/checkout/components/payment/index.tsx` เลือก `activeSession` ด้วย `status === "pending"` เท่านั้น
  เมื่อ session พร้อมเพย์เป็น `requires_more` แล้วผู้ใช้กด "แก้ไข" วิธีชำระ อาจไม่เห็นพร้อมเพย์ถูกเลือกไว้ (ขั้น review ไม่เด้ง — ยืนยันแล้ว)

## Screenshot
- 01-card-paid-cart-code-qty-409-1280.png — หน้าตะกร้าหลังจ่ายบัตร: ลบโค้ดได้ข้อความกฎข้อ 30d, แก้จำนวนได้ข้อความ fallback และจำนวนคงเดิม
- 02-card-paid-delivery-409-1280.png — เปลี่ยนวิธีจัดส่งหลังจ่าย: radio คง Standard + ข้อความไทย
- 03-card-paid-address-409-1280.png — แก้ที่อยู่หลังจ่าย: ข้อความไทย
- 04-promptpay-paid-code-409-1280.png — พร้อมเพย์จ่ายแล้ว ใส่โค้ด: ข้อความกฎข้อ 30d, ยอด ฿600 เท่าเดิม
- 05-unpaid-edit-ok-1280.png — ยังไม่จ่าย: แก้จำนวนเป็น 2 และใส่โค้ดได้ ยอดเปลี่ยนเป็น ฿1,072
