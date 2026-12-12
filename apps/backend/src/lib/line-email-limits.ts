// LINE-3b (spec 11 กฎ 7b, ADR-048 D9): เพดานการขอ OTP ยืนยันอีเมลของ identity LINE
// ทุกเพดานนับในกรอบ 24 ชม. จึงหายเองเมื่อครบ 24 ชม. (ขั้นกู้คืนใน production.md — AC-345)
export const LINE_EMAIL_WINDOW_MS = 24 * 60 * 60 * 1000
const RESEND_AFTER_MS = 120 * 1000
const MAX_EMAILS_PER_IDENTITY = 3
const MAX_REQUESTS_PER_EMAIL = 5
const MAX_OTHER_IDENTITIES = 2

export type LineEmailRequestRow = {
  entity_id: string
  requested_at: Date | string
  provider_metadata?: Record<string, unknown> | null
}

export type LineEmailRequestState = {
  /** อีเมลที่ normalize แล้ว */
  email: string
  /** แถว `line_email` ทั้งหมดของ identity ผู้เรียก */
  ownRows: LineEmailRequestRow[]
  /** จำนวน identity อื่นที่ขอ OTP ให้อีเมลนี้ภายใน 24 ชม. */
  otherIdentities: number
  now: number
}

export function lineEmailRequestLimited({ email, ownRows, otherIdentities, now }: LineEmailRequestState): boolean {
  const recent = ownRows.filter((r) => now - new Date(r.requested_at).getTime() < LINE_EMAIL_WINDOW_MS)
  // (1) ต่อ identity: อีเมลต่างกันไม่เกิน 3
  if (new Set([...recent.map((r) => r.entity_id), email]).size > MAX_EMAILS_PER_IDENTITY) {
    return true
  }
  const existing = ownRows.find((r) => r.entity_id === email)
  if (existing) {
    // ขอซ้ำอีเมลเดิมได้เมื่อครั้งล่าสุดเก่ากว่า 120 วิ
    if (now - new Date(existing.requested_at).getTime() < RESEND_AFTER_MS) {
      return true
    }
    // ไม่เกิน max_requests ต่ออีเมลในกรอบของ provider (request_count นับใหม่เมื่อกรอบเก่ากว่า 24 ชม.)
    const meta = existing.provider_metadata ?? {}
    const windowStart = new Date(String(meta.window_started_at ?? "")).getTime()
    if (now - windowStart < LINE_EMAIL_WINDOW_MS && Number(meta.request_count ?? 0) >= MAX_REQUESTS_PER_EMAIL) {
      return true
    }
  }
  // (2) ต่ออีเมลข้าม identity: รวมผู้เรียก ≤ 3 identity
  return otherIdentities > MAX_OTHER_IDENTITIES
}
