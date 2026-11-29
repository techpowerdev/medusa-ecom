# Evidence — SFUI-25a (#651) กล่องมีคำถาม, Enter ในค้นหา, จำนวน /g ตามสิทธิ์ต่อคน, หัว/เมนู portal ที่จอแคบ

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 88–91, AC-78–81
ตรวจบน prod build ที่ merge #648 + #649 + #651 บน develop `1af69cb6` ที่ 1280 และ 390

| AC | Result | Evidence |
|----|--------|----------|
| AC-78 | pass | ac78-account-help-390.png — ที่ 390 "มีคำถาม?" และลิงก์ "บริการลูกค้า" ชิดซ้าย x=24 แนวเดียวกับเนื้อหา; ที่ 1280 กล่องชิดซ้ายของคอลัมน์ ลิงก์อยู่ขวา; e2e `sfui-25a…:33` ผ่าน (390/375/1280) |
| AC-79 | pass | ac79-search-enter-390.png — พิมพ์ "  เสื้อ  " + Enter ใน drawer → /th/search?q=เสื้อ (trim แล้ว), หัวข้อ ผลการค้นหา "เสื้อ", drawer ปิด; ช่องว่าง + Enter → URL ไม่เปลี่ยน drawer ยังเปิด; e2e `sfui-25a…:57` ผ่าน |
| AC-80 | pass | ac80-group-quantity-390.png — แคมเปญ `max_units_per_person=2` dropdown จำนวนมี 1, 2; เพิ่มครบ 2 ชิ้นแล้วปุ่ม "เพิ่มในรายการ" และ dropdown disabled; e2e `sfui-25a…:78`, `group-buy-join` 7, `sfui-16-select` 7 ผ่าน; unit `group-page.test.ts` ผ่าน |
| AC-81 | pass | ac81-affiliate-390.png, ac81-affiliate-1280.png — ที่ 390 "ออกจากระบบ" ชิดซ้ายตรงชื่อ, เมนู 5 รายการ top เท่ากัน (228) บรรทัดเดียว, ไม่ล้นแนวนอน; ที่ 1280 ปุ่มอยู่ขวาของชื่อแถวเดียว; e2e `sfui-25a…:106`, `affiliate-header-overflow` 6, `affiliate-portal-pages` 2, `affiliate-portal` 9, `sfui-19-button-size` 5 ผ่าน |

## Negative / edge case (นอก spec)
| กรณี | ผล |
|---|---|
| ค้นหา `a&b #1?x=2` + Enter → `q` ใน URL decode ได้ตรงคำเดิม หัวข้อแสดงคำครบ | pass |
| limit 2 เพิ่มไปแล้ว 1 ชิ้น → dropdown เหลือ 1 ตัวเลือก | pass |
| limit 2 พิมพ์ 3 ในช่องจำนวนของรายการ → แสดง `group-units-limit`, ปุ่มเข้าร่วมและปุ่มเพิ่ม disabled | pass |
| limit 10 → 10 ตัวเลือก (backend ไม่ยอมให้ limit > `max_quantity` ของแคมเปญ จึงทดสอบ limit 15 ผ่าน e2e ไม่ได้ — unit ครอบแล้ว) | pass |

## e2e ที่อ้างหน้าที่แตะ (`--workers=1`)
57 spec รวม: 197 passed / 1 failed
- `core-50-nav-narrow.spec.ts:171` (1280: ความกว้าง `nav-menu-button` ต่างค่าฐาน 1.265625px เกณฑ์ ≤ 1) — PR นี้แก้เฉพาะ form ภายใน search drawer ไม่แตะ nav; ตรงกับหมายเหตุของ builder ว่าล้มแบบเดียวกันบน build ที่ไม่แตะ nav (ค่าฐานผูกกับ font ของ CI) — ให้ CI ตัดสิน
- ที่เกี่ยวกับงานนี้ผ่านทั้งหมด: `core-15b-search-drawer-error` 1, `core-19a-nav-cart-search` 8, `core-70-unified-search` 3, `core-75-thai-substring-search` 2, `sfui-3b-sheet` 3, `sfui-19c-search-pagination` 5, `core-23c-account-forms` 5, `thai-ui-account` 3, `group-buy-ui-polish` 3, `flash-sale-fs14` 5

Playwright report/trace ฉบับเต็ม: CI artifact `e2e-evidence` ของ PR #651 (เก็บ 14 วัน)

## Defect
ไม่พบ
