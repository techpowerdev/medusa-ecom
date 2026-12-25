import { readFileSync } from "node:fs"
import path from "node:path"

import { APIRequestContext, Page, Request } from "@playwright/test"

import { ADMIN_UI_OPTIONS, adminText, loginAdmin } from "./support/admin"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders, Headers } from "./support/medusa"

// CORE-N31 (spec 01 กฎข้อ 212, AC-644): widget หน้า detail ของ promotion — สวิตช์ "Storefront code list" (metadata.storefront_public)
// + ลิงก์แชร์ `<STOREFRONT_URL>/th/promo/<code>`; ข้อความที่คาดอ่านจาก `src/admin/i18n/json/en` (lng=en — ADR-031)
// หัวข้อหน้า detail ของ dashboard ไม่มี testid → หาด้วย role + ชื่อภายใน main (ข้อยกเว้นข้อ 4 — ADR-018) เพื่อรอให้หน้าโหลดเสร็จ
// toast ของ @medusajs/ui ใส่ testid ไม่ได้ → `[data-sonner-toast]` กรองด้วยข้อความ error ของ backend (แบบ affiliate-admin-affiliates)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "r76", taskId: "CORE-N31" },
})

const SWITCH = "promotion-storefront-public-switch"
const HINT = "promotion-storefront-public-hint"
const LINK = "promotion-storefront-link"
// CI ตั้ง STOREFRONT_URL=http://localhost:8000 ให้ทั้ง backend และ Playwright (ci.yml) — backend ตัด / ท้าย (กฎ 212d)
const STOREFRONT_URL = (process.env.STOREFRONT_URL ?? "http://localhost:8000").replace(/\/+$/, "")
// ข้อความ en ของ STOREFRONT_PUBLIC_MESSAGES.customer_specific อ่านจาก source ของ backend ตรง (ค่าที่คาดมาจากโค้ดจริง — CLAUDE.md)
const CUSTOMER_SPECIFIC_EN = (() => {
  const source = readFileSync(
    path.resolve(__dirname, "../../backend/src/api/admin/promotions/storefront-public.ts"),
    "utf8"
  )
  const message = source.match(/customer_specific:\s*"([^"]+)"/)?.[1]
  if (!message) throw new Error("ไม่พบ STOREFRONT_PUBLIC_MESSAGES.customer_specific ใน backend")
  return message.split(" / ")[1]
})()

async function post<T>(request: APIRequestContext, admin: Headers, path: string, data: Record<string, unknown>) {
  const res = await request.post(`${BACKEND_URL}${path}`, { headers: admin, data })
  expect(res.ok(), `POST ${path}: ${res.status()}`).toBe(true)
  return (await res.json()) as T
}

const percentItems = { type: "percentage", target_type: "items", allocation: "across", value: 10 }

// ไม่ใช้ `createPromotion` ของ support/promotion.ts — ต้องกำหนด code ตรงตัว (เช่น `SAVE 10`), is_automatic และ rules เอง
const postPromotion = async (
  request: APIRequestContext,
  admin: Headers,
  code: string,
  over: Record<string, unknown> = {}
) =>
  (
    await post<{ promotion: { id: string; code: string } }>(request, admin, "/admin/promotions", {
      code,
      type: "standard",
      status: "active",
      is_automatic: false,
      application_method: percentItems,
      ...over,
    })
  ).promotion

async function storefrontPublicOf(request: APIRequestContext, admin: Headers, id: string) {
  const res = await request.get(`${BACKEND_URL}/admin/promotions/${id}`, {
    headers: admin,
    params: { fields: "id,metadata" },
  })
  expect(res.ok(), `GET /admin/promotions/:id: ${res.status()}`).toBe(true)
  return (await res.json()).promotion.metadata?.storefront_public ?? null
}

async function openDetail(page: Page, promotion: { id: string; code: string }) {
  await page.goto(`${BACKEND_URL}/app/promotions/${promotion.id}`)
  await expect(page.getByRole("main").getByRole("heading", { name: promotion.code })).toBeVisible({
    timeout: 30_000,
  })
  await expect(page.getByTestId(SWITCH)).toBeVisible()
}

