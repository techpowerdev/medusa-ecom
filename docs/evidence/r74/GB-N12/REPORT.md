# Evidence GB-N12 — ป้าย/ราคาซื้อแบบกลุ่มบนการ์ด (spec 04 กฎ 65, AC-592–595)

QA ตรวจบน prod build ของ branch `feat/GB-N12-card-group-price` @ `d606987f` (sync develop แล้ว) — `next start` + `medusa start`, ข้อมูลของ e2e เอง

| AC | Result | Evidence |
|----|--------|----------|
| AC-592 | pass | vitest `src/gb-n12-card-group-price.test.ts` (32/32 รวม `sfui-n9-search-page-parallel.test.ts`) |
| AC-593 | pass | vitest ไฟล์เดียวกัน (ProductPreview ทาง server, PaginatedProducts/SearchPage) |
| AC-594 | pass | `e2e/gb-n12-card-group-price.spec.ts` 3/3 × 3 รอบ · after-category-390.png (P1–P6 เต็มหน้า), after-category-1280.png (P1–P6 เต็มหน้า), after-category-badge-320.png |
| AC-595 | pass (บางส่วน) | e2e เดิม 10 ไฟล์ 26/26 ในเครื่อง (core-15, fs14, fs-n3, fs-n4, fs-n5, group-buy-home-campaigns, sfui-5b, sfui-6, sfui-9b, store-thb-price); รายการเต็มยืนยันใน CI (`e2e-evidence-<i>`) และ `docs/evidence/r74/GB-N12-tests.txt` |

ภาพก่อน (develop `e941dbe6`): before-category-390.png, before-category-1280.png — ไม่มีป้าย/ราคากลุ่ม
ภาพหลัง 390/1280: P1 -10% ฿531/~~฿590~~ "เมื่อครบ 5 คน", P2 -฿50 ฿540 "เมื่อครบ 3 ชิ้น", P3 (pool ไม่มีกลุ่ม) ฿590 ไม่มีป้าย,
P4 ราคาแฟลช ฿472 ไม่มีป้าย, **P5 (สิทธิ์แฟลชหมด + กลุ่ม) ป้าย -10% ฿531**, **P6 (สิทธิ์แฟลชหมด ไม่มีกลุ่ม) ฿590 ไม่มีป้ายใดๆ**
(ภาพก่อนเป็นแบบเต็มจอ ภาพหลังเป็น fullPage — เทียบกรอบตรงๆ ไม่ได้ แต่ภาพก่อนไม่มีป้ายทุกการ์ด)

## Negative / edge case (นอก spec — spec QA ไม่ commit)
| กรณี | ผล |
|------|----|
| pool ที่มีกลุ่มเปิด | ป้าย -10% ฿531 "เมื่อครบ 4 คำสั่งซื้อ" |
| สองแคมเปญ (-20% หมด 3 ชม., -10% หมด 1 ชม.) | เลือกตัวที่หมดเร็วสุด (-10%) |
| ตัวที่หมดเร็วสุดเป็น pool ไม่มีกลุ่ม | ข้ามไป team -20% ฿472 "เมื่อครบ 7 ชิ้น" |
| sale price list ฿500 + -10% | ฿450 ขีดฆ่า ฿500 ไม่มี original-price |
| fixed ฿600 ≥ ราคา ฿590 | backend ไม่ยอมสร้าง (400) |
| fixed สกุล USD | ไม่มีป้าย แสดง ฿590 |
| แคมเปญเลย ends_at | ป้ายหายภายใน ~3 วินาที |
| admin ปิดแคมเปญ (ended) | ป้ายหายใน 55 วินาที (cache ≤ ~90 วินาที ADR-017) |
| คลิกการ์ด | ไปหน้าสินค้า |
| 320px | ป้ายอยู่ในกรอบรูป 1 บรรทัด หน้าไม่เลื่อนแนวนอน |
| /store และหน้า "ดูทั้งหมด" ของแฟลช | ไม่มีป้ายกลุ่ม (นอก scope — GB-N15 / กฎ 65f) |
| afterAll | สินค้า/category/collection ลบครบ, แคมเปญกลุ่ม ended, แฟลชหมดเวลา, order canceled |

Defect: ไม่พบ
