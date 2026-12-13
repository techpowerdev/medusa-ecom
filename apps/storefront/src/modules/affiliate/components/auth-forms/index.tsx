"use client"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { affiliateLogin, affiliateRegister } from "@lib/data/affiliate-portal"
import {
  AFFILIATE_CODE_LABEL,
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_CODE_TITLE,
  affiliateLoginSchema,
  affiliateRegisterSchema,
} from "@lib/forms/affiliate"
import { useActionForm } from "@lib/hooks/use-action-form"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"
import LineLoginButton from "@modules/line/components/line-login-button"
import { useId } from "react"
import { Controller, type ControllerFieldState } from "react-hook-form"

// AF-8a: login/register ของ portal (actor `affiliate`) — ไม่เกี่ยวกับบัญชีลูกค้า
// SFUI-26i (spec 09 กฎ 94, 99, 100; ADR-043): react-hook-form + zod ผ่าน useActionForm — ช่องประกอบตามคู่มือ React Hook Form ของ shadcn
// (Controller → Field → FieldLabel + RequiredMark → Input/PasswordInput → FieldError) ที่ผู้เรียก; error ของช่องจาก schema (client) และ
// `fieldErrors` ของ server action (รหัสสงวน → ช่อง `code`) แสดงใต้ช่อง; error ที่ไม่ผูกช่องอยู่ที่ `affiliate-*-error` เดิม
// SFUI-26o (กฎ 110, ADR-043 ภาคผนวก ข): ส่งได้แบบไม่มี JS (`progressive: true` → `formProps` มี `action` ของ useActionState) แบบ login ลูกค้า —
// ล้มแล้วค่าเริ่มต้นของช่องมาจาก `state.values` (ไม่มีรหัสผ่าน → ช่องรหัสผ่านว่าง); มี JS: submit ถูก preventDefault → ค่าที่กรอกคงอยู่หลัง error
// (กฎ 100e แทน AF-22 กฎ 46) และ submit ซ้ำระหว่าง action ทำงานไม่ส่งซ้ำ (กฎ 100d); ปุ่ม disabled จาก isPending ของ useActionState
// สองฟอร์มมี useActionState ของตัวเอง → ผลของฟอร์มหนึ่งไม่ปนอีกฟอร์ม (กฎ 110d)

/** aria ของ control ตามสถานะช่อง — DOM ตอนถูกเท่าเดิม (ไม่มี attribute) */
const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

// LINE-8b: `returnTo` = หน้า LINE ของ portal `intent=link` (ตรวจแล้วที่หน้า login) — ส่งต่อใน hidden input ของฟอร์ม login เท่านั้น
export default function AffiliateAuthForms({ countryCode, returnTo }: { countryCode: string; returnTo?: string | null }) {
  const id = useId()
  const login = useActionForm({
    schema: affiliateLoginSchema,
    action: affiliateLogin,
    initialState: null,
    defaultValues: (state) => ({ email: state?.values?.email ?? "", password: "" }),
    progressive: true,
  })
  const register = useActionForm({
    schema: affiliateRegisterSchema,
    action: affiliateRegister,
    initialState: null,
    defaultValues: (state) => ({
      name: state?.values?.name ?? "",
      code: state?.values?.code ?? "",
      email: state?.values?.email ?? "",
      password: "",
    }),
    progressive: true,
  })

  // SFUI-23 (spec 09 กฎ 81): ระยะระหว่างช่อง gap-4 เท่าฟอร์มลูกค้า (กฎ 73)
  return (
    <div className="grid grid-cols-1 small:grid-cols-2 gap-12 w-full">
      <form {...login.formProps} className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight mb-4" data-testid="affiliate-login-title">
          เข้าสู่ระบบแอฟฟิลิเอต
        </h1>
        <input type="hidden" name="countryCode" value={countryCode} />
        {returnTo && <input type="hidden" name={RETURN_TO_PARAM} value={returnTo} />}
        <Controller
          name="email"
          control={login.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-login-email`} data-testid="affiliate-login-email-label">
                อีเมล
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                {...ariaOf(fieldState, `${id}-login-email-error`)}
                id={`${id}-login-email`}
                type="email"
                autoComplete="email"
                required
                data-testid="affiliate-login-email"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-login-email-error`} data-testid="affiliate-login-email-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={login.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-login-password`} data-testid="affiliate-login-password-label">
                รหัสผ่าน
                <RequiredMark />
              </FieldLabel>
              <PasswordInput
                {...field}
                {...ariaOf(fieldState, `${id}-login-password-error`)}
                id={`${id}-login-password`}
                autoComplete="current-password"
                required
                data-testid="affiliate-login-password"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-login-password-error`} data-testid="affiliate-login-password-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <ErrorMessage error={login.state?.error} data-testid="affiliate-login-error" />
        <SubmitButton className="w-full mt-4" isLoading={login.isPending} data-testid="affiliate-login-submit">
          เข้าสู่ระบบ
        </SubmitButton>
        {/* LINE-8a (spec 11 กฎ 17): ปุ่ม LINE ของ portal — เข้าสู่ระบบหรือสมัครด้วย LINE (ไม่มีบัญชี → หน้าสมัคร) */}
        <div className="w-full mt-2 empty:hidden">
          <LineLoginButton countryCode={countryCode} actor="affiliate" />
        </div>
      </form>

      <form {...register.formProps} className="flex flex-col gap-4">
        <h2 className="text-base leading-6 font-semibold mb-4">สมัครเป็นแอฟฟิลิเอต</h2>
        <input type="hidden" name="countryCode" value={countryCode} />
        <Controller
          name="name"
          control={register.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-register-name`} data-testid="affiliate-register-name-label">
                ชื่อ
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                {...ariaOf(fieldState, `${id}-register-name-error`)}
                id={`${id}-register-name`}
                autoComplete="name"
                required
                data-testid="affiliate-register-name"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-register-name-error`} data-testid="affiliate-register-name-error">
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
              <FieldLabel htmlFor={`${id}-register-code`} data-testid="affiliate-register-code-label">
                {AFFILIATE_CODE_LABEL}
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                {...ariaOf(fieldState, `${id}-register-code-error`)}
                id={`${id}-register-code`}
                pattern={AFFILIATE_CODE_PATTERN}
                title={AFFILIATE_CODE_TITLE}
                required
                data-testid="affiliate-register-code"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-register-code-error`} data-testid="affiliate-register-code-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <Controller
          name="email"
          control={register.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-register-email`} data-testid="affiliate-register-email-label">
                อีเมล
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                {...ariaOf(fieldState, `${id}-register-email-error`)}
                id={`${id}-register-email`}
                type="email"
                autoComplete="email"
                required
                data-testid="affiliate-register-email"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-register-email-error`} data-testid="affiliate-register-email-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={register.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-register-password`} data-testid="affiliate-register-password-label">
                รหัสผ่าน
                <RequiredMark />
              </FieldLabel>
              <PasswordInput
                {...field}
                {...ariaOf(fieldState, `${id}-register-password-error`)}
                id={`${id}-register-password`}
                autoComplete="new-password"
                required
                data-testid="affiliate-register-password"
              />
              {fieldState.invalid && (
                <FieldError id={`${id}-register-password-error`} data-testid="affiliate-register-password-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
        <ErrorMessage error={register.state?.error} data-testid="affiliate-register-error" />
        <SubmitButton className="w-full mt-4" isLoading={register.isPending} data-testid="affiliate-register-submit">
          สมัคร
        </SubmitButton>
      </form>
    </div>
  )
}
