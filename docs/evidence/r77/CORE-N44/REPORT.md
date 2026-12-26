# QA CORE-N44 — hint "ยังไม่เริ่ม" ใน widget admin (spec 01 กฎ 224, AC-680) · PR #1130
ตรวจที่ #1130 head 0f52bc15 prod build (admin login ด้วย `loginAdmin` — ADR-040)

| AC | Result | Evidence |
|----|--------|----------|
| AC-680 | pass | n44-not-started-en-1280.png, n44-not-started-th-1280.png, n44-not-started-th-390.png — unit 42 passed; campaign ที่ starts_at อยู่ในอนาคต: hint ตรงกับ i18n ทั้ง en และ th, สวิตช์ enabled เปิดแล้ว metadata = true และ hint ยังอยู่ |

ลำดับ hint: draft + ยังไม่เริ่ม → `inactive` · campaign หมดแล้ว → `expired` · campaign live → ไม่มี hint (ทั้ง en/th)
Negative: ยังไม่เริ่มแต่เปิดสวิตช์แล้ว `/store/promotion-codes` ยังไม่แสดงโค้ดนี้ · regression core-n31 AC-644 ผ่าน
