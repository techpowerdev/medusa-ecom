# QA SFUI-26o — login/สมัคร affiliate ส่งได้แบบไม่มี JS (PR #755)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57 กฎ 110, AC-288–290 (owner Q-R57-7 = ข)
- production build ที่ `6ac412b0` ที่ 1280 และ 390 เทียบ develop `4dfe9d3c`; commit ถัดมาแก้ open redirect ของ `countryCode` ใน `portalPath` ตาม review (unit ครอบ)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-288 | unit `affiliate-portal-field-errors.test.ts` + `core-84-gb-affiliate-codes.test.ts` (`values` ไม่มีรหัสผ่านทุกกิ่ง) | pass | vitest 413/413 |
| AC-289 (1) | ปิด JS: login ถูก → `/th/affiliate` + `affiliate-header-name` | pass | e2e `sfui-26o-affiliate-no-js` + script qa 1280/390 |
| AC-289 (2) | ปิด JS: รหัสผิด → `affiliate-login-error` ไทย อีเมลคง รหัสว่าง ฟอร์มสมัครไม่ปน | pass | ac289-2-login-wrong-nojs-1280.png |
| AC-289 (3) | ปิด JS: รหัสสงวน `admin` → `affiliate-register-code-error` + `aria-invalid` ชื่อ/รหัส/อีเมลคง รหัสผ่านว่าง ไม่มี error ระดับฟอร์ม ฟอร์ม login ไม่ปน | pass | ac289-3-register-reserved-nojs-390.png |
| AC-289 (4) | ปิด JS: ชื่อช่องว่างล้วน → `affiliate-register-name-error` = "กรุณากรอกชื่อ" | pass | e2e + script qa |
| AC-289 (5) | HTML ไม่มี `novalidate`, URL ไม่มีค่าที่กรอก, ไม่มี 5xx | pass | e2e + script qa |
| AC-290 | e2e เดิมผ่านโดยไม่แก้ (`affiliate-portal*`, `sfui-26-feature-field-errors`) | pass | 21/21 (5 ไฟล์) |
| AC-263 | มี JS หน้าตาเท่า develop: screenshot full page ตรงทุก byte ที่ 1280/390; computed style + ตำแหน่งตอนมี error ตรง | pass | — |

## ความปลอดภัย (ปิด JS และมี JS, 1280/390)
- เก็บ body ของ document POST (HTML + RSC inline) และ response ของ server action ทุกตัว แล้วค้นรหัสสุ่มที่กรอก → ไม่พบทุกกรณี (login ผิด, รหัสสงวน, ชื่อว่าง, อีเมลซ้ำ, login ถูก, สมัครสำเร็จ); ยืนยันว่าการค้นมีความหมาย (body ถูกเก็บจริง และอีเมลที่ตั้งใจคืนใน `values` พบใน body)
- `page.url()` ไม่มีค่าที่กรอก (pathname `/th/affiliate/login`) ไม่มี 5xx

## มี JS
- ส่งว่าง: error ใต้สองช่อง focus อีเมล; รหัสสงวน: focus ช่องรหัสแนะนำ ค่าคง (รหัสผ่านอยู่ฝั่ง client — กฎ 100e); รหัสผิด dblclick → action 1 ครั้ง; `novalidate` หลัง hydrate

## Edge case
- ปิด JS สมัครสำเร็จ → `/th/affiliate` + `affiliate-status-notice` "รอผู้ดูแลอนุมัติ" (edge-register-success-pending-nojs-390.png)
- ปิด JS สมัครด้วยอีเมลที่มีบัญชีแต่รหัสต่าง → error ระดับฟอร์ม ค่าคง รหัสผ่านว่าง HTML ไม่มีรหัส
- ปิด JS login บัญชีที่รออนุมัติ → เข้า portal + notice
- DOM ต่างจาก develop: `<form method="POST" enctype="multipart/form-data">` + hidden `$ACTION_*` (React เติมเมื่อ action เป็นฟังก์ชัน) — ไม่มีผลต่อหน้าตา

## Defects
ไม่พบ

## Screenshot
`ac289-2-login-wrong-nojs-1280.png`, `ac289-3-register-reserved-nojs-390.png`, `edge-register-success-pending-nojs-390.png` (≤ 57KB อีเมล `@example.com` ไม่มีรหัสผ่าน)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #755
