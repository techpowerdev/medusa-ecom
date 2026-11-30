import { MiddlewareRoute, validateAndTransformQuery } from "@medusajs/framework/http"
import { StoreGetFlashSaleAllocationsParams, StoreGetFlashSaleAllowanceParams } from "../../flash-sales/validators"

// route ของเราใต้ `/store/customers/me/*` — auth ของ customer มาจาก middleware `/store/customers/me*` ของ Medusa
export const storeCustomerMeMiddlewares: MiddlewareRoute[] = [
  // FS-20 (spec 03 กฎข้อ 25): ทดสอบ 401 ใน AC-27
  {
    method: ["GET"],
    matcher: "/store/customers/me/flash-sales/allowance",
    middlewares: [validateAndTransformQuery(StoreGetFlashSaleAllowanceParams, {})],
  },
  // FS-32 (spec 03 กฎข้อ 37): 401/400 ทดสอบใน AC-39
  {
    method: ["GET"],
    matcher: "/store/customers/me/flash-sales/allocations",
    middlewares: [validateAndTransformQuery(StoreGetFlashSaleAllocationsParams, {})],
  },
]
