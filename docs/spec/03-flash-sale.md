# 03 Flash sale — แคมเปญส่วนลดแบบจำกัดเวลา

สถานะ: draft (exclusivity ปรับตาม ADR-009; FS-2/FS-3 ปรับตามข้อตัดสิน owner เรื่องจองตอน complete, 2026-10-25; review 2026-10-25: remaining อิงหน่วย → FS-7, รูปแบบ error 409 ของ PROMO-2; รอบ 11 2026-10-27: กฎข้อ 19 แหล่งข้อมูลตามจริง, FS-17 cache หน้าแรก; รอบ 12: FS-18; รอบ 13 2026-11-03: follow-up FS-16 #190 + CORE-25 #199 → FS-19 (กฎข้อ 24, AC-26), e2e ของ FS-16 ลบข้อมูล → FS-18)
เป้าหมาย (เจ้าของระบบ): จัดแคมเปญ flash sale ที่ลดราคาสินค้าในช่วงเวลาจำกัดเพื่อกระตุ้นการซื้อ
การตัดสินใจ: สร้างบน **Promotion module** ของ Medusa (ADR-003) ไม่มี discount engine แยกต่างหาก
นอกขอบเขต: การเปลี่ยน price list ตามเวลา (ใช้ Promotion แทน), countdown timer ต่อ SKU บน PLP
ที่ละเอียดกว่าระดับแคมเปญ (v2), การส่ง notification แบบ blast

## สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | การใช้งาน |
|------|-----------------|-----|
| ส่วนลด % หรือจำนวนคงที่ ต่อ item / order / shipping | Promotion `application_method` | ใช้ตามที่มี |
| กำหนดเป้าหมาย products/collections/categories | Promotion target rules | ใช้ตามที่มี |
| เวลาเริ่ม/สิ้นสุด | **Campaign** `starts_at` / `ends_at` | ใช้ตามที่มี |
| งบประมาณรวม (ยอดใช้จ่ายหรือจำนวนครั้ง) | Campaign `budget` (type `spend` / `usage`) | ใช้ตามที่มี |
| ใช้อัตโนมัติ (ไม่ต้องใส่ code) | Promotion `is_automatic` | ใช้ตามที่มี |
| จำนวนหน่วยที่ลดราคาสูงสุดต่อ cart line | `application_method.max_quantity` | ใช้ตามที่มี |
| Admin CRUD UI | หน้า Promotions/Campaigns ใน admin | ใช้ตามที่มี + widget |
| ราคาขีดฆ่าบน storefront | Starter แสดง `original_price` เทียบ `calculated_price` เฉพาะกรณี price list | **ช่องว่าง** → store API คืน promotion preview |
| Exclusivity ระหว่าง promotion | ไม่มี native (ตรวจ source 2.22.1) | **ขยาย** → hook `setPromotionContext` + `validate` ของ `updateCartPromotionsWorkflow`, `validate` ของ `completeCartWorkflow` (ADR-009) |
| ข้าม promotion ตามเงื่อนไขของ cart | Promotion rules ประเมินกับ promotion context | ใช้ตามที่มี — rule `exclusivity.code_applied eq "false"` (เดิม `ne "true"` — ภาคผนวก ADR-009 2026-12-01, OPS-47) |
| กัน race ข้าม cart ของลูกค้าคนเดียว | Locking module (Redis ใน prod, spec 07) | ใช้ตามที่มี — lock ต่อ `(campaign_id, customer_id)` ใน hook |
| ขยาย `completeCartWorkflow` พร้อม compensation | workflow hook `validate` (handler + compensate) | ขยาย — **hook หนึ่งตัวมี handler ได้ตัวเดียว** (กฎข้อ 8) |
| order ↔ cart | link `order.cart` ของ Medusa | ใช้ตามที่มี — FS-2 หา reservation จาก `cart_id` ของ order |
| variant id ของสินค้าที่มาจาก search hit | `GET /store/products?id[]=…&fields=id,variants.id` | ใช้ตามที่มี (FS-14) — ไม่เพิ่ม field ใน search index |
| ให้ข้อมูลแคตตาล็อกใน storefront สดภายในเวลาที่กำหนด | Next.js Data Cache: `fetch(..., { next: { revalidate, tags } })` (ไม่ใช่ของ Medusa) | ใช้ตามที่มี (FS-17, กฎข้อ 22) — ไม่เพิ่ม cache/infra |

ช่องว่างที่เราเติม (แบบบาง):
1. **Per-customer cap** ตลอดทั้งแคมเปญ (เช่น สูงสุด 2 หน่วยต่อลูกค้า) — Promotion มี
   `max_quantity` ต่อ cart แต่ไม่มีการจำกัดต่อลูกค้า custom module `flash_sale` เก็บตัวนับ
   การใช้งานโดย key เป็น `(campaign_id, customer_id)` และมี workflow hook สำหรับตรวจสอบ cart
2. **Countdown บน storefront + การแสดง "flash price"** บน PLP/PDP — ต้องมี store endpoint
   ที่คืน flash campaign ที่กำลังทำงานอยู่ และราคาหลังส่วนลดที่จะเป็นของ variant นั้น
3. **การแสดง flash stock** ("เหลือ 12 ชิ้น" / "สินค้าหมด") — optional; อิงจาก `total_cap − units_sold` ของ
   `FlashSaleConfig` (ตัวเดียวกับที่ FS-3 ใช้ตัดสิน `FLASH_SOLD_OUT`) **ไม่ใช่** campaign budget `usage` เพราะ Medusa นับ
   `usage` เป็นจำนวนครั้งที่ promotion ถูกใช้ต่อ order ไม่ใช่จำนวนหน่วย (order เดียว 3 ชิ้น = usage 1) — กฎข้อ 4

## Data model (module `flash_sale`)
```
FlashSaleConfig
  id, campaign_id (link → promotion campaign), per_customer_limit: int?, total_cap: int?,
  units_sold: int (atomic), show_countdown: bool, show_remaining: bool, banner_text: text?

FlashSaleUsage
  id, campaign_id, customer_id, units: int   // unique (campaign_id, customer_id)

FlashSaleReservation   (ใหม่ใน FS-3)
  id, cart_id, campaign_id, customer_id, units: int, released_at: timestamptz?
  // unique (cart_id, campaign_id)
```
Link: `flash_sale_config ↔ promotion_campaign`
ไม่มี DB check `units_sold <= total_cap` (กฎข้อ 12) — คง check เดิมของ FS-1 (`units_sold >= 0`, `total_cap > 0`)

## Workflows / hooks
- **Handler รวมของ `completeCartWorkflow.hooks.validate`** ไฟล์เดียว `src/workflows/hooks/complete-cart-validate.ts`
  (กฎข้อ 8) ทำตามลำดับ:
  1. ข้ามทั้งหมดหาก `cart.completed_at` มีค่า (retry, กฎข้อ 11)
  2. check ของ PROMO-1 (exclusivity, กฎข้อ 6e) — อ่านอย่างเดียว ไม่เขียนข้อมูล
  3. check + จองของ FS-3: หา flash campaign ใน cart (กฎข้อ 9) แล้ว acquire lock
     `flash_sale:customer:<campaign_id>:<customer_id>` ทุก campaign เรียงตาม `campaign_id` (กัน deadlock)
     จากนั้นเรียก service method ของ module `flash_sale` หนึ่งครั้ง ทำใน **transaction เดียว** ทุก campaign:
     (a) per-customer: `FlashSaleUsage.units + n <= per_customer_limit` ไม่เช่นนั้น `FLASH_LIMIT_EXCEEDED`
     แล้ว upsert `units = units + n`;
     (b) total cap: `UPDATE ... SET units_sold = units_sold + n WHERE id = ? AND (total_cap IS NULL OR units_sold + n <= total_cap)`
     ไม่มีแถวถูกอัปเดต → `FLASH_SOLD_OUT`;
     (c) insert `FlashSaleReservation(cart_id, campaign_id, customer_id, units=n)`
     ข้อใดล้ม → rollback ทั้ง transaction (ไม่มีการจองค้าง) แล้ว release lock
  - **Compensation** (เมื่อ step หลัง hook ใน `completeCartWorkflow` ล้ม): คืน usage + `units_sold` ตาม reservation
    ของ `cart_id` นั้นและลบ reservation ใน transaction เดียว; idempotent (ไม่มี reservation = ไม่ทำอะไร)
  - campaign budget ของ Medusa ไม่ atomic ข้าม cart ที่ทำงานพร้อมกัน ดังนั้นตัวนับของเราคือ source of truth
    สำหรับ "N พอดี"; ตั้ง campaign budget ให้เท่ากันไว้เป็น backstop
- **FS-2 คืนค่า** (ไม่มี subscriber บน `order.placed` อีก — การนับเกิดตอน complete แล้ว): subscriber บน
  `order.canceled` และ refund เต็มจำนวน (กฎข้อ 10) → workflow หา `cart_id` ของ order ผ่าน `query.graph`
  แล้วเรียก service method ที่ทำใน transaction เดียว:
  `UPDATE flash_sale_reservation SET released_at = now() WHERE cart_id = ? AND released_at IS NULL RETURNING ...`
  แล้วลด `FlashSaleUsage.units` และ `units_sold` ตาม `units` ที่ได้ — แถวที่ release แล้วไม่ถูกคืนซ้ำ (idempotent
  ทั้ง event ซ้ำและ event พร้อมกัน)
  - ความเสี่ยง (review FS-2): subscriber ที่ล้ม (เช่น DB ขาดชั่วคราว) ไม่ถูก retry → การคืนโควตาหายเงียบ → follow-up FS-8
- Exclusivity hooks (PROMO-1) ตามกฎข้อ 6 — ส่วนของ PROMO-1 ไม่เขียนข้อมูลจึงไม่มี compensation; compensation
  ของ handler รวมเป็นของส่วน FS-3 เท่านั้น

## API
- Store: `GET /store/flash-sales/active?region_id=&variant_ids[]=` → campaign
  (id, name, starts_at, ends_at, banner_text, `sold_out`, `remaining_units` — สองฟิลด์หลังมาจาก FS-7 แทน `remaining_usage` เดิม) และ `flash_price`
  ต่อ variant ที่คำนวณผ่าน compute API ของ Promotion module บน cart line สังเคราะห์ (FS-4; ข้อจำกัดของ preview ดูกฎข้อ 14)
  - FS-7 แก้ response นี้: เอา `remaining_usage` ออก แล้วเพิ่มต่อ campaign
    `sold_out: boolean` (= `total_cap` ไม่ใช่ null และ `units_sold >= total_cap`; ไม่ขึ้นกับ `show_remaining`) และ
    `remaining_units: number | null` (= `max(0, total_cap − units_sold)` เมื่อ `show_remaining=true` และ `total_cap` ไม่ใช่ null,
    มิฉะนั้น `null`) — อ่านจาก `FlashSaleConfig` ไม่อ่าน campaign budget (กฎข้อ 4)
- Admin: `GET/POST /admin/flash-sales/:campaign_id/config`

## Admin UI / Storefront
- Admin: widget บนหน้า Campaign detail: "Flash sale options" (per-customer limit,
  countdown, remaining, banner) การสร้าง campaign/promotion ยังคงใช้ UI ของ Medusa
- Storefront: banner แคมเปญพร้อม countdown; PDP แสดง flash price + ราคาขีดฆ่า +
  "สิ้นสุดใน"; cart แสดงรายการส่วนลด (starter ทำส่วนนี้อยู่แล้ว)

## Business rules
1. flash sale 1 รายการ = Medusa Campaign 1 รายการที่มี automatic promotion ≥1 ช่วงเวลาเป็นของ campaign
2. Medusa เป็นผู้ใช้ส่วนลดที่ระดับ cart; โค้ดของเราไม่คำนวณจำนวนส่วนลดเองเด็ดขาด (รอบ 52, ADR-038: เราส่ง "มุมมองหน่วยที่มีสิทธิ์" — ฐาน `subtotal ÷ quantity × k` — เข้า context ให้ Medusa คำนวณ; จำนวนเงินส่วนลดยังมาจาก Medusa และห้ามแก้ `amount` ของ adjustment เอง — กฎข้อ 35)
3. (รอบ 52: นับเฉพาะหน่วยที่ได้ราคา flash — กฎข้อ 34, 36) per-customer limit นับหน่วยที่ **complete cart สำเร็จแล้ว** (จองตอน complete ไม่ใช่ที่อยู่ใน cart) ลบด้วยหน่วยที่
   คืนแล้ว (กฎข้อ 10) โดย key เป็น `customer_id` (ต้องล็อกอินทั่วทั้งร้าน, spec 01)
4. **(รอบ 52 — ADR-038: ข้อความ/ผลของ `sold_out` บน storefront แทนด้วยกฎข้อ 38 เมื่อ FS-33 merge — แสดง "สิทธิ์ราคาพิเศษหมดแล้ว" และยังซื้อราคาปกติได้; ตัวนับ/`sold_out`/`remaining_units` ของ API คงเดิม)** ตัวนับที่แสดงบน storefront คือตัวนับเดียวกับที่ FS-3 ใช้ตัดสิน "ขายได้ N พอดี": storefront แสดง "สินค้าหมด"
   (`data-testid="flash-sold-out"`) เมื่อ `sold_out=true` (`units_sold >= total_cap`) และแสดง "เหลือ N ชิ้น" (`flash-remaining`) จาก
   `remaining_units` (FS-7) — ข้อความไทยตรงในโค้ด (ADR-014) ห้ามใช้ campaign budget
   `usage` เพื่อแสดงผล เพราะนับต่อ order ไม่ใช่ต่อหน่วย; campaign budget เป็นเพียง backstop (ถ้าหมดก่อน Medusa หยุดใช้
   promotion เอง)
5. เวลาที่กรอกใน admin (หน้า campaign/promotion ของ Medusa) ตีความตาม timezone ของเครื่องแอดมินตามพฤติกรรมของ Medusa — เครื่องแอดมินต้องตั้งเวลาเป็นไทย
   (ADR-018, 2026-10-28); จัดเก็บเป็น UTC
6. **Exclusivity** (เจ้าของระบบ, ADR-009): ส่วนลด flash ไม่ซ้อนกับ promotion code ใดๆ — **code ชนะ**
   (a) exclusive automatic promotion = `is_automatic=true` และมี rule
   `{ attribute: "exclusivity.code_applied", operator: "eq", values: ["false"] }` (ไม่พึ่ง module `flash_sale`)
   — เดิม `ne "true"`; Medusa 2.23 ไม่ตัด rule `ne` ที่ attribute ไม่อยู่ใน context จึงเปลี่ยน (ภาคผนวก ADR-009 owner 2026-12-01, OPS-47)
   `isExclusiveAutomatic` รู้จักรูปเดิมระหว่าง migrate; migration script `exclusivity-rule-eq-false` แปลง rule เดิมตอน `db:migrate`
   (b) hook `setPromotionContext` ของ `updateCartPromotionsWorkflow` ตั้ง `exclusivity.code_applied` เป็น `"true"`
   เมื่อชุด code ผลลัพธ์ (ตาม `action` add/remove/replace) มี promotion ที่ `is_automatic=false` อย่างน้อยหนึ่งตัว
   (รวม `GB-*`) มิฉะนั้น `"false"` — ตั้งค่าเสมอ; Medusa จึงข้ามส่วนลด flash เอง ทั้งตอน apply code,
   add-to-cart (`refreshCartItemsWorkflow`) และ refresh; ลบ code ออก → flash กลับมา
   (c) group buy: `GB-*` เป็น code → ส่วนลด GB ชนะ flash หลุดด้วยกลไกเดียวกัน (spec 04 กฎข้อ 7)
   (d) hook `validate` ของ `updateCartPromotionsWorkflow` ปฏิเสธ `GB-*` + code อื่นด้วย `PROMOTION_NOT_COMBINABLE`
   (ไม่ปฏิเสธกรณี flash + code)
   (e) ด่านสำรอง: hook `validate` ของ `completeCartWorkflow` ปฏิเสธ `PROMOTION_NOT_COMBINABLE` หาก cart มี exclusive
   automatic promotion ร่วมกับ code ใดๆ หรือ `GB-*` ร่วมกับ code อื่น
   (f) PROMO-1 ส่งมอบ: constant `EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE`, helper `exclusiveAutomaticRule()` และ
   `isExclusiveAutomatic(promotion)` (pure, unit test), hook ทั้งสามข้างบน, integration test AC-8 (API)
   ผู้ใช้: FS-5 (ใส่ rule ให้ flash promotion), FS-6 (ข้อความบน storefront), GB-3 (join)
   (g) known limitation: flow ที่ค้นหา automatic promotion เองนอก `updateCartPromotionsWorkflow`
   (admin draft order `computeDraftOrderAdjustmentsWorkflow`/`refreshDraftOrderAdjustmentsWorkflow`, price preview ของ FS-4) จะไม่ได้ F
   ถ้าไม่ส่ง context `exclusivity.code_applied` (rule `eq "false"` ไม่ผ่าน) — FS-4 ต้องส่ง `"false"` เอง; order edit/exchange
   (`computeAdjustmentsForPreviewWorkflow`) มี handler ของ hook `setPromotionContext` (OPS-47, owner 2026-12-01 ข้อ a): `"false"` เฉพาะเมื่อ
   `order.promotions` มี exclusive automatic อยู่แล้ว ไม่งั้น `"true"` → order ที่ได้ F ยังได้ F, order ที่มี code หรือมีแค่ automatic อื่นไม่ได้ F (เท่า 2.22.7)
   ยกเว้น order ที่มี flash A แล้วเพิ่มสินค้าของ flash B ได้ flash B (owner ยอมรับ) และ order edit ไม่บังคับ per_customer_limit (เท่า 2.22.7)
   — ตารางผลวัดในภาคผนวก ADR-009 ข้อ 3, คำเตือนแอดมินใน `docs/guides/admin-promotions.md`
7. ทุก automatic promotion ของ flash campaign ต้องมี exclusivity rule; การบันทึก config ใน FS-5 ใส่ให้อัตโนมัติ
   (idempotent: step ของเราเรียก `addPromotionRules` ของ Promotion module ทีละ promotion ที่ยังไม่มี rule, compensation เรียก
   `removePromotionRules` กับ rule ที่เพิ่งเพิ่ม — Medusa 2.22.1 ไม่มี `addPromotionRulesWorkflow`; core-flows มี
   `addRulesToPromotionsStep`/`createPromotionRulesWorkflow` แต่รับ **ครั้งละ promotion เดียว** ขณะที่จำนวน promotion ใน campaign
   ไม่แน่นอน จึงต้องเขียน step เองที่วนหลาย promotion ใน step เดียว) เพราะฟอร์ม promotion ของ Medusa
   admin ไม่มี attribute นี้; promotion ที่เพิ่มเข้า campaign **หลัง** บันทึก config ยังไม่มี rule จนกว่าจะบันทึก config ซ้ำ
   (widget เตือนตาม Q1) — การใส่อัตโนมัติ (FS-9) **owner ตัดสินไม่ทำ 2026-10-27**: admin บันทึก config ซ้ำเองตามคำเตือนของ widget
8. **hook ของ Medusa หนึ่งตัวมี handler ได้ตัวเดียว** (`createHook` ใน 2.22.1 โยน
   "Cannot define multiple hook handlers for the validate hook") — ใช้กับทุก spec: task ที่ใช้ hook เดียวกันต้องรวม
   handler ไว้ไฟล์เดียว แต่ละ task ส่งมอบ check เป็น function ที่ export แล้วให้ handler รวมเรียกตามลำดับ
   `completeCartWorkflow.hooks.validate` → `src/workflows/hooks/complete-cart-validate.ts`: PROMO-1 ก่อน แล้ว FS-3
   (check ที่อ่านอย่างเดียวมาก่อน check ที่เขียนข้อมูล; check ใหม่ในอนาคตเพิ่มในไฟล์นี้)
9. **(รอบ 52 — ADR-038: แทนด้วยกฎข้อ 34 + 36 เมื่อ FS-30/FS-31 merge — นับเฉพาะหน่วยที่ได้ราคา flash ไม่ใช่ quantity เต็ม)** **units ที่นับ** ต่อ campaign = ผลรวม `quantity` **เต็ม** ของทุก cart line ที่มี adjustment จาก promotion ของ
   campaign นั้น (ไม่ใช่ `min(quantity, max_quantity)`) ใช้ทั้ง per-customer limit และ total cap; campaign ที่ไม่มี
   `FlashSaleConfig` ไม่ใช่ flash sale → ไม่ตรวจไม่จอง; มี config → จองเสมอ (`units_sold` นับแม้ `total_cap` เป็น null)
   และตรวจเฉพาะ limit ที่ตั้งค่าไว้
10. การคืนค่า (FS-2): `order.canceled` หรือ refund เต็มจำนวนของ order → คืน **ทั้ง** `FlashSaleUsage.units` ของลูกค้า
    และ `units_sold` ตาม reservation ของ cart ของ order นั้น ครั้งเดียวต่อ reservation
    "refund เต็มจำนวน" มีเกณฑ์เดียว (owner, 2026-10-25): ยอด refund รวมของ order ≥ ยอด capture รวม **และ** ยอด capture รวม > 0
    เทียบด้วย `MathBN`/BigNumber (ห้ามใช้ number) — ไม่สนว่า refund มาจาก cancel, return หรือ refund ด้วยมือ;
    refund รวมยังไม่ถึง capture รวม → ไม่คืน; return ที่ไม่มี refund → ไม่คืน
11. hook validate ข้ามทุก check เมื่อ `cart.completed_at` มีค่า (การ retry complete คืน order เดิม ไม่จองซ้ำ)
12. (รอบ 52: "ทุก complete ถัดไปล้ม" → เฉพาะ cart ที่คำนวณราคา flash ไว้ก่อน cap เต็ม; cart ที่คำนวณหลังได้ราคาปกติและ complete ได้ — กฎข้อ 35, 36) ไม่มี DB check `units_sold <= total_cap` — ใช้ `WHERE` แบบมีเงื่อนไขตอนจองแทน เพื่อให้ FS-5 ลด `total_cap`
    ต่ำกว่า `units_sold` ได้; เมื่อ `units_sold >= total_cap` ทุก complete ถัดไปที่มี units > 0 ล้มด้วย `FLASH_SOLD_OUT`
13. (PROMO-2) code ธุรกิจของเรา (`PROMOTION_NOT_COMBINABLE`, `FLASH_*`, และ code `GB_*` ของ spec 04) ต้องถึง client ในรูปแบบเดียว
    ทุก route (ทั้ง route ของ Medusa และของเรา): **HTTP 409 body `{ type: "conflict", code: "<CODE ของเรา>", message }`** — code
    อยู่ในฟิลด์ `code` เสมอ (ตรงกับ spec 04 กฎข้อ 11) กลไก: override `errorHandler` ใน `defineMiddlewares` (กลไกทางการของ Medusa)
    ให้แปลงเฉพาะ error ที่มี code ของเรา (เช่น `MedusaError(CONFLICT, message, code)`; builder ตรวจว่า `code` รอดผ่าน workflow
    engine/hook จริงแล้วบันทึกวิธีที่ใช้ลงกฎนี้) error อื่นส่งต่อให้ `errorHandler` เดิมของ Medusa — ห้ามห่อ route ของ Medusa ใหม่
    ถ้าต้องทำมากกว่านี้ให้หยุดและเขียน ADR; route ของเราเอง (เช่น GB join ใน GB-3) ใช้กลไกเดียวกันนี้ ไม่แปลงเอง
    **วิธีที่ใช้จริง (PROMO-2):** `apps/backend/src/api/error-handler.ts` (`businessErrorHandler`) มี allow-list
    `BUSINESS_CONFLICT_CODES` — error ที่ `code` อยู่ใน list → 409 `{ type: "conflict", code, message }` (ตัดสินจาก `code`
    ไม่ดู `type`) ที่เหลือส่งให้ `errorHandler()` ของ Medusa ตามเดิม; วิธี throw: `new MedusaError(MedusaError.Types.CONFLICT,
    message, "<CODE>")` แล้ว **เพิ่ม code ลง allow-list** (GB-3 เพิ่ม `GB_*` ที่เป็น 409; code ที่ spec กำหนดเป็น 400 เช่น
    `GB_DISCOUNT_NOT_APPLIED` ไม่ใส่ — handler ของ Medusa คง `code` ของ `NOT_ALLOWED` อยู่แล้ว) `code` รอดผ่าน workflow engine
    เพราะ orchestrator ส่ง error ผ่าน `serializeError` ซึ่งคง own property (`type`, `code`, `message`) เป็น object ธรรมดา
    (ไม่ใช่ instance ของ `MedusaError`) handler จึงอ่าน property ตรงๆ ไม่ใช้ `instanceof` (ยืนยันด้วย test ผ่าน hook ของ
    `updateCartPromotionsWorkflow`/`completeCartWorkflow` จริงใน AC-12)
14. **ข้อจำกัดของ price preview (FS-4)**: `flash_price` คิดเฉพาะ promotion ที่ `application_method.target_type = "items"`
    (promotion แบบ `order`/`shipping_methods` ในแคมเปญไม่สะท้อนใน `flash_price` แม้มีผลใน cart); promotion `type = "fixed"`
    ใน region ราคารวมภาษี (THB VAT 7%) ค่า preview อาจต่างจากยอดใน cart จริง — ยอดใน cart (คำนวณโดย Medusa) เป็นค่าที่ถูกต้อง
    เสมอ; percentage ไม่ได้รับผลกระทบ (owner ยอมรับใน v1, Q4)
15. (FS-10, QA FS-5 D-1r) widget "Flash sale options" ส่ง `POST .../config` ได้ครั้งเดียวต่อการกด Save จนกว่า response กลับ — กันด้วย
    in-flight flag แบบ `useRef` (ตั้งก่อน `await` แบบ synchronous) ไม่พึ่ง state ของ React เพียงอย่างเดียว เพราะคลิกซ้ำใน tick เดียว
    เห็น state เดิม (ข้อมูลไม่เสียอยู่แล้วเพราะ lock แต่ไม่ควรมี request ซ้ำ)
16. (FS-11, review FS-8 #69) เส้นทาง `payment.refunded` ต้องได้กลไก retry เดียวกับ `order.canceled` ของ FS-8: การหา order/`cart_id` จาก payment และเกณฑ์
    refund เต็มจำนวน (กฎข้อ 10) ต้องอยู่**ใน** workflow (step) ไม่ใช่ใน subscriber ก่อนเรียก workflow — subscriber เหลือเพียงส่ง id จาก event เข้า workflow
    เพื่อให้ error ชั่วคราวระหว่างหา order ถูก retry/กวาดซ้ำได้
17. (**ปิดรอบ 10 — ไม่ต้องทำ**: QA #115 `docs/evidence/flash-sale/FS-6/REPORT.md` หัวข้อ "ราคา PDP เทียบกับ cart" ตรวจ target rule 5 แบบ (`items.product.id`,
    `items.product_id`, `items.variant_id`, `items.product.collection_id`, `items.product.categories.id`) + fixed ฿100 + จำนวน 2 แล้ว preview = `cart.total` ทุกกรณี —
    preview ส่งทั้ง `product_id` และ `product` ของ variant อยู่แล้ว (`apps/backend/src/lib/flash-sale-preview.ts`) และ cart ของ Medusa ก็รับทั้งสองแบบ ข้อกังวลเดิมไม่เกิดจริง)
    ข้อความเดิม: (FS-12, รอบ 9 — follow-up qa/review FS-6 #115) context ของ item ที่ preview ส่งให้ `computeActions` (`get-active-flash-sales.ts`) ต้องมีรูปเดียวกับ context ที่
    Medusa สร้างตอนคำนวณ promotion ของ cart (builder อ่าน core-flows 2.22.1 ว่า cart ส่ง field ใดของ item เช่น `product.id` แบบซ้อน) — promotion ที่มีผลกับสินค้าใน cart ต้อง
    มี `flash_price` ใน preview และ promotion ที่ไม่มีผลใน cart ต้องไม่มี (ปัจจุบัน preview ส่ง `product_id` แบน ทำให้ rule `items.product.id` กับ preview ไม่ตรงกัน); ข้อจำกัดของ
    กฎข้อ 14 ยังคงเดิม
18. (รอบ 52: ส่วน disable ปุ่มแทนด้วยกฎข้อ 38a) (FS-13, รอบ 9 — qa FS-6 #115) storefront: เมื่อ `sold_out=true` ปุ่มเพิ่มลง cart ของสินค้านั้นบน PDP (`add-product-button`) ถูก disable และแสดง `flash-sold-out`
    (ไม่ให้ลูกค้าไปล้ม `FLASH_SOLD_OUT` ตอน checkout); การ์ดสินค้าใน PLP และแถบล่างของ PDP บนมือถือแสดงราคา flash เหมือน PDP
19. (FS-14, รอบ 10 — FS-13 #129 ส่งมอบเฉพาะ collection/category + PDP) การ์ดสินค้าบนหน้า `/store`, ผลค้นหา (`/search`) และ rail สินค้าของหน้าแรกแสดงราคา flash แบบเดียวกับการ์ดของ
    FS-13 (test id `flash-price`/`flash-original-price` เดิม) — (แก้ถ้อยคำรอบ 11 ตามที่ FS-14 #148 พบ) แหล่งข้อมูลของแต่ละหน้าต่างกัน: **`/store`** อ่านจาก search index
    (`/store/search`) ซึ่ง hit ไม่มี variant id → storefront หา variant id ของการ์ดที่แสดงอยู่ด้วย `GET /store/products` ของ Medusa
    (`id[]=<hit ids>&fields=id,variants.id`) **หนึ่ง request ต่อหน้า**; **`/search` และ rail หน้าแรก** อ่านจาก `GET /store/products` ของ Medusa อยู่แล้ว (`listProducts`, ไม่ใช่ search index)
    จึงได้ variant id จาก response เดิม — ทุกหน้าเรียก data function flash เดิม (แบ่งชุด ≤ 24 variant) และ**ไม่**เพิ่ม field ใน search index
    (เลี่ยงลำดับ release ของ spec 01 กฎข้อ 15); การ์ดที่ยังไม่ได้ข้อมูล flash แสดงราคาปกติ (ไม่ค้าง skeleton)
    — หน้าแรกแสดงข้อมูลใหม่ได้จริงต้องมี FS-17 (กฎข้อ 22) ด้วย; หน้าที่เปิดค้างไว้ไม่อัปเดตราคาเองเมื่อแคมเปญหมดเวลา (qa #148 O-1) — ยอมรับใน v1: reload แล้วถูกต้อง
    และราคาที่ใช้จริงคือราคาใน cart (ไม่มี task)
20. (รอบ 52: (a) แทนด้วยกฎข้อ 38c, (b) แทนด้วยกฎข้อ 39, (c) ข้อความของ `FLASH_*` แทนด้วยกฎข้อ 40a) (FS-15, รอบ 10 — qa FS-6 O-1 #115 / CORE-24 #134) จำนวนที่เกินโควตา flash:
    (a) PDP: เมื่อแคมเปญของ variant มี `remaining_units` (ไม่ใช่ null) และจำนวนที่เลือกใน `product-quantity-select` (CORE-24) > `remaining_units` → แสดง
    `flash-qty-exceeds-remaining` (ข้อความไทยบอกจำนวนที่เหลือ) และ disable `add-product-button` จนกว่าจะลดจำนวน (units นับเต็มจำนวนตามกฎข้อ 9 → เกินแล้ว complete ล้มแน่นอน);
    `remaining_units = null` → ไม่เตือน (ไม่รู้ยอด)
    (b) cart: line ที่มี adjustment ของ flash campaign และ `quantity > remaining_units` แสดง `cart-flash-exceeds-remaining` ที่ line นั้น (ไม่บล็อกการแก้จำนวน)
    (c) checkout: complete ล้มด้วย code `FLASH_SOLD_OUT`, `FLASH_LIMIT_EXCEEDED`, `PROMOTION_NOT_COMBINABLE` (409 ของ PROMO-2) → ข้อความไทยเฉพาะของแต่ละ code ใน error ของขั้น
    review (ไม่ใช่ข้อความอังกฤษของ backend และไม่ใช่ข้อความ fallback ทั่วไป) — อ่าน `code` จาก error ถ้า js-sdk 2.22.1 เก็บไว้ (builder ตรวจ `FetchError`); ถ้าไม่เก็บ map
    ด้วยข้อความคงที่ของ backend พร้อม contract test ที่อ่าน source backend (แบบเดียวกับ spec 01 กฎข้อ 66c)
21. (FS-16, รอบ 10 — qa FS-13 #129 O-A/O-B/O-C) (a) PDP ของสินค้าที่ยังโหลดข้อมูล flash ไม่เสร็จ: `add-product-button` อยู่ในสถานะรอ (`disabled` + `aria-busy="true"`) จน request
    flash ตอบ (สำเร็จหรือ error — error แล้วปุ่มกลับมากดได้, ไม่ค้าง) (r67: `aria-busy` ช่วง `flash.loading` ที่ส่งเองคงอยู่ และ OR กับ `aria-busy` ของ wrapper ช่วง `isLoading` — spec 09 กฎ 118e) (b) เมื่อ variant ที่เลือกมีราคา flash ราคาบน `product-price` (ด้านบนของ PDP) แสดงราคาเดิมแบบขีดฆ่า
    (`text-decoration: line-through`) — ไม่แสดงราคาเต็มแบบปกติคู่กับกล่อง flash (c) (รอบ 52: ข้อความ → กฎข้อ 38d; **r74: เลิกป้าย → กฎข้อ 56 การ์ดแสดงราคาปกติเฉยๆ**) การ์ด PLP/`/store` ของสินค้าที่แคมเปญ `sold_out=true` แสดงป้าย `flash-card-sold-out`
    (ข้อความไทย) และราคาปกติ
22. (FS-17, รอบ 11 — เงื่อนไขของ review #148, ยืนยันโดย QA #148) cache ของข้อมูลแคตตาล็อกใน storefront: `listCollections`, `getCollectionByHandle`, `listProducts`
    (รวม `listProductsWithSort` ที่เรียกต่อ) ใน `lib/data/{collections,products}.ts` และ `listVariantIdsByProduct` ของ FS-14 ใช้ `cache: "force-cache"` + tag จาก cookie
    `_medusa_cache_id` — ตอน render หน้า static/ISR ไม่มี cookie จึงไม่มี tag และไม่มี `revalidate` → fetch ถูก cache ไม่มีกำหนด (collection/สินค้าใหม่ไม่ขึ้นหน้าแรกจน build ใหม่)
    แก้เป็น: fetch เหล่านี้ตั้ง `next.revalidate = 60` (วินาที) **เสมอ** และคง tag เดิมเมื่อมี cookie (การ revalidate ตาม tag หลัง action ของ starter ยังทำงาน) — ใช้กลไก Data Cache/ISR
    ของ Next ไม่เพิ่ม infra (ADR-017 ทางเลือก A, accepted owner 2026-10-27); ข้อมูลใหม่ปรากฏบนหน้าแรก, `/store`, `/search`, collection ภายใน ≤ 90 วินาที (สอดคล้อง spec 01 กฎข้อ 66f); `listRegions`/อื่นๆ นอก 4 ฟังก์ชันนี้ไม่อยู่ในขอบเขต;
    nit #148: data function ของ `/store` ไม่ยิง `GET /store/products` เมื่อชุด hit ว่าง (short-circuit)
23. (FS-18, รอบ 12 — review #164 FS-17, builder FS-17, qa #177, qa #148 O-3) (a) fetch ใน `lib/data/*` ที่ยังใช้ `force-cache` โดยไม่มี `revalidate` — อย่างน้อย `listCategories`,
    `getCategoryByHandle`, `listRegions`, `retrieveRegion`, `retrieveCollection` — ตั้ง `next.revalidate = 60` เสมอและคง tag เดิมเมื่อมี cookie (กลไกเดียวกับกฎข้อ 22 / ADR-017 ทางเลือก A
    ที่ accepted แล้ว — ไม่ใช่การตัดสินใจใหม่); (b) e2e ของ FS-14/FS-17 ที่สร้าง collection/สินค้า/แคมเปญ ลบข้อมูลทั้งหมดใน `afterAll` ก่อน assert ผลการลบ (`ok()` ทุกตัว — collection
    ไม่ค้างใน footer), `toPass` ใช้ `intervals` 1–2 วินาที; (c) `/store` เมื่อค้นใหม่ เรียกข้อมูล flash ด้วยชุด variant ของผลค้นหาล่าสุดเท่านั้น (ไม่ยิงซ้ำด้วยชุดเก่า);
    (รอบ 13, qa #190 FS-16) (b) ครอบ `e2e/flash-sale-fs16.spec.ts` ด้วย — `afterAll` เดิมไม่ลบสินค้า/collection ทำให้ชื่อ collection ยาวค้างใน footer และดันหน้า 375px กว้างเป็น 380px
24. (FS-19, รอบ 13 — qa/review #190 FS-16, review #199 CORE-25) PDP บนมือถือ: (a) ปุ่มของแถบล่าง (`MobileActions`, `mobile-cart-button`) รอข้อมูล flash แบบเดียวกับกฎข้อ 21a
    (`disabled` + `aria-busy="true"` ระหว่าง `flash.loading`, error แล้วกดได้) — ปุ่มเพิ่มลงตะกร้าสองจุดของ PDP ต้องไม่ต่างกัน; (b) เมื่อปุ่มเพิ่มลงตะกร้าหลักเข้ามาในจอ แถบล่างต้องไม่ทับปุ่มหลัก
    แม้ระหว่าง transition (เลื่อนเร็ว) — ซ่อนแถบทันทีโดยไม่จางทับ (การจางตอนแสดงยังมีได้) ต่อยอดกฎข้อ 78 ของ spec 01 (CORE-25)

## Acceptance criteria
- AC-1 เมื่อมีแคมเปญที่ทำงานอยู่ (−20% สำหรับ collection X, automatic) และลูกค้าเพิ่มสินค้า X
  ลง cart แสดงยอดรวมหลังส่วนลด; หลัง `ends_at` cart ใหม่แสดงราคาเต็ม ✓ FS-6 (e2e)
- AC-2 **(รอบ 52: (a)(b) แทนด้วย AC-38 a/d/g เมื่อ FS-31 merge; (c) คงเดิม)** ให้ `per_customer_limit=2`
  (a) ลูกค้าที่ complete cart สำเร็จไปแล้ว 2 หน่วย (usage = 2) complete cart ที่มีเพิ่มอีก 1 หน่วย → ล้มเหลว
  `FLASH_LIMIT_EXCEEDED`, usage ยังเป็น 2, `units_sold` ไม่เปลี่ยน, ไม่มี order ใหม่
  (b) ลูกค้าใหม่ complete cart ที่มี line flash `quantity=3` (promotion `max_quantity=1`) → ล้มเหลว
  `FLASH_LIMIT_EXCEEDED` (นับ 3 ไม่ใช่ 1, กฎข้อ 9)
  (c) ลูกค้าใหม่ complete cart 2 หน่วย → สำเร็จ และทันทีหลัง response usage = 2, `units_sold` เพิ่ม 2
  (ไม่ต้องรอ `order.placed`)
- AC-3 **(รอบ 52: แทนด้วย AC-38 c/g — cart ที่คำนวณหลัง cap เต็มได้ราคาปกติและ complete ได้)** เมื่อ `total_cap=10` และ complete สำเร็จครบ 10 หน่วยแล้ว (`units_sold=10`) checkout ครั้งที่ 11 → ล้มเหลว
  `FLASH_SOLD_OUT`, `units_sold` ยังเป็น 10, usage ของลูกค้าคนนั้นไม่เปลี่ยน
- AC-4 `GET /store/flash-sales/active` คืนข้อมูล countdown และ `flash_price` สำหรับ variant
  ในแคมเปญ; PDP แสดง countdown และราคาขีดฆ่า (screenshot) ✓ FS-4 (API), FS-6 (PDP e2e)
- AC-5 เมื่อ order ที่มี flash unit 2 หน่วยถูกยกเลิก (`order.canceled`) usage ของลูกค้าลดลง 2 **และ** `units_sold`
  ลดลง 2 และ reservation มี `released_at`; refund เต็มจำนวนของ order ลักษณะเดียวกันให้ผลเดียวกัน
  (a) (กฎข้อ 10) order capture ฿1,000: refund ผ่าน return ครบ ฿1,000 → คืน 2 หน่วย; refund ฿999.99 → ไม่คืน; refund ฿600 แล้ว
  ฿400 (สองครั้ง) → คืนหลังครั้งที่สองครั้งเดียว; order ที่ capture = 0 แล้วมี refund event → ไม่คืนผ่านเส้นทาง refund
- AC-6 การประมวลผล event คืนค่าของ order เดิมซ้ำ (ส่ง `order.canceled` สองครั้งตามลำดับ, สองครั้งพร้อมกัน
  และ refund ตามด้วย cancel) คืน usage และ `units_sold` เพียงครั้งเดียว
- AC-8 (code ชนะ, ADR-009) ให้ F = automatic promotion ที่มี exclusivity rule, N = automatic promotion ไม่มี rule
  (a) cart มีส่วนลด F อยู่ เมื่อใส่ code `SAVE10` → 200, `cart.promotions` มี `SAVE10` ไม่มี F, ไม่มี adjustment จาก F ✓ PROMO-1 (#21)
  (b) cart มี `SAVE10` แล้วเพิ่มสินค้า flash → ยังมี `SAVE10`, ไม่มี adjustment จาก F ✓ PROMO-1 (#21)
  (c) จาก (b) ลบ `SAVE10` → adjustment จาก F กลับมา ✓ PROMO-1 (#21)
  (d) cart ไม่มี code → F ถูกใส่ตามปกติ (context เป็น `"false"` ไม่ใช่ว่าง) ✓ PROMO-1 (#21)
  (e) cart มี `SAVE10` + สินค้าใน N → ได้ทั้ง `SAVE10` และ N ✓ PROMO-1 (#21)
  (f) cart ที่ถูกตั้งให้มี F + `SAVE10` พร้อมกัน (สร้างตรงผ่าน module ใน test) → complete cart ล้มเหลว `PROMOTION_NOT_COMBINABLE` ✓ PROMO-1 (#21)
  (g) storefront: cart ที่มี code และสินค้า flash แสดงข้อความ "Flash sale price can't be combined with promotion codes" (screenshot) ✓ FS-6 (ข้อความไทย `flash-not-combinable`)
- AC-7 (integration concurrency test)
  (a) complete พร้อมกัน 50 cart จากลูกค้าต่างคน คนละ 1 หน่วย ภายใต้ `total_cap=20` → สำเร็จ 20 รายการพอดี,
  `units_sold=20`, ผลรวม usage = 20, ที่เหลือ 30 ล้มด้วย `FLASH_SOLD_OUT`
  (b) ลูกค้าคนเดียวมี 2 cart (คนละ cart_id) cart ละ 2 หน่วย ภายใต้ `per_customer_limit=2` complete พร้อมกัน →
  สำเร็จ 1 ล้ม 1 ด้วย `FLASH_LIMIT_EXCEEDED`, usage = 2, `units_sold` เพิ่ม 2
- AC-9 (compensation) เมื่อ step หลัง hook ใน `completeCartWorkflow` ล้มหลังจองแล้ว (test ทำให้ล้ม เช่น
  payment authorization ล้ม) → complete ล้มเหลว, usage และ `units_sold` กลับเป็นค่าก่อน complete, ไม่มี reservation ของ cart นั้น
- AC-10 (retry) เรียก complete ซ้ำกับ cart ที่ complete สำเร็จแล้ว → ได้ order เดิม, usage และ `units_sold` ไม่เปลี่ยน
- AC-11 (ลด cap, กฎข้อ 12)
  (a) `POST /admin/flash-sales/:campaign_id/config` ตั้ง `total_cap=5` ขณะ `units_sold=10` → 200, `units_sold` ยังเป็น 10 ✓ FS-5 (#38)
  (b) (รอบ 52: เฉพาะ cart ที่คำนวณราคา flash ไว้ก่อนตั้งค่า — AC-38 g) config ที่มี `units_sold=10`, `total_cap=5` (ตั้งตรงผ่าน module ใน test) → complete cart ที่มี flash 1 หน่วย
  ล้มเหลว `FLASH_SOLD_OUT`
- AC-12 (PROMO-2, error code ถึง client) error handler ของ Medusa เขียนทับ `code`/`message` ของ `MedusaError.Types.CONFLICT` เป็น
  `invalid_state_error` + ข้อความกลาง ทำให้ client ไม่เห็น code ของเรา
  (a) `POST /store/carts/:id/promotions` ที่ถูก hook ปฏิเสธ (`GB-*` + `SAVE10`) → status 409 และ body
  `{ type: "conflict", code: "PROMOTION_NOT_COMBINABLE", message: <string ไม่ว่าง> }` ✓ PROMO-2
  (b) `POST /store/carts/:id/complete` ที่ล้มด้วย `PROMOTION_NOT_COMBINABLE`, `FLASH_LIMIT_EXCEEDED`, `FLASH_SOLD_OUT` → status 409
  และ body `{ type: "conflict", code: <code นั้น>, message }` (ฟิลด์ `code` เท่านั้น ไม่ใช่ใน `message` หรือ `error` ของ `type: "cart"`) ✓ PROMO-2
  (c) error อื่นของ Medusa ที่ไม่ใช่ของเรา (เช่น `CONFLICT` ที่ Medusa throw เอง) → status, `type`, `code`, `message` เหมือนก่อนแก้ ✓ PROMO-2
  (d) (owner Q-C) route ของเราที่เคยตอบ 409 เอง (เช่น `POST /admin/evoucher/codes/:id/void` บน code ที่ไม่ใช่ `available`) → ยังได้ 409
  body `{ type: "conflict", code: "EVOUCHER_CODE_NOT_AVAILABLE", message }` (code ที่ PROMO-2 ตั้ง; ตรงกับ spec 02 AC-10) และไฟล์ route ไม่มี `res.status(409)` (ตรวจด้วย test + grep ใน CI/review)
  ✓ PROMO-2 — `POST /admin/evoucher/codes/:id/void` (EV-5 #43) ย้ายมาแล้ว: route เดิมไม่มี code จึงตั้ง code ใหม่
  `EVOUCHER_CODE_NOT_AVAILABLE` (spec 02 AC-10 ระบุแค่ `<code ของเรา>`); unit test สแกน `src/api/**/route.ts` ว่าไม่มี `status(409)`
- AC-13 (FS-7, remaining อิงหน่วย, กฎข้อ 4) config `total_cap=10`, `show_remaining=true`
  (a) `units_sold=7` จาก order เดียว qty 3 + 4 order qty 1 (campaign budget usage ของ Medusa = 5) → `GET /store/flash-sales/active`
  คืน `remaining_units=3`, `sold_out=false` และ response ไม่มี key `remaining_usage`
  (b) `units_sold=10` → `remaining_units=0`, `sold_out=true` (ตรงกับ AC-3: checkout ถัดไปล้ม `FLASH_SOLD_OUT`)
  (c) `units_sold=10`, `total_cap=5` (AC-11) → `remaining_units=0`, `sold_out=true`
  (d) `show_remaining=false`, `units_sold=10` → `remaining_units=null`, `sold_out=true`; `total_cap=null` → `remaining_units=null`, `sold_out=false`
  (e) (รอบ 52: ข้อความใหม่และปุ่มกดได้ — AC-40 b) storefront: PDP ของสินค้าในแคมเปญที่ `sold_out=true` มี `flash-sold-out` ที่มองเห็นได้และมีอักษรไทย (screenshot, FS-6) ✓ FS-6
- AC-14 (FS-8) ทำให้การคืนค่าครั้งแรกของ `order.canceled` ล้ม (test inject error ครั้งเดียว) → ภายในรอบ retry/job ถัดไป usage และ
  `units_sold` ถูกคืนครบครั้งเดียว และ reservation มี `released_at`
- ~~AC-15~~ (FS-9) ยกเลิก — owner ตัดสินไม่ทำ FS-9 (2026-10-27); ไม่มี test
- AC-16 (FS-10, กฎข้อ 15) Given หน้า Campaign detail ที่มี widget "Flash sale options" When `dblclick` ปุ่ม Save (สองคลิกใน tick เดียว)
  Then มี `POST /admin/flash-sales/:campaign_id/config` 1 ครั้ง (นับด้วย `page.on("request")`) และปุ่ม disabled จน response กลับ;
  When Save อีกครั้งหลัง response กลับ Then ส่งได้ตามปกติ (e2e admin หรือ component test ที่ mock `fetch`)
- AC-17 (FS-11, กฎข้อ 16) Given order ที่มี flash 2 หน่วย capture ฿1,000 When refund เต็มจำนวน (`payment.refunded`) และขั้นหา order จาก payment ล้มครั้งแรก
  (test inject error ครั้งเดียว) Then ภายในรอบ retry/job ถัดไป usage และ `units_sold` ถูกคืนครบครั้งเดียว และ reservation มี `released_at`; AC-5 (a) และ
  AC-6 ยังผ่าน; ไฟล์ subscriber `payment.refunded` ไม่มีการเรียก `query.graph`/service (ตรวจด้วย unit test หรือ grep) (integration http)
- ~~AC-18~~ (FS-12) **ยกเลิกรอบ 10** — ปิดตามผล QA #115 (กฎข้อ 17) ไม่มี test ใหม่; ข้อความเดิม: (FS-12, กฎข้อ 17) Given แคมเปญ flash ที่มี automatic promotion P1 (target rule attribute `items.product.id` in [X]) และ P2 (rule attribute ที่ไม่ตรงกับ context ของ cart
  เช่น `items.product_id` in [Y]) When `GET /store/flash-sales/active` และเพิ่ม X, Y ลง cart ของลูกค้า Then สำหรับแต่ละสินค้า "มี `flash_price` ใน preview" ⇔ "line ใน cart มี
  adjustment ของ promotion นั้น" และ `flash_price` ของ X เท่ากับราคาต่อหน่วยหลังส่วนลดของ line X ใน cart (promotion แบบ percentage) (integration http)
- AC-19 (FS-13, กฎข้อ 18) **(รอบ 52: ส่วน `disabled` แทนด้วย AC-40 b)** Given สินค้าในแคมเปญที่ `sold_out=true` When เปิด PDP Then `add-product-button` เป็น `disabled` และเห็น `flash-sold-out`; Given แคมเปญที่ไม่ sold out
  When เปิด PLP (desktop) และ PDP ที่ viewport 375×812 Then การ์ดสินค้าและแถบล่างของ PDP แสดงราคา flash (test id ราคา flash เดียวกับ PDP ของ FS-6) (e2e, screenshot ≤ 2)
- AC-20 (FS-14, กฎข้อ 19) Given แคมเปญ flash active ของสินค้า X (ไม่ sold out) และสินค้า Y นอกแคมเปญ When e2e เปิด `/th/store`, `/th/search?q=<ชื่อ X>` และหน้าแรก Then การ์ดของ X
  มี `flash-price` และ `flash-original-price` ทุกหน้า, การ์ดของ Y ไม่มี; unit ของ data function ที่หา variant id ของ `/store` (mock SDK) ยืนยันว่าเรียก `GET /store/products` **1 ครั้ง**ต่อชุด hit ของหน้า (24 hit → 1 ครั้ง);
  diff ของ PR ไม่แตะ `apps/backend/src/search/` (grep) (e2e + unit Vitest)
- AC-21 (FS-15, กฎข้อ 20a/b) **(รอบ 52: แทนด้วย AC-40 c และ AC-41)** Given แคมเปญ `total_cap=3`, `show_remaining=true`, `units_sold=1` (`remaining_units=2`) When เลือกจำนวน 3 บน PDP Then เห็น `flash-qty-exceeds-remaining`
  มีอักษรไทย และ `add-product-button` disabled; เลือก 2 → ไม่มีคำเตือนและกดได้; Given `show_remaining=false` เลือก 3 Then ไม่มีคำเตือน; Given cart มี line ของ X qty 3 ขณะ
  `remaining_units=2` When เปิด `/th/cart` Then line นั้นมี `cart-flash-exceeds-remaining` (e2e)
- AC-22 (FS-15, กฎข้อ 20c) **(รอบ 52: ข้อความ → AC-42; ยังต้องต่างกันระหว่างสอง code)** Given cart ที่ complete แล้วได้ 409 `FLASH_SOLD_OUT` (ตั้ง `units_sold = total_cap` ระหว่าง checkout) When กดสั่งซื้อในขั้น review Then error ที่แสดงมีอักษรไทย,
  ไม่มีข้อความอังกฤษของ backend และต่างจากข้อความของ `FLASH_LIMIT_EXCEEDED` (unit Vitest ของ mapping ทั้ง 3 code + e2e 1 กรณี `FLASH_SOLD_OUT`); ถ้า map ด้วยข้อความ: contract test
  ที่อ่าน source ของ backend ล้มเมื่อข้อความ backend เปลี่ยน (positive control ใน evidence)
- AC-23 (FS-16, กฎข้อ 21) **(รอบ 52: "หลังตอบ disabled ด้วยเหตุ sold out" → หลังตอบกดได้ — AC-40 b)** Given PDP ของสินค้า X ในแคมเปญ sold out และ route ของ flash ถูกหน่วง 3 วินาที (route mock) When เปิดหน้า Then ระหว่างรอ `add-product-button` มี `aria-busy="true"`
  และ disabled, หลังตอบ disabled ด้วยเหตุ sold out; Given route ของ flash ตอบ 500 Then ปุ่มกลับมากดได้ภายใน 5 วินาที; Given แคมเปญไม่ sold out Then computed `text-decoration-line`
  ของราคาใน `product-price` มี `line-through`; Given แคมเปญ sold out When เปิด collection ของ X Then การ์ดของ X มี `flash-card-sold-out` มีอักษรไทย (e2e, screenshot ≤ 2)
  (**r74: ส่วนการ์ดแทนด้วย AC-603 — FS-N4**)
- AC-24 (FS-17, กฎข้อ 22) unit (Vitest, mock `sdk.client.fetch`, ไม่มี cookie `_medusa_cache_id`): `listCollections`, `getCollectionByHandle`, `listProducts`, `listVariantIdsByProduct`
  ส่ง `next.revalidate` เป็นตัวเลข ≤ 60 ทุกฟังก์ชัน; มี cookie → มีทั้ง `revalidate` และ tag `<ชื่อ>-<cacheId>`; data function ของ `/store` กับชุด hit ว่าง → ไม่เรียก fetch;
  e2e (บน `next build && next start` ของ CI): Given storefront เริ่มทำงานแล้ว When test สร้าง collection C ใหม่ (ชื่อมี run id) พร้อมสินค้า X ในแคมเปญ flash active ผ่าน admin API
  (helper ของ OPS-11; ลบใน `afterAll` และตรวจ `response.ok()`) Then ภายใน 90 วินาที (reload ซ้ำ) หน้าแรก `/th` มี rail ของ C และการ์ดของ X มี `flash-price`/`flash-original-price` —
  test หน้าแรกของ AC-20 ที่ FS-14 (#148) ทำเป็น `test.fixme` ต้องเปลี่ยนเป็น `test` และผ่าน (grep: ไม่มี `test.fixme` ใน spec ของ FS-14) (unit Vitest + e2e)
- AC-25 (FS-18, กฎข้อ 23) unit (Vitest, mock `sdk.client.fetch`, ไม่มี cookie): ฟังก์ชันในกฎข้อ 23a ส่ง `next.revalidate` เป็นตัวเลข ≤ 60 ทุกตัว; static: ใน `lib/data/` ไม่มี fetch ที่ตั้ง
  `force-cache` โดยไม่มี `revalidate` (ยกเว้นรายการที่ระบุเหตุผลใน test); grep: e2e ของ FS-14/FS-17 ตรวจ `ok()` ของทุก request ลบใน `afterAll` และไม่มี `toPass` ที่ไม่ระบุ `intervals`;
  e2e: ค้น `/th/store?q=<X>` แล้วค้นใหม่ `q=<Y>` → request ข้อมูล flash หลังค้นครั้งที่สองมี variant ของผล Y เท่านั้นและเกิด 1 ครั้ง (นับด้วย `page.on("request")`) (unit Vitest + e2e);
  (รอบ 13) grep ของ `afterAll` ครอบ `flash-sale-fs16.spec.ts` ด้วย (ลบสินค้า + collection + แคมเปญที่สร้าง, `ok()` ทุกตัว) และท้าย `afterAll` ยืนยันด้วย admin API ว่า
  collection/สินค้าที่ suite สร้าง (ชื่อมี run id) ไม่เหลือ (`count = 0`)
- AC-26 (FS-19, กฎข้อ 24) e2e ที่ 375×812: Given PDP ของสินค้าในแคมเปญ flash และ route ของ flash หน่วง 3 วินาที (route mock) When เลื่อนจนแถบล่างแสดง Then `mobile-cart-button` มี `aria-busy="true"`
  และ disabled ระหว่างรอ และกดได้หลังตอบ; Given route ของ flash ตอบ 500 Then `mobile-cart-button` กดได้ภายใน 5 วินาที; Given แถบล่างแสดงอยู่ When เลื่อนแบบไม่ smooth ด้วย
  `add-product-button.scrollIntoView({ block: "center" })` (ปุ่มหลักอยู่กลางจอ จึงอยู่ในพื้นที่ที่แถบล่างจะทับถ้ายังแสดง) Then `expect.poll` ภายใน ≤ 100ms แถบล่างมี computed `opacity` 0
  หรือไม่อยู่ใน DOM **และ**ไม่มี frame ใดระหว่าง leave transition ที่แถบทับปุ่มหลักขณะ `opacity` > 0 (sampler ในหน้า: `requestAnimationFrame` loop บันทึก computed `opacity`
  + การทับของ `getBoundingClientRect()` ทุก frame ตั้งแต่ก่อน scroll จนแถบซ่อน — ไม่มีตัวอย่างที่ทับและ 0 < `opacity` < 1 คือไม่มีการจางทับ ส่วน frame ที่แถบยังแสดงเต็มก่อนเริ่มซ่อน
  ยอมรับได้ภายในเพดาน 100ms) — ไม่บังคับวิธีเขียน (IntersectionObserver + React render หรือ scroll listener ก็ได้); ทำซ้ำ `--repeat-each=5`;
  AC-23 และ AC-116 (spec 01) ยังผ่าน (e2e)

## Non-functional
- การจอง usage + `units_sold` อยู่ใน request path ของ complete cart (ข้อตัดสิน owner) ภายใต้ lock ต่อ
  `(campaign_id, customer_id)` และ transaction เดียว — สั้น ไม่เรียก service ภายนอก; lock ต่อลูกค้าจึงไม่ทำให้
  ลูกค้าต่างคนรอกัน (total cap ใช้ `WHERE` แบบมีเงื่อนไข) ต้องใช้ Locking provider Redis ใน prod (spec 07)
  เพราะ in-memory provider ไม่กันข้าม instance; lock timeout → complete ล้มโดยไม่จองอะไร
- การคืนค่า (FS-2) ทำใน subscriber (worker) idempotent ด้วย `released_at` ของ reservation
- namespace lock `flash_sale:*` ไม่ซ้อนกับ lock ของ group buy (ADR-009) จึงไม่มีลำดับ lock ข้าม feature

## แผนการทดสอบ
- Unit: การคำนวณ units ต่อ campaign จาก cart lines (กฎข้อ 9), helper สำหรับช่วงเวลา, `exclusiveAutomaticRule` /
  `isExclusiveAutomatic` / การคำนวณชุด code ผลลัพธ์และค่า flag ตาม `action` (PROMO-1)
- Integration (modules): service method จอง/คืน/compensate ของ `flash_sale` (rollback ทั้ง transaction, `released_at`)
- Integration (http): AC-1, AC-2, AC-3, AC-5 (รวม a), AC-6, AC-7, AC-8 (a)–(f), AC-9, AC-10, AC-11, AC-12, AC-13 (a)–(d), AC-14, AC-17
- Unit (FS-2): เกณฑ์ refund เต็มจำนวนด้วย BigNumber (กฎข้อ 10)
- Unit (FS-7): การคำนวณ `sold_out` / `remaining_units` จาก config (AC-13 a–d รวม clamp ที่ 0)
- e2e: AC-8 (g), AC-13 (e)
- e2e admin / component test: AC-16
- ~~Integration (http): AC-18 (FS-12)~~ (ปิดรอบ 10); e2e: AC-19 (FS-13)
- e2e + unit Vitest: AC-20 (FS-14), AC-21, AC-22 (FS-15), AC-23 (FS-16), AC-24 (FS-17 — รวม test หน้าแรกของ AC-20), AC-25 (FS-18)
- (รอบ 13) e2e: AC-26 (FS-19)
- e2e: AC-4 (screenshot PLP/PDP/cart ที่ T-1min และ T+1min โดยใช้ clock control)

## Tasks
| ID | Task | Depends |
|----|------|---------|
| PROMO-1 | Exclusivity ตามกฎข้อ 6: constant + helper (unit), hook `setPromotionContext` + `validate` ของ `updateCartPromotionsWorkflow`, `validate` ของ `completeCartWorkflow` + integration test (AC-8 a–f; test สร้าง F/N/`GB-*` เองด้วย helper ไม่พึ่ง FS/GB) | CORE-2 |
| FS-1 | Module `flash_sale` model/service/link/migration + unit test (ไม่กระทบจาก ADR-009: การระบุ exclusive ไม่ใช้ module นี้) | CORE-2 |
| FS-3 | Model + migration `FlashSaleReservation`; handler รวม `src/workflows/hooks/complete-cart-validate.ts` (ย้ายการลงทะเบียน `completeCartWorkflow.hooks.validate` ของ PROMO-1 มาไฟล์นี้ เรียก check PROMO-1 ก่อน, กฎข้อ 8); lock ต่อ `(campaign_id, customer_id)` + จอง usage/`units_sold`/reservation ใน transaction เดียว + compensation; ข้ามเมื่อ `completed_at` มีค่า (AC-2, AC-3, AC-7, AC-9, AC-10, AC-11 b; AC-8 f ต้องยังผ่าน) | FS-1, PROMO-1 |
| FS-2 | Subscriber คืนค่า `order.canceled` + refund เต็มจำนวน (เกณฑ์กฎข้อ 10: refund รวม ≥ capture รวม > 0, รวม refund จาก return; AC-5 a) → คืน usage และ `units_sold` ตาม reservation แบบ idempotent (`released_at`) ไม่มี subscriber `order.placed` (AC-5, AC-6) | FS-3 |
| FS-4 | Store endpoint `/store/flash-sales/active` พร้อม promotion price preview (AC-4 API); preview ที่เรียก `computeActions` เองต้องส่ง context `exclusivity.code_applied: "false"` ไม่เช่นนั้น F ถูก prefilter ตัดทิ้ง (กฎข้อ 6g) | FS-1 |
| FS-5 | Admin campaign widget + `POST /admin/flash-sales/:campaign_id/config` ใส่ exclusivity rule ให้ทุก automatic promotion ของ campaign (idempotent, ใช้ helper PROMO-1) และ widget เตือน promotion ที่ไม่มี rule (กฎข้อ 7); รับ `total_cap` ต่ำกว่า `units_sold` ได้ (AC-11 a) | FS-1, PROMO-1 |
| FS-6 | Storefront banner/countdown/ราคาบน PDP + "สินค้าหมด"/"เหลือ N ชิ้น" จาก `sold_out`/`remaining_units` (กฎข้อ 4) + ข้อความ AC-8 (g) + e2e (AC-1, AC-3, AC-4, AC-8 g, AC-13 e); ข้อความไทยตรงในโค้ด + path ใหม่ใน ESLint rule (spec 01 CORE-4 กฎข้อ 4, ADR-014) | FS-4, FS-7, PROMO-1, CORE-4b (แตะ PDP เดียวกัน) |
| PROMO-2 | follow-up PROMO-1/FS-3: override `errorHandler` ให้ code ของเราถึง client เป็น 409 `{ type: "conflict", code, message }` ตามกฎข้อ 13 + integration test (AC-12) + ย้าย route ของเราที่ตอบ 409 เอง และ merge แล้ว ณ ตอนทำ PROMO-2 (เช่น `POST /admin/evoucher/codes/:id/void` ของ EV-5) มาใช้กลไกนี้: throw `MedusaError(CONFLICT, message, "<CODE>")` และลบ try/catch/`res.status(409)` ใน route (AC-12 d) — route ที่ merge หลัง PROMO-2 ใช้กลไกนี้เอง (owner Q-C) | PROMO-1, FS-3 |
| FS-8 | follow-up FS-2 (เล็ก): การคืนโควตาต้องไม่หายเมื่อ subscriber ล้ม — ใช้กลไก retry ที่ Medusa มีให้ (เช่น option retry ของ workflow/step หรือ event bus) ก่อน ถ้าไม่มีให้ใช้ scheduled job กวาด order ที่เข้าเกณฑ์กฎข้อ 10 แต่ reservation ยังไม่ `released_at` (idempotent เดิม); AC-14 | FS-2 |
| FS-9 | **ปิด — owner ตัดสินไม่ทำ (2026-10-27)**; เดิม: follow-up FS-5: subscriber `promotion.created`/`promotion.updated` ใส่ exclusivity rule ให้ automatic promotion ใหม่ใน campaign ที่มี `FlashSaleConfig` อัตโนมัติ (ใช้ step เดียวกับ FS-5); AC-15 | FS-5 |
| FS-7 | follow-up FS-4 (backend เล็ก): `GET /store/flash-sales/active` เอา `remaining_usage` ออก เพิ่ม `sold_out` + `remaining_units` จาก `FlashSaleConfig` (pure function + unit test) และระบุข้อจำกัดของ preview (กฎข้อ 14) ใน JSDoc ของ route (AC-13 a–d) | FS-4 |
| FS-10 | follow-up QA FS-5 D-1r (เล็ก, frontend เท่านั้น): in-flight flag `useRef` ในปุ่ม Save ของ widget "Flash sale options" (กฎข้อ 15); AC-16 | FS-5 |
| FS-11 | follow-up review FS-8 #69 (เล็ก, backend): ย้ายการหา order/`cart_id` + เกณฑ์ refund เต็มจำนวนของเส้นทาง `payment.refunded` เข้า workflow ให้ใช้ retry ของ FS-8 (กฎข้อ 16); AC-17 | FS-8 |
| FS-12 | **✕ ปิดรอบ 10 (ไม่ต้องทำ)** — QA #115 พิสูจน์ preview = cart ทั้ง 5 แบบ target rule (กฎข้อ 17); เดิม: context ของ item ใน price preview ตรงกับของ cart; AC-18 | — |
| FS-13 | ☑ #129 — (เล็ก, storefront, รอบ 9 — qa #115) disable ปุ่มเพิ่มลง cart เมื่อ `sold_out` + ราคา flash บนการ์ด PLP และแถบล่าง PDP มือถือ (กฎข้อ 18); AC-19 | FS-6 ☑ (#115) |
| FS-14 | ◐ #148 — (เล็ก, storefront, รอบ 10 — scope ที่ FS-13 #129 ไม่ครอบ) ราคา flash บนการ์ดของ `/store`, `/search`, rail หน้าแรก โดยหา variant id ผ่าน `GET /store/products` หนึ่ง request ต่อหน้า ไม่แตะ search index (กฎข้อ 19); AC-20 — **ถือว่า ☑ เต็มเมื่อ FS-17 merge แล้วเท่านั้น** (test หน้าแรกของ AC-20 เป็น `test.fixme` ใน #148 จน FS-17 แก้ cache) | FS-13 ☑ (#129) |
| FS-17 | (เล็ก, storefront, รอบ 11 — เงื่อนไข review #148) `next.revalidate = 60` ใน fetch ของ collections/products/`listVariantIdsByProduct` (คง tag เมื่อมี cookie), short-circuit ชุด hit ว่าง, e2e สร้าง collection + สินค้า flash เองผ่าน admin API แล้วเปลี่ยน test หน้าแรกของ AC-20 จาก `test.fixme` เป็น `test` (กฎข้อ 22); AC-24, AC-20 (หน้าแรก) — ไฟล์: `lib/data/{collections,products}.ts`, data function ของ FS-14, e2e ของ FS-14 | FS-14 (#148 merged) — ชน `lib/data/products.ts`/การ์ดกับ FS-16 ตัวที่ merge ทีหลัง rebase |
| FS-15 | (storefront, รอบ 10 — qa FS-6 O-1, CORE-24 #134) เตือน/disable เมื่อจำนวนเกิน `remaining_units` บน PDP + เตือนใน cart + ข้อความไทยของ `FLASH_*`/`PROMOTION_NOT_COMBINABLE` ตอน complete (กฎข้อ 20); AC-21, AC-22 | CORE-24 (#134 — ใช้ `product-quantity-select`), FS-13 ☑ |
| FS-16 | (เล็ก, storefront, รอบ 10 — qa FS-13 O-A/O-B/O-C) ปุ่มรอระหว่างโหลดข้อมูล flash, ราคา `product-price` ขีดฆ่าเมื่อมีราคา flash, ป้าย sold out บนการ์ด (กฎข้อ 21); AC-23 | FS-15 ☑ (#178), FS-14 ☑ (#148) — **เริ่มได้**; ชน `product-actions` กับ CORE-25 (spec 01) ตัวที่ merge ทีหลัง rebase |
| FS-18 | (เล็ก, storefront, รอบ 12 — review #164, builder FS-17, qa #177/#148 O-3) `revalidate = 60` ให้ fetch ที่เหลือใน `lib/data/*`, e2e ลบข้อมูลครบ + `intervals`, `/store` ไม่ยิงข้อมูล flash ด้วยชุด variant เก่า (กฎข้อ 23); AC-25 — ไฟล์: `lib/data/{categories,regions,collections}.ts`, data function ของ `/store`, e2e ของ FS-14/FS-17; (รอบ 13, qa #190) + `e2e/flash-sale-fs16.spec.ts` (`afterAll` ลบสินค้า/collection) — ☑ #216 | FS-17 ☑ (#164) — **เริ่มได้** |
| FS-19 | (storefront เล็ก, รอบ 13 — qa/review #190 FS-16, review #199 CORE-25) `MobileActions`/`mobile-cart-button` รอ `flash.loading` แบบปุ่มหลัก, แถบมือถือซ่อนทันทีเมื่อปุ่มหลักเข้าจอ (ไม่จางทับ) (กฎข้อ 24); AC-26 — ไฟล์: `modules/products/components/product-actions/mobile-actions.tsx`, `product-actions/index.tsx` (ส่ง `flash.loading` ลง props), `lib/hooks/use-in-view.tsx` (ถ้าต้องปรับการซ่อน), e2e ใหม่ของ FS-19 — ☑ #211 | **CORE-25 (#199) merge** (#199 แตะ `product-actions/index.tsx` และเพิ่ม `lib/hooks/use-in-view.tsx` ที่ FS-19 ต่อยอด); FS-16 ☑ (#190); ∥ CORE-26 (spec 01 — แตะ `product-actions/index.tsx` ได้ถ้า test ของ CORE-25 ล้ม: ตัวที่ merge ทีหลัง rebase) |
FS-11 หลัง FS-8 (แตะ subscriber/workflow คืนโควตาไฟล์เดียวกัน); FS-10 ยังไม่ทำ (สถานะ 2026-10-26) ไม่เปลี่ยนนิยาม
PROMO-1 ∥ FS-1; หลังทั้งสอง merge: FS-3 ∥ FS-4 ∥ FS-5; FS-2 หลัง FS-3 (ใช้ `FlashSaleReservation`); FS-7 หลัง FS-4; FS-6 หลัง FS-4 และ FS-7; FS-8 หลัง FS-2; FS-9 ปิด (owner ไม่ทำ 2026-10-27);
FS-10 หลัง FS-5; FS-12 ∥ FS-13 (FS-12 backend เริ่มได้ทันที; FS-13 หลัง FS-6 #115 merge) — รอบ 10: FS-12 ปิด, FS-13 ☑ #129
(รอบ 10) FS-14 เริ่มได้ทันที ∥ FS-15 (หลัง CORE-24 #134 merge); FS-16 หลังทั้งสอง (แตะ PDP/การ์ดเดียวกัน); review nit #115 ที่เหลือ (server action ทำงานทีละตัวต่อ client — พฤติกรรมของ Next,
ไม่มี task; `slice(0,24)` แก้แล้วเป็นการแบ่งชุดใน FS-13) ไม่มี task
(รอบ 11) FS-14 ◐ #148 → FS-17 (หลัง #148 merge; FS-14 ☑ เต็มเมื่อ FS-17 ☑) ∥ FS-15 (CORE-24 ☑ #134 — เริ่มได้); FS-16 หลัง FS-14 + FS-15;
seed **ไม่**เพิ่ม collection สำหรับ e2e — test สร้างข้อมูลของตัวเอง (พิสูจน์กฎข้อ 22 ได้ในตัว และไม่ผูก seed ของ production กับ test; collection ตัวอย่างสำหรับ dev → CORE-10b ตาม Q6 ที่ owner ตัดสิน)
PROMO-2 ∥ FS-2/FS-4/FS-5/FS-7 (แตะ hook ไฟล์เดียวกับ FS-3 แต่ FS-3 merge แล้ว); ต้อง merge ก่อน GB-3 (dependency) และควรก่อน FS-6
(รอบ 12 สถานะ) FS-14 ☑ #148 (☑ เต็มแล้วเพราะ FS-17 ☑ #164), FS-17 ☑ #164, FS-15 ☑ #178; FS-16 ∥ FS-18 เริ่มได้ (คนละไฟล์: FS-16 แตะ PDP/การ์ด, FS-18 แตะ `lib/data`/e2e) —
ไม่มีงาน FS อื่นค้าง; backend warn ของ search ingestion ที่ builder FS-17 พบ → CORE-9b (spec 01)
(รอบ 13 สถานะ, 2026-11-03) FS-16 ☑ #190; CORE-25 ◐ #199 (spec 01); ใหม่: FS-19 (← #199); FS-18 เริ่มได้ (รวม cleanup ของ `flash-sale-fs16.spec.ts`)

## Follow-up รอบ 40 (2026-11-21 — การทดสอบ manual O2/O2b/FS-M-04/EV-M-22; owner "เตือนก่อนจ่าย + ข้อความชัด, ไม่ทำ reservation")
ที่มา: ซื้อ flash เกินสิทธิ์ต่อคนด้วยบัตร → ตัด ฿1,610 แล้ว auto-refund ใน ~7 วิ (ลูกค้าเห็นทั้งสองรายการ); PDP limit 1 ยังเลือก 2 ได้ไม่เตือน; ผู้แพ้ race voucher ใบสุดท้ายเห็นแค่ "ยืนยันไม่สำเร็จ ลองใหม่"
นอกขอบเขต: จองโควตา/สต็อกก่อนจ่าย (owner ไม่ทำ reservation), เปลี่ยนลำดับ capture ของ Medusa

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 40)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| route ของลูกค้าที่ login | `/store/customers/me/*` (Medusa ใส่ `authenticate("customer")` ให้) | route อ่านอย่างเดียวใหม่ใต้ path นี้ (กฎข้อ 25) |
| ยอดที่ลูกค้าใช้สิทธิ์ไปแล้ว | **ไม่มี** — `FlashSaleUsage` อยู่ใน module ของเรา | อ่านผ่าน service/`query.graph` ของ module เรา |
| คืนเงินเมื่อ complete ล้มหลัง capture | `compensatePaymentIfNeededStep` ของ `completeCartWorkflow` (refund เต็มจำนวนอัตโนมัติ) | ใช้ตามเดิม — แค่บอกลูกค้าให้ชัด (กฎข้อ 27) |
| จำนวนสินค้าใน PDP/cart | `product-quantity-select` (CORE-24), `updateLineItem` ของ starter | ใช้ตามเดิม |

### Business rules (รอบ 40)
25. (FS-20) `GET /store/customers/me/flash-sales/allowance?region_id=&variant_ids[]=` (ต้อง login, อ่านอย่างเดียว, `Cache-Control: private, no-store`; `region_id` บังคับ, `variant_ids` 1–24 ตัวเท่า FS-4 เกิน/ขาด → 400 — FS-21 ส่งเป็นชุดถ้าเกิน) → 200
    `{ allowances: [{ variant_id, campaign_id, per_customer_limit: number | null, used_units: number, remaining_for_customer: number | null }] }` เฉพาะ variant ที่อยู่ในแคมเปญ flash active ณ `now`;
    `remaining_for_customer = max(0, per_customer_limit − used_units)` (null เมื่อไม่จำกัด) โดย `used_units` = `FlashSaleUsage.units` ของ (campaign, customer) หรือ 0 คำนวณใน pure helper `src/modules/flash_sale/utils/allowance.ts` (route ใช้ที่เดียว);
    variant ↔ campaign ให้ Promotion module ตัดสินผ่าน `listActiveFlashSalesStep` + `previewFlashPricesStep` ของ FS-4 (ไม่ประเมิน target rule เอง, ADR-003) จึงต้องมี `region_id`;
    ไม่เพิ่ม query ใน hook ตอน complete — SQL atomic ใน `reserveForCart` ยังเป็นด่านจริง; ไม่ login → 401 (session หลักตัดสิน 2026-11-21)
26. **(รอบ 52 — ADR-038, owner 2026-11-30: (a) "จำนวนสูงสุด" และ "= 0 → disabled" แทนด้วยกฎข้อ 38; (b) แทนด้วยกฎข้อ 39 — ไม่ disable ปุ่มสั่งซื้อ ไม่เตือนเกินสิทธิ์ ส่วนเกินคิดราคาปกติ; มีผลจน FS-34/FS-33 merge)** (FS-21 — storefront) (a) PDP: ลูกค้าที่ login และ variant มี `remaining_for_customer` ไม่ null → ตัวเลือกจำนวนสูงสุด = `min(remaining_for_customer, remaining_units ถ้ามี)`; ถ้า = 0 ปุ่มเพิ่มตะกร้า disabled
    พร้อม `flash-customer-limit-reached` "คุณใช้สิทธิ์ราคา flash ครบแล้ว"; ข้อความ `flash-customer-limit` "จำกัด N ชิ้นต่อคน (เหลือสิทธิ์ M ชิ้น)" แสดงเสมอเมื่อจำกัด;
    (b) cart + ขั้น review ของ checkout: line flash ที่ `quantity > remaining_for_customer` (รวมจำนวนของ line อื่นในแคมเปญเดียวกัน) แสดง `cart-flash-exceeds-customer-limit` ข้อความไทยบอกจำนวนที่ซื้อได้
    และปุ่ม "สั่งซื้อ" ในขั้น review **disabled** จนกว่าจะแก้จำนวน (กันก่อนตัดเงิน — ยังไม่ใช่ด่านจริง ด่านจริงคือ hook ตอน complete ตามกฎข้อ 2); ยังไม่ login → ไม่เรียก route และไม่เตือน
    (FS-21 builder) ข้อความใช้คำว่า "แฟลชเซล" แทน "flash" (lint ห้ามอักษรละตินใน UI — CORE-4b1); ขั้น review แสดง `review-flash-exceeds-customer-limit` พร้อมลิงก์ไปตะกร้า;
    PDP ดึงแคมเปญ + สิทธิ์ใน server action เดียว (`getProductFlash`) สถานะรอของปุ่ม (FS-16) จึงผูกกับ request เดียวเหมือนเดิม; ข้อจำกัดที่ยอมรับ: แคมเปญที่มีแต่ promotion order-level
    ไม่อยู่ในผลของ FS-4 จึงไม่เตือน (hook ตอน complete ยังนับ); ไม่ login ไม่แสดง limit ต่อคน เพราะ FS-4 ไม่คืน `per_customer_limit`
27. (รอบ 52: `FLASH_*` เกิดเฉพาะเมื่อสิทธิ์ลดลงหลังคำนวณราคา cart — กฎข้อ 36; notice คงเดิม แต่ประโยคท้ายกรณี `FLASH_*` → กฎข้อ 40c และ `/cart` ให้ Medusa คำนวณใหม่ตามกฎข้อ 40b) (FS-22 — storefront, ครอบ e-voucher ของ spec 02 ด้วย) complete cart ล้มหลังชำระด้วยบัตร/พร้อมเพย์ ด้วยเหตุโควตา/สต็อกหมด (`FLASH_LIMIT_EXCEEDED`, `FLASH_SOLD_OUT`, สต็อก inventory ไม่พอของ Medusa —
    builder ระบุ `type`/`code` จริงของ 2.22.1; ถ้าต้องเทียบข้อความให้เพิ่มในเช็กลิสต์ bump ของ spec 07) → error ใน helper เดียวของ CORE-4i แสดง `checkout-refunded-notice` ข้อความไทย
    "สินค้า/สิทธิ์ราคาพิเศษหมดระหว่างชำระเงิน ระบบคืนเงินเต็มจำนวนให้อัตโนมัติแล้ว (เข้าบัญชีตามรอบของธนาคาร) กรุณาปรับตะกร้าแล้วสั่งใหม่" แทน "ลองใหม่"
    (ไม่ตรวจสถานะ refund จริง — Medusa refund เสมอเมื่อ capture แล้ว; เคสที่ยังไม่ capture ข้อความยังถูกเพราะไม่มีการตัดเงิน — ใช้ถ้อยคำ "หากมีการตัดเงิน" ถ้า builder ยืนยันว่าแยกไม่ได้)
    (FS-22 builder) error จริงของ 2.22.1: `FLASH_*` = 409 `conflict` ของ hook เรา (ข้อความคงที่ใน `CHECKOUT_CONFLICTS`); สต็อกไม่พอตอน complete = 400 `not_allowed` **ไม่มี code**
    ข้อความ "Not enough stock available for item <id> at location <id>" จาก `reserveInventoryStep` → `ensureInventoryAvailability` ของ `@medusajs/inventory` (EV-M-22 ได้ข้อความนี้)
    เทียบ prefix ใน `isOutOfStockAtCompletion` (`lib/util/insufficient-inventory.ts`, รวม `insufficient_inventory` ของ CORE-48) แล้ว `placeOrder` คืน `OUT_OF_STOCK`;
    แยกได้ว่าตัดเงินแล้วหรือไม่จากทางชำระ: ปุ่มบัตรเรียก `placeOrder` หลัง PaymentIntent `succeeded`/`requires_capture` เท่านั้น (`capture: true`) → notice;
    manual payment (และกรณี backend กันก่อนจ่าย ซึ่งไม่ถึง `placeOrder`) → ข้อความเดิมของ code จึงไม่ใช้ถ้อยคำ "หากมีการตัดเงิน";
    พร้อมเพย์ยังใช้ `promptpay-refunded` ของ PAY-6c (บอกว่าคืนเงินแล้วเมื่อ Medusa refund) ไม่เปลี่ยนใน FS-22 — ทางสำรอง `finish` ที่ได้ `FLASH_*`/`OUT_OF_STOCK` ยังแสดง
    "กำลังสร้างคำสั่งซื้อ" จนสถานะเป็น refunded (เสนอเป็น task ต่อ); `/api/payment-return` (redirect off-site) ยังพาไป `/cart?error=order_failed` ซึ่งหน้า cart ยังไม่อ่าน (เสนอเป็น task ต่อ)

### Acceptance criteria (รอบ 40)
- ☑ AC-27 (FS-20, กฎข้อ 25) integration http — **ล้มบน develop** ก่อน (404): แคมเปญ `per_customer_limit=2` ลูกค้าซื้อไปแล้ว 1 ชิ้น → `remaining_for_customer=1`, `used_units=1`; ลูกค้าอื่น → 2;
  ไม่มี limit → `null`; variant นอกแคมเปญไม่อยู่ใน response; ไม่มี token → 401; ไม่มี `region_id` / ไม่มี `variant_ids` / เกิน 24 → 400; หลัง cancel order ที่คืนโควตา (FS-2) → กลับเป็น 2
- ☑ AC-28 (FS-21, กฎข้อ 26) **(รอบ 52: (b) แทนด้วย AC-40 a, (c) แทนด้วย AC-41 c)** e2e (ลูกค้า login เจ้าของ cart) — **ล้มบน develop** ก่อน: (a) limit 1 ยังไม่เคยซื้อ → PDP เลือกจำนวนได้สูงสุด 1 และเห็น `flash-customer-limit`;
  (b) ซื้อครบแล้ว → `add-product-button` disabled + `flash-customer-limit-reached`; (c) cart มี line flash qty 2 (เพิ่มก่อนแคมเปญเริ่ม/ผ่าน API) → `/th/cart` มี `cart-flash-exceeds-customer-limit`
  และขั้น review ปุ่ม `submit-order-button` disabled ไม่มี request `POST /store/carts/*/complete`; แก้จำนวนเป็น 1 → ปุ่มกดได้; หาด้วย `data-testid` + ตรวจอักษรไทย
- ☑ AC-29 (FS-22, กฎข้อ 27) e2e route mock + unit Vitest: complete ตอบ 409 `FLASH_LIMIT_EXCEEDED` / `FLASH_SOLD_OUT` / error สต็อกไม่พอ → เห็น `checkout-refunded-notice` (อักษรไทย มีคำว่า "คืนเงิน") ไม่เห็นข้อความ "ลองใหม่";
  error อื่น → ข้อความเดิม; unit ของ helper map ครบทุกกรณี
  — (รอบ 59 PAY-38) e2e บัตร/พร้อมเพย์ที่ทำให้สต็อก/สิทธิ์ flash หมดหรือ flash สิ้นสุดก่อนกดจ่าย (AC-29 (a)(b), AC-31, AC-35, AC-45 ทางบัตร) ต้องจำลอง race
    หลังการตรวจก่อนตัดเงินด้วย `holdStockCheck` (spec 06 กฎข้อ 38h) — ถ้าหมดก่อนกดจ่าย ตอนนี้ถูกกันไว้ก่อนเรียก Stripe และใช้ทางคำนวณราคาใหม่ของกฎข้อ 40a แทน

### Test plan (รอบ 40)
| ระดับ | AC |
|---|---|
| integration http + unit | AC-27 |
| e2e | AC-28 |
| e2e route mock + unit Vitest | AC-29 |

### Tasks (รอบ 40)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| FS-20 | ☑ #434 — (backend) route สิทธิ์ flash ที่เหลือของลูกค้า (กฎข้อ 25) | `apps/backend/src/api/store/customers/me/flash-sales/allowance/route.ts` (ใหม่), helper ใน `src/modules/flash_sale/utils/`, validator/middleware ใน `src/api/store/flash-sales/` (hook `flash-sale-reservation.ts` ไม่เปลี่ยน — session หลักตัดสิน 2026-11-21), test | ~90 LOC + ~150 LOC test | AC-27 | PR เอกสารรอบ 40 | — |
| FS-21 | ☑ #441 — (storefront) PDP/cart/review จำกัดจำนวนตามสิทธิ์ที่เหลือ + เตือนก่อนจ่าย (กฎข้อ 26); qa | `apps/storefront/src/lib/data/flash-sales.ts`, PDP `product-actions`, `modules/cart/components/item`, ขั้น review ของ checkout, e2e `fs-21-customer-limit.spec.ts` | ~150 LOC + ~200 LOC test | AC-28 | **FS-20** | `product-actions` (CORE ไม่มีงานร่วม) |
| FS-22 | ☑ #464 — (storefront) ข้อความ "คืนเงินอัตโนมัติแล้ว" เมื่อแพ้ race flash/e-voucher หลังชำระ (กฎข้อ 27); qa | `apps/storefront/src/lib/util/friendly-error*.ts` / helper ของ CORE-4i, component ขั้น review, test | ~50 LOC + ~120 LOC test | AC-29 | PR เอกสารรอบ 40 | `lib/data/cart.ts` ร่วมกับ PAY-9 (คนละฟังก์ชัน — ตัวหลัง sync) |

## Follow-up รอบ 41 (2026-11-21 — owner: PDP นับของในตะกร้า + คนไม่ login เห็นจำกัดต่อคน)
ที่มา: qa FS-21 — PDP แสดงสิทธิ์ที่เหลือโดยไม่หักจำนวนที่อยู่ในตะกร้าแล้ว (ตะกร้า/review ยังกัน) และ FS-4 ไม่คืน `per_customer_limit` จึงไม่แสดงให้คนไม่ login;
ทางชำระ PromptPay/3DS ที่แพ้ race (ต่อจาก FS-22) อยู่ใน spec 06 PAY-11/PAY-12

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 41)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| จำนวนใน cart | cart ของ starter (`retrieveCart`) | ใช้ตามเดิม (กฎข้อ 28b) |
| limit ต่อคนของแคมเปญ | **ไม่มี** — `FlashSaleConfig.per_customer_limit` ของ module เรา | ขยาย response ของ FS-4 (กฎข้อ 28a) |

### Business rules (รอบ 41)
28. (FS-23) (a) `GET /store/flash-sales/active` คืน `per_customer_limit: number | null` ต่อแคมเปญ (ค่าของแคมเปญ ไม่ใช่ข้อมูลลูกค้า — route ยังสาธารณะตามเดิม, cache เดิม);
    (b) PDP ลูกค้าที่ไม่ login และแคมเปญจำกัด → `flash-customer-limit` "จำกัด N ชิ้นต่อคน" (ไม่มีส่วน "เหลือสิทธิ์"); ไม่เรียก route ของ FS-20;
    (c) (รอบ 52: "จำนวนสูงสุด" และ "= 0 → disabled" แทนด้วยกฎข้อ 38 — สูตรสิทธิ์ที่เหลือคงใช้เป็นค่า S) PDP ลูกค้าที่ login: สิทธิ์ที่แสดง/จำนวนสูงสุด = `max(0, remaining_for_customer − จำนวนรวมของ line ในตะกร้าที่ variant อยู่ในแคมเปญเดียวกัน)` (แคมเปญของ line จาก `campaign_id` ใน response ของ FS-20 — ส่ง variant ของ line ในตะกร้าไปใน `variant_ids` ด้วย แบ่งชุดตาม FS-21);
        = 0 → ปุ่มเพิ่มตะกร้า disabled + `flash-customer-limit-reached` ข้อความไทยบอกว่าสิทธิ์ที่เหลืออยู่ในตะกร้าแล้ว; ข้อความ `flash-customer-limit` แสดงจำนวนที่หักแล้ว; การคำนวณเป็น pure helper (unit)
    (FS-23 builder) นับทุก line ในตะกร้าที่ allowance บอกว่า variant อยู่ในแคมเปญเดียวกัน (ไม่ดูว่า line ได้ adjustment flash หรือไม่ — ตามถ้อยคำกฎ);
    PDP ดึงข้อมูลใหม่เมื่อตะกร้าเปลี่ยน (`CART_UPDATED_EVENT` หลังเพิ่มลงตะกร้า) โดยไม่กลับไปสถานะรอของ FS-16; `flash-customer-limit-reached` ใช้ข้อความ "อยู่ในตะกร้าแล้ว"
    เฉพาะเมื่อมีของในตะกร้าถูกหัก (ซื้อครบจาก order แล้วคงข้อความ "ใช้สิทธิ์…ครบแล้ว" ของ FS-21); login แต่ request สิทธิ์ล้ม → แสดงแบบไม่ login (เฉพาะ limit)
29. (FS-24 — review #464 ข้อ 1; แก้ความเข้าใจของกฎข้อ 27) `FLASH_*`/สต็อกไม่พอล้ม**ก่อน** authorize ใน `completeCartWorkflow` ที่ storefront เรียก — เงินที่ถูกตัดจึงถูกคืนในเส้นทางของ webhook
    (`processPaymentWorkflow` → complete ล้ม → compensation คืนเงิน) ไม่ใช่ใน request ของ storefront → `checkout-refunded-notice` อาจขึ้น**ก่อน** refund จริงไม่กี่วินาที (ข้อความ "คืนเงิน…อัตโนมัติ" ยังถูก — ไม่เปลี่ยนถ้อยคำ);
    runbook หัวข้อ "log ที่ดูเหมือนคืนเงินล้มแต่สำเร็จ" ระบุว่าลูกค้าอาจเห็นข้อความก่อน refund ปรากฏใน Stripe (แก้แล้วใน PR เอกสารรอบ 41);
    test ของกฎข้อ 27 ส่วนทางบัตรต้องเป็น race จริงกับ Stripe test mode (แทน route mock — route mock คงไว้เฉพาะ unit/กรณีที่จำลองไม่ได้)

### Acceptance criteria (รอบ 41)
- ☑ AC-30 (FS-23, กฎข้อ 28) **(รอบ 52: (c) "ตะกร้ามี 2 → disabled" แทนด้วย AC-40 a)** integration + unit + e2e — **ล้มบน develop** ก่อน: (a) integration: `GET /store/flash-sales/active` มี `per_customer_limit` = ค่าที่ตั้ง (null เมื่อไม่จำกัด) ไม่ต้องมี token;
  (b) e2e ไม่ login: PDP ของแคมเปญ limit 2 เห็น `flash-customer-limit` มีเลข 2 และอักษรไทย; (c) e2e login limit 2 ไม่เคยซื้อ มีของในตะกร้า 1 ชิ้น → PDP เลือกได้สูงสุด 1; ตะกร้ามี 2 → ปุ่มเพิ่มตะกร้า disabled + `flash-customer-limit-reached`;
  (d) unit helper ครอบ: ไม่มีของในตะกร้า, ของในตะกร้าคนละแคมเปญ (ไม่หัก), หลาย variant ในแคมเปญเดียว, ผลไม่ติดลบ
- ☑ AC-31 (FS-24, กฎข้อ 29 — แทนส่วน e2e route mock ทางบัตรของ AC-29) e2e Stripe test mode (แบบ AC-22c ของ spec 06): สองลูกค้าแย่ง flash ชิ้นสุดท้าย (cap 1) ด้วยบัตร `4242…` —
  ผู้แพ้เห็น `checkout-refunded-notice` (อักษรไทย) และภายใน 30 วินาที `GET /admin/payments/:id` ของผู้แพ้มี refund เต็มจำนวน; ไม่มี order ของผู้แพ้; ผู้ชนะได้ order; ห้าม `waitForTimeout`/เพิ่ม retries (poll ด้วย `expect.poll`)

### Tasks (รอบ 41)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| FS-23 | ☑ #490 — FS-4 คืน `per_customer_limit` + PDP หักจำนวนในตะกร้า + คนไม่ login เห็นจำกัดต่อคน (กฎข้อ 28); qa | `apps/backend/src/api/store/flash-sales/active/route.ts`, `apps/storefront/src/lib/data/flash-sales.ts`, `lib/util/` helper สิทธิ์, PDP `product-actions`, test | ~80 LOC + ~200 LOC test | AC-30 | PR เอกสารรอบ 41 (FS-21 ☑) | `product-actions` |
| FS-24 | ☑ #509 — (test) e2e race จริงทางบัตรของกฎข้อ 27 กับ Stripe test mode (กฎข้อ 29) | `apps/storefront/e2e/fs-24-card-race-refund.spec.ts` (ใหม่), `e2e/support/*` | ~150 LOC test | AC-31 | **FS-22 (#464)**, CORE-76 (notice เป็น state) | — |

## Follow-up รอบ 42 (ปิดรอบ 41 2026-11-23 — qa/review #490, #509; ไม่บล็อก release v0.3.0)
Status: done (☑ FS-25 #531 — ปิดรอบ 42 2026-11-24) · ไม่มีของ Medusa ที่เกี่ยว (test hygiene ล้วน)
### Business rules (รอบ 42)
30. (FS-25 — e2e hygiene) (a) (FS-24 #509) helper สร้างสินค้า/แคมเปญ flash ที่ซ้ำใน `e2e/fs-22-refunded-notice.spec.ts`, `e2e/pay-9-refunded-cart-repay.spec.ts`, `e2e/fs-24-card-race-refund.spec.ts` ย้ายไป `e2e/support/` ไฟล์เดียว (ผู้ใช้ 3 ที่);
    (b) (qa #490) e2e ของ FS-23 เปิด PDP ด้วย `?v_id=<variant>` แทนการสมมติว่า variant แรกถูกเลือก (ลำดับ variants ไม่คงที่); (c) ไม่เปลี่ยนสิ่งที่ test ตรวจ, ห้าม `waitForTimeout`/retries
### Acceptance criteria (รอบ 42)
- ☑ AC-32 (FS-25, กฎข้อ 30) static: ไม่มีนิยามฟังก์ชันสร้างแคมเปญ flash ซ้ำในสามไฟล์ (import จาก `e2e/support/`); e2e ของ FS-23 ใช้ `?v_id=`; สาม spec + FS-23 ผ่าน `--repeat-each=3`; จำนวน `expect(` ของแต่ละ test ไม่ลด (ผ่าน: static `fs-25-flash-e2e-hygiene.unit.spec.ts` 3 ล้มบน develop → green; สาม spec ที่ใช้ Stripe + FS-23 ผ่าน 3 รอบใน CI ของ #531 — rerun job storefront-e2e ของ run 45238724229 ครบ 3 ครั้ง 469 passed 0 skipped ทุกรอบ; ในเครื่อง FS-23 `--repeat-each=3` 6/6)
### Tasks (รอบ 42)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| FS-25 | ☑ #531 — e2e hygiene flash: helper ร่วม + PDP `?v_id=` (กฎข้อ 30) | `apps/storefront/e2e/{fs-22-refunded-notice,pay-9-refunded-cart-repay,fs-24-card-race-refund,fs-23-pdp-cart-aware-limit}.spec.ts`, `e2e/support/*` | ~80 LOC (ส่วนใหญ่ย้าย) | AC-32 | PR เอกสารปิดรอบ 41 | — |

## Follow-up รอบ 43 (เสนอ — ปิดรอบ 42 2026-11-24; ☐ รอ owner สั่งทำ)
Status: draft (☐ หลัง go-live — รอ owner สั่ง; Q-R43-ฉ = ก owner 2026-11-25) · ที่มา: FS-25 #531 (builder) และ review #531 — ตรวจบน develop `599009b6` · ไม่มีของ Medusa ที่เกี่ยว (test hygiene ล้วน)
### Business rules (รอบ 43)
31. (FS-26 — e2e hygiene ต่อจากกฎข้อ 30) (a) `stripeRefunds` ที่ซ้ำใน `e2e/fs-22-refunded-notice.spec.ts`, `e2e/pay-9-refunded-cart-repay.spec.ts`, `e2e/payments-refund.spec.ts` (คืนค่าคนละรูป) ย้ายไป `e2e/support/` ตัวเดียวที่คืน refund ทั้งก้อน (ผู้เรียก map เอง);
    (b) `e2e/fs-23-pdp-cart-aware-limit.spec.ts` ใช้ `ok` และ `createFlashCampaign` ของ `e2e/support/` (นอกกฎข้อ 30a เดิม);
    (c) `createFlashCampaign` (`e2e/support/flash-sale.ts` ~`:100`) ห่อ `endFlashCampaign` ใน catch ด้วย `.catch(() => {})` ไม่ให้ error ของการปิดกลบ error เดิม; (d) ไม่เปลี่ยนสิ่งที่ test ตรวจ, ห้าม `waitForTimeout`/retries
### Acceptance criteria (รอบ 43)
- AC-33 (FS-26, กฎข้อ 31) static (แบบ `fs-25-flash-e2e-hygiene.unit.spec.ts`): ไม่มีนิยาม `stripeRefunds`/`ok` ใน spec ทั้งสี่ไฟล์ (ล้มบน develop); unit ของ helper: สร้างโปรโมชันล้ม + `endFlashCampaign` ล้ม → error ที่โยนคือ error ของการสร้าง (ล้มบน develop);
  จำนวน `expect(` ของแต่ละ test ไม่ลด; สี่ spec ผ่านใน CI (ใช้ Stripe)
### Tasks (รอบ 43)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| FS-26 | e2e hygiene flash: `stripeRefunds`/`ok` ร่วม + catch ของ `createFlashCampaign` (กฎข้อ 31) | ไฟล์ในกฎข้อ 31, `e2e/support/*` | ~60 LOC (ส่วนใหญ่ย้าย) | AC-33 | PR เอกสารปิดรอบ 42 | — |

## Follow-up รอบ 51 (2026-11-29 — qa exploratory ก่อน v0.4.0; owner สั่งแก้ก่อน release)
Status: done (ปิดรอบ 51 2026-11-30 — FS-27 #647, FS-28 #658) · accepted (owner 2026-11-29 — Q-R51-4 = (ก), Q-R51-5 = (ก)) · ต่อจากกฎข้อ 31, AC-33
Goal (owner's words): **bug เสียรายได้** — flash sale หมดเวลา (`ends_at` อดีต) ระหว่างที่ cart ถึงขั้นจ่ายแล้ว → complete ยังได้ส่วนลด; หน้า cart หลังหมดเวลายังแสดงส่วนลด/ป้าย `*-FLASH` ขณะ PDP แสดงราคาเต็ม
Out of scope: ระยะผ่อนผันหลัง `ends_at` (Q-R51-4 ทาง (ข)); job เบื้องหลังที่ refresh cart (Q-R51-5 ทาง (ข)); หน้าที่เปิดค้างข้าม `ends_at` โดยไม่ reload (กฎข้อ 19 เดิม — ด่านจริงคือกฎข้อ 32);
draft order/order edit ของ admin (กฎข้อ 6g เดิม)

### What Medusa already gives us (รอบ 51)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| promotion ที่ "ใช้ได้ ณ ตอนนี้" | `listActivePromotions` ของ Promotion module (2.22.1 `promotion-module.js:43–74`): `status = active` และ campaign `starts_at ≤ now < ends_at` (หรือไม่มี campaign) | ใช้ตามเดิม — ด่านตอน complete เรียก method นี้ ไม่เทียบเวลาเอง (กฎข้อ 32) |
| ถอด promotion ที่หมดอายุออกจาก cart | `computeActions` (`promotion-module.js:409–508`) ลบ adjustment เดิมทุกตัวแล้วใส่ใหม่เฉพาะ promotion ที่ active — ทำทุกครั้งที่ cart ถูกคำนวณใหม่ (`updateCartPromotionsWorkflow` ของ `POST /store/carts/:id/promotions`, `refreshCartItemsWorkflow` ของ add/update item และ `POST /store/carts/:id`) พร้อม refresh payment collection | ใช้ตามเดิม — storefront เรียก action เดิม `applyPromotions` (กฎข้อ 33) |
| ด่านตอน complete | **ไม่มี** — `completeCartWorkflow` ใช้ adjustment ที่บันทึกไว้โดยไม่คำนวณใหม่ และ `registerUsage` ข้าม promotion ที่ไม่ active เงียบๆ (`promotion-module.js:140, 194–197`); docs ของ workflow ห้าม mutate cart ใน hook `validate` | **ขยาย** — check อ่านอย่างเดียวใน handler รวมเดิม `complete-cart-validate.ts` (กฎข้อ 8) |
| คืนเงินเมื่อ complete ล้มหลังตัดเงิน | `compensatePaymentIfNeededStep` / เส้นทาง webhook (กฎข้อ 27, 29) — webhook ถูกหน่วง `webhook_delay \|\| 5000` ms (`api/hooks/payment/[provider]/route.js:16–21`) และ `processPaymentWorkflow` หา session จาก `session_id` → ถ้าการแก้ cart ระหว่างนั้นทำให้ Medusa ลบ session (`deletePayment` ข้าม PI `succeeded`) webhook จะเป็น orphan ไม่คืนเงินอัตโนมัติ | ใช้ตามเดิม + **guard PAY-28** (spec 06 กฎข้อ 30) กันการแก้ cart ที่มี PI ชำระแล้ว |
| `ends_at` ของ campaign ใน store cart | **ไม่มี** — `promotions.campaign.*` ไม่อยู่ใน allowed fields ของ store cart (`api/store/carts/query-config.js`) | ใช้ข้อมูล FS-4 ที่ storefront ดึงอยู่แล้ว (กฎข้อ 33b) |

### Data model / Workflows / API routes
none (check ใหม่ใน hook เดิม + code ใหม่ใน allow-list ของ PROMO-2)

### Business rules (รอบ 51)
32. (FS-27 — backend, เงิน; Q-R51-4 = (ก) owner 2026-11-29) handler รวม `completeCartWorkflow.hooks.validate` (กฎข้อ 8) เพิ่ม check **อ่านอย่างเดียว** `assertPromotionsActive` (ไฟล์ใหม่ `src/workflows/hooks/promotion-active.ts`)
    ลำดับหลัง `assertNoGroupBuyCode` และก่อน `reserveFlashSaleForCart`:
    (a) รวม `promotion_id` ของ adjustment ทุกตัวใน `items.adjustments` และ `shipping_methods.adjustments` ของ cart ใน hook (ทั้งอัตโนมัติและโค้ด — `completeCartFields` ของ core-flows มี `*.adjustments.*`) โดยข้าม adjustment ที่ `promotion_id` เป็น null/ว่าง; ไม่มี id เหลือ → ผ่านโดยไม่เรียก module;
    (b) เรียก `listActivePromotions({ id: ids })` ของ Promotion module หนึ่งครั้ง — id ใดไม่อยู่ในผล (campaign หมดเวลา/ยังไม่เริ่ม, promotion ไม่ active, ถูกลบ) → throw `MedusaError(CONFLICT, "<ข้อความคงที่>", "PROMOTION_ENDED")`
        และเพิ่ม `PROMOTION_ENDED` ใน `BUSINESS_CONFLICT_CODES` (`src/api/error-handler.ts` — กฎข้อ 13 → 409 `{ type: "conflict", code: "PROMOTION_ENDED", message }`);
    (c) ไม่แก้ cart/adjustment ใน hook; throw ก่อนจอง FS-3 → ไม่มี reservation/usage ค้าง; ตัดเงินแล้ว → Medusa คืนเงินเต็มจำนวนตามเส้นทางเดิมของกฎข้อ 27/29;
    (d) ข้ามเมื่อ `cart.completed_at` มีค่า (อยู่ใต้ early return เดิมของกฎข้อ 11)
33. (FS-28 — storefront) (a) complete ได้ 409 `PROMOTION_ENDED` → ข้อความไทยเฉพาะ (map ใน `lib/util/checkout-error.ts` แบบ `FLASH_*` ของกฎข้อ 20c)
        "โปรโมชันหรือแฟลชเซลสิ้นสุดแล้ว ระบบปรับราคาเป็นราคาปัจจุบัน กรุณาตรวจสอบยอดแล้วชำระเงินอีกครั้ง";
        **ทางที่ตัดเงินแล้ว** (บัตรหลัง PI `succeeded`, พร้อมเพย์ทางสำรอง) → นับเป็น "รู้เหตุ" ของกฎข้อ 27 (`checkout-refunded-notice`) และของ spec 06 กฎข้อ 17 (`promptPayFinishAction` → `promptpay-go-to-cart` ไม่มีปุ่มเริ่มชำระใหม่)
        และ**ไม่เรียก** `applyPromotions` — Medusa ยังไม่คืนเงิน (คืนในเส้นทาง webhook ที่หน่วง ~5 วินาที ต้องใช้ session เดิม) การคำนวณ cart ใหม่เกิดเมื่อลูกค้าเปิด `/cart` ตามข้อ (b)
        ซึ่ง guard PAY-28 (spec 06 กฎข้อ 30) ตอบ 409 `PAYMENT_ALREADY_COMPLETED` จนกว่า Medusa คืนเงินครบ;
        **ทางที่ยังไม่ตัดเงิน** (manual payment) → เรียก action เดิม `applyPromotions(<โค้ดของลูกค้าที่อยู่ใน cart>)` (จุดเรียก: แขนง `ManualTestPaymentButton` ของ `checkout/components/payment-button/index.tsx`; ปุ่มยืนยัน disabled จนคำนวณเสร็จ) สำเร็จ → แสดงข้อความแล้ว `router.refresh()` → ยอดในหน้าเป็นราคาปกติ (สำเร็จแล้วไม่เรียกซ้ำต่อ mount);
        ล้ม → ข้อความ "โปรโมชันหรือแฟลชเซลสิ้นสุดแล้ว แต่ระบบปรับราคาไม่สำเร็จ กรุณากดยืนยันคำสั่งซื้ออีกครั้ง" (`unauthorized` → ข้อความเข้าสู่ระบบใหม่) และกดยืนยันครั้งถัดไปคำนวณใหม่อีกครั้ง (review #658)
        (หลัง PAY-27: Medusa ลบ session manual เพราะยอดเปลี่ยน → แขนง manual ถูกแทนด้วย `review-payment-reset-notice` ของ spec 06 กฎข้อ 29e ไม่ redirect —
        ข้อความของข้อนี้ต้องเก็บใน state ที่อยู่รอดการเปลี่ยนแขนง (เช่น ของ `PaymentButton` ไม่ใช่ของ `ManualTestPaymentButton`) แล้วแสดงคู่กับ notice);
    (b) (Q-R51-5 = (ก) owner 2026-11-29) `/cart` และ checkout: line ที่มี adjustment ของ promotion อัตโนมัติ (`is_automatic`, code ไม่ขึ้นต้น `GB-`) แต่ variant ไม่มี flash offer ที่ยังไม่เลย `ends_at` (`flashOfferForVariant` = null)
        ในข้อมูล FS-4 ที่ `getCartFlashChecks` ดึงอยู่แล้ว = "อาจค้าง" (**ข้อมูล FS-4 เป็น null — request ล้ม → ข้ามการตัดสิน ไม่เรียก ไม่แสดง**) → เรียก `applyPromotions` แบบข้อ (a)
        **ครั้งเดียวต่อ (cart id + ชุด promotion id ที่อาจค้าง)** จำใน `sessionStorage` **เมื่อ action สำเร็จ** แล้ว `router.refresh()`;
        แสดง `cart-flash-ended-notice` (`role="status"`) "แฟลชเซลสิ้นสุดแล้ว ราคาในตะกร้าปรับเป็นราคาปกติ" **เฉพาะเมื่อ promotion id ที่อาจค้างหายไปจาก cart หลังคำนวณใหม่** (เทียบ adjustment ก่อน/หลังจาก cart ที่ action คืน) —
        ยังอยู่ = promotion อัตโนมัติที่ไม่ใช่ flash (FS-4 คืนเฉพาะแคมเปญ flash ที่ active จึงแยกจาก "flash หมด" ไม่ได้ก่อนคำนวณ) → ไม่แสดง ไม่ลองซ้ำ;
        action ล้มทุกแบบ — 409 `PAYMENT_ALREADY_COMPLETED` (PAY-28 — ยังมีการชำระค้าง), 409 lock ของ Medusa ที่ไม่มี code (webhook คืนเงินถือ lock ของ cart — CI #659), 5xx/network — → ไม่จำว่าลองแล้ว ไม่แสดง notice (โหลดหน้าครั้งถัดไปลองใหม่ ครั้งเดียวต่อการโหลดหน้า); ตรวจเฉพาะตอนโหลดหน้า (ไม่ตั้ง timer ที่ `ends_at`);
    (c) การตัดสิน "อาจค้าง" และ "หายไปหลังคำนวณ" เป็น pure function ใน `lib/util/flash-sale.ts` (unit) ใช้ข้อมูลชุดเดียวกับ `cartFlashExceeded` — ไม่เพิ่ม request

### Acceptance criteria (รอบ 51)
- ☑ AC-34 (FS-27 #647, กฎข้อ 32) integration http ใหม่ `integration-tests/http/fs-27-promotion-ended.spec.ts` (ลูกค้า login เจ้าของ cart, manual payment):
  (a) Given cart มีสินค้า flash (adjustment อัตโนมัติ) พร้อมจ่าย When ตั้ง `ends_at` ของ campaign เป็นอดีต (Promotion module) แล้ว `POST /store/carts/:id/complete` Then 409 `code: "PROMOTION_ENDED"`
      (**ล้มบน develop** — ได้ order ที่มีส่วนลด), ไม่มี order, `FlashSaleReservation` ของ cart = 0 และ `units_sold`/`FlashSaleUsage` ไม่เปลี่ยน;
  (b) โค้ด (`is_automatic: false`) ที่ campaign หมดเวลาหลังใส่ → 409 เดียวกัน; promotion `status` เป็น `inactive` หลังใส่ → 409 เดียวกัน; (c) campaign ยังไม่หมด → ได้ order ตามเดิม (AC-2/AC-3 เดิมผ่าน);
  (d) หลัง 409 เรียก `POST /store/carts/:id/promotions` ด้วยโค้ดเดิมของลูกค้า → adjustment ของ promotion ที่หมดหายไป, `total` = ราคาเต็ม และ complete ได้ order ราคาเต็ม;
  (e) unit ของ `assertPromotionsActive`: ไม่มี adjustment → ไม่เรียก module; ทุก id active → ผ่าน
- ☑ AC-35 (FS-28 #658, กฎข้อ 33) unit Vitest: map `PROMOTION_ENDED` → ข้อความไทยของกฎ (ค่าที่คาดสร้างจาก constant จริง และไม่เท่าข้อความ fallback), `promptPayFinishAction` นับเป็นรู้เหตุ,
  helper "อาจค้าง" (ไม่มี offer → อาจค้าง; มี offer → ไม่; `GB-*` → ไม่; ข้อมูล FS-4 = null → ไม่ตัดสิน; ลองแล้ว → ไม่ลองซ้ำ) และ "หายไปหลังคำนวณ"
  (promotion อัตโนมัติที่ไม่ใช่ flash ยังอยู่หลังคำนวณ → ไม่มี notice; ล้มทุกแบบ (409 `PAYMENT_ALREADY_COMPLETED`, 409 lock, `failed`) → ไม่จำว่าลองแล้ว ไม่มี notice);
  e2e ใหม่ `e2e/fs-28-flash-ended.spec.ts` (1280 + 375, ลูกค้า login): (a) Given cart มีสินค้า flash ที่ campaign เพิ่งหมด (ตั้ง `ends_at` อดีตผ่าน admin API) When เปิด `/th/cart`
  Then ภายใน 10 วินาทีเห็น `cart-flash-ended-notice` (อักษรไทย), แถวไม่มีราคาขีดฆ่าของ flash และ `cart-total` = `total` ของ API ที่ไม่มี adjustment (**ล้มบน develop** — ยังเห็นส่วนลด);
  reload → ไม่มี `POST /store/carts/:id` เพิ่ม (นับ request); (b) cart ที่มี promotion อัตโนมัติที่ไม่ใช่ flash (ไม่มี `FlashSaleConfig`) → ไม่มี `cart-flash-ended-notice` และยิงคำนวณใหม่ไม่เกิน 1 ครั้งตลอดการ reload 3 ครั้ง;
  (c) manual payment: ขั้น review โหลดแล้วตั้ง `ends_at` ของ campaign เป็นอดีต แล้วกดยืนยัน → complete จริงของ backend (FS-27) ตอบ 409 `PROMOTION_ENDED` (ไม่ใช้ route mock — `placeOrder` เป็น server action ที่ยิงจากฝั่ง Next) → เห็นข้อความของกฎข้อ 33a แล้ว `cart-total` เป็นราคาปกติ และเห็น `review-payment-reset-notice` (URL ยัง `step=review`) โดยข้อความของกฎข้อ 33a ยังแสดงอยู่;
  (d) **บัตร Stripe test จริง (แบบ AC-31)**: ขั้น review จ่ายบัตร `4242…` โดยหน่วง request complete ของ storefront (route) จนตั้ง `ends_at` ของ campaign เป็นอดีตแล้วปล่อย → เห็น `checkout-refunded-notice`;
      ลูกค้าคลิกไปตะกร้าทันที (ภายใน 5 วินาที — ก่อน webhook) → `/th/cart` ไม่ทำให้ session ถูกลบ; ภายใน 30 วินาที `GET /admin/payments/:id` มี refund เต็มจำนวน, ไม่มี order,
      log backend ไม่มี `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` (ไม่มี orphan) และหลังคืนเงินแล้ว reload `/th/cart` ได้ราคาปกติ (**ล้มบน develop + ไม่มี PAY-28** — orphan);
  e2e flash เดิม (`flash-sale-storefront`, `fs-21-customer-limit`, `fs-23-pdp-cart-aware-limit`, `fs-24-card-race-refund`) ผ่าน

### Test plan (รอบ 51)
| ระดับ | AC |
|---|---|
| integration http + unit (jest) | AC-34 |
| unit Vitest + e2e (prod build; (d) ใช้ Stripe ใน CI `storefront-e2e` หรือในเครื่องเมื่อมี key) + qa | AC-35 |

TDD: AC-34 (a) ล้มบน develop ก่อน · qa: สร้าง flash สั้นๆ → ใส่ตะกร้า → ไปขั้น review → รอหมดเวลา → (1) เปิด `/th/cart` เห็น notice และราคาปกติ
(2) กดสั่งซื้อบน tab ที่ค้าง ได้ข้อความกฎข้อ 33a ไม่ได้ order ราคาลด · evidence `docs/evidence/r51/FS-28/`

### Tasks (รอบ 51)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| FS-27 | ☑ #647 — (backend, เงิน) ด่าน `PROMOTION_ENDED` ตอน complete (กฎข้อ 32) | `src/workflows/hooks/promotion-active.ts` (ใหม่ + unit), `src/workflows/hooks/complete-cart-validate.ts` (เรียก check), `src/api/error-handler.ts` (allow-list), `integration-tests/http/fs-27-promotion-ended.spec.ts` (ใหม่) | ~40 LOC + ~200 LOC test | AC-34 | PR เอกสารชุด B (Q-R51-4 = ก ☑) | — | `complete-cart-validate.ts` (FS-27 เท่านั้นในรอบนี้) |
| FS-28 | ☑ #658 — (storefront) ข้อความ + ให้ Medusa คำนวณ cart ใหม่เมื่อ `PROMOTION_ENDED`/flash ค้าง (กฎข้อ 33) | `lib/util/{checkout-error,promptpay-finish,flash-sale}.ts` (+ test), `lib/data/flash-sales.ts` (`getCartFlashChecks` คืนรายการอาจค้าง), component ใหม่ `modules/cart/components/flash-ended-refresh`, ผู้ใช้ใน `modules/cart/templates/index.tsx` และ `modules/checkout/templates/checkout-form/index.tsx` (ขั้น review — ใช้ข้อมูล FS-4 ชุดเดียวกับ FS-21), `modules/checkout/components/payment-button/index.tsx` (แขนง manual ของกฎข้อ 33a เท่านั้น), e2e `fs-28-flash-ended.spec.ts` | ~100 LOC + ~300 LOC test | AC-35 | **FS-27** (code จริง), **PAY-28** (guard — e2e (d) และ 409 ของข้อ 33b), **PAY-27** (ไฟล์ร่วม — ตัวหลัง sync) (Q-R51-5 = ก ☑) | ✓ | `payment-button/index.tsx` + `checkout-error.ts` ร่วมกับ PAY-27/PAY-28 (spec 06) — merge PAY-28 → PAY-27 → FS-28 (ข้อความ 33a ต้องอยู่รอดเมื่อ PAY-27 แทนแขนง manual ด้วย notice 29e); `cart/templates/index.tsx` (24c แตะ `items.tsx` คนละไฟล์) |

ลำดับ: FS-27 ∥ PAY-28 → PAY-27 → FS-28 (FS-28 sync ไฟล์ร่วมหลัง PAY-27) · ตารางรวม: ROADMAP รอบ 51

### Open questions (รอบ 51)
- ~~**Q-R51-4**~~ **ตัดสินแล้ว (owner 2026-11-29) = (ก)** ปฏิเสธทุกกรณี → กฎข้อ 32 — คำถามเดิม: (FS-27 — เงิน) complete หลัง `ends_at` ของ cart ที่**ตัดเงินแล้วก่อนหมดเวลา** (เช่น จ่ายบัตร 23:59:58, complete 00:00:01):
  (ก) **[แนะนำ — default]** ปฏิเสธทุกกรณี (`PROMOTION_ENDED`) → Medusa คืนเงินเต็มจำนวนอัตโนมัติ (เส้นทางเดิมของกฎข้อ 27) ลูกค้าสั่งใหม่ราคาปกติ — ใช้นิยาม active ของ Medusa ตรงตัว ไม่มีช่องโหว่;
  (ข) ผ่อนผันเมื่อ PaymentIntent ถูกตัดเงินก่อน `ends_at` — Medusa ไม่เก็บเวลาตัดเงินใน cart ต้องอ่านข้อมูล Stripe ซึ่ง ADR-015 เลี่ยงไว้ (ต้อง ADR) + test race ~80 LOC (ผ่อนผันตามเวลาสร้าง session ไม่ได้ — session บัตรไม่หมดอายุ);
  (ค) ไม่มีด่าน (คงพฤติกรรมเดิม — เสียรายได้)
- ~~**Q-R51-5**~~ **ตัดสินแล้ว (owner 2026-11-29) = (ก)** storefront ให้ Medusa คำนวณใหม่ตอนโหลดหน้า → กฎข้อ 33b (เมื่อ cart นั้นแสดง QR พร้อมเพย์อยู่ การคำนวณใหม่ลบ session → PAY-27 กฎข้อ 29 ของ spec 06 สร้าง QR ใหม่ให้) — คำถามเดิม: (FS-28) หน้า cart/checkout ที่ยังแสดงส่วนลด flash หลังหมดเวลา:
  (ก) **[แนะนำ — default]** storefront ตรวจตอนโหลดหน้าแล้วให้ Medusa คำนวณ promotion ใหม่ครั้งเดียว (กฎข้อ 33b) — ไม่มี infra/route ใหม่ ~50 LOC; หน้าที่เปิดค้างข้ามเวลาไม่อัปเดตเองจน reload/กดจ่าย (กฎข้อ 32 กันเงินแล้ว);
  (ข) scheduled job ทุก 1 นาที หา cart ที่ยังไม่ complete ซึ่งมี adjustment ของ campaign ที่เพิ่งหมด แล้วรัน `refreshCartItemsWorkflow` — ครอบทุก client แต่เขียน cart เบื้องหลังและลบ payment session ระหว่างลูกค้ากำลังจ่าย (QR ที่สแกนอยู่ถูก cancel) + query ข้าม module ~120 LOC + integration;
  (ค) กฎข้อ 32 อย่างเดียว — cart แสดงส่วนลดจนกดจ่ายแล้วได้ข้อความ (ไม่เสียเงิน แต่ลูกค้าเห็นราคาเปลี่ยนตอนจ่าย)

## Follow-up รอบ 52 (2026-11-30 — hotfix v0.4.1: ใช้สิทธิ์ครบ/สิทธิ์ไม่พอ/cap ครบ → ส่วนที่เกินคิดราคาปกติ)
Status: done (ปิดรอบ 52 2026-12-01 — FS-29..FS-40 merge ครบ, release v0.4.1) · accepted (owner 2026-11-30: ADR-038 accepted, Q-R52-1..4 = ก ทุกข้อ) · ต่อจากกฎข้อ 33, AC-35 · ADR-038 (accepted)
Goal (owner's words): "ตอนนี้ไม่สามารถซื้อสินค้าได้อีกเลย กรณีที่สินค้านั้นอยู่ใน flashsale และลูกค้าคนนั้นซื้อครบสิทธิ์ไปแล้ว จริงๆควรซื้ออีกได้ แต่แค่ไม่ได้ราคา flashsale เฉยๆ"
คำตัดสิน owner 2026-11-30: (1) ใช้สิทธิ์ครบ → ซื้อได้ราคาปกติ ไม่ปิดปุ่ม (2) สิทธิ์เหลือไม่พอ (เหลือ 1 สั่ง 3) → 1 ชิ้นราคา flash + 2 ชิ้นราคาปกติ แถวสินค้าบอกชัดว่ากี่ชิ้นได้ราคาพิเศษ
(3) total cap ครบ → ซื้อราคาปกติได้ ป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" ถ้าสต็อก inventory ยังมี (4) ออกเป็น hotfix v0.4.1
Out of scope: แตก line เป็นสองแถว (ADR-038 ทาง B); จองสิทธิ์ก่อนจ่าย (owner ไม่ทำ reservation — รอบ 40);
draft order/order edit ของ admin (กฎข้อ 6g เดิม); แก้ยอด order ย้อนหลังเมื่อคืนสินค้าบางส่วน (กฎข้อ 10 เดิม — คืนสิทธิ์เฉพาะ cancel/refund เต็มจำนวน)

### What Medusa already gives us (รอบ 52)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| คำนวณเงินส่วนลด flash ของ line | `computeActions` ของ Promotion module — allocation `each` ฐาน = `subtotal ÷ quantity × max_quantity` (`@medusajs/utils/dist/totals/promotion/index.js:117–129`) | ใช้ตามเดิม — Medusa คำนวณบน "มุมมองหน่วยที่มีสิทธิ์" (กฎข้อ 35) |
| จำกัดหน่วยที่ลด**ต่อลูกค้า** | **ไม่มี** — `max_quantity`/allocation `once` เป็นค่าของ promotion (`compute-actions/line-items.js:38, 65–79`); budget `use_by_attribute` นับ 1 ต่อ order และข้ามทั้ง promotion (`usage.js:22–42`, `promotion-module.js:243–261, 519–545`) | **ขยาย** — ADR-038 ทาง A |
| เปลี่ยน context ก่อนคำนวณ promotion | hook `setPromotionContext` ของ `updateCartPromotionsWorkflow` "merged on top of the cart context, allowing you to override existing context" (`update-cart-promotions.js:37, 76–93`; `get-actions-to-compute-from-promotions.js:28–32`) — ทำงานทั้ง add/update/delete line, `POST /store/carts/:id`, `…/promotions` (`refresh-cart-items.js:166–173`, `create-carts.js:216`) | **ขยาย** — handler เดียวของ PROMO-1 (กฎข้อ 8) |
| ข้าม item ที่ไม่มีสิทธิ์ | item `subtotal ≤ 0` ถูกข้าม (`line-items.js:119–136`) | ใช้ตามเดิม (k = 0) |
| line ไหนได้ flash (target rule) | `computeActions` (อ่านอย่างเดียว ไม่เขียนข้อมูล) | ใช้ตามเดิม — dry run ครั้งแรกใน hook ไม่ประเมิน rule เอง (ADR-003) |
| เก็บจำนวนหน่วยที่ได้ส่วนลดต่อ line | **ไม่มี** — action มีแค่ `item_id`, `amount`, `code`, `is_tax_inclusive` (`line-items.js:97–104`); metadata ของ cart/line แก้ได้จาก store API | **custom** — model `FlashSaleCartAllocation` (ADR-038 ทาง S1) |
| race ตอน complete | complete ใช้ adjustment ที่บันทึกไว้ไม่คำนวณใหม่ (`complete-cart.js:342–345`); คืนเงินเมื่อ complete ล้มหลังตัดเงิน (กฎข้อ 27/29) | ใช้ตามเดิม — ปฏิเสธด้วย code เดิม (ADR-038 R1) |
| คำนวณ cart ใหม่จาก storefront | action `applyPromotions` (FS-28, กฎข้อ 33) + guard PAY-28 | ใช้ตามเดิม (กฎข้อ 40) |
| order item ↔ cart item | order item ถูกสร้างใหม่จาก cart item คง `variant_id` (`complete-cart.js:385–397`) + link `order.cart` | ใช้ตามเดิม (กฎข้อ 37 จับคู่ด้วย `variant_id`) |

### Data model (รอบ 52)
```
FlashSaleCartAllocation   (ใหม่ใน FS-29 — เขียนโดย hook ของกฎข้อ 35 เท่านั้น)
  id, cart_id, line_item_id, variant_id, campaign_id, quantity: int (quantity ของ line ตอนจัดสรร), units: int (หน่วยราคา flash, 0..quantity)
  // unique (cart_id, line_item_id, campaign_id); index (cart_id); check units >= 0 AND units <= quantity
```
ไม่มี link ใหม่; `FlashSaleReservation`/`FlashSaleUsage`/`FlashSaleConfig` ไม่เปลี่ยน

### Workflows / hooks (รอบ 52)
- `updateCartPromotionsWorkflow.hooks.setPromotionContext` — handler เดิมของ PROMO-1 (`src/workflows/hooks/promotion-exclusivity.ts`) เรียก helper ใหม่ `flashEligibleItemsContext` (`src/workflows/hooks/flash-sale-allocation.ts`) หลังตัดสิน exclusivity
  แล้วคืน `{ ...exclusivity, items? }` (กฎข้อ 35) — **compensation**: คืนชุด allocation เดิมของ cart (ผลของ `replaceCartAllocations`) เมื่อ step หลัง hook ใน workflow ล้ม
- `completeCartWorkflow.hooks.validate` — `reserveFlashSaleForCart` อ่าน units จาก allocation (กฎข้อ 36) — compensation เดิมของ FS-3 ไม่เปลี่ยน
- service ของ module `flash_sale` เพิ่ม `replaceCartAllocations(cart_id, rows)` (transaction เดียว: ลบชุดเดิมของ cart แล้ว insert ชุดใหม่ คืนชุดเดิม), `restoreCartAllocations(cart_id, rows)` (idempotent),
  ใช้ `listFlashSaleCartAllocations` ที่ `MedusaService` สร้างให้ (key `FlashSaleCartAllocation` ตรงชื่อ model + test `query.graph`)

### API routes (รอบ 52)
- Store (ใหม่, อ่านอย่างเดียว, ใต้ `/store/customers/me/*` ซึ่ง Medusa ใส่ `authenticate("customer")` ให้): `GET /store/customers/me/flash-sales/allocations?cart_id=<id>` หรือ `?order_id=<id>` (กฎข้อ 37)

### Business rules (รอบ 52)
34. (FS-29 — ADR-038; **แทนกฎข้อ 9** ส่วน "units = quantity เต็ม" และขยายกฎข้อ 3) **หน่วยราคา flash** (`units` ของ allocation) ของ line ที่เป็นสมาชิกของ flash campaign C (มี `FlashSaleConfig`):
    (a) สิทธิ์ที่เหลือ R(C, ลูกค้า) = min(`per_customer_limit` − `FlashSaleUsage.units` เมื่อมี limit, `total_cap` − `units_sold` เมื่อมี cap) ตัดที่ 0; ไม่มีทั้งสอง → ไม่จำกัด (R = ∞)
        — ค่า "ใช้ไปแล้ว" ใช้ `customerAllowance` เดิม (`src/modules/flash_sale/utils/allowance.ts`) ไม่เขียนสูตรซ้ำ;
    (b) แจก R ให้ line ของ C ตามลำดับ `created_at` ของ line (เก่าก่อน; เท่ากัน → `id`) — Q-R52-1: ต่อ line `k = min(quantity, max_quantity ของ flash promotion ที่ลด line นั้น (ถ้าตั้ง), R ที่เหลือ)` แล้ว R −= k;
    (c) line ที่ได้ adjustment จาก flash campaign มากกว่าหนึ่ง → `k` = ค่าต่ำสุดของทุก campaign และบันทึก/นับในทุก campaign (กรณีหายาก — ไม่ให้ร้านเสียเงิน);
    (d) pure helper `allocateFlashUnits` ใน `src/lib/flash-sale-allocation.ts` (unit) — รับ line (id, created_at, quantity, campaign ids, max_quantity), R ต่อ campaign; ไม่รู้จักเงิน
35. (FS-31 — ADR-038 ทาง A) handler `setPromotionContext` (กฎข้อ 8 — handler เดียว):
    (a) exclusivity เป็น `"true"` (ชุดโค้ดผลลัพธ์มีโค้ด — กฎข้อ 6b) หรือ cart ไม่มี customer หรือไม่มี line หรือระบบไม่มี `FlashSaleConfig` เลย (query เบา) →
        ไม่ dry run, ลบ allocation ของ cart (`replaceCartAllocations(cart_id, [])`) แล้วคืน context exclusivity อย่างเดียว (พฤติกรรมเดิม);
    (b) นอกนั้น: เรียก `computeActions(<ชุดโค้ดผลลัพธ์>, { ...cart, ...exclusivity })` ของ Promotion module **หนึ่งครั้งแบบอ่านอย่างเดียว** → line สมาชิก = `item_id` ของ action `addItemAdjustment`
        ที่ `code` เป็น promotion ของ campaign ที่มี `FlashSaleConfig` (หา `campaign_id`, `application_method.max_quantity` ด้วย `query.graph` ของ promotion ตาม code); อ่าน config + usage ของลูกค้า แล้ว `allocateFlashUnits` (กฎข้อ 34);
    (c) line สมาชิกที่ `k < min(quantity, max_quantity)` → ใส่ใน `items` ที่คืน: spread item เดิมทั้งก้อน (คง `id`, `adjustments`, `product`, `variant_id`, `is_discountable`, …) แต่
        `quantity = k`, `subtotal = MathBN.mult(MathBN.div(subtotal, quantity), k)`, `original_total = MathBN.mult(MathBN.div(original_total, quantity), k)` (k = 0 → ทั้งสองเป็น 0 — Medusa ข้าม item);
        line อื่นส่งค่าเดิม; ไม่มี line ที่ต้องปรับ → ไม่คืน `items` (context เดิมของ Medusa) — **ห้าม**แก้ `amount` ของ action/adjustment เอง (ADR-038 Decision ข้อ 2);
    (d) บันทึก allocation ของทุก line สมาชิก (`units = k`, `quantity` = quantity ของ line) ด้วย `replaceCartAllocations` ใน handler เดียวกัน คืน compensation input = ชุดเดิม;
    (d2) (review #667) `items` ที่ hook คืนแทน `items` ของ context ทั้งชุด (merge แบบ shallow — `get-actions-to-compute-from-promotions.js:28–31`) → ต้องคืน**ทุก** line เสมอเมื่อคืน `items`;
        integration ของ AC-38 ต้องมีเคส cart ที่มี line flash เกินสิทธิ์ + line ที่ไม่ใช่ flash ซึ่งได้ส่วนลดจาก promotion อื่น → line หลังได้ adjustment เท่าเดิม;
    (e) ข้อจำกัดที่ยอมรับ (Q-R52-3): automatic promotion ที่ไม่ใช่ flash ซึ่ง target line เดียวกับ flash ถูกคำนวณบนมุมมองเดียวกัน; flash promotion แบบ allocation `once`/`across`/target `order` อาจนับหน่วยมากกว่าที่ Medusa ลดจริง
        (ทิศที่ร้านไม่เสียเงิน — กฎข้อ 14 กำหนด target `items` อยู่แล้ว); บันทึกใน JSDoc ของ helper และเพิ่ม 3 ข้อของ ADR-038 Consequences บรรทัดสุดท้ายในเช็กลิสต์ bump ของ spec 07
36. (FS-30 — **แทนกฎข้อ 9** ส่วนการจองตอน complete; กฎข้อ 3, 12 ปรับตาม) `reserveFlashSaleForCart` นับ units ต่อ campaign = Σ `units` ของ allocation (cart นี้) ของ line ที่**ยังมี adjustment** จาก promotion ของ campaign นั้น
    **และ** `allocation.quantity = quantity` ของ line; line ที่มี adjustment flash แต่ไม่มี allocation ที่ตรง (cart ก่อน deploy / quantity เปลี่ยนนอกเส้นทาง refresh) → นับ quantity เต็มแบบเดิม (ADR-038 Decision ข้อ 5);
    SQL atomic ของ `reserveForCart`, lock, compensation, การข้ามเมื่อ `completed_at` ไม่เปลี่ยน — `FLASH_LIMIT_EXCEEDED`/`FLASH_SOLD_OUT` จึงเกิดเฉพาะเมื่อสิทธิ์/cap **ลดลงหลังคำนวณราคา cart** (race — ADR-038 R1):
    ไม่จองบางส่วน ไม่แก้ cart ใน hook; reservation.units = หน่วยราคา flash → การคืนสิทธิ์ของกฎข้อ 10 (FS-2) คืนเฉพาะหน่วยราคา flash โดยไม่ต้องแก้ FS-2
37. (FS-32) `GET /store/customers/me/flash-sales/allocations` — query ต้องมี `cart_id` **หรือ** `order_id` อย่างใดอย่างหนึ่ง (ไม่มี/ทั้งคู่ → 400); ไม่ใช่ของลูกค้าที่ login (cart/order `customer_id` ไม่ตรง) หรือไม่พบ → 404;
    `Cache-Control: private, no-store`; → 200 `{ lines: [{ line_item_id, variant_id, campaign_id, quantity, flash_units }], stale: boolean }`:
    (a) `cart_id`: เฉพาะ allocation ของ line ที่ยังอยู่ใน cart และ quantity ตรง (line หลาย campaign → แถวละ campaign); `stale` = มี campaign ที่ Σ `flash_units` > R ปัจจุบัน (กฎข้อ 34a) — เฉพาะทิศ "ส่วนลดเกินสิทธิ์" (complete จะล้ม);
    (b) `order_id`: หา cart ผ่าน link `order.cart` แล้ว map allocation เข้า order item ด้วย `variant_id` (`line_item_id` = id ของ order item; variant ที่มีหลาย order item → ไม่คืนแถวนั้น;
        `allocation.quantity` ≠ quantity ของ order item → ไม่คืนแถวนั้น — เงื่อนไขเดียวกับข้อ (a) และกฎข้อ 36: quantity ไม่ตรง → complete นับ quantity เต็ม `flash_units` จึงไม่ใช่ข้อมูลจริงของ order — review #669); `stale = false`;
    (c) อ่านอย่างเดียว ไม่เรียก `computeActions`; pure function ของ `stale` อยู่ใน `src/lib/flash-sale-allocation.ts` (unit)
38. (FS-33 — storefront PDP/การ์ด; **แทนกฎข้อ 18, 20a, 21c (ข้อความ), 26a (จำนวนสูงสุด + disabled), 28c (disabled)**) ให้ S = สิทธิ์ราคา flash ที่เหลือที่ PDP รู้ (login: ค่าของกฎข้อ 28c ที่หักของในตะกร้าแล้ว รวม min กับ `remaining_units` ถ้ามี;
    ไม่ login: `remaining_units` หรือไม่จำกัดเมื่อ null; `sold_out=true` → S = 0) และ n = จำนวนที่เลือก:
    (a) `add-product-button` และ `mobile-cart-button` **ไม่ disabled เพราะสิทธิ์ flash/cap** (คง disabled จากสต็อก inventory, variant ไม่ครบ, สถานะรอของกฎข้อ 21a/24a); จำนวนสูงสุดของ `product-quantity-select` ไม่ถูกจำกัดด้วย S (คงเพดานเดิมของ spec 01/09);
    (b) S = 0: ไม่แสดง `flash-price`/`flash-original-price`, `product-price` ไม่ขีดฆ่า (Q-R52-2) และแสดง — `sold_out` → `flash-sold-out` "สิทธิ์ราคาพิเศษหมดแล้ว สั่งซื้อได้ในราคาปกติ";
        login ใช้สิทธิ์ครบจาก order → `flash-customer-limit-reached` "คุณใช้สิทธิ์ราคาแฟลชเซลครบแล้ว สั่งซื้อได้ในราคาปกติ"; ครบเพราะของในตะกร้า → `flash-customer-limit-reached` "สิทธิ์ราคาแฟลชเซลของคุณอยู่ในตะกร้าแล้ว ชิ้นที่เพิ่มคิดราคาปกติ";
    (c) 0 < S < n → `flash-qty-split` (`FieldError` ตามกฎของ SFUI-21e) "ราคาแฟลชเซล S ชิ้น อีก n−S ชิ้นคิดราคาปกติ" แทน `flash-qty-exceeds-remaining` (ลบ testid เดิม); n ≤ S → ไม่แสดง;
    (d) ~~การ์ด PLP/`/store`/ค้นหา/หน้าแรกของแคมเปญ `sold_out=true` → `flash-card-sold-out` "สิทธิ์ราคาพิเศษหมดแล้ว" + ราคาปกติ (ตำแหน่ง/testid เดิม)~~
        **r74 (owner 2026-12-25): แทนด้วยกฎข้อ 56** — การ์ดแสดงราคาปกติเฉยๆ ไม่มีป้าย; PDP ยังแสดง `flash-sold-out` ตามข้อ (b);
    (e) ไม่ login ยังเห็นราคา flash + `flash-customer-limit` "จำกัด N ชิ้นต่อคน" ตามกฎข้อ 28b เดิม (ส่วนเกินคิดราคาปกติเมื่อเข้าตะกร้า);
    (f) ข้อความทั้งหมดเป็น constant ที่ export จาก component/`lib/util/flash-sale.ts` (test สร้างค่าที่คาดจาก constant — ไม่ match ข้อความเอง) และไม่มีอักษรละติน (CORE-4b1)
39. (FS-34 — storefront แถวสินค้า; **แทนกฎข้อ 20b, 26b** และเพิ่มกรณีแยกให้ spec 01 กฎข้อ 159a) แถวสินค้าใน `/cart`, preview ของ checkout, dropdown ตะกร้า (`nav-cart-dropdown` — owner 2026-11-30: แสดงเหมือนหน้าอื่น ไม่ใช้ราคาเฉลี่ย), order-completed และ `/account/orders/details/[id]`
    อ่าน allocation จาก route ของกฎข้อ 37 (หนึ่ง request ต่อหน้า; ล้ม/ไม่มีแถว → แสดงแบบกฎข้อ 159 เดิม ไม่ค้าง ไม่บล็อก):
    (a) line ที่ `0 < flash_units = k < quantity = n` → แทน "฿<ราคาต่อชิ้น> × n" ของกฎข้อ 159a ด้วยสองบรรทัดย่อยในแถวเดียว:
        `product-unit-price-flash` "฿F × k" ป้าย "ราคาแฟลชเซล" พร้อม `product-unit-original-price` (อ้างอิงตามกฎข้อ 159b) บนบรรทัดนี้เท่านั้น และ `product-unit-price-regular` "฿P × (n−k)" ป้าย "ราคาปกติ";
        P = ราคาต่อชิ้นก่อนส่วนลดอัตโนมัติบนฐานรายการ (`unit_price` แปลงฐานตามกฎข้อ 158c), L = ยอดของ line (กฎข้อ 158c), F = (L − P × (n−k)) ÷ k → Σ สองบรรทัด = L (กฎข้อ 159c ยังจริง ±0.01);
        `/cart` (`type="full"`) จำนวนยังเป็น select เดิม — สองบรรทัดย่อยแสดง "× k" / "× (n−k)" ได้ (ข้อยกเว้นของ "ไม่มี × n ซ้ำ" ในกฎข้อ 159a เฉพาะแถวที่แยก);
    (b) `flash_units = quantity` หรือไม่มี allocation → แบบกฎข้อ 159 เดิม; `flash_units = 0` → ไม่มี adjustment flash อยู่แล้ว (ราคาปกติ);
    (c) helper pure `splitLinePrice` ใน `src/lib/util/price-breakdown.ts` (+ `.test.ts`, `Number` เพื่อแสดงผลตามกฎข้อ 158e);
    (c2) dropdown ตะกร้า: ขอ allocation (route กฎข้อ 37 ด้วย `cart_id`) **เฉพาะเมื่อ cart มี line ที่มี adjustment ของ flash campaign** (ไม่มี → ไม่ยิง request เพิ่ม) ครั้งเดียวต่อการเปิด dropdown;
        ระหว่างรอหรือล้ม → แถวแบบ spec 01 กฎข้อ 159d เดิม (ไม่ค้าง ไม่บล็อก) — แถวที่แยกใช้ testid เดียวกับข้อ (a) ภายใน `nav-cart-dropdown`;
    (d) ลบ `cart-flash-exceeds-customer-limit`, `cart-flash-exceeds-remaining` (`modules/cart/components/flash-exceeds-remaining`), `review-flash-exceeds-customer-limit` และการ disable `submit-order-button` เพราะเกินสิทธิ์ (กฎข้อ 26b) —
        ส่วนเกินคิดราคาปกติแล้วโดย backend (กฎข้อ 35); `cartFlashExceeded` ลบเมื่อไม่มีผู้ใช้
40. (FS-35 — storefront race; ต่อกฎข้อ 20c, 27, 33)
    (a) complete ได้ 409 `FLASH_LIMIT_EXCEEDED` / `FLASH_SOLD_OUT` → ข้อความไทยใหม่ใน `lib/util/checkout-error.ts` (ยังต่างกันระหว่างสอง code — AC-22):
        `FLASH_LIMIT_EXCEEDED` "สิทธิ์ราคาแฟลชเซลของคุณถูกใช้กับคำสั่งซื้ออื่นแล้ว ระบบปรับราคาส่วนที่เกินเป็นราคาปกติ กรุณาตรวจสอบยอดแล้วยืนยันอีกครั้ง",
        `FLASH_SOLD_OUT` "สิทธิ์ราคาแฟลชเซลหมดระหว่างสั่งซื้อ ระบบปรับราคาส่วนที่เกินเป็นราคาปกติ กรุณาตรวจสอบยอดแล้วยืนยันอีกครั้ง";
        ทางที่ยังไม่ตัดเงิน (manual) → ทำแบบ `PROMOTION_ENDED` ของกฎข้อ 33a ยกเว้นข้อ "สำเร็จแล้วไม่เรียกซ้ำต่อ mount" — `FLASH_*` คำนวณใหม่ทุกครั้งที่เกิด (กฎข้อ 45a, owner อนุมัติ 2026-11-30)
        (`applyPromotions(<โค้ดของลูกค้า>)` แล้ว `router.refresh()`, ข้อความอยู่รอดการเปลี่ยนแขนง, ล้ม → ข้อความ "…ปรับราคาไม่สำเร็จ กรุณากดยืนยันคำสั่งซื้ออีกครั้ง");
        ทางที่ตัดเงินแล้ว → `checkout-refunded-notice` ของกฎข้อ 27 และไม่เรียก `applyPromotions` (เหตุผลเดียวกับกฎข้อ 33a);
    (b) `/cart` และ checkout: response ของกฎข้อ 37 `stale=true` → เรียก `applyPromotions` แบบกฎข้อ 33b (ครั้งเดียวต่อ cart id + ลายเซ็นของ allocation จำใน `sessionStorage` เมื่อสำเร็จ; ล้มทุกแบบรวม 409 `PAYMENT_ALREADY_COMPLETED` → ไม่จำ ไม่แสดง)
        แล้ว `router.refresh()` และแสดง `cart-flash-allocation-changed-notice` (`role="status"`) "สิทธิ์ราคาแฟลชเซลของคุณเปลี่ยน ราคาในตะกร้าปรับตามสิทธิ์ที่เหลือแล้ว" **เฉพาะเมื่อ** allocation หลังคำนวณต่างจากก่อน; ใช้ component ของ FS-28 (`flash-ended-refresh`) ไม่สร้างกลไกใหม่;
    (c) กฎข้อ 27: ประโยคท้าย "กรุณาปรับตะกร้าแล้วสั่งใหม่" ของ `checkout-refunded-notice` เมื่อเหตุคือ `FLASH_*` → "ราคาในตะกร้าจะปรับตามสิทธิ์ที่เหลือ กรุณาตรวจสอบยอดแล้วสั่งใหม่" (เหตุสต็อกไม่พอ/e-voucher คงประโยคเดิม);
    (d) pure function ของ "ลายเซ็น allocation" และ "allocation เปลี่ยนหลังคำนวณ" ใน `lib/util/flash-sale.ts` (unit)

### Acceptance criteria (รอบ 52)
- ☑ AC-36 (FS-29 #668, กฎข้อ 34) unit `allocateFlashUnits` — **ล้มบน develop** (ไม่มีไฟล์): limit 2 used 2 → k = 0; limit 2 used 1 qty 3 → k = 1; cap เหลือ 1 + limit เหลือ 2 → k = 1; ไม่จำกัด → k = quantity;
  `max_quantity` 1 qty 3 R 2 → k = 1 และ R ที่เหลือ 1 ไปให้ line ถัดไป; สอง line ในแคมเปญเดียวเรียงตาม `created_at` (เท่ากันเรียง id); line สองแคมเปญ → min; ผลไม่ติดลบ;
  integration (modules) `replaceCartAllocations` แทนชุดเดิมทั้งหมดใน transaction เดียวและคืนชุดเดิม, `restoreCartAllocations` idempotent, check `units ≤ quantity` ปฏิเสธ; `query.graph` entity `flash_sale_cart_allocation` อ่านได้
- ☑ AC-37 (FS-30 #670, กฎข้อ 36) integration http ใหม่ `integration-tests/http/fs-30-reserve-allocation.spec.ts` (ลูกค้า login เจ้าของ cart, manual payment): cart flash qty 3, `per_customer_limit=2` พร้อม allocation units 1
  (สร้างตรงผ่าน module) → complete ได้ order, reservation units = 1, usage = 1, `units_sold` +1 (**ล้มบน develop** — `FLASH_LIMIT_EXCEEDED` เพราะนับ 3); ไม่มี allocation → นับ 3 ตามเดิม (`FLASH_LIMIT_EXCEEDED`);
  allocation.quantity ≠ quantity ของ line → นับเต็ม; allocation ของ line ที่ไม่มี adjustment flash ไม่ถูกนับ; AC-2 (c), AC-7, AC-9, AC-10 เดิมผ่าน; unit `campaignUnitsInCart` ครอบสามกรณี
- ☑ AC-38 (FS-31 #671, กฎข้อ 35, 36, 10) integration http ใหม่ `integration-tests/http/fs-31-flash-split-pricing.spec.ts` (ลูกค้า login เจ้าของ cart; promotion −20% `each`; ค่าที่คาดของ adjustment มาจาก **cart ของลูกค้าที่มีสิทธิ์เต็ม qty k ของ variant เดียวกัน** ที่ Medusa คำนวณ ไม่คำนวณใน test):
  (a) limit 2 ใช้ครบ 2 → cart ใหม่ qty 1 ไม่มี adjustment flash, `total` = ราคาเต็ม, complete ได้ order, usage 2, `units_sold` ไม่เปลี่ยน, ไม่มี reservation (**ล้มบน develop** — ได้ส่วนลดแล้ว `FLASH_LIMIT_EXCEEDED`);
  (b) limit 2 ใช้ 1 → qty 3: adjustment flash ของ line = adjustment ของ cart อ้างอิง qty 1, allocation units 1; complete → reservation units 1, usage 2, `units_sold` +1;
  (c) `total_cap=3`, `units_sold=2` → qty 2 ได้ส่วนลด 1 หน่วย; cap ครบ (`units_sold=3`) → cart ใหม่ไม่มี adjustment flash และ complete ได้ order ราคาเต็ม, `units_sold` = 3 (แทน AC-3/AC-11 b เดิม);
  (d) `max_quantity=1`, limit 2, qty 3 → ได้ส่วนลด 1 หน่วย, complete ได้ order, usage 1 (แทน AC-2 b เดิม);
  (e) variant A qty 1 (เพิ่มก่อน) + variant B qty 2 ในแคมเปญเดียว limit 2 → allocation A 1, B 1; adjustment ของ B = อ้างอิง qty 1;
  (f) ใส่โค้ด `SAVE10` → ไม่มี adjustment flash และไม่มี allocation ของ cart (AC-8 เดิมผ่าน); ลบโค้ด → allocation กลับมา;
  (g) race: cart X คำนวณราคา flash 2 หน่วย (limit 2) แล้ว cart Y ของลูกค้าคนเดิม complete 1 หน่วย → complete X ได้ 409 `FLASH_LIMIT_EXCEEDED`, ไม่มี order, usage 1;
      `POST /store/carts/X/promotions` (ชุดโค้ดเดิม) → allocation 1 และ complete ได้ order ที่ส่วนลด 1 หน่วย usage 2; แบบเดียวกันกับ cap → `FLASH_SOLD_OUT` แล้วคำนวณใหม่ได้ราคาปกติ;
  (h) แก้ quantity (`POST /store/carts/:id/line-items/:line_id`) → allocation ตาม quantity ใหม่; ลบ line → ไม่มี allocation ของ line นั้น; step หลัง hook ใน `updateCartPromotionsWorkflow` ล้ม (test inject) → allocation กลับเป็นชุดเดิม;
  (i) order จาก (b) ถูกยกเลิก (`order.canceled`) → usage −1, `units_sold` −1 (คืนเฉพาะหน่วยราคา flash — กฎข้อ 10);
  (j) test เดิมที่แก้ให้ตรงกฎใหม่ใน PR เดียวกัน: `flash-sale-limits.spec.ts` AC-2 (a)/(b), AC-3, AC-11 (b) (แบบ race ของ (g) หรือแบบ (a)/(c)/(d)) และ `complete-after-payment-log.spec.ts`
      "flash เกินสิทธิ์หลัง capture" (ใช้ race ของ (g) — ยังได้ `code=FLASH_LIMIT_EXCEEDED` + คืนเงิน 1 รายการ); AC-7 (a)(b), AC-9, AC-10, AC-34 เดิมผ่านไม่แก้
- ☑ AC-39 (FS-32 #669, กฎข้อ 37) integration http ใหม่ `integration-tests/http/fs-32-allocations.spec.ts` — **ล้มบน develop** (404): cart ของ (AC-38 b) → `lines` 1 แถว `flash_units` 1 `quantity` 3, `stale=false`;
  ลูกค้าอื่น complete จนสิทธิ์ลด → `stale=true`; order → `line_item_id` เป็น id ของ order item; cart/order ของลูกค้าอื่น → 404; ไม่มี token → 401; ไม่มีทั้งสอง param / มีทั้งคู่ → 400; header `Cache-Control` มี `no-store`
- ☑ AC-40 (FS-33, กฎข้อ 38) unit Vitest (ค่า S, เลือกข้อความ — สร้างค่าที่คาดจาก constant) + e2e ใหม่ `e2e/fs-33-pdp-regular-price.spec.ts` (1280 + 375) — **ล้มบน develop**:
  (a) login ใช้สิทธิ์ครบ → `add-product-button` และ `mobile-cart-button` กดได้, `flash-customer-limit-reached` มีอักษรไทย, ไม่มี `flash-price`, computed `text-decoration-line` ของ `product-price` ไม่มี `line-through`;
      กดเพิ่ม → ตะกร้ามี line ราคาปกติ (`cart-total` = ราคาเต็มจาก API); ตะกร้ามีครบสิทธิ์แล้ว (แทน AC-30 c) → ปุ่มกดได้ + ข้อความ "อยู่ในตะกร้าแล้ว";
  (b) แคมเปญ `sold_out=true` + สต็อกมี → `flash-sold-out` อักษรไทย ปุ่มกดได้ (แทน AC-19 และ AC-23 ส่วน "หลังตอบ disabled"), การ์ด collection มี `flash-card-sold-out` อักษรไทย
      (**r74: ส่วนการ์ด → AC-603 — FS-N4 เปลี่ยนเป็นการ์ดมี `price` ไม่มี element ที่ testid ขึ้นต้น `flash-`**);
  (c) S = 1 เลือก 3 → `flash-qty-split` เป็น `FieldError` มีเลข 1 และ 2 และปุ่มกดได้ (แทน AC-21 ส่วน PDP); เลือก 1 → ไม่มี `flash-qty-split`;
  (d) ไม่ login → เห็น `flash-price` และ `flash-customer-limit` ตามเดิม; ไม่มี testid `flash-qty-exceeds-remaining` ในโค้ด (grep)
- ☑ AC-41 (FS-34, กฎข้อ 39 — (e) dropdown ตรวจที่ 1280 เพราะ `nav-cart-dropdown` เป็น `hidden small:block`) unit Vitest `splitLinePrice` (fixture ตามสูตร Medusa ของกฎข้อ 158c: −20% unit 1,000 qty 3 k 1 → F 800, P 1,000, Σ = L; tax-inclusive; fixed; k = n → ไม่แยก) + unit render ของแถวจริง
  (`cart/components/item` full + preview, `order/components/item`) + e2e ใหม่ `e2e/fs-34-split-rows.spec.ts` (1280 + 375, ลูกค้า login, ข้อมูลจริงจาก backend ของ AC-38 b) — **ล้มบน develop**:
  (a) `/th/cart` และ preview ขั้น review: แถวมี `product-unit-price-flash` (× 1) และ `product-unit-price-regular` (× 2) อักษรไทย, Σ ราคาต่อชิ้น × จำนวน = `data-value` ของ `cart-subtotal` (±0.01), `product-unit-original-price` อยู่ในบรรทัด flash เท่านั้น;
  (b) order-completed และ `/th/account/orders/details/<id>` แสดงสองบรรทัดเดียวกัน; (c) ไม่มี `cart-flash-exceeds-customer-limit`/`review-flash-exceeds-customer-limit` และ `submit-order-button` กดได้เมื่อจำนวนเกินสิทธิ์ (แทน AC-28 c);
  (d) route allocation ตอบ 500 (route mock) → แถวแบบกฎข้อ 159 เดิม ไม่ค้าง;
  (e) dropdown ตะกร้า (`nav-cart-dropdown`, 1280 + 375): cart เดียวกับ (a) → แถวมี `product-unit-price-flash` (× 1) และ `product-unit-price-regular` (× 2), Σ = `cart-subtotal` ของ dropdown (±0.01);
      cart ที่ไม่มี flash → ไม่มี request ไป route allocation (นับด้วย `page.on('request')`) และ unit ของ `core-26-cart-dropdown`/`core-91-cart-dropdown-known` ยังผ่าน; e2e ของ SFUI-24c (`sfui-24c-line-rows`) และ AC-200/AC-202 ของ spec 01 ผ่าน
- ☑ AC-42 (FS-35, กฎข้อ 40 — ขั้น "กดยืนยันอีกครั้งได้ order" ของ (a) ตรวจเมื่อ FS-34 ลบด่านกฎข้อ 26b) unit Vitest: map สอง code → ข้อความใหม่ (สร้างจาก constant, ต่างกัน, ไม่เท่า fallback), แขนง manual เรียก `applyPromotions` สำหรับ `FLASH_*` และ `PROMOTION_ENDED`, ทางตัดเงินแล้วไม่เรียก,
  ลายเซ็น/allocation เปลี่ยน (เปลี่ยน → notice; ไม่เปลี่ยน → ไม่; ล้มทุกแบบ → ไม่จำ ไม่ notice); e2e ใหม่ `e2e/fs-35-flash-allocation-changed.spec.ts` (ลูกค้า login, manual payment, backend จริง — ไม่ route mock complete):
  (a) ขั้น review โหลดแล้ว ลูกค้าคนเดิม complete cart อื่นผ่าน API จนสิทธิ์ลด → กดยืนยัน → ข้อความของ `FLASH_LIMIT_EXCEEDED` แล้ว `cart-total` = ราคาที่มีส่วนลดเฉพาะหน่วยที่เหลือ (= `total` ของ API) และกดยืนยันอีกครั้งได้ order;
  (b) cart ที่ allocation `stale` → เปิด `/th/cart` ภายใน 10 วินาทีเห็น `cart-flash-allocation-changed-notice` และ reload ไม่มี `POST /store/carts/:id/promotions` เพิ่ม;
  e2e เดิมที่ trigger `FLASH_*` ด้วย race หลังโหลดขั้น review (`fs-22-refunded-notice`, `fs-24-card-race-refund`, `pay-9-refunded-cart-repay`, `pay-11-promptpay-refund-reason`, `pay-15-promptpay-go-to-cart`, `pay-19-promptpay-refunded-reload`, `flash-sale-fs15` AC-22) ผ่านโดยไม่เปลี่ยนสิ่งที่ตรวจ

### Test plan (รอบ 52)
| ระดับ | AC |
|---|---|
| unit jest + integration modules | AC-36 |
| integration http + unit jest | AC-37, AC-38, AC-39 |
| unit Vitest + e2e (prod build) + qa | AC-40, AC-41, AC-42 |

TDD: AC-37, AC-38 (a), AC-39, AC-40, AC-41 ล้มบน develop ก่อน · qa (หลัง FS-33 merge — ทั้ง flow): แคมเปญ limit 1 → ซื้อ 1 → ซื้ออีก 3 ได้ราคาปกติ; limit 2 ซื้อ 1 แล้วสั่ง 3 → แถว 1 ราคาแฟลชเซล + 2 ราคาปกติ
ทั้ง cart/checkout/order; cap ครบ → ป้ายใหม่และซื้อได้; ไม่ login เห็นราคา flash · evidence `docs/evidence/r52/<TASK>/`

### Tasks (รอบ 52)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| FS-29 | ☑ #668 — (backend) model `FlashSaleCartAllocation` + migration + service replace/restore + pure `allocateFlashUnits` (กฎข้อ 34) — ยังไม่เปลี่ยนพฤติกรรม | `apps/backend/src/modules/flash_sale/models/flash-sale-cart-allocation.ts` (ใหม่), `service.ts`, `migrations/` (`db:generate`), `src/lib/flash-sale-allocation.ts` (+ `__tests__`), `src/modules/flash_sale/__tests__/cart-allocation.spec.ts` (ใหม่) | ~150 + ~200 test | AC-36 | PR เอกสารรอบ 52 (ADR-038 accepted, Q-R52-1) | — | `service.ts` (FS-29 เท่านั้น) |
| FS-30 | ☑ #670 — (backend, เงิน) complete จองตาม allocation + fallback quantity เต็ม (กฎข้อ 36) | `src/lib/flash-sale-units.ts` (+ unit), `src/workflows/hooks/flash-sale-reservation.ts`, `integration-tests/http/fs-30-reserve-allocation.spec.ts` (ใหม่) | ~50 + ~180 test | AC-37 | FS-29 | — | — |
| FS-31 | ☑ #671 — (backend, เงิน) `setPromotionContext`: dry run + มุมมองหน่วยที่มีสิทธิ์ + บันทึก allocation (กฎข้อ 35) + แก้ test เดิมตาม AC-38 j + เช็กลิสต์ bump spec 07 | `src/workflows/hooks/flash-sale-allocation.ts` (ใหม่ + unit), `src/workflows/hooks/promotion-exclusivity.ts` (handler เดียวเรียก helper), `integration-tests/http/fs-31-flash-split-pricing.spec.ts` (ใหม่), `integration-tests/http/flash-sale-limits.spec.ts`, `integration-tests/http/complete-after-payment-log.spec.ts`, `docs/spec/07-scaling-ops.md` (เช็กลิสต์ bump 3 ข้อ) | ~150 + ~350 test | AC-38 | FS-30 | — | `promotion-exclusivity.ts` (FS-31 เท่านั้น) |
| FS-36 | ☑ #673 — (backend) handler `setPromotionContext` dry run/เขียน allocation เฉพาะเมื่อมี flash campaign ที่ active + ล้าง allocation ค้างครั้งเดียว (กฎข้อ 41, review #671 nit 2) | `src/workflows/hooks/flash-sale-allocation.ts` (+ unit เดิมของ FS-31), `src/workflows/flash-sale/get-active-flash-sales.ts` (export type), `integration-tests/http/fs-36-skip-flash-dry-run.spec.ts` (ใหม่) | ~40 + ~250 test | AC-43 | FS-31 ☑ | — | `flash-sale-allocation.ts` (FS-36 เท่านั้น) |
| FS-39 | ☑ #681 — (backend) nit จาก review รอบ 52: units 0 + adjustment → quantity เต็ม, `created_at` NaN → 0, `MathBN` รับ BigNumber/raw ตรง, แขนง order กรอง `cart.items.id`, `listActivePromotions` กรอง campaign ที่มี config + `take 1` (กฎข้อ 44) | `src/lib/flash-sale-units.ts`, `src/lib/flash-sale-allocation.ts`, `src/workflows/hooks/flash-sale-allocation.ts`, `src/api/store/customers/me/flash-sales/allocations/route.ts` (+ unit), `integration-tests/http/fs-32-allocations.spec.ts` | ~40 + ~90 test | AC-46 | FS-29..FS-36 ☑ | — | — |
| FS-32 | ☑ #669 — (backend) route allocation ของ cart/order + `stale` (กฎข้อ 37) | `src/api/store/customers/me/flash-sales/allocations/route.ts` (ใหม่), `src/api/store/flash-sales/{validators,middlewares}.ts`, `src/lib/flash-sale-allocation.ts` (pure `stale` + unit), `integration-tests/http/fs-32-allocations.spec.ts` (ใหม่) | ~100 + ~180 test | AC-39 | FS-29 (∥ FS-30, FS-31) | — | `src/lib/flash-sale-allocation.ts` กับ FS-31 (คนละฟังก์ชัน — ตัวหลัง sync) |
| FS-35 | ☑ #674 — (storefront) `FLASH_*` ตอน complete → ข้อความใหม่ + ให้ Medusa คำนวณใหม่ทาง manual; `stale` → คำนวณใหม่ครั้งเดียว (กฎข้อ 40) | `lib/util/checkout-error.ts` (+ test), `lib/util/flash-sale.ts` (+ test), `lib/data/flash-sales.ts` (`getCartFlashAllocations`), `modules/checkout/components/payment-button/index.tsx` (แขนง manual ของกฎข้อ 33a), `modules/cart/components/flash-ended-refresh`, `modules/cart/templates/index.tsx`, `modules/checkout/templates/checkout-form/index.tsx`, helper ข้อความของ FS-22 (กฎข้อ 40c), `src/{checkout-conflict-contract,place-order-conflict,fs-22-refunded-notice}.test.ts` (ข้อความใหม่), e2e ใหม่ `e2e/fs-35-flash-allocation-changed.spec.ts`; รัน e2e เดิมใน AC-42 ทุกตัว | ~120 + ~250 test | AC-42 | FS-31, FS-32 | ✓ | `lib/data/flash-sales.ts`, `lib/util/flash-sale.ts`, `checkout-form/index.tsx` ร่วม FS-34/FS-33 → merge FS-35 → FS-34 → FS-33 |
| FS-34 | ☑ #675 — (storefront) แถวแยก "ราคาแฟลชเซล × k / ราคาปกติ × (n−k)" ใน cart/checkout/order + ลบเตือน/ปิดปุ่มเกินสิทธิ์ (กฎข้อ 39) | `lib/util/price-breakdown.ts` (+ test `splitLinePrice`), `modules/cart/components/item/index.tsx`, `modules/order/components/item/index.tsx` + template ของ order-completed/order details (ส่ง allocation), `modules/layout/components/cart-dropdown/index.tsx` (+ `src/core-26-cart-dropdown.test.ts`, `src/core-91-cart-dropdown-known.test.ts` — owner 2026-11-30), `modules/cart/components/flash-exceeds-remaining` (ลบ), `modules/checkout/components/review/index.tsx`, `app/[countryCode]/(main)/cart/page.tsx`, `src/core-52-checkout-guards.test.ts`; e2e แก้: `fs-21-customer-limit` (c), `flash-sale-fs15` (AC-21 ส่วน cart), `sfui-21d-alert` (AC-70 (3)), `sfui-21e-action-errors` (ส่วนแถวตะกร้า), `pay-9-refunded-cart-repay` (บรรทัด `review-flash-exceeds-customer-limit`), `sfui-21-consistency.unit` (map testid), `support/sfui-baseline.json`; e2e ใหม่ `e2e/fs-34-split-rows.spec.ts` | ~240 + ~340 test | AC-41 | FS-35 | ✓ | ดูแถว FS-35; `sfui-baseline.json`/`sfui-21-consistency.unit` ร่วม FS-33 (FS-34 ก่อน) |
| FS-33 | ☑ #676 — (storefront) PDP/การ์ด: ไม่ปิดปุ่มเพราะสิทธิ์/cap, ข้อความใหม่, `flash-qty-split` (กฎข้อ 38) | `modules/products/components/flash-sale/{index,customer-limit,qty-exceeds-remaining}.tsx`, `product-actions/index.tsx`, `product-actions/mobile-actions.tsx`, การ์ดที่แสดง `flash-card-sold-out`, `lib/util/flash-sale.ts` (+ test — `flashQtyExceeded` → ค่า S/split); e2e แก้: `fs-21-customer-limit` (a)(b), `fs-23-pdp-cart-aware-limit` (c), `flash-sale-fs13` (AC-19), `flash-sale-fs15` (AC-21 ส่วน PDP), `flash-sale-fs16` (AC-23 sold out), `flash-sale-storefront` (AC-13 e), `sfui-21e-action-errors` (AC-71 (2) ส่วน PDP), `sfui-21-consistency.unit`, `support/sfui-baseline.json`; e2e ใหม่ `e2e/fs-33-pdp-regular-price.spec.ts` | ~150 + ~300 test | AC-40 | FS-34 | ✓ | ดูแถว FS-34 |
| FS-37 | ☑ #678 — (storefront) ข้อความ "ราคาปกติ" เฉพาะเมื่อสต็อกยังมี, notice พร้อมเพย์ `FLASH_*` ใช้ประโยคท้ายเดียวกับบัตร, ป้ายแถวแยกไม่ตัดบรรทัด, ข้อความสถานะ PDP สี muted (กฎข้อ 42) | `lib/util/flash-sale.ts`, `lib/util/checkout-error.ts`, `lib/util/promptpay-finish.ts` (+ test), `modules/products/components/flash-sale/{index,customer-limit}.tsx`, `product-actions/index.tsx`, `modules/common/components/line-item-unit-price`, `e2e/sfui-21-consistency.unit.spec.ts`, `e2e/pay-11-promptpay-refund-reason.spec.ts`; ใหม่ `src/fs-37-flash-text-fixes.test.ts`, `e2e/fs-37-flash-text-fixes.spec.ts` | ~40 + ~380 test | AC-44 | FS-33 ☑ | ✓ | `lib/util/flash-sale.ts` กับ FS-38 (stack) |
| FS-38 | ☑ #679 — (storefront) `/cart` หลัง race ทางบัตร: คำนวณใหม่ได้ผลชั่วคราว → retry แบบจำกัดจนได้ราคาใหม่ + notice (กฎข้อ 43, qa FS-35 O-1) | `lib/util/flash-sale.ts` (+ unit), `modules/cart/components/flash-ended-refresh`, e2e ใหม่ `e2e/fs-38-cart-reprice-retry.spec.ts` | ~50 + ~250 test | AC-45 | FS-37 (stack) | ✓ | ดูแถว FS-37 |
| FS-40 | ☑ #682 — (storefront + เอกสาร) nit จาก review/qa รอบ 52: `FLASH_*` คำนวณใหม่ทุกครั้ง, `flash-ended-refresh` ยกเลิก loop เมื่อ unmount/key เปลี่ยน, ลบ alias `quantityOptions`/`qty`, e2e FS-13 ลบ collection, ถ้อยคำกฎข้อ 37b, เลขบรรทัด spec 09, backlog ROADMAP (กฎข้อ 45) | `modules/checkout/components/payment-button/index.tsx`, `modules/cart/components/flash-ended-refresh/index.tsx`, `modules/products/components/product-actions/index.tsx`, `src/fs-35-flash-allocation-race.test.ts`, `src/fs-38-cart-reprice-retry.test.ts`, `e2e/flash-sale-fs13.spec.ts`, `docs/spec/{03,09}`, `docs/ROADMAP.md` | ~30 + ~80 test | AC-47 | FS-33..FS-38 ☑ (∥ FS-39) | ✓ | — |
| R52-close | ☑ (nit ปิดรอบ = FS-39 #681 + FS-40 #682; ติ๊ก/ROADMAP = PR ปิดรอบ 52–53 `docs/R53-close`; body release v0.4.1 = #683) — ปิดรอบ: ติ๊ก AC/แถว, ROADMAP, body release v0.4.1 | `docs/spec/03-flash-sale.md`, `docs/ROADMAP.md` | เอกสาร | — | ทุกตัวข้างบน | — | — |

ลำดับ: FS-29 → (FS-30 → FS-31) ∥ FS-32 → FS-35 → FS-34 → FS-33 → R52-close · เหตุที่ storefront เรียง 35 → 34 → 33: develop ต้องใช้งานได้ทุกจุดที่ merge —
FS-33 เปิดให้เพิ่มเกินสิทธิ์จาก PDP จึงต้องมาหลัง FS-34 ที่เลิกปิดปุ่มสั่งซื้อในขั้น review และหลัง FS-35 ที่รับ race ได้; ระหว่าง FS-31 → FS-34 storefront ยังกันเกินสิทธิ์แบบเดิม (ไม่ผิดยอด) ·
integration ในเครื่องรันทีละไฟล์ (FS-30/31/32) · ตารางรวม: `docs/roadmap/history.md` หัวข้อ "รอบ 52–53"

### Open questions (รอบ 52)
- ✅ ADR-038 **accepted** owner 2026-11-30 (เดิม: proposed, บล็อก FS-29 — ไม่บล็อกแล้ว) — owner accept ทางเลือก A/R1/S1 และการขยายความกฎข้อ 2/ADR-003 (เราส่งฐานหน่วยที่มีสิทธิ์ `subtotal ÷ quantity × k` ให้ Medusa — จำนวนเงินส่วนลดยังมาจาก Medusa)
- ✅ ตอบแล้ว owner 2026-11-30 = (ก) — **Q-R52-1** (เงิน — บล็อก FS-29) ตะกร้ามีหลายสินค้าในแคมเปญเดียวแต่สิทธิ์ไม่พอทุกชิ้น ให้ราคาแฟลชเซลกับชิ้นไหนก่อน:
  (ก) **[แนะนำ — default]** สินค้าที่เพิ่มลงตะกร้าก่อน — คาดเดาได้ แถวเดิมไม่เปลี่ยนราคาเมื่อเพิ่มสินค้าอื่น;
  (ข) ราคาสูงสุดก่อน — ลูกค้าได้ส่วนลดมากสุด แต่แถวเดิมอาจเสียราคาพิเศษเมื่อเพิ่มของแพงกว่า;
  (ค) ราคาต่ำสุดก่อน (แบบ allocation `once` ของ Medusa) — ร้านเสียส่วนลดน้อยสุด
- ✅ ตอบแล้ว owner 2026-11-30 = (ก) — **Q-R52-2** (บล็อก FS-33) PDP เมื่อสิทธิ์ของลูกค้า = 0 หรือสิทธิ์ราคาพิเศษหมด: (ก) **[แนะนำ — default]** แสดงราคาปกติ (ไม่มีราคา flash/ราคาขีดฆ่า) + ข้อความของกฎข้อ 38b — ตรงกับราคาที่จะจ่ายจริง;
  (ข) ยังแสดงราคา flash + ราคาขีดฆ่าพร้อมข้อความ "คุณได้ราคาปกติ" — เห็นว่ามีโปรแต่เสี่ยงสับสนว่าจะได้ราคาไหน
- ✅ ตอบแล้ว owner 2026-11-30 = (ก) — **Q-R52-3** (ไม่บล็อก) ข้อจำกัดของกฎข้อ 35e — automatic promotion อื่นที่ไม่ใช่ flash ซึ่งลดสินค้าเดียวกับ flash จะลดตามจำนวนชิ้นที่มีสิทธิ์ flash: (ก) **[แนะนำ — default]** ยอมรับ + บันทึกใน runbook
  (ตอนนี้ไม่มี promotion แบบนี้ และ code ชนะ flash ตาม ADR-009 อยู่แล้ว); (ข) เพิ่มคำเตือนใน widget "Flash sale options" เมื่อพบ automatic promotion อื่นที่ target ซ้อน (~80 LOC admin + test)
- ✅ ตอบแล้ว owner 2026-11-30 = (ก), v0.4.0 release แล้ว (#603 `e28133a7`) — **Q-R52-4** (release) v0.4.1 ออกจาก `develop` ตามขั้นตอนเดิม: (ก) **[แนะนำ — default]** รอ #603 (v0.4.0) merge/tag ก่อน แล้ว PR `develop → main` v0.4.1 = รอบ 52 + งานที่ merge เข้า develop ระหว่างนั้น (เช่น OPS-42/43, CORE-101);
  (ข) ถ้า #603 ยังไม่ merge เมื่อรอบ 52 ครบ → รวมรอบ 52 เข้า v0.4.0 ไม่มี v0.4.1

### Follow-up รอบ 52: FS-36 — handler ไม่ dry run เมื่อไม่มี flash ที่ active (review #671 nit 2; owner 2026-11-30 ให้อยู่ใน v0.4.1, builder เขียน spec ส่วนนี้)
ปัญหา: กฎข้อ 35a ตัดสิน "มี flash" จาก "ระบบ**เคยมี** `FlashSaleConfig` สักแถว" → หลังเคยจัด flash ครั้งเดียว ทุก refresh ของ cart ที่มีลูกค้า dry run `computeActions` อีกรอบ
+ query promotion/config/usage + DELETE (+ INSERT) allocation ตลอดไป แม้ไม่มีแคมเปญ active หรือ cart ไม่มีสินค้า flash

41. (FS-36 — **แทนส่วน "ระบบไม่มี `FlashSaleConfig` เลย" ของกฎข้อ 35a**; ส่วนอื่นของกฎข้อ 35 คงเดิม) handler `setPromotionContext` dry run / อ่านสิทธิ์ / เขียน allocation เฉพาะเมื่อ:
    (a) มี flash campaign ที่ active ณ now = automatic promotion ที่ `listActivePromotions` ของ Promotion module คืน (status `active` และ campaign `starts_at` null หรือ ≤ now และ `ends_at` null หรือ > now —
        เงื่อนไขเดียวกับที่ `computeActions` ใช้เลือก promotion, `@medusajs/promotion` 2.22.1 `dist/services/promotion-module.js:47–73`) ซึ่ง campaign มี `FlashSaleConfig`
        (query เบาสองครั้ง: promotion `select id, campaign_id` แล้ว config `take 1`) — เฉพาะ automatic เพราะเมื่อชุดโค้ดผลลัพธ์มีโค้ด manual handler ข้ามตามกฎข้อ 35a อยู่แล้ว;
        campaign ที่ `starts_at`/`ends_at` เป็น null ถือว่า active ตาม Medusa (ไม่ตีความเอง — ถ้าต่างจาก `computeActions` จะ dry run ไม่ตรงกับที่ Medusa ลดจริง);
    (b) **และ** cart มี line ที่เป็นสมาชิก — ยังตัดสินด้วย dry run `computeActions` ของกฎข้อ 35b ตามเดิม (ไม่ประเมิน target rule เอง ADR-003) จึงเมื่อ (a) จริง dry run ได้ 1 ครั้งต่อ refresh
        แม้ cart ไม่มีสินค้าในแคมเปญ (ต้นทุนเกิดเฉพาะช่วงที่มีแคมเปญ active); ไม่มีสมาชิก → ไม่เขียน allocation;
    (c) ไม่เข้าเงื่อนไข (รวมทุกทาง "ข้าม" ของกฎข้อ 35a: โค้ดชนะ / ไม่มีลูกค้า / ไม่มี line) → ไม่คืน `items` (context เดิม), ไม่ dry run (ยกเว้นกรณี b ที่ dry run แล้ว) และ**ล้าง allocation ของ cart เฉพาะเมื่อมีแถวค้าง**:
        อ่าน `listFlashSaleCartAllocations({ cart_id }, { take: 1 })` → มี → `replaceCartAllocations(cart_id, [])` ครั้งเดียว; ไม่มี → ไม่ DELETE/INSERT — refresh ถัดไปจึงไม่เขียนอีก
        (เหตุที่ต้องล้าง: FS-30 ไม่นับแถวของ line ที่ไม่มี adjustment flash อยู่แล้ว (กฎข้อ 36) แต่ route ของกฎข้อ 37a คืนแถวที่ quantity ตรงโดยไม่ดู adjustment → storefront (FS-34) จะแสดงแถวแยกผิด);
        อ่านก่อนเขียนไม่ atomic — ยอมรับ: `replaceCartAllocations` เป็น DELETE … RETURNING ที่คืนชุดเดิมจริงเสมอ และ refresh ถัดไปแก้ให้ถูก;
    (d) compensation เดิม (คืนชุดเดิมที่ `replaceCartAllocations` คืน) ไม่เปลี่ยน — ทางที่ไม่เขียนคืนชุดเดิมว่าง;
    (e) dry run เรียกผ่าน `flashDryRun.computeActions` (object ที่ export จาก `src/workflows/hooks/flash-sale-allocation.ts`) เพื่อให้ integration test นับได้ — proxy ของ module service
        ทำให้ call ของ handler กับของ step `get-actions-to-compute-from-promotions` ของ Medusa แยกกันจากอาร์กิวเมนต์ไม่ได้ (ทั้งคู่ถูกเติมเป็น 4 อาร์กิวเมนต์)

- ☑ AC-43 (FS-36, กฎข้อ 41 — owner 2026-11-30 รับ (b): dry run 1 ครั้งเฉพาะช่วงมีแคมเปญ active ไม่เขียน allocation) integration http ใหม่ `integration-tests/http/fs-36-skip-flash-dry-run.spec.ts` (ลูกค้า login เจ้าของ cart; refresh = `POST /store/carts/:id/line-items`;
  นับ dry run ด้วย `jest.spyOn(flashDryRun, "computeActions")` และการเขียนด้วย spy ของ `replaceCartAllocations` — ไม่เรียก = ไม่มี DELETE/INSERT):
  (a) มีเฉพาะ `FlashSaleConfig` ของ campaign ที่หมดแล้ว → refresh ไม่ dry run, ไม่เรียก `replaceCartAllocations`, allocation 0 แถว (**ล้มบน develop** — dry run 1 ครั้ง);
  (b) campaign active แต่ cart ไม่มีสินค้าในแคมเปญ → ไม่เรียก `replaceCartAllocations`, allocation 0 แถว (dry run 1 ครั้งตามกฎข้อ 41b) (**ล้มบน develop** — DELETE ทุก refresh);
  (c) campaign active + สินค้าในแคมเปญ → dry run และ allocation ตาม FS-31; AC-38 ทุกเคส (`fs-31-flash-split-pricing`), AC-37 (`fs-30-reserve-allocation`), `flash-sale-limits`, `complete-after-payment-log` ยังผ่าน;
  (d) campaign หมด (แก้ `ends_at`) ระหว่างที่ cart มี allocation → refresh แรกไม่ dry run และล้าง allocation ครั้งเดียว, refresh ถัดไปไม่เขียน; complete ได้ order `discount_total` 0
      ไม่มี reservation/usage และ `units_sold` ไม่เปลี่ยน (**ล้มบน develop** — dry run + เขียนทุก refresh);
  unit `flash-sale-allocation.unit.spec.ts` (FS-31) เพิ่มเคส: ไม่มี campaign active / campaign active ที่ไม่มี config → ไม่ dry run; ทางข้ามที่ไม่มีแถวค้าง → ไม่เรียก `replaceCartAllocations` (**ล้มบน develop**);
  (e) evidence: median เวลา `POST /store/carts/:id/line-items` 20 ครั้ง (หลัง warm-up 3 ครั้ง) ก่อน (logic ของ develop) / หลัง ในเครื่อง ทั้งกรณี (a) และ (b) ใน `docs/evidence/r52/FS-36-tests.txt`

### Follow-up รอบ 52: FS-39 — nit backend จาก review รอบ 52 (ปิดรอบ; builder เขียน spec ส่วนนี้)
ที่มา: review #668 (FS-29), #670 (FS-30), #671 (FS-31 nit 1, 4), #669 (FS-32), #673 (FS-36 nit 1) — ไม่เปลี่ยนพฤติกรรมของ cart ที่ข้อมูลถูกต้อง

44. (FS-39 — ต่อกฎข้อ 34, 35, 36, 37b, 41a)
    (a) กฎข้อ 36: allocation ที่ตรง (line, campaign, quantity) แต่ `units = 0` ทั้งที่ line **ยังมี** adjustment ของ campaign = ข้อมูลไม่ตรงกับ invariant ของกฎข้อ 35
        (k = 0 → ฐาน 0 → Medusa ไม่ลด) → ถือว่า "ไม่มี allocation ที่ตรง" นับ quantity เต็ม (ADR-038 Decision ข้อ 5 — ทิศที่ร้านไม่เสียเงิน);
    (b) กฎข้อ 34b: `created_at` ที่ parse ไม่ได้ถือเป็น 0 แบบเดียวกับไม่มีค่า (comparator ไม่ได้ `NaN` — ลำดับ transitive);
    (c) กฎข้อ 35c: ฐานของมุมมอง (`subtotal`/`original_total`) ส่ง BigNumber/raw เข้า `MathBN` ตรงๆ ไม่แปลงเป็น JS number ก่อน (object ที่มีแค่ `numeric` ใช้ `numeric`);
    (d) กฎข้อ 37b: แขนง `order_id` map เฉพาะ allocation ที่ `line_item_id` ยังเป็น item ของ cart นั้น (`cart.items.id`) — แถวค้างของ line ที่ถูกลบไม่ถูก map แม้ variant/quantity ตรง;
    (e) กฎข้อ 41a: อ่าน `campaign_id` ของ `FlashSaleConfig` ก่อน แล้ว `listActivePromotions({ is_automatic: true, campaign: { id: <ชุดนั้น> } }, { take: 1 })` —
        Promotion module กรองฝั่ง DB และไม่ดึง automatic promotion ทั้งหมด; กรองผ่าน `campaign` (ไม่ใช่ `campaign_id`) เพราะ `listActivePromotions` กระจาย filter เข้าแขนง
        `campaign_id: null` ด้วย (`campaign_id` จะทับ null แล้วข้ามเงื่อนไขช่วงเวลาของ campaign); ผลตัดสินเท่ากฎข้อ 41a เดิม

- ☑ AC-46 (FS-39, กฎข้อ 44) **ล้มบน develop** ก่อน: unit jest — (a) `campaignUnitsInCart` allocation units 0 + adjustment → quantity เต็ม; (b) `allocateFlashUnits` `created_at` "not-a-date" เรียงก่อน t0;
  (c) `eligibleItemsView` BigNumber `"1000000000000000.01"` และ raw `{ value }` qty 2 k 1 → `MathBN.div(ค่าเดิม, 2)` ตรงทุกหลัก; (e) `flashEligibleItemsContext` เรียก `listActivePromotions` ครั้งเดียวด้วย `campaign.id` = campaign ที่มี config และ `take: 1`;
  integration (d) `fs-32-allocations.spec.ts` เคสใหม่: allocation ของ line `cali_gone` (variant/quantity ตรง) → order ได้ `lines: []`; `fs-36-skip-flash-dry-run`, `fs-30-reserve-allocation`, `fs-31-flash-split-pricing` ยังผ่าน

### Follow-up รอบ 52: FS-37/FS-38 — ข้อสังเกตจาก review/qa ก่อน v0.4.1 (owner 2026-11-30 สั่งแก้ทั้ง 4 ข้อ, builder เขียน spec ส่วนนี้)
ที่มา: `docs/evidence/r52/FS-33/REPORT.md` (สีแดงของข้อความที่ยังซื้อได้), `FS-34/REPORT.md` (ป้าย "ราคาแฟลชเซล" ตัดบรรทัด), `FS-35/REPORT.md` (O-1: `/cart` หลัง race ทางบัตรยังเป็นราคาเดิม),
review (ข้อความ "สั่งซื้อได้ในราคาปกติ" ตอนสต็อกหมด, notice พร้อมเพย์ยังบอก "ปรับตะกร้า") — คำตัดสินเดิมของ owner "ซื้อราคาปกติได้ถ้าสต็อกยังมี"

42. (FS-37 — storefront ข้อความ/การแสดงผล; ต่อกฎข้อ 38b, 39a, 40c)
    (a) PDP: ส่วนท้าย "สั่งซื้อได้ในราคาปกติ" ของ `flash-sold-out` และของ `flash-customer-limit-reached` (ใช้ครบ) และ "ชิ้นที่เพิ่มคิดราคาปกติ" (อยู่ในตะกร้า) แสดง**เฉพาะเมื่อ variant ที่เลือกยังซื้อได้**
        ตามสถานะสต็อกเดียวกับปุ่มเพิ่มลงตะกร้า (`isVariantInStock` — ไม่สร้าง logic สต็อกใหม่); สต็อกหมด → เฉพาะส่วนแรก ("สิทธิ์ราคาพิเศษหมดแล้ว" / "คุณใช้สิทธิ์ราคาแฟลชเซลครบแล้ว" /
        "สิทธิ์ราคาแฟลชเซลของคุณอยู่ในตะกร้าแล้ว") คู่กับ `product-availability` "สินค้าหมด" และปุ่มสินค้าหมดเดิม; ข้อความประกอบจาก constant ส่วนแรกตัวเดียว (pure `flashNoRightsText(reason, inStock)` ใน `lib/util/flash-sale.ts`);
    (b) notice คืนเงินพร้อมเพย์ (`promptpay-refunded`) เมื่อเหตุคือ `FLASH_*` → ประโยคท้ายเดียวกับบัตรของกฎข้อ 40c ("ราคาในตะกร้าจะปรับตามสิทธิ์ที่เหลือ กรุณาตรวจสอบยอดแล้วสั่งใหม่") จาก constant เดียว
        (`FLASH_REFUND_RECALC_TAIL` ใน `lib/util/checkout-error.ts` ใช้ทั้ง `FLASH_REFUNDED_NOTICE` และ `PROMPTPAY_FLASH_REFUNDED_NOTICE`); ส่วน "ตรวจอีเมลเพื่อกรอกบัญชีรับเงินคืน" ของ PAY-19 คงเดิม;
        เหตุสต็อกไม่พอ/e-voucher คง `PROMPTPAY_REFUNDED_NOTICE` เดิม ("…แล้วปรับตะกร้าก่อนสั่งใหม่");
    (c) ป้าย "ราคาแฟลชเซล"/"ราคาปกติ" ของแถวแยก (กฎข้อ 39a) ไม่ตัดกลางคำ (`whitespace-nowrap` ที่ป้าย) ในทุกหน้าที่ใช้ `LineItemUnitPrice` — dropdown ตะกร้า (1280) และรายละเอียดคำสั่งซื้อ (390/375)
        ไม่ล้นแถว/ไม่เกิด horizontal scroll;
    (d) `flash-sold-out` และ `flash-customer-limit-reached` เป็นข้อความสถานะ (ยังซื้อได้ราคาปกติ) → สี `text-muted-foreground` ของ theme ไม่ใช่ `text-destructive`;
        **แทนแถว `flash-customer-limit-reached` แบบ (b) ของตาราง spec 09 กฎ 74** (เป็น `<p>` สถานะ ไม่ใช่ `FieldError`) และ `flash-sold-out` ไม่อยู่ในข้อยกเว้น `text-destructive` ของกฎ 74c แล้ว;
        `flash-qty-split` คง `FieldError` ตามกฎข้อ 38c (spec ระบุไว้ — ไม่เปลี่ยน); `flash-card-sold-out` ของการ์ดไม่อยู่ใน task นี้ (คงเดิม — รอบ 54 เปลี่ยนเป็นสี muted ใน FS-41 กฎข้อ 46)
43. (FS-38 — storefront; ต่อกฎข้อ 33b, 40b) การคำนวณใหม่ของ `flash-ended-refresh` (FS-28/FS-35 — `applyPromotions(<โค้ดของลูกค้า>)` ครั้งเดียวต่อ key) เมื่อได้ผลล้มแบบ**ชั่วคราว**
    — 409 `PAYMENT_ALREADY_COMPLETED` (PAY-28: ยังมีการชำระค้างจน compensation/webhook คืนเงินจบ) และ `"failed"` (รวม 409 lock ของ Medusa ที่ไม่มี code ตอน webhook คืนเงินถือ lock — CI #659) —
    → ลองใหม่ด้วย backoff 1, 2, 3, 4, 4 วินาที (สูงสุด 5 ครั้งหลังครั้งแรก รวมรอ ≤ 14 วินาที) จนสำเร็จ แล้วทำต่อตามกฎข้อ 33b/40b เดิม (จำ, อ่าน allocation, notice, `router.refresh()`);
    ผลล้มที่ไม่ชั่วคราว (`"unauthorized"`, `PROMOTION_NOT_COMBINABLE`) หยุดทันที; ล้มทุกครั้ง → พฤติกรรมเดิม (ไม่จำ ไม่ notice, `router.refresh()` ครั้งเดียว ไม่ loop);
    หน้า unmount ระหว่างรอ → ยกเลิก; รอด้วย timer ฝั่ง client (ไม่ได้อยู่ใน server action) จึงไม่กันคิว server action อื่นของหน้า (Next 16 ส่งทีละตัว); ใช้กลไกเดียวของ FS-28 (ไม่สร้าง component ใหม่);
    pure helper ของนโยบาย retry (ผลไหนชั่วคราว + ลำดับ delay) ใน `lib/util/flash-sale.ts` (unit)

- ☑ AC-44 (FS-37, กฎข้อ 42) unit Vitest `src/fs-37-flash-text-fixes.test.ts` (ค่าที่คาดสร้างจาก constant): `flashNoRightsText` สามเหตุ × สต็อกมี/หมด, render `ProductActions` จริง (สต็อกหมด + cap ครบ → ไม่มีคำว่า "ราคาปกติ" + "สินค้าหมด";
  ใช้สิทธิ์ครบ + สต็อกหมด; สต็อกมี → ข้อความเดิม), notice พร้อมเพย์ `FLASH_*` ลงท้ายด้วย constant เดียวกับบัตรและไม่มี "ปรับตะกร้า" (OUT_OF_STOCK คงเดิม), class ของสองข้อความไม่มี `text-destructive`,
  `flash-qty-split` ยังเป็น `FieldError`, ป้ายแถวแยกมี `whitespace-nowrap`; e2e ใหม่ `e2e/fs-37-flash-text-fixes.spec.ts` — **ล้มบน develop** ทั้ง 6 test:
  (a) สต็อกหมด + cap ครบ → `flash-sold-out` = ส่วนแรก ไม่มี "ราคาปกติ", `add-product-button` disabled; สต็อกหมด + ใช้สิทธิ์ครบ → `flash-customer-limit-reached` ไม่มี "ราคาปกติ";
  (c) ป้ายของ `product-unit-price-flash`/`-regular` หนึ่งบรรทัด (นับบรรทัดจาก `Range.getClientRects()` ของข้อความ + ความสูง ≤ line-height — span เป็น flex item จึงใช้ `getClientRects` ของ element ไม่ได้)
      ใน `nav-cart-dropdown` ที่ 1280 และ `/th/account/orders/details/<id>` ที่ 390 และ 375 (ชื่อสินค้ายาวแบบที่ qa พบ) และ `scrollWidth` ≤ ความกว้าง;
  (d) สต็อกมี: computed `color` ของ `flash-sold-out`/`flash-customer-limit-reached` ≠ สีของ element ทดสอบ `text-destructive` และ = `text-muted-foreground`;
  `pay-11-promptpay-refund-reason` ตรวจข้อความ `PROMPTPAY_FLASH_REFUNDED_NOTICE` เพิ่ม; e2e เดิมที่อ้าง PDP flash/แถวตะกร้า/notice พร้อมเพย์ผ่าน
- ☑ AC-45 (FS-38, กฎข้อ 43) unit Vitest (นโยบาย retry: ชั่วคราว → ลองใหม่ตามลำดับ delay แล้วสำเร็จ; ไม่ชั่วคราว → หยุดทันที; ล้มครบทุกครั้ง → หยุด ไม่จำ ไม่ notice; unmount → ไม่เรียกต่อ)
  + e2e race ทางบัตรใหม่ `e2e/fs-38-cart-reprice-retry.spec.ts` (Stripe test จริง แบบ `fs-35`/`fs-24`): หลัง `checkout-refunded-notice` เปิด `/th/cart` ทันที → ภายใน 15 วินาทีแถวแสดง
  `product-unit-price-flash` × 1 / `product-unit-price-regular` × 1 และ `cart-total` = `total` ของ API โดยไม่ reload — **ล้มบน develop**


### Follow-up รอบ 52: FS-40 — nit storefront/เอกสารจาก review/qa รอบ 52 (ปิดรอบ; builder เขียน spec ส่วนนี้)
ที่มา: review #674 (FS-35 nit 1), #676 (FS-33 alias), #678 (FS-37 nit 1), #679 (FS-38 nit 1–2), #669 (ถ้อยคำกฎข้อ 37b), qa รอบ 52 (collection ของ e2e ค้าง)

45. (FS-40 — **แทนกฎข้อ 40a** ส่วน "ครั้งเดียวต่อ mount" (owner อนุมัติ 2026-11-30); ต่อกฎข้อ 43)
    (a) กฎข้อ 40a: แขนง manual ที่ได้ `FLASH_*` **คำนวณใหม่ทุกครั้งที่เกิด** (race รอบสองใน mount เดียวกันลดสิทธิ์ได้อีก — เดิมครั้งเดียวต่อ code ต่อ mount
        ทำให้ยอดค้างที่ราคาเดิมและกดยืนยันล้มซ้ำจน reload); การคำนวณเกิดจากการกดยืนยันของลูกค้าเท่านั้นจึงไม่วน loop; `PROMOTION_ENDED` คงครั้งเดียวต่อ mount ตามกฎข้อ 33a (promotion หายแล้ว ไม่เกิดซ้ำ);
    (b) กฎข้อ 43: `flash-ended-refresh` ยกเลิก loop เมื่อ unmount **หรือ** key (`endedKey`/`allocationKey`) เปลี่ยนหรือหมด (null — เช่นแก้จำนวนจน allocation ไม่ stale; qa #682 D-1) ไม่ว่าจะเริ่ม loop ใหม่หรือไม่
        (StrictMode เรียก effect ซ้ำด้วย key เดิม → ไม่ยกเลิก) — รวมช่วงที่ `applyPromotions` ครั้งสุดท้ายยังรอผล
        และช่วงที่รอ route allocation หลังคำนวณสำเร็จ (ไม่อ่าน allocation ไม่จำ ไม่ notice ไม่ `router.refresh()` ต่อจาก loop ที่ถูกยกเลิก)

- ☑ AC-47 (FS-40, กฎข้อ 45) unit Vitest — **ล้มบน develop** ก่อน: `src/fs-35-flash-allocation-race.test.ts` (a) `FLASH_*` สองครั้งใน mount เดียว → `applyPromotions` 2 ครั้ง + refresh 2 ครั้ง,
  `PROMOTION_ENDED` สองครั้ง → 1 ครั้ง (ผ่านบน develop — ล็อกพฤติกรรมเดิม); `src/fs-38-cart-reprice-retry.test.ts` (b) unmount ระหว่างที่ `applyPromotions` รอ → ไม่อ่าน allocation/ไม่จำ/ไม่ refresh,
  unmount ระหว่างรอ `getCartFlashAllocations` → ไม่จำ/ไม่ refresh (review #682), allocation key เปลี่ยนหรือเป็น null ระหว่างรอ retry → `applyPromotions` ไม่ถูกเรียกจาก loop เดิม และ refresh 1 ครั้ง; e2e `flash-sale-fs13` ลบ collection "FS-13 <run>" ใน `afterAll` (Medusa soft delete — `GET /admin/collections?id=` ไม่มีแล้ว);
  e2e เดิมที่อ้างหน้า PDP/cart/checkout ของ flash ผ่าน (รายการใน `docs/evidence/r52/FS-40-tests.txt`)

### Follow-up รอบ 54: FS-41 — ป้าย `flash-card-sold-out` สี muted (owner 2026-12-01; builder เขียน spec ส่วนนี้)
ที่มา: backlog รอบ 52 (คำถาม owner) — ป้ายบนการ์ดยังสีแดงขณะที่ `flash-sold-out` ของ PDP เป็นสี muted แล้ว (กฎข้อ 42d); owner ตัดสิน 2026-12-01 ให้เหมือน PDP

46. (**r74 เลิกใช้ — ป้ายถูกเอาออกในกฎข้อ 56 (FS-N4)**) (FS-41 — storefront; ต่อกฎข้อ 21c, 38d, 42d) ป้าย `flash-card-sold-out` บนการ์ดสินค้า (PLP/`/store`/ค้นหา/หน้าแรก — `CardFlashView`) เป็นป้ายสถานะ (ยังซื้อได้ราคาปกติ)
    → สีตัวอักษร `text-muted-foreground` ของ theme แบบเดียวกับ `flash-sold-out` ของ PDP ไม่ใช่ `text-destructive`; ข้อความ ("สิทธิ์ราคาพิเศษหมดแล้ว"), ตำแหน่ง, testid, พื้น `bg-muted`,
    ขนาดตัวอักษรและ padding คงเดิม; `flash-card-sold-out` ไม่อยู่ในข้อยกเว้น `text-destructive` ของ spec 09 กฎ 74c แล้ว (static check `sfui-21-consistency.unit` กันกลับเป็นสีแดง)

- ☑ AC-48 (**r74 แทนด้วย AC-603 — FS-N4 ลบไฟล์ e2e นี้และเอา `flash-card-sold-out` ออกจาก `sfui-21-consistency.unit`**) (FS-41, กฎข้อ 46) e2e ใหม่ `e2e/fs-41-card-sold-out-muted.spec.ts` — **ล้มบน develop** ก่อน: แคมเปญ `total_cap: 1` ขายครบ → การ์ดใน collection ของสินค้ามี `flash-card-sold-out`
  ข้อความ = `FLASH_CARD_SOLD_OUT_TEXT` อักษรไทย, computed `color` ≠ สีของ element ทดสอบ `text-destructive` และ = `text-muted-foreground` (วิธีเดียวกับ AC-44 (d));
  `e2e/sfui-21-consistency.unit.spec.ts` เอา `flash-card-sold-out` ออกจากข้อยกเว้น `text-destructive` (ล้มบน develop); e2e เดิมที่อ้างการ์ดสินค้า/`flash-card-sold-out` ผ่าน
  (รายการใน `docs/evidence/r54/FS-41-tests.txt`)

| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| FS-41 | ☑ #690 — (storefront) ป้าย `flash-card-sold-out` บนการ์ดสี muted เหมือน PDP (กฎข้อ 46) | `modules/products/components/flash-sale/index.tsx`, `e2e/sfui-21-consistency.unit.spec.ts`, e2e ใหม่ `e2e/fs-41-card-sold-out-muted.spec.ts`, `docs/spec/{03,09}`, `docs/ROADMAP.md` | ~1 + ~70 test | AC-48 | FS-37 ☑ #678 | ✓ | — |

## Follow-up รอบ 56: การ์ดแคมเปญ flash บนหน้าแรกแสดงสินค้า (owner 2026-12-02)
Status: accepted (owner 2026-12-02 — ADR-041 accepted, Q-R56-1/2/3 = ก) · FS-42 เริ่มได้หลัง PR เอกสารเปิดรอบ 56 merge · ต่อจากกฎข้อ 46, AC เลขรวมทั้ง repo เริ่ม AC-215
Goal (owner's words): การ์ดแคมเปญ flash บนหน้าแรกแสดง "แถวสินค้า 3–4 ชิ้น" (รูป, ชื่อ, ราคาปกติขีดฆ่า + ราคา flash) และถ้าแคมเปญมีสินค้ามากกว่านั้น
มีลิงก์ "ดูทั้งหมด" ไปหน้ารายการสินค้าที่กรองเฉพาะแคมเปญนั้น
ที่มา: backlog รอบ 48 "การ์ด flash sale แสดงสินค้า" (ROADMAP) · ADR-041 (accepted 2026-12-02)
Out of scope: แอดมินเลือกสินค้าที่จะโชว์เอง (ADR-041 ทาง C), กรองแคมเปญบน `/store` หรือ field ใหม่ใน search index (ทาง D), แปลง rule `ne`/operator อื่น,
หน้ารวมทุกแคมเปญ, การ์ด group buy, ราคา flash ที่อัปเดตเองเมื่อแคมเปญหมดเวลาขณะเปิดหน้าค้าง (กฎข้อ 19 เดิม)

### What Medusa already gives us (รอบ 56)
| Need | Medusa provides | Use as-is / extend / custom |
|------|-----------------|-----|
| promotion ที่ active ของแคมเปญ + target rule | Promotion module `listActivePromotions` (relation `application_method.target_rules`) — ใช้อยู่แล้วใน FS-4 | ใช้ตามที่มี |
| "promotion นี้ครอบสินค้าอะไร" | **ไม่มี** (store ไม่มี route promotion; admin มีแค่ `rule-attribute-options`/`rule-value-options`) | **custom** — route + workflow ใหม่ แปลง rule → ตัวกรอง (ADR-041 A) |
| กรองสินค้าตาม id/collection/category/tag/type/variant, published, sales channel | `query.graph` entity `product` (ตัวกรองเดียวกับ store products route ของ Medusa) | ใช้ตามที่มี |
| ราคา flash ต่อ variant | preview ของ FS-4 (`/store/flash-sales/active?variant_ids=` → Promotion module `computeActions`) | ใช้ตามที่มี — ไม่คำนวณราคาใหม่ (กฎข้อ 2) |
| ข้อมูลการ์ดสินค้า (รูป ชื่อ ราคาปกติตาม region) | `GET /store/products?id[]=` (`listProducts`) | ใช้ตามที่มี |
| หน้ารายการสินค้าแบ่งหน้า + sort + ราคา flash บนการ์ด | starter `PaginatedProducts` (`productsIds`) + `RefinementList` + `getCardFlashPrices` (FS-13) + `CardFlashView` (FS-41) | ใช้ตามที่มี |
| ราคา flash ฝั่ง client บนหน้า static | `CardFlashPricesProvider` (FS-14) | ขยาย — export hook อ่านราคาต่อสินค้า |
| cache ข้อมูลแคตตาล็อก | Next Data Cache `revalidate` 60 (ADR-017) | ใช้ตามที่มี |

### Data model (รอบ 56)
none

### Workflows (รอบ 56)
- `get-flash-sale-products` (อ่านอย่างเดียว ไม่มี compensation) — step `resolve-flash-sale-product-ids`: (1) promotion automatic ที่ active ของ `campaign_id`
  ที่มี `FlashSaleConfig` (นิยามเดียวกับ `listActiveFlashSalesStep` — ไม่มี → `NOT_FOUND`) (2) แปลง target rule ด้วย pure function (กฎข้อ 48)
  (3) `query.graph` product ต่อ promotion ที่แปลงได้ (4) union/กรอง/เรียง/ตัดหน้า — **ห้ามเปลี่ยนชื่อ step/workflow เดิม** (`list-active-flash-sales`, `get-active-flash-sales`)

### API routes (รอบ 56)
- `GET /store/flash-sales/:campaign_id/products?limit=<1–100, default 12>&offset=<≥0, default 0>` — สาธารณะ (อ่านอย่างเดียว, CLAUDE.md ข้อ 5; ต้องมี publishable key ตาม Medusa)
  → 200 `{ product_ids: string[], count: number, limit: number, offset: number }` · 404 `not_found` เมื่อแคมเปญไม่ใช่ flash ที่ active · 400 เมื่อ query ผิด

### Admin UI / Storefront (รอบ 56)
- Admin: none (เพิ่มคำเตือน rule `ne` ใน `docs/guides/admin-promotions.md`)
- Storefront: การ์ด `flash-campaign-card` บนหน้าแรกมีแถวสินค้า + ลิงก์ "ดูทั้งหมด" (FS-44); หน้าใหม่ `/<cc>/flash-sales/<campaign_id>` (FS-43)

### Business rules (รอบ 56)
47. (FS-42 — backend; ADR-041) route `GET /store/flash-sales/:campaign_id/products`:
    (a) แคมเปญ "flash ที่ active" = นิยามเดียวกับ `/active` (มี `FlashSaleConfig` + automatic promotion ที่ active ≥ 1 ตัวในช่วงเวลา — กฎข้อ 1) ไม่ใช่ → 404 `not_found`
        (แคมเปญไม่มีอยู่/หมดเวลา/ยังไม่เริ่ม/ไม่มี config); แคมเปญ `sold_out` ยังตอบ 200 ตามปกติ (สินค้ายังซื้อได้ราคาปกติ — กฎข้อ 38)
    (b) validator zod: `limit` จำนวนเต็ม 1–100 (default 12), `offset` จำนวนเต็ม ≥ 0 (default 0) นอกช่วง → 400; ลงทะเบียนใน `storeFlashSaleMiddlewares` เดิม
    (c) ไม่มี `authenticate` (GET อ่านอย่างเดียว เหมือน `/active`); ไม่คืนข้อมูลอื่นของสินค้า — storefront อ่านรายละเอียดผ่าน `GET /store/products` ของ Medusa
48. (FS-42) การหาสินค้าของแคมเปญ:
    (a) promotion ที่นับ = automatic ที่ active ของแคมเปญ, `type = "standard"`, `application_method.target_type = "items"` (ชุดเดียวกับที่ preview คิดราคา — กฎข้อ 14);
        promotion แบบ `order`/`shipping_methods`/`buyget` ไม่ให้สินค้า
    (b) แปลง target rule (pure function `flashTargetProductFilter(promotion)` ใน `src/lib/flash-sale-products.ts`): operator `in` หรือ `eq` ของ
        `items.product.id`/`items.product_id` → `id`, `items.variant_id` → `variants.id`, `items.product.collection_id` → `collection_id`,
        `items.product.categories.id` → `categories.id`, `items.product.tags.id` → `tags.id`, `items.product.type_id` → `type_id` (ชื่อแบบ dot ในที่นี้เป็นสัญกรณ์ — ตัวกรองจริงของ `query.graph` เป็น nested object เช่น `{ categories: { id: [...] } }`, unit assert ตามรูป nested; ใส่ `status: "published"` ใน filter ด้วยเพื่อให้เพดาน 1000 แถวนับเฉพาะ published)
        — ค่าในหนึ่ง rule = OR, หลาย rule = AND; ไม่มี target rule = ทุกสินค้า
    (c) rule ที่ attribute หรือ operator นอก (b) (เช่น `ne`, `gt`) → promotion นั้น "แปลงไม่ได้" ไม่ให้สินค้า และ `logger.warn` หนึ่งบรรทัดต่อ request ที่มีเฉพาะ id ของ promotion
        (ADR-041 Consequences) — ไม่ error
    (d) สินค้าที่คืน = union ของทุก promotion ที่แปลงได้ (ไม่ซ้ำ) เฉพาะ `status = published` และอยู่ใน sales channel ของ publishable key (`req.publishable_key_context.sales_channel_ids`
        แบบเดียวกับ `/active`) เรียง `created_at` ใหม่ก่อน แล้ว `id` (Q-R56-2 = ก owner 2026-12-02); `count` = จำนวนทั้งหมดหลังกรอง; `query.graph` ไม่เกิน 1000 แถวต่อ promotion
        (เกิน → `logger.warn` และนับเท่าที่อ่าน)
    (e) อ่านด้วย `query.graph` ครั้งเดียวต่อ promotion (เฉพาะ field `id`, `created_at`, `status`, `sales_channels.id`) — ไม่ยิงต่อสินค้า
49. (FS-44 — storefront; แก้ spec 04 กฎข้อ 29a) การ์ด `flash-campaign-card` บนหน้าแรก:
    (a) หน้าแรก (server, ISR เดิม) เรียก `listFlashCampaignProductIds(campaignId, { limit: 4 })` ต่อแคมเปญ flash ที่ active (พร้อมกัน) แล้วดึงรายละเอียดสินค้าทั้งหมด (ของ flash + group buy)
        ด้วย `listProducts` **request เดียว** แบบเดิม; เรียงสินค้าในการ์ดตามลำดับ `product_ids` ของ route (ไม่ใช่ลำดับของ `listProducts`); route ล้ม → ถือว่า 0 ชิ้น
    (b) สินค้า ≥ 1 ชิ้น → `flash-campaign-products` (รายการ) มี `flash-campaign-product` ≤ 4 ชิ้น (`data-product-id`) แต่ละชิ้นเป็นลิงก์ไป `/<cc>/products/<handle>` มีรูป
        (`flash-campaign-product-thumbnail` — `Thumbnail` เดิม `size="square"`), ชื่อ (`product-title`) และราคา: ราคา flash ของ **แคมเปญนี้** (`campaign_id` = id ของการ์ด) →
        `FlashPrice` เดิม (`flash-price` + `flash-original-price` ขีดฆ่า); นอกนั้น (ยังไม่ได้ข้อมูล, request ล้ม, ไม่มีราคา flash, `campaign_id` ของแคมเปญอื่น, แคมเปญ sold out) →
        ราคาปกติ `PreviewPrice` เดิม (`price`) — **ไม่มี** ป้าย `flash-card-sold-out` ต่อชิ้นในการ์ดแคมเปญ (ป้ายระดับแคมเปญพอ — กฎข้อ 52)
        (**r74: กรณีแคมเปญ sold out → กฎข้อ 57 (FS-N5) การ์ดจาง (ยังคลิกได้) + ราคาแฟลช + "สิทธิ์หมดแล้ว" ต่อชิ้น**)
    (c) ราคา flash ดึงฝั่ง client ครั้งเดียวต่อส่วนแคมเปญด้วย `CardFlashPricesProvider` เดิม (variant ของทุกชิ้นในทุกการ์ด flash; no-store — กฎข้อ 4, 19) อ่านผ่าน hook ใหม่
        `useCardFlashPrice(productId)` ที่ export จาก `modules/products/components/flash-sale` — ไม่เพิ่ม request ใหม่ต่อการ์ด
    (d) `count > 4` → ลิงก์ `flash-campaign-view-all` "ดูทั้งหมด" ไป `/<cc>/flash-sales/<campaign_id>`; `count ≤ 4` → ไม่มีลิงก์
    (e) 0 ชิ้น (route 404/ล้ม/แปลงไม่ได้/ไม่มีสินค้า published ใน channel) → การ์ดเหมือนเดิมทุกอย่าง (ชื่อ, banner, นับถอยหลัง, ป้ายสถานะ) ไม่มี `flash-campaign-products`/`flash-campaign-view-all`
    (f) layout: การ์ดที่มีสินค้ากินเต็มแถวของ grid `home-campaigns` (`col-span-full`) — แถวสินค้า 2 คอลัมน์ที่ < `small` (4 ชิ้น = 2×2) และ 4 คอลัมน์ที่ ≥ `small`;
        ชื่อยาวตัดบรรทัดในช่อง ไม่ดันการ์ดล้นจอ (375px ไม่มี scroll แนวนอน); การ์ด 0 ชิ้นคงขนาดเดิม; การ์ด group buy ไม่เปลี่ยน
    (g) component ใหม่ใช้ class ของ theme เดิม (spec 09) ไม่เพิ่ม dependency; ข้อความไทยตรงในโค้ด (ADR-014)
50. (FS-43 — storefront) หน้า "ดูทั้งหมด" `/<cc>/flash-sales/<campaign_id>` (`app/[countryCode]/(main)/flash-sales/[campaignId]/page.tsx`):
    (a) หัวหน้า: ชื่อแคมเปญ `flash-campaign-page-title` (h1), `banner_text` (หรือข้อความ default เดียวกับการ์ด), นับถอยหลัง `flash-campaign-page-countdown` (`Countdown` เดิม เมื่อ `show_countdown`)
        และป้ายสถานะตามกฎข้อ 52 — ข้อมูลแคมเปญจาก `listActiveFlashCampaigns()` เดิม (หา id)
    (b) รายการ: `RefinementList` (sort, `hideOptionsPicker`) + `PaginatedProducts` เดิมโดยส่ง `productsIds` = `product_ids` จาก `listFlashCampaignProductIds(id, { limit: 100 })`
        (เพดาน 100 เท่าหน้า collection — ADR-041) → การ์ด `products-list` 12 ชิ้นต่อหน้า, `product-pagination`, ราคา flash/ป้าย `flash-card-sold-out` ตาม FS-13/FS-41 (**r74: ป้าย → กฎข้อ 57 (FS-N5) ราคาแฟลชจาง + ข้อความต่อชิ้น**)
    (c) แคมเปญไม่ active (ไม่อยู่ใน `listActiveFlashCampaigns` หรือ route 404) → `flash-campaign-page-ended` "แคมเปญนี้สิ้นสุดแล้ว" + ลิงก์ `flash-campaign-page-store-link` ไป `/<cc>/store`
        (HTTP 200, `robots: noindex`) ไม่มี `products-list`
    (d) แคมเปญ active แต่ 0 ชิ้น → `flash-campaign-page-empty` + ลิงก์ `flash-campaign-page-store-link` และ**ห้ามเรียก** `PaginatedProducts` ด้วย `productsIds` ว่าง
        (ตัวกรอง `id` ว่างทำให้ได้สินค้าทั้งร้าน)
    (e) `metadata.title` = `<ชื่อแคมเปญ> | <STORE_NAME>`; ไม่เพิ่มใน sitemap; เพิ่ม path `src/app/[[]countryCode]/(main)/flash-sales/**` ใน `THAI_UI_FILES` ของ ESLint
51. (FS-43, FS-44) ความสด: `listFlashCampaignProductIds` ใน `lib/data/flash-sales.ts` ใช้ `next.revalidate = CATALOG_REVALIDATE_SECONDS` (ADR-017, กฎข้อ 22) — แถวสินค้าบนการ์ด/หน้า
    "ดูทั้งหมด" อาจค้าง ≤ 90 วินาทีหลังแก้ promotion (ยอมรับเหมือน `sold_out` ของการ์ด — spec 04 กฎข้อ 29a); ราคา flash บนการ์ดอ่านสด (no-store) ตามเดิม
52. (**r74 เลิกใช้ — Q-R74-5 owner 2026-12-25: ลบป้ายระดับแคมเปญทั้งสองตามกฎข้อ 57d (FS-N5)**) (FS-44 + FS-43 — Q-R56-3 = ก owner 2026-12-02; ต่อกฎข้อ 38d, 46) ป้ายระดับแคมเปญเมื่อ `sold_out=true` บนการ์ดหน้าแรก (`flash-campaign-sold-out` — testid ใหม่ FS-44 เพิ่ม; บน develop ป้ายเป็น `<p>` ไม่มี testid ใน `flash-campaign-card.tsx`) และหัวหน้า "ดูทั้งหมด"
    (`flash-campaign-page-sold-out`) = `FLASH_CARD_SOLD_OUT_TEXT` ("สิทธิ์ราคาพิเศษหมดแล้ว") สี `text-muted-foreground` — แทน "สินค้าหมดแล้ว" สี `text-destructive` เดิมของการ์ด
    (สินค้ายังซื้อได้ราคาปกติ); "เหลือ N ชิ้น" คงเดิม

### Acceptance criteria (รอบ 56)
- ☑ AC-215 (FS-42 #712, กฎข้อ 48b–c) unit `flashTargetProductFilter`: ตาราง ≥ 12 กรณี — `in` และ `eq` ของทั้ง 7 attribute ได้ตัวกรองที่ระบุ; สอง rule → AND ทั้งสอง key;
  ไม่มี target rule → `{}` (ทุกสินค้า); `ne`, `gt`, attribute ไม่รู้จัก (`items.quantity`), `target_type = "order"`, `type = "buyget"` → `null` (แปลงไม่ได้)
- ☑ AC-216 (FS-42 #712, กฎข้อ 47–48d) integration http `integration-tests/http/fs-42-flash-sale-products.spec.ts` (ข้อมูลสร้างใน `beforeEach`): แคมเปญ F (config + promotion
  automatic rule `items.product.collection_id in [C]`) โดย C มีสินค้า published ใน channel ของ key 6 ชิ้น + draft 1 + published นอก channel 1 และสินค้า published นอก C 1
  (a) `?limit=4` → 200 `count = 6`, `product_ids` 4 ตัว เรียง `created_at` ใหม่ก่อน ไม่มี draft/นอก channel/นอก C; `?limit=4&offset=4` → 2 ตัวที่เหลือ
  (b) เพิ่ม promotion ที่สองของ F `items.product.id in [P_นอกC, P_ในC]` → `count = 7` ไม่มี id ซ้ำ
  (c) F `units_sold >= total_cap` (sold out) → 200 ผลเดิม
  (d) 404 `not_found`: id ที่ไม่มี, แคมเปญที่ `ends_at` ผ่านแล้ว, แคมเปญที่ไม่มี `FlashSaleConfig`; 400: `limit=0`, `limit=101`, `offset=-1`
  (e) ไม่มี header `Authorization` ก็ได้ 200 (มีแค่ publishable key)
- ☑ AC-217 (FS-42 #712, กฎข้อ 48 — ตรงกับ Medusa) integration ไฟล์เดียวกัน: สำหรับแต่ละ attribute ทั้ง 7 แบบ สร้างแคมเปญที่ rule ครอบสินค้า X แต่ไม่ครอบ Y แล้วยืนยันว่า
  X อยู่ใน `product_ids` ⇔ `GET /store/flash-sales/active?region_id&variant_ids=<variant ของ X,Y>` ได้ `flash_price` ไม่ null และ `campaign_id = F` (Y ไม่อยู่ทั้งสองทาง);
  แคมเปญที่ promotion มี rule `items.product.collection_id ne [C]` → 200 `product_ids = []`, `count = 0` และ logger.warn ถูกเรียกพร้อม id ของ promotion (spy)
- ☑ AC-218 (FS-43 #719, กฎข้อ 50a–b, 51) e2e `e2e/fs-43-flash-campaign-page.spec.ts`: แคมเปญ F ครอบ collection ที่มี 14 สินค้า (สร้างผ่าน admin API, ลบใน `afterAll` — กฎข้อ 23b)
  When เปิด `/th/flash-sales/<F>` Then `flash-campaign-page-title` = ชื่อ F, `products-list` มี 12 การ์ด, `product-pagination` มี; หน้า 2 (`?page=2`) มี 2 การ์ด;
  การ์ดมี `flash-price` < ค่าใน `flash-original-price` (ตัวเลข); สินค้านอก F ไม่อยู่ในหน้า; ข้อความหัวหน้ามีอักษรไทย; `flash-campaign-page-countdown` มีรูป `\d+:\d{2}:\d{2}`
- ☑ AC-219 (FS-43 #719, กฎข้อ 50c–d, 52) e2e ไฟล์เดียวกัน: (a) `/th/flash-sales/<id ที่ไม่มี>` และแคมเปญที่หมดเวลา → `flash-campaign-page-ended` อักษรไทย, `flash-campaign-page-store-link`
  href ลงท้าย `/th/store`, ไม่มี `products-list`, response 200 และมี `<meta name="robots" content*="noindex">`; (b) แคมเปญ active ที่ rule `ne` (0 ชิ้น) → `flash-campaign-page-empty`
  และไม่มี `products-list` (พิสูจน์ว่าไม่ได้แสดงสินค้าทั้งร้าน); (c) แคมเปญ `total_cap: 1` ขายครบ (helper ของ FS-41) → `flash-campaign-page-sold-out` = `FLASH_CARD_SOLD_OUT_TEXT`
  computed `color` = `text-muted-foreground` (วิธีเดียวกับ AC-48 ของ FS-41) และการ์ดมี `flash-card-sold-out`
  (**r74: FS-N4 ตัดบรรทัดที่อ้าง `flash-card-sold-out`; FS-N5 แทนทั้งข้อ (c) ด้วย AC-605 (2) — ไม่มี `flash-campaign-page-sold-out`, การ์ดราคาแฟลชจาง + `flash-campaign-item-quota-full`**)
- ☑ AC-220 (FS-44 #729, กฎข้อ 49a–f) e2e `e2e/fs-44-flash-campaign-card.spec.ts` (reload ได้ภายใน 90 วินาที — ISR หน้าแรก): แคมเปญ F1 ครอบ 5 สินค้า, F2 ครอบ 1 สินค้า,
  F3 rule `ne` (0 ชิ้น) When เปิด `/th` Then (a) การ์ด F1 มี `flash-campaign-product` 4 ชิ้นเรียงตาม `product_ids` ของ route (อ่านจาก API ใน test), แต่ละชิ้นมี `img` ใน
  `flash-campaign-product-thumbnail`, `product-title` ไม่ว่าง, href ลงท้าย `/products/<handle>` และ (รอ client) `flash-price` + `flash-original-price` ที่ computed
  `text-decoration-line` มี `line-through` และตัวเลข flash < ปกติ; `flash-campaign-view-all` href ลงท้าย `/th/flash-sales/<F1>` และคลิกแล้วเห็น `flash-campaign-page-title`
  (b) การ์ด F2 มี 1 ชิ้นและไม่มี `flash-campaign-view-all` (c) การ์ด F3 ไม่มี `flash-campaign-products`/`flash-campaign-view-all` แต่ยังมีชื่อและ `flash-campaign-countdown`
  (d) 1280px: 4 ชิ้นของ F1 มี `top` เท่ากัน และความกว้างการ์ด F1 = ความกว้างของ `home-campaigns` ul; 375px: ชิ้นที่ 1–2 `top` เท่ากัน ชิ้นที่ 3 ต่ำกว่า, `scrollWidth ≤ 375`
  และกล่องของทุกชิ้นอยู่ในกล่องของการ์ด
- ☑ AC-221 (FS-44 #729, กฎข้อ 49b, 52) e2e ไฟล์เดียวกัน: แคมเปญ `total_cap: 1` ขายครบ → การ์ดบนหน้าแรกมี `flash-campaign-sold-out` = `FLASH_CARD_SOLD_OUT_TEXT` สี `text-muted-foreground`
  (≠ สีของ element ทดสอบ `text-destructive`), ชิ้นสินค้ามี `price` ไม่มี `flash-price` และไม่มี `flash-card-sold-out` ภายในการ์ด
  (**r74: FS-N4 ตัดการตรวจ `flash-card-sold-out` ออกจาก e2e — static ใน AC-602 (4); FS-N5 แทนทั้งข้อด้วย AC-605 (1) — ไม่มี `flash-campaign-sold-out`, ชิ้นสินค้ามี `flash-price` จาง + `flash-campaign-item-quota-full`**)
- ☑ AC-222 (**r74: กรณี sold out ของ `campaignCardPrice` เปลี่ยนตามกฎข้อ 57b — AC-604 (2)**) (FS-44 #729, กฎข้อ 49b–d) unit Vitest `src/fs-44-flash-campaign-card.test.ts` — **ล้มบน develop** ก่อน: helper pure ใน `lib/util/flash-sale.ts`
  (a) `campaignCardPrice(cardFlash, campaignId)` คืนราคา flash เฉพาะเมื่อ `campaign_id` ตรง, `{ sold_out: true }`/ไม่มีข้อมูล/แคมเปญอื่น → `null` (ราคาปกติ)
  (b) `showFlashViewAll(count)` = `count > FLASH_CAMPAIGN_CARD_LIMIT` (4 → false, 5 → true, 0 → false)
  (c) `orderByIds(products, ids)` เรียงตาม ids และตัดสินค้าที่ `listProducts` ไม่คืน
- ☑ AC-223 (FS-43 #719, FS-44 #729 — ไม่ถอยหลัง) e2e เดิมที่อ้างหน้าแรก/การ์ดแคมเปญ/การ์ดสินค้า flash ผ่าน: `e2e/group-buy-home-campaigns.spec.ts` (AC-48 ของ spec 04),
  `e2e/fs-41-card-sold-out-muted.spec.ts`, `e2e/flash-sale-fs14.spec.ts` (rail หน้าแรก — FS-17 ไม่มีไฟล์ของตัวเอง) และ static `sfui-*` ที่ตรวจรายการ testid/สี (รายการไฟล์ใน `docs/evidence/r56/<TASK>-tests.txt`)

### Non-functional (รอบ 56)
- route อ่านอย่างเดียว ไม่มี lock/idempotency; ภาระ = 1 `listActivePromotions` + config + `query.graph` ≤ 1000 แถวต่อ promotion — หน้าแรกเรียก ≤ 1 ครั้งต่อแคมเปญต่อ 60 วินาทีต่อประเทศ (ISR)
- หน้า "ดูทั้งหมด" dynamic (searchParams) เหมือน collection แต่ fetch ids ใช้ Data Cache 60 วินาที
- ไม่เพิ่ม infra/cache/queue; log warn ไม่มี PII (id ของ promotion เท่านั้น)

### Test plan (รอบ 56)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit (backend jest) | `apps/backend/src/lib/__tests__/flash-sale-products.unit.spec.ts` (ตาม convention ของ test `flash-sale-preview` เดิม) | AC-215 |
| integration http | `apps/backend/integration-tests/http/fs-42-flash-sale-products.spec.ts` | AC-216, AC-217 |
| unit (Vitest) | `apps/storefront/src/fs-44-flash-campaign-card.test.ts` | AC-222 |
| e2e | `apps/storefront/e2e/fs-43-flash-campaign-page.spec.ts` | AC-218, AC-219 |
| e2e | `apps/storefront/e2e/fs-44-flash-campaign-card.spec.ts` | AC-220, AC-221 |
| e2e เดิม | ดู AC-223 | AC-223 |

### Tasks (รอบ 56)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| FS-42 | ☑ #712 — (backend) route `GET /store/flash-sales/:campaign_id/products` + workflow `get-flash-sale-products` + mapper pure (กฎข้อ 47–48) + คำเตือน rule `ne` ใน guide | `src/lib/flash-sale-products.ts` (+ unit), `src/workflows/flash-sale/get-flash-sale-products.ts`, `src/api/store/flash-sales/[campaign_id]/products/route.ts`, `src/api/store/flash-sales/{validators,middlewares}.ts`, `integration-tests/http/fs-42-flash-sale-products.spec.ts`, `docs/guides/admin-promotions.md` | ~220 + ~300 test | AC-215, AC-216, AC-217 | PR เอกสาร R56 (spec + ADR-041 accepted) | — | — |
| FS-43 | ☑ #719 — (storefront) หน้า "ดูทั้งหมด" `/<cc>/flash-sales/<id>` + `listFlashCampaignProductIds` (กฎข้อ 50, 51, 52 ส่วนหน้า) | `src/lib/data/flash-sales.ts`, `src/app/[countryCode]/(main)/flash-sales/[campaignId]/page.tsx`, `src/modules/store/templates/flash-campaign.tsx`, `eslint.config.mjs`, e2e ใหม่ `e2e/fs-43-flash-campaign-page.spec.ts` | ~160 + ~200 test | AC-218, AC-219, AC-223 | FS-42 | ✓ | `lib/data/flash-sales.ts` กับ FS-44; การ์ดสินค้า (`product-preview`/`CardFlashView`) ที่ CORE-109 แตะ — ถ้าชน FS-43 sync ตามหลัง |
| FS-44 | ☑ #729 — (storefront) การ์ดหน้าแรกแสดงแถวสินค้า ≤ 4 + "ดูทั้งหมด" + ป้าย sold out ระดับแคมเปญ (กฎข้อ 49, 51, 52 ส่วนการ์ด) + แก้ถ้อยคำ spec 04 กฎข้อ 29a | `src/modules/home/components/campaigns/{index,flash-campaign-card}.tsx`, ใหม่ `.../campaigns/flash-campaign-products.tsx`, `src/app/[countryCode]/(main)/page.tsx`, `src/lib/util/flash-sale.ts`, `src/modules/products/components/flash-sale/index.tsx` (export `useCardFlashPrice`), `src/fs-44-flash-campaign-card.test.ts`, e2e ใหม่ `e2e/fs-44-flash-campaign-card.spec.ts`, `e2e/support/sfui-baseline.json` (ถ้า static รายการ testid ต้องการ), `docs/spec/04-group-buying.md` | ~200 + ~250 test | AC-220, AC-221, AC-222, AC-223 | FS-42; **merge หลัง FS-43** (e2e AC-220 a คลิกไปหน้า FS-43) | ✓ | `lib/data/flash-sales.ts` กับ FS-43 (FS-44 ใช้ฟังก์ชันที่ FS-43 เพิ่ม — sync develop หลัง FS-43 merge); `flash-sale/index.tsx` (`CardFlashView`) กับ CORE-109 (spec 01 กฎข้อ 170 — owner 2026-12-02 แยก task ทำได้ทันที; FS-44 sync ตามหลังถ้าชน) |
| R56-close | ☑ #732 — ปิดรอบ: ติ๊ก AC/แถว, ROADMAP, ย้ายตารางไป history | `docs/spec/03-flash-sale.md`, `docs/ROADMAP.md`, `docs/roadmap/history.md` | เอกสาร | — | ทุกตัวข้างบน | — | — |

ลำดับ: FS-42 → (FS-43 ∥ FS-44 build พร้อมกันได้; FS-44 ใช้ `listFlashCampaignProductIds` — ถ้า FS-43 ยังไม่ merge ให้ FS-44 เพิ่มฟังก์ชันเดียวกันแบบเดียวกันแล้วตัวที่ merge ทีหลัง sync เก็บตัวเดียว)
→ merge FS-43 ก่อน FS-44 · ขนานกับงานอื่นของรอบ 56 (owner 2026-12-02 — กลุ่มชำระเงินนำ) · CORE-109 (spec 01) ทำได้ทันที FS-43/FS-44 ที่ชนไฟล์ sync ตามหลัง · ก่อน push ทั้งสองรัน e2e ทุก spec ที่อ้างหน้าแรก/การ์ดสินค้า (AC-223) · FS-43/FS-44 ผ่าน qa (มี `REPORT.md` ใน `docs/evidence/r56/<TASK>/`)

### Open questions (รอบ 56)
- ~~Q-R56-1 ยอมรับ ADR-041 ไหม (หาสินค้าจาก target rule `in`/`eq` ใน backend; แคมเปญที่ใช้ `ne` ไม่มีแถวสินค้า; หน้า "ดูทั้งหมด" ใหม่ใช้ `PaginatedProducts` เพดาน 100 ชิ้น)~~
  **ตัดสินแล้ว = ก ยอมรับ (owner 2026-12-02)** — ADR-041 accepted (ทาง A + หน้า (i)); FS-42 เริ่มได้หลัง PR เอกสารเปิดรอบ 56 merge
- ~~Q-R56-2 ลำดับสินค้าบนการ์ด/หน้า "ดูทั้งหมด" (default ของหน้า): ก = ใหม่ก่อน (`created_at`) · ข = ราคา flash ต่ำก่อน · ค = ชื่อ ก–ฮ~~
  **ตัดสินแล้ว = ก ใหม่ก่อน (`created_at`) (owner 2026-12-02)** — กฎข้อ 48d
- ~~Q-R56-3 ป้าย sold out ระดับแคมเปญบนการ์ด ("สินค้าหมดแล้ว" สีแดงตอนนี้) เปลี่ยนเป็น "สิทธิ์ราคาพิเศษหมดแล้ว" สี muted เหมือน PDP/การ์ดสินค้า (กฎข้อ 38d, 46) ไหม~~
  **ตัดสินแล้ว = ก เปลี่ยน (owner 2026-12-02)** — "สิทธิ์ราคาพิเศษหมดแล้ว" สี `text-muted-foreground` ตามกฎข้อ 52, AC-219 c, AC-221
- (planner ตัดสินเอง — owner แก้ได้) "3–4 ชิ้น" = แสดงสูงสุด 4 ชิ้น; มือถือ 2×2, จอ ≥ `small` แถวเดียว 4 ชิ้น; การ์ดที่มีสินค้ากินเต็มแถว (กฎข้อ 49f)

## Follow-up รอบ 59 — สินค้าที่อยู่ทั้ง flash และ group buy บนหน้าแรก (FS-45 ✕ — owner ไม่แก้)
Status: **✕ owner 2026-12-08 Q-R59-2 = ไม่แก้** (ค — ราคาทั้งสองการ์ดถูกตามจริง; ไม่มีกฎ/AC/task — เลขกฎข้อ 53 ยังว่างไว้ใช้รอบถัดไป) · ที่มา: qa #729 (`docs/evidence/r56/FS-44/REPORT.md:27`)
· **(r74) owner 2026-12-25 เปลี่ยนคำตัดสิน: แก้แล้ว** — การ์ดกลุ่มบนหน้าแรก**ถูกซ่อนทั้งใบ**เมื่อสินค้าอยู่ในแฟลชเซล (Q-R74-1 = ค) → spec 04 กฎ 67 (GB-N14)
Goal (owner's words): การ์ด group buy หน้าแรกแสดง ฿900 ขณะการ์ด flash แสดง ฿800 ของสินค้าเดียวกัน — ลูกค้าเห็นไม่สอดคล้อง

### ข้อเท็จจริง (ณ `7a03a758`)
- การ์ด group buy (`apps/storefront/src/modules/home/components/campaigns/group-campaign-card.tsx:22-23`) = `getProductPrice(...).cheapestPrice.calculated_price_number` (ราคา variant/price list
  — **ไม่รวม** automatic promotion ของ flash) หักส่วนลดกลุ่ม (`groupDiscountedAmount`) → ฿1,000 −10% = ฿900 พร้อมขีดฆ่า ฿1,000
- การ์ด flash แสดงราคาหลัง flash (−20% = ฿800) — FS-44
- ราคาที่จ่ายจริง**ถูกทั้งคู่**: ซื้อปกติได้ flash ฿800; เข้าร่วมกลุ่ม promotion `GB-*` เป็น code → flash หลุดตามกฎข้อ 6c (exclusivity) ได้ ฿900 —
  ช่วงที่ flash ถูกกว่า การซื้อกลุ่มจึงแพงกว่าซื้อปกติ

### คำตัดสิน
- ตัวเลือกที่เสนอ: ก คงราคา + การ์ดกลุ่มบอกว่าแฟลชเซลถูกกว่า · ข ซ่อนการ์ดกลุ่มระหว่าง flash · **ค ไม่แก้ (owner เลือก)** · ง เปลี่ยนกติกาเงิน
- ผล: ทั้งสองการ์ดคงตามเดิม; ถ้าไม่ต้องการให้ลูกค้าเห็นสองราคา admin เลี่ยงตั้งสินค้าเดียวกันในแคมเปญ flash และ group buy ที่ช่วงเวลาซ้อนกัน (ไม่มี guard ในระบบ)

## Follow-up รอบ 61 — FS-N1 flaky `flash-sale-fs14.spec.ts:203` (AC-20 375px) (owner อนุมัติรอบ 61 กลุ่ม A 2026-12-14)
Status: done (ปิดรอบ 61 2026-12-14 — FS-N1 ☑ #829 ใน train #832) · accepted — owner 2026-12-14 Q-R61-1 = (ก) แก้หน้า `/store` ให้คงราคา flash + แก้ test · ตรวจบน develop `969c53b8` · ใช้เลขกฎข้อ 53 (ว่างจากรอบ 59) · AC-364–365
Goal (owner's words — ผ่าน session หลัก): แก้ flaky `e2e/flash-sale-fs14.spec.ts:203` (CI #819) — หาสาเหตุจริงจากโค้ด ถ้าเป็นบั๊กของหน้าให้ระบุ
Out of scope: ลำดับผลค้นหาของ backend (tie ของคะแนน), flaky ตัวอื่นใน backlog

### สิ่งที่พบจากโค้ด (planner — ยังไม่ได้เห็น log/trace ของ #819 เพราะ planner ไม่มี `gh`)
- test (`e2e/flash-sale-fs14.spec.ts:209-228`) รอ `flash-original-price` ของการ์ด X visible แล้วค่อย `x.evaluate(...)` ซึ่งใช้
  `el.querySelector('[data-testid="flash-price"]')!` — comment บรรทัด 215 สมมติว่า "ไม่มี element = ล้มเพราะ toBeVisible ด้านบนแล้ว" แต่ evaluate เป็นการ resolve locator **ครั้งใหม่**
  ถ้าราคา flash หายไประหว่างสองจังหวะ evaluate จะ throw `TypeError` (null) ไม่ใช่ล้มที่ assertion ของ overflow
- หน้า `/store` (`modules/store/components/store-hits/index.tsx:129-156` `useHitFlashPrices`) — **ราคา flash หายชั่วคราวได้จริง (พฤติกรรมของหน้า ลูกค้าเห็น)**: เมื่อชุด hit เปลี่ยน
  (`idsKey = productIds.join(",")` — รวมถึงแค่**สลับลำดับ** X,Y → Y,X หรือ hit ใหม่ที่มีสินค้าเดิมอยู่) input ของ `useCardFlashPrices` เป็น `NO_HITS` ทันที → `useCardFlashPrices`
  (`products/components/flash-sale/index.tsx:133`) คืน `NO_PRICES` → **ทุกการ์ดกลับเป็นราคาปกติ** จนกว่า `listVariantIdsByProduct` ของชุดใหม่ตอบ; จากนั้นระหว่างรอ
  `getActiveFlashSales` ของชุดใหม่ `useCardFlashPrices` คืน `prices` ของ request **ก่อนหน้า** (state ไม่ถูกล้างเมื่อ key เปลี่ยน — `:115-133`) → ลำดับจริงคือ
  ราคา flash → ปกติ → ราคาของชุดเก่า → ราคาของชุดใหม่ และถ้าสลับชุดเร็ว (A[X,Z] → B[X,Y] → C[X,Z]) Z อาจได้ราคาของ A ในช่วงนั้น (review #824)
  (ตั้งใจของ FS-18 กฎข้อ 23c คือ "ไม่ส่งชุด variant เก่า" — ไม่ได้ต้องการให้ราคาที่รู้แล้วหาย)
- test เองบันทึกว่าผลค้นหาของ `/store` render ใหม่และสลับตำแหน่งการ์ดได้ (comment `:214`; CORE-75 `docs/evidence/core/CORE-75-tests.txt:74` "fs14 375px race การ์ด re-render")
- `/search` และ PLP render ราคา flash ฝั่ง server (`search/page.tsx` ใช้ `getCardFlashPrices`) — ไม่มีกลไกนี้ จึงคาดว่า step ที่ล้มคือ "/store"
- **ต้องยืนยันก่อนแก้** (ขั้นแรกของ FS-N1): error จริงของ #819 จาก `gh run view <run> --log-failed` และ HTML report ใน artifact `e2e-evidence-<shard>` (เก็บ 14 วัน — หมดราว 2026-12-27);
  ตรงกับ `TypeError`/`Cannot read properties of null` ใน step "/store" → ทำตามกฎข้อ 53 + 53a; **ไม่ตรง → หยุดและรายงาน planner ก่อนแก้ test** (ห้ามแก้แบบเดา — กฎข้อ 53 ของหน้ายังทำตามคำตัดสิน owner)

### What Medusa already gives us (รอบ 61)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคา flash บนการ์ด `/store` | — (ของเรา: FS-14/FS-18 `useHitFlashPrices` + `useCardFlashPrices`) | extend hook เดิม |

### Data model / Workflows / API routes / Admin UI
none

### Business rules (รอบ 61)
53. (FS-N1 — owner 2026-12-14 Q-R61-1 = ก) `/store` ระหว่างรอข้อมูล flash ของชุด hit ใหม่: สินค้าที่อยู่ทั้งในชุดก่อนหน้าและชุดใหม่คงราคา flash (หรือป้าย sold out) ที่ได้ล่าสุด; สินค้าที่เพิ่งเข้ามาแสดงราคาปกติ
    จนข้อมูลมา; เมื่อข้อมูลชุดใหม่มา → ใช้ข้อมูลชุดใหม่ทั้งหมด (สินค้าที่ไม่อยู่ใน flash แล้ว → ราคาปกติ); ชุดใหม่ว่าง → ไม่มีราคา flash · กฎข้อ 23c คงเดิม (ไม่ยิงด้วยชุด variant เก่า,
    ยิง 1 ครั้งต่อชุดใหม่) · ราคาที่ `StoreHits` ส่งให้การ์ด**กรองด้วย id ของชุด hit ปัจจุบันเสมอทั้งสองช่วง** — (1) ระหว่างรอ `listVariantIdsByProduct` และ (2) หลังได้ variant ของชุดใหม่แต่
    `getActiveFlashSales` ยังไม่ตอบ (ช่วงที่ `useCardFlashPrices` คืน `prices` ของ request ก่อน — `flash-sale/index.tsx:115-133`); ค่าที่คงไว้ = **ราคาที่การ์ดแสดงอยู่จริงในชุดก่อนหน้า** ∩ id ของชุดปัจจุบัน
    (ไม่ใช่ `prices` ดิบของ request ล่าสุดที่ตอบ) → สินค้าที่ไม่อยู่ในชุดก่อนหน้าไม่ได้ราคาของชุดที่เก่ากว่า (เคส A → B → C ของ AC-364)
    · ไม่มี state/abstraction ใหม่นอก `store-hits/index.tsx` (ถ้าต้องแก้ `useCardFlashPrices` ให้คงผลต่อผู้ใช้อื่น — rail หน้าแรก/การ์ดแคมเปญ — เท่าเดิม และระบุใน PR)
    - 53a test 375px วัดใน `expect(...).toPass` / `expect.poll`: element ราคาไม่มี ณ จังหวะวัด = ผลวัดที่ไม่ผ่าน (retry) ไม่ใช่ `TypeError`; ลบ non-null assertion และ comment ที่สมมติผิด

### Acceptance criteria (รอบ 61)
- ☑ #829 AC-364 (FS-N1, กฎข้อ 53) unit Vitest ใหม่ `src/fs-n1-store-hits-flash-keep.test.tsx` (render `StoreHits` ของจริง, mock `useHits`/`useInstantSearch`/`useSearchSettled`,
  `listVariantIdsByProduct`, `getActiveFlashSales` แบบ promise ที่ test ปล่อยเอง): ชุด [X, Y] ได้ราคา flash ของ X แล้ว → rerender เป็น [Y, X] ขณะ action ยังไม่ตอบ → การ์ด X ยังมี `flash-price` "฿800";
  rerender เป็น [X, Z] → X คง `flash-price`, Z แสดง `price`; ปล่อยข้อมูลชุดใหม่ที่ไม่มี X ใน flash → X ไม่มี `flash-price`; ชุดว่าง → ไม่มี `flash-price`; `getActiveFlashSales` ถูกเรียกด้วย variant
  ของชุดล่าสุดเท่านั้น (กฎข้อ 23c); ลำดับเร็ว A[X,Z] (Z ใน flash) → B[X,Y] (ปล่อย `listVariantIdsByProduct` ของ B แต่ค้าง `getActiveFlashSales` ของ B) → C[X,Z] → ระหว่างที่ action ของ C ยังค้าง
  การ์ด Z **ไม่มี** `flash-price` (ไม่ได้ราคาของ A) และ X คงราคา — **ล้มบน develop** ก่อน
- ☑ #829 AC-365 (FS-N1, กฎข้อ 53a) e2e `e2e/flash-sale-fs14.spec.ts`: test 375px ไม่มี `!` บน `querySelector` และการวัดอยู่ใน retry; รัน `--repeat-each=20` บน prod build ในเครื่องผ่าน 20/20
  (บันทึกใน `docs/evidence/flash-sale/FS-N1-tests.txt`) และ AC-25 (`:285`) ยังได้ request ข้อมูล flash 1 ครั้งต่อชุดใหม่

### Test plan (รอบ 61)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| ยืนยันสาเหตุ | log + HTML report ของ #819 (บันทึกใน PR body + `FS-N1-tests.txt`) | — |
| unit Vitest | ใหม่ `src/fs-n1-store-hits-flash-keep.test.tsx` | AC-364 |
| e2e | `e2e/flash-sale-fs14.spec.ts` (+ regression: spec ที่อ้าง `/store`/`store-search-input` — grep `e2e/`) | AC-365 |

### Tasks (รอบ 61)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| FS-N1 | ☑ #829 ยืนยันสาเหตุจาก #819 → `/store` คงราคา flash ของสินค้าที่ยังอยู่ระหว่างรอชุดใหม่ (กฎข้อ 53) + test วัดแบบ retry (กฎข้อ 53a) | `apps/storefront/src/modules/store/components/store-hits/index.tsx`, `src/modules/products/components/flash-sale/index.tsx` (เฉพาะถ้าต้องแก้ `useCardFlashPrices` ตามกฎข้อ 53 — ผู้ใช้อื่นต้องได้ผลเท่าเดิม), ใหม่ `src/fs-n1-store-hits-flash-keep.test.tsx`, `e2e/flash-sale-fs14.spec.ts` | ~40 + ~180 test | AC-364, AC-365 | PR เอกสารรอบ 61 | ✓ qa ดูการ์ด `/store` 375/1280 ขณะค้นซ้ำ/พิมพ์ต่อ (หน้าเปลี่ยนพฤติกรรม) |

∥ ทุก task ของรอบ 61 · ไม่มี task อื่นแตะ `store-hits/index.tsx`/`flash-sale-fs14.spec.ts`

### Open questions (รอบ 61)
none — ~~Q-R61-1~~ = (ก) owner 2026-12-14 (คำถามเดิมด้านล่าง)
- ~~**Q-R61-1**~~ (block FS-N1) กลไกที่พบ: ราคา flash บนการ์ด `/store` หายเป็นราคาปกติชั่วคราวทุกครั้งที่ชุดผลค้นหาเปลี่ยน (แม้แค่สลับลำดับ) — ลูกค้าเห็นการกระพริบ; ทำให้ test 375px ล้มแบบ `TypeError`:
  (ก) **[แนะนำ]** แก้หน้า (คงราคาของสินค้าที่ยังอยู่ — กฎข้อ 53) + แก้ test (53a) — ปิดทั้งการกระพริบที่ลูกค้าเห็นและ flaky;
  (ข) แก้ test อย่างเดียว (53a) — คงการกระพริบไว้ (เดิมเป็นแบบนี้ตั้งแต่ FS-18)
  — builder ยืนยันสาเหตุจาก log/trace ของ #819 ได้ก่อน owner ตอบ (ไม่ block ขั้นยืนยัน)

## Follow-up รอบ 62 — FS-N2 server action flash ล้มระหว่างค้นใหม่ใน `/store` (owner อนุมัติ 2026-12-15 — backlog "ปิดรอบ 61")
Status: done (ปิดรอบ 62 2026-12-15 — FS-N2 ☑ #839 ใน train #840; เอกสาร #835) · ตรวจบน develop `0fc0b9dc` · กฎข้อ 54 · AC-371–372 · ไม่มี ADR ใหม่
Goal (owner's words — ผ่าน session หลัก 2026-12-15): FS-N2 (qa #829 O-1) server action flash ล้มระหว่างค้นใหม่ใน `/store` → `pageerror "Failed to fetch"` — กำหนดพฤติกรรมที่ถูก
(ไม่มี unhandled rejection, การ์ดคงราคาตามกฎข้อ 53 หรือราคาปกติ — ตัดสินพร้อมเหตุผล) + hygiene ในไฟล์เดียวกัน
Out of scope: warning `react-hooks/refs` ใน `StoreHits` (อ่าน `settled.current` ตอน render — แก้ต้องเปลี่ยนกลไก skeleton ตอนเปลี่ยนหน้าของ CORE-15 ไม่ใช่ hygiene — คงใน backlog);
ลองยิงซ้ำอัตโนมัติเมื่อล้ม (ชุด hit ถัดไปยิงใหม่เองตามกฎข้อ 23c); `/search`, PLP, หน้าแรก (render ราคา flash ฝั่ง server)

### สิ่งที่พบจากโค้ด (planner — develop `0fc0b9dc`)
- `useHitFlashPrices` (`modules/store/components/store-hits/index.tsx:155-184`) เรียก `listVariantIdsByProduct(...).then(async …)` ไม่มี `.catch` — ทั้งสอง (`lib/data/products.ts:106`,
  `lib/data/flash-sales.ts:31`) เป็น server action (`"use server"`) ที่ catch error ฝั่ง server แล้ว (`.catch(() => ({}))` / `.catch(() => null)` — backend ล่ม = ไม่มีราคา flash → ราคาปกติ)
  แต่ **การเรียก action จาก browser** ล้มเองได้ (network, request ถูก abort — `TypeError: Failed to fetch`) → promise reject ไม่มีผู้รับ → `pageerror` และ state ค้าง `fresh: null`
  → การ์ดแสดงค่าที่คงไว้ (`kept`) ไปจนชุด hit เปลี่ยนอีกครั้ง
- `useEffect` deps `[regionId, key]` แต่ใช้ `idsKey` ในตัว → warning `react-hooks/exhaustive-deps` ที่ `:184` (re-review #829)
- `kept` ข้ามการเปลี่ยน `regionId` (`pick` ไม่ดู region — review #829): **คงไว้ไม่แก้** — `regionId` มาจาก `countryCode` ของ URL (`store/templates/index.tsx:45`) และการเปลี่ยนประเทศ
  เปลี่ยน segment `[countryCode]` ซึ่ง App Router mount subtree ใหม่ → state ของ hook เริ่มใหม่ จึงไม่มีทางที่ `regionId` เปลี่ยนโดย state เดิมยังอยู่ (builder ยืนยันด้วยการอ่าน
  `app/[countryCode]/(main)/store/page.tsx` — ถ้าพบทางที่ `regionId` เปลี่ยนโดยไม่ remount ให้หยุดและรายงาน planner)

### What Medusa already gives us (รอบ 62)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคา flash บนการ์ด `/store` | — (ของเรา: `useHitFlashPrices` — FS-14/FS-18/FS-N1) | extend hook เดิม (เพิ่มทางล้ม) |

### Data model / Workflows / API routes / Admin UI
none

### Business rules (รอบ 62)
54. (FS-N2 — ต่อกฎข้อ 23c, 53) `/store` การเรียก server action ข้อมูล flash ของชุด hit (`listVariantIdsByProduct`, `getActiveFlashSales`) **reject ฝั่ง browser**:
    - 54a ไม่มี unhandled rejection (ไม่มี `pageerror`/`unhandledrejection`) — ทั้งของชุดปัจจุบันและของชุดที่ถูกแทนแล้ว (`alive = false`)
    - 54b ชุดปัจจุบัน → ถือว่า "ไม่มีราคา flash" เหมือน backend ล่ม: `fresh = NO_PRICES` → **ทุกการ์ดแสดงราคาปกติ** (รวมการ์ดที่คงราคาไว้ตามกฎข้อ 53) จนกว่าชุด hit เปลี่ยน
      (ยิงใหม่ตามกฎข้อ 23c) — เหตุผล: (1) เท่ากับผลเมื่อ backend ล่มที่ action catch ไว้แล้ว (หน้าแสดงแบบเดียวไม่ว่าล้มที่ชั้นไหน) (2) ราคาที่คงไว้เป็นค่าชั่วคราวระหว่างรอ (กฎข้อ 53) —
      เมื่อรู้ว่าจะไม่ได้ข้อมูล การคงไว้ไม่มีกำหนดจะค้างราคา flash ที่ยืนยันไม่ได้ (เช่นแคมเปญหมดแล้ว — qa #829 O-2) (3) ราคาจริงตัดสินที่ backend ตอน checkout เสมอ การแสดงราคาปกติจึงไม่ทำให้ลูกค้าจ่ายผิด
      แต่ราคา flash ที่ค้างทำให้ลูกค้าคาดราคาผิดได้
    - 54c ชุดที่ถูกแทนแล้ว reject → ไม่แตะ state (กฎข้อ 23c/53 เดิม)
    - 54d ไม่ log ฝั่ง browser (ไม่มีข้อมูลที่ต้องแจ้ง; error ฝั่ง server log ที่ action เดิม); ไม่มี state/abstraction ใหม่นอก `store-hits/index.tsx`; deps ของ `useEffect` รวม `idsKey` (ไม่มี warning `react-hooks/exhaustive-deps` ในไฟล์)
      โดยจำนวนครั้งที่ยิงต่อชุดเท่าเดิม (AC-25)

### Acceptance criteria (รอบ 62)
- ☑ #839 AC-371 (FS-N2, กฎข้อ 54) unit Vitest ใหม่ `apps/storefront/src/fs-n2-store-hits-action-error.test.tsx` (แบบ `fs-n1-store-hits-flash-keep.test.tsx` — render `StoreHits` ของจริง, deferred ที่ test resolve/reject เอง;
  ดัก `unhandledrejection`/`process.on("unhandledRejection")` แล้ว assert ว่าว่างหลัง flush) — **ล้มบน develop** ก่อน:
  (1) ชุด [X, Y] ได้ราคา flash ของ X → ชุด [X, Z] → `listVariantIdsByProduct` ของชุดใหม่ reject `TypeError("Failed to fetch")` → ไม่มี unhandled rejection, การ์ด X และ Z แสดง `price` ไม่มี `flash-price`,
  `getActiveFlashSales` ไม่ถูกเรียกด้วย variant ของชุดใหม่; (2) แบบเดียวกันแต่ `listVariantIdsByProduct` resolve แล้ว `getActiveFlashSales` reject → ผลเดียวกัน;
  (3) ชุด A ค้าง → เปลี่ยนเป็นชุด B → reject ของ A → ไม่มี unhandled rejection และ state ของ B ไม่เปลี่ยน (X คงราคาตามกฎข้อ 53 จนข้อมูลของ B มา);
  (4) `fs-n1-store-hits-flash-keep.test.tsx` (AC-364) ผ่าน**โดยไม่แก้**;
  (5) `pnpm --filter storefront exec eslint src/modules/store/components/store-hits/index.tsx` ไม่มี `react-hooks/exhaustive-deps`
- ☑ #839 AC-372 (FS-N2, กฎข้อ 54a/54b) e2e ใหม่ `apps/storefront/e2e/fs-n2-store-action-error.spec.ts` (ข้อมูล flash สร้างเองแบบ `e2e/flash-sale-fs14.spec.ts`; 1280px): เปิด `/th/store` จนการ์ดสินค้า flash แสดง `flash-price`
  → `page.route` ให้ POST ที่มี header `next-action` ถูก `abort("failed")` → พิมพ์คำค้นใหม่ใน `store-search-input` ที่ได้ชุด hit ใหม่ที่ยังมีสินค้านั้น → ไม่มี `pageerror` ตลอด test (ล้มบน develop:
  `Failed to fetch`), `products-list` แสดง และการ์ดนั้นแสดง `price` ไม่มี `flash-price` (`expect.poll`); `e2e/flash-sale-fs14.spec.ts` เดิมผ่าน

### Test plan (รอบ 62)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest + eslint | ใหม่ `src/fs-n2-store-hits-action-error.test.tsx` (+ เดิม `fs-n1-store-hits-flash-keep.test.tsx`) | AC-371 |
| e2e | ใหม่ `e2e/fs-n2-store-action-error.spec.ts` (+ regression: spec ที่อ้าง `/store`/`store-search-input` — grep `e2e/`) | AC-372 |

### Tasks (รอบ 62)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| FS-N2 | ☑ #839 `/store` action ข้อมูล flash reject → ไม่มี unhandled rejection + ราคาปกติ (กฎข้อ 54) + deps `idsKey` | `apps/storefront/src/modules/store/components/store-hits/index.tsx`, ใหม่ `src/fs-n2-store-hits-action-error.test.tsx`, ใหม่ `e2e/fs-n2-store-action-error.spec.ts` | ~15 + ~220 test | AC-371, AC-372 | PR เอกสารรอบ 62 | ✓ qa (การ์ด `/store` 375/1280 ขณะ action ล้ม — หน้าเปลี่ยนพฤติกรรม; evidence `docs/evidence/flash-sale/FS-N2/`) |

∥ LINE-N9/N10/N11 (spec 11 รอบ 62) · ไม่มี task อื่นของรอบ 62 แตะ `store-hits/index.tsx`/`e2e/flash-sale-fs14.spec.ts`

### Open questions (รอบ 62)
none — กฎข้อ 54b (ราคาปกติเมื่อ action ล้ม) planner ตัดสินพร้อมเหตุผล; owner เปลี่ยนเป็น "คงราคาตามกฎข้อ 53" ได้ก่อน merge (แก้แค่ 54b + AC-371 (1)(2) + AC-372)

## Follow-up r74 — FS-N3 สัญญาณ "ข้อมูลแฟลชพร้อม" ของการ์ด + ราคาแฟลชในสินค้าที่เกี่ยวข้อง (owner 2026-12-25 — ฐานของราคาซื้อแบบกลุ่มบนการ์ด spec 04 r74)
Status: done (☑ FS-N3 #1086 — ปิด r74 2026-12-26; เอกสาร #1085, #1088) · ตรวจบน develop `a594972b` · กฎข้อ 55 · AC-590–591 · ไม่มี ADR ใหม่
Goal (owner's words — ผ่าน session หลัก): สินค้าที่อยู่ในแฟลชเซลแสดงแบบแฟลชเซลอย่างเดียว ~~(รวมตอนสิทธิ์หมด)~~ ห้ามมีราคาแฟลชคู่ป้ายซื้อแบบกลุ่ม
**(คำตัดสินที่สอง owner 2026-12-25 หลังดูภาพ qa #1086: แฟลชชนะเฉพาะตอนที่ยังมีราคาแฟลชให้ซื้อ — สิทธิ์หมดแล้วการ์ดแสดงราคาปกติเฉยๆ และแสดงป้ายซื้อแบบกลุ่มได้ → กฎข้อ 55b, 56)**;
หน้า static ตัดสินฝั่ง client; สินค้าที่เกี่ยวข้องยังไม่ส่งข้อมูลแฟลชให้การ์ด → ใช้ `CardFlashPricesProvider` + `liveFlash` แบบ `product-rail` ก่อน
Out of scope: ป้าย/ราคาซื้อแบบกลุ่ม (spec 04 กฎ 65–68) · เปลี่ยนวิธีคิดราคาแฟลช/ยอดเงินจริง · ราคาแฟลชที่อัปเดตเองเมื่อหน้าเปิดค้าง (กฎข้อ 19 เดิม)

### สิ่งที่พบจากโค้ด (`a594972b`, path ใต้ `apps/storefront/src/`)
- `useCardFlashPrices` (`modules/products/components/flash-sale/index.tsx:111-134`) คืน `{}` ทั้งตอนยังไม่ตอบ, ตอนไม่มีแฟลช และ `getActiveFlashSales` ไม่มี `.catch` (action reject ฝั่ง browser
  → unhandled rejection แบบที่ FS-N2 แก้ใน `/store`) — **แยก "ยังไม่รู้/ล้ม" กับ "ไม่มีแฟลช" ไม่ได้**
- `getActiveFlashSales` (`lib/data/flash-sales.ts:31-53`) แบ่งยิงทีละ ≤ 24 variant; ชุดที่ล้ม `.catch(() => null)` แล้ว `mergeActiveFlashSales` (`lib/util/flash-sale.ts:329`) รวมเฉพาะชุดที่สำเร็จ
  → **ล้มบางชุด = สินค้าในชุดนั้นดูเหมือนไม่มีแฟลช**; ล้มทุกชุด → `null` ซึ่งเท่ากับผลของ `variantIds` ว่าง
- `getCardFlashPrices` (`lib/data/flash-card-prices.ts:12`) ฝั่ง server ของ PLP/`/search` ส่งต่อ `{}` เมื่อ API ล้ม
- `listVariantIdsByProduct` (`lib/data/products.ts:106-129`) `.catch(() => ({}))` → ใน `/store` (`store-hits/index.tsx:168`) ล้ม = "ไม่พบสินค้า" = ไม่มีแฟลช
- `RelatedProducts` (`modules/products/components/related-products/index.tsx:61-65`) render `ProductPreview` โดยไม่ส่ง `flashPrice`/`liveFlash` → **การ์ดสินค้าที่เกี่ยวข้องไม่เคยแสดงราคาแฟลช**; หน้า PDP เป็น static (`force-static`, revalidate 60)

### What Medusa already gives us (r74 — FS-N3)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคาแฟลชต่อ variant | ของเรา: FS-4 `/store/flash-sales/active` (Promotion module `computeActions`) | use as-is — ไม่คำนวณใหม่ |
| ราคาแฟลชฝั่ง client บนหน้า static | ของเรา: `CardFlashPricesProvider` (FS-14) | extend — เพิ่มสถานะ `ready` |
| สินค้าที่เกี่ยวข้อง | starter `RelatedProducts` (`GET /store/products` ของ Medusa) | extend — ห่อด้วย Provider + `liveFlash` |

### Data model / Workflows / API routes (backend) / Admin UI
none (storefront เท่านั้น — ไม่แก้ backend ตามกติกา owner ข้อ 1)

### Business rules (r74 — FS-N3)
55. (FS-N3) การ์ดรู้ว่า "ข้อมูลแฟลชพร้อม" หรือไม่ (ใช้โดย spec 04 กฎ 65–68):
    (a) server action ใหม่ `getActiveFlashSalesForCards(regionId, variantIds): Promise<{ data: ActiveFlashSales | null; complete: boolean }>` ใน `lib/data/flash-sales.ts` — แบ่งชุดแบบเดียวกับ
        `getActiveFlashSales` (ใช้ส่วนภายในร่วมกัน); `complete = true` เฉพาะเมื่อ**ทุกชุดสำเร็จ**; `variantIds` ว่าง → `{ data: null, complete: true }` โดยไม่ยิง;
        `getActiveFlashSales` เดิมคืนผลเท่าเดิมทุกกรณี (ล้มบางชุด → ข้อมูลส่วนที่สำเร็จ, ล้มทุกชุด → `null`) — PDP/cart/`/store` ที่ใช้อยู่ไม่เปลี่ยน
    (b) type `CardFlashState = { ready: boolean; prices: Record<string, CardFlash> }` + pure helper **`flashPriceAbsent(state, productId)`** ใน `lib/util/flash-sale.ts`
        = `state.ready && (entry === undefined || "sold_out" in entry)` โดย `entry = state.prices[productId]` — "ยืนยันว่า**ไม่มีราคาแฟลชให้ซื้อ**" ใช้ helper นี้ที่เดียว (ยกเว้น `/store` ตามข้อ f);
        **`{ sold_out: true }` นับว่าไม่มีราคาแฟลช** (คำตัดสินที่สองของ owner 2026-12-25: แฟลชชนะเฉพาะตอนที่ยังมีราคาแฟลชให้ซื้อ — แทนถ้อยคำเดิม "`{ sold_out: true }` นับว่ามีแฟลช");
        entry สิทธิ์หมด**ยังอยู่** (FS-N5 กฎข้อ 57a เพิ่ม `price` ให้การ์ดแคมเปญใช้) จึงห้ามแทน helper ด้วย `!(productId in state.prices)` หรือ `!entry`
        — **เปลี่ยนชื่อจาก `flashConfirmedAbsent` (ร่างเดิม) เป็น `flashPriceAbsent`**: เหตุผล — นิยามใหม่ตอบ true ทั้งที่สินค้ายังอยู่ในแคมเปญแฟลช (sold out) ชื่อเดิม "ยืนยันว่าไม่มีแฟลช"
        จึงสื่อผิดและชวนให้ผู้เรียก (spec 04 กฎ 65–68) เข้าใจว่าสินค้าไม่อยู่ในแฟลชเลย; ชื่อใหม่บอกสิ่งที่ตัดสินจริง (ราคาแฟลชที่ซื้อได้) · ต้นทุนเปลี่ยนชื่อ ≈ 0 เพราะ helper มีอยู่ใน PR #1086 ที่ยังไม่ merge
        และผู้เรียกอื่นยังไม่ได้สร้าง (GB-N12..N15) — ไม่คง alias ชื่อเดิม
    (c) ฝั่ง server: `getCardFlashPrices` คืน `CardFlashState` (`ready = complete` ของข้อ a) — PLP (`PaginatedProducts`) และ `/search` ส่ง `prices[p.id]` ให้ `flashPrice` เหมือนเดิม (หน้าตาไม่เปลี่ยน);
        `ready` ถูกส่งต่อเป็น prop `flashReady` ของ `ProductPreview` ใน GB-N12 (spec 04 กฎ 65e–f — ไม่ส่ง = false) — FS-N3 ยังไม่ต้องส่ง
    (d) ฝั่ง client: `useCardFlashPrices` คืน `CardFlashState` — `ready = true` เฉพาะเมื่อ response ของ key ปัจจุบันตอบแล้วและ `complete`; ยังไม่ตอบ, `complete = false` หรือ action **reject**
        (`.catch` — ไม่มี unhandled rejection เหมือนกฎข้อ 54a) → `ready = false` (ราคาที่ได้จากชุดที่สำเร็จยังแสดงได้ตามเดิม); key `{}` (ไม่มีสินค้า) → `{ ready: true, prices: {} }` ไม่ยิง;
        ไม่คืน `prices` ของ key ก่อนหน้า; `CardFlashPricesContext` เก็บ `CardFlashState`, `useCardFlashPrice(productId)` คืนค่าเดิม และอ่าน `ready` ผ่าน `useCardFlashState().ready` (เดิมเพิ่ม `useCardFlashReady()` — ลบใน FS-N9 กฎ 61);
        `CardFlashPrice`/`CampaignCardFlashPrice`/rail หน้าแรก/การ์ดแคมเปญแสดงผลเท่าเดิม
    (e) `RelatedProducts` ห่อ `<ul>` ด้วย `CardFlashPricesProvider` (variant ของทุกสินค้าในรายการ — request เดียวต่อหน้า) และส่ง `liveFlash` ให้ทุก `ProductPreview` (แบบ `product-rail/index.tsx:41-58`)
        → การ์ดแสดง `flash-price` + `flash-original-price` ตาม FS-13; สินค้าที่แคมเปญ sold out → ราคาปกติ (`CardFlashView` ใน FS-N3 ยังแสดงป้าย `flash-card-sold-out`
        ตามเดิม — FS-N4 เอาออกทุกการ์ดพร้อมกันตามกฎข้อ 56; FS-N3 ไม่ assert ป้ายนี้และ**ไฟล์ e2e ของ FS-N3 ห้ามมีสตริง testid นี้**); `<ul>` เพิ่ม testid `related-products`
    (f) `/store` (ใช้โดย GB-N15 spec 04 กฎ 68 — FS-N3 ไม่แตะ `store-hits`): สินค้า P ของชุด hit ปัจจุบัน "ยืนยันว่าไม่มีราคาแฟลช" เมื่อ (1) ข้อมูลของชุดนี้มาแล้ว: `listVariantIdsByProduct` **สำเร็จ**
        (ล้มต้องแยกจาก "ไม่พบสินค้า" — เปลี่ยนเป็นคืน `null` เมื่อล้ม; ผู้ใช้มีที่เดียวคือ `store-hits`), P อยู่ใน key ของผลนั้น, `getActiveFlashSalesForCards` `complete` และ P **ไม่มีราคาแฟลช**ใน `prices`
        (ไม่มี key หรือ `{ sold_out: true }` — นิยามเดียวกับข้อ b; ใช้ `flashPriceAbsent({ ready: true, prices }, P)` กับผลของชุดนั้น);
        หรือ (2) ระหว่างรอชุดใหม่ (กฎข้อ 53) P อยู่ทั้งชุดก่อนและชุดนี้ และชุดก่อน**ยืนยันแล้ว**ว่าไม่มีราคาแฟลช (นิยามข้อ b — คงสถานะแบบเดียวกับที่คงราคา — กันป้ายกระพริบ);
        action reject / `complete = false` / `listVariantIdsByProduct` ล้ม → ไม่มีสินค้าใดยืนยัน (กฎข้อ 54b เดิม: ราคาปกติ) · กฎข้อ 23c, 53, 54 คงเดิม (ยิง 1 ครั้งต่อชุด)

### Acceptance criteria (r74 — FS-N3)
- ☑ AC-590 (FS-N3, กฎ 55 a–d) unit Vitest ใหม่ `apps/storefront/src/fs-n3-card-flash-ready.test.tsx` — **ล้มบน develop** ก่อน:
  (1) `getActiveFlashSalesForCards` (mock `sdk.client.fetch`): 30 variant (2 ชุด) สำเร็จทั้งสอง → `complete: true`; ชุดที่ 2 reject → `complete: false` และ `data` มี variant ของชุดแรก; `[]` → ไม่เรียก fetch, `complete: true`;
      `getActiveFlashSales` ด้วย input เดียวกันคืนผลเท่าบน develop (ล้มบางชุด → ข้อมูลส่วนที่สำเร็จ, ล้มทุกชุด → `null`)
  (2) `getCardFlashPrices`: `ready` = `complete` ทั้งสองกรณี
  (3) render `CardFlashPricesProvider` ของจริง (mock action เป็น deferred) + consumer ที่อ่าน `useCardFlashReady()`/`useCardFlashPrice()` (ตั้งแต่ FS-N9 อ่าน `ready` ผ่าน `useCardFlashState()` — กฎ 61): ก่อน resolve → `false`; resolve `complete: true` → `true`;
      `complete: false` → `false`; reject `TypeError("Failed to fetch")` → `false` และไม่มี unhandled rejection; `variantIdsByProduct = {}` → `true` โดยไม่เรียก action
  (4) `flashPriceAbsent`: ไม่ ready → false; ready + มีราคา → false; ready + `{ sold_out: true }` → **true** (นิยามใหม่ — กฎ 55b); ready + ไม่มี key → true;
      ไม่ ready + `{ sold_out: true }` → false; module ไม่ export ชื่อ `flashConfirmedAbsent`
- ☑ AC-591 (FS-N3, กฎ 55e) e2e ใหม่ `apps/storefront/e2e/fs-n3-related-flash.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "FS-N3" }`; สินค้า A, B ใน collection ใหม่ของ test + แคมเปญแฟลชครอบ B
  สร้างผ่าน admin API แบบ `flash-sale-fs14.spec.ts`, ลบใน `afterAll`; A และ B มี product tag ใหม่ของ test ตัวเดียวกันด้วย เพราะ `RelatedProducts` กรอง `collection_id` + `tag_id`
  (`related-products/index.tsx:26-33` — `tags = []` ส่ง `tag_id: []`) และ step แรกยืนยันว่า `related-products` มีการ์ด B ก่อน assert ราคา): เปิด PDP ของ A ที่ 1280 → ใน `related-products` การ์ด B มี `flash-price` ตัวเลข < `flash-original-price` (`expect.poll`);
  แคมเปญ `total_cap: 1` ขายครบ (helper ของ FS-41) → การ์ด B มี `price` และ `getByTestId("flash-price")` = 0 (`expect.poll`) ·
  **ไฟล์นี้ห้ามมีสตริง `"flash-card-sold-out"` เลย** (review #1088 — FS-N4 ใส่ testid นี้ใน `EXCEPTIONS` ของ AC-5 ซึ่งล้มเมื่อมีไฟล์ใน `e2e/` อ้าง แม้เป็น `toHaveCount(0)`): ตัด `toHaveCount(0)` และ
  `toHaveText(FLASH_CARD_SOLD_OUT_TEXT)` ของป้ายนี้ออก, เปลี่ยน title ของ step ที่มีสตริงนี้ (`:97` ใน #1086) และลบ import `FLASH_CARD_SOLD_OUT_TEXT` ที่ไม่ใช้แล้ว; ถ้าต้องการยืนยันว่า "ไม่มีอะไรของแฟลช" ในการ์ด ใช้ `card.locator('[data-testid^="flash-"]')` = 0 ภายใน `product-wrapper` —
  ใช้ได้เฉพาะสถานะที่ไม่ควรมีแฟลชเลย (ระหว่าง FS-N3 การ์ด B ตอนสิทธิ์หมดยังมีป้ายจาก `CardFlashView` จึงตรวจแบบ prefix ไม่ได้ — FS-N4 AC-603 ตรวจแบบ prefix ที่ `related-products` แทน) · e2e เดิมผ่าน: `flash-sale-fs13`, `flash-sale-fs14`, `flash-sale-fs16`, `fs-41-card-sold-out-muted`,
  `fs-43-flash-campaign-page`, `fs-44-flash-campaign-card`, `fs-n2-store-action-error`, `core-109-flash-label-one-line`; unit เดิมที่ mock `getCardFlashPrices` (`src/sfui-n9-search-page-parallel.test.ts`) ปรับตาม type ใหม่แล้วผ่าน

### Non-functional (r74 — FS-N3)
- request เท่าเดิมบนทุกหน้า (PLP/search/rail/การ์ดแคมเปญ) + **1 server action ต่อ PDP** (สินค้าที่เกี่ยวข้อง, no-store ตามกฎข้อ 4) — ภาระเท่ากับ rail หน้าแรกหนึ่ง rail
- ไม่เพิ่ม infra/cache; ไม่ log ฝั่ง browser (กฎข้อ 54d)

### Test plan (r74 — FS-N3)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest | ใหม่ `src/fs-n3-card-flash-ready.test.tsx` (+ ปรับ `src/sfui-n9-search-page-parallel.test.ts`) | AC-590 |
| e2e | ใหม่ `e2e/fs-n3-related-flash.spec.ts` + e2e เดิมตาม AC-591 | AC-591 |

### Tasks (r74 — FS-N3)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| FS-N3 | ☑ #1086 สัญญาณ `ready` ของข้อมูลแฟลชบนการ์ด (server + client) + ราคาแฟลชในสินค้าที่เกี่ยวข้อง (กฎ 55 a–e) | `src/lib/data/flash-sales.ts`, `src/lib/data/flash-card-prices.ts`, `src/lib/util/flash-sale.ts`, `src/modules/products/components/flash-sale/index.tsx`, `src/modules/products/components/related-products/index.tsx`, `src/modules/store/templates/paginated-products.tsx`, `src/app/[countryCode]/(main)/search/page.tsx`, ใหม่ `src/fs-n3-card-flash-ready.test.tsx`, `src/sfui-n9-search-page-parallel.test.ts`, ใหม่ `e2e/fs-n3-related-flash.spec.ts` | ~70 + ~230 test | AC-590–591 | PR เอกสาร r74 | ✓ qa ก่อน/หลัง PDP สินค้าที่เกี่ยวข้อง 390/1280 (`docs/evidence/r74/FS-N3/`) |

ลำดับ: FS-N3 → FS-N4 → FS-N5 → GB-N12 → (GB-N13 ∥ GB-N15) · GB-N14 หลัง FS-N3 ขนานกับสายนี้ (GB-N12 ไม่ต้องรอ GB-N14; GB-N14 ใช้ `ready`/`flashPriceAbsent` ซ่อนการ์ดกลุ่ม) · กฎข้อ 55f ทำใน GB-N15

### Open questions (r74 — FS-N3)
none

## Follow-up r74 — FS-N4 เอาป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" ออกจากการ์ดสินค้า (owner 2026-12-25 คำตัดสินที่สอง)
Status: done (☑ FS-N4 #1090 — ปิด r74 2026-12-26; เอกสาร #1088) · ตรวจบน develop `9179c3e4` · กฎข้อ 56 · AC-602–603 · ไม่มี ADR ใหม่ (ไม่ขัด ADR ที่ accepted — ป้ายมาจาก spec FS-16/FS-33/FS-41 ไม่ใช่ ADR)
Goal (owner's words — ผ่าน session หลัก หลังดูภาพ qa ของ FS-N3 #1086): ป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" บนการ์ด "งงเปล่าๆ ในหน้าที่แสดงผลเฉยๆ แค่กลับมาแสดงราคาปกติก็พอ";
คงข้อความสิทธิ์หมดใน PDP ของสินค้าตัวนั้นเอง (จุดที่ลูกค้ากำลังซื้อ); สิทธิ์หมดแล้วแสดงป้ายซื้อแบบกลุ่มได้ (spec 04 กฎ 65–68 — ราคากลุ่มคิดจากราคาปกติจริง กฎข้อ 7b)
Out of scope: PDP (`flash-sold-out`, กฎข้อ 38b/42) · **การ์ดแคมเปญแฟลชหน้าแรกและหน้า "ดูทั้งหมด" → FS-N5 (กฎข้อ 57, Q-R74-5)** ·
แถบล่างมือถือ/ตะกร้า/checkout · ป้ายซื้อแบบกลุ่ม (spec 04 GB-N12..N15)

### สิ่งที่พบจากโค้ด (`9179c3e4`, path ใต้ `apps/storefront/`)
- ป้ายอยู่ที่เดียว: `CardFlashView` กิ่ง `"sold_out" in flash` (`src/modules/products/components/flash-sale/index.tsx:205-217`) — ผู้ใช้: `ProductPreview` (`flashPrice` server, `CardFlashPrice` client),
  `StoreHits` (`store-hits/index.tsx:103`) → เอากิ่งออกที่เดียวครอบทุกหน้า
- entry `{ sold_out: true }` สร้างที่ `cardFlashPrices` (`src/lib/util/flash-sale.ts:93-99`); ผู้อ่านอื่นคือ `campaignCardPrice` (`:115`) — **คง entry ไว้** เพราะ FS-N5 ใช้แสดงราคาแฟลชแบบจางบนการ์ดแคมเปญ
  และ `flashPriceAbsent` (กฎ 55b) ใช้แยกสิทธิ์หมดอยู่แล้ว
- `FLASH_CARD_SOLD_OUT_TEXT` ยังใช้โดย `flashNoRightsText` (PDP สต็อกหมด) → คงไว้ (ป้ายระดับแคมเปญที่ใช้ constant นี้ด้วยถูกเอาออกใน FS-N5)
- testid อยู่ใน `e2e/support/sfui-baseline.json` และ `e2e/sfui-baseline.unit.spec.ts` บังคับว่าทุก testid ใน baseline ยังพบใน `src/**` เว้นแต่อยู่ใน `EXCEPTIONS` + ไม่มีไฟล์ใน `e2e/` อ้างสตริงนั้น
  (spec 09 AC-5) → ต้องเพิ่ม `EXCEPTIONS` และ e2e ทุกไฟล์ห้ามอ้างสตริง `"flash-card-sold-out"` (รวมการตรวจว่า "ไม่มี")
- e2e/unit ที่อ้าง testid (12 ไฟล์): `e2e/{core-109-flash-label-one-line,flash-sale-fs16,fs-33-pdp-regular-price,fs-41-card-sold-out-muted,fs-43-flash-campaign-page,fs-44-flash-campaign-card}.spec.ts`,
  `e2e/sfui-21-consistency.unit.spec.ts` (comment), `e2e/support/sfui-baseline.json`, `src/{fs-33-pdp-regular-price,fs-44-flash-campaign-card}.test.ts`, `src/lib/util/flash-sale.test.ts`,
  และ `flash-sale/index.tsx` เอง

### What Medusa already gives us (r74 — FS-N4)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคาปกติบนการ์ด | starter `PreviewPrice`/`getProductPrice` (`calculated_price` ของ Medusa) · `/store`: `HitPrice` ของเรา | use as-is — การ์ดใช้ fallback เดิม |
| ข้อมูลแฟลชของการ์ด | ของเรา: `cardFlashPrices` (FS-13/16) | use as-is — เปลี่ยนแค่การแสดงผลของ `CardFlashView` |

### Data model / Workflows / API routes / Admin UI
none (storefront เท่านั้น)

### Business rules (r74 — FS-N4)
56. (FS-N4 — **แทนกฎข้อ 21c, 38d, 46 และ spec 01 กฎข้อ 170**) การ์ดสินค้าทุกที่ (`ProductPreview` ทุกทาง: หมวดหมู่, คอลเลกชัน, `/search`, rail หน้าแรก,
    สินค้าที่เกี่ยวข้อง — และ `StoreHits` ของ `/store`) **ยกเว้นการ์ดแคมเปญแฟลชหน้าแรกและหน้า "ดูทั้งหมด" ของแคมเปญ (กฎข้อ 57 — FS-N5)** ของสินค้าที่ไม่มี variant ใดขายราคาแฟลชได้
    เพราะแคมเปญ `sold_out=true` **แสดงเหมือนสินค้าไม่มีแฟลช** (ราคาปกติ ไม่มีป้าย):
    (a) `CardFlashView` กิ่ง `"sold_out" in flash` → render `fallback` เท่านั้น; ลบ span `flash-card-sold-out`; `cardFlashPrices`, type `CardFlash`, `campaignCardPrice` และ `flashPriceAbsent` **ไม่เปลี่ยน**
        ใน FS-N4 (FS-N5 ขยาย entry); comment/JSDoc ที่อ้าง FS-16 ป้าย sold out ปรับตาม
        — ระหว่าง FS-N4 → FS-N5 หน้า "ดูทั้งหมด" ของแคมเปญที่สิทธิ์หมดแสดงราคาปกติ (ยังไม่ release — ยอมรับ)
    (b) คงเดิม: PDP `flash-sold-out` + ข้อความ `flashNoRightsText` (กฎข้อ 38b, 42), constant `FLASH_CARD_SOLD_OUT_TEXT`/`FLASH_SOLD_OUT_TEXT`, ราคาแฟลชเมื่อยังซื้อได้ (FS-13/14)
    (c) baseline (spec 09 AC-5): `flash-card-sold-out` เข้า `EXCEPTIONS` ของ `e2e/sfui-baseline.unit.spec.ts` (ไม่แก้ไฟล์ baseline) + test ใหม่ในไฟล์เดียวกัน "ค่าใน `EXCEPTIONS` ต้องไม่พบใน `src/**` แล้ว"
        (กันข้อยกเว้นค้างเมื่อ testid กลับมา — ถ้า `radio-button` ยังพบใน `src/**` ให้หยุดแจ้ง planner); comment ใน `sfui-21-consistency.unit.spec.ts` ปรับตาม
    (d) e2e เดิม: ลบ `e2e/fs-41-card-sold-out-muted.spec.ts` และ `e2e/core-109-flash-label-one-line.spec.ts` (สิ่งที่ทดสอบไม่มีแล้ว — AC-48, spec 01 AC-241 ถูกแทนด้วย AC-603);
        `flash-sale-fs16` (c), `fs-33-pdp-regular-price` (b) ส่วนการ์ด → การ์ดมี `price` และ `locator('[data-testid^="flash-"]')` ภายใน `product-wrapper` = 0;
        `fs-43-flash-campaign-page` AC-219 (c) และ `fs-44-flash-campaign-card` (2 จุด) → **ตัดเฉพาะบรรทัดที่อ้างป้ายนี้** (FS-N5 เขียน assertion ของการ์ดแคมเปญใหม่ตามกฎข้อ 57;
        ภายใน `flash-campaign-product` มี testid ขึ้นต้น `flash-` เองจึงใช้ prefix ไม่ได้ — ความไม่มีพิสูจน์ด้วย static ข้อ c); `fs-n3-related-flash` ไม่มีสตริงนี้แล้วตาม AC-591;
        **ไม่มีไฟล์ใน `e2e/` อ้างสตริง testid นี้** (เงื่อนไขของ AC-5) · ส่วน PDP ของ e2e เหล่านั้นคงเดิม
    (e) ป้ายซื้อแบบกลุ่มบนการ์ดของสินค้าที่สิทธิ์แฟลชหมด → spec 04 กฎ 65–68 (ผ่าน `flashPriceAbsent`) — FS-N4 ไม่เพิ่มป้ายกลุ่ม

### Acceptance criteria (r74 — FS-N4)
- ☑ AC-602 (FS-N4, กฎ 56 a–c) unit Vitest ใหม่ `apps/storefront/src/fs-n4-card-sold-out-regular-price.test.tsx` — **ล้มบน develop (หลัง FS-N3)** ก่อน:
  (1) render `CardFlashView` ด้วย entry สิทธิ์หมดของ `cardFlashPrices` (สร้างจากข้อมูลแคมเปญ `sold_out: true`) → HTML เท่ากับ render `fallback` อย่างเดียว; ด้วยราคาแฟลช → `flash-price` เหมือนเดิม
  (2) render `CardFlashPricesProvider` + `ProductPreview` ทาง `liveFlash` ของจริง (action resolve ข้อมูลแคมเปญ sold out, `complete: true`) → HTML ของการ์ดมี `price`, ไม่มี attribute `data-testid` ที่ขึ้นต้น `flash-`
      และไม่มีข้อความ `FLASH_CARD_SOLD_OUT_TEXT`; render `StoreHits` (mock แบบ `fs-n1-store-hits-flash-keep.test.tsx`) ด้วยข้อมูลเดียวกัน → ผลเดียวกัน
  (3) `flashPriceAbsent({ ready: true, prices: cardFlashPrices(<ข้อมูล sold out>, …) }, P)` → true; ไม่ ready → false (ทางข้อมูลจริงของกรณี AC-590 (4))
  (4) static `e2e/sfui-baseline.unit.spec.ts`: `EXCEPTIONS` มี `flash-card-sold-out`; test ใหม่ "ค่าใน `EXCEPTIONS` ไม่พบใน `src/**`" ผ่าน และ **ล้มเมื่อเพิ่ม testid กลับ** (positive control ใน evidence `docs/evidence/r74/FS-N4-tests.txt`);
      ไม่มีไฟล์ใน `e2e/` อ้างสตริงนี้ (test เดิมของ AC-5)
  (5) unit เดิมปรับแล้วผ่าน: `src/fs-33-pdp-regular-price.test.ts` (กรณี `CardFlashView` sold out → ได้ fallback ไม่มีป้าย); `src/fs-44-flash-campaign-card.test.ts`, `src/lib/util/flash-sale.test.ts`,
      `src/fs-n3-card-flash-ready.test.tsx`, `src/fs-37-flash-text-fixes.test.ts` ไม่แก้ (entry/helper ไม่เปลี่ยนใน FS-N4)
- ☑ AC-603 (FS-N4, กฎ 56 a–b, d) e2e ใหม่ `apps/storefront/e2e/fs-n4-card-sold-out-regular-price.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "FS-N4" }`; สินค้า X (แฟลช `total_cap: 1`) และ A
  ใน collection ใหม่ + product tag ใหม่ของ test ตัวเดียวกัน (เงื่อนไข `RelatedProducts` แบบ AC-591), helper `createFlashProduct`/`createFlashCampaign`/`endFlashCampaign` ของ `e2e/support/flash-sale.ts`, ลบใน `afterAll`
  ด้วย `deleteAllThenExpectOk`): **positive control** ก่อนขายครบ → การ์ด X ใน collection มี `flash-price`; `placeOrder` 1 ชิ้นจนครบ → ที่ **390×844 และ 1280×800**: การ์ด X ใน
  `/th/collections/<handle>`, `/th/search?q=<ชื่อร่วม>` และ `related-products` บน PDP ของ A (step แรกยืนยันว่ามีการ์ด X) มี `price` ที่ตัวเลข = ราคาปกติจาก API, `locator('[data-testid^="flash-"]')`
  ภายใน `product-wrapper` ของ X = 0 และ `textContent` ไม่มี `FLASH_CARD_SOLD_OUT_TEXT`; PDP ของ X ยังมี `flash-sold-out` = `flashNoRightsText("sold_out", true)` (กฎข้อ 38b คงเดิม);
  e2e เดิมผ่าน: `flash-sale-fs13`, `flash-sale-fs14`, `flash-sale-fs16`, `fs-33-pdp-regular-price`, `fs-43-flash-campaign-page`, `fs-44-flash-campaign-card`, `fs-n2-store-action-error`, `fs-n3-related-flash`,
  `sfui-21-consistency.unit`, `sfui-baseline.unit` (รายการใน `docs/evidence/r74/FS-N4-tests.txt`)

### Non-functional (r74 — FS-N4)
- request ไม่เปลี่ยน · ไม่เพิ่ม infra/dependency · ลดโค้ด (ตัดป้าย)

### Test plan (r74 — FS-N4)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest + static | ใหม่ `src/fs-n4-card-sold-out-regular-price.test.tsx`, `e2e/sfui-baseline.unit.spec.ts` + unit เดิมตาม AC-602 (5) | AC-602 |
| e2e | ใหม่ `e2e/fs-n4-card-sold-out-regular-price.spec.ts` + e2e เดิมตามกฎ 56d | AC-603 |

qa (ก่อน/หลัง — owner ขอ): ภาพก่อนจาก develop ณ commit ฐานของ task (หลัง FS-N3), ภาพหลังจาก branch; commit ≤ 5 รูปใน `docs/evidence/r74/FS-N4/` (PNG ≤ 300KB, รัน `test:e2e:unit evidence-budget`):
`before-collection-sold-out-390.png` (การ์ดมีป้ายสิทธิ์หมด), `after-collection-sold-out-390.png` (ราคาปกติ), `after-collection-sold-out-1280.png`, `after-related-sold-out-390.png`, `after-pdp-sold-out-390.png` (PDP ยังมีข้อความสิทธิ์หมด);
ภาพที่เกิน (search/related 1280/ก่อน 1280) ส่ง owner ในแชทพร้อมชื่อหน้า/ความกว้าง · กรณี "สิทธิ์หมด + มีแคมเปญกลุ่ม → ป้ายซื้อแบบกลุ่ม" เก็บใน qa ของ GB-N12 (หมวดหมู่/คอลเลกชัน/ค้นหา), GB-N13 (rail/สินค้าที่เกี่ยวข้อง), GB-N14 (การ์ดกลุ่มหน้าแรก), GB-N15 (`/store`) — spec 04 Test plan (r74)

### Tasks (r74 — FS-N4)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| FS-N4 | ☑ #1090 เอาป้าย `flash-card-sold-out` ออกจากการ์ดสินค้า (ยกเว้นการ์ดแคมเปญ/หน้า "ดูทั้งหมด" → FS-N5) (กฎ 56) | `src/modules/products/components/flash-sale/index.tsx`, `product-preview/index.tsx` (comment), ใหม่ `src/fs-n4-card-sold-out-regular-price.test.tsx`, `src/fs-33-pdp-regular-price.test.ts`, `e2e/sfui-baseline.unit.spec.ts`, `e2e/sfui-21-consistency.unit.spec.ts`, e2e เดิมตามกฎ 56d (ลบ 2 ไฟล์), ใหม่ `e2e/fs-n4-card-sold-out-regular-price.spec.ts` | ~−12 โค้ด + ~270 test (+ ลบ ~170 บรรทัด e2e 2 ไฟล์) | AC-602–603 | **FS-N3** (ไฟล์ `flash-sale/index.tsx`, `flashPriceAbsent`, `fs-n3-*`) | ✓ ก่อน/หลัง |

ลำดับ: FS-N3 → FS-N4 → FS-N5 → GB-N12 · GB-N14 ขนานกับ FS-N4/FS-N5 ได้ (test ของ GB สร้างกรณีสิทธิ์หมดจากข้อมูลแคมเปญ ไม่ใช้ literal `{ sold_out: true }` — FS-N5 เพิ่ม `price` ใน entry) ·
ไม่รวมกับ FS-N3: FS-N3 ~300 LOC อยู่แล้ว + FS-N4 ~270 test → เกิน ~400 และ PR #1086 ผ่าน qa แล้ว

### Open questions (r74 — FS-N4)
- ~~**Q-R74-5**~~ **ตอบแล้ว (owner 2026-12-25 หลังคุยหลายรอบ — แทนคำตอบ ก เดิม)**: การ์ดแคมเปญแฟลชหน้าแรกและหน้า "ดูทั้งหมด" ใช้แบบ Shopee — แคมเปญแสดงจนนับถอยหลังจบ,
  เอาป้ายสิทธิ์หมดระดับแคมเปญออก, การ์ดของชิ้นที่สิทธิ์หมดจางทั้งใบแต่ยังคลิกได้ + ราคาแฟลช + "สิทธิ์หมดแล้ว" ต่อชิ้น, ไม่มีป้ายซื้อแบบกลุ่มในบริบทนี้ → กฎข้อ 57 (FS-N5)

## Follow-up r74 — FS-N5 การ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" แบบ Shopee (owner 2026-12-25 — Q-R74-5)
Status: done (☑ FS-N5 #1100 — ปิด r74 2026-12-26) · ตรวจบน develop `9179c3e4` · กฎข้อ 57 · AC-604–605 · ไม่มี ADR ใหม่ (แทนกฎข้อ 49b ส่วน sold out, 52 — มาจาก spec ไม่ใช่ ADR)
Goal (owner's words — ผ่าน session หลัก): การ์ดแคมเปญแฟลชเซลบนหน้าแรกและหน้า "ดูทั้งหมด" ใช้แบบ Shopee — แคมเปญยังแสดงจนนับถอยหลังจบแม้สิทธิ์หมด; เอาป้ายสิทธิ์หมดระดับแคมเปญออก;
สินค้าที่สิทธิ์ราคาพิเศษหมดยังแสดงราคาแฟลช + ราคาเดิมขีดฆ่า พร้อมข้อความ **"สิทธิ์หมดแล้ว"** (owner 2026-12-25 เลือกคำนี้แทน "ราคาพิเศษครบจำนวนแล้ว" — "ขายหมดแล้ว" ชวนคิดว่าสต็อกหมด) บรรทัดเดียว;
**การ์ดของชิ้นนั้นจางทั้งใบ** (รูป ชื่อ ราคา) แต่**ยังคลิกเข้าหน้าสินค้าได้** (ของยังขายราคาปกติ + การเข้าถึง); ในบริบทนี้ห้ามมีป้าย "ซื้อแบบกลุ่ม" (ยังโชว์ราคาแฟลช — กติกาข้อ 2);
PDP แจ้งสิทธิ์หมด (`flash-sold-out`) ตามเดิม
Out of scope: การ์ดสินค้าที่อื่น (FS-N4 กฎข้อ 56 + spec 04 กฎ 65–68) · PDP · backend (ราคาแฟลชของแคมเปญ sold out ยังมาจาก `/store/flash-sales/active` อยู่แล้ว)

### สิ่งที่พบจากโค้ด (`9179c3e4`, path ใต้ `apps/storefront/src/`)
- **แคมเปญ sold out ไม่ถูกซ่อนอยู่แล้ว**: หน้าแรก (`app/[countryCode]/(main)/page.tsx:62-65` → `HomeCampaigns` `campaigns/index.tsx:33,56`) และหน้า "ดูทั้งหมด"
  (`flash-sales/[campaignId]/page.tsx:32-33`) กรองเฉพาะ `ends_at` ไม่กรอง `sold_out` → ข้อ 1 ของ owner ตรงกับโค้ดแล้ว กำหนดเป็นกฎ + AC กันถอย
- ป้ายระดับแคมเปญ: `home/components/campaigns/flash-campaign-card.tsx:40-44` (`flash-campaign-sold-out`) และ `store/templates/flash-campaign.tsx:53-56` (`flash-campaign-page-sold-out`)
  — ทั้งสอง testid **ไม่อยู่ใน** `e2e/support/sfui-baseline.json` (ตรวจแล้ว) → ลบได้โดยไม่ต้องเพิ่ม `EXCEPTIONS` และ e2e อ้างสตริงได้ (ตรวจว่าไม่มี)
- ราคาของชิ้นในการ์ดแคมเปญ: `flash-campaign-products.tsx:37-41` → `CampaignCardFlashPrice` → `campaignCardPrice` (`lib/util/flash-sale.ts:111-119`) คืน null เมื่อ `{ sold_out: true }` → ราคาปกติ
- ราคาแฟลชของแคมเปญ sold out **ยังมาจาก API** (backend ไม่ตัด `flash_price` ตาม cap — `cardFlashPrices` ต้องได้ `flash_price` ก่อนจึงสร้าง `{ sold_out: true }` ได้ — `flashOfferForVariant` `:46`) แต่ entry ทิ้งราคาไป
- `sold_out` เป็นระดับแคมเปญ (`total_cap`) ไม่มีเพดานต่อสินค้า → สิทธิ์หมดเกิดพร้อมกันทุกชิ้นของแคมเปญนั้น
- หน้า "ดูทั้งหมด" ใช้ `PaginatedProducts` → `ProductPreview` ตัวเดียวกับ PLP (`store/templates/flash-campaign.tsx:67-73`, `paginated-products.tsx:86-90`) และ `getCardFlashPrices` ทาง server
  → ต้องมี prop บอกบริบทแคมเปญ ไม่งั้นได้ทั้งราคาปกติ (FS-N4) และป้ายกลุ่ม (GB-N12)
- `FlashPrice` (`flash-sale/index.tsx:223-247`) รับ `className` ของตัวเลขราคาแฟลชอยู่แล้ว (ค่าเริ่ม `text-primary`) — ราคาเดิม `line-through text-muted-foreground`
- contrast: `--muted-foreground: oklch(0.556 0 0)` (`styles/globals.css:199`) บนพื้น `--card`/`--background` `oklch(1 0 0)` ≈ 4.7:1 — ผ่าน 4.5:1 แบบเฉียด จึง**ใส่ opacity ซ้อนบนข้อความไม่ได้**
  (opacity < 1 ทำให้ต่ำกว่า 4.5:1 — WCAG 1.4.3) → จางด้วย opacity ที่รูป + สี token ที่ข้อความ (กฎ 57i)
- ราคาในการ์ดแคมเปญหน้าแรกเป็น client (`CampaignCardFlashPrice` อ่าน context) แต่ `flash-campaign-products.tsx` เป็น server → การจางทั้งการ์ดต้องตัดสินใน client wrapper ต่อชิ้น

### What Medusa already gives us (r74 — FS-N5)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคาแฟลชของแคมเปญที่ sold out | ของเรา: FS-4 `/store/flash-sales/active` (Promotion module `computeActions`) | use as-is — ไม่แก้ backend |
| การ์ด/รายการสินค้า | starter `ProductPreview` + `PaginatedProducts` | extend — prop บริบทแคมเปญ |
| สีจาง / รูปจาง | theme token `text-muted-foreground` + utility `opacity-*` ของ Tailwind (spec 09 กฎ 7 — ห้าม hex) | use as-is |

### Data model / Workflows / API routes / Admin UI
none (storefront เท่านั้น)

### Business rules (r74 — FS-N5)
57. (FS-N5 — Q-R74-5 owner 2026-12-25; **แทนกฎข้อ 49b ส่วน "แคมเปญ sold out → ราคาปกติ", 50b ส่วนป้าย และ 52**) การ์ดแคมเปญแฟลชหน้าแรก (`flash-campaign-card`) และหน้า "ดูทั้งหมด"
    `/<cc>/flash-sales/<campaign_id>`:
    (a) entry สิทธิ์หมดของ `cardFlashPrices` เก็บราคา: `{ sold_out: true; price: FlashVariantPrice }` (variant ที่ `flash_price` ต่ำสุดในแคมเปญที่ sold out); `flashPriceAbsent` ไม่เปลี่ยน
        (entry นี้ยังนับว่าไม่มีราคาแฟลช — กฎ 55b); `CardFlashView` ของการ์ดสินค้าที่อื่นยังได้ `fallback` (กฎ 56a)
    (b) `campaignCardPrice(flash, campaignId)` คืน `{ price, quotaFull: boolean } | null`: ราคาแฟลชของแคมเปญนี้ที่ยังซื้อได้ → `quotaFull: false`; entry สิทธิ์หมดที่ `price.campaign_id = campaignId` → `quotaFull: true`;
        นอกนั้น (ไม่มีข้อมูล, แคมเปญอื่น, ยังไม่ ready) → null = ราคาปกติ (`fallback`) — ข้อจำกัด: สินค้าที่ variant หนึ่งอยู่ในแคมเปญอื่นที่ยังขายได้ entry เป็นราคาของแคมเปญนั้น →
        บนการ์ดของแคมเปญที่หมดแสดงราคาปกติ (เหมือนกฎข้อ 49b เดิม — ยอมรับ); สินค้าที่อยู่ในแคมเปญ sold out **สองแคมเปญ** (A, B) → entry มี `price` ตัวเดียว
        (`flash_price` ต่ำสุด เช่นของ A) → การ์ดของ A แสดงแบบสิทธิ์หมด ส่วนการ์ดของ B แสดงราคาปกติไม่มี "สิทธิ์หมดแล้ว" (ไม่เก็บราคาต่อแคมเปญ — กรณีหายาก ยอมรับ ไม่ over-engineer)
    (c) presentational ใหม่ `CampaignFlashView({ flash, campaignId, fallback })` ใน `products/components/flash-sale/index.tsx` (ผู้ใช้ 2 ที่: `FlashCampaignItem` ใน `home/components/campaigns/flash-campaign-item.tsx` และ `ProductPreview` บริบทแคมเปญ — แก้ถ้อยคำตอนปิด r74–r76: FS-N5 ลบ `CampaignCardFlashPrice` แล้ว review #1100):
        `quotaFull: false` → `FlashPrice` เดิม; `quotaFull: true` → `FlashPrice` ด้วย `className="text-muted-foreground"` (ราคาแฟลช + ราคาเดิมขีดฆ่า — testid เดิม `flash-price`/`flash-original-price`)
        + บรรทัดใต้ราคา `flash-campaign-item-quota-full` = `FLASH_ITEM_QUOTA_FULL_TEXT` = **"สิทธิ์หมดแล้ว"** (owner 2026-12-25; constant ใหม่ใน `lib/util/flash-sale.ts` — ชื่อคงเดิม แก้คำที่นี่ที่เดียว)
        `text-xs leading-5 font-medium text-foreground whitespace-nowrap` บรรทัดเต็ม (`basis-full`) **บรรทัดเดียว**ที่ 320/390/1280px; ข้อความนี้**ไม่จาง** (สีข้อความปกติ — บอกเหตุที่การ์ดจาง);
        null → `fallback`; ไม่ใช้ hex/`text-destructive`
    (d) ลบป้ายระดับแคมเปญ `flash-campaign-sold-out` และ `flash-campaign-page-sold-out`; ตอน sold out ไม่แสดง "เหลือ N ชิ้น" (เหมือนเดิม); ชื่อ/banner/นับถอยหลัง/"ดูทั้งหมด" คงเดิม
    (e) แคมเปญ active ที่ sold out **ยังแสดง** บนหน้าแรกและหน้า "ดูทั้งหมด" จนเลย `ends_at` (พฤติกรรมเดิม — ห้ามเพิ่มตัวกรอง `sold_out`; cache ของรายการแคมเปญ ≤ ~90 วินาที ADR-017)
    (f) หน้า "ดูทั้งหมด": `FlashCampaignTemplate` ส่ง `flashCampaignId={sale.id}` ให้ `PaginatedProducts` → ส่งต่อ `ProductPreview` prop ใหม่ `flashCampaignId?: string`;
        มีค่า → ราคาใช้ `CampaignFlashView(flashPrice, flashCampaignId, fallback)` แทน `CardFlashView` และ**ไม่มีป้ายซื้อแบบกลุ่ม** (spec 04 กฎ 65f: `PaginatedProducts` ที่มี `flashCampaignId`
        ไม่ดึง/ไม่ส่ง `groupCampaigns`); ไม่มีค่า → พฤติกรรมเดิมทุกหน้า
    (g) การ์ดแคมเปญหน้าแรกไม่มีป้ายซื้อแบบกลุ่ม (ไม่ใช่ `ProductPreview` — ไม่มีทางรับ `groupCampaigns`; GB-N13 ห้ามเพิ่ม)
    (h) PDP คงเดิม (`flash-sold-out`, กฎข้อ 38b)
    (i) **การ์ดของชิ้นที่ `quotaFull: true` จางทั้งใบ** (owner 2026-12-25 — เฉพาะการ์ดแคมเปญหน้าแรกและหน้า "ดูทั้งหมด"):
        - รูป (`Thumbnail` ของชิ้น) อยู่ใน wrapper `opacity-50`; ชื่อ (`product-title`) และ `flash-price` ใช้ `text-muted-foreground`; `flash-original-price` คงเดิม (muted + ขีดฆ่า);
          **ห้ามใส่ opacity บนข้อความ** (muted-foreground ≈ 4.7:1 — opacity ทำให้ต่ำกว่า 4.5:1) → ทุกข้อความบนการ์ด contrast ≥ 4.5:1 กับพื้นการ์ด; ห้าม hex (spec 09 กฎ 7)
        - ชิ้นมี attribute `data-quota-full="true"` (ที่ `flash-campaign-product` / `product-wrapper`) — ตัวช่วย test/qa ไม่ใช่ style
        - **ยังเป็นลิงก์ที่คลิกได้**: `href` ไป `/<cc>/products/<handle>` เดิม; ห้าม `disabled`, `pointer-events-none`, `aria-disabled`, `tabindex="-1"` และห้ามตัดลิงก์ออก
        - หน้าแรก: ตัดสินใน client wrapper ใหม่ต่อชิ้น (`home/components/campaigns/flash-campaign-item.tsx`, `"use client"`) ที่อ่าน `useCardFlashPrice` + `campaignCardPrice` ครั้งเดียว
          แล้วส่งผลเดียวกันให้รูป/ชื่อ/ราคา (`Thumbnail` render จาก server ส่งเป็น children); หน้า "ดูทั้งหมด": `ProductPreview` (server) คำนวณ `campaignCardPrice(flashPrice, flashCampaignId)` ครั้งเดียวต่อการ์ด

### Acceptance criteria (r74 — FS-N5)
- ☑ AC-604 (FS-N5, กฎ 57 a–d, f–g, i) unit Vitest ใหม่ `apps/storefront/src/fs-n5-campaign-quota-full.test.tsx` — **ล้มบน develop (หลัง FS-N4)** ก่อน:
  (1) `cardFlashPrices` ข้อมูลแคมเปญ F `sold_out: true` (2 variant ราคาแฟลช 700/800) → `{ sold_out: true, price }` ที่ `flash_price` 700 และ `campaign_id` F; F ยังขาย → ราคาเดิม; ไม่มีแคมเปญ → ไม่มี key
  (2) `campaignCardPrice`: ราคาของ F ยังขาย → `quotaFull: false`; entry สิทธิ์หมดของ F → `quotaFull: true`; entry ของแคมเปญอื่น/ไม่มีข้อมูล → null
  (3) render `FlashCampaignCard` (แบบ `src/fs-44-flash-campaign-card.test.ts`) แคมเปญ sold out + provider resolve ข้อมูล sold out → ไม่มี `flash-campaign-sold-out`; ทุก `flash-campaign-product` มี `flash-price`,
      `flash-original-price` และ `flash-campaign-item-quota-full` = `FLASH_ITEM_QUOTA_FULL_TEXT` (ค่าที่คาดสร้างจาก constant; `FLASH_ITEM_QUOTA_FULL_TEXT === "สิทธิ์หมดแล้ว"` ตรวจครั้งเดียวในไฟล์นี้),
      `flash-price` มี class `text-muted-foreground` ไม่มี `text-primary`; ชิ้นมี `data-quota-full="true"`, wrapper ของรูปมี `opacity-50`, `product-title` มี `text-muted-foreground`,
      ไม่มี class `opacity-*` บน element ข้อความใด; ลิงก์ของชิ้นมี `href` ลงท้าย `/products/<handle>` และไม่มี `aria-disabled`/`disabled`/`tabindex="-1"`/class `pointer-events-none`;
      แคมเปญไม่ sold out → ไม่มี `flash-campaign-item-quota-full`/`data-quota-full`, `flash-price` มี `text-primary`; มีนับถอยหลัง (`flash-campaign-countdown`) ทั้งสองกรณี
  (4) render `FlashCampaignTemplate` + `PaginatedProducts` ของจริง (mock `getCardFlashPrices` ผ่านข้อมูล sold out, `listProductsWithSort`):
      ไม่มี `flash-campaign-page-sold-out`; การ์ดมี `data-quota-full="true"`, รูปจาง/ข้อความ muted ตามข้อ (3), `flash-price` + `flash-campaign-item-quota-full`, ลิงก์ไม่ถูกปิด;
      `ProductPreview` ไม่ส่ง `flashCampaignId` → markup เท่าบน develop
      (กรณีป้ายกลุ่มในบริบทแคมเปญทดสอบใน GB-N12 AC-593/594 เพราะ GB-N12 merge หลัง FS-N5)
  (5) unit เดิมปรับแล้วผ่าน: `src/fs-44-flash-campaign-card.test.ts` (AC-222 กรณี sold out → `quotaFull`), `src/lib/util/flash-sale.test.ts` (entry มี `price`), `src/fs-n3-card-flash-ready.test.tsx`
      (literal entry เพิ่ม `price`), `src/fs-33-pdp-regular-price.test.ts` (`:142` literal `{ sold_out: true }` ของ `CardFlashView` → เพิ่ม `price`),
      `src/fs-n4-card-sold-out-regular-price.test.tsx` ไม่แก้ผล (การ์ดสินค้าที่อื่นยังราคาปกติ) — grep `sold_out: true }` ใน `src/**/*.test.*` แล้วต้องไม่เหลือ literal ที่ไม่มี `price`
- ☑ AC-605 (FS-N5, กฎ 57 b–f, h–i) e2e ใหม่ `apps/storefront/e2e/fs-n5-campaign-quota-full.spec.ts` (`evidenceTarget` `{ feature: "r74", taskId: "FS-N5" }`; สินค้าของ test 5 ชิ้นใน collection ใหม่ +
  แคมเปญ F `total_cap: 1`, **`show_countdown: true`** ครอบ collection แบบ `fs-43`/`fs-44` (reload ได้ภายใน 90 วินาที — ISR), ลบใน `afterAll` ด้วย `deleteAllThenExpectOk`): **positive control** ก่อนขายครบ → การ์ด F หน้าแรกมี `flash-price`
  ไม่มี `flash-campaign-item-quota-full` และชิ้นไม่มี `data-quota-full`; `placeOrder` 1 ชิ้นจน sold out → ที่ **390×844 และ 1280×800**:
  (1) `/th` การ์ด F ยังอยู่ (`flash-campaign-card[data-campaign-id=F]`) พร้อม `flash-campaign-countdown`, `flash-campaign-sold-out` = 0; ทุก `flash-campaign-product` มี `data-quota-full="true"`,
      `flash-price` ตัวเลข < `flash-original-price` (computed `text-decoration-line` มี `line-through`), computed `color` ของ `flash-price` และ `product-title` = element ทดสอบ `text-muted-foreground` (≠ `text-primary`),
      computed `opacity` ของ wrapper รูป < 1 และของ `product-title`/`flash-price`/`flash-campaign-item-quota-full` (รวม ancestor ภายในชิ้น — คูณกัน) = 1;
      `flash-campaign-item-quota-full` = `FLASH_ITEM_QUOTA_FULL_TEXT` มีอักษรไทย, **บรรทัดเดียว** (`getClientRects().length = 1` และสูง < 2 × `line-height`) และกล่องอยู่ในกล่องของชิ้น;
      contrast (คำนวณจาก computed color กับพื้นของการ์ด ตามสูตร relative luminance ของ WCAG) ของ `product-title`, `flash-price`, `flash-campaign-item-quota-full` ≥ 4.5:1;
      ลิงก์ของชิ้น computed `pointer-events` ≠ `none`, ไม่มี `aria-disabled`; คลิกชิ้นแรก → URL ลงท้าย `/th/products/<handle>` และ PDP มี `flash-sold-out` (กฎ 57h)
  (2) `/th/flash-sales/<F>` → `flash-campaign-page-sold-out` = 0, การ์ด `product-wrapper` ผลเดียวกับข้อ 1 (รวมคลิกเข้า PDP ได้)
  (3) การ์ดของสินค้าเดียวกันบน `/th/collections/<handle>` เป็นราคาปกติ ไม่จาง (`[data-testid^="flash-"]` = 0 — กฎ 56, ไม่มี `data-quota-full`); layout: `scrollWidth ≤ innerWidth`;
  e2e เดิมผ่าน (ปรับ): `fs-43-flash-campaign-page` AC-219 (c) และ `fs-44-flash-campaign-card` AC-221 เปลี่ยนเป็นผลตามกฎ 57, `flash-sale-fs14`, `group-buy-home-campaigns`, `fs-n4-card-sold-out-regular-price`
  (รายการใน `docs/evidence/r74/FS-N5-tests.txt`)

### Non-functional (r74 — FS-N5)
- request ไม่เปลี่ยน (ข้อมูลเดิมของ provider/`getCardFlashPrices`) · ไม่เพิ่ม infra/dependency

### Test plan (r74 — FS-N5)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest | ใหม่ `src/fs-n5-campaign-quota-full.test.tsx` + unit เดิมตาม AC-604 (5) | AC-604 |
| e2e | ใหม่ `e2e/fs-n5-campaign-quota-full.spec.ts` + ปรับ `fs-43`, `fs-44` | AC-605 |

qa (ก่อน/หลัง — owner ขอ): สินค้าสิทธิ์หมด ≥ 1 ชิ้น, ภาพก่อนจาก develop ณ commit ฐาน (หลัง FS-N4) / หลังจาก branch — commit ≤ 5 รูปใน `docs/evidence/r74/FS-N5/`:
`before-home-campaign-390.png` (ป้ายระดับแคมเปญ + ชิ้นราคาปกติ), `after-home-campaign-390.png` (การ์ดจาง + "สิทธิ์หมดแล้ว" บรรทัดเดียว), `after-home-campaign-1280.png`, `after-campaign-page-390.png`, `after-campaign-page-1280.png`;
ภาพก่อน 1280 และก่อนของหน้า "ดูทั้งหมด" ส่ง owner ในแชทพร้อมชื่อหน้า/ความกว้าง

### Tasks (r74 — FS-N5)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| FS-N5 | ☑ #1100 การ์ดแคมเปญหน้าแรก + หน้า "ดูทั้งหมด" แบบ Shopee: ลบป้ายระดับแคมเปญ, ชิ้นสิทธิ์หมดจางทั้งการ์ด (ยังคลิกได้) + ราคาแฟลช + "สิทธิ์หมดแล้ว", บริบทแคมเปญไม่มีป้ายกลุ่ม (กฎ 57) | `src/lib/util/flash-sale.ts`, `src/modules/products/components/flash-sale/index.tsx`, `home/components/campaigns/{flash-campaign-card,flash-campaign-products}.tsx`, ใหม่ `home/components/campaigns/flash-campaign-item.tsx`, `store/templates/{flash-campaign,paginated-products}.tsx`, `product-preview/index.tsx`, ใหม่ `src/fs-n5-campaign-quota-full.test.tsx`, unit เดิมตาม AC-604 (5) (รวม `src/fs-33-pdp-regular-price.test.ts`), ใหม่ `e2e/fs-n5-campaign-quota-full.spec.ts`, `e2e/{fs-43-flash-campaign-page,fs-44-flash-campaign-card}.spec.ts` | ~95 + ~340 test | AC-604–605 | **FS-N4** (ไฟล์ `flash-sale/index.tsx`, e2e `fs-43`/`fs-44`) | ✓ ก่อน/หลัง |

ลำดับ: FS-N4 → FS-N5 → GB-N12 (GB-N12 ใช้ prop `flashCampaignId` ของ `PaginatedProducts` เพื่อข้ามป้ายกลุ่ม — spec 04 กฎ 65f) · แยกจาก FS-N4 เพราะรวมแล้ว ~650 LOC

### Open questions (r74 — FS-N5)
none — owner ตัดสินคำ "สิทธิ์หมดแล้ว" และการจางทั้งการ์ดที่ยังคลิกได้แล้ว (2026-12-25); planner ตัดสินวิธีจาง (opacity ที่รูป + สี token ที่ข้อความ
ไม่ใส่ opacity บนข้อความ) เพื่อให้ contrast ≥ 4.5:1 — owner เปลี่ยนเป็นจางด้วย opacity ทั้งใบได้ แต่ข้อความ muted จะต่ำกว่า 4.5:1 (ต้องยอมรับข้อนี้ก่อน)

## Follow-up r76b — FS-N6 "เหลือ N ชิ้น" บนการ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" ใช้ข้อมูลสดชุดเดียวกับชิ้นสินค้า (owner 2026-12-26)
Status: done (☑ FS-N6 #1117 ผ่าน train #1118 — ปิด r76b 2026-12-26; เอกสาร #1113) · approved (owner 2026-12-26 — Q-R76B-6 = ข: แก้หน้า "ดูทั้งหมด" ด้วย) · ตรวจบน develop `2bf9fcd0` · กฎข้อ 58 · AC-662–664 · ไม่มี ADR ใหม่ (ไม่เปลี่ยน ADR-017 — หน้าแรกยัง cache; ข้อมูลสดมาจาก request เดิมของ FS-14)
Goal (owner's words — ผ่าน session หลัก 2026-12-26): หัวการ์ด "เหลือ N ชิ้น" มาจากข้อมูลหน้าแรกที่ cache ~60–90 วินาที ขณะชิ้นสินค้าอ่านสดฝั่ง client → ขายครบแล้วหัวการ์ดยัง "เหลือ 1 ชิ้น"
คู่กับ "สิทธิ์หมดแล้ว" (เฉพาะแคมเปญ `show_remaining`) — ให้หัวการ์ดแสดงจำนวนคงเหลือจากข้อมูลสดชุดเดียวกับชิ้นสินค้า ไม่เพิ่ม request ต่อหน้า; ข้อมูลสดยังไม่พร้อม → ใช้ค่าเดิมจาก server;
owner 2026-12-26 (Q-R76B-6 = ข): แก้หน้า "ดูทั้งหมด" ของแคมเปญด้วย
Out of scope: backend (route FS-4 ส่งข้อมูลที่ต้องใช้อยู่แล้ว) · PDP (`flash-remaining` อ่าน no-store อยู่แล้ว) · cache ของรายการแคมเปญ (ADR-017 — แคมเปญที่เพิ่งเปิด/ปิดยังค้าง ≤ ~90 วินาที)

### สิ่งที่พบจากโค้ด (`2bf9fcd0`)
- หัวการ์ด: `home/components/campaigns/flash-campaign-card.tsx:40-42` (server component) แสดง `เหลือ {sale.remaining_units} ชิ้น` เมื่อ `!sold_out && show_remaining && remaining_units != null`
  — `sale` มาจาก `listActiveFlashCampaigns()` (`lib/data/flash-sales.ts:193-201`, `next.revalidate = CATALOG_REVALIDATE_SECONDS`) + หน้าแรก `revalidate = 60` (`app/[countryCode]/(main)/page.tsx:23`); ไม่มี testid
- ชิ้นสินค้า: `FlashCampaignItem` (client) อ่าน `useCardFlashPrice` จาก `CardFlashPricesProvider` (`home/components/campaigns/index.tsx:88-102` — ครอบทั้งการ์ดแฟลชรวมหัวการ์ด)
  ซึ่งยิง `getActiveFlashSalesForCards` (server action, `cache: "no-store"`) **ครั้งเดียวต่อรายการ** (`products/components/flash-sale/index.tsx:114-146`)
- **response สดนั้นมี `flash_sales` ระดับแคมเปญอยู่แล้ว** (`sold_out`, `remaining_units`, `show_remaining` ของ**ทุก**แคมเปญแฟลชที่ active — backend `listActiveFlashSalesStep` ไม่กรองตาม `variant_ids`:
  `apps/backend/src/workflows/flash-sale/get-active-flash-sales.ts:86-146`, `:315-318`; รวมชุดด้วย `mergeActiveFlashSales` `lib/util/flash-sale.ts:359-372`)
  แต่ `useCardFlashPrices` เก็บแค่ `cardFlashPrices(res.data, …)` (ราคาต่อสินค้า) → ข้อมูลแคมเปญถูกทิ้ง; `CardFlashState` = `{ ready, prices }` (`lib/util/flash-sale.ts:83`)
  → **ทางที่ง่ายสุด**: เก็บ `flash_sales` ของ response เดิมไว้ใน state เดียวกัน — ไม่เพิ่ม request, ไม่แก้ backend, ไม่เพิ่ม infra
- การ์ดแคมเปญที่ไม่มีชิ้นสินค้า (`products=[]`) และไม่มีการ์ดกลุ่มที่มีสินค้า → `variantIdsByProduct` ว่าง → ไม่มี request (`index.tsx:124-126`) → ใช้ค่าจาก server (ไม่มีชิ้นให้ขัดกัน)
- หน้า "ดูทั้งหมด" (`store/templates/flash-campaign.tsx:54-56`) มีปัญหาแบบเดียวกัน: หัวหน้ามาจาก `listActiveFlashCampaigns` (cache) ส่วนการ์ดมาจาก `getCardFlashPrices` (server, no-store —
  `lib/data/flash-card-prices.ts:13-28`, เรียกใน `PaginatedProducts` ใต้ `Suspense`) → owner ให้แก้ด้วย (Q-R76B-6 = ข) — response ของ `getCardFlashPrices` มี `flash_sales` เช่นกัน จึงไม่ต้องเพิ่ม request

### What Medusa already gives us (r76b — FS-N6)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| จำนวนคงเหลือของแคมเปญ | ของเรา: FS-4/FS-7 `GET /store/flash-sales/active` (`FlashSaleConfig.units_sold/total_cap`) | use as-is — ไม่แก้ backend |
| ข้อมูลสดฝั่ง client | ของเรา: `CardFlashPricesProvider`/`useCardFlashPrices` (FS-14/FS-N3) | extend — เก็บ `flash_sales` ของ response เดิม |

### Data model / Workflows / API routes / Admin UI
none (storefront เท่านั้น)

### Business rules (r76b — FS-N6)
58. (FS-N6 — ต่อกฎข้อ 4, 55, 57d; Q-R76B-6 = ข) "เหลือ N ชิ้น" บนหัวการ์ดแคมเปญแฟลชหน้าแรกและหน้า "ดูทั้งหมด":
    (a) `CardFlashState` เพิ่ม `sales: Record<string, FlashSale>` (key = campaign id) = `res.data?.flash_sales` ของ response ของ key ปัจจุบัน (รวมกรณี `complete: false` ที่บางชุดสำเร็จ —
        ข้อมูลแคมเปญในชุดที่สำเร็จเป็นของจริง); `NOT_READY`/`NO_PRODUCTS`/reject → `sales: {}`; `getCardFlashPrices` (server) เติม `sales` จาก response เดิมด้วย (type เดียวกัน, ไม่มี request เพิ่ม)
        — literal `CardFlashState` ใน test เดิมต้องเพิ่ม `sales` (grep `ready:` ใน `src/**/*.test.*`)
    (b) hook ใหม่ `useCardFlashSale(campaignId): FlashSale | undefined` ใน `products/components/flash-sale/index.tsx` (อ่าน context เดิม)
    (c) helper pure ใหม่ `flashRemainingText(sale: FlashSale): string | null` ใน `lib/util/flash-sale.ts` = `"เหลือ {remaining_units} ชิ้น"` เมื่อ `!sold_out && show_remaining && remaining_units != null` มิฉะนั้น `null`
        (เงื่อนไขเดิมของ `flash-campaign-card.tsx:40` ย้ายมาที่เดียว — ผู้ใช้ 2 ที่: การ์ดหน้าแรก + บรรทัดเหนือ grid ของหน้า "ดูทั้งหมด" — ข้อ g)
    (d) client component ใหม่ `FlashCampaignRemaining({ sale })` (`home/components/campaigns/flash-campaign-remaining.tsx`, `"use client"`) แทนบรรทัดเดิมใน `FlashCampaignCard`:
        `live = useCardFlashSale(sale.id)` → `text = flashRemainingText(live ?? sale)`; `null` → ไม่ render; render `<p>` class เดิม (`text-xs leading-5 font-normal`) testid ใหม่ `flash-campaign-remaining`
        — SSR/ก่อนได้ response ใช้ค่าจาก server (context เริ่มเป็น `NOT_READY` → `sales: {}`) จึงไม่มี hydration mismatch; ไม่มีแคมเปญนี้ใน `sales` ของ response (แคมเปญจบ/ถูกปิดระหว่างนั้น)
        → ใช้ค่าจาก server (การจบแคมเปญเป็นหน้าที่ของ countdown/ADR-017 — ไม่ซ่อนเอง)
    (e) ผลที่ต้องได้: เมื่อข้อมูลสดบอก `sold_out: true` → ไม่มี `flash-campaign-remaining` และทุกชิ้นของแคมเปญนั้น `data-quota-full="true"` (กฎ 57i) จาก response เดียวกัน —
        ไม่มีสภาพ "เหลือ N ชิ้น" คู่กับ "สิทธิ์หมดแล้ว" หลังข้อมูลสดมาถึง; ข้อมูลสดบอก `remaining_units = k` → ข้อความ "เหลือ k ชิ้น" แม้ server บอกค่าอื่น
    (f) ไม่เพิ่ม request: จำนวน server action `getActiveFlashSalesForCards` ต่อการโหลดหน้าแรกเท่าเดิม (1 ครั้งต่อชุด ≤ 24 variant); ไม่แตะ `listActiveFlashCampaigns`/cache ของหน้าแรก
    (g) หน้า "ดูทั้งหมด" (Q-R76B-6 = ข): ลบบรรทัด "เหลือ N ชิ้น" ออกจากหัวหน้าของ `FlashCampaignTemplate` (`store/templates/flash-campaign.tsx:54-56`); `FlashCampaignTemplate` ส่ง
        `flashCampaignSale={sale}` (prop ใหม่ คู่กับ `flashCampaignId` เดิม) ให้ `PaginatedProducts` → เมื่อมี `flashCampaignId` render `<p>` testid `flash-campaign-page-remaining`
        (class เดิม `text-sm leading-6 font-normal` + `mb-4` เว้นระยะจาก grid หลังย้ายออกจากหัวหน้า — FS-N6 review) **เหนือ grid** ด้วย `flashRemainingText(state.sales[flashCampaignId] ?? flashCampaignSale)` จาก `getCardFlashPrices` ตัวเดิมของหน้านั้น
        (response เดียวกับการ์ด — ไม่เพิ่ม request); `null` → ไม่ render; ระหว่าง `Suspense` skeleton ไม่มีบรรทัดนี้ (ยอมรับ); `PaginatedProducts` ที่ไม่มี `flashCampaignId` → markup เท่าเดิม

### Acceptance criteria (r76b — FS-N6)
- ☑ AC-662 (FS-N6, กฎ 58a–d) unit Vitest ใหม่ `apps/storefront/src/fs-n6-campaign-remaining-live.test.tsx` — **ล้มบน develop** ก่อน (render `HomeCampaigns`/`FlashCampaignCard` ภายใน
  `CardFlashPricesProvider` ของจริง, mock `getActiveFlashSalesForCards` แบบ deferred; แคมเปญ F `show_remaining: true` จาก server `remaining_units: 5`):
  (1) ก่อน resolve → `flash-campaign-remaining` = "เหลือ 5 ชิ้น"; (2) resolve ด้วย F `remaining_units: 2` → "เหลือ 2 ชิ้น"; (3) resolve ด้วย F `sold_out: true, remaining_units: 0` → ไม่มี `flash-campaign-remaining`
  และทุก `flash-campaign-product` มี `data-quota-full="true"`; (4) reject → "เหลือ 5 ชิ้น" และไม่มี unhandled rejection; (5) `complete: false` (ชุดหนึ่งล้ม อีกชุดมี F `remaining_units: 3`) → "เหลือ 3 ชิ้น";
  (6) response ไม่มี F ใน `flash_sales` → "เหลือ 5 ชิ้น"; (7) `show_remaining: false` → ไม่มี `flash-campaign-remaining` ทุกกรณี; (8) mock ถูกเรียก 1 ครั้งต่อการ render (ไม่เพิ่ม request);
  (9) `flashRemainingText` ตารางเคส (sold out / ไม่ show / null / ปกติ) และข้อความมีอักษรไทย; unit เดิมผ่าน: `src/fs-44-flash-campaign-card.test.ts` (render ฝั่ง server — ค่าจาก server),
  `src/gb-n14-group-card-flash.test.tsx`, `src/lib/util/flash-sale.test.ts` และไฟล์ที่มี literal `CardFlashState` (`ready:`) ซึ่งต้องเพิ่ม `sales` (grep บน develop `85cff42b`):
  `src/fs-n3-card-flash-ready.test.tsx`, `src/fs-n4-card-sold-out-regular-price.test.tsx`, `src/fs-n5-campaign-quota-full.test.tsx`, `src/gb-n12-card-group-price.test.ts`, `src/sfui-n9-search-page-parallel.test.ts`
  (`ready:` ใน `pay-25-*`/`pay-31-*` เป็นคนละ type — builder ตรวจก่อนแก้)
- ☑ AC-663 (FS-N6, กฎ 58e–f) e2e ใหม่ `apps/storefront/e2e/fs-n6-campaign-remaining-live.spec.ts` (`evidenceTarget` `{ feature: "r76", taskId: "FS-N6" }`; สินค้า 2 ชิ้นใน collection ใหม่ +
  แคมเปญ F `total_cap: 1`, `show_remaining: true` แบบ `fs-n5-campaign-quota-full.spec.ts`; ลบใน `afterAll` ด้วย `deleteAllThenExpectOk`; 390×844 และ 1280×800):
  (0) **เตรียมก่อนขั้น 1** (นอกช่วงจับเวลา): ลูกค้า login, cart มีสินค้า F 1 ชิ้น, ที่อยู่/วิธีส่ง/payment session พร้อม (helper `cartReadyForPayment` เดิม) — เหลือแค่ complete cart ในขั้น 2
  เพื่อให้ขั้น 1–3 อยู่ใน ≤ 60 วินาทีบน CI;
  (1) เปิด `/th` → `flash-campaign-card[data-campaign-id=F]` มี `flash-campaign-remaining` "เหลือ 1 ชิ้น" (positive control); (2) `placeOrder` 1 ชิ้นผ่าน helper เดิมจน sold out;
  (3) **พิสูจน์ว่า cache ยังค้าง**: `page.request.get("/th")` ทันที → HTML มี "เหลือ 1 ชิ้น" (ถ้าไม่มี = test ไม่ได้พิสูจน์อะไร → ล้มพร้อมข้อความว่า cache หมดก่อน — builder จัดลำดับให้ขั้น 1–3 อยู่ใน ≤ 60 วินาที);
  (4) reload `/th` → `expect.poll` จนทุก `flash-campaign-product` ของ F มี `data-quota-full="true"` แล้ว `flash-campaign-remaining` ใน F = 0 (ไม่มีจังหวะที่ทั้งสองแสดงพร้อมกันหลัง poll ผ่าน);
  (5) นับ request `POST` ของ server action บนหน้าแรก (route spy header `next-action`) เท่ากับก่อนแก้ (บันทึกค่าบน develop ใน `docs/evidence/r76/FS-N6-tests.txt`);
  e2e เดิมผ่าน: `fs-44-flash-campaign-card`, `fs-n5-campaign-quota-full`, `flash-sale-fs14`, `group-buy-home-campaigns`, `gb-n14-group-card-flash`
- ☑ AC-664 (FS-N6, กฎ 58g) หน้า "ดูทั้งหมด": (1) unit (ไฟล์เดียวกับ AC-662) render `FlashCampaignTemplate` + `PaginatedProducts` ของจริง (mock `getCardFlashPrices`/`listProductsWithSort`):
  `sale` จาก cache `remaining_units: 5` + `getCardFlashPrices` บอก F `remaining_units: 2` → `flash-campaign-page-remaining` = "เหลือ 2 ชิ้น" อยู่ก่อน grid ตามลำดับ DOM และหัวหน้า (`flash-campaign-page-header`) ไม่มี "เหลือ";
  บอก F sold out → ไม่มี `flash-campaign-page-remaining` และการ์ด `data-quota-full="true"`; `sales` ไม่มี F → "เหลือ 5 ชิ้น"; `getCardFlashPrices` ถูกเรียก 1 ครั้งต่อ render;
  `PaginatedProducts` ไม่มี `flashCampaignId` → ไม่มี `flash-campaign-page-remaining`; (2) e2e ไฟล์เดียวกับ AC-663: หลังขั้น (2) เปิด `/th/flash-sales/<F>` → ไม่มี `flash-campaign-page-remaining`
  และทุก `product-wrapper` `data-quota-full="true"` (หน้า dynamic — ไม่ต้อง poll cache); ก่อนขายครบ (positive control ในขั้น 1) มี "เหลือ 1 ชิ้น"; e2e เดิมผ่าน: `fs-43-flash-campaign-page`

### Non-functional (r76b — FS-N6)
- request ต่อหน้าแรกเท่าเดิม (กฎ 58f) · ไม่มี dependency/infra ใหม่ · ADR-017 คงเดิม

### Test plan (r76b — FS-N6)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest | ใหม่ `src/fs-n6-campaign-remaining-live.test.tsx` + unit เดิมตาม AC-662 | AC-662, 664 (1) |
| e2e prod build | ใหม่ `e2e/fs-n6-campaign-remaining-live.spec.ts` + `fs-43-flash-campaign-page` เดิม | AC-663, 664 (2) |

qa: การ์ดแคมเปญหน้าแรกหลังขายครบภายในช่วง cache + หน้า "ดูทั้งหมด" (390/1280) — ภาพก่อนจาก develop ("เหลือ 1 ชิ้น" คู่ "สิทธิ์หมดแล้ว") / หลัง — commit ≤ 5 รูปใน `docs/evidence/r76/FS-N6/`

### Tasks (r76b — FS-N6)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| FS-N6 | ☑ #1117 (train #1118) "เหลือ N ชิ้น" บนหัวการ์ดแคมเปญแฟลชหน้าแรก + หน้า "ดูทั้งหมด" จากข้อมูลสดชุดเดียวกับชิ้นสินค้า (กฎ 58) | `lib/util/flash-sale.ts` (`CardFlashState.sales`, `flashRemainingText`), `products/components/flash-sale/index.tsx`, `lib/data/flash-card-prices.ts`, `home/components/campaigns/flash-campaign-card.tsx`, ใหม่ `home/components/campaigns/flash-campaign-remaining.tsx`, `store/templates/{flash-campaign,paginated-products}.tsx`, ใหม่ unit + e2e, unit เดิมตาม AC-662 | ~110 + ~340 test | AC-662–664 | PR เอกสาร r76b | ✓ ก่อน/หลัง |

ลำดับ: FS-N6 ขนานกับสาย CORE-N35/N36 ได้ (ไม่มีไฟล์ร่วม) · ไฟล์ร่วมกับ r75: `home/components/campaigns/*` (GB-N24/GB-N25) — ตัวที่ merge หลัง sync เก็บทั้งสองฝั่ง และรัน e2e ของการ์ดหน้าแรกทั้งหมด
(`fs-44`, `fs-n5`, `group-buy-home-campaigns`, `gb-n14`, `gb-n24`/`gb-n25` ถ้ามีแล้ว) · × feature: ไม่แตะ

### Open questions (r76b — FS-N6)
- ☑ **Q-R76B-6** (owner 2026-12-26 ตอบ ข) (FS-N6) หน้า "ดูทั้งหมด" แก้ด้วย — ย้ายบรรทัด "เหลือ N ชิ้น" ลงมาเหนือรายการสินค้าแล้วอ่านจาก response เดียวกับการ์ด (ไม่เพิ่ม request) → กฎ 58g, AC-664 ·
  ทางเลือกที่ไม่เลือก: (ก) แก้เฉพาะหน้าแรก

## Follow-up หลัง r76 — spec 03 (r77 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review/qa r74/r76b ตอนปิดรอบ 2026-12-26 (develop `36cf4536`) · Status: done (☑ FS-N8 #1153, FS-N7 #1154 ผ่าน train #1159 — ปิด r77 2026-12-26) · กฎ 59–60 · AC-712–715

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| FS-N7 | flaky `e2e/fs-33-pdp-regular-price.spec.ts:152` (a) ที่ 375px — ตะกร้ามีครบสิทธิ์แล้ว (CI #1101 retry ผ่าน; PR ไม่แตะไฟล์นี้) — root cause = `router.replace` ของ `v_id` พาหน้ากลับขึ้นบน (กฎ 60, AC-714–715) | CI #1101 2026-12-26 | — | ☑ #1154 (train #1159) |
| FS-N8 | PDP `flash-remaining` (`flash-sale/index.tsx`) สร้างข้อความ "เหลือ N ชิ้น" เองด้วยเงื่อนไขต่างจาก `flashRemainingText` → ใช้ helper เดียว + unit FS-N6 เช็กซ้ำหลัง poll ว่าตัวนับไม่เพิ่ม (กฎ 59, AC-712–713) | review #1117, qa #1117 | — | ☑ #1153 (train #1159) |

หมายเหตุ: qa #1117 ตะกร้า 5 ชิ้นโควตาเหลือ 2 → 2 ชิ้นราคาแฟลช + 3 ราคาปกติ = ตรวจแล้วถูกต้องตาม ADR-038 ข้อ (2) / กฎ 34 (ไม่ใช่บั๊ก — review #1127)

### Business rules (follow-up หลัง r76 — spec 03)
59. (FS-N8 — review #1117) "เหลือ N ชิ้น" บน PDP (`flash-remaining` ใน `products/components/flash-sale/index.tsx`) ใช้ `flashRemainingText(sale)` (กฎ 58c) ตัวเดียวกับหัวการ์ด/หน้า "ดูทั้งหมด"
    — แสดงเมื่อ helper คืนข้อความ (`!sold_out && show_remaining && remaining_units != null`) ห้ามประกอบข้อความหรือเงื่อนไขเองอีก; ลำดับป้ายเดิมคง: `sold_out`/สิทธิ์หมด (`flash-sold-out`)
    และราคาปกติของ S = 0 (กฎ 38b) ตัดสินก่อนเหมือนเดิม · ผลต่างจากก่อนแก้มีกรณีเดียว: `show_remaining: false` แต่ `remaining_units` ไม่ใช่ null (route FS-4 ไม่ส่งแบบนี้ — กฎ 4) → ไม่แสดง
    · e2e AC-663 (5) หลัง `expect.poll` ผ่าน ตรวจซ้ำว่าตัวนับ server action นิ่ง (คิวว่าง + จำนวนเท่าเดิม 3 รอบติดห่าง 500ms ด้วย `toPass` — ไม่ใช่รอเวลาตายตัว) ก่อน assert จำนวน
    (ปิดจุดบอด action ที่ค้างในคิวของ Next ตอน poll ผ่าน — nit review #1117; ตัวนับอยู่ใน e2e ไม่ใช่ unit — unit AC-662 (8) นับการเรียกต่อ render อยู่แล้ว)
60. (FS-N7 — flaky CI #1101) PDP ใส่ `?v_id=` ของ variant ที่เลือก (กฎ 78 spec 01) ด้วย History API ของ browser (`window.history.replaceState(null, "", url)` —
    Next sync `usePathname`/`useSearchParams` ให้) **ไม่ใช่** `router.replace`: หน้า PDP เป็น static และ v_id ใช้ฝั่ง client เท่านั้น จึงไม่ต้องมี navigation/RSC
    · root cause (trace ของ CI #1101 shard 4 + reproduce ในเครื่องด้วย CPU throttle ×6 `--repeat-each 10` = ล้ม 2/10): `router.replace` ตอน mount ยิง RSC
    ที่ commit ช้าได้ (คิวเดียวกับ server action ข้อมูลแฟลช) แล้ว Next ตั้ง `document.documentElement.scrollTop = 0` ตอน commit → test เลื่อนลงจนแถบล่างขึ้นแล้ว
    หน้ากลับขึ้นบน `mobile-cart-button` หาย (ผู้ใช้จริงที่เลื่อนเร็วก็โดน) · `{ scroll: false }` อย่างเดียวไม่พอ — ทดลองแล้วยังล้ม (server ตอบ tree ไม่ตรงที่คาด →
    Next 16.3.8 retry ผ่าน server-patch ด้วย scroll ค่าเริ่ม) · คงกติกาเดิม: ใช้ v_id จาก URL ครั้งเดียวต่อสินค้า (ref ของ CORE-25) และ e2e ที่รอ v_id (`uiAddSizes`) รอได้เหมือนเดิม

### Acceptance criteria (follow-up หลัง r76 — spec 03)
- ☑ AC-712 (FS-N8, กฎ 59) unit ใหม่ `apps/storefront/src/fs-n8-pdp-remaining-helper.test.tsx` render `FlashSale` ของจริง: ข้อความ `flash-remaining` เท่ากับ `flashRemainingText` ทุกเคส
  (ปกติ / `show_remaining: false` แต่มี `remaining_units` / `remaining_units: null` / `remaining_units: 0` ยังไม่ sold out) และ `show_remaining: false` → ไม่มี `flash-remaining` — **ล้มบน develop** (`3069c404` แสดง "เหลือ 3 ชิ้น");
  ปกติ = "เหลือ 4 ชิ้น" มีอักษรไทย; e2e เดิมที่อ้าง `flash-remaining` ผ่าน: `flash-sale-storefront`, `flash-sale-fs15`, `sfui-21e-action-errors`, `sfui-9b-font`
- ☑ AC-713 (FS-N8, กฎ 59) e2e `e2e/fs-n6-campaign-remaining-live.spec.ts` AC-663 (5): หลัง poll ผ่าน ตัวนับ server action นิ่ง 3 รอบติดและคิวว่าง (`toPass` interval 500ms) แล้วจึง assert
  จำนวน `1 + rail` และ action id เดียว — action ที่ยิงเพิ่มหลัง poll ทำให้ assert จำนวนล้ม
- ☑ AC-714 (FS-N7, กฎ 60) e2e ใหม่ `e2e/fs-n7-pdp-vid-no-scroll.spec.ts` (375×812, สินค้า seed `t-shirt`): ถือ RSC ของ `?v_id=` (ถ้ามี) จนเลื่อนลงสุดและ `mobile-cart-button` ขึ้น →
  ปล่อย → URL มี `v_id` → `scrollY` เท่าเดิมและแถบล่างยังอยู่/กดได้ และไม่มี RSC ของ `v_id` — **ล้มบน develop ทุกครั้ง** (`3069c404`: scrollY 1794 → 0, 3/3)
- ☑ AC-715 (FS-N7, กฎ 60) `fs-33-pdp-regular-price.spec.ts:152` (a) 375px ไม่แก้ test: CPU throttle ×6 `--repeat-each` บน develop ล้ม 2/10 ด้วยอาการเดียวกับ CI (`mobile-cart-button` not found
  หลัง visible) → หลังแก้ 30 รอบไม่ล้มด้วยอาการนี้; unit `core-25-pdp-option-reset.test.ts` ตรวจว่า URL เปลี่ยนด้วย History API (`router.replace` ไม่ถูกเรียก) และยังจำลอง URL ค้างได้;
  e2e ทุก spec ที่เปิด PDP ผ่าน (รายการใน `docs/evidence/r77/FS-N7-tests.txt`); `fs-n5-campaign-quota-full` สองจุดที่ assert URL ของ PDP แบบลงท้ายด้วย handle (`$`)
  เดิมผ่านเพราะ v_id มาช้า → ตรวจ path ของสินค้านั้นตามด้วย query ใดก็ได้ (`(\?|$)` แบบ `affiliate-tracking`) — ยังพิสูจน์ว่าคลิกการ์ดแล้วไป PDP ของสินค้านั้น

## Follow-up หลัง r77 — spec 03 (r78 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review r77 ตอนปิดรอบ 2026-12-26 (develop `eaf7201d`) · กฎ 61 · AC-735

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| FS-N9 | `useCardFlashReady()` (`products/components/flash-sale/index.tsx`, กฎ 55d) ไม่มีผู้ใช้ใน `src` แล้ว (GB-N40 ย้าย `LiveCardGroup` ไปใช้ `useCardFlashState`) → ลบ export + unit `fs-n3-card-flash-ready.test.tsx` (3) อ่าน `ready` ผ่าน `useCardFlashState()` + แก้ถ้อยคำกฎ 55d (spec 03) และกฎ 66 (spec 04) ที่อ้างชื่อนี้ | review #1160, #1161 | — | ☑ #1164 (train r78) (กฎ 61, AC-735) |
### Business rules (follow-up หลัง r77 — spec 03)
61. (FS-N9 — review #1160, #1161; ไม่เปลี่ยนพฤติกรรมที่ผู้ใช้เห็น) `products/components/flash-sale/index.tsx` **ไม่ export `useCardFlashReady()`** อีก (ไม่มีผู้ใช้ใน `src` หลัง GB-N40
    ย้าย `LiveCardGroup` ไปอ่าน `useCardFlashState()` — ไม่คง alias แบบกฎ 55b) · ผู้ที่ต้องรู้ว่าข้อมูลแฟลชของ `CardFlashPricesProvider` ที่ใกล้ที่สุดพร้อมหรือยังอ่าน `useCardFlashState().ready`
    (ความหมายเดิมของกฎ 55d: ไม่มี Provider → `false`) · กฎ 55d (spec 03) และกฎ 66b (spec 04) แก้ถ้อยคำให้อ้าง `useCardFlashState()` แทน

### Acceptance criteria (follow-up หลัง r77 — spec 03)
- ☑ AC-735 (FS-N9, กฎ 61) unit `apps/storefront/src/fs-n3-card-flash-ready.test.tsx` ข้อ (3) consumer อ่าน `ready` ผ่าน `useCardFlashState()` (5 เคสเดิมของ AC-590 (3) ผ่านเท่าเดิม)
  + เคสใหม่: module ไม่มี export `useCardFlashReady` และ render นอก Provider → `useCardFlashState().ready` = `false` — **ล้มบน develop** (`3b7dbeab` ยัง export);
  `git grep useCardFlashReady apps/storefront/src` เหลือเฉพาะในไฟล์ test นี้; ไม่มี e2e เปลี่ยน (ไม่มี UI เปลี่ยน)

## คำถามที่ยังเปิดอยู่
- คำถามเรื่อง guest ได้ข้อสรุปแล้ว: ต้องล็อกอินทั่วทั้งร้าน
- ~~Q1~~ ตัดสินแล้ว (owner, 2026-10-25): flash promotion ที่ยังไม่ได้บันทึก flash config (FS-5) ไม่มี exclusivity rule
  และซ้อนกับ code ได้ — ยอมรับ โดย widget ของ FS-5 ต้องเตือน promotion ที่ยังไม่มี rule
- ตัดสินแล้ว (owner, 2026-10-25): AC-8 "code ชนะ flash หลุด" ทุกลำดับการกระทำ
- ตัดสินแล้ว (owner, 2026-10-25): FS-3 depend PROMO-1 + handler รวม (กฎข้อ 8); units = quantity เต็ม (กฎข้อ 9);
  จองตอน complete ภายใต้ lock + compensation, FS-2 เหลือแค่คืนค่า (กฎข้อ 10); ข้ามเมื่อ `completed_at`, ไม่มี DB check cap (กฎข้อ 11, 12)
- ~~Q2~~ ตัดสินแล้ว (owner, 2026-10-25): ใช้ model `FlashSaleReservation` (unique `(cart_id, campaign_id)`) เก็บ units
  ที่จองจริง เพื่อให้ compensation และการคืนค่าของ FS-2 แม่นยำและ idempotent แม้ promotion/campaign ถูกแก้ภายหลัง
- ~~Q3~~ ตัดสินแล้ว (owner, 2026-10-25; ปรับ 2026-10-25): คืน flash quota (usage + `units_sold`) เมื่อ cancel หรือ refund เต็มจำนวน
  ตามเกณฑ์กฎข้อ 10 (refund รวม ≥ capture รวม และ capture > 0) ไม่ว่าจะมาจาก cancel หรือ return; refund บางส่วนไม่คืน
- ~~Q4~~ ตัดสินแล้ว (owner, 2026-10-25): ยอมรับข้อจำกัดของ preview ตามกฎข้อ 14 ใน v1
- ~~Q5~~ ตัดสินแล้ว (owner, 2026-10-25): FS-7 เอา `remaining_usage` ออก ใช้ `sold_out` + `remaining_units` แทน
- ~~Q6~~ ตัดสินแล้ว (owner 2026-10-27): **เพิ่ม collection ตัวอย่างใน seed** → task CORE-10b (spec 01 กฎข้อ 70, AC-106); e2e ของ FS-17 ยังสร้างข้อมูลเองไม่พึ่ง seed นี้;
  คำถามเดิม (รอบ 11): seed ไม่มี collection เลย → หน้าแรกของ dev/staging ไม่มี rail สินค้า
