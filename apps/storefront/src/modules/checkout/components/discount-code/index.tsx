"use client"

import { Button as LoadingButton } from "@/components/button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import React from "react"
import { Controller } from "react-hook-form"

import { applyPromotions } from "@lib/data/cart"
import { dismissPendingPromotion } from "@lib/data/pending-promo"
import { discountSchema, PROMOTION_FAILED, PROMOTION_NOT_APPLICABLE } from "@lib/forms/discount"
import { useActionForm } from "@lib/hooks/use-action-form"
import { actionErrorMessage, settleAction } from "@lib/util/action-result"
import { convertToLocale } from "@lib/util/money"
import { isCustomerCode } from "@lib/util/price-breakdown"
import {
  PROMO_CONFLICT_GROUP_BUY,
  promoConflict,
  type PublicPromotionCode,
  publicCodesForCart,
  publicCodeTerms,
} from "@lib/util/public-promotion"
import { HttpTypes } from "@medusajs/types"
import { X } from "lucide-react"
import { PendingPromoApplier } from "@modules/cart/components/pending-promo-notice/applier"
import Trash from "@modules/common/icons/trash"
import ErrorMessage from "../error-message"
import { SubmitButton } from "../submit-button"

export { PROMOTION_FAILED } from "@lib/forms/discount"
/** CORE-36 (กฎข้อ 94): ลบโค้ดล้มด้วยเหตุที่ไม่ใช่ auth — ข้อความเฉพาะการลบ ไม่ใช้ข้อความของการใส่โค้ด */
export const PROMOTION_REMOVE_FAILED = "ลบโค้ดส่วนลดไม่สำเร็จ กรุณาลองอีกครั้ง"

/**
 * CORE-4i (spec 01 กฎข้อ 72): ตั้งชุดโค้ดของ cart แล้วคืนข้อความ error ที่จะแสดง ("" = สำเร็จ)
 * `wanted` = โค้ดที่ผู้ใช้เพิ่งใส่ — Medusa ตอบ 200 แต่ไม่ใส่โค้ดที่ใช้ไม่ได้ (กฎข้อ 63b); action ที่ reject เอง → fallback
 * `onCodes` (CORE-40 กฎข้อ 98b) = รับชุดโค้ดที่อยู่ใน cart จริงหลัง action สำเร็จ
 * `onError` (CORE-N34 กฎข้อ 219c) = รับ code ของผลที่ล้ม (เช่น `"unauthorized"`) — ผู้เรียกแยกทางจาก code ไม่เทียบข้อความ
 */
export const submitPromotionCodes = async (
  codes: string[],
  wanted?: string,
  fallback: string = PROMOTION_FAILED,
  onCodes?: (codes: string[]) => void,
  onError?: (error: string) => void
): Promise<string> => {
  const result = await settleAction(applyPromotions(codes))
  if ("error" in result) {
    onError?.(result.error)
    return actionErrorMessage(result.error, fallback)
  }
  onCodes?.(result.codes)
  const code = wanted?.trim().toLowerCase()
  if (code && !result.codes.some((c) => c.toLowerCase() === code)) {
    return PROMOTION_NOT_APPLICABLE
  }
  return ""
}

/** state ของการใส่โค้ด (SFUI-26g กฎ 94 แถว 26g): error ของการใส่โค้ดผูกช่อง `code` */
type ApplyState = { fieldErrors?: { code: string } } | null

const INPUT_ID = "promotion-input"
const INPUT_ERROR_ID = `${INPUT_ID}-error`

type DiscountCodeProps = {
  cart: HttpTypes.StoreCart
  /** CORE-N32 (spec 01 กฎข้อ 214a): โค้ดสาธารณะจาก `listPublicPromotionCodes` (หน้า server อ่านครั้งเดียว) — ว่าง/ไม่ส่ง = ไม่แสดงส่วนนี้ */
  publicCodes?: PublicPromotionCode[]
  /** CORE-N33 (กฎข้อ 215a): line id → หน่วยราคาแฟลช (`flashUnitsByLine` ที่หน้ามีแล้ว) — ว่าง/ไม่ส่ง = ไม่เตือนเรื่องแฟลช */
  flashUnits?: Record<string, number>
  /** CORE-N34 (กฎข้อ 219b): code จาก cookie `_pending_promo` (หน้า server ตรวจ `PROMO_LINK_CODE` แล้ว) — notice + ใส่อัตโนมัติในสรุป */
  pendingPromo?: string
}

