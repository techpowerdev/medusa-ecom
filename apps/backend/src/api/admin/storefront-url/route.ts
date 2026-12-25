import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { isHttpUrl } from "../../../lib/prod-guards"

/**
 * CORE-N31 (spec 01 กฎข้อ 212d): base URL ของ storefront สำหรับลิงก์แชร์ในหน้า promotion ของ admin
 * admin bundle ฝัง `VITE_*` ตอน build เท่านั้น แต่ Dockerfile/CI/compose ตั้ง `STOREFRONT_URL` ตอน runtime → อ่านทุก request
 * ไม่ใช่ URL http(s) (เช่นค่า `build-only.invalid` ของ Dockerfile หรือไม่ได้ตั้ง) → `null` (widget แสดงเป็น path)
 */
export const storefrontUrlOf = (value: string | undefined): string | null =>
  value && isHttpUrl(value) ? value.replace(/\/+$/, "") : null

// `/admin/*` มี authenticate("user", ...) ของ Medusa อยู่แล้ว
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ storefront_url: storefrontUrlOf(process.env.STOREFRONT_URL) })
}
