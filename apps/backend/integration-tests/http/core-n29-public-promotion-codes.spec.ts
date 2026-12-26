import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { IPromotionModuleService, MedusaContainer, RemoteQueryFunction } from "@medusajs/framework/types"
import {
  createApiKeysWorkflow,
  createProductsWorkflow,
  createPromotionsWorkflow,
  createRegionsWorkflow,
} from "@medusajs/medusa/core-flows"
import winston from "winston"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { PUBLIC_PROMOTION_FILTERS, PUBLIC_PROMOTION_SCAN_LIMIT } from "../../src/lib/public-promotion"
import { createGroupBuyCampaignWorkflow, type CreateGroupBuyCampaignInput } from "../../src/workflows/group-buy/campaign"
import { setGroupBuyCampaignStatusWorkflow } from "../../src/workflows/group-buy/campaign-status"
import { createGroupWorkflow } from "../../src/workflows/group-buy/create-group"

jest.setTimeout(240 * 1000)

// CORE-N29 (spec 01 กฎข้อ 209–210, AC-641–642): GET /store/promotion-codes สาธารณะ อ่านอย่างเดียว

type Res = { status: number; data: any }
// error ของ axios มี req/res วนกัน — jest worker serialize ไม่ได้ ห่อเหลือ status/body
const settle = (p: Promise<{ status: number; data: unknown }>): Promise<Res> =>
  p.then(
    (r) => ({ status: r.status, data: r.data }),
    (e) => {
      if (!e?.response) {
        throw new Error(`request failed without response: ${e?.message}`)
      }
      return { status: e.response.status, data: e.response.data }
    }
  )

const FLAG = { storefront_public: true }
const percentItems = { type: "percentage", target_type: "items", allocation: "across", value: 10 } as const
const hourMs = 3600_000

type PromotionInput = Parameters<IPromotionModuleService["createPromotions"]>[0] & { [k: string]: unknown }
const promo = (code: string, over: Record<string, unknown> = {}): PromotionInput =>
  ({
    code,
    type: "standard",
    status: "active",
    is_automatic: false,
    metadata: FLAG,
    application_method: percentItems,
    ...over,
  }) as PromotionInput

const campaign = (id: string, extra: Record<string, unknown>) => ({
  name: id,
  campaign_identifier: id,
  ...extra,
})

const PUBLIC_KEYS = [
  "allocation",
  "code",
  "currency_code",
  "ends_at",
  "limited_items",
  "max_quantity",
  "target",
  "type",
  "value",
]

async function createFixture(container: MedusaContainer) {
  const promotions = container.resolve<IPromotionModuleService>(Modules.PROMOTION)
  const now = Date.now()
  await promotions.createPromotions([
    promo("PUB10"),
    promo("PUBFIX", {
      application_method: { type: "fixed", target_type: "order", allocation: "across", value: 100, currency_code: "thb" },
    }),
    promo("NOFLAG", { metadata: null }),
    promo("DRAFTPUB", { status: "draft" }),
    promo("AUTOPUB", { is_automatic: true }),
    promo("CUSTPUB", { rules: [{ attribute: "customer.groups.id", operator: "in", values: ["cusgroup_x"] }] }),
    promo("AFFPUB"),
    promo("ENDEDPUB", {
      campaign: campaign("ended", { ends_at: new Date(now - hourMs) }),
    }),
    promo("FUTUREPUB", {
      campaign: campaign("future", { starts_at: new Date(now + hourMs) }),
    }),
    promo("BUDGETPUB", {
      campaign: campaign("budget", { budget: { type: "usage", limit: 1, used: 1 } }),
    }),
    promo("LIMITPUB", { limit: 1, used: 1 }),
    promo("PERCUST", {
      campaign: campaign("percust", { budget: { type: "use_by_attribute", attribute: "customer_id", limit: 1 } }),
    }),
  ])
  await container
    .resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    .createAffiliates({ email: "affpub@example.com", name: "Aff", code: "affpub", status: "active" })
}

async function createGroupBuyCodes(container: MedusaContainer) {
  // ADR-056 ข้อ 5: GB-<token> สะสม 1 ตัวต่อกลุ่ม (active, is_automatic=false, ไม่มีธง) + ต้นแบบ GBT-*
  const gb = Array.from({ length: 250 }, (_, i) => promo(`GB-tok${i}`, { metadata: null }))
  const gbt = Array.from({ length: 5 }, (_, i) => promo(`GBT-tpl${i}`, { metadata: null }))
  await createPromotionsWorkflow(container).run({ input: { promotionsData: [...gb, ...gbt] as never } })
}

