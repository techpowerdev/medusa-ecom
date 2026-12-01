import crypto from "node:crypto"

import type { BrowserContext, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  type Customer,
  adminHeaders,
  createCustomer,
  publishableKey,
  variantOf,
} from "./support/medusa"
import { GENERIC_ERROR_MESSAGE, SIGN_IN_AGAIN_MESSAGE } from "../src/lib/util/error-message"
import { SESSION_EXPIRED_NOTICE } from "../src/lib/util/login-notice"

// CORE-102: spec 01 AC-207 (กฎข้อ 164) — cookie `_medusa_jwt` ยังอยู่แต่ backend ตอบ 401 (หมดอายุ/เปลี่ยน secret/ถูกเพิกถอน)
// จำลองด้วย token ที่ payload เหมือนของจริงแต่เซ็นด้วย secret อื่น → ทุก customer route ของ backend ตอบ 401
// คาดว่า: ล้าง cookie + ไปหน้า login พร้อม SESSION_EXPIRED_NOTICE — หา element ด้วย data-testid เท่านั้น
// ข้อมูลตั้งต้นจาก seed (CORE-2): region Thailand, t-shirt
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-102" } })

const PRODUCT = "t-shirt"

/** JWT ที่ payload เหมือน token จริงของลูกค้า แต่เซ็นด้วย secret สุ่ม (= secret ถูกเปลี่ยน/token ใช้ไม่ได้) */
const forgeToken = (token: string) => {
  const [header, payload] = token.split(".")
  const signature = crypto
    .createHmac("sha256", crypto.randomBytes(32).toString("hex"))
    .update(`${header}.${payload}`)
    .digest("base64url")
  return `${header}.${payload}.${signature}`
}

async function staleSession(context: BrowserContext, baseURL: string, customer: Customer) {
  const token = forgeToken(customer.token)
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "" },
  })
  expect(res.status(), "backend ปฏิเสธ token ที่เซ็นด้วย secret อื่น").toBe(401)
  await context.addCookies([{ name: "_medusa_jwt", value: token, url: baseURL }])
}

const jwtCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((c) => c.name === "_medusa_jwt")?.value

/** หน้า login + notice ที่มาจากค่าคงที่ในโค้ด (ไม่ใช่ข้อความ fallback) + cookie ถูกล้าง */
async function expectSessionExpiredLogin(page: Page) {
  await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
  const notice = page.getByTestId("login-session-expired-notice")
  await expect(notice).toHaveText(SESSION_EXPIRED_NOTICE)
  expect(await notice.textContent()).not.toBe(SIGN_IN_AGAIN_MESSAGE)
  expect(await notice.textContent()).not.toBe(GENERIC_ERROR_MESSAGE)
  expect(await jwtCookie(page.context()), "cookie _medusa_jwt ถูกล้าง").toBeUndefined()
}

test("AC-207 (ก): JWT ใช้ไม่ได้ เปิด /th/account → หน้า login พร้อม notice, ไม่แสดงสถานะล็อกอิน, cookie ถูกล้าง", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  await staleSession(context, baseURL!, customer)

  await step("เปิด /th/account → login + notice", async () => {
    await page.goto(`/${CC}/account`)
    await expectSessionExpiredLogin(page)
    await expect(page.getByTestId("account-nav")).toHaveCount(0)
    await expect(page.getByTestId("overview-page-wrapper")).toHaveCount(0)
    await expect(page).toHaveURL(new RegExp(`/${CC}/account\\?notice=session_expired$`))
    await evidence("01-account-session-expired")
  })

  await step("ล็อกอินใหม่ → หน้า dashboard ของบัญชี", async () => {
    await page.getByTestId("email-input").fill(customer.email)
    await page.getByTestId("password-input").fill(customer.password)
    await page.getByTestId("sign-in-button").click()
    await expect(page.getByTestId("overview-page-wrapper")).toBeVisible({ timeout: 15_000 })
    expect(await jwtCookie(context), "ได้ token ใหม่").toBeTruthy()
  })
})

test("AC-207 (ก): JWT ใช้ไม่ได้ กดลิงก์บัญชีใน nav (client navigation) → หน้า login พร้อม notice, cookie ถูกล้าง", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  await staleSession(context, baseURL!, customer)

  await step("หน้าแรก → กด nav-account-link → login + notice", async () => {
    await page.goto(`/${CC}`)
    await page.getByTestId("nav-account-link").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/account\\?notice=session_expired$`), { timeout: 15_000 })
    await expectSessionExpiredLogin(page)
  })
})

test("AC-207 (ข): JWT ใช้ไม่ได้ กด เพิ่มลงตะกร้า บน PDP → หน้า login พร้อม notice + variant ค้าง, login แล้ว cart มีสินค้า", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  const { variantId } = await variantOf(request, pk, PRODUCT)
  await staleSession(context, baseURL!, customer)

  await step("กดเพิ่มลงตะกร้า → login + notice (ไม่เงียบ)", async () => {
    await page.goto(`/${CC}/products/${PRODUCT}`)
    await page.getByTestId("add-product-button").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/account\\?add_variant=${variantId}&notice=session_expired$`), {
      timeout: 15_000,
    })
    await expectSessionExpiredLogin(page)
    await evidence("02-pdp-add-session-expired")
  })

  await step("ล็อกอินใหม่ → สินค้าที่กดไว้อยู่ใน cart (flow add_variant เดิม)", async () => {
    await page.getByTestId("email-input").fill(customer.email)
    await page.getByTestId("password-input").fill(customer.password)
    await page.getByTestId("sign-in-button").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/cart$`), { timeout: 15_000 })
    await expect(page.getByTestId("product-row")).toHaveCount(1)
  })
})

test.describe("ปิด JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("AC-207 (ค): no-JS เพิ่มลงตะกร้า ด้วย JWT ที่ใช้ไม่ได้ → หน้า login พร้อม notice, cookie ถูกล้าง", async ({
    page,
    context,
    request,
    baseURL,
    step,
  }) => {
    const admin = await adminHeaders(request)
    const pk = await publishableKey(request, admin)
    const customer = await createCustomer(request, pk)
    const { variantId } = await variantOf(request, pk, PRODUCT)
    await staleSession(context, baseURL!, customer)

    await step("PDP (ไม่มี JS) กดเพิ่มลงตะกร้า → login + notice", async () => {
      await page.goto(`/${CC}/products/${PRODUCT}`)
      await page.getByTestId("add-product-button").click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/account\\?add_variant=${variantId}&notice=session_expired$`))
      await expectSessionExpiredLogin(page)
    })
  })
})
