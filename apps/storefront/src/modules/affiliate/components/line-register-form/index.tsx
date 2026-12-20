"use client"

import { useEffect, useId } from "react"
import { Controller, FormProvider } from "react-hook-form"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { registerAffiliateWithLine } from "@lib/data/affiliate-portal"
import {
  AFFILIATE_CODE_LABEL,
  AFFILIATE_CODE_PATTERN,
  AFFILIATE_CODE_TITLE,
  affiliateLineRegisterFormSchema,
} from "@lib/forms/affiliate"
import { EMPTY_PAYEE_ADDRESS } from "@lib/forms/payee-address"
import { EMPTY_PAYEE_BANK } from "@lib/forms/payee-profile"
import { useActionForm } from "@lib/hooks/use-action-form"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import RequiredMark from "@modules/common/components/required-mark"

import { UploadingLabel, useRegisterDocumentsUpload } from "../payee-documents/register-upload"
import {
  type PayeeBankOption,
  PayeeRegisterSections,
  usePreloadThaiAddressOnIdle,
} from "../payee-fields"

// LINE-8a (spec 11 กฎ 13c, 16; spec 05 กฎ 13) + KYC-6b1 (spec 13 UI "สมัครด้วย LINE", กฎ 2–6, 16, 18b; AC-444): สมัคร affiliate ด้วย LINE —
// identity มีอีเมลแล้ว (จาก LINE หรือยืนยัน OTP) จึงไม่มีช่องอีเมล/รหัสผ่านบัญชี: รหัสแนะนำ + ช่องผู้รับเงินชุดเดียวกับหน้าสมัคร (PayeeRegisterSections)
// **ชื่อ/นามสกุลว่างเริ่มต้น — ไม่ prefill ชื่อ LINE** (กฎ 2 ต้องเป็นชื่อตามบัตรประชาชน); ไม่มี <noscript> (ล็อกอินด้วย LINE ต้องมี JS — spec 11)
// RHF + zod/mini schema เดียวกับ server action; ปุ่ม disabled + loading ระหว่างส่ง (useActionForm กันส่งซ้ำ); รหัสสงวน → ใต้ช่อง code
// เอกสารสองใบตรวจฝั่ง client แล้วอัปทีละไฟล์หลังสมัครสำเร็จ (KYC-6c1 — useRegisterDocumentsUpload; ปลายทาง = return_to เดิม)

type Props = {
  countryCode: string
  returnTo: string | null
  email: string
  banks: PayeeBankOption[]
  termsVersion: string
}

const AffiliateLineRegisterForm = ({ countryCode, returnTo, email, banks, termsVersion }: Props) => {
  const id = useId()
  usePreloadThaiAddressOnIdle()
  const upload = useRegisterDocumentsUpload(registerAffiliateWithLine, { countryCode, returnTo })
  const register = useActionForm({
    schema: affiliateLineRegisterFormSchema,
    action: upload.action,
    initialState: null,
    defaultValues: {
      code: "",
      account_type: "individual",
      first_name: "",
      last_name: "",
      tax_id: "",
      phone: "",
      contact_email: "", // Q-KYC-10 = ข: ไม่เติมอีเมลบัญชี
      address: EMPTY_PAYEE_ADDRESS,
      bank: EMPTY_PAYEE_BANK,
      terms: false,
      accept_terms_version: termsVersion,
      documents: { id_card: null, bank_book: null },
    },
  })
  const { getValues } = register.form
  const { bindDocuments } = upload
  useEffect(() => bindDocuments(() => getValues("documents")), [bindDocuments, getValues])

  return (
    <div className="w-full max-w-2xl flex flex-col gap-6" data-testid="affiliate-line-complete-form">
      <div className="flex flex-col gap-2 text-center">
        {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ (ADR-014) */}
        <h1 className="text-3xl font-semibold tracking-tight">สมัครแอฟฟิลิเอตด้วย LINE</h1>
        <p className="text-sm leading-6 text-foreground [overflow-wrap:anywhere]">
          กรุณากรอกรหัสแนะนำและข้อมูลผู้รับเงินให้ครบ บัญชีแอฟฟิลิเอตจะใช้อีเมล{" "}
          <strong data-testid="affiliate-line-complete-email">{email}</strong>
        </p>
      </div>
      <FormProvider {...register.form}>
        <form {...register.formProps} className="flex flex-col gap-6" data-testid="affiliate-line-register-form">
          <input type="hidden" name="country_code" value={countryCode} />
          <input type="hidden" name="accept_terms_version" value={termsVersion} />
          {returnTo && <input type="hidden" name={RETURN_TO_PARAM} value={returnTo} />}

          <Card>
            <CardHeader>
              <CardTitle>บัญชีแอฟฟิลิเอต</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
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
                      aria-invalid={fieldState.invalid || undefined}
                      aria-describedby={fieldState.invalid ? `${id}-code-error` : undefined}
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
            </CardContent>
          </Card>

          <PayeeRegisterSections countryCode={countryCode} banks={banks} />

          <ErrorMessage error={register.state?.error} data-testid="affiliate-line-complete-error" />
          <SubmitButton
            className="w-full"
            isLoading={register.isPending && !upload.uploading}
            disabled={upload.uploading}
            data-testid="affiliate-line-complete-submit"
          >
            {upload.uploading ? <UploadingLabel /> : "สมัครแอฟฟิลิเอต"}
          </SubmitButton>
        </form>
      </FormProvider>
    </div>
  )
}

export default AffiliateLineRegisterForm
