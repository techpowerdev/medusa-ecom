import { APIRequestContext, Page } from "@playwright/test"
import { ADMIN_UI_OPTIONS, fillDatePicker, loginAdmin, rowAction } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders, Headers } from "./support/medusa"

// AF-31 (spec 05 กฎ 55b–c, AC-277, ADR-044): ฟอร์มโปรแกรม affiliate เลือกสินค้ารายตัวด้วย product picker กลาง (โหมด multiple)
// หา element ด้วย data-testid ยกเว้น searchbox/ปุ่มแบ่งหน้าของ DataTable, menuitem ของ ActionMenu และปุ่มใน action (ADR-018)
test.use({
  ...ADMIN_UI_OPTIONS,
  viewport: { width: 1280, height: 800 },
  evidenceTarget: { feature: "affiliate", taskId: "AF-31" },
})

const PROGRAMS = "/admin/affiliate/programs"
const PICKER = "affiliate-program-product-picker"

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- payload ของ Medusa API ใน e2e
type Json = any

// ADM-28: `q` ของ Medusa แยกคำแล้ว AND `ILIKE %คำ%` — token เป็นตัวอักษรล้วนไม่ชนกับตัวเลขในชื่อสินค้าอื่น
const newToken = (prefix: string) =>
  `${prefix}${String(Date.now()).replace(/\d/g, (digit) => "abcdefghij"[Number(digit)])}${Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 4)}`

async function call(request: APIRequestContext, admin: Headers, path: string, data?: object): Promise<Json> {
  const res = data
    ? await request.post(`${BACKEND_URL}${path}`, { headers: admin, data })
    : await request.get(`${BACKEND_URL}${path}`, { headers: admin })
  // ข้อความของ expect เป็นชื่อ step ใน report — ใส่ body เฉพาะเมื่อล้ม (CLAUDE.md บทเรียน expect message)
  if (res.status() !== 200) {
    throw new Error(`${data ? "POST" : "GET"} ${path}: ${res.status()} ${await res.text()}`)
  }
  return res.json()
}

/** สร้างสินค้า published ทีละชุดด้วย POST /admin/products/batch (เร็วกว่าทีละตัว) — คืน product ตามลำดับชื่อที่ส่ง */
async function createProducts(request: APIRequestContext, admin: Headers, titles: string[]) {
  const { shipping_profiles } = await call(request, admin, "/admin/shipping-profiles?type=default")
  const created: { id: string; title: string; variants: { id: string }[] }[] = []
  for (let i = 0; i < titles.length; i += 50) {
    const { created: batch } = await call(request, admin, "/admin/products/batch", {
      create: titles.slice(i, i + 50).map((title) => ({
        title,
        status: "published",
        shipping_profile_id: shipping_profiles[0].id,
        options: [{ title: "Default", values: ["Default"] }],
        variants: [{ title: "Default", options: { Default: "Default" }, prices: [{ currency_code: "thb", amount: 100 }] }],
      })),
    })
    created.push(...batch)
  }
  const byTitle = new Map(created.map((p) => [p.title, p]))
  return titles.map((title) => byTitle.get(title)!)
}

async function deleteProducts(request: APIRequestContext, admin: Headers, ids: string[]) {
  for (let i = 0; i < ids.length; i += 100) {
    const res = await request.post(`${BACKEND_URL}/admin/products/batch`, {
      headers: admin,
      data: { delete: ids.slice(i, i + 100) },
    })
    expect(res.ok(), `ลบ product ชุดที่ ${i / 100 + 1}`).toBe(true)
  }
}

const programInput = (name: string, scope: object) => ({
  name,
  starts_at: "2030-01-01T00:00:00.000Z",
  ends_at: "2030-02-01T00:00:00.000Z",
  commission_value: 5,
  scope,
})

const openAffiliatePage = async (page: Page) => {
  await loginAdmin(page)
  await page.goto(`${BACKEND_URL}/app/affiliate`)
}

const openCreate = async (page: Page, name: string) => {
  await page.getByTestId("affiliate-programs-table").getByRole("button", { name: "Create program" }).click()
  const field = (key: string) => page.getByTestId(`affiliate-program-field-${key}`)
  await field("name").fill(name)
  await fillDatePicker(field("starts_at"), "2030-01-01T00:00")
  await fillDatePicker(field("ends_at"), "2030-01-31T23:30")
  await field("commission_value").fill("8")
}

