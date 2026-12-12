import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestLineEmailVerificationWorkflow } from "../../../../../workflows/request-line-email-verification"
import { withLineEmailLockBusy } from "../lock-busy"
import type { PostLineEmailRequestSchemaType } from "../middlewares"

// LINE-3b (spec 11 กฎ 7a, 7b): ขอ OTP ยืนยันอีเมลของ identity LINE ที่ยังไม่มี customer — token `allowUnregistered`
export async function POST(req: AuthenticatedMedusaRequest<PostLineEmailRequestSchemaType>, res: MedusaResponse) {
  await withLineEmailLockBusy(() =>
    requestLineEmailVerificationWorkflow(req.scope).run({
      input: { actorType: "customer", authIdentityId: req.auth_context.auth_identity_id, email: req.validatedBody.email },
    })
  )
  res.json({ requested: true })
}
