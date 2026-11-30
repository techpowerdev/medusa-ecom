// OPS-43 (spec 07 กฎข้อ 24d–f, AC-59): test ของ tools/ci/e2e-flaky-summary.mjs — รันด้วย `node --test tools/ci/e2e-flaky-summary.test.mjs`
//
// fixture ใน tools/ci/fixtures/e2e-flaky-summary/ ได้จาก Playwright 1.64.1 จริง กับ spec ชั่วคราว apps/storefront/e2e/ops-43-sample.spec.ts
// (ไม่ commit: describe "ตัวอย่าง OPS-43" มี test ผ่าน, skip, "flaky ครั้งแรก" ที่ throw เมื่อ test.info().retry === 0 และ "ล้มทุกครั้ง"
// โดยทั้งสองตัว console.log/throw ข้อความที่มีค่าหลอก sk_test_FAKE) — คำสั่งต่อไฟล์ (cwd apps/storefront, <mode> = clean | flaky | unexpected):
//   CI=1 OPS43_MODE=<mode> PLAYWRIGHT_JSON_OUTPUT_NAME=<mode>.json playwright test --project=chromium --retries=1 \
//     --trace retain-on-failure --reporter=json e2e/ops-43-sample.spec.ts
// จากนั้นแทน path ของเครื่องด้วย /home/runner/work/medusa-ecom/medusa-ecom (ไม่ให้ path ในเครื่องลง repo) — โครงสร้างอื่นคงเดิม
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const DIR = path.dirname(fileURLToPath(import.meta.url))
const SCRIPT = path.join(DIR, "e2e-flaky-summary.mjs")
const FX = path.join(DIR, "fixtures/e2e-flaky-summary")
const fx = (name) => path.join(FX, `${name}.json`)
const SAMPLE = "ops-43-sample.spec.ts"

function run(args, env = {}) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_STEP_SUMMARY: "", ...env },
  })
  return { status: r.status, out: `${r.stdout}${r.stderr}`, stdout: r.stdout }
}

test("(1) test flaky 1 ตัว → ตาราง <file>:<line> — ชื่อ test และ ::warning ที่ path จาก repo root, exit 0", () => {
  const r = run(["--expect", "4", "--changed", "", fx("flaky"), fx("clean"), fx("clean"), fx("clean")])
  assert.equal(r.status, 0, r.out)
  assert.match(r.stdout, new RegExp(`\\| \`apps/storefront/e2e/${SAMPLE}:15\` \\| ตัวอย่าง OPS-43 › flaky ครั้งแรก \\|`))
  assert.match(r.stdout, new RegExp(`^::warning file=apps/storefront/e2e/${SAMPLE},line=15::`, "m"))
  assert.doesNotMatch(r.stdout, /ไม่มี test flaky/)
})

test("(2) ทุก test expected/skipped → \"ไม่มี test flaky\", exit 0 และไม่มี ::warning", () => {
  const r = run(["--expect", "2", "--changed", "", fx("clean"), fx("clean")])
  assert.equal(r.status, 0, r.out)
  assert.match(r.stdout, /ไม่มี test flaky/)
  assert.doesNotMatch(r.stdout, /::warning/)
})

test("(3) test unexpected → อยู่ในรายการล้ม, exit 0 (ผลของ job มาจากขั้นตัดสินผล)", () => {
  const r = run(["--expect", "1", fx("unexpected")])
  assert.equal(r.status, 0, r.out)
  assert.match(r.stdout, /ล้มจริง/)
  assert.match(r.stdout, new RegExp(`\\| \`apps/storefront/e2e/${SAMPLE}:21\` \\| ตัวอย่าง OPS-43 › ล้มทุกครั้ง \\|`))
})

test("(4) --expect 4 กับ 3 ไฟล์ → exit 1 แต่ยังพิมพ์ผลที่อ่านได้", () => {
  const r = run(["--expect", "4", fx("flaky"), fx("clean"), fx("unexpected")])
  assert.equal(r.status, 1, r.out)
  assert.match(r.out, /3 ไฟล์/)
  assert.match(r.stdout, /flaky ครั้งแรก/)
})

