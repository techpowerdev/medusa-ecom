import {
  CART_CONTENT_RULE_ATTRIBUTES,
  CART_CONTENT_RULE_PREFIXES,
  isContextRuleAttribute,
  isPromotionUsableNow,
  PROMO_LINK_CODE,
  publicPromotionIneligibility,
  type PublicPromotionSource,
} from "../public-promotion"

// CORE-N29 (spec 01 กฎข้อ 209, AC-640): โค้ดที่แสดงในรายการสาธารณะได้ — เหตุผลแรกที่พบตามลำดับ (a)–(h)
const ok = (over: Partial<PublicPromotionSource> = {}): PublicPromotionSource => ({
  code: "PUB10",
  type: "standard",
  is_automatic: false,
  metadata: { storefront_public: true },
  rules: [],
  application_method: { type: "percentage", target_type: "items" },
  group_buy_group: null,
  group_buy_campaign: null,
  ...over,
})

describe("publicPromotionIneligibility (กฎข้อ 209)", () => {
  it.each<[string, Partial<PublicPromotionSource>, string[], string | null]>([
    ["ปกติ percentage items มีธง", {}, [], null],
    ["(a) ไม่มี metadata", { metadata: null }, [], "not_flagged"],
    ["(a) ธงเป็น string \"true\"", { metadata: { storefront_public: "true" } }, [], "not_flagged"],
    ["(a) ธง false", { metadata: { storefront_public: false } }, [], "not_flagged"],
    ["(b) automatic", { is_automatic: true }, [], "automatic"],
    ["(c) buy-get", { type: "buyget" }, [], "buyget"],
    ["(d) link group_buy_group", { group_buy_group: { id: "gbgrp_1" } }, [], "group_buy"],
    ["(d) link group_buy_campaign", { group_buy_campaign: { id: "gbcamp_1" } }, [], "group_buy"],
    ["(d) GBT-abc", { code: "GBT-abc" }, [], "group_buy"],
    ["(d) gb-x ตัวพิมพ์เล็ก", { code: "gb-x" }, [], "group_buy"],
    ["(e) rule customer.groups.id", { rules: [{ attribute: "customer.groups.id" }] }, [], "customer_specific"],
    ["(f) affiliate ไม่สนตัวพิมพ์", { code: "myshop" }, ["MyShop"], "affiliate"],
    [
      "(g) fixed ค่าส่ง",
      { application_method: { type: "fixed", target_type: "shipping_methods" } },
      [],
      "fixed_shipping",
    ],
    ["(h) code มีช่องว่าง", { code: "SAVE 10" }, [], "code_format"],
    ["(h) code ยาวเกิน 64", { code: "A".repeat(65) }, [], "code_format"],
    // ผิดหลายข้อ → ข้อแรก
    ["(a)+(b) → not_flagged", { metadata: {}, is_automatic: true }, [], "not_flagged"],
    ["(b)+(c) → automatic", { is_automatic: true, type: "buyget" }, [], "automatic"],
    ["(c)+(d) → buyget", { type: "buyget", code: "GB-x" }, [], "buyget"],
    ["(d)+(e) → group_buy", { code: "GB-x", rules: [{ attribute: "customer.groups.id" }] }, [], "group_buy"],
    ["(e)+(f) → customer_specific", { code: "aff", rules: [{ attribute: "customer.id" }] }, ["aff"], "customer_specific"],
    [
      "(f)+(g) → affiliate",
      { code: "aff", application_method: { type: "fixed", target_type: "shipping_methods" } },
      ["aff"],
      "affiliate",
    ],
    [
      "(g)+(h) → fixed_shipping",
      { code: "A B", application_method: { type: "fixed", target_type: "shipping_methods" } },
      [],
      "fixed_shipping",
    ],
  ])("%s", (_name, over, affiliates, expected) => {
    expect(publicPromotionIneligibility(ok(over), affiliates, ["thb"])).toBe(expected)
  })

  it("rule อื่น (ไม่ใช่ customer.*/context) และ fixed ที่ไม่ใช่ค่าส่ง สกุลเงินของ region แสดงได้", () => {
    expect(
      publicPromotionIneligibility(
        ok({
          rules: [{ attribute: "items.product.id" }],
          application_method: { type: "fixed", target_type: "order", currency_code: "thb" },
        }),
        ["other"],
        ["thb"]
      )
    ).toBeNull()
  })

  // CORE-N41 (กฎข้อ 223, AC-684; Q-CORE-N41 = ข): โค้ดที่ผูกกับ context ของตะกร้าไม่เป็นโค้ดสาธารณะ
  // CORE-N48 (กฎข้อ 227a, AC-719): กลับด้านเป็น allow-list ของ attribute ที่ผูกกับของในตะกร้า (ผู้ซื้อทำให้ผ่านได้เอง) — นอกนั้นผูก context
  it("allow-list = ยอด/สินค้า/วิธีจัดส่งในตะกร้า (field ของ cartFieldsForRefreshSteps ใน Medusa 2.23.1)", () => {
    expect([...CART_CONTENT_RULE_PREFIXES]).toEqual(["items.", "shipping_methods."])
    expect([...CART_CONTENT_RULE_ATTRIBUTES].sort()).toEqual(
      [
        "item_subtotal",
        "item_total",
        "original_item_subtotal",
        "original_item_total",
        "shipping_subtotal",
        "subtotal",
        "total",
      ].sort()
    )
  })

  it.each([
    "region.id",
    "region_id",
    "region.currency_code",
    "shipping_address.country_code",
    "shipping_address.province",
    "shipping_address.postal_code",
    "sales_channel_id",
    "currency_code",
    "email",
    "locale",
    "metadata.source",
    "unknown_attribute",
    "",
  ])("(e2) rule %p → context_specific (นอก allow-list)", (attribute) => {
    expect(isContextRuleAttribute(attribute)).toBe(true)
    expect(publicPromotionIneligibility(ok({ rules: [{ attribute }] }), [], ["thb"])).toBe("context_specific")
  })

  it.each([
    "items.product.id",
    "items.product.categories.id",
    "items.variant_id",
    "shipping_methods.shipping_option.shipping_option_type_id",
    "item_total",
    "subtotal",
  ])("rule %s (ของในตะกร้า) → แสดงได้", (attribute) => {
    expect(isContextRuleAttribute(attribute)).toBe(false)
    expect(publicPromotionIneligibility(ok({ rules: [{ attribute }] }), [], ["thb"])).toBeNull()
  })

  // review #1158 nit: `customer_id` (ไม่มีจุด) เป็นเงื่อนไขลูกค้า → customer_specific แบบ `customer.*`
  it("rule customer_id → customer_specific (ไม่ใช่ context_specific)", () => {
    expect(publicPromotionIneligibility(ok({ rules: [{ attribute: "customer_id" }] }), [], ["thb"])).toBe("customer_specific")
  })

  it("rule ไม่มี attribute (null) → context_specific (ปฏิเสธเมื่อไม่รู้)", () => {
    expect(publicPromotionIneligibility(ok({ rules: [{ attribute: null }] }), [], ["thb"])).toBe("context_specific")
  })

  it.each<[string, string, string[] | null, string | null]>([
    ["fixed USD ในร้าน THB", "usd", ["thb"], "context_specific"],
    // CORE-N48 (กฎข้อ 227b, AC-719): Medusa เทียบ `===` (promotion module ไม่ normalize ตัวพิมพ์ แต่ region/cart เป็นตัวเล็ก) → "THB" ใช้ไม่ได้จริง
    ["fixed THB ตัวพิมพ์ใหญ่ (Medusa เทียบ ===)", "THB", ["thb"], "context_specific"],
    ["fixed thb ตัวเล็กตรงกับ region", "thb", ["thb"], null],
    ["fixed THB ร้านไม่มี region", "thb", [], "context_specific"],
    ["regionCurrencies = null (ยังไม่รู้) → ข้ามการเทียบสกุลเงิน", "usd", null, null],
  ])("(e2) %s", (_name, currency, regions, expected) => {
    const am = { type: "fixed", target_type: "order", currency_code: currency }
    expect(publicPromotionIneligibility(ok({ application_method: am }), [], regions)).toBe(expected)
  })

  it("(e2) percentage ที่ตั้ง currency_code ไม่ใช่ของ region ก็ไม่แสดง (Medusa เทียบ currency ทุกชนิด)", () => {
    const am = { type: "percentage", target_type: "items", currency_code: "usd" }
    expect(publicPromotionIneligibility(ok({ application_method: am }), [], ["thb"])).toBe("context_specific")
  })

  it("ลำดับ: customer_specific → context_specific → affiliate", () => {
    const both = ok({ code: "aff", rules: [{ attribute: "customer.id" }, { attribute: "region.id" }] })
    expect(publicPromotionIneligibility(both, ["aff"], ["thb"])).toBe("customer_specific")
    expect(publicPromotionIneligibility(ok({ code: "aff", rules: [{ attribute: "region.id" }] }), ["aff"], ["thb"])).toBe(
      "context_specific"
    )
  })

  it("PROMO_LINK_CODE ตรงตามกฎข้อ 209h", () => {
    expect(PROMO_LINK_CODE.test("A_b-9")).toBe(true)
    expect(PROMO_LINK_CODE.test("A".repeat(64))).toBe(true)
    expect(PROMO_LINK_CODE.test("")).toBe(false)
    expect(PROMO_LINK_CODE.test("ลด10")).toBe(false)
  })
})

