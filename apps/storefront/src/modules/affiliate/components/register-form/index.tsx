"use client"

import { type ComponentProps, useEffect, useId } from "react"
import { Controller, type ControllerFieldState, FormProvider } from "react-hook-form"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { affiliateRegister } from "@lib/data/affiliate-portal"
import {
  AFFILIATE_CODE_LABEL,
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_CODE_TITLE,
  affiliateRegisterFormSchema,
} from "@lib/forms/affiliate"
import { EMPTY_PAYEE_ADDRESS } from "@lib/forms/payee-address"
import { EMPTY_PAYEE_BANK } from "@lib/forms/payee-profile"
import { useActionForm } from "@lib/hooks/use-action-form"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"

import { UploadingLabel, useRegisterDocumentsUpload } from "../payee-documents/register-upload"
import {
  type PayeeBankOption,
  PayeeRegisterSections,
  usePreloadThaiAddressOnIdle,
} from "../payee-fields"

// KYC-6b (spec 13 UI "หน้าสมัคร", กฎ 2–6, 15, 16, 18): ฟอร์มสมัคร affiliate ตามต้นแบบ "สมัครสมาชิกโปรแกรม KhumKha Affiliate" —
// ทุกช่องบังคับ แบ่ง Card ตามต้นแบบ; react-hook-form + zod/mini ผ่าน useActionForm (ADR-043) — schema ของ client = schema ของ server action
// + เอกสาร (ตรวจฝั่ง client; KYC-6c1: สมัครสำเร็จแล้วอัปทีละไฟล์ — useRegisterDocumentsUpload) · **ต้องมี JavaScript** (คำตัดสินข้อ 21, spec 09 กฎ 110f): ไม่ progressive →
// `method="post"` (กฎ 109) + `<noscript>` ก่อนช่องแรก · ปุ่มส่ง disabled ระหว่างส่ง และ submit ซ้ำไม่เรียก action ซ้ำ (useActionForm)
// testid `affiliate-register-*` ของช่องบัญชีเข้าใช้งานเดิมคงไว้ (ย้ายจาก auth-forms — หน้า login เหลือฟอร์ม login)
// ส่วนผู้รับเงิน = PayeeRegisterSections (ใช้ร่วมกับสมัครด้วย LINE — KYC-6b1)

const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

type Props = { countryCode: string; banks: PayeeBankOption[]; termsVersion: string }

export default function AffiliateRegisterForm({ countryCode, banks, termsVersion }: Props) {
  const id = useId()
  usePreloadThaiAddressOnIdle()
  const upload = useRegisterDocumentsUpload(affiliateRegister, { countryCode, returnTo: null })
  const register = useActionForm({
    schema: affiliateRegisterFormSchema,
    action: upload.action,
    initialState: null,
    defaultValues: {
      code: "",
      email: "",
      password: "",
      account_type: "individual",
      first_name: "",
      last_name: "",
      tax_id: "",
      phone: "",
      contact_email: "", // Q-KYC-10 = ข: ไม่เติมอีเมลบัญชี
      // review #911 nit 8: PayeeAddressFields อ่านก้อน address ด้วย useWatch — ต้องมีค่าเริ่มต้นครบ
      address: EMPTY_PAYEE_ADDRESS,
      bank: EMPTY_PAYEE_BANK,
      terms: false,
      accept_terms_version: termsVersion,
      documents: { id_card: null, bank_book: null },
    },
  })
  const { control, getValues } = register.form
  const { bindDocuments } = upload
  useEffect(() => bindDocuments(() => getValues("documents")), [bindDocuments, getValues])

  /** ช่องข้อความหนึ่งช่องของส่วนบัญชีเข้าใช้งาน (Controller → Field → FieldLabel + RequiredMark → Input → FieldError ตามคู่มือ RHF ของ shadcn) */
  const textField = (
    name: "code" | "email",
    label: string,
    testid: string,
    input: ComponentProps<typeof Input> = {}
  ) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor={`${id}-${name}`} data-testid={`${testid}-label`}>
            {label}
            <RequiredMark />
          </FieldLabel>
          <Input
            {...field}
            {...ariaOf(fieldState, `${id}-${name}-error`)}
            {...input}
            id={`${id}-${name}`}
            required
            data-testid={testid}
          />
          {fieldState.invalid && (
            <FieldError id={`${id}-${name}-error`} data-testid={`${testid}-error`}>
              {fieldState.error?.message}
            </FieldError>
          )}
        </Field>
      )}
    />
  )

  return (
    <FormProvider {...register.form}>
      <form {...register.formProps} className="flex flex-col gap-6" data-testid="affiliate-register-form">
        <noscript>
          <p className="text-sm" data-testid="affiliate-register-js-required">
            ต้องเปิด{" "}
            {/* eslint-disable-next-line no-restricted-syntax -- ชื่อเทคโนโลยีตามข้อความใน spec 13 (ADR-014 ข้อ 4) */}
            <span>JavaScript</span> เพื่อสมัคร
          </p>
        </noscript>
        <input type="hidden" name="countryCode" value={countryCode} />
        <input type="hidden" name="accept_terms_version" value={termsVersion} />

        <Card>
          <CardHeader>
            <CardTitle>บัญชีเข้าใช้งาน</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {textField("email", "อีเมล", "affiliate-register-email", { type: "email", autoComplete: "email" })}
            <Controller
              name="password"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor={`${id}-password`} data-testid="affiliate-register-password-label">
                    รหัสผ่าน
                    <RequiredMark />
                  </FieldLabel>
                  <PasswordInput
                    {...field}
                    {...ariaOf(fieldState, `${id}-password-error`)}
                    id={`${id}-password`}
                    autoComplete="new-password"
                    required
                    data-testid="affiliate-register-password"
                  />
                  {fieldState.invalid && (
                    <FieldError id={`${id}-password-error`} data-testid="affiliate-register-password-error">
                      {fieldState.error?.message}
                    </FieldError>
                  )}
                </Field>
              )}
            />
            {textField("code", AFFILIATE_CODE_LABEL, "affiliate-register-code", {
              pattern: AFFILIATE_CODE_PATTERN,
              title: AFFILIATE_CODE_TITLE,
            })}
          </CardContent>
        </Card>

        <PayeeRegisterSections countryCode={countryCode} banks={banks} />

        <ErrorMessage error={register.state?.error} data-testid="affiliate-register-error" />
        {/* KYC-6c1 (กฎ 6): ขั้นอัปเอกสารหลังสมัคร — ปุ่ม busy (aria-busy + disabled — XP-N40) + "กำลังอัปโหลดเอกสาร…" (Button แสดงข้อความ loading ทั่วไปแทน children) */}
        <SubmitButton
          className="w-full"
          isLoading={register.isPending && !upload.uploading}
          busy={upload.uploading}
          data-testid="affiliate-register-submit"
        >
          {upload.uploading ? <UploadingLabel /> : "สมัคร"}
        </SubmitButton>
      </form>
    </FormProvider>
  )
}
