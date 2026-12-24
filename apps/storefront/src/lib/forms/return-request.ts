import * as z from "zod/mini"

// SFUI-26h (spec 09 กฎ 94 แถว 26h, 96, 102e): schema ของฟอร์มขอคืนสินค้า — ตัวเดียวกันใน client (`useActionForm`) และ `requestReturn`
// ช่องเป็น `quantity:<item_id>` / `reason:<item_id>` ตามจำนวนแถว จึงตรวจทั้ง record; ไม่มี error ของช่องเดียว → issue อยู่ที่ path รวม
// `RETURN_ITEMS_FIELD` (ไม่ใช่ `root` — RHF ล้าง errors.root ก่อนตัดสิน submit) แล้วผู้เรียกแสดงใน `return-error`

export const RETURN_NO_ITEM_MESSAGE = "กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น"
/** path ของ error รวม (ไม่ใช่ name ของ control ใด) */
export const RETURN_ITEMS_FIELD = "items"

const hasQuantity = (values: Record<string, unknown>) =>
  Object.entries(values).some(([key, value]) => key.startsWith("quantity:") && Number(value) > 0)

// CORE-N24 (spec 01 กฎข้อ 204a): ร้านมี return reason → ทุกแถวที่จำนวน > 0 ต้องมี `reason:<id>` ที่อยู่ใน `reasonIds`
// (error ของช่องนั้น → `return-item-reason-error`); `reasonIds` ว่าง (ไม่มี reason/อ่านไม่ได้) → ไม่บังคับตามเดิม (กฎ 204c)
export const RETURN_REASON_REQUIRED_MESSAGE = "กรุณาเลือกเหตุผลการคืน"

export const returnRequestSchema = ({ reasonIds }: { reasonIds: string[] }) =>
  z.record(z.string(), z.unknown()).check(
    z.refine(hasQuantity, { message: RETURN_NO_ITEM_MESSAGE, path: [RETURN_ITEMS_FIELD] }),
    z.superRefine((values, ctx) => {
      if (!reasonIds.length) return
      for (const [key, value] of Object.entries(values)) {
        if (!key.startsWith("quantity:") || !(Number(value) > 0)) continue
        const field = `reason:${key.slice("quantity:".length)}`
        const reason = values[field]
        if (typeof reason === "string" && reasonIds.includes(reason)) continue
        ctx.addIssue({ code: "custom", message: RETURN_REASON_REQUIRED_MESSAGE, path: [field], input: reason })
      }
    })
  )

export type ReturnRequestValues = z.input<ReturnType<typeof returnRequestSchema>>
