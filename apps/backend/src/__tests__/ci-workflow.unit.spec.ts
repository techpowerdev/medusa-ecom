import { execFileSync, spawnSync } from "child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs"
import os from "os"
import path from "path"
import { parse } from "yaml"

// OPS-14: ลดเวลา CI ต่อ PR — storefront-e2e รันขนานกับ backend, integration:http แบ่ง shard,
// job `backend-tests` คงไว้เป็นตัวรวมผล และ shard ทุกตัวรวมกันต้องรัน test ครบเท่าเดิม
// OPS-16 (AC-27c): อ่าน ci.yml ด้วย parser YAML (ไม่ผูกกับการจัดย่อหน้า/รูปแบบ needs)
const BACKEND_DIR = path.resolve(__dirname, "../..")
const REPO_DIR = path.resolve(BACKEND_DIR, "../..")
const JEST_BIN = require.resolve("jest/bin/jest")

type Step = {
  id?: string
  name?: string
  uses?: string
  run?: string
  if?: unknown
  shell?: string
  env?: Record<string, string>
  with?: Record<string, string>
  "continue-on-error"?: unknown
}
type Job = {
  needs?: string | string[]
  if?: string
  strategy?: { matrix?: { include?: Record<string, string>[] } }
  steps?: Step[]
}

const ci = parse(readFileSync(path.join(REPO_DIR, ".github/workflows/ci.yml"), "utf8")) as {
  jobs: Record<string, Job>
}
const jobs = ci.jobs

const needsOf = (job: Job): string[] => ([] as string[]).concat(job.needs ?? [])
const stepsOf = (id: string): Step[] => jobs[id]?.steps ?? []
const matrixRuns = (job: Job): string[] => (job.strategy?.matrix?.include ?? []).map((m) => m.run ?? "")
/** index ของ step ที่ `run:` เป็นคำสั่งนี้คำสั่งเดียว */
const runIndex = (steps: Step[], cmd: string) => steps.findIndex((s) => s.run?.trim() === cmd)

/** step ที่ต้องรันทุกครั้งที่ขั้นก่อนหน้าผ่าน และผลไม่ถูกกลืน (ไม่มี if/continue-on-error/|| true) */
function expectUnconditional(step: Step | undefined) {
  expect(step).toBeDefined()
  expect(step).not.toHaveProperty("if")
  expect(step).not.toHaveProperty("continue-on-error")
  expect(step?.run).not.toMatch(/\|\|\s*true/)
}

function listTests(testType: string, shard?: string): string[] {
  const args = [JEST_BIN, "--listTests", ...(shard ? [`--shard=${shard}`] : [])]
  return execFileSync(process.execPath, args, {
    cwd: BACKEND_DIR,
    env: { ...process.env, TEST_TYPE: testType },
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean)
    .sort()
}

describe("OPS-14 ci.yml", () => {
  const shardJobs = Object.keys(jobs).filter((id) =>
    matrixRuns(jobs[id]).some((r) => /test:integration:http --shard=/.test(r))
  )

  // OPS-42: job ที่รัน e2e จริงคือ storefront-e2e-shard (storefront-e2e เป็นตัวรวมผล)
  it("storefront-e2e-shard ไม่รอ job ของ backend tests (รันขนาน)", () => {
    const needs = needsOf(jobs["storefront-e2e-shard"])
    expect(needs).toEqual(expect.arrayContaining(["changes", "lint-typecheck"]))
    expect(needs.filter((n) => /^backend/.test(n))).toEqual([])
  })

  it("integration:http แบ่ง shard ใน matrix และ shard รวมกันครบทุกไฟล์ไม่ซ้ำ", () => {
    const shards = shardJobs
      .flatMap((id) => matrixRuns(jobs[id]))
      .flatMap((r) => [...r.matchAll(/test:integration:http --shard=(\d+)\/(\d+)/g)])
    expect(shards.length).toBeGreaterThan(1)
    const total = Number(shards[0][2])
    expect(shards.map((s) => Number(s[2]))).toEqual(shards.map(() => total))
    expect(shards.map((s) => Number(s[1])).sort()).toEqual(Array.from({ length: total }, (_, i) => i + 1))

    const union = shards.flatMap((s) => listTests("integration:http", `${s[1]}/${s[2]}`)).sort()
    expect(union).toEqual(listTests("integration:http"))
  })

  it("ยังรัน test:unit และ test:integration:modules ใน CI", () => {
    const runs = shardJobs.flatMap((id) => matrixRuns(jobs[id])).join("\n")
    expect(runs).toMatch(/pnpm --filter backend test:unit\b/)
    expect(runs).toMatch(/pnpm --filter backend test:integration:modules\b/)
  })

  it("job backend-tests เป็นตัวรวมผลที่รอทุก shard และ fail เมื่อ shard ไม่ success", () => {
    const job = jobs["backend-tests"]
    expect(job).toBeDefined()
    expect(shardJobs.length).toBeGreaterThan(0)
    expect(needsOf(job)).toEqual(expect.arrayContaining([...shardJobs, "changes"]))
    // !cancelled(): ไม่ถูกข้ามเงียบเมื่อ shard ล้ม แต่ยังเป็น SKIPPED เมื่อ classify-changes ตัดสิน backend=false
    expect(job.if).toMatch(/!cancelled\(\).*needs\.changes\.outputs\.backend == 'true'/)
    const runs = stepsOf("backend-tests").map((s) => s.run ?? "").join("\n")
    expect(runs).toMatch(/exit 1/)
  })
})

// OPS-15 (AC-26): job integration ของ backend เก็บ log ของ test แล้วนับบรรทัด error ของ knex
// ที่เกิดจาก connection ถูก terminate — fail เมื่อ > 0 (แก้ที่ต้นเหตุ ไม่กรอง/ปิด log)
describe("OPS-15 ci.yml นับ log connection ของ knex", () => {
  const steps = stepsOf("backend-suites")
  const countStep = steps.find((s) => /OPS-15/.test(s.name ?? ""))
  const pattern = /grep -c "([^"]+)"/.exec(countStep?.run ?? "")?.[1]

  it("ขั้นรัน test เขียน log ลงไฟล์ (shell: bash = -eo pipefail คง exit code ของ jest)", () => {
    const testStep = steps.find((s) => /matrix\.run/.test(s.run ?? ""))
    expect(testStep?.shell).toBe("bash")
    expect(testStep?.env?.TEST_LOG).toBeDefined()
    expect(testStep?.run).toMatch(/\{ \$\{\{ matrix\.run \}\}; \} 2>&1 \| tee "?\$TEST_LOG"?/)
  })

  it("มีขั้นนับที่รันแม้ test ล้ม และ exit 1 เมื่อจำนวน > 0", () => {
    expect(countStep?.if).toBe("${{ !cancelled() }}")
    expect(pattern).toMatch(/ended unexpectedly/)
    expect(countStep?.run).toMatch(/-gt 0/)
    expect(countStep?.run).toMatch(/exit 1/)
  })

  it("สตริงที่นับไม่อยู่ในโค้ดส่วนอื่น (ไม่แก้ด้วยการกรอง/ปิด log)", () => {
    const out = execFileSync("git", ["grep", "-l", "-F", pattern ?? "", "--", ".", ":!docs"], {
      cwd: REPO_DIR,
      encoding: "utf8",
    })
      .split("\n")
      .filter(Boolean)
    expect(out).toEqual([".github/workflows/ci.yml"])
  })
})

