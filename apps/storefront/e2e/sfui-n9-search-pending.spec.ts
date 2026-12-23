import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

import { Locator, Page, Route } from "@playwright/test"

import { expect, test } from "./support/fixtures"
import { expectHydrated } from "./support/hydration"
import { STOREFRONT_COUNTRY as CC } from "./support/medusa"

// SFUI-N9 (spec 09 กฎ 123b–c, AC-514 — Q-R67-4 = ก): กด Enter ค้นหาแล้วมี feedback ทันที (ปุ่ม search-submit busy / spinner ใน drawer)
// จนหน้า /search ใหม่พร้อม — ไม่ครอบหน้าด้วย loading.tsx (คง HTML เต็มของทาง no-JS และ 404) · หาด้วย data-testid เท่านั้น
test.use({ evidenceTarget: { feature: "r67", taskId: "SFUI-N9" } })

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
] as const

// คำที่มีผลใน seed (เดียวกับ sfui-19c)
const QUERY = "shirt"
// คำที่สองสำหรับ Back/Forward (มีผลหรือไม่ก็ได้ — ตรวจหัวข้อกับช่องค้นหา)
const OTHER_QUERY = "pants"
// feedback ต้องขึ้นภายในเวลานี้หลัง Enter (กฎ 123b)
const FEEDBACK_MS = 500
// หน้า /search ของ prod build บน runner — เวลาเดียวกับ SEARCH_NAV_TIMEOUT ของ sfui-25a (SFUI-N6)
const SEARCH_NAV_TIMEOUT = 25_000

const SRC = path.join(__dirname, "..", "src")
// SFUI-N11 (กฎ 125c, AC-545): ความกว้างของปุ่ม/ช่องระหว่าง pending ต่างจากก่อนกดได้ไม่เกินนี้ (px)
const WIDTH_TOLERANCE = 1
// ข้อความของปุ่ม isLoading ทั้งเว็บ (src/components/button.tsx) — ปุ่มค้นหาต้องไม่ใช้
const LOADING_TEXT = "กำลังดำเนินการ..."
const SUBMIT_NAME = "ค้นหา"
// SFUI-N13 (AC-548 (3)): คำที่สองที่มีผลใน seed (ต่างจาก QUERY → URL ใหม่ = navigation ใหม่)
const SECOND_QUERY = "sweat"
// SFUI-N12 (AC-546): ข้อความที่พิมพ์ต่อหลังค้นคำใหม่ (ไม่กด Enter — ตรวจว่าพิมพ์ต่อได้ทันที)
const TYPED_SUFFIX = "-x"

/** ความกว้างที่ render จริง (px) */
const widthOf = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error("element ไม่มี boundingBox")
  return box.width
}

/**
 * กั้นทุก navigation ไป `/th/search?…q=` (ทั้ง RSC `_rsc` ของ router.push และ document) ไว้จน test เรียก `release()` แล้วส่งต่อจริง
 * — ไม่ใช้เวลาคงที่; คืน `blocked()` = จำนวน navigation ที่ถูกกั้น · server action (POST `next-action` ของ client component อื่น
 * ที่ยิงไป URL ปัจจุบันของ router) ไม่ใช่ navigation → ผ่านไปตามปกติและไม่นับ
 */
async function holdSearchNavigation(page: Page) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  let held = 0
  await page.route(
    (url) => url.pathname === `/${CC}/search` && url.searchParams.has("q"),
    async (route: Route) => {
      if (route.request().method() !== "GET") return route.fallback()
      held++
      await gate
      await route.continue().catch(() => {})
    }
  )
  return { release, blocked: () => held }
}

