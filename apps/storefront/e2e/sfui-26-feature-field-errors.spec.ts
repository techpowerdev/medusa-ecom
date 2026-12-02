import { RETURN_NO_ITEM_MESSAGE } from "../src/lib/forms/return-request"
import { expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  createCustomer,
  fulfillAndShip,
  placeOrder,
  publishableKey,
  signInAs,
} from "./support/medusa"

// SFUI-26h (spec 09 กฎ 94 แถว 26h, 101, 102e; AC-268 (1)): ฟอร์มขอคืนสินค้าบน react-hook-form + zod — ไม่เลือกสักชิ้น
// มี JS: schema ฝั่ง client กันไว้ (ไม่มี request server action) แสดงใน return-error; ไม่มี JS: server action ตรวจ schema เดียวกันแล้วตอบข้อความเดียวกัน
// (ส่วน affiliate ของ AC-268 (2) = SFUI-26i) · หาด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26h" }, viewport: { width: 1280, height: 800 } })

for (const javaScriptEnabled of [true, false]) {
  test.describe(`AC-268 (1) คืนสินค้า (JS ${javaScriptEnabled ? "เปิด" : "ปิด"})`, () => {
    test.use({ javaScriptEnabled })

    test(`AC-268 (1): ทุกแถวจำนวน 0 แล้วส่ง → return-error ข้อความเดิม (JS ${javaScriptEnabled ? "on" : "off"})`, async ({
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

      const actions: string[] = []
      page.on("request", (req) => {
        if (req.method() === "POST" && req.headers()["next-action"] !== undefined) actions.push(req.url())
      })

      await step("เปิดหน้าขอคืน ทุกแถวจำนวน 0 (ค่าเริ่ม) แล้วกดยืนยัน", async () => {
        await page.goto(`/${CC}/account/orders/details/${order.id}/return`)
        const quantities = page.getByTestId("return-item-quantity")
        await expect(quantities.first()).toBeVisible()
        for (const value of await quantities.evaluateAll((els) => els.map((e) => e.textContent?.trim()))) expect(value).toBe("0")
        const form = page.getByTestId("return-request-container").locator("form")
        if (!javaScriptEnabled) {
          // กฎ 101: HTML จาก server ไม่มี novalidate และมี action (ส่งได้แบบไม่มี JS)
          expect(await form.getAttribute("novalidate")).toBeNull()
        }
        await page.getByTestId("return-submit-button").click()
      })

      await step("return-error = ข้อความเดิมของ server; ไม่มีช่องใด aria-invalid; มี JS → ไม่มี request server action", async () => {
        const error = page.getByTestId("return-error")
        await expect(error).toBeVisible({ timeout: 30_000 })
        await expect(error).toHaveText(RETURN_NO_ITEM_MESSAGE)
        await expect(page.getByTestId("order-return-success")).toHaveCount(0)
        await expect(page.getByTestId("return-request-container").locator('[aria-invalid="true"]')).toHaveCount(0)
        if (javaScriptEnabled) expect(actions, "ไม่มี request server action").toEqual([])
        await evidence(javaScriptEnabled ? "01-return-no-item-client-1280" : "02-return-no-item-nojs-1280")
      })
    })
  })
}
