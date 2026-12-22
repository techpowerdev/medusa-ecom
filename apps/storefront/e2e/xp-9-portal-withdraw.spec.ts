import { APIRequestContext, Locator, Page } from "@playwright/test"
import crypto from "node:crypto"
import { Client } from "pg"

import { formatMoney, NO_NET_MESSAGE, WITHDRAW_ERROR_MESSAGES } from "../src/modules/affiliate/components/withdraw-card/messages"
import { createActiveAffiliate, insertApprovedEntry } from "./support/affiliate"
import { createVerifiedPayee } from "./support/affiliate-payee"
import { setWithdrawalSettings } from "./support/affiliate-settings"
import { BACKEND_URL, expect, test } from "./support/fixtures"
import { STOREFRONT_COUNTRY as CC, Headers, adminHeaders, ok } from "./support/medusa"
import { isServerAction } from "./support/server-action"
import { THAI, expectThai } from "./support/thai-text"
import { settleXenditPayout } from "./support/xendit"

// XP-9 (spec 12 กฎ 3–6, 14; AC-387, AC-388): การ์ดถอนในหน้า Payouts ของ portal — ยอดจาก API, dialog ยืนยันพร้อมปลายทางแบบ mask,
// กันกดซ้ำ, ยอดเปลี่ยนระหว่างเปิด dialog (409) และป้ายสถานะไทยของแถว payout
// backend ต้องตั้ง XENDIT_SECRET_KEY (module xendit_payout ลงทะเบียน → `enabled`) — คำขอถอนไม่เรียก Xendit
// XP-N2: สถานะหลังคำขอถอนมาจากทางจริง — admin approve ผ่าน API (XP-5a → processing) แล้ว Xendit จำลอง (`XENDIT_API_BASE_URL`,
// ci.yml step "Start Xendit mock") ตั้ง SUCCEEDED/FAILED และส่ง webhook จริงถึง `/hooks/xendit/payout` (XP-6a → paid/failed)
// เลขบัญชีเป็นเลขปลอม และไม่อยู่ใน title ของ step (กฎ 17)
test.use({ evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-9" }, viewport: { width: 375, height: 812 } })

const DAY = 24 * 60 * 60 * 1000
const BANK_ACCOUNT = "1234567890"

/** ค่าธรรมเนียม 15 (ค่าเดียวกับ XP-8a — ตั้งซ้ำได้) + อัตราหักภาษี "0" (XP-N23 — ไม่ตั้งอัตรา = ถอนไม่ได้, spec 12 กฎ 43a) */
async function setFee(request: APIRequestContext, admin: Headers) {
  await setWithdrawalSettings(request, admin, { withdrawal_fee: "15" })
}

async function createProgram(request: APIRequestContext, admin: Headers) {
  const { program } = await ok(
    await request.post(`${BACKEND_URL}/admin/affiliate/programs`, {
      headers: admin,
      data: {
        name: `E2E XP-9 ${crypto.randomBytes(3).toString("hex")}`,
        starts_at: new Date(Date.now() - 30 * DAY).toISOString(),
        ends_at: new Date(Date.now() + DAY).toISOString(),
        commission_value: 10,
        // variant ที่ไม่มีจริง: ไม่แย่งการ์ดสินค้าของ e2e อื่น
        scope: { variant_ids: [`variant_e2e_xp9_${crypto.randomBytes(3).toString("hex")}`] },
        status: "published",
      },
    }),
    "สร้างโปรแกรม"
  )
  return program.id as string
}

/** affiliate active + ข้อมูลผู้รับเงินครบและ verified บัญชีธนาคารที่พร้อมโอน (กฎ 7, 41, 42 — spec 13 KYC-5c) เมื่อ `ready` */
async function affiliateWithBalance(
  request: APIRequestContext,
  admin: Headers,
  programId: string,
  amounts: string[],
  { ready = true }: { ready?: boolean } = {}
) {
  const who = await createActiveAffiliate(request, admin, { prefix: "e2e-xp9" })
  if (ready) {
    await createVerifiedPayee(request, who, { bank_code: "TH_KKB", account_name: "E2E XP-9", account_number: BANK_ACCOUNT })
  }
  const entryIds: string[] = []
  for (const amount of amounts) {
    entryIds.push(await insertApprovedEntry(who.id, programId, `order_e2e_xp9_${crypto.randomBytes(6).toString("hex")}`, new Date(Date.now() - DAY), amount))
  }
  return { ...who, entryIds }
}

async function db<T>(fn: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    return await fn(client)
  } finally {
    await client.end()
  }
}

/** payout xendit ล่าสุดของ affiliate */
const latestPayoutId = (affiliateId: string) =>
  db(async (c) => {
    const { rows } = await c.query(
      `select id from affiliate_payout where affiliate_id = $1 and method = 'xendit' and deleted_at is null order by created_at desc limit 1`,
      [affiliateId]
    )
    return rows[0]?.id as string | undefined
  })

/** admin อนุมัติคำขอถอนผ่าน API (XP-5a) → ส่งโอนไป Xendit จำลอง แล้ว payout เป็น processing */
async function approve(request: APIRequestContext, admin: Headers, payoutId: string) {
  const { payout } = await ok(
    await request.post(`${BACKEND_URL}/admin/affiliate/payouts/${payoutId}/approve`, { headers: admin, data: {} }),
    "อนุมัติคำขอถอน"
  )
  expect(payout.status, "payout หลังอนุมัติ").toBe("processing")
}

/**
 * review #857: ค่าธรรมเนียมเป็นค่า global ของร้าน — คืนค่าเดิมหลังจบไฟล์ (ไม่มีแถวเดิม = ลบแถว → ปิดการถอน)
 * ไม่งั้นการ์ดถอนโผล่ใน e2e portal ตัวอื่นที่รันต่อใน shard เดียวกัน
 */
let feeBefore: { exists: boolean; withdrawal_fee: string | null; raw_withdrawal_fee: unknown } | undefined

test.beforeAll(async () => {
  feeBefore = await db(async (c) => {
    const { rows } = await c.query(
      `select withdrawal_fee::text, raw_withdrawal_fee from affiliate_setting where scope = 'global' and deleted_at is null`
    )
    return rows[0] ? { exists: true, ...rows[0] } : { exists: false, withdrawal_fee: null, raw_withdrawal_fee: null }
  })
})

test.afterAll(async () => {
  if (!feeBefore) return
  const before = feeBefore
  await db(async (c) => {
    if (!before.exists) {
      await c.query(`delete from affiliate_setting where scope = 'global'`)
    } else {
      await c.query(
        `update affiliate_setting set withdrawal_fee = $1::numeric, raw_withdrawal_fee = $2, updated_at = now()
           where scope = 'global' and deleted_at is null`,
        [before.withdrawal_fee, before.raw_withdrawal_fee === null ? null : JSON.stringify(before.raw_withdrawal_fee)]
      )
    }
  })
})

async function login(page: Page, who: { email: string; password: string }) {
  await page.goto(`/${CC}/affiliate/login`)
  await page.getByTestId("affiliate-login-email").fill(who.email)
  await page.getByTestId("affiliate-login-password").fill(who.password)
  await page.getByTestId("affiliate-login-submit").click()
  await expect(page).toHaveURL(new RegExp(`/${CC}/affiliate(\\?|$)`))
}

const noHorizontalOverflow = async (page: Page) =>
  expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: "หน้าไม่ล้นแนวนอน",
    })
    .toBeLessThanOrEqual(0)

/**
 * XP-N15 (spec 12 กฎ 38, AC-415): จำนวนบรรทัดที่คำ (regex) ใน element กินอยู่ — วัดจาก Range.getClientRects ของ browser จริง
 * (top ต่างกัน = ถูกตัดข้ามบรรทัด); ไม่พบคำ = `{ rects: 0, lines: 0 }`
 * XP-N30 (AC-460 ข้อ 4): คืนจำนวน rect ด้วย — test assert `rects > 0` ก่อนนับบรรทัด (rect ว่างเคยนับได้ 0 แบบเงียบ)
 */
const wordLineCount = (locator: Locator, pattern: RegExp) =>
  locator.evaluate((el, source) => {
    const re = new RegExp(source)
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const match = re.exec(node.textContent ?? "")
      if (match) {
        const range = document.createRange()
        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)
        const rects = Array.from(range.getClientRects())
        return { rects: rects.length, lines: new Set(rects.map((rect) => Math.round(rect.top))).size }
      }
    }
    return { rects: 0, lines: 0 }
  }, pattern.source)

/** XP-N30 (AC-460 ข้อ 4): คำอยู่บรรทัดเดียว — rect ต้องไม่ว่างก่อนนับบรรทัด */
async function expectWordOnOneLine(locator: Locator, pattern: RegExp, word: string) {
  const { rects, lines } = await wordLineCount(locator, pattern)
  expect(rects, `พบคำว่า ${word} (มี rect)`).toBeGreaterThan(0)
  expect(lines, `คำว่า ${word} อยู่บรรทัดเดียว`).toBe(1)
}

/**
 * XP-N38 (spec 12 กฎ 38(c), AC-520 (2)): Range ครอบ substring `phrase` ใน text node ของ element — หา offset หลังตัด U+2060 แล้วแปลงกลับเป็น
 * offset ของข้อความดิบ → จำนวน rect และจำนวน `top` (ปัด) ที่ต่างกัน; ไม่พบ = `{ rects: 0, lines: 0 }`
 */
