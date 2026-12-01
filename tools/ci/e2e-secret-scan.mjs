#!/usr/bin/env node
// SEC-2b (spec 07 กฎข้อ 30e, ADR-040): สแกนค่า secret จริงใน artifact ของ e2e ก่อนอัปโหลด — node stdlib เท่านั้น
//   node tools/ci/e2e-secret-scan.mjs --secret-env <NAME> [--secret-env <NAME>]... <dir>...
// หาแบบ byte ทั้งรูปดิบ, JSON-escape และ encodeURIComponent ในทุกไฟล์ใต้ dir รวม entry ของ zip (trace), zip base64 ใน
// `<template id="playwrightReportBase64">` ของ HTML report และ zip ซ้อนใน zip
// exit 0 = ไม่พบ; exit 1 = พบ หรือแตก zip ไม่ได้ (ไม่ผ่านเงียบ); exit 2 = ใช้ผิด
// ผลแสดงแค่ชื่อ env + path (+ ชื่อ entry) — ห้ามพิมพ์ค่าหรือส่วนของค่า (repo public)
import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"

const MIN_LENGTH = 8
const REPORT_PREFIX = Buffer.from('<template id="playwrightReportBase64">data:application/zip;base64,')
const REPORT_END = Buffer.from("</template>")
const REPORT_MARK = Buffer.from('<template id="playwrightReportBase64"')
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04])
const EMPTY_ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x05, 0x06])

const names = []
const dirs = []
const args = process.argv.slice(2)
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--secret-env") names.push(args[++i] ?? "")
  else dirs.push(args[i])
}
if (!names.length || names.includes("") || !dirs.length) {
  console.log("::error::ใช้: e2e-secret-scan.mjs --secret-env <NAME>... <dir>...")
  process.exit(2)
}

/** [{ name, needles: Buffer[] }] — ค่าอยู่ใน memory เท่านั้น */
const secrets = []
for (const name of names) {
  const value = process.env[name] ?? ""
  if (value.length < MIN_LENGTH) {
    console.log(`ข้าม ${name}: ไม่ได้ตั้งค่า ว่าง หรือสั้นกว่า ${MIN_LENGTH} ตัวอักษร`)
    continue
  }
  const forms = new Set([value, JSON.stringify(value).slice(1, -1), encodeURIComponent(value)])
  secrets.push({ name, needles: [...forms].map((f) => Buffer.from(f)) })
}

let files = 0
let entries = 0
let failed = false
const found = new Set()

/** ชื่อไฟล์/dir/entry ถูกอัปโหลดด้วย — มีค่า secret → รายงานแค่ชื่อ env + ที่อยู่ (ไม่พิมพ์ชื่อ) แล้วคืนชื่อแทนที่ใช้ใน label ต่อ */
function safeName(name, kind, where) {
  const buf = Buffer.from(name)
  const hits = secrets.filter(({ needles }) => needles.some((n) => buf.includes(n)))
  for (const { name: env } of hits) {
    found.add(`${env}\0${kind}\0${where}\0${found.size}`)
    console.log(`::error::พบค่าของ ${env} ใน${kind}ใน ${where}`)
  }
  return hits.length ? `[${kind}ที่มีค่า secret]` : name
}

const isZip = (label, buf) =>
  /\.zip$/i.test(label) || buf.subarray(0, 4).equals(ZIP_MAGIC) || buf.subarray(0, 4).equals(EMPTY_ZIP_MAGIC)

/** label = path บนดิสก์ แล้วต่อชื่อ entry ด้วย " > " */
function scanBuffer(buf, label) {
  for (const { name, needles } of secrets) {
    if (needles.some((n) => buf.includes(n)) && !found.has(`${name}\0${label}`)) {
      found.add(`${name}\0${label}`)
      console.log(`::error::พบค่าของ ${name} ใน ${label}`)
    }
  }
  if (isZip(label, buf)) scanZip(buf, label)
  // HTML report: เฉพาะไฟล์ .html — คำ playwrightReportBase64 ใน JSON/ข้อความ/JS (เช่นชื่อ test ของ SEC-2) สแกนแบบข้อความปกติแล้วข้างบน
  if (!/\.html?$/i.test(label)) return
  const start = buf.indexOf(REPORT_PREFIX)
  // มี element template แต่ไม่มี prefix ที่รู้จัก (รูปแบบ report เปลี่ยน) → สแกนไม่ครบ ห้ามผ่านเงียบ
  if (start < 0 && buf.includes(REPORT_MARK)) throw new Error(`${label}: พบ <template id="playwrightReportBase64" แต่ไม่ใช่รูป data:application/zip;base64,`)
  if (start >= 0) {
    const from = start + REPORT_PREFIX.length
    const end = buf.indexOf(REPORT_END, from)
    if (end < 0) throw new Error(`${label}: ไม่พบ </template> ของ playwrightReportBase64`)
    scanZip(Buffer.from(buf.subarray(from, end).toString("latin1"), "base64"), `${label} > playwrightReportBase64`, true)
  }
}

