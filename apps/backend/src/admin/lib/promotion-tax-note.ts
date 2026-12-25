import { t } from "../i18n/t"

export type PromotionTaxNote = "fixed" | "fixedShipping"

type PromotionLike = {
  application_method?: { type?: string | null; target_type?: string | null } | null
}

/**
 * CORE-N26 (spec 01 กฎข้อ 206b): ข้อความที่ widget ของ promotion แสดง — หน้า list ไม่มี data ของ widget (`undefined`) → แสดงเสมอ;
 * หน้า detail แสดงเมื่อเป็น fixed (กฎ 198 ตั้ง Tax inclusive ให้) และ fixed ค่าส่งแสดงข้อความของกฎ 205 แทน; percentage → null
 */
export const promotionTaxNote = (promotion: PromotionLike | undefined): PromotionTaxNote | null => {
  if (!promotion) {
    return "fixed"
  }
  const method = promotion.application_method
  if (method?.type !== "fixed") {
    return null
  }
  return method.target_type === "shipping_methods" ? "fixedShipping" : "fixed"
}

/** spec 10 กฎ 4d: แปลตอนเรียก (ห้ามเรียกตอนโหลด module) */
export const promotionTaxNoteMessage = (note: PromotionTaxNote) =>
  note === "fixed" ? t("ecom-common", "promotionTaxNote.fixed") : t("ecom-common", "promotionTaxNote.fixedShipping")
