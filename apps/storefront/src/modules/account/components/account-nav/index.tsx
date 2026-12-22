"use client"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useLinkStatus } from "next/link"
import { useParams, usePathname } from "next/navigation"

import { signout } from "@lib/data/customer"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ChevronDown from "@modules/common/icons/chevron-down"
import MapPin from "@modules/common/icons/map-pin"
import Package from "@modules/common/icons/package"
import User from "@modules/common/icons/user"

const AccountNav = ({
  customer,
}: {
  customer: HttpTypes.StoreCustomer | null
}) => {
  const route = usePathname()
  const { countryCode } = useParams() as { countryCode: string }

  const handleLogout = async () => {
    await signout(countryCode)
  }

  return (
    <div>
      <div className="small:hidden" data-testid="mobile-account-nav">
        {route !== `/${countryCode}/account` ? (
          <LocalizedClientLink
            href="/account"
            className="flex items-center gap-x-2 text-xs leading-5 font-normal py-2"
            data-testid="account-main-link"
          >
            <>
              <ChevronDown className="transform rotate-90" />
              <span>บัญชี</span>
            </>
          </LocalizedClientLink>
        ) : (
          <>
            <div className="text-2xl leading-[36px] font-semibold mb-4 px-8">
              สวัสดี {customer?.first_name}
            </div>
            <div className="text-sm leading-6 font-normal">
              <ul>
                <li>
                  <LocalizedClientLink
                    href="/account/profile"
                    className="flex items-center justify-between py-4 border-b border-gray-200 px-8"
                    data-testid="profile-link"
                  >
                    <>
                      <div className="flex items-center gap-x-2">
                        <User size={20} />
                        <span>โปรไฟล์</span>
                        <NavPending />
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </>
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/addresses"
                    className="flex items-center justify-between py-4 border-b border-gray-200 px-8"
                    data-testid="addresses-link"
                  >
                    <>
                      <div className="flex items-center gap-x-2">
                        <MapPin size={20} />
                        <span>ที่อยู่</span>
                        <NavPending />
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </>
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/orders"
                    className="flex items-center justify-between py-4 border-b border-gray-200 px-8"
                    data-testid="orders-link"
                  >
                    <div className="flex items-center gap-x-2">
                      <Package size={20} />
                      <span>คำสั่งซื้อ</span>
                      <NavPending />
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/vouchers"
                    className="flex items-center justify-between py-4 border-b border-gray-200 px-8"
                    data-testid="vouchers-link"
                  >
                    <div className="flex items-center gap-x-2">
                      <Package size={20} />
                      <span>บัตรกำนัลของฉัน</span>
                      <NavPending />
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                <li className="py-2 border-b border-gray-200 px-8">
                  {/* SFUI-19b (spec 09 กฎ 60, inventory 19): ghost default แบบเดียวกับ desktop และ affiliate-logout
                      SFUI-23 (กฎ 84): -ml-4 ให้ข้อความตรง icon ของแถวอื่น (padding/พื้นที่กดคงตาม default) */}
                  <Button
                    type="button"
                    variant="ghost"
                    className="-ml-4"
                    onClick={handleLogout}
                    data-testid="logout-button"
                  >
                    ออกจากระบบ
                  </Button>
                </li>
              </ul>
            </div>
          </>
        )}
      </div>
      <div className="hidden small:block" data-testid="account-nav">
        <div>
          <div className="pb-4">
            <h3 className="text-sm leading-6 font-semibold">บัญชี</h3>
          </div>
          <div className="text-sm leading-6 font-normal">
            <ul className="flex mb-0 justify-start items-start flex-col gap-y-4">
              <li>
                <AccountNavLink
                  href="/account"
                  route={route!}
                  data-testid="overview-link"
                >
                  ภาพรวม
                </AccountNavLink>
              </li>
              <li>
                <AccountNavLink
                  href="/account/profile"
                  route={route!}
                  data-testid="profile-link"
                >
                  โปรไฟล์
                </AccountNavLink>
              </li>
              <li>
                <AccountNavLink
                  href="/account/addresses"
                  route={route!}
                  data-testid="addresses-link"
                >
                  ที่อยู่
                </AccountNavLink>
              </li>
              <li>
                <AccountNavLink
                  href="/account/orders"
                  route={route!}
                  data-testid="orders-link"
                >
                  คำสั่งซื้อ
                </AccountNavLink>
              </li>
              <li>
                <AccountNavLink
                  href="/account/vouchers"
                  route={route!}
                  data-testid="vouchers-link"
                >
                  บัตรกำนัลของฉัน
                </AccountNavLink>
              </li>
              <li className="text-grey-700">
                {/* SFUI-23 (spec 09 กฎ 84): -ml-4 ให้ข้อความตรงแนวลิงก์เมนู */}
                <Button
                  type="button"
                  variant="ghost"
                  className="-ml-4"
                  onClick={handleLogout}
                  data-testid="logout-button"
                >
                  ออกจากระบบ
                </Button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

type AccountNavLinkProps = {
  href: string
  route: string
  children: React.ReactNode
  "data-testid"?: string
}

const AccountNavLink = ({
  href,
  route,
  children,
  "data-testid": dataTestId,
}: AccountNavLinkProps) => {
  const { countryCode }: { countryCode: string } = useParams()

  const active = route.split(countryCode)[1] === href
  return (
    <LocalizedClientLink
      href={href}
      className={cn("text-muted-foreground hover:text-foreground", {
        "text-foreground font-semibold": active,
      })}
      data-testid={dataTestId}
    >
      {children}
      <NavPending />
    </LocalizedClientLink>
  )
}

// CORE-23b (กฎข้อ 61): บอกผู้ใช้ว่ากำลังโหลดหน้าใหม่ — useLinkStatus ต้องอยู่ใต้ <Link> ที่ถูกคลิก
const NavPending = () => {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    // SFUI-26j (กฎ 105): Spinner ของ shadcn (role="status" มาจาก component) — ขนาด 12px, ระยะ, แนวตั้ง และสีเดิม
    <Spinner
      aria-label="กำลังโหลด"
      className="ml-2 inline-block size-3 align-middle text-muted-foreground motion-reduce:animate-none"
      data-testid="account-nav-pending"
    />
  )
}

export default AccountNav
