import { HttpTypes } from "@medusajs/types"
import { CURRENT_PATH_HEADER } from "@lib/util/login-return"
import { clearStaleCartCookie } from "@lib/util/stale-cart-cookie"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const DEFAULT_REGION = process.env.NEXT_PUBLIC_DEFAULT_REGION || "dk"

const regionMapCache = {
  regionMap: new Map<string, HttpTypes.StoreRegion>(),
  regionMapUpdated: Date.now(),
}

async function getRegionMap(cacheId: string) {
  const { regionMap, regionMapUpdated } = regionMapCache

  if (!BACKEND_URL) {
    throw new Error(
      "Middleware.ts: Error fetching regions. Did you set up regions in your Medusa Admin and define a NEXT_PUBLIC_MEDUSA_BACKEND_URL environment variable."
    )
  }

  if (
    !regionMap.keys().next().value ||
    regionMapUpdated < Date.now() - 3600 * 1000
  ) {
    // Fetch regions from Medusa. We can't use the JS client here because middleware is running on Edge and the client needs a Node environment.
    const response = await fetch(`${BACKEND_URL}/store/regions`, {
      method: "GET",
      headers: {
        "x-publishable-api-key": PUBLISHABLE_API_KEY!,
      },
      next: {
        revalidate: 3600,
        tags: [`regions-${cacheId}`],
      },
      cache: "force-cache",
    })

    if (!response.ok) {
      throw new Error(`Backend returned ${response.status}`)
    }

    const json = await response.json()

    const { regions } = json

    if (!regions?.length) {
      return new Map<string, HttpTypes.StoreRegion>()
    }

    // Create a map of country codes to regions.
    regions.forEach((region: HttpTypes.StoreRegion) => {
      region.countries?.forEach((c) => {
        regionMapCache.regionMap.set(c.iso_2 ?? "", region)
      })
    })

    regionMapCache.regionMapUpdated = Date.now()
  }

  return regionMapCache.regionMap
}

/**
 * Resolves the country code from the URL, falling back to the store default.
 * Not IP-based, so crawlers and AI agents get a stable redirect.
 */
async function getCountryCode(
  request: NextRequest,
  regionMap: Map<string, HttpTypes.StoreRegion | number>
) {
  let countryCode

  const urlCountryCode = request.nextUrl.pathname.split("/")[1]?.toLowerCase()

  if (urlCountryCode && regionMap.has(urlCountryCode)) {
    countryCode = urlCountryCode
  } else if (regionMap.has(DEFAULT_REGION)) {
    countryCode = DEFAULT_REGION
  } else if (regionMap.keys().next().value) {
    countryCode = regionMap.keys().next().value
  }

  return countryCode
}

/**
 * CORE-103 (spec 01 กฎข้อ 165a): path + query ของหน้า (ไม่รวม `_rsc` ของ client router) ให้ server component ที่ไม่ได้รับ searchParams
 * ใส่เป็น `return_to` ตอนพาไปหน้า login (ค่าจาก client ถูกเขียนทับเสมอ และผู้ใช้ตรวจด้วย `safeReturnTo` อีกชั้น)
 */
function withCurrentPath(request: NextRequest) {
  const headers = new Headers(request.headers)
  const search = new URLSearchParams(request.nextUrl.search)
  search.delete("_rsc")
  headers.set(
    CURRENT_PATH_HEADER,
    `${request.nextUrl.pathname}${search.size ? `?${search}` : ""}`
  )
  return headers
}

/**
 * SEC-3 (spec 07 กฎข้อ 31a): ข้าม middleware เฉพาะไฟล์ระดับ root ส่วนเดียว (`/robots.txt`, `/sitemap.xml`, `/llms.txt`)
 * — path อื่นที่มี `.` (เช่น `/%5Cevil.com/...`) ต้องผ่านการตรวจ segment แรก ไม่งั้นถึง `app/[countryCode]` แล้ว
 * ``redirect(`/${countryCode}/...`)`` พาออกนอก origin (open redirect)
 */
const ROOT_FILE_PATH = /^\/[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)+$/

/**
 * Middleware: เลือก region จาก URL และล้าง cookie cart ที่ค้าง (CORE-14) — onboarding ของ starter ถูกลบแล้ว (CORE-18)
 */
export async function middleware(request: NextRequest) {
  // CORE-103 (กฎข้อ 165a — review #692 nit 1): ทุกสาขาที่ส่ง request ต่อเขียนทับ `x-storefront-path` ด้วย path จริง
  if (ROOT_FILE_PATH.test(request.nextUrl.pathname)) {
    return NextResponse.next({ request: { headers: withCurrentPath(request) } })
  }

  const cacheIdCookie = request.cookies.get("_medusa_cache_id")
  const cacheId = cacheIdCookie?.value || crypto.randomUUID()

  const regionMap = await getRegionMap(cacheId)
  const countryCode = await getCountryCode(request, regionMap)

  // if the country code is available, use it, otherwise use the default region
  const country = countryCode || DEFAULT_REGION
  const firstPathSegment = request.nextUrl.pathname.split("/")[1]?.toLowerCase()
  const urlHasCountry = firstPathSegment === country.toLowerCase()

  // Serve the default region at "/" instead of redirecting, so agents and
  // crawlers get the storefront content directly from the root URL.
  if (urlHasCountry || request.nextUrl.pathname === "/") {
    const response = urlHasCountry
      ? NextResponse.next({ request: { headers: withCurrentPath(request) } })
      : NextResponse.rewrite(new URL(`/${country}`, request.url), {
          request: { headers: withCurrentPath(request) },
        })
    if (!cacheIdCookie) {
      response.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
      })
    }
    return clearStaleCartCookie(request, response)
  }

  // if the url doesn't have the country, redirect to it
  const redirectPath =
    request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname
  const queryString = request.nextUrl.search || ""
  const redirectUrl = `${request.nextUrl.origin}/${country}${redirectPath}${queryString}`

  return clearStaleCartCookie(request, NextResponse.redirect(redirectUrl, 307))
}

export const config = {
  matcher: [
    "/((?!api|buy|_next/static|_next/image|favicon.ico|images|assets|png|svg|jpg|jpeg|gif|webp).*)",
  ],
}
