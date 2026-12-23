import fs from "node:fs"
import path from "node:path"

import type { APIRequestContext, BrowserContext, Locator, Page, Route } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  publishableKey,
  signInAs,
  type Customer,
} from "./support/medusa"
import { SIGN_IN_AGAIN_MESSAGE } from "../src/lib/util/error-message"
import { chooseOption } from "./support/select"
import { isServerAction, waitForServerAction } from "./support/server-action"
import { staleSession } from "./support/session"
import { THAI } from "./support/thai-text"

// CORE-N4: spec 01 AC-491 (2) (กฎข้อ 185, Q-R65-1 = ข) — `updateLineItem` (/cart) และ `initiatePaymentSession` (checkout ขั้นชำระเงิน)
// ได้ 401 → ข้อความเดิม SIGN_IN_AGAIN_MESSAGE + ลิงก์ `sign-in-again-link` ของ AccountLink (CORE-103) ที่พก return_to ของหน้าเดิม
// → login ด้วยบัญชีเดิมแล้วกลับหน้าเดิม; error อื่น (500) ไม่มีลิงก์ — 401 จำลองด้วย `staleSession` (JWT เซ็นผิด แบบ core-102/pay-29)
// หลังหน้าโหลดเสร็จ — หา element ด้วย data-testid เท่านั้น; ข้อมูลตั้งต้นจาก seed (CORE-2): region Thailand, t-shirt, pp_system_default
test.use({ evidenceTarget: { feature: "r65", taskId: "CORE-N4" } })

const MANUAL = "pp_system_default"

// fallback ของ changeLineQuantity จาก code จริง — `item/index.tsx` เป็น client component (import ใน Playwright ไม่ได้) จึงอ่านจาก source (แบบ pay-30)
const UPDATE_QUANTITY_FAILED = fs
  .readFileSync(path.join(__dirname, "../src/modules/cart/components/item/index.tsx"), "utf8")
  .match(/export const UPDATE_QUANTITY_FAILED = "([^"]+)"/)![1]

/** body ของ `updateLineItem({ lineId, quantity })` — หน้า /cart ยิง action อื่นเองได้ จึงเลือกจาก argument */
const isUpdateBody = (quantity: number) => (body: string) => {
  try {
    const [arg] = JSON.parse(body)
    return typeof arg?.lineId === "string" && arg?.quantity === quantity
  } catch {
    return false
  }
}

/**
 * เปิด `url` ด้วย customer ใหม่ที่มี cart พร้อมจ่าย แล้วรอ `ready` (data-testid) hydrate ก่อนคืน — ผู้เรียกเปลี่ยน JWT ต่อจากนี้
 * CORE-N8: ไม่ใช้ `networkidle` — หน้า checkout โหลด Stripe.js (`loadStripe` ของ PaymentWrapper เมื่อมี NEXT_PUBLIC_STRIPE_KEY แบบ CI)
 * ซึ่งยิง request ไป js.stripe.com / m.stripe.network / m.stripe.com / r.stripe.com เอง ถ้าตัวใดค้าง networkidle ไม่มาจนหมดเวลา
 * ของ test (CI #1002 shard 3/6) — หน้า /cart ไม่มี Stripe จึงไม่เคยเจอ
 */
async function customerOnPage(
  page: Page,
  context: BrowserContext,
  request: APIRequestContext,
  baseURL: string,
  url: string,
  ready: string
) {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const cartId = await cartReadyForPayment(request, pk, customer)
  // cart ที่สร้างผ่าน API ไม่ผ่าน setCartCookie — บันทึก active_cart_id เอง (CORE-29) ให้ login ใหม่กู้ตะกร้าเดิมได้แบบลูกค้าจริง
  // (JWT ที่ใช้ไม่ได้ทำให้หน้า /account ล้าง cookie cart ตามกฎข้อ 164)
  const me = await request.post(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
    data: { metadata: { active_cart_id: cartId } },
  })
  expect(me.status(), "บันทึก active_cart_id").toBe(200)
  await signInAs(context, baseURL, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  // prefetch ของลิงก์ (GET + `next-router-prefetch`) ที่วิ่งหลังเปลี่ยน JWT ทำให้ middleware ล้าง cookie cart ตาม AC-43 (แบบ core-14g)
  // → ตัด prefetch ตั้งแต่ก่อนเปิดหน้า (เดิมรอ networkidle แล้วค่อยตัด ซึ่งยังมีช่องให้ prefetch ที่เริ่มช้าหลุดได้ — CORE-101)
  // request อื่น (action, RSC GET ที่ app ยิงเอง) ยังถึง middleware ตามเดิม; signInAgain ถอด route ก่อนกดลิงก์
  await page.route("**/*", abortPrefetch)
  // ไม่รอ `load` (รวม script/iframe ของ Stripe) — ความพร้อมของหน้าพิสูจน์ด้วย element ที่ hydrate แล้วด้านล่าง
  await page.goto(url, { waitUntil: "domcontentloaded" })
  await expectHydrated(page.getByTestId(ready).first())
  return customer
}

