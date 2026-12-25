import { randomUUID } from "crypto"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type {
  CreateApplicationMethodDTO,
  CreatePromotionRuleDTO,
  LinkDefinition,
} from "@medusajs/framework/types"
import {
  acquireLockStep,
  createCampaignsWorkflow,
  createPromotionsWorkflow,
  createRemoteLinkStep,
  deleteCampaignsWorkflow,
  deletePromotionsWorkflow,
  dismissRemoteLinkStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import { GROUP_BUY_MODULE } from "../../modules/group_buy"
import type GroupBuyModuleService from "../../modules/group_buy/service"
import { assertCampaignPatchAllowed } from "../../modules/group_buy/utils/campaign-status"
import { assertMaxUnitsWithinMaxQuantity } from "../../modules/group_buy/utils/max-units"
import { assertFixedDiscountBelowPrice, type VariantPrice } from "../../modules/group_buy/utils/fixed-discount"
import { assertSingleProductScope, singleProductIdOf } from "../../modules/group_buy/utils/single-product"
import { assertTargetReachable } from "../../modules/group_buy/utils/target-reachable-error"
import { generateTemplateCode } from "../../modules/group_buy/utils/template-code"
import { loadGroupBuyCampaign } from "./load-campaign"

// คอนฟิกที่เก็บใน GroupBuyCampaign; ส่วนลด/scope อยู่ที่ promotion ต้นแบบ, ช่วงเวลาอยู่ที่ Medusa campaign (ADR-011)
export type GroupBuyCampaignConfig = {
  name: string
  target_type: "orders" | "units" | "people"
  target_value: number
  max_total_orders?: number | null
  max_units_per_person?: number | null
  max_people_per_group?: number | null
  group_mode: "pool" | "team" | "both"
  team_duration_hours?: number | null
  pay_within_hours?: number
}

export type CreateGroupBuyCampaignInput = GroupBuyCampaignConfig & {
  starts_at?: Date | string | null
  ends_at: Date | string
  application_method: CreateApplicationMethodDTO
  rules?: CreatePromotionRuleDTO[]
  is_tax_inclusive?: boolean
  // spec 04 กฎข้อ 33: key เดิม → คืนแคมเปญเดิม; ไม่ส่ง → สร้างใหม่ทุกครั้ง
  idempotency_key?: string
}

export type UpdateGroupBuyCampaignInput = Partial<GroupBuyCampaignConfig> & { id: string }

const CONFIG_FIELDS = [
  "name",
  "target_type",
  "target_value",
  "max_total_orders",
  "max_units_per_person",
  "max_people_per_group",
  "group_mode",
  "team_duration_hours",
  "pay_within_hours",
] as const

const groupBuyService = (container: { resolve: <T>(key: string) => T }) =>
  container.resolve<GroupBuyModuleService>(GROUP_BUY_MODULE)

export const createGroupBuyCampaignStep = createStep(
  "create-group-buy-campaign",
  async (input: GroupBuyCampaignConfig, { container }) => {
    const campaign = await groupBuyService(container).createGroupBuyCampaigns(input)
    return new StepResponse(campaign, campaign.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await groupBuyService(container).deleteGroupBuyCampaigns(id)
  }
)

// spec 04 updateGroupBuyCampaignWorkflow: draft แก้ได้ทุกคอนฟิก; active เฉพาะ name/pay_within_hours; ended ไม่ได้
export const updateGroupBuyCampaignStep = createStep(
  "update-group-buy-campaign",
  async ({ id, ...patch }: UpdateGroupBuyCampaignInput, { container }) => {
    const service = groupBuyService(container)
    const previous = await service.retrieveGroupBuyCampaign(id, {
      select: ["id", "status", ...CONFIG_FIELDS],
    })
    assertCampaignPatchAllowed(previous.status, patch)
    // spec 04 กฎข้อ 46: max_quantity แก้ผ่าน body นี้ไม่ได้ — อ่านจากต้นแบบ
    if (patch.max_units_per_person != null) {
      const loaded = await loadGroupBuyCampaign(container, id)
      assertMaxUnitsWithinMaxQuantity(
        patch.max_units_per_person,
        loaded.promotion?.application_method?.max_quantity
      )
    }
    // GB-N18 (กฎข้อ 71c): patch แบบ partial — รวมกับค่าเดิม (null ใน patch = ไม่จำกัด) แล้วตรวจก่อนเขียน
    assertTargetReachable({ ...previous, ...patch })

    const campaign = await service.updateGroupBuyCampaigns({ id, ...patch })
    const restore = Object.fromEntries(Object.keys(patch).map((key) => [key, previous[key]]))
    return new StepResponse(campaign, { id, ...restore })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await groupBuyService(container).updateGroupBuyCampaigns(previous)
  }
)

// spec 04 deleteGroupBuyCampaignWorkflow ขั้น 1: ลบได้เฉพาะ draft (แคมเปญ draft ไม่มีกลุ่ม)
export const loadDeletableGroupBuyCampaignStep = createStep(
  "load-deletable-group-buy-campaign",
  async ({ id }: { id: string }, { container }) => {
    const campaign = await loadGroupBuyCampaign(container, id)
    if (campaign.status !== "draft") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Only draft group buy campaigns can be deleted (status: ${campaign.status})`
      )
    }
    return new StepResponse({
      id,
      promotion_campaign_id: campaign.campaign?.id ?? null,
      template_promotion_id: campaign.promotion?.id ?? null,
    })
  }
)

export const softDeleteGroupBuyCampaignStep = createStep(
  "soft-delete-group-buy-campaign",
  async ({ id }: { id: string }, { container }) => {
    await groupBuyService(container).softDeleteGroupBuyCampaigns(id)
    return new StepResponse(id, id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await groupBuyService(container).restoreGroupBuyCampaigns(id)
  }
)

const campaignLinks = (
  id: string,
  promotionCampaignId: string | null,
  templatePromotionId: string | null
): LinkDefinition[] => [
  ...(promotionCampaignId
    ? [
        {
          [GROUP_BUY_MODULE]: { group_buy_campaign_id: id },
          [Modules.PROMOTION]: { campaign_id: promotionCampaignId },
        },
      ]
    : []),
  ...(templatePromotionId
    ? [
        {
          [GROUP_BUY_MODULE]: { group_buy_campaign_id: id },
          [Modules.PROMOTION]: { promotion_id: templatePromotionId },
        },
      ]
    : []),
]

// spec 04 กฎข้อ 30a: ผู้เรียก workflow ตรงไม่ผ่าน validator — ตรวจก่อนสร้างอะไร (ไม่เขียนจึงไม่มี compensation)
export const validateSingleProductScopeStep = createStep(
  "validate-group-buy-single-product-scope",
  async (input: Pick<CreateGroupBuyCampaignInput, "application_method">) => {
    assertSingleProductScope(input.application_method?.target_rules, MedusaError.Types.INVALID_DATA)
    return new StepResponse(undefined)
  }
)

// GB-N18 (spec 04 กฎข้อ 71b): ผู้เรียก workflow ตรงไม่ผ่าน validator — ตรวจก่อนสร้างอะไร (อ่านอย่างเดียว ไม่มี compensation)
export const validateTargetReachableStep = createStep(
  "validate-target-reachable",
  async (input: GroupBuyCampaignConfig) => {
    assertTargetReachable(input)
    return new StepResponse(undefined)
  }
)

// spec 04 กฎข้อ 41: ส่วนลด fixed ต้องต่ำกว่าราคาฐานต่ำสุดของ variant ในสกุลเดียวกัน — อ่านอย่างเดียว ไม่มี compensation
// รันก่อน acquireLockStep ทุก request (รวม idempotency_key เดิม — กฎข้อ 41d); กันได้เฉพาะตอนสร้าง (กฎข้อ 41f)
export const validateFixedDiscountBelowVariantPriceStep = createStep(
  "validate-fixed-discount-below-variant-price",
  async (input: Pick<CreateGroupBuyCampaignInput, "application_method">, { container }) => {
    const method = input.application_method
    const productId = singleProductIdOf(method?.target_rules)
    if (method?.type !== "fixed" || !method.currency_code || !productId) {
      return new StepResponse(undefined)
    }
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["variants.prices.amount", "variants.prices.currency_code", "variants.prices.price_list_id"],
      filters: { id: productId },
    })
    // variants.prices มาจาก link ของ Medusa (product variant ↔ price set) — type ที่ generate ไม่มีตอน build จึงระบุรูปเอง
    const variants = (products[0]?.variants ?? []) as ({ prices?: (VariantPrice | null)[] | null } | null)[]
    const prices = variants.flatMap((variant) => variant?.prices ?? [])
    assertFixedDiscountBelowPrice(method, prices)
    return new StepResponse(undefined)
  }
)

// spec 04 กฎข้อ 33b: Medusa campaign ที่ campaign_identifier = group-buy-<key> → แคมเปญของเราผ่าน link (อ่านอย่างเดียว)
export const findGroupBuyCampaignByKeyStep = createStep(
  "find-group-buy-campaign-by-key",
  async ({ idempotency_key }: { idempotency_key?: string }, { container }) => {
    if (!idempotency_key) {
      return new StepResponse(null)
    }
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: campaigns } = await query.graph({
      entity: "campaign",
      fields: ["id", "group_buy_campaign.id"],
      filters: { campaign_identifier: `group-buy-${idempotency_key}` },
    })
    const id = (campaigns[0] as { group_buy_campaign?: { id: string } | null } | undefined)
      ?.group_buy_campaign?.id
    if (!id) {
      return new StepResponse(null)
    }
    const campaign = await groupBuyService(container).retrieveGroupBuyCampaign(id)
    const { promotion } = await loadGroupBuyCampaign(container, id)
    return new StepResponse({ ...campaign, template_promotion_id: promotion?.id ?? null })
  }
)

export const groupBuyCampaignCreateLockKey = (key: string) => `group-buy-campaign-create:${key}`

// spec 04 + ADR-011 ข้อ 1: Medusa campaign → promotion ต้นแบบ (draft, GBT-*) → GroupBuyCampaign (draft) → links
export const createGroupBuyCampaignWorkflow = createWorkflow(
  "create-group-buy-campaign",
  function (input: CreateGroupBuyCampaignInput) {
    validateSingleProductScopeStep(input)
    validateTargetReachableStep(input)
    validateFixedDiscountBelowVariantPriceStep(input)

    // กฎข้อ 33b: lock ต่อ key แล้วค่อยหา — request พร้อมกันด้วย key เดียวกันเห็นแคมเปญที่ตัวแรกสร้าง
    // ไม่มี key → [] (acquire/release lock step ของ Medusa ข้ามเมื่อไม่มี key)
    const lockKey = transform({ input }, ({ input }) =>
      input.idempotency_key ? [groupBuyCampaignCreateLockKey(input.idempotency_key)] : []
    )
    acquireLockStep({ key: lockKey, timeout: 30, ttl: 30 })
    const existing = findGroupBuyCampaignByKeyStep({ idempotency_key: input.idempotency_key })

    const prepared = transform({ input }, ({ input }) => {
      const code = generateTemplateCode()
      const { starts_at, ends_at, application_method, rules, is_tax_inclusive, idempotency_key, ...config } =
        input
      return {
        code,
        config,
        campaign: {
          name: input.name,
          // ไม่ใช้ code ต้นแบบซ้ำ — campaign_identifier แสดงในหน้า campaign ของ Medusa admin
          campaign_identifier: `group-buy-${idempotency_key ?? randomUUID()}`,
          starts_at: starts_at ? new Date(starts_at) : null,
          ends_at: new Date(ends_at),
        },
        // spec 04 กฎข้อ 12: ค่าเริ่มต้น true (Medusa ใช้ false) เพราะราคา THB รวม VAT
        promotion: { application_method, rules, is_tax_inclusive: is_tax_inclusive ?? true },
      }
    })

    const created = when("create-group-buy-campaign-when-key-is-new", { existing }, ({ existing }) => !existing).then(
      () => {
        const promotionCampaigns = createCampaignsWorkflow.runAsStep({
          input: transform({ prepared }, ({ prepared }) => ({ campaignsData: [prepared.campaign] })),
        })

        const templates = createPromotionsWorkflow.runAsStep({
          input: transform({ prepared, promotionCampaigns }, ({ prepared, promotionCampaigns }) => ({
            promotionsData: [
              {
                ...prepared.promotion,
                code: prepared.code,
                type: "standard" as const,
                status: "draft" as const,
                is_automatic: false,
                campaign_id: promotionCampaigns[0].id,
              },
            ],
          })),
        })

        const campaign = createGroupBuyCampaignStep(prepared.config)

        createRemoteLinkStep(
          transform({ campaign, promotionCampaigns, templates }, (data) =>
            campaignLinks(data.campaign.id, data.promotionCampaigns[0].id, data.templates[0].id)
          )
        )

        return transform({ campaign, templates }, ({ campaign, templates }) => ({
          ...campaign,
          template_promotion_id: templates[0].id as string | null,
        }))
      }
    )

    releaseLockStep({ key: lockKey })

    return new WorkflowResponse(
      transform({ existing, created }, ({ existing, created }) => (existing ?? created)!)
    )
  }
)

export const updateGroupBuyCampaignWorkflow = createWorkflow(
  "update-group-buy-campaign",
  function (input: UpdateGroupBuyCampaignInput) {
    return new WorkflowResponse(updateGroupBuyCampaignStep(input))
  }
)

// spec 04 deleteGroupBuyCampaignWorkflow: dismiss links → soft-delete → ลบต้นแบบ → ลบ Medusa campaign
export const deleteGroupBuyCampaignWorkflow = createWorkflow(
  "delete-group-buy-campaign",
  function (input: { id: string }) {
    const target = loadDeletableGroupBuyCampaignStep(input)

    dismissRemoteLinkStep(
      transform({ target }, ({ target }) =>
        campaignLinks(target.id, target.promotion_campaign_id, target.template_promotion_id)
      )
    )
    softDeleteGroupBuyCampaignStep(input)

    deletePromotionsWorkflow.runAsStep({
      input: transform({ target }, ({ target }) => ({
        ids: target.template_promotion_id ? [target.template_promotion_id] : [],
      })),
    })
    deleteCampaignsWorkflow.runAsStep({
      input: transform({ target }, ({ target }) => ({
        ids: target.promotion_campaign_id ? [target.promotion_campaign_id] : [],
      })),
    })

    return new WorkflowResponse(input.id)
  }
)
