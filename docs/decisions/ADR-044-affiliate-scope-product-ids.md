# ADR-044 ขอบเขตโปรแกรม affiliate เลือกรายสินค้าด้วย `scope.product_ids`

สถานะ: **accepted** (owner 2026-12-02 — D1 = ก (2026-11-27), D2 = ก **ยกเว้นเพดาน 100: ไม่จำกัดจำนวน** (→ D2 ฉบับแก้ด้านล่าง), D3 = ก, D4 = ก) · เสนอโดย planner รอบ 57
เกี่ยวข้อง: spec 05 กฎ 16, 29, 37a, Q16 (2026-10-27 = ก: `variant_ids` แก้ผ่าน API) · หัวข้อ "Follow-up รอบ 57" (กฎ 53–55, AC-273–AC-278, AF-29..31) · spec 04 GB-6b2/GB-6e (product picker) ·
spec 08/ADR-018 (ลำดับ dashboard → `@medusajs/ui`), ADR-031 (i18n admin)

## บริบท
- owner (2026-11-27): โปรแกรม affiliate ต้อง "เลือกเฉพาะบางสินค้าได้" ใน admin — ใช้ **`product_ids`** (ไม่แปลงเป็น `variant_ids`) เพื่อให้ variant ที่เพิ่มภายหลังของสินค้านั้นอยู่ในโปรแกรมอัตโนมัติ
- ปัจจุบัน: `AffiliateProgram.scope` เป็น JSON `{ all, variant_ids?, collection_ids?, category_ids? }` (ไม่มี column แยก — เพิ่ม key ไม่ต้อง migration);
  validator `ProgramScope` เป็น `.strict()` (key ใหม่ต้องเพิ่มใน validator); คำนวณที่ `isLineItemInScope` (`modules/affiliate/utils/commission.ts`) ใช้ทั้งคิดค่าคอม (AF-3)
  และ `/affiliate/products` (`variantsInScope`, `productFiltersForScope` — กฎ 16 "ต้องใช้กฎเดียวกัน"); line item ของ order มี `product_id` อยู่แล้ว (`attribute-order.ts` query `items.product_id`)
- admin: ฟอร์มโปรแกรมเลือก collection/category ด้วย `Combobox` + `useComboboxData` ของ dashboard; `variant_ids` แสดงเป็นจำนวน (Q16);
  picker สินค้ามีอยู่แล้วที่ `src/admin/components/group-buy/product-picker.tsx` (GB-6b2: `useProducts` ของ dashboard + `DataTable` ของ `@medusajs/ui`, single select) — ผู้ใช้ที่สองจึงย้ายเป็น common ได้ตาม CLAUDE.md
- Medusa: Promotion module เก็บ target rule แบบ `items.product.id in [...]` (ระดับ product) — แนวเดียวกับข้อเสนอ; ไม่มี module ขอบเขตให้ affiliate (โปรแกรมเป็น custom module ของเรา)

## ทางเลือกและข้อเสนอ

### D1 — เก็บอย่างไร (owner ตัดสินแล้ว)
- **ก (owner 2026-11-27)** เพิ่ม `scope.product_ids?: string[]` — union กับ key เดิม (`variant_ids ∪ product_ids ∪ collection_ids ∪ category_ids`); line item อยู่ในขอบเขตเมื่อ `product_id ∈ product_ids` — variant ใหม่ครอบอัตโนมัติ
- ข แปลงสินค้าที่เลือกเป็น `variant_ids` ตอนบันทึก (ไม่แก้ backend) — variant ที่เพิ่มภายหลังหลุด ✕

### D2 — validation ของ `product_ids` (ฉบับ accepted — owner 2026-12-02: ไม่จำกัดจำนวน)
- **ก (accepted, ไม่มีเพดาน)** validator: array ของ id ไม่ว่าง ไม่ซ้ำ **ไม่จำกัดจำนวน** (`invalid_data` เมื่อซ้ำ/ว่าง); workflow สร้าง/แก้โปรแกรมเพิ่ม step อ่านอย่างเดียว `validate-affiliate-scope-products`
  — id ที่ไม่มีอยู่ (รวมที่ soft-delete) → `MedusaError.INVALID_DATA` ข้อความระบุ id (สูงสุด 20 ตัวแรก + จำนวนที่เหลือ) และไม่สร้าง/ไม่แก้โปรแกรม;
  ตรวจเฉพาะ id **ที่เพิ่มใหม่** (สร้าง = ทุกตัว; แก้ = ตัวที่ไม่อยู่ใน `scope.product_ids` เดิม) — id เดิมที่สินค้าถูกลบไปแล้วไม่ทำให้บันทึกล้ม
  **รองรับจำนวนมาก** (ไม่มีเพดาน):
  1. อ่านสินค้าแบบเป็นชุด: `query.graph({ entity: "product", fields: ["id"], filters: { id: chunk } })` ชุดละ ≤ 1,000 id (กันเพดาน bind parameter 65,535 ของ Postgres และ query ยาว) วนจนครบ
  2. `/affiliate/products`: เมื่อ `product_ids` > 1,000 แยก query สินค้าของ `product_ids` เป็นชุดละ ≤ 1,000 แล้ว union กับผลของ key อื่น (ไม่ใส่ id ทั้งหมดใน `$or` เดียว)
  3. คิดค่าคอม: `isLineItemInScope` ตรวจสมาชิกด้วย `Set` (สร้างครั้งเดียวต่อโปรแกรมต่อการคำนวณ) ไม่ใช้ `Array.includes` ต่อ line
  4. body ของ `POST /admin/affiliate/programs(/:id)`: **ต้องตั้ง** `bodyParser: { sizeLimit }` (≥ 1 MB) ที่ entry `POST` ของสอง route นี้ใน `src/api/admin/affiliate/middlewares.ts` — ค่าเริ่มต้นของ body-parser 100kb ไม่พอสำหรับ 10,000 id (~340 KB); `MiddlewareRoute.bodyParser.sizeLimit` มีใน `@medusajs/framework@2.23.1`
  5. admin: รายการ "สินค้าที่เลือก" แบ่งหน้าฝั่ง client (หน้าละ 10) แล้วดึงชื่อ/รูปเฉพาะ id ของหน้านั้นด้วย `useProducts({ id: pageIds })` — query string เล็กเสมอ
