import { MedusaError } from "@medusajs/framework/utils"

// Email template แบบ HTML string (ไม่ใช้ react-email เพื่อไม่เพิ่ม dependency — spec/ADR ไม่ได้ระบุ)
// ข้อมูลที่ได้รับมาจาก workflow ใน src/workflows/ (query.graph ของ order / fulfillment)

export const EmailTemplates = {
  ORDER_PLACED: "order-placed",
  ORDER_SHIPPED: "order-shipped",
  EVOUCHER_LOW_STOCK: "evoucher-low-stock",
  EVOUCHER_EXPIRY_SUMMARY: "evoucher-expiry-summary",
  // spec 02: ชื่อ notification ตาม spec (EV-5b resend ใช้ชื่อเดียวกัน)
  EVOUCHER_DELIVERED: "evoucher.delivered",
  EVOUCHER_BACKORDERED: "evoucher-backordered",
  EVOUCHER_DELIVERY_FAILED: "evoucher-delivery-failed",
  // PAY-6b (spec 06 กฎข้อ 7D): อีเมลถึง OPS_ALERT_EMAIL
  PAYMENT_WEBHOOK_ORPHAN: "payment-webhook-orphan",
  GROUP_BUY_SUCCEEDED: "group-buy-succeeded",
  GROUP_BUY_FAILED: "group-buy-failed",
  GROUP_BUY_PAYMENT_EXPIRED: "group-buy-payment-expired",
  // GB-5 (spec 06 กฎข้อ 7D): อีเมลถึง OPS_ALERT_EMAIL เมื่อเงินเข้าแต่ไม่มี order ของ group buy ที่ใช้ได้
  GROUP_BUY_PAID_WITHOUT_ORDER: "group-buy-paid-without-order",
  // GB-20b (spec 04 กฎข้อ 50 d): อีเมลถึง OPS_ALERT_EMAIL เมื่อตรวจสถานะการชำระที่ provider ไม่ได้จนเลยเพดาน 15 นาที
  GROUP_BUY_PAYMENT_CHECK_GAVE_UP: "group-buy-payment-check-gave-up",
  // PAY-20 (spec 06 กฎข้อ 22c, ADR-029): อีเมลถึง OPS_ALERT_EMAIL เมื่อคืนเงินล้ม/ค้าง (PAY-21 ใช้ร่วม — data.source บอกแหล่ง)
  REFUND_FAILED: "refund-failed",
  // LINE-3b (spec 11 กฎ 7c, ADR-048 D9): OTP 6 หลักยืนยันอีเมลของบัญชี LINE
  LINE_EMAIL_OTP: "line-email-otp",
  // XP-5a (spec 12 กฎ 15): อีเมลถึง OPS_ALERT_EMAIL เรื่อง payout ผ่าน Xendit (เหตุอยู่ใน data.reason — XP-6b/XP-7 ใช้ร่วม)
  XENDIT_PAYOUT_ALERT: "xendit-payout-alert",
} as const

/** EV-4: code/PIN ใน notification.data เป็น ciphertext — provider ส่งฟังก์ชันถอดรหัสมาตอน render */
export type RenderContext = {
  decrypt?: (ciphertext: string) => string
  /** LINE-3b: OTP ใน notification.data เป็น ciphertext แบบ EV-4 ด้วยกุญแจย่อยของตัวเอง */
  decryptLineOtp?: (ciphertext: string) => string
}

export type RenderedEmail = { subject: string; html: string }

type Amount = number | string | null | undefined

type EmailOrderItem = {
  product_title?: string | null
  variant_title?: string | null
  title?: string | null
  quantity?: Amount
  total?: Amount
}

type EmailOrder = {
  display_id?: number | null
  currency_code?: string | null
  total?: Amount
  subtotal?: Amount
  shipping_total?: Amount
  tax_total?: Amount
  customer?: { first_name?: string | null } | null
  shipping_address?: { first_name?: string | null } | null
  items?: (EmailOrderItem | null)[] | null
}

type EmailFulfillment = {
  labels?: ({ tracking_number?: string | null; tracking_url?: string | null } | null)[] | null
}

const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

