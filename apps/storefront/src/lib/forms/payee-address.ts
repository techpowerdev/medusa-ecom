import * as z from "zod/mini"

import { patternMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"

// KYC-6a (spec 13 กฎ 4, 15f, 24; ADR-043 D3): schema ของชุดที่อยู่ — ใช้ทั้ง zodResolver (client) และ `safeParse` ของ server action
// (FormData: `manual` เป็น "true"/"false") · โหมดเลือกจากรายการ: error เดียวที่ `subdistrict` (component แสดงใต้ช่องค้นหา
// `affiliate-payee-address-error`; อยู่ที่ช่องจริงเพื่อให้ RHF ตรวจซ้ำและล้างเมื่อเลือกใหม่) · โหมดกรอกเอง: error ทีละช่อง ·
// server ตรวจชุดกับ dataset อีกครั้ง (กฎ 4) — `AFFILIATE_PAYEE_ADDRESS_INVALID` ให้ผู้ใช้ map ไปที่ `address.subdistrict`

export const PAYEE_ADDRESS_AREA_ERROR = "กรุณาค้นหาและเลือกตำบล/แขวงจากรายการ"

export type PayeeAddressInput = {
  address_line: string
  subdistrict: string
  district: string
  province: string
  postal_code: string
  manual: boolean | "true" | "false"
}

export const EMPTY_PAYEE_ADDRESS: PayeeAddressInput = {
  address_line: "",
  subdistrict: "",
  district: "",
  province: "",
  postal_code: "",
  manual: false,
}

const AREA_FIELDS = [
  ["subdistrict", "ตำบล/แขวง"],
  ["district", "อำเภอ/เขต"],
  ["province", "จังหวัด"],
] as const

const POSTAL_CODE = /^\d{5}$/
const clean = (v: string) => v.normalize("NFC").trim()
const codePoints = (v: string) => [...v].length
const tooLongMessage = (label: string, max: number) => `${label}ยาวได้ไม่เกิน ${max} ตัวอักษร`

const shape = z.object({
  address_line: z.string(),
  subdistrict: z.string(),
  district: z.string(),
  province: z.string(),
  postal_code: z.string(),
  manual: z.optional(z.union([z.boolean(), z.enum(["true", "false"])])),
})

type Shape = z.output<typeof shape>

const isManual = (v: Shape["manual"]) => v === true || v === "true"

export const payeeAddressSchema = z.pipe(
  shape.check(
    z.superRefine((v, ctx) => {
      const line = clean(v.address_line)
      if (line === "") ctx.addIssue({ code: "custom", path: ["address_line"], message: valueMissingMessage("ที่อยู่") })
      else if (codePoints(line) > 255)
        ctx.addIssue({ code: "custom", path: ["address_line"], message: tooLongMessage("ที่อยู่", 255) })

      if (!isManual(v.manual)) {
        const incomplete = AREA_FIELDS.some(([key]) => clean(v[key]) === "") || !POSTAL_CODE.test(v.postal_code)
        if (incomplete) ctx.addIssue({ code: "custom", path: ["subdistrict"], message: PAYEE_ADDRESS_AREA_ERROR })
        return
      }
      for (const [key, label] of AREA_FIELDS) {
        const value = clean(v[key])
        if (value === "") ctx.addIssue({ code: "custom", path: [key], message: valueMissingMessage(label) })
        else if (codePoints(value) > 100) ctx.addIssue({ code: "custom", path: [key], message: tooLongMessage(label, 100) })
      }
      const postal = v.postal_code.trim()
      if (postal === "")
        ctx.addIssue({ code: "custom", path: ["postal_code"], message: valueMissingMessage("รหัสไปรษณีย์") })
      else if (!POSTAL_CODE.test(postal))
        ctx.addIssue({
          code: "custom",
          path: ["postal_code"],
          message: patternMismatchMessage("รหัสไปรษณีย์", "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"),
        })
    })
  ),
  z.transform((v: Shape) => ({
    address_line: clean(v.address_line),
    subdistrict: clean(v.subdistrict),
    district: clean(v.district),
    province: clean(v.province),
    postal_code: v.postal_code.trim(),
    manual: isManual(v.manual),
  }))
)

export type PayeeAddressValues = z.output<typeof payeeAddressSchema>
