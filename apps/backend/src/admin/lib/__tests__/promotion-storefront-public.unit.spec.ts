// CORE-N31 (spec 01 กฎข้อ 212, AC-644): widget สวิตช์ "แสดงในรายการโค้ดของร้าน" + ลิงก์แชร์ของหน้า detail ของ promotion
// widget render จริงอยู่ที่ `src/admin/__tests__/promotion-storefront-public-widget.unit.spec.ts` (CORE-N43 AC-683)
// jest ตั้ง instance แยก lng=en ไว้ที่ `src/admin/__tests__/i18n-setup.ts` — test ที่เปลี่ยนภาษาคืนเป็น en ใน afterEach
import { getI18n } from "react-i18next"

import {
  CART_CONTENT_RULE_ATTRIBUTES as BACKEND_CART_CONTENT_RULE_ATTRIBUTES,
  CART_CONTENT_RULE_PREFIXES as BACKEND_CART_CONTENT_RULE_PREFIXES,
  isContextRuleAttribute as backendIsContextRuleAttribute,
  isCustomerRuleAttribute as backendIsCustomerRuleAttribute,
  PROMO_LINK_CODE as BACKEND_PROMO_LINK_CODE,
} from "../../../lib/public-promotion"
import { THAI } from "../../__tests__/i18n-check"
import resources from "../../i18n"
import {
  CART_CONTENT_RULE_ATTRIBUTES,
  CART_CONTENT_RULE_PREFIXES,
  PROMO_LINK_CODE,
  STOREFRONT_PUBLIC_HINTS,
  isStorefrontPublic,
  storefrontPromoLink,
  storefrontPublicHint,
  storefrontPublicHintMessage,
} from "../promotion-storefront-public"

const NS = "ecom-common"
const at = (lng: "en" | "th", key: string) =>
  key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], resources[lng][NS])

const NOW = new Date("2026-12-26T12:00:00Z")
const base = {
  code: "PUBTEN",
  type: "standard",
  is_automatic: false,
  status: "active",
  application_method: { type: "percentage", target_type: "items" },
  campaign: null,
}

afterEach(async () => {
  await getI18n().changeLanguage("en")
})

describe("isStorefrontPublic (กฎ 212a)", () => {
  it("true เฉพาะ boolean true", () => {
    expect(isStorefrontPublic({ metadata: { storefront_public: true } })).toBe(true)
    expect(isStorefrontPublic({ metadata: { storefront_public: "true" } })).toBe(false)
    expect(isStorefrontPublic({ metadata: null })).toBe(false)
    expect(isStorefrontPublic(undefined)).toBe(false)
  })
})

