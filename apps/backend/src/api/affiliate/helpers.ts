import { AuthenticatedMedusaRequest, MedusaNextFunction, MedusaResponse } from "@medusajs/framework/http"
import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  AFFILIATE_TERMS_VERSION,
  getPayeeMissing,
  type PayeeProfileState,
} from "../../modules/affiliate/utils/payee-profile"
import { isXenditPayoutReady, payeeBankOf, type PayeePayoutSource } from "../../modules/affiliate/utils/payout-info"
import { findXenditThBank } from "../../modules/xendit-payout/banks"
import {
  setAffiliatePayeeVerificationWorkflow,
  type PayeeVerificationDecision,
} from "../../workflows/affiliate/payee-verification"

// ข้อมูลรับเงินไม่ส่งออกทาง portal API นอกจาก route payee ของตัวเอง (spec 05 กฎ 8, spec 13 กฎ 13)
export const AFFILIATE_PORTAL_FIELDS = ["id", "email", "name", "code", "status", "created_at"]

export const refetchAffiliate = async (id: string, scope: MedusaContainer) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [affiliate],
  } = await query.graph(
    { entity: "affiliate", fields: AFFILIATE_PORTAL_FIELDS, filters: { id } },
    { throwIfKeyNotFound: true }
  )

  return affiliate
}

// AF-13 กฎ 34 → spec 13 KYC-10b (กฎ 22): portal เห็นแค่ว่ามีข้อมูลรับเงินหรือไม่ = profile มีก้อน bank ที่ผ่านกฎ 5 (ไม่มีแถว = false)
export const hasPayoutInfo = (profile: PayeePayoutSource | null | undefined): boolean =>
  isXenditPayoutReady(payeeBankOf(profile))

type AffiliateStatus = "pending" | "active" | "suspended"
type PortalAffiliate = Awaited<ReturnType<typeof refetchAffiliate>>

// อ่าน affiliate ของ token ครั้งเดียวต่อ request (middleware สถานะ + route ใช้ร่วมกัน) — review #110
const affiliateByRequest = new WeakMap<object, Promise<PortalAffiliate>>()
export const affiliateOf = (req: AuthenticatedMedusaRequest): Promise<PortalAffiliate> => {
  if (!affiliateByRequest.has(req)) {
    affiliateByRequest.set(req, refetchAffiliate(req.auth_context.actor_id, req.scope))
  }
  return affiliateByRequest.get(req)!
}

/** Q6: สิทธิ์ตามสถานะ affiliate — รันหลัง authenticate("affiliate") สถานะอื่น → 403 */
export const requireAffiliateStatus =
  (...allowed: AffiliateStatus[]) =>
  async (req: AuthenticatedMedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    const { status } = await affiliateOf(req)
    if (!allowed.includes(status)) {
      return next(new MedusaError(MedusaError.Types.FORBIDDEN, `Affiliate status "${status}" cannot access this route`))
    }
    next()
  }

// field ของโปรแกรมที่ affiliate เห็น (ไม่ส่ง scope ภายใน)
export const PORTAL_PROGRAM_FIELDS = [
  "id",
  "name",
  "starts_at",
  "ends_at",
  "announce_text",
  "commission_type",
  "commission_value",
  "attribution_window_days",
  "cap_per_order",
  "hold_days",
]

// field ของ payout ที่ affiliate เห็น (spec 05 AC-32: ไม่มี reference/entry_ids; spec 12 กฎ 18: เพิ่ม method/fee/net_amount/failure_code/requested_at
// — ไม่มี destination, xendit_*, rejection_reason)
export const PORTAL_PAYOUT_FIELDS = [
  "id",
  "affiliate_id",
  "amount",
  "currency",
  "period_from",
  "period_to",
  "status",
  "method",
  "fee",
  "net_amount",
  // XP-N20 (spec 12 กฎ 43f): ภาษีหัก ณ ที่จ่ายของแถว — ไม่มี wht_payee (PII ใช้เฉพาะ export กฎ 43e)
  "wht_amount",
  "failure_code",
  "requested_at",
  "paid_at",
  "created_at",
]

export const refetchPortalPayout = async (id: string, scope: MedusaContainer) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [payout],
  } = await query.graph(
    { entity: "affiliate_payout", fields: PORTAL_PAYOUT_FIELDS, filters: { id } },
    { throwIfKeyNotFound: true }
  )
  return payout
}

// ---------------------------------------------------------------------------
// spec 13 (KYC-3): ข้อมูลผู้รับเงินของ portal — อ่านทุก field ที่ใช้คำนวณ แต่ส่งออกตามกฎ 13 เท่านั้น
// (ไม่มี tax_id/เลขบัญชีเต็ม, file id/URL, terms_ip/terms_user_agent)

const PAYEE_PROFILE_FIELDS = [
  "account_type",
  "first_name",
  "last_name",
  "tax_id",
  "phone",
  "contact_email",
  "address_line",
  "subdistrict",
  "district",
  "province",
  "postal_code",
  "address_manual",
  "bank_code",
  "bank_account_number",
  "bank_account_name",
  "id_card_file_id",
  "id_card_mime",
  "id_card_uploaded_at",
  "bank_book_file_id",
  "bank_book_mime",
  "bank_book_uploaded_at",
  "terms_version",
  "terms_accepted_at",
  "verification_status",
  "rejection_reason",
]

type PayeeProfileRow = PayeeProfileState & {
  address_manual: boolean
  id_card_mime: string | null
  id_card_uploaded_at: Date | string | null
  bank_book_mime: string | null
  bank_book_uploaded_at: Date | string | null
  rejection_reason: string | null
}

