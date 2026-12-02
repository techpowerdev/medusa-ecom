/**
 * AC-273 (กฎ 53a): นับจำนวน `Set` ที่สร้างจาก array ตัวนี้ (identity) ระหว่าง `run` — พิสูจน์ว่าสร้าง lookup ครั้งเดียวต่อโปรแกรม
 * ไม่ใช่ต่อ line (ตรวจโครงสร้าง ไม่ใช้เกณฑ์เวลา)
 */
export const countSetsBuiltFrom = (source: readonly unknown[], run: () => void): number => {
  const RealSet = globalThis.Set
  let count = 0
  class CountingSet<T> extends RealSet<T> {
    constructor(values?: Iterable<T> | null) {
      super(values)
      if ((values as unknown) === source) {
        count++
      }
    }
  }
  globalThis.Set = CountingSet as SetConstructor
  try {
    run()
  } finally {
    globalThis.Set = RealSet
  }
  return count
}
