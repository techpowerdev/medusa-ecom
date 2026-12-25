import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import { type CardFlash, campaignCardPrice } from "@lib/util/flash-sale"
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
  const quotaFull = !!flashCampaignId && campaignCardPrice(flashPrice, flashCampaignId)?.quotaFull === true
  const thumbnail = (
    <Thumbnail
      thumbnail={product.thumbnail}
      images={product.images}
      alt={product.title}
      size="full"
      isFeatured={isFeatured}
    />
  )

  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group">
      <div data-testid="product-wrapper" data-quota-full={quotaFull ? "true" : undefined}>
        {flashCampaignId ? <div className={quotaFull ? "opacity-50" : undefined}>{thumbnail}</div> : thumbnail}
        {/* qa D-1 #148: ชื่อยาว/ราคา flash คู่ราคาขีดฆ่าบนจอแคบ → ราคาขึ้นบรรทัดใหม่ ไม่ล้นการ์ด */}
        <div className="flex flex-wrap text-sm leading-5 mt-4 justify-between gap-x-2">
          <p
            className="text-sm leading-[1.4rem] text-muted-foreground min-w-0 break-words"
            data-testid="product-title"
          >
            {product.title}
          </p>
          <div className="flex flex-wrap items-center gap-x-2">
            {flashCampaignId ? (
              <CampaignFlashView
                flash={flashPrice}
                campaignId={flashCampaignId}
                fallback={
                  cheapestPrice && <PreviewPrice price={cheapestPrice} />
                }
              />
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
        </div>
      </div>
    </LocalizedClientLink>
  )
}
