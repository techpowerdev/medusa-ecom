"use client"

import { accountHrefFor } from "@lib/util/login-return"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense, type ComponentProps } from "react"

type Props = Omit<ComponentProps<typeof LocalizedClientLink>, "href">

const WithReturnTo = (props: Props) => {
  const searchParams = useSearchParams()
  return (
    <LocalizedClientLink
      {...props}
      href={accountHrefFor(usePathname(), searchParams.toString())}
    />
  )
}

/**
 * CORE-103 (spec 01 กฎข้อ 165a): ลิงก์ไปหน้าบัญชี/login พร้อม `return_to` = path + query ของหน้าปัจจุบัน (หน้า auth/ค่าไม่ปลอดภัย → `/account` เฉยๆ)
 * `useSearchParams` ต้องอยู่ใน Suspense (หน้า static) — fallback = ลิงก์เดิมไม่มี `return_to` (props/testid เดียวกัน แสดงทีละตัว)
 */
const AccountLink = (props: Props) => (
  <Suspense fallback={<LocalizedClientLink {...props} href="/account" />}>
    <WithReturnTo {...props} />
  </Suspense>
)

export default AccountLink
