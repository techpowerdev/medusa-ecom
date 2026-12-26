import { APIRequestContext, Locator, Page } from "@playwright/test"
import { readFileSync } from "node:fs"
import path from "node:path"

import { adminSessionCookie } from "./admin-auth"
import { BACKEND_URL, expect } from "./fixtures"
import type { Headers } from "./medusa"
import { REPO_ROOT } from "./paths"

// OPS-11 (spec 07 AC-16): login admin UI + header proxy ของ e2e admin อยู่ที่นี่ที่เดียว

export const ADMIN_LOGIN_URL = `${BACKEND_URL}/app/login`

/** spec 08 กฎ 29a: ข้อความของแถบแบ่งหน้าของ `DataTable` ("1 — 2 of 2 results", "2 of 1 pages") — ตอน error ต้องไม่มี ("0 of 0 results") */
export const PAGINATION_TEXT = /\d+ of \d+ (results|pages)/

/**
 * ใส่ใน test.use ของ e2e ที่เปิด admin UI: backend ที่ `medusa start` (production) ตั้ง session cookie
 * ของ admin เป็น Secure และเชื่อ proxy (trust proxy 1) — CI/local เป็น http จึงจำลอง proxy ที่ terminate TLS
 * แบบ prod ไม่เช่นนั้น Set-Cookie ไม่ถูกส่งและ login admin UI ไม่ติด
 * spec 08 กฎ 12 (ADM-2b): วันเวลา/เงินใน admin ตาม timezone/locale ของ browser (useDate, getLocaleAmount ของ Medusa)
 * จึงตั้ง locale en-US + timezone ไทยให้ผลตายตัว (ภาษาของ admin ยังเป็น English — useDate อ่าน locale จากภาษานั้น)
 * spec 10 กฎ 12 (AI18N-1): ล็อกภาษาของ admin เป็น `en` ด้วย cookie + localStorage `lng` ของ origin backend (detector ของ dashboard
 * อ่าน cookie → localStorage) ผ่าน `storageState` — ชื่ออังกฤษในข้อยกเว้น 4 ข้อของการหาด้วย testid จึงเป็นค่า `en`
 * หมายเหตุ: cookie ไม่แยก port — storefront บน localhost เห็น cookie `lng` ด้วย (ตอนนี้ไม่มีผล: storefront ไม่มี i18n — ADR-014)
 */
