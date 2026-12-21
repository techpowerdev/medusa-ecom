import type { APIRequestContext, Browser, Page } from "@playwright/test"

import { ADMIN_UI_OPTIONS, adminText, animationsSettled, loginAdmin, rowAction } from "./support/admin"
import { createActiveAffiliate } from "./support/affiliate"
import { syntheticPngBase64 } from "./support/affiliate-payee"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, adminHeaders } from "./support/medusa"

// spec 13 AC-429 (KYC-7b2, กฎ 20): แอดมิน Verify/Reject ข้อมูลผู้รับเงินใน drawer "Payee profile" → portal แสดงสถานะ/เหตุผล;
// affiliate แก้ระหว่างเปิด drawer → 409 AFFILIATE_PAYEE_CHANGED เป็น toast i18n; ปุ่มกดซ้ำได้ request เดียว; ป้าย Pending review ในตาราง
// admin UI ล็อก lng=en (ADR-031) — หาด้วย data-testid ยกเว้น menuitem ของ ActionMenu, searchbox ของ DataTable และปุ่มใน alertdialog ของ usePrompt
// (role + ชื่อภายใน alertdialog แบบ admin-form-discard-prompt — ADR-018); toast ไม่มี testid (แบบ AF-N5) หาจาก `[data-sonner-toast]` + ข้อความ i18n
// ข้อมูลปลอมทั้งหมด (affiliate สมัครผ่าน API + ภาพสังเคราะห์) — title ของ step/ข้อความ expect ไม่มีค่าที่กรอก (spec 07 กฎ 30d4)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 900 },
  evidenceTarget: { feature: "affiliate-payee", taskId: "KYC-7b2" },
})

const NS = "ecom-affiliate"
const REJECT_REASON = "รูปบัตรประชาชนไม่ชัด กรุณาอัปโหลดใหม่"

type Who = { id: string; code: string; email: string; password: string; headers: Record<string, string> }

/** affiliate active ที่ profile ครบ (สมัครด้วย body ใหม่ + อัปเอกสารสองใบผ่าน portal API) — สถานะ pending_review */
async function seedPendingPayee(request: APIRequestContext, prefix: string): Promise<Who> {
  const who = await createActiveAffiliate(request, await adminHeaders(request), { prefix })
  const login = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, { data: { email: who.email, password: who.password } })
  expect(login.status(), "affiliate login").toBe(200)
  const headers = { authorization: `Bearer ${(await login.json()).token}` }
  for (const [kind, rgb] of [
    ["id_card", [200, 220, 240]],
    ["bank_book", [240, 230, 200]],
  ] as const) {
    const uploaded = await request.post(`${BACKEND_URL}/affiliate/me/payee/documents/${kind}`, {
      headers,
      data: { content_base64: syntheticPngBase64([...rgb]) },
    })
    expect(uploaded.status(), `อัปเอกสาร ${kind}`).toBe(200)
  }
  const payee = await request.get(`${BACKEND_URL}/affiliate/me/payee`, { headers })
  expect((await payee.json()).missing, "profile ครบ เหลือแค่การตรวจ").toEqual(["verification"])
  return { ...who, headers }
}

/** นับ POST ไป route verify/reject ของ affiliate นี้ (AC-429: กดซ้ำได้ request เดียว) */
function countPosts(page: Page, who: Who, action: "verify" | "reject") {
  const seen: string[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === `/admin/affiliate/affiliates/${who.id}/payee/${action}`) {
      seen.push(req.url())
    }
  })
  return seen
}

const locators = (page: Page, who: Who) => {
  const table = page.getByTestId("affiliate-affiliates-table")
  return { table, row: table.getByRole("row").filter({ hasText: who.code }), drawer: page.getByTestId("affiliate-payee-drawer") }
}

