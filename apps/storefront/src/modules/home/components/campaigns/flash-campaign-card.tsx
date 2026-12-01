import { cn } from "@/lib/utils"
import {
  FLASH_CAMPAIGN_BANNER_DEFAULT,
  FLASH_CARD_SOLD_OUT_TEXT,
  type FlashSale,
  showFlashViewAll,
} from "@lib/util/flash-sale"
import { HttpTypes } from "@medusajs/types"
import Countdown from "@modules/common/components/countdown"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import FlashCampaignProducts from "./flash-campaign-products"

type Props = {
  sale: FlashSale
  now: number
  /** FS-44 (spec 03 กฎข้อ 49a): สินค้า ≤ 4 ชิ้นของแคมเปญตามลำดับของ route — [] = การ์ดเดิม (กฎข้อ 49e) */
  products?: HttpTypes.StoreProduct[]
  /** จำนวนสินค้าทั้งหมดของแคมเปญ (`count` ของ route) */
  count?: number
}

/**
 * GB-7c (spec 04 กฎข้อ 29a): การ์ดแคมเปญ flash บนหน้าแรก — ชื่อ/banner/นับถอยหลังจาก FS-4
 * FS-44 (spec 03 กฎข้อ 49, 52): + แถวสินค้า (การ์ดกินเต็มแถว) + "ดูทั้งหมด" เมื่อ > 4 ชิ้น; sold out = ป้ายระดับแคมเปญสี muted
 */
export default function FlashCampaignCard({ sale, now, products = [], count = 0 }: Props) {
  const hasProducts = products.length > 0
  return (
    <li
      className={cn("flex flex-col gap-y-2 rounded-rounded border border-primary p-4", hasProducts && "col-span-full")}
      data-testid="flash-campaign-card"
      data-campaign-id={sale.id}
    >
      <span className="text-xs leading-5 font-normal text-primary">แฟลชเซล</span>
      <h3 className="text-sm leading-6 font-semibold break-words">{sale.name}</h3>
      <p className="text-xs leading-5 font-normal break-words">{sale.banner_text || FLASH_CAMPAIGN_BANNER_DEFAULT}</p>
      {sale.show_countdown && (
        <Countdown endsAt={sale.ends_at} now={now} testId="flash-campaign-countdown" expiredLabel="หมดเวลาแล้ว" />
      )}
      {sale.sold_out ? (
        // FS-44 (กฎข้อ 52): สิทธิ์ราคาพิเศษหมด แต่ยังซื้อได้ราคาปกติ → สี muted แบบการ์ดสินค้า/PDP (ไม่ใช่สี error)
        <p className="text-xs leading-5 font-normal text-muted-foreground" data-testid="flash-campaign-sold-out">
          {FLASH_CARD_SOLD_OUT_TEXT}
        </p>
      ) : (
        sale.show_remaining &&
        sale.remaining_units != null && <p className="text-xs leading-5 font-normal">เหลือ {sale.remaining_units} ชิ้น</p>
      )}
      {hasProducts && <FlashCampaignProducts campaignId={sale.id} products={products} />}
      {hasProducts && showFlashViewAll(count) && (
        <LocalizedClientLink
          href={`/flash-sales/${encodeURIComponent(sale.id)}`}
          className="self-start text-xs leading-5 font-normal text-primary underline underline-offset-4"
          data-testid="flash-campaign-view-all"
        >
          ดูทั้งหมด
        </LocalizedClientLink>
      )}
    </li>
  )
}
