import { readdirSync, readFileSync, statSync } from "fs"
import path from "path"

// spec 13 AC-433 (KYC-10b, กฎ 22): ข้อมูลรับเงินเดิมบนแถว affiliate ถูกลบทั้งระบบ — ไม่มี token เดิมใน source/test/comment/ชื่อ test
// word boundary ทำให้ชื่อที่คงไว้โดยตั้งใจ (has_*/has*, *_required, *Required, *Load, get*PayoutInfo, ชื่อไฟล์ payout-info.ts) ไม่ match
const REPO = path.resolve(__dirname, "../../../..")
const ROOTS = ["apps/backend/src", "apps/backend/integration-tests", "apps/storefront/src", "apps/storefront/e2e"]
const EXTENSIONS = /\.(ts|tsx|js|mjs|cjs|json)$/
const SKIP_DIRS = new Set(["node_modules", ".next", ".medusa", "dist", "test-results", "playwright-report"])

// token ประกอบจากส่วนย่อย — ไฟล์นี้อยู่ใน allowlist อยู่แล้ว แต่ไม่ให้ตัว regex เองดูเหมือนการใช้งาน
const [SNAKE, CAMEL, PASCAL] = [["payout", "info"].join("_"), "payout" + "Info", "Payout" + "Info"]
const TOKEN = new RegExp(`\\b(${SNAKE}|${CAMEL}|${PASCAL})\\b`, "g")
const QUOTED_REASON = new RegExp(`(["'])${SNAKE}\\1`, "g")

const SELF = "apps/backend/src/__tests__/no-payout-info.unit.spec.ts"
/** ไฟล์ที่ยกเว้นทั้งไฟล์: migration สร้างตารางเดิม + migration ที่ drop คอลัมน์ (KYC-10b) */
const MIGRATION_DIR = "apps/backend/src/modules/affiliate/migrations/"
const ALLOW_WHOLE_FILE = new Set([SELF, `${MIGRATION_DIR}Migration20261025085824.ts`])
/**
 * ไฟล์ที่อนุญาตเฉพาะ literal ในเครื่องหมายคำพูดของ notice reason ของ withdraw-card (`data-reason` เดิม — กฎ 22 ชื่อที่คงไว้)
 * สองไฟล์แรกตาม spec; `index.tsx` (เทียบ reason) และ e2e สองไฟล์ (assert `data-reason`) เพิ่มใน KYC-10b — ใช้ literal เดียวกัน
 */
const ALLOW_QUOTED_REASON = new Set([
  "apps/storefront/src/modules/affiliate/components/withdraw-card/messages.ts",
  "apps/storefront/src/modules/affiliate/components/withdraw-card/withdraw-card.test.tsx",
  "apps/storefront/src/modules/affiliate/components/withdraw-card/index.tsx",
  "apps/storefront/e2e/kyc-6c-payee-profile.spec.ts",
  "apps/storefront/e2e/xp-9-portal-withdraw.spec.ts",
])

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    if (SKIP_DIRS.has(name)) {
      return []
    }
    const full = path.join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : EXTENSIONS.test(name) ? [full] : []
  })

/** migration ใหม่ที่ drop คอลัมน์: ไฟล์ migration ของ module affiliate ที่มี `drop column if exists "<token>"` */
const isDropMigration = (file: string, source: string) =>
  file.startsWith(MIGRATION_DIR) && new RegExp(`drop column if exists "${SNAKE}"`).test(source)

/** token ที่เหลือหลังหักข้อยกเว้นของไฟล์ */
export const leftoverTokens = (file: string, source: string): string[] => {
  if (ALLOW_WHOLE_FILE.has(file) || isDropMigration(file, source)) {
    return []
  }
  const scanned = ALLOW_QUOTED_REASON.has(file) ? source.replace(QUOTED_REASON, "") : source
  return scanned.match(TOKEN) ?? []
}

const FILES = ROOTS.flatMap((root) => walk(path.join(REPO, root))).map((full) => path.relative(REPO, full).split(path.sep).join("/"))

describe("AC-433 ไม่มีข้อมูลรับเงินเดิมของ affiliate ใน source/test (spec 13 กฎ 22)", () => {
  it("ไล่ไฟล์ครบทุก root (กัน glob ว่าง)", () => {
    for (const root of ROOTS) {
      expect(FILES.filter((file) => file.startsWith(`${root}/`)).length).toBeGreaterThan(10)
    }
  })

  it("ไม่มี token ในไฟล์ใดนอก allowlist", () => {
    const hits = FILES.flatMap((file) =>
      leftoverTokens(file, readFileSync(path.join(REPO, file), "utf8")).map((token) => `${file}: ${token}`)
    )
    expect(hits).toEqual([])
  })

  it("allowlist ทุกไฟล์มีอยู่จริง และ migration ที่ drop คอลัมน์มีหนึ่งไฟล์", () => {
    for (const file of [...ALLOW_WHOLE_FILE, ...ALLOW_QUOTED_REASON]) {
      expect(FILES).toContain(file)
    }
    const drops = FILES.filter((file) => isDropMigration(file, readFileSync(path.join(REPO, file), "utf8")))
    expect(drops).toHaveLength(1)
  })

  it(".snapshot-affiliate.json ไม่มีคอลัมน์เดิม", () => {
    const snapshot = JSON.parse(readFileSync(path.join(REPO, `${MIGRATION_DIR}.snapshot-affiliate.json`), "utf8"))
    const affiliate = snapshot.tables.find((table: { name: string }) => table.name === "affiliate")
    expect(Object.keys(affiliate.columns)).toEqual(expect.arrayContaining(["id", "email", "status"]))
    expect(Object.keys(affiliate.columns)).not.toContain(SNAKE)
  })

  // positive control: pattern จับรูปแบบที่ต้องจับ และไม่จับชื่อที่คงไว้โดยตั้งใจ
  it.each([
    ["apps/backend/src/x.ts", `${SNAKE}: model.json().nullable(),`, [SNAKE]],
    ["apps/backend/src/x.ts", `// อ่าน ${SNAKE} เพื่อ boolean`, [SNAKE]],
    ["apps/backend/src/x.ts", `it("sets ${SNAKE}", () => {})`, [SNAKE]],
    ["apps/backend/src/x.ts", `const ${CAMEL} = 1; type ${PASCAL} = {}`, [CAMEL, PASCAL]],
    ["apps/backend/src/x.ts", `{ "${SNAKE}": 1 }`, [SNAKE]],
    // ไฟล์ allowlist แบบ literal: ใช้ token นอกเครื่องหมายคำพูดยังถูกจับ
    ["apps/storefront/e2e/xp-9-portal-withdraw.spec.ts", `"${SNAKE}" // ${SNAKE}`, [SNAKE]],
  ])("positive control %#: จับได้", (file, source, expected) => {
    expect(leftoverTokens(file, source)).toEqual(expected)
  })

  it.each([
    `has_${SNAKE}`,
    `has${PASCAL}`,
    `${SNAKE}_required`,
    `AFFILIATE_${SNAKE.toUpperCase()}_REQUIRED`,
    `${CAMEL}Required`,
    `${CAMEL}Load`,
    `getAffiliate${PASCAL}`,
    "modules/affiliate/utils/payout-info.ts",
  ])("ไม่จับชื่อที่คงไว้: %s", (source) => {
    expect(leftoverTokens("apps/backend/src/x.ts", source)).toEqual([])
  })

  it("literal ของ notice reason ผ่านเฉพาะไฟล์ใน allowlist", () => {
    const source = `notice === "${SNAKE}" || reason === '${SNAKE}'`
    expect(leftoverTokens("apps/storefront/src/modules/affiliate/components/withdraw-card/index.tsx", source)).toEqual([])
    expect(leftoverTokens("apps/storefront/src/other.tsx", source)).toEqual([SNAKE, SNAKE])
  })
})
