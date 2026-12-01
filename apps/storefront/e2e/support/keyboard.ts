import { Locator, expect } from "@playwright/test"

// CORE-90 (spec 01 กฎข้อ 146b, AC-187): ลิงก์ที่หน้าตาเป็นปุ่มต้องเป็นจุดหยุดของ Tab จุดเดียว
// (ไม่ซ้อน <button> ใน <a> — เดิม Tab หยุดที่ <a> แล้วหยุดซ้ำที่ <button> ข้างใน)
// focus ที่ลิงก์ (เหมือน Tab มาจาก element ก่อนหน้า) แล้วกด Tab หนึ่งครั้ง → focus ต้องออกจากลิงก์ไปแล้ว
// CORE-99 (กฎข้อ 155c, AC-196): และต้องไปหยุดที่ element ถัดไป — focus หลุดไป BODY (ลิงก์เป็นตัวสุดท้าย/focus หาย) = พิสูจน์ไม่ได้ → ล้ม
export async function expectSingleTabStop(link: Locator) {
  await link.focus()
  await expect(link).toBeFocused()
  await link.page().keyboard.press("Tab")
  const { stillInside, active } = await link.evaluate((el) => ({
    stillInside:
      el === document.activeElement || el.contains(document.activeElement),
    active: document.activeElement?.tagName ?? "null",
  }))
  expect(stillInside, "Tab จากลิงก์ต้องไม่หยุดซ้ำที่ element ข้างในลิงก์").toBe(
    false
  )
  expect(
    active,
    "Tab จากลิงก์ต้องหยุดที่ element ถัดไปที่ focus ได้ (ไม่หลุดไป BODY)"
  ).not.toMatch(/^(BODY|HTML|null)$/)
}
