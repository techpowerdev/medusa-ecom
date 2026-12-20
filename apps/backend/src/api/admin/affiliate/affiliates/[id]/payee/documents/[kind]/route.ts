import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { Readable } from "stream"
import { pipeline } from "stream/promises"
import { AFFILIATE_MODULE } from "../../../../../../../../modules/affiliate"
import { AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND } from "../../../../../../../../modules/affiliate/errors"
import AffiliateModuleService from "../../../../../../../../modules/affiliate/service"
import { isPayeeDocumentKind, payeeDocumentExt } from "../../../../../../../../workflows/affiliate/payee-document"

// spec 13 KYC-4b (กฎ 14, ADR-052 D1/D4): แอดมินเปิดเอกสารของ affiliate — stream จาก File Module (ไม่มี URL); auth admin ของ Medusa
const notFound = () =>
  new MedusaError(MedusaError.Types.NOT_FOUND, "Payee document not found", AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND)

// ไฟล์หายจากที่เก็บ: file-local = ENOENT (emit ตอนเปิด stream), r2-file = NoSuchKey จาก GetObject
const isMissingFile = (e: unknown) => {
  const err = e as { code?: unknown; name?: unknown } | undefined
  return err?.code === "ENOENT" || err?.name === "NoSuchKey" || err?.name === "NotFound"
}

/** เปิด stream ให้ได้ข้อมูล/จบ ก่อนตั้ง header — error ตอนเปิดยังตอบเป็น JSON ได้ */
const openStream = async (fileId: string, req: AuthenticatedMedusaRequest): Promise<Readable> => {
  try {
    const stream = await req.scope.resolve(Modules.FILE).getDownloadStream(fileId)
    await new Promise<void>((resolve, reject) => {
      stream.once("readable", resolve)
      stream.once("error", reject)
    })
    return stream
  } catch (e) {
    throw isMissingFile(e) ? notFound() : e
  }
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { id, kind } = req.params
  if (!isPayeeDocumentKind(kind)) {
    throw notFound()
  }
  const service: AffiliateModuleService = req.scope.resolve(AFFILIATE_MODULE)
  const [row] = await service.listAffiliatePayeeProfiles(
    { affiliate_id: id },
    { select: [`${kind}_file_id`, `${kind}_mime`], take: 1 }
  )
  const fileId = row?.[`${kind}_file_id`]
  const mime = row?.[`${kind}_mime`]
  if (!fileId || !mime) {
    throw notFound()
  }

  const stream = await openStream(fileId, req)
  res.set({
    "Content-Type": mime,
    "Content-Disposition": `inline; filename="${kind}.${payeeDocumentExt(mime)}"`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  })
  try {
    await pipeline(stream, res)
  } catch (e) {
    if (!res.headersSent) {
      throw e
    }
    // review #914 nit 1: ส่ง header/byte ไปแล้ว (ที่เก็บขาดกลางทาง/ผู้ใช้ปิดแท็บ) → ปิด connection แทนการให้ error handler ส่ง JSON ซ้ำ
    // log เฉพาะ affiliate/kind/code — ข้อความ error ของ SDK อาจมี key ของไฟล์ (กฎ 13)
    res.destroy()
    const code = (e as { code?: unknown } | undefined)?.code
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`affiliate_payee_document_stream_failed affiliate=${id} kind=${kind} code=${typeof code === "string" ? code : "unknown"}`)
  }
}
