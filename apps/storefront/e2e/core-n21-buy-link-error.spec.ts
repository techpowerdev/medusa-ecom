import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"

// CORE-N21 (spec 01 กฎข้อ 201, AC-571): ลิงก์ `/buy` ที่ใช้ไม่ได้ → หน้า `/<cc>/cart?error=buy_*` + `cart-error-notice` ภาษาไทย
// ไม่เห็น `text/plain` และไม่เห็นรหัสภายใน (variant id) — หา element ด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r73", taskId: "CORE-N21" } })

const THAI = /[฀-๿]/

test("AC-571: ลูกค้า login เปิด /buy ที่ใช้ไม่ได้ → /th/cart?error=buy_* พร้อม notice ภาษาไทย", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  await signInAs(context, baseURL!, await createCustomer(request, pk))

  await step("variant ที่ไม่มีจริง → /th/cart?error=buy_not_found และ notice ไม่มี variant id", async () => {
    const res = await page.request.get("/buy/variant_01NOTEXIST:1", { maxRedirects: 0 })
    expect(res.status()).toBe(303)
    expect(res.headers()["content-type"] ?? "").not.toMatch(/text\/plain/)

    await page.goto("/buy/variant_01NOTEXIST:1")
    await expect(page).toHaveURL(new RegExp(`/${CC}/cart\\?error=buy_not_found$`))
    const notice = page.getByTestId("cart-error-notice")
    await expect(notice).toBeVisible()
    await expect(notice).toHaveText(THAI)
    await expect(notice).not.toContainText("variant_")
    await evidence("01-buy-not-found-notice")
  })

  await step("รูปแบบผิด (/buy/abc) → /th/cart?error=buy_invalid_link", async () => {
    await page.goto("/buy/abc")
    await expect(page).toHaveURL(new RegExp(`/${CC}/cart\\?error=buy_invalid_link$`))
    const notice = page.getByTestId("cart-error-notice")
    await expect(notice).toHaveText(THAI)
    await expect(notice).not.toContainText("{")
    await evidence("02-buy-invalid-link-notice")
  })
})
