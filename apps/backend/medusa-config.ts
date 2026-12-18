import { loadEnv, defineConfig } from '@medusajs/framework/utils'
import { buildNotificationProviders } from './src/lib/notification-providers'
import { checkBootEnv } from './src/lib/prod-guards'
import { buildDatabaseDriverOptions, buildInfraModules, getRedisModulesUrl } from './src/lib/infra-modules'
import { buildJsonLogger } from './src/lib/json-logger'
import { buildAuthMethodsPerActor, buildAuthModules } from './src/lib/auth-providers'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

// OPS-2: Redis modules เฉพาะ production ที่ตั้ง REDIS_URL (src/lib/infra-modules.ts)
const redisUrl = getRedisModulesUrl(process.env)

// OPS-7 (AC-13, AC-17): production ขาด AFFILIATE_TOKEN_SECRET / STOREFRONT_URL → throw; นอก prod เตือนครั้งเดียวตอนบูต
// OPS-13 (AC-20): production ที่ตั้ง ALLOW_TEST_PROVIDERS=true เตือนครั้งเดียวตอนบูต (ยังบูตได้ — CI ใช้)
// OPS-31 (AC-46a): `medusa db:migrate` fork process ลูก (db:migrate:search/scripts) ที่สืบทอด env แล้วโหลด config ซ้ำ
// → guard ยังตรวจทุก process แต่ warning ออกครั้งเดียวทั้ง process tree (ตัวแปร env ส่งต่อให้ลูก)
const bootWarnings = checkBootEnv(process.env)
if (process.env.MEDUSA_CONFIG_WARNED !== 'true') {
  for (const warning of bootWarnings) {
    console.warn(`[medusa-config] ${warning}`)
  }
  process.env.MEDUSA_CONFIG_WARNED = 'true'
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    databaseDriverOptions: buildDatabaseDriverOptions(process.env),
    redisUrl,
    // OPS-1: image เดียวกันบูตเป็น server/worker ตาม env (docs/spec/07-scaling-ops.md)
    workerMode: (process.env.MEDUSA_WORKER_MODE ?? 'shared') as 'shared' | 'worker' | 'server',
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
      // LINE-2 (spec 11 กฎ 1): customer/affiliate ล็อกอินด้วย LINE ได้เมื่อตั้ง LINE_CHANNEL_ID; user (แอดมิน) คง ["emailpass"]
      ...buildAuthMethodsPerActor(process.env),
    }
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === 'true',
  },
  modules: [
    {
      resolve: '@medusajs/medusa/notification',
      options: { providers: buildNotificationProviders(process.env) },
    },
    {
      resolve: './src/modules/evoucher',
      options: { encryptionKey: process.env.EVOUCHER_ENCRYPTION_KEY },
    },
    {
      resolve: './src/modules/flash_sale',
    },
    {
      resolve: './src/modules/group_buy',
    },
    {
      resolve: './src/modules/affiliate',
      // AF-2: secret ของ cookie `aff` / cart metadata.affiliate_token (spec 05 "Cart hook")
      options: { tokenSecret: process.env.AFFILIATE_TOKEN_SECRET },
    },
    {
      // EV-3 (ADR-006): manual (Standard) + digital (Digital delivery → digital_digital)
      resolve: '@medusajs/medusa/fulfillment',
      options: {
        providers: [
          { resolve: '@medusajs/medusa/fulfillment-manual', id: 'manual' },
          { resolve: './src/modules/digital_fulfillment', id: 'digital' },
        ],
      },
    },
    {
      // spec 06 / ADR-007: Stripe provider ทางการ → pp_stripe_stripe (บัตร) + pp_stripe-promptpay_stripe
      // webhook: endpoint เดียว /hooks/payment/stripe_stripe รับ event ของทั้งบัตรและ PromptPay (ADR-023 — secret ค่าเดียว)
      // PAY-26 (ADR-035): subclass provider ของ Medusa ให้บัตร + พร้อมเพย์ใช้ Stripe customer ตัวเดียว (id/provider id เดิม)
      resolve: '@medusajs/medusa/payment',
      options: {
        providers: [
          {
            resolve: './src/modules/stripe-shared-customer',
            id: 'stripe',
            options: {
              apiKey: process.env.STRIPE_API_KEY,
              webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
              capture: true,
              automaticPaymentMethods: false,
            },
          },
        ],
      },
    },
    // XP-1 (spec 12 กฎ 19, 20; ADR-050 D1): client Xendit payout เฉพาะเมื่อตั้ง XENDIT_SECRET_KEY (ช่องว่างล้วน = ไม่ตั้ง)
    // ขาด XENDIT_WEBHOOK_TOKEN / XENDIT_API_BASE_URL ใน prod → checkBootEnv throw ก่อนถึงตรงนี้
    ...(process.env.XENDIT_SECRET_KEY?.trim()
      ? [
          {
            resolve: './src/modules/xendit-payout',
            options: {
              secret_key: process.env.XENDIT_SECRET_KEY.trim(),
              webhook_token: process.env.XENDIT_WEBHOOK_TOKEN?.trim(),
              ...(process.env.XENDIT_API_BASE_URL ? { api_base_url: process.env.XENDIT_API_BASE_URL } : {}),
              // จำนวนเต็มบวกเท่านั้น; ไม่ตั้ง/ผิดรูป = ค่าเริ่มต้น 15 วิ ของ client (กฎ 11)
              ...(/^[1-9]\d*$/.test(process.env.XENDIT_HTTP_TIMEOUT_MS ?? '')
                ? { http_timeout_ms: Number(process.env.XENDIT_HTTP_TIMEOUT_MS) }
                : {}),
            },
          },
        ]
      : []),
    // LINE-2 (spec 11 กฎ 1, ADR-048): Auth module = emailpass + provider `line` เมื่อตั้ง LINE_CHANNEL_ID (ไม่ตั้ง = ค่าเริ่มต้นของ Medusa)
    ...buildAuthModules(process.env),
    // CORE-7 (ADR-008): Translation module (เนื้อหาหลายภาษา) เป็นค่าเริ่มต้นของ defineConfig ตั้งแต่ 2.22.7 — ไม่ต้องใส่ entry/flag (OPS-44)
    ...buildInfraModules(process.env, redisUrl),
  ],
  // OPS-3 (spec 07 AC-18): log JSON มี field worker_mode สำหรับ alert ของ worker (src/lib/json-logger.ts)
  logger: buildJsonLogger(process.env),
})
