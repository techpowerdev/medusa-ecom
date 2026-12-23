# ADR-015 Medusa ลบ payment session ได้แม้ PaymentIntent ชำระแล้ว (race ตอน QR PromptPay หมดอายุ)

สถานะ: **accepted** (owner 2026-10-26) — เลือก **A + D**, ไม่ทำ B
เกี่ยวข้อง: ADR-007, spec 06 กฎข้อ 3, 4, 7, AC-11, AC-12, task PAY-5 (พบปัญหา), PAY-6 (แก้ตาม ADR นี้) · ภาคผนวก 3 (r70): ปิด TOCTOU ด้วยการยกเลิก PI ก่อนเปลี่ยน session (spec 06 กฎข้อ 44, PAY-N6)

## บริบท
spec 06 กฎข้อ 7 ให้ PAY-5 ยืนยันด้วย test ว่าเมื่อลูกค้าชำระ PromptPay สำเร็จในช่วงระหว่าง storefront อ่านสถานะ PI (ยังไม่ชำระ) กับการสร้าง
session ใหม่ตอน QR หมดอายุ ผลเป็นกรณี (a) (การลบ session เดิมล้ม → poll ต่อได้) หรือ (b) (Medusa ลบ session/ทิ้ง payment ได้)

**ผลที่พบ: กรณี (b)** — Medusa 2.22.1 + `@medusajs/payment-stripe` 2.22.1, Stripe test mode จริง + webhook ผ่าน `stripe listen`
(e2e `apps/storefront/e2e/payments-promptpay-race.spec.ts`, evidence `docs/evidence/payments/PAY-5-tests.txt`):
1. PI PromptPay `requires_action` → authorize test payment → PI `succeeded`
2. ทันทีเรียก `POST /store/payment-collections/:id/payment-sessions` (provider PromptPay เดิม) → **HTTP 200**, ได้ session + PI ใหม่
3. webhook `payment_intent.succeeded` ของ PI เดิมถึง backend (200) แต่ `processPaymentWorkflow` ล้มด้วย
   `PaymentSession with id: payses_… was not found` → ไม่มี payment, cart ไม่ถูก complete
4. หลัง 60 วินาที: PI `succeeded` (เงินถูกตัด) แต่ไม่มี order ที่อ้าง PI นั้น — Stripe ได้ 200 จึงไม่ส่ง webhook ซ้ำ

สาเหตุจากโค้ดของ Medusa 2.22.1 (ไม่ได้แก้):
- `createPaymentSessionsWorkflow` ลบ session เดิมทั้งหมดของ collection ขนานกับการสร้าง session ใหม่
- `StripeBase.deletePayment` เรียก `paymentIntents.cancel` และข้าม error เมื่อ PI เป็น `canceled` หรือ `succeeded` → session ถูกลบจาก DB
  (`StripeBase` เป็น base ของทุก Stripe provider ทั้งบัตรและ PromptPay)
- webhook อ้าง session ด้วย `metadata.session_id` เท่านั้น เมื่อ session ถูกลบจึงผูก PI กับ cart ไม่ได้

## ทางเลือกที่พิจารณา
A. **guard ฝั่ง backend ก่อนลบ session** — middleware บน `POST /store/payment-collections/:id/payment-sessions` ตรวจ session เดิมผ่าน
   payment module ของ Medusa ถ้าชำระแล้วตอบ 409 และไม่ลบ session — ปิดช่องจาก storefront เกือบหมด เหลือ race สั้นๆ (ดู "ความเสี่ยงที่เหลือ")
B. **reconciliation** — job/subscriber หา PI `succeeded` ที่ไม่มี payment ใน Medusa แล้ว complete cart ใหม่หรือ refund อัตโนมัติ — ปิดช่องครบ
   แต่เป็น custom payment code มากที่สุด และ refund นอก `refundPaymentWorkflow` ขัดกฎข้อ 4
C. **storefront ไม่สร้าง session ใหม่อัตโนมัติ** — ให้ผู้ใช้กด "ลองอีกครั้ง" เอง — ลดโอกาสแต่ไม่ปิดช่อง
D. **alert + runbook** — ตรวจจับ webhook ที่หา session ไม่เจอ (log error + อีเมล `OPS_ALERT_EMAIL`) แล้ว ops refund ตาม runbook — ไม่แก้อัตโนมัติ แต่ไม่มีเงินค้างโดยไม่มีใครรู้
E. **แก้ที่ต้นทาง** — issue/PR ที่ Medusa ให้ `deletePayment` ไม่ข้าม `succeeded` แล้ว bump เวอร์ชันผ่าน ADR — ถูกที่สุดระยะยาว แต่ไม่รู้กำหนดเวลา

## การตัดสินใจ
**A + D** (owner 2026-10-26) ไม่ทำ B; C และ E ไม่อยู่ในขอบเขตของ ADR นี้

### A: guard ผ่านกลไกของ Medusa — ไม่เรียก Stripe ตรง
middleware ของเราใน `src/api/middlewares.ts` บน `POST /store/payment-collections/:id/payment-sessions` (ต่อจาก `authenticate("customer", ...)`)
ไม่มีการเรียก Stripe SDK/API ในโค้ดของเรา สถานะ PI อ่านผ่าน `paymentModule.authorizePaymentSession(id)` → provider `authorizePayment` →
`getPaymentStatus` ของ Stripe provider

ตรวจกับ source 2.22.1 แล้ว (`@medusajs/payment` `PaymentModuleService.authorizePaymentSession`, `@medusajs/payment-stripe` `StripeBase.getStatus`):

| สถานะ PI | status จาก provider | ผลของ `authorizePaymentSession` | guard ทำ |
|---|---|---|---|
| `requires_payment_method` / `requires_confirmation` / `requires_action` | `pending` / `requires_more` | update session status แล้ว throw `MedusaError` `NOT_ALLOWED` | `next()` — สร้าง session ใหม่ตามปกติ |
| `canceled` / error | `canceled` / `error` | throw `NOT_ALLOWED` | `next()` |
| `succeeded` | `captured` | สร้าง payment บน collection และ mark captured (ไม่เรียก capture ซ้ำที่ provider) คืน payment | throw `MedusaError(CONFLICT, …, "PAYMENT_ALREADY_COMPLETED")` → 409 |
| `requires_capture` | `authorized` | สร้าง payment คืน payment | 409 เหมือนกัน |
| `processing` (async method) | `pending_authorization` | คืน `null` ไม่ throw | 409 (การชำระกำลังดำเนินอยู่ ห้ามลบ) |

