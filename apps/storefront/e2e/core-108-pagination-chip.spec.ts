import { createVoucher, placeCapturedOrder, waitDelivered } from "./support/evoucher"
import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import { mockFourSearchPages } from "./support/search-mock"
import { THAI } from "./support/thai-text"

// CORE-108 (spec 01 กฎข้อ 169, AC-239/AC-240):
// (a) chip ของ deep link `Default option:Default option value` แสดงข้อความไทย `DEFAULT_OPTION_CHIP_LABEL` และยังลบได้
// (b) ctrl/cmd-click เลขหน้าของ /store เปิดแท็บใหม่ (ไม่ preventDefault) หน้าเดิมคงหน้า 1
// (c) /account/vouchers ใช้ `Pagination` ของ shadcn คง testid/href เดิม
// ลิงก์เลขหน้า (ไม่มี testid ต่อลิงก์) หาด้วย role + ชื่อภายใน `product-pagination` แบบ AC-177
test.use({
  evidenceTarget: { feature: "r56", taskId: "CORE-108" },
  viewport: { width: 1280, height: 800 },
})

// ค่าเดียวกับ `DEFAULT_OPTION_CHIP_LABEL` ใน `current-refinements.tsx` (unit `core-108-refinement-chip.test.ts` ผูกค่าคงที่)
const DEFAULT_OPTION_CHIP_LABEL = "สินค้าที่ไม่มีตัวเลือก"
const SEARCH_ROUTE = "**/store/search**"
const DEFAULT_FACET = "Default option:Default option value"

type Facet = { type: string; values?: { value: string; count: number }[] }
type SearchResult = { hits: unknown[]; metadata: unknown; facets?: Record<string, Facet> }

/** route mock แบบ AC-77 (spec 09): เติมคู่ default ลงใน facet `option_values` ของผลจริงจาก backend */
const addDefaultFacet = (body: unknown): unknown => {
  if (Array.isArray(body)) return body.map(addDefaultFacet)
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>
    if ("hits" in obj && "metadata" in obj) {
      const result = obj as SearchResult
      const options = result.facets?.option_values
      if (!options || options.type !== "value") return result
      const values = [
        ...(options.values ?? []).filter((v) => v.value !== DEFAULT_FACET),
        { value: DEFAULT_FACET, count: 1 },
      ]
      return { ...result, facets: { ...result.facets, option_values: { ...options, values } } }
    }
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, addDefaultFacet(v)]))
  }
  return body
}

test("AC-239: deep link Default option:Default option value → chip ข้อความไทย ไม่มี Default option และกดลบได้", async ({
  page,
  step,
  evidence,
}) => {
  await page.route(SEARCH_ROUTE, async (route) => {
    const response = await route.fetch()
    if (!response.ok()) return route.fulfill({ response })
    return route.fulfill({ response, json: addDefaultFacet(await response.json()) })
  })
  const chip = page.getByTestId("remove-refinement")

  await step("เปิด /th/store พร้อม refinementList option_values = คู่ default", async () => {
    const query = new URLSearchParams({
      "product[refinementList][option_values][0]": DEFAULT_FACET,
    })
    // สัญญาณแน่นอน: search แรก (ผ่าน route mock) ตอบกลับแล้ว ก่อนดู/กด chip
    const firstSearch = page.waitForResponse((r) => r.url().includes("/store/search") && r.ok())
    await page.goto(`/${CC}/store?${query.toString()}`)
    await firstSearch
    await expect(chip).toHaveCount(1)
    await expect(chip).toHaveText(DEFAULT_OPTION_CHIP_LABEL)
    await expect(chip).toHaveText(THAI)
    await expect(chip).not.toContainText("Default option")
    await evidence("01-default-option-chip")
  })

  await step("กด chip ครั้งเดียว → chip หาย, URL ไม่มี option_values และไม่กลับมาหลัง URL อัปเดต", async () => {
    await chip.click()
    await expect(chip).toHaveCount(0)
    // routing ของ InstantSearch เขียน URL หลัง writeDelay (400ms)
    await expect(page).not.toHaveURL(/option_values/)
    await page.waitForTimeout(1_000)
    await expect(chip).toHaveCount(0)
    expect(page.url()).not.toMatch(/option_values/)
  })
})

