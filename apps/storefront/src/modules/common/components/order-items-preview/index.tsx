import { Item, ItemContent, ItemMedia } from "@/components/ui/item"
import { orderPreview } from "@lib/util/order-preview"

import Thumbnail from "@modules/products/components/thumbnail"

// CORE-N27 (spec 01 กฎข้อ 207): แถวสินค้าแบบรูปเล็ก 64px ของการ์ด order — ผู้ใช้ 2 ที่: `order-card` และแถวซื้อกลุ่ม (GB-N11, spec 04 กฎ 64)
// รับเฉพาะ 4 field ที่ทั้งสองแหล่งมี (line item ของ `GET /store/orders` และ `order.items` ของ membership) — สูงสุด 3 line + "+N" ตาม `orderPreview` (กฎ 43)
export type OrderItemsPreviewItem = {
  id: string
  title: string
  thumbnail?: string | null
  quantity: number
}

type OrderItemsPreviewProps = {
  items: OrderItemsPreviewItem[] | null | undefined
}

const OrderItemsPreview = ({ items }: OrderItemsPreviewProps) => {
  const { shown, moreCount } = orderPreview(items)

  return (
    <>
      <div
        className="grid grid-cols-1 small:grid-cols-3 gap-3 my-4"
        data-testid="order-items-preview"
      >
        {shown.map((i) => (
          // `Item` ใส่ data-variant/data-size ไว้ก่อน `{...props}` — ล้างทั้งคู่: e2e กฎ 79 (sfui-19) นับทุก `[data-variant][data-size]` เป็นปุ่ม
          // (Button ที่ถูก Slot ทับ data-slot) แต่แถวนี้ไม่ใช่ปุ่ม; ไม่มี CSS ใดอ่านสอง attribute นี้ (class ของ variant/size ยังมาจาก cva)
          <Item
            key={i.id}
            size="sm"
            className="p-0 gap-3 min-w-0 flex-nowrap"
            data-variant={undefined}
            data-size={undefined}
            data-testid="order-item"
          >
            <ItemMedia
              variant="image"
              className="size-16 shrink-0"
              data-testid="order-item-thumbnail"
            >
              <Thumbnail
                thumbnail={i.thumbnail}
                images={[]}
                size="square"
                sizes="64px"
              />
            </ItemMedia>
            {/* ตัวอักษรเดิมของ order-card (text-xs leading-5) — ไม่ใช้ ItemTitle เพื่อคงค่าที่ render บน develop (กฎ 207f)
                ไม่ใช้ flex แบบเดิม: ชื่อยาวที่ตัดบรรทัดในคอลัมน์แคบจะดัน "x N" ไปชิดขวา — ข้อความไหลต่อกันแทน */}
            <ItemContent className="min-w-0 break-words">
              <div className="text-xs leading-5 font-normal text-foreground">
                <span
                  className="text-foreground font-semibold"
                  data-testid="item-title"
                >
                  {i.title}
                </span>
                <span className="ml-2">x</span>
                <span data-testid="item-quantity">{i.quantity}</span>
              </div>
            </ItemContent>
          </Item>
        ))}
      </div>
      {/* "+N รายการ" เป็นบรรทัดข้อความใต้ grid (กฎ 207c) — ไม่ใช่ cell สูงเท่ารูป */}
      {moreCount > 0 && (
        <p className="-mt-2 mb-4 text-xs leading-5 font-normal text-foreground">
          + <span data-testid="order-card-more-count">{moreCount}</span> รายการ
        </p>
      )}
    </>
  )
}

export default OrderItemsPreview
