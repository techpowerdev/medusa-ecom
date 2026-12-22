import { MedusaError } from "@medusajs/framework/utils"
import { unavailableCode } from "../[id]/inventory-availability/route"

// PAY-N1 (spec 06 กฎข้อ 39b, AC-485 (2)): code ของ response ตามด่านที่ error มาจาก — `invalid_data` = สต็อกเฉพาะจากด่าน inventory
describe("unavailableCode (PAY-N1)", () => {
  const invalidData = { type: MedusaError.Types.INVALID_DATA, message: "x" }

  it("invalid_data จากด่าน flash/promotion → undefined (ส่งต่อ error handler)", () => {
    expect(unavailableCode(invalidData, "flash")).toBeUndefined()
    expect(unavailableCode(invalidData, "promotion")).toBeUndefined()
  })

  it("invalid_data จากด่าน inventory → INSUFFICIENT_INVENTORY", () => {
    expect(unavailableCode(invalidData, "inventory")).toBe("INSUFFICIENT_INVENTORY")
  })

  it("not_allowed + insufficient_inventory จากด่าน inventory → INSUFFICIENT_INVENTORY", () => {
    const error = { type: MedusaError.Types.NOT_ALLOWED, code: MedusaError.Codes.INSUFFICIENT_INVENTORY }
    expect(unavailableCode(error, "inventory")).toBe("INSUFFICIENT_INVENTORY")
  })

  it("code ของด่าน flash/promotion คงเดิม", () => {
    expect(unavailableCode({ type: MedusaError.Types.CONFLICT, code: "FLASH_SOLD_OUT" }, "flash")).toBe("FLASH_SOLD_OUT")
    expect(unavailableCode({ type: MedusaError.Types.CONFLICT, code: "FLASH_LIMIT_EXCEEDED" }, "flash")).toBe(
      "FLASH_LIMIT_EXCEEDED"
    )
    expect(unavailableCode({ type: MedusaError.Types.NOT_ALLOWED, code: "PROMOTION_ENDED" }, "promotion")).toBe(
      "PROMOTION_ENDED"
    )
  })

  it("error อื่น → undefined", () => {
    expect(unavailableCode(new Error("boom"), "inventory")).toBeUndefined()
    expect(unavailableCode(undefined, "flash")).toBeUndefined()
  })
})
