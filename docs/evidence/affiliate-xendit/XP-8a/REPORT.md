# Evidence: XP-8a — admin ส่วนค่าธรรมเนียมถอน + drawer ข้อมูลรับเงิน (ประเภทบัญชี/ธนาคาร) (QA PR #849)

- Spec: `docs/spec/12-affiliate-xendit-payout.md` — AC-385, กฎ 7, 17, 22
- PR: #849 — branch `feat/XP-8a-admin-fee-payout-info` @25dac69e
- สภาพแวดล้อม: prod-like (`NODE_ENV=production medusa build` + `medusa start` จาก `.medusa/server`), node 22.23.4, Playwright chromium; admin `lng=en` (`ADMIN_UI_OPTIONS`) และ `lng=th` (`ADMIN_UI_OPTIONS_TH`); login ด้วย `loginAdmin`/`adminHeaders`
- ผล: e2e ของ PR (`e2e/xp-8a-payout-settings.spec.ts` + `e2e/affiliate-admin-affiliates.spec.ts`) 4/4 ผ่าน; e2e สำรวจของ qa 3/3 ผ่าน
- เลขบัญชี/เบอร์/เลขบัตรประชาชนทุกค่าเป็นเลขทดสอบปลอม (เช่น `1234567890`, `0812345678`, `1234567890121`)
- รายงาน HTML (screenshot ทุก step) อยู่ใน CI artifact `e2e-evidence-<i>` ของ PR #849; trace เฉพาะ test ที่ล้ม

## ผลตาม AC

| AC | ผล | หลักฐาน |
|----|----|---------|
| AC-385 ส่วน "Withdrawal fee" เหนือตาราง Payouts แสดง "Not set" เมื่อยังไม่ตั้ง | pass | `01-withdrawal-fee-section.png` |
| AC-385 ใส่ `500` / `1.234` → `affiliate-withdrawal-fee-error` และไม่มี POST; ใส่ `15` แล้ว dblclick Save → POST 1 ครั้ง, `affiliate-withdrawal-fee` แสดง ฿15.00 ทันทีโดยไม่ reload, GET ได้ `"15"` | pass | `02-withdrawal-fee-error.png` + e2e (นับ request) |
| AC-385 drawer: Bank account เป็นค่าเริ่มต้น + เลือกธนาคาร (Kasikornbank) + เลข 10 หลัก → dblclick Save = POST 1 ครั้ง, GET admin ได้ `account_type: BANK_ACCOUNT`, `bank_code: TH_KBANK` | pass | `03-payout-info-bank.png` |
| AC-385 PromptPay mobile ไม่มีช่อง bank code; เลขผิดรูปแบบ → `affiliate-payout-info-error` และไม่มี POST; เบอร์ถูก (`081-234-5678`) → เก็บ `0812345678` | pass | `04-payout-info-promptpay-error.png` |
| AC-385 เลขบัญชีเต็มไม่อยู่นอก drawer (กฎ 17) | pass | e2e (`body` ไม่มีเลขเต็มทั้งแท็บ Affiliates และ Payouts) |
| AC-385 e2e admin affiliate เดิม AC-43, AC-46 ผ่าน | pass | e2e `affiliate-admin-affiliates.spec.ts` 2/2 |
| AC-385 i18n en/th: `lng=th` ข้อความในส่วนค่าธรรมเนียม, drawer, ตัวเลือกประเภทบัญชี/ธนาคาร และ error เป็นไทยครบ | pass | `05-payout-info-th.png` |

## Negative / edge (ทดสอบผ่าน UI)
- ค่าธรรมเนียมผิด: `500`, `500.00` → "Must be at least 0 and less than 500"; `499.999`, `1.234`, `-1`, ว่าง, ช่องว่างล้วน, `abc`, `1e2`, `15.`, `.5`, `1,000` → "Enter an amount with at most 2 decimal places" — ทุกกรณีไม่มี POST
- ค่าธรรมเนียมถูก: `0` → ฿0.00, `499.99` → ฿499.99, `12.5` → ฿12.50, ` 7 ` (มีช่องว่าง) → ส่ง `"7"`, `0.01` → ฿0.01 — แสดงทันที ตรงกับ GET; reload แล้วค่ายังอยู่; เปิด drawer อีกครั้งช่องมีค่าปัจจุบัน
- dblclick Save ค่าธรรมเนียม → POST 1 ครั้ง; ปิด drawer ที่แก้ค่าแล้ว (Esc) → prompt ยืนยันทิ้งการแก้ไข
- สลับประเภท Bank → Mobile → National ID → Bank → Mobile → Bank: ช่องธนาคารซ่อนเมื่อเป็น PromptPay และกลับมาพร้อมค่าที่เลือกไว้; ตัวเลือกธนาคาร 16 รายการ (ชื่อไทยเมื่อ `lng=th`)
- เลขผิดรูปแบบต่อประเภท (ไม่มี POST ทุกกรณี): บัญชีธนาคาร 9 / 13 หลัก / มีตัวอักษร → "Must be 10–12 digits"; เบอร์ `812345678` / `1812345678` / 11 หลัก → "Must be a 10-digit mobile number starting with 0";
  บัตรประชาชน check digit ผิด / 12 หลัก / เบอร์มือถือ → "Must be a valid 13-digit national ID"; บัตรประชาชนที่มี `-` (`1-2345-67890-12-1`) → เก็บ 13 หลัก
- PromptPay ยังบังคับ "Bank name" (ตามกฎ 7: `bank_name` ยังบังคับ — AC-46)
- บันทึกบัญชีธนาคารโดยไม่เลือกธนาคาร → บันทึกได้ (ช่องธนาคารไม่บังคับ ตามกฎ 7: ไม่พร้อมโอน Xendit แต่ทาง manual ใช้ได้)

Defect: ไม่พบตาม spec

## ข้อสังเกต (ไม่ใช่ defect ของ PR นี้)
1. (อ้าง XP-N1 — backend) บัญชีธนาคารที่มี `bank_code: TH_SCB` แล้วเปลี่ยนเป็น PromptPay mobile: body ที่ UI ส่งถูกต้อง (ไม่มี `bank_code`, มี `account_type: MOBILE_NO`) แต่ GET ได้ `bank_code: TH_SCB` ค้าง เพราะ API รวม JSON กับค่าเดิม → ตามกฎ 7 ถือว่าไม่พร้อมโอน (ไม่โอนผิดปลายทาง) UI ไม่ทำให้แย่ลง — การส่ง `account_type` เสมอกันกรณีเลขบัญชีถูกอ่านเป็นเบอร์ PromptPay
2. ค่าธรรมเนียม `-1` ได้ข้อความ "Enter an amount with at most 2 decimal places" แทนข้อความช่วงค่า ("Must be at least 0…") — ชวนเข้าใจผิดเล็กน้อย (nit)
3. drawer ข้อมูลรับเงินที่ช่องไม่ผ่านขึ้น toast "Fill in all payout fields" แม้ทุกช่องกรอกครบแต่รูปแบบเลขผิด (เหมือนข้อสังเกตเดิมของ AF-15) และ prompt ของ Clear ยังบอกว่าลบ "ชื่อธนาคาร ชื่อบัญชี และเลขที่บัญชี" ไม่รวมประเภท/ธนาคาร (nit)
4. ตาราง Payouts ใน DB ทดสอบไม่มี payout — การ mask ปลายทางในตาราง Payouts เป็นของ XP-8b; รอบนี้ยืนยันเฉพาะว่าเลขเต็มไม่โผล่ในแท็บ Affiliates/Payouts