const phraseLineCount = (locator: Locator, phrase: string) =>
  locator.evaluate((el, target) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const raw = node.textContent ?? ""
      const offsets: number[] = []
      let readable = ""
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] === "\u2060") continue
        offsets.push(i)
        readable += raw[i]
      }
      const at = readable.indexOf(target)
      if (at >= 0) {
        const range = document.createRange()
        range.setStart(node, offsets[at])
        range.setEnd(node, offsets[at + target.length - 1] + 1)
        const rects = Array.from(range.getClientRects())
        return { rects: rects.length, lines: new Set(rects.map((rect) => Math.round(rect.top))).size }
      }
    }
    return { rects: 0, lines: 0 }
  }, phrase)

/** XP-N38 (AC-520 (2)): เหตุผลของแถว failed ไม่ตัดกลางคำ — แต่ละวลีมี rect และอยู่บรรทัดเดียว */
const FAILURE_PHRASES = ["ถูกต้อง", "ติดต่อร้าน"]
async function expectFailurePhrasesOnOneLine(failure: Locator, width: number) {
  for (const phrase of FAILURE_PHRASES) {
    const { rects, lines } = await phraseLineCount(failure, phrase)
    expect.soft(rects, `AC-520 (2) พบ "${phrase}" ในเหตุผล (มี rect) (${width})`).toBeGreaterThan(0)
    expect.soft(lines, `AC-520 (2) "${phrase}" อยู่บรรทัดเดียว (${width})`).toBe(1)
  }
}

/** XP-N38 (AC-520 (3)): ข้อความที่อ่านได้ของ element (ตัด U+2060 — `toContainText` ไม่ normalize U+2060) */
const readableText = async (locator: Locator) => ((await locator.textContent()) ?? "").replaceAll("\u2060", "")

/**
 * XP-N26 (spec 12 AC-455): ระยะ (px) ระหว่าง `top` ของยอด กับ `top` ของ rect สุดท้ายของ Range ที่ครอบ text node ของป้ายหน้ายอด
 * (คำสุดท้ายของป้าย) — วัดจาก layout จริงของ browser; ≤ 1 = อยู่บรรทัดเดียวกัน
 * XP-N30 (AC-460): คืนจำนวน rect (test assert > 0 ก่อนใช้ gap — rect ว่างเคยทำ `last.top` เป็น TypeError), ข้อความดิบของป้าย
 * (ตรวจ U+00A0 ท้ายป้าย) และ `white-space` ของ parent ของยอด
 */
const labelAmountGap = (amount: Locator) =>
  amount.evaluate((el) => {
    const label = el.previousSibling
    const whiteSpace = el.parentElement ? getComputedStyle(el.parentElement).whiteSpace : null
    if (!label || label.nodeType !== Node.TEXT_NODE) return { raw: null, rects: 0, gap: null, whiteSpace }
    const range = document.createRange()
    range.selectNodeContents(label)
    const rects = range.getClientRects()
    const last = rects.length ? rects[rects.length - 1] : null
    return {
      raw: label.textContent ?? "",
      rects: rects.length,
      gap: last ? Math.abs(el.getBoundingClientRect().top - last.top) : null,
      whiteSpace,
    }
  })

/**
 * ป้ายหน้ายอดแต่ละคู่ในบรรทัดย่อยของแถว payout (spec 12 กฎ 43f) + คำประสมในป้ายที่ต้องไม่ถูกตัดกลางคำ
 * XP-N30 (qa #964 D1): Chromium ตัด "ที่ / จ่าย", "ค่า / ธรรมเนียม", "เข้า / บัญชี" ที่ 320/375 เมื่อไม่มี nowrap → โค้ดใส่ U+2060
 * (WORD JOINER) ภายในคำ แบบ AC-415 — regex ยอม U+2060 ระหว่างพยางค์ ป้ายเทียบหลังตัด U+2060 ทิ้ง
 */
const PAYOUT_ROW_PAIRS = [
  ["affiliate-payout-wht", "ภาษีหัก ณ ที่จ่าย", [["ภาษีหัก", /ภาษี\u2060?หัก/], ["ที่จ่าย", /ที่\u2060?จ่าย/]]],
  ["affiliate-payout-fee", "ค่าธรรมเนียม", [["ค่าธรรมเนียม", /ค่า\u2060?ธรรม\u2060?เนียม/]]],
  ["affiliate-payout-net", "เข้าบัญชี", [["เข้าบัญชี", /เข้า\u2060?บัญชี/]]],
] as const

/** qa #857: element อยู่บรรทัดเดียว (ไม่ตัดกลางคำ) และข้อความไม่ถูกตัดหาย */
const oneLine = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const line = parseFloat(getComputedStyle(el).lineHeight)
      const range = document.createRange()
      range.selectNodeContents(el)
      return { lines: Math.round(range.getBoundingClientRect().height / line), clipped: el.scrollWidth > el.clientWidth }
    })

/**
 * XP-N26 (AC-455): ที่ความกว้าง `width` ทุกคู่ป้าย/ยอดของแถว payout แถวแรกอยู่บรรทัดเดียวกัน, หน้าไม่มี scroll แนวนอน
 * และป้ายสถานะยังบรรทัดเดียว (qa #857)
 * XP-N30 (AC-460): คู่ป้าย/ยอดไม่ใช้ nowrap (ที่ 320 ตารางล้น 13px) — ป้ายลงท้ายด้วย U+00A0 ผูกคำสุดท้ายกับยอดแทน
 */
const VIEWPORT_HEIGHT: Record<number, number> = { 320: 568, 375: 812 }
async function expectPayoutPairsOnOneLine(page: Page, width: number) {
  await page.setViewportSize({ width, height: VIEWPORT_HEIGHT[width] ?? 800 })
  const row = page.getByTestId("affiliate-payout-row").first()
  // AC-460 (1): ตรวจก่อนคู่ป้าย/ยอด — โค้ดก่อนแก้ล้มที่ข้อนี้ที่ 320 (ตารางกว้าง 333px)
  await noHorizontalOverflow(page)
  for (const [testId, label, words] of PAYOUT_ROW_PAIRS) {
    const amount = row.getByTestId(testId)
    const { raw, rects, gap, whiteSpace } = await labelAmountGap(amount)
    expect(raw?.replaceAll("\u2060", "").trim(), `ป้ายหน้า ${testId}`).toBe(label)
    // qa #964 D1: คำประสมในป้ายอยู่บรรทัดเดียว (rect ไม่ว่างก่อนนับ); ยอดที่คัดลอกไม่มี U+2060
    for (const [word, pattern] of words) {
      await expectWordOnOneLine(amount.locator(".."), pattern, `${word} (${width})`)
    }
    expect(await amount.textContent(), `ยอด ${testId} ไม่มี U+2060`).not.toContain("\u2060")
    expect(raw?.endsWith("\u00A0"), `ป้าย "${label}" ลงท้ายด้วย U+00A0 (ไม่ใช่ช่องว่างธรรมดา)`).toBe(true)
    expect(whiteSpace, `parent ของ ${testId} ไม่ใช่ nowrap`).not.toBe("nowrap")
    expect(rects, `ป้าย "${label}" มี rect`).toBeGreaterThan(0)
    expect(gap, `${testId} อยู่บรรทัดเดียวกับป้าย "${label}" (${width})`).toBeLessThanOrEqual(1)
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    "scrollWidth ≤ clientWidth"
  ).toBe(true)
  expect(await oneLine(page, '[data-testid="affiliate-payout-status"]')).toEqual({ lines: 1, clipped: false })
}

/**
 * XP-N33 (AC-467): จำนวน rect และจำนวนบรรทัด (`top` ที่ปัดแล้วต่างกัน) ของ text node ทุกตัว (ที่ไม่ใช่ช่องว่างล้วน) ใน element
 * — วัดจาก Range.getClientRects ของ browser จริง; element ที่ display: none ได้ `{ rects: 0, lines: 0 }`
 */
const textLines = (locator: Locator) =>
  locator.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const tops: number[] = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const rect of Array.from(range.getClientRects())) tops.push(Math.round(rect.top))
    }
    return { rects: tops.length, lines: new Set(tops).size }
  })

/** XP-N33 (AC-467): ข้อความหลังรวมช่องว่างเป็นช่องว่างเดียว (`\s` ของ JS รวม U+00A0) */
const normalized = async (locator: Locator) => ((await locator.textContent()) ?? "").replace(/\s+/g, " ").trim()

/** XP-N33 (AC-467): `closest("td")` ของสอง element เป็นเซลล์เดียวกัน */
const sameCell = async (a: Locator, b: Locator) => {
  const handle = await b.elementHandle()
  return a.evaluate((el, other) => !!other && el.closest("td") === other.closest("td"), handle)
}

/**
 * XP-N33 (AC-466 (2)): ระยะห่างคอลัมน์ — ในแถวหัวตารางและแถวแรก ทุกคู่เซลล์ที่ติดกันและแสดงอยู่ (display ≠ none):
 * `left` ของ union ของ rect ของ text node ในเซลล์ขวา − `right` ของ union เดียวกันของเซลล์ซ้าย
 */
