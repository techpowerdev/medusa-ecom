import path from "path"
import { LOCK_FAILURE } from "../line-link"
import { LOCK_TIMED_OUT } from "../../modules/line-auth/service"

// LINE-F1 (spec 11 Non-functional, review #810/#811): Locking module ไม่มี code ของ error → จับจากข้อความ
// ใช้ provider จริงของ Medusa 2.23.1 (in-memory + redis ที่ client ตอบว่า key ถูกถือ) แทนการพิมพ์ข้อความเอง
const medusaDir = path.dirname(require.resolve("@medusajs/medusa/locking"))
const lockingDir = path.dirname(require.resolve("@medusajs/locking", { paths: [medusaDir] }))
const { InMemoryLockingProvider } = require(path.join(lockingDir, "providers/in-memory.js"))
const RedisLockingProvider = require("@medusajs/medusa/locking-redis").default.services[0]

const heldRedis = () =>
  new RedisLockingProvider(
    { redisClient: { defineCommand: () => undefined, acquireLock: async () => 0, releaseLock: async () => 0 }, logger: undefined },
    {}
  )

const heldInMemory = async () => {
  const provider = new InMemoryLockingProvider()
  await provider.acquire(["auth-link:held"], { ownerId: "someone-else" })
  return provider
}

const messageOf = async (work: Promise<unknown>) => {
  try {
    await work
  } catch (error) {
    return (error as Error).message
  }
  throw new Error("expected the lock call to fail")
}

describe("LOCK_FAILURE (acquireLockStep → LINE_LINK_BUSY)", () => {
  it("จับข้อความ acquire ที่ชน lock ของ in-memory provider", async () => {
    const provider = await heldInMemory()
    expect(await messageOf(provider.acquire(["auth-link:held"], { ownerId: "me" }))).toMatch(LOCK_FAILURE)
  })

  it("จับข้อความ acquire ที่ชน lock ของ redis provider", async () => {
    expect(await messageOf(heldRedis().acquire(["auth-link:held"], { ownerId: "me" }))).toMatch(LOCK_FAILURE)
  })

  it("acquireLockStep ใช้ acquire เท่านั้น — ข้อความ timeout ของ execute ไม่ใช่ทางของ route", () => {
    expect(LOCK_TIMED_OUT).not.toMatch(LOCK_FAILURE)
    expect("Something else broke").not.toMatch(LOCK_FAILURE)
  })
})

describe("LOCK_TIMED_OUT (provider line — locking.execute)", () => {
  it("เท่ากับข้อความ timeout ของ execute ทั้ง in-memory และ redis", async () => {
    const inMemory = await heldInMemory()
    const keepAlive = setInterval(() => undefined, 100)
    try {
      expect(await messageOf(inMemory.execute("auth-link:held", async () => 1, { timeout: 1 }))).toBe(LOCK_TIMED_OUT)
      expect(await messageOf(heldRedis().execute("auth-link:held", async () => 1, { timeout: 1 }))).toBe(LOCK_TIMED_OUT)
    } finally {
      clearInterval(keepAlive)
    }
  })
})