const formatMoney = (amount: Amount, currencyCode?: string | null): string => {
  const value = typeof amount === "string" ? parseFloat(amount) : (amount ?? 0)
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: (currencyCode || "thb").toUpperCase(),
  }).format(Number.isFinite(value) ? value : 0)
}

const isHttpUrl = (url?: string | null): url is string => !!url && /^https?:\/\//i.test(url)

const greetingName = (order: EmailOrder) =>
  order.customer?.first_name || order.shipping_address?.first_name || ""

const layout = (title: string, body: string) =>
  `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>` +
  `<body style="font-family:Arial,sans-serif;color:#18181b;max-width:600px;margin:0 auto;padding:24px">` +
  body +
  `</body></html>`

// CORE-11: อีเมล shipped ส่ง withPrices=false — item เป็นจำนวนที่ส่งรอบนี้ ไม่ใช่ยอดของทั้ง line
const itemsTable = (order: EmailOrder, withPrices = true) => {
  const rows = (order.items ?? [])
    .filter((item): item is EmailOrderItem => !!item)
    .map((item) => {
      const name = [item.product_title || item.title, item.variant_title].filter(Boolean).join(" — ")
      return (
        `<tr><td style="padding:8px 0">${escapeHtml(name)} × ${escapeHtml(item.quantity)}</td>` +
        (withPrices
          ? `<td style="padding:8px 0;text-align:right">${formatMoney(item.total, order.currency_code)}</td>`
          : "") +
        `</tr>`
      )
    })
    .join("")

  return `<table style="width:100%;border-collapse:collapse">${rows}</table>`
}

const totalsTable = (order: EmailOrder) => {
  const row = (label: string, amount: Amount, bold = false) =>
    `<tr${bold ? ' style="font-weight:bold"' : ""}><td>${label}</td>` +
    `<td style="text-align:right">${formatMoney(amount, order.currency_code)}</td></tr>`

  return (
    `<table style="width:100%;border-top:1px solid #e4e4e7;margin-top:16px">` +
    row("ยอดสินค้า / Subtotal", order.subtotal) +
    row("ค่าจัดส่ง / Shipping", order.shipping_total) +
    row("VAT (รวมในราคา / included)", order.tax_total) +
    row("ยอดรวม / Total", order.total, true) +
    `</table>`
  )
}

const renderOrderPlaced = (data: Record<string, unknown>): RenderedEmail => {
  const order = (data.order ?? {}) as EmailOrder
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `ยืนยันคำสั่งซื้อ ${orderNo} / Order ${orderNo} confirmed`

  const body =
    `<h1 style="font-size:20px">ขอบคุณสำหรับคำสั่งซื้อ ${escapeHtml(greetingName(order))}</h1>` +
    `<p>เราได้รับคำสั่งซื้อ ${orderNo} แล้ว และจะแจ้งให้ทราบเมื่อจัดส่ง<br>` +
    `We've received order ${orderNo} and will let you know when it ships.</p>` +
    itemsTable(order) +
    totalsTable(order)

  return { subject, html: layout(subject, body) }
}

const renderOrderShipped = (data: Record<string, unknown>): RenderedEmail => {
  const order = (data.order ?? {}) as EmailOrder
  const fulfillment = (data.fulfillment ?? {}) as EmailFulfillment
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `คำสั่งซื้อ ${orderNo} จัดส่งแล้ว / Order ${orderNo} has shipped`

  const tracking = (fulfillment.labels ?? [])
    .filter((label) => !!label?.tracking_number)
    .map((label) => {
      const number = escapeHtml(label!.tracking_number)
      return isHttpUrl(label!.tracking_url)
        ? `<li><a href="${escapeHtml(label!.tracking_url)}">${number}</a></li>`
        : `<li>${number}</li>`
    })
    .join("")

  const body =
    `<h1 style="font-size:20px">คำสั่งซื้อ ${orderNo} จัดส่งแล้ว ${escapeHtml(greetingName(order))}</h1>` +
    `<p>Your order ${orderNo} is on its way.</p>` +
    (tracking ? `<p>เลขพัสดุ / Tracking number:</p><ul>${tracking}</ul>` : "") +
    itemsTable(order, false)

  return { subject, html: layout(subject, body) }
}

