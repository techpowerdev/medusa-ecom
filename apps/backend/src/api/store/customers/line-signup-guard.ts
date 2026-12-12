import {
  authenticate,
  type AuthenticatedMedusaRequest,
  type MedusaNextFunction,
  type MedusaResponse,
  type MiddlewareRoute,
} from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { LINE_EMAIL_NOT_VERIFIED } from "../../../modules/line-auth/errors"

// spec 11 กฎ 7d (ADR-048): validateCustomerAccountCreation ของ Medusa ข้ามการเทียบอีเมลเมื่อ identity ไม่มีอีเมล
// → identity LINE อย่างเดียวที่ยังไม่มี user_metadata.email ห้ามสร้าง customer (อีเมลต้องมาจาก LINE หรือยืนยันด้วย OTP ก่อน)
// อ่าน identity จาก DB ด้วย auth_identity_id — user_metadata ใน JWT เป็นค่า ณ ตอนออก token
export async function guardLineSignupEmail(
  req: AuthenticatedMedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    const authIdentityId = req.auth_context?.auth_identity_id
    if (authIdentityId) {
      const identity = await req.scope
        .resolve(Modules.AUTH)
        .retrieveAuthIdentity(authIdentityId, { relations: ["provider_identities"] })
      const providers = identity.provider_identities ?? []
      const line = providers.find((p) => p.provider === "line")
      if (line && !providers.some((p) => p.provider === "emailpass") && !line.user_metadata?.email) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "The LINE account has no verified email address",
          LINE_EMAIL_NOT_VERIFIED
        )
      }
    }
    next()
  } catch (error) {
    next(error)
  }
}

// authenticate ซ้ำกับของ Medusa บน route เดียวกัน (allowUnregistered) — ไม่พึ่งลำดับ middleware ของ core กับของเรา
export const storeCustomerLineSignupMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/customers",
    middlewares: [
      authenticate("customer", ["session", "bearer"], { allowUnregistered: true }),
      guardLineSignupEmail,
    ],
  },
]
