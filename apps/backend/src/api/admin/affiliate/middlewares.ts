import {
  MiddlewareRoute,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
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
  AdminWhtExportParams,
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
 * spec 13 KYC-10b (AC-448, กฎ 13 — review #939): relation `payee_profile` ห้ามเป็นทางอ่าน PII ของ profile — `allowed` ของ Medusa
 * (ตรงตัวทั้ง path) ตัด field อื่นทิ้ง ตอบ 200 โดยไม่มีคอลัมน์อื่นของ profile; `order` ต้องอยู่ในรายการนี้ด้วย (created_at, name ที่ใช้จริง)
 */
const AFFILIATE_ALLOWED_FIELDS = [...AFFILIATE_FIELDS, "updated_at", "payee_profile.verification_status"]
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

/**
 * spec 12 กฎ 43e, 44 (XP-N19 — review #941): `wht_payee` (ชื่อ/tax_id/ที่อยู่) ใช้เฉพาะ export — `allowed` ของ Medusa ตัด field นอกรายการทิ้ง
 * ทุก route payout ของ admin; `wht_rate`/`wht_amount` ขอเพิ่มได้ด้วย `fields=+wht_rate,+wht_amount` (XP-N20)
 */
const PAYOUT_ALLOWED_FIELDS = [...PAYOUT_FIELDS, "wht_rate", "wht_amount"]

// AF-29 (spec 05 กฎ 54a): scope.product_ids ไม่จำกัดจำนวน — 10,000 id ≈ 340 KB เกินค่าเริ่มต้น 100kb ของ body-parser
const PROGRAM_BODY_LIMIT = "2mb"

const list = (schema: Parameters<typeof validateAndTransformQuery>[0], defaults: string[], allowed?: string[]) => [
  validateAndTransformQuery(schema, { defaults, allowed, isList: true, defaultLimit: 50 }),
  tiebreakById(),
]
const retrieve = (defaults: string[], allowed?: string[]) =>
  validateAndTransformQuery(AdminGetAffiliateParams, { defaults, allowed, isList: false })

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
    middlewares: [...list(AdminListAffiliates, AFFILIATE_FIELDS, AFFILIATE_ALLOWED_FIELDS)],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/affiliates/:id",
    middlewares: [retrieve(AFFILIATE_FIELDS, AFFILIATE_ALLOWED_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/affiliates/:id",
    middlewares: [validateAndTransformBody(AdminUpdateAffiliate), retrieve(AFFILIATE_FIELDS, AFFILIATE_ALLOWED_FIELDS)],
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
    middlewares: [...list(AdminListPayouts, PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts",
    middlewares: [validateAndTransformBody(AdminCreatePayout), retrieve(PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
  },
  // spec 12 กฎ 44 (XP-N21): export CSV สำหรับ ภ.ง.ด./50 ทวิ (stream — ไม่ใช้ fields/allowed ของ Query)
  {
    method: ["GET"],
    matcher: "/admin/affiliate/payouts/wht-export",
    middlewares: [validateAndTransformQuery(AdminWhtExportParams, {})],
  },
  {
    method: ["GET"],
    matcher: "/admin/affiliate/payouts/:id",
    middlewares: [retrieve(PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/mark-paid",
    middlewares: [validateAndTransformBody(AdminMarkPayoutPaid), retrieve(PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/approve",
    middlewares: [validateAndTransformBody(AdminApprovePayout), retrieve(PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/reject",
    middlewares: [validateAndTransformBody(AdminRejectPayout), retrieve(PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
  },
  {
    method: ["POST"],
    matcher: "/admin/affiliate/payouts/:id/resolve",
    middlewares: [validateAndTransformBody(AdminResolvePayout), retrieve(PAYOUT_FIELDS, PAYOUT_ALLOWED_FIELDS)],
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
