import { affiliateOptionsQuery, AffiliateOptionParams } from "./affiliate-payout"
import { backendUrl, sdk } from "./client"
import type { MaskedPayoutDestination } from "../../modules/affiliate/utils/payout-info"
import type { PayeeMissingCode } from "../../modules/affiliate/utils/payee-profile"

// รูปร่าง response ของ admin API affiliate (src/api/admin/affiliate/*, AF-5/AF-9)
export type ProgramStatus = "draft" | "published" | "ended"
// spec 10 กฎ 7 (AI18N-4): สถานะเป็น type union ที่ตั้งชื่อ — unit อ่าน literal ด้วย TS compiler API เพื่อตรวจว่ามี key แปลครบ
export type AffiliateStatus = "pending" | "active" | "suspended"
export type CommissionEntryStatus = "pending" | "approved" | "reversed" | "paid"
// XP-8b (spec 12 Data model): manual = draft → paid; xendit = requested → processing → paid/failed/rejected/reversed
export type PayoutStatus = "draft" | "requested" | "processing" | "paid" | "failed" | "rejected" | "reversed"
export type PayoutMethod = "manual" | "xendit"

export type ProgramScope = {
  all?: boolean
  variant_ids?: string[]
  /** AF-29/AF-31 (spec 05 กฎ 53, 55c): สินค้าที่เลือกรายตัว — variant ใหม่ของสินค้าเข้าโปรแกรมอัตโนมัติ */
  product_ids?: string[]
  collection_ids?: string[]
  category_ids?: string[]
}

export type Program = {
  id: string
  name: string
  status: ProgramStatus
  starts_at: string
  ends_at: string
  announce_text: string | null
  commission_value: number | string
  attribution_window_days: number
  hold_days: number
  cap_per_order: number | string | null
  scope: ProgramScope
  /** AF-N5 (spec 05 กฎ 57a): ฟอร์มแก้ส่งกลับเป็น `expected_updated_at` */
  updated_at: string
}

export type Affiliate = {
  id: string
  email: string
  name: string
  code: string
  status: AffiliateStatus
  created_at: string
}

export type CommissionEntry = {
  /** AF-14: ชื่อ/อีเมลที่ UI แนบหลังดึงทีละหน้า (ไม่มาจาก API ของ entries/payouts) */
  affiliate?: Pick<Affiliate, "name" | "email">
  id: string
  affiliate_id: string
  order_id: string
  amount: number
  currency: string
  status: CommissionEntryStatus
  created_at: string
}

export type Payout = {
  /** AF-14: ชื่อ/อีเมลที่ UI แนบหลังดึงทีละหน้า (ไม่มาจาก API ของ entries/payouts) */
  affiliate?: Pick<Affiliate, "name" | "email">
  id: string
  affiliate_id: string
  amount: number
  currency: string
  period_from: string
  period_to: string
  status: PayoutStatus
  paid_at: string | null
  reference: string | null
  /** XP-8b (spec 12): payout ก่อน XP-3 ไม่มี field นี้ใน response เดิม = manual */
  method?: PayoutMethod
  fee?: number | string | null
  net_amount?: number | string | null
  /** XP-N20 (spec 12 กฎ 43f): snapshot ภาษีหัก ณ ที่จ่าย — มีเมื่อขอ `fields=+wht_rate,+wht_amount` (PAYOUTS_TABLE_FIELDS); payout ก่อน XP-N19 = null */
  wht_rate?: number | string | null
  wht_amount?: number | string | null
  /** กฎ 17: admin API คืนแบบ mask เท่านั้น — snapshot ตอนอนุมัติครั้งแรก (null ก่อนอนุมัติ) */
  destination?: MaskedPayoutDestination | null
  failure_code?: string | null
}

export type ListResponse<K extends string, T> = { [key in K]: T[] } & {
  count: number
}

export const affiliateKeys = {
  list: (resource: string) => ["affiliate", resource] as const,
  /** mutationKey ของ action ต่อ payout (cancel, mark paid) — ADM-8b: ตารางนับด้วย useIsMutating เพื่อกันสอง action ชนกัน */
  payoutAction: (id: string) => ["affiliate", "payouts", "action", id] as const,
  /** XP-8a (spec 12 กฎ 22): ค่าตั้งของ affiliate (ค่าธรรมเนียมถอน) */
  settings: () => ["affiliate", "settings"] as const,
  /** KYC-7a (spec 13): ข้อมูลผู้รับเงินของ affiliate หนึ่งราย (drawer Payee profile) */
  payee: (id: string) => ["affiliate", "affiliates", "payee", id] as const,
}

export const listAffiliateResource = <K extends string, T>(
  resource: K,
  // ADM-40: q รองรับเฉพาะ affiliates (ADM-17); fields = ชุด field แบบ Medusa (KYC-10b AC-448)
  query: { limit: number; offset: number; q?: string; fields?: string },
) =>
  sdk.client.fetch<ListResponse<K, T>>(`/admin/affiliate/${resource}`, {
    query,
  })

