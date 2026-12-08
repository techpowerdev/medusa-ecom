import "server-only"

import { isDigitalOnlyCart } from "@lib/util/digital-checkout"
import { shippingOptionsForCart } from "@lib/util/shipping-options"
import { listCartShippingMethods } from "./fulfillment"

type Cart = Parameters<typeof shippingOptionsForCart>[1] & {
  id: string
  shipping_methods?: unknown[] | null
}

/**
 * EV-29b (spec 02 กฎข้อ 45): option ที่ลูกค้าเห็นได้ (กรองแล้ว) สำหรับ `isShippingPending` ของ summary ใน `/cart` และ checkout
 * — ขอเฉพาะ cart ไม่ใช่ digital-only ที่มี shipping method ≥ 1 (กรณีอื่นสูตรเดิมตัดสินได้ ไม่เพิ่ม request); อ่านล้ม → undefined (สูตรเดิม)
 * คืนเฉพาะ id (ส่งลง client component)
 */
export async function pendingShippingOptions(cart: Cart): Promise<{ id: string }[] | undefined> {
  if (isDigitalOnlyCart(cart) || !cart.shipping_methods?.length) return undefined
  const options = await listCartShippingMethods(cart.id)
  return options ? shippingOptionsForCart(options, cart).map(({ id }) => ({ id })) : undefined
}
