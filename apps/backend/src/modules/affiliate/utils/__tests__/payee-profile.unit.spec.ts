import { MedusaError } from "@medusajs/framework/utils"
import {
  AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED,
  AFFILIATE_PAYEE_ADDRESS_INVALID,
  AFFILIATE_PAYEE_INVALID,
} from "../../errors"
import {
  AFFILIATE_TERMS_VERSION,
  getPayeeMissing,
  normalizePayeeProfileInput,
  normalizeThaiPhone,
  PAYEE_MISSING_CODES,
  PayeeProfileInput,
  PayeeProfileState,
} from "../payee-profile"

// spec 13 AC-418 (KYC-2, กฎ 1–5, 7) — ข้อมูลทดสอบปลอมทั้งหมด: เลขผู้เสียภาษีสร้างจาก checksum ใน test, ชื่อ/อีเมลสังเคราะห์

/** เลข 13 หลักที่ผ่าน checksum จาก 12 หลักแรก */
const withCheckDigit = (first12: string) => {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += Number(first12[i]) * (13 - i)
  }
  return `${first12}${(11 - (sum % 11)) % 10}`
}

const TAX_ID = withCheckDigit("110170023070")
const BAD_TAX_ID = `${TAX_ID.slice(0, 12)}${(Number(TAX_ID[12]) + 1) % 10}`

const ADDRESS = {
  address_line: "99/1 หมู่บ้านทดสอบ",
  subdistrict: "พระบรมมหาราชวัง",
  district: "พระนคร",
  province: "กรุงเทพมหานคร",
  postal_code: "10200",
}

const BANK = { bank_code: "TH_KKB", account_number: "123-4-56789-0", account_name: "ทดสอบ ระบบ" }

const fullInput = (over: Partial<PayeeProfileInput> = {}): PayeeProfileInput => ({
  first_name: "ทดสอบ",
  last_name: "ระบบ",
  tax_id: TAX_ID,
  phone: "081-234-5678",
  contact_email: "payee@example.com",
  address: { ...ADDRESS },
  bank: { ...BANK },
  ...over,
})

const errorOf = async (fn: () => Promise<unknown>) => {
  try {
    await fn()
  } catch (e) {
    return e as MedusaError & { code?: string }
  }
  throw new Error("expected an error")
}

describe("normalizeThaiPhone (กฎ 2)", () => {
  it.each(["081-234-5678", "812345678", "+66812345678", "081 234 5678"])("มือถือรูปแบบที่รับ (#%#) → รูป E.164 เดียวกัน", (raw) => {
    expect(normalizeThaiPhone(raw)).toBe("+66812345678")
  })

  it("เบอร์บ้าน 02 → +66 + 8 หลัก", () => {
    expect(normalizeThaiPhone("02 123 4567")).toBe("+6621234567")
  })

  it.each([
    ["สั้นเกิน", "12345"],
    ["+66 ตามด้วย 0", "+66081234567"],
    ["ยาวเกิน", "08123456789"],
    ["มีตัวอักษร", "08123x5678"],
    ["ว่าง", ""],
  ])("รูปแบบผิด: %s → null", (_, raw) => {
    expect(normalizeThaiPhone(raw)).toBeNull()
  })
})

