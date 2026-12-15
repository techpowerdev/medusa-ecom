import { EventEmitter } from "events"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { guardLineSignupEmail, lockLineSignup } from "../line-signup-guard"
import { LINE_EMAIL_NOT_VERIFIED, LINE_LINK_BUSY } from "../../../../modules/line-auth/errors"

// spec 11 กฎ 22 (ADR-049), AC-367 (LINE-N9): middleware lock ของ POST /store/customers
// ผ่าน guardLineSignupEmail ของจริงก่อน lockLineSignup (WeakMap เดียวกัน) — นับ next แยกต่อ middleware

const IDENTITY_ID = "authid_LINE_N9"
const FIXTURE_EMAIL = "line-n9-fixture@example.com"
const FIXTURE_TOKEN = "line-n9-fixture-token"

type Provider = { provider: string; user_metadata?: Record<string, unknown> | null }
type Job = () => Promise<unknown>
type ExecuteImpl = (key: string, job: Job, opts: unknown) => Promise<unknown>

const flush = () => new Promise<void>((resolve) => setImmediate(resolve))

function setup(opts: { authIdentityId?: string; providers?: Provider[]; execute?: ExecuteImpl }) {
  const retrieveAuthIdentity = jest.fn(async () => ({
    id: opts.authIdentityId,
    provider_identities: opts.providers ?? [],
  }))
  const execute = jest.fn(opts.execute ?? (async (_key: string, job: Job) => job()))
  const logger = { warn: jest.fn(), error: jest.fn(), info: jest.fn(), debug: jest.fn() }
  const req = {
    auth_context: opts.authIdentityId ? { auth_identity_id: opts.authIdentityId, actor_id: "" } : undefined,
    headers: { authorization: `Bearer ${FIXTURE_TOKEN}` },
    body: { email: FIXTURE_EMAIL },
    scope: {
      resolve: (key: string) => {
        if (key === Modules.AUTH) return { retrieveAuthIdentity }
        if (key === Modules.LOCKING) return { execute }
        if (key === ContainerRegistrationKeys.LOGGER) return logger
        throw new Error(`unexpected resolve ${key}`)
      },
    },
  } as any
  const res = Object.assign(new EventEmitter(), { destroyed: false, writableFinished: false }) as any
  const guardNext = jest.fn()
  const lockNext = jest.fn()
  return { req, res, retrieveAuthIdentity, execute, logger, guardNext, lockNext }
}

const lineWithEmail: Provider[] = [{ provider: "line", user_metadata: { email: FIXTURE_EMAIL } }]

async function runGuard(ctx: ReturnType<typeof setup>) {
  await guardLineSignupEmail(ctx.req, ctx.res, ctx.guardNext)
}

describe("line-signup-guard (spec 11 กฎ 22, AC-367)", () => {
  describe("(1) ไม่ใช่ identity LINE → ไม่ lock", () => {
    it("identity emailpass อย่างเดียว: guard next() 1 ครั้ง, lock next() 1 ครั้ง ไม่มีอาร์กิวเมนต์, ไม่เรียก execute", async () => {
      const ctx = setup({
        authIdentityId: IDENTITY_ID,
        providers: [{ provider: "emailpass", user_metadata: null }],
      })
      await runGuard(ctx)
      expect(ctx.guardNext).toHaveBeenCalledTimes(1)
      expect(ctx.guardNext.mock.calls[0]).toEqual([])

      await lockLineSignup(ctx.req, ctx.res, ctx.lockNext)
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0]).toEqual([])
      expect(ctx.execute).not.toHaveBeenCalled()
    })

    it("ไม่มี auth_identity_id: guard ไม่อ่าน identity, next() 1 ครั้งต่อ middleware, ไม่เรียก execute", async () => {
      const ctx = setup({})
      await runGuard(ctx)
      expect(ctx.retrieveAuthIdentity).not.toHaveBeenCalled()
      expect(ctx.guardNext).toHaveBeenCalledTimes(1)
      expect(ctx.guardNext.mock.calls[0]).toEqual([])

      await lockLineSignup(ctx.req, ctx.res, ctx.lockNext)
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0]).toEqual([])
      expect(ctx.execute).not.toHaveBeenCalled()
    })
  })

  describe("(2) identity LINE มีอีเมล → ถือ lock จน response จบ", () => {
    function trackedExecute() {
      const state = { settled: 0, jobPromise: undefined as Promise<unknown> | undefined }
      const impl: ExecuteImpl = async (_key, job) => {
        const p = job()
        state.jobPromise = p
        await p
        state.settled++
      }
      return { state, impl }
    }

    it("execute ด้วย key auth-link:<id> + { timeout: 5, expire: 30 }; job next() 1 ครั้ง; ไม่ settle จนกว่า finish", async () => {
      const { state, impl } = trackedExecute()
      const ctx = setup({ authIdentityId: IDENTITY_ID, providers: lineWithEmail, execute: impl })
      await runGuard(ctx)
      expect(ctx.guardNext).toHaveBeenCalledTimes(1)
      expect(ctx.guardNext.mock.calls[0]).toEqual([])

      let mwSettled = false
      const mw = lockLineSignup(ctx.req, ctx.res, ctx.lockNext).then(() => {
        mwSettled = true
      })
      await flush()

      expect(ctx.execute).toHaveBeenCalledTimes(1)
      expect(ctx.execute.mock.calls[0][0]).toBe(`auth-link:${IDENTITY_ID}`)
      expect(ctx.execute.mock.calls[0][2]).toEqual({ timeout: 5, expire: 30 })
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0]).toEqual([])
      // lock ยังถืออยู่ระหว่างที่ route ทำงาน
      expect(state.settled).toBe(0)
      expect(mwSettled).toBe(false)

      ctx.res.emit("finish")
      await flush()
      expect(state.settled).toBe(1)
      await expect(mw).resolves.toBeUndefined()
      expect(mwSettled).toBe(true)
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.logger.warn).not.toHaveBeenCalled()
    })

    it("identity มีทั้ง line (ไม่มีอีเมล) และ emailpass → guard next() ไม่มีอาร์กิวเมนต์ และยังถือ lock auth-link:<id> (กฎ 22a)", async () => {
      const { state, impl } = trackedExecute()
      const ctx = setup({
        authIdentityId: IDENTITY_ID,
        providers: [
          { provider: "line", user_metadata: { name: "x" } },
          { provider: "emailpass", user_metadata: null },
        ],
        execute: impl,
      })
      await runGuard(ctx)
      expect(ctx.guardNext).toHaveBeenCalledTimes(1)
      expect(ctx.guardNext.mock.calls[0]).toEqual([])

      const mw = lockLineSignup(ctx.req, ctx.res, ctx.lockNext)
      await flush()
      expect(ctx.execute).toHaveBeenCalledTimes(1)
      expect(ctx.execute.mock.calls[0][0]).toBe(`auth-link:${IDENTITY_ID}`)
      expect(ctx.execute.mock.calls[0][2]).toEqual({ timeout: 5, expire: 30 })
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0]).toEqual([])
      expect(state.settled).toBe(0)

      ctx.res.emit("finish")
      await expect(mw).resolves.toBeUndefined()
      expect(state.settled).toBe(1)
    })

    it("client ตัดหลังส่งต่อ: close ก่อน finish → settle ครั้งเดียว ไม่ throw, middleware resolve", async () => {
      const { state, impl } = trackedExecute()
      const ctx = setup({ authIdentityId: IDENTITY_ID, providers: lineWithEmail, execute: impl })
      await runGuard(ctx)

      const mw = lockLineSignup(ctx.req, ctx.res, ctx.lockNext)
      await flush()
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(state.settled).toBe(0)

      expect(() => ctx.res.emit("close")).not.toThrow()
      await flush()
      expect(state.settled).toBe(1)
      expect(() => ctx.res.emit("finish")).not.toThrow()
      await flush()
      expect(state.settled).toBe(1)

      await expect(mw).resolves.toBeUndefined()
      expect(ctx.execute).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.logger.warn).not.toHaveBeenCalled()
    })
  })

  describe("(3) กฎ 22c — รอ lock ไม่ได้ก่อน next()", () => {
    const rejectWith = (message: string): ExecuteImpl => async () => {
      throw new Error(message)
    }

    it.each([
      ["Timed-out acquiring lock.", "lock_timeout"],
      ["Failed to acquire lock for key auth-link:x", "lock_unavailable"],
    ])("execute reject %p → next 1 ครั้งด้วย invalid_data LINE_LINK_BUSY + warn %p", async (message, kind) => {
      const ctx = setup({ authIdentityId: IDENTITY_ID, providers: lineWithEmail, execute: rejectWith(message) })
      await runGuard(ctx)

      await expect(lockLineSignup(ctx.req, ctx.res, ctx.lockNext)).resolves.toBeUndefined()
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      const [err] = ctx.lockNext.mock.calls[0]
      expect(err).toBeInstanceOf(MedusaError)
      expect(err.type).toBe(MedusaError.Types.INVALID_DATA)
      expect(err.code).toBe(LINE_LINK_BUSY)
      expect(ctx.logger.warn).toHaveBeenCalledTimes(1)
      expect(ctx.logger.warn).toHaveBeenCalledWith(`[line-signup] ${kind}`)
    })

    it("execute reject Error('boom') → next 1 ครั้งด้วย error object เดิม (ทาง 500)", async () => {
      const boom = new Error("boom")
      const ctx = setup({
        authIdentityId: IDENTITY_ID,
        providers: lineWithEmail,
        execute: async () => {
          throw boom
        },
      })
      await runGuard(ctx)

      await expect(lockLineSignup(ctx.req, ctx.res, ctx.lockNext)).resolves.toBeUndefined()
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0][0]).toBe(boom)
      expect(ctx.logger.warn).not.toHaveBeenCalled()
    })
  })

  describe("(4) กฎ 22c — error หลัง next()", () => {
    it("job เรียก next() แล้ว execute reject (renewal abort) → middleware resolve, next รวม 1 ครั้ง, warn signup_lock_lost, ไม่ log อีเมล/token", async () => {
      const ctx = setup({
        authIdentityId: IDENTITY_ID,
        providers: lineWithEmail,
        execute: async (_key, job) => {
          void job()
          await flush()
          throw new Error("Lock renewal aborted")
        },
      })
      await runGuard(ctx)

      await expect(lockLineSignup(ctx.req, ctx.res, ctx.lockNext)).resolves.toBeUndefined()
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0]).toEqual([])
      expect(ctx.logger.warn).toHaveBeenCalledTimes(1)
      expect(ctx.logger.warn).toHaveBeenCalledWith("[line-signup] signup_lock_lost")

      const logged = JSON.stringify(
        Object.values(ctx.logger).flatMap((fn) => (fn as jest.Mock).mock.calls)
      )
      expect(logged).not.toContain(FIXTURE_EMAIL)
      expect(logged).not.toContain(FIXTURE_TOKEN)
    })
  })

  describe("(5) กฎ 22d — client ตัดระหว่างรอ lock", () => {
    it.each([["destroyed"], ["writableFinished"]])(
      "res.%s = true ก่อน execute เรียก job → job resolve ทันที, ไม่เรียก next, middleware resolve",
      async (flag) => {
        let jobResult: Promise<unknown> | undefined
        const ctx = setup({
          authIdentityId: IDENTITY_ID,
          providers: lineWithEmail,
          execute: async (_key, job) => {
            ctx.res[flag] = true
            jobResult = job()
            await jobResult
          },
        })
        await runGuard(ctx)

        let jobSettled = false
        const mw = lockLineSignup(ctx.req, ctx.res, ctx.lockNext)
        void jobResult!.then(() => {
          jobSettled = true
        })
        await flush()
        // resolve โดยไม่ต้องมี finish/close
        expect(jobSettled).toBe(true)
        await expect(mw).resolves.toBeUndefined()
        expect(ctx.lockNext).not.toHaveBeenCalled()
        expect(ctx.res.listenerCount("finish")).toBe(0)
        expect(ctx.res.listenerCount("close")).toBe(0)
      }
    )
  })

  describe("(6) กฎ 22b — guard 7d ก่อน lock", () => {
    it("identity LINE ไม่มีอีเมล → guard next ด้วย LINE_EMAIL_NOT_VERIFIED; lockLineSignup ต่อจากนั้นไม่เรียก execute", async () => {
      const ctx = setup({
        authIdentityId: IDENTITY_ID,
        providers: [{ provider: "line", user_metadata: { name: "x" } }],
      })
      await runGuard(ctx)
      expect(ctx.guardNext).toHaveBeenCalledTimes(1)
      const [err] = ctx.guardNext.mock.calls[0]
      expect(err).toBeInstanceOf(MedusaError)
      expect(err.type).toBe(MedusaError.Types.INVALID_DATA)
      expect(err.code).toBe(LINE_EMAIL_NOT_VERIFIED)

      await lockLineSignup(ctx.req, ctx.res, ctx.lockNext)
      expect(ctx.execute).not.toHaveBeenCalled()
      expect(ctx.lockNext).toHaveBeenCalledTimes(1)
      expect(ctx.lockNext.mock.calls[0]).toEqual([])
    })
  })
})