const adminUiOptions = (lng: "en" | "th") => {
  const { origin, hostname } = new URL(BACKEND_URL)
  return {
    extraHTTPHeaders: { "x-forwarded-proto": "https" },
    locale: "en-US",
    timezoneId: "Asia/Bangkok",
    storageState: {
      cookies: [
        { name: "lng", value: lng, domain: hostname, path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" as const },
      ],
      origins: [{ origin, localStorage: [{ name: "lng", value: lng }] }],
    },
  }
}

export const ADMIN_UI_OPTIONS = adminUiOptions("en")

/** spec 10 กฎ 13: e2e โหมดไทย — เหมือน `ADMIN_UI_OPTIONS` ต่างเฉพาะ `lng=th` (ค่าที่คาดสร้างจาก `adminText`/`adminLabel`) */
export const ADMIN_UI_OPTIONS_TH = adminUiOptions("th")

type Lng = "en" | "th"
type Flat = Record<string, string>

const flatten = (json: Record<string, unknown>, prefix = ""): Flat =>
  Object.entries(json).reduce<Flat>((acc, [key, value]) => {
    const name = prefix ? `${prefix}.${key}` : key
    return typeof value === "string" ? { ...acc, [name]: value } : { ...acc, ...flatten(value as Record<string, unknown>, name) }
  }, {})

const BACKEND_DIR = path.join(REPO_ROOT, "apps", "backend")
const readJson = (file: string): Flat => flatten(JSON.parse(readFileSync(file, "utf8")))

/** คำแปลของ namespace: `translation` = ไฟล์ของ dashboard (resolve จาก apps/backend), อื่นๆ = `src/admin/i18n/json` ของเรา */
const translations = (lng: Lng, ns: string): Flat =>
  ns === "translation"
    ? readJson(
        path.join(
          path.dirname(require.resolve("@medusajs/dashboard/package.json", { paths: [BACKEND_DIR] })),
          "src/i18n/translations",
          `${lng}.json`
        )
      )
    : readJson(path.join(BACKEND_DIR, "src/admin/i18n/json", lng, `${ns}.json`))

/** spec 10 กฎ 13: ข้อความที่คาดของ key ในภาษานั้น (ไม่ hard-code ประโยคไทย) — key ไม่มี → throw */
export function adminText(lng: Lng, ns: string, key: string) {
  const value = translations(lng, ns)[key]
  if (value === undefined) throw new Error(`adminText: ไม่พบ ${lng}/${ns}:${key}`)
  return value
}

/**
 * spec 10 กฎ 13: ชื่อของ element ที่หาด้วย role + ชื่อ (ข้อยกเว้นของ testid) ในภาษานั้น จากข้อความอังกฤษเดิม — หา key ที่ค่า `en` เท่ากัน
 * ใน namespace แล้วคืนค่าของ `lng`; ยังไม่มี key (กลุ่มนั้นยังไม่แปล) → ข้อความอังกฤษเดิม ให้ spec ทำงานได้ทั้งก่อนและหลังแปลกลุ่มนั้น
 */
export function adminLabel(lng: Lng, ns: string, en: string) {
  return pickLabel(translations("en", ns), translations(lng, ns), en)
}

/**
 * ส่วน pure ของ `adminLabel`: key ทุกตัวที่ค่า `en` เท่า `text` ต้องให้ค่าเป้าหมายเดียวกัน — ต่างกัน = กำกวม → throw
 * (ไม่เดา key แรก) ให้ spec ใช้ `adminText` ด้วย key ตรงแทน; ไม่มี key → `text` เดิม
 */
export function pickLabel(en: Flat, target: Flat, text: string) {
  const keys = Object.keys(en).filter((key) => en[key] === text)
  if (keys.length === 0) return text
  const values = keys.map((key) => target[key]).filter((value, i, all) => all.indexOf(value) === i)
  if (values.length > 1 || values[0] === undefined) {
    throw new Error(`adminLabel: "${text}" กำกวม/ไม่มีค่าเป้าหมาย (${keys.join(", ")}) — ใช้ adminText ด้วย key ตรง`)
  }
  return values[0]
}

/**
 * ล็อกอิน admin UI โดยไม่กรอกฟอร์ม (SEC-2a — spec 07 กฎข้อ 30c, ADR-040): cookie session จาก `adminSessionCookie()` (Node fetch)
 * ใส่ให้ origin ของ backend แล้วเปิด `/app` — รหัสไม่ผ่าน API ของ Playwright จึงไม่ลง trace/HTML report
 */
export async function loginAdmin(page: Page) {
  const { path: cookiePath, ...cookie } = await adminSessionCookie()
  await page.context().addCookies([{ ...cookie, url: new URL(cookiePath ?? "/", BACKEND_URL).href }])
  // dashboard เช็ก session ด้วย GET /admin/users/me ก่อน render — 200 = cookie ใช้ได้ (ไม่งั้นพาไป /app/login)
  const me = page.waitForResponse((res) => new URL(res.url()).pathname === "/admin/users/me")
  await page.goto(`${BACKEND_URL}/app`)
  expect((await me).status(), "admin session (GET /admin/users/me)").toBe(200)
  await page.waitForURL((url) => url.pathname.startsWith("/app") && !url.pathname.startsWith("/app/login"))
  await expect(page.locator('input[name="email"]')).toHaveCount(0)
}

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

/**
 * CORE-N48 (spec 01 กฎข้อ 227f — qa #1151): ค่าของแต่ละ segment ของ `DatePicker` (`granularity="minute"`) ตามลำดับที่แสดงในภาษา admin
 * (dashboard ส่ง `lng` เป็น locale ให้ react-aria ผ่าน I18nProvider) — `value` เป็นเวลาตามเครื่องรูป `YYYY-MM-DDTHH:mm`
 * en = เดือน/วัน/ปี ชั่วโมง 12 ชม./นาที/AM-PM · th = วัน/เดือน/ปี พ.ศ. (ปฏิทิน buddhist ของ locale `th`)/ชั่วโมง 24 ชม./นาที
 */
export function datePickerSegments(value: string, lng: Lng = "en") {
  const match = value.match(LOCAL_DATETIME)
  if (!match) throw new Error(`datePickerSegments: ต้องเป็น YYYY-MM-DDTHH:mm ได้ ${value}`)
  const [, year, month, day, hour, minute] = match
  const hour24 = Number(hour)
  return lng === "th"
    ? [day, month, String(Number(year) + 543), hour, minute]
    : [month, day, year, String(hour24 % 12 || 12).padStart(2, "0"), minute, hour24 < 12 ? "AM" : "PM"]
}

/**
 * ADM-7 (spec 08): กรอก `DatePicker` (`granularity="minute"`) ของ `@medusajs/ui` ด้วยคีย์บอร์ด — `wrapper` คือ element ที่ห่อ
 * DatePicker (เช่น `getByTestId("gb-field-starts_at")`) และ `value` เป็นเวลาตามเครื่อง (`timezoneId` ของ test) รูป `YYYY-MM-DDTHH:mm`
 * en: คลิก segment แรกแล้วพิมพ์ตามลำดับ segment: เดือน/วัน/ปี ชั่วโมง (12 ชม.):นาที AM/PM — segment เต็มแล้วเลื่อนไปช่องถัดไปเอง
 * th (CORE-N48 — `lng` ของ `ADMIN_UI_OPTIONS_TH`): คลิกแล้วพิมพ์ทีละ segment เพราะปี พ.ศ. รับได้ถึง 5 หลักจึงไม่เลื่อนช่องเองหลังพิมพ์ 4 หลัก
 */
export async function fillDatePicker(wrapper: Locator, value: string, lng: Lng = "en") {
  const parts = datePickerSegments(value, lng)
  const segments = wrapper.getByRole("spinbutton")
  if (lng === "th") {
    for (const [i, part] of parts.entries()) {
      await segments.nth(i).click()
      await wrapper.page().keyboard.type(part)
    }
    await expectDatePicker(wrapper, value, lng)
    return
  }
  await segments.first().click()
  await wrapper.page().keyboard.type(parts.join("").replace(/M$/, ""))
  // segment สุดท้าย (AM/PM) แสดงค่าแล้ว = DatePicker ได้ค่าครบทุกช่อง
  await expect(segments.last()).toHaveText(parts[5])
}

/** ADM-9: ค่าที่ `DatePicker` แสดงตรงกับ `YYYY-MM-DDTHH:mm` (เวลาเครื่อง) ตามลำดับ segment ของภาษา (`datePickerSegments` — CORE-N48) */
export async function expectDatePicker(wrapper: Locator, value: string, lng: Lng = "en") {
  // segment 0, 1, 3 (วัน/เดือน/ชั่วโมง ทั้งสองภาษา) แสดงได้ทั้งมี/ไม่มี 0 นำหน้า — ปี/นาที/AM-PM ตรงตัว
  await expect(wrapper.getByRole("spinbutton")).toHaveText(
    datePickerSegments(value, lng).map((part, i) => ([0, 1, 3].includes(i) ? new RegExp(`^0?${Number(part)}$`) : part))
  )
}

/**
 * ADM-8b (spec 08 กฎ 10): ปุ่มต่อแถวอยู่ใน `ActionMenu` ของ dashboard — คลิก trigger (testid ภายในแถว) แล้วคืน menuitem ตามชื่อ
 * (label อังกฤษ; ข้อยกเว้นของการหาด้วย testid — CLAUDE.md) ผู้เรียก click/ตรวจ disabled เอง แล้วกด Escape ถ้าไม่เลือก
 */
export async function rowAction(row: Locator, trigger: string, name: string) {
  await row.getByTestId(trigger).click()
  return row.page().getByRole("menuitem", { name, exact: true })
}

/**
 * ADM-35 (spec 08 กฎ 39d): รอ animation/transition ของ element และลูกทั้งหมดเล่นจบ (ไม่ใช่การรอเวลา) — ถ้าไม่มี animation อยู่ resolve ทันที
 * animation/transition ที่ถูกยกเลิก (เช่น transition ของ focus ring เมื่อ Radix คืน focus ซ้ำ) reject ด้วย AbortError = ไม่ได้เล่นอยู่แล้ว จึงนับว่าจบ
 */
export async function animationsSettled(locator: Locator) {
  await locator.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => undefined)))
  )
}

