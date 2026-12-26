import { APIRequestContext, Page } from "@playwright/test"

import { ADMIN_UI_OPTIONS, ADMIN_UI_OPTIONS_TH, adminText, fillDatePicker, loginAdmin } from "./support/admin"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { adminHeaders, Headers } from "./support/medusa"

// GB-6b2 (spec 04 กฎข้อ 15–17, AC-32) + GB-6e (กฎข้อ 30d, AC-50 แทน AC-33): ฟอร์มสร้างแคมเปญ group buying ใน Medusa admin
// admin UI เป็นภาษาอังกฤษ — หา element ด้วย data-testid ตาม spec
test.use({ ...ADMIN_UI_OPTIONS, evidenceTarget: { feature: "group-buying", taskId: "GB-6e" } })

const CAMPAIGNS_PATH = "/admin/group-buy/campaigns"

type CampaignPost = {
  idempotency_key?: string
  starts_at?: string | null
  ends_at?: string
  max_units_per_person: number | null
  max_total_orders?: number | null
  application_method: {
    max_quantity: number
    target_rules?: { attribute: string; operator: string; values: string[] }[]
  }
}

/** POST ที่ส่งไปสร้างแคมเปญ (เก็บ body ไว้ตรวจ) */
function campaignPosts(page: Page) {
  const bodies: CampaignPost[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === CAMPAIGNS_PATH) {
      bodies.push(req.postDataJSON())
    }
  })
  return bodies
}

/** เวลาไทย (ICT = timezone ของ test) รูป YYYY-MM-DDTHH:mm ห่างจากตอนนี้ `hours` ชั่วโมง — ค่าที่ fillDatePicker รับ */
const ictLocal = (hours: number) =>
  new Date(Date.now() + hours * 3_600_000 + 7 * 3_600_000).toISOString().slice(0, 16)

/**
 * toast ของ Medusa (sonner) อยู่มุมขวาบนทับปุ่ม Create campaign / gb-campaign-create-submit และหยุดนับเวลาเมื่อเมาส์ชี้อยู่
 * → ย้ายเมาส์ออกแล้วรอ toast หมดก่อนคลิกปุ่มมุมขวาบน (ไม่ใช้ force)
 */
async function waitToastsGone(page: Page) {
  await page.mouse.move(0, 0)
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 15_000 })
}

type Lng = "en" | "th"

async function clickCreateCampaign(page: Page, lng: Lng = "en") {
  await waitToastsGone(page)
  // spec 08 กฎ 7c, 18: ปุ่มอยู่ใน action ของ DataTable (ไม่รับ data-testid) — หาด้วย role + ชื่อภายใน wrapper (ชื่อจาก i18n ของภาษานั้น — spec 10 กฎ 13)
  await page
    .getByTestId("gb-campaigns-table")
    .getByRole("button", { name: adminText(lng, "ecom-group-buy", "list.create"), exact: true })
    .click()
}

async function openCreateForm(page: Page, lng: Lng = "en") {
  await loginAdmin(page)
  await page.goto(`${BACKEND_URL}/app/group-buying`)
  await clickCreateCampaign(page, lng)
  await expect(page.getByTestId("gb-campaign-create-submit")).toBeVisible()
}

async function fillValidForm(page: Page, name: string, lng: Lng = "en") {
  const fields: Record<string, string> = {
    name,
    target_value: "3",
    discount_value: "10",
    max_quantity: "10",
  }
  for (const [key, value] of Object.entries(fields)) {
    await page.getByTestId(`gb-field-${key}`).fill(value)
  }
  // ADM-7: ช่องวันเวลาเป็น DatePicker (spec 08 กฎ 7b)
  await fillDatePicker(page.getByTestId("gb-field-ends_at"), ictLocal(48), lng)
}

async function createProduct(request: APIRequestContext, admin: Headers, title: string): Promise<string> {
  const get = async (path: string) => (await request.get(`${BACKEND_URL}${path}`, { headers: admin })).json()
  const { shipping_profiles } = await get("/admin/shipping-profiles?type=default")
  const res = await request.post(`${BACKEND_URL}/admin/products`, {
    headers: admin,
    data: {
      title,
      status: "published",
      shipping_profile_id: shipping_profiles[0].id,
      options: [{ title: "Default", values: ["Default"] }],
      variants: [
        { title: "Default", options: { Default: "Default" }, prices: [{ currency_code: "thb", amount: 100 }] },
      ],
    },
  })
  expect(res.status(), "create product").toBe(200)
  return (await res.json()).product.id
}

/** ค้นหาด้วยชื่อใน gb-product-picker แล้วติ๊กแถวที่ชื่อตรง */
async function pickProduct(page: Page, title: string) {
  const picker = page.getByTestId("gb-product-picker")
  await picker.getByRole("searchbox").fill(title)
  const row = picker.locator("tbody tr").filter({ hasText: title })
  await expect(row).toHaveCount(1)
  await row.getByRole("checkbox").click()
  await expect(row.getByRole("checkbox")).toBeChecked()
}

