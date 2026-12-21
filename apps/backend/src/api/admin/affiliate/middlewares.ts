import {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
  MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { tiebreakById } from "../../../lib/tiebreak-by-id"
import {
  AdminAffiliateSummaryParams,
  AdminApprovePayout,
  AdminCreateAffiliateProgram,
  AdminCreatePayout,
  AdminGetAffiliateParams,
  AdminListAffiliatePrograms,
  AdminListAffiliates,
  AdminListCommissionEntries,
  AdminListPayouts,
  AdminMarkPayoutPaid,
  AdminRejectAffiliatePayee,
  AdminRejectPayout,
  AdminResolvePayout,
  AdminUpdateAffiliate,
  AdminUpdateAffiliateSettings,
  AdminUpdateAffiliateProgram,
  AdminVerifyAffiliatePayee,
} from "./validators"

// /admin/* ถูก Medusa บังคับ auth ของ admin user อยู่แล้ว
const PROGRAM_FIELDS = [
  "id",
  "name",
  "starts_at",
  "ends_at",
  "status",
  "announce_text",
  "commission_type",
  "commission_value",
  "scope",
  "attribution_window_days",
  "cap_per_order",
  "hold_days",
  "created_at",
  "updated_at",
]
// spec 13 KYC-10b (AC-433): ไม่มีข้อมูลรับเงินบนแถว affiliate แล้ว; สถานะตรวจ profile ขอเพิ่มด้วย `fields=+payee_profile.verification_status` (AC-448)
const AFFILIATE_FIELDS = ["id", "email", "name", "code", "status", "created_at"]
/**
 * spec 13 KYC-10b (AC-448, กฎ 13 — review #939): relation `payee_profile` ห้ามเป็นทางอ่าน PII ของ profile — route ของ affiliate รับ `fields`
 * เฉพาะ field ของแถว affiliate + `payee_profile.verification_status`; อย่างอื่น (เช่น `+payee_profile.tax_id`, `*payee_profile`) → 400
 * `allowed` ของ Medusa 2.23.1 ตัด field ทิ้งเงียบๆ (และบังคับ `order` ให้อยู่ใน allowed ด้วย) จึงตรวจเองก่อน `validateAndTransformQuery`
 */
const AFFILIATE_ALLOWED_FIELDS = new Set([...AFFILIATE_FIELDS, "updated_at", "deleted_at", "payee_profile.verification_status"])
export const rejectFieldsOutside =
  (allowed: Set<string>) => (req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    const raw = req.query.fields
    const tokens = (Array.isArray(raw) ? raw : raw === undefined ? [] : [raw])
      .flatMap((value) => String(value).split(","))
      .map((token) => token.trim())
      .filter(Boolean)
    // `-x` (ตัดออกจากค่าเริ่มต้น) ไม่เปิดข้อมูลเพิ่ม; `+x`/` x` (query string ถอด `+` เป็นช่องว่าง) = เพิ่ม; `*x`/`x.*` = ทั้ง relation
    const rejected = tokens
      .filter((token) => !token.startsWith("-"))
      .map((token) => token.replace(/^[+\s]+/, ""))
      .filter((field) => !allowed.has(field))
    if (rejected.length) {
      return next(new MedusaError(MedusaError.Types.INVALID_DATA, `Requested fields [${rejected.join(", ")}] are not valid`))
    }
    next()
  }
const ENTRY_FIELDS = [
  "id",
  "affiliate_id",
  "program_id",
  "order_id",
  "line_item_id",
  "amount",
  "currency",
  "status",
  "reason",
  "matures_at",
  "created_at",
]
const PAYOUT_FIELDS = [
  "id",
  "affiliate_id",
  "amount",
  "currency",
  "period_from",
  "period_to",
  "status",
  "paid_at",
  "reference",
  "entry_ids",
  "created_at",
  // spec 12 (XP-3): destination คืนแบบ mask เท่านั้น (toAdminPayout — กฎ 17)
  "method",
  "fee",
  "net_amount",
  "destination",
  "xendit_payout_id",
  "xendit_status",
  "failure_code",
  "rejection_reason",
  "requested_at",
  "approved_at",
  "approved_by",
  "resend_stopped_at",
  // XP-N5 (กฎ 24g): admin เท่านั้น — ไม่อยู่ใน allow-list ของ portal
  "xendit_conflict_at",
  "updated_at",
]

// AF-29 (spec 05 กฎ 54a): scope.product_ids ไม่จำกัดจำนวน — 10,000 id ≈ 340 KB เกินค่าเริ่มต้น 100kb ของ body-parser
const PROGRAM_BODY_LIMIT = "2mb"

const list = (schema: Parameters<typeof validateAndTransformQuery>[0], defaults: string[]) => [
  validateAndTransformQuery(schema, { defaults, isList: true, defaultLimit: 50 }),
  tiebreakById(),
]
const retrieve = (defaults: string[]) =>
  validateAndTransformQuery(AdminGetAffiliateParams, { defaults, isList: false })

export const adminAffiliateMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/admin/affiliate/programs",
    middlewares: [...list(AdminListAffiliatePrograms, PROGRAM_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/programs",
    bodyParser: { sizeLimit: PROGRAM_BODY_LIMIT },
    middlewares: [validateAndTransformBody(AdminCreateAffiliateProgram), retrieve(PROGRAM_FIELDS)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/programs/:id",
    middlewares: [retrieve(PROGRAM_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/programs/:id",
    bodyParser: { sizeLimit: PROGRAM_BODY_LIMIT },
    middlewares: [validateAndTransformBody(AdminUpdateAffiliateProgram), retrieve(PROGRAM_FIELDS)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/affiliates",
    middlewares: [rejectFieldsOutside(AFFILIATE_ALLOWED_FIELDS), ...list(AdminListAffiliates, AFFILIATE_FIELDS)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/affiliates/:id",
    middlewares: [rejectFieldsOutside(AFFILIATE_ALLOWED_FIELDS), retrieve(AFFILIATE_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/affiliates/:id",
    middlewares: [
      rejectFieldsOutside(AFFILIATE_ALLOWED_FIELDS),
      validateAndTransformBody(AdminUpdateAffiliate),
      retrieve(AFFILIATE_FIELDS),
    ],
  },
  // spec 13 KYC-7b1 (กฎ 20): ผลการตรวจข้อมูลผู้รับเงิน — แอดมินเขียนได้เฉพาะสถานะการตรวจ (ไม่มีทางเขียน profile — คำตัดสินข้อ 11)
  {
    method: ["POST"],
    matcher: "/admin/affiliate/affiliates/:id/payee/verify",
    middlewares: [validateAndTransformBody(AdminVerifyAffiliatePayee)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/affiliates/:id/payee/reject",
    middlewares: [validateAndTransformBody(AdminRejectAffiliatePayee)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/entries",
    middlewares: [...list(AdminListCommissionEntries, ENTRY_FIELDS)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/payouts",
    middlewares: [...list(AdminListPayouts, PAYOUT_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts",
    middlewares: [validateAndTransformBody(AdminCreatePayout), retrieve(PAYOUT_FIELDS)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/payouts/:id",
    middlewares: [retrieve(PAYOUT_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/mark-paid",
    middlewares: [validateAndTransformBody(AdminMarkPayoutPaid), retrieve(PAYOUT_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/approve",
    middlewares: [validateAndTransformBody(AdminApprovePayout), retrieve(PAYOUT_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/reject",
    middlewares: [validateAndTransformBody(AdminRejectPayout), retrieve(PAYOUT_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/resolve",
    middlewares: [validateAndTransformBody(AdminResolvePayout), retrieve(PAYOUT_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/settings",
    middlewares: [validateAndTransformBody(AdminUpdateAffiliateSettings)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/reports/summary",
    middlewares: [validateAndTransformQuery(AdminAffiliateSummaryParams, {})],
  },
]
