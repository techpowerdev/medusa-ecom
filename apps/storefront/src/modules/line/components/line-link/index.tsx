"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { type LineLinkStatus, unlinkLineAccount } from "@lib/data/line-link"
import {
  LINE_LINK_MESSAGES,
  LINE_LINK_SCOPE_NOTES,
  LINE_LINK_SUCCESS_MESSAGE,
  LINE_UNLINK_SUCCESS_MESSAGE,
  type LineLinkActor,
  type LineLinkFailure,
  type LineLinkFlash,
  lineLinkHref,
} from "@lib/util/line-link"
import ErrorMessage from "@modules/checkout/components/error-message"
import LineButton from "@modules/line/components/line-button"

// LINE-7 (spec 11 กฎ 18, 20; Q-R60-2): ส่วน LINE ในโปรไฟล์ customer
// ไม่ผูก → `line-link-button` (หน้า LINE `intent=link` — หน้านั้นเชื่อมแล้วกลับมาพร้อม `line=linked`/`line_error=<code>`)
// ผูกแล้ว + มีรหัสผ่าน → `line-unlink-button` + AlertDialog ยืนยัน; ผูกแล้วไม่มีรหัสผ่าน → `line-unlink-blocked` (กฎ 11)
// `line-link-scope-note`: เชื่อมที่ร้านมีผลกับบัญชีร้านเท่านั้น — portal แอฟฟิลิเอตเชื่อมแยก (กฎ 20)
// ปุ่ม LINE ใช้สี/โลโก้ตาม guideline แบบเดียวกับ `line-login-button` (กฎ 17 — `LineButton` ตัวเดียวกัน, LINE-8b)
// LINE-8b: `actor="affiliate"` = Profile ของ portal — testid prefix `affiliate-` (กฎ 18), หน้า LINE ของ portal, scope note ของ portal,
// ยกเลิกด้วย `/affiliate/me/line` (session `_affiliate_jwt`)

type Props = { countryCode: string; status: LineLinkStatus; flash: LineLinkFlash | null; actor?: LineLinkActor }

type Notice = { state: "success"; message: string } | { state: "error"; reason: LineLinkFailure }

// qa #818: `line=linked` แสดงเฉพาะเมื่อเชื่อมจริง (ปลอมผ่าน URL ไม่ได้)
const fromFlash = (flash: LineLinkFlash | null, linked: boolean): Notice | null =>
  flash?.state === "linked" && linked
    ? { state: "success", message: LINE_LINK_SUCCESS_MESSAGE }
    : flash?.state === "error"
      ? { state: "error", reason: flash.reason }
      : null

const LineLink = ({ countryCode, status, flash, actor = "customer" }: Props) => {
  // กฎ 18: testid ของ portal ขึ้นต้นด้วย `affiliate-`
  const tid = (id: string) => (actor === "affiliate" ? `affiliate-${id}` : id)
  const router = useRouter()
  const pathname = usePathname()
  const [notice, setNotice] = useState<Notice | null>(() => fromFlash(flash, status.linked))
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [dialogError, setDialogError] = useState<LineLinkFailure | null>(null)
  // กันกดยืนยันซ้ำก่อน state disabled ถูก render
  const submitting = useRef(false)
  // SFUI-N20 (spec 09 กฎ 133): ปุ่มเปิดไม่ใช่ AlertDialogTrigger (dialog อยู่ท้ายส่วน) → คืน focus เองตอนปิด
  const unlinkButtonRef = useRef<HTMLButtonElement>(null)
  // SFUI-N21 (กฎ 135a): ยกเลิกสำเร็จ → ปุ่มเปิดหายหลัง router.refresh (focus จะตก body) → ปิด dialog แล้ว focus ข้อความสำเร็จแทน
  const successRef = useRef<HTMLDivElement>(null)
  const unlinked = useRef(false)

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
      const result = await unlinkLineAccount(actor)
      if (result.state === "error") {
        setDialogError(result.reason)
        return
      }
      unlinked.current = true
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
    <div className="flex flex-col gap-y-4 text-xs leading-5 font-normal w-full" data-testid={tid("line-link-section")}>
      <div className="flex items-end justify-between gap-x-4">
        <div className="flex flex-col">
          <span className="uppercase text-foreground">LINE</span>
          <span className="font-semibold" data-testid={tid("line-link-status")} data-linked={String(status.linked)}>
            {status.linked ? "เชื่อมบัญชี LINE แล้ว" : "ยังไม่ได้เชื่อมบัญชี LINE"}
          </span>
        </div>
        <div className="shrink-0">
          {!status.linked && (
            <LineButton href={lineLinkHref(countryCode, actor)} testId={tid("line-link-button")} label="เชื่อม LINE" />
          )}
          {status.linked && status.passwordLogin && (
            <Button
              ref={unlinkButtonRef}
              variant="outline"
              type="button"
              onClick={() => onOpenChange(true)}
              data-testid={tid("line-unlink-button")}
            >
              ยกเลิกการเชื่อม
            </Button>
          )}
        </div>
      </div>

      {status.linked && !status.passwordLogin && (
        <p className="text-muted-foreground" data-testid={tid("line-unlink-blocked")}>
          บัญชีนี้เข้าสู่ระบบด้วย LINE อย่างเดียว จึงยกเลิกการเชื่อมไม่ได้
        </p>
      )}

      <p className="text-muted-foreground" data-testid={tid("line-link-scope-note")}>
        {LINE_LINK_SCOPE_NOTES[actor]}
      </p>

      {notice?.state === "success" && (
        <Alert ref={successRef} tabIndex={-1} data-testid={tid("line-link-success")}>
          <AlertDescription>{notice.message}</AlertDescription>
        </Alert>
      )}
      {notice?.state === "error" && (
        <ErrorMessage error={LINE_LINK_MESSAGES[notice.reason]} data-testid={tid("line-link-error")} />
      )}

      <AlertDialog open={open} onOpenChange={onOpenChange}>
        {/* SFUI-N20 (กฎ 133): focus เข้า dialog ที่ AlertDialogCancel (Radix) และปิดแล้วคืน focus ปุ่มเปิด แบบ CORE-N33 (review #1106)
            SFUI-N21 (กฎ 135a): ปิดเพราะยกเลิกสำเร็จ → focus ข้อความสำเร็จ (ปุ่มเปิดกำลังจะหาย) */}
        <AlertDialogContent
          data-testid={tid("line-unlink-dialog")}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (unlinked.current) {
              unlinked.current = false
              successRef.current?.focus()
            } else {
              unlinkButtonRef.current?.focus()
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>ยกเลิกการเชื่อมบัญชี LINE?</AlertDialogTitle>
            <AlertDialogDescription>
              หลังยกเลิก คุณจะเข้าสู่ระบบด้วย LINE ไม่ได้จนกว่าจะเชื่อมอีกครั้ง และยังเข้าสู่ระบบด้วยอีเมลและรหัสผ่านได้ตามเดิม
            </AlertDialogDescription>
          </AlertDialogHeader>
          {dialogError && <ErrorMessage error={LINE_LINK_MESSAGES[dialogError]} data-testid={tid("line-unlink-error")} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending} data-testid={tid("line-unlink-cancel")}>
              ไม่ยกเลิก
            </AlertDialogCancel>
            <Button
              variant="destructive"
              type="button"
              isLoading={pending}
              onClick={confirmUnlink}
              data-testid={tid("line-unlink-confirm")}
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
