import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  applicationMethodFields,
  CAMPAIGN_CONFIG_FIELDS,
  GROUP_FIELDS,
  isCampaignLive,
  type PublicCampaignSource,
  type PublicGroupSource,
  toPublicCampaign,
  toPublicGroup,
} from "../../../../../modules/group_buy/utils/public-campaign"
import type { GroupBuyCampaignStatus } from "../../../../../modules/group_buy/utils/campaign-status"
import { GROUP_BUY_MODULE } from "../../../../../modules/group_buy"
import type GroupBuyModuleService from "../../../../../modules/group_buy/service"

type Row = PublicGroupSource & {
  kind: "pool" | "team"
  campaign_id: string
  promotion?: Parameters<typeof toPublicCampaign>[1]
}

// spec 04 GB-11 (กฎข้อ 28): สาธารณะ อ่านอย่างเดียว กลุ่มทุกสถานะ (รวม team ด้วย token จากลิงก์แชร์) —
// ส่วนลด/สินค้าอ่านจาก promotion ของกลุ่ม ไม่ใช่ต้นแบบ (กฎข้อ 28e, Q5)
// Query 2 ครั้งคงที่ (ไม่ยิงต่อแถว): จาก group → `campaign` ชนชื่อกับ entity campaign ของ Promotion module (คืนว่าง แบบ GB-8)
// และจากแคมเปญ → `groups` ไม่ถูกกรองด้วย filter ของ relation (โหลดทุกกลุ่ม + promotion ของแต่ละกลุ่ม)
// + count 1 ครั้งเมื่อแคมเปญตั้ง max_total_orders (GB-N20 กฎข้อ 73b2) — สถานะกลุ่มคงเดิม
// + `campaign.live` (GB-N27 กฎข้อ 81) เกณฑ์เดียวกับ campaigns/active (กฎข้อ 28c) — ไม่ส่ง status ดิบของ admin
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: groups } = await query.graph({
    entity: "group_buy_group",
    fields: [...GROUP_FIELDS, "campaign_id", ...applicationMethodFields("promotion")],
    filters: { join_token: req.params.token },
  })
  const group = groups[0] as Row | undefined
  if (!group) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Group not found")
  }
  const { data: campaigns } = await query.graph({
    entity: "group_buy_campaign",
    fields: CAMPAIGN_CONFIG_FIELDS,
    filters: { id: group.campaign_id },
  })
  const campaign = campaigns[0] as (PublicCampaignSource & { status: GroupBuyCampaignStatus }) | undefined
  if (!campaign) {
    // กลุ่มกำพร้า (แคมเปญถูกลบ) — ไม่มีอะไรให้แสดง ตอบเหมือนไม่พบ ไม่ใช่ 500
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Group not found")
  }
  const counts = campaign.max_total_orders
    ? await req.scope
        .resolve<GroupBuyModuleService>(GROUP_BUY_MODULE)
        .countActiveMembershipsByCampaign([campaign.id])
    : {}
  res.json({
    group: { ...toPublicGroup(group), kind: group.kind },
    campaign: {
      ...toPublicCampaign(campaign, group.promotion, counts[campaign.id] ?? 0),
      live: isCampaignLive(
        { status: campaign.status, starts_at: campaign.campaign?.starts_at, ends_at: campaign.campaign?.ends_at },
        new Date()
      ),
    },
  })
}
