import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import {
  createApiKeysWorkflow,
  deleteReturnReasonsWorkflow,
  updateReturnReasonsWorkflow,
} from "@medusajs/medusa/core-flows"
import returnReasonsTh from "../../src/migration-scripts/return-reasons-th"
import { registerCustomer, storeHeadersFor } from "../helpers/customer"

jest.setTimeout(120 * 1000)

const EXPECTED_VALUES = ["changed_mind", "damaged", "not_as_described", "other", "wrong_item"]
const THAI = /[฀-๿]/

type Reason = { id: string; value: string; label: string }

// CORE-N23 (spec 01 กฎ 203, AC-574): migration script สร้าง return reason ไทย 5 รายการ idempotent ตาม value
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let storeHeaders: { headers: Record<string, string> }

    const listReasons = async (): Promise<Reason[]> => {
      try {
        const { data } = await api.get("/store/return-reasons", storeHeaders)
        return data.return_reasons
      } catch (e: any) {
        throw new Error(`${e?.response?.status} ${JSON.stringify(e?.response?.data)}`)
      }
    }
    const runScript = () => returnReasonsTh({ container: getContainer() })

    beforeEach(async () => {
      const container = getContainer()
      const { result } = await createApiKeysWorkflow(container).run({
        input: { api_keys: [{ title: "core-n23", type: "publishable", created_by: "" }] },
      })
      const publishableKey = result[0].token
      const { token } = await registerCustomer(
        api,
        publishableKey,
        "core-n23@example.com",
        "core-n23-password"
      )
      storeHeaders = storeHeadersFor(publishableKey, token)
    })

    it("creates the 5 Thai return reasons and is idempotent by value", async () => {
      expect(await listReasons()).toHaveLength(0)

      await runScript()
      const reasons = await listReasons()
      expect(reasons.map((r) => r.value).sort()).toEqual(EXPECTED_VALUES)
      for (const r of reasons) {
        expect(r.label).toMatch(THAI)
      }

      await runScript()
      expect(await listReasons()).toHaveLength(5)
    })

    it("recreates only missing values and keeps labels edited by the store", async () => {
      await runScript()
      const before = await listReasons()
      const changedMind = before.find((r) => r.value === "changed_mind")!
      const damaged = before.find((r) => r.value === "damaged")!

      await deleteReturnReasonsWorkflow(getContainer()).run({ input: { ids: [changedMind.id] } })
      await updateReturnReasonsWorkflow(getContainer()).run({
        input: { selector: { id: damaged.id }, update: { label: "ชำรุด (ร้านแก้)" } },
      })
      expect(await listReasons()).toHaveLength(4)

      await runScript()
      const after = await listReasons()
      expect(after.map((r) => r.value).sort()).toEqual(EXPECTED_VALUES)
      expect(after.filter((r) => r.value === "changed_mind")).toHaveLength(1)
      expect(after.find((r) => r.value === "changed_mind")!.id).not.toBe(changedMind.id)
      expect(after.find((r) => r.value === "damaged")).toMatchObject({
        id: damaged.id,
        label: "ชำรุด (ร้านแก้)",
      })
    })
  },
})
