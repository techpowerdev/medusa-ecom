import { Users } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { CardGroupPrice } from "@lib/util/card-group-price"
import { convertToLocale } from "@lib/util/money"

// GB-N12 (spec 04 กฎข้อ 65d): ป้าย/ราคา/เป้าหมายของราคาซื้อแบบกลุ่มบนการ์ด — presentational ล้วน (ไม่มี hook; ใช้ได้ทั้ง server/client)
// ผู้เรียกคำนวณ `cardGroupPrice` ครั้งเดียวต่อการ์ดแล้วส่งผลเดียวกันให้ทั้งสามส่วน

/**
 * ป้ายมุมซ้ายบนของรูป — ผู้เรียกห่อรูปด้วย `relative`; ไม่เขียนทับ `whitespace-nowrap` ของ Badge (1 บรรทัดเสมอ — กฎ 65h)
 * inset `top-1 left-1` + `px-1.5` (แทน `top-2 left-2` + `px-2` ของ Badge): ที่ 320px การ์ดกว้าง ~124px — ป้ายขนาด default ล้นกรอบรูป (กฎ 65h อนุญาต)
 */
export function CardGroupBadge({ group }: { group: CardGroupPrice }) {
  return (
    <Badge
      className="absolute top-1 left-1 z-10 px-1.5 bg-group-buy text-group-buy-foreground"
      data-testid="group-price-badge"
      data-campaign-id={group.campaignId}
    >
      <Users aria-hidden />
      {group.badge}
    </Badge>
  )
}

/** ราคากลุ่มตัวหนาสีข้อความปกติ (ไม่ใช่สีแดง) + ราคาเดิมขีดฆ่า — แทน `PreviewPrice` ในกล่องราคาเดิม */
export function CardGroupPriceView({ group }: { group: CardGroupPrice }) {
  return (
    <>
      <p className="text-sm leading-[1.4rem] font-semibold text-foreground" data-testid="group-price">
        {convertToLocale({ amount: group.amount, currency_code: group.currencyCode })}
      </p>
      <p className="text-sm leading-[1.4rem] line-through text-muted-foreground" data-testid="group-original-price">
        {convertToLocale({ amount: group.original, currency_code: group.currencyCode })}
      </p>
    </>
  )
}

/** "เมื่อครบ N <หน่วย>" บรรทัดใหม่เต็มความกว้างใต้แถวชื่อ/ราคา */
export function CardGroupTarget({ group }: { group: CardGroupPrice }) {
  return (
    <p className="basis-full text-xs leading-5 text-muted-foreground" data-testid="group-price-target">
      {group.target}
    </p>
  )
}
