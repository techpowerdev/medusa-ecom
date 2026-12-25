import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getCardFlashPrices } from "@lib/data/flash-card-prices"
import { listActiveGroupBuyCampaigns } from "@lib/data/group-buy"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { searchProductIds } from "@lib/search-client"
import { groupCampaignsByProduct } from "@lib/util/card-group-price"
import ProductPreview from "@modules/products/components/product-preview"
import SearchForm from "@modules/search/components/search-form"

const RESULT_LIMIT = 24

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ q?: string | string[] }>
}

const getQuery = (q?: string | string[]) =>
  (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 200) ?? ""

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = getQuery((await props.searchParams).q)
  return {
    title: query ? `ผลการค้นหา "${query}"` : "ค้นหาสินค้า",
    robots: { index: false, follow: true },
  }
}

export default async function SearchPage(props: Props) {
  const { countryCode } = await props.params
  const query = getQuery((await props.searchParams).q)

  // CORE-70 (spec 01 กฎข้อ 128a): ผลมาจาก `POST /store/search` (adapter เดียวกับ drawer และ /store) แล้วดึงรายละเอียดสินค้า
  // ตาม id ด้วย `GET /store/products` (ราคาของ region + variant id สำหรับราคา flash) เรียงตามลำดับผลค้นหา
  // SFUI-N9 (spec 09 กฎ 123a): เริ่มค้นก่อนแล้วรอ region พร้อมกัน; `.catch` กัน unhandled rejection เมื่อออกด้วย notFound()
  // (await ด้านล่างยังได้ error ของการค้นตามเดิม)
  const search = query
    ? searchProductIds(query, RESULT_LIMIT)
    : Promise.resolve({ ids: [] as string[], count: 0 })
  search.catch(() => {})

  const region = await getRegion(countryCode)
  if (!region) {
    notFound()
  }

  const { ids, count } = await search
  const { response: listed } = ids.length
    ? await listProducts({
        countryCode,
        queryParams: { id: ids, limit: ids.length },
      })
    : { response: { products: [] } }
  const rank = new Map(ids.map((id, index) => [id, index]))
  const products = [...listed.products].sort(
    (a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0)
  )
  const response = { products, count }

  // FS-14 (spec 03 กฎข้อ 19): หน้านี้ dynamic และผลมาจาก `GET /store/products` (มี variant id อยู่แล้ว) → ราคา flash ฝั่ง server แบบ PLP
  // GB-N12 (spec 04 กฎข้อ 65f): แคมเปญกลุ่มดึงครั้งเดียวต่อ render พร้อมราคา flash (ล้ม → [] → การ์ดเดิม)
  const [flash, groupCampaigns] = await Promise.all([
    getCardFlashPrices(region.id, response.products),
    listActiveGroupBuyCampaigns(),
  ])
  const groupsByProduct = groupCampaignsByProduct(groupCampaigns)

  return (
    <div className="content-container py-6" data-testid="search-container">
      <h1 className="text-3xl font-semibold tracking-tight mb-6" data-testid="search-page-title">
        {query ? `ผลการค้นหา "${query}"` : "ค้นหาสินค้า"}
      </h1>
      {/* SFUI-N12 (spec 09 กฎ 126): ไม่ใส่ key ตามคำค้น (remount ทำ focus หลุด) — ฟอร์ม sync ค่าช่องกับ defaultValue เองเมื่อ URL เปลี่ยน */}
      <SearchForm
        countryCode={countryCode}
        defaultValue={query}
        className="mb-8 max-w-xl"
      />
      {query && (
        <p
          className="text-xs leading-5 font-normal text-muted-foreground mb-6"
          data-testid="search-result-count"
        >
          พบสินค้า {response.count} รายการ
        </p>
      )}
      {query && response.products.length === 0 ? (
        <p className="text-muted-foreground" data-testid="search-no-results">
          ไม่พบสินค้าที่ตรงกับคำค้นหา ลองใช้คำอื่น
        </p>
      ) : (
        <ul
          className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8"
          data-testid="search-results"
        >
          {response.products.map((product) => (
            <li key={product.id}>
              <ProductPreview
                product={product}
                region={region}
                flashPrice={flash.prices[product.id]}
                flashReady={flash.ready}
                groupCampaigns={groupsByProduct.get(product.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
