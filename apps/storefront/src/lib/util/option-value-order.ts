// SFUI-N23 (spec 09 กฎ 136 — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข"): ลำดับค่าของ product option บนหน้าร้าน
// 1) ตาม `rank` ของ product option value (Medusa ≥ 2.16 — admin ลากเรียงที่ Settings > Product Options; dashboard เรียงด้วย `rank ?? MAX` เหมือนกัน)
// 2) ค่าที่ไม่มี rank (null/undefined) อยู่หลัง และเรียงกันเองแบบ natural (500 < 1000 < 2000) — store API ไม่เรียงให้ (ลำดับจาก Postgres ไม่การันตี)
// คืน array ใหม่เสมอ (ไม่ mutate prop)
const natural = new Intl.Collator("th", { numeric: true })

export const sortOptionValues = <T extends { value?: string | null; rank?: number | null }>(
  values: readonly T[] | null | undefined
): T[] =>
  [...(values ?? [])].sort(
    (a, b) =>
      (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER) ||
      natural.compare(a.value ?? "", b.value ?? "")
  )
