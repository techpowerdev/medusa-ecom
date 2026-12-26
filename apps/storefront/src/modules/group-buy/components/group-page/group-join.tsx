"use client"

import { setShippingMethod } from "@lib/data/cart"
import { joinGroupBuy, prepareGroupCart, type GroupCart } from "@lib/data/group-join"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import { syncAffiliateBefore } from "@lib/util/checkout-affiliate"
import { groupJoinActionMessage } from "@lib/util/group-join-error"
import { addressLines } from "@lib/util/address-lines"
import { loginPathForReturn, safeReturnTo } from "@lib/util/login-return"
import {
  addToSelection,
  groupQuantityOptions,
  selectionUnits,
} from "@lib/util/group-page"
import { convertToLocale } from "@lib/util/money"
import { findVariantByOptions } from "@lib/util/product-variant-options"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import { useParams, useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { groupJoinSchema, type GroupJoinValues, unitsLimitMessage } from "@lib/forms/group-join"
import type { GroupJoinActionError } from "@lib/util/group-join-error"
import { type FormEvent, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react"
import { Controller, type FieldPath, useFieldArray, useForm, useWatch } from "react-hook-form"
import GroupSelectionInfo from "./group-selection-info"

import { Button } from "@/components/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import ErrorMessage from "@modules/checkout/components/error-message"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Props = {
  token: string
  product: HttpTypes.StoreProduct
  /** ที่อยู่ที่บันทึกไว้ของลูกค้า; null = ยังไม่ login (กด join → หน้า login, กฎข้อ 29e) */
  addresses: HttpTypes.StoreCustomerAddress[] | null
  maxUnitsPerPerson: number | null
  /** กฎข้อ 29e: กลุ่ม open และยังไม่เลย ends_at — false → ซ่อนฟอร์ม/ปุ่มแต่คง error ของ join ไว้ (qa #238 D2) */
  joinable: boolean
  /** GB-N29 (spec 04 กฎ 83): เหตุผลที่เข้าร่วมไม่ได้ (`group-join-unavailable`) — แสดงเมื่อ joinable=false และไม่มี error ของ join (ข้อความเดียว) */
  unavailableNotice?: ReactNode
}

const PREPARE_FAILED = "เตรียมรายการไม่สำเร็จ กรุณาลองใหม่"
const NO_SHIPPING = "ไม่มีวิธีจัดส่งสำหรับที่อยู่นี้ กรุณาเลือกที่อยู่อื่น"
const JOIN_FAILED = "เข้าร่วมไม่สำเร็จ กรุณาลองใหม่"

/**
 * SFUI-26l (spec 09 กฎ 94 แถว 26l, 107c): code ของ join ที่ระบุช่องได้ → ช่องนั้น (ข้อความเดิมของ group-join-error.ts); code อื่น → group-join-error
 */
const FIELD_OF_CODE: Partial<Record<GroupJoinActionError, "selection" | "shipping_option_id">> = {
  GB_UNITS_LIMIT_EXCEEDED: "selection",
  GB_ITEMS_NOT_ELIGIBLE: "selection",
  GB_SHIPPING_PROFILE_NOT_COVERED: "shipping_option_id",
}

// SFUI-18a (spec 09 กฎ 57): ชื่อ + บรรทัดที่อยู่ตามลำดับไทย
const addressLabel = (a: HttpTypes.StoreCustomerAddress) =>
  [a.first_name, a.last_name, addressLines(a)[0]].filter(Boolean).join(" ")

// GB-7a2 (spec 04 กฎข้อ 29c–f, 31): เลือกหลาย variant + ที่อยู่ → cart ใหม่ (c1) → วิธีส่ง → sync aff → join (c2)
// cart ปัจจุบัน (`_medusa_cart_id`) ไม่ถูกอ่าน/แก้ (กฎข้อ 14c); action ที่สร้างข้อมูลกันกดซ้ำด้วย ref (in-flight) + disabled
// SFUI-26l (spec 09 กฎ 107): ค่าของชุดช่องอยู่ใน react-hook-form (`useForm` + `zodResolver` ตรง — action รับ object ไม่ใช่ FormData จึงไม่ใช้ useActionForm)
export default function GroupJoin({ token, product, addresses, maxUnitsPerPerson, joinable, unavailableNotice }: Props) {
  const router = useRouter()
  const id = useId()
  const countryCode = useParams().countryCode as string
  const inFlight = useRef(false)
  // ช่องที่ต้อง focus หลังปุ่ม/ช่องเลิก disabled (error จาก server — กฎ 107c)
  const focusAfter = useRef<FieldPath<GroupJoinValues> | null>(null)
  const [prepared, setPrepared] = useState<GroupCart | null>(null)
  const [busy, setBusy] = useState(false)
  const [joined, setJoined] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // นับคำขอ focus — effect รันแม้ busy true→false ถูก batch เป็น render เดียว
  const [focusTick, setFocusTick] = useState(0)

  const schema = useMemo(() => groupJoinSchema(maxUnitsPerPerson), [maxUnitsPerPerson])
  const form = useForm<GroupJoinValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      options: {},
      quantity: 1,
      selection: [],
      address_id: addresses?.[0]?.id ?? "",
      shipping_option_id: "",
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })
  const { control } = form
  const { fields: rows, replace, remove } = useFieldArray({ control, name: "selection" })
  const [options, quantity, selection, addressId, shippingId] = useWatch({
    control,
    name: ["options", "quantity", "selection", "address_id", "shipping_option_id"],
  })
  const selectionError = form.formState.errors.selection

  const variant = findVariantByOptions(product.variants, options)
  // ช่องจำนวนต่อแถวที่ว่าง = NaN — นับเป็น 0 (error ของช่องแสดงตอนกดเลือกวิธีจัดส่ง)
  const units = selectionUnits(selection.map((i) => ({ ...i, quantity: i.quantity || 0 })))
  const overLimit = !!maxUnitsPerPerson && units > maxUnitsPerPerson
  // SFUI-25a (spec 09 กฎ 90): ตัวเลือกตามจำนวนที่ยังเลือกได้; ค่าที่เลือกเกินเพดานใหม่ → แสดง/เพิ่มเท่าเพดาน
  const quantityOptions = groupQuantityOptions(maxUnitsPerPerson, units)
  const noRoom = quantityOptions.length === 0
  const shownQuantity = noRoom ? quantity : Math.min(quantity, quantityOptions[quantityOptions.length - 1])
  const variantTitle = (id: string) => product.variants?.find((v) => v.id === id)?.title ?? id
  const noShipping = !!prepared && prepared.shipping_options.length === 0
  const shippingLabel = (o: GroupCart["shipping_options"][number]) =>
    `${o.name} — ${convertToLocale({ amount: o.amount, currency_code: prepared!.currency_code })}`
  const selectedAddress = addresses?.find((a) => a.id === addressId)
  const selectedShipping = prepared?.shipping_options.find((o) => o.id === shippingId)
  // SFUI-21d (spec 09 กฎ 74 (b)) + กฎ 107b: group-units-limit = FieldError ของ selection — เกินเพดานแสดงทันที (ข้อความเดิม), อื่นๆ จาก schema/server
  // error ระดับรายการจาก schema/server (ไม่รวมเกินเพดานแบบสดที่ปุ่มถูก disabled อยู่แล้ว) — ผูกกับช่องจำนวนแถวแรก (ช่องที่ได้ focus)
  const listError = selectionError?.root?.message ?? selectionError?.message
  const unitsLimit = overLimit ? unitsLimitMessage(maxUnitsPerPerson, units) : listError

  useEffect(() => {
    if (busy || !focusAfter.current) return
    form.setFocus(focusAfter.current)
    focusAfter.current = null
  }, [busy, focusTick, form])

  // รายการหรือที่อยู่เปลี่ยน → cart ที่เตรียมไว้ใช้ไม่ได้แล้ว เริ่ม (c1) ใหม่ด้วย cart ใหม่ (ไม่แก้ cart เดิมซ้ำ)
  const resetPrepared = () => {
    setPrepared(null)
    form.setValue("shipping_option_id", "")
    form.clearErrors("shipping_option_id")
    // error ระดับรายการ (server: `selection`, schema: `selection.root` ของ field array) — คง error ของช่องจำนวนต่อแถวไว้
    const { selection: errs } = form.formState.errors
    if (errs?.message) form.clearErrors("selection")
    if (errs?.root) form.clearErrors("selection.root" as FieldPath<GroupJoinValues>)
  }

  /** ถือ lock ไว้แล้ว (inFlight = true) — ทำ task แล้วปล่อย lock */
  const runLocked = async (task: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await task()
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  const prepare = async () => {
    if (inFlight.current) return
    inFlight.current = true
    // กฎ 107a: ตรวจรายการ + ที่อยู่ก่อนสร้าง cart ใหม่ (วิธีจัดส่งยังไม่มีจนกว่า c1 สำเร็จ)
    const valid = await form.trigger(["address_id", ...rows.map((_, i) => `selection.${i}.quantity` as const)], {
      shouldFocus: true,
    })
    if (!valid) {
      inFlight.current = false
      return
    }
    await runLocked(async () => {
      const values = form.getValues()
      const result = await settleAction(
        prepareGroupCart({ countryCode, addressId: values.address_id, items: values.selection })
      )
      if ("error" in result) {
        setError(actionErrorMessage(result.error, PREPARE_FAILED))
        return
      }
      // qa #238 D1: ไม่เลือกวิธีส่งให้ (ตัวแรกอาจเป็น Digital delivery ฿0 — spec 02 กฎ 8) ลูกค้าต้องเลือกเอง
      setPrepared(result)
      form.setValue("shipping_option_id", "")
    })
  }

  const join = (values: GroupJoinValues) =>
    runLocked(async () => {
      if (!prepared || !values.shipping_option_id || joined) return
      // CORE-4i-b (spec 01 กฎข้อ 72): setShippingMethod คืนผลแทนการ throw
      const shipped = await settleAction(
        setShippingMethod({ cartId: prepared.cart.id, shippingMethodId: values.shipping_option_id })
      )
      if ("error" in shipped) {
        setError(actionErrorMessage(shipped.error, JOIN_FAILED))
        return
      }
      // กฎข้อ 27: sync cookie `aff` ลง cart ใหม่ก่อน join (static test ของ spec 05 กฎ 31 ตรวจจุดนี้)
      const result = await settleAction(syncAffiliateBefore(prepared.cart, () => joinGroupBuy(token, prepared.cart.id)))
      if ("error" in result) {
        const message = groupJoinActionMessage(result.error, { maxUnitsPerPerson })
        const field = FIELD_OF_CODE[result.error]
        // กฎ 107c: code ที่ระบุช่องได้ → error ใต้ช่องนั้น + focus (หลังเลิก disabled); อื่นๆ → group-join-error
        if (field) {
          form.setError(field, { type: "server", message })
          focusAfter.current = field === "selection" ? "selection.0.quantity" : field
          setFocusTick((t) => t + 1)
        } else {
          setError(message)
        }
        return
      }
      // สำเร็จ → คง disabled ไว้ระหว่างเปลี่ยนหน้า (cart นี้ join แล้ว) แล้วไปหน้ารายการกลุ่มของ GB-7b
      setJoined(true)
      router.push(`/${countryCode}/account/orders`)
    })

  // กฎ 107d: กดซ้ำ/submit ซ้ำระหว่าง validation (async) หรือ action ทำงาน → ไม่เรียก action ซ้ำ
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (addresses === null || inFlight.current) return
    inFlight.current = true
    void form.handleSubmit(join, () => {
      inFlight.current = false
    })(event)
  }

  // CORE-30 (spec 01 กฎข้อ 87): ยังไม่ login → หน้า login แล้วกลับหน้ากลุ่มนี้ (ลูกค้ากด join เองอีกครั้ง)
  // CORE-103 (กฎข้อ 165a): return_to = path + query ของหน้าที่อยู่ (ไม่ผ่าน safeReturnTo → path ของหน้ากลุ่มเดิมตาม CORE-30)
  const goLogin = () =>
    router.push(
      loginPathForReturn(
        countryCode,
        safeReturnTo(`${window.location.pathname}${window.location.search}`) ??
          `/${countryCode}/g/${encodeURIComponent(token)}`
      )
    )

  // หน้า render ใหม่หลัง server action (เช่น setShippingMethod) ตอนกลุ่มหมดเวลา → ซ่อนฟอร์มแต่ยังแสดงผลของ join ที่ล้ม
  if (!joinable) {
    // SFUI-21d (spec 09 กฎ 74 (a)): error ของการกระทำ join = Alert ผ่าน ErrorMessage
    // GB-N29 (กฎ 83): error ที่เพิ่งล้ม (เช่น 409 กลุ่มเต็ม) ชนะเหตุผลของหน้า — ไม่แสดงข้อความเดียวกันซ้ำสองที่
    if (!error && unavailableNotice) return <>{unavailableNotice}</>
    return <ErrorMessage error={error} data-testid="group-join-error" />
  }

  /** aria ของ control ตามกฎ 99 — DOM ตอนถูกเท่าเดิม (ไม่มี aria-invalid/aria-describedby) */
  const invalidProps = (invalid: boolean, errorId: string) =>
    invalid ? { "aria-invalid": true, "aria-describedby": errorId } : {}

  return (
    <section className="flex flex-col gap-y-4 rounded-rounded border border-border p-4" data-testid="group-join">
      <h2 className="text-base leading-6 font-semibold">เลือกสินค้าที่ต้องการ</h2>
      {/* contents = ลูกของฟอร์มจัดวางใน flex ของ section ตามเดิม
          data-action-form: ช่องที่ผิดที่ RHF focus ได้ scroll-margin-top ของกฎ 111 (SFUI-N14 กฎ 128) — ไม่โดน header sticky บัง */}
      <form method="post" noValidate onSubmit={onSubmit} className="contents" data-action-form="">
        <div className="flex flex-col gap-y-4" data-testid="group-options">
          {(product.options ?? []).map((option) => (
            <Controller
              key={option.id}
              control={control}
              name={`options.${option.id}`}
              render={({ field }) => (
                <OptionSelect
                  option={option}
                  current={field.value}
                  updateOption={(_, value) => field.onChange(value)}
                  title={option.title ?? ""}
                  name={`group-option-${option.id}`}
                  disabled={busy}
                />
              )}
            />
          ))}
        </div>
        <div className="flex items-end gap-x-3">
          {/* SFUI-16a (spec 09 กฎ 40b–41; ADR-033): select ของ shadcn ประกอบตามตัวอย่าง docs (controlled) — มีค่าเสมอ ไม่มี placeholder
              w-auto = กว้างตามเนื้อหาข้างปุ่มเพิ่มในรายการ (Field เป็น w-full) */}
          <Controller
            control={control}
            name="quantity"
            render={({ field, fieldState }) => (
              <Field className="w-auto" data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={`${id}-quantity`} data-testid="group-quantity-label">
                  จำนวน
                </FieldLabel>
                <Select
                  name={field.name}
                  value={String(shownQuantity)}
                  onValueChange={(v) => field.onChange(Number(v))}
                  disabled={noRoom}
                >
                  <SelectTrigger
                    ref={field.ref}
                    onBlur={field.onBlur}
                    id={`${id}-quantity`}
                    data-testid="group-quantity"
                    data-value={String(shownQuantity)}
                    {...invalidProps(fieldState.invalid, `${id}-quantity-error`)}
                  >
                    <SelectValue>{shownQuantity}</SelectValue>
                  </SelectTrigger>
                  <SelectContent data-testid="group-quantity-options">
                    {quantityOptions.map((q) => (
                      <SelectItem key={q} value={String(q)} data-testid="group-quantity-option" data-value={String(q)}>
                        {q}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id={`${id}-quantity-error`} data-testid="group-quantity-error" errors={[fieldState.error]} />
              </Field>
            )}
          />
          <Button
            type="button"
            variant="outline"
            disabled={!variant || busy || noRoom}
            onClick={() => {
              if (!variant) return
              replace(addToSelection(selection, variant.id, shownQuantity))
              form.clearErrors("selection")
              resetPrepared()
            }}
            data-testid="group-add-variant"
          >
            เพิ่มในรายการ
          </Button>
        </div>

        {rows.length > 0 && (
          <ul className="flex flex-col gap-y-2" data-testid="group-selection">
            {rows.map((item, index) => (
              <li key={item.id} className="flex items-center gap-x-3" data-testid="group-selection-item">
                <GroupSelectionInfo product={product} variantId={item.variant_id} />
                <Controller
                  control={control}
                  name={`selection.${index}.quantity`}
                  render={({ field, fieldState }) => (
                    // w-20 shrink-0 บน Field: Field แนวตั้งให้ลูกเต็มความกว้าง ([&>*]:w-full) — กำหนดความกว้าง 80px เดิมที่ Field
                    // ไม่ให้ช่องขยายตามเนื้อหาจนบีบชื่อสินค้า (qa #741 D1)
                    <Field className="w-20 shrink-0" data-invalid={fieldState.invalid || (index === 0 && !!listError) || undefined}>
                      {/* กฎ 107b: ชื่อที่เข้าถึงได้เดิม (aria-label) → label ซ่อน */}
                      <FieldLabel htmlFor={`${id}-selection-${item.id}`} className="sr-only">
                        {`จำนวน ${variantTitle(item.variant_id)}`}
                      </FieldLabel>
                      <Input
                        {...field}
                        type="number"
                        min={1}
                        id={`${id}-selection-${item.id}`}
                        value={Number.isNaN(field.value) ? "" : field.value}
                        onChange={(e) => {
                          field.onChange(e.target.valueAsNumber)
                          resetPrepared()
                          // ยังไม่เคย submit (error จากปุ่มเลือกวิธีจัดส่ง) → ตรวจช่องนี้ใหม่ให้ error หายเมื่อค่าถูก (กฎ 100b)
                          if (fieldState.invalid) void form.trigger(field.name)
                        }}
                        disabled={busy}
                        data-testid="group-selection-quantity"
                        {...invalidProps(
                          fieldState.invalid || (index === 0 && !!listError),
                          [
                            fieldState.invalid && `${id}-selection-${item.id}-error`,
                            index === 0 && listError && `${id}-selection-error`,
                          ]
                            .filter(Boolean)
                            .join(" ")
                        )}
                      />
                      <FieldError
                        id={`${id}-selection-${item.id}-error`}
                        data-testid="group-selection-quantity-error"
                        errors={[fieldState.error]}
                      />
                    </Field>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    remove(index)
                    resetPrepared()
                  }}
                  data-testid="group-selection-remove"
                >
                  ลบ
                </Button>
              </li>
            ))}
          </ul>
        )}
        {unitsLimit && (
          // SFUI-21d (spec 09 กฎ 74 (b)): ข้อความใต้รายการที่เลือก = FieldError (inline)
          <FieldError id={`${id}-selection-error`} data-testid="group-units-limit">
            {unitsLimit}
          </FieldError>
        )}

        {addresses && addresses.length === 0 && (
          <p className="text-xs leading-5 font-normal">
            ยังไม่มีที่อยู่สำหรับจัดส่ง{" "}
            <LocalizedClientLink href="/account/addresses" className="underline" data-testid="group-add-address-link">
              เพิ่มที่อยู่
            </LocalizedClientLink>
          </p>
        )}
        {addresses && addresses.length > 0 && (
          <div className="flex flex-col gap-y-2">
            <Controller
              control={control}
              name="address_id"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor={`${id}-address`} data-testid="group-address-select-label">
                    ที่อยู่จัดส่ง
                  </FieldLabel>
                  <Select
                    name={field.name}
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v)
                      resetPrepared()
                    }}
                    disabled={busy}
                  >
                    <SelectTrigger
                      ref={field.ref}
                      onBlur={field.onBlur}
                      id={`${id}-address`}
                      data-testid="group-address-select"
                      data-value={field.value}
                      className="w-full"
                      {...invalidProps(fieldState.invalid, `${id}-address-error`)}
                    >
                      <SelectValue>{selectedAddress && addressLabel(selectedAddress)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent data-testid="group-address-select-options">
                      {addresses.map((a) => (
                        <SelectItem key={a.id} value={a.id} data-testid="group-address-select-option" data-value={a.id}>
                          {addressLabel(a)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError id={`${id}-address-error`} data-testid="group-address-select-error" errors={[fieldState.error]} />
                </Field>
              )}
            />
            {!prepared && (
              <Button
                type="button"
                variant="outline"
                className="self-start"
                disabled={!selection.length || overLimit || busy}
                onClick={prepare}
                data-testid="group-shipping-load"
              >
                เลือกวิธีจัดส่ง
              </Button>
            )}
          </div>
        )}

        {prepared && !noShipping && (
          // ค่า "" = ยังไม่เลือก แสดง placeholder (กฎ 41) — ลูกค้าต้องเลือกเอง (qa #238 D1)
          <Controller
            control={control}
            name="shipping_option_id"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={`${id}-shipping`} data-testid="group-shipping-option-label">
                  วิธีจัดส่ง
                </FieldLabel>
                <Select name={field.name} value={field.value} onValueChange={field.onChange} disabled={busy}>
                  <SelectTrigger
                    ref={field.ref}
                    onBlur={field.onBlur}
                    id={`${id}-shipping`}
                    data-testid="group-shipping-option"
                    data-value={field.value}
                    className="w-full"
                    {...invalidProps(fieldState.invalid, `${id}-shipping-error`)}
                  >
                    <SelectValue placeholder="เลือกวิธีจัดส่ง">{selectedShipping && shippingLabel(selectedShipping)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent data-testid="group-shipping-option-options">
                    {prepared.shipping_options.map((o) => (
                      <SelectItem key={o.id} value={o.id} data-testid="group-shipping-option-option" data-value={o.id}>
                        {shippingLabel(o)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id={`${id}-shipping-error`} data-testid="group-shipping-option-error" errors={[fieldState.error]} />
              </Field>
            )}
          />
        )}

        <ErrorMessage error={error || noShipping ? (error ?? NO_SHIPPING) : null} data-testid="group-join-error" />

        {!noShipping && (
          <Button
            type={addresses === null ? "button" : "submit"}
            className="w-full"
            isLoading={busy || joined}
            disabled={addresses !== null && (!prepared || !shippingId || overLimit)}
            onClick={addresses === null ? goLogin : undefined}
            data-testid="group-join-button"
          >
            เข้าร่วมกลุ่ม
          </Button>
        )}
      </form>
    </section>
  )
}
