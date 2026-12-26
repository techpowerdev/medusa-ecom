import { expect, test } from "@playwright/test"

import { datePickerSegments } from "./support/admin"

// CORE-N48 (spec 01 กฎข้อ 227f, AC-723 — qa #1151): ลำดับ/ค่าของ segment ใน `DatePicker` (`granularity="minute"`) ของ @medusajs/ui
// ตาม locale ของ admin — react-aria สร้าง segment จาก Intl ของ locale นั้น (dashboard ส่ง `lng` เป็น locale ผ่าน I18nProvider)
// en = เดือน/วัน/ปี ชั่วโมง 12 ชม.:นาที AM/PM · th = วัน/เดือน/ปี พ.ศ. (ปฏิทิน buddhist) ชั่วโมง 24 ชม.:นาที (ไม่มี AM/PM)

test("en: เดือน/วัน/ปี ค.ศ. ชั่วโมง 12 ชม. นาที AM/PM (ค่าเริ่มต้นเดิม)", () => {
  expect(datePickerSegments("2026-12-31T23:30")).toEqual(["12", "31", "2026", "11", "30", "PM"])
  expect(datePickerSegments("2026-12-01T10:00", "en")).toEqual(["12", "01", "2026", "10", "00", "AM"])
  expect(datePickerSegments("2027-01-05T00:05", "en")).toEqual(["01", "05", "2027", "12", "05", "AM"])
  expect(datePickerSegments("2027-01-05T12:00", "en")).toEqual(["01", "05", "2027", "12", "00", "PM"])
})

test("th: วัน/เดือน/ปี พ.ศ. (+543) ชั่วโมง 24 ชม. นาที", () => {
  expect(datePickerSegments("2026-12-31T23:30", "th")).toEqual(["31", "12", "2569", "23", "30"])
  expect(datePickerSegments("2027-01-05T00:05", "th")).toEqual(["05", "01", "2570", "00", "05"])
})

test("ลำดับ segment ตรงกับ Intl ของ locale (ฐานเดียวกับ react-aria) — th ใช้ปฏิทิน buddhist และ h23", () => {
  const order = (locale: string) =>
    new Intl.DateTimeFormat(locale, { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(new Date(2026, 11, 31, 23, 30))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value.replace(/^0/, "")])
  expect(order("th")).toEqual([
    ["day", "31"],
    ["month", "12"],
    ["year", "2569"],
    ["hour", "23"],
    ["minute", "30"],
  ])
  expect(new Intl.DateTimeFormat("th").resolvedOptions().calendar).toBe("buddhist")
  expect(order("en-US").map(([type]) => type)).toEqual(["month", "day", "year", "hour", "minute", "dayPeriod"])
})

test("รูปแบบผิด → throw พร้อมชื่อ helper", () => {
  expect(() => datePickerSegments("2026-12-31 23:30", "th")).toThrow(/datePickerSegments/)
})
