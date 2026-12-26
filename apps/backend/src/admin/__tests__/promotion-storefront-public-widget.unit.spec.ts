// CORE-N43 (spec 01 AC-683): render widget CORE-N31 ของจริง (กฎ 212) แทนการจับ source ด้วย regex
// render ด้วย react-dom/server (backend jest ไม่มี DOM — ไม่เพิ่ม dependency) ใช้ Switch/Copy/Container ของ @medusajs/ui จริง
// mock เฉพาะขอบนอก: JS SDK (`../../lib/client` ใช้ import.meta ของ Vite), query key ของ dashboard, toast และ defineWidgetConfig
// การคลิกจริง/กันกดซ้ำตรวจใน e2e admin AC-644 — ที่นี่ตรวจค่าที่ widget ส่งให้ useMutation (mutationFn/onSuccess/onError) ผ่าน react-query จริง
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import type { HttpTypes } from "@medusajs/framework/types"
import { TooltipProvider } from "@medusajs/ui"

import resources from "../i18n"

const update = jest.fn()
jest.mock("../lib/client", () => ({
  sdk: { admin: { promotion: { update: (...a: unknown[]) => update(...a) } }, client: { fetch: jest.fn() } },
}))
jest.mock("@medusajs/dashboard/hooks", () => ({
  promotionsQueryKeys: {
    detail: (id: string) => ["promotions", "detail", id],
    lists: () => ["promotions", "list"],
  },
}))
// Header ของเรา import ActionMenu (widget นี้ไม่ใช้) — dashboard เป็น ESM bundle ใหญ่ ไม่โหลดใน jest
jest.mock("@medusajs/dashboard/components", () => ({ ActionMenu: () => null }))
jest.mock("@medusajs/admin-sdk", () => ({ defineWidgetConfig: <T>(config: T) => config }))
// useSingleFlight อ่าน lock ผ่าน useSyncExternalStore ที่ไม่มี getServerSnapshot (react-dom/server render ไม่ได้) — ใช้ lock จริง
// (`createSingleFlight` — unit ของตัวเองที่ `src/admin/lib/__tests__/single-flight.unit.spec.ts`) แต่อ่านค่าตรงแทน subscribe
jest.mock("../lib/single-flight", () => {
  const actual = jest.requireActual("../lib/single-flight")
  const { useState } = jest.requireActual("react")
  return {
    ...actual,
    useSingleFlight: () => {
      const [run] = useState(actual.createSingleFlight)
      return [run, run.isLocked()]
    },
  }
})
const toastSuccess = jest.fn()
const toastError = jest.fn()
jest.mock("@medusajs/ui", () => ({
  ...jest.requireActual("@medusajs/ui"),
  toast: { success: (...a: unknown[]) => toastSuccess(...a), error: (...a: unknown[]) => toastError(...a) },
}))
type MutationOptions = {
  mutationFn: (value: boolean) => Promise<unknown>
  onSuccess: () => Promise<void>
  onError: (error: Error) => void
}
let mutation: MutationOptions | undefined
jest.mock("@tanstack/react-query", () => {
  const actual = jest.requireActual("@tanstack/react-query")
  return {
    ...actual,
    useMutation: (options: MutationOptions) => {
      mutation = options
      return actual.useMutation(options)
    },
  }
})

// eslint-disable-next-line @typescript-eslint/no-require-imports
const widget = require("../widgets/promotion-storefront-public") as typeof import("../widgets/promotion-storefront-public")
const Widget = widget.default

const en = (key: string) =>
  key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], resources.en["ecom-common"])

const base = {
  id: "promo_1",
  code: "PUBTEN",
  type: "standard",
  status: "active",
  is_automatic: false,
  metadata: null,
  application_method: { type: "percentage", target_type: "items" },
  campaign: null,
}

const render = (over: Record<string, unknown> = {}, storefrontUrl: string | null | undefined = undefined) => {
  const client = new QueryClient()
  if (storefrontUrl !== undefined) {
    client.setQueryData(["storefront-url"], { storefront_url: storefrontUrl })
  }
  const data = { ...base, ...over } as unknown as HttpTypes.AdminPromotion
  const html = renderToStaticMarkup(
    // dashboard ครอบแอปด้วย TooltipProvider (Copy ใช้ Tooltip ของ Radix)
    createElement(QueryClientProvider, { client }, createElement(TooltipProvider, null, createElement(Widget, { data })))
  )
  return { html, client }
}

