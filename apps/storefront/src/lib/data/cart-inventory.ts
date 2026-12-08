"use server"

import { sdk } from "@lib/config"
import { CartInventoryCheck, cartInventoryCheck } from "@lib/util/insufficient-inventory"
import { isSessionExpiredError } from "@lib/util/login-notice"
import { getAuthHeaders } from "./cookies"
import { expireSession } from "./session"

/**
 * PAY-38 (spec 06 กฎข้อ 38b, ADR-047): ตรวจสต็อก + cap/สิทธิ์ flash ของทุก line ใน cart ก่อนตัดเงิน (route อ่านอย่างเดียวของ PAY-38a1/a2)
 * 401 → ล้าง session (กฎข้อ 31a) แล้วให้ client พาไป login; 5xx/network/รูปแบบผิด → `failed` (ตรวจไม่ได้ = ไม่ตัดเงิน ให้ลองใหม่)
 * ไฟล์แยกจาก `cart.ts` (PAY-36/EV-30 แก้อยู่)
 */
export async function checkCartInventory(cartId: string): Promise<CartInventoryCheck> {
  try {
    const body = await sdk.client.fetch<unknown>(`/store/carts/${cartId}/inventory-availability`, {
      method: "GET",
      headers: { ...(await getAuthHeaders()) },
      cache: "no-store",
    })
    return cartInventoryCheck(body)
  } catch (error) {
    if (isSessionExpiredError(error)) {
      await expireSession()
      return { kind: "unauthorized" }
    }
    return { kind: "failed" }
  }
}