// OPS-12 (AC-19): job docker-worker-mode รัน smoke ของ Redis event bus ขาด (OPS-8) หลัง smoke worker mode (OPS-1)
// ขั้นที่ไม่มี `if:` รันเฉพาะเมื่อขั้นก่อนหน้าผ่าน และ script exit ≠ 0 → job ล้ม
describe("OPS-12 ci.yml รัน smoke-redis-outage.sh", () => {
  const steps = stepsOf("docker-worker-mode")
  const worker = runIndex(steps, "tools/ops/smoke-worker-mode.sh")
  const outage = runIndex(steps, "tools/ops/smoke-redis-outage.sh")

  it("มีขั้นรัน tools/ops/smoke-redis-outage.sh หลัง tools/ops/smoke-worker-mode.sh", () => {
    expect(worker).toBeGreaterThanOrEqual(0)
    expect(outage).toBeGreaterThan(worker)
  })

  it("ขั้น smoke-redis-outage ไม่ถูกข้ามหรือกลืนผล (ไม่มี if, continue-on-error หรือ || true)", () => {
    // review #172: `if: false` ทำให้ขั้นถูกข้ามแต่ job ยังเขียว
    expectUnconditional(steps[outage])
  })
})

// OPS-16 (AC-27a): lint-typecheck รัน check-stripe-events.sh ตัวจริงกับไฟล์ของ repo (ค่า default ของ script)
// ไม่ใช่แค่ test ของ script
describe("OPS-16 ci.yml ตรวจ Stripe events ตัวจริง", () => {
  const steps = stepsOf("lint-typecheck")

  it("มีขั้นรัน tools/ci/check-stripe-events.sh (ไม่มี argument = docs/ops/production.md × ci.yml)", () => {
    expect(runIndex(steps, "tools/ci/check-stripe-events.test.sh")).toBeGreaterThanOrEqual(0)
    expectUnconditional(steps[runIndex(steps, "tools/ci/check-stripe-events.sh")])
  })
})

// OPS-16 (AC-27b): storefront-e2e cache browser ของ Playwright (key มีเวอร์ชัน @playwright/test จาก lockfile)
// cache hit → ติดตั้งเฉพาะ system deps ไม่ดาวน์โหลด browser ซ้ำ
describe("OPS-16 ci.yml cache browser ของ Playwright", () => {
  const steps = stepsOf("storefront-e2e-shard")
  const cacheIdx = steps.findIndex((s) => /^actions\/cache@/.test(s.uses ?? ""))
  const cache = steps[cacheIdx]
  const versionStepId = /steps\.([\w-]+)\.outputs\.version/.exec(cache?.with?.key ?? "")?.[1]
  const versionStep = steps.find((s) => s.id === versionStepId)
  const installs = steps
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => /playwright install/.test(s.run ?? ""))
  const hit = `steps.${cache?.id}.outputs.cache-hit`

  it("cache โฟลเดอร์ ms-playwright ด้วย key ที่มีเวอร์ชันจาก step ที่อ่าน pnpm-lock.yaml", () => {
    expect(cache?.with?.path).toMatch(/ms-playwright/)
    expect(versionStep?.run).toMatch(/pnpm-lock\.yaml/)
  })

  it("step อ่านเวอร์ชันได้ค่าเดียวกับ @playwright/test ของ storefront", () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "ops16-"))
    try {
      const out = path.join(tmp, "out")
      execFileSync("bash", ["-eo", "pipefail", "-c", versionStep?.run ?? "exit 1"], {
        cwd: REPO_DIR,
        env: { ...process.env, GITHUB_OUTPUT: out },
      })
      const pkg = JSON.parse(readFileSync(path.join(REPO_DIR, "apps/storefront/package.json"), "utf8"))
      expect(readFileSync(out, "utf8")).toBe(`version=${pkg.devDependencies["@playwright/test"]}\n`)
    } finally {
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it("cache miss → install --with-deps; cache hit → install-deps เท่านั้น (หลัง restore cache)", () => {
    expect(installs.length).toBe(2)
    for (const { i } of installs) expect(i).toBeGreaterThan(cacheIdx)
    const miss = installs.find(({ s }) => s.if === `${hit} != 'true'`)?.s
    const onHit = installs.find(({ s }) => s.if === `${hit} == 'true'`)?.s
    expect(miss?.run).toMatch(/playwright install --with-deps chromium/)
    expect(onHit?.run).toMatch(/playwright install-deps chromium/)
    expect(onHit?.run).not.toMatch(/playwright install(?!-deps)/)
  })
})

