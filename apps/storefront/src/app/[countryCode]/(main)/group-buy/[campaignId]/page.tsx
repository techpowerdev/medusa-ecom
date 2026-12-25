import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listGroupBuyMemberships, retrieveActiveGroupBuyCampaign } from "@lib/data/group-buy"
import { listProducts } from "@lib/data/products"
import GroupList, { type GroupListProduct } from "@modules/group-buy/components/group-list"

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

  const productId = campaign.product_id
  const [product, memberships] = await Promise.all([
    // กฎ 80e: ไม่ขายใน region (สำเร็จแต่ว่าง) แยกจากโหลดล้ม
    productId
      ? listProducts({ countryCode, queryParams: { id: [productId], limit: 1 } }).then(
          ({ response }): GroupListProduct => ({ product: response.products[0] ?? null }),
          (): GroupListProduct => ({ error: true })
        )
      : ({ product: null } as GroupListProduct),
    // ยังไม่ login / อ่านล้ม → null = ไม่รู้ (ไม่ซ่อนอะไรเพิ่ม — backend ตัดสินตอน join)
    listGroupBuyMemberships(),
  ])
  const mine = memberships?.memberships.find((m) => m.campaign?.id === campaign.id && m.status !== "cancelled" && m.group)
  const myGroup = mine?.group ? { id: mine.group.id, token: mine.group.join_token } : null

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
