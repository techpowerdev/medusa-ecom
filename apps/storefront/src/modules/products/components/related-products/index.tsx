import { listActiveGroupBuyCampaigns } from "@lib/data/group-buy"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { groupCampaignsByProduct } from "@lib/util/card-group-price"
import { HttpTypes } from "@medusajs/types"
import { CardFlashPricesProvider } from "../flash-sale"
import Product from "../product-preview"

type RelatedProductsProps = {
  product: HttpTypes.StoreProduct
  countryCode: string
}

export default async function RelatedProducts({
  product,
  countryCode,
}: RelatedProductsProps) {
  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  // edit this function to define your related products logic
  const queryParams: HttpTypes.StoreProductListParams = {}
  if (region?.id) {
    queryParams.region_id = region.id
  }
  if (product.collection_id) {
    queryParams.collection_id = [product.collection_id]
  }
  if (product.tags) {
    queryParams.tag_id = product.tags
      .map((t) => t.id)
      .filter(Boolean) as string[]
  }
  queryParams.is_giftcard = false

  // GB-N13 (spec 04 กฎข้อ 66a): แคมเปญกลุ่มครั้งเดียวต่อหน้า (ล้ม → [] การ์ดเดิม)
  const [products, groupCampaigns] = await Promise.all([
    listProducts({
      queryParams,
      countryCode,
    }).then(({ response }) => {
      return response.products.filter(
        (responseProduct) => responseProduct.id !== product.id
      )
    }),
    listActiveGroupBuyCampaigns(),
  ])
  const groupByProduct = groupCampaignsByProduct(groupCampaigns)

  if (!products.length) {
    return null
  }

  return (
    <div className="product-page-constraint">
      <div className="flex flex-col items-center text-center mb-16">
        <span className="text-sm leading-6 font-normal text-gray-600 mb-6">
          สินค้าที่เกี่ยวข้อง
        </span>
        <p className="text-[30px] leading-[48px] font-normal text-foreground max-w-lg">
          สินค้าเหล่านี้อาจถูกใจคุณ
        </p>
      </div>

      {/* FS-N3 (spec 03 กฎข้อ 55e): PDP เป็น static → ราคา flash ของการ์ดดึงฝั่ง client ครั้งเดียวต่อหน้า (แบบ rail หน้าแรก) */}
      <CardFlashPricesProvider
        regionId={region.id}
        variantIdsByProduct={Object.fromEntries(
          products.map((p) => [p.id, (p.variants ?? []).map((v) => v.id)])
        )}
      >
        <ul
          className="grid grid-cols-2 small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8"
          data-testid="related-products"
        >
          {products.map((product) => (
            <li key={product.id}>
              <Product
                region={region}
                product={product}
                liveFlash
                groupCampaigns={groupByProduct.get(product.id)}
              />
            </li>
          ))}
        </ul>
      </CardFlashPricesProvider>
    </div>
  )
}
