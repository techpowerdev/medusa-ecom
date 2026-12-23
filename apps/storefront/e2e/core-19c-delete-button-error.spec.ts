import type { APIRequestContext, BrowserContext, Locator, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { SIGN_IN_AGAIN_MESSAGE } from "../src/lib/util/error-message"
import { THAI } from "./support/thai-text"

// CORE-19c: spec 01 AC-100 (กฎข้อ 64) — หา element ด้วย data-testid เท่านั้น
// ข้อมูลตั้งต้นจาก seed (CORE-2): region Thailand, t-shirt (มีหลาย variant)
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-19c" } })

const PRODUCT = "t-shirt"

/** ลูกค้าใหม่ที่ล็อกอินแล้วและมี cart 2 line (qty 1, 1) — คืน headers + cart id ไว้ตรวจผลทาง backend */
async function customerWithTwoLines(request: APIRequestContext, context: BrowserContext, baseURL: string) {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const { regions } = await (await request.get(`${BACKEND_URL}/store/regions`, { headers })).json()
  const region = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((c) => c.iso_2 === CC))
  const created = await request.post(`${BACKEND_URL}/store/carts`, { headers, data: { region_id: region.id } })
  expect(created.status(), "create cart").toBe(200)
  const cartId: string = (await created.json()).cart.id
  const products = await request.get(`${BACKEND_URL}/store/products?handle=${PRODUCT}&fields=id,*variants`, { headers })
  const [product] = (await products.json()).products
  expect(product.variants.length, "seed t-shirt มีอย่างน้อย 2 variant").toBeGreaterThanOrEqual(2)
  for (const variant of product.variants.slice(0, 2)) {
    const res = await request.post(`${BACKEND_URL}/store/carts/${cartId}/line-items`, {
      headers,
      data: { variant_id: variant.id, quantity: 1 },
    })
    expect(res.status(), "add line item").toBe(200)
  }
  await signInAs(context, baseURL, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { headers, cartId }
}

const backendLineCount = async (request: APIRequestContext, cartId: string, headers: Record<string, string>) =>
  ((await (await request.get(`${BACKEND_URL}/store/carts/${cartId}`, { headers })).json()).cart.items ?? []).length

/**
 * "(2)" ของ nav-cart-link มาจาก SSR — ไม่ได้ยืนยันว่า CartDropdown hydrate แล้ว: hover ก่อน hydrate แผงไม่เปิด (onMouseEnter ยังไม่ผูก)
 * และ hover ซ้ำที่จุดเดิมไม่ยิง mouseenter ใหม่ → เลื่อนเมาส์ออกแล้ว hover ใหม่จนแผงเปิด (review #1015 — flaky ตอน cold start)
 */
const openDropdown = async (page: Page) => {
  const dropdown = page.getByTestId("nav-cart-dropdown")
  await expect(async () => {
    await page.mouse.move(0, 0)
    await page.getByTestId("nav-cart-link").hover()
    await expect(dropdown).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 15_000 })
  await expect(dropdown.getByTestId("cart-item")).toHaveCount(2)
  return dropdown
}

/**
 * การลบ line เป็น server action (POST ไปที่หน้าเดิมพร้อม header `next-action`) ซึ่งเรียก `DELETE` ทาง backend ฝั่ง server
 * browser จึง mock ได้ที่ request ของ action นั้น: ตอบ 500 ครั้งเดียว (เปิด route หลังหน้าโหลด cart เสร็จ ก่อนกดลบ)
 */
async function failNextServerAction(page: Page) {
  let failed = 0
  await page.route("**/*", async (route) => {
    const req = route.request()
    if (failed === 0 && req.method() === "POST" && req.headers()["next-action"] !== undefined) {
      failed++
      await route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" })
      return
    }
    await route.fallback()
  })
  return () => failed
}

async function expectRemoveFailedVisibly(scope: Locator) {
  const error = scope.getByTestId("cart-item-remove-error")
  await expect(error).toBeVisible({ timeout: 5000 })
  expect((await error.textContent()) ?? "").toMatch(THAI)
  await expect(scope.getByTestId("cart-item-remove-spinner")).toHaveCount(0, { timeout: 5000 })
}

type Box = { x: number; y: number; width: number; height: number }
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/**
 * qa #142 D-2: ข้อความ error อ่านได้ — สูงไม่เกิน 2 บรรทัด, ไม่ทับปุ่ม/element อื่นใน line, หน้าไม่เลื่อนแนวนอน
 * (ก่อนแก้ในหน้า cart ข้อความถูกบีบใน cell `w-28` กว้าง 29px ตัดเป็น 9 บรรทัด)
 */
async function expectReadableError(page: Page, scope: Locator, neighbours: string[]) {
  const error = scope.getByTestId("cart-item-remove-error")
  const box = (await error.boundingBox())!
  const lineHeight = await error.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight))
  expect(box.height, `ความสูง error (line-height ${lineHeight}px)`).toBeLessThanOrEqual(lineHeight * 2 + 1)
  for (const id of neighbours) {
    const el = scope.getByTestId(id)
    // SFUI-16c (spec 09 กฎ 49): product-select-button เป็น trigger ของ Select (shadcn) — วัด trigger ตรงๆ
    const other = (await el.boundingBox())!
    expect(overlaps(box, other), `error ทับ ${id}`).toBe(false)
  }
  const viewport = page.viewportSize()!.width
  expect(box.x + box.width, "error อยู่ในจอ").toBeLessThanOrEqual(viewport)
  expect(await page.evaluate(() => document.documentElement.scrollWidth), "หน้าไม่เลื่อนแนวนอน").toBeLessThanOrEqual(viewport)
}

