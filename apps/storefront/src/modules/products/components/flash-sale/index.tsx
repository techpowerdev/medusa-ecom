"use client"

import { getActiveFlashSalesForCards, getProductFlash } from "@lib/data/flash-sales"
import { CART_UPDATED_EVENT } from "@lib/util/cart-events"
import type { FlashAllowance, FlashCartLine } from "@lib/util/flash-allowance"
import {
  type ActiveFlashSales,
  type CardFlash,
  type CardFlashState,
  type FlashOffer,
  type FlashSale as FlashSaleData,
  type FlashVariantPrice,
  campaignCardPrice,
  cardFlashPrices,
  countdownLabel,
  FLASH_ITEM_QUOTA_FULL_TEXT,
  flashNoRightsText,
  flashOfferForVariant,
  flashRemainingText,
  flashSalesById,
} from "@lib/util/flash-sale"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"

type FlashOfferState = { offer: FlashOffer | null; now: number }

/**
 * FS-6/FS-13: offer flash ของ variant ที่เลือกบน PDP — PDP เป็น static (revalidate 60) จึงดึงข้อมูลฝั่ง client ทุกครั้งที่เปิดหน้า
 * ใช้ร่วมกันระหว่างกล่อง flash, ปุ่มเพิ่มลง cart (disable เมื่อ sold_out, กฎข้อ 18) และแถบล่างบนมือถือ
 * FS-16 (กฎข้อ 21a): `loading` = request flash ของชุด variant ปัจจุบันยังไม่ตอบ (สำเร็จหรือ error) — HTML ฝั่ง server
 * (ฟอร์ม no-JS) ไม่อยู่ในสถานะรอ จึงนับเฉพาะหลัง hydrate
 * FS-21 (กฎข้อ 26a): `allowances` = สิทธิ์ต่อคนที่เหลือของ variant ในแคมเปญ (ไม่ login → []) — รอทั้งสอง request ก่อนปลด `loading`
 * FS-23 (กฎข้อ 28c): `cartLines` = line ในตะกร้าของลูกค้า; ตะกร้าเปลี่ยน (`CART_UPDATED_EVENT`) → ดึงใหม่โดยไม่กลับไปสถานะรอ
 */
