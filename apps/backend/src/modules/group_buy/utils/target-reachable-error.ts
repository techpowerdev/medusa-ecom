import { MedusaError } from "@medusajs/framework/utils"
import { GB_CAMPAIGN_TARGET_UNREACHABLE } from "../errors"
import { targetReachConflicts, type TargetReachConfig } from "./target-reachable"

// GB-N18 (spec 04 กฎข้อ 71b–c): ข้อความเดียวกันทั้ง validator (issue ต่อรายการ) และ workflow (INVALID_DATA)
export function targetUnreachableMessages(c: TargetReachConfig): string[] {
  const values = c as unknown as Record<string, unknown>
  return targetReachConflicts(c).map(
    ({ fields }) =>
      `${GB_CAMPAIGN_TARGET_UNREACHABLE}: target_value ${c.target_value} can never be reached with ${fields
        .filter((f) => f !== "target_value")
        .map((f) => `${f}=${values[f]}`)
        .join(", ")}`
  )
}

export function assertTargetReachable(c: TargetReachConfig): void {
  const messages = targetUnreachableMessages(c)
  if (messages.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, messages.join("; "))
  }
}
