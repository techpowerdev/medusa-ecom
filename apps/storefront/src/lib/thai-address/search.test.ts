import fs from "node:fs"
import path from "node:path"
import { describe, expect, it, vi } from "vitest"

import {
  createThaiAddressSearch,
  normalizeAddressQuery,
  searchThaiAddress,
  toStoredArea,
  type ThaiAddressOption,
  type ThaiAddressRow,
} from "./index"

// KYC-6a (spec 13 กฎ 4, 15, 24; AC-432; ADR-053 D2–D4): wrapper ค้นที่อยู่ฝั่ง storefront — ใช้ dataset จริงของ @geothai/core (โหลดด้วย import())

const REPO = path.resolve(__dirname, "../../../../..")
const STOREFRONT = path.join(REPO, "apps/storefront")

const label = (o: ThaiAddressOption) => `${o.subdistrict} › ${o.district} › ${o.province} › ${o.postal_code}`

describe("searchThaiAddress (กฎ 15)", () => {
  it('"10200" → "พระบรมมหาราชวัง › พระนคร › กรุงเทพมหานคร › 10200" อยู่ในกลุ่มอันดับต้น (รหัสตรงทั้งหมดมาก่อน)', async () => {
    const results = await searchThaiAddress("10200")
    expect(results.map(label)).toContain("พระบรมมหาราชวัง › พระนคร › กรุงเทพมหานคร › 10200")
    // รหัสไปรษณีย์ตรงทั้งหมด > อย่างอื่น — รายการที่รหัสตรงต้องอยู่ต่อกันตั้งแต่อันดับแรก
    const exact = results.map((r) => r.postal_code === "10200")
    expect(exact[0]).toBe(true)
    expect(exact.indexOf(false) === -1 || exact.slice(exact.indexOf(false)).every((x) => !x)).toBe(true)
  })

  it('"บางรัก กรุงเทพ" — ทุกคำต้องตรง (AND ข้ามช่อง): ทุกผลเป็นกรุงเทพมหานคร และมี "บางรัก" ในช่องใดช่องหนึ่ง', async () => {
    const results = await searchThaiAddress("บางรัก กรุงเทพ")
    expect(results.length).toBeGreaterThan(0)
    for (const r of results) {
      expect(r.province).toBe("กรุงเทพมหานคร")
      expect([r.subdistrict, r.district, r.province, r.postal_code].some((v) => v.includes("บางรัก"))).toBe(true)
    }
  })

  it('"หนองบัว 40" — ทุกผลมี "40" ในรหัสและมี "หนองบัว"', async () => {
    const results = await searchThaiAddress("หนองบัว 40")
    expect(results.length).toBeGreaterThan(0)
    for (const r of results) {
      expect(r.postal_code).toContain("40")
      expect([r.subdistrict, r.district, r.province].some((v) => v.includes("หนองบัว"))).toBe(true)
    }
  })

  it('คำนำหน้าของคำค้นถูกตัด: "ต.หนองบัว" = "หนองบัว", "ตำบล หนองบัว" = "หนองบัว", "เขตบางรัก" = "บางรัก"', async () => {
    const plain = await searchThaiAddress("หนองบัว")
    expect(await searchThaiAddress("ต.หนองบัว")).toEqual(plain)
    expect(await searchThaiAddress("ตำบล  หนองบัว")).toEqual(plain)
    expect(await searchThaiAddress("เขตบางรัก")).toEqual(await searchThaiAddress("บางรัก"))
  })

  it('เริ่มค้นเมื่อมีตัวเลข ≥ 1 หรืออักษรไทย ≥ 2: "ก" → [], "" → [], "1" → มีผล', async () => {
    expect(await searchThaiAddress("ก")).toEqual([])
    expect(await searchThaiAddress("   ")).toEqual([])
    expect(await searchThaiAddress("ต.")).toEqual([])
    expect((await searchThaiAddress("1")).length).toBeGreaterThan(0)
  })

  it("คืนไม่เกิน 20 รายการ", async () => {
    expect(await searchThaiAddress("1")).toHaveLength(20)
    expect((await searchThaiAddress("เมือง")).length).toBeLessThanOrEqual(20)
  })

  it("ตำบลที่มีหลายรหัสไปรษณีย์ = หนึ่งรายการต่อรหัส (สวนจิตรลดา 10300/10303)", async () => {
    const results = await searchThaiAddress("สวนจิตรลดา")
    const codes = results.filter((r) => r.subdistrict === "สวนจิตรลดา").map((r) => r.postal_code)
    expect(codes.sort()).toEqual(["10300", "10303"])
  })

  it('"จ.ป.ร." → พบตำบล "จ.ป.ร." และค่าที่เลือกคือ "จ.ป.ร." (ไม่ถูกตัด)', async () => {
    const results = await searchThaiAddress("จ.ป.ร.")
    expect(results.map(label)).toContain("จ.ป.ร. › กระบุรี › ระนอง › 85110")
  })

  // review #911 nit 3: ชื่อเดิมอ้าง "= toStoredArea(row)" เกินที่ตรวจ — test นี้ตรวจเฉพาะอำเภอของกรุงเทพฯ (ตารางกรณีร่วมตรวจ toStoredArea เอง)
  it("ผลของกรุงเทพมหานครไม่มี \"เขต\" นำหน้าอำเภอ (รูปที่เก็บของ toStoredArea)", async () => {
    for (const q of ["10200", "บางรัก", "เมือง", "1"]) {
      for (const r of await searchThaiAddress(q)) {
        if (r.province === "กรุงเทพมหานคร") expect(r.district.startsWith("เขต")).toBe(false)
      }
    }
  })

  it("อันดับ: ตำบลขึ้นต้น > อำเภอขึ้นต้น > จังหวัดขึ้นต้น > มีคำอยู่ข้างใน", async () => {
    const results = await searchThaiAddress("บางรัก")
    const tier = (r: ThaiAddressOption) =>
      r.subdistrict.startsWith("บางรัก") ? 1 : r.district.startsWith("บางรัก") ? 2 : r.province.startsWith("บางรัก") ? 3 : 4
    const tiers = results.map(tier)
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b))
  })
})

