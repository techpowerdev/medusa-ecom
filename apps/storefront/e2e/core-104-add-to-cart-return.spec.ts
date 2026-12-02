import type { Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, type Customer, adminHeaders, createCustomer, publishableKey } from "./support/medusa"
import { chooseOption } from "./support/select"
import { THAI } from "./support/thai-text"

// CORE-104: spec 01 AC-209 (กฎข้อ 165a/d แก้ใหม่ — owner 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า"); CORE-111: AC-243 (กฎข้อ 172) ใน (ก)
// guest กดเพิ่มลงตะกร้าที่หน้าสินค้า → หน้า login พก `return_to` = path + query ของหน้านั้น → login → เพิ่มลง cart แล้วกลับหน้าเดิม
// พร้อม `cart-added-notice` (URL กลับเป็นหน้าเดิมตรงตัว); ไม่มี return_to ที่ปลอดภัย → /cart; เพิ่มล้ม → add-variant-error ตามเดิม
// หา element ด้วย data-testid เท่านั้น; ข้อมูลตั้งต้นจาก seed (CORE-2): t-shirt
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-104" } })

const pathAndQuery = (url: URL) => `${url.pathname}${url.search}`

async function newCustomer(request: Parameters<typeof createCustomer>[0]) {
  const pk = await publishableKey(request, await adminHeaders(request))
  return { pk, customer: await createCustomer(request, pk) }
}

async function loginViaForm(page: Page, customer: Customer) {
  await expect(page.getByTestId("login-page")).toBeVisible({ timeout: 15_000 })
  await page.getByTestId("email-input").fill(customer.email)
  await page.getByTestId("password-input").fill(customer.password)
  await page.getByTestId("sign-in-button").click()
}

async function cartLines(page: Page, customer: Customer, pk: string) {
  const cartId = (await page.context().cookies()).find((c) => c.name === "_medusa_cart_id")?.value
  expect(cartId, "cart cookie").toBeTruthy()
  const res = await page.request.get(`${BACKEND_URL}/store/carts/${cartId}?fields=id,*items`, {
    headers: { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk },
  })
  expect(res.status()).toBe(200)
  const items = (await res.json()).cart.items as { variant_id: string; quantity: number }[]
  return items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity }))
}

test("AC-209 (ก): guest เพิ่มลงตะกร้าบน PDP (+ query) → login → กลับ PDP เดิมตรงตัว เห็น cart-added-notice และ cart มีสินค้า", async ({
  page,
  request,
  step,
  evidence,
}) => {
  const { pk, customer } = await newCustomer(request)
  let here = ""
  let variantId = ""

  await step("PDP ที่มี query เลือกจำนวน 2 แล้วกดเพิ่มลงตะกร้า → หน้า login พก add_variant + return_to ของหน้านั้น", async () => {
    await page.goto(`/${CC}/products/t-shirt?ref=core104`)
    await expect(page).toHaveURL(/[?&]v_id=/)
    here = pathAndQuery(new URL(page.url()))
    variantId = new URL(page.url()).searchParams.get("v_id")!
    await chooseOption(page.getByTestId("product-quantity-select"), "2")
    await page.getByTestId("add-product-button").click()
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === `/${CC}/account` &&
        url.searchParams.get("add_variant") === variantId &&
        url.searchParams.get("add_quantity") === "2" &&
        url.searchParams.get("return_to") === here,
      { timeout: 15_000 }
    )
    await evidence("01-login-with-return-to")
  })

  await step("login → กลับ PDP (path + query เดิม ไม่มี notice ค้างใน URL) + cart-added-notice อักษรไทย", async () => {
    await loginViaForm(page, customer)
    const notice = page.getByTestId("cart-added-notice")
    await expect(notice).toBeVisible({ timeout: 30_000 })
    await expect(page).toHaveURL((url) => pathAndQuery(url) === here)
    await expect(notice).toHaveAttribute("role", "status")
    expect(await notice.textContent()).toMatch(THAI)
    await expect(page.getByTestId("cart-added-notice-link")).toHaveAttribute("href", `/${CC}/cart`)
    expect(await cartLines(page, customer, pk)).toEqual([{ variant_id: variantId, quantity: 2 }])
    // ตะกร้าใน nav อ่าน cart ใหม่ (ไม่ค้าง "(0)" จากหน้า login)
    await expect(page.getByTestId("nav-cart-link")).toHaveText(/\(2\)/)
    // CORE-111 (AC-243, กฎข้อ 172): จำนวนที่เลือกก่อน login คงค่าบน PDP เดิม (URL ไม่เปลี่ยน — assert ข้างบน)
    await expect(page.getByTestId("product-quantity-select")).toHaveAttribute("data-value", "2")
    await evidence("02-back-on-pdp-notice")
  })

  await step("reload → ไม่แจ้งซ้ำ และจำนวนกลับเป็น 1 (จำแบบใช้ครั้งเดียว)", async () => {
    await page.reload()
    await expect(page.getByTestId("add-product-button")).toBeVisible()
    await expect(page.getByTestId("cart-added-notice")).toHaveCount(0)
    await expect(page.getByTestId("product-quantity-select")).toHaveAttribute("data-value", "1")
  })
})

test("AC-209 (ข): return_to ไม่ปลอดภัย/หน้า auth → login แล้วไป /cart ตามเดิม", async ({ page, request }) => {
  const { customer, pk } = await newCustomer(request)
  const res = await request.get(`${BACKEND_URL}/store/products?handle=t-shirt&fields=id,*variants`, {
    headers: { "x-publishable-api-key": pk },
  })
  const variantId = (await res.json()).products[0].variants[0].id as string
  for (const returnTo of ["//evil.example/th", `/${CC}/account/register`]) {
    await page.context().clearCookies()
    await page.goto(`/${CC}/account?${new URLSearchParams({ add_variant: variantId, return_to: returnTo })}`)
    await loginViaForm(page, customer)
    await expect(page, returnTo).toHaveURL(new RegExp(`/${CC}/cart$`), { timeout: 30_000 })
  }
})

test("AC-209 (ค): เพิ่มล้มหลัง login (variant ไม่มีจริง) + return_to → add-variant-error ตามเดิม ไม่กลับหน้าเดิม", async ({
  page,
  request,
}) => {
  const { customer } = await newCustomer(request)
  await page.goto(
    `/${CC}/account?${new URLSearchParams({ add_variant: "variant_core104_missing", return_to: `/${CC}/products/t-shirt` })}`
  )
  await loginViaForm(page, customer)
  await expect(page).toHaveURL(
    (url) => url.pathname === `/${CC}/account` && url.searchParams.get("add_error") === "1",
    { timeout: 30_000 }
  )
  await expect(page.getByTestId("add-variant-error")).toBeVisible()
})
