import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import { createProductsWorkflow } from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import {
  createGroupBuyCampaignWorkflow,
  type CreateGroupBuyCampaignInput,
} from "../../src/workflows/group-buy/campaign"
import { setGroupBuyCampaignStatusWorkflow } from "../../src/workflows/group-buy/campaign-status"
import { createGroupWorkflow } from "../../src/workflows/group-buy/create-group"
import { GROUP_BUY_MODULE } from "../../src/modules/group_buy"
import type GroupBuyModuleService from "../../src/modules/group_buy/service"

jest.setTimeout(240 * 1000)

const HOUR = 60 * 60 * 1000

// spec 04 "API" รอบ 14 — allow-list ตรงตัว (กฎข้อ 28b)
const CAMPAIGN_KEYS = [
  "id",
  "name",
  "starts_at",
  "ends_at",
  "target_type",
  "target_value",
  "group_mode",
  "max_people_per_group",
  "max_units_per_person",
  "team_duration_hours",
  "pay_within_hours",
  "discount",
  "product_id",
  // GB-N20 (กฎข้อ 73): boolean เท่านั้น — ไม่มี max_total_orders/ยอด
  "sold_out",
].sort()
// GB-N27 (กฎข้อ 81): view ของ groups/:token เพิ่ม live (boolean ตามกฎข้อ 28c) — campaigns/active คง allow-list เดิม (live เสมอ)
const GROUP_VIEW_CAMPAIGN_KEYS = [...CAMPAIGN_KEYS, "live"].sort()
const GROUP_KEYS = [
  "id",
  "name",
  "join_token",
  "status",
  "starts_at",
  "ends_at",
  "progress_orders",
  "progress_units",
  "progress_people",
  "closed_early",
].sort()

type Res = { status: number; data: any }

// error ของ axios มี req/res วนกัน — jest worker serialize ไม่ได้ จึงคืนเฉพาะ status/data
const settle = (request: Promise<{ status: number; data: any }>): Promise<Res> =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e) => {
      if (!e?.response) {
        throw new Error(`request failed without response: ${e?.message}`)
      }
      return { status: e.response.status, data: e.response.data }
    }
  )

