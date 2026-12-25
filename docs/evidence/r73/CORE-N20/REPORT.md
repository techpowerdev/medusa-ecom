# QA CORE-N20 — สถานะ "ยกเลิกแล้ว" หน้ารายละเอียด + Badge ในรายการคำสั่งซื้อ (PR #1072)

spec: `docs/spec/01-core-medusa.md` กฎข้อ 200, AC-569–570 · ทดสอบบน prod build ของ head `9f0c5491` (`medusa start` + `next start`)
สร้าง order ด้วย manual payment (`pp_system_default`) และยกเลิกผ่าน `POST /admin/orders/:id/cancel`

| AC | Result | Evidence |
|----|--------|----------|
| AC-569 (กฎ 200 a/b) | pass | unit `src/core-n20-order-status.test.ts` 6/6; `detail-canceled-1280.png` (สถานะคำสั่งซื้อ = ยกเลิกแล้ว), `detail-open-1280.png` (order ปกติ = ยังไม่จัดเตรียม เหมือนเดิม) |
| AC-570 (กฎ 200 c) | pass | e2e `e2e/core-n20-order-list-status.spec.ts` 1/1; `orders-badges-1280.png`, `orders-badges-390.png` |

## ตรวจเพิ่มจากมุมผู้ใช้ (Test plan: badge ที่ 390/1280)
- order 4 ใบ: ยกเลิก 2, จัดส่งแล้ว 1, ยังไม่จัดเตรียม 1 → ทุก `order-card` มี `order-card-status` ข้อความตรงสถานะ (ยกเลิกแล้ว / จัดส่งแล้ว / ยังไม่จัดเตรียม)
- 1280: badge อยู่แถวเดียวกับเลข order และชิดขวาของการ์ด สูง 22px บรรทัดเดียว
- 390: `scrollWidth - innerWidth = 0` badge อยู่แถวเดียวกับเลข order ชิดขวา ข้อความไม่ถูกตัด ไม่ตกบรรทัด; หน้ารายละเอียดที่ 390 ก็ไม่ล้น
- สี: ยกเลิก = `destructive` ส่วนสถานะอื่น = `secondary` — computed `background-color` ของตัวที่ยกเลิกต่างจากตัวอื่น และสองตัวที่ไม่ยกเลิกใช้สีเดียวกัน
- หน้ารายละเอียด order ที่ส่งแล้ว = "จัดส่งแล้ว" (map เดิม); สถานะการชำระเงินของ order ที่ยกเลิก = "ยกเลิกแล้ว", ของ order ปกติ = "อนุมัติการชำระแล้ว" (map เดิม)

## Negative / edge case
| กรณี | ผล |
|------|----|
| เปิดหน้ารายการไว้ → admin ยกเลิก → reload | badge เปลี่ยนจาก "ยังไม่จัดเตรียม" เป็น "ยกเลิกแล้ว" (ไม่ติด cache) |
| ยกเลิก order เดิมซ้ำ | ครั้งแรก 200, ครั้งที่สอง 400 `invalid_data` — สถานะยังเป็นยกเลิกแล้ว |
| ยกเลิก order ที่จัดส่งแล้ว | 400 `not_allowed` — badge ยังเป็น "จัดส่งแล้ว" ถูกต้อง |
| regression 11 spec ที่อ้างหน้า order | ผ่าน 30, ข้าม 2 (ต้องใช้ Stripe — รอ CI) |

ภาพทุกรูปซ่อนอีเมล ชื่อ เบอร์ และที่อยู่ก่อนถ่าย · HTML report/trace: CI artifact `e2e-evidence-<i>`
