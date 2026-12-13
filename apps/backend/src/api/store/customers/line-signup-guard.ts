import {
  authenticate,
  type AuthenticatedMedusaRequest,
  type MedusaNextFunction,
  type MedusaResponse,
  type MiddlewareRoute,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import {
  LINE_EMAIL_NOT_VERIFIED,
  LINE_LINK_BUSY,
  LOCK_FAILURE,
  LOCK_TIMED_OUT,
} from "../../../modules/line-auth/errors"

// กฎ 22a: guard ส่ง id ของ identity LINE (ที่อ่านจาก DB แล้ว) ให้ lockLineSignup — ไม่อ่านซ้ำ
const lineSignupIdentity = new WeakMap<object, string>()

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
      if (line) lineSignupIdentity.set(req, authIdentityId)
    }
    next()
  } catch (error) {
    next(error)
  }
}

// spec 11 กฎ 22 (ADR-049): ถือ `auth-link:<identity>` ตลอดช่วงที่ route ของ Medusa (createCustomerAccountWorkflow → setAuthAppMetadataStep)
// ทำงาน — key/timeout เดียวกับ create-affiliate-account และ provider `line` จึงไม่เขียน app_metadata ทับกัน
// ต้องไม่ reject ออกไป: wrapHandler ของ Medusa await middleware แล้วเรียก next(err) เมื่อ reject = next ซ้ำหลัง response (กฎ 22c)
export async function lockLineSignup(req: AuthenticatedMedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const authIdentityId = lineSignupIdentity.get(req)
  if (!authIdentityId) return next()

  let started = false
  try {
    await req.scope.resolve(Modules.LOCKING).execute(
      `auth-link:${authIdentityId}`,
      () =>
        new Promise<void>((resolve) => {
          started = true
          // client ตัดการเชื่อมต่อระหว่างรอ lock → "close" เกิดไปแล้ว จะไม่มีอะไรปล่อย lock — ไม่ส่งต่อให้ route
          if (res.destroyed || res.writableFinished) return resolve()
          // ปล่อยเมื่อ response จบหรือ client ตัดการเชื่อมต่อ (ตัวใดก่อน — resolve ซ้ำไม่มีผล)
          res.once("finish", () => resolve())
          res.once("close", () => resolve())
          next()
        }),
      { timeout: 5, expire: 30 }
    )
  } catch (error) {
    const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
    if (started) {
      // renewal abort / ปล่อย lock ล้ม หลังส่งต่อให้ route แล้ว — response เป็นของ route; log ประเภทเหตุอย่างเดียว (กฎ 6)
      logger.warn("[line-signup] signup_lock_lost")
      return
    }
    const message = (error as Error)?.message ?? ""
    if (message === LOCK_TIMED_OUT || LOCK_FAILURE.test(message)) {
      logger.warn(`[line-signup] ${message === LOCK_TIMED_OUT ? "lock_timeout" : "lock_unavailable"}`)
      return next(new MedusaError(MedusaError.Types.INVALID_DATA, "Linking is in progress, please try again", LINE_LINK_BUSY))
    }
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
      lockLineSignup,
    ],
  },
]