/** แท็กเปิดของ element ที่มี data-testid (attribute เรียงตามที่ React render) */
const tag = (html: string, testid: string) => html.match(new RegExp(`<[^>]*data-testid="${testid}"[^>]*>`))?.[0]
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'" }
const textOf = (html: string, testid: string) =>
  html.match(new RegExp(`data-testid="${testid}"[^>]*>([^<]*)<`))?.[1]?.replace(/&(amp|lt|gt|quot|#x27);/g, (e) => ENTITIES[e])

beforeEach(() => {
  mutation = undefined
  update.mockReset()
  toastSuccess.mockReset()
  toastError.mockReset()
})

describe("config (กฎ 212)", () => {
  it("id literal + zone promotion.details.side", () => {
    expect(widget.config).toEqual({ id: "promotion-storefront-public", zone: "promotion.details.side" })
  })
})

describe("render (กฎ 212a, c, d)", () => {
  it("promotion ปกติ ไม่มีธง → Switch role=switch ปิด เปิดได้, หัวข้อ en, ไม่มี hint", () => {
    const { html } = render()
    expect(tag(html, "promotion-storefront-public")).toBeDefined()
    expect(html).toContain(String(en("storefrontPublic.title")))
    const sw = tag(html, "promotion-storefront-public-switch")!
    expect(sw).toMatch(/role="switch"/)
    expect(sw).toMatch(/aria-checked="false"/)
    expect(sw).not.toMatch(/\sdisabled=""/)
    expect(tag(html, "promotion-storefront-public-hint")).toBeUndefined()
  })

  it("metadata.storefront_public = true → aria-checked true; \"true\" string → ปิด (กฎ 212a)", () => {
    expect(tag(render({ metadata: { storefront_public: true } }).html, "promotion-storefront-public-switch")).toMatch(
      /aria-checked="true"/
    )
    expect(tag(render({ metadata: { storefront_public: "true" } }).html, "promotion-storefront-public-switch")).toMatch(
      /aria-checked="false"/
    )
  })

  it("ข้อห้าม (automatic) + ปิดอยู่ → Switch disabled + hint ข้อความ en", () => {
    const { html } = render({ is_automatic: true })
    expect(tag(html, "promotion-storefront-public-switch")).toMatch(/\sdisabled=""/)
    expect(textOf(html, "promotion-storefront-public-hint")).toBe(en("storefrontPublic.hint.automatic"))
  })

  it("rule region.id ใน data.rules → Switch disabled + hint context_specific (กฎ 223d)", () => {
    const { html } = render({ rules: [{ attribute: "region.id", operator: "in", values: [{ value: "reg_1" }] }] })
    expect(tag(html, "promotion-storefront-public-switch")).toMatch(/\sdisabled=""/)
    expect(textOf(html, "promotion-storefront-public-hint")).toBe(en("storefrontPublic.hint.context_specific"))
  })

  it("ข้อห้ามแต่เปิดอยู่ → Switch ยังกดปิดได้ (กฎ 211a)", () => {
    const { html } = render({ is_automatic: true, metadata: { storefront_public: true } })
    const sw = tag(html, "promotion-storefront-public-switch")!
    expect(sw).toMatch(/aria-checked="true"/)
    expect(sw).not.toMatch(/\sdisabled=""/)
  })

  it("status draft → hint inactive แต่ Switch เปิดได้", () => {
    const { html } = render({ status: "draft" })
    expect(tag(html, "promotion-storefront-public-switch")).not.toMatch(/\sdisabled=""/)
    expect(textOf(html, "promotion-storefront-public-hint")).toBe(en("storefrontPublic.hint.inactive"))
  })

  it("campaign ยังไม่ถึง starts_at → hint not_started (กฎ 224) แต่ Switch เปิดได้", () => {
    const { html } = render({ campaign: { starts_at: new Date(Date.now() + 3600_000).toISOString() } })
    expect(tag(html, "promotion-storefront-public-switch")).not.toMatch(/\sdisabled=""/)
    expect(textOf(html, "promotion-storefront-public-hint")).toBe(en("storefrontPublic.hint.not_started"))
  })

  it("ลิงก์แชร์: storefront_url → URL เต็ม + ปุ่ม Copy; null → path; ยังโหลด → ไม่แสดง", () => {
    const full = render({}, "https://shop.example").html
    expect(textOf(full, "promotion-storefront-link")).toBe("https://shop.example/th/promo/PUBTEN")
    expect(tag(full, "promotion-storefront-link-copy")).toMatch(
      new RegExp(`aria-label="${en("storefrontPublic.copyLink")}"`)
    )
    expect(textOf(render({}, null).html, "promotion-storefront-link")).toBe("/th/promo/PUBTEN")
    expect(tag(render().html, "promotion-storefront-link")).toBeUndefined()
  })

  it("code ผิดรูปแบบ → ไม่มีลิงก์แชร์ (ไม่ขึ้นกับสวิตช์ — กฎ 212d)", () => {
    const { html } = render({ code: "SAVE 10", metadata: { storefront_public: true } }, "https://shop.example")
    expect(tag(html, "promotion-storefront-link")).toBeUndefined()
  })
})

describe("การบันทึก (กฎ 212b) — ค่าที่ widget ส่งให้ useMutation", () => {
  it("mutationFn → sdk.admin.promotion.update(id, { metadata: { storefront_public } })", async () => {
    render()
    update.mockResolvedValueOnce({})
    await mutation!.mutationFn(true)
    expect(update).toHaveBeenCalledWith("promo_1", { metadata: { storefront_public: true } })
  })

  it("onSuccess → invalidate promotionsQueryKeys.detail(id) + lists() แล้ว toast.success", async () => {
    const { client } = render()
    const invalidate = jest.spyOn(client, "invalidateQueries").mockResolvedValue(undefined)
    await mutation!.onSuccess()
    expect(invalidate.mock.calls.map(([f]) => f?.queryKey)).toEqual([
      ["promotions", "detail", "promo_1"],
      ["promotions", "list"],
    ])
    expect(toastSuccess).toHaveBeenCalledWith(en("storefrontPublic.saved"))
  })

  it("onError → toast.error ข้อความจาก backend; ไม่มีข้อความ → saveFailed", () => {
    render()
    mutation!.onError(new Error("โค้ดซื้อแบบกลุ่มแสดงต่อสาธารณะไม่ได้ / Group-buy codes cannot be shown publicly"))
    expect(toastError).toHaveBeenLastCalledWith(
      "โค้ดซื้อแบบกลุ่มแสดงต่อสาธารณะไม่ได้ / Group-buy codes cannot be shown publicly"
    )
    mutation!.onError(new Error(""))
    expect(toastError).toHaveBeenLastCalledWith(en("storefrontPublic.saveFailed"))
  })
})
