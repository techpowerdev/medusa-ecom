import { expect, type Page } from "@playwright/test"

// CORE-4b (ADR-014 ข้อ 4): ชื่อแบรนด์/ชื่อเฉพาะที่คงเป็นตัวอักษรละตินได้ในข้อความไทย
// (ข้อมูลจาก backend เช่น ชื่อสินค้า ไม่ควรถูกส่งเข้ามาตรวจ — เลือก element ที่เป็นข้อความของ storefront เท่านั้น)
// CORE-18 (กฎข้อ 33): ชื่อ starter (Medusa, Next.js, GitHub) ไม่ได้รับยกเว้นแล้ว — ผู้ใช้ต้องไม่เห็น
// รายการว่างไว้ก่อน แต่คงกลไกไว้ให้ task อื่น (เช่น CORE-4c/4d) เพิ่มชื่อเฉพาะที่คงเป็นละตินได้ เช่น PromptPay
// CORE-57 (spec 01 AC-156): ป้าย "ยอดรวมสินค้า (รวม VAT)" / "รวม VAT แล้ว" ของ cart-totals — ตัวย่อภาษีแบบเดียวกับหน่วย/รหัส (ADR-014 ข้อ 4)
// LINE-6a (spec 11 กฎ 17): ชื่อแบรนด์ "LINE" บนปุ่ม/ข้อความของการเข้าสู่ระบบด้วย LINE (ADR-014 ข้อ 4 — ชื่อเฉพาะ)
const ALLOWED: string[] = ["VAT", "LINE"]

export const THAI = /[฀-๿]/

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** คืนคำละติน ≥ 2 ตัวอักษรที่ไม่อยู่ในรายการยกเว้น (ว่าง = ผ่าน) */
export function latinWordsOutsideAllowList(text: string): string[] {
  let rest = text
  for (const name of ALLOWED) {
    rest = rest.replaceAll(new RegExp(`\\b${escapeRegExp(name)}\\b`, "g"), " ")
  }
  return rest.match(/[A-Za-z]{2,}/g) ?? []
}

/** ทุก test id ต้องมองเห็นได้ มีอักษรไทย และไม่มีคำละตินนอกรายการยกเว้น */
export async function expectThai(page: Page, testIds: string[]) {
  for (const id of testIds) {
    const el = page.getByTestId(id).first()
    await expect(el, id).toBeVisible()
    const text = (await el.textContent()) ?? ""
    expect(text, id).toMatch(THAI)
    expect(latinWordsOutsideAllowList(text), `${id}: "${text}"`).toEqual([])
  }
}