describe("storefrontPublicHint (กฎ 212c)", () => {
  it("promotion ปกติที่ active → null (สวิตช์เปิดได้ ไม่มี hint)", () => {
    expect(storefrontPublicHint(base, NOW)).toBeNull()
  })

  it.each([
    ["automatic", { is_automatic: true }],
    ["buyget", { type: "buyget" }],
    ["group_buy", { code: "GB-abc123" }],
    ["group_buy", { code: "gbt-abc123" }],
    ["context_specific", { rules: [{ attribute: "region.id" }] }],
    ["context_specific", { rules: [{ attribute: "shipping_address.country_code" }] }],
    ["context_specific", { rules: [{ attribute: "sales_channel_id" }] }],
    ["context_specific", { rules: [{ attribute: "currency_code" }] }],
    // CORE-N48 (กฎข้อ 227a): allow-list — attribute อื่นที่ไม่ใช่ของในตะกร้าก็ปิดสวิตช์
    ["context_specific", { rules: [{ attribute: "region_id" }] }],
    ["context_specific", { rules: [{ attribute: "shipping_address.province" }] }],
    ["context_specific", { rules: [{ attribute: "email" }] }],
    ["fixed_shipping", { application_method: { type: "fixed", target_type: "shipping_methods" } }],
    ["code_format", { code: "SAVE 10" }],
    ["code_format", { code: "X".repeat(65) }],
  ])("%s → สวิตช์ disabled", (hint, over) => {
    expect(storefrontPublicHint({ ...base, ...over }, NOW)).toEqual({ hint, blocked: true })
  })

  // CORE-N41 (กฎข้อ 223d, AC-684): rule context อ่านจาก data.rules ได้ (fields เริ่มต้นของ GET /admin/promotions/:id มี rules.attribute)
  // สกุลเงินที่ไม่ใช่ของ region ต้องรู้ region → ตรวจที่ backend (กฎ 223c → toast) แบบ customer_specific
  it("rule อื่น (customer/items) ไม่มี hint ฝั่ง admin; context rule มาก่อน fixed ค่าส่ง", () => {
    expect(storefrontPublicHint({ ...base, rules: [{ attribute: "customer.groups.id" }] }, NOW)).toBeNull()
    expect(storefrontPublicHint({ ...base, rules: [{ attribute: "items.product.id" }] }, NOW)).toBeNull()
    expect(
      storefrontPublicHint(
        {
          ...base,
          rules: [{ attribute: "region.id" }],
          application_method: { type: "fixed", target_type: "shipping_methods" },
        },
        NOW
      )
    ).toEqual({ hint: "context_specific", blocked: true })
  })

  it("allow-list ของ admin ตรงกับของ backend (กฎ 227a) และ hint ตรงกับ isContextRuleAttribute ของ backend", () => {
    expect([...CART_CONTENT_RULE_ATTRIBUTES]).toEqual([...BACKEND_CART_CONTENT_RULE_ATTRIBUTES])
    expect([...CART_CONTENT_RULE_PREFIXES]).toEqual([...BACKEND_CART_CONTENT_RULE_PREFIXES])
    for (const attribute of ["region.id", "region_id", "email", "items.product.id", "item_total", "customer.id", "customer_id", "x"]) {
      const hinted = storefrontPublicHint({ ...base, rules: [{ attribute }] }, NOW)?.hint === "context_specific"
      // customer.* ไม่มี hint ฝั่ง admin (backend ตอบ customer_specific ก่อน — กฎ 209e)
      expect(hinted).toBe(!backendIsCustomerRuleAttribute(attribute) && backendIsContextRuleAttribute(attribute))
    }
  })

  it("hint context_specific (กฎข้อ 223d): en/th ตรงตัว", () => {
    expect(at("en", "storefrontPublic.hint.context_specific")).toBe(
      "Codes with conditions other than products, order amount or shipping method (such as region, country, address, sales channel or currency) cannot be shown in the code list."
    )
    expect(at("th", "storefrontPublic.hint.context_specific")).toBe(
      "โค้ดที่มีเงื่อนไขนอกเหนือจากสินค้า ยอดสั่งซื้อ หรือวิธีจัดส่ง (เช่น ภูมิภาค ประเทศ ที่อยู่ ช่องทางการขาย สกุลเงิน) แสดงในรายการโค้ดไม่ได้"
    )
  })

  it("เหตุผลแรกตามลำดับของกฎ 209 (automatic มาก่อน code ผิดรูปแบบ)", () => {
    expect(storefrontPublicHint({ ...base, is_automatic: true, code: "SAVE 10" }, NOW)).toEqual({
      hint: "automatic",
      blocked: true,
    })
  })

  it("status ≠ active → hint แสดงเมื่อเปิดใช้งาน (สวิตช์ยังเปิดได้)", () => {
    expect(storefrontPublicHint({ ...base, status: "draft" }, NOW)).toEqual({ hint: "inactive", blocked: false })
    expect(storefrontPublicHint({ ...base, status: "inactive" }, NOW)).toEqual({ hint: "inactive", blocked: false })
  })

  it("campaign หมดเวลา (ends_at ≤ now) → hint หมดเวลา (สวิตช์ยังเปิดได้)", () => {
    const ended = { campaign: { ends_at: "2026-12-26T12:00:00Z" } }
    expect(storefrontPublicHint({ ...base, ...ended }, NOW)).toEqual({ hint: "expired", blocked: false })
    const running = { campaign: { ends_at: "2026-12-27T00:00:00Z" } }
    expect(storefrontPublicHint({ ...base, ...running }, NOW)).toBeNull()
  })

  // CORE-N44 (กฎข้อ 224, AC-680): campaign ที่ยังไม่ถึง starts_at — route สาธารณะไม่แสดง (กฎ 210b) จึงต้องมี hint ไม่ใช่ null
  it("campaign ยังไม่เริ่ม (starts_at > now) → hint ยังไม่เริ่ม (สวิตช์ยังเปิดได้)", () => {
    const upcoming = { campaign: { starts_at: "2026-12-26T12:00:01Z", ends_at: "2026-12-31T00:00:00Z" } }
    expect(storefrontPublicHint({ ...base, ...upcoming }, NOW)).toEqual({ hint: "not_started", blocked: false })
    const started = { campaign: { starts_at: "2026-12-26T12:00:00Z", ends_at: null } }
    expect(storefrontPublicHint({ ...base, ...started }, NOW)).toBeNull()
    expect(storefrontPublicHint({ ...base, campaign: { starts_at: null } }, NOW)).toBeNull()
  })

  it("ลำดับ hint สถานะ: inactive → not_started → expired", () => {
    const upcoming = { campaign: { starts_at: "2026-12-27T00:00:00Z" } }
    expect(storefrontPublicHint({ ...base, ...upcoming, status: "draft" }, NOW)).toEqual({
      hint: "inactive",
      blocked: false,
    })
    // ข้อมูลผิดรูป (starts_at หลัง ends_at ที่ผ่านไปแล้ว) ยังได้ hint เดียว — not_started มาก่อน
    const odd = { campaign: { starts_at: "2026-12-27T00:00:00Z", ends_at: "2026-12-25T00:00:00Z" } }
    expect(storefrontPublicHint({ ...base, ...odd }, NOW)).toEqual({ hint: "not_started", blocked: false })
  })

  it("ข้อห้ามมาก่อนสถานะ", () => {
    expect(storefrontPublicHint({ ...base, status: "draft", is_automatic: true }, NOW)).toEqual({
      hint: "automatic",
      blocked: true,
    })
  })
})