// OPS-27 (AC-42a): `medusa build` ที่ไม่ตั้ง NODE_ENV ได้ admin แบบ development (stack trace ในหน้า error — qa ADM-22)
// → ตั้ง NODE_ENV=production เฉพาะขั้น build (Dockerfile, CI, คำสั่ง prod-like ใน CLAUDE.md); install/deploy ไม่เปลี่ยน
// Dockerfile: guard ตอนโหลด config ได้ placeholder inline ในบรรทัด build เท่านั้น (Q-O6 = ก) ไม่ปิด guard ของ provider ทดสอบ
describe("OPS-27 build backend ด้วย NODE_ENV=production", () => {
  const dockerfile = readFileSync(path.join(BACKEND_DIR, "Dockerfile"), "utf8")
  /** คำสั่ง Dockerfile แบบ logical line (รวมบรรทัดที่ต่อด้วย `\`, ตัด comment) แยกตาม stage */
  const stages: Record<string, string[]> = {}
  let stage = ""
  for (const line of dockerfile.replace(/\\\r?\n/g, " ").split("\n")) {
    const text = line.trim()
    if (!text || text.startsWith("#")) continue
    const from = /^FROM\s+\S+\s+AS\s+(\S+)/i.exec(text)
    if (from) stage = from[1]
    ;(stages[stage] ??= []).push(text)
  }
  const runs = (name: string, pattern: RegExp) =>
    (stages[name] ?? []).filter((l) => /^RUN\s/.test(l) && pattern.test(l))
  const [buildRun] = runs("build", /pnpm --filter @dtc\/backend build/)
  // คำ placeholder ประกอบจากส่วนย่อย: CI ตรวจว่า /app ของ image ไม่มีคำนี้ (AC-42b) — หลัง OPS-29 ไฟล์ test ไม่เข้า image แล้ว
  // แต่ .medusa/server ของ build ในเครื่อง/CI ยังมีไฟล์ test ที่ compile แล้ว จึงคงการประกอบคำไว้
  const PLACEHOLDER = ["build", "only"].join("-")

  it("Dockerfile stage build: บรรทัด RUN ที่ build backend ตั้ง NODE_ENV=production inline ก่อน pnpm", () => {
    expect(runs("build", /pnpm --filter @dtc\/backend build/)).toHaveLength(1)
    expect(buildRun).toMatch(/^RUN\s+(\S+=\S+\s+)*NODE_ENV=production\s+(\S+=\S+\s+)*pnpm --filter @dtc\/backend build/)
  })

  it("Dockerfile: pnpm install และ deploy --prod ไม่ได้รับ NODE_ENV; stage base/build ไม่มี ENV/ARG NODE_ENV", () => {
    const install = runs("build", /pnpm install/)
    const deploy = runs("build", /deploy --prod/)
    expect(install).toHaveLength(1)
    expect(deploy).toHaveLength(1)
    for (const l of [...install, ...deploy]) expect(l).not.toMatch(/NODE_ENV/)
    for (const name of ["base", "build"]) {
      expect(stages[name]?.length).toBeGreaterThan(0)
      expect(stages[name].filter((l) => /^(ENV|ARG)\s/i.test(l) && /NODE_ENV/.test(l))).toEqual([])
    }
  })

  it("Dockerfile: placeholder ของ guard อยู่ในบรรทัด build (ข้อความมีคำ placeholder) และไม่มีตัวแปรปิด guard ของ provider ทดสอบ", () => {
    const value = (name: string) => new RegExp(`(?:^|\\s)${name}=(\\S+)`).exec(buildRun ?? "")?.[1]
    for (const name of ["AFFILIATE_TOKEN_SECRET", "RESEND_API_KEY", "RESEND_FROM_EMAIL"]) {
      expect(value(name)).toContain(PLACEHOLDER)
    }
    expect(value("STOREFRONT_URL")).toMatch(new RegExp(`^http://[^/\\s]*${PLACEHOLDER}[^/\\s]*\\.invalid/?$`))
    expect(value("EVOUCHER_ENCRYPTION_KEY")).toMatch(/^[0-9a-f]{64}$/)
    // AC-42a(1): ทั้งไฟล์ (รวม comment) ไม่มีชื่อตัวแปรนี้ — มีเฉพาะใน CI (ADR-010 ข้อ 4)
    expect(dockerfile).not.toMatch(/ALLOW_TEST_PROVIDERS/)
  })

  it("Dockerfile stage runtime: ENV NODE_ENV=production และไม่มีคำ placeholder", () => {
    expect(stages.runtime).toContain("ENV NODE_ENV=production")
    expect(stages.runtime.join("\n")).not.toContain(PLACEHOLDER)
  })

  it("ci.yml storefront-e2e-shard: build backend ด้วย NODE_ENV=production เฉพาะบรรทัดนั้น (job env ไม่มี NODE_ENV) แล้วตรวจ bundle ก่อน medusa start", () => {
    const job = jobs["storefront-e2e-shard"] as Job & { env?: Record<string, string> }
    expect(job).toBeDefined()
    expect(job.env ?? {}).not.toHaveProperty("NODE_ENV")
    const step = stepsOf("storefront-e2e-shard").find((s) => /pnpm --filter backend build/.test(s.run ?? ""))
    const lines = (step?.run ?? "").split("\n").map((l) => l.trim())
    const build = lines.findIndex((l) => /pnpm --filter backend build/.test(l))
    expect(lines[build]).toMatch(/^NODE_ENV=production pnpm --filter backend build/)
    const check = lines.findIndex((l) => /Development Mode/.test(l))
    const start = lines.findIndex((l) => /medusa start/.test(l))
    expect(check).toBeGreaterThan(build)
    expect(start).toBeGreaterThan(check)
  })

  it("ci.yml docker-worker-mode: ตรวจ image ว่า admin ไม่มี Development Mode และไม่มีคำ placeholder (หลัง build image)", () => {
    const steps = stepsOf("docker-worker-mode")
    const worker = runIndex(steps, "tools/ops/smoke-worker-mode.sh")
    const idx = steps.findIndex((s) => /Development Mode/.test(s.run ?? "") && (s.run ?? "").includes(PLACEHOLDER))
    expect(idx).toBeGreaterThan(worker)
    expectUnconditional(steps[idx])
  })

  it("CLAUDE.md: คำสั่ง prod-like build ด้วย NODE_ENV=production", () => {
    const claude = readFileSync(path.join(REPO_DIR, "CLAUDE.md"), "utf8")
    const lines = claude.split("\n").filter((l) => /# prod-like/.test(l))
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatch(/NODE_ENV=production pnpm --filter backend build/)
  })
})

// OPS-28 (AC-43b): ขั้นตรวจ "ต้องไม่พบ" ต้อง fail-closed — `if grep …` ถือ grep error (rc ≥ 2) เป็น "ไม่พบ" แล้วผ่านเงียบ
// จึงใช้ tools/ci/assert-absent.sh (ผ่านเฉพาะ rc 1) ทั้ง 3 จุด และขั้นนับของ OPS-15 ล้มเมื่อไม่มี log
describe("OPS-28 ขั้นตรวจใน ci.yml ล้มเมื่อ grep error (fail-closed)", () => {
  const PLACEHOLDER = ["build", "only"].join("-")
  const callsAssertAbsent = (run: string | undefined, text: string) =>
    (run ?? "").split("\n").some((l) => /assert-absent\.sh\b/.test(l) && l.includes(`"${text}"`))

  it("ไม่มี run ใดในทุก job ที่ใช้รูป `if grep` / `if ! grep`", () => {
    const runs = Object.values(jobs).flatMap((job) => [
      ...(job.steps ?? []).map((s) => s.run ?? ""),
      ...matrixRuns(job),
    ])
    expect(runs.length).toBeGreaterThan(0)
    expect(runs.filter((r) => /\bif\s+!?\s*grep\b/.test(r))).toEqual([])
  })

  it("docker-worker-mode: step ตรวจ image mount tools/ci แบบ read-only แล้วเรียก assert-absent.sh กับ Development Mode และคำ placeholder", () => {
    const step = stepsOf("docker-worker-mode").find((s) => /medusa-ecom-backend:local/.test(s.run ?? ""))
    expect(step?.run).toMatch(/-v\s+"?\$(PWD|\{?GITHUB_WORKSPACE\}?)\/tools\/ci:\/ci:ro"?/)
    expect(callsAssertAbsent(step?.run, "Development Mode")).toBe(true)
    expect(callsAssertAbsent(step?.run, PLACEHOLDER)).toBe(true)
    expectUnconditional(step)
  })

  it("storefront-e2e-shard: เรียก assert-absent.sh กับ Development Mode หลังบรรทัด build และก่อน medusa start", () => {
    const step = stepsOf("storefront-e2e-shard").find((s) => /pnpm --filter backend build/.test(s.run ?? ""))
    const lines = (step?.run ?? "").split("\n")
    const build = lines.findIndex((l) => /pnpm --filter backend build/.test(l))
    const check = lines.findIndex((l) => callsAssertAbsent(l, "Development Mode"))
    const start = lines.findIndex((l) => /medusa start/.test(l))
    expect(build).toBeGreaterThanOrEqual(0)
    expect(check).toBeGreaterThan(build)
    expect(start).toBeGreaterThan(check)
  })

  it("OPS-15: ขั้นนับไม่ใช้ `|| true` และตรวจว่ามีไฟล์ $TEST_LOG ก่อนนับ", () => {
    const run = stepsOf("backend-suites").find((s) => /OPS-15/.test(s.name ?? ""))?.run ?? ""
    expect(run).not.toMatch(/\|\|\s*true/)
    const exists = run.search(/\[\s+(!\s+)?-[efrs]\s+"\$TEST_LOG"\s+\]/)
    expect(exists).toBeGreaterThanOrEqual(0)
    expect(exists).toBeLessThan(run.search(/grep -c/))
  })

  it("lint-typecheck: รัน tools/ci/assert-absent.test.sh", () => {
    expect(runIndex(stepsOf("lint-typecheck"), "tools/ci/assert-absent.test.sh")).toBeGreaterThanOrEqual(0)
  })

  // nit review #403: รันเนื้อ step จริงด้วย shell default ของ Actions (`bash -e`) — grep error (rc ≥ 2) ต้องล้ม ไม่นับเป็น 0
  it("OPS-15: เนื้อ step ล้มเมื่อ grep คืน rc ≥ 2 หรือไม่มี log; log ว่างผ่าน; พบข้อความล้ม", () => {
    const step = stepsOf("backend-suites").find((s) => /OPS-15/.test(s.name ?? ""))
    expect(step?.shell).toBeUndefined()
    const tmp = mkdtempSync(path.join(os.tmpdir(), "ops29-ops15-"))
    const runWith = (testLog: string) => {
      const r = spawnSync("bash", ["-e", "-c", step?.run ?? "exit 1"], {
        env: { ...process.env, TEST_LOG: testLog },
        encoding: "utf8",
      })
      return { status: r.status, out: `${r.stdout}${r.stderr}` }
    }
    try {
      const dir = path.join(tmp, "dir.log")
      mkdirSync(dir) // grep -c กับ directory → rc 2
      const empty = path.join(tmp, "empty.log")
      writeFileSync(empty, "PASS a.spec.ts\n")
      const bad = path.join(tmp, "bad.log")
      // ข้อความที่นับอ่านจาก step (ห้ามเขียนตรงในโค้ด — test OPS-15 ตรวจว่ามีเฉพาะใน ci.yml)
      const counted = /grep -c "([^"]+)"/.exec(step?.run ?? "")?.[1]
      expect(counted).toBeDefined()
      writeFileSync(bad, `${counted}\n`)

      const grepError = runWith(dir)
      expect(grepError.status).not.toBe(0)
      expect(grepError.out).toContain("::error::")
      const missing = runWith(path.join(tmp, "missing.log"))
      expect(missing.status).not.toBe(0)
      expect(missing.out).toContain("::error::")
      expect(runWith(empty).status).toBe(0)
      expect(runWith(bad).status).not.toBe(0)
    } finally {
      rmSync(tmp, { recursive: true, force: true })
    }
  })
})

