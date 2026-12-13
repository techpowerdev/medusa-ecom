"use client"

import { useId } from "react"
import { Controller, type ControllerFieldState } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { registerAffiliateWithLine } from "@lib/data/affiliate-portal"
import {
  AFFILIATE_CODE_LABEL,
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_CODE_TITLE,
  affiliateLineRegisterSchema,
} from "@lib/forms/affiliate"
import { useActionForm } from "@lib/hooks/use-action-form"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import RequiredMark from "@modules/common/components/required-mark"

// LINE-8a (spec 11 กฎ 13c, 16; spec 05 กฎ 13; ADR-043): สมัคร affiliate ด้วย LINE — identity มีอีเมลแล้ว (จาก LINE หรือยืนยัน OTP)
// จึงไม่มีขั้นอีเมล: ชื่อ (prefill ชื่อ LINE) + รหัสแนะนำ ตามกฎเดียวกับฟอร์มสมัครของ portal (`lib/forms/affiliate.ts`)
// RHF + zod/mini schema เดียวกับ server action; ปุ่ม disabled + loading ระหว่างส่ง (useActionForm กันส่งซ้ำ); รหัสสงวน → ใต้ช่อง code

type Props = { countryCode: string; returnTo: string | null; email: string; name: string }

const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

const AffiliateLineRegisterForm = ({ countryCode, returnTo, email, name }: Props) => {
  const id = useId()
  const register = useActionForm({
    schema: affiliateLineRegisterSchema,
    action: registerAffiliateWithLine,
    initialState: null,
    defaultValues: (state) => ({ name: state?.values?.name ?? name, code: state?.values?.code ?? "" }),
  })

  return (
    <div className="w-full max-w-sm flex flex-col gap-6" data-testid="affiliate-line-complete-form">
      <div className="flex flex-col gap-2 text-center">
        {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ (ADR-014) */}
        <h1 className="text-3xl font-semibold tracking-tight">สมัครแอฟฟิลิเอตด้วย LINE</h1>
        <p className="text-sm leading-6 text-foreground [overflow-wrap:anywhere]">
          กรุณากรอกชื่อและรหัสแนะนำ บัญชีแอฟฟิลิเอตจะใช้อีเมล <strong data-testid="affiliate-line-complete-email">{email}</strong>
        </p>
      </div>
      <form {...register.formProps} className="flex flex-col gap-4" data-testid="affiliate-line-register-form">
        <input type="hidden" name="country_code" value={countryCode} />
        {returnTo && <input type="hidden" name={RETURN_TO_PARAM} value={returnTo} />}
        <Controller
          name="name"
          control={register.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-name`}>
                ชื่อ
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                {...ariaOf(fieldState, `${id}-name-error`)}
                id={`${id}-name`}
                autoComplete="name"
                required
                data-testid="affiliate-line-complete-name"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-name-error`} data-testid="affiliate-line-complete-name-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <Controller
          name="code"
          control={register.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-code`}>
                {AFFILIATE_CODE_LABEL}
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                {...ariaOf(fieldState, `${id}-code-error`)}
                id={`${id}-code`}
                pattern={AFFILIATE_CODE_PATTERN}
                title={AFFILIATE_CODE_TITLE}
                required
                data-testid="affiliate-line-complete-code"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-code-error`} data-testid="affiliate-line-complete-code-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <ErrorMessage error={register.state?.error} data-testid="affiliate-line-complete-error" />
        <SubmitButton className="w-full" isLoading={register.isPending} data-testid="affiliate-line-complete-submit">
          สมัครแอฟฟิลิเอต
        </SubmitButton>
      </form>
    </div>
  )
}

export default AffiliateLineRegisterForm
