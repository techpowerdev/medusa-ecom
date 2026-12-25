import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import winston from "winston"
import { GROUP_BUY_MODULE } from "../../src/modules/group_buy"
import type GroupBuyModuleService from "../../src/modules/group_buy/service"
import groupBuyUnreachableTarget from "../../src/migration-scripts/group-buy-unreachable-target"

jest.setTimeout(120 * 1000)

/** ดักที่ transport ของ winston (ทุก log ผ่านทั้ง in-band และ jest worker — แบบ line-email-request.spec.ts) */
const captureLogs = async (run: () => Promise<void>) => {
  const logged: string[] = []
  const spies: jest.SpyInstance[] = []
  for (const Transport of [winston.transports.Console, winston.transports.Stream]) {
    const original = Transport.prototype.log!
    spies.push(
      jest.spyOn(Transport.prototype, "log").mockImplementation(function (this: unknown, info: any, next: () => void) {
        logged.push(String(info?.[Symbol.for("message")] ?? JSON.stringify(info)))
        return original.call(this, info, next)
      })
    )
  }
  try {
    await run()
  } finally {
    spies.forEach((s) => s.mockRestore())
  }
  return logged
}

// GB-N18 (spec 04 กฎข้อ 71d, AC-612): migration script รายงานแคมเปญ draft/active เดิมที่ไม่มีทางครบเป้า — ไม่แก้ข้อมูล
medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    const service = () => getContainer().resolve<GroupBuyModuleService>(GROUP_BUY_MODULE)
    const base = { group_mode: "pool" as const, pay_within_hours: 24 }

    it("ขัด 2 (draft, active) + ไม่ขัด 1 + ended ขัด 1 → warn ครบ 2 id พร้อม fields ไม่มี ended; แถวไม่เปลี่ยน; รันซ้ำได้ผลเดิม", async () => {
      // สร้างผ่าน service ตรง (ข้อมูลก่อน GB-N18 — validator/workflow ไม่ได้ตรวจ)
      const [draft, active, fine, ended] = await service().createGroupBuyCampaigns([
        { ...base, name: "GBN18 draft", target_type: "people", target_value: 6, max_people_per_group: 5 },
        { ...base, name: "GBN18 active", target_type: "orders", target_value: 10, max_total_orders: 5, status: "active" },
        { ...base, name: "GBN18 fine", target_type: "people", target_value: 5, max_people_per_group: 5, status: "active" },
        { ...base, name: "GBN18 ended", target_type: "people", target_value: 9, max_people_per_group: 2, status: "ended" },
      ])
      const snapshot = async () =>
        JSON.stringify(
          (await service().listGroupBuyCampaigns({}, { order: { name: "ASC" } })).map((c) => ({
            ...c,
            updated_at: new Date(c.updated_at).toISOString(),
          }))
        )
      const before = await snapshot()

      const runs: string[][] = []
      for (let i = 0; i < 2; i++) {
        const logged = await captureLogs(() => groupBuyUnreachableTarget({ container: getContainer() }))
        // ตัด prefix (เวลา/level) ของ formatter ออกก่อนเทียบรอบที่สอง
        runs.push(logged.filter((l) => l.includes("GB_CAMPAIGN_TARGET_UNREACHABLE")).map((l) => l.slice(l.indexOf("Group buy campaign"))))
        expect(await snapshot()).toEqual(before)

        const all = logged.join("\n")
        const draftLine = logged.filter((l) => l.includes(draft.id))
        const activeLine = logged.filter((l) => l.includes(active.id))
        expect(draftLine).toHaveLength(1)
        expect(draftLine[0]).toMatch(/warn/i)
        expect(draftLine[0]).toContain("GBN18 draft")
        expect(draftLine[0]).toContain("(draft)")
        expect(draftLine[0]).toContain("max_people_per_group=5")
        expect(activeLine).toHaveLength(1)
        expect(activeLine[0]).toMatch(/warn/i)
        expect(activeLine[0]).toContain("(active)")
        expect(activeLine[0]).toContain("max_total_orders=5")
        expect(all).not.toContain(fine.id)
        expect(all).not.toContain(ended.id)
        expect(logged.some((l) => /warn/i.test(l) && l.includes("2 group buy campaign(s)"))).toBe(true)
      }
      expect(runs[1]).toEqual(runs[0])
    })

    it("ไม่มีแคมเปญที่ขัด → ไม่มี warn", async () => {
      await service().createGroupBuyCampaigns([
        { ...base, name: "GBN18 ok", target_type: "orders", target_value: 3, max_total_orders: 3 },
      ])
      const logged = await captureLogs(() => groupBuyUnreachableTarget({ container: getContainer() }))
      expect(logged.filter((l) => l.includes("GB_CAMPAIGN_TARGET_UNREACHABLE") || /group buy campaign\(s\)/.test(l))).toEqual([])
    })
  },
})