/** element มี fiber ของ React แล้ว (hydrate เสร็จ — แบบ line-6c) — คลิกหลังจากนี้ถึง handler ของ client component */
async function expectHydrated(element: Locator) {
  await expect
    .poll(() => element.evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber")), undefined, { timeout: 1_000 }), {
      message: "element hydrate แล้ว",
      timeout: 30_000,
    })
    .toBe(true)
}

const abortPrefetch = (route: Route) =>
  route.request().headers()["next-router-prefetch"] !== undefined ? route.abort() : route.fallback()

/**
 * CORE-N6 (spec 01 กฎข้อ 187a, AC-493): เป้าแตะของลิงก์สูง ≥ 24px (WCAG 2.2 SC 2.5.8) ที่ 375 และ 1280 และยังอยู่ใต้ข้อความ error
 * — คืน viewport เดิมก่อนจบ (step ถัดไปกดลิงก์ที่ขนาดเดิมของ project)
 * CORE-N10 (กฎข้อ 190, AC-509): `top` ของลิงก์ − `bottom` ของข้อความ ≥ `minGap` (/cart ≥ 4 — เดิม 0 จน outline ตอน focus แตะข้อความ;
 * checkout คงระยะเดิม ≥ 8 ของ `mt-2`)
 */
async function expectLinkTarget(page: Page, message: Locator, link: Locator, minGap: number) {
  const original = page.viewportSize()!
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await link.scrollIntoViewIfNeeded()
    const box = await link.boundingBox()
    const above = await message.boundingBox()
    expect(box, `sign-in-again-link มีกล่องที่ ${width}`).not.toBeNull()
    expect(above, `ข้อความ error มีกล่องที่ ${width}`).not.toBeNull()
    expect(box!.height, `sign-in-again-link สูง ≥ 24px ที่ ${width}`).toBeGreaterThanOrEqual(24)
    expect(box!.y, `sign-in-again-link อยู่ใต้ข้อความ error ที่ ${width}`).toBeGreaterThanOrEqual(above!.y + above!.height)
    expect(box!.y - (above!.y + above!.height), `sign-in-again-link ห่างข้อความ error ≥ ${minGap}px ที่ ${width}`).toBeGreaterThanOrEqual(
      minGap
    )
  }
  await page.setViewportSize(original)
}

/** กดลิงก์ → หน้า login (JWT เดิมใช้ไม่ได้) → login บัญชีเดิม → กลับ `back` */
async function signInAgain(page: Page, customer: Customer, back: (url: URL) => boolean) {
  await page.unroute("**/*", abortPrefetch)
  await page.getByTestId("sign-in-again-link").click()
  // JWT เดิมใช้ไม่ได้ → ระหว่างทาง `/account?return_to=` เป็นหน้าบัญชีว่าง (ไม่มีฟอร์ม) แล้วไปหน้า login ที่มี notice=session_expired (CORE-102)
  // — หน้านั้นคือหน้าปลายทาง: รอ notice + ฟอร์มก่อนกรอก (ค่าที่กรอกก่อน hydrate เคยหายจนแก้ใน CORE-N12 — spec 01 กฎข้อ 191–192)
  await expect(page).toHaveURL((url) => url.searchParams.get("notice") === "session_expired", { timeout: 15_000 })
  await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
  await page.getByTestId("email-input").fill(customer.email)
  await page.getByTestId("password-input").fill(customer.password)
  await page.getByTestId("sign-in-button").click()
  await expect(page).toHaveURL(back, { timeout: 15_000 })
}

