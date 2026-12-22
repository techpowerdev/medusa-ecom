import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { adminSessionCookie, adminToken } from "./support/admin-auth"

// SEC-2a (spec 07 กฎข้อ 30a–d, ADR-040): ค่าที่ส่งเข้า API ของ Playwright (request/page/context) ลง trace และชื่อ step ของ HTML report
// (`Fill "<ค่า>"`) → credential admin ของ e2e ต้องไม่ผ่าน Playwright เลย อ่าน env และเรียก backend ด้วย Node fetch ที่
// e2e/support/admin-auth.ts ที่เดียว; loginAdmin ใส่ cookie session แทนกรอกฟอร์ม
const E2E = __dirname
const HELPER = path.join("support", "admin-auth.ts")
const SELF = path.basename(__filename)
const PAY19 = "pay-19-promptpay-refunded-reload.spec.ts"

const read = (file: string) => fs.readFileSync(path.join(E2E, file), "utf8")

function e2eSources(dir = E2E): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return e2eSources(full)
    return /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [path.relative(E2E, full)] : []
  })
}

/** อ่าน env ชื่อ `name` ในฐานะ key (bracket, env("..."), property, destructure) — ข้อความ skip ที่มีชื่อกลางประโยคไม่นับ (แบบ SEC-1) */
const readsEnv = (source: string, name: string) =>
  new RegExp(`["'\`]${name}["'\`]|\\.${name}\\b|[{,]\\s*${name}\\s*[:,}]`).test(source)

const ADMIN_ENV = /(?:E2E|SEED)_ADMIN_(?:EMAIL|PASSWORD)/.source

/** กฎข้อ 30d3: body ของ loginAdmin (ถึง `}` ปิดที่ต้นบรรทัด) */
function loginAdminBody(source: string): string {
  const match = source.match(/export async function loginAdmin\([^)]*\)[^{]*\{([\s\S]*?)\n\}/)
  if (!match) throw new Error("ไม่พบ export async function loginAdmin ใน support/admin.ts")
  return match[1]
}