const columnGaps = (table: Locator) =>
  table.evaluate((el) => {
    const textBox = (cell: Element) => {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      let left = Infinity
      let right = -Infinity
      let rects = 0
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const rect of Array.from(range.getClientRects())) {
          rects++
          left = Math.min(left, rect.left)
          right = Math.max(right, rect.right)
        }
      }
      return { left, right, rects }
    }
    const rows = [el.querySelector("thead tr"), el.querySelector('tbody tr[data-testid="affiliate-payout-row"]')]
    return rows.flatMap((row, r) => {
      const cells = Array.from(row?.children ?? []).filter((cell) => getComputedStyle(cell).display !== "none")
      return cells.slice(1).map((cell, i) => {
        const [a, b] = [textBox(cells[i]), textBox(cell)]
        return { pair: `${r ? "แถวแรก" : "หัวตาราง"} เซลล์ ${i + 1}–${i + 2}`, rects: Math.min(a.rects, b.rects), gap: b.left - a.right }
      })
    })
  })

/**
 * XP-N33 (AC-468): ตัวคั่น "·" ทุกตัวในบรรทัดย่อย `affiliate-payout-breakdown` — ระยะ `top` ของ rect ของ "·" กับ rect สุดท้ายของ pair span ก่อนหน้า
 * (≤ 1 = อยู่บรรทัดเดียวกับยอดหน้าตัวมัน) และจำนวนคู่ (pair span = element ลูกโดยตรง)
 */
const separatorGaps = (breakdown: Locator) =>
  breakdown.evaluate((el) => {
    const pairs = el.children.length
    const gaps: (number | null)[] = []
    for (const node of Array.from(el.childNodes)) {
      const index = node.nodeType === Node.TEXT_NODE ? (node.textContent ?? "").indexOf("\u00B7") : -1
      if (index < 0) continue
      const dot = document.createRange()
      dot.setStart(node, index)
      dot.setEnd(node, index + 1)
      const prev = node.previousSibling
      const before = document.createRange()
      if (prev) before.selectNodeContents(prev)
      const prevRects = prev ? before.getClientRects() : null
      const dotRect = dot.getClientRects()[0]
      const last = prevRects?.length ? prevRects[prevRects.length - 1] : null
      gaps.push(dotRect && last ? Math.abs(dotRect.top - last.top) : null)
    }
    return { pairs, gaps }
  })

/**
 * XP-N33 (spec 12 AC-466–AC-468, Q-R64-1 = ก): ตารางรายการจ่ายที่ความกว้าง `width` — ต่ำกว่า 640px 2 คอลัมน์ (ยอด/สถานะ) งวดเป็นบรรทัดย่อยในเซลล์ยอด;
 * ตั้งแต่ 640px 4 คอลัมน์ ทุกข้อใช้ `expect.soft` (รันแยกกันได้ — บนเลย์เอาต์เดิมแต่ละข้อล้มด้วยเหตุผลของตัวเอง)
 * แถวแรกเป็นแถว `requested` (ชุดข้อมูลของ AC-460 — วันที่จ่าย "–")
 */
async function expectPayoutTableLayout(page: Page, width: number) {
  await page.setViewportSize({ width, height: VIEWPORT_HEIGHT[width] ?? 800 })
  const narrow = width < 640
  const table = page.getByTestId("affiliate-payouts-table")
  const row = page.getByTestId("affiliate-payout-row").first()
  await expect(table).toBeVisible()

  // AC-466 (1): จำนวน th และ td ของแถวแรกที่แสดง
  const shown = await table.evaluate((el) => {
    const visible = (cells: Element[]) => cells.filter((cell) => getComputedStyle(cell).display !== "none").length
    return {
      th: visible(Array.from(el.querySelectorAll("thead th"))),
      td: visible(Array.from(el.querySelector('tbody tr[data-testid="affiliate-payout-row"]')?.children ?? [])),
    }
  })
  expect.soft(shown, `AC-466 (1) จำนวนคอลัมน์ที่แสดง (${width})`).toEqual(narrow ? { th: 2, td: 2 } : { th: 4, td: 4 })

  // AC-466 (2): ระยะห่างคอลัมน์ ≥ 8px (rect ไม่ว่างก่อนคำนวณ)
  for (const { pair, rects, gap } of await columnGaps(table)) {
    expect.soft(rects, `AC-466 (2) ${pair} มี rect (${width})`).toBeGreaterThan(0)
    expect.soft(gap, `AC-466 (2) ${pair} ห่างกัน ≥ 8px (${width})`).toBeGreaterThanOrEqual(8)
  }

  // AC-466 (3): ตารางอยู่ในกรอบเนื้อหาของหน้า (ไม่ล้นเข้า padding ของ content-container)
  const box = await page.getByTestId("affiliate-payouts-page").evaluate((pageEl) => {
    const tableEl = pageEl.querySelector('[data-testid="affiliate-payouts-table"]')!
    const p = pageEl.getBoundingClientRect()
    const t = tableEl.getBoundingClientRect()
    const style = getComputedStyle(pageEl)
    return {
      left: t.left - (p.left + parseFloat(style.paddingLeft)),
      right: p.right - parseFloat(style.paddingRight) - t.right,
    }
  })
  expect.soft(box.left, `AC-466 (3) ขอบซ้ายตารางอยู่ในกรอบเนื้อหา (${width})`).toBeGreaterThanOrEqual(-0.5)
  expect.soft(box.right, `AC-466 (3) ขอบขวาตารางอยู่ในกรอบเนื้อหา (${width})`).toBeGreaterThanOrEqual(-0.5)

  // AC-467 (1): งวดแสดงในเซลล์ยอด (< 640) หรือเซลล์งวด (≥ 640)
  const cell = row.getByTestId("affiliate-payout-period")
  const compact = row.getByTestId("affiliate-payout-period-compact")
  if (narrow) {
    await expect.soft(compact, `AC-467 (1) บรรทัดย่อยงวดแสดง (${width})`).toBeVisible()
    await expect.soft(cell, `AC-467 (1) เซลล์งวดซ่อน (${width})`).toBeHidden()
    if (await compact.count()) {
      expect.soft(await sameCell(compact, row.getByTestId("affiliate-payout-net")), `AC-467 (1) งวดอยู่ใน td เดียวกับยอด (${width})`).toBe(true)
      expect.soft(await compact.textContent(), `AC-467 (1) บรรทัดย่อยงวดมีอักษรไทย (${width})`).toMatch(THAI)
    }
  } else {
    await expect.soft(cell, `AC-467 (1) เซลล์งวดแสดง (${width})`).toBeVisible()
    await expect.soft(compact, `AC-467 (1) บรรทัดย่อยงวดซ่อน (${width})`).toBeHidden()
  }

  // AC-467 (2)(3): wrapper ที่แสดงอยู่ (เลย์เอาต์เดิมไม่มี -compact → วัดที่เซลล์งวด)
  const wrapper = (await compact.isVisible()) ? compact : cell
  for (const part of ["from", "to"]) {
    const date = wrapper.getByTestId(`affiliate-payout-period-${part}`)
    const { rects, lines } = await textLines(date)
    expect.soft(rects, `AC-467 (2) วันที่ ${part} มี rect (${width})`).toBeGreaterThan(0)
    expect.soft(lines, `AC-467 (2) วันที่ ${part} ไม่แตกบรรทัด (${width})`).toBe(1)
    if (await compact.count()) {
      expect
        .soft(await normalized(compact.getByTestId(`affiliate-payout-period-${part}`)), `AC-467 (2) วันที่ ${part} เท่ากันทั้งสอง wrapper`)
        .toBe(await normalized(cell.getByTestId(`affiliate-payout-period-${part}`)))
    } else {
      expect.soft(await compact.count(), `AC-467 (2) มี wrapper งวดแบบ compact ให้เทียบวันที่ ${part}`).toBe(1)
    }
  }
  const { rects: wrapperRects, lines: wrapperLines } = await textLines(wrapper)
  expect.soft(wrapperRects, `AC-467 (3) งวดมี rect (${width})`).toBeGreaterThan(0)
  expect.soft(wrapperLines, `AC-467 (3) งวดกินไม่เกิน 2 บรรทัด (${width})`).toBeLessThanOrEqual(2)

  // AC-467 (4): แถว requested ไม่มีวันที่จ่ายแบบ compact และเซลล์วันที่จ่ายเป็น "–"
  await expect.soft(row.getByTestId("affiliate-payout-paid-at-compact"), `AC-467 (4) แถว requested ไม่มีวันที่จ่าย compact`).toHaveCount(0)
  expect.soft(await normalized(row.getByTestId("affiliate-payout-paid-at")), `AC-467 (4) แถว requested วันที่จ่าย "–"`).toBe("–")

  // AC-468: ตัวคั่น "·" ทุกตัวอยู่บรรทัดเดียวกับยอดหน้าตัวมัน
  const { pairs, gaps } = await separatorGaps(row.getByTestId("affiliate-payout-breakdown"))
  expect.soft(gaps.length, `AC-468 จำนวนตัวคั่น = จำนวนคู่ − 1 (${width})`).toBe(pairs - 1)
  expect.soft(gaps.length, `AC-468 มีตัวคั่นให้วัด (${width})`).toBeGreaterThan(0)
  gaps.forEach((gap, i) => {
    expect.soft(gap, `AC-468 ตัวคั่นที่ ${i + 1} อยู่บรรทัดเดียวกับยอดก่อนหน้า (${width})`).not.toBeNull()
    expect.soft(gap ?? Infinity, `AC-468 ตัวคั่นที่ ${i + 1} อยู่บรรทัดเดียวกับยอดก่อนหน้า (${width})`).toBeLessThanOrEqual(1)
  })
}

