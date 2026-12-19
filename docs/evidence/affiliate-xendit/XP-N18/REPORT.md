# QA XP-N18 — ตัดปลายทางการถอน PromptPay ฝั่ง admin/portal (PR #900)

- spec: `docs/spec/12-affiliate-xendit-payout.md` กฎ 41 (d, f, g), AC-427 ส่วน N18
- head ที่ตรวจ: `502301c5` (stack บน XP-N17 #899) · prod build ตาม `ci.yml` job e2e
- Xendit = `tools/xendit-mock` (ไม่เรียก Xendit จริง) · Stripe key ปลอม — ไม่จ่ายเงินจริง
- admin ตรวจทั้ง `lng=en` และ `lng=th`; portal ที่ 375 และ 1280
- Playwright HTML report ทุก test อยู่ใน CI artifact `e2e-evidence-<i>` (trace เฉพาะ test ที่ล้ม)

## ตาราง AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-427 (N18) drawer ข้อมูลรับเงินไม่มี `affiliate-payout-info-account-type` | pass | 01-drawer-en-no-account-type.png; e2e `xp-8a` AC-385/AC-427 |
| AC-427 (N18) prompt Clear ไม่พูดถึงประเภทบัญชี (en/th) | pass | 02-clear-prompt-th.png |
| AC-427 API `account_type` `MOBILE_NO`/`NATIONAL_ID` → 400 `invalid_data` ค่าเดิมไม่เปลี่ยน; `BANK_ACCOUNT` → 200 | pass | ผลลัพธ์ test ad-hoc QA-2 |
| กฎ 41g payout `requested` ที่ snapshot เป็น PromptPay → `invalid_request` ยัง `requested` ไม่เรียก mock และ Reject ได้ | pass | 03-approve-snapshot-promptpay-en.png |
| กฎ 41d portal ปลายทาง = ชื่อธนาคาร •••• 4 ตัวท้าย ไม่มี "พร้อมเพย์"; เพดาน ฿700,000 | pass | 04-portal-dialog-bank-375.png; e2e `xp-9` |
| ขอบเขตกฎ 41: checkout ของลูกค้ายังมีตัวเลือก PromptPay (Stripe) | pass | 05-checkout-promptpay-option.png |
| AC-427 (N18) e2e `xp-8a`/`xp-8b`/`xp-9` ผ่านโดยไม่มีเคส PromptPay | pass | `--workers=1` 13/13 passed |

## รายละเอียด
1. drawer (en/th): ไม่มีช่อง Account type; ช่องธนาคาร ชื่อธนาคาร ชื่อบัญชี และเลขบัญชีแสดงตั้งแต่เปิด (Clear disabled เมื่อยังไม่มีข้อมูล); เลขบัญชี 9 หลัก/ตัวอักษร/13 หลัก → error ใต้ช่องและไม่มี POST; เลข 12 หลักมีขีด → บันทึกเป็น `BANK_ACCOUNT` + `bank_code` และตัดขีดออก; prompt Clear en "The bank, bank name, account name and account number are removed." / th "ธนาคาร ชื่อธนาคาร ชื่อบัญชี และเลขที่บัญชีจะถูกลบ" กดยกเลิกแล้วไม่มี request
2. API: `MOBILE_NO`, `NATIONAL_ID`, `MOBILE_NO` ที่แนบ `bank_code`, `"bank_account"`, `null`, `""` → 400 `invalid_data` ทั้งหมด; `"BANK_ACCOUNT"` → 200
3. Approve: ธนาคารแสดง "Kasikornbank/กสิกรไทย •••• 1234"; snapshot PromptPay → ข้อความ "No payout info ready for transfer" (th ตาม key เดียวกัน) → ยืนยันแล้วได้ toast `invalid_request` แถวยัง `requested`, `total_creates` ของ mock ไม่เพิ่ม, API ได้ 400 `XENDIT_PAYOUT_REJECTED`, Reject ผ่าน UI ได้; `payout_info` PromptPay ใน DB → toast payout info ไม่พร้อม โดยไม่เปิดกล่อง, API ได้ 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`
4. portal (375/1280): "โอนเข้า ไทยพาณิชย์ •••• 3334" (U+00A0) ไม่มีเลขเต็มหรือคำว่าพร้อมเพย์ ไม่ล้นแนวนอน; สุทธิ ฿700,000 พอดีถอนได้; ฿700,000.01 → notice `above_maximum` "(สูงสุด ฿700,000)"; `payout_info` PromptPay ใน DB → notice `payout_info`
5. checkout ขั้นจ่ายเงินมี `payment-option-pp_stripe-promptpay_stripe` ("พร้อมเพย์"), บัตร และ manual (ไม่ได้จ่ายจริง)
6. e2e xp-8a/xp-8b/xp-9 `--workers=1`: 13 passed

## Defect
ไม่พบ

## ข้อสังเกต
- N1 snapshot PromptPay: กล่อง Approve ยังเปิดและกดยืนยันได้ ประโยคอ่านว่า "Transfer ฿515.00 to No payout info ready for transfer via Xendit. This cannot be undone." และ toast บอกว่า "Xendit rejected the transfer (invalid_request)…" ทั้งที่ไม่ได้เรียก Xendit — ผลลัพธ์ตรงกฎ 41g แต่ UX ต่างจากกรณี `payout_info` ไม่พร้อม (toast โดยไม่เปิดกล่อง); เป็น follow-up ระดับ nit (ข้อมูลแบบนี้มีแค่ใน DB ทดสอบ)
- N2 `apps/backend/src/admin/lib/affiliate-payout.ts:67` มีคำว่า "PromptPay" ใน comment (ไม่ผิด static ของ AC-427)
