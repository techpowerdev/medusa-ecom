# QA LINE-N8 — ยืนยัน OTP แล้วแต่สร้างบัญชีล้ม → กดยืนยันซ้ำแล้วกู้ต่อ (spec 11 กฎ 24, AC-366)

PR #830 · QA บน commit bdc8b560 · ทดสอบ 2026-12-14 บน prod build (backend `NODE_ENV=production medusa build` + `medusa start`, storefront `next build` + `next start`)
env ชุดเดียวกับ CI job e2e: `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`, `NEXT_PUBLIC_LINE_LIFF_ID=e2e-liff-id`, `NEXT_PUBLIC_LIFF_STUB=true`,
`LINE_CHANNEL_ID=e2e-line-channel`, `LINE_API_BASE_URL` → `tools/line-mock/server.mjs`, `ALLOW_TEST_PROVIDERS=true`; Stripe test mode

| AC | Result | Evidence |
|----|--------|----------|
| AC-366 (7) | pass | 01-ac366-code-step-mobile375.png, 02-ac366-recovered-account-mobile375.png, 03-ac366-code-step-desktop1280.png, 04-ac366-recovered-account-desktop1280.png · `e2e/line-n8-otp-confirm-recover.spec.ts` 1/1 (confirm ตรงด้วย pending token → กรอก OTP เดิม + กดยืนยัน → `/th/account` อีเมลนั้น, ไม่มี `line-complete-code-input-error`/`line-complete-submit-error`, customer = 1, ไม่มี `_line_pending`, session เป็นของ customer นั้น) |
| AC-366 (4) รหัสผิดจริง | pass | 05-ac366-wrong-code-mobile375.png (ยังไม่เคย confirm + รหัสผิด → `line-complete-code-input-error` = ข้อความ `LINE_EMAIL_VERIFICATION_INVALID` "รหัสยืนยันไม่ถูกต้อง กรุณาตรวจสอบรหัสในอีเมลอีกครั้ง", ไม่มี customer, pending คงอยู่; กรอกรหัสถูกต่อ → สมัครได้) |
| AC-366 (6) e2e เดิม | pass | `e2e/line-6b-signup.spec.ts` 6/6 (AC-336, AC-337 รวมรหัสผิด → INVALID, AC-338, AC-352) ไม่แก้ไฟล์ |

AC-366 (1)–(5) เป็น unit Vitest (`src/lib/data/line-n8-confirm-recover.test.ts`) — ผลอยู่ใน `docs/evidence/line-login/LINE-N8-tests.txt` และ CI
HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #830

## วิธีรัน (ในเครื่อง)
- DB แยก `medusa_qa_line_n8` → `db:migrate` + `seed`; Redis db 8; verify จำลอง `LINE_MOCK_PORT=4201`; backend :9201 (`medusa start` จาก `.medusa/server`), storefront :8201 (`next start -p 8201`)
- `E2E_BASE_URL=http://localhost:8201 E2E_BACKEND_URL=http://localhost:9201 npx playwright test --project=chromium e2e/line-n8-otp-confirm-recover.spec.ts e2e/line-6b-signup.spec.ts` → 7 passed

## Screenshot (ปิดบังช่องอีเมล/รหัส และอีเมลในหน้าบัญชี)
- 01-ac366-code-step-mobile375.png — ขั้นรหัส 375px หลัง confirm นอกหน้าแล้ว กรอก OTP เดิมก่อนกด "ยืนยันและสมัครสมาชิก"
- 02-ac366-recovered-account-mobile375.png — หลังกด: เข้า `/th/account` (เมนูบัญชีบนมือถือ "สวัสดี ลูกค้า LINE ใหม่") ไม่มีข้อความ error
- 03-ac366-code-step-desktop1280.png — ขั้นรหัสเดียวกันที่ 1280px
- 04-ac366-recovered-account-desktop1280.png — หน้าภาพรวมบัญชี 1280px "เข้าสู่ระบบด้วย: <อีเมลที่ยืนยัน>"
- 05-ac366-wrong-code-mobile375.png — รหัสผิดจริง → ข้อความไทย INVALID ที่ช่องรหัส (พฤติกรรมเดิม)

## ตรวจจากมุมผู้ใช้ (script Playwright ชั่วคราว ไม่ commit)
- 375px และ 1280px: กู้ต่อแล้วเข้า `/th/account` ได้ ไม่มี scroll แนวนอน; ข้อความ error/ปุ่มเป็นไทย (`expectThai`)
- session หลังกู้ต่อ: `/store/customers/me` ด้วย `_medusa_jwt` ตอบ 200 อีเมลตรง; ไม่มี `_line_pending`
- log storefront มีแค่ `otp_confirm_recovered` / `otp_confirm_recover_failed` (step `no_email` เมื่อรหัสผิดจริง) ไม่มีอีเมลหรือ token (กฎ 6, 24d)

## Negative / edge case
| กรณี | ผล |
|------|----|
| 24a: customer ถูกสร้างแล้วแต่ response หาย (test สร้าง customer ตรงด้วย token ที่ refresh) → กดยืนยันซ้ำ | pass — เข้า `/th/account` บัญชีเดิม, customer = 1, ไม่มี `_line_pending` |
| ดับเบิลคลิก "ยืนยันและสมัครสมาชิก" หลัง confirm นอกหน้า | pass — customer = 1, เข้าบัญชีได้ ไม่มี error |
| confirm นอกหน้าแล้วกรอกรหัสอื่น (ไม่ใช่ OTP เดิม) | กู้ต่อและเข้าบัญชีได้ — ตามกฎ 24 (identity ยืนยันอีเมลไปแล้ว ตัดสินจาก token ที่ refresh ไม่ใช่จากรหัส) |
| `_line_pending` หายก่อนกดยืนยัน | pass — ไปหน้า login `line_error=expired`, ไม่สร้าง customer |
| รหัสผิดจริงก่อน confirm | pass — ข้อความ INVALID เดิม, refresh แล้วไม่มีอีเมล → ไม่วน, รหัสถูกต่อจากนั้นสมัครได้ |

## ข้อสังเกต (ไม่ใช่ defect)
- 375px: `overview-page-wrapper` ถูกซ่อนตามดีไซน์ (`hidden small:block`) — ตรวจหน้าบัญชีด้วย URL + `/store/customers/me`
- 1280px: ฟอร์ม `line/complete` เยื้องขวา — layout เดิมของหน้า account ไม่เกี่ยวกับ PR นี้
