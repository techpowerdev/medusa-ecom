import { APIRequestContext, Page, Request, Response, Route, expect } from "@playwright/test"

import { BACKEND_URL } from "./fixtures"
import { Customer } from "./medusa"

// CORE-43 (spec 01 กฎข้อ 101): รอผลจริงของ server action แทน timeout default ของ assertion ถัดไป
// trace ตอนเครื่องโหลดสูง: action (add-to-cart, login, setAddresses) ใช้ 4–5 วินาทีขึ้นไป — `toBeEnabled()`/`toHaveURL()` 5s ล้ม
// timeout ของ `page.waitForResponse` (CORE-46 กฎข้อ 104b, Playwright 1.64.1): option `timeout` "defaults to 30 seconds ...
// can be changed by using browserContext.setDefaultTimeout() or page.setDefaultTimeout()"
// https://playwright.dev/docs/api/class-page#page-wait-for-response — แต่ใน @playwright/test ค่า default นั้นมาจาก `actionTimeout`
// "same as configured via page.setDefaultTimeout()" ซึ่ง "defaults to 0 (no timeout)" https://playwright.dev/docs/api/class-testoptions#test-options-action-timeout
// และ playwright.config.ts ไม่ตั้ง `actionTimeout` → ไม่มีเพดานของตัวเอง (ไม่ใช่ expect timeout 5s) จำกัดด้วย timeout ของ test เท่านั้น
// https://playwright.dev/docs/test-timeouts — จึงรอจนกว่า action ตอบจริง

type ActionRequest = Pick<Request, "method" | "headers" | "postData">

/** request ของ Next server action = POST ที่มี header `next-action`; `matches` เลือกจาก body (หน้าเดียวกันยิง action อื่นเองได้) */
export const isServerAction = (request: ActionRequest, matches: (body: string) => boolean = () => true) =>
  request.method() === "POST" &&
  request.headers()["next-action"] !== undefined &&
  matches(request.postData() ?? "")

/**
 * body ของ `addToCart({ variantId, quantity, countryCode })` — action ตอนโหลด PDP ส่ง variant id เป็น array
 * (`["reg_…",["variant_…"]]`) จึงเลือกจาก id อย่างเดียวไม่ได้
 */
export const isAddToCartBody = (body: string) => {
  try {
    const [arg] = JSON.parse(body)
    return typeof arg?.variantId === "string" && typeof arg?.quantity === "number"
  } catch {
    return false
  }
}

/**
 * body ของ action ที่ระบุ cart ด้วย id อย่างเดียว: `getPromptPayState(cartId)` / `placeOrder(cartId, undefined, countryCode)`
 * (EV-7d) — React เข้ารหัส undefined เป็น `"$undefined"`; `syncCartAffiliate(cartId, metadata)` มี argument ที่ 2 จริงจึงไม่นับ
 * และ `renewPromptPaySession(cart, provider)` argument แรกเป็น object
 */
export const isCartIdActionBody = (body: string, cartId: string) => {
  try {
    const [id, second] = JSON.parse(body)
    return id === cartId && (second === undefined || second === "$undefined")
  } catch {
    return false
  }
}

/**
 * PAY-38 (spec 06 กฎข้อ 38h): body ที่มี cart id ตัวเดียว `["cart_…"]` — `checkCartInventory(cartId)` และ `getPromptPayState(cartId)`
 * ส่ง body เหมือนกันทุกไบต์ (ต่างกันแค่ id ใน header `next-action` ซึ่ง e2e ไม่รู้ล่วงหน้า) → แยกด้วยผลใน response (`isStockCheckAvailable`)
 */
export const isCartIdOnlyBody = (body: string) => {
  try {
    const args = JSON.parse(body)
    return Array.isArray(args) && args.length === 1 && typeof args[0] === "string" && args[0].startsWith("cart_")
  } catch {
    return false
  }
}

