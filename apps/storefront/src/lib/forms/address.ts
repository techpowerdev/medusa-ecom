import * as z from "zod/mini"

import { valueMissingMessage } from "@lib/util/field-validation"
import { trimInvisible } from "@lib/util/trim-invisible"

// SFUI-26d (spec 09 กฎ 94, 96–97; ADR-043 D3): schema ที่อยู่ตัวเดียว — ฟอร์มบัญชี (add/edit/ใบเสร็จของโปรไฟล์) ใช้ตรง ทั้ง client resolver และ server action;
// checkout ซ้อนใต้ prefix ของ name (`z.object({ shipping_address: addressSchema })` → key ของ fieldErrors = `shipping_address.<ช่อง>`)
// ช่องบังคับ = REQUIRED_ADDRESS_FIELDS (`lib/util/address-required.ts` — test ของ schema ยึดชุดนั้น) + phone (SFUI-30 กฎ 114a — ทุกที่อยู่ที่บันทึกในบัญชีต้องมีเบอร์);
// ช่องไม่บังคับไม่มีกฎ (กฎ 96c); billing ของ cart ใน checkout เบอร์ไม่บังคับ → `cartBillingAddressSchema` (`checkout-address.ts`)

/** label ของช่องที่อยู่ใน UI (ไม่มี *) — ข้อความ error ตามกฎ 97 */
export const ADDRESS_LABELS = {
  first_name: "ชื่อ",
  last_name: "นามสกุล",
  company: "บริษัท",
  address_1: "บ้านเลขที่ หมู่ ซอย ถนน",
  address_2: "ตำบล/แขวง",
  city: "เขต/อำเภอ",
  province: "จังหวัด",
  postal_code: "รหัสไปรษณีย์",
  phone: "เบอร์โทรศัพท์",
} as const

/** ช่องข้อความบังคับ: ไม่มี key หรือว่างหลังตัด white space/zero-width (CORE-58/63) → `กรุณากรอก<label>` */
export const requiredText = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.refine((value) => trimInvisible(value) !== "", valueMissingMessage(label)))

const optionalText = z.optional(z.string())

export const addressSchema = z.object({
  first_name: requiredText(ADDRESS_LABELS.first_name),
  last_name: requiredText(ADDRESS_LABELS.last_name),
  company: optionalText,
  address_1: requiredText(ADDRESS_LABELS.address_1),
  address_2: requiredText(ADDRESS_LABELS.address_2),
  city: requiredText(ADDRESS_LABELS.city),
  province: requiredText(ADDRESS_LABELS.province),
  postal_code: requiredText(ADDRESS_LABELS.postal_code),
  phone: requiredText(ADDRESS_LABELS.phone),
})

export type AddressFormValues = z.input<typeof addressSchema>
