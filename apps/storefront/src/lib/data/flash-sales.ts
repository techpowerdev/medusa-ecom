"use server"

import { sdk } from "@lib/config"
import { CATALOG_REVALIDATE_SECONDS } from "@lib/util/catalog-cache"
import {
  type FlashAllowance,
  type FlashCartLine,
  flashCampaignVariantIds,
} from "@lib/util/flash-allowance"
import {
  type ActiveFlashSales,
  type CartFlashAllocations,
  type FlashSale,
  type StaleFlashPromotion,
  flashMaybeEnded,
  mergeActiveFlashSales,
} from "@lib/util/flash-sale"
import { FetchError } from "@medusajs/js-sdk"
import { HttpTypes } from "@medusajs/types"
import { retrieveCart } from "./cart"
import { getAuthHeaders } from "./cookies"

// FS-6: endpoint ของ FS-4/FS-7 รับ variant_ids ได้ไม่เกิน 24 ตัวต่อครั้ง
const MAX_VARIANTS = 24

/**
 * แคมเปญ flash ที่กำลังทำงาน + ราคา flash ต่อ variant (`GET /store/flash-sales/active`, อ่านอย่างเดียว เปิดสาธารณะ)
 * no-store: `sold_out`/`remaining_units` เปลี่ยนตาม checkout จริง (กฎข้อ 4) ห้าม cache
 * ล้มเหลว → null (หน้าแสดงราคาปกติ ไม่ทำให้หน้าพัง)
 */
export async function getActiveFlashSales(
  regionId: string,
  variantIds: string[]
): Promise<ActiveFlashSales | null> {
  return mergeActiveFlashSales(await fetchActiveFlashSaleParts(regionId, variantIds))
}

/**
 * FS-N3 (spec 03 กฎข้อ 55a): ข้อมูล flash ของการ์ด + `complete` = **ทุกชุดสำเร็จ** (ล้มบางชุด → `complete: false` แต่ `data` มีส่วนที่สำเร็จ)
 * แบ่งชุดแบบเดียวกับ `getActiveFlashSales`; `variantIds` ว่าง → `{ data: null, complete: true }` โดยไม่ยิง
 */
export async function getActiveFlashSalesForCards(
  regionId: string,
  variantIds: string[]
): Promise<{ data: ActiveFlashSales | null; complete: boolean }> {
  const parts = await fetchActiveFlashSaleParts(regionId, variantIds)
  return {
    data: mergeActiveFlashSales(parts),
    complete: parts.every((p) => p !== null),
  }
}

// FS-13: PLP มีหลายสินค้า → แบ่ง request ละไม่เกิน MAX_VARIANTS (ยิงพร้อมกัน); ชุดที่ล้ม → null; ไม่มี variant → [] (ไม่ยิง)
const fetchActiveFlashSaleParts = (regionId: string, variantIds: string[]) =>
  Promise.all(
    chunksOf(Array.from(new Set(variantIds))).map((variant_ids) =>
      sdk.client
        .fetch<ActiveFlashSales>("/store/flash-sales/active", {
          method: "GET",
          query: { region_id: regionId, variant_ids },
          cache: "no-store",
        })
        .catch(() => null)
    )
  )

const chunksOf = (ids: string[]) => {
  const chunks: string[][] = []
  for (let i = 0; i < ids.length; i += MAX_VARIANTS) {
    chunks.push(ids.slice(i, i + MAX_VARIANTS))
  }
  return chunks
}

/**
 * FS-21 (spec 03 กฎข้อ 25–26): สิทธิ์ flash ที่เหลือของลูกค้าที่ login (`GET /store/customers/me/flash-sales/allowance`, FS-20)
 * ส่งเฉพาะ variant ที่ FS-4 บอกว่าอยู่ในแคมเปญ (ชุดละ ≤ 24); ไม่ login → ไม่เรียก route คืน []; request ล้ม → [] (ไม่เตือน)
 */
export async function getFlashAllowances(
  regionId: string,
  variantIds: string[]
): Promise<FlashAllowance[]> {
  const ids = Array.from(new Set(variantIds))
  const headers = await getAuthHeaders()
  if (!ids.length || !("authorization" in headers)) {
    return []
  }
  const parts = await Promise.all(
    chunksOf(ids).map((variant_ids) =>
      sdk.client
        .fetch<{ allowances: FlashAllowance[] }>("/store/customers/me/flash-sales/allowance", {
          method: "GET",
          query: { region_id: regionId, variant_ids },
          headers,
          cache: "no-store",
        })
        .then((r) => r.allowances ?? [])
        .catch(() => [])
    )
  )
  return parts.flat()
}

/**
 * FS-21 (กฎข้อ 26a): ข้อมูล flash ของ PDP ใน server action เดียว — แคมเปญ/ราคา (FS-4) + สิทธิ์ต่อคนของ variant ในแคมเปญ
 * (ไม่ login → allowances = []) ให้สถานะรอของปุ่ม (FS-16) ผูกกับ request เดียวเหมือนเดิม
 * FS-23 (กฎข้อ 28c): สินค้าอยู่ในแคมเปญและลูกค้า login → อ่าน line ในตะกร้า แล้วส่ง variant ของ line ไปถามสิทธิ์ด้วย
 * (allowance บอก `campaign_id` ของ line) ให้ PDP หักจำนวนที่อยู่ในตะกร้า
 */
export async function getProductFlash(
  regionId: string,
  variantIds: string[]
): Promise<{
  data: ActiveFlashSales | null
  allowances: FlashAllowance[]
  cartLines: FlashCartLine[]
}> {
  const data = await getActiveFlashSales(regionId, variantIds)
  const campaignVariantIds = flashCampaignVariantIds(data)
  const cartLines = campaignVariantIds.length ? await customerCartLines() : []
  const allowances = await getFlashAllowances(regionId, [
    ...campaignVariantIds,
    ...cartLines.flatMap((l) => (l.variant_id ? [l.variant_id] : [])),
  ])
  return { data, allowances, cartLines }
}

