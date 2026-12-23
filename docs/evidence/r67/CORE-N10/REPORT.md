# QA CORE-N10 — PR #1013 (spec 01 กฎข้อ 190, AC-509)

ตรวจที่ head `9a053002` บน prod build (backend `medusa start`, storefront `next start`, Stripe key ปลอม) ด้วยข้อมูลจาก seed จำลอง 401 ด้วย `staleSession` (JWT เซ็นผิด) แบบ CORE-N4 เปิดหน้าที่ 375 และ 1280 ตั้งแต่ต้น วัดด้วย `getBoundingClientRect`

| AC | Result | Evidence |
|----|--------|----------|
| AC-509 (ก) /th/cart ได้ 401: ลิงก์ห่างข้อความ error ≥ 4px ที่ 375/1280, สูง ≥ 24, href/ข้อความเดิม | pass | ac509-cart-375-401-link-focus.png, ac509-cart-1280-401-link-focus.png, `e2e/core-n4-sign-in-again-link.spec.ts` (--repeat-each=2 ผ่าน 6/6) |
| AC-509 (ข) checkout step=payment ระยะเดิม ≥ 8 ไม่เปลี่ยน | pass | ac509-checkout-375-401-link-focus.png, spec เดียวกัน |

## ตรวจจากมุมผู้ใช้ (375 / 1280)

- /cart: ลิงก์ห่างจากขอบล่างของข้อความ error **8px** ทั้งสองขนาด (`margin-top` 8px; เดิม 0 ตาม REPORT ของ CORE-N6) ลิงก์สูง 24px กว้าง 53.8px font 14px ยังขีดเส้นใต้ ชิดซ้ายตรงกับข้อความ
- ข้อความลิงก์ยังเป็น "เข้าสู่ระบบ" และ href = `/th/account?return_to=%2Fth%2Fcart`
- คีย์บอร์ด: กด Tab 9–12 ครั้งถึงลิงก์ ลิงก์ตรงกับ `:focus-visible` (outline `auto` 1px offset 1px ล้ำกล่องราว 2px) ระยะ 8px จึงเหลือที่พอ outline ไม่แตะข้อความ error (ดูภาพ)
- layout ไม่แตก: `scrollWidth` = `clientWidth` (375/375, 1280/1280)
- checkout regression: ระยะ 8px สูง 24px href `/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dpayment` เหมือนเดิม

## Regression

- e2e core-14g, core-48 (375/1280), sfui-21d-alert ผ่าน 8/8; unit sfui-21-consistency ผ่าน 18/18
- pay-30 ต้องใช้ Stripe จริง (skip ในเครื่อง) → รอ CI

## Negative/edge

- เปลี่ยนจำนวนซ้ำ (2 แล้ว 3) ระหว่างที่ยังได้ 401: ข้อความเดิม ลิงก์มีอันเดียว ระยะ 8px สูง 24px เท่าเดิม → pass
- campaign หมดอายุ, จำนวนเกิน limit, webhook replay และกดลิงก์ซ้ำ: PR นี้แก้แค่ class ของลิงก์ (`mt-2`) จึงไม่เกี่ยวและไม่ได้ทดสอบ (ดับเบิลคลิกลิงก์ทดสอบผ่านแล้วใน CORE-N6)

## ข้อสังเกต (ไม่ใช่ defect)

- focus ring เป็นค่า global ของ theme (เทาโปร่ง 50%) ดูจาง — owner ตัดสินคงเดิม (Q-R67-2 = ก)

## Defects

ไม่พบ

## Screenshot

- ac509-cart-375-401-link-focus.png — /th/cart 375 ลิงก์ถูก focus ด้วย Tab ห่างข้อความ 8px
- ac509-cart-1280-401-link-focus.png — /th/cart 1280 ลิงก์ถูก focus ด้วย Tab
- ac509-checkout-375-401-link-focus.png — checkout step=payment 375 ระยะเดิม 8px

CI artifact: `e2e-evidence-<i>` ของ PR #1013 (HTML report ของทุก test, trace เฉพาะ test ที่ล้ม)
