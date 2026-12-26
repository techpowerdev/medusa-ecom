import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"

// FS-N7 (spec 03 กฎข้อ 60, AC-714): root cause ของ flaky `fs-33-pdp-regular-price.spec.ts:152` (a) 375px (CI #1101) —
// เดิม PDP ใส่ `?v_id=` ด้วย `router.replace` หลัง hydrate = navigation ที่ยิง RSC; navigation นั้น commit ช้าได้ (คิวเดียวกับ server action
// ของข้อมูลแฟลช — CI ช้า) และเมื่อ tree ที่ server ตอบไม่ตรงกับที่คาด Next retry ด้วย scroll ค่าเริ่ม (ไม่สน `scroll: false`) → หน้ากลับขึ้นบนสุด
// หลังผู้ใช้/test เลื่อนลงแล้ว แถบล่าง (`mobile-cart-button`) หายไป · test ถ่วง RSC ของ `?v_id=` (ถ้ามี) ไว้จนเลื่อนลงสุดและแถบล่างขึ้นแล้วจึงปล่อย
// (ลำดับเดียวกับ trace ของ CI ที่ล้ม — ไม่พึ่งจังหวะเครื่อง): ก่อนแก้ล้มทุกครั้ง (scrollY = 0), หลังแก้ไม่มี RSC ของ v_id เลย
test.use({ evidenceTarget: { feature: "r77", taskId: "FS-N7" } })

test("AC-714 375px: ใส่ ?v_id= หลังเลื่อนลงแล้ว ไม่พาหน้ากลับขึ้นบน — แถบล่างยังอยู่ และไม่มี RSC navigation ของ v_id", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })

  let release!: () => void
  const released = new Promise<void>((resolve) => (release = resolve))
  let vidRsc = 0
  // RSC ของ navigation ที่ใส่ v_id (GET ?v_id=…&_rsc=) — ถือไว้จนกว่า test จะปล่อย
  await page.route(
    (url) => url.pathname.endsWith("/products/t-shirt") && url.searchParams.has("v_id") && url.searchParams.has("_rsc"),
    async (route) => {
      vidRsc++
      await released
      await route.continue()
    }
  )

  await page.goto(`/${CC}/products/t-shirt`)
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.getByTestId("mobile-cart-button")).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 10_000 })
  const scrolled = await page.evaluate(() => window.scrollY)
  expect(scrolled, "เลื่อนลงแล้ว").toBeGreaterThan(0)

  release()
  // URL มี v_id = ใส่ query แล้ว (เดิม = navigation commit); รอ 2 frame ให้ scroll handler ของ Next ทำงาน (ถ้ามี) ก่อนวัด
  await expect(page).toHaveURL(/[?&]v_id=variant_/, { timeout: 15_000 })
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  expect(await page.evaluate(() => window.scrollY), "ตำแหน่งเลื่อนไม่ถูกรีเซ็ตเป็นบนสุด").toBe(scrolled)
  await expect(page.getByTestId("mobile-cart-button")).toBeVisible()
  await expect(page.getByTestId("mobile-cart-button")).toBeEnabled()
  expect(vidRsc, "ใส่ v_id ไม่ยิง RSC navigation (History API)").toBe(0)
})