/** FS-23: line ของตะกร้าปัจจุบัน (no-store) เฉพาะลูกค้าที่ login — ไม่ login/ไม่มีตะกร้า/ล้ม → [] (ไม่หัก) */
async function customerCartLines(): Promise<FlashCartLine[]> {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return []
  }
  const cart = await retrieveCart(undefined, "id,items.id,items.variant_id,items.quantity", {
    fresh: true,
  })
  return (cart?.items ?? []).map((i) => ({ variant_id: i.variant_id, quantity: i.quantity }))
}

export type CartFlashChecks = {
  /** FS-28 (spec 03 กฎข้อ 33b): promotion อัตโนมัติที่ flash อาจหมดแล้ว — null = ข้อมูล FS-4 ล้ม (ไม่ตัดสิน) */
  maybeEnded: StaleFlashPromotion[] | null
}

/**
 * FS-28: ข้อมูล flash ของ cart — `GET /store/flash-sales/active` ครั้งเดียว; ไม่มี line หรือ request ล้ม → `maybeEnded: null`
 * FS-34 (spec 03 กฎข้อ 39d): ไม่มีคำเตือนเกินโควตา/สิทธิ์ต่อคนของกฎข้อ 20b, 26b แล้ว (ส่วนเกินคิดราคาปกติ — กฎข้อ 35)
 */
export async function getCartFlashChecks(cart: HttpTypes.StoreCart): Promise<CartFlashChecks> {
  const items = cart.items ?? []
  const variantIds = items.flatMap((i) => (i.variant_id ? [i.variant_id] : []))
  if (!cart.region_id || !variantIds.length) {
    return { maybeEnded: null }
  }
  const data = await getActiveFlashSales(cart.region_id, variantIds)
  return { maybeEnded: flashMaybeEnded(items, cart.promotions, data, Date.now()) }
}

/**
 * FS-35 (spec 03 กฎข้อ 40b) / FS-32 (กฎข้อ 37): หน่วยราคา flash ต่อ line ของ cart ของลูกค้าที่ login + `stale`
 * (`GET /store/customers/me/flash-sales/allocations?cart_id=`, no-store) — ไม่ login หรือ request ล้ม → null (ไม่ตัดสิน ไม่บล็อกหน้า)
 */
export async function getCartFlashAllocations(cartId: string): Promise<CartFlashAllocations | null> {
  return fetchFlashAllocations({ cart_id: cartId })
}

/** FS-34 (spec 03 กฎข้อ 39): allocation ของ order (`?order_id=` — `line_item_id` = id ของ order item); ไม่ login/ล้ม → null */
export async function getOrderFlashAllocations(orderId: string): Promise<CartFlashAllocations | null> {
  return fetchFlashAllocations({ order_id: orderId })
}

async function fetchFlashAllocations(query: { cart_id: string } | { order_id: string }) {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) {
    return null
  }
  return sdk.client
    .fetch<CartFlashAllocations>("/store/customers/me/flash-sales/allocations", {
      method: "GET",
      query,
      headers,
      cache: "no-store",
    })
    .then((r) => ({ lines: r.lines ?? [], stale: !!r.stale }))
    .catch(() => null)
}

/**
 * GB-7c (spec 04 กฎข้อ 29a): แคมเปญ flash ที่ active ทั้งหมดสำหรับการ์ดบนหน้าแรก — เรียก route เดิมของ FS-4 โดยไม่ส่ง `variant_ids`
 * (ไม่แก้ `getActiveFlashSales` ที่คืน null เมื่อไม่มี variant) ใช้ cache ของหน้าแรก (ADR-017: `sold_out`/`remaining_units` ค้างได้ ~90 วินาที)
 * ล้มเหลว → [] (ไม่แสดงการ์ด flash)
 */
export async function listActiveFlashCampaigns(): Promise<FlashSale[]> {
  return sdk.client
    .fetch<ActiveFlashSales>("/store/flash-sales/active", {
      method: "GET",
      next: { revalidate: CATALOG_REVALIDATE_SECONDS },
    })
    .then(({ flash_sales }) => flash_sales ?? [])
    .catch(() => [])
}

export type FlashCampaignProductIds = { product_ids: string[]; count: number }

/**
 * FS-43/FS-44 (spec 03 กฎข้อ 49a, 50b, 51): id สินค้าของแคมเปญ flash (`GET /store/flash-sales/:campaign_id/products` ของ FS-42) เรียงใหม่ก่อน
 * Data Cache `CATALOG_REVALIDATE_SECONDS` (ADR-017) — ค้างได้ ≤ 90 วินาทีหลังแก้ promotion
 * 404 (ไม่ใช่แคมเปญ flash ที่ active) → null; ล้มด้วยเหตุอื่น → 0 ชิ้น (ไม่ทำให้หน้าพัง)
 */
export async function listFlashCampaignProductIds(
  campaignId: string,
  { limit, offset = 0 }: { limit: number; offset?: number }
): Promise<FlashCampaignProductIds | null> {
  return sdk.client
    .fetch<FlashCampaignProductIds>(`/store/flash-sales/${encodeURIComponent(campaignId)}/products`, {
      method: "GET",
      query: { limit, offset },
      next: { revalidate: CATALOG_REVALIDATE_SECONDS },
    })
    .then(({ product_ids, count }) => ({ product_ids: product_ids ?? [], count: count ?? 0 }))
    .catch((error) => (error instanceof FetchError && error.status === 404 ? null : { product_ids: [], count: 0 }))
}
