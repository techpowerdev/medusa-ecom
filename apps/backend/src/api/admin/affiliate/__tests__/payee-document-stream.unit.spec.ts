import { Modules } from "@medusajs/framework/utils"
import { PassThrough, Readable, Writable } from "stream"
import { AFFILIATE_MODULE } from "../../../../modules/affiliate"
import { GET } from "../affiliates/[id]/payee/documents/[kind]/route"

// review #914 nit 1 (spec 13 กฎ 14, KYC-7a): stream เอกสารขาดกลางทาง/ผู้ใช้ปิดแท็บ หลังส่ง header แล้ว
// → ปิด connection (`res.destroy()`) แทนการโยน error ให้ error handler ส่ง JSON ซ้ำ (ERR_HTTP_HEADERS_SENT)

/** response ปลอมแบบ Writable: headersSent เป็น true เมื่อเขียน byte แรก (เหมือน express) */
const fakeResponse = () => {
  const chunks: Buffer[] = []
  const res = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.from(chunk))
      cb()
    },
  }) as Writable & { set: jest.Mock; headersSent: boolean }
  res.set = jest.fn()
  Object.defineProperty(res, "headersSent", { get: () => chunks.length > 0 })
  return { res, chunks }
}

const request = (stream: Readable) => {
  const logger = { warn: jest.fn(), error: jest.fn(), info: jest.fn() }
  const service = {
    listAffiliatePayeeProfiles: jest.fn().mockResolvedValue([{ id_card_file_id: "private-1-x.png", id_card_mime: "image/png" }]),
  }
  const file = { getDownloadStream: jest.fn().mockResolvedValue(stream) }
  const scope = {
    resolve: (key: string) =>
      key === AFFILIATE_MODULE ? service : key === Modules.FILE ? file : key === "logger" ? logger : undefined,
  }
  return { req: { params: { id: "aff_1", kind: "id_card" }, scope } as any, logger }
}

describe("GET /admin/affiliate/affiliates/:id/payee/documents/:kind — stream ขาดหลังส่ง header", () => {
  it("ที่เก็บไฟล์ error กลางทาง → resolve (ไม่โยนให้ error handler) และ response ถูก destroy", async () => {
    const source = new PassThrough()
    const { res, chunks } = fakeResponse()
    const { req, logger } = request(source)

    source.write(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    const done = GET(req, res as any)
    await new Promise((r) => setImmediate(r))
    source.destroy(Object.assign(new Error("socket hang up private-1-x.png"), { code: "ECONNRESET" }))

    await expect(done).resolves.toBeUndefined()
    expect(chunks.length).toBeGreaterThan(0)
    expect(res.destroyed).toBe(true)
    // log ไม่มี key ของไฟล์ (กฎ 13)
    const text = JSON.stringify(logger.warn.mock.calls)
    expect(text).not.toContain("private-1-x.png")
  })

  it("error ก่อนส่ง header (เปิด stream ไม่ได้) → ยังโยนให้ error handler ตอบ JSON", async () => {
    const source = new PassThrough()
    const { res } = fakeResponse()
    const { req } = request(source)
    process.nextTick(() => source.destroy(new Error("boom")))

    await expect(GET(req, res as any)).rejects.toThrow("boom")
    expect(res.destroyed).toBe(false)
  })
})
