import { Metadata } from "next"

import { requirePortalAffiliate, listAffiliatePrograms } from "@lib/data/affiliate-portal"
import { pageOutOfRange, portalPage } from "@lib/util/affiliate-portal"
import { formatDate } from "@lib/util/date"
import PageOutOfRange from "@modules/affiliate/components/page-out-of-range"
import Pager from "@modules/affiliate/components/pager"
import PortalError from "@modules/affiliate/components/portal-error"
import StatusNotice from "@modules/affiliate/components/status-notice"

export const metadata: Metadata = { title: "โปรแกรมแอฟฟิลิเอต", robots: { index: false } }

const STATE_LABEL = { active: "กำลังดำเนินการ", upcoming: "เร็วๆ นี้" } as const

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ page?: string | string[] }>
}

// AF-8b (กฎ 33): โปรแกรม published ที่ active/upcoming จาก `GET /affiliate/me/programs`
export default async function AffiliateProgramsPage({ params, searchParams }: Props) {
  const { countryCode } = await params
  // KYC-6c2 (spec 13 กฎ 19): ไม่มี session → login; ข้อมูลผู้รับเงินไม่ครบ → หน้าโปรไฟล์
  const affiliate = await requirePortalAffiliate(countryCode)
  const page = portalPage((await searchParams).page)
  // AF-8c กฎ 36b: backend ไม่ตอบ/5xx → affiliate-portal-error (null = 403 ตามสถานะ → status notice)
  const result = await listAffiliatePrograms(page).catch((error: unknown) => {
    console.error("[affiliate-portal] /affiliate/me/programs ล้ม", error)
    return undefined
  })
  if (result === undefined) {
    return <PortalError />
  }

  return (
    <div className="content-container py-8 flex flex-col gap-y-6" data-testid="affiliate-programs-page">
      <h1 className="text-3xl font-semibold tracking-tight">โปรแกรมค่าคอมมิชชัน</h1>
      {!result ? (
        <StatusNotice status={affiliate.status} />
      ) : result.programs.length ? (
        <ul className="flex flex-col gap-y-4">
          {result.programs.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-y-1 border border-border rounded-rounded p-4"
              data-testid="affiliate-program-row"
              data-state={p.state}
            >
              <div className="flex flex-wrap items-center gap-x-3">
                <span className="text-sm leading-6 font-semibold">{p.name}</span>
                <span className="text-xs leading-5 font-normal rounded-full bg-muted px-2" data-testid="affiliate-program-state">
                  {STATE_LABEL[p.state]}
                </span>
              </div>
              <p>ค่าคอมมิชชัน {p.commission_value}%</p>
              <p className="text-xs leading-5 font-normal text-muted-foreground">
                {formatDate(p.starts_at)} – {formatDate(p.ends_at)}
              </p>
              {p.announce_text && <p className="text-xs leading-5 font-normal">{p.announce_text}</p>}
            </li>
          ))}
        </ul>
      ) : pageOutOfRange(page, result.limit, result.count) ? (
        <PageOutOfRange href={`/${countryCode}/affiliate/programs`} />
      ) : (
        <p data-testid="affiliate-programs-empty">ยังไม่มีโปรแกรมที่เปิดหรือกำลังจะเปิด</p>
      )}
      {result && !pageOutOfRange(page, result.limit, result.count) && <Pager href={`/${countryCode}/affiliate/programs`} page={page} limit={result.limit} count={result.count} />}
    </div>
  )
}
