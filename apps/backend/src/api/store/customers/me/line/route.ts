import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { lineLinkStatus, linkLine, type PostLineLinkSchemaType } from "../../../../line-link"

// LINE-5a (spec 11 กฎ 10, 18): สถานะ + เชื่อม LINE ของ customer ที่ล็อกอิน
export const GET = (req: AuthenticatedMedusaRequest, res: MedusaResponse) => lineLinkStatus(req, res, "customer")

export const POST = (req: AuthenticatedMedusaRequest<PostLineLinkSchemaType>, res: MedusaResponse) =>
  linkLine(req, res, "customer")
