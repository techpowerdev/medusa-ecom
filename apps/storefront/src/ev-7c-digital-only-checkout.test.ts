import { HttpTypes } from "@medusajs/types"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  checkoutRedirectStep,
  checkoutRedirectWithLatest,
  checkoutStep,
  deliveryStepDone,
  isDigitalOnlyCart,
  paymentStepDone,
  reviewNeedsPaymentStep,
} from "@lib/util/digital-checkout"

// EV-7c (spec 02 กฎข้อ 24, AC-3 ส่วน storefront, AC-37): checkout ของ cart ที่ทุก line requires_shipping=false
const retrieve = vi.fn()
const update = vi.fn()
const complete = vi.fn()
const redirect = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@lib/config", () => ({
  MEDUSA_BACKEND_URL: "http://backend",
  sdk: {
    store: {
      cart: {
        retrieve: (...a: unknown[]) => retrieve(...a),
        update: (...a: unknown[]) => update(...a),
        complete: (...a: unknown[]) => complete(...a),
      },
    },
  },
}))
vi.mock("@lib/data/cookies", () => ({
  getAuthHeaders: vi.fn().mockResolvedValue({ authorization: "Bearer t" }),
  getCacheOptions: vi.fn().mockResolvedValue({}),
  getCacheTag: vi.fn().mockResolvedValue("carts-t"),
  getCartId: vi.fn().mockResolvedValue("cart_1"),
  removeCartId: vi.fn(),
  setCartId: vi.fn(),
}))
// CORE-82 (กฎข้อ 140, ADR-028): mutation ที่ตัดสินจาก code เรียก Store API ผ่าน medusaFetch (path, body)
// PAY-30 (spec 06 กฎข้อ 32a): setAddresses บันทึกที่อยู่ผ่าน medusaFetch (`/store/carts/:id`) — แยกจาก complete ด้วย path
vi.mock("@lib/data/medusa-fetch", () => ({
  medusaFetch: (path: string, ...a: unknown[]) => (path.endsWith("/complete") ? complete : update)(path, ...a),
}))
vi.mock("@lib/data/regions", () => ({ getRegion: vi.fn() }))
vi.mock("@lib/data/locale-actions", () => ({ getLocale: vi.fn().mockResolvedValue(null) }))
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: (...a: unknown[]) => redirect(...a) }))

type Line = { requires_shipping?: boolean | null }
const cartOf = (
  items: Line[],
  extra: Partial<HttpTypes.StoreCart> = {}
): HttpTypes.StoreCart =>
  ({ items, shipping_methods: [], ...extra }) as unknown as HttpTypes.StoreCart

const voucher = { requires_shipping: false }
const shirt = { requires_shipping: true }
const address = { address_1: "99 ถนนสุขุมวิท" } as HttpTypes.StoreCartAddress

beforeEach(() => {
  vi.clearAllMocks()
})

describe("isDigitalOnlyCart (กฎข้อ 24)", () => {
  it("ทุก line requires_shipping=false → digital-only", () => {
    expect(isDigitalOnlyCart(cartOf([voucher, voucher]))).toBe(true)
  })

  it.each([
    ["cart ผสม (กฎข้อ 24d)", [voucher, shirt]],
    ["ไม่ทราบค่า requires_shipping", [voucher, {}]],
    ["cart ว่าง", []],
  ])("%s → ไม่ใช่ digital-only", (_, items) => {
    expect(isDigitalOnlyCart(cartOf(items as Line[]))).toBe(false)
  })

  it("cart null → ไม่ใช่ digital-only", () => {
    expect(isDigitalOnlyCart(null)).toBe(false)
  })
})

describe("deliveryStepDone / checkoutStep", () => {
  it("digital-only ไม่ต้องมี shipping method (AC-3)", () => {
    expect(deliveryStepDone(cartOf([voucher]))).toBe(true)
  })

  it("cart ที่ต้องจัดส่งยังต้องมี shipping method", () => {
    expect(deliveryStepDone(cartOf([voucher, shirt]))).toBe(false)
    expect(
      deliveryStepDone(cartOf([shirt], { shipping_methods: [{ id: "sm_1" }] } as never))
    ).toBe(true)
  })

  it("digital-only ที่มีที่อยู่แล้ว → ไปขั้น payment ข้าม delivery", () => {
    expect(checkoutStep(cartOf([voucher], { shipping_address: address, email: "a@b.co" }))).toBe(
      "payment"
    )
  })

  it("สินค้าจัดส่งที่มีที่อยู่แต่ยังไม่มี shipping method → delivery", () => {
    expect(checkoutStep(cartOf([shirt], { shipping_address: address, email: "a@b.co" }))).toBe(
      "delivery"
    )
  })

  it("ยังไม่มีที่อยู่ → address", () => {
    expect(checkoutStep(cartOf([voucher]))).toBe("address")
  })
})

