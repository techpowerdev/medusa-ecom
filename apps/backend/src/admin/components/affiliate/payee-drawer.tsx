import { SectionRow } from "@medusajs/dashboard/components"
import { useDate } from "@medusajs/dashboard/hooks"
import { Badge, Button, Copy, Drawer, Skeleton, StatusBadge, Text, toast, usePrompt } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { XENDIT_TH_BANK_CODES } from "../../../modules/xendit-payout/banks"
import {
  AdminAffiliate,
  AdminPayee,
  affiliateKeys,
  getAffiliatePayee,
  PayeeDocumentKind,
  PayeeVerificationStatus,
  payeeDocumentHref,
  verifyAffiliatePayee,
} from "../../lib/affiliate"
import { canRejectPayee, canVerifyPayee, payeeActionErrorMessage } from "../../lib/affiliate-payee"
import { createSingleFlight } from "../../lib/single-flight"
import { PayeeRejectPrompt } from "./payee-reject-prompt"
import { useRestoreOpenerFocus } from "../common/use-restore-opener-focus"

const VERIFICATION_COLOR: Record<PayeeVerificationStatus, "orange" | "green" | "red"> = {
  pending_review: "orange",
  verified: "green",
  rejected: "red",
}
const DOCUMENT_TESTID: Record<PayeeDocumentKind, string> = {
  id_card: "affiliate-payee-document-id-card",
  bank_book: "affiliate-payee-document-bank-book",
}

type Props = { affiliate: AdminAffiliate; onClose: () => void }

/**
 * spec 13 KYC-7a (AC-424, กฎ 13, 14, 24; คำตัดสินข้อ 11): ข้อมูลผู้รับเงินของ affiliate — **อ่านอย่างเดียว** (แอดมินแก้แทนไม่ได้)
 * Drawer แบบ state (ADR-018 Q5) + SectionRow ของ dashboard; ข้อมูลจาก route ของเรา (JS SDK + Tanstack Query)
 * โหลดใหม่ทุกครั้งที่เปิด (review #923): `staleTime: 0` (ค่าเริ่มต้นของ dashboard 90 วิ) + `gcTime: 0` (ปิดแล้วทิ้ง cache — เปิดใหม่แสดง skeleton
 * ไม่แสดงเลขบัญชี/สถานะการตรวจชุดเก่าระหว่างโหลด) แบบ AF-N4 — ข้อมูลเก่าทำให้แอดมินโอนผิดบัญชี และ 7b2 ส่ง `updated_at` ของชุดนี้เป็น `expected_updated_at`
 * KYC-7b2 (AC-429, กฎ 20): ปุ่ม Verify (`usePrompt`) / Reject (`PayeeRejectPrompt` + เหตุผล) ส่ง `updated_at` ของชุดที่แสดงเป็น `expected_updated_at`;
 * ทั้งสำเร็จและล้ม (409 affiliate แก้ระหว่างเปิด → toast i18n) โหลด drawer + ตาราง Affiliates ใหม่ — ปุ่ม disable ระหว่างส่ง/โหลด (ไม่ส่ง updated_at เก่าซ้ำ)
 * เลขบัญชีเต็มแสดงที่นี่ที่เดียว (โอนเองทาง manual — กฎ 13); เลขผู้เสียภาษีเฉพาะ 4 ตัวท้าย; เอกสารเปิดผ่าน route stream ในแท็บใหม่ (กฎ 14)
 */
export const PayeeDrawer = ({ affiliate, onClose }: Props) => {
  const { t } = useTranslation("ecom-affiliate")
  const payee = useQuery({
    queryKey: affiliateKeys.payee(affiliate.id),
    queryFn: () => getAffiliatePayee(affiliate.id),
    staleTime: 0,
    gcTime: 0,
  })
  // spec 08 กฎ 51: ปิดแล้ว focus กลับปุ่ม … ของแถว (Drawer แบบ state ไม่มี Drawer.Trigger)
  const restoreFocus = useRestoreOpenerFocus()
  const queryClient = useQueryClient()
  // single-flight ของ Verify (prompt + request) — usePrompt render ใน React root แยก Radix ของ Drawer จึงไม่รู้ว่ามี alertdialog ซ้อน:
  // คลิกที่ overlay ของ prompt (เช่นคลิกที่สองของ dblclick) / Escape ของ prompt จะปิด Drawer ด้วย → ระหว่างนี้กันการปิด Drawer
  const [reviewOnce] = useState(createSingleFlight)
  const keepOpenWhileReviewing = (event: Event) => {
    if (reviewOnce.isPending()) {
      event.preventDefault()
    }
  }
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: affiliateKeys.payee(affiliate.id) }),
      queryClient.invalidateQueries({ queryKey: affiliateKeys.list("affiliates") }),
    ])

  return (
    <Drawer open onOpenChange={(open) => !open && onClose()}>
      <Drawer.Content
        {...restoreFocus}
        onInteractOutside={keepOpenWhileReviewing}
        onEscapeKeyDown={keepOpenWhileReviewing}
        data-testid="affiliate-payee-drawer"
      >
        <Drawer.Header>
          <Drawer.Title>{t("payee.title", { name: affiliate.name })}</Drawer.Title>
        </Drawer.Header>
        <Drawer.Body className="flex flex-1 flex-col overflow-auto p-0" data-testid="affiliate-payee-drawer-body">
          {payee.isPending ? (
            <div className="flex flex-col gap-y-2 p-6">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          ) : payee.isError ? (
            <Text size="small" className="text-ui-fg-error p-6" data-testid="affiliate-payee-load-error">
              {t("payee.loadError")}
            </Text>
          ) : payee.data.payee ? (
            <PayeeRows affiliateId={affiliate.id} payee={payee.data.payee} missing={payee.data.missing} />
          ) : (
            <>
              <Text size="small" className="text-ui-fg-subtle px-6 py-4" data-testid="affiliate-payee-empty">
                {t("payee.empty")}
              </Text>
              <MissingRow missing={payee.data.missing} />
            </>
          )}
        </Drawer.Body>
        {payee.data?.payee && payee.data.updated_at && (
          <PayeeReviewFooter
            affiliate={affiliate}
            status={payee.data.payee.verification.status}
            missing={payee.data.missing}
            updatedAt={payee.data.updated_at}
            busy={payee.isFetching}
            refresh={refresh}
            actOnce={reviewOnce}
          />
        )}
      </Drawer.Content>
    </Drawer>
  )
}