test("AC-100: ทุก line ใน cart dropdown (บน /th/cart) มี cart-item-remove-button และ line ในหน้า cart มี product-delete-button", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  await customerWithTwoLines(request, context, baseURL!)
  await page.goto(`/${CC}/cart`)
  await expect(page.getByTestId("product-row")).toHaveCount(2)
  for (const row of await page.getByTestId("product-row").all()) {
    await expect(row.getByTestId("product-delete-button")).toHaveCount(1)
  }
  const dropdown = await openDropdown(page)
  for (const item of await dropdown.getByTestId("cart-item").all()) {
    await expect(item.getByTestId("cart-item-remove-button")).toHaveCount(1)
  }
})

// SFUI-N1 (spec 09 กฎ 115c, AC-488): ปุ่มลบแบบไอคอนในหน้า /cart มีชื่อสินค้าของแถวใน aria-label (ไม่ใช่ข้อความ fallback เดียวกันทุกแถว)
for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test(`AC-488: product-delete-button ใน /th/cart มี aria-label ที่มี product_title ของแถว (${viewport.width}px)`, async ({
    page,
    context,
    request,
    baseURL,
    evidence,
  }) => {
    await page.setViewportSize(viewport)
    const { headers, cartId } = await customerWithTwoLines(request, context, baseURL!)
    const items: { id: string; product_title: string }[] = (await (await request.get(`${BACKEND_URL}/store/carts/${cartId}`, { headers })).json()).cart.items
    const titles = items.map((i) => i.product_title)
    expect(titles.every(Boolean), "line มี product_title").toBe(true)
    await page.goto(`/${CC}/cart`)
    const rows = page.getByTestId("product-row")
    await expect(rows).toHaveCount(2)
    for (const row of await rows.all()) {
      const button = row.getByTestId("product-delete-button")
      const label = (await button.getAttribute("aria-label")) ?? ""
      expect(label, "ไม่ใช่ข้อความ fallback").not.toBe("ลบสินค้าออกจากตะกร้า")
      expect(label).toMatch(THAI)
      const title = titles.find((t) => label === `ลบ ${t} ออกจากตะกร้า`)
      expect(title, `aria-label ของแถวมี product_title (${label})`).toBeDefined()
      await expect(row).toContainText(title!)
      await expect(button).toHaveAccessibleName(label)
    }
    await evidence(viewport.width === 1280 ? "04-cart-delete-label" : "05-cart-delete-label-375")
  })
}

