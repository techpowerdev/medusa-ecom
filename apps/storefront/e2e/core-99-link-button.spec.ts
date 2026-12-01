import { expect, test } from "./support/fixtures"
import { expectSingleTabStop } from "./support/keyboard"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  publishableKey,
  signInAs,
} from "./support/medusa"

// CORE-99 (spec 01 กฎข้อ 155c, 155e — AC-196)
// (c) helper `expectSingleTabStop` ต้องล้มเมื่อ Tab จากลิงก์แล้ว focus หลุดไป BODY (เดิมผ่าน — "ไม่อยู่ในลิงก์" ไม่ได้แปลว่าหยุดที่ถัดไป)
// (e) ลิงก์ "เข้าสู่ระบบ" ของ `cart/components/sign-in-prompt` ใช้ testid `cart-sign-in-link` — `sign-in-button` เหลือแค่ submit ของ login
// (prompt แสดงเฉพาะเมื่อไม่มี customer แต่อ่าน cart ได้ — หลัง CORE-6 อ่าน cart ต้อง login จึงตรวจ testid ของ prompt ใน unit Vitest
// `src/core-99-sign-in-prompt.test.tsx`; ที่นี่ตรวจจำนวน `sign-in-button` บนหน้าจริง)

test.describe("AC-196: expectSingleTabStop (ไม่ใช้ server — setContent)", () => {
  test("ลิงก์ตัวสุดท้ายของหน้า: Tab แล้ว focus หลุดไป BODY → helper ล้ม", async ({
    page,
  }) => {
    await page.setContent(
      '<main><a href="#x" data-testid="only">ลิงก์</a></main>'
    )
    const link = page.getByTestId("only")
    await expect(expectSingleTabStop(link)).rejects.toThrow(/BODY/)
  })

  test("<button> ซ้อนใน <a> → helper ล้ม (พฤติกรรมเดิมของ CORE-90)", async ({
    page,
  }) => {
    await page.setContent(
      '<a href="#x" data-testid="nested"><button type="button">ปุ่ม</button></a><a href="#y">ถัดไป</a>'
    )
    await expect(
      expectSingleTabStop(page.getByTestId("nested"))
    ).rejects.toThrow()
  })

  test("ลิงก์เดี่ยวที่มี element ถัดไป → helper ผ่าน", async ({ page }) => {
    await page.setContent(
      '<a href="#x" data-testid="single">ลิงก์</a><a href="#y">ถัดไป</a>'
    )
    await expectSingleTabStop(page.getByTestId("single"))
  })
})

test("AC-196: หน้า login มี sign-in-button 1 ตัว และหน้า cart ที่มีสินค้าไม่มี sign-in-button", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  await step(
    "หน้า login (ยังไม่ login): sign-in-button 1 ตัว (submit) และไม่มี cart-sign-in-link",
    async () => {
      await page.goto(`/${CC}/account`)
      await expect(page.getByTestId("login-page")).toBeVisible()
      await expect(page.getByTestId("sign-in-button")).toHaveCount(1)
      await expect(
        page.getByTestId("login-page").getByTestId("sign-in-button")
      ).toHaveAttribute("type", "submit")
      await expect(page.getByTestId("cart-sign-in-link")).toHaveCount(0)
    }
  )

  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const cartId = await cartReadyForPayment(request, pk, customer)
  await signInAs(context, baseURL!, customer)
  await context.addCookies([
    { name: "_medusa_cart_id", value: cartId, url: baseURL! },
  ])

  await step("หน้า cart ที่มีสินค้า: ไม่มี sign-in-button", async () => {
    await page.goto(`/${CC}/cart`)
    await expect(page.getByTestId("checkout-button")).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByTestId("sign-in-button")).toHaveCount(0)
  })
})
