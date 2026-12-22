import type { PortalPayout, PortalWithdrawable, WithdrawFailure } from "@lib/data/affiliate-portal"
import { convertToLocale } from "@lib/util/money"

// XP-9 (spec 12 กฎ 5, 6, 14; ADR-014): ข้อความไทยของการถอนและสถานะ payout ใน portal

/** U+2060 WORD JOINER — ไม่มีความกว้าง ห้ามตัดบรรทัดทั้งสองข้าง (เขียนเป็น escape ไม่ใส่อักขระดิบ — spec 12 กฎ 38) */
const WJ = "\u2060"

/** ข้อความ error ตามเหตุที่ `requestAffiliateWithdrawal` คืน (มาจาก `code` ของ XP-4 — ADR-028) */
export const WITHDRAW_ERROR_MESSAGES: Record<WithdrawFailure, string> = {
  // XP-N12 กฎ 35: ไม่ชวนให้ยืนยัน — ยอดใหม่อาจถอนไม่ได้ (notice + ปุ่มปิด กฎ 31)
  // XP-N15 กฎ 38: WJ กันพจนานุกรมตัดคำของ browser แยก "ตรวจ / สอบ" ข้ามบรรทัด (dialog ที่ 375) — เช่นเดียวกับ unavailable
  amount_changed: `ยอดที่ถอนได้เปลี่ยนไปแล้ว กรุณาตรวจ${WJ}สอบยอดใหม่`,
  in_progress: "มีคำขอถอนที่รอดำเนินการอยู่แล้ว",
  below_minimum: "ยอดที่ถอนได้ต่ำกว่าขั้นต่ำ",
  above_maximum: "ยอดสุทธิเกินเพดานการโอนต่อครั้ง กรุณาติดต่อร้าน",
  // KYC-6c1 (spec 13 UI "การ์ดถอน"): ข้อมูลผู้รับเงินอยู่ใน profile ที่ affiliate กรอกเองและแอดมินตรวจ (แอดมินแก้แทนไม่ได้ — คำตัดสินข้อ 11)
  payout_info_required: "กรุณากรอกข้อมูลผู้รับเงินให้ครบและรอแอดมินตรวจก่อนถอน",
  unavailable: `ขณะนี้ยังถอนเงินไม่ได้ กรุณาลองใหม่ภาย${WJ}หลัง`,
  not_active: "บัญชีของคุณถอนเงินไม่ได้ในขณะนี้",
  failed: "ขอถอนไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
}

/** XP-N20 (owner 2026-12-21): ยอดถึงขั้นต่ำแต่หักภาษีและค่าธรรมเนียมแล้วไม่เหลือ */
export const NO_NET_MESSAGE = "หลังหักภาษี ณ ที่จ่ายและค่าธรรมเนียมแล้วไม่เหลือยอดให้โอน"

export type WithdrawNoticeReason = "in_progress" | "payout_info" | "below_minimum" | "no_net" | "above_maximum"

/** แสดงเงินจาก API (string ทศนิยม/number) — จัดรูปแบบเท่านั้น ไม่คำนวณ (กฎ 6) */
export const formatMoney = (value: string | number | null, currency: string) =>
  value === null ? "–" : convertToLocale({ amount: Number(value), currency_code: currency })

/** a < b ของ string ทศนิยมไม่ติดลบ แบบตรงตัว (ไม่ผ่าน float) */
export const decimalLessThan = (a: string, b: string) => {
  const [ai, af = ""] = a.split(".")
  const [bi, bf = ""] = b.split(".")
  const width = Math.max(af.length, bf.length)
  const int = (s: string) => s.replace(/^0+(?=\d)/, "")
  const x = int(ai) + af.padEnd(width, "0")
  const y = int(bi) + bf.padEnd(width, "0")
  return x.length !== y.length ? x.length < y.length : x < y
}

/**
 * สถานะที่ถอนไม่ได้ (กฎ 4, 5, 7, 26) — null = แสดงปุ่มถอน; ลำดับ: คำขอค้าง → ข้อมูลบัญชี → ต่ำกว่าขั้นต่ำ → ไม่เหลือยอดให้โอน → เกินเพดาน
 * XP-N20 (owner 2026-12-21, กฎ 43c/43f): ยอดถึงขั้นต่ำแต่ภาษี + ค่าธรรมเนียม ≥ ยอด → API คืน net_amount null → "no_net"
 */
export const withdrawNoticeReason = (q: PortalWithdrawable): WithdrawNoticeReason | null =>
  q.open_payout_id
    ? "in_progress"
    : !q.payout_ready || !q.destination_hint
      ? "payout_info"
      : decimalLessThan(q.amount, q.minimum)
        ? "below_minimum"
        : q.net_amount === null
          ? "no_net"
          : decimalLessThan(q.maximum_net, q.net_amount)
            ? "above_maximum"
            : null

