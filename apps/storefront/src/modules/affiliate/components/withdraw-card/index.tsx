"use client"

import { CircleAlert } from "lucide-react"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"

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
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { type PortalWithdrawable, requestAffiliateWithdrawal, type WithdrawFailure } from "@lib/data/affiliate-portal"
import ErrorMessage from "@modules/checkout/components/error-message"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

import {
  destinationText,
  errorDuplicatesNotice,
  formatMoney,
  WITHDRAW_ERROR_MESSAGES,
  withdrawNoticeMessage,
  withdrawNoticeReason,
} from "./messages"

// XP-9 (spec 12 กฎ 3–6; Q-XP-3 = ก): การ์ดถอนของหน้า Payouts — ยอด/ภาษีหัก ณ ที่จ่าย (XP-N20)/ค่าธรรมเนียม/ยอดเข้าบัญชีจาก `GET /affiliate/me/withdrawable` ตรงตัว
// (ไม่คำนวณเงินที่ storefront) → AlertDialog ยืนยันพร้อมปลายทางแบบ mask → POST ด้วยค่าที่แสดง; กันกดซ้ำด้วย ref + disabled ระหว่างส่ง
// `enabled=false` (ปิดการถอน — กฎ 19, 22) → ไม่ render การ์ด
// KYC-6c1 (spec 13 UI "การ์ดถอน", กฎ 8): เหตุข้อมูลรับเงิน → notice ให้กรอก/รอตรวจ + ลิงก์ `affiliate-withdraw-payee-link` ไปหน้าโปรไฟล์

type Props = { withdrawable: PortalWithdrawable }

