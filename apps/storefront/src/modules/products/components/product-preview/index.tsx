import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import { cardGroupPrice } from "@lib/util/card-group-price"
import { type CardFlash, campaignCardPrice, flashPriceAbsent } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import { CardGroupBadge, CardGroupPriceView, CardGroupTarget } from "../card-group-price"
import { LiveCardGroup } from "../card-group-price/live"
import { CampaignFlashView, CardFlashPrice, CardFlashView } from "../flash-sale"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"

export default async function ProductPreview({
  product,
  isFeatured,
  region: _region,
  flashPrice,
  liveFlash,
  flashCampaignId,
  groupCampaigns,
  flashReady,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
  /** FS-13 (spec 03 กฎข้อ 18): ราคา flash ของการ์ดบน PLP — ไม่ส่ง = แสดงราคาปกติ; สิทธิ์แฟลชหมด → ราคาปกติ ไม่มีป้าย (FS-N4 กฎข้อ 56) */
  flashPrice?: CardFlash | null
  /** FS-14 (กฎข้อ 19): อ่านราคา flash จาก `CardFlashPricesProvider` ฝั่ง client (หน้า static เช่น rail หน้าแรก) */
  liveFlash?: boolean
  /**
   * FS-N5 (spec 03 กฎข้อ 57f, i): บริบทหน้า "ดูทั้งหมด" ของแคมเปญแฟลช — ราคาของแคมเปญนี้ (`CampaignFlashView`);
   * สิทธิ์หมด → การ์ดจาง (รูป opacity, ข้อความสี muted) แต่ยังเป็นลิงก์ที่คลิกได้; ไม่ส่ง = พฤติกรรมเดิม
   */
  flashCampaignId?: string
  /**
   * GB-N12 (spec 04 กฎข้อ 65e): แคมเปญกลุ่มของสินค้านี้ (จาก `groupCampaignsByProduct`) — ไม่ส่ง = การ์ดเดิม;
   * GB-N13 (กฎข้อ 66b): คู่กับ `liveFlash` → ตัดสินฝั่ง client ด้วย `LiveCardGroup` (ไม่ใช้ `flashReady`)
   */
  groupCampaigns?: ActiveGroupBuyCampaign[]
  /** GB-N12: `ready` ของ `CardFlashState` (ข้อมูลแฟลชครบ) — ไม่ส่ง = false → ไม่มีป้ายกลุ่ม (fail-safe) */
  flashReady?: boolean
}) {
  // const pricedProduct = await listProducts({
  //   regionId: region.id,
  //   queryParams: { id: [product.id!] },
  // }).then(({ response }) => response.products[0])

  // if (!pricedProduct) {
  //   return null
  // }

  const { cheapestPrice } = getProductPrice({
    product,
  })
  const thumbnail = (
    <Thumbnail
      thumbnail={product.thumbnail}
      images={product.images}
      alt={product.title}
      size="full"
      isFeatured={isFeatured}
    />
  )
  const title = (
    <p
      className="text-sm leading-[1.4rem] text-muted-foreground min-w-0 break-words"
      data-testid="product-title"
    >
      {product.title}
    </p>
  )

  // GB-N13 (กฎข้อ 66b): หน้า static (rail หน้าแรก, สินค้าที่เกี่ยวข้อง) ตัดสินราคา/ป้ายกลุ่มฝั่ง client
  if (liveFlash && groupCampaigns && cheapestPrice && !flashCampaignId) {
    return (
      <LocalizedClientLink href={`/products/${product.handle}`} className="group">
        <div data-testid="product-wrapper">
          <LiveCardGroup
            productId={product.id}
            groupCampaigns={groupCampaigns}
            amount={cheapestPrice.calculated_price_number}
            currencyCode={cheapestPrice.currency_code}
            thumbnail={thumbnail}
            title={title}
            fallback={<PreviewPrice price={cheapestPrice} />}
          />
        </div>
      </LocalizedClientLink>
    )
  }

  // GB-N12 (กฎข้อ 65e): ตัดสิน "ไม่มีราคาแฟลชให้ซื้อ" ด้วย helper ของ spec 03 กฎ 55b (entry สิทธิ์หมดนับว่าไม่มี) แล้วคำนวณครั้งเดียวต่อการ์ด
  const group =
    // หน้า "ดูทั้งหมด" ของแคมเปญแฟลช (`flashCampaignId`) ไม่มีป้ายกลุ่ม (กฎ 65f) — ส่วนรูป/ราคาใช้ลำดับเดียวกัน
    groupCampaigns && cheapestPrice && !flashCampaignId
      ? cardGroupPrice({
          campaigns: groupCampaigns,
          amount: cheapestPrice.calculated_price_number,
          currencyCode: cheapestPrice.currency_code,
          flashAbsent: flashPriceAbsent(
            { ready: flashReady ?? false, prices: flashPrice ? { [product.id]: flashPrice } : {} },
            product.id
          ),
          // เวลาที่ render (หน้า dynamic) — ไม่ประเมินซ้ำขณะเปิดหน้าค้าง (กฎ 65 Out of scope)
          // eslint-disable-next-line react-hooks/purity
          now: Date.now(),
        })
      : null
  const quotaFull = !!flashCampaignId && campaignCardPrice(flashPrice, flashCampaignId)?.quotaFull === true

  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group">
      <div data-testid="product-wrapper" data-quota-full={quotaFull ? "true" : undefined}>
        {/* GB-N37 (spec 04 กฎ 92): ลำดับเดียวกับส่วนราคา — flashCampaignId ก่อนกลุ่ม; ห่อรูปเฉพาะเมื่อจาง (สิทธิ์หมด) */}
        {flashCampaignId ? (
          quotaFull ? <div className="opacity-50">{thumbnail}</div> : thumbnail
        ) : group ? (
          <div className="relative">
            <CardGroupBadge group={group} />
            {thumbnail}
          </div>
        ) : (
          thumbnail
        )}
        {/* qa D-1 #148: ชื่อยาว/ราคา flash คู่ราคาขีดฆ่าบนจอแคบ → ราคาขึ้นบรรทัดใหม่ ไม่ล้นการ์ด */}
        <div className="flex flex-wrap text-sm leading-5 mt-4 justify-between gap-x-2">
          {title}
          <div className="flex flex-wrap items-center gap-x-2">
            {flashCampaignId ? (
              <CampaignFlashView
                flash={flashPrice}
                campaignId={flashCampaignId}
                fallback={
                  cheapestPrice && <PreviewPrice price={cheapestPrice} />
                }
              />
            ) : group ? (
              <CardGroupPriceView group={group} />
            ) : flashPrice ? (
              <CardFlashView
                flash={flashPrice}
                fallback={
                  cheapestPrice && <PreviewPrice price={cheapestPrice} />
                }
              />
            ) : liveFlash ? (
              <CardFlashPrice
                productId={product.id}
                fallback={
                  cheapestPrice && <PreviewPrice price={cheapestPrice} />
                }
              />
            ) : (
              cheapestPrice && <PreviewPrice price={cheapestPrice} />
            )}
          </div>
          {group && <CardGroupTarget group={group} />}
        </div>
      </div>
    </LocalizedClientLink>
  )
}
