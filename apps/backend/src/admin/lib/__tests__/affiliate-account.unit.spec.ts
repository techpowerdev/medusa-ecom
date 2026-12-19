import { affiliateAction, hasEmptyPayoutField, payoutInfoForm, payoutInfoSchema } from "../affiliate-account"

// AF-12b (spec 05 กฎ 37b): ปุ่มตามสถานะ affiliate และ validator ของฟอร์มข้อมูลรับเงิน 3 ช่อง
describe("affiliateAction", () => {
  it("maps each status to its single action and target status", () => {
    expect(affiliateAction("pending")).toEqual({ label: "Approve", status: "active", confirm: false })
    expect(affiliateAction("active")).toEqual({ label: "Suspend", status: "suspended", confirm: true })
    expect(affiliateAction("suspended")).toEqual({
      label: "Reactivate",
      status: "active",
      confirm: false,
    })
  })
})

// ADM-9 (ADR-018 แถว 27): validator ของ drawer เป็น schema zod — ผลลัพธ์ต่อช่องเท่าเดิม
describe("payoutInfoSchema", () => {
  const errorsOf = (input: Record<string, string>) => {
    const result = payoutInfoSchema.safeParse(input)
    return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]))
  }

  it("trims the three fields, strips - and spaces from account_number and returns only those keys", () => {
    expect(
      payoutInfoSchema.parse({
        bank_name: "  KBank ",
        account_name: " Ann A. ",
        account_number: " 123-4-56789-0 ",
        promptpay_id: "x",
      }),
    ).toEqual({ account_type: "BANK_ACCOUNT", bank_name: "KBank", account_name: "Ann A.", account_number: "1234567890" })
    expect(
      payoutInfoSchema.parse({ bank_name: "K", account_name: "A", account_number: "123 456 789 012" }),
    ).toEqual({ account_type: "BANK_ACCOUNT", bank_name: "K", account_name: "A", account_number: "123456789012" })
  })

  // AF-15 (กฎ 39a, owner Q20): ตัด - และช่องว่างแล้วต้องเป็นตัวเลข 10–12 หลัก — แบบเดียวกับ validator ของ API
  it.each(["123-456-789", "1234567890123", "123456789A"])("rejects account_number %p", (account_number) => {
    expect(errorsOf({ bank_name: "K", account_name: "A", account_number })).toEqual({
      account_number: "Must be 10–12 digits",
    })
  })

  it("requires every field after trimming, with one message per field", () => {
    expect(errorsOf({ bank_name: " ", account_name: "Ann", account_number: "" })).toEqual({
      bank_name: "Required",
      account_number: "Required",
    })
    const result = payoutInfoSchema.safeParse({ bank_name: "K", account_name: "A", account_number: "" })
    expect(result.success ? [] : result.error.issues).toHaveLength(1)
  })
})

// XP-N6 (กฎ 27b, AC-396): account_name ≤ 255 code point เท่า validator ของ API — นับ code point ไม่ใช่ UTF-16 unit
describe("payoutInfoSchema — account_name ≤ 255 code point", () => {
  const base = { bank_name: "K", account_number: "1234567890" }

  it("255 code point ผ่าน (emoji 1 ตัว = 1 code point แม้เป็น 2 UTF-16 unit)", () => {
    expect(payoutInfoSchema.safeParse({ ...base, account_name: "😀".repeat(255) }).success).toBe(true)
    expect(payoutInfoSchema.safeParse({ ...base, account_name: "a".repeat(255) }).success).toBe(true)
  })

  it("256 code point → error ใต้ช่อง account_name", () => {
    for (const account_name of ["😀".repeat(256), "a".repeat(256)]) {
      const result = payoutInfoSchema.safeParse({ ...base, account_name })
      expect(result.success ? [] : result.error.issues.map((i) => [i.path[0], i.message])).toEqual([
        ["account_name", "Must be at most 255 characters"],
      ])
    }
  })
})

// XP-N6 (กฎ 27b): toast "Fill in all payout fields" เฉพาะเมื่อมีช่องบังคับว่าง (หลัง trim) — ผิดรูปแบบอย่างเดียวไม่ toast
describe("hasEmptyPayoutField", () => {
  const filled = payoutInfoForm({ bank_name: "K", account_name: "A", account_number: "12" })

  it("ครบทุกช่อง (แม้เลขผิดรูปแบบ/ไม่เลือกธนาคาร) → false", () => {
    expect(hasEmptyPayoutField(filled)).toBe(false)
  })

  it.each(["bank_name", "account_name", "account_number"] as const)("%s ว่างหรือมีแต่ช่องว่าง → true", (key) => {
    expect(hasEmptyPayoutField({ ...filled, [key]: "" })).toBe(true)
    expect(hasEmptyPayoutField({ ...filled, [key]: "  " })).toBe(true)
  })
})