const DiscountCode: React.FC<DiscountCodeProps> = ({ cart, publicCodes = [], flashUnits, pendingPromo }) => {
  // CORE-N35 (spec 01 กฎข้อ 217a): isOpen = open ของ discount-dialog (controlled)
  const [isOpen, setIsOpen] = React.useState(false)
  const countId = React.useId()
  const headingId = React.useId()
  // SFUI-26g (กฎ 102d; session หลัก 2026-12-02 Q2 = ค): error ของการลบโค้ด = ระดับฟอร์ม (Alert นอก isOpen — กฎ 85)
  // error ของการใส่โค้ด = fieldErrors.code ของ action → FieldError ใต้ discount-input
  const [removeError, setRemoveError] = React.useState("")
  // CORE-36 (กฎข้อ 94): โค้ดที่กำลังลบ (แสดงสถานะ) + ref กันคลิกซ้อนใน tick เดียว ก่อน state re-render (แบบ CORE-27)
  // CORE-40 (กฎข้อ 98a): ref/สถานะเดียวกันกันทั้งการใส่และการลบ — action โค้ดค้างได้ทีละหนึ่ง
  const [removingCode, setRemovingCode] = React.useState<string | null>(null)
  // CORE-N32 (กฎข้อ 214c): โค้ดของการ์ดที่กำลังใส่ (ปุ่มนั้น isLoading) + error ใต้การ์ดนั้น — ใช้ busyRef เดียวกับฟอร์ม/การลบ
  const [applyingCode, setApplyingCode] = React.useState<string | null>(null)
  const [cardError, setCardError] = React.useState<{ code: string; message: string } | null>(null)
  // CORE-N33 (กฎข้อ 215c) + CORE-N36 (กฎข้อ 218a): โค้ดที่รอยืนยันแฟลช — ไม่ null = discount-dialog แสดง "หน้ายืนยัน" แทนฟอร์ม/รายการ
  const [confirmCode, setConfirmCode] = React.useState<string | null>(null)
  // CORE-N36 (กฎข้อ 218b): ปุ่มการ์ดถูกถอดระหว่างหน้ายืนยัน → จำ code ของการ์ดแล้ว focus ปุ่มที่ mount ใหม่เมื่อกลับหน้ารายการ
  const returnFocusCodeRef = React.useRef<string | null>(null)
  const applyButtonsRef = React.useRef(new Map<string, HTMLButtonElement>())
  const confirmCancelRef = React.useRef<HTMLButtonElement>(null)
  const busyRef = React.useRef(false)
  // CORE-N34 (กฎข้อ 219b): notice ค้างผลไว้หลัง refresh (cookie ถูกลบแล้ว prop หาย) จนกว่าจะโหลดหน้าใหม่/กดไม่ใช้; prop ใหม่ (ลิงก์ใหม่) → แทน
  const [noticeCode, setNoticeCode] = React.useState(pendingPromo)
  const [seenPending, setSeenPending] = React.useState(pendingPromo)
  if (pendingPromo !== seenPending) {
    setSeenPending(pendingPromo)
    if (pendingPromo) setNoticeCode(pendingPromo)
  }
  // CORE-N34 (กฎข้อ 219c): หน้ายืนยันเปิดจาก `pending-promo-apply` (นอก DialogTrigger) — ยกเลิก/ESC ปิดทั้งกล่องแล้วคืน focus ปุ่มนี้
  const pendingReturnRef = React.useRef<HTMLButtonElement | null>(null)
  const [confirmFromPending, setConfirmFromPending] = React.useState(false)
  // CORE-40 (กฎข้อ 98b): ชุดโค้ดจาก action ที่สำเร็จล่าสุด ผูกกับ prop `cart.promotions` ที่เห็นตอนนั้น —
  // prop เปลี่ยน (cart refresh แล้ว) = ข้อมูลใหม่กว่า → กลับไปใช้ prop
  const latestRef = React.useRef<{
    basis: HttpTypes.StoreCart["promotions"]
    codes: string[]
  } | null>(null)

  // SFUI-24c (spec 01 กฎข้อ 160): รายการและชุดโค้ดที่ส่งให้ action มีเฉพาะโค้ดที่ลูกค้าใส่เอง (กฎข้อ 158b) —
  // ส่วนลดอัตโนมัติ (flash/ซื้อกลุ่ม) ลดราคาในแถวแล้ว ไม่แสดงเป็นโค้ด
  const promotions = (cart.promotions ?? []).filter((p) => !!p.code && isCustomerCode(p.code, cart.promotions))
  const knownCodes = () => {
    const latest = latestRef.current
    if (latest && latest.basis === cart.promotions) {
      return [...latest.codes]
    }
    return promotions.filter((p) => p.code !== undefined).map((p) => p.code!)
  }
  const rememberCodes = (codes: string[]) => {
    latestRef.current = { basis: cart.promotions, codes }
  }

  const removePromotionCode = async (code: string) => {
    if (busyRef.current) {
      return
    }
    busyRef.current = true
    setRemovingCode(code)
    // CORE-34 (กฎข้อ 92): ล้าง error ของรอบก่อน (ทั้งของการใส่และการลบ) ก่อนส่ง
    setRemoveError("")
    setCardError(null)
    form.clearErrors("code")

    try {
      setRemoveError(
        await submitPromotionCodes(
          knownCodes().filter((c) => c !== code),
          undefined,
          PROMOTION_REMOVE_FAILED,
          rememberCodes
        )
      )
    } finally {
      busyRef.current = false
      setRemovingCode(null)
    }
  }

  // SFUI-26g (กฎ 94 แถว 26g): closure ฝั่ง client เป็น action ของ useActionForm — คืน state แทน setState ของ error
  const addPromotionCode = async (prev: ApplyState, formData: FormData): Promise<ApplyState> => {
    if (busyRef.current) {
      return prev
    }
    // ส่งช่องว่าง = ล้าง error ของรอบก่อนแล้วจบ (พฤติกรรมเดิมก่อน CORE-40)
    setRemoveError("")
    setCardError(null)
    // CORE-4j (กฎข้อ 73a): trim ช่องว่างหัวท้ายก่อนส่ง — ไม่แปลงตัวพิมพ์ (Medusa เทียบตัวพิมพ์)
    const code = formData.get("code")?.toString().trim()
    if (!code) {
      return null
    }
    busyRef.current = true

    let message: string
    try {
      const codes = knownCodes()
      codes.push(code)
      // CORE-4g (กฎข้อ 63b): Medusa ตอบ 200 แต่ไม่ใส่ code ที่ใช้ไม่ได้ (หมดอายุ/ไม่ตรงเงื่อนไข) — แจ้งผู้ใช้ ไม่เงียบ
      message = await submitPromotionCodes(codes, code, PROMOTION_FAILED, rememberCodes)
    } finally {
      busyRef.current = false
    }

    // ล้างช่องหลังส่งทุกครั้ง (พฤติกรรมเดิม) — setValue ไม่ตรวจ schema จึงไม่ล้าง error ที่คืนด้านล่าง
    form.setValue("code", "")
    // CORE-N35 (กฎข้อ 217f): สำเร็จ → ปิด dialog; ล้ม → เปิดค้างพร้อม error (ไม่เปิดเองถ้าลูกค้าปิดไปแล้ว)
    if (!message) {
      setIsOpen(false)
    }
    return message ? { fieldErrors: { code: message } } : null
  }

  const { form, isPending, formProps } = useActionForm({
    schema: discountSchema,
    action: addPromotionCode,
    initialState: null as ApplyState,
    defaultValues: { code: "" },
  })
  const busy = isPending || removingCode !== null || applyingCode !== null

  // CORE-N32 (กฎข้อ 214c): การ์ด "ใช้โค้ด" = ทางเดียวกับฟอร์ม (submitPromotionCodes + busyRef) — action โค้ดค้างได้ทีละหนึ่ง
  // คืนผล (null = ไม่ได้ส่งเพราะมี action ค้าง); `unauthorized` ให้ทางโค้ดจากลิงก์คง cookie (กฎข้อ 216c)
  const applyPublicCode = async (code: string): Promise<{ ok: boolean; unauthorized: boolean } | null> => {
    if (busyRef.current) {
      return null
    }
    busyRef.current = true
    setApplyingCode(code)
    setRemoveError("")
    setCardError(null)
    form.clearErrors("code")

    try {
      let unauthorized = false
      const message = await submitPromotionCodes([...knownCodes(), code], code, PROMOTION_FAILED, rememberCodes, (error) => {
        unauthorized = error === "unauthorized"
      })
      setCardError(message ? { code, message } : null)
      if (!message) {
        setIsOpen(false)
      }
      return { ok: !message, unauthorized }
    } finally {
      busyRef.current = false
      setApplyingCode(null)
    }
  }
  // กฎข้อ 213c: ตัด fixed สกุลอื่น; กฎข้อ 214d: โค้ดที่อยู่ใน cart แล้ว (ไม่สนตัวพิมพ์) → "ใช้แล้ว"
  const cards = publicCodesForCart(publicCodes, cart.currency_code)
  // CORE-N33 (กฎข้อ 215a–c): ซื้อกลุ่ม → ปุ่มทุกใบปิด; แฟลช → ยืนยันก่อน; ฟอร์มพิมพ์เองไม่เปลี่ยน (215d)
  const conflict = promoConflict({ promotions: cart.promotions, flashUnits })
  const onCardApply = (code: string) => {
    if (conflict === "flash") {
      setConfirmCode(code)
      return
    }
    applyPublicCode(code)
  }
  // CORE-N36 (กฎข้อ 218b): ยกเลิก (ปุ่ม/ESC) → กลับหน้ารายการ ไม่มี request แล้ว focus ปุ่มการ์ดเดิม
  // CORE-N34 (กฎข้อ 219c): เปิดจาก notice → ยกเลิก/ESC ปิด discount-dialog ทั้งกล่อง (code อาจไม่มีการ์ดในรายการ) — focus คืนใน onCloseAutoFocus
  const onConfirmCancel = () => {
    if (confirmFromPending) {
      setConfirmFromPending(false)
      setConfirmCode(null)
      setIsOpen(false)
      return
    }
    returnFocusCodeRef.current = confirmCode
    setConfirmCode(null)
  }
  const onPendingFlashApply = (code: string, button: HTMLButtonElement | null) => {
    if (busyRef.current) {
      return
    }
    pendingReturnRef.current = button
    setConfirmFromPending(true)
    setConfirmCode(code)
    setIsOpen(true)
  }
  // CORE-N36 (กฎข้อ 218c): ยืนยัน → กลับหน้ารายการแล้วใช้ทางเดิมของการ์ด (applyPublicCode + busyRef)
  // review #1120: ใส่ไม่สำเร็จ → focus กลับปุ่มการ์ดเดิม (ไม่ตกที่ container ของกล่อง) — effect ด้านล่างรอจน action จบ
  const onConfirmApply = async () => {
    const code = confirmCode
    const fromPending = confirmFromPending
    setConfirmCode(null)
    setConfirmFromPending(false)
    if (!code) {
      return
    }
    if (!fromPending) {
      returnFocusCodeRef.current = code
      applyPublicCode(code)
      return
    }
    // CORE-N34 (กฎข้อ 219c): ยืนยันจาก notice — ยืนยันแล้ว focus ตาม Radix (add-discount-button) ไม่กลับ notice
    pendingReturnRef.current = null
    const result = await applyPublicCode(code)
    if (result === null) {
      return
    }
    // ผลทุกแบบปิดกล่อง (error ของ code ที่ไม่มีการ์ดเห็นใน promotion-error ของสรุป — กฎข้อ 217g)
    setIsOpen(false)
    // ลบ cookie เมื่อสำเร็จ/ใช้ไม่ได้ — ไม่ลบเมื่อ unauthorized (กฎข้อ 216c); server action ที่ลบ cookie/revalidate
    // ทำให้ Next render หน้าใหม่ใน response เดียวกัน (เท่ากับ router.refresh() ไม่ต้องเรียกซ้ำ)
    if (!result.unauthorized) {
      await dismissPendingPromotion().catch(() => undefined)
      setNoticeCode(undefined)
    }
  }
  React.useEffect(() => {
    if (confirmCode !== null) {
      // ค่าเริ่มที่ปลอดภัยแบบ AlertDialog: focus ปุ่มยกเลิก
      confirmCancelRef.current?.focus()
      return
    }
    // รอ action ของการ์ดจบก่อน (ปุ่ม disabled ระหว่างส่ง focus ไม่ได้); กล่องปิดแล้ว (สำเร็จ) → Radix คืน focus เอง
    if (applyingCode !== null) {
      return
    }
    const code = returnFocusCodeRef.current
    returnFocusCodeRef.current = null
    if (code && isOpen) {
      applyButtonsRef.current.get(code)?.focus()
    }
  }, [confirmCode, applyingCode, isOpen])
  const appliedCodes = new Set((cart.promotions ?? []).flatMap((p) => (p.code ? [p.code.toLowerCase()] : [])))
  const codeError = form.formState.errors.code?.message ?? ""
  // CORE-28 (กฎข้อ 85) + CORE-N35 (กฎข้อ 217g): error ของการใส่โค้ด (ฟอร์ม/การ์ด) ยังเห็นเมื่อ dialog ปิด — แสดงในสรุปแทน
  // จนกว่าจะเปิด dialog อีกครั้ง (กลับไปเป็น FieldError ของช่อง/ใต้การ์ด); error ของการลบอยู่ในสรุปเสมอ
  const formError = removeError || (isOpen ? "" : codeError || cardError?.message || "")

  return (
    <div className="w-full bg-white flex flex-col">
      <div className="text-sm leading-[1.4rem]">
        <Dialog
          open={isOpen}
          onOpenChange={(open) => {
            setIsOpen(open)
            // เปิดครั้งถัดไปเริ่มที่หน้ารายการเสมอ
            if (!open) {
              setConfirmCode(null)
              setConfirmFromPending(false)
            }
          }}
        >
          {/* CORE-N35 (กฎข้อ 217a1): ตัวครอบเป็น div (เดิม form) — ห้าม form ครอบ trigger/Dialog เพราะ React ส่ง submit
              ผ่าน portal ขึ้น ancestor ใน React tree; form ตัวเดียวอยู่ใน DialogContent */}
          <div className="w-full mb-5" data-testid="discount-code-section">
            {/* CORE-N34 (กฎข้อ 219b; Q-R76B-5 = ก): notice โค้ดจากลิงก์ในสรุป เหนือ add-discount-button — applier ครั้งเดียวต่อ code */}
            {noticeCode && (
              <PendingPromoApplier
                key={noticeCode}
                code={noticeCode}
                busy={busy}
                onFlashApply={onPendingFlashApply}
                onDismissed={() => setNoticeCode(undefined)}
              />
            )}
            <Label className="flex gap-x-1 my-2 items-center">
              {/* SFUI-23 (spec 09 กฎ 84) + CORE-N35 (กฎข้อ 217a2): -ml-4 ให้ข้อความชิดซ้าย discount-code-section (padding/พื้นที่กดคงตาม default) */}
              <DialogTrigger asChild>
                <Button
                  variant="link"
                  className="-ml-4"
                  type="button"
                  aria-describedby={cards.length > 0 ? countId : undefined}
                  data-testid="add-discount-button"
                >
                  เพิ่มโค้ดส่วนลด
                </Button>
              </DialogTrigger>
              {/* CORE-N35 (กฎข้อ 217d; Q-R76B-4 = ก) */}
              {cards.length > 0 && (
                <span id={countId} className="text-xs text-muted-foreground" data-testid="public-promo-count">
                  มี {cards.length} โค้ดให้เลือก
                </span>
              )}
            </Label>

            {/* CORE-28 (กฎข้อ 85): error ของการลบโค้ด (และของการใส่โค้ดขณะ dialog ปิด) ต้องเห็นแม้ dialog ปิด */}
            <ErrorMessage error={formError} data-testid="promotion-error" />
          </div>

          {/* CORE-N35 (กฎข้อ 217b–c): แบบ add-address.tsx — ปุ่มปิดของเรา (ไทย) แทนปุ่มในตัวที่มี sr-only "Close";
              ไม่ autofocus ช่องกรอก (focus แรกตาม Radix = ปุ่มปิด) */}
          <DialogContent
            showCloseButton={false}
            className="max-h-[85vh] overflow-y-auto sm:max-w-md"
            data-testid="discount-dialog"
            // CORE-N36 (กฎข้อ 218b): หน้ายืนยัน — ESC = กลับหน้ารายการ, คลิกนอกกล่องไม่ปิด (แบบหน้าต่างยืนยันเดิม)
            onEscapeKeyDown={(event) => {
              if (confirmCode !== null) {
                event.preventDefault()
                onConfirmCancel()
              }
            }}
            onInteractOutside={(event) => {
              if (confirmCode !== null) {
                event.preventDefault()
              }
            }}
            // CORE-N34 (กฎข้อ 219c): ปิดจากหน้ายืนยันที่เปิดจาก notice → focus กลับ pending-promo-apply แทน add-discount-button
            onCloseAutoFocus={(event) => {
              const button = pendingReturnRef.current
              pendingReturnRef.current = null
              if (button?.isConnected) {
                event.preventDefault()
                button.focus()
              }
            }}
          >
            {confirmCode !== null ? (
              // CORE-N36 (กฎข้อ 218a): หน้ายืนยันในกล่องเดียวกัน — ชื่อ dialog เปลี่ยนตาม DialogTitle, ไม่มีปุ่มปิด, ฟอร์ม/รายการไม่อยู่ใน DOM
              <div className="grid gap-4" data-testid="public-promo-confirm">
                <DialogTitle>ใช้โค้ดแทนราคาแฟลช?</DialogTitle>
                <DialogDescription>สินค้าราคาแฟลชในตะกร้าจะกลับเป็นราคาปกติ เพราะใช้ร่วมกับโค้ดส่วนลดไม่ได้</DialogDescription>
                <div>
                  <Badge variant="secondary" className="max-w-full truncate">
                    {confirmCode}
                  </Badge>
                </div>
                <DialogFooter>
                  <Button
                    ref={confirmCancelRef}
                    variant="outline"
                    onClick={onConfirmCancel}
                    data-testid="public-promo-confirm-cancel"
                  >
                    ยกเลิก
                  </Button>
                  <Button onClick={onConfirmApply} data-testid="public-promo-confirm-apply">
                    ใช้โค้ด
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <DialogTitle>โค้ดส่วนลด</DialogTitle>
                  <DialogClose asChild>
                    <Button variant="ghost" size="icon" aria-label="ปิด" data-testid="discount-dialog-close">
                      <X />
                    </Button>
                  </DialogClose>
                </div>
                <DialogDescription className="sr-only">กรอกโค้ดที่มี หรือเลือกโค้ดของร้านแล้วกดใช้โค้ด</DialogDescription>

                <form {...formProps} className="w-full text-sm leading-[1.4rem]">
                  <div className="flex w-full items-start gap-4">
                    {/* SFUI-5c: คง div ห่อเดิมของช่อง (ความกว้างช่อง/ปุ่มเท่าเดิม) — qa D1 ของ SFUI-26g: FieldError ไม่นับในความกว้าง
                        ของคอลัมน์ (contain inline-size) จึงตัดบรรทัดตามความกว้างช่อง แทนการขยายช่องและดันปุ่มไปขวา */}
                    <div className="flex flex-col gap-1 [&_[data-slot=field-error]]:contain-inline-size">
                      <Controller
                        name="code"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid || undefined}>
                            <FieldLabel htmlFor={INPUT_ID} data-testid="discount-input-label">
                              โค้ดส่วนลด
                            </FieldLabel>
                            <Input
                              {...field}
                              id={INPUT_ID}
                              type="text"
                              autoFocus={false}
                              aria-invalid={fieldState.invalid || undefined}
                              aria-describedby={fieldState.invalid ? INPUT_ERROR_ID : undefined}
                              data-testid="discount-input"
                            />
                            {fieldState.invalid && (
                              <FieldError id={INPUT_ERROR_ID} data-testid="promotion-error">
                                {fieldState.error?.message}
                              </FieldError>
                            )}
                          </Field>
                        )}
                      />
                    </div>
                    <SubmitButton
                      variant="outline"
                      className="mt-[calc(var(--text-sm)*var(--leading-snug)+var(--spacing)*3)]"
                      disabled={busy}
                      isLoading={isPending}
                      data-testid="discount-apply-button"
                    >
                      ใช้โค้ด
                    </SubmitButton>
                  </div>
                </form>
                {/* CORE-N33 (กฎข้อ 215b) + กฎข้อ 217c: ลำดับ ฟอร์ม → conflict → รายการ */}
                {cards.length > 0 && conflict === "group_buy" && (
                  <p className="w-full text-sm text-muted-foreground" data-testid="public-promo-conflict">
                    {PROMO_CONFLICT_GROUP_BUY}
                  </p>
                )}
                {cards.length > 0 && (
                  <section className="w-full text-sm leading-[1.4rem]" data-testid="public-promo-list" aria-labelledby={headingId}>
                    {/* CORE-N35 (กฎข้อ 217c): หัวข้อในกล่อง — h3 ใต้ DialogTitle (h2) */}
                    <h3 id={headingId} className="text-sm leading-6 font-semibold mb-2">
                      เลือกโค้ดของร้าน
                    </h3>
                    <ItemGroup className="gap-2">
                      {cards.map((card) => {
                        const terms = publicCodeTerms(card)
                        const applied = appliedCodes.has(card.code.toLowerCase())
                        const error = cardError?.code === card.code ? cardError.message : ""
                        return (
                          // `Item` ใส่ data-variant/data-size ก่อน `{...props}` — ล้างทั้งคู่ (แบบ order-items-preview): e2e กฎ 79 (sfui-19)
                          // นับทุก `[data-variant][data-size]` เป็นปุ่ม แต่การ์ดไม่ใช่ปุ่ม (class ของ variant/size ยังมาจาก cva)
                          <Item
                            key={card.code}
                            role="listitem"
                            variant="outline"
                            size="sm"
                            className="flex-nowrap items-start"
                            data-variant={undefined}
                            data-size={undefined}
                            data-testid="public-promo-card"
                            data-code={card.code}
                          >
                            <ItemContent className="min-w-0">
                              <ItemTitle className="flex-wrap">
                                <Badge variant="secondary" className="max-w-full truncate" data-testid="public-promo-code">
                                  {card.code}
                                </Badge>
                                <span data-testid="public-promo-headline">{terms.headline}</span>
                              </ItemTitle>
                              {terms.details.map((detail) => (
                                <ItemDescription key={detail} data-testid="public-promo-detail">
                                  {detail}
                                </ItemDescription>
                              ))}
                              {error && <FieldError data-testid="public-promo-error">{error}</FieldError>}
                            </ItemContent>
                            <ItemActions>
                              <LoadingButton
                                variant="outline"
                                disabled={applied || busy || conflict === "group_buy"}
                                isLoading={applyingCode === card.code}
                                ref={(el) => {
                                  if (el) applyButtonsRef.current.set(card.code, el)
                                  else applyButtonsRef.current.delete(card.code)
                                }}
                                onClick={() => onCardApply(card.code)}
                                data-testid="public-promo-apply"
                              >
                                {applied ? "ใช้แล้ว" : "ใช้โค้ด"}
                              </LoadingButton>
                            </ItemActions>
                          </Item>
                        )
                      })}
                    </ItemGroup>
                  </section>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>

        {promotions.length > 0 && (
          <div className="w-full flex items-center">
            <div className="flex flex-col w-full">
              {/* SFUI-24d (spec 01 กฎข้อ 161): หัวข้อย่อย 14px/24px/600 (เดิม text-2xl) */}
              <h2 className="text-sm leading-6 font-semibold mb-2" data-testid="discount-codes-heading">
                โค้ดส่วนลดที่ใช้:
              </h2>

              {promotions.map((promotion) => {
                return (
                  <div
                    key={promotion.id}
                    className="flex items-center justify-between w-full max-w-full mb-2"
                    data-testid="discount-row"
                  >
                    <p className="flex gap-x-1 items-baseline text-sm font-medium w-4/5 pr-1">
                      <span className="truncate" data-testid="discount-code">
                        <Badge
                          variant={promotion.is_automatic ? "outline" : "secondary"}
                          className={
                            promotion.is_automatic ? "bg-green-100 text-green-700" : undefined
                          }
                        >
                          {promotion.code}
                        </Badge>{" "}
                        (
                        {promotion.application_method?.value !== undefined &&
                          promotion.application_method.currency_code !==
                            undefined && (
                            <>
                              {promotion.application_method.type ===
                              "percentage"
                                ? `${promotion.application_method.value}%`
                                : convertToLocale({
                                    amount: +promotion.application_method.value,
                                    currency_code:
                                      promotion.application_method
                                        .currency_code,
                                  })}
                            </>
                          )}
                        )
                        {/* {promotion.is_automatic && (
                          <Tooltip content="This promotion is automatically applied">
                            <InformationCircleSolid className="inline text-zinc-400" />
                          </Tooltip>
                        )} */}
                      </span>
                    </p>
                    {!promotion.is_automatic && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="ลบโค้ดส่วนลดออกจากคำสั่งซื้อ"
                        disabled={busy}
                        aria-busy={removingCode === promotion.code}
                        onClick={() => {
                          if (!promotion.code) {
                            return
                          }

                          removePromotionCode(promotion.code)
                        }}
                        data-testid="remove-discount-button"
                      >
                        <Trash />
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default DiscountCode