// OPS-29 (AC-44a): Compiler ของ Medusa ไม่ข้าม `__tests__` → ไฟล์ test ถูก compile ลง .medusa/server แล้วเข้า image
// แก้ที่ build context (.dockerignore) ไม่แตะ tsconfig.json (typecheck ใช้ร่วม) และ CI ตรวจ image แบบ fail-closed
describe("OPS-29 image ไม่มีไฟล์ test ที่ compile แล้ว", () => {
  const dockerignore = readFileSync(path.join(REPO_DIR, ".dockerignore"), "utf8")
    .split("\n")
    .map((l) => l.trim())
  const imageStep = () => stepsOf("docker-worker-mode").find((s) => /medusa-ecom-backend:local/.test(s.run ?? ""))

  it(".dockerignore ตัด __tests__ ใต้ apps/backend/src และ apps/backend/integration-tests ออกจาก build context", () => {
    expect(dockerignore).toContain("apps/backend/src/**/__tests__")
    expect(dockerignore).toContain("apps/backend/integration-tests")
  })

  it("tsconfig.json ของ backend: exclude ไม่มี __tests__/spec (typecheck ยังตรวจไฟล์ test)", () => {
    const tsconfig = readFileSync(path.join(BACKEND_DIR, "tsconfig.json"), "utf8")
    const exclude = /"exclude"\s*:\s*\[([^\]]*)\]/.exec(tsconfig)?.[1]
    expect(exclude).toBeDefined()
    expect(exclude).toMatch(/node_modules/)
    expect(exclude).not.toMatch(/__tests__|spec/)
  })

  it("docker-worker-mode: step ตรวจ image ตรวจ __tests__/*.spec.js ใน /app (ยกเว้น node_modules) และยืนยันว่า /app/src/api, /app/src/modules มีอยู่", () => {
    const run = imageStep()?.run ?? ""
    expect(run).toMatch(/find \/app\b[^\n]*-path \/app\/node_modules -prune/)
    expect(run).toMatch(/-name __tests__/)
    expect(run).toMatch(/-name "\*\.spec\.js"/)
    expect(run).toMatch(/test -d \/app\/src\/api\b/)
    expect(run).toMatch(/test -d \/app\/src\/modules\b/)
    // fail-closed: ผล find เก็บด้วย command substitution ตรงๆ (set -e ล้มเมื่อ find error) ไม่ผ่าน pipe ที่กลืน exit code
    expect(run).toMatch(/set -eu/)
    expect(run).toMatch(/=\$\(find \/app\b[^)|]*\)/)
    expectUnconditional(imageStep())
  })
})

// OPS-30 (spec 07 AC-45c): server ที่ LOG_LEVEL ค่าเริ่มต้นของ compose prod ต้องเขียน access log
// ยิง route ที่ไม่ใช่ /health (Medusa ข้าม access log ของ /health เสมอ) แล้วหาบรรทัดที่มี request_id + status
describe("OPS-30 docker-worker-mode ตรวจ access log ของ server", () => {
  const steps = stepsOf("docker-worker-mode")
  const idx = steps.findIndex((s) => /\/admin\/users\/me/.test(s.run ?? ""))
  const run = steps[idx]?.run ?? ""

  it("มี step หลัง smoke-worker-mode.sh ที่รันทุกครั้ง (ไม่มี if/continue-on-error/|| true)", () => {
    expect(idx).toBeGreaterThan(runIndex(steps, "tools/ops/smoke-worker-mode.sh"))
    expectUnconditional(steps[idx])
  })

  it("ใช้ LOG_LEVEL ค่าเริ่มต้นของ docker-compose.prod.yml (unset และไม่ตั้งค่าเองที่ step/job)", () => {
    expect(run).toMatch(/\bunset\b[^\n]*\bLOG_LEVEL\b/)
    expect(run).not.toMatch(/LOG_LEVEL=/)
    expect(steps[idx]?.env ?? {}).not.toHaveProperty("LOG_LEVEL")
    expect((jobs["docker-worker-mode"] as { env?: Record<string, string> }).env ?? {}).not.toHaveProperty("LOG_LEVEL")
    expect(run).toMatch(/-f docker-compose\.prod\.yml/)
  })

  it("ยิง GET /admin/users/me ไม่มี token ต้องได้ 401 และไม่ใช้ /health", () => {
    expect(run).not.toMatch(/\/health/)
    expect(run).not.toMatch(/authorization|x-publishable-api-key/i)
    expect(run).toMatch(/!= 401/)
  })

  it("หาบรรทัด access log ที่มี request_id, path และ status 401 แบบ fail-closed (grep error = ล้ม) แล้ว down -v", () => {
    expect(run).toMatch(/grep -c -E '"request_id":[^']*"path":"\/admin\/users\/me"[^']*"status":401'/)
    expect(run).toMatch(/-ge 2/)
    expect(run).toMatch(/exit 1/)
    expect(run).toMatch(/trap [^\n]*down -v/)
  })
})