const openEdit = async (page: Page, name: string) => {
  const row = page.getByRole("row").filter({ hasText: name })
  await expect(row).toBeVisible({ timeout: 30_000 })
  await (await rowAction(row, "affiliate-program-row-actions", "Edit")).click()
}

/** ค้นหาด้วยชื่อใน picker แล้วติ๊กแถวที่ชื่อตรง */
const pick = async (page: Page, title: string) => {
  const picker = page.getByTestId(PICKER)
  await picker.getByRole("searchbox").fill(title)
  const row = picker.locator("tbody tr").filter({ hasText: title })
  await expect(row).toHaveCount(1)
  await row.getByRole("checkbox").click()
  await expect(row.getByRole("checkbox")).toBeChecked()
}

/** จำนวน id ใน query ของ GET /admin/products (`id`, `id[]`, `id[0]` …) */
const idParams = (url: URL) => [...url.searchParams.keys()].filter((key) => /^id(\[\d*\])?$/.test(key)).length

test("AC-277 (1)–(7): เลือก/ลบสินค้าใน picker, Save ส่ง product_ids, เปิดแก้แสดงชื่อ, scope ว่าง error, กดซ้ำ 1 POST, สินค้าที่ถูกลบ", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(180_000)
  const admin = await adminHeaders(request)
  const token = newToken("afxxxi")
  const [p1, p2] = await createProducts(request, admin, [`${token} Alpha`, `${token} Beta`])
  // spec AC-277 (4): สินค้าเพิ่มให้ P1 ไม่อยู่หน้าแรกของตาราง (หน้าละ 20 ในโหมด multiple) — ชื่อในแถวที่เลือกต้องมาจาก query ตาม id
  const fillers = await createProducts(request, admin, Array.from({ length: 21 }, (_, i) => `${token} filler ${i}`))
  const name = `AF-31 ${token}`
  const second = `AF-31 ${token} dbl`
  const programIds: string[] = []

  const posts: Json[] = []
  const productQueries: URL[] = []
  page.on("request", (req) => {
    const url = new URL(req.url())
    if (req.method() === "POST" && url.pathname === PROGRAMS) posts.push(req.postDataJSON())
    if (req.method() === "GET" && url.pathname === "/admin/products") productQueries.push(url)
  })
  const picker = page.getByTestId(PICKER)
  const selectedRows = page.getByTestId(`${PICKER}-selected-row`)
  const save = page.getByTestId("affiliate-program-save")

  try {
    await step("(1) Create program → ปิด all → ค้นหาแล้วติ๊ก P1 แล้วค้นหาใหม่ติ๊ก P2 → รายการที่เลือก 2 แถว", async () => {
      await openAffiliatePage(page)
      await openCreate(page, name)
      await page.getByTestId("affiliate-program-scope-all").click()
      await pick(page, p1.title)
      await pick(page, p2.title)
      await expect(selectedRows).toHaveCount(2)
      await expect(selectedRows.nth(0)).toContainText(p1.title)
      await expect(selectedRows.nth(1)).toContainText(p2.title)
      await expect(page.getByTestId(`${PICKER}-count`)).toHaveText("2 selected")
      await evidence("01-picker-two-selected")
    })

    await step("(2) ลบ P2 ในรายการที่เลือก → เหลือ 1 แถว และ checkbox ของ P2 ในตารางไม่ถูกติ๊ก", async () => {
      const p2Row = page.locator(`[data-testid="${PICKER}-selected-row"][data-product-id="${p2.id}"]`)
      await expect(p2Row.getByTestId(`${PICKER}-remove`)).toHaveAccessibleName(`Remove ${p2.title}`)
      await p2Row.getByTestId(`${PICKER}-remove`).click()
      await expect(selectedRows).toHaveCount(1)
      await expect(selectedRows.first()).toHaveAttribute("data-product-id", p1.id)
      await expect(picker.locator("tbody tr").filter({ hasText: p2.title }).getByRole("checkbox")).not.toBeChecked()
      await expect(page.getByTestId(`${PICKER}-count`)).toHaveText("1 selected")
    })

    await step("(3) Save → POST scope.product_ids = [P1] และไม่มี variant_ids", async () => {
      const created = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === PROGRAMS)
      await save.click()
      const response = await created
      expect(response.status()).toBe(200)
      programIds.push((await response.json()).program.id)
      expect(posts).toHaveLength(1)
      expect(posts[0].scope).toEqual({ all: false, collection_ids: [], category_ids: [], product_ids: [p1.id] })
      expect(posts[0].scope).not.toHaveProperty("variant_ids")
      await expect(save).toBeHidden()
    })

    // Q16: variant_ids ตั้งผ่าน API เท่านั้น — ฟอร์มต้องคงค่าเดิม
    const variantIds = [fillers[0].variants[0].id]
    await call(request, admin, `${PROGRAMS}/${programIds[0]}`, {
      scope: { all: false, product_ids: [p1.id], variant_ids: variantIds },
    })

    await step("(4) เปิดแก้ → แถวที่เลือกแสดงชื่อ P1 (ดึงตาม id) → Save → product_ids/variant_ids คงเดิม", async () => {
      await openEdit(page, name)
      await expect(selectedRows).toHaveCount(1)
      await expect(selectedRows.first()).toContainText(p1.title)
      // ชื่อมาจาก query ตาม id ของหน้ารายการที่เลือก (อาจเป็น cache ของ query เดียวกันตั้งแต่ขั้น (2) — query key ของ Medusa)
      expect(productQueries.some((url) => idParams(url) === 1 && url.search.includes(p1.id))).toBe(true)
      await page.getByTestId("affiliate-program-field-name").fill(`${name} v2`)
      const updated = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === `${PROGRAMS}/${programIds[0]}`)
      await save.click()
      expect((await updated).status()).toBe(200)
      const { program } = await call(request, admin, `${PROGRAMS}/${programIds[0]}`)
      expect(program.scope.product_ids).toEqual([p1.id])
      expect(program.scope.variant_ids).toEqual(variantIds)
      await expect(save).toBeHidden()
    })

    await step("(5) ปิด all โดยไม่เลือกอะไร → Save → error ของ scope และไม่มี POST", async () => {
      posts.length = 0
      await openCreate(page, second)
      await page.getByTestId("affiliate-program-scope-all").click()
      await save.click()
      await expect(page.getByTestId("affiliate-program-error-collection_ids")).toHaveText(
        "Select at least one collection, category or product",
      )
      expect(posts).toEqual([])
    })

    await step("(6) เลือก P2 แล้ว dblclick Save → POST เดียว (กฎ 37)", async () => {
      await pick(page, p2.title)
      await expect(page.getByTestId("affiliate-program-error-collection_ids")).toBeHidden()
      const created = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === PROGRAMS)
      await save.dblclick()
      programIds.push((await (await created).json()).program.id)
      await expect(save).toBeHidden()
      expect(posts).toHaveLength(1)
      expect(posts[0].scope.product_ids).toEqual([p2.id])
    })

    await step("(7) ลบ P1 แล้วเปิดแก้ → แถว Deleted product + ปุ่มลบ, Save สำเร็จ (กฎ 54c)", async () => {
      await deleteProducts(request, admin, [p1.id])
      await page.reload()
      await openEdit(page, `${name} v2`)
      const row = page.locator(`[data-testid="${PICKER}-selected-row"][data-product-id="${p1.id}"]`)
      await expect(row).toContainText(`Deleted product (${p1.id})`)
      await expect(row.getByTestId(`${PICKER}-remove`)).toHaveAccessibleName("Remove Deleted product")
      await evidence("02-picker-deleted-product")
      const updated = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === `${PROGRAMS}/${programIds[0]}`)
      await save.click()
      const response = await updated
      expect(response.status()).toBe(200)
      expect(response.request().postDataJSON().scope.product_ids).toEqual([p1.id])
    })
  } finally {
    for (const id of programIds) {
      const res = await request.delete(`${BACKEND_URL}${PROGRAMS}/${id}`, { headers: admin })
      expect(res.ok(), `ลบ program ${id}`).toBe(true)
    }
    await deleteProducts(request, admin, [p1.id, p2.id, ...fillers.map((p) => p.id)])
  }
})

