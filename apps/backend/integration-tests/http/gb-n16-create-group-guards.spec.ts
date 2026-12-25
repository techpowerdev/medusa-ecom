import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { createAdminUser } from "../helpers/admin"
import {
  createGroupBuyCampaignWorkflow,
  type CreateGroupBuyCampaignInput,
} from "../../src/workflows/group-buy/campaign"
import { setGroupBuyCampaignStatusWorkflow } from "../../src/workflows/group-buy/campaign-status"
import { createGroupWorkflow } from "../../src/workflows/group-buy/create-group"

jest.setTimeout(240 * 1000)

const HOUR = 60 * 60 * 1000

type Res = { status: number; data: any }
type Shopper = { customerId: string; headers: { headers: Record<string, string> } }

function must<T>(value: T | null | undefined, label: string): T {
  if (value === null || value === undefined) {
    throw new Error(`expected ${label} to be present`)
  }
  return value
}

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

// GB-N16 (spec 04 กฎข้อ 69, AC-606): สร้างกลุ่มเมื่อแคมเปญครบ max_total_orders / ผู้สร้างทีมอยู่กลุ่มอื่นแล้ว → 409
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let pk: string
    let regionId: string
    let productXId: string
    let variantXS: string
    let admin: { headers: { authorization: string } }

    beforeAll(async () => {
      const container = getContainer()
      await seedThailand({ container, args: [] })
      pk = await getPublishableKey(container)
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: products } = await query.graph({
        entity: "product",
        fields: ["id", "handle", "variants.id", "variants.title"],
        filters: { handle: "t-shirt" },
      })
      const product = must(products[0], "t-shirt")
      productXId = product.id
      variantXS = must(
        product.variants.find((v) => v?.title === "S"),
        "t-shirt S"
      ).id
    })

    beforeEach(async () => {
      admin = { headers: (await createAdminUser(getContainer(), "gbn16-admin@example.com")).headers }
    })

    const createCampaign = async (data: Partial<CreateGroupBuyCampaignInput> = {}) => {
      const container = getContainer()
      const { result } = await createGroupBuyCampaignWorkflow(container).run({
        input: {
          name: "GB-N16",
          target_type: "orders",
          target_value: 100,
          group_mode: "both",
          team_duration_hours: 2,
          starts_at: new Date(Date.now() - HOUR).toISOString(),
          ends_at: new Date(Date.now() + 10 * HOUR).toISOString(),
          application_method: {
            type: "percentage",
            target_type: "items",
            allocation: "each",
            max_quantity: 10,
            value: 30,
            target_rules: [{ attribute: "items.product.id", operator: "in", values: [productXId] }],
          },
          rules: [{ attribute: "currency_code", operator: "in", values: ["thb"] }],
          ...data,
        } as CreateGroupBuyCampaignInput,
      })
      await setGroupBuyCampaignStatusWorkflow(container).run({
        input: { id: result.id, status: "active" },
      })
      return result
    }

    const poolGroup = async (campaignId: string) =>
      (await createGroupWorkflow(getContainer()).run({ input: { campaign_id: campaignId, kind: "pool" } }))
        .result

    const groupCount = async (campaignId: string) =>
      (
        await getContainer()
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({ entity: "group_buy_group", fields: ["id"], filters: { campaign_id: campaignId } })
      ).data.length

    const shopper = async (): Promise<Shopper> => {
      const email = `gbn16+${Date.now()}${Math.random()}@example.com`
      const { token, customerId } = await registerCustomer(api, pk, email, "gbn16-password")
      return { customerId, headers: storeHeadersFor(pk, token) }
    }

    const joinWithNewCart = async (token: string, s: Shopper) => {
      const cart = await settle(
        api.post("/store/carts", { region_id: regionId, items: [{ variant_id: variantXS, quantity: 1 }] }, s.headers)
      )
      if (cart.status !== 200) {
        throw new Error(`create cart: ${cart.status} ${JSON.stringify(cart.data)}`)
      }
      const res = await settle(
        api.post(`/store/group-buy/groups/${token}/join`, { cart_id: cart.data.cart.id }, s.headers)
      )
      if (res.status !== 201) {
        throw new Error(`join: ${res.status} ${JSON.stringify(res.data)}`)
      }
      return res.data.membership.id as string
    }

    const leave = async (membershipId: string, s: Shopper) => {
      const res = await settle(api.post(`/store/group-buy/memberships/${membershipId}/leave`, {}, s.headers))
      if (res.status !== 200) {
        throw new Error(`leave: ${res.status} ${JSON.stringify(res.data)}`)
      }
    }

    const createTeam = (campaignId: string, s: Shopper) =>
      settle(api.post("/store/group-buy/groups", { campaign_id: campaignId }, s.headers))

    const createPoolByAdmin = (campaignId: string) =>
      settle(api.post(`/admin/group-buy/campaigns/${campaignId}/groups`, {}, admin))

    const expectConflict = (res: Res, code: string) => {
      expect(res.status).toEqual(409)
      expect(res.data).toEqual({ type: "conflict", code, message: expect.stringMatching(/\S/) })
    }

    describe("กฎ 69a: แคมเปญครบ max_total_orders", () => {
      it("team (store) และ pool (admin) → 409 GB_MAX_TOTAL_ORDERS_REACHED, กลุ่มไม่เพิ่ม; member leave แล้ว → 201", async () => {
        const campaign = await createCampaign({ max_total_orders: 1, target_type: "units", target_value: 3 }) // GB-N18 กฎ 71: เป้าต้องถึงได้ภายใต้เพดาน; join 1 ชิ้นยังไม่ครบเป้า
        const pool = await poolGroup(campaign.id)
        const member = await shopper()
        const membershipId = await joinWithNewCart(pool.join_token, member)

        const other = await shopper()
        expectConflict(await createTeam(campaign.id, other), "GB_MAX_TOTAL_ORDERS_REACHED")
        expectConflict(await createPoolByAdmin(campaign.id), "GB_MAX_TOTAL_ORDERS_REACHED")
        expect(await groupCount(campaign.id)).toEqual(1)

        await leave(membershipId, member)
        expect((await createTeam(campaign.id, other)).status).toEqual(201)
        expect((await createPoolByAdmin(campaign.id)).status).toEqual(201)
        expect(await groupCount(campaign.id)).toEqual(3)
      })

      it("ไม่ตั้ง max_total_orders → สร้างได้ (201) ทั้ง team และ pool", async () => {
        const campaign = await createCampaign()
        const pool = await poolGroup(campaign.id)
        await joinWithNewCart(pool.join_token, await shopper())

        expect((await createTeam(campaign.id, await shopper())).status).toEqual(201)
        expect((await createPoolByAdmin(campaign.id)).status).toEqual(201)
      })
    })

    describe("กฎ 69b: ผู้สร้างทีมอยู่กลุ่มอื่นของแคมเปญนี้แล้ว", () => {
      it("membership joined → 409 GB_ALREADY_IN_OTHER_GROUP, กลุ่มไม่เพิ่ม", async () => {
        const campaign = await createCampaign()
        const pool = await poolGroup(campaign.id)
        const s = await shopper()
        await joinWithNewCart(pool.join_token, s)

        expectConflict(await createTeam(campaign.id, s), "GB_ALREADY_IN_OTHER_GROUP")
        expect(await groupCount(campaign.id)).toEqual(1)
      })

      it("membership cancelled อย่างเดียว → 201", async () => {
        const campaign = await createCampaign()
        const pool = await poolGroup(campaign.id)
        const s = await shopper()
        await leave(await joinWithNewCart(pool.join_token, s), s)

        expect((await createTeam(campaign.id, s)).status).toEqual(201)
      })

      it("กฎ 69c: ครบ max_total_orders และอยู่กลุ่มอื่น → GB_MAX_TOTAL_ORDERS_REACHED ก่อน", async () => {
        const campaign = await createCampaign({ max_total_orders: 1, target_type: "units", target_value: 3 }) // GB-N18 กฎ 71: เป้าต้องถึงได้ภายใต้เพดาน; join 1 ชิ้นยังไม่ครบเป้า
        const pool = await poolGroup(campaign.id)
        const s = await shopper()
        await joinWithNewCart(pool.join_token, s)

        expectConflict(await createTeam(campaign.id, s), "GB_MAX_TOTAL_ORDERS_REACHED")
      })
    })
  },
})
