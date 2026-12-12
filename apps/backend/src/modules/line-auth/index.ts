import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import LineAuthProviderService from "./service"

// ลงทะเบียนใน Auth module ผ่าน src/lib/auth-providers.ts เมื่อตั้ง LINE_CHANNEL_ID (LINE-2, spec 11 กฎ 1)
export default ModuleProvider(Modules.AUTH, {
  services: [LineAuthProviderService],
})
