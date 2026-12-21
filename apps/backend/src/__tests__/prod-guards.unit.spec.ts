import { readFileSync } from "fs"
import path from "path"
import { parse } from "yaml"
import { buildNotificationProviders } from "../lib/notification-providers"
import { checkBootEnv, seedPaymentProviders } from "../lib/prod-guards"
import { goLiveFailures } from "../scripts/check-go-live"
import { parseEncryptionKey } from "../modules/evoucher/utils/crypto"
import type { MedusaContainer } from "@medusajs/framework/types"

// OPS-7 (docs/spec/07-scaling-ops.md AC-9, AC-10, AC-13, AC-17; ADR-010 C + D1); OPS-13 (AC-20, AC-21); OPS-13b (AC-25)
const repoRoot = path.resolve(__dirname, "../../../..")

const ENV_KEYS = [
  "NODE_ENV",
  "ALLOW_TEST_PROVIDERS",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL",
  "AFFILIATE_TOKEN_SECRET",
  "STOREFRONT_URL",
  "REDIS_URL",
  "MEDUSA_WORKER_MODE",
  "EVOUCHER_ENCRYPTION_KEY",
  "EVOUCHER_ADMIN_EMAIL",
  "OPS_ALERT_EMAIL",
] as const

type Env = Partial<Record<(typeof ENV_KEYS)[number], string>>

const PROD: Env = {
  NODE_ENV: "production",
  RESEND_API_KEY: "re_from_env",
  RESEND_FROM_EMAIL: "Shop <shop@example.com>",
  AFFILIATE_TOKEN_SECRET: "secret-from-env",
  STOREFRONT_URL: "https://shop.example.com",
  EVOUCHER_ENCRYPTION_KEY: "ab".repeat(32),
  EVOUCHER_ADMIN_EMAIL: "voucher-admin@example.com",
  OPS_ALERT_EMAIL: "ops@example.com",
}

function loadConfig(env: Env) {
  // "" แทนการลบ — loadEnv() ใน medusa-config ไม่เอาค่าจาก .env ในเครื่องมาทับ
  for (const key of ENV_KEYS) {
    process.env[key] = ""
  }
  Object.assign(process.env, env)
  jest.isolateModules(() => {
    require("../../medusa-config")
  })
}

describe("AC-9 buildNotificationProviders ใน production (ADR-010)", () => {
  it.each([
    ["RESEND_API_KEY", { NODE_ENV: "production", RESEND_FROM_EMAIL: "shop@example.com" }],
    ["RESEND_FROM_EMAIL", { NODE_ENV: "production", RESEND_API_KEY: "re_x" }],
    ["RESEND_API_KEY, RESEND_FROM_EMAIL", { NODE_ENV: "production" }],
  ])("throws naming %s when missing", (missing, env) => {
    expect(() => buildNotificationProviders(env)).toThrow(missing)
  })

  it("ALLOW_TEST_PROVIDERS=true keeps the local provider for email", () => {
    const providers = buildNotificationProviders({ NODE_ENV: "production", ALLOW_TEST_PROVIDERS: "true" })
    expect(providers).toEqual([
      expect.objectContaining({ id: "local", options: expect.objectContaining({ channels: ["feed", "email"] }) }),
    ])
  })

  it("other values of ALLOW_TEST_PROVIDERS do not disable the guard", () => {
    expect(() => buildNotificationProviders({ NODE_ENV: "production", ALLOW_TEST_PROVIDERS: "1" })).toThrow(
      "RESEND_API_KEY"
    )
  })

  it("outside production keeps the local fallback", () => {
    expect(buildNotificationProviders({ NODE_ENV: "development" })[0].id).toEqual("local")
    expect(buildNotificationProviders({})[0].id).toEqual("local")
  })

  it("production with both values uses Resend", () => {
    const providers = buildNotificationProviders(PROD)
    expect(providers.map((p) => p.id)).toEqual(["local", "resend"])
  })
})