test("AC-277 (8): โปรแกรมที่มี 120 สินค้า → 120 selected, หน้าละ 10 ถึงหน้า 12, query ≤ 20 id, ลบ 1 + เลือกทั้งหน้า 20 → 139", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(240_000)
  const admin = await adminHeaders(request)
  const token = newToken("afxxxiz")
  const fresh = newToken("afxxxin")
  const many = await createProducts(request, admin, Array.from({ length: 120 }, (_, i) => `${token} item ${i + 1}`))
  const extra = await createProducts(request, admin, Array.from({ length: 20 }, (_, i) => `${fresh} new ${i + 1}`))
  const name = `AF-31 many ${token}`
  const { program } = await call(request, admin, PROGRAMS, programInput(name, { all: false, product_ids: many.map((p) => p.id) }))

  const productQueries: URL[] = []
  page.on("request", (req) => {
    const url = new URL(req.url())
    if (req.method() === "GET" && url.pathname === "/admin/products") productQueries.push(url)
  })
  const selected = page.getByTestId(`${PICKER}-selected`)
  const selectedRows = page.getByTestId(`${PICKER}-selected-row`)
  const count = page.getByTestId(`${PICKER}-count`)

  try {
    await step("เปิดแก้ → 120 selected และรายการที่เลือกหน้าละ 10", async () => {
      await openAffiliatePage(page)
      await openEdit(page, name)
      await expect(count).toHaveText("120 selected")
      await expect(selectedRows).toHaveCount(10)
      await expect(selectedRows.first()).toContainText(many[0].title)
    })

    await step("ไปหน้าสุดท้าย (หน้า 12) → เห็นสินค้าตัวที่ 120", async () => {
      for (let i = 0; i < 11; i++) {
        await selected.getByRole("button", { name: "Next" }).click()
      }
      await expect(selectedRows).toHaveCount(10)
      await expect(page.locator(`[data-testid="${PICKER}-selected-row"][data-product-id="${many[119].id}"]`)).toContainText(
        many[119].title,
      )
      await expect(selected.getByRole("button", { name: "Next" })).toBeDisabled()
      await evidence("03-picker-selected-last-page")
    })

    await step("ลบ 1 แถว + เลือกทั้งหน้าในตารางที่มีสินค้าใหม่ 20 ตัว → 139 selected", async () => {
      await page.locator(`[data-testid="${PICKER}-selected-row"][data-product-id="${many[119].id}"]`).getByTestId(`${PICKER}-remove`).click()
      await expect(count).toHaveText("119 selected")
      const picker = page.getByTestId(PICKER)
      await picker.getByRole("searchbox").fill(fresh)
      await expect(picker.locator("tbody tr").filter({ hasText: fresh })).toHaveCount(20)
      await picker.locator("thead").getByRole("checkbox").click()
      await expect(count).toHaveText("139 selected")
    })

    await step("Save → body product_ids 139 ตัว และ GET คืน 139", async () => {
      const updated = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === `${PROGRAMS}/${program.id}`)
      await page.getByTestId("affiliate-program-save").click()
      const response = await updated
      expect(response.status()).toBe(200)
      const ids: string[] = response.request().postDataJSON().scope.product_ids
      expect(ids).toHaveLength(139)
      expect(ids).not.toContain(many[119].id)
      expect(ids).toEqual(expect.arrayContaining(extra.map((p) => p.id)))
      const { program: stored } = await call(request, admin, `${PROGRAMS}/${program.id}`)
      expect(stored.scope.product_ids).toHaveLength(139)
    })

    await step("ทุก GET /admin/products ที่ picker ยิงมี id ≤ 20 ตัว", async () => {
      expect(productQueries.length).toBeGreaterThan(0)
      expect(Math.max(...productQueries.map(idParams))).toBeLessThanOrEqual(20)
    })
  } finally {
    const res = await request.delete(`${BACKEND_URL}${PROGRAMS}/${program.id}`, { headers: admin })
    expect(res.ok(), `ลบ program ${program.id}`).toBe(true)
    await deleteProducts(request, admin, [...many, ...extra].map((p) => p.id))
  }
})
