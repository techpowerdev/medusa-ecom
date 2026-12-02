"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import React, { useId } from "react"
import { Controller, useForm } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"
import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { profilePasswordSchema } from "@lib/forms/profile"
// TODO: Re-add toast notifications when Toaster component is implemented

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

const FIELDS = [
  { name: "old_password", label: "รหัสผ่านเดิม", testId: "old-password-input" },
  { name: "new_password", label: "รหัสผ่านใหม่", testId: "new-password-input" },
  { name: "confirm_password", label: "ยืนยันรหัสผ่าน", testId: "confirm-password-input" },
] as const

// SFUI-26c (spec 09 กฎ 94; AC-271 (b)): ไม่มี server action (TODO ของ starter — คงไม่ทำงาน) จึงใช้ useForm + zodResolver ตรง ตรวจฝั่ง client เท่านั้น
const ProfilePassword: React.FC<MyInformationProps> = ({ customer: _customer }) => {
  const [successState, setSuccessState] = React.useState(false)
  const id = useId()
  const form = useForm({
    resolver: zodResolver(profilePasswordSchema),
    defaultValues: { old_password: "", new_password: "", confirm_password: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  // TODO: Add support for password updates
  const updatePassword = async () => {
    // TODO: Re-add toast notification when Toaster component is implemented
    console.info("Password update is not implemented")
  }

  const clearState = () => {
    setSuccessState(false)
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={form.handleSubmit(updatePassword)}
      onReset={() => {
        clearState()
        form.reset()
      }}
      className="w-full"
    >
      <AccountInfo
        label="รหัสผ่าน"
        currentInfo={
          <span>ไม่แสดงรหัสผ่านเพื่อความปลอดภัย</span>
        }
        isSuccess={successState}
        isError={false}
        errorMessage={undefined}
        clearState={clearState}
        data-testid="account-password-editor"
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
                  <PasswordInput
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

export default ProfilePassword
