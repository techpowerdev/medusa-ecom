import { Module } from "@medusajs/framework/utils"
import XenditPayoutModuleService from "./service"

// spec 12 (ADR-050 D1): ลงทะเบียนใน medusa-config.ts เมื่อตั้ง XENDIT_SECRET_KEY เท่านั้น (กฎ 19)
export const XENDIT_PAYOUT_MODULE = "xendit_payout"

export default Module(XENDIT_PAYOUT_MODULE, {
  service: XenditPayoutModuleService,
})
