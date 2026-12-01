# qa FS-41 (#690) — ป้าย `flash-card-sold-out` บนการ์ดสินค้าสี muted เหมือน PDP (spec 03 กฎข้อ 46, AC-48)
ทดสอบที่ 37b6fb68 (prod build: `medusa start` + `next build && next start`, 1280 + 390, ทั้งไม่ login และลูกค้า login); report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-48 PLP collection 1280: การ์ด cap ครบ → `flash-card-sold-out` = `FLASH_CARD_SOLD_OUT_TEXT` สี computed = `text-muted-foreground` (lab(48.5 0 0)) ≠ `text-destructive` (lab(48.4 77.4 61.5)); พื้น = `bg-muted`, 12px/20px/400, padding 2px 8px เท่าเดิม; ไม่ถูกตัด อยู่ในกรอบการ์ด | pass | 01-plp-sold-out-muted-1280.png |
| AC-48 PLP 390 + หน้าแรก (rail) 1280/390 (ลูกค้า login): สี muted, ไม่ถูกตัด, ไม่มี horizontal scroll | pass | 02-home-sold-out-muted-390.png |
| AC-48 layout ของการ์ดไม่เปลี่ยน: สลับ class กลับเป็น `text-destructive` ใน browser แล้ววัดซ้ำ → ขนาดป้ายและความสูงการ์ดเท่าเดิมทุกจอ (PLP/หน้าแรก × 1280/390) | pass | ผล e2e qa |
| AC-48 การ์ด flash ที่ยังขายอยู่ (฿800 + ฿1,000 ขีดฆ่า) และการ์ดสินค้าปกติ (฿1,000) ไม่มีป้าย ไม่เปลี่ยน | pass | 01-plp-sold-out-muted-1280.png |
| AC-48 e2e `fs-41-card-sold-out-muted` + static `sfui-21-consistency.unit` (เอา `flash-card-sold-out` ออกจากข้อยกเว้น `text-destructive`) | pass | ผล e2e (1/1, 18/18) |

regression ผ่าน 44/44: fs-41 (1), fs-33 (8), fs-37 (6), flash-sale-fs13 (3), flash-sale-fs14 (5), flash-sale-fs16 (3), sfui-21-consistency.unit (18)

## Negative / edge
| กรณี | ผล |
|------|----|
| `/search?q=` และ `/store` (ค้นหา) ที่ 390 → ป้ายสี muted ไม่ถูกตัด | pass |
| ปิดแคมเปญที่ sold out (หมดอายุ) → การ์ดไม่มีป้าย แสดงราคาปกติ ฿1,000 | pass |
| ลูกค้าซื้อสินค้า flash แล้วแต่ cap ยังไม่ครบ (login) → การ์ดยังแสดง ฿800 ไม่มีป้าย sold-out | pass |

## ข้อสังเกต
- O-1 (เป็นมาก่อน ไม่ใช่ defect ของ FS-41): ที่ 390 ป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" ตัดเป็น 2 บรรทัดในกรอบ `bg-muted` แต่ยังอ่านได้ครบ อยู่ในการ์ด และ layout เท่ากับตอนเป็นสีแดง (วัดแล้ว) — backlog ถ้าต้องการบรรทัดเดียวบนมือถือ
- ใน 01 การ์ด EXPIRE ก็มีป้าย เพราะถ่ายก่อนปิดแคมเปญในกรณี edge
