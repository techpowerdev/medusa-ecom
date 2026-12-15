import { Locator, Page, Request } from "@playwright/test"

import { deleteAllThenExpectOk, expectNoneLeft } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
  ok,
} from "./support/medusa"

// FS-N2 (spec 03 กฎข้อ 54a/54b, AC-372): `/store` ค้นใหม่ขณะ server action ข้อมูล flash ล้มฝั่ง browser (abort = `Failed to fetch`)
// → ไม่มี pageerror และการ์ดสินค้า flash แสดงราคาปกติ (ไม่คงราคา flash ที่ยืนยันไม่ได้)
// abort เฉพาะ action ของข้อมูล flash (`listVariantIdsByProduct`, `getActiveFlashSales`) — ระบุจาก action id ของ request ที่ body มี
// product/variant id ของ X ในการค้นแรก (review #835: ไม่ abort server action อื่นบน /store); action อื่นที่ยิงระหว่างค้นใหม่ผ่านไปตามปกติ
// ข้อมูล flash สร้างเองแบบ `flash-sale-fs14.spec.ts`: X อยู่ในแคมเปญ (−20%: ฿800 จาก ฿1,000), Y นอกแคมเปญ
test.use({ evidenceTarget: { feature: "flash-sale", taskId: "FS-N2" } })
test.describe.configure({ mode: "serial" })

const PRICE = 1000
// คำละตินเฉพาะของ X (ไม่มีในชื่อ Y) — ค้นแล้วได้ชุด hit ใหม่ที่มีแต่ X
const X_WORD = "Kumquatzephyr"

let admin: Headers
let run: string
let campaignId: string
let promotionId: string
let productX = ""
let variantX = ""
let handleX: string
let handleY: string
const productIds: string[] = []

const card = (page: Page, handle: string): Locator =>
  page
    .locator(`a[href="/${CC}/products/${handle}"]`)
    .getByTestId("product-wrapper")

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  const get = async (path: string) =>
    ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), path)
  const post = async (path: string, data: object) =>
    ok(
      await request.post(`${BACKEND_URL}${path}`, { headers: admin, data }),
      path
    )
  run = `${Date.now()}`

  const { sales_channels } = await get("/admin/sales-channels?limit=1")
  const { shipping_profiles } = await get(
    "/admin/shipping-profiles?type=default"
  )
  const createProduct = async (title: string, handle: string, sku: string) => {
    const { product } = await post("/admin/products", {
      title,
      handle,
      status: "published",
      shipping_profile_id: shipping_profiles[0].id,
      sales_channels: [{ id: sales_channels[0].id }],
      options: [{ title: "Size", values: ["M"] }],
      variants: [
        {
          title: "M",
          sku,
          options: { Size: "M" },
          manage_inventory: false,
          prices: [{ currency_code: "thb", amount: PRICE }],
        },
      ],
    })
    productIds.push(product.id)
    return product
  }

  handleX = `e2e-fsn2-x-${run}`
  handleY = `e2e-fsn2-y-${run}`
  const x = await createProduct(
    `E2E FSN2 ${run} ${X_WORD}`,
    handleX,
    `FSN2-X-${run}`
  )
  productX = x.id
  variantX = x.variants[0].id
  await createProduct(`E2E FSN2 ${run} Bravo`, handleY, `FSN2-Y-${run}`)

  const { campaign } = await post("/admin/campaigns", {
    name: `FS-N2 ${run}`,
    campaign_identifier: `fsn2-${run}`,
    starts_at: new Date(Date.now() - 60 * 60_000).toISOString(),
    ends_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  })
  campaignId = campaign.id
  const { promotion } = await post("/admin/promotions", {
    code: `FSN2-FLASH-${run}`,
    type: "standard",
    status: "active",
    is_automatic: true,
    campaign_id: campaignId,
    application_method: {
      type: "percentage",
      target_type: "items",
      allocation: "across",
      value: 20,
      target_rules: [
        { attribute: "items.product.id", operator: "in", values: [x.id] },
      ],
    },
  })
  promotionId = promotion.id
  await post(`/admin/flash-sales/${campaignId}/config`, {
    show_countdown: false,
    show_remaining: false,
  })
})

