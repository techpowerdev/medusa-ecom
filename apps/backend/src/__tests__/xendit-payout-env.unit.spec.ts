// XP-1 (docs/spec/12-affiliate-xendit-payout.md AC-374, กฎ 19, 20; ADR-050, ADR-010): ลงทะเบียน module `xendit_payout` ตาม env,
// boot guard และ check:go-live ของ env Xendit, ชื่อ env ใน .env.example
import { readFileSync } from "fs"
import path from "path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { checkBootEnv } from "../lib/prod-guards"
import { goLiveFailures } from "../scripts/check-go-live"

type ModuleEntry = { resolve?: string; options?: Record<string, unknown> } | boolean
type LoadedConfig = { modules?: Record<string, ModuleEntry> }

const ENV_KEYS = [
  "NODE_ENV",
  "ALLOW_TEST_PROVIDERS",
  "XENDIT_SECRET_KEY",
  "XENDIT_WEBHOOK_TOKEN",
  "XENDIT_API_BASE_URL",
  "XENDIT_HTTP_TIMEOUT_MS",
] as const
type Env = Partial<Record<(typeof ENV_KEYS)[number], string>>

// production ที่ตั้ง env ของ OPS-7/OPS-21 ครบ — ให้เหลือเฉพาะเงื่อนไขของ Xendit ที่ทดสอบ
const PROD = {
  NODE_ENV: "production",
  AFFILIATE_TOKEN_SECRET: "secret-from-env",
  STOREFRONT_URL: "https://shop.example.com",
  EVOUCHER_ENCRYPTION_KEY: "ab".repeat(32),
  EVOUCHER_ADMIN_EMAIL: "voucher-admin@example.com",
  OPS_ALERT_EMAIL: "ops@example.com",
}

const MOCK_URL = "http://127.0.0.1:4999"

function loadConfig(env: Env): LoadedConfig {
  // "" แทนการลบ — loadEnv() ใน medusa-config ไม่เอาค่าจาก .env ในเครื่องมาทับ
  for (const key of ENV_KEYS) {
    process.env[key] = ""
  }
  Object.assign(process.env, env)
  let config: LoadedConfig | undefined
  jest.isolateModules(() => {
    config = require("../../medusa-config")
  })
  return config as LoadedConfig
}

describe("AC-374 medusa-config: module xendit_payout ตาม XENDIT_SECRET_KEY (กฎ 19)", () => {
  const original = { ...process.env }

  afterEach(() => {
    process.env = { ...original }
  })

  it.each([[""], ["  "]])("XENDIT_SECRET_KEY=%j → ไม่มี module xendit_payout", (key) => {
    const config = loadConfig({ XENDIT_SECRET_KEY: key, XENDIT_WEBHOOK_TOKEN: "token-from-env" })
    expect(config.modules).not.toHaveProperty("xendit_payout")
  })

  it("ตั้ง key + token → มี module พร้อม options จาก env (ไม่มี api_base_url ถ้าไม่ตั้ง)", () => {
    const config = loadConfig({ XENDIT_SECRET_KEY: "xnd_development_from_env", XENDIT_WEBHOOK_TOKEN: "token-from-env" })
    expect(config.modules?.xendit_payout).toEqual({
      resolve: "./src/modules/xendit-payout",
      options: { secret_key: "xnd_development_from_env", webhook_token: "token-from-env" },
    })
  })

  it("XENDIT_API_BASE_URL ส่งเป็น api_base_url นอก production", () => {
    const config = loadConfig({
      XENDIT_SECRET_KEY: "xnd_development_from_env",
      XENDIT_WEBHOOK_TOKEN: "token-from-env",
      XENDIT_API_BASE_URL: MOCK_URL,
    })
    expect(config.modules?.xendit_payout).toEqual({
      resolve: "./src/modules/xendit-payout",
      options: { secret_key: "xnd_development_from_env", webhook_token: "token-from-env", api_base_url: MOCK_URL },
    })
  })

  it("XENDIT_HTTP_TIMEOUT_MS (จำนวนเต็มบวก) ส่งเป็น http_timeout_ms; ค่าไม่ถูกต้อง → ไม่ส่ง (ค่าเริ่มต้น 15 วิ)", () => {
    const base = { XENDIT_SECRET_KEY: "xnd_development_xendit_mock_only", XENDIT_WEBHOOK_TOKEN: "token-from-env" }
    const options = (timeout: string) => {
      const entry = loadConfig({ ...base, XENDIT_HTTP_TIMEOUT_MS: timeout }).modules?.xendit_payout
      return typeof entry === "object" ? entry.options : undefined
    }
    expect(options("2000")).toEqual(expect.objectContaining({ http_timeout_ms: 2000 }))
    for (const bad of ["", "abc", "0", "-5", "1.5"]) {
      expect(options(bad)).not.toHaveProperty("http_timeout_ms")
    }
  })

  it("ตั้ง key แต่ไม่มี token → บูตไม่ขึ้น", () => {
    expect(() => loadConfig({ XENDIT_SECRET_KEY: "xnd_development_from_env" })).toThrow("XENDIT_WEBHOOK_TOKEN")
  })
})

