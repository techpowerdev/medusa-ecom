// OPS-2 (docs/spec/07-scaling-ops.md deliverable 3): prod ใช้ Redis modules ของ Medusa
// (event bus, workflow engine, caching, locking) + pool size + S3 — เปิดตาม env เท่านั้น
// dev/test/CI ต้องได้ module in-memory/local ของ Medusa ตามเดิม
// KYC-4c (spec 13 กฎ 17, AC-420 ข้อ config/guard, ADR-052 D1): S3_BUCKET → provider r2-file สอง bucket แทน file-s3;
// ไม่ตั้ง → file-local ที่ private_upload_dir นอก static
import { readFileSync } from "fs"
import path from "path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { checkBootEnv } from "../lib/prod-guards"
import { goLiveFailures } from "../scripts/check-go-live"

type ModuleConfig = { resolve?: string; options?: Record<string, any> }
type LoadedConfig = {
  projectConfig: {
    redisUrl?: string
    databaseDriverOptions?: { pool?: { min?: number; max?: number } }
  }
  modules: Record<string, ModuleConfig>
}

const ENV_KEYS = [
  "NODE_ENV",
  "REDIS_URL",
  "MEDUSA_WORKER_MODE",
  "DATABASE_POOL_MIN",
  "DATABASE_POOL_MAX",
  "S3_FILE_URL",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "S3_REGION",
  "S3_BUCKET",
  "S3_ENDPOINT",
  "KYC_S3_BUCKET",
  "KYC_S3_ACCESS_KEY_ID",
  "KYC_S3_SECRET_ACCESS_KEY",
] as const

type Env = Partial<Record<(typeof ENV_KEYS)[number], string>>

const PROD_GUARD_ENV = {
  ALLOW_TEST_PROVIDERS: "true",
  AFFILIATE_TOKEN_SECRET: "secret-from-env",
  STOREFRONT_URL: "https://shop.example.com",
  EVOUCHER_ENCRYPTION_KEY: "ab".repeat(32),
}

function loadConfig(env: Env) {
  // ตั้งเป็น "" แทนการลบ — loadEnv() ใน medusa-config จะไม่เอาค่าจาก .env ในเครื่องมาทับ
  for (const key of ENV_KEYS) {
    process.env[key] = ""
  }
  // OPS-7: env ที่ prod guards บังคับ — test นี้ดูเฉพาะ infra modules
  Object.assign(process.env, PROD_GUARD_ENV, env)

  let config: LoadedConfig | undefined
  jest.isolateModules(() => {
    config = require("../../medusa-config")
  })
  return config as LoadedConfig
}

const PROD_REDIS: Env = {
  NODE_ENV: "production",
  REDIS_URL: "redis://redis.internal:6379",
}

const S3_ENV: Env = {
  S3_FILE_URL: "https://cdn.example.com",
  S3_ACCESS_KEY_ID: "key-from-env",
  S3_SECRET_ACCESS_KEY: "secret-from-env",
  S3_REGION: "auto",
  S3_BUCKET: "shop-assets",
  S3_ENDPOINT: "https://account.r2.cloudflarestorage.com",
  KYC_S3_BUCKET: "shop-kyc",
}