test("AC-240: /store ctrl/cmd-click ลิงก์หน้า 2 → เปิดหน้าใหม่ที่หน้า 2 และหน้าเดิมยังอยู่หน้า 1", async ({
  page,
  context,
  step,
}) => {
  await mockFourSearchPages(page)
  const pagination = page.getByTestId("product-pagination")

  await step("หน้า 1 ของ /store มีแบ่งหน้า", async () => {
    await page.goto(`/${CC}/store`)
    await expect(pagination).toBeVisible()
    await expect(pagination.getByRole("link", { name: "หน้า 1", exact: true })).toHaveAttribute(
      "aria-current",
      "page"
    )
  })

  await step("ctrl/cmd-click หน้า 2 → หน้าใหม่มีพารามิเตอร์หน้า 2, หน้าเดิมยังหน้า 1", async () => {
    const urlBefore = page.url()
    const [popup] = await Promise.all([
      context.waitForEvent("page"),
      pagination.getByRole("link", { name: "หน้า 2", exact: true }).click({ modifiers: ["ControlOrMeta"] }),
    ])
    // แท็บใหม่เริ่มที่ about:blank แล้วนำทางไป href ของลิงก์
    await popup.waitForURL(/page(%5D|\])=2/)
    await popup.close()
    expect(page.url()).toBe(urlBefore)
    await expect(pagination.getByRole("link", { name: "หน้า 1", exact: true })).toHaveAttribute(
      "aria-current",
      "page"
    )
    await expect(pagination.locator('[aria-current="page"]')).toHaveCount(1)
  })
})

