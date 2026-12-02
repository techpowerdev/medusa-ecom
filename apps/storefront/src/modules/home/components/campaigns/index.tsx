import { type FlashSale, orderByIds } from "@lib/util/flash-sale"
import {
  hasHomeCampaigns,
  type ActiveGroupBuyCampaign,
} from "@lib/util/home-campaigns"
import { HttpTypes } from "@medusajs/types"
import { CardFlashPricesProvider } from "@modules/products/components/flash-sale"
import FlashCampaignCard from "./flash-campaign-card"
import GroupCampaignCard from "./group-campaign-card"

type Props = {
  flashSales: FlashSale[]
  groupCampaigns: ActiveGroupBuyCampaign[]
  products: HttpTypes.StoreProduct[]
  /** FS-44 (spec 03 กฎข้อ 49a): id สินค้า ≤ 4 + จำนวนทั้งหมดต่อแคมเปญ flash (ไม่มี key = 0 ชิ้น) — รายละเอียดอยู่ใน `products` */
  flashProducts?: Record<string, { product_ids: string[]; count: number }>
  regionId: string
  countryCode: string
  now: number
}

// GB-7c (spec 04 กฎข้อ 29a, AC-48): แคมเปญ flash + group buy ที่ active บนหน้าแรก (ไม่มีหน้า /group-buy แยก — Q15)
// ข้อมูลใช้ cache ของหน้าแรก (ADR-017); ไม่มีแคมเปญเลย → ไม่แสดงส่วนนี้
export default function HomeCampaigns({
  flashSales,
  groupCampaigns,
  products,
  flashProducts = {},
  regionId,
  countryCode,
  now,
}: Props) {
  if (!hasHomeCampaigns(flashSales, groupCampaigns)) return null
  const byId = new Map(products.map((p) => [p.id, p]))
  const flashCards = Object.fromEntries(
    flashSales.map((sale) => [
      sale.id,
      orderByIds(products, flashProducts[sale.id]?.product_ids ?? []),
    ])
  )
  // FS-44 (กฎข้อ 49c): ราคา flash ของทุกชิ้นในทุกการ์ด flash ใน request เดียว (ฝั่ง client, no-store) — ไม่มีชิ้น → ไม่ยิง
  const variantIdsByProduct = Object.fromEntries(
    Object.values(flashCards)
      .flat()
      .map((p) => [p.id, (p.variants ?? []).map((v) => v.id)])
  )

  return (
    <section className="content-container py-12" data-testid="home-campaigns">
      <h2 className="text-lg leading-[1.8rem] mb-6">แคมเปญที่กำลังจัด</h2>
      <CardFlashPricesProvider
        regionId={regionId}
        variantIdsByProduct={variantIdsByProduct}
      >
        <ul className="grid grid-cols-1 gap-4 small:grid-cols-2 medium:grid-cols-3">
          {flashSales.map((sale) => (
            <FlashCampaignCard
              key={sale.id}
              sale={sale}
              now={now}
              products={flashCards[sale.id]}
              count={flashProducts[sale.id]?.count ?? 0}
            />
          ))}
          {groupCampaigns.map((campaign) => (
            <GroupCampaignCard
              key={campaign.id}
              campaign={campaign}
              product={
                (campaign.product_id && byId.get(campaign.product_id)) || null
              }
              countryCode={countryCode}
              now={now}
            />
          ))}
        </ul>
      </CardFlashPricesProvider>
    </section>
  )
}
