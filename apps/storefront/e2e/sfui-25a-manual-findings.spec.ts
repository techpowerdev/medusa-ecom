import { Locator, Page } from "@playwright/test"

import { createActiveAffiliate } from "./support/affiliate"
import { expect, test } from "./support/fixtures"
import { addAddresses, poolGroup } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, adminHeaders, createCustomer, publishableKey, signInAs } from "./support/medusa"

// SFUI-25a: spec 09 AC-78 (กฎ 88 — กล่อง "มีคำถาม?" ชิดซ้ายที่ < small), AC-79 (กฎ 89 — Enter ใน search drawer ไป /search?q=),
// AC-80 (กฎ 90 — ตัวเลือกจำนวน /g ตาม max_units_per_person), AC-81 (กฎ 91 — หัว/เมนู portal affiliate ที่ < sm) · หาด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r51", taskId: "SFUI-25a" } })

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 375, height: 812 },
] as const

const box = async (el: Locator) => (await el.boundingBox())!

/** left ของข้อความแรกใน element (Range) — ไม่นับ padding ของปุ่ม */
const textLeft = (el: Locator) =>
  el.evaluate((node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return range.getClientRects()[0].left
  })

const noHorizontalScroll = async (page: Page, what: string) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    `${what}: ไม่ล้นแนวนอน`
  ).toBe(true)

test("AC-78: /th/account กล่องมีคำถาม? ชิดซ้ายแนวเนื้อหาที่ 390/375; 1280 คงแถวเดิม", async ({ page, context, request, baseURL, evidence }) => {
  const pk = await publishableKey(request, await adminHeaders(request))
  await signInAs(context, baseURL!, await createCustomer(request, pk))
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/account`)
    const help = await box(page.getByTestId("account-help"))
    const link = await box(page.getByTestId("account-help-link"))
    const nav = await box(page.getByTestId("mobile-account-nav"))
    expect(Math.abs(help.x - nav.x), `${viewport.width}: account-help ↔ เนื้อหา`).toBeLessThanOrEqual(1)
    expect(Math.abs(link.x - nav.x), `${viewport.width}: account-help-link ↔ เนื้อหา`).toBeLessThanOrEqual(1)
    if (viewport.width === 390) await evidence("01-account-help-390")
  }
  // ≥ small คงเดิม (items-end + justify-between): กล่องซ้ายชิดซ้ายของคอลัมน์ ลิงก์ชิดขวา และขอบล่างตรงกัน
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/${CC}/account`)
  const help = await box(page.getByTestId("account-help"))
  const link = await box(page.getByTestId("account-help-link"))
  const nav = await box(page.getByTestId("account-nav"))
  expect(Math.abs(help.x - nav.x), "1280: account-help ชิดซ้ายเดิม").toBeLessThanOrEqual(1)
  expect(link.x, "1280: ลิงก์อยู่ขวาของกล่อง").toBeGreaterThan(help.x + help.width)
  expect(Math.abs(help.y + help.height - (link.y + link.height)), "1280: ขอบล่างตรงกัน (items-end)").toBeLessThanOrEqual(1)
})

// SFUI-N6 (spec 09 กฎ 120 สาเหตุ (ข)): URL เปลี่ยนเมื่อ payload RSC ของ /th/search?q= มาครบ — หน้านั้นรอ backend ต่อกัน 4 ครั้ง
// (region → POST /store/search → GET /store/products → GET /store/flash-sales/active) ซึ่งช้าได้หลายวินาทีเมื่อเครื่องรับโหลด
// (CI: ไม่เปลี่ยนภายใน 5 วิ แล้ว retry ผ่าน; ในเครื่อง 6 worker พร้อมกัน วัด Enter → URL ได้สูงสุด 16.3 วิ — docs/evidence/r67/SFUI-N6-tests.txt)
const SEARCH_NAV_TIMEOUT = 25_000

