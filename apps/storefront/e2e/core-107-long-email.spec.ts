import crypto from "node:crypto"

import type { Page } from "@playwright/test"

import { BACKEND_URL, expect, test } from "./support/fixtures"
import {
  STOREFRONT_COUNTRY as CC,
  adminHeaders,
  cartReadyForPayment,
  completeCart,
  createCustomer,
  ok,
  publishableKey,
  signInAs,
} from "./support/medusa"

// CORE-107 (spec 01 กฎข้อ 168, AC-238): อีเมลยาวไม่มีช่องว่าง
// (ก) หน้า order: "ข้อมูลติดต่อ" ไม่ทับ "วิธีจัดส่ง", หน้าไม่ล้นแนวนอน, order-email อยู่ในความกว้างของ container (390/375)
// (ข) checkout ขั้น review ที่ 1024: โดเมน "example.com" ไม่ถูกตัดกลางคำ (เดิม "…@example.c / om") และข้อความเท่าเดิมตรงตัว
// อีเมลสร้างใน test เอง (ไม่ใช้อีเมลจาก secret — กฎ 30d4 spec 07)
test.use({ evidenceTarget: { feature: "r56", taskId: "CORE-107" } })

const PHONES = [
  { width: 390, height: 844 },
  { width: 375, height: 812 },
]
const TABLET = { width: 1024, height: 768 }
const DOMAIN = "example.com"

/**
 * ≥ 50 ตัวอักษรก่อน "@" ไม่มีช่องว่าง/ขีด/จุด (ไม่มีจุดตัดบรรทัดตามปกติ) + @example.com
 * ความยาวคงที่ 60 (ตัวเลข 19 หลักของฟอนต์เป็น tabular) → ตำแหน่งตัดบรรทัดคงที่ทุก run: ที่ 1024 develop ตัดกลางโดเมน
 */
const LOCAL_LENGTH = 60
function longEmail() {
  const unique = `${Date.now()}${String(crypto.randomInt(1e6)).padStart(6, "0")}`
  const filler = "averyverylongcustomeremailaddresswithoutspacesorhyphens"
  const local = `core107${filler}`.slice(0, LOCAL_LENGTH - unique.length) + unique
  expect(local.length, "ส่วนก่อน @ ยาวคงที่").toBe(LOCAL_LENGTH)
  return `${local}@${DOMAIN}`
}

type Box = { x: number; y: number; width: number; height: number }

function intersectionArea(a: Box, b: Box): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? w * h : 0
}

/** ขอบเขตจริงของข้อความ (Range) ใน element ทุกบรรทัด เทียบกับกล่องของ container */
async function textInside(page: Page, testId: string, containerSelector: string) {
  return page.getByTestId(testId).evaluate((el, selector) => {
    const container = el.closest(selector)!.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(el)
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0)
    return {
      text: el.textContent,
      outside: rects.filter((r) => r.left < container.left - 0.5 || r.right > container.right + 0.5).length,
      lines: rects.length,
    }
  }, containerSelector)
}

/** บรรทัด (top ที่ต่างกัน) ที่ช่วงข้อความ `needle` ใน element กินพื้นที่ — Range ข้าม text node ได้ (<wbr> แยก node) */
async function linesOf(page: Page, testId: string, needle: string) {
  return page.getByTestId(testId).evaluate((el, search) => {
    const nodes: Text[] = []
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text)
    const full = nodes.map((n) => n.data).join("")
    const start = full.indexOf(search)
    if (start < 0) return { found: false, lines: 0, text: el.textContent }
    const locate = (offset: number) => {
      for (const node of nodes) {
        if (offset <= node.data.length) return { node, offset }
        offset -= node.data.length
      }
      throw new Error("offset เกินข้อความ")
    }
    const a = locate(start)
    const b = locate(start + search.length)
    const range = document.createRange()
    range.setStart(a.node, a.offset)
    range.setEnd(b.node, b.offset)
    const tops = new Set(
      Array.from(range.getClientRects())
        .filter((r) => r.width > 0)
        .map((r) => Math.round(r.top))
    )
    return { found: true, lines: tops.size, text: el.textContent }
  }, needle)
}

