"use client"
import { type SetAddressesState, setAddresses } from "@lib/data/cart"
import { type AddressFormValues } from "@lib/forms/address"
import { addressValues, checkoutAddressSchema, type CheckoutAddressValues } from "@lib/forms/checkout-address"
import { useActionForm } from "@lib/hooks/use-action-form"
import { addressLines } from "@lib/util/address-lines"
import compareAddresses from "@lib/util/compare-addresses"
import { isDigitalOnlyCart, shippingAddressNeedsConfirm } from "@lib/util/digital-checkout"
import { HttpTypes } from "@medusajs/types"
import Divider from "@modules/common/components/divider"
import EmailText from "@modules/common/components/email-text"
import { CircleCheck } from "lucide-react"
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
import { FormProvider, useWatch } from "react-hook-form"
import BillingAddress from "../billing_address"
import ErrorMessage from "../error-message"
import ShippingAddress from "../shipping-address"
import { SubmitButton } from "../submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

const INITIAL_STATE: SetAddressesState = { error: null }

// CORE-117 (spec 01 กฎข้อ 178): สถานะ same_as_billing ที่บันทึกใน cart — ใช้ทั้ง defaultValues และการ sync
// มีทั้ง shipping/billing → เทียบ 10 field (รวม phone, null = ""); ไม่มีอย่างใดอย่างหนึ่ง → true
const savedSameAsBilling = (cart: HttpTypes.StoreCart | null) =>
  cart?.shipping_address && cart?.billing_address
    ? compareAddresses(cart.shipping_address, cart.billing_address)
    : true

