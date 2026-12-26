// SFUI-N23 (spec 09 กฎ 136b — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข", review #1169 ทาง ก): ลำดับค่าของ product option บนหน้าร้าน
// 1) ค่าที่มี `rank` (Medusa ≥ 2.16 — admin ลากเรียงที่ Settings > Product Options) เรียงตาม rank ก่อน (rank 0 นับเป็น rank)
// 2) ค่าที่ไม่มี rank (null/undefined) อยู่หลัง: ถ้าค่าเหล่านั้นขึ้นต้นด้วยตัวเลข "ทุกค่า" → natural (500 < 1000 < 2000, "2 ชิ้น" < "10 ชิ้น");
//    ไม่ใช่ทุกค่า (เช่น S/M/L, ข้อความไทย, ผสม) → คงลำดับที่ API คืน ไม่เรียงตามตัวอักษร
// rank เท่ากัน → คงลำดับที่ API คืน (sort ของ JS เป็น stable) · คืน array ใหม่เสมอ (ไม่ mutate prop)
const natural = new Intl.Collator("th", { numeric: true })
// เลขอารบิกหรือเลขไทย (๐–๙) — ไม่ใช้ flag `u` เพราะ target ของ tsconfig ต่ำกว่า es6
const STARTS_WITH_DIGIT = /^[0-9\u0E50-\u0E59]/

export const sortOptionValues = <T extends { value?: string | null; rank?: number | null }>(
  values: readonly T[] | null | undefined
): T[] => {
  const list = [...(values ?? [])]
  const unranked = list.filter((v) => v.rank == null)
  const numeric = unranked.length > 0 && unranked.every((v) => STARTS_WITH_DIGIT.test(v.value ?? ""))

  return list.sort((a, b) => {
    if (a.rank != null || b.rank != null) {
      return (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
    }
    return numeric ? natural.compare(a.value ?? "", b.value ?? "") : 0
  })
}
