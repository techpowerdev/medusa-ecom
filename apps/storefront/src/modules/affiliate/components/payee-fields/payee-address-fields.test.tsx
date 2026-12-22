// @vitest-environment jsdom
import { zodResolver } from "@hookform/resolvers/zod"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { FormProvider, useForm } from "react-hook-form"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as z from "zod/mini"

import { EMPTY_PAYEE_ADDRESS, payeeAddressSchema, type PayeeAddressInput } from "@lib/forms/payee-address"

// KYC-6a (spec 13 กฎ 4, 15, 24; AC-432): ชุดช่องที่อยู่ — render ของจริง (RHF ผ่าน FormProvider, Popover/Command ของ shadcn, Field)
// mock เฉพาะ loader ของ wrapper (spy) ด้วยข้อมูลจำลองขนาดเล็ก; ไม่เรียก preload เอง (หน้าที่ใช้ component เป็นผู้เรียก — KYC-6b)
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom ไม่มี API ที่ Radix Popover/cmdk ใช้ (ADR-033 ผลที่ตามมา)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}

type Search = ReturnType<typeof import("@lib/thai-address").createThaiAddressSearch>
const h = vi.hoisted(() => ({ loader: vi.fn(), instance: null as unknown as Search }))

vi.mock("@lib/thai-address", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lib/thai-address")>()
  return {
    ...actual,
    preloadThaiAddress: () => h.instance.preloadThaiAddress(),
    searchThaiAddress: (q: string) => h.instance.searchThaiAddress(q),
    isThaiAddressLoaded: () => h.instance.isThaiAddressLoaded(),
  }
})

import { createThaiAddressSearch, preloadThaiAddress, searchThaiAddress } from "@lib/thai-address"
import { PAYEE_ADDRESS_AREA_ERROR } from "@lib/forms/payee-address"

import { PayeeAddressFields } from "./index"

const fakeData = {
  provinces: () => [
    { code: "10", name_th: "กรุงเทพมหานคร" },
    { code: "85", name_th: "ระนอง" },
  ],
  districts: (p: string) =>
    p === "10" ? [{ code: "1001", name_th: "เขตพระนคร" }] : [{ code: "8503", name_th: "กระบุรี" }],
  subdistricts: (d: string) =>
    d === "1001"
      ? [
          { name_th: "พระบรมมหาราชวัง", postal_codes: ["10200"] },
          { name_th: "วังบูรพาภิรมย์", postal_codes: ["10200"] },
          { name_th: "วัดราชบพิธ", postal_codes: ["10200"] },
        ]
      : [{ name_th: "จ.ป.ร.", postal_codes: ["85110"] }],
}

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const formSchema = z.object({ address: payeeAddressSchema })
let submitted: z.output<typeof formSchema> | null = null
let lastFormData: FormData | null = null
const lastSubmitted = (): z.output<typeof formSchema> | null => submitted

