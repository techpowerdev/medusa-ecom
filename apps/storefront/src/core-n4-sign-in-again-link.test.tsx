// @vitest-environment jsdom
import fs from "node:fs"
import path from "node:path"
import { ESLint } from "eslint"
import { act, createElement, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"
import { INSUFFICIENT_INVENTORY_MESSAGE } from "@lib/util/insufficient-inventory"
import { accountHrefFor } from "@lib/util/login-return"

// CORE-N4 (spec 01 กฎข้อ 185, AC-491 (1)): 401 (`unauthorized`) ของ `updateLineItem`/`initiatePaymentSession`
// → ข้อความเดิม SIGN_IN_AGAIN_MESSAGE + ลิงก์ `sign-in-again-link` ("เข้าสู่ระบบ") ของ `AccountLink` เดิม (CORE-103) ที่กลับหน้าเดิม
// render component ของจริง — ไม่ mock `AccountLink`/`LocalizedClientLink`; ค่า href ที่คาดสร้างจาก `accountHrefFor` จริง
const CARD = "pp_stripe_stripe"
const PROMPTPAY = "pp_stripe-promptpay_stripe"

const updateLineItem = vi.fn()
const initiatePaymentSession = vi.fn()
const navigation = { pathname: "/th/checkout", search: "step=payment" }
const router = { refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({
  updateLineItem: (...a: unknown[]) => updateLineItem(...a),
  deleteLineItem: vi.fn(),
  initiatePaymentSession: (...a: unknown[]) => initiatePaymentSession(...a),
  renewPromptPaySession: vi.fn(),
  placeOrder: vi.fn(),
  setShippingMethod: vi.fn(),
  getPromptPayState: vi.fn(),
}))
vi.mock("@lib/data/cart-inventory", () => ({ checkCartInventory: async () => ({ kind: "available" }) }))
vi.mock("@lib/data/fulfillment", () => ({ calculatePriceForShippingOption: vi.fn() }))
vi.mock("@lib/util/cart-events", () => ({ notifyCartUpdated: vi.fn() }))
vi.mock("@modules/products/components/thumbnail", () => ({ default: () => null }))
// CORE-N6 (AC-494 (2)): ช่องบัตรจำลองเรียก `onStaleSession` (PI เดิมใช้ไม่ได้) — ทางเดียวที่ทำให้ notice ของ renew ขึ้นใน jsdom
vi.mock("@modules/checkout/components/payment-container", async () => {
  const { createElement: h } = await import("react")
  return {
    default: () => null,
    StripePaymentContainer: ({ onStaleSession }: { onStaleSession: () => void }) =>
      h("button", { "data-testid": "stale-session", onClick: onStaleSession }),
  }
})
vi.mock("@modules/checkout/components/payment-wrapper", () => ({
  default: ({ children }: { children: unknown }) => children,
}))
// เลือกวิธีชำระผ่าน onValueChange ของ RadioGroup (แบบ core-4i-b-ui-results) — สิ่งที่ตรวจคือ error + ลิงก์ ไม่ใช่ radio
const selectProvider = { value: PROMPTPAY }
vi.mock("@/components/ui/radio-group", async () => {
  const { createElement: h } = await import("react")
  return {
    RadioGroup: ({ onValueChange, children }: { onValueChange: (v: string) => void; children: ReactNode }) =>
      h(
        "div",
        null,
        h("button", { "data-testid": "select-provider", onClick: () => onValueChange(selectProvider.value) }),
        children
      ),
  }
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
const byTestId = (id: string) => container.querySelector<HTMLElement>(`[data-testid="${id}"]`)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

describe("helper คืนข้อความ + ธงลิงก์ (กฎข้อ 185c)", () => {
  it("changeLineQuantity: unauthorized → SIGN_IN_AGAIN_MESSAGE + signIn; code อื่น → signIn false", async () => {
    const { changeLineQuantity, UPDATE_QUANTITY_FAILED } = await import("@modules/cart/components/item")
    updateLineItem.mockResolvedValueOnce({ error: "unauthorized" })
    await expect(changeLineQuantity("line_1", 2)).resolves.toEqual({ message: SIGN_IN_AGAIN_MESSAGE, signIn: true })
    updateLineItem.mockResolvedValueOnce({ error: "failed" })
    await expect(changeLineQuantity("line_1", 2)).resolves.toEqual({ message: UPDATE_QUANTITY_FAILED, signIn: false })
    updateLineItem.mockResolvedValueOnce({ error: "INSUFFICIENT_INVENTORY" })
    await expect(changeLineQuantity("line_1", 2)).resolves.toEqual({
      message: INSUFFICIENT_INVENTORY_MESSAGE,
      signIn: false,
    })
  })

  it("paymentSessionError: unauthorized → SIGN_IN_AGAIN_MESSAGE + signIn; failed → signIn false", async () => {
    const { paymentSessionError } = await import("@modules/checkout/components/payment")
    initiatePaymentSession.mockResolvedValueOnce({ error: "unauthorized" })
    await expect(paymentSessionError({ id: "cart_1" } as never, CARD)).resolves.toEqual({
      message: SIGN_IN_AGAIN_MESSAGE,
      signIn: true,
    })
    initiatePaymentSession.mockResolvedValueOnce({ error: "failed" })
    const failed = await paymentSessionError({ id: "cart_1" } as never, CARD)
    expect(failed?.signIn).toBe(false)
    expect(failed?.message).not.toBe(SIGN_IN_AGAIN_MESSAGE)
  })
})

describe("checkout ขั้นชำระเงิน — ลิงก์ใต้ payment-method-error-message", () => {
  const cart = { id: "cart_1", total: 100, shipping_methods: [{ id: "sm_1" }], payment_collection: { payment_sessions: [] } }

  const selectMethod = async () => {
    const { default: Payment } = await import("@modules/checkout/components/payment")
    await act(async () => {
      root.render(createElement(Payment, { cart: cart as never, availablePaymentMethods: [{ id: PROMPTPAY }], deliveryDone: true }))
    })
    await act(async () => {
      byTestId("select-provider")!.click()
    })
  }

  beforeEach(() => {
    navigation.pathname = "/th/checkout"
    navigation.search = "step=payment"
  })

  it("unauthorized → ข้อความเดิม + sign-in-again-link กลับ checkout step=payment", async () => {
    initiatePaymentSession.mockResolvedValueOnce({ error: "unauthorized" })
    await selectMethod()
    expect(byTestId("payment-method-error-message")?.textContent).toBe(SIGN_IN_AGAIN_MESSAGE)
    const link = byTestId("sign-in-again-link")
    expect(link?.textContent).toBe("เข้าสู่ระบบ")
    expect(link?.getAttribute("href")).toBe("/th" + accountHrefFor("/th/checkout", "step=payment"))
  })

  it("failed → ไม่มี sign-in-again-link", async () => {
    initiatePaymentSession.mockResolvedValueOnce({ error: "failed" })
    await selectMethod()
    expect(byTestId("payment-method-error-message")).not.toBeNull()
    expect(byTestId("sign-in-again-link")).toBeNull()
  })
})

describe("checkout ทาง renew (renewSession) — กฎข้อ 187c, AC-494 (2)", () => {
  const SECRET = "pi_core_n6_secret"
  const cart = {
    id: "cart_1",
    total: 100,
    shipping_methods: [{ id: "sm_1" }],
    payment_collection: {
      payment_sessions: [{ id: "ps_1", provider_id: CARD, status: "pending", data: { client_secret: SECRET } }],
    },
  }

  /** session บัตรเดิมใช้ไม่ได้ → renew อัตโนมัติได้ `failed` → notice ขึ้น → กดปุ่มใน notice ได้ `renewResult` */
  const renewFromNotice = async (renewResult: unknown) => {
    const { default: Payment } = await import("@modules/checkout/components/payment")
    initiatePaymentSession.mockResolvedValueOnce({ error: "failed" }).mockResolvedValueOnce(renewResult)
    await act(async () => {
      root.render(createElement(Payment, { cart: cart as never, availablePaymentMethods: [{ id: CARD }], deliveryDone: true }))
    })
    await act(async () => {
      byTestId("stale-session")!.click()
    })
    expect(byTestId("payment-session-reset-notice")).not.toBeNull()
    expect(byTestId("sign-in-again-link")).toBeNull()
    await act(async () => {
      byTestId("payment-session-retry")!.click()
    })
    expect(initiatePaymentSession).toHaveBeenCalledTimes(2)
    expect(initiatePaymentSession).toHaveBeenLastCalledWith(cart, { provider_id: CARD })
  }

  beforeEach(() => {
    navigation.pathname = "/th/checkout"
    navigation.search = "step=payment"
  })

  it("ปุ่มใน payment-session-reset-notice → unauthorized → SIGN_IN_AGAIN_MESSAGE + sign-in-again-link กลับ checkout step=payment", async () => {
    await renewFromNotice({ error: "unauthorized" })
    expect(byTestId("payment-method-error-message")?.textContent).toBe(SIGN_IN_AGAIN_MESSAGE)
    const link = byTestId("sign-in-again-link")
    expect(link?.textContent).toBe("เข้าสู่ระบบ")
    expect(link?.getAttribute("href")).toBe("/th" + accountHrefFor("/th/checkout", "step=payment"))
  })

  it("ปุ่มใน payment-session-reset-notice → failed → ไม่มี sign-in-again-link (notice เดิมให้ลองใหม่)", async () => {
    await renewFromNotice({ error: "failed" })
    expect(byTestId("sign-in-again-link")).toBeNull()
    expect(byTestId("payment-session-reset-notice")).not.toBeNull()
  })
})

// CORE-N9 (กฎข้อ 189b, AC-508): ตรวจด้วย ESLint Node API (config จริงของ storefront) แทน regex ของ source
describe("eslint (กฎข้อ 187b, AC-494 (1)): effect ล้าง error ของ payment ไม่มี react-hooks/exhaustive-deps", () => {
  const PAYMENT = path.join(__dirname, "modules/checkout/components/payment/index.tsx")
  const RULE = "react-hooks/exhaustive-deps"
  const eslint = new ESLint({ cwd: path.join(__dirname, "..") })

  it("payment/index.tsx ไม่มีข้อความของ react-hooks/exhaustive-deps", async () => {
    const [result] = await eslint.lintFiles([PAYMENT])
    expect(result.messages.filter((m) => m.ruleId === RULE).map((m) => `${m.line}: ${m.message}`)).toEqual([])
  }, 60_000)

  it("self-check: แทน setErrorState(null) ด้วย setError(null) ใน filePath เดียวกัน → พบ react-hooks/exhaustive-deps", async () => {
    const source = fs.readFileSync(PAYMENT, "utf8")
    const mutated = source.replaceAll("setErrorState(null)", "setError(null)")
    expect(mutated).not.toBe(source)
    const [result] = await eslint.lintText(mutated, { filePath: PAYMENT })
    expect(result.messages.filter((m) => m.ruleId === RULE).length).toBeGreaterThanOrEqual(1)
  }, 60_000)
})

describe("/cart แก้จำนวน — ลิงก์ใต้ product-error-message", () => {
  const ITEM = {
    id: "item_1",
    product_title: "สินค้าทดสอบ",
    product_handle: "test",
    title: "สินค้าทดสอบ",
    variant: { title: "M" },
    created_at: "2026-12-02T00:00:00Z",
    unit_price: 1000,
    quantity: 1,
    is_tax_inclusive: false,
    tax_lines: [],
    adjustments: [],
  }

  const choose = async (result: unknown) => {
    // jsdom ไม่มี API เหล่านี้ที่ Radix Select เรียกตอนเปิดรายการ
    Element.prototype.scrollIntoView = vi.fn()
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.releasePointerCapture = vi.fn()
    updateLineItem.mockResolvedValueOnce(result)
    const { default: Item } = await import("@modules/cart/components/item")
    await act(async () => {
      root.render(
        createElement(
          "table",
          null,
          createElement("tbody", null, createElement(Item, { item: ITEM as never, type: "full", currencyCode: "thb" }))
        )
      )
    })
    await act(async () => {
      byTestId("product-select-button")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    })
    const option = document.querySelector<HTMLElement>('[data-testid="product-select-button-option"][data-value="2"]')!
    await act(async () => {
      option.focus()
      option.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    })
  }

  beforeEach(() => {
    navigation.pathname = "/th/cart"
    navigation.search = ""
  })

  it("unauthorized → ข้อความเดิม + sign-in-again-link กลับ /th/cart", async () => {
    await choose({ error: "unauthorized" })
    expect(byTestId("product-error-message")?.textContent).toBe(SIGN_IN_AGAIN_MESSAGE)
    const link = byTestId("sign-in-again-link")
    expect(link?.textContent).toBe("เข้าสู่ระบบ")
    expect(link?.getAttribute("href")).toBe("/th" + accountHrefFor("/th/cart", ""))
  })

  it("failed → ไม่มี sign-in-again-link", async () => {
    await choose({ error: "failed" })
    expect(byTestId("product-error-message")).not.toBeNull()
    expect(byTestId("sign-in-again-link")).toBeNull()
  })
})

describe("static (กฎข้อ 185d): ใช้ AccountLink เดิม ไม่สร้างลิงก์ใหม่", () => {
  const SRC = path.join(__dirname)
  const read = (p: string) => fs.readFileSync(path.join(SRC, p), "utf8")

  it.each(["modules/cart/components/item/index.tsx", "modules/checkout/components/payment/index.tsx"])(
    "%s import AccountLink และไม่ประกอบ href เอง",
    (file) => {
      const source = read(file)
      expect(source).toMatch(/from "@modules\/common\/components\/account-link"/)
      expect(source).not.toMatch(/loginPathForReturn|accountHrefFor/)
    }
  )

  it("ไม่มี component ใน modules/common/components ที่ประกอบ sign-in-again-link เอง", () => {
    const walk = (dir: string): string[] =>
      fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    const hits = walk(path.join(SRC, "modules/common/components")).filter(
      (f) => /\.tsx?$/.test(f) && fs.readFileSync(f, "utf8").includes("sign-in-again")
    )
    expect(hits).toEqual([])
  })
})
