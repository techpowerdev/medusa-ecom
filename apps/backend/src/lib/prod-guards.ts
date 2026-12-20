// OPS-7 prod guards (ADR-010 C + D1, docs/spec/07-scaling-ops.md AC-9, AC-10, AC-13, AC-17)
// production ที่ตั้งค่าไม่ครบต้องล้มตอนบูต (fail-closed) แทนการทำงานผิดแบบเงียบ ๆ
import { MedusaError } from "@medusajs/framework/utils"
import { parseEncryptionKey } from "../modules/evoucher/utils/crypto"

type Env = Record<string, string | undefined>

const isProduction = (env: Env) => env.NODE_ENV === "production"

/** ADR-010 ข้อ 1: เฉพาะค่า "true" ปิด guard ของ provider ทดสอบ (CI/staging เท่านั้น ห้ามตั้งใน prod) */
export const testProvidersAllowed = (env: Env) => env.ALLOW_TEST_PROVIDERS === "true"

/** guard ของ provider ทดสอบทำงาน: production และไม่ได้ตั้ง ALLOW_TEST_PROVIDERS=true */
export const testProvidersGuarded = (env: Env) => isProduction(env) && !testProvidersAllowed(env)

export const missingEnvError = (names: string[], why: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, `ต้องตั้ง ${names.join(", ")} ใน production — ${why}`)

const isHttpUrl = (value: string | undefined) => {
  try {
    return ["http:", "https:"].includes(new URL(value ?? "").protocol)
  } catch {
    return false
  }
}

/**
 * ตรวจ env ที่ production ขาดไม่ได้ตอนโหลด medusa-config (ไม่ขึ้นกับ ALLOW_TEST_PROVIDERS — CI ตั้งค่าทดสอบให้เอง)
 * production → throw; นอก production → คืนข้อความ warning (medusa-config log ครั้งเดียวตอนบูต)
 * production ที่ตั้ง ALLOW_TEST_PROVIDERS=true → คืน warning หนึ่งข้อ (OPS-13, AC-20)
 * production: EVOUCHER_ENCRYPTION_KEY ว่าง/ผิดรูปแบบ → throw; อีเมลแจ้งเตือนว่าง → warning ตัวละข้อ (OPS-21, AC-36)
 */
export const checkBootEnv = (env: Env): string[] => {
  const problems: [string, string][] = []
  if (!env.AFFILIATE_TOKEN_SECRET) {
    problems.push([
      "AFFILIATE_TOKEN_SECRET",
      "AFFILIATE_TOKEN_SECRET is not set — affiliate links redirect without attribution cookie",
    ])
  }
  if (!isHttpUrl(env.STOREFRONT_URL)) {
    problems.push([
      "STOREFRONT_URL",
      "STOREFRONT_URL is not set to an http(s) URL — group buy payment links in emails are paths only",
    ])
  }
  if (problems.length && isProduction(env)) {
    throw missingEnvError(
      problems.map(([name]) => name),
      "AFFILIATE_TOKEN_SECRET = secret ของ cookie `aff`, STOREFRONT_URL = URL http(s) ของ storefront สำหรับลิงก์ในอีเมล"
    )
  }
  // spec 11 กฎ 5 (ADR-048, ADR-010): ชี้ verify ของ LINE ไปที่อื่น (verify จำลองของ CI) ได้เฉพาะนอก production หรือ ALLOW_TEST_PROVIDERS=true
  if (env.LINE_API_BASE_URL && testProvidersGuarded(env)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "ห้ามตั้ง LINE_API_BASE_URL ใน production — ใช้ได้เฉพาะ CI/ทดสอบ (ALLOW_TEST_PROVIDERS=true) เพื่อชี้ verify จำลอง"
    )
  }
  // spec 12 กฎ 20 (ADR-050, ADR-010): base URL ของ Xendit (mock) แบบเดียวกับ LINE_API_BASE_URL
  if (env.XENDIT_API_BASE_URL && testProvidersGuarded(env)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "ห้ามตั้ง XENDIT_API_BASE_URL ใน production — ใช้ได้เฉพาะ CI/ทดสอบ (ALLOW_TEST_PROVIDERS=true) เพื่อชี้ Xendit จำลอง"
    )
  }
  // spec 12 กฎ 20: เปิดโอนผ่าน Xendit แต่ไม่มี token = webhook ตอบ 401 ทุกครั้ง → payout ค้าง processing (ทุก env)
  if (env.XENDIT_SECRET_KEY?.trim() && !env.XENDIT_WEBHOOK_TOKEN?.trim()) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "ตั้ง XENDIT_SECRET_KEY แล้วต้องตั้ง XENDIT_WEBHOOK_TOKEN ด้วย — token ยืนยัน webhook /hooks/xendit/payout (x-callback-token)"
    )
  }
  // spec 13 กฎ 17e (ADR-052 D1): ตั้ง S3_BUCKET = ใช้ r2-file ซึ่งต้องมี bucket private แยกสำหรับเอกสาร KYC (ทุก env)
  if (env.S3_BUCKET && !env.KYC_S3_BUCKET) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "ตั้ง S3_BUCKET แล้วต้องตั้ง KYC_S3_BUCKET ด้วย — bucket private ของเอกสาร KYC/ไฟล์ export (spec 13 กฎ 17)"
    )
  }
  if (env.S3_BUCKET && env.KYC_S3_BUCKET === env.S3_BUCKET) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "KYC_S3_BUCKET ต้องไม่ใช่ bucket เดียวกับ S3_BUCKET — เอกสาร KYC ห้ามอยู่ใน bucket public (spec 13 กฎ 17)"
    )
  }
  const warnings = problems.map(([, warning]) => warning)
  if (isProduction(env)) {
    // AC-36 (OPS-21): กุญแจ e-voucher ผิด = import/reveal/อีเมล voucher ล้มตอนใช้งาน จึงหยุดตั้งแต่บูต (throw ข้อความมีชื่อตัวแปร ไม่มีค่ากุญแจ)
    parseEncryptionKey(env.EVOUCHER_ENCRYPTION_KEY)
    // ไม่บังคับ (spec 02 กฎข้อ 9, ADR-015): อีเมลแจ้งเตือนถูกข้ามพร้อม warn
    // AC-39 (OPS-24): ผู้ใช้ค่า `.trim()` ก่อน ค่าช่องว่างล้วนจึงนับว่าไม่ได้ตั้ง
    for (const name of ["EVOUCHER_ADMIN_EMAIL", "OPS_ALERT_EMAIL"]) {
      if (!env[name]?.trim()) {
        warnings.push(`${name} is not set — admin/ops alert emails are skipped`)
      }
    }
  }
  // AC-20 (ADR-010 ภาคผนวก): production ที่ปิด guard ของ provider ทดสอบยังบูตได้ (CI ต้องใช้) แต่ต้องเห็นใน log
  if (isProduction(env) && testProvidersAllowed(env)) {
    warnings.push(
      "ALLOW_TEST_PROVIDERS=true in production — test provider guards are off (local email, pp_system_default in seed); CI/staging only"
    )
  }
  return warnings
}

const STRIPE_PROVIDERS = ["pp_stripe_stripe", "pp_stripe-promptpay_stripe"]

/** AC-10 (ADR-010 D1): seed ไม่เปิด manual payment (`pp_system_default`) ให้ region ใน production */
export const seedPaymentProviders = (env: Env): string[] =>
  testProvidersGuarded(env) ? [...STRIPE_PROVIDERS] : ["pp_system_default", ...STRIPE_PROVIDERS]