// EV-5: อีเมลถึง admin จาก job รายวันของ e-voucher (ข้อมูลมาจาก src/workflows/evoucher/send-evoucher-stock-alerts.ts)
type EvoucherPoolStock = {
  name?: string | null
  available?: number | null
  low_stock_threshold?: number | null
}

const renderEvoucherLowStock = (data: Record<string, unknown>): RenderedEmail => {
  const pool = (data.pool ?? {}) as EvoucherPoolStock
  const subject = `[E-voucher] code ใกล้หมด: ${pool.name ?? ""} / Low stock`

  const body =
    `<h1 style="font-size:20px">E-voucher code ใกล้หมด / Low stock</h1>` +
    `<p>Pool <b>${escapeHtml(pool.name)}</b> เหลือ code ที่ขายได้ <b>${escapeHtml(pool.available)}</b> ` +
    `(เกณฑ์แจ้งเตือน <b>${escapeHtml(pool.low_stock_threshold)}</b>) — กรุณา import code เพิ่มจากพาร์ทเนอร์<br>` +
    `Available codes are below the threshold. Please import more codes from the partner.</p>`

  return { subject, html: layout(subject, body) }
}

type EvoucherExpirySummary = {
  date?: string
  total_voided?: number
  pools?: ({
    name?: string | null
    voided?: number
    /** EV-12: code ที่เว้นไว้ให้ order ที่จองแล้ว + วันหมดอายุเร็วสุดของ code เหล่านั้น */
    kept?: number
    kept_earliest_expires_at?: string | null
    /** EV-12: reserved − stocked หลังรัน (> 0 = code ไม่พอสำหรับ order ที่จอง) */
    shortfall?: number
  } | null)[]
}

const renderEvoucherExpirySummary = (data: Record<string, unknown>): RenderedEmail => {
  const summary = data as EvoucherExpirySummary
  const subject = `[E-voucher] สรุป code ใกล้หมดอายุที่ถูก void ${summary.date ?? ""} / Expiry summary`

  const rows = (summary.pools ?? [])
    .filter((pool) => !!pool)
    .map(
      (pool) =>
        `<tr><td style="padding:4px 0">${escapeHtml(pool!.name)}</td>` +
        `<td style="padding:4px 0;text-align:right">void ${escapeHtml(pool!.voided)}</td>` +
        `<td style="padding:4px 0;text-align:right">${
          pool!.kept
            ? `เว้น / kept ${escapeHtml(pool!.kept)} (หมดอายุเร็วสุด / earliest ${bangkokDate(pool!.kept_earliest_expires_at)})`
            : ""
        }${
          pool!.shortfall
            ? `<br><b style="color:#b91c1c">code ไม่พอสำหรับ order ที่จอง ขาด <b>${escapeHtml(pool!.shortfall)}</b> / ` +
              `not enough codes for reserved orders</b>`
            : ""
        }</td></tr>`
    )
    .join("")

  const body =
    `<h1 style="font-size:20px">สรุป code ที่ถูก void (ใกล้หมดอายุ) / Expiring codes voided</h1>` +
    `<p>code ที่จะหมดอายุภายใน 7 วันถูกหยุดขาย รวม <b>${escapeHtml(summary.total_voided)}</b> code<br>` +
    `Codes expiring within 7 days were voided and removed from stock.<br>` +
    `code ที่ "เว้น" ถูกเก็บไว้ให้ order ที่จอง stock แล้ว / Kept codes are held for orders that already reserved stock.</p>` +
    `<table style="width:100%;border-collapse:collapse">${rows}</table>`

  return { subject, html: layout(subject, body) }
}

// EV-4: อีเมลส่งมอบ code ถึงลูกค้า + แจ้ง admin เมื่อ code ไม่พอ (ข้อมูลจาก allocate-and-deliver-evouchers.ts)
type EvoucherDeliveredCode = { code?: string; pin?: string | null; expires_at?: string | null }

