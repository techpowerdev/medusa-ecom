"use client"

import { useId } from "react"
import { Controller, type ControllerFieldState, useFormContext } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import RequiredMark from "@modules/common/components/required-mark"

// KYC-6a (spec 13 UI "PayeeBankFields", กฎ 5): ชุดช่องบัญชีธนาคาร (ก้อน `bank`) — ลูกของฟอร์มที่ถือ useForm/useActionForm (useFormContext)
// ตัวเลือกธนาคารมาจาก props ที่หน้าโหลดจาก backend (ไม่ copy ค่าคงที่ของ banks.ts); schema/การตรวจอยู่กับฟอร์มที่ใช้ (KYC-6b)

export type PayeeBankInput = { bank_code: string; account_number: string; account_name: string }
export type PayeeBankOption = { code: string; name_th: string }

type PayeeBankFormValues = { bank: PayeeBankInput }

const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

/** `accountNumberHint` (หน้าโปรไฟล์ — KYC-6c1): profile เดิม เลขบัญชีเว้นว่างได้ (= คงเดิม) + คำอธิบาย 4 ตัวท้าย */
export function PayeeBankFields({ banks, accountNumberHint }: { banks: PayeeBankOption[]; accountNumberHint?: string }) {
  const id = useId()
  const { control } = useFormContext<PayeeBankFormValues>()

  return (
    <div className="flex flex-col gap-4">
      <Controller
        name="bank.account_name"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${id}-account-name`}>
              ชื่อบัญชี
              <RequiredMark />
            </FieldLabel>
            <Input
              {...field}
              {...ariaOf(fieldState, `${id}-account-name-error`)}
              id={`${id}-account-name`}
              required
              data-testid="affiliate-payee-bank-account-name"
            />
            {fieldState.invalid && (
              <FieldError id={`${id}-account-name-error`} data-testid="affiliate-payee-bank-account-name-error">
                {fieldState.error?.message}
              </FieldError>
            )}
          </Field>
        )}
      />
      <Controller
        name="bank.bank_code"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${id}-bank-code`}>
              ธนาคาร
              <RequiredMark />
            </FieldLabel>
            <Select name={field.name} value={field.value} onValueChange={field.onChange} required>
              <SelectTrigger
                id={`${id}-bank-code`}
                ref={field.ref}
                onBlur={field.onBlur}
                {...ariaOf(fieldState, `${id}-bank-code-error`)}
                className="w-full"
                // e2e support/select.ts (spec 09 กฎ 48): trigger มี data-value = ค่าปัจจุบัน
                data-value={field.value}
                data-testid="affiliate-payee-bank-code"
              >
                <SelectValue placeholder="เลือกธนาคาร" />
              </SelectTrigger>
              <SelectContent data-testid="affiliate-payee-bank-code-options">
                {banks.map((bank) => (
                  <SelectItem key={bank.code} value={bank.code} data-testid="affiliate-payee-bank-code-option" data-value={bank.code}>
                    {bank.name_th}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.invalid && (
              <FieldError id={`${id}-bank-code-error`} data-testid="affiliate-payee-bank-code-error">
                {fieldState.error?.message}
              </FieldError>
            )}
          </Field>
        )}
      />
      <Controller
        name="bank.account_number"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${id}-account-number`}>
              เลขที่บัญชี
              {!accountNumberHint && <RequiredMark />}
            </FieldLabel>
            <Input
              {...field}
              {...ariaOf(fieldState, `${id}-account-number-error`)}
              id={`${id}-account-number`}
              inputMode="numeric"
              autoComplete="off"
              required={!accountNumberHint}
              data-testid="affiliate-payee-bank-account-number"
            />
            {accountNumberHint && (
              <FieldDescription data-testid="affiliate-payee-bank-account-number-saved">{accountNumberHint}</FieldDescription>
            )}
            {fieldState.invalid && (
              <FieldError id={`${id}-account-number-error`} data-testid="affiliate-payee-bank-account-number-error">
                {fieldState.error?.message}
              </FieldError>
            )}
          </Field>
        )}
      />
    </div>
  )
}
