"use client"

import { cn } from "@/lib/utils"
import Link from "next/link"
import { usePathname } from "next/navigation"

const ITEMS = [
  { path: "", label: "สินค้า", testId: "affiliate-nav-products" },
  { path: "/programs", label: "โปรแกรม", testId: "affiliate-nav-programs" },
  { path: "/earnings", label: "รายได้", testId: "affiliate-nav-earnings" },
  { path: "/payouts", label: "การจ่ายเงิน", testId: "affiliate-nav-payouts" },
  { path: "/profile", label: "โปรไฟล์", testId: "affiliate-nav-profile" },
] as const

/** AF-8b (กฎ 33): แถบนำทางของ portal */
export default function PortalNav({ countryCode }: { countryCode: string }) {
  const pathname = usePathname()
  const base = `/${countryCode}/affiliate`

  return (
    // SFUI-25a (spec 09 กฎ 91b): 5 รายการบรรทัดเดียวที่ 375/390 — เลื่อนแนวนอนในแถบแทนการตกบรรทัด
    <nav className="flex flex-nowrap gap-x-4 sm:gap-x-6 overflow-x-auto border-b border-border" aria-label="เมนูแอฟฟิลิเอต">
      {ITEMS.map((item) => {
        const href = `${base}${item.path}`
        const current = pathname === href
        return (
          <Link
            key={item.testId}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn("pb-2 whitespace-nowrap", current && "border-b-2 border-foreground font-semibold")}
            data-testid={item.testId}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
