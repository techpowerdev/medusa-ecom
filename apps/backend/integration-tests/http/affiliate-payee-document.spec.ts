import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { existsSync, readdirSync, rmSync } from "fs"
import path from "path"
import winston from "winston"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { createAdminUser } from "../helpers/admin"
import { affiliateHeaders } from "../helpers/affiliate"
import { payeeBody } from "../helpers/affiliate-payee"

jest.setTimeout(180 * 1000)

type Result = { status: number; data: any; headers: Record<string, string> }
type Status = "pending" | "active" | "suspended"

// spec 13 AC-420 (KYC-4b, กฎ 6, 11–14, 17, 20): อัปโหลดเอกสารของ affiliate (base64) + stream ของแอดมิน
// ไฟล์สังเคราะห์ทั้งหมด (magic bytes + ช่องว่าง) — dev/CI ใช้ file-local ที่ private_upload_dir = <cwd>/private-uploads (KYC-4c)
const staticDir = path.join(process.cwd(), "static")
const privateDir = path.join(process.cwd(), "private-uploads")
const MAX_BYTES = 10 * 1024 * 1024

const synth = (magic: number[] | string, size: number) => {
  const head = typeof magic === "string" ? Buffer.from(magic, "latin1") : Buffer.from(magic)
  const buf = Buffer.alloc(size, 0x20)
  head.copy(buf)
  return buf
}
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const JPEG_MAGIC = [0xff, 0xd8, 0xff, 0xe0]
const png = (size = 1024) => synth(PNG_MAGIC, size)
const jpeg = (size = 2048) => synth(JPEG_MAGIC, size)
const pdf = (size: number) => synth("%PDF-1.4\n", size)

