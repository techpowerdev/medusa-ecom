import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { LINE_LINK_BUSY } from "../../../../../modules/line-auth/errors"
import { requestLineEmailVerificationWorkflow } from "../../../../../workflows/request-line-email-verification"
import { LOCK_FAILURE } from "../../../../line-link"
import type { PostLineEmailRequestSchemaType } from "../middlewares"

// LINE-3b (spec 11 กฎ 7a, 7b): ขอ OTP ยืนยันอีเมลของ identity LINE ที่ยังไม่มี customer — token `allowUnregistered`
export async function POST(req: AuthenticatedMedusaRequest<PostLineEmailRequestSchemaType>, res: MedusaResponse) {
  try {
    await requestLineEmailVerificationWorkflow(req.scope).run({
      input: { actorType: "customer", authIdentityId: req.auth_context.auth_identity_id, email: req.validatedBody.email },
    })
  } catch (error) {
    // รอ lock หมดเวลา → ลองใหม่ได้ (ไม่ใช่ 500) — แบบเดียวกับเชื่อม LINE
    if (LOCK_FAILURE.test((error as Error)?.message ?? "")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "A request is in progress, please try again", LINE_LINK_BUSY)
    }
    throw error
  }
  res.json({ requested: true })
}