/** ค้าง server action ตัวถัดไปไว้จนเรียก release (ตอบ 500 — line ไม่ถูกลบ) เพื่อตรวจปุ่มระหว่างลบ */
async function holdNextServerAction(page: Page) {
  let release!: () => void
  const released = new Promise<void>((resolve) => (release = resolve))
  let held = 0
  await page.route("**/*", async (route) => {
    const req = route.request()
    if (held === 0 && req.method() === "POST" && req.headers()["next-action"] !== undefined) {
      held++
      await released
      await route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" })
      return
    }
    await route.fallback()
  })
  return { held: () => held, release }
}

// qa #984 D1/D2 (spec 09 กฎ 115b–c, AC-487 (b), AC-488 (b)): ปุ่ม "ลบ" ใน cart dropdown มีชื่อสินค้า (ข้อความที่มองเห็นเป็นต้นวลี — WCAG 2.5.3)
// และระหว่างลบ spinner aria-hidden: ชื่อปุ่มไม่มี "กำลังโหลด" และไม่มี status ในปุ่ม
test("AC-488 (b) / AC-487 (b): cart-item-remove-button ใน dropdown มีชื่อสินค้า และระหว่างลบไม่อ่าน กำลังโหลด ซ้อน", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const { headers, cartId } = await customerWithTwoLines(request, context, baseURL!)
  const items: { product_title: string }[] = (await (await request.get(`${BACKEND_URL}/store/carts/${cartId}`, { headers })).json()).cart.items
  const titles = items.map((i) => i.product_title)
  await page.goto(`/${CC}`)
  await expect.poll(async () => (await page.getByTestId("nav-cart-link").textContent()) ?? "").toContain("(2)")
  const dropdown = await openDropdown(page)
  const first = dropdown.getByTestId("cart-item").first()
  const button = first.getByTestId("cart-item-remove-button")

  await step("ชื่อปุ่มมี product_title และขึ้นต้นด้วยข้อความที่มองเห็น", async () => {
    for (const item of await dropdown.getByTestId("cart-item").all()) {
      const b = item.getByTestId("cart-item-remove-button")
      const visible = ((await b.textContent()) ?? "").trim()
      const label = (await b.getAttribute("aria-label")) ?? ""
      expect(visible).toBe("ลบ")
      expect(titles.some((t) => label === `ลบ ${t} ออกจากตะกร้า`), `aria-label มี product_title (${label})`).toBe(true)
      expect(label.startsWith(visible), "label in name").toBe(true)
      await expect(b).toHaveAccessibleName(label)
    }
  })

  await step("ระหว่างลบ: spinner aria-hidden ชื่อปุ่มเดิม ไม่มี status ในปุ่ม", async () => {
    const label = (await button.getAttribute("aria-label")) ?? ""
    const action = await holdNextServerAction(page)
    await button.click()
    await expect.poll(action.held).toBe(1)
    const spinner = first.getByTestId("cart-item-remove-spinner")
    await expect(spinner).toBeVisible()
    await expect(spinner).toHaveAttribute("aria-hidden", "true")
    await expect(button).toBeDisabled()
    await expect(button).toHaveAccessibleName(label)
    await expect(button.getByRole("status")).toHaveCount(0)
    await evidence("06-dropdown-remove-pending")
    action.release()
    await expect(first.getByTestId("cart-item-remove-error")).toBeVisible({ timeout: 5000 })
  })
})

