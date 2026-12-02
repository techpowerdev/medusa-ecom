#!/usr/bin/env node
// SFUI-26m (spec 09 กฎ 108a, AC-281): ขนาด JS (gzip) ที่ browser โหลดตอนเปิด route ของ storefront — วัดจากผลของ `next build`
// ไฟล์ของ route = `rootMainFiles` ของ `.next/build-manifest.json` ∪ chunk ของทุก segment/slot (`entryJSFiles`) จาก
// `page_client-reference-manifest.js` ของทุก page ที่ map เป็น route นั้น (`app-path-routes-manifest.json` — รวม slot `@login`/`@dashboard`)
// gzip = `zlib.gzipSync` ค่าเริ่มต้นของแต่ละไฟล์ (ไม่ซ้ำ) แล้วรวม; `zod` = มีไฟล์ที่มีสตริง `$ZodType`
//
// ใช้: node scripts/route-js-size.mjs [--next-dir <path ของ .next>] [--detail] [route ...]
//   ไม่ระบุ route = R1–R8 + C1, C2 ของ AC-281; `--detail` เพิ่มรายการไฟล์ (`detail`: [{ file, gzipBytes, zod }])
import fs from "node:fs"
import path from "node:path"
import vm from "node:vm"
import zlib from "node:zlib"

const DEFAULT_ROUTES = [
  "/[countryCode]/account",
  "/[countryCode]/account/profile",
  "/[countryCode]/account/addresses",
  "/[countryCode]/checkout",
  "/[countryCode]/cart",
  "/[countryCode]/account/orders/details/[id]/return",
  "/[countryCode]/affiliate/login",
  "/[countryCode]/g/[token]",
  "/[countryCode]",
  "/[countryCode]/products/[handle]",
]

function parseArgs(argv) {
  const options = { nextDir: path.resolve(process.cwd(), ".next"), detail: false, routes: [] }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--next-dir") options.nextDir = path.resolve(argv[++i] ?? "")
    else if (arg === "--detail") options.detail = true
    else options.routes.push(arg)
  }
  if (options.routes.length === 0) options.routes = DEFAULT_ROUTES
  return options
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"))

/** manifest ของ page (`globalThis.__RSC_MANIFEST[<page>]`) */
function clientReferenceManifest(nextDir, page) {
  const file = path.join(nextDir, "server", "app", `${page}_client-reference-manifest.js`)
  const sandbox = {}
  sandbox.globalThis = sandbox
  vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox)
  const manifest = sandbox.__RSC_MANIFEST?.[page]
  if (!manifest) throw new Error(`ไม่พบ manifest ของ ${page} ใน ${file}`)
  return manifest
}

/** ไฟล์ JS (path สัมพัทธ์กับ .next เช่น `static/chunks/x.js`) ของ route */
function routeFiles(nextDir, route, buildManifest, appPaths) {
  const pages = Object.entries(appPaths)
    .filter(([page, mapped]) => mapped === route && page.endsWith("/page"))
    .map(([page]) => page)
  if (pages.length === 0) throw new Error(`ไม่พบ route ${route} ใน app-path-routes-manifest.json`)
  const files = new Set(buildManifest.rootMainFiles)
  for (const page of pages) {
    for (const chunks of Object.values(clientReferenceManifest(nextDir, page).entryJSFiles ?? {})) {
      for (const chunk of chunks) files.add(chunk.replace(/^\/?_next\//, ""))
    }
  }
  return [...files].filter((file) => file.endsWith(".js")).sort()
}

function measure(nextDir, file, cache) {
  if (!cache.has(file)) {
    const content = fs.readFileSync(path.join(nextDir, file))
    cache.set(file, { gzipBytes: zlib.gzipSync(content).length, zod: content.includes("$ZodType") })
  }
  return cache.get(file)
}

function main() {
  const { nextDir, detail, routes } = parseArgs(process.argv.slice(2))
  const buildManifest = readJson(path.join(nextDir, "build-manifest.json"))
  const appPaths = readJson(path.join(nextDir, "app-path-routes-manifest.json"))
  const cache = new Map()
  const results = routes.map((route) => {
    const files = routeFiles(nextDir, route, buildManifest, appPaths)
    const sizes = files.map((file) => ({ file, ...measure(nextDir, file, cache) }))
    return {
      route,
      files: files.length,
      gzipBytes: sizes.reduce((sum, s) => sum + s.gzipBytes, 0),
      zod: sizes.some((s) => s.zod),
      ...(detail ? { detail: sizes } : {}),
    }
  })
  process.stdout.write(`${JSON.stringify(results, null, 2)}\n`)
}

main()
