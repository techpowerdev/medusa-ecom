# Evidence XP-9 — portal การ์ดถอน + dialog ยืนยัน (ปลายทาง mask) + สถานะไทยในแถว payout

Spec: `docs/spec/12-affiliate-xendit-payout.md` (XP-9, AC-387, AC-388) · PR #857 · head ที่ตรวจ: รอบแรก `16a0eb87`, ตรวจซ้ำหลังแก้ `6f4224fd` (ผลสุดท้าย)
สภาพแวดล้อม: prod build (`NODE_ENV=production` backend build + `medusa start`, `next build` + `next start`), DB แยกของ qa,
Xendit จำลอง (`tools/xendit-mock`, key ปลอมตาม `ci.yml`), ไม่ใช้ key จริง · สถานะหลังอนุมัติตั้งใน DB ตามกฎ 14 (XP-5a/XP-6a ยังไม่ merge)

## ผลตาม AC (head `6f4224fd`)

| AC | Result | Evidence |
|----|--------|----------|
| AC-387 | pass | `e2e/xp-9-portal-withdraw.spec.ts` "AC-387…" ผ่าน; 02-withdraw-confirm-375.png, 03-withdraw-requested-375.png, 06-payout-statuses-desktop.png |
| AC-388 | pass | `e2e/xp-9-portal-withdraw.spec.ts` "AC-388…" ผ่าน; 05-withdraw-amount-changed-375.png, 06-payout-statuses-desktop.png, 07-zero-balance-no-account-375.png |

- AC-387: การ์ดแสดง ฿530/฿15/฿515 ตรงกับ API → dialog แสดงสามยอดและ "กสิกรไทย •••• 7890" โดยไม่มีเลขเต็มใน DOM → dblclick ยืนยันส่ง server action 1 ครั้ง
  (body `{"expected_amount":"530","expected_fee":"15"}`) → แถว "รอแอดมินอนุมัติ" และการ์ดแสดง notice คำขอค้าง → processing แสดง "กำลังโอน" → paid แสดง "โอนแล้ว"; ข้อความเป็นไทย; ทั้ง 375 และ 1280 ไม่ล้นแนวนอน
- AC-388: ยอด ฿499.99 ได้ notice `below_minimum` และไม่มีปุ่ม; ไม่มีบัญชีพร้อมได้ notice "ติดต่อร้าน"; เพิ่ม entry ระหว่าง dialog เปิด → error ไทย "ยอดที่ถอนได้เปลี่ยนไปแล้ว…"
  และ dialog แสดง ฿630/฿615; ยืนยันซ้ำแล้วสำเร็จ; failed + `INVALID_DESTINATION` แสดง "ข้อมูลบัญชีไม่ถูกต้อง" และยอดกลับมาให้ถอนได้

## spec ที่อ้างหน้า Payouts (รันซ้ำ)
`e2e/affiliate-portal-pages.spec.ts` (AC-40 ×2), `e2e/affiliate-portal-polish.spec.ts` (AC-47), `sfui-baseline.unit`, `evidence-budget.unit` — ผ่านทั้งหมด

## Negative / edge case (นอก spec)

