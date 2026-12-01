import { PDP_QUANTITY_OPTIONS } from "./pending-add-to-cart"

// CORE-111 (spec 01 กฎข้อ 172): จำนวนที่เลือกบน PDP ข้ามการ login (กฎข้อ 165a/d/f) — จำต่อแท็บใน sessionStorage
// เฉพาะ { productId, variantId, quantity, at } (ไม่มีข้อมูลส่วนบุคคล), ใช้ครั้งเดียวภายใน 30 นาที; ไม่เปลี่ยน URL
// storage ใช้ไม่ได้ (private mode / ปิด storage → throw) → ไม่มีค่า PDP ใช้ 1 ตามเดิม
export const PDP_QUANTITY_MEMO_KEY = "pdp_quantity_memo"
export const PDP_QUANTITY_MEMO_TTL_MS = 30 * 60 * 1000

type MemoStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">
type Target = { productId: string; variantId: string }

const isPdpQuantity = (value: unknown): value is number =>
  typeof value === "number" && PDP_QUANTITY_OPTIONS.includes(value)

/** sessionStorage ของแท็บ — การเข้าถึง `window.sessionStorage` เองก็ throw ได้ */
export const pdpQuantityStorage = (): MemoStorage | null => {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export const forgetPdpQuantity = (storage: MemoStorage | null) => {
  try {
    storage?.removeItem(PDP_QUANTITY_MEMO_KEY)
  } catch {
    // storage ใช้ไม่ได้ — ไม่มีอะไรให้ลบ
  }
}

/** ตอนกดเพิ่มลงตะกร้า */
export const rememberPdpQuantity = (
  storage: MemoStorage | null,
  { productId, variantId, quantity }: Target & { quantity: number },
  now = Date.now()
) => {
  if (!isPdpQuantity(quantity)) {
    return
  }
  try {
    storage?.setItem(
      PDP_QUANTITY_MEMO_KEY,
      JSON.stringify({ productId, variantId, quantity, at: now })
    )
  } catch {
    // private mode/เต็ม — PDP ใช้ 1 ตามเดิม
  }
}

/** ตอน PDP mount: คืนจำนวนเมื่อเป็นสินค้า/variant เดียวกันภายใน 30 นาที — อ่านแล้วลบเสมอ (ใช้ครั้งเดียว) */
export const takePdpQuantity = (
  storage: MemoStorage | null,
  { productId, variantId }: Target,
  now = Date.now()
): number | null => {
  let raw: string | null
  try {
    raw = storage?.getItem(PDP_QUANTITY_MEMO_KEY) ?? null
  } catch {
    return null
  }
  if (raw === null) {
    return null
  }
  forgetPdpQuantity(storage)

  let memo: { productId?: unknown; variantId?: unknown; quantity?: unknown; at?: unknown }
  try {
    memo = JSON.parse(raw)
  } catch {
    return null
  }
  const age = typeof memo?.at === "number" ? now - memo.at : NaN
  if (
    memo?.productId !== productId ||
    memo?.variantId !== variantId ||
    !isPdpQuantity(memo?.quantity) ||
    !(age >= 0 && age <= PDP_QUANTITY_MEMO_TTL_MS)
  ) {
    return null
  }
  return memo.quantity
}
