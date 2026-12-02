"use client"

import React, { useEffect, useId } from "react"
import { Controller } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { type ProfileFormState, updateCustomerPhone } from "@lib/data/customer"
import { profilePhoneSchema } from "@lib/forms/profile"
import { useActionForm } from "@lib/hooks/use-action-form"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

// network ล้ม/server action throw — ไม่แสดง error ดิบของ React ที่ข้อความถูกตัดใน prod (spec 01 กฎข้อ 52)
const savePhone = async (state: ProfileFormState, formData: FormData): Promise<ProfileFormState> => {
  try {
    return await updateCustomerPhone(state, formData)
  } catch {
    return { success: false, error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }
  }
}

// SFUI-26c (spec 09 กฎ 94, 99, 100; ADR-043): ช่องไม่บังคับ — ประกอบตามคู่มือ React Hook Form ของ shadcn, error ของ API อยู่ระดับฟอร์มตามเดิม
const ProfileEmail: React.FC<MyInformationProps> = ({ customer }) => {
  const [successState, setSuccessState] = React.useState(false)
  const id = useId()
  const current = () => ({ phone: customer.phone ?? "" })

  const { form, state, isPending, formProps } = useActionForm({
    schema: profilePhoneSchema,
    action: savePhone,
    initialState: { success: false, error: null } as ProfileFormState,
    defaultValues: current(),
  })

  const clearState = () => {
    setSuccessState(false)
  }

  useEffect(() => {
    setSuccessState(state.success)
  }, [state])

  return (
    // ยกเลิก (AccountInfo เรียก form.reset()) → ค่ากลับเป็นข้อมูลปัจจุบันของลูกค้า
    <form {...formProps} onReset={() => form.reset(current())} className="w-full">
      <AccountInfo
        label="เบอร์โทรศัพท์"
        currentInfo={customer.phone || "ยังไม่ได้ระบุ"}
        isSuccess={successState}
        isError={!!state.error}
        errorMessage={state.error || undefined}
        clearState={clearState}
        isPending={isPending}
        data-testid="account-phone-editor"
      >
        <div className="grid grid-cols-1 gap-4">
          <Controller
            name="phone"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={id} data-testid="phone-input-label">
                  เบอร์โทรศัพท์
                </FieldLabel>
                <Input
                  {...field}
                  id={id}
                  type="tel"
                  autoComplete="tel"
                  placeholder="เช่น 0812345678"
                  aria-invalid={fieldState.invalid || undefined}
                  aria-describedby={fieldState.invalid ? `${id}-error` : undefined}
                  data-testid="phone-input"
                />
                {fieldState.invalid && (
                  <FieldError id={`${id}-error`} data-testid="phone-input-error">
                    {fieldState.error?.message}
                  </FieldError>
                )}
              </Field>
            )}
          />
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfileEmail
