import crypto from "node:crypto"

import { Page, expect } from "@playwright/test"

import { thaiTaxIdFrom } from "../../src/lib/forms/affiliate-register.fixtures"
import { chooseOption } from "./select"

// KYC-6b (spec 13 AC-422): กรอกฟอร์มสมัคร affiliate แบบใหม่ (`/affiliate/register`) ให้ครบทุกช่อง — ใช้ร่วมหลายไฟล์ e2e
// KYC-6b1 (AC-444): ฟอร์มสมัครด้วย LINE (`affiliate/line/complete`) ใช้ `fillPayeeRegisterFields` ชุดเดียวกัน
// ข้อมูลปลอมทั้งหมด (กฎ 13): เลขบัตรสุ่มที่ผ่าน check digit, รูป PNG สังเคราะห์; ไม่กดส่ง (ผู้เรียกกด `affiliate-register-submit` เอง)

/** PNG 1×1 สังเคราะห์ — ผ่านการตรวจ magic bytes ของ backend (KYC-6c1 อัปจริงหลังสมัคร) */
export const SYNTHETIC_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64"
)

export const randomTaxId = () => thaiTaxIdFrom(`1${String(crypto.randomInt(1e11)).padStart(11, "0")}`)

export type RegisterAccount = { email: string; password: string; code: string }

export type RegisterOptions = {
  firstName?: string
  lastName?: string
  /** true = กด "ไม่พบที่อยู่ของฉัน" แล้วกรอก 4 ช่องเอง; ไม่ส่ง = ค้น "10200" เลือก "พระบรมมหาราชวัง" */
  manualAddress?: boolean
  bankCode?: string
  /** false = ไม่ติ๊กข้อตกลง */
  acceptTerms?: boolean
  /** false = ไม่เลือกไฟล์เอกสาร (หน้าโปรไฟล์ — KYC-6c1: เอกสารอัปแยกฟอร์มละไฟล์) */
  documents?: boolean
}

/** ค้นที่อยู่ด้วย Combobox แล้วเลือกรายการที่มีข้อความ `optionText` */
export async function pickAddress(page: Page, query: string, optionText: string) {
  const trigger = page.getByTestId("affiliate-payee-address-search")
  await expect(async () => {
    if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 })
  }).toPass()
  await page.locator("[cmdk-input]").fill(query)
  await page.getByTestId("affiliate-payee-address-option").filter({ hasText: optionText }).first().click()
}

export async function fillAffiliateRegisterForm(page: Page, account: RegisterAccount, options: RegisterOptions = {}) {
  await page.getByTestId("affiliate-register-email").fill(account.email)
  await page.getByTestId("affiliate-register-password").fill(account.password)
  await page.getByTestId("affiliate-register-code").fill(account.code)
  await fillPayeeRegisterFields(page, `contact-${account.email}`, options)
}

/**
 * KYC-6b1 (spec 13 AC-444): ช่องผู้รับเงินชุดเดียวกันของหน้าสมัครและสมัครด้วย LINE (`PayeeRegisterSections`) — ไม่รวมช่องบัญชีเข้าใช้งาน/รหัสแนะนำ
 * `contactEmail` = อีเมลติดต่อ (ไม่มีค่าเริ่มต้นในฟอร์ม — Q-KYC-10)
 */
export async function fillPayeeRegisterFields(page: Page, contactEmail: string, options: RegisterOptions = {}) {
  await page.getByTestId("affiliate-payee-first-name").fill(options.firstName ?? "ทดสอบ")
  await page.getByTestId("affiliate-payee-last-name").fill(options.lastName ?? "สมัครใหม่")
  await page.getByTestId("affiliate-payee-tax-id").fill(randomTaxId())
  await page.getByTestId("affiliate-payee-address-line").fill("99/1 ซอยทดสอบ")
  if (options.manualAddress) {
    await page.getByTestId("affiliate-payee-address-manual").click()
    await page.getByTestId("affiliate-payee-subdistrict").fill("บ้านทดสอบ")
    await page.getByTestId("affiliate-payee-district").fill("เมืองทดสอบ")
    await page.getByTestId("affiliate-payee-province").fill("ตาก")
    await page.getByTestId("affiliate-payee-postal-code").fill("63000")
  } else {
    await pickAddress(page, "10200", "พระบรมมหาราชวัง")
    await expect(page.getByTestId("affiliate-payee-postal-code")).toHaveValue("10200")
  }
  await page.getByTestId("affiliate-payee-phone").fill("0812345678")
  await page.getByTestId("affiliate-payee-email").fill(contactEmail)
  await page.getByTestId("affiliate-payee-bank-account-name").fill("ทดสอบ สมัครใหม่")
  await chooseOption(page.getByTestId("affiliate-payee-bank-code"), options.bankCode ?? "TH_KKB")
  await page.getByTestId("affiliate-payee-bank-account-number").fill("1234567890")
  if (options.documents !== false) {
    for (const id of ["affiliate-payee-id-card-file", "affiliate-payee-bank-book-file"]) {
      await page.getByTestId(id).setInputFiles({ name: "doc.png", mimeType: "image/png", buffer: SYNTHETIC_PNG })
    }
  }
  if (options.acceptTerms !== false) await page.getByTestId("affiliate-payee-terms").click()
}