// CORE-35 (spec 01 กฎข้อ 93, AC-129): ส่งรายการ option ที่กรองแล้ว (กฎข้อ 89) → ใช้ option ที่เลือกในรายการนั้น
describe("deliveryStepDone(cart, options) — รายการที่กรองแล้ว (กฎข้อ 93)", () => {
  const standard = { id: "so_standard" }
  const digital = { id: "so_digital" }
  const filtered = [standard] // cart ที่ต้องจัดส่ง: Digital delivery ถูกกรองออก

  it("cart ต้องจัดส่ง + method ล่าสุดเป็น Digital delivery ที่ไม่อยู่ในรายการ → ยังไม่เสร็จ", () => {
    const cart = cartOf([shirt], {
      shipping_methods: [{ id: "sm_1", shipping_option_id: digital.id }],
    } as never)
    expect(deliveryStepDone(cart, filtered)).toBe(false)
  })

  it("method Standard อยู่ในรายการ → เสร็จ", () => {
    const cart = cartOf([shirt], {
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
    } as never)
    expect(deliveryStepDone(cart, filtered)).toBe(true)
  })

  it("digital-only ไม่มี method → เสร็จ (EV-7c)", () => {
    expect(deliveryStepDone(cartOf([voucher]), [])).toBe(true)
  })

  it("ไม่ส่งรายการ → พฤติกรรมเดิม (มี method = เสร็จ)", () => {
    const cart = cartOf([shirt], {
      shipping_methods: [{ id: "sm_1", shipping_option_id: digital.id }],
    } as never)
    expect(deliveryStepDone(cart)).toBe(true)
  })
})

// CORE-41 (spec 01 กฎข้อ 99, AC-135): ขั้นแรกที่ยังไม่เสร็จ — ส่งรายการที่กรองแล้ว → delivery ใช้ deliveryStepDone(cart, options)
describe("checkoutStep(cart, options) — ขั้นแรกที่ยังไม่เสร็จ (กฎข้อ 99)", () => {
  const standard = { id: "so_standard" }
  const digital = { id: "so_digital" }
  const filtered = [standard]
  const withAddress = { shipping_address: address, email: "a@b.co" }

  it("ไม่มีที่อยู่ + method Standard อยู่ในรายการ → address", () => {
    const cart = cartOf([shirt], {
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
    } as never)
    expect(checkoutStep(cart, filtered)).toBe("address")
  })

  it("มีที่อยู่แต่ไม่มีอีเมล → address", () => {
    const cart = cartOf([shirt], {
      shipping_address: address,
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
    } as never)
    expect(checkoutStep(cart, filtered)).toBe("address")
  })

  it("มีที่อยู่ + method Digital ค้างที่ไม่อยู่ในรายการ → delivery", () => {
    const cart = cartOf([shirt], {
      ...withAddress,
      shipping_methods: [{ id: "sm_1", shipping_option_id: digital.id }],
    } as never)
    expect(checkoutStep(cart, filtered)).toBe("delivery")
  })

  it("มีที่อยู่ + Standard อยู่ในรายการ → payment", () => {
    const cart = cartOf([shirt], {
      ...withAddress,
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
    } as never)
    expect(checkoutStep(cart, filtered)).toBe("payment")
  })

  it("digital-only: ไม่มีที่อยู่ → address, มีที่อยู่ → payment (ข้าม delivery)", () => {
    expect(checkoutStep(cartOf([voucher]), [])).toBe("address")
    expect(checkoutStep(cartOf([voucher], withAddress), [])).toBe("payment")
  })
})

