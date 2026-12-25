import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { GROUP_BUY_MODULE } from "../modules/group_buy"
import type GroupBuyModuleService from "../modules/group_buy/service"
import { targetUnreachableMessages } from "../modules/group_buy/utils/target-reachable-error"

/**
 * GB-N18 (spec 04 กฎข้อ 71d): รายงานแคมเปญ draft/active เดิม (ก่อน validator ของกฎข้อ 71) ที่ไม่มีทางครบเป้า
 * **ไม่แก้ข้อมูล** — แอดมินตรวจ log แล้วจบ/แก้แคมเปญเอง (`docs/ops/production.md` หัวข้อ "ลำดับ release")
 * warn บรรทัดละแคมเปญ (id, name, status, fields) + สรุปจำนวน; ไม่มี → ไม่ log; อ่านอย่างเดียวจึงรันซ้ำได้
 */
export default async function groupBuyUnreachableTarget({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const service = container.resolve<GroupBuyModuleService>(GROUP_BUY_MODULE)
  const campaigns = await service.listGroupBuyCampaigns(
    { status: ["draft", "active"] },
    {
      select: [
        "id",
        "name",
        "status",
        "target_type",
        "target_value",
        "max_total_orders",
        "max_units_per_person",
        "max_people_per_group",
      ],
    }
  )
  let found = 0
  for (const campaign of campaigns) {
    const messages = targetUnreachableMessages(campaign)
    if (!messages.length) {
      continue
    }
    found++
    logger.warn(
      `Group buy campaign ${campaign.id} "${campaign.name}" (${campaign.status}) can never reach its target — end it or fix it in admin: ${messages.join("; ")}`
    )
  }
  if (found) {
    logger.warn(
      `Found ${found} group buy campaign(s) with an unreachable target (spec 04 rule 71) — data was not changed`
    )
  }
}
