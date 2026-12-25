// CORE-N26 (spec 01 กฎข้อ 206, AC-583): widget หน้า list/detail ของ promotion บอกว่ายอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT
// (พฤติกรรมของ CORE-N18 กฎ 198) และหน้า detail ของส่วนลดค่าส่งแบบจำนวนเงินแสดงข้อความของกฎ 205 แทน (CORE-N25)
// jest ตั้ง instance แยก lng=en ไว้ที่ `src/admin/__tests__/i18n-setup.ts` — test ที่เปลี่ยนภาษาคืนเป็น en ใน afterEach
import { readFileSync } from "fs"
import { join } from "path"

import { getI18n } from "react-i18next"

import { FIXED_SHIPPING_DISCOUNT_MESSAGE } from "../../../api/admin/promotions/fixed-tax-inclusive"
import { THAI } from "../../__tests__/i18n-check"
import resources from "../../i18n"
import { promotionTaxNote, promotionTaxNoteMessage } from "../promotion-tax-note"

const NS = "ecom-common"
const KEYS = ["promotionTaxNote.fixed", "promotionTaxNote.fixedShipping"]
const at = (lng: "en" | "th", key: string) =>
  key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], resources[lng][NS])
const [shippingTh, shippingEn] = FIXED_SHIPPING_DISCOUNT_MESSAGE.split(" / ")

afterEach(async () => {
  await getI18n().changeLanguage("en")
})

describe("promotionTaxNote (กฎ 206b)", () => {
  it("หน้า list (ไม่มี data ของ widget) → แสดงข้อความ VAT เสมอ", () => {
    expect(promotionTaxNote(undefined)).toBe("fixed")
  })

  it("หน้า detail: fixed ที่ target ไม่ใช่ค่าส่ง → ข้อความ VAT", () => {
    expect(promotionTaxNote({ application_method: { type: "fixed", target_type: "items" } })).toBe("fixed")
    expect(promotionTaxNote({ application_method: { type: "fixed", target_type: "order" } })).toBe("fixed")
  })

  it("หน้า detail: fixed ค่าส่ง → ข้อความของกฎ 205 แทน", () => {
    expect(promotionTaxNote({ application_method: { type: "fixed", target_type: "shipping_methods" } })).toBe("fixedShipping")
  })

  it("หน้า detail: percentage หรือไม่มี application method → ไม่แสดง", () => {
    expect(promotionTaxNote({ application_method: { type: "percentage", target_type: "items" } })).toBeNull()
    expect(promotionTaxNote({ application_method: { type: "percentage", target_type: "shipping_methods" } })).toBeNull()
    expect(promotionTaxNote({ application_method: null })).toBeNull()
    expect(promotionTaxNote({})).toBeNull()
  })
})

describe("ข้อความของ widget (กฎ 206a, ADR-031)", () => {
  it.each(KEYS)("%s มีทั้ง en/th และ th มีอักษรไทย", (key) => {
    expect(typeof at("en", key)).toBe("string")
    expect(at("th", key)).toEqual(expect.stringMatching(THAI))
  })

  it("en/th ของข้อความ VAT ตรงถ้อยคำของกฎ 206a", async () => {
    expect(promotionTaxNoteMessage("fixed")).toBe(
      "Fixed-amount discounts are VAT-inclusive. Tax inclusive is set automatically when you save."
    )
    await getI18n().changeLanguage("th")
    expect(promotionTaxNoteMessage("fixed")).toBe("ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT ระบบตั้ง Tax inclusive ให้อัตโนมัติเมื่อบันทึก")
  })

  // กฎ 205b/e: ขึ้นต้นด้วยถ้อยคำเดียวกับ error ของ middleware CORE-N25 แล้วบอกว่าปิดใช้งานได้ แต่เปิดกลับไม่ได้จนกว่าจะเป็น percentage
  it("ข้อความค่าส่งขึ้นต้นด้วยข้อความ FIXED_SHIPPING_DISCOUNT_MESSAGE ของภาษานั้น และบอกเรื่องปิด/เปิดใช้งาน (กฎ 205e)", async () => {
    const en = promotionTaxNoteMessage("fixedShipping")
    expect(en.startsWith(shippingEn)).toBe(true)
    expect(en).toMatch(/deactivate/i)
    expect(en).toMatch(/Percentage/)
    await getI18n().changeLanguage("th")
    const th = promotionTaxNoteMessage("fixedShipping")
    expect(th.startsWith(shippingTh)).toBe(true)
    expect(th).toMatch(/ปิดใช้งาน/)
    expect(th).toMatch(/Percentage/)
  })

  it("widget ใช้ helper ของ lib และวางทั้ง zone list/detail (กฎ 206)", () => {
    const src = readFileSync(join(__dirname, "../../widgets/promotion-tax-inclusive-note.tsx"), "utf8")
    expect(src).toMatch(/zone: \["promotion\.list\.before", "promotion\.details\.before"\]/)
    expect(src).toMatch(/promotionTaxNoteMessage\(/)
    expect(src).toMatch(/data-testid="promotion-tax-inclusive-note"/)
    expect(src).toMatch(/useTranslation\("ecom-common"\)/)
  })
})
