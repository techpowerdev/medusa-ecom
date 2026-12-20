"use client"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { affiliateLogin } from "@lib/data/affiliate-portal"
import { affiliateLoginSchema } from "@lib/forms/affiliate"
import { useActionForm } from "@lib/hooks/use-action-form"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"
import LineLoginButton from "@modules/line/components/line-login-button"
import Link from "next/link"
import { useId } from "react"
import { Controller, type ControllerFieldState } from "react-hook-form"

// AF-8a: login ของ portal (actor `affiliate`) — ไม่เกี่ยวกับบัญชีลูกค้า; KYC-6b: ฟอร์มสมัครย้ายไป `register-form` (หน้า /affiliate/register)
// SFUI-26i (spec 09 กฎ 94, 99, 100; ADR-043): react-hook-form + zod ผ่าน useActionForm — ช่องประกอบตามคู่มือ React Hook Form ของ shadcn
// (Controller → Field → FieldLabel + RequiredMark → Input/PasswordInput → FieldError) ที่ผู้เรียก; error ของช่องจาก schema (client) และ
// `fieldErrors` ของ server action (รหัสสงวน → ช่อง `code`) แสดงใต้ช่อง; error ที่ไม่ผูกช่องอยู่ที่ `affiliate-*-error` เดิม
// SFUI-26o (กฎ 110, ADR-043 ภาคผนวก ข): ส่งได้แบบไม่มี JS (`progressive: true` → `formProps` มี `action` ของ useActionState) แบบ login ลูกค้า —
// ล้มแล้วค่าเริ่มต้นของช่องมาจาก `state.values` (ไม่มีรหัสผ่าน → ช่องรหัสผ่านว่าง); มี JS: submit ถูก preventDefault → ค่าที่กรอกคงอยู่หลัง error
// (กฎ 100e แทน AF-22 กฎ 46) และ submit ซ้ำระหว่าง action ทำงานไม่ส่งซ้ำ (กฎ 100d); ปุ่ม disabled จาก isPending ของ useActionState
// (กฎ 110d ไม่ใช้แล้วตั้งแต่ KYC-6b — หน้านี้เหลือฟอร์มเดียว: spec 09 กฎ 110f)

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

  // SFUI-23 (spec 09 กฎ 81): ระยะระหว่างช่อง gap-4 เท่าฟอร์มลูกค้า (กฎ 73)
  return (
    <div className="flex flex-col gap-6 w-full max-w-sm">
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
      {/* KYC-6b (spec 13 UI): ฟอร์มสมัครย้ายไปหน้า /affiliate/register (ต้องมี JS — คำตัดสินข้อ 21); ลิงก์เป็น <a href> เปิดได้แม้ไม่มี JS
          ประโยค text-sm + Button link size default แบบลิงก์สมัครของลูกค้า (spec 09 กฎ 85, 63b) */}
      <div className="flex flex-wrap items-center justify-center text-sm text-foreground">
        <span>ยังไม่เป็นแอฟฟิลิเอต?</span>
        <Button asChild variant="link">
          <Link href={`/${countryCode}/affiliate/register`} data-testid="affiliate-register-link">
            สมัครสมาชิก
          </Link>
        </Button>
      </div>
    </div>
  )
}