// CORE-45 (spec 01 กฎข้อ 103, AC-139): step ที่ใช้ไม่ได้ → ขั้นแรกที่ยังไม่เสร็จ; ปลายทางต้องไม่ redirect ซ้ำ (ไม่วน)
describe("checkoutRedirectStep(step, cart, options) — step ที่ใช้ไม่ได้ (กฎข้อ 103)", () => {
  const standard = { id: "so_standard" }
  const digital = { id: "so_digital" }
  const filtered = [standard]
  const withAddress = { shipping_address: address, email: "a@b.co" }
  const fixtures: Record<string, HttpTypes.StoreCart> = {
    "ไม่มีที่อยู่": cartOf([shirt], {
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
    } as never),
    "มีที่อยู่ ไม่มี method": cartOf([shirt], withAddress),
    "มีที่อยู่ + method ค้าง": cartOf([shirt], {
      ...withAddress,
      shipping_methods: [{ id: "sm_1", shipping_option_id: digital.id }],
    } as never),
    "มีที่อยู่ + Standard": cartOf([shirt], {
      ...withAddress,
      shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
    } as never),
    "digital-only ไม่มีที่อยู่": cartOf([voucher]),
    "digital-only มีที่อยู่": cartOf([voucher], withAddress),
  }
  const optionsOf = (name: string) => (name.startsWith("digital-only") ? [] : filtered)
  const steps = [undefined, "", "foo", "REVIEW", "Delivery", "address", "delivery", "payment", "review"]

  it.each([undefined, "foo", "REVIEW"])("step=%s + ไม่มีที่อยู่ → address", (step) => {
    expect(checkoutRedirectStep(step, fixtures["ไม่มีที่อยู่"], filtered)).toBe("address")
  })

  it.each([undefined, "foo", "REVIEW"])("step=%s + มีที่อยู่ + Standard → payment", (step) => {
    expect(checkoutRedirectStep(step, fixtures["มีที่อยู่ + Standard"], filtered)).toBe("payment")
  })

  it("delivery + ไม่มีที่อยู่ → address", () => {
    expect(checkoutRedirectStep("delivery", fixtures["ไม่มีที่อยู่"], filtered)).toBe("address")
  })

  it.each(["มีที่อยู่ ไม่มี method", "มีที่อยู่ + method ค้าง", "มีที่อยู่ + Standard"])(
    "delivery + %s → ไม่ redirect (กลับมาเปลี่ยนวิธีส่งได้)",
    (name) => {
      expect(checkoutRedirectStep("delivery", fixtures[name], filtered)).toBeNull()
    }
  )

  it("delivery + digital-only: ไม่มีที่อยู่ → address, มีที่อยู่ → payment", () => {
    expect(checkoutRedirectStep("delivery", fixtures["digital-only ไม่มีที่อยู่"], [])).toBe("address")
    expect(checkoutRedirectStep("delivery", fixtures["digital-only มีที่อยู่"], [])).toBe("payment")
  })

  it.each(Object.keys(fixtures))("address + %s → ไม่ redirect", (name) => {
    expect(checkoutRedirectStep("address", fixtures[name], optionsOf(name))).toBeNull()
  })

  it.each(Object.keys(fixtures))("payment/review + %s → ผลเดียวกับกฎข้อ 99 (AC-135)", (name) => {
    const cart = fixtures[name]
    const options = optionsOf(name)
    const first = checkoutStep(cart, options)
    const expected = first === "payment" ? null : first
    expect(checkoutRedirectStep("payment", cart, options)).toBe(expected)
    // PAY-27 (spec 06 กฎข้อ 29i): review→payment ของกฎข้อ 127 ตัดสินฝั่ง client (`reviewNeedsPaymentStep`) — server คืนผลของกฎข้อ 99 เท่านั้น
    expect(checkoutRedirectStep("review", cart, options)).toBe(expected)
  })

  it("payment/review + มีที่อยู่ + method ค้าง → delivery (AC-129)", () => {
    expect(checkoutRedirectStep("payment", fixtures["มีที่อยู่ + method ค้าง"], filtered)).toBe("delivery")
    expect(checkoutRedirectStep("review", fixtures["มีที่อยู่ + method ค้าง"], filtered)).toBe("delivery")
  })

  // CORE-69 (spec 01 กฎข้อ 127, AC-168): review ต้องมี payment session ที่ใช้ได้ ไม่งั้นไป payment (ขั้นแรกที่ยังไม่เสร็จ)
  const sessionOf = (status: string, provider_id?: string) => ({ payment_collection: { payment_sessions: [{ id: "ps_1", status, provider_id }] } })
  const withSession = (name: string, status = "pending", provider_id?: string) =>
    ({ ...fixtures[name], ...sessionOf(status, provider_id) }) as unknown as HttpTypes.StoreCart
  const reviewFixtures: Record<string, HttpTypes.StoreCart> = {
    ...fixtures,
    "มีที่อยู่ + Standard + session pending": withSession("มีที่อยู่ + Standard"),
    "มีที่อยู่ + Standard + session authorized": withSession("มีที่อยู่ + Standard", "authorized"),
    "มีที่อยู่ + Standard + session canceled": withSession("มีที่อยู่ + Standard", "canceled"),
    // PAY-28 (ADR-036): guard แก้ cart บันทึก status ของ PI ที่ QR แสดงอยู่ (requires_action) → `requires_more` เมื่อยอดไม่เปลี่ยน
    "มีที่อยู่ + Standard + session requires_more": withSession("มีที่อยู่ + Standard", "requires_more", "pp_stripe-promptpay_stripe"),
    "digital-only มีที่อยู่ + session pending": withSession("digital-only มีที่อยู่"),
    "ไม่มีที่อยู่ + session pending": withSession("ไม่มีที่อยู่"),
  }

  it.each([
    ["มีที่อยู่ + Standard", filtered],
    ["digital-only มีที่อยู่", []],
  ] as const)("review + %s แต่ไม่มี payment session → server ไม่ redirect, client ไป payment (กฎข้อ 127, 29i)", (name, options) => {
    expect(checkoutRedirectStep("review", fixtures[name], [...options])).toBeNull()
    expect(reviewNeedsPaymentStep(fixtures[name], false)).toBe(true)
  })

  it("review + มี payment_collection แต่ session ถูกยกเลิก (ไม่ใช่ pending/authorized) → server null, client ไป payment", () => {
    const cart = reviewFixtures["มีที่อยู่ + Standard + session canceled"]
    expect(checkoutRedirectStep("review", cart, filtered)).toBeNull()
    expect(reviewNeedsPaymentStep(cart, false)).toBe(true)
    // session ไม่ว่าง (canceled) ไม่ใช่ "session หายระหว่าง review" → ยังไป payment แม้เคยเห็น session
    expect(reviewNeedsPaymentStep(cart, true)).toBe(true)
  })

  it.each([
    ["มีที่อยู่ + Standard + session pending", filtered],
    ["มีที่อยู่ + Standard + session authorized", filtered],
    ["มีที่อยู่ + Standard + session requires_more", filtered],
    ["digital-only มีที่อยู่ + session pending", []],
  ] as const)("review + %s → ไม่ redirect", (name, options) => {
    expect(checkoutRedirectStep("review", reviewFixtures[name], [...options])).toBeNull()
  })

  it("review + ไม่มีที่อยู่ แม้มี session → address (ขั้นก่อนหน้ามาก่อน)", () => {
    expect(checkoutRedirectStep("review", reviewFixtures["ไม่มีที่อยู่ + session pending"], filtered)).toBe("address")
  })

  it("review + gift card จนยอดเป็น 0 (ไม่มี session) → ไม่ redirect (เงื่อนไขเดียวกับ Review ของ starter)", () => {
    const giftCard = { ...fixtures["มีที่อยู่ + Standard"], gift_cards: [{ id: "gc_1" }], total: 0 }
    expect(checkoutRedirectStep("review", giftCard as unknown as HttpTypes.StoreCart, filtered)).toBeNull()
  })

  // PAY-19 (spec 06 กฎข้อ 21 — มาก่อนกฎข้อ 127 เฉพาะกรณีนี้; session หลักตัดสิน 2026-11-24 ตามเจตนา Q-P13 = ก):
  // collection ถูกคืนเงินครบและไม่มี session → คงอยู่ขั้น review เพื่อแสดง notice คืนเงิน + ลิงก์ตะกร้า
  const refundedCollection = (captured: number, refunded: number) =>
    ({
      ...fixtures["มีที่อยู่ + Standard"],
      payment_collection: { captured_amount: captured, refunded_amount: refunded, payment_sessions: [] },
    }) as unknown as HttpTypes.StoreCart

  it("review + collection คืนเงินครบ + ไม่มี session → ไม่ redirect (PAY-19)", () => {
    expect(checkoutRedirectStep("review", refundedCollection(810, 810), filtered)).toBeNull()
  })

  it("review + collection คืนไม่ครบ / ยังไม่ capture + ไม่มี session → server null, client ไป payment (กฎข้อ 127)", () => {
    expect(checkoutRedirectStep("review", refundedCollection(810, 0), filtered)).toBeNull()
    expect(checkoutRedirectStep("review", refundedCollection(0, 0), filtered)).toBeNull()
    expect(reviewNeedsPaymentStep(refundedCollection(810, 0), false)).toBe(true)
    expect(reviewNeedsPaymentStep(refundedCollection(0, 0), false)).toBe(true)
  })

  it("review + collection คืนเงินครบ แต่ยังไม่มีที่อยู่ → address (ขั้นก่อนหน้ามาก่อน)", () => {
    const cart = { ...refundedCollection(810, 810), shipping_address: null } as unknown as HttpTypes.StoreCart
    expect(checkoutRedirectStep("review", cart, filtered)).toBe("address")
  })

  it("payment + ไม่มี session → ไม่ redirect (ขั้นที่ต้องเลือกวิธีชำระ)", () => {
    expect(checkoutRedirectStep("payment", fixtures["มีที่อยู่ + Standard"], filtered)).toBeNull()
  })

  it("ทุก fixture (รวม session) × ทุก step: ปลายทางของ redirect ไม่ redirect ซ้ำ (ไม่วน)", () => {
    for (const [name, cart] of Object.entries(reviewFixtures)) {
      for (const step of steps) {
        const target = checkoutRedirectStep(step, cart, optionsOf(name))
        if (target !== null) {
          expect(checkoutRedirectStep(target, cart, optionsOf(name)), `${name} / ${step} → ${target}`).toBeNull()
        }
      }
    }
  })

  it("ทุก fixture × ทุก step: ปลายทางของ redirect ไม่ redirect ซ้ำ (ไม่วน)", () => {
    for (const [name, cart] of Object.entries(fixtures)) {
      for (const step of steps) {
        const target = checkoutRedirectStep(step, cart, optionsOf(name))
        if (target !== null) {
          expect(checkoutRedirectStep(target, cart, optionsOf(name)), `${name} / ${step} → ${target}`).toBeNull()
        }
      }
    }
  })
})

