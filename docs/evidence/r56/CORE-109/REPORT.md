# QA — CORE-109 (PR #711) ป้าย `flash-card-sold-out` บรรทัดเดียว

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 170, AC-241
- ตรวจที่ head `c993bdce` บน production build (`medusa build` + `medusa start`, `next build` + `next start`), DB/Redis แยกของ qa
- วัด 4 หน้า (collection, `/store`, `/search`, rail หน้าแรก) × 4 ความกว้าง (375/390/768/1280) × การ์ด sold-out 2 ใบ = 32 จุด: ป้ายสูง 24px (line-height 20 + padding 4) = หนึ่งบรรทัดทุกจุด, กว้าง 127.9px, การ์ดแคบสุด 151.5px ที่ 375, computed `white-space: nowrap`; ≤ 390 ราคาขึ้นบรรทัดใหม่ใต้ป้าย, ≥ 768 ราคาอยู่บรรทัดเดียวกับป้าย

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-241 | ป้าย `flash-card-sold-out` บรรทัดเดียวที่ 375×812 และ 390×844 บนการ์ด collection, ไม่ล้น `product-wrapper`, สีและข้อความเดิม | pass (qa วัดเอง; e2e ของ PR แก้ตาม D-1 แล้ว) | 01-collection-375.png, 02-store-390.png |
| กฎข้อ 170 | บรรทัดเดียวทุกความกว้างและทุกหน้า (collection, `/store`, `/search`, rail หน้าแรก) | pass | 03-search-768.png, 04-home-rail-1280.png, 05-home-rail-375.png |
| regression | `e2e/fs-41-card-sold-out-muted.spec.ts` (สี muted) | pass | 1 passed |

## Edge case
| กรณี | ผล |
|------|----|
| ชื่อยาว (5–6 บรรทัดที่ 375) + ราคา ฿1,250,000 | pass — ป้ายบรรทัดเดียว ไม่ทับชื่อ ราคาอยู่ในการ์ด |
| ราคา ฿199,000 | pass |
| การ์ดที่ไม่มีป้าย — เทียบตำแหน่ง element กับกล่องราคาแบบ develop | pass — เท่ากัน 16/16 จุด |
| การ์ด flash ที่ยังขาย ฿1,000,000 คู่ ฿1,250,000 ขีดฆ่า ที่ 375 | pass — อยู่ในการ์ดทุกหน้า |
| จำลองโค้ด develop ที่ 375 | ป้ายสูง 64px (3 บรรทัด) — ยืนยันว่า bug มีจริง |
| `/store` หลังค้นหา ผลค้นหา render ใหม่ ป้ายหายชั่วครู่ (1 ใน 4 รอบ) แล้วกลับมา | ไม่ใช่ defect ของ PR (พฤติกรรมเดิมของ `/store`) |

## Defects
- **D-1 (แก้แล้วใน PR)**: `e2e/core-109-flash-label-one-line.spec.ts` ผ่านลอยบน production build — วัดขณะ Next streaming ยังซ่อน element (`{"height":0,…}`) และยังผ่านเมื่อบังคับ CSS แบบ develop → เพิ่ม `toBeVisible()` ก่อนวัด + assert `height > 0` แล้วกรณี CSS แบบ develop ล้มถูกต้อง (`Expected <= 25, Received 44`)

## Screenshot
- `01-collection-375.png`, `02-store-390.png`, `03-search-768.png`, `04-home-rail-1280.png`, `05-home-rail-375.png`

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #711