/** เปิดแท็บ Affiliates ค้นด้วย code → แถวมีป้าย Pending review → เปิด drawer Payee profile */
async function openDrawer(page: Page, who: Who) {
  const { table, row, drawer } = locators(page, who)
  await loginAdmin(page)
  await page.goto(`${BACKEND_URL}/app/affiliate`)
  await page.getByTestId("affiliate-admin-tab-affiliates").click()
  await table.getByRole("searchbox").fill(who.code)
  await expect(row).toHaveCount(1, { timeout: 30_000 })
  await expect(row.getByTestId("affiliate-payee-pending")).toHaveText("Pending review")
  await (await rowAction(row, "affiliate-row-actions", "Payee profile")).click()
  await expect(drawer.getByTestId("affiliate-payee-verification")).toHaveText("Pending review")
  await animationsSettled(drawer)
}

/** หน้าโปรไฟล์ของ portal (context แยก — ไม่มี header proxy/cookie ของ admin) */
async function portalVerification(browser: Browser, who: Who) {
  const context = await browser.newContext({ extraHTTPHeaders: {} })
  const page = await context.newPage()
  try {
    await page.goto(`/${CC}/affiliate/login`)
    await page.getByTestId("affiliate-login-email").fill(who.email)
    await page.getByTestId("affiliate-login-password").fill(who.password)
    await page.getByTestId("affiliate-login-submit").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`), { timeout: 30_000 })
    await page.goto(`/${CC}/affiliate/profile`)
    const verification = page.getByTestId("affiliate-payee-verification")
    await expect(verification).toBeVisible()
    return { text: (await verification.innerText()).trim(), status: await verification.getAttribute("data-status") }
  } finally {
    await context.close()
  }
}

test("AC-429: Verify → ยืนยันใน prompt → Verified (กดซ้ำได้ request เดียว), ป้ายในตารางหาย และ portal แสดงตรวจแล้ว", async ({
  page,
  request,
  browser,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const who = await seedPendingPayee(request, "e2e-kyc7b2v")
  const posts = countPosts(page, who, "verify")
  const { drawer, row } = locators(page, who)
  await step("เปิด drawer จากแถวที่มีป้าย Pending review", () => openDrawer(page, who))

  await step("ดับเบิลคลิก Verify → alertdialog เดียว; ดับเบิลคลิกยืนยัน → POST verify ครั้งเดียว → Verified", async () => {
    await drawer.getByTestId("affiliate-payee-verify").dblclick()
    const alert = page.getByRole("alertdialog")
    await expect(alert).toHaveCount(1)
    await evidence("01-verify-prompt")
    // dblclick ของ mouse: คลิกที่สองตกที่ overlay หลัง prompt ปิด — Drawer ต้องไม่ปิด (usePrompt อยู่ React root แยก) และไม่ยิงซ้ำ
    await alert.getByRole("button", { name: "Verify" }).dblclick()
    await expect(drawer.getByTestId("affiliate-payee-verification")).toHaveText("Verified")
    await expect(drawer.getByTestId("affiliate-payee-verify")).toHaveCount(0)
    expect(posts.length, "POST verify").toBe(1)
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: adminText("en", NS, "payee.verifiedToast") })).toBeVisible()
    await evidence("02-verified")
  })

  await step("ปิด drawer → ป้าย Pending review ของแถวหาย (ตารางโหลดใหม่)", async () => {
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
    await expect(row.getByTestId("affiliate-payee-pending")).toHaveCount(0)
  })

  await step("portal หน้าโปรไฟล์แสดงตรวจแล้ว", async () => {
    const portal = await portalVerification(browser, who)
    expect(portal.status).toBe("verified")
    expect(portal.text).toContain("ตรวจแล้ว")
  })
})

test("AC-429: Reject ต้องมีเหตุผล (ว่าง = ไม่มี request) → Rejected + เหตุผล และ portal แสดงเหตุผล", async ({
  page,
  request,
  browser,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const who = await seedPendingPayee(request, "e2e-kyc7b2r")
  const posts = countPosts(page, who, "reject")
  const { drawer } = locators(page, who)
  await step("เปิด drawer", () => openDrawer(page, who))

  await step("Reject → ยืนยันโดยไม่ใส่เหตุผล → error ใต้ช่อง ไม่มี request", async () => {
    await drawer.getByTestId("affiliate-payee-reject").click()
    await page.getByTestId("affiliate-payee-reject-confirm").click()
    await expect(page.getByTestId("affiliate-payee-reject-error")).toHaveText(adminText("en", NS, "payee.rejectPrompt.errors.required"))
    expect(posts.length, "ไม่มี POST reject").toBe(0)
  })

  await step("ใส่เหตุผลแล้วคลิกยืนยันซ้อนสองครั้ง → POST reject ครั้งเดียว → Rejected + เหตุผลใน drawer", async () => {
    await page.getByTestId("affiliate-payee-reject-reason").fill(REJECT_REASON)
    await evidence("03-reject-prompt")
    await page.getByTestId("affiliate-payee-reject-confirm").evaluate((button: HTMLElement) => {
      button.click()
      button.click()
    })
    await expect(drawer.getByTestId("affiliate-payee-verification")).toHaveText("Rejected")
    await expect(drawer.getByTestId("affiliate-payee-rejection-reason")).toHaveText(REJECT_REASON)
    await expect(drawer.getByTestId("affiliate-payee-reject")).toHaveCount(0)
    await expect(drawer.getByTestId("affiliate-payee-verify")).toBeEnabled()
    expect(posts.length, "POST reject").toBe(1)
  })

  await step("portal หน้าโปรไฟล์แสดงไม่ผ่าน + เหตุผล", async () => {
    const portal = await portalVerification(browser, who)
    expect(portal.status).toBe("rejected")
    expect(portal.text).toContain(REJECT_REASON)
  })
})

test("AC-429: affiliate แก้ระหว่างเปิด drawer → Verify ได้ 409 → toast i18n (ไม่ใช่ข้อความดิบ) สถานะยัง Pending review", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const who = await seedPendingPayee(request, "e2e-kyc7b2c")
  const { drawer } = locators(page, who)
  await step("เปิด drawer", () => openDrawer(page, who))
  const conflict = adminText("en", NS, "payee.errors.changed")

  await step("affiliate แก้เบอร์ผ่าน portal API → แอดมินกด Verify + ยืนยัน → 409 + toast โหลดใหม่", async () => {
    const updated = await request.post(`${BACKEND_URL}/affiliate/me/payee`, { headers: who.headers, data: { phone: "0812345679" } })
    expect(updated.status(), "affiliate แก้เบอร์").toBe(200)
    const response = page.waitForResponse((res) => new URL(res.url()).pathname.endsWith("/payee/verify"))
    await drawer.getByTestId("affiliate-payee-verify").click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Verify" }).click()
    expect((await response).status(), "verify ด้วย updated_at เก่า").toBe(409)
    const toast = page.locator("[data-sonner-toast]").filter({ hasText: conflict })
    await expect(toast).toBeVisible()
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Payee profile was changed" })).toHaveCount(0)
    await evidence("04-conflict-toast")
  })

  await step("drawer โหลดใหม่: ยัง Pending review เบอร์ใหม่ และ Verify ด้วยข้อมูลล่าสุดผ่าน", async () => {
    await expect(drawer.getByTestId("affiliate-payee-verification")).toHaveText("Pending review")
    await expect(drawer.getByTestId("affiliate-payee-phone")).toHaveText("+66812345679")
    await expect(drawer.getByTestId("affiliate-payee-verify")).toBeEnabled()
    await drawer.getByTestId("affiliate-payee-verify").click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Verify" }).click()
    await expect(drawer.getByTestId("affiliate-payee-verification")).toHaveText("Verified")
  })
})