// SFUI-N4 (spec 09 กฎ 118b, AC-500 (3)): ระหว่างลบ ปุ่มลบมี aria-busy="true" + disabled ทั้งใน cart dropdown และหน้า /cart; จบแล้วไม่มี aria-busy
test("AC-500 (3): cart-item-remove-button ใน dropdown ระหว่างลบ aria-busy=true + disabled, จบแล้วไม่มี aria-busy", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  await customerWithTwoLines(request, context, baseURL!)
  await page.goto(`/${CC}`)
  await expect.poll(async () => (await page.getByTestId("nav-cart-link").textContent()) ?? "").toContain("(2)")
  const dropdown = await openDropdown(page)
  const first = dropdown.getByTestId("cart-item").first()
  const button = first.getByTestId("cart-item-remove-button")
  await expect(button).not.toHaveAttribute("aria-busy")

  await step("ระหว่างลบ (server action ค้าง): aria-busy=true + disabled", async () => {
    const action = await holdNextServerAction(page)
    await button.click()
    await expect.poll(action.held).toBe(1)
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toBeDisabled()
    action.release()
  })

  await step("ลบจบ (ตอบ 500): ไม่มี aria-busy และกดได้", async () => {
    await expect(first.getByTestId("cart-item-remove-error")).toBeVisible({ timeout: 5000 })
    await expect(button).not.toHaveAttribute("aria-busy")
    await expect(button).toBeEnabled()
  })
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test(`AC-500 (3): product-delete-button ใน /th/cart ระหว่างลบ aria-busy=true + disabled, จบแล้วไม่มี aria-busy (${viewport.width}px)`, async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    await page.setViewportSize(viewport)
    await customerWithTwoLines(request, context, baseURL!)
    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("product-row")).toHaveCount(2)
    const first = page.getByTestId("product-row").first()
    const button = first.getByTestId("product-delete-button")
    await expect(button).not.toHaveAttribute("aria-busy")

    await step("ระหว่างลบ (server action ค้าง): aria-busy=true + disabled", async () => {
      const action = await holdNextServerAction(page)
      await button.click()
      await expect.poll(action.held).toBe(1)
      await expect(button).toHaveAttribute("aria-busy", "true")
      await expect(button).toBeDisabled()
      action.release()
    })

    await step("ลบจบ (ตอบ 500): ไม่มี aria-busy และกดได้", async () => {
      await expect(first.getByTestId("cart-item-remove-error")).toBeVisible({ timeout: 5000 })
      await expect(button).not.toHaveAttribute("aria-busy")
      await expect(button).toBeEnabled()
    })
  })
}

// SFUI-N13 (spec 09 กฎ 127, AC-548 (2) — Q-R69-1 = ข): ลบแถวใน /cart ด้วยคีย์บอร์ดแล้วล้ม → focus กลับที่ปุ่มลบของแถวนั้น
// (ระหว่างลบปุ่ม disabled — Chromium ย้าย focus ไป body; wrapper คืนให้เมื่อ busy จบ)
for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 720 },
]) {
  test(`AC-548 (2): product-delete-button ใน /th/cart ลบล้มด้วยคีย์บอร์ด → focus กลับที่ปุ่มลบของแถวนั้น (${viewport.width}px)`, async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    await page.setViewportSize(viewport)
    await customerWithTwoLines(request, context, baseURL!)
    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("product-row")).toHaveCount(2)
    const first = page.getByTestId("product-row").first()
    const button = first.getByTestId("product-delete-button")
    const activeTag = () => page.evaluate(() => document.activeElement?.tagName)

    const action = await holdNextServerAction(page)
    await step("focus ปุ่มลบ + Enter → busy + disabled และ focus หลุดไป body ระหว่างรอ", async () => {
      await button.focus()
      await page.keyboard.press("Enter")
      await expect.poll(action.held).toBe(1)
      await expect(button).toHaveAttribute("aria-busy", "true")
      await expect(button).toBeDisabled()
      await expect.poll(activeTag).toBe("BODY")
      action.release()
    })

    await step("ลบล้ม (500) → cart-item-remove-error + focus กลับที่ product-delete-button ของแถวแรก", async () => {
      await expectRemoveFailedVisibly(first)
      await expect(button).not.toHaveAttribute("aria-busy")
      await expect(button).toBeEnabled()
      await expect(button).toBeFocused()
      expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("product-delete-button")
      await expect(page.getByTestId("product-row")).toHaveCount(2)
    })
  })
}

