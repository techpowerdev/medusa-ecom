import { APIRequestContext } from "@playwright/test"

import { BACKEND_URL } from "./fixtures"
import { Headers, ok } from "./medusa"

/**
 * XP-N23 (spec 12 กฎ 43a, AC-439 ส่วน XP-N23): ค่าตั้งการถอนของร้านผ่าน `POST /admin/affiliate/settings` (ค่า global — upsert เฉพาะ key ที่ส่ง)
 * ตั้งแต่ XP-N19 อัตราหักภาษี ณ ที่จ่ายที่ยังไม่ตั้ง ปิดการถอน (`enabled=false`) และสร้าง payout manual ไม่ได้ (`AFFILIATE_WHT_RATE_REQUIRED`)
 * → e2e เดิมตั้ง `withdrawal_wht_rate` เป็น "0" ผ่าน helper นี้ (ภาษี 0 = ยอดเท่าเดิม ค่าที่คาดไม่เปลี่ยน)
 * อัตรา "0" อย่างเดียวไม่เปิดการ์ดถอนใน portal (ต้องมีค่าธรรมเนียมด้วย — กฎ 22) จึงไม่ต้องคืนค่าหลังจบไฟล์
 * ตั้งซ้ำได้ (ค่าเดิม = ไม่มีอะไรเปลี่ยน); ตั้งก่อนสร้าง payout ทุกครั้ง เพราะเคสของ XP-N20 คืนอัตราเดิม (อาจเป็นค่าว่าง) หลังจบ
 */
export async function setWithdrawalSettings(
  request: APIRequestContext,
  admin: Headers,
  { withdrawal_wht_rate = "0", ...rest }: { withdrawal_fee?: string; withdrawal_wht_rate?: string } = {},
) {
  return ok(
    await request.post(`${BACKEND_URL}/admin/affiliate/settings`, {
      headers: admin,
      data: { ...rest, withdrawal_wht_rate },
    }),
    "ตั้งค่าการถอน (อัตราหักภาษี ณ ที่จ่าย)",
  )
}
