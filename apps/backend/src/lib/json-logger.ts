import type { Logger } from "@medusajs/framework/types"
import { Reporter } from "@medusajs/cli/dist/reporter"
import { createRequire } from "module"
import type { Writable } from "stream"
import winston from "winston"
import { redactValue } from "./redact-pii"

type Env = Record<string, string | undefined>

/**
 * OPS-3 (spec 07 AC-18, ADR-012 ภาคผนวก): logger JSON ของ Medusa (`Reporter` ตัวเดียวกับ default) ที่ทุกบรรทัดมี
 * `worker_mode` จาก `MEDUSA_WORKER_MODE` — ให้กฎ alert `Error running event bus worker` กรองเฉพาะ process worker ได้
 * ส่งเข้า Medusa ผ่าน option `logger` ของ `defineConfig` (ไม่แตะ logger/event bus ของ Medusa)
 * format เดียวกับ default ของ Medusa 2.22.1 (`@medusajs/cli/dist/reporter`) รวม `LOG_LEVEL`/`LOG_FILE`
 * development คืน `undefined` → Medusa ใช้ logger เดิม (format CLI + spinner)
 * OPS-31 (AC-46a): คำสั่ง `medusa db:*` (รวม process ลูก db:migrate:search/scripts ที่ Medusa fork) → `worker_mode: "migrate"`
 * เพราะ `medusa db:migrate` ตั้ง MEDUSA_WORKER_MODE=server เองก่อนโหลด config (ไม่ใช่ process server จริง)
 */
export function buildJsonLogger(env: Env, stream?: Writable, argv: string[] = process.argv): Logger | undefined {
  const nodeEnv = env.NODE_ENV || "development"
  if (nodeEnv.startsWith("dev")) {
    return undefined
  }

  const workerMode = argv[2]?.startsWith("db:") ? "migrate" : env.MEDUSA_WORKER_MODE || "shared"
  const transports: winston.transport[] = [
    stream ? new winston.transports.Stream({ stream }) : new winston.transports.Console(),
  ]
  if (env.LOG_FILE) {
    transports.push(new winston.transports.File({ filename: env.LOG_FILE }))
  }

  const instance = winston.createLogger({
    level: env.LOG_LEVEL || "http",
    levels: winston.config.npm.levels,
    format: winston.format.combine(
      winston.format((info) => Object.assign(info, { worker_mode: workerMode }))(),
      winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      // OPS-33 (spec 07 กฎข้อ 15 รอบ 41): redact PII ใน message/stack/field อื่นก่อนเขียน JSON — development ไม่ผ่านทางนี้
      winston.format((info) => {
        for (const key of Object.keys(info)) {
          info[key] = redactValue(info[key], key)
        }
        return info
      })(),
      winston.format.json()
    ),
    transports,
  })

  // Reporter เลือกทาง spinner จาก NODE_ENV ตอนที่ CLI require ครั้งแรก (`medusa start` ที่ไม่ตั้ง NODE_ENV = dev แล้วค่อยตั้ง
  // production ก่อนโหลด config) จึงต้องส่ง ora ตัวเดียวกับ logger default เสมอ — resolve จาก @medusajs/cli ไม่เพิ่ม dependency
  return new Reporter({ logger: instance, activityLogger: loadOra() }) as unknown as Logger
}

/**
 * OPS-44: ตั้งแต่ @medusajs/cli 2.22.7 `ora` เป็น ESM-only — โหลดแบบเดียวกับ `loadOra` ของ `@medusajs/cli/dist/reporter`
 * (`require("ora").default`; jest โหลด ESM จาก node_modules ไม่ได้ → `undefined` ซึ่ง Reporter ข้าม spinner ให้เอง)
 */
export function loadOra(load: (id: string) => unknown = createRequire(require.resolve("@medusajs/cli/package.json"))) {
  try {
    return (load("ora") as { default?: unknown }).default
  } catch {
    return undefined
  }
}
