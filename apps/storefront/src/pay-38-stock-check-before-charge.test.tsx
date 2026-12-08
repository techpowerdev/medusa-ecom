// @vitest-environment jsdom
import { readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  FLASH_LIMIT_EXCEEDED_MESSAGE,
  FLASH_SOLD_OUT_MESSAGE,
  PROMOTION_ENDED_MESSAGE,
  recalculatedConflict,
} from "@lib/util/checkout-error"
import {
  STOCK_CHECK_CODES,
  STOCK_CHECK_FAILED_MESSAGE,
  STOCK_CHECK_INSUFFICIENT_MESSAGE,
} from "@lib/util/insufficient-inventory"
import { unauthorizedLoginPath, withSessionExpiredNotice } from "@lib/util/login-notice"

// PAY-38b1 (spec 06 กฎข้อ 38b–e, g; AC-316): ตรวจสต็อกของ cart ก่อนตัดเงิน — render component จริง, mock Stripe.js และ server action
const calls: string[] = []
const router = { push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }
const placeOrder = vi.fn()
const applyPromotions = vi.fn()
const syncCartAffiliate = vi.fn()
const checkCartInventory = vi.fn()
const confirmPayment = vi.fn()
const retrievePaymentIntent = vi.fn()
const confirmPromptPayPayment = vi.fn()
const sdkFetch = vi.fn()
const expireSession = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "th" }),
  usePathname: () => "/th/checkout",
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams("step=review"),
}))
vi.mock("@lib/data/cart", () => ({
  placeOrder: (...a: unknown[]) => placeOrder(...a),
  applyPromotions: (...a: unknown[]) => applyPromotions(...a),
  syncCartAffiliate: (...a: unknown[]) => {
    calls.push("syncCartAffiliate")
    return syncCartAffiliate(...a)
  },
  getPromptPayState: vi.fn(async () => "pending"),
  renewPromptPaySession: vi.fn(),
}))
vi.mock("@lib/data/cart-inventory", () => ({
  checkCartInventory: (...a: unknown[]) => {
    calls.push("checkCartInventory")
    return checkCartInventory(...a)
  },
}))
// ส่วน (1): ทดสอบ server action จริงด้วย vi.importActual — dependency ของมัน mock ที่นี่
vi.mock("@lib/config", () => ({ sdk: { client: { fetch: (...a: unknown[]) => sdkFetch(...a) } } }))
vi.mock("@lib/data/cookies", () => ({ getAuthHeaders: async () => ({ authorization: "Bearer t" }) }))
vi.mock("@lib/data/session", () => ({ expireSession: (...a: unknown[]) => expireSession(...a) }))
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: unknown }) => children,
  useStripe: () => ({
    confirmPayment: (...a: unknown[]) => {
      calls.push("confirmPayment")
      return confirmPayment(...a)
    },
    retrievePaymentIntent: (...a: unknown[]) => {
      calls.push("retrievePaymentIntent")
      return retrievePaymentIntent(...a)
    },
    confirmPromptPayPayment: (...a: unknown[]) => confirmPromptPayPayment(...a),
  }),
  useElements: () => ({}),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const THAI = /[฀-๿]/
const STOCK_MESSAGES = [STOCK_CHECK_INSUFFICIENT_MESSAGE, STOCK_CHECK_FAILED_MESSAGE]
const blocked = (code: string) => ({ kind: "blocked", code })

