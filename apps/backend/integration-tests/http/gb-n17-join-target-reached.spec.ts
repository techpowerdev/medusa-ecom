import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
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

// GB-N17 (spec 04 กฎ 70, AC-609, AC-706; ADR-009 ภาคผนวก r75 ทาง ก): กลุ่ม `open` ที่ครบเป้าแล้ว (subscriber ยังไม่เปลี่ยนเป็น succeeded)
// → join 409 `GB_GROUP_TARGET_REACHED` ทั้งลูกค้าใหม่และสมาชิกเดิม ไม่มี draft order/membership ใหม่ และ GB-<token> ไม่ค้างใน cart
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let pk: string
    let regionId: string
    let productXId: string
    let variantXS: string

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
      variantXS = must(product.variants.find((v) => v?.title === "S"), "t-shirt S").id
    })

    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const service = () => getContainer().resolve<GroupBuyModuleService>(GROUP_BUY_MODULE)

    const createCampaign = async (data: Partial<CreateGroupBuyCampaignInput>) => {
      const container = getContainer()
      const { result } = await createGroupBuyCampaignWorkflow(container).run({
        input: {
          name: "GB-N17 target reached",
          target_type: "people",
          target_value: 2,
          group_mode: "pool",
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
      await setGroupBuyCampaignStatusWorkflow(container).run({ input: { id: result.id, status: "active" } })
      return result
    }

    const poolGroup = async (campaignId: string) =>
      (await createGroupWorkflow(getContainer()).run({ input: { campaign_id: campaignId, kind: "pool" } }))
        .result

    const shopper = async (): Promise<Shopper> => {
      const email = `gbn17+${Date.now()}${Math.random()}@example.com`
      const { token, customerId } = await registerCustomer(api, pk, email, "gbn17-password")
      return { customerId, headers: storeHeadersFor(pk, token) }
    }

    const cartFor = async (s: Shopper) => {
      const res = await settle(
        api.post("/store/carts", { region_id: regionId, items: [{ variant_id: variantXS, quantity: 1 }] }, s.headers)
      )
      if (res.status !== 200) {
        throw new Error(`create cart: ${res.status} ${JSON.stringify(res.data)}`)
      }
      return res.data.cart.id as string
    }

    const join = (token: string, cartId: string, s: Shopper) =>
      settle(api.post(`/store/group-buy/groups/${token}/join`, { cart_id: cartId }, s.headers))

    const memberships = async (groupId: string) =>
      (
        await query().graph({
          entity: "group_buy_membership",
          fields: ["id", "customer_id"],
          filters: { group_id: groupId },
        })
      ).data as any[]

    const draftOrders = async (customerId: string) =>
      (
        await query().graph({
          entity: "order",
          fields: ["id", "is_draft_order"],
          filters: { customer_id: customerId },
        })
      ).data as any[]

    const cartCodes = async (cartId: string) => {
      const { data } = await query().graph({
        entity: "cart",
        fields: ["promotions.code", "items.adjustments.code"],
        filters: { id: cartId },
      })
      const cart = must(data[0], `cart ${cartId}`) as any
      return [
        ...(cart.promotions ?? []).map((p: any) => p.code),
        ...(cart.items ?? []).flatMap((i: any) => (i.adjustments ?? []).map((a: any) => a.code)),
      ]
    }

    const expectTargetReached = (res: Res) => {
      expect(res.status).toEqual(409)
      expect(res.data).toEqual({
        type: "conflict",
        code: "GB_GROUP_TARGET_REACHED",
        message: expect.stringMatching(/\S/),
      })
    }

    it("progress_people = target_value on an open group (no max_people_per_group) → 409 for a new customer and an existing member, nothing created", async () => {
      const campaign = await createCampaign({ target_type: "people", target_value: 2 })
      const group = await poolGroup(campaign.id)
      const member = await shopper()
      // สมาชิกเดิม 1 คน (ต่ำกว่าเป้า → join ผ่าน)
      expect((await join(group.join_token, await cartFor(member), member)).status).toEqual(201)

      // จำลองช่วงที่ครบเป้าแล้วแต่ subscriber ยังไม่เปลี่ยนสถานะ: ตั้ง progress ผ่าน module service ขณะยัง `open`
      await service().updateGroupBuyGroups({ id: group.id, progress_people: 2 })
      const before = await memberships(group.id)
      expect(before).toHaveLength(1)

      const newcomer = await shopper()
      const newcomerCart = await cartFor(newcomer)
      expectTargetReached(await join(group.join_token, newcomerCart, newcomer))

      const memberCart = await cartFor(member)
      expectTargetReached(await join(group.join_token, memberCart, member))

      expect(await memberships(group.id)).toEqual(before)
      expect(await draftOrders(newcomer.customerId)).toEqual([])
      expect(await draftOrders(member.customerId)).toHaveLength(1)
      expect(await cartCodes(newcomerCart)).toEqual([])
      expect(await cartCodes(memberCart)).toEqual([])

      const { data: groups } = await query().graph({
        entity: "group_buy_group",
        fields: ["status", "progress_orders", "progress_units", "progress_people"],
        filters: { id: group.id },
      })
      expect(groups[0]).toEqual(
        expect.objectContaining({ status: "open", progress_orders: 1, progress_units: 1, progress_people: 2 })
      )
    })

    // GB-N35 (spec 04 กฎ 90, AC-706): เป้า orders/units อ่าน progress_orders/progress_units ใต้ lock ของ validateJoinStep —
    // field หายจาก fields ของ query.graph → ค่าเป็น undefined แล้ว join ผ่านเงียบๆ (test นี้ล้ม)
    it.each([
      ["orders", "progress_orders"],
      ["units", "progress_units"],
    ] as const)(
      "target_type %s: %s = target_value on an open group → 409 for a new customer, nothing created",
      async (targetType, field) => {
        const campaign = await createCampaign({ target_type: targetType, target_value: 2 })
        const group = await poolGroup(campaign.id)
        await service().updateGroupBuyGroups({ id: group.id, [field]: 2 })

        const newcomer = await shopper()
        const cartId = await cartFor(newcomer)
        expectTargetReached(await join(group.join_token, cartId, newcomer))

        expect(await memberships(group.id)).toEqual([])
        expect(await draftOrders(newcomer.customerId)).toEqual([])
        expect(await cartCodes(cartId)).toEqual([])
      }
    )

    // ยังไม่ครบเป้าหลัง join (ไม่ emit succeeded — ไม่มี subscriber ค้างข้าม test)
    it("below the target → 201", async () => {
      const campaign = await createCampaign({ target_type: "people", target_value: 3 })
      const group = await poolGroup(campaign.id)
      await service().updateGroupBuyGroups({ id: group.id, progress_people: 1 })
      const s = await shopper()
      expect((await join(group.join_token, await cartFor(s), s)).status).toEqual(201)
    })
  },
})