type ReviewProps = {
  affiliate: AdminAffiliate
  status: PayeeVerificationStatus
  missing: string[]
  updatedAt: string
  /** กำลังโหลดใหม่ — ยังไม่มี updated_at ล่าสุด จึง disable ปุ่ม */
  busy: boolean
  refresh: () => Promise<unknown>
  /** single-flight ของ drawer (คงที่ตลอดอายุ drawer) — กดซ้ำระหว่าง prompt เปิด/ส่ง = ไม่ยิงซ้ำ (AC-429 ปุ่มกดซ้ำได้ request เดียว) */
  actOnce: ReturnType<typeof createSingleFlight>
}

const PayeeReviewFooter = ({ affiliate, status, missing, updatedAt, busy, refresh, actOnce }: ReviewProps) => {
  const { t } = useTranslation("ecom-affiliate")
  const prompt = usePrompt()
  const [rejecting, setRejecting] = useState(false)

  const verify = useMutation({
    mutationFn: () => verifyAffiliatePayee(affiliate.id, { expected_updated_at: updatedAt }),
    onSuccess: () => {
      toast.success(t("payee.verifiedToast"))
      return refresh()
    },
    onError: (e: Error) => {
      toast.error(payeeActionErrorMessage(e))
      return refresh()
    },
  })

  const confirmVerify = () =>
    actOnce(async () => {
      const ok = await prompt({
        title: t("payee.verifyPrompt.title", { name: affiliate.name }),
        description: t("payee.verifyPrompt.description"),
        confirmText: t("payee.verifyPrompt.confirm"),
        cancelText: t("actions.cancel", { ns: "translation" }),
        variant: "confirmation",
      })
      if (ok) {
        await verify.mutateAsync().catch(() => undefined)
      }
    })

  const disabled = busy || verify.isPending || rejecting
  return (
    <Drawer.Footer>
      {canRejectPayee(status) && (
        <Button size="small" variant="secondary" disabled={disabled} onClick={() => setRejecting(true)} data-testid="affiliate-payee-reject">
          {t("payee.actions.reject")}
        </Button>
      )}
      {status !== "verified" && (
        <Button
          size="small"
          disabled={disabled || !canVerifyPayee(status, missing)}
          isLoading={verify.isPending}
          onClick={confirmVerify}
          data-testid="affiliate-payee-verify"
        >
          {t("payee.actions.verify")}
        </Button>
      )}
      {rejecting && (
        <PayeeRejectPrompt affiliate={affiliate} expectedUpdatedAt={updatedAt} refresh={refresh} onClose={() => setRejecting(false)} />
      )}
    </Drawer.Footer>
  )
}

const MissingRow = ({ missing }: { missing: string[] }) => {
  const { t } = useTranslation("ecom-affiliate")
  return (
    <SectionRow
      title={t("payee.fields.missing")}
      value={
        <span data-testid="affiliate-payee-missing">
          {missing.length ? missing.map((code) => t(`payee.missing.${code}`, { defaultValue: code })).join(", ") : t("payee.missing.none")}
        </span>
      }
    />
  )
}