// PAY-27 (spec 06 กฎข้อ 29i, spec 01 กฎข้อ 127 แก้ 2026-11-29, AC-39 27a): การตัดสิน review→payment ฝั่ง client ใน `Review`
describe("reviewNeedsPaymentStep(cart, seenSessionInReview) — กฎข้อ 127 ฝั่ง client", () => {
  const sessions = (...statuses: string[]) =>
    ({
      payment_collection: {
        payment_sessions: statuses.map((status, i) => ({ id: `ps_${i}`, status, provider_id: "pp_stripe-promptpay_stripe" })),
      },
    }) as unknown as HttpTypes.StoreCart

  it.each(["pending", "requires_more", "authorized"])("session %s = ใช้ได้ → ไม่ไป payment", (status) => {
    expect(reviewNeedsPaymentStep(sessions(status), false)).toBe(false)
  })

  // review #656 nit 1: `requires_more` ใช้ได้เฉพาะพร้อมเพย์ (กฎข้อ 30f) — PaymentWrapper ไม่ให้ Elements กับ session บัตรสถานะนี้
  // (PI ค้าง 3DS) → ไม่นับว่าขั้น payment เสร็จ ให้ลูกค้าเลือกบัตรใหม่ (ไม่งั้นขั้น review render ปุ่มบัตรนอก <Elements>)
  it("session บัตร requires_more → ขั้น payment ไม่เสร็จ → ไป payment", () => {
    const card = {
      payment_collection: { payment_sessions: [{ id: "ps_c", status: "requires_more", provider_id: "pp_stripe_stripe" }] },
    } as unknown as HttpTypes.StoreCart
    expect(paymentStepDone(card)).toBe(false)
    expect(reviewNeedsPaymentStep(card, true)).toBe(true)
  })

  it.each(["canceled", "error"])("session %s อย่างเดียว → ไป payment", (status) => {
    expect(reviewNeedsPaymentStep(sessions(status), false)).toBe(true)
  })

  it("ไม่มี collection / session ว่าง และไม่เคยเห็น session → ไป payment (AC-168)", () => {
    expect(reviewNeedsPaymentStep({} as HttpTypes.StoreCart, false)).toBe(true)
    expect(reviewNeedsPaymentStep(sessions(), false)).toBe(true)
  })

  it("session ว่างหลังเคยเห็น session ระหว่าง review เปิด → คง review (ข้อยกเว้นที่ 2 — notice ของกฎข้อ 29e)", () => {
    expect(reviewNeedsPaymentStep(sessions(), true)).toBe(false)
    expect(reviewNeedsPaymentStep({} as HttpTypes.StoreCart, true)).toBe(false)
  })

  it("gift card จนยอด 0 → ไม่ไป payment", () => {
    expect(reviewNeedsPaymentStep({ gift_cards: [{ id: "gc_1" }], total: 0 } as unknown as HttpTypes.StoreCart, false)).toBe(false)
  })

  it("คืนเงินครบ + ไม่มี session (PAY-19 กฎข้อ 21e) → ไม่ไป payment", () => {
    const refunded = { payment_collection: { captured_amount: 810, refunded_amount: 810, payment_sessions: [] } }
    expect(reviewNeedsPaymentStep(refunded as unknown as HttpTypes.StoreCart, false)).toBe(false)
  })
})

