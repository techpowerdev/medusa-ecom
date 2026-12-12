import { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { getLinePendingToken } from "@lib/data/cookies"
import { isLineLoginEnabled } from "@lib/util/line-login"
import { lineLoginErrorHref } from "@lib/util/line-login-messages"
import { RETURN_TO_PARAM } from "@lib/util/login-return"
import LineCompleteForm from "@modules/line/components/line-complete-form"

// LINE-6b (spec 11 กฎ 13c, 14, 16): `/<cc>/account/line/complete` — สมัครด้วย LINE เมื่อ LINE ไม่ส่งอีเมล (ยังไม่มี session จึงอยู่ใน slot @login)
// ไม่มี cookie `_line_pending` (หมดอายุ 1800 วิ/เปิดตรง) → หน้า login `line_error=expired`; ปิด LINE → 404
export const metadata: Metadata = {
  title: "สมัครสมาชิกด้วย LINE",
  robots: { index: false, follow: false },
}

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function LineCompletePage({ params, searchParams }: Props) {
  if (!isLineLoginEnabled()) notFound()

  const { countryCode } = await params
  if (!(await getLinePendingToken())) redirect(lineLoginErrorHref(countryCode, "expired"))

  const returnTo = (await searchParams)[RETURN_TO_PARAM]
  return (
    <div className="w-full flex justify-center px-8 py-12">
      {/* return_to ตรวจซ้ำใน server action (lineLoginDestination) — ไม่เชื่อค่าจาก URL */}
      <LineCompleteForm countryCode={countryCode} returnTo={typeof returnTo === "string" ? returnTo : null} />
    </div>
  )
}
