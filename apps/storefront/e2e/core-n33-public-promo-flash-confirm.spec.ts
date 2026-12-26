import type { APIRequestContext, Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { applyDiscountCode, openDiscountDialog } from "./support/discount"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { createFlashCampaign, createFlashProduct, endFlashCampaign } from "./support/flash-sale"
import {
  STOREFRONT_COUNTRY as CC,
  type Headers,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { isServerAction, waitForServerAction } from "./support/server-action"
import { expectThai } from "./support/thai-text"

// CORE-N33 (spec 01 กฎข้อ 215c–d) + CORE-N36 (กฎข้อ 218, AC-660 แทน AC-649): ตะกร้ามีสินค้าราคาแฟลช → การ์ด "ใช้โค้ด"
// ต้องยืนยันก่อนที่ "หน้ายืนยัน" ในกล่อง `discount-dialog` เดิม (ไม่ซ้อน AlertDialog — ราคาแฟลชหลุดเมื่อมีโค้ด ADR-009 "code ชนะ");
// ฟอร์มพิมพ์โค้ดเองไม่มีหน้ายืนยัน
// fixture แฟลชของ spec 03 (`support/flash-sale` — สินค้า/แคมเปญเฉพาะ test, ปิดแคมเปญเมื่อจบ); รายการโค้ด cache ~60 วินาที (ADR-017)
// evidence: AC-660 เป็นของ CORE-N36 (ไฟล์ยังชื่อเดิมของ CORE-N33) → ภาพใหม่ลง `docs/evidence/r76/CORE-N36/`; ภาพเดิมของ AlertDialog
// ใน `CORE-N33/` คงไว้เป็นหลักฐานของ CORE-N33 (review #1120 — ไม่ย้าย)
test.use({ evidenceTarget: { feature: "r76", taskId: "CORE-N36" } })

// ส่วนสุ่มกันชื่อชนเมื่อหลาย worker เริ่มใน ms เดียวกัน (handle/campaign_identifier/code ต้องไม่ซ้ำ)
const RUN = `${Date.now()}${Math.floor(Math.random() * 1e4)}`
const TAG = `CN33${RUN.slice(-6)}`
const PUBTEN = `PUBTEN${RUN}`
const PRICE = 1000
const FLASH_PRICE = 800 // −20% ของ createFlashCampaign
const CACHE_WAIT_MS = 150_000

async function createPublicCode(request: APIRequestContext, admin: Headers, code: string): Promise<string> {
  const body = await ok(
    await request.post(`${BACKEND_URL}/admin/promotions`, {
      headers: admin,
      data: {
        code,
        type: "standard",
        status: "active",
        is_automatic: false,
        metadata: { storefront_public: true },
        application_method: { type: "percentage", target_type: "items", allocation: "across", value: 10 },
      },
    }),
    `create promotion ${code}`
  )
  return body.promotion.id as string
}

const card = (page: Page, code: string) => page.locator(`[data-testid="public-promo-card"][data-code="${code}"]`)
const subtotal = (page: Page) => page.getByTestId("cart-totals").getByTestId("cart-subtotal")

/** body ของ `applyPromotions(codes)` = `[[...codes]]` — ชุดโค้ดเต็มที่ส่ง (รวมการลบ = ชุดที่ไม่มีโค้ดนั้น) */
const isApplyPromotionsBody = (body: string) => {
  try {
    const [codes] = JSON.parse(body)
    return Array.isArray(codes) && codes.every((c) => typeof c === "string")
  } catch {
    return false
  }
}

/** CORE-43 (กฎข้อ 101): กดแล้วรอผลจริงของ action ใส่/ลบโค้ด (เครื่องโหลดสูง action ใช้ > 5 วิ) */
async function clickAndWaitApply(page: Page, target: Locator) {
  const done = waitForServerAction(page, isApplyPromotionsBody)
  await target.click()
  await done
}

/** รอ animation เปิด/ปิดของ dialog จบก่อนถ่ายภาพ evidence */
const animationsDone = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))))

