"use client"

import { useEffect, useId, useRef } from "react"
import { Controller } from "react-hook-form"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { LOGIN_VIEW, loginViewHref } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import PendingAddToCartFields from "@modules/account/components/pending-add-to-cart-fields"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import PasswordInput from "@modules/common/components/password-input"
import RequiredMark from "@modules/common/components/required-mark"
import { signup } from "@lib/data/customer"
import { AUTH_LABELS, PASSWORD_MIN_LENGTH, type SignupValues, signupSchema } from "@lib/forms/auth"
import { useActionForm } from "@lib/hooks/use-action-form"
import { STORE_NAME } from "@lib/store-content"

// ลำดับช่องตาม DOM (= ลำดับลงทะเบียน Controller → focus ช่องแรกที่ผิด — กฎ 100a)
const FIELDS: {
  name: keyof SignupValues
  testId: string
  type?: string
  autoComplete: string
  required: boolean
  placeholder?: string
  minLength?: number
}[] = [
  { name: "first_name", testId: "first-name-input", autoComplete: "given-name", required: true },
  { name: "last_name", testId: "last-name-input", autoComplete: "family-name", required: true },
  { name: "email", testId: "email-input", type: "email", autoComplete: "email", required: true },
  { name: "phone", testId: "phone-input", type: "tel", autoComplete: "tel", required: false, placeholder: "เช่น 0812345678" },
  // SFUI-29 (spec 09 กฎ 113d): minlength = schema (กฎ 96c) — ไม่มี JS ได้ bubble native (กฎ 32f)
  { name: "password", testId: "password-input", autoComplete: "new-password", required: true, minLength: PASSWORD_MIN_LENGTH },
]

type Props = {
  setCurrentView: (view: LOGIN_VIEW, email?: string) => void
}

