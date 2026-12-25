# Evidence CORE-N33 — เตือนก่อนใช้โค้ดสาธารณะ (spec 01 กฎข้อ 215, AC-648–650)
ตรวจที่ head 91923717 (base develop 2bf9fcd0) prod build (backend NODE_ENV=production + storefront next build) ลูกค้า login
head ก่อนหน้า 4a300d42: AC ผ่านแต่ focus ไม่เข้า dialog (Tab หลุดไปหน้าเบื้องหลัง) — แก้แล้วใน 91923717

| AC | Result | Evidence |
|----|--------|----------|
| AC-648 | pass | unit `src/core-n33-promo-conflict.test.ts` 10/10 |
| AC-649 | pass | e2e `e2e/core-n33-public-promo-flash-confirm.spec.ts` ผ่าน; 01-cart-flash-before-390.png, 02-cart-flash-confirm-390.png, 03-cart-flash-applied-390.png, 05-checkout-flash-confirm-1280.png |
| AC-650 | pass | unit ผ่าน + qa e2e: GB-* ในตะกร้า → ปุ่มปิด + ข้อความไทย (/cart และ checkout); 04-cart-group-buy-disabled-390.png |

## Negative / edge case (qa)
| กรณี | ผล |
|------|----|
| ยืนยัน → ราคาแฟลชหาย ยอดถูก | pass — subtotal 800→1000, ส่วนลด 100, ค่าส่ง 10, รวม 910 (backend total 910) |
| ยกเลิก / ESC / ยกเลิกที่ 320 → ไม่มี request | pass — 0 server action, 0 POST /store/carts |
| กดยืนยันรัว 3 ครั้ง + คลิกการ์ดซ้ำ | pass — action 1 ครั้ง, discount-row 1 แถว |
| focus เปิด dialog / Tab / ESC | pass — focus ที่ปุ่มยกเลิก, Tab วนในสองปุ่ม, ESC คืน focus ปุ่มการ์ด (head 4a300d42: fail) |
| คลิกนอก dialog | ไม่ปิด (พฤติกรรมของ Radix AlertDialog; spec ไม่กำหนด) |
| ตะกร้าไม่มีแฟลช | pass — ไม่มี dialog ใส่โค้ดทันที |
| checkout แฟลช | pass — dialog เดียวกัน ยกเลิกไม่ส่ง ยืนยันรวม 910 |
| 320/390 | pass — dialog 288/358px ไม่ล้น ไม่เลื่อนแนวนอน |

หมายเหตุ: 03-cart-flash-applied-390.png ตัดก่อนแถวยอดรวม ตัวเลขยอดยืนยันจากผลของ test; 05 ซ่อนตัวอักษรในช่องที่อยู่/อีเมลแล้ว

CI artifact: `e2e-evidence-<i>` (HTML report ทุก test, trace เฉพาะ test ที่ล้ม)
