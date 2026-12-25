# QA GB-N10 — ส่วนซื้อกลุ่มไม่แสดงคำสั่งซื้อที่จ่ายและแปลงแล้วซ้ำ + ป้าย "ซื้อกลุ่ม" (spec 04 กฎข้อ 63, AC-579–580)
PR #1079 · head e986b7ba · prod build (backend NODE_ENV=production, storefront next build/start) · จ่ายกลุ่มด้วย admin mark-as-paid (ไม่ใช้ Stripe)

| AC | Result | Evidence |
|----|--------|----------|
| AC-579 | pass | vitest `src/lib/util/group-buy-orders.test.ts` + `src/gb-n10-order-card-group-buy.test.ts` ผ่าน 36/36 |
| AC-580 | pass | `e2e/gb-n10-paid-group-order-once.spec.ts` ผ่าน (1280/390); ac580-mixed-group-section-1280.png, ac580-order-card-badge-390.png |

## ตรวจเพิ่มจากมุมผู้ใช้ (390 และ 1280)
| กรณี | Result | Evidence |
|------|--------|----------|
| ลูกค้ามี 5 กลุ่ม (รอกลุ่ม/รอจ่าย/จ่ายแล้ว/กลุ่มล้ม/หมดเวลา) + order ปกติ 1 ใบ → ใบที่จ่ายแล้วไม่อยู่ในส่วนกลุ่ม อยู่ในรายการปกติ 1 ใบพร้อมป้าย "ซื้อกลุ่ม"; ส่วนกลุ่มเหลือ 4 แถว ไม่มี `group-order-details-link` | pass | ac580-mixed-group-section-1280.png |
| ป้ายอยู่แถวเดียวกับเลข order, ป้ายสถานะชิดขอบขวาของการ์ด แถวเดียวกัน, ไม่ล้นจอทั้ง 390/1280 | pass | ac580-order-card-badge-390.png |
| order ปกติไม่มีป้าย | pass | ac580-mixed-group-section-1280.png |
| สิทธิ์ที่ยกเลิกหลังได้รับเงิน (order ยังเป็น draft) ยังอยู่ในส่วนกลุ่มพร้อมข้อความคืนเงิน และไม่มีป้ายในรายการปกติ | pass | ac580-cancelled-refund-notice-390.png |
| ทุกแถวของกลุ่มถูกกรองออก → ส่วน `group-orders` และหัวข้อไม่แสดง ไม่แสดง empty state ผิด | pass | ac580-only-paid-no-group-section-390.png |

## Negative/edge
- หมดเวลา: ตั้ง `pay_deadline_at` ย้อนหลังใน DB ของ QA แล้วแถวแสดง `data-status=expired` ตามเดิม
- ยกเลิกพร้อมคืนเงิน: จำลองด้วยการแก้ status ของ membership เป็น `cancelled` ใน DB ของ QA ตรวจเฉพาะการแสดงผล
- e2e Stripe ของ `group-buy-account-orders.spec.ts` (AC-2, AC-16) ข้ามในเครื่องเพราะไม่มี key — รอ CI

CI artifact: `e2e-evidence-<i>` (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