describe("AC-316 (1): checkCartInventory", () => {
  const actual = () => vi.importActual<typeof import("@lib/data/cart-inventory")>("@lib/data/cart-inventory")

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("200 available:true → available; GET route ของ cart ด้วย header ของลูกค้าและ no-store", async () => {
    const { checkCartInventory: check } = await actual()
    sdkFetch.mockResolvedValue({ available: true })
    await expect(check("cart_1")).resolves.toEqual({ kind: "available" })
    expect(sdkFetch).toHaveBeenCalledWith("/store/carts/cart_1/inventory-availability", {
      method: "GET",
      headers: { authorization: "Bearer t" },
      cache: "no-store",
    })
  })

  it.each(STOCK_CHECK_CODES)("available:false + %s → blocked ด้วย code นั้น", async (code) => {
    const { checkCartInventory: check } = await actual()
    sdkFetch.mockResolvedValue({ available: false, code })
    await expect(check("cart_1")).resolves.toEqual({ kind: "blocked", code })
  })

  it("code อื่น / body ผิดรูป / 500 / network → failed ไม่ล้าง session", async () => {
    const { checkCartInventory: check } = await actual()
    for (const result of [
      Promise.resolve({ available: false, code: "PROMOTION_NOT_COMBINABLE" }),
      Promise.resolve({ available: false }),
      Promise.resolve("ok"),
      Promise.resolve(null),
      Promise.reject({ status: 500 }),
      Promise.reject(new TypeError("fetch failed")),
    ]) {
      result.catch(() => {})
      sdkFetch.mockReturnValueOnce(result)
      await expect(check("cart_1")).resolves.toEqual({ kind: "failed" })
    }
    expect(expireSession).not.toHaveBeenCalled()
  })

  it("401 → unauthorized + expireSession 1 ครั้ง", async () => {
    const { checkCartInventory: check } = await actual()
    sdkFetch.mockRejectedValue({ status: 401 })
    await expect(check("cart_1")).resolves.toEqual({ kind: "unauthorized" })
    expect(expireSession).toHaveBeenCalledTimes(1)
  })
})

let container: HTMLDivElement
let root: Root
const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
const clickPay = () => act(async () => byTestId("submit-order-button")!.click())
const noStockMessage = () => {
  for (const text of STOCK_MESSAGES) expect(container.textContent).not.toContain(text)
}

