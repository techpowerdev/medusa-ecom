// spec 07 AC-60/AC-67 (OPS-44/OPS-47, กฎข้อ 25 — ADR-039 ขั้น A → ขั้น B): `@medusajs/*` ทุกตัว pin exact เวอร์ชันเดียวกัน
// ยกเว้น `@medusajs/ui` (เวอร์ชันของตัวเอง ตาม @medusajs/dashboard — deps.unit.spec.ts) และ
// `@medusajs/instantsearch-adapter` (ใช้เวอร์ชันเดียวกันถ้ามี publish — กฎข้อ 25c; 2.23.1 มี จึงยังตรวจด้วย)
import { existsSync, readFileSync } from "fs"
import { dirname, join } from "path"

const TARGET = "2.23.1"
const EXEMPT = new Set(["@medusajs/ui"])

const ROOT = join(__dirname, "../../../..")
const MANIFESTS = ["package.json", "apps/backend/package.json", "apps/storefront/package.json"]

type Manifest = Record<string, Record<string, string> | undefined>

/** package.json ของ package ที่ติดตั้ง — `@medusajs/ui` มี `exports` ที่ไม่เปิด `./package.json` จึงเดินขึ้นจาก entry */
function installedManifest(name: string): Manifest {
  let dir = dirname(require.resolve(name))
  while (!existsSync(join(dir, "package.json")) || JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).name !== name) {
    const parent = dirname(dir)
    if (parent === dir) throw new Error(`ไม่พบ package.json ของ ${name}`)
    dir = parent
  }
  return JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Manifest
}

function medusaDeps(file: string): Array<[string, string]> {
  const pkg = JSON.parse(readFileSync(join(ROOT, file), "utf8")) as Manifest
  return ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"].flatMap(
    (field) =>
      Object.entries(pkg[field] ?? {}).filter(
        ([name]) => name.startsWith("@medusajs/") && !EXEMPT.has(name)
      )
  )
}

describe("pin เวอร์ชัน @medusajs/* (spec 07 AC-60)", () => {
  it.each(MANIFESTS)("%s มี @medusajs/* อย่างน้อยหนึ่งตัว", (file) => {
    expect(medusaDeps(file).length).toBeGreaterThan(0)
  })

  it.each(MANIFESTS)(`%s: @medusajs/* ทุกตัวเป็น ${TARGET} แบบ exact`, (file) => {
    const wrong = medusaDeps(file).filter(([, version]) => version !== TARGET)
    expect(wrong).toEqual([])
  })

  it("@medusajs/medusa ที่ติดตั้งจริงเป็นเวอร์ชันเป้าหมาย", () => {
    expect(require("@medusajs/medusa/package.json").version).toBe(TARGET)
  })

  it("@medusajs/dashboard ที่ติดตั้งจริงเป็นเวอร์ชันเป้าหมาย (deps.unit.spec.ts เทียบกับตัวนี้)", () => {
    expect(require("@medusajs/dashboard/package.json").version).toBe(TARGET)
  })

  // AC-67 (กฎข้อ 25b): peer React `^19.3.1` ของ @medusajs/medusa/ui/draft-order ไม่รองรับช่วงกว้าง → pin exact
  // และต้องไม่ต่ำกว่าขั้นต่ำของ peer ของ @medusajs/ui ที่ติดตั้ง
  it.each(["react", "react-dom"])("backend: %s เป็น exact และตรงกับ peer ขั้นต่ำของ @medusajs/ui", (name) => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "apps/backend/package.json"), "utf8")) as Manifest
    const pinned = pkg.devDependencies?.[name] ?? pkg.dependencies?.[name]
    expect(pinned).toMatch(/^\d+\.\d+\.\d+$/)
    const peer = installedManifest("@medusajs/ui").peerDependencies?.[name] ?? ""
    expect(peer).toMatch(/^\^\d+\.\d+\.\d+$/)
    expect(pinned).toBe(peer.slice(1))
  })

  // review #688: `pnpm-workspace.yaml` override `@types/react*` ทั้ง workspace — ตัวเลขใน manifest ต้องเท่าของที่ติดตั้งจริง (กฎข้อ 25b)
  it.each(["@types/react", "@types/react-dom"])("backend: %s ใน manifest เท่ากับเวอร์ชันที่ติดตั้ง", (name) => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "apps/backend/package.json"), "utf8")) as Manifest
    expect(pkg.devDependencies?.[name]).toBe((require(`${name}/package.json`) as { version: string }).version)
  })
})
