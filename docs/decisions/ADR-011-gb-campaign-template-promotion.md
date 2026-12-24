# ADR-011 ส่วนลด/ขอบเขตสินค้าระดับแคมเปญ group buy เก็บใน promotion "ต้นแบบ" (draft) แล้ว clone ต่อกลุ่ม

สถานะ: accepted (owner อนุมัติ 2026-10-25 พร้อมค่าเริ่มต้นของ Q5–Q7 ใน spec 04)
เกี่ยวข้อง: spec 04 (GB-2a, GB-2b, GB-3), ADR-004, ADR-009, `docs/design/data-model.md` (module `group_buy`)

## บริบท
spec 04 ให้ `createGroupWorkflow` สร้าง promotion `GB-<token>` ต่อกลุ่ม (ADR-004) แต่ Data model บอกว่า discount
type/value และ product scope "อยู่ที่ Medusa campaign + promotion ที่ลิงก์ไว้ ไม่ทำซ้ำในโมดูลเรา" ปัญหาคือ
Medusa campaign ไม่มี field ส่วนลด และ promotion มีเฉพาะระดับกลุ่ม — ตอนสร้างแคมเปญ (โดยเฉพาะ `group_mode=team`
ที่ยังไม่มีกลุ่มเลยจนลูกค้าสร้างเอง) จึงไม่มีที่เก็บค่าส่วนลดและ scope ที่ `createGroupWorkflow` จะใช้

ข้อเท็จจริงที่ตรวจจาก source Medusa 2.22.1 (`@medusajs/promotion`, `@medusajs/core-flows`):
- `Promotion.status` เป็น enum `draft | active | inactive` **ค่าเริ่มต้นคือ `draft`**
- `computeActions` (ใช้โดย `updateCartPromotionsWorkflow`) ดึง promotion ผ่าน `listActivePromotions_` ซึ่งกรอง
  `status = active` และช่วง `starts_at/ends_at` ของ campaign → promotion ที่เป็น `draft` **ไม่สร้าง adjustment
  ใดๆ บน cart** แม้จะใส่ code ได้ (`getPromotionCodesToApply` ตรวจแค่ว่า code มีอยู่)
- promotion มี `campaign_id`, `application_method` (+ `target_rules`), `rules`, `metadata`; code unique

## ทางเลือก
A. **promotion "ต้นแบบ" (template) ต่อแคมเปญ**: `status=draft`, `is_automatic=false`, อยู่ใน Medusa campaign
   ของแคมเปญ group buy; `createGroupWorkflow` clone `application_method` (+ `target_rules`), `rules`,
   `is_tax_inclusive`, `campaign_id` ไปเป็น `GB-<token>` ที่ `status=active`
B. เก็บ discount type/value และ scope เป็นคอลัมน์ใน `GroupBuyCampaign` (+ migration)
C. ใช้ promotion ของกลุ่มแรกเป็นต้นแบบ

## การประเมิน
| เกณฑ์ | A | B | C |
|---|---|---|---|
| ห้ามสร้างซ้ำสิ่งที่ Medusa มี (CLAUDE.md ข้อ 1) | ผ่าน — ส่วนลดและ scope ยังเป็น Medusa promotion, แก้ไขได้ด้วยหน้า promotion ของ Medusa admin | ไม่ผ่าน — ต้องจำลองโครงสร้าง application method/target rules เอง + ฟอร์ม admin เอง | ผ่าน |
| Data model "never duplicated" | ผ่าน — โมดูลเราเก็บแค่ link | ขัดโดยตรง | ผ่าน |
| ADR-004 (1 code ต่อกลุ่ม ผ่าน Promotion module, ส่วนลดถูก freeze ใน draft order) | ผ่าน | ผ่านแต่ต้องแปลงคอลัมน์เป็น promotion ทุกครั้ง | ผ่าน |
| ADR-009 (`GB-*` เป็น code `is_automatic=false`; exclusivity ผ่าน context rule) | ผ่าน — ต้นแบบไม่ใช่ `GB-*` และเป็น draft จึงไม่มีผลกับ cart | ผ่าน | ผ่าน |
| `group_mode=team` (ยังไม่มีกลุ่ม) | ผ่าน | ผ่าน | **ไม่ผ่าน** — ไม่มีต้นแบบจนกว่าจะมีกลุ่ม |

## การตัดสินใจ
เลือก A
1. `createGroupBuyCampaignWorkflow` สร้าง Medusa campaign (ต้องมี `ends_at`) + promotion ต้นแบบด้วย
   `createPromotionsWorkflow`: `status: "draft"`, `is_automatic: false`, `campaign_id` = campaign นั้น,
   `code: "GBT-<random 12 ตัว>"` (ห้ามขึ้นต้นด้วย `GB-` เพื่อไม่ชนกฎ `GB-*` ของ ADR-009) แล้วผูกด้วย module link
   `group_buy_campaign ↔ promotion` (ชื่อ link: template, one-to-one) — link นี้คือ marker ว่าตัวไหนเป็นต้นแบบ
   ไม่ใช้ metadata
