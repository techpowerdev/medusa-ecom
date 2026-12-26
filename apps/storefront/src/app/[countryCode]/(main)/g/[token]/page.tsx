import { Metadata } from "next"
import { notFound } from "next/navigation"

import { retrieveCustomer } from "@lib/data/customer"
import { listGroupBuyMemberships, retrievePublicGroup } from "@lib/data/group-buy"
import { retrieveGroupProduct } from "@lib/data/group-product"
import { campaignGroupOf, groupCampaignEnded, groupSharePath } from "@lib/util/group-page"
import { getSiteOrigin } from "@lib/util/site"
import GroupPage from "@modules/group-buy/components/group-page"

// GB-7a1 (spec 04 กฎข้อ 29b): หน้ากลุ่มสาธารณะ อ่าน GB-11 แบบ no-store ทุกครั้งที่โหลด — ลิงก์ของทีมไม่ควรถูก index
export const metadata: Metadata = {
  title: "ซื้อกลุ่ม",
  description: "ดูความคืบหน้าของกลุ่มซื้อและแชร์ลิงก์ให้เพื่อน",
  robots: { index: false, follow: false },
}

type Props = { params: Promise<{ countryCode: string; token: string }> }

export default async function GroupTokenPage(props: Props) {
  const { countryCode, token } = await props.params
  const view = await retrievePublicGroup(token)
  if (!view) {
    notFound()
  }

  // เวลาของ request ใช้ตัดสินหน้าสิ้นสุดและเริ่มนับถอยหลัง (server component render ครั้งเดียวต่อ request)
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now()
  // GB-N40 (spec 04 กฎ 93d): หน้าสิ้นสุด (กฎ 89) ไม่ใช้ที่อยู่/membership → ไม่อ่านลูกค้า/GB-8
  const ended = groupCampaignEnded(view.campaign, now)

  const [product, origin, { customer, memberships }] = await Promise.all([
    // GB-N26 (กฎ 80e): ไม่ขายใน region แยกจากโหลดล้ม — data function เดียวกับหน้ารายการ
    retrieveGroupProduct(countryCode, view.campaign.product_id),
    getSiteOrigin(),
    // GB-7a2: ที่อยู่ที่บันทึกไว้ (กฎข้อ 29c1) — ยังไม่ login → null (กด join → หน้า login)
    // GB-N26 (กฎ 80b): membership ของ GB-8 อ่านเฉพาะเมื่อ login — ยังไม่ login/อ่านล้ม = ไม่รู้ (ไม่ซ่อนฟอร์ม)
    ended
      ? { customer: null, memberships: null }
      : retrieveCustomer()
          .catch(() => null)
          .then(async (c) => ({ customer: c, memberships: c ? await listGroupBuyMemberships() : null })),
  ])

  return (
    <GroupPage
      view={view}
      product={product}
      shareUrl={`${origin}${groupSharePath(countryCode, token)}`}
      addresses={customer ? (customer.addresses ?? []) : null}
      myGroup={campaignGroupOf(memberships?.memberships, view.campaign.id)}
      now={now}
    />
  )
}