// D-1 (qa PR #288): cart ที่หน้าได้จาก force-cache อาจยังเป็นค่าก่อน mutation (เช่น หลัง setAddresses) → ก่อน redirect
// ต้องตัดสินซ้ำด้วย cart ล่าสุด; ไม่ redirect = ไม่อ่าน cart เพิ่ม
describe("checkoutRedirectWithLatest(step, cart, optionsFor, loadLatest) — ตัดสิน redirect ด้วย cart ล่าสุด (D-1)", () => {
  const standard = { id: "so_standard" }
  const optionsFor = () => [standard]
  const stale = cartOf([shirt], { email: "a@b.co" })
  const latest = cartOf([shirt], { email: "a@b.co", shipping_address: address })
  const ready = cartOf([shirt], {
    email: "a@b.co",
    shipping_address: address,
    shipping_methods: [{ id: "sm_1", shipping_option_id: standard.id }],
  } as never)

  it("delivery + cart ใน cache ยังไม่มีที่อยู่ แต่ cart ล่าสุดมีแล้ว → ไม่ redirect และใช้ cart ล่าสุด", async () => {
    const loadLatest = vi.fn().mockResolvedValue(latest)
    const result = await checkoutRedirectWithLatest("delivery", stale, optionsFor, loadLatest)
    expect(result).toEqual({ redirectStep: null, cart: latest, options: [standard] })
    expect(loadLatest).toHaveBeenCalledTimes(1)
  })

  it("ไม่มี step + cart ใน cache ยังไม่มีที่อยู่ แต่ cart ล่าสุดพร้อมจ่าย → payment (ปลายทางจาก cart ล่าสุด)", async () => {
    const result = await checkoutRedirectWithLatest(undefined, stale, optionsFor, vi.fn().mockResolvedValue(ready))
    expect(result.redirectStep).toBe("payment")
    expect(result.cart).toBe(ready)
  })

  it("cart ล่าสุดก็ยังไม่มีที่อยู่ → ยัง redirect ไป address (กฎข้อ 103b)", async () => {
    const result = await checkoutRedirectWithLatest("delivery", stale, optionsFor, vi.fn().mockResolvedValue(stale))
    expect(result.redirectStep).toBe("address")
  })

  it("cart ใน cache ไม่ต้อง redirect → ไม่อ่าน cart ล่าสุด (ไม่ยิง API เพิ่ม)", async () => {
    const loadLatest = vi.fn()
    const result = await checkoutRedirectWithLatest("delivery", latest, optionsFor, loadLatest)
    expect(result).toEqual({ redirectStep: null, cart: latest, options: [standard] })
    expect(loadLatest).not.toHaveBeenCalled()
  })

  it("อ่าน cart ล่าสุดไม่ได้ (null) → ใช้ผลจาก cart เดิม", async () => {
    const result = await checkoutRedirectWithLatest("delivery", stale, optionsFor, vi.fn().mockResolvedValue(null))
    expect(result).toEqual({ redirectStep: "address", cart: stale, options: [standard] })
  })

  it("PAY-27 (กฎข้อ 29i): review + cart ไม่มี session แต่ขั้นก่อนหน้าเสร็จ → server ไม่ redirect และไม่อ่าน cart เพิ่ม", async () => {
    const loadLatest = vi.fn()
    const result = await checkoutRedirectWithLatest("review", ready, optionsFor, loadLatest)
    expect(result).toEqual({ redirectStep: null, cart: ready, options: [standard] })
    expect(loadLatest).not.toHaveBeenCalled()
  })
})

