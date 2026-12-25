import { getProductPrice } from "@lib/util/get-product-price"
import type { GroupProductResult } from "@lib/util/group-page"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"

// GB-N26 (spec 04 กฎ 80e): สินค้าของแคมเปญบนหน้า `/g/` และหน้ารายการ (กฎ 77c) — ไม่ขายใน region แยกจากโหลดล้ม
export default function GroupProduct({ result }: { result: GroupProductResult }) {
  if ("error" in result) {
    return (
      <p className="text-sm leading-6 font-normal" data-testid="group-product-load-error">
        โหลดข้อมูลสินค้าไม่สำเร็จ กรุณาลองใหม่
      </p>
    )
  }
  const { product } = result
  if (!product) {
    return (
      <p className="text-sm leading-6 font-normal" data-testid="group-product-unavailable">
        สินค้านี้ยังไม่เปิดขายในประเทศที่คุณเลือก
      </p>
    )
  }
  const price = getProductPrice({ product }).cheapestPrice
  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="flex items-center gap-x-4" data-testid="group-product">
      <div className="w-24 shrink-0">
        <Thumbnail thumbnail={product.thumbnail} images={product.images} size="square" alt={product.title} />
      </div>
      <div className="flex min-w-0 flex-col gap-y-1">
        <span className="text-sm leading-6 font-semibold break-words">{product.title}</span>
        {price && (
          <span className="text-xs leading-5 font-normal text-muted-foreground">ราคาปกติเริ่มต้น {price.calculated_price}</span>
        )}
      </div>
    </LocalizedClientLink>
  )
}
