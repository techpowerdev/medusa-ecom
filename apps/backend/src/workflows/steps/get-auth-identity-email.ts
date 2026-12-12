import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { normalizeEmail } from "../../lib/normalize-email"
import { AFFILIATE_MODULE } from "../../modules/affiliate"
import AffiliateModuleService from "../../modules/affiliate/service"
import { LINE_EMAIL_ACCOUNT_EXISTS, LINE_EMAIL_NOT_VERIFIED } from "../../modules/line-auth/errors"

// The affiliate email comes from the auth identity, not the request body (spec 05 กฎ 13):
// emailpass `entity_id` → otherwise (LINE-4, spec 11 กฎ 9) `user_metadata.email` of provider `line`
// (sent by LINE or verified with OTP — set only by the provider/confirm-line-email, never from a body)
export const getAuthIdentityEmailStep = createStep(
  "get-auth-identity-email",
  async (authIdentityId: string, { container }) => {
    const authModule = container.resolve(Modules.AUTH)
    const identity = await authModule.retrieveAuthIdentity(authIdentityId, {
      relations: ["provider_identities"],
    })
    const emailpass = identity.provider_identities?.find((p) => p.provider === "emailpass")?.entity_id
    if (emailpass) {
      return new StepResponse(emailpass)
    }

    const lineEmail = identity.provider_identities?.find((p) => p.provider === "line")?.user_metadata?.email
    if (typeof lineEmail !== "string" || !lineEmail) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "The account has no verified email", LINE_EMAIL_NOT_VERIFIED)
    }
    const email = normalizeEmail(lineEmail)

    // กฎ 8 (Q-R60-2): ไม่ auto-link — ให้ล็อกอินวิธีเดิมแล้วเชื่อม LINE ที่ Profile (unique `email` ของ model ยังกันกรณียิงพร้อมกัน)
    const affiliateModule: AffiliateModuleService = container.resolve(AFFILIATE_MODULE)
    const [, count] = await affiliateModule.listAndCountAffiliates({ email }, { take: 1 })
    if (count > 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "An affiliate account with this email already exists",
        LINE_EMAIL_ACCOUNT_EXISTS
      )
    }

    return new StepResponse(email)
  }
)
