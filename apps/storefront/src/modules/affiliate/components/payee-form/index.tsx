"use client"

import { useEffect, useMemo } from "react"
import { FormProvider } from "react-hook-form"

import { type PayeeFormState, saveAffiliatePayee } from "@lib/data/affiliate-portal"
import { EMPTY_PAYEE_ADDRESS } from "@lib/forms/payee-address"
import { EMPTY_PAYEE_BANK, type PayeeProfileFormValues, payeeProfileSchema, toLocalThaiPhone } from "@lib/forms/payee-profile"
import { useActionForm } from "@lib/hooks/use-action-form"
import { payeeProfileCurrentOf, type PortalPayeeResponse } from "@lib/util/affiliate-payee"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"

import { type PayeeBankOption, PayeeRegisterSections, usePreloadThaiAddressOnIdle } from "../payee-fields"

// KYC-6c1 (spec 13 UI "หน้าโปรไฟล์", กฎ 2, 5, 13, 16, 20): ฟอร์มแก้ข้อมูลผู้รับเงิน `affiliate-payee-form` — ช่องชุดเดียวกับหน้าสมัคร
// (PayeeRegisterSections) ไม่มีบัญชีเข้าใช้งานและไม่มีช่องไฟล์ (เอกสารอัปแยก — payee-documents); RHF + zod/mini schema เดียวกับ server action
// (`payeeProfileSchema(current)`) · ค่าเริ่มต้น = profile ปัจจุบัน ยกเว้นเลขผู้เสียภาษี/เลขบัญชี (portal ไม่มีเลขเต็ม — เว้นว่าง = คงเดิม)
// · ต้องมี JS (Combobox ที่อยู่/Select ธนาคาร — คำตัดสินข้อ 21) จึงไม่ progressive (`method="post"`) · ปุ่มกันกดซ้ำ (useActionForm)
// · ทุกการบันทึกที่มีการเปลี่ยน → backend ตั้งกลับเป็นรอตรวจ (กฎ 20); ไม่เปลี่ยนอะไร → server action ไม่ส่ง

type Props = { countryCode: string; banks: PayeeBankOption[]; response: PortalPayeeResponse }

const defaultsOf = ({ payee, terms_current_version }: PortalPayeeResponse): PayeeProfileFormValues => ({
  account_type: "individual",
  first_name: payee?.first_name ?? "",
  last_name: payee?.last_name ?? "",
  tax_id: "",
  // KYC-6c2 (qa #928 D1): ค่าที่เก็บ +66… แสดงเป็น 0… — schema normalize กลับเป็นค่าเดิมจึงไม่นับว่าเปลี่ยน
  phone: payee ? toLocalThaiPhone(payee.phone) : "",
  contact_email: payee?.contact_email ?? "",
  address: payee ? { ...payee.address, manual: payee.address.manual === true } : EMPTY_PAYEE_ADDRESS,
  bank: payee ? { bank_code: payee.bank.bank_code, account_number: "", account_name: payee.bank.account_name } : EMPTY_PAYEE_BANK,
  terms: false,
  accept_terms_version: terms_current_version,
})

export default function PayeeForm({ countryCode, banks, response }: Props) {
  usePreloadThaiAddressOnIdle()
  const current = useMemo(() => payeeProfileCurrentOf(response), [response])
  const schema = useMemo(() => payeeProfileSchema(current), [current])
  const save = useActionForm({
    schema,
    action: saveAffiliatePayee,
    initialState: null as PayeeFormState,
    defaultValues: defaultsOf(response),
  })
  const { payee } = response

  // บันทึกสำเร็จ → ล้างเลขผู้เสียภาษี/เลขบัญชีที่พิมพ์ (กลับเป็น "เว้นว่าง = คงเดิม" ตาม 4 ตัวท้ายใหม่) กันส่งซ้ำแล้วรีเซ็ตการตรวจโดยไม่ตั้งใจ
  const { setValue } = save.form
  useEffect(() => {
    if (!save.state?.saved) return
    setValue("tax_id", "")
    setValue("bank.account_number", "")
    setValue("terms", false)
  }, [save.state, setValue])

  return (
    <FormProvider {...save.form}>
      <form {...save.formProps} className="flex flex-col gap-6" data-testid="affiliate-payee-form">
        <input type="hidden" name="accept_terms_version" value={response.terms_current_version} />
        <PayeeRegisterSections
          countryCode={countryCode}
          banks={banks}
          documents={false}
          terms={!current || current.terms_outdated}
          saved={payee ? { tax_id_last4: payee.tax_id_last4, account_last4: payee.bank.account_last4 } : undefined}
        />
        <ErrorMessage error={save.state?.error} data-testid="affiliate-payee-error" />
        {save.state?.saved && (
          <p className="text-sm" role="status" data-testid="affiliate-payee-saved">
            บันทึกข้อมูลผู้รับเงินแล้ว รอแอดมินตรวจ
          </p>
        )}
        <SubmitButton className="self-start" isLoading={save.isPending} data-testid="affiliate-payee-submit">
          บันทึกข้อมูลผู้รับเงิน
        </SubmitButton>
      </form>
    </FormProvider>
  )
}
