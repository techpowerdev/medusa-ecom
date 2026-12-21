import { Metadata } from "next"
import { redirect } from "next/navigation"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAffiliate, getAffiliatePayee, listAffiliateBanks } from "@lib/data/affiliate-portal"
import { getLineLinkStatus } from "@lib/data/line-link"
import {
  PAYEE_DOCUMENT_RETRY_MESSAGE,
  PAYEE_REQUIRED_MESSAGE,
  PAYEE_VERIFICATION_LABELS,
  payeeMissingLabels,
  payeeStatusSummary,
} from "@lib/util/affiliate-payee"
import { readLineLinkFlash } from "@lib/util/line-link"
import { isLineLoginEnabled } from "@lib/util/line-login"
import DefaultLink from "@modules/affiliate/components/default-link"
import PayeeDocuments from "@modules/affiliate/components/payee-documents"
import PayeeForm from "@modules/affiliate/components/payee-form"
import ShareLinkButton from "@modules/common/components/share-link-button"
import LineLink from "@modules/line/components/line-link"

export const metadata: Metadata = { title: "โปรไฟล์แอฟฟิลิเอต", robots: { index: false } }

// AF-8b (กฎ 33, 34): ข้อมูลของ affiliate + ลิงก์เริ่มต้น + สถานะข้อมูลรับเงิน
// KYC-6c1 (spec 13 UI "หน้าโปรไฟล์", กฎ 6, 7, 20): แถว "ข้อมูลรับเงิน" สรุปจาก `missing`/การตรวจของ `GET /affiliate/me/payee` +
// ส่วนข้อมูลผู้รับเงิน: สถานะการตรวจ `affiliate-payee-verification`, รายการที่ยังขาด `affiliate-payee-missing`, ฟอร์มแก้ `affiliate-payee-form`
// และเอกสารฟอร์มละไฟล์ (ทำงานได้แม้ไม่มี JS); `?payee=required` = guard กฎ 19 (KYC-6c2) → notice `affiliate-payee-required`; `?documents=retry` = มาจากหน้าสมัครที่อัปเอกสารไม่สำเร็จ → notice `affiliate-payee-document-retry`
// AF-28 (กฎ 52a): ลิงก์ = `/<countryCode>/r/<code>` (รูปเดียวกับ share_url ของกฎ 50); ตั้ง NEXT_PUBLIC_BASE_URL → ต่อหน้า path
// ไม่ตั้ง → DefaultLink และ ShareLinkButton แปลงเป็น absolute ด้วย origin ของหน้าใน browser (ข้อความ = ค่าที่คัดลอก)
// LINE-8b (spec 11 กฎ 17, 18, 20): ส่วน LINE ของ portal (`affiliate-line-link-section`) แสดงเมื่อเปิด LINE login และอ่านสถานะได้ — อ่านพร้อม `/affiliate/me`
type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AffiliateProfilePage({ params, searchParams }: Props) {
  const { countryCode } = await params
  const query = await searchParams
  const [affiliate, lineStatus, payee, banks] = await Promise.all([
    getAffiliate(),
    isLineLoginEnabled() ? getLineLinkStatus("affiliate") : null,
    getAffiliatePayee(),
    listAffiliateBanks(),
  ])
  if (!affiliate || !payee) {
    redirect(`/${countryCode}/affiliate/login`)
  }
  const missing = payeeMissingLabels(payee.missing)
  const verification = payee.payee?.verification
  const path = `/${countryCode}/r/${affiliate.code}`
  const base = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/+$/, "")
  const link = base ? `${base}${path}` : path

  return (
    <div className="content-container py-8 flex flex-col gap-y-6" data-testid="affiliate-profile-page">
      <h1 className="text-3xl font-semibold tracking-tight">โปรไฟล์</h1>
      {/* KYC-6c2 (กฎ 19): หน้าอื่นของ portal กันไว้จนกว่าข้อมูลผู้รับเงินรวมเอกสารครบ (guard ของแต่ละหน้า) */}
      {/* ครบแล้ว (บันทึก/อัปในหน้านี้ — URL ยังมี query เดิม) → ไม่แสดง */}
      {query.payee === "required" && !affiliate.payee_complete && (
        <Alert data-testid="affiliate-payee-required">
          <AlertDescription>{PAYEE_REQUIRED_MESSAGE}</AlertDescription>
        </Alert>
      )}
      {query.documents === "retry" && (
        <Alert variant="destructive" data-testid="affiliate-payee-document-retry">
          <AlertDescription>{PAYEE_DOCUMENT_RETRY_MESSAGE}</AlertDescription>
        </Alert>
      )}
      {/* AF-18 (กฎ 42): minmax(0,1fr) + ตัดคำใน <dd> — ค่ายาวไม่มีช่องว่าง (อีเมล) ไม่ดันหน้าล้นที่ 375px */}
      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-6 gap-y-2 [&>dd]:[overflow-wrap:anywhere]">
        <dt className="text-muted-foreground">ชื่อ</dt>
        <dd>{affiliate.name}</dd>
        <dt className="text-muted-foreground">อีเมล</dt>
        <dd data-testid="affiliate-profile-email">{affiliate.email}</dd>
        <dt className="text-muted-foreground">รหัสแนะนำ</dt>
        <dd>{affiliate.code}</dd>
        <dt className="text-muted-foreground">ข้อมูลรับเงิน</dt>
        <dd data-testid="affiliate-payout-info-status">{payeeStatusSummary(payee)}</dd>
      </dl>
      <div className="flex flex-col gap-y-2">
        <p className="text-sm leading-6 font-semibold">ลิงก์แนะนำเริ่มต้น</p>
        <DefaultLink href={link} />
        <ShareLinkButton
          url={link}
          label="คัดลอกลิงก์"
          buttonTestId="affiliate-default-link-copy"
          statusTestId="affiliate-default-link-status"
        />
      </div>
      <section className="flex flex-col gap-y-6" data-testid="affiliate-payee-section">
        <div className="flex flex-col gap-y-2">
          <h2 className="text-xl font-semibold tracking-tight">ข้อมูลผู้รับเงิน</h2>
          <p className="text-sm text-muted-foreground">
            ใช้สำหรับโอนค่าคอมมิชชันและออกหลักฐานภาษี การแก้ไขทุกครั้งต้องรอแอดมินตรวจใหม่ก่อนถอนเงิน
          </p>
          {verification && (
            <p className="text-sm" data-testid="affiliate-payee-verification" data-status={verification.status}>
              สถานะการตรวจ: <strong>{PAYEE_VERIFICATION_LABELS[verification.status]}</strong>
              {verification.status === "rejected" && verification.rejection_reason && (
                <span className="block [overflow-wrap:anywhere]">เหตุผล: {verification.rejection_reason}</span>
              )}
            </p>
          )}
          {missing.length > 0 && (
            <div className="text-sm" data-testid="affiliate-payee-missing">
              <p>ยังขาดข้อมูลต่อไปนี้</p>
              <ul className="list-disc pl-5">
                {missing.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <PayeeForm countryCode={countryCode} banks={banks} response={payee} />
        <Card>
          <CardHeader>
            <CardTitle>เอกสารยืนยันตัวตน</CardTitle>
            <CardDescription>อัปโหลดทีละไฟล์ ไฟล์ใหม่จะแทนที่ไฟล์เดิม</CardDescription>
          </CardHeader>
          <CardContent>
            <PayeeDocuments documents={payee.payee?.documents ?? { id_card: null, bank_book: null }} enabled={!!payee.payee} />
          </CardContent>
        </Card>
      </section>
      {lineStatus && (
        <LineLink actor="affiliate" countryCode={countryCode} status={lineStatus} flash={readLineLinkFlash(query)} />
      )}
    </div>
  )
}
