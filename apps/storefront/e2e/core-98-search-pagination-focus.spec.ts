import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"
import { mockFourSearchPages } from "./support/search-mock"

// CORE-98 (spec 01 กฎข้อ 154c, AC-195): `SearchPagination` ของ /store ใช้ลิงก์ (`PaginationLink` ของ shadcn — SFUI-19c)
// → ลิงก์หน้าปัจจุบัน (`aria-current="page"`) อยู่ใน Tab order และหลัง Enter เปลี่ยนหน้า focus อยู่ที่ลิงก์หน้าที่เลือก (ไม่หลุด BODY)
// ลิงก์เลขหน้า (ไม่มี testid ต่อลิงก์) หาด้วย role + ชื่อภายใน `product-pagination` แบบ AC-177
test.use({
  evidenceTarget: { feature: "core", taskId: "CORE-98" },
  viewport: { width: 1280, height: 800 },
})

/** ข้อมูลของ element ที่ focus อยู่: tag, aria-label, aria-current และอยู่ใน nav แบ่งหน้าหรือไม่ */
const activeElement = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const el = document.activeElement
    return {
      tag: el?.tagName ?? "",
      label: el?.getAttribute("aria-label") ?? "",
      current: el?.getAttribute("aria-current") ?? "",
      inPagination: !!el?.closest('[data-testid="product-pagination"]'),
    }
  })

test("AC-195: /store ≥ 2 หน้า → Tab ถึงลิงก์หน้าปัจจุบัน และ Enter ที่หน้า 2 แล้ว focus อยู่ที่ลิงก์หน้า 2", async ({
  page,
  step,
  evidence,
}) => {
  await mockFourSearchPages(page)
  const pagination = page.getByTestId("product-pagination")
  const page1 = pagination.getByRole("link", { name: "หน้า 1", exact: true })
  const page2 = pagination.getByRole("link", { name: "หน้า 2", exact: true })

  await step("Tab จากลิงก์ก่อน nav แบ่งหน้า → หยุดที่ลิงก์หน้า 1 (aria-current=page)", async () => {
    await page.goto(`/${CC}/store`)
    await expect(pagination.getByRole("link")).toHaveCount(4)
    await expect(page1).toHaveAttribute("aria-current", "page")
    // Tab จากต้นเอกสารจนถึง nav แบ่งหน้า (หน้า /store มี element ที่ focus ได้หลายสิบตัว — จำกัดรอบไว้)
    await page.locator("body").focus()
    let reached = await activeElement(page)
    for (let i = 0; i < 200 && !reached.inPagination; i++) {
      await page.keyboard.press("Tab")
      reached = await activeElement(page)
    }
    expect(reached).toEqual({ tag: "A", label: "หน้า 1", current: "page", inPagination: true })
    await expect(page1).toBeFocused()
  })

  await step("Tab อีกครั้ง → ลิงก์หน้า 2; Enter → aria-current ย้ายไปหน้า 2 และ focus อยู่ที่ลิงก์หน้า 2", async () => {
    await page.keyboard.press("Tab")
    await expect(page2).toBeFocused()
    // ผลค้นหาโหลดใหม่หลังเปลี่ยนหน้า → รอ response ของ search แล้วตรวจว่า focus ไม่หลุดไป BODY
    const searched = page.waitForResponse("**/store/search**")
    await page.keyboard.press("Enter")
    await searched
    await expect(page2).toHaveAttribute("aria-current", "page")
    await expect(pagination.locator('[aria-current="page"]')).toHaveCount(1)
    await expect(page).toHaveURL(/page%5D=2|page\]=2/)
    await expect(page2).toBeFocused()
    expect(await activeElement(page)).toEqual({
      tag: "A",
      label: "หน้า 2",
      current: "page",
      inPagination: true,
    })
    await pagination.scrollIntoViewIfNeeded()
    await evidence("store-pagination-focus-page-2-1280")
  })
})