const Addresses = ({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const { countryCode } = useParams()
  // EV-7c (spec 02 กฎข้อ 24b): cart digital-only เก็บเฉพาะที่อยู่สำหรับใบเสร็จ/ใบกำกับภาษี (ไม่มีคำว่าจัดส่ง)
  const digitalOnly = isDigitalOnlyCart(cart)

  const isOpen = searchParams.get("step") === "address"
  // EV-30 (spec 02 กฎข้อ 46d): ที่อยู่จัดส่งยังเป็นสำเนาที่อยู่ใบเสร็จของ cart digital-only → ให้ลูกค้ายืนยัน (บันทึกแล้ว marker = false ไม่ถามซ้ำ)
  const needsConfirm = cart ? shippingAddressNeedsConfirm(cart) : false

  const handleEdit = () => {
    router.push(pathname + "?step=address")
  }

  // SFUI-26f (spec 09 กฎ 94, 99–103; ADR-043): ฟอร์มเดียว (digital-only หรือจัดส่ง) — schema เดียวกับ setAddresses, ส่งได้แบบไม่มี JS (progressive)
  // ค่าที่กรอก/checkbox คงเดิมหลัง action คืน error (ไม่มี form reset — กฎ 100e แทน keepFormValues/qa #353 D-1)
  // focus ช่องแรกที่ผิดตามลำดับที่ Controller ลงทะเบียน: shipping → email/phone → billing (mount ทีหลังเมื่อเลิกติ๊ก) = ลำดับ DOM
  const { form, state, isPending, formProps } = useActionForm({
    schema: checkoutAddressSchema,
    action: setAddresses,
    initialState: INITIAL_STATE,
    defaultValues: (): CheckoutAddressValues => {
      const email = cart?.email || customer?.email || ""
      const billing_address = addressValues(cart?.billing_address)
      if (digitalOnly) return { billing_address, email }
      return {
        shipping_address: addressValues(cart?.shipping_address),
        billing_address,
        same_as_billing: savedSameAsBilling(cart),
        email,
      }
    },
    progressive: true,
  })
  const sameAsBilling = useWatch({ control: form.control, name: "same_as_billing" }) === true

  // SFUI-28 (spec 09 กฎ 112): ช่อง billing ตาม cart.billing_address ที่บันทึกล่าสุด — Addresses ไม่ mount ใหม่เมื่อ router.push/back เปลี่ยน step
  // (mount ใหม่เฉพาะหลัง redirect ของการบันทึก — review #766) และช่อง billing ไม่ mount ขณะติ๊ก same_as_billing จึง sync ที่นี่ (แบบเดียวกับ shipping — CORE-52 กฎข้อ 110e spec 01):
  // เฉพาะเมื่อค่าที่บันทึกเปลี่ยน; cart refresh ที่ค่าเดิม (object ใหม่) ไม่ทับค่าที่พิมพ์ค้าง
  const { setValue, formState } = form
  const isSubmitted = formState.isSubmitted
  const savedBillingKey = JSON.stringify(cart?.billing_address ? addressValues(cart.billing_address) : null)
  const lastSavedBillingKey = useRef(savedBillingKey)
  useEffect(() => {
    if (lastSavedBillingKey.current === savedBillingKey) return
    lastSavedBillingKey.current = savedBillingKey
    const saved = JSON.parse(savedBillingKey) as AddressFormValues | null
    if (!saved) return
    for (const [key, value] of Object.entries(saved)) {
      setValue(`billing_address.${key as keyof AddressFormValues}`, value, { shouldValidate: isSubmitted })
    }
  }, [savedBillingKey, setValue, isSubmitted])

  // CORE-116 (spec 01 กฎข้อ 177): ช่อง shipping_address.* และ email ตาม cart ที่บันทึกล่าสุด — sync ที่นี่ (ไม่ใช่ใน ShippingAddress ที่ mount
  // เฉพาะตอนฟอร์มเปิด) เพื่อให้ cart ที่เปลี่ยนจากอีกแท็บขณะฟอร์มปิดตามมาเมื่อกดแก้ไข; CORE-4j กฎข้อ 73b / CORE-52 กฎข้อ 110e คงเดิม: cart refresh ที่ค่าเดิม (เช่น ใส่โค้ดส่วนลด) ไม่ทับค่าที่พิมพ์ค้าง
  // digital-only ไม่มีช่อง shipping → sync เฉพาะอีเมล
  const savedShippingKey = JSON.stringify({
    address: !digitalOnly && cart?.shipping_address ? addressValues(cart.shipping_address) : null,
    email: cart?.email || customer?.email || "",
  })
  const lastSavedShippingKey = useRef(savedShippingKey)
  useEffect(() => {
    if (lastSavedShippingKey.current === savedShippingKey) return
    lastSavedShippingKey.current = savedShippingKey
    const saved = JSON.parse(savedShippingKey) as { address: AddressFormValues | null; email: string }
    for (const [key, value] of Object.entries(saved.address ?? {})) {
      setValue(`shipping_address.${key as keyof AddressFormValues}`, value, { shouldValidate: isSubmitted })
    }
    if (saved.email) setValue("email", saved.email, { shouldValidate: isSubmitted })
  }, [savedShippingKey, setValue, isSubmitted])

  // CORE-117 (spec 01 กฎข้อ 178): checkbox same_as_billing ตามสถานะที่บันทึกใน cart (checkbox อยู่ใน ShippingAddress ที่ mount เฉพาะตอนฟอร์มเปิด)
  // เฉพาะเมื่อสถานะที่บันทึกพลิก — cart refresh ที่สถานะเดิมไม่ทับการติ๊ก/เลิกติ๊กค้าง; ค่าในช่อง billing มาจาก effect ของ SFUI-28 ข้างบน
  // digital-only ไม่มี checkbox → ข้าม
  const savedSame = savedSameAsBilling(cart)
  const lastSavedSame = useRef(savedSame)
  useEffect(() => {
    if (lastSavedSame.current === savedSame) return
    lastSavedSame.current = savedSame
    if (digitalOnly) return
    setValue("same_as_billing", savedSame, { shouldValidate: isSubmitted })
  }, [savedSame, digitalOnly, setValue, isSubmitted])

  return (
    <div className="bg-white" data-testid="addresses-section">
      <div className="flex flex-row items-center justify-between mb-6">
        <h2
          className="text-2xl font-semibold flex flex-row gap-x-2 items-baseline"
          data-testid="addresses-heading"
        >
          {digitalOnly ? "ที่อยู่สำหรับออกใบเสร็จ/ใบกำกับภาษี" : "ที่อยู่จัดส่ง"}
          {!isOpen && <CircleCheck className="size-4" />}
        </h2>
        {!isOpen && cart?.shipping_address && (
          <p className="text-sm leading-[1.4rem]">
            {/* SFUI-23 (spec 09 กฎ 84): -mr-4 ให้ข้อความชิดขวาแถวหัวข้อ (padding/พื้นที่กดคงตาม default) */}
            <Button variant="link" className="-mr-4" onClick={handleEdit} data-testid="edit-address-button">
              แก้ไข
            </Button>
          </p>
        )}
      </div>
      {isOpen && digitalOnly ? (
        <FormProvider {...form}>
          <form {...formProps}>
            <div className="pb-8">
              <input type="hidden" name="checkout_country_code" value={countryCode as string} />
              <BillingAddress withEmail />
              <SubmitButton className="mt-6" isLoading={isPending} data-testid="submit-address-button">
                ไปขั้นตอนการชำระเงิน
              </SubmitButton>
              <ErrorMessage error={state.error} data-testid="address-error-message" />
            </div>
          </form>
        </FormProvider>
      ) : isOpen ? (
        <FormProvider {...form}>
          <form {...formProps}>
            <div className="pb-8">
              <input type="hidden" name="checkout_country_code" value={countryCode as string} />
              {needsConfirm && (
                <Alert className="mb-6" data-testid="shipping-address-confirm-notice">
                  <AlertDescription className="text-foreground">
                    ตะกร้ามีสินค้าที่ต้องจัดส่ง กรุณาตรวจสอบและยืนยันที่อยู่จัดส่ง
                  </AlertDescription>
                </Alert>
              )}
              <ShippingAddress customer={customer} cart={cart} />

              {!sameAsBilling && (
                <div>
                  <h2 className="text-2xl font-semibold gap-x-4 pb-6 pt-8">
                    ที่อยู่สำหรับออกใบเสร็จ
                  </h2>

                  <BillingAddress />
                </div>
              )}
              <SubmitButton className="mt-6" isLoading={isPending} data-testid="submit-address-button">
                ไปขั้นตอนการจัดส่ง
              </SubmitButton>
              <ErrorMessage error={state.error} data-testid="address-error-message" />
            </div>
          </form>
        </FormProvider>
      ) : (
        <div>
          {/* CORE-38 (กฎข้อ 96): overflow-wrap สืบทอดถึงทุกข้อความในกล่องสรุป (ชื่อ/ที่อยู่/เมือง/อีเมลยาวไม่มีช่องว่าง)
              ตัดบรรทัดในคอลัมน์ของตัวเอง; คอลัมน์ต้องมี min-w-0 */}
          <div className="text-xs leading-5 font-normal [overflow-wrap:anywhere]">
            {cart && cart.billing_address && digitalOnly ? (
              // CORE-38: < 640px เรียงแนวตั้ง, ≥ sm แถวเดียว
              <div className="flex flex-col gap-y-4 w-full sm:flex-row sm:items-start sm:gap-x-1">
                <div className="flex flex-col min-w-0 sm:w-1/2" data-testid="billing-address-summary">
                  <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                    ที่อยู่สำหรับออกใบเสร็จ/ใบกำกับภาษี
                  </p>
                  <p className="text-sm leading-[1.4rem] text-muted-foreground">
                    {cart.billing_address.first_name} {cart.billing_address.last_name}
                  </p>
                  {/* SFUI-18a (spec 09 กฎ 57): ที่อยู่ตามลำดับไทย; SFUI-20c (กฎ 71): ไม่มีบรรทัดประเทศ */}
                  {addressLines(cart.billing_address).map((line, i) => (
                    <p key={i} className="text-sm leading-[1.4rem] text-muted-foreground">
                      {line}
                    </p>
                  ))}
                </div>
                <div className="flex flex-col min-w-0 sm:w-1/2" data-testid="billing-contact-summary">
                  <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">ข้อมูลติดต่อ</p>
                  <p className="text-sm leading-[1.4rem] text-muted-foreground">
                    {cart.billing_address.phone}
                  </p>
                  <p className="text-sm leading-[1.4rem] text-muted-foreground">
                    <EmailText email={cart.email} />
                  </p>
                </div>
              </div>
            ) : cart && cart.shipping_address ? (
              <div className="flex items-start gap-x-8">
                {/* CORE-38: < 640px เรียงแนวตั้ง, ≥ sm แถวเดียว */}
                <div className="flex flex-col gap-y-4 w-full sm:flex-row sm:items-start sm:gap-x-1">
                  <div
                    className="flex flex-col min-w-0 sm:w-1/3"
                    data-testid="shipping-address-summary"
                  >
                    <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                      ที่อยู่จัดส่ง
                    </p>
                    <p className="text-sm leading-[1.4rem] text-muted-foreground">
                      {cart.shipping_address.first_name}{" "}
                      {cart.shipping_address.last_name}
                    </p>
                    {addressLines(cart.shipping_address).map((line, i) => (
                      <p key={i} className="text-sm leading-[1.4rem] text-muted-foreground">
                        {line}
                      </p>
                    ))}
                  </div>

                  <div
                    className="flex flex-col min-w-0 sm:w-1/3"
                    data-testid="shipping-contact-summary"
                  >
                    <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                      ข้อมูลติดต่อ
                    </p>
                    <p className="text-sm leading-[1.4rem] text-muted-foreground">
                      {cart.shipping_address.phone}
                    </p>
                    <p
                      className="text-sm leading-[1.4rem] text-muted-foreground"
                      data-testid="shipping-contact-email"
                    >
                      {/* CORE-107 (กฎข้อ 168c): จุดตัดบรรทัดหลัง @ และก่อน . ของโดเมน */}
                      <EmailText email={cart.email} />
                    </p>
                  </div>

                  <div
                    className="flex flex-col min-w-0 sm:w-1/3"
                    data-testid="billing-address-summary"
                  >
                    <p className="text-sm leading-[1.4rem] font-medium text-foreground mb-1">
                      ที่อยู่สำหรับออกใบเสร็จ
                    </p>

                    {sameAsBilling ? (
                      <p className="text-sm leading-[1.4rem] text-muted-foreground">
                        ใช้ที่อยู่เดียวกับที่อยู่จัดส่ง
                      </p>
                    ) : (
                      <>
                        <p className="text-sm leading-[1.4rem] text-muted-foreground">
                          {cart.billing_address?.first_name}{" "}
                          {cart.billing_address?.last_name}
                        </p>
                        {addressLines(cart.billing_address).map((line, i) => (
                          <p key={i} className="text-sm leading-[1.4rem] text-muted-foreground">
                            {line}
                          </p>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <Spinner aria-label="กำลังโหลด" className="motion-reduce:animate-none" />
              </div>
            )}
          </div>
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Addresses
