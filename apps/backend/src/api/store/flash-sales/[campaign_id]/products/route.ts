import { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http"
import { getFlashSaleProductsWorkflow } from "../../../../../workflows/flash-sale/get-flash-sale-products"
import type { StoreGetFlashSaleProductsParams } from "../../validators"

/**
 * FS-42 (spec 03 กฎข้อ 47–48, ADR-041): id สินค้าของแคมเปญ flash ที่ active — สาธารณะแบบอ่านอย่างเดียว (เหมือน `/active`)
 * คืนเฉพาะ id; รายละเอียดสินค้าให้ storefront อ่านผ่าน `GET /store/products` ของ Medusa (กฎข้อ 47c)
 */
export async function GET(
  req: MedusaStoreRequest<unknown, StoreGetFlashSaleProductsParams>,
  res: MedusaResponse
) {
  const { limit, offset } = req.validatedQuery as StoreGetFlashSaleProductsParams
  const { result } = await getFlashSaleProductsWorkflow(req.scope).run({
    input: {
      campaign_id: req.params.campaign_id,
      limit,
      offset,
      sales_channel_ids: req.publishable_key_context?.sales_channel_ids ?? [],
    },
  })
  res.json(result)
}
