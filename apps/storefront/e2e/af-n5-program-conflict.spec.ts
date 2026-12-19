import { Page } from "@playwright/test"

import { ADMIN_UI_OPTIONS, adminText, loginAdmin, rowAction } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders, ok } from "./support/medusa"

// AF-N5 (spec 05 กฎ 57a, AC-392): ฟอร์มแก้โปรแกรมส่ง expected_updated_at = updated_at ที่โหลดตอนเปิด Drawer
// แอดมินอีกคนบันทึกก่อน (API) → Save ได้ 409 → toast ให้โหลดใหม่ (i18n `programForm.conflict`) ค่าของอีกคนไม่ถูกทับ;
// ปิดแล้วเปิดแก้ใหม่ (โหลดค่าล่าสุด — กฎ 56b) → Save สำเร็จ
// menuitem ของ ActionMenu / ปุ่ม Cancel ใน Drawer หาด้วย role + ชื่อ (ข้อยกเว้นของ testid — ADR-018); toast ไม่มี testid (แบบ AC-46)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate", taskId: "AF-N5" },
})

const PROGRAMS = "/admin/affiliate/programs"
const DAY = 24 * 60 * 60 * 1000

const uniqueTag = () => `afn5${Date.now()}${Math.random().toString(36).slice(2, 8)}`
const drawer = (page: Page) =>
  page.getByRole("dialog", { includeHidden: true }).and(page.getByTestId("affiliate-program-drawer"))

test("AC-392: อีกคนแก้โปรแกรมขณะ Drawer เปิดค้าง → Save ได้ 409 + toast ให้โหลดใหม่ ไม่ทับค่า; เปิดแก้ใหม่แล้ว Save ผ่าน", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const name = `AF-N5 ${uniqueTag()}`
  const { program } = await ok(
    await request.post(`${BACKEND_URL}${PROGRAMS}`, {
      headers: admin,
      data: {
        name,
        starts_at: new Date(Date.now() + 10 * DAY).toISOString(),
        ends_at: new Date(Date.now() + 20 * DAY).toISOString(),
        commission_value: 5,
        scope: { all: true },
      },
    }),
    "สร้าง program",
  )
  const path = `${PROGRAMS}/${program.id}`
  const row = page.getByTestId("affiliate-programs-table").getByRole("row").filter({ hasText: name })
  const conflictToast = page
    .locator("[data-sonner-toast]")
    .filter({ hasText: adminText("en", "ecom-affiliate", "programForm.conflict") })
  const saveResponse = () =>
    page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === path)

  try {
    await step("เปิด Edit จากเมนูของแถว → Drawer แสดงค่าที่โหลดมา", async () => {
      await loginAdmin(page)
      await page.goto(`${BACKEND_URL}/app/affiliate`)
      await (await rowAction(row, "affiliate-program-row-actions", "Edit")).click()
      await expect(drawer(page)).toBeVisible()
      await expect(drawer(page).getByTestId("affiliate-program-field-name")).toHaveValue(name)
    })

    await step("อีกคนเปลี่ยนชื่อผ่าน API แล้วหน้านี้แก้ค่าคอมและกด Save → 409 + toast โหลดใหม่, Drawer ยังเปิด", async () => {
      await ok(await request.post(`${BACKEND_URL}${path}`, { headers: admin, data: { name: `${name} other` } }), "อีกคนแก้")
      await drawer(page).getByTestId("affiliate-program-field-commission_value").fill("9")
      const saved = saveResponse()
      await drawer(page).getByTestId("affiliate-program-save").click()
      const res = await saved
      expect(res.status()).toBe(409)
      expect(res.request().postDataJSON()).toHaveProperty("expected_updated_at", program.updated_at)
      await expect(conflictToast).toBeVisible()
      await expect(drawer(page)).toBeVisible()
      await evidence("01-conflict-toast")
    })

    await step("ค่าของอีกคนไม่ถูกทับ (ชื่อใหม่, ค่าคอม 5 เดิม)", async () => {
      const { program: stored } = await ok(await request.get(`${BACKEND_URL}${path}`, { headers: admin }), "อ่าน program")
      expect(stored.name).toBe(`${name} other`)
      expect(Number(stored.commission_value)).toBe(5)
    })

    await step("ปิด Drawer (ทิ้งการแก้) แล้วเปิด Edit ใหม่ → ค่าล่าสุด; Save → 200 และ Drawer ปิด", async () => {
      await page.keyboard.press("Escape")
      await page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click()
      await expect(drawer(page)).toHaveCount(0)
      const fresh = page.getByTestId("affiliate-programs-table").getByRole("row").filter({ hasText: `${name} other` })
      await (await rowAction(fresh, "affiliate-program-row-actions", "Edit")).click()
      await expect(drawer(page).getByTestId("affiliate-program-field-name")).toHaveValue(`${name} other`)
      await drawer(page).getByTestId("affiliate-program-field-commission_value").fill("9")
      const saved = saveResponse()
      await drawer(page).getByTestId("affiliate-program-save").click()
      expect((await saved).status()).toBe(200)
      await expect(drawer(page)).toHaveCount(0)
    })
  } finally {
    const res = await request.delete(`${BACKEND_URL}${path}`, { headers: admin })
    expect(res.ok(), `ลบ program ${program.id}`).toBe(true)
  }
})