test("AC-491 (2ก) + AC-493 (ก) + AC-509 (ก): /th/cart เปลี่ยนจำนวนแล้วได้ 401 → ข้อความเดิม + ลิงก์ เข้าสู่ระบบ → login แล้วกลับ /th/cart", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const customer = await customerOnPage(page, context, request, baseURL!, `/${CC}/cart`, "product-row")
  const row = page.getByTestId("product-row")
  await expect(row).toHaveCount(1)
  await staleSession(context, baseURL!, customer)

  await step("เปลี่ยนจำนวน → product-error-message + sign-in-again-link", async () => {
    await Promise.all([
      waitForServerAction(page, isUpdateBody(2)),
      chooseOption(row.getByTestId("product-select-button"), "2", { waitValue: false }),
    ])
    const message = row.getByTestId("product-error-message")
    await expect(message).toHaveText(SIGN_IN_AGAIN_MESSAGE)
    await expect(message).toHaveText(THAI)
    const link = row.getByTestId("sign-in-again-link")
    await expect(link).toBeVisible()
    await expect(link).toHaveText("เข้าสู่ระบบ")
    await expect(link).toHaveAttribute("href", `/${CC}/account?return_to=%2F${CC}%2Fcart`)
    await expectLinkTarget(page, message, link, 4)
    await evidence("01-cart-401-sign-in-again-link")
  })

  await step("กดลิงก์ → login บัญชีเดิม → กลับ /th/cart", async () => {
    await signInAgain(page, customer, (url) => url.pathname === `/${CC}/cart` && url.search === "")
    await expect(page.getByTestId("product-row")).toHaveCount(1)
  })
})

test("AC-491 (2ข) + AC-493 (ข) + AC-509 (ข): checkout step=payment กดต่อแล้วสร้าง session ได้ 401 → ข้อความเดิม + ลิงก์ → login แล้วกลับ checkout?step=payment", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const customer = await customerOnPage(page, context, request, baseURL!, `/${CC}/checkout?step=payment`, `payment-option-${MANUAL}`)
  await page.getByTestId(`payment-option-${MANUAL}`).click()
  await expect(page.getByTestId("submit-payment-button")).toBeEnabled()
  await staleSession(context, baseURL!, customer)

  await step("กดต่อ → initiatePaymentSession 401 → payment-method-error-message + sign-in-again-link", async () => {
    await page.getByTestId("submit-payment-button").click()
    const message = page.getByTestId("payment-method-error-message")
    await expect(message).toHaveText(SIGN_IN_AGAIN_MESSAGE, { timeout: 15_000 })
    const link = page.getByTestId("sign-in-again-link")
    await expect(link).toBeVisible()
    await expect(link).toHaveText("เข้าสู่ระบบ")
    await expect(link).toHaveAttribute(
      "href",
      `/${CC}/account?${new URLSearchParams({ return_to: `/${CC}/checkout?step=payment` })}`
    )
    await expectLinkTarget(page, message, link, 8)
    await evidence("02-checkout-401-sign-in-again-link")
  })

  await step("กดลิงก์ → login บัญชีเดิม → กลับ /th/checkout?step=payment", async () => {
    await signInAgain(page, customer, (url) => url.pathname === `/${CC}/checkout` && url.search === "?step=payment")
    await expect(page.getByTestId(`payment-option-${MANUAL}`)).toBeVisible()
  })
})

test("AC-491 (2ค): /th/cart เปลี่ยนจำนวนแล้ว action ได้ 500 → ข้อความ fallback ไม่มี sign-in-again-link", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(120_000)
  await customerOnPage(page, context, request, baseURL!, `/${CC}/cart`, "product-row")
  const row = page.getByTestId("product-row")
  await expect(row).toHaveCount(1)
  await page.route("**/*", (route) =>
    isServerAction(route.request(), isUpdateBody(2)) ? route.fulfill({ status: 500, body: "" }) : route.fallback()
  )

  await step("เปลี่ยนจำนวน → 500 → UPDATE_QUANTITY_FAILED ไม่มีลิงก์", async () => {
    await chooseOption(row.getByTestId("product-select-button"), "2", { waitValue: false })
    const message = row.getByTestId("product-error-message")
    await expect(message).toHaveText(UPDATE_QUANTITY_FAILED)
    expect(UPDATE_QUANTITY_FAILED).not.toBe(SIGN_IN_AGAIN_MESSAGE)
    await expect(page.getByTestId("sign-in-again-link")).toHaveCount(0)
  })
})
