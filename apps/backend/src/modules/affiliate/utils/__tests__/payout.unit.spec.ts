import { MathBN } from "@medusajs/framework/utils"
import { buildPayout, PayoutCandidateEntry } from "../payout"

const entry = (overrides: Partial<PayoutCandidateEntry> = {}): PayoutCandidateEntry => ({
  id: "affcom_1",
  amount: 100,
  currency: "thb",
  status: "approved",
  ...overrides,
})

// Q8: payout = Σ approved + Σ reversed ที่ยังไม่อยู่ใน payout ใด; ยอดสุทธิ ≤ 0 → ไม่สร้าง payout
describe("buildPayout", () => {
  it("sums approved entries (AC-7)", () => {
    expect(
      buildPayout([entry(), entry({ id: "affcom_2", amount: 50.25 })])
    ).toEqual({ amount: 150.25, currency: "thb", entry_ids: ["affcom_1", "affcom_2"] })
  })

  it("nets reversed entries against approved ones", () => {
    expect(
      buildPayout([
        entry({ amount: 100 }),
        entry({ id: "affcom_2", amount: -40, status: "reversed" }),
      ])
    ).toEqual({ amount: 60, currency: "thb", entry_ids: ["affcom_1", "affcom_2"] })
  })

  it("ignores pending and paid entries", () => {
    expect(
      buildPayout([
        entry(),
        entry({ id: "affcom_2", status: "pending" }),
        entry({ id: "affcom_3", status: "paid" }),
      ])
    ).toEqual({ amount: 100, currency: "thb", entry_ids: ["affcom_1"] })
  })

  it("returns null when the net is zero or negative (carried over)", () => {
    expect(
      buildPayout([entry(), entry({ id: "affcom_2", amount: -100, status: "reversed" })])
    ).toBeNull()
    expect(buildPayout([entry({ amount: -10, status: "reversed" })])).toBeNull()
    expect(buildPayout([])).toBeNull()
  })

  it("avoids floating point drift", () => {
    expect(
      buildPayout([entry({ amount: 0.1 }), entry({ id: "affcom_2", amount: 0.2 })])?.amount
    ).toEqual(0.3)
  })

  it("rejects entries in more than one currency", () => {
    expect(() =>
      buildPayout([entry(), entry({ id: "affcom_2", currency: "usd" })])
    ).toThrow(/currency/)
  })

  // spec 12 กฎ 3 (XP-3, AC-376): ทางถอนรับยอดเป็น BigNumber — ไม่ผ่าน number/float
  describe("{ exact: true }", () => {
    it("returns the amount as a BigNumber (0.1 × 3 + 0.2 = 0.5)", () => {
      const draft = buildPayout(
        [
          entry({ amount: 0.1 }),
          entry({ id: "affcom_2", amount: 0.1 }),
          entry({ id: "affcom_3", amount: 0.1 }),
          entry({ id: "affcom_4", amount: 0.2 }),
        ],
        { exact: true }
      )
      expect(typeof draft?.amount).not.toEqual("number")
      expect(MathBN.eq(draft!.amount, "0.5")).toBe(true)
      expect(draft?.currency).toEqual("thb")
      expect(draft?.entry_ids).toEqual(["affcom_1", "affcom_2", "affcom_3", "affcom_4"])
    })

    it("keeps the same rules: null when the net is not positive, one currency only", () => {
      expect(
        buildPayout([entry(), entry({ id: "affcom_2", amount: -100, status: "reversed" })], { exact: true })
      ).toBeNull()
      expect(() =>
        buildPayout([entry(), entry({ id: "affcom_2", currency: "usd" })], { exact: true })
      ).toThrow(/currency/)
    })
  })
})
