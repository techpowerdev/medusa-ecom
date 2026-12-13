import { Metadata } from "next"
import { redirect } from "next/navigation"

import { getAffiliate } from "@lib/data/affiliate-portal"
import { affiliateLineLinkReturnTo } from "@lib/util/line-link"
import { AFFILIATE_LINE_LOGIN_MESSAGES, LINE_ERROR_PARAM, readLineLoginError } from "@lib/util/line-login-messages"
import AffiliateAuthForms from "@modules/affiliate/components/auth-forms"
import ErrorMessage from "@modules/checkout/components/error-message"
import { RETURN_TO_PARAM } from "@lib/util/login-return"

export const metadata: Metadata = {
  title: "เข้าสู่ระบบแอฟฟิลิเอต",
  robots: { index: false },
}

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AffiliateLoginPage({ params, searchParams }: Props) {
  const { countryCode } = await params
  const query = await searchParams
  // LINE-8b: มาจากหน้า LINE ของ portal `intent=link` ที่ไม่มี session — login แล้วกลับไปเชื่อม (allow-list เฉพาะหน้านั้น)
  const returnTo = affiliateLineLinkReturnTo(typeof query[RETURN_TO_PARAM] === "string" ? query[RETURN_TO_PARAM] : null)
  if (await getAffiliate()) {
    redirect(returnTo ?? `/${countryCode}/affiliate`)
  }
  // LINE-8a (spec 11 กฎ 14, 20b): ผลการสมัครด้วย LINE ที่ส่งมาหน้านี้ — allow-list (ค่าที่ไม่รู้จักไม่แสดง)
  const value = query[LINE_ERROR_PARAM]
  const lineError = readLineLoginError(typeof value === "string" ? value : null)

  return (
    <div className="content-container py-12" data-testid="affiliate-login-page">
      {lineError && (
        <div className="w-full mb-6" data-testid="affiliate-line-login-error-wrapper" data-reason={lineError}>
          <ErrorMessage error={AFFILIATE_LINE_LOGIN_MESSAGES[lineError]} data-testid="affiliate-line-login-error" />
        </div>
      )}
      <AffiliateAuthForms countryCode={countryCode} returnTo={returnTo} />
    </div>
  )
}
