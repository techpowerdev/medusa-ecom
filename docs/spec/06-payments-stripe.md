# 06 Payments — บัตรผ่าน Stripe + PromptPay ไทย

สถานะ: draft
เป้าหมาย (เจ้าของ): รับชำระด้วยบัตรเครดิต/เดบิตและ PromptPay ผ่าน Stripe
การตัดสินใจ: ใช้ Stripe provider ที่มีมากับ Medusa, capture อัตโนมัติ (ADR-007) **ไม่มี custom payment code**
ข้อยกเว้นที่ owner ยอมรับ: ADR-015 (accepted 2026-10-26) — guard + alert สำหรับ race QR หมดอายุ × จ่ายสำเร็จ (กฎข้อ 7, PAY-6)
ตรวจสอบแล้ว (เอกสาร Medusa, 2026-10): `@medusajs/medusa/payment-stripe` ลงทะเบียน
`pp_stripe_stripe` (บัตร) และ `pp_stripe-promptpay_stripe` (PromptPay); Medusa มี webhook route ต่อ provider แต่เราลงทะเบียน
endpoint **เดียว** `{server}/hooks/payment/stripe_stripe` รับ event ของทั้งบัตรและ PromptPay (ADR-023 — signing secret ต่อ endpoint
แต่ `STRIPE_WEBHOOK_SECRET` ใส่ได้ค่าเดียว) ห้ามลงทะเบียน `{server}/hooks/payment/stripe-promptpay_stripe`

## สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|------|-----------------|-----|
| ชำระด้วยบัตร (3DS) | `pp_stripe_stripe` | ใช้ตามเดิม |
| PromptPay QR | `pp_stripe-promptpay_stripe` | ใช้ตามเดิม |
| Payment sessions, authorize, capture, refund | Payment module + core flows | ใช้ตามเดิม |
| จัดการ webhook + idempotency | `/hooks/payment/*` | ใช้ตามเดิม |
| ชำระเงินสำหรับ (draft) order ที่มีอยู่แล้ว | Order payment collection + store payment routes | ใช้ตามเดิม (group buy, spec 04) |
| storefront อ่าน draft order + payment collection/session ของ order | **ไม่มี** ใน Store API 2.22.1 (`GET /store/orders*` กรอง draft, ไม่มี GET payment collection) | route อ่านอย่างเดียวของ GB-8 (spec 04 กฎข้อ 21, **ADR-016 accepted** owner 2026-10-27) — PAY-3b ใช้ |
| Checkout ด้วย Stripe Elements ใน storefront | Next.js starter | ขยายเพื่อรองรับ PromptPay + หน้าชำระเงินของ order |
| Admin: เปิดใช้ provider ต่อ region, refund | Admin | ตั้งค่า |
| ยกเลิก PaymentIntent เดิมเมื่อเปลี่ยน session | สร้าง session ใหม่ → Medusa ลบ session เดิม → Stripe provider cancel PI — **แต่ลบ session ได้แม้ PI `succeeded`** (PAY-5, ADR-015) | ขยาย: guard ก่อนสร้าง session ใหม่ (PAY-6, กฎข้อ 7) |
| อ่านสถานะ PI ของ session เดิม (ไม่เรียก Stripe ตรง) | `paymentModule.authorizePaymentSession(id)` → provider `authorizePayment` → `getPaymentStatus` ของ Stripe provider (ตรวจกับ source 2.22.1 ใน ADR-015) | ใช้ตามเดิมใน guard ของ PAY-6 |
| lock ข้าม request | Locking module (`Modules.LOCKING`) key `cart_id` (key เดียวกับ `processPaymentWorkflow`) | ใช้ตามเดิมใน guard ของ PAY-6 |
| อ่าน/ตรวจ webhook ของ provider | `paymentModule.getWebhookActionAndData(input)` (ที่ core subscriber ของ `payment.webhook_received` ใช้) | ใช้ตามเดิมใน subscriber alert ของ PAY-6 |
| ส่งอีเมล alert | Notification module + Resend provider ที่มีอยู่ | ใช้ตามเดิม |
| refund payment ที่ collection ไม่ผูก order | `refundPaymentsWorkflow` (core-flows 2.22.1) — Medusa ใช้เองใน `compensatePaymentIfNeededStep` ของ `completeCartWorkflow` | ใช้ตามเดิมผ่าน script `medusa exec` (ADR-015 ภาคผนวก 2, AC-16c) |
| error 409 พร้อม code ของเรา | `businessErrorHandler` ของ PROMO-2 (spec 03 กฎข้อ 13) | ใช้ตามเดิม: เพิ่ม `PAYMENT_ALREADY_COMPLETED` ใน allow-list |

## การตั้งค่า
- บัญชี Stripe: นิติบุคคลไทย (PromptPay ต้องใช้บัญชี Stripe ประเทศไทย, THB)
- `medusa-config.ts`: payment module พร้อม Stripe provider id `stripe`, `capture: true`,
  `automaticPaymentMethods: false`
- Region Thailand: เปิดใช้ทั้งสอง provider
- Env: `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_KEY`
- Webhook endpoint เดียว `/hooks/payment/stripe_stripe` ลงทะเบียนใน Stripe dashboard (ADR-023); events: `payment_intent.*`

## Storefront
- ขั้นตอนชำระเงินใน checkout: "Card" (Stripe Elements) / "PromptPay" (Stripe.js `confirmPromptPayPayment(clientSecret, …,
  { handleActions: false })` แล้ว storefront แสดงรูป QR จาก `next_action` ของ PaymentIntent เอง — ไม่ใช้ PaymentElement/modal ของ Stripe
  (ปรับถ้อยคำให้ตรงกับที่ PAY-2 ทำและ reviewer ยอมรับ, 2026-10-26); poll จน webhook complete cart; หมดอายุ 10 นาที **นับจาก
  `created` ของ PaymentIntent** (สร้างตอนเลือก PromptPay ไม่ใช่ตอนแสดง QR — ดู Q3) — ครบกำหนดแล้วเช็กสถานะ PI ก่อน ถ้ายังไม่ชำระจึงสร้าง
  session ใหม่ (Medusa ลบ session เดิม → provider cancel PI เดิม))
- `/account/orders/:id/pay`: ใช้ payment component เดียวกัน ผูกกับ payment collection ของ order
  (ใช้โดย group buying) — (รอบ 10) อ่านข้อมูลจาก `GET /store/customers/me/group-buy/orders/:order_id` (GB-8) สร้าง/ต่อ session ด้วย route ของ Medusa (กฎข้อ 9)
- Error states: บัตรถูกปฏิเสธ, 3DS ล้มเหลว, PromptPay หมดอายุ → ลองใหม่ได้; cart/order ยังคงอยู่
- ต้อง login ก่อน checkout (กฎทั้งร้าน, spec 01)
- ภาษา (ADR-014, 2026-10-26): ข้อความ UI เป็นภาษาไทยตรงในโค้ด และ e2e หาด้วย test id — PAY-2 (#48) ทำไปด้วยข้อความอังกฤษแล้ว **ไม่แก้ใน #48**
  การแปลข้อความของ PAY-2 เป็นภาษาไทยอยู่ใน spec 01 CORE-4d (Depends PAY-2); PAY-3 และ PAY-5 เขียนข้อความใหม่เป็นภาษาไทย (label อังกฤษ
  ในเครื่องหมายคำพูดใน spec นี้ = ชื่อเรียก element)

## Business rules
1. ยอดเงินทั้งหมดเป็น THB ในหน่วยหลัก (major units) ของ Medusa; Stripe provider แปลงเป็นสตางค์เอง
2. order จะถูกสร้างก็ต่อเมื่อ payment session ถูก authorized/captured แล้วเท่านั้น (ค่าเริ่มต้นของ Medusa)
3. Webhook event เป็น source of truth สำหรับการชำระ PromptPay สำเร็จ
4. Refund ทำผ่าน `refundPaymentWorkflow` เท่านั้น; ห้ามเรียก Stripe API โดยตรงนอก provider — ข้อยกเว้นตาม ADR-015: PI ที่ไม่มี payment ใน Medusa
   (refund ด้วยมือใน Stripe dashboard) และ payment captured ที่ collection ไม่ผูก order (`refundPaymentsWorkflow` ผ่าน script `refund-orphan-payment.ts`, รอบ 8)
5. PaymentIntent ของ provider บัตร (`pp_stripe_stripe`) มี `payment_method_types: ["card"]` เท่านั้น (ไม่เปิด method อื่นโดยปริยาย)
   ส่งผ่านช่องทางที่ Medusa Stripe provider รองรับ (เช่น `data` ของ payment session) — ถ้าทำไม่ได้โดยไม่เขียน provider เอง ให้หยุดและเขียน ADR
6. production ห้ามมี `pp_system_default` (manual) ใน region — ADR-010 (accepted) ระดับ D1: seed ไม่ใส่ให้ใน production และ
   `check:go-live` ตรวจ region ก่อนเปิดร้าน (ไม่กัน admin เปิดเองผ่าน dashboard) ส่งมอบใน OPS-7 (spec 07)
7. (PAY-5 → ADR-015 accepted A + D, ปรับ 2026-10-26) PAY-5 พบกรณี (b): Medusa 2.22.1 ลบ session ได้แม้ PI `succeeded` → webhook หา session
   ไม่เจอ → เงินถูกตัดแต่ไม่มี order กฎที่ใช้แทน:
   (A) **guard** (PAY-6): middleware ใน `src/api/middlewares.ts` บน `POST /store/payment-collections/:id/payment-sessions` (ต่อจาก
   `authenticate("customer", ...)` + ownership ของ CORE-12 — ต้องลงทะเบียนให้รัน**หลัง** ownership (ADR-013) เพื่อไม่ให้ customer อื่น trigger
   `authorizePaymentSession` ได้, AC-13g) **ไม่เรียก Stripe SDK/API ตรง** อ่านสถานะผ่าน `paymentModule.authorizePaymentSession(id)` เท่านั้น:
   1. ทำงานเฉพาะเมื่อ collection มี session เดิมที่ `provider_id` ขึ้นต้นด้วย `pp_stripe` (ครอบทุก Stripe provider ทั้งบัตรและ PromptPay) และมี `data.id`
      ไม่ตรง → `next()` ทันทีโดยไม่เรียก provider
   2. session เดิมมี `authorized_at` หรือมี payment แล้ว → 409 ทันทีโดยไม่เรียก provider
   3. ไม่เช่นนั้นเรียก `authorizePaymentSession`: throw `MedusaError` `NOT_ALLOWED` (PI `requires_*` / `canceled` / error ของ PI) → `next()`
      (route สร้าง session นี้: r70 ยกเลิก PI ที่ยังไม่จ่ายก่อน `next()` — ดูกฎข้อ 44);
      คืน payment (PI `succeeded` / `requires_capture`) หรือคืน `null` (PI `processing`) → 409; error อื่น (เช่น Stripe ล่ม) → **fail closed**
      ส่ง error ต่อ ไม่ `next()` session เดิมยังอยู่
   4. 409 = throw `MedusaError(CONFLICT, message, "PAYMENT_ALREADY_COMPLETED")` ผ่านกลไก PROMO-2 (เพิ่ม code ใน allow-list ของ
      `businessErrorHandler`) body `{ type: "conflict", code: "PAYMENT_ALREADY_COMPLETED", message }` — ห้าม `res.status(409)` ใน middleware
   5. ครอบการตรวจด้วย lock ของ `Modules.LOCKING` key = `cart_id` ของ collection (อ่าน link ด้วย `query.graph`)
   6. เรียก module ตรงใน middleware ไม่ห่อเป็น workflow (compensation ของ `authorizePaymentSessionStep` จะ `cancelPayment` payment ที่เพิ่งสร้าง)
   หลัง 409 session เดิมไม่ถูกลบ → webhook `payment_intent.succeeded` → `processPaymentWorkflow` → complete cart แบบ idempotent (builder ยืนยันด้วย
   integration test ถ้าไม่จริง หยุดและรายงาน ห้ามเขียนการ complete cart เอง); storefront ที่ได้ code นี้แสดง `promptpay-awaiting-order`, เรียก
   `POST /store/carts/:id/complete` ของ Medusa เป็น**ทางสำรอง** (ช่องที่ D จับไม่ได้: guard สร้าง payment captured แล้วแต่ webhook ไม่มา หรือ
   `completeCartAfterPaymentStep` ล้ม → session ยังอยู่ ไม่มี alert แต่ไม่มี order) ได้ order → redirect หน้า order confirmed ไม่ได้ → poll ต่อ (AC-12, AC-12b)
   ถ้าลูกค้าปิดหน้าไปก่อน ช่องนี้ครอบด้วย runbook (AC-16) เท่านั้น
   (D) **ตาข่ายสำรอง** (PAY-6) สำหรับ race ที่เหลือ (TOCTOU ระหว่าง guard กับการลบใน route ของ Medusa — owner ยอมรับ; r70: ช่องของ route นี้ปิดด้วยกฎข้อ 44 — D เหลือเป็นตาข่ายของ flow อื่น): subscriber
   `src/subscribers/payment-webhook-orphan.ts` บน `PaymentWebhookEvents.WebhookReceived` (subscriberId แยกจาก core, อ่านอย่างเดียว) เรียก
   `paymentModule.getWebhookActionAndData(input)`; ถ้า action เป็น `captured`/`authorized` มี `session_id` แต่ `listPaymentSessions({ id: session_id })` ว่าง →
   `logger.error` หนึ่งบรรทัดขึ้นต้นด้วย `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` พร้อม `provider`, `session_id`, `amount`, `payment_intent` และ
   `payment_collection_id`/`cart_id` ถ้าหาได้ **และ** ส่งอีเมลหา `OPS_ALERT_EMAIL` ผ่าน Notification module ทันที (owner ตัดสิน 2026-10-26; env แยกจาก
   `EVOUCHER_ADMIN_EMAIL`; ไม่ตั้ง → log warn ข้ามการส่ง; ส่งล้ม → log error subscriber ไม่ล้ม) — ไม่สร้าง order/payment/refund เอง (ไม่ทำ reconciliation
   ทางเลือก B) ops refund ตาม runbook **"เงินถูกตัดแต่ไม่มี order (ADR-015)"** ใน `docs/ops/production.md` (refund ด้วยมือใน Stripe dashboard ได้เฉพาะ
   PI ที่ไม่มี payment ใน Medusa; ถ้า Medusa **มี** payment captured แต่ collection ไม่ผูก order → **ตรวจก่อน refund** แล้วใช้ script
   `apps/backend/src/scripts/refund-orphan-payment.ts` ที่เรียก `refundPaymentsWorkflow` (รอบ 8, ADR-015 ภาคผนวก 2) — ข้อยกเว้นของกฎข้อ 4; โค้ดของเราไม่เรียก
   refund ของ Stripe ตรง และไม่ refund อัตโนมัติ — แต่ Medusa refund อัตโนมัติได้เองใน `compensatePaymentIfNeededStep` ของ `completeCartWorkflow`
   เมื่อ complete ล้มหลัง capture (note "Refunded due to cart completion failure"))
8. (รอบ 9, PAY-6c — review #98) ทางสำรองของ storefront (กฎข้อ 7A, AC-12b) ต้องมี**เพดาน**: เรียก complete cart + poll รวมไม่เกิน **10 ครั้ง** (ตาม interval เดิมของ PAY-6b1)
   แล้วหยุดยิง request และแสดง `promptpay-order-delayed` (ข้อความไทย: ได้รับเงินแล้ว ระบบกำลังตรวจสอบ ให้ติดต่อร้านพร้อมลิงก์หน้า `/contact`) แทนข้อความรอ;
   ถ้าระหว่างนั้น storefront อ่านได้ว่าเงินถูกคืนแล้ว (Medusa `compensatePaymentIfNeededStep` refund เมื่อ complete ล้ม) แสดง `promptpay-refunded` (ข้อความไทย: ชำระไม่สำเร็จ
   เงินจะคืนตามรอบของธนาคาร) และให้เริ่มชำระใหม่ได้ — สัญญาณ "คืนแล้ว" ต้องมาจาก field ที่ Store API คืนจริง (builder ตรวจ 2.22.1 เช่น สถานะ payment collection/payment
   sessions ของ cart ที่อ่านผ่าน data function เดิม) ห้ามเพิ่ม store route ใหม่; ถ้า Store API ไม่มีสัญญาณนี้ ให้ใช้ `promptpay-order-delayed` อย่างเดียวและรายงานใน PR
9. (รอบ 10, PAY-3a/PAY-3b — builder PAY-3 หยุดเพราะ Store API อ่าน draft order ไม่ได้) หน้า `/<cc>/account/orders/:id/pay` (ต้อง login; `:id` = order id ตามลิงก์อีเมลของ GB-4):
   (a) อ่านข้อมูลจาก route ของ GB-8 เท่านั้น (404 → หน้า not-found ของ Next ตอบ HTTP 404); (b) แสดงฟอร์มชำระเงิน (`order-pay-form`) เฉพาะเมื่อ `membership.status = "awaiting_payment"`,
   `now < group.pay_deadline_at` และมี payment collection สถานะยังไม่ `completed` — กรณีอื่นแสดงสถานะภาษาไทยแทนฟอร์ม: ชำระแล้ว (`order-pay-paid`), หมดเวลา/ยกเลิก (`order-pay-closed`),
   รอกลุ่ม (`order-pay-waiting`); (c) เลือกบัตร/พร้อมเพย์แล้วสร้าง session ด้วย `POST /store/payment-collections/:id/payment-sessions` ของ Medusa (ใช้ component บัตร/พร้อมเพย์เดิมของ
   checkout ไม่ copy) — ไม่มี custom payment route; (d) ได้ 409 `PAYMENT_ALREADY_COMPLETED` → **poll route ของ GB-8 อย่างเดียว** (ไม่เรียก complete cart — ภาคผนวก ADR-015) จน
   `payment_status`/สถานะ membership เปลี่ยน แล้วแสดง `order-pay-paid`; poll มีเพดานแบบเดียวกับกฎข้อ 8 (10 ครั้ง แล้วแสดง `promptpay-order-delayed`);
   (d2) (รอบ 12, review #157/#184) การสร้าง session ได้ **non-2xx ทุกแบบ** (รวม network error) **ยกเว้น** 409 code `PAYMENT_ALREADY_COMPLETED` (→ ข้อ d) และ 401 (→ ไปหน้า login
   ตามเดิม) — เช่น 400 `invalid_data`, 500 `unknown_error`, 409 `invalid_state_error` ที่ไม่มี code ของเรา (Medusa map `QUERY_RUNNER_RELEASED`/`TRANSACTION_*` เป็น 409) → อ่าน route
   ของ GB-8 **1 ครั้ง** แล้วตัดสินจาก**สถานะ** ไม่ดู status code/ข้อความ error: ถ้า predicate "มีการชำระแล้ว" เป็นจริง → เข้าทางเดียวกับ (d) (poll GB-8 อย่างเดียว เพดานเดิม
   นับรวมการอ่านครั้งแรกนี้, ไม่แสดง error) — ครอบกรณี guard แพ้ race กับ webhook (หมายเหตุรอบ 6/12: Stripe จริงได้ 500, mock ที่ cancel สำเร็จได้ 400); ถ้าเป็นเท็จ → แสดง error
   ภาษาไทย `order-pay-error` และ render ตามข้อ (b) จากข้อมูลที่เพิ่งอ่าน (ยังเข้าเงื่อนไข → ฟอร์มเดิมให้ลองใหม่) ไม่ poll ต่อ;
   **predicate "มีการชำระแล้ว"** = pure function ตัวเดียวที่ใช้ทั้ง (d) และ (d2) (unit Vitest) จาก response ของ GB-8 (ปัจจุบันคืนครบแล้ว: `order.payment_status`,
   `order.payment_collections[].status`, `order.payment_collections[].payment_sessions[].status` — ไม่ต้องแก้ GB-8) จริงเมื่อข้อใดข้อหนึ่ง:
   `payment_sessions[].status` ∈ `authorized`/`captured` (ครอบช่วงที่สร้าง payment แล้วแต่ `payment_status` ยัง `not_paid`); หรือ collection `status` ∈ `authorized`/`partially_authorized`/
   `partially_captured`/`completed`; หรือ `payment_status` ∈ `authorized`/`partially_authorized`/`partially_captured`/`captured` — `partially_*` อยู่**ใน** เพราะแปลว่ามี payment บน PI แล้ว
   (สร้าง session ใหม่เสี่ยงตัดเงินซ้ำ; ถ้าไม่ไปถึง captured จะจบที่ `promptpay-order-delayed` ให้ติดต่อร้าน); `payment_status` `refunded`/`partially_refunded` **ไม่อยู่ในรายการ**
   (ไม่ทำให้จริงด้วยตัวเอง) เพราะเกิดจาก admin refund หลัง capture ไม่ใช่ผลของ race ตอนสร้าง session — และไปไม่ถึง (d2) จากฟอร์ม เพราะ collection ของ order ที่ capture แล้วเป็น
   `completed` ซึ่งข้อ (b) ไม่แสดงฟอร์มตั้งแต่ต้น (ถ้าเกิดขึ้น predicate จริงจาก collection `completed` และหน้าแสดงตามข้อ (b) เหมือนเดิม);
   `not_paid`/`awaiting`/`requires_action`/`canceled` และ session `pending`/`requires_more`/`error`/`canceled` อยู่นอก — เหตุผลที่ไม่ match status code/ข้อความ: ฝั่งที่แพ้ race
   ได้ code ต่างกันตามว่า provider cancel สำเร็จหรือไม่ และข้อความมาจาก MikroORM/Stripe ที่เปลี่ยนได้เมื่อ bump เวอร์ชัน ส่วนสถานะใน GB-8 เป็นสัญญาของเราเอง;
   (d3) (รอบ 12, review #189) กลับมาที่หน้า pay จาก redirect ของ Stripe (3DS/พร้อมเพย์) ที่ query มี `payment_intent` + `redirect_status`: `succeeded`/`processing` → เข้าทาง poll GB-8
   ของข้อ (d) ทันทีโดยไม่แสดงฟอร์มเดิม (webhook อาจยังไม่มา); `failed`/`requires_payment_method` → `order-pay-error` + ฟอร์มตามข้อ (b); ใน (d2) ถ้าการอ่าน GB-8 ล้มเอง → แสดง
   `order-pay-error` ไม่ poll ต่อ — ปลอดภัยเพราะถ้าเงินเข้าแล้ว การลองใหม่ได้ 409 `PAYMENT_ALREADY_COMPLETED` จาก guard (PAY-6a) และเข้าทาง (d) ไม่ตัดเงินซ้ำ (ใส่ comment นี้ในโค้ด)
   (e) ข้อความไทยตรงในโค้ด + path ใหม่ใน ESLint rule (spec 01 CORE-4 กฎข้อ 4)

## Acceptance criteria
- AC-1 บัตร `4242…` → สร้าง order สำเร็จ, `payment_status=captured`
- AC-2 บัตรที่ต้องผ่าน 3DS (`4000 0027 6000 3184`) → แสดง 3DS modal → สำเร็จ
- AC-3 บัตรถูกปฏิเสธ (`4000 0000 0000 0002`) → แสดง error, ไม่มีการสร้าง order
- AC-4 PromptPay: แสดง QR; เมื่อ confirm PaymentIntent ใน test mode → webhook → สร้าง order
  พร้อม `payment_status=captured`
- AC-5 PromptPay ไม่ชำระภายใน 10 นาที → session ถูกยกเลิก, cart ยังใช้งานได้
- AC-6 (ปรับรอบ 8 ตาม PAY-4 #94) Admin refund ฿100 บน order ที่ captured แล้วยอด ฿600 (refund บางส่วน) → มี Stripe refund ฿100 เกิดขึ้น;
  order มี `payment_status=partially_refunded` (refund เต็มยอด → `refunded`) และ Medusa 2.22.1 สร้าง credit line ของ order จากการ refund
  (พฤติกรรมของ `refundPaymentWorkflow` → `createOrderRefundCreditLinesWorkflow` ใช้ตามเดิม) — **e2e ของ #94 ยังไม่ assert credit line**: เพิ่ม assertion
  (`GET /admin/orders/:id` มี `credit_lines` 1 รายการที่ยอดสัมบูรณ์ = 100) ใน task ถัดไปที่แตะ e2e refund (GB-N1)
- AC-7 ชำระ draft order ผ่าน `/account/orders/:id/pay` ด้วย PromptPay → captured
- AC-8 การส่ง webhook ซ้ำต้องไม่ทำให้ capture/refund ซ้ำ
- AC-9 สร้าง payment session บัตรจาก checkout → PaymentIntent ใน Stripe test mode (อ่านผ่าน Stripe API/MCP ด้วย id ใน session `data`)
  มี `payment_method_types` เท่ากับ `["card"]`; session PromptPay มี `["promptpay"]`
- AC-10 (PAY-7, ADR-023) CI มี listener เดียวไป `/hooks/payment/stripe_stripe`; AC-1 และ AC-4 ผ่าน และ `check-stripe-webhooks.sh`
  ยืนยัน `payment_intent.succeeded` ถึง path นั้นตอบ 2xx
- AC-11 (PAY-5, กฎข้อ 7) Given cart ที่มี session PromptPay และ PI อยู่สถานะ `requires_action` When test confirm PI ให้ `succeeded` ผ่าน
  Stripe test API แล้ว**ทันที**เรียกขั้นหมดอายุแบบเดียวกับ storefront (`POST /store/payment-collections/:id/payment-sessions` ด้วย provider
  PromptPay เดิม) Then ภายใน 60 วินาที cart ถูก complete เป็น order ที่ `payment_status=captured` และไม่มี payment ที่ captured ค้างโดยไม่มี
  order (ตรวจ PI ใน Stripe: `status=succeeded` ↔ มี order อ้าง PI นั้น) (integration กับ Stripe test mode หรือ e2e)
  — PAY-5 ยืนยันว่าเป็นกรณี (b) (ADR-015): test อยู่ในสถานะ `test.fixme` ใน `e2e/payments-promptpay-race.spec.ts` **PAY-6a เปิด test นี้และต้องผ่าน**
  โดยเพิ่มเงื่อนไข: request สร้าง session ใหม่นั้นได้ 409 code `PAYMENT_ALREADY_COMPLETED` และ session เดิมยังอยู่
- AC-12 (PAY-6b, เดิม PAY-5) Given ขั้นสร้าง session ใหม่ตอนหมดอายุได้ 409 `PAYMENT_ALREADY_COMPLETED` When storefront ได้ response นี้ Then แสดง
  `data-testid="promptpay-awaiting-order"` และ poll ต่อจนไปหน้า order confirmed — ไม่แสดง `promptpay-expired`; error อื่น → พฤติกรรมเดิม
  (e2e, mock response ของ route ได้)
- AC-12b (PAY-6a ส่วน backend/integration, PAY-6b ส่วน storefront/e2e; กฎข้อ 7A ทางสำรอง) Given ได้ 409 `PAYMENT_ALREADY_COMPLETED` และ webhook **ไม่มา** (CI: ไม่ส่ง event / mock) When storefront ได้ response นี้
  Then storefront เรียก `POST /store/carts/:id/complete` (ผ่าน data function เดิมของ starter) อย่างน้อย 1 ครั้ง และเมื่อได้ `type: "order"` redirect ไปหน้า
  order confirmed ของ order นั้น; complete ตอบ error → แสดง `promptpay-awaiting-order` และ poll ต่อ (ไม่แสดง `promptpay-expired`); webhook มาพร้อมกัน → ได้
  order เดียว (lock `cart_id` ของ `completeCartWorkflow`) (e2e + integration: complete cart ที่ guard authorize แล้วได้ order `payment_status=captured` 1 รายการ)
  — หมายเหตุ r73 (PAY-N11, กฎข้อ 50h): "complete ตอบ error" แบบ processing/network ไม่แสดงกล่อง error เพิ่มแล้ว (มีแค่ `promptpay-awaiting-order` + poll ต่อ; เพดาน → `promptpay-order-delayed`)
- AC-13 (PAY-6a, กฎข้อ 7A) Given collection ที่มี session Stripe 1 รายการ (`pp_stripe_stripe` หรือ `pp_stripe-promptpay_stripe`) When customer เจ้าของ
  `POST /store/payment-collections/:id/payment-sessions` Then:
  (a) `authorizePaymentSession` คืน payment (PI `succeeded`/`requires_capture`) หรือคืน `null` (PI `processing`) → 409 body
  `{ type: "conflict", code: "PAYMENT_ALREADY_COMPLETED", message }` session เดิมยังอยู่และไม่มี session ใหม่;
  (b) session เดิมมี `authorized_at` แล้ว → 409 เหมือน (a) และ `authorizePaymentSession` ไม่ถูกเรียก;
  (c) `authorizePaymentSession` throw `NOT_ALLOWED` (PI `requires_action`/`requires_payment_method`/`canceled`) → 200 session ใหม่ (พฤติกรรมเดิมของ Medusa);
  (d) `authorizePaymentSession` throw error อื่น → ไม่ใช่ 2xx และ session เดิมยังอยู่;
  (e) collection ที่มีเฉพาะ session `pp_system_default` → `authorizePaymentSession` ไม่ถูกเรียก และได้ 200;
  (f) โค้ดของ guard ไม่ import `stripe` (unit test ตรวจ source หรือ lint rule);
  (g) ลำดับ middleware (ADR-013): ไม่มี token → 401; customer B ที่ไม่ใช่เจ้าของ collection (ของ cart หรือ order) → 404 **และ**
  `authorizePaymentSession` ไม่ถูกเรียก (spy), ไม่มี payment ใหม่บน collection, session ของ A ยังอยู่ — customer อื่น trigger การ authorize ไม่ได้
  (unit ของ guard ด้วย mock payment module + integration http)
- AC-14 (PAY-6a, กฎข้อ 7A) Given guard ตอบ 409 แล้ว (session ถูก authorize เป็น payment) When รัน `processPaymentWorkflow` ด้วย action `captured` ของ session นั้น
  Then cart ถูก complete เป็น order `payment_status=captured` มี payment 1 รายการ; รันซ้ำ → ไม่มี capture/order เพิ่ม (integration)
- AC-15 (PAY-6b, กฎข้อ 7D) Given event `payment.webhook_received` ที่ `getWebhookActionAndData` คืน action `captured` (หรือ `authorized`) กับ `session_id`
  ที่ไม่มีใน DB และตั้ง `OPS_ALERT_EMAIL=ops@x.test` When subscriber `payment-webhook-orphan` ทำงาน Then มี notification 1 รายการ `to="ops@x.test"` ที่มี
  PI id และมี log ระดับ error ขึ้นต้นด้วย `PAYMENT_WEBHOOK_SESSION_NOT_FOUND`; Given `session_id` มีอยู่ Then ไม่มี log/notification; Given ไม่ตั้ง env
  Then ไม่มี notification และมี log warn; Given notification provider throw Then subscriber ไม่ throw และมี log error; ไม่มี payment/order/refund ถูกสร้าง
  โดย subscriber ทุกกรณี (integration, mock notification provider + mock payload)
- AC-16 (PAY-6b) Given `docs/ops/production.md` Then มีหัวข้อ "เงินถูกตัดแต่ไม่มี order (ADR-015)" ที่ระบุ: ค้นหา PI ใน Stripe dashboard (จาก alert
  `PAYMENT_WEBHOOK_SESSION_NOT_FOUND`), ยืนยันว่าไม่มี order อ้าง PI, refund เต็มจำนวนใน Stripe dashboard, แจ้งลูกค้า, บันทึก incident; **และ**
  กรณีไม่มี alert (ลูกค้าแจ้ง/พบ PI `succeeded` ที่ไม่มี order แต่ Medusa มี payment captured บน payment collection ของ cart ที่ยังไม่ complete): ให้ลูกค้า
  เปิดหน้า checkout ของ cart นั้นอีกครั้ง (storefront เรียก complete ตาม AC-12b) หรือ refund ตามขั้นเดิมถ้า complete ไม่ได้ — หัวข้อมีคำว่า
  `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` และ `PAYMENT_ALREADY_COMPLETED`; (รอบ 6) มีหัวข้อย่อยกรณี guard fail closed ถาวร (retrieve PI ไม่ได้ → cart สร้าง session
  ใหม่ไม่ได้) พร้อมขั้นแก้; และมีบรรทัด `OPS_ALERT_EMAIL=` ใน `apps/backend/.env.example` (unit test อ่านไฟล์)
- AC-16b (PAY-6b2 #97, รอบ 8, ADR-015 ภาคผนวก 2) Given หัวข้อ runbook ของ AC-16 Then มีหัวข้อย่อยกรณี "payment captured แต่ collection ไม่ผูก order" ที่มีขั้นตามลำดับ:
  ลอง complete cart ก่อน → "ตรวจก่อน refund" (`refunds` จาก `GET /admin/payments/:id` + PI ใน Stripe; อ้างข้อความ "Refunded due to cart completion failure")
  → รัน `refund-orphan-payment.ts` ด้วย `medusa exec` เมื่อยังไม่ refund → ลูกค้า logout ทิ้ง cart เดิม → เฝ้า Orders จนพ้นช่วง Stripe retry webhook พร้อมข้อความ
  "ห้าม fulfill" และ "ห้าม cancel" (เหตุผล `cancelOrderWorkflow` refund ซ้ำ) → บันทึก incident; และไม่มีขั้นที่สั่ง refund payment นี้ใน Stripe dashboard
  (unit test อ่านไฟล์ grep คำสำคัญ: "ตรวจก่อน refund", `refund-orphan-payment`, "Refunded due to cart completion failure", "ห้าม fulfill", "ห้าม cancel")
- AC-16c (PAY-6b2 #97, รอบ 8) Given payment captured บน collection ของ cart ที่ไม่มี order (สร้างผ่าน mock provider) When รัน script `refund-orphan-payment.ts`
  ด้วย payment id Then payment มี refund 1 รายการเท่ายอดที่ capture (ผ่าน `refundPaymentsWorkflow` — provider ถูกเรียก refund 1 ครั้ง); When รันซ้ำ Then ไม่มี refund
  เพิ่มและจบด้วยข้อความว่า refund แล้ว; Given payment ที่ collection ผูก order หรือยังไม่ captured Then script ไม่ refund และ exit ≠ 0 พร้อมเหตุผล; source ของ
  script ไม่ import `stripe` (integration modules/http + grep)
- AC-17 (PAY-6c, กฎข้อ 8) Given storefront ได้ 409 `PAYMENT_ALREADY_COMPLETED` และ `POST /store/carts/:id/complete` ตอบ error ทุกครั้ง (route mock ใน e2e) When รอ Then จำนวน request
  complete + poll รวม ≤ 10, หลังครบเห็น `promptpay-order-delayed` ที่มีอักษรไทยและลิงก์ `/contact`, และไม่มี request complete เพิ่มใน 30 วินาทีถัดไป; ไม่แสดง `promptpay-awaiting-order` แล้ว;
  Given สัญญาณ "คืนเงินแล้ว" ตามกฎข้อ 8 (mock response) Then เห็น `promptpay-refunded` และปุ่มเริ่มชำระใหม่ (e2e; unit Vitest ของตัวนับเพดาน)
- AC-18 (PAY-3a, กฎข้อ 9c, spec 04 กฎข้อ 22, ภาคผนวก ADR-015) Given draft order DA ของ A ที่มี payment collection PC (สร้างผ่าน `succeedGroupWorkflow` หรือ
  `createOrUpdateOrderPaymentCollectionWorkflow` ใน test) When ไม่มี token `POST /store/payment-collections/PC/payment-sessions` Then 401; B → 404 และไม่มี session ใหม่;
  A (provider `pp_system_default` หรือ mock Stripe) → 200 มี session; Given session Stripe ของ PC ที่ PI ชำระแล้ว When ยิง guard (`POST .../payment-sessions` ของ A) **พร้อมกับ**
  `processPaymentWorkflow` action `captured` ของ session เดียวกัน Then มี payment ของ session นั้นที่ `deleted_at IS NULL` **1 แถว**, ฝั่งที่แพ้ได้ 409 หรือ non-2xx ใดก็ได้, session
  เดิมไม่ถูกลบ; รัน `processPaymentWorkflow` ซ้ำ Then ไม่มี capture เพิ่ม; spy ยืนยันว่า guard ขอ lock key = `PC.id` (integration http/modules; ไม่แก้โค้ด production ถ้าผ่าน —
  ถ้าไม่ผ่านให้หยุดและรายงาน)
- AC-19 (PAY-3b, กฎข้อ 9) Given กลุ่มของ A สำเร็จแล้ว (seed ผ่าน API) When A เปิด `/th/account/orders/<DA>/pay` แล้วชำระด้วยบัตร `4242…` (Stripe test mode) Then เห็น `order-pay-paid`
  ภายใน 60 วินาทีและ payment ของ PC `captured`; ทำซ้ำด้วยพร้อมเพย์ (confirm PI ใน test mode) → `order-pay-paid` (= AC-7); When B เปิด URL เดียวกัน Then HTTP 404; Given membership
  `joined` (กลุ่มยังไม่สำเร็จ) / `cancelled` / เลย `pay_deadline_at` Then ไม่มี `order-pay-form` และเห็น `order-pay-waiting` / `order-pay-closed` ตามลำดับ (มีอักษรไทย); Given route mock
  ให้สร้าง session ได้ 409 `PAYMENT_ALREADY_COMPLETED` Then ไม่มี request `POST /store/carts/*/complete` และมี request GET route ของ GB-8 ซ้ำ ≤ 10 ครั้ง;
  (รอบ 12, กฎข้อ 9 d2 — route mock ทุกกรณี) Given สร้าง session ได้ **500** `{ type: "unknown_error" }` (= ผลจริงกับ Stripe เมื่อ guard แพ้ race) และ GB-8 ตอบ
  `payment_status=not_paid` แต่ `payment_sessions[0].status=authorized` ในครั้งแรกแล้ว `payment_status=captured` ในครั้งถัดไป Then เห็น `order-pay-paid`, **ไม่เห็น** `order-pay-error`,
  ไม่มี request `POST /store/carts/*/complete` และ request GET ของ GB-8 หลังได้ error รวม ≤ 10 ครั้ง; Given สร้าง session ได้ 400 `invalid_data` "Payment with payment_session_id ...
  already exists" และ GB-8 ตอบ `payment_status=authorized` แล้ว `captured` Then ผลเหมือนกรณี 500; Given ได้ 500 `unknown_error` / 400 `invalid_data` / 409 `invalid_state_error`
  (ไม่มี code ของเรา) และ GB-8 ตอบยังไม่ชำระ (`payment_status=not_paid`, collection `not_paid`, session `pending`) Then เห็น `order-pay-error` ที่มีอักษรไทยและ `order-pay-form`,
  request GET ของ GB-8 หลังได้ error = 1 ครั้ง (ไม่ poll ต่อ); Given ได้ 401 Then ไปหน้า login และไม่มี request GET ของ GB-8 จาก d2 (e2e, screenshot ≤ 3);
  unit Vitest ของ predicate "มีการชำระแล้ว": ตารางกรณีจริง/เท็จครบทุกค่าที่กฎข้อ 9 d2 ระบุ (รวม `partially_authorized` → จริง, `refunded` + collection `not_paid` → เท็จ,
  session `authorized` + `payment_status=not_paid` → จริง)
- AC-20 (PAY-3b2, กฎข้อ 9 d3) Given A ชำระบนหน้า pay แล้ว Stripe redirect กลับมาที่ `/th/account/orders/<DA>/pay?payment_intent=pi_x&redirect_status=succeeded` (หลัง 3DS/พร้อมเพย์) ขณะ GB-8 ยังตอบ
  `payment_status=not_paid` (webhook ยังไม่มา — route mock) แล้วครั้งถัดไป `captured` Then ไม่มี `order-pay-form` ระหว่างรอ, มี request GET ของ GB-8 ซ้ำ ≤ 10 ครั้ง และเห็น `order-pay-paid`;
  Given `redirect_status=failed` Then เห็น `order-pay-error` (อักษรไทย) และ `order-pay-form` ให้ลองใหม่; Given ข้อ d2 แล้ว request GET ของ GB-8 ล้ม (route mock 500) Then เห็น `order-pay-error`,
  ไม่ poll ต่อ และกดชำระใหม่แล้วถ้าจ่ายไปแล้ว guard ตอบ 409 `PAYMENT_ALREADY_COMPLETED` → เข้าทาง poll ของข้อ d (e2e route mock + unit Vitest ของฟังก์ชันอ่าน query)

## Test plan
- Integration (http): AC-8 โดย mock provider
- e2e: AC-1..AC-7 กับ Stripe test mode; CI รัน `stripe listen --forward-to` เพื่อให้
  webhook จริงส่งถึง runner; จำลอง PromptPay สำเร็จด้วยการ confirm PaymentIntent ใน test mode
- e2e: AC-9 (อ่าน PaymentIntent จาก Stripe test mode ระหว่าง AC-1/AC-4); CI: AC-10
- integration/e2e กับ Stripe test mode: AC-11; e2e: AC-12, AC-12b (ส่วน storefront); integration: AC-12b (complete cart หลัง guard)
- unit: guard (AC-13 a–g ด้วย mock payment module), การตรวจ runbook/env (AC-16, AC-16b); integration http: AC-13; integration: AC-14, AC-15, AC-16c
- e2e + unit (Vitest): AC-17 (PAY-6c)
- integration (http/modules): AC-18 (PAY-3a); e2e กับ Stripe test mode: AC-19 (PAY-3b1), AC-7 (PAY-3b2); e2e route mock + unit: AC-20 (PAY-3b2) — กรณี 409/400/500/401 ของ AC-19 ใช้ route mock; unit Vitest: predicate "มีการชำระแล้ว" (AC-19)

## Tasks
| ID | Task | Depends |
|----|------|---------|
| PAY-1 | ตั้งค่า Stripe provider, เปิดใช้ใน region, env, ตรวจสอบ webhook route ในเครื่องด้วย Stripe CLI (AC-8) | CORE-2 |
| PAY-2 | Storefront: ขั้นตอนชำระเงินด้วยบัตร + PromptPay, polling, error + e2e (AC-1..AC-5); `payment_method_types: ["card"]` ของ session บัตร (กฎข้อ 5, AC-9); แก้ขั้น `stripe listen` ใน `ci.yml` ที่ใส่ `--forward-to` ซ้ำ (AC-10) | PAY-1, CORE-5 |
| PAY-3 | **แยกรอบ 10** (builder หยุด: Store API อ่าน draft order ไม่ได้) → PAY-3a + PAY-3b ด้านล่าง; route อ่านข้อมูลเป็น GB-8 (spec 04, ADR-016) | — |
| PAY-3a | (เล็ก, backend test-only) integration: ownership ของ `POST /store/payment-collections/:id/payment-sessions` บน collection ของ draft order + guard × webhook พร้อมกันบน collection ของ order ตามภาคผนวก ADR-015 (กฎข้อ 9c, AC-18) — ไม่แก้โค้ด production ถ้า test ผ่าน — ☑ #157 | PAY-6a ☑, GB-4 ☑ |
| PAY-3b | **แยกรอบ 12 (session หลัก 2026-10-28)** → PAY-3b1 / PAY-3b2 ด้านล่าง — นิยามเดิม: storefront หน้า `/account/orders/:id/pay` ตามกฎข้อ 9 (อ่านจาก GB-8, component บัตร/พร้อมเพย์เดิม, 409 `PAYMENT_ALREADY_COMPLETED` → poll GB-8 อย่างเดียวมีเพดาน, non-2xx อื่นยกเว้น 401 → ตรวจสถานะ GB-8 1 ครั้งด้วย predicate "มีการชำระแล้ว" ตามกฎข้อ 9 d2; ไม่แก้ GB-8) + e2e (AC-7, AC-19) | — |
| PAY-3b1 | ☑ #189 — หน้า `/account/orders/:id/pay` (กฎข้อ 9 a, b, e) + ชำระด้วยบัตร (9c) + 409/non-2xx/predicate (9 d, d2) + e2e (AC-19) | GB-8 ☑ #145, PAY-3a ☑ #157, PAY-6c ☑ #136, #184 ☑ |
| PAY-3b2 | พร้อมเพย์บนหน้า `/account/orders/:id/pay` (กฎข้อ 9c) + e2e (AC-7) — แยก logic เปิด QR เป็น `open-qr.ts` ใช้ร่วมกับ checkout (ไม่ copy); จุดเรียกบนหน้า order อยู่นอกกฎ 31 ของ spec 05 (ไม่มี cart — affiliate ผูกกับ draft order ตอน join, spec 05 กฎ 41) ใส่ใน allow-list ของ static test AF-3c พร้อมเหตุผลนี้; (review #189) กลับจาก 3DS/redirect ของ Stripe มาที่หน้า pay: อ่าน `redirect_status`/`payment_intent` จาก query แล้วเข้าทาง poll GB-8 ของกฎข้อ 9(d) แทนการแสดงฟอร์มเดิม และ comment เรื่อง d2 อ่าน GB-8 ล้ม (กฎข้อ 9 d3) (AC-7, AC-20) — ☑ #203 | PAY-3b1 ☑ (#189) |
| PAY-4 | Refund e2e + screenshot หน้า admin (AC-6) | PAY-2 |
| PAY-5 | follow-up review PR #48 (เล็ก): race ระหว่าง QR หมดอายุกับการชำระสำเร็จ — test AC-11 ก่อนเพื่อยืนยันพฤติกรรมของ Medusa/Stripe provider เมื่อลบ session ที่ PI `succeeded` แล้ว; ถ้าเป็นกรณี (a) ของกฎข้อ 7 แก้เฉพาะ storefront ให้ poll ต่อเมื่อสร้าง session ใหม่ล้ม (AC-12); ถ้าเป็นกรณี (b) หยุดแล้วเขียน ADR (ไม่เขียน reconciliation เอง) | PAY-2 |
| PAY-6a | (◐ #82, แยกรอบ 6) ADR-015 A ฝั่ง backend: guard บน `POST /store/payment-collections/:id/payment-sessions` ตามกฎข้อ 7A (`authorizePaymentSession` เท่านั้น ไม่เรียก Stripe ตรง, lock `cart_id`/`payment_collection_id`, 409 `PAYMENT_ALREADY_COMPLETED` ผ่าน PROMO-2) + guard หลัง ownership ของ CORE-12 + เปิด test AC-11 จาก `test.fixme` + integration complete cart idempotent (AC-11, AC-13 a–g, AC-14, AC-12b ส่วน backend = integration complete cart หลัง guard) + integration race ตาม "หมายเหตุ (รอบ 6)" ด้านล่าง — **ไม่รวม** storefront (AC-12 และ AC-12b ส่วน storefront อยู่ใน PAY-6b) | PAY-5 (#65), PROMO-2 |
| PAY-6b | (แยกรอบ 6) storefront: poll ต่อเมื่อได้ `PAYMENT_ALREADY_COMPLETED` และเรียก complete cart เป็นทางสำรอง (AC-12, AC-12b ส่วน storefront) + ADR-015 D: subscriber `src/subscribers/payment-webhook-orphan.ts` (`PAYMENT_WEBHOOK_SESSION_NOT_FOUND` + อีเมล `OPS_ALERT_EMAIL`) + `OPS_ALERT_EMAIL` ใน `.env.example` + runbook ใน `docs/ops/production.md` (กฎข้อ 7D; หัวข้อ fail closed ต้องใช้วิธีที่ตรวจแล้วว่ามีจริง — ดู "ความเสี่ยงที่ยอมรับเพิ่ม" รอบ 7) (AC-15, AC-16) — ถ้าเกิน ~400 LOC แยก storefront (6b1) กับ alert + runbook (6b2) ทำขนานกันได้; **รอบ 8**: PAY-6b2 (#97) รวม AC-16b (runbook ใหม่) และ script `apps/backend/src/scripts/refund-orphan-payment.ts` + integration test (AC-16c) — ☑ #97 (6b2), #98 (6b1) | PAY-6a |
| PAY-6c | (storefront เล็ก, รอบ 9, review #98) เพดานการลองซ้ำของทางสำรอง + UI กรณีเงินถูกคืนโดย `compensatePaymentIfNeededStep` (กฎข้อ 8, AC-17) — ข้อความไทยตรงในโค้ด | PAY-6b ☑ (#97/#98), CORE-4e (spec 01 — แตะ `promptpay-payment`/`renewPromptPaySession` เดียวกัน; CORE-4e ← CORE-4d #109) |
| PAY-7 | (เล็ก, เอกสาร + CI + test) Stripe webhook endpoint เดียว `/hooks/payment/stripe_stripe` ตาม ADR-023: (1) integration ใน `stripe-webhook.spec.ts` เพิ่มกรณี session `pp_stripe-promptpay_stripe` + event `payment_intent.succeeded` ที่ POST เข้า `/hooks/payment/stripe_stripe` (ส่งซ้ำ) → order 1 รายการ `payment_status=captured`, capture 1 ครั้ง (ขยาย AC-8); (2) `ci.yml` เหลือ `stripe listen` process เดียว forward ไป `stripe_stripe` และขั้นตรวจ `check-stripe-webhooks.sh` ครั้งเดียว; (3) แก้ AC-10 เป็น "CI มี listener เดียวไป `/hooks/payment/stripe_stripe`; AC-1 และ AC-4 ผ่าน และ `check-stripe-webhooks.sh` ยืนยัน `payment_intent.succeeded` ถึง path นั้นตอบ 2xx" และแก้บรรทัด 8-9, 36 ของ spec นี้; (4) `docs/ops/production.md` หัวข้อ "Stripe webhooks" (endpoint เดียว + เหตุผล secret ต่อ endpoint, คง bullet event ไว้ให้ OPS-10), checklist ข้อ 2 + ข้อใหม่ verify ตาม ADR-023 "ผลที่ตามมา", หมายเหตุใน runbook ADR-015 ว่า `provider` ใน alert = path ของ endpoint; (5) comment `medusa-config.ts:67-68`, `apps/backend/.env.example:49`, `docs/design/sequence-diagrams.md:189`, `docs/spec/07-scaling-ops.md:51` ("endpoint ทั้งสอง" → endpoint เดียว; AC-15 ของ spec 07 ไม่ต้องแก้); (6) test: ตัดสินว่าเก็บเคส path `stripe-promptpay_stripe` เดิมใน `stripe-webhook.spec.ts:162` หรือแทนด้วยเคสใหม่ และเปลี่ยน `PROVIDER` ใน `integration-tests/http/payment-webhook-orphan.spec.ts:24` เป็น `stripe_stripe`; test ข้อ (1) ผ่านบนโค้ดปัจจุบันโดยตั้งใจ (regression guard ตอน bump ไม่ใช่ red-first — ระบุใน PR) — `check-stripe-events.sh` ไม่ต้องแก้ | ADR-023 (accepted 2026-11-12) |
(2026-11-12) PAY-7 เริ่มได้หลัง PR ของ ADR-023 merge ทำขนานกับ task อื่นได้ (ไม่แตะโค้ด production) — ต้อง merge ก่อนสร้าง webhook endpoint ใน Stripe Dashboard ของ staging/prod
PAY-3 ∥ PAY-4 ∥ PAY-5 หลัง PAY-2 (PAY-5 แตะ `promptpay-payment` เดียวกับที่ PAY-3 นำไปใช้ซ้ำ — merge PAY-5 ก่อน PAY-3 ถ้าทำพร้อมกัน ให้ rebase)
(รอบ 10) PAY-3a เริ่มได้ทันที (∥ GB-8, PAY-6c); PAY-3b หลัง GB-8 + PAY-3a + PAY-6c; GB-5 (spec 04) พึ่ง PAY-3a ไม่ใช่ PAY-3b
(รอบ 11) สถานะ: PAY-6c ☑ #136, GB-8 ☑ #145 → PAY-3b เหลือรอ PAY-3a; ข้อสังเกตจาก review/qa #136
(เพดานนับต่อการ mount ไม่ใช่ต่อ cart — reload ได้อีกชุด, refund แล้วสร้าง session ใหม่ไม่สำเร็จได้เพดานใหม่เมื่อเริ่มใหม่, unit จำลอง loop เอง, สัญญาณคืนเงินยังไม่มี integration
ผ่าน Store API จริง) — **ยอมรับใน v1** เพราะเพดานมีไว้กันลูปไม่รู้จบในหน้าเดียว (แต่ละครั้งเป็น request complete ที่ idempotent) ไม่มี task; ถ้า PAY-3b ใช้ตัวนับเดิมให้คงพฤติกรรมนี้
(รอบ 12, review #157) สถานะ: PAY-3a ☑ #157 → dependency ของ PAY-3b ครบ (GB-8 ☑ #145, PAY-3a ☑ #157, PAY-6c ☑ #136); PAY-3b เริ่มได้หลัง PR spec นี้ merge (กฎข้อ 9 d2, AC-19 ที่ปรับ)
(รอบ 12 planner, 2026-10-28) สถานะ: #184 (spec PAY-3b) ☑, PAY-3b แยกเป็น PAY-3b1 (☑ #189 — ดูบรรทัดรอบ 13) → PAY-3b2; CORE-4i (spec 01) ต้องรอทั้งสองตัว (contract error ของ action สร้าง session) — planner ไม่แก้กฎข้อ 9 ระหว่าง task ทำงาน; nit review #184 (เงื่อนไขหยุด poll ของข้อ d/d2 = `payment_status=captured`
หรือ collection `completed` ไม่ใช่เมื่อ predicate "มีการชำระแล้ว" จริงครั้งแรก — กรณี session `authorized` + `not_paid` ของ AC-19) ส่งให้ builder PAY-3b ผ่าน session หลัก; reviewer ของ PAY-3b ตรวจข้อนี้
(รอบ 13, 2026-11-03) สถานะ: PAY-3b1 ☑ #189, PAY-3b2 ◐ #203; CORE-4i (spec 01) ← #203 — รูปแบบผลของ action สร้าง session ตัดสินแล้ว (spec 01 Q-C2 = (ก) helper กลาง `{ ok } | { error }`;
ทางแยกของกฎข้อ 9 d/d2/401 คงเดิม) และ AC-20 อยู่ใน regression ของ AC-110
PAY-6a → PAY-6b (storefront ต้องได้ 409 จริงจาก guard); PAY-6c หลัง CORE-4e (∥ CORE-19b ถ้าไม่แตะไฟล์เดียวกัน — ตัวที่ merge ทีหลัง rebase); PAY-6c ควร merge ก่อน release ที่เปิดพร้อมเพย์จริง; PAY-6b แตะ `promptpay-payment` เดียวกับ PAY-3 — ตัวที่ merge ทีหลัง rebase; **ทั้ง PAY-6a และ PAY-6b**
ต้อง merge ก่อน release ที่เปิด PromptPay ให้ลูกค้าจริง
หมายเหตุ (รอบ 6, จาก #82): ข้อกังวลในภาคผนวก ADR-015 ("lock key `payment_collection_id` ของ collection ที่ไม่มี cart ไม่ตรงกับ lock ของ `processPaymentWorkflow`
→ guard กับ webhook อาจสร้าง payment ซ้อน") **ไม่เกิดจริง**: Medusa 2.22.1 มี unique index แบบ partial `IDX_payment_payment_session_id_unique`
(`payment_session_id` WHERE `deleted_at IS NULL`) จึงสร้าง payment ที่สองของ session เดียวกันไม่ได้ ไม่ต้องเพิ่ม lock/โค้ด ADR-015 ไม่เปลี่ยน
ฝั่งที่**แพ้ race** ได้ unique violation — (แก้รอบ 12 ตาม review #157/#184 ที่ตรวจกับ Medusa 2.22.1 จริง) `authorizePaymentSession_` จับ error แล้วเรียก `cancelPayment` ของ provider
ก่อน throw ต่อ ผลที่ guard ตอบจึงขึ้นกับว่า cancel สำเร็จหรือไม่: (1) cancel สำเร็จ (เช่น mock ของ PAY-3a ที่คืน canceled เสมอ) → error เดิมถูก throw → **400**
`{ type: "invalid_data", message: "Payment with payment_session_id ... already exists" }`; (2) **Stripe จริงกับ PI `succeeded`** → Stripe ปฏิเสธการ cancel → `cancelPaymentIntent` ของ
`payment-stripe` throw `Error` ธรรมดาแทน error เดิม → errorHandler ตอบ **500 `unknown_error`** — ไม่ใช่ 409 ทั้งสองกรณี; webhook ฝั่งที่แพ้ตอบ non-2xx แล้ว Stripe retry;
storefront รับทุกกรณีตามกฎข้อ 9 d2 (ตัดสินจากสถานะ GB-8 ไม่ดู code) — integration test ที่ภาคผนวกกำหนด (PAY-6a สำหรับ collection ของ cart; PAY-3a สำหรับ collection ของ order)
ต้อง assert ผลที่คาดนี้: ยิง guard กับ `processPaymentWorkflow` ของ session เดียวกันพร้อมกัน → มี payment ที่ `deleted_at IS NULL` ของ session นั้น **1 แถว**, ฝั่งที่แพ้
ได้ 409 หรือ error ใดก็ได้ที่ไม่ใช่ 2xx (400 หรือ 500 ตามข้างต้น) และ session เดิมไม่ถูกลบ; รัน `processPaymentWorkflow` ซ้ำ (จำลอง Stripe retry) → order `payment_status=captured`
ไม่มี capture/order ซ้ำ
(รอบ 12, review #157/#184) lock ของ guard บน collection ของ order (key = `PC.id`) **ไม่กันร่วม**กับ lock ของ `processPaymentWorkflow` จาก webhook — ทั้งสองเข้า
`authorizePaymentSession` พร้อมกันได้ ความถูกต้องมาจาก unique index ด้านบนเท่านั้น (ยอมรับ ไม่เพิ่ม lock/โค้ด); การที่ Medusa เรียก `cancelPayment` บน PI ที่ `succeeded` แล้ว
ไม่กระทบเงินเพราะ Stripe ปฏิเสธ (ผลคือ 500 ตามกรณี 2) — ปลอดภัยเฉพาะ automatic capture (ค่าปัจจุบัน) ดู Q8
follow-up (ไม่ใช่ task บังคับ — ทำในงานถัดไปที่แตะ test นี้): mock `cancelPayment` ใน integration test ของ PAY-3a (`payment-session-draft-order.spec.ts`) ควร throw เมื่อ PI
`succeeded` ให้ตรงกับ Stripe จริง และ assert ฝั่งที่แพ้เป็น 500 แทนแค่ `>= 400` — ดู Q9
ความเสี่ยงที่ยอมรับเพิ่ม (บันทึกรอบ 6, review #82 — ไม่มี task โค้ด):
- PI ของ**บัตร**ที่อยู่สถานะ `processing` → provider คืน `PENDING` → `authorizePaymentSession` โยน `NOT_ALLOWED` → guard `next()` → session อาจถูกลบได้
  (ตรงกับกรณี `processing` ใน "ความเสี่ยงที่เหลือ" ของ ADR-015) — ถ้า PI สำเร็จภายหลัง ตาข่าย D (PAY-6b) จับได้ (alert + refund ด้วยมือ)
- guard แบบ fail closed: ถ้า retrieve PI ล้มถาวร (เช่น PI ถูกลบ/บัญชี Stripe ผิด) cart นั้นสร้าง session ใหม่ไม่ได้เลย → runbook ของ PAY-6b ต้องมีหัวข้อวิธีแก้
  (ตรวจ PI ใน Stripe dashboard แล้วให้ลูกค้าเริ่ม cart ใหม่ หรือ ops ล้าง session ที่ค้าง) และ AC-16 ตรวจว่ามีหัวข้อนี้
  **(รอบ 7)** Medusa 2.22.1 **ไม่มี admin route ลบ payment session** — builder PAY-6b ต้องตรวจวิธีที่ทำได้จริงจาก source/docs ก่อนเขียนขั้นใน runbook (เช่น ลูกค้าเริ่ม
  cart ใหม่, หรือ script `medusa exec` ที่เรียก method ของ Payment module ที่มีอยู่จริง) และทดลองบน DB ทดสอบ; ห้ามเขียนขั้นที่อ้าง route ที่ไม่มี และห้ามแนะนำแก้ DB
  ด้วย SQL ตรง; ถ้าไม่มีวิธีที่ไม่ต้องเขียนโค้ดใหม่ ให้ runbook ใช้ "ลูกค้าเริ่ม cart ใหม่" อย่างเดียวและรายงานใน PR
- **(รอบ 8, review #97/#104 — owner ตัดสินใหม่ 2026-10-26, ADR-015 ภาคผนวก 2 accepted)** payment captured บน collection ของ cart ที่ complete ไม่ได้
  (collection ไม่ผูก order → `refundPaymentWorkflow` throw) refund ผ่าน `refundPaymentsWorkflow` ของ Medusa ด้วย script `refund-orphan-payment.ts` (`medusa exec`)
  หลังขั้น "ตรวจก่อน refund" — เพราะ `completeCartWorkflow` อาจ refund ให้เองแล้ว (`compensatePaymentIfNeededStep`) สถานะใน Medusa จึงตรงกับ Stripe (AC-16b, AC-16c)
- (รอบ 8) nit review #82 ของ PAY-6a (ย้าย constant `PAYMENT_ALREADY_COMPLETED` ไปไฟล์ errors, comment ใน test guard × webhook ว่าฝั่งที่แพ้ได้ 409/non-2xx ถือว่าผ่าน — รอบ 12: 400 `invalid_data` เมื่อ cancel สำเร็จ, 500 `unknown_error` กับ Stripe จริง)
  รวมในงานเล็ก GB-N1 (spec 04)

## Follow-up รอบ 40 (2026-11-21 — การทดสอบ manual 2026-11 บน v0.2.0; owner สั่งแก้ก่อน go-live ใน release เดียว)
ที่มา: เฟส 5 B-1 (refund ขณะมี order change ค้าง), O-2 (order #69 `payment_status=refunded` ทั้งที่จ่ายแล้ว), log หลอก ops (ดู spec 07 OPS-32)

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 40)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| refund ของ admin | `POST /admin/payments/:id/refund` → `refundPaymentWorkflow` (2.22.1) — **แต่** refund Stripe ก่อน (`refund-payment.js:138`) แล้ว `createOrderRefundCreditLinesWorkflow` (`:183`) ล้มเมื่อ order มี active order change → admin เห็น 400 แต่เงินคืนจริง, ไม่ emit `payment.refunded` (`:188`) → `flash-sale-release.ts`/`affiliate-reversal.ts` ไม่ทำงาน | ขยาย: middleware กันก่อนเข้า route (กฎข้อ 10) — ไม่ patch workflow ของ Medusa; รายงาน upstream (session หลักถาม owner ก่อนเปิด issue) |
| อ่าน order change ที่ค้าง | entity `order_change` (`status` `pending`/`requested` = active — ค่าเดียวกับที่ Medusa ใช้ตรวจ "already has an existing active order change") ผ่าน `query.graph` | ใช้ตามเดิม |
| link payment → order | `payment.payment_collection` + link `order_payment_collection` | ใช้ตามเดิมผ่าน `query.graph` |
| payment collection ของ cart | link `cart_payment_collection`, `POST /store/payment-collections` (storefront สร้างเองเมื่อ cart ไม่มี) | ใช้ตามเดิม (ADR-025) — dismiss link ด้วย workflow ของเรา + compensation |

### Business rules (รอบ 40)
10. (PAY-8 — B-1; owner "กันที่ backend" 2026-11-21) middleware บน `POST /admin/payments/:id/refund` (หลัง auth ของ admin ที่ Medusa ใส่ให้):
    (a) หา order ของ payment (`payment.payment_collection` → `order_payment_collection`); ไม่มี order → `next()` (พฤติกรรมเดิม — script `refund-orphan-payment.ts` ใช้ `refundPaymentsWorkflow` ไม่ผ่าน route นี้อยู่แล้ว);
    (b) order มี `order_change` ที่ `status ∈ {pending, requested}` (return/claim/exchange/order edit ที่ค้าง) → throw `MedusaError(NOT_ALLOWED, "Cannot refund while this order has an active return, claim, exchange or edit. Confirm or cancel it first.")`
        → **400** ก่อนเรียก provider (ไม่มี refund ใน Stripe, payment ไม่เปลี่ยน); ไม่มี → `next()`;
    (c) ข้อความอังกฤษ (admin) ห้ามเรียก Stripe ตรง; ไม่แตะ `refundPaymentWorkflow`; ลงทะเบียนใน admin middlewares ของเรา (ไฟล์ใหม่ `src/api/admin/payments/middlewares.ts` spread เข้า `middlewares.ts`)
    (d) (แก้ตาม review #425) เส้นทาง refund อัตโนมัติของ group buy (ADR-024 ข้อ c) ใช้ `refundPaymentsWorkflow` ที่ไม่สร้าง credit line จึงไม่ผ่าน route นี้และไม่ต้องใช้ helper นี้
    (e) รายงาน upstream เรื่อง `refundPaymentWorkflow` คืนเงินก่อนสร้าง credit line — **owner อนุมัติให้เปิด issue 2026-11-21** (session หลักเปิด; ร่างอยู่ใน PR body ของ PAY-8)
11. (PAY-9 — O-2, ADR-025 accepted 2026-11-21) payment collection ของ **cart** ที่ยังไม่มี order และมี payment ที่ capture แล้วถูกคืนครบ (`MathBN` จาก `raw_*`) เมื่อลูกค้าสร้าง session ใหม่
    (`POST /store/payment-collections/:id/payment-sessions`) → dismiss link cart ↔ collection (workflow + compensation, lock `cart_id`) แล้วตอบ **409** `{ type: "conflict", code: "PAYMENT_COLLECTION_RESET", message }`
    (code ใน allow-list ของ PROMO-2); storefront (`initiatePaymentSession`) ได้ code นี้ → อ่าน cart ใหม่ แล้วเรียกซ้ำ **1 ครั้ง** (สร้าง collection ใหม่ด้วย route ของ Medusa) — ครั้งที่สองยังได้ code เดิม → error ไทยทั่วไป;
    collection ที่ผูก order, ไม่มี payment, หรือมี payment ที่ยังไม่คืนครบ → `next()` (พฤติกรรมเดิม); ลำดับ middleware ตาม ADR-025

### Acceptance criteria (รอบ 40)
- ☑ AC-21 (PAY-8, กฎข้อ 10) integration http (admin JWT, mock Stripe provider ที่นับการเรียก `refundPayment`) — **ล้มบน develop** ก่อน:
  (a) order captured ฿600 + return request ที่ยังไม่ confirm (`POST /admin/returns` + request) When `POST /admin/payments/:id/refund { amount: 100 }` Then 400 ข้อความมี `active return`, provider ไม่ถูกเรียก, `refunds` ของ payment ว่าง, `order.summary.refunded_total` = 0;
  (b) order edit ที่ค้าง (`POST /admin/order-edits`) → 400 แบบ (a); (c) ยกเลิก return request แล้ว refund ฿100 → 200, `payment_status = partially_refunded`, credit line 1 รายการ และ event `payment.refunded` ถูก emit 1 ครั้ง (spy event bus);
  (d) order ที่ไม่มี order change → 200 (regression ของ AC-6)
- ☑ AC-22 (PAY-9, กฎข้อ 11) integration http + e2e — **ล้มบน develop** ก่อน:
  (a) integration: cart ที่ collection มี payment captured ฿X แล้วถูกคืนครบด้วย `refundPaymentsWorkflow` (จำลองผลของ `compensatePaymentIfNeededStep`) When เจ้าของ cart `POST .../payment-sessions` Then 409 code `PAYMENT_COLLECTION_RESET`,
      link `cart_payment_collection` ของ cart ว่าง, collection เดิมยังอยู่พร้อม refund; ยิงซ้ำพร้อมกัน 2 request → ทั้งคู่ 409 code เดิม ไม่มี error 5xx; หลัง `POST /store/payment-collections { cart_id }` + สร้าง session + complete → order มี payment collection **1** ชุด (ชุดใหม่) และ `payment_status = captured`;
  (b) collection ที่มี payment captured ยังไม่คืน → ไม่ถูก reset (ผล AC-13 เดิม); collection ของ order (group buy) → ไม่ถูก reset;
  (c) e2e (Stripe test mode): ลูกค้าอยู่ขั้น review ของ cart flash 1 ชิ้น (สิทธิ์ 1 — ปุ่มสั่งซื้อกดได้ ผ่านด่าน UI ของ FS-21 spec 03 กฎข้อ 26b) แล้วใช้สิทธิ์จาก cart อื่นผ่าน API (แบบสองแท็บ) → กดสั่งด้วยบัตร → capture แล้ว complete ล้ม `FLASH_LIMIT_EXCEEDED` → ถูกคืนเงิน → admin เพิ่มสิทธิ์ต่อคนแล้วจ่ายใหม่ใน cart เดิม → หน้า order confirmed (แก้ถ้อยคำ 2026-11-21 review #445: เดิม "ซื้อเกินสิทธิ์แล้วลดจำนวน" ซึ่ง FS-21 ปิดปุ่มสั่งซื้อก่อนตัดเงินแล้ว); `GET /admin/orders/:id` ได้ `payment_status = captured` และ payment collection 1 ชุด (แทน #69)

### Test plan (รอบ 40)
| ระดับ | AC |
|---|---|
| integration http (mock provider) | AC-21 |
| integration http + e2e Stripe test mode | AC-22 |

### Tasks (รอบ 40)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| PAY-8 | ☑ #426 — (B-1 — เงิน) middleware กัน refund ของ admin เมื่อ order มี active order change (กฎข้อ 10) + ร่าง issue upstream ใน PR body (owner อนุมัติเปิดแล้ว — session หลักเปิด) | `apps/backend/src/api/admin/payments/middlewares.ts` (ใหม่), `apps/backend/src/lib/active-order-change.ts` (ใหม่ + unit), `apps/backend/src/api/middlewares.ts`, `integration-tests/http/admin-refund-guard.spec.ts` (ใหม่) | ~80 LOC + ~200 LOC test | AC-21 | PR เอกสารรอบ 40 merge | `middlewares.ts` (GB-20, PAY-9, GB-25) |
| PAY-9 | ☑ #445 — (O-2 — เงิน, ADR-025 accepted 2026-11-21) reset collection ของ cart ที่ถูกคืนเงิน (กฎข้อ 11) + storefront เรียก `initiatePaymentSession` ซ้ำ 1 ครั้งเมื่อได้ `PAYMENT_COLLECTION_RESET` | `apps/backend/src/api/store/payment-collections/refunded-collection-reset.ts` (ใหม่), `apps/backend/src/workflows/payment/reset-cart-payment-collection.ts` (ใหม่), `apps/backend/src/api/middlewares.ts`, `apps/backend/src/api/error-handler.ts` (allow-list), `apps/storefront/src/lib/data/cart.ts`, test integration + `apps/storefront/e2e/pay-9-refunded-cart-repay.spec.ts` | ~180 LOC + ~250 LOC test | AC-22 | **GB-20** (ลำดับ middleware บน route เดียวกัน), ADR-025 accepted ☑ | `middlewares.ts`, `cart.ts` (FS-22 แตะ error map ของ checkout — คนละฟังก์ชัน) |

ลำดับ: PAY-8 ∥ GB-20 (คนละ route แต่ไฟล์ `middlewares.ts` ร่วม — ตัวที่ merge ทีหลัง sync) → PAY-9 (หลัง GB-20)

## Follow-up รอบ 41 (2026-11-21 — owner: ทุกข้อใน release v0.3.0)
ที่มา: review #426 (PAY-8 — admin เห็น toast 400 หลังกด Refund), FS-22 builder/review #464 (PromptPay `finish` ค้าง "กำลังสร้างคำสั่งซื้อ"; `/api/payment-return` ส่ง `/cart?error=order_failed` แต่หน้า cart ไม่อ่าน),
qa/review #445 (e2e `pay-9-refunded-cart-repay` step จ่ายใหม่ flaky — `sessionIntentId` ได้ `""` ระหว่าง Stripe ตอบ 500)

### What Medusa already gives us (รอบ 41)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ปุ่ม Refund ของหน้า order | `@medusajs/dashboard` 2.22.1 `order-detail` — action `to: /orders/:id/refund?paymentId=…`, `disabled: !payment.captured_at \|\| !!payment.canceled_at \|\| totalRefunded >= payment.amount` (`dist/order-detail-ERHRK6W3.mjs:2420-2423`) — **ไม่มีจุดขยาย** ให้ซ่อน/ปิดจาก extension | ซ่อน/ปิดไม่ได้โดยไม่ patch → widget แจ้งเตือน (Q-P11 = ก owner ตัดสิน 2026-11-21) |
| อ่าน order change ที่ค้าง | `useOrderPreview(id)` ของ `@medusajs/dashboard/hooks` (`dist/hooks.d.ts:779`) — `order.order_change` = active change (`getActiveOrderChange_` ของ order module: status pending/requested); หน้า order เรียกแบบเดียวกันจึงใช้ cache ร่วม และ mutation ของ return/claim/exchange/edit invalidate `preview(id)`. **ไม่ใช้** `useOrderChanges` (2.22.1: queryKey `changes(id)` ไม่รวม query → cache ชนกับ timeline จนหน้า order crash และ mutation เหล่านั้นไม่ invalidate key นี้ — review/qa #471) | ใช้ตามเดิม ห้ามส่ง query (กฎข้อ 12) |
| แจ้งเตือนใน widget | injection zone `order.details.before`, `Alert`/`Container` ของ `@medusajs/ui` | ใช้ตามเดิม |
| ตำแหน่ง widget บนหน้า order | dashboard 2.22.1 ทิ้ง suffix `.before`/`.after` (`getWidgetsForSections`) แล้ววาง widget ต่อท้ายคอลัมน์หลัก (ใต้ Payments) — ตำแหน่งปรับได้ด้วย layout configuration ของ zone (`id` ใน `defineWidgetConfig` + system default ของ Settings module `setSystemDefaultLayoutConfiguration`; แอดมินปรับเองได้ด้วย "Customize layout") | ขยาย: migration script ตั้ง default layout ของ `order.details` ให้ widget ขึ้นบนสุด (กฎข้อ 12) |
| ทาง redirect ของ 3DS/PromptPay | route ของ starter `/api/payment-return` + `placeOrder` | ขยาย (กฎข้อ 14) |

### Business rules (รอบ 41)
12. (PAY-10 — Q-P11 = ก owner ตัดสิน 2026-11-21) widget `order.details.before` (`src/admin/widgets/order-refund-blocked.tsx`): เมื่อ order มี order change `status ∈ {pending, requested}` (`order_change` ของ `useOrderPreview(id)` ไม่ส่ง query — ค่าเดียวกับ middleware ของ PAY-8 กฎข้อ 10b; ขึ้น/หายเองเมื่อแอดมินเริ่ม/ยกเลิก/confirm change บนหน้าเดียวกันโดยไม่ reload;
    ขึ้นบนสุดของคอลัมน์หลักในจอแรกผ่าน default layout ของ zone `order.details` ที่ migration script `src/migration-scripts/order-refund-blocked-layout.ts` ตั้ง — ไม่ทับตำแหน่งที่แอดมินกำหนดเอง; แอดมินที่บันทึก layout ส่วนตัวไว้ก่อนจะเห็นตาม layout ของตัวเอง)
    แสดง `Alert` (variant warning, testid `order-refund-blocked`) ข้อความอังกฤษ "Refunds are blocked while this order has an active return, claim, exchange or edit. Confirm or cancel it first." + ชนิดของ change ที่ค้าง;
    ไม่มี change ค้าง → ไม่ render อะไร; ไม่แตะปุ่ม Refund ของ Medusa (ยังกดได้ แล้ว middleware ของ PAY-8 ตอบ 400 ข้อความเดียวกันเป็น toast)
13. (PAY-11 — ต่อจาก FS-22, spec 03 กฎข้อ 27/29) PromptPay ทางสำรอง `finish()` จัดผลด้วย helper `placeOrderOutcome` ของ CORE-76 (allow-list — spec 01 กฎข้อ 134 a2):
    `processing` (409 code `CART_COMPLETION_IN_PROGRESS` — backend แปลงจาก 409 ไม่มี code ของ Medusa, spec 01 กฎข้อ 134 a2 (session หลักตัดสิน 2026-11-21 ตามรายงาน builder CORE-76)) → poll ต่อตามเดิม; `unauthorized` (401/403) → login ใหม่ตามเดิม; kind `refunded` (`FLASH_*`/สต็อกไม่พอ/code ของ hook ใน allow-list) → หยุด poll ทันที
    แล้วแสดง `promptpay-refunded` ข้อความตามกฎข้อ 27 ของ spec 03 (บอกเหตุผล "สินค้า/สิทธิ์ราคาพิเศษหมดระหว่างชำระเงิน… คืนเงินเต็มจำนวนให้อัตโนมัติ") แทนการค้าง "กำลังสร้างคำสั่งซื้อ";
    poll ได้ `refunded` โดยไม่รู้เหตุ → ข้อความเดิมของ PAY-6c; network/5xx → poll ต่อตามเดิม (PAY-6b)
14. (PAY-12) `/api/payment-return` (redirect off-site — 3DS/PromptPay redirect) ใช้ `placeOrderOutcome` เดียวกัน: kind `refunded` → `/<cc>/cart?error=refunded`;
    `processing` → อ่าน order ของ cart: มี → หน้า order confirmed, ยังไม่มี → `/<cc>/checkout?step=review` (กลไก poll ของ PAY-6b); `unauthorized` → หน้า login พร้อม return path เดิม (review/qa #481 D-1: return path = `/<cc>/checkout?step=review` ที่ `readReturnTo` รับ — ห้ามส่ง URL ของ route ที่มี `payment_intent_client_secret`; 401/403 ตอนอ่าน cart ก่อน complete ไปทางนี้ด้วย ไม่ใช่ `payment_failed`; session หลักตัดสิน #481: อ่าน cart ล้มด้วย 5xx/network = ไม่รู้ผลการชำระ → `/<cc>/checkout?step=review` ให้ placeOrder/poll ทำต่อ ไม่บอกว่าชำระไม่สำเร็จ — `payment_failed` เหลือเฉพาะที่รู้แน่ว่าไม่ได้จ่าย/ข้อมูลไม่ตรง: `redirect_status=failed`, ไม่มี param, ไม่พบ session/secret ไม่ตรง, 4xx อื่น; qa #481 D-2: ทาง review ทุกทางของ route นี้ส่ง `cart_id` (id ของ Medusa ไม่ใช่ secret) ไปด้วย — `/<cc>/checkout?step=review&cart_id=<cart>`; หน้า checkout ที่มี `cart_id` แต่ไม่มี cart (cookie ถูกล้างตอนไม่มี jwt และ `restoreActiveCart` ข้าม cart ที่ complete) หรือ cart complete แล้ว → หา order ของลูกค้าที่ `cart.id` ตรง (`GET /store/orders` field `cart.id`) แล้วไปหน้า order confirmed, ไม่พบ → `/<cc>/account/orders` ไม่แสดง 404); error อื่น → `order_failed` (เดิม); ปฏิเสธ → `payment_failed` (เดิม);
    หน้า `/<cc>/cart` อ่าน `error` ∈ {`refunded`, `order_failed`, `payment_failed`} แล้วแสดง `cart-error-notice` ข้อความไทยต่อค่า (`refunded` = ข้อความกฎข้อ 27 spec 03; `order_failed` = "สร้างคำสั่งซื้อไม่สำเร็จ หากมีการตัดเงิน ระบบจะคืนเงินให้อัตโนมัติ กรุณาตรวจสอบตะกร้าแล้วสั่งใหม่";
    `payment_failed` = "ชำระเงินไม่สำเร็จ กรุณาเลือกวิธีชำระเงินอีกครั้ง"); ค่าอื่น → ไม่แสดง (ไม่ render ค่าจาก URL ตรง)
15. (PAY-13 — test hygiene) e2e `pay-9-refunded-cart-repay.spec.ts` ขั้นจ่ายใหม่: รอ `sessionIntentId` ไม่ว่างด้วย `expect.poll` (หรือรอ response ของ `POST .../payment-sessions` ที่ 2xx) ก่อนใช้ค่า;
    Stripe ตอบ 5xx ชั่วคราว → ลองสร้าง session ใหม่ตามทางที่ผู้ใช้ทำได้ (เช่นเลือกวิธีชำระอีกครั้ง) ไม่เกิน 2 ครั้ง; **ห้าม**ลดสิ่งที่ตรวจ (AC-22c ทุกข้อคงเดิม), ห้าม `waitForTimeout`/`retries`/เพิ่ม timeout ระดับ config
16. (PAY-14 — owner สั่ง 2026-11-21, review #468 ยืนยัน; ไม่กระทบเงิน) complete ล้มหลังตัดบัตร แล้วลูกค้าเปิดขั้น payment ภายใน ~1 วินาทีระหว่าง compensation
    (`refundPaymentAndRecreatePaymentSessionWorkflow` → `createPaymentSession_` บันทึก session `pending` ที่ชี้ PI เดิมก่อนเรียก Stripe แล้วค่อยลบ) → หน้าเลือก radio บัตรไว้แล้ว Stripe Elements ขึ้น error อังกฤษ "terminal state"
    และคลิก radio เดิมไม่เรียก `onChange` → ติดจน reload (ขัด ADR-014):
    (a) ขั้น payment ตรวจ PI ของ session ที่เลือกอยู่ (`stripe.retrievePaymentIntent(client_secret)` ฝั่ง client — มีอยู่แล้วใน PromptPay) หรือรับ error จาก Elements (`loaderror`/`confirmPayment` ที่บอกว่า PI จบแล้ว):
        PI สถานะ `succeeded`/`canceled` หรือ Elements error → **ไม่** mount Elements กับ PI นั้น แล้วอ่าน cart ใหม่และเรียก `initiatePaymentSession` **ทุกครั้ง อัตโนมัติ 1 ครั้ง** — storefront ใช้สถานะ PI
        แค่ตัดสินว่า "ห้าม mount" ไม่ตัดสินเรื่องเงิน (client แยก "จ่ายแล้วยังไม่คืน" กับ "คืนครบแล้ว" ไม่ได้ — PI ที่ถูกคืนยังเป็น `succeeded`); backend ตัดสินตามลำดับ middleware ของ ADR-025:
        คืนครบแล้ว → 409 `PAYMENT_COLLECTION_RESET` → storefront retry 1 ครั้ง (กฎข้อ 11) ได้ collection/session ใหม่; จ่ายแล้วยังไม่คืน → 409 `PAYMENT_ALREADY_COMPLETED` → กลไกรอ order ของ ADR-015 (ไม่สร้าง PI ใหม่);
        (a2) race ที่ต้องครอบ (review #467): `guardPaidStripeSession` อ่านรายการ session **ก่อน**เข้า lock `cart_id` ที่ compensation ถืออยู่ → ได้ lock แล้ว session ชั่วคราวถูกลบไปแล้ว → `NOT_FOUND` ถูก rethrow —
             builder ยืนยันใน integration ก่อน แล้วแก้ที่ guard ให้อ่าน session ใหม่หลังได้ lock (session ที่หายไป = ข้ามการตรวจของ session นั้น) **หรือ** ให้ storefront ถือ 404 จาก `POST .../payment-sessions` เป็น "อ่าน cart แล้วลองใหม่ 1 ครั้ง" — เลือกทางเดียวและบันทึกใน PR;
        ยังไม่ได้ → แสดงข้อความไทย `payment-session-reset-notice` "กรุณาเลือกวิธีชำระเงินอีกครั้ง" และการคลิก radio ที่เลือกอยู่ (หรือปุ่ม `payment-session-retry`) สร้าง session ใหม่ได้ (ไม่พึ่ง `onChange`);
    (b) ข้อความ error ของ Stripe (ภาษาอังกฤษ) ไม่แสดงให้ลูกค้า — map เป็นข้อความไทยผ่าน helper เดิมของ CORE-4i;
    (c) ไม่ confirm PI เดิมที่จบแล้ว และไม่ตัดเงินซ้ำ: session ใหม่ = PI ใหม่ (Stripe provider สร้างให้); PI `succeeded` ที่**ยังไม่ถูกคืนเงิน** → backend ตอบ `PAYMENT_ALREADY_COMPLETED` (ADR-015) จึงไม่สร้าง PI ใหม่;
        PI `succeeded` ที่**คืนครบแล้ว** (กรณีหลักของ PAY-14) → `PAYMENT_COLLECTION_RESET` แล้วได้ session ใหม่;
    (d) ถ้าเรียก `stripe.retrievePaymentIntent` ใน component ของขั้น payment ให้เพิ่มข้อยกเว้นที่ระบุเหตุผลใน `checkout-affiliate-coverage.test.ts` (test นี้ตรวจจุดที่เรียก Stripe ก่อน sync cookie `aff` — AF-3b)
17. (PAY-15 — owner ตัดสิน 2026-11-22 จาก review #479; ต่อจากกฎข้อ 13) หลัง `promptpay-refunded` จากผล kind `refunded` ที่**รู้เหตุ** (`FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED`/สต็อกไม่พอ/`PROMOTION_NOT_COMBINABLE` ฯลฯ — helper `promptPayFinishAction`)
    → **ไม่แสดง**ปุ่ม "เริ่มชำระใหม่" (`promptpay-retry-button`) เพราะปุ่มนั้นสร้าง QR ใหม่บนตะกร้าเดิมที่ยังมีเหตุเดิมอยู่ (ลูกค้าจ่ายซ้ำแล้วถูกคืนซ้ำ) แต่แสดงลิงก์ "ไปที่ตะกร้า" (`promptpay-go-to-cart`, ข้อความไทย)
    ไปที่ `/<cc>/cart` ให้ลูกค้าปรับตะกร้า/โค้ดส่วนลดตามข้อความ; refunded โดย**ไม่รู้เหตุ** (poll ของ PAY-6c) → คงปุ่ม "เริ่มชำระใหม่" และข้อความเดิม ไม่แสดง `promptpay-go-to-cart`

### Acceptance criteria (รอบ 41)
- ☑ AC-23 (PAY-10, กฎข้อ 12) e2e admin: order ที่มี return request ค้าง → เห็น `order-refund-blocked` (ข้อความมี `active return`); ยกเลิก return request แล้ว reload → ไม่เห็น; order ปกติ → ไม่เห็น;
  (review/qa #471, hotfix หลัง #471) เริ่ม return ผ่านหน้า Create Return ของ Medusa → widget บนหน้า order ขึ้นเองโดยไม่ reload; ปิดฟอร์มโดยไม่ submit → Medusa ยกเลิก return request (`onClose` → `cancelReturnRequest` เมื่อฟอร์ม mount แล้ว) → widget หายเอง; กด Cancel Return ในหน้า order → หายเองโดยไม่ reload; ที่ 1280×720 widget อยู่ในจอแรกเต็มกล่องโดยไม่ scroll
- ☑ AC-24 (PAY-11, กฎข้อ 13) unit Vitest (logic ของ finish/poll เป็น pure helper) + e2e route mock: complete ของทางสำรองตอบ 409 `FLASH_SOLD_OUT` → ภายใน 5 วินาทีเห็น `promptpay-refunded` มีคำ "คืนเงิน" และไม่เห็น `promptpay-awaiting-order`; ไม่มี request poll เพิ่มหลังนั้น (ล้มบน develop+FS-22 — ค้าง awaiting); 409 `CART_COMPLETION_IN_PROGRESS` → ยัง poll และไม่เห็น `promptpay-refunded`
- ☑ AC-25 (PAY-12, กฎข้อ 14) unit ของ route (แบบ `core-29-active-cart.test.ts:187-214`) + e2e: placeOrder kind `refunded` → location `/th/cart?error=refunded`; 409 `CART_COMPLETION_IN_PROGRESS` + order มีแล้ว → หน้า order confirmed (ไม่ใช่ `error=refunded`); 401 → หน้า login; เปิด `/th/cart?error=refunded|order_failed|payment_failed` → `cart-error-notice` อักษรไทยตามค่า; `?error=<script>` → ไม่แสดง (ล้มบน develop — หน้า cart ไม่อ่าน `error`)
- ☑ AC-27 (PAY-14, กฎข้อ 16) unit Vitest (helper ตัดสิน "PI จบแล้ว → reset") + e2e (Stripe test mode หรือ route mock ที่ให้ cart คืน session `pending` ชี้ PI ที่ `succeeded`/`canceled` แล้ว) — **ล้มบน develop** ก่อน:
  (a) เปิดขั้น payment → ภายใน 10 วินาทีมี `POST .../payment-sessions` ใหม่ 1 ครั้งและ Elements mount กับ client secret ใหม่ (ไม่ใช่ของ PI เดิม); บังคับให้การสร้างอัตโนมัติล้ม 1 ครั้ง (route mock 500) → เห็น `payment-session-reset-notice` แล้วคลิก radio บัตรที่เลือกอยู่ → สร้าง session ใหม่สำเร็จ;
  (b) ตลอดขั้นตอนไม่มีข้อความ "terminal state" หรือข้อความอังกฤษของ Stripe ใน DOM ที่มองเห็น (ตรวจด้วย regex อักษรละตินบนข้อความ error ที่มองเห็น + อักษรไทย);
  (c) ไม่มี request `confirmPayment` กับ PI เดิม (นับ request ไป `api.stripe.com/v1/payment_intents/<pi เดิม>/confirm` = 0); จ่ายด้วย session ใหม่แล้วได้ order 1 รายการ payment captured 1 รายการ;
  (c1) PI เดิม `succeeded` ที่**ยังไม่ถูกคืนเงิน** (ยังไม่มี order) → storefront เรียก `initiatePaymentSession` แล้วได้ 409 `PAYMENT_ALREADY_COMPLETED` → ไม่มี session/PI ใหม่ และเข้ากลไกรอ order (ADR-015);
  (c2) PI เดิม `succeeded` ที่**คืนครบแล้ว** → ได้ 409 `PAYMENT_COLLECTION_RESET` แล้ว retry ได้ collection + session ใหม่ (client secret ใหม่) และจ่ายได้;
  (d) integration race (กฎข้อ 16 a2): ยิง `POST .../payment-sessions` ระหว่าง compensation ถือ lock `cart_id` แล้ว session ชั่วคราวถูกลบ → ผลสุดท้ายฝั่งลูกค้าได้ session ใหม่ (ไม่ค้างที่ 404/500) ตามทางที่ builder เลือก
- ✕ AC-26 (PAY-13, กฎข้อ 15) e2e `pay-9-refunded-cart-repay` `--repeat-each=5` ผ่านในเครื่อง/CI; static: ไม่มี `waitForTimeout` ใหม่ และ assertion ของ AC-22c เท่าเดิม (นับ `expect(` ของ step เดิมไม่ลด)
  — **ปิดโดยไม่มี PR แยก (ปิดรอบ 41 2026-11-23)**: hotfix #468 (merge ก่อน PR เอกสารรอบ 41) แก้ต้นเหตุ flaky — **เพิ่ม** การรอ execution ของ `complete-cart` จบทุกตัว (`cartCompletionSettled`, `e2e/support/cart-completion.ts`) ก่อนจ่ายใหม่
    และเอา `expect.poll` ชั้นนอกออก; ส่วนแรกของกฎข้อ 15 (รอ `sessionIntentId` ไม่ว่าง) เป็นจริง**อยู่ก่อนแล้วตั้งแต่ PAY-2** (`dc4b2c13` — `e2e/support/stripe.ts:76-92` poll `pi_…` 15 วินาที; แก้ถ้อยคำตาม review #520);
    ส่วน "ลองสร้าง session ใหม่เมื่อ Stripe 5xx" ไม่ทำ — ไม่พบ flaky ซ้ำหลัง #468 (ถ้าซ้ำ เปิด task ใหม่)
- ☑ AC-28 (PAY-15, กฎข้อ 17) unit Vitest (helper บอกว่ากรณีไหนไปตะกร้า) + e2e route mock แบบ AC-24: complete ของทางสำรองตอบ 409 `FLASH_SOLD_OUT` → เห็น `promptpay-refunded` และ `promptpay-go-to-cart` (อักษรไทย, href ลงท้าย `/th/cart`)
  ไม่เห็น `promptpay-retry-button` (ล้มบน develop — ปุ่มเริ่มชำระใหม่แสดงทุกกรณี); คลิก `promptpay-go-to-cart` → อยู่ที่ `/th/cart`; regression PAY-6c (poll เห็น refunded ไม่รู้เหตุ) → ยังเห็น `promptpay-retry-button` และไม่เห็น `promptpay-go-to-cart`
  (ปิดรอบ 41: ย้ายวงเล็บ "ล้มบน develop" มาไว้หลังส่วนที่ล้มจริงตาม review #484 — ส่วน regression ผ่านบน develop)

### Tasks (รอบ 41)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| PAY-10 | ☑ #471 — widget แจ้งว่า refund ถูกกันเมื่อมี order change ค้าง (กฎข้อ 12); qa | `apps/backend/src/admin/widgets/order-refund-blocked.tsx` (ใหม่), e2e admin | ~50 LOC + ~80 LOC test | AC-23 | PR เอกสารรอบ 41 (Q-P11 = ก ☑), PAY-8 (#426) | — |
| PAY-11 | ☑ #479 — PromptPay ทางสำรองหยุดค้างและบอกเหตุคืนเงิน (กฎข้อ 13); qa | `modules/checkout/components/promptpay-payment/index.tsx`, `lib/util/promptpay*.ts` (+ test), e2e | ~50 LOC + ~120 LOC test | AC-24 | **FS-22 (#464)**, **CORE-76** (kind `refunded`) | `cart.ts`/`checkout-error.ts` |
| PAY-12 | ☑ #481 — `/api/payment-return` → `error=refunded` + หน้า cart อ่าน `error` (กฎข้อ 14); qa | `app/api/payment-return/route.ts`, `app/[countryCode]/(main)/cart/page.tsx`/`modules/cart/templates`, `lib/util/cart-error.ts` (+ test), e2e | ~60 LOC + ~120 LOC test | AC-25 | **FS-22 (#464)**, **CORE-76** | `cart.ts` (ไม่แก้ — ใช้ผลของ CORE-76) |
| PAY-13 | ✕ ปิดโดย hotfix #468 (ไม่มี PR แยก — ดู AC-26) — (test hygiene) e2e pay-9 จ่ายใหม่ไม่ flaky (กฎข้อ 15) | `apps/storefront/e2e/pay-9-refunded-cart-repay.spec.ts` | ~30 LOC | AC-26 | PR เอกสารรอบ 41 | — |
| PAY-14 | ☑ #482 — ขั้น payment ไม่ติดกับ session ชั่วคราวที่ชี้ PI ที่จบแล้ว: สร้าง session ใหม่อัตโนมัติ/คลิกตัวเลือกเดิมได้ + ไม่โชว์ error อังกฤษของ Stripe (กฎข้อ 16); qa | `modules/checkout/components/payment/index.tsx`, `modules/checkout/components/payment-container`/Stripe wrapper, `lib/util/payment-session.ts` (+ test), `lib/data/cart.ts` (ถ้าต้อง), `checkout-affiliate-coverage.test.ts` (ข้อยกเว้น), backend `guardPaidStripeSession` ถ้าเลือกแก้ที่ guard (+ integration), e2e `pay-14-stale-session.spec.ts` | ~100 LOC + ~200 LOC test | AC-27 | **CORE-76** (ไฟล์เดียวกัน: `cart.ts`/helper error) | `cart.ts`, `payment/index.tsx` (PAY-11/12 — ตัวหลัง sync) |
| PAY-15 | ☑ #484 — (owner ตัดสิน 2026-11-22 (review #479)) PromptPay refunded ที่รู้เหตุ: ซ่อน "เริ่มชำระใหม่" แสดงลิงก์ "ไปที่ตะกร้า" (กฎข้อ 17); qa | `modules/checkout/components/promptpay-payment/index.tsx`, `lib/util/promptpay-finish.ts` (+ test), e2e `pay-15-promptpay-go-to-cart.spec.ts`, regression `payments-promptpay-fallback-cap.spec.ts` | ~20 LOC + ~120 LOC test | AC-28 | **PAY-11 (#479)** | `promptpay-payment/index.tsx` |

ลำดับ: PAY-13 ∥ PAY-10 อิสระ; CORE-76 → (PAY-11 ∥ PAY-12 ∥ PAY-14); PAY-11 → PAY-15

### Open questions (รอบ 41)
- ~~**Q-P11**~~ **ตัดสินแล้ว (owner 2026-11-21) = (ก)** widget `order.details.before` แจ้งเตือน (กฎข้อ 12) — คำถามเดิม: (PAY-10) owner สั่ง "ซ่อน/ปิดปุ่ม Refund เมื่อมี order change ค้าง" แต่ปุ่มเป็นของหน้า order ใน `@medusajs/dashboard` (เงื่อนไข disabled ฝังใน `order-detail` — ไม่มี injection/override ให้ extension):
  (ก) **[Recommended]** widget เตือนเหนือหน้า order (กฎข้อ 12) + toast 400 ของ PAY-8 ที่มีอยู่ — ไม่แตะ library, ~50 LOC; ปุ่มยังกดได้แต่เงินไม่ถูกคืนผิด (backend กันแล้ว)
  (ข) patch `@medusajs/dashboard` ด้วย `pnpm patch` ให้ disabled เมื่อมี change ค้าง — ซ่อนจริง แต่ขัด ADR-018 (ห้าม patch library) ต้องมี ADR ใหม่และตรวจซ้ำทุก bump
  (ค) ไม่ทำ — คง toast 400 ของ PAY-8

## Follow-up รอบ 42 (ปิดรอบ 41 2026-11-23 — review/qa #479, #481, #482, #484; ไม่บล็อก release v0.3.0)
Status: done (☑ PAY-16..19 merge แล้ว — ปิดรอบ 42 2026-11-24) · ไม่กระทบเงิน (backend ADR-015/ADR-025 กันการตัดเงินซ้ำอยู่แล้ว) — UX/สถานะของหน้าร้านล้วน
### What Medusa already gives us (รอบ 42)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| error ของการ confirm บัตร | Stripe.js `confirmPayment` คืน `error` (`type`/`code`/`decline_code`/`message` ตาม locale ของ Elements) — ไม่ใช่ของ Medusa | map เป็นไทยด้วย helper เดิมของ CORE-4i/PAY-14 (กฎข้อ 19) |
| redirect หลังชำระ | route ของ starter `/api/payment-return` (ขยายแล้วใน PAY-12) | ใช้ตามเดิม (กฎข้อ 20) |
| จำว่า cart นี้ "จ่ายแล้วถูกคืนเงิน" ข้าม reload/Back (Q-P12 = ข, **Q-P13 = ก owner 2026-11-24**) | `payment_collection` ของ cart ใน Store API (`captured_amount`/`refunded_amount` อยู่ใน default `*payment_collection` ของ store cart 2.22.1, `completed_at` ของ cart) — **ข้อเท็จจริงที่พบ (PAY-19)**: `refundPaymentAndRecreatePaymentSessionWorkflow` คืนเงินสำเร็จแต่**สร้าง session ใหม่ไม่สำเร็จ** (สร้างด้วย `data` เดิมที่ `payment_method` เป็น object → Stripe ตอบ `Invalid string` billing_details — log จริงของ manual test 2026-11 และ integration `complete-after-payment-log.spec.ts`: หลัง compensation `payment_sessions` = `[]`) collection เดิมจึงเหลือยอดที่คืนครบและ**ไม่มี session** จนลูกค้าเลือกวิธีชำระใหม่ (PAY-9/ADR-025 `PAYMENT_COLLECTION_RESET` → collection ใหม่); helper `promptPayPollState` ของ PAY-6c อ่านสัญญาณนี้อยู่แล้ว; **refund ของพร้อมเพย์ (Q-P14/Q-P15, CI run 45337457353)**: Stripe สร้าง refund เป็น `requires_action` แล้วส่งอีเมลขอบัญชีรับเงินคืนถึงลูกค้า (บัญชี test ส่งได้เฉพาะอีเมลของบัญชี — อีเมลอื่นได้ error `Cannot send email…` ซึ่ง `refundPaymentsStep` ของ core-flows กลืนเป็น log `Error was thrown trying to cancel payment` → ไม่มี refund); Stripe provider ของ Medusa นับ refund ที่สร้างสำเร็จว่าคืนแล้วทันที (`refunded_amount` อัปเดตแม้ยัง `requires_action`) | ใช้ตามเดิม — ไม่เขียน `cart.metadata`, cookie หรือ storage ใหม่ (สัญญาณของ Medusa ล้างเองเมื่อ collection ถูก reset) (กฎข้อ 21) |
### Business rules (รอบ 42)
18. (PAY-16 — qa/review #482) ขั้น payment (`modules/checkout/components/payment/index.tsx`): (a) `payment-session-reset-notice` หายเมื่อเปลี่ยนวิธีชำระ (`setPaymentMethod`) หรือเมื่อ client secret ที่ใช้อยู่เปลี่ยน (session ใหม่มาแล้ว) —
        "ลองอีกครั้ง" หลังเปลี่ยนวิธีจึงไม่สร้าง session ของวิธีที่ไม่ได้เลือก; (b) guard กันยิงซ้ำของการ renew ใช้ ref (ไม่ใช่ state) และปุ่ม `payment-session-retry` `disabled` ระหว่าง renew;
    (c) renew สำเร็จแต่ RSC refresh ไม่มาภายใน 10 วินาที → เลิก skeleton แล้วแสดง `payment-session-reset-notice` (ไม่ค้าง); (d) ระหว่างรอ order ของ `PAYMENT_ALREADY_COMPLETED` (ADR-015) radio วิธีชำระ `disabled`
19. (PAY-17 — review #482, #484) (a) `StripePaymentButton` ขั้น review (`payment-button/index.tsx` ~`:225`): `error.message` ของ Stripe ไม่แสดงตรง — map เป็นข้อความไทยด้วย helper เดิมที่ PAY-14 ใช้กับ Elements (กฎข้อ 16b) ตาม `error.type`/`code`
        (บัตรถูกปฏิเสธ/ข้อมูลบัตรผิด/อื่นๆ); (b) PromptPay (`promptpay-payment/index.tsx`): ผล poll ที่เห็น `refunded` **ระหว่าง** `finish()` กำลังรอ `placeOrder` (`finishing.current`) ไม่ตัดสินผล — ให้ผลของ `placeOrder` ตัดสิน
        (กันปุ่ม `promptpay-retry-button` โผล่ชั่วครู่ก่อน `promptpay-go-to-cart`); แก้ comment ที่ล้าสมัย (~`:129-130`)
20. (PAY-18 — re-review #481, qa #481) (a) `/api/payment-return` ที่ `redirect_status=failed` แล้วอ่าน cart ได้ 5xx/network → `/<cc>/checkout?step=payment` (รู้แน่ว่าจ่ายไม่สำเร็จ — ไม่ใช่ `step=review`); unit 401/403/5xx ตรวจว่าไม่เรียก `setCartCookie`;
    (b) หน้า checkout ที่มี `cart_id` ใน query ตัดสินด้วย `!cart || cart.completed_at || cart.id !== cart_id` (cookie ชี้ cart อื่น → ทางหา order ของกฎข้อ 14);
    (c) `cart-error-notice` หายเมื่อลูกค้าแก้ตะกร้าสำเร็จครั้งแรก (ลบ `error` ออกจาก URL ด้วย `router.replace` — ไม่เพิ่ม history)
21. (PAY-19 — Q-P12 = ข owner 2026-11-23; **ขอบเขตตาม Q-P13 = ก owner 2026-11-24**; ต่อจากกฎข้อ 13/17) ขั้น review ตัดสิน "ถูกคืนเงินแล้ว" ที่ `PaymentButton`
    (`modules/checkout/components/payment-button/index.tsx`) จาก cart ที่ render มา: **ไม่มี payment session** และ collection ถูกคืนเงินครบ (นิยามเดียวกับ `promptPayPollState(cart) === "refunded"`
    — cart ยังไม่ `completed_at`, `captured_amount > 0`, `refunded_amount ≥ captured_amount`; pure helper `refundedWithoutSession` ใน `lib/util/payment-session.ts` ไม่เขียนเงื่อนไขซ้ำ):
    (a) แสดง `review-refunded-notice` ข้อความ `REVIEW_REFUNDED_NOTICE` ของ `checkout-error.ts` (หลัง reload ไม่รู้เหตุและไม่รู้วิธีชำระ — บอกทั้งทางบัตรและพร้อมเพย์ตามข้อ f) + ลิงก์ "ไปที่ตะกร้า" `review-refunded-go-to-cart` (→ `/<cc>/cart`)
        **แทน**ปุ่ม disabled "กรุณาเลือกวิธีชำระเงิน" — ครอบ reload, Back จาก `/<cc>/cart` และ RSC หลัง `router.refresh()` ของ PAY-11/15 (`stopRefunded`) ที่ทำให้ component พร้อมเพย์หลุดไป (notice ไม่หาย);
        ส่วนแสดงผลใช้ component ร่วม `refunded-go-to-cart` กับ PAY-15 (`promptpay-refunded`/`promptpay-go-to-cart` เดิมไม่เปลี่ยน)
    (b) ยังมี session (เช่น route mock ของ AC-24/AC-28) → component ของ provider ตัดสินตามเดิม (กฎข้อ 13/17/19) — PAY-19 ไม่แตะ state ใน `promptpay-payment/index.tsx`;
        แต่เมื่อ RSC หลัง `router.refresh()` ไม่มี session แล้ว component พร้อมเพย์หลุดไปทั้งก้อน: `promptpay-refunded`/`promptpay-go-to-cart` ของ PAY-15 และ `promptpay-retry-button`
        ของ PAY-6c (หลัง `stopRefunded(PROMPTPAY_REFUNDED_UNKNOWN)`) **ถูกแทนด้วย** `review-refunded-notice` + `review-refunded-go-to-cart` (ไม่มีปุ่มเริ่มชำระใหม่ — ไม่มี session ให้สร้าง QR อยู่แล้ว)
    (c) ขั้น payment ไม่เปลี่ยน: ลูกค้าเลือกวิธีชำระแล้วจ่ายใหม่ได้ตามเดิม (`initiatePaymentSession` ได้ `PAYMENT_COLLECTION_RESET` → collection ใหม่ → สัญญาณหาย, กฎข้อ 11) ไม่ว่าจะแก้ตะกร้าหรือไม่;
        ไม่มีการล้างสัญญาณจากฝั่ง storefront เอง; ไม่ขึ้นกับ provider (บัตรที่ refresh แล้วไม่มี session ได้ notice เดียวกัน)
    (d) ไม่เพิ่ม field ของ `retrieveCart` (default `*payment_collection` มี `captured_amount`/`refunded_amount` แล้ว — e2e ตรวจด้วย Store API) และไม่เพิ่ม store route
    (e) **มาก่อนกฎข้อ 127 ของ spec 01 เฉพาะกรณีนี้** (session หลักตัดสิน 2026-11-24 ตามเจตนา Q-P13 = ก): `checkoutRedirectStep` ไม่ส่ง `step=review` ไปขั้น payment
        เมื่อขั้นก่อนหน้าเสร็จแล้วและ `refundedWithoutSession(cart)` เป็นจริง (ไม่งั้น reload/Back ถูก redirect ไป payment และไม่เห็น notice); กรณีอื่นของกฎข้อ 127 คงเดิม
    (f) (owner Q-P16 2026-11-24) ข้อความคืนเงินที่ลูกค้า**พร้อมเพย์**เห็น ไม่บอกว่า "เข้าบัญชีตามรอบของธนาคาร" แต่บอกว่าเริ่มคืนเงินแล้ว ผู้ให้บริการชำระเงินจะส่งอีเมล (อีเมลที่ใช้สั่งซื้อ) ให้กรอกบัญชีรับเงินคืน กรุณาตรวจอีเมล:
        `PROMPTPAY_REFUNDED_NOTICE`/`PROMPTPAY_PROMOTION_REFUNDED_NOTICE` (แทนข้อความของ PAY-11/15 — กฎข้อ 13/17) และ `PROMPTPAY_REFUNDED_UNKNOWN` (PAY-6c — กฎข้อ 8) ใน `promptpay-finish.ts`;
        บัตรคงข้อความเดิม (`REFUNDED_NOTICE`/`PROMOTION_REFUNDED_NOTICE`, FS-22/CORE-76); test ตรวจด้วย testid + regex ไทย ไม่ match ข้อความเต็ม
### Acceptance criteria (รอบ 42)
- ☑ AC-29 (PAY-16, กฎข้อ 18) unit Vitest + e2e route mock (แบบ AC-27): (a) บังคับ notice แล้วเลือก manual → notice หาย และคลิก "ลองอีกครั้ง" ไม่มีอีกแล้ว/ไม่สร้าง session ของบัตร (ล้มบน develop);
  (b) dblclick `payment-session-retry` → `POST .../payment-sessions` 1 ครั้ง; (c) route mock ให้ refresh ไม่มา → ภายใน 12 วินาทีเห็น notice ไม่เห็น skeleton; (d) ระหว่างรอ order radio มี `disabled`
- ☑ AC-30 (PAY-17, กฎข้อ 19) unit + e2e route mock: (a) `confirmPayment` คืน error `card_error`/`card_declined` ข้อความอังกฤษ → ข้อความที่มองเห็นเป็นอักษรไทย ไม่มีข้อความอังกฤษของ Stripe (ล้มบน develop);
  (b) unit ของตัวตัดสิน PromptPay: poll `refunded` ระหว่าง finishing → ไม่เปลี่ยน state; e2e AC-24/AC-28 ผ่าน และไม่เห็น `promptpay-retry-button` ระหว่างทาง (นับด้วย `MutationObserver`)
- ☑ AC-31 (PAY-18, กฎข้อ 20) unit ของ route (แบบ AC-25): `redirect_status=failed` + อ่าน cart 500 → location `step=payment`; 401/403/5xx → `setCartCookie` ไม่ถูกเรียก; หน้า checkout `cart_id` ≠ cart ของ cookie → ทางหา order;
  e2e: เปิด `/th/cart?error=refunded` แล้วแก้จำนวนสำเร็จ → `cart-error-notice` หายและ URL ไม่มี `error` (ล้มบน develop)
- ☑ AC-32 (PAY-19, กฎข้อ 21 — Q-P13 = ก, Q-P15/Q-P16) unit Vitest ของ `refundedWithoutSession`, ข้อความพร้อมเพย์/`REVIEW_REFUNDED_NOTICE` (ไทย, ตรวจอีเมล, ไม่อ้างรอบธนาคาร) และ `checkoutRedirectStep` (กฎข้อ 21e): ไม่มี session (`[]`/ไม่มี field) + คืนครบ → true; ยังมี session → false; `completed_at` → false;
  `refunded_amount < captured_amount` / `captured_amount = 0` (collection ใหม่) / ไม่มี collection → false;
  e2e (backend + Stripe test mode จริง — ไม่ใช่ route mock เพราะ cart อ่านฝั่ง server) `pay-19-promptpay-refunded-reload.spec.ts`: ลูกค้าอีเมลจาก secret `E2E_PROMPTPAY_REFUND_EMAIL` (Q-P15 — อีเมลของบัญชี Stripe test; ไม่ตั้ง = skip; ไม่ log อีเมล, ปิด trace, ซ่อนกล่องข้อมูลติดต่อใน screenshot) ชำระพร้อมเพย์ตอน QR แสดง (`paidWhileQrShown` กับสินค้า flash ของ test)
  แล้วใช้สิทธิ์ flash จาก cart อื่น → complete ของทางสำรองล้มจริงด้วย `FLASH_LIMIT_EXCEEDED` จน Medusa คืนเงิน (Store API: คืนครบ, session = `[]`) → หลัง `router.refresh()` เห็น `review-refunded-notice` + `review-refunded-go-to-cart`
  (ล้มบน develop — เห็นปุ่ม disabled "กรุณาเลือกวิธีชำระเงิน"); (a) `page.reload()` → ยังเห็นทั้งสองและไม่มี `submit-order-button`/`promptpay-retry-button`;
  (b) คลิก `review-refunded-go-to-cart` → `/th/cart` แล้ว `page.goBack()` → เหมือน (a); (c) ขั้น payment เลือกพร้อมเพย์ → ขั้น review เห็น `submit-order-button` ไม่เห็น `review-refunded-notice` และ cart มี payment collection id ใหม่ (Store API);
  regression: AC-24, AC-28 (route mock) และ `payments-promptpay-fallback-cap.spec.ts` (PAY-6c ยังเห็น `promptpay-retry-button`) ผ่าน
### Tasks (รอบ 42)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| PAY-16 | ☑ #541 — สถานะขั้น payment: notice reset หายเมื่อเปลี่ยนวิธี, guard ref, timeout refresh, radio disabled ระหว่างรอ order (กฎข้อ 18); qa | `modules/checkout/components/payment/index.tsx`, `lib/util/payment-session.ts` (+ test), e2e `pay-14-stale-session.spec.ts` | ~50 LOC + ~120 LOC test | AC-29 | PR เอกสารปิดรอบ 41; **CORE-89** ถ้า merge ก่อน (ไฟล์เดียวกัน — ตัวหลัง sync) | `payment/index.tsx` |
| PAY-17 | ☑ #540 — ข้อความไทยของ error Stripe ขั้น review + PromptPay poll ไม่ตัดสินระหว่าง finishing (กฎข้อ 19); qa | `modules/checkout/components/payment-button/index.tsx`, `promptpay-payment/index.tsx`, `lib/util/promptpay-finish.ts` (+ test), e2e | ~40 LOC + ~120 LOC test | AC-30 | PR เอกสารปิดรอบ 41; **CORE-90** (`promptpay-payment/index.tsx`) | `promptpay-payment/index.tsx`, `payment-button/index.tsx` (CORE-94 coverage test อ่านไฟล์นี้ — ไม่แก้) |
| PAY-18 | ☑ #532 — `/api/payment-return` + checkout `cart_id` + notice ของ cart หายหลังแก้ตะกร้า (กฎข้อ 20); qa | `app/api/payment-return/route.ts` (+ test), checkout page, `modules/cart/templates` / `cart-error-notice`, e2e | ~30 LOC + ~100 LOC test | AC-31 | PR เอกสารปิดรอบ 41 | checkout page (PAY-19 ถ้าต้องเพิ่ม field — ตัวหลัง sync) |
| PAY-19 | ☑ #548 — (Q-P12 = ข owner 2026-11-23; ขอบเขต Q-P13 = ก owner 2026-11-24) ขั้น review ไม่มี session + collection คืนเงินครบ → notice คืนเงิน + ลิงก์ตะกร้าแทนปุ่ม disabled (reload/Back/หลัง refresh) (กฎข้อ 21); qa | `modules/checkout/components/payment-button/index.tsx`, `refunded-go-to-cart` (ใหม่ — ใช้ร่วมกับ `promptpay-payment/index.tsx`), `lib/util/payment-session.ts` (+ test), e2e ใหม่ `pay-19-promptpay-refunded-reload.spec.ts` (+ `paidWhileQrShown` รับ variant ใน `e2e/support/promptpay-race.ts`) | ~40 LOC + ~180 LOC test | AC-32 | PR เอกสาร owner 2026-11-23 (Q-P12); **PAY-17**; **CORE-95 (#546)** (`payment-button/index.tsx`) | `payment-button/index.tsx` (CORE-95), `promptpay-payment/index.tsx` (PAY-17) |

ลำดับ: PAY-18 อิสระ; PAY-16 ∥ PAY-17 (คนละไฟล์) — PAY-16 sync หลัง CORE-89, PAY-17 หลัง CORE-90; PAY-19 หลัง PAY-17 (∥ PAY-16, PAY-18 — sync ถ้าแตะ checkout page)

### Open questions (รอบ 42)
- ~~**Q-P12**~~ **ตัดสินแล้ว (owner 2026-11-23) = (ข) ทำ** → PAY-19 (กฎข้อ 21, AC-32) — เก็บด้วยสถานะ payment collection ของ Medusa แทน `cart.metadata`/cookie
  ("ตะกร้าเปลี่ยน" = collection ถูกแทนตามกฎข้อ 21c) — คำถามเดิม: (review #484 — นอกกฎข้อ 17) หลัง `promptpay-refunded` ที่รู้เหตุ ถ้าลูกค้า **reload หรือกด Back จากตะกร้า** state "refunded" หายและหน้า checkout แสดงปุ่มจ่ายพร้อมเพย์ตามปกติบนตะกร้าเดิม (เหตุเดิมอาจยังอยู่ → จ่ายแล้วถูกคืนซ้ำ):
  (ก) **[Recommended]** ไม่ทำ — กรณีเกินสิทธิ์ FS-21/FS-23 ปิดปุ่มสั่งซื้อและเตือนในตะกร้า/review อยู่แล้ว เหลือเฉพาะ sold-out ที่เกิดใหม่ซึ่งหายาก และเงินถูกคืนอัตโนมัติเสมอ (ADR-015/compensation); ไม่มีงาน
  (ข) จำผล refunded ต่อ cart (เช่น `cart.metadata` หรือ cookie ที่มี cart id) แล้วแสดง notice + ซ่อนปุ่มจ่ายจนกว่าตะกร้าเปลี่ยน — ~80 LOC + e2e; ต้องกำหนดว่า "ตะกร้าเปลี่ยน" นับอะไร
- ~~**Q-P13**~~ **ตัดสินแล้ว (owner 2026-11-24) = (ก)** → กฎข้อ 21/AC-32 ฉบับนี้ — คำถามเดิม (builder PAY-19): Medusa สร้าง session ใหม่หลังคืนเงินไม่สำเร็จ (collection ไม่มี session)
  component พร้อมเพย์จึงไม่ render หลัง reload/refresh และการเลือกวิธีชำระที่ขั้น payment reset collection เสมอ — (ก) ตัดสินที่ `PaymentButton` ครอบขั้น review (ขั้น payment จ่ายใหม่ได้ตามเดิม);
  (ข) กันที่ขั้น payment ด้วย (ต้องเก็บสถานะ "แก้ตะกร้าแล้ว" เอง ขัด "ไม่เขียน metadata/cookie"); (ค) ปิด PAY-19 แก้เฉพาะ notice หายหลัง refresh
- ~~**Q-P14**~~ **ตัดสินแล้ว (owner 2026-11-24) = (ข)** พิสูจน์สาเหตุ D-1 ก่อนแล้วทำ PAY-19 ให้เสร็จใน v0.3.1 — ผล: Stripe ปฏิเสธ refund พร้อมเพย์เพราะส่งอีเมลขอบัญชีรับเงินคืนถึงอีเมลลูกค้าสุ่มไม่ได้ (บัญชี test) และ Medusa กลืน error
- ~~**Q-P15**~~ **ตัดสินแล้ว (owner 2026-11-24)** e2e ที่คืนเงินพร้อมเพย์จริงใช้อีเมลลูกค้าจาก GitHub secret `E2E_PROMPTPAY_REFUND_EMAIL` (= อีเมลบัญชี Stripe-Dev) ห้ามเขียนอีเมลจริงลงโค้ด/log/evidence
- ~~**Q-P16**~~ **ตัดสินแล้ว (owner 2026-11-24)** ข้อความคืนเงินของพร้อมเพย์บอกให้ตรวจอีเมลเพื่อกรอกบัญชีรับเงินคืน (กฎข้อ 21f) บัตรคงเดิม; การแจ้ง ops เมื่อคืนเงินล้ม/`refund.failed` = PAY-20 (ADR-029) ไม่อยู่ใน PAY-19

## Follow-up รอบ 42 — คืนเงินล้ม/ค้าง (ADR-029; owner Q-P17 = ทำใน v0.3.1, 2026-11-24)
Status: done (☑ PAY-20 #550, PAY-21 #551 — ปิดรอบ 42 2026-11-24; owner 2026-11-24: ADR-029 accepted ก+ข, Q-P19 = ก, Q-P20 = ไม่เปิด issue) · ที่มา: PAY-19 #548 (CI) — PromptPay ฿810 ตัดเงินแล้วไม่ถูกคืน มีแค่ log · กฎข้อ 21/AC-32 เป็นของ PAY-19 ไม่แตะ
Goal (owner): ระบบต้องรู้เมื่อการคืนเงินล้มหรือค้าง
Out of scope: แก้สถานะเงินใน Medusa อัตโนมัติ, refund ซ้ำอัตโนมัติ, แจ้งลูกค้าอัตโนมัติ, widget admin, แก้ข้อความหน้าร้าน (PAY-11/15/19), refund ที่ `requires_action` (รอลูกค้ากรอกบัญชี = ปกติ)
### What Medusa already gives us (คืนเงินล้ม/ค้าง)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| รู้ว่า refund ที่ provider ล้ม | `refundPaymentsStep` 2.22.1 **กลืน error** (log อย่างเดียว) — ผู้เรียก: `compensatePaymentIfNeededStep`, `cancelOrderWorkflow`, GB-21, script ADR-015; ไม่มี hook/event | ไม่มี → custom (กฎข้อ 22) |
| ร่องรอย refund ที่ล้ม/ค้าง | Payment module เก็บแถว `refund` `status=failed` แบบ soft-delete และ `pending` ระหว่างรอ provider (`RefundStatus`, `payment-module.js:439-470`); อ่านด้วย `listRefunds`/`query.graph` + withDeleted | ใช้ตามเดิม (อ่านอย่างเดียว) |
| ผล async ของ Stripe refund | `getWebhookActionAndData` ตรวจ signature แล้วคืน `not_supported` สำหรับ `refund.*` (ไม่มี `metadata.session_id`); core subscriber ข้าม | ขยาย: subscriber ของเราอ่าน body ที่ตรวจแล้ว (กฎข้อ 23, แบบ `payment-webhook-orphan.ts`) |
| scheduled job | `src/jobs` ของ Medusa (worker รันอยู่แล้ว) + `scheduledJobsDisabled` ของ OPS-15b | ใช้ตามเดิม |
| อีเมลถึง ops + กันส่งซ้ำ | Notification module (Resend) + `idempotency_key` (`notification-module-service.js:39-55`) | ใช้ตามเดิม |
| คืนเงินซ้ำเมื่อ ops ตัดสิน | `refund-orphan-payment.ts` (ADR-015), Refund ของ admin (`refundPaymentWorkflow` + guard PAY-8) | ใช้ตามเดิมใน runbook |
### Business rules (คืนเงินล้ม/ค้าง)
22. (PAY-20 — ADR-029 ก) job `src/jobs/refund-failure-scan.ts` (cron `*/15 * * * *`, ชื่อ `refund-failure-scan`, ข้ามเมื่อ `scheduledJobsDisabled()`) เรียกฟังก์ชันที่ export
    `scanRefundFailures(container, now = new Date())` (test เรียกตรง):
    (a) อ่านแถว `refund` ที่ `created_at ≥ now − 7 วัน` และ `status ∈ {failed, pending}` รวมแถวที่ soft-delete (`listRefunds` + `withDeleted` หรือ `query.graph` — builder ยืนยัน
        ว่าได้แถว failed จริง; ห้าม SQL ตรง) เรียงเก่าก่อน (**เปลี่ยนเป็นใหม่ก่อนใน PAY-23 — กฎข้อ 26c, Q-P23 = ก owner 2026-11-25**) ไม่เกิน 200 แถวต่อรอบ (เกิน → log warn `REFUND_SCAN_TRUNCATED`);
    (b) `failed` และ payment นั้นยังเหลือ `captured − refunded` > 0 (`MathBN` จาก `raw_amount`, นับเฉพาะ refund ที่ไม่ถูกลบ) → alert code `REFUND_FAILED`; เหลือ 0 (คืนสำเร็จภายหลัง) → ไม่ alert;
        `pending` ที่ไม่ถูกลบและ `updated_at ≤ now − 60 นาที` → alert code `REFUND_STUCK`;
    (c) alert ต่อแถว refund: idempotency key `refund-alert:<refund_id>` — มี notification ของ key นี้ที่ไม่ใช่ `failure` แล้ว → ข้าม (ไม่ log/ไม่ส่งซ้ำ); ไม่งั้น `logger.error`
        หนึ่งบรรทัดขึ้นต้นด้วย code พร้อม `refund_id`, `payment_id`, `amount`, `currency_code`, `provider_id`, `cart_id`/`order_id` (จาก `query.graph` ถ้าหาได้), `note`
        แล้วส่งอีเมล template `refund-failed` ถึง `OPS_ALERT_EMAIL` (`resource_type: "payment"`, `resource_id: payment_id`); ไม่ตั้ง env → log warn ข้ามการส่ง
        (log error ซ้ำทุกรอบจนพ้น 7 วัน — ยอมรับ, `checkBootEnv` เตือนตอนบูตอยู่แล้ว); ส่งล้ม → log error แล้วทำแถวถัดไป — job ไม่ throw;
    (d) helper `src/lib/ops-alert.ts` (`sendOpsAlert`: trim env, warn เมื่อไม่ตั้ง, catch การส่ง, ส่ง `idempotency_key`) ใช้ใน PAY-20 และ PAY-21 — ผู้ใช้เดิม 3 ที่ไม่ย้ายใน task นี้;
    (e) อ่านอย่างเดียว: ไม่สร้าง/แก้ refund/payment/order, ไม่ import `stripe`;
    (f) runbook ใหม่ใน `docs/ops/production.md` หัวข้อ **"คืนเงินล้ม/ค้าง (ADR-029)"**: `REFUND_FAILED` → ดูยอดคงเหลือใน `GET /admin/payments/:id` + log `Error was thrown trying to cancel payment`
        ของ payment นั้น → collection ไม่ผูก order ใช้ `refund-orphan-payment.ts`, ผูก order ใช้ Refund ใน admin; Stripe ปฏิเสธซ้ำ (เช่นพร้อมเพย์ส่งอีเมลขอบัญชีไม่ได้) → คืนนอก Stripe
        แล้ว note ใน order + บันทึก incident; `REFUND_STUCK` → **ตรวจ refund ของ PI ใน Stripe Dashboard ก่อน**คืนซ้ำ (กันคืนสองครั้ง); order ที่ยกเลิกแล้ว refund ล้ม → ยอด refund ใน order
        ไม่ตรงเงินจริง (Medusa เพิ่ม order transaction แม้ refund ล้ม) ให้ note ไว้
23. (PAY-21 — ADR-029 ข) subscriber `src/subscribers/stripe-refund-webhook.ts` บน `PaymentWebhookEvents.WebhookReceived` (subscriberId `stripe-refund-webhook`):
    (a) ทำงานเฉพาะ `provider` ขึ้นต้นด้วย `stripe` และ `type` ของ body ∈ {`refund.failed`, `refund.updated`} — อื่นๆ return ทันทีโดยไม่เรียก provider; แปลง `rawData` แบบ Buffer เหมือน `payment-webhook-orphan.ts`;
    (b) เรียก `paymentModule.getWebhookActionAndData(input)` เพื่อตรวจ signature เท่านั้น — throw → log warn `stripe-refund-webhook: skipped` แล้ว return (ไม่ alert);
    (c) `refund.failed` หรือ `refund.updated` ที่ `data.object.status ∈ {failed, canceled}` → `sendOpsAlert` code `STRIPE_REFUND_FAILED` key `stripe-refund-failed:<refund id>` (event ซ้ำ/ทั้งสอง type ของ refund
        เดียวกัน = อีเมลเดียว) data: `refund_id`, `payment_intent`, `amount` (หน่วยหลักตามทศนิยมของสกุลเงิน ด้วย `MathBN`), `currency`, `status`, `failure_reason`; สถานะอื่น → ไม่ทำอะไร;
    (d) ไม่ throw, ไม่เขียน DB, ไม่ import `stripe`;
    (e) เพิ่ม `refund.updated`, `refund.failed` ใน `docs/ops/production.md` "Stripe webhooks" (ระบุว่า Medusa คืน `not_supported` และ subscriber ของเราจัดการ) และ `events=` ของ `stripe listen`
        ใน `.github/workflows/ci.yml` (OPS-10 ตรวจว่าเซตตรงกัน); runbook ข้อ 22f เพิ่ม `STRIPE_REFUND_FAILED` (Medusa ยังแสดง refunded แต่เงินกลับเข้า balance ของ Stripe → ติดต่อลูกค้า คืนใหม่
        ใน Stripe Dashboard หรือนอก Stripe, note ใน order, incident); Go-live checklist ข้อใหม่: endpoint live สมัคร `refund.updated`/`refund.failed` และทดสอบใน test mode ด้วยบัตร
        `4000 0000 0000 5126` (refund แล้วล้มภายหลัง) ว่าอีเมลถึง `OPS_ALERT_EMAIL`
24. ข้อความหน้าร้าน "คืนเงิน" ของ PAY-11/15/19 = ระบบเริ่มคืนเงิน ไม่ใช่เงินถึงแล้ว — ไม่แก้ในรอบนี้ (ADR-029 "ผลที่ตามมา")
### Acceptance criteria (คืนเงินล้ม/ค้าง)
- ☑ AC-33 (PAY-20, กฎข้อ 22) integration (mock payment provider ที่ `refundPayment` throw ได้, `OPS_ALERT_EMAIL=ops@x.test`, mock notification provider):
  (a) payment captured บน collection ของ cart ที่ไม่มี order → `refundPaymentsWorkflow` ขณะ provider throw → workflow ไม่ throw และ result ไม่มี payment นั้น (ยืนยันพฤติกรรม 2.22.1 — ล้มเมื่อ bump เปลี่ยน);
      `scanRefundFailures` → notification 1 รายการ `to="ops@x.test"` template `refund-failed` ที่ data มี `payment_id` + `amount` และ log error ขึ้นต้น `REFUND_FAILED`; รันซ้ำ → ยัง 1 รายการและไม่มี log error เพิ่ม;
  (b) refund ล้มแล้วคืนสำเร็จภายหลัง (provider กลับมาปกติ) ก่อน scan → 0 notification;
  (c) แถว `pending` (builder สร้างด้วยวิธีที่มีจริง) + `now` = +61 นาที → `REFUND_STUCK` 1 รายการ; `now` = +30 นาที → 0; แถว failed ที่ `created_at` เก่ากว่า 7 วันจาก `now` → 0;
  (d) ไม่ตั้ง env → 0 notification + log warn; notification provider throw กับแถวแรกของสองแถว → job ไม่ throw, log error, แถวที่สองยังถูกส่ง; ไม่มี refund/payment/order ใหม่ทุกกรณี;
  (e) unit: ตัวจัดประเภทแบบ pure (แถว refund + ยอด → alert) ครบกรณีกฎข้อ 22b; static: source ของ job/helper ไม่ import `stripe`;
  (f) unit อ่าน `docs/ops/production.md`: มีหัวข้อ "คืนเงินล้ม/ค้าง (ADR-029)" ที่มีคำ `REFUND_FAILED`, `REFUND_STUCK`, `refund-orphan-payment`, "ตรวจ refund ของ PI ใน Stripe Dashboard ก่อน"
- ☑ AC-34 (PAY-21, กฎข้อ 23) integration http (payload ลงนามแบบ `payment-webhook-orphan.spec.ts` → `POST /hooks/payment/stripe_stripe`):
  (a) `refund.failed` ของ `re_x` (PI `pi_x`, 81000 THB satang) → notification 1 รายการ key `stripe-refund-failed:re_x` data `amount` = 810, `payment_intent` = `pi_x`, มี `failure_reason`
      + log error ขึ้นต้น `STRIPE_REFUND_FAILED`; ส่งซ้ำ + `refund.updated` status `failed` ของ `re_x` → ยัง 1 รายการ;
  (b) `refund.updated` status `canceled` ของ `re_y` → 1 รายการ; status `requires_action`/`pending`/`succeeded` → 0;
  (c) signature ผิด → 0 notification + log warn; `payment_intent.succeeded` ปกติ → subscriber นี้ไม่เรียก notification; ไม่มี payment/refund/order ใหม่ทุกกรณี;
  (d) static: `tools/ci/check-stripe-events.sh` ผ่าน (เซต event ใน doc = `ci.yml` รวม `refund.updated`, `refund.failed`); source ของ subscriber ไม่ import `stripe`;
      unit อ่าน `production.md`: runbook มี `STRIPE_REFUND_FAILED` และ checklist มี `4000 0000 0000 5126`
### Test plan (คืนเงินล้ม/ค้าง)
| ระดับ | AC |
|---|---|
| unit (classifier, static import, runbook/checklist grep) | AC-33e–f, AC-34d |
| integration modules/http (mock provider + mock notification) | AC-33a–d, AC-34a–c |
| CI static (`check-stripe-events.sh` ใน `lint-typecheck`) | AC-34d |
### Tasks (คืนเงินล้ม/ค้าง)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| PAY-20 | ☑ #550 — (เงิน — ADR-029 ก) job ตรวจ refund ที่ล้ม/ค้าง + helper `sendOpsAlert` + template `refund-failed` + runbook (กฎข้อ 22) | `apps/backend/src/jobs/refund-failure-scan.ts` (ใหม่), `src/lib/ops-alert.ts` (ใหม่ + unit), `src/lib/refund-alerts.ts` (classifier + unit), `src/modules/resend/templates.ts` (+ test), `docs/ops/production.md`, `src/__tests__/ops-runbook.unit.spec.ts`, `integration-tests/http/refund-failure-scan.spec.ts` (ใหม่) | ~150 LOC + ~250 LOC test | AC-33 | PR เอกสารนี้ (ADR-029 accepted ☑) | `templates.ts`, `production.md` (PAY-21 — ตัวหลัง) |
| PAY-21 | ☑ #551 — (เงิน — ADR-029 ข) subscriber `refund.failed`/`refund.updated` + event ใน Stripe webhooks/`ci.yml` + runbook/checklist (กฎข้อ 23) | `apps/backend/src/subscribers/stripe-refund-webhook.ts` (ใหม่), `docs/ops/production.md`, `.github/workflows/ci.yml` (`events=`), `src/__tests__/ops-runbook.unit.spec.ts`, `integration-tests/http/stripe-refund-webhook.spec.ts` (ใหม่) | ~80 LOC + ~200 LOC test | AC-34 | **PAY-20** (helper + template + หัวข้อ runbook) | `ci.yml` (PAY-19 #548 ถ้าแก้ — ตัวหลัง sync) |

ลำดับ: PAY-20 ∥ PAY-19 (คนละ app) → PAY-21
### Open questions (คืนเงินล้ม/ค้าง)
- ~~**Q-P17**~~ **ตัดสินแล้ว (owner 2026-11-24) = ทำใน v0.3.1** → ADR-029 + PAY-20/21 — คำถามเดิม: แจ้ง ops เมื่อคืนเงินล้ม + รับ `refund.updated`/`refund.failed` ทำใน release นี้หรือหลัง go-live
- ~~**Q-P18**~~ **ตัดสินแล้ว (owner 2026-11-24) = (ก+ข)** ADR-029 accepted → PAY-20 + PAY-21 — คำถามเดิม: อนุมัติ ADR-029 ทางเลือกใด:
  (ก+ข) **[Recommended]** job ตรวจแถว refund ของ Medusa (ล้มทันที/ค้าง) + webhook `refund.failed`/`refund.updated` (ล้มภายหลัง) — ครอบทั้งสองช่อง ไม่มี infra ใหม่ ~230 LOC + test (PAY-20, PAY-21);
  (ก) job อย่างเดียว — ไม่รู้เมื่อพร้อมเพย์/บัตรล้มหลัง Stripe รับ refund แล้ว; (ข) webhook อย่างเดียว — ไม่รู้กรณีที่เกิดจริงใน #548 (Stripe ปฏิเสธตั้งแต่สร้าง refund)
- ~~**Q-P19**~~ **ตัดสินแล้ว (owner 2026-11-24) = (ก)** ops จัดการตาม runbook ไม่แก้ยอดอัตโนมัติใน v0.3.1 — คำถามเดิม: refund ที่ Stripe แจ้งล้มภายหลัง (ข): ข้อมูลใน Medusa ยังนับว่าคืนแล้ว — (ก) **[Recommended]** ไม่แก้ใน v0.3.1: ops note ใน order + incident ตาม runbook (Medusa 2.22.1 ไม่มี API
  เปลี่ยน refund ที่สำเร็จเป็นล้ม); (ข) เปิด task ปรับยอดหลัง go-live (ต้อง ADR ใหม่ — แตะข้อมูลของ Payment module)
- ~~**Q-P20**~~ **ตัดสินแล้ว (owner 2026-11-24) = ไม่เปิด issue upstream** — บันทึกไว้ใน ADR-029 อย่างเดียว (PAY-20 ไม่ต้องร่าง issue) — คำถามเดิม: เปิด issue ที่ Medusa เรื่อง `refundPaymentsStep` กลืน error ของ provider และ `refundPaymentsWorkflow` เพิ่ม order transaction ของ refund ที่ล้ม

## Follow-up รอบ 43 (เสนอ — ปิดรอบ 42 2026-11-24; ☐ รอ owner สั่งทำ)
Status: accepted สำหรับ PAY-23, PAY-24 (owner สั่งทำก่อน go-live — Q-R43-ฉ = ก (owner 2026-11-25) แก้เพิ่ม: 3 task รวมใน v0.3.1) · PAY-22, PAY-25 accepted (owner สั่งเข้ารอบ 55 "ก่อนเปิดร้าน" 2026-12-01 — ตรวจซ้ำบน develop `790c93bd`; กฎข้อ 25 เพิ่มข้อ d ให้สอดคล้อง spec 01 กฎข้อ 164a ของ CORE-102 — owner ยืนยันให้ทำ 2026-12-01) · ที่มา: review/qa/builder #532, #540, #541, #546, #548, #550, #551 ที่ยังเป็นจริงบน develop `599009b6`
Out of scope: จำเหตุของการคืนเงินข้าม reload (Q-P22 = คงไว้), สกุลเงินอื่นนอก THB (PAY-21 ใช้ `decimal_digits` ของ ISO — ตัวคูณของ Stripe ต่างใน ISK/HUF; ทบทวนเมื่อเปิดสกุลเงินอื่น)
### What Medusa already gives us (รอบ 43)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| redirect หลัง Stripe | route `/api/payment-return` ของ starter (ขยายใน PAY-12/18) | ใช้ตามเดิม (กฎข้อ 25) |
| อีเมลถึง ops + กันส่งซ้ำ | Notification module + `idempotency_key`; helper `sendOpsAlert` ของเรา (PAY-20 — soft-delete แถว `failure` ก่อนส่งใหม่ เพราะ 2.22.1 ส่งซ้ำแถว failure ไม่ได้) | ย้ายผู้ใช้เดิมมาใช้ helper (กฎข้อ 27) |
| error ของ Stripe.js | `confirmPayment`/`confirmPromptPayPayment` คืน `error` (`type`/`code`) | map ด้วย `stripeErrorMessage` เดิมของ PAY-17 (กฎข้อ 28) |
### Business rules (รอบ 43)
25. (PAY-22 — re-review/qa #532, CORE-95 #546; ข้อ c ตาม Q-P21 = ก owner 2026-11-25) `/api/payment-return` (`app/api/payment-return/route.ts`):
    (a) เทียบ `redirect_status` แบบไม่สนตัวพิมพ์ (`FAILED` = `failed`) ทั้งแขนง 5xx (~`:60`) และแขนงหลังตรวจ session (~`:82`);
    (b) อ่าน cart ได้ 401/403 และ `redirect_status=failed` → หน้า login ที่ `return_to` = `/<cc>/checkout?step=payment` (เดิม `signIn` ~`:32–33` กลับ `checkoutReviewPath` = `step=review`; ใช้ `loginPathForReturn` ของ `lib/util/login-return.ts` — CORE-103);
    (c) 401/403 และ `redirect_status=succeeded` → `/<cc>/account?notice=payment_received` ผ่าน `unauthorizedLoginPath(cc, true)` ของ CORE-95 (`lib/util/login-notice.ts` ~`:62`) แล้ว login ไป `/<cc>/account/orders` (spec 01 กฎข้อ 151c); สถานะอื่นคงเดิม;
    (d) (รอบ 55 — ตาม spec 01 กฎข้อ 164a ที่ยอมรับแล้ว; owner ยืนยันให้ทำ 2026-12-01) **401** (ไม่ใช่ 403) ล้าง `_medusa_jwt` ด้วย `expireSession` (`lib/data/session.ts`) และหน้า login ของ (b)/สถานะอื่นต่อ `notice=session_expired` (`withSessionExpiredNotice`) — ยกเว้น (c) ที่คง `payment_received` ตัวเดียว (กฎข้อ 164g); 403 คงไม่ล้าง
26. (PAY-23 — review #550, #551; ข้อ c ตาม Q-P23 = ก owner 2026-11-25 — แทนคำว่า "เรียงเก่าก่อน" ของกฎข้อ 22a) alert ของการคืนเงิน:
    (a) `stripe-refund-webhook` ส่ง `source: "stripe"` ใน data ของ template `refund-failed` (ADR-029; job ของ PAY-20 ส่ง `"medusa"`);
    (b) log error เมื่อ lock/ส่งล้มใน subscriber ไม่ขึ้นต้นด้วย `STRIPE_REFUND_FAILED` (code สงวนให้ alert จริง) — ขึ้นต้น `stripe-refund-webhook: alert failed`;
    (c) กฎข้อ 22a เรียง**ใหม่ก่อน** (`created_at` DESC) คงเพดาน 200 และ warn `REFUND_SCAN_TRUNCATED`; แก้ประโยคใน runbook "คืนเงินล้ม/ค้าง (ADR-029)" ให้ตรง;
    (d) test ผูก `order_id` ของ alert `REFUND_FAILED` กับ order จริง (refund ล้มของ order ที่ยกเลิก)
27. (PAY-24 — กฎข้อ 22d) ผู้ส่งอีเมลหา `OPS_ALERT_EMAIL` เดิม 3 ที่ใช้ `sendOpsAlert`: `subscribers/payment-webhook-orphan.ts` (key ใหม่ `payment-webhook-session-not-found:<payment_intent>` — Stripe ส่ง event ซ้ำ = อีเมลเดียว),
    `subscribers/group-buy-payment-captured.ts` และ `workflows/group-buy/membership-payment.ts` (alert give-up) คง key เดิม; code/template/ผู้รับ/ข้อมูลเท่าเดิม; log ขึ้นต้นด้วย code เดิม;
    ส่งล้มแล้วส่งใหม่ได้อีเมลเดียว (ได้จากการ soft-delete แถว failure ของ helper)
28. (PAY-25 — PAY-17 #540, review #540) error ของ Stripe ที่ `promptpay-payment/open-qr.ts` (~`:31`) และ `order/components/order-pay/pay-buttons.tsx` (~`:35`) ใช้ `stripeErrorMessage` (ไม่แสดง `error.message` ภาษาอังกฤษของ Stripe ตรง)
### Acceptance criteria (รอบ 43)
- ☑ AC-35 (PAY-22, กฎข้อ 25) unit ของ route (แบบ AC-31): ทุกคู่ {401, 403} × {`failed`, `FAILED`, `succeeded`, ไม่มีค่า} → location ตามกฎ (ล้มบน develop — `failed` + 401 ได้ `step=review`, `FAILED` + 5xx ได้ `step=review`);
  ทุกแขนง 401/403 ไม่เรียก `setCartCookie`; `succeeded` + 401 → `?notice=payment_received` และ login ไป `/th/account/orders` (unit ของ helper CORE-95);
  401 → `expireSession` ถูกเรียก 1 ครั้งและ location (ยกเว้น `succeeded`) มี `notice=session_expired`; 403 → ไม่เรียก `expireSession` (ล้มบน develop)
- AC-36 (PAY-23, กฎข้อ 26) integration `stripe-refund-webhook.spec.ts`: data ของ notification มี `source: "stripe"` (ล้มบน develop); mock locking throw → ไม่มี log บรรทัดใดขึ้นต้น `STRIPE_REFUND_FAILED`;
  `refund-failure-scan.spec.ts`: refund ล้มของ order ที่ยกเลิก → data `order_id` = id ของ order; แถวที่ใหม่ที่สุดในชุด 201 แถวถูกตรวจ และ unit runbook ตรงประโยคใหม่
- ☑ AC-37 (PAY-24, กฎข้อ 27) static: สามไฟล์ไม่มี `process.env.OPS_ALERT_EMAIL`/`createNotifications` ตรง (ใช้ `sendOpsAlert`); test เดิมของ PAY-6b, GB-20b, GB-23 ผ่านโดยไม่แก้ค่าที่คาด;
  webhook orphan ของ PI เดียวกันมา 2 ครั้ง → notification 1 รายการ; mock notification provider ล้มครั้งแรกแล้วสำเร็จ → แถวที่ไม่ใช่ failure = 1 และรอบที่สามไม่ส่งเพิ่ม
- ☑ AC-38 (PAY-25, กฎข้อ 28) unit Vitest: `openQr` เมื่อ Stripe คืน error ภาษาอังกฤษ → message เป็นอักษรไทย (ล้มบน develop); `PayButtons` (route mock แบบ AC-30) error `card_declined` → ข้อความที่มองเห็นเป็นไทย ไม่มีข้อความของ Stripe
### Test plan (รอบ 43)
| ระดับ | AC |
|---|---|
| unit Vitest (route, helper, component) | AC-35, AC-38 |
| integration http/modules + unit/static | AC-36, AC-37 |
### Tasks (รอบ 43)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| PAY-22 | ☑ #702 — (รอบ 55) `/api/payment-return`: ตัวพิมพ์ของ `redirect_status`, failed + 401 → `step=payment`, notice `payment_received` เมื่อ `succeeded` (กฎข้อ 25), 401 ล้าง JWT (กฎข้อ 25d) | `app/api/payment-return/route.ts` (+ test), `lib/util/login-notice.ts`, `lib/data/session.ts` (ใช้ `expireSession` — ไม่แก้) | ~20 LOC + ~80 LOC test | AC-35 | PR เอกสารรอบ 55 (Q-P21 = ก ☑) | — |
| PAY-23 | ☑ #555 — (v0.3.1 ก่อน go-live; เงิน) alert คืนเงิน: `source`, prefix ของ log, เรียงใหม่ก่อน, test `order_id` (กฎข้อ 26) | `src/subscribers/stripe-refund-webhook.ts`, `src/jobs/refund-failure-scan.ts`, `docs/ops/production.md`, test | ~15 LOC + ~80 LOC test | AC-36 | PR เอกสารปิดรอบ 42 (Q-P23 = ก ☑) | `production.md` (OPS-37 — ตัวหลัง sync) |
| PAY-24 | ☑ #556 — (v0.3.1 ก่อน go-live; เงิน) ย้ายผู้ส่ง `OPS_ALERT_EMAIL` 3 ที่มาใช้ `sendOpsAlert` (กฎข้อ 27) | ไฟล์ในกฎข้อ 27, test | ~−30 LOC + ~80 LOC test | AC-37 | PR เอกสารปิดรอบ 42 | `membership-payment.ts` (GB-33 แตะเฉพาะ test — ไม่ชน) |
| PAY-25 | ☑ #701 — (รอบ 55) ข้อความไทยของ error Stripe ตอนเปิด QR และหน้าจ่าย order (กฎข้อ 28); qa | ไฟล์ในกฎข้อ 28 (+ test) | ~10 LOC + ~60 LOC test | AC-38 | PR เอกสารรอบ 55 | — |

- **PAY-26 (รอบ 51)** — Stripe customer เดียวต่อลูกค้าข้าม provider (แก้พร้อมเพย์ 500 หลังจ่ายบัตร) — กฎ/AC อยู่ใน spec 01 กฎข้อ 157, AC-198–199 และ ADR-035

ลำดับ: ทั้งสี่ตัวขนานกันได้ (∥) — v0.3.1 ก่อน go-live: PAY-23 ∥ PAY-24 (owner สั่งแล้ว 2026-11-25); PAY-22 ∥ PAY-25 รอบ 55 (owner สั่ง 2026-12-01)
### Open questions (รอบ 43)
- ~~**Q-P21**~~ **ตัดสินแล้ว (owner 2026-11-25) = (ก)** notice `payment_received` เฉพาะ `redirect_status=succeeded` → PAY-22 กฎข้อ 25c — คำถามเดิม: (CORE-95 #546) กลับจาก Stripe redirect (`/api/payment-return`) แล้ว session หมด (401/403) ลูกค้าเห็นหน้า login เปล่า ไม่มี notice "ได้รับชำระเงินแล้ว" แบบ CORE-95:
  (ก) **[Recommended]** เพิ่มใน PAY-22 เฉพาะ `redirect_status=succeeded` (กฎข้อ 25c) — ทางเดียวกับปุ่มบัตรของ CORE-95 ~10 LOC ใช้ helper เดิม; ข้อความไม่สัญญาว่ามี order (order มาจาก webhook ตาม ADR-015);
  (ข) ไม่เพิ่ม — redirect เกิดเฉพาะบัตร 3DS/พร้อมเพย์บนมือถือ และ session หมดระหว่างนั้นหายาก; PAY-22 ทำแค่ (a)(b)
- ~~**Q-P22**~~ **ตัดสินแล้ว (owner 2026-11-25) = (ก) คงไว้** ไม่จำเหตุเฉพาะหลัง refresh ไม่มี task — คำถามเดิม: (PAY-19 #548, review #548) หลัง reload ข้อความคืนเงินเฉพาะเหตุ (เช่นโปรโมชันใช้ไม่ได้ของ CORE-76, สิทธิ์ flash) กลายเป็น `REVIEW_REFUNDED_NOTICE` ทั่วไป (กฎข้อ 21a — Store API ไม่บอกเหตุ):
  (ก) **[Recommended]** คงไว้ — ลูกค้ายังรู้ว่าคืนเงินแล้วและไปแก้ที่ตะกร้าได้ (ตะกร้าเตือนเหตุของ FS-21/CORE-76 อยู่แล้ว); ไม่เก็บสถานะใหม่ (ตรง Q-P13 = ก); ไม่มีงาน;
  (ข) จำเหตุต่อ cart (`cart.metadata` ฝั่ง backend ตอน compensation) แล้วแสดงข้อความเดิมหลัง reload — ~100 LOC + integration; ขัดหลัก "ไม่เขียน metadata" ของ Q-P13 จึงต้องมี ADR
- ~~**Q-P23**~~ **ตัดสินแล้ว (owner 2026-11-25) = (ก)** เรียงใหม่ก่อน → PAY-23 กฎข้อ 26c — คำถามเดิม: (review #550) job `refund-failure-scan` เรียงเก่าก่อน + เพดาน 200: ถ้ามีแถว failed/pending เกิน 200 ใน 7 วัน แถว**ใหม่**ไม่ถูกตรวจจนแถวเก่าพ้น 7 วัน (มีแค่ warn `REFUND_SCAN_TRUNCATED`):
  (ก) **[Recommended]** เรียงใหม่ก่อน (กฎข้อ 26c) — refund ที่ล้มใหม่ถูกแจ้งภายใน 15 นาทีเสมอ; ที่หลุดคือแถวเก่าซึ่งรอบก่อนแจ้งไปแล้ว; ~2 LOC + test; ถ้าล้มพร้อมกันเกิน 200 ใน 15 นาที แถวเก่าสุดของชุดนั้นเหลือแค่ warn (runbook ให้ตรวจมือ);
  (ข) อ่านทีละหน้าจนครบหน้าต่าง 7 วัน — ไม่หลุดเลย แต่เหตุการณ์ใหญ่ส่งอีเมลหลายร้อยฉบับในรอบเดียว ~20 LOC;
  (ค) คงเดิม — ยอมรับตามที่เขียนใน runbook แล้ว

## Follow-up รอบ 51 ชุด B (2026-11-29 — qa exploratory ก่อน v0.4.0; owner สั่งแก้ก่อน release)
Status: done (ปิดรอบ 51 2026-11-30 — PAY-28 #652, PAY-27a #656, PAY-27b #657) · accepted (owner 2026-11-29 — Q-R51-6 = (ค) สร้าง QR ใหม่อัตโนมัติ; guard ฝั่ง backend ของการแก้ cart ทำในรอบนี้ = PAY-28, ADR-036) · ต่อจากกฎข้อ 28, AC-38 (PAY-26 ของรอบ 51 อยู่ใน spec 01)
Goal (owner's words): แสดง QR พร้อมเพย์อยู่แล้วกด "เพิ่มโค้ดส่วนลด" → session ถูกลบ QR หายเงียบ ไม่มีข้อความ (`payment-session-reset-notice` ไม่ขึ้น) — owner เลือกให้สร้าง QR ใหม่ของยอดใหม่ให้อัตโนมัติ;
(review #644 → owner 2026-11-29) การแก้ cart ที่ PI ชำระแล้วต้องไม่ทำให้ Medusa ลบ session (กัน orphan ทั้งของ PAY-27 และของการคืนเงินอัตโนมัติ FS-27/28) — ใช้ guard ฝั่ง backend แบบ ADR-015/025 ในรอบนี้
Out of scope: สร้าง session บัตรใหม่อัตโนมัติ (บัตรใช้ notice ของกฎข้อ 29e); ยอด 0 (ร้านชำระยอด 0 ผ่าน Stripe ไม่ได้อยู่แล้ว — ใช้ notice ของข้อ e); ขั้น payment (`payment-session-reset-notice` ของกฎข้อ 16/18 คงเดิม);
guard ของ route admin/draft order (ไม่มีผู้ใช้หน้าร้าน); ปิด TOCTOU ที่เหลือของ ADR-015 (ช่วงหลัง guard ก่อน route ลบ — D เป็นตาข่ายเดิม)

### What Medusa already gives us (รอบ 51 ชุด B)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| session หลังยอด cart เปลี่ยน | แก้โค้ด (`applyPromotions` → `POST /store/carts/:id` → `updateCartWorkflow` → `refreshCartItemsWorkflow`) เรียก `refreshPaymentCollectionForCartWorkflow`: **ยอดเท่าเดิม → ไม่ลบ session**; ยอดเปลี่ยน → `deletePaymentSessionsWorkflow` + อัปเดต `amount` ของ collection เดิม (core-flows 2.22.1 `cart/workflows/refresh-payment-collection.js:88–116`) | ใช้ตามเดิม — storefront สร้าง session ใหม่บน collection เดิม (กฎข้อ 29) |
| ยกเลิก PI เดิม | `deletePayment` ของ Stripe provider = `paymentIntents.cancel` ที่**ข้าม** error เมื่อ PI เป็น `canceled` หรือ `succeeded` (`@medusajs/payment-stripe` 2.22.1 `core/stripe-base.js:168–209`) → PI `requires_action` (QR ที่ยังไม่จ่าย) ถูก cancel จริงก่อน action ตอบ (สแกน QR เดิมหลังนั้นจ่ายไม่ได้); PI ที่จ่ายแล้ว (`succeeded`) **session ถูกลบแต่เงินยังอยู่**; กรณีที่รู้ (review #644 nit 2): cancel ล้มด้วยเหตุอื่น (PI `processing`, network) → `deletePaymentSessionsStep` กลืน error → session เดิมยังอยู่แต่ `amount` ของ collection ถูกอัปเดตแล้ว → ไม่มี trigger ของกฎข้อ 29b และ QR เดิมยอดเดิมยังแสดง (เกิดยาก — `processing` ของพร้อมเพย์สั้นมาก; ไม่มี task) | ใช้ตามเดิม + **guard PAY-28** (กฎข้อ 30) ไม่ให้ถึงการลบเมื่อ PI ชำระแล้ว; storefront ตรวจสถานะ PI เดิมก่อนสร้างใหม่เป็นด่านสำรอง (กฎข้อ 29c) |
| route ของ store ที่ refresh payment collection (2.22.1) | `POST /store/carts/:id` (`updateCartWorkflow`), `POST /store/carts/:id/line-items` (`addToCartWorkflow`), `POST`/`DELETE /store/carts/:id/line-items/:line_id` (`updateLineItemInCartWorkflow`/`deleteLineItemsWorkflow`), `POST`/`DELETE /store/carts/:id/promotions` (`updateCartPromotionsWorkflow`), `POST /store/carts/:id/shipping-methods` (`addShippingMethodToCartWorkflow`), `POST /store/carts/:id/customer` (`transferCartCustomerWorkflow`) — ทุก workflow เรียก `refreshPaymentCollectionForCartWorkflow` (ตรง หรือผ่าน `refreshCartItemsWorkflow`; `@medusajs/medusa/dist/api/store/carts/**/route.js` + core-flows); `POST /store/carts/:id/taxes` (`updateTaxLinesWorkflow`) ไม่ refresh | ใช้ตามเดิม — ใส่ guard หน้า route เหล่านี้ (กฎข้อ 30a) |
| guard "PI ชำระแล้ว ห้ามลบ session" | `guardPaidStripeSession` ของเรา (ADR-015 A — `authorizePaymentSession` ใต้ lock `cart_id`, fail closed) บน `POST /store/payment-collections/:id/payment-sessions` (`src/api/middlewares.ts:69–73`); เกณฑ์ "คืนครบแล้ว" ของ `resetRefundedCartPaymentCollection` (ADR-025) | **ขยาย** — แยกตรรกะตรวจเป็นฟังก์ชันร่วม ใช้กับ route ของ cart (ผู้ใช้ที่ 2 — กฎข้อ 30, ADR-036) |
| สร้าง session/QR ใหม่ | `renewPromptPayQr` → `renewPromptPaySession` (สร้าง session บน collection เดิม; 409 `PAYMENT_ALREADY_COMPLETED` → `already-paid`) และ `openQr` (confirm PI ใหม่ แสดง QR, 10 นาทีนับจาก `created` ของ PI ใหม่ — Q3) ที่ทางหมดอายุของ PAY-2 ใช้อยู่ (`promptpay-payment/index.tsx:52–60, 175–218`) | ใช้ตามเดิม — ไม่มี action/route ใหม่ |
| PI เดิมจ่ายแล้วแต่ session ถูกลบ | webhook ของ PI ที่ไม่มี session → `payment-webhook-orphan` alert ถึง ops (ADR-015 Q5) + refund ด้วย script (ADR-015 Q7) | ใช้ตามเดิม — หน้าร้านแสดง `PromptPayOrderDelayed` เดิม (ติดต่อร้าน) |
| provider ของ session ที่ถูกลบ | ไม่มี — `deletePaymentSession` ของ `@medusajs/payment` 2.22.1 ลบแถวจริง (`services/payment-module.js:217–223`) และ collection ไม่เก็บ provider ที่เคยใช้ → server แยก "session เพิ่งถูกลบเพราะยอดเปลี่ยน" ออกจาก "ไม่เคยมี session" ไม่ได้ | client จำเองช่วงที่ขั้น review เปิด (กฎข้อ 29a, 29i) — ไม่เขียน metadata/cookie |

### Business rules (รอบ 51 ชุด B)
29. (PAY-27 — Q-R51-6 = (ค) owner 2026-11-29) ขั้น review เมื่อยอด cart เปลี่ยนระหว่างแสดง QR พร้อมเพย์ (เช่น ใส่/ลบโค้ด — ทุกสาเหตุที่ทำให้ Medusa ลบ session):
    (a) **คง component ไว้**: `Review` (`checkout/components/review/index.tsx`) จำ provider ของ session ล่าสุดที่เห็นระหว่างที่ขั้น review เปิดต่อเนื่อง (ล้างเมื่อ `step` ไม่ใช่ `review`) แล้วส่งให้ `PaymentButton` (`payment-button/index.tsx`, prop `lastProviderId` — จำที่เดียว) — `payment_sessions` ว่าง (และไม่ใช่ `refundedWithoutSession`) แต่ provider ล่าสุดเป็นพร้อมเพย์ → render `PromptPayCheckout` ตัวเดิมต่อ;
        `PaymentWrapper` (`payment-wrapper/index.tsx` — ครอบ `CheckoutForm` ทั้งหมดที่ `checkout/page.tsx:45` จึงอยู่**เหนือ** `Review`) คง Elements ของ session Stripe ล่าสุด (บัตร `isStripeLike` **และ**พร้อมเพย์) ที่เห็นระหว่าง `step=review` เมื่อ `payment_sessions` ว่าง —
        ไม่สลับเป็น `<div>` ซึ่งทำให้ React mount `Review` ใหม่จนสิ่งที่จำไว้หาย (key ของ `Elements` คงเดิม: บัตร = `client_secret` เดิม, พร้อมเพย์ = provider — `stripe-wrapper.tsx:48–53`);
        เลิกคงเมื่อ `step` ไม่ใช่ `review` (ขั้น payment ต้องไม่ใช้ secret ของ PI ที่ถูก cancel) หรือเมื่อมี session ใหม่ (ใช้ session ใหม่ตามเดิม); จำใน state ระหว่าง render ของ component (ไม่มี state ถาวร/cookie);
        หน้าที่ไม่มี `step` (หน้าจ่าย order ของ PAY-3b) ไม่คง — พฤติกรรมเดิม; PI บัตรที่ถูกลบไม่ถูก confirm เพราะแขนงบัตรของ `PaymentButton` ถูกแทนด้วย notice ข้อ e
        (state `qr`/`awaitingOrder`/`finishing` ไม่หาย) แทนแขนง default;
    (b) **trigger**: `PromptPayCheckout` (`promptpay-payment/index.tsx`) เห็น session หายจาก props ขณะ `qr` แสดงอยู่ และไม่อยู่ใน `awaitingOrder`/`finishing`/`delayed`/`refunded` (รวม `refunded` จากผลของ `finish()` ที่ `placeOrder` ได้ `PROMOTION_ENDED` หรือเหตุอื่นที่รู้ของกฎข้อ 17 — **ไม่ renew** เพราะเงินอยู่ในเส้นทางคืนเงินและเหตุยังอยู่ในตะกร้า) → ซ่อน QR เดิมทันที (ไม่ให้สแกน PI ที่ถูก cancel)
        แล้วเริ่ม "renew จากยอดเปลี่ยน" หนึ่งครั้ง (guard ด้วย ref แบบ PAY-16 b — ระหว่างทำไม่เริ่มซ้ำ); ยอดเท่าเดิม Medusa ไม่ลบ session → ไม่มี trigger (QR เดิมแสดงต่อ ไม่มีข้อความ);
    (c) **ลูกค้าจ่าย QR เดิมทันก่อนแก้โค้ด**: ด่านหลักคือ guard PAY-28 (กฎข้อ 30) — action แก้โค้ดได้ 409 `PAYMENT_ALREADY_COMPLETED`, session เดิม**ไม่ถูกลบ** → ไม่มี trigger ข้อ (b), `discount-code` แสดงข้อความไทยของกฎข้อ 30d
        และ poll เดิมของ `PromptPayCheckout` ได้ order ยอดเดิม (โค้ดไม่ถูกใส่);
        ด่านสำรอง (TOCTOU ของ ADR-015 — ลูกค้าจ่ายในช่วงหลัง guard ก่อน Medusa ลบ): ก่อน renew ตรวจ PI เดิมแบบ `expire()` เดิม `stripe.retrievePaymentIntent(<client secret เดิมที่จำไว้>)` → `promptPayExpiryAction` = `keep-polling` (`succeeded`/`processing`):
        **ไม่สร้าง session ใหม่** (ลูกค้าอาจจ่ายซ้ำ) แสดง `PromptPayOrderDelayed` เดิม (webhook เป็น orphan ถึง ops ตาม ADR-015 D);
        retrieve ล้ม (network) → ถือว่าไม่รู้ ไม่สร้างใหม่ แสดงปุ่ม `promptpay-retry-button` (ลูกค้ากดเองแล้วทำข้อนี้ซ้ำ);
    (d) PI เดิมไม่ได้จ่าย (`canceled`/`requires_*`) → `renewPromptPayQr(cart, providerId)` → `renewed` → `router.refresh()` แล้วเมื่อ props มี session พร้อมเพย์ที่ client secret **ต่างจากเดิม** เรียก `showQr()` อัตโนมัติหนึ่งครั้งต่อ secret
        → QR ใหม่ (countdown 10 นาทีของ PI ใหม่) พร้อม `promptpay-amount-changed` (`role="status"`, ไทย) "ยอดชำระเปลี่ยนเป็น ฿<cart.total ใหม่> คิวอาร์โค้ดเดิมใช้ไม่ได้แล้ว กรุณาสแกนคิวอาร์โค้ดใหม่" (หายเมื่อ QR ใหม่หมดอายุ/จ่ายแล้ว);
        `already-paid` → `awaitOrder()` เดิม (PAY-6b); `error` → ข้อความเดิมของ `renewPromptPayQr` + `promptpay-retry-button`; refresh ไม่มาใน 10 วินาที → เลิกรอ แสดง `promptpay-retry-button` (แบบ PAY-16 c ไม่ค้าง skeleton);
    (e) **ไม่ renew อัตโนมัติ** → แขนง default แสดง notice `review-payment-reset-notice` (`role="alert"`, ไทย "ยังไม่มีวิธีชำระเงินสำหรับยอดปัจจุบัน (ยอดอาจเปลี่ยนเพราะเพิ่มหรือลบโค้ดส่วนลด) กรุณาเลือกวิธีชำระเงินอีกครั้ง")
        + ลิงก์ `review-payment-reselect` (`Button asChild` ไป `?step=payment` — spec 09 กฎ 60) แทนปุ่ม disabled เปล่า เมื่อ `!notReady`, `payment_sessions` ว่างหลังเคยเห็น session ระหว่างที่ขั้น review เปิดอยู่ (ข้อ i) และ: session ที่หายเป็นบัตร/manual, session พร้อมเพย์ที่หายตอนยังไม่แสดง QR,
        `cart.total` = 0, หรือ renew อัตโนมัติครบ 5 ครั้งใน mount เดียว (กันวนเมื่อยอดเปลี่ยนต่อเนื่อง); `notReady` → ปุ่ม disabled เดิม;
        เปิดหน้า/reload ที่ไม่มี session (ไม่เคยเห็น session ในช่วงนั้น) → **ไม่**แสดง notice — `Review` พาไป `step=payment` ตามกฎข้อ 127 ของ spec 01 (ระหว่างรอ replace แขนง default แสดงปุ่ม disabled เดิม);
    (f) **ใส่โค้ดติดกันหลายครั้ง**: action ของ `discount-code` ทำได้ทีละตัวอยู่แล้ว (CORE-40 กฎข้อ 98a); session ที่ renew ได้แล้วถูกลบอีกเพราะยอดเปลี่ยนอีก → trigger ข้อ (b) ใหม่ (นับรวมในเพดาน 5); `showQr` อัตโนมัติใช้ secret ล่าสุดเท่านั้น
        (secret ที่ไม่อยู่ใน props แล้วห้าม confirm);
    (g) **เปลี่ยนเป็นบัตร**: ลูกค้ากดแก้วิธีชำระ (`?step=payment`) → `PromptPayCheckout` unmount ยกเลิกการรอ refresh/`showQr` ที่ค้าง (ไม่ confirm PI หลัง unmount); session บัตรที่สร้างในขั้น payment ทำให้ Medusa ลบ session พร้อมเพย์ตามเดิม —
        ถ้า renew ที่ส่งไปแล้วตอบช้ากว่าการเลือกบัตร ขั้น payment แสดงตาม cart จริง (กลไก `awaitingSessionFor`/notice ของ CORE-19e/PAY-16 เดิม) ลูกค้าเลือกบัตรซ้ำได้;
    (h) ไม่แตะ `discount-code` และ action ของ cart (ข้อความ 409 ของกฎข้อ 30d มาจาก helper กลาง); การ renew ใช้ action เดิม (`renewPromptPaySession`) ไม่มี route ใหม่; การ poll/`finish` ของ PAY-17 กฎข้อ 19b คงเดิม (trigger ข้อ b ไม่เกิดระหว่าง `finishing`);
    (i) **server ต้องไม่ redirect ตัดหน้า** (builder PAY-27 พบ 2026-11-29): action แก้โค้ด revalidate cache แล้ว Next render หน้าเดิมใน response ของ action — `checkout-form` (server) เห็น cart ไม่มี session จึง redirect `step=payment` ตามกฎข้อ 127 เดิม
        ก่อน client ทำข้อ (a)–(e) ได้ (`PromptPayCheckout` unmount) และ server แยกกรณีนี้ออกจาก AC-168 ("มี collection แต่ไม่มี session") ไม่ได้ (ตาราง What Medusa) →
        ย้ายการตัดสิน review→payment ของกฎข้อ 127 ไปฝั่ง client ตาม spec 01 กฎข้อ 127 (แก้ 2026-11-29): `Review` เรียก `router.replace` ไป `?step=payment` เมื่อไม่มี session ที่ใช้ได้ (effect อยู่ระดับบนสุดของ `Review` ไม่อยู่ใต้ `isOpen && previousStepsCompleted` — เงื่อนไขนั้นต้องมี `cart.payment_collection` จึงไม่ครอบกรณี AC-168 "ไม่มี collection"; ทำงานเฉพาะเมื่อ `step=review`) **ยกเว้น** `payment_sessions` ว่างหลังเคยเห็น session ในช่วงที่ review เปิด (= ข้อ a/e)
        และ `refundedWithoutSession` (กฎข้อ 21e); `checkoutRedirectStep("review", …)` คืน `null` เมื่อขั้นก่อนหน้าเสร็จ (address/delivery ไม่ครบยัง redirect ฝั่ง server); ไม่ใช้ header ภายในของ Next (`next-action`), cookie, metadata หรือ route ใหม่;
    (j) **ขอบเขต PR (review #654)**: **27a** = ข้อ i + ส่วนของข้อ a ที่จำ "เคยเห็น session" (`Review` + prop `lastProviderId`) + การคง Elements ของ `PaymentWrapper` (บัตรและพร้อมเพย์) + ข้อ e;
        ระหว่างที่มีแค่ 27a session ที่หายระหว่าง review **ทุก provider รวมพร้อมเพย์** ได้ notice + ลิงก์ของข้อ e ไม่ redirect (= ทางสำรอง (ก) ของ Q-R51-6 — ดีกว่า develop ที่ QR หายเงียบ);
        **27b** = ส่วนของข้อ a ที่ render `PromptPayCheckout` ตัวเดิมต่อ + ข้อ b–d, f–h (renew อัตโนมัติ) — พร้อมเพย์เปลี่ยนจาก notice เป็น QR ใหม่
30. (PAY-28 — owner 2026-11-29 จาก review #644; **ADR-036** ขยาย ADR-015 A ไปที่ route แก้ cart) guard "PI ชำระแล้ว ห้ามแก้ cart" ก่อน route ของ Medusa ที่ refresh payment collection:
    (a) middleware ใหม่ `guardPaidStripeSessionOfCart` (`src/api/store/carts/paid-session-guard.ts`) ลงทะเบียนใน `src/api/middlewares.ts` (ระบุ method — หลัง auth + ownership แบบ PAY-6) บน `POST /store/carts/:id`, `POST /store/carts/:id/line-items`,
        `POST`/`DELETE /store/carts/:id/line-items/:line_id`, `POST`/`DELETE /store/carts/:id/promotions`, `POST /store/carts/:id/shipping-methods`, `POST /store/carts/:id/customer` (ตาราง "What Medusa" ข้างบน), `POST /store/carts/:id/taxes` (Medusa 2.23.0 refresh payment collection หลังคำนวณภาษี — OPS-47, spec 07 กฎข้อ 27j);
        ไม่ครอบ `GET`, `/complete`, `POST /store/carts`; route ของเราใต้ `src/api/store/**` ที่รัน workflow เหล่านี้กับ cart เดิม — builder grep แล้วเพิ่ม (ไม่พบ → ระบุใน PR);
    (b) ตรรกะตรวจ**ตัวเดียว**กับ `guardPaidStripeSession`: แยกเป็นฟังก์ชันร่วม (เช่น `assertCollectionNotPaid(scope, collectionId)` ใน `stripe-session-guard.ts`) ให้สอง middleware เรียก — ไม่ copy;
        cart ไม่มี collection หรือไม่มี session Stripe ที่มี `data.id` → `next()` โดยไม่เรียก provider; collection ที่คืนเงินครบแล้ว (เกณฑ์เดียวกับ `resetRefundedCartPaymentCollection` ของ ADR-025) → `next()`;
        นอกนั้นตรวจทุก session ใต้ lock `cart_id` ตามตารางของ ADR-015 A (มี `authorized_at`/payment, PI `succeeded`/`requires_capture`/`processing` → 409 `PAYMENT_ALREADY_COMPLETED`; `NOT_ALLOWED` → `next()`; error อื่น → fail closed);
    (c) ผล: session เดิมไม่ถูกลบ → webhook → `processPaymentWorkflow` → `completeCartWorkflow` ได้ order หรือ hook ปฏิเสธ (เช่น `PROMOTION_ENDED` ของ spec 03 กฎข้อ 32) → `compensatePaymentIfNeededStep` คืนเงินเต็มอัตโนมัติ — ไม่มี orphan;
    (d) storefront: `applyPromotions` (`lib/data/cart.ts` — ใช้ `medusaFetch` ที่เก็บ code อยู่แล้ว ADR-028) เพิ่ม `PAYMENT_ALREADY_COMPLETED` ใน allow-list ของ `actionFailure`; ข้อความไทยของผลนี้สำหรับการแก้ตะกร้า
        "ได้รับชำระเงินของตะกร้านี้แล้ว ระบบกำลังสร้างคำสั่งซื้อ จึงแก้ไขตะกร้าไม่ได้ในขณะนี้" (constant ใน `lib/util/checkout-error.ts` ผ่าน `actionErrorMessage` — ทางเดิมที่ตรวจ `result.error === PAYMENT_ALREADY_COMPLETED` ก่อนเรียกข้อความ เช่น renew ของ PAY-14/PromptPay ไม่เปลี่ยน);
        ~~action อื่นที่ใช้ `sdk` (ทิ้ง code) แสดง fallback ไทยเดิม — เงินปลอดภัยเพราะ backend กันแล้ว;~~ **แทนโดยกฎข้อ 32 (PAY-30 รอบ 56)**: ทุก action แก้ตะกร้าแสดงข้อความนี้;
    (e) ต้นทุนที่ยอมรับ: Stripe retrieve 1 ครั้ง (ผ่าน provider) ต่อการแก้ cart ที่มี session Stripe (cart ที่ยังไม่ถึงขั้นชำระไม่มี session); Stripe ล่ม → แก้ cart ที่มี session Stripe ไม่ได้ชั่วคราว (fail closed ADR-015 A3); TOCTOU เดิมคงอยู่ (D เป็นตาข่าย);
    (f) (planner 2026-11-29 จาก WIP ของ PAY-27) `authorizePaymentSession` ของ `@medusajs/payment` 2.22.1 บันทึก `status` ที่ provider คืนก่อน throw `NOT_ALLOWED` (`services/payment-module.js:255–262`) →
        QR พร้อมเพย์ที่แสดงอยู่ (PI `requires_action`) + แก้ cart ที่ยอดไม่เปลี่ยน (เช่น โค้ดที่ใช้ไม่ได้) = session เดิมอยู่ต่อแต่ `status` = `requires_more`;
        storefront นับ `requires_more` เป็น session ที่ใช้ได้ใน `promptPaySession` (`lib/util/payment-session.ts`) และ `paymentStepDone` (`lib/util/digital-checkout.ts` — spec 01 กฎข้อ 127)
        ไม่งั้นหน้า review เด้งไป `step=payment` และ QR เดิมหาย (ถดถอยจาก develop เมื่อ PAY-28 merge); บัตรที่ PI มี `last_payment_error` ได้ `error` → กฎข้อ 127 เดิม (ไปกรอกบัตรใหม่ที่ `step=payment` — ข้อสังเกต ไม่มี task)

### Acceptance criteria (รอบ 51 ชุด B)
- ☑ AC-39 (PAY-27 — 27a #656, 27b #657, กฎข้อ 29; ส่วนของ PR ตามกฎข้อ 29j) — **27b** unit Vitest: helper pure ใน `lib/util/payment-session.ts` ตัดสิน "renew / แสดง delayed / notice" จาก (session หาย?, QR แสดงอยู่?, สถานะ PI เดิม, `cart.total`, จำนวนครั้งที่ renew, `finishing`/`awaitingOrder`) ครบทุกแขนงของข้อ (b)–(f);
  **27a** render `Review` + `PaymentButton` ของจริง (mock `useRouter`): render ด้วย cart ที่มี session manual แล้ว rerender ด้วย `payment_sessions: []` → `review-payment-reset-notice` + `review-payment-reselect` (href มี `step=payment`) และไม่เรียก `router.replace` (**ล้มบน develop**);
  render แรกด้วย `payment_sessions: []` หรือไม่มี collection (ไม่เคยเห็น session) → `router.replace` ไป `step=payment` 1 ครั้ง ไม่มี notice; session `canceled` → `router.replace`; `requires_more`/gift card ยอด 0 → ไม่ replace;
  `notReady` → ไม่มี notice; คืนเงินแล้ว → `review-refunded-notice` เดิม ไม่ replace; unit `src/ev-7c-digital-only-checkout.test.ts`: `checkoutRedirectStep("review", …)` ของ cart ที่ขั้นก่อนหน้าเสร็จ → `null` ทุกสถานะ session
  (address/delivery ไม่ครบ → ผลเดิม) และ helper pure ของ client (เช่น `reviewNeedsPaymentStep(cart, lostInReview)` ใน `lib/util/digital-checkout.ts`) ครบแขนงของ spec 01 กฎข้อ 127;
  **27a** render `PaymentWrapper` ของจริงครอบ `Review` + `PaymentButton` (mock `Elements` ของ `@stripe/react-stripe-js` ที่นับ mount/unmount, `useSearchParams` = `step=review`):
      session บัตร `pp_stripe_stripe` (`pending`, มี `client_secret`) แล้ว rerender ด้วย `payment_sessions: []` → `review-payment-reset-notice` + `review-payment-reselect`, ไม่เรียก `router.replace`, `Elements` ไม่ unmount (**ล้มบน develop**);
      session พร้อมเพย์แล้ว `[]` → ไม่ replace, `Elements` ไม่ unmount และ (เฉพาะ 27a) เห็น notice — 27b เปลี่ยนค่าที่คาดเป็น `PromptPayCheckout` ตัวเดิม;
      `step=payment` + `[]` → wrapper เป็น `<div>` (ไม่คง secret เก่า); `step=review` + session ใหม่ → `Elements` ได้ session ใหม่; ไม่มี `step` (หน้าจ่าย order) + `[]` → `<div>`;
  e2e ใหม่ `e2e/pay-27-promptpay-amount-changed.spec.ts` (Stripe test mode, ลูกค้า login, 1280 + 375) — (a)–(e) **27b**, (f)–(h) **27a**:
  (a) พร้อมเพย์แสดง QR (helper ของ `core-19f`) จด PI เดิม → ใส่โค้ดของ test (fixed) → ภายใน 15 วินาทีเห็น `promptpay-panel` ใหม่ + `promptpay-amount-changed` (อักษรไทย มียอดใหม่) (**ล้มบน develop** — QR หาย ไม่มีข้อความ);
      Stripe API: PI เดิม `canceled`, PI ใหม่ `amount` = `total` ใหม่ของ cart × 100 และ `requires_action`; จ่าย PI ใหม่ (confirm แบบ test) → ได้ order 1 รายการยอดใหม่;
  (b) ใส่โค้ดแล้วลบโค้ดติดกัน → สุดท้ายมี QR เดียวของยอดล่าสุด, PI ที่ไม่ใช่ตัวล่าสุดทั้งหมด `canceled`, ไม่มี `confirmPayment` กับ secret ที่ไม่ใช่ตัวล่าสุด (นับ request `payment_intents/<id>/confirm`);
  (c) PI เดิมจ่ายแล้วก่อนแก้โค้ด (confirm PI เดิมผ่าน Stripe API แล้วใส่โค้ด) → `POST /store/carts/:id` ได้ 409 `PAYMENT_ALREADY_COMPLETED` (PAY-28), `promotion-error` แสดงข้อความของกฎข้อ 30d, ไม่มี `POST .../payment-sessions` ใหม่
      และภายใน 30 วินาทีได้ order 1 รายการยอดเดิม (ไม่มีโค้ด); ด่านสำรองของข้อ (c) (PI จ่ายแล้วแต่ session ถูกลบ) ทดสอบด้วย unit ของ helper;
  (d) โค้ดที่ใช้ไม่ได้ (ยอดเท่าเดิม) → QR เดิม (PI เดิม) แสดงต่อ ไม่มี `promptpay-amount-changed`; (e) หลัง QR ใหม่ กดแก้วิธีชำระ เลือกบัตร → จ่ายบัตร `4242…` ได้ order (PI พร้อมเพย์ล่าสุด `canceled`);
  (f) manual payment (CI ไม่ต้องใช้ Stripe) ขั้น review มี session → ใส่โค้ด → เห็น `review-payment-reset-notice` → `review-payment-reselect` → เลือกใหม่แล้วชำระได้;
  (g) (กฎข้อ 29i) manual: ใส่โค้ดแล้ว URL ยังเป็น `step=review` ตลอด 5 วินาทีหลัง action ตอบ (**ล้มบน develop** — server redirect) → reload → `step=payment` ภายใน 5 วินาที ไม่มี `review-payment-reset-notice`;
  (h) (กฎข้อ 29a/e, Stripe test) บัตร: ขั้น review ที่มี session บัตร (ยังไม่ confirm) → ใส่โค้ด fixed → ภายใน 15 วินาทีเห็น `review-payment-reset-notice` (อักษรไทย), URL ยัง `step=review`, ไม่มี `submit-order-button`
      → `review-payment-reselect` → กรอก `4242…` → ได้ order 1 รายการยอดใหม่ (**ล้มบน develop** — ไป `step=payment` ไม่มี notice);
  e2e ขั้น review เดิม (`core-69-review-without-payment` — AC-168 ไม่แก้ค่าที่คาด, `core-19f*`, `sfui-3d-payment`, `pay-14-stale-session`, `pay-15-promptpay-go-to-cart`, `pay-19-*`, `payments-promptpay-fallback-cap`) ผ่าน
- ☑ AC-40 (PAY-28 #652, กฎข้อ 30) integration http ใหม่ `integration-tests/http/pay-28-cart-edit-paid-guard.spec.ts` (mock provider/Stripe แบบ integration ของ PAY-6; ลูกค้าเจ้าของ cart):
  (a) cart มี session Stripe ที่ PI `succeeded` → ทุก route ในกฎข้อ 30a ได้ 409 `code: "PAYMENT_ALREADY_COMPLETED"` และ session เดิมยังอยู่ (**ล้มบน develop** — 200 + session ถูกลบ); PI `processing` และ session ที่มี `authorized_at` → 409 เดียวกัน;
  (b) PI `requires_action`/`canceled` → 200 และ Medusa ลบ session ตามเดิม (ยอดเปลี่ยน); cart ไม่มี session Stripe / session manual → 200 โดยไม่เรียก `authorizePaymentSession`; collection ที่คืนเงินครบแล้ว → 200;
      provider error อื่น → ไม่ใช่ 2xx และ session ยังอยู่; `GET /store/carts/:id` ไม่ผ่าน guard (`POST /store/carts/:id/taxes` ผ่าน guard ตั้งแต่ Medusa 2.23.0 — อยู่ใน (a) ตามกฎข้อ 30a, OPS-47 spec 07 AC-69);
  (c) หลัง 409 ของ (a) รัน `processPaymentWorkflow` ด้วย action `captured` ของ session นั้น → order `payment_status=captured` payment เดียว (ADR-015 เส้นทางเดิม); cart ที่ promotion หมดเวลา (เมื่อ FS-27 merge แล้ว) → ไม่มี order และ refund เต็มจำนวน
      (ถ้า PAY-28 merge ก่อน FS-27 ให้ FS-28 รับ (c) ส่วน `PROMOTION_ENDED` ไปใน AC-35 (d));
  (d) unit: ฟังก์ชันร่วมถูกเรียกจากทั้ง `guardPaidStripeSession` และ `guardPaidStripeSessionOfCart` (static: ไม่มีตรรกะ `authorizePaymentSession` ซ้ำสองไฟล์); unit ของ storefront: `applyPromotions` คืน `PAYMENT_ALREADY_COMPLETED` และ `actionErrorMessage` ได้ข้อความกฎข้อ 30d (ไม่เท่า fallback);
  (e) (กฎข้อ 30f) unit Vitest: `promptPaySession` คืน session `requires_more`; `paymentStepDone` = true และ `checkoutRedirectStep("review", …)` = `null` เมื่อ session เป็น `requires_more` (**ล้มบน develop**);
      integration: QR แสดงอยู่ (PI `requires_action`) + `POST /store/carts/:id` ที่ยอดไม่เปลี่ยน → 200 และ session เดิม `status` = `requires_more`;
  e2e Stripe test จริง (แบบ AC-31) ใหม่ `e2e/pay-28-cart-edit-paid-guard.spec.ts`: จ่ายบัตร `4242…` ขั้น review โดย block request complete ของ storefront (route abort) → ใส่โค้ดใน `discount-code` → เห็นข้อความกฎข้อ 30d (อักษรไทย)
  → ภายใน 30 วินาทีได้ order 1 รายการยอดเดิมจาก webhook, payment captured 1 รายการ, log ไม่มี `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` (**ล้มบน develop** — orphan); integration/e2e ของ PAY-6/PAY-9/PAY-14 เดิมผ่าน

### Test plan (รอบ 51 ชุด B)
| ระดับ | AC |
|---|---|
| unit Vitest (helper + render ของจริง) | AC-39, AC-40 (d) |
| integration http + unit (jest) | AC-40 (a)–(d) |
| e2e (prod build; ส่วน Stripe ใน CI `storefront-e2e` หรือในเครื่องเมื่อมี key ตาม CLAUDE.md) + qa | AC-39, AC-40 |

TDD: e2e (a) และ render notice ล้มบน develop ก่อน · qa: QR พร้อมเพย์ → ใส่โค้ด → QR ใหม่ยอดใหม่ + ข้อความ → สแกนจ่ายได้; ใส่/ลบโค้ดติดกัน; เปลี่ยนเป็นบัตร · evidence `docs/evidence/r51/PAY-27/`

### Tasks (รอบ 51 ชุด B)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| PAY-27 | ☑ 27a #656 + 27b #657 — ยอดเปลี่ยนระหว่างแสดง QR → ตรวจ PI เดิม แล้วสร้าง session + QR พร้อมเพย์ใหม่อัตโนมัติพร้อมข้อความ; กรณีอื่น notice + ลิงก์เลือกวิธีใหม่ (กฎข้อ 29) | `modules/checkout/components/{review/index.tsx, payment-button/index.tsx, payment-button/reset-notice.tsx (ใหม่), payment-wrapper/index.tsx, promptpay-payment/index.tsx}`, `lib/util/{digital-checkout,payment-session}.ts` (+ test, `src/ev-7c-digital-only-checkout.test.ts`, `src/checkout-affiliate-coverage.test.ts`), e2e `pay-27-promptpay-amount-changed.spec.ts` (ใหม่) | ~260 LOC + ~600 LOC test (เกินเพดาน — แยก 2 PR ตามกฎข้อ 29j: **27a** ~120 LOC + ~300 test = `review/index.tsx`, `payment-wrapper/index.tsx`, `payment-button/{index,reset-notice}.tsx`, `digital-checkout.ts`, `ev-7c` test + AC-39 ส่วน 27a + e2e (f)(g)(h); **27b** ~140 LOC + ~300 test = `promptpay-payment/index.tsx`, `payment-session.ts`, `checkout-affiliate-coverage.test.ts` + AC-39 ส่วน 27b + e2e (a)–(e); 27b Depends 27a) | AC-39 | PR เอกสารชุด B, PR spec PAY-27 (กฎข้อ 29i, 30f, spec 01 กฎ 127), **PAY-28 #652 รวมกฎข้อ 30f** (409 ของ AC-39 (c), `requires_more` ของ (d)) | ✓ | `payment-button/index.tsx` ร่วมกับ FS-28 (แขนง manual) — PAY-27 ก่อน FS-28 sync; ไม่แตะ `discount-code` (ไม่ชน 24c/24d — e2e ใช้แค่ `discount-input`/`discount-apply-button`); `promptpay-finish.ts`/`checkout-error.ts` ไม่แตะ; `digital-checkout.ts`/`payment-session.ts` ร่วมกับ PAY-28 (กฎข้อ 30f) — PAY-28 ก่อน; `review/index.tsx`, `payment-wrapper` ไม่มี task อื่นในรอบ 51 |
| PAY-28 | ☑ #652 — (backend, เงิน — ADR-036) guard การแก้ cart เมื่อ PI ของ session Stripe ชำระแล้ว + ข้อความไทยของ 409 ใน `applyPromotions` (กฎข้อ 30) | `src/api/store/carts/paid-session-guard.ts` (ใหม่), `src/api/store/payment-collections/stripe-session-guard.ts` (แยกฟังก์ชันร่วม), `src/api/middlewares.ts`, `integration-tests/http/pay-28-cart-edit-paid-guard.spec.ts` (ใหม่) + unit, storefront `lib/data/cart.ts` (`applyPromotions`), `lib/util/checkout-error.ts` (+ test), `lib/util/{payment-session,digital-checkout}.ts` (`requires_more` — กฎข้อ 30f, + test), e2e `pay-28-cart-edit-paid-guard.spec.ts` (ใหม่) | ~95 LOC + ~320 LOC test | AC-40 | PR เอกสารชุด B, PR spec PAY-27 (กฎข้อ 30f — #652 เพิ่มหลัง PR spec merge) | ✓ (ข้อความในตะกร้า) | `middlewares.ts` (ไม่มี task อื่นในรอบ 51 — conflict ให้เก็บทั้งสองฝั่ง ตาม CLAUDE.md); `checkout-error.ts` ร่วมกับ FS-28 — PAY-28 ก่อน; `digital-checkout.ts`/`payment-session.ts` ร่วมกับ PAY-27 — PAY-28 ก่อน |

ลำดับ: PR spec PAY-27 → PAY-28 (#652 + กฎข้อ 30f) → PAY-27 (27a → 27b) → FS-28 (spec 03; FS-28 ต้องรอ FS-27 ด้วย) · PAY-28 ∥ FS-27 · ใช้กลไก error ของ PROMO-2 (`PAYMENT_ALREADY_COMPLETED` อยู่ใน allow-list แล้ว)

### Open questions (รอบ 51 ชุด B)
- ~~**Q-R51-6**~~ **ตัดสินแล้ว (owner 2026-11-29) = (ค)** สร้าง session + QR พร้อมเพย์ใหม่อัตโนมัติเมื่อยอดเปลี่ยน (กฎข้อ 29) — คำถามเดิม: QR หายเมื่อใส่โค้ดระหว่างรอจ่าย:
  (ก) notice + ลิงก์กลับไปเลือกวิธีชำระ (ยังใช้เป็นทางสำรองในกฎข้อ 29e); (ข) ปิดช่องโค้ดระหว่างมี session พร้อมเพย์ pending; (ค) (ก) + สร้าง session วิธีเดิมใหม่อัตโนมัติ (QR ใหม่ทันที)
- คำตัดสินที่ planner ใช้ (ไม่ใช่คำถาม — แก้ได้ถ้า owner ไม่เห็นด้วย): บัตรไม่ renew อัตโนมัติ (ใช้ notice ข้อ e — ต้อง mount Elements ใหม่และลูกค้ากรอกบัตรใหม่อยู่แล้ว); เพดาน renew อัตโนมัติ 5 ครั้งต่อ mount;
  ด่านสำรองของข้อ (c) ไม่สร้าง QR ใหม่เมื่อ PI เดิมจ่ายแล้ว
- คำตัดสินที่ planner ใช้ (2026-11-29 หลัง builder PAY-27 พบกฎข้อ 29 ขัด spec 01 กฎข้อ 127 — ไม่ใช่คำถาม แก้ได้ถ้า owner ไม่เห็นด้วย): ย้าย redirect review→payment ไปฝั่ง client (กฎข้อ 29i)
  — ผลที่ลูกค้าเห็นเท่าเดิม (เปิด review ที่ไม่มี session ยังไป `step=payment` ภายใน 5 วินาที แต่อาจเห็นขั้น review แวบก่อน replace); reload หลัง session ถูกลบ → `step=payment` ตามกฎ 127 (ถ้อยคำเดิมของข้อ 29e ว่า notice เกิดไม่ได้);
  ทางที่ไม่เลือก: อ่าน header `next-action` ของ Next ใน `checkout-form` (ภายในของ Next ไม่มี API ทางการ และ refresh อื่นยัง redirect), จำวิธีชำระใน cookie/`cart.metadata`, สร้าง session ใหม่ใน `applyPromotions` (กระทบหน้าตะกร้า ขัดข้อ h);
  `requires_more` นับเป็น session ที่ใช้ได้ (กฎข้อ 30f)
- ~~guard ของการแก้ cart~~ **ตัดสินแล้ว (owner 2026-11-29 จาก review #644) = ทำในรอบนี้** → PAY-28 (กฎข้อ 30, ADR-036) — เดิมเสนอเป็น task หลัง v0.4.0;
  ADR ใหม่ (ไม่ใช่ภาคผนวก) เพราะขยายจาก route สร้าง session ไปถึง route แก้ cart 8 คู่ method/path ซึ่งเปลี่ยนพฤติกรรมที่ลูกค้าเห็น (แก้ตะกร้าไม่ได้ระหว่างรอ webhook)

## Follow-up รอบ 56 — บั๊ก UX ลูกค้า กลุ่ม 1 ชำระเงิน/session (2026-12-02 — owner สั่งทำทั้งหมด)
Status: accepted (owner 2026-12-02 สั่งทำ) · ที่มา: ROADMAP "Backlog follow-up หลัง v0.4.0" (ปิดรอบ 54/55, qa PAY-28 U-1 รอบ 51, qa PAY-25 #701) — ตรวจกับโค้ดบน develop `97211f94` ·
ต่อจากกฎข้อ 30, AC-40 · **เลข AC ใช้ช่วงรอบ 56 (AC-230–233)** ไม่ต่อจาก AC-40 (กันชนกับ planner อื่นในรอบเดียวกัน) · ส่วน UI อื่นของรอบ 56 อยู่ใน spec 01 (CORE-105..113) และ spec 04 (GB-34)
Goal (owner's words): "placeOrder ได้ unauthorized (401) หลังอ่าน cart สำเร็จ → ไม่มี notice/ไม่ล้าง JWT"; "PromptPay จ่ายแล้วแต่ session หมดอายุพอดี → หลัง login ควรได้ notice=payment_received";
"หลังจ่ายแล้วแต่ webhook ยังไม่มา แก้จำนวน/วิธีจัดส่ง/ที่อยู่ ได้ข้อความ fallback → ให้ข้อความของกฎ 30d ขึ้นทุก action แก้ตะกร้า";
"หน้าจ่าย order หลังบัตร decline ปุ่มบัตร disabled จนแก้เลขบัตร (ต่างจาก checkout) + validation_error คืนข้อความบัตรก่อน fallback พร้อมเพย์ + ข้อความซ้ำ PROMPTPAY_CONFIRM_FAILED"
Out of scope: หน้า `/account/orders/:id/pay` ที่สร้าง session ได้ 401 (`order-pay/index.tsx` ~`:155` — layout ของ account แสดงหน้า login อยู่แล้ว); 403 ทุกทาง (คงไม่ล้าง JWT ตามกฎข้อ 25d/spec 01 กฎข้อ 164a);
backend (guard PAY-28 ตอบ 409 อยู่แล้ว — ไม่แตะ); refresh token อัตโนมัติ

### สภาพบน develop `97211f94` (ตรวจแล้ว)
- `placeOrder` (`lib/data/cart.ts:645`) → `placeOrderOutcome` (`lib/util/place-order-outcome.ts:32`) 401/403 → `{ kind: "unauthorized" }` ไม่เรียก `expireSession`;
  `usePlaceOrder` (`checkout/components/payment-button/index.tsx:60`) → `unauthorizedLoginPath(cc, paid)` ไม่มี `notice=session_expired` และ cookie `_medusa_jwt` ค้าง → หน้า login ถัดไปไม่บอกเหตุ
- PromptPay: `finish()` (`promptpay-payment/index.tsx:175`) `unauthorized` → `router.push("/<cc>/account")` เฉยๆ (ไม่มี notice ทั้งที่ `finish` ถูกเรียกเฉพาะเมื่อจ่ายแล้ว);
  `getPromptPayState` (`lib/data/cart.ts:428`) `.catch(() => null)` → 401 กลายเป็น `"pending"` → poll ต่อเงียบจน QR หมดเวลา (spec 01 CORE-103 Out of scope เคยเลื่อนเรื่องนี้)
- action แก้ตะกร้า: `applyPromotions` คืน `PAYMENT_ALREADY_COMPLETED` แล้ว (กฎข้อ 30d) แต่ `updateLineItem` (`medusaFetch` + `actionFailure(error)` ไม่ส่ง code), `deleteLineItem`/`setShippingMethod` (`sdk` ทิ้ง code),
  `setAddresses` (`updateCart` → `friendlyErrorMessage`) ได้ fallback "…กรุณาลองใหม่อีกครั้ง"; `actionErrorMessage` map `PAYMENT_ALREADY_COMPLETED` → `CART_EDIT_PAID_MESSAGE` ได้อยู่แล้ว (`checkout-error.ts:49`)
- หน้าจ่าย order: `OrderCardButton` `disabled={!ready…}` (`order-pay/pay-buttons.tsx:46`) และ `ready` = `complete` ล่าสุดของ PaymentElement (`payment-container/index.tsx:106`) — หลัง decline Stripe ส่ง change ที่ `complete: false` จนลูกค้าแก้ช่อง;
  checkout ไม่เป็นเพราะปุ่มยืนยันอยู่ขั้น review ไม่ผูกกับ `complete`
- `stripeErrorMessage` (`lib/util/stripe-error.ts:23`) `validation_error` → `STRIPE_CARD_INVALID` ก่อนดู `fallback` → พร้อมเพย์ (`open-qr.ts:35`) ได้ข้อความ "ข้อมูลบัตรไม่ถูกต้อง…";
  `promptpay-payment/index.tsx:366` เขียนข้อความเดียวกับ `PROMPTPAY_CONFIRM_FAILED` ซ้ำเป็น string

### What Medusa already gives us (รอบ 56)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจ token ลูกค้า / ปฏิเสธการแก้ cart ที่จ่ายแล้ว | `authenticate("customer", …)` ตอบ 401; guard PAY-28 ของเรา (ADR-036) ตอบ 409 `PAYMENT_ALREADY_COMPLETED` บนทุก route แก้ cart | ใช้ตามเดิม — ไม่แตะ backend |
| ล้าง JWT + notice หน้า login | `expireSession`/`withSessionExpiredNotice`/`unauthorizedLoginPath` ของเรา (CORE-102/95, starter `removeAuthToken`) | ใช้ตามเดิม — เรียกจากทางที่ยังไม่เรียก |
| code ของ error Store API | `medusaFetch` ของเรา (ADR-028 — `FetchError` ของ js-sdk ทิ้ง code) | ขยาย — ผู้เรียกเพิ่ม (`deleteLineItem` ต้องใช้ `DELETE`: เพิ่ม option `method` — ภายในการตัดสินใจของ ADR-028 "mutation ที่ตัดสินจาก error") |
| สถานะ PI ฝั่ง browser | `stripe.retrievePaymentIntent(client_secret)` ของ Stripe.js (ไม่ต้องมี session ลูกค้า) | ใช้ตามเดิม (แบบ `expire()` ของ PAY-2) |
| ข้อความไทยของ error Stripe | `stripeErrorMessage` ของเรา (PAY-17/25) | แก้ลำดับ `validation_error` |
| ช่องบัตร | `PaymentElement` ของ `@stripe/react-stripe-js` | ใช้ตามเดิม — ไม่ผูกปุ่มกับ `complete` หลังล้ม |

### Data model / Workflows / API routes
none

### Business rules (รอบ 56)
31. (PAY-29 — ข้อ 1–2 ของรอบ 56; ต่อจาก spec 01 กฎข้อ 164a, กฎข้อ 25d) session ลูกค้าหมดระหว่างยืนยันคำสั่งซื้อ:
    (a) `placeOrder` ได้ **401** จาก `POST /store/carts/:id/complete` → เรียก `expireSession` (server action — ล้าง `_medusa_jwt` + revalidate `customers`) แล้วคืน `{ kind: "unauthorized", expired: true }`;
        403 → `{ kind: "unauthorized" }` ตามเดิม (ไม่ล้าง); ไม่ throw/redirect ใน action (ผู้เรียกฝั่ง client ตัดสินปลายทางจาก `paid`);
        `placeOrder` และ `getPromptPayState` (ข้อ d) ไม่แยก "ไม่มี JWT แล้วได้ 401" (ทุก 401 ล้าง + `expired: true`/`"unauthorized"`) — จุดที่แยกได้ดู spec 01 กฎข้อ 164a (review #715, #732)
    (b) `usePlaceOrder` (`payment-button/index.tsx`): `paid` → `/<cc>/account?notice=payment_received` ตัวเดียว (กฎข้อ 164g — `payment_received` ชนะ); ไม่จ่าย + `expired` →
        `withSessionExpiredNotice(unauthorizedLoginPath(cc, false))` (= `return_to` ขั้น review + `notice=session_expired`); ไม่จ่าย + 403 → path เดิม (ไม่มี notice)
    (c) PromptPay `finish()` ได้ `unauthorized` → `/<cc>/account?notice=payment_received` (`unauthorizedLoginPath(cc, true)`) — `finish` เกิดเฉพาะเมื่อจ่ายแล้ว/รอ order (แทน `/<cc>/account` เฉยๆ)
    (d) `getPromptPayState` ได้ 401 → `expireSession` แล้วคืน `"unauthorized"` (ค่าใหม่ของ `PromptPayPollState`; error อื่นคง `null` → `"pending"` ตามเดิม);
        `PromptPayCheckout` เห็น `"unauthorized"` → หยุด poll แล้วตรวจ PI เดิมด้วย `stripe.retrievePaymentIntent` (แบบ `expire()`): `promptPayExpiryAction` = `keep-polling` (`succeeded`/`processing`)
        → `/<cc>/account?notice=payment_received`; ไม่จ่าย/อ่านไม่ได้ → `withSessionExpiredNotice(unauthorizedLoginPath(cc, false))`; ทำครั้งเดียวต่อ mount (ref กันซ้ำ)
    (e) หลัง login: `payment_received` → `/<cc>/account/orders` (spec 01 กฎข้อ 151c/165d เดิม); `session_expired` + `return_to` ขั้น review → กลับ review (กฎข้อ 165d เดิม)
32. (PAY-30 — ข้อ 3 ของรอบ 56; **ขยายกฎข้อ 30d** ไปทุก action แก้ตะกร้า) 409 `PAYMENT_ALREADY_COMPLETED` (guard PAY-28) ของ action แก้ตะกร้าทุกตัว → ข้อความ `CART_EDIT_PAID_MESSAGE` ของกฎข้อ 30d (ไม่ใช่ fallback):
    (a) action: `updateLineItem` (`/cart` จำนวน), `deleteLineItem` (ปุ่มลบ), `setShippingMethod` (ขั้น delivery), `setAddresses` (ขั้นที่อยู่ — ผลเป็นข้อความ), `applyPromotions` (มีแล้ว);
        ใช้ `medusaFetch` (ได้ `code`) + allow-list `PAYMENT_ALREADY_COMPLETED` ของ `actionFailure` (`setAddresses`: `CART_EDIT_PAID_MESSAGE` ผ่าน `actionErrorMessage` แทน `friendlyErrorMessage` เฉพาะ code นี้; error อื่นคงข้อความเดิม);
        `medusaFetch` รับ option `method` (`"POST"` default, `"DELETE"`) — ไม่เปลี่ยนผู้เรียกเดิม
    (b) ผู้แสดงผลคงเดิม (`product-error-message`, `cart-item-remove-error` ของ `DeleteButton`, `delivery-option-error-message`, `address-error-message`) — ข้อความมาจาก helper กลาง ไม่ hardcode ในหน้า
    (c) 401/403 และ error อื่นคงพฤติกรรมเดิม (`SIGN_IN_AGAIN_MESSAGE` / fallback เดิม); ไม่เพิ่ม request; route ที่ไม่ใช่ของลูกค้าแก้ cart (เช่น `getOrSetCart` region update ของ review #652 nit 4) ไม่อยู่ในข้อนี้
33. (PAY-31 — ข้อ 4 ของรอบ 56) หน้าจ่ายเงินของ order (PAY-3b) และข้อความ Stripe:
    (a) `OrderCardButton`: หลัง `confirmPayment` คืน error แล้ว ปุ่ม `order-pay-card-button` **กดได้ทันที** (ไม่ disabled จนกว่าจะแก้ช่องบัตร — เหมือน checkout) จนกว่าลูกค้าเปลี่ยนวิธีชำระ;
        ก่อนล้มครั้งแรกคงเงื่อนไขเดิม (`ready` = ช่องบัตรครบ); กดซ้ำด้วยข้อมูลเดิม → Stripe ตอบ error อีกครั้ง → ข้อความไทยตามกฎข้อ 28 (ไม่ตัดเงิน); กันกดซ้ำระหว่างส่งตามเดิม (`isLoading`)
    (b) `stripeErrorMessage` รับวิธีชำระ (`"card"` default | `"promptpay"`): `validation_error` → `STRIPE_CARD_INVALID` **เฉพาะบัตร**; พร้อมเพย์ได้ `PROMPTPAY_CONFIRM_FAILED`; แขนงอื่นเดิม (unit เดิมของ `stripe-error.test.ts` ผ่าน — ปรับเฉพาะเคส validation_error ของพร้อมเพย์)
    (c) `promptpay-payment/index.tsx` (~`:366`) ใช้ constant `PROMPTPAY_CONFIRM_FAILED` (import จาก `open-qr.ts`) แทน string ซ้ำ — static: ข้อความนี้ปรากฏเป็น literal ที่เดียวใน `src/`

### Acceptance criteria (รอบ 56)
- ☑ AC-230 (PAY-29 #715, กฎข้อ 31a/b) unit Vitest: `placeOrder` เมื่อ `medusaFetch` throw 401 → `expireSession` ถูกเรียก 1 ครั้ง และคืน `{ kind: "unauthorized", expired: true }`; 403 → ไม่เรียก, ไม่มี `expired` (**ล้มบน develop**);
  render `usePlaceOrder` จริง (mock router): ไม่จ่าย + expired → push path ที่มี `return_to=%2Fth%2Fcheckout%3Fstep%3Dreview` และ `notice=session_expired`; จ่ายแล้ว + expired → `/th/account?notice=payment_received` (ไม่มี `session_expired`); 403 → path เดิม;
  e2e `e2e/pay-29-place-order-session-expired.spec.ts` (prod build, manual payment — ไม่ต้องใช้ Stripe): ลูกค้าถึงขั้น review แล้วเปลี่ยน cookie `_medusa_jwt` เป็น token ที่เซ็นด้วย secret อื่น (helper ของ `core-102-stale-jwt-401.spec.ts`)
  → กด `submit-order-button` → URL หน้า login มี `notice=session_expired` และ `return_to` ขั้น review, `login-session-expired-notice` = `SESSION_EXPIRED_NOTICE` (import), browser ไม่มี `_medusa_jwt`; login ใหม่ → `/th/checkout?step=review` (**ล้มบน develop** — ไม่มี notice, cookie ค้าง)
- ☑ AC-231 (PAY-29 #715, กฎข้อ 31c/d) unit Vitest: `getPromptPayState` 401 → `expireSession` 1 ครั้ง + `"unauthorized"`; 500/network → `"pending"` เดิม; render `PromptPayCheckout` จริง (mock action + `stripe.retrievePaymentIntent`):
  poll ได้ `"unauthorized"` + PI `succeeded` → push `/th/account?notice=payment_received` 1 ครั้ง และหยุด poll; PI `requires_action` → push path ที่มี `notice=session_expired`; `finish()` ได้ `unauthorized` → `notice=payment_received` (**ล้มบน develop**);
  e2e Stripe test mode `e2e/pay-29-promptpay-session-expired.spec.ts` (CI `storefront-e2e`; ในเครื่องเมื่อมี key): แสดง QR (helper ของ `core-19f`) → เปลี่ยน `_medusa_jwt` เป็น token เซ็นผิด → confirm PI ผ่าน Stripe API test
  → ภายใน 30 วินาที URL `/th/account?notice=payment_received`, `login-payment-received-notice` แสดง; login → `/th/account/orders` มี order ยอดของ cart 1 รายการ
- ☑ AC-232 (PAY-30 #716, กฎข้อ 32) unit Vitest: `updateLineItem`, `deleteLineItem`, `setShippingMethod` เมื่อ backend ตอบ 409 `PAYMENT_ALREADY_COMPLETED` → `{ error: "PAYMENT_ALREADY_COMPLETED" }`; `setAddresses` → `CART_EDIT_PAID_MESSAGE`;
  ข้อความที่ UI แสดง (`changeLineQuantity`, `DeleteButton`, ขั้น delivery — render ของจริง) = `CART_EDIT_PAID_MESSAGE` (import) และ ≠ fallback ของแต่ละ action (**ล้มบน develop** — ได้ fallback); 401 → `SIGN_IN_AGAIN_MESSAGE` เดิม; 500 → fallback เดิม;
  unit `medusaFetch` `method: "DELETE"` ส่ง method/header เท่ากับ `sdk.client.fetch` (เทียบแบบ `core-82-medusa-fetch.test.ts`);
  e2e Stripe test `e2e/pay-30-cart-edit-paid-message.spec.ts` (แบบ AC-40 e2e: จ่ายบัตร `4242…` ขั้น review โดย abort request complete ของ storefront) → หน้า `/th/cart` ที่เปิดไว้ในแท็บที่สองก่อนจ่าย เลือกจำนวนใหม่
  → `product-error-message` = `CART_EDIT_PAID_MESSAGE` (อักษรไทย, ≠ `UPDATE_QUANTITY_FAILED`) และภายใน 30 วินาทีได้ order 1 รายการยอดเดิม; e2e ของ AC-40 และ `core-19c-delete-button-error`, `sfui-21e-action-errors` ผ่าน
- ☑ AC-233 (PAY-31 #713, กฎข้อ 33) unit Vitest: `stripeErrorMessage({ type: "validation_error" }, …)` บัตร → `STRIPE_CARD_INVALID`, พร้อมเพย์ → `PROMPTPAY_CONFIRM_FAILED` (**ล้มบน develop**); `openQr` เมื่อ `confirmPromptPayPayment` คืน `validation_error` → `PROMPTPAY_CONFIRM_FAILED`;
  render `OrderCardButton` จริง: `ready` true → กด → confirm คืน `card_error` → ปุ่มไม่ `disabled` แม้ `ready` เปลี่ยนเป็น false ภายหลัง (**ล้มบน develop**); static: literal "ชำระด้วยพร้อมเพย์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" มีที่เดียวใน `apps/storefront/src` (ไม่นับ test);
  e2e Stripe test (ต่อใน `e2e/payments-order-pay.spec.ts` หรือไฟล์ใหม่ `e2e/pay-31-order-pay-decline.spec.ts`): หน้าจ่าย order ของกลุ่ม กรอก `4000 0000 0000 0002` → `order-pay-card-error` อักษรไทย → ภายใน 2 วินาที `order-pay-card-button` enabled โดยไม่แตะช่องบัตร (**ล้มบน develop**)
  → แก้เป็น `4242…` → ชำระสำเร็จ (สถานะ paid ตาม AC เดิมของ PAY-3b)

### Non-functional (รอบ 56)
- PAY-29: ไม่มี request เพิ่มในทางปกติ — `retrievePaymentIntent` เฉพาะเมื่อ poll ได้ 401 (ครั้งเดียว); PAY-30: request เท่าเดิม (เปลี่ยน client จาก `sdk` เป็น `medusaFetch`)
- ความปลอดภัย: notice เป็น allow-list เดิม (ไม่ render ค่าจาก URL); `expireSession` เรียกเฉพาะ 401 (403 ไม่ล้าง — กฎข้อ 25d)

### Test plan (รอบ 56)
| ระดับ | AC |
|---|---|
| unit Vitest (action ด้วย mock fetch, hook/component render ของจริง, helper) | AC-230, AC-231, AC-232, AC-233 |
| e2e prod build (manual — CI ทุกครั้ง) | AC-230 |
| e2e Stripe test mode (CI `storefront-e2e`; ในเครื่องตาม CLAUDE.md "e2e ที่ใช้ Stripe") + qa | AC-231, AC-232, AC-233 |

TDD: unit ที่ระบุ "ล้มบน develop" ก่อน · regression: e2e ทุก spec ที่อ้างหน้า checkout review/cart/order-pay (grep `submit-order-button`, `promptpay-`, `product-select-button`, `product-delete-button`, `delivery-option`, `order-pay-`)

### Tasks (รอบ 56)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| PAY-29 | ☑ #715 — (กลุ่ม 1) session หมดตอนยืนยันคำสั่งซื้อ: `placeOrder` 401 ล้าง JWT + notice; PromptPay จ่ายแล้ว/poll 401 → `payment_received` (กฎข้อ 31) | `lib/data/cart.ts` (`placeOrder`, `getPromptPayState`), `lib/util/{place-order-outcome,payment-session,promptpay-finish}.ts`, `modules/checkout/components/{payment-button/index.tsx, promptpay-payment/index.tsx}`, unit + e2e ใหม่ 2 ไฟล์ | ~70 LOC + ~300 test | AC-230, AC-231 | PR เอกสารรอบ 56 | ✓ | `cart.ts` กับ PAY-30; `promptpay-payment/index.tsx` กับ PAY-31 — ตัวที่ merge ทีหลัง sync |
| PAY-30 | ☑ #716 — (กลุ่ม 1) ข้อความ "จ่ายแล้ว แก้ตะกร้าไม่ได้" ทุก action แก้ตะกร้า (กฎข้อ 32) | `lib/data/{cart,medusa-fetch}.ts`, `lib/util/action-result.ts` (ถ้าต้อง), unit (+ `core-82-medusa-fetch.test.ts`), e2e ใหม่ | ~50 LOC + ~250 test | AC-232 | PR เอกสารรอบ 56 | ✓ | `cart.ts` กับ PAY-29 (คนละ function — sync เก็บทั้งสองฝั่ง) |
| PAY-31 | ☑ #713 — (กลุ่ม 1) หน้าจ่าย order: ปุ่มบัตรกดได้หลัง decline + `validation_error` ของพร้อมเพย์ + constant ซ้ำ (กฎข้อ 33) | `modules/order/components/order-pay/pay-buttons.tsx`, `lib/util/stripe-error.ts`, `modules/checkout/components/promptpay-payment/{open-qr.ts,index.tsx}`, unit + e2e | ~25 LOC + ~150 test | AC-233 | PR เอกสารรอบ 56 | ✓ | `promptpay-payment/index.tsx` (1 บรรทัด) กับ PAY-29 |

ลำดับ: ทั้งสามขนานกันได้ (∥) — ไฟล์ร่วม `cart.ts` (PAY-29 ↔ PAY-30) และ `promptpay-payment/index.tsx` (PAY-29 ↔ PAY-31) ให้ตัวที่ merge ทีหลัง merge `origin/develop` แล้วรัน unit ของทั้งคู่ ·
ลำดับรอบ 56 (owner 2026-12-02): กลุ่มชำระเงิน (PAY-29, PAY-30, PAY-31, CORE-112, CORE-113) นำ ขนานกับ FS-42→43→44 (spec 03) แล้วงานที่เหลือตามมา · ไม่ชน spec 01 รอบ 56 เว้น CORE-112 (`checkout/components/payment/index.tsx` — PAY-29 ไม่แตะไฟล์นี้; ถ้า signature ของ `usePlaceOrder` เปลี่ยน CORE-112 ต้อง sync)

### Open questions (รอบ 56)
none — คำตัดสินของ planner (แก้ได้ถ้า owner ไม่เห็นด้วย): (1) PromptPay poll ได้ 401 แล้ว PI ยังไม่จ่าย → หน้า login + `session_expired` + `return_to` ขั้น review (QR เดิมถูกทิ้ง — หลัง login ขั้น review ใช้ session เดิมของ cart ต่อได้);
(2) หน้าจ่าย order คงการ disable ปุ่มก่อนล้มครั้งแรก (ช่องบัตรยังไม่ครบ) — ปลดเฉพาะหลังล้ม แบบที่ลูกค้าเห็นใน checkout

## Follow-up รอบ 58 — cookie cart ค้างหลัง webhook สร้าง order (2026-12-07 — owner สั่ง)
Status: accepted (ADR-045 accepted — owner 2026-12-07, Q-R58-1 = ก) · ที่มา: qa #716 (`docs/evidence/r56/PAY-30/REPORT.md`) ยังจริงบน v0.7.0 ·
ต่อจากกฎข้อ 33; AC-291–292, AC-296 (AC-293 = spec 01, AC-294–295 = spec 09)
Goal (owner's words): แก้ "webhook สร้าง order แล้วแต่ `placeOrder` ของ browser ถูก abort → cookie `_medusa_cart_id` ค้าง `/cart` แสดงตะกร้าที่ complete แล้ว + ปุ่มไปชำระเงิน"
Out of scope: backend/webhook; route/middleware ใหม่ (ADR-045 ทาง B/C); ข้อความของ action จากแท็บเก่า (กฎข้อ 32)

### สาเหตุ (path ใต้ `apps/storefront/src/`)
- `lib/data/cart.ts:728` ลบ cookie เฉพาะเมื่อ `placeOrder` สำเร็จ; `retrieveCart` (`:59-99`) คืน cart ที่มี `completed_at` เหมือน cart ปกติ
- `app/[countryCode]/(main)/cart/page.tsx:24` และ `modules/layout/components/{cart-button/index.tsx:20, cart-dropdown/index.tsx:101}` ไม่ตรวจ `completed_at`
- `app/[countryCode]/(checkout)/checkout/page.tsx:30` ตรวจ `completed_at` เฉพาะเมื่อ URL มี `cart_id`
- `lib/data/cart.ts:109` `getOrSetCart` อ่านผ่าน data cache ด้วย `fields` ที่ไม่มี `completed_at` → เพิ่มสินค้าลง cart ที่จบแล้ว ซึ่ง Medusa ปฏิเสธ
  (ผลจากการอ่านโค้ด — builder ยืนยันด้วย test ที่ล้มก่อน)

### What Medusa already gives us (รอบ 58)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| รู้ว่า cart จบแล้ว | `completed_at` ใน default fields ของ `GET /store/carts/:id` | ใช้ตามเดิม |
| กันแก้ cart ที่จบแล้ว | `validateCartStep` ของ core-flows | ใช้ตามเดิม |
| สร้าง cart ใหม่แทน | `getOrSetCart` ของ starter + `setCartCookie` (CORE-29) | ใช้ตามเดิม |
| หา order ของ cart | `findOrderIdByCart` (PAY-12) | ใช้ตามเดิม |
| กล่องข้อความ | `Alert` ของ shadcn | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules (รอบ 58)
34. (PAY-32; ADR-045) cart ที่มี `completed_at` ไม่ใช่ตะกร้าของลูกค้าอีกต่อไป:
    (a) `retrieveCart` ขอ `completed_at` เสมอ (ต่อ `,+completed_at` เข้า `fields` — ต้องมี `+` ไม่งั้นแทน default fields) และคืน `null` เมื่อมีค่า
        (รวมโหมด `distinguishUnreadable`: `null` = ไม่มี cart) เว้นผู้เรียกส่ง `includeCompleted: true` (เฉพาะหน้า cart และ checkout)
    (b) `getOrSetCart` อ่านสด (`fresh` + `distinguishUnreadable`) และสร้าง cart ใหม่ + `setCartCookie` **เฉพาะเมื่อได้ `null` ที่ยืนยันแล้ว**
        (ไม่มี cookie / 404 / มี `completed_at`); อ่านล้ม (`undefined` เช่น 5xx/network) → **ไม่ถอยไปอ่านผ่าน cache** ล้มการเพิ่มสินค้า (error เดิมของ `addToCart`)
        โดยไม่แตะ cookie และไม่เรียก `cart.create` (กันสร้าง cart ใหม่ทับ cookie ของ cart จริงที่ยังไม่จบ); 401 คงไปทาง login เดิมของกฎข้อ 164a
        (`redirectIfSessionExpired` — builder ทำให้ `retrieveCart` ส่งสัญญาณ 401 แยกจาก error อื่นถ้าจำเป็น)
    (c) `/cart` เมื่อ cart ของ cookie จบแล้ว: render แบบไม่มี cart (`empty-cart-message`, ไม่มี `checkout-button`, ไม่ขอ flash allocation/checks)
        + `Alert` `cart-completed-notice` ข้อความ `CART_COMPLETED_NOTICE` = "ตะกร้าก่อนหน้าสั่งซื้อเรียบร้อยแล้ว ตรวจสอบได้ที่คำสั่งซื้อของคุณ"
        + ปุ่มลิงก์ `cart-completed-orders-link` (Q-R58-1) — PAY-32 ทำเป็นลิงก์ `<a>` ไป `/<cc>/account/orders`; **PAY-33 เปลี่ยนเป็น `<form action={server action}>` + `SubmitButton variant="link"`** ตามกฎข้อ 34g (ส่งได้แบบไม่มี JS) —
        ต้องผ่าน AC-285 (`e2e/sfui-26n-form-method.unit.spec.ts`): `action={ident}` ต้อง import ตรงจาก `@lib/data/*` ในไฟล์ที่ render `<form>`
    (d) `/checkout` (มีหรือไม่มี `cart_id`) เมื่อ cart ของ cookie จบแล้ว → `findOrderIdByCart` → `/order/<id>/confirmed` หรือ `/account/orders`
        (`cart_id` ใน URL ที่ถูกรูปแบบยังมาก่อน `cart.id` — กฎข้อ 14, 20b คงเดิม)
    (e) layout `(main)` อ่าน cart แบบ `fresh` (ไม่แสดง nudge/banner ของ cart ที่จบแล้วจาก data cache)
    (f) ไม่ลบ/ตั้ง cookie ระหว่าง render; ไม่มี route ใหม่
    (g) (PAY-33; owner 2026-12-07 "ใส่" — ภาคผนวก ADR-045; ปิดจุด "ยอมรับ" ของ `CartButton` — เหลืออ่านซ้ำเฉพาะลูกค้าที่ไม่กดปุ่ม จน cookie เปลี่ยนจากการเพิ่มสินค้า/logout/หมดอายุ) กดปุ่ม `cart-completed-orders-link` = server action ใหม่ใน `lib/data/cart.ts`
        (ลบ cookie ได้เฉพาะใน action — แบบ `placeOrder` ที่เรียก `removeCartId`; ไม่ใช่ route handler `GET` ที่เปลี่ยน state — ADR-045 ทาง B):
        - ฟอร์มส่ง hidden `cart_id` (id ของ cart ที่จบแล้วที่หน้า `/cart` แสดง, ต้องผ่าน `CART_ID_RE`) และ `country_code` (ผ่าน `safeCountryCode`); ไม่มี JS ก็ส่งได้ (`<form action>` ของ server action)
        - **ลบ cookie เฉพาะเมื่อครบทุกข้อ**: (1) มี JWT, (2) `getCartId()` = `cart_id` ที่ส่งมา (cookie ยังชี้ใบเดิม — อีกแท็บสร้างใบใหม่แล้ว = ไม่ลบ),
          (3) อ่าน cart นั้นสด (`fresh`, `includeCompleted`) ได้ cart ที่ `id` ตรงและ `completed_at` มีค่า — อ่านล้ม/ไม่ใช่ complete = **ไม่ลบ**,
          (4) `findOrderIdByCart(cart_id)` **พบ order** (กันช่วงที่ `completeCartWorkflow` ตั้ง `completed_at` ก่อน authorize แล้วถอนกลับ — ยังไม่มี order = ยังไม่ลบ)
          แล้ว `revalidateTag` ของ carts; ไม่ผ่านข้อใดก็ไม่ลบ แต่ยังพาไปปลายทางเสมอ
        - ปลายทาง: `findOrderIdByCart(cart_id)` (`lib/data/orders.ts:67-81` — `GET /store/orders?fields=id,cart.id` ด้วย JWT ของลูกค้า, `cart.id` เป็น field ที่ store orders อนุญาต:
          `@medusajs/medusa/dist/api/store/orders/query-config.js:78`; ดู 10 ใบล่าสุด) → พบ = `/<cc>/order/<id>/confirmed`; ไม่พบ/ล้ม/ไม่มี JWT = `/<cc>/account/orders` (หน้านั้นบังคับ login อยู่แล้ว)
        - ไม่ใช่ store route ใหม่ของ Medusa และไม่เพิ่ม backend: action เรียกเฉพาะ route เดิมด้วย JWT ของลูกค้า (กฎ 5 ของ CLAUDE.md) — ไม่มี JWT = ไม่เรียก ไม่ลบ ไม่เปลี่ยนสถานะใด
        - กันกดซ้ำ: action idempotent (ลบ cookie ซ้ำ/redirect ซ้ำไม่มีผลข้างเคียง) + `SubmitButton` disabled ระหว่างส่ง
35. (PAY-34; owner 2026-12-07 — qa #767 D-1, review #767 nit 1; ภาคผนวก ข ของ ADR-045) ทาง no-JS `app/[countryCode]/(main)/cart/add/route.ts` ใช้กฎข้อ 34b เดียวกับ `getOrSetCart`:
    (a) route เรียก **`getOrSetCart` ตรงๆ** (ห้ามแก้ `getOrSetCart` ใน task นี้) แทนตรรกะ `addLineItem`/retry ของตัวเอง — `getOrSetCart` อัปเดต region และ sync cookie `aff` เอง,
        สร้าง cart ใหม่ + เขียน cookie เฉพาะเมื่อยืนยันแล้วว่า cart เดิมใช้ไม่ได้ (ไม่มี cookie / 404 / `completed_at` มีค่า) ตามกฎข้อ 34b
    (b) `getOrSetCart` throw `CART_UNAVAILABLE` (อ่าน cart เดิมล้ม 5xx/network) → **ไม่ลองสร้าง cart ใหม่** ไม่เรียก `cart.create` ไม่แตะ cookie ตอบ error ไทย status 5xx
        "เพิ่มสินค้าลงตะกร้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" ด้วยทางแสดง error เดิมของ route (`NextResponse` — ไม่เพิ่มหน้าใหม่; แสดงได้โดยไม่มี JS);
        `createLineItem` ล้มหลังได้ cart: 5xx/network → error 5xx ข้อความเดียวกัน; 4xx ที่ไม่ใช่ 401 (เช่นสต็อกหมด/variant ไม่มี) → **คง 400 + `friendlyErrorMessage(error, ADD_FAILED)` เดิม**
        — ทั้งสองกรณี **ไม่ retry ด้วย cart ใหม่**
    (c) 401 (จาก `getOrSetCart` หรือ `createLineItem`) → `sessionExpired()` เดิม (กฎข้อ 164a); ไม่วนลองซ้ำ
    (d) **cookie ถูกทับได้เฉพาะเมื่อยืนยันแล้วว่า cart เดิมใช้ไม่ได้** (ไม่มี cookie/404/`completed_at`) ตรงกับ `getOrSetCart`/`addToCart`; cart เดิมที่ยังใช้ได้ **ห้ามถูกทับไม่ว่าเพิ่มล้มด้วยเหตุใด**
        (หมายเหตุ: cart ใหม่ที่ `getOrSetCart` สร้างจะถูกตั้งเป็น cookie ทันทีก่อน `createLineItem` — พฤติกรรมของ `addToCart` เดิม ยอมรับ; ถ้าเพิ่มสินค้าลง cart ใหม่ล้ม cookie ชี้ cart ใหม่ว่าง ซึ่งไม่เสียของเดิม)

### Acceptance criteria (รอบ 58)
- ☑ AC-291 (PAY-32 #767, กฎข้อ 34a/b/d) unit Vitest (mock `sdk`/cookies): `retrieveCart` เมื่อ backend คืน `completed_at` → `null`, `includeCompleted` → ได้ cart,
  `fields` ที่ส่งมี `+completed_at` ทั้งแบบ default และ `"id,region_id,metadata"` (**ล้มบน develop**); `addToCart` เมื่อ cookie ชี้ cart ที่จบแล้ว → `cart.create` 1 ครั้ง,
  `createLineItem` ที่ id ใหม่, cookie = id ใหม่ (**ล้มบน develop**); อ่านสดล้ม 500 **ทุกครั้ง** (ไม่ว่า cache มี cart หรือไม่) → `addToCart` ล้ม, ไม่มี `cart.create`, cookie ไม่เปลี่ยน (**ล้มบน develop**); อ่านสดได้ 401 → ไปหน้า login เดิม (AC-207);
  render layout `(main)` (mock `retrieveCart`): เรียกด้วย `{ fresh: true }` (กฎข้อ 34e — **ล้มบน develop**) และ cart ที่ `completed_at` ไม่ทำให้ `FreeShippingPriceNudge`/`CartMismatchBanner` render;
  render หน้า checkout (cart จบแล้ว, ไม่มี `cart_id`) → redirect `/th/order/<id>/confirmed` (**ล้มบน develop**), หา order ไม่พบ → `/th/account/orders`
- ☑ AC-292 (PAY-32 #767, กฎข้อ 34c–f) e2e `e2e/pay-32-completed-cart-cookie.spec.ts` (prod build, manual payment — ไม่ต้องใช้ Stripe):
  ลูกค้าถึงขั้น review แล้ว test ยิง `POST /store/carts/:id/complete` ด้วย token ของลูกค้าเอง (จำลอง webhook — browser ไม่ได้เรียก `placeOrder`):
  (ก) `/th/cart` มี `cart-completed-notice` (อักษรไทย, = `CART_COMPLETED_NOTICE`) + `cart-completed-orders-link` (PAY-32: `<a>` ที่ `href` = `/th/account/orders` — review #763; ตั้งแต่ PAY-33 #769 เป็น `SubmitButton variant="link"` `type="submit"` ใน `<form action>` — e2e assert `type="submit"`) + `empty-cart-message`, ไม่มี `checkout-button`/`product-row` (**ล้มบน develop**);
  `nav-cart-link` ไม่แสดงจำนวนของ cart เดิม; (ข) เปิด `/th/checkout?step=review` → URL `/th/order/<id>/confirmed`;
  (ค) เพิ่มสินค้าจาก PDP → สำเร็จ, cookie `_medusa_cart_id` เป็นค่าใหม่, `/th/cart` มี 1 แถวและไม่มี notice (**ล้มบน develop**); order ของลูกค้ายังมี 1 รายการ
- ☑ AC-296 (PAY-33 #769, กฎข้อ 34g) unit Vitest `src/pay-33-completed-cart-orders-link.test.tsx` (mock `sdk`/cookies/`redirect`) action ของปุ่ม `cart-completed-orders-link`:
  (ก) cookie = `cart_id` + อ่านสดได้ `completed_at` → `removeCartId` 1 ครั้ง + `revalidateTag` + redirect `/th/order/<id>/confirmed` (หา order พบ) (**ล้มบน develop** — ไม่มี action);
  (ข) อ่าน cart สดล้ม (500/network) → **ไม่เรียก `removeCartId`**; ถ้า `findOrderIdByCart` พบ order → redirect `/th/order/<id>/confirmed`, หา order ล้มด้วย → `/th/account/orders`
      (#769 — action เรียก `findOrderIdByCart` ก่อนอ่าน cart: `viewCompletedCartOrders` ใน `lib/data/cart.ts`); (ค) อ่านได้แต่ไม่มี `completed_at` → ไม่ลบ;
  (ง) cookie ≠ `cart_id` ที่ส่งมา (cookie ชี้ใบอื่น) → ไม่ลบ ไม่อ่าน cart; (จ) ไม่มี JWT → ไม่ลบ ไม่เรียก backend, redirect `/th/account/orders`;
  (ฉ) `cart_id` ผิดรูปแบบ → ไม่ลบ; `country_code` ผิดรูปแบบ → path ไม่มี prefix ประเทศ (middleware เลือก);
  (ช) cart `completed_at` มีค่าแต่ `findOrderIdByCart` ไม่พบ order (หรือล้ม) → **ไม่ลบ** `removeCartId` ไม่ถูกเรียก, redirect `/th/account/orders`;
  static: `cart-completed-orders-link` เป็น `SubmitButton` ใน `<form action=` ไม่ใช่ `<a>` และ `action` import ตรงจาก `@lib/data/*` (AC-285 `sfui-26n-form-method.unit.spec.ts` ผ่าน);
  e2e ต่อใน `e2e/pay-32-completed-cart-cookie.spec.ts` (หลังขั้น (ก) ของ AC-292, ไม่ใช้ Stripe): คลิก `cart-completed-orders-link` → URL `/th/order/<id>/confirmed` ของ order ที่ถูกสร้าง,
  cookie `_medusa_cart_id` หายจาก browser, `nav-cart-link` ไม่แสดงจำนวน และเปิด `/th/cart` ใหม่ → `empty-cart-message` โดยไม่มี `cart-completed-notice` (**ล้มบน develop**);
  เคสแท็บสอง: ก่อนคลิก ตั้ง cookie เป็น id ของ cart ใหม่ที่สร้างผ่าน API ด้วย token ลูกค้า โดย `context.addCookies` (จำลองอีกแท็บ) → หลังคลิก cookie ยังเป็น id ใหม่ (ไม่ถูกลบ) และไปหน้า order เดิม;
  เคสไม่มี JS (`javaScriptEnabled: false`): คลิกแล้วผลเหมือนข้างบน
- ☑ AC-297 (PAY-34 #770, กฎข้อ 35) unit Vitest `POST` ของ `cart/add/route.ts` (mock `sdk`, cookies, `activateCart`, `getRegion`; pattern เดียวกับ `src/cart-add-route.test.ts`):
  (ก) มี cookie cart เดิมที่ใช้ได้ + `createLineItem` ตอบ 500 → ไม่เรียก `cart.create`, cookie ไม่ถูกเขียนทับ, response เป็นข้อความไทย status ≥ 500 ไม่ใช่ redirect (**ล้มบน develop** — สร้าง cart ใหม่ + cookie ทับ);
  (ข) เหมือน (ก) ด้วย network error → ผลเดียวกัน (**ล้มบน develop**); (ค) อ่าน cart เดิมได้ `completed_at` → `cart.create` 1 ครั้ง, `createLineItem` ที่ id ใหม่, cookie = id ใหม่, redirect `/th/cart` (คงพฤติกรรมเดิม);
  (ง) อ่าน cart เดิมได้ 404 → เหมือน (ค); (จ) อ่าน cart เดิมล้ม 5xx (`CART_UNAVAILABLE`) → ไม่ `cart.create`, cookie ไม่เปลี่ยน, error ไทย 5xx (**ล้มบน develop**); (ฉ) 401 → redirect login + `session_expired` เหมือน AC-207 (ไม่ `cart.create`);
  (ช) `createLineItem` ล้ม 4xx ที่ไม่ใช่ 401 (เช่นสต็อกหมด) กับ cart เดิมที่ใช้ได้ → 400 + `friendlyErrorMessage` เดิม ไม่ `cart.create` cookie เดิมคงอยู่; cart ใหม่ที่เพิ่งสร้าง `createLineItem` ล้ม → error 1 ครั้ง ไม่วนลองซ้ำ
  (cookie ของ cart ใหม่ตั้งแล้วตามกฎข้อ 35d — ไม่ assert ว่าไม่ set); e2e ที่อ้าง `cart/add` ของ no-JS (grep `cart/add`, `javaScriptEnabled: false` ใน `e2e/`) ผ่าน

### Non-functional (รอบ 58)
- request เพิ่ม: เพิ่มลงตะกร้าอ่าน cart สด 1 ครั้ง (แทน data cache); layout ใช้ request เดียวกับ nav ได้เมื่อ fetch memoization รวมให้ — ยอมรับ
- idempotency: ไม่สร้าง order/payment ใหม่ในทางใด

### Test plan (รอบ 58)
| ระดับ | AC |
|---|---|
| unit Vitest | AC-291, AC-296, AC-297 |
| e2e prod build + qa | AC-292, AC-296 |

TDD: ข้อที่เขียน "ล้มบน develop" ก่อน · regression (แตะ checkout page/การอ่าน cart): ทุก `e2e/pay-*.spec.ts`, `e2e/payments*.spec.ts` (Stripe — ในเครื่องเมื่อมี key),
`core-29-restore-cart`, `core-52-checkout-guards`, `core-97-nav-cart`, `core-72-cart-count-no-flash`, `core-91-cart-dropdown-known`, `core-77-cart-label-error`,
`core-102-stale-jwt-401`, `core-104-add-to-cart-return` + grep `empty-cart-message`, `checkout-button`, `/cart` ใน `e2e/`; unit `src/cart-add-route.test.ts`,
`src/cart-affiliate-sync.test.ts`

### Tasks (รอบ 58)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| PAY-32 | ☑ #767 — (เงิน) cart ที่ complete แล้ว = ไม่มีตะกร้า + notice ใน `/cart` + checkout ไปหน้า order (กฎข้อ 34a–f) | `lib/data/cart.ts`, `app/[countryCode]/(main)/{layout.tsx,cart/page.tsx}`, `app/[countryCode]/(checkout)/checkout/page.tsx`, `modules/cart/templates/index.tsx`, component notice ใหม่ใน `modules/cart/components/` (ลิงก์ `<a>` ไป `/account/orders` ชั่วคราวจนกว่า PAY-33 เปลี่ยนเป็นฟอร์ม), unit + e2e ใหม่ | ~50 LOC + ~220 test | AC-291, AC-292 | PR เอกสารรอบ 58 (ADR-045 accepted — owner 2026-12-07) | ✓ | ∥ ทุกตัวของรอบ 58 ยกเว้น PAY-33 (`cart.ts`, notice, e2e) และ PAY-34 (ใช้ `getOrSetCart` ของ PAY-32) |
| PAY-33 | ☑ #769 — (เงิน) ปุ่ม "ดูคำสั่งซื้อ" ใน notice ของ `/cart` ลบ cookie cart ที่ complete แล้ว เมื่อยืนยันสด + พบ order (กฎข้อ 34g; owner 2026-12-07 "ใส่") | `lib/data/cart.ts` (server action ใหม่), component notice ของ PAY-32 (`<a>` → `<form action>` + `SubmitButton variant="link"`), unit + ต่อ `e2e/pay-32-completed-cart-cookie.spec.ts` | ~40 LOC + ~160 test | AC-296 | **PAY-32** (ใช้ `cart.ts`, notice, e2e ไฟล์เดียวกัน — ไม่ขนาน) | ✓ (evidence `docs/evidence/r58/PAY-33/`) | `cart.ts`, notice, e2e ของ PAY-32 |
| PAY-34 | ☑ #770 — (เงิน) route no-JS `cart/add` ไม่สร้าง cart ใหม่ทับ cookie เมื่อ cart เดิมแค่ล้มชั่วคราว (กฎข้อ 35; owner 2026-12-07; ADR-045 ภาคผนวก ข) | `app/[countryCode]/(main)/cart/add/route.ts`, unit (`src/cart-add-route.test.ts` + เคสใหม่) — ไม่แตะ `lib/data/cart.ts` (ใช้ `getOrSetCart` ตรง — กฎข้อ 35a) | ~40 LOC + ~140 test | AC-297 | **PAY-32** ☑ #767 (ใช้ `getOrSetCart` ตรง) | ✓ (qa ทดสอบ no-JS ด้วยมือ; evidence `docs/evidence/r58/PAY-34/`) | ไม่มี — ∥ PAY-33 |

`modules/checkout/templates/checkout-form/index.tsx:56` ไม่ต้องแก้ (`checkoutRedirectWithLatest` ใช้ cart เดิมเมื่ออ่านล่าสุดได้ `null`) ·
evidence `docs/evidence/r58/{PAY-32,PAY-33,PAY-34}/` (ไฟล์ผล test `docs/evidence/r58/<TASK>-tests.txt`)

### Open questions (รอบ 58)
- ~~Q-R58-1~~ **ตัดสินแล้ว (owner 2026-12-07) = ก**: `/cart` หลังตะกร้าถูกสั่งซื้อไปแล้ว = ตะกร้าว่าง + ข้อความ + ลิงก์คำสั่งซื้อ (กฎข้อ 34c) — ADR-045 accepted
- ~~Q-R58-2 (กฎข้อ 34g)~~ ตัดสินแล้ว (owner 2026-12-07) = ใส่

## Follow-up รอบ 59 — ข้อความเมื่อเพิ่มลงตะกร้าล้ม (2026-12-08 — owner อนุมัติ)
Status: PAY-36 accepted · PAY-37 accepted (owner 2026-12-08 สั่งเข้ารอบ 59) · ที่มา: backlog "ปิดรอบ 58" (qa #770 O-1, PAY-34) — ยังจริงบน `7a03a758`;
PAY-37 จาก qa #786 O-1 (ทำซ้ำบน develop 6/6) + qa #770 O-2 · PAY-38 owner อนุมัติทาง ก + Q-R59-4 = ก (ADR-047 accepted) + Q-R59-5 = ข (ตรวจ cap/สิทธิ์ flash ด้วย) 2026-12-08 ·
PAY-38c owner อนุมัติ 2026-12-08 (ตรวจซ้ำระหว่างแสดง QR — ADR-047 ภาคผนวก) ·
ต่อจากกฎข้อ 35; AC-306–307 + AC-313–320 (AC-300–302 = spec 09, AC-303–305 = spec 01, AC-308–310 = spec 02, AC-311–312 = spec 07)
Goal (owner's words): (PAY-36) เพิ่มลงตะกร้าล้มเพราะระบบ ต้องไม่บอก "สินค้าหมด"/"ไม่พบสินค้า" ·
(PAY-37) session หมดตอนเพิ่มลงตะกร้า → login ใหม่แล้วตะกร้าใน browser ต้องเป็นตะกร้าที่มีสินค้านั้น (ไม่ใช่ 0) ·
(PAY-38) ตรวจสต็อกทุก line ของ cart (+ cap/สิทธิ์ต่อคนของ flash — Q-R59-5) ทันทีก่อนตัดเงิน (ก่อน `confirmPayment` ของบัตร, ก่อนสร้าง/แสดง QR พร้อมเพย์) ไม่พอ → แจ้งลูกค้าภาษาไทยและไม่ตัดเงิน;
ตรวจไม่ได้ (backend ล่ม) = ไม่ตัดเงิน ให้ลองใหม่ (owner ยืนยัน 2026-12-08);
ไม่เปลี่ยนบัตรเป็น manual capture (ไม่เลือกทาง ข); ยอมรับ race ช่วงสั้น — คืนเงินอัตโนมัติเดิม (กฎข้อ 7) เป็นตาข่าย ·
(PAY-38c, owner 2026-12-08) QR พร้อมเพย์อยู่ได้ 10 นาที — ของหมดระหว่างนั้นแล้วลูกค้าสแกนจ่าย = คืนเงินพร้อมเพย์ที่ลูกค้าต้องส่งเลขบัญชีเอง →
ตรวจซ้ำระหว่างแสดง QR ไม่พอ → ยกเลิก PaymentIntent ทันที ซ่อน QR และแจ้งลูกค้าภาษาไทยตามเหตุ
Out of scope: **PAY-35 ✕ — owner 2026-12-08 Q-R59-1 = ไม่แก้**: ยังไม่มี cart แล้วเพิ่มสินค้าพร้อมกัน (2 แท็บ/ยิงซ้ำ/no-JS) ได้ cart 2 ใบ ใบหนึ่งกำพร้า —
Medusa 2.23.1 ไม่มี get-or-create cart ของลูกค้า (`POST /store/carts` สร้างใหม่ทุกครั้ง) ทางที่ปิดได้จริงต้องเพิ่ม route + workflow ใช้ Locking module ฝั่ง backend
ซึ่ง owner ไม่เอา (เกิดยาก — ต้องยิงพร้อมกันระดับ ms); ADR-046 (proposed) ถูกลบ — เหตุผลบันทึกใน ROADMAP "คำถามที่รอ owner" (ย้ายไป `docs/roadmap/history.md` ตอนปิดรอบ 59) และ ADR-019 คงบันทึก "ค่าหลังสุดชนะ" เดิม ·
จำนวนซ้ำจากการส่งฟอร์มซ้ำ (CORE-14e ⏸) · `activateCart` ทับ cookie ข้ามแท็บ · nav ไม่อัปเดตข้ามแท็บ · no-JS `/order/<id>/confirmed` ค้าง skeleton ·
test D-1 `>=400` (หน้า `session_expired` กับ `_medusa_cart_id` — qa #770 O-2 → PAY-37)

### สาเหตุ (path ใต้ `apps/storefront/src/`)
- PAY-36 (JS): `addToCart` (`lib/data/cart.ts:199-258`) throw ทุกความล้มเหลว (`CART_UNAVAILABLE`, `medusaError`) — Next production ซ่อนข้อความ/สถานะของ error ที่ throw ข้าม server action
  (spec 01 กฎข้อ 72) → `product-actions/index.tsx:206` `friendlyErrorMessage(error, ADD_TO_CART_FAILED)` ได้ข้อความ "…อาจเกินสินค้าคงเหลือหรือสินค้าหมดแล้ว" เสมอ
- PAY-36 (no-JS): `app/[countryCode]/(main)/cart/add/route.ts:74-78` `resolveVariantId` ล้มด้วยเหตุใดก็ตอบ 404 "ไม่พบสินค้า" (backend ล่ม = 5xx/network ก็ได้ 404)
- PAY-37 (ไล่จากโค้ด develop `a0814cf7` + Next 16.3.8 — ลำดับการลบ cookie ยังไม่ได้ trace `Set-Cookie` จริง ดูกฎข้อ 37e):
  1. `expireSession` (`lib/data/session.ts:21-27`) ล้างแค่ `_medusa_jwt` — ตั้งใจให้ "middleware ล้าง cookie cart ใน GET ถัดไป แล้ว CORE-29 กู้หลัง login" (comment `:18`, spec 01 กฎข้อ 164a ท้ายข้อ)
  2. แต่ `redirect()` ใน server action ไม่ได้ทำให้ browser ส่ง GET ผ่าน middleware: Next render หน้า login ด้วย internal fetch แล้วส่ง flight กลับใน response ของ action เอง
     (`next/dist/server/app-render/action-handler.js:260-345` `createRedirectRenderResult`) และไม่ส่ง `set-cookie` ของ internal response ต่อ (`actionsForbiddenHeaders` มี `set-cookie` —
     `next/dist/server/lib/server-ipc/utils.js:42-46`) → browser อยู่หน้า login โดย**ยังมี** `_medusa_cart_id` และไม่มี JWT (ในเคส qa E6 cookie นี้เพิ่งถูกตั้งใน action เดียวกัน —
     `getOrSetCart` สร้าง cart + `setCartCookie` (`lib/data/cart.ts:145-155`) ก่อน `createLineItem` ได้ 401)
  3. หลังจากนั้น GET ใดๆ ที่ผ่าน middleware (prefetch ของลิงก์/RSC) → `clearStaleCartCookie` (`lib/util/stale-cart-cookie.ts:10-18`) ลบ cookie — เวลาที่ลบไม่ผูกกับ action login
  4. action login (`lib/data/customer.ts:503-520`): ถ้า request ยังมี cookie → `transferCart` คืน `true` → **ไม่** `restoreActiveCart` และไม่ตั้ง cookie ใหม่ใน response;
     `addPendingToCart` เพิ่มจำนวนลง cart นั้น (DB ถูก) → response ลบ cookie ของ GET ที่ส่งไปก่อน login (มี cart ไม่มี JWT) มาถึงระหว่าง/หลัง action → browser ไม่มี `_medusa_cart_id`
     (qa E6 — Playwright กรอก/กดเร็ว 6/6); ถ้า cookie ถูกลบ**ก่อน**ส่ง login → `restoreActiveCart` ตั้ง cookie จาก `active_cart_id` ได้ (เช่น AC-207 (ข) ที่ไม่มี cart มาก่อน — ผ่าน)
  5. qa #770 O-2 ("หน้า `session_expired` ตั้ง `_medusa_cart_id` ใหม่") = `Set-Cookie` ที่ลบ cookie ของขั้น 3 บนหน้า login (ทาง no-JS `cart/add` → 303 → GET หน้า login)
- PAY-38: บัตร `capture: true` (`apps/backend/medusa-config.ts:85`) → ตัดเงินที่ `stripe.confirmPayment` (`modules/checkout/components/payment-button/index.tsx:251-278`);
  พร้อมเพย์ตัดเงินเมื่อลูกค้าสแกน QR ที่ `showQr` → `openQr` เปิด (`modules/checkout/components/promptpay-payment/index.tsx:228-250`, `open-qr.ts:29`) — ทั้งสองจุดไม่ตรวจสต็อก;
  สต็อกถูกตรวจ/จองครั้งแรกใน `completeCartWorkflow` (`reserveInventoryStep` — core-flows `complete-cart.js:470-536`) หลังเงินถูกตัดแล้ว → ล้มก็คืนเงิน (`compensatePaymentIfNeededStep` `:339`)

### What Medusa already gives us (รอบ 59)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| แยก error ของการเพิ่มสินค้า | `FetchError.status` ของ js-sdk | ใช้ตามเดิม — action คืน `ActionResult` (spec 01 กฎข้อ 72) |
| (PAY-38) ตรวจสต็อกของ line ใน cart | `confirmVariantInventoryWorkflow` (export ของ `@medusajs/medusa/core-flows` — `confirmInventory` ต่อ location ของ sales channel, `manage_inventory`, `allow_backorder`, kit) | extend — route อ่านอย่างเดียวใหม่เรียก workflow นี้ (Store API ไม่มี route ตรวจทั้ง cart; ADR-047) |
| (PAY-38) auth + เป็นเจ้าของ cart | `authenticate("customer")` ของ `/store/carts*` (CORE-6) + `cartFromPath` (ADR-013) ครอบ path ลูกของ `/store/carts/:id` (`api/store/ownership/middlewares.ts:79-80`) | use as-is — ไม่เพิ่ม middleware |
| (PAY-38) cap/สิทธิ์ต่อคนของ flash, promotion หมดอายุ | Medusa ไม่มี (module `flash_sale` ของเรา FS-3; `listActivePromotions` ของ Promotion module ผ่าน `assertPromotionsActive`) | extend ของเรา — dry-run ของ `reserveForCart_` (rollback) + เรียก `assertPromotionsActive` ตรง (กฎข้อ 38a2) |
| (PAY-38) คืนเงินเมื่อ complete ล้ม | `compensatePaymentIfNeededStep` | use as-is (ตาข่ายของ race) |
| (PAY-38c) ยกเลิก PaymentIntent ของ QR ที่แสดงอยู่ | `POST /store/payment-collections/:id/payment-sessions` → `createPaymentSessionsWorkflow` ลบ session เดิมก่อนสร้างใหม่ (`deletePaymentSessionsWorkflow` — core-flows 2.23.1 `payment-collection/workflows/create-payment-session.js:129-140`) → `deletePaymentSession` (`@medusajs/payment` `services/payment-module.js:217-219`) → provider `deletePayment` → `stripe.paymentIntents.cancel` (`@medusajs/payment-stripe` `dist/core/stripe-base.js:190-207,225-231`; PI `succeeded` ไม่ throw แต่ session ถูกลบ) + guard ของเรา `guardPaidStripeSession` (PAY-6 — `api/store/payment-collections/stripe-session-guard.ts`, ลงทะเบียน `api/middlewares.ts:72-73`) ตรวจ PI ใต้ lock ก่อนลบ: จ่ายแล้ว/`processing` → 409 `PAYMENT_ALREADY_COMPLETED` | use as-is — ทางเดียวกับ `expire()` ของ PAY-2 (`renewPromptPayQr` → `renewPromptPaySession`); ไม่เพิ่ม route ไม่เรียก Stripe ตรง (กฎข้อ 4); Store API ไม่มี route ลบ session (`payment-sessions/[session_id]/route.js` มีแค่ POST client data) |
| (PAY-37) ย้าย cart ให้ customer หลัง login | `POST /store/carts/:id/customer` (`transferCart`) + `customer.metadata` (hint `active_cart_id` ของ ADR-019) | ใช้ตามเดิม — แก้แค่จังหวะล้าง cookie ฝั่ง storefront (ไม่มีของ Medusa สำหรับ cookie ของ Next) |

### Data model / Workflows / API routes
- Data model / workflow ใหม่: none (PAY-38 ใช้ `confirmVariantInventoryWorkflow` ของ Medusa ตรง; flash ใช้ method ใหม่ `previewReserveForCart` ของ `FlashSaleModuleService` ที่ rollback เสมอ — ไม่มี migration)
- API (PAY-38a1/a2): `GET /store/carts/:id/inventory-availability` — auth `customer` + ownership จาก middleware เดิม;
  response 200 `{ available: true } | { available: false, code: "PROMOTION_ENDED" | "FLASH_SOLD_OUT" | "FLASH_LIMIT_EXCEEDED" | "INSUFFICIENT_INVENTORY" }` (กฎข้อ 38a, 38a2)
- PAY-38c: route/workflow ใหม่ none — ยกเลิก PI ด้วย `POST /store/payment-collections/:id/payment-sessions` ของ Medusa (auth `customer` CORE-6 + ownership `api/store/ownership/middlewares.ts:82-85` + guard เดิม) ผ่าน `renewPromptPayQr`

### Business rules (รอบ 59)
36. (PAY-36) ข้อความเมื่อเพิ่มลงตะกร้าล้มบอกเหตุตรงกับที่เกิด:
    (a) `addToCart` (server action) **คืนผล** `ActionResult<typeof ADD_TO_CART_REJECTED>` แทน throw (spec 01 กฎข้อ 72; `redirect` ของ login ยัง throw ได้):
        `createLineItem` ได้ 4xx ที่ไม่ใช่ 401/403 → `{ error: ADD_TO_CART_REJECTED }`; 5xx/network ของ `createLineItem`, `getOrSetCart` ล้ม (`CART_UNAVAILABLE`/สร้าง cart ล้ม) → `{ error: "failed" }`;
        403 → `"unauthorized"`; 401 → `redirectIfSessionExpired` เดิม (throw redirect)
    (b) ค่าคงที่อยู่ไฟล์ใหม่ `src/lib/util/add-to-cart-error.ts` (ไม่ใช่ `"use server"` — `cart.ts` export ได้เฉพาะ async function):
        `ADD_TO_CART_REJECTED = "ADD_TO_CART_REJECTED"` (code ของ `ActionResult`), `ADD_TO_CART_RETRY = "เพิ่มสินค้าลงตะกร้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"`;
        `ADD_TO_CART_FAILED` ย้ายจาก `product-actions/index.tsx:50-51` มาไฟล์เดียวกัน (ข้อความเดิม) · `ADD_RETRY` ของ `cart/add/route.ts:52` ใช้ `ADD_TO_CART_RETRY` แทน (ผู้ใช้ 2 ที่)
    (c) `product-actions/index.tsx` `handleAddToCart` (+ `mobile-add-to-cart-error` ผ่าน prop `error` เดิม — `:364`) ตามลำดับ:
        (1) `addToCart` reject ด้วย redirect error (`isRedirectError` — `:203`) → **ทางเดิมของกฎข้อ 172 spec 01 (CORE-111)**: ไม่ `forgetPdpQuantity`, **ไม่**แสดง error (ไม่แปลงเป็น RETRY — ปล่อยให้ Next นำทาง);
        (2) reject อื่น → `forgetPdpQuantity` + `ADD_TO_CART_RETRY`; (3) ผล `{ error: ADD_TO_CART_REJECTED }` → `ADD_TO_CART_FAILED` เดิม; `"failed"` → `ADD_TO_CART_RETRY`;
        `"unauthorized"` → `SIGN_IN_AGAIN_MESSAGE`; ผลที่ล้มทุกแบบ `forgetPdpQuantity` เหมือนเดิม; ห้ามห่อด้วย `settleAction` ทั้งก้อน (กลืน redirect error); testid/ตำแหน่งเดิม
    (d) `addPendingToCart` (`lib/data/customer.ts:372`): ผลที่มี `error` = เพิ่มไม่สำเร็จ → ทาง `add_error` เดิม (พฤติกรรมไม่เปลี่ยน)
    (e) no-JS `resolveVariantId`: `sdk.store.product.retrieve` ได้ 404 → 404 "ไม่พบสินค้า" (เดิม); error อื่น (5xx/network) → 503 + `ADD_TO_CART_RETRY` (ทางแสดง error เดิมของ route)
37. (PAY-37 — **แก้ท้ายกฎข้อ 164a spec 01** "cookie cart ไม่ล้างเอง"; CORE-14 กฎ 25/AC-43 และ ADR-019 คงเดิม) session หมดแล้ว cookie cart ถูกล้าง**พร้อม** JWT ใน response เดียวกัน:
    (a) `expireSession` (`lib/data/session.ts` — จุดร่วมจุดเดียว) เรียก `removeCartId()` ต่อจาก `removeAuthToken()` และ revalidate tag `carts` เพิ่มจาก `customers`;
        ไม่แก้ที่ผู้เรียก (`redirectIfSessionExpired`, `placeOrder`/`getPromptPayState` ของกฎข้อ 31, `cart/add/route.ts`, `api/session-expired/route.ts`, `api/payment-return/route.ts`) — ทุกทางไปหน้า login
    (b) action ที่ `getOrSetCart` เพิ่งตั้ง cookie cart แล้วได้ 401 → response สุดท้ายลบ cookie (ค่าหลังสุดของชื่อเดียวกันใน response ชนะ — `ResponseCookies` ของ Next);
        `active_cart_id` ที่ `setCartCookie` บันทึกก่อนหน้า (`lib/data/active-cart.ts:28-34`) เป็นทางกู้
    (c) หลัง login: ทาง CORE-29 เดิม — request ไม่มี cookie cart → `transferCart` คืน `false` → `restoreActiveCart` ตั้ง cookie ใน response ของ action login → `addPendingToCart`
        เพิ่มลง cart นั้น; **ไม่เพิ่มโค้ดใน `completeLogin`/`addPendingToCart`** · หลัง login cookie = cart ที่ได้สินค้า และ `nav-cart-link`/`/cart` แสดงจำนวนนั้น
    (d) ไม่เปลี่ยน: middleware ยังล้าง cookie cart ค้างเมื่อไม่มี JWT (ADR-019 ปฏิเสธทางเลือก D), CORE-14g (server action ใช้ cart id เดิมได้ — `stale-cart-cookie.ts:7-8`),
        hint `active_cart_id` เป็น "ค่าหลังสุดชนะ" ข้ามอุปกรณ์ (ADR-019 เดิม — ผลเท่ากับวันนี้ที่ middleware ล้างก่อน login)
    (e) builder บันทึก trace `Set-Cookie` ของ e2e AC-314 บน develop (response ไหนลบ `_medusa_cart_id`) ใน PR ก่อนแก้; ถ้าผู้ลบไม่ใช่ `clearStaleCartCookie` ตามข้อ 3 ของ "สาเหตุ" → หยุดและรายงาน planner
38. (PAY-38; ADR-047) ตรวจสต็อกของทุก line ใน cart ทันทีก่อนตัดเงิน — ไม่พอหรือตรวจไม่ได้ = ไม่เรียก Stripe:
    (a) (PAY-38a1) backend route ใหม่ `GET /store/carts/:id/inventory-availability` (`apps/backend/src/api/store/carts/[id]/inventory-availability/route.ts`) — อ่านอย่างเดียว:
        auth/ownership จาก middleware เดิม (ไม่มี token → 401, cart ของคนอื่น/ไม่มี → 404 แบบ ADR-013) ไม่เพิ่ม entry ใน `middlewares.ts`;
        อ่าน cart ด้วย `query.graph` (`sales_channel_id`, `completed_at`, `items.id`, `items.variant_id`, `items.quantity`) + variant ด้วย field ที่ Medusa ใช้จริง —
        คัดลอกรายการ `requiredVariantFieldsForInventoryConfirmation` (`core-flows/dist/cart/utils/prepare-confirm-inventory-input.js:35-48` — ไม่ได้ export จาก `@medusajs/medusa/core-flows`)
        แล้วเพิ่ม `id` (รายการนี้มี `allow_backorder` และ `inventory_items.inventory.location_levels.location_id` ซึ่งตัวอย่าง JSDoc ของ workflow **ไม่มี** — ห้ามใช้ตัวอย่าง JSDoc);
        comment อ้างไฟล์/บรรทัดนี้ และตรวจซ้ำตอน bump Medusa
        แล้ว `confirmVariantInventoryWorkflow(req.scope).run({ input: { sales_channel_id, variants, items } })` (line ที่ไม่มี `variant_id` ไม่ส่ง)
        → สำเร็จ 200 `{ available: true }`; error ที่มี `type` `not_allowed` + `code` `insufficient_inventory` หรือ `type` `invalid_data` จาก `prepareConfirmInventoryInput`
        (variant ไม่มี inventory item / sales channel ไม่มี stock location — ตอน complete ก็ล้มแบบเดียวกัน) → 200 `{ available: false, code: "INSUFFICIENT_INVENTORY" }`;
        **map ด้วยค่า `type`/`code` ของ error ไม่ใช้ `instanceof MedusaError`** (`workflow.run` throw `errors[0].error` ซึ่งอาจถูก serialize มาแล้ว — `workflow-export.js:66-69`) — ใช้กับ error ของ 38a2 เช่นกัน;
        cart ไม่มี line หรือ `completed_at` แล้ว → `{ available: true }` (ทาง complete เดิมจัดการ); error อื่น → ส่งต่อ error handler เดิม (5xx); ไม่สร้าง reservation ไม่แก้ cart; ไม่คำนวณยอดเอง
    (a2) (PAY-38a2 — owner Q-R59-5 = ข) route เดียวกันตรวจด่าน flash ของ `completeCartWorkflow.hooks.validate` (`workflows/hooks/complete-cart-validate.ts:35-43`) **ก่อน** inventory
        (ลำดับเดียวกับตอน complete: validate hook → `reserveInventoryStep`) ด้วยโค้ดเดิม ไม่คำนวณ cap/สิทธิ์ใหม่;
        query ของ cart อ่านเพิ่มจาก 38a1: `customer_id`, `items.adjustments.promotion_id`, `shipping_methods.adjustments.promotion_id` และ field ที่ `CartLineLike`
        (`lib/flash-sale-units.ts`) ใช้ — ขาดแล้ว `flashCampaignsForCart`/`assertPromotionsActive` ได้ adjustments ว่างแล้วคืน `available: true` (AC-318 ล็อก):
        1. `assertPromotionsActive` (FS-27 กฎข้อ 32 spec 03 — `workflows/hooks/promotion-active.ts:25`) อ่านอย่างเดียวอยู่แล้ว → เรียกตรง; throw code `PROMOTION_ENDED` → `{ available: false, code: "PROMOTION_ENDED" }`
        2. cap/สิทธิ์ต่อคน (FS-3 กฎข้อ 8): `reserveFlashSaleForCart` (`workflows/hooks/flash-sale-reservation.ts:23-117`) **เขียน** usage/`units_sold`/reservation ด้วย conditional UPDATE
           (`modules/flash_sale/service.ts:68-127` `reserveForCart_`) จึงเรียกตรงไม่ได้ (จะนับซ้ำ) — refactor ไม่เปลี่ยนพฤติกรรมเดิม:
           - `flash-sale-reservation.ts`: แยกส่วนหา campaign/units/customer (`:27-75`) เป็น `export async function flashCampaignsForCart(container, cart)` คืน
             `{ customer_id, campaigns } | undefined` (throw `NOT_ALLOWED` เดิมเมื่อไม่มี customer); `reserveFlashSaleForCart` เรียกฟังก์ชันนี้แล้วทำ lock + `reserveForCart` เหมือนเดิม;
             เพิ่ม `export async function checkFlashSaleForCart(container, cart)` = `flashCampaignsForCart` → `flashSale.previewReserveForCart(...)` (ไม่ถือ lock ของ `flashSaleLockKey` — ไม่มีอะไรถูกบันทึก)
           - `modules/flash_sale/service.ts`: method ใหม่ `previewReserveForCart(input)` (`@InjectManager`) → `previewReserveForCart_` (`@InjectTransactionManager`) เรียก
             `this.reserveForCart_(input, sharedContext)` (SQL เดิมทุกบรรทัด) แล้ว throw sentinel ภายใน เพื่อให้ transaction **rollback** เสมอ; ชั้นนอกจับเฉพาะ sentinel → คืนปกติ,
             `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED` (`modules/flash_sale/errors.ts`) ส่งต่อ → route ตอบ `{ available: false, code: "<code นั้น>" }`;
             **ห้ามส่ง context ที่มี `transactionManager` ของผู้เรียกเข้า `previewReserveForCart`** (`@InjectTransactionManager` จะใช้ transaction เดิม — `inject-transaction-manager.js:14-16`
             แล้ว sentinel จะ abort transaction ภายนอก) — เรียกจาก route เท่านั้น (`previewReserveForCart(input)` อาร์กิวเมนต์เดียว ไม่ส่ง context) ไม่เรียกใน workflow/step; comment ระบุข้อห้ามนี้
           - ผล: ไม่มีแถว `flash_sale_usage`/`flash_sale_reservation` ใหม่และ `units_sold` ไม่เปลี่ยนหลังตรวจ (DB row lock ช่วงสั้นระหว่าง transaction เท่านั้น)
        3. ไม่ตรวจ `assertCompletionCombinable`/`assertNoGroupBuyCode` (ไม่อยู่ในคำตัดสินของ owner — ถ้าล้มตอน complete ยังมีตาข่ายคืนเงินของกฎข้อ 7)
        response รวม: `{ available: true } | { available: false, code: "PROMOTION_ENDED" | "FLASH_SOLD_OUT" | "FLASH_LIMIT_EXCEEDED" | "INSUFFICIENT_INVENTORY" }` (ด่านแรกที่ล้มตามลำดับ 1 → 2 → inventory)
    (b) storefront server action ใหม่ `checkCartInventory(cartId)` ในไฟล์ใหม่ `src/lib/data/cart-inventory.ts` (`"use server"` — ไม่แตะ `lib/data/cart.ts` ที่ PAY-36/EV-30 แก้):
        `GET` ด้วย `getAuthHeaders` + `cache: "no-store"` → `{ kind: "available" }` | `{ kind: "blocked", code }` (code ของข้อ a/a2 ที่รู้จัก; code อื่น → `"failed"`) |
        `{ kind: "unauthorized" }` (401 → `expireSession` ตามกฎข้อ 31a) | `{ kind: "failed" }` (5xx/network/รูปแบบผิด — owner ยืนยัน 2026-12-08: ตรวจไม่ได้ = ไม่ตัดเงิน ให้ลองใหม่)
    (c) ข้อความไทยในไฟล์เดิม `src/lib/util/insufficient-inventory.ts`: `STOCK_CHECK_INSUFFICIENT_MESSAGE = "สินค้าบางรายการในตะกร้ามีไม่พอแล้ว ระบบยังไม่ได้ตัดเงิน กรุณาแก้ไขตะกร้าแล้วชำระเงินใหม่"`,
        `STOCK_CHECK_FAILED_MESSAGE = "ตรวจสอบสินค้าคงเหลือไม่สำเร็จ ระบบยังไม่ได้ตัดเงิน กรุณาลองใหม่อีกครั้ง"`
    (c2) map ผลเป็นการแสดง (ใช้ร่วมบัตร/พร้อมเพย์): `INSUFFICIENT_INVENTORY` → `STOCK_CHECK_INSUFFICIENT_MESSAGE` ที่ testid error ของปุ่มนั้น; `"failed"` → `STOCK_CHECK_FAILED_MESSAGE` ที่เดียวกัน;
        `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED`/`PROMOTION_ENDED` → **ทางเดิมของ manual (spec 03 กฎข้อ 20c/33a/40a, FS-35/FS-40)**: เรียก `onRecalculate(code)` ของ `PaymentButton`
        (`payment-button/index.tsx:141` — `applyPromotions` ด้วยโค้ดของลูกค้าให้ Medusa คำนวณราคาใหม่ ส่วนที่เกินสิทธิ์เป็นราคาปกติ แล้ว `router.refresh`) ส่งเป็น prop ให้ `StripePaymentButton`/`PromptPayPaymentButton`;
        ข้อความ/testid เดิมของ `recalculatedNotice` (`FLASH_*_MESSAGE` จาก `CHECKOUT_CONFLICTS` ที่ `manual-payment-error-message`, `PROMOTION_ENDED_MESSAGE` ที่ `checkout-promotion-ended`; คำนวณใหม่ล้ม → `failedText`)
        — ยอดเปลี่ยนจึงทำให้ Medusa ลบ session ตาม PAY-27 → ทั้งบัตรและพร้อมเพย์ได้ `review-payment-reset-notice` (กฎข้อ 29e) ให้ลูกค้าเลือกวิธีชำระเงินใหม่แล้วกดจ่ายที่ยอดใหม่
        (พร้อมเพย์ทางนี้เกิดก่อนแสดง QR — `qr` = null จึง**ไม่สร้าง QR ใหม่อัตโนมัติ** ตามกฎข้อ 29a–d ซึ่งใช้กับ QR ที่แสดงอยู่; ผลเดียวกับข้อ i(4)); ไม่เพิ่มข้อความใหม่สำหรับ flash
        (แก้ถ้อยคำตามพฤติกรรมจริง — qa/review #797, #799: เดิมเขียนว่าพร้อมเพย์ "สร้าง QR ใหม่ตามกฎข้อ 29a–d"; พฤติกรรมยืนยันใน AC-317 (จ) + qa #799)
    (d0) **PI ที่จ่ายแล้วไม่ถูกตรวจ** (review #790 blocker 1): ถ้าลูกค้าจ่ายแล้วแต่ webhook/`placeOrder` ยังไม่จบ การตรวจที่ได้ `blocked`/`failed` จะขึ้น "ยังไม่ได้ตัดเงิน"
        และไม่ถึงทาง complete สำรอง → เงินค้างไม่มีทั้ง order และการคืนเงิน; จึงต้องอ่านสถานะ PI **ก่อน** ตรวจเสมอ และ PI ที่จ่ายแล้ว/กำลังประมวลผลไปทางจ่ายแล้วเดิมโดยไม่ตรวจ
    (d) บัตร — `StripePaymentButton.handlePayment` (`payment-button/index.tsx:243`): หลัง `setSubmitting(true)` อ่าน PI เดิมด้วย
        `stripe.retrievePaymentIntent(<client_secret ของ session บัตรใน cart — payment_collection.payment_sessions[0].data.client_secret>)`:
        สถานะ `succeeded`/`requires_capture` (ชุดเดียวกับที่ `:283-300` ถือว่าจ่ายแล้ว) → `onPaymentCompleted()` (ทางเดิม — placeOrder) **ไม่ตรวจ ไม่แสดงข้อความข้อ c**;
        อ่านไม่ได้หรือสถานะอื่น → เรียก (b) **ก่อน** `syncAffiliateBefore`/`stripe.confirmPayment`: `"available"` → ทางเดิม; `"blocked"`/`"failed"` → แสดงตามข้อ c2 + `setSubmitting(false)`;
        `"unauthorized"` → `router.push(withSessionExpiredNotice(unauthorizedLoginPath(cc, false)))` แบบกฎข้อ 31b ทางไม่จ่าย; ทุกทางที่ไม่ใช่ `"available"` ไม่เรียก `confirmPayment`
    (e) พร้อมเพย์ — `showQr` (`promptpay-payment/index.tsx:228`): สาขา `alreadyAuthorized` (`:127` session `authorized` → รอ order) คงเดิม ไม่ตรวจ;
        จากนั้น `syncAffiliateBefore(cart, () => stripe.retrievePaymentIntent(clientSecret))` เดิม (`:240`) → ถ้า
        `promptPayExpiryAction(current.paymentIntent?.status) === "keep-polling"` (`lib/util/payment-session.ts:56` — จ่ายแล้ว/กำลังประมวลผล) → ทางจ่ายแล้วเดิม
        (`openQr` คืน `paid` → `setAwaitingOrder(true)`/`awaitOrder` — `open-qr.ts:26`) **ไม่ตรวจ**; มิฉะนั้นเรียก (b) **หลัง** `retrievePaymentIntent` และ**ก่อน** `openQr`:
        ไม่ใช่ `"available"` → แสดงตามข้อ c2 (inventory/failed ที่ `promptpay-payment-error-message`) ไม่ render `promptpay-qr` ไม่ confirm PI; `"unauthorized"` → path เดียวกับข้อ d;
        `openQr(` ใน `modules/checkout/` มีจุดเรียกเดียว (`:243`) — static test ล็อกว่ามี `checkCartInventory` ก่อนจุดนี้ในฟังก์ชันเดียวกัน;
        QR ที่เปิดอยู่แล้วตอนสต็อกหมด → ตรวจซ้ำระหว่างแสดง QR แล้วยกเลิก PI (ข้อ i — PAY-38c; ถ้อยคำเดิม "race ที่ owner ยอมรับ" ใช้ไม่ได้แล้ว — owner 2026-12-08)
    (f) ไม่ครอบ: หน้าจ่ายของ order group buy (`modules/order/components/order-pay/*` — order สร้างและจองสต็อกแล้ว), วิธีจ่าย manual (ไม่ตัดเงิน — ได้ error เดิมตอน complete);
        บัตรที่ต้อง 3DS แบบ redirect ตรวจก่อน `confirmPayment` เหมือนกัน (ครอบอยู่แล้ว)
    (g) ปุ่มจ่ายกันกดซ้ำตามเดิม (`submitting` ครอบช่วงตรวจด้วย) — ไม่มี state ใหม่นอกจากผลของ (b)
    (h) e2e เดิมที่ทำให้สต็อก/สิทธิ์ flash หมดหรือ flash สิ้นสุด**ก่อน**กดจ่ายบัตร/พร้อมเพย์เพื่อทดสอบทางคืนเงิน จะถูกกันก่อนตัดเงินหลัง PAY-38 → แก้ให้จำลอง race ที่เหลืออยู่จริง
        ด้วย helper ใหม่ `holdStockCheck(page, during)` ใน `e2e/support/server-action.ts` (`page.route` เฉพาะ POST ที่มี `next-action` + body ของ `checkCartInventory`
        → `route.fetch()` ได้ `available` → `await during()` (เช่นลูกค้าอื่นซื้อชิ้นสุดท้าย/ใช้สิทธิ์) → `route.fulfill({ response })` → ถอด route) แล้ว assert เดิมทั้งหมด (notice คืนเงิน + Stripe คืนเงินจริง)
        — ตาข่ายของกฎข้อ 7 และ FS-35 ยังถูกทดสอบ; ไฟล์ที่ต้องแก้ (grep จาก `a0814cf7`): `fs-22-refunded-notice` (a)(b), `pay-9-refunded-cart-repay`, `fs-38-cart-reprice-retry`,
        `fs-28-flash-ended` (ส่วนบัตรที่ตัดเงินแล้ว), `fs-24-card-race-refund` (สองลูกค้ากดพร้อมกัน — ตรวจผ่านทั้งคู่แล้วแพ้ race จริง; แก้เฉพาะถ้าล้ม) — builder grep เพิ่ม
        (`placeOrder(` ของลูกค้าอื่น/`stocked_quantity`/`ends_at` ระหว่างอยู่ขั้น review ที่จ่ายบัตร/พร้อมเพย์) และระบุรายการครบใน PR; `core-76-*`, `flash-sale-fs15` (manual) ไม่กระทบ
    (i) (PAY-38c — owner 2026-12-08; ADR-047 ภาคผนวก) **ตรวจซ้ำระหว่างแสดง QR พร้อมเพย์**: QR อยู่ได้ 10 นาที (`promptpay-payment/index.tsx:67-70`, `promptPayDeadline`)
        ของหมดระหว่างนั้นแล้วลูกค้าสแกน = Medusa คืนเงินพร้อมเพย์แบบ `requires_action` (ลูกค้าต้องส่งเลขบัญชีเอง) → ตรวจซ้ำแล้ว**ยกเลิก PI ก่อนลูกค้าสแกน**:
        (1) จังหวะ: ใช้ interval ของ poll เดิม (`:360-393`, `PROMPTPAY_POLL_MS` = 3 วินาที — `lib/util/payment-session.ts:10`) ไม่ตั้ง timer ใหม่; ตรวจทุก
            `PROMPTPAY_STOCK_RECHECK_EVERY = 5` tick (= 15 วินาที; ค่าคงที่ใหม่ใน `payment-session.ts`) นับจาก `setQr` ค่าใหม่ (reset ตัวนับทุกครั้งที่ได้ QR ใหม่)
            เฉพาะ tick ที่: `qr` แสดงอยู่, ผล poll ของ tick นั้น = `"wait"` (`promptPayPollAction` — ไม่ใช่ complete/refunded/fail), ไม่ `completeFallback`/`finishing`/`awaitingOrder`/
            `sessionLost`/`submitting`/`renew` และไม่มีการตรวจซ้ำค้างอยู่ (ref single-flight) → ไม่เกิน 40 ครั้งต่อ QR (เหตุผลที่ไม่ตรวจทุก 3 วินาที: การตรวจ flash ของข้อ a2
            ถือ row lock ใน transaction ที่ rollback — ทุก 3 วินาทีต่อลูกค้าที่เปิด QR จะชนคิวกับ checkout flash จริงในช่วง load สูง)
        (2) ลำดับ (เหตุผลเดียวกับข้อ d0): ① `stripe.retrievePaymentIntent(clientSecret)` → `promptPayExpiryAction` = `keep-polling` (`succeeded`/`processing`) → `setQr(null)` + `awaitOrder()`
            **ไม่ตรวจ**; อ่านไม่ได้ → ตรวจต่อ (ด่านจริงคือ guard ในขั้น ③); ② `checkCartInventory(cart.id)` (ข้อ b): `available` → ไม่ทำอะไร; `unauthorized` → `leaveExpiredSession()` เดิม
            (กฎข้อ 31d — ไม่ยกเลิก PI เพิ่ม); `blocked` → ③; `failed` → (6)
        (3) ③ ยกเลิก: `setQr(null)` **ก่อน** รอ backend (ซ่อน QR ทันที) + `setSubmitting(true)` → `renewPromptPayQr(cart, session.provider_id)` เดิม (`:57-65` — route สร้าง session ของ Medusa:
            guard `guardPaidStripeSession` ตรวจ PI ใต้ lock → Medusa ลบ session เดิม → provider `deletePayment` → `paymentIntents.cancel`; ดูตาราง "What Medusa already gives us") —
            **ไม่เพิ่ม route ไม่เรียก Stripe ตรง** (กฎข้อ 4); ผล:
            - `renewed` → PI เดิม `canceled` (session ใหม่ที่ได้เป็น PI ที่ยังไม่ confirm — ไม่มี QR สแกนไม่ได้) → แสดงตาม (4)
            - `already-paid` (409 `PAYMENT_ALREADY_COMPLETED` — ลูกค้าจ่าย/`processing` ในช่วงหลัง ①) → `awaitOrder()` ไม่แสดงข้อความสต็อก (ทางจ่ายแล้วเดิม: webhook/placeOrder/คืนเงินตามกฎข้อ 7)
            - `error` → อ่าน PI อีกครั้ง: `keep-polling` → `awaitOrder()` (เช่น 409 `PAYMENT_COLLECTION_RESET` หลัง Medusa คืนเงินแล้ว — ทาง finish/refunded เดิมตัดสิน);
              สถานะอื่น/อ่านไม่ได้ → แสดงตาม (4) แบบ "ยกเลิกไม่ยืนยัน" (QR ซ่อนแล้ว PI เดิมอาจยัง `requires_action` — ลูกค้าที่สแกนไว้ก่อนแล้วจ่ายได้ตาข่ายคืนเงินกฎข้อ 7)
        (4) แสดงผล (ไม่ render `promptpay-qr`; **ไม่เปิด QR ใหม่อัตโนมัติ** — state ใหม่ (เช่น `stockBlocked`) ไม่ผ่าน `renew`/`autoShown` ของ PAY-27; ปุ่มเดิม (`dataTestId`)
            กลับมา กดแล้วไป `showQr` → ตรวจใหม่ตามข้อ e):
            - `INSUFFICIENT_INVENTORY` + `renewed` → ข้อความใหม่ `STOCK_CHECK_QR_CANCELED_MESSAGE = "สินค้าบางรายการในตะกร้ามีไม่พอแล้ว ระบบยกเลิกคิวอาร์โค้ดนี้และยังไม่ได้ตัดเงิน กรุณาแก้ไขตะกร้าแล้วชำระเงินใหม่"`
              (ไฟล์ `lib/util/insufficient-inventory.ts`) ที่ `promptpay-payment-error-message`; ยกเลิกไม่ยืนยัน → `STOCK_CHECK_INSUFFICIENT_MESSAGE` เดิม (ข้อ c)
            - `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED`/`PROMOTION_ENDED` → หลัง ③ (ทุกผลที่ไม่ไป `awaitOrder`) เรียก `onRecalculate(code)` ทางเดียวกับข้อ c2 (prop ที่ PAY-38b1 ส่งมา)
              ผลที่ลูกค้าเห็นเหมือนข้อ c2 ทางก่อนเปิด QR (ยอดเปลี่ยน → Medusa ลบ session อีกครั้ง; `qr` = null จึงได้ `notice` ไม่ renew อัตโนมัติ)
        (5) ผลตรวจ/ยกเลิกที่กลับมาหลังสถานะเปลี่ยน (QR หมดอายุ `expire()`, ยอดเปลี่ยน PAY-27, `awaitingOrder`, `finishing`/`completeFallback`, unmount — `mounted`, หรือ `clientSecret` ไม่ใช่ค่าตอนเริ่มตรวจ)
            → ทิ้งผล ไม่เรียก `renewPromptPayQr` ซ้ำ (กัน renew ซ้อนกับ `expire()`)
        (6) ตรวจไม่ได้ (`failed`) — **Q-R59-6 = ก (owner 2026-12-08)**: นับ `failed` ติดกัน; น้อยกว่า `PROMPTPAY_STOCK_CHECK_MAX_FAILURES = 3` → คง QR ตรวจรอบถัดไป;
            ครบ 3 (~45 วินาที) → ทำ ③ แล้วแสดง `STOCK_CHECK_QR_FAILED_MESSAGE = "ตรวจสอบสินค้าคงเหลือไม่สำเร็จ ระบบยกเลิกคิวอาร์โค้ดนี้และยังไม่ได้ตัดเงิน กรุณาลองใหม่อีกครั้ง"`
            (`renewed`) หรือ `STOCK_CHECK_FAILED_MESSAGE` เดิม (ยกเลิกไม่ยืนยัน); `available`/`blocked` reset ตัวนับ
        (7) ตัดสินด้วยฟังก์ชัน pure ใน `lib/util/payment-session.ts` (ถึงรอบตรวจไหม / ผลของ ①② / ผลของ ③) — component แค่ต่อสาย; unit ตารางผลใน AC-319 (1)
        (8) ไม่ครอบ: หน้าจ่าย order group buy (`order-pay` — ข้อ f), บัตร (ตัดเงินตอน confirm — ไม่มีช่วงค้าง), TOCTOU ระหว่าง guard กับ `paymentIntents.cancel`
            (PI `succeeded` ในช่วง ms นั้น → `deletePayment` ไม่ throw แต่ลบ session — ตาข่าย D ของกฎข้อ 7A `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` เหมือน `expire()` เดิม;
            r70: ช่องนี้ปิดด้วยกฎข้อ 44 — guard ยกเลิก PI ใต้ lock ก่อนถึง route ซึ่งจะเจอ PI `canceled` — D เหลือเป็นตาข่ายของ flow อื่น)
        (9) e2e เดิมที่แสดง QR แล้วทำให้สต็อก/สิทธิ์ flash หมดก่อนจ่าย (รายการของข้อ h + `payments-promptpay-race`, `pay-28-cart-edit-paid-guard`) อาจถูกตรวจซ้ำยกเลิก
            ก่อนจ่ายเมื่อเกิน 15 วินาที → builder ใช้ `holdStockCheck` กับการตรวจซ้ำ (จ่ายระหว่าง hold → ①/guard ไปทางจ่ายแล้ว) ให้ได้ race ที่เหลือจริง; test ที่ `page.clock.runFor`
            ระหว่าง QR แสดง (`pay-11-promptpay-refund-reason`, `payments-promptpay-fallback-cap`) ต้องนับรอบตรวจซ้ำด้วย — ระบุรายการที่แก้ใน PR
- (PAY-35 ✕ ไม่มีกฎ — ดู Out of scope; ถ้ากลับมาทำ: ทางที่ปิดได้จริงคือ route ใต้ `/store/customers/me` + workflow `acquireLockStep` ต่อ customer
  ที่ส่ง `sales_channel_id` จาก scope ของ publishable key (review #778) — ต้องเขียน ADR ใหม่)

### Acceptance criteria (รอบ 59)
- ☑ AC-306 (PAY-36 #786, กฎข้อ 36a–d) unit Vitest (mock `sdk`, cookies — แบบ `src/core-104-add-to-cart-return.test.ts`): (1) `addToCart` + `createLineItem` reject `{ status: 500 }` → `{ error: "failed" }`
  (**ล้มบน develop** — throw); network error (ไม่มี status) → `"failed"`; `getOrSetCart` อ่าน cart ล้ม 500 → `"failed"` ไม่มี `cart.create`; `{ status: 400 }` → `{ error: ADD_TO_CART_REJECTED }`; 401 → redirect login เดิม;
  test เดิมที่คาด throw ต้องแก้เป็น `resolves.toEqual({ error: "failed" })` (assert อื่นคงเดิม): `src/core-102-session-expired.test.ts:158-163` (cart.create 500),
  `src/pay-32-completed-cart.test.tsx:147-168` (อ่านสด 500 สองแบบ + network) — เคส 401/redirect ในไฟล์เดียวกันคง `rejects.toThrow("REDIRECT …")`;
  (2) render `ProductActions` ของจริง (mock `addToCart`): ผล `"failed"` → `add-to-cart-error` = `ADD_TO_CART_RETRY` และ ≠ `ADD_TO_CART_FAILED` (**ล้มบน develop**); `ADD_TO_CART_REJECTED` → `ADD_TO_CART_FAILED`;
  reject ด้วย error ธรรมดา → `ADD_TO_CART_RETRY`; **reject ด้วย redirect error** (error ที่ `isRedirectError` = true เช่นจาก `redirect()` ที่ mock) → ไม่มี `add-to-cart-error`
  และจำนวนที่จำไว้ (`pdpQuantityStorage`) ไม่ถูกล้าง (กฎข้อ 172 spec 01); ปุ่มกดซ้ำได้หลังล้ม (`isAdding` ปลด); (3) `addPendingToCart` ผล `error` → redirect `add_error` เดิม (test เดิมของ CORE-14b/14d/104 ผ่าน);
  e2e ต่อใน `e2e/sfui-21e-action-errors.spec.ts` (ไฟล์ที่ตรวจ `add-to-cart-error` อยู่แล้ว — AC-71 (2) เคสเกินสต็อก): test ใหม่ server action ของการเพิ่มตอบ 500
  (`page.route` เฉพาะ POST ที่มี header `next-action` — แบบ helper ของ `core-19c-delete-button-error`) → `add-to-cart-error` = `ADD_TO_CART_RETRY` (อักษรไทย, ≠ `ADD_TO_CART_FAILED`) (**ล้มบน develop**);
  เคสเกินสต็อกเดิมของไฟล์, `core-24-pdp-quantity` และ `flash-sale-fs19` ยังได้ `ADD_TO_CART_FAILED`
- ☑ AC-307 (PAY-36 #786, กฎข้อ 36e) unit Vitest `src/cart-add-route.test.ts` (เพิ่มเคส): มี `options[...]` + `product.retrieve` reject 500 → 503 ข้อความ `ADD_TO_CART_RETRY` (**ล้มบน develop** — 404);
  network error → 503 เดียวกัน; reject 404 → 404 "ไม่พบสินค้า" (เดิม); เคสเดิมของ AC-297 ผ่าน
- ☑ AC-313 (PAY-37 #793, กฎข้อ 37a–b) unit Vitest ใหม่ `src/pay-37-expire-session-cart.test.ts` (cookie store ปลอมที่จำ `set` ครั้งสุดท้ายต่อชื่อ — mock `next/headers` `cookies()`, `next/cache`):
  (1) Given cookie `_medusa_jwt`, `_medusa_cart_id=cart_A` When `expireSession()` Then ค่าสุดท้ายของทั้งสองชื่อเป็นการลบ (`maxAge` ≤ 0) และ `revalidateTag` ถูกเรียกด้วย `carts-<cache id>` และ `customers-<cache id>`
      (**ล้มบน develop** — `_medusa_cart_id` ไม่ถูกแตะ);
  (2) Given ไม่มี cookie cart, `sdk.store.cart.create` → `cart_new`, `createLineItem` reject `{ status: 401 }` When `addToCart({ variantId, quantity: 3, countryCode: "th" })`
      Then reject ด้วย redirect ไป login + `notice=session_expired` และค่าสุดท้ายของ `_medusa_cart_id` ใน store = ลบ (ถูกตั้งเป็น `cart_new` ก่อน) และ `customer.update` ได้ `metadata.active_cart_id = cart_new` (**ล้มบน develop**);
  (3) test เดิมที่ mock `@lib/data/cookies` แล้วเรียก `expireSession` จริงต้องมี `removeCartId` ใน mock (เช่น `src/core-102-session-expired.test.ts:77` มีแล้ว) — assert เดิมไม่เปลี่ยน
- ☑ AC-314 (PAY-37 #793, กฎข้อ 37a–c) e2e ใหม่ `e2e/pay-37-session-expired-cart-cookie.spec.ts` (prod build; เส้นเดียวกับ qa #786 E6 แต่ทำ 401 ด้วย JWT ปลอมแบบ CORE-102 แทน proxy):
  Given customer ใหม่ (`createCustomer`) มี cart A ที่สร้างผ่าน Store API ด้วย token จริง (region `th`, ยังไม่มีสินค้า) และ `POST /store/customers/me` `metadata.active_cart_id = A`;
  browser มี cookie `_medusa_cart_id=A` + JWT ที่ backend ตอบ 401 (`staleSession` ของ `e2e/support/session.ts`)
  When เปิด `/th/products/t-shirt`, เลือก `product-quantity-select` = 3, กด `add-product-button`
  Then (1) response ของ server action การเพิ่ม (`isServerAction` + `isAddToCartBody` ของ `e2e/support/server-action.ts`) มี `set-cookie` ที่ลบ `_medusa_cart_id` (`Max-Age=0`/ค่าติดลบ หรือ `Expires` อดีต) — อ่านด้วย
      `response.headerValue("set-cookie")` หรือ `response.allHeaders()` (ห้าม `response.headers()` ของ Playwright ซึ่งไม่คืน header ที่เกี่ยวกับ cookie)
      (**ล้มบน develop แน่นอน** — ไม่มี header นี้); (2) URL หน้า login มี `notice=session_expired`, `login-session-expired-notice` แสดง, `context.cookies()` ไม่มี `_medusa_cart_id` และ `_medusa_jwt`
  When กรอก `email-input`/`password-input` กด `sign-in-button`
  Then (3) `cart-added-notice` แสดง; `_medusa_cart_id` ใน `context.cookies()` = A; `nav-cart-link` มี `(3)` (`cart-dropdown/index.tsx:202`); `GET /store/carts/A` (token จริง) มี line ของ variant ที่กด รวม quantity 3;
  (4) เปิด `/th/cart` → `product-row` 1 แถว; ทั้งหมดผ่าน `--repeat-each=5` ในเครื่อง (ผลใน PR — เคสเดิมล้มแบบขึ้นกับจังหวะ) และแนบ trace `Set-Cookie` บน develop ตามกฎข้อ 37e;
  title ของ step/ข้อความ `expect` ไม่มี token/อีเมล (spec 07 กฎข้อ 30d4)
- ☑ AC-315 (PAY-38a1 #792, กฎข้อ 38a) integration http `apps/backend/integration-tests/http/pay-38-inventory-availability.spec.ts` (สร้างข้อมูลใน `beforeEach`; token ของเจ้าของ cart — `integration-tests/helpers/customer.ts`):
  Given สินค้า stock 2 ใน stock location ของ sales channel ของ publishable key, cart ของ customer A มี line จำนวน 2
  (1) When `GET /store/carts/:id/inventory-availability` Then 200 `{ available: true }`; (2) ตั้ง `stocked_quantity` = 1 (admin API) → `{ available: false, code: "INSUFFICIENT_INVENTORY" }` (**route ยังไม่มีบน develop → 404**);
  (3) cart สองสินค้า ตัวหนึ่งพอ อีกตัวไม่พอ → `INSUFFICIENT_INVENTORY`; (4) variant `manage_inventory: false` stock 0 → `true`; variant `allow_backorder: true` stock 0 → `true`;
  (5) ไม่มี token → 401; token ของ customer B → 404 (ownership); (6) หลังเรียก จำนวน reservation ของ inventory item และ `updated_at` ของ cart ไม่เปลี่ยน; (7) cart ไม่มี line → `true`
- ☑ AC-316 (PAY-38b1 #797, กฎข้อ 38b–e, g, h) unit Vitest `src/pay-38-stock-check-before-charge.test.tsx` (render component จริง, mock `@stripe/react-stripe-js`, server action):
  (1) `checkCartInventory`: 200 `{available:true}` → `available`; `{available:false, code}` ของ 4 code → `blocked` + code นั้น; code อื่น/body ผิดรูป/500/network → `failed`; 401 → `unauthorized` + `expireSession` 1 ครั้ง;
  (2) `StripePaymentButton` กด `submit-order-button`: `INSUFFICIENT_INVENTORY` → `stripe.confirmPayment` 0 ครั้ง, `syncCartAffiliate` 0 ครั้ง, `stripe-payment-error-message` = `STOCK_CHECK_INSUFFICIENT_MESSAGE` (อักษรไทย)
      (**ล้มบน develop** — confirm ถูกเรียก); `failed` → 0 ครั้ง + `STOCK_CHECK_FAILED_MESSAGE`;
      `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED` → confirm 0 ครั้ง, `applyPromotions` 1 ครั้งด้วยโค้ดของลูกค้า, `manual-payment-error-message` = `FLASH_SOLD_OUT_MESSAGE`/`FLASH_LIMIT_EXCEEDED_MESSAGE` ตาม code
      (สองข้อความต่างกัน), `applyPromotions` ล้ม → `failedText` ของ `recalculatedConflict`; `PROMOTION_ENDED` → `checkout-promotion-ended` = `PROMOTION_ENDED_MESSAGE`; `"unauthorized"` → `router.push` ไป path ของกฎข้อ 31b ทางไม่จ่าย และ confirm 0 ครั้ง;
      `"available"` → `checkCartInventory` ถูกเรียกก่อน `confirmPayment` (ลำดับการเรียก) และ confirm 1 ครั้ง; ระหว่างรอผลตรวจ ปุ่ม disabled (กดซ้ำ → `checkCartInventory` 1 ครั้ง);
      **PI ที่อ่านได้ `succeeded` หรือ `requires_capture`** (กฎข้อ 38d0/d) + mock ผลตรวจ `blocked` หรือ `failed` → `checkCartInventory` 0 ครั้ง, `confirmPayment` 0 ครั้ง, `placeOrder` 1 ครั้ง (ทางจ่ายแล้วเดิม)
      และไม่มีข้อความ `STOCK_CHECK_*` ใน DOM; `retrievePaymentIntent` ล้ม → ไปตรวจตามปกติ;
  (3) PromptPay `showQr` (กดปุ่มแสดง QR): PI `requires_payment_method` + `INSUFFICIENT_INVENTORY`/`failed` → `retrievePaymentIntent` **1 ครั้ง** (ก่อน `checkCartInventory`),
      `confirmPromptPayPayment` 0 ครั้ง, ไม่มี `promptpay-qr`, `promptpay-payment-error-message` = ข้อความข้อ 38c (**ล้มบน develop**);
      `FLASH_*`/`PROMOTION_ENDED` → confirm 0 ครั้งเหมือนกัน + `onRecalculate(code)` 1 ครั้ง (ข้อความ/testid ตามข้อ 38c2); `alreadyAuthorized` → ไม่เรียก `checkCartInventory`; `available` → ทางเดิม;
      **PI `succeeded` หรือ `processing`** (`promptPayExpiryAction` = `keep-polling`) + mock ผลตรวจ `blocked` หรือ `failed` → `checkCartInventory` 0 ครั้ง, เข้าสถานะรอ order
      (`promptpay-awaiting-order` แสดง / `awaitOrder` ถูกเรียก) และไม่มีข้อความ `STOCK_CHECK_*` (**ทางที่ review #790 blocker 1 ระบุ**);
  (4) static: ใน `modules/checkout/**` ทุกจุดเรียก `openQr(` และ `stripe.confirmPayment(` อยู่ในฟังก์ชันที่มี `await checkCartInventory(` ก่อนหน้า (mutation: ลบการเรียก → ล้ม);
  (5) unit ของ `holdStockCheck` (Playwright project `unit`): จับเฉพาะ body ของ `checkCartInventory` ไม่จับ action อื่น (เช่น `placeOrder`, `addToCart`)
- ☑ AC-317 (PAY-38b2 #799, กฎข้อ 38c2–e) e2e `e2e/pay-38-stock-check-before-charge.spec.ts` (prod build + Stripe test mode — ในเครื่องเมื่อมี key ไม่งั้นรอ CI; สร้างสินค้า stock 1 ต่อ test ด้วย helper ของ `e2e/support/flash-sale.ts`/`group-buy.ts` ที่ตั้ง `location-levels`):
  (ก) บัตร: Given ลูกค้าอยู่ขั้น review เลือกบัตร กรอกบัตร test สำเร็จ แล้ว admin ตั้ง `stocked_quantity` = 0 When กด `submit-order-button`
      Then `stripe-payment-error-message` = `STOCK_CHECK_INSUFFICIENT_MESSAGE`; PaymentIntent ของ session ใน cart (`payment_collection.payment_sessions[0].data.id` ผ่าน Store API) อ่านด้วย `stripeApi`
      มีสถานะไม่อยู่ใน `succeeded`/`requires_capture`/`processing` และ `latest_charge` = null; `GET /v1/refunds?payment_intent=<id>` ว่าง; ลูกค้าไม่มี order (`GET /store/orders` count 0) (**ล้มบน develop** — ตัดแล้วคืน);
  (ข) พร้อมเพย์: เหมือน (ก) แต่เลือกพร้อมเพย์ When กดปุ่มแสดง QR Then `promptpay-payment-error-message` = ข้อความเดียวกัน, `promptpay-qr` 0 ตัว, PI สถานะ `requires_payment_method` (ไม่เคย confirm), refund ว่าง (**ล้มบน develop** — QR แสดง);
  (ค) regression: ใน test เดียวกันตั้ง stock กลับเป็น 1 แล้วกดใหม่ → บัตร: ไปหน้า `/order/<id>/confirmed` และ PI `succeeded`; พร้อมเพย์: `promptpay-qr` แสดง (ไม่ต้องจ่าย);
  (ง) flash cap (บัตร): แคมเปญ `total_cap` 1 ลูกค้าอยู่ขั้น review ราคา flash แล้วลูกค้าอื่นซื้อสิทธิ์สุดท้ายผ่าน API → กด `submit-order-button` → `manual-payment-error-message` = `FLASH_SOLD_OUT_MESSAGE`,
      ไม่มี charge/refund บน PI เดิม, `GET /store/carts/:id` ยอดของ line = ราคาปกติ (คำนวณใหม่แล้ว) → เลือก/กดจ่ายใหม่ได้ที่ยอดใหม่และได้ order (PI ใหม่ `succeeded` ยอด = ราคาปกติ);
  (จ) สิทธิ์ต่อคน (พร้อมเพย์): `per_customer_limit` 1 ลูกค้าคนเดิมใช้สิทธิ์จาก cart อื่นผ่าน API ระหว่างอยู่ขั้น review → กดแสดง QR → `manual-payment-error-message` = `FLASH_LIMIT_EXCEEDED_MESSAGE`,
      PI เดิมไม่เคย confirm, ไม่มี refund, ยอด cart = ราคาปกติ;
  e2e จ่ายปกติเดิมผ่านทั้งชุด และ e2e ทางคืนเงินที่แก้ตามกฎข้อ 38h ผ่าน (รายการใน Test plan); ข้อความ `expect`/step ไม่มี client secret หรืออีเมล
- ☑ AC-318 (PAY-38a2 #796, กฎข้อ 38a2) (1) integration http (ไฟล์เดียวกับ AC-315 — describe "flash") Given แคมเปญ flash (helper เดิมของ integration flash sale) สินค้า stock 10, cart ของ A มี 1 หน่วยราคา flash
  (allocation ของ FS-29 ถูกบันทึกแล้ว):
  (ก) `total_cap` 1 และลูกค้า B complete order flash 1 หน่วยแล้ว → `{ available: false, code: "FLASH_SOLD_OUT" }`;
  (ข) `per_customer_limit` 1 และ A complete order flash อีก cart 1 หน่วยแล้ว → `{ available: false, code: "FLASH_LIMIT_EXCEEDED" }`;
  (ค) แคมเปญ `ends_at` ผ่านไปแล้ว (cart ยังมี adjustment) → `{ available: false, code: "PROMOTION_ENDED" }`; (ง) flash + สต็อกไม่พอพร้อมกัน → code ของ flash (ลำดับเดียวกับ complete);
  (จ) ยังอยู่ในสิทธิ์ → `true` และหลังเรียก 3 ครั้ง: แถว `flash_sale_usage` ของ A, `units_sold` ของ config และแถว `flash_sale_reservation` ของ cart **เท่าก่อนเรียก**
      แล้ว `POST /store/carts/:id/complete` (manual) สำเร็จและ `units_sold` เพิ่มขึ้น 1 เท่านั้น (ไม่นับซ้ำ) (**ล้มบน develop** — ไม่มีการตรวจ flash ใน route);
  (2) unit backend: `reserveFlashSaleForCart` เดิมผ่าน test เดิมทั้งหมดหลังแยก `flashCampaignsForCart` (`src/workflows/hooks/__tests__/*flash*`, `complete-cart-validate-timing.unit.spec.ts`);
      `previewReserveForCart` (integration modules ของ flash_sale) — ผลเดิมของ `reserveForCart` (ผ่าน/`FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED`) แต่ไม่มีแถว/ตัวนับเปลี่ยน; mutation: ลบ throw sentinel → test ล้ม
- ☑ AC-319 (PAY-38c #798, กฎข้อ 38i) unit Vitest ใหม่ `src/pay-38c-promptpay-recheck.test.tsx`:
  (1) pure ของข้อ 38i(7): ถึงรอบตรวจที่ tick 5, 10, 15 (ไม่ใช่ 1–4, 6–9) และไม่ถึงเมื่อเงื่อนไขข้อ 38i(1) ข้อใดไม่ครบ; PI `succeeded`/`processing` → รอ order (ไม่ตรวจ), `requires_action`/`requires_payment_method`/อ่านไม่ได้ → ตรวจ;
      ผลตรวจ × ผลยกเลิก × PI หลังยกเลิกล้ม → การกระทำตามข้อ 38i(3)–(4), (6) ครบทุกแถว (ตาราง `it.each`)
  (2) render `PromptPayPaymentButton` ของจริง (fake timers; mock `@stripe/react-stripe-js` — `retrievePaymentIntent`/`confirmPromptPayPayment` ได้ QR, server action `getPromptPayState` = `pending`,
      `checkCartInventory`, `renewPromptPaySession`, `onRecalculate` prop) กดแสดง QR (ข้อ e ผ่าน `available`) แล้ว:
      (a) เดินเวลา 14 วินาที → `checkCartInventory` 1 ครั้ง (ของ `showQr`) เท่านั้น; 15 วินาที → 2 ครั้ง; 45 วินาที → 4 ครั้ง (**ล้มบน develop** — ไม่มีการตรวจซ้ำ)
      (b) ตรวจซ้ำได้ `INSUFFICIENT_INVENTORY` + renew สำเร็จ → `promptpay-qr` หายภายใน tick นั้น, `renewPromptPaySession` 1 ครั้ง, `promptpay-payment-error-message` = `STOCK_CHECK_QR_CANCELED_MESSAGE`
          (อักษรไทย, ≠ `STOCK_CHECK_INSUFFICIENT_MESSAGE`); rerender ด้วย cart ที่มี `client_secret` ใหม่ → `confirmPromptPayPayment` ยังเป็น 1 ครั้ง (ไม่เปิด QR อัตโนมัติ); กดปุ่มอีกครั้ง → `showQr` ตรวจใหม่
      (c) ลำดับใน tick ตรวจ: `retrievePaymentIntent` ก่อน `checkCartInventory`; PI `succeeded` หรือ `processing` → `checkCartInventory` ไม่เพิ่ม, renew 0, `promptpay-awaiting-order` แสดง, ไม่มีข้อความ `STOCK_CHECK_*`
      (d) `blocked` + renew `already-paid` → `promptpay-awaiting-order`, ไม่มีข้อความ `STOCK_CHECK_*`; renew `error` + PI อ่านซ้ำ `succeeded` → รอ order เช่นกัน;
          renew `error` + PI `requires_action` → QR หาย + `STOCK_CHECK_INSUFFICIENT_MESSAGE`
      (e) `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED`/`PROMOTION_ENDED` → renew 1 ครั้ง **แล้ว** `onRecalculate(code)` 1 ครั้ง (ลำดับการเรียก), QR หาย
      (f) `unauthorized` → `router.push` ไป path ของกฎข้อ 31d, renew 0
      (g) ตรวจค้าง (promise ยังไม่ resolve) จนนับถอยหลังถึง 0 → `expire()` renew 1 ครั้ง; resolve ผล `blocked` ทีหลัง → renew รวมยังเป็น 1 (ข้อ 38i(5))
      (h) (ตาม Q-R59-6 = ก) `failed` 2 ครั้งติด → QR ยังอยู่ renew 0; ครั้งที่ 3 → renew 1 + `STOCK_CHECK_QR_FAILED_MESSAGE`; ลำดับ failed, available, failed, failed → renew 0
      (i) tick ที่ poll ได้ `paid` (complete) → ไม่ตรวจซ้ำใน tick นั้น
      test เดิมของ PAY-2/6/27/29/31 และ AC-316 (3) ผ่าน (รวม `src/core-112-payment-radio-renew.test.ts`)
- ☑ AC-320 (PAY-38c #798, กฎข้อ 38i) e2e ใหม่ `e2e/pay-38c-promptpay-recheck.spec.ts` (prod build + Stripe test mode — ในเครื่องเมื่อมี key ไม่งั้นรอ CI; สินค้า stock 1 ต่อ test แบบ AC-317):
  (ก) Given ลูกค้า A กดแสดง QR พร้อมเพย์แล้ว `promptpay-qr` แสดง (จำ PI id จาก `payment_collection.payment_sessions[0].data.id` ผ่าน Store API) When ลูกค้า B ซื้อชิ้นสุดท้ายจนได้ order (Store API ด้วย token ของ B)
      Then ภายใน 30 วินาที (หรือ `page.clock` เดินเวลา ≥ 15 วินาที) `promptpay-qr` 0 ตัว และ `promptpay-payment-error-message` = `STOCK_CHECK_QR_CANCELED_MESSAGE` (อักษรไทย);
      PI เดิมอ่านด้วย `stripeApi` สถานะ `canceled` และ `latest_charge` = null; `GET /v1/refunds?payment_intent=<id>` ว่าง; A ไม่มี order; รอต่ออีก 20 วินาทีไม่มี `promptpay-qr` (**ล้มบน develop** — QR ยังแสดง PI `requires_action`)
  (ข) race จ่ายพร้อมกับของหมด: Given QR ของ A แสดง แล้ว B ซื้อชิ้นสุดท้าย When `holdStockCheck(page, during)` จับการตรวจซ้ำครั้งถัดไป โดย `during` = admin ตั้ง `stocked_quantity` = 2
      (ขายได้ 1 เพราะ order ของ B จองไว้ 1 — แก้ถ้อยคำเดิม "stock กลับเป็น 1" ตาม review #798) แล้ว `authorizePromptPay` PI ของ A (ผลตรวจที่ส่งกลับ = `blocked` ที่อ่านก่อน during)
      Then ไม่มีข้อความ `STOCK_CHECK_*` ตลอด test, PI ของ A `succeeded` (ไม่ `canceled`), หน้าไปที่ `/order/<id>/confirmed`, refund ของ PI ว่าง
  (ค) regression: e2e พร้อมเพย์จ่ายปกติ (`payments.spec.ts`), QR หมดอายุ (`payments.spec.ts` ส่วน `clock` 10:01, `payments-promptpay-already-paid`, `pay-29-*`),
      ยอดเปลี่ยน (`pay-27-promptpay-amount-changed`) และไฟล์ที่แก้ตามข้อ 38i(9) ผ่าน; ข้อความ `expect`/step ไม่มี client secret หรืออีเมล (spec 07 กฎข้อ 30d4)

### Non-functional (รอบ 59)
- PAY-36/37: ไม่เพิ่ม request; ไม่สร้าง order/payment
- PAY-38: +1 request ต่อการกดจ่าย/เปิด QR (อ่านอย่างเดียว ไม่ lock ไม่จอง — idempotent); race ระหว่างตรวจกับตัดเงินยังมี (owner ยอมรับ) ตาข่ายคืนเงินเดิม (กฎข้อ 7);
  log ฝั่ง backend เมื่อ `available: false` ระดับ info พร้อม `cart_id` (ไม่มี PII) เพื่อดูความถี่
- PAY-38c: ต่อ QR ที่แสดงอยู่ +1 `retrievePaymentIntent` (Stripe.js) + 1 request ตรวจ ทุก 15 วินาที (≤ 40 ครั้งต่อ QR); ยกเลิก = 1 request สร้าง session ของ Medusa
  (guard ถือ lock key `cart_id` แบบ PAY-6); race ที่เหลือ: ลูกค้าจ่ายภายใน ≤ 15 วินาทีหลังของหมด หรือช่วง ms ระหว่าง guard กับ `paymentIntents.cancel` → ตาข่ายเดิม (กฎข้อ 7, 7A D)
  (r70: ช่วง ms ระหว่าง guard กับ `paymentIntents.cancel` ปิดด้วยกฎข้อ 44 — guard ยกเลิก PI เองใต้ lock; ข้อแรกยังใช้ตาข่ายเดิม)

### Test plan (รอบ 59)
| ระดับ | AC |
|---|---|
| unit Vitest | AC-306 (1)–(3), AC-307, AC-313, AC-316, AC-319 |
| integration http (`medusa-test-utils`) | AC-315, AC-318 (1) |
| unit jest + integration modules backend | AC-318 (2) |
| e2e prod build + qa | AC-306 (e2e), AC-314, AC-317 (Stripe), AC-320 (Stripe) |

TDD: ข้อที่เขียน "ล้มบน develop" ก่อน · regression: unit `src/cart-add-route.test.ts`, `src/core-27-add-to-cart-guard.test.ts`, `src/core-104-add-to-cart-return.test.ts`,
`src/core-29-active-cart.test.ts`, `src/lib/util/pdp-quantity-memo.test.ts`; e2e grep `add-product-button`, `add-to-cart-error`, `cart/add` ใน `e2e/`
(รวม `core-104-add-to-cart-return` (จำนวน PDP หลัง login — CORE-111), `core-30-login-return` — redirect ไป login จาก PDP)
· PAY-37 regression (ทุกทางที่เรียก `expireSession`): e2e `core-102-stale-jwt-401`, `core-29-restore-cart`, `core-14c-login-foreign-cart`, `core-14g-action-stale-jwt`,
`pay-29-place-order-session-expired`, `pay-29-promptpay-session-expired` (401 → login → กลับ review), `pay-12-cart-error-notice`, `pay-18-cart-error-notice-clear` (payment-return), `core-104-add-to-cart-return`;
unit `src/core-102-session-expired.test.ts`, `src/core-29-active-cart.test.ts`, `src/cart-add-route.test.ts`, `src/pay-22-payment-return.test.ts`, `src/login-pending-add.test.ts`
· PAY-38 regression (จ่ายปกติ + ทางคืนเงินเดิม — Stripe ในเครื่องเมื่อมี key ไม่งั้นรอ CI): `payments.spec.ts`, `payments-promptpay-race.spec.ts`, `payments-promptpay-already-paid.spec.ts`,
`payments-promptpay-fallback-cap.spec.ts`, `pay-14-stale-session`, `pay-17-stripe-error-thai`, `pay-19-promptpay-refunded-reload`, `pay-26-shared-stripe-customer`, `pay-27-promptpay-amount-changed`,
`pay-29-*`, `core-114-continue-after-remount`, `fs-22-refunded-notice` (แก้ตามกฎข้อ 38h), `fs-24-card-race-refund`, `pay-9-refunded-cart-repay`, `ev-29a-mixed-cart-checkout` (บัตร/พร้อมเพย์),
`core-76-place-order-outcome` (manual — ต้องไม่ถูกตรวจ); unit `src/core-112-payment-radio-renew.test.ts`, static AF-3c (`syncAffiliateBefore` ที่จุดเรียก) ผ่าน;
backend integration ไฟล์ของ AC-315 + `store-ownership.spec.ts` (ทีละไฟล์)
· PAY-38c regression (Stripe): ทุก e2e พร้อมเพย์ (ที่ grep `promptpay-qr`/`promptpay-panel` หรือใช้ `support/promptpay-race.ts`) ได้แก่ (`payments.spec.ts`, `payments-promptpay-*`, `pay-11-*`, `pay-15-*`, `pay-19-*`, `pay-26-*`,
`pay-27-*`, `pay-28-*`, `pay-29-*`, `sfui-19-button-size`, `group-buy-account-orders`, `ev-29a-*`) + ไฟล์ของ AC-317; unit AC-316, `src/core-112-payment-radio-renew.test.ts`

### Tasks (รอบ 59)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-36 | ☑ #786 — ข้อความเพิ่มลงตะกร้าล้ม: ระบบล้ม = "ลองใหม่" ไม่ใช่ "สินค้าหมด"/"ไม่พบสินค้า" (กฎข้อ 36) | `lib/data/cart.ts` (`addToCart`), `lib/data/customer.ts` (`addPendingToCart`), `modules/products/components/product-actions/index.tsx`, `app/[countryCode]/(main)/cart/add/route.ts`, ใหม่ `lib/util/add-to-cart-error.ts`, unit ใหม่ + แก้ `src/core-102-session-expired.test.ts`, `src/pay-32-completed-cart.test.tsx` (คาด throw → คาดผล), `src/cart-add-route.test.ts`, `e2e/sfui-21e-action-errors.spec.ts` | ~40 LOC + ~200 test | AC-306, AC-307 | PR เอกสารรอบ 59 | ✓ (PDP JS 500 + no-JS backend ล่ม ที่ 375/1280 + ยังไม่ login กดเพิ่มแล้วกลับมาจำนวนเดิม) |
| PAY-37 | ☑ #793 — session หมดตอนเพิ่มลงตะกร้า → login ใหม่แล้ว cookie cart = cart ที่ได้สินค้า: `expireSession` ล้าง cookie cart พร้อม JWT (กฎข้อ 37) | `lib/data/session.ts` (`expireSession` + comment `:16-19`), ใหม่ `src/pay-37-expire-session-cart.test.ts`, ใหม่ `e2e/pay-37-session-expired-cart-cookie.spec.ts` | ~5 LOC + ~220 test | AC-313, AC-314 | PR เอกสารรอบ 59 (ชุดที่ 2) | ✓ (ทำซ้ำ qa #786 E6 ด้วย fault proxy บน build ของ PR: line-items 401 ครั้งเดียว ทั้งมี/ไม่มี cart ก่อน ที่ 1280 + 375) |
| PAY-38a1 | ☑ #792 — (backend) route อ่านอย่างเดียว `GET /store/carts/:id/inventory-availability` เรียก `confirmVariantInventoryWorkflow` → `INSUFFICIENT_INVENTORY` (กฎข้อ 38a) | ใหม่ `apps/backend/src/api/store/carts/[id]/inventory-availability/route.ts`, ใหม่ `apps/backend/integration-tests/http/pay-38-inventory-availability.spec.ts` (ไม่แตะ `middlewares.ts`) | ~50 LOC + ~180 test | AC-315 | PR เอกสารรอบ 59 (ชุดที่ 2) | — |
| PAY-38a2 | ☑ #796 — (backend) route เดียวกันตรวจ `PROMOTION_ENDED` + cap/สิทธิ์ต่อคนของ flash แบบ dry-run (rollback) ก่อน inventory (กฎข้อ 38a2) | `apps/backend/src/workflows/hooks/flash-sale-reservation.ts` (แยก `flashCampaignsForCart` + ใหม่ `checkFlashSaleForCart`), `apps/backend/src/modules/flash_sale/service.ts` (`previewReserveForCart`), route ของ 38a1, integration http (ไฟล์ของ 38a1 — describe "flash") + integration modules flash_sale (เคส preview) | ~60 LOC + ~250 test | AC-318 | **PAY-38a1** | — |
| PAY-38b1 | ☑ #797 — (storefront) ตรวจก่อน `confirmPayment`/ก่อนเปิด QR + map ข้อความตามเหตุ (inventory/failed ใหม่, FLASH_*/PROMOTION_ENDED ใช้ `onRecalculate` เดิม) + `holdStockCheck` และแก้ e2e ทางคืนเงินเดิมให้ CI เขียว (กฎข้อ 38b–h) | ใหม่ `src/lib/data/cart-inventory.ts`, `src/lib/util/insufficient-inventory.ts` (ข้อความ), `modules/checkout/components/payment-button/index.tsx`, `modules/checkout/components/promptpay-payment/index.tsx`, `e2e/support/server-action.ts` (`holdStockCheck`), e2e ตามกฎข้อ 38h (`fs-22-refunded-notice`, `pay-9-refunded-cart-repay`, `fs-38-cart-reprice-retry`, `fs-28-flash-ended` + ที่ grep เพิ่ม), ใหม่ `src/pay-38-stock-check-before-charge.test.tsx` | ~80 LOC + ~300 test/e2e ที่แก้ | AC-316 | **PAY-38a2** (ใช้ code ครบของ route) | — (qa ทำที่ 38b2) |
| PAY-38b2 | ☑ #799 — (e2e) ฉากสต็อก/flash cap/สิทธิ์ต่อคนหมดระหว่างขั้น review ทั้งบัตรและพร้อมเพย์ — ไม่มี charge/refund + จ่ายปกติผ่าน (AC-317) | ใหม่ `e2e/pay-38-stock-check-before-charge.spec.ts` | ~250 test | AC-317 | **PAY-38b1** | ✓ (บัตร + พร้อมเพย์ ที่ 1280/375: ข้อความไทยตามเหตุ, ไม่มีรายการตัด/คืนใน Stripe, flash คิดราคาใหม่แล้วจ่ายได้) |
| PAY-38c | ☑ #798 — (storefront) ตรวจซ้ำทุก 15 วินาทีระหว่างแสดง QR พร้อมเพย์ → ไม่พอ: ซ่อน QR + ยกเลิก PI ผ่าน `renewPromptPayQr` เดิม (guard PAY-6) + ข้อความไทยตามเหตุ; PI จ่ายแล้ว/ยกเลิกไม่ได้เพราะจ่ายแล้ว → รอ order (กฎข้อ 38i) | `modules/checkout/components/promptpay-payment/index.tsx`, `src/lib/util/payment-session.ts` (ค่าคงที่ + ฟังก์ชัน pure), `src/lib/util/insufficient-inventory.ts` (2 ข้อความ), ใหม่ `src/pay-38c-promptpay-recheck.test.tsx`, ใหม่ `e2e/pay-38c-promptpay-recheck.spec.ts`, e2e เดิมตามกฎข้อ 38i(9); unit เดิมที่ render `PromptPayPaymentButton` ด้วย fake timers อาจต้องเพิ่ม mock `retrievePaymentIntent`/`checkCartInventory`: `src/pay-27b-promptpay-guards.test.ts`, `src/pay-29-session-expired-ui.test.ts` (review #794) | ~100 LOC + ~350 test/e2e | AC-319, AC-320 | **PAY-38b1** (`checkCartInventory`, prop `onRecalculate`, `holdStockCheck`, ไฟล์ `promptpay-payment` เดียวกัน) · ข้อ 38i(6) ตามคำตอบ Q-R59-6 | ✓ (พร้อมเพย์ที่ 1280/375: QR หายพร้อมข้อความไทยเมื่อลูกค้าอื่นซื้อชิ้นสุดท้าย, PI `canceled` ไม่มีรายการตัด/คืนใน Stripe, จ่ายปกติ/QR หมดอายุ/ยอดเปลี่ยนยังทำงาน) |
| ~~PAY-35a/35b~~ | ✕ owner 2026-12-08 Q-R59-1 = ไม่แก้ (ดู Out of scope) | — | — | — | — | — |

PAY-38a1 → PAY-38a2 → PAY-38b1 → PAY-38b2 (ทีละตัว — route ไฟล์เดียวกัน, b1 ต้องแก้ e2e คืนเงินเดิมพร้อมกับการเปลี่ยนพฤติกรรมไม่งั้น CI แดง) ·
PAY-38b1 → PAY-38c (แก้ `promptpay-payment/index.tsx` ต่อจาก b1); PAY-38c ∥ PAY-38b2 (b2 แตะแค่ไฟล์ e2e ใหม่ของตัวเอง — ตัวที่ merge ทีหลัง sync แล้วรัน AC-317 (ข)(ค)(จ) + AC-320 ซ้ำ) ·
`flash-sale-reservation.ts`/`flash_sale/service.ts` (38a2) ไม่มี PR เปิดที่แตะ · PAY-38b1 ไม่แตะ `lib/data/cart.ts` (PAY-36 #786, EV-30 #782); ไฟล์ checkout `payment-button`/`promptpay-payment` ไม่มี PR เปิดที่แตะบน `a0814cf7`
(builder เช็ก `gh pr diff` ของ #782/#786 ก่อนเริ่ม — ถ้าชนให้ตัวหลัง sync) · EV-29b (`e2e/support/mixed-cart.ts`) ไม่ชน ·
PAY-36 ∥ ทุกตัวของรอบ 59 · PAY-37 ∥ ทุกตัว — ไม่ชนไฟล์กับ PAY-36 #786 (`cart.ts`, `customer.ts`, `product-actions`) และ EV-30 #782 (`cart.ts`) แต่ AC-313 (2) เรียก `addToCart`
ซึ่ง PAY-36 เปลี่ยนเป็นคืน `ActionResult` (ทาง 401 ยัง throw redirect เหมือนเดิม) → ตัวที่ merge ทีหลัง sync แล้วรัน AC-313 + AC-306 ซ้ำ · evidence `docs/evidence/r59/<TASK>/`

### Open questions (รอบ 59)
- (Q-R59-1 ตอบแล้ว = ไม่แก้)
- ~~Q-R59-4~~ **ตัดสินแล้ว (owner 2026-12-08) = ก** → ADR-047 accepted: route อ่านอย่างเดียวที่เรียก `confirmVariantInventoryWorkflow` ของ Medusa (ไม่ใช่ storefront เทียบ `inventory_quantity` เอง)
- ~~Q-R59-5~~ **ตัดสินแล้ว (owner 2026-12-08) = ข** → ตรวจ cap/สิทธิ์ต่อคนของ flash (+ `PROMOTION_ENDED`) ใน route เดียวกัน ด้วยโค้ดเดิมของ validate hook แบบ dry-run (กฎข้อ 38a2, PAY-38a2)
- ~~ตรวจไม่ได้ (5xx/network)~~ **owner ยืนยัน 2026-12-08**: ไม่ตัดเงิน ให้ลองใหม่ (`STOCK_CHECK_FAILED_MESSAGE`)
- ~~**Q-R59-6 (PAY-38c, กฎข้อ 38i(6))**~~ **ตอบแล้ว = ก (owner 2026-12-08)** ตรวจซ้ำระหว่างแสดง QR แล้วตรวจไม่ได้ (backend 5xx/network) — QR เปิดอยู่แล้ว ต่างจากคำตัดสินเดิมที่ยังไม่เปิด QR
  ข้อสังเกต: การยกเลิก PI ก็ผ่าน backend — ถ้า backend ล่มจริง ยกเลิกไม่ได้ ทำได้แค่ซ่อน QR
  - ก (แนะนำ) ล้มติดกัน 3 ครั้ง (~45 วินาที) → ซ่อน QR + พยายามยกเลิก PI + `STOCK_CHECK_QR_FAILED_MESSAGE`; ล้มครั้งเดียว (restart/deploy สั้นๆ) ไม่ขัดลูกค้าที่กำลังสแกน
    — ตรงหลัก "ตรวจไม่ได้ = ไม่ตัดเงิน" โดยไม่ไวเกินไป
  - ข คง QR ไว้เสมอเมื่อตรวจล้ม (ตรวจรอบถัดไป) — ไม่ขัดลูกค้าเลย แต่ถ้าของหมดระหว่าง backend ล่ม ลูกค้าจ่ายแล้วได้คืนเงินพร้อมเพย์แบบ `requires_action`
  - ค ยกเลิกทันทีเมื่อล้มครั้งแรก — ปลอดภัยสุดแต่ QR หายง่ายเมื่อ network สะดุด

## Follow-up r65 — race ที่เหลือของการตรวจก่อนตัดเงิน (PAY-38) และ poll พร้อมเพย์ (2026-12-22 — owner "ทำทั้งหมดเลย")
Status: accepted (owner 2026-12-22 — ผ่าน session หลัก) · ตรวจบน develop `f353ac08` · ต่อจากกฎข้อ 38 · AC-485–486
Goal (owner's words — ผ่าน session หลัก): คัด backlog เก่าที่ยังจริงบน develop ตั้งเป็น task follow-up
ที่มา: ROADMAP backlog "ปิดรอบ 59" (review #796 — PAY-38a2 ข้อ (1)(2) + ข้อเสนอ planner; review #798 — PAY-38c tick หลัง await) และ "ปิดรอบ 56" (review #715 nit 2/3 — PAY-29)
Out of scope: `CARD_PAID` ไม่รวม `processing` (review #797 — วิธีจ่ายที่ใช้จริงคือบัตร/พร้อมเพย์ คงใน backlog) · race ตรวจ-ตัดเงินที่ owner ยอมรับแล้ว (Non-functional รอบ 59)

### สาเหตุ (ตรวจบน develop `f353ac08`)
- PAY-N1 (backend): `api/store/carts/[id]/inventory-availability/route.ts:99-117` เรียก `checkFlashSaleForCart` (`workflows/hooks/flash-sale-reservation.ts:144-151`) แม้ cart **กำลัง complete**
  (มีแถว `flash_sale_reservation` ของ cart ที่ `released_at IS NULL`) → (1) preview นับ usage/`units_sold` ของ cart ซ้ำกับที่จองแล้ว → ได้ `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED` ผิด
  หรือชน unique → `invalid_data` ที่ `isInsufficientInventory` (`route.ts:33-39`) map เป็น `INSUFFICIENT_INVENTORY` ทั้งที่ไม่ได้มาจากสต็อก; (2) ลำดับ lock ของ preview (usage → config → reservation)
  สวนกับ `releaseCartReservations_` (`modules/flash_sale/service.ts:179-193` reservation ก่อน) → deadlock โอกาสต่ำ
- PAY-N2 (storefront `modules/checkout/components/promptpay-payment/index.tsx`): `setInterval` ของ poll (`:457-505`) เป็น async — รอบก่อนที่ `await getPromptPayState` ค้าง (`:470`)
  กลับมาหลังรอบถัดไปเรียก `leaveExpiredSession` แล้ว ยังเรียก `finish()` (ไม่เช็ก `sessionLost.current` หลัง await) → push ซ้ำ; นับถอยหลัง (`:443-454`) เรียก `expire()` หลัง `sessionLost`
  → renew QR ทั้งที่กำลังออกไปหน้า login; `recheckTick.current` อ่านหลัง await (`:488-489`) → poll ที่ซ้อนกันตรวจซ้ำได้

### What Medusa already gives us (r65 — spec 06)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| อ่าน reservation ของ cart | `listFlashSaleReservations` ที่ `MedusaService` สร้างจาก model `FlashSaleReservation` (module ของเรา) | ใช้ตามเดิม |
| ตรวจสต็อก | `confirmVariantInventoryWorkflow` (เดิม — ADR-047) | ใช้ตามเดิม |
| poll/QR พร้อมเพย์ | — (component ของเรา PAY-2/PAY-38c) | แก้ของเรา |

### Data model / Workflows / API routes
none (พฤติกรรมภายใน route เดิม `GET /store/carts/:id/inventory-availability` — response shape เดิม)

### Business rules (r65 — spec 06)
39. (PAY-N1) route `inventory-availability`:
    - 39a ก่อนเรียก `checkFlashSaleForCart` อ่าน reservation ของ cart (`released_at` null, ไม่ถูกลบ) — มีอย่างน้อย 1 แถว = cart กำลัง complete → **ข้ามด่าน flash** (ทาง complete ตัดสินเอง)
      แล้วตรวจ `assertPromotionsActive` + inventory ตามเดิม; ไม่มีแถว → ลำดับเดิมของกฎ 38a2; ไม่แตะลำดับ lock/SQL ของ `reserveForCart_`/`releaseCartReservations_`
    - 39b map `type` `invalid_data` → `INSUFFICIENT_INVENTORY` **เฉพาะ error จาก `confirmVariantInventoryWorkflow`**; `invalid_data` จาก `assertPromotionsActive`/`checkFlashSaleForCart` → ส่งต่อ error handler
      (5xx → storefront "ตรวจไม่ได้" ไม่ตัดเงิน — owner 2026-12-08); `PROMOTION_ENDED`/`FLASH_*` และ `not_allowed`+`insufficient_inventory` ตามเดิม
    - 39c race ที่เหลือ: reservation ถูกสร้างหลังอ่าน 39a แต่ก่อน preview (ช่วง ms) → พฤติกรรมเดิมของรอบ 59 (fail-safe — ยอมรับ)
40. (PAY-N2) poll/นับถอยหลังของ `PromptPayPaymentButton`:
    - 40a หลัง `await getPromptPayState` ถ้า `sessionLost.current` → ล้าง interval แล้วจบรอบ (ไม่ `finish`/`stopRefunded`/recheck) — `leaveExpiredSession` ถูกเรียก ≤ 1 ครั้งต่อ mount (เดิม)
    - 40b นับถอยหลังถึง 0 ขณะ `sessionLost.current` → ไม่เรียก `expire()` (ไม่ renew QR)
    - 40c ค่า tick ที่ใช้ตัดสิน `promptPayRecheckDue` เป็นค่าที่จับไว้ก่อน `await` ของรอบนั้น (ไม่อ่าน `recheckTick.current` หลัง await)

### Acceptance criteria (r65 — spec 06)
- ☑ #979 AC-485 (PAY-N1, กฎข้อ 39) (1) integration http ไฟล์เดิม `integration-tests/http/pay-38-inventory-availability.spec.ts` (describe "flash"): แคมเปญ `total_cap` 1, cart ของ A 1 หน่วยราคา flash
  แล้วจองผ่าน service `reserveForCart` ของ cart นั้น (จำลองกำลัง complete) → `GET …/inventory-availability` = 200 `{ available: true }` (**ล้มบน develop** — ได้ `available: false` `FLASH_SOLD_OUT`; ถ้า cap > 1 จะชน unique `(cart_id, campaign_id)` → `INSUFFICIENT_INVENTORY` — builder ใส่ทั้งสองเคส)
  และ `units_sold`/usage ไม่เปลี่ยนหลังเรียก; `releaseCartReservations(cart_id)` แล้ว cart ของ B (cap เต็มจาก order อื่น) ยังได้ `FLASH_SOLD_OUT` (ด่าน flash ยังทำงานเมื่อไม่มี reservation);
  (2) unit jest ของ route/ helper ที่ export (เช่น `unavailableCode(error, stage)`): `{ type: "invalid_data" }` จากด่าน flash/promotion → `undefined` (ส่งต่อ), จาก inventory → `INSUFFICIENT_INVENTORY`,
  `FLASH_SOLD_OUT` จากด่าน flash → `FLASH_SOLD_OUT` (**ล้มบน develop** ข้อแรก); (3) regression: AC-315, AC-318 (ไฟล์เดิม) และ integration modules `preview-reserve.spec.ts` ผ่าน
- ☑ #975 AC-486 (PAY-N2, กฎข้อ 40) unit Vitest (fake timers — ต่อใน `src/pay-29-session-expired-ui.test.ts` หรือไฟล์ใหม่ `src/pay-n2-promptpay-poll-race.test.tsx`; render `PromptPayPaymentButton` ของจริง):
  (1) `getPromptPayState` ครั้งแรกค้าง (deferred), ครั้งที่สองได้ `"unauthorized"` → `router.push` 1 ครั้ง; แล้ว resolve ครั้งแรกเป็นสถานะที่ทำให้ `complete` → `placeOrder`/action ของ finish **ไม่ถูกเรียก**
  และ `router.push` ยัง 1 ครั้ง (**ล้มบน develop**); (2) QR แสดง → session หลุด (`unauthorized`) → เลื่อนเวลาเกิน deadline → `renewPromptPayQr`/action สร้าง session ไม่ถูกเรียก (**ล้มบน develop**);
  (3) poll ซ้อน (รอบแรกค้างข้ามรอบที่ N) → `checkCartInventory` ถูกเรียกไม่เกิน 1 ครั้งต่อ tick ที่หาร `PROMPTPAY_STOCK_RECHECK_EVERY` ลงตัว;
  (4) regression: unit `src/pay-38c-promptpay-recheck.test.tsx`, `src/pay-27b-promptpay-guards.test.ts`, `src/pay-29-session-expired-ui.test.ts` เดิม + e2e พร้อมเพย์ทั้งชุด (CI — รายการ PAY-38c regression รอบ 59)

### Non-functional (r65 — spec 06)
- PAY-N1: +1 query อ่านอย่างเดียวต่อการตรวจ (ใช้ unique index `(cart_id, campaign_id) WHERE deleted_at IS NULL` เดิม — ไม่เพิ่ม migration); cart ที่กำลัง complete ลด query ของ preview ลง
- PAY-N2: ไม่เพิ่ม request

### Test plan (r65 — spec 06)
| ระดับ | AC |
|---|---|
| integration http (ทีละไฟล์) | AC-485 (1) |
| unit jest backend | AC-485 (2) |
| unit Vitest storefront | AC-486 (1)–(3) |
| regression (CI) | AC-485 (3), AC-486 (4) |

### Tasks (r65 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N1 | ☑ #979 (backend) ตรวจก่อนตัดเงิน: ข้ามด่าน flash เมื่อ cart มี reservation อยู่ (กำลัง complete) + map `invalid_data` เฉพาะจาก inventory (กฎข้อ 39) | `apps/backend/src/api/store/carts/[id]/inventory-availability/route.ts`, `apps/backend/src/workflows/hooks/flash-sale-reservation.ts` (`checkFlashSaleForCart`), `integration-tests/http/pay-38-inventory-availability.spec.ts`, unit ใหม่ | ~25 LOC + ~150 test | AC-485 | PR เอกสาร r65 | — |
| PAY-N2 | ☑ #975 (storefront) poll/นับถอยหลังพร้อมเพย์หยุดเมื่อ session หลุดระหว่าง await + tick จับก่อน await (กฎข้อ 40) | `apps/storefront/src/modules/checkout/components/promptpay-payment/index.tsx`, unit (ไฟล์เดิมหรือใหม่) | ~10 LOC + ~200 test | AC-486 | PR เอกสาร r65 | — (ไม่เปลี่ยน UI ปกติ; regression e2e ใน CI) |

∥ กัน (คนละ app) และ ∥ ทุก task ของ r65 · ทั้งสองอยู่ใน closure ของ `refund_email` (กฎ 33 spec 07) → CI รัน pay-19 ·
**ชนไฟล์ (PAY-N1)**: `integration-tests/http/pay-38-inventory-availability.spec.ts` ถูกแก้บน `feature/xendit-payout` (`installPlainHttpErrors` ใน `beforeAll` — helper http-error) —
test ใหม่ของ PAY-N1 อ่าน error ของ axios ได้เฉพาะ `e.response.status`/`e.response.data` (ให้เข้ากับ interceptor หลัง feature merge; ห้ามพึ่ง field อื่นของ error) ตอน merge feature → develop เก็บทั้งสองฝั่ง ·
PAY-N2: ไม่มี PR/branch อื่นแตะ `promptpay-payment/index.tsx` ณ `f353ac08` ·
evidence ผล test `docs/evidence/r65/<TASK>-tests.txt`

### Open questions (r65 — spec 06)
none

## Follow-up r66 — test ของ PAY-N1/PAY-N2 ที่ยังไม่พิสูจน์กิ่งที่อ้าง (2026-12-23 — owner "ทำทั้งหมดเลย แบ่ง branch และลำดับให้ดีเหมือนเดิม")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `144b2d6e` · ต่อจากกฎข้อ 40 · AC-496
ที่มา: review #975 (PAY-N2 — `it.each(["refunded", "failed"])` ใน `src/pay-n2-promptpay-poll-race.test.tsx:147-160` ผ่านบนโค้ดก่อน PAY-N2 ด้วย:
เคสเริ่มจากสถานะแสดง QR ซึ่ง `completeFallback` = false (`promptpay-payment/index.tsx:116`; ตั้งเป็น true ที่เดียวใน `awaitOrder` `:203-208`) → poll ที่ได้ `"refunded"`
ได้ `promptPayPollAction("refunded", false)` = `"wait"` (`lib/util/payment-session.ts:203`) กิ่ง `stopRefunded` (`:171-177`, เรียกที่ `:487-489`) ไปไม่ถึงไม่ว่ามี guard กฎ 40a หรือไม่
→ เคสนี้ไม่พิสูจน์กฎ 40a ท่อน "ไม่ `stopRefunded`" (assert `router.refresh` ไม่ถูกเรียก — `:176` — มีอยู่แล้ว แต่ไม่มีทางล้ม); แก้ตาม review #992 · review #979 (PAY-N1 — test (ฉ) `integration-tests/http/pay-38-inventory-availability.spec.ts:431-446`
ตรวจ cart ของ B เฉพาะหลัง release; ไม่ได้ยืนยันว่าระหว่างที่ cart ของ A ถือ reservation ด่าน flash ของ cart **อื่น** ยังทำงาน — การข้ามต้องเป็นต่อ cart)
Out of scope: เปลี่ยนโค้ดแอป (test-only)

### What Medusa already gives us / Data model / Workflows / API routes
none (test-only)

### Business rules (r66 — spec 06)
41. (PAY-N3 — test-only) (a) test ของกฎ 40a ท่อน "ไม่ `stopRefunded`" ต้องเริ่มจากสถานะรอ order ในโหมดทางสำรอง (`completeFallback` = true — ผ่าน `awaitOrder()`)
        เพราะนอกโหมดนี้ poll ได้ `"refunded"` แล้วเป็น `"wait"` เสมอ: รอบที่ค้างกลับมาเป็น `"refunded"` หลัง session หลุด → ไม่มี `promptpay-refunded`/`promptpay-go-to-cart` และ `router.refresh`
        ไม่ถูกเรียก (ไม่ assert `promptpay-qr` — สถานะนี้ไม่มี QR); test ต้องล้มเมื่อถอด guard กฎ 40a; (b) test ของกฎ 39a ต้องยืนยันว่าการข้ามด่าน flash ผูกกับ cart ที่มี reservation เท่านั้น — cart อื่นของแคมเปญเดียวกันยังได้ `FLASH_SOLD_OUT` ระหว่างนั้น

### Acceptance criteria (r66 — spec 06)
- ☑ #996 AC-496 (PAY-N3, กฎข้อ 41) (1) Vitest `src/pay-n2-promptpay-poll-race.test.tsx`: แยกเคส `refunded` ออกจาก `it.each` เป็น test ใหม่ที่เข้าสถานะรอ order ผ่าน `awaitOrder()` —
  ทางที่แนะนำ: render ด้วย payment session `status: "authorized"` (`alreadyAuthorized` — `:139`) แล้วกดปุ่ม → `showQr` เรียก `awaitOrder()` (`:310-312`); หรือ QR หมดอายุแล้ว
  `renewPromptPaySession` ได้ `PAYMENT_ALREADY_COMPLETED` (`expire` `:233-236`) — **ห้ามใช้ทาง `expire()` ที่ PI ชำระแล้ว** (`:226-228` ตั้งแค่ `setAwaitingOrder(true)` ไม่ตั้ง `completeFallback`);
  `placeOrder` ของ `finish()` ตอบแบบไม่จบ (เช่น `{ kind: "processing" }` ของ `beforeEach`) แล้ว `getPromptPayState` รอบแรกค้าง (deferred) รอบสองได้ `"unauthorized"` → `router.push` 1 ครั้ง →
  resolve รอบแรกเป็น `"refunded"` → `promptpay-refunded` และ `promptpay-go-to-cart` = null, `router.refresh` ไม่ถูกเรียก, `router.push` ยัง 1 ครั้ง (ไม่ assert `promptpay-qr`/ข้อความ error —
  `finish()` ตั้งข้อความรอ order เอง); เคส `failed` ใน `it.each` เดิมคงไว้ไม่แก้;
  **mutant ในเครื่อง** (ไม่ commit): ลบ `if (sessionLost.current) { … }` หลัง await ของ poll (`promptpay-payment/index.tsx:475-478` — กฎ 40a) → test ใหม่ **ล้ม** (`promptpay-refunded` แสดง/`refresh` ถูกเรียก)
  และเคส refunded เดิม (จากสถานะ QR) ผ่านทั้งที่มี mutant (แสดงว่าเดิมไม่พิสูจน์) — บันทึกผลทั้งสองใน `docs/evidence/r66/PAY-N3-tests.txt`;
  (2) integration `pay-38-inventory-availability.spec.ts` test (ฉ): หลัง `reserveFor(cartId, campaignId)` และก่อน `releaseCartReservations` เพิ่ม `check(otherCartId, other)` = `blocked("FLASH_SOLD_OUT")`
  และ `flashState` ไม่เปลี่ยน; assertion เดิมของ (ฉ)/(ช) ไม่แก้ค่าที่คาด; อ่าน error ของ axios เฉพาะ `e.response.status`/`data` (ไฟล์นี้ติดตั้ง helper http-error บน feature — แบบ PAY-N1);
  (3) regression: AC-485, AC-486 ผ่าน (CI)

### Test plan (r66 — spec 06)
unit Vitest: AC-496 (1) (+ mutant ในเครื่อง) · integration http ทีละไฟล์: AC-496 (2)

### Tasks (r66 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N3 | ☑ #996 (test-only) PAY-N2 เคส refunded เริ่มจากสถานะรอ order (`awaitOrder` — `completeFallback` = true) ให้พิสูจน์กิ่ง `stopRefunded` + mutant + PAY-N1 (ฉ) ยืนยัน cart อื่นยังถูกด่าน flash ระหว่าง A ถือ reservation (กฎข้อ 41) | `apps/storefront/src/pay-n2-promptpay-poll-race.test.tsx`, `apps/backend/integration-tests/http/pay-38-inventory-availability.spec.ts` | ~0 + ~30 test | AC-496 | PR เอกสาร r66 | — |

∥ ทุก task r66 (ไม่มีไฟล์ร่วม) · อยู่ใน closure `refund_email` (กฎ 33 spec 07 — `tools/ci/classify-changes.sh:61-75`) → CI รัน pay-19 ·
task r66 อื่นที่อยู่ใน closure เดียวกัน (CI รัน pay-19 ด้วย): OPS-N4 (`e2e/support/medusa.ts` `:55`), CORE-N6 (`modules/cart/*`, `modules/checkout/*`), CORE-N5 (`src/lib/hooks/*`),
CORE-N7 (`src/lib/util/pagination.ts`), SFUI-N3 (`src/lib/data/cookies.ts`) — `src/lib/*` อยู่ใน closure ทั้งหมด (`:72`) · ชนไฟล์ `pay-38-inventory-availability.spec.ts` กับ feature (helper http-error) — ตอน merge feature → develop เก็บทั้งสองฝั่ง ·
evidence `docs/evidence/r66/PAY-N3-tests.txt`

### Open questions (r66 — spec 06)
none

## Follow-up r67 — test กฎ 40a ของทาง `expire()` ที่ PI ชำระแล้ว (2026-12-23 — owner "เปิด r67 ทำทั้งหมด")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `e5e553b9` · ต่อจากกฎข้อ 41 · AC-506
ที่มา: review #996 (PAY-N3) — ทาง `expire()` ที่ PI ชำระแล้ว (`promptpay-payment/index.tsx:225-229` ตั้ง `setAwaitingOrder(true)` โดย `completeFallback` ยัง false) ยังไม่มี test ของกฎ 40a;
`it.each(["failed"])` ใน `src/pay-n2-promptpay-poll-race.test.tsx:183` เหลือเคสเดียว · ตรวจเพิ่ม: สถานะนี้ poll ได้ `"paid"` → `promptPayPollAction("paid", false)` = `"complete"`
(`lib/util/payment-session.ts:197-205`) → `finish()` (`:485-486`) จึงมีผลที่มองเห็นได้ (ต่างจาก `"refunded"` ที่เป็น `"wait"`) และ `leaveExpiredSession` ของสถานะนี้อ่าน PI ได้ `succeeded`
→ ไปหน้า login แบบ `payment_received` (`:212-219`) ซึ่ง test เดิมยังไม่ครอบ
Out of scope: เปลี่ยนโค้ดแอป (test-only)

### What Medusa already gives us / Data model / Workflows / API routes
none (test-only)

### Business rules (r67 — spec 06)
42. (PAY-N4 — test-only) test ของกฎ 40a ต้องครอบสถานะรอ order ที่เข้าจาก `expire()` เมื่อ PI ชำระแล้ว (ไม่ใช่ `awaitOrder()` — `completeFallback` = false): poll ที่ค้างกลับมาเป็น `"paid"`
    หลัง session หลุด → ไม่เรียก `placeOrder` ของ `finish()`, กลับมาเป็น `"failed"` → ไม่ซ่อนสถานะรอ order/ไม่ตั้ง error; `router.push` ครั้งเดียวไปหน้า login แบบ `payment_received`
    (ไม่มี `notice=session_expired`); test ต้องล้มเมื่อถอด guard กฎ 40a · เคส `failed` เดิมจากสถานะ QR เขียนเป็น `it` ธรรมดา (ไม่ใช่ `it.each` เคสเดียว) ข้อความ/assert เดิม

### Acceptance criteria (r67 — spec 06)
- ☑ #1010 AC-506 (PAY-N4, กฎข้อ 42) Vitest `src/pay-n2-promptpay-poll-race.test.tsx`: helper ใหม่เข้าสถานะ "รอ order ผ่าน expire()" — QR แสดง → `retrievePaymentIntent` ได้ `succeeded` →
  เลื่อนเวลาเกิน deadline ของ QR → `promptpay-awaiting-order` แสดง, `placeOrder` ไม่ถูกเรียก, `renewPromptPaySession` ไม่ถูกเรียก; จากนั้น (1) `getPromptPayState` รอบแรกค้าง (deferred)
  รอบสองได้ `"unauthorized"` → `router.push` 1 ครั้งด้วย `unauthorizedLoginPath("th", true)` → resolve รอบแรกเป็น `"paid"` → `placeOrder` ไม่ถูกเรียก, `router.push` ยัง 1 ครั้ง;
  (2) แบบเดียวกันแต่ resolve เป็น `"failed"` → `promptpay-awaiting-order` ยังแสดง และไม่มีข้อความ `PROMPTPAY_CONFIRM_FAILED`; (3) เคส `failed` เดิม (`:183`) เป็น `it` ธรรมดา ผ่านเหมือนเดิม;
  **mutant ในเครื่อง** (ไม่ commit): ลบ `if (sessionLost.current) { … }` หลัง await ของ poll (`promptpay-payment/index.tsx:474-478`) → (1) และ (2) **ล้ม** — บันทึกผลใน `docs/evidence/r67/PAY-N4-tests.txt`;
  (4) regression: test อื่นในไฟล์ + `pay-38c-promptpay-recheck`, `pay-27b-promptpay-guards`, `pay-29-session-expired-ui` ผ่าน

### Test plan (r67 — spec 06)
unit Vitest: AC-506 (+ mutant ในเครื่อง)

### Tasks (r67 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N4 | ☑ #1010 (test-only) กฎ 40a ของสถานะรอ order จาก `expire()` ที่ PI ชำระแล้ว (late `paid`/`failed`) + mutant + `it.each` เคสเดียว → `it` (กฎข้อ 42) | `apps/storefront/src/pay-n2-promptpay-poll-race.test.tsx` | ~0 + ~60 test | AC-506 | PR เอกสาร r67 | — |

∥ ทุก task r67 (ไม่มีไฟล์ร่วม — OPS-N5 แตะ test พร้อมเพย์คนละไฟล์) · อยู่ใน closure `refund_email` (`src/*promptpay*` — กฎ 33 spec 07) → CI รัน pay-19 ·
evidence `docs/evidence/r67/PAY-N4-tests.txt`

follow-up (owner 2026-12-23 บันทึกไว้ → **r68 PAY-N5** — หัวข้อ "Follow-up r68"):
- (review #1016) `apps/storefront/src/pay-32-completed-cart.test.tsx:303` assert ว่า HTML ไม่มี `checkout-button` **ผ่านเสมอ** เพราะ fixture `COMPLETED` (`:63`) ไม่มี `region`
  (ตาม review: ไม่มี region ปุ่มไม่ render อยู่แล้วไม่ว่า cart จะ completed หรือไม่ — builder ยืนยันด้วย mutant) → ใส่ `region` ใน fixture ที่เคสนั้นใช้ + self-check ว่าเคส cart ไม่ completed ที่มี `region` เดียวกัน**มี** `checkout-button`
  (test ของ PAY-32 กฎข้อ 34; ไฟล์เดียวกับที่ OPS-N5 แตะ — OPS-N5 merge แล้ว #1016 ใน train #1018 → ทำได้เมื่อ owner สั่ง)

### Open questions (r67 — spec 06)
none

## Follow-up r68 — test "ไม่มีปุ่มชำระเงิน" ของ /cart ที่ cart complete แล้วต้องล้มได้ (2026-12-23 — owner "ทำรอบ r68 ต่อเลย")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `5917bca8` · ต่อจากกฎข้อ 42 · AC-542 (ช่วง r68 = AC-540–546 — ดู spec 01/09)
ที่มา: review #1016 (follow-up ท้าย Tasks r67 ข้างบน)
Out of scope: เปลี่ยนโค้ดแอป (test-only)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `5917bca8`)
`src/pay-32-completed-cart.test.tsx:322` `expect(html).not.toContain('data-testid="checkout-button"')` ของ describe "หน้า /cart เมื่อ cart ของ cookie complete แล้ว (กฎข้อ 34c)" ใช้ fixture
`COMPLETED` (`:69` — `{ id, region_id, metadata, completed_at }` ไม่มี `region`) · `src/modules/cart/templates/index.tsx:70-74` render `Summary` (stub ที่มี testid `checkout-button` — `:288-290`)
เฉพาะเมื่อ `cart && cart.region` → ถ้าหน้า /cart ถือ cart ที่ complete เป็น cart ปกติ (เช่น `cart/page.tsx:32` กลายเป็น `const cart = read`) ปุ่มก็ยังไม่ render → assert ผ่านเสมอ

### What Medusa already gives us / Data model / Workflows / API routes
none (test-only)

### Business rules (r68 — spec 06)
43. (PAY-N5 — test-only) test ของกฎ 34c ท่อน "ไม่มีปุ่มชำระเงิน" ต้องล้มเมื่อหน้า /cart ถือ cart ที่ complete แล้วเป็น cart ปกติ: fixture ของเคสนั้นมี `region` (เช่น `{ id: "reg_th", currency_code: "thb" }`)
    และ `items` ที่ทำให้ `Summary` render ได้; มี self-check ในไฟล์เดียวกันว่า fixture เดียวกันที่ `completed_at: null` **มี** `checkout-button` (พิสูจน์ว่า stub ถึงจุด render จริง);
    stub เพิ่มได้เฉพาะ component ที่ render ไม่ได้ใน `renderToStaticMarkup` ของ test (เช่น `FlashCodeNotice`/`FlashEndedRefresh` ถ้าจำเป็น) — ห้าม stub `CartTemplate`; assert อื่นของเคสเดิมคงเดิม

### Acceptance criteria (r68 — spec 06)
- ☑ #1027 AC-542 (PAY-N5, กฎข้อ 43) Vitest `src/pay-32-completed-cart.test.tsx` describe กฎข้อ 34c: (1) เคส "render แบบไม่มี cart + notice…" ใช้ fixture ที่มี `region` และผ่าน assert เดิมทั้งหมด;
  (2) test ใหม่ (self-check): fixture เดียวกันแต่ `completed_at: null` → HTML มี `data-testid="checkout-button"` และไม่มี `cart-completed-notice`;
  (3) red ก่อนแก้: test (2) ที่ใช้ fixture เดิม (`COMPLETED` ไม่มี `region` + `completed_at: null`) **ล้ม** (ไม่มี `checkout-button` — ยืนยันว่า assert เดิมไม่มีทางล้ม) และผ่านหลังใส่ `region` —
  บันทึกทั้งสองผลใน `docs/evidence/r68/PAY-N5-tests.txt` (mutant ที่แก้หน้า /cart ให้ถือ cart ที่ complete เป็น cart ปกติจะล้มที่ assert notice ก่อนถึงบรรทัดปุ่ม จึงไม่ใช้เป็นหลักฐาน); (4) test อื่นในไฟล์ผ่าน และไม่มี `import(` ใน `it` (stub ใหม่ถ้ามีอยู่ใน `beforeAll` ของ describe — กฎ 36 spec 07)

### Test plan (r68 — spec 06)
unit Vitest: AC-542 (+ red ของ self-check ด้วย fixture เดิม)

### Tasks (r68 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N5 | ☑ #1027 (test-only) fixture ของเคส /cart ที่ cart complete แล้วมี `region` + self-check เคส cart ปกติมีปุ่ม (กฎข้อ 43) | `apps/storefront/src/pay-32-completed-cart.test.tsx` | ~0 + ~25 test | AC-542 | PR เอกสาร r68 | — |

∥ ทุก task r68 (ไม่มีไฟล์ร่วม) · ไม่อยู่ใน closure `refund_email` (ชื่อไฟล์ไม่ตรง pattern `*refund*|*payment*|*promptpay*|*stripe*` และไม่อยู่ใน `src/lib|components|modules/{cart,common,checkout}` —
`tools/ci/classify-changes.sh:75`) → CI ไม่รัน pay-19 · evidence `docs/evidence/r68/PAY-N5-tests.txt`

### Open questions (r68 — spec 06)
none

## Follow-up r70 — guard ยกเลิก PI ก่อนเปลี่ยน session (ปิด TOCTOU ของ PAY-6) (2026-12-24 — owner "ตามที่คุณแนะนำ")
Status: accepted (owner 2026-12-24 ผ่าน session หลัก — ทิศทาง + Q-R70-1 = ก (M1), Q-R70-2 = ก) · ตรวจบน develop `9c1e87eb` · ต่อจากกฎข้อ 43 · AC-552–554 (ว่างทั้ง develop และ feature — session หลักยืนยัน)
Goal (owner's words — ผ่าน session หลัก): กันการจ่ายเงินซ้ำ โดยเฉพาะพร้อมเพย์ที่คืนเงินยาก — "ยกเลิกก่อนแล้วค่อยเปลี่ยน"
Out of scope: route แก้ cart (PAY-28/ADR-036) และ job หมดเวลาชำระของ group buy (ADR-024) — follow-up หลัง PAY-N6 (Q-R70-2 = ก, PAY-N7 ⏸) · storefront (ผลที่เห็นไม่เปลี่ยน) · reconciliation อัตโนมัติ ·
PI เดียวหลายวิธี (M0) และ "สร้าง order + จองสต็อกก่อนแสดง QR" — ไม่ทำใน r70 (ADR-015 ภาคผนวก 3)

### สาเหตุ (ตรวจบน `9c1e87eb` + `node_modules` 2.23.1)
- `apps/backend/src/api/middlewares.ts:76-80` ลงทะเบียน `[guardGroupBuyPaymentWindow, resetRefundedCartPaymentCollection, guardPaidStripeSession]` บน `POST /store/payment-collections/:id/payment-sessions`
- `api/store/payment-collections/stripe-session-guard.ts:30-50` `assertNotPaid`: `authorizePaymentSession` → `NOT_ALLOWED` (และ `data.status` ≠ `processing`) → `return` → `:92-95` `next()`;
  lock `cart_id` (collection ของ order = collection id) อยู่ใน `assertCollectionNotPaid` `:77-89` — ปล่อยก่อน route ของ Medusa ลบ session
- route → `createPaymentSessionsWorkflow` (`core-flows/dist/payment-collection/workflows/create-payment-session.js:138-141`) → `deletePaymentSessionsStep` → provider `deletePayment`
  (`payment-stripe/dist/core/stripe-base.js:225-231` ข้าม `succeeded`) → ลูกค้าจ่ายในช่วงนี้ = ตัดเงิน + session ถูกลบ + 200 session ใหม่ (จ่ายซ้ำได้) — ADR-015 "ความเสี่ยงที่เหลือ"
- (แก้ตาม review #1047) `deletePaymentSessionsStep` (`steps/delete-payment-sessions.js:37-47`) log error ของการลบ แต่ route เรียกผ่าน `deletePaymentSessionsWorkflow` (`workflows/delete-payment-sessions.js:26-33`)
  ซึ่งมี `validateDeletedPaymentSessionsStep` ต่อท้าย → ลบไม่ครบ (PI `processing`, Stripe ล่ม) = route throw 5xx และไม่สร้าง session ใหม่ (วัดจริงใน AC-552 (4) บน develop) —
  ช่องที่เหลือจึงเป็นเฉพาะ PI `succeeded` ที่ `deletePayment` ข้าม
- `assertCollectionNotPaid` ใช้ร่วมกับ guard ของ route แก้ cart (`api/store/carts/paid-session-guard.ts:27` — PAY-28) และ group-buy join (`:39-42`)

### What Medusa already gives us (r70 — spec 06)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ยกเลิก PI แบบเข้มงวด (ข้ามเฉพาะ `canceled`, throw เมื่อ `succeeded`/`processing`) | provider `cancelPayment` → `cancelPaymentIntent(input, [canceled])` (`stripe-base.js:187-207`) | ใช้ตามเดิม เรียกผ่าน provider service ของ payment module (`paymentProviderService_.cancelPayment(providerId, { data })` — field ภายใน; ADR-015 ภาคผนวก 3 M1 — owner Q-R70-1 = ก) |
| method สาธารณะที่ยกเลิก PI ของ session | **ไม่มี** ใน `IPaymentModuleService` 2.23.1 — `cancelPayment(paymentId)` ต้องมี Payment, `deletePaymentSession` ข้าม `succeeded`, `updatePaymentSession` ไม่ยกเลิก | — (เหตุผลของ M1) |
| อ่านสถานะ PI / lock / 409 | `authorizePaymentSession`, `Modules.LOCKING`, `businessErrorHandler` (เดิมของ PAY-6) | ใช้ตามเดิม |
| ลบ session เดิม + สร้างใหม่ | `createPaymentSessionsWorkflow` (route ของ Medusa) — `deletePayment` เจอ PI `canceled` → ข้าม | ใช้ตามเดิม |
| storefront ที่เจอ PI `canceled` | ของเรา (PAY-14 กฎข้อ 16, PAY-27) — reset/renew อยู่แล้ว | ใช้ตามเดิม ไม่แก้ |

### Data model / Workflows / API routes
none (พฤติกรรมภายใน middleware เดิม — response shape/status เดิม: 200 / 409 `PAYMENT_ALREADY_COMPLETED` / non-2xx ตอน fail closed)

### Business rules (r70 — spec 06)
44. (PAY-N6 — ADR-015 ภาคผนวก 3) `guardPaidStripeSession` (เฉพาะ route สร้าง session) **ยกเลิกก่อนแล้วค่อยเปลี่ยน**:
    - 44a **อ่านสถานะก่อนยกเลิก** — ตรวจทุก session Stripe ที่มี `data.id` ตามกฎ 7A ข้อ 1–3 ก่อน (พบการชำระที่ session ใด → 409 โดยไม่ยกเลิก session ใดเลย) แล้วตัดสินจาก
      สถานะ PI ที่ `authorizePaymentSession` เพิ่งบันทึก (`data.status` ของ session — อ่านแบบ `stripe-session-guard.ts:41`):
      | สถานะ PI | guard ทำ |
      |---|---|
      | `requires_payment_method` / `requires_confirmation` / `requires_action` (ยังไม่จ่าย) | ยกเลิก (44b) |
      | `canceled` | ไม่เรียกยกเลิก ไปต่อ |
      | `processing` | **ห้ามยกเลิก** → 409 `PAYMENT_ALREADY_COMPLETED` (กำลังชำระ — Stripe ยกเลิก `processing` ได้ "in rare cases" ไม่ให้เกิด; ผลเดิมของกฎ 7A) |
      | `succeeded` / `requires_capture` (authorize คืน payment) | 409 เดิม ไม่ยกเลิก |
      | สถานะอื่น/ไม่มี `data.status` | fail closed — throw ไม่ `next()` |
    - 44b ยกเลิก PI ของทุก session ที่อยู่ในกลุ่ม "ยังไม่จ่าย" ด้วย provider `cancelPayment(session.provider_id, { data: session.data })` ทีละ session **ใต้ lock เดิมของกฎ 7A ข้อ 5**
      แล้วจึง `next()`; ไม่ส่ง `idempotency_key` (การยกเลิกซ้ำของ route ภายหลังต้องได้ผลจริงจาก Stripe ไม่ใช่ผลที่ cache ไว้) · ยกเลิกสำเร็จ (หรือ provider คืนเฉยเพราะ PI `canceled` แล้ว) →
      route ของ Medusa ลบ session (cancel ซ้ำเจอ `canceled` → ข้าม) และสร้าง session ใหม่ตามเดิม
    - 44c **ยกเลิกล้ม → ตรวจสถานะจริงซ้ำ** (error ใดก็ได้ — provider throw `Error` ธรรมดาไม่บอกสถานะ PI) ด้วย `assertNotPaid` เดิม (`authorizePaymentSession` อีกครั้ง) แล้วตัดสิน:
      จ่ายแล้ว (`succeeded`/`requires_capture` → สร้าง payment) หรือกำลังชำระ (`processing`) → 409 `PAYMENT_ALREADY_COMPLETED` (session คงอยู่ → webhook/ทางสำรองของกฎข้อ 7A complete cart ตามเดิม);
      ยังเปิดอยู่ (ยังไม่จ่าย เช่น Stripe ล่ม) → **fail closed** throw error ของการยกเลิก (ไม่ `next()`; session + PI เดิมคงอยู่) พร้อม `logger.warn` บรรทัดเดียวขึ้นต้นด้วย
      `PAYMENT_SESSION_CANCEL_FAILED` + session id + PI id (ไม่มีข้อมูลลูกค้า); การตรวจซ้ำ error → throw ·
      ตรวจซ้ำได้ `canceled` (เช่น Stripe ยกเลิกแล้วแต่คำตอบหาย) → **fail closed แบบเดียวกัน** (warn + throw error ของการยกเลิก, ไม่ `next()`) — ลูกค้ากดใหม่ ครั้งถัดไป guard เห็น `canceled` → ผ่านตาม 44a
    - 44d ไม่เรียก Stripe SDK/API ในโค้ดของเรา (กฎข้อ 7A คงเดิม); การอ้าง `paymentProviderService_` อยู่ใน `stripe-session-guard.ts` ไฟล์เดียว ตรวจตอน runtime ว่ามี `cancelPayment` เป็น function —
      ไม่มี → throw (fail closed, ไม่ `next()`) ไม่ข้ามการยกเลิกเงียบๆ
    - 44e guard ของ route แก้ cart (`guardPaidStripeSessionOfCart`) และ group-buy join (`guardPaidStripeSessionOfJoinCart`) **ไม่ยกเลิก** PI (ผ่าน `assertCollectionNotPaid` ตัวเดิม
      ที่ไม่ยกเลิก — `refreshPaymentCollectionForCartWorkflow` ลบ session เฉพาะเมื่อยอด/สกุลเงินเปลี่ยน ยกเลิกทุกครั้งจะทำให้ QR ที่ยังใช้ได้ตาย) — ช่องของ route เหล่านั้นคงเดิมจนถึง follow-up PAY-N7 ⏸ (Q-R70-2 = ก)
    - 44f storefront ไม่แก้: ผู้เรียก route นี้ทุกตัวได้ผลแบบเดิม — checkout `initiatePaymentSession` (`lib/data/cart.ts:431`), renew QR `renewPromptPaySession` (`:460` — PAY-6b/PAY-27),
      ยกเลิก QR ตอนสต็อกหมด (PAY-38c กฎ 38i ③ — ทางนี้ได้ PI `canceled` เร็วขึ้นเท่านั้น), หน้า order pay (`lib/data/payment.ts:54` — lock key = collection id ตามภาคผนวก ADR-015)
    - 44g ผลข้างเคียงที่ยอมรับ: ยกเลิกแล้วแต่ route ล้ม**ก่อน**ลบ (เช่น `validatePaymentProviderInRegionStep`) → session เดิมคงอยู่กับ PI `canceled` (จ่ายไม่ได้; ครั้งถัดไป guard ได้ `NOT_ALLOWED` → ผ่าน);
      ลบแล้วสร้าง PI ใหม่ล้ม → compensation ของ `deletePaymentSessionsStep` สร้าง session คืน (PI ใหม่) หรือไม่มี session — ลูกค้าเลือกวิธีชำระใหม่ได้ ไม่มีกรณีตัดเงิน ·
      หลาย session: ยกเลิกทีละ session ตามลำดับ — session แรกยกเลิกสำเร็จแล้ว session ถัดไปล้ม (44c fail closed/409) → ไม่ `next()`, ไม่ย้อนการยกเลิก (Stripe ย้อนไม่ได้);
      session ที่ยกเลิกแล้วคงอยู่กับ PI `canceled` (จ่ายไม่ได้ — ครั้งถัดไป guard ข้ามตาม 44a), session ที่ล้มคงอยู่ตามผลของ 44c ·
      webhook `payment_intent.canceled` จำนวนเท่าเดิม (route ยกเลิกอยู่แล้ว — action `canceled` ไม่มี subscriber ของเราจับ: `payment-webhook-orphan.ts:13` ดูเฉพาะ SUCCESSFUL/AUTHORIZED)

### Acceptance criteria (r70 — spec 06)
- ☑ #1047 AC-552 (PAY-N6, กฎข้อ 44a–c) integration http ไฟล์เดิม `integration-tests/http/payment-session-guard.spec.ts` (mock SDK `stripe` แบบเดิม `:63-83`; describe ใหม่ "r70 cancel before replace";
  error ของ cancel จำลองแบบ Stripe จริง = reject `Object.assign(new Error(…), { type: "StripeInvalidRequestError", code: "payment_intent_unexpected_state", payment_intent: { id, status } })`):
  test แยกต่อสถานะ (`it` คนละตัว):
  (1) **ยังไม่จ่าย → ยกเลิกแล้ว 200**: `it.each(["requires_payment_method", "requires_confirmation", "requires_action"])` → 200 session ใหม่ตัวเดียว; `cancel` ถูกเรียกกับ PI เดิม 2 ครั้ง
  (guard + route — ครั้งที่สอง mock reject สถานะ `canceled` แบบ Stripe จริงแล้วยัง 200) และครั้งแรกก่อน `create` ของ PI ใหม่ (`mock.invocationCallOrder`) (**ล้มบน develop** — เรียกครั้งเดียว);
  (2) **`processing` → ไม่เรียกยกเลิก + 409**: `retrieve` = `processing` (PI ไม่มี `payment_method` แบบ async → provider `pending`) → 409 `PAYMENT_ALREADY_COMPLETED`, `cancel` **ไม่ถูกเรียกเลย**
  (`toHaveBeenCalledTimes(0)`), session เดิมตัวเดียว, `create` ไม่ถูกเรียก;
  (3) **จ่ายสำเร็จระหว่างยกเลิก → 409 session เดิมยังอยู่**: `retrieve` ได้ `requires_action` จนกว่า `cancel` ถูกเรียก, `cancel` ครั้งแรก reject สถานะ `succeeded` แล้วสลับ `retrieve` เป็น `succeeded` →
  POST (provider เดิม และอีกเคสเปลี่ยน PromptPay → บัตร) = 409; `collectionState` = session เดิมตัวเดียว + payment 1 รายการ; `create` ไม่ถูกเรียกหลัง POST (**ล้มบน develop** — 200 + session เดิมถูกลบ);
  แล้ว `captured(session)` (`processPaymentWorkflow`) → order เดียว `payment_status=captured`; เคสเดียวกันที่สลับเป็น `processing` แทน → 409 และ session เดิมยังอยู่;
  (4) **provider error → 5xx session เดิมยังอยู่**: `cancel` reject แบบ `StripeConnectionError` (ไม่มี `payment_intent`) และ `retrieve` ยัง `requires_action` → status ≥ 500, session เดิมตัวเดียว,
  `create` ไม่ถูกเรียก, `retrieve` 2 ครั้ง (ตรวจซ้ำของ 44c) และ `cancel` 1 ครั้ง (ไม่ถึง route) (**ล้มบน develop** ที่ assertion `retrieve`/`cancel` — status ≥ 500 + session เดิมได้อยู่แล้วบน develop
  เพราะ `validateDeletedPaymentSessionsStep`; แก้ถ้อยคำตาม review #1047);
  (5) PI `canceled` อยู่แล้ว (`retrieve` = `canceled`) → 200 และ guard ไม่เรียก `cancel` (เรียกครั้งเดียวจาก route);
  (6) regression ไฟล์เดิมไม่แก้ค่าที่คาด: (a) ทั้ง 3 เคส (`cancel` ไม่ถูกเรียก — `:169`), (b), (c), (d), (e), (g), AC-14, AC-12b, describe "order payment collection" ผ่าน
- ☑ #1047 AC-553 (PAY-N6, กฎข้อ 44a–e) unit jest `api/store/payment-collections/__tests__/stripe-session-guard.unit.spec.ts` (mock payment module + provider service + locking แบบเดิม):
  (1) สอง session Stripe ไม่ชำระ (`data.status` `requires_action`) → authorize ครบทั้งสองก่อน แล้ว `cancelPayment` ทั้งสองด้วย `(provider_id, { data })` ภายใน callback ของ `locking.execute` (เรียกก่อน callback คืน) แล้ว `next()` 1 ครั้ง;
  session แรกไม่ชำระ + session ที่สองชำระ → 409 และ `cancelPayment` ไม่ถูกเรียก; ตารางกฎ 44a: `data.status` `canceled` → `next()` ไม่เรียก `cancelPayment`; `processing` → 409 ไม่เรียก;
  ไม่มี `data.status`/ค่าอื่น (เช่น `"weird"`) → reject ไม่ `next()` ไม่เรียก;
  (2) `cancelPayment` reject → `authorizePaymentSession` ครั้งที่สองของ session นั้น: คืน payment → 409; คืน `null` → 409; throw `NOT_ALLOWED` + `data.status` `processing` → 409;
  throw `NOT_ALLOWED` + สถานะอื่น → reject ด้วย error ของการยกเลิก, `next()` ไม่ถูกเรียก, `logger.warn` ขึ้นต้น `PAYMENT_SESSION_CANCEL_FAILED`;
  (3) provider service ไม่มี `cancelPayment` → reject, `next()` ไม่ถูกเรียก;
  (4) `guardPaidStripeSessionOfCart` / `guardPaidStripeSessionOfJoinCart` (`carts/__tests__/paid-session-guard.unit.spec.ts`) กับ session ไม่ชำระ → `next()` และ `cancelPayment` ไม่ถูกเรียก;
  (5) static: คำ `paymentProviderService_` ใต้ `apps/backend/src/**` (ยกเว้น `__tests__`) มีเฉพาะใน `stripe-session-guard.ts` และไม่มี `from "stripe"`/`require("stripe")` ใต้ `src/api/**`;
  (6) test เดิมในสองไฟล์ผ่านโดยไม่แก้ค่าที่คาด
- ☑ #1047 AC-554 (PAY-N6, กฎข้อ 44f) regression (CI, ไม่แก้ไฟล์ test): e2e `payments-promptpay-race.spec.ts` (AC-11), `payments-promptpay-already-paid.spec.ts`, `pay-38c-promptpay-recheck.spec.ts` (AC-320),
  `pay-27-promptpay-amount-changed.spec.ts`, `pay-14-stale-session.spec.ts`, `payments-order-pay.spec.ts`, `pay-19-promptpay-refunded-reload.spec.ts` + integration `pay-28-cart-edit-paid-guard.spec.ts`,
  `payment-collection-reset.spec.ts` ผ่าน — job `storefront-e2e` ไม่มี flaky ในไฟล์เหล่านี้ (อ่าน summary)

### Non-functional (r70 — spec 06)
- concurrency: การยกเลิกอยู่ใต้ lock เดิม (key `cart_id` / collection id — timeout 30 วิ) → ไม่ชนกับ webhook ที่ authorize session เดียวกัน; Stripe เป็นผู้ตัดสินแบบ atomic ระหว่าง "ยกเลิก" กับ "ลูกค้าจ่าย"
- ต้นทุน: +1 Stripe cancel ต่อ session Stripe เดิมต่อการเปลี่ยน session (+1 cancel ของ route ที่ได้ `canceled` เหมือนเดิม) — ไม่เพิ่ม infra
- idempotency: ยิงซ้ำ/พร้อมกัน — lock ครอบเฉพาะ guard (ตรวจ + ยกเลิก) **ไม่ครอบ route ของ Medusa** (ลบ session + สร้าง PI ใหม่): guard ตัวที่สองเห็น PI เดิม `canceled` → ผ่าน
  (ไม่มี idempotency key ที่ทำให้ได้ผลเก่า); ช่องระดับ ms เดิมระหว่าง request สองตัวยังมี (route ของ request หนึ่งอาจลบ session/PI ใหม่ที่ route ของอีก request เพิ่งสร้าง
  ก่อน guard ของตัวนั้นเห็น) — PI ใหม่นั้นเพิ่งสร้าง ลูกค้าแทบไม่มีเวลาจ่าย; ถ้าเกิด D ยังเป็นตาข่าย
- observability: `PAYMENT_SESSION_CANCEL_FAILED` (warn) เฉพาะ fail closed ของ 44c — ไม่มี alert ใหม่ (ไม่มีเงินเข้า); D (`PAYMENT_WEBHOOK_SESSION_NOT_FOUND`) คงเดิม
- bump Medusa: ตรวจ `paymentProviderService_` + พฤติกรรม `cancelPaymentIntent` (ignored statuses) — AC-552 ล้มเองถ้าเปลี่ยน (ADR-015 ภาคผนวก 3)

### Test plan (r70 — spec 06)
| ระดับ | AC |
|---|---|
| integration http (ทีละไฟล์ — `payment-session-guard.spec.ts`) | AC-552 (1)–(6) — red บน develop: (1), (3), (4) |
| unit jest backend | AC-553 (1)–(6) |
| regression (CI) | AC-554 |
e2e ใหม่กับ Stripe test mode: ไม่ทำ — จังหวะ "ลูกค้าจ่ายระหว่าง authorize กับ cancel" ทำซ้ำแบบกำหนดได้เฉพาะเมื่อ mock SDK (integration); e2e จริงเป็น regression ของผลที่ storefront เห็น

### Tasks (r70 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N6 | ☑ #1047 (backend) guard ยกเลิก PI ของ session เดิมผ่าน provider `cancelPayment` ใต้ lock ก่อน `next()`; ยกเลิกล้ม → ตรวจซ้ำ → 409 / fail closed (กฎข้อ 44) | `apps/backend/src/api/store/payment-collections/stripe-session-guard.ts`, `__tests__/stripe-session-guard.unit.spec.ts`, `apps/backend/src/api/store/carts/__tests__/paid-session-guard.unit.spec.ts`, `integration-tests/http/payment-session-guard.spec.ts` | ~60 LOC + ~300 test | AC-552–554 | PR เอกสาร r70 | — (ไม่เปลี่ยน UI; e2e regression ใน CI) |
| PAY-N7 | → แยกเป็น PAY-N7a/PAY-N7b (หัวข้อ "Follow-up r70 — PAY-N7" ด้านล่าง) | — | — | — | PAY-N6 | — |

TDD: เขียน AC-552 (1), (3), (4) + AC-553 ก่อน → ล้มบน develop (บันทึกผล red) → แก้ guard · branch `feat/PAY-N6-cancel-before-switch` จาก `develop` ·
CI: `apps/backend/src/api/store/payment-collections/*` → `backend=true` + `refund_email=true` (`tools/ci/classify-changes.sh:61`) → รัน backend-tests + pay-19 ·
× feature: ไม่แตะ portal payouts/xendit/payee/KYC, `playwright.config.ts`, `ci.yml`; `payment-session-guard.spec.ts` — ถ้า feature ติดตั้ง helper http-error ในไฟล์นี้ test ใหม่อ่าน error ของ axios เฉพาะ
`e.response.status`/`data` (แบบ PAY-N1) · evidence `docs/evidence/r70/PAY-N6-tests.txt` (red + green + AC-552 ทีละไฟล์)

### Open questions (r70 — spec 06)
- ~~Q-R70-1~~ **ตัดสินแล้ว (owner 2026-12-24) = ก (M1)** — ยกเลิกผ่าน `paymentProviderService_.cancelPayment` ของ payment module ไม่เรียก Stripe SDK ตรง (ADR-015 ภาคผนวก 3);
  คำถามเดิม: กลไกเรียก provider (ก M1 / ข M2 SDK ตรง / ค M3 custom provider) — owner ถามเพิ่ม M0 (PI เดียวหลายวิธี) แล้วไม่เลือก (เหตุผลใน ADR)
- ~~Q-R70-2~~ **ตัดสินแล้ว (owner 2026-12-24) = ก** — follow-up หลัง PAY-N6 merge = PAY-N7a/N7b (หัวข้อถัดไป — route แก้ cart + GB หมดเวลา, helper ร่วม); คำถามเดิม: ทำช่องเดียวกันที่ route แก้ cart (ADR-036)
  และ job หมดเวลาชำระ GB (ADR-024) ต่อ (ก) หรือคง D เป็นตาข่าย (ข)

## Follow-up r70 — PAY-N7: ยกเลิกก่อนลบที่ route แก้ cart และ job หมดเวลาชำระ GB (2026-12-24 — owner Q-R70-2 = ก)
Status: accepted (owner 2026-12-24 Q-R70-2 = ก — ผ่าน session หลัก) · ตรวจบน develop `e4156ffd` (หลัง PAY-N6 #1047) · ต่อจากกฎข้อ 44 · AC-555–558 (ว่างบน develop — session หลักยืนยันฝั่ง feature ก่อน merge)
Goal: ปิดช่อง TOCTOU แบบเดียวกับ PAY-N6 ในอีกสองจุดที่ Medusa ลบ session หลังเราตรวจ — ADR-015 ภาคผนวก 4
Out of scope: storefront (ผลที่เห็นเดิม: 409 `PAYMENT_ALREADY_COMPLETED` ของ PAY-28/PAY-30, สถานะ GB เดิม) · กรณี give_up ของ GB (provider ล่มเกิน 15 นาที — ADR-024 คงเดิม) · การแก้ middleware PAY-28

### สาเหตุ (ตรวจบน `e4156ffd` + `node_modules` 2.23.1)
- cart: `api/store/carts/paid-session-guard.ts:14-30` (PAY-28) ตรวจผ่าน `assertCollectionNotPaid` แบบไม่ยกเลิก (`stripe-session-guard.ts:103-150` `cancel = false`) แล้วปล่อย lock →
  route → workflow ชั้นนอก → `refreshPaymentCollectionForCartWorkflow` (`core-flows/dist/cart/workflows/refresh-payment-collection.js`, `runAsStep`) →
  hook `validate` (`:84-87`) → `when("should-update-payment-collection")` (`:88-94` — ลบเมื่อ `MathBN.eq(payment_collection.raw_amount ?? -1, raw_total)` เป็นเท็จ หรือเท่ากันแต่สกุลเงินต่าง) →
  `deletePaymentSessionsWorkflow` ขนานกับ `updatePaymentCollectionStep` (`:114-116`) → provider `deletePayment` ข้าม `succeeded` → ลูกค้าจ่ายช่วงนี้ = เงินเข้า + session ถูกลบ
- ผู้เรียก refresh จริง (แก้ตาม review #1048 — ทุกตัวเป็น `runAsStep`): ผ่าน `refreshCartItemsWorkflow` (`refresh-cart-items.js:178` — refresh ทุกครั้ง) จาก `addToCartWorkflow` (`add-to-cart.js:253`),
  `updateLineItemInCartWorkflow` (`update-line-item-in-cart.js:231`), `deleteLineItemsWorkflow` (`line-item/workflows/delete-line-items.js:46`), `updateCartWorkflow` (`update-cart.js:283`),
  `addShippingMethodToCartWorkflow` (`add-shipping-method-to-cart.js:138`), `transferCartCustomerWorkflow` (`transfer-cart-customer.js:85`);
  ตรงจาก `updateCartPromotionsWorkflow` (`update-cart-promotions.js:133-137`) / `updateTaxLinesWorkflow` (`update-tax-lines.js:137-140`) **เฉพาะเมื่อ `force_refresh_payment_collection === true`**
  (ส่งจาก store route `/store/carts/:id/promotions` และ `/taxes` ของ Medusa เท่านั้น; `refreshCartItemsWorkflow` ส่ง `false` `:159-165`); `createCartWorkflow` (ไม่มี collection) ·
  **GB join ไม่ลบ session**: `applyGroupCodeStep` (`workflows/group-buy/join-group.ts:246-257`) เรียก `updateCartPromotionsWorkflow` ไม่ส่ง flag → ไม่ refresh → ไม่มีช่องที่ join ·
  ไม่มี handler ของ `refreshPaymentCollectionForCartWorkflow.hooks.validate` ในโค้ดเรา
- lock: ใน sub-workflow `acquireLockStep`/`releaseLockStep` **skip** (`runAsStep` ตั้ง `parentStepIdempotencyKey` — `workflows-sdk/dist/utils/composer/create-workflow.js:173`;
  `core-flows/dist/locking/steps/acquire-lock.js:27-30`, `release-lock.js:25-27`) → lock ของ refresh (`:79-83`) และของ `refreshCartItemsWorkflow` (`:84-88`) ไม่ทำงาน;
  hook อยู่ใต้ lock ของ workflow ชั้นนอก key = cart id timeout 2 วิ ttl 10 วิ (`add-to-cart.js:95-98`, `update-line-item-in-cart.js:144-147`, `delete-line-items.js:36-39`, `update-cart.js:122-125`,
  `add-shipping-method-to-cart.js:49-52`, `transfer-cart-customer.js:72-75`, `update-cart-promotions.js:64-67`, `update-tax-lines.js:105-108`) — key เดียวกับ `processPaymentWorkflow`
  (`payment/workflows/process-payment.js:93-96`); ttl นับจากต้น workflow ชั้นนอก (ไม่ใช่ก่อน hook); เรียก `locking.execute(cart id)` ใน hook = รอ lock ของตัวเอง
- GB: `jobs/group-buy-deadline.ts:93-112` → `checkGroupBuyMembershipPaymentWorkflow` (ไม่มี lock — `workflows/group-buy/membership-payment.ts:387-402`; `checkMembershipPaymentStep` `:304-356`,
  `checkSession` `:282-301`) ได้ `unpaid` → `expireGroupBuyMembershipPaymentWorkflow` (lock `group_buy:membership:<id>` `:75-76, :251-264`) → ยกเลิก membership + order → `deleteMemberPaymentSessionsStep`
  (`:209-249` — `deletePaymentSessionsWorkflow`) → ลูกค้าจ่ายช่วงตรวจ→ลบ = เงินเข้า, สิทธิ์/order ถูกยกเลิก, session ถูกลบ → ตาข่าย D (ADR-024 "race ที่เหลือ")

### What Medusa already gives us (PAY-N7)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| จุดที่รันใต้ lock `cart.id` ก่อนลบ session | `refreshPaymentCollectionForCartWorkflow.hooks.validate({ input, cart })` | extend: handler ใหม่ (ตัวเดียวของ hook นี้) |
| ยกเลิก PI เข้มงวด / ตรวจสถานะ | provider `cancelPayment` ผ่าน `paymentProviderService_`, `authorizePaymentSession` (เดิมของ PAY-N6) | ใช้ตามเดิม ผ่าน helper ร่วม |
| ลบ session | `deletePaymentSessionsWorkflow` (เดิม) | ใช้ตามเดิม (cancel ซ้ำเจอ `canceled` → ข้าม) |
| ทำนายว่า refresh จะลบ session | **ไม่มี** API (เงื่อนไขอยู่ใน `when` ของ workflow) | custom: pure function ที่ลอกเงื่อนไขเดิม + self-check กับ source ของ core-flows |

### Data model / Workflows / API routes
none ใหม่ (response เดิม) · handler ของ hook ใหม่ `src/workflows/hooks/refresh-payment-collection-paid-guard.ts` · step เดิม `checkMembershipPaymentStep` เปลี่ยนพฤติกรรม

### Business rules (PAY-N7)
45. (PAY-N7a — ADR-015 ภาคผนวก 4) **การแก้ cart ที่ refresh payment collection** (ผู้เรียกจริงตามหัวข้อ "สาเหตุ" — handler ของ hook ทำงานกับทุกการเรียก refresh ไม่ว่ามาจาก route ใด; GB join ไม่ refresh):
    - 45a helper ร่วม: ย้ายตรรกะตรวจ + ยกเลิกของ `api/store/payment-collections/stripe-session-guard.ts` (`assertNotPaid`, `UNPAID_STATUSES`, `providerCancelPayment`, `cancelUnpaid` และส่วนใน callback ของ lock)
      ไป `src/lib/stripe-session-guard.ts` — export ตัวที่ไม่ถือ lock (เช่น `checkCollectionStripeSessions(scope, collectionId, { cancel })`) และตัวยกเลิกทีละ session (ใช้ใน 46);
      ไฟล์ใน `api/` คง `assertCollectionNotPaid` (= lock เดิม + ตัวไม่ถือ lock) และ `guardPaidStripeSession` — พฤติกรรมของ PAY-6/PAY-28/PAY-N6 ไม่เปลี่ยน; `paymentProviderService_` มีที่ `src/lib/stripe-session-guard.ts` ที่เดียว
    - 45b pure function `willDeletePaymentSessions({ input, cart })` ลอกเงื่อนไขของ Medusa ตรงตัว: `shouldExecute` = `input.cart ? !!input.cart.payment_collection : !!input.cart_id`;
      ไม่มี `cart.payment_collection?.id` หรือไม่มี session → เท็จ; `MathBN.eq(payment_collection.raw_amount ?? -1, cart.raw_total)` จริง → `payment_collection.currency_code !== cart.currency_code`; ไม่จริง → `shouldExecute`
    - 45c handler ของ `refreshPaymentCollectionForCartWorkflow.hooks.validate`: 45b เท็จ → ไม่ทำอะไร (ไม่ query session/ไม่เรียก provider — QR ที่ยอดไม่เปลี่ยนยังใช้ได้); จริง → `checkCollectionStripeSessions(container, collection.id, { cancel: true })`
      **ไม่ขอ lock** (อยู่ใต้ lock cart id ของ workflow ชั้นนอก) → ผลตามตารางกฎ 44a/44c: ยังไม่จ่าย → ยกเลิกแล้วปล่อยให้ Medusa ลบ; `processing`/ชำระแล้ว/จ่ายสำเร็จระหว่างยกเลิก → throw 409 `PAYMENT_ALREADY_COMPLETED`
      (workflow หยุดก่อนลบ — compensation ของ Medusa คืนการแก้ cart; route ตอบ 409 body เดิมของ PAY-28); ยกเลิกล้มและยังเปิดอยู่/สถานะแปลก → throw (fail closed, 5xx, session เดิมอยู่) ·
      ยอมรับ (review #1048): ยกเลิกสำเร็จแต่ step หลัง hook ล้ม → session เดิมที่ PI `canceled` ค้าง หรือ compensation สร้าง session ใหม่ — ไม่มีกรณีตัดเงิน, storefront จัดการตาม PAY-14 กฎข้อ 16/PAY-27 ·
      lock หมดอายุระหว่าง hook (ttl 10 วิของชั้นนอก) → ยอมรับ ไม่ตั้ง timeout ของ cancel: เงินปลอดภัยด้วยการยกเลิกแบบ atomic + unique index ของ payment (ADR-015 ภาคผนวก 4 "ผลที่ตามมา") — แย่สุดตอบ 5xx ·
      (review #1049) collection ที่คืนเงินครบแล้ว (`isResettableCollection` ของ `lib/refunded-payments.ts` — เกณฑ์ ADR-025) → hook ข้ามแบบเดียวกับ middleware PAY-28 (`paid-session-guard.ts:24`)
      — ปลอดภัยเพราะทุก session ของ collection นั้นมี payment ที่คืนครบแล้วและ collection ไม่ผูก order (ไม่ใช่การจ่ายที่รอ webhook)
    - 45d middleware PAY-28 (`guardPaidStripeSessionOfCart`/`OfJoinCart`) คงเดิม (ตรวจเร็วก่อนแก้ cart, ไม่ยกเลิก) — กฎ 44e ยังใช้กับ middleware; การยกเลิกของ cart อยู่ใน 45c เท่านั้น
46. (PAY-N7b — ADR-015 ภาคผนวก 4, ADR-024) **job หมดเวลาชำระ GB** — ใน `checkMembershipPaymentStep` หลังได้ decision `unpaid` (ก่อนคืนผล):
    - 46a ทุก session ที่ผล `not_allowed` และ `status` ∈ `requires_payment_method`/`requires_confirmation`/`requires_action` → ยกเลิกด้วย helper ของ 45a (ไม่ส่ง idempotency key);
      `canceled` → ไม่ยกเลิก; สถานะอื่น/ไม่มี → เปลี่ยนผลเป็น `error` (ไม่ยกเลิก — **เปลี่ยนจากเดิมที่นับเป็น `unpaid`/expire ทันที** เป็น `retry` → `give_up` ตามเพดาน; ADR-015 ภาคผนวก 4 ข้อ 2)
    - 46b ยกเลิกล้ม → `checkSession` ซ้ำสำหรับ session นั้นแล้วแทนผลเดิม: ได้ payment → `payment`; `processing`/`pending` → ผลนั้น; ยังเปิดอยู่ → `error` (ข้อความ error ของการยกเลิก) —
      แล้วคำนวณ `membershipPaymentCheckDecision` ใหม่: `paid` → capture (ทางเดิม — ลูกค้าได้ order ตามภาคผนวก ADR-024 ข้อ 1), `retry`/`give_up` → ทางเดิม (เพดาน 15 นาที, alert เดิม)
    - 46c ทุก session ยกเลิกสำเร็จ → `unpaid` เดิม → expire ตามเดิม (`deleteMemberPaymentSessionsStep` cancel ซ้ำเจอ `canceled` → ข้าม); ไม่แก้ `expireGroupBuyMembershipPaymentWorkflow`/`deleteMemberPaymentSessionsStep`;
      log ของ step ใช้ prefix เดิม (`GROUP_BUY_PAYMENT_CHECK_FAILED`/`…_GAVE_UP`) — ไม่เพิ่ม prefix ใหม่

### Acceptance criteria (PAY-N7)
- ☑ #1049 (train #1051) AC-555 (PAY-N7a, กฎข้อ 45b–c) integration http ไฟล์เดิม `integration-tests/http/pay-28-cart-edit-paid-guard.spec.ts` (mock SDK แบบเดิม; error ของ cancel จำลองแบบ AC-552; describe ใหม่ "PAY-N7a cancel before refresh deletes";
  route ที่ยอดเปลี่ยน = `addItem` (`:161`), ยอดไม่เปลี่ยน = `POST /store/carts/:id` metadata (`:139`)) test แยกต่อสถานะ:
  (1) **ยอดเปลี่ยน + ยังไม่จ่าย** (`requires_action`) → 200, session ถูกลบตามเดิม, `cancel` กับ PI เดิม 2 ครั้ง (hook + `deletePayment` — ครั้งที่สอง reject `canceled`) (**ล้มบน develop** — 1 ครั้ง);
  **พิสูจน์ lock ที่ runtime** (review #1048): ใน mock ของ `cancel` ครั้งแรก เรียก `getContainer().resolve(Modules.LOCKING).acquire(cartId, { ownerId: "pay-n7a-probe", expire: 1 })` แล้วคาดว่า reject
  (lock ของ workflow ชั้นนอกถืออยู่) — เก็บผลไว้แล้ว assert หลัง request; self-check: เรียกแบบเดียวกันหลัง request จบ → resolve (แล้ว `release`) — ทำทั้ง `addItem` และ `POST /store/carts/:id/promotions`
  (ชั้นนอก `updateCartPromotionsWorkflow` + flag) ให้ยืนยันว่าทั้งสองทางอยู่ใต้ lock;
  (2) **ยอดไม่เปลี่ยน** → 200, `cancel` **ไม่ถูกเรียก**, `retrieve` ไม่ถูกเรียกจาก hook (นับเท่ากับของ middleware), session + PI เดิมคงอยู่ (QR ยังใช้ได้) — mutant "ยกเลิกทุกครั้ง" ต้องล้มเคสนี้ (ไม่ commit; บันทึกผล);
  (3) **จ่ายสำเร็จระหว่างยกเลิก**: `retrieve` ได้ `requires_action` จนกว่า `cancel` ถูกเรียก, `cancel` ครั้งแรก reject `succeeded` แล้วสลับเป็น `succeeded` → 409 `{ type: "conflict", code: "PAYMENT_ALREADY_COMPLETED" }`,
  session เดิมตัวเดียว + payment 1 รายการ, จำนวน/ยอดของ line item ใน cart เท่าก่อนเรียก (compensation) (**ล้มบน develop** — 200 + session ถูกลบ); แล้ว `processPaymentWorkflow` captured → order เดียว;
  (4) **กลายเป็น `processing` หลัง middleware** (`retrieve` ครั้งแรก `requires_action` ครั้งถัดไป `processing`) → 409, `cancel` ไม่ถูกเรียก, session เดิมอยู่ (**ล้มบน develop** — route เรียก cancel);
  (5) **provider error ตอนยกเลิก** (`StripeConnectionError`, PI ยังเปิด) → ≥ 500, session เดิมอยู่, cart ไม่เปลี่ยน, `retrieve` 3 ครั้ง (middleware + hook + ตรวจซ้ำ) (**ล้มบน develop** ที่จำนวน `retrieve`);
  (6) regression ไม่แก้ค่าที่คาด: test เดิมของไฟล์ (a)/(b), `payment-session-guard.spec.ts` (AC-552), `payment-collection-reset.spec.ts`, integration group-buy join (`group-buy-*.spec.ts`)
  (join ไม่ refresh จึงไม่ผ่าน hook — regression อย่างเดียว ไม่ใช่ทางที่ลบ session)
- ☑ #1049 (train #1051) AC-556 (PAY-N7a, กฎข้อ 45a–c) unit jest: (1) `willDeletePaymentSessions` — ไม่มี collection → เท็จ; ยอดเท่า + สกุลเดียวกัน → เท็จ; ยอดเท่า + สกุลต่าง → จริง; ยอดต่าง + `input.cart_id` → จริง;
  ยอดต่าง + `input.cart` มี collection → จริง; `input.cart` ไม่มี collection → เท็จ; (2) self-check: source `@medusajs/core-flows/dist/cart/workflows/refresh-payment-collection.js` (resolve จาก package) มีข้อความ
  `MathBN.eq(cart.payment_collection?.raw_amount ?? -1, cart.raw_total)` และ `cart.payment_collection.currency_code !== cart.currency_code` และ hook `validate` ประกาศก่อน `deletePaymentSessionsWorkflow` (ลำดับใน source) — ล้มเมื่อ bump แล้วเปลี่ยน;
  (3) handler: 45b เท็จ → ไม่เรียก query/payment module; จริง → เรียกตัวไม่ถือ lock ด้วย `{ cancel: true }` และ **ไม่เรียก `locking.execute`**; (4) static: `paymentProviderService_` ใต้ `apps/backend/src/**` (ยกเว้น `__tests__`) อยู่ใน
  `src/lib/stripe-session-guard.ts` ที่เดียว (ปรับ test AC-553 (5) ตามที่ย้าย); test AC-553 อื่นผ่านโดยไม่แก้ค่าที่คาด (แก้ได้แค่ path import/mock)
- ☑ #1050 (train #1051) AC-557 (PAY-N7b, กฎข้อ 46) integration http ไฟล์เดิม `integration-tests/http/group-buy-payment-check.spec.ts` (mock SDK แบบเดิม `:115-145`) test แยกต่อสถานะ:
  (1) **ยังไม่จ่าย** (`requires_action`) → membership `cancelled`, session ถูกลบ, `cancel` กับ PI 2 ครั้ง และครั้งแรกก่อน order ถูกยกเลิก (วิธี: ใน `mockImplementation` ของ `cancel` ครั้งแรก
  `await getContainer().resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "order", fields: ["status"], filters: { id: orderId } })` เก็บค่าไว้ → หลัง job assert ค่านั้น ≠ `"canceled"` และ membership ณ ตอนนั้น `awaiting_payment`) (**ล้มบน develop** — 1 ครั้ง หลังยกเลิก order);
  (2) **จ่ายสำเร็จระหว่างยกเลิก** (cancel reject `succeeded` แล้วสลับ) → membership `paid`, order เป็น order ปกติ (แปลงแล้ว), session เดิมอยู่, ไม่มีอีเมล `GROUP_BUY_PAYMENT_EXPIRED` (**ล้มบน develop** — `cancelled`);
  (3) `processing` → `retry` เดิม และ `cancel` ไม่ถูกเรียก; (4) **provider error ตอนยกเลิก** (PI ยังเปิด) ก่อนเพดาน → `retry`: membership `awaiting_payment`, session อยู่, warn `GROUP_BUY_PAYMENT_CHECK_FAILED` 1 บรรทัด
  (**ล้มบน develop** — `cancelled`); เลยเพดาน 15 นาที → give_up ทางเดิม; (5) regression (ถ้อยคำตาม review #1050; ระบุครบตาม review #1052): `group-buy-payment-check.spec.ts` (a), (a2),
  ทั้งสอง test ที่ชื่อขึ้นต้น (c) (provider down/pending_authorization/processing และ "still unverifiable 16 minutes past the deadline"), (d) (give-up twice) และ "give-up alert email fails…"
  และ `group-buy-payment-closed.spec.ts` (a)–(d), (g) ไม่แก้ค่าที่คาด; payment-check (b) และ closed (e) แก้ได้เฉพาะจำนวน cancel 1 → 2 (ผลของ (1)/46c); closed (f)/(f2) แก้ได้เฉพาะ mock ให้ cancel ครั้งแรกสำเร็จแล้วล้มที่ `deletePayment` (ผลของ 46b) โดยค่าที่คาดคงเดิม
- ☑ #1050 (train #1051) AC-558 (PAY-N7b, กฎข้อ 46) unit jest `workflows/group-buy/__tests__/membership-payment.unit.spec.ts`: decision ไม่ใช่ `unpaid` → ไม่เรียกตัวยกเลิก; `unpaid` + `canceled` → ไม่เรียก, decision `unpaid`;
  `unpaid` + สถานะไม่รู้จัก → ผล `error` → `retry`; ยกเลิกล้ม + ตรวจซ้ำได้ payment → `paid` + `payment_id`; ตรวจซ้ำได้ `processing` → `retry`; ตรวจซ้ำยังเปิด → `retry` (เลยเพดาน → `give_up`)

### Non-functional (PAY-N7)
- concurrency: 45c อยู่ใต้ lock cart id ของ workflow ชั้นนอก (lock ของ refresh เอง skip ใน sub-workflow) — กัน webhook ที่ใช้ key เดียวกัน; ttl 10 วินับจากต้น workflow ชั้นนอก + Stripe roundtrip ของ hook →
  lock อาจหมดก่อนลบ: ยอมรับ (เงินปลอดภัยด้วย cancel แบบ atomic + unique index ของ payment; แย่สุด 5xx — ADR-015 ภาคผนวก 4); AC-555 (1) พิสูจน์ที่ runtime ว่า hook อยู่ใต้ lock;
  46 ไม่มี lock (เหมือนเดิม) — Stripe ตัดสินแบบ atomic ระหว่างยกเลิกกับจ่าย; job กับ webhook authorize พร้อมกัน → unique index เดิม (ADR-024)
- ต้นทุน: 45c เรียก provider เฉพาะ refresh ที่จะลบ session Stripe (retrieve + cancel ต่อ session); 46 +1 cancel ต่อ session ของ membership ที่ `unpaid`
- observability: 45c ใช้ `PAYMENT_SESSION_CANCEL_FAILED` เดิมของ helper; 46 ใช้ prefix เดิมของ GB
- `createHook` มี handler ได้ตัวเดียว: task อื่นที่ต้องใช้ `refreshPaymentCollectionForCartWorkflow.hooks.validate` ต้องรวมกับ handler ของ 45c

### Test plan (PAY-N7)
| ระดับ | AC |
|---|---|
| integration http ทีละไฟล์ (`pay-28-cart-edit-paid-guard.spec.ts`) | AC-555 — red บน develop: (1), (3), (4), (5) (+ mutant ของ (2) ในเครื่อง) |
| unit jest | AC-556, AC-558 |
| integration http ทีละไฟล์ (`group-buy-payment-check.spec.ts`) | AC-557 — red บน develop: (1), (2), (4) |
| regression (CI) | e2e `pay-27-promptpay-amount-changed`, `pay-28-cart-edit-paid-guard`, `pay-30-cart-edit-paid-message`, `fs-38-cart-reprice-retry`, `group-buy-account-orders`, `payments-order-pay` + AC-552–554 |

### Tasks (PAY-N7)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N7a | ☑ #1049 (train #1051) (backend) ย้ายตรรกะ guard ไป `src/lib/` + handler `refreshPaymentCollectionForCartWorkflow.hooks.validate` ยกเลิก PI เฉพาะเมื่อ refresh จะลบ session (กฎข้อ 45) | `src/lib/stripe-session-guard.ts` (ใหม่), `src/api/store/payment-collections/stripe-session-guard.ts`, `src/workflows/hooks/refresh-payment-collection-paid-guard.ts` (ใหม่), unit `__tests__` (guard + hook), `integration-tests/http/pay-28-cart-edit-paid-guard.spec.ts` | ~110 LOC (ย้าย ~70) + ~280 test | AC-555–556 | PR เอกสาร PAY-N7 | — |
| PAY-N7b | ☑ #1050 (train #1051) (backend) `checkMembershipPaymentStep` ยกเลิก PI ก่อนตัดสิน `unpaid` + ตรวจซ้ำเมื่อยกเลิกล้ม (กฎข้อ 46) | `src/workflows/group-buy/membership-payment.ts`, `workflows/group-buy/__tests__/membership-payment.unit.spec.ts`, `integration-tests/http/group-buy-payment-check.spec.ts`, `integration-tests/http/group-buy-payment-closed.spec.ts` | ~40 LOC + ~180 test | AC-557–558 | PAY-N7a (ใช้ helper ใน `src/lib/`) | — |

TDD: test red บน develop ก่อน (บันทึกผล) → แก้ · branch `feat/PAY-N7a-refresh-cancel-before-delete`, `feat/PAY-N7b-gb-cancel-before-expire` จาก `develop` (ทำจริง: N7b stack บน N7a แล้ว merge ผ่าน train #1051) ·
CI: `src/lib/stripe-session-guard.ts` (`*stripe*`), `src/workflows/hooks/*`, `src/api/store/payment-collections/*`, `src/workflows/group-buy/membership-payment.ts` (`*payment*`) → `backend=true` + `refund_email=true`
(`tools/ci/classify-changes.sh:61-67`) → backend-tests + pay-19 · ไม่มี UI (qa ไม่ต้อง) ·
× feature: ไม่แตะ portal payouts/xendit/payee/KYC, `playwright.config.ts`, `ci.yml`; ถ้า feature ติดตั้ง helper http-error ใน `pay-28-cart-edit-paid-guard.spec.ts`/`group-buy-payment-check.spec.ts` test ใหม่อ่าน error ของ axios เฉพาะ `e.response.status`/`data` ·
evidence `docs/evidence/r70/PAY-N7-tests.txt` (ไฟล์เดียวของทั้งสอง task — TASK_ID ของ `e2e/support/evidence-rules.ts` ไม่รับ suffix ตัวเล็ก)

follow-up หลัง r70 (ยังไม่มี task — ROADMAP "follow-up หลัง r70"): TASK_ID regex × suffix `PAY-N7a` · handler query `payment_collection` 2 ครั้ง (review #1049 nit) ·
46a สถานะไม่รู้จักมีแค่ unit (review #1050) · หมายเหตุ release เรื่อง GB give_up · race ms ระหว่าง request (review #1046 nit 3) · จองสต็อกก่อนแสดง QR (ADR-015 ภาคผนวก 3)

### Open questions (PAY-N7)
none

## Follow-up r71 — hygiene ของ PAY-N7 (2026-12-24 — owner "เริ่มเลย")
Status: accepted (owner 2026-12-24 ผ่าน session หลัก) · ตรวจบน develop `26d6d296` · ต่อจากกฎข้อ 46 · AC-562–563 (AC-559 = spec 09, AC-560–561 = spec 01; 520–531 = feature)
ที่มา: ROADMAP "follow-up หลัง r70" ข้อ (b) review #1049 nit, (c) review #1050 · ข้อ (a), (e) ✕ และ (d) คงเป็นหมายเหตุ release — ROADMAP หัวข้อ "follow-up r71" bullet "✕ ปิดไม่ตั้ง task"
Out of scope: พฤติกรรมของกฎ 45/46 (ไม่เปลี่ยน)

### สาเหตุ (ตรวจบน `26d6d296`)
- PAY-N8: `apps/backend/src/workflows/hooks/refresh-payment-collection-paid-guard.ts:47-54` query `payment_collection` (`RESET_COLLECTION_FIELDS`) เพื่อตรวจ ADR-025 แล้ว `checkCollectionStripeSessions`
  (`src/lib/stripe-session-guard.ts:152-159` → `stripeSessionsOfCollection` `:101-122`) query collection เดิมอีกครั้ง — 2 query ต่อ refresh ที่จะลบ session
- PAY-N9: กฎ 46a "สถานะไม่รู้จัก/ไม่มีสถานะ → `error`" (เปลี่ยนจาก ADR-024 เดิมที่นับ `unpaid`) มีแค่ unit AC-558; integration `group-buy-payment-check.spec.ts` describe PAY-N7b (เริ่ม `:527`; test (1)–(4) `:541`–`:611`) ไม่มีเคสนี้

### What Medusa already gives us / Data model / Workflows / API routes
none (โค้ด/test ของเราเอง)

### Business rules (r71 — spec 06)
47. (PAY-N8) handler ของกฎ 45c query `payment_collection` **ครั้งเดียว** ด้วย field รวมของ `RESET_COLLECTION_FIELDS` และ field ของ session ที่ `stripeSessionsOfCollection` ใช้
    (`provider_id`, `data`, `authorized_at`, `payment.id`) → `isResettableCollection` → คัด session ด้วย `isStripeSessionWithIntent` (export อยู่แล้ว `src/lib/stripe-session-guard.ts:31`)
    → `checkStripeSessions(container, sessions, { cancel: true })` (`:128-149`) — ผลทุกกรณีเท่าเดิม (กฎ 45c, ไม่ขอ lock) ·
    **ลบ `checkCollectionStripeSessions`** (`:151-159`) — หลังแก้ไม่มีผู้เรียกใน `src/` (ผู้เรียกเดียวบน `26d6d296` คือ hook นี้ `:5`, `:54`; guard ของ route ใช้ `stripeSessionsOfCollection` + `checkStripeSessions`
    `api/store/payment-collections/stripe-session-guard.ts:4`, `:23`) — ห้ามเก็บ abstraction ที่ไม่มีผู้ใช้ (CLAUDE.md ข้อ 3); `stripeSessionsOfCollection` คงไว้ (guard ใช้)
48. (PAY-N9 — test-only) integration ของกฎ 46a: session ที่ PI มีสถานะที่ provider map เป็น `pending` แต่ไม่ใช่สถานะที่รู้จัก และ session ที่ไม่มี `data.status` หลังตรวจ → ไม่ยกเลิก, `retry` ก่อนเพดาน, `give_up` หลังเพดาน

### Acceptance criteria (r71 — spec 06)
- ☑ #1057 (train #1060) AC-562 (PAY-N8, กฎข้อ 47)
  (1) **จุด red — unit ไฟล์ใหม่** `src/workflows/hooks/__tests__/refresh-payment-collection-paid-guard.query.unit.spec.ts` (ไฟล์เดิมของ PAY-N7a mock lib ทั้งก้อน `:12-13` จึงนับ query จริงไม่ได้):
  mock เฉพาะ `@medusajs/medusa/core-flows` เพื่อจับ handler (แบบไฟล์เดิม `:8-11`) — **ไม่ mock lib** (ใช้ `src/lib/stripe-session-guard.ts` ของจริง); container mock: `query.graph` คืนแถว collection ที่มี
  session Stripe (`provider_id` `pp_stripe-promptpay_stripe`, `data.id`) + field ของ ADR-025 ที่ไม่ resettable, payment module `authorizePaymentSession` throw `NOT_ALLOWED`,
  `retrievePaymentSession` คืน `data.status` `requires_action`, `paymentProviderService_.cancelPayment` resolve, logger/locking แบบ lib unit (`src/lib/__tests__/stripe-session-guard.unit.spec.ts:11-28`) —
  45b จริง → นับ `graph` ที่ `entity === "payment_collection"` = **1** (**ล้มบน develop** — 2: ADR-025 `:48` + `stripeSessionsOfCollection` `:106`), field ที่ขอครอบ `RESET_COLLECTION_FIELDS` และ
  `payment_sessions.provider_id`/`data`/`authorized_at`; ผลเดิม: `cancelPayment` ถูกเรียก 1 ครั้งด้วย `("pp_stripe-promptpay_stripe", { data: { id } })`, `locking.execute`/`acquire` ไม่ถูกเรียก;
  แถวที่ resettable → `graph` 1 ครั้งและ payment module ไม่ถูกเรียก
  (2) **แก้ได้ในไฟล์เดิม** `refresh-payment-collection-paid-guard.unit.spec.ts` (AC-556 (3) — `describe("(3) handler")`): เฉพาะ mock ของ lib (`:12-13` → `checkStripeSessions` + `isStripeSessionWithIntent` ของจริงผ่าน
  `jest.requireActual`), fixture แถวของ `graph` (`:76` — เติม field ของ session ให้ผ่านตัวคัด) และชื่อฟังก์ชัน/รูป argument ที่ assert (`:96`, `:103-104`, `:112`, `:126`:
  `checkCollectionStripeSessions(ctx.container, "pay_col_1", { cancel: true })` → `checkStripeSessions(ctx.container, [<session ที่คัดแล้ว>], { cancel: true })`);
  **ค่าที่คาดต้องคง**: "refresh will not delete" (`:91-97` — `resolve` ไม่ถูกเรียก, ไม่ตรวจ), "refresh will delete" (`:99-107` — ตรวจ 1 ครั้งด้วย `{ cancel: true }`, ไม่เรียก `locking.execute`/`acquire`),
  "errors of the check propagate" (`:109-115` — `rejects.toBe(error)`), "fully refunded collection" (`:117-127` — ไม่ตรวจ); describe (1) `willDeletePaymentSessions`, (2) self-check และ test "only handler" (`:130-136`) ไม่แก้
  (3) lib unit `src/lib/__tests__/stripe-session-guard.unit.spec.ts:30-57` (describe ของ `checkCollectionStripeSessions` ที่ถูกลบ): เปลี่ยนให้เรียก `checkStripeSessions(scope, [session], …)` โดย**ค่าที่คาดคงเดิม**
  (ยกเลิกเมื่อ `cancel: true` + ไม่แตะ locking / ไม่ยกเลิกเมื่อไม่ส่ง `cancel` / ชำระแล้ว → 409 ไม่ยกเลิก) ยกเว้นบรรทัดที่ assert การ resolve query (ไม่มี query แล้ว); describe อื่นของไฟล์ไม่แก้;
  static: `checkCollectionStripeSessions` ไม่มีใน `apps/backend/src/**`
  (4) regression โดยไม่แก้ไฟล์: integration AC-555 (`integration-tests/http/pay-28-cart-edit-paid-guard.spec.ts`) และ AC-552 (`payment-session-guard.spec.ts`); unit AC-553
  (`api/store/payment-collections/__tests__/stripe-session-guard.unit.spec.ts`, `api/store/carts/__tests__/paid-session-guard.unit.spec.ts`)
- ☑ #1058 (train #1060) AC-563 (PAY-N9, กฎข้อ 48) integration ต่อใน describe PAY-N7b ของ `integration-tests/http/group-buy-payment-check.spec.ts`: (1) `retrieve` คืน PI สถานะ `"requires_source"` (ชื่อสถานะ API เก่า — `getStatus` ตกที่ `default` → `pending`)
  ก่อนเพดาน → membership `awaiting_payment`, session อยู่, `cancel` ไม่ถูกเรียก, warn `GROUP_BUY_PAYMENT_CHECK_FAILED` 1 บรรทัด; เลื่อนเวลาเกิน 15 นาที → give_up ทางเดิม (expire + alert เดิม);
  (2) PI ไม่มี field `status` ตั้งแต่สร้าง session (session ไม่มี `data.status` หลังตรวจ เพราะ Payment module 2.23.1 merge `data` — `@medusajs/utils` `mikro-orm-repository.js:238-241`;
  แก้ถ้อยคำตาม review #1058) → ผลแบบเดียวกับ (1); **mutant ในเครื่อง** (ไม่ commit): ให้สถานะไม่รู้จักนับเป็น `unpaid` → (1) และ (2) ล้ม — บันทึกใน `docs/evidence/r71/PAY-N9-tests.txt`; test อื่นของไฟล์ไม่แก้

### Test plan (r71 — spec 06)
unit jest: AC-562 (1)–(3) (red ที่ (1)) · integration http ทีละไฟล์: AC-562 (4) regression (`pay-28-cart-edit-paid-guard.spec.ts`), AC-563 (`group-buy-payment-check.spec.ts`)

### Tasks (r71 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N8 | ☑ #1057 (train #1060) (backend) hook ของกฎ 45c query `payment_collection` ครั้งเดียว + ลบ `checkCollectionStripeSessions` ที่ไม่มีผู้ใช้ (กฎข้อ 47) | `src/workflows/hooks/refresh-payment-collection-paid-guard.ts`, `src/lib/stripe-session-guard.ts` (ลบฟังก์ชัน), `src/workflows/hooks/__tests__/refresh-payment-collection-paid-guard.unit.spec.ts` (แก้ตาม AC-562 (2)), `…/refresh-payment-collection-paid-guard.query.unit.spec.ts` (ใหม่), `src/lib/__tests__/stripe-session-guard.unit.spec.ts` (AC-562 (3)) | ~15 LOC (−10) + ~70 test | AC-562 | PR เอกสาร r71 | — |
| PAY-N9 | ☑ #1058 (train #1060) (test-only) integration กฎ 46a สถานะไม่รู้จัก/ไม่มีสถานะ → retry/give_up (กฎข้อ 48) | `integration-tests/http/group-buy-payment-check.spec.ts` | ~0 + ~60 test | AC-563 | PR เอกสาร r71 | — |

PAY-N8 ∥ PAY-N9 (ไม่มีไฟล์ร่วม) · closure: PAY-N8 แตะ `src/workflows/hooks/*`, `src/lib/*stripe*` → `refund_email=true` (pay-19); PAY-N9 แตะแค่ `integration-tests/` → `backend=true`, `refund_email=false`
(`tools/ci/classify-changes.sh:61-67` ไม่มี `integration-tests/`) · × feature: ถ้า feature ติดตั้ง helper http-error ในไฟล์ integration ที่แตะ test ใหม่อ่าน error ของ axios เฉพาะ `e.response.status`/`data` ·
evidence `docs/evidence/r71/<TASK>-tests.txt` · **ผลจริง**: #1054 (spec) → train #1060 (PAY-N8 #1057, PAY-N9 #1058) · CI flaky 0, pay-19 ผ่าน · ปิด 2026-12-24 ·
follow-up (ยังไม่มี task — ROADMAP "follow-up หลัง r71"): (review #1058) PI ที่เคยมี status แล้วต่อมาไม่มี → นับ `unpaid`/ยกเลิก (ไม่เสี่ยงเงิน); (review #1057) mock `query.graph` ที่ไม่ใช้ใน lib unit

### Open questions (r71 — spec 06)
none

## Follow-up r72 — e2e Stripe จริงของการเปลี่ยนวิธีชำระ/แก้ตะกร้าระหว่าง QR (2026-12-24 — owner "ตามที่คุณเสนอ")
Status: accepted (owner 2026-12-24 ผ่าน session หลัก) · ตรวจบน develop `302f0dc8` · ต่อจากกฎข้อ 48 · AC-564–565 (520–531 = feature)
Goal: v0.9.0 มีด่านกันตัดเงินซ้ำของ r70–r71 — e2e กับ Stripe test mode จริงครอบสองทางที่ลูกค้าทำบ่อยที่ยังไม่มี test
Out of scope: ลำดับ "ยกเลิกก่อนลบ/สร้าง" และ race "จ่ายระหว่างยกเลิก" (กำหนดจังหวะไม่ได้กับ Stripe จริง — พิสูจน์แล้วด้วย integration mock SDK: AC-552, AC-555, AC-557) ·
job หมดเวลาชำระ GB (PAY-N7b) แบบ e2e (ต้องรอ `pay_within_hours` เป็นชั่วโมงหรือแก้เวลาใน DB — ครอบด้วย integration AC-557 + smoke test ของ owner ใน ROADMAP) · โค้ดแอป (test-only)

### สาเหตุ (ตรวจบน `302f0dc8`, path ใต้ `apps/storefront/e2e/`)
- เปลี่ยนพร้อมเพย์ → บัตร: `pay-27-promptpay-amount-changed.spec.ts:321-341` (e) เปลี่ยนหลัง QR **ใหม่** (ผ่านการใส่โค้ดก่อน); `core-19f-switch-payment-method.spec.ts:20` สลับก่อนถึง QR —
  ไม่มีเคส QR **แรก** (ยอดไม่เปลี่ยน — เส้นทาง guard PAY-N6 `POST …/payment-sessions` ตรงๆ) แล้วเปลี่ยนเป็นบัตร
- แก้ตะกร้าระหว่าง QR: `pay-27` (a)–(d) และ `pay-28-cart-edit-paid-guard.spec.ts:123` เปลี่ยนยอดด้วยโค้ดส่วนลด (`updateCartPromotionsWorkflow` + flag) เท่านั้น —
  ไม่มีการแก้จำนวนสินค้า (ทาง `updateLineItemInCartWorkflow` → `refreshCartItemsWorkflow` → hook PAY-N7a) กับ Stripe จริง
- หน้า checkout ไม่มีช่องแก้จำนวนและไม่มี nav หลัก — ลิงก์กลับตะกร้าคือ `back-to-cart-link` (`apps/storefront/src/app/[countryCode]/(checkout)/layout.tsx:17`) → `/cart` แก้ที่ `product-select-button`
  ของแถว แล้วกด `checkout-button` กลับมาชำระใหม่ (flow นี้เป็นทางของ (B))
- helper `Ctx`/`atReview`/`choosePayment`/`cartTotal`/`storeOrders`/`expectRenewedQr` อยู่ใน `pay-27-promptpay-amount-changed.spec.ts:71-137` (รวม `type Ctx`; ไม่ export) → test ใหม่ต่อในไฟล์เดียวกันเพื่อใช้ helper เดิม (ห้าม copy) ·
  ไฟล์ตั้ง `test.use({ evidenceTarget: { feature: "r51", taskId: "PAY-27" } })` ทั้งไฟล์ (`:35`)

### What Medusa already gives us / Data model / Workflows / API routes
none (test-only — ทดสอบพฤติกรรมเดิมของกฎ 44/45)

### Business rules (r72 — spec 06)
49. (PAY-N10 — test-only) e2e Stripe test mode จริง (skip เมื่อไม่มี key แบบ `test.skip(!HAS_STRIPE_UI, NEED_UI)` ของไฟล์เดิม) ต่อใน `e2e/pay-27-promptpay-amount-changed.spec.ts`
    ใช้ helper เดิมของไฟล์ + `support/stripe.ts` (`sessionIntentId`, `retrievePaymentIntent`, `authorizePromptPay`, `cartPaymentState`) + `support/select.ts` (`chooseOption`) — ไม่เขียน helper ซ้ำ;
    (A) QR แรก → เปลี่ยนเป็นบัตร (กฎ 44); (B) QR แสดงอยู่ → แก้จำนวนที่ `/cart` → ชำระใหม่ด้วยพร้อมเพย์ (กฎ 45) — แต่ละ test สร้างลูกค้า/cart ของตัวเอง; title ของ step/expect ไม่มีข้อมูลลูกค้า (กฎ 30d4 spec 07);
    test ใหม่ทั้งสองอยู่ใน `test.describe("PAY-N10 …")` ที่ตั้ง `test.use({ evidenceTarget: { feature: "r72", taskId: "PAY-N10" } })` ของตัวเอง (รูปแบบ `EvidenceTarget` ของ `support/fixtures.ts:91-94`)
    เพื่อไม่เขียน evidence ลงโฟลเดอร์ r51/PAY-27 ของ test เดิม

### Acceptance criteria (r72 — spec 06)
- ☑ #1064 AC-564 (PAY-N10 (A), กฎข้อ 49/44) test ใหม่ "(i) QR แรก (ยอดไม่เปลี่ยน) กดแก้วิธีชำระ เลือกบัตร 4242 → order 1 รายการ และ PI พร้อมเพย์เดิม canceled":
  `atReview(…, PROMPTPAY_PROVIDER)` → `first` = `sessionIntentId(…PROMPTPAY_PROVIDER)` → `edit-payment-button` → URL `step=payment` → `choosePayment(page, CARD_PROVIDER)` → `submit-order-button` →
  หน้า `/order/<id>/confirmed`; `storeOrders` = 1 รายการ ยอด = `cartTotal` ก่อนจ่าย; `retrievePaymentIntent(first).status` = `canceled` และ `latest_charge` = null;
  self-check: ระหว่าง test ไม่มี `promptpay-amount-changed` (ยืนยันว่าเป็นเส้นทาง QR แรก ไม่ใช่ (e))
- ☑ #1064 AC-565 (PAY-N10 (B), กฎข้อ 49/45) test ใหม่ "(j) QR แสดงอยู่ → แก้จำนวนที่ /cart → PI เดิม canceled → ชำระพร้อมเพย์ใหม่ยอดใหม่ได้ order 1 รายการ":
  `atReview(…, PROMPTPAY_PROVIDER)` → `first` + ยอดเดิม → คลิก `back-to-cart-link` → URL `/${CC}/cart` → `chooseOption(<แถว>.getByTestId("product-select-button"), "2")` รอ response ของ server action →
  poll `retrievePaymentIntent(first).status` = `canceled` (ภายใน 15 วินาที — hook PAY-N7a) และ `cartPaymentState` ไม่มี session ของ PI เดิม; `cartTotal` > ยอดเดิม →
  `checkout-button` → ขั้น payment → `choosePayment(page, PROMPTPAY_PROVIDER)` → `submit-order-button` → `promptpay-qr` มองเห็น → PI ใหม่ (`sessionIntentId`) ≠ `first`, `requires_action`,
  `amount` = `round(total × 100)` → `authorizePromptPay` → หน้า confirmed; `storeOrders` = 1 รายการ ยอด = total ใหม่;
  ถ้า `checkout-button` พาไปขั้นอื่น (เช่น `delivery` เพราะ shipping ถูก refresh) builder ทำต่อด้วย helper เดิมของ flow checkout แล้วบันทึกขั้นที่เจอใน evidence (ไม่เปลี่ยนค่าที่คาดเรื่อง PI/order)
- ทั้งสอง: สินค้าใน `cartReadyForPayment` ต้องมีสต็อก ≥ 2 สำหรับ (j) (ถ้าไม่พอ ใช้ helper เดิมที่สร้างสินค้า/สต็อก — ห้ามเขียนใหม่); test เดิมของไฟล์ไม่แก้; ผลรันใน CI (ในเครื่องรันได้เมื่อมี key + `stripe listen` ตาม CLAUDE.md) บันทึกที่ `docs/evidence/r72/PAY-N10-tests.txt`

### Test plan (r72 — spec 06)
e2e prod build + Stripe test mode จริง (CI shard ที่มี secret): AC-564, AC-565 · ไม่มี red บน develop (พฤติกรรมเดิมถูกอยู่แล้ว — test เป็น regression guard ของ v0.9.0);
**mutant ในเครื่อง** (ถ้ามี key; ไม่ commit): ถอดการยกเลิกใน hook PAY-N7a (`refresh-payment-collection-paid-guard.ts` ให้ `return` ทันที) → AC-565 ยังผ่านเพราะ `deletePayment` ของ Medusa ยกเลิก PI ที่ยังไม่จ่ายเองอยู่แล้ว —
บันทึกผลไว้ (แสดงว่า e2e พิสูจน์ "PI เดิมใช้ไม่ได้" ไม่ใช่ "ยกเลิกก่อนลบ" ซึ่งเป็นงานของ integration)

### Tasks (r72 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N10 | ☑ #1064 (test-only) e2e Stripe จริง: QR แรก → บัตร (i) + แก้จำนวนที่ /cart ระหว่าง QR → พร้อมเพย์ใหม่ (j) (กฎข้อ 49) | `apps/storefront/e2e/pay-27-promptpay-amount-changed.spec.ts` | ~0 + ~90 test | AC-564–565 | PR เอกสาร r72 | — |

closure: ไฟล์ e2e ใต้ `apps/storefront/` → `code=true`, `backend=false`, `refund_email=false` (`tools/ci/classify-changes.sh:44`, `:50-59` — pay-27 ไม่อยู่ในรายการ pay-19) → CI รัน `storefront-e2e` (มี Stripe secret) ไม่รัน backend-tests ·
CLAUDE.md: แก้ไฟล์ e2e ใน PR → flaky ในไฟล์ที่แตะทำให้ job ล้มเอง (รัน `pay-27` ทั้งไฟล์ในเครื่องก่อนถ้ามี key) · × feature: ไม่แตะ · branch `feat/PAY-N10-promptpay-switch-qty-e2e` ·
**ผลจริง**: #1063 (spec — review รอบ 2) → PAY-N10 #1064 (review รอบ 2) — CI run 51488509133 shard 5/6: (i) ✓ 8.0s, (j) ✓ 16.5s รันจริงไม่ skip (annotation ของ (j): ขั้นที่ `checkout-button` พาไป = `payment`);
CI head สุดท้าย `7d1a8fff` ทุก job SUCCESS/SKIPPED flaky 0 · ไม่มี UI → ไม่มี qa · ปิด 2026-12-24 ·
follow-up (ยังไม่มี task — ROADMAP "follow-up หลัง r72"): (review #1064) fallback ขั้น delivery (`pay-27…:444-446`) ซ้ำกับ `chooseDelivery` (`support/mixed-cart.ts:112`) — CI ไม่ถูกใช้;
predicate `'"quantity":2'` (`:421`) กว้างกว่า `isUpdateBody` (`sfui-16-select.spec.ts:218`, `core-n4-sign-in-again-link.spec.ts`) — ย้ายเข้า `support/server-action.ts` เมื่อมีผู้ใช้ที่ 3;
mutant ของ (j) ยืนยันในเครื่องไม่ได้ (ต้อง key จริง) — ข้อจำกัดเดิมของกฎ 49 (e2e พิสูจน์ "PI เดิมใช้ไม่ได้" ไม่ใช่ลำดับยกเลิกก่อนลบ)

### Open questions (r72 — spec 06)
none

## Follow-up r73 — จ่ายพร้อมเพย์แล้วยังขึ้น "กำลังรอยืนยัน" (2026-12-25 — owner อนุมัติจากผลทดสอบ)
Status: done (☑ PAY-N11 #1071 ผ่าน train #1077 — ปิด r73 2026-12-25) · ตรวจบน develop `c6176bdb` · ต่อจากกฎข้อ 49 · AC-577–578 (566–575 = spec 01, 576 = spec 09, 579–580 = spec 04; 520–531 = feature)
Goal (owner's words — ผ่าน session หลัก): "จ่ายพร้อมเพย์สำเร็จแล้ว ยังขึ้น 'กำลังรอยืนยัน' จนกว่าจะเปลี่ยนหน้า" → เมื่อ poll เห็นว่าจ่ายแล้ว (succeeded/processing) เปลี่ยนเป็น "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…" ทันที
Out of scope: หน้าชำระเงินของ order ซื้อกลุ่ม (`modules/order/components/order-pay/pay-buttons.tsx` — ใช้ `qr-panel.tsx` ร่วม; backlog) · เปลี่ยนช่วง poll (`PROMPTPAY_POLL_MS` 3 วิ) · webhook/backend

### สาเหตุ (`c6176bdb`, path ใต้ `apps/storefront/src/`)
poll (`modules/checkout/components/promptpay-payment/index.tsx:458-513`) อ่านแค่ `getPromptPayState` = สถานะ **cart** (`lib/util/payment-session.ts:146-154` — `paid` เมื่อ webhook complete cart แล้ว);
สถานะ PI อ่านเฉพาะตอนตรวจซ้ำทุก 5 tick (`PROMPTPAY_STOCK_RECHECK_EVERY` = 15 วิ — กฎ 38i(2)① → `awaitOrder()`) และตอนหมดอายุ → ระหว่าง "จ่ายแล้ว → webhook complete → `finish()` → redirect"
QR + "กำลังรอยืนยันการชำระเงิน…" (`qr-panel.tsx:22`) ค้าง; ตอน `paid` ก็ยังแสดง QR ระหว่างรอ `placeOrder` (`:485-486`); ข้อความของสถานะรอ order อยู่แล้วที่ `promptpay-awaiting-order` (`:519-527`)

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| สถานะ PI ฝั่ง browser | — (Stripe.js `retrievePaymentIntent` ที่ใช้อยู่แล้วใน `expire`/`recheckStock`) | use as-is |
| complete cart / order | `completeCartWorkflow` (ผ่าน `placeOrder` เดิม) | use as-is (ทางสำรองเดิม PAY-6b) |

### Data model / Workflows / API routes
none

### Business rules (r73 — spec 06)
50. (PAY-N11) ขั้น review ระหว่างแสดง QR พร้อมเพย์ (`promptpay-panel`):
    (a) ทุก tick ของ poll ที่ QR แสดงอยู่และไม่มีทางอื่นกำลังตัดสิน (ไม่ `completeFallback`/`finishing`/`awaitingOrder`/`sessionLost`/`submitting`/renew ของ PAY-27/ตรวจซ้ำ 38i ค้าง) อ่านสถานะ PI ด้วย
        `stripe.retrievePaymentIntent(clientSecret)` ของ Stripe.js (ไม่เพิ่ม request ไป backend; single-flight — tick ที่ retrieve เดิมยังไม่จบไม่ยิงซ้ำ);
        ลำดับใน tick: `getPromptPayState` → `promptPayPollAction` เดิม → ถ้า `wait`: **tick ที่ `promptPayRecheckDue(...)` เป็นจริง → เรียกตรวจซ้ำ 38i อย่างเดียว** (ขั้น ① ของ 38i อ่าน PI อยู่แล้ว) ไม่อ่านของกฎนี้ซ้ำ;
        tick อื่น → อ่าน PI ของกฎนี้ — **PI ถูกอ่านไม่เกิน 1 ครั้งต่อ tick**
    (b) `succeeded`/`processing` (`promptPayRecheckIntentAction(status) === "await-order"`) → `setQr(null)` แล้ว `awaitOrder()` — **ทางเดียวกับกฎ 38i(2)①** (ทางสำรอง PAY-6b + เพดาน 10 request เดิม) →
        แสดง `promptpay-awaiting-order` ทันทีใน tick นั้น
    (c) poll เห็น `paid` (cart complete โดย webhook) → ซ่อน QR และแสดง `promptpay-awaiting-order` ก่อน/พร้อมเรียก `finish()` (ไม่ค้าง QR ระหว่างรอ `placeOrder`)
    (d) ข้อความของ `promptpay-awaiting-order` = "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…" (ถ้อยคำของ owner แทน "ได้รับชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…" — ทุกทางที่เข้าสถานะนี้; `e2e/support/sfui-baseline.json` ปรับตาม)
    (e) retrieve ล้ม/สถานะอื่น → ไม่เปลี่ยน (QR อยู่ต่อ); ผลที่กลับมาหลังสถานะเปลี่ยน (QR/secret ใหม่, unmount, `sessionLost`, รอ order แล้ว) ถูกทิ้งแบบ `stale()` ของกฎ 38i(5)
    (f) **ไม่เปลี่ยนโค้ด**: นับถอยหลัง/`expire()`, PAY-27 (กฎ 29), ตรวจซ้ำ 38i (จังหวะ 5 tick เดิม), PAY-N2 (กฎ 40a–c), PAY-N4 (กฎ 42), กฎ 44–49 (PAY-N6..N10 — ไม่ยกเลิก/สร้าง/ลบ session,
        ไม่มี request backend ใหม่), ADR-015 ภาคผนวก 3–4; ช่วง poll 3 วิเดิม — **ผลตามมา**: ทาง "รอ order ผ่าน `expire()`" (กฎ 42) เหลือเฉพาะเมื่อการอ่านของกฎนี้ล้ม/ไม่ทันก่อนหมดอายุ (ยังเป็นตาข่าย ไม่ถอด)
    (g) unit เดิมที่ต้องปรับ **fixture/การกรอง call เท่านั้น** (review #1067 — ค่าที่คาดของพฤติกรรมเดิมคงไว้):
        - `src/pay-38c-promptpay-recheck.test.tsx:299-302` (c): tick 1–4 มี `retrievePaymentIntent` ของกฎนี้แล้ว → ล้าง `calls` หลัง tick ที่ 4 (หรือกรองเฉพาะ call ของ tick ที่ 5) แล้วคาด
          `["retrievePaymentIntent", "checkCartInventory"]` เดิม — ยังพิสูจน์ "38i อ่าน PI ก่อนตรวจ" และพิสูจน์เพิ่มว่า tick ตรวจซ้ำอ่าน PI ครั้งเดียว (a)
        - `src/pay-n2-promptpay-poll-race.test.tsx:118-136` (`showAwaitingOrderViaExpire` — fixture ของ AC-506/กฎ 42): แทน `retrievePaymentIntent.mockResolvedValue(succeeded)` ด้วย `mockImplementation` ที่คืน
          `succeeded` เฉพาะเมื่อ `Date.now() ≥ deadline` ของ QR (fake timer — call จาก `expire()`) และ `requires_action` ก่อนหน้า (call ของ tick) ; ตรวจว่า deadline (`created` −7 วิ) ไม่ตรงกับ tick ของ poll —
          assert เดิมทั้งหมด (`promptpay-awaiting-order`, `placeOrder` ไม่ถูกเรียก, ไม่ renew, ไม่ push) คงไว้ → AC-506 ยังพิสูจน์ทาง `expire()` ได้
        - grep `retrievePaymentIntent` ใน unit อื่น (`src/pay-38-*`, `src/core-114-*`, `src/pay-29-*`, `src/pay-27-*`, `src/pay-n2-*`) แล้วรัน — assert ที่นับจำนวน/ลำดับ call ของ `retrievePaymentIntent`
          ปรับแบบเดียวกัน (ระบุเหตุผลใน PR); assert ของพฤติกรรม (redirect, placeOrder, renew) ห้ามแก้
    (h) (หมายเหตุตอนปิด r73 — qa #1071 D1) **เลิกกล่อง error** "ได้รับชำระเงินแล้ว ระบบกำลังสร้างคำสั่งซื้อของคุณ…" ที่ `finish()` เคยตั้งเมื่อ `placeOrder` ของทางสำรอง
        ได้ผลแบบ processing (เช่น `CART_COMPLETION_IN_PROGRESS`)/network ล้ม — ไม่ใช่ error ของลูกค้า: สถานะรอ order แสดงข้อความเดียวตาม (d) แล้ว poll ต่อ;
        ครบเพดานของกฎข้อ 8 → `promptpay-order-delayed` ตามเดิม · entry ของข้อความนั้นใน `e2e/support/sfui-baseline.json` ถูกลบ

### Acceptance criteria (r73 — spec 06)
- ☑ AC-577 (PAY-N11, กฎ 50 a–e) unit render ของจริงแบบ `src/pay-38c-promptpay-recheck.test.tsx` (fake timer, mock Stripe/server action) ไฟล์ใหม่ `src/pay-n11-promptpay-paid-notice.test.tsx`:
  (1) QR แสดง → tick แรก `retrievePaymentIntent` = `succeeded` → `promptpay-qr` หาย, `promptpay-awaiting-order` แสดงข้อความตามกฎ 50d, `placeOrder` ถูกเรียก (ทางสำรอง) — **ล้มบน develop** (ต้องรอ tick ที่ 5);
  (2) `processing` → ผลเดียวกับ (1); (3) `requires_action` และ retrieve reject → QR อยู่ต่อ; (4) retrieve ค้าง → tick ถัดไปไม่ยิงซ้ำ; resolve หลัง secret เปลี่ยน → ไม่เปลี่ยนสถานะ;
  (5) `getPromptPayState` = `paid` ขณะ `placeOrder` ค้าง → `promptpay-awaiting-order` แสดงก่อน `placeOrder` resolve;
  (6) นับ call **หลัง QR แสดง** (ล้าง mock หลัง `showQr` — call ของ `syncAffiliateBefore`/`openQr` ไม่นับ): ครบ 5 tick ที่ PI `requires_action` → `retrievePaymentIntent` ถูกเรียก 5 ครั้งพอดี (4 จากกฎนี้ + 1 จาก ① ของ 38i — กฎ 50a) และ `checkCartInventory` 1 ครั้ง;
  (7) unit เดิมปรับตามกฎ 50g เท่านั้นแล้วผ่าน: `pay-38c-*` (c) ได้ค่าที่คาดเดิมหลังกรอง call, `pay-n2-*` เคส AC-506 (`showAwaitingOrderViaExpire`) ได้ assert เดิมทั้งหมด, ไฟล์อื่นจาก grep ผ่าน
- ☑ AC-578 (PAY-N11 — ผลจริงรอ CI: เครื่อง builder ไม่มี Stripe key) e2e Stripe test mode จริง `e2e/pay-n11-promptpay-paid-notice.spec.ts` (skip เมื่อไม่มี key แบบ `HAS_STRIPE_UI` เดิม; helper `support/stripe.ts` + helper checkout เดิม ห้ามเขียนซ้ำ):
  ขั้น review พร้อมเพย์ → `promptpay-qr` มองเห็น → **ทันที** `page.route` ให้ POST ที่มี header `next-action` ถูก `abort()` (poll/ทางสำรองไม่ถึง backend — Stripe.js ไม่ถูกกั้น) แล้ว `authorizePromptPay` →
  `promptpay-awaiting-order` มองเห็นภายใน 7 วินาที และ `promptpay-qr` ไม่อยู่ → `unroute` → หน้า `/order/<id>/confirmed`, `storeOrders` = 1 รายการ;
  (บน develop อาจผ่านโดยบังเอิญถ้า tick ที่ 5 ของ 38i ตกในช่วง 7 วินาที — review #1067 — **red test หลักคือ AC-577 (1)**; e2e นี้เป็น regression ของ flow จริง)
  title ของ step/expect ไม่มีข้อมูลลูกค้า (กฎ 30d4 spec 07); e2e `pay-27-*`, `pay-38c-*` (ถ้ามี e2e), `core-19f-*` ผ่าน

### Test plan / Tasks (r73 — spec 06)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| PAY-N11 | ☑ #1071 (train #1077) poll อ่านสถานะ PI ทุก tick ระหว่าง QR (tick ตรวจซ้ำอ่านครั้งเดียว) → จ่ายแล้วขึ้น "ได้รับการชำระเงินแล้ว กำลังสร้างคำสั่งซื้อ…" ทันที (กฎ 50) | `modules/checkout/components/promptpay-payment/index.tsx`, (ถ้าแยก helper) `lib/util/payment-session.ts`, `e2e/support/sfui-baseline.json` (ร่วมกับ CORE-N21), unit ใหม่ + `src/pay-38c-promptpay-recheck.test.tsx`, `src/pay-n2-promptpay-poll-race.test.tsx` (fixture ตามกฎ 50g), e2e ใหม่ | ~40 + ~230 test | AC-577–578 | PR เอกสาร r73 | ✓ (390/1280 ภาพสถานะรอ order) |

∥ ทุก task r73 ยกเว้น **ไฟล์ร่วม `e2e/support/sfui-baseline.json` กับ CORE-N21 (spec 01)** — แนะนำ CORE-N21 merge ก่อน แล้ว PAY-N11 sync develop เก็บทั้งสองฝั่ง · closure `refund_email` (checkout + `src/lib/*`) → CI รัน pay-19 · e2e ใหม่ใช้ Stripe จริง (shard ที่มี secret; ในเครื่องต้องมี key + `stripe listen` ตาม CLAUDE.md) ·
× feature: ไม่แตะ · evidence `docs/evidence/r73/PAY-N11/`

### Open questions (r73 — spec 06)
none — (b) planner เลือกทางเดียวกับกฎ 38i(2)① (`awaitOrder()` + ทางสำรองที่มีเพดาน) แทน `setAwaitingOrder(true)` เฉยๆ เพราะไม่ค้างตลอดไปเมื่อ webhook ไม่มา

## Open questions
- ~~Q10~~ **ตัดสินแล้ว (owner 2026-11-21) = อนุมัติ ADR-025 ทางเลือก 2** → PAY-9 เริ่มได้หลัง GB-20; คำถามเดิม (รอบ 40): อนุมัติ ADR-025 (reset payment collection ของ cart ที่ถูกคืนเงิน)
  หรือให้ storefront สร้าง cart ใหม่ (ไม่ครอบ client อื่น)
- Q1 ยืนยันว่าบัญชี Stripe เป็นนิติบุคคลไทยและเปิดใช้ PromptPay แล้ว (จำเป็นสำหรับ AC-4 ใน test mode)
  — (2026-11-09, รอบ 25) owner **ยังไม่ยืนยัน**: ใช้ Stripe test mode ต่อไป; การยืนยันนี้เป็นข้อ 6 ใน "Go-live checklist" ของ `docs/ops/production.md` (ต้องทำก่อนเปิดร้านจริง) — ไม่มี task
  — (ปิดรอบ 42, 2026-11-24) เพิ่ม Go-live ข้อ 16: บัญชี live ต้องยื่น account application ให้เสร็จ ไม่งั้น refund พร้อมเพย์ส่งอีเมลขอเลขบัญชีถึงลูกค้าไม่ได้ (Q-P14/Q-P15)
- ~~Q2~~ ตัดสินแล้ว (owner, 2026-10-25): production ห้าม `pp_system_default` แบบ D1 ของ ADR-010 (seed + `check:go-live`;
  ไม่กัน admin เปิดเอง) — กฎข้อ 6
- ~~Q3~~ ตัดสินแล้ว (owner, 2026-10-26): **คงเดิมใน v1** — เวลา 10 นาทีของ PromptPay นับจาก `created` ของ PaymentIntent
  (อ่านได้จาก PI เสมอแม้โหลดหน้าใหม่) ไม่เปลี่ยนเป็นนับจากตอนแสดง QR
- ~~Q4~~ ตัดสินแล้ว (ADR-015 accepted, owner 2026-10-26): guard อ่านสถานะผ่าน `paymentModule.authorizePaymentSession` เท่านั้น
  **ไม่มี fallback `paymentIntents.retrieve`** ไม่เรียก Stripe SDK ในโค้ดของเรา — กฎข้อ 7A
- ~~Q5~~ ตัดสินแล้ว (owner 2026-10-26): alert = `logger.error` `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` + อีเมลหา `OPS_ALERT_EMAIL` ทันที
  (env แยกจาก `EVOUCHER_ADMIN_EMAIL` ตั้งค่าเดียวกันได้) — กฎข้อ 7D
- ~~Q6~~ (PAY-6 × PAY-3) payment collection ของ **order** (หน้า `/account/orders/:id/pay` ของ group buy) ไม่มี `cart_id` — ADR-015 กำหนด lock key = `cart_id`
  เท่านั้น ค่าเริ่มต้นที่เสนอ: collection ที่ไม่มี cart ใช้ key = `payment_collection_id` และ AC-12b (complete cart) ไม่ใช้กับหน้า order pay (poll ต่ออย่างเดียว)
  — **owner ยืนยัน 2026-10-26** (บันทึกเป็นภาคผนวกใน ADR-015)
- ~~Q7~~ ตัดสินแล้ว (owner 2026-10-26, ตัดสินใหม่หลัง review #104): payment captured ที่ collection ไม่ผูก order → refund ด้วย script ที่เรียก
  `refundPaymentsWorkflow` (ไม่ใช่ Stripe dashboard) หลังตรวจว่า Medusa ยังไม่ refund เอง — ADR-015 ภาคผนวก 2 (accepted), AC-16b, AC-16c
- Q8 (รอบ 12, review #157 — ยังไม่ต้องตัดสิน ไม่มี task) ถ้าวันหนึ่งเปิด **manual capture** (`capture: false` ของ Stripe provider): guard ที่แพ้ race (หมายเหตุรอบ 6/12)
  ทำให้ Medusa เรียก `cancelPayment` บน PI ที่ `requires_capture` ซึ่ง Stripe **ยกเลิกได้จริง** → payment ของฝั่งที่ชนะอ้าง PI ที่ถูกยกเลิก (capture ไม่ได้) — ต้องทบทวน guard/ADR-015
  ก่อนเปิด manual capture; ตอนนี้ใช้ automatic capture จึงไม่กระทบ
- Q9 (รอบ 12, review #184 — follow-up ไม่บังคับ) จะปรับ mock `cancelPayment` ใน test ของ PAY-3a ให้ throw เมื่อ PI `succeeded` (ตรงกับ Stripe จริง → ฝั่งที่แพ้ได้ 500)
  ในงานเล็กถัดไปที่แตะไฟล์นั้น หรือเปิด task แยก — ค่าเริ่มต้นที่เสนอ: รวมในงานถัดไปที่แตะ test นี้ ไม่เปิด task ใหม่ (พฤติกรรม storefront ไม่ขึ้นกับ code นี้แล้วตามกฎข้อ 9 d2)
