import { type FlashSale, orderByIds } from "@lib/util/flash-sale"
import {
  hasHomeCampaigns,
  type ActiveGroupBuyCampaign,
} from "@lib/util/home-campaigns"
import { HttpTypes } from "@medusajs/types"
import { CardFlashPricesProvider } from "@modules/products/components/flash-sale"
import FlashCampaignCard from "./flash-campaign-card"
import GroupCampaignCard from "./group-campaign-card"
import {
  CampaignSlide,
  CampaignsSection,
  type GroupCardItem,
  GroupCampaignCards,
  GroupOnlyCampaigns,
} from "./group-campaign-gate"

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
  // GB-N14 (spec 04 กฎข้อ 67b): การ์ดกลุ่ม render ฝั่ง server แล้วให้ client wrapper ตัดสินตามข้อมูลแฟลช
  const groupItems: GroupCardItem[] = groupCampaigns.map((campaign) => {
    const product =
      (campaign.product_id && byId.get(campaign.product_id)) || null
    return {
      id: campaign.id,
      productId: product?.id ?? null,
      card: (
        <GroupCampaignCard
          key={campaign.id}
          campaign={campaign}
          product={product}
          countryCode={countryCode}
          now={now}
        />
      ),
    }
  })
  // FS-44 (กฎข้อ 49c) + GB-N14 (กฎข้อ 67a): ราคา flash ของทุกชิ้นในการ์ด flash และสินค้าของการ์ดกลุ่มใน request เดียว (ฝั่ง client, no-store) — ไม่มีชิ้น → ไม่ยิง
  const variantIdsByProduct = Object.fromEntries(
    [
      ...Object.values(flashCards).flat(),
      ...groupItems.flatMap((item) =>
        item.productId ? [byId.get(item.productId)!] : []
      ),
    ].map((p) => [p.id, (p.variants ?? []).map((v) => v.id)])
  )

  // GB-N14 (กฎข้อ 67e): ไม่มีการ์ดแฟลช → ส่วนนี้ render เมื่อมีการ์ดกลุ่มที่แสดงได้ ≥ 1 ใบเท่านั้น
  if (!flashSales.length) {
    return (
      <GroupOnlyCampaigns
        regionId={regionId}
        variantIdsByProduct={variantIdsByProduct}
        items={groupItems}
      />
    )
  }

  return (
    <CampaignsSection>
      <CardFlashPricesProvider
        regionId={regionId}
        variantIdsByProduct={variantIdsByProduct}
      >
        {flashSales.map((sale) => (
          <CampaignSlide key={sale.id} wide={flashCards[sale.id].length > 0}>
            <FlashCampaignCard
              sale={sale}
              now={now}
              products={flashCards[sale.id]}
              count={flashProducts[sale.id]?.count ?? 0}
            />
          </CampaignSlide>
        ))}
        <GroupCampaignCards items={groupItems} />
      </CardFlashPricesProvider>
    </CampaignsSection>
  )
}