// KYC-7a: field ที่ admin เห็นเพิ่ม (หัวข้อ API — admin) — portal ไม่อ่าน
const ADMIN_PAYEE_PROFILE_FIELDS = [
  ...PAYEE_PROFILE_FIELDS,
  "terms_ip",
  "terms_user_agent",
  "verified_at",
  "verified_by",
  "submitted_at",
  "updated_at",
]

type AdminPayeeProfileRow = PayeeProfileRow & {
  terms_ip: string | null
  terms_user_agent: string | null
  verified_at: Date | string | null
  verified_by: string | null
  submitted_at: Date | string | null
  updated_at: Date | string
}

const queryPayeeProfile = async <T>(affiliateId: string, scope: MedusaContainer, fields: string[]): Promise<T | null> => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [row],
  } = await query.graph({
    entity: "affiliate_payee_profile",
    fields,
    filters: { affiliate_id: affiliateId },
  })
  return (row as T | undefined) ?? null
}

export const readPayeeProfile = (affiliateId: string, scope: MedusaContainer) =>
  queryPayeeProfile<PayeeProfileRow>(affiliateId, scope, PAYEE_PROFILE_FIELDS)

export const readAdminPayeeProfile = (affiliateId: string, scope: MedusaContainer) =>
  queryPayeeProfile<AdminPayeeProfileRow>(affiliateId, scope, ADMIN_PAYEE_PROFILE_FIELDS)

const last4 = (value: string | null) => (value ? value.slice(-4) : null)

const document = (fileId: string | null, mime: string | null, uploadedAt: Date | string | null) =>
  fileId ? { mime, uploaded_at: uploadedAt } : null

/** รูปของ `GET/POST /affiliate/me/payee` (หัวข้อ API) — ไม่มีแถว → payee null, missing เต็ม */
export const toPortalPayeeResponse = (row: PayeeProfileRow | null) => {
  const missing = getPayeeMissing(row)
  return {
    payee: row && {
      account_type: row.account_type,
      first_name: row.first_name,
      last_name: row.last_name,
      tax_id_last4: last4(row.tax_id),
      phone: row.phone,
      contact_email: row.contact_email,
      address: {
        address_line: row.address_line,
        subdistrict: row.subdistrict,
        district: row.district,
        province: row.province,
        postal_code: row.postal_code,
        manual: row.address_manual,
      },
      documents: {
        id_card: document(row.id_card_file_id, row.id_card_mime, row.id_card_uploaded_at),
        bank_book: document(row.bank_book_file_id, row.bank_book_mime, row.bank_book_uploaded_at),
      },
      bank: {
        bank_code: row.bank_code,
        bank_label: findXenditThBank(row.bank_code)?.name_th ?? null,
        account_name: row.bank_account_name,
        account_last4: last4(row.bank_account_number),
      },
      terms_accepted_at: row.terms_accepted_at,
      terms_version: row.terms_version,
      verification: { status: row.verification_status, rejection_reason: row.rejection_reason },
    },
    terms_current_version: AFFILIATE_TERMS_VERSION,
    missing,
    ready_for_withdrawal: missing.length === 0,
  }
}

/**
 * KYC-7a `GET /admin/affiliate/affiliates/:id/payee` (หัวข้อ API — admin, กฎ 13): รูปของ portal แต่ `bank.account_number` เต็ม (แอดมินโอนเองทาง manual)
 * แทน `account_last4`, เลขผู้เสียภาษียังเป็น `tax_id_last4`, มี `terms_ip`/`terms_user_agent` และเวลาตรวจใน `verification`; ไม่มี file id
 */
export const toAdminPayeeResponse = (row: AdminPayeeProfileRow | null) => {
  const { payee, missing } = toPortalPayeeResponse(row)
  if (!row || !payee) {
    return { payee: null, missing, updated_at: null }
  }
  const { account_last4: _last4, ...bank } = payee.bank
  return {
    payee: {
      ...payee,
      bank: { ...bank, account_number: row.bank_account_number },
      terms_ip: row.terms_ip,
      terms_user_agent: row.terms_user_agent,
      verification: {
        ...payee.verification,
        verified_at: row.verified_at,
        verified_by: row.verified_by,
        submitted_at: row.submitted_at,
      },
    },
    missing,
    updated_at: row.updated_at,
  }
}

/** กฎ 19: มีแถว และ `missing` ไม่มีรหัสอื่นนอกจาก `verification` */
export const isPayeeComplete = (row: PayeeProfileRow | null) =>
  !!row && getPayeeMissing(row).every((code) => code === "verification")

/**
 * KYC-7b1 `POST /admin/affiliate/affiliates/:id/payee/{verify,reject}` (กฎ 20): affiliate ไม่มีจริง → 404 (แบบ GET ของ KYC-7a)
 * → workflow (lock + expected_updated_at) → response รูปเดียวกับ GET ของแอดมิน `{ payee, missing, updated_at }`
 */
export const respondPayeeVerification = async (
  req: AuthenticatedMedusaRequest<{ expected_updated_at: Date }>,
  res: MedusaResponse,
  decision: PayeeVerificationDecision
) => {
  const affiliateId = req.params.id
  await req.scope
    .resolve(ContainerRegistrationKeys.QUERY)
    .graph({ entity: "affiliate", fields: ["id"], filters: { id: affiliateId } }, { throwIfKeyNotFound: true })
  await setAffiliatePayeeVerificationWorkflow(req.scope).run({
    input: { affiliate_id: affiliateId, expected_updated_at: req.validatedBody.expected_updated_at, decision },
  })
  res.json(toAdminPayeeResponse(await readAdminPayeeProfile(affiliateId, req.scope)))
}