กติกาของ guard:
1. ทำงานเฉพาะเมื่อ collection มี session เดิมของ Stripe provider (`provider_id` ขึ้นต้นด้วย `pp_stripe` — ครอบทั้ง `pp_stripe_stripe` และ
   `pp_stripe-promptpay_stripe`) ที่มี `data.id` (PI id) ไม่ตรงเงื่อนไข → `next()` ทันที
2. session เดิมมี `authorized_at` หรือ payment แล้ว → 409 ทันทีโดยไม่เรียก provider (cart กำลัง/ถูก complete แล้ว)
3. ยังไม่ authorized → เรียก `authorizePaymentSession` ตามตารางข้างบน: แยก `NOT_ALLOWED` ออกจาก error อื่น error อื่น (เช่น Stripe ล่ม)
   → **fail closed** ส่ง error ต่อ (ไม่ `next()`) เพื่อไม่ลบ session ที่ไม่รู้สถานะ storefront ลองใหม่ได้
4. 409 ใช้กลไก PROMO-2 (spec 03 กฎข้อ 13): throw `MedusaError(CONFLICT, message, "PAYMENT_ALREADY_COMPLETED")` และเพิ่ม code นี้ใน allow-list
   ของ `businessErrorHandler` — ห้าม `res.status(409)` ใน middleware
5. ครอบการตรวจด้วย lock ของ Medusa (`Modules.LOCKING`) key = `cart_id` ของ collection (key เดียวกับที่ `processPaymentWorkflow` ใช้) เพื่อไม่ให้
   guard กับ webhook authorize session เดียวกันพร้อมกันจนสร้าง payment ซ้อน
6. เรียก `paymentModule.authorizePaymentSession` ตรงใน middleware ไม่ห่อเป็น workflow ที่ throw 409 หลัง `authorizePaymentSessionStep` —
   compensation ของ step นั้นเรียก `cancelPayment` ซึ่งจะยกเลิก payment ที่เพิ่งสร้าง (การเรียก module เดียวไม่ใช่ logic ข้าม module จึงไม่ขัด
   CLAUDE.md ข้อ 2; การอ่าน link cart ↔ collection ใช้ `query.graph`)

หลัง 409: session เดิมไม่ถูกลบ, webhook `payment_intent.succeeded` ที่มาถึง → `processPaymentWorkflow` เห็น payment อยู่แล้ว → รัน
`capturePaymentWorkflow` (payment มี `captured_at` แล้ว → ไม่สร้าง capture ใหม่ ไม่เรียก provider) → `completeCartAfterPaymentStep` →
`completeCartWorkflow` (`authorizePaymentSession` คืน payment เดิมแบบ idempotent) → order `payment_status=captured`
storefront ได้ code `PAYMENT_ALREADY_COMPLETED` → แสดง `promptpay-awaiting-order` และ poll ต่อ (AC-12)
**builder ต้องยืนยันด้วย integration test** ว่าเส้นทางนี้ complete cart ได้จริงแบบ idempotent (รายละเอียดใน PAY-6) — ถ้าไม่จริง หยุดและรายงาน
planner ห้ามเขียนการ complete cart เอง

ขอบเขต provider — **ทุก Stripe provider (บัตร + PromptPay)**: ADR-007 ตั้ง `capture: true` ทั้งคู่ PI บัตรจึงไป `succeeded` ได้ทันทีที่ confirm
(รวมหลัง 3DS) และ `deletePayment` ข้าม `succeeded` ใน `StripeBase` เหมือนกัน ถ้าหลัง confirm บัตรแล้วมีการสร้าง session ใหม่ (เปลี่ยนวิธีชำระ,
ย้อนหน้า, retry) ก่อน cart complete ก็เกิดกรณี (b) ได้เช่นกัน ต้นทุนคือ Stripe retrieve 1 ครั้งต่อการสร้าง session ใหม่ที่มี session เดิม

### D: alert + runbook (ตาข่ายสำรองของความเสี่ยงที่เหลือ)
- subscriber ของเรา `src/subscribers/payment-webhook-orphan.ts` บน `PaymentWebhookEvents.WebhookReceived` (`payment.webhook_received`
  event เดียวกับ subscriber `payment-webhook-handler` ของ Medusa, subscriberId แยก) อ่านอย่างเดียว: เรียก
  `paymentModule.getWebhookActionAndData(input)` (provider ตรวจ signature) ถ้า action เป็น `captured`/`authorized` และมี `session_id` แต่
  `paymentModule.listPaymentSessions({ id: session_id })` ว่าง → `logger.error` หนึ่งบรรทัด ข้อความขึ้นต้นด้วย
  `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` พร้อม `provider`, `session_id`, `amount`, `payment_intent` (= `data.object.id` ของ event ที่ provider
  ตรวจแล้ว) และ `payment_collection_id`/`cart_id` ถ้ายังหาได้ (builder ตรวจว่า session ถูก soft delete หรือไม่)
- alert (owner ตัดสิน 2026-10-26): `logger.error` ข้างบน **และ** ส่งอีเมลหา `OPS_ALERT_EMAIL` ผ่าน Notification module (Resend ที่มีอยู่)
  ทันที — แจ้งได้แม้ยังไม่มี Sentry (OPS-3); env แยกจาก `EVOUCHER_ADMIN_EMAIL`; ถ้าไม่ตั้ง env → log warn แล้วข้ามการส่ง
  ส่งอีเมลล้มต้องไม่ทำให้ subscriber ล้ม (log error แทน); กฎบน log aggregator จับ `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` เพิ่มได้ภายหลัง
  ไม่เพิ่ม metric/infra ใหม่
