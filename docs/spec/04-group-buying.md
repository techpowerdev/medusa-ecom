# 04 Group buying — ส่วนลดแบบมีเป้าหมายและจำกัดเวลา

สถานะ: in-progress (รอบ 40b 2026-11-21: owner ไม่ยอมรับ race ของกฎข้อ 43 → GB-20b ☐ กฎข้อ 50, AC-68, ADR-024 ภาคผนวก 2026-11-21;
รอบ 40 2026-11-21: การทดสอบ manual → GB-20..GB-25 ☐ หัวข้อ "Follow-up รอบ 40" กฎข้อ 42–49, AC-62..67, ADR-024/ADR-026 accepted 2026-11-21, Q24 = ก / Q25 อนุมัติ; GB-19 ไม่ใช้ (เคยเสนอใน Q23);
ปิดรอบ 37 2026-11-19: ☑ GB-18 #414 (AC-61); Q23 = ก (owner 2026-11-19) คงข้อจำกัดของกฎข้อ 41f — ไม่เปิด GB-19; ไม่มี task เปิดค้างใน spec นี้;
รอบ 37 2026-11-18: owner ตัดสินข้อ ก (1) ของ ROADMAP ปิดรอบ 36 = ก "backend ตอบ 400 เมื่อส่วนลด fixed ≥ ราคาของ variant" (รับทราบว่ากันได้แค่ตอนสร้าง) → GB-18 ☐ owner สั่งทำแล้ว — กฎข้อ 41, AC-61, คำถาม Q23 (กันตอนแก้ผ่าน hook ของ Medusa — ไม่บล็อก GB-18);
เดิม: draft (ปรับดีไซน์ 2026-10-25 ตามความต้องการของเจ้าของ: ใช้ flow แบบ draft order เหมือนตัวอย่าง Quotes ของ Medusa;
ปรับ membership หลายออเดอร์ต่อคน + exclusivity ตาม ADR-009; 2026-10-25 แก้ความกำกวมที่ GB-2 พบ:
ส่วนลดระดับแคมเปญเก็บใน promotion ต้นแบบตาม ADR-011, สถานะแคมเปญ, error mapping, แบ่ง GB-2 เป็น GB-2a/GB-2b และแบ่ง scope กับ GB-3;
2026-10-26 รอบ 6: แยก GB-6 เป็น GB-6a/6b/6c + route membership ของ admin, nit review #68/#75 — กฎข้อ 14d–17, AC-29..35;
รอบ 7: path `/group-buying/:id`, บั๊ก summary ของ draft order → GB-3c, ข้อจำกัด lock TTL ของ GB-4 — กฎข้อ 18–19, AC-36;
รอบ 8: leave หลังหมดเวลา (กฎข้อ 13), ถ้อยคำ AC-32/AC-36, ปัดยอด 2 ตำแหน่ง (กฎข้อ 20, AC-37), รวม nit เป็น GB-N1;
รอบ 9 2026-10-27: owner ยืนยัน Q11 (ก), แยก GB-6c → 6c1 (#114)/6c2 + nit #114, GB-N2 test flaky;
รอบ 10 2026-10-27: store route อ่าน draft order ของ membership (GB-8, ADR-016 accepted โดย owner 2026-10-27) ที่ PAY-3 ต้องใช้, GB-5 พึ่ง PAY-3a แทน PAY-3, GB-6d nit admin — กฎข้อ 21–23, AC-38..41;
รอบ 12 2026-10-28: follow-up ของ GB-5 #185 → GB-9/GB-10, กฎข้อ 25–26, AC-43..44, คำถาม owner Q13–Q14;
รอบ 13 2026-11-03: follow-up ของ GB-9 #196 รวมเข้า GB-10 (กฎข้อ 25e–f, 26 ท้าย, AC-44 ส่วนรอบ 13), ถ้อยคำกฎข้อ 25(c) ตรงหัวข้อ runbook จริง;
รอบ 14 2026-11-03: builder GB-7 พบว่า route สาธารณะ `GET /store/group-buy/campaigns/active` / `GET /store/group-buy/groups/:token` ใน "API" ยังไม่มีและไม่มี task รับ
→ GB-11 (backend) + แยก GB-7 เป็น GB-7a1 (หน้ากลุ่ม) / GB-7a2 (ที่อยู่ + วิธีส่ง + join ด้วย cart ใหม่) / GB-7b (หน้า account, ◐ #223) / GB-7c (แคมเปญบนหน้าแรก + สร้างทีม)
— กฎข้อ 28–29, กฎข้อ 14c แทนที่ (ไม่ล้าง cart ปัจจุบัน), AC-16 แยก (a)/(b), AC-28 แทนที่, AC-45..48; owner ตอบ Q15–Q19 แล้ว 2026-11-03 (Q19 จาก review #224);
รอบ 15 2026-11-03: **owner ตัดสิน 1 แคมเปญ = 1 สินค้า** หน้ากลุ่มเป็น "ตะกร้าเฉพาะของสินค้านั้น" เลือกได้หลาย variant พร้อมจำนวน → กฎข้อ 30–31, GB-6e (admin picker สินค้าเดียว +
backend validation), GB-11 คืน `product_id` แทน `product_ids`, GB-7a2 หลาย variant (แยก GB-7a2a error map), GB-7c การ์ดสินค้าเดียว — AC-28/33/45/46/48 ปรับ, AC-49..50, คำถาม Q20 (ก–ง);
รอบ 15b 2026-11-03: owner ตอบ Q20 = ตามค่าตั้งต้นทั้งหมด → กฎข้อ 31d เป็นคำตัดสิน, test id ของหน้ากลุ่ม/การ์ดครบตาม re-review #227;
รอบ 15c 2026-11-04: owner ตัดสินคง status 200 ของ `POST /admin/group-buy/campaigns` (ไม่ใช่ 201) ตามที่พบใน review/qa ของ PR #231 → แก้ AC-49;
รอบ 16 2026-11-04: follow-up review/qa ของ GB-6e/GB-7a1/GB-7a2/GB-7b/GB-7c → GB-12 (UI), GB-13 (idempotency ของการสร้างแคมเปญ ← Q21), GB-N4 (test hygiene), test id ในหัวข้อ Storefront ตรงโค้ด — กฎข้อ 32–34, AC-51..53, คำถาม Q21;
รอบ 16b 2026-11-04: owner ตัดสิน Q21 = (ก) (กฎข้อ 33 เป็นกฎปกติ, กฎข้อ 17 ปรับ, Q10 ส่วน idempotent ถูกแทน) และ spec 01 Q-C4 = (ข) → GB-14 ตรวจ shipping profile ตอน join — กฎข้อ 35, AC-54, คำถาม Q22;
รอบ 17 2026-11-04: owner ตัดสิน Q22 = (ก) (กฎข้อ 35c เป็นกฎปกติ), หน้า orders เมื่อโหลด group orders ล้มไม่แสดง empty state (กฎข้อ 32e1, AC-51 — ใน GB-12 #244), แก้ breakpoint ของกฎข้อ 32d,
follow-up review #247/#246 → GB-N5 (test/cleanup) — กฎข้อ 36, AC-55;
รอบ 18 2026-11-04: แก้ถ้อยคำกฎข้อ 36b/AC-55 ตาม core-flows 2.22.1 จริง (ลบเฉพาะ method ที่ profile ชน + ทิ้ง method ของ profile ที่ไม่มี item ใช้ตอน refresh),
AC-52 ใช้ e2e admin ดัก network ด้วย `page.route` แทน component test, follow-up qa/review #259 → GB-N6 — กฎข้อ 37, AC-56;
รอบ 19 2026-11-04: GB-13 ☑ #259, GB-N6 ☑ #269 (ข้อ (a) ปิดโดย #259), nit review #269 → GB-N7 (comment ของ assertion) — กฎข้อ 38, AC-57;
รอบ 20 2026-11-04: GB-N7 ☑ #274, owner เลือกทาง (ก) ให้ key ของฟอร์มสร้างแคมเปญใช้ `crypto.getRandomValues` (admin ที่เปิดผ่าน http เปิดฟอร์มไม่ได้เพราะ `crypto.randomUUID()`
มีเฉพาะ secure context) → GB-15 — กฎข้อ 33d แก้, AC-58;
รอบ 21 2026-11-04: GB-15 ☑ #285, qa #285 O-1 (cookie `Secure` ของ admin บน prod) → หมายเหตุ spec 07 Deliverables ข้อ 11 ไม่มี task;
รอบ 32 2026-11-17: qa #374 D-1 (ค่าเกิน int4 ใน `POST /admin/group-buy/campaigns` ได้ 500) → GB-17 ครอบ admin route ของ flash sale/e-voucher/affiliate ที่มีปัญหาเดียวกัน — กฎข้อ 40, AC-60; owner สั่งทำ 2026-11-17;
ปิดรอบ 32 2026-11-17: GB-17 ☑ #387 (sync สถานะเท่านั้น ไม่เปลี่ยนกฎ/AC; follow-up ใหม่อยู่ใน ROADMAP หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 32)"))
เป้าหมาย (เจ้าของ): แคมเปญที่มีกำหนดเวลา โดยส่วนลดจะมีผลก็ต่อเมื่อถึงเป้าหมายที่กำหนดเท่านั้น
เป้าหมายอาจเป็น **จำนวนออเดอร์ (orders)**, **จำนวนชิ้น (units)** หรือ **จำนวนคน (people)** ข้อจำกัด: จำนวนออเดอร์รวม,
จำนวนชิ้นต่อคน, จำนวนคนต่อกลุ่ม กลุ่มมีสองแบบคือ **pool** ที่ admin สร้าง หรือ **team** ที่ลูกค้าสร้างเอง
ขึ้นอยู่กับการตั้งค่าแคมเปญ **การเข้าร่วมจะสร้าง draft order** (ยังไม่ชำระเงิน);
เมื่อถึงเป้าหมาย สมาชิกจะได้รับการแจ้งเตือนพร้อมลิงก์/หน้าชำระเงิน; หากไม่ถึงเป้าหมาย
draft order จะถูกยกเลิกและแจ้งสมาชิก ต้อง login ก่อนจึงจะเข้าร่วมได้
การตัดสินใจ: custom module `group_buy` (ADR-004); ส่วนลด **ใช้ผ่าน Promotion module**
(หนึ่ง promotion code ต่อหนึ่งกลุ่ม, clone จาก promotion ต้นแบบของแคมเปญ — ADR-011), draft order ผ่าน Order module ของ Medusa
นอกขอบเขต: การแชร์ไปโซเชียลที่มากกว่าลิงก์แชร์, เป้าหมายแบบหลายระดับ (tiered), การชำระเงินบางส่วน

## สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|------|-----------------|-----|
| ใส่ส่วนลด % / จำนวนคงที่ให้ cart | Promotion module (แบบใช้ code) | 1 promotion ต่อกลุ่ม, `is_automatic=false`, `status=active` |
| เก็บส่วนลด + product scope ระดับแคมเปญก่อนมีกลุ่ม | Promotion `status=draft` — `computeActions` กรองเฉพาะ `active` จึงไม่มีผลกับ cart (ตรวจ source 2.22.1) | ใช้ตามเดิม: promotion ต้นแบบ 1 ตัวต่อแคมเปญ แก้ผ่านหน้า promotion ของ Medusa admin (ADR-011) |
| สร้าง/ลบ promotion | `createPromotionsWorkflow` / `deletePromotionsWorkflow` | ใช้ตามเดิม (clone ต้นแบบ → `GB-<token>`) |
| ช่วงเวลา | Campaign (`starts_at`/`ends_at` คุมช่วงที่ promotion ใช้ได้) | 1 campaign ต่อหนึ่งแคมเปญ group-buy; ต้องมี `ends_at` |
| HTTP status จาก error | error handler ของ Medusa: `FORBIDDEN`→403, `NOT_ALLOWED`/`INVALID_DATA`→400, `NOT_FOUND`→404, `CONFLICT`→409 (แต่ **เขียนทับ** `code`/`message` เป็น `invalid_state_error`) | ใช้ตามเดิม ยกเว้น 409 ที่ต้องมี code ของเรา (กฎข้อ 11) |
| สร้าง draft order จาก cart แล้วแปลงและชำระเงินภายหลัง | draft order ของ Order module (`createOrderWorkflow` พร้อม `is_draft_order`, `convertDraftOrderWorkflow`) + payment collection บน order — เป็น pattern เดียวกับตัวอย่าง **Quotes** ของ Medusa | ใช้ตามเดิม |
| Payment collection สำหรับ order ที่มีอยู่แล้ว | `createOrderPaymentCollectionWorkflow` (รับ amount ที่ส่งเข้าไป ไม่อ่าน summary) / `createOrUpdateOrderPaymentCollectionWorkflow` (คิดจาก `summary.pending_difference`) + payment sessions | ใช้ตามเดิม; ยอดที่ส่งปัด 2 ตำแหน่ง (กฎข้อ 20) |
| ยกเลิก draft order | `cancelOrderWorkflow` | ใช้ตามเดิม |
| ยอดรวม/summary ของ order (`current_order_total`, `pending_difference`) | Order module คำนวณ summary เมื่อ order เปลี่ยนผ่านกลไกของตัวเอง | ใช้ตามเดิม — step ที่แก้ adjustment ต้องให้ Medusa คำนวณ summary ใหม่ (กฎข้อ 18, GB-3c) |
| URL ของ storefront ในอีเมลชำระเงิน | ไม่มี config ของ Medusa | env `STOREFRONT_URL` (spec 07 Deliverables ข้อ 9, GB-4) |
| ตัวตนลูกค้า, auth | Customer + Auth modules | ใช้ตามเดิม (ต้อง login) |
| อีเมล | Notification module | templates |
| หน้า admin | Admin UI routes | custom page |
| อ่าน draft order จาก membership | read-only module link (`defineLink(..., { readOnly: true })`, field `order_id`) | ใช้ตามเดิม (ADR-009) — GB-6c อ่าน `order.status`/`payment_status`/`total` ผ่าน `query.graph` |
| ลูกค้าอ่าน draft order ของตัวเองผ่าน Store API | **ไม่มี** — `GET /store/orders*` กรอง `is_draft_order: false` ใน handler, ไม่มี store route ของ draft order/อ่าน payment collection (ตรวจ 2.22.1 โดย builder PAY-3) | custom route อ่านอย่างเดียว 2 ตัวใต้ `/store/customers/me/group-buy/*` ตาม pattern Quotes (GB-8, **ADR-016 accepted**) |
| เลือกสินค้าใน admin extension | `sdk.admin.product.list` (JS SDK) + `DataTable`/`Checkbox` ของ `@medusajs/ui`; dashboard **ไม่ export** product picker ภายในให้ extension ใช้ | ขยาย: picker เล็กในหน้า Group buying (GB-6b) — builder ตรวจ docs admin customization ก่อน ถ้ามี component ของ Medusa ให้ใช้ ใช้ตัวนั้น |
| กล่องยืนยัน / toast ใน admin | `usePrompt`, `toast` ของ `@medusajs/ui` | ใช้ตามเดิม (GB-6b, GB-6c) |
| lock ข้าม request/step | Locking module (Redis, spec 07) + `acquireLockStep` / `releaseLockStep` | ใช้ตามเดิม (ADR-009) |
| ops แปลง draft order เองหลังเงินเข้า | `@medusajs/draft-order` 2.22.1 (ปุ่ม Convert ใน admin) + `POST /admin/draft-orders/:id/convert-to-order` → `convertDraftOrderWorkflow` (ตรวจโดย re-review #185) | ใช้ตามเดิม — เราเพิ่มแค่การอัปเดต membership หลังแปลง (GB-10, กฎข้อ 26) |
| refund payment ของ draft/order ที่ยกเลิก | `POST /admin/payments/:id/refund` (`refundPaymentWorkflow` คืนเงินที่ provider **ก่อน** แล้วสร้าง credit line ซึ่ง `throwIfOrderIsCancelled` บน order ที่ยกเลิก → อาจ**คืนเงินสำเร็จแต่ route ตอบ error** — ADR-024; แก้ถ้อยคำเดิม "ไม่ปฏิเสธ" ของ re-review #185 ใน GB-21) | ใช้ใน runbook (กฎข้อ 25) — route ตอบ error ให้ตรวจ `refunds` ใน `GET /admin/payments/:id` และ Refunds ของ PI ใน Stripe ก่อนคืนซ้ำ (owner Q13 = ก สำหรับ `convert_failed`); **รอบ 40**: เงินที่เข้าหลัง membership `cancelled` refund อัตโนมัติด้วย `refundPaymentsWorkflow` (ไม่ใช่ workflow นี้ — credit line ล้มบน order ที่ยกเลิก; กฎข้อ 44, ADR-024) |
| (รอบ 14) ผู้เยี่ยมชมดูแคมเปญ/กลุ่มที่เปิดอยู่ (ไม่ login) | **ไม่มี** — Store API ไม่มี route ของ promotion/campaign (`/store/promotions*` ไม่มีใน 2.22.1; code `GBT-*`/`GB-*` ต้องไม่รั่ว) และข้อมูลกลุ่มอยู่ใน module ของเรา | custom route อ่านอย่างเดียว 2 ตัว (GB-11, กฎข้อ 28) อ่านผ่าน `query.graph` + link เดิม; ไม่เพิ่ม link/model |
| (รอบ 14) ข้อมูลสินค้า/ราคาในขอบเขตแคมเปญบน storefront | `GET /store/products?id[]=...` ของ Medusa (ราคาตาม region, publishable key) | ใช้ตามเดิม — GB-11 คืนแค่ `product_id` (รอบ 15: สินค้าเดียวต่อแคมเปญ, กฎข้อ 30) ไม่คืนข้อมูลสินค้าซ้ำ |
| (รอบ 14, Q19) ที่อยู่/วิธีส่งของ cart ใหม่ที่ใช้ join | ที่อยู่ที่ลูกค้าบันทึก (`customer.addresses`), `POST /store/carts/:id` (ที่อยู่), `GET /store/shipping-options?cart_id=`, `POST /store/carts/:id/shipping-methods`; `createGroupDraftOrderStep` คัดลอกที่อยู่/วิธีส่งจาก cart ลง draft order อยู่แล้ว | ใช้ตามเดิมผ่าน data function ของ starter (`retrieveCustomer`, `listCartShippingMethods`, `setShippingMethod`) — ไม่มี backend เพิ่ม (กฎข้อ 29c) |
| exclusivity ของ promotion | ไม่มี native (ตรวจ 2.22.1); มี hook `validate` / `setPromotionContext` บน `updateCartPromotionsWorkflow` | ขยาย — ทำครั้งเดียวใน PROMO-1 (ADR-009) |
| (รอบ 16) กันสร้างแคมเปญซ้ำเมื่อยิงซ้ำ/พร้อมกัน | admin API ของ Medusa ไม่มี idempotency key; Medusa campaign มี `campaign_identifier` ที่ผู้สร้างกำหนดได้ + Locking module (`acquireLockStep`/`releaseLockStep`) | ขยาย — key ของผู้เรียกใส่ใน `campaign_identifier` + lock ต่อ key (กฎข้อ 33, Q21 = ก owner 2026-11-04) ไม่เพิ่ม model/infra |
| (รอบ 16b, Q-C4 = ข) วิธีส่งของ cart ที่ join ต้องครอบ shipping profile ของสินค้า | `validateShippingStep` (`@medusajs/medusa/core-flows`, id `validate-shipping`, `core-flows/src/cart/steps/validate-shipping.ts` 2.22.1) ที่ `completeCartWorkflow` เรียกด้วย cart (`completeCartFields` มี `items.variant.product.shipping_profile.id`) + `shipping_option` ที่ query ด้วย `useQueryGraphStep({ entity: "shipping_option", fields: ["id", "shipping_profile_id"], filters: { id: <shipping_option_id ของ shipping_methods> } })` — join ไม่ผ่าน complete cart จึงไม่ถูกตรวจ | ขยาย — **ไม่เรียก step นี้ตรง** เพราะ (1) throw `INVALID_DATA` ข้อความทั่วไปไม่มี code (storefront แยกจาก 400 อื่นไม่ได้ — ต้องมี `GB_*` ตามที่ owner สั่ง) และ (2) ล้มเมื่อไม่มี shipping method เลย ซึ่งขัดกับข้อยกเว้นกฎข้อ 35c; ใช้ **field/query ชุดเดียวกับ Medusa** และกฎเทียบ profile แบบเดียวกันใน helper pure (กฎข้อ 35) |
| (รอบ 32) ปฏิเสธจำนวนเต็มที่เกิน column `integer` ก่อนถึง DB | `validateAndTransformBody` + zod ของ Medusa (`@medusajs/framework/zod`) คืน 400 `invalid_data` เมื่อ schema ไม่ผ่าน; `model.number()` ของ DML สร้าง column `integer` (int4 — ตรวจใน migration ของ 4 module) แต่ zod `.int()` ยอมถึง `Number.MAX_SAFE_INTEGER`; validator ของ Medusa core ไม่มีเพดาน int4 ให้ใช้ซ้ำ | ขยาย — เพิ่ม `.max(INT4_MAX)` ใน validator ของเราเอง (กฎข้อ 40) ไม่แก้ model/migration |
| (รอบ 37) ส่วนลด fixed ต้องไม่ทำให้ได้สินค้าฟรี | Promotion module 2.22.1 **คุม adjustment ไม่ให้เกินยอดของ line** อยู่แล้ว: `calculateAdjustmentAmountFromPromotion` (`@medusajs/utils` `dist/totals/promotion/index.js:117–129` `MathBN.min(promotionValue, applicableAmount)`; `across` `:13–20`) → ยอดไม่ติดลบ แต่ส่วนลด ≥ ราคาทำให้ line เป็น 0 (ฟรี); validator `AdminCreateApplicationMethod` ไม่มีเพดานเทียบราคา; ราคา variant อ่านได้ด้วย `query.graph` (`variants.prices.*` ผ่าน link product_variant ↔ price_set) | ขยาย — step ตรวจใน `createGroupBuyCampaignWorkflow` (กฎข้อ 41) ไม่แก้ validator/route ของ Medusa |
| (รอบ 37, Q23) กันตอนแก้ส่วนลดที่หน้า promotion ของ Medusa | `updatePromotionsWorkflow` (ที่ `POST /admin/promotions/:id` ใช้ — `@medusajs/medusa` `dist/api/admin/promotions/[id]/route.js:26`) มี hook `promotionsUpdated` หลัง `updatePromotionsStep` (`core-flows/dist/promotion/workflows/update-promotions.js:80–86`); handler ที่ throw ทำให้ workflow ล้มและ compensation ของ step คืนค่าเดิม (`steps/update-promotions.js:35–42`) | ยังไม่ทำ — รอ owner ตอบ Q23 |
| (รอบ 16) นับถอยหลัง / ราคา variant บนหน้า | `countdownLabel` (`lib/util/flash-sale.ts` เดิม), `calculated_price` ของ variant จาก `GET /store/products` (region) ที่หน้าโหลดอยู่แล้ว | ใช้ตามเดิม (กฎข้อ 32) — ไม่ยิง API เพิ่ม |

## ดีไซน์หลัก: สร้าง draft order ตอนเข้าร่วม ชำระเงินเมื่อสำเร็จ
1. ลูกค้า (login แล้ว) เข้าร่วมกลุ่มพร้อม cart → ใส่ promotion code `GB-<token>` →
   แปลง cart เป็น **draft order** (status `pending`, `is_draft_order=true`, ยังไม่ชำระเงิน)
   สร้าง membership + ตัวนับความคืบหน้าใน transaction เดียวกัน
2. ทันทีที่ถึงเป้าหมาย (หรือเมื่อถึง `ends_at` หากถึงเป้าหมายภายในเวลานั้น) กลุ่มจะ **สำเร็จ (succeeded)**:
   สมาชิกแต่ละคนจะได้รับอีเมลพร้อมลิงก์ชำระเงิน `/account/orders/:id/pay` และมีช่วงเวลาชำระเงิน
   `pay_within_hours` (ตั้งค่าที่แคมเปญ ค่าเริ่มต้น 24 ชม.)
3. สมาชิกชำระเงิน (บัตรหรือ PromptPay) ผ่าน payment collection ของ order → เมื่อ captured แล้ว
   draft order จะถูก **แปลง** เป็น order ปกติ (`convertDraftOrderWorkflow`) และเข้าสู่ขั้นตอน fulfillment
   หากไม่ชำระภายในกำหนด → draft order ถูกยกเลิกและแจ้งสมาชิก
4. เมื่อถึง `ends_at` แต่ไม่ถึงเป้าหมาย → กลุ่ม **ล้มเหลว (failed)**: draft order ทั้งหมดถูกยกเลิก และแจ้งสมาชิก
เหตุผลที่เลือกแบบนี้แทนการชำระเงินตอนเข้าร่วม: refund น้อยกว่า, ไม่มีข้อจำกัดเรื่องระยะเวลา auth-hold, และตรงกับ
pattern ที่ Medusa มีเอกสารรองรับ ข้อแลกเปลี่ยน: สมาชิกอาจไม่ชำระเงินหลังกลุ่มสำเร็จ (บรรเทาด้วยช่วงเวลาชำระเงิน
และรายงาน `min_paid_ratio` ไม่ใช่การบล็อก fulfillment ของคนที่ชำระแล้ว)

## Data model (module `group_buy`)
```
GroupBuyCampaign
  id, name,   // starts_at/ends_at อยู่ที่ Medusa campaign (link); discount type/value + product scope อยู่ที่
              // promotion ต้นแบบ (status=draft) ใน campaign นั้น (link template, ADR-011); ไม่ทำซ้ำที่นี่
  target_type: "orders"|"units"|"people", target_value: int,
  max_total_orders: int?, max_units_per_person: int?, max_people_per_group: int?,
  group_mode: "pool"|"team"|"both",
  team_duration_hours: int?,          // team deadline = min(created_at + h, campaign.ends_at)
  pay_within_hours: int (default 24),
  status: "draft"|"active"|"ended",
  promotion_campaign_id (link)

GroupBuyGroup
  id, campaign_id, kind: "pool"|"team", created_by_customer_id?,
  name?, join_token (unique), starts_at, ends_at,
  promotion_id (link → Medusa promotion, code = "GB-<token>"),
  status: "open"|"succeeded"|"failed",
  succeeded_at?, pay_deadline_at?,
  progress_orders: int, progress_units: int, progress_people: int   // denormalized, atomic

GroupBuyMembership                    // 1 membership = 1 draft order; ลูกค้าเดียวมีได้หลายแถวในกลุ่มเดียว (ADR-009)
  id, campaign_id (denormalized จากกลุ่มตอน join, ไม่เปลี่ยน), group_id, customer_id,
  order_id: text (unique, draft order), units: int, joined_at,
  status: "joined"|"awaiting_payment"|"paid"|"cancelled"
  // index (campaign_id, customer_id), index (group_id, status); ไม่มี unique (group_id, customer_id)
```
Links: `group_buy_group ↔ promotion`, `group_buy_campaign ↔ promotion_campaign`,
`group_buy_campaign ↔ promotion` (**template**, one-to-one, ADR-011 — ต้นแบบส่วนลด/scope),
`group_buy_membership ↔ order` (**read-only** ผ่าน field `order_id`, ไม่มี link table)

## Workflows
- `createGroupBuyCampaignWorkflow(input)` (admin) — input: ค่าคอนฟิกของ `GroupBuyCampaign` + `starts_at`, `ends_at`
  (บังคับ) + `application_method` (type, value, currency_code?, target_type `items`, allocation, `target_rules` = scope
  สินค้า) + `rules?` + `is_tax_inclusive?` (ค่าเริ่มต้น `true` — กฎข้อ 12, GB-2c):
  1. สร้าง Medusa campaign (`createCampaignsWorkflow`) — compensation: ลบ
  2. สร้าง promotion ต้นแบบ (`createPromotionsWorkflow`): `status: "draft"`, `is_automatic: false`,
     `campaign_id`, `code: "GBT-<random 12>"` (ห้ามขึ้นต้น `GB-`), `is_tax_inclusive` (ไม่ส่งมา = `true`) — compensation: ลบ
  3. สร้าง `GroupBuyCampaign` (`status: "draft"`) — compensation: ลบ
  4. สร้าง link ไป promotion_campaign และ template — compensation: dismiss
- `updateGroupBuyCampaignWorkflow(id, patch)` (admin): แก้คอนฟิกได้เฉพาะเมื่อ `draft`; เมื่อ `active` แก้ได้เฉพาะ
  `name`, `pay_within_hours`; `ended` แก้ไม่ได้ (400 `NOT_ALLOWED`) การเปลี่ยน `status` ทำผ่าน workflow ด้านล่างเท่านั้น
  ส่วนลด/scope แก้ที่ promotion ต้นแบบผ่านหน้า promotion ของ Medusa admin (มีผลเฉพาะกลุ่มที่สร้างหลังจากนั้น)
- `deleteGroupBuyCampaignWorkflow(id)` (admin, เฉพาะ `draft` — แคมเปญ `draft` ไม่มีกลุ่มอยู่แล้วเพราะสร้างกลุ่มได้เฉพาะ `active`):
  1. ตรวจ `status=draft` มิฉะนั้น 400 `NOT_ALLOWED`
  2. dismiss link template + promotion_campaign — compensation: สร้าง link คืน
  3. soft-delete `GroupBuyCampaign` — compensation: restore
  4. `deletePromotionsWorkflow([template_id])` แล้ว `deleteCampaignsWorkflow([campaign_id])` (รันเป็น step;
     compensation ตามที่ workflow ของ Medusa มีให้)
- `setGroupBuyCampaignStatusWorkflow(id, status)` (admin) — transition ที่อนุญาต (กฎข้อ 10):
  `draft → active` (ตรวจว่ามี template ที่มี `application_method` และ Medusa campaign มี `ends_at > now`),
  `active → ended` (manual); อย่างอื่น → 400 `NOT_ALLOWED`; ตั้งค่าเดิมซ้ำ = no-op (idempotent)
- `createGroupWorkflow({ campaign_id, kind, customer_id?, name? })`:
  1. โหลดแคมเปญ + Medusa campaign + template (`query.graph`)
  2. ตรวจ: แคมเปญ `active` และอยู่ในช่วงเวลา (`campaign.starts_at` เป็น null หรือ `<= now`, และ `now < campaign.ends_at`)
     มิฉะนั้น 400 `NOT_ALLOWED` (กฎข้อ 10);
     `kind=team` ต้อง `group_mode ∈ {team, both}` และ `customer_id` ต้องมี; `kind=pool` ต้อง `group_mode ∈ {pool, both}`
     — mode ไม่ตรง → **403 `MedusaError.Types.FORBIDDEN`** (ไม่ใช่ `NOT_ALLOWED` ซึ่ง map เป็น 400)
     "pool สร้างได้จาก admin เท่านั้น" บังคับที่ **ระดับ route** ไม่ใช่ workflow: มีแค่ admin route ที่ส่ง `kind=pool`;
     store route `POST /store/group-buy/groups` ส่ง `kind=team` เสมอ (ไม่รับ `kind` จาก body)
  3. สร้าง `join_token` (unique, สุ่ม URL-safe) และ `ends_at = computeGroupEndsAt(kind, now, team_duration_hours, campaign.ends_at)`
     (กฎข้อ 2); `starts_at = now`
  4. clone template → promotion `GB-<token>` (`createPromotionsWorkflow`): **`status: "active"` ระบุเสมอ** (ค่าเริ่มต้นของ
     Medusa คือ `draft`), `is_automatic: false`, `campaign_id` เดียวกัน, คัดลอก `application_method` (+ `target_rules`),
     `rules`, `is_tax_inclusive` — compensation: ลบ promotion
  5. สร้าง `GroupBuyGroup` (`open`, ตัวนับ 0, `created_by_customer_id` เมื่อเป็น team) + link `group ↔ promotion`
     — compensation: ลบกลุ่ม/dismiss link
- `joinGroupWorkflow(group, cart, customer)` (ต้อง auth):
  1. acquire lock ตามลำดับ (ADR-009): `group_buy:campaign:<id>` (เฉพาะเมื่อตั้ง `max_total_orders`) →
     `group_buy:group:<id>` → `group_buy:customer:<campaign_id>:<customer_id>`
     แล้วตรวจ (นับเฉพาะ membership ที่ไม่ใช่ `cancelled`):
     cart ต้องเป็นของผู้เรียก (`cart.customer_id = customer_id`) มิฉะนั้น 404 (spec 01 กฎ 23, ADR-013 ข้อ 3; ใช้ helper ของ CORE-12, AC-24);
     แคมเปญ `active` และอยู่ในช่วงเวลาของ Medusa campaign (`starts_at` null หรือ `<= now`, `now < ends_at`)
     มิฉะนั้น 400 `NOT_ALLOWED`; กลุ่ม `open` และยังไม่หมดเวลา; ลูกค้าไม่มี membership ใน **กลุ่มอื่น** ของแคมเปญนี้
     (409 `GB_ALREADY_IN_OTHER_GROUP`); หากลูกค้ายังไม่มี membership ในกลุ่มนี้ → `progress_people < max_people_per_group`;
     จำนวน membership ทั้งแคมเปญ < `max_total_orders`; ผลรวม `units` ของลูกค้าในแคมเปญ + จำนวนชิ้นใน cart
     ≤ `max_units_per_person`; cart มีเฉพาะสินค้าในขอบเขตแคมเปญ (อ่าน `target_rules` จาก promotion ของกลุ่ม); cart ไม่มี promotion code อื่น (กฎข้อ 7)
     ข้อจำกัดที่ไม่ผ่าน → 409 พร้อม code ของข้อนั้น
  2. ใส่ `GB-<token>` ให้ cart (`updateCartPromotionsWorkflow`) — ส่วนลด flash ที่มีอยู่หลุดเองผ่าน hook ของ PROMO-1;
     compensation ของขั้นนี้: เอา `GB-<token>` ออกจาก cart (`updateCartPromotionsWorkflow` action `remove`)
  2b. **step แยกจากขั้น 2**: อ่าน cart ใหม่ ถ้า **ไม่มี** adjustment ที่ `code = GB-<token>` อย่างน้อยหนึ่ง line → throw 400
     `NOT_ALLOWED` code `GB_DISCOUNT_NOT_APPLIED` ให้ workflow ล้มทั้งชุด (ไม่สร้าง draft order ราคาเต็ม; กฎข้อ 5)
     — ต้องแยก step เพราะ step ที่ throw ไม่รัน compensation ของตัวเอง ถ้ารวม "ใส่ code" กับ "ตรวจ adjustment" ไว้ step เดียว
     `GB-<token>` จะค้างใน cart (ขัด AC-23)
  3. สร้าง draft order จาก cart (`createOrderWorkflow`, `is_draft_order: true`,
     metadata `{group_buy_group_id, group_buy_membership_id}`) — compensation: ยกเลิก order นั้น;
  4. สร้าง membership (`joined`, `campaign_id` จากกลุ่ม, `order_id`) + ปรับตัวนับ: `progress_orders +1`,
     `progress_units +units`, `progress_people +1` เฉพาะเมื่อเป็น membership แรกที่ไม่ใช่ `cancelled` ของลูกค้าในกลุ่มนี้;
  5. หากถึงเป้าหมาย → emit `group_buy.group.succeeded`; release lock (compensation ก็ release)
  ขั้นตอน 1–4 อยู่ภายใต้ lock ชุดเดียวกัน; ทั้งหมดอยู่ใน workflow เดียวพร้อม compensation
- `succeedGroupWorkflow(group_id)` (ทำงานเมื่อมี event และจาก deadline job): ตั้งเป็น `succeeded`,
  `pay_deadline_at = now + pay_within_hours`; สำหรับแต่ละ membership ที่ `joined`: สร้าง payment
  collection บน draft order, ตั้งเป็น `awaiting_payment`, ส่งอีเมล "กลุ่มสำเร็จ — ชำระเงินได้เลย"
  Idempotent: ข้าม membership ที่เป็น `awaiting_payment`/`paid` อยู่แล้ว
- `failGroupWorkflow(group_id)`: ตั้งเป็น `failed`; สำหรับแต่ละ membership ที่ `joined`:
  `cancelOrderWorkflow(order)`, ตั้งเป็น `cancelled`, ส่งอีเมล "กลุ่มไม่สำเร็จ" Idempotent
- Subscriber `payment.captured` (order มี `group_buy_membership_id`): membership → `paid`;
  `convertDraftOrderWorkflow(order)` Idempotent ผ่าน status ของ membership
- Scheduled job ทุก 1 นาที:
  - กลุ่ม `open` ที่ `ends_at <= now` → ถึงเป้าหมาย ? succeed : fail;
  - membership `awaiting_payment` ที่กลุ่มมี `pay_deadline_at <= now` →
    `cancelOrderWorkflow` + `cancelled` + อีเมล "หมดเวลาชำระเงิน"
  - แคมเปญ `active` ที่ Medusa campaign `ends_at <= now` → `setGroupBuyCampaignStatusWorkflow(id, "ended")` (GB-4)
- Store `leaveGroupWorkflow` (เจ้าของ membership, ก่อนกลุ่มสำเร็จ, ทีละ membership): ภายใต้ lock
  `group_buy:group:<id>` → ยกเลิก draft order, membership เป็น `cancelled`, `progress_orders −1`,
  `progress_units −units`, `progress_people −1` เฉพาะเมื่อไม่เหลือ membership ที่ไม่ใช่ `cancelled` ของลูกค้าในกลุ่มนี้
- การยกเลิกหลังกลุ่ม `succeeded`/`failed` (fail, หมดเวลาชำระเงิน) ไม่ปรับตัวนับ (กฎข้อ 8)

## API (store route ที่เขียนข้อมูลและ route `/store/customers/me/*` ต้อง auth ด้วย customer; ยกเว้น `GET` สาธารณะ 2 ตัวของ GB-11 — การดูเท่านั้น, CLAUDE.md ข้อ 5, กฎข้อ 28)
- Admin (campaigns + `.../status` = GB-2a; `.../campaigns/:id/groups` = GB-2b; succeed/fail = GB-4): CRUD `/admin/group-buy/campaigns` (`POST` = `createGroupBuyCampaignWorkflow`, คืน
  `template_promotion_id` ให้ admin ไปแก้ใน Medusa admin ได้; `DELETE` = `deleteGroupBuyCampaignWorkflow` เฉพาะ `draft`
  มิฉะนั้น 400 `NOT_ALLOWED`),
  `POST /admin/group-buy/campaigns/:id/status` `{status: "active"|"ended"}`, `POST /admin/group-buy/campaigns/:id/groups`
  (pool), `GET .../groups`, `POST /admin/group-buy/groups/:id/succeed|fail` (override แบบ manual, GB-4),
  `GET /admin/group-buy/groups/:id/memberships` (GB-6c, อ่านอย่างเดียว; query ตรวจด้วย zod validator ผ่าน `validateAndTransformQuery` ของ Medusa:
  `limit` int 1..100 ค่าเริ่มต้น 50, `offset` int ≥ 0 ค่าเริ่มต้น 0 — นอกช่วง/ไม่ใช่ตัวเลข → 400 `invalid_data`) → 200
  `{ memberships: [{ id, customer_id, customer: { email }, units, status, joined_at, order_id, order: { status, is_draft_order, payment_status, total } }], count }`
  (อ่าน order ผ่าน read-only link ด้วย `query.graph`; อีเมลลูกค้าอ่านจาก Customer module ใน route ด้วย `query.graph` — ไม่มี link ใหม่; ถ้า Query ต่อ
  membership → customer ไม่ได้ ให้ query ลูกค้าแยกด้วย `customer_id` ชุดเดียว ไม่ยิงต่อแถว)
  กลุ่มไม่มีจริง → 404; ไม่มี token admin → 401
- Store: `GET /store/group-buy/campaigns/active`, `GET /store/group-buy/groups/:token`
  (ความคืบหน้า, deadline, จำนวนสมาชิก — **GB-11** รอบ 14, รูปแบบด้านล่าง), `POST /store/group-buy/groups` `{campaign_id, name?}` (team, GB-3;
  201 `{group: {id, join_token, ends_at, ...}}`),
  `POST /store/group-buy/groups/:token/join` `{cart_id}`, `POST /store/group-buy/memberships/:id/leave`
- หน้าชำระเงินใช้ store payment-collection route ที่ Medusa มีอยู่แล้วบน order
  (เหมือนตัวอย่าง Quotes); ไม่มี custom payment route
- (รอบ 10, GB-8, ADR-016 accepted) Store อ่านอย่างเดียว (ต้อง login; Medusa ใส่ `authenticate("customer")` ให้ `/store/customers/me*` — builder ยืนยัน):
  - `GET /store/customers/me/group-buy/memberships?limit=&offset=` (zod ผ่าน `validateAndTransformQuery`: `limit` 1..100 ค่าเริ่มต้น 20, `offset` ≥ 0) → 200
    `{ memberships: [{ id, status, units, joined_at, order_id, group: { id, status, ends_at, pay_deadline_at, join_token }, campaign: { id, name },
    order: { id, display_id, status, is_draft_order, currency_code, total } }], count }` เฉพาะของผู้เรียก เรียง `joined_at` ใหม่สุดก่อน (รวม `cancelled`)
  - `GET /store/customers/me/group-buy/orders/:order_id` → 200 `{ membership: { id, status, units }, group: { id, status, ends_at, pay_deadline_at },
    order: { id, display_id, status, is_draft_order, currency_code, total, subtotal, discount_total, tax_total, payment_status,
    items: [{ id, title, variant_title, thumbnail, quantity, unit_price, total }],
    payment_collections: [{ id, amount, status, payment_sessions: [{ id, provider_id, status, amount, data: { id, client_secret, status } }] }] } }`
    (`data` เฉพาะ 3 key นี้ของ PaymentIntent — ไม่คืน `data` ทั้งก้อนของ provider; ADR-016 ข้อ 3);
    order ที่ไม่มี membership ของผู้เรียก (ของคนอื่น/ไม่มี/ไม่ใช่ group buy) → 404 `not_found`; header `Cache-Control: private, no-store`
- (รอบ 14, GB-11, กฎข้อ 28) Store อ่านอย่างเดียว **สาธารณะ** (ไม่มี `authenticate`; ต้องมี publishable key ตามปกติของ `/store/*`; ไม่รับ query param — field กำหนดใน route แบบ GB-8):
  - `GET /store/group-buy/campaigns/active` → 200 `{ campaigns: [Campaign & { pool_groups: [Group] }] }` (ไม่แบ่งหน้า; สูงสุด 50 เรียง `ends_at` น้อยไปมาก)
  - `GET /store/group-buy/groups/:token` → 200 `{ group: Group & { kind }, campaign: Campaign }` (กลุ่มทุกสถานะ); token ไม่มีจริง → 404 `not_found`
  - `Campaign` = `{ id, name, starts_at, ends_at, target_type, target_value, group_mode, max_people_per_group, max_units_per_person, team_duration_hours, pay_within_hours,
    discount: { type, value, currency_code }, product_id: string | null }` (`starts_at`/`ends_at` จาก Medusa campaign; `discount`/`product_id` ตามกฎข้อ 28e — รอบ 15 แทน `product_ids: string[]`)
  - `Group` = `{ id, name, join_token, status, starts_at, ends_at, progress_orders, progress_units, progress_people }` (`progress_people` = จำนวนสมาชิกที่แสดงบนหน้า)
  - ห้ามมี key อื่นนอกจากรายการนี้ (allow-list ประกอบทีละ field ไม่ spread entity — AC-45/46 ตรวจชุด key ตรงตัว)

## Admin UI / Storefront
- Admin (ข้อความอังกฤษ, `src/admin/`; แยกเป็น 3 PR):
  - GB-6a (#75): route page "Group buying" = ตารางแคมเปญ + ฟอร์มสร้างแคมเปญ
  - GB-6b: หน้ารายละเอียดแคมเปญ `/group-buying/:id` (admin route ใต้ route page "Group buying" ของ GB-6a — แก้รอบ 7 ไม่ใช่ `/group-buy/:id`) — badge สถานะ + ปุ่มเปลี่ยนสถานะ (`gb-campaign-activate` เมื่อ `draft`,
    `gb-campaign-end` เมื่อ `active`, ยืนยันด้วย `usePrompt`), ปุ่มลบ (`gb-campaign-delete`, เฉพาะ `draft`), ตารางกลุ่ม (`gb-groups-table`:
    kind, status, ความคืบหน้าเทียบ `target_value`, `ends_at`, `join_token`), ปุ่มสร้าง pool group (`gb-create-pool-group`, แสดงเฉพาะแคมเปญ `active`
    ที่ `group_mode ∈ {pool, both}`); ปรับฟอร์มสร้างของ GB-6a: product picker (`gb-product-picker`) แทนช่องกรอก product ID, ตรวจ
    `max_quantity ≥ max_units_per_person` (กฎข้อ 15), เตือน `ends_at` ในอดีต (กฎข้อ 16), กันกดซ้ำ (กฎข้อ 17) และคำเตือนว่าต้นแบบ `GBT-*` มองเห็นในหน้า
    promotion ของ Medusa (Q7)
  - GB-6c: แถวกลุ่มเปิดรายการ membership (`gb-memberships-table`: อีเมลลูกค้า, units, สถานะ membership, ลิงก์ไปหน้า order ของ Medusa admin,
    `payment_status`) + ปุ่ม succeed/fail แบบ manual (`gb-group-succeed`, `gb-group-fail`, เฉพาะกลุ่ม `open`, ยืนยันก่อนส่ง)
- Storefront (ข้อความไทยตรงในโค้ด ADR-014; e2e หาด้วย test id): หน้าแคมเปญ; หน้ากลุ่ม (progress bar, นับถอยหลัง, จำนวนสมาชิก,
  ปุ่ม "เข้าร่วมกลุ่ม" `group-join-button`, ปุ่ม "สร้างทีม" `group-create-team-button` เมื่ออนุญาต → ลิงก์แชร์ `/g/<token>`); รายการ order
  ในหน้า account แสดง draft order ของกลุ่มพร้อมสถานะ (รอกลุ่ม / ชำระเงินภายใน <deadline> `group-pay-deadline` / ชำระแล้ว / ยกเลิก);
  หน้าชำระเงิน `/account/orders/:id/pay` (บัตร + PromptPay, spec 06)
  - (รอบ 14, owner Q15–Q19) แบ่ง task: **GB-7a1** = หน้ากลุ่ม `/<cc>/g/<token>` อ่านอย่างเดียว + `group-share-link` (กฎข้อ 29b); **GB-7a2** = เลือก variant/ที่อยู่/วิธีส่ง +
    join ด้วย cart ใหม่ + error map (กฎข้อ 29c–f; test id `group-address-select`, `group-add-address-link`, `group-shipping-option`); **GB-7c** = ส่วนแคมเปญบนหน้าแรก `/<cc>`
    (flash + group buy) + สร้างทีม (กฎข้อ 29a, 29g); **GB-7b** = รายการในหน้า account (GB-8) + ปุ่มออกจากกลุ่ม + ลิงก์ไปหน้าชำระเงินของ PAY-3b; ไม่มีหน้า `/group-buy` แยก
    — test id เพิ่ม: `home-campaigns`, `flash-campaign-card`, `group-campaign-card`, `group-pool-link`, `group-progress`, `group-countdown`, `group-member-count`, `group-options` (รอบ 16: แทน `group-variant-select` ที่ไม่มีในโค้ด — wrapper ของ `OptionSelect` ตามกฎข้อ 31a),
    `group-quantity`, `group-share-link`, `group-join-error`, (รอบ 15) `group-selection`, `group-add-variant`, `group-units-limit`, `group-create-team-error`,
    `group-campaign-thumbnail`, `group-campaign-price`, `group-campaign-progress`;
    (รอบ 16 — ตรงกับโค้ดของ GB-7a1/GB-7a2 บน develop) `group-status` (มี `data-status`), `group-share-copy`, `group-share-copy-status`, `group-shipping-load`, `group-join`, `group-product`, `group-discount`,
    `group-selection-item`, `group-selection-quantity`, `group-selection-remove`, `group-campaign-countdown`; (GB-12) `group-selection-title`, `group-selection-price`

## Business rules
1. 1 membership = 1 draft order; ลูกค้าเดียวสั่งซ้ำในกลุ่มเดิมได้ (หลาย membership) เป้าหมาย (นับเฉพาะ membership
   ที่ไม่ใช่ `cancelled`): `orders` = จำนวน membership; `units` = ผลรวม `units`; `people` = จำนวนลูกค้าไม่ซ้ำ
2. Deadline ของกลุ่ม: pool → `ends_at` ของแคมเปญ; team → `min(created + team_duration_hours, campaign.ends_at)`
   คำนวณครั้งเดียวตอนสร้างกลุ่ม — ถ้าแก้ `ends_at` ของ Medusa campaign ภายหลัง กลุ่มที่สร้างแล้ว **ไม่** ปรับตาม
3. ลูกค้าหนึ่งคนอยู่ได้หนึ่งกลุ่มต่อแคมเปญ (มีหลาย membership ได้แต่ต้องอยู่กลุ่มเดียว) ตรวจใน workflow
   ไม่ใช่ unique index; ออกครบทุก membership แล้วเข้ากลุ่มอื่นได้ ทุกการกระทำเกี่ยวกับกลุ่มต้อง login
4. ข้อจำกัดทั้งหมดถูกบังคับใช้ภายใต้ lock ใน `joinGroupWorkflow` (scope และลำดับตาม ADR-009):
   `max_units_per_person` = ผลรวมทุก membership ของลูกค้าในแคมเปญ; `max_people_per_group` = ลูกค้าไม่ซ้ำ
   (สมาชิกเดิมสั่งเพิ่มได้แม้กลุ่มเต็มจำนวนคน); `max_total_orders` = membership ทั้งแคมเปญ
5. จำนวนส่วนลดมาจาก Medusa promotion เท่านั้น และถูก freeze ไว้ในยอดรวมของ draft order
   ณ เวลาที่เข้าร่วม
6. Draft order **ไม่** จอง inventory; สต็อกจะถูกตรวจสอบตอนชำระเงินโดยขั้นตอน order completion
   ปกติของ Medusa Admin เห็น "สมาชิก vs ชำระแล้ว" ต่อกลุ่ม
7. **Exclusivity** (ADR-009, ส่งมอบโดย PROMO-1 — GB ไม่เขียน hook เอง):
   (a) cart ที่มี `GB-*` ห้ามมี promotion code อื่น (`is_automatic=false`) และในทางกลับกัน — hook `validate`
   ของ `updateCartPromotionsWorkflow` ปฏิเสธด้วย `PROMOTION_NOT_COMBINABLE`; `joinGroupWorkflow` ขั้น 1 ตรวจซ้ำก่อน
   ใส่ code (409 `PROMOTION_NOT_COMBINABLE`)
   (b) flash + group buy ห้ามซ้อน: `GB-*` เป็น code จึงทำให้ hook `setPromotionContext` ตั้ง
   `exclusivity.code_applied="true"` → ส่วนลด flash หลุด ส่วนลด GB ชนะ (สอดคล้อง spec 03 กฎข้อ 6); draft order ที่ `createOrderWorkflow`
   สร้างไม่มี context นี้ → rule `eq "false"` ไม่ผ่าน ไม่ได้ flash (ภาคผนวก ADR-009 2026-12-01, OPS-47 — `group-buy-join.spec.ts` AC-14)
   (c) automatic promotion ที่ไม่มี exclusivity rule ยังซ้อนกับ `GB-*` ได้ตามปกติของ Medusa
   (d) ด่านสำรองตอน complete cart ตาม spec 03 กฎข้อ 6
8. กลุ่มสำเร็จได้มากที่สุดครั้งเดียว; ขั้นตอน succeed/fail/cancel ต้อง idempotent และรันซ้ำได้
9. อีเมล: เข้าร่วมแล้ว, กลุ่มสำเร็จ (ลิงก์ชำระเงิน + deadline), ได้รับการชำระเงินแล้ว, กลุ่มไม่สำเร็จ,
   หมดเวลาชำระเงิน — (รอบ 12, owner ตัดสิน Q14 = (ก) 2026-10-28) "ได้รับการชำระเงินแล้ว" ใน v1 **คืออีเมล `order-placed`** ที่ Medusa ส่งเมื่อ draft order ถูกแปลงหลัง capture
   (GB-5 #185) — ไม่มี template แยก
10. **สถานะแคมเปญ**: สร้างเป็น `draft` → admin เปลี่ยนเป็น `active` เอง (ไม่มี auto-activate; ตั้ง `active` ก่อน `starts_at`
    ได้) → `ended` เมื่อ admin สั่ง หรือ job (GB-4) เมื่อ `ends_at` ของ Medusa campaign ผ่านไป
    `ended` เป็นสถานะสุดท้าย ห้ามย้อนกลับ สร้างกลุ่ม/เข้าร่วมได้เฉพาะเมื่อ `active` **และ** อยู่ในช่วงเวลาของ Medusa campaign
    (`starts_at` null หรือ `<= now`, `now < ends_at`) มิฉะนั้น 400 `NOT_ALLOWED` — เพราะนอกช่วงนี้ Medusa ไม่ใช้ `GB-*`
    กับ cart (`listActivePromotions_`) และจะได้ draft order ราคาเต็ม; กลุ่ม `open` ที่ค้างอยู่เมื่อแคมเปญ `ended`
    ยังถูกตัดสิน succeed/fail ที่ `ends_at` ของกลุ่มตามปกติ คอนฟิกเป้าหมาย/ข้อจำกัด/mode แก้ได้เฉพาะตอน `draft`
11. **Error mapping** (ตาม error handler ของ Medusa 2.22.1): mode ไม่อนุญาต → `MedusaError.Types.FORBIDDEN` (403);
    สถานะแคมเปญ/transition ไม่ถูกต้อง → `NOT_ALLOWED` (400); ไม่พบ → `NOT_FOUND` (404) ข้อจำกัดที่ spec กำหนดเป็น 409 พร้อม
    code ของเรา (`GB_*`, `PROMOTION_NOT_COMBINABLE`) ตอบเป็น `409 { type: "conflict", code, message }` (code อยู่ในฟิลด์ `code` เสมอ)
    ผ่าน **กลไกเดียวกับ PROMO-2** (spec 03 กฎข้อ 13: `errorHandler` ที่ override ใน `defineMiddlewares` แปลง error ที่มี code ของเรา)
    — handler เดิมของ Medusa เขียนทับ `code`/`message` ของ `CONFLICT` จึงต้องพึ่งกลไกนี้; GB-3 throw error ตามรูปแบบที่ PROMO-2
    บันทึกไว้ และ **ไม่** เขียนการแปลง 409 ของตัวเองใน route (ถ้า PROMO-2 ใช้ allow-list ของ code ให้ GB-3 เพิ่ม `GB_*` ในนั้น)
    **code ที่ GB-3 (#68) ใช้จริง** (`src/modules/group_buy/errors.ts`; 409 ทั้งหมดอยู่ใน `BUSINESS_CONFLICT_CODES`):
    | สถานการณ์ใน `joinGroupWorkflow` ขั้น 1 | ผล |
    |------|------|
    | มี membership ในกลุ่มอื่นของแคมเปญ | 409 `GB_ALREADY_IN_OTHER_GROUP` |
    | ลูกค้าใหม่ของกลุ่มแต่ `progress_people >= max_people_per_group` | 409 `GB_GROUP_FULL` |
    | membership ทั้งแคมเปญ `>= max_total_orders` | 409 `GB_MAX_TOTAL_ORDERS_REACHED` |
    | units ของลูกค้าในแคมเปญ + units ใน cart `> max_units_per_person` | 409 `GB_UNITS_LIMIT_EXCEEDED` |
    | cart มีสินค้านอก `target_rules` ของ promotion กลุ่ม | 409 `GB_ITEMS_NOT_ELIGIBLE` |
    | cart มี promotion code อื่น | 409 `PROMOTION_NOT_COMBINABLE` |
    | cart มี promotion code ขึ้นต้น `GB-` อยู่แล้ว (join ซ้ำด้วย cart เดิม — กฎข้อ 14; ตรวจก่อนแถว `PROMOTION_NOT_COMBINABLE`) | 409 `GB_CART_ALREADY_JOINED` |
    | กลุ่มไม่ `open` หรือหมดเวลาแล้ว (`ends_at <= now`) | 400 `not_allowed` (เทียบกับสถานะแคมเปญตามกฎข้อ 10) |
    | ขั้น 2b ไม่มี adjustment ของ `GB-<token>` | 400 `not_allowed` code `GB_DISCOUNT_NOT_APPLIED` (ไม่อยู่ใน allow-list) |
    | (รอบ 16b, GB-14) cart มี shipping method แต่ไม่ครอบ shipping profile ของ line ที่ `requires_shipping = true` (กฎข้อ 35) | 400 `not_allowed` code `GB_SHIPPING_PROFILE_NOT_COVERED` (ไม่อยู่ใน allow-list ของ 409) |
12. (owner 2026-10-26, ADR-011 หมายเหตุ) promotion ต้นแบบมี `is_tax_inclusive: true` เป็นค่าเริ่มต้น เพราะราคา THB ของร้านรวม VAT แล้ว
    (region/currency `is_tax_inclusive: true` ใน seed) — ส่วนลดแบบ `fixed` ฿X จึงลดยอดที่ลูกค้าจ่ายพอดี ฿X; admin ส่ง `false` ได้ทั้งใน
    `POST /admin/group-buy/campaigns` และแก้ภายหลังที่หน้า promotion ของ Medusa admin (มีผลเฉพาะกลุ่มที่สร้างหลังจากนั้น ตาม ADR-011 ข้อ 3)
    ไม่ย้อนแก้ต้นแบบของแคมเปญที่สร้างก่อน GB-2c (ค่าเดิมของ Medusa คือ `false`)
13. (GB-3b) **leave** (`POST /store/group-buy/memberships/:id/leave`, `authenticate("customer")`): เฉพาะเจ้าของ membership — ของคนอื่นหรือไม่มีอยู่
    → 404; membership ที่ `cancelled` แล้ว (leave ซ้ำ) หรือกลุ่มไม่ `open` หรือกลุ่ม**หมดเวลาแล้ว** (`ends_at <= now` แม้ status ยัง `open` เพราะ job
    ยังไม่ตัดสิน — session หลักเลือก, ส่งมอบใน GB-3b #95; ตรงกับแถว "หมดเวลาแล้ว" ของ join) → 400 `not_allowed`; ภายใต้ lock `group_buy:group:<id>` ปรับ membership →
    `cancelled` + ตัวนับ (ตาม `leaveGroupWorkflow`) ก่อน แล้ว `cancelOrderWorkflow` เป็นขั้นสุดท้าย (compensation คืนสถานะ/ตัวนับถ้ายกเลิก order ล้ม)
14. (owner 2026-10-26, ปิด Q9; ทำใน GB-3) cart หลัง join ยังมี `GB-<token>` — กันสองชั้นฝั่ง backend:
    (a) **ห้าม complete cart ที่มี promotion code ขึ้นต้น `GB-` ทุกกรณี** (ราคาลดของกลุ่มได้ผ่าน draft order ของ membership เท่านั้น): handler ของ
    `completeCartWorkflow.hooks.validate` throw 400 `NOT_ALLOWED` code `GB_CART_NOT_COMPLETABLE` — hook นี้มี handler เดียว (`createHook`) ที่ PROMO-1/FS-3
    ใช้อยู่แล้ว ต้อง**รวมเข้า handler เดิม** ไม่ลงทะเบียนใหม่
    (b) **join ซ้ำด้วย cart เดิม** (cart มี code `GB-*` อยู่แล้วตอนเริ่ม `joinGroupWorkflow` ขั้น 1) → 409 `GB_CART_ALREADY_JOINED` (เพิ่มใน allow-list ของ
    PROMO-2) ไม่สร้าง draft order/membership — ตรวจก่อนการตรวจ `PROMOTION_NOT_COMBINABLE`
    (c) ~~storefront ล้าง cart (cookie `_medusa_cart_id`) หลัง join สำเร็จ~~ — **แทนที่รอบ 14 (owner Q16, 2026-11-03)**: storefront join ด้วย **cart ใหม่ที่สร้างเฉพาะ
    สินค้าของแคมเปญ** (กฎข้อ 29c) cart ปัจจุบันของลูกค้า (`_medusa_cart_id`) ไม่ถูกแตะและไม่ถูกล้าง; cart ใหม่ที่มี `GB-*` ไม่ถูกตั้งเป็น cart ปัจจุบัน — ทำใน GB-7a2
    (d) (review #68, ยอมรับตามการออกแบบ) ถ้าลูกค้าเอา `GB-<token>` ออกจาก cart เดิมเอง (`DELETE /store/carts/:id/promotions`) cart นั้นไม่มี `GB-*` แล้ว
    จึง join ใหม่ได้ตามปกติ (ได้ membership/draft order ใหม่ ข้อจำกัดของกฎข้อ 4 ยังคุม) — ไม่ใช่ช่องโหว่ GB-7 ไม่ต้องกันกรณีนี้ แต่ต้องไม่พึ่ง "cart เดิม join ไม่ได้"
    เป็นเงื่อนไขของ UI
15. (GB-6b, review #75) ในฟอร์มสร้างแคมเปญ ถ้ากรอกทั้ง `application_method.max_quantity` และ `max_units_per_person` ต้อง `max_quantity ≥ max_units_per_person`
    (ไม่เช่นนั้นสมาชิกจะ join ด้วยจำนวนชิ้นที่ส่วนลดไม่ครอบ) — ฟอร์มแสดง hint ข้างช่องเสมอ และแสดง error `gb-max-quantity-error` + ไม่ส่ง request เมื่อผิด;
    บังคับเฉพาะในฟอร์ม (ต้นแบบแก้ภายหลังได้ที่หน้า promotion ของ Medusa จึงบังคับฝั่ง backend ตอนสร้างได้ไม่ครบ — owner ตัดสิน Q10 2026-10-26: ไม่ทำ backend validator)
    **(รอบ 40, owner 2026-11-21 แทนส่วน "ไม่ทำ backend validator" ของ Q10)** backend ตรวจด้วย — กฎข้อ 46 (GB-23)
16. (GB-6b, qa #75) ฟอร์มสร้างแคมเปญที่ `ends_at <= now` แสดงคำเตือน `gb-ends-at-warning` (ยังส่งได้ เพราะแคมเปญเป็น `draft` และ `draft → active`
    ถูกปฏิเสธโดย backend อยู่แล้วเมื่อ `ends_at <= now`)
17. (GB-6b, review #75; ปรับรอบ 16b ตาม Q21 = ก) ทุกปุ่มที่สร้างข้อมูลในหน้า Group buying (สร้างแคมเปญ, สร้าง pool group,
    succeed/fail) กันกดซ้ำด้วย in-flight flag (`useRef`) + `disabled` ระหว่างส่ง (แบบเดียวกับ FS-10, spec 03 กฎข้อ 15) — succeed/fail idempotent ฝั่ง
    backend อยู่แล้ว (กฎข้อ 8); `POST /admin/group-buy/campaigns` idempotent ด้วย `idempotency_key` ตามกฎข้อ 33 (GB-13 — ฟอร์มส่ง key เสมอ; ผู้เรียกที่ไม่ส่ง key
    ได้พฤติกรรมเดิม แคมเปญที่ซ้ำเป็น `draft` ลบได้); การกันกดซ้ำฝั่ง UI ยังคงไว้
18. (รอบ 7, บั๊กของ GB-3 จาก review) หลัง `joinGroupWorkflow` สร้าง draft order, step `freezeDraftOrderAdjustmentsStep` ใส่ adjustment ของ `GB-<token>` แต่**ไม่คำนวณ
    order summary ใหม่** → `summary.current_order_total`/`pending_difference` ค้างที่ยอดเต็ม (ก่อนส่วนลด) กระทบหน้า order ของ admin, ยอด payment collection,
    refund และ claim ต้องแก้ให้ summary ของ draft order ตรงกับ `order.total` หลังส่วนลดทันทีหลัง join: ใช้กลไกของ Medusa ที่คำนวณ summary ใหม่ (builder ตรวจ
    source 2.22.1 ของ Order module/core-flows ว่ามี method/workflow ใด เช่นการ apply ผ่าน order change แล้ว confirm) — **ห้ามเขียนตัวเลข summary ที่คำนวณเอง
    จากราคา line**; ถ้าไม่มีกลไกให้หยุดและรายงาน (อาจต้อง ADR) draft order ที่สร้างก่อนแก้ (dev/staging) ไม่ backfill
19. (รอบ 7, ข้อจำกัดของ GB-4 ที่ยอมรับใน v1) `succeedGroupWorkflow`/`failGroupWorkflow` ถือ lock ของกลุ่มด้วย TTL 60 วินาที (ค่าที่ GB-4 ใช้) — pool ขนาดใหญ่ที่ประมวลผล
    ทุก membership (สร้าง payment collection + อีเมล) ใน lock เดียวอาจเกิน TTL แล้ว lock หลุดระหว่างทาง ทำให้ job/admin override รอบอื่นเข้ามาซ้อน
    ความถูกต้องพึ่ง idempotency ต่อ membership (กฎข้อ 8: ข้าม `awaiting_payment`/`paid`/`cancelled`) — ยังเสี่ยง payment collection ซ้ำถ้าสองรอบทำ membership
    เดียวกันพร้อมกันพอดี — **ยอมรับใน v1** (Q11 ทาง (ก), owner ยืนยัน 2026-10-27) ไม่มี task; AC-1/AC-9 ทดสอบกับกลุ่มเล็ก
20. (รอบ 8, review #100) ส่วนลด % ทำให้ `order.total` ของ draft order มีทศนิยมไม่จำกัด (เช่น 699.99…) แต่ Stripe รับหน่วยสตางค์ — ยอดของ payment collection
    ของ membership = `order.total` **ปัด 2 ตำแหน่งแบบ half-up ด้วย `MathBN`** ตอนสร้าง collection ใน `succeedGroupWorkflow` (ปัจจุบัน `group-outcome.ts` ราวบรรทัด 126
    ของ GB-4 ส่ง raw) — ทำใน GB-5 (AC-37) ไม่คำนวณยอดจากราคา line เอง (กฎข้อ 18 ยังใช้); ส่วนต่างเศษสตางค์ (< 0.005) ที่เหลือใน `summary.pending_difference`
    หลัง capture ต้องไม่ทำให้ `convertDraftOrderWorkflow`/`payment_status` ผิด — builder ยืนยันใน test AC-37 ถ้าผิดให้หยุดและรายงาน
21. (รอบ 10, GB-8, ADR-016 accepted) ลูกค้าอ่าน draft order ของกลุ่มได้**เฉพาะผ่าน membership ของตัวเอง** (route ใน "API" รอบ 10): หา membership ด้วย
    `customer_id = auth_context.actor_id` ใน query เดียวกับการหา (ไม่อ่านก่อนแล้วเทียบ) อ่าน order ผ่าน read-only link `group_buy_membership ↔ order` และ
    `order.payment_collections` ด้วย `query.graph`; ไม่ใช่ของผู้เรียก/ไม่พบ → 404 (ADR-013 ข้อ 2); route อ่านอย่างเดียว ไม่เรียก workflow/ไม่เขียนข้อมูล;
    ทำงานทั้งก่อนและหลัง draft order ถูกแปลง (GB-5) — ไม่กรอง `is_draft_order`; (review #140) เพิ่ม index `(customer_id, joined_at)` (`WHERE deleted_at IS NULL`) บน
    `group_buy_membership` + migration ใน PR ของ GB-8 — index เดิม `(campaign_id, customer_id)`, `(group_id, status)` ไม่ขึ้นต้นด้วย `customer_id` (full scan ต่อ request)
22. (รอบ 10) การสร้าง/ต่อ payment session ของ draft order ใช้ `POST /store/payment-collections/:id/payment-sessions` ของ Medusa เท่านั้น (ownership ของ CORE-12
    ผ่าน `order.customer_id` ของ collection + guard ของ PAY-6a ที่ lock `payment_collection_id` ตามภาคผนวก ADR-015) — PAY-3a พิสูจน์ด้วย integration (spec 06 AC-18)
23. (รอบ 10, GB-6d — qa/review #121) หน้ารายละเอียดแคมเปญ admin: กด succeed/fail แล้ว**ล้ม** (เช่น 400/409 เพราะกลุ่มเปลี่ยนสถานะไปแล้ว) ต้อง invalidate query ของตารางกลุ่ม
    (`groupBuyKeys.groups`) ด้วย ไม่ใช่เฉพาะตอนสำเร็จ — สถานะในตารางตรง DB โดยไม่ต้อง reload; แถวกลุ่มที่เลือกอยู่มี highlight และปุ่มปิด `gb-memberships-close`;
    เปลี่ยนหน้าของตารางกลุ่มแล้วแถวที่เลือกยังคงอยู่ถ้ายังอยู่ในหน้าใหม่ มิฉะนั้นปิด `gb-memberships-table` (ไม่ค้างตารางของกลุ่มที่มองไม่เห็น); ตัด field ที่ไม่ใช้ (`Membership.order.total`)
24. (รอบ 11, GB-N3 — qa #143, review #145) (a) highlight ของแถวกลุ่มที่เลือก (กฎข้อ 23) ต้องครอบ**ทุก** cell รวม `td` แรกที่เป็น sticky (`bg-ui-bg-base` ทับสีของแถว) — ใส่สีที่ระดับ `td`;
    (b) (แก้ถ้อยคำตาม review #152 — route ปัจจุบันคำนวณถูกแล้วในกรณีปกติ) route รายตัวของ GB-8 (`orders/[order_id]/route.ts`) กรอง `null` ออกจาก `order.payment_collections` เป็น `collections`
    อยู่แล้วแต่ส่ง `order` ดิบเข้า `getLastPaymentStatus` — ให้ส่ง `{ ...order, payment_collections: collections }` (ชุดเดียวกับที่ใช้ส่วนอื่นของ response) เพื่อให้ `null` ใน array ไม่ทำให้
    เกิด TypeError (500) และสถานะคำนวณจากชุด collection เดียวกันทั้ง response
25. (รอบ 12, GB-9 — re-review #185 GB-5) alert `GROUP_BUY_PAID_WITHOUT_ORDER` ของ GB-5 (ถึง `OPS_ALERT_EMAIL`, เหตุ `convert_failed` / `membership_cancelled`)
    **(รอบ 40 — owner 2026-11-21, ADR-024: เหตุ `membership_cancelled` คืนเงินอัตโนมัติก่อนส่ง alert ตามกฎข้อ 44; `convert_failed` คงแบบ manual)**:
    (a) ก่อนส่ง subscriber **อ่านสถานะใหม่** และส่งเฉพาะเมื่อยังเป็นเงินค้างจริง — `convert_failed`: order ยัง `is_draft_order = true` และ membership ไม่ใช่ `paid`;
    `membership_cancelled`: membership ยัง `cancelled` — ไม่เช่นนั้น log info ไม่ส่ง (กัน ops refund order ที่แปลงสำเร็จแล้ว); (b) idempotency key ของ alert = `<membership_id>:<reason>`
    (membership เดียวเจอทั้งสองเหตุได้ 2 ฉบับ); (c) runbook หัวข้อ "group buy: เงินเข้าแต่ไม่มี order" (alert `GROUP_BUY_PAID_WITHOUT_ORDER`) ใน `docs/ops/production.md`
    (แก้ถ้อยคำรอบ 13 ให้ตรงหัวข้อที่มีจริง — review #196) ขึ้นต้นด้วยขั้น "ตรวจว่า order
    ยังเป็น draft และ membership ยังไม่ `paid` — ถ้าไม่ใช่ ถือว่า alert ผิด ปิด incident ห้าม refund" และเปิด draft order ด้วย URL `/app/orders/<order_id>` (draft ไม่อยู่ในรายการ Orders);
    (d) test ที่ตั้ง `OPS_ALERT_EMAIL` คืนค่าเดิมใน `afterAll`;
    (e) (รอบ 13, review #196 — ส่งมอบใน GB-10) การอ่านสถานะใหม่ของ (a) ล้ม (เช่น `query.graph` throw) → **fail-open: ส่ง alert ต่อ** พร้อม log warn (ยอมให้ alert ซ้ำ/ผิดได้ดีกว่าเงินค้างเงียบ —
    ops มีขั้นตรวจของ (c) อยู่แล้ว); `loadMembership` ที่ subscriber เรียกต้องอยู่ใน `try` เดียวกับการตัดสิน ไม่ใช่ก่อน `try`;
    (f) test ของ runbook (`src/__tests__/ops-runbook.unit.spec.ts`) ตัดเนื้อหาหัวข้อของ (c) จากหัวข้อนั้นถึงหัวข้อระดับเดียวกันถัดไป (ไม่ใช่ถึงท้ายไฟล์) เพื่อให้ขั้นที่ตรวจอยู่ในหัวข้อนั้นจริง
26. (รอบ 12, GB-10 — review #185) ops แปลง draft order ของ membership `awaiting_payment` เอง (ปุ่ม Convert ของ `@medusajs/draft-order` หรือ `POST /admin/draft-orders/:id/convert-to-order`
    ตาม runbook ของกฎข้อ 25) → membership ต้องเป็น `paid`: subscriber ของ event ที่ `convertDraftOrderWorkflow` emit (`order.placed` — builder ยืนยันใน 2.22.1; ต่างจากนี้ให้ใช้ event
    ที่ emit จริงและบันทึกใน PR) สำหรับ order ที่มี `metadata.group_buy_membership_id` → workflow ใต้ lock ต่อ membership ตัวเดียวกับ GB-5: membership `awaiting_payment` + order
    `is_draft_order = false` + payment collection `completed` → `paid`; สถานะอื่น (รวม `paid` อยู่แล้วจากเส้นทางปกติของ GB-5) → noop + log info; ไม่ส่งอีเมลเพิ่ม
    (อีเมล `order-placed` ของการแปลงส่งแล้ว); ไม่แปลง/ไม่ refund อะไรเอง — (owner Q13 = (ก) 2026-10-28: เงินค้างจัดการแบบ manual ด้วย alert + runbook + GB-10 ใน v1);
    (รอบ 13) `loadMembership` ที่ GB-9 (#196) วางไว้ในไฟล์ workflow `membership-payment.ts` — ถ้า GB-10 ใช้ด้วย ย้ายไปเป็น helper เดียวที่ทั้งสองไฟล์ import (ไม่ copy)
27. (รอบ 12, owner Q19 = (ข) 2026-10-28 — ส่งมอบใน AF-16 ของ spec 05) order ของ group buy ได้ค่าคอม affiliate: `joinGroupWorkflow` ขั้น 3 คัดลอก `cart.metadata.affiliate_token`
    (ถ้ามี) ลง `metadata.affiliate_token` ของ draft order พร้อม key เดิม; storefront (GB-7 — รอบ 14: GB-7a2) sync cookie `aff` ลง cart ก่อนเรียก join แบบเดียวกับก่อน `placeOrder` (spec 05 กฎ 23) —
    ค่าคอมเกิดเมื่อ draft ถูกแปลงเป็น order ปกติเท่านั้น (spec 05 กฎ 41)
28. (รอบ 14, GB-11) route สาธารณะ 2 ตัวใน "API" รอบ 14:
    (a) `GET` เท่านั้น ไม่มี `authenticate` (CLAUDE.md ข้อ 5 ยกเว้นการดู) ไม่เรียก workflow ไม่เขียนข้อมูล; route `POST` เดิมใต้ `/store/group-buy/*` ยัง 401 เมื่อไม่ login (AC-15)
    (b) **ไม่คืน PII หรือข้อมูล order** (ADR-016 ทางเลือก D): ห้ามมี `customer_id`, `created_by_customer_id`, อีเมล/ชื่อลูกค้า, membership, `order_id`/ยอดของสมาชิก, `pay_deadline_at`
      (สมาชิกอ่านผ่าน GB-8) และห้ามมี id/code ของ promotion (`GBT-*` ต้นแบบ — Q7; `GB-<token>`) — response ประกอบจาก allow-list ใน "API" รอบ 14 เท่านั้น;
      (review #224) `join_token` ของ pool เปิดสาธารณะทำให้ใครก็เดา code `GB-<token>` ได้ — ยอมรับได้เพราะ cart ที่มี `GB-*` complete ไม่ได้ทุกกรณี (กฎข้อ 14a) ราคาลดได้ผ่าน `joinGroupWorkflow`
      เท่านั้น ซึ่งบังคับ login + ข้อจำกัดของกฎข้อ 4; การไม่คืน code จึงเป็นการลดข้อมูลเกินจำเป็น ไม่ใช่ด่านความปลอดภัย
    (c) แคมเปญ "active" = `status = active` **และ** อยู่ในช่วงเวลาของ Medusa campaign (`starts_at` null หรือ `<= now`, `now < ends_at`) — เงื่อนไขเดียวกับที่ join ยอมรับ (กฎข้อ 10)
      จึงไม่แสดงแคมเปญที่ job (GB-4) ยังไม่ตั้ง `ended` แต่หมดเวลาแล้ว
    (d) `pool_groups` = กลุ่ม `kind = pool`, `status = open`, `ends_at > now` ของแคมเปญนั้น พร้อม `join_token` (pool เปิดให้ทุกคน); **ไม่ list team** — token ของ team
      ได้จากลิงก์แชร์ของผู้สร้างเท่านั้น (route รายตัวด้วย token ยังเปิด team ได้)
    (e) `discount = { type, value, currency_code }` และ `product_id` อ่านจาก `application_method` ของ promotion: รายการแคมเปญ (`campaigns/active` — การ์ดบนหน้าแรก) ใช้ **ต้นแบบ** (ADR-011); หน้ากลุ่มใช้ **promotion
      ของกลุ่ม** (ส่วนลดที่สมาชิกได้จริง — ต้นแบบที่แก้ภายหลังไม่กระทบกลุ่มเดิม, Q5); (รอบ 15, กฎข้อ 30) `product_id` = ค่าเดียวใน `values` ของ `target_rules` ที่ `attribute = "items.product.id"` และ
      `operator = "in"`; ไม่มี rule แบบนี้ หรือมีมากกว่า 1 ค่า (ข้อมูลก่อนกฎข้อ 30) → `null` (หน้าไม่แสดงตัวเลือกสินค้า/ปุ่ม join) และ `campaigns/active` **ไม่คืน**แคมเปญนั้น; `currency_code` null เมื่อเป็น `percentage`
    (f) อ่านด้วย `query.graph` ครั้งเดียวต่อ request (รวม relation ที่ต้องใช้ ไม่ยิงต่อแถว) ผ่าน link เดิม (`group_buy_campaign ↔ promotion_campaign`, template, `group ↔ promotion`)
      — ไม่เพิ่ม link/model/index; แคมเปญ active พร้อมกันมีน้อย (≤ 50) จึงกรองช่วงเวลา/กลุ่มใน route ได้
      **(แก้โดยกฎ r75 ข้อ 73b: + count แบบ GROUP BY 1 ครั้ง — query คงที่ ≤ 3)**
29. (รอบ 14, owner ตอบ Q15–Q19 2026-11-03) storefront ของ group buy:
    (a) **ไม่มีหน้า `/group-buy` แยก** (Q15): แคมเปญ group buy ที่ active (`GET /store/group-buy/campaigns/active`) แสดงบน**หน้าแรก `/<cc>`** คู่กับแคมเปญ flash sale ที่ active —
      หน้าแรกปัจจุบัน (`app/[countryCode]/(main)/page.tsx`) มีแค่ Hero + rail สินค้า (ราคา flash บนการ์ดตาม spec 03 กฎข้อ 19) **ยังไม่มีส่วนแสดงแคมเปญ** จึงเพิ่มส่วน `home-campaigns`
      ที่มีการ์ด `flash-campaign-card` (ชื่อ/`banner_text`/นับถอยหลังจาก `GET /store/flash-sales/active` ของ FS-4 แบบไม่ส่ง `variant_ids` — reviewer #224 ยืนยันว่าได้แคมเปญครบ
      แต่ `getActiveFlashSales` ใน `lib/data/flash-sales.ts` คืน `null` เมื่อ `variantIds` ว่าง จึง**เพิ่มฟังก์ชันใหม่** (เช่น `listActiveFlashCampaigns()`) ในไฟล์เดิมที่เรียก route นี้โดยไม่มี query —
      ไม่แก้พฤติกรรมของ `getActiveFlashSales`; (รอบ 56, owner 2026-12-02 — ADR-041) **+ แถวสินค้าของแคมเปญ ≤ 4 ชิ้น** (รูป, ชื่อ, ราคา flash + ราคาปกติขีดฆ่า) จาก route
      `GET /store/flash-sales/:campaign_id/products` ของ FS-42 และลิงก์ "ดูทั้งหมด" ไป `/<cc>/flash-sales/<campaign_id>` เมื่อมี > 4 ชิ้น — รายละเอียด/testid ตาม spec 03 กฎข้อ 49–52)
      และ `group-campaign-card` (ชื่อ, ส่วนลด, นับถอยหลัง `ends_at`, ลิงก์ pool `group-pool-link` → `/<cc>/g/<token>` **(แก้โดยกฎ r75 ข้อ 78: pool ใกล้ครบ + ลิงก์หน้ารายการกลุ่ม)**,
      ปุ่ม `group-create-team-button` เมื่อ `group_mode ∈ {team, both}`); ส่วนนี้ใช้ cache ของหน้าแรกเดิม (`force-static` + `revalidate = 60`, ADR-017 — ข้อมูลใหม่ภายใน ≤ 90 วินาที เหมือน spec 03
      กฎข้อ 22) **รวม `sold_out`/`remaining_units` และแถวสินค้า (รอบ 56) ของการ์ด flash และ `progress_*` ของ pool ที่อาจค้าง ~90 วินาที — ยอมรับตาม ADR-017** (ราคา flash ของแถวสินค้าอ่านสดฝั่ง client — spec 03 กฎข้อ 49c) (เป็นข้อมูลแสดงผล; โควตา flash บังคับตอน complete cart
      ตาม spec 03 และข้อจำกัดของกลุ่มบังคับใน `joinGroupWorkflow` ส่วนหน้ากลุ่มอ่านสด — กฎข้อ 29b) — `sold_out`/`remaining_units` ของการ์ด flash และ `progress_*` ของ pool ไม่อ่านสดฝั่ง client (ต่างจากราคา flash ของแถวสินค้าข้างต้น — review #729); ไม่มีแคมเปญเลย → ไม่แสดงส่วนนี้ (GB-7c)
    (b) หน้ากลุ่ม `/<cc>/g/<token>` (ลิงก์แชร์ `/g/<token>` ถูก middleware เติม country อยู่แล้ว) อ่าน GB-11 แบบ `cache: "no-store"` — ความคืบหน้าตรง DB ทุกครั้งที่โหลดหน้า; แสดงสินค้า
      `product_id` ผ่าน `listProducts` เดิม (`GET /store/products` ของ Medusa) — (รอบ 15) เลือก**หลาย variant พร้อมจำนวน**ตามกฎข้อ 31; `product_id = null` → ไม่มีตัวเลือกสินค้าและไม่มีปุ่ม join
      (กฎข้อ 30 บังคับสินค้าเดียวตั้งแต่สร้าง/activate) (GB-7a1 — หน้าอ่านอย่างเดียว ยังไม่มีปุ่ม join)
    (c) **join ด้วย cart ใหม่ต่อการ join** (Q16) + **ที่อยู่และวิธีส่งก่อน join** (Q19, owner 2026-11-03 — review #224: cart ที่สร้างใหม่ไม่มี `shipping_address`/`shipping_methods`
      เพราะ Medusa 2.22.1 ไม่เติมที่อยู่ default และ `createGroupDraftOrderStep` คัดลอกที่อยู่/วิธีส่งจาก cart ตรงๆ → draft order ไม่มีที่อยู่ ยอดไม่รวมค่าส่ง และ fulfill ไม่ได้หลังแปลง — ขัด ADR-004)
      สองขั้นบนหน้ากลุ่ม (GB-7a2):
      (c1) ลูกค้าเลือก variant/จำนวน (รอบ 15: หลายรายการตามกฎข้อ 31) + **ที่อยู่ที่บันทึกไว้** (`customer.addresses` จาก `retrieveCustomer` เดิม, `group-address-select`; ไม่มีที่อยู่ → `group-join-button` disabled +
        ลิงก์ `group-add-address-link` ไปหน้าที่อยู่ใน account ของ starter) → server action สร้าง cart ใหม่ผ่าน `createCartWithItems` ใน `lib/util/server-cart.ts` (export ร่วมกับ `/buy/[items]`;
        **ไม่**เรียก `activateCart`/`setCartId`) แล้ว `sdk.store.cart.update(cart_id, { shipping_address, billing_address: <ที่อยู่เดียวกัน>, email: <อีเมลลูกค้าถ้า cart ยังไม่มี> })`
        → คืน `cart_id` + วิธีส่งจาก `listCartShippingMethods(cart_id)` ใน `lib/data/fulfillment.ts` (รับ cart id — **ไม่ใช้** `listCartOptions` เพราะอ่าน cart จาก cookie); option แบบ `calculated`
        ใช้ `calculatePriceForShippingOption` เดิมแบบหน้า checkout; ไม่มีวิธีส่งสำหรับที่อยู่นั้น → ข้อความไทยใน `group-join-error` และไม่มีปุ่ม join
      (c2) ลูกค้าเลือกวิธีส่ง (`group-shipping-option`) → server action `setShippingMethod({ cartId, shippingMethodId })` เดิม (`sdk.store.cart.addShippingMethod`) → sync cookie `aff` ลง cart
        ใหม่ (กฎข้อ 27) → `POST .../join { cart_id }`; เปลี่ยนที่อยู่ระหว่างทาง → เริ่ม (c1) ใหม่ด้วย cart ใหม่ (ไม่แก้ cart เดิมซ้ำ)
      cart ปัจจุบัน (`_medusa_cart_id`) ไม่ถูกอ่าน/แก้/ล้าง (กฎข้อ 14c); ownership: Medusa ตั้ง `customer_id` ของ cart ที่สร้างด้วย token ลูกค้า + CORE-6/CORE-12 บังคับ login → **ไม่ต้องมี backend เพิ่ม**
      (`createGroupDraftOrderStep` คัดลอก `shipping_address`/`billing_address`/`shipping_methods` อยู่แล้ว; AC-28 พิสูจน์); cart ที่ (c1) สร้างแต่ไม่ได้ join หรือ join ล้ม ถูกทิ้งไว้ (ไม่อยู่ใน cookie;
      ถ้ามี `GB-*` complete ไม่ได้ตามกฎข้อ 14a) — ยอมรับใน v1
    (d) sync `aff` ก่อน join บังคับด้วย static test ของ spec 05 กฎ 31 ที่ขยายให้ครอบไฟล์ของ GB-7a2 (ฟังก์ชันที่เรียก join ต้องเรียก `syncAffiliateBefore(` ก่อนในฟังก์ชันเดียวกัน)
    (e) ยังไม่ login แล้วกด join/สร้างทีม → ไปหน้า login (กฎข้อ 3) ไม่ยิง `POST`; ไม่แสดงปุ่ม join เมื่อกลุ่มไม่ `open` หรือ `ends_at <= now`; `group-join-button` กันกดซ้ำ
      (disable ระหว่างส่ง + in-flight flag — กดซ้ำต้องไม่สร้าง cart/membership ที่สอง); join สำเร็จ → พาไปหน้า account ที่ GB-7b
      แสดงรายการ draft order ของกลุ่ม (path ตามที่ GB-7b ส่งมอบ)
    (f) **error ของ join** (Q17 = ก): map code → ข้อความไทยใน helper เดียว แสดงที่ `group-join-error` — `GB_ALREADY_IN_OTHER_GROUP` "คุณอยู่ในกลุ่มอื่นของแคมเปญนี้แล้ว", `GB_GROUP_FULL`
      "กลุ่มนี้เต็มแล้ว", `GB_MAX_TOTAL_ORDERS_REACHED` "แคมเปญนี้ครบจำนวนออเดอร์แล้ว", `GB_UNITS_LIMIT_EXCEEDED` "เกินจำนวนชิ้นสูงสุดต่อคน (<max_units_per_person> ชิ้น)",
      `GB_ITEMS_NOT_ELIGIBLE` "สินค้านี้ไม่ร่วมแคมเปญ", `PROMOTION_NOT_COMBINABLE` "ใช้ร่วมกับโค้ดส่วนลดอื่นไม่ได้", `GB_CART_ALREADY_JOINED` "รายการนี้เข้าร่วมกลุ่มแล้ว", 400 `not_allowed`
      "กลุ่มหรือแคมเปญนี้ปิดรับแล้ว", code อื่น/5xx "เข้าร่วมไม่สำเร็จ กรุณาลองใหม่" (ถ้อยคำปรับได้ใน PR แต่ต้องต่างกันทุก code) — ใช้รูปแบบ `{ ok } | { error }` ของ CORE-4i ถ้า merge แล้ว
    (g) **สร้างทีม** (Q18 = ก): `POST /store/group-buy/groups` อย่างเดียว (ไม่ join อัตโนมัติ) แล้วพาไป `/<cc>/g/<token>` ของทีมใหม่ที่มี `group-share-link` (ลิงก์ `/g/<token>` + ปุ่มคัดลอก)
      และผู้สร้าง join เองด้วย `group-join-button` เหมือนคนอื่น; กันกดซ้ำ (disable ระหว่างส่ง + in-flight flag แบบกฎข้อ 17) เพราะ route สร้างทีมไม่ idempotent (GB-7c)

30. (รอบ 15, **owner ตัดสิน 2026-11-03**) **1 แคมเปญ group buy = 1 สินค้า**: promotion ต้นแบบต้องมี `target_rules` ที่ `attribute = "items.product.id"`, `operator = "in"` และ `values` **ค่าเดียว**
    (variant ใดก็ได้ของสินค้านั้นร่วมแคมเปญ) — **ห้าม scope ระดับ variant** (`items.variant_id`) หรือ attribute อื่นของ `items` (review #227: `scripts/seed-load.ts` เดิมใช้ `items.variant_id` → แปลงเป็น
    `items.product.id` ของสินค้าที่ variant นั้นอยู่ใน GB-6e); rule อื่นนอก `items.*` ใน `rules` ของ promotion ไม่อยู่ในกฎนี้ — บังคับที่:
    (a) zod validator ของ `POST /admin/group-buy/campaigns` (`application_method.target_rules`): ไม่มี rule นี้, `values` ว่าง หรือ > 1 ค่า → 400 `invalid_data` ข้อความระบุ code `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED`
      และ `createGroupBuyCampaignWorkflow` ตรวจซ้ำก่อนขั้น 1 (ผู้เรียก workflow ตรงไม่ผ่าน validator) → `MedusaError INVALID_DATA` code เดียวกัน ไม่สร้าง Medusa campaign/promotion;
    (b) scope ไม่ได้แก้ผ่าน route ของเรา (`updateGroupBuyCampaignWorkflow` แก้ได้แค่คอนฟิก — ส่วนลด/scope แก้ที่หน้า promotion ของ Medusa ตาม ADR-011) จึงตรวจ**ตอน `draft → active`**
      ใน `setGroupBuyCampaignStatusWorkflow` (ต้นแบบที่ถูกแก้เป็นหลายสินค้า/ไม่มี scope ระหว่าง `draft` → 400 `NOT_ALLOWED` code `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED`) และ**ตอนสร้างกลุ่ม** ใน
      `createGroupWorkflow` ขั้น 2 (ต้นแบบถูกแก้ระหว่าง `active` → 400 code เดียวกัน ไม่ clone) — กลุ่มเดิมไม่กระทบ (Q5); **ข้อยอมรับ (review #227)**: admin แก้ promotion ของกลุ่ม `GB-<token>` เองที่หน้า Medusa ให้มีสินค้าที่ 2 ได้ → `validateJoinStep` ยอม join สินค้าที่ 2 ผ่าน API
      (target_rules ของกลุ่มยอมรับ) แต่หน้ากลุ่มได้ `product_id = null` จึงไม่มีปุ่ม join — **ไม่กันที่ join** เพราะขัดกฎข้อ 30c (กลุ่มเดิมต้อง join ได้ตามเดิม); ผลข้างเคียง: ถ้าต้นแบบถูกแก้หลัง `active`
      ให้ไม่ผ่านกฎ GB-11 ซ่อน**ทั้งแคมเปญ**จาก `campaigns/active` (รวม pool ที่ยัง join ได้) → ลิงก์หายจากหน้าแรก แต่ URL `/g/<token>` ของกลุ่มเดิมยังใช้ได้ (หน้ากลุ่มอ่าน promotion ของกลุ่ม) —
      แก้ได้โดยแก้ต้นแบบกลับเป็นสินค้าเดียว;
    (c) ข้อมูลเดิมก่อนกฎนี้ (dev/staging) ไม่ backfill — GB-11 ไม่แสดงแคมเปญที่ไม่ผ่าน (กฎข้อ 28e); join ของกลุ่มเดิมยังทำงานตามเดิม (`GB_ITEMS_NOT_ELIGIBLE` คุมสินค้า)
    (d) admin picker (GB-6e) เลือกได้ 1 สินค้า — ส่วน "หลายสินค้า" ของ GB-6b/AC-33 ถูกแทนที่
31. (รอบ 15, owner) **หน้ากลุ่ม = ตะกร้าเฉพาะของสินค้านั้น** (GB-7a2): (a) ลูกค้าเลือก option ด้วย component `OptionSelect` เดิมของ PDP (`modules/products/components/product-actions/option-select.tsx`
      — import ใช้ร่วม ไม่ copy; ตรรกะหา variant จาก option ถ้าใช้ร่วมได้ให้ย้ายเป็น helper ที่ PDP และหน้ากลุ่ม import — ผู้ใช้ 2 ที่ตาม CLAUDE.md ข้อ 3) + จำนวน แล้วกด "เพิ่มในรายการ" (`group-add-variant`)
      (review #227: `id` ของ input ใน `OptionSelect` มาจาก prop `name` — ส่ง `name` ที่ไม่ซ้ำกับส่วนอื่นของหน้า; testid `option-button` ตายตัว → e2e หาภายใต้ wrapper ของหน้ากลุ่ม;
      ย้าย `optionsAsKeymap` + การหา variant จาก option ออกจาก `product-actions/index.tsx` เป็น helper ใน `lib/util/` ~30 LOC ให้ PDP และหน้ากลุ่ม import)
      → รายการ `group-selection` ในหน้า (variant เดิมซ้ำ = รวมจำนวน, แก้จำนวน/ลบรายการได้ก่อนยืนยัน); (b) ยืนยัน → cart ใหม่ **หลาย line** ตามรายการ (กฎข้อ 29c) แล้ว join ครั้งเดียว = 1 membership/1 draft order
      ที่มีทุก variant, `units` = ผลรวมจำนวน (backend เดิม `cartUnits` รวมทุก line); (c) ผลรวมเกิน `max_units_per_person` → ปุ่ม join disabled + `group-units-limit` (ตรวจฝั่ง client จากค่าในหน้า —
      ด่านจริงคือ backend กฎข้อ 4 ที่นับรวม membership เดิมด้วย); (d) **คำตัดสินของ owner (Q20, 2026-11-03)**: รายการเป็น state ในหน้า ไม่จำข้ามการออกจากหน้า (Q20ก), หลัง join แก้รายการไม่ได้ —
      leave แล้ว join ใหม่ (Q20ข), `max_units_per_person` นับรวมทุก variant (Q20ค), คงเป้า orders/units/people ทั้งสามแบบ (Q20ง)
32. (รอบ 16, GB-12 — review/qa 2026-11-04 ของ GB-7a1/7a2/7b/7c) UI ของ group buy บน storefront:
    (a) นับถอยหลังของการ์ดหน้าแรก (`CampaignCountdown`) และหน้ากลุ่ม (`GroupCountdown`) เป็น component เดียว `modules/common/components/countdown` (props: `endsAt`, `now`, `testId`, `expiredLabel`,
      `className`) — คง test id เดิม (`group-campaign-countdown`, `group-countdown`) และข้อความหมดเวลาเดิมของแต่ละที่ ("หมดเวลาแล้ว" / "หมดเวลารวมกลุ่มแล้ว"); ลบสองไฟล์เดิม;
      countdown ของ flash บน PDP (`modules/products/components/flash-sale`) ไม่อยู่ในกฎนี้
    (b) แต่ละแถวของ `group-selection` แสดงชื่อสินค้า + ชื่อ variant (`group-selection-title`) และราคาต่อชิ้นของ variant ใน region (`group-selection-price` มี `data-value` = `calculated_price.calculated_amount`,
      แสดงด้วย `convertToLocale`) จาก product ที่หน้าโหลดอยู่แล้ว — ไม่ยิง API เพิ่ม; ป้ายบอกว่าเป็นราคาก่อนส่วนลดกลุ่ม (ส่วนลดเกิดเมื่อกลุ่มสำเร็จ)
    (c) ข้อความส่วนลดแบบ `fixed` จาก `groupDiscountValue` ต่อท้าย "ต่อชิ้น" (เช่น "฿50 ต่อชิ้น") ทั้ง `group-discount` ของหน้ากลุ่มและการ์ดหน้าแรก; `percentage` คงเดิม — ฟอร์ม admin สร้างต้นแบบด้วย
      `allocation: "each"` เสมอ (`src/admin/lib/group-buy-form.ts`) และ GB-11 ไม่คืน `allocation`; ต้นแบบที่ถูกแก้เป็น `across` ที่หน้า promotion ของ Medusa ทำให้ข้อความไม่ตรง — **ยอมรับใน v1**
      (แบบเดียวกับข้อยอมรับของกฎข้อ 30b)
    (d) หน้า account (GB-7b) ที่ความกว้าง < 640px (breakpoint `sm` ของ Tailwind = 640px — **ไม่ใช่** `small` ของ starter ซึ่งเป็น 1024px ใน `tailwind.config.js`; แก้ถ้อยคำรอบ 17): `group-leave-confirm-box` วางข้อความยืนยันหนึ่งแถวและปุ่มสองปุ่มอีกแถว ปุ่มไม่ตัดคำ; ≥ 640px คงแถวเดียว
    (e) หน้า `/account/orders` ของลูกค้าที่มี `group-orders` แต่ไม่มี order ปกติ ไม่แสดง `no-orders-container` ของ `OrderOverview` ต่อท้าย — แสดง empty state เดิมเฉพาะเมื่อไม่มีทั้งสองแบบ
      (ใช้เงื่อนไข/prop ในหน้า orders ไม่ copy `OrderOverview`);
      (e1) **(owner 2026-11-04 รอบ 17)** เมื่อโหลด group orders ล้ม (แสดง `group-orders-error`) → **ไม่**แสดง `no-orders-container` แม้ไม่มี order ปกติ (ไม่รู้ว่ามี order กลุ่มหรือไม่
      จึงห้ามบอกว่า "ไม่มีคำสั่งซื้อ"); เงื่อนไขแสดง empty state = ไม่มี order ปกติ **และ** โหลด group orders สำเร็จ **และ** ได้ 0 รายการ — เขียนเป็นฟังก์ชัน pure (+ unit) ที่หน้า orders เรียก
33. (รอบ 16, GB-13 — qa GB-6e #231 O-2; owner Q21 = (ก) 2026-11-04 — แทนส่วน "ไม่ทำให้ idempotent" ของ Q10) `POST /admin/group-buy/campaigns` กันยิงซ้ำ/พร้อมกัน:
    (a) body รับ `idempotency_key` (optional, string 8–128 ตัว `[A-Za-z0-9_-]`) — ผิดรูป → 400 `invalid_data`; ไม่ส่ง → พฤติกรรมเดิม (`campaign_identifier = group-buy-<uuid>`)
    (b) มี key: `createGroupBuyCampaignWorkflow` ขอ lock `group-buy-campaign-create:<key>` ผ่าน `acquireLockStep` (Locking module, TTL/timeout ≤ 30s) → หา Medusa campaign ที่
      `campaign_identifier = group-buy-<key>` และแคมเปญของเราผ่าน link เดิมด้วย `query.graph` → พบ → คืนแคมเปญเดิม (ไม่สร้าง campaign/promotion/link ใหม่) / ไม่พบ → สร้างตามเดิมด้วย
      `campaign_identifier = group-buy-<key>` → `releaseLockStep`; `when(...)` ตั้งชื่อคงที่ (CLAUDE.md) และ compensation ของขั้นเดิมคงไว้
    (c) ตอบ 200 `{ campaign }` รูปเดียวกันทั้งสร้างใหม่และคืนของเดิม (AC-49 ยัง 200); key เดิมแต่ body ต่าง → คืนแคมเปญเดิม (key ใช้ได้ครั้งเดียวต่อการเปิดฟอร์ม — ไม่เทียบ body)
    (d) ฟอร์มสร้างแคมเปญใน admin สร้าง key ครั้งเดียวต่อการเปิด `FocusModal` และส่ง key เดิมทุกครั้งที่ submit ในรอบนั้น (ลองใหม่หลัง network ล้มได้แคมเปญเดิม);
      การกันกดซ้ำของกฎข้อ 17 คงไว้ — **(รอบ 20, owner เลือกทาง (ก) 2026-11-04 — GB-15)** สร้าง key ด้วย `crypto.getRandomValues` (มีทั้งบน http และ https)
      **ไม่ใช่** `crypto.randomUUID()` (มีเฉพาะ secure context — https/localhost; admin ที่เปิดผ่าน http เช่น staging/LAN กด "Create campaign" แล้ว throw จนฟอร์มไม่เปิด):
      helper pure `newIdempotencyKey()` ใน `src/admin/lib/group-buy-form.ts` สุ่ม 16 byte แล้วจัดรูปเป็น UUID v4 (ตั้ง bit version/variant ตาม RFC 4122 — key ยังเป็น "รูป UUID" ตาม AC-52
      และผ่าน validator เดิมของข้อ (a)); ไม่เพิ่ม dependency (ไม่ใช้ lib `uuid`), ไม่แก้ backend
34. (รอบ 16, GB-N4 — review/qa GB-6e/GB-7a2/GB-7c) hygiene ของ test: (a) `e2e/group-buy-join.spec.ts` ไม่เรียก `evidence("01-selection-address-shipping")` และ `evidence("05-guest-login")`
    (รูปถูกแทนด้วยรูปของ qa ใน `docs/evidence/group-buying/GB-7a2/REPORT.md`) — คงขั้นตรวจของ test; (b) `src/lib/util/home-campaigns.test.ts` กรณี `firstPool` ที่ `[b, a, d].reverse()` ซ้ำกับ
    `[d, a, b]` → แทนด้วยลำดับที่ต่างจริง; (c) `integration-tests/http/group-buy-campaigns.spec.ts` helper `createViaApi` assert status 200 ตรงๆ (AC-49 รอบ 15c) ไม่ใช่แค่ไม่ throw
35. (รอบ 16b, GB-14 — owner spec 01 Q-C4 = (ข) 2026-11-04; qa #238 D1) **join ต้องมีวิธีส่งที่ครอบ shipping profile ของสินค้า** — draft order ของกลุ่มไม่ผ่าน `completeCartWorkflow`
    จึงไม่ถูก `validateShippingStep` ของ Medusa ตรวจ (เช่น cart เสื้อ (profile Default) + วิธีส่ง Digital delivery (profile Digital) join ผ่าน API ได้):
    (a) ใน `validateJoinStep` (`src/workflows/group-buy/join-group.ts`, ขั้น 1 ใต้ lock, อ่านอย่างเดียว ไม่ต้องมี compensation) หลัง `assertJoinAllowed` (code 409 เดิมมาก่อน):
      อ่าน cart ด้วย `query.graph` ใน query เดิมโดยเพิ่ม field `items.requires_shipping`, `items.variant.product.shipping_profile.id`, `shipping_methods.shipping_option_id`
      (ชุดเดียวกับ `completeCartFields` ของ Medusa 2.22.1) แล้วอ่าน `query.graph({ entity: "shipping_option", fields: ["id", "shipping_profile_id"], filters: { id: <option ids> } })` แบบ `completeCartWorkflow`
    (b) helper pure `assertShippingProfilesCovered` ใน `src/modules/group_buy/utils/` (+ unit) ใช้กฎเทียบเดียวกับ `validateShippingStep`: profile ที่ต้องมี = `variant.product.shipping_profile.id` ของทุก line
      ที่ `requires_shipping = true`; profile ที่มี = `shipping_profile_id` ของ option ของทุก shipping method; มี profile ที่ต้องมีแต่ไม่อยู่ในชุด (รวม line ที่สินค้าไม่มี profile — `undefined`)
      → `MedusaError NOT_ALLOWED` code `GB_SHIPPING_PROFILE_NOT_COVERED` ข้อความขึ้นต้นด้วยชื่อ code (แบบ `SINGLE_PRODUCT_MESSAGE` — storefront จับจากข้อความเพราะ `FetchError` ไม่มี `code`)
      — ไม่สร้าง draft order/membership และไม่ใส่ `GB-<token>` ลง cart (ล้มก่อนขั้น 2); export code ใน `src/modules/group_buy/errors.ts` (**ไม่**อยู่ใน `GB_CONFLICT_CODES`)
    (c) **ข้อยกเว้น**: cart ที่ไม่มี shipping method เลย → ไม่ตรวจ (พฤติกรรมเดิม — test http/e2e/load ที่ join โดยไม่ตั้งวิธีส่งยังผ่าน; ต่างจาก `validateShippingStep` ที่ล้ม — **owner ตัดสิน Q22 = (ก) 2026-11-04**);
      cart ที่ทุก line `requires_shipping = false` (voucher) → ผ่านไม่ว่าวิธีส่งใด
    (d) storefront: `src/lib/util/group-join-error.ts` เพิ่ม `GB_SHIPPING_PROFILE_NOT_COVERED` ใน `CODES` (`message: null` — จับจากชื่อ code ในข้อความแบบ `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED`)
      ข้อความไทย "วิธีจัดส่งที่เลือกใช้กับสินค้านี้ไม่ได้ กรุณาเลือกวิธีจัดส่งใหม่" (ปรับถ้อยคำได้ใน PR แต่ต่างจากทุก code) แสดงที่ `group-join-error` แทน "ปิดรับแล้ว";
      **ห้าม**เพิ่ม `GB_*` ใน `CHECKOUT_CONFLICTS` (error map ของ checkout)
36. (รอบ 17, GB-N5 — nit review #247 (GB-14) และ #246 (GB-N4); test/cleanup ไม่เปลี่ยนพฤติกรรม) (a) `src/modules/group_buy/utils/shipping-profile.ts` ตัดเงื่อนไข `!profile ||` ที่ซ้ำซ้อน
    (ผลของ helper เท่าเดิม — unit เดิมผ่านโดยไม่แก้ expectation); (b) `integration-tests/http/group-buy-join.spec.ts` ขั้นเปลี่ยนวิธีส่งของ cart จาก O_dig เป็น O_std (AC-54) ใช้ Store API
    ด้วย token ของเจ้าของ cart (`POST /store/carts/:id/shipping-methods`) ล้วน ไม่ใช้ admin API/module service — builder ตรวจ source ของ `@medusajs/core-flows` 2.22.1 ก่อนว่า
    method O_dig หายจาก cart ใน request เดียวกัน (ระบุไฟล์/บรรทัดใน PR; ถ้าไม่หาย → หยุดและรายงาน ไม่ใช้ทางอ้อม) — **แก้ถ้อยคำรอบ 18 ตามของจริง (GB-N5 #257)**:
    `addShippingMethodToCartWorkflow` (`cart/workflows/add-shipping-method-to-cart.ts`) **ไม่ได้**ลบ method เดิมทั้งหมดก่อนเพิ่ม — ลบเฉพาะ method ที่ shipping profile ชนกับ option ใหม่
    และ method เดิมที่ option ของมันไม่มี profile (`!sm.shipping_option?.shipping_profile_id` ใน `currentCollidingShippingProfileMethodIds`); O_dig (P_dig) ไม่ชนกับ O_std (P_phys) จึงยังอยู่ แล้วถูกลบในขั้น `refreshCartShippingMethodsWorkflow` (เรียกผ่าน `refreshCartItemsWorkflow` หลังเพิ่ม)
    ที่ทิ้ง method ของ profile ที่ไม่มี item ใดใช้ (เมื่อ cart มี method > 1); และลบ comment "ไม่มี route ลบ"
    ใน `integration-tests/http/group-buy-join.spec.ts` (~938 ของ #247); (c) โค้ดสร้าง admin user + JWT (`actor_type: "user"`) ใน `beforeEach` ที่ซ้ำกันหลาย spec (review #247 นับ ≥ 8;
    develop `e45b046` มี 6 ไฟล์ + ของ GB-14) ย้ายเป็น helper เดียว `integration-tests/helpers/admin.ts` (แบบ `helpers/customer.ts` — ไม่ใช่ abstraction ล่วงหน้า: ผู้ใช้จริงหลายที่) แล้วทุก spec ที่มีโค้ดชุดนั้นเรียก helper; (d) `src/lib/util/home-campaigns.test.ts`
    ชื่อตัวแปรของ pool ตรงกับ `join_token` (เช่น `const a = pool("a", ...)`) — ปัจจุบัน `a` ถือ token `"b"` และ `b` ถือ `"a"` ทำให้อ่าน expectation ผิด
37. (รอบ 18, GB-N6 — qa #259 O-3, nit 2 ของ review #259; test-only ไม่เปลี่ยนพฤติกรรม) (a) e2e admin ของ AC-52 (ไฟล์ที่ GB-13 #259 เพิ่ม) ไม่ขึ้นกับตำแหน่งเมาส์/toast:
    ก่อนคลิก `gb-campaign-create` (หรือปุ่มอื่นที่อยู่ใต้มุม toast) หลังมี `toast` ของ `@medusajs/ui` ให้รอจน toast หาย หรือปิด toast ก่อน — ทำเป็น helper ใน `e2e/support/admin.ts` เดิม (OPS-11)
    ถ้าใช้ ≥ 2 ที่ ไม่งั้นอยู่ใน spec นั้น; ห้ามแก้ด้วย `click({ force: true })` หรือ `waitForTimeout` — **(รอบ 19) ข้อ (a) ปิดแล้วใน GB-13 #259 (commit `016f204`)**
    ก่อน GB-N6 เริ่ม; GB-N6 #269 ส่งมอบข้อ (b); (b) integration http ของเส้นทาง error **หลังขอ lock** ใน `createGroupBuyCampaignWorkflow`:
    request ด้วย key K ที่ล้มในขั้นหลัง `acquireLockStep` → error และไม่มีของค้าง — ใน #259 `validateSingleProductScopeStep` รัน**ก่อน** lock จึงอาจไม่มี input ที่ล้มด้วย 4xx หลัง lock;
    ทางที่รับได้ตามลำดับ: (1) input จริงที่ล้มหลัง lock (4xx หรือ 5xx ก็ได้ — สิ่งที่พิสูจน์คือการปล่อย lock ไม่ใช่ status); (2) ทำให้ step หลัง lock ล้มใน test
    (เช่น `jest.spyOn` service/step ใน integration test ให้ throw ครั้งเดียว) — ห้ามแก้โค้ด production เพื่อเปิดช่องให้ test; ถ้าทำไม่ได้ทั้งสองทาง → builder หยุดและรายงาน (ไม่ตัดข้อนี้เอง);
    request ถัดไปด้วย K และ body ถูกต้องสำเร็จ**โดยไม่ต้องรอ TTL ของ lock** (lock ถูกปล่อยด้วย compensation/`releaseLockStep`)
38. (รอบ 19, GB-N7 — nit review #269; test-only ไม่เปลี่ยนพฤติกรรม) ใน `integration-tests/http/group-buy-campaigns.spec.ts` test ของ GB-N6 ("POST K that fails after the lock …")
    บรรทัดเหนือ assertion `toContain("percentage number between 0 and 100")` มี comment ภาษาไทยว่า assertion นี้มีไว้ยืนยันว่า request ล้ม**หลัง lock** ใน promotion module
    (`createPromotionsWorkflow`) ไม่ใช่ล้มที่ zod validator ของ route (ถ้าล้มที่ zod จะไม่พิสูจน์การปล่อย lock); ไม่แก้ assertion/logic
39. (รอบ 26, GB-16 — performance, follow-up รอบ 25) job `group-buy-deadline` กรอง membership ที่หมดเวลาด้วย `group: { status: "succeeded", pay_deadline_at: { $lte: now } }` เพื่อให้ใช้ index `(status, pay_deadline_at)` ของกลุ่ม (วัดได้ 50–65ms ต่อรอบเมื่อกรองแค่ `pay_deadline_at`);
    ไม่เปลี่ยนพฤติกรรม: `pay_deadline_at` ถูกตั้งเฉพาะตอนกลุ่ม `succeeded` (`workflows/group-buy/group-outcome.ts:100`) และ membership `awaiting_payment` มีเฉพาะในกลุ่มนั้น
40. (รอบ 32, GB-17 — qa #374 D-1; owner สั่งทำ 2026-11-17) field จำนวนเต็มใน body ของ admin route ที่ลง column `integer` (int4) ต้องถูกจำกัด **≤ 2147483647** ที่ zod validator ของ route
    → ค่าที่เกินได้ **400 `invalid_data`** ไม่ถึง DB (ปัจจุบันได้ 500 `integer out of range` เพราะ `.int()` ยอมถึง `MAX_SAFE_INTEGER`); ค่าคงที่ `INT4_MAX = 2147483647` อยู่ที่เดียว
    (เช่น `apps/backend/src/lib/int4.ts` — ผู้ใช้ 4 module); ขอบล่าง, `nullish`/`optional`, ค่าเริ่มต้น และ field อื่นคงเดิม — รายการที่ตรวจบน develop `a9fec926` (validator ↔ column `integer` ใน migration):

| route (POST) | validator (`apps/backend/src/api/admin/…`) | field |
|---|---|---|
| `/admin/group-buy/campaigns`, `/admin/group-buy/campaigns/:id` | `group-buy/validators.ts` `configFields` (`AdminCreateGroupBuyCampaign`, `AdminUpdateGroupBuyCampaign`) | `target_value`, `max_total_orders`, `max_units_per_person`, `max_people_per_group`, `team_duration_hours`, `pay_within_hours` |
| `/admin/flash-sales/:campaign_id/config` | `flash-sales/validators.ts` `AdminUpsertFlashSaleConfig` | `per_customer_limit`, `total_cap` |
| `/admin/affiliate/programs`, `/admin/affiliate/programs/:id` | `affiliate/validators.ts` `programFields` | `attribution_window_days`, `hold_days` |
| `/admin/evoucher/pools`, `/admin/evoucher/pools/:id` | `evoucher/validators.ts` `poolFields` | `low_stock_threshold` |

    นอกขอบเขต: `limit`/`offset` ของ query (มี `max` แล้ว หรือ `OFFSET` ของ Postgres เป็น bigint), field เงินที่เป็น `bigNumber` (`face_value`, `commission_value`, `cap_per_order`),
    ข้อความ error ใต้ช่องของฟอร์ม admin (400 แสดงเป็น toast ตามเดิม — ROADMAP กลุ่ม ค; (รอบ 36 ส่วนที่ 2, 2026-11-18) ฟอร์ม Create campaign ตรวจ ≤ 2147483647 ใต้ช่องก่อนส่ง → ADM-32 spec 08 กฎ 36)
    (ข) (spec 05 Q21 = ก owner 2026-11-17) affiliate program: `hold_days` และ `attribution_window_days` จำกัด **≤ 36500** (100 ปี — เพดานทางเทคนิคกัน `matures_at` เป็น Invalid Date ไม่ใช่กฎธุรกิจ) แทนเพดาน int4 ของสอง field นี้
    → เกินได้ 400 `invalid_data`; ค่าคงที่อยู่ใน `affiliate/validators.ts` หรือ `src/lib/int4.ts` (เลือกใน PR) ที่เดียว
41. (รอบ 37, GB-18 — qa #408 O-1; **owner ตัดสิน ก 2026-11-18** และรับทราบข้อจำกัด (f)) `createGroupBuyCampaignWorkflow` ปฏิเสธส่วนลด **fixed** ที่ไม่น้อยกว่าราคาของ variant ที่ร่วมแคมเปญ:
    (a) เมื่อ `application_method.type === "fixed"` และมี `currency_code`: product id จาก `singleProductIdOf(target_rules)` (กฎข้อ 30a) → อ่านราคาด้วย `query.graph` entity `product` fields `variants.prices.amount`, `variants.prices.currency_code`, `variants.prices.price_list_id`
        → `minPrice` = ราคาต่ำสุดของ**ทุก variant** ในสกุล `currency_code` (เทียบแบบไม่สนตัวพิมพ์) เฉพาะราคาฐาน (`price_list_id` เป็น null — รวมราคาที่มี rule ของ region); คำนวณด้วย `MathBN` ใน pure helper `src/modules/group_buy/utils/` (+ unit)
    (b) `MathBN.gte(value, minPrice)` → `MedusaError(INVALID_DATA, …)` ข้อความมี `lowest variant price` + ตัวเลขทั้งสองและสกุลเงิน → **400 `invalid_data`**; `value < minPrice` → ผ่าน (พฤติกรรมเดิม)
    (c) ไม่ตรวจ (พฤติกรรมเดิม): `percentage` (เพดาน 100 ของ Medusa เดิม), fixed ที่ไม่มี `currency_code` (ให้ validation ของ Medusa ตัดสินตามเดิม), สินค้าที่ไม่มีราคาฐานในสกุลนั้นเลย
    (d) ตรวจใน step ใหม่ที่รัน**ก่อน** `acquireLockStep` และก่อนสร้างอะไร (แบบ `validateSingleProductScopeStep` — ไม่เขียนจึงไม่มี compensation); รันทุก request รวม `idempotency_key` เดิม
        (retry ด้วย body เดิมเมื่อราคาไม่เปลี่ยนได้ผลเดิม — AC-52/56 ผ่านโดยไม่แก้)
    (e) ไม่แตะ: zod validator ของ route (ต้องอ่าน DB), `AdminUpdateGroupBuyCampaign` (ไม่มีช่องส่วนลด), ฟอร์ม admin (400 แสดงเป็น toast ตาม spec 08 กฎ 36e), route/workflow ของ Medusa
    (f) ข้อจำกัด (owner รับทราบ 2026-11-18): กันได้**เฉพาะตอนสร้างแคมเปญ** — ไม่ครอบการแก้ `value` ที่หน้า promotion ของ Medusa (ต้นแบบ `GBT-*` หรือ `GB-<token>` ของกลุ่ม),
        การเปลี่ยนราคา variant หลังสร้าง และราคาใน price list (เช่น sale) → ทางกันตอนแก้อยู่ใน Q23 — **(ปิดรอบ 37) owner ตอบ Q23 = ก 2026-11-19: คงข้อจำกัดนี้** ไม่มี handler `promotionsUpdated`
    (g) ข้อเท็จจริงที่ตรวจแล้ว: Medusa 2.22.1 ไม่ให้ adjustment เกินยอดของ line (ดูตาราง "สิ่งที่ Medusa มีให้อยู่แล้ว" รอบ 37) → ยอดไม่ติดลบ ความเสียหายสูงสุดคือ line เป็น 0 (ได้ของฟรี) ซึ่งกฎนี้กันตอนสร้าง
    (h) (ปิดรอบ 37 — nit review #411) `allocation: "across"` เทียบ `value` กับราคาต่อหน่วยต่ำสุดเช่นเดียวกับ `each` — **ตั้งใจ** (เข้มกว่าจำเป็นเมื่อส่วนลดกระจายหลายชิ้น แต่ใช้กฎเดียวง่ายต่อการตรวจ; GB-18 มี test "allocation across" ทั้ง unit และ integration)
    (i) (ปิดรอบ 37 — review #414) ข้อเท็จจริง: `query.graph` ของ `variants.prices` ไม่คืนราคาของ price list อยู่แล้ว (Pricing module กรอง `price_list_id` null ใน `price_set.prices`) → ตัวกรอง `price_list_id` ใน helper เป็นการกันไว้ก่อน
        และเคส "price list THB 100 ไม่นับ" ของ AC-61b ผ่านบน develop ด้วย (ไม่ใช่ red — red ของ GB-18 คือเคส 400)

## Acceptance criteria
- AC-1 เมื่อมีแคมเปญ (เป้าหมาย 3 ออเดอร์, −30%) และลูกค้าที่ login แล้ว 3 คนเข้าร่วม pool P แล้ว
  ภายใน 60 วินาที กลุ่มต้องเป็น `succeeded`, แต่ละคนมี draft order พร้อม payment collection และ
  แต่ละคนได้รับอีเมลพร้อมลิงก์ชำระเงิน
- AC-2 จาก AC-1 เมื่อสมาชิกชำระเงินด้วยบัตรทดสอบในหน้าชำระเงิน แล้ว draft order ของเขา
  ต้องกลายเป็น order ปกติที่ `payment_status=captured` และ membership เป็น `paid`
  (รอบ 14: ส่วน API ส่งมอบแล้วใน GB-5; ส่วน e2e ทั้งข้อ → **GB-7b** — setup join ผ่าน `POST /store/group-buy/groups/:token/join` ใน helper ของ test ไม่ต้องใช้ route สาธารณะ/หน้ากลุ่ม)
- AC-3 เมื่อแคมเปญมีสมาชิก 2 คน ณ `ends_at` แล้ว draft order ทั้งสองต้องถูกยกเลิก,
  membership เป็น `cancelled`, ลูกค้าทั้งสองได้รับอีเมล; ไม่มีการสร้าง payment collection
- AC-4 เมื่อ `max_people_per_group=2` และลูกค้า A, B อยู่ในกลุ่มแล้ว การเข้าร่วมของลูกค้าคนที่ 3 ต้องได้ 409;
  ส่วนออเดอร์ที่ 2 ของลูกค้า A ในกลุ่มเดียวกันต้องสำเร็จ (201) และ `progress_people` ยังเป็น 2
- AC-5 เมื่อ `max_units_per_person=1` การเข้าร่วมด้วย cart ที่มี qty 2 ต้องได้ 409
- AC-6 (HTTP, GB-3) เมื่อ `group_mode=pool` `POST /store/group-buy/groups` ต้องได้ 403; เมื่อเป็น `both` ต้องได้ 201
  พร้อม `join_token` และ `ends_at` ของตัวเอง (ระดับ workflow ดู AC-19)
- AC-7 เมื่อลูกค้า A มี 2 membership (1 ชิ้น/ออเดอร์) ในกลุ่มที่ยังไม่สำเร็จ แล้ว leave membership แรก:
  draft order นั้นถูกยกเลิก, `progress_orders −1`, `progress_units −1`, `progress_people` ไม่เปลี่ยน;
  เมื่อ leave membership ที่สอง: `progress_people −1`; จากนั้น A เข้าร่วมกลุ่มเดิมหรือกลุ่มอื่นในแคมเปญเดียวกันได้ (201)
- AC-8 การเข้าร่วมพร้อมกัน 20 ครั้งจากลูกค้า 20 คนที่ต่างกันกับ `max_people_per_group=5` → ต้องมี membership
  ที่ไม่ใช่ `cancelled` พอดี 5 รายการจากลูกค้า 5 คน และ `progress_people=5`
- AC-9 การรัน succeed/fail สองครั้งกับกลุ่มเดียวกันต้องไม่สร้าง payment collection,
  การยกเลิก หรืออีเมลซ้ำ
- AC-10 เมื่อกลุ่มสำเร็จและ `pay_within_hours=1` สมาชิกที่ยังไม่ชำระหลัง 1 ชม. ต้องมี
  order ที่ถูกยกเลิกและได้รับอีเมล "หมดเวลา"; สมาชิกที่ชำระแล้วไม่ได้รับผลกระทบ
- AC-11 `target_type=units`, เป้าหมาย 10: รวม 10 ชิ้นจากออเดอร์ใด ๆ → succeeded; 9 ชิ้น → failed
- AC-12 `target_type=people`, เป้าหมาย 3: ลูกค้า 3 คนไม่ซ้ำกัน (คนหนึ่งมี 2 ออเดอร์) → succeeded;
  ลูกค้า 2 คนรวม 4 ออเดอร์ → failed
- AC-13 แคมเปญ `max_total_orders=5` (2 กลุ่ม): การเข้าร่วมครั้งที่ 6 ในกลุ่มใดก็ตาม (รวมออเดอร์ซ้ำของสมาชิกเดิม)
  ต้องได้ 409; การเข้าร่วมพร้อมกัน 8 ครั้งกระจาย 2 กลุ่มจากแคมเปญว่าง → สำเร็จพอดี 5
- AC-14 cart ที่มี code `SAVE10` ไม่สามารถเข้าร่วมได้ (409 `PROMOTION_NOT_COMBINABLE`); หลังเข้าร่วมแล้ว
  การใส่ `SAVE10` ให้ cart ที่มี `GB-*` ต้องถูกปฏิเสธด้วย `PROMOTION_NOT_COMBINABLE`; cart ที่มีส่วนลด flash
  (automatic + exclusivity rule) เข้าร่วมได้ และ draft order มี adjustment จาก `GB-*` เท่านั้น ไม่มีจาก flash
- AC-15 join/create/leave โดยไม่ auth → 401
- AC-16 Storefront (รอบ 14 แยกเป็น 2 ส่วน):
  - AC-16a (**GB-7a1**) Given team G ของแคมเปญ `target_type=people` `target_value=3` ที่มีสมาชิก 2 คน When เปิดหน้ากลุ่มของ G (ไม่ login) Then `group-member-count` มีตัวเลข 2,
    `group-progress` มีตัวเลข 2 และ 3, `group-countdown` แสดงเวลาที่เหลือก่อน `ends_at` (ค่าลดลงเมื่อรอ ≥ 2 วินาที) และข้อความมีอักษรไทย; When ลูกค้าคนที่ 3 join ผ่าน API แล้ว reload
    Then `group-member-count` = 3 (กฎข้อ 29a) (e2e + screenshot)
  - AC-16b (**GB-7b**) หน้า account แสดง `group-pay-deadline` "ชำระเงินภายใน <time>" และหน้าชำระเงินทำรายการสำเร็จด้วย PromptPay (e2e + screenshots)
- AC-17 `max_units_per_person=2`: ลูกค้าที่มี membership 1 ชิ้นอยู่แล้ว เข้าร่วมซ้ำด้วย qty 2 → 409;
  ด้วย qty 1 → 201; หลัง leave membership แรก เข้าร่วมด้วย qty 1 ได้อีก (นับเฉพาะที่ไม่ใช่ `cancelled`)
- AC-18 ลูกค้าที่มี membership ในกลุ่ม G1 เข้าร่วม G2 ของแคมเปญเดียวกัน → 409 `GB_ALREADY_IN_OTHER_GROUP`;
  ลูกค้าที่ยังไม่มี membership ยิง join G1 และ G2 พร้อมกัน → สำเร็จพอดี 1 ครั้ง
- AC-19 (workflow, GB-2b) `createGroupWorkflow` บนแคมเปญ `active` ที่อยู่ในช่วงเวลา: `group_mode=pool` + `kind=team` → error type
  `forbidden` (403); `group_mode=team` + `kind=pool` → `forbidden`; `group_mode=both` + team (`team_duration_hours=2`,
  campaign ends ใน 10 ชม.) → กลุ่ม `open` มี `join_token` ไม่ซ้ำ, `created_by_customer_id`, `ends_at = created + 2 ชม.`;
  team ที่ campaign ends ใน 1 ชม. → `ends_at = campaign.ends_at`; admin สร้าง pool (`group_mode=pool`) → `ends_at = campaign.ends_at`
  และ `POST /admin/group-buy/campaigns/:id/groups` ได้ 201
- AC-20a (GB-2a) `createGroupBuyCampaignWorkflow` (−30%, scope = product X) สร้าง Medusa campaign + promotion ต้นแบบ
  `status=draft`, `is_automatic=false`, code ขึ้นต้น `GBT-` ที่ link (template) กับแคมเปญ; ใส่ code ต้นแบบลง cart ที่มี X
  → ไม่มี adjustment; `DELETE` แคมเปญ `draft` → แคมเปญ, ต้นแบบ, Medusa campaign และ link ถูกลบ; `DELETE` แคมเปญ `active` → 400
- AC-20b (GB-2b) สร้างกลุ่มแล้วได้ promotion `GB-<token>` `status=active` ที่ `campaign_id`, `application_method`
  (type/value/target_rules) และ `rules` ตรงกับต้นแบบ; ใส่ `GB-<token>` ลง cart ที่มี X → adjustment −30% เฉพาะ line X
- AC-21a (GB-2a) transition `active → draft`, `ended → active` → 400; `draft → active` แล้ว `active → ended` → สำเร็จ;
  เรียก `active` ซ้ำบนแคมเปญ `active` → no-op 200; แก้ `target_value` ของแคมเปญ `active` → 400
- AC-21b (GB-2b) สร้างกลุ่มบนแคมเปญ `draft` หรือ `ended` → 400 `not_allowed`; แคมเปญ `active` ที่ Medusa campaign
  `starts_at` อยู่ในอนาคต → 400 `not_allowed` และไม่มี promotion `GB-*` ถูกสร้าง
- AC-22 (GB-4) แคมเปญ `active` ที่ Medusa campaign `ends_at` ผ่านไปแล้ว → หลัง job รอบถัดไปเป็น `ended`;
  สร้างกลุ่มใหม่ได้ 400
- AC-23 (GB-3) join กลุ่ม `open` ขณะที่ Medusa campaign `starts_at` อยู่ในอนาคต (แก้ `starts_at` หลังสร้างกลุ่ม) → 400
  `not_allowed`; join กลุ่มที่ promotion `GB-<token>` ถูกตั้งเป็น `inactive` → 400 `GB_DISCOUNT_NOT_APPLIED`; ทั้งสองกรณี
  ไม่มี draft order, ไม่มี membership, ตัวนับไม่เปลี่ยน และ cart ไม่มี `GB-<token>` ค้าง
- AC-24 (GB-3, ADR-013) customer B ล็อกอินแล้ว `POST /store/group-buy/groups/:token/join` ด้วย `cart_id` ของ customer A → 404;
  ไม่มี membership, ไม่มี draft order, ตัวนับของกลุ่มไม่เปลี่ยน และ cart ของ A ไม่มี `GB-<token>` (promotions/adjustments เหมือนก่อนเรียก)
- AC-20c (GB-2c, กฎข้อ 12) `POST /admin/group-buy/campaigns` ที่ไม่ส่ง `is_tax_inclusive` → promotion ต้นแบบ `is_tax_inclusive=true`; ส่ง
  `false` → `false`; ไม่ใช่ boolean → 400; แคมเปญ (ค่าเริ่มต้น) ส่วนลด `fixed` ฿100 THB scope = product X ที่ราคา ฿1,070 (รวม VAT) → สร้างกลุ่ม
  แล้วใส่ `GB-<token>` ลง cart ที่มี X qty 1 → `cart.total` ลดลงพอดี 100; control: ต้นแบบ `is_tax_inclusive=false` → ลดลงไม่เท่ากับ 100
  (≈ 107 ตามการคำนวณของ Medusa — ยืนยันว่า test แยกสองกรณีออกจากกันได้)
- AC-20d (GB-2c, ปิดช่องว่าง test ของ GB-2b) `createGroupWorkflow` ที่ทำให้ขั้นสร้าง link `group ↔ promotion` ล้ม (test inject error ครั้งเดียว
  เช่น mock `link.create` ให้ throw) → workflow ล้ม, ไม่มี promotion `GB-*` ใหม่, ไม่มี `GroupBuyGroup` ใหม่ (นับก่อน/หลังเท่ากัน) และ error
  ที่ผู้เรียกได้รับเป็น error ของขั้น link; เรียกซ้ำโดยไม่ inject → สำเร็จ
- AC-25 (GB-3b, กฎข้อ 13) Given membership M ของ A ในกลุ่ม `open` When B leave M Then 404 และ M, draft order, ตัวนับไม่เปลี่ยน; When A leave M
  Then 200, M `cancelled`, draft order `canceled`; When A leave M ซ้ำ Then 400 `not_allowed` และตัวนับไม่ลดซ้ำ; Given กลุ่ม `succeeded` (ตั้งผ่าน module)
  When A leave membership ในกลุ่มนั้น Then 400 และไม่มีอะไรเปลี่ยน; Given กลุ่ม `open` ที่ `ends_at <= now` (รอบ 8, กฎข้อ 13) When A leave Then 400
  `not_allowed` และไม่มีอะไรเปลี่ยน; Given ขั้น `cancelOrderWorkflow` ล้ม (inject ครั้งเดียว) Then M กลับเป็น `joined`
  และตัวนับเท่าก่อนเรียก (integration http)
- AC-26 (GB-3, กฎข้อ 14a) Given A join กลุ่ม G ด้วย cart C สำเร็จ (C มี `GB-<token>`) When A `POST /store/carts/C/complete` Then 400 `type=not_allowed`
  code `GB_CART_NOT_COMPLETABLE`, `C.completed_at` ยัง null และไม่มี order ใหม่ที่ไม่ใช่ draft; Given cart ที่ใส่ `GB-<token>` ผ่าน
  `POST /store/carts/:id/promotions` โดยไม่ join Then complete ได้ 400 เหมือนกัน; Given cart ที่ไม่มี `GB-*` (มีส่วนลด flash) Then complete สำเร็จตามเดิม
  (test ของ PROMO-1/FS-3 ยังผ่าน) (integration http)
- AC-27 (GB-3, กฎข้อ 14b) Given A join G ด้วย cart C สำเร็จ When A join G (หรือกลุ่มอื่นของแคมเปญเดียวกัน) ด้วย C อีกครั้ง Then 409
  `{ type: "conflict", code: "GB_CART_ALREADY_JOINED" }`, membership/draft order/ตัวนับไม่เปลี่ยน; When A join G ด้วย cart ใหม่ C2 Then 201 (integration http)
- AC-28 (**GB-7a2**, กฎข้อ 14c, 29c — แทนที่รอบ 14 ตาม owner Q16/Q19) Given A login แล้วมีที่อยู่ที่บันทึกไว้ 2 รายการ (H1, H2 ในประเทศไทย) และ cart ปัจจุบัน C (cookie `_medusa_cart_id = C`)
  ที่มีสินค้า Z นอกแคมเปญ qty 2 When A เปิดหน้ากลุ่ม เพิ่ม variant V1 qty 2 และ V2 qty 1 ของสินค้าในแคมเปญ (รอบ 15, กฎข้อ 31) ลงรายการ `group-selection`, เลือกที่อยู่ H2 ใน `group-address-select`, เลือกวิธีส่ง S ใน `group-shipping-option` แล้วกด
  `group-join-button` (ซ้ำด้วย `dblclick`) Then มี `POST .../join` **1** ครั้งด้วย `cart_id ≠ C`; cookie `_medusa_cart_id` ยังเป็น C; C (อ่านผ่าน
  store API) มี line ของ Z qty 2 เหมือนก่อนและไม่มี promotion `GB-*`; draft order ที่สร้าง (อ่านผ่าน admin API) มี item ครบ 2 รายการ V1 qty 2 และ V2 qty 1 (ไม่มีสินค้าอื่น), membership `units = 3`, `customer_id = A`, `shipping_address` ตรงกับ H2
  (`address_1`, `postal_code`, `country_code`, `phone`), `shipping_methods` 1 รายการที่ `shipping_option_id = S`, `shipping_total` = ราคาของ S และ `total` = ยอด item หลังส่วนลด + ค่าส่ง (เทียบ
  `MathBN`); Given ลูกค้า B ที่ไม่มีที่อยู่ When เปิดหน้ากลุ่ม Then `group-join-button` disabled, มี `group-add-address-link` และไม่มี `POST /store/carts` เกิดจากหน้า; cart ที่ใช้ join (`GET /store/carts/<cart_id ของ request>` ด้วย token ของ A ได้ 200)
  มี `customer_id = A`; When join ตอบ 409 `GB_GROUP_FULL` (กลุ่มเต็ม) Then `group-join-error` มีข้อความไทยและ C ยังไม่เปลี่ยน (e2e); unit: helper map ทุก code ในกฎข้อ 29f
  ได้ข้อความที่ต่างกันทุกตัวและมีอักษรไทย (unit Vitest — **GB-7a2a**);
  (รอบ 15) Given `max_units_per_person = 3` When รายการรวม 4 ชิ้น (ข้าม variant) Then ปุ่ม `group-join-button` disabled พร้อมข้อความไทย `group-units-limit` และไม่มี `POST /store/carts`;
  Given A มี membership 2 ชิ้นอยู่แล้วในแคมเปญ When join ด้วยรายการรวม 2 ชิ้น Then backend ตอบ 409 `GB_UNITS_LIMIT_EXCEEDED` และ `group-join-error` แสดงข้อความของ code นั้น (นับรวมทุก variant/membership — กฎข้อ 4) (e2e)
- AC-29 (GB-6a, #75) Given admin ล็อกอิน When เปิด route "Group buying" Then ตารางแสดงแคมเปญจาก `GET /admin/group-buy/campaigns` (ชื่อ + สถานะ);
  When กรอกฟอร์มสร้างครบแล้ว submit Then มี `POST /admin/group-buy/campaigns` 1 ครั้ง และแคมเปญใหม่สถานะ `draft` ปรากฏในตารางโดยไม่ reload
  (e2e admin หรือ component test ที่ mock `fetch` ตามที่ #75 ใช้)
- AC-30 (GB-6b) Given แคมเปญ `draft` When เปิดหน้ารายละเอียด Then เห็น `gb-campaign-activate` และ `gb-campaign-delete` ไม่เห็น `gb-campaign-end`;
  When กด activate แล้วยืนยัน Then `POST .../status {status:"active"}` 1 ครั้ง, badge เป็น `active`, `gb-campaign-delete` หายไป และเห็น `gb-campaign-end`;
  Given แคมเปญ `ended` Then ไม่มีปุ่มเปลี่ยนสถานะ/ลบ; Given แคมเปญ `draft` When กดลบแล้วยืนยัน Then `DELETE /admin/group-buy/campaigns/:id` 1 ครั้ง
  และกลับไปหน้ารายการที่ไม่มีแคมเปญนั้น; When กดลบแล้ว**ยกเลิก**ในกล่องยืนยัน Then ไม่มี request (e2e admin)
- AC-31 (GB-6b) Given แคมเปญ `active` `group_mode=both` ที่มีกลุ่ม 2 กลุ่ม Then `gb-groups-table` มี 2 แถว แต่ละแถวแสดง kind, status, ความคืบหน้า
  (`progress_*` ตาม `target_type` / `target_value`), `ends_at`; When `dblclick` `gb-create-pool-group` Then `POST .../groups` **1** ครั้ง และตารางมี 3 แถว;
  Given แคมเปญ `draft` หรือ `group_mode=team` Then ไม่มี `gb-create-pool-group` (e2e admin)
- AC-32 (GB-6b, กฎข้อ 15–17) Given ฟอร์มสร้างแคมเปญ When `max_quantity=1`, `max_units_per_person=2` แล้ว submit Then เห็น `gb-max-quantity-error`
  และไม่มี `POST /admin/group-buy/campaigns`; When `max_quantity=2` (หรือเว้นว่าง `max_units_per_person` — ช่อง `max_quantity` บังคับกรอกในฟอร์ม
  จึงเว้นว่างไม่ได้; แก้ถ้อยคำรอบ 8 ตาม review #96) Then ส่งได้; When `ends_at` เป็นเวลาที่ผ่านไปแล้ว Then
  เห็น `gb-ends-at-warning` และยังส่งได้ (แคมเปญ `draft`); When `dblclick` ปุ่ม submit ของฟอร์มที่ถูกต้อง Then มี `POST` **1** ครั้งและแคมเปญใหม่ 1 แถว
  (component test ที่ mock `fetch` หรือ e2e admin)
- AC-33 (GB-6b — **รอบ 15 แทนที่ด้วย AC-50** ส่วนจำนวนสินค้า: picker เลือกได้ 1 ตัว; ส่วน "ไม่มีช่องกรอก product ID" ยังใช้) ~~Given ฟอร์มสร้างแคมเปญ When เลือกสินค้า 2 ตัวผ่าน `gb-product-picker` (ค้นหาด้วยชื่อ) แล้ว submit Then body ของ `POST` มี~~
  ~~`application_method.target_rules = [{ attribute: "items.product.id", operator: "in", values: [<id1>, <id2>] }]`; และในฟอร์มไม่มีช่องกรอก product ID~~
  ~~แบบข้อความอิสระ (component test ตรวจ body ที่ส่ง)~~
- AC-34 (GB-6c) Given กลุ่ม G ที่มี membership 2 รายการ (`joined` 1, `cancelled` 1) When admin `GET /admin/group-buy/groups/G/memberships` Then 200
  `count=2` และแต่ละรายการมี `order_id`, `order.status`, `order.payment_status`, `customer.email` ตรงกับ DB; `limit=1&offset=1` → 1 รายการ `count=2`;
  `limit=101`, `limit=0`, `offset=-1`, `limit=abc` → 400; กลุ่มไม่มีจริง → 404; ไม่มี token → 401
  (integration http)
- AC-35 (GB-6c) Given กลุ่ม `open` ที่มีสมาชิก When admin เปิดแถวกลุ่มใน `gb-groups-table` Then `gb-memberships-table` แสดงสมาชิกครบพร้อมลิงก์ไป
  หน้า order ของ Medusa admin (`/draft-orders/<order_id>` เมื่อ order ยังเป็น draft, `/orders/<order_id>` เมื่อแปลงแล้ว — builder ยืนยัน path ของ dashboard
  2.22.1); When กด `gb-group-succeed` แล้วยืนยัน Then `POST /admin/group-buy/groups/G/succeed` 1 ครั้ง (ซ้ำด้วย `dblclick` ก็ 1 ครั้ง), status ของกลุ่มเป็น
  `succeeded` และปุ่ม succeed/fail หายไป; Given กลุ่มที่ไม่ใช่ `open` Then ไม่มีปุ่ม succeed/fail (e2e admin)
- AC-36 (GB-3c, กฎข้อ 18) Given แคมเปญ −30% scope = product X ราคา ฿1,000 When A join ด้วย cart ที่มี X qty 1 Then draft order มี `total` = 700 และ
  `summary.current_order_total` = 700, `summary.pending_difference` = 700 (ยังไม่มี payment; เทียบด้วย `MathBN`/raw ไม่ใช่ float); `GET /admin/orders/:id`
  (หรือ `/admin/draft-orders/:id`) คืน summary เท่ากัน; When `createOrUpdateOrderPaymentCollectionWorkflow` ของ draft order นั้นโดยไม่ระบุ amount Then
  `amount` = 700 (แก้รอบ 8 ตาม review #100: workflow นี้คิดยอดจาก `summary.pending_difference` — `createOrderPaymentCollectionWorkflow` ไม่อ่าน summary
  จึงพิสูจน์บั๊กไม่ได้); หลัง GB-3c draft order มี `version` = 2 (ผลของ order change ที่ confirm — test ที่อ่าน item/adjustment ต้องไม่ยึด version 1)
  (integration http)
- AC-37 (GB-5, รอบ 8, review #100) Given แคมเปญส่วนลด % ที่ทำให้ `order.total` ของ draft order มีทศนิยมเกิน 2 ตำแหน่ง (เช่น 699.99…; builder ใช้ fixture
  ราคา/ส่วนลดที่ #100 พบ) When กลุ่มสำเร็จ (GB-4) Then `payment_collection.amount` มีทศนิยม ≤ 2 ตำแหน่ง = `order.total` ปัด 2 ตำแหน่งแบบ half-up ด้วย
  `MathBN` (ไม่ใช้ `Number`); When สมาชิกชำระและ capture ยอดนั้นผ่าน provider (mock หรือ Stripe test mode) Then `payment_collection.status` = `completed`
  (ไม่ใช่ `partially_captured`/`authorized`), draft order ถูกแปลงเป็น order ปกติ (`convertDraftOrderWorkflow` สำเร็จ), order `payment_status=captured`
  และ membership `paid` (integration http, กฎข้อ 20)
- AC-38 (GB-8, กฎข้อ 21) Given A มี membership M1 (`joined`) และ M2 (`cancelled`) ในแคมเปญเดียวกัน และ B มี membership M3 When A `GET /store/customers/me/group-buy/memberships`
  Then 200 `count=2` มี M1, M2 (ไม่มี M3) แต่ละรายการมี `group.status`, `group.pay_deadline_at`, `campaign.name`, `order.id`, `order.is_draft_order=true`, `order.total`
  เท่ากับ draft order ใน DB (เทียบ `MathBN`); `limit=1&offset=1` → 1 รายการ `count=2`; `limit=101`, `limit=0`, `offset=-1` → 400; ไม่มี token → 401 (integration http)
- AC-39 (GB-8, กฎข้อ 21) Given กลุ่มของ M1 สำเร็จแล้ว (GB-4 สร้าง payment collection) When A `GET /store/customers/me/group-buy/orders/<order ของ M1>` Then 200 มี `items`,
  `payment_collections[0].amount` = ยอดของ collection ใน DB, `membership.status = "awaiting_payment"`, `group.pay_deadline_at` และ header `Cache-Control` มี `no-store`;
  When B เรียก path เดียวกัน, A เรียกด้วย `order_xxx` ที่ไม่มีจริง หรือด้วย id ของ order ปกติของ A ที่ไม่ใช่ group buy Then 404 `type = "not_found"`; ไม่มี token → 401;
  Given A สร้าง session ผ่าน `POST /store/payment-collections/:id/payment-sessions` แล้ว When GET ซ้ำ Then `payment_sessions` มี session นั้น และ `data` มี key เฉพาะ
  `id`, `client_secret`, `status` (ไม่มี key อื่นของ provider) (integration http); Given migration ของ GB-8 รันแล้ว Then `pg_indexes` ของ `group_buy_membership` มี index ที่คอลัมน์
  `(customer_id, joined_at)` (integration modules)
- AC-40 (GB-8, กฎข้อ 21) Given draft order ของ M1 ถูกแปลงเป็น order ปกติแล้ว (ตั้งผ่าน `convertDraftOrderWorkflow` ใน test) When A GET รายตัว Then 200 `order.is_draft_order=false`
  และ `membership.status` ตาม DB (integration http)
- AC-41 (GB-6d, กฎข้อ 23) Given กลุ่มที่หน้าแสดงเป็น `open` แต่ใน DB ถูกตั้งเป็น `succeeded` แล้ว (ทาง API ระหว่างที่หน้าเปิดอยู่ หรือ mock `fetch`) When admin กด
  `gb-group-fail` แล้วยืนยัน และ route ตอบ 4xx Then มี request `GET` รายการกลุ่มใหม่ และภายใน 5 วินาทีโดยไม่ reload status ของแถวกลุ่มใน `gb-groups-table` เป็น `succeeded`
  และปุ่ม succeed/fail หายไป; Given เลือกแถวกลุ่มอยู่ When กด `gb-memberships-close`
  Then `gb-memberships-table` หายไป; When เปลี่ยนหน้าของตารางกลุ่มไปหน้าที่ไม่มีแถวที่เลือก Then ไม่มี `gb-memberships-table`; grep: type `Membership` ใน
  `src/admin/` ไม่มี `order.total` (e2e admin หรือ component test ที่ mock `fetch`)
- AC-42 (GB-N3, กฎข้อ 24) Given เลือกแถวกลุ่มใน `gb-groups-table` Then computed `background-color` ของ `td` แรกของแถวนั้นเท่ากับของ `td` ที่สองและต่างจากแถวที่ไม่ถูกเลือก (e2e admin);
  unit ของ handler `GET` ของ route รายตัว GB-8 (mock `query.graph` คืน order ที่ `payment_collections: [null, c]` โดย `c.status = "authorized"`) Then ไม่ throw และ `payment_status` =
  ค่าที่ `getLastPaymentStatus` ให้กับ order ที่มีเฉพาะ `c` — test นี้**ล้มก่อนแก้** (TypeError); integration เดิมของ AC-38..40 ยังผ่าน (unit jest + integration http)
- AC-43 (GB-9, กฎข้อ 25) unit ของฟังก์ชันตัดสินการส่ง alert: `convert_failed` + order `is_draft_order=false` → ไม่ส่ง; + membership `paid` → ไม่ส่ง; + draft และ `awaiting_payment` → ส่ง;
  `membership_cancelled` + membership `cancelled` → ส่ง; key = `<membership_id>:<reason>`; integration: กรณีสต็อกหมดตอนแปลงและกรณี capture หลังยกเลิก (test เดิมของ GB-5) ยังได้ alert
  1 ฉบับต่อกรณี; unit อ่าน `docs/ops/production.md`: หัวข้อ group buy มีขั้นตรวจ draft ก่อนขั้น refund และมี `/app/orders/`; `process.env.OPS_ALERT_EMAIL` หลัง suite เท่ากับก่อน suite
  (unit jest + integration http)
- AC-44 (GB-10, กฎข้อ 26) Given membership M `awaiting_payment` ที่ collection `completed` แต่ order ยังเป็น draft (สร้างสภาพแบบ test สต็อกหมดของ GB-5 แล้วเติมสต็อก) When admin
  `POST /admin/draft-orders/<order>/convert-to-order` Then order `is_draft_order=false` และ M เป็น `paid` ภายในรอบ subscriber; ส่ง event ซ้ำ → ไม่เปลี่ยน/ไม่มี error; Given membership
  `awaiting_payment` ที่ collection ยังไม่ `completed` แล้ว admin แปลง Then M ไม่เปลี่ยน และมี log info; Given เส้นทางปกติของ GB-5 (capture → membership `paid` → แปลง → event)
  When subscriber ของ GB-10 ทำงาน Then เป็น noop ภายใต้ lock ต่อ membership (ไม่ error, ไม่ deadlock — ขอ lock ได้ภายใน timeout ของ GB-5 และ test จบภายใน timeout ปกติ) และ subscriber อื่นของ
  event เดียวกัน (affiliate attribution, e-voucher) ยังทำงาน; AC-2 (API) ของ GB-5 ยังผ่าน (integration http);
  (รอบ 13, กฎข้อ 25e–f — follow-up #196) unit ของ subscriber `group-buy-payment-captured.ts` (mock `query.graph` ให้ throw ตอนอ่านสถานะใหม่): ยังสร้าง notification alert 1 ฉบับ
  ด้วย key `<membership_id>:<reason>` และมี log warn; unit ของฟังก์ชันตัดสินส่ง alert (`src/modules/group_buy/utils/membership-payment.ts`) มีกรณี membership `joined` (`membership_joined`)
  ตามผลที่ฟังก์ชันกำหนด (assert ค่าตรง ไม่ใช่แค่ไม่ throw); unit ของ runbook: ตัวแปรเนื้อหาหัวข้อ "group buy: เงินเข้าแต่ไม่มี order" จบก่อนหัวข้อ `###` ถัดไป
  (fixture: ขั้นตรวจ draft ที่อยู่ในหัวข้อถัดไปเท่านั้น → test ล้ม; positive control ใน PR); grep: `loadMembership` ประกาศที่เดียว (unit jest)
- AC-45 (GB-11, กฎข้อ 28) Given แคมเปญ A (`active`, ในช่วงเวลา, `group_mode=both`, ต้นแบบ −30% scope = product X) ที่มี pool P1 `open`, pool P2 `failed`, pool P3 `open` แต่ `ends_at` ผ่านแล้ว
  (ตั้งผ่าน module), team T1 `open` และมีสมาชิก 1 คนใน P1; แคมเปญ B `draft`; แคมเปญ C `active` ที่ Medusa campaign `starts_at` อยู่ในอนาคต; แคมเปญ D `active` ที่ Medusa campaign `ends_at` ผ่านแล้ว
  When `GET /store/group-buy/campaigns/active` ด้วย publishable key อย่างเดียว (ไม่มี token ลูกค้า) Then 200, `campaigns` มีเฉพาะ A; ชุด key ของ campaign และของ group ใน `pool_groups`
  **เท่ากับ** allow-list ใน "API" รอบ 14 พอดี; `pool_groups` = [P1] พร้อม `join_token` และ `progress_people = 1`; `discount = { type: "percentage", value: 30, currency_code: null }`; `product_id = X` (รอบ 15);
  `JSON.stringify(response)` ไม่มี customer id ของสมาชิก, `GBT-`, `GB-<join_token>` ของกลุ่มใดๆ และ id ของ promotion ใดๆ; When ต้นแบบของแคมเปญ A2 (active) ไม่มี `target_rules` หรือมี 2 สินค้า (ตั้งผ่าน Promotion module ข้ามกฎข้อ 30) Then `campaigns` ไม่มี A2 (integration http)
- AC-46 (GB-11, กฎข้อ 28) Given team T1 ของแคมเปญ A ที่มี membership ของลูกค้า X 2 รายการ, Y 1 รายการ และ Z 1 รายการที่ `cancelled` และหลังสร้าง T1 admin แก้ต้นแบบเป็น scope = product W
  When `GET /store/group-buy/groups/<T1.join_token>` ไม่มี token ลูกค้า Then 200, `group.kind = "team"`, `progress_people`/`progress_orders`/`progress_units`/`ends_at`/`status` เท่ากับ DB,
  `campaign.product_id` = สินค้าในแคมเปญตอนสร้าง T1 (จาก promotion ของกลุ่ม ไม่ใช่ต้นแบบ — รอบ 15), ชุด key ของ `group`/`campaign` เท่ากับ allow-list พอดี และ `JSON.stringify(response)` ไม่มี id/อีเมลของ X, Y, Z,
  `order_id` ใดๆ, `created_by_customer_id`, `pay_deadline_at`; เรียกด้วย token ลูกค้าได้ body เดียวกัน; When กลุ่ม `succeeded` Then 200 `status = "succeeded"`;
  When token ไม่มีจริง Then 404 `type = "not_found"`; `POST /store/group-buy/groups/<token>/join` ไม่มี token ลูกค้ายังได้ 401 (integration http)
- AC-47 (GB-7a2, กฎข้อ 27, 29c–e) static test ของ spec 05 กฎ 31 ครอบไฟล์ GB-7a2: ฟังก์ชันที่เรียก server action join ต้องมี `syncAffiliateBefore(` ก่อนหน้าในฟังก์ชันเดียวกัน — fixture ที่ไม่มี
  → test ล้ม (positive control ใน PR) (unit); Given cookie `aff = T` When A join ผ่านหน้ากลุ่ม (cart ใหม่ตามกฎข้อ 29c) Then draft order ที่สร้าง (อ่านผ่าน admin API) มี
  `metadata.affiliate_token = T`; Given A ยังไม่ login When กด `group-join-button` Then ไปหน้า login และไม่มี `POST .../join` และไม่มี cart ใหม่ (e2e)
- AC-48 (GB-7c, กฎข้อ 29a, 29g) Given แคมเปญ group buy G1 (`group_mode=both`, มี pool P `open`) และ G2 (`group_mode=pool`) ที่ active และแคมเปญ flash F ที่ active When เปิดหน้าแรก `/th`
  (reload ได้ภายใน 90 วินาที) Then `home-campaigns` มี `group-campaign-card` 2 ใบ (G1, G2) และ `flash-campaign-card` ของ F, ข้อความมีอักษรไทย; (รอบ 15) การ์ด group buy แต่ละใบแสดงสินค้าเดียวของแคมเปญ: `group-campaign-thumbnail` (รูปจาก `GET /store/products`), ชื่อสินค้า,
  `group-campaign-price` (ราคาเริ่มต้นของ variant ใน region ก่อนส่วนลดแบบขีดฆ่า + หลังส่วนลดตาม `discount`) และ `group-campaign-progress` ของ pool ที่เปิดอยู่ (ถ้ามี); การ์ด G1 มี `group-pool-link` ที่ href ลงท้าย `/g/<P.join_token>`
  และมี `group-create-team-button`; การ์ด G2 ไม่มี `group-create-team-button`; When A (login) `dblclick` `group-create-team-button` ของ G1 Then มี `POST /store/group-buy/groups` **1** ครั้ง, URL เป็น
  `/th/g/<token ใหม่>`, `group-share-link` มี `/g/<token ใหม่>` และ A ยังไม่มี membership ใหม่ (ไม่ join อัตโนมัติ); When `POST /store/group-buy/groups` ตอบ 400 (mock หรือแคมเปญที่ต้นแบบถูกแก้) Then `group-create-team-error` มีข้อความไทยและไม่เปลี่ยนหน้า; When ยังไม่ login แล้วกด Then ไปหน้า login
  และไม่มี `POST`; Given ไม่มีแคมเปญ active ทั้งสองแบบ Then ไม่มี `home-campaigns` (e2e + screenshot)

- AC-49 (GB-6e, กฎข้อ 30a–c) integration http: `POST /admin/group-buy/campaigns` ที่ `target_rules` มีสินค้า 1 ตัว → 200 (ตามที่ route ตอบมาตั้งแต่ GB-2a เหมือน create route ฝั่ง admin ของ Medusa — รอบ 15c); 2 ตัว, `values: []` หรือไม่มี rule `items.product.id` → 400
  `type = "invalid_data"` ข้อความมี `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED` และจำนวน Medusa campaign/promotion ก่อน-หลังเท่ากัน; workflow `createGroupBuyCampaignWorkflow` เรียกตรงด้วย 2 สินค้า → error code เดียวกัน
  ไม่มี campaign/promotion ใหม่; Given แคมเปญ `draft` ที่ต้นแบบถูกแก้เป็น 2 สินค้าผ่าน Promotion module When `POST .../status {status:"active"}` Then 400 และยังเป็น `draft`; Given แคมเปญ `active`
  ที่ต้นแบบถูกแก้เป็น 2 สินค้า When admin `POST .../groups` หรือลูกค้า `POST /store/group-buy/groups` Then 400 code เดียวกัน และไม่มี promotion `GB-*` ใหม่; กลุ่มที่สร้างก่อนแก้ยัง join ได้ 201;
  (review #227) หลังแปลง `seed-load.ts` เป็น `items.product.id`: `integration-tests/http/load-seed.spec.ts` ผ่าน และ gate AC-2/AC-3 ของ load test OPS-4 (spec 07) ยังผ่าน (ระบุ run ใน PR);
  e2e admin เดิม AC-30/AC-31 (`group-buy-admin-detail.spec.ts`) ผ่านหลัง helper สร้างแคมเปญส่ง `target_rules` สินค้าเดียว
- AC-50 (GB-6e, กฎข้อ 30d) e2e admin หรือ component test (mock `fetch`): Given ฟอร์มสร้างแคมเปญ When เลือกสินค้า A ใน `gb-product-picker` แล้วเลือก B Then เหลือ B ตัวเดียว (single select) และ body ของ
  `POST` มี `target_rules = [{ attribute: "items.product.id", operator: "in", values: [<B>] }]`; When ยังไม่เลือกสินค้าแล้ว submit Then เห็น `gb-product-required-error` และไม่มี `POST`; ไม่มีช่องกรอก product ID อิสระ;
  เคส AC-32 (submit โดยไม่เลือกสินค้า) และ AC-33 สองเคส (เลือก 2 สินค้า) ใน `group-buy-admin-form.spec.ts` ถูกเขียนใหม่ตาม AC-50 (ไม่ลบโดยไม่แทน); unit `group-buy-form.unit.spec.ts` คาด `values` 1 ค่า
  และไม่มี comment "ว่าง = ทุกสินค้า" ใน `lib/group-buy-form.ts` (grep)
- AC-51 (GB-12, กฎข้อ 32) grep: ไม่มีไฟล์ `home/components/campaigns/campaign-countdown.tsx` และ `group-buy/components/group-page/countdown.tsx`; การ์ดและหน้ากลุ่ม import `@modules/common/components/countdown`;
  unit (Vitest + jsdom, fake timers): `endsAt` อีก 3 วินาที → ตัวเลขลดลงหลังเลื่อนเวลา 1 วินาที; เลย `endsAt` → แสดง `expiredLabel` และ interval ถูก clear (`vi.getTimerCount() === 0`); `endsAt = null` → ไม่ render;
  unit: `groupDiscountValue({ type: "fixed", value: 50, currency_code: "thb" })` = "฿50 ต่อชิ้น", percentage 10 → "10%";
  e2e (หน้ากลุ่ม): เพิ่ม V1 ×2 → `group-selection-title` ของแถวมี `product.title` และ `variant.title` จาก `GET /store/products` (เทียบกับค่าจาก API ไม่ hard-code), `group-selection-price` มี `data-value` เท่ากับ
  `calculated_price.calculated_amount` ของ V1 ใน region ไทย; e2e 375×812 หน้า `/th/account/orders` ของลูกค้าที่มี membership `joined` 1 รายการและไม่มี order ปกติ: กด `group-leave-button` → ขอบล่างของข้อความยืนยัน
  ≤ ขอบบนของ `group-leave-confirm` (สองแถว) และความสูงของ `group-leave-confirm` เท่ากับ `group-leave-cancel` ±2px (ไม่ตัดคำ), `document.documentElement.scrollWidth` ≤ 375; ที่ 1280px ข้อความกับปุ่มอยู่แถวเดียว
  (กึ่งกลางแนวตั้งต่างกัน < 5px); ไม่มี `no-orders-container` เมื่อมี `group-orders`; ลูกค้าที่ไม่มีทั้งสองแบบ → `no-orders-container` 1 อัน; ข้อความใหม่มีอักษรไทย (regex) (e2e + screenshot);
  (รอบ 17, กฎข้อ 32e1) unit (Vitest) ของฟังก์ชันเงื่อนไข empty state: order ปกติ 0 + group orders โหลดสำเร็จ 0 รายการ → แสดง; order ปกติ 0 + group orders โหลด**ล้ม** → **ไม่**แสดง;
  order ปกติ 0 + group orders ≥ 1 → ไม่แสดง; order ปกติ ≥ 1 → ไม่แสดง (ไม่ว่าผลของ group orders); หน้า orders ใช้ฟังก์ชันนี้ (grep ชื่อฟังก์ชันใน `account/@dashboard/orders/page.tsx`)
- AC-52 (GB-13, กฎข้อ 33; Q21 = (ก) owner 2026-11-04) integration http: `POST /admin/group-buy/campaigns` ด้วย key K สอง request พร้อมกัน (`Promise.all`) → ทั้งคู่ 200 และ `campaign.id` เท่ากัน; จำนวน GB campaign,
  Medusa campaign และ promotion `GBT-*` เพิ่มอย่างละ 1; Medusa campaign มี `campaign_identifier = "group-buy-K"`; POST K ซ้ำภายหลัง → 200 id เดิม ไม่มีของใหม่; key K2 → แคมเปญใหม่; ไม่ส่ง key สองครั้ง →
  2 แคมเปญ (พฤติกรรมเดิม); key `"a b"` หรือยาว 129 ตัว → 400 `invalid_data` ไม่มีของใหม่; workflow เรียกตรงพร้อมกันด้วย key เดียวกัน → แคมเปญเดียว; e2e admin (Playwright) ของฟอร์มที่ดัก network ด้วย `page.route`
  (request แรก `route.fetch()` ให้ถึง backend แล้ว `route.abort()` ให้ฟอร์มเห็น network error):
  body มี `idempotency_key` รูป UUID, submit ซ้ำหลัง request แรกล้มด้วย network error ส่ง key เดิม (และได้แคมเปญเดียว), ปิดแล้วเปิดฟอร์มใหม่ → key ใหม่; AC-49 และ AC-50 ยังผ่าน
  (แก้ถ้อยคำรอบ 18: เดิม "component test (mock `fetch`)" — backend ไม่มี jsdom/RTL และการเพิ่ม dependency ต้องผ่าน spec/ADR จึงใช้ e2e admin ตามที่ GB-13 #259 ทำ)
- AC-53 (GB-N4, กฎข้อ 34) grep: `e2e/group-buy-join.spec.ts` ไม่มี `"01-selection-address-shipping"` และ `"05-guest-login"`; `src/lib/util/home-campaigns.test.ts` ส่วน `firstPool` ไม่มี `.reverse()` และมี input
  อย่างน้อย 3 ลำดับที่ต่างกันจริง (เทียบ `JSON.stringify` ของลำดับ token) ที่ได้ผลเดียวกัน; `group-buy-campaigns.spec.ts` ใน `createViaApi` มี assertion status 200 (grep) และ suite ผ่าน; e2e ที่แก้ยังผ่าน
- AC-54 (GB-14, กฎข้อ 35) integration http (`integration-tests/http/group-buy-join.spec.ts`; test สร้าง shipping profile 2 ตัว (P_phys, P_dig) + option O_std (P_phys) และ O_dig (P_dig) ผ่าน admin API
  ในเขตบริการของ region ไทย และสินค้าของแคมเปญผูก P_phys): Given cart ของ A มี line `requires_shipping = true` และ shipping method จาก O_dig When `POST /store/group-buy/groups/:token/join`
  Then 400, `type = "not_allowed"`, `message` มี `GB_SHIPPING_PROFILE_NOT_COVERED`; จำนวน membership/draft order ก่อน-หลังเท่ากัน, `progress_*` ของกลุ่มไม่เปลี่ยน และ cart ไม่มี promotion `GB-*`;
  Given cart เดียวกันเปลี่ยนเป็น O_std When join Then 201; Given cart มีทั้ง O_std และ O_dig Then 201; Given cart ไม่มี shipping method Then 201 (กฎข้อ 35c); Given cart ที่ทุก line `requires_shipping = false`
  + O_dig Then 201; Given กลุ่มเต็ม (409 `GB_GROUP_FULL`) และ cart ใช้ O_dig Then 409 `GB_GROUP_FULL` (ลำดับ — 409 มาก่อน); unit jest ของ helper: ครอบ / ไม่ครอบ / line ไม่มี profile + มี method → ล้ม /
  ไม่มี method → ผ่าน / ทุก line ไม่ต้องจัดส่ง → ผ่าน; unit `error-handler.unit.spec.ts`: `BUSINESS_CONFLICT_CODES.has("GB_SHIPPING_PROFILE_NOT_COVERED") === false`;
  unit Vitest (`group-join-error.test.ts`): `groupJoinFailure({ status: 400, message: "GB_SHIPPING_PROFILE_NOT_COVERED: ..." })` → `{ error: "GB_SHIPPING_PROFILE_NOT_COVERED" }` (ไม่ใช่ `closed`),
  `groupJoinActionMessage` ของ code นี้ตรง regex อักษรไทยและต่างจากข้อความของทุก code อื่น; grep: `CHECKOUT_CONFLICTS` ใน `apps/storefront/src/lib/util/checkout-error.ts` ไม่มี `GB_`; AC-28 ยังผ่าน
- AC-55 (GB-N5, กฎข้อ 36) grep: `apps/backend/src/modules/group_buy/utils/shipping-profile.ts` ไม่มี `!profile ||` และ unit ของ helper (AC-54) ผ่านโดยไม่แก้ expectation;
  grep: ขั้นเปลี่ยน O_dig → O_std ใน `integration-tests/http/group-buy-join.spec.ts` เรียก `/store/carts/` และ test ของ AC-54 ไม่มี `container.resolve`/`/admin/` ในขั้นนั้น, ไฟล์ไม่มีวลี "ไม่มี route ลบ" และ PR อ้างไฟล์/บรรทัดของ core-flows 2.22.1 ที่ทำให้ O_dig หาย (การลบ method ที่ profile ชนใน `add-shipping-method-to-cart.ts` + การทิ้ง method ของ profile ที่ไม่มี item ใช้ใน `refresh-cart-shipping-methods.ts` — กฎข้อ 36b, แก้ถ้อยคำรอบ 18); มีไฟล์ `integration-tests/helpers/admin.ts`
  และ grep `actor_type: "user"` ใต้ `apps/backend/integration-tests/` พบเฉพาะใน `helpers/admin.ts` (develop `e45b046` มี 6 spec + spec ของ GB-14; JWT ของ affiliate ใน
  `evoucher-store.spec.ts` ไม่อยู่ในข้อนี้); suite integration http ทั้งหมดผ่านใน CI;
  `home-campaigns.test.ts`: ทุกบรรทัดรูป `const <x> = pool("<y>", ...)` มี `<x> === <y>` (grep/regex ใน test หรือ PR) และ test เดิมผ่าน
- AC-56 (GB-N6, กฎข้อ 37) grep: e2e admin ของ AC-52 ไม่มี `force: true` และ `waitForTimeout` และก่อนคลิก `gb-campaign-create` ที่ตามหลัง toast มีการรอ/ปิด toast (helper หรือ
  `expect(<locator ของ toast>).toHaveCount(0)`); e2e นั้นผ่าน `--repeat-each=5` ใน CI หรือในเครื่อง (แนบผลใน PR); integration http (`integration-tests/http/group-buy-campaigns.spec.ts`):
  request แรกด้วย key K ล้มหลัง lock (ตามทางในกฎข้อ 37b) → status ไม่ใช่ 2xx, จำนวน GB campaign/Medusa campaign/promotion `GBT-*` ก่อน-หลังเท่ากัน; request ที่สองด้วย K + body ถูกต้องตอบ 200 ภายใน < 10 วินาที
  (วัดเวลาใน test — น้อยกว่า TTL 30s ของกฎข้อ 33b) และ Medusa campaign มี `campaign_identifier = "group-buy-K"`; AC-52 ยังผ่าน
- AC-57 (GB-N7, กฎข้อ 38) grep: ใน `group-buy-campaigns.spec.ts` บรรทัดก่อนหน้า (ติดกัน) ของบรรทัดที่มี `percentage number between 0 and 100` เป็น comment ที่มีอักษรไทยและมีคำว่า `lock`
  และ `zod`; diff ของ PR ในไฟล์นี้มีเฉพาะบรรทัด comment (ไม่มีบรรทัด code เปลี่ยน); AC-56 ยังผ่านใน CI (`backend-tests`)
- AC-58 (GB-15, กฎข้อ 33d รอบ 20) unit jest (`src/admin/lib/__tests__/group-buy-form.unit.spec.ts`): Given `globalThis.crypto` ถูกแทนชั่วคราวด้วย object ที่มี**เฉพาะ** `getRandomValues`
  (ของจริงจาก `node:crypto` `webcrypto`; ไม่มี `randomUUID` — จำลองหน้า http) When เรียก `newIdempotencyKey()` 1,000 ครั้ง Then ไม่ throw, ทุกค่าตรง `/^[A-Za-z0-9_-]{8,128}$/`
  (regex ของกฎข้อ 33a) และ `/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/`, `new Set(keys).size === 1000`; คืนค่า `globalThis.crypto` เดิมหลัง test (`afterEach`);
  grep: `apps/backend/src/admin/components/group-buy/create-campaign.tsx` และ `apps/backend/src/admin/lib/group-buy-form.ts` ไม่มีคำว่า `randomUUID` (รวม comment) และ `openModal` เรียก `newIdempotencyKey()`;
  diff ของ PR ไม่แตะ `apps/backend/src/api/` และ `package.json`; e2e admin ของ AC-52 (body มี `idempotency_key` รูป UUID, key เดิมเมื่อ submit ซ้ำ, key ใหม่เมื่อเปิดฟอร์มใหม่) และ AC-56 ผ่านโดยไม่แก้ assertion
- AC-59 (GB-16, กฎข้อ 39) unit (mock service ของ job): `listAndCountGroupBuyMemberships`/`listGroupBuyMemberships` ถูกเรียกด้วย filter ที่ `group` มี `status: "succeeded"` และ `pay_deadline_at.$lte`; integration ที่มีอยู่ `group-buy-payment.spec.ts`, `group-buy-outcome.spec.ts` (AC-10) ผ่านโดยไม่แก้ assertion;
  แนบผล `EXPLAIN` ของ query ก่อน/หลังใน PR (เป็นหลักฐาน ไม่ใช่เกณฑ์ผ่าน — planner เลือก plan ตามปริมาณข้อมูล)
- AC-60 (GB-17, กฎข้อ 40) integration http (admin JWT จาก `integration-tests/helpers/admin.ts`) — เขียนให้**ล้มบน develop** ก่อน (ได้ 500):
  (a) `group-buy-campaigns.spec.ts`: Given body สร้างแคมเปญที่ถูกต้อง When `POST /admin/group-buy/campaigns` โดยแทน**ทีละ field** ของตารางกฎข้อ 40 ด้วย `2147483648` Then 400, `type` = `invalid_data`, message มีชื่อ field นั้น และ `query.graph` ของ `group_buy_campaign` ไม่มีแคมเปญเพิ่ม;
      `max_total_orders` และ `pay_within_hours` (field ที่ไม่มีกฎข้าม field) = `2147483647` Then 200 และค่าที่อ่านกลับจาก `GET /admin/group-buy/campaigns/:id` = `2147483647`; `POST /admin/group-buy/campaigns/:id` (แคมเปญ `draft`) ด้วย `max_total_orders: 2147483648` → 400 `invalid_data` และค่าเดิมไม่เปลี่ยน;
  (b) `flash-sale-admin-config.spec.ts`: `per_customer_limit`/`total_cap` = `2147483648` → 400 `invalid_data` (config เดิมไม่เปลี่ยน), `2147483647` → 200;
  (c) `affiliate-admin.spec.ts`: สร้าง program ด้วย `attribution_window_days` หรือ `hold_days` = `2147483648` และ = `36501` (ทีละ field) → 400 `invalid_data` ไม่มี program เพิ่ม; update ด้วยค่าเดียวกัน → 400 และค่าเดิมไม่เปลี่ยน;
      ทั้งสอง field = `36500` → 200 (กฎข้อ 40 (ข));
  (d) `evoucher-admin.spec.ts`: สร้าง/แก้ pool ด้วย `low_stock_threshold: 2147483648` → 400 `invalid_data` ไม่มี pool เพิ่ม/ค่าเดิมไม่เปลี่ยน, `2147483647` → 200;
  ทุกเคส response ไม่มีข้อความ `integer out of range`; unit (jest): `INT4_MAX === 2147483647`; integration เดิมของ 4 ไฟล์ผ่านโดยไม่แก้ assertion
- AC-61 (GB-18, กฎข้อ 41) ☑ #414 (a–e ผ่าน: red 5 เคสได้ 200 แทน 400 (fixed thb 500/1000, usd 20, allocation across, idempotency_key K) → green ไฟล์ `group-buy-campaigns.spec.ts` 47/47; unit helper 11/11; unit backend 1483 — `docs/evidence/group-buying/GB-18-tests.txt`) integration http `group-buy-campaigns.spec.ts` (admin JWT จาก `integration-tests/helpers/admin.ts`) — เขียนให้**ล้มบน develop** ก่อน (ได้ 200):
  Given สินค้า P (variant V1 ราคาฐาน THB 1000, V2 ราคาฐาน THB 500 และ USD 20) และ price list `type: "sale"` `status: "active"` ที่ตั้ง V1 = THB 100
  (a) When `POST /admin/group-buy/campaigns` scope P, fixed `currency_code: "thb"` `value: 500` Then 400, `type` = `invalid_data`, message มี `lowest variant price` และ `500`;
      `query.graph` ของ `group_buy_campaign`, `promotion` และ `campaign` จำนวนเท่าก่อน request; `value: 1000` → 400 เช่นกัน;
  (b) `value: 499.99` → 200 (price list THB 100 ไม่นับ — กฎข้อ 41a); fixed `currency_code: "usd"` `value: 20` → 400, `value: 19` → 200; `percentage` `value: 100` → 200 (กฎข้อ 41c);
  (c) request ที่ล้มด้วย `idempotency_key` K แล้วส่ง K ใหม่ด้วย `value: 499.99` → 200 และสร้างแคมเปญ 1 ตัว;
  (d) unit (jest) ของ helper ราคาต่ำสุด: ไม่มีราคา → null, กรองสกุลเงินไม่สนตัวพิมพ์, ข้าม `price_list_id` ที่ไม่ null, ค่าทศนิยม (`499.99` vs `500`) เทียบด้วย `MathBN`;
  (e) integration/unit เดิม (`group-buy-*.spec.ts`, `seed-load`, e2e ที่สร้างแคมเปญ fixed) ผ่านโดยไม่แก้ assertion — ถ้า fixture ใดตั้ง fixed ≥ ราคาของสินค้า ให้แก้**ข้อมูล** fixture (ไม่ใช่ assertion) และระบุใน PR

## Non-functional
- ตัวนับเป็นแบบ denormalized ปรับภายใต้ lock ของกลุ่ม; index: group `(status, ends_at)`, `join_token` (unique),
  `(status, pay_deadline_at)`; membership `(campaign_id, customer_id)` (ไม่ unique), `(group_id, status)`, `order_id` (unique)
- lock ผ่าน Locking module ของ Medusa (Redis) ตาม scope/ลำดับใน ADR-009; ไม่เพิ่ม infra ใหม่
- Deadline job ประมวลผล ≤ 50 กลุ่มต่อรอบ; ขั้นตอนต่อสมาชิกอยู่ภายใน workflow พร้อม retry

## Test plan
- Unit: การคำนวณ deadline (`computeGroupEndsAt`, AC-19), ตาราง transition สถานะแคมเปญ (AC-21a), การตรวจช่วงเวลาแคมเปญ
  (AC-21b, AC-23), การ map template → input ของ `createPromotionsWorkflow` (AC-20b), การประเมินเป้าหมาย, การตรวจสอบข้อจำกัด, delta ของตัวนับตอน join/leave (AC-7)
  (logic exclusivity ทดสอบใน PROMO-1)
- Integration (modules): model ยอมให้ 2 membership `(group_id, customer_id)` เดียวกัน และปฏิเสธ `order_id` ซ้ำ (GB-1);
  การเข้าร่วมพร้อมกัน (AC-8, AC-13 ส่วน concurrent, AC-18 ส่วน concurrent), idempotency (AC-9)
- Integration (modules/workflow): AC-19, AC-20a, AC-20b (รวมการใส่ code ลง cart จริงผ่าน `updateCartPromotionsWorkflow`), AC-20c (ส่วน cart),
  AC-20d
- Unit/integration (http): AC-20c (validator + ค่าเริ่มต้น)
- Integration (http): AC-1, AC-3..AC-7, AC-10..AC-15, AC-17, AC-18, AC-19 (ส่วน admin pool), AC-20a (DELETE), AC-21a,
  AC-21b, AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-36, AC-37
  โดย mock payment provider
- e2e: AC-2, AC-16 กับ Stripe test mode; AC-28
- Integration (http): AC-34 (GB-6c)
- e2e admin / component test (mock `fetch`): AC-29 (GB-6a), AC-30..AC-33 (GB-6b), AC-35 (GB-6c) — ใช้ helper login admin ร่วมของ OPS-11 (spec 07)
  ถ้าเป็น e2e admin ตัวที่สองของโปรเจกต์
- Integration (http): AC-38, AC-39, AC-40 (GB-8); e2e admin / component test: AC-41 (GB-6d)
- (รอบ 12) unit + integration (http): AC-43 (GB-9); integration (http): AC-44 (GB-10)
- (รอบ 13) unit jest: AC-44 ส่วนรอบ 13 (GB-10 — subscriber fail-open, กรณี `membership_joined`, ขอบหัวข้อ runbook)
- (รอบ 14) integration (http): AC-45, AC-46 (GB-11) + unit ของ helper ดึง `product_id`/`discount` (0, 1, 2 ค่า) จาก `application_method` (กฎข้อ 28e);
  e2e: AC-16a (GB-7a1); e2e: AC-28, AC-47 ส่วน e2e + unit static test AC-47 และ unit ของ map code → ข้อความไทย (AC-28) (GB-7a2); e2e: AC-48 (GB-7c); e2e: AC-2, AC-16b (GB-7b)
- (รอบ 15) integration (http): AC-49 + e2e admin/component: AC-50 (GB-6e); AC-28 ส่วนหลาย variant/`units` รวม (GB-7a2), unit map code (GB-7a2a)
- (รอบ 16) unit + e2e: AC-51 (GB-12); integration (http) + e2e admin (`page.route`): AC-52 (GB-13); grep + suite เดิม: AC-53 (GB-N4)
- (รอบ 16b) integration (http) + unit jest + unit Vitest + grep: AC-54 (GB-14)
- (รอบ 17) unit Vitest: AC-51 ส่วนกฎข้อ 32e1 (GB-12); grep + suite เดิม (integration http, unit jest, Vitest): AC-55 (GB-N5)
- (รอบ 18) e2e admin (repeat) + integration (http) + grep: AC-56 (GB-N6)
- (รอบ 19) grep + suite เดิม: AC-57 (GB-N7)
- (รอบ 20) unit jest + grep + e2e admin เดิม: AC-58 (GB-15); qa (ไม่ใช่ AC): เปิด admin ผ่าน http ที่ไม่ใช่ localhost (เช่น IP ของเครื่องใน LAN) แล้วกด `gb-campaign-create` → ฟอร์มเปิดและสร้างแคมเปญได้
- (รอบ 32) integration (http) 4 ไฟล์ + unit jest: AC-60 (GB-17) — ไม่มี UI จึงไม่ต้องมี qa/screenshot; แนบผล test ใน `docs/evidence/group-buying/GB-17-tests.txt`
- (รอบ 37) integration (http) + unit jest: AC-61 (GB-18) — ไม่มี UI ใหม่ (400 เป็น toast เดิมของฟอร์ม) จึงไม่ต้องมี qa; แนบผล red/green ใน `docs/evidence/group-buying/GB-18-tests.txt`

## Tasks
| ID | Task | Depends |
|----|------|---------|
| GB-1 | models/service/links/migrations ของ module + unit tests — membership มี `campaign_id`, ไม่มี unique `(group_id, customer_id)`, `order_id` unique + read-only link ไป order, index ตาม Non-functional (ADR-009) | CORE-2 |
| GB-2a | link template (ADR-011) + `createGroupBuyCampaignWorkflow` / `updateGroupBuyCampaignWorkflow` / `deleteGroupBuyCampaignWorkflow` / `setGroupBuyCampaignStatusWorkflow` + admin API: campaigns CRUD, `.../status` (AC-20a, AC-21a) | GB-1, ADR-011 accepted |
| GB-2b | `computeGroupEndsAt` + `createGroupWorkflow` (pool + team ระดับ workflow, ตรวจช่วงเวลาแคมเปญ) + admin `POST/GET /admin/group-buy/campaigns/:id/groups` (AC-19, AC-20b, AC-21b) — **ไม่รวม** `POST /store/group-buy/groups` | GB-2a |
| GB-2c | follow-up owner/review (เล็ก): ค่าเริ่มต้น `is_tax_inclusive: true` ของต้นแบบใน validator ของ `POST /admin/group-buy/campaigns` และ `createGroupBuyCampaignWorkflow` (กฎข้อ 12) + test rollback เมื่อขั้น link ของ `createGroupWorkflow` ล้ม (AC-20c, AC-20d) — ไม่แตะ store route | GB-2b |
| GB-3 | `joinGroupWorkflow` (draft order, lock scope ADR-009, ตรวจช่วงเวลา + ตรวจว่ามี adjustment ของ `GB-<token>`) + store endpoint `POST /store/group-buy/groups` (team, เรียก `createGroupWorkflow` จาก GB-2b), join, leave + 409 ผ่านกลไกของ PROMO-2 ตามกฎข้อ 11 (ไม่แปลงเอง) + concurrency tests (AC-4, AC-5, AC-6, AC-7, AC-8, AC-13, AC-14, AC-15, AC-17, AC-18, AC-23, AC-24); ใช้ hook exclusivity จาก PROMO-1 ไม่เขียนเอง; ตรวจเจ้าของ cart ด้วย helper ของ CORE-12; **เพิ่ม 2026-10-26 (owner, Q9)**: ห้าม complete cart ที่มี `GB-*` (รวมเข้า handler `completeCartWorkflow.hooks.validate` เดิม) + 409 `GB_CART_ALREADY_JOINED` (กฎข้อ 14a/b, AC-26, AC-27) | GB-2b, PROMO-1, PROMO-2 (AC-14 ส่วนที่สอง: ใส่ `SAVE10` ผ่าน route ของ Medusa ต้องได้ code ของเรา), CORE-12 (AC-24) |
| GB-3b | (แยกจาก GB-3 ตาม PR #68, owner 2026-10-26) `leaveGroupWorkflow` + `POST /store/group-buy/memberships/:id/leave` ตามกฎข้อ 13 (AC-7, AC-15 ส่วน leave, AC-17 ส่วน "หลัง leave", AC-25) — GB-3 (#68) ส่งมอบ join + สร้างทีม ส่วน AC อื่นในแถว GB-3 คงเดิม; **รวม nit review #68**: prettier `workflows/group-buy/join-group.ts` บรรทัด 45-46 และ guard ผลของ `query.graph` ที่อ่าน `groups[0]`/`campaigns[0]` (ไม่พบ → `MedusaError NOT_FOUND` แทนอ่าน property ของ `undefined`) | GB-3 |
| GB-4 | `succeedGroupWorkflow` / `failGroupWorkflow` + deadline job (รวมตั้งแคมเปญ `ended`) + admin succeed/fail + อีเมล (AC-1, AC-3, AC-9, AC-11, AC-12, AC-22) — **ข้อควรระวังจาก review #68**: ยอดของ payment collection ต้องมาจากยอดของ draft order ที่ Medusa คำนวณ (ระวัง `summary.current_order_total` ของ draft order ที่สร้างตอน join — ตรวจว่าตรงกับ `total` หลังส่วนลด `GB-*`) ไม่คำนวณยอดเอง; test AC-1 assert `payment_collection.amount` = ยอดหลังส่วนลดของ draft order | GB-3 |
| GB-3c | (เล็ก, รอบ 7, บั๊ก GB-3) `freezeDraftOrderAdjustmentsStep` คำนวณ summary ของ draft order ใหม่หลังใส่ adjustment ด้วยกลไกของ Medusa (กฎข้อ 18, AC-36) — GB-4 (#89) สร้าง payment collection จาก `order.total` (ไม่ใช่ summary) จึงไม่ได้รับผลจากบั๊กนี้ แต่หน้า admin/refund/claim ยังได้รับผล | GB-3 (∥ GB-3b, GB-4) |
| GB-5 | ☑ #185 (รวม ops alert `GROUP_BUY_PAID_WITHOUT_ORDER` + runbook เงินค้าง ตาม review #185; follow-up → GB-9, GB-10, Q13–Q14) — Subscriber payment captured → แปลง draft order; หมดเวลาชำระเงิน (AC-2 API, AC-10) + **รอบ 8**: ปัดยอด payment collection 2 ตำแหน่งใน `succeedGroupWorkflow` (แก้ `group-outcome.ts` ของ GB-4) และ test สถานะ `completed` หลัง capture (กฎข้อ 20, AC-37) — **ต้องมี GB-3c merge ก่อน** หรือรวม GB-3c ไว้ใน PR นี้ (ทั้ง task + AC-36) — (รอบ 10) test ของ GB-5 สร้าง session ผ่าน store route ของ Medusa บน collection ของ draft order ด้วย mock provider จึงพึ่ง**เฉพาะ PAY-3a** (พิสูจน์ ownership + guard บน collection ของ order) ไม่ต้องรอหน้า storefront PAY-3b | GB-4 ☑, PAY-3a, GB-3c ☑ (#100) |
| GB-N1 | ☑ #106 — (เล็ก, รอบ 8, รวม nit ที่สะสม — test เดิมต้องผ่าน; test ใหม่ที่ต้องมี: integration inject ให้ขั้น confirm order change ของ GB-3c ล้ม → order change เป็น `declined` และ draft order ไม่มี adjustment ค้าง; assertion credit line ใน e2e refund ของ PAY-4 ตาม spec 06 AC-6) **GB-3b (#95)**: `leaveGroupWorkflow` ตรวจเจ้าของ membership (select `customer_id` ขั้น 0) **ก่อน**ขอ lock, ใส่ `canceled_by: customer_id` ตอนยกเลิก order, ตัด `as any` ใน `cancelGroupMembershipStep`; **GB-4 (#89)**: log กรณี `at_deadline` ไม่ตรงเป็น `warn` แทน `error`; **GB-6b2 (#96)**: `gb-ends-at-warning` ใช้สีเตือน (ไม่ใช่สี error) และ test ของ product picker ครอบ selection ข้ามหน้า; **GB-3c (#100 merged แล้ว)**: comment ว่า `provider_id` ของ adjustment หายหลัง `applyOrderChanges`, เรียก `declineOrderChange` (ของ Medusa) เมื่อขั้น confirm ล้ม; **CORE-12b**: comment `allowUnauthenticated` ซ้ำใน `src/api/store/ownership/middlewares.ts` (spec 01); **CORE-18**: comment "onboarding status" ล้าสมัยใน storefront `src/middleware.ts` ราวบรรทัด 88; **PAY-6a (#82)**: ย้าย constant `PAYMENT_ALREADY_COMPLETED` ไปไฟล์ errors และ comment ใน test guard × webhook ว่า 409/5xx ของฝั่งที่แพ้ถือว่าผ่าน (spec 06 หมายเหตุรอบ 6) — ถ้าเกิน ~400 LOC แยก backend/storefront | GB-3c (#100), PAY-6b (#97/#98 — แตะไฟล์ guard/errors ใกล้กัน) |
| GB-6a | ☑ #75 — route page "Group buying": ตารางแคมเปญ + ฟอร์มสร้างแคมเปญ (AC-29) | GB-2b |
| GB-6b | หน้ารายละเอียดแคมเปญ: เปลี่ยนสถานะ, ลบ `draft`, ตารางกลุ่ม, สร้าง pool group; ปรับฟอร์มสร้าง: product picker แทนกรอก ID, ตรวจ `max_quantity ≥ max_units_per_person`, เตือน `ends_at` อดีต, กันกดซ้ำ, คำเตือน `GBT-*` (กฎข้อ 15–17; AC-30..33) — frontend ล้วน ใช้ API ของ GB-2a/GB-2b; แยกแล้ว: **GB-6b1 = ☑ #87** (หน้ารายละเอียด `/group-buying/:id`, AC-30, AC-31 + รวม OPS-11 `e2e/support/admin.ts` AC-16 และ regex evidence) และ **GB-6b2 = ☑ #96** (ฟอร์ม, AC-32, AC-33) | GB-6a |
| GB-6c | membership + succeed/fail manual: route `GET /admin/group-buy/groups/:id/memberships` + integration test (AC-34) + ตาราง membership และปุ่ม succeed/fail ในหน้ารายละเอียด (AC-35); แยกแล้ว: **GB-6c1 = ☑ #114** (route, AC-34) → **GB-6c2 = ☑ #121** (UI, AC-35; nit/qa ของ #121 → GB-6d) — **GB-6c2 รวม nit review #114**: test `order.payment_status` กรณีกลุ่มมี payment collection แล้ว, test 404 assert `type = "not_found"`, และตาราง membership รองรับ `customer = null` (ลูกค้าถูกลบ → แสดง `customer_id` แทนอีเมล ไม่พัง) | GB-6b (GB-6b1 ถ้าแยก), GB-3, GB-4 (route succeed/fail) |
| GB-N2 | (เล็ก, test-only, รอบ 9 — CI flaky ใน #111 รอบแรก) `integration-tests/http/group-buy-join.spec.ts` กรณี concurrency ล้มด้วย hook timeout 240s: หาสาเหตุจาก log จริงก่อน (lock รอ TTL, DB pool, หรือ setup หนัก) แล้วแก้ที่ test (ลดจำนวน request พร้อมกันให้พอพิสูจน์ AC-8/AC-13, แยก setup ไป `beforeAll`, ตั้ง timeout ของ hook ให้สอดคล้อง) — ห้ามแก้ด้วยการเพิ่ม timeout อย่างเดียว; AC-8/AC-13/AC-18 ต้องยังพิสูจน์ได้ และ suite ผ่าน 5 รอบติดใน CI (ระบุ run id ใน PR) — ◐ #126; **nit review #126 (รอบ 10)**: helper `trackSubscribers` ต้องคัดลอก `subscriberId` ของ subscriber เดิม (แก้ใน #126 ก่อน merge); การพึ่ง `eventEmitter_` ภายในของ local event bus บันทึกใน checklist bump ของ spec 07 ข้อ 6 | GB-3 ☑ |
| GB-8 | (เล็ก, backend, รอบ 10 — builder PAY-3 หยุดเพราะ Store API อ่าน draft order ไม่ได้) store route อ่านอย่างเดียว `GET /store/customers/me/group-buy/memberships` + `GET /store/customers/me/group-buy/orders/:order_id` ตาม "API" รอบ 10 (กฎข้อ 21; ADR-016) + index `(customer_id, joined_at)` บน `group_buy_membership` + migration + integration test (AC-38..40) — ใช้ร่วมโดย PAY-3b (หน้าชำระเงิน + poll) และ GB-7 (รายการใน account) | ADR-016 ☑ accepted (owner 2026-10-27), GB-4 ☑, GB-3b ☑ — **เริ่มได้** |
| GB-6d | (เล็ก, admin UI, รอบ 10 — qa/review #121) invalidate ตารางกลุ่มเมื่อ succeed/fail ล้ม, highlight + ปุ่มปิดของแถวที่เลือก, selection ข้ามหน้า, ตัด `Membership.order.total` ที่ไม่ใช้ (กฎข้อ 23) (AC-41) | GB-6c2 ☑ (#121) |
| GB-N3 | (เล็ก, รอบ 11 — qa #143, nit review #145) highlight `td` แรก (admin) + ส่ง collection ที่กรอง `null` แล้วเข้า `getLastPaymentStatus` ใน route รายตัว GB-8 (กฎข้อ 24) (AC-42) — ไฟล์: ตารางกลุ่มใน `src/admin/routes/group-buying/[id]/`, `orders/[order_id]/route.ts` ของ GB-8 | GB-6d ☑ (#143), GB-8 ☑ (#145) — เริ่มได้; ไม่บล็อก PAY-3b |
| GB-9 | (backend เล็ก, รอบ 12 — re-review #185) alert เงินค้างอ่านสถานะใหม่ก่อนส่ง, idempotency key ต่อ membership+เหตุ, runbook ขั้นตรวจ draft + URL `/app/orders/<id>`, test คืนค่า `OPS_ALERT_EMAIL` (กฎข้อ 25) (AC-43) — ไฟล์: `src/subscribers/group-buy-payment-captured.ts`, `src/workflows/group-buy/membership-payment.ts`, `docs/ops/production.md`, `integration-tests/http/group-buy-payment.spec.ts` — ☑ #196 | GB-5 ☑ (#185) — **เริ่มได้** |
| GB-10 | (backend เล็ก, รอบ 12 — review #185) membership เป็น `paid` เมื่อ ops แปลง draft order เองหลังเงินเข้า (กฎข้อ 26) (AC-44) — ไฟล์: subscriber ใหม่ใน `src/subscribers/`, workflow/step ใน `src/workflows/group-buy/`; **(รอบ 13) รวม follow-up review #196 (GB-9)**: subscriber `group-buy-payment-captured.ts` fail-open เมื่ออ่านสถานะใหม่ล้ม (`loadMembership` ราวบรรทัด 37 เข้าไปใน `try`), ย้าย `loadMembership` ออกจาก `src/workflows/group-buy/membership-payment.ts` เป็น helper เดียวถ้า subscriber ใหม่ใช้ร่วม, test กรณี `membership_joined` ใน `src/modules/group_buy/utils/membership-payment.ts`, ขอบตัวแปร `gb` ใน `src/__tests__/ops-runbook.unit.spec.ts` (กฎข้อ 25e–f) — ไฟล์เพิ่ม: `src/subscribers/group-buy-payment-captured.ts`, `src/modules/group_buy/utils/membership-payment.ts` (+ test), `src/__tests__/ops-runbook.unit.spec.ts` — ถ้ารวมแล้วเกิน ~400 LOC ให้ builder แยกเป็น **GB-10** (subscriber/workflow ของกฎข้อ 26 + AC-44 ส่วนเดิม) และ **GB-10b** (follow-up #196 ของกฎข้อ 25e–f + AC-44 ส่วนรอบ 13; ทำก่อนหรือหลังก็ได้ — ถ้า GB-10 ใช้ `loadMembership` ร่วม ให้ตัวที่ทำก่อนย้าย helper) — ☑ #208 (PR เดียว ไม่แยก GB-10b) | GB-5 ☑ (#185), **GB-9 (#196) merge** (รอบ 13 — แก้โค้ดที่ #196 เพิ่ม; เดิม "ชน `membership-payment.ts` ตัวที่ merge ทีหลัง rebase") |
| GB-6e | (admin + backend, รอบ 15 — owner: 1 แคมเปญ = 1 สินค้า) validator ของ `POST /admin/group-buy/campaigns` + ตรวจซ้ำใน `createGroupBuyCampaignWorkflow`, `setGroupBuyCampaignStatusWorkflow` (`draft → active`) และ `createGroupWorkflow` (กฎข้อ 30a–c; AC-49) + `gb-product-picker` เลือกได้ 1 สินค้า + `gb-product-required-error` (กฎข้อ 30d; AC-50) — ไฟล์: `src/api/admin/group-buy/validators.ts`, `src/workflows/group-buy/{campaign,create-group}.ts` (หรือไฟล์ที่ workflow อยู่จริง), helper pure ตรวจ `target_rules` ใน `src/modules/group_buy/utils/` (+ unit — ใช้ร่วมกับ helper `product_id` ของ GB-11 ถ้าตัวหนึ่ง merge ก่อน), `src/admin/components/group-buy/{product-picker,create-campaign}.tsx`, test http ของ campaigns/groups; **โค้ด/test เดิมที่พังเมื่อบังคับกฎข้อ 30 (review #227) — แก้ใน PR นี้**: `src/scripts/seed-load.ts` (~123–139 `items.variant_id` → `items.product.id`; `integration-tests/http/load-seed.spec.ts` + gate load test OPS-4), `storefront/e2e/group-buy-admin-detail.spec.ts` (helper ~25–40 ส่ง `target_rules` สินค้าเดียว; AC-30/31), `storefront/e2e/group-buy-admin-form.spec.ts` (เคส AC-32 ไม่เลือกสินค้า + AC-33 สองเคส → AC-50), `src/admin/lib/__tests__/group-buy-form.unit.spec.ts` (`values` 1 ค่า) + comment "ว่าง = ทุกสินค้า" ใน `src/admin/lib/group-buy-form.ts`; ~320 LOC | GB-6b ☑ — **เริ่มได้** (∥ GB-11; ชน `product-picker.tsx` กับ ADM-7 (spec 08) และ helper `utils/` กับ GB-11 — ตัวที่ merge ทีหลัง rebase) |
| GB-11 | (backend, รอบ 14 — builder GB-7 พบว่าไม่มี route) route สาธารณะอ่านอย่างเดียว `GET /store/group-buy/campaigns/active` + `GET /store/group-buy/groups/:token` ตาม "API" รอบ 14 และกฎข้อ 28 + integration test (AC-45, AC-46; รอบ 15: `product_id` ค่าเดียวแทน `product_ids` ตามกฎข้อ 28e/30) — ไฟล์: `src/api/store/group-buy/campaigns/active/route.ts`, `src/api/store/group-buy/groups/[token]/route.ts` (GET; ข้าง `join/` เดิม), helper pure ของกฎข้อ 28e ใน `src/modules/group_buy/utils/` (+ unit), `src/api/store/group-buy/middlewares.ts` (ไม่ใส่ `customerAuth` ให้ `GET`), `integration-tests/http/group-buy-public.spec.ts`; ~300 LOC | GB-8 ☑, GB-3b ☑ — **เริ่มได้** (∥ GB-7b, GB-10) |
| GB-7a1 | (รอบ 14 — GB-7a เดิมเกิน ~400 LOC หลังเพิ่มที่อยู่/วิธีส่งตาม Q19 จึงแยก) หน้ากลุ่ม `/<cc>/g/<token>` อ่านอย่างเดียว: ความคืบหน้า/นับถอยหลัง/จำนวนสมาชิกจาก GB-11 แบบ `no-store`, ส่วนลด, สินค้าเดียวของ `product_id` (รอบ 15) (`listProducts` เดิม), `group-share-link`, ข้อความไทยตรงในโค้ด + path ใหม่ใน ESLint rule (spec 01 CORE-4 กฎข้อ 4, ADR-014) (กฎข้อ 29b; AC-16a) — ~200 LOC | **GB-11**; ∥ GB-7b (ไฟล์ร่วม `lib/data/group-buy.ts`/ESLint rule — ตัวที่ merge ทีหลัง rebase) |
| GB-7a2a | (storefront เล็ก, รอบ 15 — แยกจาก GB-7a2 ล่วงหน้าเพราะหลาย variant ทำให้เกิน ~400 LOC) helper map code ของ join → ข้อความไทย (กฎข้อ 29f + รอบ 15: `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED` "แคมเปญนี้ยังไม่พร้อมเปิดกลุ่ม" — ใช้ร่วมกับปุ่มสร้างทีมของ GB-7c) + unit Vitest (AC-28 ส่วน unit) — ไฟล์: `src/lib/util/group-join-error.ts` (+ test); ~80 LOC | none — **เริ่มได้** (∥ ทุกตัว) |
| GB-7a2 | (รอบ 14, Q16/Q17/Q19; รอบ 15 หลาย variant) บนหน้ากลุ่ม: รายการ `group-selection` หลาย variant + จำนวนด้วย `OptionSelect` ของ PDP (กฎข้อ 31) + ที่อยู่ที่บันทึกไว้ + วิธีส่ง → cart ใหม่หลาย line ผ่าน `createCartWithItems` (export จาก `lib/util/server-cart.ts`) + `sdk.store.cart.update` (ที่อยู่) + `listCartShippingMethods(cart_id)` + `setShippingMethod` เดิม, ไม่แตะ cart ปัจจุบัน (กฎข้อ 14c, 29c; 14d ไม่ต้องกัน), sync cookie `aff` ลง cart ใหม่ก่อน join (กฎข้อ 27) + เพิ่มจุดนี้ใน static test ของ spec 05 กฎ 31, ใช้ error map ของ GB-7a2a, `group-units-limit`, กันกดซ้ำ (กฎข้อ 29c–e, 31; AC-28 ส่วน e2e, AC-47) — ไม่มี backend เพิ่ม (`createGroupDraftOrderStep` คัดลอกทุก line/ที่อยู่/วิธีส่ง และ `cartUnits` รวมทุก line อยู่แล้ว); ~380 LOC (หลังย้าย error map ไป GB-7a2a; รายการหลาย variant ~+80 รวมย้าย `optionsAsKeymap`/หา variant เป็น helper ~30 — กฎข้อ 31a) — ถ้ายังเกินให้แยกส่วนที่อยู่/วิธีส่งเป็น PR ก่อน join | **GB-7a1**, **GB-7a2a**, GB-6e (สินค้าเดียว), GB-3 ☑, AF-16 ☑ (#197) |
| GB-7c | (รอบ 14 — owner Q15 ให้แสดงทุกแคมเปญบนหน้าแรก, Q18 = ก; แยกเพื่อให้แต่ละ PR ≤ ~400 LOC) ส่วน `home-campaigns` บนหน้าแรก `/<cc>`: การ์ด flash ผ่าน**ฟังก์ชันใหม่** ใน `lib/data/flash-sales.ts` ที่เรียก `GET /store/flash-sales/active` โดยไม่ส่ง `variant_ids` (reviewer #224 ยืนยันว่าได้แคมเปญครบ; `getActiveFlashSales` เดิมคืน `null` เมื่อ array ว่างจึงใช้ไม่ได้ — ไม่แก้ฟังก์ชันเดิม, ไม่สร้าง route ใหม่) + การ์ด group buy (GB-11; รอบ 15: สินค้าเดียวต่อการ์ด — รูป/ชื่อ/ราคาก่อน-หลังส่วนลด/ความคืบหน้า pool จาก `listProducts` เดิมด้วย `product_id` ของทุกแคมเปญใน request เดียว) + ปุ่มสร้างทีม → `/<cc>/g/<token>` (ล้ม → ข้อความไทยจาก helper ของ GB-7a2a ใน `group-create-team-error` บนการ์ด เช่น 400 `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED`/`not_allowed`, 403 mode) ที่มี `group-share-link` (กฎข้อ 29a, 29g; AC-48) — ใช้ cache ของหน้าแรกเดิม (ADR-017; ค่า `sold_out`/`remaining_units`/`progress_*` ค้างได้ ~90 วินาที ยอมรับตามกฎข้อ 29a); **rebase กับ #216 (FS-18)** ที่แก้ `lib/data/flash-sales.ts` เดียวกัน — ตัวที่ merge ทีหลัง rebase; ~280 LOC (ส่วน + การ์ด 2 แบบ ~150 รวมสินค้าบนการ์ด, ฟังก์ชัน flash ~20, ปุ่มสร้างทีม ~40, e2e ~70) | **GB-7a1** (หน้า `/g/<token>` + `group-share-link` ที่ปุ่มสร้างทีมพาไป), **GB-7a2a** (error map), GB-11, FS-4 ☑ |
| GB-7b | (รอบ 14 แยกจาก GB-7 — ☑ #223) หน้า account: รายการ draft order ของกลุ่มจาก route GB-8 พร้อมสถานะ (`group-pay-deadline`), ปุ่มออกจากกลุ่ม (GB-3b), ลิงก์ไป `/account/orders/:id/pay` ของ PAY-3b (ไม่สร้างหน้าชำระเงินซ้ำ); ข้อความไทย + path ใหม่ใน ESLint rule (AC-2 e2e, AC-16b) | GB-5 ☑ (#185), GB-8 ☑, GB-3b ☑, PAY-3b1 ☑ (#189), PAY-3b2 ☑ (#203) (spec 06) |
| ~~GB-7~~ | (รอบ 14) แยกเป็น GB-7a1 + GB-7a2 + GB-7b + GB-7c — ข้อความเดิม: หน้า storefront แคมเปญ/กลุ่ม/account/ชำระเงิน + ล้าง cart หลัง join (กฎข้อ 14c; 14d ไม่ต้องกัน) + e2e (AC-2, AC-16, AC-28); ข้อความไทยตรงในโค้ด + path ใหม่ใน ESLint rule (spec 01 CORE-4 กฎข้อ 4, ADR-014); (รอบ 10) รายการ draft order ของกลุ่มในหน้า account อ่านจาก route ของ GB-8 และลิงก์ไปหน้าชำระเงินของ PAY-3b (ไม่สร้างหน้าชำระเงินซ้ำ); (รอบ 12) sync cookie `aff` ลง cart ก่อนเรียก join (กฎข้อ 27) + เพิ่มจุดนี้ใน static test ของ spec 05 กฎ 31 | GB-5 ☑ (#185), GB-8 ☑, PAY-3b1 ☑ (#189) + **PAY-3b2 (◐ #203)** (spec 06), GB-3b ☑, AF-16 ☑ (#197) (spec 05 — token บน draft order) |
| GB-12 | (storefront ~250 LOC, รอบ 16 — review/qa 2026-11-04) countdown กลาง, ชื่อสินค้า + ราคาต่อชิ้นใน `group-selection`, fixed "ต่อชิ้น", กล่องยืนยันออกจากกลุ่มที่ 375px + empty state เดียวในหน้า orders (กฎข้อ 32; AC-51) — ไฟล์: `modules/common/components/countdown/index.tsx` ใหม่ (+ unit; ลบ `home/components/campaigns/campaign-countdown.tsx`, `group-buy/components/group-page/countdown.tsx`), `group-buy/components/group-page/{index,group-join}.tsx`, `home/components/campaigns/group-campaign-card.tsx`, `lib/util/group-page.ts` (+ test), `group-buy/components/account-group-orders/leave-button.tsx`, `app/[countryCode]/(main)/account/@dashboard/orders/page.tsx` (+ prop ของ `order-overview` ถ้าจำเป็น), e2e; **(รอบ 17, owner 2026-11-04) เพิ่มใน PR #244**: ไม่แสดง `no-orders-container` เมื่อโหลด group orders ล้ม (กฎข้อ 32e1) + unit ของเงื่อนไข (AC-51 ส่วนรอบ 17) — ไฟล์เพิ่ม: `lib/util/group-buy-orders.ts` (+ `group-buy-orders.test.ts`) — ☑ #244 | GB-7a1 ☑, GB-7a2 ☑ (#238), GB-7b ☑, GB-7c ☑ (#239) — **เริ่มได้**; ชน `group-join.tsx` กับ CORE-30 (spec 01) ตัวที่ merge ทีหลัง rebase |
| GB-13 | (backend + admin เล็ก ~200 LOC, รอบ 16 — qa GB-6e #231 O-2) `idempotency_key` ของการสร้างแคมเปญ: validator + lock/lookup ใน `createGroupBuyCampaignWorkflow` + ฟอร์ม admin ส่ง key (กฎข้อ 33; AC-52) — ไฟล์: `src/api/admin/group-buy/validators.ts`, `src/workflows/group-buy/campaign.ts`, `src/admin/components/group-buy/create-campaign.tsx` (+ `src/admin/lib/group-buy-form.ts`), `integration-tests/http/group-buy-campaigns.spec.ts`, e2e admin ของฟอร์ม (`page.route` — แก้ถ้อยคำรอบ 18 จาก "component test") — ☑ #259 (train #261) | **GB-N4** (ชน `group-buy-campaigns.spec.ts`), GB-6e ☑ (#231) — Q21 = (ก) owner 2026-11-04; ชน `create-campaign.tsx` กับ ADM-7 (spec 08) ตัวที่ merge ทีหลัง rebase |
| GB-N4 | (test-only เล็ก ~30 LOC, รอบ 16) ตัด `evidence(...)` ที่ถูกแทนด้วยรูป qa, กรณี `firstPool` ที่ซ้ำ, `createViaApi` assert 200 (กฎข้อ 34; AC-53) — ไฟล์: `storefront/e2e/group-buy-join.spec.ts`, `storefront/src/lib/util/home-campaigns.test.ts`, `backend/integration-tests/http/group-buy-campaigns.spec.ts` — ☑ #246 | none — **เริ่มได้** (∥ ทุกตัว; **ต้อง merge ก่อน GB-13**) |
| GB-14 | (backend + storefront เล็ก ~150 LOC, รอบ 16b — owner spec 01 Q-C4 = ข) ตรวจ shipping profile ตอน join + map code ใหม่เป็นข้อความไทย (กฎข้อ 35; AC-54) — ไฟล์: `src/workflows/group-buy/join-group.ts` (`validateJoinStep` — field ของ cart + query `shipping_option`), `src/modules/group_buy/utils/shipping-profile.ts` ใหม่ (+ unit), `src/modules/group_buy/errors.ts`, `src/api/__tests__/error-handler.unit.spec.ts`, `integration-tests/http/group-buy-join.spec.ts`, `storefront/src/lib/util/group-join-error.ts` (+ `group-join-error.test.ts`) | none — **เริ่มได้** (∥ CORE-32 ของ spec 01 — ไม่มีไฟล์ชน: CORE-32 แตะ `lib/data/group-join.ts`/`lib/util/shipping-options.ts`; ∥ GB-12, GB-13, GB-N4 — ไม่มีไฟล์ชน (GB-N4 แตะ `e2e/group-buy-join.spec.ts` ฝั่ง storefront ไม่ใช่ไฟล์ http ชื่อเดียวกันของ backend)); ควรมีก่อน release v0.5.0 — ☑ #247 |
| GB-N5 | (test/cleanup เล็ก ~150 LOC, รอบ 17 — nit review #247/#246) ตัด `!profile \|\|`, ขั้น O_dig → O_std ใช้ Store API, helper `integration-tests/helpers/admin.ts` แทนโค้ดสร้าง admin + JWT ที่ซ้ำ, ชื่อตัวแปร pool ใน `home-campaigns.test.ts` (กฎข้อ 36; AC-55) — ไฟล์: `src/modules/group_buy/utils/shipping-profile.ts`, `integration-tests/helpers/admin.ts` ใหม่, `integration-tests/http/{group-buy-join,evoucher-admin,evoucher-admin-ui,evoucher-partner-url,evoucher-void-expiry,affiliate-admin,flash-sale-admin-config}.spec.ts` (ตามที่มีโค้ดชุดนั้นจริงตอนเริ่ม), `storefront/src/lib/util/home-campaigns.test.ts`; ถ้าเกิน ~400 LOC แยกส่วน helper admin เป็น PR ที่สอง — ☑ #257 | **GB-14 (#247) merge**, **GB-N4 (#246) merge** (แก้ `home-campaigns.test.ts` ส่วน `firstPool` เดียวกัน); ชน spec http กับ GB-13 (`group-buy-campaigns.spec.ts` — ไม่อยู่ในรายการถ้าไม่มี `actor_type: "user"`) และ AF-15 (`affiliate-admin.spec.ts`) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| GB-N6 | (test-only เล็ก ~60 LOC, รอบ 18 — qa #259 O-3, nit 2 review #259) e2e admin ของ AC-52 รอ/ปิด toast ก่อนคลิก `gb-campaign-create` + integration test เส้นทาง error หลังขอ lock แล้ว key เดิมใช้ต่อได้ทันที (กฎข้อ 37; AC-56) — ไฟล์: e2e admin ที่ #259 เพิ่ม, `storefront/e2e/support/admin.ts` (ถ้าเป็น helper), `backend/integration-tests/http/group-buy-campaigns.spec.ts` — ☑ #269 (train #270; ข้อ (a) ปิดโดย #259 commit `016f204`) | **GB-13 (#259) merge** (แก้ test ที่ #259 เพิ่ม); ∥ ทุกตัวของ spec 01; ชน e2e admin ของฟอร์มสร้างแคมเปญกับ ADM-7 (spec 08) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| GB-N7 | (test-only comment ~2 LOC, รอบ 19 — nit review #269) comment เหนือ assertion ข้อความ "percentage number between 0 and 100" ว่ายืนยันการล้มหลัง lock ไม่ใช่ที่ zod (กฎข้อ 38; AC-57) — ไฟล์: `backend/integration-tests/http/group-buy-campaigns.spec.ts` — ☑ #274 | none — **เริ่มได้** (GB-N6 ☑ #269); ∥ ทุกตัว; ไม่บล็อก release — ถ้ามี PR อื่นแตะไฟล์นี้ก่อน รวมเข้า PR นั้นได้แล้วปิด GB-N7 |
| GB-15 | (admin เล็ก ~40 LOC รวม test, รอบ 20 — owner เลือกทาง (ก) 2026-11-04) key ของฟอร์มสร้างแคมเปญสร้างด้วย `crypto.getRandomValues` ผ่าน helper `newIdempotencyKey()` (รูป UUID v4) แทน `crypto.randomUUID()` ที่ใช้ไม่ได้บน http (กฎข้อ 33d; AC-58) — ไฟล์: `src/admin/lib/group-buy-form.ts` (+ `src/admin/lib/__tests__/group-buy-form.unit.spec.ts`), `src/admin/components/group-buy/create-campaign.tsx` (`openModal` + comment ~49); ไม่แตะ backend/`package.json` — ☑ #285 (train #290) | none — **เริ่มได้** (GB-13 ☑ #259); ∥ ทุกตัว; ชน `create-campaign.tsx` กับ ADM-7 (spec 08, ☐) ตัวที่ merge ทีหลัง rebase; **ควรมีก่อน release v0.5.0** (admin ที่เปิดผ่าน http สร้างแคมเปญไม่ได้เลย) |
| GB-16 | (backend เล็ก ~20 LOC, รอบ 26 — follow-up รอบ 25) filter ของ job `group-buy-deadline` รวมสถานะกลุ่ม `succeeded` ให้ใช้ index `(status, pay_deadline_at)` (กฎข้อ 39; AC-59) — ไฟล์: `src/jobs/group-buy-deadline.ts` (+ unit) — ☑ #357 | none — **เริ่มได้**; ∥ ทุกตัว; ไม่บล็อก release |
| GB-17 | (backend เล็ก ~150 LOC รวม test, รอบ 32 — qa #374 D-1) จำกัดจำนวนเต็มที่ลง column `integer` ≤ 2147483647 ใน validator ของ admin route group buy/flash sale/affiliate/e-voucher → 400 `invalid_data` แทน 500 + `hold_days`/`attribution_window_days` ≤ 36500 (กฎข้อ 40; AC-60) — ไฟล์ (`apps/backend/`): `src/lib/int4.ts` ใหม่ (+ unit), `src/api/admin/{group-buy,flash-sales,affiliate,evoucher}/validators.ts`, `integration-tests/http/{group-buy-campaigns,flash-sale-admin-config,affiliate-admin,evoucher-admin}.spec.ts` — ☑ #387 (owner สั่งทำ 2026-11-17) | PR เอกสารรอบ 32 merge; ไม่บล็อก release; ∥ CORE-61, CORE-62, CORE-63 (spec 01 — storefront ล้วน ไม่ชนไฟล์), ∥ ADM-27 (spec 08 — แตะ `src/admin/` ไม่ใช่ `src/api/`), ∥ OPS-26; รวมเพดาน `hold_days`/`attribution_window_days` ≤ 36500 (spec 05 Q21 = ก owner 2026-11-17, กฎข้อ 40 (ข), +~10 LOC) |
| GB-18 | (backend เล็ก ~60 LOC + ~150 LOC test, รอบ 37 — qa #408 O-1; owner ก 2026-11-18) ปฏิเสธส่วนลด fixed ที่ ≥ ราคาฐานต่ำสุดของ variant ในสกุลเงินของส่วนลด ตอนสร้างแคมเปญ → 400 `invalid_data` (กฎข้อ 41; AC-61) — ไฟล์ (`apps/backend/`): `src/workflows/group-buy/campaign.ts` (step ใหม่ก่อน `acquireLockStep`), `src/modules/group_buy/utils/<ชื่อ helper>.ts` ใหม่ (+ `src/modules/group_buy/__tests__/*.unit.spec.ts`), `integration-tests/http/group-buy-campaigns.spec.ts`, fixture ที่ต้องแก้ข้อมูลตาม AC-61e (ถ้ามี), `docs/evidence/group-buying/GB-18-tests.txt`; red→green: AC-61a–c ได้ 200 บน develop → 400; ไม่มี qa — ☑ #414 (owner สั่งทำ 2026-11-18) | PR เอกสารรอบ 37 merge; ไม่บล็อก release; ∥ ทุก task ของรอบ 37 (CORE-66/67 storefront, ADM-34–36 `src/admin/` — ไม่มีไฟล์ร่วม) |
GB-1 → GB-2a → GB-2b → (GB-2c ∥ GB-6a → GB-6b ∥ (GB-3 → GB-4 → GB-5 → GB-7)); GB-6c หลัง GB-6b และ GB-4; GB-3 ต้องรอ PROMO-2 (spec 03) และ CORE-12 (spec 01) merge ด้วย
GB-6b/GB-6c เป็น e2e admin ตัวที่สองขึ้นไป (ต่อจาก FS-10) → ใช้ helper ร่วมของ OPS-11 (spec 07); ถ้า OPS-11 ยังไม่ merge ตัวที่เริ่มก่อนรวม OPS-11 เข้า PR ของตัวเอง
GB-3b ∥ GB-4 หลัง GB-3 (GB-3b แตะ workflow/route leave แยกไฟล์; ถ้าแตะ `utils/join.ts`/`errors.ts` ร่วมกัน ตัวที่ merge ทีหลัง rebase);
GB-7 ต้องรอ GB-3b ด้วย (ปุ่มออกจากกลุ่มในหน้า account)
GB-3c ∥ GB-3b ∥ GB-4 หลัง GB-3 (แตะ step freeze ใน workflow join — ไฟล์ร่วมกับ GB-3b ตัวที่ merge ทีหลัง rebase); GB-5 ต้องรอ GB-3c (หรือรวมไว้)
GB-N1 หลัง GB-3c (#100) และ PAY-6b (#97/#98) merge; ∥ GB-5 (GB-5 แตะ `group-outcome.ts` ส่วนสร้าง collection, GB-N1 แตะ log `at_deadline` ไฟล์เดียวกันได้ — ตัวที่ merge
ทีหลัง rebase) ไม่บล็อก release
GB-2c ไม่บล็อก GB-3 (แตะ `campaign.ts`/`validators.ts`/test ของ `create-group` ไม่ใช่ไฟล์ join) แต่ควร merge ก่อน release v0.5.0
(รอบ 10) ลำดับใหม่ของ critical path ชำระเงิน: PAY-3a (เริ่มได้ทันที) ∥ GB-8 (เริ่มได้ — ADR-016 accepted) → GB-5 (← PAY-3a) ∥ PAY-3b (← GB-8) → GB-7 (← GB-5, GB-8, PAY-3b);
GB-6d ∥ ทุกตัว (admin UI ล้วน); GB-8 กับ PAY-3a คนละไฟล์ (route ใหม่ใต้ `src/api/store/customers/me/group-buy/` vs test ของ payment collection) ขนานได้
(รอบ 11) สถานะ: GB-6d ☑ #143, GB-8 ☑ #145 → PAY-3b เริ่มได้เมื่อ PAY-3a ☑ ด้วย (ดู spec 06); GB-N3 เริ่มได้ทันที (ไม่บล็อกงานอื่น); PAY-3a, GB-5, GB-7 ☐
(รอบ 12) สถานะ: PAY-3a ☑ #157, GB-N3 ☑ #161, GB-5 ☑ #185; PAY-3b1 ◐ #189 → PAY-3b2 ☐ → GB-7 (← ทั้งสอง + AF-16); GB-9 ∥ GB-10 เริ่มได้ (backend; ไม่บล็อก GB-7 แต่ควร merge ก่อน release v0.5.0);
review #185: test "convert ล้มเพราะสต็อกหมด" มีแล้วใน #185 (ไม่ต้องมี task); owner ตอบแล้ว 2026-10-28: Q13 (ก), Q14 (ก), spec 05 Q19 (ข) → กฎข้อ 27 + AF-16
(รอบ 13, 2026-11-03) สถานะ: GB-9 ◐ #196, AF-16 ☑ #197 (spec 05), PAY-3b1 ☑ #189, PAY-3b2 ◐ #203 (spec 06); GB-10 ← #196 (รวม follow-up ของ #196); GB-7 ← PAY-3b2 (AF-16 ☑)
(รอบ 14, 2026-11-03) GB-7 แยก: GB-7b ◐ #223 (PAY-3b2 ☑ #203; ไม่ใช้ route สาธารณะ) ∥ GB-11 ☐ เริ่มได้ (backend ล้วน คนละไฟล์กับ GB-10) → GB-7a1 ☐ → (GB-7a2 ☐ ∥ GB-7c ☐);
GB-7a1/GB-7a2/GB-7c ∥ GB-7b; owner ตอบ Q15–Q19 แล้ว (2026-11-03); release v0.5.0 ต้องมี GB-7a1, GB-7a2, GB-7b และ GB-7c
(รอบ 15, 2026-11-03 — 1 แคมเปญ = 1 สินค้า) (GB-6e ☐ ∥ GB-11 ☐ ∥ GB-7a2a ☐) → GB-7a1 ☐ (← GB-11) → (GB-7a2 ☐ (← GB-7a1, GB-7a2a, GB-6e) ∥ GB-7c ☐ (← GB-7a1, GB-7a2a)); ทั้งหมด ∥ GB-7b;
Q20 ตัดสินแล้ว (owner 2026-11-03, กฎข้อ 31d); release v0.5.0 ต้องมี GB-6e และ GB-7a2a ด้วย
(รอบ 16, 2026-11-04) GB-12 ☐ ∥ GB-N4 ☐ เริ่มได้ → GB-13 ☐ (← Q21 = ก และ GB-N4); GB-12 ควรมีก่อน release v0.5.0 (ราคา/ส่วนลดที่ลูกค้าเห็น); งาน spec 01 ที่กระทบ group buy:
CORE-30 (กลับหน้ากลุ่ม/หน้าแรกหลัง login) และ CORE-32 (ซ่อน Digital delivery ของสินค้าที่ต้องจัดส่งบนหน้ากลุ่ม) ควรมีก่อน release v0.5.0
(รอบ 16b, 2026-11-04) merge แล้ว: GB-6e ☑ #231, GB-11 ☑ #230, GB-7a1 ☑ #236, GB-7a2 ☑ #238, GB-7b ☑ #223, GB-7c ☑ #239; GB-12 ◐ (รอบ 17); GB-N4 ☐ → GB-13 ☐ (Q21 = ก แล้ว — เหลือ ← GB-N4);
GB-14 ☐ เริ่มได้ (∥ ทุกตัว, Q-C4 = ข) — GB-12 และ GB-14 ควรมีก่อน release v0.5.0
(รอบ 17, 2026-11-04) GB-12 ◐ #244 (+ กฎข้อ 32e1), GB-N4 ◐ #246, GB-14 ◐ #247; Q22 = (ก) ตัดสินแล้ว; GB-N5 ☐ (← #247, #246) → ไม่บล็อก release; GB-13 ☐ (← GB-N4 #246)
(รอบ 18, 2026-11-04) merge แล้วผ่าน merge train: GB-12 ☑ #244, GB-N4 ☑ #246, GB-14 ☑ #247 (train #250); GB-N5 ☑ #257 (train #260); GB-13 ◐ #259 (อยู่ใน train #261) → GB-N6 ☐ (← #259; ไม่บล็อก release)
(รอบ 19, 2026-11-04) merge แล้ว: GB-13 ☑ #259 (train #261), GB-N6 ☑ #269 (train #270; ข้อ (a) ปิดโดย #259 commit `016f204`); GB-N7 ☐ เริ่มได้ (comment อย่างเดียว ไม่บล็อก release)
(รอบ 20, 2026-11-04) merge แล้ว: GB-N7 ☑ #274 (merge ตรง); ใหม่: GB-15 ☐ เริ่มได้ (∥ ทุกตัว — owner ทาง (ก): `crypto.getRandomValues` แทน `crypto.randomUUID()`);
e2e `group-buy-admin-detail.spec.ts`/`group-buy-admin-dates.spec.ts` ที่ดึง `/admin/products?limit=1` แก้ใน CORE-46 ของ spec 01 (กฎข้อ 104d — e2e hygiene กลุ่มเดียวกัน)
(รอบ 21, 2026-11-04) merge แล้ว: GB-15 ☑ #285 (train #290); qa #285 O-1 (`medusa start` ตั้ง session cookie ของ admin เป็น `Secure` → login ผ่าน http ที่ไม่ใช่ localhost ไม่ติด)
เป็นข้อกำหนดของ prod ไม่ใช่ bug ของ GB-15 → บันทึกใน spec 07 Deliverables ข้อ 11 (ไม่มี task); assertion `toHaveLength(1)` ข้าง `handle=` ของสองไฟล์ข้างบนเข้มขึ้นใน CORE-49 ของ spec 01
(รอบ 30, 2026-11-13) GB-16 ☑ #357 (ปิดรอบ 29); ไม่เปิด task: index ของ `group_buy_membership` ที่ขึ้นต้นด้วย `status` หรือ partial `WHERE status = 'awaiting_payment'` (review #357) — มี index `(group_id, status)` อยู่แล้วและ job `group-buy-deadline`
กรองด้วยกลุ่ม `succeeded` ผ่าน index `(status, pay_deadline_at)` ของกลุ่ม (กฎข้อ 39) → รอวัดบน production ก่อน (แนวเดียวกับ GIN index ของ spec 05 Non-functional); เปิด task เมื่อ `EXPLAIN` บน prod แสดง seq scan ของ membership ที่มีผลจริง
(รอบ 32, 2026-11-17) GB-17 ☐ (owner สั่งทำ 2026-11-17 — เริ่มเมื่อ PR เอกสารรอบ 32 merge) ∥ ทุกตัว; ตรวจโค้ดบน develop `a9fec926`: validator ทั้ง 4 module ใช้ `.int()` ไม่มีเพดาน, column ทั้งหมดในตารางกฎข้อ 40 เป็น `integer` ใน migration
(ปิดรอบ 32, 2026-11-17) GB-17 ☑ #387
(รอบ 37, 2026-11-18) GB-18 ☐ (owner สั่งทำ 2026-11-18 — เริ่มเมื่อ PR เอกสารรอบ 37 merge) ∥ ทุกตัว; ตรวจบน develop `99a52afb`: `campaign.ts` ไม่มีการเทียบส่วนลดกับราคา, `validators.ts` ใช้ `AdminCreateApplicationMethod` ของ Medusa ตรง
(ปิดรอบ 37, 2026-11-19) GB-18 ☑ #414; Q23 = ก (owner 2026-11-19 — คงข้อจำกัดกฎข้อ 41f ไม่เปิด GB-19)

## Follow-up รอบ 40 (2026-11-21 — การทดสอบ manual 2026-11 เฟส 2/6 บน v0.2.0; owner สั่งแก้ทั้งหมดใน release เดียวก่อน go-live)
ที่มา: GB-BUG-1 (จ่ายได้หลังสิทธิ์ถูกยกเลิก — เงิน), order ที่จ่ายแล้วแต่ยังเป็น draft แสดงปุ่มชำระ/"หมดเวลาชำระเงิน", และคำตัดสิน owner ข้อ (ก)–(ง) ของ group buy
ADR: **ADR-024** (accepted 2026-11-21 — guard + ยกเลิก PI + คืนเงินอัตโนมัติ; ฉบับแก้ตาม review #425; ภาคผนวก 2026-11-21 ตรวจสถานะที่ provider ก่อนยกเลิก → GB-20b), **ADR-026** (accepted 2026-11-21 — ล็อกส่วนลดของกลุ่ม)

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 40 — แก้ตาม review #425)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| ยกเลิก PaymentIntent ที่ค้างของ collection | `deletePaymentSessionsWorkflow` (core-flows 2.22.1 — ลบ session ผ่าน provider → Stripe `deletePayment` cancel PI; **กลืน error เมื่อ PI `succeeded`** `payment-stripe/dist/core/stripe-base.js:203-208` แล้ว hard-delete session) | ใช้ตามเดิม best-effort (กฎข้อ 43) |
| ปิด payment collection | `cancelOrderWorkflow` ตั้ง payment collection ทุกชุดของ order เป็น `canceled` อยู่แล้ว (`order/workflows/cancel-order.js:145-152`) แต่**ไม่ลบ session** | ใช้ตามเดิม — **ไม่**เรียก `cancelPaymentCollectionWorkflow` ซ้ำ (throw "already canceled") |
| คืนเงิน payment ของ draft order ที่ยกเลิก | `refundPaymentsWorkflow` (ไม่สร้าง credit line — ที่ `refund-orphan-payment.ts` ใช้); **ไม่ใช้** `refundPaymentWorkflow` เพราะ refund ที่ provider ก่อนแล้ว credit line `throwIfOrderIsCancelled` (`create-order-refund-credit-lines.js:14-15`) | ใช้ตามเดิม (กฎข้อ 44) — ไม่เรียก Stripe ตรง |
| ตรวจสถานะ PI ก่อนยกเลิก (GB-20b) | ไม่มี method อ่านสถานะอย่างเดียวที่เป็นสาธารณะ (`getStatus` อยู่ใน `PaymentProviderService` ภายใน — `payment-provider.js:59-62`); `paymentModule.authorizePaymentSession` (`payment-module.js:224-280`) อ่านผ่าน provider และสร้าง payment เมื่อจ่ายแล้ว; `capturePaymentWorkflow` emit `payment.captured` (`capture-payment.js:53-56`) idempotent เมื่อ `captured_at` มีแล้ว | ขยาย: step ของเราเรียก `authorizePaymentSession` (แบบ guard ADR-015 A — ไม่ใช้ `authorizePaymentSessionStep` เพราะกลืน error ของ provider และ compensation ยกเลิก payment) แล้ว `capturePaymentWorkflow` เมื่อจ่ายแล้ว (กฎข้อ 50, ADR-024 ภาคผนวก) |
| กันแก้ promotion | ไม่มี lock ต่อ promotion ใน Medusa; admin route `/admin/promotions/:id*` และ `/admin/campaigns/:id`, `/admin/campaigns/:id/promotions` | ขยาย: middleware ของเรา (ADR-026, กฎข้อ 48) |
| zod validator ของ admin route | `validateAndTransformBody` + `.refine` | ใช้ตามเดิม (กฎข้อ 46) |

### Business rules (รอบ 40)
42. (GB-20 — GB-BUG-1, ADR-024 a) middleware บน `POST /store/payment-collections/:id/payment-sessions` (หลัง ownership, ก่อน `guardPaidStripeSession`): collection ที่ผูก order ซึ่งมี
    `metadata.group_buy_membership_id` → membership ต้อง `awaiting_payment` และ `now < group.pay_deadline_at` และ collection ไม่ `canceled` มิฉะนั้น 400 code `GB_PAYMENT_CLOSED`
    (ไม่เรียก provider, ไม่สร้าง session); collection ที่ไม่ผูก order ของ group buy → `next()` ทันที (อ่าน `query.graph` ≤ 1 ครั้งต่อ request)
43. (GB-20 — ADR-024 b) job หมดเวลาชำระ (และทุกเส้นทางที่ตั้ง membership ที่มี payment collection เป็น `cancelled`) หลัง `cancelOrderWorkflow` (ซึ่งตั้ง collection `canceled` ให้แล้ว):
    `deletePaymentSessionsWorkflow` กับ session ของ collection ที่ยังไม่มี payment — **ไม่เรียก** `cancelPaymentCollectionWorkflow`; best-effort: error → `logger.warn` ขึ้นต้น `GROUP_BUY_SESSION_CANCEL_FAILED`
    (membership/order ยังยกเลิกตามเดิม); ไม่มี collection/session → noop;
    ~~race ที่ยอมรับ~~ (owner 2026-11-21 ไม่ยอมรับ → ปิดด้วยกฎข้อ 50 / GB-20b — ADR-024 ภาคผนวก 2026-11-21): ที่เหลือคือ PI สำเร็จในช่วงมิลลิวินาทีระหว่างตรวจกับลบ session → ตกตาข่าย ADR-015 D (`PAYMENT_WEBHOOK_SESSION_NOT_FOUND`)
44. (GB-21 — ADR-024 c; แทนส่วน "ไม่ refund อัตโนมัติ" ของ Q13 เฉพาะกรณีนี้) subscriber `payment.captured` ที่ตัดสิน `orphan` และอ่านสถานะใหม่แล้ว membership ยัง `cancelled`:
    ใต้ lock `group_buy:refund:<payment_id>` ยอดคงเหลือ (captured − refunded ด้วย `MathBN` จาก `raw_*`) ≤ 0 → noop + log info; ไม่เช่นนั้น **`refundPaymentsWorkflow`** ยอดคงเหลือ
    `note: "Refunded: group buy membership cancelled"` (ไม่ใช้ `refundPaymentWorkflow` — ดูตารางข้างบน); **ผล `refund_result` ตัดสินจากการอ่าน `payment.refunds` ใหม่หลัง workflow จบหรือ throw**
    (คงเหลือ 0 → `refunded` แม้ workflow throw — log warn พร้อม error; คงเหลือ > 0 → `refund_failed`) ไม่ใช่จาก exception; จากนั้นส่ง alert `GROUP_BUY_PAID_WITHOUT_ORDER` ที่มี `refund_result` — ไม่ throw ออกจาก subscriber;
    `convert_failed` คงตามกฎข้อ 25 (manual); runbook "group buy: เงินเข้าแต่ไม่มี order" เพิ่มขั้น "ถ้า alert บอก `refunded` ตรวจ refund ใน `GET /admin/payments/:id` แล้วปิด incident"
45. (GB-22 — storefront) (a) `orderPayView`: membership `cancelled` → **`closed` เสมอ** แม้ collection `completed`/payment captured และถ้ามี payment (predicate "มีการชำระแล้ว") แสดง `order-pay-refund-notice`
    ข้อความไทย "สิทธิ์นี้ถูกยกเลิกแล้ว หากมีการตัดเงิน ระบบคืนเงินเต็มจำนวนให้อัตโนมัติ (ตามรอบของธนาคาร)"; ได้ 400 `GB_PAYMENT_CLOSED` ตอนสร้าง session → อ่าน GB-8 ใหม่แล้ว render `order-pay-closed`;
    (b) GB-8 รายการ (`GET /store/customers/me/group-buy/memberships`) เพิ่ม `order.payment_status` (allow-list ADR-016); `groupBuyMembershipView`: `awaiting_payment` ที่ `payment_status ∈ {captured, authorized, partially_captured}`
    → kind ใหม่ `processing` ข้อความ "ได้รับเงินแล้ว กำลังยืนยันคำสั่งซื้อ" (`group-order-processing`) ไม่มีปุ่มชำระ และไม่เปลี่ยนเป็น "หมดเวลาชำระเงิน"; `cancelled` ที่มี payment → ข้อความคืนเงินแบบ (a)
46. (GB-23 — owner (ก)) `POST /admin/group-buy/campaigns` และ `POST /admin/group-buy/campaigns/:id` (เมื่อ `draft`): ถ้ามีทั้ง `application_method.max_quantity` และ `max_units_per_person` ต้อง
    `max_units_per_person ≤ max_quantity` ไม่เช่นนั้น 400 `invalid_data` ข้อความมี `max_units_per_person` (zod `.refine` ใน validator; update อ่านค่าที่ไม่ได้ส่งจาก DB ใน workflow แล้วตรวจกฎเดียวกันด้วย pure helper)
47. (GB-23/GB-24 — owner (ค)) ลิงก์ที่ลูกค้าเห็นมี country code: `pay_url` ในอีเมล = `${STOREFRONT_URL}/th/account/orders/<id>/pay` (constant `STOREFRONT_COUNTRY_CODE = "th"` ที่เดียวใน backend — ร้านไทยอย่างเดียว ADR-014)
    และตรวจ URL อื่นในอีเมลที่สร้างจาก `STOREFRONT_URL` ให้เติมเหมือนกัน; `groupSharePath` ของ storefront = `/<cc>/g/<token>` (cc จากหน้าปัจจุบัน)
48. (GB-25 — owner (ง), ADR-026) middleware บน `/admin/promotions/:id` และ `/admin/promotions/:id/*` (POST/DELETE): promotion ที่ผูก `group_buy_group` → 400 `not_allowed` ข้อความอังกฤษตาม ADR-026;
    promotion อื่น (รวมต้นแบบ `GBT-*` — Q5) → `next()`; เส้นทางภายใน (`createGroupWorkflow`, ลบแคมเปญ `draft`) ไม่ผ่าน route จึงไม่กระทบ;
    (review #425 nit) **campaign ของ Medusa**: `POST /admin/campaigns/:id/promotions` ที่ถอด/เพิ่ม promotion `GB-*` → 400 แบบเดียวกัน;
    `POST /admin/campaigns/:id` (วัน/budget) ของ campaign ที่ผูก `group_buy_campaign` → 400 เมื่อแคมเปญ group buy ไม่ใช่ `draft` (เปลี่ยน `ends_at` ทำให้กลุ่มเดิมผิดกฎข้อ 2/10 — แก้ที่ admin ของ group buy แทน)
49. (GB-24 — owner (ข)) หน้ากลุ่ม `/<cc>/g/<token>`: `campaign.starts_at > now` → ไม่แสดงฟอร์ม join/ตัวเลือกสินค้า/ปุ่มสร้างทีม แสดง `group-starts-at` "เริ่ม <วันเวลาไทย>" (backend ปฏิเสธอยู่แล้วตามกฎข้อ 10)
50. (GB-20b — ADR-024 ภาคผนวก 2026-11-21, owner ไม่ยอมรับ race ของกฎข้อ 43) job หมดเวลาชำระ **ก่อน** `expireGroupBuyMembershipPaymentWorkflow` ของ membership ที่เลือกได้:
    workflow ใหม่ `checkGroupBuyMembershipPaymentWorkflow` ตรวจ**ทุก** session ของ collection ของ order (รวมที่มี payment แล้ว — module คืน payment เดิมไม่เรียก provider) ด้วย `paymentModule.authorizePaymentSession` (เรียกใน step ของเรา ไม่มี compensation ที่ยกเลิก payment);
    เมื่อได้ `NOT_ALLOWED` อ่าน `paymentModule.retrievePaymentSession(id, { select: ["status", "data"] })` (Medusa บันทึก PI ไว้ใน `data` ก่อน throw — ADR-024 ภาคผนวก) แล้วตัดสินรวม (pure helper ใน `modules/group_buy/utils/membership-payment.ts`):
    (a) **`paid`** — session ใดคืน payment → `capturePaymentWorkflow.runAsStep({ payment_id })` ใน `when("capture-group-buy-paid-session", …)` (ชื่อคงที่) → `payment.captured` → GB-5 ตั้ง `paid` + แปลง order; job **ไม่**เรียก expire รอบนี้;
        capture/แปลงล้ม → membership ยัง `awaiting_payment` → รอบถัดไปหยิบซ้ำ (idempotent) เฉพาะเมื่อ `now − pay_deadline_at < 15 นาที` เกินแล้วหยุด (พึ่ง webhook / alert `convert_failed` ตามกฎข้อ 25) = ผล **`skip`** (ไม่ capture ไม่ expire);
        (re-review #440 nit 1) เพดานนี้ใช้กับ session ที่**มี payment อยู่แล้วก่อนรอบนี้**เท่านั้น — การจ่ายที่ job เจอ**ครั้งแรก** (authorize ได้ `captured`/`authorized`) แม้เลย 15 นาทีแล้ว (เช่น worker ดับนาน) ยังเป็น `paid` แล้ว capture ไม่ใช่ `give_up`;
    (b) **`unpaid`** — ทุก session ได้ `NOT_ALLOWED` ที่ `data.status !== "processing"` หรือไม่มี session (ไม่เรียก provider) → expire ตามเดิม (กฎข้อ 43);
    (c) **`retry`** — error อื่น, ได้ `null` (`pending_authorization`) หรือ **`NOT_ALLOWED` ที่ `data.status === "processing"`** (repo ไม่ตั้ง `asyncPaymentMethodTypes` → Stripe map `processing` เป็น `pending` — **ห้ามตั้ง** เพราะเปลี่ยน webhook ของ cart ทั้งหมด) และ `now − pay_deadline_at < 15 นาที` (constant `GROUP_BUY_PAYMENT_CHECK_GIVE_UP_MINUTES = 15`) → ไม่ expire ไม่ลบ session + `logger.warn` บรรทัดเดียวขึ้นต้น `GROUP_BUY_PAYMENT_CHECK_FAILED`;
    (d) **`give_up`** — แบบ (c) แต่ `≥ 15 นาที` → expire ตามเดิม + `logger.error` ขึ้นต้น `GROUP_BUY_PAYMENT_CHECK_GAVE_UP` + อีเมล `OPS_ALERT_EMAIL` (idempotency key `<template>-<membership_id>`; ไม่ตั้ง env → warn แล้วข้าม; ส่งล้ม → log error ไม่ทำให้ job ล้ม);
    error ของ membership หนึ่งไม่หยุด membership อื่นในรอบ; guard `GB_PAYMENT_CLOSED` (กฎข้อ 42) และ deadline ที่ประกาศ**ไม่เปลี่ยน** (ไม่เผื่อเวลา — owner 2026-11-21); ไม่เรียก Stripe SDK ตรง

### Acceptance criteria (รอบ 40)
- AC-62 (GB-20, กฎข้อ 42–43) ☑ (a–g ผ่าน: red บน develop 5 เคส — (a)/(b) ได้ 200 แทน 400, (e)/(f) provider `deletePayment` ไม่ถูกเรียก, (g) session ยังอยู่จึงไม่มี log `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` → green `group-buy-payment-closed.spec.ts` 7/7; unit guard + `isGroupBuyPaymentOpen` + ลำดับ middleware) integration http (mock Stripe provider ที่นับ `deletePayment`/`initiatePayment`) — **ล้มบน develop** ก่อน:
  (a) membership `awaiting_payment` เลย `pay_deadline_at` (job ยังไม่รัน) When เจ้าของ `POST .../payment-sessions` Then 400 code `GB_PAYMENT_CLOSED` และ provider ไม่ถูกเรียก;
  (b) membership `cancelled` → 400 แบบ (a); (c) membership `awaiting_payment` ก่อน deadline → 200 (regression AC-18 ของ spec 06); (d) collection ของ cart ปกติ → พฤติกรรมเดิม;
  (e) รัน job หมดเวลาชำระกับ membership ที่มี session `pending` Then provider `deletePayment` ถูกเรียก 1 ครั้งและ session ของ collection ถูกลบ (**ล้มบน develop** — session ยังอยู่) — membership `cancelled`, collection `canceled` (ผลเดิมของ `cancelOrderWorkflow`), **ไม่มี** log warn `GROUP_BUY_SESSION_CANCEL_FAILED`;
  (f) provider `deletePayment` throw → membership/order ยังถูกยกเลิก และมี log warn `GROUP_BUY_SESSION_CANCEL_FAILED` 1 บรรทัด;
  (g) (regression race ที่ยอมรับ) หลัง (e) ส่ง webhook `payment_intent.succeeded` ของ session ที่ถูกลบ (mock payload ผ่าน `payment.webhook_received`) Then มี log error `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` และ notification ถึง `OPS_ALERT_EMAIL` 1 ฉบับ (AC-15 ของ spec 06) และไม่มี payment/refund ถูกสร้าง
- AC-63 (GB-21, กฎข้อ 44) ☑ (a–e ผ่าน: red 4 เคส (a, b, c, c2 — ไม่มี refund/ไม่มี `refund_result`; d ผ่านเป็น regression) → green `group-buy-payment.spec.ts` 14/14; c2 จำลองด้วย `addOrderTransactions` ของ refund ที่ throw หลังบันทึก refund; (a) ยกเลิกด้วย `cancelOrderWorkflow` ตรงแทน job เพื่อให้ session เดิมคงอยู่หลัง GB-20 — `docs/evidence/group-buying/GB-21-tests.txt`) integration (mock **provider** + mock notification; **ไม่ mock workflow ของ Medusa**) — **ล้มบน develop** ก่อน:
  (a) draft order ของกลุ่มที่ถูกยกเลิกจริงด้วยเส้นทางของ job (`cancelOrderWorkflow`) แล้วรัน `processPaymentWorkflow` action `captured` ของ session เดิม Then payment มี refund 1 รายการเท่ายอดที่ capture, note ตามกฎ, alert 1 ฉบับที่มี `refunded`;
  (b) ส่ง event `payment.captured` ซ้ำ 2 ครั้งพร้อมกัน → refund รวม = ยอดที่ capture (ไม่เกิน), provider `refundPayment` 1 ครั้ง; (c) provider refund throw (ไม่มี refund ถูกบันทึก) → subscriber ไม่ throw, alert มี `refund_failed`;
  (c2) workflow throw **หลัง** provider คืนเงินและบันทึก refund แล้ว (จำลองด้วย step/hook ที่ throw หลังบันทึก หรือพิสูจน์จาก source ว่าเป็นไปไม่ได้กับ `refundPaymentsWorkflow` แล้วบันทึกใน PR) → alert มี `refunded` **ไม่ใช่** `refund_failed`;
  (d) `convert_failed` → ไม่มี refund (พฤติกรรมเดิม AC-43/44); (e) unit runbook: หัวข้อ "group buy: เงินเข้าแต่ไม่มี order" มีคำว่า `refunded`, `refund_failed` และ `GET /admin/payments`
- AC-64 (GB-22, กฎข้อ 45) ☑ (a–e ผ่าน: red บน develop — unit 26 เคส (cancelled + collection completed ได้ `paid`, ไม่มี kind `processing`/ข้อความคืนเงิน, ไม่มีทางของ `GB_PAYMENT_CLOSED`) และ integration 2 เคส (รายการไม่มี `order.payment_status`) → green unit `order-pay.test.ts` + `group-buy-orders.test.ts` 108/108, `group-buy-store-memberships.spec.ts` 14/14, e2e GB-22 3/3 (d จำลอง convert_failed ด้วยสินค้า stock 0 + admin mark-as-paid); แถว cancelled ที่ `payment_status` refunded/partially_refunded แสดงข้อความคืนเงินด้วย; **session หลักตัดสิน 2026-11-21 (qa #444)**: หน้า pay ของ membership `awaiting_payment` ที่เงินเข้าแล้ว (ยังเป็น draft) แสดง `order-pay-processing` ข้อความเดียวกับ `group-order-processing` — `order-pay-paid` เฉพาะ membership `paid` จึงแทนข้อ (a) ส่วน "→ `paid` (เดิม)" — `docs/evidence/group-buying/GB-22-tests.txt`) unit Vitest + e2e route mock — **ล้มบน develop** ก่อน:
  (a) unit `orderPayView`: membership `cancelled` + collection `completed` → `closed`; `awaiting_payment` + ก่อน deadline + collection `completed` → `paid` (เดิม);
  (b) unit `groupBuyMembershipView`: `awaiting_payment` + `payment_status=captured` + เลย deadline → `processing`; ไม่มี payment + เลย deadline → `expired` (เดิม);
  (c) e2e: GB-8 mock ตอบ membership `cancelled` + payment captured → เห็น `order-pay-closed` + `order-pay-refund-notice` (อักษรไทย) ไม่เห็น `order-pay-paid`; สร้าง session ได้ 400 `GB_PAYMENT_CLOSED` → `order-pay-closed`;
  (d) e2e หน้า orders ของ account: membership ข้อ (b) แสดง `group-order-processing` ไม่มีลิงก์ชำระ; (e) integration: GB-8 รายการคืน `order.payment_status` และชุด key ของ order = allow-list ใหม่
- AC-65 (GB-23, กฎข้อ 46–47) ☑ (a–c ผ่าน: red — create 3>2 และ update 3>2 ได้ 200, `pay_url` ไม่มี `/th` → green `group-buy-campaigns.spec.ts` + `group-buy-outcome.spec.ts` 64/64; unit helper 10/10 — `docs/evidence/group-buying/GB-23-tests.txt`) integration http: (a) create `max_quantity=2`, `max_units_per_person=3` → 400 `invalid_data` ข้อความมี `max_units_per_person` (ล้มบน develop — ได้ 200); เท่ากัน/น้อยกว่า → 200; ไม่ส่งตัวใดตัวหนึ่ง → 200;
  (b) update แคมเปญ `draft` ให้ `max_units_per_person` เกิน `max_quantity` ของต้นแบบ → 400; (c) notification ของกลุ่มสำเร็จมี `pay_url` ที่ match `/th/account/orders/<id>/pay` (แก้ assertion `group-buy-outcome.spec.ts:244`)
- AC-66 (GB-24, กฎข้อ 47, 49) ☑ (a–b ผ่าน: red unit `groupNotStarted is not a function` + e2e (a) ไม่มี `group-starts-at`, (b) ได้ `/g/<token>` → green e2e 17/17 รวม regression หน้ากลุ่ม/หน้าแรก/join; unit Vitest 1187 — `docs/evidence/group-buying/GB-24-tests.txt`) e2e: (a) แคมเปญ `starts_at` อนาคต (สร้างกลุ่มขณะอยู่ในช่วงแล้วเลื่อน `starts_at` ของ Medusa campaign ไปอนาคตใน setup) เปิด `/th/g/<token>` → ไม่มี `group-join`/`group-join-button`/`group-create-team-button`, มี `group-starts-at` อักษรไทย;
  (b) `group-share-link` มี path `/th/g/<token>`; unit `groupSharePath("th", t)` = `/th/g/<t>`
- AC-67 (GB-25, กฎข้อ 48) ☑ (a–f ผ่าน: red บน develop 3 เคส — (a)/(b)/(f) ได้ 200 แทน 400 → green `group-buy-promotion-lock.spec.ts` 7/7; unit guard + การลงทะเบียน matcher 16 เคส; ครอบ `buy-rules/batch` และ `DELETE /admin/campaigns/:id` ตาม ADR-026 ด้วย — `docs/evidence/group-buying/GB-25-tests.txt`) integration http — **ล้มบน develop** ก่อน: (a) promotion `GB-<token>` ของกลุ่ม `POST /admin/promotions/:id { application_method: { value: 50 } }` → 400 ข้อความมี `locked` และค่าเดิมไม่เปลี่ยน;
  (b) `POST /admin/promotions/:id/rules/batch`, `/target-rules/batch` และ `DELETE /admin/promotions/:id` ของ promotion เดียวกัน → 400; (c) ต้นแบบ `GBT-*` และ promotion ปกติแก้ได้ (200);
  (d) สร้างกลุ่มใหม่หลังแก้ต้นแบบได้ส่วนลดใหม่ (regression Q5); (e) ลบแคมเปญ `draft` ยังสำเร็จ (regression);
  (f) `POST /admin/campaigns/:id/promotions { remove: [<GB-* id>] }` → 400; `POST /admin/campaigns/:id { ends_at }` ของ campaign ที่ผูกแคมเปญ group buy `active` → 400; campaign ที่ไม่เกี่ยวกับ group buy → 200
- AC-68 (GB-20b, กฎข้อ 50) ☑ (a–e ผ่าน: red บน develop 4 เคส — (a) provider `deletePayment` ถูกเรียก 1 ครั้ง, (a2)/(c) membership ถูก `cancelled` แทน `awaiting_payment`, (e) helper ยังไม่มี → green `group-buy-payment-check.spec.ts` 5/5 + `group-buy-payment-closed.spec.ts` 7/7 (d); unit helper 24 เคส — `docs/evidence/group-buying/GB-20b-tests.txt`) integration (mock **provider** ที่ตั้งผล `authorizePayment` ได้และนับ `authorizePayment`/`deletePayment`/`capturePayment`/`refundPayment` + mock notification; **ไม่ mock workflow ของ Medusa**, ไม่เรียก Stripe จริง;
  เรียก job function ตรง — `pay_deadline_at` ตั้งในอดีตใน setup) — **ล้มบน develop+GB-20** ก่อน (a, c):
  (a) membership `awaiting_payment` เลย deadline 1 นาที มี session `pending`, mock คืน `captured` (PI succeeded ที่ provider แต่ webhook ยังไม่มา) When รัน job Then `deletePayment` 0 ครั้ง, session ยังอยู่,
      collection มี payment 1 รายการที่ `captured_at` ไม่ว่างและ capture 1 รายการ, membership `paid`, order `is_draft_order=false`, ไม่มี refund และไม่มี log `GROUP_BUY_PAID_WITHOUT_ORDER`;
      แล้วรัน `processPaymentWorkflow` action `captured` ของ session เดิม (webhook มาช้า) Then ยังมี payment 1 / capture 1 / order transaction อ้าง capture นั้น 1 รายการ, membership `paid`, `capturePayment` ของ provider 0 ครั้ง,
      ไม่มี refund และไม่มี alert `GROUP_BUY_PAID_WITHOUT_ORDER` (event `payment.captured` ซ้ำ → GB-5 `noop`);
  (a2) authorize ได้ payment แต่แปลง order ล้มรอบแรก (เช่น สต็อกหมดใน setup แล้วคืนสต็อก) → membership ยัง `awaiting_payment`; รอบถัดไป (ยังไม่ถึง 15 นาที) job หยิบซ้ำ → `authorizePayment` ของ provider 0 ครั้งเพิ่ม, payment ยัง 1, membership `paid`;
      เลย 15 นาที → job ไม่รัน capture ซ้ำ (นับจำนวน `payment.captured` ไม่เพิ่ม);
  (b) mock คืนสถานะ `requires_more` (Payment module จึง throw `NOT_ALLOWED` = ยังไม่จ่าย) When รัน job Then `deletePayment` 1 ครั้ง, session ถูกลบ, membership `cancelled`, collection `canceled`, ไม่มี payment (= AC-62e);
      collection ไม่มี session → `authorizePayment` 0 ครั้ง และยกเลิกตามเดิม;
  (c) mock throw `Error("provider down")` เลย deadline 1 นาที When รัน job Then membership `awaiting_payment`, session ยังอยู่, `deletePayment` 0 ครั้ง, log warn `GROUP_BUY_PAYMENT_CHECK_FAILED` 1 บรรทัด;
      mock คืน `pending_authorization` → ผลเดียวกัน; **mock คืนสถานะ `pending` + `data: { id, status: "processing" }` (= Stripe `processing` เมื่อไม่ตั้ง `asyncPaymentMethodTypes`) → ผลเดียวกัน** (ไม่ลบ session, warn `GROUP_BUY_PAYMENT_CHECK_FAILED`)
      และ `session.data.status` ที่อ่านจาก DB หลัง job = `processing` (ยืนยันว่า Medusa บันทึกก่อน throw); เลย deadline 16 นาทีและยัง throw → membership `cancelled`, `deletePayment` ถูกเรียก, log error `GROUP_BUY_PAYMENT_CHECK_GAVE_UP` 1 บรรทัด,
      notification ถึง `OPS_ALERT_EMAIL` 1 ฉบับ (รัน job ซ้ำ → ยัง 1); membership อื่นในรอบเดียวกันที่ mock คืน `captured` ยังได้ `paid`;
  (d) regression: AC-62 (a)–(g) ผ่านทั้งหมด (mock ค่าเริ่มต้นของ AC-62 = ยังไม่จ่าย) และ guard 400 `GB_PAYMENT_CLOSED` หลัง deadline ไม่เปลี่ยน;
  (e) unit helper `membershipPaymentCheckDecision(results, payDeadlineAt, now)` → `paid`/`unpaid`/`retry`/`give_up`/`skip` ครบตาราง (paid ชนะ error/null/processing; **paid ที่เจอครั้งแรกตอน 15:00+ → `paid`** (re-review #440 nit 1); payment เดิม (หยิบซ้ำ) 14:59 → `paid`, 15:00 → `skip`; `not_allowed` + `data.status="processing"` → `retry`; `not_allowed` + `requires_action`/`requires_payment_method`/`canceled` → `unpaid`; 14:59 → `retry`, 15:00 → `give_up`)

### Test plan (รอบ 40)
| ระดับ | AC |
|---|---|
| integration http + unit | AC-62, AC-63, AC-65, AC-67, AC-68 |
| unit Vitest + e2e route mock + integration | AC-64 |
| e2e + unit | AC-66 |

### Tasks (รอบ 40)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| GB-20 | ☑ #429 — (GB-BUG-1 — เงิน) guard `GB_PAYMENT_CLOSED` + ยกเลิก session/collection ตอนหมดเวลาชำระ (กฎข้อ 42–43) | `src/api/store/payment-collections/group-buy-payment-guard.ts` (ใหม่), `src/api/middlewares.ts`, `src/jobs/group-buy-deadline.ts` หรือ workflow ที่ job เรียก, `src/workflows/group-buy/*` (helper ยกเลิก session), `src/api/error-handler.ts` (ถ้า 400 ไม่คง code), test integration | ~150 LOC + ~250 LOC test | AC-62 | ADR-024 accepted | `middlewares.ts` (PAY-8, PAY-9, GB-25) |
| GB-20b | ☑ #447 — (เงิน — owner ไม่ยอมรับ race ของ GB-20) ตรวจสถานะ PI ที่ provider ก่อนยกเลิกตอนหมดเวลาชำระ: จ่ายแล้ว → capture + ได้ order, ยังไม่จ่าย → ยกเลิกตามเดิม, ตรวจไม่ได้ → ลองใหม่ ≤ 15 นาทีแล้วยกเลิก + alert (กฎข้อ 50) | `src/workflows/group-buy/membership-payment.ts` (`checkGroupBuyMembershipPaymentWorkflow` + step), `src/modules/group_buy/utils/membership-payment.ts` (helper ตัดสิน + constant), `src/jobs/group-buy-deadline.ts`, `src/modules/resend/templates.ts` (alert give-up), mock provider ใน integration-tests, test integration + unit | ~120 LOC + ~260 LOC test | AC-68 | **GB-20 (#435 merge)** | `membership-payment.ts` (GB-21 แตะ utils เดียวกัน), `templates.ts` (GB-21, GB-23), `group-buy-deadline.ts` (GB-20) |
| GB-21 | ☑ #428 — (เงิน) คืนเงินอัตโนมัติเมื่อเงินเข้าหลัง membership ยกเลิก + alert มีผล refund + runbook (กฎข้อ 44) | `src/subscribers/group-buy-payment-captured.ts`, `src/modules/group_buy/utils/membership-payment.ts`, `src/workflows/group-buy/refund-cancelled-membership.ts` (ใหม่), `src/modules/resend/templates.ts`, `docs/ops/production.md` (หัวข้อ runbook เดิม), `src/__tests__/ops-runbook.unit.spec.ts`, test integration | ~150 LOC + ~250 LOC test | AC-63 | ADR-024 accepted ☑ (ใช้ `refundPaymentsWorkflow` — ไม่พึ่ง PAY-8 แล้ว) | `templates.ts` (GB-23 แตะ pay_url — คนละฟังก์ชัน) |
| GB-22 | ☑ #444 — (storefront) หน้า pay ไม่หลอกว่า "ชำระแล้ว" เมื่อสิทธิ์ยกเลิก + รายการ account แสดง "กำลังยืนยัน" เมื่อจ่ายแล้วแต่ยังเป็น draft + GB-8 รายการคืน `payment_status` (กฎข้อ 45) | `apps/storefront/src/lib/util/order-pay.ts` (+ test), `apps/storefront/src/lib/util/group-buy-orders.ts` (+ test), component หน้า pay/รายการ account, `apps/backend/src/api/store/customers/me/group-buy/memberships/route.ts` (+ integration), e2e | ~120 LOC + ~200 LOC test | AC-64 | **GB-20** (code `GB_PAYMENT_CLOSED`) | — |
| GB-23 | ☑ #433 — (backend เล็ก) `max_units_per_person ≤ max_quantity` ที่ API + `pay_url` มี `/th` (กฎข้อ 46–47) | `src/api/admin/group-buy/validators.ts`, `src/workflows/group-buy/campaign.ts`, `src/workflows/group-buy/group-outcome.ts`, constant ใน `src/lib/`, test | ~60 LOC + ~120 LOC test | AC-65 | PR เอกสารรอบ 40 | — |
| GB-24 | ☑ #436 — (storefront) แคมเปญยังไม่เริ่มซ่อนฟอร์ม join + ลิงก์แชร์ `/th/g/<token>` (กฎข้อ 47, 49); qa | `apps/storefront/src/lib/util/group-page.ts` (+ test), `modules/group-buy/components/group-page/*`, e2e | ~60 LOC + ~120 LOC test | AC-66 | PR เอกสารรอบ 40 | — |
| GB-25 | ☑ #463 — ล็อกส่วนลดของกลุ่ม — middleware กันแก้ promotion `GB-*` ที่ admin route (กฎข้อ 48) | `src/api/admin/promotions/group-buy-lock.ts` (ใหม่), `src/api/middlewares.ts`, test integration | ~70 LOC + ~180 LOC test | AC-67 | ADR-026 accepted, owner ตอบ Q24 | `middlewares.ts` |

ลำดับ: GB-20 → GB-22; GB-20 (#435) → GB-20b (∥ GB-22); GB-21 อิสระ (หลัง ADR-024 accepted); GB-23 ∥ GB-24 ∥ GB-25 อิสระ (GB-25 sync `middlewares.ts` หลัง GB-20)
GB-22 ขยาย allow-list ของ GB-8 (`order.payment_status`) — บันทึกเป็นภาคผนวก 2026-11-21 ใน ADR-016 แล้ว

## Follow-up รอบ 41 (2026-11-21 — owner: ทุกข้อใน release v0.3.0)
ที่มา: owner ล็อก campaign ของแคมเปญ group buy ทั้งหมด (ต่อจาก GB-25) + review เสนอให้ clone `GB-*` ใช้ campaign จาก link; qa GB-24 (นับถอยหลัง "เหลือเวลา" ขึ้นตอนแคมเปญยังไม่เริ่ม); nits review #447 (GB-20b)
ADR: ADR-026 **ภาคผนวก 2026-11-21** (ขยายขอบเขตล็อก campaign)
เพิ่มภายหลัง: GB-29 (owner ตัดสิน 2026-11-22 จาก review #488 — กฎข้อ 54, AC-72), GB-30 (owner สั่ง 2026-11-23 จากงานต่อเนื่องของ PR #493 กัน DELETE ต้นแบบ — กฎข้อ 55; owner ตัดสินเพิ่มวันเดียวกัน กันเปิดใช้ต้นแบบ `status: "active"` — กฎข้อ 56; AC-73, ADR-026 ภาคผนวก 2026-11-23)

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 41)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| campaign ของแคมเปญ group buy | link `group_buy_campaign ↔ campaign` ของเรา (อ่านด้วย `query.graph`) | ใช้ตามเดิม (กฎข้อ 51) |
| เพิ่ม/ถอด promotion ของ campaign | `POST /admin/campaigns/:id/promotions` ของ Medusa | ขยาย middleware ของ GB-25 (กฎข้อ 51a) |
| ตั้ง `campaign_id` ตอนสร้าง/แก้ promotion | `POST /admin/promotions` และ `POST /admin/promotions/:id` ของ Medusa (ส่วน "Campaign" ของหน้า promotion ใช้ `useUpdatePromotion`) | ขยาย middleware ของ GB-25 (กฎข้อ 54) |
| ลบ promotion | `DELETE /admin/promotions/:id` ของ Medusa (`deletePromotionsWorkflow`; ปุ่ม Delete ของ dashboard เรียก route นี้) — ตรวจ `@medusajs/medusa` 2.22.1: เป็น admin route เดียวที่ลบ promotion (`/rules/batch`, `/target-rules/batch`, `/buy-rules/batch` ลบเฉพาะ rule; `DELETE /admin/campaigns/:id` cascade เฉพาะ budget ไม่ลบ promotion; ไม่มี bulk delete) | ขยาย middleware ของ GB-25 บน matcher `DELETE /admin/promotions/:id` ที่ลงทะเบียนอยู่แล้ว (กฎข้อ 55) |
| เปิดใช้ promotion (`status`) | `POST /admin/promotions/:id` ของ Medusa (`updatePromotionsWorkflow` → `updatePromotionsStatusWorkflow` เมื่อ `status` ต่างจากเดิม; ปุ่มเปลี่ยนสถานะของ dashboard เรียก route นี้); cart ใช้ได้เฉพาะ promotion `status: "active"` (`listActivePromotions` ของ promotion module) — ตรวจ 2.22.1: route อื่นเปลี่ยน status ไม่ได้ (rule batch ไม่มี `status`; `POST /admin/promotions` สร้าง promotion ใหม่ซึ่งไม่ใช่ต้นแบบ และ campaign group buy ถูกกันแล้วตามกฎข้อ 54; ไม่มี job เปิดใช้อัตโนมัติ) | ขยาย middleware ของ GB-25 (กฎข้อ 56) |
| นับถอยหลัง | `Countdown` ของเรา (`modules/common/components/countdown`) | ใช้ตามเดิม (กฎข้อ 52) |

### Business rules (รอบ 41)
51. (GB-26 — ADR-026 ภาคผนวก) (a) `POST /admin/campaigns/:id/promotions` ของ campaign ที่ผูก `group_buy_campaign` → 400 `not_allowed` **ทุกกรณี** (เพิ่มหรือถอด promotion ใดก็ได้ — `GBT-*`, `GB-*`, promotion อื่น)
    ไม่ขึ้นกับสถานะแคมเปญ (ต้นแบบ/โค้ดกลุ่มถูกสร้างและผูกโดย workflow ของเราที่ไม่ผ่าน route นี้); campaign ที่ไม่ผูก → `next()`; ข้อความอังกฤษ "This campaign belongs to a group-buy campaign; its promotions are managed by Group buying.";
    (b) `buildGroupPromotionInput` (`modules/group_buy/utils/group-promotion.ts:54`) ใช้ `campaign_id` ของ Medusa campaign ที่อ่านจาก link `group_buy_campaign.campaign` ของแคมเปญที่กลุ่มสังกัด แทน `template.campaign_id`
        (ต้นแบบที่ไม่ได้อยู่ใน campaign ของแคมเปญ → workflow สร้างกลุ่ม throw `invalid_data` ไม่สร้าง promotion — กันข้อมูลเพี้ยนจากการแก้ก่อนมีล็อก)
52. (GB-27 — qa GB-24) หน้ากลุ่มเมื่อ `campaign.starts_at > now` (กฎข้อ 49) → ไม่ render `group-countdown` ("เหลือเวลา"); แสดงเฉพาะ `group-starts-at`; เมื่อเริ่มแล้ว (โหลดหน้าใหม่) แสดงนับถอยหลังตามเดิม
53. (GB-28 — nits review #447 ของ GB-20b) (a) อีเมล alert `GROUP_BUY_PAYMENT_CHECK_GAVE_UP` ถูกส่งก่อน expire → ข้อความต้องไม่บอกว่า "ยกเลิกสิทธิ์แล้ว" (ใช้ "กำลังยกเลิกสิทธิ์ — ตรวจผลใน admin");
    (b) log เมื่อ `checkGroupBuyMembershipPaymentWorkflow` ล้ม ต้องไม่ใช้ข้อความ `failed to expire membership` (แยกข้อความ check กับ expire); (c) ชื่อ workflow กับ step ไม่ซ้ำกัน;
    (d) test idempotency ของอีเมล give-up พิสูจน์จริง (รันสองรอบ → notification 1 ฉบับ จากการนับใน notification module ไม่ใช่ mock ของ step); (e) membership ที่ผล `skip`/`retry` ไม่กิน slot ของ batch (รอบเดียวยังประมวลผล membership ที่เลือกได้ครบตาม batch size)
54. (GB-29 — owner ตัดสิน 2026-11-22 (review #488), ADR-026 ภาคผนวกรอบ 41) ปิดทางอ้อมของกฎข้อ 51a ที่ admin route ของ Medusa ซึ่งรับ `campaign_id` ใน body → 400 `not_allowed` เมื่อ
    (1) `POST /admin/promotions/:id` เปลี่ยน `campaign_id` (เป็น campaign อื่นหรือ `null`) ของต้นแบบ `GBT-*` ที่ผูกแคมเปญ group buy (link template) — ข้อความอังกฤษ "This promotion is the template of a group-buy campaign; its campaign is managed by Group buying.";
    (2) ตั้ง `campaign_id` ของ promotion อื่นเป็น campaign ที่ผูก `group_buy_campaign` ทั้งตอนสร้าง (`POST /admin/promotions`) และตอนแก้ (`POST /admin/promotions/:id`) — ข้อความเดียวกับกฎข้อ 51a ทุกสถานะของแคมเปญ;
    body ที่ไม่มี key `campaign_id` หรือส่งค่าเดิม → `next()` (แก้ส่วนลด/rule ของต้นแบบได้ตาม Q5); `GB-*` ยังตอบข้อความ locked ของกฎข้อ 48 ก่อน;
    workflow ของเรา (`createGroupBuyCampaignWorkflow` ผูก `GBT-*`, สร้างกลุ่มผูก `GB-*`) ไม่ผ่าน route นี้จึงไม่ได้รับผลกระทบ
55. (GB-30 — owner สั่ง 2026-11-23, ADR-026 ภาคผนวก 2026-11-23; แทนส่วน "ต้นแบบ `GBT-*` → `next()`" ของกฎข้อ 48 **เฉพาะ method DELETE**) `DELETE /admin/promotions/:id` ของต้นแบบ `GBT-*` ที่ผูกแคมเปญ group buy
    (link template `promotion.group_buy_campaign` — อ่านด้วย `query.graph` แบบ GB-29) → 400 `not_allowed` **ทุกสถานะของแคมเปญ** (`draft`/`active`/`ended`) ข้อความอังกฤษ
    "This promotion is the template of a group-buy campaign and cannot be deleted. Delete the draft campaign under Group buying instead." และต้นแบบยังอยู่ (ไม่เรียก `deletePromotionsWorkflow`);
    `GB-*` ยังตอบข้อความ locked ของกฎข้อ 48 ก่อน (guard ของ GB-25 อยู่หน้า matcher เดียวกัน); promotion อื่น → `next()` (Medusa ลบตามเดิม);
    เส้นทางภายใน `DELETE /admin/group-buy/campaigns/:id` (`deleteGroupBuyCampaignWorkflow` ลบต้นแบบผ่าน `deletePromotionsWorkflow.runAsStep`) ไม่ผ่าน route นี้จึงยังลบแคมเปญ `draft` พร้อมต้นแบบได้;
    ใช้ `MiddlewareRoute` ของ Medusa ใน `adminPromotionLockMiddlewares` (ไม่แตะ `middlewares.ts`, ไม่เพิ่ม model/migration/workflow hook)
56. (GB-30 — owner ตัดสินเพิ่ม 2026-11-23, ADR-026 ภาคผนวก 2026-11-23) ต้นแบบ `GBT-*` ต้องคง `status: "draft"` ตามที่ `createGroupBuyCampaignWorkflow` สร้าง (`workflows/group-buy/campaign.ts:281`;
    ไม่มีโค้ดของเราเปลี่ยน status ต้นแบบ ส่วน clone `GB-*` สร้างเป็น `active` เอง — `group-promotion.ts:53`) เพราะต้นแบบ `active` ทำให้ลูกค้าใส่โค้ด `GBT-*` เป็นส่วนลดตรงได้โดยไม่เข้ากลุ่ม:
    `POST /admin/promotions/:id` ของต้นแบบที่ผูกแคมเปญ group buy ที่ body มี `status: "active"` → 400 `not_allowed` **ทุกสถานะของแคมเปญ และไม่ว่าสถานะปัจจุบันของต้นแบบเป็นอะไร** (ทั้ง request ไม่ถูกบันทึก แม้มี field อื่นปนมา)
    ข้อความอังกฤษ "This promotion is the template of a group-buy campaign and cannot be activated; customers would get its discount without joining a group.";
    body ที่ไม่มี key `status` หรือ `status` เป็น `draft`/`inactive` → ผ่านไปกฎข้อ 54 ตามเดิม (แก้ส่วนลด/rule ของต้นแบบได้ตาม Q5); ลำดับ guard บน `POST /admin/promotions/:id`: `GB-*` locked (กฎข้อ 48) → `campaign_id` (กฎข้อ 54) → `status` (ข้อนี้)
    — อ่าน link template ครั้งเดียวต่อ request ร่วมกับ guard ของ GB-29 ได้; promotion อื่น (ไม่ผูก template) → `next()`
    **(ปิดรอบ 41 — re-review #498)** ข้อนี้จำกัด Q5 ("แก้ต้นแบบได้") **เฉพาะค่า `status: "active"`** (แบบที่กฎข้อ 55 จำกัดเฉพาะ method DELETE) — field อื่นของต้นแบบยังแก้ได้ตาม Q5 และกฎข้อ 54;
    **คำตัดสิน owner 2026-11-23: ไม่ทำ migration/script** ให้ต้นแบบ `GBT-*` ที่เป็น `active` อยู่ก่อนกฎนี้ (ยังไม่ go-live — ไม่มีข้อมูลจริง; ข้อมูลทดสอบใน DB dev แก้เองหรือสร้างแคมเปญใหม่) —
    guard กันเฉพาะการเปิดใช้ใหม่ ไม่ย้อนแก้ต้นแบบที่ active อยู่แล้ว; เหตุผลเดียวกันใช้กับต้นแบบที่ถูกย้าย campaign ก่อน GB-29 (review #493 nit 1 — ไม่ทำทางซ่อมผ่าน route)

### Acceptance criteria (รอบ 41)
- AC-69 (GB-26, กฎข้อ 51) ☑ (a–b ผ่าน: red บน develop+GB-25 3 เคส — (a) draft/active ได้ 200 แทน 400, (b) ต้นแบบนอก campaign ได้กลุ่มแทน `invalid_data`; unit red 7 เคส → green `group-buy-promotion-lock.spec.ts` 12/12 (รวม AC-67 7/7) + `group-buy-groups.spec.ts` 18/18; unit 1731 — `docs/evidence/group-buying/GB-26-tests.txt`) integration http — **ล้มบน develop+GB-25** ก่อน: (a) campaign ของแคมเปญ group buy `draft` และ `active`: `POST /admin/campaigns/:id/promotions { add: [<promotion ปกติ>] }` → 400; `{ remove: [<GBT-* id>] }` → 400; ค่าเดิมไม่เปลี่ยน;
  campaign อื่น → 200 (regression); (b) unit `buildGroupPromotionInput` ใช้ campaign id ที่ส่งเข้ามา (จาก link) แม้ `template.campaign_id` ต่าง; integration: สร้างกลุ่ม → promotion `GB-*` อยู่ใน campaign ของ link; regression AC-67 ผ่าน
- AC-70 (GB-27, กฎข้อ 52) ☑ (ผ่าน: red unit `groupShowCountdown is not a function` 3 เคส + e2e (a) มี `group-countdown` 1 ตัว → green e2e 7/7 รวม regression AC-66/AC-16a; unit Vitest 1422 — `docs/evidence/group-buying/GB-27-tests.txt`) e2e (setup แบบ AC-66a): `/th/g/<token>` ของแคมเปญที่ยังไม่เริ่ม → ไม่มี `group-countdown`, มี `group-starts-at` (ล้มบน develop); แคมเปญที่เริ่มแล้ว → มี `group-countdown`
- AC-71 (GB-28, กฎข้อ 53) ☑ (a–e ผ่าน: red บน develop 6 เคส unit — (a) ข้อความมี "ยกเลิกสิทธิ์แล้ว", (b) log `failed to expire membership`, (c) ชื่อ step = ชื่อ workflow, (e) รอบเดียวประมวลผลได้ 6 และ 35 รายแทน 50 → green 33/33 (unit ทั้งชุด 1755); (d) integration ผ่านบน develop อยู่แล้วและ mutation ถอด `idempotency_key` ได้ 2 ฉบับ → ล้ม — `docs/evidence/group-buying/GB-28-tests.txt`) integration + unit: (a) ข้อความ alert give-up ไม่มีคำ "ยกเลิกสิทธิ์แล้ว"; (b) mock check workflow throw → log ไม่มี `failed to expire membership`; (c) static ชื่อ workflow ≠ ชื่อ step;
  (d) job รอบ give-up สองรอบ → notification ถึง `OPS_ALERT_EMAIL` 1 ฉบับ (นับจาก notification module); (e) batch size N มี membership `retry` 1 + ที่เลือกได้ N → รอบเดียวประมวลผลที่เลือกได้ N ราย
- AC-72 (GB-29, กฎข้อ 54) ☑ (a–e ผ่าน: red บน develop 3 เคส — (a) draft/active และ (b) ได้ 200 แทน 400 → green `group-buy-promotion-lock.spec.ts` 18/18 (รวม AC-67/69); unit guard red 14 เคส → green 34/34; unit 1745 — `docs/evidence/group-buying/GB-29-tests.txt`) integration http — **ล้มบน develop** ก่อน: (a) แคมเปญ `draft` และ `active`: `POST /admin/promotions/<GBT-* id> { campaign_id: <campaign อื่น> }` และ `{ campaign_id: null }` → 400 ข้อความ template และ `campaign_id` ของต้นแบบไม่เปลี่ยน;
  (b) `POST /admin/promotions/<promotion ปกติ> { campaign_id: <campaign group buy> }` → 400 และ `POST /admin/promotions { ..., campaign_id: <campaign group buy> }` → 400 ไม่สร้าง promotion (ข้อความกฎข้อ 51a); (c) แก้ส่วนลดต้นแบบโดยไม่ส่ง `campaign_id` และส่ง `campaign_id` เดิม → 200 (Q5);
  (d) promotion ปกติกับ campaign ที่ไม่เกี่ยว: สร้างใน campaign/ถอด/ย้ายกลับ → 200 (regression); (e) `POST /admin/group-buy/campaigns` (`createGroupBuyCampaignWorkflow`) → 200 และ `GBT-*` อยู่ใน campaign ของ link; unit guard ทุกแขนง + การลงทะเบียน matcher
- AC-73 (GB-30, กฎข้อ 55–56) ☑ (a–g ผ่าน: red บน develop+GB-29 4 เคส — (a) draft/active DELETE และ (e) draft/active POST `status: "active"` ได้ 200 แทน 400 → green `group-buy-promotion-lock.spec.ts` 28/28 (รวม AC-67/69/72 + ลำดับ guard `GB-*` + `campaign_id` ตาม review #493); unit guard red 17 เคส → green 52/52; unit 1765 — `docs/evidence/group-buying/GB-30-tests.txt`) integration http (`group-buy-promotion-lock.spec.ts`) — **ล้มบน develop+GB-29** ก่อน: (a) แคมเปญ `draft` และ `active`: `DELETE /admin/promotions/<GBT-* id>` → 400 `type: "not_allowed"` ข้อความมี `cannot be deleted` (ไม่ใช้แค่ `template` เพราะข้อความของกฎข้อ 54 ก็มีคำนี้);
  แล้ว `GET /admin/promotions/<GBT-* id>` → 200 และ `query.graph` ของแคมเปญยังได้ `promotion.id` เดิม; แคมเปญ `active` สร้างกลุ่มใหม่ได้หลังพยายามลบ (regression แบบ AC-69 (b));
  (b) `DELETE /admin/promotions/<promotion ปกติ>` (ทั้งที่อยู่ใน campaign ที่ไม่เกี่ยวกับ group buy และไม่อยู่ใน campaign) → 200 `deleted: true` และ `GET` → 404 (regression);
  (c) `DELETE /admin/promotions/<GB-* id>` → 400 ข้อความมี `locked` (ข้อความของกฎข้อ 48 ไม่ใช่ข้อความ template — ลำดับ guard);
  (d) `DELETE /admin/group-buy/campaigns/<draft id>` → 200 และ `GET /admin/promotions/<GBT-* id>` → 404 (regression AC-67 (e));
  (e) (กฎข้อ 56) แคมเปญ `draft` และ `active`: `POST /admin/promotions/<GBT-* id> { status: "active" }` และ `{ status: "active", application_method: { value: <ค่าใหม่> } }` → 400 `type: "not_allowed"` ข้อความมี `cannot be activated`;
  แล้ว `GET /admin/promotions/<GBT-* id>` → `status: "draft"` และ `application_method.value` เป็นค่าเดิม (ไม่บันทึกบางส่วน);
  (f) (กฎข้อ 56, Q5) `POST /admin/promotions/<GBT-* id> { application_method: { value: <ค่าใหม่> } }` (ไม่ส่ง `status`) และ `{ status: "inactive" }` → 200 และ `status` เป็น `draft`/`inactive` ตามที่ส่ง ไม่เป็น `active`; ต้นแบบที่สร้างจาก `POST /admin/group-buy/campaigns` มี `status: "draft"`;
  (g) (regression) `POST /admin/promotions/<promotion ปกติ> { status: "active" }` → 200 และ `status: "active"`;
  unit: guard ทุกแขนง (DELETE: ต้นแบบทุกสถานะแคมเปญ `draft`/`active`/`ended` → throw, ไม่ผูก → `next()`, `GB-*` → ข้อความ locked; POST status: `active` → throw, ไม่มี key/`draft`/`inactive` → `next()`, ไม่ผูก → `next()`)
  + `adminPromotionLockMiddlewares`: guard ลบอยู่บน `DELETE /admin/promotions/:id` เท่านั้น และ guard status อยู่บน `POST /admin/promotions/:id`

### Tasks (รอบ 41)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| GB-26 | ☑ #488 — ล็อกการเพิ่ม/ถอด promotion ของ campaign group buy + clone ใช้ campaign จาก link (กฎข้อ 51) | `src/api/admin/promotions/group-buy-lock.ts` (ของ GB-25), `src/modules/group_buy/utils/group-promotion.ts` (+ unit), `src/workflows/group-buy/*` (สร้างกลุ่ม), integration | ~50 LOC + ~150 LOC test | AC-69 | **GB-25 (#463)** | `group-buy-lock.ts`, `middlewares.ts` |
| GB-27 | ☑ #506 — ซ่อนนับถอยหลังเมื่อแคมเปญยังไม่เริ่ม (กฎข้อ 52); qa | `modules/group-buy/components/group-page/index.tsx`, `lib/util/group-page.ts` (+ test), e2e | ~10 LOC + ~50 LOC test | AC-70 | PR เอกสารรอบ 41 (GB-24 ☑) | `group-page/index.tsx` |
| GB-28 | ☑ #505 — nits GB-20b: ข้อความ alert/log, ชื่อ workflow, idempotency อีเมล, batch slot (กฎข้อ 53) | `src/workflows/group-buy/membership-payment.ts`, `src/jobs/group-buy-deadline.ts`, `src/modules/resend/templates.ts`, test | ~40 LOC + ~120 LOC test | AC-71 | PR เอกสารรอบ 41 (GB-20b ☑) | `templates.ts` |
| GB-29 | ☑ #493 — ปิดทางอ้อม: `campaign_id` ของ `GBT-*` / promotion อื่นที่ admin route ของ promotion (กฎข้อ 54) — owner ตัดสิน 2026-11-22 (review #488) | `src/api/admin/promotions/group-buy-lock.ts` (ของ GB-25/26), integration | ~40 LOC + ~180 LOC test | AC-72 | **GB-26 (#488)** | `group-buy-lock.ts` |
| GB-30 | ☑ #503 — กัน `DELETE /admin/promotions/:id` ของต้นแบบ `GBT-*` (กฎข้อ 55) + กันเปลี่ยน `status` ของต้นแบบเป็น `active` ผ่าน `POST /admin/promotions/:id` (กฎข้อ 56) — owner สั่ง/ตัดสินเพิ่ม 2026-11-23 (follow-up PR #493) | `src/api/admin/promotions/group-buy-lock.ts` (+ unit), `integration-tests/http/group-buy-promotion-lock.spec.ts` | ~45 LOC + ~200 LOC test | AC-73 | **GB-29 (#493)** + PR เอกสาร GB-30 | `group-buy-lock.ts`, `group-buy-promotion-lock.spec.ts` |

## Follow-up รอบ 42 (ปิดรอบ 41 2026-11-23 — review/qa #488, #497, #503, #505, #519; ไม่บล็อก release v0.3.0)
Status: done (☑ GB-31 #529, GB-32 #534 — ปิดรอบ 42 2026-11-24; Q26 = ก owner 2026-11-23; release v0.3.1 ตาม Q-R42)
### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 42)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| ลำดับเหตุการณ์ใน test ของ lock | Locking module (`acquireLockStep`/`releaseLockStep`) — test บังคับลำดับด้วยสัญญาณจริงแบบ AC-49 (h) ของ spec 07 | ใช้ตามเดิม (กฎข้อ 57a) |
| แบ่งรอบของ job | `take`/`skip` ของ `listAndCount` | ใช้ตามเดิม (กฎข้อ 58) |
### Business rules (รอบ 42)
57. (GB-31 — test/lock hygiene backend) (a) (review #497) AC-63 (b) ใน `integration-tests/http/group-buy-payment.spec.ts` พิสูจน์ lock ของ `refund-cancelled-membership.ts` จริง:
        บังคับให้สอง request ซ้อนกันด้วยสัญญาณจริง (แบบ OPS-34 (h)) — mutation comment `acquireLockStep`/`releaseLockStep` (`:51,:59`) แล้ว test ต้องล้ม;
    (b) (review #488/#503) `group-buy-lock.ts` อ่าน link ของ promotion/campaign ครั้งเดียวต่อ request (body มี `id`/เปลี่ยน `campaign_id` พร้อม `status` — เดิม query 2 ครั้ง) โดยผลของทุก guard เท่าเดิม;
        unit เคส `DELETE GB-*` ตรวจลำดับ entry ของ matcher DELETE (แบบที่ POST ตรวจ index); integration ของ AC-73 เพิ่มแคมเปญ `ended` (unit ครอบอยู่แล้ว);
        integration (b) ของ AC-69 กรอง `GB-*` เฉพาะแคมเปญของ test ไม่ใช่ทั้ง DB;
    (c) (review #519) `integration-tests/http/group-buy-join.spec.ts` (~`:363`, ~`:923`) assert `res.data.code` คู่กับ `message`; เพิ่ม HTTP test ของ `GB_CART_EMPTY` (join ด้วย cart ว่าง → 400 code นี้)
58. (GB-32 — job หมดเวลาชำระ; review #505, GB-28 builder) (a) (Q26 = ก owner 2026-11-23) จำนวน membership ที่ตรวจกับ provider ต่อรอบของ `group-buy-deadline` มีเพดาน `MAX_PAYMENT_CHECKS_PER_TICK = 4 × BATCH = 200`
        นับทุกผล (`paid`/`unpaid`/`retry`/`skip`/`give_up`) — ถึงเพดานแล้วหยุดรอบนั้น ที่เหลือรอบถัดไป; `$nin` ของ id ที่ตรวจแล้วจึงยาวไม่เกินเพดาน;
    (b) `group-buy-deadline.ts` (~`:71`): ถ้าจำนวนเปลี่ยนระหว่าง count กับ list จน `skip` ≥ จำนวนจริงแล้วหน้าแรกว่าง → อ่านซ้ำด้วย `skip: 0` 1 ครั้งก่อน break (ไม่ข้ามรอบทั้งที่มีงาน);
    (c) `deleteMemberPaymentSessionsStep` (`membership-payment.ts:211`) ย้าย `query.graph` เข้า best-effort เดียวกับการลบ session (ล้ม → warn `GROUP_BUY_SESSION_CANCEL_FAILED` แล้วไปต่อ — ตาม comment `:205` ที่บอกว่า best-effort; membership/order ที่ยกเลิกแล้วไม่ถูก compensate);
    (d) test (d) ของ AC-71 ไม่รอ `LOCK_TIMEOUT` (ให้ expire ล้มหลังได้ lock แทน) — เวลาไม่เกิน ~5 วินาที; (e) lint warning `step-id-kebab-case` ของ `alert-group-buy-payment-check-gave-up` หายโดยไม่เปลี่ยน id ที่ workflow engine เก็บไว้ (ถ้าต้องเปลี่ยน id → หยุดและรายงาน เพราะ execution ค้างข้าม deploy หา step ไม่เจอ)
### Acceptance criteria (รอบ 42)
- AC-74 (GB-31, กฎข้อ 57) ☑ (a–c ผ่าน: (a) mutation ถอด lock → AC-63 (b) red (`refundPayment` ของ Payment module ถูกเรียก 2 ครั้ง) → คืนแล้ว green 3 รอบ; (b) unit guard red 5 เคส (query ซ้ำ) → green 60/60, `group-buy-promotion-lock.spec.ts` 30/30 รวม `ended`; (c) mutation ถอด code → `GB_CART_EMPTY` red → green `group-buy-join.spec.ts` 40/40; unit 1794 — `docs/evidence/group-buying/GB-31-tests.txt`) integration + unit: (a) mutation ถอด lock → AC-63 (b) ล้ม (แนบใน PR), คืนแล้วผ่าน `--repeat-each`/รัน 3 รอบ; (b) spy `query.graph` ของ guard: request เดียว = 1 ครั้งต่อ entity; AC-67/69/72/73 ผ่านครบ (รวมแคมเปญ `ended`);
  (c) assertion `code` ของ join + test `GB_CART_EMPTY` → 400 `code: "GB_CART_EMPTY"`
- AC-75 (GB-32, กฎข้อ 58) ☑ (a–e ผ่าน: red บน develop — (a) unit 210 ราย provider ล้มทุกราย รอบเดียวเรียก 210 ครั้ง (เพดาน 200), (b) count 60 list ว่างที่ skip 50 → ไม่อ่านซ้ำ, (c) unit `query.graph` throw → workflow ล้ม `db down`, (d) integration 34.6 วินาที (รอ `LOCK_TIMEOUT`) → green: (a) รอบแรก 200 ราย รอบถัดไปตรวจ 10 รายที่เหลือก่อน + `$nin` ≤ 200 (unit อย่างเดียว — ใช้ค่าคงที่ที่ export จริง ไม่เพิ่มช่อง inject เพดานใน job เพื่อ test), (d) 2.2 วินาที (expire ล้มหลังได้ lock), (e) lint ไม่มี warning `step-id-kebab-case` (เปลี่ยนชื่อตัวแปรเป็น `alertGroupBuyPaymentCheckGaveUpStep` id เดิม) — `docs/evidence/group-buying/GB-32-tests.txt`) unit + integration: (a) membership หมดเวลา `เพดาน + 10` ราย (unit ใช้ค่าคงที่ที่ export — ไม่ต้องสร้าง 210 รายใน integration; integration ใช้เพดานที่ inject ได้ในต้นทุนต่ำ หรือ unit อย่างเดียวถ้า builder ระบุเหตุผล) provider ตอบ error ทุกราย → รอบเดียวเรียก provider = เพดาน (ล้มบน develop — เรียกทุกราย); รอบถัดไปตรวจที่เหลือ;
  (b) unit ของ loop: count 60 แต่ list ได้ 0 ที่ skip เดิม → อ่าน `skip: 0` แล้วประมวลผลได้; (c) mock `query.graph` throw → log `GROUP_BUY_SESSION_CANCEL_FAILED` และ workflow ไม่ล้ม (ล้มบน develop);
  (d) เวลาของ test (d) ≤ 5 วินาที; (e) `pnpm lint` ไม่มี warning `step-id-kebab-case` ในไฟล์นี้
### Tasks (รอบ 42)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| GB-31 | ☑ #529 — test/lock hygiene: พิสูจน์ lock ของ AC-63b, guard อ่าน link ครั้งเดียว, test ลำดับ/ended/ขอบเขต, assert code ของ join + `GB_CART_EMPTY` (กฎข้อ 57) | `src/api/admin/promotions/group-buy-lock.ts` (+ unit), `integration-tests/http/{group-buy-payment,group-buy-promotion-lock,group-buy-join}.spec.ts` | ~30 LOC + ~150 LOC test | AC-74 | PR เอกสารปิดรอบ 41 | `group-buy-lock.ts` |
| GB-32 | ☑ #534 — job หมดเวลาชำระ: เพดานตรวจต่อรอบ 200 (Q26 = ก) + อ่านซ้ำเมื่อ skip เกิน + query.graph best-effort + test เร็วขึ้น + lint (กฎข้อ 58) | `src/jobs/group-buy-deadline.ts`, `src/workflows/group-buy/membership-payment.ts`, `src/modules/group_buy/utils/membership-payment.ts`, test | ~40 LOC + ~120 LOC test | AC-75 | PR เอกสารปิดรอบ 41 (Q26 = ก ☑ owner 2026-11-23) | `group-buy-deadline.ts`, `membership-payment.ts` |

ลำดับ: GB-31 ∥ GB-32 (ไม่มีไฟล์ร่วม)

## Follow-up รอบ 43 (เสนอ — ปิดรอบ 42 2026-11-24; ☐ รอ owner สั่งทำ)
Status: draft (☐ หลัง go-live — รอ owner สั่ง; Q-R43-ฉ = ก owner 2026-11-25) · ที่มา: review #529, #534 — ตรวจบน develop `599009b6` · ใช้ของ Medusa ตามเดิม (Locking module, `listAndCount`) ไม่มีของใหม่ · lint warning ของ `campaign.ts`/`refund-cancelled-membership.ts` อยู่ใน OPS-38 (spec 07)
### Business rules (รอบ 43)
59. (GB-33 — test hygiene backend) (a) (review #529) integration (b) ของ AC-69 ใน `integration-tests/http/group-buy-promotion-lock.spec.ts` (~`:298`) เพิ่ม promotion ปกติที่อยู่นอกแคมเปญของ test เพื่อพิสูจน์ว่า filter `GB-*` ของ test ทำงาน;
    (b) (review #529) `once()` ใน `src/api/admin/promotions/group-buy-lock.ts` ที่ cache promise ที่ reject — เขียน comment ว่าตั้งใจ (อายุเท่า request เดียว);
    (c) (review #534) test (d) ของ AC-71 ใน `group-buy-payment-check.spec.ts` ใช้เกณฑ์เวลา `< LOCK_TIMEOUT` (import ค่าคงที่ ไม่ใช่ `5000` ตายตัว — runner ช้าไม่ flaky) และรายงานเวลาที่วัดได้ใน evidence;
    (d) (review #534) `src/jobs/group-buy-deadline.ts` (~`:79`) comment กรณีแถวหายระหว่างรอบ (อ่านซ้ำ `skip: 0` ของกฎข้อ 58b)
### Acceptance criteria (รอบ 43)
- AC-76 (GB-33, กฎข้อ 59) mutation (แนบใน PR): ถอด filter `GB-*` ของ test (b) → test ล้ม (บน develop ผ่านทั้งที่ถอด); test (d) อ้างค่าคงที่ `LOCK_TIMEOUT` ที่ export (static grep ไม่มี `5000`); unit/integration เดิมของ AC-69/AC-71/AC-75 ผ่านโดยไม่แก้ค่าที่คาด
### Tasks (รอบ 43)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| GB-33 | test hygiene group buy: พิสูจน์ filter ของ AC-69b, comment `once()`/แถวหาย, เกณฑ์เวลาผูก `LOCK_TIMEOUT` (กฎข้อ 59) | ไฟล์ในกฎข้อ 59 | ~10 LOC + ~40 LOC test | AC-76 | PR เอกสารปิดรอบ 42 | — |

### Open questions (รอบ 42)
- ~~**Q26**~~ **ตัดสินแล้ว (owner 2026-11-23) = (ก)** เพดาน 200 ต่อรอบ → GB-32 กฎข้อ 58a — คำถามเดิม: (review #505 — GB-28) job `group-buy-deadline` ตรวจสถานะการชำระกับ provider **ไม่มีเพดานต่อรอบ**: เมื่อ provider ล่มทุกรายเป็น `retry` loop อ่านหน้าถัดไปจนหมด (กฎข้อ 53e) → เรียก provider เท่าจำนวนผู้ที่หมดเวลาทุกนาทีนาน 15 นาที
  และ membership ที่ `skip` ถาวร (payment เดิมเลย 15 นาทีแต่ยัง `awaiting_payment`) ถูกตรวจทุกนาทีเมื่อรายที่ตัดสินได้ < 50:
  (ก) **[Recommended]** เพดาน `4 × BATCH = 200` ครั้งต่อรอบ (กฎข้อ 58a) — แคมเปญใหญ่ 1,000 รายที่หมดเวลาพร้อมกันตรวจครบใน ~5 นาที (ก่อน give-up 15 นาที) และ provider ล่มไม่ถูกยิงเกิน 200 ครั้ง/นาที; ~10 LOC
  (ข) เพดาน `BATCH = 50` — เบาที่สุด แต่ 1,000 รายใช้ 20 นาที เกินหน้าต่าง 15 นาทีของ give-up (บางรายถูก give-up ทั้งที่ยังไม่ได้ตรวจครั้งที่สอง)
  (ค) ไม่มีเพดาน (คงเดิม) — ทำเฉพาะ GB-32 (b)–(e)

## Follow-up รอบ 56 — order ซื้อกลุ่มที่ยังไม่จ่ายเปิดหน้ารายละเอียดแล้ว 404 (2026-12-02 — owner สั่งทำ + ตัดสินปลายทาง)
Status: accepted (owner 2026-12-02: "พาไปหน้าจ่ายเงินของ order (ใช้หน้าที่มีอยู่)") · ที่มา: qa SFUI-24a ข้อสังเกต 3 (`docs/evidence/r51/SFUI-24a/REPORT.md`) — ตรวจบน develop `97211f94` ·
ต่อจากกฎข้อ 59, AC-76 · **เลข AC ใช้ช่วงรอบ 56 (AC-234)** ไม่ต่อจาก AC-76 (กันชนกับ planner อื่น) · งาน UI อื่นของรอบ 56 อยู่ใน spec 01/06
Goal (owner's words): "order ซื้อกลุ่มที่ยังไม่จ่าย (draft) เปิดหน้ารายละเอียดได้ 404 → พาไปหน้าจ่ายเงินของ order"
Out of scope: เปลี่ยน GB-8 หรือ Store API ของ order (draft order ไม่อยู่ใน `GET /store/orders/:id` ของ Medusa — ตามเดิม); ลิงก์ใหม่ในหน้า account (การ์ดกลุ่มมี `group-order-pay-link` อยู่แล้ว)

### สภาพบน develop `97211f94`
- `app/[countryCode]/(main)/account/@dashboard/orders/details/[id]/page.tsx` ใช้ `retrieveOrder` (Store API) — draft order ของกลุ่มไม่อยู่ใน store orders → `notFound()` ทั้งใน `generateMetadata` และ page
- หน้าจ่าย `/<cc>/account/orders/<id>/pay` (PAY-3b) อ่าน draft order ผ่าน GB-8 `retrieveGroupBuyOrder` (`lib/data/group-buy.ts:22` — 404 → `null`, error อื่น throw) และแสดงยอด/สถานะทุกแบบ (pay/processing/paid/expired/closed)

### What Medusa already gives us (รอบ 56)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| รายละเอียด order ที่ complete แล้ว | `GET /store/orders/:id` ของ Medusa (`retrieveOrder`) | ใช้ตามเดิม |
| draft order ของกลุ่มที่เป็นของลูกค้า | route อ่านอย่างเดียว GB-8 ของเรา (`/store/customers/me/group-buy/orders/:id`, ADR-016) + หน้า pay ของ PAY-3b | ใช้ตามเดิม — ไม่มี route/หน้าใหม่ |
| redirect | `redirect` ของ Next | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules (รอบ 56)
60. (GB-34 — owner 2026-12-02) หน้า `/<cc>/account/orders/details/<id>`:
    (a) `retrieveOrder` ได้ order → แสดงตามเดิม (ไม่ยิง GB-8 — ทางปกติไม่มี request เพิ่ม)
    (b) `retrieveOrder` ไม่ได้ order → อ่าน `retrieveGroupBuyOrder(id)` (error ใดๆ → `null`): ได้ draft order ของลูกค้า → `redirect` (307) ไป `/<cc>/account/orders/<id>/pay` (หน้าที่มีอยู่ — แสดงยอด/สถานะ/ปุ่มชำระตามสถานะ);
        `null` (ไม่ใช่ของลูกค้า/ไม่มี/อ่านล้ม) → `notFound()` ตามเดิม
    (c) `generateMetadata` ไม่ `notFound()` ก่อน page ตัดสิน — order ไม่พบ → คืน metadata ทั่วไป (title "คำสั่งซื้อ") ให้ page เป็นผู้ redirect/404 (ไม่ยิง GB-8 ซ้ำใน metadata)
    (d) country ใน path ใช้ `countryCode` ของ params (หน้าใต้ `/<cc>` เท่านั้น — ไม่รับ path จากข้อมูล)

### Acceptance criteria (รอบ 56)
- AC-234 (GB-34 #721, กฎข้อ 60) ☑ (unit red 3 เคส (redirect ×2 ได้ NOT_FOUND, metadata reject) → green 7/7; e2e บน page ของ develop เจ้าของได้ 404 → green 2/2; regression 25 ไฟล์ที่อ้าง `/account/orders/details/` ผ่าน — `docs/evidence/group-buying/GB-34-tests.txt`) unit Vitest render page (mock `retrieveOrder`/`retrieveGroupBuyOrder`): order ปกติ → template เดิม และไม่เรียก `retrieveGroupBuyOrder`; `retrieveOrder` null + GB-8 คืน draft → `redirect("/th/account/orders/<id>/pay")` (**ล้มบน develop** — notFound);
  GB-8 null หรือ throw → `notFound()`; `generateMetadata` ของ id ที่ไม่พบไม่ throw notFound;
  e2e `e2e/gb-34-draft-order-details-redirect.spec.ts` (prod build; helper ของ spec 04 สร้างกลุ่มที่ครบเป้าแล้วรอชำระ แบบ `group-buy-account-orders.spec.ts`): ลูกค้าเจ้าของเปิด `/th/account/orders/details/<draft order id>`
  → URL `/th/account/orders/<id>/pay`, status < 400, เห็นหน้าจ่าย (testid หลักของ `OrderPay` เช่น `order-pay-card-button`/ตัวเลือกวิธีชำระ) (**ล้มบน develop** — 404); ลูกค้าอีกคนเปิด URL เดียวกัน → 404 (ไม่ redirect)
  regression: e2e ที่อ้าง `/account/orders/details/` (grep) ผ่าน

### Test plan (รอบ 56)
| ระดับ | AC |
|---|---|
| unit Vitest (page/metadata) | AC-234 |
| e2e prod build + qa (1280 + 375) | AC-234 |

### Tasks (รอบ 56)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| GB-34 | ☑ #721 — (storefront) หน้ารายละเอียดของ draft order กลุ่ม → redirect หน้าจ่ายเงินของ order (กฎข้อ 60) | `app/[countryCode]/(main)/account/@dashboard/orders/details/[id]/page.tsx`, unit + e2e ใหม่ | ~20 LOC + ~120 test | AC-234 | PR เอกสารรอบ 56 | ✓ | — (∥ ทุก task รอบ 56) |

### Open questions (รอบ 56)
none

## Follow-up GB-N8 (2026-12-19 — ช่องวันที่ใน body ของ admin group buy รับเฉพาะวันเวลา ISO)
Status: accepted (owner ตอบ Q-AFN7-1 = (ก) 2026-12-19 ใน spec 05 หัวข้อ "Follow-up AF-N7" — base `develop`) · ต่อจากกฎข้อ 60, AC-234 · **AC-406** (สูงกว่าทุก branch ณ วันเปิด: develop AC-405,
`feature/xendit-payout` AC-404; feature branch ใช้ AC-407 ขึ้นไป) · ตรวจบน develop `d0c11f52`
ที่มา: `src/api/admin/group-buy/validators.ts:30–31` (`AdminCreateGroupBuyCampaign`) ยังใช้ `z.coerce.date()` — `starts_at: z.coerce.date().nullish()`, `ends_at: z.coerce.date()`
→ `0`/`true`/ตัวเลขผ่านเป็นวันที่ (1970) และ `ends_at: null` ผ่านเป็น epoch (`new Date(null)`) — สร้างแคมเปญ `draft` ที่ `ends_at` 1970 ได้ 200 (activate ไม่ได้ตามกฎข้อ 10 แต่ข้อมูลเสีย);
`starts_at: 0` ได้วันเริ่ม 1970 (= เริ่มแล้ว) แทนที่จะ 400
ช่องวันที่ใน body ของ `src/api/admin/group-buy/**` (grep ครบ): มีแค่ 2 ช่องนี้ของ `POST /admin/group-buy/campaigns` — `AdminUpdateGroupBuyCampaign` (`validators.ts:63`) ใช้ `configFields` (`:14–24`)
ไม่มีวันที่ (ช่วงเวลาแก้ที่ Medusa campaign — `POST /admin/campaigns/:id` ของ Medusa, นอก scope), `AdminSetGroupBuyCampaignStatus`/`AdminCreateGroupBuyGroup` ไม่มีวันที่, `*_at` ใน `middlewares.ts:32–71` เป็นชื่อ field ของ query ไม่ใช่ body
ความหมายของ `starts_at` ว่าง (ตรวจโค้ด): `null`/ไม่ส่ง → workflow ตั้ง `starts_at: null` ของ Medusa campaign (`src/workflows/group-buy/campaign.ts:260`) → `assertCampaignInWindow`
ไม่มีขอบเริ่ม (`src/modules/group_buy/utils/group-creation.ts:29`; ใช้ทั้ง join/สร้างกลุ่มและ `isCampaignLive` ของหน้าสาธารณะ `utils/public-campaign.ts:52–55`) = **"เริ่มทันทีเมื่อ admin ตั้ง `active`"** (กฎข้อ 10 "`starts_at` null หรือ `<= now`")
ผู้ส่งจริง: ฟอร์ม admin ใช้ schema ของตัวเอง (`src/admin/lib/group-buy-form.ts:73–74` `z.date().nullable()` + `buildBody` `:159–196`) **ไม่ import validator ของ backend ตอน runtime**
→ body มี `Date` หรือ `null` (ช่องเริ่มว่าง) ส่งผ่าน `sdk.client.fetch` (`src/admin/lib/group-buy.ts:65`) ซึ่ง `JSON.stringify` → ISO `Z` / `null` — ผ่านกฎใหม่โดยไม่แก้ฟอร์ม;
มีเพียง unit `src/admin/lib/__tests__/group-buy-form.unit.spec.ts:41,68` ที่ป้อน body (มี `Date`) ให้ `AdminCreateGroupBuyCampaign.safeParse` ตรงๆ → จะล้มถ้าไม่แปลงเป็นรูป JSON ก่อน;
integration (`group-buy-*.spec.ts` ทุกไฟล์ที่ยิง route นี้ เช่น `group-buy-campaigns.spec.ts:101–102`) และ e2e (`e2e/support/group-buy.ts:58,142,211`, `e2e/group-buy-admin-*.spec.ts`,
`admin-*.spec.ts`, `core-30-login-return.spec.ts:76`, `sfui-21e-action-errors.spec.ts:130`) ส่ง `.toISOString()`/string ISO `Z` อยู่แล้ว; test ที่เรียก `createGroupBuyCampaignWorkflow` ตรง
(ไม่ผ่าน validator) ไม่กระทบ; `tools/**`/`src/scripts/**` ไม่ยิง route นี้
Out of scope: `POST /admin/campaigns/:id` ของ Medusa (validator ของ Medusa — ไม่แก้), query `from`/`to` (spec 05 AF-N7 Out of scope), ฟอร์ม admin (ไม่แก้)

### What Medusa already gives us (GB-N8)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจ body ก่อนเข้า route | `validateAndTransformBody` + zod จาก `@medusajs/framework/zod` (`z.iso.datetime`) | ใช้ตามเดิม — เปลี่ยนแค่ schema ของ 2 ช่อง |
| วันเริ่ม/จบของแคมเปญ | Medusa campaign (`starts_at` nullable, `ends_at`) ผ่าน link ของ GB-2a | ใช้ตามเดิม — ความหมาย `starts_at: null` คงเดิม |
| schema วันเวลา ISO ที่ใช้ร่วม | ไม่มี helper ที่ Medusa export สำหรับ "ISO มี offset เท่านั้น" | custom — ย้าย `isoDateTime` ของ AF-N7 ไปที่กลาง (ผู้ใช้ที่ 2 — กฎข้อ 61c) |

### Data model / Workflows
none (type ที่ workflow รับยังเป็น `Date`; `CreateGroupBuyCampaignInput` รับ `Date | string | null` อยู่แล้ว — `campaign.ts:49–50`)

### Business rules (GB-N8)
61. (GB-N8 — owner Q-AFN7-1 = (ก) 2026-12-19) `starts_at`/`ends_at` ใน body ของ `POST /admin/group-buy/campaigns` ใช้กฎเดียวกับ spec 05 กฎ 59/60: รับเฉพาะ **string วันเวลา ISO 8601 ที่มี `Z`
    หรือ offset แบบมี colon** (`z.iso.datetime({ offset: true })` แล้ว transform เป็น `Date`) — ค่าอื่น (ตัวเลขรวม `0`, boolean, `""`, วันที่ล้วน `"2026-12-19"`, วันเวลาไม่มี offset
    `"2026-12-19T10:00:00"`, offset ไม่มี colon `+0700`, object) → **400** `invalid_data` ก่อนเข้า workflow (ไม่สร้างแคมเปญ/ต้นแบบ/Medusa campaign, ไม่ lock)
    (a) `starts_at` คงความหมายเดิม: `null` หรือไม่ส่ง → ผ่าน (`.nullish()`) และสร้าง Medusa campaign ที่ `starts_at: null` = เริ่มทันทีเมื่อ `active` (กฎข้อ 10); `ends_at` บังคับ —
        `null`/ไม่ส่ง → 400; refine `starts_at < ends_at` (`validators.ts:51–54`) และ refine ของกฎข้อ 46 ตรวจหลังแปลงเป็น `Date` เหมือนเดิม
    (b) ไม่แก้ฟอร์ม admin (ส่ง ISO `Z`/`null` อยู่แล้ว) — unit ที่ป้อน body ของฟอร์ม (มี `Date`) ให้ validator ตรงๆ ต้องแปลงเป็นรูปที่ส่งจริงก่อน (`JSON.parse(JSON.stringify(body))`)
        เหมือน spec 05 กฎ 60b
    (c) schema ใช้ร่วม: ย้าย `isoDateTime` จาก `src/api/admin/affiliate/validators.ts:16–18` ไป `src/lib/iso-datetime.ts` (export `isoDateTime`; ข้าง `src/lib/int4.ts` ที่ validator ทั้งสองใช้ร่วมอยู่แล้ว)
        — group buy เป็นผู้ใช้จริงที่ 2 (CLAUDE.md ข้อ 3); affiliate import จากที่ใหม่โดยพฤติกรรมไม่เปลี่ยน (AC-398/AC-405 ผ่านโดยไม่แก้ test); ไฟล์นี้ import zod ของ
        `@medusajs/framework/zod` จึง**ห้าม import จาก `src/admin/**`** (bundle ของ admin)

### Acceptance criteria (GB-N8)
- ☑ AC-406 (GB-N8, กฎข้อ 61) integration http เพิ่มใน `integration-tests/http/group-buy-campaigns.spec.ts` (describe ของการสร้าง — ใช้ `campaignInput`/`headers` เดิม):
  (1) แต่ละค่า `0`, `1734567890000`, `true`, `""`, `"2026-12-19"`, `"2026-12-19T10:00:00"`, `"2026-12-19T10:00:00+0700"`, `{}` ที่ `starts_at` → **400** `invalid_data`
      (red บน develop: `0`/ตัวเลข/`true` ได้ 200 วันเริ่ม 1970);
  (2) ค่าชุดเดียวกัน **และ `null`** ที่ `ends_at` (`starts_at` เป็น `null` เพื่อไม่ให้ refine ข้ามช่องตอบ 400 แทน) → **400** (red บน develop: `null`/`0`/ตัวเลข/`true` ได้ 200 วันจบ 1970);
  หลัง (1)–(2) `GET /admin/group-buy/campaigns` มี `count` เท่าก่อนยิง และ `listCampaigns` ของ Medusa promotion module ไม่มี campaign ใหม่;
  (3) ค่าถูก: `starts_at: null` และไม่ส่ง `starts_at` → 200 และ Medusa campaign ที่ link มี `starts_at` เป็น `null`; ISO `Z` (`toISOString()`) และเวลาเดียวกันแบบ `+07:00` → 200
      และ `starts_at`/`ends_at` ของ Medusa campaign เท่ากัน (ms เดียวกัน); ส่งครบแต่ `ends_at` ≤ `starts_at` → 400 เหมือนเดิม;
  unit `src/admin/lib/__tests__/group-buy-form.unit.spec.ts` ทุกเคสที่เรียก `AdminCreateGroupBuyCampaign.safeParse` ผ่านด้วย body รูป JSON (กฎข้อ 61b) และเพิ่มเคสฟอร์มที่ช่องเริ่มว่าง (`starts_at: null`) ผ่าน validator;
  unit/integration ของ AF-N6/AF-N7 (AC-398, AC-405) ผ่านโดยไม่แก้ค่าที่คาด หลังย้าย `isoDateTime` (กฎข้อ 61c); static: `src/api/admin/group-buy/validators.ts` และ `src/api/admin/affiliate/validators.ts`
  ไม่มี `coerce.date` ใน schema ของ body (query `from`/`to` ของ summary คงเดิม); integration/e2e เดิมของ group buy admin (`group-buy-campaigns`, `group-buy-promotion-lock`,
  `group-buy-admin-form`, `group-buy-admin-dates`, `admin-create-double-submit`) ยังผ่านใน CI

### Test plan (GB-N8)
| ระดับ | AC |
|---|---|
| integration http (`group-buy-campaigns.spec.ts`) | AC-406 (1)–(3) |
| unit (`group-buy-form.unit.spec.ts`, affiliate unit เดิม) | AC-406 (unit, กฎข้อ 61b–c) |
| e2e | ไม่มีใหม่ — e2e admin group buy เดิมผ่านใน CI |

### Tasks (GB-N8)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| GB-N8 | ☑ — `starts_at`/`ends_at` ใน body ของ `POST /admin/group-buy/campaigns` รับเฉพาะวันเวลา ISO มี offset (`starts_at` ยังรับ `null`) → ค่าอื่น 400; ย้าย `isoDateTime` ไป `src/lib/iso-datetime.ts` (กฎข้อ 61) | `src/lib/iso-datetime.ts` (ใหม่), `src/api/admin/group-buy/validators.ts`, `src/api/admin/affiliate/validators.ts` (import), `integration-tests/http/group-buy-campaigns.spec.ts`, `src/admin/lib/__tests__/group-buy-form.unit.spec.ts` | S (~10 LOC + ~80 test) | AC-406 | — | — (ไม่แก้ฟอร์ม) | `affiliate/validators.ts` (ไฟล์เดียวกับ AF-N7 ที่ merge แล้ว; ถ้า `feature/xendit-payout` แตะไฟล์นี้ ให้ใช้ `isoDateTime` จากที่ใหม่ตอน sync) |

### Open questions (GB-N8)
none

## Follow-up GB-N9 (2026-12-22 r64 — refine ของ `AdminCreateGroupBuyCampaign` กับช่องที่ไม่ผ่าน schema)
Status: accepted (owner 2026-12-22 "ทำงานเล็กที่เหลือได้เลย" — base `develop`; ไม่ใช่ประตู; ไม่มีกฎธุรกิจ/ADR ใหม่) · ต่อจากกฎข้อ 46, 61 และ AC-406 ·
**AC-470–AC-471** (develop สูงสุด AC-447 แต่ `feature/xendit-payout` ใช้ถึง AC-465 — เว้นช่วงกันชนตอน merge feature → develop) · ตรวจบน develop `4d71fc02`
ที่มา (ตรวจกับ source zod 4.6.7 ที่ pin ใน `apps/backend/package.json` และ `@medusajs/deps` 2.23.1 — `zod/v4/core/schemas.js` `runChecks` + `util.aborted`):
refine ของ object ถูกข้ามเมื่อมี issue ที่ไม่ `continue` (เช่น `invalid_type`, ขาดช่องบังคับ) แต่**รัน**เมื่อมีแค่ issue แบบ continue — format check ของ string
(`z.iso.datetime` ของ `isoDateTime`), check ของตัวเลข (`.int()`/`.positive()`/`.max()`), `.refine` ของช่องลูก และ `unrecognized_keys` ของ `.strict()` (4.6.7 ตั้ง `continue: true`)
— ค่าของช่องที่ format ไม่ผ่านยังเป็น string ดิบ (pipe ไม่รัน transform); แบบเดียวกับที่ XP-N27 พบบน `feature/xendit-payout` (spec 12 AC-456 — อ้างเป็นแบบอย่างเท่านั้น)
(ก) `validators.ts:53` `!c.starts_at || c.starts_at < c.ends_at`: `starts_at: "abc"` + `ends_at` ถูก → เทียบ string กับ `Date` (NaN) → false → ได้ issue ปลอม "ends_at must be after starts_at"
ปนกับ error รูปแบบของ `starts_at` (`ends_at: "abc"` + `starts_at` ถูก ก็เช่นกัน) — ยังเป็น 400 แต่ข้อความผิดช่อง
(ข) `validators.ts:58` `c.application_method.max_quantity`: `application_method` ขาด/`null`/ไม่ใช่ object/ช่องข้างในผิดชนิด → `invalid_type` (ไม่ continue) → refine ถูกข้าม → **ไม่มี TypeError/500 ใน 4.6.7**;
กรณีที่ refine รันได้ (refine `target_type`/`target_rules` ของช่องลูกล้ม — continue) `application_method` เป็น object ที่ parse ผ่านชนิดแล้ว → อ่าน `max_quantity` ได้ — ไม่ต้องแก้โค้ด ล็อกด้วย test
Out of scope: refine ของกฎข้อ 46 เมื่อ `max_units_per_person` ผิด check ตัวเลข (เช่น `1.5` > `max_quantity`) ที่อาจได้ข้อความกฎข้อ 46 เพิ่มที่ path เดียวกัน (ข้อความจริง — ไม่ผิดช่อง); `AdminUpdateGroupBuyCampaign` (ไม่มี refine)

### What Medusa already gives us (GB-N9)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจ body → 400 `invalid_data` | `validateAndTransformBody` + zod ของ `@medusajs/framework/zod` | ใช้ตามเดิม — แก้เงื่อนไข refine (ก) เท่านั้น |
| validator `application_method` | `AdminCreateApplicationMethod` ของ Medusa | ใช้ตามเดิม (ไม่แก้) |

### Business rules (GB-N9)
62. (GB-N9) refine `starts_at < ends_at` ของ `AdminCreateGroupBuyCampaign` เทียบเฉพาะเมื่อ `starts_at` และ `ends_at` เป็น `Date` ทั้งคู่ (`instanceof Date` แบบ `AdminWhtExportParams`/XP-N27
    หรือ option `when` ของ zod 4 — ผลเท่ากัน); `starts_at` `null`/ไม่ส่ง → ไม่เทียบ (กฎข้อ 61a เดิม); ข้อความ/path ของ issue ช่วงวันที่คงเดิม

### Acceptance criteria (GB-N9)
- ☑ AC-470 (GB-N9 (ก), กฎข้อ 62) unit `src/api/admin/group-buy/__tests__/validators.unit.spec.ts` (เพิ่ม — `safeParse` ตรง, body ฐานจาก fixture เดิมของไฟล์):
  `starts_at: "abc"` + `ends_at` ISO ถูก → `success = false`, ทุก issue มี `path[0] = "starts_at"` และไม่มี issue ข้อความ "ends_at must be after starts_at" (**ล้มบน develop**);
  `ends_at: "abc"` + `starts_at` ถูก → issue เฉพาะ `ends_at` ที่เป็น error รูปแบบวันเวลา ไม่มีข้อความช่วงวันที่ (**ล้มบน develop**); `starts_at: null` + `ends_at: "abc"` → issue เฉพาะ `ends_at`;
  กันถอย: ค่าถูกทั้งคู่แต่ `ends_at` ≤ `starts_at` → issue ช่วงวันที่ที่ path `ends_at` ข้อความเดิม; ค่าถูกและเรียงถูก และ `starts_at: null`/ไม่ส่ง → `success = true`;
  AC-406 (integration `group-buy-campaigns.spec.ts`) และ `group-buy-form.unit.spec.ts` ผ่านโดยไม่แก้ค่าที่คาด
- ☑ AC-471 (GB-N9 (ข), ล็อกพฤติกรรม — เขียวบน develop) unit ไฟล์เดียวกัน: แต่ละ `application_method` = ไม่ส่ง, `null`, `"x"`, `{}`, ต้นแบบถูกแต่ `max_quantity: "2"`
  (พร้อม `max_units_per_person: 5`) → `safeParse` ไม่ throw, `success = false`, มี issue ที่ `path[0] = "application_method"` และไม่มี issue ข้อความ `MAX_UNITS_MESSAGE`;
  `application_method.target_type: "order"` (refine ลูกล้ม — continue) + `max_quantity: 2` + `max_units_per_person: 5` → ไม่ throw และมีทั้ง issue `target_type` และ `MAX_UNITS_MESSAGE` ที่ `max_units_per_person`
  (ล็อกว่า refine รันกับ object ที่ parse ชนิดผ่านแล้ว); integration `group-buy-campaigns.spec.ts` (เพิ่ม): `POST /admin/group-buy/campaigns` ไม่มี `application_method` และ `application_method: null`
  → **400** `invalid_data` (ไม่ใช่ 500) และ `count` ของ `GET /admin/group-buy/campaigns` เท่าเดิม

### Test plan (GB-N9)
| ระดับ | AC |
|---|---|
| unit (`src/api/admin/group-buy/__tests__/validators.unit.spec.ts`) | AC-470, AC-471 (unit) |
| integration http (`group-buy-campaigns.spec.ts`) | AC-471 (400 ไม่ใช่ 500) + AC-406 เดิมผ่าน |
| e2e | ไม่มี (ไม่แก้ฟอร์ม admin) |

### Tasks (GB-N9)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| GB-N9 | ☑ #960 refine ช่วงวันที่ของ `AdminCreateGroupBuyCampaign` เทียบเฉพาะเมื่อเป็น `Date` ทั้งคู่ (กฎข้อ 62) + unit/integration ล็อก refine กฎข้อ 46 เมื่อ `application_method` ผิด | `src/api/admin/group-buy/validators.ts` (refine บรรทัด 53 + comment), `src/api/admin/group-buy/__tests__/validators.unit.spec.ts`, `integration-tests/http/group-buy-campaigns.spec.ts` | S (~3 LOC + ~90 test) | AC-470, AC-471 | — (base `develop`) | — | `group-buy-campaigns.spec.ts` อยู่ในกลุ่ม XP-N32b บน `feature/xendit-payout` (ติดตั้ง helper แค่ import + `beforeAll`) — ตอน merge feature → develop เก็บทั้งสองฝั่ง |

### Open questions (GB-N9)
none

## Follow-up r73 — คำสั่งซื้อกลุ่มที่จ่ายแล้วแสดงซ้ำในหน้า orders (2026-12-25 — owner เลือก "อยู่ในรายการปกติ")
Status: done (☑ GB-N10 #1079 — ปิด r73 2026-12-25) · ตรวจบน develop `c6176bdb` · ต่อจากกฎข้อ 62 · AC-579–580 (566–575 = spec 01, 576 = spec 09, 577–578 = spec 06; 520–531 = feature)
Goal (owner's words — ผ่าน session หลัก): ออเดอร์กลุ่มที่จ่ายแล้วแสดงซ้ำ → ให้อยู่ในรายการปกติ (ส่วนซื้อกลุ่มเหลือเฉพาะที่ยังรอผล/รอจ่าย) + ป้าย "ซื้อกลุ่ม" ในการ์ดของรายการปกติ
Out of scope: GB-8 (`GET /store/customers/me/group-buy/memberships`) ฝั่ง backend — กรองที่ storefront · หน้า order detail

### สิ่งที่พบจากโค้ด (`c6176bdb`, path ใต้ `apps/`)
- หน้า `storefront/src/app/[countryCode]/(main)/account/@dashboard/orders/page.tsx:64-73` แสดง `AccountGroupOrders` (ทุก membership จาก GB-8 รวม `paid`) แล้วต่อด้วย `OrderOverview` (order ปกติ) →
  membership `paid` ที่แปลงเป็น order แล้ว (`is_draft_order === false` — `lib/util/group-buy-orders.ts:61-63`) ขึ้นทั้งสองส่วน
- order ของกลุ่มมี `metadata.group_buy_group_id` + `metadata.group_buy_membership_id` ตั้งแต่สร้าง draft order (`backend/src/workflows/group-buy/join-group.ts:360-362`) และ convert ไม่สร้าง order ใหม่ →
  `metadata` อยู่ใน default fields ของ list (`@medusajs/medusa` `api/store/orders/query-config.js:14`) → รู้ว่ามาจากกลุ่มได้จาก response เดิม **ไม่มี query เพิ่ม/N+1**
- `showOrdersEmptyState` (`group-buy-orders.ts:73-76`, กฎข้อ 32e) ใช้ membership ทั้งหมด; ส่วนกลุ่มอยู่เฉพาะหน้า 1 (spec 01 กฎข้อ 136a, `orders/page.tsx:37-41`)

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| order ของกลุ่มในรายการปกติ | `GET /store/orders` (+ `metadata` default) | use as-is |
| ป้าย | shadcn `Badge` (มีแล้ว) | use as-is |

### Data model / Workflows / API routes
none

### Business rules (r73 — spec 04)
63. (GB-N10) หน้า `/<cc>/account/orders`:
    (a) `AccountGroupOrders` ไม่แสดง membership ที่ `groupBuyMembershipView(...).kind === "paid"` **และ** `orderDetails === true` (แปลงเป็น order ปกติแล้ว — อยู่ในรายการปกติ) ผ่าน helper pure ใน `group-buy-orders.ts`
        (เช่น `visibleGroupMemberships`); `paid` ที่ order ยังเป็น draft (แปลงไม่สำเร็จ — ไม่อยู่ใน `/store/orders`) ยังแสดง; รอกลุ่ม/รอจ่าย/หมดเวลา/กำลังยืนยัน/ยกเลิก แสดงตามเดิม (ตาม Q-R73-3)
    (b) กรองแล้วไม่เหลือ → ไม่ render ส่วน `group-orders` (แบบ `memberships.length === 0` เดิม); `group-orders-truncated` ใช้เงื่อนไขเดิม (`count > memberships.length` ของ GB-8 ก่อนกรอง) แต่ข้อความไม่อ้างจำนวนที่แสดง:
        "แสดงเฉพาะ {GROUP_BUY_MEMBERSHIPS_LIMIT} รายการล่าสุดของการซื้อกลุ่ม"
    (c) `showOrdersEmptyState` คงใช้ membership **ก่อนกรอง** (กฎข้อ 32e — membership `paid` มี order ปกติอยู่แล้วจึงไม่ทำให้ empty state ผิด) — ไม่แก้; ส่วนกลุ่มยังอยู่เฉพาะหน้า 1 (spec 01 กฎข้อ 136a)
    (d) `order-card` ของ order ที่ `metadata.group_buy_membership_id` เป็น string ไม่ว่าง → `Badge` testid `order-card-group-buy` ข้อความ "ซื้อกลุ่ม" (variant `outline`) ข้างเลข order — ทุกหน้าของรายการ;
        ไม่มีค่า/ไม่ใช่ string → ไม่แสดง; badge สถานะของ CORE-N20 (`order-card-status`) ยังแสดง

### Acceptance criteria (r73 — spec 04)
- ☑ AC-579 (GB-N10, กฎ 63 a–c) unit `lib/util/group-buy-orders.test.ts` (ต่อ): `visibleGroupMemberships` ตัด `paid` + order ไม่ใช่ draft, คง `paid` + draft, คง joined/awaiting_payment/cancelled;
  `showOrdersEmptyState` test เดิมผ่านโดยไม่แก้; render `AccountGroupOrders` ที่มีแต่ `paid` แปลงแล้ว → ไม่มี `group-orders` (ล้มบน develop)
- ☑ AC-580 (GB-N10, กฎ 63 a, d) e2e `e2e/gb-n10-paid-group-order-once.spec.ts` (helper group buy เดิม — กลุ่มสำเร็จ + จ่ายด้วย provider ทดสอบแบบ e2e เดิมของ GB-22/GB-34): `/th/account/orders` →
  `group-order-card` ของ order นั้น count 0 และ `order-card` ที่ `order-display-id` ตรงกัน count 1 มี `order-card-group-buy` = "ซื้อกลุ่ม" (ล้มบน develop — 2 ที่/ไม่มีป้าย); order ปกติไม่มี `order-card-group-buy`;
  สมาชิกอีกคนที่ยังรอจ่ายเห็น `group-order-card` ตามเดิม; e2e เดิมที่**จะล้มแน่นอน**: `e2e/group-buy-account-orders.spec.ts:190-213` (คาดแถว `paid` + `group-order-details-link` ใน `group-orders`)
  → ย้ายไปตรวจ `order-card` + `order-card-group-buy`; e2e อื่นที่อ้าง `group-order-card`/`group-order-details-link` (grep — เช่น selector ใน `e2e/sfui-19-button-size.spec.ts:78`) ปรับ/ผ่าน
- หมายเหตุ GB-N10: หลังกฎ 63a ลิงก์ `group-order-details-link` (แสดงเฉพาะ `paid` + `orderDetails`) ไม่มีทาง render → ลบ branch นั้นออกจาก `account-group-orders/index.tsx` พร้อม testid ใน
  `e2e/support/sfui-baseline.json:222` และ selector ของ `sfui-19-button-size.spec.ts:78` (ไม่ทิ้ง dead code); `sfui-baseline.json` เป็นไฟล์ร่วมกับ CORE-N21/PAY-N11 → ตัวหลัง sync

### Test plan / Tasks (r73 — spec 04)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| GB-N10 | ☑ #1079 ซ่อน membership ที่จ่ายและแปลงแล้วจากส่วนซื้อกลุ่ม + ป้าย "ซื้อกลุ่ม" ใน `order-card` (กฎข้อ 63) | `lib/util/group-buy-orders.ts`, `modules/group-buy/components/account-group-orders/index.tsx`, `modules/account/components/order-card/index.tsx`, `e2e/group-buy-account-orders.spec.ts`, `e2e/sfui-19-button-size.spec.ts`, `e2e/support/sfui-baseline.json`, unit + e2e ใหม่ | ~40 + ~150 test | AC-579–580 | PR เอกสาร r73, **CORE-N20** (`order-card/index.tsx` ร่วม) | ✓ (390/1280) |

closure `refund_email`: `src/lib/*` → CI รัน pay-19 · × feature: ไม่แตะ · evidence `docs/evidence/r73/GB-N10/`

### Open questions (r73 — spec 04)
- **Q-R73-3** (GB-N10) owner บอก "ให้เหลือเฉพาะที่ยังรอผลหรือรอจ่าย" — แถวที่**ยกเลิก**/หมดเวลา (ไม่มี order ในรายการปกติ เพราะ draft order ไม่ถูกแปลง) จะแสดงไหม:
  (ก) **[แนะนำ]** แสดงตามเดิม — เป็นที่เดียวที่ลูกค้าเห็นว่ากลุ่มยกเลิก/หมดเวลาและข้อความคืนเงิน (`group-order-refund-notice`) ; ซ่อนเฉพาะ `paid` ที่แปลงแล้ว (ซ้ำจริง) ·
  (ข) ซ่อนด้วย — ส่วนกลุ่มเหลือเฉพาะรอกลุ่ม/รอจ่าย/กำลังยืนยัน; ลูกค้าดูผลยกเลิกได้จากอีเมลเท่านั้น
  **owner ตอบ 2026-12-25 = (ก)** แสดงตามเดิม

## Follow-up r73 — แถวคำสั่งซื้อแบบกลุ่มแสดงชื่อและรูปสินค้า (2026-12-25 — owner อนุมัติ)
Status: done (☑ GB-N11 #1084 — ปิด r73 2026-12-25; owner อนุมัติ 2026-12-25 — Q-R73-4 = ก, ADR-016 ภาคผนวก accepted) · ตรวจบน develop `9179c3e4` · ต่อจากกฎข้อ 63 · AC-586–587 (584–585, 588–589 = spec 01 CORE-N27/N28)
Goal (owner's words — ผ่าน session หลัก): แถวในส่วน "คำสั่งซื้อแบบกลุ่ม" ไม่มีชื่อหรือรูปสินค้า (มีแค่ชื่อแคมเปญ เช่น `GB-7a2 1798157942627`) → แสดงชื่อสินค้าและรูปเล็กของแต่ละแถว ให้สม่ำเสมอกับการ์ดคำสั่งซื้อปกติ
Out of scope: หน้าชำระเงิน `/account/orders/:id/pay` และ route รายตัว (`group-buy/orders/:order_id` คืน items อยู่แล้ว) · หน้ากลุ่ม `/g/*` · เปลี่ยนชื่อแคมเปญ

### สิ่งที่พบจากโค้ด (`9179c3e4`, path ใต้ `apps/`)
- `backend/src/api/store/customers/me/group-buy/memberships/route.ts:13-36` ขอ `order.*` เฉพาะ id/display_id/status/is_draft_order/currency_code/total/payment_collections และ `:63-81` map เป็น allow-list
  (ADR-016 ข้อ 3 + ภาคผนวก 2026-11-21) → **ไม่มี items** ใน response; ชื่อที่แถวแสดงคือ `campaign.name` (`account-group-orders/index.tsx:70-72`)
- draft order ของกลุ่มมี line item พร้อมชื่อและรูป: `join-group.ts:333-350` สร้างด้วย `createOrderWorkflow` จาก `variant_id`; `prepareLineItemData` ของ `@medusajs/core-flows` 2.23.1
  (`dist/cart/utils/prepare-line-item-data.js:32-36`) ตั้ง `title` = `product.title`, `thumbnail` = `variant.thumbnail ?? product.thumbnail` (snapshot ตอน join) — แคมเปญ/สินค้าที่ไม่มีรูป → `null`
- route รายตัวคืน `items[].title/thumbnail/quantity` อยู่แล้ว (`integration-tests/http/group-buy-store-memberships.spec.ts:390-404`) — การเพิ่มในรายการจึงไม่ใช่ข้อมูลใหม่ของผู้เรียก
- `query.graph` ของ membership → `order.items.*` resolve relation ใน call เดียวกัน (Query รวม relation ข้าม link เป็นชุดเดียว ไม่ยิงต่อแถว) → **ไม่มี N+1**; ไม่ต้องยิง `/store/products`
- integration ที่จะล้มเมื่อเพิ่ม key: `group-buy-store-memberships.spec.ts:220-229` (allow-list ของ `order` ตรงตัว) → ปรับตามกฎ 64a

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ชื่อ/รูปสินค้าของ draft order | line item ของ Order module (`title`, `thumbnail` จาก `prepareLineItemData`) + Query relation `order.items` | use as-is — เพิ่ม field ใน route ของเรา (GB-8) |
| แสดงแถวสินค้า | `OrderItemsPreview` ของ CORE-N27 (shadcn `Item` + `Thumbnail` เดิม) | use as-is (ผู้ใช้ที่ 2) |

### Data model / Workflows
none

### API routes (r73 — GB-N11)
`GET /store/customers/me/group-buy/memberships` (GB-8, auth customer เดิม): `memberships[].order` เพิ่ม `items: { id, title, thumbnail, quantity }[]` (allow-list — ADR-016 ภาคผนวก 2026-12-25 accepted) ไม่เปลี่ยน key อื่น

### Business rules (r73 — GB-N11)
64. (GB-N11) แถว `group-order-card` แสดงสินค้าของ draft order:
    (a) route GB-8 เพิ่ม `order.items.id`, `order.items.title`, `order.items.thumbnail`, `order.items.quantity` ใน `FIELDS` ของ `query.graph` เดิม (call เดียว — ห้าม query ต่อแถว) และ map เฉพาะ 4 key นี้
        (`items: (order.items ?? []).filter(Boolean).map(...)`) — ไม่คืน field อื่นของ line item (ราคา/tax/adjustment/metadata); `Cache-Control` เดิม; membership ที่ `order` null → `order: null` เดิม
    (b) storefront type `GroupBuyMembership.order` (`lib/util/group-buy-orders.ts:17-26`) เพิ่ม `items?: { id: string; title: string; thumbnail: string | null; quantity: number }[]` (optional — fixture เดิมไม่ต้องแก้)
    (c) `GroupOrderRow` (`account-group-orders/index.tsx:61-117`) render `OrderItemsPreview` ของ CORE-N27 (กฎ 207 spec 01) ด้วย `m.order.items` **ระหว่าง**แถวหัว (ชื่อแคมเปญ + สถานะ) กับแถว meta (`คำสั่งซื้อ #…`/`เข้าร่วมเมื่อ`/`N ชิ้น`/ยอด)
        — testid ภายในเดียวกับการ์ดปกติ (`order-items-preview`, `order-item`, `order-item-thumbnail` 64px, `item-title`, `item-quantity`, `order-card-more-count`) หาโดย scope ใน `group-order-card`;
        ไม่มี items/`order` null → ไม่ render ส่วนนี้ (แถวเดิม)
    (d) ชื่อแคมเปญ `group-order-campaign` คงตำแหน่ง/ตัวอักษรเดิม (sfui-9e AC-21 `:55-67` ยังผ่าน — ตาม Q-R73-4 (ก)); สถานะ/ปุ่มชำระ/ออกจากกลุ่ม/ข้อความคืนเงิน ไม่เปลี่ยน; กฎ 63 ไม่เปลี่ยน

### Acceptance criteria (r73 — GB-N11)
- ☑ AC-586 (GB-N11, กฎ 64 a) integration `integration-tests/http/group-buy-store-memberships.spec.ts` (ต่อ): ทุกแถวมี `order.items` ยาว 1, `Object.keys(item).sort()` = `["id","quantity","thumbnail","title"]`,
  `title` = ชื่อสินค้าของ variant แคมเปญ, `quantity` = `units`; สินค้าที่ตั้ง `thumbnail` ก่อน join → `thumbnail` = URL นั้น (ไม่มี → `null`); test allow-list GB-22 (`:220-229`) เปลี่ยนเป็น
  `[...เดิม, "items"]` (ล้มบน develop — ไม่มี `items`); test อื่นในไฟล์ผ่าน
- ☑ AC-587 (GB-N11, กฎ 64 b–d) unit `lib/util/group-buy-orders.test.ts` (ต่อ): render `AccountGroupOrders` ที่ membership มี `order.items` 1 รายการ → ใน `group-order-card` มี `order-items-preview` + `item-title` = ชื่อ;
  (ล้มบน develop) · `order: null` หรือไม่มี `items` → ไม่มี `order-items-preview` และ `group-order-campaign` ยังอยู่ (regression — เคสนี้ผ่านบน develop อยู่แล้ว
  เคสที่พิสูจน์ AC คือ "มี items" — แก้ถ้อยคำตอนปิด r73 ตาม nit review #1084); e2e `e2e/gb-n11-group-order-product.spec.ts`
  (`evidenceTarget` `{ feature: "r73", taskId: "GB-N11" }`; สินค้าของ test เองที่มี `thumbnail` — ขยาย `stockedProduct` (`e2e/support/group-buy.ts:311`) ด้วย option `thumbnail` แล้ว `groupBuyOrder(request, false, handle)`):
  `/th/account/orders` ที่ **390×844 และ 1280×800** → แถวของ order นั้นมี `item-title` = ชื่อสินค้า, `order-item-thumbnail` กว้าง = สูง = 64 (±0.5) มี `img`, 390 ไม่ล้นจอ (`scrollWidth ≤ innerWidth`);
  ลบสินค้าใน `finally` (`deleteAllThenExpectOk`); e2e เดิมที่อ้าง `group-order-card`/`group-orders` ผ่าน (grep — อย่างน้อย `group-buy-account-orders`, `group-buy-ui-polish`, `gb-n10-paid-group-order-once`,
  `sfui-9e-font`, `core-78-orders-page-cleanup`, `sfui-19-button-size`)

### Non-functional
ไม่มี request เพิ่ม (field เพิ่มใน `query.graph` เดิม — payload เพิ่ม ~4 field × ≤ 50 แถว ตาม `GROUP_BUY_MEMBERSHIPS_LIMIT`); route อ่านอย่างเดียว ไม่ต้องกันกดซ้ำ

### Test plan (r73 — GB-N11)
| ระดับ | AC |
|---|---|
| integration http | AC-586 |
| unit (Vitest) | AC-587 (render) |
| e2e prod build | AC-587 |

qa (owner ขอภาพก่อน/หลัง): `docs/evidence/r73/GB-N11/` — `before-group-orders-390.png`, `before-group-orders-1280.png` (develop — แถวมีแต่ชื่อแคมเปญ), `after-group-orders-390.png`, `after-group-orders-1280.png`
(ส่วน `group-orders` ของลูกค้าที่รอกลุ่ม/รอจ่าย) — ≤ 5 รูป, PNG ≤ 300KB; รัน `test:e2e:unit evidence-budget` ก่อน push

### Tasks (r73 — GB-N11)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| GB-N11 | ☑ #1084 GB-8 คืน `order.items` (id/title/thumbnail/quantity) + แถวซื้อกลุ่มแสดงชื่อ/รูปสินค้าด้วย `OrderItemsPreview` (กฎ 64) | `backend/src/api/store/customers/me/group-buy/memberships/route.ts`, `integration-tests/http/group-buy-store-memberships.spec.ts`, `storefront/src/lib/util/group-buy-orders.ts` (+ test), `modules/group-buy/components/account-group-orders/index.tsx`, `e2e/support/group-buy.ts` (`stockedProduct` option), e2e ใหม่ | ~30 + ~170 test | AC-586–587 | PR เอกสาร r73 นี้, **CORE-N27** (`OrderItemsPreview`) | ✓ (390/1280 ก่อน/หลัง) |

closure: แตะ backend + `src/lib/*` storefront → CI รัน `backend-tests` + pay-19 · × feature: ไม่แตะ · evidence `docs/evidence/r73/GB-N11/`

### Open questions (r73 — GB-N11)
- **Q-R73-4** (GB-N11) ชื่อแคมเปญ (`group-order-campaign`) ยังแสดงไหมเมื่อมีชื่อสินค้าแล้ว:
  (ก) **[แนะนำ]** คงไว้เป็นหัวแถวเหมือนเดิม + ชื่อ/รูปสินค้าใต้หัว — ชื่อแคมเปญที่ร้านตั้ง (เช่น "ซื้อ 3 ลด 20%") บอกเงื่อนไขกลุ่ม; ไม่กระทบ e2e ตัวอักษรเดิม (sfui-9e) ·
  (ข) แทนชื่อแคมเปญด้วยชื่อสินค้า — แถวสั้นลง 1 บรรทัด แต่เสียข้อมูลแคมเปญ และต้องแก้ sfui-9e/baseline testid `group-order-campaign` (spec 09 ข้อยกเว้น AC-5)
  **owner ตอบ 2026-12-25 = (ก)** คงชื่อแคมเปญเป็นหัวแถว + ชื่อ/รูปสินค้าใต้หัว

## Follow-up r74 — ราคาซื้อแบบกลุ่มบนการ์ดสินค้า (owner 2026-12-25)
Status: done (☑ GB-N12 #1105, GB-N13 #1112, GB-N14 #1089, GB-N15 #1110 — ปิด r74 2026-12-26; เอกสาร #1085, #1088) · (owner ตอบ Q-R74-1 = ค, Q-R74-2 = ก, Q-R74-3 = ก แล้ว 2026-12-25; Q-R74-4 มีเงื่อนไข — ไม่ block) · ตรวจบน develop `a594972b` · ต่อจากกฎข้อ 64 → กฎ 65–68 · AC-592–601 (590–591 = spec 03 FS-N3, 602–603 = spec 03 FS-N4, 604–605 = spec 03 FS-N5) · แก้ตามคำตัดสินที่สองของ owner 2026-12-25 (สิทธิ์แฟลชหมด → ป้ายกลุ่มได้)
Goal (owner's words): การ์ดสินค้าแสดงราคาซื้อแบบกลุ่มของสินค้าที่มีแคมเปญ group buy ที่ active — ตัวอย่าง ฿590 ลด 10% เป้าหมาย 5 คน:
ป้ายมุมซ้ายบนของรูป ไอคอนกลุ่มคน + "ซื้อแบบกลุ่ม -10%" (จำนวนเงิน: "ซื้อแบบกลุ่ม -฿50") พื้น #FFC83D ตัวอักษร #221A1B บรรทัดเดียว · ราคา ฿531 ตัวหนาสีข้อความปกติ (ไม่ใช่สีแดง)
ตามด้วย ฿590 ขีดฆ่าสีเทา · บรรทัดล่างตัวเล็กสีเทา "เมื่อครบ 5 คน" (people = คน, orders = คำสั่งซื้อ, units = ชิ้น) · ใช้กับ หมวดหมู่ คอลเลกชัน ค้นหา แถวสินค้าหน้าแรก
สินค้าที่เกี่ยวข้อง และหน้า `/store` (task แยก — Q1) · กติกา owner ข้อ 1–10 + Q1–Q4 (2026-12-25) อยู่ในกฎ 65–68 ·
**คำตัดสินที่สอง (owner 2026-12-25 หลังดูภาพ qa FS-N3 #1086): กติกาข้อ 2 เปลี่ยนเป็น "แฟลชชนะเฉพาะตอนที่ยังมีราคาแฟลชให้ซื้อ (ไม่ sold_out)"** — สิทธิ์แฟลชหมดแล้ว
การ์ดแสดงราคาปกติ (spec 03 กฎข้อ 56 — FS-N4) และแสดงป้ายซื้อแบบกลุ่มได้ถ้ามีแคมเปญที่ผ่านเงื่อนไข เพราะลูกค้าซื้อราคาแฟลชไม่ได้แล้วและราคากลุ่มคิดจากราคาปกติจริง (กฎข้อ 7b)
Out of scope: backend/API/วิธีคิดเงินจริง (กติกา 1) · นับถอยหลัง/ความคืบหน้า/ปุ่มบนการ์ด (กติกา 9) · คำว่า "ซื้อกลุ่ม" ที่อื่น (กติกา 10, Q2) · ตรวจ pool เต็ม (`max_people_per_group`)
บนการ์ด · ซ่อนป้ายเองเมื่อเลย `ends_at` ขณะเปิดหน้าค้าง · หน้า PDP/หน้ากลุ่ม `/g/*`

### สิ่งที่พบจากโค้ด (`a594972b`, path ใต้ `apps/`)
- `GET /store/group-buy/campaigns/active` (`backend/src/api/store/group-buy/campaigns/active/route.ts`): สาธารณะ; กรองยังไม่เริ่ม/เลย `ends_at` (`isCampaignLive` `:34-36`), ตัด `product_id = null`,
  เรียง `ends_at` ASC, ตัดที่ 50 (`:37-41`); แต่ละรายการมี `group_mode` (`"pool" | "team" | "both"` — `public-campaign.ts:88`), `target_type`, `target_value`, `discount { type, value, currency_code }`
  (percentage → `currency_code: null` — `:35-44`) และ **`pool_groups`** = เฉพาะ pool ที่ `status = open` และ `ends_at > now` ของ backend (`route.ts:47-56`) — team ไม่อยู่ในรายการ
- storefront: `listActiveGroupBuyCampaigns()` (`storefront/src/lib/data/group-buy.ts:87-95`) revalidate 60 (ADR-017 — ค้างได้ ~90 วินาที), ล้ม → `[]`; type `ActiveGroupBuyCampaign`
  (`lib/util/home-campaigns.ts:9`); `groupDiscountedAmount()` (`:24-32`) คืน null เมื่อไม่มีส่วนลด, `value ≤ 0`, fixed คนละสกุลเงิน; `groupJoinable()` (`lib/util/group-page.ts:91`);
  ตาราง `PROGRESS` (`group-page.ts:44-48`) ไม่ export; `groupDiscountValue()` ให้ "฿50.00 ต่อชิ้น" (ใช้กับป้ายไม่ได้); `convertToLocale` THB จำนวนเต็มไม่มีทศนิยม (`money.ts:14-31` → "฿50", "฿531")
- การ์ด: `ProductPreview` (server, `modules/products/components/product-preview/index.tsx`) — ราคา `cheapestPrice` (`getProductPrice`), 3 ทาง: `flashPrice` (PLP/search ฝั่ง server), `liveFlash`
  (rail หน้าแรก ฝั่ง client), ไม่มีแฟลช (สินค้าที่เกี่ยวข้อง — FS-N3 แก้); `/store` ใช้ `StoreHits` (client, ราคา `HitPrice` จาก `min_price_<cur>` ของ index — ช่วงราคาเมื่อ min < max)
- Badge ของ shadcn (`src/components/ui/badge.tsx`) มี `whitespace-nowrap` + `overflow-hidden` + `[&>svg]:size-3` อยู่แล้ว; spec 09 กฎ 7 ห้าม hex ใน className → เพิ่ม token ใน `@theme` (แบบ `--color-line` LINE-6a)
- **e2e helper ของ group buy ใช้สินค้า seed `t-shirt`** (`e2e/support/group-buy.ts` `teamGroup`/`poolGroup` — แคมเปญ active 48 ชม. ไม่ถูกปิดหลัง test) → หลัง r74 การ์ด `t-shirt` บน PLP/`/store`/search
  มีป้ายกลุ่มได้ใน shard ที่รัน test เหล่านั้นก่อน — e2e ที่อ่าน `price` ของการ์ดแรก/นับ `price` (`store-thb-price`, `sfui-5b-catalog`, `sfui-6-parity`) ต้องรองรับ (กฎ 65j)

### What Medusa already gives us (r74)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| แคมเปญ + ส่วนลด + pool ที่เปิด | ของเรา: GB-11 `/store/group-buy/campaigns/active` (ส่วนลดอ่านจากต้นแบบใน Promotion module — ADR-011) | use as-is — ไม่แก้ backend (กติกา 1) |
| ราคาสินค้าบนการ์ด | Medusa `GET /store/products` `calculated_price` → `getProductPrice().cheapestPrice` (starter) · `/store`: search index `min_price` | use as-is (กติกา 5) |
| ราคาหลังส่วนลดจริง | Promotion module ใน draft order ตอน join (กฎข้อ 5) | ไม่ใช้บนการ์ด — การ์ดคำนวณเพื่อแสดงผล (`groupDiscountedAmount` เดิม) |
| สถานะแฟลชของการ์ด | ของเรา: FS-N3 + FS-N4 + FS-N5 (spec 03 กฎ 55–57) | use as-is |
| ป้าย/ไอคอน | shadcn `Badge` (มีแล้วใน `src/components/ui/`) + `lucide-react` `Users` | use as-is (ไม่แก้ไฟล์ `ui/` — spec 09 กฎ 2–3) |
| สี #FFC83D / #221A1B | Tailwind v4 `@theme` | extend — token ใหม่ 2 ตัว |

### Data model / Workflows / API routes
none (storefront เท่านั้น)

### Admin UI / Storefront pages
Admin: none · Storefront: การ์ด `ProductPreview` ของ หมวดหมู่/คอลเลกชัน/หน้าแคมเปญแฟลช (`PaginatedProducts`), `/search`, rail หน้าแรก, สินค้าที่เกี่ยวข้อง (PDP) · การ์ดใน `StoreHits` (`/store`) ·
การ์ด `group-campaign-card` บนหน้าแรก (Q4)

### Business rules (r74)
65. (GB-N12 — ตัวคำนวณ/การแสดงผลร่วม + หน้า server) ราคาซื้อแบบกลุ่มบนการ์ด **เป็นราคาแสดงผลเท่านั้น**:
    (a) pure helper ใหม่ `src/lib/util/card-group-price.ts` (ไม่มี I/O): `groupCampaignsByProduct(campaigns): Map<product_id, ActiveGroupBuyCampaign[]>` (คงลำดับของ API) และ
        `cardGroupPrice({ campaigns, amount, currencyCode, flashAbsent, now }) → { campaignId, badge, amount, original, currencyCode, target } | null`
        โดย `flashAbsent: boolean` = ผล "ยืนยันว่าไม่มีราคาแฟลชให้ซื้อ" ที่ผู้เรียกได้จาก `flashPriceAbsent(state, productId)` ของ spec 03 กฎ 55b (PLP/search/หน้า static/หน้าแรก)
        หรือจากกฎ 55f (`/store`) — `cardGroupPrice` **ไม่ตรวจข้อมูลแฟลชเอง** (เงื่อนไข ready/มีราคาแฟลช/สิทธิ์หมดอยู่ใน helper ของ spec 03 ที่เดียว)
    (b) ลำดับการตัดสิน (ทุกหน้าใช้ helper นี้ — ห้ามเขียนเงื่อนไขซ้ำในหน้า):
        (1)–(2) `flashAbsent = false` → null — ครอบทั้งข้อมูลแฟลชยังไม่มา/ล้ม/บางชุดล้ม และสินค้า**มีราคาแฟลชที่ยังซื้อได้** (แฟลชชนะ — กติกา 2 ฉบับคำตัดสินที่สอง);
        สินค้าที่แคมเปญแฟลช sold out = `flashAbsent = true` (นิยามของ `flashPriceAbsent`) → ไปข้อ (3) ตามปกติ
        · (3) **(แก้โดยกฎ r75 ข้อ 75: ข้ามแคมเปญ `sold_out`)** ไล่ `campaigns` ตามลำดับ API แล้วใช้ **ตัวแรกที่ผ่านทุกข้อ**: `ends_at` มีค่าและ `Date.parse(ends_at) > now`; โหมดเข้าร่วมได้ — `team`/`both` ผ่านเสมอ, `pool` ผ่านเมื่อมี
        `pool_groups` อย่างน้อย 1 กลุ่มที่ `groupJoinable(g, now)` (Q3: ไม่มีกลุ่มเปิด → ไม่ผ่าน), ค่าอื่น → ไม่ผ่าน; `after = groupDiscountedAmount(amount, currencyCode, discount)` ไม่ null และ
        `0 < after < amount` · ไม่มีตัวผ่าน → null (สินค้าไม่มีแคมเปญ/`campaigns` ว่าง → null)
        — **"ตัวแรก" ของกติกา 7 = ตัวแรกในลำดับ API (`ends_at` เร็วสุด) ที่ผ่านทุกเงื่อนไขของข้อ (3)**: แคมเปญก่อนหน้าที่ไม่ผ่าน (หมดเวลาตามนาฬิกา client, pool ไม่มีกลุ่มเปิด,
        คำนวณราคาไม่ได้ เช่น fixed คนละสกุล) ถูก**ข้าม**ไปตัวถัดไป ไม่ใช่หยุดที่ตัวแรกแล้วไม่มีป้าย (planner เสนอ, session หลักเห็นด้วย 2026-12-25)
    (c) ข้อความ: `badge` = `ซื้อแบบกลุ่ม -<value>%` (percentage; ค่าตามที่ API ส่ง เช่น `10`, `12.5`) หรือ `ซื้อแบบกลุ่ม -<convertToLocale(value)>` (fixed → "-฿50", "-฿50.50");
        `target` = `เมื่อครบ <target_value> <หน่วย>` จากตาราง `GROUP_TARGET_UNIT` ที่ export ใหม่ใน `group-page.ts` (`people` คน, `orders` คำสั่งซื้อ, `units` ชิ้น) — `PROGRESS` ใช้ตารางนี้ (ผล `groupProgress` เท่าเดิม);
        คำว่า "ซื้อกลุ่ม" ที่อื่นไม่เปลี่ยน (Q2)
    (d) การแสดงผล — component presentational ใหม่ `src/modules/products/components/card-group-price/index.tsx` (ไม่มี hook; ใช้ได้ทั้ง server/client):
        - ป้าย `CardGroupBadge` = `Badge` ของ `@/components/ui/badge` + `<Users aria-hidden />` (lucide) + ข้อความ `badge`; className `absolute top-2 left-2 z-10 bg-group-buy text-group-buy-foreground`
          (ไม่เขียนทับ `whitespace-nowrap` ของ Badge) · testid **`group-price-badge`** + `data-campaign-id` · รูปของการ์ดห่อด้วย `<div className="relative">` (ป้ายอยู่ในลิงก์ของการ์ดเดิม)
        - token ใหม่ใน `@theme` ของ `src/styles/globals.css`: `--color-group-buy: #FFC83D`, `--color-group-buy-foreground: #221A1B` (comment อ้างกฎนี้)
        - ราคา (แทน `PreviewPrice` ในกล่องราคาเดิม): **`group-price`** = `convertToLocale(after)` `text-sm leading-[1.4rem] font-semibold text-foreground` + **`group-original-price`** =
          ราคาที่การ์ดแสดงอยู่เดิม (`cheapestPrice.calculated_price`) `line-through text-muted-foreground`; สินค้าที่มีราคา sale ของ price list → ราคากลุ่มคิดจากราคา sale
          (`calculated_price_number`) และขีดฆ่าราคา sale — ไม่แสดง `original-price` (ราคาก่อน sale) (Q-R74-2 = ก owner 2026-12-25)
        - **`group-price-target`** = `target` `text-xs leading-5 text-muted-foreground` เป็นบรรทัดใหม่เต็มความกว้าง (`basis-full`) ใต้แถวชื่อ/ราคา
        - ไม่มีนับถอยหลัง/ความคืบหน้า/ปุ่ม (กติกา 9); ไม่ใช้สีแดง/`text-destructive`/`text-primary` กับราคากลุ่ม; ข้อความไทยตรงในโค้ด (ADR-014)
    (e) `ProductPreview` prop ใหม่ `groupCampaigns?: ActiveGroupBuyCampaign[]` (แคมเปญของสินค้านั้น — ผู้เรียกเลือกจาก `groupCampaignsByProduct`) และ `flashReady?: boolean`
        (**ไม่ส่ง = `false`** → ไม่มีป้าย — fail-safe); ทาง server (PLP/search — หน้า dynamic): `flashAbsent = flashPriceAbsent({ ready: flashReady ?? false, prices: flashPrice ? { [id]: flashPrice } : {} }, id)`
        (ห้ามใส่ key ที่ค่าเป็น `undefined` — `in` นับว่ามี; **ห้ามแทน helper ด้วย `flashReady && !flashPrice`** เพราะ entry สิทธิ์หมด `{ sold_out: true, price }` มีค่าแต่นับว่าไม่มีราคาแฟลช — spec 03 กฎ 55b, 57a) แล้วเรียก `cardGroupPrice` **ครั้งเดียวต่อการ์ด** ด้วย `Date.now()` ตอน render และส่งผลเดียวกันให้ป้าย/ราคา/เป้าหมาย; ไม่ส่ง `groupCampaigns` → การ์ดเหมือนเดิมทุกอย่าง
    (f) หน้า: `PaginatedProducts` (หมวดหมู่ คอลเลกชัน และหน้า "ดูทั้งหมด" ของแคมเปญแฟลช — **ข้อยกเว้น**: `PaginatedProducts` ที่ได้ prop `flashCampaignId` (หน้า "ดูทั้งหมด" — spec 03 กฎข้อ 57f) **ไม่เรียก `listActiveGroupBuyCampaigns`
        และไม่ส่ง `groupCampaigns`** → ไม่มีป้ายกลุ่มเลยแม้สิทธิ์แฟลชหมด เพราะหน้านี้ยังโชว์ราคาแฟลช (แบบจาง) ห้ามคู่ป้ายกลุ่ม — กติกาข้อ 2 · Q-R74-5 owner 2026-12-25;
        การ์ดแคมเปญแฟลชหน้าแรก (`flash-campaign-card`) ไม่ใช่ `ProductPreview` จึงไม่มีป้ายกลุ่มเช่นกัน) และ `/search` เรียก `listActiveGroupBuyCampaigns()`
        **ครั้งเดียวต่อ render** พร้อม `getCardFlashPrices` (`Promise.all`) — ห้ามดึงต่อการ์ด (กติกา 8); ล้ม → `[]` → การ์ดเดิม (กติกา 6);
        ทั้งสองหน้าส่งให้**ทุก** `ProductPreview`: `flashPrice={flash.prices[p.id]}` และ **`flashReady={flash.ready}`** ของ `CardFlashState` ที่ `getCardFlashPrices` คืน (spec 03 กฎ 55c) —
        API แฟลชล่มหรือล้มบางชุด (`ready = false`) → ไม่มีป้ายทุกการ์ดในหน้า
    (g) ข้อจำกัดของราคาแสดงผล (เทียบ spec 03 กฎข้อ 14): ราคาจริงคิดโดย Promotion module ใน draft order ตอน join — ค่าบนการ์ดอาจต่างเพราะ ปัดเศษ (`groupDiscountedAmount` ใช้ float
        แล้วปัดสตางค์ — ห้ามใช้กับยอดเงินจริง), fixed ในสกุลรวมภาษีที่ต้นแบบไม่ tax-inclusive, ต้นแบบที่ถูกแก้เป็น `allocation: across` (GB-12 กฎ 32c), ต้นแบบถูกแก้หลังกลุ่มเปิด
        (ADR-011 ข้อ 3 — กลุ่มเดิมใช้ส่วนลดเดิม), cache ของรายการแคมเปญ ≤ ~90 วินาที (ADR-017) และ variant ที่ลูกค้าเลือกอาจไม่ใช่ตัวถูกสุด — ยอมรับตามกติกา owner ข้อ 1
    (h) ป้าย 1 บรรทัดเสมอและอยู่ในกรอบรูปที่ 320/390/1280px; ถ้าที่ 320px ป้าย "-10%"/"-฿50" ไม่พอดีด้วยขนาด default ของ Badge → builder ลด inset/padding (`top-1 left-1`, `px-1.5`) ได้;
        ยังไม่พอ → หยุดและถาม (Q-R74-4) ห้ามตัดข้อความหรือให้ขึ้นบรรทัดใหม่
    (i) testid ใหม่ (`group-price-badge`, `group-price`, `group-original-price`, `group-price-target`, และ `related-products` ของ FS-N3) ลงทะเบียนใน `e2e/support/sfui-baseline.json` ถ้า static test
        ของรายการ testid ต้องการ (แบบ FS-44)
    (j) e2e เดิมที่อ่านราคาการ์ดของสินค้า seed ซึ่ง helper อื่นใส่แคมเปญกลุ่มไว้ (`t-shirt`) ต้องรองรับการ์ดแบบกลุ่ม — เลือกการ์ดที่ไม่มี `group-price-badge` หรือนับ `price` รวม `group-original-price`
        (แก้ test ไม่ใช่หน้า; **ไม่นับเป็น flaky**); รายการ: grep `product-wrapper` + `getByTestId("price")` ใน `e2e/` (อย่างน้อย `store-thb-price`, `sfui-5b-catalog`, `sfui-6-parity`)
66. (GB-N13 — หน้า static: rail หน้าแรก + สินค้าที่เกี่ยวข้อง) ตัดสินทั้งราคาและป้าย**ฝั่ง client** (กติกา 3) — **ไม่ครอบการ์ดแคมเปญแฟลชหน้าแรก** (`flash-campaign-products`
    ห้ามมีป้ายกลุ่ม — spec 03 กฎข้อ 57g, Q-R74-5):
    (a) `page.tsx` หน้าแรกส่ง `groupCampaigns` ที่ดึงแล้ว (`:62-65`) → `FeaturedProducts` → `ProductRail` (ไม่ดึงใหม่ — กติกา 8); `RelatedProducts` เรียก `listActiveGroupBuyCampaigns()` ครั้งเดียวต่อหน้า
    (b) ทาง `liveFlash`: client component ใหม่ `LiveCardGroup` (ไฟล์ `card-group-price/live.tsx`, `"use client"`) **ห่อทั้งเนื้อการ์ด** (ใน `product-wrapper`): รับรูป (`Thumbnail` ที่ render
        จาก server) และชื่อเป็น slot/children, รับ `productId`, `groupCampaigns`, `cheapestPrice` และ fallback ราคาเดิม; อ่าน `useCardFlashState().ready` + `useCardFlashPrice(productId)`
        (spec 03 กฎ 55d; เดิมอ้าง `useCardFlashReady()` ที่ลบแล้วใน FS-N9 — spec 03 กฎ 61) → `flashAbsent = flashPriceAbsent({ ready, prices: entry ? { [productId]: entry } : {} }, productId)` (แบบเดียวกับกฎ 65e) แล้วเรียก `cardGroupPrice` **ครั้งเดียวต่อ render ด้วย `Date.now()` ค่าเดียว** (ห้ามเรียก helper แยกที่ป้ายกับที่ราคา — กันผลไม่ตรงกันตรง `ends_at`)
        ณ ตอนข้อมูลแฟลชพร้อม (หน้าอาจค้าง ISR ~90 วินาที — ADR-017) แล้ววางป้ายในกรอบรูป ราคา และ `group-price-target` จากผลนั้น;
        HTML จาก server = การ์ดเดิม (ไม่มีป้าย, มี `price`) จนข้อมูลแฟลชพร้อม → ไม่มี hydration mismatch; มีราคาแฟลช → `CardFlashView` เดิม (ราคาแฟลช) ไม่มีป้ายกลุ่ม;
        สิทธิ์แฟลชหมด → ป้าย/ราคากลุ่มถ้ามีแคมเปญที่ผ่าน ไม่งั้นราคาปกติเฉยๆ (spec 03 กฎข้อ 56)
    (c) ไม่ประเมินซ้ำตามเวลา (ไม่มี interval) — ป้ายอยู่จนโหลดหน้าใหม่แม้เลย `ends_at` ระหว่างเปิดหน้า (ราคาจริงตัดสินที่ backend ตอน join)
67. (GB-N14 — Q4 + Q-R74-1 = ค owner 2026-12-25; แทนคำตัดสิน FS-45 ✕ ของ spec 03 รอบ 59) **ซ่อนการ์ด `group-campaign-card` ทั้งใบ** บนหน้าแรกเมื่อสินค้าของแคมเปญอยู่ในแฟลชเซล**ที่ยังมีราคาแฟลชให้ซื้อ** (ไม่ sold out — คำตัดสินที่สอง owner 2026-12-25) —
    เหตุผล (owner): เข้ากลุ่มแล้วส่วนลด `GB-*` ชนะ ส่วนลดแฟลชหลุด (กฎข้อ 7b, spec 03 กฎข้อ 6) ราคากลุ่มคิดจากราคาปกติ (฿1,000 แฟลช ฿800 กลุ่มลด 10% → เข้ากลุ่มจ่าย ฿900)
    การ์ดเดียวที่มีทั้งราคาแฟลชและเงื่อนไขกลุ่มจึงชวนเข้าใจว่าลดซ้อน:
    (a) `HomeCampaigns` เพิ่ม variant ของสินค้าในการ์ดกลุ่มทุกใบลงใน `variantIdsByProduct` ของ `CardFlashPricesProvider` เดิม (ยัง request เดียว; การ์ดแฟลชไม่เปลี่ยนเพราะ `campaignCardPrice` กรองตามแคมเปญ)
    (b) การ์ดกลุ่ม render **เฉพาะเมื่อ** `flashPriceAbsent(state, product_id)` (spec 03 กฎ 55b) — ไม่ render เมื่อ: สินค้า**มีราคาแฟลชที่ยังซื้อได้** (ไม่ sold out — แฟลชชนะตามกติกา 2
        ฉบับคำตัดสินที่สอง), ข้อมูลแฟลชยังไม่ `ready` หรือล้ม (กันการ์ดกระพริบ/โผล่ผิด — ยังต้องรอ ready ก่อน render เหมือนเดิม); **สิทธิ์แฟลชหมด (แคมเปญ sold out) → การ์ดกลุ่ม render**
        (คำตัดสินที่สองของ owner 2026-12-25 — แทนถ้อยคำเดิม "`{ sold_out: true }` ไม่ render"); แคมเปญที่ `product` เป็น null (ไม่ขายใน region) ไม่มีสินค้าให้ตรวจ → render ตามเดิม **(แก้โดยกฎ r75 ข้อ 78d: ไม่ render)**
        — ตัดสินฝั่ง client (หน้าแรก static — กติกา 3) ผ่าน client wrapper ใหม่ใน `modules/home/components/campaigns/`; `GroupCampaignCard` เองไม่เปลี่ยน (เนื้อหา/testid เดิม รวม `group-campaign-price`)
    (c) แฟลชจบ (ไม่อยู่ใน `/store/flash-sales/active` แล้ว) **หรือ sold out** → เปิดหน้าครั้งถัดไปการ์ดกลับมาเอง (ข้อมูลแฟลชอ่านสด no-store — spec 03 กฎข้อ 4; ไม่ประเมินซ้ำขณะเปิดหน้าค้าง)
    (d) กลุ่มที่เปิดอยู่ยังเข้าร่วมได้ทางลิงก์กลุ่ม `/<cc>/g/<token>` และหน้าสินค้าเหมือนเดิม — กฎนี้ซ่อนแค่การ์ดบนหน้าแรก ไม่แตะ backend/หน้ากลุ่ม
    (e) ส่วน `home-campaigns` ต้องไม่เหลือหัวข้อเปล่า: บน develop `HomeCampaigns` (`campaigns/index.tsx:33`) ตัดสินจาก `hasHomeCampaigns(flashSales, groupCampaigns)` ฝั่ง server แล้ว render
        `<section data-testid="home-campaigns">` + `<h2>` "แคมเปญที่กำลังจัด" + `<ul>` เสมอ → เมื่อ `flashSales` ว่างและการ์ดกลุ่มที่ render ได้ = 0 (ทุกใบถูกซ่อน **หรือ**ข้อมูลแฟลชยังไม่ ready)
        ต้อง**ไม่ render ทั้ง section** (ไม่มี `home-campaigns`/หัวข้อ); มีการ์ดแฟลช ≥ 1 ใบ → section render จาก server เหมือนเดิม (การ์ดกลุ่มเข้ามาทีหลังเมื่อ ready)
        — กรณีไม่มีแฟลชเลย section จึงโผล่หลังข้อมูลแฟลชพร้อม (เลื่อน layout ครั้งเดียว — ยอมรับ)
    (f) e2e ที่คาดว่าการ์ดกลุ่มต้องเห็น (`group-buy-home-campaigns`, `core-30-login-return`, `sfui-21e-action-errors`) รอผ่าน `toBeVisible`/`toPass` ตามเดิม; ถ้าสินค้าเดียวกัน (`t-shirt`) ถูก suite อื่นใส่แฟลชใน shard
        เดียวกันแล้วการ์ดหาย = ข้อมูล test ชนกัน → แก้ข้อมูล test (สินค้าของตัวเอง) ไม่ใช่ flaky
68. (GB-N15 — หน้า `/store`, Q1) การ์ดใน `StoreHits` ใช้ helper/component ชุดเดียวกับกฎ 65:
    (a) `app/[countryCode]/(main)/store/page.tsx` เรียก `listActiveGroupBuyCampaigns()` ครั้งเดียว → `StoreTemplate` → `StoreHits` prop `groupCampaigns` (ไม่ดึงใน client/ต่อชุด hit)
    (b) ราคาฐาน = ราคาที่ `HitPrice` แสดง: `min_price` ของสกุล `indexedCurrency(currencyCode)` (ไม่มี `min_price` → ไม่มีป้าย); ช่วงราคา (min < max) ใช้ `min_price` เหมือน `cheapestPrice` (Q-R74-3 = ก owner 2026-12-25)
        และ `group-original-price` = `min_price` ที่ format แล้ว (แทนข้อความช่วงราคา); ราคา sale ของ index (`on_sale`) คิดจาก `min_price` (ราคา sale) และไม่แสดง `original-price` (Q-R74-2 = ก)
    (c) "ยืนยันว่าไม่มีราคาแฟลชให้ซื้อ" ตาม spec 03 กฎ 55f (นิยามเดียวกับ `flashPriceAbsent` — สิทธิ์แฟลชหมดนับว่าไม่มีราคาแฟลช → ป้ายกลุ่มได้; รวมการคงสถานะระหว่างรอชุดใหม่ —
        ป้ายไม่กระพริบเมื่อสลับลำดับ/ค้นใหม่); ตัดสินฝั่ง client ด้วย `Date.now()`
    (d) รูปใน `StoreHits` ห่อ `relative` + ป้าย; markup อื่น/กฎ 53–54 ของ spec 03/CORE-15 skeleton ไม่เปลี่ยน

### Acceptance criteria (r74)
- ☑ AC-592 (GB-N12, กฎ 65 a–c) unit Vitest ใหม่ `apps/storefront/src/gb-n12-card-group-price.test.ts` — `cardGroupPrice` ตาราง (now คงที่, ฿590 THB): (1) percentage 10 people 5 team → `badge` "ซื้อแบบกลุ่ม -10%",
  `amount` 531, `original` 590, `target` "เมื่อครบ 5 คน"; (2) fixed 50 THB → "ซื้อแบบกลุ่ม -฿50", 540; (3) fixed 50 USD → null; (4) `ends_at` = now − 1 → null; (5) สองแคมเปญ [A ends 1 ชม., B ends 2 ชม.] ผ่านทั้งคู่
  → `campaignId` A; A ไม่ผ่าน (pool ว่าง) → B; (6) `target_type` people/orders/units → "คน"/"คำสั่งซื้อ"/"ชิ้น"; (7)–(8) `flashAbsent = false` → null (กรณี ready=false/ราคาแฟลช ทดสอบที่
  `flashPriceAbsent` ใน AC-590 (4) — ไม่ทดสอบซ้ำที่นี่); (9) สิทธิ์แฟลชหมดมาถึง helper เป็น `flashAbsent = true` → ผลเท่ากรณี (1) (ทาง sold out จริงทดสอบใน AC-593); (10) pool ที่ `pool_groups = []` → null, pool ที่กลุ่มเดียว `ends_at` ≤ now → null, pool ที่มีกลุ่มเปิด → ผ่าน, `both` ไม่มี pool → ผ่าน; (11) `campaigns` ว่าง/ไม่มี → null;
  (12) `discount = null`, value 0, fixed ≥ ราคา → null; `groupCampaignsByProduct` คงลำดับ API; `groupProgress` ผลเดิม (test เดิมผ่าน)
- ☑ AC-593 (GB-N12, กฎ 65 d–f) unit render เป็น HTML (แบบ `src/gb-7c-home-campaigns.test.ts` — `ProductPreview` เป็น async server component) ไฟล์เดียวกัน: `ProductPreview` (server path) ที่มีแคมเปญ + `flashReady` + ไม่มี `flashPrice` → มี `group-price-badge` (ข้อความ + `svg` aria-hidden),
  `group-price` "฿531", `group-original-price` "฿590", `group-price-target` "เมื่อครบ 5 คน", **ไม่มี** `price`; `flashReady = false`, **ไม่ส่ง `flashReady`** หรือมี `flashPrice` → ไม่มี testid กลุ่มทั้ง 4 และ markup ราคาเท่าบน develop;
  ไม่ส่ง `groupCampaigns` → HTML เท่าบน develop; **render `PaginatedProducts` และ `SearchPage` (`app/[countryCode]/(main)/search/page.tsx`) ของจริง** โดย mock `getCardFlashPrices` +
  `listActiveGroupBuyCampaigns` (แคมเปญของ P1) + ข้อมูลสินค้า: `getCardFlashPrices` → `{ ready: false, prices: {} }` → HTML **ไม่มี** `group-price-badge`; `{ ready: true, prices: {} }` → มี `group-price-badge`
  ของ P1; `{ ready: true, prices: { P1: <ราคาแฟลช> } }` → ไม่มีป้าย มี `flash-price`; **สิทธิ์แฟลชหมด** (`getCardFlashPrices` ของจริง, mock `getActiveFlashSalesForCards` `complete: true`
  ให้แคมเปญแฟลชของ P1 และ P2 `sold_out: true`; มีแคมเปญกลุ่มเฉพาะ P1) → P1 มี `group-price-badge` + `group-price` "฿531" ไม่มี `flash-price`; P2 มี `price` ไม่มี testid กลุ่มทั้ง 4
  และไม่มี attribute `data-testid` ที่ขึ้นต้น `flash-`; ทั้งสองหน้าเรียก `listActiveGroupBuyCampaigns` 1 ครั้งต่อ render (spy); **`PaginatedProducts` ที่มี `flashCampaignId`** (ข้อมูลสิทธิ์หมดเดียวกัน + แคมเปญกลุ่มของ P1)
  → **ไม่เรียก** `listActiveGroupBuyCampaigns` (spy 0 ครั้ง), ไม่มี `group-price-badge`, P1 มี `flash-price` + `flash-campaign-item-quota-full` (กฎ 65f ข้อยกเว้น) — **ล้มบน develop** ก่อน
- ☑ AC-594 (GB-N12, กฎ 65 d–h) e2e ใหม่ `apps/storefront/e2e/gb-n12-card-group-price.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "GB-N12" }`; ข้อมูลของ test เอง ลบใน `afterAll`
  ด้วย `deleteAllThenExpectOk`: category + collection ใหม่ที่มี P1 ฿590 (team, percentage 10, people 5), P2 ฿590 (both, fixed 50 THB, units 3), P3 (pool ไม่มีกลุ่ม), P4 (แคมเปญกลุ่ม + แฟลช),
  P5 ฿590 (แฟลช `total_cap: 1` ขายครบด้วย `placeOrder` + แคมเปญกลุ่ม team percentage 10 people 5), P6 (แฟลช `total_cap: 1` ขายครบ ไม่มีแคมเปญกลุ่ม) — helper แฟลช/ขายครบของ `e2e/support/flash-sale.ts` แบบ AC-603;
  helper ใหม่ `groupCampaignFor(request, productId, opts)` ใน `e2e/support/group-buy.ts`): ที่ **390×844 และ 1280×800** หน้า `/th/categories/<handle>`, `/th/collections/<handle>` และ `/th/search?q=<ชื่อร่วม>` →
  P1 `group-price-badge` มีอักษรไทย + ตรง "-10%", `group-price` "฿531", `group-original-price` "฿590" (`text-decoration-line` มี `line-through`), `group-price-target` "เมื่อครบ 5 คน"; P2 "-฿50"/"฿540"/"เมื่อครบ 3 ชิ้น";
  P3 มี `price` ไม่มี `group-price-badge`; P4 มี `flash-price` ไม่มี `group-price-badge`; **P5 มี `group-price-badge` "-10%" + `group-price` "฿531" ไม่มี `flash-price`**;
  **P6 มี `price` ไม่มี `group-price-badge` และ `locator('[data-testid^="flash-"]')` ภายในการ์ด = 0** (สิทธิ์แฟลชหมด → ราคาปกติไม่มีป้ายใดๆ);
  **หน้า "ดูทั้งหมด" `/th/flash-sales/<แคมเปญแฟลชของ P5>`** → การ์ด P5 มี `flash-price` + `flash-campaign-item-quota-full` และ `group-price-badge` = 0 (กฎ 65f ข้อยกเว้น); computed: ป้าย `background-color` `rgb(255, 200, 61)`, `color` `rgb(34, 26, 27)`; `group-price` `font-weight` ≥ 600 และ `color`
  เท่า element ทดสอบ `text-foreground` (≠ `text-destructive`); `group-original-price`/`group-price-target` `color` เท่า element ทดสอบ `text-muted-foreground`; ป้าย 1 บรรทัด (`getClientRects().length = 1`,
  สูง < 2 × `line-height`, `scrollWidth ≤ clientWidth`) และกล่องอยู่ในกล่องของรูป; กล่อง `product-wrapper` อยู่ในกล่อง `li` และ `scrollWidth ≤ innerWidth`; ที่ **320×640** (หน้า category) ป้ายของ P1, P2 ผ่านเงื่อนไข 1 บรรทัด/อยู่ในรูป
- ☑ AC-595 (GB-N12, กฎ 65 i–j, spec 03 AC-591 ต่อ) e2e เดิมที่อ้างการ์ด (grep `product-wrapper`, `flash-price` ใน `e2e/`) ผ่าน: `flash-sale-fs13`, `flash-sale-fs14`, `flash-sale-fs15`,
  `flash-sale-fs16`, `flash-sale-fs19`, `flash-sale-storefront`, `fs-21-customer-limit`, `fs-23-pdp-cart-aware-limit`, `fs-33-pdp-regular-price`, `fs-43-flash-campaign-page`,
  `fs-44-flash-campaign-card`, `fs-n2-store-action-error`, `fs-n3-related-flash`, `fs-n4-card-sold-out-regular-price` (FS-N4 ลบ `fs-41-*`/`core-109-*` แล้ว), `fs-n5-campaign-quota-full`, `core-15-store-search-error`, `core-30-login-return`, `group-buy-home-campaigns`, `sfui-5b-catalog`, `sfui-6-parity`,
  `sfui-9b-font`, `sfui-21e-action-errors`, `store-thb-price` (ปรับตามกฎ 65j) + static `sfui-21-consistency.unit` และรายการ testid (`sfui-baseline.json`) + unit
  `src/sfui-n9-search-page-parallel.test.ts` (ปรับ: mock `@lib/data/group-buy` เพิ่ม — `/search` เรียก `listActiveGroupBuyCampaigns` แล้ว) — รายการไฟล์ใน `docs/evidence/r74/GB-N12-tests.txt`
- ☑ AC-596 (GB-N13, กฎ 66 b–c) unit Vitest ใหม่ `src/gb-n13-live-card-group-price.test.tsx` (render `CardFlashPricesProvider` + `ProductPreview` ทาง `liveFlash` ของจริง, action deferred): ก่อนข้อมูลแฟลชตอบ →
  มี `price` ไม่มี `group-price-badge`; ตอบ `complete` ไม่มีแฟลช → ป้าย + `group-price`; ตอบมีราคาแฟลช → `flash-price` ไม่มีป้าย; **ตอบแคมเปญแฟลช sold out** (ข้อมูลของ action ไม่ใช่ literal) + มีแคมเปญกลุ่ม
  → ป้าย + `group-price` ไม่มี `flash-price`; sold out ไม่มีแคมเปญกลุ่ม → `price` เท่านั้น (ไม่มี `group-price-badge` และไม่มี `data-testid` ขึ้นต้น `flash-`); `complete: false`/reject → ไม่มีป้าย;
  `ends_at` ระหว่างเวลาที่ server render กับเวลาที่ตอบ (mock `Date.now`) → ไม่มีป้าย; `ProductRail` ไม่เรียก `listActiveGroupBuyCampaigns` (ได้จาก prop) — **ล้มบน develop** ก่อน
- ☑ AC-597 (GB-N13, กฎ 66 a–b) e2e ใหม่ `e2e/gb-n13-static-card-group-price.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "GB-N13" }`; ข้อมูลแบบ AC-594 ใน collection ที่อยู่ใน rail หน้าแรก; reload ได้ภายใน 90 วินาที — ISR): ที่ 390 และ 1280 หน้า `/th` rail
  (`product-rail-view-all` ของ collection นั้น) และ PDP ของ P3 (`related-products`) — `RelatedProducts` กรองด้วย `collection_id` + `tag_id` ของสินค้า (`related-products/index.tsx:26-33`; สินค้าที่ `tags = []` ส่ง `tag_id: []`)
  จึงให้ P1–P6 อยู่ collection เดียวกัน**และ**มี product tag ใหม่ของ test ตัวเดียวกัน (สร้างผ่าน admin API, ลบใน `afterAll`); step แรกยืนยันว่า `related-products` ของ P3 มีการ์ด P1, P2, P4, P5, P6
  ก่อน assert ป้าย (ไม่ครบ → ล้มด้วยข้อความว่าข้อมูลสินค้าที่เกี่ยวข้องไม่ตรง ไม่ใช่ป้ายหาย) → P1/P2/P5 มีป้าย/ราคาตาม AC-594, P4 มี `flash-price` ไม่มีป้าย, P6 ราคาปกติไม่มีป้ายใดๆ ตาม AC-594; `page.route` ให้ POST ที่มี header `next-action` ถูก `abort("failed")`
  ก่อนเปิด PDP → ไม่มี `group-price-badge` และไม่มี `pageerror`; layout/1 บรรทัดแบบ AC-594 (+ 320 ที่หน้าแรก)
- ☑ AC-598 (GB-N14, กฎ 67 a–b, e) unit Vitest ใหม่ `src/gb-n14-group-card-flash.test.tsx` (render `HomeCampaigns` ของจริง, mock `getActiveFlashSalesForCards` เป็น deferred) — **ล้มบน develop** ก่อน:
  (1) แคมเปญกลุ่ม G1 (สินค้า P ไม่มีแฟลช) + G2 (สินค้า Q มีราคาแฟลช) + G3 (สินค้า R ที่แคมเปญแฟลช `sold_out: true` — สร้างจากข้อมูลของ action ไม่ใช่ literal) + การ์ดแฟลช 1 ใบ:
      ก่อน resolve → มี `flash-campaign-card` และ `home-campaigns` แต่ไม่มี `group-campaign-card`; resolve `complete: true` → มี `group-campaign-card` ของ **G1 และ G3** (`data-campaign-id` — สิทธิ์แฟลชหมดแล้ว
      การ์ดกลุ่มกลับมา, คำตัดสินที่สอง), G2 ไม่มี; (2) `complete: false` หรือ reject → ไม่มี `group-campaign-card` เลย (รวม G3 — ยังต้องรอ ready) และไม่มี unhandled rejection;
      (3) ไม่มีแคมเปญแฟลช + G2 อย่างเดียว: ก่อน resolve และหลัง resolve → **ไม่มี** `home-campaigns` (ไม่มีหัวข้อเปล่า); G1 อย่างเดียว หรือ G3 อย่างเดียว → ก่อน resolve ไม่มี `home-campaigns`,
      หลัง resolve มี `home-campaigns` + การ์ดนั้น; (4) แคมเปญที่ `product = null` → การ์ด render ตามเดิมโดยไม่รอแฟลช **(แก้โดย GB-N24 กฎ 78d: ไม่มีการ์ด และไม่มี `home-campaigns` เมื่อไม่มีการ์ดอื่น)**; (5) action ถูกเรียก**ครั้งเดียว**ด้วย variant ของทั้งการ์ดแฟลชและการ์ดกลุ่ม;
      (6) `src/gb-7c-home-campaigns.test.ts` เดิมผ่าน (ปรับเฉพาะ mock ของ action ถ้าต้องรอ ready)
- ☑ AC-599 (GB-N14, กฎ 67 b–d, f) e2e ใหม่ `e2e/gb-n14-group-card-flash.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "GB-N14" }`; สินค้าของ test เอง P (ไม่มีแฟลช) และ Q
  (แคมเปญแฟลช F ครอบ Q + แคมเปญกลุ่ม G2 ครอบ Q), แคมเปญกลุ่ม G1 ครอบ P; reload ได้ภายใน 90 วินาที — ISR): ที่ 390 และ 1280 `/th` → การ์ด F มี Q พร้อม `flash-price`, **ไม่มี** `group-campaign-card`
  `[data-campaign-id=G2]` (`expect.poll` หลัง `flash-price` ของ Q ขึ้นแล้ว — ปิด qa #729), การ์ด G1 แสดง `group-campaign-price` มี `<s>`; ลิงก์กลุ่ม `/th/g/<token ของ pool G2>` ยังเปิดหน้ากลุ่มได้
  (`group-join-button` หรือฟอร์ม join แสดง); แคมเปญแฟลช F2 `total_cap: 1` ครอบสินค้า R + แคมเปญกลุ่ม G3 ครอบ R แล้ว `placeOrder` จนครบ → โหลด `/th` ใหม่ → การ์ด G3 แสดง
  (สิทธิ์แฟลชหมด — คำตัดสินที่สอง); ลบ/จบแคมเปญ F แล้วโหลด `/th` ใหม่ → การ์ด G2 กลับมา; e2e เดิมผ่าน: `group-buy-home-campaigns` (AC-48), `core-30-login-return`, `sfui-21e-action-errors`,
  `fs-44-flash-campaign-card`
- ☑ AC-600 (GB-N15, กฎ 68 + spec 03 กฎ 55f) unit Vitest ใหม่ `src/gb-n15-store-hits-group-price.test.tsx` (แบบ `fs-n1-store-hits-flash-keep.test.tsx` — render `StoreHits` ของจริง, deferred):
  ชุด [P1, X] ยืนยันไม่มีแฟลช → P1 มีป้าย "ซื้อแบบกลุ่ม -10%" + `group-price`; rerender [X, P1] ขณะ action ค้าง → P1 **ยังมีป้าย** (คงสถานะ); ชุดใหม่ [P1, Z] แล้ว `listVariantIdsByProduct` ล้ม/คืน null
  → ไม่มีป้ายทุกการ์ด; action reject → ไม่มีป้าย + ไม่มี unhandled rejection; P1 มีแฟลช → `flash-price` ไม่มีป้าย;
  แคมเปญแฟลชของ P1 sold out (ข้อมูลของ action, `complete: true`) → P1 มีป้าย + `group-price` ไม่มี `flash-price`; X sold out ไม่มีแคมเปญกลุ่ม → ราคาปกติ ไม่มีป้ายใดๆ; hit ช่วงราคา → ราคาฐาน = `min_price`; hit ไม่มี `min_price` → ไม่มีป้าย;
  `fs-n1-*`, `fs-n2-*` (และ `fs-n4-*` ส่วน `StoreHits`) unit เดิมผ่าน — แก้ได้เฉพาะ mock ให้ตรงชื่อฟังก์ชันใหม่ (`getActiveFlashSalesForCards` resolve `{ data, complete: true }`)
  ไม่แตะ assertion — แบบ AC-595 ของ GB-N12 (session หลักตัดสิน 2026-12-26: `/store` ต้องใช้ `complete` ตามกฎ 55f จึงใช้ mock ของ `getActiveFlashSalesForCards`
  เดิมไม่ได้) และ `variant-ids-by-product.test.ts` ปรับตามกฎ 55f (ล้ม → `null`) — **ล้มบน develop** ก่อน
- ☑ AC-601 (GB-N15, กฎ 68) e2e ใหม่ `e2e/gb-n15-store-card-group-price.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "GB-N15" }`; ข้อมูลแบบ AC-594, รอ index ตาม `flash-sale-fs14.spec.ts`): `/th/store` ค้นด้วยคำร่วม ที่ 390 และ 1280 → P1–P6 ตาม AC-594 (รวม P5 สิทธิ์แฟลชหมด + กลุ่ม → ป้าย, P6 สิทธิ์หมดไม่มีกลุ่ม → ราคาปกติไม่มีป้าย)
  (ป้าย/ราคา/เป้าหมาย/สี/1 บรรทัด/ไม่ล้น) + 320; พิมพ์คำค้นใหม่ที่ยังมี P1 → ป้ายของ P1 ไม่หายระหว่างเปลี่ยนชุด (`expect.poll` นับ `group-price-badge` ของ P1 ทุก 50 ms ≥ 1 ตลอดช่วงรอ);
  e2e เดิมของ `/store` ผ่าน: `flash-sale-fs14`, `fs-n2-store-action-error`, `core-15-store-search-error`, `store-thb-price`

### Non-functional (r74)
- request เพิ่ม: `listActiveGroupBuyCampaigns` 1 ครั้งต่อ render ของ PLP/search/`/store`/PDP (Data Cache 60 วินาที — ADR-017; route ≤ 2 `query.graph` คงที่ — GB-11) · หน้าแรกไม่เพิ่ม (ใช้ผลเดิม) ·
  ข้อมูลแฟลชไม่เพิ่ม request (FS-N3) · ไม่เพิ่ม infra/cache/dependency (lucide-react มีแล้ว)
- ไม่มี write → ไม่มี auth/lock/idempotency ใหม่ (CLAUDE.md ข้อ 5 — อ่านอย่างเดียวสาธารณะ)
- ป้ายไม่กระพริบ: หน้า server ตัดสินครั้งเดียว; หน้า static แสดงหลังข้อมูลแฟลชพร้อมเท่านั้น (เปลี่ยนจากราคาปกติ → ราคากลุ่มครั้งเดียว); `/store` คงสถานะระหว่างเปลี่ยนชุด

### Test plan (r74)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest | ใหม่ `src/gb-n12-card-group-price.test.ts` | AC-592, AC-593 |
| e2e | ใหม่ `e2e/gb-n12-card-group-price.spec.ts` + e2e เดิมตาม AC-595 | AC-594, AC-595 |
| unit Vitest | ใหม่ `src/gb-n13-live-card-group-price.test.tsx` | AC-596 |
| e2e | ใหม่ `e2e/gb-n13-static-card-group-price.spec.ts` | AC-597 |
| unit + e2e | ใหม่ `src/gb-n14-group-card-flash.test.tsx` · `e2e/gb-n14-group-card-flash.spec.ts` | AC-598, AC-599 |
| unit + e2e | ใหม่ `src/gb-n15-store-hits-group-price.test.tsx` · `e2e/gb-n15-store-card-group-price.spec.ts` | AC-600, AC-601 |

qa (owner ขอภาพก่อน/หลังของ**ทุกหน้า**): ภาพก่อนจาก develop ณ commit ฐานของ task, ภาพหลังจาก branch — commit ≤ 5 รูป/task ใน `docs/evidence/r74/<TASK>/` (PNG ≤ 300KB, ชื่อ
`before-<page>-<w>.png`/`after-<page>-<w>.png`; รัน `test:e2e:unit evidence-budget`); ภาพที่เกิน 5 รูปเก็บใน scratchpad ของ qa แล้ว**ส่งให้ owner ในแชทพร้อมบอกว่าเป็นหน้าไหน/ความกว้างเท่าไร**
(session หลักส่ง) · หน้า: FS-N3 = PDP สินค้าที่เกี่ยวข้อง · GB-N12 = หมวดหมู่, คอลเลกชัน, ค้นหา · GB-N13 = หน้าแรก rail, PDP สินค้าที่เกี่ยวข้อง · GB-N14 = ส่วนแคมเปญหน้าแรก (ก่อน: การ์ดกลุ่มของสินค้าในแฟลชแสดงราคากลุ่ม; หลัง: การ์ดนั้นหายไป; หลัง: การ์ดกลุ่มของสินค้าที่สิทธิ์แฟลชหมดยังแสดง) ·
GB-N15 = `/store` — แต่ละหน้า 390 + 1280 (+ 320 ภาพป้าย 1 รูปต่อ task) · **คำตัดสินที่สอง (owner 2026-12-25)**: GB-N12, GB-N13, GB-N15 เก็บภาพ "หลัง" ของการ์ดสิทธิ์แฟลชหมด + มีแคมเปญกลุ่ม
(P5 → ป้ายซื้อแบบกลุ่ม) และสิทธิ์หมดไม่มีแคมเปญ (P6 → ราคาปกติไม่มีป้าย) อย่างน้อย 1 รูปต่อ task ที่ 390 (ภาพก่อน/หลังของการเอาป้ายสิทธิ์หมดออกอยู่ใน FS-N4 — spec 03)

### Tasks (r74)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| GB-N12 | ☑ #1105 ตัวคำนวณ `cardGroupPrice` + ป้าย/ราคา presentational + token สี + PLP (หมวดหมู่/คอลเลกชัน) และ `/search` (กฎ 65) | ใหม่ `src/lib/util/card-group-price.ts`, `src/lib/util/group-page.ts` (export `GROUP_TARGET_UNIT`), ใหม่ `src/modules/products/components/card-group-price/index.tsx`, `product-preview/index.tsx`, `src/styles/globals.css`, `store/templates/paginated-products.tsx`, `app/[countryCode]/(main)/search/page.tsx`, ใหม่ `src/gb-n12-card-group-price.test.ts`, `e2e/support/group-buy.ts` (`groupCampaignFor`), ใหม่ `e2e/gb-n12-card-group-price.spec.ts`, e2e เดิมตามกฎ 65j, `e2e/support/sfui-baseline.json`, `src/sfui-n9-search-page-parallel.test.ts` (mock `@lib/data/group-buy`) | ~150 + ~340 test (ถ้าวัด diff แล้วเกิน ~500 → ย้ายส่วน `/search` ของ e2e AC-594 ไปเป็น PR ต่อ (task ถัดไปตามเลข follow-up ว่าง) แล้วแจ้ง planner) | AC-592–595 | **FS-N5** (→ FS-N4 → FS-N3) — การ์ดสิทธิ์หมดไม่มีป้ายแล้ว (FS-N4) + prop `flashCampaignId` และ entry `{ sold_out: true, price }` (FS-N5) | ✓ ก่อน/หลัง |
| GB-N13 | ☑ #1112 (train #1114) หน้า static: rail หน้าแรก + สินค้าที่เกี่ยวข้อง ตัดสินฝั่ง client (กฎ 66) | ใหม่ `card-group-price/live.tsx`, `product-preview/index.tsx`, `app/[countryCode]/(main)/page.tsx`, `home/components/featured-products/{index,product-rail/index}.tsx`, `products/components/related-products/index.tsx`, ใหม่ `src/gb-n13-live-card-group-price.test.tsx`, ใหม่ `e2e/gb-n13-static-card-group-price.spec.ts` | ~70 + ~235 test | AC-596–597 | GB-N12 | ✓ ก่อน/หลัง |
| GB-N14 | ☑ #1089 การ์ดกลุ่มหน้าแรก: ซ่อนทั้งใบเมื่อสินค้ามีราคาแฟลชที่ยังซื้อได้/ข้อมูลแฟลชไม่พร้อม (สิทธิ์แฟลชหมด → แสดง) + ไม่มีหัวข้อเปล่า (กฎ 67, Q4, Q-R74-1 = ค + คำตัดสินที่สอง) | `home/components/campaigns/index.tsx` + client wrapper ใหม่ในโฟลเดอร์เดียวกัน (`group-campaign-card.tsx` ไม่แก้), ใหม่ `src/gb-n14-group-card-flash.test.tsx`, ใหม่ `e2e/gb-n14-group-card-flash.spec.ts` | ~60 + ~225 test | AC-598–599 | **FS-N3** (`ready`/`flashPriceAbsent`) — ไม่ใช้ตัวคำนวณราคาของ GB-N12; ทำขนานกับ FS-N4 ได้ (test สร้างสิทธิ์หมดจากข้อมูล action — ผลเท่ากันก่อน/หลัง FS-N4) | ✓ ก่อน/หลัง |
| GB-N15 | ☑ #1110 (train #1114) หน้า `/store` (`StoreHits`) + สถานะ "ยืนยันไม่มีราคาแฟลช" ของชุด hit (กฎ 68 + spec 03 กฎ 55f) | `app/[countryCode]/(main)/store/page.tsx`, `store/templates/index.tsx`, `store/components/store-hits/index.tsx`, `lib/data/products.ts` (`listVariantIdsByProduct` ล้ม → null), ใหม่ `src/gb-n15-store-hits-group-price.test.tsx`, ใหม่ `e2e/gb-n15-store-card-group-price.spec.ts` | ~90 + ~265 test | AC-600–601 | GB-N12 | ✓ ก่อน/หลัง |

ลำดับ: FS-N3 → FS-N4 → FS-N5 → GB-N12 → (GB-N13 ∥ GB-N15) · GB-N14 หลัง FS-N3 ขนานกับ FS-N4/FS-N5 ได้ · ไฟล์ร่วม: `product-preview/index.tsx` + `paginated-products.tsx`
FS-N4 (comment) → FS-N5 (`flashCampaignId`) → GB-N12 → GB-N13 · `flash-sale/index.tsx` + `lib/util/flash-sale.ts` FS-N3 → FS-N4 → FS-N5 เท่านั้น ·
test ของ GB ห้ามสร้าง literal `{ sold_out: true }` (FS-N5 เพิ่ม `price` ใน entry) — สร้างสิทธิ์หมดจากข้อมูลแคมเปญ ·
`app/[countryCode]/(main)/page.tsx` GB-N13 (ส่ง `groupCampaigns` ให้ rail) × GB-N14 (ไม่แตะ ถ้าต้องแตะ ตัวหลัง sync เก็บทั้งสองฝั่ง) ·
`e2e/support/group-buy.ts` GB-N11 (r73 — `stockedProduct` option) × GB-N12 (`groupCampaignFor`) ตอน sync เก็บทั้งสองฝั่ง · `sfui-baseline.json` ตัวหลัง sync เก็บทุกฝั่ง ·
ก่อน push ทุก task รัน e2e ทุก spec ที่อ้างหน้าที่แตะ (AC-595 + grep path ของหน้า) · closure: storefront เท่านั้น (ข้าม `backend-tests`); แตะ `src/lib/*` → pay-19 ตาม `classify-changes.sh` · × feature: ไม่แตะ

### Open questions (r74)
- ~~**Q-R74-1**~~ (GB-N14) **ตอบแล้ว (owner 2026-12-25) = ค ซ่อนการ์ดกลุ่มทั้งใบระหว่างแฟลช** (รวมสิทธิ์แฟลชหมด และตอนข้อมูลแฟลชยังไม่ ready/ล้ม) → กฎ 67 —
  เหตุผล: เข้ากลุ่มแล้วส่วนลดแฟลชหลุด (กฎข้อ 7b — ข้อความ "27b" ในแชทหมายถึงข้อนี้) ราคากลุ่มคิดจากราคาปกติ ทาง ก ชวนเข้าใจว่าลดซ้อน · ตัวเลือกเดิม: ก เปลี่ยนแค่กล่องราคา · ข ซ่อนบรรทัด "ลด …" · ค ซ่อนทั้งใบ
  · **แก้โดยคำตัดสินที่สอง (owner 2026-12-25)**: ส่วน "รวมสิทธิ์แฟลชหมด" ยกเลิก — สิทธิ์แฟลชหมดแล้วการ์ดกลุ่มแสดง (ยังรอ ready เหมือนเดิม) → กฎ 67b
- ~~**Q-R74-2**~~ (GB-N12, GB-N15) **ตอบแล้ว (owner 2026-12-25) = ก** ราคากลุ่มคิดจากราคา sale ของ price list และขีดฆ่าราคา sale (ไม่แสดงราคาก่อน sale) → กฎ 65d, 68b
- ~~**Q-R74-3**~~ (GB-N15) **ตอบแล้ว (owner 2026-12-25) = ก** hit ช่วงราคาใช้ `min_price` แทนช่วง → กฎ 68b
- **Q-R74-4** (ยังไม่ถาม owner — เกิดเฉพาะถ้าวัดตอน build แล้วไม่พอดี, กฎ 65h) ป้ายที่ 320px ไม่พอดีแม้ลด inset/padding: (ก) **[แนะนำ — default]** ซ่อนไอคอนเฉพาะจอ < 360px
  (`max-[359px]:hidden` ที่ svg) · (ข) ลดตัวอักษรป้ายเหลือ 11px เฉพาะจอ < 360px — builder รายงานผลวัดใน PR แล้ว session หลักถาม owner ก่อน merge

## Follow-up r75 — UX ซื้อแบบกลุ่มตามแบบใหม่ + กันกรณีขอบของ backend (owner 2026-12-25)
Status: done (☑ 11 task GB-N16..N26 #1092–#1125 ผ่าน train #1098/#1114/#1123 บางส่วน — ปิด r75 2026-12-26; เอกสาร #1091) · approved (owner ตอบคำถามของรอบครบ 2026-12-25 — ก ทุกข้อ ดู "Open questions (r75)"; ADR-055 และภาคผนวก ADR-009 r75 accepted) · ตรวจบน develop `9179c3e4` · ต่อจากกฎข้อ 68 → กฎ 69–80 · AC-606–628 · task GB-N16..N26
Goal (owner's words): (ก) การ์ดหน้าแรกเลือกกลุ่ม pool ที่ใกล้ครบที่สุดและเข้าร่วมได้ (ข้ามกลุ่มเต็ม) + ลิงก์ "ดูอีก N กลุ่มที่เปิดอยู่" ราคากลุ่มและขีดฆ่าเหมือนเดิม ·
(ข) หน้ารายการกลุ่มของแคมเปญให้ลูกค้าเลือกกลุ่ม แต่ละกลุ่มแสดงความคืบหน้าและนับถอยหลังของกลุ่มตัวเอง · (ค) หลายแคมเปญพร้อมกัน: มือถือปัดด้านข้าง เดสก์ท็อป 2 ใบต่อแถว ·
แคมเปญรับครบ (`max_total_orders`) ห้ามสร้างกลุ่มใหม่ การ์ดหน้าแรกแสดงต่อแบบจาง "สิทธิ์หมดแล้ว" จนนับถอยหลังจบ ป้ายบนการ์ดสินค้าที่อื่นไม่แสดง ·
อยู่กลุ่มอื่นแล้วห้ามสร้างกลุ่ม · ค่าที่ไม่มีทางครบเป้าห้ามบันทึก · join ใต้ lock ปิดรับเมื่อครบเป้า · หน้าร้านแสดงกรณีขอบ (ไม่มีกลุ่มเปิด, ร้านปิดก่อน, เข้าร่วมไม่ได้, สินค้าไม่ขายใน region)
Out of scope: list กลุ่ม team (กฎ 28d คงเดิม) · ข้อมูลหน้าแรกสดกว่า ~90 วินาที (ADR-017 คงเดิม — หน้าใหม่อ่าน no-store แทน) · แก้แคมเปญที่ค่าขัดกันอยู่แล้วอัตโนมัติ ·
อีเมล/หน้า account แยก "ร้านปิดก่อน" · หน้ารวมทุกแคมเปญ (Q15 ส่วนนี้คงเดิม)

### สิ่งที่พบจากโค้ด (`9179c3e4`, path ใต้ `apps/`)
- การ์ดหน้าแรก (`storefront/src/modules/home/components/campaigns/group-campaign-card.tsx`) แสดง pool เดียวจาก `firstPool` (`lib/util/home-campaigns.ts:52-55`) เรียง `ends_at` แล้ว `join_token` —
  ไม่ดูความคืบหน้า ไม่ข้ามกลุ่มเต็ม; นับถอยหลังของการ์ด = `campaign.ends_at`; pool ว่างและไม่มีทีม → การ์ดไม่มีปุ่มหรือข้อความ; grid 1/2/3 คอลัมน์ (`campaigns/index.tsx:55`)
- ไม่มีหน้าต่อแคมเปญของ group buy (มี `/[countryCode]/(main)/flash-sales/[campaignId]` ของแฟลช); `/g/[token]` แสดงกลุ่มเดียว; PDP ไม่มีส่วนซื้อกลุ่ม
- `pool_groups` มี `progress_*`, `ends_at` ต่อกลุ่ม (`backend/src/modules/group_buy/utils/public-campaign.ts:109-119`); `Campaign` ไม่มี `max_total_orders`/ยอดรวม (`CAMPAIGN_CONFIG_FIELDS:132-145`)
- pool `ends_at` = `ends_at` ของแคมเปญตอนสร้าง; แก้ภายหลังกลุ่มเดิมไม่ตาม (กฎ 2) → **ทุกที่ต้องใช้ `ends_at` ของกลุ่มเอง**
- `create-group.ts:63-138` ไม่ตรวจ `max_total_orders` และไม่ตรวจ membership เดิมของผู้สร้าง (กฎ 3 ตรวจเฉพาะตอน join — `utils/join.ts:65-67`)
- `api/admin/group-buy/validators.ts:15-63` ไม่ตรวจค่าที่ขัดกัน; `AdminUpdateGroupBuyCampaign` เป็น `partial` → ต้องตรวจใน `updateGroupBuyCampaignStep` (`workflows/group-buy/campaign.ts:90-117`) ที่อ่านค่าเดิมอยู่แล้ว;
  admin มีแค่ฟอร์มสร้าง (`admin/components/group-buy/create-campaign.tsx`) ไม่มีฟอร์มแก้คอนฟิก
- join: capacity ตรวจใต้ lock (`join-group.ts:480-488`, `utils/join.ts:71`) แต่ `assertJoinAllowed` ไม่ตรวจครบเป้า (`join.ts:49` ตรวจแค่ `open`/`ends_at`); กลุ่มเป็น `succeeded` ผ่าน subscriber หลังปล่อย lock
  (`subscribers/group-buy-group-succeeded.ts:6-11`) → ช่วงนั้นคนเข้าเกินเป้าได้ เมื่อไม่ตั้ง `max_people_per_group` หรือตั้งเกินเป้า
- fail แบบ manual (`POST /admin/group-buy/groups/:id/fail`) กับ job ใช้ `failGroupWorkflow` ตัวเดียว (`group-outcome.ts:261`); group มี `succeeded_at` แต่ไม่มี field เวลา fail → แยก "ร้านปิดก่อน" ไม่ได้
- สินค้าไม่มีใน region: `campaigns/active` ไม่กรอง region; หน้าแรก `listProducts` ล้ม → `[]` (`page.tsx:87-94`) ทำให้ product เป็น null เหมือนไม่ขาย; `/g/` `listProducts` ล้ม → null (`g/[token]/page.tsx:29-33`) —
  การ์ดไม่มีรูป/ราคา, `/g/` ไม่มีปุ่มและไม่มีข้อความ
- error map storefront (`lib/util/group-join-error.ts`) มี `GB_MAX_TOTAL_ORDERS_REACHED`, `GB_ALREADY_IN_OTHER_GROUP` แล้ว และใช้กับปุ่มสร้างทีมด้วย (`teamCreateFailure`); contract test อ่าน code จาก source backend
- GB-8 `GET /store/customers/me/group-buy/memberships` คืน `group.id` + `campaign.id` ต่อ membership → หน้า dynamic รู้ "อยู่กลุ่มอื่น" ได้โดยไม่เพิ่ม backend
- `src/components/ui/` ไม่มี `carousel`; shadcn `carousel` ต้องการ dependency ใหม่ `embla-carousel-react` (ADR-055)

### What Medusa already gives us (r75)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| lock ข้าม request ของ join | Locking module + `acquireLockStep` (ADR-009 เดิม) | use as-is — เพิ่มเงื่อนไขในการตรวจใต้ lock เดิม (กฎ 70) |
| ตรวจ body ของ admin route | `validateAndTransformBody` + zod (`@medusajs/framework/zod`) | extend — refine ใหม่ (กฎ 71) |
| แจ้งข้อมูลเดิมที่ผิดตอน deploy | migration script ของ Medusa (`src/migration-scripts/`, รันครั้งเดียวตอน `db:migrate`) | use as-is — script log อย่างเดียว (แบบ CORE-N25) |
| field ใหม่ใน model ของเรา | DML `model.dateTime().nullable()` + `db:generate` | extend module `group_buy` (กฎ 74) |
| error 409 พร้อม code | errorHandler override ของ PROMO-2 + `BUSINESS_CONFLICT_CODES` | use as-is — เพิ่ม code ใหม่ 1 ตัว |
| ฟอร์ม admin | `Form`/`KeyboundForm` ของ `@medusajs/dashboard/components` + react-hook-form (ฟอร์มเดิม) | extend — `form.setError` ใต้ช่องเดิม |
| ข้อมูลแคมเปญ/กลุ่มสาธารณะ | ของเรา: GB-11 | extend — `sold_out`, `closed_early` |
| ปัดการ์ดด้านข้าง | ไม่มีใน Medusa/starter; shadcn registry 4.23.1 `carousel` (Embla) | add ผ่าน CLI (ADR-055) |
| นับถอยหลัง | `modules/common/components/countdown` (กฎ 32a) | use as-is (ต่อกลุ่ม) |
| สินค้าของแคมเปญตาม region | `GET /store/products` (`listProducts`) | use as-is — แยก "ไม่มี" กับ "ล้ม" |
| สถานะสมาชิกของลูกค้า | ของเรา: GB-8 memberships | use as-is |

### Data model (r75)
`GroupBuyGroup` + `failed_at: dateTime?` (nullable; migration ผ่าน `db:generate`; แถวเดิม = null) — ตั้งพร้อม `status = failed` (กฎ 74). ไม่มี model/link ใหม่อื่น

### Workflows (r75)
- `createGroupWorkflow` ขั้น `prepareGroupBuyGroupStep` (อ่านอย่างเดียว ไม่มี compensation) เพิ่มการตรวจ (กฎ 69)
- `joinGroupWorkflow` `validateJoinStep` อ่าน `progress_orders`, `progress_units` + `target_type`, `target_value` เพิ่ม แล้ว `assertJoinAllowed` ตรวจครบเป้า (กฎ 70)
- `createGroupBuyCampaignWorkflow`/`updateGroupBuyCampaignStep` ตรวจค่าที่ขัดกัน**ก่อนเขียน** (กฎ 71)
- `failGroupWorkflow` (`groupOutcomeWorkflow("failed")`) ตั้ง `failed_at = now` ใน patch เดียวกับ `status`; compensation คืนค่าเดิม (เหมือน `succeeded_at`)

### API routes (r75)
- `POST /store/group-buy/groups` (auth customer เดิม) และ `POST /admin/group-buy/campaigns/:id/groups` (admin เดิม): 409 ใหม่ตามกฎ 69
- `POST /store/group-buy/groups/:token/join`: 409 `GB_GROUP_TARGET_REACHED` (กฎ 70)
- `POST /admin/group-buy/campaigns`, `POST /admin/group-buy/campaigns/:id`: 400 `invalid_data` (กฎ 71)
- `GET /store/group-buy/campaigns/active`, `GET /store/group-buy/groups/:token` (สาธารณะเดิม): `Campaign` + `sold_out: boolean`; `Group` + `closed_early: boolean` (กฎ 73–74) — allow-list ของ AC-45/46 ปรับตาม

### Admin UI / Storefront pages (r75)
Admin: ฟอร์ม "Create campaign" แสดง error ใต้ช่องที่ขัดกัน (GB-N19) · Storefront: หน้าใหม่ `/<cc>/group-buy/<campaign_id>` (GB-N23), การ์ด `group-campaign-card` (GB-N24),
ส่วน `home-campaigns` (GB-N25), หน้า `/<cc>/g/<token>` (GB-N26), ตัวคำนวณ `cardGroupPrice` (GB-N22)

### Business rules (r75)
69. (GB-N16 — owner ข้อ 1, 3) `prepareGroupBuyGroupStep` หลัง `assertGroupCreatable` และการตรวจต้นแบบเดิม ก่อนสร้าง token:
    (a) แคมเปญตั้ง `max_total_orders` และจำนวน membership ทั้งแคมเปญที่ไม่ใช่ `cancelled` (`ACTIVE_MEMBERSHIP_STATUSES`) `>= max_total_orders` → `MedusaError CONFLICT` code `GB_MAX_TOTAL_ORDERS_REACHED`
        → 409 (ทั้ง `kind = team` จาก store และ `pool` จาก admin); นับด้วย `listAndCountGroupBuyMemberships(..., { take: 1 })` แบบเดียวกับ `validateJoinStep`
    (b) `kind = team`: ผู้สร้างมี membership ที่ไม่ใช่ `cancelled` ในแคมเปญนี้ (กลุ่มใดก็ได้) → `CONFLICT` code `GB_ALREADY_IN_OTHER_GROUP` → 409; membership ที่ `cancelled` ทั้งหมด → สร้างได้ (กฎ 3)
    (c) ลำดับ: (a) ก่อน (b); ตรวจแบบอ่านอย่างเดียวไม่ถือ lock — race ที่เหลือได้แค่กลุ่มว่าง (join ยังบังคับกฎ 4/3 ใต้ lock) ยอมรับ
    (d) storefront ไม่ต้องแก้ error map (สอง code มีข้อความไทยแล้ว — `group-create-team-error`); admin แสดงเป็น toast ตามเดิม
70. (GB-N17 — owner ข้อ 5; ADR-009 ภาคผนวก r75) `assertJoinAllowed` หลังการตรวจ `GB_ALREADY_IN_OTHER_GROUP` และก่อน `GB_GROUP_FULL`:
    `isTargetReached({ target_type, target_value }, group)` (helper เดิม `utils/target`) เป็นจริง → `CONFLICT` code ใหม่ `GB_GROUP_TARGET_REACHED` → 409 **ทั้งลูกค้าใหม่และสมาชิกเดิม**;
    ตรวจใต้ lock ของกลุ่มชุดเดิม (ค่าที่ `validateJoinStep` อ่านใต้ lock) · code ใหม่เพิ่มใน `GB_CONFLICT_CODES` (`modules/group_buy/errors.ts`) และ map storefront
    `GB_GROUP_TARGET_REACHED: "กลุ่มนี้ครบเป้าหมายแล้ว"` ใน `lib/util/group-join-error.ts` ใน PR เดียวกัน (contract test)
71. (GB-N18 — owner ข้อ 4) ค่าคอนฟิกที่ไม่มีทางครบเป้า**บันทึกไม่ได้**:
    (a) pure helper ใหม่ `src/modules/group_buy/utils/target-reachable.ts` (**ไม่ import อะไรเลย** — admin import ได้) `targetReachConflicts(c) → { fields: string[] }[]` รับ `target_type`, `target_value`,
        `max_total_orders`, `max_units_per_person`, `max_people_per_group` (null = ไม่จำกัด) คืนรายการที่ขัด (ว่าง = ผ่าน) — ผลคูณคำนวณด้วย `BigInt` (int4 × int4 เกิน `MAX_SAFE_INTEGER`):
        1. `people`: `target_value > max_people_per_group` → `["target_value","max_people_per_group"]`
        2. `people`/`orders`: `target_value > max_total_orders` → `["target_value","max_total_orders"]` (คนแต่ละคน ≥ 1 order; order ของกลุ่ม ≤ ของทั้งแคมเปญ)
        3. `units`: ตั้ง `max_units_per_person` และ P = ค่าน้อยสุดที่ตั้งของ (`max_people_per_group`, `max_total_orders`) มีค่า: `target_value > max_units_per_person × P` →
           `["target_value","max_units_per_person", <field ของ P>]` (เท่ากัน → `max_people_per_group`)
        4. `orders`: ตั้งทั้ง `max_people_per_group` และ `max_units_per_person`: `target_value > max_people_per_group × max_units_per_person` → `["target_value","max_people_per_group","max_units_per_person"]`
           (membership ≥ 1 ชิ้น จึง order ต่อคน ≤ `max_units_per_person`)
        — ตรวจ field อื่นแล้ว: `team_duration_hours`, `pay_within_hours`, `group_mode` ไม่จำกัดเป้า; `max_quantity` vs `max_units_per_person` มีกฎ 46 อยู่แล้ว
    (b) สร้าง: `AdminCreateGroupBuyCampaign` เพิ่ม `.superRefine` (issue ต่อรายการ, `path: ["target_value"]`) ข้อความ `GB_CAMPAIGN_TARGET_UNREACHABLE: target_value <ค่า> can never be reached with <field>=<ค่า>, …`
        → 400 `invalid_data`; `createGroupBuyCampaignWorkflow` ตรวจซ้ำใน step ก่อน `acquireLockStep` (ผู้เรียก workflow ตรง — แบบ `validateSingleProductScopeStep`) → `MedusaError INVALID_DATA` ข้อความเดียวกัน
    (c) แก้: `updateGroupBuyCampaignStep` รวม `previous` กับ `patch` (ค่า `null` ใน patch = ไม่จำกัด) แล้วเรียก helper **ก่อน** `updateGroupBuyCampaigns` → `INVALID_DATA` ข้อความเดียวกัน; ค่าไม่เปลี่ยน
    (d) migration script ใหม่ `src/migration-scripts/group-buy-unreachable-target.ts`: อ่านแคมเปญ `draft`/`active` ทั้งหมด → แถวที่ helper คืนรายการ → `logger.warn` บรรทัดละแคมเปญ
        (`id`, `name`, `status`, fields) + สรุปจำนวน; **ไม่แก้ข้อมูล**; รันซ้ำได้; เพิ่มใน `docs/ops/production.md` หัวข้อ "ลำดับ release" (แอดมินตรวจ log แล้วจบ/แก้แคมเปญเอง)
    (e) code `GB_CAMPAIGN_TARGET_UNREACHABLE` export ใน `errors.ts` (**ไม่**อยู่ใน `GB_CONFLICT_CODES`)
72. (GB-N19) ฟอร์ม "Create campaign" (`src/admin/lib/group-buy-form.ts` `buildBody`) เรียก `targetReachConflicts` ตัวเดียวกันหลังแปลงค่า: มีรายการ → ไม่ส่ง request,
    `form.setError` ทุกช่องใน `fields` (testid เดิม `gb-target-value-error`, `gb-max-people-per-group-error`, `gb-max-total-orders-error`, `gb-max-units-per-person-error`) ข้อความ
    i18n key ใหม่ `form.errors.targetUnreachable` (`en`/`th`, ชื่อช่องผ่าน `FIELD_NAMES` — spec 10) เช่น en "Target can't be reached: Target 6 > Max people per group 5";
    `FormError.field` ขยายเป็นหลายช่อง; 400 จาก backend (กรณีหลุด) แสดง toast ตามเดิม (spec 08 กฎ 36e)
73. (GB-N20 — owner ข้อ 2) `Campaign` ของ route สาธารณะทั้งสองเพิ่ม `sold_out: boolean` = ตั้ง `max_total_orders` **และ** membership ที่ไม่ใช่ `cancelled` ทั้งแคมเปญ `>= max_total_orders`
    (ไม่ตั้ง → `false`) — **ไม่คืนจำนวน/ค่าที่เหลือ/`max_total_orders`** (เปิดเผยเท่าที่จำเป็น; planner ตัดสิน boolean ตามที่ owner มอบ):
    (a) ค่าที่นับ = **ค่าเดียวกับที่ join ใช้ตัดสิน `GB_MAX_TOTAL_ORDERS_REACHED`** (`join-group.ts` `validateJoinStep` → `campaignMembershipCount`): จำนวนแถว `group_buy_membership`
        ที่ `campaign_id` = แคมเปญ และ `status ∈ ACTIVE_MEMBERSHIP_STATUSES` (`joined`, `awaiting_payment`, `paid`), `deleted_at IS NULL` (1 membership = 1 draft order — ADR-009 ข้อ 5);
        method ใหม่ **ตัวเดียว**ใน `GroupBuyModuleService` `countActiveMembershipsByCampaign(campaignIds: string[]): Promise<Record<string, number>>` (`@InjectManager`, query เดียว
        `SELECT campaign_id, count(*) … WHERE campaign_id IN (…) AND status IN (…) AND deleted_at IS NULL GROUP BY campaign_id` ผ่าน manager ของ module; id ที่ไม่มีแถว → 0; array ว่าง → `{}` ไม่ยิง query)
        — **ห้ามนับต่อแคมเปญ (N+1)**; กฎ 69a และ `validateJoinStep` ใช้ count เดิมได้ (แคมเปญเดียว)
    (b) `campaigns/active`: เรียก (a) **ครั้งเดียว** ด้วย id ของแคมเปญที่ตั้ง `max_total_orders` (ไม่มี → ไม่เรียก) → query ต่อ request **คงที่ ≤ 3** ไม่ขึ้นกับจำนวนแคมเปญ
        (แก้กฎ 28f: เดิม "อ่านด้วย `query.graph` ครั้งเดียวต่อ request … ไม่ยิงต่อแถว" — route ปัจจุบันใช้ `query.graph` 2 ครั้งคงที่ `route.ts:21-24`;
        หลัง r75 = `query.graph` 2 ครั้ง + count แบบ GROUP BY 1 ครั้ง, ยังไม่ยิงต่อแถว); แคมเปญที่ `sold_out` **ยังอยู่ในรายการ** (ห้ามกรอง) และ `pool_groups` คงเดิม
    (b2) `groups/:token`: เรียก (a) ครั้งเดียวด้วยแคมเปญของกลุ่มเมื่อตั้ง `max_total_orders` (query คงที่ +1) — สถานะกลุ่ม/ความคืบหน้าคงเดิม
    (c) มีคนยกเลิก/ออกจนต่ำกว่าเพดาน → `false` เอง (ไม่มี cache ฝั่ง backend; หน้าแรกค้างได้ ≤ ~90 วินาทีตาม ADR-017)
74. (GB-N21 — owner ข้อ 6 "ร้านปิดก่อน") `failGroupWorkflow` ตั้ง `failed_at = now`; `Group` สาธารณะเพิ่ม `closed_early: boolean` = `status = failed` และ `failed_at` ไม่ null และ `failed_at < ends_at`
    (admin กด fail ก่อนหมดเวลา — job ตัดสินหลัง `ends_at` เสมอจึงได้ `false`); `failed_at` เองไม่อยู่ใน response; กลุ่มที่ fail ก่อน r75 (`failed_at` null) → `false`
75. (GB-N22 — owner ข้อ 2, **แก้กฎ 65b (3)**) `cardGroupPrice` ข้ามแคมเปญที่ `sold_out = true` (ถือว่า "ไม่ผ่าน" ไปตัวถัดไปตามลำดับ API) → การ์ด PLP/search/related/`/store`/rail ไม่มีป้ายของแคมเปญนั้น;
    type `ActiveGroupBuyCampaign`/`PublicGroupBuyCampaign` เพิ่ม `sold_out: boolean` (ค่าที่ไม่มี — backend เก่า → ถือ `false`)
76. (GB-N23 — owner (ข)) helper pure ใหม่ `src/lib/util/group-list.ts` (ผู้ใช้ 3 ที่: หน้ารายการ, การ์ด, `/g/`):
    (a) `poolJoinState(pool, campaign, { now, myGroupId, inOtherGroup }) →` ตามลำดับ: `"closed"` (ไม่ `groupJoinable`) → `"sold_out"` (`campaign.sold_out`) → `"other_group"` (`inOtherGroup` และ pool ≠ `myGroupId`)
        → `"target_reached"` (`groupProgress.current >= target`) → `"mine"` (pool = `myGroupId`) → `"full"` (ตั้ง `max_people_per_group` และ `progress_people >= ค่า`) → `"joinable"`
    (b) `rankPools(campaign, now)`: `joinable` (ไม่ระบุลูกค้า) ก่อน เรียง `current` มากไป (ใกล้ครบ — ทุก pool ใช้เป้าเดียวกัน) → `ends_at` เร็วไป → `join_token`; ที่เหลือตามลำดับเดียวกันต่อท้าย ·
        `featuredPool` = ตัวแรกที่ `joinable` หรือ null · `otherJoinableCount` = จำนวน `joinable` − 1 (ต่ำสุด 0) — แทน `firstPool` (ลบเมื่อไม่มีผู้ใช้)
    (c) ข้อความต่อสถานะ (`GROUP_JOIN_STATE_LABEL`): `full` "กลุ่มนี้เต็มแล้ว", `target_reached` "กลุ่มนี้ครบเป้าหมายแล้ว", `other_group` "คุณอยู่ในกลุ่มอื่นของแคมเปญนี้แล้ว",
        `sold_out` = `FLASH_ITEM_QUOTA_FULL_TEXT` ("สิทธิ์หมดแล้ว" — constant เดิมของ spec 03 กฎ 57c, import ไม่ copy), `mine` "กลุ่มของคุณ", `closed` "ปิดรับแล้ว"
77. (GB-N23) หน้าใหม่ `app/[countryCode]/(main)/group-buy/[campaignId]/page.tsx` (dynamic, `robots` noindex แบบ `/g/`):
    (a) ข้อมูล: data function ใหม่ `retrieveActiveGroupBuyCampaign(id)` ใน `lib/data/group-buy.ts` อ่าน `campaigns/active` แบบ **`cache: "no-store"`** แล้วเลือก id (ไม่เพิ่ม route backend);
        ไม่พบ (จบ/ยังไม่เริ่ม/ไม่มีจริง) → `notFound()`; ล้ม → error ของ Next ตามเดิม · สินค้า `listProducts` แบบ `/g/` · ลูกค้าที่ login: `listGroupBuyMemberships()` (GB-8) →
        `myGroupId` = group ของ membership ที่ไม่ใช่ `cancelled` ในแคมเปญนี้; อ่านล้ม → ถือว่าไม่รู้ (ไม่ซ่อนอะไรเพิ่ม — backend ตัดสินตอน join)
    (b) แสดง: ชื่อแคมเปญ, ส่วนลด (`groupDiscountValue`), สินค้า (รูป + "ราคาปกติเริ่มต้น" แบบ `/g/` — **ไม่คำนวณราคากลุ่ม** เลี่ยงความสับสนกับแฟลชตาม Q-R74-1), รายการ `group-list-item` ตาม `rankPools`
        แต่ละแถว: ชื่อกลุ่ม (`name` หรือ "กลุ่มที่ <ลำดับ>"), ความคืบหน้า `group-list-item-progress` (x / เป้า หน่วย + progressbar), สมาชิก, นับถอยหลังของ**กลุ่มนั้น** `group-list-item-countdown`
        (`Countdown` endsAt = `pool.ends_at`, expiredLabel "หมดเวลารวมกลุ่มแล้ว"), `data-join-state`; `joinable`/`mine` → ลิงก์ `group-list-item-join` ไป `/<cc>/g/<token>` ("เข้าร่วมกลุ่มนี้" / "ดูกลุ่มของคุณ"),
        สถานะอื่น → ข้อความ `group-list-item-state` ตามกฎ 76c ไม่มีลิงก์ join
    (c) ทั้งหน้า: `sold_out` → `group-list-sold-out` "สิทธิ์หมดแล้ว" (`text-foreground`) + ไม่มีลิงก์ join/ปุ่มสร้างทีม แต่ยังเห็นความคืบหน้า · ไม่มีแถวที่ `joinable` และแคมเปญไม่ใช่ team/both และไม่ `sold_out` →
        `group-list-empty` "ยังไม่มีกลุ่มที่รับสมาชิกใหม่" (`sold_out` แสดง `group-list-sold-out` อย่างเดียว ไม่ซ้อนสองข้อความ — แก้ถ้อยคำตอนปิด r74–r76 ตามโค้ด GB-N23 review #1116) · `inOtherGroup` → `group-list-in-other-group` + ลิงก์ไปกลุ่มของตัวเอง · สร้างทีม (`group-create-team-button` เดิม) เมื่อ team/both
        และไม่ `sold_out` และไม่มีกลุ่มเดิม · สินค้าไม่ขายใน region → ตามกฎ 80e (ไม่มีลิงก์ join/ปุ่มสร้างทีม)
78. (GB-N24 — owner (ก), ข้อ 2, 6; **แทนกฎ 29a ส่วน "ลิงก์ pool เดียว" และกฎ 67b ส่วน "product null → render ตามเดิม"**) การ์ด `group-campaign-card`:
    (a) pool ที่แสดง = `featuredPool` (กฎ 76b) แทน `firstPool`: ความคืบหน้า `group-campaign-progress` + ลิงก์ `group-pool-link` "เข้าร่วมกลุ่มเปิด" ไป `/g/<token>` ของกลุ่มนั้น;
        `otherJoinableCount ≥ 1` → ลิงก์ `group-campaign-more-pools` "ดูอีก N กลุ่มที่เปิดอยู่" ไปหน้า `/<cc>/group-buy/<id>`; ชื่อแคมเปญเป็นลิงก์ `group-campaign-link` ไปหน้าเดียวกันเสมอ;
        ราคา `group-campaign-price` (ราคากลุ่ม + ขีดฆ่า) และนับถอยหลัง `group-campaign-countdown` (`campaign.ends_at`) คงเดิม
    (b) **`sold_out`**: การ์ดแสดงจนนับถอยหลังจบ (ห้ามกรอง) + จางแบบ spec 03 กฎ 57i: รูป (`group-campaign-thumbnail`) ใน wrapper `opacity-50`, ข้อความ (ชื่อ, `product-title`, ราคา, ส่วนลด) ใช้
        `text-muted-foreground` (ห้าม opacity บนข้อความ — contrast ≥ 4.5:1, ห้าม hex), บรรทัด `group-campaign-quota-full` = `FLASH_ITEM_QUOTA_FULL_TEXT` สี `text-foreground` บรรทัดเดียว;
        ราก `div` ของ `group-campaign-card` มี `data-quota-full="true"` (แก้ถ้อยคำตอนปิด r74–r76 จาก `li` — review #1125); **ไม่มี** `group-pool-link`, `group-campaign-more-pools`, `group-create-team-button`; `group-campaign-link` ยังคลิกได้ (ห้าม `disabled`/`aria-disabled`/`pointer-events-none`/`tabindex="-1"`)
    (c) แคมเปญ `pool` (ไม่ใช่ team/both) ที่ `featuredPool = null` (ไม่มีกลุ่มเปิด/เต็มทุกกลุ่ม/ครบเป้าทุกกลุ่ม) และไม่ `sold_out` → การ์ดแสดง + ข้อความ `group-campaign-no-pool`
        "ยังไม่มีกลุ่มที่รับสมาชิกใหม่"; กฎ 65 (ไม่มีป้ายบนการ์ดสินค้า — Q3) คงเดิม
    (d) สินค้าไม่มีใน `products` ของหน้าแรก (ไม่ขายใน region หรือ `listProducts` ล้ม) → **ไม่ render การ์ด** — ตัดสินใน client wrapper ของ GB-N14 (กฎ 67) ที่นับการ์ดที่ render ได้
        สำหรับกฎ 67e ด้วย (ไม่มีหัวข้อเปล่า); แก้ AC-598 (4) ตาม
79. (GB-N25 — owner (ค), ADR-055) ส่วน `home-campaigns` (การ์ดแฟลช + กลุ่มรวมกัน ลำดับเดิม):
    (a) `pnpm dlx shadcn@4.23.1 add carousel` (ไฟล์ `src/components/ui/carousel.tsx` ตรงตัว — spec 09 กฎ 2–3) + `embla-carousel-react` pin ตรงตัว (ADR-055); wrapper ใน `src/components/`
        (Radix/Embla เข้าผ่าน `src/components/**` — ADR-030 ข้อ 4); CLI จะถามว่าจะเขียนทับ `ui/button.tsx` (registry dependency ของ carousel) → **ห้าม overwrite** (ตอบ no / ไม่ใช้ `--overwrite`
        — `git diff` ของ `ui/button.tsx` ต้องว่าง); เพิ่ม `carousel.tsx` + sha256 ใน `e2e/support/shadcn-ui.json` ตาม AC-19 ของ spec 09
    (b) จอ < 1024px (`small`): แถวเดียวปัดด้านข้าง — `home-campaigns-list` มี `scrollWidth > clientWidth` หรือ transform ของ Embla, การ์ด `home-campaigns-item` กว้าง ~85% ของ viewport ให้เห็นขอบใบถัดไป,
        ทุกใบ `top` เท่ากัน; ไม่มีปุ่มลูกศร; หน้าไม่ล้นแนวนอน (`document.scrollingElement.scrollWidth ≤ innerWidth`)
    (c) จอ ≥ 1024px: Embla `active: false` (option `breakpoints`) + grid **2 คอลัมน์** (ใบ 1–2 `top` เท่ากัน, ใบ 3 อยู่แถวถัดไป) — DOM ชุดเดียว (ห้าม render สองชุดซ่อนด้วย CSS — testid ซ้ำ)
    (d) แคมเปญเดียว → ใบเดียวเต็มความกว้างของคอลัมน์; testid/เนื้อหาการ์ดเดิมไม่เปลี่ยน
80. (GB-N26 — owner ข้อ 2, 6) หน้า `/<cc>/g/<token>`:
    (a) `closed_early` → `group-status` ข้อความ "ร้านปิดกลุ่มนี้ก่อนกำหนด" + `data-closed-early="true"` (`data-status="failed"` คงเดิม); กลุ่ม failed อื่นคง "กลุ่มไม่ครบเป้าหมาย"
    (b) กลุ่ม `open` และยังไม่หมดเวลา แต่ `poolJoinState` (team ใช้ helper เดียวกัน) เป็น `sold_out`/`full`/`target_reached`/`other_group` → ไม่มีฟอร์ม join; แสดง `group-join-unavailable` (`data-reason` = สถานะ)
        ข้อความตามกฎ 76c — `myGroupId`/`inOtherGroup` จาก GB-8 แบบกฎ 77a (ยังไม่ login → ไม่รู้ = ไม่ซ่อน); สมาชิกของกลุ่มนี้ (`mine`) เห็นฟอร์มตามเดิม ยกเว้น `sold_out`/`target_reached`
        (backend ปฏิเสธ — กฎ 4, 70); สถานะ/ความคืบหน้า/นับถอยหลังของกลุ่มแสดงปกติ
    (c) ทุกกรณีของ (a)(b) และกลุ่มหมดเวลา/ไม่ open → ลิงก์ `group-other-groups-link` "ดูกลุ่มอื่นของแคมเปญนี้" ไป `/<cc>/group-buy/<campaign_id>`
        **เฉพาะเมื่อแคมเปญยัง live** (`campaign.ends_at > now` และ `starts_at` null หรือ ≤ now — เงื่อนไขเดียวกับ `campaigns/active`, กฎ 28c); แคมเปญจบแล้ว → ไม่แสดงลิงก์ (ไม่พาไปหน้า `notFound`)
    (d) error 409 `GB_GROUP_TARGET_REACHED` หลังกด → ข้อความใน `group-join-error` จาก map (กฎ 70)
    (e) สินค้า: `listProducts` สำเร็จแต่ไม่มีสินค้า → `group-product-unavailable` "สินค้านี้ยังไม่เปิดขายในประเทศที่คุณเลือก"; ล้ม → `group-product-load-error` "โหลดข้อมูลสินค้าไม่สำเร็จ กรุณาลองใหม่"
        (data function คืน `{ product } | { error }` แยกสองกรณี); ทั้งสองไม่มีฟอร์ม join · ใช้กับหน้ารายการ (กฎ 77c) ด้วย helper เดียวกัน

### Acceptance criteria (r75)
- ☑ AC-606 (GB-N16, กฎ 69) integration http ใหม่ `integration-tests/http/gb-n16-create-group-guards.spec.ts`: แคมเปญ `both` `max_total_orders: 1` + 1 join → `POST /store/group-buy/groups` ลูกค้าอื่น 409 `code` `GB_MAX_TOTAL_ORDERS_REACHED`
  และ `POST /admin/.../groups` 409 code เดียวกัน, จำนวนกลุ่มไม่เพิ่ม (query); member leave แล้ว → 201; ลูกค้าที่มี membership `joined` สร้างทีม → 409 `GB_ALREADY_IN_OTHER_GROUP`; membership `cancelled` อย่างเดียว → 201;
  ไม่ตั้ง `max_total_orders` → 201 — **ล้มบน develop** ก่อน
- ☑ AC-607 (GB-N16, กฎ 69d) **regression test** (ผ่านบน develop อยู่แล้ว — ล็อกพฤติกรรมเดิมไม่ให้หลุด ไม่ต้องเริ่ม red) unit storefront `teamCreateFailure` กับ `{ status: 409, code }` ทั้งสอง code
  → ข้อความไทยตาม map (ค่าที่คาดจาก `groupJoinActionMessage`, ≠ ข้อความ fallback)
- ☑ AC-608 (GB-N17, กฎ 70) unit `assertJoinAllowed`: progress ถึงเป้า (people/orders/units) ลูกค้าใหม่ → 409 `GB_GROUP_TARGET_REACHED`; สมาชิกเดิม → code เดียวกัน (ก); ต่ำกว่าเป้า 1 → ผ่าน;
  ลูกค้าในกลุ่มอื่น + ครบเป้า → `GB_ALREADY_IN_OTHER_GROUP` (ลำดับ); ครบเป้า + `max_people` เต็ม → `GB_GROUP_TARGET_REACHED`
- ☑ AC-609 (GB-N17) integration `gb-n17-join-target-reached.spec.ts`: กลุ่ม `open` ที่ตั้ง `progress_people = target_value` ผ่าน module service (ไม่ตั้ง `max_people_per_group`) → join 409 code ใหม่, ไม่มี draft order/membership ใหม่,
  `GB-<token>` ไม่ค้างใน cart; contract test `group-join-error.test.ts` ผ่านโดยมี code ใหม่
- ☑ AC-610 (GB-N18, กฎ 71a) unit helper ตาราง: ข้อ 1–4 ขัด/ไม่ขัดที่ขอบ (= ผ่าน, +1 ขัด), null ไม่จำกัด, ค่า int4 สูงสุดคูณกันไม่ overflow (BigInt), ข้อ 3 เลือก field ของ P ถูก, ไม่มี import ในไฟล์ (static)
- ☑ AC-611 (GB-N18, กฎ 71b–c) integration: `POST /admin/group-buy/campaigns` people 6 + `max_people_per_group` 5 → 400 `invalid_data` message มี `GB_CAMPAIGN_TARGET_UNREACHABLE`, `target_value`, `max_people_per_group`, ไม่มี Medusa campaign/promotion ใหม่;
  orders 10 + `max_total_orders` 5 → 400; ค่าเท่ากัน → 200; แคมเปญ draft people 5 แก้ `max_people_per_group: 4` → 400 ค่าเดิมคงอยู่ (GET); แก้ `max_people_per_group: null` → 200
- ☑ AC-612 (GB-N18, กฎ 71d) integration http `integration-tests/http/gb-n18-unreachable-target-report.spec.ts` (แก้ถ้อยคำตอนปิด r74–r76 จาก "integration/modules" — test อยู่ใน `integration-tests/http`): ข้อมูลที่ขัด 2 แคมเปญ (draft, active) + ไม่ขัด 1 + ended ขัด 1 → script log warn ครบ 2 id พร้อม fields, ไม่มีของ ended, แถวไม่เปลี่ยน (`updated_at` เท่าเดิม), รันซ้ำได้ผลเดิม
- ☑ AC-613 (GB-N19, กฎ 72) unit `toCampaignBody` คืน error หลายช่อง + e2e admin (`lng=en`) ฟอร์มสร้าง people 6 / max people 5 → `gb-target-value-error` และ `gb-max-people-per-group-error` มองเห็น, `page.route` นับ POST = 0;
  แก้เป็น 5 → สร้างสำเร็จ
- ☑ AC-614 (GB-N20, กฎ 73a–c) integration `group-buy-public.spec.ts` (ขยาย): `max_total_orders: 1` + 1 join → `campaigns/active` แคมเปญนั้น `sold_out: true` และยังอยู่ในรายการพร้อม `pool_groups`; ไม่ตั้ง → `false`;
  leave แล้ว → `false`; membership `cancelled` ไม่นับ; ชุด key ของ Campaign = allow-list เดิม + `sold_out` ตรงตัว (ไม่มี `max_total_orders`/count) — **ล้มบน develop**;
  **จำนวน query คงที่**: spy `countActiveMembershipsByCampaign` + `query.graph` ระหว่าง request — แคมเปญที่ตั้ง `max_total_orders` 1 ตัวกับ 3 ตัว ได้ count method **1 ครั้ง**
  และ `query.graph` 2 ครั้งเท่ากัน (ไม่ตั้งเลย → count 0 ครั้ง); unit/modules ของ method: 2 แคมเปญ (2 กับ 0 membership ที่ active + 1 cancelled) → `{ A: 2, B: 0 }`, array ว่าง → `{}`
- ☑ AC-615 (GB-N20, กฎ 73b2) `groups/:token` ของกลุ่มในแคมเปญเต็ม → `campaign.sold_out: true`, `group.status` = `open` เท่าเดิม; count method ถูกเรียก ≤ 1 ครั้ง
- ☑ AC-616 (GB-N21, กฎ 74) integration: admin fail ก่อน `ends_at` → `group.closed_early: true` (route สาธารณะ), `failed_at` ใน DB ไม่ null และไม่อยู่ใน response; job fail หลัง `ends_at` → `false`;
  succeeded → `false`; compensation ของ fail ที่ล้ม (spy step ถัดไปให้ throw) → `failed_at` กลับเป็น null
- ☑ AC-617 (GB-N22, กฎ 75) unit `gb-n12-card-group-price.test.ts` (ขยาย): [A sold_out, B ผ่าน] → B; [A sold_out] → null + e2e `gb-n12-card-group-price.spec.ts` เพิ่มสินค้า P7 แคมเปญ `max_total_orders: 1` ที่ join ครบ → หน้า category
  การ์ด P7 มี `price` ไม่มี `group-price-badge` (reload ภายใน 90 วินาที)
- ☑ AC-618 (GB-N23, กฎ 76) unit `src/gb-n23-group-list.test.ts`: `poolJoinState` ทุกสถานะตามลำดับ (ตาราง), `rankPools` (ใกล้ครบก่อน, เท่ากัน → `ends_at` → token, ไม่ joinable ต่อท้าย), `featuredPool` ข้ามเต็ม/ครบเป้า, `otherJoinableCount`
- ☑ AC-619 (GB-N23, กฎ 77) unit render หน้า (mock data function): 2 pool `ends_at` ต่างกัน → `group-list-item-countdown` สองค่าตรง `ends_at` ของตัวเอง; `sold_out` → `group-list-sold-out`, ไม่มี `group-list-item-join`/`group-create-team-button`;
  ไม่มี joinable (pool) → `group-list-empty`; membership ในกลุ่ม X → แถว X `data-join-state="mine"` มีลิงก์, แถวอื่น `other_group` ไม่มีลิงก์ + `group-list-in-other-group`; ไม่พบแคมเปญ → `notFound`
- ☑ AC-620 (GB-N23) e2e ใหม่ `e2e/gb-n23-group-list.spec.ts` (`evidenceTarget` `{ feature: "r75", taskId: "GB-N23" }`): 3 pool (คืบหน้า 2/5, 0/5, เต็ม `max_people` 2/2 เป้า 3) — pool ที่สองสร้างหลังแก้ `ends_at` ของ Medusa campaign;
  ที่ 390 และ 1280 `/th/group-buy/<id>` → ลำดับแถว 2/5, 0/5, เต็ม; countdown สองแถวแรกต่างกัน; แถวเต็ม `data-join-state="full"` ไม่มีลิงก์; คลิก `group-list-item-join` แถวแรก → `/th/g/<token>`; ไม่ล้นแนวนอน
- ☑ AC-621 (GB-N24, กฎ 78) unit render การ์ด: featured = pool ใกล้ครบที่ joinable (ข้ามเต็ม/ครบเป้า), `group-campaign-more-pools` ข้อความมี N ถูก, N = 0 → ไม่มี; `sold_out` → `data-quota-full`, `group-campaign-quota-full` = constant,
  ไม่มีลิงก์ join/สร้างทีม/more, wrapper รูป `opacity-50`, ไม่มี `opacity-*` บนข้อความ, `group-campaign-link` ไม่ถูกปิด; pool ไม่มีกลุ่มรับ → `group-campaign-no-pool`; product null → ไม่มีการ์ด และไม่มี `home-campaigns` เมื่อไม่มีการ์ดอื่น (AC-598 (4) ปรับ)
- ☑ AC-622 (GB-N24) e2e ใหม่ `e2e/gb-n24-home-group-card.spec.ts` ที่ 390 และ 1280 `/th` (reload ภายใน 90 วินาที): แคมเปญ G1 pool 2 กลุ่ม (1/3, 2/3) → `group-pool-link` ชี้ token ของ 2/3, `group-campaign-more-pools` "ดูอีก 1 กลุ่ม…" ไป `/th/group-buy/<G1>`;
  แคมเปญ G2 `max_total_orders: 1` join ครบ → การ์ดยังแสดง + `group-campaign-quota-full` + `group-campaign-countdown`, ไม่มีปุ่มสร้างทีม, คลิก `group-campaign-link` ไปหน้ารายการ
- ☑ AC-623 (GB-N24) e2e เดียวกัน computed: ทุกข้อความบนการ์ด G2 contrast ≥ 4.5:1 กับพื้น (คำนวณจาก `getComputedStyle`), `group-campaign-quota-full` `color` เท่า element `text-foreground`; e2e เดิมผ่าน: `group-buy-home-campaigns`, `gb-n14-group-card-flash`, `core-30-login-return`, `sfui-21e-action-errors`
- ☑ AC-624 (GB-N25, กฎ 79a) static unit: `src/components/ui/carousel.tsx` ตรงผลของ CLI (`add --dry-run --diff` ว่าง), `embla-carousel-react` pin ตรงตัวใน `apps/storefront/package.json`, ไม่มี import `embla-carousel*` นอก `src/components/**`
- ☑ AC-625 (GB-N25, กฎ 79b–d) e2e ใหม่ `e2e/gb-n25-home-campaigns-layout.spec.ts` (แคมเปญ ≥ 3 ใบ): 390 → ทุก `home-campaigns-item` `top` เท่ากัน, ใบที่สองเริ่มก่อนขอบขวา (เห็นบางส่วน), ปัด (`mouse`/`touchscreen` drag หรือ `scrollBy`) แล้วใบที่สองเข้ามาในจอ,
  หน้าไม่ล้นแนวนอน; 1280 → ใบ 1–2 `top` เท่ากัน ใบ 3 `top` มากกว่า, ใบ 1–2 กว้างเท่ากัน; testid การ์ดไม่ซ้ำ (`count` = จำนวนแคมเปญ); e2e เดิมของหน้าแรกผ่าน (`fs-44-flash-campaign-card`, `fs-n5-campaign-quota-full`, AC-623)
- ☑ AC-626 (GB-N26, กฎ 80a–c) unit render `GroupPage`: `closed_early` → ข้อความ + `data-closed-early`; `sold_out`/`full`/`target_reached`/`other_group` → `group-join-unavailable[data-reason]` ไม่มี `group-join-button`;
  `mine` + full → มีฟอร์ม และ**ไม่มี** `group-other-groups-link`; กรณีของกฎ 80a, `group-join-unavailable` ทุก `data-reason` และกลุ่มหมดเวลา/ไม่ open มี `group-other-groups-link` href `/th/group-buy/<campaign_id>` เมื่อแคมเปญยัง live
  (แก้ถ้อยคำตอนปิด r74–r76 จาก "ทุกกรณีมี" ให้ตรงกฎ 80b/80c — review #1121); แคมเปญ `ends_at ≤ now` (กลุ่ม failed/succeeded/หมดเวลา) → **ไม่มี** `group-other-groups-link`
- ☑ AC-627 (GB-N26) e2e ใหม่ `e2e/gb-n26-group-page-edge.spec.ts` ที่ 390 และ 1280: admin fail ก่อนหมดเวลา → ข้อความร้านปิดก่อน + `group-other-groups-link` คลิกแล้วได้หน้ารายการ (ไม่ใช่ 404);
  แคมเปญเต็ม → `data-reason="sold_out"`; ลูกค้าที่อยู่กลุ่ม A เปิดลิงก์กลุ่ม B → `other_group`; แคมเปญที่ admin ตั้ง `ended` และ Medusa campaign `ends_at` ผ่านแล้ว → ไม่มี `group-other-groups-link`
- ☑ AC-628 (GB-N26, กฎ 80e) unit: data function คืนสินค้าว่าง → `group-product-unavailable`; reject → `group-product-load-error`; ทั้งสองไม่มีฟอร์ม join; หน้ารายการใช้ผลเดียวกัน

### Non-functional (r75)
- concurrency: กฎ 70 ใช้ lock เดิม (ไม่มี lock ใหม่); กฎ 69 อ่านอย่างเดียว (race เหลือแค่กลุ่มว่าง — ยอมรับ); กฎ 71c ตรวจก่อนเขียน (CLAUDE.md บทเรียน #813)
- scale: `campaigns/active` query คงที่ ≤ 3 (`query.graph` 2 + count แบบ GROUP BY 1 ครั้งผ่าน `countActiveMembershipsByCampaign` บน index `(campaign_id, customer_id)` — ไม่ขึ้นกับจำนวนแคมเปญ); หน้ารายการ no-store 1 request ต่อการเปิด — ไม่เพิ่ม infra/cache
- ข้อมูลหน้าแรก (featured pool, `sold_out`) ค้างได้ ≤ ~90 วินาที (ADR-017) — หน้ารายการ/`/g/` อ่านสด และ backend ตัดสินจริงตอน join/สร้าง
- observability: migration script log warn; ไม่มี alert ใหม่
- dependency ใหม่ 1 ตัว (`embla-carousel-react`) — ADR-055, `minimumReleaseAge` ≥ 24 ชม.

### Test plan (r75)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| integration http | ใหม่ `gb-n16-create-group-guards.spec.ts` · unit storefront `teamCreateFailure` | AC-606, 607 |
| unit + integration | `modules/group_buy/__tests__/join*.unit.spec.ts` · ใหม่ `gb-n17-join-target-reached.spec.ts` | AC-608, 609 |
| unit + integration | ใหม่ `target-reachable.unit.spec.ts` · `group-buy-campaigns.spec.ts` · migration script spec | AC-610–612 |
| unit + e2e admin | `group-buy-form` unit · e2e admin campaign form | AC-613 |
| integration http | `group-buy-public.spec.ts` (ขยาย) · fail spec | AC-614–616 |
| unit + e2e | `gb-n12-*` (ขยาย) | AC-617 |
| unit + e2e | ใหม่ `src/gb-n23-*` · `e2e/gb-n23-group-list.spec.ts` | AC-618–620 |
| unit + e2e | ใหม่ `src/gb-n24-*` · `e2e/gb-n24-home-group-card.spec.ts` | AC-621–623 |
| static + e2e | ใหม่ `src/gb-n25-*` · `e2e/gb-n25-home-campaigns-layout.spec.ts` | AC-624–625 |
| unit + e2e | ใหม่ `src/gb-n26-*` · `e2e/gb-n26-group-page-edge.spec.ts` | AC-626–628 |

qa (owner ขอดูภาพในแชททุกครั้ง): task ที่มี UI เก็บภาพก่อน (develop ณ commit ฐาน)/หลังที่ **390 และ 1280** — commit ≤ 5 รูป/task ใน `docs/evidence/r75/<TASK>/`
(PNG ≤ 300KB, `before-<page>-<w>.png`/`after-<page>-<w>.png`, รัน `test:e2e:unit evidence-budget`), ที่เกินส่ง owner ในแชทพร้อมชื่อหน้า/ความกว้าง ·
GB-N19 = ฟอร์ม admin มี error · GB-N22 = การ์ด PLP ของแคมเปญเต็ม · GB-N23 = หน้ารายการ (ปกติ + สิทธิ์หมด) · GB-N24 = การ์ดหน้าแรก (featured + สิทธิ์หมด + ไม่มีกลุ่มรับ) ·
GB-N25 = ส่วนแคมเปญ (390 ก่อน/หลังปัด, 1280 2 ใบต่อแถว) · GB-N26 = `/g/` ร้านปิดก่อน + เข้าร่วมไม่ได้

### Tasks (r75)
| ID | Task | ไฟล์หลัก | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| GB-N16 | ☑ #1092 (train #1098) สร้างกลุ่ม: แคมเปญเต็ม / อยู่กลุ่มอื่น → 409 (กฎ 69) | `workflows/group-buy/create-group.ts`, test | ~50 + ~180 | AC-606–607 | PR เอกสาร r75 | — |
| GB-N17 | ☑ #1095 (train #1098) join ปิดรับเมื่อครบเป้า ใต้ lock (กฎ 70) | `utils/join.ts`, `join-group.ts` (`validateJoinStep`), `errors.ts`, `error-handler` allow-list, storefront `group-join-error.ts`, test | ~40 + ~180 | AC-608–609 | PR เอกสาร | — |
| GB-N18 | ☑ #1096 (train #1098) ค่าที่ไม่มีทางครบเป้า → 400 (สร้าง/แก้) + migration script log (กฎ 71) | ใหม่ `utils/target-reachable.ts`, `validators.ts`, `campaign.ts`, ใหม่ `migration-scripts/group-buy-unreachable-target.ts`, `docs/ops/production.md`, test | ~110 + ~250 | AC-610–612 | PR เอกสาร | — |
| GB-N19 | ☑ #1101 ฟอร์ม admin แสดง error ใต้ช่องที่ขัดกัน (กฎ 72) | `admin/lib/group-buy-form.ts`, `create-campaign.tsx`, `admin/i18n/json/{en,th}`, test | ~60 + ~150 | AC-613 | GB-N18 | ✓ admin 390+1280 |
| GB-N20 | ☑ #1093 (train #1098) `sold_out` ใน Campaign สาธารณะ (กฎ 73) | `modules/group_buy/service.ts` (`countActiveMembershipsByCampaign`), `campaigns/active/route.ts`, `groups/[token]/route.ts`, `public-campaign.ts`, test | ~70 + ~190 | AC-614–615 | PR เอกสาร | — |
| GB-N21 | ☑ #1094 (train #1098) `failed_at` + `closed_early` (กฎ 74) | `models/group-buy-group.ts` + migration, `group-outcome.ts`, `public-campaign.ts`, test | ~50 + ~150 | AC-616 | PR เอกสาร | — |
| GB-N22 | ☑ #1109 (train #1114) `cardGroupPrice` ข้ามแคมเปญ `sold_out` + type (กฎ 75) | `lib/util/card-group-price.ts`, type ใน `group-page.ts`/`home-campaigns.ts`, test เดิมของ GB-N12 | ~15 + ~90 | AC-617 | **GB-N12** (r74), GB-N20 | ✓ 390+1280 |
| GB-N23 | ☑ #1116 หน้ารายการกลุ่ม `/<cc>/group-buy/<id>` + helper `group-list.ts` (กฎ 76–77) | ใหม่ `app/[countryCode]/(main)/group-buy/[campaignId]/page.tsx`, ใหม่ `modules/group-buy/components/group-list/*`, ใหม่ `lib/util/group-list.ts`, `lib/data/group-buy.ts`, test | ~170 + ~330 (ถ้าวัด diff แล้วเกิน ~400 → แยก PR: helper `group-list.ts` + unit AC-618 ก่อน แล้วหน้า + AC-619–620 เป็น task ถัดไปตามเลข follow-up ว่าง แจ้ง planner) | AC-618–620 | GB-N22 | ✓ 390+1280 |
| GB-N24 | ☑ #1119 (train #1123) การ์ดหน้าแรก: กลุ่มใกล้ครบ + "ดูอีก N กลุ่ม" + สิทธิ์หมดจาง + ไม่มีกลุ่มรับ + ซ่อนเมื่อไม่มีสินค้า (กฎ 78) | `campaigns/group-campaign-card.tsx`, client wrapper ของ GB-N14, `lib/util/home-campaigns.ts` (ลบ `firstPool`), `src/gb-n14-*.test.tsx` (AC-598 (4)), test | ~110 + ~320 (ถ้าเกิน ~400 → แยก PR: unit AC-621 + การ์ดก่อน, e2e AC-622–623 เป็น task ถัดไปตามเลข follow-up ว่าง แจ้ง planner) | AC-621–623 | **GB-N14** (r74), GB-N23 | ✓ 390+1280 |
| GB-N25 | ☑ #1125 ส่วน `home-campaigns` มือถือปัด / เดสก์ท็อป 2 ใบต่อแถว (กฎ 79) | `campaigns/index.tsx`, ใหม่ `src/components/ui/carousel.tsx` (CLI — ไม่ overwrite `ui/button.tsx`), `e2e/support/shadcn-ui.json` (sha256 — spec 09 AC-19), wrapper ใน `src/components/`, `package.json`/lockfile, test | ~60 + ~220 | AC-624–625 | GB-N24, **FS-N5** (r74) | ✓ 390+1280 |
| GB-N26 | ☑ #1121 (train #1123) `/g/`: ร้านปิดก่อน, เข้าร่วมไม่ได้ก่อนกด, ลิงก์ดูกลุ่มอื่น, สินค้าไม่ขายใน region (กฎ 80) | `g/[token]/page.tsx`, `group-buy/components/group-page/index.tsx`, `lib/util/group-page.ts`, `lib/data/products.ts` หรือ data function ใหม่, test | ~120 + ~330 (ถ้าเกิน ~400 → แยก PR: unit AC-626/628 + หน้าก่อน, e2e AC-627 เป็น task ถัดไปตามเลข follow-up ว่าง แจ้ง planner) | AC-626–628 | GB-N21, GB-N23 | ✓ 390+1280 |

ลำดับ: backend GB-N16 ∥ GB-N17 ∥ GB-N18 ∥ GB-N20 ∥ GB-N21 (เริ่มได้หลัง PR เอกสารนี้ — ไม่ชน r74) → GB-N19 หลัง GB-N18 · storefront หลัง r74 merge ส่วนที่เกี่ยว:
GB-N22 (หลัง GB-N12 + GB-N20) → GB-N23 → (GB-N24 หลัง GB-N14 ∥ GB-N26 หลัง GB-N21) → GB-N25 (หลัง GB-N24 + FS-N5) ·
ต้องสอดคล้องกับของที่ r74 สร้าง: `cardGroupPrice`/`flashPriceAbsent` ของ GB-N12 (ห้ามเขียนเงื่อนไขซ้ำ), client wrapper ของ GB-N14 (ตัดสินการ์ดที่ render ได้ที่เดียว), `FLASH_ITEM_QUOTA_FULL_TEXT` + แนวจางของ FS-N5 ·
ไฟล์ร่วม: `group-join-error.ts` GB-N17 ↔ GB-N26 · `public-campaign.ts` GB-N20 ↔ GB-N21 · `group-page.ts` GB-N12 → GB-N22 → GB-N26 · `campaigns/*` GB-N14 → GB-N24 → GB-N25 · `e2e/support/group-buy.ts` ตัวหลัง sync เก็บทุกฝั่ง ·
ก่อน push รัน e2e ทุก spec ที่อ้างหน้าที่แตะ (grep path + testid — `/g/`, หน้าแรก, category) · closure: GB-N16..N21 backend-tests (GB-N17 แตะ storefront ด้วย); GB-N22..N26 storefront · × feature: ไม่แตะ

### Open questions (r75)
- ☑ **Q-R75-1** (owner ตอบ ก 2026-12-25) (GB-N17, ADR-009 ภาคผนวก r75) กลุ่มครบเป้าแล้ว (ยังไม่เปลี่ยนเป็น succeeded) ใครยังสั่งเพิ่มได้: (ก) **[แนะนำ]** ปิดรับทุกคนรวมสมาชิกเดิม — ตรงกับ "ครบเป้า = สำเร็จทันที",
  หลัง succeeded สมาชิกเดิมก็สั่งเพิ่มไม่ได้อยู่แล้ว ผลไม่ขึ้นกับจังหวะ subscriber · (ข) ปิดเฉพาะคนใหม่ สมาชิกเดิมสั่งเพิ่มได้จนสถานะเปลี่ยน (ผลขึ้นกับจังหวะ ms–วินาที)
- ☑ **Q-R75-2** (owner ตอบ ก 2026-12-25) (GB-N25, ADR-055) ปัดด้านข้าง: (ก) **[แนะนำ]** shadcn `carousel` + dependency `embla-carousel-react` (ตามหลัก shadcn add ก่อน, a11y/keyboard มาให้) · (ข) CSS `overflow-x-auto snap-x` ไม่มี dependency (เขียนเอง ไม่มีตัวช่วย a11y)
- ☑ **Q-R75-3** (owner ตอบ ก 2026-12-25) (GB-N24) แคมเปญ pool ที่ไม่มีกลุ่มรับสมาชิกใหม่: (ก) **[แนะนำ]** แสดงการ์ด + "ยังไม่มีกลุ่มที่รับสมาชิกใหม่" (แบบเดียวกับสิทธิ์หมด — คนมาจากประกาศ) · (ข) ซ่อนการ์ด (แบบกฎ 65 Q3)
- ☑ **Q-R75-4** (owner ตอบ ก 2026-12-25) (GB-N24, GB-N26) สินค้าไม่ขายใน region: (ก) **[แนะนำ]** ซ่อนการ์ดหน้าแรก (แก้กฎ 67b) + `/g/` และหน้ารายการมีข้อความ · (ข) แสดงการ์ดไม่มีรูป/ราคา + ข้อความ
- ☑ **Q-R75-5** (owner ตอบ ก 2026-12-25) (GB-N23) ที่อยู่หน้ารายการกลุ่ม: (ก) **[แนะนำ]** หน้าใหม่ `/<cc>/group-buy/<campaign_id>` แบบ `/flash-sales/<id>` (แทน Q15 เฉพาะ "ไม่มีหน้าต่อแคมเปญ"; ยังไม่มีหน้ารวมทุกแคมเปญ) ·
  (ข) ขยาย `/g/<token>` ด้วยส่วน "กลุ่มอื่น" (ไม่มีทางเข้าจากการ์ดเมื่อไม่มี pool)
- ☑ **Q-R75-6** (owner ตอบ ก 2026-12-25) (GB-N24) คลิกชื่อการ์ด (รวมตอนสิทธิ์หมด) ไป: (ก) **[แนะนำ]** หน้ารายการกลุ่ม · (ข) PDP
- planner ตัดสินแทน (แจ้ง owner): `sold_out` เป็น boolean ไม่ส่งยอด (กฎ 73) · "ร้านปิดก่อน" ใช้ field `failed_at` (กฎ 74) · การ์ดคงนับถอยหลังของแคมเปญ ส่วนนับถอยหลังของแต่ละกลุ่มอยู่หน้ารายการ ·
  error `GB_MAX_TOTAL_ORDERS_REACHED` คงข้อความเดิม "แคมเปญนี้ครบจำนวนออเดอร์แล้ว" · แก้คอนฟิกไม่มีฟอร์ม admin (API 400 อย่างเดียว)

## Follow-up หลัง r76 — spec 04 (r77 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review/qa r74/r75 ตอนปิดรอบ 2026-12-26 (develop `36cf4536`) · Status: done (☑ GB-N27..N37, N39, N40 #1132–#1160 ผ่าน train #1142 → #1152, #1145 → #1152, #1157, #1159, #1162 — ปิด r77 2026-12-26) ·
กฎ 81–93 · AC-672–679, 691–694, 698–703, 706–711, 716–717, 725–729 (☑ ทั้งหมด) · AC-704–705 จองไว้ให้ GB-N39 แต่ไม่ได้ใช้ (ไม่มี AC เลขนี้) · ไม่ใช้เลข GB-N38 (ชนกับ code ทดสอบ `GB-N38` ใน `core-n38-inactive-code-keeps-flash.spec.ts`)

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| GB-N27 | หน้า `/g/` ไม่รู้ status ของแคมเปญ (group view GB-11 ไม่ส่ง): admin ตั้ง `ended` ก่อน `ends_at` → `group-other-groups-link` พาไป 404 และฟอร์ม join ยังขึ้นในกลุ่มที่ยัง open → ส่ง status/ตัดสินจากแคมเปญ | review #1121, qa #1121 (O3) | — | ☑ #1132 (train #1142 → #1152) (กฎ 81, AC-672–674) |
| GB-N28 | ซ่อน `group-share-link` เมื่อกลุ่มเข้าร่วมไม่ได้ (เต็ม/สิทธิ์หมด/ครบเป้า/สินค้าไม่ขายใน region) | qa #1121 (O1) | — | ☑ #1133 (train #1142 → #1152) (กฎ 82, AC-675–676) |
| GB-N29 | หลัง join ได้ 409 ข้อความ "กลุ่มนี้เต็มแล้ว" ขึ้นซ้ำสองที่ (`group-join-error` + `group-join-unavailable`) → แสดงที่เดียว | qa #1121 (O2) | — | ☑ #1134 (train #1142 → #1152) (กฎ 83, AC-677–678) |
| GB-N30 | carousel `home-campaigns` ไม่เคารพ `prefers-reduced-motion` (ตั้ง duration/jump ผ่าน wrapper ใน `src/components/`) + ทดสอบปัดบน iOS Safari จริง | qa #1125 | — | ☑ #1147 (train #1157) (กฎ 86, AC-698–699; iOS Safari จริงรอ owner) |
| GB-N31 | e2e `gb-n25-home-campaigns-layout` เพิ่ม `expectMobileRow` ที่ 768 (ช่วง 640–1023) | review #1125 | — | ☑ #1148 (train #1157) (กฎ 87, AC-700) |
| GB-N32 | `pnpm dlx shadcn@4.23.1 add progress` แล้วใช้ร่วม `/g/` (`group-page/index.tsx`) และหน้ารายการ (`group-list-item.tsx`) + `e2e/support/shadcn-ui.json` | review #1116 | — | ☑ #1149 (train #1157) (กฎ 88, AC-701–703) |
| GB-N33 | `CreateTeamButton` login แล้วกลับหน้าแรก ไม่กลับหน้าที่กด (หน้ารายการกลุ่ม) — ต้องปรับ `core-30-login-return` ที่ผูกพฤติกรรมเดิม (กฎ 85, AC-691–692) | builder #1116 | — | ☑ #1140 (train #1145 → #1152) |
| GB-N34 | หน้ารายการกลุ่มเรียก `listGroupBuyMemberships()` แม้ไม่ login (ได้ 401) → ข้ามเมื่อไม่มี auth cookie | review #1116 | — | ☑ #1135 (train #1142 → #1152) (กฎ 84, AC-679) |
| GB-N35 | test/hygiene backend r75: integration GB-N17 เคสเป้า units/orders ปิดรับ (ลบ `progress_*` จาก fields แล้วไม่มี test ล้ม), AC-614 leave ผ่าน route แทน service ตรง, `COUNTED_`/`ACTIVE_MEMBERSHIP_STATUSES` import จากแหล่งเดียว | review #1093, #1095, #1092 | — | ☑ #1150 (train #1157) (กฎ 90, AC-706–708) |
| GB-N36 | ฟอร์ม admin แคมเปญ (GB-N19): แก้ช่องหนึ่งแล้ว error ของอีกช่องในชุดเดียวกันค้างจน submit ใหม่ → `clearErrors` ทั้งชุด + ถ้อยคำ ">" กับ "เกิน" ให้ตรงกัน | review #1101 | — | ☑ #1151 (train #1157) (กฎ 91, AC-709–711) |
| GB-N37 | hygiene storefront r74/r75: ลำดับเช็ก `flashCampaignId` กับกลุ่มใน `product-preview` ส่วนรูป/ราคาให้ตรงกัน (+ `<div>` ครอบรูปที่ไม่ต้องมี), `group-campaign-gate` ใช้ `CardFlashState` ร่วม, e2e `gb-n12` afterAll ลบข้อมูลแม้ end แคมเปญล้ม, `gb-n23` assert ไม่มี `group-list-empty` เมื่อ `sold_out` (กฎ 92, AC-716–717) | review #1100, #1105, #1089, #1116 | — | ☑ #1155 (train #1159) |
| GB-N39 | หน้า `/g/` ของแคมเปญที่ไม่ live (admin ปิด/หมดเวลา) ยังแสดงนับถอยหลัง/ความคืบหน้าของกลุ่ม → แสดงแค่สินค้า + "แคมเปญนี้สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า; sold_out ที่ยัง live คงเดิม (owner Q-GB-N39 2026-12-26 · ข้ามเลข GB-N38 — ดูหมายเหตุด้านบน) | review #1132–#1134 | GB-N27, GB-N28, GB-N29 | ☑ #1144 (train #1152) (กฎ 89, AC-693–694) |
| GB-N40 | hygiene กลุ่มหลัง r77: e2e `gb-n27` ยอม `?v_id=` ท้าย URL หน้าสินค้า, JSDoc `GROUP_CAMPAIGN_ENDED_LABEL`, หมายเหตุกฎ 81(b)/82(b) → 89, `/g/` หน้าสิ้นสุดไม่อ่านลูกค้า/membership, Progress เคารพ `prefers-reduced-motion`, unit GB-N34 reset ตัวนับ, unit AC-677 render หน้าจริง, unit `membership-status` ตรวจ import ด้วย AST, `LiveCardGroup` ใช้ `useCardFlashState` | review/qa #1144, #1135, #1132–#1134, #1149, #1150, #1155 | GB-N39 | ☑ #1160 (train #1162) (กฎ 93, AC-725–729) |

#### GB-N27 — `/g/` รู้ว่าแคมเปญจบแล้ว (กฎ 81, AC-672–674)
81. (GB-N27 — **แก้กฎ 80b–c**) `GET /store/group-buy/groups/:token` (GB-11) เพิ่ม `campaign.live: boolean` = `isCampaignLive` ตัวเดียวกับ `campaigns/active` (กฎ 28c: status `active`
    และ `starts_at` null หรือ ≤ now และ `ends_at` > now) — ไม่ส่ง status ดิบของ admin; `campaigns/active` คง allow-list เดิม (live เสมอ — ไม่เพิ่ม key) · storefront:
    (a) `groupCampaignLive` = `live !== false` และเงื่อนไขวันที่เดิม (ไม่มี `live` — backend เก่า → วันที่อย่างเดียว) → `group-other-groups-link` ไม่แสดงเมื่อ admin ตั้ง `ended` ก่อน `ends_at`
    (b) กลุ่ม `open` ยังไม่หมดเวลา, แคมเปญเริ่มแล้ว แต่ไม่ live → ไม่มีฟอร์ม join (`GroupJoin` ยัง mount แบบ `joinable=false` ตาม qa #238 D2) และแสดง `group-join-unavailable`
        `data-reason="campaign_ended"` ข้อความ "แคมเปญนี้สิ้นสุดแล้ว" — **มาก่อน**สถานะของกฎ 80b ทุกตัว (รวม `mine` — backend ปฏิเสธทุกคน 400 `not_allowed` ตามกฎ 10);
        แคมเปญยังไม่เริ่ม → พฤติกรรมเดิมของกฎ 49 (`group-starts-at`) ไม่ขึ้นข้อความนี้
        (หมายเหตุ GB-N40: ข้อ (b) ถูกแทนด้วยกฎ 89 (GB-N39) — แคมเปญเริ่มแล้วแต่ไม่ live แสดงหน้าสิ้นสุด `group-campaign-ended` ไม่มี `GroupJoin`/`data-reason="campaign_ended"`; ข้อ (a) คงเดิม)
- ☑ AC-672 (กฎ 81) integration `group-buy-public.spec.ts`: กลุ่ม pool ของแคมเปญ live → `campaign.live: true`; admin ตั้ง `ended` (ends_at ยังไม่ถึง) → `false`, `group.status` = `open`,
  response ไม่มี status ของแคมเปญ, แคมเปญไม่อยู่ใน `campaigns/active`; ชุด key ของ campaign ใน view = allow-list ของ AC-614 + `live` (AC-46, AC-615 ปรับ)
- ☑ AC-673 (กฎ 81) (ส่วน `campaign_ended` แก้โดย GB-N39 กฎ 89 → `group-campaign-ended`) unit `src/gb-n26-group-page-edge.test.tsx` (describe GB-N27): `live: false` → `group-join-unavailable[data-reason="campaign_ended"]` ข้อความไทย ไม่มีฟอร์ม/ลิงก์กลุ่มอื่น;
  ชนะ `sold_out`/`full`/`mine`; กลุ่ม failed + `live: false` → ไม่มีลิงก์; `live: true` → พฤติกรรมเดิม; ยังไม่เริ่ม → `group-starts-at` ไม่มีข้อความนี้
- ☑ AC-674 (กฎ 81) (ส่วน `campaign_ended` แก้โดย GB-N39 กฎ 89 → `group-campaign-ended`) e2e ใหม่ `e2e/gb-n27-group-campaign-ended.spec.ts` ที่ 390 และ 1280: admin ตั้ง `ended` ก่อน `ends_at` → `/th/g/<token>` `group-status[data-status="open"]`,
  `data-reason="campaign_ended"` ข้อความไทย, ไม่มี `group-join`/`group-join-button`/`group-other-groups-link`, หน้าไม่ล้นแนวนอน

#### GB-N28 — ลิงก์แชร์เฉพาะกลุ่มที่ยังเข้าร่วมได้ (กฎ 82, AC-675–676)
82. (GB-N28 — **แก้กฎ 29e ส่วนลิงก์แชร์**; เดิม "ซ่อนเมื่อกลุ่มไม่ open หรือเลย `ends_at`") `group-share-link` + `group-share-copy` แสดงเมื่อครบทุกข้อ:
    (a) `poolJoinState` แบบ**ไม่ระบุลูกค้า** (`myGroupId: null`, `inOtherGroup: false`) = `joinable` — ซ่อนเมื่อกลุ่มไม่ open/หมดเวลา, `sold_out`, `target_reached`, `full`
        (รวมสมาชิกของกลุ่มที่เต็มแล้ว); ผู้ดูที่อยู่กลุ่มอื่น (`other_group`) หรือเป็นสมาชิก (`mine`) ของกลุ่มที่ยังรับคน **ยังเห็น** (เพื่อนยังเข้าร่วมได้)
    (b) แคมเปญไม่จบตามกฎ 81 (`groupCampaignLive` หรือยังไม่เริ่ม — กลุ่มของแคมเปญที่ยังไม่เริ่มแชร์ล่วงหน้าได้ตามเดิม)
        (หมายเหตุ GB-N40: ตั้งแต่กฎ 89 (GB-N39) แคมเปญที่จบแล้วเข้าหน้าสิ้นสุดซึ่งไม่มีส่วนแชร์เลย — ข้อนี้จึงมีผลผ่านกฎ 89 ไม่ใช่เงื่อนไขของ `shareable`)
    (c) สินค้าไม่ใช่ "ไม่ขายใน region" (`{ product: null }` ของกฎ 80e); โหลดสินค้าล้ม (`{ error: true }` — ชั่วคราว) ยังแสดง
- ☑ AC-675 (กฎ 82) unit `src/gb-n26-group-page-edge.test.tsx` (describe GB-N28): `sold_out`/`full`/`target_reached`/`live: false`/สินค้าว่าง/สมาชิกของกลุ่มเต็ม → ไม่มี `group-share-link`/`group-share-copy`;
  กลุ่มปกติ/ผู้ดูอยู่กลุ่มอื่น/สมาชิกของกลุ่มที่ยังรับคน/โหลดสินค้าล้ม/แคมเปญยังไม่เริ่ม → มี href `/th/g/<token>`
- ☑ AC-676 (กฎ 82) e2e `gb-n26-group-page-edge.spec.ts` (ขยาย): `sold_out` → ไม่มี `group-share-link`; ลูกค้าในกลุ่ม A เปิดกลุ่ม B → มี `group-share-link` ของ B ·
  `gb-n27-group-campaign-ended.spec.ts`: แคมเปญจบ → ไม่มี `group-share-link`; e2e เดิม `group-buy-group-page`/`group-buy-not-started`/`group-buy-home-campaigns`/`sfui-5e-features` ผ่าน

#### GB-N29 — ข้อความเข้าร่วมไม่ได้แสดงที่เดียว (กฎ 83, AC-677–678)
83. (GB-N29 — **แก้กฎ 80b ส่วนที่แสดง**) `group-join-unavailable` ของกฎ 80b/81 ส่งเป็น prop `unavailableNotice` ให้ `GroupJoin` (ที่ยัง mount แบบ `joinable=false` เพื่อคง error ตาม qa #238 D2 / GB-N26):
    `joinable=false` และ**มี** error ของ join ที่เพิ่งล้ม → แสดง `group-join-error` อย่างเดียว (error ล่าสุดชนะ — เช่น 409 `GB_GROUP_FULL` แล้วหน้า render ใหม่เป็น `full` ได้ "กลุ่มนี้เต็มแล้ว" ครั้งเดียว);
    ไม่มี error → แสดง `group-join-unavailable` ตามเดิม (testid/`data-reason`/ข้อความไม่เปลี่ยน) · `GroupJoin` ไม่ mount (สินค้าไม่ขายใน region/โหลดล้ม) → หน้าแสดง `group-join-unavailable` เอง
- ☑ AC-677 (กฎ 83) unit `group-join.test.tsx`: join ได้ `GB_GROUP_FULL` แล้ว render ใหม่ `joinable=false` + `unavailableNotice` → `group-join-error` 1 ตัว ข้อความเดิม, ไม่มี `group-join-unavailable`,
  ข้อความกลุ่มเต็มปรากฏครั้งเดียว; mount ใหม่โดยไม่มี error → `group-join-unavailable[data-reason]` ไม่มีฟอร์ม · unit เดิมของ GB-N26 (AC-626) ผ่าน
- ☑ AC-678 (กฎ 83) e2e `group-buy-join.spec.ts` (ขยายเคส 409 `GB_GROUP_FULL`): หลังปุ่ม join หาย (หน้า render ใหม่) `group-join-error` ยังเป็นข้อความกลุ่มเต็ม และ `group-join-unavailable` = 0

#### GB-N34 — หน้ารายการกลุ่มไม่อ่าน membership ตอนไม่ login (กฎ 84, AC-679)
84. (GB-N34 — **แก้กฎ 77a ส่วน "ลูกค้าที่ login"**) หน้า `/<cc>/group-buy/<id>` เรียก `listGroupBuyMemberships()` (GB-8) **เฉพาะเมื่อ** `retrieveCustomer()` คืนลูกค้า
    (แบบหน้า `/g/` ของ GB-N26) — ไม่ login หรือ `retrieveCustomer` ล้ม → ไม่ยิง request (เดิมได้ 401 ทุกครั้ง) และ `myGroupId` = null (ไม่รู้ = ไม่ซ่อนอะไร ตามเดิม)
- ☑ AC-679 (กฎ 84) unit `src/gb-n23-group-list-page.test.tsx`: ไม่ login → `listGroupBuyMemberships` 0 ครั้ง ทุกแถวตามสถานะแบบไม่ระบุลูกค้า; login → 1 ครั้ง และแถวของตัวเองเป็น `mine`;
  `retrieveCustomer` reject → 0 ครั้ง · unit เดิมของ AC-619 ผ่าน (ตั้งลูกค้าที่ login ในเคสที่มี membership)

### Business rules (follow-up หลัง r76 — spec 04)
85. (GB-N33 — builder #1116) ลูกค้าที่ยังไม่ login กด `group-create-team-button` (`modules/home/components/campaigns/create-team-button.tsx` — การ์ดหน้าแรก/carousel และหน้ารายการกลุ่ม
    `/<cc>/group-buy/<campaign_id>`) → `loginPathForReturn(<cc>, safeReturnTo(<pathname ของหน้าที่กด>) ?? "/<cc>")` (path จาก `usePathname`, ไม่มี query) แล้ว login สำเร็จกลับหน้านั้น
    ตามกลไกเดิมของ spec 01 กฎ 87/165 (CORE-30/CORE-103) — แทนค่า hard-code หน้าแรกเดิม; หน้าแรกได้ `/<cc>` เท่าเดิม; หลังกลับ**ไม่**สร้างทีมให้อัตโนมัติ (คงกฎ 87)
    และปุ่มคง disabled จนเปลี่ยนหน้า (GB-7c กฎ 29g)

### Acceptance criteria (follow-up หลัง r76 — spec 04)
- ☑ AC-691 (GB-N33, กฎ 85) unit render ของจริง `src/gb-n33-create-team-login-return.test.tsx` (action คืน `unauthorized`): pathname `/th/group-buy/gbc_1` → `router.push(loginPathForReturn("th", "/th/group-buy/gbc_1"))`
  (ล้มบน develop — ได้ `/th`); `/th` → `/th`; path ที่ `safeReturnTo` ไม่รับ (`/th/account`) → `/th`; action ครั้งเดียวและปุ่ม disabled หลังกด
- ☑ AC-692 (GB-N33, กฎ 85) e2e `e2e/core-30-login-return.spec.ts`: test หน้าแรกของ AC-123 คงเดิม (`return_to` = `/th`, กลับ `/th`, ทีมไม่เพิ่ม — setup แคมเปญย้ายเป็น helper `teamCampaign`)
  + test ใหม่ หน้ารายการกลุ่ม: ไม่ login กดสร้างทีมที่ `/th/group-buy/<id>` → `return_to` = path นั้น → login → กลับ path นั้นไม่มี query, ปุ่มสร้างทีมยังอยู่ และจำนวนทีม = 0 (ล้มบน develop)

#### GB-N39 — หน้า `/g/` ของแคมเปญที่สิ้นสุดแล้ว (กฎ 89, AC-693–694)
89. (GB-N39 — **แทนกฎ 81(b)**; owner Q-GB-N39 2026-12-26) แคมเปญ**เริ่มแล้วแต่ไม่ live** (`!groupCampaignLive && !groupNotStarted` — admin ตั้ง `ended`/`live: false`
    หรือเลย `ends_at` ของแคมเปญ) → หน้า `/<cc>/g/<token>` แสดง**เฉพาะ** ชื่อแคมเปญ (h1), สินค้าตามกฎ 80e (`group-product`/`group-product-unavailable`/`group-product-load-error`),
    `group-campaign-ended` ข้อความ "แคมเปญนี้สิ้นสุดแล้ว" และ `group-ended-product-link` ไป `/<cc>/products/<handle>` (เฉพาะเมื่อโหลดสินค้าได้) — **ไม่มี** ป้ายแบบกลุ่ม, `group-discount`,
    `group-status`, `group-progress`, `group-member-count`, `group-countdown`, `GroupJoin`/`group-join-unavailable`, `group-other-groups-link`, `group-share-link`
    · มาก่อนสถานะกลุ่มทุกตัว (open/succeeded/failed/ร้านปิดก่อน) และสถานะของกฎ 80b (รวม `sold_out`/`mine`) — สมาชิกที่จ่ายแล้วดูผลในหน้าคำสั่งซื้อ (ไม่แตะ)
    · `group-join-unavailable[data-reason="campaign_ended"]` ของกฎ 81(b) เลิกใช้ (แทนด้วย `group-campaign-ended`); กฎ 81(a) และ `campaign.live` ของ backend คงเดิม
    · แคมเปญยัง live แต่โควตาหมด (`sold_out`) → พฤติกรรมเดิม (นับถอยหลัง + "สิทธิ์หมดแล้ว" + ความคืบหน้า); ยังไม่เริ่ม → กฎ 49 เดิม
    · หน้าแรก/หน้ารายการซ่อนแคมเปญที่ไม่ live อยู่แล้ว (ยืนยัน ไม่แก้): `campaigns/active` คืนเฉพาะแคมเปญ live (AC-45 draft/ยังไม่เริ่ม/หมดเวลา, AC-672 admin `ended`)
      แต่คงแคมเปญ `sold_out` (AC-614); หน้ารายการ `/group-buy/<id>` อ่าน no-store แล้ว `notFound` เมื่อไม่อยู่ในรายการ (AC-619); การ์ดหน้าแรกค้างได้ตาม cache ADR-017
- ☑ AC-693 (กฎ 89) unit `src/gb-n26-group-page-edge.test.tsx` (describe GB-N39): `live: false` กลุ่ม open / หมดเวลา (open, succeeded, failed ร้านปิดก่อน) / ชนะ `sold_out` + กลุ่มเต็ม + `mine`
  → `group-campaign-ended` ข้อความไทย + `group-product` + `group-ended-product-link` href `/th/products/<handle>` และไม่มี testid ของกลุ่มทั้ง 12 ตัว; สินค้าไม่ขายใน region/โหลดล้ม → ข้อความกฎ 80e
  ไม่มีลิงก์หน้าสินค้า; `sold_out` + live → นับถอยหลัง + `data-reason="sold_out"` ไม่ใช่หน้าสิ้นสุด; ยังไม่เริ่ม → `group-starts-at` · describe GB-N27 ปรับเป็น `group-campaign-ended`
- ☑ AC-694 (กฎ 89) e2e `gb-n27-group-campaign-ended.spec.ts` (ปรับ) ที่ 390 และ 1280: admin ตั้ง `ended` ก่อน `ends_at` → `group-campaign-ended` + `group-product` + `group-ended-product-link`
  (คลิกแล้วไปหน้าสินค้า), ไม่มี `group-status`/`group-progress`/`group-member-count`/`group-countdown`/`group-join`/`group-share-link`/`group-other-groups-link`, ไม่ล้นแนวนอน;
  `/th/group-buy/<id>` ของแคมเปญนั้น = 404 · `gb-n26-group-page-edge.spec.ts` แคมเปญหมดเวลา → `group-campaign-ended` ไม่มี `group-progress`; e2e อื่นที่อ้าง `/g/` ผ่าน

#### GB-N30 — carousel `home-campaigns` เคารพ prefers-reduced-motion (กฎ 86, AC-698–699)
86. (GB-N30 — เพิ่มจากกฎ 79b) wrapper `SwipeRow` (`src/components/carousel.tsx`; `ui/carousel.tsx` ตรงผล CLI ไม่แก้) อ่าน `(prefers-reduced-motion: reduce)`
    ด้วย `matchMedia` (ฟัง `change` — เปลี่ยนค่าระหว่างเปิดหน้าก็มีผล; ฝั่ง server ถือว่าไม่ reduce) เมื่อ reduce:
    (a) ส่ง option `duration: 0` ให้ Embla → `scrollNext`/`scrollPrev`/ลูกศรคีย์บอร์ดเลื่อนถึงใบถัดไปในเฟรมเดียว (Embla 8.6 ถือ duration 0 เป็น instant);
    (b) หลังปล่อยนิ้ว/เมาส์ (event `pointerUp` — Embla ใช้ความเร็วตายตัวไม่อ่าน option) สั่ง `scrollTo(<snap ที่เลือก>, true)` (jump) หยุดที่ snap ทันที;
    ระหว่างลากใบยังตามนิ้ว (ควบคุมโดยตรง ไม่ใช่ animation) · (c) region มี `data-reduced-motion="true"` เมื่อ option ของ reduce มีผล (e2e รอ attribute นี้);
    ไม่ reduce → option เดิมของกฎ 79 ทุกอย่าง (ไม่มี `duration`, ไม่ฟัง `pointerUp`) · (d) ปัดบน iOS Safari จริง: ในเครื่องไม่มี browser webkit ของ Playwright
    (ห้าม `playwright install` — CLAUDE.md) → owner ทดสอบบนมือถือจริง (ไม่บล็อก task)
- ☑ AC-698 (กฎ 86a–c) unit `src/gb-n30-carousel-reduced-motion.test.tsx` (Carousel ของ shadcn จริง, mock เฉพาะ hook ของ Embla): reduce → option มี `duration: 0` และ option เดิม
  (`align`, `breakpoints`) ยังอยู่, `pointerUp` → `scrollTo(<selected>, true)`; ไม่ reduce → ไม่มี `duration` และ `pointerUp` ไม่ jump; เปลี่ยนค่า media ระหว่างเปิดหน้า → option ตามค่าใหม่
- ☑ AC-699 (กฎ 86) e2e `e2e/gb-n25-home-campaigns-layout.spec.ts` (390, แคมเปญ 3 ใบ): เก็บ `transform` ของ `home-campaigns-list` ทุก animation frame 20 เฟรมใน page เดียวกับการสั่ง —
  ไม่ reduce: ลูกศรขวา → มีค่ากลางทาง > 1 ค่า (การวัดจับ animation ได้); `emulateMedia({ reducedMotion: "reduce" })` ระหว่างเปิดหน้า → ลูกศรขวา: เฟรมแรกเป็นตำแหน่งใหม่และทุกเฟรมค่าเดียว;
  ปัด (mouse drag) กลับ → หลังปล่อยทุกเฟรมค่าเดียวและใบที่สองหยุดที่ตำแหน่ง snap · ล้มบน develop (reduce ได้ 20 ค่าใน 20 เฟรม)

#### GB-N31 — e2e แถวปัดที่ 768 (กฎ 87, AC-700)
87. (GB-N31 — เพิ่มจากกฎ 79b) ช่วงจอ 640–1023px (เกิน breakpoint `sm` ของ Tailwind แต่ต่ำกว่า `small` 1024px ของเรา) ยังเป็นแถวปัดแบบจอเล็กตามกฎ 79b ทุกข้อ
    (ทุกใบ top เท่ากัน, ใบ/การ์ด ~85% ของ viewport, เห็นขอบใบถัดไป, หน้าไม่ล้นแนวนอน) และ `home-campaigns-list` ยังไม่เป็น grid — ตรวจที่ 768 เป็นตัวแทนของช่วง
- ☑ AC-700 (กฎ 87) e2e `e2e/gb-n25-home-campaigns-layout.spec.ts` test AC-625 390 เพิ่ม step 768×1024: `expectMobileRow(page, 768)` + `home-campaigns-list` ไม่มี `display: grid` ·
  mutation (แนบใน evidence): เปลี่ยน `small:` → `sm:` และ query เป็น 640px ใน `src/components/carousel.tsx` → step 768 ล้ม ("ทุกใบ top เท่ากัน" ได้ 2 แถว) ขณะที่ 320/390 ยังผ่าน

#### GB-N32 — แถบความคืบหน้าของกลุ่มใช้ Progress ของ shadcn (กฎ 88, AC-701–703)
88. (GB-N32 — แทน markup แถบที่เขียนเองของกฎ 29b/77a; spec 09 กฎ 2–3) `src/components/ui/progress.tsx` = ผล `pnpm dlx shadcn@4.23.1 add progress` ตรงตัว (sha256 ใน
    `e2e/support/shadcn-ui.json`; ไม่มี dependency ใหม่ — `radix-ui`/`cn` มีอยู่แล้ว) ใช้ผ่าน wrapper `src/components/progress.tsx` ตัวเดียวที่ `/g/` (`group-progress`)
    และแถวหน้ารายการกลุ่ม (`group-list-item-progress`): (a) Progress ของ CLI ไม่ส่ง `value` ถึง Root ของ Radix (ไม่มี `aria-valuenow`) → wrapper ส่ง `aria-valuenow` เอง
    — ชื่อ "ความคืบหน้าของกลุ่ม", valuemin 0, valuemax 100, valuenow = ร้อยละเดิม (`groupProgress`/`poolProgress`); (b) คง computed style ของ develop: แถบสูง 8px มุมโค้งเต็ม
    สีพื้น `bg-muted` (ของ CLI เป็น `bg-primary/20` — wrapper ส่ง class ทับ), ส่วนที่เติมสี primary กว้างตามร้อยละ (CLI ใช้ indicator เต็มแถบเลื่อนด้วย
    `translateX` + overflow hidden — ส่วนที่เห็นเท่าเดิม); ที่ตั้งใจต่างจากเดิม: indicator มี `transition-all` ของ CLI และ Root มี `data-state="indeterminate"` (Radix ไม่รู้ค่า — ไม่มีผลต่อการแสดงผล/ชื่อ a11y)
- ☑ AC-701 (กฎ 88) static: `progress.tsx` อยู่ใน `shadcn-ui.json` (sha256 ตรวจโดย `sfui-7-ui-pristine`), `add progress --dry-run --diff` = "No changes.", wrapper อยู่ในรายการข้อยกเว้นของ
  `e2e/sfui-15-select.unit.spec.ts` พร้อมเหตุผล
- ☑ AC-702 (กฎ 88a) unit `src/gb-n32-group-progress.test.tsx` (render ของจริง ไม่ mock Progress): `GroupPage` และ `GroupListItem` (2/5 ชิ้น) → progressbar ตัวเดียว `data-slot="progress"`,
  ชื่อ/valuemin/valuemax/valuenow 40, class `bg-muted` ไม่มี `bg-primary/20`, indicator `bg-primary` + `translateX(-60%)` · ล้มบน develop (ไม่มี `data-slot`)
- ☑ AC-703 (กฎ 88b) e2e ใหม่ `e2e/gb-n32-group-progress.spec.ts` ที่ 390 และ 1280 (pool เป้า 5 ชิ้น ซื้อ 2): `/g/<token>` และหน้ารายการ → `data-slot="progress"`, a11y ตาม AC-702,
  สูง 8px, สีพื้นเท่า class `bg-muted`, overflow hidden, ส่วนที่เติมสี rgb(23, 23, 23) เห็น 40% ของแถบ มุมโค้งเต็ม · ทุก assertion ยกเว้น `data-slot` ผ่านบน build ของ develop
  (baseline) · e2e เดิมที่อ้าง progress (`sfui-5e-features`, `group-buy-group-page`, `gb-n23`, `gb-n26` ฯลฯ) ผ่านโดยไม่แก้

#### GB-N35 — test/hygiene backend r75 (กฎ 90, AC-706–708)
90. (GB-N35 — ไม่เปลี่ยนพฤติกรรม) (a) สถานะ membership ที่นับเป็นการเข้าร่วม `ACTIVE_MEMBERSHIP_STATUSES` (`joined`, `awaiting_payment`, `paid`) ประกาศที่เดียวใน
    `src/modules/group_buy/utils/membership-status.ts` — `countActiveMembershipsByCampaign` (module, กฎ 73a) และ `joinGroupWorkflow`/`createGroupWorkflow`/`leaveGroupWorkflow` import จากไฟล์นี้
    (ลบ `COUNTED_MEMBERSHIP_STATUSES` ของ `service.ts` และค่าที่ `join-group.ts` export; workflow ไม่ import ค่าคงที่ข้ามไฟล์ workflow กันเอง)
    (b) test ของกฎ 70 ครอบเป้า `orders`/`units` ด้วย — `validateJoinStep` ต้องอ่าน `progress_orders`/`progress_units` ใต้ lock (ผล `query.graph` ถูก cast จึง type ไม่ช่วย: field หาย → `undefined` → join ผ่านเงียบ)
    (c) test "leave แล้ว `sold_out` → false" ของ AC-614 join/leave ผ่าน route ของลูกค้า (`POST /store/group-buy/groups/:token/join`, `POST /store/group-buy/memberships/:id/leave`) ไม่เรียก service ตรง
- ☑ AC-706 (กฎ 90b) integration `gb-n17-join-target-reached.spec.ts`: เป้า `orders` 2 และ `units` 2 ตั้ง `progress_orders`/`progress_units` = 2 ผ่าน module service ขณะกลุ่ม `open` → join ลูกค้าใหม่
  409 `GB_GROUP_TARGET_REACHED`, ไม่มี membership/draft order, cart ไม่มี `GB-<token>` — **ผ่านบน develop (regression)**; ยืนยันแล้วว่าลบ `progress_orders`/`progress_units` จาก fields ของ `validateJoinStep` → สองเคสนี้ล้ม (ได้ 201)
- ☑ AC-707 (กฎ 90c) integration `group-buy-public.spec.ts` AC-614: แคมเปญ `max_total_orders: 1` (เป้า units 5 — กลุ่มไม่ครบเป้า จึง leave ได้) join ผ่าน route 201 → `sold_out: true`;
  leave ผ่าน route 200 membership `cancelled` → `sold_out: false`; ไม่มี `cancelGroupMembership`/`addGroupMembership` ตรงใน test นี้
- ☑ AC-708 (กฎ 90a) unit `membership-status.unit.spec.ts`: ค่า = `["joined","awaiting_payment","paid"]`; ไม่มีไฟล์ใน `src/` (นอก `__tests__`/`admin`) ที่ประกาศ list นี้ซ้ำหรือมีชื่อ `COUNTED_MEMBERSHIP_STATUSES`;
  `service.ts` + `join-group.ts`/`create-group.ts`/`leave-group.ts` import จาก `utils/membership-status` — ล้มบน develop

#### GB-N36 — ฟอร์มสร้างแคมเปญล้าง error ของกฎ 72 ทั้งชุด + ถ้อยคำ "เกิน" (กฎ 91, AC-709–711)
91. (GB-N36 — **แก้กฎ 72**) (a) ฟอร์ม "Create campaign" (`create-campaign.tsx`) `setError` ของกฎ 72 ด้วย `type: TARGET_REACH_ERROR` (`"targetReach"`); เมื่อช่องในชุด
    (`target_type`, `target_value`, `max_total_orders`, `max_units_per_person`, `max_people_per_group`) เปลี่ยน → `clearErrors` error ชนิดนี้**ทุกช่องในชุด** (helper pure
    `targetReachErrorsToClear` ใน `group-buy-form.ts`; subscription `form.watch` ของ react-hook-form) — เดิม react-hook-form ตรวจซ้ำเฉพาะช่องที่เปลี่ยน error ของช่องอื่นในชุดจึงค้างจน submit ใหม่;
    error รูปค่า (schema) ของช่องอื่นไม่ถูกแตะ; ยังไม่ตรวจกฎ 72 ระหว่างพิมพ์ — submit ใหม่ตรวจอีกครั้ง (ค่ายังขัด → error กลับมา, POST 0)
    (b) ข้อความ `form.errors.targetUnreachable` ใช้คำแทน ">" ให้ตรงกันสองภาษา: en "Target can't be reached: Target 6 exceeds Max people per group 5",
    th "ไม่มีทางครบเป้า: เป้าหมาย 6 เกิน จำนวนคนสูงสุดต่อกลุ่ม 5" (ขีดจำกัดหลายตัวยังคั่นด้วย " × ")
- ☑ AC-709 (กฎ 91a) unit `group-buy-form.unit.spec.ts` `targetReachErrorsToClear`: ช่องใดในชุด (รวม `target_type`) เปลี่ยน → คืนทุกช่องที่มี error `targetReach`; error ชนิดอื่น (schema)
  และช่องนอกชุด (`max_quantity`) ไม่คืน; ช่องนอกชุด/ไม่มีชื่อเปลี่ยน → `[]` — ล้มบน develop
- ☑ AC-710 (กฎ 91a) e2e admin (`lng=en`) `group-buy-admin-form.spec.ts` (describe GB-N36) ที่ 1280: people 6 / max people 5 submit → error ใต้สองช่อง; แก้ max people เป็น 6 (ไม่ submit)
  → `gb-target-value-error` และ `gb-max-people-per-group-error` ซ่อนทั้งคู่, `aria-invalid` ไม่ใช่ `true`, POST 0; แก้ target 7 แล้ว submit → error สองช่องกลับมา (ค่าใหม่) POST 0;
  target 6 → POST 1 ครั้ง 200 — ล้มบน develop (`gb-target-value-error` ยังมองเห็นหลังแก้ max people)
- ☑ AC-711 (กฎ 91b) unit `i18n-group-buy.unit.spec.ts`: ข้อความ 3 ช่อง en "… exceeds … × …" และ th "… เกิน … × …" ตรงตัว, ค่า `targetUnreachable` ทั้ง en/th ไม่มี ">";
  unit/e2e ของ AC-613 ปรับถ้อยคำตาม

### Business rules (follow-up หลัง r76 — spec 04)
92. (GB-N37 — hygiene storefront r74/r75) (a) `ProductPreview` บริบท `flashCampaignId` (หน้า "ดูทั้งหมด" ของแคมเปญแฟลช — spec 03 กฎ 57f, i): ส่วนรูปและส่วนราคาตัดสินลำดับเดียวกัน
    `flashCampaignId` → กลุ่ม → แฟลช → ราคาปกติ และ `group` เป็น null เสมอเมื่อมี `flashCampaignId` (กฎ 65f) — ตรวจบน develop `3069c404` แล้วลำดับตรงกันอยู่ (nit review #1105 เขียนก่อน GB-N12 แก้)
    จึงเพิ่ม unit กันถอยหลัง; รูปห่อ `<div className="opacity-50">` **เฉพาะชิ้นที่สิทธิ์หมด** (`data-quota-full`) — สิทธิ์ยังไม่หมดรูปเป็นลูกตัวแรกของ `product-wrapper` ตรงๆ (เดิมมี `<div>` เปล่า — nit review #1100)
    ทางไม่มี `flashCampaignId` (หมวดหมู่/คอลเลกชัน/ค้นหา — `div.rounded-lg` ของ `Thumbnail` ที่ `sfui-5b`/`sfui-6` วัด) และ `LiveCardGroup` (rail หน้าแรก — GB-N25 carousel) ไม่เปลี่ยน
    (b) `group-campaign-gate` อ่าน `CardFlashState` ทั้งก้อนด้วย `useCardFlashState()` (nit review #1089) — ทำแล้วใน GB-N25 (`CampaignSlides`) จึงไม่แก้โค้ด
    (c) e2e `gb-n12-card-group-price` `afterAll`: ปิดแคมเปญกลุ่ม/แฟลชทีละตัวแบบเก็บความล้มเหลว แล้วยังลบ order/สินค้า/collection/category ต่อ จากนั้นค่อย assert ว่าไม่มีความล้มเหลว (nit review #1105)
    (d) กฎ 77c ยืนยันตามโค้ด: `sold_out` → `group-list-sold-out` อย่างเดียว ไม่มี `group-list-empty` ซ้อน แม้โหมด pool ที่ไม่มีปุ่มสร้างทีม (nit review #1116)

### Acceptance criteria (follow-up หลัง r76 — spec 04)
- ☑ AC-716 (GB-N37, กฎ 92a, d) unit: `src/gb-n12-card-group-price.test.ts` describe ใหม่ "GB-N37" — `flashCampaignId` + สิทธิ์ยังไม่หมด → ลูกตัวแรกของ `product-wrapper` = `thumbnail`
  (**ล้มบน develop** `3069c404` — มี `<div>` ครอบ) และราคาแฟลช `text-primary`; สิทธิ์หมด → ลูกตัวแรก `div.opacity-50` ครอบ `thumbnail` + `data-quota-full="true"`; ส่ง `groupCampaigns` + `flashReady` มาพร้อม
  `flashCampaignId` → ไม่มี testid กลุ่มทั้ง 4 และ HTML เท่ากับไม่ส่ง `groupCampaigns`; `src/gb-n23-group-list-page.test.tsx` เคส `sold_out` เพิ่มโหมด pool → `group-list-sold-out` 1 และ `group-list-empty` 0
  (ลบเงื่อนไข `!campaign.sold_out` ของ `group-list-empty` แล้ว test ล้ม)
- ☑ AC-717 (GB-N37, กฎ 92a, c) e2e: `gb-n12-card-group-price` (afterAll แบบใหม่), `fs-43-flash-campaign-page`, `fs-n5-campaign-quota-full`, `fs-n6-campaign-remaining-live`, `sfui-5b-catalog`, `sfui-6-parity`,
  `gb-n25-home-campaigns-layout`, `gb-n23-group-list` ผ่าน


#### GB-N40 — hygiene กลุ่มหลัง r77 (กฎ 93, AC-725–729)
93. (GB-N40 — ไม่เปลี่ยนพฤติกรรมที่ผู้ใช้เห็น ยกเว้น (e)) nit ของ review/qa r77:
    (a) e2e `gb-n27-group-campaign-ended` หลังกด `group-ended-product-link` ตรวจ path `/<cc>/products/<handle>` และยอม query ต่อท้าย (`?v_id=` ที่หน้าสินค้าใส่เองด้วย History API — spec 03 FS-N7)
        — แก้แล้วใน train #1159 (regex `(\\?|$)`) จึงไม่แก้ซ้ำใน GB-N40 (กัน conflict)
    (b) JSDoc ของ `GROUP_CAMPAIGN_ENDED_LABEL` (`src/lib/util/group-page.ts`) อ้าง `group-campaign-ended` ของกฎ 89 (เลิกอ้าง `data-reason="campaign_ended"`)
    (c) กฎ 81(b) และ 82(b) เติมหมายเหตุชี้กฎ 89 (ไม่เขียนทับถ้อยคำเดิม)
    (d) หน้า `/<cc>/g/<token>` ตัดสินหน้าสิ้นสุดด้วย helper `groupCampaignEnded` (= `!groupCampaignLive && !groupNotStarted` ตัวเดียวกับ `GroupPage` — กฎ 89) ด้วย `now` ค่าเดียวกับที่ส่งให้หน้า;
        หน้าสิ้นสุด → **ไม่เรียก** `retrieveCustomer()` และ `listGroupBuyMemberships()` (หน้าไม่ใช้ที่อยู่/membership) · แคมเปญ live/ยังไม่เริ่ม → อ่านตามกฎ 80b เดิม
    (e) wrapper `src/components/progress.tsx` ใส่ class `motion-reduce:*:data-[slot=progress-indicator]:transition-none` ที่ Root → ผู้ใช้ที่ตั้ง `prefers-reduced-motion: reduce`
        indicator ไม่มี transition (`transition-property: none`); ไม่ reduce → `transition-all` ของ CLI คงเดิม (กฎ 88); ไม่แก้ `ui/progress.tsx` (spec 09 กฎ 2–3)
    (f) unit GB-N34 (`gb-n23-group-list-page.test.tsx`) reset ตัวนับ `listGroupBuyMemberships` ก่อนเคส `retrieveCustomer` reject แล้วคาด 0 ของเคสนั้นเอง
    (g) unit AC-677 ส่วนแรก render `GroupPage` ของจริง (หน้า + `GroupJoin`) แทน `GroupJoin` เดี่ยว — join ได้ 409 `GB_GROUP_FULL` แล้วหน้า render ใหม่เป็นกลุ่มเต็ม → ข้อความกลุ่มเต็มครั้งเดียว
        (render `GroupJoin` เดี่ยวผ่านบนโค้ดก่อน GB-N29 เพราะ prop `unavailableNotice` ถูกเมิน จึงจับบั๊กข้อความซ้ำของหน้าไม่ได้)
    (h) unit `membership-status.unit.spec.ts` (backend) ตรวจการ import `ACTIVE_MEMBERSHIP_STATUSES` ด้วย parser ของ TypeScript (`ts.createSourceFile`) + resolve path ของ module specifier
        แทน regex บนข้อความ (regex เดิมไม่รับ quote เดี่ยว/alias และนับบรรทัด comment ว่า import)
    (i) `LiveCardGroup` (`card-group-price/live.tsx`) อ่าน `CardFlashState` ทั้งก้อนด้วย `useCardFlashState()` แล้วส่งให้ `flashPriceAbsent` ตรง (เดิมประกอบ `{ ready, prices }` เอง)
- ☑ AC-725 (กฎ 93a–c) e2e `gb-n27-group-campaign-ended.spec.ts` ผ่านที่ 390/1280 (ข้อ (a) มาจาก #1159); JSDoc และหมายเหตุกฎ 81(b)/82(b) ตามข้อ (b)–(c)
- ☑ AC-726 (กฎ 93d) unit `src/gb-n26-group-page-edge.test.tsx` (describe GB-N39): ลูกค้า login + แคมเปญ admin ปิด/หมดเวลา → หน้าสิ้นสุด, `retrieveCustomer` 0 ครั้ง, `listGroupBuyMemberships` 0 ครั้ง
  (ล้มบน develop — ได้ 1); แคมเปญ live และยังไม่เริ่ม → อ่านลูกค้า + membership อย่างละ 1 ครั้งต่อการเปิดหน้า
- ☑ AC-727 (กฎ 93e) unit `src/gb-n32-group-progress.test.tsx`: Root ของแถบ (`/g/` + หน้ารายการ) มี class reduced-motion (ล้มบน develop) · e2e `gb-n32-group-progress.spec.ts` test ใหม่:
  `/g/<token>` และหน้ารายการ ไม่ reduce → indicator `transition-property: all`; `emulateMedia({ reducedMotion: "reduce" })` → `none` · AC-703 เดิมผ่าน
- ☑ AC-728 (กฎ 93f–g) unit `gb-n23-group-list-page.test.tsx` เคส reject คาด 0 หลัง reset และแถวตามสถานะแบบไม่ระบุลูกค้า; unit `group-join.test.tsx` GB-N29 ส่วนแรก render `GroupPage`
  → `group-join-error` 1, ไม่มี `group-join-unavailable`, ข้อความกลุ่มเต็มครั้งเดียว — mutation: ให้หน้าแสดง `unavailableNotice` เองเสมอ → test ล้ม (บน `GroupJoin` เดี่ยวไม่ล้ม); ส่วน mount ใหม่ไม่มี error คงเดิม
- ☑ AC-729 (กฎ 93h–i) unit `membership-status.unit.spec.ts`: 4 ไฟล์ import ผ่าน AST; test ใหม่ของตัวตรวจ — import หลายบรรทัด/quote เดี่ยว/alias ผ่าน; `import type`/`{ type … }`/import จากไฟล์อื่น/ชื่ออื่น/บรรทัด comment ไม่ผ่าน
  (regex เดิมให้ผลผิดกับ quote เดี่ยว + alias และบรรทัด comment) · `LiveCardGroup` ใช้ `useCardFlashState` — unit `gb-n13-live-card-group-price`/`fs-n3-card-flash-ready` ผ่านไม่แก้

## Follow-up หลัง r77 — spec 04 (r78 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review r77 ตอนปิดรอบ 2026-12-26 (develop `eaf7201d`) · กฎ 94 · AC-736–737 · งาน owner: ปัด carousel `home-campaigns` บน iOS Safari จริง (กฎ 86d — GB-N30) อยู่ใน ROADMAP ไม่ใช่ task

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| GB-N41 | ป้าย "ซื้อกลุ่มแบบทีม"/"ซื้อกลุ่มแบบกลุ่มเปิด" บนหน้า `/g/` (`group-page/index.tsx` ใน `<header>`) ไม่มี testid → ใส่ testid (เช่น `group-kind`) + unit/e2e ว่าหน้าแคมเปญสิ้นสุด (กฎ 89) ไม่มีป้ายนี้ และหน้าปกติมี | review #1144 | — | ☑ #1165 (train r78) (กฎ 94, AC-736–737) |
### Business rules (follow-up หลัง r77 — spec 04)
94. (GB-N41 — review #1144; หน้าตาไม่เปลี่ยน) ป้ายชนิดกลุ่มใน `<header>` ของหน้า `/<cc>/g/<token>` (`group-page/index.tsx`) มี `data-testid="group-kind"` และ `data-kind` = `group.kind`
    (`pool` → "ซื้อกลุ่มแบบกลุ่มเปิด", `team` → "ซื้อกลุ่มแบบทีม" — ข้อความ/class เดิม) · มีเฉพาะหน้าปกติ (live, ยังไม่เริ่มตามกฎ 49, live แต่ `sold_out`) หนึ่งตัว
    · หน้าสิ้นสุดของกฎ 89 **ไม่มี** `group-kind` (ตรงกับถ้อยคำ "ไม่มีป้ายแบบกลุ่ม" ของกฎ 89 — ตอนนี้ตรวจด้วย testid ได้)

### Acceptance criteria (follow-up หลัง r77 — spec 04)
- ☑ AC-736 (GB-N41, กฎ 94) unit `src/gb-n26-group-page-edge.test.tsx` (หน้า `/g/` ของจริง): describe ใหม่ GB-N41 — หน้าปกติ pool/team มี `group-kind` หนึ่งตัวใน `<header>`,
  `data-kind` ตามชนิด, ข้อความไทยตามชนิด; ยังไม่เริ่ม และ live + `sold_out` ยังมีป้าย; แคมเปญสิ้นสุด (pool/team) ไม่มี · describe GB-N39 เพิ่ม `group-kind` ในรายการที่ต้องไม่มี
  — **ล้มบน develop** (`3b7dbeab` ไม่มี testid: 3 เคสของหน้าปกติล้ม)
- ☑ AC-737 (GB-N41, กฎ 94) e2e ใหม่ `e2e/gb-n41-group-kind.spec.ts` (แคมเปญ `both` ของสินค้าของ test เอง — กลุ่ม pool จาก admin + ทีมจาก store route): 390/1280 แคมเปญ live →
  `group-kind` หนึ่งตัวใน header ของ `group-page`, `data-kind` ตามชนิด, ข้อความไทย; admin ตั้ง `ended` → หน้าสิ้นสุดของทั้งสองกลุ่มมี `group-campaign-ended` และไม่มี `group-kind`
  — **ล้มบน develop** (build ของ `3b7dbeab`: ไม่พบ `group-kind`); e2e ทุก spec ที่อ้างหน้า `/g/` ผ่าน (รายการใน `docs/evidence/r78/GB-N41-tests.txt`)

## Open questions
- ~~**Q24**~~ **ตัดสินแล้ว (owner 2026-11-21) = (ก)** ล็อก `GB-<token>` ตลอดอายุกลุ่ม (ADR-026 accepted) → GB-25 — คำถามเดิม: (รอบ 40, ADR-026) "ล็อกส่วนลดตอน join" ตีความว่า **ส่วนลดของกลุ่ม (`GB-<token>`) แก้ไม่ได้ตลอดอายุกลุ่ม** เพื่อให้สมาชิกกลุ่มเดียวกันได้ส่วนลดเท่ากัน (ส่วนลดของแต่ละคนถูก freeze ใน draft order ตอน join อยู่แล้ว — กฎข้อ 5)
  และต้นแบบ `GBT-*` ยังแก้ได้ (มีผลเฉพาะกลุ่มใหม่ — Q5): (ก) **[Recommended]** ตามนี้ — middleware กัน admin route (ADR-026 ทางเลือก 1) ~70 LOC;
  (ข) ล็อกตั้งแต่สมาชิกคนแรก join (ก่อนนั้นแก้ได้) — เพิ่มเงื่อนไขนับ membership; (ค) ไม่กันการแก้ แต่ join ตรวจกับ snapshot แล้วปฏิเสธ (ADR-026 ทางเลือก 2)
- ~~**Q25**~~ **ตัดสินแล้ว (owner 2026-11-21) = อนุมัติ ADR-024** (ฉบับแก้ตาม review #425) → GB-20/GB-21 เริ่มได้เมื่อ PR เอกสารรอบ 40 merge
- ~~**Q23**~~ **ตัดสินแล้ว (owner 2026-11-19 ปิดรอบ 37) = (ก)** คงข้อจำกัดของกฎข้อ 41f ไม่มี task — คำถามเดิม: (รอบ 37, GB-18 กฎข้อ 41f — ไม่บล็อก GB-18) กันส่วนลด fixed ≥ ราคาตอน**แก้**ที่หน้า promotion ของ Medusa ด้วยไหม — Medusa มีจุดขยายให้แล้วโดยไม่ต้อง reinvent:
  handler ของ `updatePromotionsWorkflow.hooks.promotionsUpdated` ที่ throw ทำให้ `POST /admin/promotions/:id` ล้มและ compensation ของ `updatePromotionsStep` คืนค่าเดิม (ตรวจ source 2.22.1 — ตาราง "สิ่งที่ Medusa มีให้อยู่แล้ว" รอบ 37)
  (ก) **[Recommended]** คงข้อจำกัดตามที่ owner รับทราบ 2026-11-18 — เหตุผล: การแก้ส่วนลดที่หน้า promotion เป็นงานตั้งใจของ admin, hook กันได้แค่ `value` (ไม่ครอบการเปลี่ยนราคา variant/price list หลังสร้าง), ไม่มีงานเพิ่ม;
  (ข) GB-19: handler `promotionsUpdated` ตรวจ promotion ที่เป็นต้นแบบ/โค้ดกลุ่มของ group buy (link กับแคมเปญ หรือ code `GBT-*`/`GB-*`) ด้วยกฎข้อ 41a–b เดียวกัน → 400 และค่าเดิมไม่เปลี่ยน
      ~100 LOC + integration; error ใน dashboard เป็น toast ข้อความดิบ; `createHook` มี handler ได้ตัวเดียว (ยังไม่มีผู้ใช้ hook นี้ — ตรวจแล้วบน `99a52afb`);
  (ค) (ข) + hook ของ workflow ราคา variant/price list — ครอบมากขึ้นแต่แตะ flow หลักของสินค้า ~300 LOC ไม่แนะนำใน v1
- ~~**Q22**~~ **ตัดสินแล้ว (owner 2026-11-04 รอบ 17) = (ก)** → กฎข้อ 35c เป็นกฎปกติ (cart ไม่มี shipping method เลย → ไม่ตรวจ) ไม่มี task เพิ่ม — คำถามเดิม: (รอบ 16b, GB-14 กฎข้อ 35c) join ด้วย cart ที่มี line ต้องจัดส่งแต่**ไม่มี shipping method เลย**ควรถูกปฏิเสธด้วยไหม (แบบ `validateShippingStep` ของ Medusa):
  (ก) **[แนะนำใน v1]** ไม่ปฏิเสธ (พฤติกรรมเดิม) — storefront (GB-7a2) บังคับเลือกวิธีส่งก่อน join อยู่แล้ว; ปิดเฉพาะช่องที่ qa #238 พบ (วิธีส่งผิด profile) ใน GB-14 ~150 LOC;
  (ข) ปฏิเสธด้วย code เดียวกัน — ตรงกับ Medusa ครบ แต่ต้องแก้ผู้เรียก join ที่ไม่ตั้งวิธีส่งทั้งหมด (integration http ~9 ไฟล์ของ group buy/affiliate, `e2e/support/group-buy.ts`,
  `e2e/group-buy-admin-members.spec.ts`, k6 `tools/load/group-buy-join.js` + `seed-load.ts` ของ gate OPS-4) เพิ่ม ~250 LOC → แยกเป็น task ต่อจาก GB-14 และชน `tools/load/*` กับ OPS-17b/OPS-20b
- ~~**Q21**~~ **ตัดสินแล้ว (owner 2026-11-04) = (ก)** → กฎข้อ 33 เป็นกฎปกติ, กฎข้อ 17 ปรับ, ส่วน idempotent ของ Q10 ถูกแทน; GB-13 ← GB-N4 — คำถามเดิม: (รอบ 16, qa GB-6e #231 O-2 — **ขัดกับคำตัดสิน Q10 ของ owner 2026-10-26** ที่ไม่ทำ `POST /admin/group-buy/campaigns` ให้ idempotent) ยิงพร้อมกันผ่าน API ได้ 2 แคมเปญ `draft`
  (UI กันกดซ้ำแล้วตามกฎข้อ 17): (ก) **[แนะนำ]** ยกเลิกส่วนนั้นของ Q10 แล้วทำกฎข้อ 33 (`idempotency_key` แบบ optional ผ่าน `campaign_identifier` + lock ของ Locking module ไม่เพิ่ม model/infra ~200 LOC)
  — สอดคล้องบทเรียนใน CLAUDE.md "API ที่สร้างข้อมูลต้องกันกดซ้ำ/ยิงพร้อมกัน" และกันกรณี admin กดซ้ำหลัง network ล้ม; (ข) คง Q10 — แคมเปญซ้ำเป็น `draft` ลบได้ ปิด O-2 เป็น "ยอมรับ" และตัด GB-13/AC-52;
  (ค) บังคับ key (required) — ปิดช่องครบ แต่ต้องแก้ผู้เรียกทุกตัว (`seed-load.ts`, helper e2e ~6 ไฟล์, test http) เพิ่ม ~100 LOC
- (บันทึก รอบ 15) **owner ตัดสิน 2026-11-03**: group buy แยกรายสินค้า — 1 แคมเปญมีสินค้าเดียว; หน้ากลุ่มเป็น "ตะกร้าเฉพาะของสินค้านั้น" เลือกได้หลาย variant พร้อมจำนวน
  (เช่น S ×2, M ×1) แยกจากตะกร้าหลัก (สอดคล้อง Q16/Q19) → กฎข้อ 30–31, GB-6e, GB-7a2/GB-7a2a, AC-49..50
- ~~Q20~~ ตัดสินแล้ว (owner 2026-11-03): **ใช้ค่าตั้งต้นทั้งหมด** (ก) ไม่จำรายการข้ามการออกจากหน้า (ข) หลัง join แก้ไม่ได้ใน v1 — leave แล้ว join ใหม่
  (ค) `max_units_per_person` นับรวมทุก variant (ง) คงเป้า orders/units/people — กฎข้อ 31d; คำถามเดิม (รอบ 15, GB-7a2): (ก) **[ค่าตั้งต้น]** รายการที่เลือกบนหน้ากลุ่มไม่จำข้ามการออกจากหน้า (state ในหน้า สร้าง cart ตอนกดยืนยัน)
  — ไม่มี cart ค้างจากคนที่แค่ดู; ทางเลือก: จำใน cookie/localStorage; (ข) **[ค่าตั้งต้น]** หลัง join แก้รายการไม่ได้ใน v1 (leave แล้ว join ใหม่ — GB-3b มีแล้ว) — แก้ draft order ต้องใช้ order edit
  ของ Medusa + ปรับตัวนับใต้ lock (task backend ใหม่); (ค) **[ค่าตั้งต้น]** `max_units_per_person` นับรวมทุก variant (ตาม backend เดิม กฎข้อ 4) — ทางเลือก: จำกัดต่อ variant ต้องเพิ่ม config;
  (ง) **[ค่าตั้งต้น]** คงเป้า `orders`/`units`/`people` ทั้งหมด — ทางเลือก: ตัด `orders` (หลาย variant ใน 1 order ทำให้ orders ≈ people ถ้าลูกค้าไม่สั่งซ้ำ)
- ~~Q15–Q18~~ ตัดสินแล้ว (owner 2026-11-03): **Q15** ต่างจากข้อเสนอ — แสดงทุกแคมเปญ (flash + group buy) บนหน้าแรก `/<cc>` ไม่มีหน้า `/group-buy` แยก หน้ากลุ่มคง `/<cc>/g/<token>`
  (กฎข้อ 29a, GB-7c); **Q16** ต่างจากข้อเสนอ = (ข) join ด้วย cart ใหม่เฉพาะสินค้าที่เลือก ไม่แตะ cart ปัจจุบัน (กฎข้อ 14c, 29c, GB-7a — ไม่ต้องมี backend เพิ่ม); **Q17** = (ก) ข้อความไทยต่อ code
  (กฎข้อ 29f — ถ้อยคำปรับตาม Q16); **Q18** = (ก) สร้างทีมแล้วพาไปหน้าทีมที่มี `group-share-link` ผู้สร้าง join เอง (กฎข้อ 29g) — คำถามเดิมด้านล่าง
- ~~Q19~~ ตัดสินแล้ว (owner 2026-11-03): ให้ลูกค้าเลือกที่อยู่ที่บันทึกไว้ + วิธีส่งของ region บนหน้ากลุ่มก่อน join แล้วใส่ลง cart ใหม่ด้วย API ของ Medusa (กฎข้อ 29c, GB-7a2, AC-28);
  ไม่มีที่อยู่ → ปุ่ม join disabled + ลิงก์ไปเพิ่มที่อยู่; ไม่เพิ่ม backend — คำถามเดิม (review #224, blocker): cart ใหม่ของ Q16 ไม่มี `shipping_address`/`shipping_methods` (Medusa 2.22.1
  ไม่เติมที่อยู่ default) และ `createGroupDraftOrderStep` คัดลอกจาก cart ตรงๆ → draft order ไม่มีที่อยู่/ค่าส่ง fulfill ไม่ได้หลังแปลง (ขัด ADR-004)
- (คำถามเดิม) **Q15** (รอบ 14, GB-7a) path ของหน้าแคมเปญและหน้ากลุ่มใน storefront: (ก) **[แนะนำ]** หน้าเดียวรวมแคมเปญ `/<cc>/group-buy` (การ์ด `group-campaign-card` ต่อแคมเปญ:
  ส่วนลด, `ends_at`, สินค้าใน scope จาก `/store/products`, รายการ pool group, ปุ่ม "สร้างทีม") + หน้ากลุ่ม `/<cc>/g/<token>` — ลิงก์แชร์ `/g/<token>` ถูก middleware ของ storefront redirect เป็น
  `/<cc>/g/<token>` อยู่แล้ว (redirect ทั่วไปที่เติม country) จึงไม่ต้องแก้ middleware; ใช้ GB-11 ครบโดยไม่ต้องมี route รายแคมเปญ; (ข) เพิ่มหน้ารายแคมเปญ `/<cc>/group-buy/<campaign_id>`
  — ต้องเพิ่ม route `GET /store/group-buy/campaigns/:id` ใน GB-11 (~60 LOC) และอีกหนึ่งหน้า
- **Q16** (รอบ 14, GB-7a) join ใช้ cart ไหน: (ก) **[แนะนำ]** cart ปัจจุบันของลูกค้า (cookie `_medusa_cart_id`) ตามดีไซน์หลักข้อ 1 และกฎข้อ 14c (ล้าง cart นี้หลัง join);
  cart ว่าง/ไม่มี cart → ปุ่ม `group-join-button` disabled พร้อมข้อความ "เพิ่มสินค้าในแคมเปญลงตะกร้าก่อน" และแสดงสินค้าใน `product_ids` ให้กดเพิ่มลงตะกร้าด้วยปุ่มเพิ่มตะกร้าเดิม
  (ไม่มี flow สร้าง cart ใหม่); cart มีสินค้านอก scope → ให้ backend ตอบ 409 `GB_ITEMS_NOT_ELIGIBLE` (ไม่ตรวจซ้ำฝั่ง client); (ข) ปุ่ม "เข้าร่วมด้วยสินค้านี้" สร้าง cart แยกเฉพาะสินค้านั้น
  (แบบ `/buy/[items]`) — ไม่แตะตะกร้าหลัก แต่ต้องมี cart สองใบ/ตัวเลือก variant ในหน้ากลุ่ม (~150 LOC) และต้องกันไม่ให้ cart แยกไปทับ cookie ของ cart หลัก
- **Q17** (รอบ 14, GB-7a) error ของ join แสดงข้อความไทยแยกต่อ code หรือไม่: (ก) **[แนะนำ]** แยก — map ใน helper เดียว แสดงใน `group-join-error`: `GB_ALREADY_IN_OTHER_GROUP` "คุณอยู่ในกลุ่มอื่นของแคมเปญนี้แล้ว",
  `GB_GROUP_FULL` "กลุ่มนี้เต็มแล้ว", `GB_MAX_TOTAL_ORDERS_REACHED` "แคมเปญนี้ครบจำนวนออเดอร์แล้ว", `GB_UNITS_LIMIT_EXCEEDED` "เกินจำนวนชิ้นสูงสุดต่อคน (<max_units_per_person> ชิ้น)",
  `GB_ITEMS_NOT_ELIGIBLE` "ตะกร้ามีสินค้าที่ไม่ร่วมแคมเปญ", `PROMOTION_NOT_COMBINABLE` "ตะกร้ามีโค้ดส่วนลดอื่น กรุณานำออกก่อน", `GB_CART_ALREADY_JOINED` "ตะกร้านี้เข้าร่วมกลุ่มแล้ว" (+ ล้าง cart ตามกฎข้อ 14c),
  400 `not_allowed` "กลุ่มหรือแคมเปญนี้ปิดรับแล้ว", code อื่น/5xx "เข้าร่วมไม่สำเร็จ กรุณาลองใหม่" — ใช้รูปแบบ `{ ok } | { error }` ของ CORE-4i ถ้า merge แล้ว; unit ตรวจว่าทุก code ให้ข้อความต่างกันและเป็นอักษรไทย;
  ลูกค้าแก้ปัญหาเองได้ (นำโค้ดออก/ลดจำนวน) จึงคุ้มกว่าข้อความรวม; (ข) ข้อความรวมเดียว — โค้ดน้อยกว่าเล็กน้อยแต่ลูกค้าไม่รู้ว่าต้องแก้อะไร
- **Q18** (รอบ 14, GB-7a) หลังกด "สร้างทีม": (ก) **[แนะนำ]** สร้างทีมอย่างเดียว (`POST /store/group-buy/groups`) แล้วพาไปหน้ากลุ่มของทีมใหม่ที่มี `group-share-link` (คัดลอกลิงก์ `/g/<token>`)
  และปุ่ม `group-join-button` ให้ผู้สร้าง join เองเหมือนสมาชิกคนอื่น — backend แยกสร้าง/join อยู่แล้ว (GB-3), ไม่ต้องจัดการกรณีสร้างสำเร็จแต่ join ล้ม (เช่น cart ว่าง/นอก scope)
  และผู้สร้างแชร์ก่อนมี cart ได้; ทีมที่ไม่มีใครเข้าร่วมหมดเวลาแล้ว fail เองโดยไม่มี draft order; (ข) สร้างแล้ว join ทันทีด้วย cart ปัจจุบัน — คลิกน้อยกว่า แต่ถ้า join ล้มจะเหลือทีมว่างและต้องแสดงสองสถานะ
- ~~Q13~~ ตัดสินแล้ว (owner 2026-10-28): **(ก)** manual ใน v1 — alert + runbook (กฎข้อ 25, GB-9) + GB-10; ไม่มี job ลองแปลงใหม่/refund อัตโนมัติ; คำถามเดิม (รอบ 12, review #185): เงินถูก capture แต่ไม่มี order ที่ใช้ได้ (GB-5 ตอนนี้ทำแค่ ops alert + runbook — ops ตัดสิน refund หรือเติมสต็อกแล้วแปลงเอง):
  (1) แปลงไม่สำเร็จ (เช่นสต็อกหมด) → membership ค้าง `awaiting_payment` + collection `completed`; (2) เงินเข้าหลัง membership ถูกยกเลิกเพราะหมดเวลา (พร้อมเพย์จ่ายช้า) ทางเลือก:
  (ก) **[แนะนำ] คงแบบ manual ใน v1** (alert + runbook ของกฎข้อ 25 + GB-10 อัปเดต membership เมื่อ ops แปลงเอง) — เหตุผล: สาเหตุหลักของ (1) คือสต็อกหมดซึ่งลองซ้ำไม่ช่วยจนกว่าจะเติมสต็อก
  และต้องมีคนเลือกว่าจะคืนเงินหรือส่งของ; ปริมาณช่วงแรกน้อย; ไม่มีโค้ดเงินอัตโนมัติเพิ่ม;
  (ข) job ลองแปลงใหม่ทุก N นาทีสูงสุด K ครั้งสำหรับ membership `awaiting_payment` + collection `completed` แล้วค่อย alert — ช่วยกรณีล้มชั่วคราว (DB/lock) ~150 LOC;
  (ค) refund อัตโนมัติสำหรับกรณี (2) ผ่าน `refundPaymentWorkflow` + อีเมลแจ้งลูกค้า — ลูกค้าได้เงินคืนเร็ว แต่เพิ่มเส้นทางเงินอัตโนมัติที่ต้องกันซ้ำ/ทดสอบกับ Stripe ~250 LOC
  ((ข) และ (ค) เลือกร่วมกันได้)
- ~~Q14~~ ตัดสินแล้ว (owner 2026-10-28): **(ก)** ใช้ `order-placed` (กฎข้อ 9); คำถามเดิม (รอบ 12, review #185) อีเมล "ได้รับการชำระเงินแล้ว" (กฎข้อ 9): (ก) **[แนะนำ] ใช้อีเมล `order-placed` ที่ส่งหลังแปลง draft (ตามที่ GB-5 ทำ) ใน v1** แล้วบันทึกเป็นกฎ —
  ส่งเฉพาะหลัง capture จึงตรงเวลา ไม่เพิ่ม template; ข้อเสีย: ข้อความไม่พูดถึงการชำระเงิน; (ข) template แยก `group-buy-payment-received` (ไทย) ส่งจาก subscriber ของ GB-5 แทน/เพิ่มจาก
  `order-placed` ~80 LOC (task เล็ก ต่อจาก GB-9)
- ~~Q12~~ ตัดสินแล้ว (owner 2026-10-27): **อนุมัติ ADR-016 ทางเลือก A** → GB-8 เริ่มได้; คำถามเดิม (รอบ 10): อนุมัติ store route อ่านอย่างเดียวของ draft order ผ่าน membership
  (`/store/customers/me/group-buy/memberships`, `/orders/:order_id`) หรือไม่ — ข้อเสนอที่ owner รับ: ทางเลือก A เหตุผล: Medusa 2.22.1 ไม่มีทางอ่าน draft order ฝั่ง store (กรองใน handler), pattern เดียวกับตัวอย่าง Quotes ของ Medusa, สิทธิ์ผูกกับ membership ของ
  module เรา (ไม่เปิด draft order ที่ admin สร้างประเภทอื่น) และใช้ร่วม 2 ที่ (PAY-3b, GB-7); ไม่มี route ชำระเงินใหม่ — ถ้าไม่อนุมัติ PAY-3b และ GB-7 เริ่มไม่ได้
- Q1 หากสมาชิกบางคนไม่ชำระเงินเลยหลังกลุ่มสำเร็จ กลุ่มควรยังนับว่า fulfilled สำหรับคนอื่นหรือไม่?
  (ค่าเริ่มต้น: ใช่ — สมาชิกที่ชำระแล้วได้รับ fulfillment ไม่ว่าอย่างไร)
- Q2 กลุ่มที่สำเร็จแล้วควรเปิดให้คนเข้าร่วมเพิ่มได้จนถึง `ends_at` หรือไม่? (ค่าเริ่มต้น: ไม่ ปิดเมื่อสำเร็จ)
- ~~Q3~~ ตัดสินแล้ว (owner, 2026-10-25): ออเดอร์ซ้ำของสมาชิกเดิมนับเข้า `max_total_orders` และไม่ติด
  `max_people_per_group` (ADR-009) ไม่เพิ่มเพดานจำนวนออเดอร์ต่อคน ใช้ `max_units_per_person` คุม
- ~~Q4~~ ตัดสินแล้ว (owner, 2026-10-25): อนุมัติ ADR-011 (promotion ต้นแบบ `draft` + clone ต่อกลุ่ม)
- ~~Q5~~ ตัดสินแล้ว (owner, 2026-10-25): แก้ส่วนลด/scope ของต้นแบบระหว่างแคมเปญ `active` มีผลเฉพาะกลุ่มที่สร้างหลังจากนั้น
  ไม่ sync ไปกลุ่มเดิม และไม่ล็อกการแก้
- ~~Q6~~ ตัดสินแล้ว (owner, 2026-10-25): admin สั่ง `ended` ก่อนเวลา → ปิดการสร้าง/เข้าร่วม กลุ่ม `open` ยังรอตัดสินที่ `ends_at` ของตัวเอง
- ~~Q7~~ ตัดสินแล้ว (owner, 2026-10-25): ไม่จำกัดจำนวน team ต่อลูกค้าใน v1 และยอมรับความเสี่ยงที่ต้นแบบ `GBT-*`
  มองเห็นในหน้า promotion ของ Medusa admin (บรรเทาด้วย code สุ่มที่เดาไม่ได้ + คำเตือนใน GB-6)
- ~~Q9~~ ตัดสินแล้ว (owner 2026-10-26): backend ห้าม complete cart ที่มี `GB-*` ทุกกรณี และปฏิเสธ join ซ้ำด้วย cart เดิม (409) — ทำใน GB-3;
  storefront ล้าง cart หลัง join — ทำใน GB-7 (กฎข้อ 14, AC-26..28)
- ~~Q8~~ ตัดสินแล้ว (owner, 2026-10-26): ต้นแบบ `is_tax_inclusive: true` เป็นค่าเริ่มต้น (ราคา THB รวม VAT) admin เปลี่ยนเองได้ — กฎข้อ 12, GB-2c
- ~~Q10~~ ตัดสินแล้ว (owner 2026-10-26): ตรวจ `max_quantity ≥ max_units_per_person` ในฟอร์ม admin + กันกดซ้ำฝั่ง UI พอ — **ไม่**เพิ่ม backend validator
  และไม่ทำ `POST /admin/group-buy/campaigns` ให้ idempotent (route ของ admin เท่านั้น แคมเปญที่ซ้ำเป็น `draft` ลบได้) — กฎข้อ 15, 17 (**ส่วน "ไม่ทำให้ idempotent" ถูกแทนโดย Q21 = (ก) owner 2026-11-04** → กฎข้อ 33/GB-13; ส่วน backend validator ของ `max_quantity` ยังคงตามคำตัดสินเดิม)
- ~~Q11~~ ตัดสินแล้ว (owner ยืนยัน 2026-10-27): (ก) ยอมรับ lock TTL 60s ของ succeed/fail ใน v1 (pool จริงช่วงแรกเล็ก และ idempotent ต่อ membership) — กฎข้อ 19
  ไม่มี task; ทบทวนใหม่เมื่อมี pool ที่สมาชิกมากจนประมวลผลเกิน TTL (ทางเลือก (ข) แบ่งชุด ≤ 50 ต่อ lock เป็นทางแรกที่ควรพิจารณา)
