import { Locator, Page } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  fulfillAndShip,
  placeOrder,
  publishableKey,
  seededReturnReasonId,
  signInAs,
} from "./support/medusa"
import { chooseOption } from "./support/select"

// SFUI-25b: spec 09 AC-82 (กฎ 92 — หัว order details ไม่ตัดคำที่ < small) + AC-83 (กฎ 93 — error ของฟอร์มขอคืนหายเมื่อเลือกจำนวน
// และหน้ารายละเอียดแสดงคำขอคืนที่รออยู่จาก `items.detail.return_requested_quantity`) · หาด้วย data-testid เท่านั้น
// CORE-N24 (spec 01 กฎ 204, AC-575): ร้านมี return reason (migration script CORE-N23) → ต้องเลือกเหตุผลก่อนส่ง
test.use({ evidenceTarget: { feature: "r51", taskId: "SFUI-25b" }, viewport: { width: 1280, height: 800 } })

/** จำนวนบรรทัดของข้อความใน element — Range.getClientRects ของ text node (ไม่นับ icon) แยกบรรทัดเมื่อ top ต่างกัน > 4px */
const lineCount = (el: Locator) =>
  el.evaluate((node) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    const tops: number[] = []
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (!text.textContent?.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(text)
      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width > 0 && !tops.some((top) => Math.abs(top - rect.top) <= 4)) tops.push(rect.top)
      }
    }
    return tops.length
  })

const centerY = async (el: Locator) => {
  const box = (await el.boundingBox())!
  return box.y + box.height / 2
}

async function expectHeader(page: Page, width: number) {
  const heading = page.getByTestId("order-details-heading")
  const back = page.getByTestId("back-to-overview-button")
  await expect(heading).toBeVisible()
  if (width < 1024) {
    expect(await lineCount(heading), `${width}: หัวข้อบรรทัดเดียว`).toBe(1)
    expect(await lineCount(back), `${width}: ลิงก์กลับบรรทัดเดียว`).toBe(1)
  } else {
    expect(Math.abs((await centerY(heading)) - (await centerY(back))), "1280: แถวเดียว").toBeLessThanOrEqual(4)
  }
}

test("AC-82, AC-83: หัว order details ไม่ตัดคำ, error ของฟอร์มขอคืนหายเมื่อเลือกจำนวน และหน้ารายละเอียดแสดงคำขอคืน", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const customer = await createCustomer(request, pk)
  const order = await placeOrder(request, pk, customer)
  await signInAs(context, baseURL!, customer)
  await fulfillAndShip(request, admin, order.id)
  const details = `/${CC}/account/orders/details/${order.id}`

  await step("AC-82: หัวข้อ + ลิงก์กลับที่ 390 / 375 บรรทัดเดียวต่ออัน, 1280 แถวเดียว; ยังไม่มีคำขอ → ไม่มี order-return-requested", async () => {
    for (const [width, height] of [
      [390, 844],
      [375, 812],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height })
      await page.goto(details)
      await expectHeader(page, width)
      await expect(page.getByTestId("order-return-requested")).toHaveCount(0)
      if (width === 390) await evidence("01-order-details-header-390")
    }
  })

  await step("AC-83: ส่งโดยไม่เลือก → error → เลือกจำนวน 1 → error หาย → ส่งสำเร็จ", async () => {
    await page.goto(`${details}/return`)
    await page.getByTestId("return-submit-button").click()
    await expect(page.getByTestId("return-error")).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId("return-error")).toHaveText(/[฀-๿]/)
    await chooseOption(page.getByTestId("return-item").first().getByTestId("return-item-quantity"), "1")
    await expect(page.getByTestId("return-error")).toHaveCount(0)
  })

  await step("AC-575 (CORE-N24): ไม่เลือกเหตุผล → return-item-reason-error + aria-invalid → เลือกเหตุผล → error หาย → ส่งสำเร็จ", async () => {
    const row = page.getByTestId("return-item").first()
    const reason = row.getByTestId("return-item-reason")
    await page.getByTestId("return-submit-button").click()
    const reasonError = row.getByTestId("return-item-reason-error")
    await expect(reasonError).toBeVisible({ timeout: 30_000 })
    await expect(reasonError).toHaveText(/[\u0E00-\u0E7F]/)
    await expect(reason).toHaveAttribute("aria-invalid", "true")
    await expect(reason).toBeFocused()
    await expect(page.getByTestId("return-error")).toHaveCount(0)
    await chooseOption(reason, await seededReturnReasonId(request, admin))
    await expect(reasonError).toHaveCount(0)
    await page.getByTestId("return-submit-button").click()
    await expect(page.getByTestId("order-return-success")).toBeVisible({ timeout: 30_000 })
  })

  await step("AC-83: หน้ารายละเอียดมี order-return-requested ที่มีเลข 1 และอักษรไทย (POST /store/returns ของ Medusa)", async () => {
    await page.goto(details)
    const requested = page.getByTestId("order-return-requested")
    await expect(requested).toBeVisible()
    await expect(requested).toHaveText(/[฀-๿]/)
    await expect(requested).toContainText("1")
    await evidence("02-order-return-requested")
  })
})
