import { APIResponse, Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk, expectNoneLeft } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  Headers,
  adminHeaders,
} from "./support/medusa"
import { thaiRunWord } from "./support/search-word"

// FS-14 (spec 03 กฎข้อ 19, AC-20): ราคา flash บนการ์ดของ `/store` (search hit), `/search` และ rail หน้าแรก
// สินค้า X อยู่ในแคมเปญ (−20%: ฿800 จาก ฿1,000), สินค้า Y อยู่ collection เดียวกันแต่นอกแคมเปญ
// หาการ์ดจาก href ของลิงก์สินค้า + data-testid (ADR-014); FS-18 (กฎข้อ 23b): afterAll ลบข้อมูลที่สร้างทั้งหมดแล้วยืนยันว่าไม่เหลือ
test.use({ evidenceTarget: { feature: "flash-sale", taskId: "FS-14" } })
test.describe.configure({ mode: "serial" })

const PRICE = 1000

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- payload ของ admin API ใน e2e
const ok = async (res: APIResponse, what: string): Promise<any> => {
  expect(res.status(), `${what}: ${await res.text()}`).toBe(200)
  return res.json()
}

let admin: Headers
let run: string
let campaignId: string
let promotionId: string
let titleX: string
// CORE-75 (spec 01 กฎข้อ 133): ค้นหาแบบ word_similarity — คำเฉพาะของ Y เป็นอักษรไทยล้วน (ไม่มีตัวเลขของ run ที่ X มีด้วย)
let tagY: string
let handleX: string
let handleY: string
let collectionHandle: string
let collectionId: string
const productIds: string[] = []
const variantIds: Record<string, string> = {}
// FS-17 (spec 03 กฎข้อ 22, AC-24): เวลาที่สร้างข้อมูลเสร็จ — หน้าแรกต้องแสดงภายใน 90 วินาทีนับจากนี้
let createdAt = 0
const FRESH_WITHIN_MS = 90_000

const card = (page: Page, handle: string): Locator =>
  page
    .locator(`a[href="/${CC}/products/${handle}"]`)
    .getByTestId("product-wrapper")

async function expectFlashOnXOnly(page: Page) {
  const x = card(page, handleX)
  const y = card(page, handleY)
  await expect(x.getByTestId("flash-price")).toHaveText("฿800", {
    timeout: 15_000,
  })
  await expect(x.getByTestId("flash-original-price")).toHaveText("฿1,000")
  await expect(x.getByTestId("flash-original-price")).toHaveCSS(
    "text-decoration-line",
    "line-through"
  )
  await expect(y.getByTestId("price")).toHaveText("฿1,000")
  await expect(y.getByTestId("flash-price")).toHaveCount(0)
  await expect(y.getByTestId("flash-original-price")).toHaveCount(0)
}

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

  // FS-17 (AC-24): ให้หน้าแรกถูก render/cache ก่อนสร้างข้อมูล — พิสูจน์ว่าข้อมูลใหม่ขึ้นด้วย revalidate ไม่ใช่เพราะเพิ่ง render ครั้งแรก
  expect((await request.get(`/${CC}`)).ok(), "warm หน้าแรก").toBe(true)

  const { sales_channels } = await get("/admin/sales-channels?limit=1")
  const { shipping_profiles } = await get(
    "/admin/shipping-profiles?type=default"
  )
  const { collection } = await post("/admin/collections", {
    title: `FS-14 ${run}`,
    handle: `e2e-fs14-${run}`,
  })
  collectionHandle = collection.handle
  collectionId = collection.id

  const createProduct = async (title: string, handle: string, sku: string) => {
    const { product } = await post("/admin/products", {
      title,
      handle,
      status: "published",
      collection_id: collection.id,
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
    variantIds[handle] = product.variants[0].id
    return product
  }

  // ชื่อ X เป็นส่วนหนึ่งของชื่อ Y → ค้นด้วยชื่อ X แล้วเห็นทั้งสองการ์ด
  // ชื่อยาว ~27 ตัวอักษร (มีตัวเลขยาวที่ตัดคำไม่ได้) เพื่อตรวจ layout ราคาบนการ์ดที่ 375px (qa D-1 #148)
  titleX = `E2E FS14 Rail ${run}`
  handleX = `e2e-fs14-x-${run}`
  handleY = `e2e-fs14-y-${run}`
  const x = await createProduct(titleX, handleX, `FS14-X-${run}`)
  // CORE-86 (spec 01 กฎข้อ 142): อักษรไม่ซ้ำกับคำของ core-75 — ไม่ชนกันเมื่อรันหลาย worker
  tagY = thaiRunWord("fs14", run)
  await createProduct(`${titleX} ราคาปกติ ${tagY}`, handleY, `FS14-Y-${run}`)

  const { campaign } = await post("/admin/campaigns", {
    name: `FS-14 ${run}`,
    campaign_identifier: `fs14-${run}`,
    starts_at: new Date(Date.now() - 60 * 60_000).toISOString(),
    ends_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  })
  campaignId = campaign.id
  const { promotion } = await post("/admin/promotions", {
    code: `FS14-FLASH-${run}`,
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
    show_countdown: true,
    show_remaining: false,
  })
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // FS-17 (AC-24) + FS-18 (กฎข้อ 23b): ลบทุกอย่างที่ suite สร้าง (ไม่ให้ rail/collection ค้างบนหน้าแรกและ footer ของ run ถัดไป)
  await deleteAllThenExpectOk(request, admin, [
    promotionId && `/admin/promotions/${promotionId}`,
    campaignId && `/admin/campaigns/${campaignId}`,
    ...productIds.map((id) => `/admin/products/${id}`),
    collectionId && `/admin/collections/${collectionId}`,
  ])
  if (run) await expectNoneLeft(request, admin, run, "e2e-fs14-")
})

