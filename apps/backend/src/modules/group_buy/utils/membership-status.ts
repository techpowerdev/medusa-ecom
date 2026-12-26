// spec 04 กฎ 3, 69a, 73a, 90: สถานะ membership ที่นับเป็นการเข้าร่วม (ไม่ใช่ cancelled) — แหล่งเดียวของ
// join/สร้างกลุ่ม/leave (workflow) และ countActiveMembershipsByCampaign (module)
export const ACTIVE_MEMBERSHIP_STATUSES = ["joined", "awaiting_payment", "paid"]
