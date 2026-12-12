import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { lineLinkStatus, linkLine, type PostLineLinkSchemaType, unlinkLine } from "../../../../line-link"

// LINE-5a/5b (spec 11 กฎ 10, 11, 18): สถานะ + เชื่อม/ยกเลิก LINE ของ customer ที่ล็อกอิน
export const GET = (req: AuthenticatedMedusaRequest, res: MedusaResponse) => lineLinkStatus(req, res, "customer")

export const POST = (req: AuthenticatedMedusaRequest<PostLineLinkSchemaType>, res: MedusaResponse) =>
  linkLine(req, res, "customer")

export const DELETE = (req: AuthenticatedMedusaRequest, res: MedusaResponse) => unlinkLine(req, res, "customer")
