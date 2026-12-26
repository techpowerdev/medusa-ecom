"use client"

import type { ReactNode } from "react"

import { cardGroupPrice } from "@lib/util/card-group-price"
import { flashPriceAbsent } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import { CardFlashView, useCardFlashState } from "../flash-sale"
import { CardGroupBadge, CardGroupPriceView, CardGroupTarget } from "."

/**
 * GB-N13 (spec 04 กฎข้อ 66 b–c): เนื้อการ์ดของหน้า static (rail หน้าแรก, สินค้าที่เกี่ยวข้อง) — ตัดสินราคา/ป้ายกลุ่มฝั่ง client
 * จากข้อมูลแฟลชของ `CardFlashPricesProvider` (ยังไม่ ready → การ์ดเดิม จึงไม่มี hydration mismatch); `cardGroupPrice`
 * ครั้งเดียวต่อ render ด้วย `Date.now()` ค่าเดียวแล้วส่งผลเดียวกันให้ป้าย/ราคา/เป้าหมาย; ไม่ประเมินซ้ำตามเวลา (ไม่มี interval)
 * markup เท่ากับทาง server ของ `ProductPreview` (รูปห่อ `div` ตลอดเพื่อไม่ remount รูปตอนป้ายขึ้น)
 */
export function LiveCardGroup({
  productId,
  groupCampaigns,
  amount,
  currencyCode,
  thumbnail,
  title,
  fallback,
}: {
  productId: string
  groupCampaigns: ActiveGroupBuyCampaign[]
  /** ราคาที่การ์ดแสดง (`cheapestPrice.calculated_price_number`) */
  amount: number
  currencyCode: string
  thumbnail: ReactNode
  title: ReactNode
  /** ราคาเดิมของการ์ด (`PreviewPrice`) */
  fallback: ReactNode
}) {
  // GB-N40 (spec 04 กฎ 93i): อ่าน CardFlashState ทั้งก้อนจาก Provider (แบบ group-campaign-gate) ไม่ประกอบ state เอง
  const flash = useCardFlashState()
  const entry = flash.prices[productId]
  const group = cardGroupPrice({
    campaigns: groupCampaigns,
    amount,
    currencyCode,
    flashAbsent: flashPriceAbsent(flash, productId),
    // eslint-disable-next-line react-hooks/purity -- ตัดสิน ณ ตอนข้อมูลแฟลชพร้อม (กฎ 66b); ไม่ประเมินซ้ำ (66c)
    now: Date.now(),
  })

  return (
    <>
      <div className={group ? "relative" : undefined}>
        {group && <CardGroupBadge group={group} />}
        {thumbnail}
      </div>
      <div className="flex flex-wrap text-sm leading-5 mt-4 justify-between gap-x-2">
        {title}
        <div className="flex flex-wrap items-center gap-x-2">
          {group ? <CardGroupPriceView group={group} /> : <CardFlashView flash={entry} fallback={fallback} />}
        </div>
        {group && <CardGroupTarget group={group} />}
      </div>
    </>
  )
}
