import { Modules } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../../modules/affiliate"
import {
  parsePayeeDocument,
  PAYEE_DOCUMENT_MAX_BYTES,
  setPayeeDocumentStep,
  uploadAffiliatePayeeDocument,
} from "../payee-document"

// spec 13 AC-420 (KYC-4b, กฎ 6, 13, 20; ADR-052 D2): ตรวจไฟล์ (magic bytes/ขนาด), compensation ของ workflow, ลบไฟล์เดิมหลังสำเร็จ
// service/File Module/locking ปลอมในหน่วยความจำ — ข้อมูลปลอมทั้งหมด

const synth = (magic: number[] | string, size: number) => {
  const head = typeof magic === "string" ? Buffer.from(magic, "latin1") : Buffer.from(magic)
  const buf = Buffer.alloc(size, 0x20)
  head.copy(buf)
  return buf
}
const PNG = synth([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 64)
const JPEG = synth([0xff, 0xd8, 0xff, 0xe0], 64)
const PDF = synth("%PDF-1.7\n", 64)

const codeOf = (fn: () => unknown) => {
  try {
    fn()
  } catch (e: any) {
    return e.code
  }
  return "no error"
}

describe("parsePayeeDocument (กฎ 6)", () => {
  it.each([
    [PNG, "image/png", "png"],
    [JPEG, "image/jpeg", "jpg"],
    [PDF, "application/pdf", "pdf"],
  ])("ชนิดจาก magic bytes → %#", (buf, mime, ext) => {
    expect(parsePayeeDocument(buf.toString("base64"))).toEqual({ content: buf.toString("base64"), mime, ext })
  })

  it("ขนาด 10,485,760 ไบต์พอดีผ่าน, เกิน 1 ไบต์/ว่าง → AFFILIATE_PAYEE_DOCUMENT_INVALID", () => {
    expect(parsePayeeDocument(synth("%PDF-", PAYEE_DOCUMENT_MAX_BYTES).toString("base64")).mime).toBe("application/pdf")
    expect(codeOf(() => parsePayeeDocument(synth("%PDF-", PAYEE_DOCUMENT_MAX_BYTES + 1).toString("base64")))).toBe(
      "AFFILIATE_PAYEE_DOCUMENT_INVALID"
    )
    expect(codeOf(() => parsePayeeDocument(""))).toBe("AFFILIATE_PAYEE_DOCUMENT_INVALID")
  })

  it.each([
    ["GIF", synth("GIF89a", 64).toString("base64")],
    ["ข้อความ", Buffer.from("not an image").toString("base64")],
    ["PNG ที่ขาด byte สุดท้ายของ signature", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a]).toString("base64")],
    ["data URL", `data:image/png;base64,${PNG.toString("base64")}`],
    ["มีอักขระนอก base64", `${PNG.toString("base64").slice(0, 8)}!!${PNG.toString("base64").slice(8)}`],
    ["ไม่ใช่ string", 42],
    ["ไม่ส่ง", undefined],
  ])("%s → AFFILIATE_PAYEE_DOCUMENT_INVALID", (_label, content) => {
    expect(codeOf(() => parsePayeeDocument(content))).toBe("AFFILIATE_PAYEE_DOCUMENT_INVALID")
  })

  it("error message ไม่มีเนื้อไฟล์ (กฎ 13)", () => {
    const content = synth("GIF89a", 64).toString("base64")
    try {
      parsePayeeDocument(content)
    } catch (e: any) {
      expect(e.message).not.toContain(content.slice(0, 8))
    }
  })

  it("base64 ที่ไม่มี padding/ไม่ canonical → ส่งต่อ provider เป็น base64 canonical (file-local/r2 ตรวจ round trip)", () => {
    const canonical = PNG.toString("base64")
    const unpadded = canonical.replace(/=+$/, "")
    expect(parsePayeeDocument(unpadded).content).toBe(canonical)
  })
})

