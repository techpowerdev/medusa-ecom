import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createReturnReasonsWorkflow } from "@medusajs/medusa/core-flows";

// CORE-N23 (spec 01 กฎ 203): เหตุผลการคืนสินค้าภาษาไทย — มี value แล้วข้าม (ไม่แก้ label ที่ร้านแก้เอง)
export const THAI_RETURN_REASONS = [
  { value: "damaged", label: "สินค้าชำรุดหรือเสียหาย" },
  { value: "wrong_item", label: "ได้รับสินค้าผิด" },
  { value: "not_as_described", label: "สินค้าไม่ตรงตามคำอธิบาย" },
  { value: "changed_mind", label: "เปลี่ยนใจ" },
  { value: "other", label: "อื่นๆ" },
];

export default async function returnReasonsTh({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const { data: existing } = await query.graph({
    entity: "return_reason",
    fields: ["value"],
    filters: { value: THAI_RETURN_REASONS.map((r) => r.value) },
  });
  const existingValues = new Set(existing.map((r) => r.value));
  const missing = THAI_RETURN_REASONS.filter((r) => !existingValues.has(r.value));
  if (!missing.length) {
    return;
  }

  await createReturnReasonsWorkflow(container).run({ input: { data: missing } });
  logger.info(`Created return reasons: ${missing.map((r) => r.value).join(", ")}`);
}
