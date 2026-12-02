# QA SFUI-26f — ฟอร์มที่อยู่ checkout react-hook-form + zod (PR #751)

- spec: `docs/spec/09-storefront-shadcn-ui.md` รอบ 57, AC-266, AC-263
- production build + Stripe test mode ที่ `07a558b4` เทียบ develop `31c4a480` ที่ 1280 และ 375
- e2e ที่สั่ง 29/29 (`sfui-26f-checkout-field-errors`, `sfui-9c-font`, `core-52`, `core-63`, `thai-ui-checkout`, `sfui-21d-alert`, `sfui-12b-checkout-forms`) + regression 17 ไฟล์ 50/50 (`core-4j`, `core-4e`, `core-4g`, `core-38`, `core-41`, `pay-28`, `ev-7c/7d`, `sfui-11`, `sfui-11b`, `sfui-14-autofill`, `sfui-18`, `sfui-19`, `sfui-20`, `sfui-21`, `core-store`, `affiliate-last-click`)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-266 (1) | ตำบลช่องว่างล้วน + อีเมล `abc` → error ใต้ช่อง ไม่ยิง action ไม่มี `address-error-message` | pass | `sfui-26f-checkout-field-errors` 4/4, qa-01-required-empty-375.png |
| AC-266 (2) | billing ว่าง → error ใต้ช่อง billing; เลือกที่อยู่ที่บันทึก → error ของ shipping หาย | pass | spec เดียวกัน + spec สำรวจของ qa |
| AC-266 (3) | unit `set-addresses-field-errors.test.ts` | pass | vitest 14/14 (รวม `core-52-address-form-state`) |
| AC-266 (4) | error จาก API (ประเทศ `zz`) → error ระดับฟอร์ม checkbox ยังติ๊ก ค่าคงเดิม | pass | spec เดียวกัน + สำรวจทั้งติ๊ก/ไม่ติ๊ก |
| AC-266 (5) | e2e เดิม `core-52`, `core-4j`, `core-4e`, `pay-28` และทุก spec ที่อ้าง `submit-address-button` | pass | 29/29 + 50/50 |
| AC-263 | spec เดิมผ่านโดยไม่แก้ (`sfui-11`, `11b`, `12b`, `14`, `18`, `21`, `core-4g`, `core-38`, `sfui-9c`, `21d`, `thai-ui-checkout`, `core-63`) | pass | 2 รอบข้างบน |

## Edge case
- ช่องบังคับว่างทั้งหมด (1280/375): error ไทยใต้ทุกช่อง focus ชื่อ ไม่ยิง action
- ชื่อ zero-width, เมืองช่องว่างล้วน, อีเมล `abc@` → error; แก้ทีละช่อง error หายทีละช่อง ส่งได้ 1 action
- ผิดเฉพาะ billing → focus `billing-address-2-input`; อีเมลผิดด้วย → focus อีเมล (ลำดับ DOM); แก้แล้ว cart แยก billing ถูก
- billing มี error แล้วติ๊ก same_as_billing กลับ → ส่งได้
- dblclick บันทึก → 1 action ปุ่ม disabled + "กำลังดำเนินการ..." + Spinner ของ shadcn (`aria-label="กำลังโหลด"`) (qa-04-submit-pending-spinner.png)
- เลือกที่อยู่ที่บันทึกไว้ เติมครบ 8 ช่อง แก้เมืองแล้วบันทึกถูก
- คีย์บอร์ด/aria: Tab ไป checkbox, Space สลับ, `label[for]` = id, Enter ใน billing validate, FieldError `role=alert`
- สั่งซื้อบัตร 4242 ทั้ง same_as_billing และ billing แยก: order ฿600 = cart ที่อยู่ใน order ถูก (qa-05-order-confirmed-separate-billing.png)
- หน้าตาเทียบ develop: computed style ของ input/label/error/checkbox/ปุ่ม ที่ 1280/375 ตรงทุกค่า ความสูงฟอร์มเท่ากัน (qa-02-layout-1280.png)
- ปิด JS: HTML ไม่มี `novalidate`; ตำบล zero-width → server ตอบ error ใต้ช่อง + `aria-invalid`; ส่งใหม่ถูก → `step=delivery` (qa-03-nojs-server-field-error.png)

## ข้อสังเกต (ไม่ใช่ regression — backlog)
- ปิด JS แล้วส่งผิด: ช่องที่อยู่กลับเป็นค่าจาก cart (ค่าที่กรอกหาย เหลืออีเมล) — develop ก็เป็นแบบนี้; `setAddresses` ไม่มี key ค่าที่กรอกใน state; ถ้อยคำกฎ 101 "ค่าที่กรอกยังอยู่" ต้องให้ planner ตัดสิน

## Defects
ไม่พบ

## Screenshot
`qa-01-required-empty-375.png`, `qa-02-layout-1280.png`, `qa-03-nojs-server-field-error.png`, `qa-04-submit-pending-spinner.png`, `qa-05-order-confirmed-separate-billing.png` (17–70KB อีเมล `@example.com`)

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #751
