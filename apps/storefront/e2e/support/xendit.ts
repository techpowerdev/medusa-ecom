import { BACKEND_URL, expect } from "./fixtures"

// spec 12 (XP-8b, XP-N2): ตัวช่วยของ e2e ที่ใช้ Xendit จำลอง (`tools/xendit-mock/server.mjs` — ci.yml step "Start Xendit mock")
// backend ชี้ mock ด้วย XENDIT_API_BASE_URL (ค่าเดียวกัน) — endpoint ควบคุม `/__control/*` ไม่มี auth
// ไม่คืน/ไม่ log body ของ payout ใน title ของ step หรือข้อความ expect (มีเลขบัญชี — กฎ 17, spec 07 กฎ 30d4)

export const XENDIT_MOCK_URL = process.env.XENDIT_API_BASE_URL

/** เรียก endpoint ควบคุมของ mock (body = POST, ไม่มี body = GET) แล้วคืน JSON */
export async function xenditMockControl<T = unknown>(path: string, body?: unknown): Promise<T> {
  expect(XENDIT_MOCK_URL, "ต้องตั้ง XENDIT_API_BASE_URL (Xendit จำลอง — ci.yml)").toBeTruthy()
  const res = await fetch(`${XENDIT_MOCK_URL}/__control${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  expect(res.status, `xendit mock ${path.split("?")[0]}`).toBe(200)
  return (await res.json()) as T
}

/**
 * XP-N2: ให้ Xendit จำลองตั้งสถานะ payout ที่ backend ส่งไปแล้ว (หาด้วย reference_id = id ของ payout เรา)
 * แล้วส่ง webhook จริงถึง `/hooks/xendit/payout` (token = XENDIT_WEBHOOK_TOKEN ของ mock) — backend ตอบ 200 หลัง apply สถานะเสร็จ
 */
export async function settleXenditPayout(payoutId: string, status: "SUCCEEDED" | "FAILED", failureCode?: string) {
  await xenditMockControl("/config", { webhook_url: `${BACKEND_URL}/hooks/xendit/payout` })
  const { payouts } = await xenditMockControl<{ payouts: { payout_id: string }[] }>(
    `/payouts?reference_id=${encodeURIComponent(payoutId)}`
  )
  expect(payouts, "Xendit จำลองได้รับคำสั่งโอนของ payout นี้ 1 รายการ").toHaveLength(1)
  const { webhook } = await xenditMockControl<{ webhook: { status?: number; error?: string } | null }>(
    `/payouts/${encodeURIComponent(payouts[0].payout_id)}/status`,
    { status, ...(failureCode ? { failure_code: failureCode } : {}) }
  )
  expect(webhook, "webhook ถึง backend และตอบ 200").toEqual({ status: 200 })
}
