import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

// CORE-99 (spec 01 กฎข้อ 155e, AC-196): ลิงก์ "เข้าสู่ระบบ" ของ prompt ในหน้า cart ใช้ testid `cart-sign-in-link`
// (เดิม `sign-in-button` ซ้ำกับ submit ของฟอร์ม login — แบบกฎข้อ 146a) และเป็น <a> ไปหน้า account พร้อม return_to (CORE-103)
vi.mock("next/navigation", () => ({
  usePathname: () => "/th/cart",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@modules/common/components/localized-client-link", () => ({
  default: ({ children, href, ...rest }: Record<string, unknown>) =>
    createElement(
      "a",
      { ...rest, href: `/th${href as string}` },
      children as never
    ),
}))

describe("SignInPrompt (cart)", () => {
  it("ลิงก์มี testid cart-sign-in-link และไม่มี sign-in-button", async () => {
    const { default: SignInPrompt } = await import(
      "@modules/cart/components/sign-in-prompt"
    )
    const html = renderToStaticMarkup(createElement(SignInPrompt))
    expect(html).toMatch(
      /<a [^>]*data-testid="cart-sign-in-link"[^>]*>เข้าสู่ระบบ<\/a>/
    )
    expect(html).not.toContain('data-testid="sign-in-button"')
    expect(html).toMatch(/href="\/th\/account\?return_to=[^"]*cart/)
  })
})
