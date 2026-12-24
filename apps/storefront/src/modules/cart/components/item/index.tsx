"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FieldError } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { updateLineItem } from "@lib/data/cart"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import { cartQuantityOptions } from "@lib/util/cart-quantity-options"
import { stockNotice } from "@lib/util/inventory"
import {
  INSUFFICIENT_INVENTORY,
  INSUFFICIENT_INVENTORY_MESSAGE,
} from "@lib/util/insufficient-inventory"
import { PricedPromotion } from "@lib/util/price-breakdown"
import { HttpTypes } from "@medusajs/types"
import AccountLink from "@modules/common/components/account-link"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemUnitPrice from "@modules/common/components/line-item-unit-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import { useEffect, useRef, useState } from "react"

export const UPDATE_QUANTITY_FAILED = "แก้ไขจำนวนสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"

/**
 * CORE-4i (spec 01 กฎข้อ 72): แก้จำนวนแล้วคืนข้อความ error ที่จะแสดง (null = สำเร็จ); action ที่ reject เอง → fallback
 * CORE-48 (กฎข้อ 106): stock ไม่พอ → INSUFFICIENT_INVENTORY_MESSAGE (ไม่ตรวจ stock ฝั่ง storefront เอง)
 * CORE-N4 (กฎข้อ 185c): `signIn` = ผลเป็น `unauthorized` (ตัดสินจาก code ไม่เทียบข้อความ) → แสดงลิงก์ "เข้าสู่ระบบ" ใต้ข้อความ
 */
export const changeLineQuantity = async (
  lineId: string,
  quantity: number
): Promise<{ message: string; signIn: boolean } | null> => {
  const result = await settleAction(updateLineItem({ lineId, quantity }))
  if (!("error" in result)) {
    return null
  }
  return {
    message:
      result.error === INSUFFICIENT_INVENTORY
        ? INSUFFICIENT_INVENTORY_MESSAGE
        : actionErrorMessage(result.error, UPDATE_QUANTITY_FAILED),
    signIn: result.error === "unauthorized",
  }
}

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  type?: "full" | "preview"
  currencyCode: string
  /** SFUI-24c (กฎข้อ 159): promotions ของ cart — ราคาต่อชิ้นหักเฉพาะส่วนลดอัตโนมัติ */
  promotions?: PricedPromotion[] | null
  /** FS-34 (spec 03 กฎข้อ 39): หน่วยราคา flash ของ line จาก allocation (แทนคำเตือนเกินโควตา/สิทธิ์ของกฎข้อ 20b, 26b) */
  flashUnits?: number
  /** CORE-N22 (spec 01 กฎข้อ 202c–e): เพดานตามสต็อกของ variant (`stockCap`) — null/ไม่ส่ง = ไม่จำกัด (อ่านสต็อกล้ม = พฤติกรรมเดิม) */
  stockCap?: number | null
}

