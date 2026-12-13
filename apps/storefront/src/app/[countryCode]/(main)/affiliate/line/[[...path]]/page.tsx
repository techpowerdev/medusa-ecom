import { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { getAffiliate } from "@lib/data/affiliate-portal"
import { affiliateLineLinkLoginHref } from "@lib/util/line-link"
import { isLineLoginEnabled } from "@lib/util/line-login"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import LineLogin from "@modules/line/components/line-login"

// LINE-8a (spec 11 กฎ 12, ADR-048 D4): หน้า LINE ของ portal `/<cc>/affiliate/line/[[...path]]` — LIFF app ตัวเดียวกับร้าน (endpoint `/th`)
// deep link `https://liff.line.me/<id>/affiliate/line[/<path>]`; `path` = ปลายทางใน portal หลังล็อกอิน (`/<cc>/affiliate/<path>`)
// ปิด LINE (NEXT_PUBLIC_LINE_LOGIN_ENABLED ≠ true) → 404
type Props = {
  params: Promise<{ countryCode: string; path?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const single = (value: string | string[] | undefined) => (typeof value === "string" ? value : null)

// LINE-N7 (spec 11 กฎ 23): ชื่อแท็บตาม intent — `link` = เชื่อมบัญชี, อื่น/ไม่มี = เข้าสู่ระบบ; noindex ทุกกรณี
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const intent = single((await searchParams).intent)
  return {
    title: intent === "link" ? "เชื่อมบัญชี LINE ของแอฟฟิลิเอต" : "เข้าสู่ระบบแอฟฟิลิเอตด้วย LINE",
    robots: { index: false, follow: false },
  }
}

export default async function AffiliateLinePage({ params, searchParams }: Props) {
  if (!isLineLoginEnabled()) notFound()

  const { countryCode, path } = await params
  const query = await searchParams
  const intent = single(query.intent)

  // LINE-8b (แบบ LINE-7 ของร้าน): เชื่อม LINE ต้องมี session portal — ไม่มี/หมดอายุ → login portal ก่อนเรียก LIFF แล้วกลับมาเชื่อมต่อ
  if (intent === "link" && !(await getAffiliate())) {
    redirect(affiliateLineLinkLoginHref(countryCode))
  }

  return (
    <div className="w-full flex justify-center px-8 py-12">
      <LineLogin
        actor="affiliate"
        countryCode={countryCode}
        path={path ?? []}
        intent={intent}
        returnTo={single(query[RETURN_TO_PARAM])}
      />
    </div>
  )
}
