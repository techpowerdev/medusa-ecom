# QA — SFUI-26c ฟอร์มโปรไฟล์ (ชื่อ/เบอร์/รหัสผ่าน) react-hook-form + zod (PR #745)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57 (กฎ 94, 96–100, 102a)
- production build ที่ 1280 + 375 เทียบ develop `43b2a7b2` (backend ตัวเดียวกัน); ตรวจที่ `66373d25` — commit ถัดมา `26b40f0a` แก้เฉพาะ test (escape zero-width, guard AC-37 (b)) และย้าย trim เบอร์เข้า schema (unit ครอบ)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-265 | e2e `sfui-26-account-field-errors` (26c): ชื่อช่องว่างล้วน → `first-name-input-error` = `fieldErrorMessage`, ไม่มี request `next-action`, `error-message` = 0, ชื่อใน `/store/customers/me` ไม่เปลี่ยน | pass | ac265-name-field-errors-1280.png |
| AC-265 | unit `customer-profile-field-errors.test.ts` (เดิม `customer-field-errors.test.ts` ของ PR — แยกไฟล์ตอน train R57-c) + `profile-name/index.test.tsx` (13) | pass | vitest ชุดเต็ม 185 ไฟล์ / 2577 ผ่าน |
| AC-265 | ว่าง / `"   "` / U+200B / ช่องว่าง+U+200B+NBSP / นามสกุล U+200B → error ใต้ช่อง, `aria-invalid`, `aria-describedby` = id ของ error, focus ช่องแรก, 0 action (1280 + 375) | pass | ac265-name-zero-width-375.png |
| AC-265 | แก้ค่าให้ถูก → error หายทันที → บันทึก → `current-info` เป็นค่าใหม่ (Medusa + หลัง reload) | pass | ac265-name-saved-1280.png |
| AC-263 | e2e เดิมผ่านโดยไม่แก้: `sfui-11-form-field`, `sfui-11b-field-errors`, `sfui-12a-account-forms`, `sfui-14-autofill-border`, `sfui-21-forms`, `core-38-mobile-layout` + spec ที่อ้างหน้า profile (`thai-ui-account`, `core-22/23/23b/23c`, `sfui-3c`, `sfui-9d`, `sfui-18`, `sfui-19`, `sfui-20`, `sfui-21-heading`, `sfui-21d`, `sfui-23`, `core-63`, `af-28`, `store-content`) | pass | 75 passed, 1 skipped (AC-56 ของ sfui-19 ใช้ Stripe UI) |
| AC-263 | หน้าตาเท่า develop: bbox + computed style ของทุกช่อง/label/ปุ่มของฟอร์มชื่อ เบอร์ ที่อยู่ใบเสร็จ ที่ 1280/375 ตรงทุกค่า ต่างเฉพาะ `novalidate` (กฎ 100f) | pass | ac263-profile-forms-open-1280.png |
| AC-269 | diff ของ e2e มีเฉพาะไฟล์ใหม่ + `sfui-13-form-guard.unit.spec.ts`; static 335 ผ่าน | pass | playwright unit |

## Edge case
- กดรัว: dblclick บันทึกชื่อ = 1 action, เบอร์ = 1 action; คลิก 3 ครั้ง = 1 action
- error แล้วกดยกเลิก → เปิดใหม่: ค่ากลับเป็นค่าเดิม error/aria หาย
- เบอร์ `abc-xyz` / 60 หลัก บันทึกได้, ช่องว่างหัวท้ายถูกตัด, ช่องว่าง = ลบเบอร์ — ตรง develop (ช่องไม่บังคับ กฎ 94)
- ฟอร์มที่อยู่ใบเสร็จ (ยังไม่ย้าย — 26e): จังหวัด `"   "` → ข้อความรวมเดิมใน `error-message`; กรอกครบบันทึกได้ — ตรง develop
- รหัสผ่าน: `<ProfilePassword>` ถูก comment ใน `profile/page.tsx` ทั้ง develop และ PR (TODO ของ starter — กฎ 94) จึงทดสอบจากมุมผู้ใช้ไม่ได้ ครอบด้วย unit

## ข้อสังเกต (ไม่ใช่ defect)
- ชื่อที่มีช่องว่างหัวท้ายถูกบันทึกตามที่พิมพ์ (เหมือน develop)

## Defects
ไม่พบ

## Screenshot
`ac265-name-field-errors-1280.png`, `ac265-name-zero-width-375.png`, `ac265-name-saved-1280.png`, `ac263-profile-forms-open-1280.png` (≤ 115KB อีเมลสุ่ม `@example.com`)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #745
