"use client"

import { type ComponentProps, useId } from "react"
import { Controller, type ControllerFieldState, FormProvider } from "react-hook-form"

import { Button } from "@/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { affiliateRegister } from "@lib/data/affiliate-portal"
import {
  AFFILIATE_CODE_LABEL,
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_CODE_TITLE,
  affiliateRegisterFormSchema,
} from "@lib/forms/affiliate"
import { EMPTY_PAYEE_ADDRESS } from "@lib/forms/payee-address"
import { EMPTY_PAYEE_BANK, PAYEE_LABELS } from "@lib/forms/payee-profile"
import { useActionForm } from "@lib/hooks/use-action-form"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"

import {
  PayeeAddressFields,
  PayeeBankFields,
  type PayeeBankOption,
  PayeeDocumentFields,
  usePreloadThaiAddressOnIdle,
} from "../payee-fields"

// KYC-6b (spec 13 UI "หน้าสมัคร", กฎ 2–6, 15, 16, 18): ฟอร์มสมัคร affiliate ตามต้นแบบ "สมัครสมาชิกโปรแกรม KhumKha Affiliate" —
// ทุกช่องบังคับ แบ่ง Card ตามต้นแบบ; react-hook-form + zod/mini ผ่าน useActionForm (ADR-043) — schema ของ client = schema ของ server action
// + เอกสาร (ตรวจฝั่ง client เท่านั้น; อัปจริงใน KYC-6c1) · **ต้องมี JavaScript** (คำตัดสินข้อ 21, spec 09 กฎ 110f): ไม่ progressive →
// `method="post"` (กฎ 109) + `<noscript>` ก่อนช่องแรก · ปุ่มส่ง disabled ระหว่างส่ง และ submit ซ้ำไม่เรียก action ซ้ำ (useActionForm)
// testid `affiliate-register-*` ของช่องบัญชีเข้าใช้งานเดิมคงไว้ (ย้ายจาก auth-forms — หน้า login เหลือฟอร์ม login)

const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

type Props = { countryCode: string; banks: PayeeBankOption[]; termsVersion: string }