/** `amountOnly` = มี notice (ถอนไม่ได้ด้วยเหตุใดก็ตาม) — ไม่แสดงค่าธรรมเนียม/ยอดเข้าบัญชี (ยอดต่ำกว่าค่าธรรมเนียมได้ยอดสุทธิติดลบจาก API — review #857) */
function Amounts({ q, prefix, amountOnly = false }: { q: PortalWithdrawable; prefix: string; amountOnly?: boolean }) {
  const rows = (
    [
      ["amount", "ยอดที่ถอนได้", q.amount],
      // XP-N20 (กฎ 43f): ภาษีหัก ณ ที่จ่ายระหว่างยอดถอนกับค่าธรรมเนียม — อัตราและยอดจาก API ตรงตัว
      ...(q.wht_rate === null ? [] : [["wht", `ภาษีหัก ณ ที่จ่าย ${q.wht_rate}%`, q.wht_amount] as const]),
      ["fee", "ค่าธรรมเนียมโอน", q.fee],
      ["net", "ยอดเข้าบัญชี", q.net_amount],
    ] as const
  ).slice(0, amountOnly ? 1 : undefined)
  return (
    <dl className="flex flex-col gap-y-2 text-sm">
      {rows.map(([key, label, value]) => (
        // แถวภาษี: testid ที่ทั้งแถว (มีทั้งอัตราและยอด — AC-440); แถวอื่นคง testid ที่ค่าแบบเดิม
        <div
          key={key}
          className="flex items-baseline justify-between gap-x-4"
          data-testid={key === "wht" ? `${prefix}-wht` : undefined}
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={key === "net" ? "font-semibold" : undefined} data-testid={key === "wht" ? `${prefix}-wht-amount` : `${prefix}-${key}`}>
            {formatMoney(value, q.currency_code)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

const WithdrawCard = ({ withdrawable: q }: Props) => {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<WithdrawFailure | null>(null)
  // กันกดยืนยันซ้ำก่อน state disabled ถูก render
  const submitting = useRef(false)

  if (!q.enabled) {
    return null
  }
  const notice = withdrawNoticeReason(q)

  const onOpenChange = (next: boolean) => {
    if (submitting.current) return
    setError(null)
    setOpen(next)
  }

  const confirm = async () => {
    if (submitting.current || q.fee === null || q.wht_amount === null || notice !== null) return
    submitting.current = true
    setPending(true)
    setError(null)
    try {
      const result = await requestAffiliateWithdrawal({
        expected_amount: q.amount,
        expected_fee: q.fee,
        expected_wht_amount: q.wht_amount,
      })
      if (result.state === "error") {
        setError(result.reason)
        // ยอดเปลี่ยน/มีคำขอค้าง ฯลฯ → โหลดยอดล่าสุด (dialog แสดงยอดใหม่จาก props)
        router.refresh()
        return
      }
      setOpen(false)
      router.refresh()
    } catch {
      setError("failed")
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <Card className="w-full max-w-md" data-testid="affiliate-withdraw-card">
      <CardHeader>
        <CardTitle>ถอนค่าคอมมิชชัน</CardTitle>
      </CardHeader>
      <CardContent>
        <Amounts q={q} prefix="affiliate-withdraw" amountOnly={notice !== null} />
      </CardContent>
      <CardFooter>
        {notice ? (
          <Alert data-testid="affiliate-withdraw-notice" data-reason={notice}>
            <AlertDescription>
              {/* XP-N20: เหตุ no_net มี testid แยก (owner 2026-12-21) */}
              <p data-testid={notice === "no_net" ? "affiliate-withdraw-no-net" : undefined}>{withdrawNoticeMessage(notice, q)}</p>
              {notice === "payout_info" && (
                <LocalizedClientLink
                  href="/affiliate/profile"
                  className="font-medium text-foreground underline underline-offset-4"
                  data-testid="affiliate-withdraw-payee-link"
                >
                  ไปที่หน้าโปรไฟล์
                </LocalizedClientLink>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <Button type="button" className="w-full" onClick={() => onOpenChange(true)} data-testid="affiliate-withdraw-button">
            ขอถอนเงิน
          </Button>
        )}
      </CardFooter>

      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent data-testid="affiliate-withdraw-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการขอถอนเงิน</AlertDialogTitle>
            <AlertDialogDescription>
              ถอนได้ทั้งยอดเท่านั้น ร้านจะตรวจสอบและโอนเข้าบัญชีหลังแอดมินอนุมัติ
            </AlertDialogDescription>
          </AlertDialogHeader>
          {/* กฎ 31 (XP-N9): dialog เปิดค้างแล้วข้อมูลถูก refresh จนถอนไม่ได้ → แสดงเหตุ + ยอดถอนได้อย่างเดียว และปิดปุ่มยืนยัน */}
          <Amounts q={q} prefix="affiliate-withdraw-confirm" amountOnly={notice !== null} />
          {/* กฎ 33(b) (XP-N10): notice ใน dialog = ผลของการกระทำ → Alert destructive ประกอบตรง (ข้อยกเว้น spec 09 กฎ 74(a) — data-reason บน root) */}
          {notice && (
            <Alert variant="destructive" data-testid="affiliate-withdraw-confirm-notice" data-reason={notice}>
              <CircleAlert />
              <AlertDescription data-testid={notice === "no_net" ? "affiliate-withdraw-confirm-no-net" : undefined}>
                {withdrawNoticeMessage(notice, q)}
              </AlertDescription>
            </Alert>
          )}
          {/* กฎ 33(c): ถอนไม่ได้แล้ว → ไม่แสดงปลายทาง */}
          {!notice && q.destination_hint && (
            <p className="text-sm">
              <span className="text-muted-foreground">โอนเข้า </span>
              <span className="font-semibold" data-testid="affiliate-withdraw-destination">
                {destinationText(q.destination_hint)}
              </span>
            </p>
          )}
          {/* กฎ 33(a): error ที่ความหมายซ้ำกับ notice ไม่แสดงซ้อน (ไม่ล้าง state — ข้อมูลอาจ refresh อีกจนไม่มี notice) */}
          {error && !errorDuplicatesNotice(error, notice) && <ErrorMessage error={WITHDRAW_ERROR_MESSAGES[error]} data-testid="affiliate-withdraw-error" />}
          <AlertDialogFooter>
            <Button
              variant="outline"
              type="button"
              disabled={pending}
              onClick={() => onOpenChange(false)}
              data-testid="affiliate-withdraw-cancel"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              isLoading={pending}
              disabled={notice !== null}
              onClick={confirm}
              data-testid="affiliate-withdraw-submit"
            >
              ยืนยันการถอน
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

export default WithdrawCard