test("AC-79: Enter ใน search drawer → /th/search?q= และ drawer ปิด; คำว่าง → ไม่ไปไหน", async ({ page, evidence }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/${CC}/store`)
  await page.getByTestId("nav-search-button").click()
  const input = page.getByTestId("search-input")
  await expect(input).toBeVisible()

  const before = page.url()
  await input.fill("   ")
  await input.press("Enter")
  await expect(page.getByTestId("search-drawer")).toBeVisible()
  expect(page.url(), "คำว่าง → URL ไม่เปลี่ยน").toBe(before)

  await input.fill("เสื้อ")
  const submitted = Date.now()
  await input.press("Enter")
  await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${encodeURIComponent("เสื้อ")}$`), { timeout: SEARCH_NAV_TIMEOUT })
  // บันทึกเวลาจริงบน runner ลง log ของ CI เพื่อปรับ SEARCH_NAV_TIMEOUT ตามค่าที่วัดได้
  console.log(`SFUI-N6 AC-79 Enter → /${CC}/search?q=: ${Date.now() - submitted}ms`)
  await expect(page.getByTestId("search-page-title")).toContainText("เสื้อ")
  await expect(page.getByTestId("search-drawer")).toHaveCount(0)
  await evidence("02-search-enter")
})

test("AC-80: /th/g/<token> ของแคมเปญ max_units_per_person=2 → ตัวเลือกจำนวน 2 ตัว และเพิ่มครบ 2 ชิ้นแล้วปุ่มเพิ่ม disabled", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  test.setTimeout(120_000)
  const ctx = await poolGroup(request, { max_units_per_person: 2 })
  const customer = await createCustomer(request, ctx.pk)
  await addAddresses(request, ctx.pk, customer, [
    { first_name: "สมชาย", last_name: "ใจดี", address_1: "1 ถนนสุขุมวิท", city: "กรุงเทพ", postal_code: "10110", phone: "0811111111" },
  ])
  await signInAs(context, baseURL!, customer)
  await page.goto(`/${CC}/g/${ctx.token}`)

  const quantity = page.getByTestId("group-quantity")
  await quantity.click()
  await expect(page.getByTestId("group-quantity-option")).toHaveCount(2)
  await page.getByTestId("group-quantity-option").last().click()
  await expect(quantity).toHaveAttribute("data-value", "2")

  await page.getByTestId("group-options").getByTestId("option-button").filter({ hasText: /^S$/ }).click()
  await page.getByTestId("group-add-variant").click()
  await expect(page.getByTestId("group-selection-quantity")).toHaveValue("2")
  await expect(page.getByTestId("group-add-variant")).toBeDisabled()
  await expect(quantity).toBeDisabled()
})

test("AC-81: portal affiliate ที่ 390/375 ปุ่มออกจากระบบตรงขอบชื่อ และเมนู 5 รายการบรรทัดเดียว; 1280 หัวแถวเดียว", async ({
  page,
  request,
  evidence,
}) => {
  const affiliate = await createActiveAffiliate(request, await adminHeaders(request), { prefix: "e2e-sfui25a", firstName: "Sfui", lastName: "Manual" })
  await page.goto(`/${CC}/affiliate/login`)
  await page.getByTestId("affiliate-login-email").fill(affiliate.email)
  await page.getByTestId("affiliate-login-password").fill(affiliate.password)
  await page.getByTestId("affiliate-login-submit").click()
  await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`))

  const navIds = ["products", "programs", "earnings", "payouts", "profile"].map((n) => `affiliate-nav-${n}`)
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport)
    await page.goto(`/${CC}/affiliate`)
    const name = page.getByTestId("affiliate-header-name")
    await expect(name).toBeVisible()
    const nameLeft = (await box(name)).x
    expect(Math.abs((await textLeft(page.getByTestId("affiliate-logout"))) - nameLeft), `${viewport.width}: ข้อความออกจากระบบ ↔ ชื่อ`).toBeLessThanOrEqual(1)
    const tops = await Promise.all(navIds.map(async (id) => (await box(page.getByTestId(id))).y))
    for (const [i, top] of tops.entries()) {
      expect(Math.abs(top - tops[0]), `${viewport.width}: ${navIds[i]} บรรทัดเดียวกับรายการแรก`).toBeLessThanOrEqual(1)
    }
    await noHorizontalScroll(page, `portal ${viewport.width}`)
    if (viewport.width === 390) await evidence("03-affiliate-portal-390")
  }

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/${CC}/affiliate`)
  const name = await box(page.getByTestId("affiliate-header-name"))
  const logout = await box(page.getByTestId("affiliate-logout"))
  expect(logout.x, "1280: ปุ่มอยู่ขวาของชื่อ").toBeGreaterThan(name.x + name.width)
  expect(Math.abs(logout.y + logout.height / 2 - (name.y + name.height / 2)), "1280: แถวเดียว").toBeLessThanOrEqual(8)
})
