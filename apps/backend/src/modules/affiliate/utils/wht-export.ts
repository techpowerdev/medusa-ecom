import type { BigNumberRawValue } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"
import { EventEmitter, once } from "events"
import type { WhtPayee } from "./withholding"

// spec 12 กฎ 44 (XP-N21 — Q-KYC-17): CSV รายการจ่ายสำหรับ ภ.ง.ด./50 ทวิ — pure (ไม่ resolve service ใด); เงินผ่าน MathBN
// PII (ชื่อ/tax_id/ที่อยู่ จาก snapshot `wht_payee`) — ห้ามลง log

export const WHT_EXPORT_COLUMNS = [
  "payout_id",
  "method",
  "status",
  "paid_at",
  "first_name",
  "last_name",
  "tax_id",
  "address",
  "amount",
  "wht_rate",
  "wht_amount",
  "fee",
  "net_amount",
] as const

/** กฎ 44 (owner 2026-12-21 เฉพาะ paid): ช่วง [paid_from, paid_to) — route ใช้ตรงๆ และ integration AC-454 สร้าง EXPLAIN จากค่านี้ (AC-461) */
export const whtExportFilters = (paid_from: Date, paid_to: Date) => ({
  status: "paid",
  paid_at: { $gte: paid_from, $lt: paid_to },
})

/** ลำดับคงที่ให้แบ่งหน้าด้วย skip ได้ไม่ซ้ำ/ไม่หล่น (AC-461) */
export const WHT_EXPORT_ORDER = { paid_at: "ASC", id: "ASC" } as const

/** ชื่อ log เมื่อ stream ล้มหลังเริ่มเขียน (AC-462) — log เฉพาะ code ไม่มี PII */
export const WHT_EXPORT_STREAM_FAILED_LOG = "affiliate_wht_export_stream_failed"

/** BOM ของ UTF-8 — Excel ภาษาไทยเปิดได้ */
export const WHT_EXPORT_BOM = "\uFEFF"
const THAI_TZ = "Asia/Bangkok"

/** RFC 4180: ทุกช่องครอบ `"` และ `"` ในค่าเป็น `""`; บรรทัดลงท้าย CRLF */
export const toCsvLine = (cells: readonly string[]) => `${cells.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")}\r\n`

export const WHT_EXPORT_HEADER = toCsvLine(WHT_EXPORT_COLUMNS)

/** กัน CSV injection (เฉพาะคอลัมน์ข้อความ): ขึ้นต้นด้วย = + - @ tab CR → ใส่ ' นำหน้า */
export const guardCsvText = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value)

type Money = number | string | null | undefined
type Raw = BigNumberRawValue | null | undefined

export type WhtExportPayout = {
  id: string
  method: string
  status: string
  paid_at: Date | string | null
  amount: Money
  raw_amount?: Raw
  wht_rate: Money
  raw_wht_rate?: Raw
  wht_amount: Money
  raw_wht_amount?: Raw
  fee: Money
  raw_fee?: Raw
  net_amount: Money
  raw_net_amount?: Raw
  wht_payee: Partial<WhtPayee> | null
}

const toMoney = (value: Money, raw: Raw) => {
  const stored = raw ?? value
  return stored === null || stored === undefined ? "" : MathBN.convert(stored).toFixed(2)
}
const toRate = (value: Money, raw: Raw) => {
  const stored = raw ?? value
  return stored === null || stored === undefined ? "" : MathBN.convert(stored).toFixed()
}

const thaiParts = (date: Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: THAI_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  ) as Record<"year" | "month" | "day" | "hour" | "minute" | "second", string>

