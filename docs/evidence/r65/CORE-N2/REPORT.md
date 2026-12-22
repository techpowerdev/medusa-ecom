# QA CORE-N2 — ชื่อวิธีชำระในส่วน "การชำระเงิน" ของหน้า order ไม่ถูกตัดกลางคำ (PR #983)

Spec: `docs/spec/01-core-medusa.md` กฎข้อ 183 / AC-483 · branch `feat/CORE-N2-payment-details-wrap` @ `3775427a`
สภาพแวดล้อม: prod build (backend `medusa start` :9561, storefront `next start` :8561), DB `medusa_qa_coren2` (seed), Stripe key ปลอม (ไม่ใช้ Stripe จริง), order จ่ายแบบ manual (`pp_system_default`), ลูกค้าสังเคราะห์

| AC | Result | Evidence |
|----|--------|----------|
| AC-483 | pass | `e2e/core-n2-payment-method-wrap.spec.ts` (`--project=chromium --workers=1`) 1 passed (3.4s); 01-payment-details-320.png, 02-payment-details-390.png, 03-payment-details-1280.png |

## ตรวจเพิ่มจากมุมผู้ใช้ (หน้า `/th/order/<id>/confirmed`)
วัดด้วย `Range.getClientRects()`/`getBoundingClientRect` บน build จริง; "develop-css" = ถอด `min-w-fit` + `whitespace-nowrap` ออกจาก DOM เดียวกัน (เท่ากับ class ของ develop)

| ความกว้าง | ชื่อวิธีชำระ (PR / develop) | คอลัมน์วิธีชำระ w (PR / develop) | ล้นแนวนอน (ส่วน/ทั้งหน้า) |
|---|---|---|---|
| 320 | 1 / 2 บรรทัด | 118 / 89 px | 0 / 0 |
| 375 | 1 / 2 บรรทัด | 118 / 108 px | 0 / 0 |
| 390 | 1 / 2 บรรทัด | 118 / 113 px | 0 / 0 |
| 1024 | 1 / 1 บรรทัด | 281 / 281 px (x=88 เท่ากัน) | 0 / 0 |
| 1280 | 1 / 1 บรรทัด | 281 / 281 px (x=216 เท่ากัน) | 0 / 0 |

- desktop ไม่เปลี่ยน: ที่ 1024/1280 ตำแหน่งและความกว้างของทั้งสองคอลัมน์และ `payment-amount` เท่ากับ develop ทุกค่า
- ชื่อจาก `paymentInfoMap` แทนลงใน DOM (render ด้วย CSS ของ PR): "บัตรเครดิต/เดบิต" (+ `**** **** **** 4242`) บรรทัดเดียวทุกความกว้าง (develop ที่ 320 ตัดเป็น 2 บรรทัด — PR แก้ด้วย), "พร้อมเพย์" บรรทัดเดียวทั้งสองแบบ; ไม่ล้นทุกกรณี
- คอลัมน์ "รายละเอียดการชำระเงิน" ที่ 320 (manual) แคบลง 179 → 150 px: ข้อความ `฿600 ชำระเมื่อ 22 ธ.ค. 2569 18:15` จาก 2 → 3 บรรทัด ตัดที่ช่องว่าง (ไม่ตัดกลางคำ) ยังอ่านได้ (ภาพ 01) ที่ 375/390 ยัง 2 บรรทัดเท่า develop
- หน้ารายละเอียด order ในบัญชี (`/account/orders/details/<id>`) ไม่มีส่วน "การชำระเงิน" (`order-details-template` ไม่ render `PaymentDetails` ตั้งแต่ develop) — ไม่อยู่ในขอบเขตของ AC นี้

## ข้อสังเกต (ไม่ใช่ defect ของ AC)
- ชื่อสมมติยาวกว่าที่มีจริง ("บัตรเครดิต/เดบิต (ผ่อนชำระ)") ที่ 320 → คอลัมน์วิธีชำระ 159 px ดันคอลัมน์รายละเอียดเหลือ 109 px (ข้อความจำนวนเงิน 5 บรรทัด) ไม่ล้น; เพราะ `whitespace-nowrap` ชื่อที่ยาวเกินความกว้างหน้าจะล้น — ปัจจุบันไม่มีชื่อแบบนี้ใน `paymentInfoMap` ถ้า SFUI-N2/อนาคตเพิ่มชื่อยาวควรวัดซ้ำ
