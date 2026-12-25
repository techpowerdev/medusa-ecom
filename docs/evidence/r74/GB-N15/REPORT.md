# REPORT — GB-N15 ป้าย/ราคาซื้อแบบกลุ่มบนการ์ดหน้า `/store` (PR #1110)

Spec: `docs/spec/04-group-buying.md` กฎ 68 + `docs/spec/03-flash-sale.md` กฎ 55f · head ที่ตรวจ: `2e474e56` · ตรวจบน prod build (`medusa start` + `next start`) ข้อมูล seed + ข้อมูลของ test เอง

| AC | Result | Evidence |
|----|--------|----------|
| AC-600 | pass | unit `src/gb-n15-store-hits-group-price.test.tsx` + `fs-n1-*`, `fs-n2-*`, `fs-n4-*`, `variant-ids-by-product.test.ts` — 5 ไฟล์ 20/20 ผ่าน |
| AC-601 | pass | e2e `e2e/gb-n15-store-card-group-price.spec.ts` 3/3 (390, 1280, 320) · after-store-390.png, after-store-1280.png, after-store-badge-320.png (เทียบ before-store-390.png, before-store-1280.png จาก develop c61b9700) |

ภาพหลัง (qa ถ่ายใหม่แบบ fullPage + clip ให้เห็น P5): P1 (-10%), P2 (-฿50) และ P5 (สิทธิ์แฟลชหมด + กลุ่ม) มีป้าย "ซื้อแบบกลุ่ม" พร้อมราคากลุ่มและราคาเดิมขีดฆ่า · P4 (แฟลชที่ยังซื้อได้) แสดงราคาแฟลชไม่มีป้าย · P3 (pool ไม่มีกลุ่มเปิด) และ P6 (สิทธิ์หมด ไม่มีกลุ่ม) แสดงราคาปกติ ไม่มีป้ายใด

## Regression (มีแคมเปญกลุ่มบน t-shirt ระหว่างรัน)
`store-thb-price`, `sfui-5b-catalog`, `sfui-6-parity`, `flash-sale-fs14`, `fs-n2-store-action-error`, `core-15-store-search-error` — 13/13 ผ่าน

## Negative / edge case (นอก spec)
| กรณี | ผล |
|------|----|
| `/store` แบบไม่ค้นหา: สินค้าที่มีแคมเปญกลุ่มมีป้าย, 320/390 ไม่เลื่อนแนวนอน, คลิกการ์ดไปหน้าสินค้า | pass |
| สินค้าหลาย variant ราคาต่าง (590/790/990) → ราคาฐาน min_price: ฿531 ขีดฆ่า ฿590 | pass |
| ข้อมูลแฟลชล้ม (abort server action) → ไม่มีป้าย, ราคาปกติ, ไม่มี pageerror | pass |
| ค้นหาแล้วล้างคำค้น (ชุด hit เปลี่ยนสองครั้ง) → ป้ายไม่กระพริบ (นับทุก 20 ms ค่าต่ำสุด ≥ 1) | pass |
| แคมเปญกลุ่มหมดอายุ (`ends_at` ผ่านไปแล้ว) → เปิดหน้าใหม่ไม่มีป้าย | pass |
| กดซ้ำ / จำนวนเกิน limit / webhook replay | ไม่เกี่ยวข้อง (แสดงผลอย่างเดียว ไม่มี write) |

## Defect
ไม่พบ

## Artifact
Playwright HTML report ของทุก test (screenshot ทุก step) และ trace ของ test ที่ล้ม อยู่ใน CI artifact `e2e-evidence-<i>` ของ PR #1110 (เก็บ 14 วัน)
