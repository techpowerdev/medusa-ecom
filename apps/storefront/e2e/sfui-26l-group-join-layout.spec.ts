import { expect, test } from "./support/fixtures"
import { addAddresses, poolGroup } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, createCustomer, signInAs } from "./support/medusa"

// SFUI-26l (spec 09 กฎ 99, 107b; qa #741 D1): แถวในรายการที่เลือกของหน้ากลุ่มคงหน้าตาเดิมของ develop หลังย้ายช่องจำนวนเข้า Controller + Field
// ค่าที่คาด = computed style ของ develop (native input `w-20`, ตัวอักษร 16px ทุกขนาดจอ; แถวสูงเท่าส่วนชื่อ/ราคา ไม่ถูกช่องจำนวนบีบ)
// — Field แนวตั้งของ shadcn ให้ลูกเต็มความกว้าง ([&>*]:w-full) ถ้าไม่กำหนดความกว้างที่ Field ช่องจะขยายจนชื่อสินค้าเหลือคอลัมน์ตัวอักษรเดียว

for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 720 },
]) {
  test(`${viewport.width}px: แถว group-selection-item — ช่องจำนวนกว้าง 80px ตัวอักษร 16px และชื่อสินค้าไม่ถูกบีบ`, async ({
    page,
    request,
    baseURL,
    evidence,
  }) => {
    test.setTimeout(120_000)
    await page.setViewportSize(viewport)
    const ctx = await poolGroup(request, { max_units_per_person: 5 })
    const customer = await createCustomer(request, ctx.pk)
    await addAddresses(request, ctx.pk, customer, [
      { first_name: "สมชาย", last_name: "ใจดี", address_1: "1 ถนนสุขุมวิท", city: "กรุงเทพ", postal_code: "10110", phone: "0811111111" },
    ])
    await signInAs(page.context(), baseURL!, customer)
    await page.goto(`/${CC}/g/${ctx.token}`)

    await page.getByTestId("group-options").getByTestId("option-button").filter({ hasText: /^S$/ }).click()
    await page.getByTestId("group-add-variant").click()
    const row = page.getByTestId("group-selection-item")
    await expect(row).toHaveCount(1)

    const quantity = row.getByTestId("group-selection-quantity")
    const style = await quantity.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { width: cs.width, fontSize: cs.fontSize }
    })
    expect(style, "ช่องจำนวนเท่า native input เดิม (w-20, 16px)").toEqual({ width: "80px", fontSize: "16px" })

    const title = row.getByTestId("group-selection-title")
    const [rowBox, titleBox, quantityBox] = await Promise.all([row.boundingBox(), title.boundingBox(), quantity.boundingBox()])
    // แถวสูงไม่เกินส่วนที่สูงที่สุดของแถว (ชื่อ+ราคา หรือ ช่อง/ปุ่ม 36px) — ถูกบีบ = ชื่อหลายสิบบรรทัด
    const info = await row.locator("[data-testid='group-selection-title']").evaluate((el) => el.parentElement!.getBoundingClientRect().height)
    expect(rowBox!.height, "ความสูงแถว").toBeLessThanOrEqual(Math.max(info, 36) + 1)
    expect(info, "ส่วนชื่อ/ราคาไม่เกิน 3 บรรทัด").toBeLessThanOrEqual(80)
    expect(titleBox!.width, "ชื่อสินค้ากว้างกว่าช่องจำนวน").toBeGreaterThan(quantityBox!.width)
    // ช่องจำนวนอยู่แถวเดียวกับชื่อ (ไม่ล้น/ไม่ตกบรรทัด) และหน้าไม่ล้นแนวนอน
    expect(quantityBox!.y).toBeLessThan(rowBox!.y + rowBox!.height)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await evidence(`01-selection-row-${viewport.width}`)
  })
}
