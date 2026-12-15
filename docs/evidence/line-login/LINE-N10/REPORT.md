# QA LINE-N10 — portal กู้ต่อเมื่อยืนยัน OTP/สมัคร affiliate สำเร็จแล้วแต่ response หาย (spec 11 กฎ 25, AC-368/369)

PR #838 · QA บน commit 5d6ab909 · ทดสอบ 2026-12-15 บน prod build (backend `NODE_ENV=production medusa build` + `medusa start`, storefront `next build` + `next start`)
env ชุดเดียวกับ CI job e2e: `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`, `NEXT_PUBLIC_LINE_LIFF_ID=e2e-liff-id`, `NEXT_PUBLIC_LIFF_STUB=true`,
`LINE_CHANNEL_ID=e2e-line-channel`, `LINE_API_BASE_URL` → `tools/line-mock/server.mjs`, `ALLOW_TEST_PROVIDERS=true`

| AC | Result | Evidence |
|----|--------|----------|
| AC-368 | pass | unit Vitest `src/lib/data/line-n10-portal-recover.test.ts` + `affiliate-line.test.ts` + `line-n8-confirm-recover.test.ts` (ไม่แก้) → 79/79 passed; test ใหม่บน `affiliate-portal.ts` ของ develop → 29/38 failed (RED ยืนยันแล้ว) · ผลรวมใน `docs/evidence/line-login/LINE-N10-tests.txt` |
| AC-369 (a) | pass | 01-ac369a-recovered-name-step-mobile375.png · `e2e/line-n10-portal-otp-recover.spec.ts` 2/2 (375 + 1280): confirm ตรงด้วย pending token → กรอก OTP เดิม + กดยืนยัน → `affiliate-line-register-form` อีเมลที่ยืนยัน ไม่มี `line-complete-code-input-error`/`line-complete-submit-error` |
| AC-369 (b) | pass | 02-ac369b-recovered-portal-mobile375.png, 03-ac369b-recovered-portal-desktop1280.png · register ตรงด้วย pending token ใหม่ → กรอกชื่อ + รหัสแล้วกดสมัคร → `/th/affiliate` เห็น `affiliate-header-name`, ไม่มี `affiliate-line-complete-error`, affiliate อีเมลนั้น = 1, ไม่มี `_line_affiliate_pending`, reload ยังอยู่ใน portal |
| AC-369 (c) | pass | `e2e/line-8a-portal.spec.ts` 14/14, `e2e/line-8b-portal-profile-link.spec.ts` 5/5 (ไม่แก้ไฟล์) |

HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #838

## วิธีรัน (ในเครื่อง)
- DB แยก `medusa_qa_line_n10` → `db:migrate` + `seed`; Redis db 4; verify จำลอง `LINE_MOCK_PORT=4251`; backend :9251 (`medusa start` จาก `.medusa/server`), storefront :8251 (`next start -p 8251`)
- `E2E_BASE_URL=http://localhost:8251 E2E_BACKEND_URL=http://localhost:9251 npx playwright test --project=chromium e2e/line-n10-portal-otp-recover.spec.ts e2e/line-8a-portal.spec.ts e2e/line-8b-portal-profile-link.spec.ts` → 21 passed

## Screenshot (ปิดบังช่องอีเมล/OTP/รหัสแนะนำในฟอร์ม และอีเมลในข้อความขั้นชื่อ)
- 01-ac369a-recovered-name-step-mobile375.png — หลังกดยืนยัน OTP ซ้ำ (375px): เข้าขั้นชื่อ + รหัสแนะนำ ไม่มี error
- 02-ac369b-recovered-portal-mobile375.png — หลังกดสมัครซ้ำ (375px): เข้า portal `/th/affiliate` (รออนุมัติ) ไม่มี "รหัสแนะนำนี้อาจถูกใช้แล้ว"
- 03-ac369b-recovered-portal-desktop1280.png — เหมือน 02 ที่ 1280px
- 04-neg-wrong-otp-mobile375.png — OTP ผิดจริง → ข้อความ INVALID เดิมที่ช่องรหัส
- 05-neg-duplicate-code-desktop1280.png — รหัสแนะนำซ้ำของ affiliate อื่น → ข้อความ generic เดิม

## Negative / edge case (script Playwright ชั่วคราว ไม่ commit)
| กรณี | ผล |
|------|----|
| OTP ผิดจริง (ยังไม่เคยยืนยัน) | pass — `line-complete-code-input-error` = "รหัสยืนยันไม่ถูกต้อง กรุณาตรวจสอบรหัสในอีเมลอีกครั้ง", ไม่ไปขั้นชื่อ, pending ไม่เปลี่ยน; รหัสถูกต่อจากนั้น → ขั้นชื่อ |
| รหัสแนะนำซ้ำ (ของ affiliate อื่นจริง) | pass — "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว กรุณาเลือกรหัสอื่น" ไม่ถูกกู้เป็นสำเร็จ, ไม่มี `_affiliate_jwt`, pending คงอยู่, affiliate อีเมลนั้น = 0; เปลี่ยนรหัสใหม่ → สมัครได้ (= 1) |
| ดับเบิลคลิก "สมัครแอฟฟิลิเอต" | pass — เข้า portal, affiliate = 1, ไม่มี error ค้าง |
| confirm นอกหน้าแล้วกรอกรหัสอื่น | ไปขั้นชื่อด้วยอีเมลที่ยืนยัน — ตามกฎ 25c (ตัดสินจาก token ที่ refresh ไม่ใช่จากรหัส) |
| `_line_affiliate_pending` หายหลัง confirm นอกหน้า แล้วกดยืนยัน | pass — ไป `/th/affiliate/login?line_error=expired` ไม่ค้าง |
| log storefront | มีแค่ประเภทเหตุ (`otp_confirm_recovered`, `otp_confirm_recover_failed`, `affiliate_register_recovered`, `affiliate_register_recover_failed`) ไม่มีอีเมลหรือ token (กฎ 6, 25d) |
