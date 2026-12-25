import { formatDate, formatDateTime } from "@lib/util/date"
import {
  GROUP_BUY_MEMBERSHIPS_LIMIT,
  GroupBuyMembership,
  GroupBuyMembershipView,
  groupBuyMembershipView,
  visibleGroupMemberships,
} from "@lib/util/group-buy-orders"
import { convertToLocale } from "@lib/util/money"
import { PROCESSING_MESSAGE, REFUND_NOTICE_MESSAGE } from "@lib/util/order-pay"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import OrderItemsPreview from "@modules/common/components/order-items-preview"
import LeaveGroupButton from "./leave-button"

import { buttonVariants } from "@/components/ui/button"

type Props = {
  /** null = อ่าน GB-8 ล้ม */
  data: { memberships: GroupBuyMembership[]; count: number } | null
  /** เวลาของ request (server component render ครั้งเดียว) */
  now: number
}

const STATUS_LABEL: Record<Exclude<GroupBuyMembershipView["kind"], "pay" | "processing">, string> = {
  waiting: "รอกลุ่มครบเป้าหมาย",
  expired: "หมดเวลาชำระเงิน",
  paid: "ชำระแล้ว",
  cancelled: "ยกเลิก",
}

// GB-7b (spec 04 Storefront, AC-16): draft order ของกลุ่มในหน้า account — อ่านจาก GB-8, ลิงก์ไปหน้า pay ของ PAY-3b (ไม่สร้างหน้าชำระเงินซ้ำ)
export default function AccountGroupOrders({ data, now }: Props) {
  if (!data) {
    return (
      <p className="text-sm leading-6 font-normal text-destructive mb-8" data-testid="group-orders-error">
        โหลดคำสั่งซื้อแบบกลุ่มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง
      </p>
    )
  }
  // GB-N10 (spec 04 กฎข้อ 63a–b): `paid` ที่แปลงเป็น order ปกติแล้วอยู่ในรายการปกติ → กรองออก; ไม่เหลือ → ไม่ render ส่วนนี้
  const memberships = visibleGroupMemberships(data.memberships, now)
  if (!memberships.length) return null

  return (
    <section className="mb-10 flex flex-col gap-y-4" data-testid="group-orders">
      <h2 className="text-base leading-6 font-semibold">คำสั่งซื้อแบบกลุ่ม</h2>
      <ul className="flex flex-col gap-y-6">
        {memberships.map((m) => (
          <GroupOrderRow key={m.id} membership={m} view={groupBuyMembershipView(m, now)} />
        ))}
      </ul>
      {/* เงื่อนไขเดิมจากจำนวนที่ GB-8 ตอบ (ก่อนกรอง) — ข้อความไม่อ้างจำนวนที่แสดง (กฎข้อ 63b) */}
      {data.count > data.memberships.length && (
        <p className="text-xs leading-5 font-normal text-muted-foreground" data-testid="group-orders-truncated">
          {`แสดงเฉพาะ ${GROUP_BUY_MEMBERSHIPS_LIMIT} รายการล่าสุดของการซื้อกลุ่ม`}
        </p>
      )}
    </section>
  )
}

function GroupOrderRow({ membership: m, view }: { membership: GroupBuyMembership; view: GroupBuyMembershipView }) {
  return (
    <li
      className="flex flex-col gap-y-2 border-b border-gray-200 pb-6"
      data-testid="group-order-card"
      data-membership-id={m.id}
      data-order-id={m.order_id}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm leading-6 font-semibold" data-testid="group-order-campaign">
          {m.campaign?.name ?? "แคมเปญซื้อกลุ่ม"}
        </span>
        {view.kind === "pay" ? (
          <span className="text-xs leading-5 font-semibold text-primary underline-offset-4" data-testid="group-pay-deadline">
            {`ชำระเงินภายใน ${formatDateTime(view.deadline)}`}
          </span>
        ) : view.kind === "processing" ? (
          // GB-22 (spec 04 กฎข้อ 45b): ได้รับเงินแล้วแต่ order ยังเป็น draft — ไม่มีปุ่มชำระ
          <span className="text-xs leading-5 font-semibold" data-testid="group-order-processing">
            {PROCESSING_MESSAGE}
          </span>
        ) : (
          <span className="text-xs leading-5 font-semibold" data-testid="group-order-status" data-status={view.kind}>
            {STATUS_LABEL[view.kind]}
          </span>
        )}
      </div>
      {/* GB-N11 (spec 04 กฎข้อ 64c): ชื่อ/รูปสินค้าใต้ชื่อแคมเปญ (Q-R73-4 ก) — ไม่มี items/order → ไม่ render */}
      {!!m.order?.items?.length && <OrderItemsPreview items={m.order.items} />}
      <div className="flex flex-wrap items-center gap-x-4 text-xs leading-5 font-normal text-muted-foreground">
        {m.order && <span data-testid="group-order-display-id">{`คำสั่งซื้อ #${m.order.display_id}`}</span>}
        <span>{`เข้าร่วมเมื่อ ${formatDate(m.joined_at)}`}</span>
        <span>{`${m.units} ชิ้น`}</span>
        {m.order && (
          <span data-testid="group-order-amount">
            {convertToLocale({ amount: m.order.total, currency_code: m.order.currency_code })}
          </span>
        )}
      </div>
      {view.kind === "cancelled" && view.refundNotice && (
        <p className="text-xs leading-5 font-normal text-muted-foreground" data-testid="group-order-refund-notice">
          {REFUND_NOTICE_MESSAGE}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {view.kind === "pay" && (
          <LocalizedClientLink
            href={`/account/orders/${m.order_id}/pay`}
            className={buttonVariants()}
            data-testid="group-order-pay-link"
          >
            ชำระเงิน
          </LocalizedClientLink>
        )}
        <LeaveGroupButton membershipId={m.id} canLeave={view.canLeave} />
      </div>
    </li>
  )
}
