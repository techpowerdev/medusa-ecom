// LINE-N4 (docs/spec/11-line-login.md AC-358 (4); กฎ 21b): create-affiliate-account ตั้ง key ด้วย setAuthAppMetadataKeyStep ของเรา
// ไม่ใช่ setAuthAppMetadataStep ของ Medusa (compensation ลบ key ไม่ได้ — CLAUDE.md บทเรียน, LINE-N1)
import { readFileSync } from "fs"
import path from "path"

const source = readFileSync(path.resolve(__dirname, "../workflows/create-affiliate-account.ts"), "utf8")

describe("LINE-N4 create-affiliate-account (AC-358 (4))", () => {
  it("import setAuthAppMetadataKeyStep จาก steps/auth-app-metadata-key", () => {
    expect(source).toMatch(/import\s*\{[^}]*\bsetAuthAppMetadataKeyStep\b[^}]*\}\s*from\s*"\.\/steps\/auth-app-metadata-key"/)
  })

  it("ไม่มีคำว่า setAuthAppMetadataStep ในไฟล์", () => {
    expect(source).not.toContain("setAuthAppMetadataStep")
  })
})