export default function AffiliateRegisterForm({ countryCode, banks, termsVersion }: Props) {
  const id = useId()
  usePreloadThaiAddressOnIdle()
  const register = useActionForm({
    schema: affiliateRegisterFormSchema,
    action: affiliateRegister,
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
  const { control } = register.form

  /** ช่องข้อความหนึ่งช่อง (Controller → Field → FieldLabel + RequiredMark → Input → FieldError ตามคู่มือ RHF ของ shadcn) */
  const textField = (
    name: "code" | "email" | "first_name" | "last_name" | "tax_id" | "contact_email",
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

        <Card>
          <CardHeader>
            <CardTitle>ประเภทบัญชี</CardTitle>
          </CardHeader>
          <CardContent>
            {/* กฎ 1: v1 รับเฉพาะบุคคลธรรมดา — นิติบุคคลแสดงไว้แต่เลือกไม่ได้ (เพิ่มภายหลังโดยไม่รื้อ — ADR-051 D3) */}
            <Controller
              name="account_type"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <RadioGroup
                    name={field.name}
                    value={field.value}
                    onValueChange={field.onChange}
                    aria-label="ประเภทบัญชี"
                    data-testid="affiliate-payee-account-type"
                  >
                    <Field orientation="horizontal">
                      <RadioGroupItem value="individual" id={`${id}-account-individual`} ref={field.ref} />
                      <FieldLabel htmlFor={`${id}-account-individual`}>บุคคลธรรมดา</FieldLabel>
                    </Field>
                    <Field orientation="horizontal" data-disabled>
                      <RadioGroupItem value="business" id={`${id}-account-business`} disabled />
                      <FieldLabel htmlFor={`${id}-account-business`}>นิติบุคคล (เร็วๆ นี้)</FieldLabel>
                    </Field>
                  </RadioGroup>
                  {fieldState.invalid && (
                    <FieldError data-testid="affiliate-payee-account-type-error">{fieldState.error?.message}</FieldError>
                  )}
                </Field>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ข้อมูลส่วนตัว</CardTitle>
            <CardDescription>ตามบัตรประชาชน</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {textField("first_name", PAYEE_LABELS.first_name, "affiliate-payee-first-name", { autoComplete: "given-name" })}
              {textField("last_name", PAYEE_LABELS.last_name, "affiliate-payee-last-name", { autoComplete: "family-name" })}
            </div>
            {textField("tax_id", PAYEE_LABELS.tax_id, "affiliate-payee-tax-id", { inputMode: "numeric", autoComplete: "off" })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ที่อยู่ตามบัตรประชาชน</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <PayeeAddressFields />
            {/* ADR-053 D3: attribution ข้อมูลที่อยู่ (CC-BY-4.0 — NOTICE ใน repo) */}
            <FieldDescription data-testid="affiliate-payee-address-attribution">
              ข้อมูลตำบล อำเภอ จังหวัด และรหัสไปรษณีย์จาก{" "}
              {/* eslint-disable-next-line no-restricted-syntax -- ชื่อแหล่งข้อมูลและสัญญาอนุญาต (attribution ที่ CC BY 4.0 บังคับ) */}
              <span>GeoThai (CC BY 4.0)</span>
            </FieldDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ข้อมูลติดต่อ</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Controller
              name="phone"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor={`${id}-phone`}>
                    {PAYEE_LABELS.phone}
                    <RequiredMark />
                  </FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>+66</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      {...field}
                      {...ariaOf(fieldState, `${id}-phone-error`)}
                      id={`${id}-phone`}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      required
                      data-testid="affiliate-payee-phone"
                    />
                  </InputGroup>
                  {fieldState.invalid && (
                    <FieldError id={`${id}-phone-error`} data-testid="affiliate-payee-phone-error">
                      {fieldState.error?.message}
                    </FieldError>
                  )}
                </Field>
              )}
            />
            {textField("contact_email", PAYEE_LABELS.contact_email, "affiliate-payee-email", {
              type: "email",
              autoComplete: "off",
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>บัญชีธนาคาร</CardTitle>
          </CardHeader>
          <CardContent>
            <PayeeBankFields banks={banks} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>เอกสารยืนยันตัวตน</CardTitle>
          </CardHeader>
          <CardContent>
            <PayeeDocumentFields />
          </CardContent>
        </Card>

        <Controller
          name="terms"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <Field orientation="horizontal">
                <Checkbox
                  {...ariaOf(fieldState, `${id}-terms-error`)}
                  id={`${id}-terms`}
                  name={field.name}
                  checked={field.value === true}
                  onCheckedChange={(next) => field.onChange(next === true)}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  data-testid="affiliate-payee-terms"
                />
                <FieldLabel htmlFor={`${id}-terms`}>
                  ฉันยอมรับข้อตกลงโปรแกรม{" "}
                  {/* eslint-disable-next-line no-restricted-syntax -- ชื่อโปรแกรม (แบรนด์) ตามต้นแบบ (ADR-014 ข้อ 4) */}
                  <span>KhumKha Affiliate</span>
                </FieldLabel>
              </Field>
              <Button asChild variant="link" className="self-start">
                <a
                  href={`/${countryCode}/affiliate/terms`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="affiliate-payee-terms-link"
                >
                  อ่านข้อตกลงโปรแกรม
                </a>
              </Button>
              {fieldState.invalid && (
                <FieldError id={`${id}-terms-error`} data-testid="affiliate-payee-terms-error">
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />

        <ErrorMessage error={register.state?.error} data-testid="affiliate-register-error" />
        <SubmitButton className="w-full" isLoading={register.isPending} data-testid="affiliate-register-submit">
          สมัคร
        </SubmitButton>
      </form>
    </FormProvider>
  )
}
