# Evidence XP-N21 — export CSV ภาษีหัก ณ ที่จ่าย (ภ.ง.ด./50 ทวิ)

spec: `docs/spec/12-affiliate-xendit-payout.md` กฎ 44, AC-441 · PR #946 head `952026b3` (หลัง qa: `7f3b3b74` แก้ backend อย่างเดียว — `streamWhtExport` หยุดเมื่อ client ปิด, ผ่าน review รอบ 3 + CI) · qa 2026-12-21 (prod build backend + Xendit จำลอง, ข้อมูลสังเคราะห์ทั้งหมด)

| AC | Result | Evidence |
|----|--------|----------|
| AC-441 | pass | ac441-01-modal-en.png, ac441-02-payouts-th.png, ac441-03-modal-th-error.png · e2e `e2e/xp-n21-wht-export.spec.ts` · integration `affiliate-wht-export.spec.ts` (CI) |

## สิ่งที่ตรวจ (มุมแอดมิน)
ข้อมูลตั้งต้น: อัตราภาษี 3% และค่าธรรมเนียม ฿10 ตั้งผ่าน admin API ก่อนสร้าง payout ทุกรายการ
- manual paid ฿1,000 (ชื่อขึ้นต้น `=`/`-`, ที่อยู่มี `,` `"` และขึ้นบรรทัด) แก้ profile (tax_id และชื่อ) หลังจ่ายแล้ว
- xendit paid ฿1,234.56 ผ่านทางจริง: ขอถอน → approve → webhook SUCCEEDED (ชื่อขึ้นต้น `+`/`@`)
- xendit reversed (SUCCEEDED แล้ว REVERSED)
- `requested` 1 รายการ, `processing` 1 รายการ, manual paid ที่ `paid_at` อยู่นอกช่วง (40 วันก่อน)

ผลจาก UI (Export WHT → FocusModal → DatePicker เลือก 10 วันก่อนถึงพรุ่งนี้ → dblclick Download) เปิดด้วย python `csv` (strict):
- มี BOM `EF BB BF`, ทุก record ลงท้าย CRLF, ไม่มี LF เดี่ยวนอกเครื่องหมายคำพูด, ทุกช่องครอบ `"`
- header ตรงลำดับกฎ 44 (13 คอลัมน์)
- export เฉพาะ `paid` (owner 2026-12-21): มี 2 แถวคือ manual และ xendit เรียงตาม `paid_at`
- reversed, requested, processing และแถวนอกช่วงไม่อยู่ในไฟล์; คอลัมน์ `status` คงไว้
- ยอดเงิน: manual 1000.00 / 3 / 30.00 / (fee ว่าง) / 970.00 · xendit 1234.56 / 3 / 37.03 / 10.00 / 1187.53 (ROUND_DOWN ถูก)
- `tax_id` และชื่อเป็นค่าจาก snapshot แม้แก้ profile หลังจ่าย
- ชื่อที่ขึ้นต้น `=` `-` `+` `@` มี `'` นำหน้า; คอลัมน์เงินไม่มี `'`
- ที่อยู่ที่มี `,` `"` และขึ้นบรรทัดอยู่ครบในช่องเดียว
- `paid_at` เป็นเวลาไทย

ชื่อไฟล์ใช้วันสุดท้ายที่รวมและปี ค.ศ. (owner 2026-12-21):
- ค่าเริ่มต้น (เดือนก่อน: 1 พ.ย. 00:00 → 1 ธ.ค. 00:00) → `affiliate-wht-20261101-20261130.csv`
- 1 ธ.ค. 00:00 → 1 ม.ค. 00:00 → `affiliate-wht-20261201-20261231.csv`
- 11 ธ.ค. 20:32 → 22 ธ.ค. 20:32 → `affiliate-wht-20261211-20261222.csv`
- 5 ธ.ค. 13:30 → 20 ธ.ค. 09:15 → `affiliate-wht-20261205-20261220.csv`