type EvoucherDeliveredVoucher = {
  title?: string | null
  partner?: { name?: string | null; logo_url?: string | null } | null
  how_to_use?: string | null
  validity_note?: string | null
  codes?: (EvoucherDeliveredCode | null)[] | null
}

// วันหมดอายุแสดงเป็นวันที่ตามปฏิทินไทย (YYYY-MM-DD)
const bangkokDate = (iso?: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(iso))
    : "ไม่มีวันหมดอายุ / No expiry"

const renderVoucher = (voucher: EvoucherDeliveredVoucher, decrypt: (value: string) => string) => {
  const logo = isHttpUrl(voucher.partner?.logo_url)
    ? `<img src="${escapeHtml(voucher.partner!.logo_url)}" alt="${escapeHtml(voucher.partner?.name)}" style="max-height:48px">`
    : ""
  const codes = (voucher.codes ?? [])
    .filter((c): c is EvoucherDeliveredCode => !!c)
    .map(
      (c) =>
        `<tr><td style="padding:6px 0;font-family:monospace;font-size:16px"><b>${escapeHtml(decrypt(c.code ?? ""))}</b></td>` +
        `<td style="padding:6px 0">${c.pin ? `PIN: <b>${escapeHtml(decrypt(c.pin))}</b>` : ""}</td>` +
        `<td style="padding:6px 0;text-align:right">หมดอายุ / Expires: ${escapeHtml(bangkokDate(c.expires_at))}</td></tr>`
    )
    .join("")

  return (
    `<div style="border:1px solid #e4e4e7;border-radius:8px;padding:16px;margin:16px 0">` +
    logo +
    `<h2 style="font-size:16px">${escapeHtml(voucher.title)} — ${escapeHtml(voucher.partner?.name)}</h2>` +
    `<table style="width:100%;border-collapse:collapse">${codes}</table>` +
    `<p><b>วิธีใช้ / How to use</b><br>${escapeHtml(voucher.how_to_use)}</p>` +
    (voucher.validity_note ? `<p>${escapeHtml(voucher.validity_note)}</p>` : "") +
    `</div>`
  )
}

