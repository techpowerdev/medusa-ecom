import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import PreviewPrice from "@modules/products/components/product-preview/price"
import Thumbnail from "@modules/products/components/thumbnail"
import FlashCampaignItem from "./flash-campaign-item"

/**
 * FS-44 (spec 03 กฎข้อ 49b, f): แถวสินค้าของการ์ดแคมเปญ flash — ≤ 4 ชิ้นตามลำดับของ route, 2 คอลัมน์ (< small) / 4 คอลัมน์ (≥ small)
 * ราคา flash อ่านจาก `CardFlashPricesProvider` ของส่วนแคมเปญ (ฝั่ง client, no-store); ยังไม่ได้ข้อมูล/แคมเปญอื่น → ราคาปกติ
 * FS-N5 (กฎข้อ 57c, i): สิทธิ์หมด → ราคาแฟลช + "สิทธิ์หมดแล้ว" และชิ้นจาง ตัดสินใน `FlashCampaignItem` (client) ต่อชิ้น
 */
export default function FlashCampaignProducts({
  campaignId,
  products,
}: {
  campaignId: string
  products: HttpTypes.StoreProduct[]
}) {
  return (
    <ul className="grid grid-cols-2 gap-4 small:grid-cols-4" data-testid="flash-campaign-products">
      {products.map((product) => {
        const { cheapestPrice } = getProductPrice({ product })
        return (
          <FlashCampaignItem
            key={product.id}
            productId={product.id}
            handle={product.handle}
            title={product.title}
            campaignId={campaignId}
            thumbnail={
              <Thumbnail
                thumbnail={product.thumbnail}
                images={product.images}
                size="square"
                alt={product.title}
                data-testid="flash-campaign-product-thumbnail"
              />
            }
            fallback={cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          />
        )
      })}
    </ul>
  )
}
