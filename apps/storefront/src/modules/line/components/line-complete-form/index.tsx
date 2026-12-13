"use client"

import { useEffect, useId, useState } from "react"
import { Controller } from "react-hook-form"

import { Button } from "@/components/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { confirmAffiliateLineEmailCode, requestAffiliateLineEmailCode } from "@lib/data/affiliate-portal"
import {
  type LineCodeFormState,
  type LineEmailFormState,
  confirmLineEmailCode,
  requestLineEmailCode,
} from "@lib/data/line-auth"
import {
  LINE_CODE_LENGTH,
  LINE_CODE_PATTERN,
  LINE_CODE_TITLE,
  LINE_COMPLETE_LABELS,
  lineCodeSchema,
  lineEmailSchema,
  toOtpDigits,
} from "@lib/forms/line"
import { useActionForm } from "@lib/hooks/use-action-form"
import type { LineActor } from "@lib/util/line-login"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import RequiredMark from "@modules/common/components/required-mark"

// LINE-6b (spec 11 กฎ 7, 13c, 16; ADR-043): สมัครด้วย LINE เมื่อ LINE ไม่ส่งอีเมล — ขั้นอีเมล (ขอ OTP) → ขั้นรหัส (ยืนยัน OTP 6 หลัก → สร้างบัญชี)
// สองฟอร์ม RHF + zod/mini (schema เดียวกับ server action); token อยู่ใน cookie httpOnly `_line_pending` ฝั่ง server เท่านั้น
// ปุ่ม `line-complete-resend` = ส่งฟอร์มอีเมลซ้ำ (attribute `form`) → error เพดานแสดงที่ช่องอีเมล (กฎ 16); กันกดซ้ำผ่าน useActionForm
// LINE-8a: `actor="affiliate"` = ขั้นยืนยันอีเมลของ portal (`/affiliate/line-email/*`, `_line_affiliate_pending`) — ยืนยันแล้วกลับหน้า complete
// ไปขั้นชื่อ + รหัสแนะนำ (AffiliateLineRegisterForm)

type Props = { countryCode: string; returnTo: string | null; actor?: LineActor }

const ACTOR_FORM = {
  customer: {
    testId: "line-complete-form",
    request: requestLineEmailCode,
    confirm: confirmLineEmailCode,
    title: "สมัครสมาชิกด้วย LINE",
    intro: "บัญชี LINE ของคุณไม่ได้แจ้งอีเมลให้ร้าน กรุณากรอกอีเมลเพื่อรับรหัสยืนยัน 6 หลัก เราใช้อีเมลนี้ส่งข้อมูลคำสั่งซื้อของคุณ",
    submit: "ยืนยันและสมัครสมาชิก",
  },
  affiliate: {
    testId: "affiliate-line-complete-form",
    request: requestAffiliateLineEmailCode,
    confirm: confirmAffiliateLineEmailCode,
    title: "สมัครแอฟฟิลิเอตด้วย LINE",
    intro: "บัญชี LINE ของคุณไม่ได้แจ้งอีเมล กรุณากรอกอีเมลเพื่อรับรหัสยืนยัน 6 หลัก อีเมลนี้จะเป็นอีเมลของบัญชีแอฟฟิลิเอต",
    submit: "ยืนยันอีเมล",
  },
} as const

