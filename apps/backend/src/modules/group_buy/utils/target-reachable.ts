// GB-N18 (spec 04 กฎข้อ 71a): ค่าคอนฟิกที่ไม่มีทางครบเป้า — pure, ไม่ import อะไรเลย (ฟอร์ม admin ใช้ตัวเดียวกัน — กฎข้อ 72)
// null/undefined = ไม่จำกัด; ผลคูณใช้ BigInt เพราะ int4 × int4 เกิน Number.MAX_SAFE_INTEGER
// ค่าที่ไม่ใช่จำนวนเต็ม (validator ของ field นั้นแจ้งแล้ว) ถือว่าไม่จำกัด — ไม่ throw
export type TargetReachConfig = {
  target_type: string
  target_value: number
  max_total_orders?: number | null
  max_units_per_person?: number | null
  max_people_per_group?: number | null
}

export type TargetReachConflict = { fields: string[] }

const asBig = (value: unknown): bigint | null =>
  typeof value === "number" && Number.isInteger(value) ? BigInt(value) : null

export function targetReachConflicts(c: TargetReachConfig): TargetReachConflict[] {
  const target = asBig(c.target_value)
  if (target === null) {
    return []
  }
  const maxTotal = asBig(c.max_total_orders)
  const maxUnits = asBig(c.max_units_per_person)
  const maxPeople = asBig(c.max_people_per_group)
  const conflicts: TargetReachConflict[] = []

  // 1. คนในกลุ่มไม่เกิน max_people_per_group
  if (c.target_type === "people" && maxPeople !== null && target > maxPeople) {
    conflicts.push({ fields: ["target_value", "max_people_per_group"] })
  }
  // 2. คนแต่ละคน ≥ 1 order และ order ของกลุ่ม ≤ ของทั้งแคมเปญ
  if ((c.target_type === "people" || c.target_type === "orders") && maxTotal !== null && target > maxTotal) {
    conflicts.push({ fields: ["target_value", "max_total_orders"] })
  }
  // 3. ชิ้นของกลุ่ม ≤ max_units_per_person × P (P = ค่าน้อยสุดที่ตั้งของ max_people_per_group, max_total_orders; เท่ากัน → max_people_per_group)
  if (c.target_type === "units" && maxUnits !== null) {
    const p =
      maxPeople !== null && (maxTotal === null || maxPeople <= maxTotal)
        ? { field: "max_people_per_group", value: maxPeople }
        : maxTotal !== null
          ? { field: "max_total_orders", value: maxTotal }
          : null
    if (p && target > maxUnits * p.value) {
      conflicts.push({ fields: ["target_value", "max_units_per_person", p.field] })
    }
  }
  // 4. membership ≥ 1 ชิ้น → order ต่อคน ≤ max_units_per_person
  if (c.target_type === "orders" && maxPeople !== null && maxUnits !== null && target > maxPeople * maxUnits) {
    conflicts.push({ fields: ["target_value", "max_people_per_group", "max_units_per_person"] })
  }
  return conflicts
}
