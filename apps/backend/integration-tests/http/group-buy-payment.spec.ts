import { medusaIntegrationTestRunner, TestEventUtils } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, MathBN, Modules, PaymentActions, ProductStatus } from "@medusajs/framework/utils"
import type { OrderDetailDTO } from "@medusajs/framework/types"
import {
  cancelOrderWorkflow,
  createProductsWorkflow,
  getLastPaymentStatus,
  processPaymentWorkflow,
} from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"
import { createGroupBuyCampaignWorkflow, type CreateGroupBuyCampaignInput } from "../../src/workflows/group-buy/campaign"
import { setGroupBuyCampaignStatusWorkflow } from "../../src/workflows/group-buy/campaign-status"
import { createGroupWorkflow } from "../../src/workflows/group-buy/create-group"
import { GROUP_BUY_GROUP_SUCCEEDED } from "../../src/workflows/group-buy/join-group"
import groupBuyDeadlineJob from "../../src/jobs/group-buy-deadline"
import { confirmGroupBuyMembershipPaymentWorkflow } from "../../src/workflows/group-buy/membership-payment"
import { GROUP_BUY_MODULE } from "../../src/modules/group_buy"
import type GroupBuyModuleService from "../../src/modules/group_buy/service"
import groupBuyPaymentCapturedHandler from "../../src/subscribers/group-buy-payment-captured"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(240 * 1000)

const HOUR = 60 * 60 * 1000
// mock provider ของ Medusa (seed เปิดใน region) — ไม่ออก network
const PROVIDER = "pp_system_default"
const OPS_EMAIL = "gb5-ops@example.com"
// GB-9 กฎข้อ 25 (d): suite นี้ตั้ง OPS_ALERT_EMAIL — คืนค่าเดิมใน afterAll ไม่ให้รั่วไป suite อื่นใน worker เดียวกัน
const SAVED_OPS_ALERT_EMAIL = process.env.OPS_ALERT_EMAIL
// GB-10: admin แปลง draft order เอง (POST /admin/draft-orders/:id/convert-to-order)
const ADMIN_EMAIL = "gb10-admin@example.com"
const ADMIN_PASSWORD = "gb10-password"
const SAVED_SEED_ADMIN = [process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD] as const