/** กฎ 33(a) (XP-N10): error ที่ความหมายเดียวกับ notice — dialog แสดงแค่ notice เมื่อคู่กัน (ข้อความเดียวต่อเหตุ) */
const ERROR_NOTICE: Partial<Record<WithdrawFailure, WithdrawNoticeReason>> = {
  in_progress: "in_progress",
  below_minimum: "below_minimum",
  above_maximum: "above_maximum",
  payout_info_required: "payout_info",
}

export const errorDuplicatesNotice = (error: WithdrawFailure, notice: WithdrawNoticeReason | null) =>
  // POST ตอบ BELOW_MINIMUM ทั้งยอดต่ำกว่าขั้นต่ำและยอดสุทธิ ≤ 0 (กฎ 43c) — ซ้ำกับ notice ทั้งสองเหตุ
  notice !== null && (ERROR_NOTICE[error] === notice || (error === "below_minimum" && notice === "no_net"))

export const withdrawNoticeMessage = (reason: WithdrawNoticeReason, q: PortalWithdrawable) =>
  reason === "in_progress"
    ? "คุณมีคำขอถอนที่รอดำเนินการอยู่ ขอถอนใหม่ได้เมื่อคำขอเดิมเสร็จสิ้น"
    : reason === "payout_info"
      ? // KYC-6c1: ไม่ครบ/ยังไม่ verified (spec 13 กฎ 8) — การ์ดมีลิงก์ affiliate-withdraw-payee-link ไปหน้าโปรไฟล์
        "กรุณากรอกข้อมูลผู้รับเงินให้ครบและรอแอดมินตรวจก่อนถอน"
      : reason === "no_net"
        ? NO_NET_MESSAGE
        : reason === "above_maximum"
          ? // XP-N14 กฎ 37f: เพดานตามชนิดปลายทางจาก maximum_net ของ API (ไม่ hard-code); error จาก POST คงข้อความเดิมไม่มีตัวเลข
            `ยอดสุทธิเกินเพดานการโอนต่อครั้งของบัญชีนี้ (สูงสุด ${formatMoney(q.maximum_net, q.currency_code)}) กรุณาติดต่อร้าน`
          : `ถอนได้เมื่อยอดถึงขั้นต่ำ ${formatMoney(q.minimum, q.currency_code)}`

const NBSP = "\u00a0"

/** "กสิกรไทย ••••⍽7890" — label = ชื่อธนาคาร (กฎ 41d) (⍽ = U+00A0 ไม่ตัดบรรทัด — กฎ 34, owner 2026-12-19) — ไม่มีเลขเต็ม (กฎ 6) */
export const destinationText = (hint: NonNullable<PortalWithdrawable["destination_hint"]>) =>
  `${hint.label} ••••${NBSP}${hint.account_last4}`

const XENDIT_STATUS_LABEL: Record<PortalPayout["status"], string> = {
  draft: "รอจ่าย",
  requested: "รอแอดมินอนุมัติ",
  processing: "กำลังโอน",
  paid: "โอนแล้ว",
  failed: "โอนไม่สำเร็จ",
  rejected: "ถูกปฏิเสธ",
  reversed: "ถูกตีกลับ",
}

/** ป้ายสถานะไทยของแถว payout — manual คงข้อความเดิมของ spec 05 (รอจ่าย/จ่ายแล้ว) */
export const payoutStatusLabel = (p: Pick<PortalPayout, "status" | "method">) =>
  p.method !== "xendit" && p.status === "paid" ? "จ่ายแล้ว" : XENDIT_STATUS_LABEL[p.status]

const DESTINATION_FAILURES = new Set(["INVALID_DESTINATION", "ACCOUNT_NAME_MISMATCH"])

/**
 * เหตุของแถว `failed` (spec 12 หัวข้อ Storefront) — สถานะอื่น → null
 * XP-N38 กฎ 38(c): WJ ผูก "ถูก+ต้อง" และ "ติดต่อ+ร้าน" — คอลัมน์สถานะแคบที่ < 640px เคยตัดกลางคำ (ข้อความที่สองวัดแล้วไม่ตัดกลางคำ)
 */
export const payoutFailureMessage = (p: Pick<PortalPayout, "status" | "failure_code">) =>
  p.status !== "failed"
    ? null
    : p.failure_code && DESTINATION_FAILURES.has(p.failure_code)
      ? `ข้อมูลบัญชีไม่ถูก${WJ}ต้อง กรุณาติดต่อ${WJ}ร้าน`
      : "โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้"