describe("AC-374 boot guard ของ env Xendit (กฎ 20, ADR-010)", () => {
  it("production + XENDIT_API_BASE_URL ไม่มี ALLOW_TEST_PROVIDERS → throw ระบุชื่อตัวแปร", () => {
    expect(() => checkBootEnv({ ...PROD, XENDIT_API_BASE_URL: MOCK_URL })).toThrow("XENDIT_API_BASE_URL")
  })

  it("production + XENDIT_API_BASE_URL + ALLOW_TEST_PROVIDERS=true → บูตได้", () => {
    expect(() => checkBootEnv({ ...PROD, XENDIT_API_BASE_URL: MOCK_URL, ALLOW_TEST_PROVIDERS: "true" })).not.toThrow()
  })

  it("key ทดสอบของ helper mock (xnd_development_xendit_mock_only) + token + base URL ของ mock บูตได้นอก production", () => {
    expect(() =>
      checkBootEnv({
        NODE_ENV: "test",
        XENDIT_SECRET_KEY: "xnd_development_xendit_mock_only",
        XENDIT_WEBHOOK_TOKEN: "t",
        XENDIT_API_BASE_URL: MOCK_URL,
      })
    ).not.toThrow()
  })

  it("นอก production ตั้ง XENDIT_API_BASE_URL ได้โดยไม่มี flag", () => {
    expect(() => checkBootEnv({ NODE_ENV: "test", XENDIT_API_BASE_URL: MOCK_URL })).not.toThrow()
  })

  it.each([["production"], ["test"], ["development"]])("NODE_ENV=%s: ตั้ง XENDIT_SECRET_KEY แต่ขาด XENDIT_WEBHOOK_TOKEN → throw", (nodeEnv) => {
    const base = nodeEnv === "production" ? PROD : { NODE_ENV: nodeEnv }
    expect(() => checkBootEnv({ ...base, XENDIT_SECRET_KEY: "xnd_x" })).toThrow("XENDIT_WEBHOOK_TOKEN")
    expect(() => checkBootEnv({ ...base, XENDIT_SECRET_KEY: "xnd_x", XENDIT_WEBHOOK_TOKEN: " " })).toThrow("XENDIT_WEBHOOK_TOKEN")
    expect(() => checkBootEnv({ ...base, XENDIT_SECRET_KEY: "xnd_x", XENDIT_WEBHOOK_TOKEN: "t" })).not.toThrow()
  })

  it("ไม่ตั้ง XENDIT_SECRET_KEY → ไม่บังคับ token (ปิดการถอนผ่าน Xendit)", () => {
    expect(() => checkBootEnv({ ...PROD })).not.toThrow()
    expect(() => checkBootEnv({ ...PROD, XENDIT_SECRET_KEY: "" })).not.toThrow()
  })

  it("ข้อความ error ไม่มีค่า key", () => {
    expect(() => checkBootEnv({ NODE_ENV: "test", XENDIT_SECRET_KEY: "xnd_secret_value" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("xnd_secret_value") })
    )
  })
})

