import { execFileSync } from "child_process"
import { Writable } from "stream"
import { buildJsonLogger, loadOra } from "../json-logger"

// OPS-3 (spec 07 AC-18, ADR-012 ภาคผนวก): log JSON ของ backend มี field `worker_mode` จาก env MEDUSA_WORKER_MODE
// เพื่อให้กฎ alert `Error running event bus worker` กรองเฉพาะ process worker ได้

/** เก็บบรรทัด JSON ที่ logger เขียนออก */
function capture() {
  const lines: Record<string, unknown>[] = []
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      for (const line of chunk.toString().split("\n").filter(Boolean)) {
        lines.push(JSON.parse(line))
      }
      callback()
    },
  })
  return { lines, stream }
}

describe("buildJsonLogger (OPS-3, AC-18)", () => {
  it("log ของ event bus worker บน process worker มี level error และ worker_mode: worker", () => {
    const { lines, stream } = capture()
    const logger = buildJsonLogger({ NODE_ENV: "production", MEDUSA_WORKER_MODE: "worker" }, stream)!

    // เรียกแบบเดียวกับ @medusajs/event-bus-redis 2.22.1 (services/event-bus-redis.js)
    const error = new Error("Connection is closed.")
    logger.error(`Error running event bus worker: ${error.message}`, error)

    expect(lines).toHaveLength(1)
    expect(lines[0]).toEqual(
      expect.objectContaining({
        level: "error",
        worker_mode: "worker",
        message: expect.stringContaining("Error running event bus worker"),
      })
    )
  })

  it("ทุก level มี worker_mode ตาม env (server)", () => {
    const { lines, stream } = capture()
    const logger = buildJsonLogger({ NODE_ENV: "production", MEDUSA_WORKER_MODE: "server" }, stream)!

    logger.info("hello")
    logger.warn("careful")

    expect(lines.map((line) => [line.level, line.worker_mode])).toEqual([
      ["info", "server"],
      ["warn", "server"],
    ])
  })

  it("ไม่ตั้ง MEDUSA_WORKER_MODE → worker_mode: shared (ค่า default ของ workerMode ใน medusa-config)", () => {
    const { lines, stream } = capture()
    const logger = buildJsonLogger({ NODE_ENV: "production" }, stream)!

    logger.info("hello")

    expect(lines[0]).toEqual(expect.objectContaining({ worker_mode: "shared", message: "hello" }))
  })

  // OPS-31 AC-46a: `medusa db:migrate` ตั้ง MEDUSA_WORKER_MODE=server เองก่อนโหลด config และส่งต่อให้ process ลูก
  // (db:migrate:search, db:migrate:scripts) → log ของขั้น migrate ต้องไม่ติด worker_mode: server
  it.each([["db:migrate"], ["db:migrate:search"], ["db:migrate:scripts"], ["db:sync-links"]])(
    "AC-46a คำสั่ง %s → worker_mode: migrate แม้ MEDUSA_WORKER_MODE=server",
    (command) => {
      const { lines, stream } = capture()
      const logger = buildJsonLogger(
        { NODE_ENV: "production", MEDUSA_WORKER_MODE: "server" },
        stream,
        ["/usr/local/bin/node", "/app/node_modules/@medusajs/cli/cli.js", command]
      )!

      logger.info("Running migrations...")

      expect(lines[0]).toEqual(expect.objectContaining({ worker_mode: "migrate" }))
    }
  )

  it("AC-46a `medusa start` ยังได้ worker_mode ตาม env", () => {
    const { lines, stream } = capture()
    const logger = buildJsonLogger({ NODE_ENV: "production", MEDUSA_WORKER_MODE: "server" }, stream, [
      "/usr/local/bin/node",
      "/app/node_modules/.bin/medusa",
      "start",
    ])!

    logger.info("hello")

    expect(lines[0]).toEqual(expect.objectContaining({ worker_mode: "server" }))
  })

  it("development → undefined (ใช้ logger ของ Medusa ตามเดิม: format CLI + spinner)", () => {
    expect(buildJsonLogger({ NODE_ENV: "development", MEDUSA_WORKER_MODE: "worker" })).toBeUndefined()
    expect(buildJsonLogger({})).toBeUndefined()
  })

  // OPS-44 (เช็กลิสต์ bump ข้อ 5): ตั้งแต่ @medusajs/cli 2.22.7 `ora` เป็น ESM-only (^9) — Reporter ของ Medusa ใช้
  // `require("ora").default` และยอมให้เป็น undefined ใน jest; นอก jest (Node 22 require ESM ได้) ต้องได้ function
  it("ora ที่ resolve จาก @medusajs/cli โหลดได้นอก jest และ `.default` เป็น function (ทาง activityLogger)", () => {
    const script = [
      "const { createRequire } = require('module')",
      "const ora = createRequire(require.resolve('@medusajs/cli/package.json'))('ora')",
      "process.stdout.write(typeof ora.default)",
    ].join(";")
    const out = execFileSync(process.execPath, ["-e", script], { cwd: __dirname }).toString()
    expect(out).toBe("function")
  })

  // review #685 nit 1: ตรวจโค้ดของเรา (ไม่ใช่ package) — ต้องหยิบ `.default` ของ module ESM ที่ require ได้ และคืน undefined เมื่อโหลดไม่ได้
  it("loadOra คืน `.default` ของ ora ที่โหลดได้ และ undefined เมื่อ require ล้ม (jest)", () => {
    const spinner = () => undefined
    expect(loadOra(() => ({ default: spinner }))).toBe(spinner)
    expect(
      loadOra(() => {
        throw new Error("Must use import to load ES Module")
      })
    ).toBeUndefined()
  })
})

