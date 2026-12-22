import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { createAdminUser } from "../helpers/admin"
import { createVerifiedPayeeProfile } from "../helpers/affiliate-payee"
import { setAffiliateSettings } from "../helpers/affiliate-settings"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

const DAY = 24 * 60 * 60 * 1000
const PROGRAMS = "/admin/affiliate/programs"
const PAYOUTS = "/admin/affiliate/payouts"

type Program = { id: string; starts_at: string; ends_at: string; updated_at: string }
type Payout = { id: string; period_from: string; period_to: string }
type Res = { status: number; data: { program?: Program; payout?: Payout; type?: string } }

// axios error มี circular reference → คืนเฉพาะ status/body (CLAUDE.md)
const settle = (promise: Promise<Res>): Promise<Res> =>
  promise.catch((e: { response?: Res }) => {
    if (!e.response) {
      throw new Error(`no response: ${String((e as Error).message)}`)
    }
    return { status: e.response.status, data: e.response.data }
  })

// เวลาเดียวกันเขียนแบบ offset +07:00 (เวลาไทย)
const bangkok = (date: Date) => new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().replace("Z", "+07:00")

// AF-N7 (spec 05 กฎ 60, AC-405): ทุกค่าที่ไม่ใช่ string วันเวลา ISO ที่มี Z/offset แบบมี colon → 400 ก่อนเข้า workflow
const INVALID: [string, unknown][] = [
  ["null", null],
  ["0", 0],
  ["a number", 1734567890000],
  ["true", true],
  ['""', ""],
  ['"2026-12-19" (date only)', "2026-12-19"],
  ['"2026-12-19T10:00:00" (no offset)', "2026-12-19T10:00:00"],
  ['"2026-12-19T10:00:00+0700" (offset without colon)', "2026-12-19T10:00:00+0700"],
  ["{}", {}],
]

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    let headers: Record<string, string>
    let service: AffiliateModuleService

    beforeEach(async () => {
      const container = getContainer()
      service = container.resolve(AFFILIATE_MODULE)
      headers = (await createAdminUser(container, "afn7-admin@example.com")).headers
      // XP-N22 (spec 12 กฎ 43a, AC-439): ไม่ตั้งอัตราหักภาษี = ปิดการถอน/สร้าง payout manual — ตั้ง "0" (ค่าที่คาดเดิมไม่เปลี่ยน)
      await setAffiliateSettings(api, headers, { withdrawal_wht_rate: "0" })
    })

    const startsAt = () => new Date(Date.now() + DAY)
    const endsAt = () => new Date(Date.now() + 10 * DAY)
    const programBody = (dates: Record<string, unknown> = {}) => ({
      name: "AFN7",
      starts_at: startsAt().toISOString(),
      ends_at: endsAt().toISOString(),
      commission_value: 10,
      scope: { all: true },
      ...dates,
    })
    const createProgram = (dates: Record<string, unknown> = {}) =>
      settle(api.post(PROGRAMS, programBody(dates), { headers }))
    const updateProgram = (id: string, payload: Record<string, unknown>) =>
      settle(api.post(`${PROGRAMS}/${id}`, payload, { headers }))
    const listPrograms = async () => (await api.get(PROGRAMS, { headers })).data.programs as Program[]

    // affiliate ที่มีค่าคอม approved ก่อน period_to → สร้าง payout ได้ (กฎ 19)
    const payableAffiliate = async (code: string) => {
      const affiliate = await service.createAffiliates({ email: `${code}@example.com`, name: code, code, status: "active" })
      // created_at ไม่อยู่ใน type ของ create แต่ module เก็บให้ (แบบเดียวกับ affiliate-admin.spec.ts)
      const entry = {
        affiliate_id: affiliate.id,
        program_id: "affprog_1",
        order_id: `order_${code}`,
        line_item_id: `li_${code}`,
        amount: 100,
        currency: "thb",
        status: "approved" as const,
        created_at: new Date(Date.now() - 5 * DAY),
      }
      await service.createAffiliateCommissionEntries([entry])
      // spec 13 กฎ 25 (KYC-12a): ทาง manual ต้อง profile ครบ + verified
      await createVerifiedPayeeProfile(getContainer(), api, affiliate.id)
      return affiliate.id
    }
    const periodFrom = () => new Date(Date.now() - 30 * DAY)
    const periodTo = () => new Date(Date.now() - DAY)
    const createPayout = (affiliate_id: string, dates: Record<string, unknown> = {}) =>
      settle(
        api.post(
          PAYOUTS,
          { affiliate_id, period_from: periodFrom().toISOString(), period_to: periodTo().toISOString(), ...dates },
          { headers }
        )
      )
    const listPayouts = async () => (await api.get(PAYOUTS, { headers })).data.payouts as Payout[]

    describe("create program (AC-405 (1))", () => {
      it.each(INVALID)("starts_at %s → 400 and no program is created", async (_name, value) => {
        const res = await createProgram({ starts_at: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        expect(await listPrograms()).toHaveLength(0)
      })

      it.each(INVALID)("ends_at %s → 400 and no program is created", async (_name, value) => {
        const res = await createProgram({ ends_at: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        expect(await listPrograms()).toHaveLength(0)
      })

      it("accepts ISO with Z and the same instant with +07:00 and stores the same ms", async () => {
        const starts = startsAt()
        const ends = endsAt()
        const utc = await createProgram({ starts_at: starts.toISOString(), ends_at: ends.toISOString() })
        const local = await createProgram({ starts_at: bangkok(starts), ends_at: bangkok(ends) })
        expect([utc.status, local.status]).toEqual([200, 200])
        for (const res of [utc, local]) {
          const stored = await service.retrieveAffiliateProgram(res.data.program!.id, { select: ["id", "starts_at", "ends_at"] })
          expect(new Date(stored.starts_at).getTime()).toEqual(starts.getTime())
          expect(new Date(stored.ends_at).getTime()).toEqual(ends.getTime())
        }
      })

      it("still rejects ends_at <= starts_at (rule 10)", async () => {
        const starts = startsAt()
        const res = await createProgram({ starts_at: starts.toISOString(), ends_at: starts.toISOString() })
        expect(res.status).toEqual(400)
        expect(await listPrograms()).toHaveLength(0)
      })
    })

    describe("update program (AC-405 (2))", () => {
      const created = async () => {
        const res = await createProgram()
        expect(res.status).toEqual(200)
        return res.data.program!
      }
      const expectUnchanged = async (program: Program) => {
        const stored = await service.retrieveAffiliateProgram(program.id, {
          select: ["id", "starts_at", "ends_at", "updated_at"],
        })
        expect(new Date(stored.starts_at).toISOString()).toEqual(program.starts_at)
        expect(new Date(stored.ends_at).toISOString()).toEqual(program.ends_at)
        expect(new Date(stored.updated_at).toISOString()).toEqual(program.updated_at)
      }

      it.each(INVALID)("starts_at %s → 400 and the stored dates are unchanged", async (_name, value) => {
        const program = await created()
        const res = await updateProgram(program.id, { starts_at: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        await expectUnchanged(program)
      })

      it.each(INVALID)("ends_at %s → 400 and the stored dates are unchanged", async (_name, value) => {
        const program = await created()
        const res = await updateProgram(program.id, { ends_at: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        await expectUnchanged(program)
      })

      it("accepts ISO with Z and the same instant with +07:00", async () => {
        const program = await created()
        const starts = new Date(Date.now() + 2 * DAY)
        const utc = await updateProgram(program.id, { starts_at: starts.toISOString() })
        expect(utc.status).toEqual(200)
        expect(new Date(utc.data.program!.starts_at).getTime()).toEqual(starts.getTime())

        const ends = new Date(Date.now() + 20 * DAY)
        const local = await updateProgram(program.id, { ends_at: bangkok(ends) })
        expect(local.status).toEqual(200)
        const stored = await service.retrieveAffiliateProgram(program.id, { select: ["id", "starts_at", "ends_at"] })
        expect(new Date(stored.starts_at).getTime()).toEqual(starts.getTime())
        expect(new Date(stored.ends_at).getTime()).toEqual(ends.getTime())
      })

      it("an update without dates keeps the stored dates", async () => {
        const program = await created()
        const res = await updateProgram(program.id, { name: "renamed" })
        expect(res.status).toEqual(200)
        expect(res.data.program!.starts_at).toEqual(program.starts_at)
        expect(res.data.program!.ends_at).toEqual(program.ends_at)
      })
    })

    describe("create payout (AC-405 (3))", () => {
      it.each(INVALID)("period_from %s → 400 and no payout is created", async (_name, value) => {
        const affiliateId = await payableAffiliate("afn7from")
        const res = await createPayout(affiliateId, { period_from: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        expect(await listPayouts()).toHaveLength(0)
      })

      it.each(INVALID)("period_to %s → 400 and no payout is created", async (_name, value) => {
        const affiliateId = await payableAffiliate("afn7to")
        const res = await createPayout(affiliateId, { period_to: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        expect(await listPayouts()).toHaveLength(0)
      })

      it("accepts ISO with Z and the same instant with +07:00 and stores the same ms", async () => {
        const from = periodFrom()
        const to = periodTo()
        const utc = await createPayout(await payableAffiliate("afn7utc"), {
          period_from: from.toISOString(),
          period_to: to.toISOString(),
        })
        const local = await createPayout(await payableAffiliate("afn7bkk"), {
          period_from: bangkok(from),
          period_to: bangkok(to),
        })
        expect([utc.status, local.status]).toEqual([200, 200])
        for (const res of [utc, local]) {
          const stored = await service.retrieveAffiliatePayout(res.data.payout!.id, {
            select: ["id", "period_from", "period_to"],
          })
          expect(new Date(stored.period_from).getTime()).toEqual(from.getTime())
          expect(new Date(stored.period_to).getTime()).toEqual(to.getTime())
        }
      })

      it("still rejects period_to <= period_from", async () => {
        const affiliateId = await payableAffiliate("afn7order")
        const from = periodFrom()
        const res = await createPayout(affiliateId, { period_from: from.toISOString(), period_to: from.toISOString() })
        expect(res.status).toEqual(400)
        expect(await listPayouts()).toHaveLength(0)
      })
    })
  },
})