- runbook: หัวข้อใหม่ **"เงินถูกตัดแต่ไม่มี order (ADR-015)"** ใน `docs/ops/production.md` — ค้น PI ใน Stripe dashboard → ยืนยันว่าไม่มี order
  อ้าง PI นั้น (admin orders) → refund เต็มจำนวนใน Stripe dashboard → แจ้งลูกค้า → บันทึก PI/ลูกค้า/เวลาในบันทึก incident
- ใช้ Stripe account แยกต่อ environment เพื่อไม่ให้ webhook ของ environment อื่นทำให้ alert ผิด

### การยกเว้น ADR-007 และ spec 06 กฎข้อ 4 (เฉพาะขอบเขตนี้)
- **ADR-007 ("ไม่มีโค้ด payment ที่เขียนเอง")**: ยกเว้นเฉพาะ (1) middleware guard ข้างบน ซึ่งเรียก method สาธารณะของ payment module
  (`authorizePaymentSession`) — r70 ขยาย (owner 2026-12-24, ภาคผนวก 3): และ provider `cancelPayment` ผ่าน `paymentProviderService_` ของ payment module เพื่อยกเลิก PI ที่ยังไม่จ่ายก่อนเปลี่ยน session และ (2) subscriber อ่านอย่างเดียวของ D ทั้งสองไม่เรียก Stripe ตรง ไม่เปลี่ยน provider/config capture ไม่สร้าง/
  refund payment นอก method ของ Medusa และ (3) (รอบ 8, ภาคผนวก 2) script `refund-orphan-payment.ts` ที่ ops รันด้วยมือ เรียก `refundPaymentsWorkflow`
  ของ Medusa — ข้ออื่นของ ADR-007 คงเดิม ยังห้าม custom provider, reconciliation, refund อัตโนมัติ**ในโค้ดของเรา** (หมายเหตุ: Medusa เอง refund อัตโนมัติได้ใน
  compensation ของ `completeCartWorkflow` — ภาคผนวก 2)
- **spec 06 กฎข้อ 4**: "refund ผ่าน `refundPaymentWorkflow` เท่านั้น" ยกเว้น (ก) การ refund **ด้วยมือโดย ops ใน Stripe dashboard ตาม runbook**
  สำหรับ PI ที่ไม่มี payment ใน Medusa (จึง refund ผ่าน workflow ใดไม่ได้) และ (ข) payment captured ที่ collection ไม่ผูก order → `refundPaymentsWorkflow`
  ผ่าน script (ภาคผนวก 2) โค้ดของเราไม่เรียก refund ของ Stripe ตรง ส่วน "ห้ามเรียก Stripe API ตรง นอก provider" คงเดิม (guard เรียกผ่าน provider)
- spec 06 กฎข้อ 7 ต้องปรับถ้อยคำให้สอดคล้อง A + D (ผลที่ยอมรับ: guard ปิดช่องจาก storefront, กรณีที่หลุด = alert + refund ด้วยมือ ไม่ใช่
  แก้อัตโนมัติ) — เป็นงานของ planner ใน spec 06

### ความเสี่ยงที่เหลือ (TOCTOU)
guard ตรวจแล้ว `next()` → `createPaymentSessionsWorkflow` เรียก `deletePayment` (cancel PI) ภายหลัง ระยะห่างระดับสิบ–ร้อยมิลลิวินาที:
- ถ้า cancel ถึง Stripe ก่อนลูกค้าชำระ → PI `canceled` ชำระจาก QR เก่าไม่ได้ ปลอดภัย
- ถ้าลูกค้าชำระสำเร็จในช่วงนั้นพอดี → cancel ล้มด้วย `succeeded` แต่ provider ข้าม → กลับเป็นกรณี (b) → D จับได้ (alert + refund ด้วยมือ)
- PI `processing` ของ method ที่ไม่ได้ตั้งเป็น async → provider คืน `pending` → guard `next()` แต่ `deletePayment` ไม่ข้าม `processing` → การลบล้ม
  (กรณี a) ไม่เสียเงิน
lock ในข้อ 5 ไม่ครอบช่วงนี้เพราะการลบอยู่ใน route ของ Medusa หลัง middleware owner ยอมรับความเสี่ยงที่เหลือนี้พร้อม D
(r70: ช่องนี้ของ route สร้าง session ปิดด้วยภาคผนวก 3 — guard ยกเลิก PI ก่อน `next()`)

## ผลที่ตามมา
- task ถัดไป **PAY-6 (← PAY-5; ใช้กลไก error ของ PROMO-2)** ทำ A + D และทำให้ AC-11/AC-12 ผ่าน:
  - integration (http): session ยังไม่ชำระ → 200 session ใหม่; session ที่ authorize ได้ (`captured`/`authorized`/`pending_authorization`) หรือ
    มี `authorized_at` แล้ว → 409 `{ type: "conflict", code: "PAYMENT_ALREADY_COMPLETED" }` และ session เดิมยังอยู่; error อื่นจาก provider →
    ไม่ลบ session
  - integration: หลัง guard authorize แล้ว รัน `processPaymentWorkflow` ด้วย action `captured` ของ session นั้น → cart complete เป็น order
    `payment_status=captured` มี payment เดียว; รันซ้ำ → ไม่มี capture/order ซ้ำ
  - integration/unit: subscriber D log `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` เมื่อ session หาไม่เจอ และไม่ log เมื่อเจอ
  - e2e: เอา `test.fixme` ของ AC-11 ออก (assert 409 แทน log) + AC-12 ใน storefront; เพิ่มหัวข้อ runbook ใน `docs/ops/production.md`
  - ถ้า diff เกิน ~400 LOC แยก D (subscriber + runbook) เป็น PR ที่สองได้
- จนกว่า PAY-6 merge: test AC-11 เป็น `test.fixme` อ้าง PAY-6 + ADR นี้ (รันยืนยันปัญหาในเครื่องได้ด้วย `E2E_RUN_KNOWN_ISSUES=1`)
- การสร้าง session ใหม่ที่มี session Stripe เดิมช้าขึ้น 1 Stripe retrieve
- ถ้า Medusa แก้ต้นทาง (E) ภายหลัง ให้ทบทวน guard ใน ADR ใหม่ตอน bump เวอร์ชัน

