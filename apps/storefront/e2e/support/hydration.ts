import { expect, type Locator } from "@playwright/test"

// CORE-N14 (spec 01 กฎข้อ 194): ตัวรอ hydrate ของ e2e มีที่เดียว — ไฟล์อื่นใน e2e/ ห้ามอ้าง fiber ของ React เอง (guard core-n14-hydration-helper.unit.spec.ts)
// ห้าม import จากไฟล์ใน closure `refund_email` (กฎ 194d / กฎ 33 spec 07)

/** element มี fiber ของ React แล้วหรือยัง (hydrate เสร็จ) — evaluate มี timeout ของตัวเอง 1 วิ */
export const hasReactFiber = (element: Locator) =>
  element.evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber")), undefined, { timeout: 1_000 })

/**
 * รอจน element hydrate (poll `hasReactFiber` ภายใน 30 วิ) — คลิก/พิมพ์หลังจากนี้ถึง handler ของ client component
 * `afterFrame`: รออีก 1 `requestAnimationFrame` ให้ commit หลัง hydrate จบ (แบบ core-n12)
 */
export async function expectHydrated(element: Locator, { afterFrame = false }: { afterFrame?: boolean } = {}) {
  await expect.poll(() => hasReactFiber(element), { message: "element hydrate แล้ว", timeout: 30_000 }).toBe(true)
  if (afterFrame) await element.page().evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}
