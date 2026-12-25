import { describe, expect, it } from "vitest"

import { formDataToObject } from "./form-data"
import { RETURN_ITEMS_FIELD, RETURN_NO_ITEM_MESSAGE, returnRequestSchema as factory } from "./return-request"

// CORE-N24 (spec 01 กฎ 204): schema เป็น factory — ค่าที่คาดเดิมเมื่อร้านไม่มี reason (`reasonIds=[]`); กรณีบังคับเหตุผลอยู่ใน `src/core-n24-return-reason-required.test.ts`
const returnRequestSchema = factory({ reasonIds: [] })

// SFUI-26h (spec 09 กฎ 94 แถว 26h, 96, 102e): schema เดียวของฟอร์มขอคืน — client (resolver) และ server action (`requestReturn`)
// ไม่มี error ของช่องเดียว: กฎเดียวคือเลือกจำนวน > 0 อย่างน้อย 1 แถว (ข้อความเดิมของ server)

describe("returnRequestSchema({ reasonIds: [] })", () => {
  it("ทุกแถวจำนวน 0 → ล้มที่ path รวม ข้อความเดิมของ server (อักษรไทย)", () => {
    const result = returnRequestSchema.safeParse({ "quantity:L1": "0", "reason:L1": "", "quantity:L2": "0" })
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((i) => [i.path.join("."), i.message])).toEqual([[RETURN_ITEMS_FIELD, RETURN_NO_ITEM_MESSAGE]])
    expect(RETURN_NO_ITEM_MESSAGE).toBe("กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น")
  })

  it("มีแถวจำนวน > 0 อย่างน้อยหนึ่งแถว → ผ่าน (เหตุผลไม่บังคับ)", () => {
    expect(returnRequestSchema.safeParse({ "quantity:L1": "0", "quantity:L2": "2", "reason:L2": "" }).success).toBe(true)
  })

  it("FormData ของ server (ไม่มี JS: Radix ไม่ render select ซ่อน → ไม่มี quantity:*) → ล้ม", () => {
    const form = new FormData()
    form.set("order_id", "order_1")
    expect(returnRequestSchema.safeParse(formDataToObject(form)).success).toBe(false)
  })

  it("ค่าที่ไม่ใช่ตัวเลข/ติดลบไม่นับเป็นการเลือก", () => {
    expect(returnRequestSchema.safeParse({ "quantity:L1": "abc", "quantity:L2": "-1" }).success).toBe(false)
  })
})
