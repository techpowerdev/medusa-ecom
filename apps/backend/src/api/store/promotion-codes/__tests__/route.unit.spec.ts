import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { GET } from "../route"
import { PUBLIC_PROMOTION_FILTERS, PUBLIC_PROMOTION_SCAN_LIMIT } from "../../../../lib/public-promotion"

// CORE-N29 (spec 01 กฎข้อ 210a/d, AC-642 (1)): query.graph ≤ 2 ครั้งต่อ request ไม่ขึ้นกับจำนวน promotion
const row = (code: string, ends_at: string | null = null, over: Record<string, unknown> = {}) => ({
  code,
  type: "standard",
  is_automatic: false,
  metadata: { storefront_public: true },
  limit: null,
  used: 0,
  rules: [],
  application_method: {
    type: "percentage",
    value: 10,
    currency_code: null,
    target_type: "items",
    allocation: "across",
    max_quantity: null,
    target_rules: [],
  },
  campaign: ends_at ? { starts_at: null, ends_at, budget: null } : null,
  group_buy_group: null,
  group_buy_campaign: null,
  ...over,
})

const call = async (graph: jest.Mock) => {
  const logger = { warn: jest.fn() }
  const res = { json: jest.fn() }
  const resolve = (key: string) => (key === ContainerRegistrationKeys.LOGGER ? logger : { graph })
  await GET({ scope: { resolve } } as never, res as never)
  return { body: res.json.mock.calls[0]?.[0], logger }
}

const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString()

