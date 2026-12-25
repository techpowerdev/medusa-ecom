import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { IPromotionModuleService, MedusaContainer, RemoteQueryFunction } from "@medusajs/framework/types"
import { createApiKeysWorkflow, createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import winston from "winston"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { PUBLIC_PROMOTION_FILTERS, PUBLIC_PROMOTION_SCAN_LIMIT } from "../../src/lib/public-promotion"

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

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let storeHeaders: { headers: Record<string, string> }

    // runner reset DB ก่อนทุก test — สร้าง publishable key + ฟิกซ์เจอร์ในแต่ละ test
    beforeEach(async () => {
      const { result } = await createApiKeysWorkflow(getContainer()).run({
        input: { api_keys: [{ title: "core-n29", type: "publishable", created_by: "" }] },
      })
      storeHeaders = { headers: { "x-publishable-api-key": result[0].token } }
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