/** container ปลอมของ goLiveFailures: ไม่มี region และ datctype ปกติ */
function fakeContainer() {
  const services: Record<string, unknown> = {
    query: { graph: async () => ({ data: [] }) },
    __pg_connection__: { raw: async () => ({ rows: [{ datctype: "en_US.utf8" }] }) },
  }
  return { resolve: (key: string) => services[key] } as unknown as MedusaContainer
}

describe("AC-374 check:go-live กับ env Xendit (กฎ 20)", () => {
  const env = { NODE_ENV: "production", STRIPE_API_KEY: "sk_live_from_env" }
  const xenditFailures = async (extra: Record<string, string | undefined>) =>
    (await goLiveFailures(fakeContainer(), { ...env, ...extra })).filter((f) => f.includes("XENDIT"))

  it("ไม่ตั้ง env Xendit เลย → ไม่มี FAIL ของ Xendit (ทาง manual)", async () => {
    expect(await xenditFailures({})).toEqual([])
  })

  it("key xnd_development_… → FAIL", async () => {
    const failures = await xenditFailures({ XENDIT_SECRET_KEY: "xnd_development_abc", XENDIT_WEBHOOK_TOKEN: "t" })
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain("XENDIT_SECRET_KEY")
    expect(failures[0]).toContain("xnd_production_")
    expect(failures[0]).not.toContain("xnd_development_abc")
  })

  it("XENDIT_API_BASE_URL ตั้ง → FAIL (ค่าว่างผ่าน)", async () => {
    const ok = { XENDIT_SECRET_KEY: "xnd_production_abc", XENDIT_WEBHOOK_TOKEN: "t" }
    expect((await xenditFailures({ ...ok, XENDIT_API_BASE_URL: MOCK_URL })).some((f) => f.includes("XENDIT_API_BASE_URL"))).toBe(true)
    expect(await xenditFailures({ ...ok, XENDIT_API_BASE_URL: "" })).toEqual([])
    expect((await xenditFailures({ XENDIT_API_BASE_URL: MOCK_URL })).some((f) => f.includes("XENDIT_API_BASE_URL"))).toBe(true)
  })

  it("key ตั้งแต่ขาด token → FAIL", async () => {
    const failures = await xenditFailures({ XENDIT_SECRET_KEY: "xnd_production_abc" })
    expect(failures.some((f) => f.includes("XENDIT_WEBHOOK_TOKEN"))).toBe(true)
  })

  it("xnd_production_… + token → ไม่มี FAIL ของ env Xendit", async () => {
    expect(await xenditFailures({ XENDIT_SECRET_KEY: "xnd_production_abc", XENDIT_WEBHOOK_TOKEN: "t" })).toEqual([])
  })
})

describe("AC-374 .env.example มีชื่อ env ของ Xendit", () => {
  const envExample = readFileSync(path.resolve(__dirname, "../../.env.example"), "utf8")
  const declares = (name: string) => new RegExp(`^#?\\s*${name}=`, "m").test(envExample)

  it.each([["XENDIT_SECRET_KEY"], ["XENDIT_WEBHOOK_TOKEN"], ["XENDIT_API_BASE_URL"], ["XENDIT_HTTP_TIMEOUT_MS"]])("มี %s", (name) => {
    expect(declares(name)).toBe(true)
  })

  it("ไม่มี AFFILIATE_WITHDRAWAL_FEE_THB (ค่าธรรมเนียมตั้งในหน้า admin — กฎ 22)", () => {
    expect(envExample).not.toContain("AFFILIATE_WITHDRAWAL_FEE_THB")
  })

  it("XENDIT_API_BASE_URL ถูกคอมเมนต์ไว้ (ทดสอบเท่านั้น)", () => {
    expect(envExample).toMatch(/^#\s*XENDIT_API_BASE_URL=/m)
  })
})
