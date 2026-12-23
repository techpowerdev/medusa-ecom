import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { addressSchema } from "../src/lib/forms/address"
import { addressValues } from "../src/lib/forms/checkout-address"
import * as medusa from "./support/medusa"

// CORE-N13 (spec 01 กฎข้อ 193, AC-543 (1)): ที่อยู่ที่ `cartReadyForPayment` ตั้งให้ cart ต้องผ่าน `addressSchema` ของฟอร์ม checkout
// (ไม่งั้น e2e ที่เปิดขั้นที่อยู่จาก cart นี้แล้วกดบันทึกติด validation) — แบบ legacy (AC-51) คงค่าเดิมทุกช่อง
type CartAddress = (country: string, options?: { legacy?: boolean }) => Record<string, string>
const cartAddress = (medusa as unknown as { cartAddress?: CartAddress }).cartAddress

test("ค่าเริ่มของ cartAddress ผ่าน addressSchema หลังแปลงด้วย addressValues", () => {
  expect(typeof cartAddress, "support/medusa.ts export cartAddress").toBe("function")
  const address = cartAddress!(medusa.STOREFRONT_COUNTRY)
  const parsed = addressSchema.safeParse(addressValues(address))
  expect(parsed.error?.issues ?? [], "issues ของ addressSchema").toEqual([])
  expect(address.country_code).toBe(medusa.STOREFRONT_COUNTRY)
})

test("cartAddress แบบ legacy = ที่อยู่เดิม (ไม่มี address_2/province/phone)", () => {
  expect(typeof cartAddress, "support/medusa.ts export cartAddress").toBe("function")
  expect(cartAddress!("th", { legacy: true })).toEqual({
    first_name: "Somchai",
    last_name: "Jaidee",
    address_1: "1 Sukhumvit Rd",
    city: "Bangkok",
    postal_code: "10110",
    country_code: "th",
  })
  // ประเทศส่งต่อตามผู้เรียก (CORE-20c `country`)
  expect(cartAddress!("us", { legacy: true }).country_code).toBe("us")
})

test("cartReadyForPayment ส่งที่อยู่จาก cartAddress (ไม่มี object literal ของที่อยู่ในฟังก์ชัน)", () => {
  const source = fs.readFileSync(path.join(__dirname, "support/medusa.ts"), "utf8")
  const start = source.indexOf("export async function cartReadyForPayment(")
  expect(start, "หา cartReadyForPayment").toBeGreaterThan(-1)
  const next = source.indexOf("\nexport ", start + 1)
  const body = source.slice(start, next === -1 ? undefined : next)
  expect(body).toMatch(/cartAddress\(\s*country\s*,\s*\{\s*legacy:\s*legacyAddress\s*\}\s*\)/)
  for (const field of ["first_name", "address_1", "postal_code"]) {
    expect(body, `ไม่มี ${field} ใน cartReadyForPayment`).not.toContain(field)
  }
})
