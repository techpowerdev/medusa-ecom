"use client"

import { type ComponentProps, useId } from "react"
import { Controller, useFormContext } from "react-hook-form"

import { Button } from "@/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { PAYEE_LABELS } from "@lib/forms/payee-profile"
import RequiredMark from "@modules/common/components/required-mark"

import { PayeeAddressFields } from "./payee-address-fields"
import { PayeeBankFields, type PayeeBankOption } from "./payee-bank-fields"
import { PayeeDocumentFields } from "./payee-document-fields"

// KYC-6b1 (spec 13 UI "หน้าสมัคร" + "สมัครด้วย LINE", กฎ 1–6, 15, 16): ส่วนข้อมูลผู้รับเงินของฟอร์มสมัคร แบ่ง Card ตามต้นแบบ —
// ประเภทบัญชี · ข้อมูลส่วนตัว (ตามบัตร) · ที่อยู่ + attribution · ข้อมูลติดต่อ · บัญชีธนาคาร · เอกสาร · ยอมรับข้อตกลง
// ลูกของฟอร์มที่ถือ useActionForm (useFormContext) — หน้าสมัคร (register-form) และสมัครด้วย LINE (line-register-form) ใช้ร่วม
// (ย้ายจาก register-form ของ KYC-6b เมื่อมีผู้ใช้ 2 ฟอร์ม); ชื่อ/นามสกุลไม่มีค่าเริ่มต้นจากที่ใด (กฎ 2 — ชื่อตามบัตร ไม่ใช่ชื่อ LINE)
// KYC-6c1: หน้าโปรไฟล์ใช้ชุดเดียวกัน (`affiliate-payee-form`) — ไม่มีช่องไฟล์ (`documents={false}` — อัปแยกฟอร์มละไฟล์), ข้อตกลงแสดงเมื่อต้องยอมรับ
// (`terms`), และ `saved` = profile เดิม: เลขผู้เสียภาษี/เลขบัญชีเว้นว่างได้ (= คงเดิม — portal ไม่มีเลขเต็ม: กฎ 13) พร้อมบอก 4 ตัวท้าย

type Props = {
  countryCode: string
  banks: PayeeBankOption[]
  /** ช่องไฟล์เอกสาร (หน้าสมัคร/LINE) — หน้าโปรไฟล์ไม่มี */
  documents?: boolean
  /** checkbox ยอมรับข้อตกลง — หน้าโปรไฟล์แสดงเมื่อยังไม่มี profile หรือ version เปลี่ยน */
  terms?: boolean
  /** profile เดิม (หน้าโปรไฟล์): 4 ตัวท้ายของค่าที่บันทึกไว้ */
  saved?: { tax_id_last4: string | null; account_last4: string | null }
}

/** "บันทึกไว้แล้ว ลงท้าย 1234 — เว้นว่างไว้หากไม่ต้องการเปลี่ยน" */
export const savedHint = (last4: string | null) =>
  `บันทึกไว้แล้ว${last4 ? ` ลงท้าย ${last4}` : ""} — เว้นว่างไว้หากไม่ต้องการเปลี่ยน`

type PayeeRegisterFormValues = {
  account_type: string
  first_name: string
  last_name: string
  tax_id: string
  phone: string
  contact_email: string
  terms: boolean
}

export function PayeeRegisterSections({ countryCode, banks, documents = true, terms = true, saved }: Props) {
  const id = useId()
  const { control } = useFormContext<PayeeRegisterFormValues>()

  /** ช่องข้อความหนึ่งช่อง (Controller → Field → FieldLabel + RequiredMark → Input → FieldError ตามคู่มือ RHF ของ shadcn — ไม่ export: กฎ 104c) */
  const textField = (
    name: "first_name" | "last_name" | "tax_id" | "contact_email",
    label: string,
    testid: string,
    input: ComponentProps<typeof Input> = {},
    /** profile เดิม: ช่องไม่บังคับ (เว้นว่าง = คงเดิม) + คำอธิบาย */
    keepHint?: string
  ) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor={`${id}-${name}`} data-testid={`${testid}-label`}>
            {label}
            {!keepHint && <RequiredMark />}
          </FieldLabel>
          <Input
            {...field}
            aria-invalid={fieldState.invalid || undefined}
            aria-describedby={fieldState.invalid ? `${id}-${name}-error` : undefined}
            {...input}
            id={`${id}-${name}`}
            required={!keepHint}
            data-testid={testid}
          />
          {keepHint && <FieldDescription data-testid={`${testid}-saved`}>{keepHint}</FieldDescription>}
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
    <>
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
          {textField(
            "tax_id",
            PAYEE_LABELS.tax_id,
            "affiliate-payee-tax-id",
            { inputMode: "numeric", autoComplete: "off" },
            saved ? savedHint(saved.tax_id_last4) : undefined
          )}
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
                    aria-invalid={fieldState.invalid || undefined}
                    aria-describedby={fieldState.invalid ? `${id}-phone-error` : undefined}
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
          {/* Q-KYC-10 = ข: ไม่เติมอีเมลบัญชี (ค่าเริ่มต้นว่าง) */}
          {textField("contact_email", PAYEE_LABELS.contact_email, "affiliate-payee-email", { type: "email", autoComplete: "off" })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>บัญชีธนาคาร</CardTitle>
        </CardHeader>
        <CardContent>
          <PayeeBankFields banks={banks} accountNumberHint={saved ? savedHint(saved.account_last4) : undefined} />
        </CardContent>
      </Card>

      {documents && (
        <Card>
          <CardHeader>
            <CardTitle>เอกสารยืนยันตัวตน</CardTitle>
          </CardHeader>
          <CardContent>
            <PayeeDocumentFields />
          </CardContent>
        </Card>
      )}

      {terms && (
        <Controller
          name="terms"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <Field orientation="horizontal">
                <Checkbox
                  aria-invalid={fieldState.invalid || undefined}
                  aria-describedby={fieldState.invalid ? `${id}-terms-error` : undefined}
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
      )}
    </>
  )
}
