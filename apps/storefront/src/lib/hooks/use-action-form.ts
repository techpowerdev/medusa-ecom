"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  type FormEvent,
  startTransition,
  useActionState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react"
import { type DefaultValues, type FieldValues, type Path, type PathValue, useForm } from "react-hook-form"
import type * as z from "zod/mini"

import { type FieldErrorMap, toRhfErrors } from "@lib/forms/form-data"

/** state ของ action ที่ใช้กับ useActionForm — key เดิมของแต่ละ action คงไว้ เพิ่ม `fieldErrors` (กฎ 98) */
export type ActionFormState = { fieldErrors?: FieldErrorMap } | null

type Options<TInput extends FieldValues, TOutput extends FieldValues, TState extends ActionFormState> = {
  /** schema ตัวเดียวกับที่ server action ใช้ `safeParse` (กฎ 96) */
  schema: z.ZodMiniType<TOutput, TInput>
  /** server action หรือ client function ที่คืน state (แบบ useActionState) */
  action: (state: Awaited<TState>, payload: FormData) => TState | Promise<TState>
  initialState: Awaited<TState>
  /** ค่าเริ่มต้นของช่อง — แบบ function รับ state เริ่มต้น (ผลของ action เมื่อส่งแบบไม่มี JS — กฎ 98, 101) */
  defaultValues?: DefaultValues<TInput> | ((state: Awaited<TState>) => DefaultValues<TInput>)
  /** ฟอร์มที่ส่งได้แบบไม่มี JS (กฎ 101) — ใส่ `action` บน <form> */
  progressive?: boolean
}

const subscribeNothing = () => () => {}

/** input ที่ไม่ใช่ช่องข้อความ — ไม่คืนค่าจาก DOM (กฎข้อ 192a) */
const NON_TEXT_INPUT = new Set(["hidden", "checkbox", "radio", "file"])

/**
 * SFUI-26a (spec 09 กฎ 100; ADR-043 D4): ผูก react-hook-form + zod กับ useActionState
 * - submit → validation ของ schema → ผ่าน: `action(new FormData(<form>))` ใน transition (FormData จาก DOM รวม hidden input) / ไม่ผ่าน: ไม่เรียก action
 * - `preventDefault` ทุกครั้ง → React ไม่ reset ฟอร์ม ค่าที่กรอกคงอยู่หลัง error
 * - `state.fieldErrors` → `useForm({ errors })`; RHF focus ช่องแรกที่ผิดทั้ง error จาก client และ server
 *   ข้อจำกัด: `_focusError` ของ RHF ไล่ตามลำดับที่ Controller ลงทะเบียน (= ลำดับ mount) ไม่ใช่ลำดับ DOM (กฎ 100a/c) — ช่องที่ mount ทีหลัง
 *   แต่อยู่ก่อนใน DOM (เช่นช่อง billing ที่แสดงตามเงื่อนไขของ SFUI-26f) จะได้ focus ช้ากว่า ผู้ใช้ hook ต้องตรวจลำดับนี้ใน e2e ของฟอร์มตัวเอง
 * - กันกดซ้ำ: submit ระหว่าง validation/action ทำงานไม่เรียก action ซ้ำ
 * - `noValidate` หลัง hydrate เท่านั้น (HTML จาก server ใช้ validation native เมื่อไม่มี JS)
 * - `data-action-form` → `scroll-margin-top` ของ control ภายใน (globals.css — SFUI-27 กฎ 111)
 * - CORE-N12 (spec 01 กฎข้อ 192): ค่าที่ผู้ใช้พิมพ์/autofill ก่อน hydrate — React คงค่าใน DOM ตอน hydrate แต่ RHF ไม่รู้
 *   แล้ว commit ถัดไปเขียน value ของ RHF ทับ → layout effect ครั้งแรกคืนค่าจาก DOM เข้า RHF ก่อน commit นั้น
 */
export function useActionForm<
  TInput extends FieldValues,
  TOutput extends FieldValues,
  TState extends ActionFormState,
>({
  schema,
  action,
  initialState,
  defaultValues,
  progressive = false,
}: Options<TInput, TOutput, TState>) {
  const [state, formAction, isPending] = useActionState(action, initialState)

  // object คงที่ต่อ state — RHF ตั้ง errors ใหม่เมื่อ reference เปลี่ยน
  const fieldErrors = state?.fieldErrors
  const errors = useMemo(() => (fieldErrors ? toRhfErrors<TInput>(fieldErrors) : undefined), [fieldErrors])

  const form = useForm<TInput, unknown, TOutput>({
    resolver: zodResolver(schema),
    defaultValues: typeof defaultValues === "function" ? defaultValues(state) : defaultValues,
    mode: "onSubmit",
    reValidateMode: "onChange",
    errors,
  })

  // lock แบบ synchronous: validation ของ RHF เป็น async จึงมีช่วงก่อน transition เริ่มที่ isPending ยังเป็น false
  const locked = useRef(false)
  useEffect(() => {
    if (!isPending) locked.current = false
  }, [isPending])

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (locked.current) return
    locked.current = true
    const formElement = event.currentTarget
    void form.handleSubmit(
      () => startTransition(() => formAction(new FormData(formElement))),
      () => {
        locked.current = false
      }
    )(event)
  }

  // CORE-N12 (กฎข้อ 192a): ทุกช่องที่ลงทะเบียน (`_names.mount` — Controller ลงทะเบียนตอน render) ที่ `namedItem` คืน element ตัวเดียว
  // เป็น <input> แบบข้อความหรือ <textarea>; ค่าต่างจาก RHF (null/undefined = "") → setValue + dirty (ไม่ validate — คง mode onSubmit)
  const formRef = useRef<HTMLFormElement>(null)
  useLayoutEffect(() => {
    const formElement = formRef.current
    if (!formElement) return
    // `_names.mount` เป็น field ภายในของ RHF (มี type ใน `Control` ของ 7.92.0 ที่ pin) — public API ไม่มีรายชื่อช่องที่ mount แบบ nested
    // ตอน bump react-hook-form ต้องตรวจว่ายังมีและยังเก็บชื่อของ Controller ที่ลงทะเบียนตอน render (unit CORE-N12 ใน use-action-form.test.tsx)
    for (const name of form.control._names.mount) {
      const element = formElement.elements.namedItem(name)
      const isText =
        element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && !NON_TEXT_INPUT.has(element.type))
      if (!isText) continue
      const domValue = (element as HTMLInputElement | HTMLTextAreaElement).value
      const current = form.getValues(name as Path<TInput>) as unknown
      if (domValue === String(current ?? "")) continue
      form.setValue(name as Path<TInput>, domValue as PathValue<TInput, Path<TInput>>, { shouldDirty: true })
    }
    // ครั้งเดียวหลัง mount (hydrate) — `form` ของ RHF คงที่ตลอดอายุ component
  }, [form])

  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )

  return {
    form,
    state,
    isPending,
    formProps: {
      ref: formRef,
      onSubmit,
      noValidate: hydrated,
      // SFUI-27 (กฎ 111): globals.css ตั้ง scroll-margin-top ให้ control ใน [data-action-form] — focus ช่องที่ผิดแล้ว label ไม่โดน header sticky บัง
      "data-action-form": "",
      // กฎ 109a: ไม่ progressive → POST ไป path เดิมเมื่อ submit ก่อน hydrate/ปิด JS (ค่าไม่ลง URL);
      // progressive → React ตั้ง method/encType ให้ <form action={fn}> เอง (ส่ง method มาด้วย = React เตือน)
      ...(progressive ? { action: formAction } : { method: "post" as const }),
    },
  }
}