describe("ลำดับเดียวกับ `medusa start` ที่ไม่ตั้ง NODE_ENV (review #120)", () => {
  const original = { ...process.env }

  afterEach(() => {
    process.env = { ...original }
  })

  it("reporter ถูก require ตอน NODE_ENV ว่าง (IS_DEV) แล้ว config เห็น production → activity/progress/success/failure ไม่ throw", () => {
    const { stream } = capture()
    let logger: ReturnType<typeof buildJsonLogger>
    jest.isolateModules(() => {
      // create-cli.js require reporter ก่อนเลือก command → IS_DEV คำนวณตอนนี้
      process.env.NODE_ENV = ""
      require("@medusajs/cli/dist/reporter")
      // handler ของ start ตั้ง NODE_ENV ||= "production" แล้วจึงโหลด medusa-config
      process.env.NODE_ENV = "production"
      const { buildJsonLogger: build } = require("../json-logger")
      logger = build(process.env, stream)
    })

    expect(() => {
      const id = logger!.activity("Creating server")
      logger!.progress(id, "half")
      logger!.success(id, "done")
      logger!.failure(logger!.activity("again"), "failed")
    }).not.toThrow()
  })
})

describe("medusa-config ส่ง logger ของ OPS-3 ให้ Medusa (top-level `logger` ของ defineConfig)", () => {
  const original = { ...process.env }

  afterEach(() => {
    process.env = { ...original }
  })

  function loadLogger(env: Record<string, string>) {
    Object.assign(process.env, env)
    let config: { logger?: unknown } | undefined
    jest.isolateModules(() => {
      config = require("../../../medusa-config")
    })
    return config!.logger
  }

  it("NODE_ENV ที่ไม่ใช่ development → มี logger", () => {
    expect(loadLogger({ NODE_ENV: "test", MEDUSA_WORKER_MODE: "worker" })).toEqual(
      expect.objectContaining({ error: expect.any(Function), activity: expect.any(Function) })
    )
  })

  it("development → ไม่ตั้ง logger (Medusa ใช้ค่า default)", () => {
    expect(loadLogger({ NODE_ENV: "development" })).toBeUndefined()
  })
})