// EV-30 (spec 02 กฎข้อ 46c/e, AC-310 (1)): ที่อยู่จัดส่งที่คัดลอกจากที่อยู่ใบเสร็จของ cart digital-only (marker `billing_copy`)
// ต้องให้ลูกค้ายืนยันที่ขั้น address เมื่อ cart กลายเป็นต้องจัดส่ง
describe("checkoutStep/checkoutRedirectStep + marker billing_copy (กฎข้อ 46)", () => {
  const standard = { id: "so_standard" }
  const filtered = [standard]
  const markedAddress = (billing_copy?: boolean) =>
    ({ ...address, metadata: billing_copy === undefined ? {} : { billing_copy } }) as HttpTypes.StoreCartAddress
  const mixed = (billing_copy?: boolean, methods = true) =>
    cartOf([voucher, shirt], {
      email: "a@b.co",
      shipping_address: markedAddress(billing_copy),
      shipping_methods: methods ? [{ id: "sm_1", shipping_option_id: standard.id }] : [],
    } as never)

  it.each([true, false])("cart ผสม + ที่อยู่ครบ + marker true (method=%s) → checkoutStep = address", (methods) => {
    expect(checkoutStep(mixed(true, methods), filtered)).toBe("address")
    expect(checkoutStep(mixed(true, methods))).toBe("address")
  })

  it.each([undefined, "delivery", "payment", "review"])("step=%s + marker true → redirect address", (step) => {
    expect(checkoutRedirectStep(step, mixed(true), filtered)).toBe("address")
  })

  it("step=address + marker true → ไม่ redirect", () => {
    expect(checkoutRedirectStep("address", mixed(true), filtered)).toBeNull()
  })

  it.each([false, undefined])("marker %s → ผลเดิม", (marker) => {
    expect(checkoutStep(mixed(marker), filtered)).toBe("payment")
    expect(checkoutStep(mixed(marker, false), filtered)).toBe("delivery")
    expect(checkoutRedirectStep("delivery", mixed(marker), filtered)).toBeNull()
    expect(checkoutRedirectStep("review", mixed(marker), filtered)).toBeNull()
  })

  it("ไม่มี metadata เลย (cart ก่อน deploy) → ผลเดิม", () => {
    const cart = cartOf([shirt], { email: "a@b.co", shipping_address: address } as never)
    expect(checkoutStep(cart, filtered)).toBe("delivery")
  })

  it("digital-only + marker true → ผลเดิม (payment)", () => {
    const cart = cartOf([voucher], { email: "a@b.co", shipping_address: markedAddress(true) } as never)
    expect(checkoutStep(cart, [])).toBe("payment")
    expect(checkoutRedirectStep("delivery", cart, [])).toBe("payment")
    expect(checkoutRedirectStep("review", cart, [])).toBeNull()
  })
})

