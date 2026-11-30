# qa FS-35 (#674) — FLASH_* ตอน complete คำนวณราคาใหม่ (spec 03 กฎข้อ 40, AC-42)
ทดสอบที่ 4b2d5c7d (ปลาย stack, prod build, backend จริง, Stripe test mode); report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-42 (a) manual: สิทธิ์ลดหลังโหลด review → ข้อความ FLASH_LIMIT_EXCEEDED ใหม่, ยอด 1,610 → 1,810 = API, ยืนยันอีกครั้งได้ order ฿1,810 | pass | 02-manual-race-message-390.png |
| กฎข้อ 40a/c บัตร 4242: checkout-refunded-notice ประโยคท้ายใหม่, คืนเงินเต็ม ฿1,610 (Stripe refund succeeded), ไม่มี order | pass | 01-card-race-refunded-notice-1280.png |
| AC-42 (b) allocation stale → /th/cart เห็น cart-flash-allocation-changed-notice, reload ไม่คำนวณซ้ำ | pass | 03-cart-after-card-race-1280.png |

e2e `fs-35-flash-allocation-changed.spec.ts` 2/2 ผ่าน; regression fs-22, fs-24, pay-9, pay-11, pay-15, flash-sale-fs15 ผ่าน (pay-19 รอ CI — ต้องใช้ secret ของ CI)

## ข้อสังเกต
- (กลาง) หลัง race ทางบัตร เปิด /th/cart ทันที → applyPromotions ได้ 409 PAYMENT_ALREADY_COMPLETED (compensation ยังไม่จบ) → ตะกร้ายังเป็น ฿800 × 2 ไม่มี notice จน reload (~8 วินาที) — ตรงกฎข้อ 40b แต่ขัดกับข้อความใน notice
- (เล็ก) หลัง race ทางบัตร หน้า review ยังแสดง preview ราคาเดิมและปุ่มยืนยันกดได้ (ตรงกฎข้อ 40a)
