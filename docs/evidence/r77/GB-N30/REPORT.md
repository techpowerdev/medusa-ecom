# QA GB-N30/GB-N31 — carousel หน้าแรก reduced-motion + แถวที่ 768 (spec 04 กฎ 86–87) · PR #1147, #1148
prod build ในเครื่อง (backend :9116, storefront :8116; develop :8117 เป็น baseline) · CI artifact `e2e-evidence-<i>`

| AC | Result | Evidence |
|----|--------|----------|
| AC-698 | pass | unit `src/gb-n30-carousel-reduced-motion.test.tsx` ผ่าน |
| AC-699 | pass | e2e `gb-n25-home-campaigns-layout.spec.ts` AC-699 ผ่าน (บน develop ล้ม: ไม่มี data-reduced-motion) |
| AC-700 | pass | ac700-home-campaigns-768.png · e2e AC-625 390 step 768 ผ่าน |

## Negative/edge (QA)
- สลับ media no-preference↔reduce ระหว่างเปิดหน้า: ใบปัจจุบันไม่เด้ง (30 เฟรมค่าเดิม) — pass
- reduce + ปัดด้วย touch (CDP): หลังยกนิ้วทุกเฟรมเป็นค่าเดียว; no-preference ยังมี animation (20 ค่า) — pass
- ลาก/ปัดบนลิงก์การ์ดไม่กลายเป็นคลิก; แตะแล้วไปหน้าแคมเปญของการ์ดนั้น — pass
- iOS Safari จริง: รอ owner (กฎ 86d)
