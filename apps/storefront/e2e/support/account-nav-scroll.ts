import { expect, type Page } from "@playwright/test"

// CORE-N5 (spec 01 AC-492 (2)): บันทึก window.scrollY ใน callback ของ MutationObserver ครั้งแรกที่ DOM มี nav ของบัญชี
// (callback เป็น microtask หลัง commit ของ React — ก่อน paint) ใช้ร่วมกันใน e2e ของ login และสมัคร

const NAV_SELECTOR = '[data-testid="account-nav"], [data-testid="mobile-account-nav"]'

type ScrollWindow = Window & { __coreN5FirstNavScrollY?: number }

/** ติดตั้งก่อนกดปุ่มส่งฟอร์ม — ต้องยังไม่มี nav ใน DOM */
export async function watchFirstNavScrollY(page: Page) {
  const ready = await page.evaluate((selector) => {
    if (document.querySelector(selector)) return false
    const w = window as ScrollWindow
    delete w.__coreN5FirstNavScrollY
    const observer = new MutationObserver(() => {
      if (!document.querySelector(selector)) return
      w.__coreN5FirstNavScrollY = window.scrollY
      observer.disconnect()
    })
    observer.observe(document.documentElement, { childList: true, subtree: true })
    return true
  }, NAV_SELECTOR)
  expect(ready, "ก่อนกดปุ่มยังไม่มี nav ของบัญชีใน DOM").toBe(true)
}

/** scrollY ที่บันทึกได้ (รอจน observer เห็น nav) */
export async function firstNavScrollY(page: Page): Promise<number> {
  await expect
    .poll(() => page.evaluate(() => (window as ScrollWindow).__coreN5FirstNavScrollY ?? null), {
      message: "MutationObserver เห็น nav ของบัญชี",
    })
    .not.toBeNull()
  return page.evaluate(() => (window as ScrollWindow).__coreN5FirstNavScrollY as number)
}