const renderEvoucherDelivered = (data: Record<string, unknown>, ctx: RenderContext = {}): RenderedEmail => {
  const decrypt = ctx.decrypt
  if (!decrypt) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Template "${EmailTemplates.EVOUCHER_DELIVERED}" requires a decrypt function`
    )
  }
  const order = (data.order ?? {}) as EmailOrder
  const vouchers = (data.vouchers ?? []) as (EvoucherDeliveredVoucher | null)[]
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `บัตรกำนัลของคุณจากคำสั่งซื้อ ${orderNo} / Your e-vouchers for order ${orderNo}`

  const body =
    `<h1 style="font-size:20px">บัตรกำนัลของคุณ / Your e-vouchers</h1>` +
    `<p>ใช้ code ด้านล่างที่ร้านของพาร์ทเนอร์ตามวิธีใช้ — เราไม่สามารถเรียกคืนหรือเปลี่ยน code ที่ส่งแล้วได้<br>` +
    `Redeem the codes below at the partner as described. Delivered codes cannot be returned.</p>` +
    vouchers
      .filter((v): v is EvoucherDeliveredVoucher => !!v)
      .map((v) => renderVoucher(v, decrypt))
      .join("")

  return { subject, html: layout(subject, body) }
}

type EvoucherBackordered = {
  order?: { id?: string; display_id?: number | null; email?: string | null }
  items?: ({ title?: string | null; quantity?: number; pool_name?: string | null } | null)[]
}

const renderEvoucherBackordered = (data: Record<string, unknown>): RenderedEmail => {
  const { order = {}, items = [] } = data as EvoucherBackordered
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `[E-voucher] code ไม่พอสำหรับคำสั่งซื้อ ${orderNo} / Backordered`

  const rows = items
    .filter((item) => !!item)
    .map(
      (item) =>
        `<tr><td style="padding:4px 0">${escapeHtml(item!.title)} × ${escapeHtml(item!.quantity)}</td>` +
        `<td style="padding:4px 0;text-align:right">${escapeHtml(item!.pool_name)}</td></tr>`
    )
    .join("")

  const body =
    `<h1 style="font-size:20px">E-voucher code ไม่พอ / Backordered</h1>` +
    `<p>คำสั่งซื้อ ${orderNo} (${escapeHtml(order.id)}, ${escapeHtml(order.email)}) ชำระเงินแล้วแต่ไม่มี code ว่างพอ ` +
    `รายการด้านล่างถูก mark เป็น backordered — กรุณา import code แล้วส่งมอบให้ลูกค้า<br>` +
    `The paid order could not be fulfilled because the pool ran out of codes.</p>` +
    `<table style="width:100%;border-collapse:collapse">${rows}</table>`

  return { subject, html: layout(subject, body) }
}

const renderEvoucherDeliveryFailed = (data: Record<string, unknown>): RenderedEmail => {
  const { order = {}, error } = data as EvoucherBackordered & { error?: string }
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `[E-voucher] ส่งอีเมล code ไม่สำเร็จ ${orderNo} / Delivery email failed`

  const body =
    `<h1 style="font-size:20px">ส่งอีเมล e-voucher ไม่สำเร็จ / Delivery email failed</h1>` +
    `<p>คำสั่งซื้อ ${orderNo} (${escapeHtml(order.id)}, ${escapeHtml(order.email)}) ได้ code แล้วแต่อีเมลถึงลูกค้าส่งไม่สำเร็จ ` +
    `code ยังผูกกับคำสั่งซื้อนี้ — กรุณาส่งอีเมลซ้ำจากหน้า order<br>` +
    `Codes stay assigned to the order. Please resend the e-voucher email from the order page.</p>` +
    (error ? `<p>Error: ${escapeHtml(error)}</p>` : "")

  return { subject, html: layout(subject, body) }
}

// PAY-6b (spec 06 กฎข้อ 7D, ADR-015 D): ข้อมูลจาก src/subscribers/payment-webhook-orphan.ts
const renderPaymentWebhookOrphan = (data: Record<string, unknown>): RenderedEmail => {
  const subject = `[ด่วน] PAYMENT_WEBHOOK_SESSION_NOT_FOUND: เงินถูกตัดแต่ไม่มี order ${String(data.payment_intent ?? "")}`
  const row = (label: string, value: unknown) => `<li>${label}: <b>${escapeHtml(value)}</b></li>`

  const body =
    `<h1 style="font-size:20px">เงินถูกตัดแต่ไม่มี order</h1>` +
    `<p>Stripe แจ้งว่าชำระสำเร็จแต่ไม่พบ payment session ใน Medusa จึงไม่มี order สำหรับการชำระนี้</p>` +
    `<ul>` +
    row("PaymentIntent", data.payment_intent) +
    row("Provider", data.provider) +
    row("Session", data.session_id) +
    row("Amount (THB)", data.amount) +
    `</ul>` +
    `<p>ทำตาม runbook "เงินถูกตัดแต่ไม่มี order (ADR-015)" ใน docs/ops/production.md</p>`

  return { subject, html: layout(subject, body) }
}

// GB-4 (spec 04 กฎข้อ 9): อีเมลถึงสมาชิกกลุ่ม — ข้อมูลจาก src/workflows/group-buy/group-outcome.ts
type GroupBuyEmail = { order?: EmailOrder; pay_url?: string; pay_deadline_at?: string }

// ลิงก์ชำระเงินเป็น URL เต็ม (ตั้ง STOREFRONT_URL) หรือ path ของ storefront
const isSafeLink = (url?: string): url is string => isHttpUrl(url) || /^\/(?!\/)/.test(url ?? "")

const bangkokDateTime = (iso?: string) =>
  iso
    ? new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" }).format(
        new Date(iso)
      )
    : ""

const renderGroupBuySucceeded = (data: Record<string, unknown>): RenderedEmail => {
  const { order = {}, pay_url, pay_deadline_at } = data as GroupBuyEmail
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `กลุ่มสำเร็จแล้ว ชำระเงินคำสั่งซื้อ ${orderNo} ได้เลย`
  const body =
    `<h1 style="font-size:20px">กลุ่มของคุณถึงเป้าหมายแล้ว</h1>` +
    `<p>ยอดชำระหลังส่วนลดกลุ่ม <b>${formatMoney(order.total, order.currency_code)}</b> ` +
    `กรุณาชำระเงินภายใน <b>${escapeHtml(bangkokDateTime(pay_deadline_at))}</b> (เวลาประเทศไทย) ` +
    `หากเลยกำหนด คำสั่งซื้อจะถูกยกเลิก</p>` +
    (isSafeLink(pay_url) ? `<p><a href="${escapeHtml(pay_url)}">ชำระเงินคำสั่งซื้อ ${orderNo}</a></p>` : "")
  return { subject, html: layout(subject, body) }
}

const renderGroupBuyFailed = (data: Record<string, unknown>): RenderedEmail => {
  const { order = {} } = data as GroupBuyEmail
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `กลุ่มไม่สำเร็จ คำสั่งซื้อ ${orderNo} ถูกยกเลิก`
  const body =
    `<h1 style="font-size:20px">กลุ่มไม่ถึงเป้าหมายภายในเวลาที่กำหนด</h1>` +
    `<p>คำสั่งซื้อ ${orderNo} ถูกยกเลิกแล้ว คุณยังไม่ได้ชำระเงินจึงไม่มีการเรียกเก็บเงินใดๆ</p>`
  return { subject, html: layout(subject, body) }
}

// GB-5 (AC-10): หมดเวลาชำระเงิน — ข้อมูลจาก src/workflows/group-buy/membership-payment.ts
const renderGroupBuyPaymentExpired = (data: Record<string, unknown>): RenderedEmail => {
  const { order = {} } = data as GroupBuyEmail
  const orderNo = `#${escapeHtml(order.display_id)}`
  const subject = `หมดเวลาชำระเงิน คำสั่งซื้อ ${orderNo} ถูกยกเลิก`
  const body =
    `<h1 style="font-size:20px">เลยกำหนดชำระเงินของกลุ่มแล้ว</h1>` +
    `<p>คำสั่งซื้อ ${orderNo} ถูกยกเลิกเพราะไม่ได้ชำระเงินภายในเวลาที่กำหนด จึงไม่มีการเรียกเก็บเงินใดๆ</p>`
  return { subject, html: layout(subject, body) }
}

