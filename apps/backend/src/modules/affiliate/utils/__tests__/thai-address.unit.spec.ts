import fs from "node:fs"
import path from "node:path"
import {
  createThaiAddressValidator,
  isValidThaiAddress,
  loadThaiAddressData,
  toStoredArea,
  type ThaiAddressRow,
} from "../thai-address"

// spec 13 AC-417 (KYC-1, กฎ 4, 15g, 23a; ADR-053)
const BACKEND_ROOT = path.resolve(__dirname, "../../../../..")
const REPO_ROOT = path.resolve(BACKEND_ROOT, "../..")
const WRAPPER = path.join(BACKEND_ROOT, "src/modules/affiliate/utils/thai-address.ts")
const LIB = "@geothai" + "/core"

type StoredCase = { name: string; row: ThaiAddressRow; stored: ReturnType<typeof toStoredArea> }

describe("isValidThaiAddress (wrapper ของ @geothai/core — ใช้ match())", () => {
  it("ชุดที่อยู่รูปที่เก็บของกรุงเทพฯ → true", async () => {
    await expect(
      isValidThaiAddress("พระบรมมหาราชวัง", "พระนคร", "กรุงเทพมหานคร", "10200")
    ).resolves.toBe(true)
  })

  it("ส่ง name_th ดิบ \"เขตพระนคร\" (ไม่ใช่รูปที่เก็บ) → false", async () => {
    await expect(
      isValidThaiAddress("พระบรมมหาราชวัง", "เขตพระนคร", "กรุงเทพมหานคร", "10200")
    ).resolves.toBe(false)
  })

  it("ใส่คำนำหน้าที่ตำบล (\"แขวง…\") → false — ต้องส่งค่ารูปที่เก็บ", async () => {
    await expect(
      isValidThaiAddress("แขวงพระบรมมหาราชวัง", "พระนคร", "กรุงเทพมหานคร", "10200")
    ).resolves.toBe(false)
  })

  it("รหัสไปรษณีย์ที่ไม่ใช่ของตำบลนั้น → false", async () => {
    await expect(
      isValidThaiAddress("พระบรมมหาราชวัง", "พระนคร", "กรุงเทพมหานคร", "10210")
    ).resolves.toBe(false)
  })

  it("ตำบลข้ามอำเภอ → false", async () => {
    await expect(
      isValidThaiAddress("พระบรมมหาราชวัง", "ดุสิต", "กรุงเทพมหานคร", "10200")
    ).resolves.toBe(false)
  })

  it("ตำบลข้ามจังหวัด → false", async () => {
    await expect(
      isValidThaiAddress("จ.ป.ร.", "กระบุรี", "ชุมพร", "85110")
    ).resolves.toBe(false)
  })

  it("ตำบลที่มีหลายรหัส → true ทุกรหัสของมัน", async () => {
    await expect(
      isValidThaiAddress("สวนจิตรลดา", "ดุสิต", "กรุงเทพมหานคร", "10300")
    ).resolves.toBe(true)
    await expect(
      isValidThaiAddress("สวนจิตรลดา", "ดุสิต", "กรุงเทพมหานคร", "10303")
    ).resolves.toBe(true)
  })

  it("ตำบล \"จ.ป.ร.\" อ.กระบุรี จ.ระนอง กับรหัสของมัน → true (ไม่ถูกตัดคำนำหน้า)", async () => {
    await expect(isValidThaiAddress("จ.ป.ร.", "กระบุรี", "ระนอง", "85110")).resolves.toBe(true)
    await expect(isValidThaiAddress("ป.ร.", "กระบุรี", "ระนอง", "85110")).resolves.toBe(false)
  })

  it("round trip: ทุกแถว (ตำบล × รหัสไปรษณีย์) ของ dataset ที่แปลงด้วย toStoredArea → true", async () => {
    const geo = await loadThaiAddressData()
    const failed: string[] = []
    let rows = 0
    for (const p of geo.provinces()) {
      for (const d of geo.districts(p.code)) {
        for (const s of geo.subdistricts(d.code)) {
          const stored = toStoredArea({ subdistrict: s, district: d, province: p })
          for (const postal of s.postal_codes) {
            rows++
            const ok = await isValidThaiAddress(
              stored.subdistrict,
              stored.district,
              stored.province,
              postal
            )
            if (!ok) {
              failed.push(`${s.code}/${postal}`)
            }
          }
        }
      }
    }
    expect(rows).toBeGreaterThan(7000)
    expect(failed).toEqual([])
  })
})

