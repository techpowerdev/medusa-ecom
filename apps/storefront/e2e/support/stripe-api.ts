import { stripeE2eMode } from "./stripe-env"

// E2E-SEC-1: ที่เดียวที่อ่าน Stripe secret key (test mode) ของ e2e และเรียก Stripe API — ใช้ Node global fetch
// ไม่ใช้ request/page/context ของ Playwright เพราะ trace (`trace: "on"`, CI อัปโหลดเป็น artifact ของ repo public)
// และ call log ตอน error บันทึก header ทั้งหมด รวม `authorization: Bearer sk_test_…`
const secretKey = () => process.env.STRIPE_API_KEY ?? ""

/** key ไม่ครบใน CI หรือผิดรูปแบบ → throw ตอนโหลด spec (ดู stripe-env.ts) */
export const stripeEnvMode = (publishable: string) =>
  stripeE2eMode({ ci: !!process.env.CI, secret: secretKey(), publishable })

/** ตัด key ออกจากข้อความ (Stripe echo key ที่ผิดกลับมาใน error) */
const redact = (text: string, key: string) =>
  (key ? text.split(key).join("[redacted]") : text).replace(/(sk|rk)_(test|live)_[A-Za-z0-9*]+/g, "[redacted]")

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
  const res = await fetch(`https://api.stripe.com${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    body: form ? new URLSearchParams(form).toString() : undefined,
  })
  const body = await res.text()
  if (!res.ok) {
    throw new Error(redact(`Stripe ${method} ${path} → ${res.status} ${body}`, key))
  }
  return JSON.parse(body) as T
}
