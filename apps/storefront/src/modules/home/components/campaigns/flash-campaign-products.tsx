import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { CampaignCardFlashPrice } from "@modules/products/components/flash-sale"
import PreviewPrice from "@modules/products/components/product-preview/price"
import Thumbnail from "@modules/products/components/thumbnail"

/**
 * FS-44 (spec 03 กฎข้อ 49b, f): แถวสินค้าของการ์ดแคมเปญ flash — ≤ 4 ชิ้นตามลำดับของ route, 2 คอลัมน์ (< small) / 4 คอลัมน์ (≥ small)
 * ราคา flash อ่านจาก `CardFlashPricesProvider` ของส่วนแคมเปญ (ฝั่ง client, no-store); ยังไม่ได้ข้อมูล/แคมเปญอื่น → ราคาปกติ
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
          <li key={product.id} className="min-w-0" data-testid="flash-campaign-product" data-product-id={product.id}>
            <LocalizedClientLink href={`/products/${product.handle}`} className="group flex flex-col gap-y-2">
              <Thumbnail
                thumbnail={product.thumbnail}
                images={product.images}
                size="square"
                alt={product.title}
                data-testid="flash-campaign-product-thumbnail"
              />
              <span className="text-xs leading-5 font-normal break-words" data-testid="product-title">
                {product.title}
              </span>
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm leading-[1.4rem]">
                <CampaignCardFlashPrice
                  productId={product.id}
                  campaignId={campaignId}
                  fallback={cheapestPrice && <PreviewPrice price={cheapestPrice} />}
                />
              </div>
            </LocalizedClientLink>
          </li>
        )
      })}
    </ul>
  )
}
