# Evidence — SFUI-24d (#648) หัวข้อโค้ดส่วนลด 14px + หน้าจ่าย order ซื้อกลุ่มใช้แถวราคาต่อชิ้นและ CartTotals

Spec: `docs/spec/01-core-medusa.md` กฎข้อ 161–162, AC-204/205
ตรวจบน prod build ที่ merge #648 + #649 + #651 บน develop `1af69cb6` (backend `NODE_ENV=production` + `medusa start`, storefront `next build` + `next start`) ที่ 1280 และ 390; Stripe test mode

| AC | Result | Evidence |
|----|--------|----------|
| AC-204 | pass | ac204-cart-1280.png, ac204-checkout-390.png — `discount-codes-heading` วัด computed style ได้ 14px / 600 / line-height 24px ทั้ง /th/cart และ /th/checkout?step=payment ที่ 1280 และ 390, แถวโค้ดยังอยู่, ไม่ล้นแนวนอน; e2e `sfui-24d…:37` ผ่าน |
| AC-205 | pass | ac205-group-pay-1280.png, ac205-group-pay-390.png — /th/account/orders/<id>/pay แถวสินค้า ฿590 ขีดฆ่า → ฿531 × 3; รวมค่าสินค้า 1,593 + ค่าจัดส่ง 10 = ยอดรวมทั้งสิ้น 1,603 = `order.total` ของ GB-8; ไม่มีบรรทัดส่วนลด (ส่วนลดกลุ่มอยู่ในแถว), ไม่มี `order-pay-total`; e2e `sfui-24d…:87` ผ่าน; e2e จ่ายเงินเดิม `payments-order-pay` 21 ผ่าน (Stripe test บัตร + พร้อมเพย์) |

## Negative / edge case (นอก spec)
| กรณี | ผล |
|---|---|
| cart ไม่มีโค้ด → ไม่มี `discount-codes-heading` (กฎข้อ 160) | pass |
| order กลุ่มไม่มีค่าส่ง qty 1 → แถว 531 = รวมค่าสินค้า 531, ค่าจัดส่ง 0, ยอดรวม 531 = GB-8 (1280 + 390) | pass |
| ลูกค้าอื่นเปิดหน้าจ่ายของ order กลุ่ม → 404 ไม่เห็นยอด | pass |
| กลุ่มยังไม่สำเร็จ → หน้าแสดง `order-pay-waiting` ไม่มีฟอร์มจ่าย (มีสรุปยอด) | pass (บันทึกพฤติกรรม) |

## e2e ที่อ้างหน้าที่แตะ (`--workers=1`)
57 spec รวมกับ #649/#651: 197 passed / 1 failed (`core-50-nav-narrow :171` ความกว้าง `nav-menu-button` ต่างค่าฐาน 1.27px ที่ 1280 — PR นี้ไม่แตะ nav; ตรงกับหมายเหตุของ builder #651 ว่าล้มแบบเดียวกันบน build ที่ไม่แตะ nav — ให้ CI ตัดสิน)
ที่เกี่ยวกับงานนี้: `payments-order-pay` 21, `group-buy-account-orders` 6, `sfui-24a-cart-totals` 1, `sfui-24c-line-rows` 2, `core-4j-checkout-discount-address` 1, `core-40-discount-action-race` 1, `core-57-cart-totals` 1, `thai-ui-cart-order` 2 — ผ่านทั้งหมด
unit: `sfui-24d-discount-heading.test.ts`, `order-pay.test.ts`, `core-4i-b-ui-results.test.ts` ผ่าน

Playwright report/trace ฉบับเต็ม: CI artifact `e2e-evidence` ของ PR #648 (เก็บ 14 วัน)

## Defect
ไม่พบ