// OPS-42 (spec 07 กฎข้อ 23, AC-56; ADR-037 ข้อ 1–2): e2e ของ storefront แบ่ง 6 shard (stack ของตัวเองต่อ runner)
// `storefront-e2e` (id เดิม = ชื่อ check ของด่าน merge) เป็นตัวรวมผลแบบ backend-tests และตัดสิน webhook Stripe (spec 06 AC-10)
describe("OPS-42 ci.yml storefront-e2e แบ่ง shard + job รวม", () => {
  type FullJob = Job & {
    name?: string
    services?: Record<string, unknown>
    env?: Record<string, string>
    strategy?: { "fail-fast"?: boolean; matrix?: { shard?: number[] } }
  }
  const shardJob = jobs["storefront-e2e-shard"] as FullJob | undefined
  const aggJob = jobs["storefront-e2e"] as FullJob | undefined
  const shardSteps = stepsOf("storefront-e2e-shard")
  const aggSteps = stepsOf("storefront-e2e")
  const uploads = (steps: Step[]) => steps.filter((s) => /^actions\/upload-artifact@/.test(s.uses ?? ""))
  const allSteps = Object.values(jobs).flatMap((j) => j.steps ?? [])
  const decisionIdx = aggSteps.findIndex((s) => /needs\.storefront-e2e-shard\.result/.test(`${s.run ?? ""}${JSON.stringify(s.env ?? {})}`))
  const callsAssertAbsent = (s: Step, text: string) =>
    (s.run ?? "").split("\n").some((l) => /tools\/ci\/assert-absent\.sh\b/.test(l) && l.includes(text))
  /** เงื่อนไข `if` ของ step อ้าง env ของ job รวมที่มาจาก secret Stripe */
  const ifStripeSecret = (s: Step | undefined) => {
    const name = /env\.(\w+)/.exec(String(s?.if ?? ""))?.[1]
    return !!name && /secrets\.STRIPE_TEST_API_KEY/.test(aggJob?.env?.[name] ?? "")
  }

  it("(a) storefront-e2e-shard: matrix shard [1..6], fail-fast false, --shard=${{ matrix.shard }}/N และ name .../N (N = จำนวน shard)", () => {
    expect(shardJob).toBeDefined()
    expect(shardJob?.strategy?.["fail-fast"]).toBe(false)
    const shards = shardJob?.strategy?.matrix?.shard ?? []
    // Q-R51-CI-1 (owner 2026-11-30): 4 → 6 shard
    expect(shards).toEqual([1, 2, 3, 4, 5, 6])
    expect(shardJob?.name).toBe(`storefront-e2e (shard \${{ matrix.shard }}/${shards.length})`)
    const test = shardSteps.find((s) => /pnpm --filter storefront test:e2e\b/.test(s.run ?? ""))
    expect(test?.run).toMatch(/--project=chromium(\s|$)/)
    // XP-N36 (spec 12 AC-477 (2)): spec ที่เขียนค่าตั้ง affiliate_setting อยู่ใน project แยก — ต้องรันใน CI ด้วย
    expect(test?.run).toMatch(/--project=chromium-affiliate-settings(\s|$)/)
    const n = /--shard=\$\{\{ matrix\.shard \}\}\/(\d+)/.exec(test?.run ?? "")?.[1]
    expect(Number(n)).toBe(shards.length)
    expectUnconditional(test)
  })

  it("(a) storefront-e2e-shard: services postgres/redis, needs changes + lint-typecheck (ไม่รอ backend*), if code == 'true'", () => {
    expect(Object.keys(shardJob?.services ?? {})).toEqual(expect.arrayContaining(["postgres", "redis"]))
    const needs = needsOf(shardJob ?? {})
    expect(needs).toEqual(expect.arrayContaining(["changes", "lint-typecheck"]))
    expect(needs.filter((n) => /^backend/.test(n))).toEqual([])
    expect(shardJob?.if).toMatch(/needs\.changes\.outputs\.code == 'true'/)
    expect(shardJob?.name).not.toBe("storefront-e2e")
  })

  it("(b) storefront-e2e: ไม่มี name/strategy/services; needs shard + changes; if !cancelled() && code == 'true'", () => {
    expect(aggJob).toBeDefined()
    for (const key of ["name", "strategy", "services"]) expect(aggJob).not.toHaveProperty(key)
    expect(needsOf(aggJob ?? {})).toEqual(expect.arrayContaining(["storefront-e2e-shard", "changes"]))
    expect(aggJob?.if).toMatch(/!cancelled\(\).*needs\.changes\.outputs\.code == 'true'/)
  })

  it("(b) storefront-e2e: ขั้นตัดสินอ่าน needs.storefront-e2e-shard.result แล้ว exit 1 เมื่อไม่ใช่ success (ไม่มีทางกลืนผล)", () => {
    expect(decisionIdx).toBeGreaterThanOrEqual(0)
    const step = aggSteps[decisionIdx]
    expectUnconditional(step)
    expect(step.run).toMatch(/exit 1/)
    // รันเนื้อ step จริง: success → 0; ผลอื่นทุกแบบ → ล้ม (shard ล้ม/cancel/ถูกข้ามเพราะ lint-typecheck ล้ม)
    const envName = Object.entries(step.env ?? {}).find(([, v]) => /needs\.storefront-e2e-shard\.result/.test(v))?.[0]
    expect(envName).toBeDefined()
    const run = (result: string) =>
      spawnSync("bash", ["-e", "-c", step.run ?? "exit 1"], { env: { ...process.env, [envName ?? ""]: result } }).status
    expect(run("success")).toBe(0)
    for (const r of ["failure", "cancelled", "skipped", ""]) expect({ r, status: run(r) }).toEqual({ r, status: 1 })
  })

  it("(c) artifact ของ job shard ชื่อมี ${{ matrix.shard }} และเก็บ 14 วัน; ไม่มี artifact ชื่อ e2e-evidence เดี่ยว", () => {
    const up = uploads(shardSteps)
    expect(up.map((s) => s.with?.name)).toEqual(expect.arrayContaining(["e2e-evidence-${{ matrix.shard }}"]))
    for (const s of up) {
      expect(s.with?.name).toContain("${{ matrix.shard }}")
      expect(String(s.with?.["retention-days"])).toBe("14")
    }
    expect(uploads(allSteps).filter((s) => s.with?.name === "e2e-evidence")).toEqual([])
  })

  it("(d) ไม่มี upload-artifact ที่ path มี stripe-listen.log (บรรทัด Ready มี signing secret)", () => {
    expect(uploads(allSteps).length).toBeGreaterThan(0)
    expect(uploads(allSteps).filter((s) => /stripe-listen\.log/.test(s.with?.path ?? ""))).toEqual([])
  })

  it("(d) shard: step กรองบรรทัด webhook และ upload e2e-stripe-webhooks-${{ matrix.shard }} มีเงื่อนไข env.STRIPE_API_KEY != ''", () => {
    // step ที่อ่าน /tmp/stripe-listen.log แล้วเขียนลงโฟลเดอร์ที่อัปโหลด (ไม่ใช่ step เปิด stripe listen)
    const filter = shardSteps.find((s) => /grep\b[^\n]*payment_intent\\?\.succeeded/.test(s.run ?? "") && /stripe-listen\.log/.test(s.run ?? ""))
    const upload = uploads(shardSteps).find((s) => s.with?.name === "e2e-stripe-webhooks-${{ matrix.shard }}")
    for (const s of [filter, upload]) {
      expect(s).toBeDefined()
      expect(String(s?.if)).toContain("env.STRIPE_API_KEY != ''")
    }
    // ไม่ใช้ `if grep` / `|| true` — grep error (ไม่มี log) ต้องล้ม (OPS-28)
    expect(filter?.run).not.toMatch(/\|\|\s*true/)
  })

  it("(d) job รวม: checkout + assert-absent.sh (whsec_, sk_test_) ก่อน check-stripe-webhooks.sh โดยทั้งสองมีเงื่อนไข secret Stripe", () => {
    const checkout = aggSteps.findIndex((s) => /^actions\/checkout@/.test(s.uses ?? ""))
    const whsec = aggSteps.findIndex((s) => callsAssertAbsent(s, "whsec_"))
    const sk = aggSteps.findIndex((s) => callsAssertAbsent(s, "sk_test_"))
    const check = aggSteps.findIndex((s) => /tools\/ci\/check-stripe-webhooks\.sh\b/.test(s.run ?? ""))
    expect(checkout).toBeGreaterThanOrEqual(0)
    expect(whsec).toBeGreaterThan(checkout)
    expect(sk).toBeGreaterThan(checkout)
    expect(check).toBeGreaterThan(Math.max(whsec, sk))
    for (const i of [whsec, sk, check]) expect({ i, ok: ifStripeSecret(aggSteps[i]) }).toEqual({ i, ok: true })
    const download = aggSteps.find((s) => /^actions\/download-artifact@/.test(s.uses ?? "") && /e2e-stripe-webhooks-/.test(s.with?.pattern ?? ""))
    expect(ifStripeSecret(download)).toBe(true)
    // ขั้นรวมไฟล์ webhook ต้องนับครบเท่าจำนวน shard
    const combine = aggSteps.find((s) => /shard-\*\.log/.test(s.run ?? "") && /wc -l/.test(s.run ?? ""))
    expect(Number(/-ne (\d+)/.exec(combine?.run ?? "")?.[1])).toBe(shardJob?.strategy?.matrix?.shard?.length)
    // job shard ไม่ตัดสิน webhook เอง (shard ที่ไม่มี test Stripe อาจไม่เห็น event ในช่วงของตัวเอง)
    expect(shardSteps.filter((s) => /check-stripe-webhooks\.sh/.test(s.run ?? ""))).toEqual([])
  })

  it("(d) tools/ci/check-stripe-events.sh (events= ของ stripe listen × docs/ops/production.md) ยังผ่าน", () => {
    expect(spawnSync(path.join(REPO_DIR, "tools/ci/check-stripe-events.sh"), { cwd: REPO_DIR }).status).toBe(0)
  })
})

