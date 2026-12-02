# QA — AF-31 (PR #740) ฟอร์มโปรแกรม affiliate เลือก/แสดง/ลบสินค้า

- spec: `docs/spec/05-affiliate.md` "Follow-up รอบ 57" กฎ 55b–c, AC-277/278 (+AC-276 regression); ADR-044
- `774fefb6` บน backend production build (admin)
- e2e ของ PR 3 ไฟล์ (`af-31-program-products`, `admin-program-form-errors`, `group-buy-admin-form`) 12/12; regression (`affiliate-admin-programs`, `affiliate-admin-forms`, `admin-i18n-affiliate`, `admin-i18n-common`, `admin-i18n-group-buy`, `admin-create-double-submit`) 38/38; edge spec ของ qa 2/2 (ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-277 | (1) ค้นหาแล้วติ๊ก P1 ค้นหาใหม่ติ๊ก P2 → 2 แถว `2 selected` | pass | 01-picker-two-selected.png |
| AC-277 | (2) ลบ P2 เหลือ 1 แถว checkbox ของ P2 ไม่ถูกติ๊ก | pass | e2e `af-31-program-products.spec.ts:102` |
| AC-277 | (3) Save ส่ง `product_ids=[P1]` ไม่มี `variant_ids` | pass | e2e |
| AC-277 | (4) เปิดแก้ ชื่อ P1 ดึงตาม id, `variant_ids` คงเดิม | pass | e2e |
| AC-277 | (5) ไม่เลือก scope → error en ไม่มี POST | pass | e2e |
| AC-277 | (6) dblclick Save → POST เดียว | pass | e2e |
| AC-277 | (7) สินค้าถูกลบ → แถว Deleted product + ปุ่มลบ บันทึกได้ 200 | pass | e2e + 04-qa-th-deleted-product.png (th) |
| AC-277 | (8) 120 สินค้า `120 selected` หน้าละ 10 ถึงหน้า 12, query ≤ 20 id, ได้ 139 | pass | 03-picker-selected-last-page.png |
| AC-278 | diff e2e เดิมแก้แค่ `admin-program-form-errors.spec.ts` 1 บรรทัด, key th ครบ, e2e affiliate/i18n เดิมผ่าน | pass | `git diff --stat` + 38/38 |
| AC-276 | e2e GB เดิมผ่านโดยไม่แก้ | pass | `group-buy-admin-form` 9/9 |

## Edge case
| กรณี | Result |
|------|--------|
| th: error scope เป็นข้อความไทย (`programForm.errors.scope`) | pass |
| th: "เลือกทั้งหน้า" 20 + หน้า 2 ของตาราง + ค้นหาอีกตัว → "เลือกแล้ว 22 รายการ" | pass (02-qa-th-select-page-22.png) |
| th: "สินค้าถูกลบแล้ว (id)" ที่หน้า 3 ของรายการ ปุ่ม "ลบ สินค้าถูกลบแล้ว" | pass |
| ลบแถวจนหน้าสุดท้ายว่าง → ถอยกลับหน้า 2 (10 แถว) | pass |
| เปลี่ยนหน้ารายการที่เลือก แต่ละ request id ≤ 10 | pass |
| Save รัว 5 ครั้งพร้อมกัน (แก้) → POST เดียว ไม่มี id ซ้ำ | pass |
| สลับ all → products → all (สร้าง/แก้) → body `{all:true}` | pass |
| API: id ซ้ำ, `""`, id ที่ไม่มีจริง → 400 `invalid_data` (`Unknown product ids: …`) | pass |
| ซื้อสินค้าแล้วเกิดค่าคอม (AF-29) | ไม่ได้ทดสอบ — AC-275 ครอบด้วย integration |

## ข้อสังเกต (ไม่ใช่ defect ของ AF-31 — backlog)
1. backend merge `scope` ทีละ key: สร้าง `{all:false, category_ids:[C], product_ids:[P]}` แล้ว `POST {scope:{all:true}}` → GET คืน `{all:true, category_ids:[C], product_ids:[P]}` (พฤติกรรมเดิม — ผลจริงไม่เปลี่ยนเพราะ `all` คลุม) แต่ comment ใน `lib/affiliate-program-form.ts` ที่บอกว่า "แทนที่ JSON scope ทั้งก้อน" ไม่ตรง
2. API ยอมรับ `{all:false, product_ids:[]}` (ไม่มี scope อื่น) ได้ 200 — ฟอร์มกันไว้แล้ว; กฎ 54a กำกวม
3. ภาพ `02-picker-deleted-product.png` จาก e2e ของ PR ถ่ายตอน drawer ยังเปิดไม่เสร็จ (ไม่เห็นแถว) — ใช้ภาพ 04 (th) แทน; อย่ารัน spec นี้ด้วย `E2E_SAVE_EVIDENCE=1`

## Defects
ไม่พบ

## Screenshot
`01-picker-two-selected.png`, `02-qa-th-select-page-22.png`, `03-picker-selected-last-page.png`, `04-qa-th-deleted-product.png` — ภาพ 02–04 ตัด sidebar ที่มีอีเมล admin ออก