describe("normalizeAddressQuery (กฎ 15b)", () => {
  it("NFC + ตัดคำนำหน้าที่ต้นแต่ละคำ + ช่องว่างซ้ำ", () => {
    expect(normalizeAddressQuery("  ต.หนองบัว   อ.เมือง จ.อุดรธานี ")).toEqual(["หนองบัว", "เมือง", "อุดรธานี"])
    expect(normalizeAddressQuery("แขวงพระบรมมหาราชวัง เขตพระนคร จังหวัดกรุงเทพ")).toEqual([
      "พระบรมมหาราชวัง",
      "พระนคร",
      "กรุงเทพ",
    ])
    expect(normalizeAddressQuery("ตำบล อำเภอ")).toEqual([])
    expect(normalizeAddressQuery("จ.ป.ร.")).toEqual(["ป.ร."])
    // NFC: "é" แบบแยก (e + U+0301) → รูปรวม
    expect(normalizeAddressQuery("e\u0301")).toEqual(["\u00e9"])
  })
})

describe("toStoredArea (กฎ 4, 15g)", () => {
  type Case = { name: string; row: ThaiAddressRow; stored: ReturnType<typeof toStoredArea> }
  const { cases } = JSON.parse(
    fs.readFileSync(path.join(REPO, "tools/thai-address/stored-area-cases.json"), "utf8")
  ) as { cases: Case[] }

  it("มีตารางกรณีร่วมกับ backend", () => {
    expect(cases.length).toBeGreaterThan(0)
  })

  for (const c of cases) {
    it(`ตารางกรณีร่วม: ${c.name}`, () => {
      expect(toStoredArea(c.row)).toEqual(c.stored)
    })
  }
})

