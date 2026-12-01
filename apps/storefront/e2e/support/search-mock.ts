import type { Page } from "@playwright/test"

// CORE-92/CORE-98 (spec 01 AC-189, AC-195): ให้ InstantSearch ของ /store เห็นสินค้า 40 ชิ้น (หน้าละ 12 → 4 หน้า)
// โดยไม่ต้อง seed สินค้าเพิ่ม — แก้แค่ `metadata.count` ของผลจริงจาก backend

export const SEARCH_ROUTE = "**/store/search**"

type SearchResult = { hits: unknown[]; metadata: { count?: number } }

export const inflateCount = (body: unknown): unknown => {
  if (Array.isArray(body)) return body.map(inflateCount)
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>
    if ("hits" in obj && "metadata" in obj) {
      const result = obj as SearchResult
      return { ...result, metadata: { ...result.metadata, count: 40 } }
    }
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, inflateCount(v)])
    )
  }
  return body
}

/** route mock ของ search: ส่งต่อไป backend จริงแล้วขยาย `metadata.count` (response ไม่ ok ส่งต่อตามเดิม) */
export const mockFourSearchPages = (page: Page) =>
  page.route(SEARCH_ROUTE, async (route) => {
    const response = await route.fetch()
    if (!response.ok()) return route.fulfill({ response })
    return route.fulfill({
      response,
      json: inflateCount(await response.json()),
    })
  })
