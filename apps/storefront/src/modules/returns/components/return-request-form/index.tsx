"use client"

import { requestReturn, ReturnRequestState } from "@lib/data/returns"
import { RETURN_ITEMS_FIELD, returnRequestSchema, type ReturnRequestValues } from "@lib/forms/return-request"
import { useActionForm } from "@lib/hooks/use-action-form"
import ErrorMessage from "@modules/checkout/components/error-message"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Button } from "@/components/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useId, useMemo, useState } from "react"
import { type Control, Controller } from "react-hook-form"

export type ReturnableLine = {
  id: string
  title: string
  variantTitle?: string | null
  maxQuantity: number
}

type Props = {
  orderId: string
  displayId?: number
  lines: ReturnableLine[]
  reasons: { id: string; label: string }[]
}

const INITIAL: ReturnRequestState = { success: false, error: null }

/**
 * SFUI-16a (spec 09 กฎ 40b–41; ADR-033): ช่องจำนวน/เหตุผลของหนึ่งแถว — select ของ shadcn ประกอบตามตัวอย่าง docs; แยกเป็น component ของแถวเพราะต้องใช้
 * `useId` ต่อแถว (id ของ trigger)
 * SFUI-26h (spec 09 กฎ 99; ADR-043 D2): ค่าอยู่ใน react-hook-form ผ่าน `Controller` (`Select` แบบ controlled + `name` → select ซ่อนของ Radix ส่งค่าใน FormData)
 * `aria-invalid`/`data-invalid` ตาม `fieldState` เพื่อให้ DOM เท่าเดิมเมื่อไม่ผิด
 * CORE-N24 (spec 01 กฎ 204a): ช่องเหตุผลมี error ของช่องเดียว (บังคับเลือกเมื่อจำนวน > 0) → `FieldError` testid `return-item-reason-error`
 */
function ReturnItemFields({
  line,
  reasons,
  control,
  onEdit,
}: {
  line: ReturnableLine
  reasons: Props["reasons"]
  control: Control<ReturnRequestValues>
  /** SFUI-25b (กฎ 93a): ลูกค้าเปลี่ยนค่า — ไม่นับ onValueChange ที่ค่าเท่าเดิม (review #649: Radix เรียกซ้ำด้วยค่าเดิมได้) */
  onEdit: () => void
}) {
  const id = useId()
  const change = (current: unknown, onChange: (v: string) => void) => (next: string) => {
    if (next !== current) onEdit()
    onChange(next)
  }

  return (
    <>
      {/* label เหนือช่อง (กฎ 28–29); w-auto = กว้างตามเนื้อหาในแถว small:flex-row (Field เป็น w-full) */}
      <Controller
        name={`quantity:${line.id}`}
        control={control}
        render={({ field, fieldState }) => (
          <Field className="w-auto" data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${id}-quantity`} data-testid="return-item-quantity-label">
              จำนวนที่คืน
            </FieldLabel>
            <Select name={field.name} value={String(field.value ?? "0")} onValueChange={change(field.value, field.onChange)}>
              <SelectTrigger
                ref={field.ref}
                onBlur={field.onBlur}
                id={`${id}-quantity`}
                aria-invalid={fieldState.invalid || undefined}
                data-testid="return-item-quantity"
                data-value={String(field.value ?? "0")}
              >
                {/* ค่าเริ่ม "0" จึงไม่แสดง placeholder จริง — คงข้อความเดิมไว้ตามกฎ 41 */}
                <SelectValue placeholder="จำนวน">{String(field.value ?? "0")}</SelectValue>
              </SelectTrigger>
              <SelectContent data-testid="return-item-quantity-options">
                {Array.from({ length: line.maxQuantity + 1 }, (_, n) => (
                  <SelectItem key={n} value={String(n)} data-testid="return-item-quantity-option" data-value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />
      {reasons.length > 0 && (
        <Controller
          name={`reason:${line.id}`}
          control={control}
          render={({ field, fieldState }) => (
            <Field className="w-auto min-w-[12rem]" data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-reason`} data-testid="return-item-reason-label">
                เหตุผล
              </FieldLabel>
              <Select name={field.name} value={String(field.value ?? "")} onValueChange={change(field.value, field.onChange)}>
                <SelectTrigger
                  ref={field.ref}
                  onBlur={field.onBlur}
                  id={`${id}-reason`}
                  aria-invalid={fieldState.invalid || undefined}
                  aria-describedby={fieldState.invalid ? `${id}-reason-error` : undefined}
                  data-testid="return-item-reason"
                  data-value={String(field.value ?? "")}
                  className="w-full"
                >
                  <SelectValue placeholder="เลือกเหตุผล">{reasons.find((r) => r.id === field.value)?.label}</SelectValue>
                </SelectTrigger>
                <SelectContent data-testid="return-item-reason-options">
                  {reasons.map((r) => (
                    <SelectItem key={r.id} value={r.id} data-testid="return-item-reason-option" data-value={r.id}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError id={`${id}-reason-error`} data-testid="return-item-reason-error" errors={[fieldState.error]} />
            </Field>
          )}
        />
      )}
    </>
  )
}

