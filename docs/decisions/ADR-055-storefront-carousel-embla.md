# ADR-055 ส่วนแคมเปญหน้าแรกปัดด้านข้างด้วย shadcn `carousel` (Embla)

สถานะ: **accepted** (owner 2026-12-25 เลือกทาง ก) · เกี่ยวข้อง: spec 04 กฎ 79 (GB-N25), ADR-030 (shadcn/ui), spec 09 กฎ 2–3
เลข ADR: ADR-050–054 ใช้บน `feature/xendit-payout` → ฉบับนี้ใช้ **ADR-055**

## บริบท
owner (r75): หลายแคมเปญพร้อมกัน มือถือปัดด้านข้าง เดสก์ท็อป 2 ใบต่อแถว · `src/components/ui/` ยังไม่มี carousel · กฎของโปรเจกต์: shadcn add ก่อนเขียนเอง
แต่ `carousel` ของ shadcn registry 4.23.1 ต้องใช้ dependency ใหม่ `embla-carousel-react` (ADR-030 pin dependency ราย ADR; spec 09: component ที่ต้องการ dependency ใหม่ → ต้องตัดสินก่อน)

## ทางเลือก
- **ก. shadcn `carousel`** (`pnpm dlx shadcn@4.23.1 add carousel`) + `embla-carousel-react` pin ตรงตัว — ได้ `role="region"`/`aria-roledescription="carousel"`, keyboard ลูกศร,
  option `breakpoints` ปิด Embla ที่ ≥ 1024px แล้วใช้ grid 2 คอลัมน์ใน DOM ชุดเดียว · ข้อเสีย: dependency + JS ฝั่ง client ของหน้าแรกเพิ่ม (builder วัด bundle ก่อน/หลังใน PR)
- **ข. CSS scroll-snap** (`overflow-x-auto snap-x snap-mandatory` ที่ < 1024px, grid ที่ ≥ 1024px) — ไม่มี dependency/JS · ข้อเสีย: เขียนเองนอก shadcn, ไม่มี a11y ของ carousel (แค่ scroll container)

## การตัดสินใจ
ก — ตามหลัก "shadcn add ก่อน" ของ owner; builder GB-N25: `npm view embla-carousel-react version time` เลือกเวอร์ชันล่าสุดที่ออก ≥ 24 ชม. (pnpm `minimumReleaseAge`),
pin ตรงตัวใน `apps/storefront/package.json` แล้วบันทึกเวอร์ชันในภาคผนวกของ ADR นี้ใน PR เดียวกัน; ไฟล์ `ui/carousel.tsx` ตรงผลของ CLI (ปรับผ่าน wrapper ใน `src/components/`);
import Embla ได้เฉพาะใน `src/components/**` (แบบ Radix — ADR-030 ข้อ 4); ถ้า CLI ขอ dependency อื่นเพิ่ม → หยุดแจ้ง planner;
ห้าม overwrite `ui/button.tsx` เมื่อ CLI ถามว่าจะเขียนทับ และเพิ่ม sha256 ของ `carousel.tsx` ใน `e2e/support/shadcn-ui.json` (spec 09 AC-19)

## ผลที่ตามมา
+ ใช้ component มาตรฐานของ shadcn พร้อม a11y · DOM ชุดเดียวทั้งมือถือ/เดสก์ท็อป (testid ไม่ซ้ำ)
− dependency ใหม่ 1 ตัวต้องดูแลตอน bump · หน้าแรก (static) มี client JS เพิ่ม — วัด bundle ก่อน/หลังใน PR

## ภาคผนวก: เวอร์ชันที่ pin (GB-N25)
- `embla-carousel-react` **8.6.0** (ออก 2025-04-04 — stable ล่าสุด ณ 2026-12-26; 9.0.0 ยังเป็น rc) pin ตรงตัวใน `apps/storefront/package.json`
  (CLI ใส่ `^8.6.0` — แก้เป็นตรงตัว) · dependency ตามมา: `embla-carousel` 8.6.0, `embla-carousel-reactive-utils` 8.6.0 (ผ่าน lockfile; CLI ไม่ขอ dependency อื่น)
- `pnpm dlx shadcn@4.23.1 add carousel`: สร้าง `src/components/ui/carousel.tsx`, ข้าม `ui/button.tsx` (ไม่ overwrite — diff ว่าง); `add carousel --dry-run --diff` = "No changes."
- bundle JS ของหน้า `/th` (รวมไฟล์ `<script src>` ของ build production): ก่อน 1,134,559 B (gzip 333,244) → หลัง 1,154,812 B (gzip 341,873) = +20.3 KB (+8.6 KB gzip)
