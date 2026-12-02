import { BigNumberInput } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"

export type ProgramScope = {
  all?: boolean
  variant_ids?: string[]
  // AF-29 (spec 05 กฎ 53): ทุก variant ของสินค้า รวม variant ที่สร้างหลังบันทึกโปรแกรม
  product_ids?: string[]
  collection_ids?: string[]
  category_ids?: string[]
}

export type CommissionProgram = {
  commission_type: "percentage"
  commission_value: BigNumberInput
  scope: ProgramScope
  cap_per_order?: BigNumberInput | null
}

// Order line item totals as Medusa computes them: `subtotal` excludes tax,
// `discount_subtotal` is the discount excluding tax. Shipping is never a line item.
export type CommissionLineItem = {
  id: string
  variant_id?: string | null
  product_id?: string | null
  product_collection_id?: string | null
  product_category_ids?: string[]
  subtotal: BigNumberInput
  discount_subtotal?: BigNumberInput | null
}

export type LineCommission = { line_item_id: string; amount: number }

// THB (and most currencies) have 2 decimals; amounts are major units (spec 05)
const DECIMALS = 2

type ScopeLookup = {
  all: boolean
  variant_ids: Set<string>
  product_ids: Set<string>
  collection_ids: Set<string>
  category_ids: Set<string>
}

// กฎ 53a: lookup (Set) สร้างครั้งเดียวต่อ object scope ของโปรแกรม แล้วใช้ซ้ำทุก line — scope ไม่ถูกแก้หลังอ่านจาก DB
const lookups = new WeakMap<ProgramScope, ScopeLookup>()

const scopeLookup = (scope: ProgramScope): ScopeLookup => {
  let lookup = lookups.get(scope)
  if (!lookup) {
    lookup = {
      all: !!scope.all,
      variant_ids: new Set(scope.variant_ids),
      product_ids: new Set(scope.product_ids),
      collection_ids: new Set(scope.collection_ids),
      category_ids: new Set(scope.category_ids),
    }
    lookups.set(scope, lookup)
  }
  return lookup
}

/** กฎ 16 + 53: ฟังก์ชันเดียวทั้งการคิดค่าคอม (attribution) และ portal (`variantsInScope`) */
export const isLineItemInScope = (scope: ProgramScope, item: CommissionLineItem): boolean => {
  const lookup = scopeLookup(scope)
  return (
    lookup.all ||
    (!!item.variant_id && lookup.variant_ids.has(item.variant_id)) ||
    (!!item.product_id && lookup.product_ids.has(item.product_id)) ||
    (!!item.product_collection_id && lookup.collection_ids.has(item.product_collection_id)) ||
    (item.product_category_ids ?? []).some((id) => lookup.category_ids.has(id))
  )
}

/**
 * Commission per eligible line item (spec 05 rules 3-4): percentage of the paid
 * amount after discount excluding tax/shipping, capped per order by allocating
 * the remaining cap to lines in order.
 */
export const calculateCommission = (
  program: CommissionProgram,
  items: CommissionLineItem[]
): LineCommission[] => {
  const hasCap = program.cap_per_order !== null && program.cap_per_order !== undefined
  let remainingCap = hasCap ? MathBN.convert(program.cap_per_order!) : null
  const result: LineCommission[] = []

  for (const item of items) {
    if (!isLineItemInScope(program.scope, item)) {
      continue
    }

    const base = MathBN.sub(item.subtotal, item.discount_subtotal ?? 0)
    let amount = MathBN.convert(
      MathBN.div(MathBN.mult(base, program.commission_value), 100),
      DECIMALS
    )
    if (remainingCap) {
      amount = MathBN.min(amount, remainingCap)
      remainingCap = MathBN.sub(remainingCap, amount)
    }

    if (MathBN.gt(amount, 0)) {
      result.push({ line_item_id: item.id, amount: amount.toNumber() })
    }
  }

  return result
}

export type ProgramWindow = {
  status: "draft" | "published" | "ended"
  starts_at: Date
  ends_at: Date
}

// Window is [starts_at, ends_at); only published programs can be active (rule 9)
export const isProgramActiveAt = (program: ProgramWindow, at: Date): boolean =>
  program.status === "published" &&
  program.starts_at.getTime() <= at.getTime() &&
  at.getTime() < program.ends_at.getTime()

export type RankedProgram = { commission_value: BigNumberInput; starts_at: Date | string }

// Q7 (และกฎ 29a): อัตราสูงสุดก่อน เสมอกันเลือก starts_at ล่าสุด — ใช้ร่วมกันระหว่างการคิดเงิน (AF-3) และ portal (AF-7b)
export const byCommissionPreference = (a: RankedProgram, b: RankedProgram) =>
  MathBN.convert(b.commission_value).comparedTo(MathBN.convert(a.commission_value)) ||
  new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()
