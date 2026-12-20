# ADR-053 ที่อยู่ไทยของ affiliate: ค้นด้วยช่องเดียวใน browser จาก `@geothai/core` เก็บชื่อภาษาไทย backend ตรวจตอนบันทึก

สถานะ: **accepted** (owner อนุมัติ 2026-12-20 หลังอ่าน PR #902) · ประวัติ: (planner 2026-12-20 รอบสอง — แทนฉบับแรกที่เลือก vendor JSON ของ `kongvut/thai-province-data` + dropdown แบบ cascade; แก้ตาม review #902: `match()` ของ library,
เก็บ `name_th` ตามแถว, wrapper backend async)
เกี่ยวข้อง: spec 13 (กฎ 4, 10, 15, 23, 24), ADR-051 D4, ADR-030 (shadcn), ADR-043 (ฟอร์ม)

## บริบท
- ฟอร์มต้นแบบของ owner ต้องการที่อยู่ตามบัตรประชาชน; Xendit ต้องการ `street_line_1` + `city` (+ `province_state`, `postal_code`) — probe 2026-12-20 ยืนยันว่า**รับภาษาไทยทั้งหมด**
  (`ACCEPTED` → `SUCCEEDED`) จึงไม่ต้องมีชื่ออังกฤษ
- owner (2026-12-20): ค้นด้วยช่องเดียว (ตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์) แทน dropdown สี่ชั้น; เก็บชื่อภาษาไทยอย่างเดียว ไม่เก็บ id; ไม่พบ → กรอกเองได้ (แอดมินตรวจกับรูปบัตร);
  ค้นฝั่ง browser (คำถาม owner "ค้นจาก backend จะช้าไหม")
- Medusa: Region/Country ระดับประเทศ, `province` ของ address เป็นข้อความอิสระ; ไม่พบ plugin ที่อยู่ไทยใน medusajs.com/integrations
- โปรเจกต์มีสอง app ใน pnpm workspace (`apps/backend`, `apps/storefront` — `pnpm-workspace.yaml` มีแค่ `apps/*`) ไม่มี package ร่วม

## ผลค้นคว้า (session หลัก 2026-12-20 — รัน offline)
- `@geothai/core` 5.0.1 (npm; dataVersion 2026.12.7; license โค้ด MIT / ข้อมูล CC-BY-4.0 — ต้องใส่ attribution; ESM-only `"type": "module"`, exports `.`, `./types`, `./abolished`; ไม่มี dependency)
  เทียบกับ kongvut (DOPA) 7,436 ตำบล + `thailand-geography-json` (postalCodes):
  - ตำบล 7,436 ตรงทางการ (ต่าง 1 ชื่อสะกด: "ปอภาร (ปอพาน)" ร้อยเอ็ด); ไม่มีแถวที่ไม่มีรหัสไปรษณีย์
  - ตำบลที่มีหลายรหัส 86 แห่ง: มีครบ 83; ขาดบางรหัส 15 ตำบล; รหัสไม่ตรง 12 ตำบล (ส่วนใหญ่ อ.สันทราย เชียงใหม่ 50290 vs 50210)
  - ชื่ออำเภอในกรุงเทพฯ มีคำว่า "เขต" นำหน้า ต่างจังหวัดไม่มี → ต้องกำหนดรูปแบบมาตรฐานของเราเอง
  - ขนาด: `dist/areas-*.js` 538 KB raw / ~117 KB gzip + `index.js` ~2 KB gzip; `@geothai/core/abolished` 172 KB (ไม่ใช้)
- `thai-address-universal`: ขาดตำบลจริง (รัชดาภิเษก, บางบอนเหนือ/ใต้, คลองบางบอน, พระโขนงใต้ ฯลฯ), 43 แถวไม่มีรหัส, หลายรหัสครบแค่ 8/86; ~70 KB gzip (ไทยอย่างเดียว บีบอัดคำ)
- Next 16 (docs `next-config-js/headers` หัวข้อ Cache-Control, ปรับปรุง 2026-12-04): "Next.js sets the `Cache-Control` header of `public, max-age=31536000, immutable` for truly immutable
  assets. It cannot be overridden." — chunk จาก dynamic import มี hash ในชื่อใต้ `/_next/static/chunks/`

