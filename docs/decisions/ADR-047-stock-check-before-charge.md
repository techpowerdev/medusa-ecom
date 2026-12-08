# ADR-047 ตรวจสต็อกของ cart ก่อนตัดเงิน (บัตร / พร้อมเพย์)

สถานะ: **accepted** (owner 2026-12-08 — ทาง ก "ตรวจก่อนตัดเงิน ไม่เปลี่ยนบัตรเป็น manual capture"; Q-R59-4 = ก ทางเลือก 1; Q-R59-5 = ข ตรวจ cap/สิทธิ์ flash ด้วย;
ตรวจไม่ได้ = ไม่ตัดเงิน) · เสนอโดย planner รอบ 59 (2026-12-08)
เกี่ยวข้อง: spec 06 กฎข้อ 38 (PAY-38a1/a2/b1/b2, AC-315–318) · spec 06 กฎข้อ 7 (คืนเงินเมื่อ complete ล้ม) · spec 03 กฎข้อ 8, 20c, 32, 40a · ADR-013 (ownership ของ cart) · ADR-038

## บริบท
- บัตร: `capture: true` (`apps/backend/medusa-config.ts:85`) → เงินถูกตัดตอน `stripe.confirmPayment` ใน browser
  (`modules/checkout/components/payment-button/index.tsx:251-278`) ก่อน `completeCartWorkflow` ตรวจ/จองสต็อก
- พร้อมเพย์: เงินถูกตัดตอนลูกค้าสแกน QR ที่เปิดด้วย `openQr` (`modules/checkout/components/promptpay-payment/index.tsx:228-250` → `open-qr.ts:29`);
  คืนเงินพร้อมเพย์เป็น `requires_action` (Stripe อีเมลขอเลขบัญชี — `docs/ops/production.md:214`)
- complete ล้ม → Medusa คืนเงินเอง (`compensatePaymentIfNeededStep` ใน `core-flows/dist/cart/workflows/complete-cart.js:339`) — ลูกค้าเห็นรายการตัด + คืน
- ด่านที่ทำให้ complete ล้มหลังตัดเงิน (ลำดับใน workflow): hook `validate` ของเรา (`workflows/hooks/complete-cart-validate.ts` —
  `assertPromotionsActive` FS-27 อ่านอย่างเดียว, `reserveFlashSaleForCart` FS-3 จอง cap/สิทธิ์ต่อคนด้วย conditional UPDATE) แล้ว `reserveInventoryStep` ของ Medusa (`complete-cart.js:470-536`)
- ตอนเพิ่ม/แก้จำนวน Medusa ใช้ `confirmVariantInventoryWorkflow` (export สาธารณะของ `@medusajs/medusa/core-flows`) ซึ่งเรียก `inventoryService.confirmInventory`
  ต่อ inventory item/location ของ sales channel (รองรับ `manage_inventory`, `allow_backorder`, `required_quantity` ของ kit)
- Store API ไม่มี route ตรวจทั้ง cart; ข้อมูลที่ Store API ให้คือ `+variants.inventory_quantity` (`lib/util/inventory.ts` `canPurchaseVariant` ใช้บน PDP)
- `reserveForCart_` ของ `FlashSaleModuleService` (`modules/flash_sale/service.ts:68-127`) เป็นที่เดียวที่ตัดสิน cap/สิทธิ์ — ไม่มีฟังก์ชันอ่านอย่างเดียว

## ทางเลือก
1. **route ใหม่ `GET /store/carts/:id/inventory-availability` เรียก `confirmVariantInventoryWorkflow` ของ Medusa** กับทุก line ของ cart
   - + logic เดียวกับที่ Medusa ใช้ตอนเพิ่มสินค้า — ไม่คำนวณเอง; auth `customer` + ownership จาก middleware เดิม (`/store/carts*` CORE-6, `cartFromPath` ADR-013); request เดียว
   - − โค้ด backend ใหม่; field ของ variant ต้องคัดลอกรายการ `requiredVariantFieldsForInventoryConfirmation`
     (`core-flows/dist/cart/utils/prepare-confirm-inventory-input.js:35-48` — ไม่ได้ export) + `id` — **ไม่ใช่**ตัวอย่างใน JSDoc ของ workflow ซึ่งขาด `allow_backorder`
     และ `location_levels.location_id`; map error ของ `workflow.run` ด้วย `type`/`code` ไม่ใช้ `instanceof MedusaError`
   - − `confirmInventory` ตรวจทีละ line — สองแถวของ variant เดียวกันอาจผ่านทั้งที่รวมกันเกิน (เหมือนตอนเพิ่มสินค้า; ตาข่ายคืนเงินรองรับ)
2. storefront อ่าน `+variants.inventory_quantity` แล้วเทียบด้วย `canPurchaseVariant` — ไม่มีโค้ด backend แต่เทียบยอดเองใน storefront, ไม่รู้ backorder ระดับ line, ไม่ครอบ flash
3. hook `validate` ของ `completeCartWorkflow` — ไม่ช่วย: รันหลังตัดเงินแล้ว

สำหรับ flash (Q-R59-5 = ข):
- F1. **dry-run** — method ใหม่ `previewReserveForCart` เรียก `reserveForCart_` เดิม (SQL เดิมทุกบรรทัด) ใน transaction ที่ throw sentinel ท้ายสุดให้ rollback เสมอ
  — ผลตรงกับตอน complete และไม่มีอะไรถูกบันทึก (ไม่นับซ้ำ) · − ถือ row lock ของ config/usage ช่วงสั้นระหว่าง transaction ·
  ห้ามเรียกด้วย context ที่มี `transactionManager` ของผู้เรียก (`@InjectTransactionManager` จะใช้ transaction เดิมแล้ว sentinel abort transaction ภายนอก) — เรียกจาก route เท่านั้น
- F2. เขียน SELECT อ่านอย่างเดียวที่เลียนเงื่อนไขของ `reserveForCart_` — owner ห้ามคำนวณ cap/สิทธิ์ใหม่ และเสี่ยงเงื่อนไขสองที่ไม่ตรงกันในอนาคต → ไม่เลือก

## การตัดสินใจ
- ทางเลือก 1 + F1 — route เดียวตอบ `{ available: true } | { available: false, code }` โดย code = `PROMOTION_ENDED` | `FLASH_SOLD_OUT` | `FLASH_LIMIT_EXCEEDED` | `INSUFFICIENT_INVENTORY`
  (ด่านแรกที่ล้มตามลำดับเดียวกับ complete); `assertPromotionsActive` เรียกตรง (อ่านอย่างเดียวอยู่แล้ว)
- storefront อ่านสถานะ PaymentIntent ก่อน — จ่ายแล้ว/กำลังประมวลผลไปทางจ่ายแล้วเดิมโดย**ไม่ตรวจ** (กันเงินค้างไม่มี order/คืนเงิน — review #790);
  ไม่เช่นนั้นเรียกการตรวจผ่าน server action ทันทีก่อน `confirmPayment` (บัตร) และก่อน `openQr` (พร้อมเพย์); `INSUFFICIENT_INVENTORY` → ข้อความไทยใหม่;
  `FLASH_*`/`PROMOTION_ENDED` → ทางคำนวณราคาใหม่เดิมของ manual (`onRecalculate` — spec 03 กฎข้อ 20c/33a/40a) แล้วลูกค้าจ่ายใหม่ที่ยอดใหม่
- ตรวจไม่ได้ (5xx/network) → ไม่ตัดเงิน ให้ลองใหม่ (owner ยืนยัน 2026-12-08)

## ผลที่ตามมา
- ยังมี race ช่วงสั้นระหว่างตรวจกับตัดเงิน (owner ยอมรับ) — ตาข่ายคืนเงินเดิม (spec 06 กฎข้อ 7, FS-35) คงไว้; e2e ทางคืนเงินเดิมต้องจำลอง race หลังการตรวจ (`holdStockCheck` — spec 06 กฎข้อ 38h)
- กดจ่ายช้าขึ้น 1 request; การตรวจ flash ถือ row lock สั้นๆ อาจรอคิวกับ checkout flash จริงในช่วง load สูง (ดูใน load run ถ้ามี OPS ต่อ)
- `reserveFlashSaleForCart` ถูก refactor (แยก `flashCampaignsForCart`) — พฤติกรรมเดิมล็อกด้วย test เดิม
- ไม่ครอบ: `PROMOTION_NOT_COMBINABLE`/group-buy code ของ validate hook, หน้าจ่ายของ order group buy (`order-pay` — order สร้างและจองแล้ว), วิธีจ่าย manual (ไม่ตัดเงิน)
- bump Medusa: ตรวจว่า `confirmVariantInventoryWorkflow` และรายการ field ในตัวอย่าง JSDoc ยังตรง (เพิ่มใน checklist bump ของ spec 07 ตอน PAY-38a1 merge)
