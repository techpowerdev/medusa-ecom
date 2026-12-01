# ADR-041 Flash sale: หาสินค้าของแคมเปญจาก target rule ของ promotion (การ์ดหน้าแรก + หน้า "ดูทั้งหมด")

Status: accepted (owner 2026-12-02 — Q-R56-1 = ก ทาง A + หน้า (i); Q-R56-2 = ก ใหม่ก่อน, Q-R56-3 = ก ป้าย muted — spec 03 "Open questions (รอบ 56)")
วันที่: 2026-12-02 · spec: `docs/spec/03-flash-sale.md` หัวข้อ "Follow-up รอบ 56" (กฎข้อ 47–52, AC-215–AC-223, FS-42–FS-44)
ตรวจบน develop `97211f94` · Medusa `2.23.1` (source ใน `node_modules`)
เกี่ยวข้อง: ADR-003 (flash sale บน Promotion module — คงเดิม: ราคายังมาจาก Promotion module), ADR-017 (cache แคตตาล็อก revalidate 60 — ใช้ตาม),
spec 01 กฎข้อ 15 (search index — ไม่เพิ่ม field), spec 04 กฎข้อ 29a (การ์ดแคมเปญบนหน้าแรก)

## Context
- owner (2026-12-02): การ์ดแคมเปญ flash บนหน้าแรกแสดง "แถวสินค้า 3–4 ชิ้น" (รูป, ชื่อ, ราคาปกติขีดฆ่า + ราคา flash) และถ้าแคมเปญมีสินค้ามากกว่านั้นมีลิงก์
  "ดูทั้งหมด" ไปหน้ารายการสินค้าที่กรองเฉพาะแคมเปญนั้น
- ตอนนี้ไม่มีที่ไหนรู้ว่า "แคมเปญนี้มีสินค้าอะไร": `GET /store/flash-sales/active` (FS-4) คืนแคมเปญ + ราคา flash ของ variant **ที่ส่งมาถาม** เท่านั้น;
  แคมเปญผูก automatic promotion ได้หลายตัว และเป้าหมายอยู่ใน `application_method.target_rules`
- Medusa 2.23.1 **ไม่มี** API "promotion → สินค้าที่เข้าเงื่อนไข": store ไม่มี route promotion; admin มีแค่ `rule-attribute-options`/`rule-value-options`
  (ตัวเลือกให้ฟอร์ม) — ตรวจ `@medusajs/medusa/dist/api/{store,admin}/promotions/**`
- ฟอร์ม promotion ของ Medusa admin (`rule-attributes-map.js`) ให้ target rule ได้ 5 attribute: `items.product.id`, `items.product.categories.id`,
  `items.product.collection_id`, `items.product.type_id`, `items.product.tags.id` และ operator `in`/`eq`/`ne`; ข้อมูลที่สร้างผ่าน API (seed/e2e) ใช้
  `items.product_id`, `items.variant_id` ด้วย (spec 03 กฎข้อ 17)
- `/store` อ่านจาก search index (`@medusajs/search-postgres` ผ่าน `/store/search`) — กรองตามแคมเปญไม่ได้ถ้าไม่เพิ่ม field ใน index
- หน้า collection ใช้ `PaginatedProducts` ซึ่งรับ `productsIds` อยู่แล้ว (`listProductsWithSort` ดึงสูงสุด 100 ตัวแล้วเรียง/แบ่งหน้าเอง — พฤติกรรม starter)
  และแสดงราคา flash บนการ์ดผ่าน `getCardFlashPrices` (FS-13)

## Options
**A. backend แปลง target rule เป็นตัวกรองสินค้า (แนะนำ)** — route ใหม่ `GET /store/flash-sales/:campaign_id/products` อ่าน promotion ที่ active ของแคมเปญ
แปลง rule `in`/`eq` ของ 7 attribute ข้างบนเป็นตัวกรอง `query.graph` ของ product (AND ข้าม rule, OR ภายในค่า), union ข้าม promotion, กรอง published +
sales channel ของ publishable key แล้วคืน `product_ids` + `count`; promotion ที่มี rule นอกชุดนี้ (เช่น `ne`) = "แปลงไม่ได้" → ไม่ให้สินค้า (+ log warn)
- ข้อดี: query เดียวต่อ promotion, ไม่มี model/infra ใหม่, ไม่ต้องให้แอดมินกรอกซ้ำ, แคมเปญที่แก้ promotion แล้วการ์ดตามเองภายใน ≤ 90 วินาที (ADR-017)
- ข้อเสีย: ตีความ rule ซ้ำกับ Promotion module สำหรับ `in`/`eq` (ความหมายตรงไปตรงมา — กันด้วย integration ที่เทียบกับ preview ของ Medusa ทุก attribute, AC-217);
  แคมเปญที่ใช้ `ne` ("ทุกอย่างยกเว้น") ไม่มีแถวสินค้า/หน้า "ดูทั้งหมด" ว่าง (การ์ดยังแสดงแบบเดิม) — เพิ่มได้ภายหลังถ้าต้องการ
