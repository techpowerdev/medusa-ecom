import { rejectFieldsOutside } from "../middlewares"

// spec 13 KYC-10b (AC-448, กฎ 13 — review #939): `fields` ของ route affiliate นอกรายการที่อนุญาต → 400 invalid_data
describe("rejectFieldsOutside (AC-448)", () => {
  const guard = rejectFieldsOutside(new Set(["id", "name", "payee_profile.verification_status"]))
  const run = (fields: unknown) => {
    const next = jest.fn()
    guard({ query: fields === undefined ? {} : { fields } } as never, {} as never, next)
    const [error] = next.mock.calls[0] ?? []
    return error as { type?: string; message?: string } | undefined
  }

  it.each([
    ["ไม่ส่ง fields", undefined],
    ["field ที่อนุญาต", "id,name"],
    ["+ relation field ที่อนุญาต", "+payee_profile.verification_status"],
    ["ช่องว่างนำหน้า (query string ถอด + เป็นช่องว่าง)", " payee_profile.verification_status"],
    ["-x ตัดออก ไม่เปิดข้อมูลเพิ่ม", "-name,-payee_profile.tax_id"],
    ["array (fields[]=)", ["id", "name"]],
  ])("ผ่าน: %s", (_, fields) => {
    expect(run(fields)).toBeUndefined()
  })

  it.each([
    ["คอลัมน์อื่นของ profile", "+payee_profile.tax_id"],
    ["ทั้ง relation แบบ *", "*payee_profile"],
    ["ทั้ง relation แบบ .*", "+payee_profile.*"],
    ["relation เปล่า", "+payee_profile"],
    ["แทนค่าเริ่มต้น", "id,payee_profile.bank_account_number"],
    ["ช่องว่างนำหน้า", " payee_profile.terms_ip"],
    ["array ที่มีตัวต้องห้าม", ["id", "payee_profile.tax_id"]],
    ["ข้าม relation กลับ", "+payee_profile.affiliate.email"],
  ])("400: %s", (_, fields) => {
    const error = run(fields)
    expect(error?.type).toBe("invalid_data")
    expect(error?.message).toMatch(/not valid/)
  })
})
