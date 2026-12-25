// FS-6 (spec 03 กฎข้อ 4, AC-4, AC-8 g, AC-13 e): logic ของ UI flash sale — pure

// ข้อมูลมาจาก `GET /store/flash-sales/active` (FS-4/FS-7); ราคาคำนวณโดย Promotion module ของ Medusa ไม่คำนวณเอง (กฎข้อ 2)

import { PAYMENT_ALREADY_COMPLETED } from "./payment-session"

export type FlashSale = {
  id: string
  name: string
  starts_at: string | null
  ends_at: string | null
  banner_text: string | null
  show_countdown: boolean
  show_remaining: boolean
  sold_out: boolean
  remaining_units: number | null
  /** FS-23 (กฎข้อ 28a): limit ต่อคนของแคมเปญ (null = ไม่จำกัด) */
  per_customer_limit: number | null
}

export type FlashVariantPrice = {
  variant_id: string
  currency_code: string
  original_price: number
  flash_price: number | null
  campaign_id: string | null
}

export type ActiveFlashSales = {
  flash_sales: FlashSale[]
  variants: FlashVariantPrice[]
}

export type FlashOffer = { sale: FlashSale; price: FlashVariantPrice }

const endsAtMs = (endsAt: string | null) =>
  endsAt ? new Date(endsAt).getTime() : Infinity

/** แคมเปญ + ราคา flash ของ variant; null เมื่อ variant ไม่อยู่ในแคมเปญหรือเลย `ends_at` ตามนาฬิกาของ browser แล้ว */
export function flashOfferForVariant(
  data: ActiveFlashSales | null,
  variantId: string | undefined,
  now: number
): FlashOffer | null {
  const price = data?.variants.find((v) => v.variant_id === variantId)
  if (!price?.campaign_id || price.flash_price == null) {
    return null
  }
  const sale = data!.flash_sales.find((s) => s.id === price.campaign_id)
  if (!sale || endsAtMs(sale.ends_at) <= now) {
    return null
  }
  return { sale, price }
}

/**
 * FS-13 (กฎข้อ 18): ราคา flash บนการ์ดสินค้า PLP — variant ที่ราคา flash ต่ำสุดของสินค้า; null เมื่อไม่มี variant ในแคมเปญที่ยังขายได้
 * (แคมเปญ sold_out แล้วการ์ดแสดงราคาปกติ ลูกค้าเห็น "สินค้าหมด" บน PDP)
 */
export function cardFlashOffer(
  data: ActiveFlashSales | null,
  variantIds: string[],
  now: number
): FlashOffer | null {
  return variantIds.reduce<FlashOffer | null>((best, id) => {
    const offer = flashOfferForVariant(data, id, now)
    if (!offer || offer.sale.sold_out) {
      return best
    }
    return !best || offer.price.flash_price! < best.price.flash_price!
      ? offer
      : best
  }, null)
}

/**
 * FS-16: ข้อมูล flash ของการ์ด — ราคา flash หรือแคมเปญ sold out (การ์ดสินค้าแสดงราคาปกติ ไม่มีป้าย — FS-N4 กฎข้อ 56)
 * FS-N5 (กฎข้อ 57a): entry สิทธิ์หมดเก็บราคาแฟลชไว้ให้การ์ดแคมเปญแสดงแบบจาง
 */
export type CardFlash = FlashVariantPrice | { sold_out: true; price: FlashVariantPrice }

/**
 * FS-N3 (spec 03 กฎข้อ 55b): ราคา flash ของการ์ด + `ready` = ข้อมูล flash ของทุกสินค้าในรายการมาครบ (ยังไม่ตอบ/ล้ม/ล้มบางชุด → false)
 * FS-N6 (กฎข้อ 58a): `sales` = `flash_sales` ของ response เดียวกัน (key = campaign id; ยังไม่ตอบ/ล้ม → {})
 */
export type CardFlashState = {
  ready: boolean
  prices: Record<string, CardFlash>
  sales: Record<string, FlashSale>
}

/** FS-N6 (กฎข้อ 58a): `flash_sales` ของ response → `CardFlashState.sales` */
export const flashSalesById = (data: ActiveFlashSales | null): Record<string, FlashSale> =>
  Object.fromEntries((data?.flash_sales ?? []).map((s) => [s.id, s]))