/**
 * XP-N33 (AC-467 (4)): แถว `paid` — ที่ < 640 วันที่จ่ายเป็นบรรทัดย่อยใต้ป้ายสถานะ (td เดียวกัน) บรรทัดเดียว ข้อความเท่าเซลล์วันที่จ่ายที่ซ่อน;
 * ที่ ≥ 640 เซลล์วันที่จ่ายแสดงบรรทัดเดียวและ -compact ซ่อน
 */
async function expectPaidAt(row: Locator, width: number) {
  const cell = row.getByTestId("affiliate-payout-paid-at")
  const compact = row.getByTestId("affiliate-payout-paid-at-compact")
  const [shown, hidden] = width < 640 ? [compact, cell] : [cell, compact]
  await expect.soft(shown, `AC-467 (4) วันที่จ่ายที่ต้องแสดง (${width})`).toBeVisible()
  await expect.soft(hidden, `AC-467 (4) วันที่จ่ายอีกตัวซ่อน (${width})`).toBeHidden()
  if (await shown.count()) {
    const { rects, lines } = await textLines(shown)
    expect.soft(rects, `AC-467 (4) วันที่จ่ายมี rect (${width})`).toBeGreaterThan(0)
    expect.soft(lines, `AC-467 (4) วันที่จ่ายบรรทัดเดียว (${width})`).toBe(1)
  }
  if (width < 640 && (await compact.count())) {
    expect.soft(await sameCell(compact, row.getByTestId("affiliate-payout-status")), `AC-467 (4) วันที่จ่ายอยู่ใน td เดียวกับป้ายสถานะ`).toBe(true)
    // qa XP-N33 N1: คำนำหน้า "จ่าย" (แยกจากวันสิ้นงวด/screen reader) + U+00A0 — ส่วนวันที่เท่ากับเซลล์วันที่จ่ายที่ซ่อน
    const [prefix, ...date] = (await normalized(compact)).split(" ")
    expect.soft(prefix, "AC-467 (4) วันที่จ่าย compact มีคำนำหน้า \"จ่าย\"").toBe("จ่าย")
    expect.soft(date.join(" "), "AC-467 (4) วันที่จ่าย compact เท่ากับเซลล์วันที่จ่าย").toBe(await normalized(cell))
    // AC-475 (XP-N35): textContent ดิบ (ไม่ normalize) — หลัง "จ่าย" ต้องเป็น U+00A0 ไม่ใช่ช่องว่างธรรมดา (แบบป้าย AC-455)
    const raw = (await compact.textContent()) ?? ""
    expect.soft(raw.startsWith("จ่าย\u00A0"), "AC-475 วันที่จ่าย compact ขึ้นต้นด้วย \"จ่าย\" + U+00A0 (ไม่ใช่ช่องว่างธรรมดา)").toBe(true)
  }
  expect.soft(await normalized(cell), "AC-467 (4) แถว paid มีวันที่จ่าย").not.toBe("–")
}

/** "ตรวจสอบ" ใน amount_changed (ยอม U+2060 WORD JOINER ระหว่าง "ตรวจ" กับ "สอบ") */
const CHECK_WORD = /ตรวจ\u2060?สอบ/

/** รอ animation ของ dialog (overlay อยู่นอก content) จบก่อนถ่าย evidence */
const animationsDone = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))))

/** server action ขอถอน (body มี expected_amount) */
const isWithdrawAction = (request: Parameters<typeof isServerAction>[0]) =>
  isServerAction(request, (body) => body.includes("expected_amount"))

/**
 * XP-N34 (spec 12 AC-472): ทุกแถว `affiliate-payout-row` — computed padding แนวตั้ง/`vertical-align` ของทุก td ที่แสดง
 * และระยะกึ่งกลางแนวตั้งของป้ายสถานะกับ rect แรกของข้อความยอดหลัก (`affiliate-payout-amount`)
 */
const payoutRowCells = (page: Page) =>
  page.getByTestId("affiliate-payouts-table").evaluate((table) =>
    Array.from(table.querySelectorAll('tbody tr[data-testid="affiliate-payout-row"]')).map((row) => {
      const cells = Array.from(row.children)
        .map((cell) => getComputedStyle(cell))
        .filter((style) => style.display !== "none")
        .map((style) => ({ top: parseFloat(style.paddingTop), bottom: parseFloat(style.paddingBottom), align: style.verticalAlign }))
      const badge = row.querySelector('[data-testid="affiliate-payout-status"]')?.getBoundingClientRect()
      const amount = row.querySelector('[data-testid="affiliate-payout-amount"]')
      const range = document.createRange()
      if (amount) range.selectNodeContents(amount)
      const rects = amount ? Array.from(range.getClientRects()) : []
      const first = rects[0]
      return {
        cells,
        rects: rects.length,
        offset: badge && first ? Math.abs(badge.top + badge.height / 2 - (first.top + first.height / 2)) : null,
      }
    })
  )

async function expectPayoutRowsAligned(page: Page, width: number) {
  await page.setViewportSize({ width, height: VIEWPORT_HEIGHT[width] ?? 800 })
  const rows = await payoutRowCells(page)
  expect(rows.length, `AC-472 มีแถว payout (${width})`).toBeGreaterThan(0)
  rows.forEach(({ cells, rects, offset }, r) => {
    cells.forEach(({ top, bottom, align }, c) => {
      expect.soft(top, `AC-472 (1) แถว ${r + 1} td ${c + 1} paddingTop ≥ 8px (${width})`).toBeGreaterThanOrEqual(8)
      expect.soft(bottom, `AC-472 (1) แถว ${r + 1} td ${c + 1} paddingBottom ≥ 8px (${width})`).toBeGreaterThanOrEqual(8)
      expect.soft(align, `AC-472 (1) แถว ${r + 1} td ${c + 1} vertical-align top (${width})`).toBe("top")
    })
    expect.soft(rects, `AC-472 (2) แถว ${r + 1} ยอดหลักมี rect (${width})`).toBeGreaterThan(0)
    expect.soft(offset ?? Infinity, `AC-472 (2) แถว ${r + 1} ป้ายสถานะตรงบรรทัดแรกของยอด ≤ 6px (${width})`).toBeLessThanOrEqual(6)
  })
}

/**
 * XP-N34 (spec 12 AC-473): ชุด "หลายสถานะ" — ความกว้าง td สถานะเทียบป้ายยาวสุด, rect ของเหตุผลโอนไม่สำเร็จอยู่ในกรอบเนื้อหาของ td,
 * กรอบตารางในหน้า (เกณฑ์ AC-466 (3)) และจำนวนบรรทัดของเหตุผล
 */
const statusColumn = (page: Page) =>
  page.getByTestId("affiliate-payouts-page").evaluate((pageEl) => {
    const badges = Array.from(pageEl.querySelectorAll('[data-testid="affiliate-payout-status"]'))
    const maxBadge = Math.max(...badges.map((b) => b.getBoundingClientRect().width))
    const cells = badges.map((b) => {
      const td = b.closest("td")!
      const style = getComputedStyle(td)
      return { width: td.getBoundingClientRect().width, padding: parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) }
    })
    const failures = Array.from(pageEl.querySelectorAll('[data-testid="affiliate-payout-failure"]')).map((el) => {
      const td = el.closest("td")!
      const box = td.getBoundingClientRect()
      const style = getComputedStyle(td)
      const range = document.createRange()
      range.selectNodeContents(el)
      const rects = Array.from(range.getClientRects())
      return {
        rects: rects.length,
        left: Math.min(...rects.map((rect) => rect.left - (box.left + parseFloat(style.paddingLeft)))),
        right: Math.min(...rects.map((rect) => box.right - parseFloat(style.paddingRight) - rect.right)),
        lines: new Set(rects.map((rect) => Math.round(rect.top))).size,
      }
    })
    const p = pageEl.getBoundingClientRect()
    const t = pageEl.querySelector('[data-testid="affiliate-payouts-table"]')!.getBoundingClientRect()
    const style = getComputedStyle(pageEl)
    return {
      maxBadge,
      cells,
      failures,
      table: { left: t.left - (p.left + parseFloat(style.paddingLeft)), right: p.right - parseFloat(style.paddingRight) - t.right },
    }
  })

async function expectStatusColumnFits(page: Page, width: number) {
  await page.setViewportSize({ width, height: VIEWPORT_HEIGHT[width] ?? 800 })
  const { maxBadge, cells, failures, table } = await statusColumn(page)
  if (width < 640) {
    cells.forEach(({ width: tdWidth, padding }, r) => {
      expect
        .soft(tdWidth, `AC-473 (1) แถว ${r + 1} td สถานะไม่กว้างเกินป้ายยาวสุด + padding + 1px (${width})`)
        .toBeLessThanOrEqual(maxBadge + padding + 1)
    })
  }
  expect(failures.length, `AC-473 (2) มีเหตุผลโอนไม่สำเร็จ (${width})`).toBeGreaterThan(0)
  failures.forEach(({ rects, left, right, lines }, i) => {
    expect.soft(rects, `AC-473 (2) เหตุผลที่ ${i + 1} มี rect (${width})`).toBeGreaterThan(0)
    expect.soft(left, `AC-473 (2) เหตุผลที่ ${i + 1} ไม่ล้นขอบซ้ายของ td (${width})`).toBeGreaterThanOrEqual(-0.5)
    expect.soft(right, `AC-473 (2) เหตุผลที่ ${i + 1} ไม่ล้นขอบขวาของ td (${width})`).toBeGreaterThanOrEqual(-0.5)
    if (width >= 640) expect.soft(lines, `AC-473 (3) เหตุผลที่ ${i + 1} บรรทัดเดียว (${width})`).toBe(1)
  })
  expect.soft(table.left, `AC-473 (2) ขอบซ้ายตารางอยู่ในกรอบเนื้อหา (${width})`).toBeGreaterThanOrEqual(-0.5)
  expect.soft(table.right, `AC-473 (2) ขอบขวาตารางอยู่ในกรอบเนื้อหา (${width})`).toBeGreaterThanOrEqual(-0.5)
  await noHorizontalOverflow(page)
}