type Row = Record<string, unknown> & { id: string; affiliate_id: string }

const VERIFIED_AT = new Date("2026-12-01T00:00:00Z")
const SUBMITTED_AT = new Date("2026-11-30T00:00:00Z")
const original = (): Row => ({
  id: "affpayee_1",
  affiliate_id: "aff_1",
  id_card_file_id: "private-1-old-id-card.png",
  id_card_mime: "image/png",
  id_card_uploaded_at: SUBMITTED_AT,
  bank_book_file_id: null,
  bank_book_mime: null,
  bank_book_uploaded_at: null,
  verification_status: "verified",
  verified_at: VERIFIED_AT,
  verified_by: "user_admin",
  rejection_reason: null,
  submitted_at: SUBMITTED_AT,
})

const setup = (rows: Row[], opts: { updateFails?: boolean; deleteFails?: boolean } = {}) => {
  const { createMedusaContainer } = jest.requireActual("@medusajs/framework/utils")
  const { asValue } = jest.requireActual("@medusajs/framework/awilix")
  const container = createMedusaContainer()
  const service = {
    listAffiliatePayouts: jest.fn(async () => []),
    listAffiliatePayeeProfiles: jest.fn(async ({ affiliate_id }: { affiliate_id: string }) =>
      rows.filter((r) => r.affiliate_id === affiliate_id).map((r) => ({ ...r }))
    ),
    updateAffiliatePayeeProfiles: jest.fn(async ({ id, ...data }: Row) => {
      if (opts.updateFails && data.verification_status === "pending_review") {
        throw new Error("db down")
      }
      const row = rows.find((r) => r.id === id)!
      Object.assign(row, data)
      return { ...row }
    }),
  }
  let seq = 0
  const files = {
    createFiles: jest.fn(async (data: { filename: string }[]) => data.map((f) => ({ id: `private-${++seq}-${f.filename}`, url: "x" }))),
    deleteFiles: jest.fn(async () => {
      if (opts.deleteFails) {
        throw new Error("r2 down")
      }
    }),
  }
  const locking = { acquire: jest.fn(async () => undefined), release: jest.fn(async () => true) }
  const logger = { warn: jest.fn(), info: jest.fn(), error: jest.fn(), debug: jest.fn(), log: jest.fn() }
  container.register({
    [AFFILIATE_MODULE]: asValue(service),
    [Modules.FILE]: asValue(files),
    [Modules.LOCKING]: asValue(locking),
    logger: asValue(logger),
  })
  return { container, service, files, locking, logger }
}

