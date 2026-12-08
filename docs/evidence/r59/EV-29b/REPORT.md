# QA — EV-29b (PR #788) ตะกร้าผสม edge + D2 ค่าส่งของ method ที่ถูกกรอง

Spec: `docs/spec/02-evoucher.md` กฎข้อ 45 / AC-309 · prod build PR `8f85defb` เทียบ develop `a0814cf7` · fault proxy ระหว่าง storefront กับ backend สำหรับเคส request ล้ม

**ผล: ผ่านทุก AC ไม่พบ defect** · ทำซ้ำ D2 บน develop ได้

| AC / เคส | ผล | หลักฐาน |
|---|---|---|
| AC-309 (1) unit `shipping-pending.test.ts` 9/9 (ไฟล์ของ develop ล้ม 2) | ผ่าน | vitest |
| AC-309 (2) e2e `ev-29b-mixed-cart-edges.spec.ts` (E2–E5, complete 400, C1) 5/5 | ผ่าน | ผล e2e |
| D2 บน develop: `/cart` และ checkout แสดง "฿0" ไม่มี `data-pending` | ยืนยันบั๊ก | 01-develop-d2-cart-1280-baht0.png |
| D2 บน PR @1280: `data-pending="true"` "คำนวณในขั้นถัดไป", checkout ไป `step=delivery` | ผ่าน | 02-pr-d2-cart-1280-pending.png, 03-pr-d2-checkout-1280-summary-pending.png |
| D2 บน PR @375 | ผ่าน | 04-pr-d2-cart-375-pending.png, 05-pr-d2-checkout-375-pending.png |
| `cart-total` ไม่เปลี่ยน (1090) | ผ่าน | ผล e2e |
| Digital + Standard พร้อมกัน → Medusa เก็บ method ตัวเดียว (`standard`) ฿10 รวม 1100 | ผ่าน | ผล e2e |
| เลือก Standard ผ่าน UI → ค่าส่ง 10 รวม 1100 ไม่ pending | ผ่าน | ผล e2e |
| digital-only ไม่มีแถว `cart-shipping`; ไม่ยิง shipping-options | ผ่าน | ผล e2e |
| cart ต้องจัดส่งล้วน → เหมือน develop | ผ่าน | ผล e2e |
| checkout ยังไม่มี method → pending, `?step=payment/review` ไป delivery | ผ่าน | ผล e2e |
| `GET /store/shipping-options` ล้ม (500/ตัด socket) → หน้า 200 ใช้สูตรเดิม (กฎข้อ 45) | ผ่าน | ผล e2e |
| ปิด JS (SSR @375) → `data-pending="true"` | ผ่าน | ผล e2e |
| ตั้ง Digital ซ้ำพร้อมกัน 2 ครั้ง แล้ว complete → 400 | ผ่าน | ผล e2e |
| regression core-106/26/57/60/64, ev-7d, ev-29a (บัตร+พร้อมเพย์), ev-29b, sfui-24a/24d | ผ่าน 21/21 | ผล e2e |

## ข้อสังเกต (มีบน develop ด้วย)
- O1 method Digital ค้าง → `checkout-button` ใน `/cart` ชี้ `?step=payment` (`checkoutStep` ใน `Summary` ไม่รับ options) แล้ว server พาไป delivery — redirect เพิ่ม 1 ครั้ง
- O2 shipping-options ล้ม → `/checkout` ค้างที่ URL ไม่มี `step` แต่หน้าแสดงผลได้
- O3 `/cart` ยิง shipping-options เพิ่ม 1 ครั้งเฉพาะ cart ผสมที่มี method (กฎข้อ 45 อนุญาต)
- screenshot ไม่มีอีเมล
