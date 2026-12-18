// spec 12 (XP-2, AC-375): Xendit จำลอง `tools/xendit-mock/server.mjs` สำหรับ integration — เริ่มเป็น process ลูกบน port ว่าง (แบบ helpers/line.ts)
// เรียก `useXenditMock()` ที่ระดับบนสุดของไฟล์ test (นอก medusaIntegrationTestRunner) — beforeAll ของไฟล์รันก่อน runner โหลด medusa-config
// endpoint ควบคุม (`/__control/*`) ดูหัวไฟล์ของ server.mjs
import { spawn, type ChildProcess } from "child_process"
import path from "path"

/** key ปลอมสำหรับทดสอบเท่านั้น (ไม่ใช่ key จริงของ Xendit) — mock ตรวจ Basic auth ด้วยค่านี้ */
export const XENDIT_TEST_SECRET_KEY = "xnd_development_xendit_mock_only"
export const XENDIT_TEST_WEBHOOK_TOKEN = "xendit-mock-callback-token"

/** เลขบัญชีทดสอบของ Xendit test mode → ผลที่ GET ได้ (อื่น = SUCCEEDED) */
export const XENDIT_TEST_ACCOUNTS = {
  INVALID_DESTINATION: "121212",
  REJECTED_BY_CHANNEL: "999999",
  TEMPORARY_TRANSFER_ERROR: "123456",
  TRANSFER_ERROR: "98018521",
} as const

const SERVER = path.resolve(__dirname, "../../../../tools/xendit-mock/server.mjs")

export type XenditMockPayout = Record<string, any> & { payout_id: string; status: string; reference_id: string }

export type FailNextOptions = {
  /** "after" = บันทึก payout แล้วค่อยล้ม (Xendit รับแล้วแต่เราไม่ได้คำตอบ); "before" = ล้มก่อนบันทึก (ค่าเริ่มต้น "after") */
  when?: "before" | "after"
  /** HTTP status ที่ตอบ (เช่น 503, 500, 429, 400); ไม่ใส่ = ตอบปกติหลังหน่วง */
  status?: number
  delay_ms?: number
  /** request ที่จะโดน: create (ค่าเริ่มต้น), get หรือ any */
  on?: "create" | "get" | "any"
  error_code?: string
}

export type SetStatusOptions = { failure_code?: string; webhook?: boolean; token?: string; event?: string }

export type XenditMock = {
  baseUrl: string
  child: ChildProcess
  stop: () => Promise<void>
  /** ล้าง payout/สถิติ/fail-next/balance; `keep_webhook: true` คง webhook_url + callback_token */
  reset: (options?: { keep_webhook?: boolean }) => Promise<void>
  configure: (config: { webhook_url?: string | null; callback_token?: string; balance?: number | null }) => Promise<void>
  failNext: (options: FailNextOptions) => Promise<void>
  setStatus: (
    payoutId: string,
    status: string,
    options?: SetStatusOptions
  ) => Promise<{ payout: XenditMockPayout; webhook: { status: number } | { error: string } | null }>
  stats: () => Promise<{ creates: Record<string, number>; total_creates: number; gets: number; payouts: number }>
  findByReference: (referenceId: string) => Promise<XenditMockPayout[]>
}

async function control<T>(baseUrl: string, method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${baseUrl}/__control${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`xendit-mock ${method} ${path} → ${res.status} ${text}`)
  return JSON.parse(text) as T
}

