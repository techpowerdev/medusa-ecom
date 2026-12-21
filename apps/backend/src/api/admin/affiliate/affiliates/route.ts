import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntities } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { data: affiliates, metadata } = await refetchEntities({
    entity: "affiliate",
    idOrFilter: req.filterableFields,
    scope: req.scope,
    fields: req.queryConfig.fields,
    pagination: req.queryConfig.pagination,
  })
  // spec 13 KYC-7b2 (AC-429): ป้าย "Pending review" ในตาราง Affiliates — สถานะการตรวจของแถวในหน้านี้ (query เดียว; ไม่มี profile = null)
  // affiliate กับ payee profile ไม่มี relation (affiliate_id ข้อความ) จึงแนบเอง; ดึงเฉพาะสถานะ ไม่มี PII ของ profile (กฎ 13)
  // แนบเฉพาะชุด field เริ่มต้น (ไม่ส่ง `fields`) — ผู้เรียกที่เลือก field เอง (ชื่อ/ตัวเลือก affiliate — AF-14, ADM-17) ได้เฉพาะที่ขอ
  const ids = req.query.fields === undefined ? affiliates.map((a: { id: string }) => a.id) : []
  if (!ids.length) {
    res.json({ affiliates, count: metadata.count, limit: metadata.take, offset: metadata.skip })
    return
  }
  const { data: profiles } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "affiliate_payee_profile",
    fields: ["affiliate_id", "verification_status"],
    filters: { affiliate_id: ids },
  })
  const statusOf = new Map(profiles.map((p: { affiliate_id: string; verification_status: string }) => [p.affiliate_id, p.verification_status]))
  res.json({
    affiliates: affiliates.map((a: { id: string }) => ({ ...a, payee_verification_status: statusOf.get(a.id) ?? null })),
    count: metadata.count,
    limit: metadata.take,
    offset: metadata.skip,
  })
}
