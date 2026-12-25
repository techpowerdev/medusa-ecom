// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "@lib/forms/discount"
import { CATALOG_REVALIDATE_SECONDS } from "@lib/util/catalog-cache"
import type { PublicPromotionCode } from "@lib/util/public-promotion"

// CORE-N32 (spec 01 กฎข้อ 214, AC-647 + พฤติกรรมการ์ดของกฎข้อ 214b–d): data function อ่านรายการแบบ cache ของแคตตาล็อก
// และการ์ดใน `DiscountCode` (component จริง — mock แค่ server action/fetch)
const fetch = vi.fn()
vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  sdk: { client: { fetch: (...a: unknown[]) => fetch(...a) } },
}))
const applyPromotions = vi.fn()
vi.mock("@lib/data/cart", () => ({
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const pub = (code: string, over: Partial<PublicPromotionCode> = {}): PublicPromotionCode => ({
  code,
  type: "percentage",
  value: 10,
  currency_code: null,
  target: "items",
  allocation: "across",
  max_quantity: null,
  limited_items: false,
  ends_at: null,
  ...over,
})

describe("listPublicPromotionCodes (AC-647)", () => {
  beforeEach(() => fetch.mockReset())

  it("GET /store/promotion-codes ด้วย force-cache + revalidate ของแคตตาล็อก ไม่ส่ง JWT", async () => {
    fetch.mockResolvedValueOnce({ promotion_codes: [pub("PUB10")] })
    const { listPublicPromotionCodes } = await import("@lib/data/promotions")
    expect(await listPublicPromotionCodes()).toEqual([pub("PUB10")])
    expect(fetch).toHaveBeenCalledTimes(1)
    const [path, init] = fetch.mock.calls[0]
    expect(path).toBe("/store/promotion-codes")
    expect(init.cache).toBe("force-cache")
    expect(init.next.revalidate).toBe(CATALOG_REVALIDATE_SECONDS)
    expect(JSON.stringify(init.headers ?? {}).toLowerCase()).not.toContain("authorization")
  })

  it("fetch ล้ม → [] (ไม่บล็อกหน้า)", async () => {
    fetch.mockRejectedValueOnce(new Error("down"))
    const { listPublicPromotionCodes } = await import("@lib/data/promotions")
    expect(await listPublicPromotionCodes()).toEqual([])
  })

  it("body ผิดรูป → []", async () => {
    fetch.mockResolvedValueOnce({})
    const { listPublicPromotionCodes } = await import("@lib/data/promotions")
    expect(await listPublicPromotionCodes()).toEqual([])
  })
})

describe("DiscountCode การ์ดโค้ดสาธารณะ (กฎข้อ 214b–d)", () => {
  let container: HTMLDivElement
  let root: Root

  const cart = (codes: string[] = []) =>
    ({
      id: "cart_1",
      currency_code: "thb",
      promotions: codes.map((code, i) => ({
        id: `promo_${i}`,
        code,
        is_automatic: false,
        application_method: { type: "percentage", value: 10, currency_code: "thb" },
      })),
    }) as never

  // CORE-N35 (spec 01 กฎข้อ 217): การ์ดอยู่ใน Dialog `discount-dialog` (portal ที่ document.body) — render แล้วเปิด dialog ก่อนตรวจ
  const render = async (props: object) => {
    const { default: DiscountCode } = await import("@modules/checkout/components/discount-code")
    await act(async () => {
      root.render(createElement(DiscountCode, props as never))
    })
    await act(async () => {
      ;(document.querySelector('[data-testid="add-discount-button"]') as HTMLButtonElement).click()
    })
    expect(document.querySelector('[data-testid="discount-dialog"]')).not.toBeNull()
  }
  const all = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel))
  const card = (code: string) => document.querySelector<HTMLElement>(`[data-testid="public-promo-card"][data-code="${code}"]`)!
  const applyOf = (code: string) => card(code).querySelector<HTMLButtonElement>('[data-testid="public-promo-apply"]')!

  beforeEach(() => {
    vi.clearAllMocks()
    applyPromotions.mockReset()
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  it("publicCodes=[] → ไม่มี public-promo-list (AC-647)", async () => {
    await render({ cart: cart(), publicCodes: [] })
    expect(document.querySelector('[data-testid="public-promo-list"]')).toBeNull()
  })

  it("ไม่ส่ง publicCodes → ไม่มี public-promo-list", async () => {
    await render({ cart: cart() })
    expect(document.querySelector('[data-testid="public-promo-list"]')).toBeNull()
  })

  it("การ์ดของ fixed สกุลอื่นถูกตัด; หัวข้อ + code/headline/detail ต่อการ์ด", async () => {
    await render({
      cart: cart(),
      publicCodes: [
        pub("PUB10", { limited_items: true }),
        pub("USD5", { type: "fixed", value: 5, currency_code: "usd", target: "order" }),
      ],
    })
    const list = document.querySelector('[data-testid="public-promo-list"]')!
    // CORE-N35 (กฎข้อ 217c): หัวข้อเปลี่ยนจาก "โค้ดส่วนลดที่ใช้ได้" เป็น "เลือกโค้ดของร้าน"
    expect(list.textContent).toContain("เลือกโค้ดของร้าน")
    expect(all('[data-testid="public-promo-card"]').map((c) => c.dataset.code)).toEqual(["PUB10"])
    expect(card("PUB10").querySelector('[data-testid="public-promo-code"]')!.textContent).toBe("PUB10")
    expect(card("PUB10").querySelector('[data-testid="public-promo-headline"]')!.textContent).toBe("ลด 10%")
    expect(all('[data-testid="public-promo-detail"]').map((d) => d.textContent)).toEqual(["เฉพาะสินค้าที่ร่วมรายการ"])
    expect(applyOf("PUB10").textContent).toBe("ใช้โค้ด")
    expect(applyOf("PUB10").disabled).toBe(false)
  })

  it("โค้ดที่อยู่ใน cart แล้ว (ไม่สนตัวพิมพ์) → ปุ่ม ใช้แล้ว disabled", async () => {
    await render({ cart: cart(["pub10"]), publicCodes: [pub("PUB10"), pub("OTHER")] })
    expect(applyOf("PUB10").textContent).toBe("ใช้แล้ว")
    expect(applyOf("PUB10").disabled).toBe(true)
    expect(applyOf("OTHER").disabled).toBe(false)
  })

  it("กดใช้โค้ด → ส่งชุดเดิม + code; ระหว่างส่งปุ่มทุกใบ + ฟอร์ม disabled, ปุ่มที่กด aria-busy; คลิกซ้ำไม่ส่งซ้ำ", async () => {
    let resolve!: (v: unknown) => void
    applyPromotions.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    await render({ cart: cart(["SAVE5"]), publicCodes: [pub("PUB10"), pub("OTHER")] })
    await act(async () => {
      applyOf("PUB10").click()
    })
    await act(async () => {
      applyOf("PUB10").click()
      applyOf("OTHER").click()
    })
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE5", "PUB10"])
    expect(applyOf("PUB10").disabled).toBe(true)
    expect(applyOf("PUB10").getAttribute("aria-busy")).toBe("true")
    expect(applyOf("OTHER").disabled).toBe(true)
    expect(applyOf("OTHER").getAttribute("aria-busy")).toBeNull()
    expect((document.querySelector('[data-testid="discount-apply-button"]') as HTMLButtonElement).disabled).toBe(true)
    expect((document.querySelector('[data-testid="remove-discount-button"]') as HTMLButtonElement).disabled).toBe(true)
    await act(async () => resolve({ ok: true, codes: ["SAVE5", "PUB10"] }))
    // CORE-N35 (กฎข้อ 217f): สำเร็จ → dialog ปิด; เปิดอีกครั้งแล้วการ์ดอื่นกดได้
    expect(document.querySelector('[data-testid="discount-dialog"]')).toBeNull()
    await act(async () => {
      ;(document.querySelector('[data-testid="add-discount-button"]') as HTMLButtonElement).click()
    })
    expect(applyOf("OTHER").disabled).toBe(false)
    expect(document.querySelector('[data-testid="public-promo-error"]')).toBeNull()
  })

  it("Medusa ไม่ใส่โค้ด → public-promo-error ใต้การ์ดนั้น = PROMOTION_NOT_APPLICABLE", async () => {
    applyPromotions.mockResolvedValueOnce({ ok: true, codes: [] })
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")] })
    await act(async () => {
      applyOf("OTHER").click()
    })
    await vi.waitFor(() => expect(card("OTHER").querySelector('[data-testid="public-promo-error"]')).not.toBeNull())
    expect(card("OTHER").querySelector('[data-testid="public-promo-error"]')!.textContent).toBe(PROMOTION_NOT_APPLICABLE)
    expect(card("PUB10").querySelector('[data-testid="public-promo-error"]')).toBeNull()
    expect(document.querySelector('[data-testid="promotion-error"]')).toBeNull()
  })

  it("action ล้ม → PROMOTION_FAILED ใต้การ์ด; กดการ์ดอื่น → error เดิมหาย", async () => {
    applyPromotions.mockResolvedValueOnce({ error: "failed" })
    await render({ cart: cart(), publicCodes: [pub("PUB10"), pub("OTHER")] })
    await act(async () => {
      applyOf("PUB10").click()
    })
    await vi.waitFor(() => expect(card("PUB10").querySelector('[data-testid="public-promo-error"]')?.textContent).toBe(PROMOTION_FAILED))
    let resolve!: (v: unknown) => void
    applyPromotions.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    await act(async () => {
      applyOf("OTHER").click()
    })
    expect(document.querySelector('[data-testid="public-promo-error"]')).toBeNull()
    await act(async () => resolve({ ok: true, codes: ["OTHER"] }))
  })
})