// GB-5: payment.captured → membership paid + แปลง draft order (AC-2 ส่วน API, AC-37) และหมดเวลาชำระเงิน (AC-10)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let pk: string
    let regionId: string
    let productXId: string
    let variantX: string
    let variantOdd: string
    let variantStocked: string

    beforeAll(async () => {
      process.env.OPS_ALERT_EMAIL = OPS_EMAIL
      process.env.SEED_ADMIN_EMAIL = ADMIN_EMAIL
      process.env.SEED_ADMIN_PASSWORD = ADMIN_PASSWORD
      const container = getContainer()
      await seedThailand({ container, args: [] })
      pk = await getPublishableKey(container)
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      regionId = (await query.graph({ entity: "region", fields: ["id"] })).data[0].id
      const { data: keys } = await query.graph({
        entity: "api_key",
        fields: ["sales_channels.id"],
        filters: { token: pk },
      })
      // fixture ของ review #100: ฿1,000 −30% → order.total = 699.9999999999999999999983 (raw precision 20 เก็บเป็น 700)
      // และ ฿1,000.07 −30% → 700.049 ที่ raw ยังมี 3 ตำแหน่ง (พิสูจน์การปัดของกฎข้อ 20 จริง)
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "GB-5 product X",
              handle: "gb5-product-x",
              status: ProductStatus.PUBLISHED,
              options: [{ title: "Size", values: ["One", "Odd", "Stocked"] }],
              variants: [
                {
                  title: "One",
                  options: { Size: "One" },
                  manage_inventory: false,
                  prices: [{ currency_code: "thb", amount: 1000 }],
                },
                {
                  title: "Odd",
                  options: { Size: "Odd" },
                  manage_inventory: false,
                  prices: [{ currency_code: "thb", amount: 1000.07 }],
                },
                {
                  title: "Stocked",
                  options: { Size: "Stocked" },
                  manage_inventory: true,
                  prices: [{ currency_code: "thb", amount: 1000 }],
                },
              ],
              sales_channels: [{ id: (keys[0] as any).sales_channels[0].id }],
            },
          ],
        },
      })
      productXId = result[0].id
      variantX = result[0].variants.find((v) => v.title === "One")!.id
      variantOdd = result[0].variants.find((v) => v.title === "Odd")!.id
      variantStocked = result[0].variants.find((v) => v.title === "Stocked")!.id
    })

    afterAll(() => {
      const [email, password] = SAVED_SEED_ADMIN
      email === undefined ? delete process.env.SEED_ADMIN_EMAIL : (process.env.SEED_ADMIN_EMAIL = email)
      password === undefined ? delete process.env.SEED_ADMIN_PASSWORD : (process.env.SEED_ADMIN_PASSWORD = password)
      if (SAVED_OPS_ALERT_EMAIL === undefined) {
        delete process.env.OPS_ALERT_EMAIL
      } else {
        process.env.OPS_ALERT_EMAIL = SAVED_OPS_ALERT_EMAIL
      }
      expect(process.env.OPS_ALERT_EMAIL).toEqual(SAVED_OPS_ALERT_EMAIL)
    })

    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)
    const groupBuy = (): GroupBuyModuleService => getContainer().resolve(GROUP_BUY_MODULE)
    const eventBus = () => getContainer().resolve(Modules.EVENT_BUS)

    // กลุ่ม pool ที่ถึงเป้า (target = จำนวนสมาชิก) ผ่าน store route → GB-4 สร้าง payment collection
    async function succeededGroup(
      members: number,
      data: Partial<CreateGroupBuyCampaignInput> = {},
      variantId = variantX
    ) {
      const { result: campaign } = await createGroupBuyCampaignWorkflow(getContainer()).run({
        input: {
          name: "GB-5 payment",
          target_type: "orders",
          target_value: members,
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
      await setGroupBuyCampaignStatusWorkflow(getContainer()).run({ input: { id: campaign.id, status: "active" } })
      const { result: group } = await createGroupWorkflow(getContainer()).run({
        input: { campaign_id: campaign.id, kind: "pool" },
      })
      const joined: { headers: { headers: Record<string, string> }; order_id: string; membership_id: string }[] = []
      for (let i = 0; i < members; i++) {
        const { token } = await registerCustomer(api, pk, `gb5+${Date.now()}${i}@example.com`, "gb5-password")
        const headers = storeHeadersFor(pk, token)
        const { data: cart } = await api.post(
          "/store/carts",
          { region_id: regionId, items: [{ variant_id: variantId, quantity: 1 }] },
          headers
        )
        const succeeded =
          i === members - 1 ? TestEventUtils.waitSubscribersExecution(GROUP_BUY_GROUP_SUCCEEDED, eventBus()) : null
        const { data: res } = await api.post(
          `/store/group-buy/groups/${group.join_token}/join`,
          { cart_id: cart.cart.id },
          headers
        )
        await succeeded
        joined.push({ headers, order_id: res.membership.order_id, membership_id: res.membership.id })
      }
      return { group, joined }
    }

    // payment_status ไม่ใช่ column — คำนวณด้วย helper เดียวกับ route order ของ Medusa (แบบ GB-6c)
    const orderOf = async (id: string) => {
      const { data } = await query().graph({
        entity: "order",
        fields: ["id", "status", "is_draft_order", "total", "summary.*", "payment_collections.*"],
        filters: { id },
      })
      const order = data[0] as any
      return { ...order, payment_status: getLastPaymentStatus(order as OrderDetailDTO) }
    }

    const membershipOf = async (id: string) => (await groupBuy().listGroupBuyMemberships({ id }))[0]

    // สมาชิกสร้าง session ผ่าน store route ของ Medusa (spec 04 กฎข้อ 22) แล้ว provider แจ้ง captured (เหมือน webhook)
    async function pay(
      member: { headers: { headers: Record<string, string> }; order_id: string },
      events = ["payment.captured", "order.placed"]
    ) {
      const collection = (await orderOf(member.order_id)).payment_collections[0]
      const { data } = await api.post(
        `/store/payment-collections/${collection.id}/payment-sessions`,
        { provider_id: PROVIDER },
        member.headers
      )
      const session = data.payment_collection.payment_sessions[0]
      if ((member as { cancelFirst?: boolean }).cancelFirst) {
        await groupBuy().updateGroupBuyMemberships({
          id: (member as { membership_id?: string }).membership_id!,
          status: "cancelled",
        })
      }
      // order.placed มาจาก convertDraftOrderWorkflow ใน subscriber ของ payment.captured
      const settled = Promise.allSettled(events.map((e) => TestEventUtils.waitSubscribersExecution(e, eventBus())))
      await processPaymentWorkflow(getContainer()).run({
        input: { action: PaymentActions.SUCCESSFUL, data: { session_id: session.id, amount: session.amount } },
      })
      await settled
      return session
    }

    const reemitCaptured = async (sessionId: string) => {
      const { data: payments } = await query().graph({
        entity: "payment",
        fields: ["id"],
        filters: { payment_session_id: sessionId },
      })
      const again = TestEventUtils.waitSubscribersExecution("payment.captured", eventBus())
      await eventBus().emit({ name: "payment.captured", data: { id: payments[0].id } })
      await again.catch(() => undefined)
    }

    const expectOpsAlert = async (member: { order_id: string; membership_id: string }, reason: string) => {
      const alerts = await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ template: "group-buy-paid-without-order", resource_id: member.order_id })
      expect(alerts).toHaveLength(1)
      expect(alerts[0].to).toEqual(OPS_EMAIL)
      expect(alerts[0].data).toEqual(
        expect.objectContaining({ reason, membership_id: member.membership_id, order_id: member.order_id })
      )
      // GB-9 กฎข้อ 25 (b): key ต่อ membership + เหตุ (column มีจริงแต่ NotificationDTO 2.22.1 ไม่ประกาศ field นี้)
      expect((alerts[0] as { idempotency_key?: string }).idempotency_key).toEqual(`${member.membership_id}:${reason}`)
    }

    // GB-10 (กฎข้อ 26): ops แปลงผ่าน route ของ @medusajs/draft-order แล้วรอ subscriber ของ order.placed ทุกตัว
    async function adminConvert(orderId: string) {
      const { data: auth } = await api.post("/auth/user/emailpass", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
      const placed = TestEventUtils.waitSubscribersExecution("order.placed", eventBus())
      const res = await api
        .post(`/admin/draft-orders/${orderId}/convert-to-order`, {}, { headers: { authorization: `Bearer ${auth.token}` } })
        .catch((e) => {
          throw new Error(`${e?.response?.status} ${JSON.stringify(e?.response?.data)}`)
        })
      await placed
      return res.status
    }

    const reemitPlaced = async (orderId: string) => {
      const again = TestEventUtils.waitSubscribersExecution("order.placed", eventBus())
      await eventBus().emit({ name: "order.placed", data: { id: orderId } })
      await again
    }

    const logger = () => getContainer().resolve(ContainerRegistrationKeys.LOGGER)
    const loggedWith = (spy: jest.SpyInstance, ...parts: string[]) =>
      spy.mock.calls.some(([message]) => parts.every((p) => String(message).includes(p)))

    async function stockedVariantLevels(quantity: number) {
      const { data: variants } = await query().graph({
        entity: "product_variant",
        fields: ["inventory_items.inventory_item_id"],
        filters: { id: variantStocked },
      })
      const { data: locations } = await query().graph({ entity: "stock_location", fields: ["id"] })
      const inventoryItemId = (variants[0] as any).inventory_items[0].inventory_item_id
      return locations.map((l) => ({ inventory_item_id: inventoryItemId, location_id: l.id, stocked_quantity: quantity }))
    }

    it("AC-44: convert failed (out of stock) → ops restocks and converts via admin → membership paid; order.placed again is a no-op", async () => {
      const inventory = getContainer().resolve(Modules.INVENTORY)
      await inventory.createInventoryLevels(await stockedVariantLevels(1))
      const { joined } = await succeededGroup(1, {}, variantStocked)
      const [member] = joined
      await inventory.updateInventoryLevels(await stockedVariantLevels(0))
      await pay(member, ["payment.captured"])
      expect((await membershipOf(member.membership_id)).status).toEqual("awaiting_payment")
      expect((await orderOf(member.order_id)).is_draft_order).toBe(true)

      await inventory.updateInventoryLevels(await stockedVariantLevels(1))
      expect(await adminConvert(member.order_id)).toEqual(200)

      expect((await orderOf(member.order_id)).is_draft_order).toBe(false)
      expect((await membershipOf(member.membership_id)).status).toEqual("paid")
      const error = jest.spyOn(logger(), "error")
      await reemitPlaced(member.order_id)
      expect((await membershipOf(member.membership_id)).status).toEqual("paid")
      expect(loggedWith(error, member.membership_id)).toBe(false)
      error.mockRestore()
    })

    it("AC-44: admin converts while the collection is not completed → membership unchanged, info logged", async () => {
      const { joined } = await succeededGroup(1)
      const [member] = joined
      const info = jest.spyOn(logger(), "info")
      expect(await adminConvert(member.order_id)).toEqual(200)

      expect((await orderOf(member.order_id)).is_draft_order).toBe(false)
      expect((await membershipOf(member.membership_id)).status).toEqual("awaiting_payment")
      expect(loggedWith(info, "group-buy-order-placed", member.membership_id, "noop")).toBe(true)
      info.mockRestore()
    })

    it("AC-44: normal GB-5 path (capture → paid → convert → order.placed) → GB-10 subscriber is a no-op under the membership lock; order-placed email still sent", async () => {
      const { joined } = await succeededGroup(1)
      const [member] = joined
      const info = jest.spyOn(logger(), "info")
      const error = jest.spyOn(logger(), "error")
      await pay(member)

      expect((await membershipOf(member.membership_id)).status).toEqual("paid")
      expect(loggedWith(info, "group-buy-order-placed", member.membership_id, "noop")).toBe(true)
      expect(loggedWith(error, member.membership_id)).toBe(false)
      expect(
        await getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ template: "order-placed", resource_id: member.order_id })
      ).toHaveLength(1)
      info.mockRestore()
      error.mockRestore()
    })

    it.each([
      ["฿1,000 (review #100)", () => variantX, 700],
      ["฿1,000.07", () => variantOdd, 700.05],
    ])("AC-37 + AC-2 (API) %s: collection = order.total rounded to 2 dp; capture completes it, converts the draft order, membership paid", async (_, variant, expected) => {
      const { joined } = await succeededGroup(1, {}, variant())
      const [member] = joined
      const before = await orderOf(member.order_id)
      // raw_amount = ค่าที่เก็บจริง (amount ที่ Query คืนเป็น number ถูกปัดโดย JS แล้ว)
      const amount = before.payment_collections[0].raw_amount
      // กฎข้อ 20: total ดิบมีทศนิยมเกิน 2 ตำแหน่ง แต่ collection = ปัด half-up
      expect(MathBN.convert(before.total).decimalPlaces()).toBeGreaterThan(2)
      expect(MathBN.convert(amount).decimalPlaces()).toBeLessThanOrEqual(2)
      expect(MathBN.eq(amount, MathBN.convert(before.total, 2))).toBe(true)
      expect(MathBN.eq(amount, expected)).toBe(true)

      const session = await pay(member)
      expect(MathBN.eq(session.amount, expected)).toBe(true)

      const after = await orderOf(member.order_id)
      expect(after.payment_collections[0].status).toEqual("completed")
      expect(after.is_draft_order).toBe(false)
      expect(after.status).toEqual("pending")
      expect(after.payment_status).toEqual("captured")
      // เศษ < 0.005 ใน summary ไม่ทำให้สถานะผิด
      expect(MathBN.lt(MathBN.abs(after.summary.pending_difference), 0.005)).toBe(true)
      expect((await membershipOf(member.membership_id)).status).toEqual("paid")
    })

    // spec 07 AC-71 (OPS-47, กฎข้อ 27k): 2.23.0 ให้ `registerUsage` throw เมื่อ promotion ไม่ active — ช่วงชำระของกลุ่มเลย ends_at
    // ของ campaign (ที่ `GB-<token>` อยู่) ได้ จึงต้องได้ order ปกติ (convertDraftOrderWorkflow ไม่ register usage — core-flows 2.23.1)
    it("AC-71: paid after the campaign of GB-<token> ended → normal order and membership paid", async () => {
      const { group, joined } = await succeededGroup(1)
      const [member] = joined
      const promotions = getContainer().resolve(Modules.PROMOTION)
      const [promotion] = await promotions.listPromotions({ code: `GB-${group.join_token}` }, { relations: ["campaign"] })
      await promotions.updateCampaigns({ id: promotion.campaign!.id, ends_at: new Date(Date.now() - 60 * 1000) })
      // listActivePromotions อยู่นอก interface (เช็กลิสต์ bump ข้อ 1/21) — ยืนยันว่า promotion หมดเวลาจริงก่อนจ่าย
      const active = await (
        promotions as unknown as { listActivePromotions: (f: object) => Promise<unknown[]> }
      ).listActivePromotions({ code: promotion.code })
      expect(active).toEqual([])

      await pay(member)

      const after = await orderOf(member.order_id)
      expect(after.is_draft_order).toBe(false)
      expect(after.status).toEqual("pending")
      expect(after.payment_status).toEqual("captured")
      expect((await membershipOf(member.membership_id)).status).toEqual("paid")
    })

    it("payment.captured twice is idempotent: membership stays paid and the order is converted once", async () => {
      const { joined } = await succeededGroup(1)
      const [member] = joined
      const session = await pay(member)
      const placed = await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ template: "order-placed", resource_id: member.order_id })

      const { data: payments } = await query().graph({
        entity: "payment",
        fields: ["id"],
        filters: { payment_session_id: session.id },
      })
      const again = TestEventUtils.waitSubscribersExecution("payment.captured", eventBus())
      await eventBus().emit({ name: "payment.captured", data: { id: payments[0].id } })
      await again

      expect((await membershipOf(member.membership_id)).status).toEqual("paid")
      expect((await orderOf(member.order_id)).is_draft_order).toBe(false)
      expect(placed).toHaveLength(1)
      expect(
        await getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ template: "order-placed", resource_id: member.order_id })
      ).toHaveLength(1)
    })

    it("out of stock at convert: convertDraftOrderWorkflow fails → membership compensated back to awaiting_payment, order stays draft", async () => {
      const container = getContainer()
      const { data: variants } = await query().graph({
        entity: "product_variant",
        fields: ["inventory_items.inventory_item_id"],
        filters: { id: variantStocked },
      })
      const { data: locations } = await query().graph({ entity: "stock_location", fields: ["id"] })
      const inventoryItemId = (variants[0] as any).inventory_items[0].inventory_item_id
      const inventory = container.resolve(Modules.INVENTORY)
      await inventory.createInventoryLevels(
        locations.map((l) => ({ inventory_item_id: inventoryItemId, location_id: l.id, stocked_quantity: 1 }))
      )
      const { joined } = await succeededGroup(1, {}, variantStocked)
      const [member] = joined
      // สต็อกหมดระหว่างรอชำระ (draft order ไม่จอง inventory — กฎข้อ 6)
      await inventory.updateInventoryLevels(
        locations.map((l) => ({ inventory_item_id: inventoryItemId, location_id: l.id, stocked_quantity: 0 }))
      )

      const session = await pay(member, ["payment.captured"])
      const { errors } = await confirmGroupBuyMembershipPaymentWorkflow(container).run({
        input: { membership_id: member.membership_id },
        throwOnError: false,
      })

      expect(errors[0]?.error?.message).toMatch(/Not enough stock/)
      expect((await membershipOf(member.membership_id)).status).toEqual("awaiting_payment")
      const order = await orderOf(member.order_id)
      expect(order.is_draft_order).toBe(true)
      expect(order.payment_collections[0].status).toEqual("completed")
      // review #185: เงินเข้าแล้วแต่ไม่มี order → alert ถึง ops (spec 06 กฎข้อ 7D) ครั้งเดียวแม้ event ซ้ำ
      await reemitCaptured(session.id)
      await expectOpsAlert(member, "convert_failed")
    })

    it("orphan: payment captured after the membership was cancelled → ops alert once, membership stays cancelled", async () => {
      const { joined } = await succeededGroup(1)
      const [member] = joined
      // จำลองว่า job หมดเวลายกเลิก membership ไปก่อนที่ capture จะมาถึง (เช่นพร้อมเพย์จ่ายช้า)
      const pending = { ...member, cancelFirst: true }
      const session = await pay(pending, ["payment.captured"])
      await reemitCaptured(session.id)

      expect((await membershipOf(member.membership_id)).status).toEqual("cancelled")
      expect((await orderOf(member.order_id)).is_draft_order).toBe(true)
      await expectOpsAlert(member, "membership_cancelled")
    })

    // PAY-24 (spec 06 กฎข้อ 27, AC-37): alert ผ่าน sendOpsAlert — ส่งล้มที่ provider ของ Notification module แล้ว event ถัดไปส่งใหม่ได้อีเมลเดียว
    it("orphan alert email fails at the notification provider once → re-emit sends exactly one success email, a third emit sends nothing", async () => {
      const { joined } = await succeededGroup(1)
      const [member] = joined
      const providers = (getContainer().resolve(Modules.NOTIFICATION) as any).notificationProviderService_
      const realSend = providers.send.bind(providers)
      let failed = false
      const send = jest.spyOn(providers, "send").mockImplementation((async (provider: unknown, n: { template?: string }) => {
        if (n?.template === "group-buy-paid-without-order" && !failed) {
          failed = true
          throw new Error("resend down")
        }
        return realSend(provider, n)
      }) as any)
      try {
        const pending = { ...member, cancelFirst: true }
        const session = await pay(pending, ["payment.captured"])
        expect(failed).toBe(true)
        await reemitCaptured(session.id)
        await reemitCaptured(session.id)

        const alertSends = send.mock.calls.filter(([, n]) => (n as { template?: string })?.template === "group-buy-paid-without-order")
        expect(alertSends).toHaveLength(2)
        await expectOpsAlert(member, "membership_cancelled")
        const [alert] = await getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ template: "group-buy-paid-without-order", resource_id: member.order_id })
        expect(alert.status).toEqual("success")
      } finally {
        send.mockRestore()
      }
    })

    it("AC-10: pay_within_hours=1 — after the deadline the job cancels the unpaid member's order with a 'payment expired' email; the paid member is untouched", async () => {
      const { group, joined } = await succeededGroup(2, { pay_within_hours: 1 })
      const [paid, unpaid] = joined
      const g = (await groupBuy().listGroupBuyGroups({ id: group.id }))[0]
      expect(new Date(g.pay_deadline_at!).getTime() - new Date(g.succeeded_at!).getTime()).toEqual(HOUR)
      await pay(paid)

      // ยังไม่ถึงกำหนด → job ไม่แตะ
      await groupBuyDeadlineJob(getContainer())
      expect((await membershipOf(unpaid.membership_id)).status).toEqual("awaiting_payment")

      // 1 ชม. ผ่านไป
      await groupBuy().updateGroupBuyGroups({ id: group.id, pay_deadline_at: new Date(Date.now() - 1000) })
      await groupBuyDeadlineJob(getContainer())
      await groupBuyDeadlineJob(getContainer())

      expect((await membershipOf(unpaid.membership_id)).status).toEqual("cancelled")
      const cancelled = await orderOf(unpaid.order_id)
      expect(cancelled.status).toEqual("canceled")
      expect(cancelled.payment_collections[0].status).toEqual("canceled")
      const emails = await getContainer()
        .resolve(Modules.NOTIFICATION)
        .listNotifications({ template: "group-buy-payment-expired", channel: "email" })
      expect(emails.map((n) => n.resource_id)).toEqual([unpaid.order_id])

      expect((await membershipOf(paid.membership_id)).status).toEqual("paid")
      const kept = await orderOf(paid.order_id)
      expect(kept.status).toEqual("pending")
      expect(kept.is_draft_order).toBe(false)
      expect(kept.payment_status).toEqual("captured")
    })
    // GB-21 กฎข้อ 44 (ADR-024 c, AC-63): เงินเข้าหลัง membership ถูกยกเลิก → คืนเงินอัตโนมัติด้วย refundPaymentsWorkflow ของ Medusa
    // (ไม่ mock workflow — mock เฉพาะ provider `pp_system_default` และ notification เป็น local ของ test)
    describe("GB-21: refund a payment captured after the membership was cancelled", () => {
      const REFUND_NOTE = "Refunded: group buy membership cancelled"
      const payments = () => getContainer().resolve(Modules.PAYMENT)
      // provider จริงที่ Payment module เรียก (refundPaymentFromProvider_) — spy ที่ชั้น provider ไม่ใช่ workflow
      const provider = () => (payments() as any).paymentProviderService_.retrieveProvider(PROVIDER)

      afterEach(() => {
        jest.restoreAllMocks()
      })

      // session ถูกสร้างก่อนหมดเวลา แล้วถูกยกเลิกด้วยเส้นทางเดียวกับ job หมดเวลาชำระ (membership cancelled + cancelOrderWorkflow)
      // เรียก cancelOrderWorkflow ตรงแทน job เพื่อให้ session เดิมยังอยู่ (GB-20 ลบ session ใน job — race ที่ ADR-024 ยอมรับ)
      async function cancelledWithOpenSession() {
        const { joined } = await succeededGroup(1)
        const [member] = joined
        const collection = (await orderOf(member.order_id)).payment_collections[0]
        const { data } = await api.post(
          `/store/payment-collections/${collection.id}/payment-sessions`,
          { provider_id: PROVIDER },
          member.headers
        )
        const session = data.payment_collection.payment_sessions[0]
        await groupBuy().updateGroupBuyMemberships({ id: member.membership_id, status: "cancelled" })
        await cancelOrderWorkflow(getContainer()).run({ input: { order_id: member.order_id } })
        const order = await orderOf(member.order_id)
        expect(order.status).toEqual("canceled")
        expect(order.payment_collections[0].status).toEqual("canceled")
        return { member, session }
      }

      const capture = async (session: { id: string; amount: unknown }) => {
        const captured = TestEventUtils.waitSubscribersExecution("payment.captured", eventBus())
        await processPaymentWorkflow(getContainer()).run({
          input: { action: PaymentActions.SUCCESSFUL, data: { session_id: session.id, amount: session.amount as number } },
        })
        await captured
      }

      const paymentOf = async (sessionId: string) => {
        const { data } = await query().graph({
          entity: "payment",
          fields: ["id", "captures.raw_amount", "refunds.raw_amount", "refunds.note", "refunds.status"],
          filters: { payment_session_id: sessionId },
        })
        return data[0] as any
      }

      // order transaction ของ refundPaymentsWorkflow (addOrderTransactionStep, reference "refund") — ถ้าไม่มี lock ของเรา รอบที่สองผ่าน
      // validatePaymentsRefundStep (อ่านก่อนตัวแรก commit) แล้วเพิ่ม transaction −ยอด ซ้ำแม้ refund ที่ module ล้ม (review #428)
      const refundTransactionsOf = async (orderId: string, paymentId: string) => {
        const { data } = await query().graph({
          entity: "order",
          fields: ["id", "transactions.id", "transactions.reference", "transactions.reference_id"],
          filters: { id: orderId },
        })
        const transactions: { reference: string; reference_id: string }[] = (data[0] as any)?.transactions ?? []
        return transactions.filter((t) => t.reference === "refund" && t.reference_id === paymentId)
      }

      const alertOf = async (orderId: string) =>
        getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ template: "group-buy-paid-without-order", resource_id: orderId })

      const sumRaw = (rows: { raw_amount: unknown }[]) =>
        rows.reduce((total, r) => MathBN.add(total, MathBN.convert(r.raw_amount as any)), MathBN.convert(0))

      it("AC-63 (a): cancelled draft order captured later → one refund of the captured amount with the note, alert says refunded", async () => {
        const { member, session } = await cancelledWithOpenSession()
        const refund = jest.spyOn(provider(), "refundPayment")

        await capture(session)

        const payment = await paymentOf(session.id)
        expect(payment.refunds).toHaveLength(1)
        expect(MathBN.eq(sumRaw(payment.refunds), sumRaw(payment.captures))).toBe(true)
        expect(MathBN.gt(sumRaw(payment.captures), 0)).toBe(true)
        expect(payment.refunds[0].note).toEqual(REFUND_NOTE)
        expect(refund).toHaveBeenCalledTimes(1)
        expect((await membershipOf(member.membership_id)).status).toEqual("cancelled")
        const alerts = await alertOf(member.order_id)
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(
          expect.objectContaining({ reason: "membership_cancelled", payment_id: payment.id, refund_result: "refunded" })
        )
      })

      it("AC-63 (b): payment.captured handled twice concurrently → refunded once (total = captured), provider called once", async () => {
        const { member, session } = await cancelledWithOpenSession()
        // capture ผ่าน Payment module (ไม่ emit event) แล้วเรียก subscriber พร้อมกัน 2 ครั้ง = event ซ้ำที่มาพร้อมกัน
        await payments().authorizePaymentSession(session.id, {})
        const { id: paymentId } = await paymentOf(session.id)
        await payments().capturePayment({ payment_id: paymentId })
        const refund = jest.spyOn(provider(), "refundPayment")

        // GB-31 (spec 04 กฎข้อ 57a, AC-74a): บังคับให้สองรอบซ้อนกันด้วยสัญญาณจริง ไม่พึ่งจังหวะ —
        // รอบแรกถูกพักที่ Payment module refundPayment (ก่อนสร้าง refund row) จนกว่ารอบที่สองจะ
        // (1) พยายามเอา lock ของ payment เดียวกัน (มี lock: รอจนรอบแรกปล่อย แล้วอ่านยอดคงเหลือ 0 → noop) หรือ
        // (2) มาถึง refundPayment เอง (ไม่มี lock: อ่านยอดคงเหลือ > 0 พร้อมกับรอบแรก แล้วยิง refund ซ้ำ — ที่ไม่คืนเงินสองครั้ง
        //     เป็นเพราะ row lock ใน Payment module + การกันซ้ำของ addOrderTransactionStep ไม่ใช่ lock ของเรา)
        // mutation ถอด acquireLockStep/releaseLockStep → (2) → assertion lockAttempts/moduleRefunds/noop ล้ม
        const lockKey = `group_buy:refund:${paymentId}`
        let overlap!: () => void
        const overlapped = new Promise<void>((resolve) => (overlap = resolve))
        const locking = getContainer().resolve(Modules.LOCKING)
        const acquire = locking.acquire.bind(locking)
        let lockAttempts = 0
        jest.spyOn(locking, "acquire").mockImplementation((async (keys: string | string[], ...rest: any[]) => {
          if ([keys].flat().includes(lockKey) && ++lockAttempts >= 2) {
            overlap()
          }
          return (acquire as any)(keys, ...rest)
        }) as any)
        const paymentModule = payments()
        const refundPayment = paymentModule.refundPayment.bind(paymentModule)
        let moduleRefunds = 0
        jest.spyOn(paymentModule, "refundPayment").mockImplementation((async (data: any, ...rest: any[]) => {
          if (++moduleRefunds === 1) {
            await overlapped
          } else {
            overlap()
          }
          return (refundPayment as any)(data, ...rest)
        }) as any)

        const info = jest.spyOn(logger(), "info")
        const handle = () =>
          groupBuyPaymentCapturedHandler({
            event: { name: "payment.captured", data: { id: paymentId } },
            container: getContainer(),
          } as any)

        await Promise.all([handle(), handle()])
        // รอบที่สองไม่ถึง Payment module และจบเป็น noop ใต้ lock หลังแย่ง lock ขณะรอบแรกถืออยู่ (ซ้อนกันจริง)
        expect(moduleRefunds).toEqual(1)
        expect(loggedWith(info, `payment_id=${paymentId}`, "already fully refunded")).toBe(true)
        expect(lockAttempts).toBeGreaterThanOrEqual(2)

        const payment = await paymentOf(session.id)
        // นับเฉพาะ refund ที่ provider ยืนยันแล้ว (review #428) — refund ที่ล้มถูก soft-delete ส่วน pending ไม่ใช่เงินที่คืนจริง
        const succeeded = payment.refunds.filter((r: { status: string }) => r.status === "succeeded")
        expect(succeeded).toHaveLength(1)
        expect(payment.refunds).toHaveLength(1)
        expect(MathBN.eq(sumRaw(succeeded), sumRaw(payment.captures))).toBe(true)
        expect(refund).toHaveBeenCalledTimes(1)
        expect(await refundTransactionsOf(member.order_id, paymentId)).toHaveLength(1)
        const alerts = await alertOf(member.order_id)
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(expect.objectContaining({ refund_result: "refunded" }))
      })

      it("AC-63 (c): provider refund throws (nothing recorded) → subscriber does not throw, alert says refund_failed", async () => {
        const { member, session } = await cancelledWithOpenSession()
        jest.spyOn(provider(), "refundPayment").mockRejectedValue(new Error("provider down"))

        await capture(session)

        const payment = await paymentOf(session.id)
        expect(payment.refunds ?? []).toHaveLength(0)
        const alerts = await alertOf(member.order_id)
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(expect.objectContaining({ refund_result: "refund_failed" }))
      })

      it("AC-63 (c2): workflow throws after the provider refunded and the refund was recorded → alert says refunded, warn logged", async () => {
        const { member, session } = await cancelledWithOpenSession()
        // addOrderTransactionStep ของ refundPaymentsWorkflow ทำงานหลัง refundPaymentsStep (refund ที่ provider + บันทึกแล้ว)
        // ล้มเฉพาะ transaction ของ refund — capture-payment-workflow ใช้ step เดียวกันกับ reference "capture"
        const orders = getContainer().resolve(Modules.ORDER)
        const addTransactions = orders.addOrderTransactions.bind(orders)
        jest.spyOn(orders, "addOrderTransactions").mockImplementation((async (data: any, ...rest: any[]) => {
          if ([data].flat().some((trx: { reference?: string }) => trx.reference === "refund")) {
            throw new Error("order transaction failed")
          }
          return (addTransactions as any)(data, ...rest)
        }) as any)
        const warn = jest.spyOn(logger(), "warn")

        await capture(session)

        const payment = await paymentOf(session.id)
        expect(payment.refunds).toHaveLength(1)
        const alerts = await alertOf(member.order_id)
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(expect.objectContaining({ refund_result: "refunded" }))
        expect(loggedWith(warn, "order transaction failed")).toBe(true)
      })

      it("AC-63 (d): convert_failed → no refund (manual, AC-43/44 unchanged)", async () => {
        const inventory = getContainer().resolve(Modules.INVENTORY)
        await inventory.createInventoryLevels(await stockedVariantLevels(1))
        const { joined } = await succeededGroup(1, {}, variantStocked)
        const [member] = joined
        await inventory.updateInventoryLevels(await stockedVariantLevels(0))
        const refund = jest.spyOn(provider(), "refundPayment")

        const session = await pay(member, ["payment.captured"])

        expect((await paymentOf(session.id)).refunds ?? []).toHaveLength(0)
        expect(refund).not.toHaveBeenCalled()
        const alerts = await alertOf(member.order_id)
        expect(alerts).toHaveLength(1)
        expect(alerts[0].data).toEqual(expect.objectContaining({ reason: "convert_failed" }))
        expect((alerts[0].data as Record<string, unknown>).refund_result).toBeUndefined()
      })
    })
  },
})