const LineCompleteForm = ({ countryCode, returnTo, actor = "customer" }: Props) => {
  const copy = ACTOR_FORM[actor]
  const emailFormId = useId()
  const emailId = useId()
  const codeId = useId()

  const email = useActionForm({
    schema: lineEmailSchema,
    action: copy.request,
    initialState: null as LineEmailFormState,
    defaultValues: { email: "" },
  })
  const code = useActionForm({
    schema: lineCodeSchema,
    action: copy.confirm,
    initialState: null as LineCodeFormState,
    defaultValues: { code: "" },
  })

  // อีเมลที่ส่งรหัสไปล่าสุด — คงอยู่แม้คำขอรหัสใหม่ครั้งถัดไปล้ม (รหัสเดิมยังใช้ได้); "เปลี่ยนอีเมล" ล้างค่า
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [seenState, setSeenState] = useState(email.state)
  if (email.state !== seenState) {
    setSeenState(email.state)
    if (email.state?.state === "code_sent") setSentTo(email.state.email)
  }

  // ขอรหัสใหม่สำเร็จ → error ของรหัสเดิม (เช่น LOCKED) ไม่เกี่ยวแล้ว
  const codeForm = code.form
  useEffect(() => {
    if (email.state?.state === "code_sent") codeForm.clearErrors()
  }, [email.state, codeForm])

  const codeSent = email.state?.state === "code_sent" ? email.state.email : null

  return (
    <div className="w-full max-w-sm flex flex-col gap-6" data-testid={copy.testId}>
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{copy.title}</h1>
        <p className="text-sm leading-6 text-foreground">{copy.intro}</p>
      </div>

      <form id={emailFormId} className="flex flex-col gap-4" {...email.formProps} data-testid="line-complete-email-form">
        <input type="hidden" name="country_code" value={countryCode} />
        <Controller
          name="email"
          control={email.form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={emailId}>
                {LINE_COMPLETE_LABELS.email}
                <RequiredMark />
              </FieldLabel>
              <Input
                {...field}
                id={emailId}
                type="email"
                autoComplete="email"
                required
                readOnly={sentTo !== null}
                aria-invalid={fieldState.invalid || undefined}
                aria-describedby={fieldState.invalid ? `${emailId}-error` : undefined}
                data-testid="line-complete-email-input"
              />
              {fieldState.invalid && (
                <FieldError id={`${emailId}-error`} data-testid="line-complete-email-input-error" errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />
        <ErrorMessage
          error={email.state?.state === "error" ? email.state.error : null}
          data-testid="line-complete-request-error"
        />
        {sentTo === null ? (
          <SubmitButton className="w-full" isLoading={email.isPending} data-testid="line-complete-send-code">
            ส่งรหัสยืนยัน
          </SubmitButton>
        ) : (
          <Button
            type="button"
            variant="link"
            className="self-start"
            onClick={() => setSentTo(null)}
            disabled={email.isPending || code.isPending}
            data-testid="line-complete-change-email"
          >
            เปลี่ยนอีเมล
          </Button>
        )}
      </form>

      {sentTo !== null && (
        <form className="flex flex-col gap-4" {...code.formProps} data-testid="line-complete-code-form">
          <input type="hidden" name="country_code" value={countryCode} />
          {returnTo && <input type="hidden" name={RETURN_TO_PARAM} value={returnTo} />}
          {codeSent && (
            <p className="text-sm leading-6 text-foreground" data-testid="line-complete-code-sent">
              เราส่งรหัสยืนยัน 6 หลักไปที่ <strong>{codeSent}</strong> แล้ว รหัสมีอายุ 15 นาที
            </p>
          )}
          <Controller
            name="code"
            control={code.form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={codeId}>
                  {LINE_COMPLETE_LABELS.code}
                  <RequiredMark />
                </FieldLabel>
                {/* กฎ 16: ช่องเดียวแบบตัวเลข — browser/คีย์บอร์ดมือถือเติมรหัสจากอีเมล/SMS ได้ (one-time-code) */}
                <Input
                  {...field}
                  // qa #817: เหลือแต่ตัวเลข — วาง "123 456"/"123-456" ได้ (preventDefault ก่อน maxLength ตัดค่า)
                  onChange={(e) => field.onChange(toOtpDigits(e.target.value))}
                  onPaste={(e) => {
                    e.preventDefault()
                    field.onChange(toOtpDigits(e.clipboardData.getData("text")))
                  }}
                  id={codeId}
                  type="text"
                  inputMode="numeric"
                  maxLength={LINE_CODE_LENGTH}
                  autoComplete="one-time-code"
                  pattern={LINE_CODE_PATTERN}
                  title={LINE_CODE_TITLE}
                  required
                  aria-invalid={fieldState.invalid || undefined}
                  aria-describedby={fieldState.invalid ? `${codeId}-error` : `${codeId}-hint`}
                  data-testid="line-complete-code-input"
                />
                {fieldState.invalid ? (
                  <FieldError id={`${codeId}-error`} data-testid="line-complete-code-input-error" errors={[fieldState.error]} />
                ) : (
                  <FieldDescription id={`${codeId}-hint`}>ไม่ได้รับรหัส? ตรวจสอบโฟลเดอร์จดหมายขยะ หรือกดขอรหัสใหม่</FieldDescription>
                )}
              </Field>
            )}
          />
          <ErrorMessage
            error={code.state?.state === "error" ? code.state.error : null}
            data-testid="line-complete-submit-error"
          />
          <SubmitButton className="w-full" isLoading={code.isPending} disabled={email.isPending} data-testid="line-complete-submit">
            {copy.submit}
          </SubmitButton>
          <Button
            type="submit"
            form={emailFormId}
            variant="outline"
            className="w-full"
            isLoading={email.isPending}
            disabled={code.isPending}
            data-testid="line-complete-resend"
          >
            ขอรหัสใหม่
          </Button>
        </form>
      )}
    </div>
  )
}

export default LineCompleteForm
