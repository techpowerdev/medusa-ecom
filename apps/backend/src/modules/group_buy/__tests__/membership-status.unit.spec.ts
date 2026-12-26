import { readdirSync, readFileSync, statSync } from "fs"
import path from "path"
import { ACTIVE_MEMBERSHIP_STATUSES } from "../utils/membership-status"

const SRC = path.resolve(__dirname, "../../..")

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
    for (const file of [
      "modules/group_buy/service.ts",
      "workflows/group-buy/join-group.ts",
      "workflows/group-buy/create-group.ts",
      "workflows/group-buy/leave-group.ts",
    ]) {
      const text = readFileSync(path.join(SRC, file), "utf8")
      expect({ file, imports: /import \{[^}]*\bACTIVE_MEMBERSHIP_STATUSES\b[^}]*\} from "[./]*(modules\/group_buy\/)?utils\/membership-status"/.test(text) }).toEqual({ file, imports: true })
    }
  })
})
