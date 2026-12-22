import { login } from "@lib/data/customer"
import { AUTH_LABELS, LOGIN_EMAIL_TITLE, loginSchema } from "@lib/forms/auth"
import { useActionForm } from "@lib/hooks/use-action-form"
import { useScrollTopOnAuthSwap } from "@lib/hooks/use-scroll-top-on-auth-swap"
import { INVALID_CREDENTIALS_MESSAGE } from "@lib/util/error-message"
import { LOGIN_NOTICE_PARAM, PAYMENT_RECEIVED } from "@lib/util/login-notice"
import { LOGIN_VIEW, loginViewHref } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import PendingAddToCartFields from "@modules/account/components/pending-add-to-cart-fields"
import LineLoginButton from "@modules/line/components/line-login-button"
import { LINE_ERROR_PARAM, LINE_LOGIN_MESSAGES, readLineLoginError } from "@lib/util/line-login-messages"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"
import { useId } from "react"
import { Controller } from "react-hook-form"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
  // CORE-79 (กฎข้อ 137): อีเมลที่กรอกในฟอร์มสมัคร (มาจากลิงก์ register-login-link)
  defaultEmail?: string
  // CORE-95 (กฎข้อ 151c): notice ที่ผ่าน allow-list แล้ว → ส่งต่อให้ server action เลือกปลายทาง (ค่าคงที่) หลัง login
  notice?: typeof PAYMENT_RECEIVED | null
}

