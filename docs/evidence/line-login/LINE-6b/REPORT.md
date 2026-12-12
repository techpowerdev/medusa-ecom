# QA LINE-6b — สมัครด้วย LINE (spec 11 AC-336, AC-337, AC-338, AC-352)

PR #817 · QA บน commit ab6defdc · ทดสอบ 2026-12-13 บน prod build (backend `NODE_ENV=production medusa build` + `medusa start`, storefront `next build` + `next start`)
env ชุดเดียวกับ CI job e2e: `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`, `NEXT_PUBLIC_LINE_LIFF_ID=e2e-liff-id`, `NEXT_PUBLIC_LIFF_STUB=true`,
`LINE_CHANNEL_ID=e2e-line-channel`, `LINE_API_BASE_URL` → `tools/line-mock/server.mjs`, `ALLOW_TEST_PROVIDERS=true`, `JWT_SECRET=test`; ไม่มี Redis (in-memory)

| AC | Result | Evidence |
|----|--------|----------|
| AC-336 | pass | 01-ac336-line-email-account.png · `e2e/line-6b-signup.spec.ts` 1/1 (LINE ใหม่มีอีเมล → `/th/account` ไม่มีฟอร์ม โปรไฟล์แสดงอีเมลจาก LINE, session เป็นของ customer นั้น, ไม่มี `_line_pending`) |
| AC-337 | pass | 02-ac337-code-step-mobile375.png, 03-ac337-code-locked.png · `e2e/line-6b-signup.spec.ts` 2/2 (อีเมลว่าง/ผิดรูปแบบ → error ราย field ไทย; ช่องรหัส `type=text` `inputmode=numeric` `maxlength=6` `autocomplete=one-time-code`; รหัสผิด → `line-complete-code-input-error`; OTP จาก notification → `/th/account` อีเมลนั้น; เปิด `/th/account/line/complete` โดยไม่มี pending → หน้า login `line_error=expired`) |
| AC-338 | pass | 04-ac338-email-exists.png · `e2e/line-6b-signup.spec.ts` 1/1 (LINE อีเมลตรง customer emailpass → หน้า login + `line-login-error` ข้อความ `email_exists` ≠ fallback, ไม่มี `_medusa_jwt`/`_line_pending`, customer อีเมลนั้น = 1) |
| AC-352 | pass | 05-ac352-session-a-new-line-mobile375.png · `e2e/line-6b-signup.spec.ts` 2/2 (session A + LINE ใหม่มีอีเมล → `/th/account` บัญชีใหม่; ไม่มีอีเมล → `line-complete-form` ไม่มี `_medusa_jwt` ของ A — cookie เหลือ `_medusa_cache_id`, `_line_pending`) |

HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #817

## วิธีรัน (ในเครื่อง)
- DB แยก `medusa_qa_line6b` → `db:migrate` + `seed`; verify จำลอง `LINE_MOCK_PORT=4173`; backend :9173 (`medusa start -p 9173` จาก `.medusa/server`), storefront :8173 (`next start -p 8173`)
- `E2E_BASE_URL=http://localhost:8173 E2E_BACKEND_URL=http://localhost:9173 npx playwright test --project=chromium --workers=1 e2e/line-6b-signup.spec.ts e2e/line-6a-login.spec.ts e2e/line-6c-liff-state.spec.ts`

## Screenshot
- 01-ac336-line-email-account.png — LINE ใหม่ที่ส่งอีเมล → หน้าบัญชีทันที "เข้าสู่ระบบด้วย: <อีเมล LINE>"
- 02-ac337-code-step-mobile375.png — ขั้นรหัส 375px: ข้อความ "ส่งรหัสไปที่…อายุ 15 นาที", กรอกตัวอักษร → error ไทย "กรุณากรอกรหัสยืนยันเป็นตัวเลข 6 หลัก", ปุ่มยืนยัน/ขอรหัสใหม่
- 03-ac337-code-locked.png — ผิดครบ 5 ครั้ง → ข้อความ LOCKED ที่ช่องรหัสพร้อมบอกให้กดขอรหัสใหม่
- 04-ac338-email-exists.png — หน้า login + Alert "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน แล้วเชื่อม LINE ที่หน้าบัญชี"
- 05-ac352-session-a-new-line-mobile375.png — มี session A แล้วเปิด LINE ใหม่ (ไม่มีอีเมล) → ฟอร์มสมัคร ไม่ใช่บัญชี A