- ราคาบนการ์ดยังมาจาก Promotion module ผ่าน `/active?variant_ids=` (FS-4) — สินค้าที่ rule แปลงได้แต่ Medusa ไม่ให้ส่วนลด (เช่น rule ระดับ cart อย่าง
  customer group) แสดงราคาปกติ ไม่มีราคาผิด

**B. ให้ Promotion module ตัดสินด้วย `computeActions` บน cart สังเคราะห์ที่มีทุก variant ของแคตตาล็อก** — ความหมายตรงกับ Medusa 100% (รวม `ne`)
- ข้อเสีย: งานโตตามจำนวน variant ทั้งร้านทุก request; allocation `across`/budget แบบ `spend` ของแคมเปญทำให้ผลกับ cart ใหญ่เพี้ยน (ส่วนลดรวมเกิน budget →
  Medusa ตัดทั้ง promotion → แคมเปญดูเหมือนไม่มีสินค้า); ต้องแบ่ง chunk + จำกัด concurrency แบบ FS-4

**C. แอดมินเลือกสินค้าที่จะโชว์เองใน `FlashSaleConfig` (`featured_product_ids` + picker ใน widget)**
- ข้อดี: แอดมินคุมลำดับ/ชุดที่โชว์ได้
- ข้อเสีย: model + migration + admin UI ใหม่; ข้อมูลซ้ำกับ promotion rule และ drift ได้ (โชว์สินค้าที่ไม่ได้ลดจริง หรือแก้ promotion แล้วลืมแก้ list);
  หน้า "ดูทั้งหมด" ยังต้องใช้ A อยู่ดีถ้าจะให้ครบทุกชิ้น

**D. เพิ่ม `flash_campaign_ids` ใน search index แล้วกรองบน `/store`**
- ข้อเสีย: index ต้อง sync ใหม่เมื่อ promotion/rule/campaign เปลี่ยน (ไม่มี event ต่อ rule ที่ชัด), ขัดลำดับ release ของ spec 01 กฎข้อ 15 ที่ FS-14 เลี่ยงไว้,
  แคมเปญหมดเวลาแล้ว index ยังค้างจนกว่าจะ sync; ขอบเขตใหญ่เกินงานการ์ด

**หน้า "ดูทั้งหมด"** (ตัดสินคู่กัน): (i) หน้าใหม่ `/<cc>/flash-sales/<campaign_id>` ใช้ `PaginatedProducts` + `RefinementList` (sort) แบบหน้า collection โดยส่ง
`productsIds` จาก route ของ A (**แนะนำ** — ใช้ของ starter ทั้งหมด, ราคา flash/ป้าย sold out บนการ์ดมาฟรีจาก FS-13/FS-41) หรือ (ii) `/store?flash=<id>` —
ทำไม่ได้โดยไม่มี D

## Decision (accepted owner 2026-12-02)
A + หน้า (i):
1. route สาธารณะแบบอ่านอย่างเดียว `GET /store/flash-sales/:campaign_id/products?limit=&offset=` → `{ product_ids, count, limit, offset }` (spec 03 กฎข้อ 47–48)
   ใน workflow `get-flash-sale-products` (ข้าม module promotion/product/flash_sale — CLAUDE.md ข้อ 2) ไม่มี model/link/infra ใหม่
2. แปลงเฉพาะ `in`/`eq` ของ `items.product.id`, `items.product_id`, `items.variant_id`, `items.product.collection_id`, `items.product.categories.id`,
   `items.product.tags.id`, `items.product.type_id`; อย่างอื่น = แปลงไม่ได้ → promotion นั้นไม่ให้สินค้า + `logger.warn` (id ของ promotion เท่านั้น)
3. ราคาบนการ์ด/หน้า "ดูทั้งหมด" ใช้ preview เดิมของ FS-4 (Promotion module) — ไม่คำนวณราคาใหม่
4. หน้า "ดูทั้งหมด" = (i); เพดาน 100 สินค้าต่อแคมเปญเท่ากับหน้า collection ของ starter

## Consequences
- แอดมินที่ตั้ง flash ด้วย rule `ne` จะเห็นการ์ดไม่มีแถวสินค้า → เพิ่มคำเตือนใน `docs/guides/admin-promotions.md` (FS-42)
- ตอน bump Medusa: ถ้า `rule-attributes-map` เพิ่ม attribute ใหม่ ให้เพิ่มใน mapper หรือยอมรับว่าแปลงไม่ได้ (integration AC-217 เทียบกับ preview จับความหมายเปลี่ยน)
- แคมเปญที่มีสินค้า > 100 ชิ้น หน้า "ดูทั้งหมด" แสดง 100 ชิ้นแรกตามลำดับของกฎข้อ 48 (`count` จาก route ยังเป็นจำนวนจริง ≤ 1000)
- ถ้าภายหลังต้องการให้แอดมินคุมสินค้าที่โชว์ → ต่อยอดด้วย C เฉพาะการ์ด (ADR ใหม่) โดยหน้า "ดูทั้งหมด" ยังใช้ A