- ข ไม่ตรวจว่ามีอยู่จริง (เหมือน `collection_ids`/`category_ids` ปัจจุบัน) — id พิมพ์ผิดผ่าน API เงียบ
- ~~ค เพดาน 100 สินค้า~~ (ข้อเสนอเดิมของ planner — owner ไม่รับ)

### D3 — picker ใน admin
- **ก (เสนอ)** ย้าย `group-buy/product-picker.tsx` → `src/admin/components/common/product-picker.tsx` (ผู้ใช้ที่สอง) — คง `useProducts` ของ dashboard + `DataTable`/`useDataTable` ของ `@medusajs/ui`;
  prop `mode: "single" | "multiple"`, `value: string[]`, `data-testid`; โหมด multiple มี "สินค้าที่เลือก" (แบ่งหน้า — D2 ข้อ 5) แสดงด้วย `ProductCell` ของ `@medusajs/dashboard/components` (รูปย่อ + ชื่อ — ไม่ประกอบ `Thumbnail` + ชื่อเอง) + ปุ่มลบ `IconButton` ของ `@medusajs/ui`;
  ตารางเลือกใช้ `ProductCell`/`ProductStatusCell` ในคอลัมน์ชื่อ/สถานะ (id ที่หาไม่พบ = แถว "สินค้าถูกลบแล้ว" ข้อความ + id ย่อ + ปุ่มลบ — spec 05 กฎ 55b); ตารางเลือกในโหมด multiple มีช่อง "เลือกทั้งหน้า" ของ `DataTable`; ข้อความย้ายไป namespace `ecom-common` (ค่า `en` เท่าเดิมทุกตัวอักษร — e2e GB ไม่ต้องแก้)
  เหตุที่ไม่ใช้ `Combobox` multiple ของ dashboard (แบบเดียวกับ collection/category): owner ขอ picker ของ GB และให้ "แสดง/ลบสินค้าที่เลือกได้" — `Combobox` ปิดอยู่แสดงแค่จำนวน
  ไม่แสดงชื่อ/รูปของที่เลือก; dashboard ไม่ export product picker/`ProductTable` ให้ extension — export แค่ cell `ProductCell`/`ProductStatusCell` ซึ่งใช้ (ตรวจ `@medusajs/dashboard@2.23.1` `dist/components.d.ts`)
- ข `Combobox` (multiple) + `useComboboxData` (`sdk.admin.product.list`) — โค้ดน้อยสุด เหมือน collection/category แต่ไม่เห็นรายการที่เลือกตอนปิด
- ค เขียน picker ใหม่สำหรับ affiliate — ซ้ำกับของ GB (ขัด CLAUDE.md ข้อ 1/3)

### D4 — `variant_ids` เดิม (Q16)
- **ก (เสนอ)** คงตาม Q16: แก้ผ่าน API เท่านั้น, ฟอร์มแสดงจำนวนและส่งค่าเดิมกลับทั้งก้อน; ไม่แปลง `variant_ids` เดิมเป็น `product_ids`
- ข แปลง `variant_ids` เดิมเป็นสินค้าแม่แล้วล้าง — เปลี่ยนความหมายของโปรแกรมเดิม (ครอบ variant อื่นของสินค้าเดียวกันเพิ่ม) ✕

## การตัดสินใจ
D1 = ก (owner 2026-11-27) · D2 = ก ไม่จำกัดจำนวน + รองรับจำนวนมากตามข้อ 1–5 (owner 2026-12-02) · D3 = ก · D4 = ก — รายละเอียดเป็นกฎ 53–55 ของ spec 05

## ผลที่ตามมา
+ admin เลือกสินค้ารายตัวได้ใน UI; variant ใหม่ของสินค้าที่เลือกได้ค่าคอมโดยไม่ต้องแก้โปรแกรม
+ ไม่มี migration (JSON) และไม่มี route ใหม่; picker ตัวเดียวใช้สองที่ (GB, affiliate)
− `scope` มี 4 รายการ union — การ์ดใน portal/การคิดค่าคอมต้องใช้ `isLineItemInScope` ตัวเดียวต่อไป (กฎ 16)
− ไม่มีเพดานจำนวน: โปรแกรมที่มีสินค้าหลักพันทำให้ validation/portal ต้อง query เป็นชุด (D2 ข้อ 1–2) และ JSON `scope` ใหญ่ขึ้น (อ่านทุกครั้งที่คิดค่าคอม — ยอมรับ; ถ้าวัดแล้วช้าต้องเป็น ADR แยก เช่นตาราง link)
− โปรแกรม published ที่แก้ `product_ids` มีผลกับ order ที่ attribute หลังบันทึกเท่านั้น (entry เดิมไม่คิดใหม่ — ตามกฎ 5 append-only)
