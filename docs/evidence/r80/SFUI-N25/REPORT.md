# QA SFUI-N25 — ตัวกรองตัวเลือกบน /store เรียงค่าตัวเลขตามเลข (PR #1172)
Spec: docs/spec/09-storefront-shadcn-ui.md กฎ 139, AC-756–758 · ตรวจที่ c04ac838c (prod build, 390/1280)

| AC | Result | Evidence |
|----|--------|----------|
| AC-756 | pass | unit `src/sfui-n25-store-facet-order.test.ts` 6/6 ผ่าน (เคส AC-756 ×4) |
| AC-757 | pass | unit ไฟล์เดียวกัน (เคส AC-757 ×2) |
| AC-758 | pass | e2e `e2e/sfui-n25-store-facet-order.spec.ts` 2/2 · 01-store-facet-order-390.png, 01-store-facet-order-1280.png |

## ตรวจเพิ่ม / edge case (สินค้าของ qa 3 ตัว)

| กรณี | ผล | หลักฐาน |
|------|----|---------|
| ตัวเลขรวมข้ามสินค้า (250/500/1000/1500/2000), "2 ชิ้น"/"10 ชิ้น" | เรียงเลข | 02-qa-all-groups-1280.png |
| ข้อความ (L/S, ฟ้า/แดง) และค่าผสม (1000/500/Free) | คงลำดับเดิม (กฎ 139b) | 02-qa-all-groups-1280.png |
| ติ๊ก 500: ปุ่มที่ on, ผลกรอง, chip, URL `option_values[0]=ความจุ:500` | ถูกต้อง รูปแบบ URL เดิม | 03-qa-filter-500-390.png |
| ลบ chip / ล้างทั้งหมด / เปิดลิงก์ตรง / ดับเบิลคลิก | ถูกต้อง ไม่ค้าง | log ของ spec สำรวจ |
| ทศนิยม 1/1.5/1.25 | ยังเรียงผิดบน head นี้ — แก้ใน SFUI-N26 (รวมใน train r80) | 02-qa-all-groups-1280.png |
| มือถือ 390 | ไม่มี sheet ตัวกรอง แสดงต่อกันในหน้า ลำดับเหมือน 1280 | 01-store-facet-order-390.png |
| e2e อื่นของหน้า /store (sfui-19d, core-87, sfui-4-store) | 4/4 ผ่าน | — |

Defect: ไม่พบ