## ภาคผนวก (owner 2026-10-26): payment collection ที่ไม่มี cart
- payment collection ของ **order** (หน้า `/account/orders/:id/pay` เช่น group buy — PAY-3/GB-5) ไม่มี `cart_id` → guard ใช้ lock key =
  `payment_collection_id` แทน (collection ที่มี cart ยังใช้ `cart_id` ตามข้อ 5 เพื่อให้ตรงกับ `processPaymentWorkflow`)
- หน้า order pay ไม่ใช้ทางสำรอง complete cart (spec 06 AC-12b) — เมื่อได้ `PAYMENT_ALREADY_COMPLETED` ให้ poll สถานะ order ต่ออย่างเดียว
- key นี้ไม่ตรงกับ lock ของ `processPaymentWorkflow` (ซึ่งใช้ `cart_id`) → PAY-3/PAY-6 ต้องมี integration test ยืนยันว่า guard กับ webhook
  ไม่สร้าง payment ซ้อนบน collection ของ order; ถ้าซ้อนได้ให้หยุดและรายงาน planner
- ไม่เปลี่ยนส่วนอื่นของ A + D (spec 06 Q6)

## ภาคผนวก 2 (รอบ 8, review #97/#104): refund payment captured ที่ payment collection ไม่ผูก order — **accepted (owner ตัดสินใหม่ 2026-10-26, ปิด spec 06 Q7)**
บริบท: กรณีที่ Medusa **มี** payment captured บน collection ของ cart ที่ complete ไม่ได้ (collection ไม่ผูก order) — `refundPaymentWorkflow` (เอกพจน์ ใช้กับ
order) ล้มในกรณีนี้ ฉบับแรกของภาคผนวกนี้ (refund ด้วยมือใน Stripe dashboard + ยอมรับว่า payment แสดง `captured`) ตั้งบน premise ที่ผิด: core-flows 2.22.1
มี **`refundPaymentsWorkflow`** (`payment/workflows/refund-payments.js`) ที่ refund payment captured ได้**โดยไม่ต้องมี order** (ข้ามการบันทึก order transaction
เมื่อ collection ไม่มี order — Medusa ใช้เองใน `refundPaymentAndRecreatePaymentSessionWorkflow`) ฉบับแรกจึงถูกแทนที่ทั้งหมด
ข้อเท็จจริงเพิ่ม: `completeCartWorkflow` 2.22.1 มี `compensatePaymentIfNeededStep` (complete-cart.js:339) — ถ้าขั้นหลัง `validateCartPaymentsStep` ล้มและ
payment มี `captured_at` แต่ cart ยังไม่มี order → compensation **refund อัตโนมัติ** ผ่าน `refundPaymentsWorkflow` (note "Refunded due to cart completion failure")
แล้วสร้าง session ใหม่ (refund ล้ม → แค่ `logger.error`) ดังนั้น "ไม่มีโค้ดใด refund อัตโนมัติ" ใช้ได้กับ**โค้ดของเรา**เท่านั้น ไม่ใช่โค้ดของ Medusa
ทางเลือก: (1) refund ด้วยมือใน Stripe dashboard (ฉบับแรก — Medusa ไม่รู้ว่า refund แล้ว) (2) ให้ complete cart อย่างเดียว (3) script ในโปรเจกต์เรียก
`refundPaymentsWorkflow` ของ Medusa
การตัดสิน (owner 2026-10-26): **(3)** — script `apps/backend/src/scripts/refund-orphan-payment.ts` รันด้วย `medusa exec` รับ payment id แล้วเรียก
`refundPaymentsWorkflow` (ผ่าน provider ไม่เรียก Stripe ตรง ตรงกับ ADR-007); script ต้องตรวจว่า payment captured, collection ไม่ผูก order และยังมียอดที่ refund ได้
(refund แล้ว → ไม่ refund ซ้ำ จบด้วยข้อความบอกสถานะ) runbook ใน `docs/ops/production.md` ต้องมีขั้นตามลำดับ:
1. ลองให้ cart complete ก่อน (ลูกค้าเปิดหน้า checkout ของ cart นั้น — spec 06 AC-12b) ถ้าได้ order → refund ผ่าน admin ตามปกติ (ถ้าต้องการ)
2. **ตรวจก่อน refund**: ดู `refunds` จาก `GET /admin/payments/:id` และสถานะ refund ของ PI ใน Stripe — ถ้า Medusa refund ไปแล้ว (เช่น note
   "Refunded due to cart completion failure") ข้ามขั้น 3
3. ยังไม่ refund → รัน `medusa exec ./src/scripts/refund-orphan-payment.ts <payment_id>`
4. ให้ลูกค้า logout เพื่อทิ้ง cart เดิม แล้วเฝ้าหน้า Orders ของ admin จนพ้นช่วงที่ Stripe retry webhook (สูงสุด 3 วันใน live mode) — ถ้ามี order ของ cart/PI นี้โผล่:
   **ห้าม fulfill และห้าม cancel** (`cancelOrderWorkflow` จะ refund ซ้ำ) ให้บันทึกใน incident
5. บันทึก payment id ของ Medusa + PI + ลูกค้า + เวลา + ผลของขั้น 2/3 ใน incident
ผลที่ตามมา: สถานะ refund ใน Medusa ตรงกับ Stripe; มีโค้ด payment ของเราเพิ่ม 1 script ที่เรียก workflow ของ Medusa (ข้อยกเว้น ADR-007 ข้อ (3) ด้านบน)

