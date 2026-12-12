import { Modules } from "@medusajs/framework/utils"
import type { IAuthModuleService } from "@medusajs/framework/types"
import { createStep, type StepExecutionContext, StepResponse } from "@medusajs/framework/workflows-sdk"

// spec 11 กฎ 10, 11 (LINE-5a/5b, LINE-F1): ตั้ง/ลบ key `<actor>_id` ใน app_metadata ของ auth identity
// updateAuthIdentities merge JSON เข้ากับค่าเดิม (repository ของ Medusa 2.23.1 `assign(..., { mergeObjectProperties: true })`)
// การส่ง object ที่ไม่มี key จึงไม่ลบ — ต้องส่ง key เป็น `undefined` (merge ตั้ง undefined แล้ว JSON ตัด key ทิ้งตอนบันทึก)
// เหตุที่ไม่ใช้ setAuthAppMetadataStep ของ Medusa: compensation ทำ `delete appMetadata[key]` แล้ว update ทั้งก้อน → merge คืน key เดิม (review #810)
type MetadataKeyChange = { id: string; key: string; oldValue: unknown }

const writeKey = (auth: IAuthModuleService, id: string, key: string, value: unknown) =>
  auth.updateAuthIdentities({ id, app_metadata: { [key]: value } })

// compensation ร่วม: คืนค่าเดิม (ค่าเดิมไม่มี = ลบ key)
const restoreKey = async (change: MetadataKeyChange | undefined, { container }: StepExecutionContext) => {
  if (!change) return
  await writeKey(container.resolve(Modules.AUTH), change.id, change.key, change.oldValue)
}

// ผู้เรียกตรวจใต้ lock แล้วว่า key ยังไม่ถูกตั้ง (validateLineLinkableStep)
export const setAuthAppMetadataKeyStep = createStep(
  "set-auth-app-metadata-key",
  async (input: { authIdentityId: string; actorType: string; value: string }, { container }) => {
    const auth = container.resolve(Modules.AUTH)
    const key = `${input.actorType}_id`
    const identity = await auth.retrieveAuthIdentity(input.authIdentityId)
    await writeKey(auth, identity.id, key, input.value)
    return new StepResponse(void 0, { id: identity.id, key, oldValue: identity.app_metadata?.[key] })
  },
  restoreKey
)

// setAuthAppMetadataStep({ value: null }) ของ Medusa เหลือ key ค่า null → link/สมัครครั้งต่อไป throw "already exists" จึงลบ key ออกจริง
export const removeAuthAppMetadataKeyStep = createStep(
  "remove-auth-app-metadata-key",
  async (input: { authIdentityId: string | null; actorType: string }, { container }) => {
    if (!input.authIdentityId) return new StepResponse(void 0)

    const auth = container.resolve(Modules.AUTH)
    const key = `${input.actorType}_id`
    const identity = await auth.retrieveAuthIdentity(input.authIdentityId)
    await writeKey(auth, identity.id, key, undefined)
    return new StepResponse(void 0, { id: identity.id, key, oldValue: identity.app_metadata?.[key] })
  },
  restoreKey
)
