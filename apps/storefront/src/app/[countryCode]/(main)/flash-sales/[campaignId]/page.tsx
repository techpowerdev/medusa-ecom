import { Metadata } from "next"

import { listActiveFlashCampaigns, listFlashCampaignProductIds } from "@lib/data/flash-sales"
import type { FlashSale } from "@lib/util/flash-sale"
import { parseOptionValueIds } from "@lib/util/product-option-filters"
import { STORE_NAME } from "@lib/util/site"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import FlashCampaignTemplate from "@modules/store/templates/flash-campaign"

// FS-43 (spec 03 กฎข้อ 50): เพดาน 100 ชิ้นเท่าหน้า collection (ADR-041)
const PRODUCT_IDS_LIMIT = 100

type Props = {
  params: Promise<{ countryCode: string; campaignId: string }>
  searchParams: Promise<
    Record<string, string | string[] | undefined> & {
      page?: string
      sortBy?: SortOptions
    }
  >
}

/**
 * แคมเปญ flash ที่ active (รายการเดิมของหน้าแรก — cache 60 วินาที; ตัดตัวที่เลย `ends_at` แล้วเพราะ cache อาจค้าง) + id สินค้า
 * ไม่อยู่ในรายการหรือ route ตอบ 404 → `sale: null` (กฎข้อ 50c) — metadata กับหน้าเรียกซ้ำได้ (fetch อยู่ใน Data Cache)
 * `now` = เวลาที่ render ใช้เริ่มนับถอยหลัง (client เดินต่อจากเวลาจริง)
 */
async function resolveCampaign(
  campaignId: string
): Promise<{ sale: FlashSale | null; productIds: string[]; now: number }> {
  const now = Date.now()
  const sale = (await listActiveFlashCampaigns()).find((s) => s.id === campaignId)
  if (!sale || (sale.ends_at && new Date(sale.ends_at).getTime() <= now)) return { sale: null, productIds: [], now }
  const ids = await listFlashCampaignProductIds(campaignId, { limit: PRODUCT_IDS_LIMIT })
  return ids ? { sale, productIds: ids.product_ids, now } : { sale: null, productIds: [], now }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { campaignId } = await props.params
  const { sale } = await resolveCampaign(campaignId)
  if (!sale) {
    // กฎข้อ 50c: แคมเปญจบแล้ว — HTTP 200 แต่ไม่ให้ index
    return { title: `แคมเปญสิ้นสุดแล้ว | ${STORE_NAME}`, robots: { index: false, follow: true } }
  }
  return { title: `${sale.name} | ${STORE_NAME}`, description: sale.banner_text || `สินค้าในแคมเปญ ${sale.name}` }
}

export default async function FlashCampaignPage(props: Props) {
  const { countryCode, campaignId } = await props.params
  const searchParams = await props.searchParams
  const { sale, productIds, now } = await resolveCampaign(campaignId)

  return (
    <FlashCampaignTemplate
      sale={sale}
      productIds={productIds}
      sortBy={searchParams.sortBy}
      page={searchParams.page}
      countryCode={countryCode}
      optionValueIds={parseOptionValueIds(searchParams)}
      now={now}
    />
  )
}
