# ADR-036 กันการแก้ cart เมื่อ PaymentIntent ของ session ชำระแล้ว (ขยาย ADR-015 A)

สถานะ: **accepted** (owner 2026-11-29 — เลือก "guard ฝั่ง backend ในรอบนี้" จาก review #644; รายละเอียดตามเอกสารนี้)
เกี่ยวข้อง: ADR-015 (A + D), ADR-025, ADR-007, spec 06 กฎข้อ 29–30 (PAY-27, PAY-28), spec 03 กฎข้อ 32–33 (FS-27, FS-28)

## บริบท
- ADR-015 A ใส่ guard แค่ที่ `POST /store/payment-collections/:id/payment-sessions`
- แต่ Medusa 2.22.1 ลบ payment session ได้อีกทาง: route ที่แก้ cart จนยอดเปลี่ยน
  - route: `POST /store/carts/:id`, line-items, promotions, shipping-methods, customer
  - เส้นทาง: route เหล่านี้รัน `refreshPaymentCollectionForCartWorkflow` (`refresh-payment-collection.js:88–116`) → `deletePaymentSessionsWorkflow` → `StripeBase.deletePayment` (`stripe-base.js:203–209`)
  - `deletePayment` ข้าม PI ที่ `succeeded` จึงลบ session ทิ้งได้แม้ลูกค้าจ่ายแล้ว
- webhook ถูกหน่วง `webhook_delay || 5000` ms และหา session จาก `metadata.session_id`
- ดังนั้นถ้าลูกค้าแก้ cart (ใส่โค้ด, กดไปตะกร้าแล้วระบบคำนวณใหม่) ภายในไม่กี่วินาทีหลังจ่าย → session หาย → webhook เป็น orphan → ไม่มี order และไม่คืนเงินอัตโนมัติ → ต้องคืนด้วยมือตาม ADR-015 D
- review #644 พบว่าเส้นทางนี้ทำให้กฎ "complete หลัง flash หมด → คืนเงินอัตโนมัติ" (Q-R51-4 = ก) และการสร้าง QR ใหม่อัตโนมัติ (Q-R51-6 = ค) เกิด orphan ได้

## ทางเลือก
- **A. guard ฝั่ง backend หน้า route แก้ cart** — ใช้ตรรกะเดียวกับ ADR-015 A
- **B. ให้ storefront รอจนรู้ว่าคืนเงินแล้วค่อยแก้ cart** — ครอบแค่ storefront ของเรา client อื่นยังลบได้ และต้อง poll หลายจุด
- **C. คงเดิม** — ใช้ D (alert + คืนเงินด้วยมือ) อย่างเดียว

## การตัดสินใจ
**A** (owner 2026-11-29)

1. middleware `guardPaidStripeSessionOfCart` ครอบ route ทั้ง 8 คู่ method/path ตามรายการใน spec 06 กฎข้อ 30a
2. ใช้ฟังก์ชันตรวจตัวเดียวกับ `guardPaidStripeSession` (แยกเป็นฟังก์ชันร่วม):
   - ตรวจผ่าน `authorizePaymentSession` ใต้ lock `cart_id` ตามตาราง ADR-015 A
   - ไม่เรียก Stripe ตรง (ข้อยกเว้นของ ADR-007 ตามขอบเขตเดิมของ ADR-015)
3. ข้ามการตรวจเมื่อ cart ไม่มี session Stripe ที่มี PI หรือ collection คืนเงินครบแล้ว (เกณฑ์ของ ADR-025)
4. ชำระแล้วหรือกำลังชำระ → 409 `PAYMENT_ALREADY_COMPLETED` (PROMO-2) โดย session เดิมไม่ถูกแตะ
   - webhook จะ complete cart ได้ order หรือถูก hook ปฏิเสธแล้วคืนเงินอัตโนมัติด้วย `compensatePaymentIfNeededStep`
5. fail closed เมื่อ provider ตอบ error อื่น

## ผลที่ตามมา
- ลูกค้าแก้ตะกร้าไม่ได้ช่วงที่จ่ายแล้วแต่ webhook ยังไม่ประมวลผล (~5–30 วินาที) ช่วงนั้นเห็นข้อความไทยของกฎข้อ 30d
- การแก้ cart ที่มี session Stripe ช้าขึ้น 1 Stripe retrieve (ผ่าน provider)
- Stripe ล่ม → แก้ cart ที่มี session Stripe ไม่ได้ชั่วคราว
- TOCTOU ช่วงหลัง guard ก่อน route ลบ session ยังเหลือเหมือน ADR-015 → D เป็นตาข่ายเดิม
- ฝั่ง storefront ด่านสำรองยังอยู่ (PAY-27 กฎข้อ 29c, FS-28 กฎข้อ 33a ไม่คำนวณ cart ใหม่ในทางที่ตัดเงินแล้ว)
- bump `@medusajs/*` ต้องตรวจรายการ route ที่ refresh payment collection และ `deletePayment` ใหม่ (เพิ่มในเช็กลิสต์ bump ของ spec 07 พร้อม ADR-015)
