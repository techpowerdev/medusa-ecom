import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { LINE_LINK_BUSY, LOCK_FAILURE } from "../../../modules/line-auth/errors"
import { createAffiliateAccountWorkflow } from "../../../workflows/create-affiliate-account"
import { refetchAffiliate } from "../helpers"
import { PostAffiliateRegisterPayeeSchemaType, PostAffiliateRegisterSchemaType } from "../validators"

// Called with the token from /auth/affiliate/emailpass/register (or login without an affiliate yet)
export async function POST(
  req: AuthenticatedMedusaRequest<PostAffiliateRegisterSchemaType | PostAffiliateRegisterPayeeSchemaType>,
  res: MedusaResponse
) {
  // Same guard as Medusa's POST /store/customers
  if (req.auth_context.actor_id) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Request already authenticated as an affiliate."
    )
  }

  // spec 13 กฎ 18a: body เดิม `{ name, code }` (ช่วงเปลี่ยนผ่าน) หรือ body ใหม่ `{ code, ...ข้อมูลผู้รับเงิน }` — middleware เลือก schema แล้ว
  const body = req.validatedBody
  const account =
    "name" in body
      ? { name: body.name, code: body.code }
      : (({ code, ...payee }) => ({ code, payee }))(body)

  // spec 11 กฎ 21c (LINE-N4): รอ lock `auth-link:<identity>` เกิน 5 วิ/Locking ล่ม → LINE_LINK_BUSY (ลองใหม่ได้) ไม่ใช่ 500
  const { result } = await createAffiliateAccountWorkflow(req.scope)
    .run({ input: { authIdentityId: req.auth_context.auth_identity_id, ...account } })
    .catch((error: unknown) => {
      if (LOCK_FAILURE.test((error as Error)?.message ?? "")) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "Registration is in progress, please try again", LINE_LINK_BUSY)
      }
      throw error
    })

  res.json({ affiliate: await refetchAffiliate(result.id, req.scope) })
}
