# QA GB-N24 — การ์ดแคมเปญซื้อกลุ่มบนหน้าแรกแบบใหม่ (spec 04 กฎ 78, AC-621–623)

PR #1119 · head `aa343bd5` · ตรวจบน prod build (`next build` + `next start`, backend `medusa start`) เทียบ develop `41b57e2d` ด้วยข้อมูลชุดเดียวกัน

| AC | Result | Evidence |
|----|--------|----------|
| AC-621 | pass | vitest `gb-n24-home-group-card`, `gb-n14-group-card-flash`, `gb-7c-home-campaigns`, `home-campaigns` — 26/26 ผ่าน |
| AC-622 | pass | `e2e/gb-n24-home-group-card.spec.ts` 390 + 1280 ผ่าน 2/2 · after-390.png, after-1280.png, sold-out-390.png |
| AC-623 | pass | spec เดียวกัน: ทุกข้อความบนการ์ดสิทธิ์หมด contrast ≥ 4.5:1 (วัดได้ 4.74 / 19.8), "สิทธิ์หมดแล้ว" สี `text-foreground` บรรทัดเดียว · e2e เดิม `group-buy-home-campaigns`, `gb-n14-group-card-flash`, `core-30-login-return`, `sfui-21e-action-errors` ผ่าน 17/17 |

## ภาพ
- before-390.png / before-1280.png — develop: การ์ดที่สิทธิ์หมดยังมี "เข้าร่วมกลุ่มเปิด" และปุ่ม "สร้างทีมของคุณ", ลิงก์ pool ชี้กลุ่ม 1/3, ไม่มี "ดูอีก N กลุ่ม"
- after-390.png / after-1280.png — PR: กลุ่มใกล้ครบ (2/3) + "ดูอีก 1 กลุ่มที่เปิดอยู่", การ์ดสิทธิ์หมดจาง, pool ไม่มีกลุ่ม → "ยังไม่มีกลุ่มที่รับสมาชิกใหม่"
- sold-out-390.png — การ์ดสิทธิ์หมด (รูปจาง, ข้อความสี muted, "สิทธิ์หมดแล้ว" + นับถอยหลัง, ไม่มีปุ่ม)

## Negative / edge (นอก spec)
| กรณี | ผล |
|------|----|
| pool 2 กลุ่ม (1/3, 2/3) → ลิงก์ชี้ 2/3, "ดูอีก 1 กลุ่ม…" และชื่อแคมเปญไป `/th/group-buy/<id>` → เปิดหน้ารายการ | pass |
| sold_out (both และ pool) → การ์ดจาง ไม่มี join/สร้างทีม/ดูอีก, คลิกชื่อไปหน้ารายการ | pass |
| sold_out ที่จบใน 10 นาที → การ์ดอยู่จนนับถอยหลังจบ (หน้าที่เปิดค้างแสดง "หมดเวลาแล้ว"), reload แล้วการ์ดหาย | pass |
| pool ไม่มีกลุ่ม → "ยังไม่มีกลุ่มที่รับสมาชิกใหม่"; แคมเปญ team ไม่มีข้อความนี้ ยังมีปุ่มสร้างทีม | pass |
| สินค้าแคมเปญเป็น draft (ไม่อยู่ใน products ของหน้าแรก) → ไม่มีการ์ดภายในรอบ ISR | pass |
| สินค้ามีราคาแฟลช → ไม่มีการ์ดกลุ่ม (GB-N14) | pass |
| 320 / 390 / 1280 ไม่เลื่อนแนวนอน (`scrollWidth` = `innerWidth`) | pass |

ข้อสังเกตนอก scope: ถอดสินค้าออกจาก sales channel แล้ว `/store/products?id=` ยังคืนสินค้า (แต่ `/store/products/<id>` = 404) — ไม่เกี่ยวกับ PR นี้ ตั้ง follow-up ฝั่ง backend

CI artifact: `e2e-evidence-<i>` (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