/** FS-N6 (กฎข้อ 58c): "เหลือ N ชิ้น" ของการ์ด/หน้าแคมเปญแฟลช — sold out/ไม่แสดงจำนวน/ไม่มีจำนวน → null */
export const flashRemainingText = (sale: FlashSale): string | null =>
  !sale.sold_out && sale.show_remaining && sale.remaining_units != null
    ? `เหลือ ${sale.remaining_units} ชิ้น`
    : null

/**
 * FS-N3 (กฎข้อ 55b): "ไม่มีราคาแฟลชให้ซื้อ" — ข้อมูลพร้อม และสินค้าไม่มี entry หรือ entry เป็น `{ sold_out: true }`
 * (สิทธิ์หมดนับว่าไม่มีราคาแฟลช — แฟลชชนะเฉพาะตอนที่ยังมีราคาแฟลชให้ซื้อ) ใช้ตัดสินที่นี่ที่เดียว (ยกเว้น `/store` — กฎข้อ 55f)
 * entry สิทธิ์หมดยังอยู่ใน `prices` จึงห้ามแทนด้วย `!(productId in prices)`
 */
export const flashPriceAbsent = (
  state: Pick<CardFlashState, "ready" | "prices">,
  productId: string
): boolean => {
  const entry = state.prices[productId]
  return state.ready && (entry === undefined || "sold_out" in entry)
}

/**
 * FS-13/FS-14: ราคา flash ต่อสินค้าของการ์ด (key = product id; ไม่มี key = แสดงราคาปกติ)
 * FS-16: ไม่มี variant ที่ขายราคา flash ได้แต่มีแคมเปญ sold out (ยังไม่เลย `ends_at`) → `{ sold_out: true, price }`
 * (FS-N5 กฎข้อ 57a: `price` = variant ที่ `flash_price` ต่ำสุดในแคมเปญที่ sold out)
 */
export function cardFlashPrices(
  data: ActiveFlashSales | null,
  variantIdsByProduct: Record<string, string[]>,
  now: number
): Record<string, CardFlash> {
  const prices: Record<string, CardFlash> = {}
  for (const [productId, variantIds] of Object.entries(variantIdsByProduct)) {
    const offer = cardFlashOffer(data, variantIds, now)
    if (offer) {
      prices[productId] = offer.price
      continue
    }
    const soldOut = variantIds.reduce<FlashVariantPrice | null>((best, id) => {
      const o = flashOfferForVariant(data, id, now)
      return o?.sale.sold_out && (!best || o.price.flash_price! < best.flash_price!) ? o.price : best
    }, null)
    if (soldOut) {
      prices[productId] = { sold_out: true, price: soldOut }
    }
  }
  return prices
}

/** ข้อความ banner เมื่อแคมเปญไม่ได้ตั้ง `banner_text` — การ์ดหน้าแรก (GB-7c/FS-44) และหัวหน้า "ดูทั้งหมด" (FS-43) */
export const FLASH_CAMPAIGN_BANNER_DEFAULT = "ราคาพิเศษช่วงเวลาจำกัด"

/** FS-44 (spec 03 กฎข้อ 49b, d): จำนวนสินค้าสูงสุดบนการ์ดแคมเปญหน้าแรก — มากกว่านี้มีลิงก์ "ดูทั้งหมด" */
export const FLASH_CAMPAIGN_CARD_LIMIT = 4

/** FS-N5 (กฎข้อ 57b): ราคาแฟลชของชิ้นบนการ์ดแคมเปญ + สิทธิ์ของแคมเปญหมดแล้วหรือไม่ */
export type CampaignCardPrice = { price: FlashVariantPrice; quotaFull: boolean }

/**
 * FS-44 (กฎข้อ 49b) → FS-N5 (กฎข้อ 57b): ราคา flash บนการ์ดแคมเปญเฉพาะเมื่อเป็นราคาของแคมเปญนี้ — ยังซื้อได้ → `quotaFull: false`,
 * entry สิทธิ์หมดของแคมเปญนี้ → `quotaFull: true`; ไม่มีข้อมูล/แคมเปญอื่น → null (ราคาปกติ)
 */
export function campaignCardPrice(
  flash: CardFlash | null | undefined,
  campaignId: string
): CampaignCardPrice | null {
  if (!flash) {
    return null
  }
  const quotaFull = "sold_out" in flash
  const price = quotaFull ? flash.price : flash
  return price.campaign_id === campaignId && price.flash_price != null ? { price, quotaFull } : null
}

