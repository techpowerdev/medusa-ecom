import type { RemoteQueryFunction } from "@medusajs/framework/types"

// CORE-N18 (spec 01 กฎข้อ 198, ADR-011 ภาคผนวก r73): ส่วนลด fixed (items/order/buy-get) ของสกุลที่ราคารวมภาษี ต้องเป็น is_tax_inclusive: true
// ใช้ทั้ง middleware ของ route promotion และ migration script `promotion-fixed-tax-inclusive`

type MethodFields = {
  type?: string | null
  target_type?: string | null
  currency_code?: string | null
}

const pick = <K extends keyof MethodFields>(key: K, body?: MethodFields | null, existing?: MethodFields | null) =>
  body && body[key] !== undefined ? body[key] : existing?.[key]

/**
 * สกุลของส่วนลด fixed ที่อยู่ใต้กฎ — ค่าผล field ต่อ field: key ที่ body ไม่ส่งใช้ค่าเดิมของ promotion (ฟอร์มแก้ของ dashboard ไม่ส่ง
 * `currency_code`/`target_type`); percentage, ส่วนลดค่าส่ง (กฎข้อ 205) และไม่มีสกุล → undefined
 */
export function fixedMethodCurrency(body?: MethodFields | null, existing?: MethodFields | null): string | undefined {
  const currency = pick("currency_code", body, existing)
  if (pick("type", body, existing) !== "fixed" || pick("target_type", body, existing) === "shipping_methods" || !currency) {
    return undefined
  }
  return currency.toLowerCase()
}

/**
 * CORE-N25 (กฎข้อ 205b): สกุลของส่วนลดค่าส่ง fixed — ค่าผล field ต่อ field แบบเดียวกับ `fixedMethodCurrency`
 * (Medusa 2.23.1 คิดส่วนลดค่าส่งจาก subtotal ก่อนภาษีโดยไม่อ่าน is_tax_inclusive → fixed หักเกิน 7% ในสกุลรวมภาษี)
 */
export function fixedShippingCurrency(body?: MethodFields | null, existing?: MethodFields | null): string | undefined {
  const currency = pick("currency_code", body, existing)
  if (pick("type", body, existing) !== "fixed" || pick("target_type", body, existing) !== "shipping_methods" || !currency) {
    return undefined
  }
  return currency.toLowerCase()
}

/** สกุลที่มี price preference ระดับ currency แบบรวมภาษี (THB ของร้าน — `seed.ts`) */
export async function taxInclusiveCurrencies(query: Omit<RemoteQueryFunction, symbol>, currencies: string[]) {
  if (!currencies.length) {
    return new Set<string>()
  }
  const { data } = await query.graph({
    entity: "price_preference",
    fields: ["value"],
    filters: { attribute: "currency_code", value: currencies, is_tax_inclusive: true },
  })
  return new Set(data.map((p) => p.value as string))
}