// GB-5 (review #185): ข้อมูลจาก src/subscribers/group-buy-payment-captured.ts — ช่องทางเดียวกับ PAY-6b
const renderGroupBuyPaidWithoutOrder = (data: Record<string, unknown>): RenderedEmail => {
  const subject = `[ด่วน] GROUP_BUY_PAID_WITHOUT_ORDER: เงินเข้าแต่ไม่มี order ${String(data.order_id ?? "")}`
  const row = (label: string, value: unknown) => `<li>${label}: <b>${escapeHtml(value)}</b></li>`
  const body =
    `<h1 style="font-size:20px">group buy: เงินเข้าแต่ไม่มี order ที่ใช้ได้</h1>` +
    `<ul>` +
    row("Reason", data.reason) +
    row("Membership", data.membership_id) +
    row("Order (draft)", data.order_id) +
    row("Payment", data.payment_id) +
    row("Amount (THB)", data.amount) +
    row("Error", data.error) +
    // GB-21 กฎข้อ 44: membership_cancelled คืนเงินอัตโนมัติ — refunded = ตรวจแล้วปิด incident, refund_failed = ทำตาม runbook
    (data.refund_result ? row("Refund result", data.refund_result) : "") +
    `</ul>` +
    (data.refund_result
      ? `<p>ตรวจ refunds ใน <code>GET /admin/payments/${escapeHtml(data.payment_id)}</code> ก่อนดำเนินการ</p>`
      : "") +
    `<p>ทำตาม runbook "group buy: เงินเข้าแต่ไม่มี order" ใน docs/ops/production.md</p>`
  return { subject, html: layout(subject, body) }
}