test("(5) ไฟล์ไม่ใช่ JSON / path ไม่มี / ไม่ใช่ report ของ Playwright → exit 1 พร้อมข้อความ (ไม่ผ่านเงียบ)", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ops43-"))
  try {
    const bad = path.join(tmp, "results.json")
    fs.writeFileSync(bad, "<html>ไม่ใช่ JSON</html>")
    const notReport = path.join(tmp, "other.json")
    fs.writeFileSync(notReport, "{}")
    for (const file of [bad, path.join(tmp, "missing.json"), notReport]) {
      const r = run(["--expect", "1", file])
      assert.equal(r.status, 1, `${file}: ${r.out}`)
      assert.match(r.out, new RegExp(path.basename(file).replace(".", "\\.")))
    }
    // ไม่ระบุไฟล์เลย = ล้ม (glob ไม่ match)
    assert.equal(run(["--expect", "0"]).status, 1)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test("(6) --changed เป็น path จาก repo root ของไฟล์ที่มี test flaky (JSON อ้างจาก testDir) → exit 1 พร้อมชื่อ test; ไฟล์อื่น → exit 0", () => {
  const changed = run(["--expect", "1", "--changed", `apps/storefront/e2e/${SAMPLE}`, fx("flaky")])
  assert.equal(changed.status, 1, changed.out)
  assert.match(changed.out, /flaky ครั้งแรก/)
  assert.match(changed.out, new RegExp(`::error file=apps/storefront/e2e/${SAMPLE},line=15::`))
  // รายการหลายบรรทัดจาก git diff (ค่าเดียวคั่นด้วย newline)
  const multi = run(["--expect", "1", "--changed", `apps/storefront/e2e/a.spec.ts\napps/storefront/e2e/${SAMPLE}\n`, fx("flaky")])
  assert.equal(multi.status, 1, multi.out)
  const other = run(["--expect", "1", "--changed", "apps/storefront/e2e/other.spec.ts", fx("flaky")])
  assert.equal(other.status, 0, other.out)
  // path อ้างจาก testDir ตรงๆ ไม่ใช่รูปที่ git diff ให้ → ไม่ถือว่าตรง (เทียบในรูป repo root เท่านั้น)
  assert.equal(run(["--expect", "1", "--changed", SAMPLE, fx("flaky")]).status, 0)
})

test("(7) ข้อความ error/stdout ของ test (ค่าหลอก sk_test_FAKE) ไม่ปรากฏใน stdout และ summary", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ops43-"))
  try {
    const summary = path.join(tmp, "summary.md")
    const r = run(["--expect", "2", "--changed", "", "--summary", summary, fx("flaky"), fx("unexpected")])
    assert.equal(r.status, 0, r.out)
    assert.ok(fs.readFileSync(fx("flaky"), "utf8").includes("sk_test_FAKE"))
    assert.doesNotMatch(r.out, /sk_test_FAKE|ล้มรอบแรก sk_test|stdout มีค่าหลอก/)
    const md = fs.readFileSync(summary, "utf8")
    assert.doesNotMatch(md, /sk_test_FAKE/)
    // summary เป็น markdown (ไม่มีบรรทัด workflow command) และมีตาราง flaky + รายการล้ม
    assert.match(md, /flaky ครั้งแรก/)
    assert.match(md, /ล้มทุกครั้ง/)
    assert.doesNotMatch(md, /^::/m)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test("--summary ต่อท้ายไฟล์เดิม (ไม่เขียนทับ summary ของ step ก่อนหน้า)", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ops43-"))
  try {
    const summary = path.join(tmp, "summary.md")
    fs.writeFileSync(summary, "เดิม\n")
    assert.equal(run(["--expect", "1", "--summary", summary, fx("clean")]).status, 0)
    const md = fs.readFileSync(summary, "utf8")
    assert.ok(md.startsWith("เดิม\n"))
    assert.match(md, /ไม่มี test flaky/)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
