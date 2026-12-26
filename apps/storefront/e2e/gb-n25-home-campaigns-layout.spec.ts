import { Locator, Page } from "@playwright/test"

import { deleteAllThenExpectOk } from "./support/cleanup"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { groupCampaignFor, stockedProduct, type StockedProduct } from "./support/group-buy"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders } from "./support/medusa"
import { THAI } from "./support/thai-text"

// GB-N25 (spec 04 กฎ 79b–d, AC-625; ADR-055): ส่วน `home-campaigns` — จอ < 1024px แถวเดียวปัดด้านข้าง (Embla), ≥ 1024px grid 2 คอลัมน์
// ใน DOM ชุดเดียว · แคมเปญกลุ่ม pool 3 แคมเปญบนสินค้าของ test เอง (ไม่มีแฟลช — ไม่มีการ์ดเต็มแถว) · จอ < 1024px แถวล้นถึงขอบจอ การ์ด ~85% ของ viewport · หน้าแรก static (ISR, ADR-017) → reload
// จนเห็นการ์ดภายใน 90 วินาที · หา element ด้วย data-testid (ADR-014) · ค่าตำแหน่งอ่านหลัง Embla หยุดเคลื่อน (poll จนนิ่ง — ไม่วัดกลาง animation)
test.use({ evidenceTarget: { feature: "r75", taskId: "GB-N25" } })
test.describe.configure({ mode: "serial" })

const FRESH_WITHIN_MS = 90_000
const pct10 = { type: "percentage", value: 10 } as const

let admin: Headers
const products: StockedProduct[] = []
const ids: string[] = []
let createdAt = 0

test.beforeAll(async ({ request }) => {
  test.setTimeout(180_000)
  admin = await adminHeaders(request)
  for (let i = 0; i < 3; i++) {
    const p = await stockedProduct(request, admin, 100)
    products.push(p)
    ids.push(await groupCampaignFor(request, p.productId, { mode: "pool", discount: pct10, target_type: "units", target_value: 3 }))
  }
  createdAt = Date.now()
})

test.afterAll(async ({ request }) => {
  // แคมเปญ active ลบไม่ได้ → ปิด (ended) ก่อนลบสินค้า
  for (const id of ids) {
    const res = await request.post(`${BACKEND_URL}/admin/group-buy/campaigns/${id}/status`, { headers: admin, data: { status: "ended" } })
    expect(res.status(), `end ${id}`).toBe(200)
  }
  await deleteAllThenExpectOk(
    request,
    admin,
    products.map((p) => `/admin/products/${p.productId}`)
  )
})

const cardOf = (page: Page, id: string) => page.locator(`[data-testid="group-campaign-card"][data-campaign-id="${id}"]`)
const items = (page: Page) => page.getByTestId("home-campaigns-item")

/** reload หน้าแรกจนเห็นการ์ดทั้ง 3 แคมเปญ (≤ 90 วินาทีนับจากสร้างข้อมูล) */
async function openHome(page: Page) {
  await expect(async () => {
    await page.goto(`/${CC}`)
    for (const id of ids) await expect(cardOf(page, id)).toHaveCount(1, { timeout: 2_000 })
  }).toPass({ intervals: [2_000, 5_000], timeout: Math.max(createdAt + FRESH_WITHIN_MS - Date.now(), 15_000) })
}

type Box = { x: number; y: number; width: number; height: number }
const boxesOf = (list: Locator) =>
  list.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }
    })
  )

/** ตำแหน่งของทุกใบเมื่อ Embla หยุดเคลื่อน (อ่านซ้ำจนสองครั้งติดกันเท่ากัน) */
async function settledBoxes(page: Page): Promise<Box[]> {
  let last = ""
  let boxes: Box[] = []
  await expect
    .poll(
      async () => {
        boxes = await boxesOf(items(page))
        const now = JSON.stringify(boxes)
        const same = now === last
        last = now
        return same
      },
      { intervals: [150], timeout: 10_000 }
    )
    .toBe(true)
  return boxes
}

const pageOverflow = (page: Page) =>
  page.evaluate(() => ({ scrollWidth: document.scrollingElement!.scrollWidth, innerWidth: window.innerWidth }))

/**
 * กฎ 79b ที่จอ vw: ทุกใบ top เท่ากัน, ใบและการ์ดในใบกว้าง 0.8–0.9 ของ innerWidth (~85% ของ viewport), การ์ดแรกอยู่ในจอ,
 * การ์ดที่สองเริ่มก่อนขอบขวาแต่ยังไม่เข้ามาทั้งใบ (เห็นขอบ), หน้าไม่ล้นแนวนอน (scrollWidth = innerWidth); ชื่อใบ "1 จาก N"
 */
async function expectMobileRow(page: Page, vw: number) {
  const boxes = await settledBoxes(page)
  const cards = await boxesOf(items(page).locator('[data-testid$="-campaign-card"]'))
  expect(boxes.length, "อย่างน้อย 3 ใบ").toBeGreaterThanOrEqual(3)
  expect(cards.length, "ใบละหนึ่งการ์ด").toBe(boxes.length)
  expect(new Set(boxes.map((b) => b.y)).size, "ทุกใบ top เท่ากัน").toBe(1)
  for (const [what, b] of [["ใบ", boxes[0]], ["การ์ด", cards[0]]] as const) {
    expect(b.width / vw, `${what}กว้าง ~85% ของ viewport (≥ 0.8)`).toBeGreaterThanOrEqual(0.8)
    expect(b.width / vw, `${what}กว้าง ~85% ของ viewport (≤ 0.9)`).toBeLessThanOrEqual(0.9)
  }
  expect(cards[0].x, "การ์ดแรกอยู่ในจอ").toBeGreaterThanOrEqual(0)
  expect(cards[0].x + cards[0].width, "การ์ดแรกอยู่ในจอทั้งใบ").toBeLessThanOrEqual(vw)
  expect(cards[1].x, "การ์ดที่สองเริ่มก่อนขอบขวา (เห็นขอบ)").toBeLessThan(vw)
  expect(cards[1].x + cards[1].width, "การ์ดที่สองยังไม่เข้ามาทั้งใบ").toBeGreaterThan(vw)
  const n = boxes.length
  await expect(items(page).first()).toHaveAttribute("aria-label", `1 จาก ${n}`)
  await expect(items(page).nth(1)).toHaveAttribute("aria-label", `2 จาก ${n}`)
  const o = await pageOverflow(page)
  expect(o.innerWidth).toBe(vw)
  expect(o.scrollWidth, "หน้าไม่ล้นแนวนอน").toBe(o.innerWidth)
}

/** testid ของการ์ดไม่ซ้ำ: ใบละหนึ่งการ์ด จำนวนใบ = จำนวนการ์ด และการ์ดของ test ละหนึ่งใบ */
async function expectSingleDom(page: Page) {
  const cards = page.getByTestId("home-campaigns-list").locator('[data-testid="group-campaign-card"], [data-testid="flash-campaign-card"]')
  await expect(page.getByTestId("home-campaigns-list")).toHaveCount(1)
  expect(await cards.count()).toBe(await items(page).count())
  for (const id of ids) await expect(cardOf(page, id)).toHaveCount(1)
}

test("AC-625 390: แถวเดียวปัดด้านข้าง เห็นขอบใบถัดไป ปัด/ลูกศรแล้วใบที่สองเข้ามา หน้าไม่ล้นแนวนอน (+320, +768 AC-700)", async ({ page, step, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 90_000)
  await page.setViewportSize({ width: 390, height: 844 })

  await step("เปิดหน้าแรกจนเห็นการ์ดทั้ง 3 แคมเปญ", async () => {
    await openHome(page)
    await expectSingleDom(page)
  })

  await step("ทุกใบ top เท่ากัน การ์ด ~85% ของ viewport การ์ดที่สองเห็นขอบ หน้าไม่ล้น; ไม่มีปุ่มลูกศร", async () => {
    await page.getByTestId("home-campaigns").scrollIntoViewIfNeeded()
    await expectMobileRow(page, 390)
    await expect(page.locator('[data-slot="carousel-previous"], [data-slot="carousel-next"]')).toHaveCount(0)
    const region = page.getByTestId("home-campaigns").getByRole("region")
    await expect(region).toHaveAttribute("aria-roledescription", "carousel")
    await expect(region).toHaveAttribute("aria-label", THAI)
    await evidence("01-home-campaigns-390")
  })

  await step("ปัด (mouse drag) ซ้าย → ใบที่สองเข้ามาในจอทั้งใบ", async () => {
    const first = items(page).first()
    const b = (await first.boundingBox())!
    const y = b.y + 16
    await page.mouse.move(b.x + b.width - 20, y)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width - 120, y, { steps: 5 })
    await page.mouse.move(b.x + 20, y, { steps: 5 })
    await page.mouse.up()
    const boxes = await settledBoxes(page)
    expect(boxes[1].x, "ใบที่สองเข้ามาจากซ้าย").toBeGreaterThanOrEqual(0)
    expect(boxes[1].x + boxes[1].width, "ใบที่สองอยู่ในจอทั้งใบ").toBeLessThanOrEqual(390)
    expect(new Set(boxes.map((x) => x.y)).size, "ยังเป็นแถวเดียว").toBe(1)
    const o = await pageOverflow(page)
    expect(o.scrollWidth, "หน้าไม่ล้นแนวนอนหลังปัด").toBe(o.innerWidth)
    await evidence("02-home-campaigns-390-swiped")
  })

  await step("คีย์บอร์ด: focus ลิงก์ในการ์ดแล้วกดลูกศรซ้าย → กลับใบแรก", async () => {
    await items(page).nth(1).getByTestId("group-campaign-link").focus()
    await page.keyboard.press("ArrowLeft")
    const boxes = await settledBoxes(page)
    expect(boxes[0].x, "ใบแรกกลับเข้าจอ").toBeGreaterThanOrEqual(0)
    expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(390)
  })

  await step("320: แถวเดียว การ์ด ~85% ของ viewport การ์ดที่สองเห็นขอบ หน้าไม่ล้นแนวนอน", async () => {
    await page.setViewportSize({ width: 320, height: 700 })
    await expectMobileRow(page, 320)
    await evidence("03-home-campaigns-320")
  })

  // GB-N31 (spec 04 กฎ 87, AC-700): ช่วง 640–1023 (เกิน breakpoint `sm` ของ Tailwind แต่ยังต่ำกว่า `small` 1024) ยังเป็นแถวปัดแบบจอเล็ก
  await step("768: แถวเดียว การ์ด ~85% ของ viewport การ์ดที่สองเห็นขอบ หน้าไม่ล้นแนวนอน (ยังไม่เป็น grid)", async () => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await expectMobileRow(page, 768)
    await expect(page.getByTestId("home-campaigns-list")).not.toHaveCSS("display", "grid")
  })
})

test("AC-625 1280: grid 2 คอลัมน์ — ใบ 1–2 top เท่ากัน ใบ 3 แถวถัดไป กว้างเท่ากัน ไม่มี transform ของ Embla", async ({ page, step, evidence }) => {
  test.setTimeout(FRESH_WITHIN_MS + 60_000)
  await page.setViewportSize({ width: 1280, height: 800 })

  await step("เปิดหน้าแรกจนเห็นการ์ดทั้ง 3 แคมเปญ", async () => {
    await openHome(page)
    await expectSingleDom(page)
  })

  await step("ใบ 1–2 top เท่ากันและกว้างเท่ากัน ใบ 3 top มากกว่า; Embla ปิด (ไม่มี transform)", async () => {
    await page.getByTestId("home-campaigns").scrollIntoViewIfNeeded()
    const boxes = await settledBoxes(page)
    expect(boxes.length).toBeGreaterThanOrEqual(3)
    expect(boxes[1].y, "ใบ 1–2 แถวเดียวกัน").toBe(boxes[0].y)
    expect(boxes[1].x, "ใบ 2 อยู่ขวาใบ 1").toBeGreaterThan(boxes[0].x)
    expect(boxes[2].y, "ใบ 3 แถวถัดไป").toBeGreaterThan(boxes[0].y)
    expect(boxes[2].x, "ใบ 3 เริ่มคอลัมน์แรก").toBe(boxes[0].x)
    expect(boxes[1].width, "ใบ 1–2 กว้างเท่ากัน").toBe(boxes[0].width)
    const list = page.getByTestId("home-campaigns-list")
    await expect(list).toHaveCSS("display", "grid")
    await expect(list).toHaveCSS("transform", "none")
    const o = await pageOverflow(page)
    expect(o.scrollWidth, "หน้าไม่ล้นแนวนอน").toBeLessThanOrEqual(o.innerWidth)
    await evidence("04-home-campaigns-1280")
  })
})

/**
 * GB-N30 (spec 04 กฎ 86, AC-699): สั่งเลื่อนแล้วเก็บ `transform` ของแถวทุก animation frame 20 เฟรม (~330ms) — ใน page เดียวกับการสั่ง
 * (ไม่มีช่วงหน่วงของ Playwright ระหว่างสั่งกับวัด) · `keyboard` = ส่ง keydown ArrowRight จาก element ที่ focus อยู่ (keydown ของ Carousel)
 * · ไม่ส่ง = วัดต่อจากการกระทำก่อนหน้า (เช่น `mouse.up`)
 */