describe("AC-10 payment providers ที่ seed เปิดให้ region Thailand", () => {
  const STRIPE = ["pp_stripe_stripe", "pp_stripe-promptpay_stripe"]

  it("production without ALLOW_TEST_PROVIDERS → Stripe only", () => {
    expect(seedPaymentProviders({ NODE_ENV: "production" })).toEqual(STRIPE)
  })

  it("production with ALLOW_TEST_PROVIDERS=true and non-production → includes pp_system_default", () => {
    expect(seedPaymentProviders({ NODE_ENV: "production", ALLOW_TEST_PROVIDERS: "true" })).toEqual([
      "pp_system_default",
      ...STRIPE,
    ])
    expect(seedPaymentProviders({ NODE_ENV: "development" })).toEqual(["pp_system_default", ...STRIPE])
  })
})

describe("AC-13 / AC-17 boot guards ใน medusa-config", () => {
  const original = { ...process.env }
  let warn: jest.SpyInstance

  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined)
  })

  afterEach(() => {
    warn.mockRestore()
    process.env = { ...original }
  })

  it("boots in production when everything is set", () => {
    expect(() => loadConfig(PROD)).not.toThrow()
    expect(warn).not.toHaveBeenCalled()
  })

  it("AC-13 production without AFFILIATE_TOKEN_SECRET throws with the variable name", () => {
    expect(() => loadConfig({ ...PROD, AFFILIATE_TOKEN_SECRET: "" })).toThrow("AFFILIATE_TOKEN_SECRET")
  })

  it.each([[""], ["shop.example.com"], ["ftp://shop.example.com"], ["https://"], ["http://exa mple.com"]])(
    "AC-17 production with STOREFRONT_URL=%j throws with the variable name",
    (value) => {
      expect(() => loadConfig({ ...PROD, STOREFRONT_URL: value })).toThrow("STOREFRONT_URL")
    }
  )

  it("ALLOW_TEST_PROVIDERS does not disable the AFFILIATE_TOKEN_SECRET / STOREFRONT_URL guards", () => {
    expect(() =>
      loadConfig({ ...PROD, ALLOW_TEST_PROVIDERS: "true", AFFILIATE_TOKEN_SECRET: "" })
    ).toThrow("AFFILIATE_TOKEN_SECRET")
    expect(() => loadConfig({ ...PROD, ALLOW_TEST_PROVIDERS: "true", STOREFRONT_URL: "" })).toThrow(
      "STOREFRONT_URL"
    )
  })

  it("outside production warns once per missing variable at boot", () => {
    loadConfig({ NODE_ENV: "development" })

    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages.filter((m) => m.includes("AFFILIATE_TOKEN_SECRET"))).toHaveLength(1)
    expect(messages.filter((m) => m.includes("STOREFRONT_URL"))).toHaveLength(1)
  })

  // OPS-31 AC-46a: `medusa db:migrate` fork process ลูก (db:migrate:search, db:migrate:scripts) ที่สืบทอด env แล้วโหลด
  // medusa-config ใหม่ → warning ต้องออกครั้งเดียวทั้ง process tree (โหลดซ้ำด้วย env เดิม = process ลูก)
  it("AC-46a loading the config again with the inherited env (forked migrate child) does not repeat warnings", () => {
    loadConfig({ ...PROD, EVOUCHER_ADMIN_EMAIL: "", OPS_ALERT_EMAIL: "" })
    loadConfig({ ...PROD, EVOUCHER_ADMIN_EMAIL: "", OPS_ALERT_EMAIL: "" })
    loadConfig({ ...PROD, EVOUCHER_ADMIN_EMAIL: "", OPS_ALERT_EMAIL: "" })

    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages).toEqual([
      "[medusa-config] EVOUCHER_ADMIN_EMAIL is not set — admin/ops alert emails are skipped",
      "[medusa-config] OPS_ALERT_EMAIL is not set — admin/ops alert emails are skipped",
    ])
  })

  it("AC-46a guards still throw in a forked child even after the parent warned", () => {
    loadConfig({ ...PROD, OPS_ALERT_EMAIL: "" })
    expect(() => loadConfig({ ...PROD, OPS_ALERT_EMAIL: "", AFFILIATE_TOKEN_SECRET: "" })).toThrow(
      "AFFILIATE_TOKEN_SECRET"
    )
  })

  it("outside production with both set does not warn", () => {
    loadConfig({ NODE_ENV: "development", AFFILIATE_TOKEN_SECRET: "x", STOREFRONT_URL: "http://localhost:8000" })
    expect(warn).not.toHaveBeenCalled()
  })
  const testProviderWarnings = () =>
    warn.mock.calls.map((call) => String(call[0])).filter((m) => m.includes("ALLOW_TEST_PROVIDERS"))

  it("AC-20 production with ALLOW_TEST_PROVIDERS=true still boots and warns exactly once", () => {
    expect(() => loadConfig({ ...PROD, ALLOW_TEST_PROVIDERS: "true" })).not.toThrow()
    expect(testProviderWarnings()).toHaveLength(1)
  })

  it.each([
    ["production without the variable", { ...PROD }],
    ["production with an empty value", { ...PROD, ALLOW_TEST_PROVIDERS: "" }],
    ["development with ALLOW_TEST_PROVIDERS=true", { NODE_ENV: "development", ALLOW_TEST_PROVIDERS: "true" }],
  ])("AC-20 %s does not warn about ALLOW_TEST_PROVIDERS", (_label, env) => {
    loadConfig(env)
    expect(testProviderWarnings()).toHaveLength(0)
  })
})

