import { Page } from "@playwright/test"

import { createActiveAffiliate } from "./support/affiliate"
import { expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders } from "./support/medusa"

// AF-28 (spec 05 กฎ 52a, AC-61): ลิงก์แนะนำของหน้า Profile = path `/<countryCode>/r/<code>` แบบเดียวกับ `share_url`
// เมื่อไม่ตั้ง NEXT_PUBLIC_BASE_URL (CI ไม่ตั้ง) แปลงเป็น absolute ด้วย origin ของหน้าใน browser — ข้อความ = ค่าที่คัดลอก
test.use({ evidenceTarget: { feature: "affiliate", taskId: "AF-28" } })

async function login(page: Page, who: { email: string; password: string }) {
  await page.goto(`/${CC}/affiliate/login`)
  await page.getByTestId("affiliate-login-email").fill(who.email)
  await page.getByTestId("affiliate-login-password").fill(who.password)
  await page.getByTestId("affiliate-login-submit").click()
  await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`))
}

test("AC-61: ลิงก์แนะนำใน Profile ขึ้นต้นด้วย origin ของหน้า + /<countryCode>/r/<code> และคัดลอกได้ค่าเดียวกัน", async ({
  page,
  request,
  evidence,
}) => {
  test.skip(!!process.env.NEXT_PUBLIC_BASE_URL, "AC-61 ตรวจกรณีไม่ตั้ง NEXT_PUBLIC_BASE_URL (แบบ CI)")
  const admin = await adminHeaders(request)
  const aff = await createActiveAffiliate(request, admin, { prefix: "e2e-af28" })

  await login(page, aff)
  await page.goto(`/${CC}/affiliate/profile`)
  const expected = `${new URL(page.url()).origin}/${CC}/r/${aff.code}`

  await expect(page.getByTestId("affiliate-default-link")).toHaveText(expected)
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.getByTestId("affiliate-default-link-copy").click()
  await expect(page.getByTestId("affiliate-default-link-status")).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected)
  await evidence("01-profile-link")
})