## ตรวจจากมุมผู้ใช้ (script Playwright ชั่วคราว ไม่ commit)
- 375px: ฟอร์มอีเมล/รหัส และหน้าบัญชีหลังสมัคร ไม่ล้นแนวนอน (overflow 0px); ข้อความทั้งหมดเป็นไทย
- ช่องรหัส: `inputmode=numeric` (แป้นตัวเลขบนมือถือ), `pattern=[0-9]{6}`; วาง "123456" ได้
- error แต่ละกรณีตรงกับ code: รหัสผิด = INVALID, ผิดครั้งที่ 5 = LOCKED (กรอกรหัสถูกหลังจากนั้นก็ยังขึ้น LOCKED), หมดอายุ (ย้อน `requested_at` 16 นาที) = EXPIRED ที่ช่องรหัส, ขอรหัสใหม่ภายใน 120 วิ = LIMIT ที่ช่องอีเมล
- หลังพ้น 120 วิ ขอรหัสใหม่ได้ (error เดิมของช่องรหัสหาย, ได้ OTP ใหม่ที่ต่างจากเดิม) → สมัครได้
- อีเมลตัวใหญ่ + ช่องว่างหน้าหลัง → บัญชีใช้อีเมลตัวเล็ก; ช่องอีเมลเป็น readonly หลังส่งรหัส, "เปลี่ยนอีเมล" แล้วส่งใหม่ได้
- กันกดซ้ำ: ดับเบิลคลิก "ส่งรหัสยืนยัน" → notification 1 ฉบับ; ดับเบิลคลิก "ยืนยันและสมัครสมาชิก" → customer 1 รายการ เข้า `/th/account` ไม่มี error
- อีเมล OTP: `notification.data` มีแค่ `code` (ciphertext `v1:`) และ `expires_in_minutes`, ไม่มีเลขดิบ ไม่มี URL; template `line-email-otp` หัวเรื่องคงที่ "รหัสยืนยันอีเมลสำหรับบัญชี LINE ของคุณ" (ไม่มีรหัส) และเนื้อหาไม่มีลิงก์
- console error / pageerror: ไม่มีในทุก flow (มือถือ, desktop, lock, expired, อีเมลซ้ำ)

## Negative / edge case
| กรณี | ผล |
|------|----|
| อีเมลที่กรอกเอง (ผ่าน OTP) ตรง customer emailpass | `/th/account?line_error=email_exists` ข้อความตรง, customer = 1, ไม่มี session |
| `_line_pending` หายระหว่างขั้นรหัส แล้วกดยืนยัน | หน้า login `line_error=expired` |
| ผิด 5 ครั้งแล้วกรอกรหัสถูก | ยัง LOCKED ไม่สร้างบัญชี |
| ขอรหัสใหม่ทันทีหลัง LOCKED | LIMIT ที่ช่องอีเมล (ข้อความ "รอ 2 นาที") |
| วางรหัสแบบ "123 456" | (QA บน ab6defdc) ค่าโดน `maxLength=6` ตัดเหลือ "123 45" → error 6 หลัก (nit-1 — แก้ใน commit ตาม review) |
| เปิดหน้า LINE (LINE มีอีเมล) 2 แท็บพร้อมกัน | แท็บหนึ่งเข้า `/th/account` อีกแท็บขึ้น `line-login-error` (failed); customer = 1 (nit-2 — backlog) |

## ข้อบกพร่อง
- blocker: ไม่มี
- nit-1: การวางรหัสที่มีช่องว่าง ("123 456") ถูก `maxLength=6` ตัดก่อน schema ตัดช่องว่าง — แก้ใน commit ตาม review ของ PR นี้
- nit-2: แท็บที่สองของการสมัครพร้อมกันขึ้นข้อความ "failed" แทนที่จะพาไปบัญชีที่เพิ่งสร้าง (ข้อมูลถูกต้อง ไม่มีบัญชีซ้ำ) — backlog

## e2e ที่เกี่ยวกับหน้า login/account
- `line-6b-signup` 6/6, `line-6a-login` 7/7, `line-6c-liff-state` 9/9
- core-4f, core-4h, core-90, sfui-26b, core-103, core-30, core-118, thai-ui-account, core-79, sfui-12a: 35 passed
- core-102, core-73, core-14c, core-14d, core-29, core-99, sfui-11b, sfui-21d, sfui-19: 35 passed, 2 skipped
- vitest `line-auth` / `line-signup` / `forms/line` / `line-errors`: 87 passed; unit `sfui-13-form-guard` + `sfui-26-forms`: 35 passed
