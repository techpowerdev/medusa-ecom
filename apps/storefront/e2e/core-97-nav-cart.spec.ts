import type { APIRequestContext, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  createCustomer,
  publishableKey,
  signInAs,
} from "./support/medusa"

// CORE-97 (spec 01 กฎข้อ 153, AC-194): ตะกร้าใน nav — (a) Tab หยุดที่ "ตะกร้า" 1 ครั้ง (ลิงก์อยู่ใน PopoverAnchor ไม่ซ้อนปุ่ม —
// regression lock ของ SFUI-3c) และ hover ยังเปิด dropdown; (b) logout แล้วป้ายไม่ค้างจำนวนของ cart เดิม
test.use({ evidenceTarget: { feature: "core", taskId: "CORE-97" } })

async function signedInWithCart({ page, request, baseURL }: { page: Page; request: APIRequestContext; baseURL: string }) {
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(page.context(), baseURL, customer)
  const cartId = await cartReadyForPayment(request, pk, customer, { quantity: 1 })
  await page.context().addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL }])
}

test.describe("AC-194: ตะกร้าใน nav (กฎข้อ 153)", () => {
  test("(a) Tab ผ่าน nav หยุดที่ตะกร้า 1 ครั้ง และ hover ยังเปิด dropdown", async ({ page, request, baseURL, evidence }) => {
    await signedInWithCart({ page, request, baseURL: baseURL! })
    await page.goto(`/${CC}`)
    const link = page.getByTestId("nav-cart-link")
    await expect(link).toHaveText("ตะกร้า (1)")

    // เริ่มที่ลิงก์แรกของ header แล้วกด Tab จน focus ออกจาก header — นับจุดหยุดที่อยู่ในกล่องของตะกร้า (anchor ที่ครอบลิงก์)
    const header = page.locator("header")
    await page.getByTestId("nav-store-link").focus()
    const stops: string[] = []
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab")
      const stop = await page.evaluate(() => {
        const active = document.activeElement
        const cart = document.querySelector('[data-testid="nav-cart-link"]')?.parentElement
        if (!active || !document.querySelector("header")?.contains(active)) return null
        return cart?.contains(active) ? `cart:${active.tagName}` : `other:${active.getAttribute("data-testid") ?? active.tagName}`
      })
      if (stop === null) break
      stops.push(stop)
    }
    await expect(header).toBeVisible()
    expect(stops.filter((s) => s.startsWith("cart:")), `จุดหยุดใน nav: ${stops.join(", ")}`).toEqual(["cart:A"])

    await link.focus()
    await expect(link).toBeFocused()
    await evidence("01-tab-cart-link")

    await link.hover()
    await expect(page.getByTestId("nav-cart-dropdown")).toBeVisible()
    await expect(page.getByTestId("cart-item")).toHaveCount(1)
  })

  test("(b) login มี cart 1 ชิ้น → logout → ป้ายไม่ค้าง (1)", async ({ page, request, baseURL, evidence }) => {
    await signedInWithCart({ page, request, baseURL: baseURL! })
    // หน้า static: CartDropdown อ่าน cart ใน browser (client cart)
    await page.goto(`/${CC}`)
    const link = page.getByTestId("nav-cart-link")
    await expect(link).toHaveText("ตะกร้า (1)")

    // ไปหน้าบัญชีแบบ client navigation — CartDropdown ไม่ remount จึงยังถือ client cart เดิม
    await page.getByTestId("nav-account-link").click()
    await expect(page.getByTestId("account-page")).toBeVisible()
    await expect(link).toHaveText("ตะกร้า (1)")

    await page.getByTestId("logout-button").filter({ visible: true }).click()
    await expect(page.getByTestId("login-page")).toBeVisible()
    await expect(link).toHaveText("ตะกร้า (0)")
    // qa #703: จำนวน 1 → 0 จากการ logout ไม่ใช่การแก้ cart → แผงต้องไม่เปิดเอง (เดิมเปิด "ตะกร้าของคุณยังว่างอยู่" ~5 วินาที)
    // รอ 2 frame หลังป้ายเป็น (0) ให้ effect ของ commit นั้น (ที่เคยเปิดแผง) รันและ render ครบก่อนตรวจ — ไม่ผ่านเพราะตรวจเร็วกว่า effect
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await expect(page.getByTestId("nav-cart-dropdown")).toHaveCount(0)
    await evidence("02-after-logout")
    await expect(page.getByTestId("nav-cart-dropdown")).toHaveCount(0)
  })
})
