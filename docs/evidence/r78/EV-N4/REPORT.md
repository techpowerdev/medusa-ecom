# QA EV-N4 — partner block ตาม variant บน PDP e-voucher (PR #1166, head c1ff9636)

| AC | Result | Evidence |
|----|--------|----------|
| AC-738 | pass | e2e ev-n4-partner-block-variant.spec.ts 2/2 (390/1280) · partner-500-390.png, partner-1000-390.png, partner-500-1280.png, partner-1000-1280.png |

## Negative/edge (นอก spec)

| กรณี | ผล |
|------|----|
| เปลี่ยน option แล้วหน้าเด้งขึ้นบนไหม | ไม่เด้ง (scrollY คงที่ 390/1280) |
| variant ที่ไม่มี pool | ไม่แสดง partner block, v_id ถูกต้อง |
| คลิกสลับเร็ว 500↔1000 ×4 | block ตรงกับตัวเลือกสุดท้าย |
| เปิดตรงด้วย ?v_id=<1000> / reload หลังเลือก | block ของ 1000 |
| ?v_id= ที่ไม่มีจริง | block ของ variant ตั้งต้น (พฤติกรรมเดิม) |

ข้อสังเกตนอก scope: ปุ่ม option ค่า 500/1000/2000 เรียงแบบ string (1000, 2000, 500) — พฤติกรรมเดิม → SFUI-N23
