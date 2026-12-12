// LINE-2 (docs/spec/11-line-login.md AC-326, กฎ 1, 5; ADR-048): ลงทะเบียน provider `line` คู่ emailpass เฉพาะเมื่อตั้ง LINE_CHANNEL_ID
// + boot guard ของ LINE_API_BASE_URL ใน production
import { createHmac } from "crypto"
import { buildAuthModules } from "../lib/auth-providers"
import { checkBootEnv } from "../lib/prod-guards"

type ProviderEntry = { resolve: string; id: string; options?: Record<string, unknown> }
type ModuleEntry =
  | { resolve?: string; options?: { providers?: ProviderEntry[]; mfa?: unknown; verification?: { providers?: ProviderEntry[] } } }
  | boolean
type LoadedConfig = {
  modules?: Record<string, ModuleEntry>
  projectConfig: { http: { authMethodsPerActor?: Record<string, string[]> } }
}

const ENV_KEYS = ["NODE_ENV", "ALLOW_TEST_PROVIDERS", "LINE_CHANNEL_ID", "LINE_API_BASE_URL", "JWT_SECRET"] as const
type Env = Partial<Record<(typeof ENV_KEYS)[number], string>>

// production ที่ตั้ง env ของ OPS-7/OPS-21 ครบ — ให้เหลือเฉพาะเงื่อนไขของ LINE ที่ทดสอบ
const PROD = {
  NODE_ENV: "production",
  AFFILIATE_TOKEN_SECRET: "secret-from-env",
  STOREFRONT_URL: "https://shop.example.com",
  EVOUCHER_ENCRYPTION_KEY: "ab".repeat(32),
  EVOUCHER_ADMIN_EMAIL: "voucher-admin@example.com",
  OPS_ALERT_EMAIL: "ops@example.com",
}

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

const authProviders = (config: LoadedConfig) => {
  const auth = config.modules?.auth
  return typeof auth === "object" ? (auth.options?.providers ?? []) : []
}

const hasCacheRedis = (config: LoadedConfig) =>
  Object.values(config.modules ?? {}).some((m) => typeof m === "object" && String(m.resolve).includes("cache-redis"))

describe("AC-326 medusa-config: provider line (spec 11 กฎ 1)", () => {
  const original = { ...process.env }

  afterEach(() => {
    process.env = { ...original }
  })

  it("ไม่ตั้ง LINE_CHANNEL_ID → providers = emailpass อย่างเดียว ไม่มี line ใน authMethodsPerActor", () => {
    const config = loadConfig({})

    expect(authProviders(config).map((p) => p.id)).toEqual(["emailpass"])
    const perActor = config.projectConfig.http.authMethodsPerActor ?? {}
    expect(Object.values(perActor).flat()).not.toContain("line")
    expect(perActor.user).toEqual(["emailpass"])
    expect(hasCacheRedis(config)).toBe(false)
  })

  it("ตั้ง LINE_CHANNEL_ID → emailpass + line, customer/affiliate มี line, user คง emailpass", () => {
    const config = loadConfig({ LINE_CHANNEL_ID: "1234567890" })

    expect(authProviders(config)).toEqual([
      { resolve: "@medusajs/medusa/auth-emailpass", id: "emailpass" },
      { resolve: "./src/modules/line-auth", id: "line", options: { channel_id: "1234567890" } },
    ])
    expect(config.projectConfig.http.authMethodsPerActor).toEqual({
      customer: ["emailpass", "line"],
      affiliate: ["emailpass", "line"],
      user: ["emailpass"],
    })
    // applyDefaultAuthMfaOptions ของ defineConfig ยังเติม mfa ให้ config ที่เรากำหนด
    const auth = config.modules?.auth
    expect(typeof auth === "object" && auth.options?.mfa).toHaveProperty("encryption_key")
    expect(hasCacheRedis(config)).toBe(false)
  })

  it("LINE_API_BASE_URL ส่งเป็น api_base_url ของ provider นอก production", () => {
    const config = loadConfig({ LINE_CHANNEL_ID: "1234567890", LINE_API_BASE_URL: "http://127.0.0.1:4010" })

    expect(authProviders(config).find((p) => p.id === "line")?.options).toEqual({
      channel_id: "1234567890",
      api_base_url: "http://127.0.0.1:4010",
    })
  })
})