// GB-20b กฎข้อ 50 (d): ข้อมูลจาก alertGroupBuyPaymentCheckGaveUpStep ใน src/workflows/group-buy/membership-payment.ts
// GB-28 กฎข้อ 53 (a): alert ส่งก่อน expire workflow — ยังไม่รู้ผลการยกเลิก
const renderGroupBuyPaymentCheckGaveUp = (data: Record<string, unknown>): RenderedEmail => {
  const subject = `[ด่วน] GROUP_BUY_PAYMENT_CHECK_GAVE_UP: ตรวจสถานะการชำระไม่ได้ กำลังยกเลิกสิทธิ์ order ${String(data.order_id ?? "")}`
  const row = (label: string, value: unknown) => `<li>${label}: <b>${escapeHtml(value)}</b></li>`
  const body =
    `<h1 style="font-size:20px">group buy: ตรวจสถานะการชำระที่ provider ไม่ได้จนเลยเพดาน กำลังยกเลิกสิทธิ์ — ตรวจผลใน admin</h1>` +
    `<ul>` +
    row("Membership", data.membership_id) +
    row("Order (draft)", data.order_id) +
    row("Pay deadline", data.pay_deadline_at) +
    row("Payment sessions", data.sessions) +
    row("Error", data.error) +
    `</ul>` +
    `<p>ตรวจ PaymentIntent ใน Stripe ถ้าลูกค้าจ่ายแล้ว ทำตาม runbook "เงินถูกตัดแต่ไม่มี order (ADR-015)" ใน docs/ops/production.md</p>`
  return { subject, html: layout(subject, body) }
}

// PAY-20 (ADR-029): ข้อมูลจาก sendOpsAlert (src/lib/ops-alert.ts) — แสดงเฉพาะ field ที่มีค่า
const REFUND_ALERT_ROWS: [string, string][] = [
  ["Source", "source"],
  ["Refund", "refund_id"],
  ["Payment", "payment_id"],
  ["PaymentIntent", "payment_intent"],
  ["Amount", "amount"],
  ["Currency", "currency_code"],
  ["Currency", "currency"],
  ["Provider", "provider_id"],
  ["Cart", "cart_id"],
  ["Order", "order_id"],
  ["Status", "status"],
  ["Failure reason", "failure_reason"],
  ["Note", "note"],
]

const renderRefundFailed = (data: Record<string, unknown>): RenderedEmail => {
  const code = String(data.code ?? "REFUND_FAILED")
  const subject = `[ด่วน] ${code}: คืนเงินไม่สำเร็จหรือค้าง ${String(data.payment_id ?? data.payment_intent ?? "")}`
  const rows = REFUND_ALERT_ROWS.filter(([, key]) => data[key] !== undefined && data[key] !== null && data[key] !== "")
    .map(([label, key]) => `<li>${label}: <b>${escapeHtml(data[key])}</b></li>`)
    .join("")
  const body =
    `<h1 style="font-size:20px">การคืนเงินล้มหรือค้าง — ลูกค้าอาจยังไม่ได้เงินคืน</h1>` +
    `<ul>${rows}</ul>` +
    `<p>ทำตาม runbook "คืนเงินล้ม/ค้าง (ADR-029)" ใน docs/ops/production.md</p>`
  return { subject, html: layout(subject, body) }
}

// XP-5a (spec 12 กฎ 15, 17): ข้อมูลจาก sendOpsAlert — มีแค่ id/เหตุ/สถานะ/รหัส ไม่มีเลขบัญชี/ชื่อบัญชี
const XENDIT_PAYOUT_ALERT_ROWS: [string, string][] = [
  ["Payout", "payout_id"],
  ["Affiliate", "affiliate_id"],
  ["Reason", "reason"],
  ["Status", "status"],
  ["Xendit payout", "xendit_payout_id"],
  ["Failure code", "failure_code"],
  ["Error code", "error_code"],
  ["Note", "note"],
]

const renderXenditPayoutAlert = (data: Record<string, unknown>): RenderedEmail => {
  const code = String(data.code ?? "XENDIT_PAYOUT_ALERT")
  const subject = `[ด่วน] ${code}: payout ${String(data.payout_id ?? "")}`
  const rows = XENDIT_PAYOUT_ALERT_ROWS.filter(([, key]) => data[key] !== undefined && data[key] !== null && data[key] !== "")
    .map(([label, key]) => `<li>${label}: <b>${escapeHtml(data[key])}</b></li>`)
    .join("")
  const body =
    `<h1 style="font-size:20px">การโอนถอนค่าคอมผ่าน Xendit ต้องตรวจสอบ</h1>` +
    `<ul>${rows}</ul>` +
    `<p>ตรวจใน dashboard ของ Xendit ด้วย reference_id = payout id ก่อนทำรายการใดๆ</p>`
  return { subject, html: layout(subject, body) }
}