test("AC-387: ฿530 ค่าธรรมเนียม 15 → dialog แสดงยอด + ปลายทาง mask → ยืนยัน (dblclick = 1 ครั้ง) → รอแอดมินอนุมัติ → โอนแล้ว", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  await setFee(request, admin)
  const programId = await createProgram(request, admin)
  const ann = await affiliateWithBalance(request, admin, programId, ["300", "230"])
  const card = page.getByTestId("affiliate-withdraw-card")
  const dialog = page.getByTestId("affiliate-withdraw-confirm")
  const row = page.getByTestId("affiliate-payout-row")

  await step("หน้า Payouts (375): การ์ดแสดงยอดถอนได้ ฿530, ค่าธรรมเนียม ฿15, ยอดเข้าบัญชี ฿515 จาก API", async () => {
    await login(page, ann)
    await page.goto(`/${CC}/affiliate/payouts`)
    await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿530")
    await expect(card.getByTestId("affiliate-withdraw-fee")).toHaveText("฿15")
    await expect(card.getByTestId("affiliate-withdraw-net")).toHaveText("฿515")
    await expect(card).toHaveText(THAI)
    await noHorizontalOverflow(page)
    await evidence("01-withdraw-card-375")
  })

  await step("กดขอถอน → dialog แสดงสามยอด + ปลายทางแบบ mask (4 ตัวท้าย) ไม่มีเลขเต็ม", async () => {
    await card.getByTestId("affiliate-withdraw-button").click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId("affiliate-withdraw-confirm-amount")).toHaveText("฿530")
    await expect(dialog.getByTestId("affiliate-withdraw-confirm-fee")).toHaveText("฿15")
    await expect(dialog.getByTestId("affiliate-withdraw-confirm-net")).toHaveText("฿515")
    await expect(dialog.getByTestId("affiliate-withdraw-destination")).toHaveText("กสิกรไทย •••• 7890")
    expect(await page.locator("body").textContent()).not.toContain(BANK_ACCOUNT)
    await expect(dialog).toHaveText(THAI)
    await noHorizontalOverflow(page)
    await animationsDone(page)
    await evidence("02-withdraw-confirm-375")
  })

  await step("ยืนยันด้วย dblclick → ส่งคำขอครั้งเดียว → แถวใหม่ 'รอแอดมินอนุมัติ' + การ์ดแสดง notice คำขอค้าง", async () => {
    const actions: string[] = []
    page.on("request", (req) => {
      if (isWithdrawAction(req)) actions.push(req.postData() ?? "")
    })
    await dialog.getByTestId("affiliate-withdraw-submit").dblclick()
    await expect(dialog).toBeHidden({ timeout: 30_000 })
    await expect(row).toHaveCount(1)
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText("รอแอดมินอนุมัติ")
    await expect(row.getByTestId("affiliate-payout-fee")).toHaveText("฿15")
    await expect(row.getByTestId("affiliate-payout-net")).toHaveText("฿515")
    await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "in_progress")
    await expect(card.getByTestId("affiliate-withdraw-button")).toHaveCount(0)
    await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿0")
    await expect(card.getByTestId("affiliate-withdraw-net")).toHaveCount(0)
    expect(actions).toHaveLength(1)
    // ส่ง string ที่แสดงกลับตรงตัว (กฎ 5); XP-N20 (กฎ 43d): + ภาษีที่แสดง — อัตราของร้านตั้งเป็น "0" (helper ของ XP-N23)
    expect(JSON.parse(actions[0])).toEqual([{ expected_amount: "530", expected_fee: "15", expected_wht_amount: "0" }])
    await expectThai(page, ["affiliate-withdraw-notice", "affiliate-payout-status"])
    await noHorizontalOverflow(page)
    // qa #857: ป้ายสถานะอยู่บรรทัดเดียว (ไม่ตัดกลางคำ) และข้อความไม่ถูกตัดหาย
    expect(await oneLine(page, '[data-testid="affiliate-payout-status"]')).toEqual({ lines: 1, clipped: false })
    // XP-N33 (AC-466 (4), Q-R64-1 = ก): ที่ 375 หัว "วันที่จ่าย" ไม่แสดง — เช็กบรรทัดเดียวของ qa #857 ย้ายไปที่ 1280
    await expect.soft(page.locator('[data-testid="affiliate-payouts-page"] th:nth-child(4)'), "หัววันที่จ่ายซ่อนที่ 375").toBeHidden()
    await evidence("03-withdraw-requested-375")
  })

  await step("admin approve ผ่าน API (processing) → reload แถวเป็น 'กำลังโอน'; Xendit จำลอง SUCCEEDED + webhook → 'โอนแล้ว'", async () => {
    const payoutId = await latestPayoutId(ann.id)
    expect(payoutId, "มี payout xendit ของ Ann").toBeTruthy()
    await approve(request, admin, payoutId!)
    await page.reload()
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText("กำลังโอน")
    await settleXenditPayout(payoutId!, "SUCCEEDED")
    await page.reload()
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText("โอนแล้ว")
    // entry ถูกจ่ายแล้ว → ยอดถอนได้ 0 ต่ำกว่าขั้นต่ำ
    await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "below_minimum")
  })

  await step("AC-467 (4) (375): แถว 'โอนแล้ว' วันที่จ่ายเป็นบรรทัดย่อยใต้ป้ายสถานะ บรรทัดเดียว", async () => {
    await expectPaidAt(row, 375)
    await noHorizontalOverflow(page)
  })

  await step("desktop 1280: การ์ดและตารางไม่ล้นแนวนอน", async () => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(card).toBeVisible()
    await noHorizontalOverflow(page)
    // qa #857 (ย้ายจาก 375 — XP-N33 AC-466 (4)): หัว "วันที่จ่าย" บรรทัดเดียวและไม่ถูกตัดหาย
    expect(await oneLine(page, '[data-testid="affiliate-payouts-page"] th:nth-child(4)')).toEqual({ lines: 1, clipped: false })
    await expectPaidAt(row, 1280)
    await evidence("04-withdraw-paid-desktop")
  })
})