test("AC-32 + AC-50: ไม่เลือกสินค้าไม่ส่ง, max_quantity < max_units_per_person ไม่ส่ง, ends_at อดีตเตือนแต่ส่งได้, dblclick ส่ง POST 1 ครั้ง", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(90_000)
  const name = `GB-6e form ${Date.now()}`
  const productTitle = `GB6e form product ${Date.now()}`
  const productId = await createProduct(request, await adminHeaders(request), productTitle)
  const posts = campaignPosts(page)

  // หน่วง response ของ POST แรกไว้จนกว่า test ปล่อย เพื่อพิสูจน์ว่าปุ่ม disabled ระหว่างรอ (กฎข้อ 17)
  let release: () => void = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  let heldOnce = false
  await page.route(`**${CAMPAIGNS_PATH}`, async (route) => {
    if (route.request().method() === "POST" && !heldOnce) {
      heldOnce = true
      await held
    }
    await route.continue()
  })

  // AC-50: ยังไม่เลือกสินค้า (เดิมฟอร์มส่งได้ = ทุกสินค้า) → error ที่ picker และไม่มี POST
  await step("ยังไม่เลือกสินค้าแล้ว submit → gb-product-required-error และไม่มี POST", async () => {
    await openCreateForm(page)
    await fillValidForm(page, name)
    await page.getByTestId("gb-campaign-create-submit").click()
    await expect(page.getByTestId("gb-product-required-error")).toBeVisible()
    await evidence("01-product-required-error")
    expect(posts).toHaveLength(0)
  })

  await step("เลือกสินค้า → error หาย; max_quantity=1, max_units_per_person=2 แล้ว submit → gb-max-quantity-error และไม่มี POST", async () => {
    await pickProduct(page, productTitle)
    await expect(page.getByTestId("gb-product-required-error")).toHaveCount(0)
    await page.getByTestId("gb-field-max_quantity").fill("1")
    await page.getByTestId("gb-field-max_units_per_person").fill("2")
    await page.getByTestId("gb-campaign-create-submit").click()
    await expect(page.getByTestId("gb-max-quantity-error")).toBeVisible()
    await evidence("02-max-quantity-error")
    expect(posts).toHaveLength(0)
  })

  await step("max_quantity=2 → error หาย; ends_at อดีต → gb-ends-at-warning", async () => {
    await page.getByTestId("gb-field-max_quantity").fill("2")
    await expect(page.getByTestId("gb-max-quantity-error")).toHaveCount(0)
    await expect(page.getByTestId("gb-ends-at-warning")).toHaveCount(0)
    await fillDatePicker(page.getByTestId("gb-field-ends_at"), ictLocal(-1))
    const warning = page.getByTestId("gb-ends-at-warning")
    await expect(warning).toBeVisible()
    // GB-N1: เป็นคำเตือน (ยังส่งได้) จึงใช้สีเตือน ไม่ใช่สี error ของ gb-max-quantity-error
    await expect(warning).not.toHaveClass(/text-ui-fg-error/)
    await expect(warning).toHaveClass(/text-ui-tag-orange-text/)
    await evidence("03-ends-at-warning")
  })

  await step("dblclick submit → POST 1 ครั้ง ปุ่ม disabled ระหว่างรอ แล้วแคมเปญ draft ใหม่ 1 แถว", async () => {
    const submit = page.getByTestId("gb-campaign-create-submit")
    await submit.dblclick()
    await expect(submit).toBeDisabled()
    expect(posts).toHaveLength(1)
    expect(posts[0].application_method.max_quantity).toBe(2)
    expect(posts[0].max_units_per_person).toBe(2)
    expect(posts[0].application_method.target_rules).toEqual([
      { attribute: "items.product.id", operator: "in", values: [productId] },
    ])
    const response = page.waitForResponse(
      (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
    )
    release()
    expect((await response).status()).toBe(200)
    await expect(page.getByTestId("gb-campaign-create-submit")).toHaveCount(0)
    const row = page.locator("tbody tr").filter({ hasText: name })
    await expect(row).toHaveCount(1)
    await expect(row).toContainText("draft")
    expect(posts).toHaveLength(1)
  })
})

// AC-50 (แทน AC-33 เคสเลือก 2 สินค้า): picker เป็น single select
test("AC-50: เลือก A แล้วเลือก B ใน gb-product-picker → เหลือ B ตัวเดียว และ target_rules = [B]", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(90_000)
  const admin = await adminHeaders(request)
  const token = `GB6epick${Date.now()}`
  const [alphaId, betaId] = [
    await createProduct(request, admin, `${token} Alpha`),
    await createProduct(request, admin, `${token} Beta`),
  ]
  const posts = campaignPosts(page)
  const picker = page.getByTestId("gb-product-picker")
  const rows = picker.locator("tbody tr")
  const checkbox = (label: string) => rows.filter({ hasText: `${token} ${label}` }).getByRole("checkbox")

  await step("ฟอร์มไม่มีช่องกรอก product ID แบบข้อความอิสระ และไม่มีช่องเลือกทั้งหน้า", async () => {
    await openCreateForm(page)
    await fillValidForm(page, `GB-6e picker ${token}`)
    await expect(page.getByTestId("gb-field-product_ids")).toHaveCount(0)
    await expect(page.getByTestId("gb-field-product_id")).toHaveCount(0)
    await expect(page.getByText("Product IDs")).toHaveCount(0)
    await picker.getByRole("searchbox").fill(token)
    await expect(rows).toHaveCount(2)
    await expect(picker.locator("thead").getByRole("checkbox")).toHaveCount(0)
  })

  await step("เลือก Alpha แล้วเลือก Beta → Beta ติ๊กอยู่ตัวเดียว", async () => {
    await checkbox("Alpha").click()
    await expect(checkbox("Alpha")).toBeChecked()
    await checkbox("Beta").click()
    await expect(checkbox("Beta")).toBeChecked()
    await expect(checkbox("Alpha")).not.toBeChecked()
    await expect(page.getByTestId("gb-product-picker-count")).toContainText("1 selected")
    await evidence("04-product-picker-single")
  })

  await step("submit → body ของ POST มี target_rules items.product.id in [Beta]", async () => {
    const response = page.waitForResponse(
      (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
    )
    await page.getByTestId("gb-campaign-create-submit").click()
    expect((await response).status()).toBe(200)
    expect(posts).toHaveLength(1)
    expect(posts[0].application_method.target_rules).toEqual([
      { attribute: "items.product.id", operator: "in", values: [betaId] },
    ])
    expect(posts[0].application_method.target_rules?.[0].values).not.toContain(alphaId)
  })
})