export function useFlashOffer(
  product: HttpTypes.StoreProduct,
  region: HttpTypes.StoreRegion,
  variant?: HttpTypes.StoreProductVariant
): FlashOfferState & {
  loading: boolean
  allowances: FlashAllowance[]
  cartLines: FlashCartLine[]
} {
  const [data, setData] = useState<ActiveFlashSales | null>(null)
  const [allowances, setAllowances] = useState<FlashAllowance[]>([])
  const [cartLines, setCartLines] = useState<FlashCartLine[]>([])
  const [cartVersion, setCartVersion] = useState(0)
  const [answeredKey, setAnsweredKey] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const hydrated = useSyncExternalStore(noopSubscribe, isClient, isServer)
  const key = `${region.id}:${(product.variants ?? []).map((v) => v.id)}`

  useEffect(() => {
    let alive = true
    const ids = (product.variants ?? []).map((v) => v.id)
    // server action ล้ม (เช่น 500) → reject: ถือว่าไม่มีข้อมูล flash แล้วปลดสถานะรอ ไม่ค้างปุ่ม
    getProductFlash(region.id, ids)
      .catch(() => ({ data: null, allowances: [], cartLines: [] }))
      .then((res) => {
        if (alive) {
          setData(res.data)
          setAllowances(res.allowances)
          setCartLines(res.cartLines)
          setAnsweredKey(key)
        }
      })
    return () => {
      alive = false
    }
  }, [product.variants, region.id, key, cartVersion])

  useEffect(() => {
    const reload = () => setCartVersion((v) => v + 1)
    window.addEventListener(CART_UPDATED_EVENT, reload)
    return () => window.removeEventListener(CART_UPDATED_EVENT, reload)
  }, [])

  const offer = flashOfferForVariant(data, variant?.id, now)
  const ticking = !!offer

  // เดินนาฬิกาเฉพาะตอนมี offer; เลย ends_at → offer เป็น null แล้วหยุดเอง (ไม่ต้องโหลดหน้าใหม่)
  useEffect(() => {
    if (!ticking) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [ticking])

  return {
    offer,
    now,
    loading: hydrated && answeredKey !== key,
    allowances,
    cartLines,
  }
}

const noopSubscribe = () => () => {}
const isClient = () => true
const isServer = () => false

/**
 * FS-14 (กฎข้อ 19): ราคา flash ของการ์ดที่ดึงฝั่ง client (หน้าแรกเป็น static, `/store` มาจาก search hit) — no-store ตามกฎข้อ 4
 * FS-N3 (กฎข้อ 55d): คืน `CardFlashState` — `ready` เฉพาะเมื่อ response ของ key ปัจจุบันตอบแล้วและ `complete`;
 * ยังไม่ตอบ/`complete = false`/action reject → `ready = false` (ราคาของชุดที่สำเร็จยังแสดง; reject → ไม่มีราคา, ไม่มี unhandled rejection)
 * ไม่คืนข้อมูลของ key ก่อนหน้า; ไม่มีสินค้า → `{ ready: true, prices: {} }` ไม่ยิง server action เปล่า
 * FS-N6 (กฎข้อ 58a): `sales` = `flash_sales` ของ response เดิม (รวม `complete = false`) — reject/ยังไม่ตอบ → {}
 */
export function useCardFlashPrices(
  regionId: string,
  variantIdsByProduct: Record<string, string[]>
): CardFlashState {
  const [answer, setAnswer] = useState<{ key: string; state: CardFlashState } | null>(null)
  const key = JSON.stringify(variantIdsByProduct)
  const requestKey = `${regionId}:${key}`

  useEffect(() => {
    const byProduct: Record<string, string[]> = JSON.parse(key)
    if (!Object.keys(byProduct).length) {
      return
    }
    let alive = true
    getActiveFlashSalesForCards(regionId, Object.values(byProduct).flat())
      .then(
        (res): CardFlashState => ({
          ready: res.complete,
          prices: cardFlashPrices(res.data, byProduct, Date.now()),
          sales: flashSalesById(res.data),
        })
      )
      .catch((): CardFlashState => NOT_READY)
      .then((state) => alive && setAnswer({ key: requestKey, state }))
    return () => {
      alive = false
    }
  }, [regionId, key, requestKey])

  if (key === "{}") {
    return NO_PRODUCTS
  }
  return answer?.key === requestKey ? answer.state : NOT_READY
}

const NOT_READY: CardFlashState = { ready: false, prices: {}, sales: {} }
const NO_PRODUCTS: CardFlashState = { ready: true, prices: {}, sales: {} }

const CardFlashPricesContext = createContext<CardFlashState>(NOT_READY)

/** FS-14: ดึงราคา flash ครั้งเดียวต่อรายการการ์ด (rail หน้าแรก) ให้ `CardFlashPrice` ของแต่ละการ์ดอ่าน */
export function CardFlashPricesProvider({
  regionId,
  variantIdsByProduct,
  children,
}: {
  regionId: string
  variantIdsByProduct: Record<string, string[]>
  children: ReactNode
}) {
  const state = useCardFlashPrices(regionId, variantIdsByProduct)
  return (
    <CardFlashPricesContext.Provider value={state}>
      {children}
    </CardFlashPricesContext.Provider>
  )
}

/** FS-44 (spec 03 กฎข้อ 49c): ข้อมูล flash ของสินค้าจาก `CardFlashPricesProvider` ที่ใกล้ที่สุด — ยังไม่ได้ข้อมูล/ไม่อยู่ในแคมเปญ → undefined */
export function useCardFlashPrice(productId: string): CardFlash | undefined {
  return useContext(CardFlashPricesContext).prices[productId]
}

/** FS-N6 (กฎข้อ 58b): ข้อมูลแคมเปญสดจาก response ของ `CardFlashPricesProvider` ที่ใกล้ที่สุด — ยังไม่ได้ข้อมูล/ไม่มีแคมเปญนี้ → undefined */
export function useCardFlashSale(campaignId: string): FlashSaleData | undefined {
  return useContext(CardFlashPricesContext).sales[campaignId]
}

/** GB-N25: สถานะทั้งก้อนของ `CardFlashPricesProvider` ที่ใกล้ที่สุด (ส่วนแคมเปญหน้าแรกนับการ์ดกลุ่มที่แสดงเพื่อตั้ง "i จาก N") */
export function useCardFlashState(): CardFlashState {
  return useContext(CardFlashPricesContext)
}

/** FS-N3 (กฎข้อ 55d): ข้อมูล flash ของ `CardFlashPricesProvider` ที่ใกล้ที่สุดพร้อมหรือยัง — ไม่มี Provider → false */
export function useCardFlashReady(): boolean {
  return useContext(CardFlashPricesContext).ready
}

/** FS-14: ราคา flash ของการ์ดจาก `CardFlashPricesProvider`; ไม่มีราคา flash → `fallback` (ราคาปกติ) */
export function CardFlashPrice({
  productId,
  fallback,
}: {
  productId: string
  fallback: ReactNode
}) {
  const flash = useCardFlashPrice(productId)
  return <CardFlashView flash={flash} fallback={fallback} />
}

/**
 * FS-N5 (spec 03 กฎข้อ 57c): ราคาของชิ้นบนการ์ดแคมเปญแฟลช (หน้าแรก + หน้า "ดูทั้งหมด") — ราคาแฟลชของแคมเปญนี้;
 * สิทธิ์หมด → ราคาแฟลชสี muted + "สิทธิ์หมดแล้ว" บรรทัดเต็มใต้ราคา (สีข้อความปกติ); นอกนั้น → `fallback` (ราคาปกติ)
 * ผู้เรียกต้องอยู่ใน flex container แบบ wrap (`basis-full` ของบรรทัดข้อความ)
 */
export function CampaignFlashView({
  flash,
  campaignId,
  fallback,
}: {
  flash?: CardFlash | null
  campaignId: string
  fallback: ReactNode
}) {
  const card = campaignCardPrice(flash, campaignId)
  if (!card) {
    return <>{fallback}</>
  }
  if (!card.quotaFull) {
    return <FlashPrice price={card.price} />
  }
  return (
    <>
      <FlashPrice price={card.price} className="text-muted-foreground" />
      <span
        className="basis-full text-xs leading-5 font-medium text-foreground whitespace-nowrap"
        data-testid="flash-campaign-item-quota-full"
      >
        {FLASH_ITEM_QUOTA_FULL_TEXT}
      </span>
    </>
  )
}

/**
 * ราคาบนการ์ด: ราคา flash เมื่อยังซื้อได้ นอกนั้นราคาปกติ (`fallback`) — ไม่อยู่ในแคมเปญ/ยังไม่ได้ข้อมูล/สิทธิ์แฟลชหมด
 * (FS-N4 กฎข้อ 56a: สิทธิ์หมดแสดงเหมือนสินค้าไม่มีแฟลช ไม่มีป้าย — PDP ยังแจ้งสิทธิ์หมด)
 */
export function CardFlashView({
  flash,
  fallback,
}: {
  flash?: CardFlash | null
  fallback: ReactNode
}) {
  if (!flash || "sold_out" in flash) {
    return <>{fallback}</>
  }
  return <FlashPrice price={flash} />
}

/** ราคา flash + ราคาขีดฆ่า (test id เดียวกันทั้งกล่องบน PDP, แถบล่างบนมือถือ และการ์ด PLP — AC-19) */
export function FlashPrice({
  price,
  className,
}: {
  price: FlashVariantPrice
  className?: string
}) {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: price.currency_code })
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span
        className={className ?? "text-primary"}
        data-testid="flash-price"
      >
        {money(price.flash_price!)}
      </span>
      <span
        className="line-through text-muted-foreground"
        data-testid="flash-original-price"
      >
        {money(price.original_price)}
      </span>
    </span>
  )
}

