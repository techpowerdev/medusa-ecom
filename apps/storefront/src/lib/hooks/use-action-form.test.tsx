// @vitest-environment jsdom
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"
import { act } from "react"
import { createRoot, hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { Controller, type UseFormReturn } from "react-hook-form"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import * as z from "zod/mini"

import { typeMismatchMessage, valueMissingMessage } from "@lib/util/field-validation"
import { trimInvisible } from "@lib/util/trim-invisible"

import { useActionForm } from "./use-action-form"

// SFUI-26a (spec 09 กฎ 100, 104, AC-262; ADR-043 D4): useActionForm ผูก RHF + zod กับ useActionState
// component ทดสอบประกอบตามคู่มือ React Hook Form ของ shadcn (Controller → Field → FieldLabel → control → FieldError) — ไม่ mock RHF/primitive
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const EMAIL_TITLE = "กรุณากรอกอีเมลให้ถูกต้อง"
const required = (label: string) =>
  z.string({ error: valueMissingMessage(label) }).check(z.refine((v) => trimInvisible(v) !== "", valueMissingMessage(label)))

const schema = z.object({
  first_name: required("ชื่อ"),
  email: z.pipe(required("อีเมล"), z.email(typeMismatchMessage("อีเมล", EMAIL_TITLE))),
  password: required("รหัสผ่าน"),
})

type State = { fieldErrors?: Record<string, string>; email?: string } | null
type Action = (state: State, payload: FormData) => Promise<State>

const FIELDS = [
  { name: "first_name", label: "ชื่อ", testId: "first-name-input" },
  { name: "email", label: "อีเมล", testId: "email-input" },
  { name: "password", label: "รหัสผ่าน", testId: "password-input" },
] as const

function TestForm({
  action,
  initialState = null,
  progressive = true,
}: {
  action: Action
  initialState?: State
  progressive?: boolean
}) {
  const { form, formProps, isPending } = useActionForm({
    schema,
    action,
    initialState,
    defaultValues: (state) => ({ first_name: "", email: state?.email ?? "", password: "" }),
    progressive,
  })
  return (
    <form {...formProps} data-testid="form">
      <input type="hidden" name="country_code" value="th" />
      {FIELDS.map(({ name, label, testId }) => (
        <Controller
          key={name}
          name={name}
          control={form.control}
          render={({ field, fieldState }) => {
            const control = {
              ...field,
              id: name,
              required: true,
              "aria-invalid": fieldState.invalid || undefined,
              "aria-describedby": fieldState.invalid ? `${name}-error` : undefined,
              "data-testid": testId,
            }
            return (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={name} data-testid={`${testId}-label`}>
                  {label}
                  <RequiredMark />
                </FieldLabel>
                {name === "password" ? <PasswordInput {...control} /> : <Input {...control} type={name === "email" ? "email" : "text"} />}
                {fieldState.invalid && <FieldError id={`${name}-error`} data-testid={`${testId}-error`} errors={[fieldState.error]} />}
              </Field>
            )
          }}
        />
      ))}
      <button type="submit" disabled={isPending} data-testid="submit">
        ส่ง
      </button>
    </form>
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

const $ = (testId: string) => container.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
const input = (testId: string) => $(testId) as HTMLInputElement

const render = async (action: Action, initialState: State = null) => {
  await act(async () => root.render(<TestForm action={action} initialState={initialState} />))
}

const type = async (testId: string, value: string) => {
  await act(async () => {
    const el = input(testId)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

const submit = async (times = 1) => {
  await act(async () => {
    for (let i = 0; i < times; i++) $("submit")!.click()
  })
}

const fillValid = async () => {
  await type("first-name-input", "สมชาย")
  await type("email-input", "a@example.com")
  await type("password-input", "secret")
}

const deferred = () => {
  let resolve!: (state: State) => void
  const promise = new Promise<State>((r) => (resolve = r))
  return { promise, resolve }
}

describe("useActionForm (กฎ 100, AC-262)", () => {
  it("(1) ช่องบังคับว่าง → ไม่เรียก action, error ใต้ช่อง, aria-invalid/describedby, focus ช่องแรกที่ผิด", async () => {
    const action = vi.fn<Action>(async () => null)
    await render(action)
    await type("email-input", "a@example.com")
    await submit()

    expect(action).not.toHaveBeenCalled()
    expect($("first-name-input-error")?.textContent).toBe("กรุณากรอกชื่อ")
    expect($("password-input-error")?.textContent).toBe("กรุณากรอกรหัสผ่าน")
    expect($("email-input-error")).toBeNull()
    const first = input("first-name-input")
    expect(first.getAttribute("aria-invalid")).toBe("true")
    expect(first.getAttribute("aria-describedby")).toBe($("first-name-input-error")!.id)
    expect(document.activeElement).toBe(first)
  })

  it("(1) ช่องที่มีแต่ช่องว่าง/zero-width → กรุณากรอก<label>", async () => {
    const action = vi.fn<Action>(async () => null)
    await render(action)
    await fillValid()
    await type("first-name-input", "  \u200B ")
    await submit()
    expect(action).not.toHaveBeenCalled()
    expect($("first-name-input-error")?.textContent).toBe("กรุณากรอกชื่อ")
  })

  it("(1) validation ไม่ผ่าน → ปลด lock: กรอกให้ครบแล้วส่งอีกครั้ง → action 1 ครั้ง", async () => {
    const action = vi.fn<Action>(async () => null)
    await render(action)
    await submit()
    expect(action).not.toHaveBeenCalled()
    expect($("first-name-input-error")?.textContent).toBe("กรุณากรอกชื่อ")

    await fillValid()
    // กฎ 100b: แก้ค่าจนผ่าน → error ของช่องหาย (reValidateMode onChange)
    expect($("first-name-input-error")).toBeNull()
    expect($("email-input-error")).toBeNull()
    expect($("password-input-error")).toBeNull()

    await submit()
    expect(action).toHaveBeenCalledTimes(1)
  })

  it("(2) กรอกครบ → action 1 ครั้งด้วย FormData จาก DOM รวม hidden input", async () => {
    const action = vi.fn<Action>(async () => null)
    await render(action)
    await fillValid()
    await submit()

    expect(action).toHaveBeenCalledTimes(1)
    const fd = action.mock.calls[0][1]
    expect(Object.fromEntries(fd.entries())).toEqual({
      country_code: "th",
      first_name: "สมชาย",
      email: "a@example.com",
      password: "secret",
    })
  })

  it("(2) submit สองครั้งติดระหว่าง pending → action 1 ครั้ง; action จบแล้วส่งได้อีก", async () => {
    const pending = deferred()
    const action = vi.fn<Action>(() => pending.promise)
    await render(action)
    await fillValid()
    await submit(2)
    expect(action).toHaveBeenCalledTimes(1)

    await submit()
    expect(action).toHaveBeenCalledTimes(1)

    await act(async () => pending.resolve(null))
    action.mockImplementation(async () => null)
    await submit()
    expect(action).toHaveBeenCalledTimes(2)
  })

  it("(3) fieldErrors จาก server → ใต้ช่อง + focus; แก้ค่าจนผ่าน schema → error หาย", async () => {
    const action = vi.fn<Action>(async () => ({ fieldErrors: { email: "ข้อความ" } }))
    await render(action)
    await fillValid()
    await submit()

    expect(action).toHaveBeenCalledTimes(1)
    expect($("email-input-error")?.textContent).toBe("ข้อความ")
    expect(input("email-input").getAttribute("aria-invalid")).toBe("true")
    expect(document.activeElement).toBe(input("email-input"))
    // React ไม่ reset ฟอร์ม (กฎ 100e)
    expect(input("first-name-input").value).toBe("สมชาย")

    await type("email-input", "b@example.com")
    expect($("email-input-error")).toBeNull()
    expect(input("email-input").hasAttribute("aria-invalid")).toBe(false)
  })

  it("(3) ส่งใหม่ล้าง error จาก server รอบก่อน", async () => {
    const action = vi
      .fn<Action>()
      .mockResolvedValueOnce({ fieldErrors: { first_name: "ชื่อซ้ำ" } })
      .mockResolvedValueOnce({ fieldErrors: { email: "อีเมลซ้ำ" } })
    await render(action)
    await fillValid()
    await submit()
    expect($("first-name-input-error")?.textContent).toBe("ชื่อซ้ำ")

    await submit()
    expect(action).toHaveBeenCalledTimes(2)
    expect($("first-name-input-error")).toBeNull()
    expect($("email-input-error")?.textContent).toBe("อีเมลซ้ำ")
  })

  it("(4) หลัง mount <form> มี noValidate; HTML จาก server ไม่มี novalidate", async () => {
    const action = vi.fn<Action>(async () => null)
    const html = renderToString(<TestForm action={action} />)
    expect(html).toContain("<form")
    expect(html).not.toMatch(/novalidate/i)
    // กฎ 101: ฟอร์ม PE มี action บน <form> (React render เป็น javascript: URL ก่อน hydrate); ฟอร์มที่ไม่ใช่ PE ไม่มี
    const formTag = (markup: string) => markup.match(/<form[^>]*>/)![0]
    expect(formTag(html)).toMatch(/\saction="/)
    expect(formTag(renderToString(<TestForm action={action} progressive={false} />))).not.toMatch(/\saction=/)

    await render(action)
    expect(($("form") as HTMLFormElement).noValidate).toBe(true)
  })

  it("(4) HTML จาก server ของ state ที่มี fieldErrors (ผลแบบไม่มี JS) แสดง error ใต้ช่องและค่าที่กรอก (กฎ 101)", () => {
    const action = vi.fn<Action>(async () => null)
    const html = renderToString(
      <TestForm action={action} initialState={{ fieldErrors: { first_name: "กรุณากรอกชื่อ" }, email: "a@example.com" }} />
    )
    const doc = new DOMParser().parseFromString(html, "text/html")
    const q = (id: string) => doc.querySelector(`[data-testid="${id}"]`)
    expect(q("first-name-input-error")?.textContent).toBe("กรุณากรอกชื่อ")
    expect(q("first-name-input")?.getAttribute("aria-invalid")).toBe("true")
    expect(q("email-input")?.getAttribute("value")).toBe("a@example.com")
  })
})

describe("useActionForm method ของ <form> (กฎ 109a, AC-284)", () => {
  // component ที่ส่ง formProps ออกมาตรวจ key โดยตรง
  type Props = Record<string, unknown>
  function Probe({ progressive, capture }: { progressive?: boolean; capture: (props: Props) => void }) {
    const { formProps } = useActionForm({
      schema,
      action: async () => null,
      initialState: null as State,
      progressive,
    })
    capture(formProps)
    return <form {...formProps} data-testid="form" />
  }
  const formTag = (markup: string) => markup.match(/<form[^>]*>/)![0]

  it("(1) ไม่ progressive → method post, ไม่มี action/encType; HTML จาก server มี method=\"post\" ไม่มี action=/enctype=", () => {
    let captured: Props = {}
    const html = renderToString(<Probe capture={(props) => (captured = props)} />)
    expect(captured.method).toBe("post")
    expect("action" in captured).toBe(false)
    expect("encType" in captured).toBe(false)
    const tag = formTag(html)
    expect(tag).toMatch(/\smethod="post"/)
    expect(tag).not.toMatch(/\saction=/)
    expect(tag).not.toMatch(/enctype=/i)
  })

  it("(2) progressive → ไม่มี key method และ React ไม่เตือน encType/method", async () => {
    // React เตือนครั้งเดียวต่อ module (`didWarnFormActionMethod`) — ถ้า test อื่นในไฟล์ทำให้เตือนไปก่อน spy จะไม่เห็น
    // ตัวกันหลักคือ assertion ว่า formProps ไม่มี key `method`; spy เป็นตัวกันเสริม
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      let captured: Props = {}
      await act(async () => root.render(<Probe progressive capture={(props) => (captured = props)} />))
      expect("action" in captured).toBe(true)
      expect("method" in captured).toBe(false)
      expect(($("form") as HTMLFormElement).getAttribute("method")).toBeNull()
      const warned = spy.mock.calls.some((args) => args.some((a) => String(a).includes("encType or method")))
      expect(warned).toBe(false)
    } finally {
      spy.mockRestore()
    }
  })
})

describe("useActionForm attribute data-action-form (SFUI-27 กฎ 111, AC-294)", () => {
  // globals.css ตั้ง scroll-margin-top ให้ control ใน `[data-action-form]` — focus ช่องที่ผิดแล้ว label ไม่โดน header sticky บัง
  function Probe({ progressive }: { progressive?: boolean }) {
    const { formProps } = useActionForm({ schema, action: async () => null, initialState: null as State, progressive })
    return <form {...formProps} data-testid="form" />
  }

  it.each([false, true])("progressive=%s → <form> มี data-action-form ทั้ง HTML จาก server และหลัง hydrate", async (progressive) => {
    const html = renderToString(<Probe progressive={progressive} />)
    expect(html.match(/<form[^>]*>/)![0]).toMatch(/\sdata-action-form=""/)
    await act(async () => root.render(<Probe progressive={progressive} />))
    expect($("form")!.hasAttribute("data-action-form")).toBe(true)
  })
})

describe("PasswordInput / RequiredMark (กฎ 104, AC-262 (5))", () => {
  it("ปุ่ม <t>-toggle ชื่อไทยตามสถานะ กดแล้ว type=text + aria-pressed=true", async () => {
    await render(vi.fn<Action>(async () => null))
    const toggle = $("password-input-toggle")!
    expect(input("password-input").type).toBe("password")
    expect(toggle.getAttribute("aria-label")).toBe("แสดงรหัสผ่าน")
    expect(toggle.getAttribute("aria-pressed")).toBe("false")
    expect(toggle.getAttribute("type")).toBe("button")

    await act(async () => toggle.click())
    expect(input("password-input").type).toBe("text")
    expect(toggle.getAttribute("aria-label")).toBe("ซ่อนรหัสผ่าน")
    expect(toggle.getAttribute("aria-pressed")).toBe("true")
  })

  it("RequiredMark อยู่ใน label แบบ aria-hidden และชื่อที่เข้าถึงได้ของช่องไม่มี *", async () => {
    await render(vi.fn<Action>(async () => null))
    for (const { testId, label } of FIELDS) {
      const labelEl = $(`${testId}-label`)!
      const mark = labelEl.querySelector("span")!
      expect(mark.textContent).toBe("*")
      expect(mark.getAttribute("aria-hidden")).toBe("true")
      expect(mark.className).toContain("text-destructive")

      // ชื่อจาก <label for> โดยตัด element ที่ aria-hidden ออก
      const control = input(testId)
      const named = Array.from(control.labels ?? [])
      expect(named).toContain(labelEl)
      const clone = labelEl.cloneNode(true) as HTMLElement
      clone.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove())
      expect(clone.textContent?.trim()).toBe(label)
    }
  })
})

describe("useActionForm ค่าที่พิมพ์ก่อน hydrate (CORE-N12 spec 01 กฎข้อ 192, AC-512 (1))", () => {
  // HTML จาก server → ตั้ง value ใน DOM (ผู้ใช้พิมพ์/autofill ก่อน JS โหลด) → hydrateRoot → ค่าในช่องและใน RHF ต้องเป็นค่าใน DOM
  type Values = { first_name: string; nick?: string | null; note?: string | null; tag: string }
  const looseSchema = z.object({
    first_name: z.string(),
    nick: z.optional(z.nullable(z.string())),
    note: z.optional(z.nullable(z.string())),
    tag: z.string(),
  })
  type Form = UseFormReturn<Values, unknown, Values>
  type Defaults = Partial<Record<keyof Values, string | null | undefined>>

  function HydrateForm({ defaults, onForm }: { defaults: Defaults; onForm?: (form: Form) => void }) {
    const { form, formProps } = useActionForm({
      schema: looseSchema,
      action: async () => null,
      initialState: null as State,
      defaultValues: defaults as Values,
    })
    onForm?.(form as unknown as Form)
    const text = (name: keyof Values, testId: string) => (
      <Controller
        name={name}
        control={form.control}
        render={({ field }) => <Input {...field} value={field.value ?? ""} data-testid={testId} />}
      />
    )
    return (
      <form {...formProps} data-testid="form">
        <input type="hidden" name="country_code" defaultValue="th" data-testid="country-code" />
        {text("first_name", "first-name-input")}
        {text("nick", "nick-input")}
        {text("note", "note-input")}
        {text("tag", "tag-input")}
        {/* ชื่อซ้ำกับช่องที่ลงทะเบียน → namedItem คืน RadioNodeList → ข้าม */}
        <input type="hidden" name="tag" defaultValue="" />
      </form>
    )
  }

  let hydrated: Root | undefined
  afterEach(() => {
    if (hydrated) act(() => hydrated!.unmount())
    hydrated = undefined
  })

  /** render บน server → แก้ DOM ตาม `typed` → hydrate; คืน form ของ client และ spy ของ setValue */
  const hydrateWith = async (defaults: Defaults, typed: Record<string, string>) => {
    const host = document.createElement("div")
    document.body.appendChild(host)
    host.innerHTML = renderToString(<HydrateForm defaults={defaults} />)
    for (const [testId, value] of Object.entries(typed)) {
      ;(host.querySelector(`[data-testid="${testId}"]`) as HTMLInputElement).value = value
    }
    let form: Form | undefined
    let setValue: ReturnType<typeof vi.spyOn> | undefined
    const onForm = (f: Form) => {
      if (form) return
      form = f
      setValue = vi.spyOn(f, "setValue")
    }
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      await act(async () => {
        hydrated = hydrateRoot(host, <HydrateForm defaults={defaults} onForm={onForm} />)
      })
    } finally {
      spy.mockRestore()
    }
    const dom = (testId: string) => (host.querySelector(`[data-testid="${testId}"]`) as HTMLInputElement).value
    return { form: form!, setValue: setValue!, dom, host }
  }

  it("(a) ช่องค่าเริ่ม \"\" ที่พิมพ์ใน DOM ก่อน hydrate → ช่องและ RHF ได้ค่าที่พิมพ์", async () => {
    const { form, dom } = await hydrateWith({ first_name: "", tag: "" }, { "first-name-input": "สมชาย" })
    expect(dom("first-name-input")).toBe("สมชาย")
    expect(form.getValues("first_name")).toBe("สมชาย")
    expect(form.getFieldState("first_name").isDirty).toBe(true)
  })

  it("(i) ค่าเริ่มไม่ว่างที่ DOM ไม่ถูกแตะ → คงค่าเริ่ม ไม่ dirty", async () => {
    const { form, dom, setValue } = await hydrateWith({ first_name: "สมชาย", tag: "" }, {})
    expect(dom("first-name-input")).toBe("สมชาย")
    expect(form.getValues("first_name")).toBe("สมชาย")
    expect(form.getFieldState("first_name").isDirty).toBe(false)
    expect(setValue).not.toHaveBeenCalled()
  })

  it.each([
    ["แก้เป็นค่าอื่น", "สมหญิง"],
    ["ลบจนว่าง", ""],
  ])("(ii) ค่าเริ่มไม่ว่างแต่ถูก%sใน DOM ก่อน hydrate → ได้ค่าใน DOM และ dirty", async (_label, value) => {
    const { form, dom } = await hydrateWith({ first_name: "สมชาย", tag: "" }, { "first-name-input": value })
    expect(dom("first-name-input")).toBe(value)
    expect(form.getValues("first_name")).toBe(value)
    expect(form.getFieldState("first_name").isDirty).toBe(true)
  })

  it("(iii) ค่าใน RHF เป็น undefined / null ขณะ DOM เป็น \"\" → ไม่ setValue ไม่ dirty", async () => {
    const { form, setValue } = await hydrateWith({ first_name: "", nick: undefined, note: null, tag: "" }, {})
    expect(setValue).not.toHaveBeenCalled()
    expect(form.getValues("nick")).toBeUndefined()
    expect(form.getValues("note")).toBeNull()
    expect(form.getFieldState("nick").isDirty).toBe(false)
    expect(form.getFieldState("note").isDirty).toBe(false)
    expect(form.formState.isDirty).toBe(false)
  })

  it("(iv) hidden ที่ไม่ได้ลงทะเบียนไม่ถูกอ่าน; ช่องชื่อซ้ำ (RadioNodeList) ถูกข้าม", async () => {
    const { form, setValue } = await hydrateWith(
      { first_name: "", tag: "" },
      { "country-code": "xx", "tag-input": "ซ้ำ" }
    )
    expect((form.getValues() as Record<string, unknown>).country_code).toBeUndefined()
    expect(form.getValues("tag")).toBe("")
    expect(setValue).not.toHaveBeenCalled()
  })
})

describe("useActionForm ข้าม checkbox ที่ลงทะเบียนกับ RHF ตอน hydrate (CORE-N12 กฎข้อ 192a, AC-512 (1) — review #1020)", () => {
  // แบบ `same_as_billing` ของ checkout (shipping-address): Checkbox ของ Radix + Controller ใน <form> render
  // <input type="checkbox" name=… value="on"> ซ่อนไว้ — ถ้าอ่านค่าจาก DOM ค่า true ของ RHF จะกลายเป็น "on" (checkbox เลิกติ๊ก ช่อง billing โผล่)
  const checkboxSchema = z.object({ same_as_billing: z.boolean() })
  type Values = { same_as_billing: boolean }

  function CheckboxForm({ onForm }: { onForm?: (form: UseFormReturn<Values, unknown, Values>) => void }) {
    const { form, formProps } = useActionForm({
      schema: checkboxSchema,
      action: async () => null,
      initialState: null as State,
      defaultValues: { same_as_billing: true },
    })
    onForm?.(form as unknown as UseFormReturn<Values, unknown, Values>)
    return (
      <form {...formProps} data-testid="form">
        <Controller
          name="same_as_billing"
          control={form.control}
          render={({ field }) => (
            <Checkbox
              // id ต่างจาก name แบบ checkout (`${formId}-same_as_billing`) — id เดียวกับ name ทำให้ namedItem ได้ RadioNodeList แล้วถูกข้ามด้วยเหตุอื่น
              id="same-as-billing-control"
              name={field.name}
              checked={field.value === true}
              onCheckedChange={(next) => field.onChange(next === true)}
              onBlur={field.onBlur}
              ref={field.ref}
              data-testid="same-as-billing"
            />
          )}
        />
      </form>
    )
  }

  const OriginalResizeObserver = globalThis.ResizeObserver
  let hydrated: Root | undefined
  beforeEach(() => {
    // Radix Checkbox วัดขนาดด้วย ResizeObserver ซึ่ง jsdom ไม่มี
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })
  afterEach(() => {
    if (hydrated) act(() => hydrated!.unmount())
    hydrated = undefined
    globalThis.ResizeObserver = OriginalResizeObserver
  })

  it("ค่าเริ่ม true → หลัง hydrateRoot ยังเป็น true, ติ๊กอยู่ และไม่มีการ setValue", async () => {
    const host = document.createElement("div")
    document.body.appendChild(host)
    host.innerHTML = renderToString(<CheckboxForm />)
    let form: UseFormReturn<Values, unknown, Values> | undefined
    let setValue: ReturnType<typeof vi.spyOn> | undefined
    const onForm = (f: UseFormReturn<Values, unknown, Values>) => {
      if (form) return
      form = f
      setValue = vi.spyOn(f, "setValue")
    }
    await act(async () => {
      hydrated = hydrateRoot(host, <CheckboxForm onForm={onForm} />)
    })
    // self-check: ฟอร์มมี input checkbox ชื่อเดียวกับช่องที่ลงทะเบียน (ตัวที่ตัวกรอง type ต้องข้าม)
    const bubble = (host.querySelector("form") as HTMLFormElement).elements.namedItem("same_as_billing")
    expect(bubble).toBeInstanceOf(HTMLInputElement)
    expect((bubble as HTMLInputElement).type).toBe("checkbox")
    expect(form!.getValues("same_as_billing")).toBe(true)
    expect(setValue).not.toHaveBeenCalled()
    expect(host.querySelector('[data-testid="same-as-billing"]')!.getAttribute("data-state")).toBe("checked")
  })
})
