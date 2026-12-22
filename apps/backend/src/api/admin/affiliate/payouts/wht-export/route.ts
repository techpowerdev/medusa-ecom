import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { AFFILIATE_MODULE } from "../../../../../modules/affiliate"
import AffiliateModuleService from "../../../../../modules/affiliate/service"
import {
  streamWhtExport,
  WHT_EXPORT_BATCH,
  WHT_EXPORT_ORDER,
  WHT_EXPORT_STREAM_FAILED_LOG,
  whtExportFilename,
  whtExportFilters,
  WhtExportPayout,
} from "../../../../../modules/affiliate/utils/wht-export"
import { AdminWhtExportParams } from "../../validators"

const SELECT = [
  "id",
  "method",
  "status",
  "paid_at",
  "amount",
  "raw_amount",
  "wht_rate",
  "raw_wht_rate",
  "wht_amount",
  "raw_wht_amount",
  "fee",
  "raw_fee",
  "net_amount",
  "raw_net_amount",
  "wht_payee",
]

/**
 * spec 12 กฎ 44 (XP-N21 — Q-KYC-17; owner 2026-12-21 เฉพาะ paid): CSV รายการจ่ายที่ `paid_at` อยู่ใน [paid_from, paid_to) สำหรับ ภ.ง.ด./50 ทวิ
 * auth admin ของ Medusa (/admin/*); stream ทีละชุดลง response — ไม่เก็บไฟล์ใน File Module และ body ไม่ลง log (PII — spec 13 กฎ 13)
 * อ่าน module เดียว ไม่เขียนข้อมูล → ไม่ต้องเป็น workflow (แบบ reports/summary)
 */
export async function GET(req: AuthenticatedMedusaRequest<unknown, AdminWhtExportParams>, res: MedusaResponse) {
  const { paid_from, paid_to } = req.validatedQuery as AdminWhtExportParams
  const service: AffiliateModuleService = req.scope.resolve(AFFILIATE_MODULE)
  const page = (skip: number) =>
    service.listAffiliatePayouts(
      whtExportFilters(paid_from, paid_to),
      { select: SELECT, order: WHT_EXPORT_ORDER, skip, take: WHT_EXPORT_BATCH }
    ) as unknown as Promise<WhtExportPayout[]>

  // ชุดแรกก่อนตั้ง header — DB ล้มตอนเริ่มยังตอบ error เป็น JSON ได้
  const rows = await page(0)
  res.set({
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="${whtExportFilename(paid_from, paid_to)}"`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  })
  res.status(200)
  try {
    // client ปิดเมื่อใดหยุดทันที (ไม่ query/เขียน batch ถัดไป — review #946)
    await streamWhtExport(res, rows, page)
  } catch (e) {
    // ส่ง header/byte ไปแล้ว → ปิด connection แทนการให้ error handler ส่ง JSON ซ้ำ; log เฉพาะ code (ไม่มีข้อมูลแถว — PII)
    res.destroy()
    const code = (e as { code?: unknown } | undefined)?.code
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(`${WHT_EXPORT_STREAM_FAILED_LOG} code=${typeof code === "string" ? code : "unknown"}`)
  }
}