test("AC-238 (ก): หน้า order-completed ที่ 390/375 — ข้อมูลติดต่อไม่ทับวิธีจัดส่ง ไม่ล้นแนวนอน order-email อยู่ใน container", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const email = longEmail()
  const customer = await createCustomer(request, pk, email)
  await signInAs(context, baseURL!, customer)
  const { id } = await completeCart(request, pk, customer, await cartReadyForPayment(request, pk, customer))

  for (const viewport of PHONES) {
    await step(`${viewport.width}px: หน้า order confirmed`, async () => {
      await page.setViewportSize(viewport)
      await page.goto(`/${CC}/order/${id}/confirmed`)
      const contact = page.getByTestId("shipping-contact-summary")
      const method = page.getByTestId("shipping-method-summary")
      await expect(contact).toBeVisible()
      await expect(method).toBeVisible()
      await page.evaluate(() => document.fonts.ready)

      const [c, m] = [(await contact.boundingBox())!, (await method.boundingBox())!]
      expect(intersectionArea(c, m), "contact ∩ method").toBe(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "scrollWidth ≤ viewport").toBeLessThanOrEqual(
        viewport.width
      )

      const orderEmail = await textInside(page, "order-email", "p")
      expect(orderEmail.text, "order-email ข้อความเท่าเดิม").toBe(email)
      expect(orderEmail.outside, "order-email บรรทัดที่ล้น container").toBe(0)
      expect(orderEmail.lines, "order-email ตัดบรรทัด").toBeGreaterThan(1)

      const contactEmail = await textInside(page, "shipping-contact-summary", '[data-testid="shipping-contact-summary"]')
      expect(contactEmail.outside, "อีเมลในข้อมูลติดต่อล้นคอลัมน์").toBe(0)
      expect(contactEmail.text, "ข้อมูลติดต่อมีอีเมลเดิมตรงตัว").toContain(email)
      if (viewport.width === 390) {
        await page.getByTestId("shipping-method-summary").scrollIntoViewIfNeeded()
        await evidence("01-order-confirmed-390")
      }
    })
  }

  await step("390px: หน้ารายละเอียด order ใน account (component เดียวกัน)", async () => {
    await page.setViewportSize(PHONES[0])
    await page.goto(`/${CC}/account/orders/details/${id}`)
    const contact = page.getByTestId("shipping-contact-summary")
    await expect(contact).toBeVisible()
    const [c, m] = [(await contact.boundingBox())!, (await page.getByTestId("shipping-method-summary").boundingBox())!]
    expect(intersectionArea(c, m), "contact ∩ method").toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), "scrollWidth ≤ viewport").toBeLessThanOrEqual(
      PHONES[0].width
    )
    expect((await textInside(page, "order-email", "p")).outside, "order-email ล้น container").toBe(0)
  })
})

test("AC-238 (ข): checkout ขั้น review ที่ 1024 — โดเมน example.com ในข้อมูลติดต่ออยู่บรรทัดเดียว ข้อความเท่าเดิม", async ({
  page,
  context,
  request,
  baseURL,
  step,
  evidence,
}) => {
  test.setTimeout(120_000)
  const pk = await publishableKey(request, await adminHeaders(request))
  const email = longEmail()
  const customer = await createCustomer(request, pk, email)
  await signInAs(context, baseURL!, customer)
  const cartId = await cartReadyForPayment(request, pk, customer)
  const headers = { authorization: `Bearer ${customer.token}`, "x-publishable-api-key": pk }
  const { payment_collection } = await ok(
    await request.post(`${BACKEND_URL}/store/payment-collections`, { headers, data: { cart_id: cartId } }),
    "payment collection"
  )
  await ok(
    await request.post(`${BACKEND_URL}/store/payment-collections/${payment_collection.id}/payment-sessions`, {
      headers,
      data: { provider_id: "pp_system_default" },
    }),
    "payment session"
  )
  await context.addCookies([{ name: "_medusa_cart_id", value: cartId, url: baseURL! }])

  await step("1024px: ขั้น review — example.com บรรทัดเดียว", async () => {
    await page.setViewportSize(TABLET)
    await page.goto(`/${CC}/checkout?step=review`)
    await expect(page.getByTestId("submit-order-button")).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId("shipping-contact-email")).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    const result = await linesOf(page, "shipping-contact-email", DOMAIN)
    expect(result.text, "textContent เท่ากับอีเมลเดิม").toBe(email)
    expect(result.found, "พบช่วง example.com").toBe(true)
    expect(result.lines, "example.com ไม่ถูกตัดกลางคำ (บรรทัดเดียว)").toBe(1)
    await page.getByTestId("addresses-section").scrollIntoViewIfNeeded()
    await evidence("02-checkout-review-1024")
  })

  await step("1024px: ส่วนก่อน @ ยาว 50–70 ตัว (โครงสร้าง DOM เดิมของ component) — example.com บรรทัดเดียวทุกความยาว", async () => {
    // เปลี่ยนเฉพาะข้อความส่วนก่อน "@" ใน text node เดิม (ไม่แตะ <wbr>/span ของ component) แล้ววัดช่วง example.com
    const split = await page.getByTestId("shipping-contact-email").evaluate((el, search) => {
      const textNodes = () => {
        const nodes: Text[] = []
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text)
        return nodes
      }
      const holder = textNodes().find((n) => n.data.includes("@"))!
      const original = holder.data
      const tail = original.slice(original.indexOf("@"))
      const bad: number[] = []
      for (let len = 50; len <= 70; len++) {
        holder.data = "c".repeat(len - 13) + "1796165136249" + tail
        const nodes = textNodes()
        const full = nodes.map((n) => n.data).join("")
        let start = full.indexOf(search)
        let end = start + search.length
        const range = document.createRange()
        for (const node of nodes) {
          if (start >= 0 && start <= node.data.length) {
            range.setStart(node, start)
            start = -1
          } else if (start >= 0) start -= node.data.length
          if (end <= node.data.length) {
            range.setEnd(node, end)
            break
          }
          end -= node.data.length
        }
        const tops = new Set(
          Array.from(range.getClientRects())
            .filter((r) => r.width > 0)
            .map((r) => Math.round(r.top))
        )
        if (tops.size !== 1) bad.push(len)
      }
      holder.data = original
      return bad
    }, DOMAIN)
    expect(split, "ความยาวส่วนก่อน @ ที่ example.com ถูกตัดเป็นสองบรรทัด").toEqual([])
  })
})
