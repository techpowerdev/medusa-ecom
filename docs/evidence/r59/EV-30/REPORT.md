# QA — EV-30 (PR #782) cart เปลี่ยนเป็นต้องจัดส่ง → บังคับยืนยันที่อยู่จัดส่ง

Spec: `docs/spec/02-evoucher.md` กฎข้อ 46 / AC-310 · prod build commit `cc4194c3` (merge-base develop `dcd4ef6c`) · ชำระด้วย manual

**ผล: AC-310 ผ่านครบ ไม่พบ defect** · ทำซ้ำบั๊กเดิม (O1) บน develop ได้

| AC / เคส | ผล | หลักฐาน |
|---|---|---|
| AC-310 (1) unit: set-addresses-billing-copy, ev-7c, ev-30-notice, core-52, ev-7d | ผ่าน 167/167 | vitest |
| AC-310 (2) e2e `ev-30-confirm-shipping-address` 1280, 375, ปิด JS, cart ผสมตั้งแต่แรก | ผ่าน 3/3 | ac310-confirm-notice-1280.png, ac310-confirm-notice-375.png, ac310-nojs-notice.png |
| AC-310 (3) regression ev-7c, ev-7d, sfui-26f, core-41, core-52, core-106, group-buy-join | ผ่าน 49/49 | ผล e2e |
| O1 บน develop: `checkout-button` ชี้ `step=delivery` ข้ามการยืนยัน; spec ของ builder ล้ม 2/3 (marker `undefined`) | ยืนยันบั๊ก | o1-develop-skips-to-delivery.png |
| เปิด `/checkout` ไม่มี step, `?step=payment/delivery/review/foo`, ที่ 375 → `step=address` + notice | ผ่าน | qa spec |
| สองแท็บ: A ค้าง review ของ voucher ล้วน, B เพิ่มเสื้อ, A กดยืนยัน → ไม่เกิด order, reload ไป address + notice | ผ่าน | qa spec |
| สองแท็บ: B ยืนยันก่อน แล้ว A ส่งฟอร์มเก่า → marker `false` ไม่ถามซ้ำ | ผ่าน | qa spec |
| ลบเสื้อแล้วเพิ่มกลับ / แก้ที่อยู่ใบเสร็จตอน digital-only → ถามใหม่ | ผ่าน | qa spec |
| digital-only → เพิ่มเสื้อ → ลบเสื้อ → เพิ่ม voucher → ข้าม delivery (EV-7c) วาง order ได้ | ผ่าน | qa spec |
| ปลอม marker ผ่าน hidden input → server ไม่สนค่าจาก client | ผ่าน | qa spec |
| ตั้ง marker ผ่าน Store API เอง → ผลตามกฎ 46f | ตามกฎ | qa spec |
| แก้ที่อยู่หลังยืนยัน + ไม่ติ๊ก `same_as_billing` → order ใช้ที่อยู่จัดส่งล่าสุด billing เดิม | ผ่าน | qa spec |
| เลือกที่อยู่ที่บันทึกไว้ + ติ๊ก + ดับเบิลคลิก → action 1 ครั้ง | ผ่าน | qa spec |
| ปิด JS ยืนยันจนจบ → delivery, marker `false` | ผ่าน | ac310-nojs-notice.png |
| group buy ไม่ผ่าน `setAddresses` | ผ่าน | regression |

## ข้อสังเกต (ไม่ใช่ defect)
- แก้ DOM แนบ `shipping_address.metadata.billing_copy` ในฟอร์ม digital-only → ค้างที่ address ไม่บันทึกไม่มี error (ต้องแก้ DOM เอง)
- order ของ digital-only มี `shipping_address.metadata.billing_copy = true` ติดไป (เห็นใน admin metadata)
- Medusa แทนที่ `metadata` ของ address ทั้งก้อน — ยิง API โดยไม่มี metadata ได้ `null` = ยืนยันแล้ว (กฎ 46e/f)
- สองแท็บแสดงข้อความ error ทั่วไป — ตรงกับ D1 ใน backlog
- screenshot mask อีเมลแล้ว
