import { HttpTypes } from "@medusajs/types"
import RequiredMark from "@modules/common/components/required-mark"
import { useCallback, useEffect, useId, useMemo, useRef } from "react"
import { Controller, type FieldPath, useFormContext, useWatch } from "react-hook-form"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { ADDRESS_LABELS, type AddressFormValues } from "@lib/forms/address"
import { addressValues, type CheckoutAddressValues, EMAIL_LABEL, EMAIL_TITLE } from "@lib/forms/checkout-address"
import { ADDRESS_COUNTRY_CODE } from "@lib/util/address-required"
import AddressSelect from "../address-select"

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
 * SFUI-26f (spec 09 กฎ 99, 102a, 103; ADR-043): ช่องของ `shipping_address.*`, `same_as_billing`, `email` ใน Controller ของฟอร์มใน `Addresses`
 * ค่าเริ่มต้นมาจาก defaultValues ของ `Addresses`; เลือกที่อยู่ที่บันทึกไว้/ที่อยู่ใน cart เปลี่ยน → setValue (ตรวจซ้ำหลัง submit — กฎ 100b)
 */
const ShippingAddress = ({
  customer,
  cart,
}: {
  customer: HttpTypes.StoreCustomer | null
  cart: HttpTypes.StoreCart | null
}) => {
  const formId = useId()
  const { control, setValue, formState } = useFormContext<CheckoutAddressValues>()
  const isSubmitted = formState.isSubmitted
  const shippingValues = useWatch({ control, name: "shipping_address" })

  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  // check if customer has saved addresses that are in the current region
  const addressesInRegion = useMemo(
    () =>
      customer?.addresses.filter(
        (a) => a.country_code && countriesInRegion?.includes(a.country_code)
      ),
    [customer?.addresses, countriesInRegion]
  )

  const fillAddress = useCallback(
    (address: AddressFormValues) => {
      for (const [key, value] of Object.entries(address)) {
        setValue(`shipping_address.${key as keyof AddressFormValues}`, value, { shouldValidate: isSubmitted })
      }
    },
    [setValue, isSubmitted]
  )

  // CORE-4j (กฎข้อ 73b) / CORE-52 (กฎข้อ 110e): sync จาก cart เฉพาะเมื่อที่อยู่/อีเมลที่บันทึกใน cart เปลี่ยน — cart refresh จากการใส่โค้ดส่วนลด
  // (object ใหม่ ค่าเดิม) ต้องไม่ทับค่าที่ผู้ใช้พิมพ์ค้างไว้; ค่าตอน mount มาจาก defaultValues
  const savedKey = JSON.stringify({
    address: cart?.shipping_address ? addressValues(cart.shipping_address) : null,
    email: cart?.email || customer?.email || "",
  })
  const lastSavedKey = useRef(savedKey)
  useEffect(() => {
    if (lastSavedKey.current === savedKey) return
    lastSavedKey.current = savedKey
    const saved = JSON.parse(savedKey) as { address: AddressFormValues | null; email: string }
    if (saved.address) fillAddress(saved.address)
    if (saved.email) setValue("email", saved.email, { shouldValidate: isSubmitted })
  }, [savedKey, fillAddress, setValue, isSubmitted])

  return (
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        // SFUI-24b (spec 09 กฎ 86): ไม่มีกล่องพื้น/padding — ข้อความและ AddressSelect ชิดแนวซ้ายเดียวกับช่องฟอร์ม
        <div
          className="mb-6 flex flex-col gap-y-4"
          data-testid="saved-address-greeting"
        >
          <p className="text-xs leading-5 font-normal">
            {`สวัสดีคุณ ${customer.first_name} ต้องการใช้ที่อยู่ที่บันทึกไว้หรือไม่?`}
          </p>
          <AddressSelect
            addresses={customer.addresses}
            addressInput={{ ...shippingValues, country_code: ADDRESS_COUNTRY_CODE } as HttpTypes.StoreCartAddress}
            onSelect={(address) => address && fillAddress(addressValues(address))}
          />
        </div>
      )}
      {/* SFUI-18b (spec 09 กฎ 53–54): ลำดับแบบที่อยู่ไทย; < 768px แถวละช่อง, ≥ md คู่ ชื่อ–นามสกุล, ตำบล/แขวง–เขต/อำเภอ, จังหวัด–รหัสไปรษณีย์ (ช่องอื่นเต็มแถว) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AddressField name="shipping_address.first_name" label={ADDRESS_LABELS.first_name} required autoComplete="given-name" data-testid="shipping-first-name-input" />
        <AddressField name="shipping_address.last_name" label={ADDRESS_LABELS.last_name} required autoComplete="family-name" data-testid="shipping-last-name-input" />
        <AddressField name="shipping_address.company" label={ADDRESS_LABELS.company} autoComplete="organization" className="md:col-span-2" data-testid="shipping-company-input" />
        <AddressField name="shipping_address.address_1" label={ADDRESS_LABELS.address_1} required autoComplete="address-line1" placeholder="เช่น 99/1 หมู่ 2 ซ.สุขุมวิท 3 ถ.สุขุมวิท" className="md:col-span-2" data-testid="shipping-address-input" />
        <AddressField name="shipping_address.address_2" label={ADDRESS_LABELS.address_2} required autoComplete="address-level3" data-testid="shipping-address-2-input" />
        <AddressField name="shipping_address.city" label={ADDRESS_LABELS.city} required autoComplete="address-level2" data-testid="shipping-city-input" />
        <AddressField name="shipping_address.province" label={ADDRESS_LABELS.province} required autoComplete="address-level1" data-testid="shipping-province-input" />
        <AddressField name="shipping_address.postal_code" label={ADDRESS_LABELS.postal_code} required autoComplete="postal-code" placeholder="เช่น 10110" data-testid="shipping-postal-code-input" />
        {/* SFUI-20b (spec 09 กฎ 70 — ADR-034 D5): เปิดขายเฉพาะไทย → ไม่ render ช่องประเทศ ส่งค่าคงที่ */}
        <input type="hidden" name="shipping_address.country_code" value={ADDRESS_COUNTRY_CODE} />
      </div>
      <div className="my-8">
        {/* SFUI-26f (spec 09 กฎ 103): Field แนวนอน → Checkbox (Controller: checked/onCheckedChange) → FieldLabel ตามตัวอย่าง docs
            Radix ส่ง `same_as_billing=on` เมื่อติ๊ก / ไม่มี key เมื่อไม่ติ๊ก; ไม่มี form reset (กฎ 100e) จึงไม่ต้องกันด้วย onClick + defaultChecked */}
        <Controller
          name="same_as_billing"
          control={control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox
                id={`${formId}-same_as_billing`}
                name={field.name}
                checked={field.value === true}
                onCheckedChange={(next) => field.onChange(next === true)}
                onBlur={field.onBlur}
                ref={field.ref}
                data-testid="billing-address-checkbox"
              />
              <FieldLabel htmlFor={`${formId}-same_as_billing`} data-testid="billing-address-checkbox-label">
                ใช้ที่อยู่จัดส่งเป็นที่อยู่สำหรับออกใบเสร็จ
              </FieldLabel>
            </Field>
          )}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <AddressField name="email" label={EMAIL_LABEL} required type="email" title={EMAIL_TITLE} autoComplete="email" data-testid="shipping-email-input" />
        <AddressField name="shipping_address.phone" label={ADDRESS_LABELS.phone} autoComplete="tel" placeholder="เช่น 0812345678" data-testid="shipping-phone-input" />
      </div>
    </>
  )
}

export default ShippingAddress