describe("normalizePayeeProfileInput (กฎ 1–5)", () => {
  it("ครบทุกช่อง → ค่าที่เก็บ (trim, เบอร์ +66, เลขบัญชีตัด -, account_type ค่าเริ่มต้น individual)", async () => {
    const out = await normalizePayeeProfileInput(
      fullInput({ first_name: "  ทดสอบ ", contact_email: " payee@example.com " }),
      { requireAll: true }
    )
    expect(out).toEqual({
      account_type: "individual",
      first_name: "ทดสอบ",
      last_name: "ระบบ",
      tax_id: TAX_ID,
      phone: "+66812345678",
      contact_email: "payee@example.com",
      ...ADDRESS,
      address_manual: false,
      bank_code: "TH_KKB",
      bank_account_number: "1234567890",
      bank_account_name: "ทดสอบ ระบบ",
    })
  })

  it("tax_id ที่มี - และช่องว่าง ถูกตัดก่อนตรวจ", async () => {
    const spaced = `${TAX_ID.slice(0, 1)}-${TAX_ID.slice(1, 5)} ${TAX_ID.slice(5)}`
    const out = await normalizePayeeProfileInput({ tax_id: spaced }, { requireAll: false })
    expect(out).toEqual({ tax_id: TAX_ID })
  })

  it("ที่อยู่: trim ก่อนตรวจกับ dataset และเก็บค่าที่ trim แล้ว", async () => {
    const out = await normalizePayeeProfileInput(
      { address: { ...ADDRESS, subdistrict: ` ${ADDRESS.subdistrict} `, province: ` ${ADDRESS.province}` } },
      { requireAll: false }
    )
    expect(out).toEqual({ ...ADDRESS, address_manual: false })
  })

  it("ที่อยู่: ทุกช่องข้อความถูก NFC ก่อนตรวจ/เก็บ", async () => {
    // อักษรไทยไม่มีลำดับที่ NFC เปลี่ยน (U+0E33 แยกเฉพาะ NFKD) จึงใช้ "e" + U+0301 → "é" (U+00E9); manual ข้ามการตรวจชุด
    const nfd = "Cafe\u0301"
    const nfc = "Caf\u00e9"
    const out = await normalizePayeeProfileInput(
      { address: { address_line: nfd, subdistrict: nfd, district: nfd, province: nfd, postal_code: "10200", manual: true } },
      { requireAll: false }
    )
    expect(nfd).not.toBe(nfc)
    expect(out).toEqual({
      address_line: nfc,
      subdistrict: nfc,
      district: nfc,
      province: nfc,
      postal_code: "10200",
      address_manual: true,
    })
  })

  it("แก้บางช่อง (requireAll: false) → คืนเฉพาะช่องที่ส่ง", async () => {
    expect(await normalizePayeeProfileInput({ phone: "0812345678" }, { requireAll: false })).toEqual({
      phone: "+66812345678",
    })
  })

  it("account_type business → AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED (กฎ 1)", async () => {
    const err = await errorOf(() => normalizePayeeProfileInput(fullInput({ account_type: "business" }), { requireAll: true }))
    expect(err.type).toBe(MedusaError.Types.INVALID_DATA)
    expect(err.code).toBe(AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED)
  })

  it.each<[string, Partial<PayeeProfileInput>, string]>([
    ["account_type อื่น", { account_type: "company" as never }, "account_type"],
    ["ชื่อ 51 code point", { first_name: "ก".repeat(51) }, "first_name"],
    ["นามสกุลมีตัวเลข", { last_name: "ระบบ2" }, "last_name"],
    ["ชื่อมีเลขไทย", { first_name: "ทดสอบ๑" }, "first_name"],
    ["ชื่อว่างหลัง trim", { first_name: "   " }, "first_name"],
    ["tax_id checksum ผิด", { tax_id: BAD_TAX_ID }, "tax_id"],
    ["tax_id 12 หลัก", { tax_id: TAX_ID.slice(0, 12) }, "tax_id"],
    ["phone สั้น", { phone: "12345" }, "phone"],
    ["phone +66 ตามด้วย 0", { phone: "+6608123456" }, "phone"],
    ["อีเมลผิดรูปแบบ", { contact_email: "not-an-email" }, "contact_email"],
    ["อีเมลว่าง", { contact_email: "" }, "contact_email"],
    ["อีเมลยาวเกิน 254", { contact_email: `${"a".repeat(64)}@${"b".repeat(186)}.com` }, "contact_email"],
    ["bank รหัสนอกรายการ", { bank: { ...BANK, bank_code: "TH_XXX" } }, "bank"],
    ["bank เลข 9 หลัก", { bank: { ...BANK, account_number: "123456789" } }, "bank"],
    ["bank ชื่อบัญชีว่าง", { bank: { ...BANK, account_name: " " } }, "bank"],
    ["bank ชื่อบัญชี 256 code point", { bank: { ...BANK, account_name: "ก".repeat(256) } }, "bank"],
    ["phone เป็น null", { phone: null as never }, "phone"],
    ["account_type เป็น null", { account_type: null as never }, "account_type"],
    ["bank เป็น null", { bank: null as never }, "bank"],
  ])("%s → AFFILIATE_PAYEE_INVALID ระบุชื่อ field", async (_, over, field) => {
    const err = await errorOf(() => normalizePayeeProfileInput(fullInput(over), { requireAll: true }))
    expect(err.type).toBe(MedusaError.Types.INVALID_DATA)
    expect(err.code).toBe(AFFILIATE_PAYEE_INVALID)
    expect(err.message).toContain(field)
  })

  it("ชื่อ 50 code point ผ่าน", async () => {
    const name = "ก".repeat(50)
    expect(await normalizePayeeProfileInput({ first_name: name }, { requireAll: false })).toEqual({ first_name: name })
  })

  it.each(["first_name", "last_name", "tax_id", "phone", "contact_email", "bank"] as const)(
    "requireAll: ขาด %s → AFFILIATE_PAYEE_INVALID",
    async (field) => {
      const input = fullInput()
      delete input[field]
      const err = await errorOf(() => normalizePayeeProfileInput(input, { requireAll: true }))
      expect(err.code).toBe(AFFILIATE_PAYEE_INVALID)
      expect(err.message).toContain(field)
    }
  )

  it.each<[string, unknown]>([
    ["address เป็น null", null],
    ["address เป็น {}", {}],
    ["address ไม่ส่ง (requireAll)", undefined],
  ])("%s → AFFILIATE_PAYEE_ADDRESS_INVALID", async (_, address) => {
    const input = fullInput({ address: address as never })
    if (address === undefined) {
      delete input.address
    }
    const err = await errorOf(() => normalizePayeeProfileInput(input, { requireAll: true }))
    expect(err.code).toBe(AFFILIATE_PAYEE_ADDRESS_INVALID)
  })

  it.each<[string, Partial<typeof ADDRESS>]>([
    ["ไม่ตรง dataset (รหัสไปรษณีย์ของแขวงอื่น)", { postal_code: "10210" }],
    ["อำเภอมีคำนำหน้า เขต", { district: "เขตพระนคร" }],
    ["รหัสไปรษณีย์ไม่ใช่ 5 หลัก", { postal_code: "1020" }],
    ["address_line ว่าง", { address_line: "  " }],
    ["address_line 256 code point", { address_line: "ก".repeat(256) }],
    ["ตำบล 101 code point", { subdistrict: "ก".repeat(101) }],
  ])("ที่อยู่ %s → AFFILIATE_PAYEE_ADDRESS_INVALID (กฎ 4)", async (_, over) => {
    const err = await errorOf(() =>
      normalizePayeeProfileInput(fullInput({ address: { ...ADDRESS, ...over } }), { requireAll: true })
    )
    expect(err.type).toBe(MedusaError.Types.INVALID_DATA)
    expect(err.code).toBe(AFFILIATE_PAYEE_ADDRESS_INVALID)
  })

  it("manual: true ข้ามการตรวจกับ dataset แต่เก็บ address_manual = true (กฎ 24)", async () => {
    const address = { ...ADDRESS, subdistrict: "ชุมชนที่ไม่มีในรายการ", manual: true }
    expect(await normalizePayeeProfileInput({ address }, { requireAll: false })).toEqual({
      ...ADDRESS,
      subdistrict: "ชุมชนที่ไม่มีในรายการ",
      address_manual: true,
    })
  })

  it("manual: true ยังตรวจรูปแบบ (รหัส 4 หลัก → error)", async () => {
    const err = await errorOf(() =>
      normalizePayeeProfileInput({ address: { ...ADDRESS, postal_code: "1020", manual: true } }, { requireAll: false })
    )
    expect(err.code).toBe(AFFILIATE_PAYEE_ADDRESS_INVALID)
  })
})

