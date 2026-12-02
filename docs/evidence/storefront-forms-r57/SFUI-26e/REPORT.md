# QA SFUI-26e — ฟอร์มที่อยู่ใบเสร็จในโปรไฟล์ react-hook-form + zod (PR #749)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57, AC-265 (26e), AC-263
- production build ที่ `a65174a48` เทียบ develop `31c4a480` (backend เดียวกัน) ที่ 1280 และ 375
- e2e 8 ไฟล์ 32/32 (`core-22-account-fixes`, `core-23c-account-forms`, `sfui-12a-account-forms`, `sfui-18-thai-address`, `sfui-20-address`, `sfui-21-forms`, `sfui-26-account-field-errors`, `sfui-3c-select`); vitest `profile-billing-address.test.ts` 7/7; static `sfui-13` + `sfui-26-forms` 26/26

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-265 (26e) | ทุกช่องบังคับว่างรวมเบอร์โทร → error ไทยใต้ช่องครบ 8 ช่อง ช่องบริษัทไม่มี error focus `billing-first-name-input` ไม่มี Alert ใน `error-message` | pass | ac265-1280-all-required-empty.png |
| AC-265 (26e) | ช่องว่างล้วน/zero-width/BOM ในนามสกุล เขต เบอร์โทร → error ใต้ช่อง focus ช่องแรกที่ผิด 0 server action ข้อมูลใน `GET /store/customers/me` ไม่เปลี่ยน | pass | ac265-375-phone-zero-width.png |
| AC-265 (26e) | ช่องที่ผิดมี `aria-invalid` + `aria-describedby` → id ของ error; ช่องที่ถูกไม่มี | pass | test สำรวจของ qa |
| AC-265 (26e) | แก้ค่าแล้ว error หายทันที | pass | test สำรวจ |
| AC-265 (26e) | บันทึกสำเร็จ: `success-message` + `current-info` ค่าใหม่; แก้ซ้ำไม่ reload = update ที่อยู่เดิม (1 แถว `is_default_billing`) | pass | ac265-1280-save-success.png |
| AC-265 (26e) | ยกเลิก → ค่าเดิม error/aria หาย | pass | test สำรวจ |
| AC-265 (26e) | กดบันทึกรัว 3 ครั้ง (หน่วง 2 วินาที) → action 1 ครั้ง ปุ่ม disabled + "กำลังดำเนินการ..." | pass | test สำรวจ |
| AC-265 (26e) | error ที่ไม่ผูกช่อง (ตัด network / Medusa 404) → `error-message` ระดับฟอร์ม ไม่มี error ใต้ช่อง | pass | ac265-1280-form-level-error.png |
| AC-263 | หน้าตาเท่า develop: computed style 30 ค่าต่อขนาดจอต่าง 0; attribute ตรง; screenshot ระดับ element 9 คู่ตรงทุก byte; e2e เดิมผ่านโดยไม่แก้ | pass | ac263-375-open.png |

## Edge case
- develop: zero-width/ช่องว่างล้วนยิง action จริง 2 ครั้ง ไม่มี error ใต้ช่อง — PR บล็อกฝั่ง client ตาม AC-265
- ผู้ใช้ยังไม่มีที่อยู่ใบเสร็จ: บันทึกครั้งแรก = เพิ่ม ครั้งถัดไป = update ไม่มีแถวซ้ำ
- ตัด network / 404: ปุ่มกลับมากดได้ ค่าที่พิมพ์ยังอยู่

## ข้อสังเกต (ไม่ใช่ defect)
- เบอร์โทรบังคับฝั่ง UI เท่านั้น (server ใช้ `addressSchema` ที่เบอร์ไม่บังคับ — เหมือน develop; review #749 N1)

## Defects
ไม่พบ

## Screenshot
`ac265-1280-all-required-empty.png`, `ac265-375-phone-zero-width.png`, `ac265-1280-save-success.png`, `ac265-1280-form-level-error.png`, `ac263-375-open.png` (80–115KB อีเมลสุ่ม `@example.com`)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #749