const PayeeRows = ({ affiliateId, payee, missing }: { affiliateId: string; payee: AdminPayee; missing: string[] }) => {
  const { t, i18n } = useTranslation("ecom-affiliate")
  const { getFullDate } = useDate()
  const dateTime = (date: string | null) => (date ? getFullDate({ date, includeTime: true }) : t("payee.notRecorded"))
  const bank = XENDIT_TH_BANK_CODES.find((b) => b.code === payee.bank.bank_code)
  const bankName = bank ? (i18n.resolvedLanguage === "th" ? bank.name_th : bank.name_en) : (payee.bank.bank_label ?? payee.bank.bank_code)
  const { address, verification } = payee
  // qa #923 D2: ค่าจากผู้ใช้อาจยาวไม่มีช่องว่าง (user agent ของ in-app browser, อีเมล) — ตัดคำได้ทุกตัวอักษร ไม่ดัน drawer ล้นแนวนอน
  const value = (testId: string, text: string | null) => (
    <span data-testid={testId} className="break-all">
      {text ?? t("payee.notRecorded")}
    </span>
  )

  return (
    <div className="divide-y">
      <SectionRow
        title={t("payee.fields.verification")}
        value={
          <StatusBadge color={VERIFICATION_COLOR[verification.status]} data-testid="affiliate-payee-verification">
            {t(`payee.verification.${verification.status}`, { defaultValue: verification.status })}
          </StatusBadge>
        }
      />
      {verification.rejection_reason && (
        <SectionRow
          title={t("payee.fields.rejectionReason")}
          value={value("affiliate-payee-rejection-reason", verification.rejection_reason)}
        />
      )}
      <SectionRow title={t("payee.fields.submittedAt")} value={dateTime(verification.submitted_at)} />
      {verification.verified_at && <SectionRow title={t("payee.fields.verifiedAt")} value={dateTime(verification.verified_at)} />}
      <MissingRow missing={missing} />
      <SectionRow
        title={t("payee.fields.accountType")}
        value={t(`payee.accountTypes.${payee.account_type}`, { defaultValue: payee.account_type })}
      />
      <SectionRow title={t("payee.fields.name")} value={value("affiliate-payee-name", `${payee.first_name} ${payee.last_name}`)} />
      {/* กฎ 13: เลขผู้เสียภาษีเฉพาะ 4 ตัวท้าย (NBSP กันตัดบรรทัด — qa #879) */}
      <SectionRow
        title={t("payee.fields.taxId")}
        value={value("affiliate-payee-tax-id", payee.tax_id_last4 && `•••• ${payee.tax_id_last4}`)}
      />
      <SectionRow title={t("payee.fields.phone")} value={value("affiliate-payee-phone", payee.phone)} />
      <SectionRow title={t("payee.fields.email")} value={value("affiliate-payee-email", payee.contact_email)} />
      <SectionRow
        title={t("payee.fields.address")}
        value={
          <div className="flex flex-col items-start gap-y-1">
            {value(
              "affiliate-payee-address",
              [address.address_line, address.subdistrict, address.district, address.province, address.postal_code].join(" "),
            )}
            {/* กฎ 24: ที่อยู่กรอกเอง — แอดมินเทียบกับรูปบัตรเอง */}
            {address.manual && (
              <Badge size="2xsmall" color="orange" className="h-auto py-0.5" data-testid="affiliate-payee-address-manual">
                {t("payee.addressManual")}
              </Badge>
            )}
          </div>
        }
      />
      <SectionRow title={t("payee.fields.bank")} value={value("affiliate-payee-bank", bankName)} />
      <SectionRow
        title={t("payee.fields.accountNumber")}
        value={
          <div className="flex items-center gap-x-1">
            {value("affiliate-payee-account-number", payee.bank.account_number)}
            <Copy content={payee.bank.account_number} />
          </div>
        }
      />
      <SectionRow title={t("payee.fields.accountName")} value={value("affiliate-payee-account-name", payee.bank.account_name)} />
      {(["id_card", "bank_book"] as const).map((kind) => (
        <SectionRow
          key={kind}
          title={t(`payee.documents.${kind}`)}
          value={
            payee.documents[kind] ? (
              <div className="flex items-center gap-x-2">
                <Button size="small" variant="secondary" asChild>
                  <a
                    href={payeeDocumentHref(affiliateId, kind)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={DOCUMENT_TESTID[kind]}
                  >
                    {t("payee.documents.open")}
                  </a>
                </Button>
                <Text size="small" className="text-ui-fg-subtle">
                  {dateTime(payee.documents[kind]!.uploaded_at)}
                </Text>
              </div>
            ) : (
              <span data-testid={DOCUMENT_TESTID[kind]}>{t("payee.documents.notUploaded")}</span>
            )
          }
        />
      ))}
      <SectionRow title={t("payee.fields.termsVersion")} value={value("affiliate-payee-terms-version", payee.terms_version)} />
      <SectionRow title={t("payee.fields.termsAcceptedAt")} value={dateTime(payee.terms_accepted_at)} />
      <SectionRow title={t("payee.fields.termsIp")} value={value("affiliate-payee-terms-ip", payee.terms_ip)} />
      <SectionRow title={t("payee.fields.termsUserAgent")} value={value("affiliate-payee-terms-user-agent", payee.terms_user_agent)} />
    </div>
  )
}
