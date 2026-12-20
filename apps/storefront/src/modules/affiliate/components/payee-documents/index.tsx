"use client"

import { useEffect, useId, useRef } from "react"
import { Controller } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { type PayeeDocumentState, uploadAffiliatePayeeDocument } from "@lib/data/affiliate-portal"
import {
  PAYEE_DOCUMENT_ACCEPT,
  PAYEE_DOCUMENT_KINDS,
  PAYEE_LABELS,
  type PayeeDocumentKind,
  payeeDocumentUploadSchema,
} from "@lib/forms/payee-profile"
import { useActionForm } from "@lib/hooks/use-action-form"
import type { PortalPayeeDocument } from "@lib/util/affiliate-payee"
import { formatDate } from "@lib/util/date"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"

// KYC-6c1 (spec 13 UI "หน้าโปรไฟล์", กฎ 6, 13, 14; ADR-052 D2, D5): ส่วนเอกสารของหน้าโปรไฟล์ — ฟอร์มละไฟล์ `<form action={serverAction}>`
// + `<input type="file" name="file">` + hidden `kind` → ทำงานได้แม้ไม่มี JavaScript (progressive — spec 09 กฎ 109); มี JS = RHF + zod/mini
// schema เดียวกับ server action (ชนิด/ขนาดตรวจก่อนส่ง — เกิน 10 MB ไม่มี request) และปุ่มกันกดซ้ำ (useActionForm)
// สถานะ = วันที่อัปโหลดเท่านั้น ไม่มีรูป/ลิงก์ (portal ไม่มี route ดาวน์โหลด — กฎ 14)

const DOCUMENTS: Record<PayeeDocumentKind, { testid: string; hint: string | null }> = {
  id_card: {
    testid: "affiliate-payee-id-card",
    // PDPA (ADR-052 D5): ขอเฉพาะด้านหน้า + แนะนำปิดทับช่องศาสนา (ข้อความเดียวกับหน้าสมัคร)
    hint: "อัปโหลดเฉพาะด้านหน้าบัตร ถ่ายให้เห็นข้อมูลชัดเจน และปิดทับช่องศาสนาก่อนถ่าย",
  },
  bank_book: { testid: "affiliate-payee-bank-book", hint: null },
}

type FormProps = { kind: PayeeDocumentKind; document: PortalPayeeDocument; enabled: boolean }

function DocumentUploadForm({ kind, document, enabled }: FormProps) {
  const id = useId()
  const { testid, hint } = DOCUMENTS[kind]
  const input = useRef<HTMLInputElement | null>(null)
  const upload = useActionForm({
    schema: payeeDocumentUploadSchema,
    action: uploadAffiliatePayeeDocument,
    initialState: null as PayeeDocumentState,
    defaultValues: { kind, file: null },
    progressive: true,
  })
  const uploaded = upload.state?.uploaded
  const uploadedAt = uploaded?.uploaded_at ?? document?.uploaded_at

  // อัปสำเร็จ (มี JS) → ล้างไฟล์ที่เลือก (สถานะใหม่มาจาก refresh ของ server action)
  const { reset } = upload.form
  useEffect(() => {
    if (!uploaded) return
    reset({ kind, file: null })
    if (input.current) input.current.value = ""
  }, [uploaded, reset, kind])

  return (
    <form {...upload.formProps} className="flex flex-col gap-3" data-testid={`${testid}-upload-form`}>
      <input type="hidden" name="kind" value={kind} />
      <Controller
        name="file"
        control={upload.form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${id}-file`}>{PAYEE_LABELS[kind]}</FieldLabel>
            <Input
              aria-invalid={fieldState.invalid || undefined}
              aria-describedby={fieldState.invalid ? `${id}-file-error` : undefined}
              ref={(el) => {
                field.ref(el)
                input.current = el
              }}
              onBlur={field.onBlur}
              onChange={(event) => field.onChange(event.target.files?.[0] ?? null)}
              id={`${id}-file`}
              name="file"
              type="file"
              accept={PAYEE_DOCUMENT_ACCEPT}
              required
              disabled={!enabled}
              data-testid={`${testid}-file`}
            />
            <FieldDescription data-testid={`${testid}-status`}>
              {uploadedAt ? `อัปโหลดแล้วเมื่อ ${formatDate(uploadedAt)}` : "ยังไม่ได้อัปโหลด"}
              {/* eslint-disable-next-line no-restricted-syntax -- ชื่อชนิดไฟล์/หน่วยขนาด (ศัพท์เทคนิค — ADR-014 ข้อ 4) */}
              {" "}(JPG, PNG หรือ PDF ไม่เกิน 10 MB)
            </FieldDescription>
            {hint && <FieldDescription data-testid={`${testid}-hint`}>{hint}</FieldDescription>}
            {fieldState.invalid && (
              <FieldError id={`${id}-file-error`} data-testid={`${testid}-file-error`}>
                {fieldState.error?.message}
              </FieldError>
            )}
          </Field>
        )}
      />
      <ErrorMessage error={upload.state?.error} data-testid={`${testid}-upload-error`} />
      <SubmitButton
        variant="outline"
        className="self-start"
        disabled={!enabled}
        isLoading={upload.isPending}
        data-testid={`${testid}-upload`}
      >
        {uploadedAt ? "อัปโหลดไฟล์ใหม่แทน" : "อัปโหลด"}
      </SubmitButton>
    </form>
  )
}

type Props = {
  documents: Record<PayeeDocumentKind, PortalPayeeDocument>
  /** false = ยังไม่มีแถว profile (backend ไม่รับเอกสารจนกรอกข้อมูลครบ — กฎ 2) */
  enabled: boolean
}

export default function PayeeDocuments({ documents, enabled }: Props) {
  return (
    <div className="flex flex-col gap-6" data-testid="affiliate-payee-documents">
      {!enabled && (
        <p className="text-sm text-muted-foreground" data-testid="affiliate-payee-documents-locked">
          บันทึกข้อมูลผู้รับเงินด้านบนก่อน แล้วจึงอัปโหลดเอกสาร
        </p>
      )}
      {PAYEE_DOCUMENT_KINDS.map((kind) => (
        <DocumentUploadForm key={kind} kind={kind} document={documents[kind]} enabled={enabled} />
      ))}
    </div>
  )
}
