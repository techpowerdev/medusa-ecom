import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import EmailText from "@modules/common/components/email-text"

// CORE-107 (spec 01 กฎข้อ 168c): อีเมลในสรุป "ข้อมูลติดต่อ"/order-email มีจุดตัดบรรทัด (<wbr>) หลัง "@" และก่อน "." ของโดเมน
// — ข้อความ (textContent) เท่าเดิมตรงตัว
const html = (email: string | null | undefined) => renderToStaticMarkup(<p>{<EmailText email={email} />}</p>)
const text = (markup: string) => markup.replace(/<[^>]+>/g, "")

describe("EmailText", () => {
  it("ใส่ <wbr> หลัง @ และก่อน . ทุกจุดของโดเมน (โดเมนเป็นก้อน inline-block)", () => {
    expect(html("somchai.jaidee@mail.example.co.th")).toBe(
      '<p>somchai.jaidee@<wbr/><span class="inline-block max-w-full">mail<wbr/>.example<wbr/>.co<wbr/>.th</span></p>'
    )
  })

  it("textContent เท่ากับอีเมลเดิม (ไม่เพิ่มอักขระ)", () => {
    const email = `${"a".repeat(55)}@example.com`
    expect(text(html(email))).toBe(email)
  })

  it("ไม่มี @ → แสดงตามเดิม, ค่าว่าง → ไม่ render อะไร", () => {
    expect(html("not-an-email")).toBe("<p>not-an-email</p>")
    expect(html(null)).toBe("<p></p>")
    expect(html("")).toBe("<p></p>")
  })
})

describe("ผู้ใช้ EmailText (กฎข้อ 168c)", () => {
  const read = (p: string) => fs.readFileSync(path.join(__dirname, "modules", p), "utf8")
  it.each([
    "checkout/components/addresses/index.tsx",
    "order/components/shipping-details/index.tsx",
    "order/components/order-details/index.tsx",
  ])("%s render อีเมลผ่าน EmailText", (file) => {
    const src = read(file)
    expect(src).toMatch(/import EmailText from "@modules\/common\/components\/email-text"/)
    expect(src).not.toMatch(/>\{(cart|order)\.email\}</)
  })
})
