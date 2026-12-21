// spec 12 กฎ 44 (XP-N21): ช่วง paid_at ของ export — pure ไม่มี import (ใช้ทั้ง validator ของ API และฟอร์มใน bundle ของ admin)
export const WHT_EXPORT_MAX_DAYS = 366
const DAY_MS = 24 * 60 * 60 * 1000

/** ช่วงที่ยอมรับ: `paid_from < paid_to` และยาวไม่เกิน 366 วัน */
export const isWhtExportRangeAllowed = (from: Date, to: Date) =>
  from.getTime() < to.getTime() && to.getTime() - from.getTime() <= WHT_EXPORT_MAX_DAYS * DAY_MS