test("AC-240: /account/vouchers (> 20 ใบ) แบ่งหน้าด้วย Pagination ของ shadcn คง testid/href และข้อความไทย", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const voucher = await createVoucher(request, admin, 25)
  const customer = await createCustomer(request, pk)
  const order = await placeCapturedOrder(request, admin, pk, customer, voucher.variantId, 25)
  await waitDelivered(request, admin, order, 25)
  const vouchersUrl = `/${CC}/account/vouchers`
  const nav = page.getByTestId("vouchers-pagination")
  const next = page.getByTestId("vouchers-next")

  await step("หน้า 1: nav data-slot=pagination, vouchers-next เป็น PaginationLink ไม่มี underline ข้อความไทย", async () => {
    await signInAs(context, baseURL!, customer)
    await page.goto(vouchersUrl)
    await expect(nav).toHaveAttribute("data-slot", "pagination")
    await expect(next).toHaveAttribute("data-slot", "pagination-link")
    await expect(next).toHaveAttribute("href", "?page=2")
    await expect(next).not.toHaveClass(/(^|\s)underline(\s|$)/)
    await expect(next).toHaveText(THAI)
    await expect(next.locator("svg")).toHaveCount(1)
    await expect(nav.locator('[aria-current="page"]')).toHaveText(/หน้า 1/)
    await expect(page.getByTestId("vouchers-prev")).toHaveCount(0)
    await nav.scrollIntoViewIfNeeded()
    await evidence("02-vouchers-pagination-page-1")
  })

  await step("กด vouchers-next → ?page=2 มี vouchers-prev แบบเดียวกัน", async () => {
    await next.click()
    await expect(page).toHaveURL(new RegExp(`${vouchersUrl}\\?page=2$`))
    const prev = page.getByTestId("vouchers-prev")
    await expect(prev).toHaveAttribute("data-slot", "pagination-link")
    await expect(prev).toHaveAttribute("href", "?page=1")
    await expect(prev).not.toHaveClass(/(^|\s)underline(\s|$)/)
    await expect(prev).toHaveText(THAI)
    await expect(nav.locator('[aria-current="page"]')).toHaveText(/หน้า 2/)
    await expect(next).toHaveCount(0)
  })

  // CORE-N1 (spec 01 กฎข้อ 182, AC-482): ?page= มหาศาล → offset เกินที่ route evouchers รับ (400) → หน้า error ก่อนถึง redirect
  // หลังแก้: จำกัดที่ MAX_PAGE แล้ว redirect หน้าสุดท้ายตามกฎข้อ 181/126 (vouchers 25 ใบ = 2 หน้า, orders 1 ใบ = หน้าเดียว ไม่มี page)
  const hugePage = "99999999999999999999"
  await step("?page= มหาศาลของ vouchers → หน้าสุดท้าย (2) ไม่ใช่หน้า error", async () => {
    const response = await page.goto(`${vouchersUrl}?page=${hugePage}`)
    expect(response, "ได้ response ของ document").not.toBeNull()
    expect(response!.status(), "status ของ document < 500").toBeLessThan(500)
    await expect(page).toHaveURL(new RegExp(`${vouchersUrl}\\?page=2$`))
    await expect(page.getByTestId("vouchers-page-wrapper")).toBeVisible()
    await expect(nav.locator('[aria-current="page"]')).toHaveText(/หน้า 2/)
  })

  await step("?page= มหาศาลของ orders → หน้าเดียว (URL ไม่มี page) ไม่ใช่หน้า error", async () => {
    const ordersUrl = `/${CC}/account/orders`
    const response = await page.goto(`${ordersUrl}?page=${hugePage}`)
    expect(response, "ได้ response ของ document").not.toBeNull()
    expect(response!.status(), "status ของ document < 500").toBeLessThan(500)
    await expect(page).toHaveURL(new RegExp(`${ordersUrl}$`))
    await expect(page.getByTestId("orders-page-wrapper")).toBeVisible()
    await expect(page.getByTestId("order-card")).toHaveCount(1)
  })

  // CORE-N7 (spec 01 กฎข้อ 188, AC-495 (2)): ?page= ผิดรูป → redirect URL ที่ไม่มี page (เดิม URL คงค่าเดิม) เนื้อหาเป็นหน้า 1
  for (const bad of ["abc", "0"]) {
    await step(`?page=${bad} ของ vouchers → URL ไม่มี page และเห็นหน้า 1`, async () => {
      const response = await page.goto(`${vouchersUrl}?page=${bad}`)
      expect(response, "ได้ response ของ document").not.toBeNull()
      expect(response!.status(), "status ของ document < 500").toBeLessThan(500)
      await expect(page).toHaveURL(new RegExp(`${vouchersUrl}$`))
      await expect(nav.locator('[aria-current="page"]')).toHaveText(/หน้า 1/)
    })

    await step(`?page=${bad} ของ orders → URL ไม่มี page และเห็นหน้า 1`, async () => {
      const ordersUrl = `/${CC}/account/orders`
      const response = await page.goto(`${ordersUrl}?page=${bad}`)
      expect(response, "ได้ response ของ document").not.toBeNull()
      expect(response!.status(), "status ของ document < 500").toBeLessThan(500)
      await expect(page).toHaveURL(new RegExp(`${ordersUrl}$`))
      await expect(page.getByTestId("orders-page-wrapper")).toBeVisible()
      await expect(page.getByTestId("order-card")).toHaveCount(1)
    })
  }

  await step("?page=1 ไม่ถูก redirect (ลิงก์ \"1\" ของ Pagination) — URL คงเดิม", async () => {
    await page.goto(`${vouchersUrl}?page=1`)
    await expect(page.getByTestId("vouchers-page-wrapper")).toBeVisible()
    expect(page.url()).toMatch(new RegExp(`${vouchersUrl}\\?page=1$`))
    await expect(nav.locator('[aria-current="page"]')).toHaveText(/หน้า 1/)
  })

  // CORE-N9 (spec 01 กฎข้อ 189a, AC-507 (2)): orders ?page=1 ไม่ redirect และ ?page= ผิดรูปคง query อื่น
  await step("?page=1 ของ orders ไม่ถูก redirect — URL คงเดิม", async () => {
    const ordersUrl = `/${CC}/account/orders`
    await page.goto(`${ordersUrl}?page=1`)
    await expect(page.getByTestId("orders-page-wrapper")).toBeVisible()
    await expect(page.getByTestId("order-card")).toHaveCount(1)
    expect(page.url()).toMatch(new RegExp(`${ordersUrl}\\?page=1$`))
  })

  await step("?page=abc&x=1 ของ vouchers → URL ปลายทางมี x=1 ไม่มี page และเห็นหน้า 1", async () => {
    const response = await page.goto(`${vouchersUrl}?page=abc&x=1`)
    expect(response, "ได้ response ของ document").not.toBeNull()
    expect(response!.status(), "status ของ document < 500").toBeLessThan(500)
    await expect(page).toHaveURL(new RegExp(`${vouchersUrl}\\?x=1$`))
    const url = new URL(page.url())
    expect(url.searchParams.get("x")).toBe("1")
    expect(url.searchParams.has("page")).toBe(false)
    await expect(nav.locator('[aria-current="page"]')).toHaveText(/หน้า 1/)
  })
})
