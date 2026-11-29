import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { OrderDetailDTO } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { getLastPaymentStatus } from "@medusajs/medusa/core-flows"

const FIELDS = [
  "id",
  "status",
  "units",
  "group.id",
  "group.status",
  "group.ends_at",
  "group.pay_deadline_at",
  "order.id",
  "order.display_id",
  "order.status",
  "order.is_draft_order",
  "order.currency_code",
  "order.total",
  "order.subtotal",
  "order.discount_total",
  "order.tax_total",
  "order.items.id",
  "order.items.title",
  "order.items.variant_title",
  "order.items.thumbnail",
  "order.items.quantity",
  "order.items.unit_price",
  "order.items.total",
  // SFUI-24d (spec 01 กฎข้อ 162c): field ที่ price-breakdown ของ storefront ใช้ (CartTotals + แถวกฎข้อ 159)
  "order.items.compare_at_unit_price",
  "order.items.is_tax_inclusive",
  "order.items.tax_total",
  "order.items.tax_lines.rate",
  "order.items.adjustments.code",
  "order.items.adjustments.promotion_id",
  "order.items.adjustments.amount",
  "order.items.adjustments.is_tax_inclusive",
  "order.shipping_methods.name",
  "order.shipping_methods.amount",
  "order.shipping_methods.is_tax_inclusive",
  "order.shipping_methods.total",
  "order.shipping_methods.tax_total",
  "order.shipping_methods.tax_lines.rate",
  "order.shipping_methods.adjustments.code",
  "order.shipping_methods.adjustments.amount",
  "order.promotions.code",
  "order.promotions.is_automatic",
  "order.payment_collections.id",
  "order.payment_collections.amount",
  "order.payment_collections.status",
  // captured/refunded ใช้คำนวณ payment_status ด้วย helper ของ Medusa (ไม่คืนใน response)
  "order.payment_collections.captured_amount",
  "order.payment_collections.refunded_amount",
  "order.payment_collections.payment_sessions.id",
  "order.payment_collections.payment_sessions.provider_id",
  "order.payment_collections.payment_sessions.status",
  "order.payment_collections.payment_sessions.amount",
  "order.payment_collections.payment_sessions.data",
]

type Session = {
  id: string
  provider_id: string
  status: string
  amount: unknown
  data?: Record<string, unknown> | null
}
type Collection = {
  id: string
  amount: unknown
  status: string
  payment_sessions?: (Session | null)[]
}
type TaxLine = { rate: unknown }
type Adjustment = { code: string | null; promotion_id?: string | null; amount: unknown; is_tax_inclusive?: boolean }
type Item = {
  id: string
  title: string
  variant_title: string | null
  thumbnail: string | null
  quantity: unknown
  unit_price: unknown
  compare_at_unit_price: unknown
  is_tax_inclusive: boolean
  total: unknown
  tax_total: unknown
  tax_lines?: (TaxLine | null)[]
  adjustments?: (Adjustment | null)[]
}
type ShippingMethod = {
  name: string
  amount: unknown
  is_tax_inclusive: boolean
  total: unknown
  tax_total: unknown
  tax_lines?: (TaxLine | null)[]
  adjustments?: (Adjustment | null)[]
}
type Promotion = { code: string | null; is_automatic: boolean }

const present = <T>(rows: (T | null)[] | undefined): T[] => (rows ?? []).filter((r): r is T => !!r)
const rates = (lines: (TaxLine | null)[] | undefined) => present(lines).map((l) => ({ rate: l.rate }))
type Row = {
  id: string
  status: string
  units: number
  group: Record<string, unknown>
  order?:
    | (Record<string, unknown> & {
        items?: (Item | null)[]
        shipping_methods?: (ShippingMethod | null)[]
        promotions?: (Promotion | null)[]
        payment_collections?: (Collection | null)[]
      })
    | null
}

// GB-8 (spec 04 API รอบ 10, กฎข้อ 21, ADR-016): draft order (หรือ order ที่แปลงแล้ว) ผ่าน membership ของผู้เรียกเท่านั้น
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  // ADR-013 ข้อ 2: กรอง customer_id ใน query เดียวกับการหา — ของคนอื่น/ไม่มี/ไม่ใช่ group buy → 404
  const { data } = await query.graph({
    entity: "group_buy_membership",
    fields: FIELDS,
    filters: {
      order_id: req.params.order_id,
      customer_id: req.auth_context.actor_id,
    },
  })
  const row = data[0] as Row | undefined
  const order = row?.order
  if (!row || !order) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Group buy order with id: ${req.params.order_id} was not found`)
  }

  const collections = (order.payment_collections ?? []).filter((c): c is Collection => !!c)
  res.set("Cache-Control", "private, no-store")
  res.json({
    membership: { id: row.id, status: row.status, units: row.units },
    group: {
      id: row.group.id,
      status: row.group.status,
      ends_at: row.group.ends_at,
      pay_deadline_at: row.group.pay_deadline_at,
    },
    order: {
      id: order.id,
      display_id: order.display_id,
      status: order.status,
      is_draft_order: order.is_draft_order,
      currency_code: order.currency_code,
      total: order.total,
      subtotal: order.subtotal,
      discount_total: order.discount_total,
      tax_total: order.tax_total,
      // กฎข้อ 24b: คำนวณจากชุด collection ที่กรอง null แล้ว (ชุดเดียวกับใน response) — null ใน array ไม่ทำให้ helper โยน TypeError
      payment_status: getLastPaymentStatus({ ...order, payment_collections: collections } as unknown as OrderDetailDTO),
      items: (order.items ?? [])
        .filter((i): i is Item => !!i)
        .map((i) => ({
          id: i.id,
          title: i.title,
          variant_title: i.variant_title,
          thumbnail: i.thumbnail,
          quantity: i.quantity,
          unit_price: i.unit_price,
          compare_at_unit_price: i.compare_at_unit_price,
          is_tax_inclusive: i.is_tax_inclusive,
          total: i.total,
          tax_total: i.tax_total,
          tax_lines: rates(i.tax_lines),
          adjustments: present(i.adjustments).map((a) => ({
            code: a.code,
            promotion_id: a.promotion_id,
            amount: a.amount,
            is_tax_inclusive: a.is_tax_inclusive,
          })),
        })),
      shipping_methods: present(order.shipping_methods).map((m) => ({
        name: m.name,
        amount: m.amount,
        is_tax_inclusive: m.is_tax_inclusive,
        total: m.total,
        tax_total: m.tax_total,
        tax_lines: rates(m.tax_lines),
        adjustments: present(m.adjustments).map((a) => ({ code: a.code, amount: a.amount })),
      })),
      promotions: present(order.promotions).map((p) => ({ code: p.code, is_automatic: p.is_automatic })),
      payment_collections: collections.map((c) => ({
        id: c.id,
        amount: c.amount,
        status: c.status,
        payment_sessions: (c.payment_sessions ?? [])
          .filter((s): s is Session => !!s)
          .map((s) => ({
            id: s.id,
            provider_id: s.provider_id,
            status: s.status,
            amount: s.amount,
            // ADR-016 ข้อ 3: เฉพาะ 3 key ของ PaymentIntent — ไม่คืน data ทั้งก้อนของ provider
            data: {
              id: s.data?.id,
              client_secret: s.data?.client_secret,
              status: s.data?.status,
            },
          })),
      })),
    },
  })
}