// OPS-43 (spec 07 กฎข้อ 24c–e, AC-58; ADR-037 ข้อ 3): shard ส่ง JSON report → job รวมสรุป flaky ลง job summary ก่อนขั้นตัดสินผล
describe("OPS-43 ci.yml สรุป test flaky ใน job storefront-e2e", () => {
  const shardSteps = stepsOf("storefront-e2e-shard")
  const aggSteps = stepsOf("storefront-e2e")
  const shards = (jobs["storefront-e2e-shard"] as { strategy?: { matrix?: { shard?: number[] } } } | undefined)?.strategy?.matrix?.shard ?? []
  const summaryIdx = aggSteps.findIndex((s) => /node tools\/ci\/e2e-flaky-summary\.mjs\b/.test(s.run ?? ""))
  const summary = aggSteps[summaryIdx]
  const decisionIdx = aggSteps.findIndex((s) => /needs\.storefront-e2e-shard\.result/.test(JSON.stringify(s.env ?? {})))

  it("shard อัปโหลด e2e-results-${{ matrix.shard }} ด้วย always() (+ สแกน secret ผ่าน — ADR-040) เก็บ 14 วัน", () => {
    const up = shardSteps.find((s) => /^actions\/upload-artifact@/.test(s.uses ?? "") && s.with?.name === "e2e-results-${{ matrix.shard }}")
    expect(up).toBeDefined()
    // ADR-040: pin ค่าตรง (รูป ${{ }} ก็ได้) — ห้ามต่อท้ายเงื่อนไขอื่นที่ทำให้อัปโหลดแม้สแกนไม่ผ่าน
    expect(String(up?.if).replace(/^\$\{\{\s*(.*?)\s*\}\}$/, "$1")).toBe("always() && steps.secret-scan.outcome == 'success'")
    expect(String(up?.with?.["retention-days"])).toBe("14")
  })

  it("job รวม: checkout แบบ fetch-depth 0 และ download-artifact pattern e2e-results-* (if !cancelled()) ก่อนขั้นสรุป", () => {
    const checkout = aggSteps.findIndex((s) => /^actions\/checkout@/.test(s.uses ?? ""))
    expect(String(aggSteps[checkout]?.with?.["fetch-depth"])).toBe("0")
    const download = aggSteps.findIndex((s) => /^actions\/download-artifact@/.test(s.uses ?? "") && s.with?.pattern === "e2e-results-*")
    expect(download).toBeGreaterThan(checkout)
    expect(aggSteps[download]?.if).toBe("${{ !cancelled() }}")
    expect(summaryIdx).toBeGreaterThan(download)
  })

  it("ขั้นสรุป: --expect = จำนวน shard, --changed, $GITHUB_STEP_SUMMARY, if !cancelled() และอยู่ก่อนขั้นตัดสินผล", () => {
    expect(summary).toBeDefined()
    expect(Number(/--expect (\d+)/.exec(summary?.run ?? "")?.[1])).toBe(shards.length)
    expect(summary?.run).toMatch(/--changed\b/)
    expect(summary?.run).toContain("$GITHUB_STEP_SUMMARY")
    expect(summary?.if).toBe("${{ !cancelled() }}")
    expect(summary?.run).not.toMatch(/\|\|\s*true/)
    expect(summary).not.toHaveProperty("continue-on-error")
    expect(decisionIdx).toBeGreaterThan(summaryIdx)
  })

  it("ขั้นสรุป: --changed มาจาก git diff --name-only --no-renames <base>...<head> -- apps/storefront/e2e (push = รายการว่าง)", () => {
    expect(summary?.run).toMatch(/git diff --name-only --no-renames "\$BASE_SHA\.\.\.\$HEAD_SHA" -- apps\/storefront\/e2e/)
    expect(summary?.env?.BASE_SHA).toBe("${{ github.event.pull_request.base.sha }}")
    expect(summary?.env?.HEAD_SHA).toBe("${{ github.event.pull_request.head.sha }}")
  })

  it("lint-typecheck รัน node --test tools/ci/e2e-flaky-summary.test.mjs", () => {
    expectUnconditional(stepsOf("lint-typecheck")[runIndex(stepsOf("lint-typecheck"), "node --test tools/ci/e2e-flaky-summary.test.mjs")])
  })
})