describe("uploadAffiliatePayeeDocument (workflow + ลบไฟล์เดิม)", () => {
  it("สำเร็จ: อัป private ชื่อไม่มี `/`, ตั้ง id/mime/เวลา + รีเซ็ตการตรวจ, ลบไฟล์เดิมหลังบันทึก", async () => {
    const rows = [original()]
    const { container, files, locking } = setup(rows)

    const document = await uploadAffiliatePayeeDocument(container, {
      affiliate_id: "aff_1",
      kind: "id_card",
      content_base64: JPEG.toString("base64"),
    })

    expect(files.createFiles).toHaveBeenCalledWith([
      {
        filename: "affiliate-kyc-aff_1-id_card.jpg",
        mimeType: "image/jpeg",
        content: JPEG.toString("base64"),
        access: "private",
      },
    ])
    expect(document).toEqual({ kind: "id_card", mime: "image/jpeg", uploaded_at: expect.any(String) })
    expect(rows[0].id_card_uploaded_at).toEqual(new Date(document.uploaded_at))
    expect(rows[0]).toEqual(
      expect.objectContaining({
        id_card_file_id: "private-1-affiliate-kyc-aff_1-id_card.jpg",
        id_card_mime: "image/jpeg",
        verification_status: "pending_review",
        verified_at: null,
        verified_by: null,
        rejection_reason: null,
      })
    )
    expect(files.deleteFiles).toHaveBeenCalledWith(["private-1-old-id-card.png"])
    expect(locking.acquire).toHaveBeenCalledWith("affiliate-payout:aff_1", expect.objectContaining({ expire: 30 }))
  })

  it("ไม่มีไฟล์เดิม → ไม่เรียกลบ", async () => {
    const rows = [original()]
    const { container, files } = setup(rows)

    await uploadAffiliatePayeeDocument(container, { affiliate_id: "aff_1", kind: "bank_book", content_base64: PDF.toString("base64") })

    expect(rows[0].bank_book_file_id).toBe("private-1-affiliate-kyc-aff_1-bank_book.pdf")
    expect(files.deleteFiles).not.toHaveBeenCalled()
  })

  it("บันทึก DB ล้ม → compensation ลบไฟล์ใหม่, ค่าเดิมคงอยู่, ไม่ลบไฟล์เดิม", async () => {
    const rows = [original()]
    const before = { ...rows[0] }
    const { container, files } = setup(rows, { updateFails: true })

    await expect(
      uploadAffiliatePayeeDocument(container, { affiliate_id: "aff_1", kind: "id_card", content_base64: PNG.toString("base64") })
    ).rejects.toEqual(expect.objectContaining({ message: "db down" }))

    expect(files.deleteFiles).toHaveBeenCalledTimes(1)
    expect(files.deleteFiles).toHaveBeenCalledWith(["private-1-affiliate-kyc-aff_1-id_card.png"])
    expect(rows[0]).toEqual(before)
  })

  it("ไฟล์ไม่ผ่าน → ไม่อัป ไม่ขอ lock", async () => {
    const { container, files, locking } = setup([original()])

    await expect(
      uploadAffiliatePayeeDocument(container, { affiliate_id: "aff_1", kind: "id_card", content_base64: "R0lGODlh" })
    ).rejects.toEqual(expect.objectContaining({ code: "AFFILIATE_PAYEE_DOCUMENT_INVALID" }))
    expect(files.createFiles).not.toHaveBeenCalled()
    expect(locking.acquire).not.toHaveBeenCalled()
  })

  it("ลบไฟล์เดิมล้ม → request ไม่ล้ม + log warn มีแค่ affiliate/kind ไม่มี key (กฎ 13)", async () => {
    const rows = [original()]
    const { container, logger } = setup(rows, { deleteFails: true })

    const document = await uploadAffiliatePayeeDocument(container, {
      affiliate_id: "aff_1",
      kind: "id_card",
      content_base64: PNG.toString("base64"),
    })

    expect(document.kind).toBe("id_card")
    expect(logger.warn).toHaveBeenCalledWith("affiliate_payee_document_delete_failed affiliate=aff_1 kind=id_card")
    expect(JSON.stringify(logger.warn.mock.calls)).not.toMatch(/private-|affiliate-kyc-/)
  })
})

describe("setPayeeDocumentStep compensation", () => {
  it("step ถัดไป throw → คืนค่าเดิมทุก field ที่เขียน", async () => {
    const { createWorkflow, createStep, WorkflowResponse } = jest.requireActual("@medusajs/framework/workflows-sdk")
    const rows = [original()]
    const before = { ...rows[0] }
    const { container } = setup(rows)
    const boom = createStep("kyc4b-test-boom", async () => {
      throw new Error("next step failed")
    })
    const workflow = createWorkflow(
      `kyc4b-test-set-document-${Math.random()}`,
      function (input: { affiliate_id: string; kind: "id_card"; file_id: string; mime: string }) {
        const out = setPayeeDocumentStep(input)
        boom()
        return new WorkflowResponse(out)
      }
    )

    const { errors } = await workflow(container).run({
      input: { affiliate_id: "aff_1", kind: "id_card", file_id: "private-9-new.png", mime: "image/png" },
      throwOnError: false,
    })

    expect(errors).toHaveLength(1)
    expect(rows[0]).toEqual(before)
  })
})
