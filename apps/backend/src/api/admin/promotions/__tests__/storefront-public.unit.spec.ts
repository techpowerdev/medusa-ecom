import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import middlewares from "../../../middlewares"
import { guardTemplateStatus } from "../group-buy-lock"
import { rejectFixedShippingDiscount } from "../fixed-tax-inclusive"
import {
  STOREFRONT_PUBLIC_MESSAGES,
  guardStorefrontPublic,
  guardStorefrontPublicRulesBatch,
} from "../storefront-public"

// CORE-N30 (spec 01 กฎข้อ 211, AC-643 (10), ADR-056): guard ด้วย mock query — พฤติกรรมจริงพิสูจน์ใน core-n30-storefront-public-guard.spec.ts
const REASONS = [
  "not_flagged",
  "automatic",
  "buyget",
  "group_buy",
  "customer_specific",
  "context_specific",
  "affiliate",
  "fixed_shipping",
  "code_format",
]

const EXISTING = {
  id: "promo_1",
  code: "SAVE10",
  type: "standard",
  is_automatic: false,
  metadata: { note: "x" },
  rules: [],
  application_method: { type: "percentage", target_type: "items" },
  group_buy_group: null,
  group_buy_campaign: null,
}

function setup(
  body: unknown,
  opts: { id?: string; existing?: Record<string, unknown>; affiliates?: string[]; regions?: string[] } = {}
) {
  const graph = jest.fn(async ({ entity }: { entity: string }) =>
    entity === "affiliate"
      ? { data: (opts.affiliates ?? []).map((code) => ({ code })) }
      : entity === "region"
        ? { data: (opts.regions ?? ["thb"]).map((currency_code) => ({ currency_code })) }
        : { data: [opts.existing ?? EXISTING] }
  )
  const services: Record<string, unknown> = { [ContainerRegistrationKeys.QUERY]: { graph } }
  const req = {
    params: opts.id === undefined ? { id: "promo_1" } : opts.id ? { id: opts.id } : {},
    body,
    validatedBody: body,
    scope: { resolve: (key: string) => services[key] },
  } as any
  const next = jest.fn()
  return { req, next, graph }
}

const entities = (graph: jest.Mock) => graph.mock.calls.map(([arg]: any) => arg.entity)

describe("STOREFRONT_PUBLIC_MESSAGES (AC-643 (10))", () => {
  it("มีข้อความครบทุกเหตุผลของกฎข้อ 209 และทุกข้อความมีอักษรไทยและละติน", () => {
    expect(Object.keys(STOREFRONT_PUBLIC_MESSAGES).sort()).toEqual([...REASONS].sort())
    for (const message of Object.values(STOREFRONT_PUBLIC_MESSAGES)) {
      expect(message).toMatch(/[฀-๿]/)
      expect(message).toMatch(/[A-Za-z]/)
    }
  })
})

// CORE-N48 (review #1158): ถ้อยคำ context_specific อธิบายตัว allow-list (กฎ 227a)
it("ข้อความ context_specific อธิบายเงื่อนไขนอกเหนือจากสินค้า/ยอดสั่งซื้อ/วิธีจัดส่ง", () => {
  expect(STOREFRONT_PUBLIC_MESSAGES.context_specific).toBe(
    "โค้ดที่มีเงื่อนไขนอกเหนือจากสินค้า ยอดสั่งซื้อ หรือวิธีจัดส่ง (เช่น ภูมิภาค ประเทศ ที่อยู่ ช่องทางการขาย สกุลเงิน) แสดงต่อสาธารณะไม่ได้ / Codes with conditions other than products, order amount or shipping method (such as region, country, address, sales channel or currency) cannot be shown publicly"
  )
})

