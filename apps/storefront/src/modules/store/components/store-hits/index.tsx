"use client"

import type { Hit } from "instantsearch.js"
import { useEffect, useMemo, useRef, useState } from "react"
import { useHits, useInstantSearch } from "react-instantsearch"

import { getActiveFlashSalesForCards } from "@lib/data/flash-sales"
import { listVariantIdsByProduct } from "@lib/data/products"
import useSearchSettled from "@lib/hooks/use-search-settled"
import { indexedCurrency } from "@lib/search-client"
import { cardGroupPrice, groupCampaignsByProduct } from "@lib/util/card-group-price"
import { type CardFlash, cardFlashPrices, flashPriceAbsent } from "@lib/util/flash-sale"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { CardGroupBadge, CardGroupPriceView, CardGroupTarget } from "@modules/products/components/card-group-price"
import { CardFlashView } from "@modules/products/components/flash-sale"
import Thumbnail from "@modules/products/components/thumbnail"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import SearchPagination from "./pagination"
import HitPrice, { HitPricing, hitMinPrice } from "./price"

type ProductHit = Hit<
  {
    title: string | null
    handle: string | null
    thumbnail: string | null
  } & HitPricing
>

type StoreHitsProps = {
  hitsPerPage: number
  currencyCode: string
  regionId: string
  /** GB-N15 (spec 04 กฎข้อ 68a): แคมเปญกลุ่มที่หน้า `/store` ดึงครั้งเดียวจาก server — ไม่ส่ง = ไม่มีป้ายกลุ่ม */
  groupCampaigns?: ActiveGroupBuyCampaign[]
}

