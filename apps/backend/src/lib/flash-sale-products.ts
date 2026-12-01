// FS-42 (spec 03 กฎข้อ 48b–c, ADR-041 ทาง A): แปลง target rule ของ flash promotion เป็นตัวกรอง product ของ `query.graph`
// เฉพาะ operator `in`/`eq` ของ 7 attribute — อย่างอื่น (เช่น `ne`) = แปลงไม่ได้ (null) ไม่ตีความแทน Promotion module

export type FlashPromotionLike = {
  id: string
  type?: string | null
  application_method?: {
    target_type?: string | null
    target_rules?: { attribute: string; operator: string; values?: { value: string }[] | null }[] | null
  } | null
}

export type ProductFilter = Record<string, unknown>

/** attribute ของ rule → path ของตัวกรอง product (nested object ของ query.graph) */
const ATTRIBUTE_PATHS: Record<string, [string] | [string, string]> = {
  "items.product.id": ["id"],
  "items.product_id": ["id"],
  "items.variant_id": ["variants", "id"],
  "items.product.collection_id": ["collection_id"],
  "items.product.categories.id": ["categories", "id"],
  "items.product.tags.id": ["tags", "id"],
  "items.product.type_id": ["type_id"],
}

const CONVERTIBLE_OPERATORS = new Set(["in", "eq"])

/**
 * ค่าในหนึ่ง rule = OR, หลาย rule = AND (key ซ้ำ → `$and`); ไม่มี target rule = `{}` (ทุกสินค้า)
 * คืน `null` เมื่อแปลงไม่ได้: promotion ไม่ใช่ `standard` + `items`, หรือมี rule ใดที่ attribute/operator นอกชุด หรือไม่มีค่า
 */
export function flashTargetProductFilter(promotion: FlashPromotionLike): ProductFilter | null {
  if (promotion.type !== "standard" || promotion.application_method?.target_type !== "items") {
    return null
  }

  const parts: ProductFilter[] = []
  for (const rule of promotion.application_method.target_rules ?? []) {
    const path = ATTRIBUTE_PATHS[rule.attribute]
    const values = (rule.values ?? []).map((v) => v.value)
    if (!path || !CONVERTIBLE_OPERATORS.has(rule.operator) || !values.length) {
      return null
    }
    const [key, child] = path
    parts.push({ [key]: child ? { [child]: values } : values })
  }

  const keys = parts.map((p) => Object.keys(p)[0])
  if (new Set(keys).size !== keys.length) {
    return { $and: parts }
  }
  return Object.assign({}, ...parts)
}
