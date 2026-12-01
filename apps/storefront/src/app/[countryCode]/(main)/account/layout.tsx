import { retrieveAccountCustomer } from "@lib/data/customer"
// TODO: Re-add Toaster component when needed
import AccountLayout from "@modules/account/templates/account-layout"

export default async function AccountPageLayout({
  dashboard,
  login,
  params,
}: {
  dashboard?: React.ReactNode
  login?: React.ReactNode
  params: Promise<{ countryCode: string }>
}) {
  // CORE-102 (spec 01 กฎข้อ 164b): อ่านสด — token ที่ backend ตอบ 401 ต้องไม่แสดงสถานะล็อกอินจาก cache
  const customer = await retrieveAccountCustomer((await params).countryCode)

  return (
    <AccountLayout customer={customer}>
      {customer ? dashboard : login}
      {/* TODO: Re-add Toaster component when needed */}
    </AccountLayout>
  )
}
