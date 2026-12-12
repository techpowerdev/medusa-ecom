import { AFFILIATE_PORTAL_MATCHER } from "../middlewares"

// spec 05 กฎ 18 + spec 11 กฎ 7 (LINE-4): ข้อยกเว้นของ authenticate("affiliate") แบบบังคับ actor — register และ line-email/{request,confirm}
// ที่ใช้ allowUnregistered; path อื่นใต้ /affiliate/* ต้องถูก matcher จับ (ไม่สนตัวพิมพ์ — review #110)
describe("AFFILIATE_PORTAL_MATCHER (spec 05 กฎ 18)", () => {
  it.each([
    "/affiliate/register",
    "/affiliate/register/",
    "/AFFILIATE/Register",
    "/affiliate/line-email/request",
    "/affiliate/line-email/confirm",
    "/affiliate/line-email/confirm/",
    "/Affiliate/LINE-EMAIL/Request",
  ])("ไม่จับ %p (allowUnregistered)", (path) => {
    expect(AFFILIATE_PORTAL_MATCHER.test(path)).toBe(false)
  })

  it.each([
    "/affiliate/me",
    "/affiliate/me/line",
    "/affiliate/products",
    "/affiliate/registerx",
    "/affiliate/line-email",
    "/affiliate/line-email/",
    "/affiliate/line-email/requestx",
    "/affiliate/line-email/request/x",
    "/affiliate/line-email/other",
    "/affiliate/me/line-email/request",
  ])("จับ %p (ต้องมี affiliate)", (path) => {
    expect(AFFILIATE_PORTAL_MATCHER.test(path)).toBe(true)
  })
})
