import { getCardFlashPrices } from "@lib/data/flash-card-prices"
import { listActiveGroupBuyCampaigns } from "@lib/data/group-buy"
import { listProductsWithSort } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { groupCampaignsByProduct } from "@lib/util/card-group-price"
import { type FlashSale, flashRemainingText } from "@lib/util/flash-sale"
import { OptionValueIds } from "@lib/util/product-option-filters"
import ProductPreview from "@modules/products/components/product-preview"
import { Pagination } from "@modules/store/components/pagination"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

const PRODUCT_LIMIT = 12

type PaginatedProductsParams = {
  limit: number
  collection_id?: string[]
  category_id?: string[]
  id?: string[]
  order?: string
}

export default async function PaginatedProducts({
  sortBy,
  page,
  collectionId,
  categoryId,
  productsIds,
  countryCode,
  optionValueIds,
  flashCampaignId,
  flashCampaignSale,
}: {
  sortBy?: SortOptions
  page: number
  collectionId?: string
  categoryId?: string
  productsIds?: string[]
  countryCode: string
  optionValueIds?: OptionValueIds
  /** FS-N5 (spec 03 กฎข้อ 57f): หน้า "ดูทั้งหมด" ของแคมเปญแฟลช — การ์ดแสดงราคาของแคมเปญนี้ (สิทธิ์หมด → จาง + "สิทธิ์หมดแล้ว") */
  flashCampaignId?: string
  /** FS-N6 (กฎข้อ 58g): แคมเปญจากหัวหน้า (cache) — ค่าสำรองของ "เหลือ N ชิ้น" เมื่อ response ไม่มีแคมเปญนี้ */
  flashCampaignSale?: FlashSale
}) {
  const queryParams: PaginatedProductsParams = {
    limit: 12,
  }

  if (collectionId) {
    queryParams["collection_id"] = [collectionId]
  }

  if (categoryId) {
    queryParams["category_id"] = [categoryId]
  }

  if (productsIds) {
    queryParams["id"] = productsIds
  }

  if (sortBy === "created_at") {
    queryParams["order"] = "created_at"
  }

  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const {
    response: { products, count },
  } = await listProductsWithSort({
    page,
    queryParams,
    sortBy,
    countryCode,
    optionValueIds,
  })

  const totalPages = Math.ceil(count / PRODUCT_LIMIT)

  // FS-13 (spec 03 กฎข้อ 18): ราคา flash บนการ์ด — ดึงครั้งเดียวต่อหน้า (หน้า PLP เป็น dynamic อยู่แล้ว)
  // GB-N12 (spec 04 กฎข้อ 65f): แคมเปญกลุ่มดึงครั้งเดียวพร้อมกัน — ยกเว้นหน้า "ดูทั้งหมด" ของแคมเปญแฟลช (ไม่มีป้ายกลุ่มเลย — Q-R74-5)
  const [flash, groupCampaigns] = await Promise.all([
    getCardFlashPrices(region.id, products),
    flashCampaignId ? null : listActiveGroupBuyCampaigns(),
  ])
  const groupsByProduct = groupCampaignsByProduct(groupCampaigns ?? [])
  // FS-N6 (กฎข้อ 58g): "เหลือ N ชิ้น" ของหน้า "ดูทั้งหมด" จาก response เดียวกับการ์ด — ไม่มีแคมเปญนี้ใน response → ค่าจากหัวหน้า
  const campaignSale = flashCampaignId ? (flash.sales[flashCampaignId] ?? flashCampaignSale) : undefined
  const remainingText = campaignSale ? flashRemainingText(campaignSale) : null

  return (
    <>
      {remainingText && (
        <p className="mb-4 text-sm leading-6 font-normal" data-testid="flash-campaign-page-remaining">
          {remainingText}
        </p>
      )}
      <ul
        className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8"
        data-testid="products-list"
      >
        {products.map((p) => {
          return (
            <li key={p.id}>
              <ProductPreview
                product={p}
                region={region}
                flashPrice={flash.prices[p.id]}
                flashReady={flash.ready}
                flashCampaignId={flashCampaignId}
                groupCampaigns={groupsByProduct.get(p.id)}
              />
            </li>
          )
        })}
      </ul>
      {totalPages > 1 && (
        <Pagination
          data-testid="product-pagination"
          page={page}
          totalPages={totalPages}
        />
      )}
    </>
  )
}
