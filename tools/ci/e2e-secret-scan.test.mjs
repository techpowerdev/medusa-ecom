// SEC-2b (spec 07 กฎข้อ 30e, AC-212; ADR-040): test ของ tools/ci/e2e-secret-scan.mjs — `node --test tools/ci/e2e-secret-scan.test.mjs`
// fixture สร้างตอนรันใน tmp (ไม่ commit) และค่า secret ปลอมประกอบตอนรัน — ไม่มีค่าเต็มอยู่ในไฟล์นี้
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import crypto from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, test } from "node:test"
import { fileURLToPath } from "node:url"
import zlib from "node:zlib"

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "e2e-secret-scan.mjs")
const ENV = "SEC2B_FAKE_SECRET"

/** ค่าปลอมต่อ test: มี `"` และ `\` (รูป JSON-escape ต่างจากดิบ) และ `/`, ช่องว่าง (รูป encodeURIComponent ต่างจากดิบ) */
const fakeSecret = () => ["pw", crypto.randomBytes(6).toString("hex"), '"q\\ /x'].join("-")

const dirs = []
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true })
})
function tmp() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "sec2b-scan-"))
  dirs.push(d)
  return d
}
function put(dir, rel, data) {
  const p = path.join(dir, rel)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, data)
  return p
}

/** zip เขียนเอง (stored = method 0, deflate = 8) แบบที่ yazl ของ Playwright เขียน: local header + central directory + EOCD */
function zip(entries) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const { name, data, method = 8 } of entries) {
    const raw = Buffer.from(data)
    const body = method === 8 ? zlib.deflateRawSync(raw) : raw
    const n = Buffer.from(name)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(zlib.crc32(raw), 14)
    local.writeUInt32LE(body.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(n.length, 26)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(method, 10)
    central.writeUInt32LE(zlib.crc32(raw), 16)
    central.writeUInt32LE(body.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(n.length, 28)
    central.writeUInt32LE(offset, 42)
    locals.push(local, n, body)
    centrals.push(central, n)
    offset += local.length + n.length + body.length
  }
  const cd = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(cd.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, cd, eocd])
}

/** index.html แบบ HTML reporter ของ Playwright 1.64.1 (`_writeReportData`) */
const reportHtml = (zipBuf) =>
  `<!DOCTYPE html><html><body><div id="root"></div><script type="module">/* app */</script>` +
  `<template id="playwrightReportBase64">data:application/zip;base64,${zipBuf.toString("base64")}</template></body></html>`

function scan(args, env = {}) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env: { ...process.env, ...env } })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}

/** ผลต้องไม่มีค่า secret หรือส่วนของค่า (ทุกรูปที่สแกน) */
function assertNoValue(out, secret) {
  for (const form of [secret, JSON.stringify(secret).slice(1, -1), encodeURIComponent(secret), secret.split("-")[1]]) {
    assert.ok(!out.includes(form), "output มีค่า secret")
  }
}

test("(1) ไฟล์ข้อความมีค่าดิบ → exit 1, ::error:: มีชื่อ env + path และไม่มีค่า", () => {
  const secret = fakeSecret()
  const d = tmp()
  put(d, "a/clean.txt", "ไม่มีอะไร")
  const file = put(d, "a/b/log.txt", `ก่อน ${secret} หลัง`)
  const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
  assert.equal(r.status, 1, r.out)
  assert.match(r.out, /^::error::/m)
  const line = r.out.split("\n").find((l) => l.startsWith("::error::") && l.includes(ENV))
  assert.ok(line?.includes(file), r.out)
  assertNoValue(r.out, secret)
})

test("(2) ค่าอยู่ใน entry deflate ของ zip (trace) → exit 1 + ชื่อ entry", () => {
  const secret = fakeSecret()
  const d = tmp()
  const file = put(
    d,
    "test-results/x/trace.zip",
    zip([
      { name: "trace.network", data: "{}", method: 0 },
      { name: "resources/abc.json", data: JSON.stringify({ postData: { password: secret } }) },
    ]),
  )
  const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
  assert.equal(r.status, 1, r.out)
  const line = r.out.split("\n").find((l) => l.startsWith("::error::") && l.includes(ENV))
  assert.ok(line?.includes(file) && line.includes("resources/abc.json"), r.out)
  assertNoValue(r.out, secret)
})