/** reload จนการ์ดของ code ขึ้น (cache ของรายการหมดอายุ) — CORE-N35 (spec 01 กฎข้อ 217): การ์ดอยู่ใน discount-dialog */
async function waitForCard(page: Page, path: string, code: string) {
  await expect(async () => {
    await page.goto(path)
    await openDiscountDialog(page)
    await expect(card(page, code)).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: CACHE_WAIT_MS, intervals: [5_000] })
}

test("AC-660: แฟลช → หน้ายืนยันใน discount-dialog; ยกเลิกไม่ส่ง; คลิกนอกไม่ปิด; ยืนยันใส่โค้ด; ฟอร์มไม่มีหน้ายืนยัน", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(420_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const { productId, variantId } = await createFlashProduct(request, admin, TAG, 100)
  const campaignId = await createFlashCampaign(request, admin, TAG, productId, { per_customer_limit: 5 })
  const ids: string[] = []
  try {
    ids.push(await createPublicCode(request, admin, PUBTEN))
    const customer = await createCustomer(request, pk)
    await signInAs(context, baseURL!, customer)
    const cartId = await cartReadyForPayment(request, pk, customer, { variant: variantId, quantity: 1 })
    await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

    // ทุก request ที่ใส่โค้ด: server action ที่ body มี code (applyPromotions) + request ตรงจาก browser ไป /store/carts
    const applyRequests: string[] = []
    page.on("request", (r) => {
      if (isServerAction(r, (body) => body.includes(PUBTEN))) applyRequests.push("action")
      if (r.method() === "POST" && /\/store\/carts\//.test(r.url())) applyRequests.push("store")
    })

    await step("390: ตะกร้ามีสินค้าแฟลช → คลิก ใช้โค้ด → public-promo-confirm ใน discount-dialog (ไม่มี alertdialog)", async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await waitForCard(page, `/${CC}/cart`, PUBTEN)
      await expect(subtotal(page)).toHaveAttribute("data-value", `${FLASH_PRICE}`)
      await expect(page.getByTestId("public-promo-conflict")).toHaveCount(0)
      await card(page, PUBTEN).scrollIntoViewIfNeeded()
      await evidence("01-cart-flash-before-390")
      await card(page, PUBTEN).getByTestId("public-promo-apply").click()
      const dialog = page.getByTestId("public-promo-confirm")
      await expect(page.getByTestId("discount-dialog").getByTestId("public-promo-confirm")).toBeVisible()
      await expect(page.locator('[role="alertdialog"]')).toHaveCount(0)
      await expect(page.getByRole("dialog")).toHaveCount(1)
      await expect(dialog).toContainText("ใช้โค้ดแทนราคาแฟลช?")
      await expect(dialog).toContainText("สินค้าราคาแฟลชในตะกร้าจะกลับเป็นราคาปกติ เพราะใช้ร่วมกับโค้ดส่วนลดไม่ได้")
      await expect(dialog).toContainText(PUBTEN)
      await expect(page.getByTestId("public-promo-confirm-cancel")).toBeFocused()
      await expectThai(page, ["public-promo-confirm-apply", "public-promo-confirm-cancel"])
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        "390: scrollWidth ≤ innerWidth"
      ).toBe(true)
      await animationsDone(page)
      await evidence("02-cart-flash-confirm-390")
    })

    await step("ยกเลิก → กลับหน้ารายการ ไม่มี request ใส่โค้ด ราคายังเป็นราคาแฟลช", async () => {
      await page.getByTestId("public-promo-confirm-cancel").click()
      await expect(page.getByTestId("public-promo-confirm")).toHaveCount(0)
      // กฎข้อ 218b: กลับหน้ารายการในกล่องเดิม + focus ปุ่มการ์ดเดิม
      await expect(page.getByTestId("discount-dialog")).toBeVisible()
      await expect(card(page, PUBTEN).getByTestId("public-promo-apply")).toBeFocused()
      // เผื่อเวลาให้ request ที่ (ไม่ควร) เกิดออกไปก่อนนับ
      await page.waitForTimeout(1_000)
      expect(applyRequests, "ยกเลิกแล้วไม่มี request ใส่โค้ด").toEqual([])
      await expect(subtotal(page)).toHaveAttribute("data-value", `${FLASH_PRICE}`)
      await expect(page.getByTestId("discount-row")).toHaveCount(0)
    })

    await step("ESC ปิดกล่อง แล้วเปิดใหม่ทันทีระหว่าง animation ปิด → helper ต้องกดเปิดจริง (qa #1115)", async () => {
      await page.keyboard.press("Escape")
      await openDiscountDialog(page)
      // เผื่อเวลาให้ animation ปิด (200ms) จบ — ถ้า helper ไม่ได้กดเปิด dialog จะถูกถอดไปตรงนี้
      await page.waitForTimeout(500)
      await expect(page.getByTestId("discount-dialog")).toHaveAttribute("data-state", "open")
      await expect(card(page, PUBTEN)).toBeVisible()
    })

    await step("1280: คลิกอีกครั้ง → ยืนยัน → discount-row มี PUBTEN และ flash-not-combinable", async () => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await evidence("03-cart-flash-before-1280")
      await card(page, PUBTEN).getByTestId("public-promo-apply").click()
      await expect(page.getByTestId("public-promo-confirm")).toBeVisible()
      await animationsDone(page)
      await evidence("04-cart-flash-confirm-1280")
      // กฎข้อ 218b: คลิกนอกกล่อง (มุมซ้ายบนของ overlay) ที่หน้ายืนยัน → ยังเปิดที่หน้ายืนยัน
      await page.mouse.click(5, 5)
      await page.waitForTimeout(500)
      await expect(page.getByTestId("discount-dialog").getByTestId("public-promo-confirm")).toBeVisible()
      expect(applyRequests, "คลิกนอกกล่องแล้วไม่มี request ใส่โค้ด").toEqual([])
      await clickAndWaitApply(page, page.getByTestId("public-promo-confirm-apply"))
      await expect(page.getByTestId("public-promo-confirm")).toHaveCount(0)
      await expect(page.getByTestId("discount-row").filter({ hasText: PUBTEN })).toHaveCount(1)
      // CORE-N35 (กฎข้อ 217f): ใส่สำเร็จ → discount-dialog ปิด
      await expect(page.getByTestId("discount-dialog")).toHaveCount(0)
      // CORE-N46 (กฎข้อ 225, AC-690): กล่องปิดแล้ว focus อยู่ที่ปุ่มเปิดกล่อง ไม่ตกที่ body
      await expect(page.getByTestId("add-discount-button")).toBeFocused()
      await expect(page.getByTestId("flash-not-combinable")).toBeVisible()
      await expect(subtotal(page)).toHaveAttribute("data-value", `${PRICE}`)
      // CORE-N46: focus ยังอยู่ที่ปุ่มเดิมหลัง cart refresh (ราคาเปลี่ยนแล้ว — server action revalidate หน้า)
      await expect(page.getByTestId("add-discount-button")).toBeFocused()
      await evidence("05-cart-flash-code-applied-1280")
    })

    await step("ลบโค้ด (ราคาแฟลชกลับ) แล้วพิมพ์ PUBTEN ในฟอร์มเอง → ใส่ได้โดยไม่มีหน้ายืนยัน (กฎข้อ 215d)", async () => {
      await clickAndWaitApply(
        page,
        page.getByTestId("discount-row").filter({ hasText: PUBTEN }).getByTestId("remove-discount-button")
      )
      await expect(page.getByTestId("discount-row")).toHaveCount(0)
      await expect(subtotal(page)).toHaveAttribute("data-value", `${FLASH_PRICE}`)
      await page.reload()
      await openDiscountDialog(page)
      await expect(card(page, PUBTEN).getByTestId("public-promo-apply")).toBeEnabled()
      // AC-658 helper: กรอก + ใช้โค้ด แล้วคืนเมื่อ dialog ปิด (สำเร็จ) — ไม่ผ่านหน้ายืนยัน
      await applyDiscountCode(page, PUBTEN)
      await expect(page.getByTestId("discount-dialog")).toHaveCount(0)
      await expect(page.getByTestId("discount-row").filter({ hasText: PUBTEN })).toHaveCount(1)
      await expect(page.getByTestId("public-promo-confirm")).toHaveCount(0)
      await expect(page.getByTestId("flash-not-combinable")).toBeVisible()
    })
  } finally {
    await endFlashCampaign(request, admin, campaignId)
    await deleteAllThenExpectOk(request, admin, ids.map((id) => `/admin/promotions/${id}`))
  }
})