| เคส | ผล |
|-----|----|
| ยอดทศนิยม 600.30 (375 + 1280) | pass — API `amount "600.3" / fee "15" / net "585.3"` → การ์ดและ dialog แสดง ฿600.30 / ฿15 / ฿585.30 ตรงกัน, ปุ่มยืนยันอยู่ในจอ, ไม่ล้น; กดยกเลิกแล้วไม่สร้างคำขอ |
| PromptPay เบอร์มือถือ | pass — "พร้อมเพย์ •••• 5678" ไม่มีเบอร์เต็มในหน้า |
| ค่าธรรมเนียมยังไม่ตั้ง | pass — API `enabled:false`, ไม่ render การ์ดแต่หน้ายังเปิดได้, POST ได้ 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE` |
| แอดมินเปลี่ยนค่าธรรมเนียม 15 → 20 ระหว่าง dialog เปิด | pass — ได้ 409 และข้อความยอดเปลี่ยน, dialog แสดง ฿20/฿580, ส่ง server action 1 ครั้งเท่านั้น (รอ 3 วินาทีแล้วไม่ส่งซ้ำเอง), ไม่สร้าง payout; ยืนยันอีกครั้งแล้วแถวแสดง ฿20/฿580 |
| ยิง POST withdrawals พร้อมกัน 3 ครั้ง (API) | pass — ได้ 200 ×1 และ 409 `AFFILIATE_WITHDRAWAL_IN_PROGRESS` ×2, มี payout 1 แถว; body มี field เกินได้ 400; ไม่ login ได้ 401 |
| ยอดสุทธิเกิน 2,000,000 | pass (ข้อสังเกต) — การ์ดยังมีปุ่ม, กดยืนยันแล้วขึ้น error ไทย "ยอดสุทธิเกินเพดานการโอนต่อครั้ง กรุณาติดต่อร้าน" |
| สถานะครบ 7 ค่า (ตั้งใน DB, 1280 + 375) | pass — draft "รอจ่าย", requested "รอแอดมินอนุมัติ", processing "กำลังโอน", paid "โอนแล้ว", failed "โอนไม่สำเร็จ" (+ `INVALID_DESTINATION` แสดง "ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน" / `REJECTED_BY_CHANNEL` แสดง "โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้"), rejected "ถูกปฏิเสธ", reversed "ถูกตีกลับ"; overflow 0 |
| ไม่มีเลขบัญชีเต็ม/ข้อมูลภายใน | pass — HTML ของหน้า, `GET /affiliate/me/withdrawable` และ `GET /affiliate/me/payouts` ไม่มีเลขบัญชีเต็ม, `destination` หรือ `rejection_reason` (key ของ payout: id, affiliate_id, amount, currency, period_from/to, status, method, fee, net_amount, failure_code, requested_at, paid_at, created_at) |
| ยอด ฿0 / ฿10 ไม่มีบัญชี, ฿10 มีบัญชี (375 + 1280) | pass (`6f4224fd`) — แสดงเฉพาะยอดถอนได้ + notice ไม่มีค่าธรรมเนียม/ยอดเข้าบัญชี/ปุ่ม และไม่มีค่าติดลบ (07-zero-balance-no-account-375.png) |
| `/affiliate/me/withdrawable` ตอบ 500 | pass (`6f4224fd`) — หน้า Payouts ไม่เป็น `affiliate-portal-error`, ไม่มีการ์ด, แถว payout ยังแสดง |
| ป้ายสถานะ/หัวคอลัมน์ที่ 320/375/1280 | pass (`6f4224fd`) — "รอแอดมินอนุมัติ" และ "วันที่จ่าย" อยู่บรรทัดเดียว ไม่ล้นแนวนอน |

## Defect (พบที่ `16a0eb87` — แก้แล้วที่ `6f4224fd`)
- **D1** แก้แล้ว — affiliate ยอด ฿0 ที่ไม่มีบัญชีพร้อมโอนเห็น "ยอดเข้าบัญชี -฿15" → ตอนนี้ซ่อนค่าธรรมเนียม/ยอดเข้าบัญชีทุกครั้งที่มี notice
- **D2** แก้แล้ว — `/affiliate/me/withdrawable` 5xx ทำให้ทั้งหน้า Payouts error → ตอนนี้ซ่อนการ์ดอย่างเดียว ประวัติ payout ยังแสดง
- **N1** แก้แล้ว — ที่ 375 ป้าย "รอแอดมินอนุมัติ" ตัดบรรทัดกลางคำ และหัว "วันที่จ่าย" ตัดบรรทัด → ตอนนี้บรรทัดเดียว ไม่ล้น

## Screenshot
- 02-withdraw-confirm-375.png — dialog สามยอด + ปลายทาง mask (AC-387)
- 03-withdraw-requested-375.png — แถว "รอแอดมินอนุมัติ" + notice คำขอค้าง (AC-387)
- 05-withdraw-amount-changed-375.png — ยอดเปลี่ยนระหว่าง dialog แล้วแสดงข้อความ + ยอดใหม่ (AC-388)
- 06-payout-statuses-desktop.png — 1280: สถานะไทยครบ 7 ค่า + เหตุ failed สองแบบ + ทศนิยม ฿600.30/฿585.30
- 07-zero-balance-no-account-375.png — ยอด ฿0 ไม่มีบัญชี: แสดงเฉพาะยอดถอนได้ + notice (D1 แก้แล้ว) · `6f4224fd`

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ job `storefront-e2e` (14 วัน)
