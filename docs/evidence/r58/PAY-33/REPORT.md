# QA — PAY-33 (PR #769) ปุ่ม "ดูคำสั่งซื้อ" ลบ cookie ของ cart ที่ complete แล้ว

Spec: `docs/spec/06-payments-stripe.md` กฎ 34g / AC-296 · ADR-045 ภาคผนวก ก · prod build commit `6cbe8be6` (backend `.medusa/server` NODE_ENV=production, `next build`/`start`)
จ่ายแบบ manual (`pp_system_default`) แล้ว complete cart ผ่าน API เพื่อจำลอง webhook · Playwright 1.64.1 + chromium 1248 · หา element ด้วย `data-testid`

**ผล: ผ่านครบ ไม่พบ defect**

| AC / ข้อ | ผล | หลักฐาน |
|----|----|----|
| AC-296 e2e ของ PR (`e2e/pay-32-completed-cart-cookie.spec.ts`: AC-292, AC-296 แท็บสอง, AC-296 ไม่มี JS) | ผ่าน 3/3 | ผล test |
| AC-296 unit (`pay-33-…`, `pay-32-…`) + static AC-285 (`sfui-26n-form-method.unit.spec.ts`) | ผ่าน 40/40, 4/4 | ผล test |
| ปุ่มหน้าตาเป็นลิงก์ ชิดซ้าย มีสถานะกำลังส่ง (`<button type=submit>` ใน `<form method=POST>`, ขอบซ้าย x=41 ตรงย่อหน้า notice, disabled + "กำลังดำเนินการ...") | ผ่าน | qa1-link-left.png, qa1-pending.png |
| กดแล้วไปหน้า confirmed, cookie หาย, nav "ตะกร้า (0)", เปิด `/cart` ใหม่ไม่มี notice | ผ่าน | qa2-confirmed.png |
| แท็บสองเพิ่มสินค้าก่อนกด → cookie ใหม่ไม่ถูกลบ, ไปหน้า order เดิม | ผ่าน | QA-3 |
| ปิด JS แล้วกด → ผลเหมือนกด JS | ผ่าน | qa4-nojs-confirmed.png (ดู O1) |
| submit ซ้ำ / คลิก 3 ครั้ง / replay POST หลังลบ → order 1 ใบ; replay ไม่ลบ cookie ของ cart ใหม่ | ผ่าน | QA-5 |
| JWT หมดอายุ → action 303 ไป `/th/account/orders` ไม่ลบ cookie → หน้า login + `notice=session_expired` | ผ่าน | QA-6 (ดู O2) |
| แก้ hidden `cart_id` (ของลูกค้าอื่น/ว่าง/`../../admin`/ยาวเกิน/`//evil.com`) → ไม่ลบ cookie ไป `/th/account/orders`; `country_code` (`//evil.com`, `https://evil.com`, `/\evil.com`, `../account`, `th/../../evil`) → redirect ภายในเว็บเสมอ | ผ่าน | QA-7 |
| 375px ไม่ล้นแนวนอน กดแล้วลบ cookie | ผ่าน | qa8-375.png |
| หลังกดแล้วเพิ่มสินค้า → ตะกร้าใหม่ (1) ไม่มี notice | ผ่าน | QA-2 |
| regression `pay-32`, `core-14g`, `sfui-5c`, `core-14`, `core-52`, `sfui-9c` | ผ่าน 24/24 | ผล test |

## ข้อสังเกต (ไม่ใช่ defect ของ PR นี้)
- O1 (มีก่อน PR → backlog): ปิด JS แล้ว `/th/order/<id>/confirmed` แสดงแค่ skeleton ของ `loading.tsx` (เนื้อหา stream ไม่ถูกสลับเข้า) — เปิดหน้านี้ตรงแบบไม่มี JS ก็เป็น
- O2: JWT หมดอายุ action ไม่ลบ cookie แต่ระบบ session-expired + middleware ล้าง `_medusa_cart_id` ตอนถึง `/account/orders` ตามกฎเดิม (qa #160 D-1)
- O3: `cart_id` ถูกแต่แก้ `country_code` เป็นค่าแปลก → ลบ cookie (ครบ 4 ข้อ) และ redirect ไป path ไม่มี prefix ประเทศ ตรง AC-296 (ฉ) — เกิดเฉพาะเมื่อแก้ฟอร์มเอง
- O4: แท็บแรกหลัง redirect nav ยัง "ตะกร้า (0)" ทั้งที่ cookie ชี้ cart ใหม่ของแท็บสอง (layout ไม่ re-render เมื่อไม่ลบ cookie) reload แล้วถูก — nav ไม่อัปเดตข้ามแท็บที่มีอยู่แล้ว
