import { Metadata } from "next"
import { notFound } from "next/navigation"

import { RETURN_TO_PARAM } from "@lib/util/login-return"
import { isLineLoginEnabled } from "@lib/util/line-login"
import LineLogin from "@modules/line/components/line-login"

// LINE-6a (spec 11 กฎ 12, ADR-048 D4): หน้า LINE ร้าน `/<cc>/line/[[...path]]` อยู่ใต้ endpoint ของ LIFF app (`/th`) — เรียก liff.init
// และใช้ URL ของหน้าเป็น redirectUri ของ liff.login ได้; `path` = ปลายทางหลังล็อกอิน (deep link `https://liff.line.me/<id>/line/<path>`)
// ปิด LINE (NEXT_PUBLIC_LINE_LOGIN_ENABLED ≠ true) → 404
export const metadata: Metadata = {
  title: "เข้าสู่ระบบด้วย LINE",
  robots: { index: false, follow: false },
}

type Props = {
  params: Promise<{ countryCode: string; path?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const single = (value: string | string[] | undefined) => (typeof value === "string" ? value : null)

export default async function LinePage({ params, searchParams }: Props) {
  if (!isLineLoginEnabled()) notFound()

  const { countryCode, path } = await params
  const query = await searchParams

  return (
    <div className="w-full flex justify-center px-8 py-12">
      <LineLogin
        countryCode={countryCode}
        path={path ?? []}
        intent={single(query.intent)}
        returnTo={single(query[RETURN_TO_PARAM])}
      />
    </div>
  )
}