describe("AC-36 EVOUCHER_ENCRYPTION_KEY / อีเมลแจ้งเตือนตอนบูต (OPS-21)", () => {
  const original = { ...process.env }
  let warn: jest.SpyInstance

  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined)
  })

  afterEach(() => {
    warn.mockRestore()
    process.env = { ...original }
  })

  it.each([[""], ["abc"], ["z".repeat(64)], ["ab".repeat(31)]])(
    "(b) production with EVOUCHER_ENCRYPTION_KEY=%j throws with the variable name",
    (value) => {
      expect(() => loadConfig({ ...PROD, EVOUCHER_ENCRYPTION_KEY: value })).toThrow("EVOUCHER_ENCRYPTION_KEY")
    }
  )

  it("(b) ALLOW_TEST_PROVIDERS=true does not disable the key guard", () => {
    expect(() =>
      loadConfig({ ...PROD, ALLOW_TEST_PROVIDERS: "true", EVOUCHER_ENCRYPTION_KEY: "abc" })
    ).toThrow("EVOUCHER_ENCRYPTION_KEY")
  })

  it("(b) production with a valid 64 hex key does not throw", () => {
    expect(() => loadConfig(PROD)).not.toThrow()
  })

  it.each(["EVOUCHER_ADMIN_EMAIL", "OPS_ALERT_EMAIL"])(
    "(c) production without %s does not throw and returns one warning naming it",
    (name) => {
      const warnings = checkBootEnv({ ...PROD, [name]: "" })
      expect(warnings.filter((m) => m.includes(name))).toHaveLength(1)
      expect(warnings).toHaveLength(1)
    }
  )

  it("(c) production without either email returns one warning per variable", () => {
    const warnings = checkBootEnv({ ...PROD, EVOUCHER_ADMIN_EMAIL: undefined, OPS_ALERT_EMAIL: undefined })
    expect(warnings.filter((m) => m.includes("EVOUCHER_ADMIN_EMAIL"))).toHaveLength(1)
    expect(warnings.filter((m) => m.includes("OPS_ALERT_EMAIL"))).toHaveLength(1)
  })

  it("(d) development without the three variables does not throw", () => {
    expect(() => loadConfig({ NODE_ENV: "development" })).not.toThrow()
    expect(checkBootEnv({ NODE_ENV: "development", AFFILIATE_TOKEN_SECRET: "x", STOREFRONT_URL: "http://localhost:8000" })).toEqual([])
  })
})

describe("AC-36 docker-compose.prod.yml ส่ง env ของ e-voucher เข้า backend (OPS-21)", () => {
  const compose = parse(readFileSync(path.join(repoRoot, "docker-compose.prod.yml"), "utf8"), { merge: true }) as {
    "x-backend-env": Record<string, unknown>
    services: Record<string, { environment?: Record<string, unknown> }>
  }
  const NAMES = ["EVOUCHER_ENCRYPTION_KEY", "EVOUCHER_ADMIN_EMAIL", "OPS_ALERT_EMAIL"]

  it.each(NAMES)("(a) x-backend-env passes %s from the shell", (name) => {
    expect(compose["x-backend-env"][name]).toEqual(`\${${name}:-}`)
  })

  it("(a) TZ is the constant UTC", () => {
    expect(compose["x-backend-env"].TZ).toEqual("UTC")
  })

  it.each(["migrate", "server", "worker"])("(a) service %s receives all four", (service) => {
    const env = compose.services[service].environment ?? {}
    for (const name of NAMES) {
      expect(env[name]).toEqual(`\${${name}:-}`)
    }
    expect(env.TZ).toEqual("UTC")
  })
})