test.afterAll(async ({ request }) => {
  await deleteAllThenExpectOk(request, admin, [
    promotionId && `/admin/promotions/${promotionId}`,
    campaignId && `/admin/campaigns/${campaignId}`,
    ...productIds.map((id) => `/admin/products/${id}`),
  ])
  if (run) await expectNoneLeft(request, admin, run, "e2e-fsn2-")
})

test("AC-372: /store ค้นใหม่ขณะ action ข้อมูล flash ล้ม → ไม่มี pageerror, การ์ด X แสดงราคาปกติ", async ({
  page,
  step,
  evidence,
}) => {
  // ทุก pageerror ตลอด test (ไม่กรองสาเหตุ) — ต้องว่าง
  const pageErrors: string[] = []
  page.on("pageerror", (err) => pageErrors.push(err.message))

  // action id ของข้อมูล flash = header `next-action` ของ request ที่ body มี product id (listVariantIdsByProduct) หรือ variant id (getActiveFlashSales) ของ X
  const flashActions = new Set<string>()
  const isAction = (req: Request) =>
    req.method() === "POST" && !!req.headers()["next-action"]
  page.on("request", (req) => {
    const body = req.postData() ?? ""
    if (isAction(req) && (body.includes(productX) || body.includes(variantX))) {
      flashActions.add(req.headers()["next-action"])
    }
  })

  const search = page.getByTestId("store-search-input")
  const x = card(page, handleX)
  const y = card(page, handleY)

  await step("ค้น `FSN2 <run>`: เห็นการ์ด X (ราคา flash) และ Y", async () => {
    await page.goto(`/${CC}/store`)
    await search.fill(`FSN2 ${run}`)
    await expect(async () => {
      await expect(x).toHaveCount(1, { timeout: 2_000 })
      await expect(y).toHaveCount(1, { timeout: 2_000 })
    }).toPass({ intervals: [1_000, 2_000], timeout: 60_000 })
    await expect(x.getByTestId("flash-price")).toHaveText("฿800", {
      timeout: 15_000,
    })
    // ทั้งสอง action ของข้อมูล flash ถูกยิงแล้ว (variant → ราคา flash)
    expect(flashActions.size, "จำนวน action id ของข้อมูล flash").toBe(2)
  })

  const aborted: string[] = []
  const passed: string[] = []
  await step(
    "abort เฉพาะ action ข้อมูล flash แล้วค้นคำเฉพาะของ X (ชุด hit ใหม่ที่ยังมี X)",
    async () => {
      await page.route("**/*", (route) => {
        const req = route.request()
        if (!isAction(req)) {
          return route.fallback()
        }
        const id = req.headers()["next-action"]
        if (flashActions.has(id)) {
          aborted.push(id)
          return route.abort("failed")
        }
        passed.push(id)
        return route.fallback()
      })
      await search.fill(X_WORD)
      await expect(page.getByTestId("products-list")).toBeVisible({
        timeout: 15_000,
      })
      await expect(x).toHaveCount(1, { timeout: 15_000 })
      await expect(y).toHaveCount(0, { timeout: 15_000 })
    }
  )

  await step(
    "ไม่มี pageerror และการ์ด X แสดงราคาปกติ ไม่มี flash-price",
    async () => {
      // action ของชุดใหม่ถูก abort จริง (ไม่ใช่ผ่านเพราะ request ไม่เกิด) — abort เฉพาะ action ข้อมูล flash, action อื่นผ่านตามปกติ
      await expect
        .poll(() => aborted.length, {
          message: "จำนวน request ข้อมูล flash ที่ถูก abort",
        })
        .toBeGreaterThan(0)
      expect(
        aborted.every((id) => flashActions.has(id)),
        "abort เฉพาะ action ข้อมูล flash"
      ).toBe(true)
      expect(
        passed.filter((id) => flashActions.has(id)),
        "ไม่มี action ข้อมูล flash ที่หลุดไม่ถูก abort"
      ).toEqual([])
      // ให้ rejection ที่อาจตามมาได้ถูกรายงานก่อนตรวจ (develop: "Failed to fetch")
      await page.waitForTimeout(1_000)
      expect(pageErrors, "pageerror ตลอด test").toEqual([])
      await expect
        .poll(async () => ({
          flash: await x.getByTestId("flash-price").count(),
          price: await x.getByTestId("price").textContent(),
        }))
        .toEqual({ flash: 0, price: "฿1,000" })
      await evidence("01-store-action-error-regular-price")
    }
  )
})
