import { BACKEND_URL } from "./fixtures"

// SEC-2a (spec 07 กฎข้อ 30a, ADR-040): ที่เดียวที่อ่าน credential admin ของ e2e และ login กับ backend — ใช้ Node global fetch
// ไม่ใช้ request/page/context ของ Playwright เพราะค่าที่ส่งเข้า API ของ Playwright ลง trace (HAR postData) และชื่อ step ของ
// HTML report (`Fill "<ค่า>"`) ซึ่ง CI อัปโหลดเป็น artifact ของ repo public

const TIMEOUT_MS = 30_000
// ชื่อ cookie session ของ Medusa: `sessionOptions?.name ?? "connect.sid"` (`@medusajs/framework` http/express-loader) —
// medusa-config.ts ไม่ตั้ง sessionOptions.name
const SESSION_COOKIE = "connect.sid"

const env = (key: string, fallback: string) => {
  const value = process.env[key] || process.env[fallback]
  if (!value) throw new Error(`ต้องตั้ง env ${key} หรือ ${fallback} สำหรับ e2e`)
  return value
}

/** ตัดค่า secret (รูปดิบ, JSON-escape, encodeURIComponent) และ header auth ออกจากข้อความ error (backend อาจ echo ค่ากลับใน body) */
const redact = (text: string, secrets: string[]) =>
  secrets
    .filter(Boolean)
    .flatMap((secret) => [secret, JSON.stringify(secret).slice(1, -1), encodeURIComponent(secret)])
    .reduce((acc, form) => acc.split(form).join("[REDACTED]"), text)
    .replace(/bearer\s+\S+/gi, "[REDACTED]")
    .replace(/authorization/gi, "[REDACTED]")

async function post(path: string, init: { headers: Record<string, string>; body?: string }, secrets: string[]) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method: "POST",
    // Node fetch ไม่มี timeout เอง — backend ค้างให้ล้มเร็วพร้อม method/path
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: init.headers,
    body: init.body,
  })
  if (!res.ok) {
    throw new Error(redact(`admin auth POST ${path} → ${res.status} ${await res.text()}`, secrets))
  }
  return res
}

/** body JSON ของ 2xx — parse ไม่ได้ → Error ที่ redact แล้ว (SyntaxError ของ JSON.parse ยกข้อความ body มาด้วย) */
async function json<T>(res: Response, path: string, secrets: string[]): Promise<T> {
  const text = await res.text()
  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error(redact(`admin auth POST ${path} → ${res.status} body ไม่ใช่ JSON: ${text.slice(0, 200)}`, secrets))
  }
}

/** JWT ของ admin จาก `POST /auth/user/emailpass` (emailpass provider ของ Medusa) */
export async function adminToken(): Promise<string> {
  const email = env("E2E_ADMIN_EMAIL", "SEED_ADMIN_EMAIL")
  const password = env("E2E_ADMIN_PASSWORD", "SEED_ADMIN_PASSWORD")
  const res = await post(
    "/auth/user/emailpass",
    { headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) },
    [password]
  )
  return (await json<{ token: string }>(res, "/auth/user/emailpass", [password])).token
}

type SessionCookie = {
  name: string
  value: string
  path?: string
  expires?: number
  httpOnly: boolean
  secure: boolean
  sameSite?: "Strict" | "Lax" | "None"
}

/** แปลง `Set-Cookie` หนึ่งค่าเป็น cookie แบบที่ `BrowserContext.addCookies` รับ (expires เป็นวินาที unix) */
function parseSetCookie(header: string): SessionCookie {
  const [pair, ...attrs] = header.split(";").map((part) => part.trim())
  const eq = pair.indexOf("=")
  const cookie: SessionCookie = { name: pair.slice(0, eq), value: pair.slice(eq + 1), httpOnly: false, secure: false }
  let maxAge: number | undefined
  for (const attr of attrs) {
    const [rawKey, ...rest] = attr.split("=")
    const key = rawKey.toLowerCase()
    const value = rest.join("=")
    if (key === "path") cookie.path = value
    else if (key === "expires") cookie.expires = Date.parse(value) / 1000
    else if (key === "max-age") maxAge = Number(value)
    else if (key === "httponly") cookie.httpOnly = true
    else if (key === "secure") cookie.secure = true
    else if (key === "samesite") {
      const same = value.toLowerCase()
      cookie.sameSite = same === "strict" ? "Strict" : same === "none" ? "None" : "Lax"
    }
  }
  // RFC 6265: Max-Age มาก่อน Expires
  if (maxAge !== undefined) cookie.expires = Math.floor(Date.now() / 1000) + maxAge
  return cookie
}

/**
 * cookie session ของ dashboard: `POST /auth/session` ด้วย Bearer (แบบที่ js-sdk ของ dashboard ทำหลัง login) — คืน cookie `connect.sid` ที่มีค่า/attribute
 * ตามที่ backend ตอบ; ส่ง `x-forwarded-proto: https` แบบ `ADMIN_UI_OPTIONS` เพราะ `medusa start` (production) ตั้ง cookie เป็น Secure
 * และเชื่อ proxy — ไม่งั้น express-session ไม่ส่ง Set-Cookie บน http
 */
export async function adminSessionCookie(): Promise<SessionCookie> {
  const token = await adminToken()
  const res = await post(
    "/auth/session",
    { headers: { authorization: `Bearer ${token}`, "x-forwarded-proto": "https" } },
    [token]
  )
  const cookies = res.headers.getSetCookie().map(parseSetCookie)
  const session = cookies.find((cookie) => cookie.name === SESSION_COOKIE)
  if (!session) {
    const names = cookies.map((cookie) => cookie.name).join(", ") || "ไม่มี"
    throw new Error(`admin auth POST /auth/session: ไม่มี Set-Cookie ${SESSION_COOKIE} (ได้: ${names})`)
  }
  return session
}
