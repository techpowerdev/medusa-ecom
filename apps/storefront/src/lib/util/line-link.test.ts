import { describe, expect, it } from "vitest"

import {
  LINE_LINK_MESSAGES,
  lineLinkCode,
  lineLinkHref,
  lineLinkResultHref,
  readLineLinkFlash,
} from "@lib/util/line-link"

// LINE-7 (spec 11 กฎ 10, 11, 12c, 18): ค่าล้วนของส่วน LINE ในโปรไฟล์ — ลิงก์ไปหน้า LINE `intent=link`, ปลายทางหลังเชื่อม และข้อความไทยของ code
describe("lineLinkHref", () => {
  it("ไปหน้า LINE ของร้านด้วย intent=link", () => {
    expect(lineLinkHref("th")).toBe("/th/line?intent=link")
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
