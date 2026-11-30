import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { allocationStale, campaignRemaining } from "../../../../../../lib/flash-sale-allocation"
import { FLASH_SALE_MODULE } from "../../../../../../modules/flash_sale"
import type FlashSaleModuleService from "../../../../../../modules/flash_sale/service"
import type { StoreGetFlashSaleAllocationsParams } from "../../../../flash-sales/validators"

type Item = { id: string; variant_id?: string | null; quantity?: number | string | null }
type AllocationLine = {
  line_item_id: string
  variant_id: string | null
  campaign_id: string
  quantity: number
  flash_units: number
}

const notFound = () => new MedusaError(MedusaError.Types.NOT_FOUND, "Cart or order not found")

/**
 * FS-32 (spec 03 กฎข้อ 37, AC-39): หน่วยราคา flash ต่อ line ของ cart/order ของลูกค้าผู้เรียก (FS-34 แสดงสองบรรทัดย่อย)
 * - อ่านอย่างเดียว ไม่เรียก `computeActions`; auth ของ customer มาจาก middleware `/store/customers/me*` ของ Medusa
 * - `cart_id`: เฉพาะ allocation ของ line ที่ยังอยู่ใน cart และ quantity ตรง; `stale` = Σ flash_units ของ campaign > สิทธิ์ที่เหลือปัจจุบัน
 * - `order_id`: cart ผ่าน link `order.cart` แล้ว map allocation ของ line ที่ยังอยู่ใน cart เข้า order item ด้วย `variant_id`
 *   (variant ที่มีหลาย order item หรือ quantity ไม่ตรง → ไม่คืนแถวนั้น); `stale=false`
 */
export async function GET(
  req: AuthenticatedMedusaRequest<unknown, StoreGetFlashSaleAllocationsParams>,
  res: MedusaResponse
) {
  const { cart_id, order_id } = req.validatedQuery as StoreGetFlashSaleAllocationsParams
  const customerId = req.auth_context.actor_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const flashSale: FlashSaleModuleService = req.scope.resolve(FLASH_SALE_MODULE)

  let lines: AllocationLine[]
  let stale = false

  if (cart_id) {
    const { data } = await query.graph({
      entity: "cart",
      fields: ["id", "customer_id", "items.id", "items.quantity"],
      filters: { id: cart_id },
    })
    const cart = data[0] as { customer_id?: string | null; items?: (Item | null)[] | null } | undefined
    if (!cart || cart.customer_id !== customerId) {
      throw notFound()
    }
    const quantityOf = new Map((cart.items ?? []).flatMap((i) => (i ? [[i.id, Number(i.quantity)] as const] : [])))
    const allocations = await flashSale.listFlashSaleCartAllocations({ cart_id })
    lines = allocations
      .filter((a) => quantityOf.get(a.line_item_id) === a.quantity)
      .map((a) => ({
        line_item_id: a.line_item_id,
        variant_id: a.variant_id ?? null,
        campaign_id: a.campaign_id,
        quantity: a.quantity,
        flash_units: a.units,
      }))

    const campaignIds = [...new Set(lines.map((l) => l.campaign_id))]
    if (campaignIds.length) {
      const [configs, usages] = await Promise.all([
        flashSale.listFlashSaleConfigs({ campaign_id: campaignIds }),
        flashSale.listFlashSaleUsages({ campaign_id: campaignIds, customer_id: customerId }),
      ])
      const usageOf = new Map(usages.map((u) => [u.campaign_id, u]))
      stale = allocationStale(
        lines,
        Object.fromEntries(configs.map((c) => [c.campaign_id, campaignRemaining(c, usageOf.get(c.campaign_id))]))
      )
    }
  } else {
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id", "items.id", "items.variant_id", "items.quantity", "cart.id", "cart.items.id"],
      filters: { id: order_id },
    })
    const order = data[0] as
      | {
          customer_id?: string | null
          items?: (Item | null)[] | null
          cart?: { id: string; items?: ({ id: string } | null)[] | null } | null
        }
      | undefined
    if (!order || order.customer_id !== customerId) {
      throw notFound()
    }
    const itemsOfVariant = new Map<string, Item[]>()
    for (const item of order.items ?? []) {
      if (item?.variant_id) {
        itemsOfVariant.set(item.variant_id, [...(itemsOfVariant.get(item.variant_id) ?? []), item])
      }
    }
    const allocations = order.cart?.id ? await flashSale.listFlashSaleCartAllocations({ cart_id: order.cart.id }) : []
    // FS-39 (review #669): เฉพาะ allocation ของ line ที่ยังอยู่ใน cart — แถวค้างของ line ที่ถูกลบไม่ถูก map แม้ variant/quantity ตรง
    const cartLineIds = new Set((order.cart?.items ?? []).flatMap((i) => (i ? [i.id] : [])))
    lines = allocations.flatMap((a) => {
      const items = a.variant_id ? itemsOfVariant.get(a.variant_id) : undefined
      if (!cartLineIds.has(a.line_item_id) || items?.length !== 1 || Number(items[0].quantity) !== a.quantity) {
        return []
      }
      return [
        {
          line_item_id: items[0].id,
          variant_id: a.variant_id,
          campaign_id: a.campaign_id,
          quantity: a.quantity,
          flash_units: a.units,
        },
      ]
    })
  }

  res.setHeader("Cache-Control", "private, no-store")
  res.json({ lines, stale })
}
