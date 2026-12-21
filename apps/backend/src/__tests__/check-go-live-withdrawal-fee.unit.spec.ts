import type { MedusaContainer } from "@medusajs/framework/types"
import { goLiveFailures } from "../scripts/check-go-live"

// spec 12 กฎ 20, 22 (XP-3b): เปิด Xendit (ตั้ง XENDIT_SECRET_KEY) แต่ยังไม่ตั้งค่าธรรมเนียมถอน → check:go-live FAIL
function fakeContainer(settings: Record<string, unknown>[]) {
  const graph = jest.fn(async ({ entity }: { entity: string }) => ({
    data: entity === "affiliate_setting" ? settings : [],
  }))
  const services: Record<string, unknown> = {
    query: { graph },
    logger: { warn: jest.fn() },
    __pg_connection__: { raw: async () => ({ rows: [{ datctype: "en_US.utf8" }] }) },
  }
  return { container: { resolve: (key: string) => services[key] } as unknown as MedusaContainer, graph }
}

const ENV = {
  NODE_ENV: "production",
  STRIPE_API_KEY: "sk_live_from_env",
  XENDIT_SECRET_KEY: "xnd_production_from_env",
  XENDIT_WEBHOOK_TOKEN: "token-from-env",
}
const feeFailures = (failures: string[]) => failures.filter((f) => f.includes("ค่าธรรมเนียมถอน"))

describe("check:go-live ค่าธรรมเนียมถอน (กฎ 22)", () => {
  it("เปิด Xendit + ไม่มีแถว affiliate_setting → FAIL", async () => {
    const { container } = fakeContainer([])
    expect(feeFailures(await goLiveFailures(container, ENV))).toHaveLength(1)
  })

  it("เปิด Xendit + withdrawal_fee = null → FAIL", async () => {
    const { container } = fakeContainer([{ scope: "global", withdrawal_fee: null, raw_withdrawal_fee: null }])
    expect(feeFailures(await goLiveFailures(container, ENV))).toHaveLength(1)
  })

  it("เปิด Xendit + ค่านอกช่วง (900) → FAIL", async () => {
    const { container } = fakeContainer([
      { scope: "global", withdrawal_fee: 900, raw_withdrawal_fee: { value: "900", precision: 20 } },
    ])
    expect(feeFailures(await goLiveFailures(container, ENV))).toHaveLength(1)
  })

  it("เปิด Xendit + ตั้งค่า 15 → ไม่มี FAIL ของค่าธรรมเนียม", async () => {
    const { container, graph } = fakeContainer([
      { scope: "global", withdrawal_fee: 15, raw_withdrawal_fee: { value: "15", precision: 20 } },
    ])
    expect(feeFailures(await goLiveFailures(container, ENV))).toEqual([])
    expect(graph).toHaveBeenCalledWith(
      expect.objectContaining({ entity: "affiliate_setting", filters: { scope: "global" } })
    )
  })

  // XP-N19 (กฎ 43g): ยังอ่านแถว affiliate_setting เสมอ (ตรวจอัตราหักภาษีทุกกรณี) แต่ไม่ตรวจค่าธรรมเนียมเมื่อไม่ตั้ง key
  it("ไม่ตั้ง XENDIT_SECRET_KEY (ทาง manual) → ไม่ตรวจค่าธรรมเนียม", async () => {
    const { container } = fakeContainer([])
    expect(feeFailures(await goLiveFailures(container, { ...ENV, XENDIT_SECRET_KEY: "" }))).toEqual([])
  })

  it("ข้อความ FAIL ไม่มีคำว่า XENDIT ตัวใหญ่ (ไม่ปนกับข้อ env ของ XP-1)", async () => {
    const { container } = fakeContainer([])
    const [failure] = feeFailures(await goLiveFailures(container, ENV))
    expect(failure).not.toContain("XENDIT")
    expect(failure).toContain("/admin/affiliate/settings")
  })
})
