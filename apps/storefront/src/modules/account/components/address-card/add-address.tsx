"use client"

import ErrorMessage from "@modules/checkout/components/error-message"
import RequiredMark from "@modules/common/components/required-mark"
import { Plus, X } from "lucide-react"
import { useEffect, useId } from "react"
import { Controller } from "react-hook-form"

import { Button } from "@/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { type AddressActionState, addCustomerAddress } from "@lib/data/customer"
import { ADDRESS_LABELS, type AddressFormValues, addressSchema } from "@lib/forms/address"
import { useActionForm } from "@lib/hooks/use-action-form"
import useToggleState from "@lib/hooks/use-toggle-state"
import { withActionFallback } from "@lib/util/action-fallback"
import { ADDRESS_COUNTRY_CODE } from "@lib/util/address-required"

// CORE-23c (กฎข้อ 74a): action ล้ม (5xx/network) → error ไทยในฟอร์ม ไม่ใช่หน้า error ทั้งหน้า
const saveAddress: (state: AddressActionState, formData: FormData) => Promise<AddressActionState> =
  withActionFallback(addCustomerAddress)
const INITIAL_STATE: AddressActionState = { success: false, error: null }

const EMPTY: AddressFormValues = {
  first_name: "",
  last_name: "",
  company: "",
  address_1: "",
  address_2: "",
  city: "",
  province: "",
  postal_code: "",
  phone: "",
}

type FieldOptions = {
  required?: boolean
  autoComplete: string
  placeholder?: string
  type?: "tel"
}

/**
 * SFUI-26d (spec 09 กฎ 99–100, 102a; ADR-043): ฟอร์มอยู่ใน DialogContent — mount ใหม่ทุกครั้งที่เปิด (ค่า/ error ไม่ค้างจากรอบก่อน เท่าช่อง uncontrolled เดิม)
 * schema ตรวจก่อนส่ง (ช่องว่างล้วน → error ใต้ช่อง ไม่เรียก action); `fieldErrors` จาก server แสดงใต้ช่องเดียวกัน; `address-error` = error ที่ไม่ผูกช่อง
 */
function AddAddressForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const formId = useId()
  const { form, state, isPending, formProps } = useActionForm({
    schema: addressSchema,
    action: saveAddress,
    initialState: INITIAL_STATE,
    defaultValues: EMPTY,
  })

  useEffect(() => {
    if (state.success) onSuccess()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  const field = (name: keyof AddressFormValues, testId: string, { required, ...options }: FieldOptions) => (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => {
        const id = `${formId}-${name}`
        const errorId = `${id}-error`
        return (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={id} data-testid={`${testId}-label`}>
              {ADDRESS_LABELS[name]}
              {required && <RequiredMark />}
            </FieldLabel>
            <Input
              {...field}
              {...options}
              value={field.value ?? ""}
              id={id}
              required={required}
              aria-invalid={fieldState.invalid || undefined}
              aria-describedby={fieldState.invalid ? errorId : undefined}
              data-testid={testId}
            />
            {fieldState.invalid && (
              <FieldError id={errorId} data-testid={`${testId}-error`}>
                {fieldState.error?.message}
              </FieldError>
            )}
          </Field>
        )
      }}
    />
  )

  return (
    <form {...formProps}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {field("first_name", "first-name-input", { required: true, autoComplete: "given-name" })}
          {field("last_name", "last-name-input", { required: true, autoComplete: "family-name" })}
        </div>
        {field("company", "company-input", { autoComplete: "organization" })}
        {field("address_1", "address-1-input", {
          required: true,
          autoComplete: "address-line1",
          placeholder: "เช่น 99/1 หมู่ 2 ซ.สุขุมวิท 3 ถ.สุขุมวิท",
        })}
        {/* SFUI-18b (spec 09 กฎ 53–54): ตำบล/แขวง–เขต/อำเภอ และ จังหวัด–รหัสไปรษณีย์ แถวเดียวกันที่ ≥ 768px */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {field("address_2", "address-2-input", { required: true, autoComplete: "address-level3" })}
          {field("city", "city-input", { required: true, autoComplete: "address-level2" })}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {field("province", "state-input", { required: true, autoComplete: "address-level1" })}
          {field("postal_code", "postal-code-input", { required: true, autoComplete: "postal-code", placeholder: "เช่น 10110" })}
        </div>
        {/* SFUI-20b (spec 09 กฎ 70 — ADR-034 D5): ไม่ render ช่องประเทศ ส่งค่าคงที่ */}
        <input type="hidden" name="country_code" value={ADDRESS_COUNTRY_CODE} />
        {field("phone", "phone-input", { required: true, type: "tel", autoComplete: "tel", placeholder: "เช่น 0812345678" })}
      </div>
      {/* SFUI-21d (spec 09 กฎ 74 (a)): error ของฟอร์ม = Alert ผ่าน ErrorMessage */}
      <ErrorMessage error={state.error} data-testid="address-error" />
      <DialogFooter className="mt-6">
        <Button type="reset" variant="outline" onClick={onCancel} data-testid="cancel-button">
          ยกเลิก
        </Button>
        <Button type="submit" isLoading={isPending} data-testid="save-button">
          บันทึก
        </Button>
      </DialogFooter>
    </form>
  )
}

// SFUI-20b (spec 09 กฎ 70): ไม่มีช่องประเทศแล้ว — ไม่รับ `region`/`addresses` (nit review 20b — ลบใน 20c)
const AddAddress = () => {
  const { state, open, close } = useToggleState(false)

  return (
    // SFUI-3a (spec 09 กฎ 4, 11): modal ที่อยู่ → Dialog ของ shadcn (Radix) — Escape/คลิกนอก dialog ปิดผ่าน onOpenChange
    // ปุ่มเปิดเป็น DialogTrigger (focus กลับปุ่มเมื่อปิด) และใช้ปุ่มปิดของเราเพื่อคง testid `close-modal-button`
    <Dialog open={state} onOpenChange={(next) => (next ? open() : close())}>
      <DialogTrigger asChild>
        <button
          className="border border-border rounded-rounded p-5 min-h-[220px] h-full w-full flex flex-col justify-between"
          data-testid="add-address-button"
        >
          <span className="text-sm leading-6 font-semibold">เพิ่มที่อยู่ใหม่</span>
          <Plus className="size-4" />
        </button>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
        data-testid="add-address-modal"
      >
        <div className="flex items-center justify-between">
          <DialogTitle className="text-2xl font-semibold">เพิ่มที่อยู่</DialogTitle>
          {/* SFUI-21a (spec 09 กฎ 76): ปุ่มปิด = Close asChild → Button ghost icon ขนาด default ของ shadcn (icon X size-4) */}
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="ปิด" data-testid="close-modal-button">
              <X />
            </Button>
          </DialogClose>
        </div>
        <DialogDescription className="sr-only">
          กรอกข้อมูลที่อยู่ใหม่แล้วกดบันทึก
        </DialogDescription>
        <AddAddressForm onSuccess={close} onCancel={close} />
      </DialogContent>
    </Dialog>
  )
}

export default AddAddress