const StoreHits = ({ hitsPerPage, currencyCode, regionId, groupCampaigns }: StoreHitsProps) => {
  const { items } = useHits<ProductHit>()
  const { prices: flashPrices, absent: flashAbsent } = useHitFlashPrices(
    regionId,
    items.map((hit) => hit.objectID)
  )
  const groupsByProduct = useMemo(() => groupCampaignsByProduct(groupCampaigns ?? []), [groupCampaigns])
  // GB-N15 (กฎข้อ 68b–c): ตัดสินฝั่ง client ด้วยเวลาเดียวต่อ render — ราคาฐาน = `min_price` ที่ `HitPrice` แสดง (ช่วงราคาใช้ min)
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now()
  const groupPriceOf = (hit: ProductHit) => {
    const amount = hitMinPrice(hit, currencyCode)
    return amount === null
      ? null
      : cardGroupPrice({
          campaigns: groupsByProduct.get(hit.objectID),
          amount,
          currencyCode: indexedCurrency(currencyCode),
          flashAbsent: flashAbsent.has(hit.objectID),
          now,
        })
  }
  // catchError: InstantSearch โยน error ของ search ออกเป็น uncaught (pageerror) เมื่อไม่มีใครรับ — ที่นี่แสดง products-error แทน
  const { status, indexUiState } = useInstantSearch({ catchError: true })
  const { isSearching, hasNoResultsYet } = useSearchSettled()

  const { page, ...refinements } = indexUiState
  const currentPage = page ?? 1
  const refinementKey = JSON.stringify(refinements)

  const settled = useRef({ page: currentPage, refinementKey })

  useEffect(() => {
    if (!isSearching) {
      settled.current = { page: currentPage, refinementKey }
    }
  }, [isSearching, currentPage, refinementKey])

  const isPagingOnly =
    refinementKey === settled.current.refinementKey &&
    currentPage !== settled.current.page

  const showSkeleton = hasNoResultsYet || (isSearching && isPagingOnly)

  // CORE-15 (กฎข้อ 29): ห้าม return ก่อน `SearchPagination` — widget ที่ unmount/mount ตาม status ทำให้ InstantSearch
  // ยิง search ใหม่ทุกครั้ง → error → loading → error วนไม่จบ; search ใหม่เกิดเฉพาะเมื่อผู้ใช้เปลี่ยน query/filter/หน้า
  return (
    <>
      {status === "error" ? (
        <p
          className="py-16 text-center text-sm leading-[1.4rem] text-destructive"
          data-testid="products-error"
        >
          โหลดรายการสินค้าไม่สำเร็จ
        </p>
      ) : showSkeleton ? (
        <SkeletonProductGrid numberOfProducts={hitsPerPage} />
      ) : !items.length ? (
        <p
          className="py-16 text-center text-sm leading-[1.4rem] text-muted-foreground"
          data-testid="no-products"
        >
          ไม่พบสินค้าที่ตรงกับตัวกรองนี้
        </p>
      ) : (
        <ul
          className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8"
          data-testid="products-list"
        >
          {items.map((hit) => {
            const group = groupPriceOf(hit)
            return hit.handle ? (
              <li key={hit.objectID}>
                <LocalizedClientLink
                  href={`/products/${hit.handle}`}
                  className="group"
                >
                  <div data-testid="product-wrapper">
                    {group ? (
                      <div className="relative">
                        <CardGroupBadge group={group} />
                        <Thumbnail thumbnail={hit.thumbnail} size="full" />
                      </div>
                    ) : (
                      <Thumbnail thumbnail={hit.thumbnail} size="full" />
                    )}
                    {/* qa D-1 #148: ชื่อยาว/ราคา flash คู่ราคาขีดฆ่าบนจอแคบ → ราคาขึ้นบรรทัดใหม่ ไม่ล้นการ์ด */}
                    <div className="flex flex-wrap text-sm leading-5 mt-4 justify-between gap-x-2">
                      <p
                        className="text-sm leading-[1.4rem] text-muted-foreground min-w-0 break-words"
                        data-testid="product-title"
                      >
                        {hit.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2">
                        {group ? (
                          <CardGroupPriceView group={group} />
                        ) : (
                          <CardFlashView
                            flash={flashPrices[hit.objectID]}
                            fallback={
                              <HitPrice hit={hit} currencyCode={currencyCode} />
                            }
                          />
                        )}
                      </div>
                      {group && <CardGroupTarget group={group} />}
                    </div>
                  </div>
                </LocalizedClientLink>
              </li>
            ) : null
          })}
        </ul>
      )}
      <SearchPagination />
    </>
  )
}

const NO_PRICES: Record<string, CardFlash> = {}
const NO_IDS: ReadonlySet<string> = new Set()

type HitFlash = { prices: Record<string, CardFlash>; absent: ReadonlySet<string> }
const NO_FLASH: HitFlash = { prices: NO_PRICES, absent: NO_IDS }

const pick = (prices: Record<string, CardFlash>, productIds: string[]) =>
  Object.fromEntries(
    productIds.filter((id) => prices[id]).map((id) => [id, prices[id]])
  )

/**
 * FS-14 (spec 03 กฎข้อ 19): hit ของ search index ไม่มี variant id → หา variant id ของการ์ดในหน้าด้วย `GET /store/products`
 * หนึ่ง request ต่อชุด hit แล้วดึงราคา flash
 * FS-N1 (กฎข้อ 53): ระหว่างรอข้อมูลของชุดใหม่ การ์ดที่ยังอยู่คงราคาที่แสดงอยู่ (∩ id ของชุดปัจจุบัน) สินค้าที่เพิ่งเข้ามาแสดงราคาปกติ;
 * ข้อมูลชุดใหม่มา → ใช้ทั้งหมด — ไม่ใช้ `useCardFlashPrices` เพราะ hook นั้นไม่บอกว่า `prices` ที่คืนเป็นของชุดไหน
 * (ระหว่างรอคืนผลของ request ก่อน → สินค้าที่หลุดจากชุดก่อนได้ราคาของชุดที่เก่ากว่า)
 * GB-N15 (กฎข้อ 55f): `absent` = สินค้าที่ "ยืนยันว่าไม่มีราคาแฟลชให้ซื้อ" — ผลของชุดนี้ (variant สำเร็จ + สินค้าอยู่ในผล + action `complete`
 * + `flashPriceAbsent`) หรือระหว่างรอ: สินค้าที่ชุดก่อนยืนยันแล้ว ∩ ชุดนี้ (คงสถานะแบบเดียวกับราคา — ป้ายไม่กระพริบ)
 */
function useHitFlashPrices(regionId: string, productIds: string[]): HitFlash {
  const idsKey = productIds.join(",")
  const key = `${regionId}|${idsKey}`
  // kept = ราคา/สถานะที่การ์ดแสดงอยู่ตอนชุดเปลี่ยน; fresh = ข้อมูลของชุดนี้ (null = ยังไม่ตอบ)
  const [state, setState] = useState<{
    key: string
    kept: HitFlash
    fresh: HitFlash | null
  }>({ key, kept: NO_FLASH, fresh: null })

  if (state.key !== key) {
    const shown = state.fresh ?? state.kept
    setState({
      key,
      kept: {
        prices: pick(shown.prices, productIds),
        absent: new Set(productIds.filter((id) => shown.absent.has(id))),
      },
      fresh: null,
    })
  }

  useEffect(() => {
    // ไม่มี hit → ไม่ยิง server action เปล่า
    if (!idsKey) {
      return
    }
    let alive = true
    // FS-18 (กฎข้อ 23c): ยิงข้อมูล flash ด้วย variant ของชุดนี้เท่านั้น 1 ครั้ง; ชุดที่ถูกแทนแล้ว (alive = false) ไม่ยิง/ไม่ใช้ผล
    listVariantIdsByProduct(idsKey.split(","))
      .then(async (byProduct): Promise<HitFlash | null> => {
        if (!alive) {
          return null
        }
        // กฎข้อ 55f: ล้ม (null) → ไม่มีสินค้าใดยืนยัน; ไม่พบสินค้าของชุดนี้ → ไม่มีราคา flash (ไม่ยิง action เปล่า และไม่ค้างราคาที่คงไว้)
        if (!byProduct || !Object.keys(byProduct).length) {
          return NO_FLASH
        }
        const { data, complete } = await getActiveFlashSalesForCards(
          regionId,
          Object.values(byProduct).flat()
        )
        const prices = cardFlashPrices(data, byProduct, Date.now())
        return {
          prices,
          absent: complete
            ? new Set(
                Object.keys(byProduct).filter((id) =>
                  flashPriceAbsent({ ready: true, prices }, id)
                )
              )
            : NO_IDS,
        }
      })
      // FS-N2 (กฎข้อ 54): การเรียก action จาก browser ล้ม (เช่น Failed to fetch) = ไม่มีราคา flash เหมือน backend ล่ม
      // → ทุกการ์ดราคาปกติ ไม่คงราคาที่ยืนยันไม่ได้ และไม่ปล่อย unhandled rejection; ชุดที่ถูกแทนแล้วไม่แตะ state
      .catch(() => NO_FLASH)
      .then((fresh) => {
        if (alive && fresh) {
          setState((s) => (s.key === key ? { ...s, fresh } : s))
        }
      })
    return () => {
      alive = false
    }
  }, [regionId, idsKey, key])

  return state.key === key ? state.fresh ?? state.kept : NO_FLASH
}

export default StoreHits