describe("AC-39 อีเมลแจ้งเตือนที่เป็นช่องว่างล้วน + comment export ต้น docker-compose.prod.yml (OPS-24)", () => {
  it.each(["EVOUCHER_ADMIN_EMAIL", "OPS_ALERT_EMAIL"])(
    "production with %s of spaces only does not throw and returns one warning naming it",
    (name) => {
      let warnings: string[] = []
      expect(() => {
        warnings = checkBootEnv({ ...PROD, [name]: "   " })
      }).not.toThrow()
      expect(warnings.filter((m) => m.includes(name))).toHaveLength(1)
    }
  )

  it.each(["EVOUCHER_ADMIN_EMAIL", "OPS_ALERT_EMAIL"])("production with a real %s does not warn about it", (name) => {
    expect(checkBootEnv(PROD).filter((m) => m.includes(name))).toHaveLength(0)
  })

  it("the leading `export` comment lines of docker-compose.prod.yml include EVOUCHER_ENCRYPTION_KEY=", () => {
    const lines = readFileSync(path.join(repoRoot, "docker-compose.prod.yml"), "utf8").split(/\r?\n/)
    const header = lines.slice(0, lines.findIndex((line) => !line.startsWith("#")))
    const exports = header.filter((line) => /^#\s+export\s/.test(line))
    expect(exports.length).toBeGreaterThan(0)
    expect(exports.some((line) => line.includes("EVOUCHER_ENCRYPTION_KEY="))).toBe(true)
  })
})

type CiJob = { env?: Record<string, unknown>; steps?: { run?: string }[] }

/** env ระดับ job (ค่าเป็น string) + คำสั่ง `run:` ของทุก step ของแต่ละ job ใน ci.yml — OPS-17 (AC-28): parse ด้วย `yaml` แบบ ci-workflow.unit.spec.ts */
function ciJobs(yml: string): Record<string, { body: string; env: Record<string, string> }> {
  const { jobs } = parse(yml) as { jobs: Record<string, CiJob> }
  return Object.fromEntries(
    Object.entries(jobs).map(([name, job]) => [
      name,
      {
        body: (job.steps ?? []).map((step) => step.run ?? "").join("\n"),
        env: Object.fromEntries(Object.entries(job.env ?? {}).map(([key, value]) => [key, String(value)])),
      },
    ])
  )
}

describe("AC-13 / AC-17 ci.yml และ .env.example", () => {
  const jobs = ciJobs(readFileSync(path.join(repoRoot, ".github/workflows/ci.yml"), "utf8"))
  // job ที่บูต backend แบบ production: `medusa start` (NODE_ENV default = production) หรือ image prod (smoke ใน tools/ops)
  const prodJobs = Object.keys(jobs).filter((name) => /medusa start|tools\/ops\/smoke-/.test(jobs[name].body))

  it("finds the production-mode jobs", () => {
    expect(prodJobs).toEqual(expect.arrayContaining(["storefront-e2e-shard", "docker-worker-mode"]))
  })

  it.each(["AFFILIATE_TOKEN_SECRET", "STOREFRONT_URL", "EVOUCHER_ENCRYPTION_KEY"])("every production-mode job sets %s", (key) => {
    for (const name of prodJobs) {
      expect({ job: name, value: jobs[name].env[key] }).toEqual({ job: name, value: expect.stringMatching(/\S/) })
    }
  })

  it("every production-mode job sets ALLOW_TEST_PROVIDERS=true (ADR-010 ข้อ 4)", () => {
    for (const name of prodJobs) {
      expect({ job: name, value: jobs[name].env.ALLOW_TEST_PROVIDERS }).toEqual({ job: name, value: "true" })
    }
  })

  it("STOREFRONT_URL in CI is an http(s) URL", () => {
    for (const name of prodJobs) {
      expect(jobs[name].env.STOREFRONT_URL).toMatch(/^https?:\/\/\S+$/)
    }
  })

  it("AC-36 (e) EVOUCHER_ENCRYPTION_KEY in CI passes parseEncryptionKey", () => {
    for (const name of prodJobs) {
      expect(() => parseEncryptionKey(jobs[name].env.EVOUCHER_ENCRYPTION_KEY)).not.toThrow()
    }
  })

  it.each(["tools/ops/smoke-worker-mode.sh", "tools/ops/smoke-redis-outage.sh", "tools/load/run.sh"])(
    "AC-36 (e) %s generates EVOUCHER_ENCRYPTION_KEY like AFFILIATE_TOKEN_SECRET",
    (script) => {
      expect(readFileSync(path.join(repoRoot, script), "utf8")).toContain(
        'export EVOUCHER_ENCRYPTION_KEY="${EVOUCHER_ENCRYPTION_KEY:-$(openssl rand -hex 32)}"'
      )
    }
  )

  it("apps/backend/.env.example has a STOREFRONT_URL= line", () => {
    const envExample = readFileSync(path.resolve(__dirname, "../../.env.example"), "utf8")
    expect(envExample.split(/\r?\n/).some((l) => /^STOREFRONT_URL=/.test(l))).toBe(true)
  })
})

/** env production ที่ผ่านข้อ env ของ check:go-live (KYC-4c: ต้องตั้ง S3_BUCKET) — ใช้ทดสอบข้ออื่น */
const GO_LIVE_ENV = { NODE_ENV: "production", STRIPE_API_KEY: "sk_live_from_env", S3_BUCKET: "shop-assets" }

/** container ปลอมของ goLiveFailures: ไม่มี region, ตั้งอัตราหักภาษีแล้ว (XP-N19 กฎ 43g) และ DB ปัจจุบันมี datctype ตามที่ให้ */
function fakeContainer(datctype: string) {
  const services: Record<string, unknown> = {
    query: {
      graph: async ({ entity }: { entity: string }) => ({
        data: entity === "affiliate_setting" ? [{ withdrawal_wht_rate: "3", raw_withdrawal_wht_rate: { value: "3", precision: 20 } }] : [],
      }),
    },
    __pg_connection__: { raw: async () => ({ rows: [{ datctype }] }) },
  }
  return { resolve: (key: string) => services[key] } as unknown as MedusaContainer
}

describe("AC-11 Go-live checklist ใน docs/ops/production.md", () => {
  const doc = readFileSync(path.join(repoRoot, "docs/ops/production.md"), "utf8")
  const lines = doc.split(/\r?\n/)
  const start = lines.indexOf("## Go-live checklist")
  const end = lines.findIndex((line, i) => i > start && /^## /.test(line))
  const body = lines.slice(start + 1, end < 0 ? undefined : end).join("\n")

  it("AC-36 (f) หัวข้อ Prod guards และ Go-live checklist ระบุ EVOUCHER_ENCRYPTION_KEY", () => {
    const guardStart = lines.indexOf("## Prod guards (OPS-7, ADR-010)")
    const guardEnd = lines.findIndex((line, i) => i > guardStart && /^## /.test(line))
    expect(guardStart).toBeGreaterThan(-1)
    expect(lines.slice(guardStart, guardEnd).join("\n")).toContain("EVOUCHER_ENCRYPTION_KEY")
    expect(body).toContain("EVOUCHER_ENCRYPTION_KEY")
  })

  it("มีหัวข้อและอ้างคำสั่ง check:go-live", () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain("pnpm --filter backend check:go-live")
    expect(body).toContain("ALLOW_TEST_PROVIDERS")
    expect(body).toContain("pp_system_default")
  })

  it("AC-21 มีข้อ Q-F1: ค่าส่ง Standard / Standard return ยังเป็น placeholder shipping_rate", () => {
    const item = body.split("\n").find((line) => line.includes("Q-F1")) ?? ""
    expect(item).toContain("shipping_rate")
    expect(item).toContain("Standard return")
  })

  it("AC-21 ข้อที่พูดถึงค่าว่างของ ALLOW_TEST_PROVIDERS ระบุว่าไม่ตั้งกับตั้งเป็นค่าว่างนับเหมือนกัน", () => {
    const item = body.split("\n").find((line) => line.includes("ALLOW_TEST_PROVIDERS") && line.includes("ค่าว่าง")) ?? ""
    expect(item).toContain("ไม่ตั้ง")
    expect(item).toContain("เหมือนกัน")
  })

  it("AC-25 ทุกบรรทัดที่พูดถึง ALLOW_TEST_PROVIDERS ใช้ถ้อยคำเดียวกับข้อ 3 (ไม่ตั้ง / ตั้งเป็นค่าว่าง)", () => {
    const mentions = body.split("\n").filter((line) => line.includes("ALLOW_TEST_PROVIDERS"))
    expect(mentions.length).toBeGreaterThanOrEqual(2)
    for (const line of mentions) {
      expect(line).toContain("ไม่ตั้ง")
      expect(line).toContain("ตั้งเป็นค่าว่าง")
    }
  })

  it("AC-25 ข้อ Q-F1 บอกตำแหน่งแก้ shipping_rate และราคา shipping option ใน admin", () => {
    const item = body.split("\n").find((line) => line.includes("Q-F1")) ?? ""
    expect(item).toMatch(/Settings → Regions → .*Metadata/)
    expect(item).toMatch(/Settings → Locations & Shipping/)
    expect(item).toContain('"Standard"')
    expect(item).toContain('"Standard return"')
  })

  it("AC-21 check:go-live นับ ALLOW_TEST_PROVIDERS ที่ไม่ตั้งกับค่าว่างเหมือนกัน แต่ค่าอื่นทุกค่าไม่ผ่าน", async () => {
    const container = fakeContainer("en_US.utf8")
    const env = { NODE_ENV: "production", STRIPE_API_KEY: "sk_live_from_env" }
    const flagged = async (value?: string) =>
      (await goLiveFailures(container, { ...env, ALLOW_TEST_PROVIDERS: value })).some((f) => f.includes("ALLOW_TEST_PROVIDERS"))

    expect(await flagged(undefined)).toBe(false)
    expect(await flagged("")).toBe(false)
    expect(await flagged("true")).toBe(true)
    expect(await flagged("false")).toBe(true)
  })

  // OPS-33 (spec 07 AC-48d — owner ยืนยัน 2026-11-21): pg_trgm ทิ้งอักษรไทยเมื่อ LC_CTYPE เป็น C/POSIX → ค้นไทยกลางคำ (CORE-75) ใช้ไม่ได้
  it.each([["C"], ["POSIX"]])("AC-48d check:go-live ล้มเมื่อ datctype ของ DB ปัจจุบันเป็น %s พร้อมเหตุผล", async (datctype) => {
    const failures = await goLiveFailures(fakeContainer(datctype), GO_LIVE_ENV)

    expect(failures).toEqual([expect.stringContaining(`datctype ของฐานข้อมูลเป็น ${datctype}`)])
    expect(failures[0]).toContain("pg_trgm")
    expect(failures[0]).toContain("ภาษาไทย")
  })

  it.each([["en_US.utf8"], ["th_TH.UTF-8"], ["C.UTF-8"]])("AC-48d datctype %s ผ่าน", async (datctype) => {
    expect(await goLiveFailures(fakeContainer(datctype), GO_LIVE_ENV)).toEqual([])
  })

  it("AC-48d ข้อ 10 ของ Go-live checklist บอกว่า check:go-live ตรวจ datctype ให้อัตโนมัติ", () => {
    const item = body.split("\n").find((line) => /^10\. /.test(line)) ?? ""
    expect(item).toContain("LC_CTYPE")
    expect(item).toContain("`check:go-live` ตรวจข้อนี้ให้อัตโนมัติ")
  })

  it("package.json ของ backend มี script check:go-live ที่รันผ่าน medusa exec", () => {
    const pkg = JSON.parse(readFileSync(path.resolve(__dirname, "../../package.json"), "utf8"))
    expect(pkg.scripts["check:go-live"]).toEqual("medusa exec ./src/scripts/check-go-live.ts")
  })
})
