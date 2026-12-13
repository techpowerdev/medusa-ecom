import { Metadata } from "next"

import ProfilePhone from "@modules/account//components/profile-phone"
import ProfileBillingAddress from "@modules/account/components/profile-billing-address"
import ProfileEmail from "@modules/account/components/profile-email"
import ProfileName from "@modules/account/components/profile-name"
import { notFound } from "next/navigation"
import { listRegions } from "@lib/data/regions"
import { retrieveCustomer } from "@lib/data/customer"
import { STORE_NAME } from "@lib/store-content"
import { getLineLinkStatus } from "@lib/data/line-link"
import { isLineLoginEnabled } from "@lib/util/line-login"
import { readLineLinkFlash } from "@lib/util/line-link"
import LineLink from "@modules/account/components/line-link"

export const metadata: Metadata = {
  title: "โปรไฟล์",
  description: `ดูและแก้ไขโปรไฟล์ของคุณที่ ${STORE_NAME}`,
}

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Profile({ params, searchParams }: Props) {
  const { countryCode } = await params
  // LINE-7 (spec 11 กฎ 17, 18): ส่วน LINE แสดงเมื่อเปิด LINE login และอ่านสถานะได้ — อ่านพร้อมกัน (review #818)
  const [customer, regions, lineStatus] = await Promise.all([
    retrieveCustomer(),
    listRegions(),
    isLineLoginEnabled() ? getLineLinkStatus() : null,
  ])

  if (!customer || !regions) {
    notFound()
  }

  return (
    <div className="w-full" data-testid="profile-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4" data-testid="account-page-header">
        <h1 className="text-3xl font-semibold tracking-tight">โปรไฟล์</h1>
        <p className="text-sm leading-6 font-normal">
          ดูข้อมูลโปรไฟล์และแก้ไขชื่อ เบอร์โทรศัพท์ รวมถึงที่อยู่สำหรับออกใบเสร็จ
        </p>
      </div>
      <div className="flex flex-col gap-y-8 w-full">
        <ProfileName customer={customer} />
        <Divider />
        <ProfileEmail customer={customer} />
        <Divider />
        <ProfilePhone customer={customer} />
        <Divider />
        {/* <ProfilePassword customer={customer} />
        <Divider /> */}
        <ProfileBillingAddress customer={customer} />
        {lineStatus && (
          <>
            <Divider />
            <LineLink countryCode={countryCode} status={lineStatus} flash={readLineLinkFlash(await searchParams)} />
          </>
        )}
      </div>
    </div>
  )
}

const Divider = () => {
  return <div className="w-full h-px bg-gray-200" />
}
