import { Metadata } from "next"
import { redirect } from "next/navigation"

import {
  getAffiliate,
  getAffiliateTermsVersion,
  isAffiliateDocumentsPending,
  listAffiliateBanks,
} from "@lib/data/affiliate-portal"
import AffiliateRegisterForm from "@modules/affiliate/components/register-form"

// KYC-6b (spec 13 UI "หน้าสมัคร"; คำตัดสินข้อ 21): หน้าสมัคร affiliate แยกจากหน้า login — ต้องมี JavaScript (ฟอร์มแสดง <noscript>)
// ตัวเลือกธนาคารและ version ข้อตกลงโหลดจาก route สาธารณะของ backend (KYC-6b0 — ไม่ copy ค่าคงที่); login แล้ว → portal
// ยกเว้นขั้นอัปเอกสารหลังสมัคร (KYC-6c1 — cookie session ทำให้หน้า render ใหม่ระหว่างอัป; ฟอร์มต้องอยู่ต่อจน finishAffiliateRegistration)

export const metadata: Metadata = {
  title: "สมัครสมาชิกโปรแกรม KhumKha Affiliate",
  robots: { index: false },
}

type Props = { params: Promise<{ countryCode: string }> }

export default async function AffiliateRegisterPage({ params }: Props) {
  const { countryCode } = await params
  if ((await getAffiliate()) && !(await isAffiliateDocumentsPending())) {
    redirect(`/${countryCode}/affiliate`)
  }
  const [banks, termsVersion] = await Promise.all([listAffiliateBanks(), getAffiliateTermsVersion()])

  return (
    <div className="content-container py-12" data-testid="affiliate-register-page">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-3xl font-semibold tracking-tight" data-testid="affiliate-register-title">
          สมัครสมาชิกโปรแกรม{" "}
          {/* eslint-disable-next-line no-restricted-syntax -- ชื่อโปรแกรม (แบรนด์) ตามต้นแบบ (ADR-014 ข้อ 4) */}
          <span>KhumKha Affiliate</span>
        </h1>
        <AffiliateRegisterForm countryCode={countryCode} banks={banks} termsVersion={termsVersion} />
      </div>
    </div>
  )
}
