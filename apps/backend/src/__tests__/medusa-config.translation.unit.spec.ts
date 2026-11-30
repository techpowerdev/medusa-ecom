// CORE-7 (docs/spec/01-core-medusa.md, ADR-008): ใช้ Translation module ของ Medusa
// OPS-44 (spec 07 กฎข้อ 26a, AC-64): ตั้งแต่ 2.22.7 Translation module เป็น stable — `defineConfig` ใส่ให้เป็นค่าเริ่มต้น
// และ flag `translation` ถูกลบออกจาก @medusajs/medusa แล้ว จึงไม่ต้องมี entry/flag/env ของเราเอง
import { readFileSync } from "fs"
import { join } from "path"

type LoadedConfig = {
  featureFlags?: Record<string, unknown>
  modules?: Record<string, { resolve?: string; disable?: boolean } | boolean>
}

const BACKEND = join(__dirname, "../..")

function loadConfig() {
  let config: LoadedConfig | undefined
  jest.isolateModules(() => {
    config = require("../../medusa-config")
  })
  return config as LoadedConfig
}

describe("medusa-config translation", () => {
  it("Translation module ถูกลงทะเบียน (ค่าเริ่มต้นของ defineConfig) และไม่ถูกปิด", () => {
    const translation = loadConfig().modules?.translation

    expect(translation).toMatchObject({ resolve: "@medusajs/medusa/translation" })
    expect(translation).not.toMatchObject({ disable: true })
  })

  it("ไม่ตั้ง featureFlags.translation (flag ถูกลบตั้งแต่ 2.22.7)", () => {
    expect(loadConfig().featureFlags ?? {}).not.toHaveProperty("translation")
  })

  it("medusa-config.ts ไม่ใส่ entry ของ Translation module ซ้ำกับค่าเริ่มต้น", () => {
    const source = readFileSync(join(BACKEND, "medusa-config.ts"), "utf8")
    expect(source).not.toContain("@medusajs/medusa/translation")
  })

  it("integration-tests/setup.js ไม่ตั้ง MEDUSA_FF_TRANSLATION", () => {
    const source = readFileSync(join(BACKEND, "integration-tests/setup.js"), "utf8")
    expect(source).not.toContain("MEDUSA_FF_TRANSLATION")
  })
})
