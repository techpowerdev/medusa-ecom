import { stripeE2eMode } from "./stripe-env"

// SEC-1: ที่เดียวที่อ่าน Stripe secret key (test mode) ของ e2e และเรียก Stripe API — ใช้ Node global fetch
// ไม่ใช้ request/page/context ของ Playwright เพราะ trace (`retain-on-failure` — test ที่ล้ม/flaky, CI อัปโหลดเป็น artifact ของ repo public)
// และ call log ตอน error บันทึก header ทั้งหมด รวม `authorization: Bearer sk_test_…`
const secretKey = () => process.env.STRIPE_API_KEY ?? ""

/** key ไม่ครบใน CI หรือผิดรูปแบบ → throw ตอนโหลด spec (ดู stripe-env.ts) */
export const stripeEnvMode = (publishable: string) =>
  stripeE2eMode({ ci: !!process.env.CI, secret: secretKey(), publishable })

/** ตัด key ออกจากข้อความ (Stripe echo key ที่ผิดกลับมาใน error) */
const redact = (text: string, key: string) =>
  (key ? text.split(key).join("[redacted]") : text).replace(/(sk|rk)_(test|live)_[A-Za-z0-9*]+/g, "[redacted]")

/** ระยะรอก่อนลอง GET ที่ได้ 429 ใหม่ (รวม ~3.75 วิ) */
const GET_RETRY_DELAYS_MS = [250, 500, 1_000, 2_000]

/** เรียก Stripe REST API (`path` เช่น `/v1/payment_intents/pi_…`) — status ไม่ใช่ 2xx → Error ที่มีแค่ method/path/status/body */
export async function stripeApi<T = unknown>(
  method: "GET" | "POST",
  path: string,
  form?: Record<string, string>
): Promise<T> {
  const key = secretKey()
  if (!key.startsWith("sk_test_")) {
    throw new Error(`Stripe ${method} ${path}: ต้องตั้ง STRIPE_API_KEY เป็น Stripe test key (sk_test_) เท่านั้น`)
  }
  if (method === "GET" && form) {
    throw new Error(`Stripe ${method} ${path}: GET ส่ง form ไม่ได้ — ใส่พารามิเตอร์ใน query ของ path`)
  }
  // SFUI-N21 (spec 09 กฎ 135g): GET ที่ได้ 429 (เช่น `lock_timeout` ระหว่าง Stripe ประมวลผล PI เดียวกัน — flaky pay-27 (j) ใน CI #1152)
  // ลองใหม่แบบเว้นระยะตามที่ Stripe แนะนำ; GET อ่านอย่างเดียวจึงทำซ้ำได้ — POST ไม่ลองซ้ำ, status อื่นล้มทันที
  let res: Response
  for (let attempt = 0; ; attempt++) {
    res = await fetch(`https://api.stripe.com${path}`, {
      method,
      // Node fetch ไม่มี timeout เอง (ต่างจาก request ของ Playwright) — Stripe ค้างให้ล้มเร็วพร้อม method/path
      signal: AbortSignal.timeout(30_000),
      headers: {
        authorization: `Bearer ${key}`,
        ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}),
      },
      body: form ? new URLSearchParams(form).toString() : undefined,
    })
    const wait = method === "GET" && res.status === 429 ? GET_RETRY_DELAYS_MS[attempt] : undefined
    if (wait === undefined) break
    await res.body?.cancel()
    await new Promise((r) => setTimeout(r, wait))
  }
  const body = await res.text()
  if (!res.ok) {
    throw new Error(redact(`Stripe ${method} ${path} → ${res.status} ${body}`, key))
  }
  return JSON.parse(body) as T
}
