import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { StepResponse, WorkflowResponse, createStep, createWorkflow } from "@medusajs/framework/workflows-sdk"
import { type FlashPromotionLike, flashTargetProductFilter } from "../../lib/flash-sale-products"
import { FLASH_SALE_MODULE } from "../../modules/flash_sale"
import type FlashSaleModuleService from "../../modules/flash_sale/service"
import type { PromotionServiceWithActive } from "./get-active-flash-sales"

// FS-42 (spec 03 กฎข้อ 47–48, ADR-041 ทาง A): สินค้าของแคมเปญ flash จาก target rule ของ promotion — อ่านอย่างเดียว ไม่มี compensation

/** เพดานแถวที่อ่านต่อ promotion (กฎข้อ 48d) — เกินแล้ว warn และนับเท่าที่อ่าน */
export const MAX_PRODUCTS_PER_PROMOTION = 1000

export type GetFlashSaleProductsInput = {
  campaign_id: string
  limit: number
  offset: number
  /** sales channel ของ publishable key — กรองแบบเดียวกับ `/active` */
  sales_channel_ids: string[]
}

export type GetFlashSaleProductsOutput = {
  product_ids: string[]
  count: number
  limit: number
  offset: number
}

type ProductRow = { id: string; created_at: string | Date; sales_channels?: ({ id: string } | null)[] | null }

export const resolveFlashSaleProductIdsStep = createStep(
  "resolve-flash-sale-product-ids",
  async ({ campaign_id, limit, offset, sales_channel_ids }: GetFlashSaleProductsInput, { container }) => {
    const notFound = () =>
      new MedusaError(MedusaError.Types.NOT_FOUND, `Flash sale with id: ${campaign_id} was not found`)

    // (1) นิยาม "flash ที่ active" เดียวกับ listActiveFlashSalesStep: automatic promotion ที่ active (ช่วงเวลา campaign) + FlashSaleConfig
    // กรองผ่าน `campaign` ไม่ใช่ `campaign_id` (แบบ hooks/flash-sale-allocation.ts): `listActivePromotions` กระจาย filter เข้าแขนง
    // `campaign_id: null` ด้วย — `campaign_id` จะทับ null แล้วข้ามเงื่อนไขช่วงเวลาของ campaign (แคมเปญหมดเวลาจะไม่ได้ 404)
    const promotionModule = container.resolve<PromotionServiceWithActive>(Modules.PROMOTION)
    const promotions = (
      await promotionModule.listActivePromotions(
        { is_automatic: true, campaign: { id: [campaign_id] } },
        {
          relations: [
            "campaign",
            "application_method",
            "application_method.target_rules",
            "application_method.target_rules.values",
          ],
        }
      )
    ).filter((p) => p.campaign?.id === campaign_id && p.code)
    if (!promotions.length) {
      throw notFound()
    }
    const flashSale: FlashSaleModuleService = container.resolve(FLASH_SALE_MODULE)
    const [config] = await flashSale.listFlashSaleConfigs({ campaign_id }, { select: ["id"] })
    if (!config) {
      throw notFound()
    }

    // (2) แปลง rule — นับเฉพาะ standard + items (ชุดเดียวกับที่ preview คิดราคา, กฎข้อ 48a)
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const filters: { promotionId: string; filter: Record<string, unknown> }[] = []
    const unconvertible: string[] = []
    for (const promotion of promotions as FlashPromotionLike[]) {
      if (promotion.type !== "standard" || promotion.application_method?.target_type !== "items") {
        continue
      }
      const filter = flashTargetProductFilter(promotion)
      if (filter) {
        filters.push({ promotionId: promotion.id, filter })
      } else {
        unconvertible.push(promotion.id)
      }
    }
    if (unconvertible.length) {
      logger.warn(`flash-sale products: target rules not convertible for promotions ${unconvertible.join(",")}`)
    }

    // (3) query.graph ครั้งเดียวต่อ promotion (กฎข้อ 48e) — status published อยู่ในตัวกรองให้เพดานนับเฉพาะ published
    // sales channel เป็น link ข้าม module จึงกรองในโค้ดหลังอ่าน ≤ MAX_PRODUCTS_PER_PROMOTION แถว — เพดานนับสินค้านอก channel ของ key ด้วย
    const channels = new Set(sales_channel_ids)
    const products = new Map<string, number>()
    const overCap: string[] = []
    await Promise.all(
      filters.map(async ({ promotionId, filter }) => {
        const { data, metadata } = await query.graph({
          entity: "product",
          fields: ["id", "created_at", "status", "sales_channels.id"],
          filters: { ...filter, status: "published" } as Record<string, unknown>,
          pagination: { skip: 0, take: MAX_PRODUCTS_PER_PROMOTION, order: { created_at: "DESC" } },
        })
        if ((metadata?.count ?? 0) > MAX_PRODUCTS_PER_PROMOTION) {
          overCap.push(promotionId)
        }
        for (const row of data as unknown as ProductRow[]) {
          if ((row.sales_channels ?? []).some((sc) => !!sc && channels.has(sc.id))) {
            products.set(row.id, new Date(row.created_at).getTime())
          }
        }
      })
    )
    if (overCap.length) {
      logger.warn(
        `flash-sale products: promotions ${overCap.join(",")} match more than ${MAX_PRODUCTS_PER_PROMOTION} products — counted the first ${MAX_PRODUCTS_PER_PROMOTION} each`
      )
    }

    // (4) union → ใหม่ก่อน แล้ว id (Q-R56-2) → ตัดหน้า
    const sorted = [...products.entries()]
      .sort(([idA, a], [idB, b]) => b - a || (idA < idB ? -1 : idA > idB ? 1 : 0))
      .map(([id]) => id)

    return new StepResponse<GetFlashSaleProductsOutput>({
      product_ids: sorted.slice(offset, offset + limit),
      count: sorted.length,
      limit,
      offset,
    })
  }
)

export const getFlashSaleProductsWorkflow = createWorkflow(
  "get-flash-sale-products",
  (input: GetFlashSaleProductsInput) => new WorkflowResponse(resolveFlashSaleProductIdsStep(input))
)
