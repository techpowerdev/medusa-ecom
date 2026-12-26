// SFUI-N23 (spec 09 กฎ 136b — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข", review #1169 ทาง ก): ลำดับค่าของ product option บนหน้าร้าน
// 1) ค่าที่มี `rank` (Medusa ≥ 2.16 — admin ลากเรียงที่ Settings > Product Options) เรียงตาม rank ก่อน (rank 0 นับเป็น rank)
// 2) ค่าที่ไม่มี rank (null/undefined) อยู่หลัง: ถ้าค่าเหล่านั้นขึ้นต้นด้วยตัวเลข "ทุกค่า" → ตามค่าตัวเลขจริงของส่วนตัวเลขนำหน้า
//    (SFUI-N26 กฎ 138a: รองรับเลขไทยและทศนิยม — 1 < 1.25 < 1.5) แล้วค่อย natural เป็นตัวตัดสินรอง ("2 กล่อง" < "2 แพ็ก");
//    ไม่ใช่ทุกค่า (เช่น S/M/L, ข้อความไทย, ผสม) → คงลำดับที่ API คืน ไม่เรียงตามตัวอักษร
// rank เท่ากัน → คงลำดับที่ API คืน (sort ของ JS เป็น stable) · คืน array ใหม่เสมอ (ไม่ mutate prop)
const natural = new Intl.Collator("th", { numeric: true })
// เลขอารบิกหรือเลขไทย (๐–๙) — ไม่ใช้ flag `u` เพราะ target ของ tsconfig ต่ำกว่า es6
const LEADING_NUMBER = /^[0-9๐-๙]+(?:\.[0-9๐-๙]+)?/
const THAI_DIGIT = /[๐-๙]/g

/** ค่าตัวเลขของส่วนตัวเลขนำหน้า (เลขไทยแปลงเป็นอารบิก) — ไม่ขึ้นต้นด้วยตัวเลข = null */
const leadingNumber = (value: string): number | null => {
  const match = LEADING_NUMBER.exec(value)
  if (!match) return null
  return Number(match[0].replace(THAI_DIGIT, (d) => String(d.charCodeAt(0) - 0x0e50)))
}

export const sortOptionValues = <T extends { value?: string | null; rank?: number | null }>(
  values: readonly T[] | null | undefined
): T[] => {
  const list = [...(values ?? [])]
  const unranked = list.filter((v) => v.rank == null)
  const numeric = unranked.length > 0 && unranked.every((v) => leadingNumber(v.value ?? "") !== null)

  return list.sort((a, b) => {
    if (a.rank != null || b.rank != null) {
      return (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
    }
    if (!numeric) return 0
    return (
      leadingNumber(a.value ?? "")! - leadingNumber(b.value ?? "")! ||
      natural.compare(a.value ?? "", b.value ?? "")
    )
  })
}
