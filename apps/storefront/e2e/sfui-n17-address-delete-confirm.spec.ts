import { ADDRESS_DELETE_FAILED_MESSAGE } from "../src/lib/util/error-message"

import { expect, test } from "./support/fixtures"
import { addAddresses } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import { isServerAction } from "./support/server-action"

// SFUI-N17 (spec 09 กฎ 131, AC-576): ลบที่อยู่ต้องยืนยันใน AlertDialog — Esc ไม่ลบ (focus กลับปุ่ม), ยืนยันแล้วลบ,
// คีย์บอร์ดล้วนลบได้ และลบล้มหลังยืนยัน → address-delete-error + focus กลับปุ่ม (กฎ 124b, 127 — 131c) · หาด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r73", taskId: "SFUI-N17" } })

const ADDRESS = {
  first_name: "สมศรี",
  last_name: "มีสุข",
  address_1: "55 ถนนเพชรบุรี",
  address_2: "มักกะสัน",
  city: "ราชเทวี",
  province: "กรุงเทพมหานคร",
  postal_code: "10400",
  phone: "0812345678",
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
] as const) {
  test(`AC-576 (${viewport.width}px): ลบที่อยู่ต้องยืนยัน — Esc ไม่ลบ, ยืนยันแล้วลบ, คีย์บอร์ดล้วน, ล้มหลังยืนยัน focus กลับปุ่ม`, async ({
    page,
    context,
    request,
    baseURL,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    await page.setViewportSize(viewport)
    const pk = await publishableKey(request, await adminHeaders(request))
    const customer = await createCustomer(request, pk)
    await addAddresses(request, pk, customer, [
      ADDRESS,
      { ...ADDRESS, address_1: "77 ถนนพหลโยธิน" },
    ])
    await signInAs(context, baseURL!, customer)
    await page.goto(`/${CC}/account/addresses`)
    const cards = page.getByTestId("address-container")
    const button = page.getByTestId("address-delete-button").first()
    const dialog = page.getByTestId("address-delete-dialog")
    const confirm = page.getByTestId("address-delete-confirm")
    const error = page.getByTestId("address-delete-error")
    const activeTestId = () =>
      page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName)
    await expect(cards).toHaveCount(2)

    let actions = 0
    page.on("request", (req) => {
      if (isServerAction(req)) actions++
    })

    await step("กดลบ → dialog ยืนยัน (alertdialog) ยังไม่ลบ; Esc → ปิด การ์ดยัง 2 focus กลับ address-delete-button", async () => {
      await button.click()
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAttribute("role", "alertdialog")
      await expect(dialog).toContainText(/[\u0E00-\u0E7F]/)
      await evidence(`dialog-${viewport.width}`)
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(button).toBeFocused()
      await expect(cards).toHaveCount(2)
      expect(actions, "Esc ไม่ส่ง server action").toBe(0)
    })

    await step("คีย์บอร์ด + server action ลบตอบ 500 → address-delete-error และ focus กลับ address-delete-button", async () => {
      let failed = 0
      await page.route("**/*", async (route) => {
        if (failed === 0 && isServerAction(route.request())) {
          failed++
          return route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" })
        }
        return route.fallback()
      })
      await button.focus()
      await page.keyboard.press("Enter")
      await expect(dialog).toBeVisible()
      await expect.poll(activeTestId).toBe("address-delete-cancel")
      await page.keyboard.press("Tab")
      expect(await activeTestId()).toBe("address-delete-confirm")
      await page.keyboard.press("Enter")
      await expect.poll(() => failed).toBe(1)
      await expect(error).toBeVisible({ timeout: 5000 })
      await expect(error).toHaveText(ADDRESS_DELETE_FAILED_MESSAGE)
      await expect(button).not.toHaveAttribute("aria-busy", /.*/)
      await expect(button).toBeFocused()
      expect(await activeTestId()).toBe("address-delete-button")
      await expect(cards).toHaveCount(2)
      await page.unrouteAll({ behavior: "wait" })
      await evidence(`delete-error-${viewport.width}`)
    })

    await step("กดลบ → address-delete-confirm → เหลือ 1", async () => {
      await button.click()
      await confirm.click()
      await expect(dialog).toHaveCount(0)
      await expect(cards).toHaveCount(1, { timeout: 15_000 })
      await expect(error).toHaveCount(0)
    })

    await step("คีย์บอร์ด: Tab ถึงปุ่มลบ → Enter → Tab ถึง address-delete-confirm → Enter → ลบได้ (เหลือ 0)", async () => {
      await page.getByTestId("address-edit-button").first().focus()
      await page.keyboard.press("Tab")
      expect(await activeTestId()).toBe("address-delete-button")
      await page.keyboard.press("Enter")
      await expect(dialog).toBeVisible()
      await expect.poll(activeTestId).toBe("address-delete-cancel")
      await page.keyboard.press("Tab")
      expect(await activeTestId()).toBe("address-delete-confirm")
      await page.keyboard.press("Enter")
      await expect(cards).toHaveCount(0, { timeout: 15_000 })
    })
  })
}
