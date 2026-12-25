import { beforeEach, describe, expect, it, vi } from "vitest"

import { MedusaApiError } from "@lib/util/medusa-api-error"

// CORE-20d (spec 01 กฎข้อ 66c/66e, AC-102): backend ตอบ 400 RETURN_WINDOW_EXPIRED → server action คืนข้อความไทยเฉพาะ code นั้น
// พร้อมค่าที่ลูกค้าเลือก (จำนวน/เหตุผล) เพื่อให้ฟอร์มคงค่าเดิมหลังส่งล้ม
// CORE-83 (กฎข้อ 140, ADR-028): POST /store/returns ผ่าน `medusaFetch` → ตัดสินจาก `code` ของ `MedusaApiError`
const fetchMock = vi.fn()
const medusaFetch = vi.fn()
const retrieveOrder = vi.fn()

vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => fetchMock(...a) } } }))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: async () => ({ authorization: "Bearer t" }),
  getCacheTag: async () => "orders",
}))
vi.mock("@lib/data/medusa-fetch", () => ({ medusaFetch: (...a: unknown[]) => medusaFetch(...a) }))
vi.mock("@lib/data/orders", () => ({ retrieveOrder: (...a: unknown[]) => retrieveOrder(...a) }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))

const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
const line = (id: string) => ({
  id,
  requires_shipping: true,
  detail: { shipped_quantity: 2, return_requested_quantity: 0, return_received_quantity: 0, return_dismissed_quantity: 0 },
})
const ORDER = {
  id: "order_1",
  region_id: "reg_1",
  cart: { id: "cart_1" },
  items: [line("L1"), line("L2")],
  fulfillments: [{ shipped_at: yesterday, items: [{ line_item_id: "L1" }, { line_item_id: "L2" }] }],
}

const submit = async () => {
  const { requestReturn } = await import("@lib/data/returns")
  const form = new FormData()
  form.set("order_id", "order_1")
  form.set("quantity:L1", "2")
  form.set("reason:L1", "rr_damaged")
  form.set("quantity:L2", "0")
  return requestReturn({ success: false, error: null }, form)
}

describe("requestReturn เมื่อ backend ปฏิเสธ (CORE-20d)", () => {
  beforeEach(() => {
    retrieveOrder.mockReset().mockResolvedValue(ORDER)
    fetchMock.mockReset().mockImplementation(async (url: string) => {
      if (url.startsWith("/store/regions/")) return { region: { id: "reg_1", metadata: {} } }
      if (url === "/store/shipping-options") return { shipping_options: [{ id: "so_return" }] }
      throw new Error(`unexpected ${url}`)
    })
    medusaFetch.mockReset().mockRejectedValue(
      new MedusaApiError({ status: 400, type: "invalid_data", code: "RETURN_WINDOW_EXPIRED", message: "changed wording" })
    )
  })

  it("400 RETURN_WINDOW_EXPIRED → ข้อความไทยเฉพาะ code และคืนค่าที่เลือกไว้", async () => {
    const result = await submit()
    expect(result.success).toBe(false)
    expect(result.error).toBe("เลยระยะเวลาที่ขอคืนสินค้าได้แล้ว")
    expect(result.values).toEqual({ "quantity:L1": "2", "reason:L1": "rr_damaged", "quantity:L2": "0" })
  })

  it("region ไม่ตั้ง return_window_days → ใช้ค่าเริ่มต้นแล้วส่งถึง backend (ไม่ปฏิเสธเอง)", async () => {
    await submit()
    expect(medusaFetch).toHaveBeenCalledWith(
      "/store/returns",
      expect.objectContaining({ order_id: "order_1", return_shipping: { option_id: "so_return" } })
    )
  })
})

