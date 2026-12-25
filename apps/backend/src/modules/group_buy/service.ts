import {
  InjectManager,
  InjectTransactionManager,
  MedusaContext,
  MedusaService,
} from "@medusajs/framework/utils"
import type { Context } from "@medusajs/framework/types"
import type { SqlEntityManager } from "@medusajs/framework/mikro-orm/knex"
import GroupBuyCampaign from "./models/group-buy-campaign"
import GroupBuyGroup from "./models/group-buy-group"
import GroupBuyMembership from "./models/group-buy-membership"
import { joinProgress, leaveProgress } from "./utils/join"
import type { GroupBuyProgress } from "./utils/target"

export type AddGroupMembershipInput = {
  id: string
  group_id: string
  campaign_id: string
  customer_id: string
  order_id: string
  units: number
  isNewPerson: boolean
}

export type CancelGroupMembershipInput = {
  membership_id: string
  group_id: string
  isLastMembership: boolean
}

export type RestoreGroupMembershipInput = {
  membership_id: string
  group_id: string
  before: GroupBuyProgress
}

const progressOf = (g: GroupBuyProgress): GroupBuyProgress => ({
  progress_orders: g.progress_orders,
  progress_units: g.progress_units,
  progress_people: g.progress_people,
})

// สถานะที่นับเป็นการเข้าร่วม — ชุดเดียวกับ ACTIVE_MEMBERSHIP_STATUSES ของ join-group.ts (unit test ตรวจว่าตรงกัน)
export const COUNTED_MEMBERSHIP_STATUSES = ["joined", "awaiting_payment", "paid"]

// logic ข้าม module (promotion, draft order, lock) อยู่ใน workflow — ที่นี่มีแค่ CRUD + การเขียนที่ต้องอยู่ใน transaction เดียว
class GroupBuyModuleService extends MedusaService({
  GroupBuyCampaign,
  GroupBuyGroup,
  GroupBuyMembership,
}) {
  // spec 04 กฎข้อ 73a (GB-N20): membership ที่ active ต่อแคมเปญใน query เดียว (GROUP BY — ไม่นับทีละแคมเปญ)
  // ค่าเดียวกับ campaignMembershipCount ของ validateJoinStep; id ที่ไม่มีแถว → 0; array ว่าง → {} ไม่ยิง query
  @InjectManager()
  async countActiveMembershipsByCampaign(
    campaignIds: string[],
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {}
  ): Promise<Record<string, number>> {
    if (!campaignIds.length) {
      return {}
    }
    const rows = await sharedContext.manager!.execute<{ campaign_id: string; count: string }[]>(
      `SELECT campaign_id, count(*) AS count FROM group_buy_membership
       WHERE campaign_id IN (?) AND status IN (?) AND deleted_at IS NULL
       GROUP BY campaign_id`,
      [campaignIds, COUNTED_MEMBERSHIP_STATUSES]
    )
    const counts: Record<string, number> = Object.fromEntries(campaignIds.map((id) => [id, 0]))
    for (const row of rows) {
      counts[row.campaign_id] = Number(row.count)
    }
    return counts
  }

  // spec 04 joinGroupWorkflow ขั้น 4: membership + ตัวนับของกลุ่มใน transaction เดียว (ล้มกลางทาง → ไม่มีอะไรค้าง)
  @InjectManager()
  async addGroupMembership(
    input: AddGroupMembershipInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    return await this.addGroupMembership_(input, sharedContext)
  }

  // compensation ของ addGroupMembership — ลบ membership และคืนตัวนับเดิมใน transaction เดียว
  @InjectManager()
  async revertGroupMembership(
    input: { membership_id: string; group_id: string; before: GroupBuyProgress },
    @MedusaContext() sharedContext: Context = {}
  ) {
    await this.revertGroupMembership_(input, sharedContext)
  }

  // spec 04 leaveGroupWorkflow: membership → cancelled + ตัวนับของกลุ่มใน transaction เดียว
  @InjectManager()
  async cancelGroupMembership(
    input: CancelGroupMembershipInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    return await this.cancelGroupMembership_(input, sharedContext)
  }

  // compensation ของ cancelGroupMembership — membership กลับเป็น joined และคืนตัวนับเดิมใน transaction เดียว
  @InjectManager()
  async restoreGroupMembership(
    input: RestoreGroupMembershipInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    await this.restoreGroupMembership_(input, sharedContext)
  }

  @InjectTransactionManager()
  protected async addGroupMembership_(
    input: AddGroupMembershipInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    const group = await this.retrieveGroupBuyGroup(input.group_id, {}, sharedContext)
    const before = progressOf(group)
    const { isNewPerson, ...data } = input
    const membership = await this.createGroupBuyMemberships(
      { ...data, status: "joined" as const, joined_at: new Date() },
      sharedContext
    )
    const progress = joinProgress(before, input.units, isNewPerson)
    await this.updateGroupBuyGroups({ id: input.group_id, ...progress }, sharedContext)
    return { membership, before, progress }
  }

  @InjectTransactionManager()
  protected async revertGroupMembership_(
    input: { membership_id: string; group_id: string; before: GroupBuyProgress },
    @MedusaContext() sharedContext: Context = {}
  ) {
    await this.deleteGroupBuyMemberships(input.membership_id, sharedContext)
    await this.updateGroupBuyGroups({ id: input.group_id, ...input.before }, sharedContext)
  }

  @InjectTransactionManager()
  protected async cancelGroupMembership_(
    input: CancelGroupMembershipInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    const membership = await this.retrieveGroupBuyMembership(input.membership_id, {}, sharedContext)
    const group = await this.retrieveGroupBuyGroup(input.group_id, {}, sharedContext)
    const before = progressOf(group)
    const [cancelled] = await this.updateGroupBuyMemberships(
      [{ id: membership.id, status: "cancelled" as const }],
      sharedContext
    )
    const progress = leaveProgress(before, membership.units, input.isLastMembership)
    await this.updateGroupBuyGroups({ id: input.group_id, ...progress }, sharedContext)
    return { membership: cancelled, before }
  }

  @InjectTransactionManager()
  protected async restoreGroupMembership_(
    input: RestoreGroupMembershipInput,
    @MedusaContext() sharedContext: Context = {}
  ) {
    await this.updateGroupBuyMemberships(
      [{ id: input.membership_id, status: "joined" as const }],
      sharedContext
    )
    await this.updateGroupBuyGroups({ id: input.group_id, ...input.before }, sharedContext)
  }
}

export default GroupBuyModuleService