/**
 * ADM-33 (spec 08 กฎ 37c): รอ `ActionMenu` ที่เปิดอยู่ (1 ตัว) เล่น animation เปิดจบ — Escape ที่กดทันทีที่เมนูโผล่ (< 1 frame)
 * Radix ยังไม่รับ เมนูจึงค้าง (วัดบน prod build: กดทันที 7/12 ค้าง, รอ animation จบ 0/12) ซึ่งคนกดไม่ทันขนาดนั้น — ไม่ใช่ timeout ตายตัว
 * เมนูที่ไม่มี animation (เช่นเปิด prefers-reduced-motion หรือเล่นจบแล้ว) resolve ทันทีหลังพบเมนู 1 ตัว (ADM-35 กฎ 39d)
 */
export async function waitMenuOpened(page: Page) {
  const menu = page.getByRole("menu")
  await expect(menu).toHaveCount(1)
  await animationsSettled(menu)
}

/**
 * ADM-35 (spec 08 กฎ 39d — ตามคำตัดสิน session หลัก 2026-11-18): offset ของหน้าใน `DataTable` ที่มีแถว `id` — ไล่หน้าผ่าน admin API
 * ด้วยขนาดหน้าและลำดับเดียวกับตาราง (`query` = query ที่หน้า admin ส่ง เช่น `order=name`) แล้วเปิดหน้านั้นด้วย `<prefix>_offset` ใน URL
 * แทนการพึ่งว่าแถวเรียงอยู่หน้าแรก (ตารางเหล่านี้ปิดช่องค้นหา `q`)
 */
