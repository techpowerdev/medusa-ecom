// spec 12 กฎ 37 (XP-N14): เพดานยอดสุทธิต่อรายการ (THB, string ทศนิยมแบบ amount) ตามชนิดปลายทาง — ค่าคงที่ที่เดียวของทั้งระบบ
// ค่าจาก `amount_limits.maximum` ของ `GET /payouts_channels?currency=THB` (API v2, Xendit test mode 2026-12-20 — fixture
// `__tests__/fixtures/th-payout-channels.json`): ธนาคาร 700,000 / `TH_PROMPTPAY` 2,000,000
// XP-11 ต้องยืนยันว่า v3 ใช้เพดานเดียวกับ v2 — ถ้าต่าง แก้ที่ไฟล์นี้ (+ fixture) เท่านั้น
export const XENDIT_TH_MAXIMUM_NET = Object.freeze({
  BANK_ACCOUNT: "700000",
  MOBILE_NO: "2000000",
  NATIONAL_ID: "2000000",
})

/** ไม่มี/ไม่รู้จัก account_type = BANK_ACCOUNT (ค่าเริ่มต้นของ payout_info ตาม Data model — และเป็นค่าต่ำสุด) */
export const maximumNetFor = (accountType: unknown): string =>
  accountType === "MOBILE_NO" || accountType === "NATIONAL_ID"
    ? XENDIT_TH_MAXIMUM_NET[accountType]
    : XENDIT_TH_MAXIMUM_NET.BANK_ACCOUNT
