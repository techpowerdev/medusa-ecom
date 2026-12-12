import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestLineEmailVerificationWorkflow } from "../../../../workflows/request-line-email-verification"
import { withLineEmailLockBusy } from "../../../store/customers/line-email/lock-busy"
import type { PostLineEmailRequestSchemaType } from "../../../store/customers/line-email/middlewares"

// LINE-4 (spec 11 กฎ 7a, 7b): คู่ของ /store/customers/line-email/request สำหรับ identity LINE ที่ยังไม่มี affiliate — token `allowUnregistered`
export async function POST(req: AuthenticatedMedusaRequest<PostLineEmailRequestSchemaType>, res: MedusaResponse) {
  await withLineEmailLockBusy(() =>
    requestLineEmailVerificationWorkflow(req.scope).run({
      input: { actorType: "affiliate", authIdentityId: req.auth_context.auth_identity_id, email: req.validatedBody.email },
    })
  )
  res.json({ requested: true })
}
