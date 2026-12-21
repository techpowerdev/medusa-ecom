import { AuthenticatedMedusaRequest, MedusaResponse, refetchEntities } from "@medusajs/framework/http"

// spec 13 KYC-10b (AC-448, review #930): ป้าย "Pending review" ของตาราง Affiliates ขอ `payee_profile.verification_status` ผ่าน `fields`
// (relation ภายใน module) แบบ query ปกติของ Medusa — route ไม่แนบ field พิเศษ
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { data: affiliates, metadata } = await refetchEntities({
    entity: "affiliate",
    idOrFilter: req.filterableFields,
    scope: req.scope,
    fields: req.queryConfig.fields,
    pagination: req.queryConfig.pagination,
  })
  res.json({ affiliates, count: metadata.count, limit: metadata.take, offset: metadata.skip })
}
