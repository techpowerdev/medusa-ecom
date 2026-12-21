import type { MedusaContainer } from "@medusajs/framework/types"
import { goLiveFailures } from "../scripts/check-go-live"

// spec 12 กฎ 43g (XP-N19, AC-439): ยังไม่ตั้งอัตราหักภาษี ณ ที่จ่าย → check:go-live FAIL ทุกกรณี (ทาง manual ก็ใช้)
function fakeContainer(settings: Record<string, unknown>[]) {
  const services: Record<string, unknown> = {
    query: { graph: async ({ entity }: { entity: string }) => ({ data: entity === "affiliate_setting" ? settings : [] }) },
    logger: { warn: jest.fn() },
    __pg_connection__: { raw: async () => ({ rows: [{ datctype: "en_US.utf8" }] }) },
  }
  return { resolve: (key: string) => services[key] } as unknown as MedusaContainer
}

const ENV = { NODE_ENV: "production", STRIPE_API_KEY: "sk_live_from_env", S3_BUCKET: "shop-assets" }
const whtFailures = (failures: string[]) => failures.filter((f) => f.includes("withdrawal_wht_rate"))

describe("check:go-live อัตราหักภาษี ณ ที่จ่าย (กฎ 43g)", () => {
  it("ไม่ตั้ง XENDIT_SECRET_KEY (ทาง manual) + ไม่มีแถว affiliate_setting → FAIL ข้อความมีชื่อค่าตั้งและหน้า admin", async () => {
    const [failure, ...rest] = whtFailures(await goLiveFailures(fakeContainer([]), ENV))
    expect(rest).toEqual([])
    expect(failure).toContain("withdrawal_wht_rate")
    expect(failure).toContain("/admin/affiliate/settings")
    // ไม่ปนกับข้อค่าธรรมเนียมถอน/ข้อ env ของ Xendit
    expect(failure).not.toContain("ค่าธรรมเนียมถอน")
    expect(failure).not.toContain("XENDIT")
  })

  it("withdrawal_wht_rate = null → FAIL", async () => {
    const container = fakeContainer([{ withdrawal_wht_rate: null, raw_withdrawal_wht_rate: null }])
    expect(whtFailures(await goLiveFailures(container, ENV))).toHaveLength(1)
  })

  it("ค่านอกช่วง (40 — แก้ DB ตรง) → FAIL", async () => {
    const container = fakeContainer([{ withdrawal_wht_rate: 40, raw_withdrawal_wht_rate: { value: "40", precision: 20 } }])
    expect(whtFailures(await goLiveFailures(container, ENV))).toHaveLength(1)
  })

  it.each(["0", "3"])("ตั้ง %j แล้ว → ไม่มี FAIL ใดเลย", async (value) => {
    const container = fakeContainer([{ withdrawal_wht_rate: value, raw_withdrawal_wht_rate: { value, precision: 20 } }])
    expect(await goLiveFailures(container, ENV)).toEqual([])
  })
})