const Login = ({ setCurrentView, defaultEmail, notice }: Props) => {
  const { countryCode } = useParams() as { countryCode: string }
  const searchParams = useSearchParams()
  const emailId = useId()
  const passwordId = useId()
  // LINE-6b (spec 11 กฎ 14): ผลการสมัครด้วย LINE ที่ส่งมาหน้านี้ — allow-list (ค่าที่ไม่รู้จักไม่แสดง)
  const lineError = readLineLoginError(searchParams.get(LINE_ERROR_PARAM))
  // SFUI-26b (spec 09 กฎ 94, 99–101; ADR-043): RHF + zod ผ่าน useActionForm — error ที่ระบุช่องได้อยู่ใต้ช่อง, ส่งได้แบบไม่มี JS (progressive)
  // CORE-4f (กฎข้อ 62): ล้มแล้วคงอีเมลเดิม — มี JS ฟอร์มไม่ถูก reset (กฎ 100e); ไม่มี JS ใช้อีเมลจาก state เป็นค่าเริ่มต้น
  // CORE-4h (กฎข้อ 69c): กันกดซ้ำอยู่ใน useActionForm (กฎ 100d)
  const {
    form,
    state: message,
    isPending,
    formProps,
  } = useActionForm({
    schema: loginSchema,
    action: login,
    initialState: null,
    defaultValues: (state) => ({
      email: state?.state === "error" || state?.state === "invalid" ? (state.email ?? "") : (defaultEmail ?? ""),
      password: "",
    }),
    progressive: true,
  })
  // CORE-N5 (กฎข้อ 186): login สำเร็จแบบไม่ redirect (ไม่มี notice/add_variant/return_to) layout สลับเป็น dashboard โดยไม่ navigate
  // → dashboard เริ่มบนสุดตั้งแต่ frame แรก; login ล้ม/ต้องยืนยันอีเมล ฟอร์มยังอยู่ = ไม่ scroll
  useScrollTopOnAuthSwap(isPending)

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="login-page"
    >
      <h1 className="text-3xl font-semibold tracking-tight mb-6">ยินดีต้อนรับกลับมา</h1>
      <p className="text-center text-sm leading-6 font-normal text-foreground mb-8">
        เข้าสู่ระบบเพื่อรับประสบการณ์การช้อปปิ้งที่ดียิ่งขึ้น
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-6 text-center text-sm leading-6 font-normal text-foreground bg-muted border border-border rounded-rounded p-4"
          data-testid="login-verification-message"
        >
          เราได้ส่งลิงก์ยืนยันไปที่ <strong>{message.email}</strong> แล้ว
          กรุณายืนยันอีเมล จากนั้นเข้าสู่ระบบ
        </div>
      )}
      {lineError && (
        <div className="w-full mb-6" data-testid="line-login-error-wrapper" data-reason={lineError}>
          <ErrorMessage error={LINE_LOGIN_MESSAGES[lineError]} data-testid="line-login-error" />
        </div>
      )}
      <form className="w-full" {...formProps}>
        <PendingAddToCartFields />
        {notice && (
          <>
            <input type="hidden" name={LOGIN_NOTICE_PARAM} value={notice} />
            <input type="hidden" name="country_code" value={countryCode} />
          </>
        )}
        <div className="flex flex-col w-full gap-4">
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={emailId} data-testid="email-input-label">
                  {AUTH_LABELS.email}
                  <RequiredMark />
                </FieldLabel>
                <Input
                  {...field}
                  id={emailId}
                  type="email"
                  title={LOGIN_EMAIL_TITLE}
                  autoComplete="email"
                  required
                  aria-invalid={fieldState.invalid || undefined}
                  aria-describedby={fieldState.invalid ? `${emailId}-error` : undefined}
                  data-testid="email-input"
                />
                {fieldState.invalid && (
                  <FieldError id={`${emailId}-error`} data-testid="email-input-error" errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={passwordId} data-testid="password-input-label">
                  {AUTH_LABELS.password}
                  <RequiredMark />
                </FieldLabel>
                <PasswordInput
                  {...field}
                  id={passwordId}
                  autoComplete="current-password"
                  required
                  aria-invalid={fieldState.invalid || undefined}
                  aria-describedby={fieldState.invalid ? `${passwordId}-error` : undefined}
                  data-testid="password-input"
                />
                {fieldState.invalid && (
                  <FieldError id={`${passwordId}-error`} data-testid="password-input-error" errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </div>
        <ErrorMessage
          error={
            message?.state !== "error"
              ? null
              : // CORE-4h (กฎข้อ 69a): ตัดสินจาก reason ไม่เทียบข้อความ
                message.reason === "invalid_credentials"
                ? INVALID_CREDENTIALS_MESSAGE
                : message.error
          }
          data-testid="login-error-message"
        />
        <SubmitButton data-testid="sign-in-button" className="w-full mt-6" isLoading={isPending}>
          เข้าสู่ระบบ
        </SubmitButton>
      </form>
      {/* LINE-6a (spec 11 กฎ 17): ปุ่ม LINE ไปหน้า LINE พร้อม return_to ที่ปลอดภัย; เว้นระยะรอบปุ่มตาม isolation zone ของ guideline */}
      <div className="w-full mt-6 empty:hidden">
        <LineLoginButton countryCode={countryCode} returnTo={searchParams.get(RETURN_TO_PARAM)} />
      </div>
      {/* SFUI-23 (spec 09 กฎ 85): ประโยค text-sm เท่าปุ่ม ไม่มี "." — ระยะเว้นคือ padding ซ้ายของปุ่ม */}
      <div className="mt-6 flex flex-wrap items-center justify-center text-sm text-foreground">
        <span>ยังไม่เป็นสมาชิก?</span>
        <Button asChild variant="link">
          <Link
            href={loginViewHref(countryCode, searchParams, LOGIN_VIEW.REGISTER)}
            onClick={(e) => {
              e.preventDefault()
              setCurrentView(LOGIN_VIEW.REGISTER)
            }}
          // CORE-90 (กฎข้อ 146a): testid ไม่ซ้ำกับ submit ของฟอร์มสมัคร; SFUI-19b (spec 09 กฎ 63b): Button link size default 36px
            // SFUI-26b (spec 09 กฎ 101): ลิงก์ ?view= ใช้ได้เมื่อไม่มี JS; มี JS สลับในหน้าเดิม (URL ไม่เปลี่ยน)
            data-testid="login-to-register-button"
          >
            สมัครสมาชิก
          </Link>
        </Button>
      </div>
    </div>
  )
}

export default Login
