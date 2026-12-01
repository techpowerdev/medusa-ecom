import { Suspense } from "react"

import { listRegions } from "@lib/data/regions"
import { STORE_NAME } from "@lib/util/site"
import { StoreRegion } from "@medusajs/types"
import AccountLink from "@modules/common/components/account-link"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"

export default async function Nav() {
  const regions = await listRegions().then((regions: StoreRegion[]) => regions)

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="relative h-16 mx-auto border-b duration-200 bg-white border-border">
        {/* SFUI-5a: เดิม `txt-xsmall-plus …` + utility ขนาดฟอนต์ของ starter (12px/20px/400) — ค่าที่ render จริงคือ 12px/20px น้ำหนัก 400 (utility 12px/20px/400 ชนะ font-weight)
            จึงไม่ใส่ font-medium ตามกฎ 21: น้ำหนัก 500 ทำให้ปุ่ม/ลิงก์ใน nav กว้างขึ้นจน core-50 (เทียบตำแหน่ง/ขนาดกับ develop ±1px) ล้ม */}
        <nav className="content-container px-4 small:px-6 text-xs leading-5 text-muted-foreground flex items-center justify-between w-full h-full">
          <div className="flex-1 basis-0 h-full flex items-center">
            <div className="h-full">
              <SideMenu regions={regions} storeName={STORE_NAME} />
            </div>
          </div>

          <div className="flex items-center h-full">
            <LocalizedClientLink
              href="/"
              className="text-base leading-5 font-medium small:text-lg whitespace-nowrap hover:text-foreground uppercase"
              data-testid="nav-store-link"
            >
              {STORE_NAME}
            </LocalizedClientLink>
          </div>

          <div className="flex items-center gap-x-3 small:gap-x-6 h-full flex-1 basis-0 justify-end">
            <Search />
            <div className="hidden small:flex items-center gap-x-6 h-full">
              {/* CORE-103 (spec 01 กฎข้อ 165a): พก return_to ของหน้าปัจจุบัน — login แล้วกลับหน้าเดิม */}
              <AccountLink className="hover:text-foreground" data-testid="nav-account-link">
                บัญชี
              </AccountLink>
            </div>
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="hover:text-foreground flex gap-2 whitespace-nowrap"
                  href="/cart"
                  data-testid="nav-cart-link-loading"
                  aria-busy="true"
                >
                  {/* CORE-72 (กฎข้อ 130): ยังไม่รู้จำนวน — ไม่แสดง "(0)"
                      testid แยกจาก nav-cart-link: ระหว่าง stream fallback นี้อยู่พร้อมกับ CartDropdown ใน <div hidden> */}
                  ตะกร้า
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
          </div>
        </nav>
      </header>
    </div>
  )
}
