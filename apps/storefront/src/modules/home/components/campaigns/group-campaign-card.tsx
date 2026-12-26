import { cn } from "@/lib/utils"
import { FLASH_ITEM_QUOTA_FULL_TEXT } from "@lib/util/flash-sale"
import { getProductPrice } from "@lib/util/get-product-price"
import { featuredPool, otherJoinableCount } from "@lib/util/group-list"
import { groupDiscountValue, groupSharePath } from "@lib/util/group-page"
import { canCreateTeam, groupDiscountedAmount, poolProgress, type ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import Link from "next/link"
import Countdown from "@modules/common/components/countdown"
import Thumbnail from "@modules/products/components/thumbnail"
import CreateTeamButton from "./create-team-button"

type Props = {
  campaign: ActiveGroupBuyCampaign
  /** สินค้าเดียวของ `product_id` (กฎข้อ 30) — null เมื่อไม่ขายใน region นี้ */
  product: HttpTypes.StoreProduct | null
  countryCode: string
  now: number
}

/**
 * GB-7c (spec 04 กฎข้อ 29a, 29g, AC-48): การ์ดแคมเปญ group buy — สินค้า ราคาก่อน/หลังส่วนลด pool ที่เปิดอยู่ และปุ่มสร้างทีม
 * GB-N24 (กฎ 78): pool = `featuredPool` (ใกล้ครบที่เข้าร่วมได้) + "ดูอีก N กลุ่ม"; ชื่อแคมเปญไปหน้ารายการ; สิทธิ์หมด → จางแบบ FS-N5
 * (opacity ที่รูป ข้อความสี token) + "สิทธิ์หมดแล้ว" ไม่มีลิงก์ join/สร้างทีม; แคมเปญ pool ที่ไม่มีกลุ่มรับ → ข้อความ
 */
export default function GroupCampaignCard({ campaign, product, countryCode, now }: Props) {
  const discount = groupDiscountValue(campaign.discount)
  const price = product ? getProductPrice({ product }).cheapestPrice : null
  const after = price ? groupDiscountedAmount(price.calculated_price_number, price.currency_code, campaign.discount) : null
  const soldOut = campaign.sold_out
  const pool = featuredPool(campaign, now)
  const progress = pool ? poolProgress(pool, campaign) : null
  const more = otherJoinableCount(campaign, now)
  const listPath = `/${countryCode}/group-buy/${encodeURIComponent(campaign.id)}`
  const muted = soldOut && "text-muted-foreground"

  return (
    <div
      className="flex h-full flex-col gap-y-3 rounded-rounded border border-border p-4"
      data-testid="group-campaign-card"
      data-campaign-id={campaign.id}
      data-quota-full={soldOut ? "true" : undefined}
    >
      <span className="text-xs leading-5 font-normal text-muted-foreground">ซื้อกลุ่ม</span>
      <h3 className="text-sm leading-6 font-semibold break-words">
        <Link
          href={listPath}
          className={cn("hover:underline underline-offset-4", muted)}
          data-testid="group-campaign-link"
        >
          {campaign.name}
        </Link>
      </h3>
      {product && (
        <div className="flex items-center gap-x-3">
          <div className={cn("w-20 shrink-0", soldOut && "opacity-50")} data-testid="group-campaign-thumbnail">
            <Thumbnail thumbnail={product.thumbnail} images={product.images} size="square" alt={product.title} />
          </div>
          <div className="flex min-w-0 flex-col gap-y-1">
            {/* testid เดียวกับชื่อสินค้าบนการ์ดอื่น — ข้อมูลจาก backend (store-content.spec ไม่นับเป็นข้อความของ storefront) */}
            <span className={cn("text-xs leading-5 font-normal break-words", muted)} data-testid="product-title">
              {product.title}
            </span>
            {price && (
              <p className="flex flex-wrap items-baseline gap-x-2" data-testid="group-campaign-price">
                {after != null ? (
                  <>
                    <s className="text-xs leading-5 font-normal text-muted-foreground">{price.calculated_price}</s>
                    <span className={cn("text-sm leading-6 font-semibold", soldOut ? "text-muted-foreground" : "text-primary")}>
                      {convertToLocale({ amount: after, currency_code: price.currency_code })}
                    </span>
                  </>
                ) : (
                  <span className={cn("text-sm leading-6 font-semibold", muted)}>{price.calculated_price}</span>
                )}
              </p>
            )}
          </div>
        </div>
      )}
      {discount && (
        <p
          className={cn("text-xs leading-5 font-normal", soldOut ? "text-muted-foreground" : "text-primary")}
          data-testid="group-campaign-discount"
        >
          ลด {discount} เมื่อกลุ่มครบเป้าหมาย
        </p>
      )}
      <Countdown endsAt={campaign.ends_at} now={now} testId="group-campaign-countdown" expiredLabel="หมดเวลาแล้ว" />
      {soldOut && (
        <p className="text-xs leading-5 font-normal whitespace-nowrap text-foreground" data-testid="group-campaign-quota-full">
          {FLASH_ITEM_QUOTA_FULL_TEXT}
        </p>
      )}
      {pool && progress && (
        <div className="flex flex-col gap-y-2">
          <span className="text-xs leading-5 font-normal" data-testid="group-campaign-progress">
            กลุ่มเปิด{" "}
            <span className="tabular-nums">
              {progress.current} / {progress.target}
            </span>{" "}
            {progress.unit}
          </span>
          <Link
            href={groupSharePath(countryCode, pool.join_token)}
            className="text-xs leading-5 font-normal text-primary underline underline-offset-4"
            data-testid="group-pool-link"
          >
            เข้าร่วมกลุ่มเปิด
          </Link>
          {more > 0 && (
            <Link
              href={listPath}
              className="text-xs leading-5 font-normal text-primary underline underline-offset-4"
              data-testid="group-campaign-more-pools"
            >
              ดูอีก {more} กลุ่มที่เปิดอยู่
            </Link>
          )}
        </div>
      )}
      {!pool && !soldOut && !canCreateTeam(campaign) && (
        <p className="text-xs leading-5 font-normal" data-testid="group-campaign-no-pool">
          ยังไม่มีกลุ่มที่รับสมาชิกใหม่
        </p>
      )}
      {!soldOut && canCreateTeam(campaign) && <CreateTeamButton campaignId={campaign.id} countryCode={countryCode} />}
    </div>
  )
}
