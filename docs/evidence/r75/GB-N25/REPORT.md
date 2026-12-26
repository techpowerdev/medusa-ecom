# QA GB-N25 — ส่วน "แคมเปญที่กำลังจัด" ปัดด้านข้างบนมือถือ (spec 04 กฎ 79, AC-624–625)
PR #1125 · head 705f10fc (ตรวจซ้ำหลังแก้ความกว้างการ์ด; รอบแรกผ่านที่ 510df65a) · prod build (backend :9116, storefront :8116) · 2026-12-26

| AC | Result | Evidence |
|----|--------|----------|
| AC-624 | pass | unit `e2e/gb-n25-carousel.unit.spec.ts` 3/3 + `sfui-15-select.unit.spec.ts` 3/3; vitest `gb-n25-home-campaigns-carousel.test.tsx` 3/3; `embla-carousel-react` "8.6.0" ตรงตัว; `ui/carousel.tsx` ตรง manifest ของ shadcn |
| AC-625 | pass | `e2e/gb-n25-home-campaigns-layout.spec.ts` 2/2 (ใช้ความกว้าง 0.8–0.9 ของ innerWidth ที่ 390/320); regression `fs-44` / `fs-n5` / `gb-n24` (AC-623) 7/7; qa1-390-mixed-order.png, qa3-390-touch-swiped.png, qa4-390-keyboard-tab.png, qa6-1280-grid.png, qa8-390-single-card.png |

## ตรวจเพิ่มจากมุมลูกค้า (spec QA 11/11 ผ่าน)
- ความกว้างการ์ด (83vw): 320 → 266px (0.831), 390 → 324px (0.831), 768 → 637px (0.829) ทุกใบเท่ากัน; หน้าไม่ล้นแนวนอนทุกขนาด (scrollWidth = innerWidth); แถวล้นถึงขอบจอ
- ใบแรกเริ่มตรงแนว content (x = 24 = x ของหัวข้อ) ทุกขนาด; เห็นขอบการ์ดใบถัดไป 14px (320) / 26px (390) / 91px (768)
- ปัดไปใบสุดท้าย: ขอบขวาของการ์ดสุดท้ายหยุดตรงแนว content (296/366/744 = vw − 24) ใบก่อนหน้าโผล่ซ้าย ไม่มีช่องว่างแปลก; ปัดต่อแล้วไม่เลื่อน
- aria-label ต่อใบ "1 จาก N" … "N จาก N" ครบทุกใบ (นับเฉพาะใบที่ render); ใบเดียว = "1 จาก 1"
- 390 แฟลช + กลุ่ม 3 ใบปนกัน: ใบแรกเป็นแฟลช ตามด้วยการ์ดกลุ่มตามลำดับเดิม, ทุกใบ top เท่ากัน; region `aria-label="แคมเปญที่กำลังจัด"` + `aria-roledescription="carousel"`, slide role=group / `aria-roledescription="slide"`, ไม่มีปุ่มลูกศร; นับถอยหลังในการ์ดแฟลชยังเดิน — qa1 (ลำดับเทียบ develop ตรวจในรอบ 510df65a; รอบนี้ยืนยันจากโค้ด)
- เมาส์: ลากบนลิงก์ของใบที่ 2 แล้ว URL ไม่เปลี่ยน; คลิกใบที่ 2 ไป `/th/group-buy/<id>` ถูกใบ
- touch (CDP touch event): ปัดซ้าย 2 ครั้งใบที่ 3 เข้าจอ, ปัดขวาถอยกลับ, tap หลังปัดไปหน้าถูก — qa3
- คีย์บอร์ด: Tab ไปลิงก์ในใบที่ 3 ที่อยู่นอกจอ Embla เลื่อนให้เห็น; ArrowLeft/ArrowRight เลื่อนทีละใบ — qa4
- 1280: การ์ดแฟลชที่มีแถวสินค้าเต็มแถว, การ์ดกลุ่ม 2 คอลัมน์ ไม่ซ้อนกัน, `transform: none`, ลากด้วยเมาส์แล้วไม่เลื่อน — qa6
- กรณีขอบ: เหลือใบเดียวที่ 390 การ์ดตรงแนว content ทั้งซ้ายขวา (x 24, กว้าง 342 = หัวข้อ) — qa8; ที่ 1280 ใบเดียว 1 คอลัมน์ (608/1232px) ตามกฎ 79d; ปิดใบสุดท้ายแล้วไม่มีส่วน `home-campaigns`
- ภาพทั้ง 5 รูปเปิดดูแล้ว ไม่มี PII แต่ละรูป ≤ 48KB

## ข้อสังเกต (ไม่ใช่ defect — อยู่นอก spec)
1. prefers-reduced-motion: Embla ยังเล่น animation เพราะ `ui/carousel.tsx` ของ CLI ไม่อ่านค่านี้ — follow-up ตั้ง `duration`/`jump` ผ่าน wrapper
2. computed `touch-action` ของ viewport = `auto` ใน Chromium จำลอง touch ปัดได้ปกติ ยังไม่ได้ทดสอบบนมือถือจริง (iOS Safari)
3. ที่ 320 เห็นขอบการ์ดใบถัดไปเพียง 14px (390 เห็น 26px) — ยังสังเกตได้
