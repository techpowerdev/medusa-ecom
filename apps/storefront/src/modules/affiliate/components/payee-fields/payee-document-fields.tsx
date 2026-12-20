"use client"

import { useId } from "react"
import { Controller, type ControllerFieldState, useFormContext } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PAYEE_DOCUMENT_ACCEPT, PAYEE_LABELS, type PayeeDocumentsInput } from "@lib/forms/payee-profile"
import RequiredMark from "@modules/common/components/required-mark"

// KYC-6b (spec 13 กฎ 6; ADR-052 D2, D5): ช่องเลือกเอกสาร (รูปบัตรประชาชนด้านหน้า + รูปหน้าสมุดบัญชี) ของฟอร์มสมัคร/สมัครด้วย LINE —
// ลูกของฟอร์มที่ถือ useActionForm (useFormContext); ตรวจชนิด/ขนาดฝั่ง client — ช่องไฟล์**ไม่มี `name`** จึงไม่อยู่ใน FormData ของการสมัคร
// (KYC-6c1: หลังสมัครสำเร็จฟอร์มอัปทีละไฟล์ผ่าน server action — `useRegisterDocumentsUpload`); หน้าโปรไฟล์ใช้ฟอร์มละไฟล์ (`payee-documents`)

type PayeeDocumentFormValues = { documents: PayeeDocumentsInput }

const DOCUMENTS = [
  {
    key: "id_card",
    testid: "affiliate-payee-id-card",
    // PDPA (ADR-052 D5): ขอเฉพาะด้านหน้า + แนะนำปิดทับช่องศาสนา
    hint: "อัปโหลดเฉพาะด้านหน้าบัตร ถ่ายให้เห็นข้อมูลชัดเจน และปิดทับช่องศาสนาก่อนถ่าย",
  },
  { key: "bank_book", testid: "affiliate-payee-bank-book", hint: null },
] as const

const ariaOf = (fieldState: ControllerFieldState, errorId: string) => ({
  "aria-invalid": fieldState.invalid || undefined,
  "aria-describedby": fieldState.invalid ? errorId : undefined,
})

export function PayeeDocumentFields() {
  const id = useId()
  const { control } = useFormContext<PayeeDocumentFormValues>()

  return (
    <div className="flex flex-col gap-4">
      {DOCUMENTS.map(({ key, testid, hint }) => (
        <Controller
          key={key}
          name={`documents.${key}`}
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-${key}`}>
                {PAYEE_LABELS[key]}
                <RequiredMark />
              </FieldLabel>
              <Input
                {...ariaOf(fieldState, `${id}-${key}-error`)}
                ref={field.ref}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.files?.[0] ?? null)}
                id={`${id}-${key}`}
                type="file"
                accept={PAYEE_DOCUMENT_ACCEPT}
                required
                data-testid={`${testid}-file`}
              />
              <FieldDescription data-testid={`${testid}-status`}>
                {/* review #922 nit 5 + KYC-6c1: อัปโหลดจริงหลังกดสมัคร (ทีละไฟล์) — สถานะบอกตามจริง */}
                {field.value ? "เลือกไฟล์แล้ว จะอัปโหลดหลังกดสมัคร" : "ยังไม่ได้เลือกไฟล์"}
                {/* eslint-disable-next-line no-restricted-syntax -- ชื่อชนิดไฟล์/หน่วยขนาด (ศัพท์เทคนิค — ADR-014 ข้อ 4) */}
                {" "}(JPG, PNG หรือ PDF ไม่เกิน 10 MB)
              </FieldDescription>
              {hint && <FieldDescription data-testid={`${testid}-hint`}>{hint}</FieldDescription>}
              {fieldState.invalid && (
                <FieldError id={`${id}-${key}-error`} data-testid={`${testid}-file-error`}>
                  {fieldState.error?.message}
                </FieldError>
              )}
            </Field>
          )}
        />
      ))}
    </div>
  )
}
