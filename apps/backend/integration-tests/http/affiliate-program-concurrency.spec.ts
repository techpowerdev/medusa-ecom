import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { createAdminUser } from "../helpers/admin"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

const DAY = 24 * 60 * 60 * 1000
const PROGRAMS = "/admin/affiliate/programs"

type Res = { status: number; data: { program?: { id: string; name: string; updated_at: string; scope: unknown }; code?: string; type?: string } }

// axios error มี circular reference → คืนเฉพาะ status/body (CLAUDE.md)
const settle = (promise: Promise<Res>): Promise<Res> =>
  promise.catch((e: { response?: Res }) => {
    if (!e.response) {
      throw new Error(`no response: ${String((e as Error).message)}`)
    }
    return { status: e.response.status, data: e.response.data }
  })

// AF-N5 (spec 05 กฎ 57–58): optimistic concurrency ของการแก้โปรแกรม + scope ว่างถูกปฏิเสธ (AC-392, AC-393)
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
      headers = (await createAdminUser(container, "afn5-admin@example.com")).headers
    })

    const body = (scope: unknown) => ({
      name: "AFN5",
      starts_at: new Date(Date.now() + DAY).toISOString(),
      ends_at: new Date(Date.now() + 10 * DAY).toISOString(),
      commission_value: 10,
      scope,
    })
    const create = async (scope: unknown = { collection_ids: ["pcol_1"] }) => {
      const res = await settle(api.post(PROGRAMS, body(scope), { headers }))
      expect(res.status).toEqual(200)
      return res.data.program!
    }
    const update = (id: string, payload: Record<string, unknown>) =>
      settle(api.post(`${PROGRAMS}/${id}`, payload, { headers }))

    describe("optimistic concurrency (กฎ 57, AC-392)", () => {
      it("two updates sent with the same expected_updated_at → one 200 and one 409 AFFILIATE_PROGRAM_CHANGED", async () => {
        const program = await create()

        const results = await Promise.all([
          update(program.id, { name: "by-admin-a", expected_updated_at: program.updated_at }),
          update(program.id, { name: "by-admin-b", expected_updated_at: program.updated_at }),
        ])

        expect(results.map((r) => r.status).sort()).toEqual([200, 409])
        const won = results.find((r) => r.status === 200)!
        const lost = results.find((r) => r.status === 409)!
        expect(lost.data).toEqual(
          expect.objectContaining({ type: "conflict", code: "AFFILIATE_PROGRAM_CHANGED", message: expect.any(String) })
        )
        const stored = await service.retrieveAffiliateProgram(program.id, { select: ["id", "name"] })
        expect(stored.name).toEqual(won.data.program!.name)
      })

      it("a stale expected_updated_at is rejected without writing; the latest updated_at is accepted", async () => {
        const program = await create({ all: true })

        const first = await update(program.id, { name: "first", expected_updated_at: program.updated_at })
        expect(first.status).toEqual(200)
        expect(new Date(first.data.program!.updated_at).getTime()).toBeGreaterThan(new Date(program.updated_at).getTime())

        const stale = await update(program.id, {
          name: "stale",
          scope: { collection_ids: ["pcol_x"] },
          expected_updated_at: program.updated_at,
        })
        expect(stale.status).toEqual(409)
        expect(stale.data.code).toEqual("AFFILIATE_PROGRAM_CHANGED")
        const kept = await service.retrieveAffiliateProgram(program.id, { select: ["id", "name", "scope"] })
        expect(kept).toEqual(expect.objectContaining({ name: "first", scope: { all: true } }))

        const latest = await update(program.id, { name: "second", expected_updated_at: first.data.program!.updated_at })
        expect(latest.status).toEqual(200)
        expect(latest.data.program!.name).toEqual("second")
      })

      it("an update without expected_updated_at is not checked (API callers that do not send it)", async () => {
        const program = await create()
        await update(program.id, { name: "moved-on" })

        const res = await update(program.id, { name: "no-check" })
        expect(res.status).toEqual(200)
        expect(res.data.program!.name).toEqual("no-check")
      })

      it("rejects an expected_updated_at that is not a date (400)", async () => {
        const program = await create()
        const res = await update(program.id, { name: "x", expected_updated_at: "not-a-date" })
        expect(res.status).toEqual(400)
      })

      // AF-N6 (spec 05 กฎ 59, AC-398): รับเฉพาะ string วันเวลา ISO — ค่าอื่น 400 ก่อนเข้า workflow (ไม่ใช่ 409)
      it.each([
        ["null", null],
        ["0", 0],
        ["a number", 1734567890000],
        ["true", true],
        ['""', ""],
        ['"not-a-date"', "not-a-date"],
        ['"2026-12-19" (date only)', "2026-12-19"],
        ["{}", {}],
      ])("rejects expected_updated_at %s with 400 and does not write (AC-398)", async (_name, value) => {
        const program = await create()
        const res = await update(program.id, { name: "should-not-write", expected_updated_at: value })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        const stored = await service.retrieveAffiliateProgram(program.id, { select: ["id", "name", "updated_at"] })
        expect(stored.name).toEqual("AFN5")
        expect(new Date(stored.updated_at).toISOString()).toEqual(program.updated_at)
      })

      it("accepts the current updated_at as returned by the API and the same instant with a +07:00 offset (AC-398)", async () => {
        const program = await create()
        const exact = await update(program.id, { name: "exact", expected_updated_at: program.updated_at })
        expect(exact.status).toEqual(200)

        const current = exact.data.program!.updated_at
        const bangkok = new Date(new Date(current).getTime() + 7 * 60 * 60 * 1000).toISOString().replace("Z", "+07:00")
        expect(new Date(bangkok).getTime()).toEqual(new Date(current).getTime())
        const offset = await update(program.id, { name: "offset", expected_updated_at: bangkok })
        expect(offset.status).toEqual(200)
        expect(offset.data.program!.name).toEqual("offset")
      })
    })

    describe("empty scope (กฎ 58, AC-393)", () => {
      it.each([
        ["{}", {}],
        ["{ all: false }", { all: false }],
        ["all false with empty lists", { all: false, product_ids: [], collection_ids: [], category_ids: [], variant_ids: [] }],
      ])("create with %s → 400 and no program is stored", async (_name, scope) => {
        const res = await settle(api.post(PROGRAMS, body(scope), { headers }))
        expect(res.status).toEqual(400)
        expect(await service.listAffiliatePrograms({})).toHaveLength(0)
      })

      it.each([
        ["{}", {}],
        ["{ all: false }", { all: false }],
        ["all false with empty lists", { all: false, product_ids: [], collection_ids: [], category_ids: [] }],
      ])("update with %s → 400 and the stored scope is unchanged", async (_name, scope) => {
        const program = await create({ category_ids: ["pcat_1"] })
        const res = await update(program.id, { scope })
        expect(res.status).toEqual(400)
        const stored = await service.retrieveAffiliateProgram(program.id, { select: ["id", "scope"] })
        expect(stored.scope).toEqual({ category_ids: ["pcat_1"] })
      })

      it.each([
        ["all true", { all: true }],
        ["variants only (set via API — Q16)", { all: false, variant_ids: ["variant_1"] }],
        ["one collection", { all: false, collection_ids: ["pcol_1"], category_ids: [], product_ids: [] }],
      ])("accepts a non-empty scope: %s", async (_name, scope) => {
        const program = await create(scope)
        expect(program.scope).toEqual(scope)
      })
    })
  },
})
