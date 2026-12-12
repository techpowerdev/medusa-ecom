# QA LINE-6a — หน้า LINE ร้าน + ปุ่ม "เข้าสู่ระบบด้วย LINE" (spec 11 AC-334, AC-335)

PR #809 · QA บน commit b56d3bf4 (แก้ตาม review ใน 1ae12a0d — e2e ของ builder ยืนยันซ้ำ) · ทดสอบ 2026-12-13 บน prod build (backend `NODE_ENV=production medusa build` + `medusa start`, storefront `next build` + `next start`)
env ชุดเดียวกับ CI job e2e: `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`, `NEXT_PUBLIC_LINE_LIFF_ID=e2e-liff-id`, `NEXT_PUBLIC_LIFF_STUB=true`,
`LINE_CHANNEL_ID=e2e-line-channel`, `LINE_API_BASE_URL` → `tools/line-mock/server.mjs`, `ALLOW_TEST_PROVIDERS=true`

| AC | Result | Evidence |
|----|--------|----------|
| AC-334 | pass | 01-login-line-button.png, 03-login-line-button-mobile375.png · `e2e/line-6a-login.spec.ts` 2/2 (ปุ่ม → `liff.login` 1 ครั้ง redirectUri = `<STOREFRONT_URL>/th/line` → `/th/store` ล็อกอินแล้ว token เป็นของ customer ที่ผูก LINE + `liff.logout` หลัง login; `return_to=//evil.example` → `/th/account`) |
| AC-335 | pass | 02-line-login-cancelled.png, 05-line-js-required-mobile.png · `e2e/line-6a-login.spec.ts` 4/4 (ยกเลิก → error + retry, `liff.login` รวม 1; verify ปฏิเสธ → error + `liff.logout` ไม่มี `_medusa_jwt`; retry บน browser ภายนอก = logout แล้ว login (รวม 2); ใน LINE app = reload ไม่มี login; ปิด JS → `line-js-required` + ฟอร์มอีเมลล็อกอินได้) |

## Screenshot
- 01-login-line-button.png — หน้า login 1280px มีปุ่ม LINE (พื้นสีเขียว LINE, icon ทางการ, ข้อความไทย)
- 02-line-login-cancelled.png — ยกเลิก login → `line-login-error` + `line-retry-button`
- 03-login-line-button-mobile375.png — หน้า login 375px ปุ่มเต็มความกว้าง ไม่ล้นแนวนอน
- 04-line-no-account-mobile.png — LINE ที่ยังไม่ผูกบัญชี → ข้อความไทย "ยังไม่มีบัญชีของร้านที่เชื่อมกับ LINE นี้…" ไม่มี `_medusa_jwt`
  (ภาพถ่ายบน b56d3bf4 — ปุ่ม "ลองใหม่" ในภาพถูกซ่อนแล้วใน 1ae12a0d: กรณี `no_account` เหลือแค่ลิงก์เข้าสู่ระบบด้วยอีเมล)
- 05-line-js-required-mobile.png — ปิด JS → `line-js-required` + ลิงก์ "เข้าสู่ระบบด้วยอีเมล"

## ตรวจจากมุมผู้ใช้ (script Playwright ชั่วคราว ไม่ commit)
- ปุ่ม LINE: 375px = 263×36, 1280px = 384×36; `elementFromPoint` ตรงกลางปุ่มโดนตัวปุ่มเอง; ข้อความไทยบรรทัดเดียว; ไม่ล้นแนวนอน
- สถานะกำลังโหลด `line-loading` เป็นภาษาไทย (หน่วง server action) → สำเร็จ → `/th/store`
- console error / pageerror: ไม่มีในทุก flow
- ความสูงปุ่ม 36px (shadcn default ตาม ADR-034/spec 09; spec 11 ไม่กำหนด 44px)

## Negative / edge case
| กรณี | ผล |
|------|----|
| LINE ยังไม่ผูกบัญชี (sub ใหม่) | `no_account` ข้อความไทย, `liff.logout` 1, ไม่มี `_medusa_jwt` (cookie มีแค่ `_medusa_cache_id`) |
| URL มี `error=access_denied` | ข้อความ "ยกเลิก", `liff.login` 0 ครั้ง (ไม่วน) |
| login สำเร็จแต่ id_token `null` | ข้อความ "ไม่สำเร็จ", logout 1, ไม่มี session |
| `intent=link` / `intent=xyz` | error ทันที ไม่ init LIFF (link เป็นของ LINE-7) |
| ไม่มี `intent` + deep link `/th/line/store` (LINE app) | → `/th/store` ล็อกอินแล้ว |
| `return_to=https://evil.example/x` | → `/th/account` (host เดิม) |
| `return_to=/th/line` (วนกลับหน้า LINE) | → `/th/account` |
| path `/th/line/store` + `return_to=/th/account` | path ชนะ → `/th/store` |
| ล็อกอิน A อยู่แล้ว ใช้ LINE ของ B | session เปลี่ยนเป็น B (กฎ 13a ทำใน LINE-6c) |
| ดับเบิลคลิกปุ่ม LINE | `liff.login` 1 ครั้ง ล็อกอินสำเร็จ |

## e2e ที่เกี่ยวกับหน้า login/account (22 ไฟล์ 79 test)
core-14, 14c, 14d, 29, 30, 38, 4f, 4h, 79, 90, 99, 102, 103, 104, 118, 22, sfui-12a, 19, 21, 26n, 27, thai-ui-account:
ผ่าน 77; ล้ม 2 ตอนรัน 2 workers (`core-30-login-return.spec.ts:61`, `sfui-19-button-size.spec.ts:144` 1280) และผ่านเมื่อรันซ้ำแบบ `--workers=1` (flaky จากโหลด ไม่เกี่ยวกับ LINE)
unit: `src/lib/util/line-login.test.ts` 6/6, `e2e/support/thai-text.unit.spec.ts` 4/4, `evidence-budget` ผ่าน

## วิธีรัน
`node tools/line-mock/server.mjs` (LINE_MOCK_PORT, LINE_CHANNEL_ID) → backend prod build + start (env ด้านบน) → `pnpm --filter storefront build && start`
→ `E2E_SAVE_EVIDENCE=1 npx playwright test e2e/line-6a-login.spec.ts --project=chromium`

## สิ่งที่พบ
- blocker: ไม่มี (review แยก: สี hex ใน className ของปุ่ม — แก้ใน commit ตาม review)
- nit: ปุ่ม LINE/ลองใหม่สูง 36px ไม่ถึง 44px (spec ไม่ได้กำหนด — ถ้าต้องการต้องแก้ spec/ADR)
- ~~nit: กรณี `no_account` ยังแสดง `line-retry-button`~~ → แก้แล้วใน 1ae12a0d (ซ่อนปุ่ม เหลือลิงก์อีเมล)
- LINE-6c: unit ของกฎ 12h ที่ตรวจว่า image production ไม่ตั้ง `NEXT_PUBLIC_LIFF_STUB` ยังไม่มี (อยู่ใน AC-343)
