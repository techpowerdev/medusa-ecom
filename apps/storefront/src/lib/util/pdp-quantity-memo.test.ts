import { describe, expect, it } from "vitest"

import {
  PDP_QUANTITY_MEMO_KEY,
  PDP_QUANTITY_MEMO_TTL_MS,
  forgetPdpQuantity,
  rememberPdpQuantity,
  takePdpQuantity,
} from "./pdp-quantity-memo"

// CORE-111: spec 01 AC-243 (กฎข้อ 172) — จำจำนวนบน PDP ข้าม login ใน sessionStorage (ใช้ครั้งเดียว ภายใน 30 นาที)

const memoryStorage = () => {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

const throwingStorage = () => ({
  getItem: () => {
    throw new Error("SecurityError")
  },
  setItem: () => {
    throw new Error("QuotaExceededError")
  },
  removeItem: () => {
    throw new Error("SecurityError")
  },
})

const NOW = 1_800_000_000_000
const target = { productId: "prod_1", variantId: "variant_1" }

describe("rememberPdpQuantity + takePdpQuantity", () => {
  it("คืนจำนวนที่จำไว้สำหรับสินค้า/variant เดิม แล้วลบ (ใช้ครั้งเดียว)", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 2 }, NOW)
    expect(takePdpQuantity(storage, target, NOW + 1000)).toBe(2)
    expect(storage.data.has(PDP_QUANTITY_MEMO_KEY)).toBe(false)
    expect(takePdpQuantity(storage, target, NOW + 2000)).toBeNull()
  })

  it("เก็บเฉพาะ productId, variantId, quantity, at (ไม่มีข้อมูลส่วนบุคคล)", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 3 }, NOW)
    expect(JSON.parse(storage.data.get(PDP_QUANTITY_MEMO_KEY)!)).toEqual({
      productId: "prod_1",
      variantId: "variant_1",
      quantity: 3,
      at: NOW,
    })
  })

  it("ภายใน 30 นาทีพอดีใช้ได้ เกิน 30 นาทีไม่ใช้ (และลบ)", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 4 }, NOW)
    expect(takePdpQuantity(storage, target, NOW + PDP_QUANTITY_MEMO_TTL_MS)).toBe(4)

    rememberPdpQuantity(storage, { ...target, quantity: 4 }, NOW)
    expect(takePdpQuantity(storage, target, NOW + PDP_QUANTITY_MEMO_TTL_MS + 1)).toBeNull()
    expect(storage.data.has(PDP_QUANTITY_MEMO_KEY)).toBe(false)
  })

  it("เวลาในอนาคต (นาฬิกาถอย) ไม่ใช้", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 4 }, NOW + 60_000)
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
  })

  it("สินค้าอื่นหรือ variant อื่นไม่ใช้ (และลบ)", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 2 }, NOW)
    expect(takePdpQuantity(storage, { ...target, productId: "prod_2" }, NOW)).toBeNull()
    expect(storage.data.has(PDP_QUANTITY_MEMO_KEY)).toBe(false)

    rememberPdpQuantity(storage, { ...target, quantity: 2 }, NOW)
    expect(takePdpQuantity(storage, { ...target, variantId: "variant_2" }, NOW)).toBeNull()
  })

  it.each([0, -1, 1.5, 11, 1000, "2", null])("จำนวนไม่อยู่ในช่วงของ PDP (%s) ไม่ใช้", (quantity) => {
    const storage = memoryStorage()
    storage.setItem(PDP_QUANTITY_MEMO_KEY, JSON.stringify({ ...target, quantity, at: NOW }))
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
  })

  it("ไม่บันทึกจำนวนนอกช่วง", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 0 }, NOW)
    expect(storage.data.has(PDP_QUANTITY_MEMO_KEY)).toBe(false)
  })

  it("ค่าที่เสีย (ไม่ใช่ JSON / ขาด field) ไม่ใช้", () => {
    const storage = memoryStorage()
    storage.setItem(PDP_QUANTITY_MEMO_KEY, "{not json")
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
    storage.setItem(PDP_QUANTITY_MEMO_KEY, JSON.stringify({ quantity: 2, at: NOW }))
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
    storage.setItem(PDP_QUANTITY_MEMO_KEY, JSON.stringify({ ...target, quantity: 2 }))
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
  })

  it("sessionStorage throw (private mode) → ไม่ throw และไม่มีค่า (PDP ใช้ 1 ตามเดิม)", () => {
    const storage = throwingStorage()
    expect(() => rememberPdpQuantity(storage, { ...target, quantity: 2 }, NOW)).not.toThrow()
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
    expect(() => forgetPdpQuantity(storage)).not.toThrow()
  })

  it("ไม่มี storage (null) → ไม่มีค่า", () => {
    expect(() => rememberPdpQuantity(null, { ...target, quantity: 2 }, NOW)).not.toThrow()
    expect(takePdpQuantity(null, target, NOW)).toBeNull()
  })
})

describe("forgetPdpQuantity", () => {
  it("ลบค่าที่จำไว้ (เพิ่มลงตะกร้าสำเร็จโดยไม่ต้อง login)", () => {
    const storage = memoryStorage()
    rememberPdpQuantity(storage, { ...target, quantity: 2 }, NOW)
    forgetPdpQuantity(storage)
    expect(takePdpQuantity(storage, target, NOW)).toBeNull()
  })
})
