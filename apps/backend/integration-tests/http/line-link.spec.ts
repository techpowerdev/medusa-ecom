import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { registerCustomer } from "../helpers/customer"
import { lineIdToken, useLineMock } from "../helpers/line"
import { registerBody } from "../helpers/affiliate-payee"
import { installPlainHttpErrors } from "../helpers/http-error"

jest.setTimeout(120 * 1000)

// LINE-5a (docs/spec/11-line-login.md AC-332; กฎ 10, 4a, 20; ADR-048 D3) — เชื่อม LINE เข้าบัญชีเดิม + สถานะ
// LINE-5b (AC-333; กฎ 11, 20d) — ยกเลิกเชื่อม
useLineMock()

const PASSWORD = "Secret-PW1"

type Res = { status: number; data: any }
// ห่อ error ของ axios (circular) เป็นค่าธรรมดา — CLAUDE.md บทเรียน
const settle = (request: Promise<{ status: number; data: unknown }>): Promise<Res> =>
  request.then(
    (r) => ({ status: r.status, data: r.data }),
    (e: { response?: { status: number; data: unknown } }) => ({ status: e.response?.status ?? 0, data: e.response?.data })
  )

// setup ที่ล้มต้องไม่ปล่อย error ของ axios ออกจาก test
const plain = <T>(work: () => Promise<T>): Promise<T> =>
  work().catch((e: { response?: { status: number; data: unknown } }) => {
    throw new Error(`${e.response?.status} ${JSON.stringify(e.response?.data)}`)
  })

const claims = (token: string) => JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"))

