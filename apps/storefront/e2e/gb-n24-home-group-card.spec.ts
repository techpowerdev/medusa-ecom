import { Locator, Page } from "@playwright/test"

import { FLASH_ITEM_QUOTA_FULL_TEXT } from "../src/lib/util/flash-sale"
import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, joinWith, stockedProduct, type StockedProduct, type TeamGroupCtx } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, createCustomer, ok, publishableKey, statusDetail, variantOf } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N24 (spec 04 กฎ 78, AC-622–623): การ์ด `group-campaign-card` หน้าแรก — สินค้าของ test เอง (ไม่มีแฟลช)
// G1 pool เป้า 3 ชิ้น 2 กลุ่ม (1/3, 2/3) → ลิงก์เข้าร่วมชี้กลุ่ม 2/3 + "ดูอีก 1 กลุ่มที่เปิดอยู่" ไปหน้ารายการ
// G2 both เป้า 3 ชิ้น `max_total_orders: 1` join ครบ (sold_out) → การ์ดจาง + "สิทธิ์หมดแล้ว" + นับถอยหลัง ไม่มีปุ่มสร้างทีม/ลิงก์เข้าร่วม
// หน้าแรก static (ISR, ADR-017) → reload จนเห็นข้อมูลภายใน 90 วินาที; หา element ด้วย data-testid (ADR-014); afterAll ปิดแคมเปญแล้วลบสินค้า
test.use({ evidenceTarget: { feature: "r75", taskId: "GB-N24" } })
test.describe.configure({ mode: "serial" })

const FRESH_WITHIN_MS = 90_000
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]

