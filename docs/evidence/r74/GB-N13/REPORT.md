# GB-N13 — ป้าย/ราคาซื้อแบบกลุ่มบน rail หน้าแรก + สินค้าที่เกี่ยวข้อง (qa)

PR #1112 · head `b012d1d6` · ฐาน develop `c61b9700` · spec 04 กฎ 66 a–c, AC-596–597 · 2026-12-26
stack: storefront prod build (`next build` + `next start`) ของ branch PR และของ develop (ภาพก่อน) ใช้ข้อมูลชุดเดียวกัน, backend medusa develop, Stripe key ปลอม (ไม่ใช้ Stripe)

| AC | Result | Evidence |
|----|--------|----------|
| AC-596 | pass | `vitest src/gb-n13-live-card-group-price.test.tsx` PR 9/9 ผ่าน; develop 4 ล้ม / 5 ผ่าน (red ยืนยัน) |
| AC-597 | pass | `e2e/gb-n13-static-card-group-price.spec.ts` 4/4 ผ่าน (390, 1280, action abort, 320) · before-home-rail-390.png · after-home-rail-390.png · before-pdp-related-390.png · after-pdp-related-390.png · after-home-rail-badge-320.png |

## ภาพ
- `before-home-rail-390.png` / `after-home-rail-390.png` — rail หน้าแรก 390×844: ก่อน = P5/P6 ราคา ฿590 ไม่มีป้าย; หลัง = P5 (แฟลชสิทธิ์หมด + แคมเปญกลุ่ม) มีป้าย "ซื้อแบบกลุ่ม -10%" ฿531 "เมื่อครบ 5 คน", P6 (สิทธิ์หมด ไม่มีกลุ่ม) ฿590 ไม่มีป้าย
- `before-pdp-related-390.png` / `after-pdp-related-390.png` — PDP ของ P3 สินค้าที่เกี่ยวข้อง 390×1000 (สูงขึ้นเพื่อให้การ์ดอยู่เหนือแถบเพิ่มลงตะกร้ามือถือ): P4 ราคาแฟลช ไม่มีป้ายทั้งก่อน/หลัง; หลัง = P5 ป้าย + ฿531, P6/P7 ราคาปกติ
- `after-home-rail-badge-320.png` — 320×640 ป้าย P1 (-10%) / P2 (-฿50) บรรทัดเดียวในกรอบรูป

## ตรวจเพิ่มจากมุมลูกค้า (spec QA ในเครื่อง ไม่ commit)
- rail + สินค้าที่เกี่ยวข้อง 390/1280: P1 -10% ฿531, P2 -฿50 ฿540, P5 -10% ฿531; P3 (pool ไม่มีกลุ่ม), P6, P7 = `price` เท่านั้น; P4 = `flash-price` ไม่มีป้าย
- ไม่กระพริบ: หน่วง server action ของแฟลช 4 วินาที → ระหว่างรอ `group-price-badge` = 0 ทุกครั้งที่วัด (PDP 6 ครั้ง, หน้าแรก 5 ครั้ง) และการ์ดแสดง `price`; หลังตอบ ป้ายขึ้น · abort action ที่หน้าแรก → ไม่มีป้าย · ไม่มี pageerror
- หน้า "ดูทั้งหมด" `/th/flash-sales/<แคมเปญ F2>`: P5/P6 = `flash-price` + `flash-campaign-item-quota-full` ไม่มีป้ายกลุ่ม
- 320: ป้าย P1/P2/P5 1 กล่อง สูง 22px (< 2 × line-height 16px) ไม่ล้น อยู่ในรูป; หน้าไม่เลื่อนแนวนอน
- คลิกการ์ด P5 (ที่ป้าย) บน rail → `/th/products/<P5>`; คลิกการ์ด P1 ในสินค้าที่เกี่ยวข้อง → `/th/products/<P1>`

## Negative / edge
- แคมเปญกลุ่มหมดอายุ (P7, ends_at +20 วินาที แล้วเปิดหน้าหลังหมดอายุ) → ไม่มีป้าย ทั้ง rail และสินค้าที่เกี่ยวข้อง — pass
- ข้อมูลแฟลชล้ม (abort) / ช้า → ไม่มีป้ายจนกว่าข้อมูลพร้อม — pass
- ส่งซ้ำ / จำนวนเกิน limit / webhook replay — ไม่เกี่ยว (ราคาที่แสดงผลอย่างเดียว ไม่มีการเขียนข้อมูล)

## regression (prod build ของ PR)
`fs-44-flash-campaign-card`, `fs-n3-related-flash`, `fs-n4-card-sold-out-regular-price`, `fs-n5-campaign-quota-full`, `gb-n12-card-group-price` — 12/12 ผ่าน

## Defect
ไม่พบ