describe("isPromotionUsableNow (กฎข้อ 210b)", () => {
  const now = new Date("2026-12-25T10:00:00Z")
  const past = "2026-12-25T09:00:00Z"
  const future = "2026-12-25T11:00:00Z"
  it.each<[string, Parameters<typeof isPromotionUsableNow>[0], boolean]>([
    ["ไม่มี campaign ไม่มี limit", { campaign: null, limit: null, used: 0 }, true],
    ["starts_at อดีต ends_at อนาคต", { campaign: { starts_at: past, ends_at: future, budget: null } }, true],
    ["starts_at = now", { campaign: { starts_at: now.toISOString(), ends_at: null, budget: null } }, true],
    ["starts_at อนาคต", { campaign: { starts_at: future, ends_at: null, budget: null } }, false],
    ["ends_at อดีต", { campaign: { starts_at: null, ends_at: past, budget: null } }, false],
    ["ends_at = now", { campaign: { starts_at: null, ends_at: now.toISOString(), budget: null } }, false],
    ["limit 1 used 1", { limit: 1, used: 1 }, false],
    ["limit 2 used 1", { limit: 2, used: 1 }, true],
    ["budget usage หมด", { campaign: { budget: { type: "usage", limit: 1, used: 1 } } }, false],
    ["budget spend เหลือ (ทศนิยม)", { campaign: { budget: { type: "spend", limit: 300.3, used: 300.2 } } }, true],
    ["budget spend หมด (ทศนิยม)", { campaign: { budget: { type: "spend", limit: 300.3, used: 300.3 } } }, false],
    ["budget limit null", { campaign: { budget: { type: "usage", limit: null, used: 5 } } }, true],
    ["budget use_by_attribute แสดงเสมอ", { campaign: { budget: { type: "use_by_attribute", limit: 1, used: 1 } } }, true],
    [
      "budget spend_by_attribute แสดงเสมอ",
      { campaign: { budget: { type: "spend_by_attribute", limit: 1, used: 1 } } },
      true,
    ],
  ])("%s", (_name, p, expected) => {
    expect(isPromotionUsableNow(p, now)).toBe(expected)
  })
})
