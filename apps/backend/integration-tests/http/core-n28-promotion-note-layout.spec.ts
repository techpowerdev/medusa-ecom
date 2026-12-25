import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import type { ISettingsModuleService } from "@medusajs/framework/types"
import winston from "winston"
import promotionTaxInclusiveNoteLayout from "../../src/migration-scripts/promotion-tax-inclusive-note-layout"

jest.setTimeout(120 * 1000)

// CORE-N28 (spec 01 กฎข้อ 208, AC-588): migration script ตั้ง system default layout ของ zone promotion ให้ widget VAT ขึ้นบนสุด
// โดยไม่เขียนทับ layout ที่มีอยู่ — ใช้ Settings module จริง
const KEY = "widget:promotion-tax-inclusive-note"
const ZONES = ["promotion.list", "promotion.details"] as const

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

medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    const settings = () => getContainer().resolve<ISettingsModuleService>(Modules.SETTINGS)
    const widgetsOf = async (zone: string) =>
      (await settings().getSystemDefaultLayoutConfiguration(zone))?.configuration?.widgets
    const run = () => promotionTaxInclusiveNoteLayout({ container: getContainer() })

    describe("AC-588: migration script promotion-tax-inclusive-note-layout (กฎข้อ 208)", () => {
      it("ไม่มี default layout → ทั้ง promotion.list และ promotion.details ได้ widget VAT { order: -1 }", async () => {
        for (const zone of ZONES) {
          expect(await widgetsOf(zone)).toBeUndefined()
        }
        await run()
        for (const zone of ZONES) {
          expect(await widgetsOf(zone)).toEqual({ [KEY]: { order: -1 } })
        }
      })

      it("default layout ที่มี entry อื่น → entry เดิมคงอยู่ครบ และเพิ่ม widget VAT", async () => {
        await settings().setSystemDefaultLayoutConfiguration("promotion.details", {
          widgets: { "core:PromotionGeneralSection": { order: 2 }, "widget:x": { hidden: true } },
        })
        await run()
        expect(await widgetsOf("promotion.details")).toEqual({
          "core:PromotionGeneralSection": { order: 2 },
          "widget:x": { hidden: true },
          [KEY]: { order: -1 },
        })
      })

      it("zone ที่กำหนด widget VAT ไว้แล้ว ({ hidden: true }) → ไม่ทับ ส่วน zone ที่ยังไม่มีถูกตั้ง", async () => {
        await settings().setSystemDefaultLayoutConfiguration("promotion.list", { widgets: { [KEY]: { hidden: true } } })
        const logged = await captureLogs(run)
        expect(await widgetsOf("promotion.list")).toEqual({ [KEY]: { hidden: true } })
        expect(await widgetsOf("promotion.details")).toEqual({ [KEY]: { order: -1 } })
        // log info เฉพาะ zone ที่ตั้งจริง
        const placed = logged.filter((l) => l.includes("promotion-tax-inclusive-note"))
        expect(placed).toHaveLength(1)
        expect(placed[0]).toMatch(/info/i)
        expect(placed[0]).toContain("promotion.details")
        expect(placed[0]).not.toContain("promotion.list")
      })

      it("รันซ้ำ → configuration ไม่เปลี่ยน และไม่มี log info ครั้งที่สอง", async () => {
        const first = await captureLogs(run)
        expect(first.filter((l) => l.includes("promotion-tax-inclusive-note"))).toHaveLength(2)
        const before = await Promise.all(ZONES.map(widgetsOf))
        const second = await captureLogs(run)
        expect(await Promise.all(ZONES.map(widgetsOf))).toEqual(before)
        expect(second.filter((l) => l.includes("promotion-tax-inclusive-note"))).toHaveLength(0)
      })
    })
  },
})