test("AC-644: สวิตช์แสดงในรายการโค้ดของร้าน + ลิงก์แชร์ + กันกดซ้ำ + hint + toast error ของ guard", async ({
  page,
  request,
  step,
  evidence,
}) => {
  // โหลด admin bundle ครั้งแรกหลัง start (cold)
  test.setTimeout(240_000)
  const admin = await adminHeaders(request)
  const run = Date.now()
  const cleanup: string[] = []
  try {
    const normal = await postPromotion(request, admin, `CORE-N31-PCT-${run}`)
    cleanup.push(`/admin/promotions/${normal.id}`)
    const spaced = await postPromotion(request, admin, `SAVE 10 ${run}`)
    cleanup.push(`/admin/promotions/${spaced.id}`)
    const automatic = await postPromotion(request, admin, `CORE-N31-AUTO-${run}`, { is_automatic: true })
    cleanup.push(`/admin/promotions/${automatic.id}`)
    const group = (
      await post<{ customer_group: { id: string } }>(request, admin, "/admin/customer-groups", {
        name: `CORE-N31-${run}`,
      })
    ).customer_group
    const customerOnly = await postPromotion(request, admin, `CORE-N31-CG-${run}`, {
      rules: [{ attribute: "customer.groups.id", operator: "in", values: [group.id] }],
    })
    cleanup.push(`/admin/promotions/${customerOnly.id}`, `/admin/customer-groups/${group.id}`)

    await step("promotion ปกติ: สวิตช์ไม่ checked และลิงก์แชร์ = <STOREFRONT_URL>/th/promo/<code>", async () => {
      await loginAdmin(page)
      await openDetail(page, normal)
      await expect(page.getByTestId(SWITCH)).not.toBeChecked()
      await expect(page.getByTestId(SWITCH)).toBeEnabled()
      await expect(page.getByTestId(LINK)).toHaveText(`${STOREFRONT_URL}/th/promo/${normal.code}`)
      await expect(page.getByTestId(HINT)).toHaveCount(0)
      await evidence("01-promotion-storefront-public-off")
    })

    await step("คลิกซ้ำเร็ว 2 ครั้งระหว่างส่ง → POST 1 ครั้ง (สวิตช์ disabled) แล้ว metadata.storefront_public = true", async () => {
      const posts: Request[] = []
      const target = `${BACKEND_URL}/admin/promotions/${normal.id}`
      const onRequest = (r: Request) => {
        if (r.method() === "POST" && r.url().split("?")[0] === target) posts.push(r)
      }
      page.on("request", onRequest)
      // หน่วง POST ไว้ให้คลิกที่สองเกิดระหว่างส่งแน่นอน
      await page.route(`${target}*`, async (route) => {
        if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 1_000))
        await route.continue()
      })
      await page.getByTestId(SWITCH).dblclick()
      await expect(page.getByTestId(SWITCH)).toBeDisabled()
      await expect.poll(() => storefrontPublicOf(request, admin, normal.id), { timeout: 15_000 }).toBe(true)
      await expect(page.getByTestId(SWITCH)).toBeChecked()
      await expect(page.getByTestId(SWITCH)).toBeEnabled()
      expect(posts).toHaveLength(1)
      page.off("request", onRequest)
      await page.unroute(`${target}*`)
      // ลิงก์ไม่ขึ้นกับสวิตช์ (กฎ 212d)
      await expect(page.getByTestId(LINK)).toHaveText(`${STOREFRONT_URL}/th/promo/${normal.code}`)
      await evidence("02-promotion-storefront-public-on")
    })

    await step("คลิกอีกครั้ง → metadata.storefront_public = false", async () => {
      await page.getByTestId(SWITCH).click()
      await expect.poll(() => storefrontPublicOf(request, admin, normal.id), { timeout: 15_000 }).toBe(false)
      await expect(page.getByTestId(SWITCH)).not.toBeChecked()
    })

    await step("code มีช่องว่าง (SAVE 10) → ไม่มีลิงก์แชร์ และสวิตช์ disabled พร้อม hint", async () => {
      await openDetail(page, spaced)
      await expect(page.getByTestId(HINT)).toHaveText(adminText("en", "ecom-common", "storefrontPublic.hint.code_format"))
      await expect(page.getByTestId(SWITCH)).toBeDisabled()
      await expect(page.getByTestId(LINK)).toHaveCount(0)
    })

    await step("promotion automatic → สวิตช์ disabled และมี hint", async () => {
      await openDetail(page, automatic)
      await expect(page.getByTestId(SWITCH)).toBeDisabled()
      await expect(page.getByTestId(HINT)).toHaveText(adminText("en", "ecom-common", "storefrontPublic.hint.automatic"))
    })

    await step("rule customer.groups.id → คลิก → toast error ข้อความ customer_specific และสวิตช์กลับเป็นไม่ checked", async () => {
      await openDetail(page, customerOnly)
      await expect(page.getByTestId(HINT)).toHaveCount(0)
      await page.getByTestId(SWITCH).click()
      await expect(page.locator("[data-sonner-toast]").filter({ hasText: CUSTOMER_SPECIFIC_EN })).toBeVisible()
      await expect(page.getByTestId(SWITCH)).not.toBeChecked()
      await expect(page.getByTestId(SWITCH)).toBeEnabled()
      expect(await storefrontPublicOf(request, admin, customerOnly.id)).toBeNull()
      await evidence("03-promotion-storefront-public-guard-error")
    })
  } finally {
    await deleteAllThenExpectOk(request, admin, cleanup)
  }
})