// CORE-N43 (AC-681): promotion จริงของซื้อแบบกลุ่ม — ต้นแบบ GBT-* (link group_buy_campaign) + GB-* ของกลุ่ม (link group_buy_group)
// แล้วแก้ผ่าน Promotion module ตรง (ข้าม guard ของ admin — จำลองข้อมูลที่เปลี่ยนทางอื่น กฎ 211c): code ไม่ขึ้นต้น GB + ธง + active
// → เหลือ link เป็นเหตุผลเดียวที่ route ต้องตัด (กฎ 209d)
async function createLinkedGroupBuyPromotions(container: MedusaContainer) {
  const { result: products } = await createProductsWorkflow(container).run({
    input: {
      products: [{ title: "CORE-N43 shirt", options: [{ title: "Size", values: ["S"] }], variants: [{ title: "S", options: { Size: "S" } }] }],
    },
  })
  const { result: gbCampaign } = await createGroupBuyCampaignWorkflow(container).run({
    input: {
      name: "CORE-N43",
      target_type: "orders",
      target_value: 3,
      group_mode: "pool",
      starts_at: new Date(Date.now() - hourMs).toISOString(),
      ends_at: new Date(Date.now() + 10 * hourMs).toISOString(),
      application_method: {
        type: "percentage",
        target_type: "items",
        allocation: "each",
        max_quantity: 10,
        value: 30,
        target_rules: [{ attribute: "items.product.id", operator: "in", values: [products[0].id] }],
      },
      rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
    } as CreateGroupBuyCampaignInput,
  })
  await setGroupBuyCampaignStatusWorkflow(container).run({ input: { id: gbCampaign.id, status: "active" } })
  const { result: group } = await createGroupWorkflow(container).run({ input: { campaign_id: gbCampaign.id, kind: "pool" } })

  const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
  const [{ data: campaigns }, { data: groups }] = await Promise.all([
    query.graph({ entity: "group_buy_campaign", fields: ["promotion.id", "promotion.code"], filters: { id: gbCampaign.id } }),
    query.graph({ entity: "group_buy_group", fields: ["promotion.id", "promotion.code"], filters: { id: group.id } }),
  ])
  const template = campaigns[0].promotion as { id: string; code: string }
  const groupPromotion = groups[0].promotion as { id: string; code: string }
  expect(template.code).toMatch(/^GBT-/)
  expect(groupPromotion.code).toMatch(/^GB-/)

  await container.resolve<IPromotionModuleService>(Modules.PROMOTION).updatePromotions([
    { id: template.id, code: "LINKTPL", status: "active", metadata: FLAG },
    { id: groupPromotion.id, code: "LINKGRP", metadata: FLAG },
  ] as never)
  return { templateId: template.id, groupPromotionId: groupPromotion.id }
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let storeHeaders: { headers: Record<string, string> }

    // runner reset DB ก่อนทุก test — สร้าง publishable key + ฟิกซ์เจอร์ในแต่ละ test
    beforeEach(async () => {
      const { result } = await createApiKeysWorkflow(getContainer()).run({
        input: { api_keys: [{ title: "core-n29", type: "publishable", created_by: "" }] },
      })
      storeHeaders = { headers: { "x-publishable-api-key": result[0].token } }
      // ร้านจริงมี region TH/THB เสมอ (seed) — CORE-N41 เทียบสกุลเงินของโค้ดกับ region (กฎข้อ 223b)
      await createRegionsWorkflow(getContainer()).run({
        input: { regions: [{ name: "Thailand", currency_code: "thb", countries: ["th"] }] },
      })
    })

    describe("AC-641 — เฉพาะโค้ดที่มีธงและใช้ได้ตอนนี้", () => {
      it("ไม่ login → 200 มีเฉพาะ PUB10, PUBFIX, PERCUST ในรูปสาธารณะ; POST → 404", async () => {
        const container = getContainer()
        await createFixture(container)
        await createGroupBuyCodes(container)

        const res = await settle(api.get("/store/promotion-codes", storeHeaders))
        expect(res.status).toBe(200)
        const codes = res.data.promotion_codes as Record<string, unknown>[]
        expect(codes.map((c) => c.code).sort()).toEqual(["PERCUST", "PUB10", "PUBFIX"])
        for (const c of codes) {
          expect(Object.keys(c).sort()).toEqual(PUBLIC_KEYS)
        }
        expect(codes.find((c) => c.code === "PUBFIX")).toEqual({
          code: "PUBFIX",
          type: "fixed",
          value: 100,
          currency_code: "thb",
          target: "order",
          allocation: "across",
          max_quantity: null,
          limited_items: false,
          ends_at: null,
        })
        expect(codes.find((c) => c.code === "PUB10")).toMatchObject({
          type: "percentage",
          value: 10,
          currency_code: null,
          target: "items",
        })

        const post = await settle(api.post("/store/promotion-codes", {}, storeHeaders))
        expect(post.status).toBe(404)
      })

      // CORE-N43 (AC-681): ช่อง group buy ของกฎ 209d บน DB จริง — GB-* ที่มีธงแต่ไม่มี link และ promotion ที่มี link แต่ code ไม่ขึ้นต้น GB
      it("GB-*/gbt-* ที่มีธง และ promotion ที่มี link group_buy_group/group_buy_campaign (code อื่น) → ไม่อยู่ในผล", async () => {
        const container = getContainer()
        const { templateId, groupPromotionId } = await createLinkedGroupBuyPromotions(container)
        await container
          .resolve<IPromotionModuleService>(Modules.PROMOTION)
          .createPromotions([promo("PUB10"), promo("GB-FLAGGED"), promo("gbt-flagged")])

        // ทุกตัวผ่าน filter ใน DB (มีธง active ไม่ automatic) และ link อ่านได้ผ่าน query.graph — การตัดมาจากกฎ 209d ไม่ใช่ filter
        const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
        const { data } = await query.graph({
          entity: "promotion",
          fields: ["id", "code", "group_buy_group.id", "group_buy_campaign.id"],
          filters: PUBLIC_PROMOTION_FILTERS as never,
          pagination: { take: 100 },
        })
        expect(data.map((p) => p.code).sort()).toEqual(["GB-FLAGGED", "LINKGRP", "LINKTPL", "PUB10", "gbt-flagged"])
        const byId = new Map(data.map((p) => [p.id, p as { group_buy_group?: { id?: string }; group_buy_campaign?: { id?: string } }]))
        expect(byId.get(groupPromotionId)?.group_buy_group?.id).toBeTruthy()
        expect(byId.get(templateId)?.group_buy_campaign?.id).toBeTruthy()

        const res = await settle(api.get("/store/promotion-codes", storeHeaders))
        expect(res.status).toBe(200)
        expect(res.data.promotion_codes.map((c: { code: string }) => c.code)).toEqual(["PUB10"])
      })

      // CORE-N41 (กฎข้อ 223, AC-685; Q-CORE-N41 = ข): โค้ดที่ผูกกับ context ของตะกร้าไม่ขึ้นรายการ
      it("rule region/country/sales channel/currency และสกุลเงินที่ไม่ใช่ของ region → ไม่อยู่ในผล", async () => {
        const container = getContainer()
        const fixed = (currency_code: string) => ({
          application_method: { type: "fixed", target_type: "order", allocation: "across", value: 50, currency_code },
        })
        const rule = (attribute: string, value: string) => ({
          rules: [{ attribute, operator: "in", values: [value] }],
        })
        await container.resolve<IPromotionModuleService>(Modules.PROMOTION).createPromotions([
          promo("PUB10"),
          promo("REGPUB", rule("region.id", "reg_x")),
          promo("CTRYPUB", rule("shipping_address.country_code", "th")),
          promo("SCPUB", rule("sales_channel_id", "sc_x")),
          promo("CURPUB", rule("currency_code", "thb")),
          promo("FIXTHB", fixed("thb")),
          promo("FIXUSD", fixed("usd")),
        ])

        const res = await settle(api.get("/store/promotion-codes", storeHeaders))
        expect(res.status).toBe(200)
        expect(res.data.promotion_codes.map((c: { code: string }) => c.code)).toEqual(["FIXTHB", "PUB10"])
      })

      it("ไม่มีโค้ดสาธารณะ → 200 รายการว่าง", async () => {
        const res = await settle(api.get("/store/promotion-codes", storeHeaders))
        expect(res).toEqual({ status: 200, data: { promotion_codes: [] } })
      })
    })

    describe("AC-642 (2) — filter ตัดใน DB ไม่โตตามจำนวน GB-*", () => {
      it("ทาง ①: PUBLIC_PROMOTION_FILTERS ได้เฉพาะ promotion ที่มีธง active ไม่ automatic", async () => {
        const container = getContainer()
        await createFixture(container)
        await createGroupBuyCodes(container)

        const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
        // ฟิกซ์เจอร์ครบจริง: 12 + GB-* 250 + GBT-* 5 แถวใน DB
        const { data: all } = await query.graph({ entity: "promotion", fields: ["code"], pagination: { take: 1000 } })
        expect(all).toHaveLength(267)
        const { data } = await query.graph({
          entity: "promotion",
          fields: ["code"],
          filters: PUBLIC_PROMOTION_FILTERS as never,
          pagination: { take: 1000 },
        })
        expect(data.map((p) => p.code).sort()).toEqual(
          [
            "AFFPUB",
            "BUDGETPUB",
            "CUSTPUB",
            "ENDEDPUB",
            "FUTUREPUB",
            "LIMITPUB",
            "PERCUST",
            "PUB10",
            "PUBFIX",
          ].sort()
        )

        const res = await settle(api.get("/store/promotion-codes", storeHeaders))
        expect(res.data.promotion_codes.map((c: { code: string }) => c.code).sort()).toEqual([
          "PERCUST",
          "PUB10",
          "PUBFIX",
        ])
      })

      // CORE-N43 (AC-682): pagination.order ของ route มีผลจริงใน DB — เกินเพดานแล้วต้องได้แถวใหม่สุด ไม่ใช่แถวเก่าสุดตามลำดับ insert
      it("โค้ดมีธงเก่า 200 ตัว + ใหม่ 1 ตัว → ตัวใหม่อยู่ในผล (อ่าน created_at ใหม่ก่อน)", async () => {
        const container = getContainer()
        const old = Array.from({ length: PUBLIC_PROMOTION_SCAN_LIMIT }, (_, i) => promo(`OLD${String(i).padStart(3, "0")}`))
        await createPromotionsWorkflow(container).run({ input: { promotionsData: old as never } })
        // created_at ต่างจากชุดแรกแน่นอน (คนละ transaction และเวลา DB ละเอียดระดับ µs)
        await new Promise((r) => setTimeout(r, 50))
        await container.resolve<IPromotionModuleService>(Modules.PROMOTION).createPromotions([
          // ends_at ใกล้สุด → ถ้าถูกอ่านต้องอยู่อันดับแรกของผล (กฎ 210d)
          promo("ZNEWEST", { campaign: campaign("newest", { ends_at: new Date(Date.now() + 2 * hourMs) }) }),
        ])

        const res = await settle(api.get("/store/promotion-codes", storeHeaders))
        expect(res.status).toBe(200)
        expect(res.data.promotion_codes).toHaveLength(20)
        expect(res.data.promotion_codes[0].code).toBe("ZNEWEST")
      })

      it("โค้ดมีธง 201 ตัว → อ่านไม่เกิน 200 แถว, logger.warn 1 ครั้ง (ไม่มี code ใน log), ส่ง 20 ตัว", async () => {
        const container = getContainer()
        const many = Array.from({ length: PUBLIC_PROMOTION_SCAN_LIMIT + 1 }, (_, i) => promo(`MANY${String(i).padStart(3, "0")}`))
        await createPromotionsWorkflow(container).run({ input: { promotionsData: many as never } })

        const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY)
        const read: number[] = []
        const graph = query.graph.bind(query)
        const graphSpy = jest.spyOn(query, "graph").mockImplementation((async (args: { entity: string }, ...rest: unknown[]) => {
          const out = await (graph as (...a: unknown[]) => Promise<{ data: unknown[] }>)(args, ...rest)
          if (args.entity === "promotion") {
            read.push(out.data.length)
          }
          return out
        }) as never)
        const logged: string[] = []
        const spies: jest.SpyInstance[] = [graphSpy]
        // transport Console ของ winston จับ console.log ไว้ตอนสร้าง — ดักที่ transport (แบบ line-email-request.spec.ts)
        for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
          const original = Transport.prototype.log!
          spies.push(
            jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
              logged.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
              return original.call(this, info, next)
            })
          )
        }
        try {
          const res = await settle(api.get("/store/promotion-codes", storeHeaders))
          expect(res.status).toBe(200)
          expect(res.data.promotion_codes).toHaveLength(20)
        } finally {
          spies.forEach((s) => s.mockRestore())
        }
        expect(read).toEqual([PUBLIC_PROMOTION_SCAN_LIMIT])
        const warns = logged.filter((l) => l.includes("public-promotion-codes"))
        expect(warns).toHaveLength(1)
        expect(warns[0]).not.toMatch(/MANY\d/)
      })
    })
  },
})
