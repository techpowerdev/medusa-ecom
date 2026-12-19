# ADR-053 ข้อมูลจังหวัด/อำเภอ/ตำบล/รหัสไปรษณีย์ไทย: vendor JSON จาก `kongvut/thai-province-data` (MIT) ไว้ที่ backend

สถานะ: proposed (planner 2026-12-20)
เกี่ยวข้อง: spec 13 (กฎ 4, 15), ADR-051 D4

## บริบท
- ฟอร์มของ owner: จังหวัด → เขต/อำเภอ → แขวง/ตำบล → รหัสไปรษณีย์ เป็น dropdown แบบ cascade; Xendit ต้องการ `city`, `province_state`, `postal_code` (ADR-051 D4)
- Medusa: Region/Country มีแค่ระดับประเทศ (`province` ของ address เป็นข้อความอิสระ) — ไม่มีข้อมูลการปกครองของไทย; ไม่พบ plugin ใน medusajs.com/integrations
- backend ต้องตรวจว่า chain จังหวัด/อำเภอ/ตำบล/รหัสไปรษณีย์สอดคล้อง (ไม่เชื่อ client) และต้องได้ชื่ออังกฤษสำหรับ Xendit → ข้อมูลต้องอยู่ฝั่ง backend อย่างน้อยหนึ่งชุด

## ทางเลือก
1. **[เลือก]** vendor ข้อมูลจาก GitHub `kongvut/thai-province-data` (MIT © 2025 Kongvut Sangkla; ที่มา: กรมการปกครอง + ไปรษณีย์ไทย; v3 มี `province`, `district`,
   `sub_district` พร้อม `name.th`/`name.en`, `zip_code` ต่อตำบล) — script `tools/th-address/build.mjs` อ่านไฟล์ของ commit ที่ pin (SHA ในไฟล์ + NOTICE) แล้วสร้าง JSON ที่ตัดเหลือ
   `{ id, th, en }` + `district_id`/`province_id` + `zip` → `apps/backend/src/modules/affiliate/data/th-address.json` (ไฟล์ generated — ไม่นับใน LOC ของ PR) + `NOTICE` (ข้อความ MIT)
   - ไม่เพิ่ม npm dependency (ไม่มี runtime code ภายนอก); อัปเดต = รัน script กับ SHA ใหม่ใน PR ที่มี diff ของข้อมูล
2. npm `thai-address-database` / `jquery.Thailand.js` database — ข้อมูลเก่า (หลายปีไม่อัปเดต) และรูปแบบบีบอัดเฉพาะ
3. `thailand-geography-json` / `geothai` (MIT) — ใช้แทนได้; เลือกข้อ 1 เพราะ schema แยกระดับตรงกับ cascade และมีชื่ออังกฤษครบ (builder ตรวจ LICENSE/จำนวนแถวอีกครั้งตอน KYC-1)
4. เรียก API ภายนอกตอนใช้งาน — เพิ่มจุดล้มและส่งข้อมูลการใช้งานออกนอกระบบ

## การตัดสินใจ
- ข้อมูลชุดเดียวที่ backend; storefront ดึงผ่าน `GET /affiliate/th-address` (ทีละระดับ — spec 13 กฎ 15) ไม่ copy เข้า storefront
- เก็บ id ของ dataset ใน profile (`province_id`, `district_id`, `subdistrict_id`) + `postal_code`; ชื่อ th/en อ่านจาก dataset ตอนแสดง/snapshot (ADR-051 D5)
- dataset อัปเดตแล้ว id เดิมหาย → ที่อยู่นั้นถือว่า "ไม่ครบ" (affiliate เลือกใหม่) — payout ที่ snapshot แล้วไม่กระทบ

## ผลที่ตามมา
- repo มีไฟล์ข้อมูล ~300–400 KB (ก่อน gzip — ตัวเลขจริงวัดตอน KYC-1); route ตอบทีละระดับจึงไม่ส่งทั้งก้อนให้ browser
- ต้องคง NOTICE/ลิขสิทธิ์ตาม MIT
