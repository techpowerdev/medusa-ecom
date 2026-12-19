# QA XP-N8 (PR #879): prompt อนุมัติใช้ destination_preview

Spec: `docs/spec/12-affiliate-xendit-payout.md` กฎ 30, AC-401 · ตรวจที่ head `3b632e72` · build production + Xendit จำลอง (key ปลอม) · admin `lng=en`/`th` · viewport 1280×800
ส่วน lock/job (กฎ 28–29, AC-399–400, PR #878) ไม่มี UI — ผล test อยู่ใน `docs/evidence/affiliate-xendit/XP-N8-tests.txt`

| AC | Result | Evidence |
|----|--------|----------|
| AC-401 | pass | qa-xpn8-01-prompt-bank-en.png, qa-xpn8-02-prompt-after-edit-en.png · e2e `xp-8b-payout-approve.spec.ts` 5/5 (นับ request `/admin/affiliate/affiliates/` ระหว่างเปิด prompt ได้ 0 + aria snapshot ของ Fee/Net) |
| AC-386 (คงเดิม) | pass | e2e `xp-8b` 5/5 (เมนู, dblclick ส่ง POST 1 ครั้ง, Xendit 400 ขึ้น toast, D1 en/th ไม่ล้นที่ 1280) |
| AC-396 (คงเดิม) | pass | e2e `xp-8b` (ป้าย sr-only + `toMatchAriaSnapshot` en), QA-5 (aria snapshot th) |

## Negative / edge case
| เคส | ผล |
|-----|----|
| API: payout requested ที่ข้อมูลธนาคารพร้อมโอน ได้ `destination_preview` = {BANK_ACCOUNT, TH_KBANK, last4 1234, account_name}; ทั้ง response ไม่มีเลขเต็ม | pass |
| เรียกด้วย `?fields=id` ยังได้ preview; list ไม่มี key `destination_preview` และไม่มีเลขเต็ม | pass |
| payout_info แบบเก่าที่ไม่มี `bank_code` (แก้ใน DB ตรง) ได้ preview = null; payout manual draft มี key แต่ค่าเป็น null; id ที่ไม่มีอยู่ตอบ 404 | pass |
| UI ไม่มี bank_code: ขึ้น toast `payoutInfoRequired` และไม่เปิด prompt | pass (qa-xpn8-04-no-bank-code-toast-en.png) |
| ระหว่างเปิด prompt ไม่มี request ไป `/admin/affiliate/affiliates/` และไม่มี response `/admin/*` ไหนมีเลขเต็ม | pass |
| เปิดหน้าค้างไว้ แก้ข้อมูลรับเงินเป็นธนาคารอื่น (SCB 5678) แล้วเปิด prompt ใหม่: เห็นค่าใหม่และยิง GET detail ใหม่ทุกครั้ง (`staleTime` 0) | pass (qa-xpn8-02) |
| Xendit ปฏิเสธ (400) แล้วแก้ข้อมูลรับเงินเป็น BBL 9999 จากนั้นอนุมัติซ้ำ: prompt ยังแสดง snapshot เดิม Kasikornbank 1234 และ preview = null | pass (qa-xpn8-03-retry-snapshot-en.png) |
| GET payout ล้ม (abort): ขึ้น toast `payoutInfoLoad` และไม่เปิด prompt | pass |
| PromptPay MOBILE_NO: ไม่มี bank_code ใน preview, prompt th แสดง "พร้อมเพย์ เบอร์มือถือ •••• 5678" และไม่ล้นที่ 1280 | pass (qa-xpn8-05-prompt-promptpay-th.png) |
| คลิกยืนยัน 3 ครั้งติดกันแล้วกด Enter ต่อ: POST approve ไปครั้งเดียว | pass |
| API POST approve พร้อมกัน 2 ครั้ง: ได้ 200 กับ 400 และ Xendit create เพียง 1 ครั้ง; หลังอนุมัติ preview = null และ `destination` เก็บแบบ mask | pass |

## Defect
- D (ต้องแก้ก่อน merge): ไม่มี
- N1 (follow-up, มีมาตั้งแต่ XP-8b): prompt ภาษา en เมื่อชื่อธนาคารยาว "••••" กับ 4 ตัวท้ายถูกตัดขึ้นบรรทัดใหม่แยกกัน (qa-xpn8-02) — เสนอ non-breaking space ใน `destinationLabel`

screenshot ถ่ายเฉพาะ dialog/toast ไม่มีเลขบัญชีเต็ม (เลขปลอม) อีเมล หรือ token
