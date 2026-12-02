# QA SFUI-26d — ฟอร์มที่อยู่ในบัญชี (เพิ่ม/แก้) react-hook-form + zod (PR #744)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57, AC-265 (26d), AC-263, AC-269
- production build ที่ `97e9103a` เทียบ develop `43b2a7b2` (backend ตัวเดียวกัน) ที่ 1280 และ 375
- commit ถัดมา `189ab4a9` แก้ D1 ด้านล่าง (ข้อความระดับฟอร์มชั่วคราวในฟอร์มที่อยู่ใบเสร็จของโปรไฟล์ + ขั้นใหม่ใน `sfui-20-address.spec.ts`) และ escape zero-width ใน unit — ครอบด้วย e2e/CI ของ PR

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-265 (26d) | เพิ่ม/แก้: ช่องบังคับเป็นช่องว่างล้วน → error ไทยใต้ช่อง, ไม่มี request `next-action`, `address-error` = 0, ที่อยู่ใน `GET /store/customers/me` ไม่เปลี่ยน | pass | `sfui-26-account-field-errors` 2/2, ac265-edit-field-errors-1280.png, ac265-add-province-375.png |
| AC-265 (26d) | e2e เดิม `core-23c-account-forms`, `core-63-address-invisible` | pass | 5/5, 1/1 |
| AC-263 (หน้าที่อยู่) | หน้าตาเท่า develop: computed style ของ modal/input/label/ปุ่มตรงทุกค่าทั้ง 2 viewport; ภาพฟอร์มเปิด/ฟอร์มว่าง/หลังเพิ่มสำเร็จ hash ตรง develop | pass | — |
| AC-269 | e2e ที่ PR แก้: `sfui-20-address`, `sfui-21d-alert`, `sfui-19-button-size` ผ่าน; `sfui-26-forms.unit` ลบแถว 26d | pass | ผล e2e |

ชุดที่สั่ง 29/30 ผ่าน — `group-buy-join` "409 GB_GROUP_FULL" ล้มรอบแรก (หน้ายังโหลดวิธีจัดส่ง) รันซ้ำผ่าน 7/7 ทั้ง PR และ develop → flaky ด้านเวลา ไม่เกี่ยวกับ diff

## Edge case (1280 + 375)
- ฟอร์มว่างทั้งหมด: error ใต้ช่องบังคับครบ 7 ช่อง ช่องไม่บังคับไม่มี error focus "ชื่อ" มี `aria-invalid` + `aria-describedby`
- ชื่อ zero-width + เขตช่องว่างล้วน + จังหวัดว่าง → error ทั้ง 3 ช่อง (develop จับได้แค่จังหวัด — ดีขึ้น)
- แก้ใน modal: นามสกุล zero-width+ช่องว่าง + รหัสไปรษณีย์ว่าง → error ทั้ง 2 ช่อง focus นามสกุล aria ครบ (develop ไม่จับนามสกุล)
- submit ที่ไม่ผ่าน: 0 server action
- รหัสไปรษณีย์ `abc` บันทึกได้ทั้ง PR และ develop (spec ไม่มีกฎรูปแบบ)
- ระหว่างบันทึก: ปุ่ม disabled + Spinner + "กำลังดำเนินการ..." (edge-edit-spinner-1280.png)
- กดบันทึกรัว 3 ครั้ง (หน่วง action 2 วินาที): เพิ่ม/แก้ส่ง action 1 ครั้ง ได้ที่อยู่ 1 รายการ

## Defects
- **D1 (regression) → แก้ใน PR นี้ที่ `189ab4a9`**: ฟอร์มที่อยู่ใบเสร็จในหน้าโปรไฟล์ — `billing-address-1-input` = `"  "` แล้วบันทึก → action คืน `error: null` + `fieldErrors` ที่ UI เดิมไม่อ่าน → ไม่มีข้อความใดเลย ไม่บันทึก (develop แสดง `error-message` "กรุณากรอก…ให้ครบ")

## Screenshot
`ac265-edit-field-errors-1280.png`, `ac265-add-province-375.png`, `edge-edit-spinner-1280.png`, `defect-billing-blank-pr.png`, `defect-billing-blank-develop.png` (26–37KB ข้อมูลทดสอบปลอม)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #744
