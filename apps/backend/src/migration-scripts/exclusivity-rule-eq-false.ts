import { MedusaContainer } from "@medusajs/framework"
import type { FilterablePromotionRuleProps } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { updatePromotionRulesWorkflow } from "@medusajs/medusa/core-flows"
import { EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE, exclusiveAutomaticRule, isExclusivityRule } from "../lib/promotion-exclusivity"

/**
 * OPS-47 (ภาคผนวก ADR-009, owner 2026-12-01): แปลง rule exclusivity เดิม `ne "true"` เป็น `eq "false"`
 * (Medusa 2.23 ไม่ตัด rule `ne` ที่ attribute ไม่อยู่ใน context — flash หลุดเข้า draft order/order edit ที่มี code)
 * รันตอน `medusa db:migrate` ครั้งเดียว และรันซ้ำได้: แก้เฉพาะ rule ที่ยังเป็นรูปเดิม
 */
export default async function exclusivityRuleEqFalse({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const rules = await container
    .resolve(Modules.PROMOTION)
    // `attribute` เป็น column ของ promotion_rule แต่ FilterablePromotionRuleProps ไม่ประกาศ
    .listPromotionRules({ attribute: EXCLUSIVITY_CODE_APPLIED_ATTRIBUTE } as unknown as FilterablePromotionRuleProps, {
      relations: ["values"],
    })
  const legacy = rules.filter((rule) => isExclusivityRule(rule as Parameters<typeof isExclusivityRule>[0], "legacy"))
  if (!legacy.length) {
    return
  }
  const { operator, values } = exclusiveAutomaticRule()
  await updatePromotionRulesWorkflow(container).run({
    input: { data: legacy.map((rule) => ({ id: rule.id, operator, values })) },
  })
  logger.info(`Converted ${legacy.length} exclusivity rule(s) from 'ne "true"' to 'eq "false"' (ADR-009 appendix)`)
}