/** แตก zip จาก central directory (stored/deflate, รองรับ zip64) แล้วสแกนทุก entry; zip เสีย → throw */
function scanZip(buf, label, mustBeZip = false) {
  const fail = (why) => {
    throw new Error(`${label}: ${why}`)
  }
  if (mustBeZip && !(buf.subarray(0, 4).equals(ZIP_MAGIC) || buf.subarray(0, 4).equals(EMPTY_ZIP_MAGIC))) fail("ไม่ใช่ zip")
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) fail("ไม่พบ end of central directory")
  let count = buf.readUInt16LE(eocd + 10)
  let cdOffset = buf.readUInt32LE(eocd + 16)
  if (count === 0xffff || cdOffset === 0xffffffff) {
    const loc = eocd - 20
    if (loc < 0 || buf.readUInt32LE(loc) !== 0x07064b50) fail("ไม่พบ zip64 locator")
    const z64 = Number(buf.readBigUInt64LE(loc + 8))
    if (z64 + 56 > buf.length || buf.readUInt32LE(z64) !== 0x06064b50) fail("zip64 end of central directory เสีย")
    count = Number(buf.readBigUInt64LE(z64 + 32))
    cdOffset = Number(buf.readBigUInt64LE(z64 + 48))
  }
  // zip บนดิสก์ (trace, report) แสดงทีละไฟล์ — ให้ log ของ CI ยืนยันได้ว่า trace ของ spec ไหนถูกสแกน (AC-214)
  if (!label.includes(" > ")) console.log(`สแกน zip ${label}: ${count} entry`)
  let p = cdOffset
  for (let k = 0; k < count; k++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) fail("central directory เสีย")
    const flags = buf.readUInt16LE(p + 8)
    const method = buf.readUInt16LE(p + 10)
    const crc = buf.readUInt32LE(p + 16)
    let compSize = buf.readUInt32LE(p + 20)
    let size = buf.readUInt32LE(p + 24)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    let local = buf.readUInt32LE(p + 42)
    const name = safeName(buf.subarray(p + 46, p + 46 + nameLen).toString("utf8"), "ชื่อ entry ", label)
    // zip64 extra (0x0001): ค่าเรียงตามฟิลด์ที่เป็น 0xFFFFFFFF
    for (let e = p + 46 + nameLen; e + 4 <= p + 46 + nameLen + extraLen; ) {
      const id = buf.readUInt16LE(e)
      const len = buf.readUInt16LE(e + 2)
      if (id === 0x0001) {
        let q = e + 4
        if (size === 0xffffffff) (size = Number(buf.readBigUInt64LE(q))), (q += 8)
        if (compSize === 0xffffffff) (compSize = Number(buf.readBigUInt64LE(q))), (q += 8)
        if (local === 0xffffffff) local = Number(buf.readBigUInt64LE(q))
      }
      e += 4 + len
    }
    p += 46 + nameLen + extraLen + commentLen
    const entryLabel = `${label} > ${name}`
    if (flags & 0x1) fail(`entry ${name} เข้ารหัส — สแกนไม่ได้`)
    if (local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) fail(`local header ของ ${name} เสีย`)
    const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    if (dataStart + compSize > buf.length) fail(`ข้อมูลของ ${name} ขาด`)
    const raw = buf.subarray(dataStart, dataStart + compSize)
    let data
    if (method === 0) data = raw
    else if (method === 8) {
      try {
        data = zlib.inflateRawSync(raw)
      } catch {
        fail(`inflate ${name} ไม่ได้`)
      }
    } else fail(`entry ${name} ใช้วิธีบีบอัด ${method} ที่ไม่รองรับ`)
    if (data.length !== size || zlib.crc32(data) !== crc) fail(`ขนาดหรือ CRC ของ ${name} ไม่ตรง`)
    if (name.endsWith("/")) continue
    entries++
    scanBuffer(data, entryLabel)
  }
}

/** p = path จริงบนดิสก์, label = path ที่พิมพ์ได้ (ชื่อที่มีค่า secret ถูกแทนแล้ว) */
function walk(p, label) {
  for (const d of fs.readdirSync(p, { withFileTypes: true })) {
    const full = path.join(p, d.name)
    const fullLabel = path.join(label, safeName(d.name, "ชื่อไฟล์/dir ", label))
    if (d.isDirectory()) walk(full, fullLabel)
    else if (d.isFile()) {
      files++
      try {
        scanBuffer(fs.readFileSync(full), fullLabel)
      } catch (e) {
        failed = true
        // ข้อความ error ของเราเองมีแค่ path/ชื่อ entry/เหตุผล — ไม่มีเนื้อหาไฟล์
        console.log(`::error::แตก/อ่านไม่ได้ (สแกนไม่ครบ): ${e instanceof Error && e.message.startsWith(fullLabel) ? e.message : fullLabel}`)
      }
    } else {
      // symlink ฯลฯ: upload-artifact ตาม link แล้วอัปโหลดเนื้อหาที่ไม่ได้สแกน → fail-closed
      failed = true
      console.log(`::error::ไม่ใช่ไฟล์หรือ dir ปกติ (เช่น symlink) — สแกนไม่ครบ: ${fullLabel}`)
    }
  }
}

for (const dir of dirs) {
  if (!fs.existsSync(dir)) {
    console.log(`ข้าม ${dir}: ไม่มี dir นี้`)
    continue
  }
  walk(dir, dir)
}

const summary = `สแกน ${files} ไฟล์, ${entries} entry ใน zip ด้วย ${secrets.length}/${names.length} env`
if (found.size || failed) {
  console.log(`${summary} — พบ secret ${found.size} จุด${failed ? ", สแกนไม่ครบ" : ""} (ห้ามอัปโหลด artifact)`)
  process.exit(1)
}
console.log(`${summary} — ไม่พบ secret`)