2. `createGroupWorkflow` อ่านต้นแบบผ่าน `query.graph` (link) แล้วสร้าง `GB-<token>` ด้วย `createPromotionsWorkflow`
   โดยระบุ **`status: "active"` อย่างชัดเจน** (ค่าเริ่มต้นของ Medusa คือ `draft`) compensation = ลบ promotion
3. ต้นแบบต้องคงเป็น `draft` ตลอดอายุแคมเปญ; การแก้ส่วนลด/scope ทำผ่านหน้า promotion ของ Medusa admin
   และ **มีผลเฉพาะกลุ่มที่สร้างหลังจากนั้น** (กลุ่มเดิมถือ promotion ของตัวเอง; draft order ที่สร้างแล้วถูก freeze อยู่แล้ว)
4. การตรวจ "cart มีเฉพาะสินค้าในขอบเขตแคมเปญ" ใน `joinGroupWorkflow` อ่าน `target_rules` จาก promotion ของกลุ่ม
5. ช่วงเวลาใช้งานของ `GB-*` ถูกคุมโดย `starts_at/ends_at` ของ Medusa campaign (`listActivePromotions_`) — นอกช่วงนี้
   code ใส่ได้แต่ไม่มี adjustment ดังนั้น `createGroupWorkflow`/`joinGroupWorkflow` ต้องตรวจช่วงเวลาเอง (400 `NOT_ALLOWED`)
   และ `joinGroupWorkflow` ต้องยืนยันว่า cart มี adjustment ของ `GB-<token>` ก่อนสร้าง draft order (spec 04 กฎข้อ 10, AC-23)

## ผลที่ตามมา
+ ไม่ต้องมีคอลัมน์ส่วนลด/scope และไม่ต้องสร้างฟอร์มส่วนลดเองใน admin — ใช้ editor promotion ของ Medusa
+ ทำงานเหมือนกันทั้ง pool และ team; ไม่ต้องมี migration ใหม่ใน `group_buy` นอกจาก link
− **ห้ามพึ่ง budget ของ Medusa campaign** (และ `limit`/`used` ของ promotion) เพื่อจำกัดแคมเปญ group buy: Medusa บันทึก
  usage เฉพาะใน `completeCartWorkflow` แต่ flow ของเราสร้าง draft order ด้วย `createOrderWorkflow` แล้ว convert ภายหลัง
  จึงไม่มีการบันทึก usage — เพดานทั้งหมดใช้ `max_total_orders` / `max_units_per_person` ของ `GroupBuyCampaign` (ADR-009)
− ต้นแบบปรากฏในรายการ promotion ของ Medusa admin; ถ้า admin เปลี่ยนเป็น `active` เอง code `GBT-*` จะใช้ได้
  โดยไม่ต้องเข้ากลุ่ม — บรรเทาด้วย code แบบสุ่มเดาไม่ได้ และ widget/หน้า GB-6 แสดงคำเตือน (ไม่เพิ่ม hook)
− ลูกค้าที่รู้ code `GBT-*` แล้วใส่ลง cart จะไม่ได้ส่วนลด แต่ hook `setPromotionContext` ของ ADR-009 จะนับเป็น
  code (`is_automatic=false`) ทำให้ส่วนลด flash หลุด — ผลกระทบเฉพาะตัวผู้ใส่เอง ยอมรับได้
− การ clone ต้อง map field ให้ครบ (`application_method.type/target_type/allocation/value/currency_code/max_quantity/
  target_rules`, `rules`, `is_tax_inclusive`); ถ้า Medusa เพิ่ม field ในอนาคตต้องตามแก้ — ครอบด้วย integration test
  (spec 04 AC-20b)

## หมายเหตุเพิ่มเติม (owner, 2026-10-26) — ไม่เปลี่ยนการตัดสินใจข้างบน
- ค่าเริ่มต้นของ Medusa สำหรับ `Promotion.is_tax_inclusive` คือ `false` แต่ราคา THB ของร้านรวม VAT แล้ว ส่วนลด `fixed` ของต้นแบบที่สร้างด้วย
  ค่าเริ่มต้นนั้นจะลดยอดที่ลูกค้าจ่ายมากกว่าตัวเลขที่ admin กรอก (≈ ×1.07)
- จึงให้ `createGroupBuyCampaignWorkflow` และ validator ของ `POST /admin/group-buy/campaigns` ใช้ `is_tax_inclusive: true` เมื่อไม่ได้ส่งมา
  admin ส่ง `false` หรือแก้ที่หน้า promotion ของ Medusa admin ได้ (ข้อ 3: มีผลเฉพาะกลุ่มที่สร้างหลังจากนั้น); การ clone ไป `GB-<token>`
  คัดลอก `is_tax_inclusive` ตามเดิม (ข้อ 2) — ส่งมอบใน spec 04 GB-2c (กฎข้อ 12, AC-20c)