// spec 13 AC-445 (KYC-N1, กฎ 27a): ที่อยู่กรอกเอง — ตัดคำนำหน้าเขตปกครอง + ชื่อกรุงเทพฯ เป็นรูปเต็มตอนบันทึก
describe("normalizePayeeProfileInput ที่อยู่ manual (กฎ 27a)", () => {
  const manual = (over: Partial<typeof ADDRESS>) =>
    normalizePayeeProfileInput({ address: { ...ADDRESS, ...over, manual: true } }, { requireAll: false })

  it("ต.หนองบัว / อำเภอเมือง / จ.อุดรธานี → หนองบัว / เมือง / อุดรธานี", async () => {
    expect(
      await manual({ subdistrict: "ต.หนองบัว", district: "อำเภอเมือง", province: "จ.อุดรธานี", postal_code: "41000" })
    ).toEqual({
      ...ADDRESS,
      subdistrict: "หนองบัว",
      district: "เมือง",
      province: "อุดรธานี",
      postal_code: "41000",
      address_manual: true,
    })
  })

  it("แขวงบางรัก / เขตบางรัก / กทม. → บางรัก / บางรัก / กรุงเทพมหานคร", async () => {
    expect(await manual({ subdistrict: "แขวงบางรัก", district: "เขตบางรัก", province: "กทม." })).toEqual(
      expect.objectContaining({ subdistrict: "บางรัก", district: "บางรัก", province: "กรุงเทพมหานคร" })
    )
  })

  it.each([["กรุงเทพฯ"], ["กทม"], ["กรุงเทพ"], ["กรุงเทพมหานคร"], ["จังหวัดกรุงเทพมหานคร"]])(
    "province %s → กรุงเทพมหานคร",
    async (province) => {
      expect((await manual({ province })).province).toBe("กรุงเทพมหานคร")
    }
  )

  it("คำนำหน้าตามด้วยช่องว่าง → trim; ตัดครั้งเดียว (ตำบลตำบลX เหลือ ตำบลX)", async () => {
    expect(await manual({ subdistrict: "ตำบล หนองบัว", district: "อ. เมือง", province: "จังหวัด อุดรธานี" })).toEqual(
      expect.objectContaining({ subdistrict: "หนองบัว", district: "เมือง", province: "อุดรธานี" })
    )
    expect((await manual({ subdistrict: "ตำบลตำบลทดสอบ" })).subdistrict).toBe("ตำบลทดสอบ")
  })

  it("รูปย่อที่ส่วนที่เหลือมี . ไม่ถูกตัด: subdistrict จ.ป.ร. คงเดิม", async () => {
    expect((await manual({ subdistrict: "จ.ป.ร.", district: "กระบุรี", province: "ระนอง" })).subdistrict).toBe("จ.ป.ร.")
    expect((await manual({ subdistrict: "ต.จ.ป.ร." })).subdistrict).toBe("ต.จ.ป.ร.")
  })

  it.each<[string, Partial<typeof ADDRESS>]>([
    ["district เขต", { district: "เขต" }],
    ["subdistrict ต.", { subdistrict: "ต. " }],
    ["province จังหวัด", { province: "จังหวัด" }],
  ])("%s (เหลือว่างหลังตัด) → AFFILIATE_PAYEE_ADDRESS_INVALID เหมือนช่องว่าง (session หลักตัดสิน 2026-12-20, review #920)", async (_, over) => {
    const err = await errorOf(() => manual(over))
    expect(err.type).toBe(MedusaError.Types.INVALID_DATA)
    expect(err.code).toBe(AFFILIATE_PAYEE_ADDRESS_INVALID)
  })

  // review #920: NFC ไม่รวม นิคหิต + สระอา (U+0E4D U+0E32) เป็นสระอำ (U+0E33) — helper แปลงก่อนตัดคำนำหน้า
  it("สระอำแบบแยก (U+0E4D U+0E32) → ตัดคำนำหน้าได้ และเก็บเป็น U+0E33", async () => {
    const split = (value: string) => value.replace(/\u0E33/g, "\u0E4D\u0E32")
    expect(
      await manual({ subdistrict: split("ตำบลหนองบัว"), district: split("อำเภอเมืองลำพูน"), province: split("ลำพูน"), postal_code: "51000" })
    ).toEqual(expect.objectContaining({ subdistrict: "หนองบัว", district: "เมืองลำพูน", province: "ลำพูน" }))
  })

  it("manual false ไม่ถูกตัด (ค่าจากรายการตรวจกับ dataset ตรงตัว — เขตพระนคร ยังผิด)", async () => {
    expect(await normalizePayeeProfileInput({ address: { ...ADDRESS } }, { requireAll: false })).toEqual({
      ...ADDRESS,
      address_manual: false,
    })
    const err = await errorOf(() =>
      normalizePayeeProfileInput({ address: { ...ADDRESS, district: "เขตพระนคร" } }, { requireAll: false })
    )
    expect(err.code).toBe(AFFILIATE_PAYEE_ADDRESS_INVALID)
  })
})