beforeEach(() => {
  calls.length = 0
  retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status: "requires_payment_method" } })
  syncCartAffiliate.mockResolvedValue(undefined)
  placeOrder.mockResolvedValue(undefined)
  applyPromotions.mockResolvedValue({ ok: true, codes: [] })
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe("AC-316 (2): StripePaymentButton ตรวจก่อน confirmPayment", () => {
  const CARD = { id: "ps_card", provider_id: "pp_stripe_stripe", status: "pending", data: { client_secret: "pi_1_secret_x" } }
  const cart = {
    id: "cart_1",
    email: "a@example.com",
    shipping_address: { first_name: "ก" },
    billing_address: { first_name: "ก", last_name: "ข" },
    promotions: [
      { id: "promo_flash", code: "FS-FLASH-1", is_automatic: true },
      { id: "promo_code", code: "SAVE50", is_automatic: false },
    ],
    payment_collection: { payment_sessions: [CARD] },
  }
  const render = async () => {
    const { default: PaymentButton } = await import("@modules/checkout/components/payment-button")
    await act(async () => {
      root.render(
        createElement(PaymentButton, {
          cart: cart as never,
          deliveryDone: true,
          lastProviderId: CARD.provider_id,
          "data-testid": "submit-order-button",
        })
      )
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    confirmPayment.mockResolvedValue({ paymentIntent: { status: "succeeded" } })
  })

  it("INSUFFICIENT_INVENTORY → ไม่ confirm ไม่ sync affiliate + ข้อความไทยที่ stripe-payment-error-message", async () => {
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    await render()
    await clickPay()
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(syncCartAffiliate).not.toHaveBeenCalled()
    const error = byTestId("stripe-payment-error-message")!
    expect(error.textContent).toContain(STOCK_CHECK_INSUFFICIENT_MESSAGE)
    expect(error.textContent).toMatch(THAI)
    expect((byTestId("submit-order-button") as HTMLButtonElement).disabled).toBe(false)
  })

  it("failed → ไม่ confirm + STOCK_CHECK_FAILED_MESSAGE; server action reject เองก็ถือว่า failed", async () => {
    checkCartInventory.mockResolvedValueOnce({ kind: "failed" })
    await render()
    await clickPay()
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(byTestId("stripe-payment-error-message")!.textContent).toContain(STOCK_CHECK_FAILED_MESSAGE)
    checkCartInventory.mockRejectedValueOnce(new Error("network"))
    await clickPay()
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(byTestId("stripe-payment-error-message")!.textContent).toContain(STOCK_CHECK_FAILED_MESSAGE)
  })

  it.each([
    ["FLASH_SOLD_OUT", FLASH_SOLD_OUT_MESSAGE],
    ["FLASH_LIMIT_EXCEEDED", FLASH_LIMIT_EXCEEDED_MESSAGE],
  ])("%s → ไม่ confirm, applyPromotions ด้วยโค้ดของลูกค้า 1 ครั้ง, manual-payment-error-message ตาม code", async (code, text) => {
    checkCartInventory.mockResolvedValue(blocked(code))
    await render()
    await clickPay()
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(applyPromotions).toHaveBeenCalledTimes(1)
    expect(applyPromotions).toHaveBeenCalledWith(["SAVE50"])
    expect(byTestId("manual-payment-error-message")!.textContent).toContain(text)
    expect(router.refresh).toHaveBeenCalled()
    noStockMessage()
  })

  it("FLASH_* แล้ว applyPromotions ล้ม → failedText ของ recalculatedConflict", async () => {
    checkCartInventory.mockResolvedValue(blocked("FLASH_SOLD_OUT"))
    applyPromotions.mockResolvedValue({ error: "failed" })
    await render()
    await clickPay()
    expect(byTestId("manual-payment-error-message")!.textContent).toContain(recalculatedConflict("FLASH_SOLD_OUT")!.failedText)
  })

  it("PROMOTION_ENDED → checkout-promotion-ended = PROMOTION_ENDED_MESSAGE", async () => {
    checkCartInventory.mockResolvedValue(blocked("PROMOTION_ENDED"))
    await render()
    await clickPay()
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(byTestId("checkout-promotion-ended")!.textContent).toContain(PROMOTION_ENDED_MESSAGE)
  })

  it("unauthorized → router.push ไป login ทางไม่จ่าย (session_expired) และไม่ confirm", async () => {
    checkCartInventory.mockResolvedValue({ kind: "unauthorized" })
    await render()
    await clickPay()
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledWith(withSessionExpiredNotice(unauthorizedLoginPath("th", false)))
  })

  it("available → อ่าน PI → ตรวจ → sync affiliate → confirm 1 ครั้งตามลำดับ", async () => {
    checkCartInventory.mockResolvedValue({ kind: "available" })
    await render()
    await clickPay()
    expect(retrievePaymentIntent).toHaveBeenCalledWith("pi_1_secret_x")
    expect(calls).toEqual(["retrievePaymentIntent", "checkCartInventory", "syncCartAffiliate", "confirmPayment"])
    expect(confirmPayment).toHaveBeenCalledTimes(1)
    expect(checkCartInventory).toHaveBeenCalledWith("cart_1")
  })

  it("ระหว่างรอผลตรวจ ปุ่ม disabled — กดซ้ำไม่ตรวจซ้ำ", async () => {
    let release!: (v: unknown) => void
    checkCartInventory.mockReturnValue(new Promise((resolve) => (release = resolve)))
    await render()
    await clickPay()
    expect((byTestId("submit-order-button") as HTMLButtonElement).disabled).toBe(true)
    await clickPay()
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
    await act(async () => release({ kind: "available" }))
    expect(confirmPayment).toHaveBeenCalledTimes(1)
  })

  it.each(["succeeded", "requires_capture"])(
    "กฎข้อ 38d0: PI %s → ไม่ตรวจ ไม่ confirm, placeOrder 1 ครั้ง, ไม่มีข้อความ STOCK_CHECK_*",
    async (status) => {
      for (const result of [blocked("INSUFFICIENT_INVENTORY"), { kind: "failed" }]) {
        vi.clearAllMocks()
        act(() => root.unmount())
        root = createRoot(container)
        retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status } })
        checkCartInventory.mockResolvedValue(result)
        await render()
        await clickPay()
        expect(checkCartInventory).not.toHaveBeenCalled()
        expect(confirmPayment).not.toHaveBeenCalled()
        expect(placeOrder).toHaveBeenCalledTimes(1)
        noStockMessage()
      }
    }
  )

  it("อ่าน PI ล้ม (reject / error) → ตรวจตามปกติ", async () => {
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    retrievePaymentIntent.mockRejectedValueOnce(new Error("network"))
    await render()
    await clickPay()
    expect(checkCartInventory).toHaveBeenCalledTimes(1)
    retrievePaymentIntent.mockResolvedValueOnce({ error: { type: "invalid_request_error" } })
    await clickPay()
    expect(checkCartInventory).toHaveBeenCalledTimes(2)
    expect(confirmPayment).not.toHaveBeenCalled()
    expect(placeOrder).not.toHaveBeenCalled()
  })
})