describe("payoutInfoForm", () => {
  it("prefills from stored payout_info and falls back to empty strings", () => {
    expect(payoutInfoForm(null)).toEqual({
      account_type: "BANK_ACCOUNT",
      bank_code: "",
      bank_name: "",
      account_name: "",
      account_number: "",
    })
    expect(payoutInfoForm({ bank_name: "SCB", account_number: 42, promptpay_id: "x" })).toEqual({
      account_type: "BANK_ACCOUNT",
      bank_code: "",
      bank_name: "SCB",
      account_name: "",
      account_number: "",
    })
  })

  // XP-8a (spec 12 กฎ 7): แถวที่บันทึกด้วย account type/bank code เปิดมาเห็นค่าเดิม; type ที่ไม่รู้จัก → Bank account
  it("prefills account_type and bank_code", () => {
    expect(payoutInfoForm({ account_type: "MOBILE_NO", bank_name: "PP", account_name: "A", account_number: "0812345678" })).toMatchObject({
      account_type: "MOBILE_NO",
      bank_code: "",
    })
    expect(payoutInfoForm({ account_type: "x", bank_code: "TH_KBANK" })).toMatchObject({
      account_type: "BANK_ACCOUNT",
      bank_code: "TH_KBANK",
    })
  })
})

// XP-8a (spec 12 กฎ 7, AC-385): account type + bank code — ตรวจรูปแบบเลขตาม type ก่อนส่ง (เหมือน validator ของ API)
describe("payoutInfoSchema — account type และ bank code", () => {
  const base = { bank_name: "K", account_name: "A" }
  const errorsOf = (input: Record<string, string>) => {
    const result = payoutInfoSchema.safeParse(input)
    return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]))
  }

  // API รวม JSON ของ payout_info กับค่าเดิม → ส่ง account_type เสมอ (ไม่งั้น type PromptPay เดิมค้างกับเลขบัญชีธนาคาร)
  it("Bank account + bank code → ส่ง account_type และ bank_code; ไม่เลือกธนาคาร → ไม่ส่ง bank_code", () => {
    expect(
      payoutInfoSchema.parse({ ...base, account_type: "BANK_ACCOUNT", bank_code: "TH_KBANK", account_number: "123-456-7890" }),
    ).toEqual({ ...base, account_type: "BANK_ACCOUNT", bank_code: "TH_KBANK", account_number: "1234567890" })
    expect(payoutInfoSchema.parse({ ...base, account_type: "BANK_ACCOUNT", bank_code: "", account_number: "1234567890" })).toEqual({
      ...base,
      account_type: "BANK_ACCOUNT",
      account_number: "1234567890",
    })
  })

  it("bank code ที่ไม่อยู่ในรายการ Xendit → error", () => {
    expect(errorsOf({ ...base, account_type: "BANK_ACCOUNT", bank_code: "TH_XXX", account_number: "1234567890" })).toEqual({
      bank_code: "Select a bank from the list",
    })
  })

  it("PromptPay mobile: ^0\\d{9}$ และไม่ส่ง bank_code แม้ค้างในฟอร์ม", () => {
    expect(
      payoutInfoSchema.parse({ ...base, account_type: "MOBILE_NO", bank_code: "TH_KBANK", account_number: "081-234-5678" }),
    ).toEqual({ ...base, account_type: "MOBILE_NO", account_number: "0812345678" })
    expect(errorsOf({ ...base, account_type: "MOBILE_NO", bank_code: "", account_number: "1812345678" })).toEqual({
      account_number: "Must be a 10-digit mobile number starting with 0",
    })
  })

  it("PromptPay national ID: 13 หลัก + check digit", () => {
    expect(payoutInfoSchema.parse({ ...base, account_type: "NATIONAL_ID", bank_code: "", account_number: "1-1037-00000-00-3" })).toEqual({
      ...base,
      account_type: "NATIONAL_ID",
      account_number: "1103700000003",
    })
    expect(errorsOf({ ...base, account_type: "NATIONAL_ID", bank_code: "", account_number: "1103700000002" })).toEqual({
      account_number: "Must be a valid 13-digit national ID",
    })
  })

  it("account type ที่ไม่รู้จัก → error", () => {
    expect(errorsOf({ ...base, account_type: "EWALLET", bank_code: "", account_number: "1234567890" })).toHaveProperty("account_type")
  })
})
