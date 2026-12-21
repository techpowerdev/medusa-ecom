import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createAdminUser } from "../helpers/admin"
import { AFFILIATE_MODULE } from "../../src/modules/affiliate"
import AffiliateModuleService from "../../src/modules/affiliate/service"
import { createVerifiedPayeeProfile, registerBody } from "../helpers/affiliate-payee"

jest.setTimeout(120 * 1000)

const DAY = 24 * 60 * 60 * 1000

// fail fast with a readable reason instead of hanging until the suite timeout
const within = async <T>(promise: Promise<T>, ms: number, reason: string): Promise<T> => {
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms: ${reason}`)), ms)
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

// AF-5: admin API ของ affiliate + payout workflows (AC-7, Q8)
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let service: AffiliateModuleService

    beforeEach(async () => {
      const container = getContainer()
      service = container.resolve(AFFILIATE_MODULE)

      headers = (await createAdminUser(container)).headers
    })

    const createAffiliate = (code: string, status = "active") =>
      service.createAffiliates({
        email: `${code}@example.com`,
        name: code,
        code,
        status: status as "active",
      })

    const programBody = {
      name: "Summer",
      starts_at: new Date(Date.now() + DAY).toISOString(),
      ends_at: new Date(Date.now() + 10 * DAY).toISOString(),
      commission_value: 10,
      scope: { collection_ids: ["pcol_1"] },
    }

    it("requires an admin user", async () => {
      const response = await api
        .get("/admin/affiliate/programs")
        .catch((e) => e.response)
      expect(response.status).toEqual(401)
    })

    describe("programs CRUD", () => {
      it("creates a draft program, lists, publishes and ends it", async () => {
        const created = await api.post("/admin/affiliate/programs", programBody, { headers })
        expect(created.status).toEqual(200)
        expect(created.data.program).toEqual(
          expect.objectContaining({
            id: expect.any(String),
            name: "Summer",
            status: "draft",
            commission_type: "percentage",
            commission_value: 10,
            attribution_window_days: 7,
            hold_days: 14,
            scope: { collection_ids: ["pcol_1"] },
          })
        )
        const id = created.data.program.id

        const list = await api.get("/admin/affiliate/programs", { headers })
        expect(list.data.count).toEqual(1)
        expect(list.data.programs[0].id).toEqual(id)

        const published = await api.post(
          `/admin/affiliate/programs/${id}`,
          { status: "published", cap_per_order: 500 },
          { headers }
        )
        expect(published.data.program).toEqual(
          expect.objectContaining({ status: "published", cap_per_order: 500 })
        )

        const ended = await api.post(
          `/admin/affiliate/programs/${id}`,
          { status: "ended" },
          { headers }
        )
        expect(ended.data.program.status).toEqual("ended")

        const reopen = await api
          .post(`/admin/affiliate/programs/${id}`, { status: "published" }, { headers })
          .catch((e) => e.response)
        expect(reopen.status).toEqual(400)

        const fetched = await api.get(`/admin/affiliate/programs/${id}`, { headers })
        expect(fetched.data.program.status).toEqual("ended")

        const missing = await api
          .get("/admin/affiliate/programs/affprog_missing", { headers })
          .catch((e) => e.response)
        expect(missing.status).toEqual(404)
      })

      it("rejects an invalid window or rate", async () => {
        const badWindow = await api
          .post(
            "/admin/affiliate/programs",
            { ...programBody, ends_at: programBody.starts_at },
            { headers }
          )
          .catch((e) => e.response)
        expect(badWindow.status).toEqual(400)

        const badRate = await api
          .post(
            "/admin/affiliate/programs",
            { ...programBody, commission_value: 101 },
            { headers }
          )
          .catch((e) => e.response)
        expect(badRate.status).toEqual(400)
      })

      // GB-17 (spec 04 กฎข้อ 40 (ข), AC-60 c): เพดาน 36500 วัน (และต่ำกว่า int4) → 400 invalid_data ไม่ถึง DB
      describe.each(["attribution_window_days", "hold_days"])("%s limit (AC-60)", (field) => {
        it.each([2147483648, 36501])("create or update with %s → 400 invalid_data; nothing changes", async (value) => {
          const created = await api.post(
            "/admin/affiliate/programs",
            { ...programBody, attribution_window_days: 7, hold_days: 14 },
            { headers }
          )
          const id = created.data.program.id

          const createErr = await api
            .post("/admin/affiliate/programs", { ...programBody, [field]: value }, { headers })
            .catch((e) => e.response)
          expect(createErr.status).toEqual(400)
          expect(createErr.data.type).toEqual("invalid_data")
          expect(createErr.data.message).toContain(field)
          expect(JSON.stringify(createErr.data)).not.toContain("integer out of range")
          const list = await api.get("/admin/affiliate/programs", { headers })
          expect(list.data.count).toEqual(1)

          const updateErr = await api
            .post(`/admin/affiliate/programs/${id}`, { [field]: value }, { headers })
            .catch((e) => e.response)
          expect(updateErr.status).toEqual(400)
          expect(updateErr.data.type).toEqual("invalid_data")
          expect(JSON.stringify(updateErr.data)).not.toContain("integer out of range")
          const fetched = await api.get(`/admin/affiliate/programs/${id}`, { headers })
          expect(fetched.data.program).toEqual(
            expect.objectContaining({ attribution_window_days: 7, hold_days: 14 })
          )
        })
      })

      it("accepts attribution_window_days and hold_days = 36500 (AC-60)", async () => {
        const created = await api.post(
          "/admin/affiliate/programs",
          { ...programBody, attribution_window_days: 36500, hold_days: 36500 },
          { headers }
        )
        expect(created.status).toEqual(200)
        expect(created.data.program).toEqual(
          expect.objectContaining({ attribution_window_days: 36500, hold_days: 36500 })
        )
      })

      it("deletes only draft programs", async () => {
        const draft = await api.post("/admin/affiliate/programs", programBody, { headers })
        const deleted = await api.delete(
          `/admin/affiliate/programs/${draft.data.program.id}`,
          { headers }
        )
        expect(deleted.data).toEqual({
          id: draft.data.program.id,
          object: "affiliate_program",
          deleted: true,
        })

        const published = await api.post(
          "/admin/affiliate/programs",
          { ...programBody, status: "published" },
          { headers }
        )
        const refused = await api
          .delete(`/admin/affiliate/programs/${published.data.program.id}`, { headers })
          .catch((e) => e.response)
        expect(refused.status).toEqual(400)
      })
    })

    describe("affiliates", () => {
      it("lists by status, approves, suspends and sets payout_info", async () => {
        const ann = await createAffiliate("ann", "pending")
        await createAffiliate("bob", "active")

        const pending = await api.get("/admin/affiliate/affiliates?status=pending", {
          headers,
        })
        expect(pending.data.affiliates.map((a) => a.code)).toEqual(["ann"])

        const approved = await api.post(
          `/admin/affiliate/affiliates/${ann.id}`,
          { status: "active", payout_info: { bank_name: "KBank", account_name: "Ann", account_number: "1234567890" } },
          { headers }
        )
        expect(approved.data.affiliate).toEqual(
          expect.objectContaining({
            status: "active",
            payout_info: { bank_name: "KBank", account_name: "Ann", account_number: "1234567890" },
          })
        )

        const suspended = await api.post(
          `/admin/affiliate/affiliates/${ann.id}`,
          { status: "suspended" },
          { headers }
        )
        expect(suspended.data.affiliate.status).toEqual("suspended")

        const badBody = await api
          .post(`/admin/affiliate/affiliates/${ann.id}`, { email: "x@y.com" }, { headers })
          .catch((e) => e.response)
        expect(badBody.status).toEqual(400)
      })

      // AF-14 (กฎ 38): admin UI ดึงชื่อ/อีเมลของ affiliate ในหน้าปัจจุบันด้วย id[] ครั้งเดียวต่อหน้า
      it("filters by id or id[] (AC-45)", async () => {
        const a = await createAffiliate("ann")
        const b = await createAffiliate("bob")
        await createAffiliate("cat")

        const many = await api.get(
          `/admin/affiliate/affiliates?id[]=${a.id}&id[]=${b.id}&fields=id,name,email&limit=2`,
          { headers }
        )
        expect(many.data.count).toEqual(2)
        expect(many.data.affiliates).toEqual(
          expect.arrayContaining([
            { id: a.id, name: "ann", email: "ann@example.com" },
            { id: b.id, name: "bob", email: "bob@example.com" },
          ])
        )
        expect(many.data.affiliates).toHaveLength(2)

        // รูปแบบ qs ของ JS SDK (id[0]=…&id[1]=…)
        const indexed = await api.get(
          `/admin/affiliate/affiliates?id[0]=${a.id}&id[1]=${b.id}`,
          { headers }
        )
        expect(indexed.data.count).toEqual(2)

        const one = await api.get(`/admin/affiliate/affiliates?id=${a.id}`, { headers })
        expect(one.data.affiliates.map((x) => x.id)).toEqual([a.id])
        expect(one.data.count).toEqual(1)

        const anonymous = await api
          .get(`/admin/affiliate/affiliates?id[]=${a.id}`)
          .catch((e) => e.response)
        expect(anonymous.status).toEqual(401)
      })

      // ADM-17 (spec 08 กฎ 21, AC-21): q ค้น name/email แบบไม่สนตัวพิมพ์ผ่าน .searchable() ของ DML
      it("filters by q on name or email, case-insensitive (AC-21)", async () => {
        const ann = await service.createAffiliates({ email: "ann@shop.test", name: "Ann Lee", code: "ann", status: "active" })
        const bob = await service.createAffiliates({ email: "bob@lee-mail.test", name: "Bob", code: "bob", status: "suspended" })
        await service.createAffiliates({ email: "cat@example.com", name: "Cat", code: "cat", status: "active" })

        const ids = async (query: string) => {
          // axios error มี circular reference — ห่อเป็น Error ธรรมดากัน jest worker crash
          const res = await api.get(`/admin/affiliate/affiliates?${query}`, { headers }).catch((e) => {
            throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
          })
          return { ids: res.data.affiliates.map((a: { id: string }) => a.id).sort(), count: res.data.count }
        }

        expect(await ids("q=LEE")).toEqual({ ids: [ann.id, bob.id].sort(), count: 2 })
        expect(await ids("q=SHOP.TEST")).toEqual({ ids: [ann.id], count: 1 })
        expect(await ids("q=lee&status=suspended")).toEqual({ ids: [bob.id], count: 1 })
        expect(await ids("q=nobody")).toEqual({ ids: [], count: 0 })

        const anonymous = await api.get("/admin/affiliate/affiliates?q=lee").catch((e) => e.response)
        expect(anonymous.status).toEqual(401)
      })

      // ADM-43 (spec 08 กฎ 47, AC-48): q ค้น code ด้วย, trim, และ `%` `_` `\` เป็นตัวอักษรธรรมดา (ILIKE ของ Medusa ไม่ escape ให้)
      it("filters by q on code, trims q and treats % _ \\ literally (AC-48)", async () => {
        const ann = await service.createAffiliates({ email: "ann@shop.test", name: "Ann Lee", code: "annpromo", status: "active" })
        await service.createAffiliates({ email: "bob@lee-mail.test", name: "Bob", code: "bobdeal", status: "active" })

        const search = async (q: string) => {
          const res = await api
            .get(`/admin/affiliate/affiliates?q=${encodeURIComponent(q)}`, { headers })
            .catch((e) => {
              throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
            })
          return { ids: res.data.affiliates.map((a: { id: string }) => a.id).sort(), count: res.data.count }
        }

        expect(await search("ANNPROMO")).toEqual({ ids: [ann.id], count: 1 })
        expect(await search("  Ann Lee  ")).toEqual(await search("Ann Lee"))
        expect(await search("  Ann Lee  ")).toEqual({ ids: [ann.id], count: 1 })
        expect(await search("   ")).toMatchObject({ count: 2 })
        // affiliate ทดสอบไม่มีอักขระเหล่านี้ → ไม่ใช่ wildcard ที่ตรงทุกแถว
        expect(await search("%")).toEqual({ ids: [], count: 0 })
        expect(await search("_")).toEqual({ ids: [], count: 0 })
        expect(await search("\\")).toEqual({ ids: [], count: 0 })
        expect(await search("ann_romo")).toEqual({ ids: [], count: 0 })

        // มีอักขระนั้นจริง → ตรงตามตัวอักษร
        const pct = await service.createAffiliates({ email: "pct@shop.test", name: "Ten%Off_Club", code: "pct", status: "active" })
        expect(await search("%")).toEqual({ ids: [pct.id], count: 1 })
        expect(await search("f_c")).toEqual({ ids: [pct.id], count: 1 })
        // review #491: `\` ที่ไม่ escape กลายเป็น escape ของ `%` ท้าย pattern (`%\%`) → ไม่เจอแถวที่มี `\` — ล้มถ้าเอา `\` ออกจาก regex
        const slash = await service.createAffiliates({ email: "slash@shop.test", name: "Back\\Slash", code: "slash", status: "active" })
        expect(await search("\\")).toEqual({ ids: [slash.id], count: 1 })
        expect(await search("k\\s")).toEqual({ ids: [slash.id], count: 1 })
      })

      // ADM-17 qa D-1: bulk import ได้ created_at เท่ากัน — แบ่งหน้าด้วย offset ต้องได้ทุก id ครั้งเดียว (มี id เป็นตัวตัดสิน)
      it("pages affiliates with identical created_at without duplicates or gaps", async () => {
        const created = await service.createAffiliates(
          Array.from({ length: 120 }, (_, i) => ({
            email: `tie${i}@example.com`,
            name: `Tie ${String(i).padStart(3, "0")}`,
            code: `tie${i}`,
            status: (i % 5 ? "active" : "suspended") as "active",
          }))
        )
        await getContainer()
          .resolve(ContainerRegistrationKeys.PG_CONNECTION)
          .raw("update affiliate set created_at = ?", [new Date("2026-01-01T00:00:00Z")])

        const seen: string[] = []
        for (let offset = 0; offset < created.length; offset += 7) {
          const res = await api
            .get(`/admin/affiliate/affiliates?limit=7&offset=${offset}&fields=id`, { headers })
            .catch((e) => {
              throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
            })
          seen.push(...res.data.affiliates.map((a: { id: string }) => a.id))
        }
        expect(seen).toHaveLength(created.length)
        expect(new Set(seen).size).toEqual(created.length)
        expect([...seen].sort()).toEqual(created.map((a) => a.id).sort())
      })

      // ADM-24 (spec 08 กฎ 28a, AC-29): status หลายค่า + order=name → ตัวเลือกของฟอร์ม payout เรียงชื่อข้ามหน้าด้วย request เดียว
      it("filters by several statuses and orders by name across pages (AC-29)", async () => {
        const make = (code: string, name: string, status: string) =>
          service.createAffiliates({ email: `${code}@example.com`, name, code, status: status as "active" })
        await make("p1", "Aaron", "pending")
        const dora = await make("s1", "Dora", "suspended")
        const bea = await make("a1", "Bea", "active")
        await make("p2", "Cole", "pending")
        const evan = await make("a2", "Evan", "active")
        const cara = await make("s2", "Cara", "suspended")

        const get = async (query: string) =>
          api.get(`/admin/affiliate/affiliates?${query}`, { headers }).catch((e) => {
            throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
          })

        const pages: { id: string; name: string; status: string }[] = []
        for (const offset of [0, 2, 4]) {
          const res = await get(`status[]=active&status[]=suspended&order=name&limit=2&offset=${offset}`)
          expect(res.data.count).toEqual(4)
          pages.push(...res.data.affiliates)
        }
        expect(pages.map((a) => a.name)).toEqual(["Bea", "Cara", "Dora", "Evan"])
        expect(pages.map((a) => a.id)).toEqual([bea.id, cara.id, dora.id, evan.id])
        expect(new Set(pages.map((a) => a.status))).toEqual(new Set(["active", "suspended"]))

        // รูปที่ JS SDK (qs) ส่ง: status[0]=…&status[1]=…
        const indexed = await get("status[0]=active&status[1]=suspended&order=name")
        expect(indexed.data.affiliates.map((a) => a.id)).toEqual([bea.id, cara.id, dora.id, evan.id])

        const single = await get("status=active&order=name")
        expect(single.data.affiliates.map((a) => a.id)).toEqual([bea.id, evan.id])

        const invalid = await api
          .get("/admin/affiliate/affiliates?status[]=foo", { headers })
          .catch((e) => ({ status: e.response?.status, data: e.response?.data }))
        expect(invalid.status).toEqual(400)
        expect(invalid.data.type).toEqual("invalid_data")
      })
    })

    // AF-15 (กฎ 39, AC-46): payout_info 3 ช่องแบบ strict + เลขบัญชี 10–12 หลัก (owner Q20) และ expected_status
    describe("payout_info and expected_status (AC-46)", () => {
      const post = (id: string, body: unknown) =>
        api
          .post(`/admin/affiliate/affiliates/${id}`, body, { headers })
          .catch((e) => {
            if (!e.response) {
              throw new Error(String(e?.message))
            }
            return e.response
          })
          .then((r) => ({ status: r.status as number, data: r.data }))

      const valid = { bank_name: "K", account_name: "A", account_number: "123-4-56789-0" }

      it("stores account_number without dashes or spaces", async () => {
        const ann = await createAffiliate("ann")
        const res = await post(ann.id, { payout_info: valid })
        expect(res.status).toEqual(200)
        expect(res.data.affiliate.payout_info).toEqual({ ...valid, account_number: "1234567890" })

        const spaced = await post(ann.id, {
          payout_info: { bank_name: " SCB ", account_name: " Ann A. ", account_number: " 123 456 789 012 " },
        })
        expect(spaced.status).toEqual(200)
        expect(spaced.data.affiliate.payout_info).toEqual({
          bank_name: "SCB",
          account_name: "Ann A.",
          account_number: "123456789012",
        })
      })

      it.each([
        ["9 digits", { ...valid, account_number: "123-456-789" }],
        ["13 digits", { ...valid, account_number: "1234567890123" }],
        ["letters", { ...valid, account_number: "123456789A" }],
        ["an extra key", { ...valid, promptpay_id: "0812345678" }],
        ["a missing field", { bank_name: "K", account_number: "1234567890" }],
        ["a blank field after trim", { ...valid, account_name: "   " }],
        ["a non-string field", { ...valid, bank_name: 1 }],
      ])("rejects payout_info with %s (400) and keeps the stored value", async (_, payout_info) => {
        const ann = await createAffiliate("ann")
        await service.updateAffiliates({ id: ann.id, payout_info: { ...valid, account_number: "1234567890" } })
        const res = await post(ann.id, { payout_info })
        expect(res.status).toEqual(400)
        expect(res.data.type).toEqual("invalid_data")
        const stored = await service.retrieveAffiliate(ann.id)
        expect(stored.payout_info).toEqual({ ...valid, account_number: "1234567890" })
      })

      it("clears payout_info with null", async () => {
        const ann = await createAffiliate("ann")
        await service.updateAffiliates({ id: ann.id, payout_info: { ...valid, account_number: "1234567890" } })
        const res = await post(ann.id, { payout_info: null })
        expect(res.status).toEqual(200)
        expect(res.data.affiliate.payout_info).toBeNull()
      })

      it("returns 409 AFFILIATE_STATUS_CHANGED when expected_status is stale and changes nothing", async () => {
        const ann = await createAffiliate("ann", "suspended")
        const res = await post(ann.id, { status: "active", expected_status: "pending" })
        expect(res.status).toEqual(409)
        expect(res.data).toEqual(expect.objectContaining({ type: "conflict", code: "AFFILIATE_STATUS_CHANGED" }))
        expect((await service.retrieveAffiliate(ann.id)).status).toEqual("suspended")

        const matching = await post(ann.id, { status: "active", expected_status: "suspended" })
        expect(matching.status).toEqual(200)
        expect(matching.data.affiliate.status).toEqual("active")

        const without = await post(ann.id, { status: "suspended" })
        expect(without.status).toEqual(200)
        expect(without.data.affiliate.status).toEqual("suspended")
      })

      it("lets only one of two concurrent approvals with the same expected_status through", async () => {
        const ann = await createAffiliate("ann", "pending")
        const results = await within(
          Promise.all([
            post(ann.id, { status: "active", expected_status: "pending" }),
            post(ann.id, { status: "suspended", expected_status: "pending" }),
          ]),
          30_000,
          "concurrent status updates"
        )
        expect(results.map((r) => r.status).sort()).toEqual([200, 409])
        const winner = results.find((r) => r.status === 200)!
        expect((await service.retrieveAffiliate(ann.id)).status).toEqual(winner.data.affiliate.status)
      })
    })

    describe("ledger, payouts and summary (AC-7)", () => {
      const now = new Date()
      const lastMonthFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
      const thisMonthFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
      const lastMonthMid = new Date(lastMonthFrom.getTime() + 10 * DAY)
      const twoMonthsAgo = new Date(lastMonthFrom.getTime() - 10 * DAY)

      let annId: string
      let bobId: string

      const entry = (
        affiliate_id: string,
        amount: number,
        status: "pending" | "approved" | "reversed" | "paid",
        created_at: Date,
        order_id: string
      ) => ({
        affiliate_id,
        program_id: "affprog_1",
        order_id,
        line_item_id: `li_${order_id}`,
        amount,
        currency: "thb",
        status,
        created_at,
      })

      beforeEach(async () => {
        annId = (await createAffiliate("ann")).id
        bobId = (await createAffiliate("bob")).id
        // spec 13 กฎ 25 (KYC-12a): ทาง manual ต้อง profile ครบ + verified
        await createVerifiedPayeeProfile(getContainer(), api, annId)
        await service.createAffiliateCommissionEntries([
          entry(annId, 100, "approved", lastMonthMid, "o1"),
          entry(annId, 50, "approved", lastMonthMid, "o2"),
          entry(annId, -30, "reversed", lastMonthMid, "o2"),
          entry(annId, 20, "pending", lastMonthMid, "o3"),
          // carried over from an earlier period that was never paid (Q8)
          entry(annId, 5, "approved", twoMonthsAgo, "o0"),
          // after the period end → next payout
          entry(annId, 70, "approved", new Date(thisMonthFrom.getTime() + 1000), "o4"),
          entry(bobId, 999, "approved", lastMonthMid, "o5"),
        ])
      })

      const period = () => ({
        affiliate_id: annId,
        period_from: lastMonthFrom.toISOString(),
        period_to: thisMonthFrom.toISOString(),
      })

      it("lists ledger entries filtered by affiliate and status", async () => {
        const response = await api.get(
          `/admin/affiliate/entries?affiliate_id=${annId}&status=approved`,
          { headers }
        )
        expect(response.data.count).toEqual(4)
        expect(
          response.data.entries.every(
            (e) => e.affiliate_id === annId && e.status === "approved"
          )
        ).toBe(true)

        // newest first by default; limit is capped
        const all = await api.get(`/admin/affiliate/entries?affiliate_id=${annId}`, { headers })
        const createdAt = all.data.entries.map((e) => new Date(e.created_at).getTime())
        expect(createdAt).toEqual([...createdAt].sort((a, b) => b - a))
        const tooMany = await api
          .get("/admin/affiliate/entries?limit=500", { headers })
          .catch((e) => e.response)
        expect(tooMany.status).toEqual(400)
      })

      it("creates a draft payout of approved + reversed entries, then marks it paid", async () => {
        const created = await api.post("/admin/affiliate/payouts", period(), { headers })
        expect(created.status).toEqual(200)
        const payout = created.data.payout
        expect(payout).toEqual(
          expect.objectContaining({
            affiliate_id: annId,
            amount: 125,
            currency: "thb",
            status: "draft",
            paid_at: null,
          })
        )
        expect(payout.entry_ids).toHaveLength(4)

        // entries already in a payout are not taken again
        const again = await api
          .post("/admin/affiliate/payouts", period(), { headers })
          .catch((e) => e.response)
        expect(again.status).toEqual(400)

        const paid = await api.post(
          `/admin/affiliate/payouts/${payout.id}/mark-paid`,
          { reference: "KBANK-0001" },
          { headers }
        )
        expect(paid.data.payout).toEqual(
          expect.objectContaining({
            status: "paid",
            reference: "KBANK-0001",
            paid_at: expect.any(String),
          })
        )

        const entries = await service.listAffiliateCommissionEntries({ id: payout.entry_ids })
        const statuses = entries.map((e) => [Number(e.amount), e.status]).sort()
        expect(statuses).toEqual(
          [
            [-30, "reversed"],
            [100, "paid"],
            [5, "paid"],
            [50, "paid"],
          ].sort()
        )
        const [pending] = await service.listAffiliateCommissionEntries({ order_id: "o3" })
        expect(pending.status).toEqual("pending")

        const twice = await api
          .post(`/admin/affiliate/payouts/${payout.id}/mark-paid`, {}, { headers })
          .catch((e) => e.response)
        expect(twice.status).toEqual(400)

        const list = await api.get(`/admin/affiliate/payouts?affiliate_id=${annId}`, {
          headers,
        })
        expect(list.data.payouts.map((p) => p.id)).toEqual([payout.id])
      })

      it("rolls entries back to approved when marking the payout paid fails", async () => {
        const created = await api.post("/admin/affiliate/payouts", period(), { headers })
        const payout = created.data.payout

        // fail setAffiliatePayoutPaidStep after entries were already moved to paid
        const spy = jest
          .spyOn(service, "updateAffiliatePayouts")
          .mockRejectedValueOnce(new Error("bank reference store failed"))
        const failed = await api
          .post(`/admin/affiliate/payouts/${payout.id}/mark-paid`, {}, { headers })
          .catch((e) => e.response)
        spy.mockRestore()
        expect(failed.status).toBeGreaterThanOrEqual(400)

        const entries = await service.listAffiliateCommissionEntries({ id: payout.entry_ids })
        expect(entries.filter((e) => e.status === "paid")).toHaveLength(0)
        expect(entries.filter((e) => e.status === "approved")).toHaveLength(3)
        const after = await service.retrieveAffiliatePayout(payout.id)
        expect(after.status).toEqual("draft")
        expect(after.paid_at).toBeNull()
      })

      it("exposes ledger and payouts through Query", async () => {
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const { data: entries } = await query.graph({
          entity: "affiliate_commission_entry",
          fields: ["id", "status"],
          filters: { affiliate_id: annId },
        })
        expect(entries).toHaveLength(6)
        const { data: payouts } = await query.graph({
          entity: "affiliate_payout",
          fields: ["id"],
          filters: { affiliate_id: annId },
        })
        expect(payouts).toHaveLength(0)
      })

      it("serializes concurrent payout creation so entries are paid out once", async () => {
        const results = await Promise.all([
          api.post("/admin/affiliate/payouts", period(), { headers }).catch((e) => e.response),
          api.post("/admin/affiliate/payouts", period(), { headers }).catch((e) => e.response),
        ])
        expect(results.map((r) => r.status).sort()).toEqual([200, 400])
        expect(await service.listAffiliatePayouts({ affiliate_id: annId })).toHaveLength(1)
      })

      it("does not create a payout when the net is zero or negative (Q8)", async () => {
        const carol = (await createAffiliate("carol")).id
        await createVerifiedPayeeProfile(getContainer(), api, carol)
        await service.createAffiliateCommissionEntries([
          entry(carol, 40, "approved", lastMonthMid, "o6"),
          entry(carol, -40, "reversed", lastMonthMid, "o6"),
        ])

        const response = await api
          .post("/admin/affiliate/payouts", { ...period(), affiliate_id: carol }, { headers })
          .catch((e) => e.response)
        expect(response.status).toEqual(400)
        expect(await service.listAffiliatePayouts({ affiliate_id: carol })).toHaveLength(0)
      })

      // AF-9 (AC-19, Q9): ยกเลิก payout draft = soft-delete; entry ไม่เปลี่ยนสถานะและกลับไปเลือกได้อีก
      it("cancels a draft payout and returns its entries to the pool (AC-19)", async () => {
        const created = await api.post("/admin/affiliate/payouts", period(), { headers })
        const payout = created.data.payout
        const before = await service.listAffiliateCommissionEntries({ id: payout.entry_ids })

        const cancelled = await api.delete(`/admin/affiliate/payouts/${payout.id}`, { headers })
        expect(cancelled.status).toEqual(200)
        expect(cancelled.data).toEqual({ id: payout.id, object: "affiliate_payout", deleted: true })

        const list = await api.get(`/admin/affiliate/payouts?affiliate_id=${annId}`, { headers })
        expect(list.data.payouts).toEqual([])
        const gone = await api
          .get(`/admin/affiliate/payouts/${payout.id}`, { headers })
          .catch((e) => e.response)
        expect(gone.status).toEqual(404)

        const after = await service.listAffiliateCommissionEntries({ id: payout.entry_ids })
        const statusById = (rows: { id: string; status: string }[]) =>
          Object.fromEntries(rows.map((e) => [e.id, e.status]))
        expect(statusById(after)).toEqual(statusById(before))

        const recreated = await api.post("/admin/affiliate/payouts", period(), { headers })
        expect(recreated.status).toEqual(200)
        expect(recreated.data.payout.amount).toEqual(payout.amount)
        expect([...recreated.data.payout.entry_ids].sort()).toEqual([...payout.entry_ids].sort())
      })

      it("refuses to cancel a paid payout and leaves it unchanged (AC-19)", async () => {
        const created = await api.post("/admin/affiliate/payouts", period(), { headers })
        const payout = created.data.payout
        await api.post(`/admin/affiliate/payouts/${payout.id}/mark-paid`, {}, { headers })

        const refused = await api
          .delete(`/admin/affiliate/payouts/${payout.id}`, { headers })
          .catch((e) => e.response)
        expect(refused.status).toEqual(400)

        const still = await api.get(`/admin/affiliate/payouts/${payout.id}`, { headers })
        expect(still.data.payout).toEqual(
          expect.objectContaining({ status: "paid", amount: payout.amount })
        )
        const entries = await service.listAffiliateCommissionEntries({ id: payout.entry_ids })
        expect(entries.filter((e) => e.status === "paid")).toHaveLength(3)

        const missing = await api
          .delete("/admin/affiliate/payouts/affpay_missing", { headers })
          .catch((e) => e.response)
        expect(missing.status).toEqual(404)
      })

      // AF-9b (AC-27, กฎ 25): cancel ถือ lock affiliate → payout-paid จนจบ compensation
      it("holds the affiliate payout lock through cancel compensation (AC-27)", async () => {
        const created = await api.post("/admin/affiliate/payouts", period(), { headers })
        const draft = created.data.payout
        const affiliateKey = `affiliate-payout:${annId}`
        const paidKey = `affiliate-payout-paid:${draft.id}`

        const locking = getContainer().resolve(Modules.LOCKING)
        const acquired: string[][] = []
        const originalAcquire = locking.acquire.bind(locking)
        const originalRelease = locking.release.bind(locking)

        let openGate!: () => void
        const gate = new Promise<void>((resolve) => (openGate = resolve))
        let cancelHolding!: () => void
        const holding = new Promise<void>((resolve) => (cancelHolding = resolve))
        let createWaiting!: () => void
        const waiting = new Promise<void>((resolve) => (createWaiting = resolve))
        let injected = false

        const acquireSpy = jest
          .spyOn(locking, "acquire")
          .mockImplementation(async (keys: string | string[], args?: any) => {
            const list = Array.isArray(keys) ? keys : [keys]
            acquired.push(list)
            if (injected && list.includes(affiliateKey)) {
              createWaiting()
            }
            return originalAcquire(keys, args)
          })
        // inject: the release step runs after the soft-delete → fail it while create is waiting
        const releaseSpy = jest
          .spyOn(locking, "release")
          .mockImplementation(async (keys: string | string[], args?: any) => {
            const list = Array.isArray(keys) ? keys : [keys]
            if (!injected && list.includes(paidKey)) {
              injected = true
              cancelHolding()
              await gate
              throw new Error("injected failure after soft-delete")
            }
            return originalRelease(keys, args)
          })

        try {
          const cancel = api
            .delete(`/admin/affiliate/payouts/${draft.id}`, { headers })
            .catch((e) => e.response)
          await within(
            holding,
            30_000,
            `cancel never reached the release of ${paidKey} (lock order or step changed?)`
          )
          expect(await service.listAffiliatePayouts({ id: draft.id })).toHaveLength(0)

          const create = api
            .post("/admin/affiliate/payouts", period(), { headers })
            .catch((e) => e.response)
          await within(
            waiting,
            30_000,
            `create never asked for ${affiliateKey} while cancel held it`
          )
          // give an unblocked create time to finish while D is still soft-deleted
          await Promise.race([create, new Promise((r) => setTimeout(r, 1000))])
          openGate()

          const [cancelled, recreated] = await Promise.all([cancel, create])
          expect(cancelled.status).toEqual(500)
          expect(recreated.status).toEqual(400)
        } finally {
          acquireSpy.mockRestore()
          releaseSpy.mockRestore()
          openGate()
        }

        // cancel asks affiliate key first, then payout-paid key (rule 25)
        const cancelKeys = acquired
          .flat()
          .filter((k) => k === affiliateKey || k === paidKey)
        expect(cancelKeys.slice(0, 2)).toEqual([affiliateKey, paidKey])

        const restored = await service.retrieveAffiliatePayout(draft.id)
        expect(restored.status).toEqual("draft")
        const live = await service.listAffiliatePayouts({ affiliate_id: annId })
        const ids = live.flatMap((p) => p.entry_ids as string[])
        expect(new Set(ids).size).toEqual(ids.length)
      })

      it("rejects cancelling a payout without an admin token (AC-27)", async () => {
        const created = await api.post("/admin/affiliate/payouts", period(), { headers })
        const payout = created.data.payout

        const response = await api
          .delete(`/admin/affiliate/payouts/${payout.id}`)
          .catch((e) => e.response)
        expect(response.status).toEqual(401)

        const still = await service.retrieveAffiliatePayout(payout.id)
        expect(still).toEqual(expect.objectContaining({ status: "draft", amount: payout.amount }))
      })

      // AF-9 (AC-20, กฎ 19): ไม่ตัดด้วย period_from, ตัดด้วย period_to และ entry_ids ของ payout อื่น
      it("selects entries by rule 19 across payout rounds (AC-20)", async () => {
        const earlier = await api.post(
          "/admin/affiliate/payouts",
          {
            affiliate_id: annId,
            period_from: new Date(lastMonthFrom.getTime() - 30 * DAY).toISOString(),
            period_to: lastMonthFrom.toISOString(),
          },
          { headers }
        )
        expect(earlier.data.payout.amount).toEqual(5)
        expect(earlier.data.payout.entry_ids).toHaveLength(1)

        const current = await api.post("/admin/affiliate/payouts", period(), { headers })
        expect(current.data.payout.amount).toEqual(120)
        expect(current.data.payout.entry_ids).toHaveLength(3)
        expect(current.data.payout.entry_ids).not.toContain(earlier.data.payout.entry_ids[0])
      })

      it("filters payable entries in the database (rule 19)", async () => {
        const [o1] = await service.listAffiliateCommissionEntries({ order_id: "o1" })
        const [o0] = await service.listAffiliateCommissionEntries({ order_id: "o0" })
        const base = {
          affiliate_id: annId,
          currency: "thb",
          period_from: lastMonthFrom,
          period_to: thisMonthFrom,
        }
        await service.createAffiliatePayouts({ ...base, amount: 100, entry_ids: [o1.id] })
        const cancelled = await service.createAffiliatePayouts({
          ...base,
          amount: 5,
          entry_ids: [o0.id],
        })
        await service.softDeleteAffiliatePayouts(cancelled.id)

        const payable = await service.listPayableCommissionEntries({
          affiliate_id: annId,
          period_to: thisMonthFrom,
        })
        expect(payable.map((e) => [Number(e.amount), e.status]).sort()).toEqual(
          [
            [5, "approved"],
            [50, "approved"],
            [-30, "reversed"],
          ].sort()
        )
        expect(payable.every((e) => e.currency === "thb")).toBe(true)
      })

      it("summarizes the ledger per affiliate and status", async () => {
        const response = await api.get(
          `/admin/affiliate/reports/summary?from=${lastMonthFrom.toISOString()}&to=${thisMonthFrom.toISOString()}`,
          { headers }
        )
        expect(response.status).toEqual(200)
        expect(response.data.summary).toEqual(
          expect.arrayContaining([
            { affiliate_id: annId, currency: "thb", status: "approved", amount: 150, count: 2 },
            { affiliate_id: annId, currency: "thb", status: "reversed", amount: -30, count: 1 },
            { affiliate_id: annId, currency: "thb", status: "pending", amount: 20, count: 1 },
            { affiliate_id: bobId, currency: "thb", status: "approved", amount: 999, count: 1 },
          ])
        )
        expect(response.data.summary).toHaveLength(4)
      })

      // AF-25 (กฎ 49, AC-58): admin summary ใช้ pending สุทธิแบบเดียวกับ /affiliate/me/earnings (AF-24)
      it("AC-58: nets pending reversals like the portal earnings", async () => {
        const credentials = { email: "cal@example.com", password: "affiliate-password" }
        const registered = await api.post("/auth/affiliate/emailpass/register", credentials)
        const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } })
        const { data: created } = await api.post(
          "/affiliate/register",
          registerBody("cal"),
          bearer(registered.data.token)
        )
        const calId = created.affiliate.id as string
        await service.updateAffiliates({ id: calId, status: "active" })
        const { data: login } = await api.post("/auth/affiliate/emailpass", credentials)

        // ข้อมูลแบบ AC-57: line L pending ฿100 + reversal −฿100; line M approved ฿50 + reversal −฿50
        await service.createAffiliateCommissionEntries([
          entry(calId, 100, "pending", lastMonthMid, "oL"),
          entry(calId, -100, "reversed", lastMonthMid, "oL"),
          entry(calId, 50, "approved", lastMonthMid, "oM"),
          entry(calId, -50, "reversed", lastMonthMid, "oM"),
        ])

        const window = `from=${lastMonthFrom.toISOString()}&to=${thisMonthFrom.toISOString()}`
        const admin = await api.get(`/admin/affiliate/reports/summary?${window}`, { headers })
        const cal = admin.data.summary
          .filter((r: any) => r.affiliate_id === calId)
          .map(({ affiliate_id: _, ...row }: any) => row)
        expect(cal).toEqual([
          { currency: "thb", status: "approved", amount: 50, count: 1 },
          { currency: "thb", status: "pending", amount: 0, count: 1 },
          { currency: "thb", status: "reversed", amount: -50, count: 1 },
        ])

        const portal = await api.get(`/affiliate/me/earnings?${window}`, bearer(login.token))
        expect(cal).toEqual(portal.data.totals)

        // affiliate อื่นไม่เปลี่ยน (ผลรวมทุกสถานะเท่าเดิม)
        expect(admin.data.summary).toEqual(
          expect.arrayContaining([
            { affiliate_id: annId, currency: "thb", status: "approved", amount: 150, count: 2 },
            { affiliate_id: annId, currency: "thb", status: "reversed", amount: -30, count: 1 },
            { affiliate_id: annId, currency: "thb", status: "pending", amount: 20, count: 1 },
          ])
        )
      })
    })
  },
})