type Actor = { token: string; id: string }

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    beforeAll(() => {
      installPlainHttpErrors(api)
    })

    const auth = () => getContainer().resolve(Modules.AUTH)
    let publishableKey: string

    beforeEach(async () => {
      const [key] = await getContainer()
        .resolve(Modules.API_KEY)
        .createApiKeys([{ title: "line-5a", type: "publishable", created_by: "line-5a" }])
      publishableKey = key.token
    })

    const actors = {
      customer: {
        path: "/store/customers/me/line",
        headers: (token?: string) => ({
          headers: { "x-publishable-api-key": publishableKey, ...(token ? { authorization: `Bearer ${token}` } : {}) },
        }),
        create: (name: string): Promise<Actor> => plain(async () => {
          const { token, customerId } = await registerCustomer(api, publishableKey, `${name}@example.com`, PASSWORD)
          return { token, id: customerId }
        }),
      },
      affiliate: {
        path: "/affiliate/me/line",
        headers: (token?: string) => ({ headers: token ? { authorization: `Bearer ${token}` } : {} }),
        create: (name: string): Promise<Actor> => plain(async () => {
          const email = `${name}@example.com`
          const { data: reg } = await api.post("/auth/affiliate/emailpass/register", { email, password: PASSWORD })
          const { data } = await api.post(
            "/affiliate/register",
            registerBody(name),
            { headers: { authorization: `Bearer ${reg.token}` } }
          )
          const { data: login } = await api.post("/auth/affiliate/emailpass", { email, password: PASSWORD })
          return { token: login.token, id: data.affiliate.id }
        }),
      },
    } as const

    describe.each(["customer", "affiliate"] as const)("AC-332 เชื่อม LINE ที่ %s (กฎ 10)", (actorType) => {
      const { path, headers, create } = actors[actorType]
      const link = (actor: Actor, payload: Parameters<typeof lineIdToken>[0]) =>
        settle(api.post(path, { id_token: lineIdToken(payload) }, headers(actor.token)))
      const status = (actor: Actor) => settle(api.get(path, headers(actor.token)))
      const lineIdentity = async (sub: string) =>
        (await auth().listProviderIdentities({ provider: "line", entity_id: sub }, { relations: ["auth_identity"] }))[0]

      it("ไม่มี token → 401 (ไม่มี guest)", async () => {
        expect((await settle(api.get(path, headers()))).status).toBe(401)
        expect((await settle(api.post(path, { id_token: lineIdToken({ sub: "U-guest" }) }, headers()))).status).toBe(401)
      })

      it("emailpass เชื่อม → 200 แล้ว POST /auth/<actor>/line ได้ actor นี้, GET = { linked: true, password_login: true }", async () => {
        const actor = await create("line5a-owner")
        expect((await status(actor)).data).toEqual({ linked: false, password_login: true })

        const res = await link(actor, { sub: "U-link", name: "Link Me" })
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ linked: true })

        const login = await settle(api.post(`/auth/${actorType}/line`, { id_token: lineIdToken({ sub: "U-link" }) }))
        expect(login.status).toBe(200)
        expect(claims(login.data.token)).toEqual(
          expect.objectContaining({ actor_id: actor.id, actor_type: actorType, auth_provider: "line" })
        )
        const after = await status(actor)
        expect(after.status).toBe(200)
        expect(after.data).toEqual({ linked: true, password_login: true })
      })

      it("verify ปฏิเสธ → 400 LINE_ID_TOKEN_INVALID ไม่ผูก", async () => {
        const actor = await create("line5a-reject")
        const expired = await link(actor, { sub: "U-expired", exp: Math.floor(Date.now() / 1000) - 60 })
        const tooLong = await settle(api.post(path, { id_token: "x".repeat(4097) }, headers(actor.token)))

        for (const res of [expired, tooLong]) {
          expect(res.status).toBe(400)
          expect(res.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_ID_TOKEN_INVALID" }))
        }
        expect((await status(actor)).data).toEqual({ linked: false, password_login: true })
      })

      it("LINE ผูก actor อื่นแล้ว หรือ actor มี LINE อยู่แล้ว → 400 LINE_ALREADY_LINKED", async () => {
        const first = await create("line5a-first")
        const second = await create("line5a-second")
        expect((await link(first, { sub: "U-taken" })).status).toBe(200)

        const taken = await link(second, { sub: "U-taken" })
        expect(taken.status).toBe(400)
        expect(taken.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_ALREADY_LINKED" }))
        expect((await lineIdentity("U-taken")).auth_identity!.app_metadata).toEqual({ [`${actorType}_id`]: first.id })

        const another = await link(first, { sub: "U-another" })
        expect(another.status).toBe(400)
        expect(another.data).toEqual(expect.objectContaining({ code: "LINE_ALREADY_LINKED" }))
        expect((await lineIdentity("U-another")).auth_identity!.app_metadata ?? {}).toEqual({})
      })

      it("สอง request พร้อมกัน (LINE สองคน actor เดียว) → 200 หนึ่ง 400 หนึ่ง", async () => {
        const actor = await create("line5a-race")
        const results = await Promise.all([link(actor, { sub: "U-race-1" }), link(actor, { sub: "U-race-2" })])

        expect(results.map((r) => r.status).sort()).toEqual([200, 400])
        expect(results.find((r) => r.status === 400)!.data).toEqual(expect.objectContaining({ code: "LINE_ALREADY_LINKED" }))
        const linked = (
          await Promise.all(["U-race-1", "U-race-2"].map(async (sub) => (await lineIdentity(sub)).auth_identity!.app_metadata))
        ).filter((meta) => meta?.[`${actorType}_id`] === actor.id)
        expect(linked).toHaveLength(1)
      })

      // LINE-N2 (qa #818): id_token เดียวกันยิงพร้อมกัน 3 ครั้ง — ได้ 200 หนึ่งครั้ง ที่เหลือเป็น code ของการชน (ไม่ใช่ LINE_ID_TOKEN_INVALID)
      // ทั้ง LINE ที่ยังไม่เคยล็อกอิน (provider สร้าง identity พร้อมกัน) และที่มี identity แล้ว (provider อัปเดตใต้ lock)
      it.each([
        ["LINE ใหม่", false],
        ["LINE ที่มี identity แล้ว", true],
      ])("LINE-N2: id_token เดียวกันพร้อมกัน 3 ครั้ง (%s) → 200 หนึ่ง ที่เหลือ LINE_ALREADY_LINKED/LINE_LINK_BUSY", async (_, existing) => {
        const sub = `U-n2-same-${existing ? "existing" : "new"}`
        const actor = await create(`linen2-same-${existing ? "existing" : "new"}`)
        if (existing) {
          expect((await settle(api.post(`/auth/${actorType}/line`, { id_token: lineIdToken({ sub }) }))).status).toBe(200)
        }
        const results = await Promise.all([1, 2, 3].map(() => link(actor, { sub, name: "Same Token" })))

        expect(results.map((r) => r.status).sort()).toEqual([200, 400, 400])
        for (const res of results.filter((r) => r.status === 400)) {
          expect(res.data).toEqual(expect.objectContaining({ type: "invalid_data" }))
          expect(["LINE_ALREADY_LINKED", "LINE_LINK_BUSY"]).toContain(res.data.code)
        }
        const identities = await auth().listProviderIdentities({ provider: "line", entity_id: sub }, { relations: ["auth_identity"] })
        expect(identities).toHaveLength(1)
        expect(identities[0].auth_identity!.app_metadata).toEqual({ [`${actorType}_id`]: actor.id })
      })

      it("รอ lock `auth-link:<actor>:<id>` เกิน 5 วิ → 400 LINE_LINK_BUSY (ไม่ใช่ 500) และไม่ค้าง lock", async () => {
        const actor = await create("line5a-busy")
        const locking = getContainer().resolve(Modules.LOCKING)
        const key = `auth-link:${actorType}:${actor.id}`
        await locking.acquire(key, { ownerId: "line-5a-test", expire: 30 })

        const busy = await link(actor, { sub: "U-busy" })
        expect(busy.status).toBe(400)
        expect(busy.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_LINK_BUSY" }))

        await locking.release(key, { ownerId: "line-5a-test" })
        expect((await link(actor, { sub: "U-busy" })).status).toBe(200)
      })

      // LINE-N1 (review #810) — identity LINE ต้องมีอยู่ก่อน (ล็อกอินด้วย LINE ครั้งแรก) จึงรู้ key `auth-link:<identity>`
      const existingLineIdentity = async (sub: string) => {
        expect((await settle(api.post(`/auth/${actorType}/line`, { id_token: lineIdToken({ sub }) }))).status).toBe(200)
        return (await lineIdentity(sub)).auth_identity_id!
      }
      const isFree = async (key: string) => {
        const locking = getContainer().resolve(Modules.LOCKING)
        try {
          await locking.acquire(key, { ownerId: "line-n1-probe" })
        } catch {
          return false
        }
        await locking.release(key, { ownerId: "line-n1-probe" })
        return true
      }

      it("LINE-N1: provider รอ lock `auth-link:<identity>` หมดเวลา → 400 LINE_LINK_BUSY (ไม่ใช่ LINE_ID_TOKEN_INVALID) ไม่ผูก", async () => {
        const actor = await create("linen1-provider-busy")
        const identityKey = `auth-link:${await existingLineIdentity("U-f1-provider")}`
        const locking = getContainer().resolve(Modules.LOCKING)
        await locking.acquire(identityKey, { ownerId: "line-n1-test", expire: 30 })

        const busy = await link(actor, { sub: "U-f1-provider" })
        await locking.release(identityKey, { ownerId: "line-n1-test" })

        expect(busy.status).toBe(400)
        expect(busy.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_LINK_BUSY" }))
        expect((await lineIdentity("U-f1-provider")).auth_identity!.app_metadata ?? {}).not.toHaveProperty(`${actorType}_id`)
        expect((await link(actor, { sub: "U-f1-provider" })).status).toBe(200)
      })

      it("LINE-N1: ถือ `auth-link:<identity>` ไม่ได้จนหมดเวลา → 400 LINE_LINK_BUSY และ `auth-link:<actor>` ที่ได้มาแล้วถูกปล่อย", async () => {
        const actor = await create("linen1-partial")
        const identityKey = `auth-link:${await existingLineIdentity("U-f1-partial")}`
        const actorKey = `auth-link:${actorType}:${actor.id}`
        const locking = getContainer().resolve(Modules.LOCKING)
        const original = locking.acquire.bind(locking)
        // จำลองการชนแบบ provider จริง: ถือ key ตามลำดับ ชน key identity แล้ว throw (in-memory ไม่คืน key ที่ได้ไปแล้ว)
        const spy = jest.spyOn(locking, "acquire").mockImplementation(async (keys, args) => {
          for (const key of Array.isArray(keys) ? keys : [keys]) {
            if (key === identityKey) throw new Error(`Failed to acquire lock for key "${key}"`)
            await original(key, args)
          }
        })
        let busy: Res
        try {
          busy = await link(actor, { sub: "U-f1-partial" })
        } finally {
          spy.mockRestore()
        }

        expect(busy.status).toBe(400)
        expect(busy.data).toEqual(expect.objectContaining({ code: "LINE_LINK_BUSY" }))
        expect(await isFree(actorKey)).toBe(true)
        expect(await isFree(identityKey)).toBe(true)
      })

      it("LINE-N1: step หลังตั้ง `<actor>_id` ล้ม → compensation ลบ key ออกจาก DB จริง แล้วเชื่อมใหม่ได้", async () => {
        const actor = await create("linen1-compensate")
        const locking = getContainer().resolve(Modules.LOCKING)
        // step แรกที่ release lock (หลัง set) ล้มหนึ่งครั้ง — compensation ของ step ก่อนหน้าทำงาน
        const spy = jest.spyOn(locking, "release").mockRejectedValueOnce(new Error("LINE-N1 forced release failure"))
        let failed: Res
        try {
          failed = await link(actor, { sub: "U-f1-compensate" })
        } finally {
          spy.mockRestore()
        }

        expect(failed.status).toBe(500)
        const meta = (await lineIdentity("U-f1-compensate")).auth_identity!.app_metadata ?? {}
        expect(meta).not.toHaveProperty(`${actorType}_id`)
        expect(await isFree(`auth-link:${actorType}:${actor.id}`)).toBe(true)
        expect((await status(actor)).data).toEqual({ linked: false, password_login: true })
        expect((await link(actor, { sub: "U-f1-compensate" })).status).toBe(200)
      })
    })

    describe.each([
      ["customer", "affiliate"],
      ["affiliate", "customer"],
    ] as const)("AC-333 ยกเลิกเชื่อม LINE ที่ %s (กฎ 11)", (actorType, otherType) => {
      const { path, headers, create } = actors[actorType]
      const key = `${actorType}_id`
      const linkVia = (type: "customer" | "affiliate", actor: Actor, sub: string) =>
        settle(api.post(actors[type].path, { id_token: lineIdToken({ sub }) }, actors[type].headers(actor.token)))
      const unlink = (token?: string) => settle(api.delete(path, headers(token)))
      const lineIdentity = async (sub: string) =>
        (await auth().listProviderIdentities({ provider: "line", entity_id: sub }, { relations: ["auth_identity"] }))[0]
      const lineLogin = (sub: string) => settle(api.post(`/auth/${actorType}/line`, { id_token: lineIdToken({ sub }) }))

      it("ไม่มี token → 401 (ไม่มี guest)", async () => {
        expect((await unlink()).status).toBe(401)
      })

      it("emailpass + LINE → DELETE 200 ลบ key ของ actor นี้ คง key ของ actor อื่นบน identity เดียวกัน, login LINE ได้ actor_id ว่าง, เชื่อมใหม่ 200", async () => {
        const actor = await create(`line5b-${actorType}`)
        const other = await actors[otherType].create(`line5b-other-${otherType}`)
        expect((await linkVia(actorType, actor, "U-unlink")).status).toBe(200)
        expect((await linkVia(otherType, other, "U-unlink")).status).toBe(200)

        const res = await unlink(actor.token)
        expect(res.status).toBe(200)
        expect(res.data).toEqual({ linked: false })

        const meta = (await lineIdentity("U-unlink")).auth_identity!.app_metadata ?? {}
        expect(meta).not.toHaveProperty(key)
        expect(meta).toEqual({ [`${otherType}_id`]: other.id })
        expect((await settle(api.get(path, headers(actor.token)))).data).toEqual({ linked: false, password_login: true })

        const login = await lineLogin("U-unlink")
        expect(login.status).toBe(200)
        expect(claims(login.data.token)).toEqual(expect.objectContaining({ actor_id: "", actor_type: actorType }))

        expect((await linkVia(actorType, actor, "U-unlink")).status).toBe(200)
        expect((await lineIdentity("U-unlink")).auth_identity!.app_metadata).toEqual({
          [key]: actor.id,
          [`${otherType}_id`]: other.id,
        })
      })

      it("LINE อย่างเดียว → 400 LINE_UNLINK_LAST_METHOD ยังเชื่อมอยู่, password_login = false", async () => {
        const actor = await create(`line5b-only-${actorType}`)
        expect((await linkVia(actorType, actor, "U-only")).status).toBe(200)
        // fixture: ถอด identity emailpass ออก ให้เหลือ LINE เป็นวิธีล็อกอินเดียว (สมัครด้วย LINE ตรงๆ เป็นงานของ LINE-3c/LINE-4)
        const [emailpass] = await auth().listProviderIdentities({
          provider: "emailpass",
          entity_id: `line5b-only-${actorType}@example.com`,
        })
        await auth().deleteAuthIdentities([emailpass.auth_identity_id!])

        const login = await lineLogin("U-only")
        expect(claims(login.data.token)).toEqual(expect.objectContaining({ actor_id: actor.id }))
        const token = login.data.token as string

        const res = await unlink(token)
        expect(res.status).toBe(400)
        expect(res.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_UNLINK_LAST_METHOD" }))
        expect((await lineIdentity("U-only")).auth_identity!.app_metadata).toEqual({ [key]: actor.id })
        expect((await settle(api.get(path, headers(token)))).data).toEqual({ linked: true, password_login: false })
      })

      it("รอ lock `auth-link:<actor>:<id>` เกิน 5 วิ → 400 LINE_LINK_BUSY ยังเชื่อมอยู่ และไม่ค้าง lock", async () => {
        const actor = await create(`line5b-busy-${actorType}`)
        expect((await linkVia(actorType, actor, "U-unlink-busy")).status).toBe(200)
        const locking = getContainer().resolve(Modules.LOCKING)
        const lockKey = `auth-link:${actorType}:${actor.id}`
        await locking.acquire(lockKey, { ownerId: "line-5b-test", expire: 30 })

        const busy = await unlink(actor.token)
        expect(busy.status).toBe(400)
        expect(busy.data).toEqual(expect.objectContaining({ type: "invalid_data", code: "LINE_LINK_BUSY" }))
        expect((await lineIdentity("U-unlink-busy")).auth_identity!.app_metadata).toEqual({ [key]: actor.id })

        await locking.release(lockKey, { ownerId: "line-5b-test" })
        expect((await unlink(actor.token)).status).toBe(200)
      })
    })

    it("กฎ 20d: token customer ใช้ /affiliate/me/line ไม่ได้ และ token affiliate ใช้ /store/customers/me/line ไม่ได้ (401)", async () => {
      const customer = await actors.customer.create("line5b-20d-customer")
      const affiliate = await actors.affiliate.create("line5b-20d-affiliate")
      const body = { id_token: lineIdToken({ sub: "U-20d" }) }
      const cross = [
        [actors.affiliate, customer],
        [actors.customer, affiliate],
      ] as const

      for (const [target, actor] of cross) {
        const config = target.headers(actor.token)
        const results = await Promise.all([
          settle(api.get(target.path, config)),
          settle(api.post(target.path, body, config)),
          settle(api.delete(target.path, config)),
        ])
        expect(results.map((r) => r.status)).toEqual([401, 401, 401])
      }
      expect(await auth().listProviderIdentities({ provider: "line", entity_id: "U-20d" })).toHaveLength(0)
    })

    it("กฎ 20 / D3: LINE เดียวผูกทั้ง customer และ affiliate ได้ (identity เดียว key แยก)", async () => {
      const customer = await actors.customer.create("line5a-both")
      const affiliate = await actors.affiliate.create("line5a-aff-both")
      const idToken = lineIdToken({ sub: "U-both" })

      expect((await settle(api.post(actors.customer.path, { id_token: idToken }, actors.customer.headers(customer.token)))).status).toBe(200)
      expect((await settle(api.post(actors.affiliate.path, { id_token: idToken }, actors.affiliate.headers(affiliate.token)))).status).toBe(200)

      const identities = await auth().listProviderIdentities({ provider: "line", entity_id: "U-both" }, { relations: ["auth_identity"] })
      expect(identities).toHaveLength(1)
      expect(identities[0].auth_identity!.app_metadata).toEqual({ customer_id: customer.id, affiliate_id: affiliate.id })
    })
  },
})
