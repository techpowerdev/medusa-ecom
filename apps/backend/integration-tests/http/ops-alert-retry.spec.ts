import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import type { FilterableNotificationProps, MedusaContainer } from "@medusajs/framework/types"
import { sendOpsAlert } from "../../src/lib/ops-alert"

jest.setTimeout(60 * 1000)

// OPS-45 (spec 07 กฎข้อ 28 แถว soft-delete, AC-65, ADR-039): Notification module 2.22.7 (#16951) retry แถว `failure`
// ด้วย id เดิม — sendOpsAlert จึงไม่ soft-delete แถวที่ล้มก่อนส่งใหม่ (ถ้ายัง soft-delete จะเหลือ 2 แถว: แถวที่ลบ + แถวใหม่)

const OPS_EMAIL = "ops@x.test"
const KEY = "ops-45-retry:ref_1"
const ALERT = {
  code: "REFUND_FAILED",
  template: "refund-failed",
  idempotency_key: KEY,
  resource_type: "payment",
  resource_id: "pay_1",
  data: { refund_id: "ref_1", payment_id: "pay_1" },
}

medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    describe("sendOpsAlert retries a failed notification in place (AC-65)", () => {
      afterEach(() => jest.restoreAllMocks())

      // idempotency_key เป็น column ของ notification แต่ FilterableNotificationProps ไม่ประกาศ
      const rowsOfKey = (container: MedusaContainer) =>
        container
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ idempotency_key: KEY } as unknown as FilterableNotificationProps, {
            select: ["id", "status", "deleted_at"],
            withDeleted: true,
          })

      it("provider fails once → the next call with the same key resends and leaves one success row with the same id", async () => {
        const container = getContainer()
        // ล้มที่ระดับ provider (ไม่ใช่ createNotifications) → Notification module เขียนแถว `failure` จริง
        const send = jest
          .spyOn((container.resolve(Modules.NOTIFICATION) as any).notificationProviderService_, "send")
          .mockRejectedValueOnce(new Error("resend down"))
        const env = { OPS_ALERT_EMAIL: OPS_EMAIL }

        await expect(sendOpsAlert(container, ALERT, env)).resolves.toBe("failed")
        const [failed] = await rowsOfKey(container)
        expect(failed).toEqual(expect.objectContaining({ status: "failure", deleted_at: null }))

        await expect(sendOpsAlert(container, ALERT, env)).resolves.toBe("sent")
        expect(send).toHaveBeenCalledTimes(2)

        const rows = await rowsOfKey(container)
        expect(rows).toHaveLength(1)
        expect(rows[0]).toEqual(expect.objectContaining({ id: failed.id, status: "success", deleted_at: null }))

        // success แล้ว → key เดิมเป็น duplicate ไม่ส่งอีก
        await expect(sendOpsAlert(container, ALERT, env)).resolves.toBe("duplicate")
        expect(send).toHaveBeenCalledTimes(2)

        // review #687 / spec 07 เช็กลิสต์ bump ข้อ 20 (OPS-47): ไม่ผ่านด่าน duplicate ของ sendOpsAlert — Notification module เอง
        // ยังข้ามแถว `success` ของ key เดิม (ไม่เรียก provider ซ้ำ ไม่สร้างแถวใหม่)
        await container.resolve(Modules.NOTIFICATION).createNotifications({
          to: OPS_EMAIL,
          channel: "email",
          template: ALERT.template,
          data: { code: ALERT.code, ...ALERT.data },
          idempotency_key: KEY,
          resource_type: ALERT.resource_type,
          resource_id: ALERT.resource_id,
        })
        expect(send).toHaveBeenCalledTimes(2)
        expect(await rowsOfKey(container)).toEqual([expect.objectContaining({ id: failed.id, status: "success" })])
      })
    })
  },
})