let admin: Headers
const products: StockedProduct[] = []
const ids = { g1: "", g2: "" }
const g1Tokens: string[] = []
let createdAt = 0

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  const pk = await publishableKey(request, admin)
  const store = { "x-publishable-api-key": pk }
  // รูปของสินค้าใน seed ให้การ์ดมีรูปจริง (ตรวจรูปจาง)
  const seed = await ok(await request.get(`${BACKEND_URL}/store/products?handle=t-shirt&fields=thumbnail`, { headers: store }), "seed")
  const thumbnail: string | undefined = seed.products[0]?.thumbnail ?? undefined
  const p1 = await stockedProduct(request, admin, 100, { thumbnail })
  const p2 = await stockedProduct(request, admin, 100, { thumbnail })
  products.push(p1, p2)
  const { regions } = await ok(await request.get(`${BACKEND_URL}/store/regions`, { headers: store }), "regions")
  const regionId = regions.find((r: { countries: { iso_2: string }[] }) => r.countries.some((x) => x.iso_2 === CC)).id
  const pct10 = { type: "percentage", value: 10 } as const

  ids.g1 = await groupCampaignFor(request, p1.productId, { mode: "pool", discount: pct10, target_type: "units", target_value: 3 })
  ids.g2 = await groupCampaignFor(request, p2.productId, {
    mode: "both",
    discount: pct10,
    target_type: "units",
    target_value: 3,
    max_total_orders: 1,
  })

  const pool = async (campaignId: string) => {
    const res = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${campaignId}/groups`, { headers: admin, data: {} })
    expect(res.status(), await statusDetail(res, "create pool", 201)).toBe(201)
    const { group } = await res.json()
    return group as { id: string; join_token: string }
  }
  const join = async (p: StockedProduct, g: { id: string; join_token: string }, quantity: number) => {
    const { variantId } = await variantOf(request, pk, p.handle)
    const ctx: TeamGroupCtx = { admin, pk, variantId, regionId, groupId: g.id, token: g.join_token }
    await joinWith(request, ctx, await createCustomer(request, pk), [{ variant_id: variantId, quantity }])
  }
  const a = await pool(ids.g1)
  const b = await pool(ids.g1)
  g1Tokens.push(a.join_token, b.join_token)
  await join(p1, a, 1)
  await join(p1, b, 2)
  const c = await pool(ids.g2)
  await join(p2, c, 1)

  const { campaigns } = await ok(await request.get(`${BACKEND_URL}/store/group-buy/campaigns/active`, { headers: store }), "active")
  expect(campaigns.find((x: { id: string }) => x.id === ids.g2)?.sold_out, "G2 sold_out").toBe(true)
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // แคมเปญ active ลบไม่ได้ → ปิด (ended) ก่อนลบสินค้า
  for (const id of Object.values(ids).filter(Boolean)) {
    await ok(
      await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } }),
      `end ${id}`
    )
  }
  await deleteAllThenExpectOk(
    request,
    admin,
    products.map((p) => `/admin/products/${p.productId}`)
  )
})

const cardOf = (page: Page, id: string) => page.locator(`[data-testid="group-campaign-card"][data-campaign-id="${id}"]`)

/** reload หน้าแรกจนการ์ด G1 มีกลุ่ม 2/3 และ G2 สิทธิ์หมด (≤ 90 วินาทีนับจากสร้างข้อมูล) */
async function openHome(page: Page) {
  await expect(async () => {
    await page.goto(`/${CC}`)
    await expect(cardOf(page, ids.g1).getByTestId("group-campaign-progress")).toContainText("2 / 3", { timeout: 2_000 })
    await expect(cardOf(page, ids.g2)).toHaveAttribute("data-quota-full", "true", { timeout: 2_000 })
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 15_000) })
}

/**
 * ค่าที่วัดจาก browser บนการ์ด: contrast ของทุก element ที่มีข้อความตรง (สีแปลงผ่าน canvas เป็น sRGB เพราะ theme เป็น oklch;
 * พื้น = background ทึบใกล้สุด; สูตร relative luminance ของ WCAG), opacity สะสมของข้อความ/รูป, สีของ element ทดสอบ `text-foreground`
 */
async function measure(card: Locator) {
  return card.evaluate((root) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const rgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    }
    const lum = ([r, g, b]: number[]) => {
      const c = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
    }
    const background = (el: Element | null): number[] => {
      for (let n = el; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor)
        if (c[3] === 255) return c
      }
      return [255, 255, 255, 255]
    }
    const opacity = (el: Element) => {
      let o = 1
      for (let n: Element | null = el; n; n = n.parentElement) {
        o *= Number(getComputedStyle(n).opacity)
        if (n === root) break
      }
      return o
    }
    const probe = document.createElement("span")
    probe.className = "text-foreground"
    document.body.appendChild(probe)
    const foreground = getComputedStyle(probe).color
    probe.remove()
    const texts = Array.from(root.querySelectorAll("*")).filter((el) =>
      Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())
    )
    const note = root.querySelector('[data-testid="group-campaign-quota-full"]')!
    const image = root.querySelector('[data-testid="group-campaign-thumbnail"]')!
    return {
      texts: texts.map((el) => {
        const [a, b] = [lum(rgba(getComputedStyle(el).color)), lum(background(el))]
        return {
          text: (el.textContent ?? "").trim().slice(0, 30),
          contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          opacity: opacity(el),
        }
      }),
      foreground,
      noteColor: getComputedStyle(note).color,
      noteLines: note.getClientRects().length,
      imageOpacity: opacity(image),
    }
  })
}

for (const viewport of VIEWPORTS) {
  test(`AC-622/623 การ์ดกลุ่มหน้าแรก: กลุ่มใกล้ครบ + ดูอีก N กลุ่ม, สิทธิ์หมดจาง (${viewport.width})`, async ({ page, step, evidence }) => {
    test.setTimeout(FRESH_WITHIN_MS + 90_000)
    await page.setViewportSize(viewport)
    const g1 = cardOf(page, ids.g1)
    const g2 = cardOf(page, ids.g2)

    await step("เปิดหน้าแรกจนเห็นการ์ด G1 และ G2", async () => {
      await openHome(page)
    })

    await step("G1: ลิงก์เข้าร่วมชี้กลุ่ม 2/3 และมี ดูอีก 1 กลุ่ม ไปหน้ารายการ", async () => {
      await expect(g1.getByTestId("group-pool-link")).toHaveAttribute("href", new RegExp(`/${CC}/g/${g1Tokens[1]}$`))
      const more = g1.getByTestId("group-campaign-more-pools")
      await expect(more).toHaveText(/ดูอีก 1 กลุ่ม/)
      await expect(more).toHaveAttribute("href", `/${CC}/group-buy/${ids.g1}`)
      await expect(g1.getByTestId("group-campaign-link")).toHaveAttribute("href", `/${CC}/group-buy/${ids.g1}`)
      await expect(g1.getByTestId("group-campaign-price").locator("s")).toHaveCSS("text-decoration-line", "line-through")
      await expect(g1).not.toHaveAttribute("data-quota-full", /.*/)
      await g1.scrollIntoViewIfNeeded()
      await expect(g1.getByTestId("group-campaign-thumbnail").locator("img")).toHaveJSProperty("complete", true)
      await evidence(`g1-featured-${viewport.width}`)
    })

    await step("G2: สิทธิ์หมดแล้ว + นับถอยหลัง ไม่มีปุ่มสร้างทีม/ลิงก์เข้าร่วม; ข้อความ contrast ≥ 4.5:1", async () => {
      const note = g2.getByTestId("group-campaign-quota-full")
      await expect(note).toHaveText(FLASH_ITEM_QUOTA_FULL_TEXT)
      await expect(note).toHaveText(THAI)
      await expect(g2.getByTestId("group-campaign-countdown")).toContainText(/\d+:\d{2}:\d{2}/)
      await expect(g2.getByTestId("group-create-team-button")).toHaveCount(0)
      await expect(g2.getByTestId("group-pool-link")).toHaveCount(0)
      await expect(g2.getByTestId("group-campaign-more-pools")).toHaveCount(0)
      await g2.scrollIntoViewIfNeeded()
      await expect(g2.getByTestId("group-campaign-thumbnail").locator("img")).toHaveJSProperty("complete", true)
      const m = await measure(g2)
      expect(m.texts.length, "มีข้อความบนการ์ด").toBeGreaterThan(4)
      for (const t of m.texts) {
        expect(t.contrast, `contrast "${t.text}" ≥ 4.5:1`).toBeGreaterThanOrEqual(4.5)
        expect(t.opacity, `ไม่มี opacity บน "${t.text}"`).toBe(1)
      }
      expect(m.noteColor, "สิทธิ์หมดแล้ว สี text-foreground").toBe(m.foreground)
      expect(m.noteLines, "สิทธิ์หมดแล้ว บรรทัดเดียว").toBe(1)
      expect(m.imageOpacity, "รูปจาง").toBeLessThan(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "หน้าไม่เลื่อนแนวนอน").toBe(true)
      await evidence(`g2-sold-out-${viewport.width}`)
    })

    await step("คลิกชื่อแคมเปญ G2 → หน้ารายการกลุ่ม", async () => {
      await g2.getByTestId("group-campaign-link").click()
      await expect(page).toHaveURL(new RegExp(`/${CC}/group-buy/${ids.g2}$`))
      await expect(page.getByTestId("group-list-page")).toBeVisible()
    })
  })
}
