# CORE-N26 — QA evidence (spec 01 กฎข้อ 206, AC-583) — PR #1080

ทดสอบบน prod build (`NODE_ENV=production pnpm --filter backend build` + `medusa start`) ของ head 22d13287, admin login ด้วย `loginAdmin` (ไม่กรอกรหัส), ภาพซ่อนอีเมลแอดมินแล้ว

| AC | Result | Evidence |
|----|--------|----------|
| AC-583 หน้า list มี `promotion-tax-inclusive-note` (info) ข้อความตามกฎ 206a — en | pass | 01-list-en.png; e2e `core-n26-promotion-tax-note.spec.ts` ผ่าน 1/1 |
| AC-583 หน้า list — th (ข้อความมีอักษรไทย ตรง `th` ของกฎ 206a) | pass | 02-list-th.png |
| AC-583 detail fixed items → มีข้อความ VAT, ไม่มีข้อความค่าส่ง (en/th) | pass | 03-detail-fixed-items-th.png; e2e (en) |
| กฎ 206b detail fixed ค่าส่ง → `promotion-fixed-shipping-note` (warning) ข้อความกฎ 205/205e, ไม่มีข้อความ VAT (en/th) | pass | 04-detail-fixed-shipping-th.png, 05-detail-fixed-shipping-en.png |
| AC-583 detail percentage → ไม่มีทั้งสองข้อความ (`toHaveCount(0)`, en/th) | pass | ผล e2e (en) + spec QA (en/th) |

## ตำแหน่งของ widget (dashboard 2.23.1)
- list: อยู่ใต้ตาราง (ท้ายหน้า); detail: ท้ายคอลัมน์หลัก ใต้การ์ด JSON — dashboard ตัด suffix `.before` แล้ววาง widget ท้ายคอลัมน์ → follow-up ย้ายขึ้นบนสุดด้วย default layout (task ใหม่ใน spec)

## Negative/edge (นอก AC)
| กรณี | ผล |
|------|-----|
| detail fixed target `order` | ข้อความ VAT แสดง (ตามกฎ 206b) — pass |
| detail percentage ค่าส่ง | ไม่มีข้อความ — pass |
| สร้าง fixed ค่าส่งตรง (แม้ draft) | 400 ข้อความกฎ 205 |
| เปิด active ของ fixed ค่าส่ง | 400 `not_allowed` (กฎ 205e) |
| ปิดใช้งาน (inactive) fixed ค่าส่ง | 200 (กฎ 205e) |
| แก้ fixed → percentage แล้วเปิด detail | ข้อความหาย — pass |
| widget ไม่มีปุ่ม (กฎ 206c) | pass |
| กลับมาที่หน้า list | มี widget ตัวเดียว (ไม่ซ้ำ) — pass |

ไม่พบ defect
