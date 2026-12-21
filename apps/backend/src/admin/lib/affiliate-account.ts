import { t } from "../i18n/t"
import type { Affiliate } from "./affiliate"

// AF-12b (spec 05 กฎ 37b): action สถานะเดียวต่อแถวตามสถานะ affiliate — suspend ต้องยืนยันด้วย usePrompt
// ADM-8b: อยู่ใน ActionMenu ของแถว (menuitem หาด้วย label — spec 08 กฎ 10)
// spec 10 กฎ 4d (AI18N-4): label แปลตอนเรียก affiliateAction (ห้ามเรียก t ตอนโหลด module)
export type AffiliateAction = {
  label: string
  status: Affiliate["status"]
  confirm: boolean
}

const ACTIONS: Record<Affiliate["status"], Omit<AffiliateAction, "label"> & { label: () => string }> = {
  pending: { label: () => t("ecom-affiliate", "affiliates.actions.approve"), status: "active", confirm: false },
  active: { label: () => t("ecom-affiliate", "affiliates.actions.suspend"), status: "suspended", confirm: true },
  suspended: { label: () => t("ecom-affiliate", "affiliates.actions.reactivate"), status: "active", confirm: false },
}

export const affiliateAction = (status: Affiliate["status"]): AffiliateAction => {
  const { label, ...rest } = ACTIONS[status]
  return { label: label(), ...rest }
}
