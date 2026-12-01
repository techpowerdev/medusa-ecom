import crypto from "node:crypto"

import type { BrowserContext, Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { poolGroup } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, type Customer, adminHeaders, createCustomer, publishableKey } from "./support/medusa"

// CORE-103: spec 01 AC-208 (กฎข้อ 165) — ทุกทางที่พาลูกค้าไปหน้า login พก `return_to` = path + query ของหน้าที่อยู่
// login สำเร็จ → กลับหน้านั้น; หน้า auth (login/สมัคร/รีเซ็ตรหัส/ยืนยันอีเมล/portal affiliate) และค่าที่ไม่ปลอดภัย → `/<cc>/account` ตามเดิม
// หา element ด้วย data-testid เท่านั้น; ข้อมูลตั้งต้นจาก seed (CORE-2): t-shirt, collection `featured`
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-103" } })

async function newCustomer(request: Parameters<typeof createCustomer>[0]) {
  const admin = await adminHeaders(request)
  return createCustomer(request, await publishableKey(request, admin))
}

async function loginViaForm(page: Page, customer: Customer) {
  await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
  await page.getByTestId("email-input").fill(customer.email)
  await page.getByTestId("password-input").fill(customer.password)
  await page.getByTestId("sign-in-button").click()
}

const pathAndQuery = (url: URL) => `${url.pathname}${url.search}`

/**
 * กด `nav-account-link` จาก `from` → หน้า login มี return_to = URL ของหน้าตอนกด → login → กลับ URL นั้น (คง query)
 * `settled`: หน้าที่เติม query เองหลังโหลด (PDP เติม `v_id` ของ variant ที่เลือก) — รอให้ URL นิ่งก่อนกด
 */
async function navLoginReturns(page: Page, customer: Customer, from: string, settled?: RegExp) {
  await page.goto(from)
  if (settled) await expect(page).toHaveURL(settled)
  const here = pathAndQuery(new URL(page.url()))
  expect(here.startsWith(from), `${here} ยังคง path + query เดิม`).toBe(true)
  await page.getByTestId("nav-account-link").click()
  await expect(page).toHaveURL(
    (url) => url.pathname === `/${CC}/account` && url.searchParams.get("return_to") === here,
    { timeout: 15_000 }
  )
  await loginViaForm(page, customer)
  await expect(page).toHaveURL((url) => pathAndQuery(url) === here, { timeout: 30_000 })
}

for (const [name, from, settled] of [
  ["PDP", `/${CC}/products/t-shirt?ref=core103`, /v_id=/],
  ["collection", `/${CC}/collections/featured?sortBy=price_asc`, undefined],
  ["cart", `/${CC}/cart`, undefined],
] as const) {
  test(`AC-208 (ก): ${name} กดลิงก์บัญชีใน nav → login → กลับหน้าเดิม (คง query)`, async ({ page, request, evidence }) => {
    const customer = await newCustomer(request)
    await navLoginReturns(page, customer, from, settled)
    if (name === "PDP") await evidence("01-pdp-after-login")
  })
}

/** token ที่ payload เหมือนจริงแต่เซ็นด้วย secret อื่น — backend ตอบ 401 (แบบเดียวกับ CORE-102) */
async function staleSession(context: BrowserContext, baseURL: string, customer: Customer) {
  const [header, payload] = customer.token.split(".")
  const signature = crypto
    .createHmac("sha256", crypto.randomBytes(32).toString("hex"))
    .update(`${header}.${payload}`)
    .digest("base64url")
  const token = `${header}.${payload}.${signature}`
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "" },
  })
  expect(res.status(), "backend ปฏิเสธ token ที่เซ็นด้วย secret อื่น").toBe(401)
  await context.addCookies([{ name: "_medusa_jwt", value: token, url: baseURL }])
}

test("AC-208 (ข): หน้าบัญชีย่อย + token ค้าง (401) → login พร้อม return_to ของหน้าย่อย → กลับหน้าย่อย", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  const customer = await newCustomer(request)
  await staleSession(context, baseURL!, customer)
  const from = `/${CC}/account/orders?page=1`
  await page.goto(from)
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === `/${CC}/account` &&
      url.searchParams.get("return_to") === from &&
      url.searchParams.get("notice") === "session_expired",
    { timeout: 15_000 }
  )
  await expect(page.getByTestId("login-session-expired-notice")).toBeVisible()
  await evidence("02-account-subpage-session-expired")
  await loginViaForm(page, customer)
  await expect(page).toHaveURL((url) => pathAndQuery(url) === from, { timeout: 30_000 })
  await expect(page.getByTestId("account-nav")).toBeVisible()
})

test("AC-208 (ค): หน้ากลุ่มที่มี query กด join (ยังไม่ login) → login → กลับหน้ากลุ่มพร้อม query เดิม", async ({ page, request }) => {
  const ctx = await poolGroup(request)
  const customer = await createCustomer(request, ctx.pk)
  const from = `/${CC}/g/${ctx.token}?ref=core103`
  await page.goto(from)
  await page.getByTestId("group-join-button").click()
  await expect(page).toHaveURL((url) => url.searchParams.get("return_to") === from, { timeout: 15_000 })
  await loginViaForm(page, customer)
  await expect(page).toHaveURL((url) => pathAndQuery(url) === from, { timeout: 30_000 })
  await expect(page.getByTestId("group-add-address-link")).toBeVisible()
})

test("AC-208 (ง): ลิงก์บัญชีบนหน้า auth (verify-account / หน้า login เอง) ไม่พก return_to ของหน้า auth", async ({ page }) => {
  for (const from of [`/${CC}/verify-account`, `/${CC}/account`]) {
    await page.goto(from)
    const href = await page.getByTestId("nav-account-link").getAttribute("href")
    expect(href, from).toBe(`/${CC}/account`)
  }
})

// return_to ที่เป็นหน้า auth หรือไม่ปลอดภัย → login แล้วอยู่ /th/account (dashboard) ไม่ไปตามค่าใน URL
for (const returnTo of [
  `/${CC}/account/register`,
  `/${CC}/account/reset-password?token=x`,
  `/${CC}/verify-account?token=x`,
  `/${CC}/affiliate/login`,
  "/api/session-expired?country_code=th",
  "//evil.example/th",
  "https://evil.example/th",
  "/\\evil.example",
  `/${CC}/products/${"a".repeat(600)}`,
]) {
  test(`AC-208 (จ): return_to=${returnTo.slice(0, 48)} → login แล้วอยู่ /th/account`, async ({ page, request }) => {
    const customer = await newCustomer(request)
    await page.goto(`/${CC}/account?${new URLSearchParams({ return_to: returnTo })}`)
    await loginViaForm(page, customer)
    await expect(page.getByTestId("account-nav")).toBeVisible({ timeout: 30_000 })
    await expect(page).toHaveURL((url) => url.origin !== "https://evil.example" && url.pathname === `/${CC}/account`)
  })
}
