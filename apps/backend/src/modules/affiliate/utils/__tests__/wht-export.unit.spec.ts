import { readFileSync } from "fs"
import path from "path"
import { EventEmitter } from "events"
import {
  guardCsvText,
  streamWhtExport,
  toCsvLine,
  toWhtExportRow,
  waitForDrainOrClose,
  WHT_EXPORT_BOM,
  WHT_EXPORT_COLUMNS,
  WHT_EXPORT_HEADER,
  whtExportFilename,
  WhtExportPayout,
} from "../wht-export"
import { isWhtExportRangeAllowed } from "../wht-export-range"

// spec 12 กฎ 44 (XP-N21, AC-441): CSV สำหรับ ภ.ง.ด./50 ทวิ — ข้อมูลสังเคราะห์ทั้งหมด (ไม่มีเลขผู้เสียภาษีจริง)
const SYNTH_TAX_ID = "0000000000001"

const payout = (overrides: Partial<WhtExportPayout> = {}): WhtExportPayout => ({
  id: "affpay_synthetic",
  method: "xendit",
  status: "paid",
  // 2026-11-15 10:20:30 เวลาไทย
  paid_at: new Date("2026-11-15T03:20:30.000Z"),
  amount: 1000,
  raw_amount: { value: "1000", precision: 20 },
  wht_rate: 3,
  raw_wht_rate: { value: "3", precision: 20 },
  wht_amount: 30,
  raw_wht_amount: { value: "30", precision: 20 },
  fee: 10.5,
  raw_fee: { value: "10.5", precision: 20 },
  net_amount: 959.5,
  raw_net_amount: { value: "959.5", precision: 20 },
  wht_payee: {
    first_name: "สมมติ",
    last_name: "ทดลอง",
    tax_id: SYNTH_TAX_ID,
    address_line: "1/2 ถนนสมมติ",
    subdistrict: "แขวงสมมติ",
    district: "เขตสมมติ",
    province: "จังหวัดสมมติ",
    postal_code: "10000",
  },
  ...overrides,
})

describe("คอลัมน์ (กฎ 44)", () => {
  it("ลำดับคอลัมน์ตามกฎ 44 และ header เป็นบรรทัด RFC 4180 ลงท้าย CRLF", () => {
    expect(WHT_EXPORT_COLUMNS).toEqual([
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
    ])
    expect(WHT_EXPORT_HEADER).toBe(`${WHT_EXPORT_COLUMNS.map((c) => `"${c}"`).join(",")}\r\n`)
  })
})

describe("toCsvLine (RFC 4180)", () => {
  it("ทุกช่องครอบ \" และ \" ในค่าเป็น \"\"; จุลภาค/ขึ้นบรรทัดอยู่ในช่องเดียว; ลงท้าย CRLF", () => {
    expect(toCsvLine(['a"b', "c,d", "e\r\nf", ""])).toBe('"a""b","c,d","e\r\nf",""\r\n')
  })
})

describe("guardCsvText (กัน CSV injection)", () => {
  it.each(["=", "+", "-", "@", "\t", "\r"])("ขึ้นต้นด้วย %j → ใส่ ' นำหน้า", (prefix) => {
    expect(guardCsvText(`${prefix}SUM(A1)`)).toBe(`'${prefix}SUM(A1)`)
  })

  it.each(["สมมติ", "a=b", " =x", "'x", ""])("%j → ไม่แตะ", (value) => {
    expect(guardCsvText(value)).toBe(value)
  })
})