export async function pageOffsetOf(
  request: APIRequestContext,
  admin: Headers,
  { path, key, id, pageSize = 20, query = "" }: { path: string; key: string; id: string; pageSize?: number; query?: string }
) {
  for (let offset = 0; ; offset += pageSize) {
    const res = await request.get(`${BACKEND_URL}${path}?limit=${pageSize}&offset=${offset}&fields=id${query ? `&${query}` : ""}`, {
      headers: admin,
    })
    // OPS-N3 (spec 07 กฎข้อ 34c): body ของ response ลงชื่อ step เฉพาะเมื่อไม่ ok
    expect(res.ok(), res.ok() ? `GET ${path}` : `GET ${path}: ${await res.text()}`).toBe(true)
    const body = await res.json()
    const rows: { id: string }[] = body[key]
    if (rows.some((row) => row.id === id)) return offset
    if (offset + pageSize >= body.count) throw new Error(`pageOffsetOf: ไม่พบ ${id} ใน ${path} (count ${body.count})`)
  }
}

/**
 * ปิด `ActionMenu` ที่เปิดอยู่โดยไม่เลือก — Escape ครั้งเดียว (spec 08 กฎ 37c: เดิมวนกดซ้ำเพราะ tooltip ของ `TruncatedCell` ใน
 * `DataTable` กิน Escape แรก; ADM-33 ปิด tooltip ในคอลัมน์ actions แล้ว — ถ้าล้มที่นี่ ให้ตรวจ meta `___truncateTooltip` ของคอลัมน์นั้น)
 * ระหว่างเมนูเปิด Radix ซ่อนส่วนอื่นจาก accessibility tree (`getByRole("row")` หาไม่เจอ) ต้องปิดก่อนหาแถวถัดไป
 */
export async function closeRowMenu(page: Page) {
  await waitMenuOpened(page)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toHaveCount(0)
}