/**
 * FS-6 (spec 03, AC-4, AC-13 e, กฎข้อ 4): banner แคมเปญ + countdown "สิ้นสุดใน" + ราคา flash/ราคาขีดฆ่า
 * + "สินค้าหมด"/"เหลือ N ชิ้น" บน PDP — ข้อมูลจาก `useFlashOffer`
 * ราคามาจาก Promotion module ของ Medusa (FS-4) ยอดจริงคือยอดใน cart (กฎข้อ 14)
 */
export default function FlashSale({
  offer,
  now,
  regularPrice = false,
  soldOut = false,
  inStock = true,
}: FlashOfferState & {
  /** review #676: `remaining_units = 0` แม้ `sold_out=false` ก็นับเป็นสิทธิ์ราคาพิเศษหมด (เหตุ sold_out ของ `pdpFlashRights`) */
  soldOut?: boolean
  /** FS-33 (spec 03 กฎข้อ 38b — Q-R52-2 = ก): S = 0 (สิทธิ์ของลูกค้าหมด) → ไม่แสดงราคา flash/ราคาขีดฆ่า (ราคาที่จ่ายจริงคือราคาปกติ) */
  regularPrice?: boolean
  /** FS-37 (กฎข้อ 42a): สถานะสต็อกของ variant ที่เลือก — หมด → `flash-sold-out` ไม่บอกว่าซื้อราคาปกติได้ */
  inStock?: boolean
}) {
  if (!offer) {
    return null
  }

  const { sale, price } = offer
  const countdown = sale.show_countdown
    ? countdownLabel(sale.ends_at, now)
    : null
  // FS-N8 (กฎข้อ 59): ข้อความ/เงื่อนไขเดียวกับการ์ดแคมเปญ (FS-N6 กฎ 58c)
  const remaining = flashRemainingText(sale)
  return (
    <div
      className="flex flex-col gap-y-2 rounded-rounded border border-primary p-3"
      data-testid="flash-sale"
    >
      <p
        className="text-sm leading-6 font-semibold text-primary"
        data-testid="flash-banner"
      >
        {sale.banner_text || "แฟลชเซล ราคาพิเศษช่วงเวลาจำกัด"}
      </p>
      {countdown && (
        <p className="text-xs leading-5 font-normal" data-testid="flash-countdown">
          สิ้นสุดใน <span className="tabular-nums">{countdown}</span>
        </p>
      )}
      {sale.sold_out || soldOut ? (
        // FS-37 (กฎข้อ 42d): ป้ายสถานะ (ยังซื้อได้ราคาปกติ) สี muted ไม่ใช่สี error
        <p
          className="text-sm leading-6 font-semibold text-muted-foreground"
          data-testid="flash-sold-out"
        >
          {flashNoRightsText("sold_out", inStock)}
        </p>
      ) : regularPrice ? null : (
        <>
          <p>
            <FlashPrice
              price={price}
              className="text-2xl leading-[36px] font-semibold text-primary"
            />
          </p>
          {remaining && (
            <p className="text-xs leading-5 font-normal" data-testid="flash-remaining">
              {remaining}
            </p>
          )}
        </>
      )}
    </div>
  )
}