## Negative / edge
- dblclick Download ส่ง request 1 ครั้ง และ modal ปิดหลังสำเร็จ
- server 500 (route mock, ตรวจบน head `b9a08dfb`): toast error ขึ้น modal ยังเปิด ปุ่มกดได้อีก และกดใหม่ดาวน์โหลดได้
- UI (lng=th): ช่วงเกิน 366 วัน → "ช่วงยาวได้ไม่เกิน 366 วัน" และไม่มี request
- จาก head `b9a08dfb`: from = to → "วัน "ถึง" ต้องอยู่หลังวัน "ตั้งแต่"" และไม่มี request; 366 วันพอดีดาวน์โหลดได้
- API (head `952026b3`):
  - ไม่มี token → 401
  - ไม่มี offset, ช่วง 367 วัน, from = to → 400 `invalid_data`
- API (ตรวจเพิ่มบน head `b9a08dfb`; head ใหม่แก้เฉพาะ filter สถานะ ชื่อไฟล์ และ BOM):
  - token ปลอม → 401
  - วันที่อย่างเดียว, from > to, ไม่ส่ง `paid_to`, ค่าที่ไม่ใช่วันที่, field เกิน, `paid_from` ซ้ำ → 400 `invalid_data`
  - ขอบช่วงเป็น `[paid_from, paid_to)`
  - POST → 404
- header: `text/csv; charset=utf-8`, `attachment; filename="affiliate-wht-20261201-20261231.csv"`, `Cache-Control: no-store`
- PII: เลขผู้เสียภาษีและชื่อไม่อยู่ใน log ของ backend
- จาก head `b9a08dfb`: `wht_payee` ไม่อยู่ใน `GET /admin/affiliate/payouts` และ `/:id`; ไม่มีไฟล์ใหม่ใน `static/`
- ข้อความ modal ภาษาอังกฤษ ("Paid payouts whose paid date is in the range…") และภาษาไทย ("รายการจ่ายที่จ่ายแล้ว ซึ่งวันที่จ่ายอยู่ในช่วง…") บอกว่าเฉพาะที่จ่ายแล้ว
- ภาษาไทยของ admin ครบ (ปุ่ม, หัวข้อ, คำอธิบาย, label, error); DatePicker โหมดไทยแสดงปี พ.ศ. ตาม locale ของ `@medusajs/ui` แต่ส่งค่า ISO ถูก
- FocusModal ที่ 1280 ไม่ล้น (scrollWidth = clientWidth)

## e2e / unit ในเครื่อง (prod build)
- head `952026b3`: `e2e/xp-n21-wht-export.spec.ts` passed · `test:e2e:unit sfui-26-forms` 17 passed (ไม่มี U+FEFF ดิบแล้ว)
- head `b9a08dfb` (spec ที่อ้างตาราง Payouts): `admin-form-discard-prompt`, `admin-dialog-title`, `admin-create-double-submit`, `admin-i18n-affiliate`,
  `admin-list-create-action`, `admin-modal-return-focus`, `admin-row-menu-escape`, `admin-row-menu-return-focus`, `admin-table-long-text`,
  `affiliate-admin-forms`, `affiliate-admin-payout-create`, `xp-8a-payout-settings`, `xp-8b-payout-approve` รวม `xp-n21-wht-export` → 87 passed

CI artifact: `e2e-evidence-<i>` (HTML report ทุก test; trace เฉพาะ test ที่ล้ม)

## Defect
- D1 (แก้แล้วใน `952026b3`): U+FEFF ดิบใน `e2e/xp-n21-wht-export.spec.ts` ทำให้ SFUI-26k ล้ม → เปลี่ยนเป็น `"\uFEFF"` (รวมทั้ง `WHT_EXPORT_BOM` ฝั่ง backend); CI `lint-typecheck` SUCCESS