describe("setAddresses แบบ digital-only (กฎข้อ 24b)", () => {
  beforeEach(() => {
    retrieve.mockResolvedValue({ cart: { id: "cart_1", items: [voucher] } })
  })

  const billingForm = () => {
    const form = new FormData()
    form.set("checkout_country_code", "th")
    form.set("email", "a@example.com")
    form.set("billing_address.first_name", "สมชาย")
    form.set("billing_address.last_name", "ใจดี")
    form.set("billing_address.address_1", "99 ถนนสุขุมวิท")
    form.set("billing_address.address_2", "คลองเตยเหนือ")
    form.set("billing_address.company", "")
    form.set("billing_address.postal_code", "10110")
    form.set("billing_address.city", "วัฒนา")
    form.set("billing_address.country_code", "th")
    form.set("billing_address.province", "กรุงเทพฯ")
    form.set("billing_address.phone", "0812345678")
    return form
  }

  it("ตั้ง shipping_address = billing_address เดียวกัน แล้วไปขั้น payment ของ country ใน URL", async () => {
    update.mockResolvedValue({ cart: { id: "cart_1" } })
    const { setAddresses } = await import("@lib/data/cart")

    await setAddresses(null, billingForm())

    const body = update.mock.calls[0][1]
    expect(body.email).toBe("a@example.com")
    expect(body.billing_address).toMatchObject({
      address_1: "99 ถนนสุขุมวิท",
      postal_code: "10110",
      country_code: "th",
    })
    // EV-30 (กฎข้อ 46a): shipping = billing + marker billing_copy (billing ไม่มี key)
    expect(body.shipping_address).toEqual({ ...body.billing_address, metadata: { billing_copy: true } })
    expect(update).toHaveBeenCalledTimes(1)
    expect(redirect).toHaveBeenCalledWith("/th/checkout?step=payment")
  })

  it.each(["/example.org", "//example.org", "https://example.org", "TH", ""])(
    "checkout_country_code ไม่ใช่รหัสประเทศ (%j) → redirect ภายในร้าน /checkout?step=payment (ไม่ open redirect)",
    async (cc) => {
      update.mockResolvedValue({ cart: { id: "cart_1" } })
      const { setAddresses } = await import("@lib/data/cart")
      const form = billingForm()
      form.set("checkout_country_code", cc)

      await setAddresses(null, form)

      expect(redirect).toHaveBeenCalledWith("/checkout?step=payment")
    }
  )

  it("flow ปกติ (cart ต้องจัดส่ง) ยังไปขั้น delivery", async () => {
    retrieve.mockResolvedValue({ cart: { id: "cart_1", items: [shirt] } })
    update.mockResolvedValue({ cart: { id: "cart_1" } })
    const { setAddresses } = await import("@lib/data/cart")
    const form = new FormData()
    form.set("checkout_country_code", "th")
    form.set("email", "a@example.com") // SFUI-26f (spec 09 กฎ 96b): อีเมลบังคับตาม schema ก่อนเรียก Medusa
    form.set("shipping_address.country_code", "th")
    form.set("shipping_address.address_1", "1 Sukhumvit")
    form.set("shipping_address.address_2", "คลองเตยเหนือ")
    form.set("shipping_address.first_name", "Somchai")
    form.set("shipping_address.last_name", "Jaidee")
    form.set("shipping_address.postal_code", "10110")
    form.set("shipping_address.city", "Bangkok")
    form.set("shipping_address.province", "กรุงเทพมหานคร")  // SFUI-20a (spec 09 กฎ 69): จังหวัดบังคับ
    form.set("shipping_address.phone", "0812345678") // SFUI-30 (spec 09 กฎ 114b): เบอร์ของที่อยู่จัดส่งบังคับ
    form.set("same_as_billing", "on")

    await setAddresses(null, form)

    expect(update.mock.calls[0][1].shipping_address.address_1).toBe("1 Sukhumvit")
    expect(redirect).toHaveBeenCalledWith("/th/checkout?step=delivery")
  })
})

