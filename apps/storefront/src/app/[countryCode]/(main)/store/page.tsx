import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listActiveGroupBuyCampaigns } from "@lib/data/group-buy"
import { getRegion } from "@lib/data/regions"
import StoreTemplate from "@modules/store/templates"

export const metadata: Metadata = {
  title: "สินค้าทั้งหมด",
  description: "เลือกดูสินค้าทั้งหมดของร้าน",
}

export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  // GB-N15 (spec 04 กฎข้อ 68a): แคมเปญกลุ่มดึงครั้งเดียวต่อ render (ล้ม → [] = การ์ดเดิม) ไม่ดึงใน client/ต่อชุด hit
  const [region, groupCampaigns] = await Promise.all([
    getRegion(countryCode),
    listActiveGroupBuyCampaigns(),
  ])

  if (!region) {
    notFound()
  }

  return (
    <StoreTemplate
      currencyCode={region.currency_code}
      regionId={region.id}
      groupCampaigns={groupCampaigns}
    />
  )
}
