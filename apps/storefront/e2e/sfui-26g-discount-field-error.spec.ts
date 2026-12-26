import { PROMOTION_FAILED } from "../src/lib/forms/discount"
import { actionErrorMessage } from "../src/lib/util/action-result"
import { expect, test } from "./support/fixtures"
import { openDiscountDialog } from "./support/discount"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"
import { addToCartFromPdp } from "./support/server-action"
import { THAI } from "./support/thai-text"

// SFUI-26g (spec 09 กฎ 94 แถว 26g, 102d; AC-267 — session หลัก 2026-12-02 Q2 = ค): ฟอร์มโค้ดส่วนลดใช้ useActionForm
// error ของการใส่โค้ด = FieldError (`promotion-error`) ของ `discount-input` ใน `[data-slot="field"]` เดียวกัน
test.use({ evidenceTarget: { feature: "storefront-forms-r57", taskId: "SFUI-26g" } })

test("AC-267: โค้ดที่ไม่มี → promotion-error เป็น FieldError ของ discount-input; แก้ค่าแล้ว aria-invalid หาย", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/products/t-shirt`)
  await addToCartFromPdp(page, { request, pk, customer })
  await page.goto(`/${CC}/checkout?step=address`)

  const input = page.getByTestId("discount-input")
  const apply = page.getByTestId("discount-apply-button")

  await step("เปิดช่องโค้ด → ไม่บังคับ ไม่ aria-invalid ปุ่มตรงแนวช่อง", async () => {
    await openDiscountDialog(page)
    await expect(input).toBeVisible()
    await expect(input).not.toHaveAttribute("required")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(input).not.toHaveAttribute("aria-describedby")
    await expect(page.getByTestId("promotion-error")).toHaveCount(0)
    const [i, b] = [(await input.boundingBox())!, (await apply.boundingBox())!]
    expect(Math.abs(i.y - b.y), "ขอบบนปุ่มตรงกับช่อง").toBeLessThanOrEqual(1)
    expect(Math.abs(i.y + i.height - (b.y + b.height)), "ขอบล่างปุ่มตรงกับช่อง").toBeLessThanOrEqual(1)
  })

  await step("ใส่โค้ดที่ไม่มี → promotion-error ใต้ช่องใน Field เดียวกัน ข้อความตาม actionErrorMessage", async () => {
    await input.fill(`NOPE-SFUI26G-${Date.now()}`)
    await apply.click()
    const error = page.getByTestId("promotion-error")
    await expect(error).toBeVisible()
    await expect(error).toHaveText(actionErrorMessage("failed", PROMOTION_FAILED))
    expect((await error.textContent()) ?? "").toMatch(THAI)
    await expect(error).toHaveAttribute("data-slot", "field-error")
    await expect(error).toHaveCount(1)
    const sameField = await input.evaluate((el) => {
      const err = document.querySelector('[data-testid="promotion-error"]')
      const field = el.closest('[data-slot="field"]')
      return !!field && err?.closest('[data-slot="field"]') === field
    })
    expect(sameField, "promotion-error อยู่ใน [data-slot=field] เดียวกับ discount-input").toBe(true)
    await expect(input).toHaveAttribute("aria-invalid", "true")
    const id = await error.getAttribute("id")
    expect(id).toBeTruthy()
    expect(((await input.getAttribute("aria-describedby")) ?? "").split(/\s+/)).toContain(id)
    await expect(page.getByTestId("discount-input-error")).toHaveCount(0)
    await expect(page.locator('[data-slot="alert"][data-testid="promotion-error"]')).toHaveCount(0)
    const [i, b] = [(await input.boundingBox())!, (await apply.boundingBox())!]
    expect(Math.abs(i.y - b.y), "ปุ่มยังตรงแนวช่องเมื่อมี error ใต้ช่อง").toBeLessThanOrEqual(1)
    await evidence("01-promotion-field-error")
  })

  await step("แก้ค่าช่อง → aria-invalid และ promotion-error หาย", async () => {
    await input.fill("X")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(input).not.toHaveAttribute("aria-describedby")
    await expect(page.getByTestId("promotion-error")).toHaveCount(0)
    await evidence("02-promotion-error-cleared")
  })
})

// SFUI-26g qa D1 (SFUI-5c "ความกว้างช่อง/ปุ่มเท่าเดิม"): FieldError ยาวต้องตัดบรรทัดในคอลัมน์ ไม่ขยายช่องหรือดันปุ่ม
test("AC-267 (D1): promotion-error ไม่ทำให้ช่องกว้างขึ้นหรือปุ่มเลื่อน — cart/checkout ที่ 1280 และ 375", async ({
  page,
  context,
  request,
  baseURL,
  step,
}) => {
  test.setTimeout(240_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const customer = await createCustomer(request, pk)
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/products/t-shirt`)
  await addToCartFromPdp(page, { request, pk, customer })

  const input = page.getByTestId("discount-input")
  const apply = page.getByTestId("discount-apply-button")
  const viewports = [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]
  for (const viewport of viewports) {
    for (const path of ["cart", "checkout?step=address"]) {
      await step(`${path} @${viewport.width}: ช่อง/ปุ่มก่อนและหลัง promotion-error เท่ากัน`, async () => {
        await page.setViewportSize(viewport)
        await page.goto(`/${CC}/${path}`)
        await openDiscountDialog(page)
        await expect(input).toBeVisible()
        await expect(page.getByTestId("promotion-error")).toHaveCount(0)
        const [i0, b0] = [(await input.boundingBox())!, (await apply.boundingBox())!]
        await input.fill(`NOPE-SFUI26G-D1-${Date.now()}`)
        await apply.click()
        await expect(page.getByTestId("promotion-error")).toBeVisible()
        // CORE-N37: ตอน loading ปุ่มใช้ padding `has-[>svg]:px-3` (12px) แล้วกลับ 16px เมื่อจบ — เดิม `transition-all` ของ ui/button ทำให้ค่อยๆ กลับ 150ms
        // (ช่องที่ถูก flex หดขยายชั่วคราวที่ 375 บน Linux); ตั้งแต่ SFUI-N18 (spec 09 กฎ 134) wrapper ไม่ transition padding แล้ว (SFUI-N21 กฎ 135e แก้ comment นี้)
        // → ยังวัดหลังปุ่มพ้น busy และรอ animation ที่เหลือของปุ่ม (ถ้ามี — ไม่มีก็ผ่านทันที) เป็นตาข่ายกันถอยหลัง
        await expect(apply).not.toHaveAttribute("aria-busy")
        await apply.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => undefined))))
        const [i1, b1] = [(await input.boundingBox())!, (await apply.boundingBox())!]
        expect.soft(Math.abs(i1.width - i0.width), `ความกว้างช่อง ${i0.width} → ${i1.width}`).toBeLessThanOrEqual(1)
        expect.soft(Math.abs(b1.x - b0.x), `ตำแหน่ง x ของปุ่ม ${b0.x} → ${b1.x}`).toBeLessThanOrEqual(1)
        expect(Math.abs(i1.y - b1.y), "ปุ่มยังตรงแนวช่อง").toBeLessThanOrEqual(1)
      })
    }
  }
})
