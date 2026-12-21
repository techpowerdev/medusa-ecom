import { APIRequestContext } from "@playwright/test"
import crypto from "node:crypto"

import { ADMIN_UI_OPTIONS, animationsSettled, closeRowMenu, loginAdmin, rowAction } from "./support/admin"
import { affiliateRegisterBody } from "./support/affiliate"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { Headers, adminHeaders } from "./support/medusa"

// AF-12b (spec 05 กฎ 37b, AC-43): แท็บ Affiliates ของหน้า Affiliate ใน admin — approve (POST 1 ครั้ง; กดซ้ำระหว่างรอ → affiliate-admin-row-actions),
// suspend ยืนยันด้วย usePrompt (ยกเลิก = ไม่มี request), reactivate
// spec 13 AC-433 (KYC-10a, กฎ 22): ฟอร์มข้อมูลรับเงินของแอดมินถูกลบ — เมนูของแถวไม่มี "Payout info" (AC-45 ของ spec 05 ถูกแทนด้วย AC-424 "Payee profile")
// AF-15 (กฎ 39, AC-46): ปุ่มสถานะส่ง expected_status (แท็บอื่นเปลี่ยนแล้ว → 409 → toast + refetch)
// รอด้วย expect.poll/สถานะของ element (ไม่หน่วงเวลาตายตัว)
// admin UI เป็นภาษาอังกฤษ (CLAUDE.md) — หา element ด้วย data-testid ยกเว้น menuitem ของ ActionMenu ต่อแถว
// (trigger `affiliate-row-actions`, หาด้วย role + ชื่อ — spec 08 กฎ 10, ADM-8b)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate", taskId: "AF-12b" },
})

/** สมัคร affiliate (actor `affiliate`) ค้างสถานะ `pending` (spec 05 กฎ 7) */
async function createPendingAffiliate(request: APIRequestContext) {
  const code = `e2e-af12b-${Date.now().toString(36)}${crypto.randomInt(1e6)}`
  const reg = await request.post(`${BACKEND_URL}/auth/affiliate/emailpass/register`, {
    data: { email: `${code}@example.com`, password: crypto.randomBytes(12).toString("hex") },
  })
  expect(reg.status(), "affiliate auth register").toBe(200)
  const created = await request.post(`${BACKEND_URL}/affiliate/register`, {
    headers: { authorization: `Bearer ${(await reg.json()).token}` },
    data: await affiliateRegisterBody(request, code),
  })
  expect(created.status(), "affiliate register").toBe(200)
  const { affiliate } = await created.json()
  expect(affiliate.status).toBe("pending")
  return affiliate as { id: string; code: string }
}

async function getAffiliate(request: APIRequestContext, admin: Headers, id: string) {
  const res = await request.get(`${BACKEND_URL}/admin/affiliate/affiliates/${id}`, { headers: admin })
  expect(res.status()).toBe(200)
  return (await res.json()).affiliate as { status: string }
}

