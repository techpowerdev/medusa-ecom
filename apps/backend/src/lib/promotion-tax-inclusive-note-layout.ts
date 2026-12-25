// CORE-N28 (spec 01 กฎข้อ 208): LayoutComposer ของหน้า list (`promotion.list`) และ detail (`promotion.details`) ของ promotion
export const PROMOTION_TAX_NOTE_LAYOUT_ZONES = ["promotion.list", "promotion.details"] as const
// `widget:` + `id` ใน defineWidgetConfig ของ src/admin/widgets/promotion-tax-inclusive-note.tsx
export const PROMOTION_TAX_NOTE_WIDGET_LAYOUT_KEY = "widget:promotion-tax-inclusive-note"