export const startXenditMock = (
  options: { secretKey?: string; callbackToken?: string; webhookUrl?: string } = {}
) =>
  new Promise<XenditMock>((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER], {
      env: {
        PATH: process.env.PATH,
        XENDIT_MOCK_PORT: "0",
        XENDIT_MOCK_SECRET_KEY: options.secretKey ?? XENDIT_TEST_SECRET_KEY,
        XENDIT_MOCK_CALLBACK_TOKEN: options.callbackToken ?? XENDIT_TEST_WEBHOOK_TOKEN,
        ...(options.webhookUrl ? { XENDIT_MOCK_WEBHOOK_URL: options.webhookUrl } : {}),
      },
      stdio: ["ignore", "pipe", "inherit"],
    })
    child.once("error", reject)
    child.once("exit", (code) => reject(new Error(`xendit-mock exited with code ${code}`)))
    child.stdout!.setEncoding("utf8").once("data", (line: string) => {
      const match = /listening on (http:\/\/\S+)/.exec(line)
      if (!match) return reject(new Error("xendit-mock did not report its URL"))
      const baseUrl = match[1]
      resolve({
        baseUrl,
        child,
        stop: () =>
          new Promise<void>((done) => {
            child.removeAllListeners("exit")
            if (child.exitCode !== null) return done()
            child.once("exit", () => done())
            child.kill()
          }),
        reset: (opts = {}) => control(baseUrl, "POST", "/reset", opts),
        configure: (config) => control(baseUrl, "POST", "/config", config),
        failNext: (opts) => control(baseUrl, "POST", "/fail-next", opts),
        setStatus: (payoutId, status, opts = {}) =>
          control(baseUrl, "POST", `/payouts/${encodeURIComponent(payoutId)}/status`, { status, ...opts }),
        stats: () => control(baseUrl, "GET", "/stats"),
        findByReference: async (referenceId) =>
          (
            await control<{ payouts: XenditMockPayout[] }>(
              baseUrl,
              "GET",
              `/payouts?reference_id=${encodeURIComponent(referenceId)}`
            )
          ).payouts,
      })
    })
  })

/**
 * ตั้ง XENDIT_SECRET_KEY + XENDIT_WEBHOOK_TOKEN + XENDIT_API_BASE_URL ก่อน runner บูต และปิด mock หลังจบไฟล์
 * คืน getter ของ mock (ใช้ได้หลัง beforeAll)
 * - ก่อนทุก test helper เรียก `reset({ keep_webhook: true })` ให้เอง (คู่กับ medusaIntegrationTestRunner ที่ reset DB ทุก test —
 *   payout ใน mock ต้องไม่ค้างข้าม test) แต่คง webhook_url ไว้
 * - ตั้ง URL webhook ของ backend ครั้งเดียวด้วย `mock().configure({ webhook_url: `${api.defaults.baseURL}/hooks/xendit/payout` })`
 *   (ใน beforeEach ของ testSuite ก็ได้ — ค่าเดิมซ้ำไม่มีผล); ถ้าเรียก `reset()` เองโดยไม่ keep_webhook ต้อง configure ใหม่
 * - จำลอง timeout ด้วย `failNext({ delay_ms })` > timeout ของ client — ตั้ง `XENDIT_HTTP_TIMEOUT_MS` (XP-1) ให้สั้นในไฟล์ test เพื่อไม่ต้องรอ 15 วิ
 */
export function useXenditMock() {
  let mock: XenditMock | undefined
  const keys = ["XENDIT_SECRET_KEY", "XENDIT_WEBHOOK_TOKEN", "XENDIT_API_BASE_URL"] as const
  const original = Object.fromEntries(keys.map((k) => [k, process.env[k]]))
  beforeAll(async () => {
    mock = await startXenditMock()
    process.env.XENDIT_SECRET_KEY = XENDIT_TEST_SECRET_KEY
    process.env.XENDIT_WEBHOOK_TOKEN = XENDIT_TEST_WEBHOOK_TOKEN
    process.env.XENDIT_API_BASE_URL = mock.baseUrl
  })
  beforeEach(async () => {
    await mock?.reset({ keep_webhook: true })
  })
  afterAll(async () => {
    await mock?.stop()
    for (const k of keys) {
      if (original[k] === undefined) delete process.env[k]
      else process.env[k] = original[k]
    }
  })
  return () => {
    if (!mock) throw new Error("xendit-mock not started — call useXenditMock() at the top level of the test file")
    return mock
  }
}
