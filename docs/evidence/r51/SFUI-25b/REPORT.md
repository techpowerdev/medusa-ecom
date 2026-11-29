# Evidence — SFUI-25b (#649) หัว order details ไม่ตัดคำ + ฟอร์มคืนสินค้า + แสดงคำขอคืน

Spec: `docs/spec/09-storefront-shadcn-ui.md` กฎ 92–93, AC-82/83
ตรวจบน prod build ที่ merge #648 + #649 + #651 บน develop `1af69cb6` ที่ 1280 และ 390

| AC | Result | Evidence |
|----|--------|----------|
| AC-82 | pass | ac82-order-header-390.png, ac82-order-header-1280.png — ที่ 390 หัวข้อ "รายละเอียดคำสั่งซื้อ" บรรทัดเดียว (สูง 48px) และ "กลับไปหน้าคำสั่งซื้อ" บรรทัดเดียวอยู่ใต้หัวข้อ; ที่ 1280 อยู่แถวเดียวกัน; ไม่ล้นแนวนอน; e2e `sfui-25b…:52` ผ่าน (390/375/1280) |
| AC-83 | pass | ac83-return-error-390.png, ac83-return-requested-390.png — ส่งโดยไม่เลือก → error ภาษาไทย; เลือกจำนวน 1 → error หาย; ส่งสำเร็จ; หน้ารายละเอียดแสดง "มีคำขอคืนสินค้า 1 ชิ้น รอร้านตรวจสอบ" (`order-return-requested`); ก่อนขอคืนไม่มีข้อความนี้; unit `sfui-25b-returns.test.ts` ผ่าน |

## Negative / edge case (นอก spec)
| กรณี | ผล |
|---|---|
| ดับเบิลคลิกปุ่มยืนยันขอคืน → admin `/admin/returns?order_id=` มี 1 รายการ | pass |
| order qty 2 ขอคืนไปแล้ว 1 → เปิดฟอร์มอีกครั้งยังขอคืนชิ้นที่เหลือได้ (`return-item` 1, ไม่มี `return-not-available`) | pass (บันทึกพฤติกรรม) |
| ลูกค้าอื่นเปิด order details และ /return ของ order คนอื่น → 404 ไม่มีหัวข้อ/ปุ่มส่ง | pass |

## e2e ที่อ้างหน้าที่แตะ (`--workers=1`)
57 spec รวม: 197 passed / 1 failed (`core-50-nav-narrow :171` — ไม่เกี่ยวกับงานนี้ ดู REPORT ของ SFUI-25a)
ที่เกี่ยวกับงานนี้: `core-20-return-request` 1, `core-20c-return-window` 2, `core-20d-return-window` 3, `core-55-return-receive` 1, `core-71-return-contact-store` 2, `core-65-order-item-unit-price` 1, `core-23-profile-order` 4, `sfui-5d-account-order` 1, `sfui-12c-feature-forms` 5, `sfui-16-select` 7 — ผ่านทั้งหมด

Playwright report/trace ฉบับเต็ม: CI artifact `e2e-evidence` ของ PR #649 (เก็บ 14 วัน)

## Defect
ไม่พบ