/** body ของ `placeOrder(cartId, undefined, countryCode)` หลังตัดเงิน (ทางบัตร/พร้อมเพย์ — manual ครั้งแรกส่ง metadata จึงไม่นับ) */
export const isPlaceOrderBody = (body: string, cartId: string) => {
  try {
    const args = JSON.parse(body)
    return Array.isArray(args) && args.length === 3 && args[0] === cartId && args[1] === "$undefined" && typeof args[2] === "string"
  } catch {
    return false
  }
}

/** response (RSC) ของ `checkCartInventory` ที่ผลเป็น `{ kind: "available" }` */
export const isStockCheckAvailable = (text: string) => text.includes('{"kind":"available"}')

/**
 * PAY-38c (spec 06 กฎข้อ 38i(9)): response (RSC) ของ `checkCartInventory` ทุกผล (`CartInventoryCheck`) — poll `getPromptPayState`
 * ที่ body เหมือนกันตอบเป็น string (`"pending"` ฯลฯ) จึงไม่นับ
 */
export const isStockCheckResult = (text: string) => /\{"kind":"(available|blocked|unauthorized|failed)"/.test(text)

type RoutePage = Pick<Page, "route" | "unroute">

/** server action ยิงไปที่ URL ของหน้า checkout */
const checkoutUrl = (url: URL) => url.pathname.includes("/checkout")

/**
 * PAY-38 (spec 06 กฎข้อ 38h, ADR-047): จำลอง race ที่เหลือจริงหลังการตรวจสต็อกก่อนตัดเงิน — ค้าง response ของ `checkCartInventory`
 * ที่ผลเป็น `available` ไว้ระหว่าง `during()` (เช่น ลูกค้าอื่นซื้อชิ้นสุดท้าย/ใช้สิทธิ์ flash) แล้วค่อยส่งผลเดิมให้หน้าไปตัดเงินต่อ
 * ค้างครั้งเดียวแล้วถอด route; action อื่นผ่านตามปกติ (poll `getPromptPayState` ที่ body เหมือนกันถูกส่งต่อด้วย response ของมันเอง)
 * ติดตั้ง **ก่อน** กดจ่าย แล้ว `await released` หลังกด — reject ด้วย error ของ `during` ถ้ามี
 */
export async function holdStockCheck(
  page: RoutePage,
  during: () => Promise<void>,
  /** PAY-38c: ผลที่จะค้าง (ค่าเริ่มต้น `available`; `isStockCheckResult` = ทุกผล เช่นตรวจซ้ำที่ได้ `blocked` ระหว่างแสดง QR) */
  { hold = isStockCheckAvailable }: { hold?: (text: string) => boolean } = {}
): Promise<{ released: Promise<void> }> {
  let settle!: (error?: unknown) => void
  const released = new Promise<void>((resolve, reject) => {
    settle = (error) => (error === undefined ? resolve() : reject(error))
  })
  // กัน unhandled rejection เมื่อ test ล้มก่อนถึง `await released` (await เองยังได้ error ตามเดิม)
  released.catch(() => {})
  let held = false
  const handler = async (route: Route) => {
    if (held || !isServerAction(route.request(), isCartIdOnlyBody)) return route.fallback()
    const response = await route.fetch()
    const body = await response.text()
    const headers = { ...response.headers() }
    delete headers["content-length"]
    const fulfill = () => route.fulfill({ status: response.status(), headers, body })
    if (held || !hold(body)) return fulfill()
    held = true
    let error: unknown
    try {
      await during()
    } catch (e) {
      error = e ?? new Error("during ของ holdStockCheck ล้ม")
    }
    await fulfill()
    await page.unroute(checkoutUrl, handler).catch(() => {})
    settle(error)
  }
  await page.route(checkoutUrl, handler)
  return { released }
}

/**
 * body ของ `updateCustomer(body)` (editor ชื่อ/เบอร์โทรในหน้า profile) — argument เดียวเป็น object ของ field ลูกค้า
 * ต่างจาก `retrieveCart(undefined, undefined, { fresh: true })` ที่ nav ยิงเองหลัง hydrate (CORE-19a) ซึ่งไม่ใช่การบันทึก
 */
export const isUpdateCustomerBody = (body: string) => {
  try {
    const args = JSON.parse(body)
    const [arg] = args
    return (
      args.length === 1 &&
      typeof arg === "object" &&
      arg !== null &&
      ["first_name", "last_name", "phone"].some((field) => field in arg)
    )
  } catch {
    return false
  }
}

/**
 * body ของ `retrieveCart(undefined, undefined, { fresh: true })` ที่ CartDropdown ยิงเองหลัง hydrate (หน้า static) หรือหลัง
 * event แก้ cart — ไม่ใช่ action ของหน้า; e2e ที่นับ action ของหน้าตัดตัวนี้ออก (CORE-91 กฎข้อ 147c)
 */
export const isNavCartReadBody = (body: string) => {
  try {
    const args = JSON.parse(body)
    return args.length === 3 && args[0] === "$undefined" && args[1] === "$undefined" && args[2]?.fresh === true
  } catch {
    return false
  }
}

/** ค่าของ field `name` ใน body multipart ของ `<form action>` (React ใส่ prefix `_<n>_` ให้ชื่อ field ของ action ที่ผูก state) */
const formField = (body: string, name: string) =>
  body.match(new RegExp(`name="(?:_\\d+_)?${name}"\\r\\n\\r\\n([^\\r]*)\\r\\n`))?.[1]

/**
 * body ของฟอร์ม login (`useActionState(login)` + `<form action>`) ที่ส่งด้วย `email` — มี field email ตรงกันและ password
 * ไม่นับ `retrieveCart(undefined, undefined, { fresh: true })` ที่ nav ยิงเองหลัง hydrate บนหน้า login (อยู่ใน `(main)`)
 */
export const isLoginFormBody = (body: string, email: string) =>
  formField(body, "email") === email && formField(body, "password") !== undefined

/** เริ่มรอ **ก่อน** กดปุ่ม แล้ว await หลังกด — คืน response ของ action ที่ body ตรงเงื่อนไข */
export const waitForServerAction = (page: Pick<Page, "waitForResponse">, matches?: (body: string) => boolean) =>
  page.waitForResponse((res: Response) => isServerAction(res.request(), matches))

type CartCheck = { request: APIRequestContext; pk: string; customer: Customer }

/** จำนวนสินค้ารวมใน cart ของ cookie `_medusa_cart_id` ตาม Store API (ยังไม่มี cookie = 0) */
async function cartQuantity(page: Page, { request, pk, customer }: CartCheck): Promise<number> {
  const cartId = (await page.context().cookies()).find((c) => c.name === "_medusa_cart_id")?.value
  if (!cartId) return 0
  const res = await request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,*items`, {
    headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
  })
  if (!res.ok()) return 0
  const { cart } = await res.json()
  return (cart.items ?? []).reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0)
}

/**
 * CORE-43 (กฎข้อ 101a): กด `add-product-button` บน PDP ที่เปิดอยู่แล้วรอผลจริง — action ของ addToCart ตอบสำเร็จ
 * และจำนวนสินค้าใน cart (Store API ด้วย token ของลูกค้า) เพิ่มขึ้น `quantity` แทน `click()` + `toBeEnabled()`
 * (ปุ่มอาจยัง enabled ก่อน action เริ่ม หรือ disabled นานกว่า 5s ตอนเครื่องโหลดสูง)
 */
export async function addToCartFromPdp(page: Page, check: CartCheck & { quantity?: number }) {
  const { quantity = 1 } = check
  const before = await cartQuantity(page, check)
  const added = waitForServerAction(page, isAddToCartBody)
  await page.getByTestId("add-product-button").click()
  const res = await added
  expect(res.status(), "server action ของ addToCart").toBe(200)
  await expect
    .poll(() => cartQuantity(page, check), { message: "จำนวนสินค้าใน cart ตาม Store API" })
    .toBe(before + quantity)
}
