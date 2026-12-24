const BASE_OPTIONS = 10

/**
 * CORE-44 (spec 01 กฎข้อ 102b) + CORE-N22 (กฎข้อ 202c — แทน 102b): ตัวเลือกจำนวนของ line ใน /cart
 * = 1..min(10, cap) ∪ {quantity} (เรียงน้อยไปมาก ไม่มีค่าซ้ำ — จำนวนจริงของ line แสดงเสมอ); cap null = ไม่จำกัด (1..10 เดิม)
 * Medusa ยังตรวจ stock ซ้ำตอน `updateLineItem`
 */
export const cartQuantityOptions = (quantity: number, cap: number | null = null): number[] => {
  const max = cap === null ? BASE_OPTIONS : Math.min(BASE_OPTIONS, cap)
  const options = Array.from({ length: max }, (_, i) => i + 1)
  return quantity > max ? [...options, quantity] : options
}
