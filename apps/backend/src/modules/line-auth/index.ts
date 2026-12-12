import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import LineAuthProviderService from "./service"

// LINE-1: ลงทะเบียนใน medusa-config.ts เป็นงานของ LINE-2 (spec 11 กฎ 1)
export default ModuleProvider(Modules.AUTH, {
  services: [LineAuthProviderService],
})
