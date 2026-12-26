import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { DEFAULT_REGION_STORE_POLICIES } from "../../src/lib/region-store-policies"
import seedThailand, { RETURN_OPTION_TYPE_CODE, STOREFRONT_KEY_TITLE } from "../../src/scripts/seed"
import { getPublishableKey } from "../../src/scripts/print-publishable-key"

jest.setTimeout(120 * 1000)

const ADMIN_EMAIL = "seed-admin@example.com"
const ADMIN_PASSWORD = "seed-test-password"
const DIGITAL_PROVIDER_ID = "digital_digital"

// CORE-2: seed ร้าน Thailand (THB, VAT 7% รวมในราคา, Standard + Digital delivery, สินค้าตัวอย่าง, admin user)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let adminHeaders: { headers: Record<string, string> }
    const query = () => getContainer().resolve(ContainerRegistrationKeys.QUERY)

    beforeAll(async () => {
      process.env.SEED_ADMIN_EMAIL = ADMIN_EMAIL
      process.env.SEED_ADMIN_PASSWORD = ADMIN_PASSWORD
      await seedThailand({ container: getContainer(), args: [] })
    })

    beforeEach(async () => {
      const { data } = await api.post("/auth/user/emailpass", {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      })
      adminHeaders = { headers: { authorization: `Bearer ${data.token}` } }
    })

    it("creates region Thailand in THB, tax-inclusive, with store policy metadata", async () => {
      const { data } = await api.get(
        "/admin/regions?fields=id,name,currency_code,automatic_taxes,metadata,*countries,*payment_providers",
        adminHeaders
      )
      expect(data.regions).toHaveLength(1)
      const region = data.regions[0]
      expect(region).toMatchObject({
        name: "Thailand",
        currency_code: "thb",
        automatic_taxes: true,
        metadata: expect.objectContaining(DEFAULT_REGION_STORE_POLICIES),
      })
      expect(region.countries.map((c) => c.iso_2)).toEqual(["th"])
      // PAY-1: Stripe บัตร + PromptPay (spec 06)
      expect(region.payment_providers.map((p) => p.id)).toEqual(
        expect.arrayContaining(["pp_stripe_stripe", "pp_stripe-promptpay_stripe"])
      )

      const { data: prefs } = await api.get(
        `/admin/price-preferences?attribute=region_id&value=${region.id}`,
        adminHeaders
      )
      expect(prefs.price_preferences).toEqual([
        expect.objectContaining({ is_tax_inclusive: true }),
      ])
    })

    it("sets store default currency to THB (tax-inclusive)", async () => {
      const { data } = await api.get("/admin/stores", adminHeaders)
      expect(data.stores[0].supported_currencies).toEqual([
        expect.objectContaining({ currency_code: "thb", is_default: true }),
      ])

      const { data: prefs } = await api.get(
        "/admin/price-preferences?attribute=currency_code&value=thb",
        adminHeaders
      )
      expect(prefs.price_preferences).toEqual([
        expect.objectContaining({ is_tax_inclusive: true }),
      ])
    })

    it("creates tax region th with VAT 7%", async () => {
      const { data } = await api.get(
        "/admin/tax-regions?country_code=th&fields=*tax_rates",
        adminHeaders
      )
      expect(data.tax_regions).toHaveLength(1)
      expect(data.tax_regions[0].tax_rates).toEqual([
        expect.objectContaining({ rate: 7, code: "VAT", is_default: true }),
      ])
    })

    it("creates shipping options Standard (flat THB) and Digital delivery (free)", async () => {
      const { data } = await api.get(
        "/admin/shipping-options?fields=name,price_type,provider_id,*prices,*shipping_profile",
        adminHeaders
      )
      const byName = Object.fromEntries(data.shipping_options.map((o) => [o.name, o]))
      expect(Object.keys(byName).sort()).toEqual(["Digital delivery", "Standard", "Standard return"])

      const thb = (o) => o.prices.find((p) => p.currency_code === "thb")?.amount
      expect(byName.Standard.price_type).toEqual("flat")
      expect(thb(byName.Standard)).toEqual(DEFAULT_REGION_STORE_POLICIES.shipping_rate)
      expect(thb(byName["Digital delivery"])).toEqual(0)
      expect(byName["Digital delivery"].shipping_profile.type).toEqual("digital")
      expect(byName.Standard.shipping_profile.type).toEqual("default")
      // EV-3 (ADR-006): Digital delivery ใช้ fulfillment provider `digital`
      expect(byName["Digital delivery"].provider_id).toEqual(DIGITAL_PROVIDER_ID)
      expect(byName.Standard.provider_id).toEqual("manual_manual")
    })

    // CORE-16: ลูกค้าคืนสินค้าด้วย option นี้ (store ระบุราคาเองไม่ได้) — ราคาตาม free_returns/shipping_rate ของ region
    it("creates return option Standard return (is_return, flat THB, manual, at the seeded location)", async () => {
      const { data } = await query().graph({
        entity: "shipping_option",
        fields: ["name", "price_type", "provider_id", "prices.*", "rules.*", "service_zone.fulfillment_set.location.id"],
        filters: { type: { code: RETURN_OPTION_TYPE_CODE } },
      })
      expect(data).toHaveLength(1)
      const [option] = data
      expect(option).toMatchObject({ name: "Standard return", price_type: "flat", provider_id: "manual_manual" })
      const rule = (attribute: string) => option.rules?.find((r) => r?.attribute === attribute)?.value
      expect(rule("is_return")).toEqual("true")
      expect(rule("enabled_in_store")).toEqual("true")
      const expected = DEFAULT_REGION_STORE_POLICIES.free_returns ? 0 : DEFAULT_REGION_STORE_POLICIES.shipping_rate
      // `prices` มาจาก link shipping_option ↔ price_set ซึ่ง type ที่ Medusa generate (.medusa/types) ไม่ได้ประกาศ
      const { prices } = option as unknown as { prices?: { currency_code: string; amount: number }[] }
      expect(prices?.find((p) => p.currency_code === "thb")?.amount).toEqual(expected)
      expect(option.service_zone?.fulfillment_set?.location?.id).toEqual(expect.any(String))
    })

    it("adds Standard return to a store seeded before CORE-16, once", async () => {
      const fulfillment = getContainer().resolve(Modules.FULFILLMENT)
      const returnOptions = async () =>
        (
          await query().graph({
            entity: "shipping_option",
            fields: ["id"],
            filters: { type: { code: RETURN_OPTION_TYPE_CODE } },
          })
        ).data
      // จำลอง DB ที่ seed ก่อน CORE-16: ยังไม่มี return option
      await fulfillment.deleteShippingOptions((await returnOptions()).map((o) => o.id))
      expect(await returnOptions()).toEqual([])

      await seedThailand({ container: getContainer(), args: [] })
      await seedThailand({ container: getContainer(), args: [] })

      expect(await returnOptions()).toHaveLength(1)
    })

    it("enables fulfillment provider digital at the seeded stock location (EV-3)", async () => {
      const { data: locations } = await api.get("/admin/stock-locations?fields=id", adminHeaders)
      const { data } = await api.get(
        `/admin/fulfillment-providers?stock_location_id=${locations.stock_locations[0].id}`,
        adminHeaders
      )
      expect(data.fulfillment_providers.map((p) => p.id).sort()).toEqual([
        DIGITAL_PROVIDER_ID,
        "manual_manual",
      ])
    })

    it("upgrades an already-seeded store: Digital delivery moves from manual to digital (EV-3)", async () => {
      const container = getContainer()
      const fulfillment = container.resolve(Modules.FULFILLMENT)
      const [option] = await fulfillment.listShippingOptions({ name: "Digital delivery" })
      const { data: locations } = await api.get("/admin/stock-locations?fields=id", adminHeaders)
      const locationId = locations.stock_locations[0].id
      // จำลอง DB ที่ seed ก่อน EV-3: Digital delivery ผูก manual_manual และ location ยังไม่เปิด provider digital
      await fulfillment.updateShippingOptions(option.id, { provider_id: "manual_manual" })
      await container.resolve(ContainerRegistrationKeys.LINK).dismiss({
        [Modules.STOCK_LOCATION]: { stock_location_id: locationId },
        [Modules.FULFILLMENT]: { fulfillment_provider_id: DIGITAL_PROVIDER_ID },
      })

      await seedThailand({ container, args: [] })
      await seedThailand({ container, args: [] })

      const options = await fulfillment.listShippingOptions({ name: "Digital delivery" })
      expect(options).toHaveLength(1)
      expect(options[0]).toMatchObject({ id: option.id, provider_id: DIGITAL_PROVIDER_ID })
      const { data } = await api.get(
        `/admin/fulfillment-providers?stock_location_id=${locationId}`,
        adminHeaders
      )
      expect(data.fulfillment_providers.map((p) => p.id)).toContain(DIGITAL_PROVIDER_ID)
    })

    // EV-8 AC-14 (spec 02 กฎข้อ 8): หา option ด้วย type.code ไม่ใช่ชื่อ (ชื่อแก้ได้ใน admin)
    it("AC-14 upgrades Digital delivery renamed in admin, found by type.code, without creating a new option", async () => {
      const fulfillment = getContainer().resolve(Modules.FULFILLMENT)
      const [option] = await fulfillment.listShippingOptions({ name: "Digital delivery" })
      const before = await fulfillment.listShippingOptions({})
      await fulfillment.updateShippingOptions(option.id, {
        name: "E-mail delivery",
        provider_id: "manual_manual",
      })

      try {
        await seedThailand({ container: getContainer(), args: [] })

        const after = await fulfillment.listShippingOptions({})
        expect(after).toHaveLength(before.length)
        const renamed = await fulfillment.retrieveShippingOption(option.id)
        expect(renamed).toMatchObject({ name: "E-mail delivery", provider_id: DIGITAL_PROVIDER_ID })
      } finally {
        await fulfillment.updateShippingOptions(option.id, { name: "Digital delivery" })
      }
    })

    it("exposes sample products in THB (tax-inclusive) to the storefront publishable key", async () => {
      const token = await getPublishableKey(getContainer())
      expect(token).toMatch(/^pk_/)

      const { data: regions } = await api.get("/store/regions", {
        headers: { "x-publishable-api-key": token },
      })
      const { data } = await api.get(
        `/store/products?region_id=${regions.regions[0].id}&fields=*variants.calculated_price`,
        { headers: { "x-publishable-api-key": token } }
      )
      expect(data.products.length).toBeGreaterThanOrEqual(2)
      const price = data.products[0].variants[0].calculated_price
      expect(price).toMatchObject({
        currency_code: "thb",
        is_calculated_price_tax_inclusive: true,
      })
    })

    // OPS-31 AC-46b (spec 07): Medusa สร้าง "Default Publishable API Key" ตอนบูต (createDefaultsWorkflow) ก่อน seed →
    // seed ใช้ key นั้นเป็น "Storefront" แทนการสร้างตัวที่สอง; รันซ้ำแล้วยังมี key ใช้งานได้ตัวเดียว
    it("AC-46b leaves exactly one active publishable key, titled Storefront and linked to the store sales channel", async () => {
      await seedThailand({ container: getContainer(), args: [] })

      const { data: keys } = await query().graph({
        entity: "api_key",
        fields: ["id", "title", "token", "revoked_at", "sales_channels.name"],
        filters: { type: "publishable" },
      })
      const active = keys.filter((k) => !k.revoked_at)
      expect(active.map((k) => k.title)).toEqual([STOREFRONT_KEY_TITLE])
      expect(active[0].sales_channels?.map((sc) => sc?.name)).toEqual(["Default Sales Channel"])
      expect(await getPublishableKey(getContainer())).toEqual(active[0].token)
    })

    it("stocks every sample variant at the seeded location", async () => {
      const { data } = await api.get(
        "/admin/inventory-items?fields=id,*location_levels",
        adminHeaders
      )
      expect(data.inventory_items.length).toBeGreaterThan(0)
      for (const item of data.inventory_items) {
        expect(item.location_levels).toEqual([
          expect.objectContaining({ stocked_quantity: expect.any(Number) }),
        ])
        expect(item.location_levels[0].stocked_quantity).toBeGreaterThan(0)
      }
    })

    // CORE-10 AC-29 (spec 01 กฎข้อ 16): ชื่อสินค้าตัวอย่างเป็นภาษาไทย handle คงเดิม
    it("AC-29 names every sample product in Thai and keeps the handles", async () => {
      const { data } = await query().graph({ entity: "product", fields: ["title", "handle"] })
      expect(data.map((p) => p.handle).sort()).toEqual(["sweatshirt", "t-shirt"])
      for (const product of data) {
        expect(product.title).toMatch(/[\u0E00-\u0E7F]/)
      }
    })

    // CORE-10 AC-68 (review #70): ชื่อ option ของสินค้าตัวอย่าง (เดิม "Size") เป็นภาษาไทย
    it("AC-68 names every option of the sample products in Thai", async () => {
      const { data } = await query().graph({ entity: "product", fields: ["handle", "options.title"] })
      const titles = data.flatMap((p) => (p.options ?? []).map((o) => o?.title))
      expect(titles.length).toBeGreaterThan(0)
      for (const title of titles) {
        expect(title).toMatch(/[\u0E00-\u0E7F]/)
      }
    })

    // SFUI-N26 AC-754 (spec 09 กฎ 138c): ค่า "ขนาด" ของสินค้าตัวอย่างมี rank ตามลำดับไซซ์ — หน้าร้านเรียงตาม rank (กฎ 136b)
    // เดิมไม่มี rank → ค่าข้อความคงลำดับที่ API คืน (qa #1170 เห็น L, M, S)
    it("AC-754 ranks the size values of the sample products in size order", async () => {
      const { data } = await query().graph({
        entity: "product",
        fields: ["handle", "options.title", "options.values.value", "options.values.rank"],
        filters: { handle: ["t-shirt", "sweatshirt"] },
      })
      const ranks = Object.fromEntries(
        data.map((p) => [
          p.handle,
          Object.fromEntries((p.options?.[0]?.values ?? []).map((v) => [v?.value, v?.rank])),
        ])
      )
      expect(ranks).toEqual({ "t-shirt": { S: 0, M: 1, L: 2 }, sweatshirt: { M: 0, L: 1 } })
    })

    // CORE-10 AC-30 (spec 01 กฎข้อ 17): รันซ้ำบน DB ที่ seed ครบแล้วไม่สร้างอะไรเพิ่ม
    it("AC-30 is idempotent: running seed again does not change resource counts", async () => {
      const count = async (entity: string, filters?: Record<string, unknown>) =>
        (await query().graph({ entity, fields: ["id"], filters })).data.length
      const ENTITIES = [
        "region",
        "tax_region",
        "stock_location",
        "fulfillment_set",
        "shipping_option",
        "api_key",
        "product_category",
        "product_collection",
        "product",
        "inventory_level",
      ]
      const snapshot = async () => ({
        ...Object.fromEntries(await Promise.all(ENTITIES.map(async (e) => [e, await count(e)] as const))),
        publishable_key: await count("api_key", { type: "publishable", title: STOREFRONT_KEY_TITLE }),
      })

      const before = await snapshot()
      await seedThailand({ container: getContainer(), args: [] })
      await seedThailand({ container: getContainer(), args: [] })

      expect(await snapshot()).toEqual(before)
      // CORE-10c AC-109: นับ product collection ด้วย (collection `featured` 1 รายการ)
      expect(before).toMatchObject({
        region: 1,
        publishable_key: 1,
        product_category: 2,
        product_collection: 1,
        product: 2,
      })
    })

    // CORE-10b AC-106 (spec 01 กฎข้อ 70): collection ตัวอย่าง `featured` ชื่อไทย ให้หน้าแรกมี rail — หาด้วย handle, มีอยู่แล้วไม่แก้
    it("AC-106 seeds one Thai-named `featured` collection with sample products, idempotent and keeps admin edits", async () => {
      const featured = async () =>
        (
          await query().graph({
            entity: "product_collection",
            fields: ["id", "title", "handle", "products.id"],
            filters: { handle: "featured" },
          })
        ).data

      await seedThailand({ container: getContainer(), args: [] })
      const [first] = await featured()
      await seedThailand({ container: getContainer(), args: [] })

      const after = await featured()
      expect(after).toHaveLength(1)
      expect(after[0].id).toEqual(first.id)
      expect(after[0].title).toMatch(/[\u0E00-\u0E7F]/)
      expect(after[0].products?.length).toBeGreaterThanOrEqual(2)
      expect(after[0].products).toHaveLength(first.products!.length)

      const token = await getPublishableKey(getContainer())
      const { data } = await api.get("/store/collections?handle[]=featured", {
        headers: { "x-publishable-api-key": token },
      })
      expect(data.collections.map((c) => c.id)).toEqual([first.id])

      await api.post(`/admin/collections/${first.id}`, { title: "คัดสรรโดยแอดมิน" }, adminHeaders)
      await seedThailand({ container: getContainer(), args: [] })

      const edited = await featured()
      expect(edited).toHaveLength(1)
      expect(edited[0]).toMatchObject({ id: first.id, title: "คัดสรรโดยแอดมิน" })
      const { data: all } = await query().graph({ entity: "product_collection", fields: ["id"] })
      expect(all).toHaveLength(1)
    })
  },
})