// AF-9: route ยกเลิก payout draft (soft-delete, Q9)
export const cancelPayout = (id: string) =>
  sdk.client.fetch(`/admin/affiliate/payouts/${id}`, { method: "DELETE" })

// AF-12a (กฎ 37a): สร้าง/แก้/ลบโปรแกรมผ่าน admin API ของ AF-5
// ADM-9 (spec 08 กฎ 5): วันเวลาเป็น Date จาก DatePicker — JSON เป็น ISO UTC
export type ProgramBody = Omit<
  Program,
  "id" | "status" | "commission_value" | "cap_per_order" | "starts_at" | "ends_at" | "updated_at"
> & {
  status: ProgramStatus
  commission_value: number
  cap_per_order: number | null
  starts_at: Date
  ends_at: Date
}

export const createProgram = (body: ProgramBody) =>
  sdk.client.fetch<{ program: Program }>("/admin/affiliate/programs", { method: "POST", body })

// AF-N4 (spec 05 กฎ 56): ค่าล่าสุดของโปรแกรมก่อนเปิดฟอร์มแก้ — update แทนที่ scope ทั้งก้อน แถวของตาราง (staleTime) อาจเก่ากว่า DB
export const retrieveProgram = (id: string) =>
  sdk.client.fetch<{ program: Program }>(`/admin/affiliate/programs/${id}`).then((r) => r.program)

// AF-N5 (spec 05 กฎ 57): expected_updated_at = updated_at ที่ฟอร์มโหลดมา — ไม่ตรง → 409
export const updateProgram = (id: string, body: Partial<ProgramBody> & { expected_updated_at?: string }) =>
  sdk.client.fetch<{ program: Program }>(`/admin/affiliate/programs/${id}`, { method: "POST", body })

export const deleteProgram = (id: string) =>
  sdk.client.fetch(`/admin/affiliate/programs/${id}`, { method: "DELETE" })

// AF-12c (กฎ 37c): สร้าง payout + mark paid ผ่าน admin API ของ AF-5
// ADM-17/ADM-24 (spec 08 กฎ 21, 28b): หนึ่งหน้าของตัวเลือก affiliate ในฟอร์ม payout — query จาก affiliateOptionsQuery
export const listAffiliateOptions = (params: AffiliateOptionParams) =>
  sdk.client.fetch<
    ListResponse<"affiliates", Pick<Affiliate, "id" | "name" | "email" | "status">> & { offset: number; limit: number }
  >("/admin/affiliate/affiliates", { query: affiliateOptionsQuery(params) })

export const createPayout = (body: { affiliate_id: string; period_from: Date; period_to: Date }) =>
  sdk.client.fetch<{ payout: Payout }>("/admin/affiliate/payouts", { method: "POST", body })

// spec 12 กฎ 44 (XP-N21): CSV สำหรับ ภ.ง.ด./50 ทวิ — accept ไม่ใช่ JSON → sdk คืน Response ดิบ (non-2xx ยัง throw FetchError)
export const fetchWhtExport = (query: { paid_from: string; paid_to: string }) =>
  sdk.client.fetch<Response>("/admin/affiliate/payouts/wht-export", { query, headers: { accept: "text/csv" } })

export const markPayoutPaid = (id: string, body: { reference?: string }) =>
  sdk.client.fetch<{ payout: Payout }>(`/admin/affiliate/payouts/${id}/mark-paid`, { method: "POST", body })

// XP-8b (spec 12 กฎ 9): อนุมัติ (ส่งโอนผ่าน Xendit) / ปฏิเสธคำขอถอน `requested` ผ่าน route ของ XP-5a/XP-5b
export const approvePayout = (id: string) =>
  sdk.client.fetch<{ payout: Payout }>(`/admin/affiliate/payouts/${id}/approve`, { method: "POST", body: {} })

export const rejectPayout = (id: string, body: { reason?: string }) =>
  sdk.client.fetch<{ payout: Payout }>(`/admin/affiliate/payouts/${id}/reject`, { method: "POST", body })

// AF-12b (กฎ 37b): อนุมัติ/ระงับ affiliate ผ่าน POST /admin/affiliate/affiliates/:id (AF-5)
// spec 13 KYC-10a (AC-433, กฎ 22): แอดมินไม่เขียนข้อมูลรับเงินแล้ว — ไม่มี field ข้อมูลรับเงินเดิมใน type/body
export type AdminAffiliate = Affiliate & {
  /**
   * spec 13 KYC-7b2 → KYC-10b (AC-448): relation ภายใน module — มีเมื่อขอ `fields=+payee_profile.verification_status`
   * (ตาราง Affiliates — ป้าย Pending review); ไม่มี profile = null
   */
  payee_profile?: { verification_status: PayeeVerificationStatus } | null
}

/** KYC-10b (AC-448): field ที่ตาราง Affiliates ขอเพิ่มจากชุดเริ่มต้น */
export const AFFILIATES_TABLE_FIELDS = "+payee_profile.verification_status"