## ภาคผนวก r73 (2026-12-25) — `is_tax_inclusive` ของ promotion fixed ทุกตัวที่สร้าง/แก้ผ่าน route ของ Medusa
สถานะ: **proposed** (รอ owner ตอบ Q-R73-1, Q-R73-2 ใน spec 01 หัวข้อ "Follow-up r73") · ส่งมอบใน spec 01 กฎข้อ 198 (CORE-N18)

### Context
- owner ทดสอบแล้วพบโค้ดลด ฿100 หักจริง ฿107 และแฟลชเซล ฿150 หักจริง ฿160.50 — promotion ที่สร้างที่หน้า promotion ของ Medusa (code ทั่วไป และ flash ตาม ADR-003) ใช้ค่าเริ่มต้นของ dashboard
- `@medusajs/dashboard` 2.23.1 ฟอร์มสร้างตั้ง `is_tax_inclusive: false` และ**ส่ง key นี้เสมอ** (`promotion-create-*.mjs:300,380`); ฟอร์มแก้ส่งเสมอเช่นกัน (`promotion-edit-details-*.mjs:103`)
  → การตั้ง default ฝั่ง backend "เมื่อไม่ส่ง" (แบบหมายเหตุ 2026-10-26 ของ GB) ไม่มีผลกับหน้านี้
- เดิม spec 01 กฎข้อ 122 + Q-C11 = ก (2026-11-18) ให้พึ่งคู่มือ `docs/guides/admin-promotions.md` — ผลทดสอบแสดงว่าพลาดได้จริง
- ราคา THB ของร้านรวม VAT (price preference ระดับ currency — `seed.ts:149`); Medusa คิด fixed ที่ `false` เป็นยอดก่อนภาษี (×1.07 บนสินค้าที่รวมภาษี); percentage ไม่กระทบ

### Options
1. middleware ของเราบน `POST /admin/promotions` และ `POST /admin/promotions/:id` **เขียนทับ** เป็น `true` เมื่อ fixed + สกุลรวมภาษี + migration script แก้ promotion เดิม (ยกเว้น `GB-*`)
2. middleware **ปฏิเสธ 400** เมื่อ fixed + `false` (ฟอร์มเริ่มที่ false → error ทุกครั้งที่สร้างจนกว่าจะเปิดสวิตช์) + migration script
3. widget เตือนที่ zone `promotion.details.before` (ไม่กัน — เตือนหลังสร้าง)
4. คงเดิม (คู่มือ)

### Decision (เสนอ)
ทางที่ 1 — กันได้จริงโดยไม่สร้าง UI ใหม่และไม่ทำให้ฟอร์มของ Medusa ใช้ยาก; แก้ของเดิมด้วย migration script (รันครั้งเดียวต่อ DB) โดยไม่แตะ `GB-*` (ส่วนลดของกลุ่มล็อก — ADR-026);
ต้นแบบ `GBT-*` อยู่ใต้กฎเดียวกันเมื่อแก้ที่หน้า promotion (มีผลกับกลุ่มใหม่ — ข้อ 3) ตามคำตอบ Q-R73-2; API `POST /admin/group-buy/campaigns` ไม่ผ่าน route นี้
— **เปลี่ยนประโยค "admin ส่ง `false` หรือแก้ที่หน้า promotion ของ Medusa admin ได้" ของหมายเหตุ 2026-10-26** เป็น "admin ส่ง `false` ได้เฉพาะ API ของ group buy" (ถ้า Q-R73-2 = ก)

### Consequences
+ ส่วนลด fixed ของร้านเท่ากับตัวเลขที่ admin กรอกเสมอ (code, flash, ต้นแบบ GB)
− สวิตช์ "Does promotion include taxes?" ของ dashboard ยังแสดงและกดปิดได้ แต่บันทึกแล้วกลับเป็น True (หน้า detail แสดงค่าจริง) — คู่มือบอกไว้; ถ้าวันหน้าขายสกุลที่ไม่รวมภาษี middleware ไม่แตะสกุลนั้น
− แตะ `src/api/middlewares.ts` (จุดที่เคย conflict) และ test control ของ CORE-64 (`false` ผ่าน route) ต้องย้ายไปสร้างด้วย workflow ตรง
− ตอน bump Medusa: ตรวจว่า dashboard/route ยังใช้ field `is_tax_inclusive` ชื่อเดิม และ route ใหม่ที่แก้ promotion (ถ้ามี) อยู่ใต้ matcher เดิม (ต่อจาก "ผลที่ตามมา" ของ ADR-026)
