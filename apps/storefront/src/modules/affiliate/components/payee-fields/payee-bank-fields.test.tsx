// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { FormProvider, useForm } from "react-hook-form"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { PayeeBankFields, type PayeeBankInput } from "./index"

// KYC-6a (spec 13 UI "PayeeBankFields", กฎ 5): ชุดช่องบัญชีธนาคาร — ตัวเลือกธนาคารจาก props (หน้าโหลดจาก backend; ไม่ copy ค่าคงที่)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const banks = [
  { code: "TH_BBL", name_th: "กรุงเทพ" },
  { code: "TH_KKB", name_th: "กสิกรไทย" },
]

function Host({ initial }: { initial: PayeeBankInput }) {
  const form = useForm<{ bank: PayeeBankInput }>({ defaultValues: { bank: initial } })
  return (
    <FormProvider {...form}>
      <form data-testid="host-form">
        <PayeeBankFields banks={banks} />
      </form>
    </FormProvider>
  )
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null

describe("PayeeBankFields", () => {
  it("มีช่องชื่อบัญชี/ธนาคาร/เลขที่บัญชี (label ไทย) และ FormData ใช้ชื่อแบบจุดของก้อน bank", () => {
    act(() =>
      root.render(<Host initial={{ account_name: "สมชาย ใจดี", bank_code: "TH_KKB", account_number: "1234567890" }} />)
    )
    expect((byTestId("affiliate-payee-bank-account-name") as HTMLInputElement).value).toBe("สมชาย ใจดี")
    expect((byTestId("affiliate-payee-bank-account-number") as HTMLInputElement).value).toBe("1234567890")
    expect((byTestId("affiliate-payee-bank-account-number") as HTMLInputElement).inputMode).toBe("numeric")
    expect(byTestId("affiliate-payee-bank-code")?.textContent).toContain("กสิกรไทย")
    for (const label of ["ชื่อบัญชี", "ธนาคาร", "เลขที่บัญชี"]) {
      expect(byTestId("host-form")?.textContent).toContain(label)
    }
    const data = Object.fromEntries(new FormData(byTestId("host-form") as HTMLFormElement).entries())
    expect(data).toEqual({
      "bank.account_name": "สมชาย ใจดี",
      "bank.bank_code": "TH_KKB",
      "bank.account_number": "1234567890",
    })
  })

  it("ยังไม่เลือกธนาคาร → trigger แสดงข้อความชวนเลือก (ไทย)", () => {
    act(() => root.render(<Host initial={{ account_name: "", bank_code: "", account_number: "" }} />))
    expect(byTestId("affiliate-payee-bank-code")?.textContent).toMatch(/เลือกธนาคาร/)
  })
})