const sampleTransforms = (page: Page, keyboard: boolean) =>
  page.evaluate(async (sendKey) => {
    const list = document.querySelector<HTMLElement>('[data-testid="home-campaigns-list"]')!
    const before = getComputedStyle(list).transform
    if (sendKey) document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
    const samples: string[] = []
    for (let i = 0; i < 20; i++) {
      await new Promise<void>((r) => requestAnimationFrame(() => r()))
      samples.push(getComputedStyle(list).transform)
    }
    return { before, samples }
  }, keyboard)

test("AC-699 390: prefers-reduced-motion reduce → ลูกศรคีย์บอร์ดและการปัดหยุดที่ใบถัดไปทันที ไม่มีเฟรมกลางทาง (ไม่ reduce ยังไหลตามเดิม)", async ({
  page,
  step,
}) => {
  test.setTimeout(FRESH_WITHIN_MS + 90_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  /** x ของใบแรกตอนเปิดหน้า = ตำแหน่ง snap (ใบที่เลื่อนมาหยุดตรงแนวเดียวกัน — กฎ 79b) */
  let snapX = 0

  await step("เปิดหน้าแรกจนเห็นการ์ดทั้ง 3 แคมเปญ (ไม่ reduce)", async () => {
    await openHome(page)
    await page.getByTestId("home-campaigns").scrollIntoViewIfNeeded()
    snapX = (await settledBoxes(page))[0].x
    await expect(page.getByTestId("home-campaigns").getByRole("region")).not.toHaveAttribute("data-reduced-motion", "true")
  })

  await step("ไม่ reduce: ลูกศรขวาแล้วแถวไหล — มีค่า transform กลางทางมากกว่าหนึ่งค่า (พิสูจน์ว่าการวัดจับ animation ได้)", async () => {
    await items(page).first().getByTestId("group-campaign-link").focus()
    const { before, samples } = await sampleTransforms(page, true)
    expect(new Set(samples).size, "มีเฟรมกลางทาง").toBeGreaterThan(1)
    expect(samples.at(-1), "แถวขยับ").not.toBe(before)
    const boxes = await settledBoxes(page)
    expect(boxes[1].x, "ใบที่สองหยุดตรงแนว content").toBe(snapX)
  })

  await step("เปลี่ยนเป็น reduce ระหว่างเปิดหน้า แล้วกดลูกศรขวา → ใบที่สาม (ปลายแถว) มาทันที ทุกเฟรมเป็นค่าสุดท้าย", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    // wrapper render ค่าใหม่แล้ว (Embla reInit ด้วย option ใหม่ใน commit เดียวกัน)
    await expect(page.getByTestId("home-campaigns").getByRole("region")).toHaveAttribute("data-reduced-motion", "true")
    await items(page).nth(1).getByTestId("group-campaign-link").focus()
    const { before, samples } = await sampleTransforms(page, true)
    expect(samples[0], "เฟรมแรกหลังกดเป็นตำแหน่งใหม่แล้ว").not.toBe(before)
    expect(new Set(samples).size, "ไม่มีเฟรมกลางทาง").toBe(1)
    const boxes = await settledBoxes(page)
    // ใบสุดท้ายหยุดที่ปลายแถว (Embla ตัด snap ที่เลยปลาย) — อยู่ในจอทั้งใบ
    expect(boxes[2].x, "ใบที่สามเข้ามาในจอ").toBeGreaterThanOrEqual(0)
    expect(boxes[2].x + boxes[2].width, "ใบที่สามอยู่ในจอทั้งใบ").toBeLessThanOrEqual(390)
  })

  await step("reduce: ปัด (mouse drag) ขวากลับ → หลังปล่อยเมาส์ทุกเฟรมเป็นตำแหน่ง snap ใบที่สอง", async () => {
    const b = (await items(page).nth(2).boundingBox())!
    const y = b.y + 16
    await page.mouse.move(b.x + 20, y)
    await page.mouse.down()
    await page.mouse.move(b.x + 120, y, { steps: 5 })
    await page.mouse.move(b.x + b.width - 20, y, { steps: 5 })
    await page.mouse.up()
    const { samples } = await sampleTransforms(page, false)
    expect(new Set(samples).size, "หลังปล่อยไม่มีเฟรมกลางทาง").toBe(1)
    const boxes = await settledBoxes(page)
    expect(boxes[1].x, "ใบที่สองหยุดตรงแนว content").toBe(snapX)
  })
})
