import { Suspense } from "react"

import { FLASH_CAMPAIGN_BANNER_DEFAULT, FLASH_CARD_SOLD_OUT_TEXT, type FlashSale } from "@lib/util/flash-sale"
import { OptionValueIds } from "@lib/util/product-option-filters"
import Countdown from "@modules/common/components/countdown"
import InteractiveLink from "@modules/common/components/interactive-link"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@modules/store/components/refinement-list"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import PaginatedProducts from "@modules/store/templates/paginated-products"

type Props = {
  /** null = แคมเปญไม่ active (ไม่มี/หมดเวลา/route 404) — กฎข้อ 50c */
  sale: FlashSale | null
  productIds: string[]
  sortBy?: SortOptions
  page?: string
  countryCode: string
  optionValueIds?: OptionValueIds
  now: number
}

// FS-43 (spec 03 กฎข้อ 50, 52): หน้า "ดูทั้งหมด" ของแคมเปญ flash — หัวหน้าแบบการ์ดหน้าแรก + รายการสินค้าแบบหน้า collection
export default function FlashCampaignTemplate({ sale, productIds, sortBy, page, countryCode, optionValueIds, now }: Props) {
  if (!sale) {
    return (
      <Notice testId="flash-campaign-page-ended" text="แคมเปญนี้สิ้นสุดแล้ว" />
    )
  }

  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"

  return (
    <div className="flex flex-col small:flex-row small:items-start py-6 content-container">
      <RefinementList sortBy={sort} data-testid="sort-by-container" hideOptionsPicker />
      <div className="w-full">
        <div className="mb-8 flex flex-col gap-y-2" data-testid="flash-campaign-page-header">
          <span className="text-xs leading-5 font-normal text-primary">แฟลชเซล</span>
          <h1 className="text-3xl font-semibold tracking-tight break-words" data-testid="flash-campaign-page-title">
            {sale.name}
          </h1>
          <p className="text-sm leading-6 font-normal break-words">{sale.banner_text || FLASH_CAMPAIGN_BANNER_DEFAULT}</p>
          {sale.show_countdown && (
            <Countdown
              endsAt={sale.ends_at}
              now={now}
              testId="flash-campaign-page-countdown"
              expiredLabel="หมดเวลาแล้ว"
              className="text-sm leading-6 font-normal"
            />
          )}
          {sale.sold_out ? (
            <p className="text-sm leading-6 font-normal text-muted-foreground" data-testid="flash-campaign-page-sold-out">
              {FLASH_CARD_SOLD_OUT_TEXT}
            </p>
          ) : (
            sale.show_remaining &&
            sale.remaining_units != null && (
              <p className="text-sm leading-6 font-normal">เหลือ {sale.remaining_units} ชิ้น</p>
            )
          )}
        </div>
        {/* กฎข้อ 50d: ห้ามส่ง productsIds ว่างให้ PaginatedProducts (ตัวกรอง id ว่าง = สินค้าทั้งร้าน) */}
        {productIds.length ? (
          <Suspense fallback={<SkeletonProductGrid numberOfProducts={Math.min(productIds.length, 12)} />}>
            <PaginatedProducts
              sortBy={sort}
              page={pageNumber}
              productsIds={productIds}
              countryCode={countryCode}
              optionValueIds={optionValueIds}
            />
          </Suspense>
        ) : (
          <Notice testId="flash-campaign-page-empty" text="แคมเปญนี้ยังไม่มีสินค้าให้แสดง" inline />
        )}
      </div>
    </div>
  )
}

function Notice({ testId, text, inline = false }: { testId: string; text: string; inline?: boolean }) {
  return (
    <div className={inline ? "flex flex-col items-start gap-y-4" : "content-container py-24 flex flex-col items-start gap-y-4"}>
      <p className="text-sm leading-6 font-normal" data-testid={testId}>
        {text}
      </p>
      <InteractiveLink href="/store" data-testid="flash-campaign-page-store-link">
        เลือกดูสินค้าทั้งหมด
      </InteractiveLink>
    </div>
  )
}