/** เวลาไทย `YYYY-MM-DD HH:mm:ss` (Excel อ่านเป็นวันเวลาได้) */
const thaiDateTime = (date: Date) => {
  const p = thaiParts(date)
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`
}
const thaiDate = (date: Date) => {
  const p = thaiParts(date)
  return `${p.year}${p.month}${p.day}`
}

/** ค่าของแถวตามลำดับ `WHT_EXPORT_COLUMNS` จาก snapshot ของ payout (ไม่อ่าน profile สด); ไม่มี snapshot = ช่องว่าง */
export const toWhtExportRow = (payout: WhtExportPayout): string[] => {
  const payee = payout.wht_payee ?? {}
  const address = [payee.address_line, payee.subdistrict, payee.district, payee.province, payee.postal_code]
    .filter((part): part is string => !!part)
    .join(" ")
  return [
    guardCsvText(payout.id),
    guardCsvText(payout.method),
    guardCsvText(payout.status),
    payout.paid_at ? thaiDateTime(new Date(payout.paid_at)) : "",
    guardCsvText(payee.first_name ?? ""),
    guardCsvText(payee.last_name ?? ""),
    guardCsvText(payee.tax_id ?? ""),
    guardCsvText(address),
    toMoney(payout.amount, payout.raw_amount),
    toRate(payout.wht_rate, payout.raw_wht_rate),
    toMoney(payout.wht_amount, payout.raw_wht_amount),
    toMoney(payout.fee, payout.raw_fee),
    toMoney(payout.net_amount, payout.raw_net_amount),
  ]
}

/** owner 2026-12-21: วันปลาย = วันสุดท้ายที่รวม (วันที่ไทยของ paid_to − 1 ms) — เลือก พ.ย. ได้ 20261101-20261130 */
export const whtExportFilename = (from: Date, to: Date) =>
  `affiliate-wht-${thaiDate(from)}-${thaiDate(new Date(to.getTime() - 1))}.csv`

/** ปลายทางของ CSV (http.ServerResponse) — เฉพาะส่วนที่ใช้ ให้ unit ใช้ stream ปลอมได้ */
export type WhtExportSink = EventEmitter & {
  destroyed: boolean
  writableEnded: boolean
  write(chunk: string): boolean
  end(): unknown
}

const isClosed = (stream: { destroyed?: boolean; writableEnded?: boolean }) => !!(stream.destroyed || stream.writableEnded)

/**
 * รอให้ stream ระบาย (drain) หรือถูกปิด (ผู้ใช้ยกเลิก) — ถอด listener ของตัวที่แพ้ race ด้วย AbortSignal (ไม่สะสมทุก batch)
 * review #946: stream ปิดไปแล้ว (close เกิดก่อนเรียก) → คืนทันที ไม่งั้นรอ event ที่ไม่มีวันมาและ batch (PII) ค้างในหน่วยความจำ
 * error ของการรอถูกกลืน: ผู้เรียกตรวจ `destroyed` เองหลังรอ
 */
export const waitForDrainOrClose = async (stream: EventEmitter & { destroyed?: boolean; writableEnded?: boolean }) => {
  if (isClosed(stream)) {
    return
  }
  const controller = new AbortController()
  const wait = (event: string) => once(stream, event, { signal: controller.signal }).catch(() => undefined)
  try {
    await Promise.race([wait("drain"), wait("close")])
  } finally {
    controller.abort()
  }
}

export const WHT_EXPORT_BATCH = 500

/**
 * เขียน BOM + header แล้วทีละ batch (`page(skip)` ดึงชุดถัดไป) — client ปิดเมื่อใด (ก่อน/ระหว่าง query หรือระหว่างรอ drain) หยุดทันที
 * ไม่เขียน/ไม่ query ต่อและไม่ `end()`; `page()` reject → reject ด้วย error เดิม (ไม่ `end()` — route ปิด connection เอง)
 * คืน void (XP-N29 — review #946: route ไม่อ่านผล)
 */
export const streamWhtExport = async (
  out: WhtExportSink,
  first: WhtExportPayout[],
  page: (skip: number) => Promise<WhtExportPayout[]>,
  batch = WHT_EXPORT_BATCH
): Promise<void> => {
  if (isClosed(out)) {
    return
  }
  out.write(WHT_EXPORT_BOM + WHT_EXPORT_HEADER)
  let rows = first
  for (let skip = 0; ; ) {
    if (isClosed(out)) {
      return
    }
    if (!out.write(rows.map((row) => toCsvLine(toWhtExportRow(row))).join(""))) {
      await waitForDrainOrClose(out)
    }
    if (isClosed(out)) {
      return
    }
    if (rows.length < batch) {
      break
    }
    skip += batch
    rows = await page(skip)
  }
  out.end()
}
