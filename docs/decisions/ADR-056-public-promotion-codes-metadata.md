# ADR-056 โค้ดส่วนลดสาธารณะ: ธง "แสดงต่อสาธารณะ" ใน `promotion.metadata` + store route อ่านอย่างเดียว

สถานะ: **accepted** (owner 2026-12-25 — Q-R76-5 = ก) · ภาคผนวก 2026-12-26: โค้ดที่ผูกกับ context ของตะกร้าไม่เป็นโค้ดสาธารณะ (Q-CORE-N41 = ข)
เกี่ยวข้อง: spec 01 หัวข้อ "Follow-up r76" (กฎข้อ 209–216, CORE-N29..N34), ADR-003, ADR-009, ADR-017, ADR-018, ADR-031

## บริบท
- owner (2026-12-25) อนุมัติ "รายการโค้ดสาธารณะในตะกร้าและหน้าชำระเงิน" — แอดมินเลือกว่าโค้ดไหนแสดงต่อสาธารณะ และห้ามหลุดโค้ด affiliate/โค้ดเฉพาะคน/โค้ดอัตโนมัติ
- Medusa 2.23.1 **ไม่มี** store route อ่านรายการ promotion (store มีแค่ `POST/DELETE /store/carts/:id/promotions` — `@medusajs/medusa/dist/api/store/carts/[id]/promotions/route.js`;
  `api/store/middlewares.js` ไม่มี matcher ของ promotion) และ Promotion module ไม่มีแนวคิด "แสดงต่อสาธารณะ"
- `Promotion` มี `metadata` (json, ตั้งแต่ 2.12 — `@medusajs/promotion/dist/models/promotion.js:46`) และ `POST /admin/promotions(/:id)` รับ `metadata`
  (`api/admin/promotions/validators.js:128,159`); หน้า detail ของ dashboard มี `MetadataSection` + ตัวแก้ `promotion-metadata-*.mjs` (แปลง `"true"` → boolean — `chunk-KUA2TO5K.mjs:378`)
- admin มี zone `promotion.details.side` (`@medusajs/admin-shared` 2.23.1) และ widget ได้ `data` = promotion จาก `LayoutComposer` (`promotion-detail-*.mjs:487-495`)
- โค้ดที่ต้องไม่หลุด: `GB-*` (link `group_buy_group`), `GBT-*` (link `group_buy_campaign`), promotion อัตโนมัติ (flash — ADR-009), promotion ที่มี rule `customer.*` (เฉพาะคน/กลุ่มลูกค้า);
  affiliate ไม่มี promotion ของตัวเองในโค้ด (spec 05 "ส่วนลดเฉพาะ affiliate … link แบบไม่บังคับ" ยังไม่สร้าง — `src/links/` ไม่มี link affiliate↔promotion) แต่แอดมินอาจสร้างโค้ดชื่อเดียวกับ `affiliate.code` ให้ affiliate แจก

## ทางเลือก
- **A. `promotion.metadata.storefront_public = true` + guard ที่ admin route ของ Medusa + store route ใหม่ที่กรองซ้ำ** — ใช้ field/หน้าแก้ของ Medusa ที่มีอยู่,
  ไม่มี model/migration ใหม่; ข้อเสีย: metadata ไม่มี type/constraint (กันด้วย guard + กรองซ้ำตอนอ่าน) และการกรอง JSON ใน DB ต้องพิสูจน์
- B. custom module `promotion_visibility` (model + module link ไป promotion) — กรอง/ทำ index ได้ชัด แต่เพิ่ม module + migration + link + workflow เพื่อ boolean ตัวเดียว (CLAUDE.md ข้อ 3)
- C. ข้อตกลงชื่อ campaign (เช่น campaign_identifier ขึ้นต้น `PUBLIC-`) — ผูกความหมายซ่อนกับ campaign (ช่วงเวลา/budget) และแอดมินลืมง่าย
- D. แสดงทุกโค้ดที่ active และไม่อัตโนมัติโดยไม่มีธง — หลุดโค้ด affiliate/โค้ดที่ตั้งใจแจกเฉพาะช่องทาง (ขัดคำสั่ง owner) — ตัดทิ้ง

## การตัดสินใจ
**A**
1. key `storefront_public` ค่า boolean `true` = แสดง; ค่าอื่น/ไม่มี key = ไม่แสดง (opt-in เท่านั้น)
2. เงื่อนไขที่โค้ด "แสดงได้" เป็น helper pure ตัวเดียวฝั่ง backend (spec 01 กฎข้อ 209) ใช้ทั้ง guard ตอนเขียน (กฎข้อ 211) และ store route ตอนอ่าน (กฎข้อ 210)
   — เขียนผ่านไม่ได้ = 400; ข้อมูลที่เปลี่ยนภายหลัง (เช่นเพิ่ม rule ลูกค้าผ่าน `/admin/promotions/:id/rules/batch`) → route อ่านกรองทิ้งเอง (ไม่พึ่ง guard อย่างเดียว)
3. store route `GET /store/promotion-codes` (สาธารณะ อ่านอย่างเดียว — CLAUDE.md ข้อ 5) query.graph promotion ครั้งเดียว + query affiliate ไม่เกินครั้งเดียว, ส่งเฉพาะ field ที่การ์ดต้องใช้
   (ไม่ส่ง id/metadata/rule) — storefront cache ด้วย `revalidate` 60 วินาทีแบบ ADR-017 (ไม่เพิ่ม infra)
