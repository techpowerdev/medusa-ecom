# qa FS-38 (#679) — /cart คำนวณราคาใหม่ซ้ำแบบจำกัดหลัง race ทางบัตร (spec 03 กฎข้อ 43, AC-45)
ทดสอบที่ 21773b04 (prod build, Stripe test mode + stripe listen ชุด event เดียวกับ CI, 1280); report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-45 race บัตร 4242: ขั้น review flash 2 หน่วย → ใช้สิทธิ์ 1 จากแท็บอื่น → กดสั่งซื้อ → `checkout-refunded-notice` (FLASH_REFUNDED_NOTICE) 1.8 วินาทีหลังคลิก; Stripe refund 1 รายการ ฿1,610 succeeded, cart ไม่ complete, 0 order | pass | 01-card-race-refunded-notice-1280.png |
| AC-45 เปิด /th/cart ทันที → แถว ราคาแฟลชเซล × 1 / ราคาปกติ × 1 + `cart-flash-allocation-changed-notice` ภายใน **11.5 วินาที** (≤ 15) เปิดเอกสาร 1 ครั้ง (ไม่ reload); ยอด ฿1,610 → ฿1,810 = total ของ API | pass | 02-cart-repriced-no-reload-1280.png |

เวลาของ server action POST บน /th/cart (ms นับจากเปิดหน้า): 142, 1653, 3697, 6726, 10880, 11086 → applyPromotions ล้มชั่วคราว 4 ครั้งตาม backoff 1/2/3/4 วินาที สำเร็จครั้งที่ 5 แล้วอ่าน allocation
e2e `fs-38-cart-reprice-retry.spec.ts` ผ่าน 1/1; Vitest `fs-38-cart-reprice-retry.test.ts` ผ่าน; regression ดู REPORT ของ FS-37 (fs-24, fs-28 และ fs-35 ผ่าน)

## Negative / edge
| กรณี | ผล |
|------|----|
| retry ล้มทุกครั้ง (route mock abort ทุก server action POST) → applyPromotions 6 ครั้งที่ 0.2/1.3/3.3/6.3/10.3/14.3 วินาทีแล้วหยุด (วินาทีที่ 30 = 40 = 6 ครั้ง), RSC refresh ของ /th/cart 1 ครั้ง (ที่ 14.3 วินาที ที่เหลือเป็น prefetch ของลิงก์), ไม่มี notice, ไม่จำใน sessionStorage, console มีเฉพาะ `net::ERR_FAILED` 6 บรรทัดจากการ abort ไม่วน, คลิกลิงก์ออกจากหน้าได้ (หน้าไม่ค้าง) | pass — 03-neg-retry-exhausted-1280.png |
| ออกจากหน้า (client navigation) หลังยิงไป 2 ครั้ง → 20 วินาทีถัดมาไม่มี applyPromotions อีกเลย | pass |
| reload /th/cart หลังคำนวณใหม่สำเร็จ → ไม่ยิง server action ซ้ำ ไม่แสดง notice ซ้ำ (จำใน sessionStorage) | pass |
| webhook replay (`stripe events resend` ของ payment_intent.succeeded + refund.updated ของ PI ใน race) → backend ตอบ 200, Stripe refund ยังมี 1 รายการ, cart ไม่ complete, 0 order | pass |