## ทางเลือก
### D1 แหล่งข้อมูล
1. **[เลือก]** npm `@geothai/core` 5.0.1 (pin ตรงตัวทั้งสอง app) — ข้อมูลครบที่สุดที่ตรวจ, มี type, ไม่มี dependency; ข้อบกพร่องรหัสไปรษณีย์บางตำบลรับได้เพราะมีทาง "กรอกเอง" (spec 13 กฎ 24)
2. `thai-address-universal` — เล็กกว่า ~50 KB gzip แต่ข้อมูลขาดตำบลจริงและรหัส → ไม่เลือก
3. vendor JSON ของ `kongvut/thai-province-data` (ฉบับแรกของ ADR นี้) — ต้องดูแล script/pipeline เอง และไม่มีรหัสหลายรหัสครบ → ไม่เลือก
4. `thai-address-autocomplete-react` v2 — ไม่มีบน npm; `thaizip` — ข้อมูลเก่า/ไม่ครบ → ไม่เลือก
5. Google Places / Longdo Map API — ส่งข้อความที่อยู่ (PII) ออกนอกระบบ + มีค่าใช้จ่าย/key → ไม่เลือก

### D2 ค้นที่ไหน
1. **[เลือก] ค้นใน browser** — wrapper ฝั่ง storefront (`src/lib/thai-address/`) โหลด `@geothai/core` ด้วย `import()`; ผลทันทีไม่มี round trip; ข้อความที่ผู้ใช้พิมพ์ไม่ออกจาก browser (ดีกว่าเรื่อง PII)
2. route `GET /affiliate/th-address?q=` ที่ backend — ทุกตัวอักษรเป็น round trip (ต้อง debounce ยังช้ากว่า) และส่งข้อความที่พิมพ์ข้ามเครือข่าย; ต้องตัดสินเรื่อง auth/rate limit ก่อนมี token → ไม่เลือก
- **backend ตรวจอย่างเดียว** (wrapper `src/modules/affiliate/utils/thai-address.ts`: `async isValidThaiAddress(subdistrict, district, province, postal_code)` + `toStoredArea(row)`) ตอนบันทึก —
  ไม่เชื่อ client; ใช้ **`match()` ของ `@geothai/core`** หาแถว (ไม่สนคำนำหน้า, รับ postal code) แล้วเทียบ `toStoredArea(row)` กับค่าที่ส่งมาตรงตัว — ไม่เขียนตัวจับคู่ชื่อเอง; ที่อยู่ที่บันทึกแล้วไม่ตรวจซ้ำ
- **wrapper ต่อ app เป็นที่เดียวที่ import library** → เปลี่ยน library แก้ไฟล์เดียวต่อ app; backend ตั้ง `"module": "Node16"` → static import ของ package ESM-only ได้ TS1479 → wrapper ใช้
  `await import("@geothai/core")` แบบ cache promise (ฟังก์ชันจึง async) และ jest unit เพิ่ม `@geothai` ใน `transformIgnorePatterns` แบบที่ OPS-47 ทำกับ package ESM อื่น
- **storefront ค้นเอง** ไม่ใช้ `search()` ของ library เพราะ `search()` ไม่มีแถวต่อรหัสไปรษณีย์ (ตำบลหลายรหัสต้องแยกรายการ — spec 13 กฎ 15d) และไม่ AND หลายคำข้ามช่อง ("บางรัก กรุงเทพ", "หนองบัว 40");
  normalize (NFC, ตัดคำนำหน้า ต./ตำบล/แขวง/อ./อำเภอ/เขต/จ./จังหวัด, ช่องว่าง) ใช้กับ**ข้อความที่ผู้ใช้พิมพ์เท่านั้น** — ไม่ใช้กับค่าที่เก็บ
- `toStoredArea` (สองสำเนา backend + storefront เพราะไม่มี package ร่วม) ตรึงด้วยตารางกรณีเดียว `tools/thai-address/stored-area-cases.json` ที่ unit ของทั้งสอง app อ่าน; backend มี round trip ทุกแถวของ dataset
  (`isValidThaiAddress(toStoredArea(row))` = true) และ e2e สมัครด้วยที่อยู่ที่เลือก (spec 13 AC-423) ยืนยันว่าสองฝั่งตรงกัน
