import { APIRequestContext, BrowserContext, Page } from "@playwright/test"

import { CHECKOUT_CONFLICTS, FLASH_LIMIT_EXCEEDED_MESSAGE } from "../src/lib/util/checkout-error"
import { convertToLocale } from "../src/lib/util/money"
import { FLASH_ALLOCATION_CHANGED_NOTICE } from "../src/lib/util/flash-sale"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  Customer,
  Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { continueToReview } from "./support/stripe"
import { THAI } from "./support/thai-text"

// FS-35 (spec 03 กฎข้อ 40, AC-42 e2e): สิทธิ์ flash ลดลงหลัง cart คำนวณราคาแล้ว (ลูกค้าคนเดิม complete cart อื่นผ่าน API — แบบสองแท็บ)
// (a) manual: complete ได้ 409 FLASH_LIMIT_EXCEEDED จริงจาก backend → ข้อความใหม่ + Medusa คำนวณ cart ใหม่ → ส่วนลดเฉพาะหน่วยที่เหลือ → สั่งซ้ำได้ order
// (b) allocation `stale` → เปิด /th/cart คำนวณใหม่ครั้งเดียว + `cart-flash-allocation-changed-notice`; reload ไม่คำนวณซ้ำ
// backend จริงทั้งหมด (ไม่ route mock complete); สินค้า/แคมเปญเฉพาะของแต่ละ test ปิดแคมเปญเมื่อจบ; หา element ด้วย data-testid (ADR-014)
test.use({ evidenceTarget: { feature: "r52", taskId: "FS-35" } })

const MANUAL = "pp_system_default"
const FALLBACK = "ยืนยันคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"

let admin: Headers
let pk: string

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  pk = await publishableKey(request, admin)
})

type Ctx = { customer: Customer; store: Headers; cartId: string; variantId: string }

/** สินค้าใหม่ + แคมเปญ flash ลด 20% `per_customer_limit=2` → ลูกค้าใหม่ที่ cart มี line flash 2 ชิ้น (allocation 2) พร้อมจ่าย */
async function flashCart(context: BrowserContext, request: APIRequestContext, baseURL: string, tag: string) {
  const { productId, variantId } = await createFlashProduct(request, admin, tag, 100)
  const campaignId = await createFlashCampaign(request, admin, tag, productId, { per_customer_limit: 2 })
  const customer = await createCustomer(request, pk)
  const store = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  await signInAs(context, baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 2 })
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
  return { ctx: { customer, store, cartId, variantId } as Ctx, campaignId }
}

type ApiCart = { total: number; items: { adjustments?: { amount: number }[] }[] }
const apiCart = async (request: APIRequestContext, c: Ctx): Promise<ApiCart> =>
  (await ok(await request.get(`${BACKEND_URL}/store/carts/${c.cartId}?fields=id,total,*items.adjustments`, { headers: c.store }), "cart"))
    .cart
const discount = (cart: ApiCart) => cart.items.reduce((n, i) => n + (i.adjustments ?? []).reduce((m, a) => m + Number(a.amount), 0), 0)

/** route ของกฎข้อ 37 — หน่วยราคา flash ของ line + stale */
const allocation = async (request: APIRequestContext, c: Ctx): Promise<{ lines: { flash_units: number }[]; stale: boolean }> =>
  ok(await request.get(`${BACKEND_URL}/store/customers/me/flash-sales/allocations?cart_id=${c.cartId}`, { headers: c.store }), "allocations")

/** ลูกค้าคนเดิมใช้สิทธิ์ 1 ชิ้นจาก cart อื่นผ่าน API (แบบสองแท็บ) — cookie ของ browser ยังชี้ cart เดิม */
const useOneUnitElsewhere = (request: APIRequestContext, c: Ctx) =>
  placeOrder(request, pk, c.customer, { variant: c.variantId, quantity: 1 })

/** นับ server action `applyPromotions(codes)` ของหน้า (body = `[[]]` — cart ของ test ไม่มีโค้ดของลูกค้า) */
const countRecalculations = (page: Page) => {
  const seen = { count: 0 }
  page.on("request", (r) => {
    if (isServerAction(r, (body) => body === "[[]]")) seen.count++
  })
  return seen
}

/** FlashEndedRefresh จำ key `fs35-flash-allocation:<cart id>:…` ใน sessionStorage เมื่อคำนวณใหม่สำเร็จ — รอผลก่อน reload */
const recalculatedInTab = (page: Page, cartId: string) =>
  page.evaluate((id) => Object.keys(window.sessionStorage).some((k) => k.startsWith(`fs35-flash-allocation:${id}:`)), cartId)

