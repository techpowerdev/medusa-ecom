import type { ExecArgs, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { AFFILIATE_SETTING_SCOPE, readWithdrawalFee } from "../modules/affiliate/utils/withdrawal-fee"
import { readWhtRate, WHT_RATE_MAX } from "../modules/affiliate/utils/withholding"

// OPS-7 (ADR-010 D1, spec 07 AC-11): ตรวจก่อนเปิดร้าน — `pnpm --filter backend check:go-live` บน container ของ prod
// ไม่ผ่านข้อใด → throw (`medusa exec` exit 1) พร้อมรายการ; checklist อยู่ใน docs/ops/production.md "Go-live checklist"
type Env = Record<string, string | undefined>

export async function goLiveFailures(container: MedusaContainer, env: Env): Promise<string[]> {
  const failures: string[] = []
  if (env.NODE_ENV !== "production") {
    failures.push(`NODE_ENV ต้องเป็น production (ได้ ${env.NODE_ENV || "(ว่าง)"})`)
  }
  if (env.ALLOW_TEST_PROVIDERS) {
    failures.push("ALLOW_TEST_PROVIDERS ต้องไม่ถูกตั้งใน production (ADR-010)")
  }
  // LINE-11 (spec 11 กฎ 5, 12h — AC-345): env ทดสอบของ LINE ห้ามมีค่าบน prod (ไม่ตั้ง/ค่าว่างนับว่าผ่าน — เหมือน boot guard)
  if (env.LINE_API_BASE_URL) {
    failures.push("LINE_API_BASE_URL ต้องไม่ถูกตั้งใน production — ใช้ได้เฉพาะ CI/ทดสอบเพื่อชี้ verify จำลอง (spec 11 กฎ 5)")
  }
  if (env.NEXT_PUBLIC_LIFF_STUB) {
    failures.push("NEXT_PUBLIC_LIFF_STUB ต้องไม่ถูกตั้งใน production — LIFF จำลองของ CI e2e; build image storefront ใหม่โดยไม่ตั้งค่านี้ (spec 11 กฎ 12h)")
  }
  // XP-1 (spec 12 กฎ 20): ไม่ตั้ง XENDIT_SECRET_KEY = ปิดการถอนผ่าน Xendit (ทาง manual) จึงไม่ FAIL
  if (env.XENDIT_API_BASE_URL) {
    failures.push("XENDIT_API_BASE_URL ต้องไม่ถูกตั้งใน production — ใช้ได้เฉพาะ CI/ทดสอบเพื่อชี้ Xendit จำลอง (spec 12 กฎ 20)")
  }
  const xenditKey = env.XENDIT_SECRET_KEY?.trim()
  if (xenditKey && !xenditKey.startsWith("xnd_production_")) {
    failures.push("XENDIT_SECRET_KEY ต้องเป็น live key (ขึ้นต้นด้วย xnd_production_) — key ทดสอบโอนเงินจริงไม่ได้ (spec 12 กฎ 20)")
  }
  if (xenditKey && !env.XENDIT_WEBHOOK_TOKEN?.trim()) {
    failures.push("ตั้ง XENDIT_SECRET_KEY แล้วต้องตั้ง XENDIT_WEBHOOK_TOKEN (webhook /hooks/xendit/payout — spec 12 กฎ 20)")
  }
  // KYC-4c (spec 13 กฎ 17e): file-local บน production = ไฟล์ไม่แชร์ระหว่าง replica และเอกสาร KYC อยู่บนดิสก์ของ container
  if (!env.S3_BUCKET) {
    failures.push("S3_BUCKET ต้องถูกตั้งใน production — ใช้ provider r2-file (R2 public + KYC_S3_BUCKET private) แทน file-local (spec 13 กฎ 17)")
  }
  if (!env.STRIPE_API_KEY || /^(sk|rk)_test_/.test(env.STRIPE_API_KEY)) {
    failures.push("STRIPE_API_KEY ต้องเป็น live key (ไม่ว่างและไม่ขึ้นต้นด้วย sk_test_/rk_test_)")
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: settings } = await query.graph({
    entity: "affiliate_setting",
    fields: ["withdrawal_fee", "raw_withdrawal_fee", "withdrawal_wht_rate", "raw_withdrawal_wht_rate"],
    filters: { scope: AFFILIATE_SETTING_SCOPE },
  })
  // XP-3b (spec 12 กฎ 20, 22): เปิดการถอนผ่าน Xendit แล้วต้องตั้งค่าธรรมเนียมถอนในหน้า admin (ไม่ตั้ง/นอกช่วง = ปิดการถอน)
  if (xenditKey && readWithdrawalFee(settings[0], container.resolve(ContainerRegistrationKeys.LOGGER)) === null) {
    failures.push(
      "เปิดการถอนผ่าน Xendit แล้วแต่ยังไม่ตั้งค่าธรรมเนียมถอน (หรือค่าอยู่นอกช่วง 0–499.99) — ตั้งในหน้า admin Affiliate (POST /admin/affiliate/settings — spec 12 กฎ 22)"
    )
  }
  // XP-N19 (spec 12 กฎ 43g): อัตราหักภาษี ณ ที่จ่ายต้องตั้งทุกกรณี — ทาง manual ก็ใช้ (ไม่ตั้ง = ปิดการถอนและการสร้าง payout manual)
  if (readWhtRate(settings[0], container.resolve(ContainerRegistrationKeys.LOGGER)) === null) {
    failures.push(
      `ยังไม่ตั้งอัตราหักภาษี ณ ที่จ่าย withdrawal_wht_rate (หรือค่าอยู่นอกช่วง 0–${WHT_RATE_MAX}) — ตั้งตามที่นักบัญชียืนยันในหน้า admin Affiliate (POST /admin/affiliate/settings — spec 12 กฎ 43)`
    )
  }
  const { data: regions } = await query.graph({ entity: "region", fields: ["name", "payment_providers.id"] })
  for (const region of regions) {
    if ((region.payment_providers ?? []).some((p) => p?.id === "pp_system_default")) {
      failures.push(`region "${region.name}" เปิด pp_system_default (manual payment) — ปิดใน admin ก่อนเปิดร้าน`)
    }
  }

  // OPS-33 (spec 07 AC-48d — owner ยืนยัน 2026-11-21): ค้นไทยกลางคำของ CORE-75 ใช้ pg_trgm ซึ่งทิ้งอักษรไทยทั้งหมดเมื่อ LC_CTYPE เป็น C/POSIX
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("SELECT datctype FROM pg_database WHERE datname = current_database()")
  const datctype = String(rows[0]?.datctype ?? "")
  if (/^(C|POSIX)$/i.test(datctype)) {
    failures.push(
      `datctype ของฐานข้อมูลเป็น ${datctype} — pg_trgm จะทิ้งอักษรภาษาไทยทั้งหมด (show_trgm('สเวตเตอร์') ได้ {}) ทำให้ค้นคำไทยกลางคำ (CORE-75) ไม่เจอ: ` +
        "สร้าง DB ใหม่ด้วย LC_CTYPE เช่น en_US.utf8 หรือ th_TH.utf8 แล้ว restore (docs/ops/production.md Go-live ข้อ 10)"
    )
  }
  return failures
}

export default async function checkGoLive({ container }: ExecArgs) {
  const failures = await goLiveFailures(container, process.env)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  if (failures.length) {
    failures.forEach((failure) => logger.error(`check:go-live FAIL ${failure}`))
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `check:go-live ไม่ผ่าน ${failures.length} ข้อ: ${failures.join("; ")}`)
  }
  logger.info("check:go-live ผ่านทุกข้อ")
}
