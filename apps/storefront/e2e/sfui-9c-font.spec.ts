import type { Locator } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { addToCartFromPdp } from "./support/server-action"

// SFUI-9c (spec 09 กฎ 22, AC-21): checkout + cart หลังแทน utility ขนาดฟอนต์ของ starter ด้วย utility มาตรฐานของ Tailwind
// ค่าที่คาด = ค่าที่ render จริงที่ปลาย develop ก่อนแก้ (spec นี้ต้องผ่านทั้งบน commit ฐานและหลังแก้) — จุดตัวอย่างครบทุกขนาดในขอบเขต:
// 12px/20px/400, 12px/20px/600, 14px/24px/400, 14px/24px/600, 30px/48px/600 (ไม่มีจุดที่เข้ากฎ 22b/22c ในขอบเขต)
// SFUI-21c (spec 09 กฎ 78 (i)/(iv), 80): การ์ดตัวเลือกจัดส่ง/ชำระเงินเป็น Choice Card ของ shadcn — ชื่อตัวเลือกอยู่ใน `FieldTitle`
// ของ `<label data-slot="field-label">` ที่ครอบปุ่ม radio (ไม่ใช่ span ในปุ่ม) ค่าที่คาด = default ของ `ui/field` ที่ render จริง (CHOICE)
test.use({ evidenceTarget: { feature: "storefront-ui", taskId: "SFUI-9c" } })

type Font = { size: string; lineHeight: string; weight: string }

const font = (locator: Locator): Promise<Font> =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el)
    return { size: s.fontSize, lineHeight: s.lineHeight, weight: s.fontWeight }
  })

const SMALL_REGULAR: Font = { size: "12px", lineHeight: "20px", weight: "400" }
const SMALL_SEMI: Font = { size: "12px", lineHeight: "20px", weight: "600" }
const BASE_REGULAR: Font = { size: "14px", lineHeight: "24px", weight: "400" }
const BASE_SEMI: Font = { size: "14px", lineHeight: "24px", weight: "600" }
const ERROR_TEXT: Font = { size: "14px", lineHeight: "20px", weight: "400" } // SFUI-21d (spec 09 กฎ 74, 78 (i)): error = Alert/FieldError ของ shadcn (text-sm) วัดบน build
const CHOICE: Font = { size: "14px", lineHeight: "19.25px", weight: "500" } // SFUI-21c: FieldLabel/FieldTitle ของ ui/field = text-sm leading-snug font-medium
const XXL_SEMI: Font = { size: "32px", lineHeight: "48px", weight: "600" } // SFUI-21b (spec 09 กฎ 77, 78 (i)): h1 ทุกหน้า text-3xl font-semibold tracking-tight = 32px/48px/600 (วัดบน build)

/** SFUI-21c: การ์ด (label ของ Choice Card) ที่ครอบปุ่ม radio และ FieldTitle ของการ์ด */
const choiceCard = (radio: Locator) => radio.locator('xpath=ancestor::label[@data-slot="field-label"]')
const choiceTitle = (radio: Locator) => choiceCard(radio).locator('[data-slot="field-content"] > [data-slot="field-label"]')

const savedAddress = {
  first_name: "สมชาย",
  last_name: "ใจดี",
  company: "บริษัท ทดสอบ จำกัด",
  address_1: "11 ถนนพระราม 4",
  address_2: "คลองเตยเหนือ",
  postal_code: "10110",
  city: "วัฒนา",
  province: "กรุงเทพมหานคร",
  country_code: CC,
  phone: "0812345678",
}

