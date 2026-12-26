import fs from "node:fs"
import path from "node:path"
import { expect, test } from "@playwright/test"

import manifest from "./support/shadcn-ui.json"
import { STOREFRONT, readSource, sourceFiles } from "./support/sfui-source"

// GB-N25 (spec 04 กฎ 79a, AC-624; ADR-055): carousel ของ shadcn + Embla — ไฟล์ ui ตรงผล CLI (hash ใน shadcn-ui.json ตรวจโดย
// sfui-7-ui-pristine), embla-carousel-react pin ตรงตัวตามภาคผนวก ADR-055 และ import Embla ได้เฉพาะใน src/components/** (แบบ Radix — ADR-030 ข้อ 4)
const pkg = JSON.parse(fs.readFileSync(path.join(STOREFRONT, "package.json"), "utf8")) as {
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
}

test("AC-624: src/components/ui/carousel.tsx อยู่ใน manifest ของ shadcn (sha256)", () => {
  expect(Object.keys(manifest.files)).toContain("carousel.tsx")
  expect(fs.existsSync(path.join(STOREFRONT, "src/components/ui/carousel.tsx"))).toBe(true)
})

test("AC-624: embla-carousel-react pin ตรงตัว 8.6.0 ใน dependencies (ADR-055 ภาคผนวก)", () => {
  expect(pkg.dependencies["embla-carousel-react"]).toBe("8.6.0")
  expect(pkg.devDependencies["embla-carousel-react"]).toBeUndefined()
})

test("AC-624: embla-carousel* ถูก import เฉพาะใน src/components/**", () => {
  const offenders = sourceFiles().filter(
    (file) => !file.startsWith("src/components/") && /from\s+["']embla-carousel[^"']*["']/.test(readSource(file))
  )
  expect(offenders).toEqual([])
})
