import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { stripeApi } from "./support/stripe-api"

// E2E-SEC-1: playwright.config.ts ตั้ง trace: "on" และ CI อัปโหลด trace เป็น artifact (repo public) — request/page/context ของ
// Playwright บันทึก header ลง trace/call log → Stripe secret key ต้องไม่ผ่าน Playwright เลย ทุก call ไป Stripe ใช้ `stripeApi`
// (Node global fetch) ใน e2e/support/stripe-api.ts ที่เดียว และ error ของ helper มีแค่ method/path/status/body
const E2E = __dirname
const HELPER = path.join("support", "stripe-api.ts")
const SELF = path.basename(__filename)

function e2eSources(dir = E2E): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return e2eSources(full)
    return /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [path.relative(E2E, full)] : []
  })
}

test("ไม่มีไฟล์ใน e2e/** (ยกเว้น helper) อ่าน Stripe secret หรือเรียก api.stripe.com เอง", () => {
  const offenders = e2eSources()
    .filter((file) => file !== HELPER && file !== SELF)
    .filter((file) =>
      /\bSTRIPE_SECRET\b|process\.env\.STRIPE_API_KEY|api\.stripe\.com|Bearer \$\{STRIPE|STRIPE_WEBHOOK_SECRET|whsec_/.test(
        fs.readFileSync(path.join(E2E, file), "utf8")
      )
    )
  expect(offenders).toEqual([])
})

test("helper เรียก Stripe ด้วย fetch ของ Node ไม่ใช้ request/page/context ของ Playwright", () => {
  const source = fs.readFileSync(path.join(E2E, HELPER), "utf8")
  expect(source).toContain("await fetch(")
  expect(source).not.toMatch(/@playwright\/test|APIRequestContext|request\.(get|post|fetch)\(/)
})

test.describe("stripeApi", () => {
  // key ปลอม ประกอบตอนรัน (ไม่ให้ secret scanner เข้าใจผิดว่าเป็น key จริง)
  const KEY = ["sk", "test", "E2ESEC1fakeKey"].join("_")
  const realFetch = globalThis.fetch
  const realKey = process.env.STRIPE_API_KEY
  let calls: { url: string; init: RequestInit }[]

  test.beforeEach(() => {
    calls = []
    process.env.STRIPE_API_KEY = KEY
  })
  test.afterEach(() => {
    globalThis.fetch = realFetch
    if (realKey === undefined) delete process.env.STRIPE_API_KEY
    else process.env.STRIPE_API_KEY = realKey
  })

  const stubFetch = (status: number, body: unknown) => {
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return new Response(JSON.stringify(body), { status })
    }) as typeof fetch
  }

  test("ส่ง key ทาง header ไป api.stripe.com และ form แบบ urlencoded แล้วคืน JSON", async () => {
    stubFetch(200, { id: "pi_1", status: "succeeded" })
    const result = await stripeApi<{ status: string }>("POST", "/v1/payment_intents/pi_1/confirm", {
      payment_method: "pm_card_visa",
    })
    expect(result.status).toBe("succeeded")
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe("https://api.stripe.com/v1/payment_intents/pi_1/confirm")
    expect(calls[0].init.method).toBe("POST")
    const headers = new Headers(calls[0].init.headers)
    expect(headers.get("authorization")).toBe(`Bearer ${KEY}`)
    expect(headers.get("content-type")).toBe("application/x-www-form-urlencoded")
    expect(String(calls[0].init.body)).toBe("payment_method=pm_card_visa")
  })

  test("status ไม่ใช่ 2xx → Error มี method/path/status/body แต่ไม่มี key (รวมที่ Stripe echo กลับมา)", async () => {
    stubFetch(401, { error: { message: `Invalid API Key provided: ${KEY}`, type: "invalid_request_error" } })
    const error = await stripeApi("GET", "/v1/refunds?payment_intent=pi_1").catch((e: unknown) => e)
    expect(error).toBeInstanceOf(Error)
    const message = (error as Error).message
    expect(message).toContain("GET /v1/refunds?payment_intent=pi_1")
    expect(message).toContain("401")
    expect(message).toContain("invalid_request_error")
    expect(message).not.toContain(KEY)
    expect(message).not.toMatch(/sk_(test|live)_[A-Za-z0-9]/)
    expect(message.toLowerCase()).not.toContain("authorization")
    expect(message).not.toContain("Bearer")
  })

  test("key ไม่ใช่ sk_test_ → ไม่เรียก Stripe และ error ไม่มีค่า key", async () => {
    stubFetch(200, {})
    process.env.STRIPE_API_KEY = ["sk", "live", "E2ESEC1notAllowed"].join("_")
    const error = await stripeApi("GET", "/v1/payment_intents/pi_1").catch((e: unknown) => e)
    expect((error as Error).message).not.toContain("E2ESEC1notAllowed")
    expect(calls).toHaveLength(0)
  })
})
