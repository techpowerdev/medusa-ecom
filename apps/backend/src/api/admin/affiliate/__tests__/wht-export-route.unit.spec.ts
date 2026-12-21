import { Writable } from "stream"
import { AFFILIATE_MODULE } from "../../../../modules/affiliate"
import { WHT_EXPORT_BATCH, WhtExportPayout } from "../../../../modules/affiliate/utils/wht-export"
import { GET } from "../payouts/wht-export/route"

// AC-458 (XP-N29 — nit review #946): `page()` reject ใน route — ล็อกพฤติกรรมที่มีอยู่
// ก่อนตั้ง header → throw ให้ error handler ตอบ JSON; หลังเขียนแล้ว → `res.destroy()` + log เฉพาะ code (ไม่มี PII — spec 13 กฎ 13)
// ข้อมูลสังเคราะห์ทั้งหมด (ไม่มีเลขผู้เสียภาษีจริง)

const PAYEE = {
  first_name: "สมมติชื่อ",
  last_name: "สมมติสกุล",
  tax_id: "0000000000002",
  address_line: "9/9 ถนนทดลอง",
  subdistrict: "แขวงทดลอง",
  district: "เขตทดลอง",
  province: "จังหวัดทดลอง",
  postal_code: "10999",
}

const payout = (i: number): WhtExportPayout => ({
  id: `affpay_${i}`,
  method: "xendit",
  status: "paid",
  paid_at: new Date("2026-11-15T03:20:30.000Z"),
  amount: 1000,
  raw_amount: { value: "1000", precision: 20 },
  wht_rate: 3,
  raw_wht_rate: { value: "3", precision: 20 },
  wht_amount: 30,
  raw_wht_amount: { value: "30", precision: 20 },
  fee: 0,
  raw_fee: { value: "0", precision: 20 },
  net_amount: 970,
  raw_net_amount: { value: "970", precision: 20 },
  wht_payee: PAYEE,
})

/** response ปลอมแบบ Writable (แบบ payee-document-stream.unit.spec.ts): headersSent เป็น true เมื่อเขียน byte แรก */
const fakeResponse = () => {
  const chunks: Buffer[] = []
  const res = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.from(chunk))
      cb()
    },
  }) as Writable & { set: jest.Mock; status: jest.Mock; headersSent: boolean }
  res.set = jest.fn()
  res.status = jest.fn()
  Object.defineProperty(res, "headersSent", { get: () => chunks.length > 0 })
  const destroy = jest.spyOn(res, "destroy")
  return { res, chunks, destroy }
}

const request = (listAffiliatePayouts: jest.Mock) => {
  const logger = { warn: jest.fn(), error: jest.fn(), info: jest.fn() }
  const service = { listAffiliatePayouts }
  const scope = { resolve: (key: string) => (key === AFFILIATE_MODULE ? service : key === "logger" ? logger : undefined) }
  const validatedQuery = {
    paid_from: new Date("2026-11-01T00:00:00+07:00"),
    paid_to: new Date("2026-12-01T00:00:00+07:00"),
  }
  return { req: { validatedQuery, scope } as any, logger }
}

describe("GET /admin/affiliate/payouts/wht-export — page() reject", () => {
  it("page(0) reject → throw ก่อนตั้ง header (error handler ตอบ JSON)", async () => {
    const failure = Object.assign(new Error("db down"), { code: "ECONNREFUSED" })
    const list = jest.fn().mockRejectedValue(failure)
    const { res, chunks, destroy } = fakeResponse()
    const { req, logger } = request(list)

    await expect(GET(req, res as any)).rejects.toBe(failure)
    expect(res.set).not.toHaveBeenCalled()
    expect(res.status).not.toHaveBeenCalled()
    expect(chunks).toHaveLength(0)
    expect(destroy).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it.each([
    ["มี code", "ECONNRESET", Object.assign(new Error("connection lost"), { code: "ECONNRESET" })],
    ["ไม่มี code", "unknown", new Error("connection lost")],
  ])(
    "page(500) reject หลังเขียนแล้ว (error %s) → res.destroy() 1 ครั้ง + warn code=%s",
    async (_label, code, failure) => {
      const list = jest
        .fn()
        .mockResolvedValueOnce(Array.from({ length: WHT_EXPORT_BATCH }, (_, i) => payout(i)))
        .mockRejectedValueOnce(failure)
      const { res, chunks, destroy } = fakeResponse()
      const { req, logger } = request(list)

      await expect(GET(req, res as any)).resolves.toBeUndefined()
      expect(list).toHaveBeenCalledTimes(2)
      expect(list.mock.calls[1][1]).toMatchObject({ skip: WHT_EXPORT_BATCH })
      expect(chunks.length).toBeGreaterThan(0)
      expect(destroy).toHaveBeenCalledTimes(1)
      expect(res.writableEnded).toBe(false)
      expect(logger.warn).toHaveBeenCalledTimes(1)
      expect(logger.warn).toHaveBeenCalledWith(`affiliate_wht_export_stream_failed code=${code}`)
      // log ไม่มีค่าใดจาก wht_payee ของ fixture (PII)
      const text = JSON.stringify([logger.warn.mock.calls, logger.error.mock.calls, logger.info.mock.calls])
      for (const value of Object.values(PAYEE)) {
        expect(text).not.toContain(value)
      }
    }
  )
})
