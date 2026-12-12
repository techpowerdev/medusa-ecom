// LINE-2 (spec 11 กฎ 1, ADR-048): Auth module providers + authMethodsPerActor
// การส่ง `providers` แทนค่าเริ่มต้นของ defineConfig ทั้งก้อน จึงต้องใส่ emailpass เอง (mfa ยังถูกเติมโดย applyDefaultAuthMfaOptions)
type Env = Record<string, string | undefined>

const EMAILPASS = { resolve: "@medusajs/medusa/auth-emailpass", id: "emailpass" }

const lineEnabled = (env: Env) => Boolean(env.LINE_CHANNEL_ID)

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
          },
        },
      ]
    : []

/** `user` ไม่ระบุ → defineConfig ตั้ง ["emailpass"] ให้ (แอดมินไม่ใช้ LINE) */
export const buildAuthMethodsPerActor = (env: Env) =>
  lineEnabled(env)
    ? { authMethodsPerActor: { customer: ["emailpass", "line"], affiliate: ["emailpass", "line"] } }
    : {}
