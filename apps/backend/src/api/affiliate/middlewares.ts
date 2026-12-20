import {
  authenticate,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
  MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { PostLineLinkSchema } from "../line-link"
import { PostLineEmailConfirmSchema, PostLineEmailRequestSchema } from "../store/customers/line-email/middlewares"
import { AFFILIATE_CODE_RESERVED } from "../../modules/affiliate/errors"
import { requireAffiliateStatus } from "./helpers"
import {
  GetAffiliateEarningsSchema,
  GetAffiliateListSchema,
  GetAffiliateProductsSchema,
  isReservedAffiliateCode,
  pickAffiliateRegisterSchema,
  PostAffiliatePayeeDocumentSchema,
  PostAffiliatePayeeSchema,
  PostAffiliateWithdrawalSchema,
  RESERVED_CODE_MESSAGE,
} from "./validators"

// กฎ 18: ทุก route ใต้ /affiliate/* ยกเว้น register และ line-email/{request,confirm} (LINE-4, spec 11 กฎ 7) — regex เพราะ matcher ซ้อนกันทำงานทั้งคู่
// (`/affiliate/*` จะครอบ register ที่ต้องใช้ allowUnregistered); regex ถูกเรียงก่อน matcher แบบ static ของ Medusa
// flag i: Express จับ route แบบไม่สนตัวพิมพ์ (`/AFFILIATE/me` ถึง route เดียวกัน) — review #110
export const AFFILIATE_PORTAL_MATCHER = /^\/affiliate\/(?!(?:register|line-email\/(?:request|confirm))\/?$).+/i

// CORE-84 (spec 01 กฎข้อ 140, ADR-028): error ของ zod validator ไม่มี code → ตรวจคำสงวนก่อน validate แล้วตอบ 400 พร้อม code
// (refine ใน schema คงไว้ — AC-53 ของ spec 05 ตรวจ schema ตรง)
const rejectReservedAffiliateCode = (req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) =>
  next(
    isReservedAffiliateCode((req.body as { code?: unknown } | undefined)?.code)
      ? new MedusaError(MedusaError.Types.INVALID_DATA, RESERVED_CODE_MESSAGE, AFFILIATE_CODE_RESERVED)
      : undefined
  )

// spec 13 กฎ 18a: เลือก schema ตามรูปของ body (เดิม/ใหม่) ต่อ request
const validateRegisterBody = (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) =>
  validateAndTransformBody(pickAffiliateRegisterSchema(req.body))(req, res, next)

const query = (schema: Parameters<typeof validateAndTransformQuery>[0]) =>
  validateAndTransformQuery(schema, { isList: false })

// Q6: pending → เฉพาะ /affiliate/me; suspended → me, earnings, payouts (อ่านอย่างเดียว); products/programs เฉพาะ active
export const affiliatePortalMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/affiliate/register",
    middlewares: [
      authenticate("affiliate", ["session", "bearer"], { allowUnregistered: true }),
      rejectReservedAffiliateCode,
      validateRegisterBody,
    ],
  },
  // LINE-4 (spec 11 กฎ 7): identity LINE ที่ยังไม่มี affiliate ยืนยันอีเมลก่อน register — workflow ของ LINE-3b/3c
  {
    method: ["POST"],
    matcher: "/affiliate/line-email/request",
    middlewares: [
      authenticate("affiliate", ["session", "bearer"], { allowUnregistered: true }),
      validateAndTransformBody(PostLineEmailRequestSchema),
    ],
  },
  {
    method: ["POST"],
    matcher: "/affiliate/line-email/confirm",
    middlewares: [
      authenticate("affiliate", ["session", "bearer"], { allowUnregistered: true }),
      validateAndTransformBody(PostLineEmailConfirmSchema),
    ],
  },
  {
    matcher: AFFILIATE_PORTAL_MATCHER,
    middlewares: [authenticate("affiliate", ["session", "bearer"])],
  },
  {
    method: ["GET"],
    matcher: "/affiliate/me/programs",
    middlewares: [requireAffiliateStatus("active"), query(GetAffiliateListSchema)],
  },
  {
    method: ["GET"],
    matcher: "/affiliate/me/earnings",
    middlewares: [requireAffiliateStatus("active", "suspended"), query(GetAffiliateEarningsSchema)],
  },
  {
    method: ["GET"],
    matcher: "/affiliate/me/payouts",
    middlewares: [requireAffiliateStatus("active", "suspended"), query(GetAffiliateListSchema)],
  },
  // spec 12 XP-4 (กฎ 5, 6): ถอนผ่าน Xendit เฉพาะ active (pending/suspended → 403)
  {
    method: ["GET"],
    matcher: "/affiliate/me/withdrawable",
    middlewares: [requireAffiliateStatus("active")],
  },
  {
    method: ["POST"],
    matcher: "/affiliate/me/withdrawals",
    middlewares: [requireAffiliateStatus("active"), validateAndTransformBody(PostAffiliateWithdrawalSchema)],
  },
  // spec 13 KYC-3 (กฎ 12): pending/active เขียนข้อมูลผู้รับเงินได้, suspended อ่านอย่างเดียว (GET ทุกสถานะ — auth จาก matcher ข้างบน)
  {
    method: ["POST"],
    matcher: "/affiliate/me/payee",
    middlewares: [requireAffiliateStatus("pending", "active"), validateAndTransformBody(PostAffiliatePayeeSchema)],
  },
  // spec 13 KYC-4b (กฎ 6, ADR-052 D2): body base64 ของไฟล์ ≤ 10 MB → bodyParser 14mb เฉพาะ path นี้ (path อื่นคงค่าเริ่มต้น)
  {
    method: ["POST"],
    matcher: "/affiliate/me/payee/documents/:kind",
    bodyParser: { sizeLimit: "14mb" },
    middlewares: [requireAffiliateStatus("pending", "active"), validateAndTransformBody(PostAffiliatePayeeDocumentSchema)],
  },
  {
    method: ["GET"],
    matcher: "/affiliate/products",
    middlewares: [requireAffiliateStatus("active"), query(GetAffiliateProductsSchema)],
  },
  // LINE-5a (spec 11 กฎ 10): auth จาก AFFILIATE_PORTAL_MATCHER ข้างบน (ทุกสถานะ — ไม่ผูกกับ Q6)
  {
    method: ["POST"],
    matcher: "/affiliate/me/line",
    middlewares: [validateAndTransformBody(PostLineLinkSchema)],
  },
]