// LINE-3b: ข้อมูลจาก src/subscribers/line-email-verification.ts — รหัสอย่างเดียว ไม่มีลิงก์ ไม่ใส่รหัสในหัวเรื่อง
// `code` เป็น ciphertext (แบบ EV-4) — ถอดตอน render เท่านั้น ไม่มี OTP ดิบใน DB/log
const renderLineEmailOtp = (data: Record<string, unknown>, ctx: RenderContext = {}): RenderedEmail => {
  if (!ctx.decryptLineOtp) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Template "${EmailTemplates.LINE_EMAIL_OTP}" requires a decrypt function`
    )
  }
  const code = ctx.decryptLineOtp(String(data.code ?? ""))
  const subject = "รหัสยืนยันอีเมลสำหรับบัญชี LINE ของคุณ"
  const body =
    `<h1 style="font-size:20px">ยืนยันอีเมลของคุณ</h1>` +
    `<p>กรอกรหัส 6 หลักนี้ในหน้าสมัครสมาชิกเพื่อยืนยันอีเมล</p>` +
    `<p style="font-size:32px;font-weight:bold;letter-spacing:8px;font-family:'Courier New',Courier,monospace">${escapeHtml(code)}</p>` +
    `<p>รหัสใช้ได้ ${escapeHtml(data.expires_in_minutes)} นาที และใช้ได้ครั้งเดียว ห้ามบอกรหัสนี้กับผู้อื่น</p>` +
    `<p>ถ้าคุณไม่ได้ขอรหัสนี้ ไม่ต้องทำอะไร</p>`
  return { subject, html: layout(subject, body) }
}

const renderers: Record<string, (data: Record<string, unknown>, ctx?: RenderContext) => RenderedEmail> = {
  [EmailTemplates.ORDER_PLACED]: renderOrderPlaced,
  [EmailTemplates.ORDER_SHIPPED]: renderOrderShipped,
  [EmailTemplates.EVOUCHER_LOW_STOCK]: renderEvoucherLowStock,
  [EmailTemplates.EVOUCHER_EXPIRY_SUMMARY]: renderEvoucherExpirySummary,
  [EmailTemplates.EVOUCHER_DELIVERED]: renderEvoucherDelivered,
  [EmailTemplates.EVOUCHER_BACKORDERED]: renderEvoucherBackordered,
  [EmailTemplates.EVOUCHER_DELIVERY_FAILED]: renderEvoucherDeliveryFailed,
  [EmailTemplates.PAYMENT_WEBHOOK_ORPHAN]: renderPaymentWebhookOrphan,
  [EmailTemplates.GROUP_BUY_SUCCEEDED]: renderGroupBuySucceeded,
  [EmailTemplates.GROUP_BUY_FAILED]: renderGroupBuyFailed,
  [EmailTemplates.GROUP_BUY_PAYMENT_EXPIRED]: renderGroupBuyPaymentExpired,
  [EmailTemplates.GROUP_BUY_PAID_WITHOUT_ORDER]: renderGroupBuyPaidWithoutOrder,
  [EmailTemplates.GROUP_BUY_PAYMENT_CHECK_GAVE_UP]: renderGroupBuyPaymentCheckGaveUp,
  [EmailTemplates.REFUND_FAILED]: renderRefundFailed,
  [EmailTemplates.LINE_EMAIL_OTP]: renderLineEmailOtp,
  [EmailTemplates.XENDIT_PAYOUT_ALERT]: renderXenditPayoutAlert,
}

export const renderEmailTemplate = (
  template: string,
  data: Record<string, unknown>,
  ctx: RenderContext = {}
): RenderedEmail | null => {
  const render = renderers[template]
  return render ? render(data, ctx) : null
}