const kycFiles = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.includes("affiliate-kyc-")) : [])

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    const service = () => getContainer().resolve<AffiliateModuleService>(AFFILIATE_MODULE)
    const headersOf = (id: string) => ({ headers: affiliateHeaders(getContainer(), id) })

    // error ของ axios ห่อเป็น object ธรรมดา (circular reference — CLAUDE.md)
    const call = (p: Promise<{ status: number; data: any; headers: any }>): Promise<Result> =>
      p.then(
        (res) => ({ status: res.status, data: res.data, headers: res.headers }),
        (e) => ({ status: e.response?.status, data: e.response?.data, headers: e.response?.headers ?? {} })
      )
    const BIG = { maxBodyLength: Infinity, maxContentLength: Infinity }
    const upload = (id: string, kind: string, content: Buffer | string) =>
      call(
        api.post(
          `/affiliate/me/payee/documents/${kind}`,
          { content_base64: typeof content === "string" ? content : content.toString("base64") },
          { ...headersOf(id), ...BIG }
        )
      )
    const adminStream = (id: string, kind: string, headers?: Record<string, string>) =>
      call(
        api.get(`/admin/affiliate/affiliates/${id}/payee/documents/${kind}`, {
          headers,
          responseType: "arraybuffer",
          ...BIG,
        })
      )
    const rowOf = async (id: string) => (await service().listAffiliatePayeeProfiles({ affiliate_id: id }))[0]

    const createAffiliate = async (code: string, status: Status = "active") =>
      service().createAffiliates({ email: `${code}@example.com`, name: code, code, status })
    /** affiliate ที่มี profile ครบ (ยังไม่มีเอกสาร) */
    const withProfile = async (code: string, status: Status = "active") => {
      const aff = await createAffiliate(code, status === "suspended" ? "active" : status)
      const res = await call(api.post("/affiliate/me/payee", payeeBody(), headersOf(aff.id)))
      expect(res.status).toBe(200)
      if (status === "suspended") {
        await service().updateAffiliates({ id: aff.id, status: "suspended" })
      }
      return aff
    }

    // กฎ 13: log ทั้งชุดต้องไม่มี base64/ชื่อไฟล์ KYC — ดักทั้ง logger ของ container และ transport ของ winston (worker ของ CI — #811)
    const logged: string[] = []
    let spies: jest.SpyInstance[] = []
    beforeEach(() => {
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
    })
    afterEach(() => {
      spies.splice(0).forEach((s) => s.mockRestore())
      for (const file of kycFiles(privateDir)) {
        rmSync(path.join(privateDir, file), { force: true })
      }
    })

    it("PNG 1 KB → 200 document ไม่มี url/file/key; ไฟล์อยู่ใน private_upload_dir นอก static; /static ไม่พบ; GET payee มีเอกสาร", async () => {
      const ann = await withProfile("ann")
      const before = kycFiles(privateDir)

      const res = await upload(ann.id, "id_card", png())

      expect(res.status).toBe(200)
      expect(res.data).toEqual({ document: { kind: "id_card", mime: "image/png", uploaded_at: expect.any(String) } })
      expect(JSON.stringify(res.data)).not.toMatch(/url|file|key|affiliate-kyc-/)

      const files = kycFiles(privateDir).filter((f) => !before.includes(f))
      expect(files).toHaveLength(1)
      const [name] = files
      // กฎ 6: ชื่อจาก server ไม่มี `/` — affiliate-kyc-<affiliate_id>-<kind>.<ext> (file-local เติม private-<เวลา>- นำหน้า)
      expect(name.startsWith("private-")).toBe(true)
      expect(name.endsWith(`affiliate-kyc-${ann.id}-id_card.png`)).toBe(true)
      expect(path.relative(staticDir, path.join(privateDir, name)).startsWith("..")).toBe(true)
      expect(kycFiles(staticDir)).toEqual([])
      expect((await call(api.get(`/static/${name}`))).status).toBe(404)

      const row = await rowOf(ann.id)
      expect(row.id_card_file_id).toBe(name)
      expect(row.id_card_mime).toBe("image/png")
      expect(row.bank_book_file_id).toBeNull()

      const payee = await call(api.get("/affiliate/me/payee", headersOf(ann.id)))
      expect(payee.data.payee.documents).toEqual({
        id_card: { mime: "image/png", uploaded_at: res.data.document.uploaded_at },
        bank_book: null,
      })
      expect(payee.data.missing).toEqual(["bank_book_document", "verification"])
    })

    it("admin stream → 200 bytes เท่าที่อัป + header ตามกฎ 14; ไม่มี token admin → 401; portal ไม่มี route ดาวน์โหลด → 404", async () => {
      const ann = await withProfile("ann")
      const content = png()
      expect((await upload(ann.id, "id_card", content)).status).toBe(200)
      const { headers } = await createAdminUser(getContainer())

      const res = await adminStream(ann.id, "id_card", headers)

      expect(res.status).toBe(200)
      expect(Buffer.from(res.data).equals(content)).toBe(true)
      expect(res.headers["content-type"]).toBe("image/png")
      expect(res.headers["content-disposition"]).toBe('inline; filename="id_card.png"')
      expect(res.headers["cache-control"]).toBe("no-store")
      expect(res.headers["x-content-type-options"]).toBe("nosniff")

      expect((await adminStream(ann.id, "id_card")).status).toBe(401)
      expect((await call(api.get("/affiliate/me/payee/documents/id_card", headersOf(ann.id)))).status).toBe(404)
    })

    it("admin: ยังไม่อัป / ไม่มี profile / kind อื่น / file id ที่ไม่มีไฟล์ในที่เก็บ → 404 AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND", async () => {
      const ann = await withProfile("ann")
      const bob = await createAffiliate("bob")
      const cat = await withProfile("cat")
      // แถวเอกสารปลอมแบบ helper ของ KYC-5a (file id ที่ไม่มีไฟล์จริง)
      await service().updateAffiliatePayeeProfiles({
        id: (await rowOf(cat.id)).id,
        id_card_file_id: "private-0-missing.png",
        id_card_mime: "image/png",
        id_card_uploaded_at: new Date(),
      })
      const { headers } = await createAdminUser(getContainer())

      for (const [id, kind] of [
        [ann.id, "bank_book"],
        [bob.id, "id_card"],
        [ann.id, "selfie"],
        [cat.id, "id_card"],
      ]) {
        const res = await call(
          api.get(`/admin/affiliate/affiliates/${id}/payee/documents/${kind}`, { headers })
        )
        expect(res.status).toBe(404)
        expect(res.data.code).toBe("AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND")
      }
    })

    it("PDF 10,485,760 ไบต์พอดี → 200 และ admin stream ได้ขนาดเท่ากัน", async () => {
      const ann = await withProfile("ann")
      const content = pdf(MAX_BYTES)

      const res = await upload(ann.id, "bank_book", content)

      expect(res.status).toBe(200)
      expect(res.data.document).toEqual(expect.objectContaining({ kind: "bank_book", mime: "application/pdf" }))
      const { headers } = await createAdminUser(getContainer())
      const streamed = await adminStream(ann.id, "bank_book", headers)
      expect(streamed.status).toBe(200)
      expect(Buffer.from(streamed.data).length).toBe(MAX_BYTES)
      expect(streamed.headers["content-type"]).toBe("application/pdf")
      expect(streamed.headers["content-disposition"]).toBe('inline; filename="bank_book.pdf"')
    })

    it.each([
      ["GIF", synth("GIF89a", 1024)],
      ["ข้อความที่ตั้งชื่อ .png", Buffer.from("this is plain text named photo.png")],
      ["PDF 10,485,761 ไบต์", pdf(MAX_BYTES + 1)],
      ["ไฟล์ว่าง", Buffer.alloc(0)],
    ])("%s → 400 AFFILIATE_PAYEE_DOCUMENT_INVALID และไม่มีไฟล์ใหม่ในโฟลเดอร์ KYC", async (_label, content) => {
      const ann = await withProfile("ann")
      const before = kycFiles(privateDir)

      const res = await upload(ann.id, "id_card", content)

      expect(res.status).toBe(400)
      expect(res.data.code).toBe("AFFILIATE_PAYEE_DOCUMENT_INVALID")
      expect(kycFiles(privateDir)).toEqual(before)
      expect((await rowOf(ann.id)).id_card_file_id).toBeNull()
    })

    it("base64 ไม่ถูกรูปแบบ (data URL) / ไม่ใช่ string / kind อื่น → 400 AFFILIATE_PAYEE_DOCUMENT_INVALID", async () => {
      const ann = await withProfile("ann")

      for (const res of [
        await upload(ann.id, "id_card", `data:image/png;base64,${png().toString("base64")}`),
        await call(api.post("/affiliate/me/payee/documents/id_card", { content_base64: 12 }, headersOf(ann.id))),
        await call(api.post("/affiliate/me/payee/documents/id_card", {}, headersOf(ann.id))),
        await upload(ann.id, "selfie", png()),
      ]) {
        expect(res.status).toBe(400)
        expect(res.data.code).toBe("AFFILIATE_PAYEE_DOCUMENT_INVALID")
      }
      // key อื่นใน body → 400 (strict)
      const extra = await call(
        api.post(
          "/affiliate/me/payee/documents/id_card",
          { content_base64: png().toString("base64"), filename: "../x.png" },
          headersOf(ann.id)
        )
      )
      expect(extra.status).toBe(400)
      expect(kycFiles(privateDir)).toEqual([])
    })

    it("อัปใหม่ → ไฟล์เดิมหาย (fs) และ admin ได้ไฟล์ใหม่", async () => {
      const ann = await withProfile("ann")
      expect((await upload(ann.id, "id_card", png())).status).toBe(200)
      const first = (await rowOf(ann.id)).id_card_file_id as string
      expect(existsSync(path.join(privateDir, first))).toBe(true)

      const next = jpeg()
      const res = await upload(ann.id, "id_card", next)

      expect(res.status).toBe(200)
      expect(res.data.document.mime).toBe("image/jpeg")
      const second = (await rowOf(ann.id)).id_card_file_id as string
      expect(second).not.toBe(first)
      expect(existsSync(path.join(privateDir, first))).toBe(false)
      expect(existsSync(path.join(privateDir, second))).toBe(true)
      expect(second.endsWith(`affiliate-kyc-${ann.id}-id_card.jpg`)).toBe(true)

      const { headers } = await createAdminUser(getContainer())
      const streamed = await adminStream(ann.id, "id_card", headers)
      expect(Buffer.from(streamed.data).equals(next)).toBe(true)
      expect(streamed.headers["content-type"]).toBe("image/jpeg")
    })

    it("profile verified → อัปเอกสาร → pending_review ล้างผลตรวจ (กฎ 20)", async () => {
      const ann = await withProfile("ann")
      const row = await rowOf(ann.id)
      await service().updateAffiliatePayeeProfiles({
        id: row.id,
        verification_status: "verified",
        verified_at: new Date(),
        verified_by: "user_admin",
      })

      expect((await upload(ann.id, "bank_book", png())).status).toBe(200)

      const after = await rowOf(ann.id)
      expect(after).toEqual(
        expect.objectContaining({ verification_status: "pending_review", verified_at: null, verified_by: null, rejection_reason: null })
      )
      expect(new Date(after.submitted_at).getTime()).toBeGreaterThan(new Date(row.submitted_at).getTime())
    })

    it("มี payout xendit requested → 409 AFFILIATE_PAYEE_LOCKED ไม่มีไฟล์ใหม่ (กฎ 11)", async () => {
      const ann = await withProfile("ann")
      await service().createAffiliatePayouts({
        affiliate_id: ann.id,
        currency: "thb",
        period_from: new Date(Date.now() - 86_400_000),
        period_to: new Date(),
        amount: 600,
        fee: 15,
        net_amount: 585,
        method: "xendit",
        status: "requested",
        entry_ids: [],
      })

      const res = await upload(ann.id, "id_card", png())

      expect(res.status).toBe(409)
      expect(res.data).toEqual(expect.objectContaining({ type: "conflict", code: "AFFILIATE_PAYEE_LOCKED" }))
      expect(kycFiles(privateDir)).toEqual([])
      expect((await rowOf(ann.id)).id_card_file_id).toBeNull()
    })

    it("suspended → 403; ยังไม่มี profile → 400 AFFILIATE_PAYEE_INVALID; ทั้งสองไม่มีไฟล์ใหม่ (กฎ 2, 12)", async () => {
      const sus = await withProfile("sus", "suspended")
      const fresh = await createAffiliate("fresh")

      expect((await upload(sus.id, "id_card", png())).status).toBe(403)
      const noRow = await upload(fresh.id, "id_card", png())
      expect(noRow.status).toBe(400)
      expect(noRow.data.code).toBe("AFFILIATE_PAYEE_INVALID")
      expect(kycFiles(privateDir)).toEqual([])
    })

    // review #914 nit 3: ทางล้มหลังได้ lock (409 locked / ไม่มี profile — ตรวจใต้ lock) ต้องปล่อย lock ทันที (compensation ของ acquireLockStep)
    // ไม่งั้นคำขอถัดไปรอ lock (timeout 5 วิ) แล้วล้มจนกว่า ttl 30 วิหมด
    it("ทางล้มใต้ lock (409 locked, ไม่มี profile) → lock ถูกปล่อย: แก้เหตุแล้วอัปซ้ำได้ทันที 200", async () => {
      const ann = await withProfile("ann")
      const payout = await service().createAffiliatePayouts({
        affiliate_id: ann.id,
        currency: "thb",
        period_from: new Date(Date.now() - 86_400_000),
        period_to: new Date(),
        amount: 600,
        fee: 15,
        net_amount: 585,
        method: "xendit",
        status: "requested",
        entry_ids: [],
      })
      expect((await upload(ann.id, "id_card", png())).status).toBe(409)
      await service().deleteAffiliatePayouts(payout.id)
      const started = Date.now()
      expect((await upload(ann.id, "id_card", png())).status).toBe(200)
      expect(Date.now() - started).toBeLessThan(5_000)

      const fresh = await createAffiliate("fresh")
      expect((await upload(fresh.id, "id_card", png())).status).toBe(400)
      expect((await call(api.post("/affiliate/me/payee", payeeBody(), headersOf(fresh.id)))).status).toBe(200)
      expect((await upload(fresh.id, "id_card", png())).status).toBe(200)
    })

    // review #914 nit 4: sizeLimit 14mb ผูกเฉพาะ route อัปโหลด — route อื่นของ portal ยังใช้ค่าเริ่มต้นของ body-parser (100kb) → 413
    it("body 200 KB ที่ POST /affiliate/me/payee → 413 (14mb ไม่หลุดไป path อื่น) และไม่มีแถว", async () => {
      const fresh = await createAffiliate("fresh")
      const res = await call(
        api.post("/affiliate/me/payee", payeeBody({ terms_user_agent: "x".repeat(200 * 1024) }), {
          ...headersOf(fresh.id),
          ...BIG,
        })
      )
      expect(res.status).toBe(413)
      expect(await rowOf(fresh.id)).toBeUndefined()
    })

    it("pending อัปได้ (กฎ 12)", async () => {
      const pen = await withProfile("pen", "pending")
      expect((await upload(pen.id, "id_card", png())).status).toBe(200)
    })

    it("log ทั้งชุดไม่มี base64 ของไฟล์และชื่อไฟล์ KYC (กฎ 13)", () => {
      const samples = [png(), jpeg()].map((b) => b.toString("base64").slice(0, 24))
      const text = logged.join("\n")
      expect(logged.length).toBeGreaterThan(0)
      for (const sample of samples) {
        expect(text).not.toContain(sample)
      }
      expect(text).not.toContain("affiliate-kyc-")
      expect(text).not.toContain("JVBERi0xLjQK") // base64 ของ "%PDF-1.4\n"
    })
  },
})
