import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"

// SFUI-N19 (spec 09 กฎข้อ 132, AC-687): ชื่อ collection เป็นคำเดียวยาว (ตัวเลขติดกันแบบชื่อที่ e2e สร้าง — qa #1117) ใน footer
// ตัดบรรทัดในคอลัมน์ของตัวเอง หน้าไม่ล้นแนวนอนที่ 320/390 — สร้าง 4 collection (> 3 = รายการ 2 คอลัมน์ กรณีแคบที่สุด)
// footer อ่าน collection ผ่าน Data Cache (`CATALOG_REVALIDATE_SECONDS` 60 — FS-17) → reload จนเห็นชื่อ (≤ 150 วิ)
test.use({ evidenceTarget: { feature: "r77", taskId: "SFUI-N19" } })

const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
]

let admin: Headers
const collectionIds: string[] = []
let title = ""

test.beforeAll(async ({ request }) => {
  admin = await adminHeaders(request)
  const run = `${Date.now()}`
  // คำเดียว ≥ 30 ตัว ไม่มีช่องว่าง (ตัวเลขติดกันแบบ `FS-N3 1735...` ที่ซ้ำกันหลายรอบ)
  title = `SFUIN19${run}${run}`
  for (let i = 0; i < 4; i++) {
    const { collection } = await ok(
      await request.post(`${BACKEND_URL}/admin/collections`, {
        headers: admin,
        data: { title: `${title}${i}`, handle: `e2e-sfuin19-${run}-${i}` },
      }),
      "create collection"
    )
    collectionIds.push(collection.id)
  }
})

test.afterAll(async ({ request }) => {
  await deleteAllThenExpectOk(request, admin, collectionIds.map((id) => `/admin/collections/${id}`))
})

test("AC-687: ชื่อ collection คำเดียวยาวใน footer ตัดบรรทัด หน้าไม่ล้นแนวนอนที่ 320/390", async ({ page, step, evidence }) => {
  test.setTimeout(240_000)
  expect(title.length).toBeGreaterThanOrEqual(30)
  expect(title).not.toMatch(/\s/)
  const links = page.getByTestId("footer-collection-link").filter({ hasText: title })

  await step("footer แสดง collection ชื่อยาวของ test (รอ Data Cache)", async () => {
    await page.setViewportSize(VIEWPORTS[0])
    await expect(async () => {
      await page.goto(`/${CC}/shipping`)
      await expect(links.first()).toBeAttached({ timeout: 5_000 })
    }).toPass({ intervals: [2_000, 5_000], timeout: 150_000 })
  })

  for (const viewport of VIEWPORTS) {
    await step(`${viewport.width}: ลิงก์ collection อยู่ในจอ ตัด > 1 บรรทัด และ scrollWidth = innerWidth`, async () => {
      await page.setViewportSize(viewport)
      await page.goto(`/${CC}/shipping`)
      const link = links.first()
      await link.scrollIntoViewIfNeeded()
      const m = await link.evaluate((el) => {
        // ลิงก์เป็น inline — นับบรรทัดจาก <li> ที่ห่อ (block) ส่วนขอบขวาวัดจากตัวลิงก์
        const li = el.parentElement!
        return {
          right: el.getBoundingClientRect().right,
          lines: Math.round(li.getBoundingClientRect().height / parseFloat(getComputedStyle(li).lineHeight)),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }
      })
      expect(m.innerWidth).toBe(viewport.width)
      expect(m.scrollWidth, "documentElement.scrollWidth = innerWidth").toBe(m.innerWidth)
      expect(m.right, "ลิงก์ collection right ≤ viewport").toBeLessThanOrEqual(viewport.width)
      expect(m.lines, "ชื่อ collection ตัด > 1 บรรทัด").toBeGreaterThan(1)
      await evidence(`footer-collection-${viewport.width}`)
    })
  }
})