test("AC-43, AC-433: approve ยิงครั้งเดียว, suspend ผ่าน prompt, reactivate และเมนูไม่มีฟอร์มข้อมูลรับเงินเดิม", async ({
  page,
  request,
  step,
  evidence,
}) => {
  // โหลด admin bundle ครั้งแรกหลัง start (cold)
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const ann = await createPendingAffiliate(request)
  const path = `/admin/affiliate/affiliates/${ann.id}`
  const posts: Record<string, unknown>[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === path) posts.push(req.postDataJSON())
  })
  const row = page.getByRole("row").filter({ hasText: ann.code })
  const status = row.getByTestId("affiliate-status")
  const action = (name: string) => rowAction(row, "affiliate-row-actions", name)

  await step("ล็อกอิน admin แล้วเปิดแท็บ Affiliates → แถว pending มีปุ่ม approve", async () => {
    await loginAdmin(page)
    await page.goto(`${BACKEND_URL}/app/affiliate`)
    await page.getByTestId("affiliate-admin-tab-affiliates").click()
    await expect(status).toHaveText("pending", { timeout: 30_000 })
    await expect(await action("Approve")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Suspend" })).toHaveCount(0)
    await evidence("01-affiliates-pending")
    await closeRowMenu(page)
  })

  await step("กด menuitem Approve → POST 1 ครั้งด้วย status active และ badge เป็น active โดยไม่ reload", async () => {
    await page.evaluate(() => ((window as unknown as { __af12b: boolean }).__af12b = true))
    await (await action("Approve")).click()
    await expect(status).toHaveText("active")
    await expect.poll(() => posts).toEqual([{ status: "active", expected_status: "pending" }])
    expect(await page.evaluate(() => (window as unknown as { __af12b?: boolean }).__af12b)).toBe(true)
  })

  await step("suspend แล้วยกเลิก prompt → ไม่มี request; ยืนยัน → suspended และมีปุ่ม reactivate", async () => {
    await (await action("Suspend")).click()
    const dialog = page.getByRole("alertdialog")
    await expect(dialog).toBeVisible()
    await animationsSettled(dialog)
    await evidence("02-suspend-prompt")
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(dialog).toBeHidden()
    await expect(status).toHaveText("active")

    await (await action("Suspend")).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Suspend" }).click()
    await expect(status).toHaveText("suspended")
    await expect(await action("Reactivate")).toBeVisible()
    await closeRowMenu(page)
    // ไม่มี request จากการยกเลิก prompt: request ถัดจาก approve คือ suspend ที่ยืนยันแล้วเท่านั้น
    await expect.poll(() => posts.slice(1)).toEqual([{ status: "suspended", expected_status: "active" }])
    expect((await getAffiliate(request, admin, ann.id)).status).toBe("suspended")
  })

  await step("reactivate → active", async () => {
    await (await action("Reactivate")).click()
    await expect(status).toHaveText("active")
    await expect.poll(() => posts.slice(2)).toEqual([{ status: "active", expected_status: "suspended" }])
  })

  await step("AC-433: เมนูของแถวมี Payee profile (อ่านอย่างเดียว) และไม่มี menuitem ข้อมูลรับเงินเดิม (Payout info)", async () => {
    await expect(await action("Payee profile")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Payout info" })).toHaveCount(0)
    await evidence("03-row-menu-no-payout-info")
    await closeRowMenu(page)
    // ไม่มี request อื่นนอกจากปุ่มสถานะ 3 ครั้ง
    expect(posts).toHaveLength(3)
  })
})

// evidence ของ AC-46 อยู่ใต้ AF-15 (ไม่ปนกับงบ 5 รูปของ AF-12b)
test.describe("AF-15", () => {
  test.use({ evidenceTarget: { feature: "affiliate", taskId: "AF-15" } })

  test("AC-46: แท็บอื่นระงับ affiliate แล้วหน้าเดิมกด approve → 409 → toast และแถวแสดง suspended หลัง refetch", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const bob = await createPendingAffiliate(request)
    const path = `/admin/affiliate/affiliates/${bob.id}`
    const responses: number[] = []
    page.on("response", (res) => {
      if (res.request().method() === "POST" && new URL(res.url()).pathname === path) responses.push(res.status())
    })
    const row = page.getByRole("row").filter({ hasText: bob.code })
    const status = row.getByTestId("affiliate-status")
    const action = (name: string) => rowAction(row, "affiliate-row-actions", name)

    await step("เปิดแท็บ Affiliates → แถวแสดง pending", async () => {
      await loginAdmin(page)
      await page.goto(`${BACKEND_URL}/app/affiliate`)
      await page.getByTestId("affiliate-admin-tab-affiliates").click()
      await expect(status).toHaveText("pending", { timeout: 30_000 })
    })

    await step("อีกแท็บระงับ (API) แล้วหน้าเดิมกด approve → 409 + toast error และแถวเป็น suspended", async () => {
      const suspend = await request.post(`${BACKEND_URL}${path}`, { headers: admin, data: { status: "suspended" } })
      expect(suspend.status()).toBe(200)
      await expect(status).toHaveText("pending")

      await (await action("Approve")).click()
      await expect.poll(() => responses).toEqual([409])
      // toast ข้อความจาก API (admin เป็นอังกฤษ; toast ไม่มี testid — แบบ evoucher-admin-resend)
      await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Affiliate status changed" })).toBeVisible()
      await expect(status).toHaveText("suspended")
      await expect(await action("Reactivate")).toBeVisible()
      await closeRowMenu(page)
      expect((await getAffiliate(request, admin, bob.id)).status).toBe("suspended")
      await evidence("01-stale-approve-conflict")
    })
  })
})
