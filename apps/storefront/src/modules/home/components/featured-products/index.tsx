import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import { HttpTypes } from "@medusajs/types"
import ProductRail from "@modules/home/components/featured-products/product-rail"

export default async function FeaturedProducts({
  collections,
  region,
  groupCampaigns,
}: {
  collections: HttpTypes.StoreCollection[]
  region: HttpTypes.StoreRegion
  /** GB-N13 (spec 04 กฎข้อ 66a): ผลของ `listActiveGroupBuyCampaigns` ที่หน้าแรกดึงแล้ว */
  groupCampaigns: ActiveGroupBuyCampaign[]
}) {
  return collections.map((collection) => (
    <li key={collection.id}>
      <ProductRail
        collection={collection}
        region={region}
        groupCampaigns={groupCampaigns}
      />
    </li>
  ))
}