/** FS-N5 (กฎข้อ 57c): ข้อความต่อชิ้นบนการ์ดแคมเปญเมื่อสิทธิ์ราคาแฟลชหมด (owner 2026-12-25 — แก้คำที่นี่ที่เดียว) */
export const FLASH_ITEM_QUOTA_FULL_TEXT = "สิทธิ์หมดแล้ว"

/** FS-44 (กฎข้อ 49d): ลิงก์ "ดูทั้งหมด" เมื่อแคมเปญมีสินค้ามากกว่าที่การ์ดแสดง */
export const showFlashViewAll = (count: number) => count > FLASH_CAMPAIGN_CARD_LIMIT

/** FS-44 (กฎข้อ 49a): เรียงสินค้าตามลำดับ id ของ route (ไม่ใช่ลำดับของ `listProducts`) และตัดที่ไม่ได้รายละเอียดมา */
export function orderByIds<T extends { id: string }>(products: T[], ids: string[]): T[] {
  const byId = new Map(products.map((p) => [p.id, p]))
  return ids.flatMap((id) => {
    const product = byId.get(id)
    return product ? [product] : []
  })
}

// FS-33 (spec 03 กฎข้อ 38b, d, f): ข้อความเมื่อ PDP/การ์ดไม่มีสิทธิ์ราคาแฟลชเซลเหลือ — ยังซื้อได้ในราคาปกติ
// FS-37 (กฎข้อ 42a): ส่วนท้าย "…ราคาปกติ" แสดงเฉพาะเมื่อ variant ยังซื้อได้ (`flashNoRightsText`) — ส่วนแรกเป็น constant เดียวกัน
export const FLASH_CARD_SOLD_OUT_TEXT = "สิทธิ์ราคาพิเศษหมดแล้ว"
const FLASH_LIMIT_USED = "คุณใช้สิทธิ์ราคาแฟลชเซลครบแล้ว"
const FLASH_LIMIT_IN_CART = "สิทธิ์ราคาแฟลชเซลของคุณอยู่ในตะกร้าแล้ว"
const REGULAR_PRICE_SUFFIX = "สั่งซื้อได้ในราคาปกติ"
export const FLASH_SOLD_OUT_TEXT = `${FLASH_CARD_SOLD_OUT_TEXT} ${REGULAR_PRICE_SUFFIX}`
export const FLASH_LIMIT_USED_TEXT = `${FLASH_LIMIT_USED} ${REGULAR_PRICE_SUFFIX}`
export const FLASH_LIMIT_IN_CART_TEXT = `${FLASH_LIMIT_IN_CART} ชิ้นที่เพิ่มคิดราคาปกติ`

/** FS-37 (กฎข้อ 42a): ข้อความของเหตุ S = 0 — `inStock` = สถานะสต็อกเดียวกับปุ่มเพิ่มลงตะกร้า (`isVariantInStock`); สต็อกหมด → ไม่บอกว่าซื้อราคาปกติได้ */
export function flashNoRightsText(reason: "sold_out" | "used" | "in_cart", inStock: boolean): string {
  if (reason === "sold_out") return inStock ? FLASH_SOLD_OUT_TEXT : FLASH_CARD_SOLD_OUT_TEXT
  if (reason === "used") return inStock ? FLASH_LIMIT_USED_TEXT : FLASH_LIMIT_USED
  return inStock ? FLASH_LIMIT_IN_CART_TEXT : FLASH_LIMIT_IN_CART
}

/** สิทธิ์ต่อคนของ PDP (รูปเดียวกับ `PdpCustomerLimit` ของ flash-allowance — ไม่ import กลับเพื่อไม่ให้วนกัน) */
type CustomerLimitLike = { remaining: number | null; max: number | null; in_cart: number; before_cart: number | null }

/**
 * FS-33 (spec 03 กฎข้อ 38): S = สิทธิ์ราคา flash ที่เหลือที่ PDP รู้ — `sold_out` → 0; login → `max` ของกฎข้อ 28c
 * (สิทธิ์ที่เหลือหักของในตะกร้าแล้ว min กับ `remaining_units`); ไม่ login/ไม่จำกัดต่อคน → `remaining_units` หรือ null (ไม่จำกัด)
 * `reason` ของ S = 0: `sold_out` / `in_cart` (ครบเพราะของในตะกร้า) / `used` (ใช้ครบจาก order) — ไม่มี offer → null
 */