/** กฎข้อ 30c: วิธีที่ส่งค่าเข้า browser/Playwright ได้ — ห้ามมีใน loginAdmin */
const LOGIN_FORBIDDEN =
  /\.fill\(|\.type\(|pressSequentially\(|keyboard\.|\.evaluate(?:Handle)?\(|setExtraHTTPHeaders\(|setHTTPCredentials\(|httpCredentials|addInitScript\(|expose(?:Function|Binding)\(|\.route(?:FromHAR)?\(|dispatchEvent\(/

test.describe("AC-210 static guard", () => {
  test("ไม่มีไฟล์ใน e2e/** (ยกเว้น helper) อ่าน env credential ของ admin", () => {
    const offenders = e2eSources()
      .filter((file) => file !== HELPER && file !== SELF)
      .filter((file) => readsEnv(read(file), ADMIN_ENV))
    expect(offenders).toEqual([])
  })

  test("guard จับวิธีหลบ: bracket/env()/destructure — ข้อความ skip ไม่นับ", () => {
    const evasions = [
      'const p = process.env["E2E_ADMIN_PASSWORD"]',
      "const p = process.env['SEED_ADMIN_PASSWORD']",
      'const p = env("E2E_ADMIN_PASSWORD", "SEED_ADMIN_PASSWORD")',
      "const { SEED_ADMIN_PASSWORD: p } = process.env",
      "const p = process.env.E2E_ADMIN_EMAIL",
    ]
    for (const source of evasions) expect(readsEnv(source, ADMIN_ENV), source).toBe(true)
    expect(readsEnv('test.skip(!x, "ต้องตั้ง E2E_ADMIN_PASSWORD")', ADMIN_ENV)).toBe(false)
  })

  test("helper เรียก backend ด้วย fetch ของ Node และ export แค่ adminToken กับ adminSessionCookie", () => {
    const source = read(HELPER)
    expect(source).toContain("await fetch(")
    expect(source).not.toMatch(/@playwright\/test|APIRequestContext|request\.(get|post|fetch)\(/)
    const names = Array.from(source.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)/gm), (m) => m[1])
    expect(names.sort()).toEqual(["adminSessionCookie", "adminToken"])
    expect(source).not.toMatch(/^export\s+(?:\{|\*|default\b)/m)
  })

  test("adminHeaders ไม่ login เองผ่าน request ของ Playwright", () => {
    expect(read(path.join("support", "medusa.ts"))).not.toContain("/auth/user/emailpass")
  })

  test("loginAdmin ไม่กรอกฟอร์ม/ไม่ส่งค่าเข้า browser — ใช้ cookie จาก adminSessionCookie", () => {
    const body = loginAdminBody(read(path.join("support", "admin.ts")))
    expect(body).not.toMatch(LOGIN_FORBIDDEN)
    expect(body).toContain("adminSessionCookie()")
    expect(body).toContain("addCookies(")
  })

  test("mutation: loginAdmin ที่ใช้ keyboard.type / evaluate / fill → guard จับ", () => {
    const source = read(path.join("support", "admin.ts"))
    const body = loginAdminBody(source)
    const mutants = [
      "  await page.keyboard.type(x)",
      "  await page.evaluate((v) => v, x)",
      '  await page.locator("input").fill(x)',
      "  await page.addInitScript((v) => v, x)",
      '  await page.exposeFunction("pw", () => x)',
      '  await page.context().exposeBinding("pw", () => x)',
      '  await page.route("**/auth/**", (r) => r.continue({ postData: x }))',
      '  await page.routeFromHAR("login.har")',
      '  await page.locator("input").dispatchEvent("input", { data: x })',
    ]
    for (const line of mutants) {
      const mutated = source.replace(body, `${body}\n${line}`)
      expect(loginAdminBody(mutated), line).toMatch(LOGIN_FORBIDDEN)
    }
    // body ปัจจุบันไม่มีรูปที่ห้าม (mutation ข้างบนไม่ได้ผ่านเพราะ body เดิม match อยู่แล้ว)
    expect(body).not.toMatch(LOGIN_FORBIDDEN)
  })

  /** กฎข้อ 30d4: อีเมลคืนเงินพร้อมเพย์อ่านใน pay-19 ที่เดียว และไฟล์นั้นปิด trace */
  const promptpayOffenders = (files: { file: string; source: string }[]) => [
    ...files.filter(({ file, source }) => file !== PAY19 && readsEnv(source, "E2E_PROMPTPAY_REFUND_EMAIL")).map(({ file }) => file),
    ...files.filter(({ file, source }) => file === PAY19 && !/trace:\s*"off"/.test(source)).map(() => `${PAY19}: ไม่มี trace: "off"`),
  ]

  test("E2E_PROMPTPAY_REFUND_EMAIL อ่านเฉพาะใน pay-19 และ pay-19 ยังปิด trace", () => {
    const files = e2eSources()
      .filter((file) => file !== SELF)
      .map((file) => ({ file, source: read(file) }))
    expect(files.some(({ file }) => file === PAY19)).toBe(true)
    expect(promptpayOffenders(files)).toEqual([])
  })

  /**
   * กฎข้อ 30d4 (CI #705): HTML report เก็บชื่อ step ทุก run แม้ trace ปิด — ข้อความของ `expect(x, "<ข้อความ>")` เป็นชื่อ step
   * (ต้นเหตุจริง: `ok()` ใส่ body ของ response ที่มีอีเมลของ cart ทุกครั้ง), `Fill "<ค่า>"` และ stdout → ไฟล์ที่ pay-19 ส่ง customer
   * (อีเมลคืนเงิน) ผ่าน ห้ามใส่ body ของ response/JSON.stringify ในข้อความ expect แบบไม่มีเงื่อนไข, ส่งอีเมลเข้า fill/type หรือพิมพ์ลง console
   */
  const PAY19_CHAIN = [
    PAY19,
    ...["promptpay-race.ts", "stripe.ts", "medusa.ts", "flash-sale.ts", "cart-completion.ts"].map((f) => path.join("support", f)),
  ]
  // expect(x, `...${await res.text()}`) / expect(x, await res.text()) / expect(x, JSON.stringify(body))
  const BODY_IN_EXPECT =
    /expect(?:\.soft)?\([^,\n]*,\s*(?:`[^`\n]*\$\{\s*await [\w.]+\.text\(\)|await [\w.]+\.text\(\)|JSON\.stringify\()/.source
  const EMAIL_TO_REPORT = new RegExp(
    [/\.(?:fill|type|pressSequentially)\([^)\n]*email/.source, /console\.\w+\([^)\n]*email/.source, BODY_IN_EXPECT].join("|"),
    "i"
  )
  const lineOffenders = (pattern: RegExp) => (files: { file: string; source: string }[]) =>
    files.flatMap(({ file, source }) =>
      source
        .split("\n")
        .map((line, i) => (pattern.test(line) ? `${file}:${i + 1}` : ""))
        .filter(Boolean)
    )
  const emailReportOffenders = lineOffenders(EMAIL_TO_REPORT)
  /** กฎข้อ 34d (OPS-N3): ทุก `support/*.ts` — เฉพาะรูป body-ใน-expect (กฎ fill/console อีเมลคงไว้ที่ PAY19_CHAIN — helper login ใช้อีเมลสุ่ม) */
  const bodyInExpectOffenders = lineOffenders(new RegExp(BODY_IN_EXPECT, "i"))
  const supportSources = () =>
    fs
      .readdirSync(path.join(E2E, "support"))
      .filter((name) => name.endsWith(".ts"))
      .map((name) => path.join("support", name))
      .map((file) => ({ file, source: read(file) }))

  test("ไฟล์ที่ pay-19 ส่ง customer ผ่าน ไม่ fill/type อีเมล หรือพิมพ์อีเมลลง console (ชื่อ step/stdout ของ HTML report)", () => {
    expect(emailReportOffenders(PAY19_CHAIN.map((file) => ({ file, source: read(file) })))).toEqual([])
  })

  test("mutation: body ใน expect / fill(customer.email) / type(email) / console.log(ctx.customer.email) → guard จับ", () => {
    for (const line of [
      "  expect(res.status(), `${what}: ${await res.text()}`).toBe(200)",
      "  expect(fulfilled.status(), await fulfilled.text()).toBe(200)",
      '  expect(completed.type, JSON.stringify(completed)).toBe("order")',
      '  await page.getByTestId("shipping-email-input").fill(customer.email)',
      "  await input.type(REFUND_EMAIL)",
      "  console.log(ctx.customer.email)",
    ]) {
      expect(emailReportOffenders([{ file: "x.ts", source: line }]), line).toEqual(["x.ts:1"])
    }
    for (const line of [
      '  await page.getByTestId("shipping-email-input").fill("")',
      "  expect(res.status(), what).toBe(200)",
      "  const detail = res.status() === 200 ? what : `${what}: ${await res.text()}`",
    ]) {
      expect(emailReportOffenders([{ file: "x.ts", source: line }]), line).toEqual([])
    }
  })

  test("AC-481: ทุก e2e/support/*.ts ไม่ใส่ body ของ response/JSON.stringify ในข้อความ expect แบบไม่มีเงื่อนไข", () => {
    const files = supportSources()
    expect(files.length).toBeGreaterThan(PAY19_CHAIN.length)
    expect(bodyInExpectOffenders(files)).toEqual([])
  })

  test("AC-481 mutation: body-ใน-expect 3 รูปถูกจับ; แบบมีเงื่อนไข (evoucher.ts) และ cleanup.ts (ไม่ใช่ expect) ไม่ถูกจับ", () => {
    for (const line of [
      "  expect(res.status(), `${what}: ${await res.text()}`).toBe(200)",
      "  expect(fulfilled.status(), await fulfilled.text()).toBe(200)",
      '  expect(completed.type, JSON.stringify(completed)).toBe("order")',
    ]) {
      expect(bodyInExpectOffenders([{ file: "x.ts", source: line }]), line).toEqual(["x.ts:1"])
    }
    // fill/console อีเมลไม่ขยายไปทุกไฟล์ support (กฎ 34d)
    expect(bodyInExpectOffenders([{ file: "x.ts", source: "  await page.fill(customer.email)" }])).toEqual([])
    const evoucher = read(path.join("support", "evoucher.ts"))
    const conditional = evoucher.split("\n").find((line) => /res\.status\(\) === 200 \? what : `\$\{what\}: \$\{await res\.text\(\)\}`/.test(line))
    expect(conditional, "support/evoucher.ts ยังมีข้อความแบบมีเงื่อนไข").toBeDefined()
    expect(bodyInExpectOffenders([{ file: "evoucher.ts", source: conditional! }])).toEqual([])
    const cleanup = read(path.join("support", "cleanup.ts"))
    const pushed = cleanup.split("\n").find((line) => line.includes("failed.push(") && line.includes("await res.text()"))
    expect(pushed, "support/cleanup.ts ยังมี failed.push(... await res.text())").toBeDefined()
    expect(bodyInExpectOffenders([{ file: "cleanup.ts", source: pushed! }])).toEqual([])
  })

  test("AC-481: placeCapturedOrder (support/evoucher.ts) ไม่ใส่ cart/order ทั้งก้อนในข้อความ expect (มีอีเมลลูกค้า)", () => {
    const evoucher = read(path.join("support", "evoucher.ts"))
    expect(evoucher).not.toContain("JSON.stringify(done)")
    expect(evoucher).toMatch(/expect\(\s*done\.type,/)
  })

  test("mutation: ลบ trace: \"off\" ใน pay-19 หรืออ่านอีเมลในไฟล์อื่น → guard จับ", () => {
    const source = read(PAY19)
    expect(promptpayOffenders([{ file: PAY19, source: source.replace(/,?\s*trace:\s*"off"/, "") }])).toHaveLength(1)
    expect(promptpayOffenders([{ file: "x.spec.ts", source: 'const e = process.env["E2E_PROMPTPAY_REFUND_EMAIL"]' }])).toEqual([
      "x.spec.ts",
    ])
  })
})

test.describe("AC-211 helper admin-auth", () => {
  // ค่าปลอม ประกอบตอนรัน (ไม่ commit ค่าที่หน้าเหมือน secret)
  const EMAIL = ["sec2a", "example.com"].join("@")
  const PASSWORD = ["SEC2a", "fake", "Pw", String(Date.now())].join("-")
  const TOKEN = ["eyJSEC2a", "fake", "token"].join(".")
  const ENV_NAMES = ["E2E_ADMIN_EMAIL", "SEED_ADMIN_EMAIL", "E2E_ADMIN_PASSWORD", "SEED_ADMIN_PASSWORD"]
  const realFetch = globalThis.fetch
  const realEnv: Record<string, string | undefined> = {}
  let calls: { url: string; init: RequestInit }[]

  test.beforeEach(() => {
    calls = []
    for (const name of ENV_NAMES) {
      realEnv[name] = process.env[name]
      delete process.env[name]
    }
    process.env.E2E_ADMIN_EMAIL = EMAIL
    process.env.E2E_ADMIN_PASSWORD = PASSWORD
  })
  test.afterEach(() => {
    globalThis.fetch = realFetch
    for (const name of ENV_NAMES) {
      if (realEnv[name] === undefined) delete process.env[name]
      else process.env[name] = realEnv[name]
    }
  })

  type Reply = { status: number; body: unknown; headers?: [string, string][] }
  const stubFetch = (...replies: Reply[]) => {
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      const reply = replies[Math.min(calls.length, replies.length) - 1]
      return new Response(JSON.stringify(reply.body), { status: reply.status, headers: reply.headers })
    }) as typeof fetch
  }

  test("adminToken POST /auth/user/emailpass ด้วย JSON email/password แล้วคืน token", async () => {
    stubFetch({ status: 200, body: { token: TOKEN } })
    expect(await adminToken()).toBe(TOKEN)
    expect(calls).toHaveLength(1)
    expect(new URL(calls[0].url).pathname).toBe("/auth/user/emailpass")
    expect(calls[0].init.method).toBe("POST")
    expect(new Headers(calls[0].init.headers).get("content-type")).toBe("application/json")
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ email: EMAIL, password: PASSWORD })
  })

  test("ใช้ SEED_ADMIN_* เมื่อไม่ตั้ง E2E_ADMIN_*", async () => {
    delete process.env.E2E_ADMIN_EMAIL
    delete process.env.E2E_ADMIN_PASSWORD
    process.env.SEED_ADMIN_EMAIL = EMAIL
    process.env.SEED_ADMIN_PASSWORD = PASSWORD
    stubFetch({ status: 200, body: { token: TOKEN } })
    await adminToken()
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ email: EMAIL, password: PASSWORD })
  })

  test("adminSessionCookie POST /auth/session ด้วย Bearer และคืน cookie ตาม Set-Cookie ตัวเดียว (ไม่ hard-code ชื่อ)", async () => {
    const expires = new Date(Date.UTC(2030, 0, 2, 3, 4, 5))
    stubFetch(
      { status: 200, body: { token: TOKEN } },
      {
        status: 200,
        body: { user: {} },
        headers: [
          ["set-cookie", `sec2a.sid=s%3Aabc.def; Path=/; Expires=${expires.toUTCString()}; HttpOnly; Secure; SameSite=Lax`],
        ],
      }
    )
    const cookie = await adminSessionCookie()
    expect(calls).toHaveLength(2)
    expect(new URL(calls[1].url).pathname).toBe("/auth/session")
    expect(calls[1].init.method).toBe("POST")
    expect(new Headers(calls[1].init.headers).get("authorization")).toBe(`Bearer ${TOKEN}`)
    expect(cookie).toEqual({
      name: "sec2a.sid",
      value: "s%3Aabc.def",
      path: "/",
      expires: expires.getTime() / 1000,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    })
  })

  test("Set-Cookie ไม่มี attribute → httpOnly/secure false, ไม่มี sameSite/expires", async () => {
    stubFetch({ status: 200, body: { token: TOKEN } }, { status: 200, body: {}, headers: [["set-cookie", "other=v1"]] })
    expect(await adminSessionCookie()).toEqual({ name: "other", value: "v1", httpOnly: false, secure: false })
  })

  test("มี Set-Cookie มากกว่าหนึ่งตัว → Error บอกจำนวนและชื่อ ไม่มีค่า (ไม่เลือกเงียบๆ)", async () => {
    stubFetch(
      { status: 200, body: { token: TOKEN } },
      { status: 200, body: {}, headers: [["set-cookie", `lng=${TOKEN}; Path=/`], ["set-cookie", `sec2a.sid=${TOKEN}; HttpOnly`]] }
    )
    const message = ((await adminSessionCookie().catch((e: unknown) => e)) as Error).message
    expect(message).toContain("POST /auth/session")
    expect(message).toContain("2")
    expect(message).toContain("lng")
    expect(message).toContain("sec2a.sid")
    expect(message).not.toContain(TOKEN)
  })

  test("/auth/session ไม่ตอบ Set-Cookie → Error บอก path และจำนวน 0 ไม่มี token", async () => {
    stubFetch({ status: 200, body: { token: TOKEN } }, { status: 200, body: {} })
    const message = ((await adminSessionCookie().catch((e: unknown) => e)) as Error).message
    expect(message).toContain("POST /auth/session")
    expect(message).toContain("0")
    expect(message).not.toContain(TOKEN)
  })

  test("ตอบ 401 ที่ echo รหัส/token → Error มี method/path/status แต่ไม่มีรหัส, token, Bearer, authorization", async () => {
    stubFetch({ status: 401, body: { message: `bad ${PASSWORD} Bearer ${TOKEN} authorization ${EMAIL}` } })
    const error = await adminToken().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(Error)
    const message = (error as Error).message
    expect(message).toContain("POST /auth/user/emailpass")
    expect(message).toContain("401")
    expect(message).toContain("[REDACTED]")
    expect(message).not.toContain(PASSWORD)
    expect(message).not.toContain(TOKEN)
    expect(message).not.toContain("Bearer")
    expect(message.toLowerCase()).not.toContain("authorization")
  })

  test("401 ที่ echo รหัสรูป JSON-escape และ encodeURIComponent → Error ไม่มีรูปใดของรหัส", async () => {
    // รหัสที่มี " \\ และอักขระที่ต้อง encode — สามรูปต่างกันจริง
    process.env.E2E_ADMIN_PASSWORD = ['SEC2a"q', "b\\s", "sp ace/&?", String(Date.now())].join("-")
    const pw = process.env.E2E_ADMIN_PASSWORD
    const jsonForm = JSON.stringify(pw).slice(1, -1)
    const uriForm = encodeURIComponent(pw)
    expect(new Set([pw, jsonForm, uriForm]).size).toBe(3)
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return new Response(`{"message":"bad ${jsonForm}","q":"${uriForm}"}`, { status: 401 })
    }) as typeof fetch
    const message = ((await adminToken().catch((e: unknown) => e)) as Error).message
    expect(message).toContain("401")
    for (const form of [pw, jsonForm, uriForm]) expect(message).not.toContain(form)
  })

  test("body ของ 2xx parse JSON ไม่ได้ → Error (ไม่ใช่ SyntaxError ดิบ) ที่ redact แล้ว", async () => {
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return new Response(`not-json ${PASSWORD}`, { status: 200 })
    }) as typeof fetch
    const error = (await adminToken().catch((e: unknown) => e)) as Error
    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(SyntaxError)
    expect(error.message).toContain("POST /auth/user/emailpass")
    expect(error.message).not.toContain(PASSWORD)
  })

  test("/auth/session ตอบ 401 ที่ echo token → Error ไม่มี token", async () => {
    stubFetch({ status: 200, body: { token: TOKEN } }, { status: 401, body: { message: `Bearer ${TOKEN}` } })
    const message = ((await adminSessionCookie().catch((e: unknown) => e)) as Error).message
    expect(message).toContain("POST /auth/session")
    expect(message).toContain("401")
    expect(message).not.toContain(TOKEN)
    expect(message).not.toContain("Bearer")
  })

  test("ทุก call ส่ง AbortSignal (timeout)", async () => {
    stubFetch({ status: 200, body: { token: TOKEN } }, { status: 200, body: {}, headers: [["set-cookie", "a=b"]] })
    await adminSessionCookie()
    expect(calls).toHaveLength(2)
    for (const call of calls) expect(call.init.signal).toBeInstanceOf(AbortSignal)
  })

  test("ไม่ตั้ง env → ข้อความมีชื่อ env ไม่มีค่า และไม่เรียก backend", async () => {
    stubFetch({ status: 200, body: { token: TOKEN } })
    delete process.env.E2E_ADMIN_PASSWORD
    const message = ((await adminToken().catch((e: unknown) => e)) as Error).message
    expect(message).toContain("E2E_ADMIN_PASSWORD")
    expect(message).toContain("SEED_ADMIN_PASSWORD")
    expect(message).not.toContain(PASSWORD)
    expect(message).not.toContain(EMAIL)
    expect(calls).toHaveLength(0)
  })
})
