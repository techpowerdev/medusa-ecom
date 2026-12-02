# QA SFUI-26b — ฟอร์ม login/สมัคร react-hook-form + zod (PR #746)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57, AC-264, AC-263
- production build ที่ `223953b2` (sync develop `43b2a7b2`) ที่ 1280 และ 375

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-264 (1) | ชื่อมีแต่ช่องว่าง: error ไทยใต้ช่อง aria ผูกครบ focus ช่องชื่อ ไม่มี request `next-action` | pass | 01-register-first-name-blank.png |
| AC-264 (2) | ปิด JS: หน้าใหม่แสดง error ใต้ช่อง `aria-invalid` อีเมลคงค่า ไม่มี customer ใหม่ HTML ไม่มี `novalidate` | pass | 02-register-nojs-field-error.png |
| AC-264 (3) | อีเมลซ้ำ: `register-email-exists` แสดง `email-input` `aria-invalid` + `aria-describedby` → id ของกล่อง ไม่มี `email-input-error` | pass | 03-register-email-exists-bound.png |
| AC-264 (4) | `core-4f`, `core-4h`, `core-73`, `core-79`, `core-14d`, `core-102` ผ่านโดยไม่แก้ | pass | 82/82 |
| AC-263 | `sfui-11`, `sfui-11b`, `sfui-12a`, `sfui-14-autofill`, `sfui-21-forms`, `core-38` ผ่านโดยไม่แก้ | pass | 82/82 |
| มุมผู้ใช้ | login ช่องว่าง → error ใต้สองช่อง focus อีเมล (375); ปิด JS + รหัสผิด → error ระดับฟอร์ม อีเมลคงค่า | pass | 04-login-field-errors-375.png, 05-login-nojs-wrong-password.png |

e2e ชุดที่รัน 82/82 (`sfui-26b-auth-field-errors`, `core-30`, `core-103`, `core-102`, `thai-ui-account` + รายการข้างบน); `core-30` PR 12/12 (4 รอบ) develop 9/9 — ไม่ flaky ในเครื่อง

## Edge case
- อีเมลผิดรูป → ข้อความตาม `title`; อีเมลมี zero-width → error ไทย ไม่มี request
- อีเมลมีช่องว่างหัว/ท้าย login ได้; รหัสผิด → `login-error-message` = `INVALID_CREDENTIALS_MESSAGE` ไม่มี error ใต้ช่อง
- login พร้อม `return_to` (มี/ไม่มี JS) กลับหน้าเดิม
- สมัครช่องบังคับว่างหมด: error 4 ช่อง focus ชื่อ ช่องเบอร์ไม่มี error; สมัครสำเร็จทั้งมี/ไม่มี JS
- dblclick สมัคร = 1 action / 1 customer; dblclick หรือ Enter 3 ครั้งตอน login = 1 action
- ปิด JS: login ช่องว่างถูก validation ของ browser กัน; ลิงก์ `?view=` สลับฟอร์มได้และคง `return_to`
- หน้าตาเทียบ develop: สถานะยังไม่กรอกตรงทุก pixel ทั้ง 1280/375; ต่างเฉพาะช่องอีเมลตอนอีเมลซ้ำ (ขอบ/ตัวอักษรแดงจาก `aria-invalid` — ตั้งใจตาม AC-264 (3))

## ข้อสังเกต (ไม่ขัด spec — backlog)
1. ปิด JS แล้ว `register-login-link` ในกล่องอีเมลซ้ำกดไม่ได้ผล (`<button type="button">`) — `register-to-login-button` ด้านล่างใช้แทนได้
2. แก้ช่องอีเมลหลังกล่องอีเมลซ้ำ → ช่องยัง `aria-invalid` และกล่องค้างจนส่งใหม่
3. login รหัสผิดแล้วช่องรหัสผ่านคงค่า (develop ล้าง) — กฎ 100e; spec 01 กฎ 62 "รหัสผ่านล้างได้" จึงทำได้ทั้งสองแบบ
4. สมัครด้วยรหัสผ่าน 1 ตัวอักษรได้ (เหมือน develop; spec ไม่กำหนดความยาวขั้นต่ำ)

## Defects
ไม่พบ

## Screenshot
`01-register-first-name-blank.png`, `02-register-nojs-field-error.png`, `03-register-email-exists-bound.png`, `04-login-field-errors-375.png`, `05-login-nojs-wrong-password.png` (≤ 40KB อีเมล `@example.com` รหัสผ่านปิดไว้)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #746
