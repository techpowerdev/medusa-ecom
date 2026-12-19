// spec 12 กฎ 37 (XP-N14) + กฎ 41c (XP-N17): เพดานยอดสุทธิต่อรายการ (THB, string ทศนิยมแบบ amount) — ค่าคงที่ที่เดียวของทั้งระบบ
// ปลายทางถอนเหลือบัญชีธนาคารอย่างเดียว (กฎ 41) จึงเหลือค่าเดียว — `amount_limits.maximum` ของทุกธนาคารใน
// `GET /payouts_channels?currency=THB` (API v2, Xendit test mode 2026-12-20 — fixture `__tests__/fixtures/th-payout-channels.json`)
// XP-11 ต้องยืนยันว่า v3 ใช้เพดานเดียวกับ v2 — ถ้าต่าง แก้ที่ไฟล์นี้ (+ fixture) เท่านั้น
export const XENDIT_TH_MAXIMUM_NET = "700000"
