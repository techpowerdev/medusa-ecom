"use client"

import { cn } from "@/lib/utils"
import { campaignCardPrice } from "@lib/util/flash-sale"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { CampaignFlashView, useCardFlashPrice } from "@modules/products/components/flash-sale"
import type { ReactNode } from "react"

/**
 * FS-N5 (spec 03 กฎข้อ 57i): ชิ้นสินค้าบนการ์ดแคมเปญแฟลชหน้าแรก — อ่านข้อมูลแฟลชครั้งเดียวแล้วใช้ผลเดียวกันกับรูป/ชื่อ/ราคา
 * สิทธิ์หมด → จางทั้งใบ (opacity ที่รูป, ข้อความสี token — ไม่ใส่ opacity บนข้อความ) แต่ยังเป็นลิงก์ที่คลิกได้
 * `thumbnail`/`fallback` render จาก server แล้วส่งเข้ามา
 */
export default function FlashCampaignItem({
  productId,
  handle,
  title,
  campaignId,
  thumbnail,
  fallback,
}: {
  productId: string
  handle: string | null | undefined
  title: string
  campaignId: string
  thumbnail: ReactNode
  fallback: ReactNode
}) {
  const flash = useCardFlashPrice(productId)
  const quotaFull = campaignCardPrice(flash, campaignId)?.quotaFull === true
  return (
    <li
      className="min-w-0"
      data-testid="flash-campaign-product"
      data-product-id={productId}
      data-quota-full={quotaFull ? "true" : undefined}
    >
      <LocalizedClientLink href={`/products/${handle}`} className="group flex flex-col gap-y-2">
        <div className={quotaFull ? "opacity-50" : undefined}>{thumbnail}</div>
        <span
          className={cn("text-xs leading-5 font-normal break-words", quotaFull && "text-muted-foreground")}
          data-testid="product-title"
        >
          {title}
        </span>
        <div className="flex flex-wrap items-baseline gap-x-2 text-sm leading-[1.4rem]">
          <CampaignFlashView flash={flash} campaignId={campaignId} fallback={fallback} />
        </div>
      </LocalizedClientLink>
    </li>
  )
}