// spec 01 CORE-20 (AC-65): เลือก item/จำนวน/เหตุผล → POST /store/returns (server action) ปุ่มถูก disable ระหว่างส่ง
const ReturnRequestForm = ({ orderId, displayId, lines, reasons }: Props) => {
  // SFUI-26h (spec 09 กฎ 100–101): RHF + zod ผ่าน useActionForm แบบ progressive (`action` บน <form> — ส่งได้แบบไม่มี JS)
  // CORE-20d (กฎข้อ 66e): ส่งล้มแล้วคงจำนวน/เหตุผลที่เลือก — มี JS: submit ผ่าน preventDefault ฟอร์มไม่ถูก reset (กฎ 100e);
  // ไม่มี JS: ค่าเริ่มต้นจาก `values` ที่ action คืน (กฎ 98)
  // CORE-N24 (spec 01 กฎ 204a): schema ตัวเดียวกับ `requestReturn` — reason ชุดเดียวกับที่หน้าอ่าน (ว่าง = ไม่บังคับ)
  const schema = useMemo(() => returnRequestSchema({ reasonIds: reasons.map((reason) => reason.id) }), [reasons])
  const { form, formProps, state, isPending } = useActionForm({
    schema,
    action: requestReturn,
    initialState: INITIAL,
    defaultValues: (initial) =>
      Object.fromEntries(
        lines.flatMap((line) => [
          [`quantity:${line.id}`, initial.values?.[`quantity:${line.id}`] ?? "0"],
          ...(reasons.length ? [[`reason:${line.id}`, initial.values?.[`reason:${line.id}`] ?? ""]] : []),
        ])
      ),
    progressive: true,
  })
  const backHref = `/account/orders/details/${orderId}`
  // SFUI-25b (กฎ 93a): error ผูกกับ object `state` ที่แสดง — แก้ช่องใดหลังได้ error → ซ่อน; ส่งใหม่ได้ state ใหม่ → แสดงอีก
  const [editedState, setEditedState] = useState<ReturnRequestState | null>(null)
  // SFUI-26h (กฎ 102e): ไม่เลือกสักชิ้น → schema ฝั่ง client ล้มที่ path รวม แสดงใน return-error ข้อความเดียวกับ server; แก้ช่องแล้วหายแบบเดียวกัน
  const clientError = form.getFieldState(RETURN_ITEMS_FIELD, form.formState).error?.message
  const serverError = editedState !== state ? state.error : null
  const onEdit = () => {
    setEditedState(state)
    form.clearErrors(RETURN_ITEMS_FIELD)
  }

  return (
    <div className="flex flex-col gap-y-6" data-testid="return-request-container">
      <h2 className="text-2xl font-semibold" data-testid="return-request-heading">
        ขอคืนสินค้า คำสั่งซื้อ #{displayId}
      </h2>

      {state.success ? (
        <div className="flex flex-col gap-y-4">
          <p className="text-sm leading-[1.4rem] text-foreground" data-testid="order-return-success">
            ส่งคำขอคืนสินค้าเรียบร้อยแล้ว ร้านจะตรวจสอบคำขอและติดต่อกลับ
          </p>
          <LocalizedClientLink href={backHref} className="underline" data-testid="back-to-order-button">
            กลับไปหน้ารายละเอียดคำสั่งซื้อ
          </LocalizedClientLink>
        </div>
      ) : !lines.length ? (
        <div className="flex flex-col gap-y-4">
          <p className="text-sm leading-[1.4rem] text-muted-foreground" data-testid="return-not-available">
            คำสั่งซื้อนี้ไม่มีสินค้าที่ขอคืนได้ในขณะนี้
          </p>
          <LocalizedClientLink href={backHref} className="underline" data-testid="back-to-order-button">
            กลับไปหน้ารายละเอียดคำสั่งซื้อ
          </LocalizedClientLink>
        </div>
      ) : (
        <form {...formProps} className="flex flex-col gap-y-4">
          <input type="hidden" name="order_id" value={orderId} />
          <p className="text-sm leading-[1.4rem] text-muted-foreground" data-testid="return-request-hint">
            {/* SFUI-25b (กฎ 93b, Q-R51-7 = ก): ไม่มี return reason → ไม่มีช่องเหตุผล จึงไม่พูดถึง */}
            {reasons.length ? "เลือกจำนวนสินค้าที่ต้องการคืนและเหตุผล" : "เลือกจำนวนสินค้าที่ต้องการคืน"}
          </p>
          <ul className="flex flex-col gap-y-4">
            {lines.map((line) => (
              <li
                key={line.id}
                className="flex flex-col small:flex-row small:items-center gap-4 border-b border-border pb-4"
                data-testid="return-item"
                data-line-id={line.id}
              >
                <div className="flex-1">
                  <p className="text-sm leading-[1.4rem] font-medium" data-testid="return-item-title">
                    {line.title}
                  </p>
                  {line.variantTitle && (
                    <p className="text-sm leading-[1.4rem] text-muted-foreground">{line.variantTitle}</p>
                  )}
                </div>
                <ReturnItemFields line={line} reasons={reasons} control={form.control} onEdit={onEdit} />
              </li>
            ))}
          </ul>
          {/* SFUI-21d (spec 09 กฎ 74 (a)): error ของฟอร์มขอคืน = Alert ผ่าน ErrorMessage */}
          {clientError ? (
            <ErrorMessage error={clientError} data-testid="return-error" />
          ) : !serverError ? null : state.contactStore ? (
            // CORE-71 (กฎข้อ 129): location ไม่มีของ — ลองใหม่ไม่ช่วย ให้ติดต่อร้าน (ลิงก์อยู่ใน AlertDescription)
            <ErrorMessage
              data-testid="return-contact-store"
              error={
                <span>
                  {serverError}{" "}
                  <LocalizedClientLink href="/contact" className="underline" data-testid="return-contact-store-link">
                    ไปหน้าติดต่อร้าน
                  </LocalizedClientLink>
                </span>
              }
            />
          ) : (
            <ErrorMessage error={serverError} data-testid="return-error" />
          )}
          <div className="flex gap-x-4 items-center">
            <Button type="submit" disabled={isPending} isLoading={isPending} data-testid="return-submit-button">
              ยืนยันขอคืนสินค้า
            </Button>
            <LocalizedClientLink href={backHref} className="text-muted-foreground" data-testid="back-to-order-button">
              ยกเลิก
            </LocalizedClientLink>
          </div>
        </form>
      )}
    </div>
  )
}

export default ReturnRequestForm
