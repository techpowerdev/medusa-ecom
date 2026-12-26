import { Metadata } from "next"
import { notFound } from "next/navigation"

import { retrieveCustomer } from "@lib/data/customer"
import { listGroupBuyMemberships, retrieveActiveGroupBuyCampaign } from "@lib/data/group-buy"
import { retrieveGroupProduct } from "@lib/data/group-product"
import { campaignGroupOf } from "@lib/util/group-page"
import GroupList from "@modules/group-buy/components/group-list"

// GB-N23 (spec 04 กฎ 77): รายการกลุ่ม pool ของแคมเปญ — อ่าน no-store ทุกครั้งที่โหลด (dynamic) ไม่ให้ index แบบ `/g/`
export const metadata: Metadata = {
  title: "เลือกกลุ่มซื้อ",
  description: "เลือกกลุ่มที่เปิดรับสมาชิกของแคมเปญซื้อกลุ่ม",
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ countryCode: string; campaignId: string }> }

export default async function GroupListPage(props: Props) {
  const { countryCode, campaignId } = await props.params
  const campaign = await retrieveActiveGroupBuyCampaign(campaignId)
  if (!campaign) {
    notFound()
  }

  const [product, memberships] = await Promise.all([
    // กฎ 80e: ไม่ขายใน region (สำเร็จแต่ว่าง) แยกจากโหลดล้ม — data function เดียวกับหน้า `/g/` (GB-N26)
    retrieveGroupProduct(countryCode, campaign.product_id),
    // ยังไม่ login / อ่านล้ม → null = ไม่รู้ (ไม่ซ่อนอะไรเพิ่ม — backend ตัดสินตอน join)
    // GB-N34 (กฎ 84): อ่าน GB-8 เฉพาะเมื่อ login แบบหน้า `/g/` (GB-N26) — ไม่ยิง request ที่ได้ 401 แน่นอน
    retrieveCustomer()
      .catch(() => null)
      .then((c) => (c ? listGroupBuyMemberships() : null)),
  ])
  const myGroup = campaignGroupOf(memberships?.memberships, campaign.id)

  return (
    <GroupList
      campaign={campaign}
      product={product}
      myGroup={myGroup}
      countryCode={countryCode}
      // เวลาของ request ใช้เริ่มนับถอยหลัง (server component render ครั้งเดียวต่อ request)
      // eslint-disable-next-line react-hooks/purity
      now={Date.now()}
    />
  )
}