test("AC-100: ลบใน cart dropdown แล้ว server action ตอบ 500 → error ไทย spinner หาย line ยังอยู่", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const { headers, cartId } = await customerWithTwoLines(request, context, baseURL!)
  await page.goto(`/${CC}`)
  await expect.poll(async () => (await page.getByTestId("nav-cart-link").textContent()) ?? "").toContain("(2)")
  const dropdown = await openDropdown(page)
  const first = dropdown.getByTestId("cart-item").first()

  await step("กดลบ line แรกโดย server action ตอบ 500", async () => {
    const failedCount = await failNextServerAction(page)
    await first.getByTestId("cart-item-remove-button").click()
    await expect.poll(failedCount).toBe(1)
    await expectRemoveFailedVisibly(first)
    await expectReadableError(page, first, ["cart-item-remove-button"])
    await evidence("01-dropdown-remove-error")
  })

  await step("line ยังอยู่ทั้งใน dropdown และ backend", async () => {
    await expect(dropdown.getByTestId("cart-item")).toHaveCount(2)
    expect(await backendLineCount(request, cartId, headers)).toBe(2)
  })
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 375, height: 812 },
]) {
  test(`AC-100: ลบในหน้า /th/cart แล้ว server action ตอบ 500 → error ไทย spinner หาย line ยังอยู่ (${viewport.width}px)`, async ({
    page,
    context,
    request,
    baseURL,
    evidence,
  }) => {
    await page.setViewportSize(viewport)
    const { headers, cartId } = await customerWithTwoLines(request, context, baseURL!)
    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("product-row")).toHaveCount(2)
    const first = page.getByTestId("product-row").first()

    const failedCount = await failNextServerAction(page)
    await first.getByTestId("product-delete-button").click()
    await expect.poll(failedCount).toBe(1)
    await expectRemoveFailedVisibly(first)
    await expectReadableError(page, first, ["product-delete-button", "product-select-button"])
    await expect(page.getByTestId("product-row")).toHaveCount(2)
    expect(await backendLineCount(request, cartId, headers)).toBe(2)
    await evidence(viewport.width === 1280 ? "02-cart-page-remove-error" : "03-cart-page-remove-error-375")
  })
}

// CORE-19d (spec 01 กฎข้อ 68, AC-104; qa #160 D-1): JWT หมดอายุ/ถูกลบระหว่างอยู่หน้า cart → กดลบต้องบอกให้เข้าสู่ระบบใหม่
// (CORE-14g กฎข้อ 84: middleware ไม่ล้าง `_medusa_cart_id` ใน server action — action ได้ 401 จาก backend แล้วคืน `unauthorized`)
// ไม่ใช่ข้อความ fallback — ไม่ mock request ใดๆ
test("AC-104: ลบ cookie _medusa_jwt แล้วกดลบในหน้า /th/cart → cart-item-remove-error บอกให้เข้าสู่ระบบใหม่ line ยังอยู่", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  const { headers, cartId } = await customerWithTwoLines(request, context, baseURL!)
  await page.goto(`/${CC}/cart`)
  await expect(page.getByTestId("product-row")).toHaveCount(2)
  const first = page.getByTestId("product-row").first()

  await context.clearCookies({ name: "_medusa_jwt" })
  await first.getByTestId("product-delete-button").click()
  const error = first.getByTestId("cart-item-remove-error")
  await expect(error).toBeVisible({ timeout: 5000 })
  // CORE-4i (กฎข้อ 72): unauthorized = SIGN_IN_AGAIN_MESSAGE ตัวเดียวทั้งเว็บ
  await expect(error).toHaveText(SIGN_IN_AGAIN_MESSAGE)
  await expect(first.getByTestId("cart-item-remove-spinner")).toHaveCount(0)
  expect(await backendLineCount(request, cartId, headers)).toBe(2)
})
