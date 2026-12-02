import * as z from "zod/mini"

// SFUI-26h (spec 09 กฎ 94 แถว 26h, 96, 102e): schema ของฟอร์มขอคืนสินค้า — ตัวเดียวกันใน client (`useActionForm`) และ `requestReturn`
// ช่องเป็น `quantity:<item_id>` / `reason:<item_id>` ตามจำนวนแถว จึงตรวจทั้ง record; ไม่มี error ของช่องเดียว → issue อยู่ที่ path รวม
// `RETURN_ITEMS_FIELD` (ไม่ใช่ `root` — RHF ล้าง errors.root ก่อนตัดสิน submit) แล้วผู้เรียกแสดงใน `return-error`

export const RETURN_NO_ITEM_MESSAGE = "กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น"
/** path ของ error รวม (ไม่ใช่ name ของ control ใด) */
export const RETURN_ITEMS_FIELD = "items"

const hasQuantity = (values: Record<string, unknown>) =>
  Object.entries(values).some(([key, value]) => key.startsWith("quantity:") && Number(value) > 0)

export const returnRequestSchema = z
  .record(z.string(), z.unknown())
  .check(z.refine(hasQuantity, { message: RETURN_NO_ITEM_MESSAGE, path: [RETURN_ITEMS_FIELD] }))

export type ReturnRequestValues = z.input<typeof returnRequestSchema>