test("AC-21: checkout (not-found, ที่อยู่, จัดส่ง, ชำระเงิน) และตะกร้าว่าง คงขนาดตัวอักษร/ระยะบรรทัด/น้ำหนักเดิม", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const saved = await request.post(`${BACKEND_URL}/store/customers/me/addresses`, { headers: store, data: savedAddress })
  expect(saved.status(), "saved address").toBe(200)
  await signInAs(context, baseURL!, customer)

  await step("ยังไม่มี cart: not-found ของ (checkout) หัวข้อ 32px/48px/600 คำอธิบาย 12px/20px/400; ตะกร้าว่าง 14px/24px/400", async () => {
    await page.goto(`/${CC}/checkout`)
    await expect(page.getByTestId("not-found-title")).toBeVisible()
    expect.soft(await font(page.getByTestId("not-found-title"))).toEqual(XXL_SEMI)
    expect.soft(await font(page.getByTestId("not-found-description"))).toEqual(SMALL_REGULAR)

    await page.goto(`/${CC}/cart`)
    const empty = page.getByTestId("empty-cart-message")
    await expect(empty).toBeVisible()
    expect.soft(await font(empty.locator("h1 + p"))).toEqual(BASE_REGULAR)
  })

  await step("ขั้นที่อยู่: ลิงก์กลับตะกร้า 12px/20px/600, คำทักที่อยู่ที่บันทึก 12px/20px/400, ตัวเลือกที่อยู่ 14px/24px/600 + 12px/20px/400 + 14px/24px/400, error 12px/20px/400", async () => {
    await page.goto(`/${CC}/products/t-shirt`)
    await addToCartFromPdp(page, { request, pk, customer })
    await page.goto(`/${CC}/checkout?step=address`)
    expect.soft(await font(page.getByTestId("back-to-cart-link"))).toEqual(SMALL_SEMI)
    const greeting = page.getByTestId("saved-address-greeting")
    await expect(greeting).toBeVisible()
    expect.soft(await font(greeting.locator("p"))).toEqual(SMALL_REGULAR)

    await page.getByTestId("shipping-address-select").click()
    const option = page.getByTestId("shipping-address-option").first()
    await expect(option).toBeVisible()
    const details = option.getByTestId("shipping-address-radio").locator("xpath=following-sibling::div[1]")
    expect.soft(await font(details.locator(":scope > span").nth(0))).toEqual(BASE_SEMI)
    expect.soft(await font(details.locator(":scope > span").nth(1))).toEqual(SMALL_REGULAR)
    expect.soft(await font(details.locator(":scope > div"))).toEqual(BASE_REGULAR)
    await evidence("01-checkout-address-options")
    await option.click()
    await expect(page.getByTestId("shipping-address-options")).toBeHidden()

    // SFUI-26f (spec 09 กฎ 102a, AC-269 — session หลัก 2026-12-02): เขต/อำเภอเป็นช่องว่างล้วน → FieldError ใต้ช่อง (ไม่ใช่ ErrorMessage แล้ว)
    await page.getByTestId("shipping-city-input").fill("   ")
    await page.getByTestId("shipping-province-input").fill("กรุงเทพมหานคร") // SFUI-20a (กฎ 69): จังหวัดบังคับ
    await page.getByTestId("shipping-email-input").fill(customer.email)
    await page.getByTestId("submit-address-button").click()
    const fieldError = page.getByTestId("shipping-city-input-error")
    await expect(fieldError).toBeVisible()
    expect.soft(await font(fieldError)).toEqual(ERROR_TEXT)
    // ErrorMessage ของ checkout (CORE-52) ← error จริงของ Medusa: ประเทศ hidden ที่ไม่อยู่ใน region → POST /store/carts/:id ล้ม
    await page.getByTestId("shipping-city-input").fill("วัฒนา")
    await page.locator('input[type="hidden"][name="shipping_address.country_code"]').evaluate((el) => {
      ;(el as HTMLInputElement).value = "zz"
    })
    await page.getByTestId("submit-address-button").click()
    const error = page.getByTestId("address-error-message")
    await expect(error).toBeVisible()
    expect.soft(await font(error)).toEqual(ERROR_TEXT)
  })

  const cartId = await cartReadyForPayment(request, pk, customer)
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

  await step("ขั้นจัดส่ง: สรุปที่อยู่ 12px/20px/400, ชื่อวิธีจัดส่ง (FieldTitle) 14px/19.25px/500", async () => {
    await page.goto(`/${CC}/checkout?step=delivery`)
    const summary = page.getByTestId("shipping-address-summary")
    await expect(summary).toBeVisible()
    expect.soft(await font(summary.locator("../../.."))).toEqual(SMALL_REGULAR)
    const radio = page.getByTestId("delivery-option-radio").first()
    await expect(radio).toBeVisible()
    expect.soft(await font(choiceTitle(radio))).toEqual(CHOICE)
    await evidence("02-checkout-delivery")
  })

  await step("ขั้นชำระเงิน: สรุปวิธีจัดส่ง 12px/20px/400, การ์ดตัวเลือกชำระเงิน + ชื่อวิธีชำระ (FieldLabel/FieldTitle) 14px/19.25px/500", async () => {
    await page.goto(`/${CC}/checkout?step=payment`)
    const option = page.getByTestId("payment-option-pp_system_default")
    await expect(option).toBeVisible()
    expect
      .soft(await font(page.getByTestId("delivery-heading").locator("xpath=../following-sibling::div[1]/div[1]")))
      .toEqual(SMALL_REGULAR)
    expect.soft(await font(choiceCard(option))).toEqual(CHOICE)
    expect.soft(await font(choiceTitle(option))).toEqual(CHOICE)
    await evidence("03-checkout-payment")
  })
})