test("AC-20: /store (search hit) การ์ด X แสดงราคา flash, การ์ด Y ไม่แสดง", async ({
  page,
  step,
  evidence,
}) => {
  await step(
    "ค้นชื่อ X ในหน้า /store (index อัปเดตตาม event สร้างสินค้า → รอจนเห็นทั้งสองการ์ด)",
    async () => {
      await page.goto(`/${CC}/store`)
      await page.getByTestId("store-search-input").fill(titleX)
      await expect(async () => {
        await expect(card(page, handleX)).toHaveCount(1, { timeout: 2_000 })
        await expect(card(page, handleY)).toHaveCount(1, { timeout: 2_000 })
      }).toPass({ intervals: [1_000, 2_000], timeout: 60_000 })
    }
  )

  await step("การ์ด X: ฿800 + ฿1,000 ขีดฆ่า; การ์ด Y: ราคาปกติ", async () => {
    await expectFlashOnXOnly(page)
    await evidence("01-store-hits-flash-price")
  })
})

test("AC-20: /search?q=<ชื่อ X> การ์ด X แสดงราคา flash, การ์ด Y ไม่แสดง", async ({
  page,
  step,
  evidence,
}) => {
  await step("เปิดผลค้นหา", async () => {
    await page.goto(`/${CC}/search?q=${encodeURIComponent(titleX)}`)
    await expect(card(page, handleX)).toHaveCount(1)
    await expect(card(page, handleY)).toHaveCount(1)
    await expectFlashOnXOnly(page)
    await evidence("02-search-flash-price")
  })
})

// qa D-1 (#148): ที่ 375×812 ราคา flash + ราคาขีดฆ่าต้องอยู่ในกรอบการ์ด (เดิมล้นทับการ์ดข้างๆ) — ครอบ /store, /search และ PLP ของ FS-13
test("AC-20: 375×812 ราคา flash อยู่ในกรอบการ์ดบน /store, /search และ PLP", async ({
  page,
  step,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })

  const expectPricesInsideCard = async () => {
    const x = card(page, handleX)
    await expect(x.getByTestId("flash-original-price")).toBeVisible({
      timeout: 15_000,
    })
    // FS-N1 (spec 03 กฎข้อ 53a): วัดการ์ดและราคาในจังหวะเดียวกันและวัดซ้ำจนผ่าน — ผลค้นหาของ /store render ใหม่/สลับตำแหน่งการ์ดได้
    // ระหว่างวัด และ evaluate resolve locator ใหม่ทุกครั้ง: ไม่มี element ณ จังหวะวัด = ผลวัดที่ไม่ผ่าน (retry) ไม่ใช่ TypeError
    await expect
      .poll(
        () =>
          x.evaluate((el) => {
            const c = el.getBoundingClientRect()
            return ["flash-price", "flash-original-price"].flatMap((id) => {
              const price = el.querySelector(`[data-testid="${id}"]`)
              if (!price) {
                return [`ไม่พบ ${id} ในการ์ด`]
              }
              const b = price.getBoundingClientRect()
              return b.left < c.left - 0.5 || b.right > c.right + 0.5
                ? [
                    `${id} [${b.left}-${b.right}] นอกการ์ด [${c.left}-${c.right}]`,
                  ]
                : []
            })
          }),
        { timeout: 15_000 }
      )
      .toEqual([])
  }

  await step("/store", async () => {
    await page.goto(`/${CC}/store`)
    await page.getByTestId("store-search-input").fill(titleX)
    await expect(card(page, handleX)).toHaveCount(1, { timeout: 30_000 })
    await expect(card(page, handleY)).toHaveCount(1, { timeout: 30_000 })
    await expectPricesInsideCard()
  })

  await step("/search", async () => {
    await page.goto(`/${CC}/search?q=${encodeURIComponent(titleX)}`)
    await expectPricesInsideCard()
  })

  await step("PLP collection (การ์ดของ FS-13)", async () => {
    await page.goto(`/${CC}/collections/${collectionHandle}`)
    await expectPricesInsideCard()
  })
})

