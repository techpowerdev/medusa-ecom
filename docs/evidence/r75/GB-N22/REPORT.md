# QA GB-N22 — การ์ดสินค้าข้ามแคมเปญกลุ่มที่ sold_out (spec 04 กฎ 75, AC-617) — PR #1109

ตรวจบน prod build ของ branch PR (b93e516a) — backend `NODE_ENV=production medusa start`, storefront `next build && next start`,
manual payment (ไม่ใช้ Stripe) เทียบกับ develop c61b9700 · 2026-12-26

| AC | Result | Evidence |
|----|--------|----------|
| AC-617 | pass | after-category-390.png, after-category-1280.png (P7 ฿590 ไม่มีป้าย) · before-category-390.png, before-category-1280.png (develop: P7 มีป้าย -10% ฿531) · `e2e/gb-n12-card-group-price.spec.ts` 3/3 passed บน prod build |
| AC-617 (ข้ามไปแคมเปญถัดไป) | pass | qa-search-next-campaign-1280.png |

## สถานการณ์ที่ qa ตรวจเพิ่ม (spec ชั่วคราว ไม่ได้ commit)
| สถานการณ์ | ผล |
|-----------|----|
| สินค้าเดียวมีแคมเปญ A (`max_total_orders: 1` join ครบ, ต้นรายการ API) + แคมเปญ B (-฿50) → การ์ดขึ้นป้ายของ B ฿540 | pass (develop: ขึ้นป้าย A -10% = ผิด) |
| สินค้าที่มีแคมเปญเดียวและเต็มแล้ว → ฿590 ไม่มีป้าย | pass |
| เพดาน 2 คน join 1 คน (ยังไม่ครบ) → มีป้าย -10% ฿531 | pass |
| category และ /search ตรงกันที่ 320/390/1280 ไม่มีการเลื่อนแนวนอน | pass |
| สมาชิกออกจากกลุ่ม → API `sold_out: false` ทันที การ์ดกลับเป็นป้าย A ภายใน ~62 วินาที (cache ≤ ~90 วินาที ADR-017) | pass |

## Negative / edge case
| กรณี | ผล |
|------|----|
| join แคมเปญที่ครบเพดานแล้ว (คนที่ 2) | 409 `GB_MAX_TOTAL_ORDERS_REACHED` — ถูกต้อง |
| cache ของรายการแคมเปญ | ป้ายกลับมาช้าได้ ≤ ~90 วินาทีหลังมีคนออก — ยอมรับตาม ADR-017 |

## ข้อสังเกต
- nit: assertion ของ P7 อยู่ใน test ชื่อ `AC-594 ...` ยังไม่มี test ที่ขึ้นต้นด้วย `AC-617`
- Playwright HTML report (screenshot ทุก step) ดูได้ใน CI artifact `e2e-evidence-<i>` ของ PR #1109
