import * as z from "zod/mini"

import { ADDRESS_LABELS, addressSchema, requiredText } from "./address"

// SFUI-26e (spec 09 กฎ 94, 96c): ที่อยู่ใบเสร็จของโปรไฟล์ — ช่องเดียวกับ addressSchema แต่เบอร์โทรบังคับ
// (`billing-phone-input` มี `required` ตั้งแต่รอบ 48); server action ร่วม (`addCustomerAddress`/`updateCustomerAddress`) ตรวจด้วย addressSchema ตามเดิม
export const billingAddressSchema = z.extend(addressSchema, {
  phone: requiredText(ADDRESS_LABELS.phone),
})

export type BillingAddressFormValues = z.input<typeof billingAddressSchema>