describe("toWhtExportRow", () => {
  it("แถวเต็ม: paid_at เวลาไทย, ที่อยู่ต่อ 5 ช่อง, เงินทศนิยม 2 ตำแหน่ง, tax_id เต็ม", () => {
    expect(toWhtExportRow(payout())).toEqual([
      "affpay_synthetic",
      "xendit",
      "paid",
      "2026-11-15 10:20:30",
      "สมมติ",
      "ทดลอง",
      SYNTH_TAX_ID,
      "1/2 ถนนสมมติ แขวงสมมติ เขตสมมติ จังหวัดสมมติ 10000",
      "1000.00",
      "3",
      "30.00",
      "10.50",
      "959.50",
    ])
  })

  it("ใช้ raw_* ก่อน number (ความแม่นยำของ BigNumber)", () => {
    const row = toWhtExportRow(payout({ amount: 0, raw_amount: { value: "300.3", precision: 20 } }))
    expect(row[8]).toBe("300.30")
  })

  it("คอลัมน์ข้อความกัน injection; คอลัมน์ตัวเลข/วันที่ไม่แตะ", () => {
    const row = toWhtExportRow(
      payout({
        method: "=method" as never,
        wht_payee: {
          first_name: "=สมมติ",
          last_name: "+ทดลอง",
          tax_id: "-0000",
          address_line: "@ที่อยู่",
          subdistrict: null,
          district: null,
          province: null,
          postal_code: null,
        },
      })
    )
    expect(row.slice(4, 8)).toEqual(["'=สมมติ", "'+ทดลอง", "'-0000", "'@ที่อยู่"])
    expect(row[1]).toBe("'=method")
    expect(row[8]).toBe("1000.00")
  })

  it("payout ก่อน XP-N19 (ไม่มี snapshot): ช่องตัวตน/wht_* ว่าง; manual ไม่มี fee → ว่าง", () => {
    const row = toWhtExportRow(
      payout({
        method: "manual",
        wht_payee: null,
        wht_rate: null,
        raw_wht_rate: null,
        wht_amount: null,
        raw_wht_amount: null,
        fee: null,
        raw_fee: null,
        net_amount: null,
        raw_net_amount: null,
      })
    )
    expect(row).toEqual(["affpay_synthetic", "manual", "paid", "2026-11-15 10:20:30", "", "", "", "", "1000.00", "", "", "", ""])
  })

  it("ไม่มี Number/parseFloat ในไฟล์ (เงินผ่าน MathBN)", () => {
    const source = readFileSync(path.resolve(__dirname, "../wht-export.ts"), "utf8")
    expect(source).not.toMatch(/\bNumber\(/)
    expect(source).not.toMatch(/\bparseFloat\b/)
  })
})

describe("ช่วงวันที่และชื่อไฟล์", () => {
  const from = new Date("2026-01-01T00:00:00+07:00")
  const DAY = 24 * 60 * 60 * 1000

  it.each([
    [366 * DAY, true],
    [366 * DAY + 1, false],
    [1, true],
    [0, false],
    [-DAY, false],
  ])("ช่วง %j ms → %j (paid_from < paid_to และ ≤ 366 วัน)", (span, ok) => {
    expect(isWhtExportRangeAllowed(from, new Date(from.getTime() + span))).toBe(ok)
  })

  // owner 2026-12-21: วันปลายในชื่อไฟล์ = วันสุดท้ายที่รวม (วันที่ไทยของ paid_to − 1 ms)
  it("ชื่อไฟล์ใช้วันที่ไทย YYYYMMDD — เลือก พ.ย. [1 พ.ย., 1 ธ.ค.) → 20261101-20261130", () => {
    expect(
      whtExportFilename(new Date("2026-11-01T00:00:00+07:00"), new Date("2026-12-01T00:00:00+07:00"))
    ).toBe("affiliate-wht-20261101-20261130.csv")
  })

  it("ข้ามปี [1 ธ.ค. 2026, 1 ม.ค. 2027) → 20261201-20261231", () => {
    expect(
      whtExportFilename(new Date("2026-12-01T00:00:00+07:00"), new Date("2027-01-01T00:00:00+07:00"))
    ).toBe("affiliate-wht-20261201-20261231.csv")
  })

  it("paid_to กลางวัน → วันปลายเป็นวันนั้น (paid_to − 1 ms ยังอยู่วันเดียวกัน)", () => {
    expect(whtExportFilename(from, new Date("2026-01-31T23:30:00Z"))).toBe("affiliate-wht-20260101-20260201.csv")
  })
})

// review #946 nit: รอ drain/close ทุก batch ต้องไม่ทิ้ง listener ค้าง (ตัวที่แพ้ race ถูกถอดด้วย AbortSignal)
describe("waitForDrainOrClose", () => {
  it.each(["drain", "close"])("%s แล้วไม่มี listener drain/close ค้าง", async (event) => {
    const stream = new EventEmitter()
    const done = waitForDrainOrClose(stream)
    expect(stream.listenerCount("drain")).toBe(1)
    expect(stream.listenerCount("close")).toBe(1)
    stream.emit(event)
    await done
    expect(stream.listenerCount("drain")).toBe(0)
    expect(stream.listenerCount("close")).toBe(0)
  })
})

/** stream ปลอมแบบ http.ServerResponse: write คืน false (buffer เต็ม); `destroy()` ตั้ง destroyed แล้ว emit close */
class FakeSink extends EventEmitter {
  destroyed = false
  writableEnded = false
  chunks: string[] = []
  write(chunk: string) {
    this.chunks.push(chunk)
    return false
  }
  end() {
    this.writableEnded = true
  }
  destroy() {
    this.destroyed = true
    this.emit("close")
  }
}

/** สัญญาเสร็จภายใน 200 ms หรือ "hang" (handler ค้างรอ event ที่ไม่มีวันมา) */
const settle = (p: Promise<unknown>) =>
  Promise.race([p.then(() => "done"), new Promise((r) => setTimeout(() => r("hang"), 200))])

// review #946 (blocker): client ปิดไปก่อน (close เกิดแล้ว) → ห้ามรอ drain/close ที่ไม่มีวันมา
describe("waitForDrainOrClose — stream ปิดไปแล้ว", () => {
  it.each([
    ["destroyed", { destroyed: true }],
    ["writableEnded", { writableEnded: true }],
  ])("%s → คืนทันที ไม่ผูก listener", async (_label, state) => {
    const stream = Object.assign(new FakeSink(), state)
    expect(await settle(waitForDrainOrClose(stream))).toBe("done")
    expect(stream.listenerCount("drain")).toBe(0)
    expect(stream.listenerCount("close")).toBe(0)
  })
})

describe("streamWhtExport", () => {
  const rows = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => payout({ id: `${prefix}_${i}` }))

  it("client ปิดระหว่าง query batch ถัดไป → หยุด ไม่เขียน/ไม่ query ต่อ ไม่ end และไม่ค้าง", async () => {
    const sink = new FakeSink()
    const page = jest.fn(async () => {
      sink.destroy()
      return rows(2, "b")
    })
    // write คืน false → รอ drain: ปล่อย drain ให้ batch แรกผ่าน
    const done = streamWhtExport(sink, rows(2, "a"), page, 2)
    setImmediate(() => sink.emit("drain"))
    expect(await settle(done)).toBe("done")
    expect(page).toHaveBeenCalledTimes(1)
    expect(sink.chunks).toHaveLength(2) // BOM+header, batch แรก
    expect(sink.writableEnded).toBe(false)
    expect(sink.listenerCount("drain")).toBe(0)
    expect(sink.listenerCount("close")).toBe(0)
  })

  it("ปกติ: BOM+header แล้วทีละ batch จน batch สุดท้ายไม่เต็ม แล้ว end", async () => {
    const sink = new FakeSink()
    sink.write = function (chunk: string) {
      this.chunks.push(chunk)
      return true
    }
    const page = jest.fn(async (skip: number) => (skip === 2 ? rows(1, "c") : []))
    expect(await settle(streamWhtExport(sink, rows(2, "a"), page, 2))).toBe("done")
    expect(page).toHaveBeenCalledWith(2)
    expect(page).toHaveBeenCalledTimes(1)
    expect(sink.chunks[0]).toBe(WHT_EXPORT_BOM + WHT_EXPORT_HEADER)
    expect(sink.chunks).toHaveLength(3)
    expect(sink.writableEnded).toBe(true)
  })

  // AC-458 (XP-N29 — nit review #946): คืน Promise<void> (route ไม่อ่านค่า) ทั้งกรณีเขียนครบและ client ปิดก่อน
  it("คืน undefined (Promise<void>) ทั้งเขียนครบและ client ปิดไปแล้ว", async () => {
    const sink = new FakeSink()
    sink.write = function (chunk: string) {
      this.chunks.push(chunk)
      return true
    }
    await expect(streamWhtExport(sink, rows(1, "a"), jest.fn(), 2)).resolves.toBeUndefined()
    const closed = Object.assign(new FakeSink(), { destroyed: true })
    await expect(streamWhtExport(closed, rows(1, "a"), jest.fn(), 2)).resolves.toBeUndefined()
  })

  it("page(skip) reject กลาง stream → reject ด้วย error เดิม ไม่ end และไม่ query ต่อ", async () => {
    const sink = new FakeSink()
    sink.write = function (chunk: string) {
      this.chunks.push(chunk)
      return true
    }
    const failure = Object.assign(new Error("db down"), { code: "ECONNRESET" })
    const page = jest.fn(async () => {
      throw failure
    })
    await expect(streamWhtExport(sink, rows(2, "a"), page, 2)).rejects.toBe(failure)
    expect(page).toHaveBeenCalledTimes(1)
    expect(page).toHaveBeenCalledWith(2)
    expect(sink.chunks).toHaveLength(2) // BOM+header, batch แรก
    expect(sink.writableEnded).toBe(false)
  })
})