export function pdpFlashRights(
  offer: FlashOffer | null,
  customerLimit: CustomerLimitLike | null
): { units: number | null; reason: "sold_out" | "used" | "in_cart" | null } | null {
  if (!offer) return null
  if (offer.sale.sold_out) return { units: 0, reason: "sold_out" }
  const units = customerLimit?.max ?? offer.sale.remaining_units
  if (units !== 0) return { units, reason: null }
  // review #676: used ตัดสินจากสิทธิ์ก่อนหักตะกร้า — ใช้ครบจาก order แล้วเพิ่มชิ้นราคาปกติลงตะกร้าก็ยังเป็น used
  if (customerLimit?.remaining === 0) return { units, reason: customerLimit.before_cart === 0 ? "used" : "in_cart" }
  return { units, reason: "sold_out" }
}

/** FS-33 (กฎข้อ 38c): 0 < S < n → จำนวนที่ได้ราคา flash และที่คิดราคาปกติ; นอกนั้น → null (ไม่แสดง `flash-qty-split`) */
export function flashQtySplit(units: number | null | undefined, quantity: number): { flash: number; regular: number } | null {
  return units != null && units > 0 && units < quantity ? { flash: units, regular: quantity - units } : null
}

export const flashQtySplitText = ({ flash, regular }: { flash: number; regular: number }) =>
  `ราคาแฟลชเซล ${flash} ชิ้น อีก ${regular} ชิ้นคิดราคาปกติ`

type CartLineLike = {
  id: string
  variant_id?: string | null
  quantity: number
  adjustments?: { promotion_id?: string | null; code?: string | null }[] | null
}

type CartPromotionLike = { id: string; code?: string | null; is_automatic?: boolean | null }
export type StaleFlashPromotion = { id: string; code: string }

/**
 * FS-28 (spec 03 กฎข้อ 33b/c): promotion อัตโนมัติ (ไม่ใช่ `GB-`) ที่ line ได้ส่วนลด แต่ variant ไม่มี flash offer ที่ยังไม่เลย `ends_at`
 * ในข้อมูล FS-4 = "อาจค้าง" (แยก flash หมดออกจาก promotion อัตโนมัติอื่นไม่ได้ก่อนคำนวณใหม่)
 * ข้อมูล FS-4 = null (request ล้ม) → null (ไม่ตัดสิน); เรียงตาม id ให้ key ของ sessionStorage คงที่
 */
export function flashMaybeEnded(
  items: CartLineLike[],
  promotions: CartPromotionLike[] | null | undefined,
  data: ActiveFlashSales | null,
  now: number
): StaleFlashPromotion[] | null {
  if (!data) return null
  const automatic = new Map(
    (promotions ?? []).flatMap((p) => (p.is_automatic && p.code && !p.code.startsWith("GB-") ? [[p.id, p.code] as const] : []))
  )
  const stale = new Map<string, string>()
  for (const item of items) {
    if (flashOfferForVariant(data, item.variant_id ?? undefined, now)) continue
    for (const { promotion_id } of item.adjustments ?? []) {
      const code = promotion_id ? automatic.get(promotion_id) : undefined
      if (code) stale.set(promotion_id!, code)
    }
  }
  return [...stale].map(([id, code]) => ({ id, code })).sort((a, b) => a.id.localeCompare(b.id))
}

/** FS-28 (กฎข้อ 33b): code ที่อาจค้างหายไปจาก cart ที่ action คืนหลังคำนวณใหม่ (ยังอยู่ = promotion อัตโนมัติที่ไม่ใช่ flash) */
export const flashEndedAfterRefresh = (staleCodes: string[], codesAfter: string[]) =>
  staleCodes.some((code) => !codesAfter.includes(code))

/**
 * FS-28 (กฎข้อ 33b): ผลของ `applyPromotions` ที่คำนวณ cart ใหม่ — ล้มทุกแบบ → ไม่จำว่าลองแล้ว (โหลดหน้าครั้งถัดไปลองใหม่ — ครั้งเดียวต่อ mount
 * ตาม `started` ของผู้เรียก) ไม่มี notice: 409 `PAYMENT_ALREADY_COMPLETED` (PAY-28 ยังมีการชำระค้าง) และ 409 lock ของ Medusa ที่ไม่มี code
 * (webhook คืนเงินถือ lock ของ cart — CI #659) ต่างเป็นสภาพชั่วคราว; สำเร็จ → จำ + notice เมื่อ code ที่อาจค้างหายไป
 */
