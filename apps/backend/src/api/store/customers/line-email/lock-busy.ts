import { MedusaError } from "@medusajs/framework/utils"
import { LINE_LINK_BUSY } from "../../../../modules/line-auth/errors"
import { LOCK_FAILURE } from "../../../line-link"

// รอ lock `auth-link:*`/`line-email:*` หมดเวลา → LINE_LINK_BUSY (ลองใหม่ได้) ไม่ใช่ 500 — ใช้ร่วม request/confirm (LINE-3b/3c)
export async function withLineEmailLockBusy<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (LOCK_FAILURE.test((error as Error)?.message ?? "")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "A request is in progress, please try again", LINE_LINK_BUSY)
    }
    throw error
  }
}