test("(3) ค่าอยู่ใน zip ซ้อนใน base64 ของ <template id=\"playwrightReportBase64\"> → exit 1", () => {
  const secret = fakeSecret()
  const d = tmp()
  const inner = zip([{ name: "deep.json", data: `{"title":"Fill \\"${JSON.stringify(secret).slice(1, -1)}\\""}` }])
  const outer = zip([
    { name: "report.json", data: "{}" },
    { name: "nested.zip", data: inner, method: 0 },
  ])
  const file = put(d, "playwright-report/index.html", reportHtml(outer))
  const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
  assert.equal(r.status, 1, r.out)
  const line = r.out.split("\n").find((l) => l.startsWith("::error::") && l.includes(ENV))
  assert.ok(line?.includes(file) && line.includes("nested.zip") && line.includes("deep.json"), r.out)
  assertNoValue(r.out, secret)
})

test("(4) รูป JSON-escape (ค่ามี \" และ \\) และ encodeURIComponent → exit 1 ทั้งสองรูป", () => {
  const secret = fakeSecret()
  const json = JSON.stringify(secret).slice(1, -1)
  const uri = encodeURIComponent(secret)
  assert.ok(!json.includes(secret) && !uri.includes(secret)) // fixture ต้องไม่มีรูปดิบ
  for (const [rel, body] of [
    ["json/data.json", `{"params":{"value":"${json}"}}`],
    ["uri/req.txt", `GET /x?password=${uri} HTTP/1.1`],
  ]) {
    const d = tmp()
    const file = put(d, rel, body)
    const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
    assert.equal(r.status, 1, `${rel}: ${r.out}`)
    assert.ok(r.out.split("\n").some((l) => l.startsWith("::error::") && l.includes(ENV) && l.includes(file)), r.out)
    assertNoValue(r.out, secret)
  }
})

test("(5) dir สะอาด (ไฟล์, zip, HTML report) → exit 0 พร้อมจำนวนไฟล์/entry ที่สแกน", () => {
  const secret = fakeSecret()
  const a = tmp()
  const b = tmp()
  put(a, "x.txt", "สะอาด")
  put(a, "t/trace.zip", zip([{ name: "a.trace", data: "{}" }, { name: "b.trace", data: "[]", method: 0 }]))
  put(b, "index.html", reportHtml(zip([{ name: "report.json", data: "{}" }])))
  const r = scan(["--secret-env", ENV, a, b], { [ENV]: secret })
  assert.equal(r.status, 0, r.out)
  assert.doesNotMatch(r.out, /::error::/)
  // 3 ไฟล์บนดิสก์ + 3 entry (2 ใน trace.zip + 1 ใน base64 zip)
  assert.match(r.out, /3 ไฟล์/)
  assert.match(r.out, /3 entry/)
})

test("(6) env ว่าง/ไม่ตั้ง/สั้นกว่า 8 → ข้ามพร้อมชื่อ env, exit 0; dir ที่ไม่มี → บอกแล้วข้าม", () => {
  const d = tmp()
  put(d, "x.txt", "abc1234 และอื่นๆ")
  const missing = path.join(d, "ไม่มี-dir")
  const r = scan(["--secret-env", "SEC2B_EMPTY", "--secret-env", "SEC2B_SHORT", "--secret-env", "SEC2B_UNSET", d, missing], {
    SEC2B_EMPTY: "",
    SEC2B_SHORT: "abc1234",
  })
  assert.equal(r.status, 0, r.out)
  for (const name of ["SEC2B_EMPTY", "SEC2B_SHORT", "SEC2B_UNSET"]) assert.match(r.out, new RegExp(`ข้าม ${name}\\b`))
  assert.ok(r.out.includes(missing), r.out)
  assert.doesNotMatch(r.out, /abc1234/)
})

