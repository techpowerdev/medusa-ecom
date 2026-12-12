// LINE-2 (spec 11 กฎ 1, ADR-048): Auth module providers + authMethodsPerActor
// การส่ง `providers` แทนค่าเริ่มต้นของ defineConfig ทั้งก้อน จึงต้องใส่ emailpass เอง (mfa ยังถูกเติมโดย applyDefaultAuthMfaOptions)
import { createHmac } from "crypto"
import { isProduction } from "@medusajs/framework/utils"
import { LINE_OTP_TTL_SECONDS } from "../modules/line-email-otp/constants"

type Env = Record<string, string | undefined>

const EMAILPASS = { resolve: "@medusajs/medusa/auth-emailpass", id: "emailpass" }

const lineEnabled = (env: Env) => Boolean(env.LINE_CHANNEL_ID)

/** LINE-3a (spec 11 กฎ 7c): กุญแจย่อยของ HMAC ของ OTP = HMAC-SHA256(JWT_SECRET, "line-otp-v1") แบบ hex — ไม่ใช้ JWT_SECRET ตรง */
export const deriveLineOtpHmacKey = (jwtSecret: string) =>
  createHmac("sha256", jwtSecret).update("line-otp-v1").digest("hex")

// เหมือน resolveEnvSecret ของ defineConfig: นอก production = "supersecret"; production (isProduction — NODE_ENV "production"/"prod" ของ process)
// ไม่มี JWT_SECRET → ไม่มี hmac_key → validateOptions ของ provider ทำให้บูตไม่ขึ้น
const jwtSecret = (env: Env) => env.JWT_SECRET || (isProduction() ? undefined : "supersecret")

/**
 * LINE-3b (spec 11 กฎ 6, 7c): กุญแจย่อยแยกวัตถุประสงค์ = HMAC-SHA256(JWT_SECRET, label) แบบ hex — ไม่เพิ่ม env ใหม่
 * - LINE_OTP_ENCRYPTION_LABEL: เข้ารหัส OTP ใน notification.data แบบ EV-4 (encryptSecret/decryptSecret) — Resend ถอดตอน render
 * - LINE_EMAIL_LOCK_LABEL: ชื่อ lock `line-email:<HMAC(อีเมล)>` ที่เดากลับจากรายชื่ออีเมลไม่ได้
 * production ไม่มี JWT_SECRET → undefined (ผู้ใช้ต้อง throw)
 */
export const LINE_OTP_ENCRYPTION_LABEL = "line-otp-enc-v1"
export const LINE_EMAIL_LOCK_LABEL = "line-email-lock-v1"
export const deriveLineSubKey = (env: Env, label: string) => {
  const secret = jwtSecret(env)
  return secret ? createHmac("sha256", secret).update(label).digest("hex") : undefined
}

const LINE_OTP = (env: Env) => {
  const secret = jwtSecret(env)
  return {
    resolve: "./src/modules/line-email-otp",
    id: "line_otp",
    options: {
      ttl_seconds: LINE_OTP_TTL_SECONDS,
      max_attempts: 5,
      max_requests: 5,
      request_window_seconds: 86400,
      hmac_key: secret ? deriveLineOtpHmacKey(secret) : undefined,
    },
  }
}

/** ไม่ตั้ง LINE_CHANNEL_ID → [] (ใช้ Auth module ค่าเริ่มต้นของ Medusa ตามเดิม) */
export const buildAuthModules = (env: Env) =>
  lineEnabled(env)
    ? [
        {
          resolve: "@medusajs/medusa/auth",
          options: {
            providers: [
              EMAILPASS,
              {
                resolve: "./src/modules/line-auth",
                id: "line",
                options: {
                  channel_id: env.LINE_CHANNEL_ID,
                  // กฎ 5: boot guard ใน checkBootEnv (prod-guards.ts) — ค่าเริ่มต้น https://api.line.me อยู่ใน provider
                  ...(env.LINE_API_BASE_URL ? { api_base_url: env.LINE_API_BASE_URL } : {}),
                },
              },
            ],
            verification: { providers: [LINE_OTP(env)] },
          },
        },
      ]
    : []

/** `user` ไม่ระบุ → defineConfig ตั้ง ["emailpass"] ให้ (แอดมินไม่ใช้ LINE) */
export const buildAuthMethodsPerActor = (env: Env) =>
  lineEnabled(env)
    ? { authMethodsPerActor: { customer: ["emailpass", "line"], affiliate: ["emailpass", "line"] } }
    : {}
