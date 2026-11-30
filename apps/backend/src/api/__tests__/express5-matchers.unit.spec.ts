import middlewares from "../middlewares"

// spec 07 AC-68 (OPS-47, กฎข้อ 27a — ADR-039 ขั้น B): Medusa 2.23 ใช้ Express 5 (path-to-regexp v8) ซึ่ง throw ตอนบูต
// เมื่อ string matcher มี optional `?`, group `( )` หรือ `+` และ `*` กลาง path; Medusa แปลงเฉพาะ `*` ท้าย path เป็น `{*splat}`
// matcher ของเราจึงต้องเป็น `:param` + `*` ท้าย string เท่านั้น ส่วน `RegExp` ผ่าน (`AFFILIATE_PORTAL_MATCHER`)

// ช่องสำหรับ mutation check (AC-68): เพิ่ม `"/store/x/:id?"` ชั่วคราวแล้ว test "matcher ทุกตัว…" ต้องล้ม
const FIXTURE_MATCHERS: Array<string | RegExp> = []

function express5MatcherProblem(matcher: unknown): string | null {
  if (matcher instanceof RegExp) return null
  if (typeof matcher !== "string") return `matcher ไม่ใช่ string/RegExp: ${String(matcher)}`
  const bad = ["?", "(", ")", "+"].filter((c) => matcher.includes(c))
  if (bad.length) return `${matcher}: มี ${bad.join(" ")}`
  const star = matcher.indexOf("*")
  if (star !== -1 && star !== matcher.length - 1) return `${matcher}: * อยู่กลาง path`
  return null
}

describe("Express 5 matcher (spec 07 AC-68)", () => {
  it.each([
    ["/store/x/:id?", true],
    ["/store/(carts|orders)", true],
    ["/store/x/:id+", true],
    ["/store/*/x", true],
    ["/store/carts*", false],
    ["/store/carts/:id/line-items/:line_id", false],
    [/^\/affiliate\/(?!register).*/, false],
  ] as const)("ตัวตรวจ: %s → ผิด = %s", (matcher, invalid) => {
    expect(express5MatcherProblem(matcher) !== null).toBe(invalid)
  })

  it("defineMiddlewares มี route ให้ตรวจ", () => {
    expect((middlewares.routes ?? []).length).toBeGreaterThan(20)
  })

  it("matcher ทุกตัวของ src/api/middlewares.ts ใช้รูปแบบที่ Express 5 รับ", () => {
    const matchers = [...(middlewares.routes ?? []).map((r) => r.matcher), ...FIXTURE_MATCHERS]
    expect(matchers.map(express5MatcherProblem).filter(Boolean)).toEqual([])
  })
})
