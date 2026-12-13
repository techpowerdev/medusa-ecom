"use client"

import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button as ShadcnButton } from "@/components/ui/button"
import { type LineLinkStatus, unlinkLineAccount } from "@lib/data/line-link"
import {
  LINE_LINK_MESSAGES,
  LINE_LINK_SUCCESS_MESSAGE,
  LINE_UNLINK_SUCCESS_MESSAGE,
  type LineLinkFailure,
  type LineLinkFlash,
  lineLinkHref,
} from "@lib/util/line-link"
import ErrorMessage from "@modules/checkout/components/error-message"

// LINE-7 (spec 11 กฎ 18, 20; Q-R60-2): ส่วน LINE ในโปรไฟล์ customer
// ไม่ผูก → `line-link-button` (หน้า LINE `intent=link` — หน้านั้นเชื่อมแล้วกลับมาพร้อม `line=linked`/`line_error=<code>`)
// ผูกแล้ว + มีรหัสผ่าน → `line-unlink-button` + AlertDialog ยืนยัน; ผูกแล้วไม่มีรหัสผ่าน → `line-unlink-blocked` (กฎ 11)
// `line-link-scope-note`: เชื่อมที่ร้านมีผลกับบัญชีร้านเท่านั้น — portal แอฟฟิลิเอตเชื่อมแยก (กฎ 20)
// ปุ่ม LINE ใช้สี/โลโก้ตาม guideline แบบเดียวกับ `line-login-button` (กฎ 17)

type Props = { countryCode: string; status: LineLinkStatus; flash: LineLinkFlash | null }

type Notice = { state: "success"; message: string } | { state: "error"; reason: LineLinkFailure }

// qa #818: `line=linked` แสดงเฉพาะเมื่อเชื่อมจริง (ปลอมผ่าน URL ไม่ได้)
const fromFlash = (flash: LineLinkFlash | null, linked: boolean): Notice | null =>
  flash?.state === "linked" && linked
    ? { state: "success", message: LINE_LINK_SUCCESS_MESSAGE }
    : flash?.state === "error"
      ? { state: "error", reason: flash.reason }
      : null

const LineLink = ({ countryCode, status, flash }: Props) => {
  const router = useRouter()
  const pathname = usePathname()
  const [notice, setNotice] = useState<Notice | null>(() => fromFlash(flash, status.linked))
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [dialogError, setDialogError] = useState<LineLinkFailure | null>(null)
  // กันกดยืนยันซ้ำก่อน state disabled ถูก render
  const submitting = useRef(false)

  // แสดงผลจากหน้า LINE ครั้งเดียว — ลบ `line`/`line_error` ออกจาก URL (reload ไม่แสดงซ้ำ); notice อยู่ใน state ต่อ
  const hasFlash = flash !== null
  useEffect(() => {
    if (hasFlash) router.replace(pathname, { scroll: false })
  }, [hasFlash, pathname, router])

  const onOpenChange = (next: boolean) => {
    if (submitting.current) return
    setDialogError(null)
    setOpen(next)
  }

  const confirmUnlink = async () => {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    setDialogError(null)
    try {
      const result = await unlinkLineAccount()
      if (result.state === "error") {
        setDialogError(result.reason)
        return
      }
      setOpen(false)
      setNotice({ state: "success", message: LINE_UNLINK_SUCCESS_MESSAGE })
      router.refresh()
    } catch {
      setDialogError("failed")
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-y-4 text-xs leading-5 font-normal w-full" data-testid="line-link-section">
      <div className="flex items-end justify-between gap-x-4">
        <div className="flex flex-col">
          {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ */}
          <span className="uppercase text-foreground">LINE</span>
          <span className="font-semibold" data-testid="line-link-status" data-linked={String(status.linked)}>
            {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ */}
            {status.linked ? "เชื่อมบัญชี LINE แล้ว" : "ยังไม่ได้เชื่อมบัญชี LINE"}
          </span>
        </div>
        <div className="shrink-0">
          {!status.linked && (
            <ShadcnButton
              asChild
              className="relative gap-0 overflow-hidden bg-line text-white before:pointer-events-none before:absolute before:inset-0 before:bg-black before:opacity-0 hover:bg-line hover:before:opacity-10 active:before:opacity-30"
            >
              <a href={lineLinkHref(countryCode)} data-testid="line-link-button">
                <Image
                  src="/images/line/line-icon.png"
                  alt=""
                  width={36}
                  height={36}
                  className="relative -ml-4 size-9 shrink-0"
                  unoptimized
                />
                <span aria-hidden="true" className="relative -my-2 w-px shrink-0 self-stretch bg-black/8" />
                {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ */}
                <span className="relative pl-4 pr-1 whitespace-nowrap">เชื่อม LINE</span>
              </a>
            </ShadcnButton>
          )}
          {status.linked && status.passwordLogin && (
            <Button variant="outline" type="button" onClick={() => onOpenChange(true)} data-testid="line-unlink-button">
              ยกเลิกการเชื่อม
            </Button>
          )}
        </div>
      </div>

      {status.linked && !status.passwordLogin && (
        // eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์
        <p className="text-muted-foreground" data-testid="line-unlink-blocked">
          บัญชีนี้เข้าสู่ระบบด้วย LINE อย่างเดียว จึงยกเลิกการเชื่อมไม่ได้
        </p>
      )}

      {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ */}
      <p className="text-muted-foreground" data-testid="line-link-scope-note">
        การเชื่อม LINE ที่นี่มีผลกับบัญชีร้านค้านี้เท่านั้น หากคุณเป็นแอฟฟิลิเอต ต้องเชื่อม LINE ที่หน้าโปรไฟล์แอฟฟิลิเอตแยกต่างหาก
      </p>

      {notice?.state === "success" && (
        <Alert data-testid="line-link-success">
          <AlertDescription>{notice.message}</AlertDescription>
        </Alert>
      )}
      {notice?.state === "error" && (
        <ErrorMessage error={LINE_LINK_MESSAGES[notice.reason]} data-testid="line-link-error" />
      )}

      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent data-testid="line-unlink-dialog">
          <AlertDialogHeader>
            {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ */}
            <AlertDialogTitle>ยกเลิกการเชื่อมบัญชี LINE?</AlertDialogTitle>
            {/* eslint-disable-next-line no-restricted-syntax -- LINE เป็นชื่อแบรนด์ */}
            <AlertDialogDescription>
              หลังยกเลิก คุณจะเข้าสู่ระบบด้วย LINE ไม่ได้จนกว่าจะเชื่อมอีกครั้ง และยังเข้าสู่ระบบด้วยอีเมลและรหัสผ่านได้ตามเดิม
            </AlertDialogDescription>
          </AlertDialogHeader>
          {dialogError && <ErrorMessage error={LINE_LINK_MESSAGES[dialogError]} data-testid="line-unlink-error" />}
          <AlertDialogFooter>
            <Button
              variant="outline"
              type="button"
              disabled={pending}
              onClick={() => onOpenChange(false)}
              data-testid="line-unlink-cancel"
            >
              ไม่ยกเลิก
            </Button>
            <Button
              variant="destructive"
              type="button"
              isLoading={pending}
              onClick={confirmUnlink}
              data-testid="line-unlink-confirm"
            >
              ยกเลิกการเชื่อม
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default LineLink
