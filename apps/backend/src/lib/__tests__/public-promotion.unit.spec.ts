import {
  CONTEXT_RULE_ATTRIBUTES,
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
  it("CONTEXT_RULE_ATTRIBUTES = region/country/sales channel/currency ตามชื่อ attribute ของ Medusa 2.23.1", () => {
    expect([...CONTEXT_RULE_ATTRIBUTES].sort()).toEqual(
      ["currency_code", "region.id", "sales_channel_id", "shipping_address.country_code"].sort()
    )
  })

  it.each(["region.id", "shipping_address.country_code", "sales_channel_id", "currency_code"])(
    "(e2) rule %s → context_specific",
    (attribute) => {
      expect(publicPromotionIneligibility(ok({ rules: [{ attribute }] }), [], ["thb"])).toBe("context_specific")
    }
  )

  it.each<[string, string, string[] | null, string | null]>([
    ["fixed USD ในร้าน THB", "usd", ["thb"], "context_specific"],
    ["fixed THB ตัวพิมพ์ใหญ่", "THB", ["thb"], null],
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
