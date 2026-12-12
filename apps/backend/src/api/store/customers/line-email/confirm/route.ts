import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { LINE_LINK_BUSY } from "../../../../../modules/line-auth/errors"
import { confirmLineEmailWorkflow } from "../../../../../workflows/confirm-line-email"
import { LOCK_FAILURE } from "../../../../line-link"
import type { PostLineEmailConfirmSchemaType } from "../middlewares"

// LINE-3c (spec 11 กฎ 7c): ยืนยัน OTP ของ identity LINE ที่ยังไม่มี customer — token `allowUnregistered`
export async function POST(req: AuthenticatedMedusaRequest<PostLineEmailConfirmSchemaType>, res: MedusaResponse) {
  let email: string
  try {
    const { result } = await confirmLineEmailWorkflow(req.scope).run({
      input: { actorType: "customer", authIdentityId: req.auth_context.auth_identity_id, code: req.validatedBody.code.trim() },
    })
    email = result.email
  } catch (error) {
    // รอ lock หมดเวลา → ลองใหม่ได้ (ไม่ใช่ 500) — แบบเดียวกับขอ OTP
    if (LOCK_FAILURE.test((error as Error)?.message ?? "")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "A request is in progress, please try again", LINE_LINK_BUSY)
    }
    throw error
  }
  res.json({ email })
}