export const updateAffiliate = (
  id: string,
  body: {
    status?: Affiliate["status"]
    /** AF-15 (กฎ 39b): สถานะของแถวที่แสดง — ไม่ตรง → 409 AFFILIATE_STATUS_CHANGED */
    expected_status?: Affiliate["status"]
  },
) => sdk.client.fetch<{ affiliate: AdminAffiliate }>(`/admin/affiliate/affiliates/${id}`, { method: "POST", body })

// XP-N8 (spec 12 กฎ 30): payout ตัวเดียว + destination_preview = ปลายทางที่จะ snapshot ถ้าอนุมัติตอนนี้ (mask — ไม่ดึงเลขบัญชีเต็ม)
export type AdminPayoutDetail = { payout: Payout & { destination_preview: MaskedPayoutDestination | null } }

export const getPayout = (id: string) => sdk.client.fetch<AdminPayoutDetail>(`/admin/affiliate/payouts/${id}`)

// AF-14 (กฎ 38): ชื่อ/อีเมลของ affiliate ตาม id[] ของแถวในหน้า (query จาก affiliateNamesQuery)

export const listAffiliateNames = (query: { id: string[]; limit: number; offset: number; fields: string }) =>
  sdk.client.fetch<ListResponse<"affiliates", Pick<Affiliate, "id" | "name" | "email">>>(
    "/admin/affiliate/affiliates",
    { query },
  )

// XP-8a (spec 12 กฎ 22): ค่าธรรมเนียมถอน — string ทศนิยม หรือ null = ยังไม่ตั้ง (ปิดการถอน)
/** XP-N20 (spec 12 กฎ 43a): null = ยังไม่ตั้ง */
export type AffiliateSettings = { withdrawal_fee: string | null; withdrawal_wht_rate: string | null }

export const getAffiliateSettings = () => sdk.client.fetch<AffiliateSettings>("/admin/affiliate/settings")

export const updateAffiliateSettings = (body: Partial<Record<keyof AffiliateSettings, string>>) =>
  sdk.client.fetch<AffiliateSettings>("/admin/affiliate/settings", { method: "POST", body })

// spec 13 KYC-7a (AC-424, กฎ 13): ข้อมูลผู้รับเงินสำหรับ drawer "Payee profile" (อ่านอย่างเดียว) — เลขบัญชีเต็ม (ทาง manual), เลขผู้เสียภาษี 4 ตัวท้าย
export type PayeeVerificationStatus = "pending_review" | "verified" | "rejected"
export type PayeeAccountType = "individual" | "business"
export type PayeeDocumentKind = "id_card" | "bank_book"

export type AdminPayee = {
  account_type: PayeeAccountType
  first_name: string
  last_name: string
  tax_id_last4: string | null
  phone: string
  contact_email: string
  address: {
    address_line: string
    subdistrict: string
    district: string
    province: string
    postal_code: string
    manual: boolean
  }
  documents: Record<PayeeDocumentKind, { mime: string; uploaded_at: string } | null>
  bank: { bank_code: string; bank_label: string | null; account_name: string; account_number: string }
  terms_accepted_at: string | null
  terms_version: string | null
  terms_ip: string | null
  terms_user_agent: string | null
  verification: {
    status: PayeeVerificationStatus
    rejection_reason: string | null
    verified_at: string | null
    verified_by: string | null
    submitted_at: string | null
  }
}

export type AdminPayeeResponse = { payee: AdminPayee | null; missing: PayeeMissingCode[]; updated_at: string | null }

export const getAffiliatePayee = (id: string) =>
  sdk.client.fetch<AdminPayeeResponse>(`/admin/affiliate/affiliates/${encodeURIComponent(id)}/payee`)

/** route stream เอกสาร (KYC-4b, กฎ 14) — เปิดในแท็บใหม่ด้วย cookie session ของแอดมิน (ไม่มี URL ของไฟล์) */
export const payeeDocumentHref = (id: string, kind: PayeeDocumentKind) =>
  `${backendUrl.replace(/\/+$/, "")}/admin/affiliate/affiliates/${encodeURIComponent(id)}/payee/documents/${kind}`

// spec 13 KYC-7b2 (AC-429, กฎ 20): verify/reject ผ่าน route ของ KYC-7b1 — `expected_updated_at` = `updated_at` ของข้อมูลที่ drawer แสดง (ไม่ตรง → 409)
export const verifyAffiliatePayee = (id: string, body: { expected_updated_at: string }) =>
  sdk.client.fetch<AdminPayeeResponse>(`/admin/affiliate/affiliates/${encodeURIComponent(id)}/payee/verify`, {
    method: "POST",
    body,
  })

export const rejectAffiliatePayee = (id: string, body: { expected_updated_at: string; reason: string }) =>
  sdk.client.fetch<AdminPayeeResponse>(`/admin/affiliate/affiliates/${encodeURIComponent(id)}/payee/reject`, {
    method: "POST",
    body,
  })
