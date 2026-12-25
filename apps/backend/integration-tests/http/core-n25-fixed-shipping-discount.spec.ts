import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createProductsWorkflow, createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import seedThailand from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"
import { FIXED_SHIPPING_DISCOUNT_MESSAGE } from "../../src/api/admin/promotions/fixed-tax-inclusive"
import promotionFixedShippingReport from "../../src/migration-scripts/promotion-fixed-shipping-report"
import winston from "winston"
import { createAdminUser } from "../helpers/admin"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"

jest.setTimeout(180 * 1000)

// CORE-N25 (spec 01 กฎข้อ 205, AC-581–582): ส่วนลดค่าส่งแบบ fixed ในสกุลรวมภาษี (THB ของ seed)
// fixture: สินค้า ฿1,070 qty 1 + ค่าส่ง Standard ฿10 รวม VAT ของ seed
const SHIPPING_ADDRESS = {
  first_name: "Somchai",
  last_name: "Jaidee",
  address_1: "1 Sukhumvit Rd",
  city: "Bangkok",
  postal_code: "10110",
  country_code: "th",
}

// error ของ axios มี req/res วนกัน — jest worker serialize ไม่ได้ ห่อเหลือ status/body
const plain = (what: string) => (e: { response?: { status?: number; data?: unknown } }) => {
  throw new Error(`${what}: ${e.response?.status} ${JSON.stringify(e.response?.data)}`)
}
type Res = { status: number; data: any }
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
const THAI = /[\u0E00-\u0E7F]/

