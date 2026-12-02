# QA — AF-30 (PR #733) ย้าย product picker ของ group buy เป็น common

- spec: `docs/spec/05-affiliate.md` กฎ 55/55a, AC-276; ADR-044 D3
- commit `8b5ff729`, backend production build (`NODE_ENV=production`) admin เท่านั้น

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-276 | e2e GB ชุดเดิมผ่านโดยไม่แก้: `group-buy-admin-form` (9), `admin-create-double-submit` (12), `admin-i18n-group-buy` (2) | pass (23/23) | Playwright / CI artifact `e2e-evidence-<i>` |
| AC-276 | picker แสดง `ProductCell` (รูปย่อโหลดจริง naturalWidth > 0, placeholder เมื่อไม่มีรูป) + ชื่อ, คอลัมน์สถานะเป็น badge ของ `ProductStatusCell` | pass | ac276-picker-en.png, ac276-picker-th.png |
| AC-276 | ค้นหา 7 รายการ → 5 แถว/หน้า, Next → 2 แถว; เลือกหน้า 2 แล้วค้นหาและเลือกตัวอื่น → เหลือตัวเดียว (single) | pass | ac276-picker-en.png |
| AC-276 | ไม่เลือกสินค้าแล้ว submit → `gb-product-required-error` ข้อความเดิม ไม่มี POST | pass | ac276-picker-en.png |
| AC-276 | dblclick save → POST 1 ครั้ง (200), `target_rules` = [สินค้าที่เลือก], แคมเปญใหม่ 1 แถว | pass | สคริปต์ qa |
| AC-276 | ข้อความ en/th ของ picker เท่าค่า `ecom-group-buy.picker.*` บน develop ทุกตัวอักษร | pass | ac276-picker-en.png, ac276-picker-th.png |
| AC-276 | unit `product-picker`, `medusa-ui` (static), `i18n-group-buy` | pass | jest |

## Edge case
- กด save รัว (dblclick, ⌘+Enter, Enter ค้าง) → POST 1 ครั้งทุกกรณี — pass
- เลือก A แล้วเลือก B (ข้ามหน้า/ข้ามการค้นหา) → เหลือ B ตัวเดียว — pass
- สินค้า draft → badge สีเทา "Draft"/"ฉบับร่าง"; ไม่มี thumbnail → placeholder ของ dashboard — pass
- ข้อสังเกต (ไม่ใช่ defect): ป้ายสถานะ en เปลี่ยนจาก "published"/"draft" เป็น "Published"/"Draft" (คำแปลของ dashboard ตามกฎ 55); th ยัง "เผยแพร่"/"ฉบับร่าง"

## ข้อจำกัด
- error ตอนไม่เลือกสินค้าและการ save ทดสอบใน browser เฉพาะ en (`fillDatePicker` รองรับรูปแบบวันที่ en-US เท่านั้น) — ข้อความ th ยืนยันว่า PR ไม่ได้แก้ key นั้น

## Defects
ไม่พบ
