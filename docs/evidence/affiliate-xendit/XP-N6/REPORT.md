# QA XP-N6 — hygiene หน้า admin affiliate (spec 12 กฎ 27, AC-396)

PR #870 · head `12995b6d` · ตรวจบน prod build (`NODE_ENV=production medusa build` + `medusa start`) · admin lng=en และ th · viewport 1280×800 · 2026-12-19

| AC | Result | Evidence |
|----|--------|----------|
| AC-396 (unit) `withdrawalFeeSchema` "-1" → ข้อความช่วง, `account_name` 255/256 code point, i18n parity + clearPrompt | pass | backend jest 3 ไฟล์ 56 passed |
| AC-396 (a) CurrencyInput: 15 → 15 (dblclick = 1 POST), พิมพ์ 1.234 → 1.23 → `{ withdrawal_fee: "1.23" }`, -1 → ข้อความช่วง | pass | 01-fee-minus1-range-th.png, e2e `xp-8a` |
| AC-396 (a) บันทึกล้ม (500 / abort) → toast `withdrawalFee.errors.saveFailed` ไม่ใช่ข้อความดิบ / "Failed to fetch" | pass | 02-fee-save-failed-toast-en.png |
| AC-396 (b) drawer: ผิดรูปแบบอย่างเดียว → error ใต้ช่อง ไม่มี toast fillAll; ช่องว่าง → toast fillAll | pass | 03-payout-info-invalid-no-toast-th.png |
| AC-396 (b) `account_name` 256 code point (ไทย/emoji) → `accountNameLength` ไม่มี request; 255 บันทึกได้; prompt Clear บอกประเภทบัญชี+ธนาคาร | pass | 04-account-name-256-en.png |
| AC-396 (c) ป้าย Fee/Net แบบ sr-only อยู่ใน accessibility tree, ไม่ล้นที่ 1280 ทั้ง en/th | pass | 05-payouts-fee-net-th-1280.png, e2e `xp-8b` D1 |

## ผล e2e
- spec ของ PR และทุก spec ที่อ้างหน้า affiliate admin รวม 26 ไฟล์ (`xp-8a`, `xp-8b`, `xp-9`, `affiliate-admin-*`, `admin-*` ที่แตะหน้า affiliate, `af-31`, `af-n5`, `affiliate-portal-pages`) รันด้วย `--workers=1`: 106 passed
- HTML report ของทุก test อยู่ใน CI artifact `e2e-evidence-<i>` (trace เก็บเฉพาะ test ที่ล้ม)

## ตรวจเพิ่มจากมุมผู้ใช้ (en และ th)
- ช่องค่าธรรมเนียม: `abc` → ช่องว่าง, `1000` → `1,000` แล้วขึ้นข้อความช่วง; fill `1.234` (แบบ paste) → `1.23`; ค่าที่ไม่ผ่านไม่ส่ง request
- บันทึกล้มด้วย 500 ที่มี message ดิบ: toast ไม่แสดง message ดิบ และ drawer ยังเปิดอยู่
- ตาราง Payouts: accessibility tree ของ cell จำนวนเงินอ่านได้ "฿530.00 Fee −฿15.00 Net ฿515.00" (th: "ค่าธรรมเนียม … ยอดสุทธิ …"); กล่องเลื่อน scrollWidth 1036 = clientWidth 1036

## ข้อค้นพบนอก spec
- D1 (minor) **แก้แล้วที่ `935e6a6c`** (`disableAbbreviations`; `0.1k` → 0.1, `15k` → 15 — e2e xp-8a): CurrencyInput เปิด abbreviation เป็นค่าเริ่มต้น — พิมพ์ `0.1k` → ช่องเป็น 100 และ Save บันทึก `"100"`; `15k` → 15,000; `1a2b` → 12,000,000,000 (เสนอ `disableAbbreviations`)
- D2 (nit) **แก้แล้วที่ `935e6a6c`** (ข้อความ required/number แยก): ช่องว่าง, `-` และ `1.` ได้ข้อความ format "ทศนิยมไม่เกิน 2 ตำแหน่ง" ซึ่งไม่ตรงกรณี
- N1 (nit) **แก้แล้วที่ `935e6a6c`** (`role="presentation"` บน span ที่มี title): บรรทัด fee/net มีทั้ง sr-only และ `title` — screen reader อาจอ่านป้ายซ้ำ