test("AC-388: ต่ำกว่าขั้นต่ำ / ไม่มีข้อมูลบัญชี → notice; ยอดเปลี่ยนระหว่างเปิด dialog → ข้อความยอดเปลี่ยน + ยอดใหม่; failed INVALID_DESTINATION → ข้อมูลบัญชีไม่ถูกต้อง", async ({
  page,
  browser,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(150_000)
  const admin = await adminHeaders(request)
  await setFee(request, admin)
  const programId = await createProgram(request, admin)
  const card = page.getByTestId("affiliate-withdraw-card")
  const dialog = page.getByTestId("affiliate-withdraw-confirm")
  const row = page.getByTestId("affiliate-payout-row")

  await step("ยอด ฿499.99 → notice ต่ำกว่าขั้นต่ำ ไม่มีปุ่ม", async () => {
    const low = await affiliateWithBalance(request, admin, programId, ["400", "99.99"])
    const context = await browser.newContext({ viewport: { width: 375, height: 812 } })
    const other = await context.newPage()
    try {
      await login(other, low)
      await other.goto(`/${CC}/affiliate/payouts`)
      const lowCard = other.getByTestId("affiliate-withdraw-card")
      await expect(lowCard.getByTestId("affiliate-withdraw-amount")).toHaveText("฿499.99")
      await expect(lowCard.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "below_minimum")
      await expect(lowCard.getByTestId("affiliate-withdraw-notice")).toHaveText(THAI)
      await expect(lowCard.getByTestId("affiliate-withdraw-button")).toHaveCount(0)
    } finally {
      await context.close()
    }
  })

  // KYC-6c1 (spec 13 UI "การ์ดถอน"): ข้อความใหม่ให้กรอก/รอตรวจ + ลิงก์ไปหน้าโปรไฟล์ (แทน "ติดต่อร้าน")
  await step("ไม่มีข้อมูลผู้รับเงินที่พร้อม → notice กรอกให้ครบและรอตรวจ + ลิงก์หน้าโปรไฟล์ ไม่มีปุ่ม", async () => {
    const noInfo = await affiliateWithBalance(request, admin, programId, ["600"], { ready: false })
    await login(page, noInfo)
    await page.goto(`/${CC}/affiliate/payouts`)
    await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "payout_info")
    await expect(card.getByTestId("affiliate-withdraw-notice")).toContainText("กรุณากรอกข้อมูลผู้รับเงินให้ครบ")
    await expect(card.getByTestId("affiliate-withdraw-payee-link")).toHaveAttribute("href", `/${CC}/affiliate/profile`)
    await expect(card.getByTestId("affiliate-withdraw-button")).toHaveCount(0)
  })

  const carl = await affiliateWithBalance(request, admin, programId, ["530"])

  await step("เปิด dialog แล้วยอดเปลี่ยน (entry ใหม่ ฿100) → ยืนยัน → ข้อความยอดเปลี่ยน + dialog แสดงยอดใหม่ ฿630", async () => {
    await page.context().clearCookies()
    await login(page, carl)
    await page.goto(`/${CC}/affiliate/payouts`)
    await card.getByTestId("affiliate-withdraw-button").click()
    await expect(dialog.getByTestId("affiliate-withdraw-confirm-amount")).toHaveText("฿530")
    await insertApprovedEntry(carl.id, programId, `order_e2e_xp9_${crypto.randomBytes(6).toString("hex")}`, new Date(Date.now() - DAY), "100")
    await dialog.getByTestId("affiliate-withdraw-submit").click()
    const error = dialog.getByTestId("affiliate-withdraw-error")
    await expect(error).toHaveText(WITHDRAW_ERROR_MESSAGES.amount_changed, { timeout: 30_000 })
    expect(WITHDRAW_ERROR_MESSAGES.amount_changed).not.toBe(WITHDRAW_ERROR_MESSAGES.failed)
    // XP-N15 (AC-415): ที่ 375 "ตรวจสอบ" ไม่ถูกตัดเป็น "ตรวจ / สอบ"
    await expectWordOnOneLine(error, CHECK_WORD, "ตรวจสอบ")
    await expect(dialog.getByTestId("affiliate-withdraw-confirm-amount")).toHaveText("฿630")
    await expect(dialog.getByTestId("affiliate-withdraw-confirm-net")).toHaveText("฿615")
    await expect(row).toHaveCount(0)
    await animationsDone(page)
    await evidence("05-withdraw-amount-changed-375")
  })

  await step("ยืนยันอีกครั้งด้วยยอดใหม่ → คำขอสำเร็จ", async () => {
    await dialog.getByTestId("affiliate-withdraw-submit").click()
    await expect(dialog).toBeHidden({ timeout: 30_000 })
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText("รอแอดมินอนุมัติ")
  })

  await step("admin approve + Xendit จำลอง FAILED/INVALID_DESTINATION + webhook → แถว 'โอนไม่สำเร็จ' + 'ข้อมูลบัญชีไม่ถูกต้อง'; ยอดกลับมาให้ขอถอนใหม่ได้", async () => {
    const payoutId = await latestPayoutId(carl.id)
    expect(payoutId, "มี payout xendit ของ Carl").toBeTruthy()
    await approve(request, admin, payoutId!)
    await settleXenditPayout(payoutId!, "FAILED", "INVALID_DESTINATION")
    await page.reload()
    await expect(row.getByTestId("affiliate-payout-status")).toHaveText("โอนไม่สำเร็จ")
    await expect.poll(() => readableText(row.getByTestId("affiliate-payout-failure"))).toContain("ข้อมูลบัญชีไม่ถูกต้อง")
    // กฎ 2: failed คืน entry ให้ถอนใหม่ได้ทันที
    await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿630")
    await expect(card.getByTestId("affiliate-withdraw-button")).toBeVisible()
    await noHorizontalOverflow(page)
  })
})

// XP-N7 (spec 12 กฎ 26): evidence แยกโฟลเดอร์ของ task
test.describe("XP-N7 เพดานยอดสุทธิ", () => {
  test.use({ evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-N7" } })

  test("AC-397/AC-413: ยอด ฿2,000,100 ค่าธรรมเนียม 15 (ธนาคาร — สุทธิ ฿2,000,085 เกินเพดาน ฿700,000) → notice above_maximum บอกเพดานแทนปุ่ม", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    const admin = await adminHeaders(request)
    await setFee(request, admin)
    const programId = await createProgram(request, admin)
    const ann = await affiliateWithBalance(request, admin, programId, ["2000100"])
    const card = page.getByTestId("affiliate-withdraw-card")
    const notice = card.getByTestId("affiliate-withdraw-notice")

    await step("เข้า Payouts → notice เกินเพดาน ข้อความไทย ไม่มีปุ่ม (375)", async () => {
      await login(page, ann)
      await page.goto(`/${CC}/affiliate/payouts`)
      await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿2,000,100")
      await expect(notice).toHaveAttribute("data-reason", "above_maximum")
      // XP-N14 กฎ 37f: เพดานของบัญชีธนาคารจาก maximum_net ของ API
      await expect(notice).toContainText(formatMoney("700000", "thb"))
      await expect(notice).not.toHaveText(WITHDRAW_ERROR_MESSAGES.above_maximum)
      await expectThai(page, ["affiliate-withdraw-notice"])
      await expect(card.getByTestId("affiliate-withdraw-button")).toHaveCount(0)
      await noHorizontalOverflow(page)
      await evidence("01-withdraw-above-maximum-375")
    })

    await step("desktop 1280 → notice เดิม ไม่ล้นแนวนอน", async () => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await expect(notice).toHaveAttribute("data-reason", "above_maximum")
      await noHorizontalOverflow(page)
    })
  })

  // XP-N9 AC-403 (2): ปิด assertion ข้อ ฿0 ของ AC-397
  test("AC-397/AC-403: ยอด ฿0 ค่าธรรมเนียม 15 → การ์ดไม่มียอดสุทธิติดลบ และไม่มียอดเข้าบัญชี", async ({ page, request, step }) => {
    const admin = await adminHeaders(request)
    await setFee(request, admin)
    const programId = await createProgram(request, admin)
    const ann = await affiliateWithBalance(request, admin, programId, [])
    const card = page.getByTestId("affiliate-withdraw-card")

    await step("เข้า Payouts (375) → ยอดถอนได้ ฿0 ไม่มี -฿/−฿ และไม่มียอดเข้าบัญชี", async () => {
      await login(page, ann)
      await page.goto(`/${CC}/affiliate/payouts`)
      await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿0")
      await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "below_minimum")
      await expect(card).not.toContainText(/[-−]฿/)
      await expect(card.getByTestId("affiliate-withdraw-net")).toHaveCount(0)
      await noHorizontalOverflow(page)
    })
  })
})

// XP-N14 (AC-413) เคส PromptPay 2,000,000 ถูกลบโดย XP-N18 (spec 12 กฎ 41c, 41f) — ปลายทางเหลือบัญชีธนาคาร เพดานเดียว 700,000 (AC-397 ด้านบน)

