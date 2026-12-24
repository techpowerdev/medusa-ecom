import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { cartErrorNotice } from "@lib/util/cart-error"

// CORE-4b2 (spec 01 AC-49): ข้อความที่ลูกค้าเห็นจาก /buy/[items] ต้องเป็นภาษาไทย
// CORE-N21 (กฎข้อ 201a, AC-571): `buyFromPermalink` คืน code (ไม่ใช่ข้อความ) → ข้อความอยู่ใน allow-list ของ `cart-error.ts`
// ต้องเป็นไทย ไม่มีรหัสภายใน (`variant`, รูปแบบ `{variant_id}`) และไม่มีอักษรละติน ≥ 2 ตัวติดกัน
const SERVER_CART = path.resolve(__dirname, "lib/util/server-cart.ts")
const THAI = /[฀-๿]/

/** code ทุกค่าที่ `buyFromPermalink` คืน (`error: "buy_*"`) — อ่านจาก source กันลืมเพิ่มลง allow-list */
const codes = () =>
  Array.from(fs.readFileSync(SERVER_CART, "utf8").matchAll(/error:\s*"(buy_[a-z_]+)"/g), (m) => m[1])

describe("ข้อความของ /buy/[items] (AC-49, AC-571)", () => {
  it("พบ code ครบ 4 จุด และไม่มีข้อความดิบใน server-cart.ts", () => {
    expect(new Set(codes())).toEqual(new Set(["buy_invalid_link", "buy_region", "buy_not_found", "buy_unavailable"]))
    const raw = fs.readFileSync(SERVER_CART, "utf8").match(/error:\s*[`'"][^`'"]*[฀-๿]/g)
    expect(raw).toBeNull()
  })

  it.each(codes())("%s → ข้อความไทยใน allow-list", (code) => {
    const message = cartErrorNotice(code)
    expect(message).toMatch(THAI)
    expect(message).not.toMatch(/variant|[{}]/i)
    expect(message).not.toMatch(/[A-Za-z]{2,}/)
  })
})