// SEC-2b (spec 07 กฎข้อ 30f, AC-213; ADR-040 แก้ ADR-037 บางส่วน): job shard สแกน secret ใน artifact หลังรัน test และหลังกรอง
// บรรทัด webhook (ผู้สร้าง stripe-webhooks/) ก่อนอัปโหลดทุกตัว — พบ secret = ไม่อัปโหลด
describe("SEC-2 ci.yml สแกน secret ใน artifact ของ e2e ก่อนอัปโหลด", () => {
  const SCAN_DIRS = ["apps/storefront/playwright-report", "apps/storefront/test-results", "apps/storefront/e2e-results", "stripe-webhooks"]
  const SECRET_ENVS = ["SEED_ADMIN_PASSWORD", "STRIPE_API_KEY", "STRIPE_WEBHOOK_SECRET", "E2E_PROMPTPAY_REFUND_EMAIL"]
  const GATED_UPLOADS = ["e2e-evidence-${{ matrix.shard }}", "e2e-results-${{ matrix.shard }}", "e2e-stripe-webhooks-${{ matrix.shard }}"]
  const SCAN_OK = "steps.secret-scan.outcome == 'success'"
  const TEST_CMD = "node --test tools/ci/e2e-secret-scan.test.mjs"

  /** ข้อที่ผิดกฎข้อ 30f ของ ci.yml ที่ parse แล้ว ([] = ผ่าน) — ใช้ทั้งกับไฟล์จริงและ mutation */
  function violations(all: Record<string, Job>): string[] {
    const out: string[] = []
    const steps = all["storefront-e2e-shard"]?.steps ?? []
    const isUpload = (s: Step) => /^actions\/upload-artifact@/.test(s.uses ?? "")
    const testIdx = steps.findIndex((s) => /pnpm --filter storefront test:e2e\b.*--shard=/.test(s.run ?? ""))
    const filterIdx = steps.findIndex(
      (s) => s.name === "Filter Stripe webhook lines for storefront-e2e" && /mkdir -p stripe-webhooks\b/.test(s.run ?? ""),
    )
    const scanIdx = steps.findIndex((s) => s.id === "secret-scan")
    const scan = steps[scanIdx]
    if (testIdx < 0) out.push("ไม่พบ step test:e2e --shard")
    if (filterIdx < 0) out.push("ไม่พบ step Filter Stripe webhook lines")
    if (!scan) return [...out, "ไม่พบ step id secret-scan"]
    if (scanIdx < testIdx) out.push("secret-scan อยู่ก่อน test:e2e")
    if (scanIdx < filterIdx) out.push("secret-scan อยู่ก่อน Filter Stripe webhook lines")
    steps.forEach((s, i) => isUpload(s) && i < scanIdx && out.push(`upload ${s.with?.name} อยู่ก่อน secret-scan`))
    if (scan.if !== "${{ !cancelled() }}") out.push("secret-scan ไม่ใช่ if: ${{ !cancelled() }}")
    if ("continue-on-error" in scan || /\|\|\s*(true|:)|\bexit\s+0\b|\bset\s+\+e\b/.test(scan.run ?? "")) out.push("secret-scan กลืนผล")
    const cmd = (scan.run ?? "").replace(/\\\n/g, " ")
    if (!/(^|\s)node tools\/ci\/e2e-secret-scan\.mjs\s/.test(cmd)) out.push("secret-scan ไม่รัน tools/ci/e2e-secret-scan.mjs")
    const tokens = cmd.split(/\s+/)
    for (const d of SCAN_DIRS) if (!tokens.some((t) => t.replace(/\/$/, "") === d)) out.push(`secret-scan ไม่สแกน ${d}`)
    const envs = [...cmd.matchAll(/--secret-env\s+(\w+)/g)].map((m) => m[1])
    for (const e of SECRET_ENVS) if (!envs.includes(e)) out.push(`secret-scan ไม่มี --secret-env ${e}`)
    for (const name of GATED_UPLOADS) {
      const up = steps.find((s) => isUpload(s) && s.with?.name === name)
      const cond = String(up?.if ?? "")
      if (!up) out.push(`ไม่พบ upload ${name}`)
      else if (!cond.includes(SCAN_OK)) out.push(`upload ${name} ไม่มีเงื่อนไข ${SCAN_OK}`)
      else if (/\|\|/.test(cond)) out.push(`upload ${name} มี || ในเงื่อนไข`)
    }
    // เงื่อนไขเดิมคงไว้ร่วม (ADR-037: evidence/results อัปโหลดแม้ test ล้ม; webhook เฉพาะเมื่อมี secret Stripe)
    const ifOf = (name: string) => String(steps.find((s) => isUpload(s) && s.with?.name === name)?.if ?? "")
    for (const name of GATED_UPLOADS.slice(0, 2)) if (!/\balways\(\)/.test(ifOf(name))) out.push(`upload ${name} ไม่มี always()`)
    if (!ifOf(GATED_UPLOADS[2]).includes("env.STRIPE_API_KEY != ''")) out.push("upload webhook ไม่มี env.STRIPE_API_KEY != ''")
    const lint = all["lint-typecheck"]?.steps ?? []
    const lintStep = lint.find((s) => s.run?.trim() === TEST_CMD)
    if (!lintStep || "if" in lintStep || "continue-on-error" in lintStep) out.push(`lint-typecheck ไม่รัน ${TEST_CMD} แบบไม่มีเงื่อนไข`)
    return out
  }

  /** สำเนาของ jobs ที่แก้ step ของ job shard แล้ว */
  function mutate(fn: (steps: Step[]) => void): Record<string, Job> {
    const copy = JSON.parse(JSON.stringify(jobs)) as Record<string, Job>
    fn(copy["storefront-e2e-shard"].steps ?? [])
    return copy
  }
  const move = (steps: Step[], from: number, to: number) => steps.splice(to, 0, ...steps.splice(from, 1))
  const scanIdxOf = (steps: Step[]) => steps.findIndex((s) => s.id === "secret-scan")

  it("ci.yml จริงผ่านทุกข้อ: หลัง test + Filter Stripe webhook lines, ก่อน upload ทุกตัว, !cancelled(), dir 4 + env 4, upload 3 ตัวรอสแกนผ่าน, lint-typecheck รัน node --test", () => {
    expect(violations(jobs)).toEqual([])
  })

  it.each(GATED_UPLOADS)("mutation: ลบเงื่อนไขสแกนของ upload %s → ล้ม", (name) => {
    const m = mutate((steps) => {
      const up = steps.find((s) => s.with?.name === name)
      if (up) up.if = String(up.if).replace(SCAN_OK, "true")
    })
    expect(violations(m)).toEqual(expect.arrayContaining([`upload ${name} ไม่มีเงื่อนไข ${SCAN_OK}`]))
  })

  it("mutation: ย้าย step สแกนไปหลัง upload ทุกตัว → ล้ม", () => {
    const m = mutate((steps) => move(steps, scanIdxOf(steps), steps.length - 1))
    expect(violations(m).filter((v) => /อยู่ก่อน secret-scan$/.test(v)).length).toBeGreaterThanOrEqual(3)
  })

  it("mutation: ย้าย step สแกนไปก่อน Filter Stripe webhook lines → ล้ม", () => {
    const m = mutate((steps) => {
      const filter = steps.findIndex((s) => s.name === "Filter Stripe webhook lines for storefront-e2e")
      move(steps, scanIdxOf(steps), filter)
    })
    expect(violations(m)).toEqual(expect.arrayContaining(["secret-scan อยู่ก่อน Filter Stripe webhook lines"]))
  })

  it.each([
    ["; exit 0 ต่อท้าย", (run: string) => `${run.trimEnd()}; exit 0\n`],
    ["exit 0 บรรทัดท้าย", (run: string) => `${run}exit 0\n`],
    ["set +e ขึ้นต้น", (run: string) => `set +e\n${run}`],
    ["|| true ต่อท้าย", (run: string) => `${run.trimEnd()} || true\n`],
  ])("mutation: step สแกนกลืนผลด้วย %s → ล้ม", (_label, edit) => {
    const m = mutate((steps) => void (steps[scanIdxOf(steps)].run = edit(steps[scanIdxOf(steps)].run ?? "")))
    expect(violations(m)).toEqual(expect.arrayContaining(["secret-scan กลืนผล"]))
  })

  it("mutation: ตัด dir / --secret-env / if ของ step สแกน → ล้ม", () => {
    const drop = (re: RegExp) => mutate((steps) => void (steps[scanIdxOf(steps)].run = steps[scanIdxOf(steps)].run?.replace(re, "")))
    expect(violations(drop(/apps\/storefront\/e2e-results\/?/))).toEqual(["secret-scan ไม่สแกน apps/storefront/e2e-results"])
    expect(violations(drop(/--secret-env\s+STRIPE_WEBHOOK_SECRET/))).toEqual(["secret-scan ไม่มี --secret-env STRIPE_WEBHOOK_SECRET"])
    expect(violations(mutate((steps) => void delete steps[scanIdxOf(steps)].if))).toEqual(["secret-scan ไม่ใช่ if: ${{ !cancelled() }}"])
  })
})

