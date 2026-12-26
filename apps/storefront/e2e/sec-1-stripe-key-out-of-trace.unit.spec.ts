import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { stripeApi } from "./support/stripe-api"

// SEC-1: playwright.config.ts เก็บ trace ของ test ที่ล้ม (retain-on-failure — ADR-037) และ CI อัปโหลด trace เป็น artifact (repo public) — request/page/context ของ
// Playwright บันทึก header ลง trace/call log → Stripe secret key ต้องไม่ผ่าน Playwright เลย ทุก call ไป Stripe ใช้ `stripeApi`
// (Node global fetch) ใน e2e/support/stripe-api.ts ที่เดียว และ error ของ helper มีแค่ method/path/status/body
const E2E = __dirname
const HELPER = path.join("support", "stripe-api.ts")
const SELF = path.basename(__filename)
// stripe-env.ts ตรวจรูปแบบ key ที่ผู้เรียกส่งมา (ไม่อ่าน env/ไม่เรียก Stripe) — ใช้ชื่อ env เป็นข้อความ error ได้
const VALIDATOR = path.join("support", "stripe-env.ts")

function e2eSources(dir = E2E): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return e2eSources(full)
    return /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [path.relative(E2E, full)] : []
  })
}

/** source นี้อ่าน Stripe secret / เรียก Stripe API เอง (นอก helper) หรือไม่ */
function leaksStripeSecret(source: string): boolean {
  if (/\bSTRIPE_SECRET\b|process\.env\.STRIPE_API_KEY|api\.stripe\.com|Bearer \$\{STRIPE|STRIPE_WEBHOOK_SECRET|whsec_/.test(source)) {
    return true
  }
  // ชื่อ env ของ secret ในฐานะ key (bracket access, env("..."), property, destructure) — ข้อความ skip ที่มีคำนี้กลางประโยคไม่นับ
  if (/["'`]STRIPE(?:_TEST)?_API_KEY["'`]|\.STRIPE(?:_TEST)?_API_KEY\b|[{,]\s*STRIPE(?:_TEST)?_API_KEY\s*[:,}]/.test(source)) {
    return true
  }
  // host ที่ต่อ string/template/join เอง: ตัด quote, +, ช่องว่าง และ ${...} แล้วหา "api" ติดกับ "stripe"
  // (regex ของ page.route เช่น /api\.stripe\.com/ มี backslash คั่น = request ของ browser ด้วย publishable key ไม่นับ)
  const joined = source.replace(/\$\{[^}]*\}|["'`+\s]/g, "")
  return /api[^\w\\]{1,3}stripe/.test(joined)
}

test("ไม่มีไฟล์ใน e2e/** (ยกเว้น helper) อ่าน Stripe secret หรือเรียก api.stripe.com เอง", () => {
  const offenders = e2eSources()
    .filter((file) => file !== HELPER && file !== SELF)
    .filter((file) => file !== VALIDATOR || /process\.env|fetch\(|request\./.test(fs.readFileSync(path.join(E2E, file), "utf8")))
    .filter((file) => leaksStripeSecret(fs.readFileSync(path.join(E2E, file), "utf8")))
  expect(offenders).toEqual([])
})

test("guard จับวิธีหลบ: env แบบ bracket/destructure/accessor และ host ที่ต่อ string เอง", () => {
  const evasions = [
    'const key = process.env["STRIPE_API_KEY"]',
    "const key = process.env['STRIPE_TEST_API_KEY']",
    'const key = env("STRIPE_API_KEY")',
    "const { STRIPE_API_KEY: key } = process.env",
    'await request.get("https://api." + "stripe.com/v1/refunds")',
    "await request.get(`https://api.${host}stripe.com/v1/refunds`)",
    'await request.get(["https://api", "stripe", "com"].join("."))',
  ]
  for (const source of evasions) expect(leaksStripeSecret(source), source).toBe(true)
  // ข้อความ skip, route ของ browser (publishable key) และ iframe ของ Stripe.js ไม่ใช่การรั่ว
  const allowed = [
    'test.skip(!HAS_STRIPE_SECRET, "ต้องตั้ง STRIPE_API_KEY (sk_test_)")',
    'test.skip(!HAS_STRIPE_UI, "ต้องตั้ง NEXT_PUBLIC_STRIPE_KEY (pk_test_) คู่กับ STRIPE_API_KEY — Stripe Elements")',
    "await page.route(/api\\.stripe\\.com\\/v1\\/payment_intents\\/[^/]+\\/confirm/, handler)",
    'frame.url().startsWith("https://js.stripe.com/")',
  ]
  for (const source of allowed) expect(leaksStripeSecret(source), source).toBe(false)
})

test("helper export แค่ stripeApi กับ stripeEnvMode (ไม่มี export ที่คืน key)", () => {
  const source = fs.readFileSync(path.join(E2E, HELPER), "utf8")
  const names = Array.from(source.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)/gm), (m) => m[1])
  expect(names.sort()).toEqual(["stripeApi", "stripeEnvMode"])
  expect(source).not.toMatch(/^export\s+(?:\{|\*|default\b|type\b|interface\b)/m)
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

  test("ส่ง AbortSignal (timeout) ให้ fetch — Stripe ค้างไม่รอจนหมดเวลาของ test", async () => {
    stubFetch(200, {})
    await stripeApi("GET", "/v1/payment_intents/pi_1")
    expect(calls[0].init.signal).toBeInstanceOf(AbortSignal)
  })

  test("GET พร้อม form → throw ชัดเจนโดยไม่เรียก Stripe", async () => {
    stubFetch(200, {})
    const error = await stripeApi("GET", "/v1/payment_intents/pi_1", { expand: "x" }).catch((e: unknown) => e)
    expect((error as Error).message).toContain("GET /v1/payment_intents/pi_1")
    expect((error as Error).message).toContain("form")
    expect(calls).toHaveLength(0)
  })

  // SFUI-N21 (spec 09 กฎ 135g, AC-733): root cause ของ flaky `pay-27-promptpay-amount-changed.spec.ts:400` (j) ใน CI ของ #1152 —
  // `authorizePromptPay` poll `GET /v1/payment_intents/<id>` ทุก 500ms ระหว่างที่ Stripe ยังประมวลผล authorize ของ PI นั้น
  // → 429 `lock_timeout` ("another API request or Stripe process is currently accessing it ... retry the request") → stripeApi throw
  // ใน callback ของ expect.poll → test ล้มทันที (15.5 วิ ไม่ถึง timeout 60 วิ ของ poll) แล้ว retry ผ่าน
  // แก้: GET (อ่านอย่างเดียว) ที่ได้ 429 ลองใหม่แบบเว้นระยะ; POST ไม่ลองซ้ำ; status อื่นล้มทันทีเหมือนเดิม
  test.describe("SFUI-N21: GET ที่ได้ 429 ลองใหม่", () => {
    const LOCK = { error: { code: "lock_timeout", type: "invalid_request_error", message: "This object cannot be accessed right now" } }
    /** ตอบตามลำดับ [status, body] ทีละ request (ตัวสุดท้ายซ้ำ) */
    const stubSequence = (responses: [number, unknown][]) => {
      globalThis.fetch = (async (url: string, init: RequestInit) => {
        calls.push({ url, init })
        const [status, body] = responses[Math.min(calls.length - 1, responses.length - 1)]
        return new Response(JSON.stringify(body), { status })
      }) as typeof fetch
    }

    test("429 lock_timeout สองครั้งแล้ว 200 → คืนผลของครั้งที่สำเร็จ (เรียก 3 ครั้ง path เดิม)", async () => {
      stubSequence([
        [429, LOCK],
        [429, LOCK],
        [200, { id: "pi_1", status: "succeeded" }],
      ])
      const intent = await stripeApi<{ status: string }>("GET", "/v1/payment_intents/pi_1")
      expect(intent.status).toBe("succeeded")
      expect(calls.map((c) => `${c.init.method} ${new URL(c.url).pathname}`)).toEqual(Array(3).fill("GET /v1/payment_intents/pi_1"))
    })

    test("429 ทุกครั้ง → ล้มหลังลองครบ (1 + 4 ครั้ง) ด้วย error เดิม (method/path/status/body ไม่มี key)", async () => {
      test.setTimeout(15_000)
      stubSequence([[429, LOCK]])
      const error = (await stripeApi("GET", "/v1/payment_intents/pi_1").catch((e: unknown) => e)) as Error
      expect(calls).toHaveLength(5)
      expect(error.message).toContain("GET /v1/payment_intents/pi_1 → 429")
      expect(error.message).toContain("lock_timeout")
      expect(error.message).not.toContain(KEY)
    })

    test("POST ได้ 429 → ไม่ลองซ้ำ (ไม่ idempotent) ล้มทันที; GET 404 → ล้มทันทีเหมือนเดิม", async () => {
      stubSequence([[429, LOCK]])
      const post = (await stripeApi("POST", "/v1/payment_intents/pi_1/cancel", {}).catch((e: unknown) => e)) as Error
      expect(calls).toHaveLength(1)
      expect(post.message).toContain("POST /v1/payment_intents/pi_1/cancel → 429")
      calls = []
      stubSequence([[404, { error: { code: "resource_missing" } }]])
      const get = (await stripeApi("GET", "/v1/payment_intents/pi_x").catch((e: unknown) => e)) as Error
      expect(calls).toHaveLength(1)
      expect(get.message).toContain("404")
    })
  })

  test("key ไม่ใช่ sk_test_ → ไม่เรียก Stripe และ error ไม่มีค่า key", async () => {
    stubFetch(200, {})
    process.env.STRIPE_API_KEY = ["sk", "live", "E2ESEC1notAllowed"].join("_")
    const error = await stripeApi("GET", "/v1/payment_intents/pi_1").catch((e: unknown) => e)
    expect((error as Error).message).not.toContain("E2ESEC1notAllowed")
    expect(calls).toHaveLength(0)
  })
})
