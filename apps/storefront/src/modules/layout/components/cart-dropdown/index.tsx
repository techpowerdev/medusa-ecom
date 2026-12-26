"use client"

import { Button } from "@/components/button"
import { buttonVariants } from "@/components/ui/button"
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { retrieveCart } from "@lib/data/cart"
import { getCartFlashAllocations } from "@lib/data/flash-sales"
import { CART_UPDATED_EVENT } from "@lib/util/cart-events"
import { flashUnitsByLine, mayHaveFlashAllocation } from "@lib/util/flash-sale"
import { navCartState } from "@lib/util/nav-cart-state"
import { convertToLocale } from "@lib/util/money"
import { priceBreakdown } from "@lib/util/price-breakdown"
import { HttpTypes } from "@medusajs/types"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemUnitPrice from "@modules/common/components/line-item-unit-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

const countItems = (cart?: HttpTypes.StoreCart | null) =>
  cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0

const CartDropdown = ({
  cart: serverCart,
}: {
  cart?: HttpTypes.StoreCart | null
}) => {
  // Statically rendered pages can't read the cart cookie, so the cart is loaded in the browser.
  // CORE-72 (กฎข้อ 130): `undefined` = ยังโหลดไม่เสร็จ (ไม่รู้จำนวน) ต่างจาก `null` = ไม่มี cart จริง
  const [clientCart, setClientCart] = useState<
    HttpTypes.StoreCart | null | undefined
  >(undefined)
  // CORE-97 (กฎข้อ 153b): server เปลี่ยนเป็น "ไม่มี cart" (`null` — เช่นหลัง logout) → client cart ที่อ่านก่อนหน้านั้นเก่าแล้ว ล้างทิ้ง
  // (ปรับ state ตอน render เมื่อ prop เปลี่ยน — ไม่ใช่ effect จึงไม่มีจังหวะที่ป้ายแสดงค่าเก่า)
  const [lastServerCart, setLastServerCart] = useState(serverCart)
  if (lastServerCart !== serverCart) {
    setLastServerCart(serverCart)
    if (serverCart === null) {
      setClientCart(undefined)
    }
  }
  // CORE-91 (กฎข้อ 147b): `serverCart` = `undefined` คือหน้า static (server ไม่รู้) ส่วน `null` = server รู้ว่าไม่มี cart
  const cartState = navCartState(serverCart, clientCart)
  // CORE-77 (กฎข้อ 135): อ่านล้ม → เลิก busy (ป้าย "ตะกร้า" ไม่มีตัวเลข) แล้วอ่านใหม่ 1 ครั้งเมื่อ pathname เปลี่ยน
  const [loadFailed, setLoadFailed] = useState(false)
  const retryLoad = useRef<(() => void) | null>(null)
  const countUnknown = cartState === undefined
  const loading = countUnknown && !loadFailed
  const [activeTimer, setActiveTimer] = useState<NodeJS.Timer | undefined>(
    undefined
  )
  const [cartDropdownOpen, setCartDropdownOpen] = useState(false)

  const open = () => setCartDropdownOpen(true)
  const close = () => setCartDropdownOpen(false)

  // FS-34 (spec 03 กฎข้อ 39c2 — owner 2026-11-30): แถวแยกราคา flash/ปกติเหมือนหน้าอื่น — ขอ allocation ครั้งเดียวต่อการเปิด
  // เฉพาะ cart ที่มี line ได้ส่วนลดอัตโนมัติ (ไม่มี → ไม่ยิง request); ระหว่างรอ/ล้ม → แถวแบบกฎข้อ 159d เดิม (ไม่ค้าง ไม่บล็อก)
  const [flashUnits, setFlashUnits] = useState<Record<string, number>>({})
  const allocationCartId =
    cartDropdownOpen && cartState && mayHaveFlashAllocation(cartState.items ?? [], cartState.promotions)
      ? cartState.id
      : null
  useEffect(() => {
    if (!allocationCartId) return
    let active = true
    getCartFlashAllocations(allocationCartId)
      .catch(() => null)
      .then((allocation) => {
        if (active) setFlashUnits(flashUnitsByLine(allocation))
      })
    return () => {
      active = false
      setFlashUnits({})
    }
  }, [allocationCartId])

  const totalItems = countItems(cartState)

  // SFUI-24c (spec 01 กฎข้อ 159d แทนกฎข้อ 81a): "รวมค่าสินค้า" จาก helper เดียวกับ CartTotals = Σ ราคาต่อชิ้น × จำนวนของแถว
  const itemTotal = cartState ? priceBreakdown(cartState).subtotal : 0
  const itemRef = useRef<number>(totalItems || 0)

  useEffect(() => {
    if (serverCart) {
      return
    }

    // server รู้ว่าไม่มี cart → ไม่อ่านซ้ำตอน mount แต่ยังอ่านเมื่อ cart ถูกแก้ (event)
    const serverKnows = serverCart === null
    let isInitialLoad = !serverKnows
    // `fresh`: this runs right after a cart mutation, before Next has applied its cache revalidation.
    // CORE-97 (กฎข้อ 153c): `distinguishUnreadable` — อ่านไม่ได้ (5xx/network) ได้ `undefined` = ล้มแบบกฎข้อ 135 ไม่ใช่ "ไม่มี cart" (0)
    const load = () =>
      retrieveCart(undefined, undefined, { fresh: true, distinguishUnreadable: true })
        .then((cart) => {
          if (cart === undefined) {
            setLoadFailed(true)
            return
          }
          if (isInitialLoad) {
            // Don't auto-open the dropdown for items that were already in the cart.
            itemRef.current = countItems(cart)
            isInitialLoad = false
          }
          setClientCart(cart)
          setLoadFailed(false)
        })
        .catch(() => setLoadFailed(true))

    if (!serverKnows) {
      load()
    }
    retryLoad.current = load
    window.addEventListener(CART_UPDATED_EVENT, load)
    return () => {
      retryLoad.current = null
      window.removeEventListener(CART_UPDATED_EVENT, load)
    }
  }, [serverCart])

  const timedOpen = () => {
    open()

    const timer = setTimeout(close, 5000)

    setActiveTimer(timer)
  }

  const openAndCancel = () => {
    if (activeTimer) {
      clearTimeout(activeTimer)
    }

    open()
  }

  // Clean up the timer when the component unmounts
  useEffect(() => {
    return () => {
      if (activeTimer) {
        clearTimeout(activeTimer)
      }
    }
  }, [activeTimer])

  const pathname = usePathname()

  // อ่านใหม่เฉพาะตอน pathname เปลี่ยนขณะอ่านล้มอยู่ — ไม่วนซ้ำ ไม่ตั้ง timer และไม่ยิงเพิ่มเมื่ออ่านสำเร็จแล้ว
  const lastPathname = useRef(pathname)
  useEffect(() => {
    if (lastPathname.current === pathname) {
      return
    }
    lastPathname.current = pathname
    if (loadFailed) {
      retryLoad.current?.()
    }
  }, [pathname, loadFailed])

  // qa #703 (กฎข้อ 153b): จำนวนที่ลดเป็น 0 เพราะล้าง client cart เก่า (server ส่ง null เช่นหลัง logout) ไม่ใช่การแก้ cart
  // → ตั้งจำนวนอ้างอิงก่อน effect เปิดแผงด้านล่าง (effect รันตามลำดับที่ประกาศ) แผงจึงไม่เปิดเอง
  useEffect(() => {
    if (serverCart === null) {
      itemRef.current = 0
    }
  }, [serverCart])

  // open cart dropdown when modifying the cart items, but only if we're not on the cart page
  useEffect(() => {
    if (itemRef.current !== totalItems && !pathname.includes("/cart")) {
      timedOpen()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalItems, itemRef.current])

  return (
    // CORE-26 (กฎข้อ 81c): ชี้ที่ปุ่มตะกร้าเท่านั้นที่ยกเลิกการปิดเอง — panel ที่เปิดเองทับปุ่มที่ลูกค้าเพิ่งกด
    // จึงต้องปิดเองใน 5 วินาทีแม้ mouse ค้างอยู่ใต้ panel
    <div className="h-full z-50" onMouseLeave={close}>
      {/* SFUI-3c (spec 09 กฎ 4b): Popover ที่ควบคุมด้วย state เดิม (modal={false}) — anchor ครอบลิงก์ (ไม่ห่อลิงก์ด้วยปุ่ม)
          content mount เฉพาะตอนเปิด (ไม่ forceMount); Escape/คลิกนอกแผงเรียก close เดิม */}
      <Popover
        open={cartDropdownOpen}
        onOpenChange={(next) => (next ? open() : close())}
        modal={false}
      >
        <PopoverAnchor asChild>
          <div className="relative h-full flex items-center" onMouseEnter={openAndCancel}>
            <LocalizedClientLink
              className="hover:text-foreground whitespace-nowrap"
              href="/cart"
              data-testid="nav-cart-link"
              aria-busy={loading || undefined}
            >
              {countUnknown ? "ตะกร้า" : `ตะกร้า (${totalItems})`}
            </LocalizedClientLink>
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="end"
          sideOffset={1}
          // เปิดเองหลังเพิ่มสินค้า/เมื่อ hover ต้องไม่ดึง focus ออกจากปุ่มที่ลูกค้าเพิ่งกด
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="hidden small:block w-[420px] p-0 rounded-none border-x border-b border-t-0 shadow-none bg-background text-foreground"
          data-testid="nav-cart-dropdown"
        >
          <div className="p-4 flex items-center justify-center">
            <h3 className="text-base leading-6 font-semibold">ตะกร้า</h3>
          </div>
          {countUnknown ? (
            // CORE-91 (กฎข้อ 147a): ยังไม่รู้ (กำลังโหลด/อ่านล้ม) → ไม่บอกว่าตะกร้าว่าง
            <div className="flex py-16 flex-col gap-y-4 items-center justify-center">
              {loading ? (
                <span data-testid="nav-cart-dropdown-loading" aria-busy="true">
                  กำลังโหลดตะกร้า…
                </span>
              ) : (
                <>
                  <span data-testid="nav-cart-dropdown-error">
                    ยังโหลดตะกร้าไม่ได้
                  </span>
                  <LocalizedClientLink
                    href="/cart"
                    className={cn(buttonVariants())}
                  >
                    ดูตะกร้า
                  </LocalizedClientLink>
                </>
              )}
            </div>
          ) : cartState && cartState.items?.length ? (
            <>
              <div className="overflow-y-scroll max-h-[402px] px-4 grid grid-cols-1 gap-y-8 no-scrollbar p-px">
                {cartState.items
                  .sort((a, b) => {
                    return (a.created_at ?? "") > (b.created_at ?? "")
                      ? -1
                      : 1
                  })
                  .map((item) => (
                    <div
                      className="grid grid-cols-[122px_1fr] gap-x-4"
                      key={item.id}
                      data-testid="cart-item"
                    >
                      <LocalizedClientLink
                        href={`/products/${item.product_handle}`}
                        className="w-24"
                      >
                        <Thumbnail
                          thumbnail={item.thumbnail}
                          images={item.variant?.product?.images}
                          size="square"
                        />
                      </LocalizedClientLink>
                      <div className="flex flex-col justify-between flex-1">
                        <div className="flex flex-col flex-1">
                          <div className="flex items-start justify-between">
                            <div className="flex flex-col text-ellipsis whitespace-nowrap mr-4 w-[180px]">
                              <h3 className="text-sm leading-6 font-normal overflow-hidden text-ellipsis">
                                <LocalizedClientLink
                                  href={`/products/${item.product_handle}`}
                                  data-testid="product-link"
                                >
                                  {item.title}
                                </LocalizedClientLink>
                              </h3>
                              <LineItemOptions
                                variant={item.variant}
                                data-testid="cart-item-variant"
                                data-value={item.variant}
                              />
                              {/* SFUI-24c (spec 01 กฎข้อ 159e — owner 2026-11-29): ไม่มีบรรทัด "จำนวน: n" — จำนวนอยู่ใน "฿x × n" ของแถว */}
                            </div>
                            <div className="flex justify-end">
                              <LineItemUnitPrice
                                item={item}
                                promotions={cartState.promotions}
                                style="tight"
                                currencyCode={cartState.currency_code}
                                showQuantity
                                flashUnits={flashUnits[item.id]}
                              />
                            </div>
                          </div>
                        </div>
                        <DeleteButton
                          id={item.id}
                          itemTitle={item.product_title ?? undefined}
                          className="mt-1"
                          data-testid="cart-item-remove-button"
                        >
                          ลบ
                        </DeleteButton>
                      </div>
                    </div>
                  ))}
              </div>
              <div className="p-4 flex flex-col gap-y-4 text-xs leading-5 font-normal">
                <div className="flex items-center justify-between">
                  <span
                    className="text-foreground font-semibold"
                    data-testid="cart-subtotal-label"
                  >
                    รวมค่าสินค้า
                  </span>
                  <span
                    className="text-base leading-6 font-semibold"
                    data-testid="cart-subtotal"
                    data-value={itemTotal}
                  >
                    {convertToLocale({
                      amount: itemTotal,
                      currency_code: cartState.currency_code,
                    })}
                  </span>
                </div>
                <LocalizedClientLink
                  href="/cart"
                  className={cn(buttonVariants(), "w-full")}
                  data-testid="go-to-cart-button"
                >
                  ไปที่ตะกร้า
                </LocalizedClientLink>
              </div>
            </>
          ) : (
            <div>
              <div className="flex py-16 flex-col gap-y-4 items-center justify-center">
                <div className="bg-gray-900 text-xs leading-5 font-normal flex items-center justify-center w-6 h-6 rounded-full text-white">
                  <span>0</span>
                </div>
                <span>ตะกร้าของคุณยังว่างอยู่</span>
                <div>
                  {/* spec 09 กฎ 14: ลิงก์ที่หน้าตาเป็นปุ่ม — ไม่ซ้อน <Button> ใน <a> */}
                  <Button asChild>
                    <LocalizedClientLink href="/store" onClick={close}>
                      <span className="sr-only">ไปที่หน้าสินค้าทั้งหมด</span>
                      เลือกดูสินค้า
                    </LocalizedClientLink>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default CartDropdown