describe("getPayeeMissing (กฎ 7)", () => {
  const complete: PayeeProfileState = {
    account_type: "individual",
    first_name: "ทดสอบ",
    last_name: "ระบบ",
    tax_id: TAX_ID,
    phone: "+66812345678",
    contact_email: "payee@example.com",
    terms_version: AFFILIATE_TERMS_VERSION,
    terms_accepted_at: new Date(),
    ...ADDRESS,
    bank_code: "TH_KKB",
    bank_account_number: "1234567890",
    bank_account_name: "ทดสอบ ระบบ",
    id_card_file_id: "private-affiliate-kyc-aff_1-id_card.png",
    bank_book_file_id: "private-affiliate-kyc-aff_1-bank_book.png",
    verification_status: "verified",
  }

  it("ไม่มีแถว → ทุกรหัสตามลำดับคงที่", () => {
    expect(PAYEE_MISSING_CODES).toEqual([
      "account_type",
      "name",
      "tax_id",
      "phone",
      "email",
      "terms",
      "address",
      "id_card_document",
      "bank_account",
      "bank_book_document",
      "verification",
    ])
    expect(getPayeeMissing(null)).toEqual([...PAYEE_MISSING_CODES])
  })

  it("ครบ + เอกสาร 2 ใบ + verified → []", () => {
    expect(getPayeeMissing(complete)).toEqual([])
  })

  it("ครบแต่ pending_review → [verification]", () => {
    expect(getPayeeMissing({ ...complete, verification_status: "pending_review" })).toEqual(["verification"])
  })

  it("terms version เก่า → มี terms", () => {
    expect(getPayeeMissing({ ...complete, terms_version: "1900-01-01" })).toEqual(["terms"])
  })

  it("ไม่มีเอกสารบัตร → มี id_card_document", () => {
    expect(getPayeeMissing({ ...complete, id_card_file_id: null })).toEqual(["id_card_document"])
  })

  it("account_type business (แก้ DB ตรง) → มี account_type", () => {
    expect(getPayeeMissing({ ...complete, account_type: "business" })).toEqual(["account_type"])
  })

  it("bank ไม่ผ่านกฎ 5 (รหัสธนาคารถูกถอด) → bank_account", () => {
    expect(getPayeeMissing({ ...complete, bank_code: "TH_GONE" })).toEqual(["bank_account"])
  })

  it.each(["address_line", "subdistrict", "district", "province", "postal_code"] as const)(
    "ที่อยู่ช่อง %s ว่าง → address",
    (field) => {
      expect(getPayeeMissing({ ...complete, [field]: "" })).toEqual(["address"])
      expect(getPayeeMissing({ ...complete, [field]: null })).toEqual(["address"])
    }
  )

  it("ที่อยู่ไม่ตรวจกับ dataset ซ้ำ (กฎ 4, 23)", () => {
    expect(getPayeeMissing({ ...complete, subdistrict: "ไม่มีใน dataset" })).toEqual([])
  })

  it("หลายรหัสเรียงตามลำดับคงที่", () => {
    expect(
      getPayeeMissing({
        ...complete,
        bank_book_file_id: null,
        first_name: "",
        verification_status: "rejected",
        contact_email: "",
      })
    ).toEqual(["name", "email", "bank_book_document", "verification"])
  })
})