// XP-N9 (spec 12 กฎ 31, AC-402): dialog เปิดค้างแล้วข้อมูลถูก refresh จนถอนไม่ได้ → ปุ่มยืนยัน disabled + notice ใน dialog
test.describe("XP-N9 dialog ถอนเมื่อถอนไม่ได้แล้ว", () => {
  test.use({ evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-N9" } })

  test("AC-402: เปิด dialog ฿530 → ยอดเพิ่มจนสุทธิเกินเพดาน → ยืนยัน → ข้อความยอดเปลี่ยน + notice above_maximum ใน dialog, ปุ่มยืนยัน disabled ไม่ส่งคำขอ", async ({
    page,
    request,
    step,
    evidence,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    await setFee(request, admin)
    const programId = await createProgram(request, admin)
    const ann = await affiliateWithBalance(request, admin, programId, ["530"])
    const card = page.getByTestId("affiliate-withdraw-card")
    const dialog = page.getByTestId("affiliate-withdraw-confirm")
    const submit = dialog.getByTestId("affiliate-withdraw-submit")
    const confirmNotice = dialog.getByTestId("affiliate-withdraw-confirm-notice")
    const actions: string[] = []
    page.on("request", (req) => {
      if (isWithdrawAction(req)) actions.push(req.postData() ?? "")
    })

    await step("เปิด dialog ยอด ฿530 → ยังไม่มี notice ใน dialog ปุ่มยืนยันกดได้", async () => {
      await login(page, ann)
      await page.goto(`/${CC}/affiliate/payouts`)
      await card.getByTestId("affiliate-withdraw-button").click()
      await expect(dialog.getByTestId("affiliate-withdraw-confirm-net")).toHaveText("฿515")
      await expect(confirmNotice).toHaveCount(0)
      await expect(submit).toBeEnabled()
    })

    await step("entry ใหม่ ฿2,000,000 → ยืนยัน → ข้อความยอดเปลี่ยน แล้ว dialog แสดง notice เกินเพดาน ปุ่มยืนยัน disabled", async () => {
      await insertApprovedEntry(ann.id, programId, `order_e2e_xp9_${crypto.randomBytes(6).toString("hex")}`, new Date(Date.now() - DAY), "2000000")
      await submit.click()
      await expect(dialog.getByTestId("affiliate-withdraw-error")).toHaveText(WITHDRAW_ERROR_MESSAGES.amount_changed, { timeout: 30_000 })
      await expect(confirmNotice).toHaveAttribute("data-reason", "above_maximum")
      // XP-N15 (AC-415, qa #894 N2): error คู่กับ notice ใน dialog ที่ 375 — "ตรวจสอบ" อยู่บรรทัดเดียว
      await expectWordOnOneLine(dialog.getByTestId("affiliate-withdraw-error"), CHECK_WORD, "ตรวจสอบ")
      // XP-N14 กฎ 37f: notice ใน dialog บอกเพดานของบัญชีธนาคาร (ข้อความเดียวกับการ์ด)
      await expect(confirmNotice).toContainText(formatMoney("700000", "thb"))
      await expect(confirmNotice).toHaveText(THAI)
      await expect(dialog.getByTestId("affiliate-withdraw-confirm-amount")).toHaveText("฿2,000,530")
      await expect(dialog.getByTestId("affiliate-withdraw-confirm-net")).toHaveCount(0)
      // AC-407 (XP-N10 กฎ 33(b)(c)): ไม่แสดงปลายทางเมื่อถอนไม่ได้ และ notice สีเดียวกับ error (เทียบ description กับ description)
      await expect(dialog.getByTestId("affiliate-withdraw-destination")).toHaveCount(0)
      const descColor = (testId: string) =>
        dialog.getByTestId(testId).locator("[data-slot=alert-description]").evaluate((el) => getComputedStyle(el).color)
      expect(await descColor("affiliate-withdraw-confirm-notice")).toBe(await descColor("affiliate-withdraw-error"))
      await expect(submit).toBeDisabled()
      expect(actions).toHaveLength(1)
      await noHorizontalOverflow(page)
      await animationsDone(page)
      await evidence("01-confirm-notice-above-maximum-375")
    })

    await step("คลิกปุ่มยืนยันที่ disabled → ไม่มีคำขอถอนเพิ่ม; ยกเลิกปิด dialog ได้", async () => {
      await submit.click({ force: true })
      await page.waitForTimeout(500)
      expect(actions).toHaveLength(1)
      await dialog.getByTestId("affiliate-withdraw-cancel").click()
      await expect(dialog).toBeHidden()
      await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "above_maximum")
      await expect(page.getByTestId("affiliate-payout-row")).toHaveCount(0)
    })
  })
})

/** XP-N20: อัตราหักภาษีเดิม (คืนค่าหลัง test — ค่า global ของร้าน) */
const whtRateBefore = () =>
  db(async (c) => {
    const { rows } = await c.query(
      `select withdrawal_wht_rate::text, raw_withdrawal_wht_rate from affiliate_setting where scope = 'global' and deleted_at is null`
    )
    return rows[0] as { withdrawal_wht_rate: string | null; raw_withdrawal_wht_rate: unknown } | undefined
  })

const restoreWhtRate = (before: Awaited<ReturnType<typeof whtRateBefore>>) =>
  db((c) =>
    c.query(
      `update affiliate_setting set withdrawal_wht_rate = $1::numeric, raw_withdrawal_wht_rate = $2, updated_at = now()
         where scope = 'global' and deleted_at is null`,
      [before?.withdrawal_wht_rate ?? null, before?.raw_withdrawal_wht_rate == null ? null : JSON.stringify(before.raw_withdrawal_wht_rate)]
    )
  )

// XP-N20 (spec 12 กฎ 43f, AC-440): การ์ดและ dialog มีแถว "ภาษีหัก ณ ที่จ่าย 3%" ระหว่างยอดถอนกับค่าธรรมเนียม — ยอดภาษี/ยอดสุทธิจาก API
// (ยอด ฿1,000 อัตรา 3% → ภาษี ฿30, ค่าธรรมเนียม ฿15 → สุทธิ ฿955 ตาม GET /affiliate/me/withdrawable — storefront ไม่คำนวณ)
test("AC-440: ฿1,000 อัตรา 3% ค่าธรรมเนียม 15 → การ์ด/dialog มีแถวภาษี 3% ฿30 และยอดสุทธิ ฿955 → ยืนยันส่ง expected_wht_amount", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const before = await whtRateBefore()
  await ok(
    await request.post(`${BACKEND_URL}/admin/affiliate/settings`, {
      headers: admin,
      data: { withdrawal_fee: "15", withdrawal_wht_rate: "3" },
    }),
    "ตั้งค่าธรรมเนียมและอัตราหักภาษี"
  )
  try {
    const programId = await createProgram(request, admin)
    const ann = await affiliateWithBalance(request, admin, programId, ["1000"])
    const card = page.getByTestId("affiliate-withdraw-card")
    const dialog = page.getByTestId("affiliate-withdraw-confirm")

    await step("การ์ด (375): ยอด ฿1,000 → แถวภาษี 3% ฿30 → ค่าธรรมเนียม ฿15 → ยอดเข้าบัญชี ฿955", async () => {
      await login(page, ann)
      await page.goto(`/${CC}/affiliate/payouts`)
      const wht = card.getByTestId("affiliate-withdraw-wht")
      await expect(wht).toContainText("3%")
      await expect(wht.getByTestId("affiliate-withdraw-wht-amount")).toHaveText("฿30")
      await expect(wht).toHaveText(THAI)
      await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿1,000")
      await expect(card.getByTestId("affiliate-withdraw-fee")).toHaveText("฿15")
      await expect(card.getByTestId("affiliate-withdraw-net")).toHaveText("฿955")
      const order = await card.evaluate((el) =>
        Array.from(el.querySelectorAll("[data-testid]"))
          .map((n) => n.getAttribute("data-testid")!)
          .filter((id) => /^affiliate-withdraw-(amount|wht|fee|net)$/.test(id))
      )
      expect(order).toEqual(["affiliate-withdraw-amount", "affiliate-withdraw-wht", "affiliate-withdraw-fee", "affiliate-withdraw-net"])
      await noHorizontalOverflow(page)
      await evidence("10-withdraw-card-wht-375")
    })

    await step("dialog ยืนยัน: แถวภาษี 3% ฿30 และยอดเข้าบัญชี ฿955 → ยืนยัน → ส่ง expected_wht_amount \"30\" ครั้งเดียว", async () => {
      const actions: string[] = []
      page.on("request", (req) => {
        if (isWithdrawAction(req)) actions.push(req.postData() ?? "")
      })
      await card.getByTestId("affiliate-withdraw-button").click()
      await expect(dialog).toBeVisible()
      const wht = dialog.getByTestId("affiliate-withdraw-confirm-wht")
      await expect(wht).toContainText("3%")
      await expect(wht).toContainText("฿30")
      await expect(dialog.getByTestId("affiliate-withdraw-confirm-net")).toHaveText("฿955")
      await noHorizontalOverflow(page)
      await animationsDone(page)
      await evidence("11-withdraw-confirm-wht-375")
      await dialog.getByTestId("affiliate-withdraw-submit").click()
      await expect(dialog).toBeHidden({ timeout: 30_000 })
      expect(actions).toHaveLength(1)
      expect(JSON.parse(actions[0])).toEqual([{ expected_amount: "1000", expected_fee: "15", expected_wht_amount: "30" }])
      await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "in_progress")
    })

    await step("แถว payout ใหม่ (review #943): ภาษี ฿30 · ค่าธรรมเนียม ฿15 · เข้าบัญชี ฿955 — บวกลบตรงตามสูตร 1000 − 1000×3% − 15", async () => {
      const [amount, rate, fee] = [1000, 3, 15]
      const wht = Math.floor(amount * rate) / 100
      const row = page.getByTestId("affiliate-payout-row")
      await expect(row).toHaveCount(1)
      await expect(row.getByTestId("affiliate-payout-wht")).toHaveText(`฿${wht}`)
      await expect(row.getByTestId("affiliate-payout-fee")).toHaveText(`฿${fee}`)
      await expect(row.getByTestId("affiliate-payout-net")).toHaveText(`฿${amount - wht - fee}`)
      await expect(row).toContainText(/ภาษี\u2060?หัก ณ ที่\u2060?จ่าย/)
      await noHorizontalOverflow(page)
      await evidence("13-payout-row-wht-375")
    })

    // XP-N26 (AC-455) + XP-N30 (AC-460 — 320): ข้อมูลเดิมของไฟล์ — แถว xendit ที่มีภาษี + ค่าธรรมเนียม ที่ 320, 375 และ 1280
    for (const width of [320, 375, 1280]) {
      await step(`AC-455/AC-460 (${width}): ยอดภาษี/ค่าธรรมเนียม/เข้าบัญชี อยู่บรรทัดเดียวกับคำสุดท้ายของป้ายหน้าตัวมัน`, () => expectPayoutPairsOnOneLine(page, width))
      await step(`AC-466–AC-468 (${width}): คอลัมน์ที่แสดง ระยะห่าง กรอบเนื้อหา งวดไม่ตัดกลางวันที่ ตัวคั่นติดยอด`, () => expectPayoutTableLayout(page, width))
      await step(`AC-472 (${width}): td มี padding แนวตั้ง + ชิดบน ป้ายสถานะตรงบรรทัดแรกของยอด`, () => expectPayoutRowsAligned(page, width))
    }
  } finally {
    await restoreWhtRate(before)
  }
})

// XP-N26 (AC-455): ข้อมูลที่ qa XP-N20 พบ nit N2 — ยอดมีทศนิยม (฿999.99 อัตรา 2.75% → ภาษี ฿27.49, ค่าธรรมเนียม ฿15, เข้าบัญชี ฿957.50)
// ทำให้คอลัมน์ยอดที่ 375 แคบกว่าคู่ "ภาษีหัก ณ ที่จ่าย ฿27.49" → เดิมยอดตกไปบรรทัดถัดจากป้าย; ขอถอนผ่าน API (ไม่ใช่ flow ที่ทดสอบ)
// XP-N30 (AC-460): + ยอดหลักแสน (ที่ 320 qa XP-N26 วัดขอบขวาตารางได้ x=333 — `docs/evidence/affiliate-xendit/XP-N26/REPORT.md`) — สองชุดของ AC-455 ไม่ล้นที่ 320 แม้มี nowrap
// ชุดนี้จึงเป็นชุดที่ทำให้ข้อ (1) "ไม่มี scroll แนวนอนที่ 320" ล้มบนโค้ดก่อนแก้
const PAYOUT_ROW_CASES = [
  { title: "AC-455/AC-460: แถว payout ยอดมีทศนิยม (฿999.99 อัตรา 2.75%)", amount: "999.99", wht: "฿27.49", net: "฿957.50" },
  { title: "AC-460: แถว payout ยอดหลักแสน (฿123,456.78 อัตรา 2.75%)", amount: "123456.78", wht: "฿3,395.06", net: "฿120,046.72" },
] as const

