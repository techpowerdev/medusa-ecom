// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  ADD_TO_CART_FAILED,
  ADD_TO_CART_REJECTED,
  ADD_TO_CART_RETRY,
} from "@lib/util/add-to-cart-error"
import { SIGN_IN_AGAIN_MESSAGE } from "@lib/util/error-message"
import { PDP_QUANTITY_MEMO_KEY } from "@lib/util/pdp-quantity-memo"

// PAY-36 (spec 06 กฎข้อ 36c, AC-306 (2)): render `ProductActions` ของจริง (mock `addToCart`) — ระบบล้ม = "ลองใหม่" ไม่ใช่ "สินค้าหมด";
// redirect ไปหน้า login = ทางเดิมของกฎข้อ 172 spec 01 (ไม่แสดง error ไม่ล้างจำนวนที่จำไว้)
const router = { replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }
const addToCart = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/th/products/t-shirt",
  useParams: () => ({ countryCode: "th" }),
}))
vi.mock("@lib/data/cart", () => ({
  addToCart: (...a: unknown[]) => addToCart(...a),
}))
vi.mock("@lib/hooks/use-in-view", () => ({ useIntersection: () => false }))
vi.mock("@modules/products/components/flash-sale", () => ({
  default: () => null,
  FlashPrice: () => null,
  useFlashOffer: () => ({ offer: null, loading: false, allowances: [] }),
}))
vi.mock("@modules/products/components/product-price", () => ({ default: () => null }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const product = () =>
  ({
    id: "prod_tshirt",
    options: [{ id: "opt_size", title: "Size", values: [{ value: "S" }] }],
    variants: [{ id: "variant_s", manage_inventory: false, options: [{ option_id: "opt_size", value: "S" }] }],
  }) as never

/** error ของ `redirect()` จริงของ Next (digest NEXT_REDIRECT) — แบบที่ server action ส่งกลับเมื่อยังไม่ login */
const redirectError = async () => {
  const actual = await vi.importActual<typeof import("next/navigation")>("next/navigation")
  try {
    actual.redirect("/th/account?add_variant=variant_s")
  } catch (error) {
    return error
  }
  throw new Error("redirect() ต้อง throw")
}

let container: HTMLDivElement
let root: Root

const render = async () => {
  const { default: ProductActions } = await import("@modules/products/components/product-actions")
  await act(async () => {
    root.render(createElement(ProductActions, { product: product(), region: { id: "reg_th" } as never }))
  })
}

const byTestId = (testid: string) => document.querySelector<HTMLElement>(`[data-testid="${testid}"]`)
const mainButton = () => byTestId("add-product-button") as HTMLButtonElement
const errorText = () => byTestId("add-to-cart-error")?.textContent ?? null
const clickAdd = () => act(async () => mainButton().click())

beforeEach(() => {
  router.replace.mockReset()
  addToCart.mockReset()
  window.sessionStorage.clear()
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  window.history.replaceState(null, "", "/")
})

describe("PAY-36: ข้อความเมื่อเพิ่มลงตะกร้าล้ม (กฎข้อ 36c)", () => {
  it("ผล \"failed\" (ระบบล้ม) → ADD_TO_CART_RETRY ไม่ใช่ ADD_TO_CART_FAILED; ล้างจำนวนที่จำ; ปุ่มกดซ้ำได้", async () => {
    addToCart.mockResolvedValueOnce({ error: "failed" }).mockResolvedValue({ ok: true })
    await render()
    await clickAdd()
    expect(errorText()).toBe(ADD_TO_CART_RETRY)
    expect(errorText()).not.toBe(ADD_TO_CART_FAILED)
    expect(window.sessionStorage.getItem(PDP_QUANTITY_MEMO_KEY)).toBeNull()
    expect(mainButton().disabled, "isAdding ปลดหลังล้ม").toBe(false)
    await clickAdd()
    expect(addToCart).toHaveBeenCalledTimes(2)
    expect(errorText()).toBeNull()
  })

  it("ผล ADD_TO_CART_REJECTED (backend ปฏิเสธ เช่นเกินสต็อก) → ADD_TO_CART_FAILED เดิม", async () => {
    addToCart.mockResolvedValue({ error: ADD_TO_CART_REJECTED })
    await render()
    await clickAdd()
    expect(errorText()).toBe(ADD_TO_CART_FAILED)
    expect(window.sessionStorage.getItem(PDP_QUANTITY_MEMO_KEY)).toBeNull()
  })

  it("ผล \"unauthorized\" → SIGN_IN_AGAIN_MESSAGE", async () => {
    addToCart.mockResolvedValue({ error: "unauthorized" })
    await render()
    await clickAdd()
    expect(errorText()).toBe(SIGN_IN_AGAIN_MESSAGE)
  })

  it("reject ด้วย error ธรรมดา (request ของ action ล้ม) → ADD_TO_CART_RETRY; ปุ่มกดซ้ำได้", async () => {
    addToCart.mockRejectedValue(new Error("An unexpected response was received from the server."))
    await render()
    await clickAdd()
    expect(errorText()).toBe(ADD_TO_CART_RETRY)
    expect(window.sessionStorage.getItem(PDP_QUANTITY_MEMO_KEY)).toBeNull()
    expect(mainButton().disabled).toBe(false)
  })

  it("reject ด้วย redirect error (ไปหน้า login — กฎข้อ 172 spec 01) → ไม่มี add-to-cart-error, จำนวนที่จำไว้ไม่ถูกล้าง", async () => {
    addToCart.mockRejectedValue(await redirectError())
    await render()
    await clickAdd()
    expect(byTestId("add-to-cart-error")).toBeNull()
    expect(window.sessionStorage.getItem(PDP_QUANTITY_MEMO_KEY)).not.toBeNull()
  })

  it("สำเร็จ → ไม่มี error, ล้างจำนวนที่จำ", async () => {
    addToCart.mockResolvedValue({ ok: true })
    await render()
    await clickAdd()
    expect(byTestId("add-to-cart-error")).toBeNull()
    expect(window.sessionStorage.getItem(PDP_QUANTITY_MEMO_KEY)).toBeNull()
  })
})