describe("storefrontPromoLink (กฎ 212d)", () => {
  it("PROMO_LINK_CODE ของ admin ตรงกับของ backend (กฎ 209h)", () => {
    expect(PROMO_LINK_CODE.source).toBe(BACKEND_PROMO_LINK_CODE.source)
    expect(PROMO_LINK_CODE.flags).toBe(BACKEND_PROMO_LINK_CODE.flags)
  })

  it("มี storefront_url → URL เต็ม /th/promo/<code>", () => {
    expect(storefrontPromoLink("http://localhost:8000", "PUBTEN")).toBe("http://localhost:8000/th/promo/PUBTEN")
  })

  it("ไม่มี storefront_url (dev ไม่ตั้ง) → path", () => {
    expect(storefrontPromoLink(null, "PUBTEN")).toBe("/th/promo/PUBTEN")
    expect(storefrontPromoLink(undefined, "PUBTEN")).toBe("/th/promo/PUBTEN")
  })

  it("code ไม่ผ่าน PROMO_LINK_CODE หรือไม่มี code → null (ไม่ขึ้นกับสวิตช์)", () => {
    expect(storefrontPromoLink("http://localhost:8000", "SAVE 10")).toBeNull()
    expect(storefrontPromoLink("http://localhost:8000", "")).toBeNull()
    expect(storefrontPromoLink("http://localhost:8000", null)).toBeNull()
  })

  it("code ใส่ด้วย encodeURIComponent", () => {
    expect(storefrontPromoLink("https://shop.example", "A_b-1")).toBe(
      `https://shop.example/th/promo/${encodeURIComponent("A_b-1")}`
    )
  })
})

describe("ข้อความของ widget (กฎ 212a, ADR-031)", () => {
  const KEYS = [
    "storefrontPublic.title",
    "storefrontPublic.switchLabel",
    "storefrontPublic.linkLabel",
    "storefrontPublic.copyLink",
    "storefrontPublic.saved",
    "storefrontPublic.saveFailed",
    ...STOREFRONT_PUBLIC_HINTS.map((h) => `storefrontPublic.hint.${h}`),
  ]

  it.each(KEYS)("%s มีทั้ง en/th และ th มีอักษรไทย", (key) => {
    expect(typeof at("en", key)).toBe("string")
    expect(at("th", key)).toEqual(expect.stringMatching(THAI))
  })

  it("hint not_started (กฎข้อ 224): en/th ตรงตัว", () => {
    expect(at("en", "storefrontPublic.hint.not_started")).toBe(
      "The campaign hasn't started yet. This code is shown once it starts."
    )
    expect(at("th", "storefrontPublic.hint.not_started")).toBe("ยังไม่ถึงเวลาเริ่มแคมเปญ จะแสดงเมื่อเริ่มแล้ว")
  })

  it("en ของหัวข้อ = Storefront code list และ th = แสดงในรายการโค้ดของร้าน", () => {
    expect(at("en", "storefrontPublic.title")).toBe("Storefront code list")
    expect(at("th", "storefrontPublic.switchLabel")).toBe("แสดงในรายการโค้ดของร้าน")
  })

  it("hint แปลตอนเรียก", async () => {
    expect(storefrontPublicHintMessage("inactive")).toBe(at("en", "storefrontPublic.hint.inactive"))
    await getI18n().changeLanguage("th")
    expect(storefrontPublicHintMessage("inactive")).toBe(at("th", "storefrontPublic.hint.inactive"))
  })
})
