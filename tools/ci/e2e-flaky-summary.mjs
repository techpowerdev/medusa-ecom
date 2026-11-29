#!/usr/bin/env node
// OPS-43 (spec 07 กฎข้อ 24d–f, ADR-037 ข้อ 3): สรุป test flaky (ล้มรอบแรก ผ่านเมื่อ retry) และ test ที่ล้มจริง จาก JSON report
// ของ Playwright ทุก shard — node stdlib เท่านั้น (job รวมไม่ต้อง pnpm install)
//   node tools/ci/e2e-flaky-summary.mjs --expect <จำนวนไฟล์> [--changed <path จาก repo root คั่นด้วย newline>]... [--summary <ไฟล์>] <json>...
// exit 1: จำนวนไฟล์ ≠ --expect, อ่าน/parse ไม่ได้ หรือ test flaky อยู่ในไฟล์ที่ PR แก้ (--changed); test ที่ล้มจริงไม่ทำให้ exit 1
// (ขั้นตัดสินผลของ job รวมดูผลของ shard เอง) — พิมพ์ผลที่อ่านได้ก่อน exit เสมอ
// แสดงเฉพาะ path/บรรทัด/ชื่อ test — ไม่คัดลอกข้อความ error/stdout ของ test (repo public)
import fs from "node:fs"

const TEST_DIR = "apps/storefront/e2e" // testDir ของ playwright.config.ts จาก repo root

const args = process.argv.slice(2)
let expect = NaN
let summaryFile = ""
const changed = new Set()
const files = []
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === "--expect") expect = Number(args[++i])
  else if (a === "--summary") summaryFile = args[++i] ?? ""
  else if (a === "--changed") for (const p of (args[++i] ?? "").split("\n")) p.trim() && changed.add(normalize(p.trim()))
  else files.push(a)
}

/** path จาก repo root แบบ `/` (ตัด ./ นำหน้า) */
function normalize(p) {
  return p.replace(/\\/g, "/").replace(/^(\.\/)+/, "")
}

const errors = []
const flaky = []
const failed = []
let runErrors = 0

function walk(suite, titles) {
  const here = suite.file && suite.title === suite.file ? titles : [...titles, suite.title]
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const entry = { file: `${TEST_DIR}/${normalize(spec.file)}`, line: spec.line, title: [...here, spec.title].join(" › ") }
      if (t.status === "flaky") flaky.push(entry)
      else if (t.status === "unexpected") failed.push(entry)
    }
  }
  for (const child of suite.suites ?? []) walk(child, here)
}

for (const file of files) {
  let report
  try {
    report = JSON.parse(fs.readFileSync(file, "utf8"))
  } catch (e) {
    errors.push(`อ่าน/parse ${file} ไม่ได้ (${e.code ?? e.name})`)
    continue
  }
  if (!report || !Array.isArray(report.suites) || typeof report.stats !== "object") {
    errors.push(`${file} ไม่ใช่ JSON report ของ Playwright (ไม่มี suites/stats)`)
    continue
  }
  runErrors += Array.isArray(report.errors) ? report.errors.length : 0
  for (const suite of report.suites) walk(suite, [])
}
if (files.length === 0) errors.push("ไม่ได้ระบุไฟล์ JSON report")
else if (files.length !== expect) errors.push(`ได้ JSON report ${files.length} ไฟล์ ไม่ใช่ ${Number.isNaN(expect) ? "(ไม่ได้ระบุ --expect)" : expect}`)

const blocking = flaky.filter((f) => changed.has(f.file))
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ")
const row = (f) => `| \`${f.file}:${f.line}\` | ${cell(f.title)} |`
const md = ["## e2e: test flaky (retry แล้วผ่าน — ADR-037)", ""]
if (flaky.length === 0) md.push("ไม่มี test flaky")
else md.push("| ตำแหน่ง | test |", "|---|---|", ...flaky.map(row))
if (blocking.length) md.push("", `**test flaky ในไฟล์ที่ PR นี้แก้ ${blocking.length} ตัว — retry ซ่อนไม่ได้ ต้องแก้ให้ผ่านรอบแรก**`, "", ...blocking.map((f) => `- \`${f.file}:${f.line}\` ${cell(f.title)}`))
md.push("", `### ล้มจริง (${failed.length})`, "")
if (failed.length) md.push("| ตำแหน่ง | test |", "|---|---|", ...failed.map(row))
else md.push("ไม่มี")
if (runErrors) md.push("", `ข้อผิดพลาดระดับ run (นอก test) ${runErrors} รายการ — ดู log ของ shard`)
if (errors.length) md.push("", "### สรุปไม่ได้", "", ...errors.map((e) => `- ${e}`))
const text = `${md.join("\n")}\n`

process.stdout.write(text)
if (summaryFile) fs.appendFileSync(summaryFile, text)

// workflow command: escape ตามรูปแบบของ GitHub Actions (data: % \r \n; property เพิ่ม : ,)
const data = (s) => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A")
const prop = (s) => data(s).replace(/:/g, "%3A").replace(/,/g, "%2C")
for (const f of flaky) console.log(`::warning file=${prop(f.file)},line=${f.line}::${data(`test flaky (ล้มรอบแรก ผ่านเมื่อ retry): ${f.title}`)}`)
for (const f of blocking) console.log(`::error file=${prop(f.file)},line=${f.line}::${data(`test flaky ในไฟล์ที่ PR แก้: ${f.title}`)}`)
for (const e of errors) console.log(`::error::${data(e)}`)

process.exit(errors.length || blocking.length ? 1 : 0)