// รูป body ของฟอร์มสร้างของ dashboard 2.23.1 (ส่ง is_tax_inclusive เสมอ)
const createBody = (code: string, type: "fixed" | "percentage", value: number, target_type = "shipping_methods") => ({
  code,
  type: "standard",
  status: "active",
  is_automatic: false,
  is_tax_inclusive: false,
  rules: [],
  application_method: {
    type,
    target_type,
    allocation: "each",
    max_quantity: 1,
    value,
    ...(type === "fixed" ? { currency_code: "thb" } : {}),
    target_rules: [],
    buy_rules: [],
  },
})

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let pk: string
    let regionId: string
    let variantId: string
    let adminHeaders: { headers: Record<string, string> }

    beforeAll(async () => {
      await seedThailand({ container: getContainer(), args: [] })
    })

    // runner reset DB ก่อนทุก test — สร้าง admin, สินค้าใหม่ในแต่ละ test
    beforeEach(async () => {
      const container = getContainer()
      pk = await getPublishableKey(container)
      const admin = await createAdminUser(container, `coren25-${Date.now()}@example.com`)
      adminHeaders = { headers: admin.headers }
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: regions } = await query.graph({ entity: "region", fields: ["id"] })
      regionId = regions[0].id
      const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id"] })
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "CORE-N25 Tee 1070",
              handle: `core-n25-tee-1070-${Date.now()}`,
              status: "published",
              options: [{ title: "Size", values: ["One"] }],
              variants: [
                {
                  title: "One",
                  manage_inventory: false,
                  options: { Size: "One" },
                  prices: [{ currency_code: "thb", amount: 1070 }],
                },
              ],
              sales_channels: channels.map((c) => ({ id: c.id })),
            },
          ],
        },
      })
      variantId = result[0].variants![0].id
    })

    const graphMethod = async (id: string) => {
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({
          entity: "promotion",
          fields: ["id", "updated_at", "status", "application_method.type", "application_method.value"],
          filters: { id },
        })
      return data[0]
    }

    /** promotion ค่าส่งสร้างด้วย workflow ตรง (ไม่ผ่าน route — แบบของเดิม) */
    const createShippingPromotion = async (
      code: string,
      type: "fixed" | "percentage",
      value: number,
      is_tax_inclusive: boolean,
      status: "active" | "inactive" = "active"
    ) => {
      const { result } = await createPromotionsWorkflow(getContainer()).run({
        input: {
          promotionsData: [
            {
              code,
              type: "standard",
              status,
              is_automatic: false,
              is_tax_inclusive,
              application_method: {
                type,
                target_type: "shipping_methods",
                allocation: "each",
                max_quantity: 1,
                value,
                ...(type === "fixed" ? { currency_code: "thb" } : {}),
              },
            },
          ],
        },
      })
      return result[0].id
    }

    /** cart ใหม่ของลูกค้าเจ้าของ cart + ค่าส่ง Standard แล้วใช้โค้ด → ยอดค่าส่ง */
    const shippingOf = async (code: string) => {
      const email = `coren25+${Date.now()}${Math.random()}@example.com`
      const { token } = await registerCustomer(api, pk, email, "coren25-password").catch(plain("register"))
      const store = storeHeadersFor(pk, token)
      const { data: created } = await api
        .post(
          "/store/carts",
          { region_id: regionId, shipping_address: SHIPPING_ADDRESS, items: [{ variant_id: variantId, quantity: 1 }] },
          store
        )
        .catch(plain("create cart"))
      const cartId = created.cart.id
      const { data: options } = await api
        .get(`/store/shipping-options?cart_id=${cartId}`, store)
        .catch(plain("shipping options"))
      const standard = options.shipping_options.find((o: { name: string }) => o.name === "Standard")
      const { data: before } = await api
        .post(`/store/carts/${cartId}/shipping-methods`, { option_id: standard.id }, store)
        .catch(plain("shipping method"))
      expect(Number(before.cart.shipping_total)).toBeCloseTo(10, 2)
      const { data: after } = await api
        .post(`/store/carts/${cartId}/promotions`, { promo_codes: [code] }, store)
        .catch(plain("apply promotion"))
      expect(after.cart.promotions.map((p: { code: string }) => p.code)).toEqual([code])
      return {
        shipping_discount_total: Number(after.cart.shipping_discount_total),
        shipping_total: Number(after.cart.shipping_total),
      }
    }

    describe("AC-581 (1): probe พฤติกรรมของ 2.23.1 — fixed ฿5 ค่าส่ง Standard ฿10 รวม VAT", () => {
      // ผล probe บน 2.23.1 (evidence `docs/evidence/r73/CORE-N25-tests.txt`): ทั้ง true/false หัก 5.35 (= 5 × 1.07) ค่าส่งเหลือ 4.65
      // — `compute-actions/shipping-methods.js` คิดจาก method.subtotal (ก่อนภาษี) และไม่อ่าน is_tax_inclusive (medusajs/medusa#16996, #14819)
      // ถ้า bump Medusa แล้ว test นี้ล้ม = upstream แก้แล้ว → ทบทวนกฎข้อ 205 (ถอด 400 / ขยายกฎข้อ 198)
      it.each([true, false])("is_tax_inclusive = %s → หักเกิน: ส่วนลดค่าส่ง 5.35 ไม่ใช่ 5", async (inclusive) => {
        const code = `CN25-PROBE-${String(inclusive).toUpperCase()}`
        await createShippingPromotion(code, "fixed", 5, inclusive)
        const result = await shippingOf(code)
        // eslint-disable-next-line no-console
        console.log(`CORE-N25 probe is_tax_inclusive=${inclusive}: ${JSON.stringify(result)}`)
        expect(result.shipping_discount_total).not.toBeCloseTo(5, 2)
        expect(result.shipping_discount_total).toBeCloseTo(5.35, 2)
        expect(result.shipping_total).toBeCloseTo(4.65, 2)
      })
    })

    describe("AC-581 (2): route ของ Medusa ปฏิเสธ fixed ค่าส่งของ THB (กฎข้อ 205b)", () => {
      it("POST /admin/promotions fixed shipping_methods THB → 400 NOT_ALLOWED + ข้อความไทย/อังกฤษ และไม่สร้าง", async () => {
        const res = await settle(api.post("/admin/promotions", createBody("CN25-FIXED", "fixed", 5), adminHeaders))
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("not_allowed")
        expect(res.data.message).toEqual(FIXED_SHIPPING_DISCOUNT_MESSAGE)
        expect(res.data.message).toMatch(THAI)
        const { data } = await getContainer()
          .resolve(ContainerRegistrationKeys.QUERY)
          .graph({ entity: "promotion", fields: ["id"], filters: { code: "CN25-FIXED" } })
        expect(data).toHaveLength(0)
      })

      it("percentage 100% shipping_methods → 200 และค่าส่ง = 0", async () => {
        const res = await settle(api.post("/admin/promotions", createBody("CN25-FREE", "percentage", 100), adminHeaders))
        expect(res.status).toEqual(200)
        const result = await shippingOf("CN25-FREE")
        expect(result.shipping_discount_total).toBeCloseTo(10, 2)
        expect(result.shipping_total).toBeCloseTo(0, 2)
      })

      it("POST /admin/promotions/:id ของ fixed ค่าส่งเดิม ด้วย body รูปฟอร์มแก้ (ไม่มี target_type) → 400", async () => {
        const id = await createShippingPromotion("CN25-LEGACY", "fixed", 5, false)
        const before = await graphMethod(id)
        const res = await settle(
          api.post(
            `/admin/promotions/${id}`,
            {
              code: "CN25-LEGACY",
              status: "active",
              is_automatic: false,
              is_tax_inclusive: false,
              application_method: { value: 7, type: "fixed", allocation: "each", max_quantity: 1 },
            },
            adminHeaders
          )
        )
        expect(res.status).toEqual(400)
        expect(res.data.message).toEqual(FIXED_SHIPPING_DISCOUNT_MESSAGE)
        const after = await graphMethod(id)
        expect(Number(after.application_method!.value)).toEqual(Number(before.application_method!.value))
      })

      // กฎข้อ 205e (owner 2026-12-25 ทาง ก): update ที่ status ผลลัพธ์ไม่ใช่ active ผ่าน — ปิดใช้งาน/แก้ตอนปิด; เปิดกลับ = 400
      describe("กฎข้อ 205e: fixed ค่าส่งเดิมปิดใช้งานได้ เปิดกลับไม่ได้", () => {
        const editDetails = (code: string, status: string) => ({
          code,
          status,
          is_automatic: false,
          is_tax_inclusive: false,
          application_method: { value: 5, type: "fixed", allocation: "each", max_quantity: 1 },
        })

        it("active → { status: inactive } ผ่าน และใน DB เป็น inactive", async () => {
          const id = await createShippingPromotion("CN25-OFF", "fixed", 5, false)
          const res = await settle(api.post(`/admin/promotions/${id}`, { status: "inactive" }, adminHeaders))
          expect(res.status).toEqual(200)
          expect((await graphMethod(id)).status).toEqual("inactive")
        })

        it("inactive → แก้ code (ไม่ส่ง status) ผ่าน", async () => {
          const id = await createShippingPromotion("CN25-OFF-RENAME", "fixed", 5, false, "inactive")
          const res = await settle(api.post(`/admin/promotions/${id}`, { code: "CN25-OFF-RENAMED" }, adminHeaders))
          expect(res.status).toEqual(200)
          expect(res.data.promotion.code).toEqual("CN25-OFF-RENAMED")
          expect((await graphMethod(id)).status).toEqual("inactive")
        })

        it("inactive → { status: active } → 400 ข้อความเดิม และคง inactive", async () => {
          const id = await createShippingPromotion("CN25-OFF-ON", "fixed", 5, false, "inactive")
          const res = await settle(api.post(`/admin/promotions/${id}`, { status: "active" }, adminHeaders))
          expect(res.status).toEqual(400)
          expect(res.data.message).toEqual(FIXED_SHIPPING_DISCOUNT_MESSAGE)
          expect((await graphMethod(id)).status).toEqual("inactive")
        })

        it("ฟอร์ม Edit details (มี application_method) ตอน inactive ผ่าน; ส่ง status active ในฟอร์ม → 400", async () => {
          const id = await createShippingPromotion("CN25-OFF-EDIT", "fixed", 5, false, "inactive")
          const ok = await settle(api.post(`/admin/promotions/${id}`, editDetails("CN25-OFF-EDIT", "inactive"), adminHeaders))
          expect(ok.status).toEqual(200)
          const on = await settle(api.post(`/admin/promotions/${id}`, editDetails("CN25-OFF-EDIT", "active"), adminHeaders))
          expect(on.status).toEqual(400)
          expect(on.data.message).toEqual(FIXED_SHIPPING_DISCOUNT_MESSAGE)
        })

        it("create fixed ค่าส่งที่ status inactive/draft ยังถูกปฏิเสธ (กฎข้อ 205b)", async () => {
          for (const status of ["inactive", "draft"]) {
            const body = { ...createBody(`CN25-NEW-${status.toUpperCase()}`, "fixed", 5), status }
            const res = await settle(api.post("/admin/promotions", body, adminHeaders))
            expect(res.status).toEqual(400)
            expect(res.data.message).toEqual(FIXED_SHIPPING_DISCOUNT_MESSAGE)
          }
        })
      })

      it("fixed items ของ THB ยังสร้างผ่าน route ได้ (กฎข้อ 198 — ตั้ง is_tax_inclusive: true)", async () => {
        const res = await settle(api.post("/admin/promotions", createBody("CN25-ITEMS", "fixed", 100, "items"), adminHeaders))
        expect(res.status).toEqual(200)
        expect(res.data.promotion.is_tax_inclusive).toBe(true)
      })
    })

    describe("AC-582: migration script promotion-fixed-shipping-report (กฎข้อ 205c)", () => {
      /** ดักที่ transport ของ winston (ทุก log ผ่านทั้ง in-band และ jest worker — แบบ line-email-request.spec.ts) */
      const captureLogs = async (run: () => Promise<void>) => {
        const logged: string[] = []
        const spies: jest.SpyInstance[] = []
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
          await run()
        } finally {
          spies.forEach((s) => s.mockRestore())
        }
        return logged
      }

      it("fixed ค่าส่ง 1 + percentage ค่าส่ง 1 → ไม่เปลี่ยนทั้งคู่ และ warn มี id ของ fixed ไม่มี code", async () => {
        const fixedId = await createShippingPromotion("CN25-RPT-FIXED", "fixed", 5, false)
        const percentId = await createShippingPromotion("CN25-RPT-PCT", "percentage", 100, false)
        const before = [await graphMethod(fixedId), await graphMethod(percentId)]
        const logged = await captureLogs(() => promotionFixedShippingReport({ container: getContainer() }))
        const after = [await graphMethod(fixedId), await graphMethod(percentId)]
        expect(JSON.stringify(after)).toEqual(JSON.stringify(before))
        const warn = logged.filter((l) => l.includes(fixedId))
        expect(warn).toHaveLength(1)
        expect(warn[0]).toMatch(/warn/i)
        expect(warn[0]).toContain("1 ")
        // คำแนะนำตรงกับพฤติกรรมของกฎข้อ 205e (ปิดใช้งานได้ เปิดกลับต้องเป็น percentage)
        expect(warn[0]).toContain("deactivate them, then change to percentage")
        expect(logged.join("\n")).not.toContain(percentId)
        expect(logged.join("\n")).not.toContain("CN25-RPT")
      })

      it("ไม่มี fixed ค่าส่ง → ไม่มี log warn", async () => {
        await createShippingPromotion("CN25-RPT-ONLY-PCT", "percentage", 100, false)
        const logged = await captureLogs(() => promotionFixedShippingReport({ container: getContainer() }))
        expect(logged.filter((l) => /fixed shipping/i.test(l))).toHaveLength(0)
      })
    })
  },
})
