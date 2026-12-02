# QA SFUI-26n — ฟอร์มที่ไม่ progressive ส่ง POST ไม่ให้ค่าลง URL (PR #754)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57 กฎ 109, AC-284–287 (ที่มา: qa #743)
- production build ที่ `cbc82942` เทียบ develop `4dfe9d3c` (build แยก, backend เดียวกัน)
- e2e 5 spec 28/28 (`sfui-26n-form-post-no-js`, `affiliate-portal`, `sfui-26-feature-field-errors`, `sfui-26-account-field-errors`, `group-buy-join`); static AC-285 4/4; vitest AC-284 13/13

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-284 | (1) ไม่ progressive → `method="post"` ไม่มี action/enctype (2) progressive ไม่มี method ไม่มีคำเตือน encType/method (3) AC-262 เดิม | pass | vitest 13/13 |
| AC-285 | static AST: ทุก `<form>` เข้าเงื่อนไข (i)–(iv) | pass | unit spec 4/4 |
| AC-286 | (1)(2) ปิด JS กด login/สมัคร affiliate → POST 200 path เดิม URL ไม่มีค่า (3) POST urlencoded ไป login และ profile = 200 และทุก `<form>` ในหน้า profile มี `method="post"` (ฟอร์มเปลี่ยนรหัสผ่านไม่ render ตั้งแต่ starter — session หลัก 2026-12-02) | pass | ac286-affiliate-login-nojs-post.png, ac286-pr-post-no-query.png |
| ความเป็นส่วนตัว | โหมด "ก่อน hydrate" (block JS ของ `_next/static`) 5 หน้า: login/สมัคร affiliate (คลิก, Enter, dblclick), ชื่อ/เบอร์/ที่อยู่ใบเสร็จ, โค้ดส่วนลด, เข้าร่วมกลุ่ม → POST 200 path เดิม query ว่าง ค่าที่รั่ว 0 | pass | ac286-pr-post-no-query.png |
| เทียบ develop | ชุดเดียวกันบน develop → GET และ query มีค่าครบทุกช่อง (affiliate `email`/`password`/`name`/`code`, profile `first_name`/`phone`/`address_1`…) | ยืนยันว่ารั่ว | ผล probe (มีแค่ชื่อช่อง ไม่มีค่า) |
| มี JS | บันทึกชื่อโปรไฟล์สำเร็จ, โค้ดส่วนลดที่ไม่มี → `promotion-error`, login affiliate ด้วย customer → `affiliate-login-error`; server action 1 ครั้ง ไม่มี navigation ไม่มีคำเตือน encType/method | pass | ผล probe |

## Edge case
- dblclick ก่อน hydrate → document request 1 ครั้ง (POST) ไม่มี 5xx; log storefront ไม่มี 5xx
- `/th/account/addresses`: HTML จาก server ไม่มี `<form>` (modal ต้องใช้ JS) จึงไม่มีทางรั่ว — attribute ครอบโดย AC-285
- ปิด JS แล้วฟอร์ม profile/ส่วนลด/เข้าร่วมกลุ่มกดส่งจริงไม่ได้ (panel/ปุ่มต้องใช้ JS) → ตรวจด้วย `requestSubmit` ในโหมดก่อน hydrate
- production build ตัด warning ของ React → ยืนยันเรื่องคำเตือนด้วย AC-284 (2)

## Defects
ไม่พบ

## Screenshot
`ac286-affiliate-login-nojs-post.png`, `ac286-pr-post-no-query.png` (ไม่มีอีเมล/รหัสผ่าน)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #754
