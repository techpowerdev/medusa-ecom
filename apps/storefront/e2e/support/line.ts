import crypto from "node:crypto"

import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"
import { Client } from "pg"

import { BACKEND_URL, expect } from "./fixtures"

// LINE-6a (spec 11 Test plan): ตัวช่วยของ e2e LINE — id_token ของ verify จำลอง (`tools/line-mock/server.mjs`) และ stub LIFF
// (`src/lib/line/liff-stub.ts` — build ที่ตั้ง NEXT_PUBLIC_LIFF_STUB=true) ที่อ่านพฤติกรรมจาก `window.__LIFF_STUB__`

/** พฤติกรรมของ stub (ชื่อ field ตรงกับ `LiffStubConfig` ใน liff-stub.ts) */
export type LiffStubConfig = {
  /** true = จำลองใน LINE app (ล็อกอินอยู่แล้ว ไม่มี liff.login); false = browser ภายนอก */
  inClient?: boolean
  /** id_token ที่ getIDToken คืนหลังล็อกอิน (null = LINE ไม่ให้ token) */
  idToken?: string | null
  /** ผลของ liff.login บน browser ภายนอก: success = กลับ redirectUri แบบล็อกอินแล้ว, cancel = กลับแบบยังไม่ล็อกอิน */
  login?: "success" | "cancel"
  /** LINE-6c (กฎ 15): ผลของ liff.getFriendship — ค่า = resolve, "throw" = reject, "hang" = ไม่ตอบ (ไม่ตั้ง = `{ friendFlag: false }`) */
  friendship?: { friendFlag: unknown } | "throw" | "hang"
  /** LINE-6c: true = secondary redirect ของ init (liff.state) รอ `releaseLiffRedirect(page)` */
  holdRedirect?: boolean
}

/** ปล่อย secondary redirect ที่ stub หน่วงไว้ด้วย `holdRedirect` */
export async function releaseLiffRedirect(page: Page) {
  await page.evaluate(() => {
    ;(window as unknown as { __LIFF_STUB_RELEASE__?: boolean }).__LIFF_STUB_RELEASE__ = true
  })
}

export type LiffCall = { name: string; args: unknown[] }

/** key ของ sessionStorage ที่ stub บันทึกสถานะ + การเรียก (คงอยู่ข้าม navigation ของ liff.login) */
const STUB_STATE_KEY = "__liff_stub_state__"

/** id_token ที่ verify จำลองยอมรับ: "mock." + base64url(JSON) — ไม่ใช่ token จริงของ LINE */
export const mockIdToken = (claims: { sub: string; name?: string; email?: string; exp?: number }) =>
  `mock.${Buffer.from(JSON.stringify(claims)).toString("base64url")}`

/** id_token ที่ verify จำลองปฏิเสธ (หมดอายุ) */
export const expiredIdToken = () => mockIdToken({ sub: `U${crypto.randomBytes(8).toString("hex")}`, exp: 1 })

export async function installLiffStub(context: BrowserContext | Page, config: LiffStubConfig) {
  await context.addInitScript((cfg) => {
    ;(window as unknown as { __LIFF_STUB__: unknown }).__LIFF_STUB__ = cfg
  }, config)
}

/** การเรียก LIFF ทั้งหมดของ tab นี้ (ตามลำดับ) */
export async function liffCalls(page: Page): Promise<LiffCall[]> {
  return page.evaluate((key) => JSON.parse(sessionStorage.getItem(key) ?? "{}").calls ?? [], STUB_STATE_KEY)
}

export const callsNamed = (calls: LiffCall[], name: string) => calls.filter((c) => c.name === name)

/** `token` = token ของ customer (actor_id ตั้งแล้ว) ใช้ตั้ง session/สร้าง cart แทน browser */
export type LineCustomer = { email: string; sub: string; idToken: string; token: string }

/**
 * customer ที่ผูก LINE แล้ว: แลก id_token ของ verify จำลองที่ `POST /auth/customer/line` (ได้ token `actor_id = ""`)
 * แล้วสร้าง customer ด้วยอีเมลจาก LINE (Medusa เทียบกับ `user_metadata.email`) — identity ผูก customer นี้
 */
export async function createLineCustomer(request: APIRequestContext, pk: string): Promise<LineCustomer> {
  const sub = `U${crypto.randomBytes(16).toString("hex")}`
  const email = `e2e-line6a-${Date.now()}-${crypto.randomInt(1e6)}@example.com`
  const idToken = mockIdToken({ sub, name: "ลูกค้า LINE", email })
  const auth = await request.post(`${BACKEND_URL}/auth/customer/line`, { data: { id_token: idToken } })
  expect(auth.status(), "แลก id_token ของ verify จำลองได้").toBe(200)
  const created = await request.post(`${BACKEND_URL}/store/customers`, {
    headers: { authorization: `Bearer ${(await auth.json()).token}`, "x-publishable-api-key": pk },
    data: { email, first_name: "ลูกค้า LINE" },
  })
  expect(created.status(), "สร้าง customer จาก identity LINE").toBe(200)
  // แลกซ้ำหลังสร้าง customer → token ที่มี actor_id (token แรกออกก่อนมี customer)
  const login = await request.post(`${BACKEND_URL}/auth/customer/line`, { data: { id_token: idToken } })
  expect(login.status(), "แลก id_token หลังสร้าง customer").toBe(200)
  return { email, sub, idToken, token: (await login.json()).token }
}

/**
 * LINE-6c (AC-343): บันทึกทุกครั้งที่หน้าใดตั้ง `window.__LIFF_LOADED__` (liff-client.ts ตั้งหลังโหลด SDK) ลง sessionStorage
 * พร้อม path + query ของหน้านั้น — อ่านได้แม้หน้าถูกพาไปหน้าอื่นแล้ว (secondary redirect ของ liff.state)
 */
