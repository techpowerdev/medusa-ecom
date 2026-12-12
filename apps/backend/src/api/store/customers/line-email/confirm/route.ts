import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { confirmLineEmailWorkflow } from "../../../../../workflows/confirm-line-email"
import { withLineEmailLockBusy } from "../lock-busy"
import type { PostLineEmailConfirmSchemaType } from "../middlewares"

// LINE-3c (spec 11 กฎ 7c): ยืนยัน OTP ของ identity LINE ที่ยังไม่มี customer — token `allowUnregistered`
export async function POST(req: AuthenticatedMedusaRequest<PostLineEmailConfirmSchemaType>, res: MedusaResponse) {
  const { result } = await withLineEmailLockBusy(() =>
    confirmLineEmailWorkflow(req.scope).run({
      input: { actorType: "customer", authIdentityId: req.auth_context.auth_identity_id, code: req.validatedBody.code.trim() },
    })
  )
  res.json({ email: result.email })
}
