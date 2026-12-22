import type { Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"
import { THAI } from "./support/thai-text"

// CORE-N2 (spec 01 กฎข้อ 183, AC-483): ส่วน "การชำระเงิน" ของหน้า order ทุกความกว้าง ≥ 320 —
// ชื่อวิธีชำระ (payment-method) อยู่บรรทัดเดียว (develop ที่ 390 ตัด "ชำระเงินแบบแมน / นวล" เพราะคอลัมน์ w-1/3 แคบกว่าคำ)
// และกล่องของส่วนนี้ไม่ล้นแนวนอน; ข้อความเท่าเดิม (order จ่ายแบบ manual — pp_system_default ของ seed)
test.use({ evidenceTarget: { feature: "r65", taskId: "CORE-N2" } })

const MANUAL_TITLE = "ชำระเงินแบบแมนนวล"
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
]

/** top (ปัด 1px) ของทุกกล่องข้อความใน payment-method (Range) + การล้นของกล่องที่ครอบส่วน "การชำระเงิน" */
async function measure(page: Page) {
  return page.getByTestId("payment-method").evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const tops = Array.from(range.getClientRects())
      .filter((r) => r.width > 0)
      .map((r) => Math.round(r.top))
    const section = document.querySelector('[data-testid="payment-details-heading"]')!.parentElement!
    return {
      lines: new Set(tops).size,
      boxes: tops.length,
      scrollWidth: section.scrollWidth,
      clientWidth: section.clientWidth,
    }
  })
}

test("AC-483: ชื่อวิธีชำระอยู่บรรทัดเดียวและส่วนการชำระเงินไม่ล้นที่ 1280/390/320", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  const { id } = await placeOrder(request, pk, customer)

  let amountText: string | null = null
  for (const viewport of VIEWPORTS) {
    await step(`${viewport.width}px: ส่วนการชำระเงินของหน้า order confirmed`, async () => {
      await page.setViewportSize(viewport)
      await page.goto(`/${CC}/order/${id}/confirmed`)
      const method = page.getByTestId("payment-method")
      const amount = page.getByTestId("payment-amount")
      await expect(method).toBeVisible()
      await page.evaluate(() => document.fonts.ready)

      await expect(method).toHaveText(MANUAL_TITLE)
      const text = await amount.textContent()
      expect(text, "payment-amount เป็นภาษาไทย").toMatch(THAI)
      // ค่าเดียวกันทุกความกว้าง (วัดครั้งแรกที่ 1280 ซึ่งหน้าตาเดิม)
      amountText ??= text
      expect(text, "payment-amount เท่าเดิม").toBe(amountText)

      const m = await measure(page)
      expect(m.boxes, "มีกล่องข้อความของ payment-method").toBeGreaterThan(0)
      expect(m.lines, "payment-method บรรทัดเดียว (ไม่ตัดกลางคำ)").toBe(1)
      expect(m.scrollWidth, "ส่วนการชำระเงินไม่ล้นแนวนอน").toBeLessThanOrEqual(m.clientWidth)

      await page.getByTestId("payment-details-heading").scrollIntoViewIfNeeded()
      if (viewport.width !== 1280) await evidence(`0${VIEWPORTS.indexOf(viewport)}-payment-details-${viewport.width}`)
    })
  }
})
