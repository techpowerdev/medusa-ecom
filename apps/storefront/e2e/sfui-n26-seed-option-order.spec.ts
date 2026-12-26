import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"

// SFUI-N26 (spec 09 กฎ 138c, AC-755 — qa #1170): สินค้าตัวอย่างจาก seed ตั้ง `rank` ของค่า "ขนาด" ตามลำดับไซซ์ → PDP แสดงปุ่ม S, M, L
// (ค่าข้อความที่ไม่มี rank คงลำดับที่ API คืน — กฎ 136b — ก่อนแก้เห็น L, M, S) · อ่านอย่างเดียว ไม่สร้าง/แก้ข้อมูล
// seed ไม่แก้สินค้าที่มีอยู่แล้ว (spec 01 กฎข้อ 17) → DB ที่ seed ก่อน SFUI-N26 ไม่มี rank (CI seed ใหม่ทุก run)
test.use({ evidenceTarget: { feature: "r80", taskId: "SFUI-N26" } })

const SAMPLES = [
  { handle: "t-shirt", sizes: ["S", "M", "L"] },
  { handle: "sweatshirt", sizes: ["M", "L"] },
]

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`AC-755 สินค้าตัวอย่างจาก seed → ปุ่มขนาดเรียงตามไซซ์ (${viewport.width})`, async ({ page, step, evidence }) => {
    await page.setViewportSize(viewport)
    for (const { handle, sizes } of SAMPLES) {
      await step(`${handle}: ปุ่มขนาดเรียง ${sizes.join(", ")}`, async () => {
        await page.goto(`/${CC}/products/${handle}`)
        await expect(page.getByTestId("product-options").getByTestId("option-button")).toHaveText(sizes)
        await evidence(`01-${handle}-${viewport.width}`)
      })
    }
  })
}