describe("guardStorefrontPublic", () => {
  it.each([
    [{ metadata: { storefront_public: false } }],
    [{ metadata: { storefront_public: "true" } }],
    [{ metadata: null }],
    [{ code: "AFF1" }],
    [undefined],
  ])("ค่าผลของธงไม่ใช่ true (%p) → next() โดยไม่ query affiliate", async (body) => {
    const { req, next, graph } = setup(body, { existing: { ...EXISTING, is_automatic: true } })
    await guardStorefrontPublic(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(entities(graph)).not.toContain("affiliate")
  })

  it("ปิดธงของโค้ดที่เปิดไว้ได้เสมอ", async () => {
    const { req, next } = setup(
      { metadata: { storefront_public: false } },
      { existing: { ...EXISTING, is_automatic: true, metadata: { storefront_public: true } } }
    )
    await guardStorefrontPublic(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("เปิดธงของ percentage ปกติ → next(); promotion + affiliate รวม 2 query", async () => {
    const { req, next, graph } = setup({ metadata: { storefront_public: true } })
    await guardStorefrontPublic(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(entities(graph)).toEqual(["promotion", "affiliate"])
    expect(graph.mock.calls[1][0]).toEqual(
      expect.objectContaining({ filters: { code: ["SAVE10", "save10"] } })
    )
  })

  it.each([
    ["automatic", { ...EXISTING, is_automatic: true }],
    ["buyget", { ...EXISTING, type: "buyget" }],
    ["group_buy", { ...EXISTING, code: "GBT-abc", group_buy_campaign: { id: "gbc_1" } }],
    ["customer_specific", { ...EXISTING, rules: [{ attribute: "customer.groups.id" }] }],
    ["context_specific", { ...EXISTING, rules: [{ attribute: "region.id" }] }],
    ["context_specific", { ...EXISTING, rules: [{ attribute: "sales_channel_id" }] }],
    ["fixed_shipping", { ...EXISTING, application_method: { type: "fixed", target_type: "shipping_methods" } }],
    ["code_format", { ...EXISTING, code: "SAVE 10" }],
  ])("ค่าเดิมทำให้ helper คืน %s → 400 ข้อความของเหตุผลนั้น", async (reason, existing) => {
    const { req, next } = setup({ metadata: { storefront_public: true } }, { existing })
    await expect(guardStorefrontPublic(req, {} as any, next)).rejects.toMatchObject({
      type: "not_allowed",
      message: STOREFRONT_PUBLIC_MESSAGES[reason as keyof typeof STOREFRONT_PUBLIC_MESSAGES],
    })
    expect(next).not.toHaveBeenCalled()
  })

  it("code ตรง affiliate (ไม่สนตัวพิมพ์) → 400 affiliate", async () => {
    const { req, next } = setup({ metadata: { storefront_public: true }, code: "AFF1" }, { affiliates: ["aff1"] })
    await expect(guardStorefrontPublic(req, {} as any, next)).rejects.toMatchObject({
      message: STOREFRONT_PUBLIC_MESSAGES.affiliate,
    })
  })

  it("ธงเปิดไว้แล้ว (ค่าเดิม) แก้ code เป็นค่าที่ตรง affiliate → 400", async () => {
    const { req, next } = setup(
      { code: "AFF1" },
      { existing: { ...EXISTING, metadata: { storefront_public: true } }, affiliates: ["aff1"] }
    )
    await expect(guardStorefrontPublic(req, {} as any, next)).rejects.toMatchObject({
      message: STOREFRONT_PUBLIC_MESSAGES.affiliate,
    })
  })

  it("ค่าใน body มาก่อนค่าเดิม (field ต่อ field)", async () => {
    const { req, next } = setup(
      { metadata: { storefront_public: true }, is_automatic: false, application_method: { type: "percentage" } },
      {
        existing: {
          ...EXISTING,
          is_automatic: true,
          application_method: { type: "fixed", target_type: "shipping_methods" },
        },
      }
    )
    await guardStorefrontPublic(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("create: ใช้ rules ของ body และไม่ query promotion", async () => {
    const { req, next, graph } = setup(
      {
        code: "NEWPUB",
        type: "standard",
        metadata: { storefront_public: true },
        application_method: { type: "percentage", target_type: "items" },
        rules: [{ attribute: "customer.groups.id", operator: "in", values: ["cg_1"] }],
      },
      { id: "" }
    )
    await expect(guardStorefrontPublic(req, {} as any, next)).rejects.toMatchObject({
      message: STOREFRONT_PUBLIC_MESSAGES.customer_specific,
    })
    expect(entities(graph)).not.toContain("promotion")
  })
})

// CORE-N41 (กฎข้อ 223, AC-684): สกุลเงินของ application_method ต้องเป็นของ region ในร้าน — query region เฉพาะเมื่อมี currency_code
describe("guardStorefrontPublic — สกุลเงิน (กฎข้อ 223c)", () => {
  const fixed = (currency_code: string) => ({
    ...EXISTING,
    application_method: { type: "fixed", target_type: "order", currency_code },
  })

  it("fixed USD ร้านมีแค่ THB → 400 context_specific; query promotion + affiliate + region", async () => {
    const { req, next, graph } = setup({ metadata: { storefront_public: true } }, { existing: fixed("usd") })
    await expect(guardStorefrontPublic(req, {} as any, next)).rejects.toMatchObject({
      type: "not_allowed",
      message: STOREFRONT_PUBLIC_MESSAGES.context_specific,
    })
    expect(entities(graph).sort()).toEqual(["affiliate", "promotion", "region"])
  })

  it("fixed THB → next()", async () => {
    const { req, next } = setup({ metadata: { storefront_public: true } }, { existing: fixed("thb") })
    await guardStorefrontPublic(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("currency_code ของ body มาก่อนค่าเดิม", async () => {
    const { req, next } = setup(
      { metadata: { storefront_public: true }, application_method: { currency_code: "usd" } },
      { existing: fixed("thb") }
    )
    await expect(guardStorefrontPublic(req, {} as any, next)).rejects.toMatchObject({
      message: STOREFRONT_PUBLIC_MESSAGES.context_specific,
    })
  })

  it("ไม่มี currency_code → ไม่ query region", async () => {
    const { req, next, graph } = setup({ metadata: { storefront_public: true } })
    await guardStorefrontPublic(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(entities(graph)).not.toContain("region")
  })
})

describe("ลำดับ middleware (กฎข้อ 211 — หลัง guard เดิมทั้งหมด)", () => {
  // defineMiddlewares แปลง `method` เป็น `methods`
  const routes = (middlewares.routes ?? []) as { matcher: unknown; methods?: string[]; middlewares?: unknown[] }[]
  const chain = (matcher: string) =>
    routes.filter((r) => r.matcher === matcher && r.methods?.includes("POST")).flatMap((r) => r.middlewares ?? [])

  it.each(["/admin/promotions", "/admin/promotions/:id"])("%s: guardStorefrontPublic อยู่ท้ายสุด", (matcher) => {
    const list = chain(matcher)
    expect(list.at(-1)).toBe(guardStorefrontPublic)
    expect(list.indexOf(rejectFixedShippingDiscount)).toBeLessThan(list.indexOf(guardStorefrontPublic))
    if (matcher.endsWith(":id")) {
      expect(list.indexOf(guardTemplateStatus)).toBeLessThan(list.indexOf(guardStorefrontPublic))
    }
  })
})

// CORE-N48 (spec 01 กฎข้อ 227c, AC-720): rules/batch ของโค้ดที่เปิดธงอยู่ — ค่าผลของ rules หลัง batch ต้องผ่านข้อ (e)/(e2) ของกฎ 209
describe("guardStorefrontPublicRulesBatch", () => {
  const FLAGGED = {
    ...EXISTING,
    metadata: { storefront_public: true },
    rules: [
      { id: "rule_items", attribute: "items.product.id" },
      { id: "rule_region", attribute: "region.id" },
    ],
  }

  it.each([
    ["create region.id", { create: [{ attribute: "region.id", operator: "in", values: ["reg_1"] }] }, "context_specific"],
    ["create shipping_address.province", { create: [{ attribute: "shipping_address.province", operator: "eq", values: "x" }] }, "context_specific"],
    ["create customer.groups.id", { create: [{ attribute: "customer.groups.id", operator: "in", values: ["cg"] }] }, "customer_specific"],
    ["create customer_id", { create: [{ attribute: "customer_id", operator: "eq", values: "cus_1" }] }, "customer_specific"],
    ["update items → email", { update: [{ id: "rule_items", attribute: "email", values: ["a@b.c"] }] }, "context_specific"],
  ])("เปิดธงอยู่ + %s → 400 ข้อความของเหตุผล ไม่ query affiliate/region", async (_name, body, reason) => {
    const { req, next, graph } = setup(body, { existing: { ...FLAGGED, rules: [{ id: "rule_items", attribute: "items.product.id" }] } })
    await expect(guardStorefrontPublicRulesBatch(req, {} as any, next)).rejects.toMatchObject({
      type: "not_allowed",
      message: STOREFRONT_PUBLIC_MESSAGES[reason as keyof typeof STOREFRONT_PUBLIC_MESSAGES],
    })
    expect(next).not.toHaveBeenCalled()
    expect(entities(graph)).toEqual(["promotion"])
  })

  it("เปิดธงอยู่ + create items.* (ของในตะกร้า) → next()", async () => {
    const { req, next } = setup(
      { create: [{ attribute: "items.product.id", operator: "in", values: ["prod_1"] }] },
      { existing: { ...FLAGGED, rules: [] } }
    )
    await guardStorefrontPublicRulesBatch(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("delete ล้วน → next() เสมอ (ลบ rule ไม่ทำให้ไม่ผ่านเพิ่ม) แม้ rule ที่เหลือยังผูก context", async () => {
    const { req, next, graph } = setup({ delete: ["rule_items"] }, { existing: FLAGGED })
    await guardStorefrontPublicRulesBatch(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(graph).not.toHaveBeenCalled()
  })

  it("update rule context เดิมเป็นของในตะกร้า + create items → next() (ค่าผลหลัง batch)", async () => {
    const { req, next } = setup(
      {
        update: [{ id: "rule_region", attribute: "item_total", values: ["1000"] }],
        create: [{ attribute: "items.product.id", operator: "in", values: ["prod_1"] }],
      },
      { existing: FLAGGED }
    )
    await guardStorefrontPublicRulesBatch(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("create พร้อม delete rule context เดิมใน batch เดียว → next()", async () => {
    const { req, next } = setup(
      { create: [{ attribute: "item_total", operator: "gte", values: "500" }], delete: ["rule_region"] },
      { existing: FLAGGED }
    )
    await guardStorefrontPublicRulesBatch(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("ไม่ได้เปิดธง → next() แม้ create region.id (route สาธารณะไม่เกี่ยว)", async () => {
    const { req, next } = setup(
      { create: [{ attribute: "region.id", operator: "in", values: ["reg_1"] }] },
      { existing: { ...EXISTING, rules: [] } }
    )
    await guardStorefrontPublicRulesBatch(req, {} as any, next)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it("ลงทะเบียนบน POST /admin/promotions/:id/rules/batch (route ของ Medusa — middleware ต่อจาก validateAndTransformBody ของ core)", () => {
    const routes = (middlewares.routes ?? []) as { matcher: unknown; methods?: string[]; middlewares?: unknown[] }[]
    const own = routes.filter(
      (r) => r.matcher === "/admin/promotions/:id/rules/batch" && r.methods?.includes("POST")
    )
    expect(own.flatMap((r) => r.middlewares ?? [])).toEqual([guardStorefrontPublicRulesBatch])
  })
})
