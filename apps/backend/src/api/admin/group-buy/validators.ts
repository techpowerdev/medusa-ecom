import { z } from "@medusajs/framework/zod"
import { createFindParams, createSelectParams } from "@medusajs/medusa/api/utils/validators"
import {
  AdminCreateApplicationMethod,
  AdminCreatePromotionRule,
} from "@medusajs/medusa/api/admin/promotions/validators"
import { SINGLE_PRODUCT_MESSAGE, singleProductIdOf } from "../../../modules/group_buy/utils/single-product"
import { INT4_MAX } from "../../../lib/int4"
import { isoDateTime } from "../../../lib/iso-datetime"
import { isMaxUnitsWithinMaxQuantity, MAX_UNITS_MESSAGE } from "../../../modules/group_buy/utils/max-units"
import { targetUnreachableMessages } from "../../../modules/group_buy/utils/target-reachable-error"

// GB-17 (กฎข้อ 40): ทุก field ที่ใช้ตัวนี้ลง column integer (int4)
const positiveInt = z.number().int().positive().max(INT4_MAX)

const configFields = {
  name: z.string().trim().min(1),
  target_type: z.enum(["orders", "units", "people"]),
  target_value: positiveInt,
  max_total_orders: positiveInt.nullish(),
  max_units_per_person: positiveInt.nullish(),
  max_people_per_group: positiveInt.nullish(),
  group_mode: z.enum(["pool", "team", "both"]),
  team_duration_hours: positiveInt.nullish(),
  pay_within_hours: positiveInt.optional(),
}

// ส่วนลด/scope ใช้ validator ของ Medusa promotion (ADR-011) — จำกัดเป็นส่วนลดระดับสินค้า (target_type items)
export const AdminCreateGroupBuyCampaign = z
  .object({
    ...configFields,
    // GB-N8 (กฎข้อ 61): ISO มี offset เท่านั้น; starts_at null/ไม่ส่ง = เริ่มทันทีเมื่อ active (กฎข้อ 10), ends_at บังคับ
    starts_at: isoDateTime.nullish(),
    ends_at: isoDateTime,
    application_method: AdminCreateApplicationMethod.refine((m) => m.target_type === "items", {
      message: "application_method.target_type must be items",
      path: ["target_type"],
    })
      // spec 04 กฎข้อ 30a: 1 แคมเปญ = 1 สินค้า (items.product.id in [ค่าเดียว])
      .refine((m) => singleProductIdOf(m.target_rules) !== null, {
        message: SINGLE_PRODUCT_MESSAGE,
        path: ["target_rules"],
      }),
    rules: z.array(AdminCreatePromotionRule).optional(),
    // spec 04 กฎข้อ 12 (ADR-011 หมายเหตุ): ราคา THB รวม VAT — ต้นแบบลดยอดที่ลูกค้าจ่ายตามตัวเลขที่ admin กรอก
    is_tax_inclusive: z.boolean().default(true),
    // spec 04 กฎข้อ 33a: key เดิม → แคมเปญเดิม (ฟอร์ม admin สร้างต่อการเปิดฟอร์ม)
    idempotency_key: z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,128}$/, "idempotency_key must be 8-128 characters of A-Z, a-z, 0-9, _ or -")
      .optional(),
  })
  .strict()
  // GB-N9 (กฎข้อ 62): refine รันแม้ช่องวันเวลาไม่ผ่าน format (issue แบบ continue — ค่ายังเป็น string ดิบ)
  // → เทียบเฉพาะเมื่อเป็น Date ทั้งคู่ ให้ issue รูปแบบของช่องนั้นเป็นตัวบอก; starts_at null/ไม่ส่ง = ไม่เทียบ
  .refine((c) => !(c.starts_at instanceof Date && c.ends_at instanceof Date) || c.starts_at < c.ends_at, {
    message: "ends_at must be after starts_at",
    path: ["ends_at"],
  })
  // spec 04 กฎข้อ 46: update ตรวจกฎเดียวกันใน updateGroupBuyCampaignStep (อ่าน max_quantity จากต้นแบบ)
  .refine((c) => isMaxUnitsWithinMaxQuantity(c.max_units_per_person, c.application_method.max_quantity), {
    message: MAX_UNITS_MESSAGE,
    path: ["max_units_per_person"],
  })
  // GB-N18 (กฎข้อ 71b): ค่าที่ไม่มีทางครบเป้า — issue ต่อรายการ; update ตรวจใน updateGroupBuyCampaignStep (รวมค่าเดิม)
  .superRefine((c, ctx) => {
    for (const message of targetUnreachableMessages(c)) {
      ctx.addIssue({ code: "custom", message, path: ["target_value"] })
    }
  })
export type AdminCreateGroupBuyCampaign = z.infer<typeof AdminCreateGroupBuyCampaign>

// สถานะเปลี่ยนผ่าน .../status เท่านั้น; ส่วนลด/scope/ช่วงเวลาแก้ที่ Medusa promotion/campaign
export const AdminUpdateGroupBuyCampaign = z.object(configFields).partial().strict()
export type AdminUpdateGroupBuyCampaign = z.infer<typeof AdminUpdateGroupBuyCampaign>

export const AdminSetGroupBuyCampaignStatus = z
  .object({ status: z.enum(["active", "ended"]) })
  .strict()
export type AdminSetGroupBuyCampaignStatus = z.infer<typeof AdminSetGroupBuyCampaignStatus>

export const AdminListGroupBuyCampaigns = createFindParams({
  limit: 50,
  order: "-created_at",
}).extend({
  status: z.enum(["draft", "active", "ended"]).optional(),
})

export const AdminGetGroupBuyCampaignParams = createSelectParams()

// ไม่รับ kind จาก body — admin route สร้าง pool เสมอ (spec 04: "pool สร้างได้จาก admin เท่านั้น" บังคับที่ route)
export const AdminCreateGroupBuyGroup = z
  .object({ name: z.string().trim().min(1).nullish() })
  .strict()
export type AdminCreateGroupBuyGroup = z.infer<typeof AdminCreateGroupBuyGroup>

export const AdminListGroupBuyGroups = createFindParams({
  limit: 50,
  order: "-created_at",
}).extend({
  status: z.enum(["open", "succeeded", "failed"]).optional(),
  kind: z.enum(["pool", "team"]).optional(),
})

export const AdminGetGroupBuyGroupParams = createSelectParams()

// GB-6c (spec 04 API): อ่านอย่างเดียว ไม่รับ fields/order — limit 1..100 ค่าเริ่มต้น 50, offset ≥ 0
export const AdminListGroupBuyMemberships = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})
