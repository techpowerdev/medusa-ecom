# qa FS-34 (#675) — แถวแยกราคาแฟลชเซล × k / ราคาปกติ × (n−k) (spec 03 กฎข้อ 39, AC-41)
ทดสอบที่ 4b2d5c7d (ปลาย stack, prod build, ลูกค้า login); report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-41 (a) /th/cart + preview review: ฿800 × 1 (ขีดฆ่าเฉพาะบรรทัดนี้) / ฿1,000 × 2, Σ 2,800 = รวมค่าสินค้า | pass | 01-cart-split-1280.png, 02-cart-split-390.png |
| AC-41 (b) order-completed + /th/account/orders/details/<id> สองบรรทัดเดิม, ยอด order ฿2,810 = ยอดที่เห็น (บัตร 4242 และพร้อมเพย์ test) | pass | 05-order-completed-split-1280.png, 04-order-details-split-390.png |
| AC-41 (c) ไม่มีคำเตือนเกินสิทธิ์, submit-order-button กดได้ | pass | 01-cart-split-1280.png |
| AC-41 (d) route allocation 500 → แถวแบบเดิมไม่ค้าง | pass | e2e fs-34 |
| AC-41 (e) dropdown 1280 แถวแยก Σ = subtotal; cart ไม่มี flash → 0 request | pass | 03-dropdown-split-1280.png |

e2e `fs-34-split-rows.spec.ts` 4/4 ผ่าน; regression core-26, core-91, sfui-24c, sfui-21d, fs-21, flash-sale-fs15 ผ่าน

## Negative / edge (pass ทั้งหมด)
- จำนวน 3→1→4→2 = 1/2, ไม่แยก, 1/3, 1/1, Σ = subtotal ทุกครั้ง
- ใส่โค้ด 10% → flash หาย (โค้ดชนะ — กฎข้อ 6) ลบโค้ด → แยกกลับ; ลบแถว → ตะกร้าว่าง
- แคมเปญหมดอายุ → cart-flash-ended-notice + ราคาปกติ; ดับเบิลคลิกยืนยัน → order เดียว
- webhook replay payment_intent.succeeded → 200, order 1, capture 1

## ข้อสังเกต
- ป้าย "ราคาแฟลชเซล" ตัดบรรทัดใน dropdown (1280) และ order details (390) (nit)
