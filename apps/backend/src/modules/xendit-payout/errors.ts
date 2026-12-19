// spec 12 กฎ 11: ผลของการเรียก Xendit ที่ไม่สำเร็จ แยกเป็น
// - "rejected" (ถาวร: HTTP 400/401/403/404 หรือแปลง payout เป็น request ไม่ได้ (`reason: invalid_request` — ไม่ได้ยิง)
//   — Xendit ไม่ได้รับคำสั่ง) → workflow อนุมัติ compensate คืน `requested`
// - "uncertain" (timeout/network/5xx/429/409/อื่น — Xendit อาจรับคำสั่งแล้ว) → คงไว้ `processing` ห้ามคืน entry
// message มีเฉพาะ operation/status/error_code (ไม่มี body ของ Xendit และข้อมูลบัญชี — กฎ 17)
export type XenditPayoutErrorKind = "rejected" | "uncertain"
export type XenditPayoutErrorReason = "http" | "timeout" | "network" | "invalid_response" | "invalid_request"

export class XenditPayoutError extends Error {
  readonly kind: XenditPayoutErrorKind
  readonly reason: XenditPayoutErrorReason
  readonly status?: number
  readonly error_code?: string
  /**
   * HTTP 409 ทุก error_code (รวมไม่มีรหัส/body อ่านไม่ได้): create ใช้ idempotency key = payout id จึงแปลว่า Xendit มีรายการของ key นี้แล้ว
   * — เสี่ยงจ่ายซ้ำ (กฎ 11, 24 — XP-N5; ADR-050 D5)
   */
  readonly duplicate: boolean

  constructor(
    operation: "create" | "get",
    detail: {
      kind: XenditPayoutErrorKind
      reason: XenditPayoutErrorReason
      status?: number
      error_code?: string
      /** คำอธิบายคงที่จากโค้ดของเรา (ห้ามใส่ค่าจาก input/response) */
      note?: string
    }
  ) {
    const parts = [detail.status !== undefined ? `HTTP ${detail.status}` : detail.reason, detail.error_code, detail.note].filter(Boolean)
    super(`Xendit ${operation} payout ${detail.kind}: ${parts.join(" ")}`)
    this.name = "XenditPayoutError"
    this.kind = detail.kind
    this.reason = detail.reason
    this.status = detail.status
    this.error_code = detail.error_code
    this.duplicate = detail.status === 409
  }
}