// GB-11 (กฎข้อ 28, AC-45, AC-46): route สาธารณะอ่านอย่างเดียว — ไม่มี PII/promotion code
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let pk: string
    let productX: string
    let productW: string
    let variantX: string
    let regionId: string
    let anon: { headers: Record<string, string> }

    beforeAll(async () => {
      const container = getContainer()
      await seedThailand({ container, args: [] })
      pk = await getPublishableKey(container)
      anon = storeHeadersFor(pk)
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      // GB-N35 (AC-707): join/leave ผ่าน route ต้องใส่สินค้าลง cart ได้ → อยู่ใน sales channel ของ publishable key
      const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id"] })
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: ["X", "W"].map((name) => ({
            title: `GB-11 product ${name}`,
            handle: `gb11-product-${name.toLowerCase()}`,
            status: ProductStatus.PUBLISHED,
            options: [{ title: "Size", values: ["One"] }],
            variants: [
              {
                title: "One",
                options: { Size: "One" },
                manage_inventory: false,
                prices: [{ currency_code: "thb", amount: 1000 }],
              },
            ],
            sales_channels: [{ id: channels[0].id }],
          })),
        },
      })
      productX = result[0].id
      variantX = result[0].variants[0].id
      productW = result[1].id
    })

    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const groupBuy = (): GroupBuyModuleService => getContainer().resolve(GROUP_BUY_MODULE)
    const promotions = () => getContainer().resolve(Modules.PROMOTION)

    async function createCampaign(name: string, data: Partial<CreateGroupBuyCampaignInput> = {}, activate = true) {
      const { result } = await createGroupBuyCampaignWorkflow(getContainer()).run({
        input: {
          name,
          target_type: "orders",
          // GB-N18 (กฎข้อ 71): เป้า orders ต้องไม่เกิน max_total_orders ไม่งั้นสร้างไม่ได้
          target_value: data.max_total_orders ?? 100,
          group_mode: "both",
          team_duration_hours: 2,
          max_units_per_person: 5,
          starts_at: new Date(Date.now() - HOUR).toISOString(),
          ends_at: new Date(Date.now() + 10 * HOUR).toISOString(),
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 30,
            target_rules: [
              {
                attribute: "items.product.id",
                operator: "in",
                values: [productX],
              },
            ],
          },
          rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
          ...data,
        } as CreateGroupBuyCampaignInput,
      })
      if (activate) {
        await setGroupBuyCampaignStatusWorkflow(getContainer()).run({
          input: { id: result.id, status: "active" },
        })
      }
      return result
    }

    const linked = async (id: string) => {
      const { data } = await query().graph({
        entity: "group_buy_campaign",
        fields: ["campaign.id", "promotion.id", "promotion.application_method.target_rules.id"],
        filters: { id },
      })
      return data[0] as any
    }

    // ข้ามกฎข้อ 30 ผ่าน Promotion module (ข้อมูลก่อนกฎ / admin แก้ต้นแบบเองที่หน้า Medusa)
    async function setTemplateProducts(campaignId: string, productIds: string[]) {
      const { promotion } = await linked(campaignId)
      await promotions().removePromotionTargetRules(
        promotion.id,
        promotion.application_method.target_rules.map((r: { id: string }) => r.id)
      )
      if (productIds.length) {
        await promotions().addPromotionTargetRules(promotion.id, [
          { attribute: "items.product.id", operator: "in", values: productIds },
        ])
      }
    }

    const createGroup = async (campaignId: string, kind: "pool" | "team", customerId?: string) =>
      (
        await createGroupWorkflow(getContainer()).run({
          input: { campaign_id: campaignId, kind, customer_id: customerId },
        })
      ).result

    const allPromotionIds = async () => (await promotions().listPromotions({}, { select: ["id"] })).map((p) => p.id)

    async function member(groupId: string, campaignId: string, customerId: string, units: number, n: number) {
      await groupBuy().createGroupBuyMemberships({
        campaign_id: campaignId,
        group_id: groupId,
        customer_id: customerId,
        order_id: `order_gb11_${groupId}_${n}`,
        units,
        joined_at: new Date(),
      })
    }

    it("AC-45: campaigns/active without a customer token → only live, single-product campaigns with open, unexpired pools; allow-list keys, no PII/codes", async () => {
      const a = await createCampaign("A")
      const p1 = await createGroup(a.id, "pool")
      const p2 = await createGroup(a.id, "pool")
      const p3 = await createGroup(a.id, "pool")
      await groupBuy().updateGroupBuyGroups([
        { id: p2.id, status: "failed" },
        { id: p3.id, ends_at: new Date(Date.now() - 1000) },
      ])
      const owner = await registerCustomer(api, pk, `gb11-owner+${Date.now()}@example.com`, "gb11-password")
      const t1 = await createGroup(a.id, "team", owner.customerId)
      const buyer = await registerCustomer(api, pk, `gb11-p1+${Date.now()}@example.com`, "gb11-password")
      await member(p1.id, a.id, buyer.customerId, 1, 1)
      await groupBuy().updateGroupBuyGroups({
        id: p1.id,
        progress_orders: 1,
        progress_units: 1,
        progress_people: 1,
      })

      await createCampaign("B (draft)", {}, false)
      const c = await createCampaign("C (starts later)")
      await promotions().updateCampaigns({
        id: (await linked(c.id)).campaign.id,
        starts_at: new Date(Date.now() + HOUR),
      })
      const d = await createCampaign("D (ended)")
      await promotions().updateCampaigns({
        id: (await linked(d.id)).campaign.id,
        ends_at: new Date(Date.now() - 1000),
      })
      const noScope = await createCampaign("A2 no target_rules")
      await setTemplateProducts(noScope.id, [])
      const twoProducts = await createCampaign("A2 two products")
      await setTemplateProducts(twoProducts.id, [productX, productW])

      const res = await settle(api.get("/store/group-buy/campaigns/active", anon))

      expect(res.status).toEqual(200)
      expect(res.data.campaigns.map((x: { id: string }) => x.id)).toEqual([a.id])
      const [campaign] = res.data.campaigns
      const { pool_groups, ...rest } = campaign
      expect(Object.keys(rest).sort()).toEqual(CAMPAIGN_KEYS)
      expect(pool_groups.map((g: { id: string }) => g.id)).toEqual([p1.id])
      expect(Object.keys(pool_groups[0]).sort()).toEqual(GROUP_KEYS)
      expect(pool_groups[0].join_token).toEqual(p1.join_token)
      expect(pool_groups[0].progress_people).toEqual(1)
      expect(campaign.discount).toEqual({
        type: "percentage",
        value: 30,
        currency_code: null,
      })
      expect(campaign.product_id).toEqual(productX)

      const body = JSON.stringify(res.data)
      expect(body).not.toContain(buyer.customerId)
      expect(body).not.toContain(owner.customerId)
      expect(body).not.toContain(t1.join_token)
      expect(body).not.toContain("GBT-")
      for (const token of [p1, p2, p3, t1].map((g) => g.join_token)) {
        expect(body).not.toContain(`GB-${token}`)
      }
      for (const id of await allPromotionIds()) {
        expect(body).not.toContain(id)
      }
    })

    it("AC-46: groups/:token of a team → group + campaign from the group's own promotion; allow-list keys, no PII; same body with a customer token; succeeded; 404; join still 401", async () => {
      const a = await createCampaign("A")
      const [x, y, z] = await Promise.all(
        ["x", "y", "z"].map((n) => registerCustomer(api, pk, `gb11-${n}+${Date.now()}@example.com`, "gb11-password"))
      )
      const emails = await Promise.all(
        [x, y, z].map(
          async (c) => (await getContainer().resolve(Modules.CUSTOMER).retrieveCustomer(c.customerId)).email
        )
      )
      const t1 = await createGroup(a.id, "team", x.customerId)
      await member(t1.id, a.id, x.customerId, 1, 1)
      await member(t1.id, a.id, x.customerId, 2, 2)
      await member(t1.id, a.id, y.customerId, 1, 3)
      await member(t1.id, a.id, z.customerId, 1, 4)
      await groupBuy().updateGroupBuyMemberships({
        id: (
          await groupBuy().listGroupBuyMemberships({
            customer_id: z.customerId,
          })
        )[0].id,
        status: "cancelled",
      })
      await groupBuy().updateGroupBuyGroups({
        id: t1.id,
        progress_orders: 3,
        progress_units: 4,
        progress_people: 2,
      })
      // หลังสร้าง T1 admin แก้ต้นแบบเป็นสินค้า W — กลุ่มเดิมยังเป็น X (Q5)
      await setTemplateProducts(a.id, [productW])

      const res = await settle(api.get(`/store/group-buy/groups/${t1.join_token}`, anon))

      expect(res.status).toEqual(200)
      const { kind, ...group } = res.data.group
      expect(kind).toEqual("team")
      expect(Object.keys(group).sort()).toEqual(GROUP_KEYS)
      expect(Object.keys(res.data.campaign).sort()).toEqual(GROUP_VIEW_CAMPAIGN_KEYS)
      const db = (await groupBuy().listGroupBuyGroups({ id: t1.id }))[0]
      expect(group).toEqual(
        expect.objectContaining({
          status: db.status,
          progress_people: db.progress_people,
          progress_orders: db.progress_orders,
          progress_units: db.progress_units,
          ends_at: new Date(db.ends_at).toISOString(),
        })
      )
      expect(res.data.campaign.product_id).toEqual(productX)
      const body = JSON.stringify(res.data)
      for (const leak of [
        x.customerId,
        y.customerId,
        z.customerId,
        ...emails,
        "order_",
        "created_by_customer_id",
        "pay_deadline_at",
      ]) {
        expect(body).not.toContain(leak)
      }

      const withToken = await settle(api.get(`/store/group-buy/groups/${t1.join_token}`, storeHeadersFor(pk, x.token)))
      expect(withToken.status).toEqual(200)
      expect(withToken.data).toEqual(res.data)

      await groupBuy().updateGroupBuyGroups({ id: t1.id, status: "succeeded" })
      const succeeded = await settle(api.get(`/store/group-buy/groups/${t1.join_token}`, anon))
      expect(succeeded.status).toEqual(200)
      expect(succeeded.data.group.status).toEqual("succeeded")

      const missing = await settle(api.get("/store/group-buy/groups/no-such-token", anon))
      expect(missing.status).toEqual(404)
      expect(missing.data.type).toEqual("not_found")

      const join = await settle(api.post(`/store/group-buy/groups/${t1.join_token}/join`, { cart_id: "cart_x" }, anon))
      expect(join.status).toEqual(401)
    })

    // GB-N27 (spec 04 กฎข้อ 81, AC-672): live = เงื่อนไขเดียวกับ campaigns/active (กฎข้อ 28c) — admin ตั้ง ended ก่อน ends_at → false
    it("AC-672: groups/:token → campaign.live true while live; false after admin ends the campaign before ends_at (group still open, absent from campaigns/active)", async () => {
      const c = await createCampaign("GB-N27 live")
      const pool = await createGroup(c.id, "pool")
      const view = () => settle(api.get(`/store/group-buy/groups/${pool.join_token}`, anon))

      const before = await view()
      expect(before.status).toEqual(200)
      expect(before.data.campaign.live).toBe(true)

      await setGroupBuyCampaignStatusWorkflow(getContainer()).run({ input: { id: c.id, status: "ended" } })
      const after = await view()
      expect(after.status).toEqual(200)
      expect(after.data.campaign.live).toBe(false)
      expect(after.data.group.status).toEqual("open")
      expect(Date.parse(after.data.campaign.ends_at)).toBeGreaterThan(Date.now())
      expect(JSON.stringify(after.data)).not.toMatch(/"status":"(ended|active|draft)"/)
      const active = await settle(api.get("/store/group-buy/campaigns/active", anon))
      expect(active.data.campaigns.map((x: { id: string }) => x.id)).not.toContain(c.id)
    })

    // GB-N20 (spec 04 กฎข้อ 73, AC-614–615): sold_out = เพดาน max_total_orders เต็ม (นับเหมือน validateJoinStep)
    describe("sold_out (GB-N20)", () => {
      const active = async () => {
        const res = await settle(api.get("/store/group-buy/campaigns/active", anon))
        expect(res.status).toEqual(200)
        return res.data.campaigns as { id: string; sold_out: boolean; pool_groups: { id: string }[] }[]
      }
      const byId = (rows: { id: string }[], id: string) => rows.find((r) => r.id === id) as any

      // จำนวนครั้งที่ route เรียก count method และ query.graph ของ entity group_buy ระหว่าง request เดียว
      // (middleware ของ Medusa เช่น publishable key ก็เรียก query.graph — ไม่ใช่ของ route จึงไม่นับ)
      async function countCalls<T>(fn: () => Promise<T>) {
        const count = jest.spyOn(groupBuy(), "countActiveMembershipsByCampaign")
        const graph = jest.spyOn(query(), "graph")
        try {
          const result = await fn()
          const entities = graph.mock.calls.map(([config]) => (config as { entity: string }).entity)
          return { result, count: count.mock.calls, graph: entities.filter((e) => e.startsWith("group_buy_")).length, entities }
        } finally {
          count.mockRestore()
          graph.mockRestore()
        }
      }

      it("AC-614: campaigns/active → sold_out true at the cap (still listed with pool_groups), false without a cap, after leave, and ignoring cancelled", async () => {
        // เป้า units 5 (ไม่ครบด้วย join 1 ชิ้น) — กลุ่มยัง open จึง leave ได้ (กฎข้อ 13); กฎ 71 ข้อ 3: 5 ≤ 5 × 1
        const full = await createCampaign("full", { max_total_orders: 1, target_type: "units", target_value: 5 })
        const uncapped = await createCampaign("uncapped")
        const cancelledOnly = await createCampaign("cancelled only", { max_total_orders: 1 })
        const pool = await createGroup(full.id, "pool")
        const pool2 = await createGroup(uncapped.id, "pool")
        const pool3 = await createGroup(cancelledOnly.id, "pool")
        const buyer = await registerCustomer(api, pk, `gbn20-a+${Date.now()}@example.com`, "gbn20-password")
        const buyerHeaders = storeHeadersFor(pk, buyer.token)
        // GB-N35 (กฎ 90, AC-707): join/leave ผ่าน route ของลูกค้า (leaveGroupWorkflow ทั้งเส้น) ไม่เรียก service ตรง
        const cart = await settle(
          api.post("/store/carts", { region_id: regionId, items: [{ variant_id: variantX, quantity: 1 }] }, buyerHeaders)
        )
        expect(cart.status).toEqual(200)
        const joined = await settle(
          api.post(`/store/group-buy/groups/${pool.join_token}/join`, { cart_id: cart.data.cart.id }, buyerHeaders)
        )
        expect(joined.status).toEqual(201)
        const membershipId = joined.data.membership.id as string
        await member(pool2.id, uncapped.id, buyer.customerId, 1, 2)
        await member(pool3.id, cancelledOnly.id, buyer.customerId, 1, 3)
        await groupBuy().updateGroupBuyMemberships({
          id: (await groupBuy().listGroupBuyMemberships({ group_id: pool3.id }))[0].id,
          status: "cancelled",
        })

        const rows = await active()
        const soldOut = byId(rows, full.id)
        expect(soldOut.sold_out).toBe(true)
        expect(soldOut.pool_groups.map((g: { id: string }) => g.id)).toEqual([pool.id])
        expect(byId(rows, uncapped.id).sold_out).toBe(false)
        expect(byId(rows, cancelledOnly.id).sold_out).toBe(false)
        for (const c of rows) {
          const { pool_groups, ...rest } = c
          expect(Object.keys(rest).sort()).toEqual(CAMPAIGN_KEYS)
        }
        expect(JSON.stringify(rows)).not.toMatch(/max_total_orders|membership_count/)

        // leave ผ่าน route → ต่ำกว่าเพดาน → false เอง (กฎข้อ 73c)
        const left = await settle(api.post(`/store/group-buy/memberships/${membershipId}/leave`, {}, buyerHeaders))
        expect(left.status).toEqual(200)
        expect(left.data.membership.status).toEqual("cancelled")
        expect(byId(await active(), full.id).sold_out).toBe(false)
      })

      it("AC-614: campaigns/active → one count call and 2 query.graph calls for 1 or 3 capped campaigns; no count call without caps", async () => {
        await createCampaign("uncapped only")
        const none = await countCalls(active)
        expect(none.result).toHaveLength(1)
        expect(none.count).toHaveLength(0)
        expect(none.graph).toEqual(2)
        // นอกจาก route แล้วจำนวนเท่าเดิมทุกกรณี (ไม่ยิงต่อแถว)
        const others = none.entities.length - none.graph

        const c1 = await createCampaign("capped 1", { max_total_orders: 5 })
        const one = await countCalls(active)
        expect(one.result).toHaveLength(2)
        expect(one.count).toEqual([[[c1.id]]])
        expect(one.graph).toEqual(2)
        expect(one.entities.length - one.graph).toEqual(others)

        const c2 = await createCampaign("capped 2", { max_total_orders: 5 })
        const c3 = await createCampaign("capped 3", { max_total_orders: 5 })
        const three = await countCalls(active)
        expect(three.result).toHaveLength(4)
        expect(three.count).toHaveLength(1)
        expect([...three.count[0][0]].sort()).toEqual([c1.id, c2.id, c3.id].sort())
        expect(three.graph).toEqual(one.graph)
        expect(three.entities.length - three.graph).toEqual(others)
      })

      it("AC-615: groups/:token in a full campaign → campaign.sold_out true, group.status open unchanged; count called at most once", async () => {
        const full = await createCampaign("full", { max_total_orders: 1 })
        const pool = await createGroup(full.id, "pool")
        const buyer = await registerCustomer(api, pk, `gbn20-b+${Date.now()}@example.com`, "gbn20-password")
        await member(pool.id, full.id, buyer.customerId, 1, 1)

        const { result: res, count } = await countCalls(() =>
          settle(api.get(`/store/group-buy/groups/${pool.join_token}`, anon))
        )
        expect(res.status).toEqual(200)
        expect(res.data.campaign.sold_out).toBe(true)
        expect(res.data.group.status).toEqual("open")
        expect(Object.keys(res.data.campaign).sort()).toEqual(GROUP_VIEW_CAMPAIGN_KEYS)
        expect(count.length).toBeLessThanOrEqual(1)

        const uncapped = await createCampaign("uncapped")
        const pool2 = await createGroup(uncapped.id, "pool")
        const free = await countCalls(() => settle(api.get(`/store/group-buy/groups/${pool2.join_token}`, anon)))
        expect(free.result.data.campaign.sold_out).toBe(false)
        expect(free.count).toHaveLength(0)
      })
    })
  },
})
