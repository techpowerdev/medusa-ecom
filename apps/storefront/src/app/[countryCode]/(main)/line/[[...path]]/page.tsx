import { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { retrieveAccountCustomer } from "@lib/data/customer"

import { RETURN_TO_PARAM, loginPathForReturn } from "@lib/util/login-return"
import { lineLinkHref } from "@lib/util/line-link"
import { isLineLoginEnabled } from "@lib/util/line-login"
import LineLogin from "@modules/line/components/line-login"

// LINE-6a (spec 11 กฎ 12, ADR-048 D4): หน้า LINE ร้าน `/<cc>/line/[[...path]]` อยู่ใต้ endpoint ของ LIFF app (`/th`) — เรียก liff.init
// และใช้ URL ของหน้าเป็น redirectUri ของ liff.login ได้; `path` = ปลายทางหลังล็อกอิน (deep link `https://liff.line.me/<id>/line/<path>`)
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
    title: intent === "link" ? "เชื่อมบัญชี LINE" : "เข้าสู่ระบบด้วย LINE",
    robots: { index: false, follow: false },
  }
}

export default async function LinePage({ params, searchParams }: Props) {
  if (!isLineLoginEnabled()) notFound()

  const { countryCode, path } = await params
  const query = await searchParams
  const intent = single(query.intent)

  // LINE-7 (review/qa #818): เชื่อม LINE ต้องมี session customer — ไม่มี/หมดอายุ → login ก่อนเรียก LIFF แล้วกลับมาเชื่อมต่อ
  if (intent === "link" && !(await retrieveAccountCustomer())) {
    redirect(loginPathForReturn(countryCode, lineLinkHref(countryCode)))
  }

  return (
    <div className="w-full flex justify-center px-8 py-12">
      <LineLogin
        countryCode={countryCode}
        path={path ?? []}
        intent={intent}
        returnTo={single(query[RETURN_TO_PARAM])}
      />
    </div>
  )
}
