import { describe, expect, it } from "vitest"

import {
  affiliateLineLinkReturnTo,
  LINE_LINK_MESSAGES,
  LINE_LINK_SCOPE_NOTES,
  affiliateLineLinkLoginHref,
  isLineLinkActor,
  lineLinkCode,
  lineLinkHref,
  lineLinkResultHref,
  readLineLinkFlash,
} from "@lib/util/line-link"

// LINE-7 (spec 11 กฎ 10, 11, 12c, 18): ค่าล้วนของส่วน LINE ในโปรไฟล์ — ลิงก์ไปหน้า LINE `intent=link`, ปลายทางหลังเชื่อม และข้อความไทยของ code
describe("lineLinkHref", () => {
  it("ไปหน้า LINE ของร้านด้วย intent=link", () => {
    expect(lineLinkHref("th")).toBe("/th/line?intent=link")
    expect(lineLinkHref("th", "customer")).toBe("/th/line?intent=link")
  })
  it("LINE-8b: portal → หน้า LINE ของ portal ด้วย intent=link; รหัสประเทศผิดรูป → th", () => {
    expect(lineLinkHref("th", "affiliate")).toBe("/th/affiliate/line?intent=link")
    expect(lineLinkHref("//evil", "affiliate")).toBe("/th/affiliate/line?intent=link")
  })
})

describe("lineLinkResultHref (กฎ 12c: กลับโปรไฟล์ line=linked หรือ line_error=<code>)", () => {
  it("สำเร็จ → line=linked", () => {
    expect(lineLinkResultHref("th", null)).toBe("/th/account/profile?line=linked")
  })
  it("ล้ม → line_error=<code>", () => {
    expect(lineLinkResultHref("th", "LINE_ALREADY_LINKED")).toBe("/th/account/profile?line_error=LINE_ALREADY_LINKED")
    expect(lineLinkResultHref("th", "failed")).toBe("/th/account/profile?line_error=failed")
  })
  it("รหัสประเทศผิดรูป → th", () => {
    expect(lineLinkResultHref("//evil", null)).toBe("/th/account/profile?line=linked")
  })
  it("LINE-8b: portal → Profile ของ portal", () => {
    expect(lineLinkResultHref("th", null, "affiliate")).toBe("/th/affiliate/profile?line=linked")
    expect(lineLinkResultHref("th", "LINE_LINK_BUSY", "affiliate")).toBe("/th/affiliate/profile?line_error=LINE_LINK_BUSY")
  })
})

describe("isLineLinkActor", () => {
  it("รับเฉพาะ customer/affiliate", () => {
    expect(isLineLinkActor("customer")).toBe(true)
    expect(isLineLinkActor("affiliate")).toBe(true)
    expect(isLineLinkActor("user")).toBe(false)
    expect(isLineLinkActor(undefined)).toBe(false)
  })
})

describe("LINE-8b: login portal ก่อนเชื่อม LINE (ไม่มี session affiliate)", () => {
  it("หน้า login ของ portal พร้อม return_to = หน้า LINE ของ portal intent=link", () => {
    const url = new URL(affiliateLineLinkLoginHref("th"), "http://x")
    expect(url.pathname).toBe("/th/affiliate/login")
    expect(url.searchParams.get("return_to")).toBe("/th/affiliate/line?intent=link")
  })
  it("return_to ของ portal รับเฉพาะหน้า LINE ของ portal intent=link (allow-list) — อื่นๆ → null", () => {
    expect(affiliateLineLinkReturnTo("/th/affiliate/line?intent=link")).toBe("/th/affiliate/line?intent=link")
    for (const bad of [
      "/th/affiliate/line?intent=login",
      "/th/affiliate/line?intent=link&x=1",
      "//evil.example/th/affiliate/line?intent=link",
      "https://evil.example/th/affiliate/line?intent=link",
      "/TH/affiliate/line?intent=link",
      "/th/line?intent=link",
      "/th/affiliate",
      "",
      null,
      undefined,
    ]) {
      expect(affiliateLineLinkReturnTo(bad), String(bad)).toBeNull()
    }
  })
})

describe("lineLinkCode", () => {
  it("รู้จักเฉพาะ code ของเชื่อม/ยกเลิก", () => {
    for (const code of ["LINE_ALREADY_LINKED", "LINE_ID_TOKEN_INVALID", "LINE_LINK_BUSY", "LINE_UNLINK_LAST_METHOD"]) {
      expect(lineLinkCode(code)).toBe(code)
    }
    expect(lineLinkCode("LINE_EMAIL_INVALID")).toBeNull()
    expect(lineLinkCode("toString")).toBeNull()
    expect(lineLinkCode(null)).toBeNull()
  })
})

describe("readLineLinkFlash", () => {
  it("line=linked → สำเร็จ", () => {
    expect(readLineLinkFlash({ line: "linked" })).toEqual({ state: "linked" })
  })
  it("line_error ที่รู้จัก → error ของ code นั้น; failed → failed", () => {
    expect(readLineLinkFlash({ line_error: "LINE_LINK_BUSY" })).toEqual({ state: "error", reason: "LINE_LINK_BUSY" })
    expect(readLineLinkFlash({ line_error: "failed" })).toEqual({ state: "error", reason: "failed" })
  })
  it("ค่าที่ไม่รู้จัก/ไม่ใช่ string → ไม่แสดง", () => {
    expect(readLineLinkFlash({ line_error: "<script>" })).toBeNull()
    expect(readLineLinkFlash({ line: "x" })).toBeNull()
    expect(readLineLinkFlash({ line: ["linked"] })).toBeNull()
    expect(readLineLinkFlash({})).toBeNull()
  })
})

describe("LINE_LINK_MESSAGES", () => {
  it("ทุกข้อความเป็นภาษาไทยและไม่ซ้ำกัน", () => {
    const values = Object.values(LINE_LINK_MESSAGES)
    for (const text of values) expect(/[฀-๿]/.test(text)).toBe(true)
    expect(new Set(values).size).toBe(values.length)
  })
})

describe("LINE_LINK_SCOPE_NOTES (กฎ 18, 20)", () => {
  it("ร้านกับ portal มีข้อความไทยของตัวเองและไม่ซ้ำกัน", () => {
    expect(/[฀-๿]/.test(LINE_LINK_SCOPE_NOTES.customer)).toBe(true)
    expect(/[฀-๿]/.test(LINE_LINK_SCOPE_NOTES.affiliate)).toBe(true)
    expect(LINE_LINK_SCOPE_NOTES.customer).not.toBe(LINE_LINK_SCOPE_NOTES.affiliate)
    expect(LINE_LINK_SCOPE_NOTES.affiliate).toContain("แอฟฟิลิเอต")
  })
})