describe("GET /store/promotion-codes — queries", () => {
  it("300 แถว (GB-* 250) → ≤ 2 query, ≤ 20 ตัว เรียง ends_at (null ท้าย) แล้ว code", async () => {
    const rows = [
      ...Array.from({ length: 250 }, (_, i) => row(`GB-tok${i}`, null, { group_buy_group: { id: `gbgrp_${i}` } })),
      ...Array.from({ length: 45 }, (_, i) => row(`ZZ${String(i).padStart(2, "0")}`)),
      row("LATER", inHours(5)),
      row("SOON", inHours(1)),
      row("AFF1"),
      row("NOFLAG", null, { metadata: null }),
      row("ENDED", inHours(-1)),
    ]
    const graph = jest.fn(async ({ entity }: { entity: string }) =>
      entity === "promotion" ? { data: rows } : { data: [{ code: "aff1" }] }
    )
    const { body, logger } = await call(graph)

    expect(graph).toHaveBeenCalledTimes(2)
    const [first, second] = graph.mock.calls.map(([a]) => a as Record<string, any>)
    expect(first.entity).toBe("promotion")
    expect(first.filters).toBe(PUBLIC_PROMOTION_FILTERS)
    expect(first.pagination.take).toBeLessThanOrEqual(200)
    expect(first.pagination.order).toEqual({ created_at: "DESC" })
    expect(second.entity).toBe("affiliate")
    // รายการ code ที่เหลือ ทั้งตัวเดิมและตัวพิมพ์เล็ก
    expect(second.filters.code).toEqual(expect.arrayContaining(["AFF1", "aff1", "SOON", "soon"]))
    expect(second.filters.code).not.toContain("GB-tok0")

    const codes = body.promotion_codes.map((c: { code: string }) => c.code)
    expect(codes).toHaveLength(20)
    expect(codes.slice(0, 4)).toEqual(["SOON", "LATER", "ZZ00", "ZZ01"])
    expect(codes).not.toContain("AFF1")
    expect(codes.some((c: string) => c.startsWith("GB-"))).toBe(false)
    // อ่านได้ครบ 300 ≥ เพดาน → warn ครั้งเดียว ไม่มี code ใน log
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(String(logger.warn.mock.calls[0][0])).not.toMatch(/GB-|ZZ|SOON/)
  })

  it("ไม่มีผลผ่าน (a) → ไม่ query affiliate, รายการว่าง, ไม่ warn", async () => {
    const graph = jest.fn(async () => ({ data: [row("GB-x"), row("NOFLAG", null, { metadata: {} })] }))
    const { body, logger } = await call(graph)
    expect(graph).toHaveBeenCalledTimes(1)
    expect(body).toEqual({ promotion_codes: [] })
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it("map เป็นรูปสาธารณะ: value จาก raw_value, currency เฉพาะ fixed, limited_items จาก target_rules", async () => {
    const endsAt = inHours(2)
    const graph = jest.fn(async ({ entity }: { entity: string }) =>
      entity === "promotion"
        ? {
            data: [
              row("FIX", endsAt, {
                application_method: {
                  type: "fixed",
                  value: 100.1,
                  raw_value: { value: "100.10", precision: 20 },
                  currency_code: "thb",
                  target_type: "items",
                  allocation: "each",
                  max_quantity: 2,
                  target_rules: [{ attribute: "items.product.id" }],
                },
              }),
              row("PCT", null, {
                application_method: { ...row("x").application_method, currency_code: "thb" },
              }),
            ],
          }
        : entity === "region"
          ? { data: [{ currency_code: "thb" }] }
          : { data: [] }
    )
    const { body } = await call(graph)
    expect(body.promotion_codes).toEqual([
      {
        code: "FIX",
        type: "fixed",
        value: 100.1,
        currency_code: "thb",
        target: "items",
        allocation: "each",
        max_quantity: 2,
        limited_items: true,
        ends_at: endsAt,
      },
      {
        code: "PCT",
        type: "percentage",
        value: 10,
        currency_code: null,
        target: "items",
        allocation: "across",
        max_quantity: null,
        limited_items: false,
        ends_at: null,
      },
    ])
  })

  // CORE-N41 (กฎข้อ 223, AC-684): rule context ตัดในรอบแรก; สกุลเงินเทียบกับ region (query ที่ 3 เฉพาะเมื่อมี currency_code)
  it("rule region/country/sales channel/currency และสกุลเงินที่ไม่ใช่ของ region → ไม่แสดง; query ≤ 3", async () => {
    const fixed = (code: string, currency_code: string) =>
      row(code, null, { application_method: { ...row("x").application_method, type: "fixed", currency_code } })
    const rows = [
      row("PUB"),
      row("REGION", null, { rules: [{ attribute: "region.id" }] }),
      row("COUNTRY", null, { rules: [{ attribute: "shipping_address.country_code" }] }),
      row("CHANNEL", null, { rules: [{ attribute: "sales_channel_id" }] }),
      row("CURRULE", null, { rules: [{ attribute: "currency_code" }] }),
      fixed("FIXTHB", "thb"),
      fixed("FIXUSD", "usd"),
    ]
    const graph = jest.fn(async ({ entity }: { entity: string }) =>
      entity === "promotion"
        ? { data: rows }
        : entity === "region"
          ? { data: [{ currency_code: "thb" }, { currency_code: "thb" }] }
          : { data: [] }
    )
    const { body } = await call(graph)
    expect(body.promotion_codes.map((c: { code: string }) => c.code)).toEqual(["FIXTHB", "PUB"])
    expect(graph.mock.calls.map(([a]) => (a as { entity: string }).entity).sort()).toEqual([
      "affiliate",
      "promotion",
      "region",
    ])
    // affiliate ไม่ได้ code ที่ตัดด้วย rule context ในรอบแรก
    const affiliate = graph.mock.calls.find(([a]) => (a as { entity: string }).entity === "affiliate")![0] as unknown as {
      filters: { code: string[] }
    }
    expect(affiliate.filters.code).not.toContain("REGION")
  })

  it("ไม่มี candidate ที่มี currency_code → ไม่ query region", async () => {
    const graph = jest.fn(async ({ entity }: { entity: string }) =>
      entity === "promotion" ? { data: [row("PUB")] } : { data: [] }
    )
    await call(graph)
    expect(graph.mock.calls.map(([a]) => (a as { entity: string }).entity)).not.toContain("region")
  })

  it("อ่านน้อยกว่าเพดาน → ไม่ warn", async () => {
    const graph = jest.fn(async ({ entity }: { entity: string }) =>
      entity === "promotion"
        ? { data: Array.from({ length: PUBLIC_PROMOTION_SCAN_LIMIT - 1 }, (_, i) => row(`C${i}`)) }
        : { data: [] }
    )
    const { logger } = await call(graph)
    expect(logger.warn).not.toHaveBeenCalled()
  })
})
