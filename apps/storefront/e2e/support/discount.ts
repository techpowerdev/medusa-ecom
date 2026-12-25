import type { Page } from "@playwright/test"

import { expect } from "./fixtures"

/**
 * CORE-N35 (spec 01 กฎข้อ 217, AC-658): ช่องใส่โค้ด + การ์ดโค้ดสาธารณะอยู่ใน dialog `discount-dialog`
 * — เปิดด้วย `add-discount-button` (ถ้าเปิดอยู่แล้วไม่กดซ้ำ เพราะ trigger สลับเปิด/ปิด)
 * Radix Dialog แบบ modal ทำให้ส่วนอื่นของหน้ากดไม่ได้ → ปิดด้วย `closeDiscountDialog` ก่อนกดปุ่มนอก dialog
 */
export async function openDiscountDialog(page: Page) {
  const dialog = page.getByTestId("discount-dialog")
  if (!(await dialog.isVisible())) {
    await page.locator('[data-testid="add-discount-button"]:visible').click()
  }
  await expect(dialog).toBeVisible()
  // รอ animation zoom-in ของ DialogContent จบ — กรอบที่วัดระหว่าง animation ถูก scale (95% → 100%)
  await dialog.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => undefined)))
  )
  return dialog
}

/** ปิด dialog ด้วยปุ่มปิดของเรา (`discount-dialog-close`) แล้วรอจน dialog หาย */
export async function closeDiscountDialog(page: Page) {
  await page.getByTestId("discount-dialog-close").click()
  await expect(page.getByTestId("discount-dialog")).toHaveCount(0)
}

/**
 * เปิด dialog → กรอก `code` → กด `discount-apply-button` แล้วคืนเมื่อ dialog ปิด (สำเร็จ — กฎข้อ 217f)
 * หรือ `promotion-error` แสดงใน dialog (ล้ม — dialog เปิดค้าง)
 */
export async function applyDiscountCode(page: Page, code: string) {
  const dialog = await openDiscountDialog(page)
  await dialog.getByTestId("discount-input").fill(code)
  await dialog.getByTestId("discount-apply-button").click()
  await expect(async () => {
    const open = await page.getByTestId("discount-dialog").count()
    const error = await dialog.getByTestId("promotion-error").count()
    expect(open === 0 || error > 0, "dialog ปิด (สำเร็จ) หรือ promotion-error แสดง (ล้ม)").toBe(true)
  }).toPass({ timeout: 30_000 })
}
