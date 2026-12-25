import { HttpTypes } from "@medusajs/types"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { cartQuantityOptions } from "@lib/util/cart-quantity-options"
import { stockCap, stockNotice } from "@lib/util/inventory"
import { pdpQuantityOptions } from "@lib/util/pending-add-to-cart"

// CORE-N22 (spec 01 กฎข้อ 202, AC-572): เพดานตัวเลือกจำนวน = min(10, inventory_quantity) ของ variant ที่ managed และไม่ backorder
const fetchMock = vi.fn()
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => fetchMock(...a) } } }))

const ONE_TO_TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

const variant = (v: Partial<HttpTypes.StoreProductVariant>) => v as HttpTypes.StoreProductVariant

describe("stockCap (กฎ 202a)", () => {
  it.each([
    ["managed, no backorder, 3", { manage_inventory: true, allow_backorder: false, inventory_quantity: 3 }, 3],
    ["managed, backorder", { manage_inventory: true, allow_backorder: true, inventory_quantity: 3 }, null],
    ["unmanaged", { manage_inventory: false, allow_backorder: false, inventory_quantity: 0 }, null],
    ["managed, -2", { manage_inventory: true, allow_backorder: false, inventory_quantity: -2 }, 0],
    ["managed, ไม่มี inventory_quantity", { manage_inventory: true, allow_backorder: false }, 0],
  ])("%s", (_, v, expected) => {
    expect(stockCap(variant(v))).toBe(expected)
  })

  it("ไม่มี variant → null", () => {
    expect(stockCap(undefined)).toBeNull()
  })
})

describe("cartQuantityOptions(quantity, cap) (กฎ 202c)", () => {
  it.each([
    [2, 3, [1, 2, 3]],
    [5, 3, [1, 2, 3, 5]],
    [1, null, ONE_TO_TEN],
    [12, null, [...ONE_TO_TEN, 12]],
    [3, 20, ONE_TO_TEN],
    [2, 0, [2]],
  ])("cartQuantityOptions(%i, %s)", (quantity, cap, expected) => {
    expect(cartQuantityOptions(quantity, cap)).toEqual(expected)
  })
})

describe("stockNotice(quantity, cap) (กฎ 202d)", () => {
  it("เกินสต็อกที่เหลือ ≥ 1 → บอกจำนวนที่เหลือเป็นไทย", () => {
    const notice = stockNotice(2, 1)
    expect(notice).toBe("สินค้าเหลือ 1 ชิ้น กรุณาลดจำนวน")
    expect(notice).toMatch(/[\u0E00-\u0E7F]/)
  })
  it("สต็อก 0 → สินค้าหมด", () => {
    expect(stockNotice(2, 0)).toBe("สินค้าหมดแล้ว กรุณาลบออกจากตะกร้า")
  })
  it.each([
    [2, 3],
    [3, 3],
    [5, null],
  ])("ไม่เกิน/ไม่จำกัด (%i, %s) → null", (quantity, cap) => {
    expect(stockNotice(quantity, cap)).toBeNull()
  })
})

describe("pdpQuantityOptions(cap) (กฎ 202b)", () => {
  it.each([
    [3, [1, 2, 3]],
    [null, ONE_TO_TEN],
    [25, ONE_TO_TEN],
  ])("pdpQuantityOptions(%s)", (cap, expected) => {
    expect(pdpQuantityOptions(cap)).toEqual(expected)
  })
})

describe("listVariantStockCaps (กฎ 202c, e)", () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it("ยิง /store/product-variants ครั้งเดียวด้วย id ทุกตัว + fields ของสต็อก, ไม่ cache แล้วคืน cap ต่อ variant", async () => {
    const { listVariantStockCaps } = await import("@lib/data/variant-stock")
    fetchMock.mockResolvedValue({
      variants: [
        { id: "v1", manage_inventory: true, allow_backorder: false, inventory_quantity: 3 },
        { id: "v2", manage_inventory: false, allow_backorder: false, inventory_quantity: 0 },
      ],
    })
    expect(await listVariantStockCaps(["v1", "v2", "v1"])).toEqual({ v1: 3, v2: null })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [path, init] = fetchMock.mock.calls[0]
    expect(path).toBe("/store/product-variants")
    expect(init.query).toEqual({
      id: ["v1", "v2"],
      fields: "id,manage_inventory,allow_backorder,+inventory_quantity",
      limit: 2,
    })
    expect(init.cache).toBe("no-store")
  })

  it("อ่านล้ม → {} (cap null ทุก line — พฤติกรรมเดิม)", async () => {
    fetchMock.mockRejectedValue(new Error("down"))
    const { listVariantStockCaps } = await import("@lib/data/variant-stock")
    const result = await listVariantStockCaps(["v1"])
    expect(result).toEqual({})
  })

  it("ไม่มี variant → ไม่ยิง request", async () => {
    const { listVariantStockCaps } = await import("@lib/data/variant-stock")
    expect(await listVariantStockCaps([])).toEqual({})
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