describe("placeOrder redirect ใช้ countryCode จาก URL (กฎข้อ 24c)", () => {
  it("ส่ง countryCode มา → /<cc>/order/<id>/confirmed แม้ shipping_address ไม่มี country", async () => {
    complete.mockResolvedValue({ type: "order", order: { id: "order_1", shipping_address: null } })
    const { placeOrder } = await import("@lib/data/cart")

    await placeOrder("cart_1", undefined, "th")

    expect(redirect).toHaveBeenCalledWith("/th/order/order_1/confirmed")
  })

  it("countryCode จาก client ไม่ใช่รหัสประเทศ → path ภายในร้าน (ไม่ open redirect, กฎข้อ 28c)", async () => {
    complete.mockResolvedValue({
      type: "order",
      order: { id: "order_3", shipping_address: { country_code: "th" } },
    })
    const { placeOrder } = await import("@lib/data/cart")

    await placeOrder("cart_1", undefined, "/example.org")

    expect(redirect).toHaveBeenCalledWith("/order/order_3/confirmed")
  })

  it("ไม่ส่ง countryCode → path ภายในร้าน ไม่อ่านจาก shipping_address (กฎข้อ 28c)", async () => {
    complete.mockResolvedValue({
      type: "order",
      order: { id: "order_2", shipping_address: { country_code: "TH" } },
    })
    const { placeOrder } = await import("@lib/data/cart")

    await placeOrder("cart_1")

    expect(redirect).toHaveBeenCalledWith("/order/order_2/confirmed")
  })
})
