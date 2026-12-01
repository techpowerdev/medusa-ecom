import { retrieveAccountCustomer } from "@lib/data/customer"
// TODO: Re-add Toaster component when needed
import AccountLayout from "@modules/account/templates/account-layout"

export default async function AccountPageLayout({
  dashboard,
  login,
}: {
  dashboard?: React.ReactNode
  login?: React.ReactNode
}) {
  // CORE-102 (spec 01 กฎข้อ 164b): อ่านสด — token ที่ backend ตอบ 401 ต้องไม่แสดงสถานะล็อกอินจาก cache
  // (401 → slot login ซึ่ง redirect ไปล้าง cookie พร้อม query ที่ปลอดภัย)
  const customer = await retrieveAccountCustomer()

  return (
    <AccountLayout customer={customer}>
      {customer ? dashboard : login}
      {/* TODO: Re-add Toaster component when needed */}
    </AccountLayout>
  )
}
