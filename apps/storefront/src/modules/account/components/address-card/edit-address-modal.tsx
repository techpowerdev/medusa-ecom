"use client"

import ErrorMessage from "@modules/checkout/components/error-message"
import {
  type AddressActionState,
  deleteCustomerAddress,
  updateCustomerAddress,
} from "@lib/data/customer"
import { ADDRESS_LABELS, type AddressFormValues, addressSchema } from "@lib/forms/address"
import { useActionForm } from "@lib/hooks/use-action-form"
import useToggleState from "@lib/hooks/use-toggle-state"
import { withActionFallback } from "@lib/util/action-fallback"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import { addressLines } from "@lib/util/address-lines"
import { ADDRESS_DELETE_FAILED_MESSAGE } from "@lib/util/error-message"
import { HttpTypes } from "@medusajs/types"
import { ADDRESS_COUNTRY_CODE } from "@lib/util/address-required"
import RequiredMark from "@modules/common/components/required-mark"
import { SquarePen, Trash2, X } from "lucide-react"
import React, { useEffect, useId, useRef, useState } from "react"
import { Controller } from "react-hook-form"

import { Button } from "@/components/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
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
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

type EditAddressProps = {
  address: HttpTypes.StoreCustomerAddress
  isActive?: boolean
}

// CORE-23c (กฎข้อ 74a): action ล้ม (5xx/network) → error ไทยในฟอร์ม ไม่ใช่หน้า error ทั้งหน้า
const saveAddress: (state: AddressActionState, formData: FormData) => Promise<AddressActionState> =
  withActionFallback(updateCustomerAddress)
const INITIAL_STATE: AddressActionState = { success: false, error: null }

type FieldOptions = {
  required?: boolean
  autoComplete: string
  placeholder?: string
  type?: "tel"
}

/**
 * SFUI-26d (spec 09 กฎ 99–100, 102a; ADR-043): ฟอร์มอยู่ใน DialogContent — mount ใหม่ทุกครั้งที่เปิด (ค่าเริ่มจากที่อยู่ที่บันทึกไว้ เท่า defaultValue เดิม)
 * schema ตรวจก่อนส่ง (ช่องว่างล้วน → error ใต้ช่อง ไม่เรียก action); `fieldErrors` จาก server แสดงใต้ช่องเดียวกัน; `address-error` = error ที่ไม่ผูกช่อง
 */
