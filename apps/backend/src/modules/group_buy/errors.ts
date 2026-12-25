// error code ของ group buy (spec 04 กฎข้อ 11) — ตัวที่เป็น 409 อยู่ใน BUSINESS_CONFLICT_CODES (src/api/error-handler.ts)
export const GB_ALREADY_IN_OTHER_GROUP = "GB_ALREADY_IN_OTHER_GROUP"
export const GB_GROUP_FULL = "GB_GROUP_FULL"
export const GB_MAX_TOTAL_ORDERS_REACHED = "GB_MAX_TOTAL_ORDERS_REACHED"
export const GB_UNITS_LIMIT_EXCEEDED = "GB_UNITS_LIMIT_EXCEEDED"
export const GB_ITEMS_NOT_ELIGIBLE = "GB_ITEMS_NOT_ELIGIBLE"
// GB-N17 (กฎ 70, ADR-009 ภาคผนวก r75): กลุ่มครบเป้าแล้ว (ยังไม่เปลี่ยนเป็น succeeded) → ปิดรับทุกคนรวมสมาชิกเดิม
export const GB_GROUP_TARGET_REACHED = "GB_GROUP_TARGET_REACHED"
// owner 2026-10-26: cart หนึ่งใบ join ได้ครั้งเดียว และ cart ที่มี GB-* complete ไม่ได้ (ส่วนลดกลุ่มใช้ผ่าน draft order เท่านั้น)
export const GB_CART_ALREADY_JOINED = "GB_CART_ALREADY_JOINED"
// 400 INVALID_DATA: join ด้วย cart ว่าง — CORE-84 (spec 01 กฎข้อ 140, ADR-028) ให้ storefront ตัดสินจาก code ไม่ใช่ข้อความ
export const GB_CART_EMPTY = "GB_CART_EMPTY"
// 400 NOT_ALLOWED (กฎข้อ 14a, AC-26) — ไม่อยู่ใน BUSINESS_CONFLICT_CODES
export const GB_CART_NOT_COMPLETABLE = "GB_CART_NOT_COMPLETABLE"
// 400 NOT_ALLOWED (กฎข้อ 5, AC-23) — ไม่ใช่ 409 จึงห้ามอยู่ใน BUSINESS_CONFLICT_CODES
export const GB_DISCOUNT_NOT_APPLIED = "GB_DISCOUNT_NOT_APPLIED"
// 400 (กฎข้อ 30, AC-49): promotion ต้นแบบต้องมี target_rules = items.product.id in [ค่าเดียว] — ไม่ใช่ 409
export const GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED = "GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED"
// 400 NOT_ALLOWED (กฎข้อ 35, AC-54): shipping method ของ cart ไม่ครอบ shipping profile ของสินค้า — ไม่ใช่ 409
export const GB_SHIPPING_PROFILE_NOT_COVERED = "GB_SHIPPING_PROFILE_NOT_COVERED"
// 400 NOT_ALLOWED (กฎข้อ 42, AC-62, ADR-024 a): สร้าง payment session ของ draft order หลังสิทธิ์ชำระปิดแล้ว — ไม่ใช่ 409
export const GB_PAYMENT_CLOSED = "GB_PAYMENT_CLOSED"
// 400 INVALID_DATA (GB-N18, กฎข้อ 71e): ค่าคอนฟิกที่ไม่มีทางครบเป้า — ไม่ใช่ 409 จึงห้ามอยู่ใน GB_CONFLICT_CODES
export const GB_CAMPAIGN_TARGET_UNREACHABLE = "GB_CAMPAIGN_TARGET_UNREACHABLE"
// ภายใน (ไม่ใช่ HTTP): deadline job เลือกผลจาก snapshot นอก lock แต่ใต้ lock ผลเปลี่ยนแล้ว (review #89) — job log เป็น warn
export const GB_DEADLINE_OUTCOME_CHANGED = "GB_DEADLINE_OUTCOME_CHANGED"

export const GB_CONFLICT_CODES = [
  GB_ALREADY_IN_OTHER_GROUP,
  GB_GROUP_FULL,
  GB_MAX_TOTAL_ORDERS_REACHED,
  GB_UNITS_LIMIT_EXCEEDED,
  GB_ITEMS_NOT_ELIGIBLE,
  GB_CART_ALREADY_JOINED,
  GB_GROUP_TARGET_REACHED,
] as const
