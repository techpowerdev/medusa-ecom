import crypto from "node:crypto"

import type { APIRequestContext, BrowserContext, Page } from "@playwright/test"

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

export type LineCustomer = { email: string; sub: string; idToken: string }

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
  return { email, sub, idToken }
}