function EditAddressForm({
  address,
  onSuccess,
  onCancel,
}: {
  address: HttpTypes.StoreCustomerAddress
  onSuccess: () => void
  onCancel: () => void
}) {
  const formId = useId()
  const { form, state, isPending, formProps } = useActionForm({
    schema: addressSchema,
    action: saveAddress,
    initialState: INITIAL_STATE,
    defaultValues: {
      first_name: address.first_name || "",
      last_name: address.last_name || "",
      company: address.company || "",
      address_1: address.address_1 || "",
      address_2: address.address_2 || "",
      city: address.city || "",
      province: address.province || "",
      postal_code: address.postal_code || "",
      phone: address.phone || "",
    },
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
      <input type="hidden" name="addressId" value={address.id} />
      <div className="grid grid-cols-1 gap-4">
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

const EditAddress: React.FC<EditAddressProps> = ({
  address,
  isActive = false,
}) => {
  const [removing, setRemoving] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { state, open, close } = useToggleState(false)
  // SFUI-N17 (กฎ 131c): กดยืนยันแค่ตั้ง flag — เริ่มลบใน onCloseAutoFocus หลัง Radix คืน focus ให้ปุ่ม (ปุ่มถือ focus ตอนเริ่ม busy — กฎ 127b)
  const confirmed = useRef(false)

  // SFUI-N10 (spec 09 กฎ 124b): ลบล้ม (action reject หรือคืน `{ error }`) → ปุ่มกลับมากดได้ + ข้อความใต้ปุ่ม; unauthorized → SIGN_IN_AGAIN_MESSAGE
  const removeAddress = async () => {
    setRemoving(true)
    setDeleteError(null)
    const result = await settleAction(deleteCustomerAddress(address.id))
    setRemoving(false)
    if ("error" in result) setDeleteError(actionErrorMessage(result.error, ADDRESS_DELETE_FAILED_MESSAGE))
  }

  const [line] = addressLines(address)

  return (
    // SFUI-3a (spec 09 กฎ 4, 11): modal ที่อยู่ → Dialog ของ shadcn (Radix) — ปุ่มแก้ไขเป็น DialogTrigger (focus กลับเมื่อปิด)
    <Dialog open={state} onOpenChange={(next) => (next ? open() : close())}>
      <div
        className={cn(
          "border rounded-rounded p-5 min-h-[220px] h-full w-full flex flex-col justify-between transition-colors",
          {
            "border-gray-900": isActive,
          }
        )}
        data-testid="address-container"
      >
        <div className="flex flex-col">
          {/* SFUI-6 (กฎ 21): เดิม <Heading> h2 + utility 14px/24px/600 ของ starter — บน develop text-2xl/font-semibold ของ shim ชนะ (utility ของ starter อยู่ @layer components) → 24px/32px/600 */}
          <h2 className="text-left text-2xl font-semibold" data-testid="address-name">
            {address.first_name} {address.last_name}
          </h2>
          {address.company && (
            <p
              className="text-sm leading-5 text-foreground"
              data-testid="address-company"
            >
              {address.company}
            </p>
          )}
          {/* SFUI-18a (spec 09 กฎ 57): บรรทัดที่อยู่ตามลำดับไทย (address-address); testid เดิม address-postal-city (baseline กฎ 10) อยู่ที่กล่อง
              SFUI-20c (กฎ 71): ไม่มีบรรทัดประเทศ (span ประเทศเดิมถูกลบ) */}
          <p className="flex flex-col text-left text-sm leading-6 font-normal mt-2" data-testid="address-postal-city">
            <span data-testid="address-address">{line}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4">
          <DialogTrigger asChild>
            <Button variant="ghost" data-testid="address-edit-button">
              <SquarePen />
              แก้ไข
            </Button>
          </DialogTrigger>
          {/* SFUI-N17 (กฎ 131a): ปุ่มลบเป็น AlertDialogTrigger (ref ผ่าน Slot — กฎ 127c); ยกเลิก/Esc → ไม่ลบ, focus กลับปุ่ม (Radix) */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" busy={removing} data-testid="address-delete-button">
                {/* SFUI-N1 (กฎ 115b — qa #984 D2): spinner ในปุ่มที่มีข้อความ aria-hidden — ชื่อปุ่ม = "ลบ"
                    SFUI-N4 (กฎ 118b): ระหว่างลบ `busy` → aria-busy="true" + disabled (กันกดซ้ำ) */}
                {removing ? <Spinner aria-label="กำลังโหลด" aria-hidden="true" className="motion-reduce:animate-none" /> : <Trash2 />}
                ลบ
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent
              data-testid="address-delete-dialog"
              onCloseAutoFocus={() => {
                if (!confirmed.current) return
                confirmed.current = false
                removeAddress()
              }}
            >
              <AlertDialogHeader>
                <AlertDialogTitle>ลบที่อยู่นี้?</AlertDialogTitle>
                <AlertDialogDescription>
                  {line}
                  <br />
                  ลบแล้วกู้คืนไม่ได้
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="address-delete-cancel">ยกเลิก</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => (confirmed.current = true)}
                  data-testid="address-delete-confirm"
                >
                  ลบ
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {deleteError && (
            // SFUI-N10 (กฎ 124b): ขึ้นบรรทัดใหม่ใต้ปุ่ม (basis-full) — FieldError มี role="alert"
            <FieldError className="basis-full" data-testid="address-delete-error">
              {deleteError}
            </FieldError>
          )}
        </div>
      </div>

      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
        data-testid="edit-address-modal"
      >
        <div className="flex items-center justify-between">
          <DialogTitle className="text-2xl font-semibold">แก้ไขที่อยู่</DialogTitle>
          {/* SFUI-21a (spec 09 กฎ 76): ปุ่มปิด = Close asChild → Button ghost icon ขนาด default ของ shadcn (icon X size-4) */}
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="ปิด" data-testid="close-modal-button">
              <X />
            </Button>
          </DialogClose>
        </div>
        <DialogDescription className="sr-only">
          แก้ไขข้อมูลที่อยู่แล้วกดบันทึก
        </DialogDescription>
        <EditAddressForm address={address} onSuccess={close} onCancel={close} />
      </DialogContent>
    </Dialog>
  )
}

export default EditAddress
