import { expect, test } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

import { runStepWithScreenshot, StepPage } from "./support/fixtures"

// OPS-N1 (spec 07 กฎข้อ 32, AC-363): ภาพท้าย step เป็น best-effort — ไม่ค้าง/ไม่ทำให้ test ล้ม และไม่บัง error ของ body
// ใช้ page ปลอม (ไม่มี browser — โปรเจกต์ `unit` รันใน job lint-typecheck)

type AttachCall = { name: string; body: string | Buffer; contentType: string }

const PNG = Buffer.from("fake-png")
const NAME = "step-03 กรอกที่อยู่"

const timeoutError = () => {
  const error = new Error(`page.screenshot: Timeout 5000ms exceeded.\n${"x".repeat(1_000)}`)
  error.name = "TimeoutError"
  return error
}

const fakePage = (overrides: Partial<StepPage> & { shotOptions?: { timeout?: number }[] } = {}) => {
  const shotOptions: { timeout?: number }[] = []
  const page: StepPage = {
    url: () => "http://shop.test/th",
    isClosed: () => false,
    screenshot: async (opts) => {
      shotOptions.push(opts)
      return PNG
    },
    ...overrides,
  }
  return { page, shotOptions }
}

const recorder = () => {
  const calls: AttachCall[] = []
  const attach = async (name: string, options: { body: string | Buffer; contentType: string }) => {
    calls.push({ name, ...options })
  }
  return { calls, attach }
}

const settle = (promise: Promise<void>) =>
  promise.then(
    () => ({ ok: true as const, message: "" }),
    (error: Error) => ({ ok: false as const, message: error.message })
  )

test("(1) screenshot หมดเวลา → step ผ่าน แนบ (ไม่มีภาพ) แบบ text/plain และส่ง timeout ≤ 5000", async () => {
  const seen: { timeout?: number }[] = []
  const { page } = fakePage({
    screenshot: async (opts) => {
      seen.push(opts)
      throw timeoutError()
    },
  })
  const { calls, attach } = recorder()

  const result = await settle(runStepWithScreenshot({ page, attach, name: NAME, body: async () => {} }))

  expect(result).toEqual({ ok: true, message: "" })
  expect(seen).toHaveLength(1)
  expect(seen[0].timeout).toBeGreaterThan(0)
  expect(seen[0].timeout).toBeLessThanOrEqual(5_000)
  expect(calls).toHaveLength(1)
  expect(calls[0].name).toBe(`${NAME} (ไม่มีภาพ)`)
  expect(calls[0].contentType).toBe("text/plain")
  expect(String(calls[0].body).length).toBeLessThanOrEqual(300)
  expect(String(calls[0].body)).toContain("TimeoutError")
})

test("(2) body throw + screenshot ล้ม → error ของ body ไม่ถูกบัง", async () => {
  const { page } = fakePage({
    screenshot: async () => {
      throw new Error("shot-B")
    },
  })
  const { attach } = recorder()

  const result = await settle(
    runStepWithScreenshot({
      page,
      attach,
      name: NAME,
      body: async () => {
        throw new Error("body-A")
      },
    })
  )

  expect(result).toEqual({ ok: false, message: "body-A" })
})

test("(3) body throw + screenshot สำเร็จ → reject body-A และแนบ image/png", async () => {
  const { page } = fakePage()
  const { calls, attach } = recorder()

  const result = await settle(
    runStepWithScreenshot({
      page,
      attach,
      name: NAME,
      body: async () => {
        throw new Error("body-A")
      },
    })
  )

  expect(result).toEqual({ ok: false, message: "body-A" })
  expect(calls.map((c) => c.contentType)).toEqual(["image/png"])
})

test("(4) page ปิดแล้ว → ไม่ถ่ายและไม่แนบ", async () => {
  const { page, shotOptions } = fakePage({ isClosed: () => true })
  const { calls, attach } = recorder()

  const result = await settle(runStepWithScreenshot({ page, attach, name: NAME, body: async () => {} }))

  expect(result).toEqual({ ok: true, message: "" })
  expect(shotOptions).toEqual([])
  expect(calls).toEqual([])
})

test("(5) url เป็น about:blank → ไม่ถ่ายและไม่แนบ", async () => {
  let shots = 0
  const { page } = fakePage({
    url: () => "about:blank",
    screenshot: async () => {
      shots++
      return PNG
    },
  })
  const { calls, attach } = recorder()

  await runStepWithScreenshot({ page, attach, name: NAME, body: async () => {} })

  expect(shots).toBe(0)
  expect(calls).toEqual([])
})

test("(6) body ผ่าน + screenshot สำเร็จ → แนบ image/png ชื่อ step-<nn> <title>", async () => {
  const { page } = fakePage()
  const { calls, attach } = recorder()

  await runStepWithScreenshot({ page, attach, name: NAME, body: async () => {} })

  expect(calls).toEqual([{ name: NAME, body: PNG, contentType: "image/png" }])
})

test("(7) fixture step ใน fixtures.ts เรียก runStepWithScreenshot", () => {
  const source = fs.readFileSync(path.join(__dirname, "support", "fixtures.ts"), "utf8")
  const stepFixture = source.slice(source.indexOf("step: async ("), source.indexOf("evidence: async ("))
  expect(stepFixture).toContain("runStepWithScreenshot(")
  expect(stepFixture).toContain("`step-${index} ${title}`")
})
