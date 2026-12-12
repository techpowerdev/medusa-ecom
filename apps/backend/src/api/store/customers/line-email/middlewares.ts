import {
  authenticate,
  validateAndTransformBody,
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
  type MiddlewareRoute,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { LINE_EMAIL_NOT_ALLOWED } from "../../../../modules/line-auth/errors"

// อีเมลรับเป็นค่าใดก็ได้ — workflow normalize + isEmail แล้วตอบ LINE_EMAIL_INVALID (กฎ 7a) แทน error ของ zod
export const PostLineEmailRequestSchema = z.object({ email: z.unknown() })
export type PostLineEmailRequestSchemaType = z.infer<typeof PostLineEmailRequestSchema>

// กฎ 7e: route verification ของ Medusa ห้ามออกรหัส `line_otp`/`line_email` — ต้องผ่าน workflow ของเราที่มีเพดาน (กฎ 7b)
// อ่าน body ดิบ (ไม่พึ่งลำดับเทียบกับ validator ของ Medusa ที่เติม code_provider ค่าเริ่มต้น "token")
export function blockLineVerificationRequest(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const body = (req.body ?? {}) as Record<string, unknown>
  if (body.entity_type === "line_email" || body.code_provider === "line_otp") {
    return next(
      new MedusaError(MedusaError.Types.INVALID_DATA, "Use the LINE email verification route", LINE_EMAIL_NOT_ALLOWED)
    )
  }
  next()
}

// LINE-3b (spec 11 กฎ 7a, 7e) — LINE-3c เพิ่ม confirm
export const lineEmailMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/customers/line-email/request",
    middlewares: [
      authenticate("customer", ["session", "bearer"], { allowUnregistered: true }),
      validateAndTransformBody(PostLineEmailRequestSchema),
    ],
  },
  {
    method: ["POST"],
    matcher: "/auth/verification/request",
    middlewares: [blockLineVerificationRequest],
  },
]