describe("AC-326 boot guard ของ LINE_API_BASE_URL (spec 11 กฎ 5, ADR-010)", () => {
  it("production + LINE_API_BASE_URL ไม่มี ALLOW_TEST_PROVIDERS → throw ระบุชื่อตัวแปร", () => {
    expect(() => checkBootEnv({ ...PROD, LINE_API_BASE_URL: "http://127.0.0.1:4010" })).toThrow("LINE_API_BASE_URL")
  })

  it("production + LINE_API_BASE_URL + ALLOW_TEST_PROVIDERS=true → บูตได้", () => {
    expect(() =>
      checkBootEnv({ ...PROD, LINE_API_BASE_URL: "http://127.0.0.1:4010", ALLOW_TEST_PROVIDERS: "true" })
    ).not.toThrow()
  })

  it("production ไม่ตั้ง LINE_API_BASE_URL (หรือค่าว่าง) → ไม่ throw", () => {
    expect(() => checkBootEnv({ ...PROD })).not.toThrow()
    expect(() => checkBootEnv({ ...PROD, LINE_API_BASE_URL: "" })).not.toThrow()
  })

  it("นอก production ตั้งได้โดยไม่มี flag", () => {
    expect(() => checkBootEnv({ NODE_ENV: "test", LINE_API_BASE_URL: "http://127.0.0.1:4010" })).not.toThrow()
  })

  it("medusa-config production + LINE_API_BASE_URL ไม่มี flag → บูตไม่ขึ้น", () => {
    const original = { ...process.env }
    try {
      Object.assign(process.env, PROD)
      expect(() => loadConfig({ ...PROD, LINE_CHANNEL_ID: "1234567890", LINE_API_BASE_URL: "http://127.0.0.1:4010" })).toThrow(
        "LINE_API_BASE_URL"
      )
    } finally {
      process.env = { ...original }
    }
  })
})

// LINE-3a (AC-353, กฎ 7c; ADR-048 D9): verification provider `line_otp` ลงทะเบียนคู่ provider `line`
describe("AC-353 medusa-config: verification provider line_otp (กฎ 7c)", () => {
  const original = { ...process.env }
  const subKey = (secret: string) => createHmac("sha256", secret).update("line-otp-v1").digest("hex")
  const verificationProviders = (config: LoadedConfig) => {
    const auth = config.modules?.auth
    return typeof auth === "object" ? auth.options?.verification?.providers : undefined
  }

  afterEach(() => {
    process.env = { ...original }
  })

  it("ตั้ง LINE_CHANNEL_ID → line_otp พร้อม options ของ spec และ hmac_key = HMAC(JWT_SECRET, line-otp-v1) ไม่ใช่ JWT_SECRET ตรง", () => {
    const config = loadConfig({ LINE_CHANNEL_ID: "1234567890", JWT_SECRET: "jwt-from-env" })

    expect(verificationProviders(config)).toEqual([
      {
        resolve: "./src/modules/line-email-otp",
        id: "line_otp",
        options: {
          ttl_seconds: 900,
          max_attempts: 5,
          max_requests: 5,
          request_window_seconds: 86400,
          hmac_key: subKey("jwt-from-env"),
        },
      },
    ])
    expect(JSON.stringify(verificationProviders(config))).not.toContain("jwt-from-env")
  })

  it("นอก production ไม่ตั้ง JWT_SECRET → ใช้ค่าเริ่มต้นเดียวกับ Medusa (supersecret)", () => {
    const config = loadConfig({ LINE_CHANNEL_ID: "1234567890" })
    expect(verificationProviders(config)?.[0]?.options?.hmac_key).toBe(subKey("supersecret"))
  })

  it.each(["production", "prod"])("NODE_ENV=%s ไม่ตั้ง JWT_SECRET → ไม่มี hmac_key (ไม่ fallback supersecret — isProduction ของ Medusa)", (nodeEnv) => {
    process.env.NODE_ENV = nodeEnv
    const env = { LINE_CHANNEL_ID: "1234567890", NODE_ENV: nodeEnv }
    const [auth] = buildAuthModules(env) as { options: { verification: { providers: ProviderEntry[] } } }[]
    expect(auth.options.verification.providers[0].options?.hmac_key).toBeUndefined()
  })

  it("ไม่ตั้ง LINE_CHANNEL_ID → ไม่มี line_otp", () => {
    const config = loadConfig({ JWT_SECRET: "jwt-from-env" })
    expect(verificationProviders(config) ?? []).toEqual([])
  })
})
