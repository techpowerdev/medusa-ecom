import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { existsSync, readdirSync } from "fs"
import path from "path"
import winston from "winston"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { WHT_EXPORT_ORDER, whtExportFilters } from "../../src/modules/affiliate/utils/wht-export"
import { createAdminUser } from "../helpers/admin"
import { createVerifiedPayeeProfile, PAYEE_TAX_ID, withCheckDigit } from "../helpers/affiliate-payee"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { whtExportSelectSql } from "../helpers/wht-export-sql"

jest.setTimeout(180 * 1000)

type Result = { status: number; data: any; headers: Record<string, string> }

// spec 12 กฎ 44 (XP-N21, AC-441): export รายการจ่ายสำหรับ ภ.ง.ด./50 ทวิ — ข้อมูลสังเคราะห์ทั้งหมด (เลขผู้เสียภาษีสร้างจาก checksum, ชื่อ/ที่อยู่สมมติ)
// ห้ามใส่ค่าตัวตนใน title ของ test/log (PII — spec 13 กฎ 13)
const DAY = 24 * 60 * 60 * 1000
const PAYOUTS = "/admin/affiliate/payouts"
const EXPORT = `${PAYOUTS}/wht-export`
const COLUMNS = [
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
]
const XENDIT_TAX_ID = withCheckDigit("000000000002")
const EDITED_TAX_ID = withCheckDigit("000000000003")
const MANUAL_FIRST = "=สมมติ"
const MANUAL_LAST = "-ทดลอง"
const XENDIT_FIRST = "+สมมติสอง"
const XENDIT_LAST = "@ทดลองสอง"
// ที่อยู่ที่มี `,` `"` และขึ้นบรรทัด — ต้องคงครบในช่องเดียว
const TRICKY_ADDRESS_LINE = 'บ้าน "สมมติ", ซอย 1\nชั้น 2'

/**
 * parser RFC 4180 เล็ก (ไม่เพิ่ม dependency): ทุกช่องครอบ `"`; `""` ในช่อง = `"`; จุลภาค/ขึ้นบรรทัดในช่องเป็นค่า
 * ตัวจบ record นอกเครื่องหมายคำพูดต้องเป็น CRLF เท่านั้น (LF เดี่ยว → throw)
 */
const parseCsv = (text: string): string[][] => {
  const records: string[][] = []
  let record: string[] = []
  let i = 0
  while (i < text.length) {
    if (text[i] !== '"') {
      throw new Error(`ช่องที่ตำแหน่ง ${i} ไม่ครอบด้วย "`)
    }
    let value = ""
    i++
    for (;;) {
      if (i >= text.length) {
        throw new Error("ช่องไม่ปิด \"")
      }
      if (text[i] === '"') {
        if (text[i + 1] === '"') {
          value += '"'
          i += 2
          continue
        }
        i++
        break
      }
      value += text[i++]
    }
    record.push(value)
    if (text[i] === ",") {
      i++
    } else if (text.startsWith("\r\n", i)) {
      records.push(record)
      record = []
      i += 2
    } else {
      throw new Error(`ตัวคั่นที่ตำแหน่ง ${i} ไม่ใช่ , หรือ CRLF`)
    }
  }
  if (record.length) {
    throw new Error("record สุดท้ายไม่ลงท้าย CRLF")
  }
  return records
}

const filesIn = (dir: string) => (existsSync(dir) ? readdirSync(dir).sort() : [])
const FILE_DIRS = [path.join(process.cwd(), "static"), path.join(process.cwd(), "private-uploads")]

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const service = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    let admin: Record<string, string>

    // ห้ามปล่อย error ของ axios หลุด (circular) — ห่อเหลือ status/body/headers
    const call = (p: Promise<any>): Promise<Result> =>
      p.then(
        (r) => ({ status: r.status, data: r.data, headers: r.headers }),
        (e) => {
          if (!e?.response) {
            throw new Error(String(e?.message))
          }
          return { status: e.response.status, data: e.response.data, headers: e.response.headers ?? {} }
        }
      )
    const exportCsv = (query: Record<string, string>, headers: Record<string, string> = admin) =>
      call(api.get(EXPORT, { params: query, headers, responseType: "arraybuffer" }))
    const json = (res: Result) => JSON.parse(Buffer.from(res.data).toString("utf8"))

    // กฎ 44 + spec 13 กฎ 13: body (tax_id/ชื่อ) ไม่ลง log — ดักทั้ง logger ของ container และ transport ของ winston (worker ของ CI — #811)
    const logged: string[] = []
    let spies: jest.SpyInstance[] = []
    beforeEach(async () => {
      logged.splice(0)
      const logger = getContainer().resolve(ContainerRegistrationKeys.LOGGER)
      spies = (["info", "warn", "error", "debug", "log", "http"] as const)
        .filter((level) => typeof (logger as any)[level] === "function")
        .map((level) => {
          const original = (logger as any)[level].bind(logger)
          return jest.spyOn(logger as any, level).mockImplementation((...args: unknown[]) => {
            logged.push(args.map((a) => (typeof a === "string" ? a : a instanceof Error ? `${a.message} ${a.stack}` : JSON.stringify(a))).join(" "))
            return original(...args)
          })
        })
      for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
        const original = Transport.prototype.log!
        spies.push(
          jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
            logged.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
            return original.call(this, info, next)
          })
        )
      }
      admin = (await createAdminUser(getContainer())).headers
      await setAffiliateSettings(api, admin, { withdrawal_wht_rate: "3" })
    })
    afterEach(() => {
      spies.splice(0).forEach((s) => s.mockRestore())
    })

    /** affiliate active + entry approved ฿1000 + profile verified (ชื่อ/ที่อยู่สังเคราะห์) */
    const seedAffiliate = async (code: string, profile: Record<string, unknown> = {}) => {
      const affiliate = await service().createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })
      // created_at ไม่อยู่ใน type ของ create แต่ module เก็บให้ (แบบ affiliate-manual-payout-verified.spec.ts)
      const entry = {
        affiliate_id: affiliate.id,
        program_id: "affprog_xpn21",
        order_id: `o_${code}`,
        line_item_id: `li_${code}`,
        amount: 1000,
        currency: "thb",
        status: "approved" as const,
        created_at: new Date(Date.now() - 2 * DAY),
      }
      await service().createAffiliateCommissionEntries([entry])
      await createVerifiedPayeeProfile(getContainer(), api, affiliate.id, profile)
      return affiliate
    }

    /** payout ที่ใส่ตรงใน DB (xendit ที่จ่ายแล้ว/นอกช่วง/requested) — ค่าสังเคราะห์ */
    const insertPayout = (data: Record<string, unknown>) =>
      service().createAffiliatePayouts({
        affiliate_id: "aff_synthetic",
        amount: 500,
        currency: "thb",
        period_from: new Date(Date.now() - 30 * DAY),
        period_to: new Date(),
        entry_ids: [],
        ...data,
      } as never) as unknown as Promise<{ id: string }>

    it("AC-441: paid xendit + manual ในช่วง → 2 แถวตาม snapshot (แก้ profile หลังจ่ายไม่กระทบ), BOM, RFC 4180, CRLF, กัน injection, no-store, ไม่ลง log, ไม่มีไฟล์ใหม่", async () => {
      const filesBefore = FILE_DIRS.map(filesIn)

      // manual: snapshot จากการสร้าง draft ผ่าน API (กฎ 43e) แล้ว mark paid
      const ann = await seedAffiliate("ann", {
        first_name: MANUAL_FIRST,
        last_name: MANUAL_LAST,
        address_line: TRICKY_ADDRESS_LINE,
      })
      const created = await call(
        api.post(
          PAYOUTS,
          {
            affiliate_id: ann.id,
            period_from: new Date(Date.now() - 30 * DAY).toISOString(),
            period_to: new Date(Date.now() + DAY).toISOString(),
          },
          { headers: admin }
        )
      )
      expect(created.status).toBe(200)
      const manualId = created.data.payout.id
      expect((await call(api.post(`${PAYOUTS}/${manualId}/mark-paid`, {}, { headers: admin }))).status).toBe(200)
      // แก้ profile หลังจ่าย — CSV ต้องยังเป็นค่าเดิมจาก snapshot
      const [profile] = await service().listAffiliatePayeeProfiles({ affiliate_id: ann.id })
      await service().updateAffiliatePayeeProfiles({ id: profile.id, tax_id: EDITED_TAX_ID, first_name: "แก้แล้ว" } as never)

      const xendit = await insertPayout({
        method: "xendit",
        status: "paid",
        amount: 2000,
        fee: 10,
        wht_rate: 3,
        wht_amount: 60,
        net_amount: 1930,
        paid_at: new Date(Date.now() - DAY),
        wht_payee: {
          first_name: XENDIT_FIRST,
          last_name: XENDIT_LAST,
          tax_id: XENDIT_TAX_ID,
          address_line: "2 ถนนสมมติ",
          subdistrict: "แขวงสมมติ",
          district: "เขตสมมติ",
          province: "จังหวัดสมมติ",
          postal_code: "10000",
        },
      })
      const outside = await insertPayout({ method: "xendit", status: "paid", paid_at: new Date(Date.now() - 20 * DAY) })
      const requested = await insertPayout({ method: "xendit", status: "requested", requested_at: new Date() })

      const res = await exportCsv({
        paid_from: new Date(Date.now() - 10 * DAY).toISOString(),
        paid_to: new Date(Date.now() + DAY).toISOString(),
      })
      expect(res.status).toBe(200)
      expect(res.headers["content-type"]).toBe("text/csv; charset=utf-8")
      expect(res.headers["content-disposition"]).toMatch(/^attachment; filename="affiliate-wht-\d{8}-\d{8}\.csv"$/)
      expect(res.headers["cache-control"]).toBe("no-store")

      const bytes = Buffer.from(res.data)
      expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
      const text = bytes.toString("utf8").slice(1)
      expect(text.endsWith("\r\n")).toBe(true)
      const [header, ...rows] = parseCsv(text)
      expect(header).toEqual(COLUMNS)
      expect(rows.map((r) => r[0])).toEqual([xendit.id, manualId])
      expect(rows.map((r) => r[0])).not.toContain(outside.id)
      expect(rows.map((r) => r[0])).not.toContain(requested.id)

      const col = (row: string[], name: string) => row[COLUMNS.indexOf(name)]
      const [x, m] = rows
      expect(col(x, "method")).toBe("xendit")
      expect(col(x, "status")).toBe("paid")
      expect(col(x, "first_name")).toBe(`'${XENDIT_FIRST}`)
      expect(col(x, "last_name")).toBe(`'${XENDIT_LAST}`)
      expect(col(x, "tax_id") === XENDIT_TAX_ID).toBe(true)
      expect(col(x, "address")).toBe("2 ถนนสมมติ แขวงสมมติ เขตสมมติ จังหวัดสมมติ 10000")
      expect([col(x, "amount"), col(x, "wht_rate"), col(x, "wht_amount"), col(x, "fee"), col(x, "net_amount")]).toEqual([
        "2000.00",
        "3",
        "60.00",
        "10.00",
        "1930.00",
      ])
      expect(col(x, "paid_at")).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)

      expect(col(m, "method")).toBe("manual")
      expect(col(m, "first_name")).toBe(`'${MANUAL_FIRST}`)
      expect(col(m, "last_name")).toBe(`'${MANUAL_LAST}`)
      // tax_id เต็มจาก snapshot ตอนสร้าง payout — ไม่ใช่ค่าที่แก้ใน profile ภายหลัง (เทียบแบบ boolean ไม่ให้เลขลง output ของ jest)
      expect(col(m, "tax_id") === PAYEE_TAX_ID).toBe(true)
      expect(col(m, "address").startsWith(TRICKY_ADDRESS_LINE)).toBe(true)
      expect([col(m, "amount"), col(m, "wht_rate"), col(m, "wht_amount"), col(m, "fee"), col(m, "net_amount")]).toEqual([
        "1000.00",
        "3",
        "30.00",
        "",
        "970.00",
      ])
      for (const row of rows) {
        expect(col(row, "amount").startsWith("'")).toBe(false)
        expect(col(row, "wht_amount").startsWith("'")).toBe(false)
      }

      // ไม่ลง log และไม่เก็บไฟล์ใน File Module (กฎ 44)
      const log = logged.join("\n")
      for (const secret of [PAYEE_TAX_ID, XENDIT_TAX_ID, MANUAL_FIRST, XENDIT_FIRST, XENDIT_LAST]) {
        expect(log.includes(secret)).toBe(false)
      }
      expect(FILE_DIRS.map(filesIn)).toEqual(filesBefore)
    })

    // owner 2026-12-21: export เฉพาะ `paid` (reversed ไม่อยู่ในไฟล์ — คอลัมน์ status คงไว้) และชื่อไฟล์ใช้วันสุดท้ายที่รวม
    it("reversed ไม่อยู่ในไฟล์; payout ก่อน XP-N19 (ไม่มี snapshot) ช่องตัวตน/wht_* ว่าง; ช่วงว่าง → header อย่างเดียว ชื่อไฟล์วันปลายที่รวม", async () => {
      const reversed = await insertPayout({ method: "manual", status: "reversed", paid_at: new Date(Date.now() - DAY) })
      const legacy = await insertPayout({ method: "manual", status: "paid", paid_at: new Date(Date.now() - DAY) })
      const res = await exportCsv({
        paid_from: new Date(Date.now() - 2 * DAY).toISOString(),
        paid_to: new Date().toISOString(),
      })
      expect(res.status).toBe(200)
      const [header, row, ...rest] = parseCsv(Buffer.from(res.data).toString("utf8").slice(1))
      expect(header).toEqual(COLUMNS)
      expect(rest).toEqual([])
      expect(row[0]).toBe(legacy.id)
      expect(row[0]).not.toBe(reversed.id)
      expect(row.slice(1, 3)).toEqual(["manual", "paid"])
      expect(row.slice(4, 8)).toEqual(["", "", "", ""])
      expect(row.slice(8)).toEqual(["500.00", "", "", "", ""])

      const empty = await exportCsv({ paid_from: "2020-01-01T00:00:00+07:00", paid_to: "2020-02-01T00:00:00+07:00" })
      expect(empty.status).toBe(200)
      expect(empty.headers["content-disposition"]).toBe('attachment; filename="affiliate-wht-20200101-20200131.csv"')
      expect(parseCsv(Buffer.from(empty.data).toString("utf8").slice(1))).toEqual([COLUMNS])
    })

    // review #946: route อ่านทีละ 500 แถว — 501 แถวต้องครบ ไม่ซ้ำ เรียง paid_at, id ข้ามขอบ batch
    it("เกิน 1 batch (501 แถว) → ครบทุกแถว ไม่ซ้ำ เรียงตาม paid_at, id", async () => {
      const base = Date.now() - 5 * DAY
      const created = (await service().createAffiliatePayouts(
        Array.from({ length: 501 }, (_, i) => ({
          affiliate_id: "aff_synthetic",
          amount: 500,
          currency: "thb",
          period_from: new Date(base - 30 * DAY),
          period_to: new Date(base),
          entry_ids: [],
          method: "manual",
          status: "paid",
          // แถวคู่ paid_at เดียวกัน — ทดสอบ tiebreak ด้วย id ข้ามขอบ batch
          paid_at: new Date(base + Math.floor(i / 2) * 1000),
        })) as never
      )) as unknown as { id: string; paid_at: Date }[]
      const res = await exportCsv({
        paid_from: new Date(base - DAY).toISOString(),
        paid_to: new Date(base + DAY).toISOString(),
      })
      expect(res.status).toBe(200)
      const [, ...rows] = parseCsv(Buffer.from(res.data).toString("utf8").slice(1))
      const expected = [...created]
        .sort((a, b) => new Date(a.paid_at).getTime() - new Date(b.paid_at).getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .map((p) => p.id)
      expect(rows.map((r) => r[0])).toEqual(expected)
    })

    // AC-454 (XP-N25): export กรอง status = paid + ช่วง paid_at เรียง paid_at, id (กฎ 44/45) — test runner รัน migration จริง
    it("AC-454: migration เพิ่ม index (status, paid_at) ของ affiliate_payout และ query ของ export ใช้ index นี้", async () => {
      const pg = getContainer().resolve(ContainerRegistrationKeys.PG_CONNECTION)
      const { rows } = await pg.raw(`SELECT indexdef FROM pg_indexes WHERE tablename = 'affiliate_payout'`)
      const defs = rows.map((r: { indexdef: string }) => r.indexdef).filter((d: string) => /\(status, paid_at\)/.test(d))
      expect(defs).toHaveLength(1)
      expect(defs[0]).toMatch(/\(status, paid_at\) WHERE \(deleted_at IS NULL\)$/)
      // ตารางเล็ก planner เลือก seq scan เสมอ — ปิด seq scan เฉพาะ transaction นี้เพื่อดูว่ามี index ที่ใช้ได้
      const plan = await pg.transaction(async (trx: any) => {
        await trx.raw(`SET LOCAL enable_seqscan = off`)
        // AC-461 (XP-N31): SQL สร้างจาก filter/order ที่ route ใช้จริง (ตัวแปลง throw เมื่อ route เปลี่ยนรูป filter)
        const { sql, bindings } = whtExportSelectSql(
          whtExportFilters(new Date("2026-01-01T00:00:00+07:00"), new Date("2026-02-01T00:00:00+07:00")),
          WHT_EXPORT_ORDER
        )
        const res = await trx.raw(`EXPLAIN ${sql}`, bindings)
        return res.rows.map((r: Record<string, string>) => r["QUERY PLAN"]).join("\n")
      })
      expect(plan).toMatch(/Index Cond: \(\(status = 'paid'.*\) AND \(paid_at >= /)
    })

    it("ไม่มี token admin → 401", async () => {
      const res = await exportCsv({ paid_from: "2026-01-01T00:00:00+07:00", paid_to: "2026-02-01T00:00:00+07:00" }, {})
      expect(res.status).toBe(401)
    })

    it.each([
      ["paid_from ไม่มี offset", { paid_from: "2026-01-01T00:00:00", paid_to: "2026-02-01T00:00:00+07:00" }],
      ["paid_from วันที่ล้วน", { paid_from: "2026-01-01", paid_to: "2026-02-01T00:00:00+07:00" }],
      ["ไม่ส่ง paid_to", { paid_from: "2026-01-01T00:00:00+07:00" }],
      ["ช่วง 367 วัน", { paid_from: "2025-01-01T00:00:00+07:00", paid_to: "2026-01-03T00:00:00+07:00" }],
      ["paid_to ไม่หลัง paid_from", { paid_from: "2026-02-01T00:00:00+07:00", paid_to: "2026-02-01T00:00:00+07:00" }],
    ])("%s → 400 invalid_data", async (_label, query) => {
      const res = await exportCsv(query as Record<string, string>)
      expect(res.status).toBe(400)
      expect(json(res).type).toBe("invalid_data")
    })

    it("ช่วง 366 วันพอดี → 200", async () => {
      const res = await exportCsv({ paid_from: "2025-01-01T00:00:00+07:00", paid_to: "2026-01-02T00:00:00+07:00" })
      expect(res.status).toBe(200)
    })
  },
})
