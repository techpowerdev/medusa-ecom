import { Metadata } from "next"
import { notFound } from "next/navigation"

import { isLineLoginEnabled } from "@lib/util/line-login"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import LineLogin from "@modules/line/components/line-login"

// LINE-8a (spec 11 กฎ 12, ADR-048 D4): หน้า LINE ของ portal `/<cc>/affiliate/line/[[...path]]` — LIFF app ตัวเดียวกับร้าน (endpoint `/th`)
// deep link `https://liff.line.me/<id>/affiliate/line[/<path>]`; `path` = ปลายทางใน portal หลังล็อกอิน (`/<cc>/affiliate/<path>`)
// ปิด LINE (NEXT_PUBLIC_LINE_LOGIN_ENABLED ≠ true) → 404
export const metadata: Metadata = {
  title: "เข้าสู่ระบบแอฟฟิลิเอตด้วย LINE",
  robots: { index: false, follow: false },
}

type Props = {
  params: Promise<{ countryCode: string; path?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const single = (value: string | string[] | undefined) => (typeof value === "string" ? value : null)

export default async function AffiliateLinePage({ params, searchParams }: Props) {
  if (!isLineLoginEnabled()) notFound()

  const { countryCode, path } = await params
  const query = await searchParams

  return (
    <div className="w-full flex justify-center px-8 py-12">
      <LineLogin
        actor="affiliate"
        countryCode={countryCode}
        path={path ?? []}
        intent={single(query.intent)}
        returnTo={single(query[RETURN_TO_PARAM])}
      />
    </div>
  )
}