// AC-50 (แทน AC-33 เคสข้ามหน้า): selection เป็น id ใน state ของฟอร์ม — เลือกตัวหน้า 2 แทนตัวหน้า 1
test("AC-50: เลือกสินค้าหน้า 1 แล้วเลือกตัวหน้า 2 → หน้า 1 ไม่ติ๊กแล้ว และ target_rules = [ตัวหน้า 2]", async ({
  page,
  request,
  step,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const token = `GB6epage${Date.now()}`
  // picker แสดงหน้าละ 5 แถว — 6 ตัวทำให้มีหน้าที่สอง
  const products: Record<string, string> = {}
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const title = `${token} P${n}`
    products[title] = await createProduct(request, admin, title)
  }
  const posts = campaignPosts(page)
  const picker = page.getByTestId("gb-product-picker")
  const rows = picker.locator("tbody tr")
  const picked: string[] = []

  await step("หน้า 1 เลือก 1 ตัว → หน้า 2 เลือก 1 ตัว → กลับหน้า 1 ตัวเดิมไม่ติ๊กแล้ว", async () => {
    await openCreateForm(page)
    await fillValidForm(page, `GB-6e paging ${token}`)
    await picker.getByRole("searchbox").fill(token)
    // รอผลค้นหา (debounce) ก่อน — หน้าแรกแบบไม่กรองก็มี 5 แถวเหมือนกัน
    await expect(rows.filter({ hasText: token })).toHaveCount(5)
    const first = rows.first()
    picked.push((await first.locator("td").nth(1).innerText()).trim())
    await first.getByRole("checkbox").click()
    await expect(page.getByTestId("gb-product-picker-count")).toContainText("1 selected")

    await picker.getByRole("button", { name: "Next" }).click()
    await expect(rows).toHaveCount(1)
    picked.push((await rows.first().locator("td").nth(1).innerText()).trim())
    await rows.first().getByRole("checkbox").click()
    await expect(rows.first().getByRole("checkbox")).toBeChecked()
    await expect(page.getByTestId("gb-product-picker-count")).toContainText("1 selected")

    await picker.getByRole("button", { name: "Prev" }).click()
    await expect(rows).toHaveCount(5)
    await expect(rows.filter({ hasText: picked[0] }).getByRole("checkbox")).not.toBeChecked()
  })

  await step("submit → target_rules มีเฉพาะตัวหน้า 2", async () => {
    const response = page.waitForResponse(
      (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
    )
    await page.getByTestId("gb-campaign-create-submit").click()
    expect((await response).status()).toBe(200)
    expect(posts[0].application_method.target_rules).toEqual([
      { attribute: "items.product.id", operator: "in", values: [products[picked[1]]] },
    ])
  })
})

// GB-13 (spec 04 กฎข้อ 33d, AC-52): key ต่อการเปิดฟอร์ม — response หาย (network error) แล้ว submit ซ้ำต้องได้แคมเปญเดิม
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

test("AC-52: body มี idempotency_key รูป UUID, submit ซ้ำหลัง network error ส่ง key เดิม, เปิดฟอร์มใหม่ได้ key ใหม่", async ({
  page,
  request,
  step,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const token = `GB13key${Date.now()}`
  const productTitle = `${token} product`
  await createProduct(request, admin, productTitle)
  const posts = campaignPosts(page)
  const submit = page.getByTestId("gb-campaign-create-submit")
  const rows = (name: string) => page.locator("tbody tr").filter({ hasText: name })

  // POST แรก: ส่งถึง backend จริง (สร้างแคมเปญแล้ว) แต่ browser ได้ network error แทน response
  let dropped = false
  await page.route(`**${CAMPAIGNS_PATH}`, async (route) => {
    if (route.request().method() === "POST" && !dropped) {
      dropped = true
      await route.fetch()
      await route.abort("failed")
      return
    }
    await route.continue()
  })

  await step("submit ครั้งแรก → network error ฟอร์มยังเปิดอยู่ และ body มี idempotency_key รูป UUID", async () => {
    await openCreateForm(page)
    await fillValidForm(page, `${token} first`)
    await pickProduct(page, productTitle)
    await submit.click()
    await expect.poll(() => posts.length).toBe(1)
    await expect(submit).toBeEnabled()
    expect(posts[0].idempotency_key).toMatch(UUID)
  })

  await step("submit ซ้ำในรอบเดิม → ส่ง key เดิม ได้ 200 และมีแคมเปญเดียว", async () => {
    const response = page.waitForResponse(
      (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
    )
    // toast "Failed to fetch" ของ step ก่อนทับปุ่ม submit มุมขวาบน
    await waitToastsGone(page)
    await submit.click()
    expect((await response).status()).toBe(200)
    expect(posts).toHaveLength(2)
    expect(posts[1].idempotency_key).toBe(posts[0].idempotency_key)
    await expect(submit).toHaveCount(0)
    await expect(rows(`${token} first`)).toHaveCount(1)
  })

  await step("ปิดแล้วเปิดฟอร์มใหม่ → key ใหม่ ได้แคมเปญใหม่", async () => {
    await clickCreateCampaign(page)
    await fillValidForm(page, `${token} second`)
    await pickProduct(page, productTitle)
    const response = page.waitForResponse(
      (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
    )
    await submit.click()
    expect((await response).status()).toBe(200)
    expect(posts).toHaveLength(3)
    expect(posts[2].idempotency_key).toMatch(UUID)
    expect(posts[2].idempotency_key).not.toBe(posts[0].idempotency_key)
    await expect(rows(`${token} second`)).toHaveCount(1)
    await expect(rows(`${token} first`)).toHaveCount(1)
  })
})

// ADM-7 (spec 08 AC-10, กฎ 5): DatePicker ตีความตาม timezone ของเครื่อง (test ตั้ง Asia/Bangkok) แล้วส่ง Date → ISO UTC;
// ⌘/Ctrl+Enter (KeyboundForm) ส่งฟอร์ม 1 ครั้ง
test("AC-10: กรอก starts 2026-12-01 10:00 / ends 2026-12-31 23:30 (เวลาไทย) แล้ว Meta/Control+Enter → POST 1 ครั้ง body เป็น UTC", async ({
  page,
  request,
  step,
}) => {
  test.setTimeout(90_000)
  const token = `ADM7tz${Date.now()}`
  const productTitle = `${token} product`
  await createProduct(request, await adminHeaders(request), productTitle)
  const posts = campaignPosts(page)

  await step("กรอกฟอร์มด้วย fillDatePicker แล้วกด ControlOrMeta+Enter ในช่อง Name", async () => {
    await openCreateForm(page)
    await fillValidForm(page, `ADM-7 tz ${token}`)
    await fillDatePicker(page.getByTestId("gb-field-starts_at"), "2026-12-01T10:00")
    await fillDatePicker(page.getByTestId("gb-field-ends_at"), "2026-12-31T23:30")
    await pickProduct(page, productTitle)
    const response = page.waitForResponse(
      (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
    )
    await page.getByTestId("gb-field-name").press("ControlOrMeta+Enter")
    expect((await response).status()).toBe(200)
    await expect(page.getByTestId("gb-campaign-create-submit")).toHaveCount(0)
  })

  await step("body ของ POST มี starts_at/ends_at เป็น UTC ของเวลาไทยที่กรอก และส่งครั้งเดียว", async () => {
    expect(posts).toHaveLength(1)
    expect(posts[0].starts_at).toBe("2026-12-01T03:00:00.000Z")
    expect(posts[0].ends_at).toBe("2026-12-31T16:30:00.000Z")
  })
})

// CORE-N48 (spec 01 กฎข้อ 227f, AC-723 — qa #1151): fillDatePicker ใน lng=th — DatePicker แสดงวัน/เดือน/ปี พ.ศ. ชั่วโมง 24 ชม.
// ค่าที่ส่งต้องเป็น UTC ของเวลาไทยที่กรอก เหมือนเคส en ของ ADM-7 ข้างบน (ปี พ.ศ. ไม่เลื่อน/ไม่ตีเป็น ค.ศ.)
test.describe("CORE-N48: fillDatePicker lng=th", () => {
  test.use(ADMIN_UI_OPTIONS_TH)

  test("กรอก starts_at/ends_at ใน admin ภาษาไทย → segment พ.ศ./24 ชม. และ POST ได้ UTC ของเวลาไทยที่กรอก", async ({
    page,
    request,
    step,
  }) => {
    test.setTimeout(90_000)
    const token = `N48th${Date.now()}`
    const productTitle = `${token} product`
    await createProduct(request, await adminHeaders(request), productTitle)
    const posts = campaignPosts(page)
    // วันสัมพัทธ์กับตอนนี้ (ไม่ใช้วันที่ตายตัว) + เวลาคงที่: 09:05 (ชั่วโมงหลักเดียว) และ 23:30 (พิสูจน์ 24 ชม. — en จะเป็น 11 PM)
    const startsAt = `${ictLocal(24).slice(0, 10)}T09:05`
    const endsAt = `${ictLocal(72).slice(0, 10)}T23:30`
    const utc = (local: string) => new Date(`${local}:00+07:00`).toISOString()
    const [, y, m, d, hh, mm] = endsAt.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)!
    const n = (v: string) => new RegExp(`^0?${Number(v)}$`)

    await step("เปิดฟอร์มภาษาไทยแล้วกรอกวันเวลาด้วย fillDatePicker(..., \"th\")", async () => {
      await openCreateForm(page, "th")
      await fillValidForm(page, `CORE-N48 th ${token}`, "th")
      await fillDatePicker(page.getByTestId("gb-field-starts_at"), startsAt, "th")
      await fillDatePicker(page.getByTestId("gb-field-ends_at"), endsAt, "th")
      // วัน/เดือน/ปี พ.ศ./ชั่วโมง 24 ชม./นาที — 5 segment ไม่มี AM/PM
      await expect(page.getByTestId("gb-field-ends_at").getByRole("spinbutton")).toHaveText([
        n(d),
        n(m),
        String(Number(y) + 543),
        n(hh),
        mm,
      ])
    })

    await step("ส่งฟอร์ม → body มี starts_at/ends_at เป็น UTC ของเวลาไทยที่กรอก", async () => {
      await pickProduct(page, productTitle)
      const response = page.waitForResponse(
        (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
      )
      await page.getByTestId("gb-field-name").press("ControlOrMeta+Enter")
      expect((await response).status()).toBe(200)
      expect(posts).toHaveLength(1)
      expect(posts[0].starts_at).toBe(utc(startsAt))
      expect(posts[0].ends_at).toBe(utc(endsAt))
    })
  })
})

// ADM-13 (spec 08 AC-17, กฎ 16, 18): หัวตาราง + ปุ่มสร้างอยู่ใน toolbar ของ DataTable แถวเดียวกัน (ไม่มีแถว toolbar ว่าง)
test.describe("ADM-13: หัวตารางรายการแคมเปญ", () => {
  test.use({ viewport: { width: 1280, height: 800 }, evidenceTarget: { feature: "admin-ui", taskId: "ADM-13" } })

  test("AC-17: heading และปุ่ม Create campaign อยู่แถวเดียวกันใน gb-campaigns-table และยังเห็นคำเตือน GBT-", async ({
    page,
    step,
    evidence,
  }) => {
    const table = page.getByTestId("gb-campaigns-table")
    const heading = table.getByRole("heading", { name: "Group-buy campaigns" })
    const create = table.getByRole("button", { name: "Create campaign" })

    await step("เปิด /app/group-buying → ใน wrapper มี heading 1 ตัว ปุ่ม 1 ตัว และเห็น gb-template-warning", async () => {
      await loginAdmin(page)
      await page.goto(`${BACKEND_URL}/app/group-buying`)
      await expect(heading).toHaveCount(1)
      await expect(create).toHaveCount(1)
      await expect(page.getByTestId("gb-template-warning")).toBeVisible()
    })

    await step("centerY ของปุ่มกับบล็อก heading+subHeading ต่างกันไม่เกิน 8px", async () => {
      // toolbar ของ DataTable จัด items-center — ปุ่มตรงกลางบล็อกที่ห่อ heading กับ subHeading (parent ของ heading)
      const headingBlock = heading.locator("..")
      await expect(headingBlock).toContainText("template promotion")
      // กัน test ผ่านลอยๆ ถ้า parent กลายเป็นแถวที่ครอบปุ่มด้วย
      await expect(headingBlock.getByRole("button", { name: "Create campaign" })).toHaveCount(0)
      const [blockBox, createBox] = await Promise.all([headingBlock.boundingBox(), create.boundingBox()])
      if (!blockBox || !createBox) throw new Error("ไม่พบตำแหน่งของบล็อกหัวตารางหรือปุ่ม Create campaign")
      const centerY = (box: { y: number; height: number }) => box.y + box.height / 2
      expect(Math.abs(centerY(createBox) - centerY(blockBox))).toBeLessThanOrEqual(8)
      await evidence("01-list-toolbar")
    })
  })
})

// ADM-15 (spec 08 AC-19, กฎ 19): ช่องตัวเลขเป็น NumberInput ("e" ไม่ถือเป็นค่าว่าง), เปิดซ้อนไม่ได้,
// ปิด modal แล้ว focus กลับปุ่ม "Create campaign" และเปิดใหม่ได้ฟอร์มว่าง + key ใหม่
test.describe("ADM-15: ฟอร์มสร้างแคมเปญ — NumberInput และ focus", () => {
  test.use({ viewport: { width: 1280, height: 800 }, evidenceTarget: { feature: "admin-ui", taskId: "ADM-15" } })

  test("AC-19: \"e\" ใน Max total orders → error ใต้ช่องไม่ POST, ว่าง → null, dblclick เปิด dialog เดียว, Escape คืน focus, เปิดใหม่ได้ฟอร์มว่าง + key ใหม่", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const token = `ADM15${Date.now()}`
    const productTitle = `${token} product`
    await createProduct(request, await adminHeaders(request), productTitle)
    const posts = campaignPosts(page)
    const create = page.getByTestId("gb-campaigns-table").getByRole("button", { name: "Create campaign" })
    const submit = page.getByTestId("gb-campaign-create-submit")
    const maxTotalOrders = page.getByTestId("gb-field-max_total_orders")
    const maxTotalOrdersError = page.getByTestId("gb-max-total-orders-error")
    const submitAndWait200 = async () => {
      const response = page.waitForResponse(
        (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
      )
      await submit.click()
      expect((await response).status()).toBe(200)
      await expect(submit).toHaveCount(0)
    }

    await step("พิมพ์ \"e\" ใน Max total orders แล้วส่ง → gb-max-total-orders-error และไม่มี POST", async () => {
      await openCreateForm(page)
      await fillValidForm(page, `${token} first`)
      await pickProduct(page, productTitle)
      await maxTotalOrders.pressSequentially("e")
      await submit.click()
      await expect(maxTotalOrdersError).toBeVisible()
      await expect(maxTotalOrdersError).toHaveText("Max total orders must be a whole number greater than 0")
      await evidence("01-max-total-orders-error")
      expect(posts).toHaveLength(0)
    })

    await step("ล้างช่อง (ว่าง) แล้วส่ง → error หาย POST 1 ครั้ง max_total_orders = null", async () => {
      await maxTotalOrders.fill("")
      await expect(maxTotalOrdersError).toHaveCount(0)
      await submitAndWait200()
      expect(posts).toHaveLength(1)
      expect(posts[0]).toHaveProperty("max_total_orders", null)
    })

    await step("dblclick ปุ่ม Create campaign → dialog 1 ตัว (ไม่เปิดซ้อน)", async () => {
      await waitToastsGone(page)
      await create.dblclick()
      await expect(submit).toBeVisible()
      await expect(page.getByRole("dialog")).toHaveCount(1)
    })

    await step("พิมพ์ชื่อแล้วกด Escape → ยืนยันทิ้งฟอร์ม (ADM-27) → modal ปิด และ focus อยู่ที่ปุ่ม Create campaign", async () => {
      await page.getByTestId("gb-field-name").fill(`${token} discarded`)
      await page.keyboard.press("Escape")
      await page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click()
      await expect(page.getByRole("dialog")).toHaveCount(0)
      await expect(create).toBeFocused()
      await evidence("02-focus-returned")
    })

    await step("เปิดใหม่ → ช่องชื่อว่าง และส่งแล้วได้ idempotency_key ใหม่", async () => {
      await clickCreateCampaign(page)
      await expect(page.getByTestId("gb-field-name")).toHaveValue("")
      await fillValidForm(page, `${token} second`)
      await pickProduct(page, productTitle)
      await submitAndWait200()
      expect(posts).toHaveLength(2)
      expect(posts[1].idempotency_key).toMatch(UUID)
      expect(posts[1].idempotency_key).not.toBe(posts[0].idempotency_key)
    })
  })
})

// ADM-32 (spec 08 AC-37, กฎ 36): รูปค่าของช่องตัวเลข (ติดลบ/ทศนิยม/0/เกิน int4) เป็น error ใต้ช่อง — ไม่ใช่ toast และไม่ POST;
// 400 ที่ schema ไม่ครอบยังเป็น toast
test.describe("ADM-32: error ใต้ช่องตัวเลขของฟอร์มสร้างแคมเปญ", () => {
  test.use({ viewport: { width: 1280, height: 800 }, evidenceTarget: { feature: "admin-ui", taskId: "ADM-32" } })

  const toasts = (page: Page) => page.locator("[data-sonner-toast]")

  /** ส่งฟอร์มแล้วตรวจว่า error อยู่ใต้ช่อง (aria-invalid) ไม่มี toast และไม่มี POST */
  async function expectFieldError(page: Page, posts: CampaignPost[], key: string, errorTestId: string) {
    await page.getByTestId("gb-campaign-create-submit").click()
    await expect(page.getByTestId(errorTestId)).toBeVisible()
    await expect(page.getByTestId(`gb-field-${key}`)).toHaveAttribute("aria-invalid", "true")
    await expect(toasts(page)).toHaveCount(0)
    expect(posts).toHaveLength(0)
  }

  test("AC-37b: max_total_orders -1/1.5/0/2147483648/99999999999999999999, target_value -3, discount_value -10 → error ใต้ช่องไม่ POST; 2147483647 → POST 200", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const token = `ADM32${Date.now()}`
    const productTitle = `${token} product`
    await createProduct(request, admin, productTitle)
    const posts = campaignPosts(page)
    const maxTotalOrders = page.getByTestId("gb-field-max_total_orders")
    const maxTotalOrdersError = page.getByTestId("gb-max-total-orders-error")
    const created: string[] = []

    try {
      await step("กรอกฟอร์มที่ถูกต้องครบ", async () => {
        await openCreateForm(page)
        await fillValidForm(page, `${token} campaign`)
        await pickProduct(page, productTitle)
      })

      for (const value of ["-1", "1.5", "0", "2147483648", "99999999999999999999"]) {
        await step(`max_total_orders = ${value} แล้วส่ง → gb-max-total-orders-error, aria-invalid, ไม่มี toast/POST`, async () => {
          await maxTotalOrders.fill("")
          await expect(maxTotalOrdersError).toHaveCount(0)
          await maxTotalOrders.fill(value)
          await expectFieldError(page, posts, "max_total_orders", "gb-max-total-orders-error")
          if (value === "-1") await evidence("01-max-total-orders-negative")
          if (value === "2147483648") await evidence("02-max-total-orders-above-int4")
        })
      }

      await step("target_value = -3 → gb-target-value-error ไม่มี POST", async () => {
        await maxTotalOrders.fill("")
        await page.getByTestId("gb-field-target_value").fill("-3")
        await expectFieldError(page, posts, "target_value", "gb-target-value-error")
        await page.getByTestId("gb-field-target_value").fill("3")
      })

      await step("discount_value = -10 → gb-discount-value-error ไม่มี POST", async () => {
        await page.getByTestId("gb-field-discount_value").fill("-10")
        await expectFieldError(page, posts, "discount_value", "gb-discount-value-error")
        await page.getByTestId("gb-field-discount_value").fill("10")
      })

      await step("max_total_orders = 2147483647 → POST 1 ครั้ง body 2147483647 และ 200", async () => {
        await maxTotalOrders.fill("2147483647")
        const response = page.waitForResponse(
          (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
        )
        await page.getByTestId("gb-campaign-create-submit").click()
        const res = await response
        expect(res.status()).toBe(200)
        created.push((await res.json()).campaign.id)
        expect(posts).toHaveLength(1)
        expect(posts[0].max_total_orders).toBe(2147483647)
        await expect(page.getByTestId("gb-campaign-create-submit")).toHaveCount(0)
      })
    } finally {
      for (const id of created) {
        const del = await request.delete(`${BACKEND_URL}${CAMPAIGNS_PATH}/${id}`, { headers: admin })
        expect.soft(del.ok(), `ลบแคมเปญของ test ${id}: ${del.status()}`).toBe(true)
      }
    }
  })

  test("AC-37c: 400 ที่ schema ไม่ครอบ → toast ข้อความของ backend 1 ตัว ไม่มี error ใต้ช่อง และ modal ยังเปิด", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(90_000)
    const token = `ADM32toast${Date.now()}`
    const productTitle = `${token} product`
    const message = `ADM-32 backend rejected ${token}`
    await createProduct(request, await adminHeaders(request), productTitle)
    await page.route(`**${CAMPAIGNS_PATH}`, async (route) => {
      if (route.request().method() !== "POST") return route.continue()
      await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ type: "invalid_data", message }) })
    })

    await step("กรอกฟอร์มที่ถูกต้องแล้วส่ง → backend ตอบ 400", async () => {
      await openCreateForm(page)
      await fillValidForm(page, `${token} campaign`)
      await pickProduct(page, productTitle)
      const response = page.waitForResponse(
        (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
      )
      await page.getByTestId("gb-campaign-create-submit").click()
      expect((await response).status()).toBe(400)
    })

    await step("toast ข้อความของ test 1 ตัว ไม่มี gb-*-error ที่ visible ใน dialog และปุ่ม submit ยังอยู่", async () => {
      await expect(toasts(page).filter({ hasText: message })).toHaveCount(1)
      const fieldErrors = page.getByRole("dialog").locator('[data-testid^="gb-"][data-testid$="-error"]')
      await expect(fieldErrors.filter({ visible: true })).toHaveCount(0)
      await expect(page.getByTestId("gb-campaign-create-submit")).toBeVisible()
      await evidence("03-backend-400-toast")
    })
  })
})

// GB-N19 (spec 04 กฎข้อ 72, AC-613): ค่าที่ไม่มีทางครบเป้า → error ใต้ช่องที่ขัดกันทุกช่อง ไม่ส่ง request; แก้แล้วสร้างได้
test.describe("GB-N19: ฟอร์มสร้างแคมเปญ — เป้าที่ไม่มีทางครบ", () => {
  test.use({ viewport: { width: 1280, height: 800 }, evidenceTarget: { feature: "r75", taskId: "GB-N19" } })

  test("AC-613: people 6 / max people per group 5 → gb-target-value-error + gb-max-people-per-group-error, POST 0; แก้เป็น 5 → สร้างสำเร็จ", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const token = `GBN19${Date.now()}`
    const productTitle = `${token} product`
    await createProduct(request, admin, productTitle)
    let postCount = 0
    await page.route(`**${CAMPAIGNS_PATH}`, async (route) => {
      if (route.request().method() === "POST") postCount++
      await route.continue()
    })
    const targetError = page.getByTestId("gb-target-value-error")
    const maxPeopleError = page.getByTestId("gb-max-people-per-group-error")
    const created: string[] = []

    try {
      await step("กรอกฟอร์ม target people 6 และ max people per group 5", async () => {
        await openCreateForm(page)
        await fillValidForm(page, `${token} campaign`)
        await pickProduct(page, productTitle)
        await page.getByTestId("gb-field-target_type").click()
        await page.getByTestId("gb-option-target_type-people").click()
        await expect(page.getByTestId("gb-field-target_type")).toContainText("people")
        await page.getByTestId("gb-field-target_value").fill("6")
        await page.getByTestId("gb-field-max_people_per_group").fill("5")
      })

      await step("submit → error ใต้ทั้งสองช่อง aria-invalid ไม่มี toast และ POST = 0", async () => {
        await page.getByTestId("gb-campaign-create-submit").click()
        await expect(targetError).toBeVisible()
        await expect(maxPeopleError).toBeVisible()
        for (const error of [targetError, maxPeopleError]) {
          await expect(error).toHaveText("Target can't be reached: Target 6 exceeds Max people per group 5")
        }
        for (const key of ["target_value", "max_people_per_group"]) {
          await expect(page.getByTestId(`gb-field-${key}`)).toHaveAttribute("aria-invalid", "true")
        }
        await expect(page.locator("[data-sonner-toast]")).toHaveCount(0)
        expect(postCount).toBe(0)
        // ภาพหลักฐาน: สูงพอให้เห็น error ทั้งสองช่องในภาพเดียว (ช่อง target อยู่บนสุดของภาพ)
        for (const [width, height] of [[1280, 900], [390, 960]]) {
          await page.setViewportSize({ width, height })
          await page.getByTestId("gb-field-target_value").evaluate((el) => el.parentElement?.parentElement?.scrollIntoView())
          await evidence(`after-campaign-form-${width}`)
        }
        await page.setViewportSize({ width: 1280, height: 800 })
      })

      await step("แก้ target เป็น 5 (= max people per group) แล้ว submit → POST 1 ครั้ง 200 และ modal ปิด", async () => {
        await page.getByTestId("gb-field-target_value").fill("5")
        const response = page.waitForResponse(
          (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
        )
        await page.getByTestId("gb-campaign-create-submit").click()
        const res = await response
        expect(res.status()).toBe(200)
        created.push((await res.json()).campaign.id)
        expect(postCount).toBe(1)
        await expect(page.getByTestId("gb-campaign-create-submit")).toHaveCount(0)
      })
    } finally {
      for (const id of created) {
        const del = await request.delete(`${BACKEND_URL}${CAMPAIGNS_PATH}/${id}`, { headers: admin })
        expect.soft(del.ok(), `ลบแคมเปญของ test ${id}: ${del.status()}`).toBe(true)
      }
    }
  })
})

// GB-N36 (spec 04 กฎ 91, AC-710): error ของกฎ 72 เป็นชุด — แก้ช่องหนึ่งในชุดแล้ว error ของช่องอื่นในชุดหายด้วย (ไม่ค้างจน submit ใหม่);
// submit ใหม่ตรวจกฎ 72 อีกครั้ง; ถ้อยคำ "exceeds" (lng=en — ADR-031)
test.describe("GB-N36: ฟอร์มสร้างแคมเปญ — ล้าง error ของเป้าที่ไม่มีทางครบทั้งชุด", () => {
  test.use({ viewport: { width: 1280, height: 900 }, evidenceTarget: { feature: "r77", taskId: "GB-N36" } })

  test("AC-710: people 6 / max people 5 → แก้ max people เป็น 6 → error ทั้งสองช่องหาย POST 0; แก้ target 7 แล้ว submit → error กลับมา; target 6 → สร้างสำเร็จ", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    const token = `GBN36${Date.now()}`
    const productTitle = `${token} product`
    await createProduct(request, admin, productTitle)
    let postCount = 0
    await page.route(`**${CAMPAIGNS_PATH}`, async (route) => {
      if (route.request().method() === "POST") postCount++
      await route.continue()
    })
    const targetError = page.getByTestId("gb-target-value-error")
    const maxPeopleError = page.getByTestId("gb-max-people-per-group-error")
    const showErrors = async (name: string) => {
      await page.getByTestId("gb-field-target_value").evaluate((el) => el.parentElement?.parentElement?.scrollIntoView())
      await evidence(name)
    }
    const created: string[] = []

    try {
      await step("กรอก people 6 / max people per group 5 แล้ว submit → error ใต้ทั้งสองช่อง", async () => {
        await openCreateForm(page)
        await fillValidForm(page, `${token} campaign`)
        await pickProduct(page, productTitle)
        await page.getByTestId("gb-field-target_type").click()
        await page.getByTestId("gb-option-target_type-people").click()
        await expect(page.getByTestId("gb-field-target_type")).toContainText("people")
        await page.getByTestId("gb-field-target_value").fill("6")
        await page.getByTestId("gb-field-max_people_per_group").fill("5")
        await page.getByTestId("gb-campaign-create-submit").click()
        for (const error of [targetError, maxPeopleError]) {
          await expect(error).toHaveText("Target can't be reached: Target 6 exceeds Max people per group 5")
        }
        await showErrors("before-edit-1280")
      })

      await step("แก้ max people per group เป็น 6 (ไม่ submit) → error ของทั้งสองช่องหาย aria-invalid ไม่ใช่ true และ POST = 0", async () => {
        await page.getByTestId("gb-field-max_people_per_group").fill("6")
        await expect(targetError).toBeHidden()
        await expect(maxPeopleError).toBeHidden()
        for (const key of ["target_value", "max_people_per_group"]) {
          await expect(page.getByTestId(`gb-field-${key}`)).not.toHaveAttribute("aria-invalid", "true")
        }
        expect(postCount).toBe(0)
        await page.getByTestId("gb-field-max_people_per_group").blur()
        await showErrors("after-edit-1280")
      })

      await step("แก้ target เป็น 7 แล้ว submit → error ของชุดกลับมาด้วยค่าใหม่ POST = 0", async () => {
        await page.getByTestId("gb-field-target_value").fill("7")
        await page.getByTestId("gb-campaign-create-submit").click()
        for (const error of [targetError, maxPeopleError]) {
          await expect(error).toHaveText("Target can't be reached: Target 7 exceeds Max people per group 6")
        }
        expect(postCount).toBe(0)
      })

      await step("แก้ target เป็น 6 แล้ว submit → POST 1 ครั้ง 200 และ modal ปิด", async () => {
        await page.getByTestId("gb-field-target_value").fill("6")
        await expect(targetError).toBeHidden()
        await expect(maxPeopleError).toBeHidden()
        const response = page.waitForResponse(
          (res) => res.request().method() === "POST" && new URL(res.url()).pathname === CAMPAIGNS_PATH
        )
        await page.getByTestId("gb-campaign-create-submit").click()
        const res = await response
        expect(res.status()).toBe(200)
        created.push((await res.json()).campaign.id)
        expect(postCount).toBe(1)
        await expect(page.getByTestId("gb-campaign-create-submit")).toHaveCount(0)
      })
    } finally {
      for (const id of created) {
        const del = await request.delete(`${BACKEND_URL}${CAMPAIGNS_PATH}/${id}`, { headers: admin })
        expect.soft(del.ok(), `ลบแคมเปญของ test ${id}: ${del.status()}`).toBe(true)
      }
    }
  })
})