function Host({ initial }: { initial?: PayeeAddressInput }) {
  const form = useForm<z.input<typeof formSchema>, unknown, z.output<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { address: initial ?? EMPTY_PAYEE_ADDRESS },
  })
  return (
    <FormProvider {...form}>
    <form
      data-testid="host-form"
      onSubmit={(e) => {
        lastFormData = new FormData(e.currentTarget)
        void form.handleSubmit((v) => {
          submitted = v
        })(e)
      }}
    >
      <PayeeAddressFields />
      <button type="submit" data-testid="host-submit" />
    </form>
    </FormProvider>
  )
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  h.loader.mockReset()
  h.instance = createThaiAddressSearch(() => h.loader())
  submitted = null
  lastFormData = null
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null
const allByTestId = (id: string) => [...document.body.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)]
const input = (id: string) => byTestId(id) as HTMLInputElement
const flush = () => act(async () => {})
const render = (initial?: PayeeAddressInput) => act(() => root.render(<Host initial={initial} />))
const focus = (id: string) => act(() => byTestId(id)!.focus())
const click = (el: HTMLElement) => act(() => el.dispatchEvent(new MouseEvent("click", { bubbles: true })))
const type = async (el: HTMLInputElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}
const submit = async () => {
  await act(async () => {
    byTestId("host-form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  })
  await flush()
}
const THAI = /[฀-๿]/

/** เปิด Combobox → พิมพ์ → เลือกรายการแรกที่ตรง label */
async function pick(query: string, text: string) {
  click(byTestId("affiliate-payee-address-search")!)
  await flush()
  const searchInput = document.body.querySelector<HTMLInputElement>("[cmdk-input]")!
  expect(searchInput.placeholder).toBe("พิมพ์ตำบล อำเภอ จังหวัด หรือรหัสไปรษณีย์")
  await type(searchInput, query)
  await flush()
  const option = allByTestId("affiliate-payee-address-option").find((o) => o.textContent?.includes(text))
  expect(option, text).toBeTruthy()
  click(option!)
  await flush()
}

describe("PayeeAddressFields — การโหลด (กฎ 15)", () => {
  it("ก่อน focus ไม่มีการ import; focus → loading แล้วหายเมื่อโหลดเสร็จ", async () => {
    const d = deferred<typeof fakeData>()
    h.loader.mockReturnValue(d.promise)
    render()
    await flush()
    expect(h.loader).not.toHaveBeenCalled()
    expect(byTestId("affiliate-payee-address-loading")).toBeNull()

    focus("affiliate-payee-address-search")
    expect(h.loader).toHaveBeenCalledTimes(1)
    expect(byTestId("affiliate-payee-address-loading")?.textContent).toMatch(THAI)

    await act(async () => d.resolve(fakeData))
    expect(byTestId("affiliate-payee-address-loading")).toBeNull()
  })

  it("preloadThaiAddress() สองครั้ง + focus ระหว่างโหลด → loader ถูกเรียกครั้งเดียว", async () => {
    const d = deferred<typeof fakeData>()
    h.loader.mockReturnValue(d.promise)
    render()
    void preloadThaiAddress()
    void preloadThaiAddress()
    focus("affiliate-payee-address-search")
    expect(byTestId("affiliate-payee-address-loading")).not.toBeNull()
    await act(async () => d.resolve(fakeData))
    expect(h.loader).toHaveBeenCalledTimes(1)
    expect(byTestId("affiliate-payee-address-loading")).toBeNull()
  })

  it("AC-478: spinner ของ loading มี motion-reduce:animate-none (หยุดหมุนเมื่อ reduce motion)", async () => {
    const d = deferred<typeof fakeData>()
    h.loader.mockReturnValue(d.promise)
    render()
    focus("affiliate-payee-address-search")
    const svg = byTestId("affiliate-payee-address-loading")?.querySelector("svg")
    expect(svg).toBeTruthy()
    expect(svg!.classList.contains("animate-spin")).toBe(true)
    expect(svg!.classList.contains("motion-reduce:animate-none")).toBe(true)
    await act(async () => d.resolve(fakeData))
  })

  it("import ล้ม → load-error + ลิงก์ manual ยังใช้ได้; ปุ่มลองใหม่เรียก loader อีกครั้ง", async () => {
    h.loader.mockRejectedValueOnce(new Error("ChunkLoadError")).mockResolvedValue(fakeData)
    render()
    focus("affiliate-payee-address-search")
    await flush()
    const error = byTestId("affiliate-payee-address-load-error")
    expect(error?.textContent).toContain("โหลดรายการที่อยู่ไม่สำเร็จ")

    click(byTestId("affiliate-payee-address-retry")!)
    await flush()
    expect(h.loader).toHaveBeenCalledTimes(2)
    expect(byTestId("affiliate-payee-address-load-error")).toBeNull()
  })

  it("โหลดล้มแล้วกด \"ไม่พบที่อยู่ของฉัน\" → 4 ช่องแก้ได้", async () => {
    h.loader.mockRejectedValue(new Error("ChunkLoadError"))
    render()
    focus("affiliate-payee-address-search")
    await flush()
    expect(byTestId("affiliate-payee-address-load-error")).not.toBeNull()
    click(byTestId("affiliate-payee-address-manual")!)
    await flush()
    for (const id of ["subdistrict", "district", "province", "postal-code"]) {
      expect(input(`affiliate-payee-${id}`).readOnly, id).toBe(false)
    }
  })
})

describe("PayeeAddressFields — review #911 nits", () => {
  beforeEach(() => {
    h.loader.mockResolvedValue(fakeData)
  })

  const openAndType = async (query: string) => {
    click(byTestId("affiliate-payee-address-search")!)
    await flush()
    await type(document.body.querySelector<HTMLInputElement>("[cmdk-input]")!, query)
    await flush()
  }

  it("nit 1: รายการใน DOM เรียงตามผลของ searchThaiAddress (Command ไม่กรอง/เรียงเอง — shouldFilter={false})", async () => {
    render()
    await openAndType("10200")
    const expected = (await searchThaiAddress("10200")).map((o) => `${o.subdistrict} › ${o.district} › ${o.province} › ${o.postal_code}`)
    expect(expected.length).toBe(3)
    expect(allByTestId("affiliate-payee-address-option").map((o) => o.textContent)).toEqual(expected)
    // คำนำหน้าที่ wrapper ตัด ("เขต") ไม่อยู่ในข้อความของรายการ — ถ้า Command กรองเองจะไม่เหลือรายการ
    await type(document.body.querySelector<HTMLInputElement>("[cmdk-input]")!, "เขตพระนคร")
    await flush()
    expect(allByTestId("affiliate-payee-address-option")).toHaveLength(3)
  })

  it("nit 4: Command มี label (ชื่อที่เข้าถึงได้ของช่องค้นหาใน popover)", async () => {
    render()
    await openAndType("")
    const label = document.body.querySelector("[cmdk-label]")
    expect(label?.textContent).toMatch(THAI)
    const searchInput = document.body.querySelector<HTMLInputElement>("[cmdk-input]")!
    expect(label?.getAttribute("for")).toBe(searchInput.id)
  })

  it("nit 5: เปิด popover ระหว่างโหลด → loading อยู่ในรายการของ popover (ไม่ถูก popover บัง/list ว่าง)", async () => {
    const d = deferred<typeof fakeData>()
    h.loader.mockReturnValue(d.promise)
    render()
    click(byTestId("affiliate-payee-address-search")!)
    await flush()
    const loading = byTestId("affiliate-payee-address-loading")
    expect(loading?.textContent).toMatch(THAI)
    expect(loading?.closest("[cmdk-list]")).not.toBeNull()
    await act(async () => d.resolve(fakeData))
    expect(byTestId("affiliate-payee-address-loading")).toBeNull()
  })

  it("nit 6: ส่งล้มแล้วกด \"ไม่พบที่อยู่ของฉัน\" → error ตรวจใหม่ตามโหมดกรอกเอง (ไม่ค้างข้อความ \"เลือกจากรายการ\")", async () => {
    render()
    await submit()
    expect(byTestId("affiliate-payee-address-error")?.textContent).toBe(PAYEE_ADDRESS_AREA_ERROR)
    click(byTestId("affiliate-payee-address-manual")!)
    await flush()
    expect(byTestId("affiliate-payee-subdistrict-error")?.textContent).toBe("กรุณากรอกตำบล/แขวง")
    expect(byTestId("affiliate-payee-province-error")?.textContent).toBe("กรุณากรอกจังหวัด")
  })
})

describe("PayeeAddressFields — เลือก/ล้าง/กรอกเอง (กฎ 4, 15, 24)", () => {
  beforeEach(() => {
    h.loader.mockResolvedValue(fakeData)
  })

  it("เลือกรายการ → 4 ช่องอ่านอย่างเดียวมีค่า (toStoredArea: ไม่มี \"เขต\"), ส่งได้ manual = false; ปุ่มล้าง → ว่าง", async () => {
    render()
    for (const id of ["subdistrict", "district", "province", "postal-code"]) {
      expect(input(`affiliate-payee-${id}`).readOnly, id).toBe(true)
    }
    expect(byTestId("affiliate-payee-address-clear")).toBeNull()
    await pick("10200", "พระบรมมหาราชวัง")
    const option = "พระบรมมหาราชวัง › พระนคร › กรุงเทพมหานคร › 10200"
    expect(byTestId("affiliate-payee-address-search")?.textContent).toContain(option)
    expect(input("affiliate-payee-subdistrict").value).toBe("พระบรมมหาราชวัง")
    expect(input("affiliate-payee-district").value).toBe("พระนคร")
    expect(input("affiliate-payee-province").value).toBe("กรุงเทพมหานคร")
    expect(input("affiliate-payee-postal-code").value).toBe("10200")
    expect(input("affiliate-payee-subdistrict").readOnly).toBe(true)

    await type(input("affiliate-payee-address-line"), "99/1 ซอยสุขุมวิท 1")
    await submit()
    expect(submitted?.address).toEqual({
      address_line: "99/1 ซอยสุขุมวิท 1",
      subdistrict: "พระบรมมหาราชวัง",
      district: "พระนคร",
      province: "กรุงเทพมหานคร",
      postal_code: "10200",
      manual: false,
    })
    // FormData จาก DOM (server action) มีครบทุกช่องตามชื่อแบบจุด
    expect(Object.fromEntries(lastFormData!.entries())).toEqual({
      "address.address_line": "99/1 ซอยสุขุมวิท 1",
      "address.subdistrict": "พระบรมมหาราชวัง",
      "address.district": "พระนคร",
      "address.province": "กรุงเทพมหานคร",
      "address.postal_code": "10200",
      "address.manual": "false",
    })

    click(byTestId("affiliate-payee-address-clear")!)
    await flush()
    for (const id of ["subdistrict", "district", "province", "postal-code"]) {
      expect(input(`affiliate-payee-${id}`).value, id).toBe("")
    }
  })

  it('"จ.ป.ร." → ค่าที่เลือกคือ "จ.ป.ร." (ไม่ถูกตัด)', async () => {
    render()
    await pick("จ.ป.ร.", "จ.ป.ร.")
    expect(input("affiliate-payee-subdistrict").value).toBe("จ.ป.ร.")
    expect(input("affiliate-payee-district").value).toBe("กระบุรี")
  })

  it("ไม่ได้เลือก → error ใต้ช่องค้นหา `affiliate-payee-address-error` และไม่ส่ง", async () => {
    render()
    await type(input("affiliate-payee-address-line"), "1")
    await submit()
    expect(submitted).toBeNull()
    expect(byTestId("affiliate-payee-address-error")?.textContent).toMatch(THAI)
  })

  it("โหมด manual → 4 ช่องแก้ได้ + ข้อความแอดมินตรวจ, ค่าที่ส่ง manual = true; เลือกจากรายการภายหลัง → manual = false", async () => {
    render()
    click(byTestId("affiliate-payee-address-manual")!)
    await flush()
    expect(byTestId("affiliate-payee-address-manual-note")?.textContent).toContain("แอดมินจะตรวจที่อยู่กับรูปบัตรประชาชน")
    await type(input("affiliate-payee-address-line"), "1 หมู่ 2")
    await type(input("affiliate-payee-subdistrict"), "บ้านใหม่")
    await type(input("affiliate-payee-district"), "เมือง")
    await type(input("affiliate-payee-province"), "ตาก")
    await type(input("affiliate-payee-postal-code"), "63000")
    await submit()
    expect(submitted?.address).toEqual({
      address_line: "1 หมู่ 2",
      subdistrict: "บ้านใหม่",
      district: "เมือง",
      province: "ตาก",
      postal_code: "63000",
      manual: true,
    })
    expect(lastFormData!.get("address.manual")).toBe("true")

    await pick("10200", "พระบรมมหาราชวัง")
    expect(input("affiliate-payee-subdistrict").readOnly).toBe(true)
    submitted = null
    await submit()
    // อ่านผ่านฟังก์ชัน — TS แคบ `submitted` เป็น null หลังกำหนดค่าในฟังก์ชันเดียวกัน
    const after = lastSubmitted()
    expect(after?.address.manual).toBe(false)
    expect(after?.address.subdistrict).toBe("พระบรมมหาราชวัง")
  })

  it("โหมด manual ไม่ครบ → error ใต้ช่องที่ขาด", async () => {
    render()
    click(byTestId("affiliate-payee-address-manual")!)
    await flush()
    await type(input("affiliate-payee-address-line"), "1")
    await submit()
    expect(submitted).toBeNull()
    expect(byTestId("affiliate-payee-postal-code-error")?.textContent).toMatch(THAI)
  })
})
