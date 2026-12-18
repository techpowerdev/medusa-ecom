# QA — AF-N4 (PR #852) scope ของโปรแกรม affiliate แทนที่ทั้งก้อน + ฟอร์มแก้โหลดค่าล่าสุด

- spec: `docs/spec/05-affiliate.md` "Follow-up AF-N4" กฎ 56/56b, AC-391 (+AC-277 (4)/(7), AC-42 regression)
- `8e31cb71` บน backend production build (admin lng=en); เคสค่าคอมสร้าง order ผ่าน store API (manual payment + `aff` token จาก `/store/affiliate/r/:code`)
- e2e ของ PR/regression: `af-31-program-products`, `affiliate-admin-programs`, `admin-program-form-edit`, `affiliate-admin-row-actions`, `admin-row-menu-return-focus`, `admin-row-menu-escape`, `admin-modal-return-focus`, `admin-form-discard-prompt` 31/31; edge spec ของ qa 6/6 (ไม่ commit); unit `replace-scope` 6/6

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-391 | (1) สร้าง "ทุกสินค้า" ใน UI → แก้เป็นเฉพาะ P ใน UI → GET scope `{all:false, product_ids:[P], …[]}` ไม่มี `all:true` ค้าง | pass | 01-qa-edit-all-to-product.png |
| AC-391 | (1) โปรแกรม published `all` → แก้เป็น P ใน UI → order P + Q มี entry เฉพาะ line P ฿100, Q ไม่มี entry | pass | edge spec qa (QA-6) |
| AC-391 | (2) ทางกลับ P → all: body `{all:true}` เก็บ `{all:true}` ตรงตัว | pass | edge spec qa (QA-1) |
| AC-391 (กฎ 56b) | AC-277 (4) `variant_ids` ตั้งผ่าน API → แก้แค่ชื่อใน UI → `variant_ids` + `product_ids` คงอยู่ | pass | `af-31-program-products.spec.ts` + QA-2 |
| AC-391 (กฎ 56b) | แก้ scope ผ่าน API หลังโหลดตาราง → Drawer แสดงค่าล่าสุด (Q, "Variants set via API: 1") และ Save ไม่ลบค่าใหม่ | pass | 02-qa-drawer-latest-after-api.png |
| AC-391 (กฎ 56b) | กด Edit ซ้ำระหว่างรอ GET (หน่วง 1.5s) → GET 1 ครั้ง Drawer เดียว | pass | edge spec qa (QA-4) |
| AC-391 (กฎ 56b) | GET ล้ม (abort) → toast error ไม่เปิดฟอร์ม | pass | 03-qa-get-fail-toast.png |
| AC-277 (7) / AC-42 | e2e เดิมผ่านโดยไม่แก้ | pass | 3/3 |

## Edge case
| กรณี | Result |
|------|--------|
| API `scope: null` | 400 |
| API `scope: {bogus:true}` | 400 |
| API `scope: {}` | 200 เก็บ `{}` (ค่าคอม 0 ทั้งโปรแกรม) |
| API `scope: {all:false}` | 200 เก็บ `{all:false}` |
| focus/Escape/discard prompt ของ Drawer แก้โปรแกรมหลัง Edit เป็น async | pass (regression 28/28) |

## ข้อสังเกต (ไม่ใช่ defect ของ AF-N4 — backlog)
1. update ด้วย `scope:{}` หรือ `{all:false}` ตอนนี้ทำให้ scope ว่าง (เดิม `{}` merge แล้วไม่เปลี่ยน) — ตรงกฎ 56 และพลาดไปทางจ่ายขาด; ฟอร์มกันไว้แต่ validator ของ API (create/update) ไม่กัน scope ว่าง (มีมาก่อน)
2. GET ที่ abort ถูกยิง 2 ครั้ง (retry ของ QueryClient ของ dashboard) — UI ไม่กระทบ
3. ข้อความ toast เป็น "Failed to fetch" ตรงจาก error ไม่ผ่าน i18n

## Defects
ไม่พบ
