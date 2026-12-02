// CORE-108 (spec 01 กฎข้อ 169b): ลิงก์ที่จัดการคลิกเอง (router.push/refine) ต้องปล่อยคลิกแบบ ctrl/meta/shift/alt
// หรือปุ่มกลางให้ browser เปิด href ในแท็บ/หน้าต่างใหม่ตามปกติ — ผู้ใช้: pagination ของบัญชีและของ /store

type ClickLike = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">

/** คลิกซ้ายที่ไม่มี modifier → true (ให้ handler เปลี่ยนหน้าเอง); นอกนั้น → false (ปล่อยให้ browser จัดการ) */
export const isPlainLeftClick = (event: ClickLike) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey
