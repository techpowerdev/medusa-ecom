import { readdirSync, readFileSync, statSync } from "fs"
import path from "path"
import ts from "typescript"
import { ACTIVE_MEMBERSHIP_STATUSES } from "../utils/membership-status"

const SRC = path.resolve(__dirname, "../../..")
const SOURCE_OF_TRUTH = path.join(SRC, "modules/group_buy/utils/membership-status")

/**
 * GB-N40 (spec 04 กฎ 93h): ไฟล์ import ค่า (ไม่ใช่ `import type`) `ACTIVE_MEMBERSHIP_STATUSES` จาก utils/membership-status ไหม —
 * อ่านด้วย parser ของ TypeScript (ไม่ใช่ regex บนข้อความ) และ resolve path ของ module specifier เทียบกับไฟล์จริง
 * จึงไม่ขึ้นกับรูปแบบการเขียน import (หลายบรรทัด, ลำดับชื่อ, alias `as`, `"./x"` กับ `"../group_buy/x"`)
 */
const importsActiveStatuses = (file: string, text: string): boolean => {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
  return source.statements.some((stmt) => {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) return false
    const clause = stmt.importClause
    if (!clause || clause.isTypeOnly || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) return false
    if (path.resolve(path.dirname(file), stmt.moduleSpecifier.text) !== SOURCE_OF_TRUTH) return false
    return clause.namedBindings.elements.some(
      (el) => !el.isTypeOnly && (el.propertyName ?? el.name).text === "ACTIVE_MEMBERSHIP_STATUSES"
    )
  })
}

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) {
      return name === "__tests__" || name === "admin" ? [] : sourceFiles(full)
    }
    return /\.ts$/.test(name) ? [full] : []
  })

// spec 04 กฎ 90 (GB-N35): สถานะที่นับเป็นการเข้าร่วมมีแหล่งเดียว — join/สร้างกลุ่ม/leave (workflow) และ
// countActiveMembershipsByCampaign (module) import ค่าเดียวกัน ไม่ประกาศชุดซ้ำแล้วพึ่ง test ให้ตรงกัน
describe("ACTIVE_MEMBERSHIP_STATUSES (GB-N35)", () => {
  it("is the non-cancelled membership statuses", () => {
    expect(ACTIVE_MEMBERSHIP_STATUSES).toEqual(["joined", "awaiting_payment", "paid"])
  })

  it("is declared once (utils/membership-status.ts) — no duplicate list or COUNTED_ alias elsewhere in src", () => {
    const literal = /\[\s*"joined"\s*,\s*"awaiting_payment"\s*,\s*"paid"\s*\]/
    const offenders = sourceFiles(SRC)
      .filter((file) => !file.endsWith(path.join("utils", "membership-status.ts")))
      .filter((file) => {
        const text = readFileSync(file, "utf8")
        return literal.test(text) || /COUNTED_MEMBERSHIP_STATUSES/.test(text)
      })
      .map((file) => path.relative(SRC, file))
    expect(offenders).toEqual([])
  })

  it("service and the join/create/leave workflows import it from utils/membership-status", () => {
    const files = [
      "modules/group_buy/service.ts",
      "workflows/group-buy/join-group.ts",
      "workflows/group-buy/create-group.ts",
      "workflows/group-buy/leave-group.ts",
    ]
    const result = files.map((file) => {
      const full = path.join(SRC, file)
      return { file, imports: importsActiveStatuses(full, readFileSync(full, "utf8")) }
    })
    expect(result).toEqual(files.map((file) => ({ file, imports: true })))
  })

  // GB-N40 (AC-729): ตัวตรวจ import ไม่ขึ้นกับรูปแบบการเขียน — รูปที่ถูกต้องผ่าน, import จากที่อื่น/ชนิดเท่านั้น/ชื่ออื่นไม่ผ่าน
  it("import check follows the TypeScript AST, not source formatting", () => {
    const file = path.join(SRC, "workflows/group-buy/example.ts")
    const accepted = [
      `import { ACTIVE_MEMBERSHIP_STATUSES } from "../../modules/group_buy/utils/membership-status"`,
      `import {\n  LOCK_TTL,\n  ACTIVE_MEMBERSHIP_STATUSES,\n} from "../../modules/group_buy/utils/membership-status"`,
      `import { ACTIVE_MEMBERSHIP_STATUSES as ACTIVE } from '../../modules/group_buy/utils/membership-status'`,
    ]
    const rejected = [
      `import type { ACTIVE_MEMBERSHIP_STATUSES } from "../../modules/group_buy/utils/membership-status"`,
      `import { type ACTIVE_MEMBERSHIP_STATUSES } from "../../modules/group_buy/utils/membership-status"`,
      `import { ACTIVE_MEMBERSHIP_STATUSES } from "./join-group"`,
      `import { OTHER } from "../../modules/group_buy/utils/membership-status"`,
      `// import { ACTIVE_MEMBERSHIP_STATUSES } from "../../modules/group_buy/utils/membership-status"`,
    ]
    expect(accepted.map((text) => importsActiveStatuses(file, text))).toEqual(accepted.map(() => true))
    expect(rejected.map((text) => importsActiveStatuses(file, text))).toEqual(rejected.map(() => false))
    expect(importsActiveStatuses(path.join(SRC, "modules/group_buy/service.ts"), `import { ACTIVE_MEMBERSHIP_STATUSES } from "./utils/membership-status"`)).toBe(true)
  })
})