export function flashRefreshOutcome(
  result: { ok: true; codes: string[] } | { error: string },
  staleCodes: string[]
): { remember: boolean; notice: boolean } {
  if ("error" in result) return { remember: false, notice: false }
  return { remember: true, notice: flashEndedAfterRefresh(staleCodes, result.codes) }
}

/** FS-38 (spec 03 กฎข้อ 43): backoff ของการคำนวณใหม่เมื่อผลล้มชั่วคราว — สูงสุด 5 ครั้งหลังครั้งแรก รวมรอ ≤ 14 วินาที */
export const FLASH_REFRESH_RETRY_DELAYS_MS = [1000, 2000, 3000, 4000, 4000]

/**
 * FS-38 (กฎข้อ 43): ผลล้มชั่วคราวของ `applyPromotions` — 409 `PAYMENT_ALREADY_COMPLETED` (PAY-28: การชำระยังค้างจน compensation/webhook คืนเงินจบ)
 * และ `failed` (รวม 409 lock ของ Medusa ที่ไม่มี code ตอน webhook คืนเงินถือ lock — CI #659); `unauthorized`/code อื่นไม่ลองใหม่
 */
export const isTransientRefreshError = (result: { ok: true } | { error: string }) =>
  "error" in result && (result.error === PAYMENT_ALREADY_COMPLETED || result.error === "failed")

/**
 * FS-38 (กฎข้อ 43): เรียก `run` แล้วลองใหม่ตาม `delays` เฉพาะผลล้มชั่วคราว; คืนผลสุดท้าย (สำเร็จ/ล้มไม่ชั่วคราว/ล้มครบทุกครั้ง)
 * หรือ null เมื่อ `cancelled()` หลังรอ (หน้า unmount) — รอด้วย timer ฝั่ง client จึงไม่กันคิว server action อื่นของหน้า
 */
export async function retryTransientRefresh<R extends { ok: true } | { error: string }>(
  run: () => Promise<R>,
  {
    delays = FLASH_REFRESH_RETRY_DELAYS_MS,
    wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    cancelled = () => false,
  }: { delays?: number[]; wait?: (ms: number) => Promise<void>; cancelled?: () => boolean } = {}
): Promise<R | null> {
  let result = await run()
  for (const ms of delays) {
    if (!isTransientRefreshError(result)) return result
    await wait(ms)
    if (cancelled()) return null
    result = await run()
  }
  return result
}

/** FS-32 (spec 03 กฎข้อ 37): แถวของ `GET /store/customers/me/flash-sales/allocations` — หน่วยราคา flash ต่อ line ต่อแคมเปญ */
export type FlashAllocationLine = {
  line_item_id: string
  variant_id: string | null
  campaign_id: string
  quantity: number
  flash_units: number
}
/** `stale` = Σ flash_units ของแคมเปญเกินสิทธิ์ที่เหลือปัจจุบัน (complete จะล้ม FLASH_*) */
export type CartFlashAllocations = { lines: FlashAllocationLine[]; stale: boolean }

/**
 * FS-35 (กฎข้อ 40b): cart อาจมี allocation เมื่อมี line ที่ได้ส่วนลดจาก promotion อัตโนมัติที่ไม่ใช่ `GB-`
 * (store API ไม่บอก campaign ของ adjustment — แบบ `flashMaybeEnded`); ไม่มี → ไม่ยิง request ไป route ของกฎข้อ 37
 */
export function mayHaveFlashAllocation(
  items: CartLineLike[],
  promotions: { id?: string; code?: string | null; is_automatic?: boolean | null }[] | null | undefined
): boolean {
  // FS-34: order ของ store API อาจไม่มี `promotions.id` (ขอ `code`/`is_automatic` — spec 01 กฎข้อ 158f) → จับคู่ด้วย id หรือ code
  const automatic = new Set(
    (promotions ?? []).flatMap((p) =>
      p.is_automatic && !p.code?.startsWith("GB-") ? [p.id, p.code].filter((v): v is string => !!v) : []
    )
  )
  return items.some((i) =>
    (i.adjustments ?? []).some(
      (a) => (!!a.promotion_id && automatic.has(a.promotion_id)) || (!!a.code && automatic.has(a.code))
    )
  )
}

