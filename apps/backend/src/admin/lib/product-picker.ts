export type ProductPickerMode = "single" | "multiple"

// GB-6e (AC-50): selection ของ DataTable → สินค้าเดียว — id ใหม่ที่ไม่ใช่ตัวเดิมแทนตัวเดิม; ยกเลิกตัวเดิม = null
// AF-31 (nit #733): ย้ายมาอยู่กับ picker กลาง (เดิมอยู่ในไฟล์ฟอร์มของ GB)
export const selectSingleProduct = (current: string | null, next: Record<string, boolean>): string | null => {
  const selected = Object.keys(next).filter((id) => next[id])
  return selected.find((id) => id !== current) ?? (current && selected.includes(current) ? current : null)
}

// AF-30 (spec 05 กฎ 55a): selection ของ DataTable → id ที่เลือกตามโหมด
// single = GB-6e เดิม (id ใหม่แทนตัวเดิม); multiple = ทุก id ที่ติ๊ก (state ของ DataTable คง key ข้ามหน้า/การค้นหา
// และ "เลือกทั้งหน้า" เพิ่มเฉพาะ key ของหน้านั้น — AF-31 กฎ 55b)
export const pickerSelection = (
  mode: ProductPickerMode,
  value: string[],
  next: Record<string, boolean>
): string[] => {
  if (mode === "multiple") {
    return Object.keys(next).filter((id) => next[id])
  }
  const id = selectSingleProduct(value[0] ?? null, next)
  return id ? [id] : []
}

// AF-31 (กฎ 55b): รายการ "Selected products" แบ่งหน้าฝั่ง client — ดึงชื่อเฉพาะ id ของหน้าที่แสดง
export const SELECTED_PAGE_SIZE = 10

/** id ของหน้าที่แสดง; หน้าที่ว่างหลังลบแถว → ถอยไปหน้าสุดท้ายที่ยังมีแถว */
export const selectedPage = (value: string[], pageIndex: number, size = SELECTED_PAGE_SIZE) => {
  const last = Math.max(0, Math.ceil(value.length / size) - 1)
  const index = Math.min(pageIndex, last)
  return { pageIndex: index, ids: value.slice(index * size, (index + 1) * size) }
}

export type SelectedRow<P extends { id: string }> =
  | { id: string; state: "loaded"; product: P }
  | { id: string; state: "pending" | "deleted" }

/**
 * แถวตามลำดับ id ที่เลือก — id ที่ response ไม่มี = สินค้าถูกลบ (`deleted`)
 * ตัดสินเฉพาะเมื่อ response เป็นของหน้านี้แล้ว (ไม่มี data หรือ placeholder ของหน้าก่อน = `pending`)
 */
export const selectedRows = <P extends { id: string }>(
  ids: string[],
  products: P[] | undefined,
  isPlaceholder: boolean
): SelectedRow<P>[] => {
  const byId = new Map((products ?? []).map((p) => [p.id, p]))
  return ids.map((id) => {
    const product = byId.get(id)
    if (product) {
      return { id, state: "loaded", product }
    }
    return { id, state: !products || isPlaceholder ? "pending" : "deleted" }
  })
}
