# QA SFUI-26i — ฟอร์ม login/สมัคร affiliate (PR #743)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57, AC-268 (2), AC-269
- ทดสอบที่ `0b3fee17` บน production build ที่ 1280 และ 375 (commit ถัดมา `fe83a51a` แก้ schema อีเมล zero-width + e2e `countActions` + ชื่อ test ตาม review — ครอบด้วย unit และ CI e2e ของ PR)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-268 (2) | สมัครด้วยรหัสสงวน `admin` → `affiliate-register-code-error` = `AFFILIATE_RESERVED_CODE_MESSAGE`, `affiliate-register-error` = 0, ค่าทุกช่องคงอยู่, focus ช่องรหัส | pass | ac268-register-reserved-1280.png, `sfui-26-feature-field-errors` test 1 |
| AC-268 (2) | ชื่อ = `"  "` → `affiliate-register-name-error` = `กรุณากรอกชื่อ`, ไม่มี request `next-action`, focus ช่องชื่อ | pass | ac268-register-empty-1280.png, test 2 |
| AC-268 (2) | login ช่องว่าง → error ใต้สองช่อง ไม่ส่ง action; รหัสผิด → `affiliate-login-error` ระดับฟอร์มตำแหน่งเดิม ไม่มีช่องใด `aria-invalid` | pass | ac268-login-wrong-pw-375.png, test 3 |
| AC-268 (3) | e2e เดิม `affiliate-portal*.spec.ts` | pass | 11/11 |
| AC-269 | e2e/static ที่แก้มีเฉพาะ `affiliate-portal.spec.ts` (รหัสสงวน) และตัวนับใน `sfui-13-form-guard.unit.spec.ts` | pass | 13/13 |
| เพิ่มเติม | login สำเร็จเข้า portal; สมัครสำเร็จเห็นสถานะรออนุมัติ | pass | ac268-login-success-1280.png |
| เพิ่มเติม | DOM/หน้าตาเท่า develop (computed style 9 element, screenshot หน้าเริ่มต้นตรงกันทุก byte ทั้ง 1280/375) | pass | qa-login-page-same-as-develop-375.png |

e2e อื่น: `sfui-11b-field-errors` 3/3, `af-28-profile-link` ผ่าน (รันโดยไม่ตั้ง `NEXT_PUBLIC_BASE_URL`), `af-28-base-url.unit` 4/4

## Edge case
- สมัครโดยไม่กรอก: error ไทยใต้ทั้ง 4 ช่อง focus ชื่อ ทุกช่อง `aria-invalid` + `aria-describedby` ชี้ FieldError ไม่ส่ง action
- อีเมล `abc@` → `กรุณากรอกอีเมลให้ถูกต้อง`; รหัส `AB` → ข้อความตาม title; ชื่อ zero-width ล้วน → `กรุณากรอกชื่อ`
- แก้ค่าในช่องแล้ว error หายทันที; dblclick + Enter ส่ง action 1 ครั้ง (ทั้งสมัครและ login)
- login อีเมลตัวพิมพ์ใหญ่ + ช่องว่างหัวท้ายสำเร็จ
- รหัสแนะนำซ้ำของคนอื่น → `affiliate-register-error` ระดับฟอร์ม (ไม่รู้ว่าผิดช่องไหน)
- HTML ก่อน hydrate: 6 ช่องมี `required` ไม่มี `aria-invalid`, `<form>` ไม่มี `novalidate`

## ข้อสังเกต (ไม่ใช่ defect ของ PR — ลง backlog)
1. ปิด JS แล้วฟอร์มที่ไม่มี `action`/`method` ส่งแบบ GET → อีเมล/รหัสผ่านไปอยู่ใน query string (เหมือน develop; spec กำหนดว่าฟอร์มนี้ต้องมี JS — กฎ 101)
2. ที่ 375 หลัง focus ช่องแรกที่ผิด label ถูก header sticky บัง (น่าจะทุกฟอร์มที่ใช้ `useActionForm` — เสนอ `scroll-margin-top`)

## Defects
ไม่พบ

## Screenshot
`ac268-register-reserved-1280.png`, `ac268-register-empty-1280.png`, `ac268-login-wrong-pw-375.png`, `ac268-login-success-1280.png`, `qa-login-page-same-as-develop-375.png` (≤ 60KB ไม่มีอีเมลจริง)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #743
