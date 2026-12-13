import fs from "node:fs"
import path from "node:path"
import { ESLint } from "eslint"
import { describe, expect, it, vi } from "vitest"

// LINE-N7 (spec 11 กฎ 23, AC-362): header ของ session portal มีตัวอ่านเดียว (`getAffiliateAuthHeaders`),
// `getLineLinkStatus` ใช้ `affiliateHeaders()` เหมือน link/unlink, ไม่มี eslint-disable ที่ไม่ใช้, ชื่อแท็บตอน `intent=link`
vi.mock("server-only", () => ({}))
vi.mock("@lib/data/customer", () => ({ retrieveAccountCustomer: vi.fn() }))
vi.mock("@lib/data/affiliate-portal", () => ({ getAffiliate: vi.fn() }))
vi.mock("@modules/line/components/line-login", () => ({ default: () => null }))
vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }))

const SRC = __dirname
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8")

/** body ของ `export async function <name>(` จนถึงการประกาศระดับบนสุดถัดไป */
const functionBody = (source: string, name: string) => {
  const start = source.indexOf(`export async function ${name}(`)
  expect(start, `ไม่พบ ${name}`).toBeGreaterThanOrEqual(0)
  const rest = source.slice(start + 1)
  const next = rest.search(/\n(export |const |function |type )/)
  return next === -1 ? rest : rest.slice(0, next)
}

describe("AC-362 (1) ตัวอ่าน header ของ session portal", () => {
  it("affiliate-portal.ts ไม่ประกาศ authHeaders และใช้ getAffiliateAuthHeaders", () => {
    const source = read("lib/data/affiliate-portal.ts")
    expect(source).not.toMatch(/\b(const|function)\s+authHeaders\b/)
    expect(source.match(/getAffiliateAuthHeaders\(/g)?.length ?? 0).toBeGreaterThanOrEqual(1)
  })

  it("getLineLinkStatus ใช้ affiliateHeaders( ไม่เรียก getAffiliateAuthHeaders ตรง", () => {
    const body = functionBody(read("lib/data/line-link.ts"), "getLineLinkStatus")
    expect(body).toContain("affiliateHeaders(")
    expect(body).not.toContain("getAffiliateAuthHeaders")
  })

  it("cookies.ts: คอมเมนต์ CORE-102 อยู่เหนือ hasSessionCheckMarker ไม่ใช่เหนือ getAffiliateAuthHeaders", () => {
    const lines = read("lib/data/cookies.ts").split("\n")
    const marker = lines.findIndex((l) => l.startsWith("export const hasSessionCheckMarker"))
    const affiliate = lines.findIndex((l) => l.startsWith("export const getAffiliateAuthHeaders"))
    const comment = lines.findIndex((l) => l.includes("CORE-102"))
    expect(comment).toBeGreaterThan(affiliate)
    expect(comment).toBeLessThan(marker)
    expect(lines.slice(comment, marker).every((l) => l.startsWith("//"))).toBe(true)
  })
})

describe("AC-362 (3) line-link/index.tsx ไม่มี eslint-disable ที่ไม่ใช้", () => {
  it("eslint แบบ reportUnusedDisableDirectives = error ไม่มีข้อความ", async () => {
    const eslint = new ESLint({
      cwd: path.join(SRC, ".."),
      overrideConfig: { linterOptions: { reportUnusedDisableDirectives: "error" } },
    })
    const [result] = await eslint.lintFiles([path.join(SRC, "modules/line/components/line-link/index.tsx")])
    expect(result.messages.map((m) => `${m.line}: ${m.message}`)).toEqual([])
  }, 60_000)
})

type Query = Record<string, string | string[] | undefined>
type MetadataFn = (props: {
  params: Promise<{ countryCode: string; path?: string[] }>
  searchParams: Promise<Query>
}) => Promise<{ title?: unknown; robots?: unknown }>

const metadataOf = async (load: () => Promise<unknown>, query: Query) => {
  const { generateMetadata } = (await load()) as { generateMetadata: MetadataFn }
  return generateMetadata({ params: Promise.resolve({ countryCode: "th" }), searchParams: Promise.resolve(query) })
}

const OTHER_QUERIES: Query[] = [{}, { intent: "login" }, { intent: ["link", "x"] }]

describe.each([
  {
    page: "ร้าน",
    load: () => import("./app/[countryCode]/(main)/line/[[...path]]/page"),
    link: "เชื่อมบัญชี LINE",
    login: "เข้าสู่ระบบด้วย LINE",
  },
  {
    page: "portal",
    load: () => import("./app/[countryCode]/(main)/affiliate/line/[[...path]]/page"),
    link: "เชื่อมบัญชี LINE ของแอฟฟิลิเอต",
    login: "เข้าสู่ระบบแอฟฟิลิเอตด้วย LINE",
  },
])("AC-362 (2) generateMetadata หน้า LINE ของ $page", ({ load, link, login }) => {
  it("intent=link → ชื่อแท็บเชื่อมบัญชี, robots noindex", async () => {
    const meta = await metadataOf(load, { intent: "link" })
    expect(meta.title).toBe(link)
    expect((meta.robots as { index?: boolean }).index).toBe(false)
  })

  it.each(OTHER_QUERIES)("ค่าอื่น %j → ชื่อเดิม, robots noindex", async (query) => {
    const meta = await metadataOf(load, query)
    expect(meta.title).toBe(login)
    expect((meta.robots as { index?: boolean }).index).toBe(false)
  })
})