- ทางที่ไม่เลือก: package ร่วมใน workspace (`packages/*`) — เพิ่มโครง workspace/build (transpile ใน Next, build ของ Medusa) เพื่อโค้ด ~10 บรรทัด ·
  canonical แบบตัดคำนำหน้ากว้าง (ฉบับก่อน review #902) — ตัดชื่อจริงผิด เช่นตำบล "จ.ป.ร." อ.กระบุรี จ.ระนอง

### D3 รูปแบบที่เก็บ
- เก็บ **`name_th` ของแถวใน dataset ตรงตัว** ยกเว้นอำเภอของกรุงเทพมหานครที่ตัด "เขต" ที่ต้นชื่อ (ให้รูปเดียวกับต่างจังหวัด) ใน `subdistrict`, `district`, `province` + `postal_code` + `address_manual`
  — ไม่ตัดคำนำหน้าอื่น; ไม่เก็บ id ของ dataset (dataset เปลี่ยน id ไม่กระทบข้อมูลเดิม)
- mapping ไป Xendit เติมคำนำหน้า: กรุงเทพมหานคร → "แขวง"/"เขต", อื่น → "ตำบล"/"อำเภอ" (spec 13 กฎ 10)
- attribution CC-BY-4.0: ไฟล์ `NOTICE` ใน repo + ข้อความสั้นใต้ฟอร์มที่อยู่ (`affiliate-payee-address-attribution`)
- bump: pin เวอร์ชันเดียวกันทั้งสอง app, รัน `tools/thai-address/compare-dataset.py` (ย้ายจาก script ที่ session หลักใช้ตรวจ — task KYC-11 ทำตอน bump ครั้งแรก ไม่อยู่ใน KYC-1) แนบผลใน PR,
  runbook หา affiliate ที่ที่อยู่หายจาก dataset ใหม่ (spec 13 กฎ 23)

### D4 การโหลดข้อมูลใน browser
- dynamic import → chunk แยกที่มี hash → Next เสิร์ฟ `public, max-age=31536000, immutable` (ทับไม่ได้) → ดาวน์โหลดครั้งเดียวต่อเวอร์ชัน; CDN/reverse proxy หน้า storefront ต้องไม่ทับ header นี้ (`production.md` — KYC-8)
- **prefetch ตอน idle** บนหน้าที่มีฟอร์มที่อยู่ (`requestIdleCallback` → `import()`), focus ระหว่างโหลดรอ promise เดิม → ผู้ใช้ส่วนใหญ่ไม่เห็นการรอ; หน้าอื่นไม่โหลด chunk (AC-435)
- ส่วนต่างขนาดกับ `thai-address-universal` (~117 vs ~70 KB gzip) ยอมรับได้เพราะโหลดครั้งเดียว/cache/prefetch
- ทางที่ไม่เลือก: service worker (over-engineering — CLAUDE.md ข้อห้าม 3); script ตัดข้อมูลไทยอย่างเดียวจาก geothai ตอน build (เล็กลงแต่ต้องดูแล pipeline เอง — เปิดไว้ถ้าวัดแล้วช้าจริง)

### D5 UI: Combobox ของ shadcn
- **[เลือก]** `pnpm dlx shadcn@4.23.1 add command` → `src/components/ui/command.tsx` + dependency `cmdk` 1.1.1 (MIT, peer React ^19 ตรงกับที่ใช้) ประกอบกับ `Popover` ที่มีแล้วตามตัวอย่าง Combobox
  ของ shadcn (`shouldFilter={false}` — เราค้นเอง); ตามกฎ "shadcn add ก่อนเขียนเอง" และ ADR-030 (Radix/cmdk เข้าผ่าน `src/components/**` เท่านั้น; ไม่แก้ไฟล์ CLI)
- ทางที่ไม่เลือก: `Select` สี่ชั้น (ช้ากว่าและต้องรู้ชื่ออำเภอก่อน), เขียน listbox เอง (ซ้ำกับ shadcn)

## ผลที่ตามมา
- dependency ใหม่: `@geothai/core` (backend + storefront), `cmdk` (storefront ผ่าน shadcn) — lockfile เปลี่ยนใน KYC-1/KYC-6a; ระวัง `minimumReleaseAge` ของ pnpm (เวอร์ชันออกเกิน 24 ชม. แล้ว)
- ไม่มี route ที่อยู่ใน backend; validation ฝั่ง server ใช้ dataset เดียวกับ client (เวอร์ชันเดียวกัน)
- ข้อมูลบางตำบลของ geothai อาจไม่ตรงความจริง → ผู้ใช้ใช้ "ไม่พบที่อยู่ของฉัน" และแอดมินตรวจกับรูปบัตร; ถ้าพบบ่อยค่อยพิจารณารายงาน/patch ต้นทาง
- ต้องคง attribution ของข้อมูล (CC-BY-4.0) ทั้งใน repo และหน้าเว็บ