test("(7) zip เสีย (.zip ที่ไม่ใช่ zip, central directory ชี้ผิด, deflate พัง, base64 ใน HTML ไม่ใช่ zip) → exit 1 ไม่ผ่านเงียบ", () => {
  const secret = fakeSecret()
  const good = zip([{ name: "a.json", data: "x".repeat(200) }])
  const badOffset = Buffer.from(good)
  badOffset.writeUInt32LE(0xfffffff0, badOffset.length - 6) // EOCD: offset ของ central directory
  const badDeflate = Buffer.from(good)
  badDeflate.fill(0xff, 30 + "a.json".length, 30 + "a.json".length + 4) // ทำลายข้อมูล deflate
  for (const [rel, data] of [
    ["notzip.zip", "ไม่ใช่ zip"],
    ["offset.zip", badOffset],
    ["deflate.zip", badDeflate],
    ["truncated.zip", good.subarray(0, good.length - 10)],
    ["index.html", reportHtml(Buffer.from("ไม่ใช่ zip"))],
    // มีคำ playwrightReportBase64 แต่ prefix ไม่ใช่ `data:application/zip;base64,` (รูปแบบ report เปลี่ยน) → ต้องไม่ข้ามเงียบ
    ["report/index.html", reportHtml(good).replace("data:application/zip;base64,", "data:application/zip;charset=x;base64,")],
  ]) {
    const d = tmp()
    const file = put(d, rel, data)
    const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
    assert.equal(r.status, 1, `${rel}: ${r.out}`)
    assert.ok(r.out.split("\n").some((l) => l.startsWith("::error::") && l.includes(file)), `${rel}: ${r.out}`)
  }
})

test("(7c) คำ playwrightReportBase64 ใน JSON/ข้อความ/entry ของ zip หรือใน JS ของ HTML (ไม่มี element template) → สแกนแบบข้อความปกติ exit 0 (CI #705)", () => {
  const secret = fakeSecret()
  const d = tmp()
  // ชื่อ/ข้อความของ test SEC-2 ลง report.json และ results.json ได้ — รวมรูป element ทั้งก้อนในสตริง JSON
  const text = JSON.stringify({ title: 'สแกน zip ใน <template id="playwrightReportBase64"> ของ playwrightReportBase64', prefix: "data:application/zip;charset=x;base64," })
  put(d, "e2e-results/results.json", text)
  put(d, "notes.txt", "playwrightReportBase64")
  put(d, "playwright-report/data/trace.zip", zip([{ name: "report.json", data: text }]))
  put(d, "app/index.html", '<script>document.getElementById("playwrightReportBase64")</script>')
  put(d, "playwright-report/index.html", reportHtml(zip([{ name: "report.json", data: text }])))
  const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
  assert.equal(r.status, 0, r.out)
  assert.doesNotMatch(r.out, /::error::/)
})

test("(7b) symlink (upload-artifact ตาม link แล้วอัปโหลดเนื้อหา) → exit 1 ไม่ข้ามเงียบ", () => {
  const secret = fakeSecret()
  const d = tmp()
  const target = put(tmp(), "outside.txt", "สะอาด")
  const link = path.join(d, "link.txt")
  fs.symlinkSync(target, link)
  const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
  assert.equal(r.status, 1, r.out)
  assert.ok(r.out.split("\n").some((l) => l.startsWith("::error::") && l.includes(link)), r.out)
})

test("(9) ค่าอยู่ในชื่อไฟล์/dir บนดิสก์ หรือชื่อ entry ใน zip → exit 1 โดย output ไม่มีชื่อนั้น (แค่ชื่อ env + path ของ dir/zip ที่มี)", () => {
  // ชื่อไฟล์มี `/` ไม่ได้ — ค่าปลอมแบบไม่มี `/`
  const secret = ["pw", crypto.randomBytes(6).toString("hex"), "name"].join("-")
  const assertNoName = (out) => assert.ok(!out.includes(secret) && !out.includes(secret.split("-")[1]), "output มีค่า secret")
  for (const [label, build] of [
    ["ชื่อไฟล์", (d) => [put(d, `t/trace-${secret}.txt`, "สะอาด"), path.join(d, "t")]],
    ["ชื่อ dir", (d) => [put(d, `t/${secret}/a.txt`, `ไฟล์ใน dir — ${secret}`), path.join(d, "t")]],
    ["ชื่อ entry", (d) => {
      const z = put(d, "t/trace.zip", zip([{ name: `resources/${secret}.json`, data: "{}" }]))
      return [z, z]
    }],
  ]) {
    const d = tmp()
    const [, where] = build(d)
    const r = scan(["--secret-env", ENV, d], { [ENV]: secret })
    assert.equal(r.status, 1, `${label}: ${r.out}`)
    assert.ok(r.out.split("\n").some((l) => l.startsWith("::error::") && l.includes(ENV) && l.includes(where)), `${label}: ${r.out}`)
    assertNoName(r.out)
  }
})

test("ไม่ระบุ --secret-env หรือ dir → exit 2 (ใช้ผิด) ไม่ใช่ผ่าน", () => {
  assert.equal(scan([tmp()]).status, 2)
  assert.equal(scan(["--secret-env", ENV]).status, 2)
})