// FS-17 (spec 03 กฎข้อ 22, AC-24): fetch ของ collection/สินค้าตั้ง revalidate 60 วินาที → บน `next build && next start`
// rail ของ collection ที่ test สร้างหลัง storefront เริ่มทำงานต้องขึ้นหน้าแรกภายใน 90 วินาทีนับจากสร้างข้อมูล (reload ซ้ำ)
test("AC-20: rail หน้าแรก การ์ด X แสดงราคา flash, การ์ด Y ไม่แสดง", async ({
  page,
  step,
  evidence,
}) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)

  await step(
    "เปิดหน้าแรกซ้ำจนเห็น rail ของ collection ใหม่ (≤ 90 วินาทีนับจากสร้างข้อมูล)",
    async () => {
      await expect(async () => {
        await page.goto(`/${CC}`)
        await expect(card(page, handleX)).toHaveCount(1, { timeout: 2_000 })
      }).toPass({
        intervals: [2_000],
        timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 5_000),
      })
      await expect(
        page
          .getByTestId("product-rail-view-all")
          .and(page.locator(`a[href="/${CC}/collections/${collectionHandle}"]`))
      ).toHaveCount(1)
    }
  )

  await step("การ์ด X: ฿800 + ฿1,000 ขีดฆ่า; การ์ด Y: ราคาปกติ", async () => {
    await card(page, handleX).scrollIntoViewIfNeeded()
    await expectFlashOnXOnly(page)
    await evidence("03-home-rail-flash-price")
  })
})

// FS-18 (spec 03 กฎข้อ 23c, AC-25; qa #148 O-3): /store ค้นแล้วไม่พบ แล้วค้นคำใหม่ — ข้อมูล flash (server action `getActiveFlashSales`
// ที่ body มี variant id) ต้องยิงด้วยชุด variant ของผลค้นล่าสุดเท่านั้น และครั้งเดียว (เดิมยิงชุดเก่าเกินมา 1 ครั้ง)
test("AC-25: /store ค้นใหม่ → ข้อมูล flash ยิงด้วย variant ของผลค้นล่าสุดเท่านั้น 1 ครั้ง", async ({
  page,
  step,
}) => {
  const flashBodies: string[] = []
  page.on("request", (req) => {
    const body = req.postData() ?? ""
    if (
      req.method() === "POST" &&
      req.headers()["next-action"] &&
      body.includes("variant_")
    ) {
      flashBodies.push(body)
    }
  })
  const search = page.getByTestId("store-search-input")
  const vx = variantIds[handleX]
  const vy = variantIds[handleY]

  await step(
    "ค้น X: เห็นการ์ด X พร้อมราคา flash (ชุด variant ของ X และ Y)",
    async () => {
      await page.goto(`/${CC}/store`)
      await search.fill(titleX)
      await expect(async () => {
        await expect(card(page, handleX)).toHaveCount(1, { timeout: 2_000 })
        await expect(card(page, handleY)).toHaveCount(1, { timeout: 2_000 })
      }).toPass({ intervals: [1_000, 2_000], timeout: 60_000 })
      await expect(card(page, handleX).getByTestId("flash-price")).toHaveText(
        "฿800",
        { timeout: 15_000 }
      )
    }
  )

  let before = 0
  await step("ค้นคำที่ไม่พบสินค้า: แสดง no-products", async () => {
    // ไม่มี trigram ร่วมกับสินค้าใดเลย (CORE-75: เดิมใช้ run ซึ่งชื่อ X/Y มีด้วย → ผลใกล้เคียงหลุดมา)
    await search.fill("zzzz-no-such-product-fs14")
    await expect(page.getByTestId("no-products")).toBeVisible({
      timeout: 15_000,
    })
    before = flashBodies.length
  })

  await step(
    "ค้น Y (ไม่ตรง X): ข้อมูล flash ยิง 1 ครั้งด้วย variant ของ Y เท่านั้น",
    async () => {
      await search.fill(`ราคาปกติ ${tagY}`)
      await expect(card(page, handleY)).toHaveCount(1, { timeout: 15_000 })
      await expect(card(page, handleX)).toHaveCount(0)
      // รอ request ที่อาจตามมา (ชุด variant ของ Y ต้องตามหลัง listVariantIdsByProduct)
      await expect.poll(() => flashBodies.length - before).toBeGreaterThan(0)
      await page.waitForTimeout(3_000)
      const after = flashBodies.slice(before)
      expect(after, "จำนวน request ข้อมูล flash หลังค้นใหม่").toHaveLength(1)
      expect(after[0]).toContain(vy)
      expect(after[0]).not.toContain(vx)
    }
  )
})