// CORE-71 (spec 01 กฎข้อ 129, AC-170): location ของ return option ไม่มีของ → ข้อความติดต่อร้าน + ธง contactStore
describe("requestReturn เมื่อ location ไม่มีของ (CORE-71)", () => {
  const backendRejects = (code: string | null, message = "changed wording", status = 400) => {
    fetchMock.mockReset().mockImplementation(async (url: string) => {
      if (url.startsWith("/store/regions/")) return { region: { id: "reg_1", metadata: {} } }
      if (url === "/store/shipping-options") return { shipping_options: [{ id: "so_return" }] }
      throw new Error(`unexpected ${url}`)
    })
    medusaFetch.mockReset().mockRejectedValue(new MedusaApiError({ status, type: "invalid_data", code, message }))
  }

  beforeEach(() => {
    retrieveOrder.mockReset().mockResolvedValue(ORDER)
  })

  it("400 RETURN_ITEM_NOT_STOCKED → contactStore + ข้อความไทยไม่มี ลองใหม่ และคืนค่าที่เลือก", async () => {
    backendRejects("RETURN_ITEM_NOT_STOCKED")
    const result = await submit()
    expect(result).toMatchObject({
      success: false,
      contactStore: true,
      error: "ไม่สามารถสร้างคำขอคืนสินค้านี้ทางเว็บได้ กรุณาติดต่อร้าน",
    })
    expect(result.error).not.toContain("ลองใหม่")
    expect(result.values).toEqual({ "quantity:L1": "2", "reason:L1": "rr_damaged", "quantity:L2": "0" })
  })

  // CORE-76 (spec 01 กฎข้อ 134b, AC-175b): option ไม่มี stock location (CORE-55 `RETURN_NO_LOCATION_MESSAGE`) → ติดต่อร้านเช่นกัน
  it("400 RETURN_NO_LOCATION → contactStore + ข้อความไทยไม่มี ลองใหม่", async () => {
    backendRejects("RETURN_NO_LOCATION")
    const result = await submit()
    expect(result).toMatchObject({ success: false, contactStore: true, error: "ไม่สามารถสร้างคำขอคืนสินค้านี้ทางเว็บได้ กรุณาติดต่อร้าน" })
    expect(result.error).not.toContain("ลองใหม่")
  })

  it("error อื่น (รวมข้อความอังกฤษเดิมที่ไม่มี code) → ข้อความเดิม ไม่มี contactStore", async () => {
    backendRejects(null, "This item cannot be returned online")
    const result = await submit()
    expect(result.error).toBe("ส่งคำขอคืนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
    expect(result.contactStore).toBeFalsy()
  })
})

// SFUI-26h (spec 09 กฎ 96b, 102e): schema เดียวกับฟอร์ม `safeParse` ก่อนเรียก Medusa — ไม่ผ่าน → ไม่ดึง order/ไม่ POST
describe("requestReturn ตรวจ schema ก่อนเรียก Medusa (SFUI-26h)", () => {
  beforeEach(() => {
    retrieveOrder.mockReset().mockResolvedValue(ORDER)
    fetchMock.mockReset()
    medusaFetch.mockReset()
  })

  it("ทุกแถวจำนวน 0 → error ระดับฟอร์มข้อความเดิม + ค่าที่เลือก ไม่มี fieldErrors และไม่เรียก Medusa (อ่านแค่ return reason — CORE-N24)", async () => {
    fetchMock.mockResolvedValue({ return_reasons: [{ id: "rr_damaged" }] })
    const { requestReturn } = await import("@lib/data/returns")
    const form = new FormData()
    form.set("order_id", "order_1")
    form.set("quantity:L1", "0")
    form.set("reason:L1", "rr_damaged")
    const result = await requestReturn({ success: false, error: null }, form)
    expect(result).toEqual({
      success: false,
      error: "กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น",
      values: { "quantity:L1": "0", "reason:L1": "rr_damaged" },
    })
    expect(retrieveOrder).not.toHaveBeenCalled()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/store/return-reasons"])
    expect(medusaFetch).not.toHaveBeenCalled()
  })
})

// CORE-N24 (spec 01 กฎข้อ 204b, AC-575): server อ่าน `listReturnReasons()` (no-store) แล้วใช้ schema เดียวกับฟอร์ม
describe("requestReturn บังคับเหตุผลการคืน (CORE-N24)", () => {
  const REASON_MESSAGE = "กรุณาเลือกเหตุผลการคืน"
  const withReasons = (ids: string[] | Error) =>
    fetchMock.mockReset().mockImplementation(async (url: string, init: { cache?: string }) => {
      if (url === "/store/return-reasons") {
        expect(init.cache).toBe("no-store")
        if (ids instanceof Error) throw ids
        return { return_reasons: ids.map((id) => ({ id, value: id, label: id })) }
      }
      if (url.startsWith("/store/regions/")) return { region: { id: "reg_1", metadata: {} } }
      if (url === "/store/shipping-options") return { shipping_options: [{ id: "so_return" }] }
      throw new Error(`unexpected ${url}`)
    })
  const send = async (reason: string | null) => {
    const { requestReturn } = await import("@lib/data/returns")
    const form = new FormData()
    form.set("order_id", "order_1")
    form.set("quantity:L1", "1")
    if (reason !== null) form.set("reason:L1", reason)
    form.set("quantity:L2", "0")
    return requestReturn({ success: false, error: null }, form)
  }

  beforeEach(() => {
    retrieveOrder.mockReset().mockResolvedValue(ORDER)
    medusaFetch.mockReset().mockResolvedValue({})
  })

  it("ไม่เลือกเหตุผล → fieldErrors ของ reason:<id> ไม่มี error ระดับฟอร์ม และไม่ส่งไป Medusa", async () => {
    withReasons(["rr_damaged"])
    const result = await send("")
    expect(result).toEqual({
      success: false,
      error: null,
      fieldErrors: { "reason:L1": REASON_MESSAGE },
      values: { "quantity:L1": "1", "reason:L1": "", "quantity:L2": "0" },
    })
    expect(retrieveOrder).not.toHaveBeenCalled()
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("reason id ที่ไม่อยู่ในรายการ → error เดียวกัน ไม่ส่งไป Medusa", async () => {
    withReasons(["rr_damaged"])
    const result = await send("rr_deleted")
    expect(result.fieldErrors).toEqual({ "reason:L1": REASON_MESSAGE })
    expect(medusaFetch).not.toHaveBeenCalled()
  })

  it("reason ที่อยู่ในรายการ → ส่งไป Medusa พร้อม reason_id", async () => {
    withReasons(["rr_damaged"])
    const result = await send("rr_damaged")
    expect(result).toEqual({ success: true, error: null })
    expect(medusaFetch).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(medusaFetch.mock.calls[0][1])).toContain("rr_damaged")
  })

  it("ร้านไม่มี reason / อ่านไม่ได้ → ไม่บังคับ (พฤติกรรมเดิม — กฎ 204c)", async () => {
    withReasons([])
    expect((await send(null)).success).toBe(true)
    withReasons(new Error("down"))
    expect((await send(null)).success).toBe(true)
  })
})
