import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { confirmLineEmailWorkflow } from "../../../../workflows/confirm-line-email"
import { withLineEmailLockBusy } from "../../../store/customers/line-email/lock-busy"
import type { PostLineEmailConfirmSchemaType } from "../../../store/customers/line-email/middlewares"

// LINE-4 (spec 11 กฎ 7c): คู่ของ /store/customers/line-email/confirm สำหรับ identity LINE ที่ยังไม่มี affiliate — token `allowUnregistered`
export async function POST(req: AuthenticatedMedusaRequest<PostLineEmailConfirmSchemaType>, res: MedusaResponse) {
  const { result } = await withLineEmailLockBusy(() =>
    confirmLineEmailWorkflow(req.scope).run({
      input: { actorType: "affiliate", authIdentityId: req.auth_context.auth_identity_id, code: req.validatedBody.code.trim() },
    })
  )
  res.json({ email: result.email })
}
