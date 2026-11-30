import { BigNumber, ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { FLASH_SALE_MODULE } from "../../../modules/flash_sale"
import { type FlashCartLike, eligibleItemsView, flashEligibleItemsContext } from "../flash-sale-allocation"

// FS-31 (spec 03 กฎข้อ 35, ADR-038 ทาง A): "มุมมองหน่วยที่มีสิทธิ์" ที่ setPromotionContext คืนให้ Medusa คำนวณส่วนลด
describe("eligibleItemsView", () => {
  const item = (over: Record<string, unknown> = {}) => ({
    id: "item_a",
    quantity: 3,
    subtotal: 3000,
    original_total: 3210,
    variant_id: "variant_a",
    is_discountable: true,
    adjustments: [{ id: "adj_1", code: "FLASH" }],
    product: { id: "prod_a" },
    ...over,
  })

  it("no line needs a view → undefined (Medusa keeps its own context)", () => {
    expect(eligibleItemsView([item()], [{ line_item_id: "item_a", units: 3, max_quantity: null }])).toBeUndefined()
    expect(eligibleItemsView([item()], [])).toBeUndefined()
  })

  it("k < quantity → quantity k and per-unit subtotal/original_total × k, everything else kept", () => {
    const view = eligibleItemsView([item()], [{ line_item_id: "item_a", units: 1, max_quantity: null }])!
    expect(view).toHaveLength(1)
    const { subtotal, original_total, ...rest } = view[0] as Record<string, unknown>
    expect(rest).toEqual(
      expect.objectContaining({
        id: "item_a",
        quantity: 1,
        variant_id: "variant_a",
        is_discountable: true,
        adjustments: [{ id: "adj_1", code: "FLASH" }],
        product: { id: "prod_a" },
      })
    )
    expect(MathBN.eq(subtotal as number, 1000)).toBe(true)
    expect(MathBN.eq(original_total as number, 1070)).toBe(true)
  })

  it("uses exact decimal math (no float drift) and BigNumber-like inputs", () => {
    const view = eligibleItemsView(
      [item({ quantity: { numeric: 3 }, subtotal: { numeric: 100.1 }, original_total: "300.3" })],
      [{ line_item_id: "item_a", units: 2, max_quantity: null }]
    )!
    expect(MathBN.convert(view[0].subtotal as number).toString()).toBe(MathBN.mult(MathBN.div(100.1, 3), 2).toString())
    expect(MathBN.eq(view[0].original_total as number, 200.2)).toBe(true)
  })

  // FS-39 (review #671 nit 1): BigNumber/raw ส่งเข้า MathBN ตรงๆ ไม่ผ่าน `.numeric` (JS number)
  it("passes BigNumber and raw values to MathBN as is (no JS number precision loss)", () => {
    const precise = "1000000000000000.01"
    const [view] = eligibleItemsView(
      [item({ quantity: 2, subtotal: new BigNumber(precise), original_total: { value: precise, precision: 20 } })],
      [{ line_item_id: "item_a", units: 1, max_quantity: null }]
    )!
    const expected = MathBN.div(precise, 2).toString()
    expect(MathBN.convert(view.subtotal as number).toString()).toBe(expected)
    expect(MathBN.convert(view.original_total as number).toString()).toBe(expected)
  })

  it("k = 0 → subtotal and original_total 0 (Medusa skips the item)", () => {
    const [view] = eligibleItemsView([item()], [{ line_item_id: "item_a", units: 0, max_quantity: null }])!
    expect(view.quantity).toBe(0)
    expect(MathBN.eq(view.subtotal as number, 0)).toBe(true)
    expect(MathBN.eq(view.original_total as number, 0)).toBe(true)
  })

  it("k = max_quantity < quantity → no view (Medusa already discounts max_quantity units)", () => {
    expect(eligibleItemsView([item()], [{ line_item_id: "item_a", units: 1, max_quantity: 1 }])).toBeUndefined()
    expect(eligibleItemsView([item()], [{ line_item_id: "item_a", units: 1, max_quantity: 2 }])).toHaveLength(1)
  })

  it("returns every line (hook items replace the whole context items) — non-member lines unchanged", () => {
    const other = item({ id: "item_b", variant_id: "variant_b", adjustments: [{ id: "adj_2", code: "OTHER" }] })
    const view = eligibleItemsView([item(), other], [{ line_item_id: "item_a", units: 1, max_quantity: null }])!
    expect(view.map((i) => i.id)).toEqual(["item_a", "item_b"])
    expect(view[1]).toBe(other)
  })
})

describe("flashEligibleItemsContext", () => {
  const cart = {
    id: "cart_1",
    customer_id: "cus_1",
    customer: { id: "cus_1" },
    items: [
      {
        id: "item_a",
        created_at: "2026-11-30T00:00:00.000Z",
        quantity: 3,
        subtotal: 3000,
        original_total: 3000,
        variant_id: "variant_a",
        adjustments: [],
      },
      {
        id: "item_b",
        created_at: "2026-11-30T00:00:01.000Z",
        quantity: 1,
        subtotal: 500,
        original_total: 500,
        variant_id: "variant_b",
        adjustments: [],
      },
    ],
  }
  const exclusivity = { exclusivity: { code_applied: "false" } }

  function setup({
    configs = [{ campaign_id: "camp_flash", per_customer_limit: 2, total_cap: null, units_sold: 0 }],
    usages = [{ campaign_id: "camp_flash", customer_id: "cus_1", units: 1 }],
    previous = [{ line_item_id: "old", variant_id: null, campaign_id: "camp_flash", quantity: 1, units: 1 }],
    active = [{ id: "promo_flash", campaign_id: "camp_flash" }, { id: "promo_auto", campaign_id: null }],
  }: { configs?: unknown[]; usages?: unknown[]; previous?: unknown[]; active?: unknown[] } = {}) {
    const calls = { computeActions: [] as unknown[][], replace: [] as unknown[][], listActive: [] as unknown[][] }
    const flashSale = {
      listFlashSaleConfigs: async (filters: { campaign_id?: string[] }) =>
        filters.campaign_id
          ? configs.filter((c) => filters.campaign_id!.includes((c as { campaign_id: string }).campaign_id))
          : configs,
      listFlashSaleUsages: async () => usages,
      // FS-36: allocation ที่ cart ถืออยู่ (ชุดเดียวกับที่ replace จะคืน)
      listFlashSaleCartAllocations: async () => previous.slice(0, 1),
      replaceCartAllocations: async (...args: unknown[]) => {
        calls.replace.push(args)
        return previous
      },
    }
    const promotion = {
      // FS-39: กรองตาม `campaign.id` (array = IN) แบบที่ Promotion module ทำฝั่ง DB
      listActivePromotions: async (...args: unknown[]) => {
        calls.listActive.push(args)
        const ids = (args[0] as { campaign?: { id?: string[] } }).campaign?.id
        return (active as { campaign_id: string | null }[]).filter((p) => !ids || (p.campaign_id && ids.includes(p.campaign_id)))
      },
      computeActions: async (...args: unknown[]) => {
        calls.computeActions.push(args)
        return [
          { action: "addItemAdjustment", item_id: "item_a", amount: 600, code: "FLASH" },
          { action: "addItemAdjustment", item_id: "item_b", amount: 50, code: "PLAIN" },
          { action: "removeItemAdjustment", item_id: "item_a", adjustment_id: "adj_old", code: "FLASH" },
        ]
      },
    }
    const query = {
      graph: async () => ({
        data: [
          { code: "FLASH", campaign_id: "camp_flash", application_method: { max_quantity: 10 } },
          { code: "PLAIN", campaign_id: "camp_plain", application_method: { max_quantity: null } },
        ],
      }),
    }
    const deps: Record<string, unknown> = {
      [FLASH_SALE_MODULE]: flashSale,
      [Modules.PROMOTION]: promotion,
      [ContainerRegistrationKeys.QUERY]: query,
    }
    const container = { resolve: (key: string) => deps[key] } as unknown as MedusaContainer
    return { container, calls, previous }
  }

  it("a code on the cart (exclusivity true) → no dry run, allocations cleared, no items", async () => {
    const { container, calls, previous } = setup()
    const result = await flashEligibleItemsContext(container, {
      cart,
      codes: ["SAVE10"],
      context: { exclusivity: { code_applied: "true" } },
    })
    expect(result).toEqual({ items: undefined, previous })
    expect(calls.computeActions).toHaveLength(0)
    expect(calls.replace).toEqual([["cart_1", []]])
  })

  it("no customer / no items / no active flash campaign → no dry run, allocations cleared", async () => {
    const cases: [FlashCartLike, Parameters<typeof setup>[0]][] = [
      [{ ...cart, customer_id: null, customer: null }, {}],
      [{ ...cart, items: [] }, {}],
      // FS-36 (กฎข้อ 41a): มี config แต่ campaign ไม่ active / campaign active ที่ไม่มี config
      [cart, { active: [] }],
      [cart, { active: [{ id: "promo_auto", campaign_id: null }] }],
      [cart, { configs: [] }],
    ]
    for (const [c, options] of cases) {
      const { container, calls } = setup(options)
      expect((await flashEligibleItemsContext(container, { cart: c, codes: [], context: exclusivity })).items).toBeUndefined()
      expect(calls.computeActions).toHaveLength(0)
      expect(calls.replace).toEqual([["cart_1", []]])
    }
  })

  // FS-39 (review #673 nit 1): ไม่ดึง automatic promotion ทั้งหมด — กรอง campaign ที่มี config ฝั่ง DB และ take 1
  it("asks the Promotion module for one active automatic promotion of a flash-configured campaign only", async () => {
    const { container, calls } = setup({
      configs: [
        { campaign_id: "camp_flash", per_customer_limit: 2, total_cap: null, units_sold: 0 },
        { campaign_id: "camp_old", per_customer_limit: 1, total_cap: null, units_sold: 0 },
      ],
    })
    await flashEligibleItemsContext(container, { cart, codes: ["FLASH"], context: exclusivity })
    expect(calls.listActive).toEqual([
      [
        { is_automatic: true, campaign: { id: ["camp_flash", "camp_old"] } },
        expect.objectContaining({ take: 1 }),
      ],
    ])
    expect(calls.computeActions).toHaveLength(1)
  })

  it("FS-36 (กฎข้อ 41c): skip path with no allocation held → no replace (no DELETE/INSERT), previous empty", async () => {
    for (const options of [{ active: [] }, {}]) {
      const { container, calls } = setup({ ...options, previous: [] })
      const context = "active" in options ? exclusivity : { exclusivity: { code_applied: "true" } }
      expect(await flashEligibleItemsContext(container, { cart, codes: [], context })).toEqual({ items: undefined, previous: [] })
      expect(calls.computeActions).toHaveLength(0)
      expect(calls.replace).toHaveLength(0)
    }
  })

  it("dry run once with the merged context; records allocations of flash members only; returns the view", async () => {
    const { container, calls, previous } = setup()
    const result = await flashEligibleItemsContext(container, { cart, codes: ["FLASH"], context: exclusivity })

    expect(calls.computeActions).toEqual([[["FLASH"], { ...cart, ...exclusivity }]])
    expect(calls.replace).toEqual([
      ["cart_1", [{ line_item_id: "item_a", variant_id: "variant_a", campaign_id: "camp_flash", quantity: 3, units: 1 }]],
    ])
    expect(result.previous).toBe(previous)
    expect(result.items!.map((i) => [i.id, i.quantity])).toEqual([
      ["item_a", 1],
      ["item_b", 1],
    ])
    expect(result.items![1]).toBe(cart.items[1])
  })

  it("full allowance → allocations recorded but no items override", async () => {
    const { container, calls } = setup({ usages: [], configs: [{ campaign_id: "camp_flash", per_customer_limit: 3 }] })
    const result = await flashEligibleItemsContext(container, { cart, codes: [], context: exclusivity })
    expect(result.items).toBeUndefined()
    expect(calls.replace[0][1]).toEqual([
      { line_item_id: "item_a", variant_id: "variant_a", campaign_id: "camp_flash", quantity: 3, units: 3 },
    ])
  })
})