describe("medusa-config infra modules (OPS-2)", () => {
  const original = { ...process.env }

  afterEach(() => {
    process.env = { ...original }
  })

  it("uses Medusa's Redis modules in production when REDIS_URL is set", () => {
    const config = loadConfig(PROD_REDIS)
    const url = PROD_REDIS.REDIS_URL

    expect(config.projectConfig.redisUrl).toEqual(url)
    expect(config.modules.event_bus).toEqual(
      expect.objectContaining({
        resolve: "@medusajs/medusa/event-bus-redis",
        options: expect.objectContaining({ redisUrl: url }),
      })
    )
    expect(config.modules.workflows).toEqual(
      expect.objectContaining({
        resolve: "@medusajs/medusa/workflow-engine-redis",
        options: { redis: { redisUrl: url } },
      })
    )
    expect(config.modules.caching).toEqual(
      expect.objectContaining({
        resolve: "@medusajs/medusa/caching",
        options: {
          providers: [
            expect.objectContaining({
              resolve: "@medusajs/medusa/caching-redis",
              id: "caching-redis",
              is_default: true,
              options: { redisUrl: url },
            }),
          ],
        },
      })
    )
    expect(config.modules.locking).toEqual(
      expect.objectContaining({
        resolve: "@medusajs/medusa/locking",
        options: {
          providers: [
            expect.objectContaining({
              resolve: "@medusajs/medusa/locking-redis",
              id: "locking-redis",
              is_default: true,
              options: { redisUrl: url },
            }),
          ],
        },
      })
    )
  })

  it.each([
    ["dev (medusa develop)", { NODE_ENV: "development", REDIS_URL: "redis://localhost:6379" }],
    ["jest / medusa-test-utils", { NODE_ENV: "test", REDIS_URL: "redis://localhost:6379" }],
    ["production without REDIS_URL", { NODE_ENV: "production" }],
  ])("keeps Medusa's in-memory defaults for %s", (_label, env: Env) => {
    const config = loadConfig(env)

    expect(config.projectConfig.redisUrl).toBeUndefined()
    expect(config.modules.event_bus.resolve).toEqual("@medusajs/medusa/event-bus-local")
    expect(config.modules.workflows.resolve).toEqual("@medusajs/medusa/workflow-engine-inmemory")
    expect(config.modules.locking.resolve).toEqual("@medusajs/medusa/locking")
    expect(config.modules.locking.options).toBeUndefined()
    expect(config.modules.caching).toBeUndefined()
  })

  it.each(["server", "worker"])(
    "refuses to boot MEDUSA_WORKER_MODE=%s in production without REDIS_URL (in-memory event bus cannot cross processes)",
    (mode) => {
      expect(() => loadConfig({ NODE_ENV: "production", MEDUSA_WORKER_MODE: mode })).toThrow(
        /REDIS_URL/
      )
    }
  )

  it("sets the pg pool size from DATABASE_POOL_MIN/MAX", () => {
    const config = loadConfig({ DATABASE_POOL_MIN: "2", DATABASE_POOL_MAX: "20" })

    expect(config.projectConfig.databaseDriverOptions).toEqual(
      expect.objectContaining({ pool: { min: 2, max: 20 } })
    )
  })

  it("leaves Medusa's default pool when DATABASE_POOL_* is unset", () => {
    const config = loadConfig({})

    expect(config.projectConfig.databaseDriverOptions?.pool).toBeUndefined()
  })

  it("AC-420 ตั้ง S3_BUCKET + KYC_S3_BUCKET → provider เดียวคือ r2-file (ไม่มี file-s3) สอง bucket ใช้ credential ของ S3_* กับ bucket private", () => {
    const config = loadConfig(S3_ENV)

    expect(config.modules.file.resolve).toEqual("@medusajs/medusa/file")
    expect(config.modules.file.options?.providers).toEqual([
      {
        resolve: "./src/modules/r2-file",
        id: "r2",
        options: {
          file_url: S3_ENV.S3_FILE_URL,
          endpoint: S3_ENV.S3_ENDPOINT,
          region: S3_ENV.S3_REGION,
          bucket: S3_ENV.S3_BUCKET,
          access_key_id: S3_ENV.S3_ACCESS_KEY_ID,
          secret_access_key: S3_ENV.S3_SECRET_ACCESS_KEY,
          private_bucket: S3_ENV.KYC_S3_BUCKET,
          private_access_key_id: S3_ENV.S3_ACCESS_KEY_ID,
          private_secret_access_key: S3_ENV.S3_SECRET_ACCESS_KEY,
        },
      },
    ])
    expect(JSON.stringify(config.modules.file)).not.toContain("file-s3")
  })

  it("AC-420 ตั้ง KYC_S3_ACCESS_KEY_ID/SECRET → bucket private ใช้ credential แยก", () => {
    const config = loadConfig({
      ...S3_ENV,
      KYC_S3_ACCESS_KEY_ID: "kyc-key-from-env",
      KYC_S3_SECRET_ACCESS_KEY: "kyc-secret-from-env",
    })

    expect(config.modules.file.options?.providers[0].options).toEqual(
      expect.objectContaining({
        access_key_id: S3_ENV.S3_ACCESS_KEY_ID,
        private_access_key_id: "kyc-key-from-env",
        private_secret_access_key: "kyc-secret-from-env",
      })
    )
  })

  it("AC-420 ไม่ตั้ง S3_BUCKET (dev/CI) → file-local ตัวเดียวที่ private_upload_dir อยู่นอก <cwd>/static", () => {
    const config = loadConfig({})
    const providers = config.modules.file.options?.providers ?? []

    expect(providers).toHaveLength(1)
    expect(providers[0]).toEqual(expect.objectContaining({ resolve: "@medusajs/medusa/file-local", id: "local" }))
    const privateDir = path.resolve(providers[0].options?.private_upload_dir ?? "")
    const staticDir = path.resolve(process.cwd(), "static")
    expect(providers[0].options?.private_upload_dir).toBeTruthy()
    expect(path.relative(staticDir, privateDir).startsWith("..")).toBe(true)
    expect(privateDir).not.toEqual(staticDir)
  })

  it("AC-420 ตั้ง S3_BUCKET แต่ไม่ตั้ง KYC_S3_BUCKET → checkBootEnv throw ข้อความมีชื่อตัวแปร (ทุก env)", () => {
    const { KYC_S3_BUCKET: _omit, ...withoutKyc } = S3_ENV
    for (const NODE_ENV of ["development", "test", "production"]) {
      expect(() => checkBootEnv({ ...PROD_GUARD_ENV, ...withoutKyc, NODE_ENV })).toThrow(/KYC_S3_BUCKET/)
    }
    expect(() => loadConfig(withoutKyc)).toThrow(/KYC_S3_BUCKET/)
  })

  it("AC-420 KYC_S3_BUCKET ซ้ำกับ S3_BUCKET → checkBootEnv throw (เอกสาร KYC ห้ามไป bucket public)", () => {
    expect(() => checkBootEnv({ ...PROD_GUARD_ENV, ...S3_ENV, KYC_S3_BUCKET: S3_ENV.S3_BUCKET })).toThrow(
      /KYC_S3_BUCKET/
    )
  })

  it("ไม่ตั้ง S3_BUCKET → checkBootEnv ไม่บังคับ KYC_S3_BUCKET", () => {
    expect(() => checkBootEnv({ ...PROD_GUARD_ENV, NODE_ENV: "development" })).not.toThrow()
  })

  it("AC-420 check:go-live: NODE_ENV=production ไม่ตั้ง S3_BUCKET → FAIL ที่ระบุ S3_BUCKET; ตั้งแล้วไม่มีข้อนี้", async () => {
    // XP-N19 (spec 12 กฎ 43g): ตั้งอัตราหักภาษีแล้ว — ไม่ให้ข้อนั้นปนกับข้อ S3_BUCKET
    const settings = [{ withdrawal_wht_rate: "3", raw_withdrawal_wht_rate: { value: "3", precision: 20 } }]
    const services: Record<string, unknown> = {
      query: { graph: async ({ entity }: { entity: string }) => ({ data: entity === "affiliate_setting" ? settings : [] }) },
      __pg_connection__: { raw: async () => ({ rows: [{ datctype: "en_US.utf8" }] }) },
    }
    const container = { resolve: (key: string) => services[key] } as unknown as MedusaContainer
    const env = { NODE_ENV: "production", STRIPE_API_KEY: "sk_live_from_env" }

    expect(await goLiveFailures(container, env)).toEqual([expect.stringContaining("S3_BUCKET")])
    expect(await goLiveFailures(container, { ...env, ...S3_ENV })).toEqual([])
  })

  it("AC-420 .env.example มีชื่อ KYC_S3_* ทั้ง 3 (ชื่อเท่านั้น ไม่มีค่า)", () => {
    const example = readFileSync(path.resolve(__dirname, "../../.env.example"), "utf8")
    for (const name of ["KYC_S3_BUCKET", "KYC_S3_ACCESS_KEY_ID", "KYC_S3_SECRET_ACCESS_KEY"]) {
      expect(example).toMatch(new RegExp(`^#? ?${name}=\\s*(#.*)?$`, "m"))
    }
  })

  it(".gitignore ของ backend ไม่ให้ commit โฟลเดอร์ไฟล์ private ของ file-local", () => {
    const ignore = readFileSync(path.resolve(__dirname, "../../.gitignore"), "utf8").split(/\r?\n/)
    expect(ignore).toContain("/private-uploads")
  })
})
