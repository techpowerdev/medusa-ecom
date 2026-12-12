import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import LineEmailOtpProviderService from "./service"

// ลงทะเบียนใน options.verification.providers ของ Auth module ผ่าน src/lib/auth-providers.ts เมื่อตั้ง LINE_CHANNEL_ID (LINE-3a, spec 11 กฎ 7c)
export default ModuleProvider(Modules.AUTH, {
  services: [LineEmailOtpProviderService],
})
