import React from "react"

import UnderlineLink from "@modules/common/components/interactive-link"

import AccountNav from "../components/account-nav"
import { HttpTypes } from "@medusajs/types"

interface AccountLayoutProps {
  customer: HttpTypes.StoreCustomer | null
  children: React.ReactNode
}

const AccountLayout: React.FC<AccountLayoutProps> = ({
  customer,
  children,
}) => {
  return (
    <div className="flex-1 small:py-12" data-testid="account-page">
      <div className="flex-1 content-container h-full max-w-5xl mx-auto bg-white flex flex-col">
        <div className="grid grid-cols-1  small:grid-cols-[240px_1fr] py-12">
          <div>{customer && <AccountNav customer={customer} />}</div>
          <div className="flex-1">{children}</div>
        </div>
        {/* SFUI-25a (spec 09 กฎ 88): < small ชิดซ้ายแนวเดียวกับเนื้อหา; ≥ small คงเดิม */}
        <div className="flex flex-col small:flex-row items-start small:items-end justify-between small:border-t border-gray-200 py-12 gap-8">
          <div data-testid="account-help">
            <h3 className="text-2xl leading-[36px] font-semibold mb-4">มีคำถาม?</h3>
            <span className="text-sm leading-[1.4rem]">
              ดูคำถามที่พบบ่อยและคำตอบได้ที่หน้าบริการลูกค้า
            </span>
          </div>
          {/* CORE-23c (กฎข้อ 74d): /customer-service ไม่มีหน้า (404) — ใช้หน้าติดต่อที่มีอยู่ */}
          <div data-testid="account-help-link">
            <UnderlineLink href="/contact">
              บริการลูกค้า
            </UnderlineLink>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AccountLayout
