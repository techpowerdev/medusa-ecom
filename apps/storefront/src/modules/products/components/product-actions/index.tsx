"use client"

import { addToCart } from "@lib/data/cart"
import { useIntersection } from "@lib/hooks/use-in-view"
import { notifyCartUpdated } from "@lib/util/cart-events"
import {
  ADD_TO_CART_FAILED,
  ADD_TO_CART_REJECTED,
  ADD_TO_CART_RETRY,
} from "@lib/util/add-to-cart-error"
import { actionErrorMessage } from "@lib/util/action-result"
import { isVariantInStock, stockCap } from "@lib/util/inventory"
import {
  clampLineItemQuantity,
  pdpQuantityOptions,
} from "@lib/util/pending-add-to-cart"
import {
  forgetPdpQuantity,
  pdpQuantityStorage,
  rememberPdpQuantity,
  takePdpQuantity,
} from "@lib/util/pdp-quantity-memo"
import { isRedirectError } from "next/dist/client/components/redirect-error"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@/components/button"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import ErrorMessage from "@modules/checkout/components/error-message"
import Divider from "@modules/common/components/divider"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import { findVariantByOptions, optionsAsKeymap } from "@lib/util/product-variant-options"
import { useParams, usePathname } from "next/navigation"
import { FormEvent, useEffect, useId, useMemo, useRef, useState } from "react"
import ProductPrice from "../product-price"
import FlashSale, { useFlashOffer } from "../flash-sale"
import FlashQtySplit from "../flash-sale/qty-split"
import FlashCustomerLimit from "../flash-sale/customer-limit"
import { flashQtySplit, pdpFlashRights } from "@lib/util/flash-sale"
import { pdpCustomerLimit } from "@lib/util/flash-allowance"
import MobileActions from "./mobile-actions"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  disabled?: boolean
}

const getDefaultVariant = (product: HttpTypes.StoreProduct) =>
  product.variants?.find(isVariantInStock) ?? product.variants?.[0]

