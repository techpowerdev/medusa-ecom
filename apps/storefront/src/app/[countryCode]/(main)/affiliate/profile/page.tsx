import { Metadata } from "next"
import { redirect } from "next/navigation"

import { getAffiliate } from "@lib/data/affiliate-portal"
import { getLineLinkStatus } from "@lib/data/line-link"
import { readLineLinkFlash } from "@lib/util/line-link"
import { isLineLoginEnabled } from "@lib/util/line-login"
import DefaultLink from "@modules/affiliate/components/default-link"
import ShareLinkButton from "@modules/common/components/share-link-button"
import LineLink from "@modules/line/components/line-link"

export const metadata: Metadata = { title: "โปรไฟล์แอฟฟิลิเอต", robots: { index: false } }

// AF-8b (กฎ 33, 34): ข้อมูลของ affiliate + ลิงก์เริ่มต้น + สถานะข้อมูลรับเงินจาก has_payout_info
// (ไม่แสดง payout_info ดิบ — API ไม่ส่งมา; กฎ 8)
// AF-28 (กฎ 52a): ลิงก์ = `/<countryCode>/r/<code>` (รูปเดียวกับ share_url ของกฎ 50); ตั้ง NEXT_PUBLIC_BASE_URL → ต่อหน้า path
// ไม่ตั้ง → DefaultLink และ ShareLinkButton แปลงเป็น absolute ด้วย origin ของหน้าใน browser (ข้อความ = ค่าที่คัดลอก)
// LINE-8b (spec 11 กฎ 17, 18, 20): ส่วน LINE ของ portal (`affiliate-line-link-section`) แสดงเมื่อเปิด LINE login และอ่านสถานะได้ — อ่านพร้อม `/affiliate/me`
type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AffiliateProfilePage({ params, searchParams }: Props) {
  const { countryCode } = await params
  const [affiliate, lineStatus] = await Promise.all([
    getAffiliate(),
    isLineLoginEnabled() ? getLineLinkStatus("affiliate") : null,
  ])
  if (!affiliate) {
    redirect(`/${countryCode}/affiliate/login`)
  }
  const path = `/${countryCode}/r/${affiliate.code}`
  const base = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/+$/, "")
  const link = base ? `${base}${path}` : path

  return (
    <div className="content-container py-8 flex flex-col gap-y-6" data-testid="affiliate-profile-page">
      <h1 className="text-3xl font-semibold tracking-tight">โปรไฟล์</h1>
      {/* AF-18 (กฎ 42): minmax(0,1fr) + ตัดคำใน <dd> — ค่ายาวไม่มีช่องว่าง (อีเมล) ไม่ดันหน้าล้นที่ 375px */}
      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-6 gap-y-2 [&>dd]:[overflow-wrap:anywhere]">
        <dt className="text-muted-foreground">ชื่อ</dt>
        <dd>{affiliate.name}</dd>
        <dt className="text-muted-foreground">อีเมล</dt>
        <dd data-testid="affiliate-profile-email">{affiliate.email}</dd>
        <dt className="text-muted-foreground">รหัสแนะนำ</dt>
        <dd>{affiliate.code}</dd>
        <dt className="text-muted-foreground">ข้อมูลรับเงิน</dt>
        <dd data-testid="affiliate-payout-info-status">
          {affiliate.has_payout_info
            ? "บันทึกข้อมูลรับเงินแล้ว"
            : "ยังไม่มีข้อมูลรับเงิน กรุณาติดต่อผู้ดูแลเพื่อบันทึกข้อมูลบัญชีรับเงิน"}
        </dd>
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
      {lineStatus && (
        <LineLink
          actor="affiliate"
          countryCode={countryCode}
          status={lineStatus}
          flash={readLineLinkFlash(await searchParams)}
        />
      )}
    </div>
  )
}
