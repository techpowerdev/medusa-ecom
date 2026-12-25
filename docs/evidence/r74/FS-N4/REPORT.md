# QA FS-N4 — การ์ดสินค้าที่สิทธิ์แฟลชหมดแสดงราคาปกติ (PR #1090)

Spec: `docs/spec/03-flash-sale.md` กฎข้อ 56, AC-602–603 · ตรวจที่ `72074754` (prod build: `next build` + `next start`) · ภาพก่อนจาก prod build ของ develop `025b5d74` (หลัง FS-N3)

| AC | Result | Evidence |
|----|--------|----------|
| AC-602 | pass | vitest `src/fs-n4-card-sold-out-regular-price.test.tsx` + unit เดิมตาม (5) 6 ไฟล์ 74/74; `e2e/sfui-baseline.unit` + `sfui-21-consistency.unit` + `evidence-budget.unit` 26/26 |
| AC-603 | pass | `e2e/fs-n4-card-sold-out-regular-price.spec.ts` 3/3 (positive control + 390 + 1280); บน build ของ develop ล้มที่ 390 collection (`flash-*` = 1) — before-collection-sold-out-390.png, after-collection-sold-out-390.png, after-collection-sold-out-1280.png, after-related-sold-out-390.png, after-pdp-sold-out-390.png; e2e เดิม fs13/fs14/fs16/fs-33/fs-43/fs-44/fs-n2/fs-n3 28/28 |

## ภาพ
- `before-collection-sold-out-390.png` — develop: การ์ด X มีป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" + ฿1,000
- `after-collection-sold-out-390.png` — การ์ด X ฿1,000 ไม่มีป้าย (เหมือนการ์ด A ที่ไม่มีแฟลช)
- `after-collection-sold-out-1280.png` — เช่นเดียวกันที่ 1280px
- `after-related-sold-out-390.png` — "สินค้าที่เกี่ยวข้อง" บน PDP ของ A: การ์ด X ฿1,000 ไม่มีป้าย
- `after-pdp-sold-out-390.png` — PDP ของ X ยังแจ้ง "สิทธิ์ราคาพิเศษหมดแล้ว สั่งซื้อได้ในราคาปกติ" (กฎข้อ 38b คงเดิม)

## Negative/edge case (นอก spec — spec ชั่วคราวของ qa ไม่ commit) 4/4 pass
- `/store` (`StoreHits`) 390px: สิทธิ์หมด → ราคาปกติ ไม่มี `flash-*`/ข้อความป้าย; แคมเปญขายบางส่วน (cap 2 ขาย 1) ยังมี `flash-price`
- collection: ขายบางส่วน = ราคาแฟลช, ขายครบ = ราคาปกติ, แคมเปญจบแล้ว = ราคาปกติ
- PDP: แคมเปญจบ → ไม่มี `flash-sold-out`; ขายครบ → มี
- ซื้อเกิน cap: order ถัดไปหลังสิทธิ์หมดได้ราคาปกติ (total 1000)
- กดซ้ำ/webhook replay: ไม่เกี่ยว (PR แก้เฉพาะการแสดงผล)

## Defect
ไม่พบ · ข้อสังเกต: `e2e/fs-44-flash-campaign-card.spec.ts:224` ชื่อ evidence `03-home-flash-card-sold-out` มีคำนี้เป็นส่วนหนึ่งของชื่อ (ไม่ใช่ testid; AC-5 ผ่าน) — ให้ FS-N5 เปลี่ยนชื่อตอนแตะไฟล์

Playwright HTML report (screenshot ทุก step) + trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #1090
