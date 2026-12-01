import crypto from "node:crypto"

import type { BrowserContext } from "@playwright/test"

import { BACKEND_URL, expect } from "./fixtures"
import type { Customer } from "./medusa"

// CORE-102 (ย้ายมาใช้ร่วมใน PAY-29 — ผู้ใช้ core-102, core-103, pay-29): จำลอง `_medusa_jwt` ที่ backend ตอบ 401
// (หมดอายุ/เปลี่ยน secret/ถูกเพิกถอน) ด้วย token ที่ payload เหมือนของจริงแต่เซ็นด้วย secret สุ่ม

/** JWT ที่ payload เหมือน token จริงของลูกค้า แต่เซ็นด้วย secret สุ่ม (= secret ถูกเปลี่ยน/token ใช้ไม่ได้) */
const forgeToken = (token: string) => {
  const [header, payload] = token.split(".")
  const signature = crypto
    .createHmac("sha256", crypto.randomBytes(32).toString("hex"))
    .update(`${header}.${payload}`)
    .digest("base64url")
  return `${header}.${payload}.${signature}`
}

/** แทน cookie `_medusa_jwt` ของ browser ด้วย token ที่เซ็นผิด (ยืนยันก่อนว่า backend ตอบ 401) */
export async function staleSession(context: BrowserContext, baseURL: string, customer: Customer) {
  const token = forgeToken(customer.token)
  const res = await context.request.get(`${BACKEND_URL}/store/customers/me`, {
    headers: { authorization: `Bearer ${token}`, "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "" },
  })
  expect(res.status(), "backend ปฏิเสธ token ที่เซ็นด้วย secret อื่น").toBe(401)
  await context.addCookies([{ name: "_medusa_jwt", value: token, url: baseURL }])
}

/** ค่า cookie `_medusa_jwt` ปัจจุบันของ browser (undefined = ถูกล้างแล้ว) */
export const jwtCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((c) => c.name === "_medusa_jwt")?.value