for (const viewport of VIEWPORTS) {
  test(`AC-514 (1) ${viewport.width}: ฟอร์มหน้า /search กด Enter → search-submit aria-busy + disabled ทันทีจนผลค้นหาขึ้น`, async ({
    page,
    step,
    evidence,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize(viewport)
    const input = page.getByTestId("search-query-input")
    const submit = page.getByTestId("search-submit")

    await step("เปิด /th/search แล้วรอฟอร์ม hydrate", async () => {
      await page.goto(`/${CC}/search`)
      await expectHydrated(input)
      await expect(submit).not.toHaveAttribute("aria-busy")
      // SFUI-N12 (กฎ 126): โหลดหน้าครั้งแรกไม่ย้าย focus ไปที่ช่อง (ไม่ autoFocus)
      await expect(input).not.toBeFocused()
    })

    const hold = await holdSearchNavigation(page)
    let before = { submit: 0, input: 0 }
    await step(`กรอก "${QUERY}" + Enter → ภายใน ${FEEDBACK_MS}ms ปุ่ม busy/disabled`, async () => {
      await input.fill(QUERY)
      before = { submit: await widthOf(submit), input: await widthOf(input) }
      await input.press("Enter")
      await expect(submit).toHaveAttribute("aria-busy", "true", { timeout: FEEDBACK_MS })
      await expect(submit).toBeDisabled({ timeout: FEEDBACK_MS })
      await expect.poll(hold.blocked, { message: "request ไปหน้าค้นหาถูกกั้นอยู่" }).toBeGreaterThan(0)
      if (viewport.width === 375) await evidence("01-search-form-pending-375")
    })

    // SFUI-N11 (กฎ 125, AC-545 (1)): ระหว่าง pending ปุ่มกว้างเท่าเดิม (spinner กลางปุ่ม + "ค้นหา" โปร่งใส) และช่องไม่หด
    await step(`ระหว่าง pending: search-submit/search-query-input กว้างเท่าก่อนกด (±${WIDTH_TOLERANCE}px) + ชื่อปุ่ม "${SUBMIT_NAME}"`, async () => {
      await expect(submit).toHaveAttribute("aria-busy", "true")
      await expect(submit).toBeDisabled()
      expect(Math.abs((await widthOf(submit)) - before.submit), "ความกว้าง search-submit ระหว่าง pending").toBeLessThanOrEqual(WIDTH_TOLERANCE)
      expect(Math.abs((await widthOf(input)) - before.input), "ความกว้าง search-query-input ระหว่าง pending").toBeLessThanOrEqual(WIDTH_TOLERANCE)
      await expect(submit).toHaveAccessibleName(SUBMIT_NAME)
      await expect(submit).not.toContainText(LOADING_TEXT)
      await expect(submit.locator("svg"), "มี spinner ในปุ่มระหว่าง pending").toHaveCount(1)
    })

    await step("ปล่อย request → URL ?q=shirt + มีผล + ปุ่มหาย busy", async () => {
      hold.release()
      await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${QUERY}$`), { timeout: SEARCH_NAV_TIMEOUT })
      await expect(page.getByTestId("search-page-title")).toContainText(QUERY, { timeout: SEARCH_NAV_TIMEOUT })
      await expect(page.getByTestId("search-results").locator("li").first()).toBeVisible()
      await expect(submit).not.toHaveAttribute("aria-busy")
      await expect(submit).toBeEnabled()
      // SFUI-N11 (AC-545 (1)): หลังปล่อย ความกว้างเท่าเดิมและไม่มี spinner ในปุ่ม
      await expect(submit.locator("svg")).toHaveCount(0)
      expect(Math.abs((await widthOf(submit)) - before.submit), "ความกว้าง search-submit หลังปล่อย").toBeLessThanOrEqual(WIDTH_TOLERANCE)
      await expect(submit).toHaveAccessibleName(SUBMIT_NAME)
    })

    // SFUI-N12 (กฎ 126, AC-546): ค้นคำใหม่ด้วย JS แล้วฟอร์มไม่ remount — focus ยังอยู่ที่ช่องค้นหา และค่า = คำของ URL
    await step(`หลังหน้าใหม่ commit focus ยังอยู่ที่ search-query-input และค่า = "${QUERY}"`, async () => {
      await expect(input).toBeFocused()
      await expect(input).toHaveValue(QUERY)
    })

    await step(`ค้นคำเดิมซ้ำ (URL เดิม) → aria-busy ไม่ค้าง`, async () => {
      await input.press("Enter")
      await expect(submit).not.toHaveAttribute("aria-busy", { timeout: SEARCH_NAV_TIMEOUT })
      // ยืนยันว่าไม่กลับไป busy ค้างภายหลัง (transition ของ URL เดิมจบเมื่อ commit)
      await page.waitForTimeout(1_000)
      await expect(submit).not.toHaveAttribute("aria-busy")
      await expect(submit).toBeEnabled()
      await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${QUERY}$`))
    })

    await step(`ค้นคำอื่นแล้ว Back/Forward → ช่องค้นหาตรงกับคำของ URL (ไม่ค้างคำที่พิมพ์ล่าสุด)`, async () => {
      await input.fill(OTHER_QUERY)
      await input.press("Enter")
      await expect(page.getByTestId("search-page-title")).toContainText(OTHER_QUERY, { timeout: SEARCH_NAV_TIMEOUT })
      await expect(submit).not.toHaveAttribute("aria-busy", { timeout: SEARCH_NAV_TIMEOUT })
      // SFUI-N12 (AC-546): focus คงที่ช่อง ค่า = คำใหม่ และพิมพ์ต่อได้ทันที (ค่าที่พิมพ์ค้างไว้ถูกแทนด้วยคำของ URL เมื่อ Back/Forward)
      await expect(input).toBeFocused()
      await expect(input).toHaveValue(OTHER_QUERY)
      await page.keyboard.type(TYPED_SUFFIX)
      await expect(input).toHaveValue(`${OTHER_QUERY}${TYPED_SUFFIX}`)
      await page.goBack()
      await expect(page.getByTestId("search-page-title")).toContainText(QUERY, { timeout: SEARCH_NAV_TIMEOUT })
      await expect(input).toHaveValue(QUERY)
      await page.goForward()
      await expect(page.getByTestId("search-page-title")).toContainText(OTHER_QUERY, { timeout: SEARCH_NAV_TIMEOUT })
      await expect(input).toHaveValue(OTHER_QUERY)
    })
  })

  test(`AC-514 (2) ${viewport.width}: drawer กด Enter → search-drawer-pending + drawer ยังเปิดจนหน้า /search พร้อม แล้วปิด`, async ({
    page,
    step,
    evidence,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize(viewport)
    const navSearch = page.getByTestId("nav-search-button")
    const input = page.getByTestId("search-input")

    await step("เปิด /th/store รอ nav-search-button hydrate แล้วเปิด drawer", async () => {
      await page.goto(`/${CC}/store`)
      await expectHydrated(navSearch)
      await navSearch.click()
      await expect(input).toBeVisible()
      await expect(page.getByTestId("search-drawer-pending")).toHaveCount(0)
    })

    const hold = await holdSearchNavigation(page)
    await step(`พิมพ์ "${QUERY}" + Enter → ภายใน ${FEEDBACK_MS}ms spinner ขึ้นและ drawer ยังเปิด`, async () => {
      await input.fill(QUERY)
      await input.press("Enter")
      await expect(page.getByTestId("search-drawer-pending")).toBeVisible({ timeout: FEEDBACK_MS })
      await expect(page.getByTestId("search-drawer-pending")).toHaveAttribute("role", "status")
      await expect(input).toBeVisible()
      await expect.poll(hold.blocked, { message: "request ไปหน้าค้นหาถูกกั้นอยู่" }).toBeGreaterThan(0)
      // Enter ซ้ำระหว่าง pending ไม่ push ซ้ำ (request ที่ถูกกั้นยังเป็นตัวเดียว)
      const before = hold.blocked()
      await input.press("Enter")
      await page.waitForTimeout(200)
      expect(hold.blocked(), "Enter ซ้ำระหว่าง pending ไม่ยิง navigation เพิ่ม").toBe(before)
      if (viewport.width === 375) await evidence("02-search-drawer-pending-375")
    })

    await step("ปล่อย request → URL /th/search?q= และ drawer ปิด", async () => {
      hold.release()
      await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${QUERY}$`), { timeout: SEARCH_NAV_TIMEOUT })
      await expect(page.getByTestId("search-page-title")).toContainText(QUERY, { timeout: SEARCH_NAV_TIMEOUT })
      await expect(input).toHaveCount(0)
      await expect(page.getByTestId("search-drawer-pending")).toHaveCount(0)
    })

    await step("เปิด drawer บน /th/search?q=shirt แล้วค้นคำเดิมซ้ำ (URL เดิม) → spinner ไม่ค้างและ drawer ปิด", async () => {
      await navSearch.click()
      await expect(input).toBeVisible()
      await input.fill(QUERY)
      await input.press("Enter")
      await expect(input).toHaveCount(0, { timeout: SEARCH_NAV_TIMEOUT })
      await expect(page.getByTestId("search-drawer-pending")).toHaveCount(0)
      await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${QUERY}$`))
    })
  })
}