## ภาคผนวก 3 (r70, 2026-12-24): ปิด TOCTOU ของ guard ด้วย "ยกเลิกก่อนแล้วค่อยเปลี่ยน"
สถานะ: **accepted** (owner 2026-12-24 — ทิศทาง "ยกเลิกก่อนแล้วค่อยเปลี่ยน" + กลไก M1 (spec 06 Q-R70-1 = ก) + ขยายข้อยกเว้น ADR-007 ข้อ (1); follow-up route อื่น Q-R70-2 = ก)
เกี่ยวข้อง: spec 06 กฎข้อ 44, AC-552–554, task PAY-N6 (☑ #1047) · ADR-024 (race GB หมดเวลา), ADR-036 (route แก้ cart) — ขยายในภาคผนวก 4 (PAY-N7a/b)

### บริบท
"ความเสี่ยงที่เหลือ (TOCTOU)" ด้านบน: guard อ่าน PI ยังไม่จ่าย → `next()` → `createPaymentSessionsWorkflow` → `deletePaymentSessionsWorkflow` → provider `deletePayment`
ซึ่ง **ข้าม** PI `succeeded` (`@medusajs/payment-stripe` 2.23.1 `dist/core/stripe-base.js:225-231` ignore `canceled` + `succeeded`) → ลูกค้าที่ยืนยันในแอปธนาคารช่วงนั้นถูกตัดเงิน
แต่ session ถูกลบ → ไม่มี order, ลูกค้าเห็น QR/ฟอร์มบัตรใหม่และจ่ายซ้ำได้ — เหลือแค่ D (alert + ops คืนเงินด้วยมือ; พร้อมเพย์คืนเงินยาก — Stripe อีเมลขอเลขบัญชี)
ตรวจเพิ่มบน 2.23.1 (แก้ตาม review #1047): `deletePaymentSessionsStep` (`core-flows/dist/payment-collection/steps/delete-payment-sessions.js:37-47`) log error ของการลบทีละ session
แต่ `deletePaymentSessionsWorkflow` (`workflows/delete-payment-sessions.js:26-33`) ตามด้วย `validateDeletedPaymentSessionsStep` → ลบไม่ครบ = workflow ล้ม (route ตอบ 5xx, compensation สร้าง session ที่ลบไปแล้วคืน)
และไม่ถึง `tryCreatePaymentSessionStep` — ช่องที่เหลือจึงเป็นเฉพาะกรณีที่ `deletePayment` **ไม่ล้ม** คือ PI `succeeded` ที่ provider ข้าม (ยืนยันใน evidence `docs/evidence/r70/PAY-N6-tests.txt` red ของ AC-552 (4))

### ข้อเท็จจริงที่ตรวจแล้ว (2.23.1)
- Stripe: cancel ได้เฉพาะ `requires_payment_method`, `requires_capture`, `requires_confirmation`, `requires_action` และ `processing` "in rare cases";
  สถานะอื่น (รวม `succeeded`, `canceled`) → error; ยกเลิกแล้ว "no additional charges are made" ([API cancel](https://docs.stripe.com/api/payment_intents/cancel)) —
  Stripe ตัดสินแบบ atomic: cancel สำเร็จ = QR เดิมจ่ายไม่ได้แล้ว; PromptPay ไป `requires_action` → `succeeded` ([PromptPay](https://docs.stripe.com/payments/promptpay/accept-a-payment?payment-ui=direct-api))
- provider `cancelPayment` (`stripe-base.js:187-189`) = `cancelPaymentIntent(input, [canceled])` (`:190-207`): ไม่มี `data.id` → คืนเฉย; error ที่ `payment_intent.status` = `canceled` → คืนเฉย;
  **error อื่นทั้งหมด (รวม `succeeded`/`processing`) → throw `Error` ธรรมดา** จาก `buildError` (`:555-558` — ไม่มีสถานะ PI ใน error) — ต่างจาก `deletePayment` ที่ข้าม `succeeded`
- Payment module **ไม่มี** method สาธารณะที่ยกเลิก PI ของ session (`IPaymentModuleService` — `@medusajs/types` 2.23.1 `dist/payment/service.d.ts`):
  `cancelPayment(paymentId)` ต้องมี Payment (`payment-module.js:611-621`; session ที่ยังไม่จ่ายไม่มี), `deletePaymentSession` เรียก `deletePayment` (ข้าม `succeeded` — `:217-223`),
  `updatePaymentSession` เรียก `updatePayment` (ไม่ยกเลิก) — provider เข้าถึงได้ผ่าน `paymentProviderService_.cancelPayment(providerId, input)` (field ของ module service `:44`,
  `payment-provider.js:67-70` → `retrieveProvider(providerId).cancelPayment(input)`) ซึ่งเป็น field ภายใน (ไม่อยู่ใน type สาธารณะ)

### ทางเลือก
1. **คงเดิม** (A + D) — ปิดไม่ได้ ช่องยังเกิดได้ทุกครั้งที่เปลี่ยน session
2. **ยกเลิกก่อนแล้วค่อยเปลี่ยน** (owner เลือก) — guard ยกเลิก PI ของ session เดิมใต้ lock เดิมก่อน `next()`; ยกเลิกไม่ได้ → ตรวจซ้ำ → 409 — กลไกเรียก provider:
   - **M1 (เลือก — owner 2026-12-24)**: `paymentProviderService_.cancelPayment` ของ payment module — ใช้โค้ด provider ของ Medusa ตรงตัว (key/config/การตีความ error ของ Medusa) ไม่เพิ่ม dependency
     ไม่เรียก Stripe SDK ในโค้ดเรา (คงคำตัดสิน Q4); เสี่ยงที่ชื่อ field ภายในเปลี่ยนตอน bump → ตรวจ runtime แล้ว fail closed + integration test ล้มเอง
   - M2 (ไม่เลือก): เรียก Stripe SDK `paymentIntents.cancel` ตรง — เพิ่ม dependency `stripe` + อ่าน key เอง + ตีความ error เอง ขัด Q4/กฎข้อ 7A และ ADR-007 มากกว่า M1
   - M3 (ไม่เลือก): custom provider (subclass `deletePayment` ไม่ข้าม `succeeded`) — แก้ต้นทางทุก flow (ลบไม่ได้ → `validateDeletedPaymentSessionsStep` ทำให้ route ตอบ 5xx และ session เดิมคงอยู่)
     แต่ขัด ADR-007 (ห้าม custom provider: ต้องลงทะเบียน provider ของเราแทน `@medusajs/medusa/payment-stripe` และดูแลตอน bump) — เหตุผลนี้ยังใช้ (แก้ตาม review #1047: ฉบับก่อนอ้างว่า 2.23.1 สร้าง session ใหม่ต่อ — ไม่จริง)
   - M0 (ไม่เลือก — owner ถามเพิ่ม 2026-12-24): **PaymentIntent เดียวรับทั้งบัตรและพร้อมเพย์** (session เดียวของ `pp_stripe_stripe` ส่ง `payment_method_types: ["card","promptpay"]` —
     `normalizePaymentIntentParameters` `stripe-base.js:48-83` รองรับ; `getStatus`/webhook ไม่ผูกกับวิธีชำระ) แล้ว confirm PI เดิมด้วยวิธีใหม่แทนการสร้าง PI ใหม่ — เหตุผลที่ไม่เลือก:
     (1) docs ของ Stripe ไม่ยืนยันว่า confirm PI ที่ `requires_action` ด้วยบัตรทำให้ QR/`next_action` เดิมใช้จ่ายไม่ได้ทันที หรือกรณีลูกค้ายืนยันในแอปธนาคารพร้อมกับ confirm บัตร
     ([confirm](https://docs.stripe.com/api/payment_intents/confirm), [lifecycle](https://docs.stripe.com/payments/paymentintents/lifecycle) — "No double charges" ใน
     [payment-intents](https://docs.stripe.com/payments/payment-intents) เป็นข้อดีทั่วไป และหน้าเดียวกันระบุว่า PI มีได้หลาย Charge) ต่างจาก cancel ที่ระบุชัดว่า "invalidates the PaymentIntent";
     (2) Medusa ยังลบ session/สร้าง PI ใหม่ตอนยอดเปลี่ยน (`refreshPaymentCollectionForCartWorkflow`), ทุกครั้งที่เรียก route สร้าง session (renew QR PAY-27) และ PAY-38c ยังต้องยกเลิก → ยังต้องมี guard แบบ M1;
     (3) งาน 6–9 task (provider/region/seed/prod-guards, storefront checkout/order pay/group-buy, ชื่อวิธีชำระที่ผูก `provider_id`, e2e ~20 ไฟล์, ADR-007/023/036) + migration session/order เก่าของ provider พร้อมเพย์
3. **reconciliation อัตโนมัติ** (ทางเลือก B เดิม) — ยังไม่ทำ (เหตุผลเดิม)
4. **แก้ต้นทางที่ Medusa** (ทางเลือก E เดิม) — ยังเปิดได้ภายหลัง ไม่รอ

### การตัดสินใจ
ทางเลือก 2 ด้วย M1 (owner 2026-12-24 — Q-R70-1 = ก) เฉพาะ `POST /store/payment-collections/:id/payment-sessions` (`guardPaidStripeSession`):
1. **อ่านสถานะก่อนยกเลิก**: ตรวจตามกติกาเดิมข้อ 1–3 ครบทุก session ก่อน แล้วยกเลิกเฉพาะ PI ที่ยังไม่จ่าย (`requires_payment_method`/`requires_confirmation`/`requires_action`);
   `processing` → **ห้ามยกเลิก** 409 (กำลังชำระ — Stripe ยกเลิก `processing` ได้ "in rare cases" ไม่ให้เกิด); `succeeded`/`requires_capture` → 409 เดิม; `canceled` → ไม่ยกเลิกซ้ำ ไปต่อ; สถานะอื่น → fail closed
2. ยกเลิกใต้ lock เดิม → สำเร็จ → `next()` (route ของ Medusa ลบ session; `deletePayment` เจอ PI `canceled` → ข้าม)
3. **ยกเลิกล้ม → ตรวจสถานะจริงซ้ำ** (`authorizePaymentSession`): จ่ายแล้ว/กำลังชำระ → 409 `PAYMENT_ALREADY_COMPLETED` (session เดิมคงอยู่); ยังเปิดอยู่ (เช่น Stripe ล่ม) → fail closed (ไม่ `next()`)
ข้อ 1 และ 3 owner รับจากการเทียบกับอีกโปรเจกต์ (2026-12-24) · รายละเอียดที่ทดสอบได้: spec 06 กฎข้อ 44 (integration แยกต่อสถานะ — AC-552)

### ผลที่ตามมา
- TOCTOU ของ route สร้าง session ปิด: ช่วงระหว่างอ่านกับยกเลิกอยู่ใต้การตัดสินของ Stripe ไม่ใช่ของเรา → D เหลือเป็นตาข่ายของ flow อื่น (ข้อสุดท้าย)
- ข้อยกเว้น ADR-007 ข้อ (1) ขยาย (owner ยืนยัน 2026-12-24): guard เรียก `authorizePaymentSession` (สาธารณะ) **และ** provider `cancelPayment` ผ่าน provider service ของ payment module (ภายใน — M1)
  ยังไม่เรียก Stripe SDK/API ในโค้ดของเรา ไม่เปลี่ยน provider/config capture — ตอน bump Medusa ต้องตรวจว่า field/พฤติกรรม `cancelPaymentIntent` ยังเหมือนเดิม (integration AC-552 ล้มเองถ้าเปลี่ยน)
- ต้นทุน: Stripe cancel +1 ครั้งต่อการเปลี่ยน session ที่มี session Stripe เดิม (cancel ของ route ภายหลังเจอ `canceled` → ข้าม) ภายใต้ lock เดิม
- ยกเลิกแล้วแต่ route ของ Medusa ล้มก่อนลบ → session เดิมคงอยู่กับ PI `canceled` (จ่ายไม่ได้ — storefront จัดการ PI `canceled` อยู่แล้ว: PAY-14 กฎข้อ 16, PAY-27);
  ลบแล้วสร้างใหม่ล้ม → compensation ของ Medusa สร้าง session คืน (PI ใหม่) หรือไม่มี session — ไม่มีกรณีตัดเงิน
- webhook `payment_intent.canceled` ไม่เพิ่มจำนวน (route ยกเลิก PI เดิมอยู่แล้ว แค่เร็วขึ้นระดับ ms) — action `canceled` ไม่มี subscriber ของเราจับ
- **ยังไม่ครอบ** (route อื่นที่ Medusa ลบ session หลังเราตรวจ): route แก้ cart ของ ADR-036 (`refreshPaymentCollectionForCartWorkflow` ลบเฉพาะเมื่อยอดเปลี่ยน
  — ยกเลิกทุกครั้งที่แก้ cart จะทำให้ QR ที่ยังใช้ได้ตาย จึงใช้กลไกเดียวกันตรงๆ ไม่ได้) และ job หมดเวลาชำระของ group buy (ADR-024 — ตรวจแล้ว `deletePaymentSessionsWorkflow`) → D เป็นตาข่ายเดิม
  จนถึง follow-up PAY-N7 หลัง PAY-N6 merge (Q-R70-2 = ก — helper ร่วม; ภาคผนวก 4)
- **เรื่องแยก ไม่อยู่ใน r70**: "สร้าง order + จองสต็อกก่อนแสดง QR" ด้วย `pending_authorization` ของ Medusa (≥ 2.17.2) — provider Stripe map `requires_action` → `requires_more`
  (`stripe-base.js:438-442`) ไม่ใช่ `pending_authorization` จึงต้อง override การ map + เขียน job หมดเวลาเอง → ถ้าจะทำต้องมี ADR ของตัวเอง

## ภาคผนวก 4 (r70 PAY-N7, 2026-12-24): ยกเลิกก่อนลบที่ route แก้ cart และ job หมดเวลาชำระ GB
สถานะ: **accepted** (ทิศทาง owner 2026-12-24 Q-R70-2 = ก — กลไกตามโค้ด 2.23.1 ด้านล่าง ไม่มีทางเลือกที่ต้องให้ owner ตัดสินเพิ่ม) · spec 06 กฎข้อ 45–46, AC-555–558, PAY-N7a/N7b

### ข้อเท็จจริง (develop `e4156ffd` + `node_modules` 2.23.1)
- **route แก้ cart** (แก้ตาม review #1048): session ถูกลบใน `refreshPaymentCollectionForCartWorkflow` (`core-flows/dist/cart/workflows/refresh-payment-collection.js`):
  hook **`validate`** (`:84-87`, รับ `{ input, cart }`) → `when("should-update-payment-collection")` (`:88-94`: ลบเมื่อ `raw_amount` ≠ `raw_total` หรือสกุลเงินต่าง) →
  `deletePaymentSessionsWorkflow` ขนานกับ update collection (`:114-116`) — hook รัน**ก่อนลบ** และยังไม่มี handler ในโค้ดเรา (`createHook` มี handler ได้ตัวเดียว)
- ผู้เรียกจริงทั้งหมดเรียกแบบ `runAsStep` (ไม่มีผู้เรียก refresh ตรงๆ ในโค้ดเรา):
  - **ผ่าน `refreshCartItemsWorkflow`** (`refresh-cart-items.js:178` — เรียก refresh ทุกครั้ง; ส่วน `updateCartPromotionsWorkflow` ข้างในได้ `force_refresh_payment_collection: false` `:159-165`):
    `addToCartWorkflow` (`add-to-cart.js:253`), `updateLineItemInCartWorkflow` (`update-line-item-in-cart.js:231`), `deleteLineItemsWorkflow` (`line-item/workflows/delete-line-items.js:46`),
    `updateCartWorkflow` (`update-cart.js:283`), `addShippingMethodToCartWorkflow` (`add-shipping-method-to-cart.js:138`), `transferCartCustomerWorkflow` (`transfer-cart-customer.js:85`)
  - **ตรง เฉพาะเมื่อ `force_refresh_payment_collection === true`**: `updateCartPromotionsWorkflow` (`update-cart-promotions.js:133-137`) และ `updateTaxLinesWorkflow` (`update-tax-lines.js:137-140`) —
    flag นี้ส่งเฉพาะจาก store route `/store/carts/:id/promotions` และ `/taxes` ของ Medusa
  - `createCartWorkflow` (`create-carts.js:223`) — cart ใหม่ไม่มี collection → ไม่ลบ
  - **GB join ไม่ลบ session**: `applyGroupCodeStep` (`workflows/group-buy/join-group.ts:246-257`) เรียก `updateCartPromotionsWorkflow` โดยไม่ส่ง flag → ไม่ refresh → ไม่มีช่องให้ปิดที่ join
    (ยอดของ collection ค้างจนกว่า refresh/route ถัดไปจะซิงก์ — พฤติกรรมเดิม)
- **lock**: เมื่อเป็น sub-workflow (`runAsStep` ตั้ง `parentStepIdempotencyKey` — `workflows-sdk/dist/utils/composer/create-workflow.js:173`) `acquireLockStep`/`releaseLockStep`
  **skip** (`core-flows/dist/locking/steps/acquire-lock.js:27-30`, `release-lock.js:25-27` — ไม่มี `executeOnSubWorkflow`) → lock ที่ `refresh-payment-collection.js:79-83` และของ
  `refreshCartItemsWorkflow` (`:84-88`) ไม่ทำงานใน route ใด; hook อยู่ใต้ lock ของ **workflow ชั้นนอก** ที่ key = cart id ทุกตัว timeout 2 วิ **ttl 10 วิ**:
  `add-to-cart.js:95-98`, `update-line-item-in-cart.js:144-147`, `delete-line-items.js:36-39`, `update-cart.js:122-125`, `add-shipping-method-to-cart.js:49-52`, `transfer-cart-customer.js:72-75`,
  `update-cart-promotions.js:64-67`, `update-tax-lines.js:105-108` — key เดียวกับ guard และ `processPaymentWorkflow` (`payment/workflows/process-payment.js:93-96`, timeout 30 วิ)
  — ttl นับตั้งแต่ workflow ชั้นนอก**เริ่ม** (ก่อน pricing/inventory/tax/promotion) ไม่ใช่ก่อน hook; hook เพิ่ม Stripe roundtrip (retrieve + cancel ต่อ session) ก่อน `deletePayment`
- PAY-28 middleware (`api/store/carts/paid-session-guard.ts`) ตรวจแบบไม่ยกเลิกแล้วปล่อย lock ก่อน workflow → ช่องเดียวกับ ADR-015 A
- **job หมดเวลาชำระ GB** (`jobs/group-buy-deadline.ts:93-112`): `checkGroupBuyMembershipPaymentWorkflow` (ไม่มี lock — `workflows/group-buy/membership-payment.ts:387-402`) ตัดสิน `unpaid` →
  `expireGroupBuyMembershipPaymentWorkflow` (lock `group_buy:membership:<id>` `:75-76, :251-264`) → ยกเลิก membership/order → `deleteMemberPaymentSessionsStep` (`:209-249` —
  `deletePaymentSessionsWorkflow`, provider `deletePayment` ข้าม `succeeded`) → ลูกค้าจ่ายในช่วงตรวจ→ลบ = เงินเข้า ไม่มี order, session ถูกลบ → ตาข่าย D (ADR-024 "race ที่เหลือ")

### การตัดสินใจ
1. **cart (PAY-N7a)**: handler ของ `refreshPaymentCollectionForCartWorkflow.hooks.validate` ทำนายด้วยเงื่อนไขเดียวกับ `when` ของ Medusa ว่าจะลบ session หรือไม่ —
   ไม่ลบ → ไม่ทำอะไร (QR ที่ยังใช้ได้ไม่ตาย); จะลบ → ตรวจ + ยกเลิกแบบกฎข้อ 44 **โดยไม่ขอ lock ซ้ำ** (อยู่ใต้ lock cart id ของ workflow ชั้นนอกแล้ว — `locking.execute` key เดิมจะรอตัวเองจนหมดเวลา) —
   ชำระแล้ว/กำลังชำระ → throw 409 ใน hook (workflow หยุด + compensation ของ Medusa) — ไม่ใช้ทาง: ยกเลิกใน middleware ทุกครั้ง (ฆ่า QR เมื่อยอดไม่เปลี่ยน), hook อื่น
   (`refreshCartItemsWorkflow.hooks.beforeRefreshingPaymentCollection` ครอบแค่ workflow เดียวและถูกใช้แล้ว — `workflows/hooks/refresh-cart-orphan-shipping.ts`)
2. **GB (PAY-N7b)**: ยกเลิก PI ใน `checkMembershipPaymentStep` เมื่อผลตรวจเป็น `unpaid` ก่อนคืนผล → ยกเลิกไม่ได้ → ตรวจซ้ำ: จ่ายแล้ว → `paid` (capture → ได้ order ตามภาคผนวก ADR-024 ข้อ 1),
   กำลังชำระ/ตรวจไม่ได้ → `retry` (เพดาน 15 นาทีเดิม) — ไม่ยกเลิกใน `deleteMemberPaymentSessionsStep` เพราะตอนนั้น membership/order ถูกยกเลิกไปแล้ว
   **เปลี่ยนพฤติกรรมของ ADR-024 ภาคผนวก ข้อ 2 (review #1048 nit)**: session `not_allowed` ที่ `data.status` ไม่ใช่ `requires_payment_method`/`requires_confirmation`/`requires_action`/`canceled`/`processing`
   (สถานะไม่รู้จักหรือไม่มีสถานะ) เดิมนับเป็น `unpaid` (expire ทันที) → ใหม่นับเป็น `error` (`retry` จนเพดาน 15 นาที แล้ว `give_up` + alert เดิม) — เหตุผล: ยกเลิกแบบเข้มงวดไม่ได้กับสถานะที่ไม่รู้ จึงไม่ยกเลิกสิทธิ์ทันที
3. ตรรกะตรวจ + ยกเลิกย้ายเป็น helper ใน `src/lib/` (ผู้ใช้ 3 ที่: guard, hook, job) — การอ้าง `paymentProviderService_` ยังมีที่เดียว

### ผลที่ตามมา
- ช่องของ ADR-036 และ ADR-024 ปิดแบบเดียวกับภาคผนวก 3; D เหลือเป็นตาข่ายของกรณี give_up (provider ล่มเกิน 15 นาที) และ flow ที่ไม่ผ่าน Medusa
- hook ใช้ handler ตัวเดียวของ `refreshPaymentCollectionForCartWorkflow.hooks.validate` — task อื่นที่ต้องใช้ hook นี้ต้องรวม handler
- ตอน bump Medusa: เทียบเงื่อนไข `when("should-update-payment-collection")` และตำแหน่ง hook กับ handler (unit ล็อกเงื่อนไข — AC-555)
- **lock หมดอายุระหว่าง hook** (ttl 10 วิของ workflow ชั้นนอกนับจากต้น workflow + Stripe roundtrip ของ hook): ความปลอดภัยของเงินไม่พึ่ง lock — ยกเลิก PI สำเร็จแล้ว PI จ่ายไม่ได้อีก
  (Stripe ตัดสินแบบ atomic) ส่วน PI ที่จ่ายแล้ว cancel ล้ม → hook throw ก่อนลบ; ถ้า lock หมดแล้ว webhook (`processPaymentWorkflow`) เข้ามา authorize session เดียวกันพร้อมการตรวจซ้ำของ hook →
  unique index ของ payment (ADR-024 ภาคผนวก) ให้ฝั่งที่แพ้ error → hook throw (5xx) session เดิมอยู่ webhook complete cart ได้ — ผลเสียแย่สุดคือการแก้ cart ครั้งนั้นตอบ 5xx →
  **ยอมรับ ไม่ตั้ง timeout ของ cancel และไม่ขยาย ttl ของ Medusa** (lock มีไว้กัน payment ซ้อน ซึ่ง unique index กันซ้ำอยู่แล้ว)
- hook ยกเลิก PI สำเร็จแต่ step หลัง hook ของ workflow ชั้นนอกล้ม (ก่อน/ระหว่างลบ) → session เดิมที่ PI `canceled` ค้าง หรือ compensation ของ `deletePaymentSessionsStep` สร้าง session ใหม่ (PI ใหม่) —
  ยอมรับ: ไม่มีกรณีตัดเงิน และ storefront จัดการ session ที่ PI `canceled` อยู่แล้ว (PAY-14 กฎข้อ 16, PAY-27)