describe("การโหลด (กฎ 15 การโหลด, ADR-053 D4)", () => {
  const fakeData = {
    provinces: () => [{ code: "10", name_th: "กรุงเทพมหานคร" }],
    districts: () => [{ code: "1001", name_th: "เขตพระนคร" }],
    subdistricts: () => [{ name_th: "พระบรมมหาราชวัง", postal_codes: ["10200"] }],
  }

  it("preload สองครั้ง + ค้นระหว่างโหลด → loader ถูกเรียกครั้งเดียว (promise เดียว)", async () => {
    const loader = vi.fn(async () => fakeData)
    const s = createThaiAddressSearch(loader)
    expect(loader).not.toHaveBeenCalled()
    const a = s.preloadThaiAddress()
    const b = s.preloadThaiAddress()
    const results = await s.searchThaiAddress("10200")
    await Promise.all([a, b])
    expect(loader).toHaveBeenCalledTimes(1)
    expect(s.isThaiAddressLoaded()).toBe(true)
    expect(results.map(label)).toEqual(["พระบรมมหาราชวัง › พระนคร › กรุงเทพมหานคร › 10200"])
  })

  // review #911 nit 2: รหัสไปรษณีย์ "ตรงทั้งหมด" เท่านั้นที่ได้อันดับแรก — ขึ้นต้นด้วยคำค้น (startsWith) ไม่นับ
  it("อันดับ: รหัสตรงทั้งหมด > อื่น; รหัสที่แค่ขึ้นต้นด้วยคำค้นอยู่กลุ่ม \"มีคำอยู่ข้างใน\" (เรียงตามชื่อตำบล)", async () => {
    const data = {
      provinces: () => [{ code: "10", name_th: "กรุงเทพมหานคร" }],
      districts: () => [{ code: "1001", name_th: "เขตพระนคร" }],
      subdistricts: () => [
        { name_th: "ขขข", postal_codes: ["10201"] },
        { name_th: "กกก", postal_codes: ["11020"] },
        { name_th: "คคค", postal_codes: ["1020"] },
      ],
    }
    const s = createThaiAddressSearch(async () => data)
    // "1020": คคค ตรงทั้งหมด (อันดับแรก); ขขข ขึ้นต้น และ กกก มีอยู่ข้างใน → กลุ่มเดียวกัน เรียงตามชื่อ (กกก ก่อน ขขข)
    expect((await s.searchThaiAddress("1020")).map((r) => r.subdistrict)).toEqual(["คคค", "กกก", "ขขข"])
  })

  it("โหลดล้มไม่ cache — เรียกครั้งถัดไป loader ถูกเรียกใหม่", async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error("chunk")).mockResolvedValue(fakeData)
    const s = createThaiAddressSearch(loader)
    await expect(s.preloadThaiAddress()).rejects.toThrow("chunk")
    expect(s.isThaiAddressLoaded()).toBe(false)
    await s.preloadThaiAddress()
    expect(loader).toHaveBeenCalledTimes(2)
  })
})

describe("static (AC-432)", () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = path.join(dir, e.name)
      return e.isDirectory() ? walk(full) : /\.(ts|tsx|js|mjs)$/.test(e.name) ? [full] : []
    })
  const sources = walk(path.join(STOREFRONT, "src")).filter((f) => !/\.test\.tsx?$/.test(f))

  it("ไฟล์ใน src ที่อ้าง @geothai/core มีแค่ wrapper และเป็น import() แบบ dynamic; ไม่มีที่อ้าง @geothai/core/abolished", () => {
    const users = sources.filter((f) => fs.readFileSync(f, "utf8").includes("@geothai/core"))
    expect(users.map((f) => path.relative(STOREFRONT, f))).toEqual(["src/lib/thai-address/index.ts"])
    const src = fs.readFileSync(users[0], "utf8")
    expect(src).not.toMatch(/from\s+["']@geothai\/core/)
    expect(src).not.toMatch(/require\(\s*["']@geothai\/core/)
    expect(src).toMatch(/import\(\s*["']@geothai\/core["']\s*\)/)
    // รวมไฟล์ test (ยกเว้นไฟล์นี้ที่มีข้อความนี้ใน assertion)
    for (const f of walk(path.join(STOREFRONT, "src")).filter((f) => f !== __filename)) {
      expect(fs.readFileSync(f, "utf8"), f).not.toContain("@geothai/core/abolished")
    }
  })

  it("pin @geothai/core ตรงตัวและเท่ากับ backend (กฎ 23a); cmdk 1.1.1 ตาม ADR-053 D5", () => {
    const pkg = (app: string) =>
      JSON.parse(fs.readFileSync(path.join(REPO, "apps", app, "package.json"), "utf8")) as {
        dependencies: Record<string, string>
      }
    const storefront = pkg("storefront").dependencies["@geothai/core"]
    expect(storefront).toMatch(/^\d+\.\d+\.\d+$/)
    expect(storefront).toBe(pkg("backend").dependencies["@geothai/core"])
    expect(pkg("storefront").dependencies.cmdk).toBe("1.1.1")
  })
})