describe("toStoredArea", () => {
  const file = path.join(REPO_ROOT, "tools/thai-address/stored-area-cases.json")
  const { cases } = JSON.parse(fs.readFileSync(file, "utf8")) as { cases: StoredCase[] }

  it("ตารางกรณีร่วมมีกรณีหลัก (เขตของกรุงเทพฯ, จ.ป.ร.)", () => {
    expect(cases.length).toBeGreaterThanOrEqual(3)
    expect(cases.some((c) => c.row.subdistrict.name_th === "จ.ป.ร.")).toBe(true)
    expect(cases.some((c) => c.row.district.name_th === "เขตพระนคร")).toBe(true)
  })

  it.each(cases.map((c) => [c.name, c] as const))("%s", (_name, c) => {
    expect(toStoredArea(c.row)).toEqual(c.stored)
  })
})

describe("loader (await import แบบ cache promise)", () => {
  it("เรียกพร้อมกันหลายครั้ง → loader ถูกเรียกครั้งเดียว", async () => {
    const real = await loadThaiAddressData()
    const loader = jest.fn(async () => real)
    const v = createThaiAddressValidator(loader)
    const results = await Promise.all([
      v.isValidThaiAddress("พระบรมมหาราชวัง", "พระนคร", "กรุงเทพมหานคร", "10200"),
      v.isValidThaiAddress("จ.ป.ร.", "กระบุรี", "ระนอง", "85110"),
      v.isValidThaiAddress("พระบรมมหาราชวัง", "พระนคร", "กรุงเทพมหานคร", "10210"),
    ])
    expect(results).toEqual([true, true, false])
    await v.isValidThaiAddress("จ.ป.ร.", "กระบุรี", "ระนอง", "85110")
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it("โหลดล้ม → reject และครั้งถัดไปโหลดใหม่ (ไม่ cache promise ที่ล้ม)", async () => {
    const real = await loadThaiAddressData()
    const loader = jest
      .fn<Promise<typeof real>, []>()
      .mockRejectedValueOnce(new Error("load failed"))
      .mockResolvedValue(real)
    const v = createThaiAddressValidator(loader)
    await expect(
      v.isValidThaiAddress("จ.ป.ร.", "กระบุรี", "ระนอง", "85110")
    ).rejects.toThrow("load failed")
    await expect(
      v.isValidThaiAddress("จ.ป.ร.", "กระบุรี", "ระนอง", "85110")
    ).resolves.toBe(true)
    expect(loader).toHaveBeenCalledTimes(2)
  })
})

describe("static (กฎ 4, 23a)", () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) {
        return e.name === "__tests__" || e.name === "node_modules" ? [] : walk(p)
      }
      return /\.(ts|tsx|js|mjs|cjs)$/.test(e.name) ? [p] : []
    })

  it("ไฟล์ใน apps/backend/src ที่อ้าง @geothai/core มีแค่ wrapper และเป็น import() แบบ dynamic", () => {
    const users = walk(path.join(BACKEND_ROOT, "src")).filter((f) =>
      fs.readFileSync(f, "utf8").includes(LIB)
    )
    expect(users).toEqual([WRAPPER])
    const src = fs.readFileSync(WRAPPER, "utf8")
    const escaped = LIB.replace("/", "\\/")
    expect(src).toMatch(new RegExp(`await import\\("${escaped}"\\)`))
    expect(src).not.toMatch(new RegExp(`from\\s+["']${escaped}`))
    expect(src).not.toMatch(new RegExp(`require\\(["']${escaped}`))
    expect(src).not.toContain(`${LIB}/abolished`)
  })

  it("jest config มี @geothai ใน transformIgnorePatterns", () => {
    const config = require(path.join(BACKEND_ROOT, "jest.config.js"))
    expect(config.transformIgnorePatterns.join(" ")).toContain("@geothai")
  })

  it("pin @geothai/core ตรงตัว (ไม่มี ^/~) และเท่ากันทั้ง backend/storefront เมื่อมีทั้งสอง", () => {
    const pinOf = (app: string): string | undefined => {
      const pkg = JSON.parse(
        fs.readFileSync(path.join(REPO_ROOT, "apps", app, "package.json"), "utf8")
      )
      return pkg.dependencies?.[LIB] ?? pkg.devDependencies?.[LIB]
    }
    const backend = pinOf("backend")
    expect(backend).toMatch(/^\d+\.\d+\.\d+$/)
    const storefront = pinOf("storefront")
    if (storefront !== undefined) {
      expect(storefront).toBe(backend)
    }
  })

  it("NOTICE ของข้อมูลที่อยู่ (CC-BY-4.0, เครดิต \"GeoThai\") อยู่ใน repo", () => {
    const notice = fs.readFileSync(path.join(REPO_ROOT, "NOTICE"), "utf8")
    expect(notice).toContain("GeoThai")
    expect(notice).toContain("CC-BY-4.0")
    expect(notice).toContain("https://creativecommons.org/licenses/by/4.0/")
    expect(notice).toContain(LIB)
  })
})
