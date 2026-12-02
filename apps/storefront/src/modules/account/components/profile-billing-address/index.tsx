"use client"

import React, { useEffect, useId, useMemo } from "react"
import { Controller } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import RequiredMark from "@modules/common/components/required-mark"
import { ADDRESS_COUNTRY_CODE } from "@lib/util/address-required"

import { type AddressActionState, addCustomerAddress, updateCustomerAddress } from "@lib/data/customer"
import { ADDRESS_LABELS } from "@lib/forms/address"
import { type BillingAddressFormValues, billingAddressSchema } from "@lib/forms/profile-billing-address"
import { useActionForm } from "@lib/hooks/use-action-form"
import { HttpTypes } from "@medusajs/types"
import AccountInfo from "../account-info"
import { addressLines } from "@lib/util/address-lines"
import { withActionFallback } from "@lib/util/action-fallback"

// CORE-23c (กฎข้อ 74b): action ล้มระดับ network/5xx → error ไทยในฟอร์ม ไม่ใช่หน้า "This page couldn't load"
const addBillingAddress = withActionFallback(addCustomerAddress)
const updateBillingAddress = withActionFallback(updateCustomerAddress)

type BillingState = AddressActionState & Record<string, unknown>

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

type FieldOptions = {
  required?: boolean
  autoComplete?: string
  placeholder?: string
  type?: "tel"
}

/**
 * SFUI-26e (spec 09 กฎ 94, 99–100, 102a; ADR-043): ช่องประกอบ Controller + Field + Input ตามคู่มือ shadcn
 * schema ตรวจก่อนส่ง (ช่องบังคับว่าง/ช่องว่างล้วน → error ใต้ช่อง ไม่เรียก action); `fieldErrors` จาก server แสดงใต้ช่องเดียวกัน;
 * `error-message` ของ AccountInfo = error ที่ไม่ผูกช่องเท่านั้น
 */
const ProfileBillingAddress: React.FC<MyInformationProps> = ({ customer }) => {
  const formId = useId()
  const [successState, setSuccessState] = React.useState(false)

  const billingAddress = customer.addresses?.find(
    (addr) => addr.is_default_billing
  )

  const initialState: BillingState = {
    isDefaultBilling: true,
    isDefaultShipping: false,
    error: null,
    success: false,
    ...(billingAddress ? { addressId: billingAddress.id } : {}),
  }

  const defaults: BillingAddressFormValues = {
    first_name: billingAddress?.first_name || "",
    last_name: billingAddress?.last_name || "",
    company: billingAddress?.company || "",
    address_1: billingAddress?.address_1 || "",
    address_2: billingAddress?.address_2 || "",
    city: billingAddress?.city || "",
    province: billingAddress?.province || "",
    postal_code: billingAddress?.postal_code || "",
    phone: billingAddress?.phone ?? customer?.phone ?? "",
  }
  const defaultsKey = JSON.stringify(defaults)

  // CORE-23c: ผลที่ล้มไม่มี isDefaultBilling/addressId — เติมจาก initialState ให้กดบันทึกซ้ำยังเป็นที่อยู่ใบเสร็จ
  const { form, state, isPending, formProps } = useActionForm({
    schema: billingAddressSchema,
    action: (current: BillingState, formData: FormData): Promise<BillingState> =>
      (billingAddress ? updateBillingAddress : addBillingAddress)(
        { ...initialState, ...current, isDefaultBilling: true },
        formData
      ),
    initialState,
    defaultValues: defaults,
  })

  // ที่อยู่ที่บันทึกเปลี่ยน (หลังบันทึกสำเร็จ — revalidate) → ค่าเริ่มต้นของ "ยกเลิก" เป็นค่าใหม่ เท่า defaultValue เดิมของช่อง uncontrolled
  useEffect(() => {
    form.reset(JSON.parse(defaultsKey))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultsKey])

  const clearState = () => {
    setSuccessState(false)
  }

  useEffect(() => {
    setSuccessState(!!state.success)
  }, [state])

  const currentInfo = useMemo(() => {
    if (!billingAddress) {
      return "ยังไม่มีที่อยู่สำหรับออกใบเสร็จ"
    }

    return (
      <div className="flex flex-col font-semibold" data-testid="current-info">
        <span>
          {billingAddress.first_name} {billingAddress.last_name}
        </span>
        <span>{billingAddress.company}</span>
        {/* SFUI-18a (spec 09 กฎ 57): บรรทัดที่อยู่ตามลำดับไทย; SFUI-20c (กฎ 71): ไม่มีบรรทัดประเทศ */}
        <span>{addressLines(billingAddress)[0]}</span>
      </div>
    )
  }, [billingAddress])

  const field = (name: keyof BillingAddressFormValues, testId: string, { required, ...options }: FieldOptions = {}) => (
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
    // ปุ่ม "ยกเลิก" ของ AccountInfo เรียก form.reset() ของ DOM → reset ค่า/ error ของ RHF ด้วย (ช่องเป็น controlled)
    <form
      {...formProps}
      onReset={() => {
        clearState()
        form.reset()
      }}
      className="w-full"
    >
      <input type="hidden" name="addressId" value={billingAddress?.id} />
      <AccountInfo
        label="ที่อยู่สำหรับออกใบเสร็จ"
        currentInfo={currentInfo}
        isSuccess={successState}
        isError={!!state.error}
        errorMessage={typeof state.error === "string" ? state.error : undefined}
        clearState={clearState}
        isPending={isPending}
        data-testid="account-billing-address-editor"
      >
        <div className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {field("first_name", "billing-first-name-input", { required: true })}
            {field("last_name", "billing-last-name-input", { required: true })}
          </div>
          {field("company", "billing-company-input")}
          {field("address_1", "billing-address-1-input", {
            required: true,
            autoComplete: "address-line1",
            placeholder: "เช่น 99/1 หมู่ 2 ซ.สุขุมวิท 3 ถ.สุขุมวิท",
          })}
          {/* SFUI-18b (spec 09 กฎ 53–54): ตำบล/แขวง–เขต/อำเภอ และ จังหวัด–รหัสไปรษณีย์ แถวเดียวกันที่ ≥ 768px; เบอร์โทรศัพท์แถวละช่อง */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {field("address_2", "billing-address-2-input", { required: true, autoComplete: "address-level3" })}
            {field("city", "billing-city-input", { required: true })}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {field("province", "billing-province-input", { required: true })}
            {field("postal_code", "billing-postcal-code-input", { required: true, placeholder: "เช่น 10110" })}
          </div>
          {/* SFUI-20b (spec 09 กฎ 70 — ADR-034 D5): ไม่ render ช่องประเทศ ส่งค่าคงที่ */}
          <input type="hidden" name="country_code" value={ADDRESS_COUNTRY_CODE} />
          {field("phone", "billing-phone-input", {
            required: true,
            type: "tel",
            autoComplete: "tel",
            placeholder: "เช่น 0812345678",
          })}
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfileBillingAddress
