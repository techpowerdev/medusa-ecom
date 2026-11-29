import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { CHECKOUT_CONFLICTS } from "@lib/util/checkout-error"

// FS-15 (spec 03 กฎข้อ 20c, AC-22): contract กับ backend — อ่าน source ของ backend ตรง (แบบ spec 01 กฎข้อ 66c)
// CORE-82 (spec 01 กฎข้อ 140, ADR-028): storefront ตัดสินจาก `code` (medusaFetch) → contract เทียบ code ไม่เทียบข้อความ
// test นี้ต้องล้มเมื่อ backend เปลี่ยน/เพิ่ม code ของ 409 ตอน complete cart โดยไม่แก้ map ฝั่ง storefront
const BACKEND_SRC = path.resolve(__dirname, "../../backend/src")
const read = (file: string) => fs.readFileSync(path.join(BACKEND_SRC, file), "utf8")

/** ค่าของ `export const NAME = "VALUE"` */
const constants = (file: string) =>
  new Map(Array.from(read(file).matchAll(/export const (\w+) = "([^"]+)"/g), ([, n, v]) => [n, v]))

/** `new MedusaError(MedusaError.Types.CONFLICT, "<message>", CODE)` ทุกตัวในไฟล์ */
const conflicts = (file: string, names: Map<string, string>) =>
  Array.from(
    read(file).matchAll(/MedusaError\.Types\.CONFLICT,\s*"([^"]+)",\s*(\w+)\s*\)/g),
    ([, message, name]) => ({ code: names.get(name), message })
  )

// path ของ throw ใน completeCartWorkflow.hooks.validate (complete-cart-validate.ts):
// PROMO-1 assertCompletionCombinable → promotion-exclusivity.ts, FS-3 reserveFlashSaleForCart → flash_sale/service.ts,
// FS-27 assertPromotionsActive → promotion-active.ts (FS-28 spec 03 กฎข้อ 33a)
const backendCompleteConflicts = () => [
  ...conflicts("modules/flash_sale/service.ts", constants("modules/flash_sale/errors.ts")),
  ...conflicts("workflows/hooks/promotion-exclusivity.ts", constants("lib/promotion-exclusivity.ts")),
  ...conflicts("workflows/hooks/promotion-active.ts", constants("workflows/hooks/promotion-active.ts")),
]

describe("contract: 409 ของ POST /store/carts/:id/complete (FS-3, PROMO-1, FS-27)", () => {
  it("อ่านคู่ code/message จาก backend ได้ครบ 4 code", () => {
    expect(backendCompleteConflicts().map((e) => e.code).sort()).toEqual([
      "FLASH_LIMIT_EXCEEDED",
      "FLASH_SOLD_OUT",
      "PROMOTION_ENDED",
      "PROMOTION_NOT_COMBINABLE",
    ])
  })

  it("map ของ storefront มี code ตรงกับ backend ทุกตัว (ไม่เทียบข้อความ)", () => {
    const mapped = CHECKOUT_CONFLICTS.map(({ code }) => code).sort()
    expect(mapped).toEqual(backendCompleteConflicts().map((e) => e.code).sort())
  })

  it("ทุก code ที่ map อยู่ใน allow-list 409 ของ error-handler (ไม่ถูกเขียนทับเป็นข้อความกลาง)", () => {
    const handler = read("api/error-handler.ts")
    for (const { code } of CHECKOUT_CONFLICTS) {
      expect(handler, code).toMatch(new RegExp(`\\b${code},`))
    }
  })
})