// SFUI-N13 (spec 09 กฎ 127, AC-548 (3) — Q-R69-1 = ข): กดปุ่ม search-submit เอง (Tab แล้ว Enter / คลิก) → ระหว่าง pending ปุ่ม busy + disabled (เดิม)
// และ focus หลุดไป body; หน้าใหม่พร้อมแล้ว wrapper คืน focus ให้ search-submit · กดซ้ำระหว่างรอ (Enter + ยิงที่ปุ่มตรง) ไม่ push ซ้ำ
for (const viewport of VIEWPORTS) {
  test(`AC-548 (3) ${viewport.width}: Tab ไป search-submit + Enter / คลิก → หลังผลขึ้น focus กลับที่ search-submit`, async ({ page, step }) => {
    test.setTimeout(90_000)
    await page.setViewportSize(viewport)
    const input = page.getByTestId("search-query-input")
    const submit = page.getByTestId("search-submit")
    const activeTestId = () => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName)

    await step("เปิด /th/search แล้วรอฟอร์ม hydrate", async () => {
      await page.goto(`/${CC}/search`)
      await expectHydrated(input)
    })

    for (const [how, query] of [
      ["keyboard", QUERY],
      ["mouse", SECOND_QUERY],
    ] as const) {
      const hold = await holdSearchNavigation(page)
      await step(`${how}: "${query}" → ปุ่ม busy + disabled, focus หลุดไป body; กดซ้ำไม่ push ซ้ำ`, async () => {
        await input.fill(query)
        if (how === "keyboard") {
          await input.focus()
          await page.keyboard.press("Tab")
          await expect(submit).toBeFocused()
          await page.keyboard.press("Enter")
        } else {
          await submit.click()
        }
        await expect(submit).toHaveAttribute("aria-busy", "true", { timeout: FEEDBACK_MS })
        await expect(submit).toBeDisabled()
        await expect.poll(hold.blocked, { message: "request ไปหน้าค้นหาถูกกั้นอยู่" }).toBeGreaterThan(0)
        await expect.poll(activeTestId).toBe("BODY")
        const before = hold.blocked()
        // คีย์บอร์ดไปที่ body (regression ของพฤติกรรมเดิม) + ยิง click ที่ปุ่มโดยตรง — disabled ต้องกันไว้
        await page.keyboard.press("Enter")
        await submit.dispatchEvent("click")
        await submit.click({ force: true })
        await page.waitForTimeout(300)
        expect(before, "request document/RSC ของ /th/search?q= ระหว่างรอ = 1").toBe(1)
        expect(hold.blocked(), "กดซ้ำระหว่าง pending ไม่ push เพิ่ม").toBe(before)
      })

      await step(`${how}: ปล่อย request → ผลค้นหาขึ้น และ focus กลับที่ search-submit`, async () => {
        hold.release()
        await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${query}$`), { timeout: SEARCH_NAV_TIMEOUT })
        await expect(page.getByTestId("search-page-title")).toContainText(query, { timeout: SEARCH_NAV_TIMEOUT })
        await expect(page.getByTestId("search-results").locator("li").first()).toBeVisible()
        await expect(submit).not.toHaveAttribute("aria-busy")
        await expect(submit).toBeEnabled()
        await expect(submit).toBeFocused()
        expect(await activeTestId()).toBe("search-submit")
      })
    }
  })
}

test.describe("AC-514 (3) ปิด JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("กรอก + submit → /th/search?q=shirt ด้วย GET และหน้าได้ HTML เต็มที่มีผล (ไม่ใช่ skeleton)", async ({ page }) => {
    await page.goto(`/${CC}/search`)
    await page.getByTestId("search-query-input").fill(QUERY)
    await page.getByTestId("search-submit").click()
    await expect(page).toHaveURL(new RegExp(`/${CC}/search\\?q=${QUERY}$`))
    await expect(page.getByTestId("search-results").locator("li").first()).toBeVisible()
    await expect(page.getByTestId("products-list-loader")).toHaveCount(0)
  })
})

test("AC-514 (4) static: ไม่มี search/loading.tsx, page ไม่ import Suspense, search-form ไม่ import next/form", () => {
  const searchDir = path.join(SRC, "app", "[countryCode]", "(main)", "search")
  expect(existsSync(path.join(searchDir, "loading.tsx")), "ไม่มี search/loading.tsx").toBe(false)
  expect(readFileSync(path.join(searchDir, "page.tsx"), "utf8")).not.toMatch(/\bSuspense\b/)
  expect(readFileSync(path.join(SRC, "modules", "search", "components", "search-form", "index.tsx"), "utf8")).not.toMatch(
    /from\s+["']next\/form["']/
  )
})
