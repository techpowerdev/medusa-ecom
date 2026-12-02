import RequiredMark from "@modules/common/components/required-mark"
import { useId } from "react"
import { Controller, type FieldPath, useFormContext } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { ADDRESS_LABELS } from "@lib/forms/address"
import { type CheckoutAddressValues, EMAIL_LABEL, EMAIL_TITLE } from "@lib/forms/checkout-address"
import { ADDRESS_COUNTRY_CODE } from "@lib/util/address-required"

type AddressFieldProps = {
  name: FieldPath<CheckoutAddressValues>
  label: string
  "data-testid": string
  required?: boolean
  autoComplete: string
  placeholder?: string
  type?: "email"
  title?: string
  className?: string
}

// SFUI-26f (spec 09 กฎ 99; ADR-043 D2 ก): ช่องตามคู่มือ React Hook Form ของ shadcn — Controller → Field → FieldLabel → Input → FieldError
// local ของไฟล์นี้ (ไม่ export — กฎ 104c); className = layout ใน grid ที่ Field (กฎ 28)
function AddressField({ name, label, required, className, "data-testid": testId, ...options }: AddressFieldProps) {
  const { control } = useFormContext<CheckoutAddressValues>()
  const id = `${useId()}-${name}`
  const errorId = `${id}-error`
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field className={className} data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor={id} data-testid={`${testId}-label`}>
            {label}
            {required && <RequiredMark />}
          </FieldLabel>
          <Input
            {...field}
            {...options}
            value={typeof field.value === "string" ? field.value : ""}
            id={id}
            required={required}
            aria-invalid={fieldState.invalid || undefined}
            aria-describedby={fieldState.invalid ? errorId : undefined}
            data-testid={testId}
          />
          {fieldState.invalid && (
            <FieldError id={errorId} data-testid={`${testId}-error`}>
              {fieldState.error?.message}
            </FieldError>
          )}
        </Field>
      )}
    />
  )
}

/**
 * SFUI-26f (spec 09 กฎ 99, 102a): ช่อง `billing_address.*` ในฟอร์มของ `Addresses` (useActionForm + FormProvider)
 * `withEmail` = ฟอร์ม digital-only (EV-7c) — ช่องอีเมล `billing-email-input` ต่อท้าย (ตำแหน่ง/DOM เดิมของ Addresses)
 */
const BillingAddress = ({ withEmail = false }: { withEmail?: boolean }) => (
  <>
    {/* SFUI-18b (spec 09 กฎ 53–54): ลำดับแบบที่อยู่ไทย; < 768px แถวละช่อง, ≥ md คู่ ชื่อ–นามสกุล, ตำบล/แขวง–เขต/อำเภอ, จังหวัด–รหัสไปรษณีย์ (ช่องอื่นเต็มแถว) */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <AddressField name="billing_address.first_name" label={ADDRESS_LABELS.first_name} autoComplete="given-name" required data-testid="billing-first-name-input" />
      <AddressField name="billing_address.last_name" label={ADDRESS_LABELS.last_name} autoComplete="family-name" required data-testid="billing-last-name-input" />
      <AddressField name="billing_address.company" label={ADDRESS_LABELS.company} autoComplete="organization" className="md:col-span-2" data-testid="billing-company-input" />
      <AddressField
        name="billing_address.address_1"
        label={ADDRESS_LABELS.address_1}
        autoComplete="address-line1"
        placeholder="เช่น 99/1 หมู่ 2 ซ.สุขุมวิท 3 ถ.สุขุมวิท"
        required
        className="md:col-span-2"
        data-testid="billing-address-input"
      />
      <AddressField name="billing_address.address_2" label={ADDRESS_LABELS.address_2} autoComplete="address-level3" required data-testid="billing-address-2-input" />
      <AddressField name="billing_address.city" label={ADDRESS_LABELS.city} autoComplete="address-level2" required data-testid="billing-city-input" />
      <AddressField name="billing_address.province" label={ADDRESS_LABELS.province} autoComplete="address-level1" required data-testid="billing-province-input" />
      <AddressField
        name="billing_address.postal_code"
        label={ADDRESS_LABELS.postal_code}
        autoComplete="postal-code"
        placeholder="เช่น 10110"
        required
        data-testid="billing-postal-input"
      />
      {/* SFUI-20b (spec 09 กฎ 70 — ADR-034 D5): ไม่ render ช่องประเทศ ส่งค่าคงที่ */}
      <input type="hidden" name="billing_address.country_code" value={ADDRESS_COUNTRY_CODE} />
      <AddressField
        name="billing_address.phone"
        label={ADDRESS_LABELS.phone}
        autoComplete="tel"
        placeholder="เช่น 0812345678"
        className="md:col-span-2"
        data-testid="billing-phone-input"
      />
    </div>
    {withEmail && (
      // SFUI-12b (spec 09 กฎ 37b): อีเมลไม่มีคู่ — < 768px เต็มแถว, ≥ md ครึ่งแถวตามเดิม
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <AddressField
          name="email"
          label={EMAIL_LABEL}
          type="email"
          title={EMAIL_TITLE}
          autoComplete="email"
          required
          data-testid="billing-email-input"
        />
      </div>
    )}
  </>
)

export default BillingAddress
