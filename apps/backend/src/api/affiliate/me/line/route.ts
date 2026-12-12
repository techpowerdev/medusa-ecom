import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { lineLinkStatus, linkLine, type PostLineLinkSchemaType, unlinkLine } from "../../../line-link"

// LINE-5a/5b (spec 11 กฎ 10, 11, 18): สถานะ + เชื่อม/ยกเลิก LINE ของ affiliate ที่ล็อกอิน (auth จาก AFFILIATE_PORTAL_MATCHER)
export const GET = (req: AuthenticatedMedusaRequest, res: MedusaResponse) => lineLinkStatus(req, res, "affiliate")

export const POST = (req: AuthenticatedMedusaRequest<PostLineLinkSchemaType>, res: MedusaResponse) =>
  linkLine(req, res, "affiliate")

export const DELETE = (req: AuthenticatedMedusaRequest, res: MedusaResponse) => unlinkLine(req, res, "affiliate")
