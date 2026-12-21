import * as affiliateAccount from "../affiliate-account"
import { affiliateAction } from "../affiliate-account"

// AF-12b (spec 05 กฎ 37b): ปุ่มตามสถานะ affiliate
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

// spec 13 AC-433 (KYC-10a, กฎ 22): แอดมินไม่มีทางเขียนข้อมูลรับเงิน — lib ไม่มี schema/ค่าเริ่มต้นของฟอร์มเดิมเหลือ
describe("AC-433: ไม่มีของฟอร์มข้อมูลรับเงินเดิมของแอดมิน", () => {
  it("export เหลือเฉพาะ affiliateAction", () => {
    expect(Object.keys(affiliateAccount).sort()).toEqual(["affiliateAction"])
  })
})
