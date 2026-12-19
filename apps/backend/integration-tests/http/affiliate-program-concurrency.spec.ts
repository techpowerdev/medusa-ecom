import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import type AffiliateModuleService from "../../src/modules/affiliate/service"
import { createAdminUser } from "../helpers/admin"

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
