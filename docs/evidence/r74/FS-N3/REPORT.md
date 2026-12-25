# QA FS-N3 — ราคาแฟลชบนการ์ด "สินค้าที่เกี่ยวข้อง" ของ PDP (PR #1086)
Spec: `docs/spec/03-flash-sale.md` กฎข้อ 55 · AC-590–591 · qa ตรวจที่ head `2de894d2` (develop `b8833ad2`) ด้วย prod build ทั้ง backend และ storefront
หมายเหตุ: หลัง qa owner ตัดสินใหม่ (#1088) — helper เปลี่ยนชื่อเป็น `flashPriceAbsent` (สิทธิ์หมด = ไม่มีราคาแฟลช) แก้ที่ head `a208056e` (re-review); ป้าย "สิทธิ์ราคาพิเศษหมดแล้ว" บนการ์ด (ภาพ after ของ C) จะถูกลบใน FS-N4 (กฎ 56)

| AC | Result | Evidence |
|----|--------|----------|
| AC-590 | pass | unit `src/fs-n3-card-flash-ready.test.tsx` ผ่านบน PR และล้มบน develop · `sfui-n9-search-page-parallel.test.ts` ผ่าน 7/7 |
| AC-591 | pass | `after-related-1280.png`, `after-related-390.png` · e2e `fs-n3-related-flash.spec.ts` ผ่าน · e2e เดิมที่ AC ระบุ 8 ไฟล์ ผ่านรวม 22/22 |

## ภาพก่อน/หลัง: หน้า PDP ของสินค้า A ส่วน "สินค้าที่เกี่ยวข้อง" (`related-products-container`)
ข้อมูลชุดเดียวกันทั้งสองฝั่ง: B อยู่ในแฟลช active (ลด 20%), C อยู่ในแฟลชที่สิทธิ์หมด (`total_cap 1` ขายครบ)
| | 390px | 1280px |
|---|---|---|
| ก่อน (develop) | `before-related-390.png`: B ฿590, C ฿1,290 ราคาปกติทั้งคู่ | `before-related-1280.png` |
| หลัง (PR) | `after-related-390.png`: B ฿472 พร้อม ~~฿590~~ · C ป้ายสิทธิ์หมด + ฿1,290 (ป้ายถูกลบใน FS-N4) | `after-related-1280.png` |

## ตรวจเพิ่ม (บน PR)
| รายการ | Result |
|---|---|
| ส่วนราคาของการ์ดใน related ตรงกับการ์ดใน rail หน้าแรก | pass |
| ราคาบน PDP หลักของ A ยังเป็น ฿890 ไม่มี `flash-price` | pass |
| PDP หนึ่งหน้ายิง server action แฟลชของ related เพียง 1 ครั้ง | pass |
| abort action แฟลช (390/1280): การ์ดแสดงราคาปกติ, PDP หลักยังอยู่, ไม่มี pageerror/console error ของแอป | pass |
| ไม่ล้นจอที่ 390 ทั้งกรณีปกติและ abort | pass |
| edge: คลิกการ์ด B → PDP ของ B แสดงแบนเนอร์แฟลช + ฿472; back กลับ A ยังแสดงแฟลช | pass |
| edge: `ends_at` ของแคมเปญ B ผ่านไปแล้ว → เปิด PDP A ใหม่ การ์ด B เป็น ฿590 ทันที | pass |

CI artifact: `e2e-evidence-<i>` ของ run PR #1086
