import { createRequire } from "node:module"
import { describe, expect, it } from "vitest"

// OPS-6 (docs/spec/07-scaling-ops.md AC-6): image เล็กด้วย standalone output
// และไม่ให้ `next dev` สร้าง AGENTS.md/CLAUDE.md เมื่อรันภายใต้ AI agent (AC-7)
describe("next.config.js — OPS-6 (AC-6)", () => {
  // next.config.js เรียก checkEnvVariables() ซึ่ง process.exit ถ้าไม่มี publishable key
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ??= "pk_test_ops6"
  const nextConfig = createRequire(import.meta.url)("../next.config.js") as {
    output?: string
    agentRules?: boolean
    experimental?: { serverActions?: { bodySizeLimit?: string }; proxyClientMaxBodySize?: string }
  }

  it('ใช้ output: "standalone"', () => {
    expect(nextConfig.output).toBe("standalone")
  })

  it("ปิด agentRules", () => {
    expect(nextConfig.agentRules).toBe(false)
  })

  // KYC-6c1 (spec 13 กฎ 6, ADR-052 D2): อัปเอกสาร ≤ 10 MB ผ่าน server action ทีละไฟล์ — เพดาน body ของ Next 11 MB
  // (server action + proxy/middleware ที่ buffer body) ส่วนเกิน 1 MB กันที่ reverse proxy เฉพาะหน้าสมัคร/โปรไฟล์ (KYC-8)
  it("KYC-6c1: serverActions.bodySizeLimit และ proxyClientMaxBodySize = 11mb", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe("11mb")
    expect(nextConfig.experimental?.proxyClientMaxBodySize).toBe("11mb")
  })
})