describe("AC-316 (3): PromptPay showQr ตรวจหลังอ่าน PI และก่อน openQr", () => {
  const PROMPTPAY = "pp_stripe-promptpay_stripe"
  const session = (status = "pending") => ({
    id: "ps_pp",
    provider_id: PROMPTPAY,
    status,
    data: { client_secret: "pi_2_secret_y" },
  })
  const cartWith = (status?: string) => ({
    id: "cart_1",
    email: "a@example.com",
    total: 590,
    currency_code: "thb",
    payment_collection: { payment_sessions: [session(status)] },
  })
  const onRecalculate = vi.fn(async () => {})
  const render = async (status?: string) => {
    const { default: PromptPayPaymentButton } = await import("@modules/checkout/components/promptpay-payment")
    const { StripeContext } = await import("@modules/checkout/components/payment-wrapper/stripe-wrapper")
    await act(async () => {
      root.render(
        createElement(
          StripeContext.Provider,
          { value: true },
          createElement(PromptPayPaymentButton, {
            cart: cartWith(status) as never,
            notReady: false,
            onRecalculate,
            "data-testid": "submit-order-button",
          })
        )
      )
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    confirmPromptPayPayment.mockResolvedValue({
      paymentIntent: {
        status: "requires_action",
        created: Math.floor(Date.now() / 1000),
        next_action: { promptpay_display_qr_code: { image_url_png: "https://example.test/qr.png" } },
      },
    })
  })

  it.each([
    [blocked("INSUFFICIENT_INVENTORY"), STOCK_CHECK_INSUFFICIENT_MESSAGE],
    [{ kind: "failed" }, STOCK_CHECK_FAILED_MESSAGE],
  ])("PI requires_payment_method + %j → อ่าน PI 1 ครั้งก่อนตรวจ, ไม่ confirm, ไม่มี QR, ข้อความไทย", async (result, text) => {
    checkCartInventory.mockResolvedValue(result)
    await render()
    await clickPay()
    expect(retrievePaymentIntent).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(["syncCartAffiliate", "retrievePaymentIntent", "checkCartInventory"])
    expect(confirmPromptPayPayment).not.toHaveBeenCalled()
    expect(byTestId("promptpay-qr")).toBeNull()
    expect(byTestId("promptpay-payment-error-message")!.textContent).toContain(text)
    expect(byTestId("promptpay-payment-error-message")!.textContent).toMatch(THAI)
  })

  it.each(["FLASH_SOLD_OUT", "FLASH_LIMIT_EXCEEDED", "PROMOTION_ENDED"])(
    "%s → ไม่ confirm + onRecalculate(code) 1 ครั้ง ไม่มีข้อความ STOCK_CHECK_*",
    async (code) => {
      checkCartInventory.mockResolvedValue(blocked(code))
      await render()
      await clickPay()
      expect(confirmPromptPayPayment).not.toHaveBeenCalled()
      expect(onRecalculate).toHaveBeenCalledTimes(1)
      expect(onRecalculate).toHaveBeenCalledWith(code)
      noStockMessage()
    }
  )

  it("unauthorized → router.push ไป login ทางไม่จ่าย และไม่ confirm", async () => {
    checkCartInventory.mockResolvedValue({ kind: "unauthorized" })
    await render()
    await clickPay()
    expect(confirmPromptPayPayment).not.toHaveBeenCalled()
    expect(router.push).toHaveBeenCalledWith(withSessionExpiredNotice(unauthorizedLoginPath("th", false)))
  })

  it("session authorized (alreadyAuthorized) → ไม่ตรวจ ไปรอ order", async () => {
    checkCartInventory.mockResolvedValue(blocked("INSUFFICIENT_INVENTORY"))
    await render("authorized")
    await clickPay()
    expect(checkCartInventory).not.toHaveBeenCalled()
    expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
  })

  it("available → ทางเดิม: confirm PI แล้วแสดง QR", async () => {
    checkCartInventory.mockResolvedValue({ kind: "available" })
    await render()
    await clickPay()
    expect(confirmPromptPayPayment).toHaveBeenCalledTimes(1)
    expect(byTestId("promptpay-panel")).not.toBeNull()
  })

  it.each(["succeeded", "processing"])(
    "กฎข้อ 38d0: PI %s (keep-polling) → ไม่ตรวจ เข้าสถานะรอ order ไม่มีข้อความ STOCK_CHECK_*",
    async (status) => {
      for (const result of [blocked("INSUFFICIENT_INVENTORY"), { kind: "failed" }]) {
        vi.clearAllMocks()
        act(() => root.unmount())
        root = createRoot(container)
        retrievePaymentIntent.mockResolvedValue({ paymentIntent: { status, created: Math.floor(Date.now() / 1000) } })
        checkCartInventory.mockResolvedValue(result)
        await render()
        await clickPay()
        expect(checkCartInventory).not.toHaveBeenCalled()
        expect(confirmPromptPayPayment).not.toHaveBeenCalled()
        expect(byTestId("promptpay-awaiting-order")).not.toBeNull()
        noStockMessage()
      }
    }
  )
})

describe("AC-316 (4) static: ทุกจุดเรียก openQr( / stripe.confirmPayment( ใน modules/checkout มี await checkCartInventory( ก่อนในฟังก์ชันเดียวกัน", () => {
  const ROOT = path.resolve(__dirname, "modules/checkout")
  const COMPONENTS = path.join(ROOT, "components")
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name)
      return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : []
    })
  // ต้นฟังก์ชัน: `const x = async (`, `const x = useCallback(async (`, `async function x(`
  const FUNCTION_START = /(?:const \w+ = (?:useCallback\()?async \(|async function \w+\()/g

  /** ข้อความตั้งแต่ต้นฟังก์ชันที่ใกล้ที่สุดก่อน `index` จนถึงจุดเรียก */
  const enclosing = (source: string, index: number) => {
    let start = -1
    for (const m of source.matchAll(FUNCTION_START)) {
      if (m.index! < index) start = m.index!
    }
    return start < 0 ? "" : source.slice(start, index)
  }
  const callSites = (source: string) =>
    [...source.matchAll(/openQr\(|stripe\.confirmPayment\(/g)]
      .map((m) => m.index!)
      .filter((i) => !source.slice(Math.max(0, i - 25), i).includes("function "))

  const guarded = (source: string) => callSites(source).every((i) => /await checkCartInventory\(/.test(enclosing(source, i)))

  it("พบจุดเรียกทั้งบัตรและพร้อมเพย์ และทุกจุดถูกครอบ", () => {
    const sites = files(ROOT).flatMap((file) => {
      const source = readFileSync(file, "utf8")
      return callSites(source).map((i) => ({ file, ok: /await checkCartInventory\(/.test(enclosing(source, i)) }))
    })
    expect(sites.map((s) => path.basename(path.dirname(s.file))).sort()).toEqual(["payment-button", "promptpay-payment"])
    expect(sites.filter((s) => !s.ok)).toEqual([])
  })

  it("mutation: ลบ await checkCartInventory( ออก → ตรวจล้ม", () => {
    for (const file of ["payment-button/index.tsx", "promptpay-payment/index.tsx"]) {
      const source = readFileSync(path.join(COMPONENTS, file), "utf8")
      expect(guarded(source)).toBe(true)
      expect(guarded(source.replaceAll("await checkCartInventory(", "await somethingElse("))).toBe(false)
    }
  })
})