const LIFF_LOADED_KEY = "__liff_loaded_pages__"

export async function probeLiffLoaded(context: BrowserContext) {
  await context.addInitScript((key) => {
    let loaded: unknown
    Object.defineProperty(window, "__LIFF_LOADED__", {
      configurable: true,
      get: () => loaded,
      set: (value) => {
        loaded = value
        const pages = JSON.parse(sessionStorage.getItem(key) ?? "[]")
        pages.push(`${location.pathname}${location.search}`)
        sessionStorage.setItem(key, JSON.stringify(pages))
      },
    })
  }, LIFF_LOADED_KEY)
}

/** หน้า (path + query) ที่โหลด LIFF ใน tab นี้ตามลำดับ */
export async function liffLoadedPages(page: Page): Promise<string[]> {
  return page.evaluate((key) => JSON.parse(sessionStorage.getItem(key) ?? "[]"), LIFF_LOADED_KEY)
}

/** `user_metadata` ของ provider identity `line` ของ LINE user นี้ จาก DB ของ Medusa (CI ตั้ง DATABASE_URL ให้ job e2e) */
export async function lineIdentityMetadata(sub: string): Promise<Record<string, unknown> | null> {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const { rows } = await db.query(
      "select user_metadata from provider_identity where provider = 'line' and entity_id = $1 and deleted_at is null",
      [sub]
    )
    return rows[0]?.user_metadata ?? null
  } finally {
    await db.end()
  }
}

/** LINE-6c (AC-349): `customer_id` ของ cart จาก DB ของ Medusa (store API ไม่คืน owner) */
export async function cartCustomerId(cartId: string): Promise<string | null> {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    return (await db.query("select customer_id from cart where id = $1", [cartId])).rows[0]?.customer_id ?? null
  } finally {
    await db.end()
  }
}

/**
 * LINE-6b (AC-337): OTP 6 หลักล่าสุดที่ส่งถึงอีเมลนี้ — อ่าน notification ผ่าน admin API แล้วถอด `data.code` (ciphertext แบบ EV-4 — spec 11 กฎ 7c)
 * กุญแจ = HMAC-SHA256(JWT_SECRET, "line-otp-enc-v1") แบบ `apps/backend/src/lib/auth-providers.ts` (backend นอก production ไม่ตั้ง → "supersecret")
 * ถอดแบบ `decryptSecret` ของ `apps/backend/src/modules/evoucher/utils/crypto.ts` (AES-256-GCM, กุญแจย่อย HKDF "evoucher:enc:v1")
 * — import ข้าม app ไม่ได้ จึงเขียนซ้ำเฉพาะส่วนถอด; ห้าม log/ใส่ OTP หรืออีเมลในข้อความ expect (กฎ 30d4 spec 07)
 */
export function decryptLineOtp(ciphertext: string): string {
  const secret = process.env.JWT_SECRET || "supersecret"
  // Uint8Array ล้วน — Buffer ของ @types/node รุ่นนี้ไม่เข้ากับ type ของ crypto
  const key = new Uint8Array(crypto.createHmac("sha256", secret).update("line-otp-enc-v1").digest())
  const [version, payload] = ciphertext.split(":", 2)
  if (version !== "v1" || !payload) throw new Error("OTP ciphertext ผิดรูปแบบ")
  const raw = new Uint8Array(Buffer.from(payload, "base64url"))
  const encKey = new Uint8Array(crypto.hkdfSync("sha256", key, new Uint8Array(0), "evoucher:enc:v1", 32))
  const decipher = crypto.createDecipheriv("aes-256-gcm", encKey, raw.subarray(0, 12))
  decipher.setAuthTag(raw.subarray(12, 28))
  return decipher.update(raw.subarray(28), undefined, "utf8") + decipher.final("utf8")
}

type OtpNotification = { id: string; template: string; data: { code?: string } | null; created_at: string }

/** notification OTP ของอีเมลนี้ (ใหม่สุดก่อน) */
async function otpNotifications(request: APIRequestContext, admin: Record<string, string>, email: string) {
  const res = await request.get(
    `${BACKEND_URL}/admin/notifications?channel=email&to=${encodeURIComponent(email)}&fields=id,template,data,created_at&order=-created_at&limit=20`,
    { headers: admin }
  )
  expect(res.status(), "อ่าน notification ผ่าน admin API").toBe(200)
  return ((await res.json()).notifications as OtpNotification[]).filter((n) => n.template === "line-email-otp")
}

/** รอ OTP ฉบับที่ `count` (นับรวม) ถึงอีเมลนี้ — subscriber ส่งแบบ async — แล้วคืน OTP ของฉบับล่าสุด */
export async function waitLineOtp(request: APIRequestContext, admin: Record<string, string>, email: string, count = 1) {
  let latest: OtpNotification | undefined
  await expect
    .poll(
      async () => {
        const list = await otpNotifications(request, admin, email)
        latest = list[0]
        return list.length
      },
      { message: "รออีเมล OTP", timeout: 30_000 }
    )
    .toBeGreaterThanOrEqual(count)
  const code = decryptLineOtp(String(latest?.data?.code ?? ""))
  expect(/^[0-9]{6}$/.test(code), "OTP เป็นเลข 6 หลัก").toBe(true)
  return code
}

/** id_token ของ LINE user ใหม่ (ยังไม่มี identity) — `email` ไม่ใส่ = LINE ไม่ส่งอีเมล */
export const newLineUser = (email?: string) => {
  const sub = `U${crypto.randomBytes(16).toString("hex")}`
  return { sub, idToken: mockIdToken({ sub, name: "ลูกค้า LINE ใหม่", ...(email ? { email } : {}) }) }
}