for (const c of PAYOUT_ROW_CASES) {
  test(`${c.title} → ป้าย/ยอดแต่ละคู่ไม่แยกบรรทัดที่ 320, 375 และ 1280`, async ({ page, request, step }) => {
    const admin = await adminHeaders(request)
    const before = await whtRateBefore()
    await setWithdrawalSettings(request, admin, { withdrawal_fee: "15", withdrawal_wht_rate: "2.75" })
    try {
      const programId = await createProgram(request, admin)
      const ann = await affiliateWithBalance(request, admin, programId, [c.amount])

      await step(`ขอถอน ฿${c.amount} ผ่าน API → แถว payout: ภาษี ${c.wht} · ค่าธรรมเนียม ฿15 · เข้าบัญชี ${c.net}`, async () => {
        const { token } = await ok(
          await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, { data: { email: ann.email, password: ann.password } }),
          "affiliate login"
        )
        const headers = { authorization: `Bearer ${token}` }
        const quote = await ok(await request.get(`${BACKEND_URL}/affiliate/me/withdrawable`, { headers }), "ยอดถอนได้")
        await ok(
          await request.post(`${BACKEND_URL}/affiliate/me/withdrawals`, {
            headers,
            data: { expected_amount: quote.amount, expected_fee: quote.fee, expected_wht_amount: quote.wht_amount },
          }),
          "ขอถอน"
        )
        await login(page, ann)
        await page.goto(`/${CC}/affiliate/payouts`)
        const row = page.getByTestId("affiliate-payout-row")
        await expect(row).toHaveCount(1)
        await expect(row.getByTestId("affiliate-payout-wht")).toHaveText(c.wht)
        await expect(row.getByTestId("affiliate-payout-fee")).toHaveText("฿15")
        await expect(row.getByTestId("affiliate-payout-net")).toHaveText(c.net)
      })

      for (const width of [320, 375, 1280]) {
        await step(`AC-455/AC-460 (${width}): ยอดภาษี/ค่าธรรมเนียม/เข้าบัญชี อยู่บรรทัดเดียวกับคำสุดท้ายของป้ายหน้าตัวมัน`, () => expectPayoutPairsOnOneLine(page, width))
        await step(`AC-466–AC-468 (${width}): คอลัมน์ที่แสดง ระยะห่าง กรอบเนื้อหา งวดไม่ตัดกลางวันที่ ตัวคั่นติดยอด`, () => expectPayoutTableLayout(page, width))
        await step(`AC-472 (${width}): td มี padding แนวตั้ง + ชิดบน ป้ายสถานะตรงบรรทัดแรกของยอด`, () => expectPayoutRowsAligned(page, width))
      }
    } finally {
      await restoreWhtRate(before)
    }
  })
}

// XP-N34 (spec 12 AC-472, AC-473): ชุด "หลายสถานะ" ของ affiliate เดียว — แถว failed INVALID_DESTINATION (approve + Xendit จำลอง ทางเดียวกับ AC-388)
// แล้วขอถอนใหม่ (กฎ 2: failed คืนยอดให้ถอนใหม่ได้) เป็นแถว requested; ขอถอนผ่าน API (ไม่ใช่ flow ที่ทดสอบ)
test.describe("XP-N34 ตารางรายการจ่ายหลายสถานะ", () => {
  test.use({ evidenceTarget: { feature: "affiliate-xendit", taskId: "XP-N34" } })

  test("AC-472/AC-473: แถว failed + requested → td ชิดบนมี padding แนวตั้ง, คอลัมน์สถานะไม่กว้างเกินป้าย, เหตุผลตัดบรรทัดในคอลัมน์ ที่ 320, 375 และ 1280", async ({
    page,
    request,
    step,
  }) => {
    test.setTimeout(120_000)
    const admin = await adminHeaders(request)
    await setFee(request, admin)
    const programId = await createProgram(request, admin)
    const dana = await affiliateWithBalance(request, admin, programId, ["530"])
    const row = page.getByTestId("affiliate-payout-row")

    await step("ขอถอนผ่าน API → approve + Xendit จำลอง FAILED/INVALID_DESTINATION → ขอถอนใหม่ → แถว requested + failed", async () => {
      const { token } = await ok(
        await request.post(`${BACKEND_URL}/auth/affiliate/emailpass`, { data: { email: dana.email, password: dana.password } }),
        "affiliate login"
      )
      const headers = { authorization: `Bearer ${token}` }
      const withdraw = async () => {
        const quote = await ok(await request.get(`${BACKEND_URL}/affiliate/me/withdrawable`, { headers }), "ยอดถอนได้")
        await ok(
          await request.post(`${BACKEND_URL}/affiliate/me/withdrawals`, {
            headers,
            data: { expected_amount: quote.amount, expected_fee: quote.fee, expected_wht_amount: quote.wht_amount },
          }),
          "ขอถอน"
        )
      }
      await withdraw()
      const payoutId = await latestPayoutId(dana.id)
      expect(payoutId, "มี payout xendit ของ Dana").toBeTruthy()
      await approve(request, admin, payoutId!)
      await settleXenditPayout(payoutId!, "FAILED", "INVALID_DESTINATION")
      await withdraw()
      await login(page, dana)
      await page.goto(`/${CC}/affiliate/payouts`)
      await expect(row).toHaveCount(2)
      await expect(row.getByTestId("affiliate-payout-status")).toHaveText(["รอแอดมินอนุมัติ", "โอนไม่สำเร็จ"])
      await expect.poll(() => readableText(row.getByTestId("affiliate-payout-failure"))).toContain("ข้อมูลบัญชีไม่ถูกต้อง")
    })

    for (const width of [320, 375, 1280]) {
      await step(`AC-472 (${width}): td มี padding แนวตั้ง + ชิดบน ป้ายสถานะตรงบรรทัดแรกของยอด`, () => expectPayoutRowsAligned(page, width))
      await step(`AC-473 (${width}): คอลัมน์สถานะไม่กว้างเกินป้าย เหตุผลตัดบรรทัดในคอลัมน์ หน้าไม่ล้น`, () => expectStatusColumnFits(page, width))
      if (width < 640) {
        await step(`AC-520 (${width}): เหตุผลโอนไม่สำเร็จไม่ตัดกลางคำ ("ถูกต้อง", "ติดต่อร้าน" บรรทัดเดียว)`, () =>
          expectFailurePhrasesOnOneLine(row.getByTestId("affiliate-payout-failure"), width)
        )
      }
    }
  })
})

// XP-N20 (owner 2026-12-21, กฎ 43c/43f): ยอด ฿500 (ถึงขั้นต่ำ) อัตรา 35% (ภาษี ฿175) ค่าธรรมเนียม ฿400 → สุทธิ ≤ 0 → API คืน net_amount null
// → การ์ดไม่แสดงยอดติดลบ ไม่มีปุ่มถอน และมีเหตุผลไทย (testid แยก)
test("AC-440: ยอดถึงขั้นต่ำแต่ภาษี + ค่าธรรมเนียม ≥ ยอด → การ์ดมีเหตุผลไม่เหลือยอดให้โอน ไม่มีปุ่มถอน ไม่มียอดติดลบ", async ({
  page,
  request,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const admin = await adminHeaders(request)
  const before = await whtRateBefore()
  await ok(
    await request.post(`${BACKEND_URL}/admin/affiliate/settings`, {
      headers: admin,
      data: { withdrawal_fee: "400", withdrawal_wht_rate: "35" },
    }),
    "ตั้งค่าธรรมเนียม 400 และอัตรา 35"
  )
  try {
    const programId = await createProgram(request, admin)
    const ann = await affiliateWithBalance(request, admin, programId, ["500"])
    const card = page.getByTestId("affiliate-withdraw-card")

    await step("การ์ด (375): notice no_net ข้อความไทย, ไม่มีปุ่มถอน, แสดงเฉพาะยอด ฿500", async () => {
      await login(page, ann)
      await page.goto(`/${CC}/affiliate/payouts`)
      await expect(card.getByTestId("affiliate-withdraw-notice")).toHaveAttribute("data-reason", "no_net")
      await expect(card.getByTestId("affiliate-withdraw-no-net")).toHaveText(NO_NET_MESSAGE)
      await expect(card.getByTestId("affiliate-withdraw-button")).toHaveCount(0)
      await expect(card.getByTestId("affiliate-withdraw-amount")).toHaveText("฿500")
      for (const id of ["affiliate-withdraw-wht", "affiliate-withdraw-fee", "affiliate-withdraw-net"]) {
        await expect(card.getByTestId(id)).toHaveCount(0)
      }
      expect(await card.textContent()).not.toMatch(/-฿|฿-|–/)
      await noHorizontalOverflow(page)
      await evidence("12-withdraw-no-net-375")
    })
  } finally {
    await restoreWhtRate(before)
  }
})