export default function ProductActions({
  product,
  region,
  disabled,
}: ProductActionsProps) {
  const pathname = usePathname()
  // Preselected on the server so the form posts a valid variant without JavaScript.
  // The page is statically rendered, so `?v_id=` is applied after hydration.
  const [options, setOptions] = useState<Record<string, string | undefined>>(
    () => optionsAsKeymap(getDefaultVariant(product)?.options ?? null) ?? {}
  )
  const [isUrlVariantApplied, setIsUrlVariantApplied] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  // CORE-24 (กฎข้อ 59): จำนวนที่เลือก — โหมด JS ส่งผ่าน addToCart; SFUI-16d (spec 09 กฎ 47): Select ไม่มี `name`
  // → ฟอร์ม no-JS ไม่ส่ง quantity และ route /<cc>/cart/add ได้จำนวน 1 (clampLineItemQuantity)
  const [pickedQuantity, setQuantity] = useState(1)
  const quantityId = useId()
  // qa #134 D-1: addToCart ล้ม (เช่นจำนวนเกิน stock) → แสดงข้อความไทย และปลด isAdding ให้ปุ่ม/ตัวเลือกใช้ต่อได้
  const [addError, setAddError] = useState<string | null>(null)
  const countryCode = useParams().countryCode as string

  const selectedVariant = useMemo(
    () => findVariantByOptions(product.variants, options),
    [product.variants, options]
  )

  // update the options when a variant is selected
  const setOptionValue = (optionId: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  //check if the selected options produce a valid variant
  const isValidVariant = !!selectedVariant

  // CORE-25 (กฎข้อ 78): ใช้ `v_id` จาก URL ครั้งเดียวต่อสินค้า — RSC refresh (เช่นหลัง add-to-cart) ส่ง `product`
  // object ใหม่มาได้ขณะที่ URL ยังเป็น `v_id` ของตัวเลือกก่อนหน้า (URL ยังไม่เปลี่ยน) ถ้าใช้ซ้ำจะรีเซ็ตตัวเลือกของลูกค้า
  const urlVariantAppliedFor = useRef<string | null>(null)

  useEffect(() => {
    if (urlVariantAppliedFor.current === product.id) {
      return
    }
    urlVariantAppliedFor.current = product.id

    const variantId = new URLSearchParams(window.location.search).get("v_id")
    const variant = product.variants?.find((v) => v.id === variantId)
    if (variant) {
      setOptions(optionsAsKeymap(variant.options) ?? {})
    }
    // CORE-111 (กฎข้อ 172): กลับมาหลัง login → จำนวนที่เลือกก่อนกดเพิ่มลงตะกร้า (สินค้า/variant เดิม ใช้ครั้งเดียว)
    const mountedVariant =
      variant ?? product.variants?.find(isVariantInStock) ?? product.variants?.[0]
    const remembered = mountedVariant?.id
      ? takePdpQuantity(pdpQuantityStorage(), {
          productId: product.id,
          variantId: mountedVariant.id,
        })
      : null
    if (remembered !== null) {
      setQuantity(remembered)
    }
    setIsUrlVariantApplied(true)
  }, [product.id, product.variants])

  useEffect(() => {
    if (!isUrlVariantApplied) {
      return
    }

    const params = new URLSearchParams(window.location.search)
    const value = isValidVariant ? selectedVariant?.id : null

    if (params.get("v_id") === value) {
      return
    }

    if (value) {
      params.set("v_id", value)
    } else {
      params.delete("v_id")
    }

    // FS-N7 (spec 03 กฎข้อ 60): เปลี่ยนแค่ query ของหน้า static เดิม → History API ของ browser (Next sync usePathname/useSearchParams ให้)
    // ไม่ใช่ router.replace — navigation นั้นยิง RSC ที่ commit ช้าได้ (คิวหลัง server action ข้อมูลแฟลช) และ tree ที่ server ตอบไม่ตรงกับที่
    // คาดทำให้ Next retry ด้วย scroll ค่าเริ่ม (ไม่สน `scroll: false`) → หน้ากลับขึ้นบนสุดหลังผู้ใช้เลื่อนลง แถบปุ่มมือถือหาย
    window.history.replaceState(null, "", pathname + "?" + params.toString())
  }, [selectedVariant, isValidVariant, isUrlVariantApplied])

  const inStock = useMemo(
    () => isVariantInStock(selectedVariant),
    [selectedVariant]
  )

  // CORE-N22 (spec 01 กฎข้อ 202b): ตัวเลือก 1..min(10, สต็อก) ของ variant ที่ managed/ไม่ backorder — เปลี่ยน variant (หรือจำนวนที่จำข้าม login)
  // เกินเพดาน → จำนวนที่แสดง/ส่งคือเพดาน (คำนวณตอน render ไม่ setState ใน effect); สต็อก 0 → ไม่มีตัวเลือก (ปุ่มสินค้าหมดเดิม);
  // backend ตรวจซ้ำตอน addToCart
  const quantityOptions = pdpQuantityOptions(stockCap(selectedVariant))
  const maxQuantity = quantityOptions.at(-1)
  const quantity = maxQuantity !== undefined ? Math.min(pickedQuantity, maxQuantity) : pickedQuantity

  const flash = useFlashOffer(
    product,
    region,
    isValidVariant ? selectedVariant : undefined
  )
  // FS-33 (spec 03 กฎข้อ 38a): สิทธิ์/cap ของ flash ไม่ปิดปุ่มและไม่จำกัดตัวเลือกจำนวน — ส่วนที่เกินคิดราคาปกติ (กฎข้อ 35)
  // ปุ่ม disabled เฉพาะสต็อก inventory/variant ไม่ครบ/สถานะรอข้อมูล flash (กฎข้อ 21a)
  const canBuy = inStock
  // FS-23 (กฎข้อ 28c): สิทธิ์ต่อคนที่เหลือหักจำนวนในตะกร้าของแคมเปญเดียวกันแล้ว → ค่า S ของกฎข้อ 38
  const customerLimit = pdpCustomerLimit(
    flash.offer,
    flash.allowances,
    isValidVariant ? selectedVariant?.id : undefined,
    flash.cartLines
  )
  const rights = pdpFlashRights(flash.offer, customerLimit)
  // กฎข้อ 38b (Q-R52-2 = ก): S = 0 → ราคาปกติ ไม่มีราคา flash/ขีดฆ่า; กฎข้อ 38c: 0 < S < n → flash-qty-split
  const regularPrice = rights?.units === 0
  const qtySplit = flashQtySplit(rights?.units, quantity)

  const actionsRef = useRef<HTMLDivElement>(null)

  const inView = useIntersection(actionsRef, "0px")

  // CORE-27 (กฎข้อ 83): กันยิงซ้อนแบบ synchronous — `isAdding` เป็น state จึงยังไม่อัปเดตในคลิกที่สองของ tick เดียว
  const addInFlight = useRef(false)

  // add the selected variant to the cart
  const handleAddToCart = async () => {
    if (!selectedVariant?.id || addInFlight.current) return null

    addInFlight.current = true
    setIsAdding(true)
    setAddError(null)
    // CORE-111 (กฎข้อ 172): ยังไม่ login → addToCart redirect ไปหน้า login แล้วกลับหน้านี้ — จำจำนวนไว้ให้ PDP ตอน mount
    const storage = pdpQuantityStorage()
    rememberPdpQuantity(storage, {
      productId: product.id,
      variantId: selectedVariant.id,
      quantity,
    })

    // PAY-36 (spec 06 กฎข้อ 36c): ห้ามห่อด้วย settleAction — จะกลืน redirect error ของทางไป login (กฎข้อ 172 spec 01)
    try {
      const result = await addToCart({
        variantId: selectedVariant.id,
        quantity,
        countryCode,
        // CORE-104 (spec 01 กฎข้อ 165a): ยังไม่ login → หน้า login พก return_to = หน้านี้ (+ query เช่น v_id) — server ตรวจด้วย safeReturnTo
        returnTo: `${window.location.pathname}${window.location.search}`,
      })
      forgetPdpQuantity(storage)
      if (result && "error" in result) {
        // ADD_TO_CART_REJECTED = backend ปฏิเสธ (เกินสต็อก ฯลฯ), unauthorized = ให้เข้าสู่ระบบใหม่, failed = ระบบล้ม → ลองใหม่
        setAddError(
          result.error === ADD_TO_CART_REJECTED
            ? ADD_TO_CART_FAILED
            : actionErrorMessage(result.error, ADD_TO_CART_RETRY)
        )
      } else {
        notifyCartUpdated()
      }
    } catch (error) {
      // redirect ไปหน้า login → ปล่อยให้ Next นำทาง ไม่ล้างจำนวนที่จำ ไม่แสดง error; reject อื่น (request ของ action ล้ม) = ระบบล้ม
      if (!isRedirectError(error)) {
        forgetPdpQuantity(storage)
        setAddError(ADD_TO_CART_RETRY)
      }
    } finally {
      addInFlight.current = false
      setIsAdding(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    handleAddToCart()
  }

  return (
    <>
      <div className="flex flex-col gap-y-2" ref={actionsRef}>
        <form
          method="post"
          action={`/${countryCode}/cart/add`}
          onSubmit={handleSubmit}
          className="flex flex-col gap-y-2"
          {...{
            toolname: "add_to_cart",
            tooldescription:
              "Add the selected product variant to the shopping cart",
          }}
        >
          <input type="hidden" name="product_id" value={product.id} />
          <input
            type="hidden"
            name="variant_id"
            value={isValidVariant ? selectedVariant?.id ?? "" : ""}
          />
          <div>
            {(product.variants?.length ?? 0) > 1 && (
              <div className="flex flex-col gap-y-4">
                {(product.options || []).map((option) => {
                  return (
                    <div key={option.id}>
                      <OptionSelect
                        option={option}
                        current={options[option.id]}
                        updateOption={setOptionValue}
                        title={option.title ?? ""}
                        name={`options[${option.id}]`}
                        data-testid="product-options"
                        disabled={!!disabled || isAdding}
                      />
                    </div>
                  )
                })}
                <Divider />
              </div>
            )}
          </div>

          <ProductPrice
            product={product}
            variant={selectedVariant}
            struck={!!flash.offer && !regularPrice}
          />

          <FlashSale {...flash} regularPrice={regularPrice} soldOut={rights?.reason === "sold_out"} inStock={canBuy} />

          {/* SFUI-16d (spec 09 กฎ 40b, 45, 47; ADR-033): Field + Select ของ shadcn ตามตัวอย่าง docs — label เหนือ trigger (vertical),
              controlled ด้วย quantity; ไม่มี name (no-JS ส่งจำนวน 1 เสมอ — กฎ 47a) */}
          <Field>
            <FieldLabel
              htmlFor={quantityId}
              data-testid="product-quantity-select-label"
            >
              จำนวน
            </FieldLabel>
            <Select
              value={String(quantity)}
              onValueChange={(value) =>
                setQuantity(clampLineItemQuantity(value))
              }
              disabled={
                !canBuy ||
                !selectedVariant ||
                !isValidVariant ||
                !!disabled ||
                isAdding
              }
            >
              <SelectTrigger
                id={quantityId}
                data-testid="product-quantity-select"
                data-value={String(quantity)}
              >
                <SelectValue>{quantity}</SelectValue>
              </SelectTrigger>
              <SelectContent data-testid="product-quantity-select-options">
                {quantityOptions.map((q) => (
                  <SelectItem
                    key={q}
                    value={String(q)}
                    data-testid="product-quantity-select-option"
                    data-value={String(q)}
                  >
                    {q}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <FlashQtySplit split={qtySplit} />
          <FlashCustomerLimit limit={customerLimit} reason={rights?.reason} inStock={canBuy} />

          {selectedVariant && isValidVariant && (
            <p
              className="text-xs leading-5 font-normal text-muted-foreground"
              data-testid="product-availability"
            >
              {canBuy ? "มีสินค้า" : "สินค้าหมด"}
            </p>
          )}

          <Button
            type="submit"
            disabled={
              !canBuy ||
              !selectedVariant ||
              !!disabled ||
              isAdding ||
              !isValidVariant ||
              flash.loading
            }
            // FS-16 (กฎข้อ 21a): รอข้อมูล flash (sold_out/remaining) ก่อนให้กด
            aria-busy={flash.loading}
            className="w-full"
            isLoading={isAdding}
            data-testid="add-product-button"
          >
            {!selectedVariant
              ? "เลือกตัวเลือกสินค้า"
              : !canBuy || !isValidVariant
              ? "สินค้าหมด"
              : "เพิ่มลงตะกร้า"}
          </Button>
          {/* SFUI-21e (spec 09 กฎ 74 (a)): error ของการกระทำ "เพิ่มลงตะกร้า" = Alert ผ่าน ErrorMessage */}
          <ErrorMessage error={addError} data-testid="add-to-cart-error" />
        </form>
        <MobileActions
          product={product}
          variant={selectedVariant}
          options={options}
          updateOptions={setOptionValue}
          inStock={canBuy}
          isValidVariant={!!isValidVariant}
          flashOffer={regularPrice ? null : flash.offer}
          flashLoading={flash.loading}
          handleAddToCart={handleAddToCart}
          isAdding={isAdding}
          // CORE-25 (กฎข้อ 78): แสดงเฉพาะเมื่อรู้แน่ว่าฟอร์มหลักพ้นจอ — SSR/ก่อน hydrate แถบเคยทับปุ่มเพิ่มลงตะกร้าหลัก
          show={inView === false}
          optionsDisabled={!!disabled || isAdding}
          error={addError}
        />
      </div>
    </>
  )
}
