const { MetadataStorage } = require("@medusajs/framework/mikro-orm/core")

MetadataStorage.clear()

// PAY-1: Stripe provider ต้องมี key ตอนบูต — test ใช้ค่า dummy (Stripe ถูก mock ไม่ออก network)
// dev/prod ไม่ผ่านไฟล์นี้ จึงยังล้มทันทีถ้าไม่ได้ตั้ง STRIPE_API_KEY
process.env.STRIPE_API_KEY ??= "sk_test_dummy"
process.env.STRIPE_WEBHOOK_SECRET ??= "whsec_dummy"
// OPS-15b (spec 07 AC-26): cron ของ src/jobs ไม่ลงทะเบียนใน integration test (src/lib/scheduled-jobs.ts) —
// cron ที่รันเองซ้อนกับการ restore DB ของ runner ทำให้ connection ถูก terminate; test เรียก job function ตรงแทน
process.env.MEDUSA_DISABLE_SCHEDULED_JOBS = "true"
