// LINE-11 (docs/spec/11-line-login.md AC-345, AC-356; กฎ 5, 7b, 7c, 12h, 15; ADR-048): เอกสาร ops ของ LINE Login
// + check:go-live ล้มเมื่อตั้ง env ทดสอบของ LINE (LINE_API_BASE_URL, NEXT_PUBLIC_LIFF_STUB)
import { readFileSync } from "fs"
import path from "path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { goLiveFailures } from "../scripts/check-go-live"

const repoRoot = path.resolve(__dirname, "../../../..")
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8")

/** เนื้อหาใต้หัวข้อ (ระดับใดก็ได้) จนถึงหัวข้อระดับเดียวกันหรือสูงกว่าถัดไป; ไม่มี → null */
function section(doc: string, title: string): string | null {
  const lines = doc.split(/\r?\n/)
  const start = lines.findIndex((line) => /^#{2,4} /.test(line) && line.replace(/^#+ /, "") === title)
  if (start < 0) {
    return null
  }
  const level = lines[start].match(/^#+/)![0].length
  const end = lines.findIndex((line, i) => i > start && new RegExp(`^#{1,${level}} `).test(line))
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n")
}

/** ชื่อ env (ตัวใหญ่ใน backtick) จากบรรทัดของหัวข้อ "Env" ใน spec ที่ขึ้นต้นด้วย `- <prefix>` */
function specEnvNames(prefix: string): string[] {
  const env = section(read("docs/spec/11-line-login.md"), "Env (Q-R60-4 — ชื่อเท่านั้น)") ?? ""
  const line = env.split(/\r?\n/).find((l) => l.startsWith(`- ${prefix}`)) ?? ""
  return [...line.matchAll(/`([A-Z][A-Z0-9_]+)`/g)].map((m) => m[1])
}

const declares = (envExample: string, name: string) => new RegExp(`^#?\\s*${name}=`, "m").test(envExample)

const doc = read("docs/ops/production.md")
const line = section(doc, "LINE Login (spec 11, ADR-048)") ?? ""

describe("AC-345 ชื่อ env ของ LINE ครบในเอกสารและ .env.example", () => {
  const backend = specEnvNames("backend")
  const storefront = specEnvNames("storefront")

  it("อ่านชื่อจากหัวข้อ Env ของ spec ได้ครบ", () => {
    expect(backend).toEqual(expect.arrayContaining(["LINE_CHANNEL_ID", "JWT_SECRET", "LINE_API_BASE_URL"]))
    expect(storefront).toEqual(
      expect.arrayContaining(["NEXT_PUBLIC_LINE_LOGIN_ENABLED", "NEXT_PUBLIC_LINE_LIFF_ID", "NEXT_PUBLIC_LIFF_STUB"])
    )
  })

  it("ทุกชื่อในหัวข้อ Env อยู่ในหัวข้อ LINE Login ของ production.md", () => {
    expect(line).not.toBe("")
    for (const name of [...backend, ...storefront]) {
      expect(`${name}: ${line.includes(name)}`).toBe(`${name}: true`)
    }
  })

  it("ชื่อ backend อยู่ใน apps/backend/.env.example และ storefront อยู่ใน apps/storefront/.env.example", () => {
    const be = read("apps/backend/.env.example")
    const sf = read("apps/storefront/.env.example")
    for (const name of backend) {
      expect(`${name}: ${declares(be, name)}`).toBe(`${name}: true`)
    }
    for (const name of storefront) {
      expect(`${name}: ${declares(sf, name)}`).toBe(`${name}: true`)
    }
  })

  it("build arg ของ storefront อยู่ในตาราง Storefront build args", () => {
    const args = section(doc, "Storefront build args") ?? ""
    expect(args).toContain("`NEXT_PUBLIC_LINE_LOGIN_ENABLED`")
    expect(args).toContain("`NEXT_PUBLIC_LINE_LIFF_ID`")
  })
})

describe("AC-345 / AC-356 ค่าใน LINE Developers console", () => {
  const consoleBody = section(doc, "LINE Developers console") ?? ""

  it("LIFF app ตัวเดียว endpoint ${STOREFRONT_URL}/th, scope openid profile email, Add friend option = On (aggressive)", () => {
    expect(consoleBody).toContain("ตัวเดียว")
    expect(consoleBody).toContain("`${STOREFRONT_URL}/th`")
    for (const scope of ["`openid`", "`profile`", "`email`"]) {
      expect(consoleBody).toContain(scope)
    }
    expect(consoleBody).toMatch(/`profile`[^\n]*getFriendship/)
    expect(consoleBody).toContain("Add friend option")
    expect(consoleBody).toContain("On (aggressive)")
  })

  it("Linked OA, Email address permission และ channel Published", () => {
    expect(consoleBody).toContain("Linked LINE Official Account")
    expect(consoleBody).toContain("Email address permission")
    expect(consoleBody).toContain("Published")
  })

  it("deep link ของ rich menu ทั้งลูกค้าและ affiliate", () => {
    expect(consoleBody).toContain("`https://liff.line.me/<LIFF ID>/line`")
    expect(consoleBody).toContain("`https://liff.line.me/<LIFF ID>/affiliate/line`")
  })
})

describe("AC-345 คำเตือน env ทดสอบ และ JWT_SECRET", () => {
  it.each([["LINE_API_BASE_URL"], ["NEXT_PUBLIC_LIFF_STUB"]])("%s มีคำเตือนห้ามตั้งบน staging/prod", (name) => {
    const warning = line.split(/\r?\n/).find((l) => l.includes(`\`${name}\``) && l.includes("ห้ามตั้ง")) ?? ""
    expect(warning).toContain("staging")
    expect(warning).toContain("prod")
  })

  it("หมุน JWT_SECRET แล้ว OTP ที่ค้างใช้ไม่ได้ (≤ 15 นาที) เพราะกุญแจ OTP derive จาก JWT_SECRET", () => {
    const rotate = section(doc, "หมุน `JWT_SECRET`") ?? ""
    expect(rotate).toContain("OTP")
    expect(rotate).toContain("≤ 15 นาที")
    expect(rotate).toContain("line-otp-v1")
    expect(rotate).toContain("line-otp-enc-v1")
  })
})

describe("AC-345 อีเมลติดเพดาน OTP (กฎ 7b)", () => {
  const limit = section(doc, "อีเมลติดเพดาน OTP (`LINE_EMAIL_VERIFICATION_LIMIT`)") ?? ""
  const blocks = [...limit.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1])
  const sql = blocks[0] ?? ""

  it("query แถว auth_verification ตาม entity_type = 'line_email' และ entity_id = อีเมล", () => {
    expect(sql).toContain("FROM auth_verification")
    expect(sql).toContain("entity_type = 'line_email'")
    expect(sql).toMatch(/entity_id = :'email'/)
    for (const col of ["auth_identity_id", "requested_at", "provider_metadata->>'request_count'", "provider_metadata->>'attempts'"]) {
      expect(sql).toContain(col)
    }
  })

  it("แสดงเฉพาะจำนวน/เวลา — SELECT ไม่ดึง entity_id (อีเมล) และเตือนห้ามคัดลอกอีเมลลง log/ticket", () => {
    const selects = blocks.flatMap((block) => [...block.matchAll(/SELECT([\s\S]*?)FROM/g)].map((m) => m[1]))
    expect(selects.length).toBeGreaterThan(1)
    for (const columns of selects) {
      // นับจำนวนอีเมลได้ (count DISTINCT) แต่ห้ามดึงค่าอีเมลออกมา
      expect(columns.replace(/count\((DISTINCT entity_id|\*)\)/gi, "")).not.toMatch(/\bentity_id\b|\*/i)
    }
    expect(limit).toMatch(/ไม่คัดลอกอีเมล/)
    expect(limit).toContain("ticket")
  })

  it("เพดานอีเมลต่างกัน ≤ 3 ต่อ identity: query นับ count(DISTINCT entity_id) ตาม auth_identity_id ใน 24 ชม.", () => {
    const perIdentity = blocks.find((block) => block.includes("count(DISTINCT entity_id)")) ?? ""
    expect(perIdentity).toContain("entity_type = 'line_email'")
    expect(perIdentity).toMatch(/auth_identity_id = :'identity'/)
    expect(perIdentity).toContain("interval '24 hours'")
  })

  it("ขั้นกู้คืน = รอครบ 24 ชม. ไม่ต้องแก้ DB", () => {
    expect(limit).toContain("รอครบ 24 ชม.")
    expect(limit).toContain("ไม่ต้องแก้ DB")
  })
})

describe("AC-345 / AC-356 smoke test กับ LINE จริง", () => {
  const smoke = section(doc, "Smoke test กับ LINE จริง") ?? ""

  it("ครอบ browser ภายนอก + LINE app iOS/Android, ร้าน + portal, liff.state และ OTP อีเมล", () => {
    for (const word of ["browser ภายนอก", "LINE app", "iOS", "Android", "ร้าน", "portal", "liff.state", "OTP"]) {
      expect(`${word}: ${smoke.includes(word)}`).toBe(`${word}: true`)
    }
  })

  it("เอกสารบอกข้อจำกัดของ check:go-live กับ build arg ของ storefront และสิ่งที่กันฝั่ง image", () => {
    const warning = line.split(/\r?\n/).find((l) => l.includes("มองไม่เห็น build arg")) ?? ""
    expect(warning).toContain("check:go-live")
    const next = line.split(/\r?\n/).find((l) => l.includes("line-6c-liff-loading.unit.spec.ts")) ?? ""
    expect(next).toContain("Dockerfile")
    expect(next).toContain("smoke test")
  })

  it("Add friend option ทดสอบด้วยบัญชีที่ยังไม่เคยยินยอม และ getFriendship ล้มดูจาก line_friend_checked_at ไม่เปลี่ยน", () => {
    const items = smoke.split(/\r?\n(?=\d+\. )/)
    const addFriend = items.find((item) => item.startsWith("4. ")) ?? ""
    expect(addFriend).toContain("ยังไม่เคยยินยอม channel นี้")
    expect(addFriend).toContain("บันทึกผล")
    const friend = items.find((item) => item.includes("getFriendship")) ?? ""
    expect(friend).toContain("ไม่เปลี่ยน")
    expect(friend).toContain("AC-354")
  })

  it.each([
    ["1. ", ["LINE-3c", "LINE-6b"]],
    ["3. ", ["LINE-4", "LINE-8a"]],
    ["6. ", ["LINE-6b", "LINE-7", "LINE-8a", "LINE-8b"]],
  ])("smoke ข้อ %s ระบุ task ที่ต้อง merge ก่อน", (prefix, tasks) => {
    const item = smoke.split(/\r?\n(?=\d+\. )/).find((i) => i.startsWith(prefix)) ?? ""
    for (const task of tasks) {
      expect(`${task}: ${item.includes(task)}`).toBe(`${task}: true`)
    }
  })

  it("AC-356 getFriendship บน browser ภายนอกและใน LINE app (เพื่อน/ไม่เป็นเพื่อน/บล็อก) + Add friend option", () => {
    const friend = smoke.split(/\r?\n(?=\d+\. )/).find((item) => item.includes("getFriendship")) ?? ""
    for (const word of ["browser ภายนอก", "LINE app", "เพื่อน", "ไม่เป็นเพื่อน", "บล็อก"]) {
      expect(`${word}: ${friend.includes(word)}`).toBe(`${word}: true`)
    }
    expect(smoke).toContain("Add friend option")
  })
})

/** container ปลอมของ goLiveFailures: ไม่มี region และ datctype ปกติ */
function fakeContainer() {
  const services: Record<string, unknown> = {
    query: { graph: async () => ({ data: [] }) },
    __pg_connection__: { raw: async () => ({ rows: [{ datctype: "en_US.utf8" }] }) },
  }
  return { resolve: (key: string) => services[key] } as unknown as MedusaContainer
}

describe("AC-345 check:go-live กับ env ทดสอบของ LINE", () => {
  const env = { NODE_ENV: "production", STRIPE_API_KEY: "sk_live_from_env" }

  it.each([["LINE_API_BASE_URL"], ["NEXT_PUBLIC_LIFF_STUB"]])("%s ที่มีค่า → FAIL; ไม่ตั้ง/ค่าว่าง → ผ่าน", async (name) => {
    const flagged = async (value?: string) =>
      (await goLiveFailures(fakeContainer(), { ...env, [name]: value })).some((f) => f.includes(name))

    expect(await flagged(undefined)).toBe(false)
    expect(await flagged("")).toBe(false)
    expect(await flagged("http://localhost:9010")).toBe(true)
    expect(await flagged("true")).toBe(true)
  })

  it("Go-live checklist มีรายการ LINE ที่อ้าง check:go-live และหัวข้อ LINE Login", () => {
    const goLive = section(doc, "Go-live checklist") ?? ""
    const item = goLive.split(/\r?\n(?=\d+\. )/).find((i) => i.includes("LINE Login")) ?? ""
    expect(item).toContain("LINE_API_BASE_URL")
    expect(item).toContain("NEXT_PUBLIC_LIFF_STUB")
    expect(item).toContain("check:go-live")
    expect(item).toContain("Smoke test กับ LINE จริง")
  })
})
