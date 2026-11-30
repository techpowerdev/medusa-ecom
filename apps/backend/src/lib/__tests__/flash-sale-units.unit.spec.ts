import { campaignUnitsInCart, flashSaleLockKey } from "../flash-sale-units"

// FS-3 (spec 03 กฎข้อ 9): units ต่อ campaign = ผลรวม quantity เต็มของ line ที่มี adjustment จาก promotion ของ campaign
describe("campaignUnitsInCart", () => {
  const campaignOf = { promo_a: "camp_a", promo_a2: "camp_a", promo_b: "camp_b" }

  it("returns nothing for a cart without adjustments", () => {
    expect(campaignUnitsInCart([{ quantity: 2, adjustments: [] }, { quantity: 1 }], campaignOf)).toEqual(
      []
    )
  })

  it("counts the full line quantity, not the discounted max_quantity", () => {
    expect(
      campaignUnitsInCart(
        [{ quantity: 3, adjustments: [{ promotion_id: "promo_a" }] }],
        campaignOf
      )
    ).toEqual([{ campaign_id: "camp_a", units: 3 }])
  })

  it("sums lines per campaign and sorts by campaign_id", () => {
    expect(
      campaignUnitsInCart(
        [
          { quantity: 2, adjustments: [{ promotion_id: "promo_b" }] },
          { quantity: 1, adjustments: [{ promotion_id: "promo_a" }] },
          { quantity: 4, adjustments: [{ promotion_id: "promo_a2" }] },
        ],
        campaignOf
      )
    ).toEqual([
      { campaign_id: "camp_a", units: 5 },
      { campaign_id: "camp_b", units: 2 },
    ])
  })

  it("counts a line once per campaign even with several adjustments of that campaign", () => {
    expect(
      campaignUnitsInCart(
        [
          {
            quantity: 2,
            adjustments: [{ promotion_id: "promo_a" }, { promotion_id: "promo_a2" }, { promotion_id: "promo_b" }],
          },
        ],
        campaignOf
      )
    ).toEqual([
      { campaign_id: "camp_a", units: 2 },
      { campaign_id: "camp_b", units: 2 },
    ])
  })

  it("ignores adjustments of promotions outside any known campaign and null entries", () => {
    expect(
      campaignUnitsInCart(
        [
          null,
          { quantity: 2, adjustments: [null, { promotion_id: "promo_x" }, { promotion_id: null }] },
        ],
        campaignOf
      )
    ).toEqual([])
  })

  it("accepts BigNumber-like quantities", () => {
    expect(
      campaignUnitsInCart(
        [{ quantity: { numeric: 2 } as unknown as number, adjustments: [{ promotion_id: "promo_b" }] }],
        campaignOf
      )
    ).toEqual([{ campaign_id: "camp_b", units: 2 }])
  })
})

// FS-30 (spec 03 กฎข้อ 36, AC-37): units = Σ allocation.units ของ line ที่ยังมี adjustment ของ campaign และ quantity ตรง
describe("campaignUnitsInCart with allocations", () => {
  const campaignOf = { promo_a: "camp_a", promo_b: "camp_b" }
  const alloc = (over: Record<string, unknown> = {}) => ({
    line_item_id: "item_1",
    campaign_id: "camp_a",
    quantity: 3,
    units: 1,
    ...over,
  })

  it("counts allocation units when the line still has the campaign adjustment and the quantity matches", () => {
    expect(
      campaignUnitsInCart(
        [{ id: "item_1", quantity: 3, adjustments: [{ promotion_id: "promo_a" }] }],
        campaignOf,
        [alloc()]
      )
    ).toEqual([{ campaign_id: "camp_a", units: 1 }])
  })

  it("falls back to the full quantity when there is no matching allocation or its quantity differs", () => {
    expect(
      campaignUnitsInCart(
        [
          { id: "item_1", quantity: 3, adjustments: [{ promotion_id: "promo_a" }] },
          { id: "item_2", quantity: 2, adjustments: [{ promotion_id: "promo_a" }] },
          { id: "item_3", quantity: 4, adjustments: [{ promotion_id: "promo_b" }] },
        ],
        campaignOf,
        [
          alloc({ quantity: 2 }),
          alloc({ line_item_id: "item_2", campaign_id: "camp_b", quantity: 2, units: 0 }),
          alloc({ line_item_id: "item_3", campaign_id: "camp_b", quantity: 4, units: 0 }),
        ]
      )
      // FS-39: item_3 ยังมี adjustment ของ camp_b แต่ units 0 → quantity เต็ม (เดิมนับ 0)
    ).toEqual([
      { campaign_id: "camp_a", units: 5 },
      { campaign_id: "camp_b", units: 4 },
    ])
  })

  // FS-39 (review #670 nit 1, ADR-038 Decision ข้อ 5): line ยังมี adjustment flash แต่ allocation units = 0 = ข้อมูลไม่ตรงกัน → quantity เต็ม
  it("a matching allocation with units 0 while the line still has the adjustment counts the full quantity", () => {
    expect(
      campaignUnitsInCart(
        [{ id: "item_1", quantity: 3, adjustments: [{ promotion_id: "promo_a" }] }],
        campaignOf,
        [alloc({ units: 0 })]
      )
    ).toEqual([{ campaign_id: "camp_a", units: 3 }])
  })

  it("ignores allocations of lines without an adjustment of that campaign", () => {
    expect(
      campaignUnitsInCart(
        [
          { id: "item_1", quantity: 1, adjustments: [{ promotion_id: "promo_a" }] },
          { id: "item_2", quantity: 1, adjustments: [] },
        ],
        campaignOf,
        [alloc({ quantity: 1, units: 1 }), alloc({ line_item_id: "item_2", quantity: 1, units: 1 }), alloc({ line_item_id: "item_x" })]
      )
    ).toEqual([{ campaign_id: "camp_a", units: 1 }])
  })

  it("a line in two campaigns uses the allocation of each campaign", () => {
    expect(
      campaignUnitsInCart(
        [{ id: "item_1", quantity: 3, adjustments: [{ promotion_id: "promo_a" }, { promotion_id: "promo_b" }] }],
        campaignOf,
        [alloc({ units: 1 }), alloc({ campaign_id: "camp_b", units: 1 })]
      )
    ).toEqual([
      { campaign_id: "camp_a", units: 1 },
      { campaign_id: "camp_b", units: 1 },
    ])
  })
})

describe("flashSaleLockKey", () => {
  it("namespaces the lock per (campaign_id, customer_id)", () => {
    expect(flashSaleLockKey("camp_a", "cus_1")).toEqual("flash_sale:customer:camp_a:cus_1")
  })
})
