"use client"

import type { Hit } from "instantsearch.js"
import { useEffect, useRef, useState } from "react"
import { useHits, useInstantSearch } from "react-instantsearch"

import { getActiveFlashSales } from "@lib/data/flash-sales"
import { listVariantIdsByProduct } from "@lib/data/products"
import useSearchSettled from "@lib/hooks/use-search-settled"
import { type CardFlash, cardFlashPrices } from "@lib/util/flash-sale"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { CardFlashView } from "@modules/products/components/flash-sale"
import Thumbnail from "@modules/products/components/thumbnail"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import SearchPagination from "./pagination"
import HitPrice, { HitPricing } from "./price"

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
}

const StoreHits = ({ hitsPerPage, currencyCode, regionId }: StoreHitsProps) => {
  const { items } = useHits<ProductHit>()
  const flashPrices = useHitFlashPrices(
    regionId,
    items.map((hit) => hit.objectID)
  )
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
          {items.map((hit) =>
            hit.handle ? (
              <li key={hit.objectID}>
                <LocalizedClientLink
                  href={`/products/${hit.handle}`}
                  className="group"
                >
                  <div data-testid="product-wrapper">
                    <Thumbnail thumbnail={hit.thumbnail} size="full" />
                    {/* qa D-1 #148: ชื่อยาว/ราคา flash คู่ราคาขีดฆ่าบนจอแคบ → ราคาขึ้นบรรทัดใหม่ ไม่ล้นการ์ด */}
                    <div className="flex flex-wrap text-sm leading-5 mt-4 justify-between gap-x-2">
                      <p
                        className="text-sm leading-[1.4rem] text-muted-foreground min-w-0 break-words"
                        data-testid="product-title"
                      >
                        {hit.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2">
                        <CardFlashView
                          flash={flashPrices[hit.objectID]}
                          fallback={
                            <HitPrice hit={hit} currencyCode={currencyCode} />
                          }
                        />
                      </div>
                    </div>
                  </div>
                </LocalizedClientLink>
              </li>
            ) : null
          )}
        </ul>
      )}
      <SearchPagination />
    </>
  )
}

const NO_PRICES: Record<string, CardFlash> = {}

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
 */
function useHitFlashPrices(regionId: string, productIds: string[]) {
  const idsKey = productIds.join(",")
  const key = `${regionId}|${idsKey}`
  // kept = ราคาที่การ์ดแสดงอยู่ตอนชุดเปลี่ยน; fresh = ข้อมูลของชุดนี้ (null = ยังไม่ตอบ)
  const [state, setState] = useState<{
    key: string
    kept: Record<string, CardFlash>
    fresh: Record<string, CardFlash> | null
  }>({ key, kept: NO_PRICES, fresh: null })

  if (state.key !== key) {
    setState({
      key,
      kept: pick(state.fresh ?? state.kept, productIds),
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
      .then(async (byProduct) => {
        if (!alive) {
          return null
        }
        // ไม่พบสินค้าของชุดนี้ → รู้แล้วว่าไม่มีราคา flash (ไม่ยิง action เปล่า และไม่ค้างราคาที่คงไว้)
        return Object.keys(byProduct).length
          ? cardFlashPrices(
              await getActiveFlashSales(
                regionId,
                Object.values(byProduct).flat()
              ),
              byProduct,
              Date.now()
            )
          : NO_PRICES
      })
      // FS-N2 (กฎข้อ 54): การเรียก action จาก browser ล้ม (เช่น Failed to fetch) = ไม่มีราคา flash เหมือน backend ล่ม
      // → ทุกการ์ดราคาปกติ ไม่คงราคาที่ยืนยันไม่ได้ และไม่ปล่อย unhandled rejection; ชุดที่ถูกแทนแล้วไม่แตะ state
      .catch(() => NO_PRICES)
      .then((fresh) => {
        if (alive && fresh) {
          setState((s) => (s.key === key ? { ...s, fresh } : s))
        }
      })
    return () => {
      alive = false
    }
  }, [regionId, idsKey, key])

  return state.key === key ? state.fresh ?? state.kept : NO_PRICES
}

export default StoreHits