test("(a) manual: สิทธิ์ลดหลังโหลดขั้น review → กดยืนยัน → ข้อความ FLASH_LIMIT_EXCEEDED ใหม่, cart-total = ยอดที่ลดเฉพาะหน่วยที่เหลือ, สั่งอีกครั้งได้ order", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const { ctx, campaignId } = await flashCart(context, request, baseURL!, "FS35A")
  try {
    let before: ApiCart
    await step("ขั้น review ด้วย manual payment (ส่วนลด flash 2 หน่วย)", async () => {
      expect((await allocation(request, ctx)).lines.map((l) => l.flash_units)).toEqual([2])
      await page.goto(`/${CC}/checkout?step=payment`)
      await page.getByTestId(`payment-option-${MANUAL}`).click()
      await continueToReview(page)
      before = await apiCart(request, ctx)
      expect(discount(before)).toBeGreaterThan(0)
    })

    await step("ลูกค้าคนเดิม complete cart อื่น 1 ชิ้นผ่าน API → สิทธิ์เหลือ 1", async () => {
      await useOneUnitElsewhere(request, ctx)
      expect((await allocation(request, ctx)).stale).toBe(true)
    })

    await step("กดยืนยัน → 409 FLASH_LIMIT_EXCEEDED จริง → ข้อความใหม่ (ไม่ใช่ fallback) และ cart-total = total ของ API", async () => {
      await page.getByTestId("submit-order-button").click()
      const message = page.getByTestId("manual-payment-error-message")
      await expect(message).toHaveText(FLASH_LIMIT_EXCEEDED_MESSAGE, { timeout: 15_000 })
      await expect(message).toHaveText(THAI)
      await expect(message).not.toHaveText(FALLBACK)
      await expect(message).not.toHaveText(CHECKOUT_CONFLICTS.find((c) => c.code === "FLASH_SOLD_OUT")!.text)
      // Medusa คำนวณใหม่: ส่วนลดเหลือหน่วยเดียว (ครึ่งหนึ่งของเดิม — 20% ของราคาต่อชิ้นเท่ากัน) — ค่าที่คาดมาจาก cart ของ API ก่อนแข่ง
      await expect.poll(async () => (await allocation(request, ctx)).lines.map((l) => l.flash_units), { timeout: 15_000 }).toEqual([1])
      const after = await apiCart(request, ctx)
      expect(discount(after)).toBeCloseTo(discount(before!) / 2, 2)
      expect(after.total).toBeGreaterThan(before!.total)
      await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: after.total, currency_code: "thb" }), {
        timeout: 15_000,
      })
      await expect(message).toHaveText(FLASH_LIMIT_EXCEEDED_MESSAGE)
      await expect(page).toHaveURL(/[?&]step=review(&|$)/)
      await evidence("01-review-flash-limit-recalculated")
    })

    // FS-34 (กฎข้อ 39d): ไม่มีด่านเกินสิทธิ์ของกฎข้อ 26b แล้ว → จำนวน (2) เกินสิทธิ์ที่เหลือ (1) ก็ยืนยันได้ (ส่วนเกินคิดราคาปกติ)
    await step("เลือก manual ใหม่ (Medusa ลบ session เพราะยอดเปลี่ยน) แล้วยืนยันอีกครั้ง → หน้า order confirmed", async () => {
      await page.goto(`/${CC}/checkout?step=payment`)
      await page.getByTestId(`payment-option-${MANUAL}`).click()
      await continueToReview(page)
      await page.getByTestId("submit-order-button").click()
      await expect(page.getByTestId("order-complete-container")).toBeVisible({ timeout: 30_000 })
      const { orders } = await ok(await request.get(`${BACKEND_URL}/store/orders?fields=id`, { headers: ctx.store }), "orders")
      expect(orders).toHaveLength(2)
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})

test("(b) allocation stale → /th/cart ภายใน 10 วินาทีเห็น cart-flash-allocation-changed-notice; reload ไม่คำนวณซ้ำ", async ({
  page,
  context,
  request,
  baseURL,
  evidence,
}) => {
  test.setTimeout(180_000)
  const { ctx, campaignId } = await flashCart(context, request, baseURL!, "FS35B")
  try {
    await useOneUnitElsewhere(request, ctx)
    expect((await allocation(request, ctx)).stale).toBe(true)
    const recalculations = countRecalculations(page)

    await page.goto(`/${CC}/cart`)
    const notice = page.getByTestId("cart-flash-allocation-changed-notice")
    await expect(notice).toBeVisible({ timeout: 10_000 })
    await expect(notice).toHaveText(FLASH_ALLOCATION_CHANGED_NOTICE)
    await expect(notice).toHaveText(THAI)
    await expect(notice).toHaveAttribute("role", "status")
    expect(await allocation(request, ctx)).toEqual(expect.objectContaining({ stale: false }))
    expect((await allocation(request, ctx)).lines.map((l) => l.flash_units)).toEqual([1])
    const after = await apiCart(request, ctx)
    await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: after.total, currency_code: "thb" }))
    await evidence("02-cart-flash-allocation-changed")
    expect(recalculations.count).toBe(1)

    await expect.poll(() => recalculatedInTab(page, ctx.cartId), { timeout: 10_000 }).toBe(true)
    await page.reload()
    await expect(page.getByTestId("product-row")).toHaveCount(1)
    await expect(page.getByTestId("cart-total")).toHaveText(convertToLocale({ amount: after.total, currency_code: "thb" }))
    await expect(page.getByTestId("cart-flash-allocation-changed-notice")).toHaveCount(0)
    expect(recalculations.count, "reload → ไม่คำนวณซ้ำ").toBe(1)
  } finally {
    await endFlashCampaign(request, admin, campaignId)
  }
})
