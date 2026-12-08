import * as z from "zod/mini"

import { type AddressFormValues, addressSchema, requiredText } from "@lib/forms/address"
import { typeMismatchMessage } from "@lib/util/field-validation"

// SFUI-26f (spec 09 กฎ 94, 96–98, 103; ADR-043 D3): schema ของฟอร์มที่อยู่ใน checkout — ใช้ทั้ง zodResolver และ `setAddresses`
// key ของ error = name ใน FormData: `shipping_address.<ช่อง>`, `billing_address.<ช่อง>`, `email`
// - ไม่มี `shipping_address` (ฟอร์ม digital-only — EV-7c) หรือไม่ติ๊ก `same_as_billing` → ตรวจ `billing_address`
// - `same_as_billing`: client = boolean ของ Checkbox, server = "on" / ไม่มี key (กฎ 103)

export const EMAIL_LABEL = "อีเมล"
export const EMAIL_TITLE = "กรุณากรอกอีเมลให้ถูกต้อง"

/** `type="email"` แบบ browser: ตัดเฉพาะ white space หัวท้าย (zero-width ไม่ถูกตัด → ผิดรูปแบบ เหมือน browser) */
const email = requiredText(EMAIL_LABEL).check(
  z.refine((value) => z.regexes.html5Email.test(value.trim()), typeMismatchMessage(EMAIL_LABEL, EMAIL_TITLE))
)

// SFUI-30 (กฎ 114b): ที่อยู่ใบเสร็จของ cart ไม่บันทึกลงบัญชี → เบอร์ไม่บังคับ (ไม่ติ๊ก same_as_billing และ digital-only)
const cartBillingAddressSchema = z.extend(addressSchema, { phone: z.optional(z.string()) })

export const isSameAsBilling = (value: unknown) => value === true || value === "on"

export const checkoutAddressSchema = z
  .object({
    shipping_address: z.optional(addressSchema),
    same_as_billing: z.optional(z.union([z.boolean(), z.literal("on")])),
    // ตรวจใน superRefine ตามเงื่อนไขด้านบน (ไม่ติ๊กใช้ที่อยู่เดียวกัน/digital-only)
    billing_address: z.optional(z.custom<Partial<AddressFormValues>>()),
    email,
  })
  .check(
    z.superRefine((data, ctx) => {
      if (data.shipping_address && isSameAsBilling(data.same_as_billing)) return
      const billing = cartBillingAddressSchema.safeParse(data.billing_address ?? {})
      for (const issue of billing.error?.issues ?? []) {
        ctx.addIssue({ code: "custom", message: issue.message, path: ["billing_address", ...issue.path] })
      }
    })
  )

export type CheckoutAddressValues = z.input<typeof checkoutAddressSchema>

type SavedAddress = Partial<Record<keyof AddressFormValues, string | null>> | null | undefined

/** ค่าของช่องจากที่อยู่ใน cart/ที่บันทึกไว้ (null → "") — ไม่มีประเทศ (hidden ค่าคงที่ — SFUI-20b กฎ 70) */
export const addressValues = (address: SavedAddress): AddressFormValues => ({
  first_name: address?.first_name || "",
  last_name: address?.last_name || "",
  company: address?.company || "",
  address_1: address?.address_1 || "",
  address_2: address?.address_2 || "",
  city: address?.city || "",
  province: address?.province || "",
  postal_code: address?.postal_code || "",
  phone: address?.phone || "",
})
