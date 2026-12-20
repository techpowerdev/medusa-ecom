import { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { getAffiliate, getAffiliateTermsVersion, listAffiliateBanks } from "@lib/data/affiliate-portal"
import { getLinePendingToken } from "@lib/data/cookies"
import { lineIdentityFromToken } from "@lib/data/line-signup"
import { isLineLoginEnabled } from "@lib/util/line-login"
import { affiliateLineLoginErrorHref } from "@lib/util/line-login-messages"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import AffiliateLineRegisterForm from "@modules/affiliate/components/line-register-form"
import LineCompleteForm from "@modules/line/components/line-complete-form"

// LINE-8a (spec 11 กฎ 13c, 14, 16): `/<cc>/affiliate/line/complete` — สมัคร affiliate ด้วย LINE (เข้าทางนี้เสมอเมื่อ LINE ยังไม่มี affiliate)
// identity มีอีเมล (token ใน `_line_affiliate_pending`) → ฟอร์มสมัคร (รหัสแนะนำ + ข้อมูลผู้รับเงินชุดเดียวกับหน้าสมัคร — KYC-6b1;
// ตัวเลือกธนาคาร/version ข้อตกลงโหลดจาก route ของ KYC-6b0; ไม่ prefill ชื่อ LINE); ไม่มี → ยืนยันอีเมลด้วย OTP ก่อน
// (ยืนยันแล้ว server action refresh token แล้วกลับมาหน้านี้); มี session portal แล้ว → portal; ไม่มี pending → หน้า login ของ portal `expired`
export const metadata: Metadata = {
  title: "สมัครแอฟฟิลิเอตด้วย LINE",
  robots: { index: false, follow: false },
}

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AffiliateLineCompletePage({ params, searchParams }: Props) {
  if (!isLineLoginEnabled()) notFound()

  const { countryCode } = await params
  if (await getAffiliate()) redirect(`/${countryCode}/affiliate`)
  const token = await getLinePendingToken("affiliate")
  if (!token) redirect(affiliateLineLoginErrorHref(countryCode, "expired"))

  const value = (await searchParams)[RETURN_TO_PARAM]
  // return_to ตรวจซ้ำใน server action (lineLoginDestination) — ไม่เชื่อค่าจาก URL
  const returnTo = typeof value === "string" ? value : null
  // ใช้เลือกขั้นและแสดงอีเมลเท่านั้น — อีเมลที่ใช้สมัคร backend อ่านจาก DB (spec 11 กฎ 9); ชื่อ LINE ไม่ใช้ (spec 13 กฎ 2 — ชื่อตามบัตร)
  const { email } = lineIdentityFromToken(token)
  if (!email) {
    return (
      <div className="w-full flex justify-center px-8 py-12">
        <LineCompleteForm actor="affiliate" countryCode={countryCode} returnTo={returnTo} />
      </div>
    )
  }

  const [banks, termsVersion] = await Promise.all([listAffiliateBanks(), getAffiliateTermsVersion()])
  return (
    <div className="content-container flex justify-center py-12">
      <AffiliateLineRegisterForm
        countryCode={countryCode}
        returnTo={returnTo}
        email={email}
        banks={banks}
        termsVersion={termsVersion}
      />
    </div>
  )
}
