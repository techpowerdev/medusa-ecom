"use client"

import React, { useEffect, useId } from "react"
import { Controller } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import RequiredMark from "@modules/common/components/required-mark"

import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { type ProfileFormState, updateCustomerName } from "@lib/data/customer"
import { profileNameSchema } from "@lib/forms/profile"
import { useActionForm } from "@lib/hooks/use-action-form"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

// network ล้ม/server action throw — ไม่แสดง error ดิบของ React ที่ข้อความถูกตัดใน prod (spec 01 กฎข้อ 52)
const saveName = async (state: ProfileFormState, formData: FormData): Promise<ProfileFormState> => {
  try {
    return await updateCustomerName(state, formData)
  } catch {
    return { success: false, error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }
  }
}

const FIELDS = [
  { name: "first_name", label: "ชื่อ", testId: "first-name-input" },
  { name: "last_name", label: "นามสกุล", testId: "last-name-input" },
] as const

// SFUI-26c (spec 09 กฎ 94, 99, 100; ADR-043): ช่องประกอบตามคู่มือ React Hook Form ของ shadcn — error ช่องว่างแสดงใต้ช่อง (client และ server)
const ProfileName: React.FC<MyInformationProps> = ({ customer }) => {
  const [successState, setSuccessState] = React.useState(false)
  const id = useId()
  const current = () => ({ first_name: customer.first_name ?? "", last_name: customer.last_name ?? "" })

  const { form, state, isPending, formProps } = useActionForm({
    schema: profileNameSchema,
    action: saveName,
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
    // ยกเลิก (AccountInfo เรียก form.reset()) → ค่ากลับเป็นข้อมูลปัจจุบันของลูกค้า และล้าง error ใต้ช่อง
    <form {...formProps} onReset={() => form.reset(current())} className="w-full overflow-visible">
      <AccountInfo
        label="ชื่อ"
        // LINE-7 (qa #818): บัญชีที่สมัครด้วย LINE ไม่มีนามสกุล — ไม่ต่อ "null"
        currentInfo={[customer.first_name, customer.last_name].filter(Boolean).join(" ")}
        isSuccess={successState}
        isError={!!state?.error}
        errorMessage={state?.error || undefined}
        clearState={clearState}
        isPending={isPending}
        data-testid="account-name-editor"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FIELDS.map(({ name, label, testId }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor={`${id}-${name}`} data-testid={`${testId}-label`}>
                    {label}
                    <RequiredMark />
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${id}-${name}`}
                    required
                    aria-invalid={fieldState.invalid || undefined}
                    aria-describedby={fieldState.invalid ? `${id}-${name}-error` : undefined}
                    data-testid={testId}
                  />
                  {fieldState.invalid && (
                    <FieldError id={`${id}-${name}-error`} data-testid={`${testId}-error`}>
                      {fieldState.error?.message}
                    </FieldError>
                  )}
                </Field>
              )}
            />
          ))}
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfileName
