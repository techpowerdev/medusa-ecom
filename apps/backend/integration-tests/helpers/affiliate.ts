// spec 12 (XP-4): JWT ของ actor `affiliate` สำหรับเรียก portal API (`/affiliate/*`) ใน integration test
// ออก token ด้วย jwtSecret ของ projectConfig แบบ helpers/admin.ts — ไม่ต้องผ่าน emailpass/register
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, generateJwtToken } from "@medusajs/framework/utils"

export function affiliateHeaders(container: MedusaContainer, affiliateId: string): { authorization: string } {
  const { http } = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig
  const token = generateJwtToken(
    {
      actor_id: affiliateId,
      actor_type: "affiliate",
      auth_identity_id: `authid_${affiliateId}`,
      app_metadata: { affiliate_id: affiliateId },
    },
    { secret: http.jwtSecret as string, expiresIn: "1d" }
  )
  return { authorization: `Bearer ${token}` }
}
