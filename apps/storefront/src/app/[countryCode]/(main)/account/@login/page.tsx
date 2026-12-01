import { Metadata } from "next"

import { retrieveCustomer } from "@lib/data/customer"
import { redirectIfStaleSession } from "@lib/data/session"
import { safeLoginQuery } from "@lib/util/login-notice"
import { STORE_NAME } from "@lib/store-content"

import AddVariantError from "@modules/account/components/add-variant-error"
import LoginTemplate from "@modules/account/templates/login-template"

// CORE-22 (กฎข้อ 46): Next รวม metadata ของทุก parallel slot และ slot @login ถูก merge หลัง @dashboard
// ถ้าคืน title เสมอจะทับ title ของหน้า dashboard ทุกหน้า → คืน metadata เฉพาะตอนที่ยังไม่ล็อกอิน (layout แสดง slot นี้)
export async function generateMetadata(): Promise<Metadata> {
  const customer = await retrieveCustomer().catch(() => null)

  if (customer) {
    return {}
  }

  return {
    title: "เข้าสู่ระบบ",
    description: `เข้าสู่ระบบบัญชี ${STORE_NAME} ของคุณ`,
  }
}

type Props = {
  params: Promise<{ countryCode: string }>
  // default.tsx (sub-route ของ /account) ไม่ได้รับ searchParams
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export default async function Login({ params, searchParams }: Props) {
  const { countryCode } = await params
  const query = await searchParams
  // CORE-102 (spec 01 กฎข้อ 164b/g): JWT ที่ backend ตอบ 401 → ล้างผ่าน route แล้วกลับหน้า login พร้อม notice + query เดิมที่ปลอดภัย
  // (return_to / add_variant / notice=payment_received); หน้าย่อย (default.tsx) ไม่มี searchParams → ไม่มี query
  await redirectIfStaleSession(
    countryCode,
    safeLoginQuery({ get: (name) => (typeof query?.[name] === "string" ? (query[name] as string) : null) })
  )

  return (
    <>
      <div className="px-8 pt-8 empty:hidden">
        <AddVariantError
          countryCode={countryCode}
          searchParams={query}
        />
      </div>
      <LoginTemplate />
    </>
  )
}