const Register = ({ setCurrentView }: Props) => {
  const { countryCode } = useParams() as { countryCode: string }
  const searchParams = useSearchParams()
  const idPrefix = useId()
  const emailExistsId = `${idPrefix}-email-exists`
  // SFUI-26b (spec 09 กฎ 94, 99–101; ADR-043): RHF + zod ผ่าน useActionForm — error ที่ระบุช่องได้อยู่ใต้ช่อง, ส่งได้แบบไม่มี JS (progressive)
  // CORE-4f/4h (กฎข้อ 62, 69b): สมัครล้มแล้วคงค่าที่กรอก — มี JS ฟอร์มไม่ถูก reset (กฎ 100e); ไม่มี JS ใช้ค่าจาก state เป็นค่าเริ่มต้น
  // CORE-4h (กฎข้อ 69c): กันกดซ้ำอยู่ใน useActionForm (กฎ 100d)
  const {
    form,
    state: message,
    isPending,
    formProps,
  } = useActionForm({
    schema: signupSchema,
    action: signup,
    initialState: null,
    defaultValues: (state) => {
      const failed = state?.state === "error" || state?.state === "invalid" ? state : undefined
      return {
        first_name: failed?.fields?.first_name ?? "",
        last_name: failed?.fields?.last_name ?? "",
        email: failed?.email ?? "",
        phone: failed?.fields?.phone ?? "",
        password: "",
      }
    },
    progressive: true,
  })
  // CORE-N3 (กฎข้อ 184): สมัครสำเร็จ layout สลับเป็น dashboard โดยไม่ navigate (Next ไม่ scroll ให้) — ฟอร์มถูก unmount
  // ขณะ action ยัง pending (ล้ม/ต้องยืนยันอีเมล = ฟอร์มยังอยู่) → scroll ขึ้นบนสุดครั้งเดียวตอน unmount; ไม่มี JS = โหลดหน้าใหม่อยู่แล้ว
  const pendingRef = useRef(false)
  useEffect(() => {
    pendingRef.current = isPending
  }, [isPending])
  useEffect(
    () => () => {
      if (pendingRef.current) window.scrollTo(0, 0)
    },
    []
  )
  // CORE-73 (กฎข้อ 131): อีเมลมีบัญชีแล้ว (รหัสถูกหรือผิด) → ไม่ login ให้ แสดงลิงก์ไปฟอร์มเข้าสู่ระบบแทน error ทั่วไป
  // SFUI-26b (กฎ 102c): คงกล่อง register-email-exists และผูกกับช่องอีเมล (aria-invalid + aria-describedby)
  const emailExists = message?.state === "error" && message.reason === "email_exists"

  return (
    <div
      className="max-w-sm flex flex-col items-center"
      data-testid="register-page"
    >
      <h1 className="text-3xl font-semibold tracking-tight mb-6">
        สมัครสมาชิก {STORE_NAME}
      </h1>
      <p className="text-center text-sm leading-6 font-normal text-foreground mb-4">
        สร้างบัญชีสมาชิก {STORE_NAME} เพื่อรับประสบการณ์การช้อปปิ้งที่ดียิ่งขึ้น
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-4 text-center text-sm leading-6 font-normal text-foreground bg-muted border border-border rounded-rounded p-4"
          data-testid="register-verification-message"
        >
          เราได้ส่งลิงก์ยืนยันไปที่ <strong>{message.email}</strong> แล้ว
          กรุณาตรวจสอบกล่องจดหมายเพื่อยืนยันอีเมล จากนั้นเข้าสู่ระบบ
        </div>
      )}
      <form className="w-full flex flex-col" {...formProps}>
        <PendingAddToCartFields />
        <div className="flex flex-col w-full gap-4">
          {FIELDS.map(({ name, testId, type, autoComplete, required, placeholder, minLength }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => {
                const id = `${idPrefix}-${name}`
                const errorId = `${id}-error`
                const boundToExists = name === "email" && emailExists
                const invalid = fieldState.invalid || boundToExists
                const describedBy =
                  [fieldState.invalid ? errorId : null, boundToExists ? emailExistsId : null].filter(Boolean).join(" ") ||
                  undefined
                const control = {
                  ...field,
                  id,
                  autoComplete,
                  required: required || undefined,
                  minLength,
                  "aria-invalid": invalid || undefined,
                  "aria-describedby": describedBy,
                  "data-testid": testId,
                }
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={id} data-testid={`${testId}-label`}>
                      {AUTH_LABELS[name]}
                      {required && <RequiredMark />}
                    </FieldLabel>
                    {name === "password" ? (
                      <PasswordInput {...control} />
                    ) : (
                      <Input {...control} type={type} placeholder={placeholder} />
                    )}
                    {fieldState.invalid && (
                      <FieldError id={errorId} data-testid={`${testId}-error`} errors={[fieldState.error]} />
                    )}
                  </Field>
                )
              }}
            />
          ))}
        </div>
        {emailExists ? (
          // SFUI-21d (spec 09 กฎ 74 (a)): Alert ผ่าน ErrorMessage — ลิงก์ไปเข้าสู่ระบบอยู่ใน AlertDescription
          <ErrorMessage
            id={emailExistsId}
            data-testid="register-email-exists"
            error={
              <>
            <span>{message.error}</span>{" "}
            {/* SFUI-23 (spec 09 กฎ 84): -ml-4 ให้ข้อความตรงแนวข้อความ error ด้านบน */}
            <Button
              type="button"
              variant="link"
              className="-ml-4"
              onClick={(e) => {
                // CORE-79 (กฎข้อ 137): ส่งอีเมลที่อยู่ในช่องตอนกด (ผู้ใช้อาจแก้หลังส่งฟอร์ม) ไปเติมในฟอร์ม login
                const email = e.currentTarget.form?.elements.namedItem("email")
                setCurrentView(
                  LOGIN_VIEW.SIGN_IN,
                  email instanceof HTMLInputElement ? email.value : undefined
                )
              }}
              // SFUI-19b (spec 09 กฎ 63b): Button link size default 36px (แทน ≥ 44px ของ CORE-79)
              data-testid="register-login-link"
            >
              เข้าสู่ระบบ
            </Button>
              </>
            }
          />
        ) : (
          <ErrorMessage
            error={message?.state === "error" ? message.error : null}
            data-testid="register-error"
          />
        )}
        <span className="text-center text-foreground text-xs leading-5 font-normal mt-6">
          การสร้างบัญชีกับ {STORE_NAME} ถือว่าคุณยอมรับ{" "}
          <LocalizedClientLink
            href="/privacy"
            className="underline"
            data-testid="register-privacy-link"
          >
            นโยบายความเป็นส่วนตัว
          </LocalizedClientLink>{" "}
          และ{" "}
          <LocalizedClientLink
            href="/terms"
            className="underline"
            data-testid="register-terms-link"
          >
            ข้อกำหนดการใช้งาน
          </LocalizedClientLink>
          .
        </span>
        <SubmitButton className="w-full mt-6" data-testid="register-button" isLoading={isPending}>
          สมัครสมาชิก
        </SubmitButton>
      </form>
      {/* SFUI-23 (spec 09 กฎ 85): ประโยค text-sm เท่าปุ่ม ไม่มี "." — ระยะเว้นคือ padding ซ้ายของปุ่ม */}
      <div className="mt-6 flex flex-wrap items-center justify-center text-sm text-foreground">
        <span>เป็นสมาชิกอยู่แล้ว?</span>
        <Button asChild variant="link">
          <Link
            href={loginViewHref(countryCode, searchParams, LOGIN_VIEW.SIGN_IN)}
            onClick={(e) => {
              e.preventDefault()
              setCurrentView(LOGIN_VIEW.SIGN_IN)
            }}
          // SFUI-19b (spec 09 กฎ 63b): Button link size default 36px (แทน ≥ 44px ของ CORE-90)
            // SFUI-26b (spec 09 กฎ 101): ลิงก์ ?view= ใช้ได้เมื่อไม่มี JS; มี JS สลับในหน้าเดิม (URL ไม่เปลี่ยน)
            data-testid="register-to-login-button"
          >
            เข้าสู่ระบบ
          </Link>
        </Button>
      </div>
    </div>
  )
}

export default Register