// OPS-N2 (spec 07 กฎข้อ 33, AC-446 — owner 2026-12-21): pay-19 คืนเงินพร้อมเพย์จริง → Stripe ส่งอีเมลขอบัญชีไปที่อีเมลบัญชีทุก run
// → shard ได้ secret E2E_PROMPTPAY_REFUND_EMAIL เฉพาะเมื่อ classify-changes.sh ตัดสิน refund_email=true (PR แตะทางจ่าย/คืนเงิน) หรือ push ไป main
// ไม่ได้ = ค่าว่าง → pay-19 skip ตาม test.skip(!REFUND_EMAIL) เดิม; job รวมเขียนเหตุผลลง job summary
describe("OPS-N2 ci.yml ส่งอีเมลคืนเงินของ pay-19 เฉพาะเมื่อจำเป็น", () => {
  type EnvJob = Job & { env?: Record<string, string>; outputs?: Record<string, string> }
  const changesJob = jobs["changes"] as EnvJob | undefined
  const shardJob = jobs["storefront-e2e-shard"] as EnvJob | undefined
  const aggSteps = stepsOf("storefront-e2e")
  const GATED = "${{ needs.changes.outputs.refund_email == 'true' && secrets.E2E_PROMPTPAY_REFUND_EMAIL || '' }}"
  const reasonIdx = aggSteps.findIndex((s) => /needs\.changes\.outputs\.refund_email/.test(JSON.stringify(s.env ?? {})))
  const reason = aggSteps[reasonIdx]
  const decisionIdx = aggSteps.findIndex((s) => /needs\.storefront-e2e-shard\.result/.test(JSON.stringify(s.env ?? {})))

  it("job changes: output refund_email มาจาก steps.classify และ event ที่ไม่ใช่ PR (push ไป main) ได้ refund_email=true", () => {
    expect(changesJob?.outputs?.refund_email).toBe("${{ steps.classify.outputs.refund_email }}")
    const classify = (changesJob?.steps ?? []).find((s) => s.id === "classify")
    const dir = mkdtempSync(path.join(os.tmpdir(), "ops-n2-"))
    try {
      const out = path.join(dir, "out")
      writeFileSync(out, "")
      const r = spawnSync("bash", ["-e", "-c", classify?.run ?? "exit 1"], {
        cwd: REPO_DIR,
        env: { ...process.env, EVENT_NAME: "push", GITHUB_OUTPUT: out },
        encoding: "utf8",
      })
      expect(r.status).toBe(0)
      expect(readFileSync(out, "utf8").split("\n")).toEqual(expect.arrayContaining(["code=true", "backend=true", "refund_email=true"]))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it("job shard: E2E_PROMPTPAY_REFUND_EMAIL = secret เฉพาะเมื่อ refund_email == 'true' (ไม่งั้นค่าว่าง) และไม่มีที่อื่นอ่าน secret นี้ตรงๆ", () => {
    expect(shardJob?.env?.E2E_PROMPTPAY_REFUND_EMAIL).toBe(GATED)
    // ที่อื่นใน ci.yml ห้ามส่งค่า secret นี้เข้า env (job รวมได้แค่ true/false)
    const raw = readFileSync(path.join(REPO_DIR, ".github/workflows/ci.yml"), "utf8")
    const uses = raw.split("\n").filter((l) => /secrets\.E2E_PROMPTPAY_REFUND_EMAIL/.test(l))
    expect(uses.filter((l) => !l.includes(GATED) && !/secrets\.E2E_PROMPTPAY_REFUND_EMAIL != ''/.test(l))).toEqual([])
    // สแกน secret ยังครอบ env นี้ (ค่าว่าง = script ข้ามชื่อนั้นเอง — SEC-2b)
    const scan = (shardJob?.steps ?? []).find((s) => s.id === "secret-scan")
    expect(scan?.run).toMatch(/--secret-env E2E_PROMPTPAY_REFUND_EMAIL\b/)
  })

  it("job รวม: step เหตุผลของ pay-19 เขียน $GITHUB_STEP_SUMMARY, if !cancelled(), อยู่ก่อนขั้นตัดสินผล และไม่กลืนผล", () => {
    expect(reason).toBeDefined()
    expect(reason?.if).toBe("${{ !cancelled() }}")
    expect(reason?.run).toContain("$GITHUB_STEP_SUMMARY")
    expect(reason?.run).not.toMatch(/\|\|\s*true/)
    expect(reason).not.toHaveProperty("continue-on-error")
    expect(decisionIdx).toBeGreaterThan(reasonIdx)
    // env ของ step: ค่าเป็น true/false เท่านั้น (ไม่ส่งค่า secret)
    expect(Object.values(reason?.env ?? {}).filter((v) => /secrets\.E2E_PROMPTPAY_REFUND_EMAIL(?! != '')/.test(v))).toEqual([])
  })

  it.each([
    ["pull_request", "false", "true", "true", /pay-19 ข้าม: PR ไม่แตะทางจ่าย\/คืนเงิน.*owner 2026-12-21/],
    ["pull_request", "true", "true", "true", /pay-19 รัน: PR แตะทางจ่าย\/คืนเงิน/],
    ["push", "true", "true", "true", /pay-19 รัน: push ไป main/],
    ["pull_request", "true", "false", "true", /pay-19 ข้าม: ไม่มี secret E2E_PROMPTPAY_REFUND_EMAIL/],
    // review #934 nit: pay-19 skip เมื่อไม่มี key Stripe test (HAS_STRIPE_UI) → ห้ามเขียน "รัน"
    ["pull_request", "true", "true", "false", /pay-19 ข้าม: ไม่มี secret Stripe test/],
    ["push", "true", "true", "false", /pay-19 ข้าม: ไม่มี secret Stripe test/],
  ])("job รวม: event %s refund_email=%s มีอีเมล=%s มี key Stripe=%s → summary ตรงเหตุผล", (event, refund, hasSecret, hasStripe, want) => {
    const envKey = (re: RegExp) => Object.entries(reason?.env ?? {}).find(([, v]) => re.test(v))?.[0] ?? "MISSING"
    const dir = mkdtempSync(path.join(os.tmpdir(), "ops-n2-"))
    try {
      const summary = path.join(dir, "summary")
      writeFileSync(summary, "")
      const r = spawnSync("bash", ["-e", "-c", reason?.run ?? "exit 1"], {
        env: {
          ...process.env,
          GITHUB_STEP_SUMMARY: summary,
          [envKey(/github\.event_name/)]: event,
          [envKey(/needs\.changes\.outputs\.refund_email/)]: refund,
          [envKey(/secrets\.E2E_PROMPTPAY_REFUND_EMAIL != ''/)]: hasSecret,
          [envKey(/secrets\.STRIPE_TEST_API_KEY != ''.*secrets\.STRIPE_TEST_PUBLISHABLE_KEY != ''/)]: hasStripe,
        },
        encoding: "utf8",
      })
      expect(r.status).toBe(0)
      const text = readFileSync(summary, "utf8")
      expect(text).toMatch(want)
      if (!String(want).includes("รัน")) expect(text).not.toMatch(/pay-19 รัน/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

// XP-8b (spec 12 Tasks, AC-386): job e2e เริ่ม Xendit จำลองก่อน start backend และ backend ชี้ไปที่ mock ด้วย key ทดสอบ (ไม่ใช่ key จริง)
describe("XP-8b ci.yml เริ่ม xendit-mock ใน storefront-e2e", () => {
  const job = jobs["storefront-e2e-shard"] as Job & { env?: Record<string, string> }
  const steps = stepsOf("storefront-e2e-shard")
  const mockIdx = steps.findIndex((s) => /tools\/xendit-mock\/server\.mjs/.test(s.run ?? ""))
  const backendIdx = steps.findIndex((s) => /medusa start/.test(s.run ?? ""))

  it("env ของ job: key ทดสอบของ mock + token + base URL ที่ port เดียวกับ mock", () => {
    expect(job.env?.XENDIT_SECRET_KEY).toBe("xnd_development_xendit_mock_only")
    expect(job.env?.XENDIT_WEBHOOK_TOKEN).toBeTruthy()
    expect(job.env?.ALLOW_TEST_PROVIDERS).toBe("true")
    const port = steps[mockIdx]?.env?.XENDIT_MOCK_PORT
    expect(port).toMatch(/^\d+$/)
    expect(job.env?.XENDIT_API_BASE_URL).toBe(`http://127.0.0.1:${port}`)
  })

  it("step เริ่ม mock อยู่ก่อน start backend รันทุกครั้ง และรอบรรทัด listening", () => {
    expect(mockIdx).toBeGreaterThanOrEqual(0)
    expect(mockIdx).toBeLessThan(backendIdx)
    expectUnconditional(steps[mockIdx])
    expect(steps[mockIdx].run).toMatch(/xendit-mock listening/)
  })
})