/** FS-34 (กฎข้อ 39): line id → หน่วยราคา flash; line หลายแคมเปญ → ค่าต่ำสุด (backend บันทึก k เดียวกันทุกแคมเปญ — กฎข้อ 34c) */
export function flashUnitsByLine(allocation: CartFlashAllocations | null | undefined): Record<string, number> {
  const units: Record<string, number> = {}
  for (const line of allocation?.lines ?? []) {
    units[line.line_item_id] = Math.min(units[line.line_item_id] ?? Infinity, line.flash_units)
  }
  return units
}

/** FS-35 (กฎข้อ 40b): notice เมื่อ allocation หลังคำนวณใหม่ต่างจากก่อน (`cart-flash-allocation-changed-notice`) */
export const FLASH_ALLOCATION_CHANGED_NOTICE = "สิทธิ์ราคาแฟลชเซลของคุณเปลี่ยน ราคาในตะกร้าปรับตามสิทธิ์ที่เหลือแล้ว"

/** FS-35 (กฎข้อ 40d): ลายเซ็นของ allocation (ไม่ขึ้นกับลำดับแถว) — key ของ sessionStorage และใช้เทียบก่อน/หลังคำนวณใหม่ */
export const flashAllocationSignature = (lines: FlashAllocationLine[]) =>
  lines
    .map((l) => `${l.line_item_id}:${l.campaign_id}:${l.quantity}:${l.flash_units}`)
    .sort()
    .join(",")

/**
 * FS-35 (กฎข้อ 40b/d): ผลของ `applyPromotions` เมื่อ allocation `stale` — ล้มทุกแบบ (รวม 409 `PAYMENT_ALREADY_COMPLETED`) → ไม่จำ ไม่ notice
 * (เหตุผลเดียวกับ `flashRefreshOutcome`); สำเร็จ → จำ + notice เฉพาะเมื่อ allocation ที่อ่านหลังคำนวณต่างจากก่อน (อ่านล้ม = null → ไม่ notice)
 */
export function flashAllocationRefreshOutcome(
  result: { ok: true } | { error: string },
  before: string,
  after: CartFlashAllocations | null
): { remember: boolean; notice: boolean } {
  if ("error" in result) return { remember: false, notice: false }
  return { remember: true, notice: !!after && flashAllocationSignature(after.lines) !== before }
}

/** FS-13: รวมผลของ `GET /store/flash-sales/active` ที่แบ่งยิงตามเพดาน variant ต่อ request; ทุกชุดล้ม → null */
export function mergeActiveFlashSales(
  parts: (ActiveFlashSales | null)[]
): ActiveFlashSales | null {
  const ok = parts.filter((p): p is ActiveFlashSales => !!p)
  if (!ok.length) {
    return null
  }
  const sales = new Map<string, FlashSale>()
  ok.forEach((p) => p.flash_sales.forEach((s) => sales.set(s.id, s)))
  return {
    flash_sales: Array.from(sales.values()),
    variants: ok.flatMap((p) => p.variants),
  }
}

const pad = (n: number) => String(n).padStart(2, "0")

/** เวลาที่เหลือก่อน `ends_at` เป็น "HH:MM:SS" หรือ "N วัน HH:MM:SS"; null เมื่อหมดเวลาหรือไม่มี `ends_at` */
export function countdownLabel(
  endsAt: string | null,
  now: number
): string | null {
  const left = Math.floor((endsAtMs(endsAt) - now) / 1000)
  if (!Number.isFinite(left) || left <= 0) {
    return null
  }
  const days = Math.floor(left / 86_400)
  const time = `${pad(Math.floor((left % 86_400) / 3600))}:${pad(
    Math.floor((left % 3600) / 60)
  )}:${pad(left % 60)}`
  return days ? `${days} วัน ${time}` : time
}

/**
 * AC-8 (g), ADR-009 "code ชนะ": cart มี promotion code (`is_automatic=false`) และมีสินค้าที่อยู่ในแคมเปญ flash
 * → Medusa ไม่ใส่ส่วนลด flash ให้ cart นี้ ต้องบอกลูกค้า
 */
export function hasFlashCodeConflict(
  promotions: { is_automatic?: boolean | null }[] | null | undefined,
  data: ActiveFlashSales | null
): boolean {
  const hasCode = (promotions ?? []).some((p) => p.is_automatic === false)
  return (
    hasCode &&
    !!data?.variants.some((v) => v.campaign_id && v.flash_price != null)
  )
}