const Item = ({
  item,
  type = "full",
  currencyCode,
  promotions,
  flashUnits,
  stockCap = null,
}: ItemProps) => {
  const notice = stockNotice(item.quantity, stockCap)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<Awaited<ReturnType<typeof changeLineQuantity>>>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const changeQuantity = async (quantity: number) => {
    setError(null)
    setUpdating(true)

    setError(await changeLineQuantity(item.id, quantity))
    setUpdating(false)
  }

  // CORE-105 (qa #725 D-1): Radix คืน focus ให้ trigger ตอนเมนูปิด แต่ตอนนั้น trigger disabled อยู่ → focus หลุดไป body
  // หลังอัปเดตเสร็จ (trigger enable แล้ว) คืน focus ให้ trigger เฉพาะเมื่อ focus ยังไม่ได้อยู่ที่อื่น — ไม่ดึง focus จากที่ผู้ใช้ย้ายไป
  const wasUpdating = useRef(false)
  useEffect(() => {
    if (wasUpdating.current && !updating) {
      const active = document.activeElement
      if (!active || active === document.body) triggerRef.current?.focus()
    }
    wasUpdating.current = updating
  }, [updating])

  // CORE-47 (กฎข้อ 105): /cart < small แต่ละ line เป็นการ์ด — render ครั้งเดียว `tr` เป็น grid 3 คอลัมน์ (รูป | ชื่อ/จำนวน | ราคา)
  // แล้ว `td` เป็น block: รูป row-span 2 ซ้าย, ชื่อ + ตัวเลือก col-span 2 ใช้ความกว้างที่เหลือ, บรรทัดล่าง = ปุ่มลบ/จำนวน + ราคาชิดขวา
  // SFUI-24c (กฎข้อ 159a): ไม่มียอดรวมต่อแถว — ราคาต่อชิ้นอยู่คอลัมน์สุดท้าย (ตำแหน่งเดิมของราคารวม) ทุกขนาดจอ
  // class ของการ์ดอยู่ใต้ `type === "full"` และเป็น `max-small:` (preview เท่าเดิม); ≥ small มีเฉพาะความกว้างของกล่องปุ่มลบ + จำนวน (CORE-115/119 ด้านล่าง)
  const card = type === "full"

  return (
    <TableRow
      className={cn("w-full", {
        "max-small:grid max-small:grid-cols-[auto_minmax(0,1fr)_auto] max-small:items-center":
          card,
      })}
      data-testid="product-row"
      // EV-29a (spec 02 กฎข้อ 44): e2e หา line ด้วย attribute แทนข้อความ
      data-line-id={item.id}
      data-requires-shipping={String(item.requires_shipping)}
    >
      {/* CORE-42 (กฎข้อ 100a): < small ลด padding ของช่องรูป/ชื่อสินค้า/จำนวน ให้คอลัมน์ "รวม" อยู่ในจอ 375 (รวมยอดหลักหมื่นมีทศนิยม — qa #278 D-1) — ≥ small คงเดิม
          SFUI-5c: shadcn TableCell เริ่มที่ p-2 — ทุก cell ใส่ p-4 เดิมของ shim เอง (spec 09 กฎ 21, core-42/47)
          SFUI-6: shadcn TableCell ตั้ง whitespace-nowrap ซึ่ง Table.Cell เดิมไม่มี — ทุก cell ใส่ whitespace-normal ให้ข้อความยาวตัดบรรทัดเท่าเดิม (กฎ 19) */}
      <TableCell
        className={cn("whitespace-normal pl-0! p-4 pr-2 small:pr-4 w-24", {
          "max-small:block max-small:w-auto max-small:row-span-2": card,
        })}
      >
        <LocalizedClientLink
          href={`/products/${item.product_handle}`}
          className={cn("flex", {
            "w-16": type === "preview",
            "small:w-24 w-12": type === "full",
          })}
        >
          <Thumbnail
            thumbnail={item.thumbnail}
            images={item.variant?.product?.images}
            size="square"
          />
        </LocalizedClientLink>
      </TableCell>

      <TableCell
        className={cn("whitespace-normal p-4 text-left px-2 small:px-4", {
          "max-small:block max-small:col-span-2 max-small:min-w-0 max-small:break-words":
            card,
          // CORE-105 (กฎข้อ 166a): preview (items-table ของ checkout) — ชื่อคำเดียวยาวตัดในเซลล์ทุกความกว้าง
          // (`anywhere` ลด min-content ของเซลล์ ตารางจึงไม่ดันคอลัมน์ราคาออกนอกจอ; `break-words` ไม่ลด min-content)
          "min-w-0 [overflow-wrap:anywhere]": type === "preview",
        })}
      >
        <p
          className="text-sm leading-[1.4rem] font-medium text-foreground"
          data-testid="product-title"
        >
          {item.product_title}
        </p>
        <LineItemOptions variant={item.variant} data-testid="product-variant" />
      </TableCell>

      {type === "full" && (
        <TableCell
          className={cn("whitespace-normal p-4 px-2 small:px-4", {
            "max-small:block max-small:min-w-0 max-small:pt-0": card,
          })}
        >
          {/* qa #142 D-2 (CORE-19c): `contents!` ให้ปุ่มลบและข้อความ error เป็น flex item ของแถวนี้ — error ขึ้นบรรทัดใหม่กว้างเต็มเซลล์
              (SFUI-21d: FieldError 14px — `w-max min-w-28 max-w-full` แทน `w-28` เดิมที่บีบเป็น 3 บรรทัด: ไม่มี error กว้าง 112px เท่าเดิม (core-42),
              มี error กล่องกว้างตามข้อความแต่ไม่เกินเซลล์)
              CORE-115 (กฎข้อ 176): max-w-full (%) ไม่จำกัดความกว้างขั้นต่ำของเซลล์ตาราง — ≥ small จำกัดด้วยความกว้างคงที่ให้ error ตัดบรรทัด
              (ไม่ดันคอลัมน์ราคาออกนอกตาราง); < small แถวเป็นการ์ด (block) max-w-full ใช้ได้
              CORE-119 (กฎข้อ 180): small–ก่อน medium (1024–1279) 192px — ราคาต่อชิ้น 6 หลัก + error ยาวสุดไม่ล้นตาราง; ≥ medium คง 256px */}
          <div className="flex flex-wrap gap-2 items-center w-max min-w-28 max-w-full small:max-w-48 medium:max-w-64">
            <DeleteButton
              id={item.id}
              itemTitle={item.product_title ?? undefined}
              className="contents!"
              data-testid="product-delete-button"
            />
            {/* SFUI-16c (spec 09 กฎ 40b, 45; ADR-033): Select ของ shadcn ประกอบตามตัวอย่าง docs — ไม่มี label ที่มองเห็น → ไม่มี Field,
                aria-label ไทย; controlled ด้วย item.quantity (server action ปฏิเสธ → ค่าคงเดิม) และ Radix เรียก onValueChange เฉพาะเมื่อค่าเปลี่ยน
                CORE-N22 (กฎข้อ 202c–d แทน 102b): 1..min(10, สต็อก) + จำนวนจริงของ line; สต็อก 0 → disabled (ปุ่มลบยังใช้ได้) — Medusa ตรวจซ้ำตอนแก้จำนวน */}
            {/* CORE-105 (กฎข้อ 166b): disabled ระหว่างอัปเดต (เลือกจนได้ผลของ action) — กันเลือกซ้อนระหว่างรอ; spinner คงเดิม */}
            <Select
              disabled={updating || stockCap === 0}
              value={String(item.quantity)}
              onValueChange={(value) => changeQuantity(parseInt(value))}
            >
              <SelectTrigger
                ref={triggerRef}
                aria-label="จำนวน"
                data-testid="product-select-button"
                data-value={String(item.quantity)}
              >
                <SelectValue placeholder="เลือก...">
                  {item.quantity}
                </SelectValue>
              </SelectTrigger>
              <SelectContent data-testid="product-select-button-options">
                {cartQuantityOptions(item.quantity, stockCap).map((quantity) => (
                  <SelectItem
                    value={String(quantity)}
                    key={quantity}
                    data-testid="product-select-button-option"
                    data-value={String(quantity)}
                  >
                    {quantity}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* SFUI-26j (กฎ 105): Spinner ของ shadcn — size-4 = 16px เท่า icon เดิม */}
            {updating && <Spinner aria-label="กำลังโหลด" className="motion-reduce:animate-none" />}
          </div>
          {/* CORE-N22 (spec 01 กฎข้อ 202d): ข้อความในแถว = FieldError ตามกฎ 74 (b) ของ spec 09 */}
          {notice && <FieldError data-testid="cart-item-stock-notice">{notice}</FieldError>}
          {/* SFUI-21d (spec 09 กฎ 74 (b)): error ในเซลล์ของแถว = FieldError (inline) */}
          {error && <FieldError data-testid="product-error-message">{error.message}</FieldError>}
          {/* CORE-N4 (กฎข้อ 185): 401 → ลิงก์ login ที่กลับหน้าเดิม (AccountLink ของ CORE-103) ใต้ข้อความ; CORE-N6 (กฎข้อ 187a): สูง ≥ 24px;
              CORE-N10 (กฎข้อ 190): mt-2 = 8px เท่า checkout — outline ตอน focus ไม่แตะข้อความ error */}
          {error?.signIn && (
            <AccountLink data-testid="sign-in-again-link" className="mt-2 flex min-h-6 w-fit items-center text-sm underline">
              เข้าสู่ระบบ
            </AccountLink>
          )}
        </TableCell>
      )}

      <TableCell
        className={cn("whitespace-normal p-4 pr-0!", {
          "max-small:block max-small:pl-2 max-small:pt-0 max-small:whitespace-nowrap":
            card,
        })}
      >
        {/* SFUI-24c (กฎข้อ 159a): preview แสดง "ราคาต่อชิ้น × จำนวน" ทุก qty; /cart จำนวนคือ select (ไม่มี × n ซ้ำ) */}
        <LineItemUnitPrice
          item={item}
          promotions={promotions}
          style="tight"
          currencyCode={currencyCode}
          showQuantity={type === "preview"}
          flashUnits={flashUnits}
        />
      </TableCell>
    </TableRow>
  )
}

export default Item
