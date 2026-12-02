import { selectSingleProduct } from "./group-buy-form"

export type ProductPickerMode = "single" | "multiple"

// AF-30 (spec 05 กฎ 55a): selection ของ DataTable → id ที่เลือกตามโหมด
// single = GB-6e เดิม (id ใหม่แทนตัวเดิม); multiple = ทุก id ที่ติ๊ก (state ของ DataTable คง key ข้ามหน้า/การค้นหา)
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