4. admin ตั้งค่าได้ 2 ทาง: widget สวิตช์ใน `promotion.details.side` (spec 01 กฎข้อ 212) และ `MetadataSection` ของ Medusa — ทั้งสองผ่าน `POST /admin/promotions/:id` จึงผ่าน guard เดียวกัน
5. (ปรับถ้อยคำตาม review #1097 ก่อน merge — การตัดสินใจ A ไม่เปลี่ยน) จำนวนแถวที่อ่านต้องมีเพดานเสมอ เพราะ `GB-<token>` สะสม 1 ตัวต่อกลุ่ม (active, `is_automatic=false`) ไม่มีวันลด
   — **ห้ามอ่านทุก promotion ที่ active แล้วกรองในหน่วยความจำ** ลำดับที่ builder ต้องพิสูจน์ด้วย integration บน Medusa 2.23.1 (spec 01 กฎข้อ 210a):
   (ก) filter ใน DB `metadata: { storefront_public: true }` (JSON ของ MikroORM ผ่าน query.graph) — ใช้ได้ = จบ;
   (ข) ไม่ได้ → filter ใน DB ตัด `GB-`/`GBT-` ด้วย `code: { $not: { $ilike: … } }` (หรือรูปที่ DAL รองรับ ซึ่ง integration ยืนยัน) + `take` เพดาน `PUBLIC_PROMOTION_SCAN_LIMIT` แล้วกรอง metadata ในหน่วยความจำ;
   (ค) ทั้งสองใช้ไม่ได้ → หยุดถาม planner/owner (ทางถัดไปคือทางเลือก B — ต้องกลับมาที่ ADR นี้) — ห้ามสร้าง model/ตารางใหม่เองเพื่อหลบ

## ผลที่ตามมา
+ ไม่มี model/migration/infra ใหม่; ใช้หน้า promotion และ metadata editor ของ Medusa ได้ตรง
+ เปิด/ปิดแสดงได้ทันทีที่บันทึก (storefront เห็นภายใน ≤ 60 วินาที — ADR-017)
− metadata ไม่มี constraint: แอดมินแก้ JSON ตรงเป็นค่าแปลก (`"yes"`) = ไม่แสดง (opt-in เข้ม) — widget แสดงสถานะจริงให้เห็น
− โค้ดที่หมด budget/หมดเวลาอาจค้างในรายการ ≤ 60 วินาที — การใส่โค้ดตรวจโดย Medusa เสมอ ลูกค้าได้ข้อความใช้ไม่ได้ (spec 01 กฎข้อ 214)
− ถ้า Medusa เพิ่ม store route ของ promotion ในเวอร์ชันถัดไป ให้ทบทวน ADR นี้ตอน bump (เช็กลิสต์ spec 07)

## ภาคผนวก 2026-12-26: โค้ดที่ผูกกับ context ของตะกร้าไม่เป็นโค้ดสาธารณะ (CORE-N41, Q-CORE-N41 = ข)
- ปัญหา (review #1099): โค้ดที่มีธงและมี rule region/country/sales channel/currency ยังขึ้นรายการต่อทุกคน แต่เมื่อลูกค้ากดใช้ Medusa กลับปฏิเสธ
  route ไม่อ่านตะกร้า (ข้อ 3) และ Medusa ตรวจ rule country จาก `shipping_address` ของตะกร้า ซึ่งที่หน้า /cart ยังไม่มี (2.23.1: rule `in`/`eq` ที่ไม่มีค่าใน context จะไม่ผ่าน ส่วน `ne` ผ่าน)
  จึงกรองตาม context ให้ครบไม่ได้
- ทางเลือกที่เสนอ owner: ก) กรองใน route ตาม region/currency ที่ storefront ส่งมา และซ่อนโค้ดที่มี rule country · **ข) ไม่ให้เป็นโค้ดสาธารณะ** · ค) บอกเงื่อนไขบนการ์ด (ลูกค้ายังกดแล้วถูกปฏิเสธได้)
- **ตัดสิน ข** (owner 2026-12-26): helper ข้อ 2 เพิ่มเหตุผล `context_specific` ต่อจาก `customer_specific` โดยนับ
  (1) rule ระดับ promotion ที่ attribute เป็น `region.id`/`shipping_address.country_code`/`sales_channel_id`/`currency_code`
  (2) `application_method.currency_code` ที่มีค่าแต่ไม่ใช่สกุลเงินของ region ใดในร้าน ใช้กับทุกชนิดส่วนลด ไม่เฉพาะ fixed เพราะ `computeActions` ของ Medusa เทียบ currency ทุกชนิดเมื่อมีค่า
  ใช้ร่วมกันทั้ง route (โค้ดไม่ขึ้นรายการ), guard ของ `POST /admin/promotions(/:id)` (ตอบ 400) และ hint ของ widget (เฉพาะ (1) ซึ่งอ่านจาก `data.rules` ได้ ส่วน (2) ต้องรู้ region จึงตรวจที่ backend แล้วแสดงเป็น toast)
- โค้ดเหล่านี้ยังใช้ได้ตามปกติด้วยการพิมพ์เองหรือผ่านลิงก์ `/promo/<code>` (ลิงก์ไม่ขึ้นกับธง — spec 01 กฎข้อ 216d)
- route และ guard query region เพิ่ม**เฉพาะเมื่อ**มี `currency_code` (เพดาน query.graph จาก ≤ 2 เป็น ≤ 3 ต่อ request) ส่วน rule ที่เพิ่มภายหลังผ่าน `rules/batch` route ยังกรองทิ้งเองตามข้อ 2 — spec 01 กฎข้อ 223
