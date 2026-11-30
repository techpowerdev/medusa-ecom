// spec 07 AC-60 (OPS-44, กฎข้อ 25a/c — ADR-039 ขั้น A): `@medusajs/*` ทุกตัว pin exact เวอร์ชันเดียวกัน
// ยกเว้น `@medusajs/ui` (เวอร์ชันของตัวเอง ตาม @medusajs/dashboard — deps.unit.spec.ts) และ
// `@medusajs/instantsearch-adapter` (ใช้เวอร์ชันเดียวกันถ้ามี publish — กฎข้อ 25c; 2.22.7 มี จึงยังตรวจด้วย)
import { readFileSync } from "fs"
import { join } from "path"

const TARGET = "2.22.7"
const EXEMPT = new Set(["@medusajs/ui"])

const ROOT = join(__dirname, "../../../..")
const MANIFESTS = ["package.json", "apps/backend/package.json", "apps/storefront/package.json"]

type Manifest = Record<string, Record<string, string> | undefined>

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
})
