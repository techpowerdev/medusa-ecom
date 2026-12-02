import * as z from "zod/mini"

// SFUI-26g (spec 09 กฎ 94 แถว 26g, 96): ฟอร์มโค้ดส่วนลด — ช่องไม่บังคับ ไม่มีกฎ (ค่าว่าง = ล้าง error แล้วจบ, CORE-40);
// error ของช่อง `code` มาจากผลของ applyPromotions เท่านั้น (fieldErrors.code ของ action ฝั่ง client)
// ข้อความของการใส่โค้ด (ย้ายจาก discount-code — ไฟล์นี้ไม่มี dependency ของ React/server จึงให้ e2e import ค่าคาดได้ — AC-267)
export const PROMOTION_NOT_APPLICABLE = "ใช้โค้ดนี้ไม่ได้ โค้ดอาจหมดอายุหรือไม่ตรงเงื่อนไขของตะกร้า"
export const PROMOTION_FAILED = "ใช้โค้ดส่วนลดนี้ไม่ได้ กรุณาตรวจสอบโค้ดอีกครั้ง"

export const discountSchema = z.object({ code: z.string() })

export type DiscountInput = z.input<typeof discountSchema>
