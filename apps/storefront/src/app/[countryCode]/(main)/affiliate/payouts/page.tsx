import { Metadata } from "next"

import { Badge } from "@/components/ui/badge"
import { requirePortalAffiliate, getAffiliateWithdrawable, listAffiliatePayouts } from "@lib/data/affiliate-portal"
import { pageOutOfRange, portalPage } from "@lib/util/affiliate-portal"
import { formatDate } from "@lib/util/date"
import { convertToLocale } from "@lib/util/money"
import PageOutOfRange from "@modules/affiliate/components/page-out-of-range"
import Pager from "@modules/affiliate/components/pager"
import PortalError from "@modules/affiliate/components/portal-error"
import StatusNotice from "@modules/affiliate/components/status-notice"
import WithdrawCard from "@modules/affiliate/components/withdraw-card"
import { formatMoney, payoutFailureMessage, payoutStatusLabel } from "@modules/affiliate/components/withdraw-card/messages"

export const metadata: Metadata = { title: "การจ่ายเงินแอฟฟิลิเอต", robots: { index: false } }

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ page?: string | string[] }>
}

// AF-8b (กฎ 33): payout ของตัวเองจาก `GET /affiliate/me/payouts` — งวด, ยอด, สถานะ, วันที่จ่าย (ไม่มี reference ตาม Q14)
// XP-9 (spec 12 กฎ 6, 14): การ์ดถอนจาก `GET /affiliate/me/withdrawable` เหนือตาราง + ป้ายสถานะไทยทุกค่า + fee/net ของแถว xendit (+ ภาษี — XP-N20)
export default async function AffiliatePayoutsPage({ params, searchParams }: Props) {
  const { countryCode } = await params
  // KYC-6c2 (spec 13 กฎ 19): ไม่มี session → login; ข้อมูลผู้รับเงินไม่ครบ → หน้าโปรไฟล์
  const affiliate = await requirePortalAffiliate(countryCode)
  const page = portalPage((await searchParams).page)
  // AF-8c กฎ 36b: backend ไม่ตอบ/5xx → affiliate-portal-error (null = 403 ตามสถานะ → status notice)
  const [result, withdrawable] = await Promise.all([
    listAffiliatePayouts(page).catch((error: unknown) => {
      console.error("[affiliate-portal] /affiliate/me/payouts ล้ม", error)
      return undefined
    }),
    // review #857: ยอดถอนได้ล่ม → ซ่อนการ์ดอย่างเดียว ประวัติ payout ยังแสดง
    getAffiliateWithdrawable().catch((error: unknown) => {
      console.error("[affiliate-portal] /affiliate/me/withdrawable ล้ม", error)
      return null
    }),
  ])
  if (result === undefined) {
    return <PortalError />
  }

  return (
    <div className="content-container py-8 flex flex-col gap-y-6" data-testid="affiliate-payouts-page">
      <h1 className="text-3xl font-semibold tracking-tight">การจ่ายเงิน</h1>
      {withdrawable?.enabled && <WithdrawCard withdrawable={withdrawable} />}
      {!result ? (
        <StatusNotice status={affiliate.status} />
      ) : result.payouts.length ? (
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs leading-5 font-normal text-muted-foreground">
              <th>งวด</th>
              <th>ยอด</th>
              <th>สถานะ</th>
              <th className="whitespace-nowrap">วันที่จ่าย</th>
            </tr>
          </thead>
          <tbody>
            {result.payouts.map((p) => (
              <tr key={p.id} className="border-t border-border" data-testid="affiliate-payout-row">
                <td>
                  {formatDate(p.period_from)} – {formatDate(p.period_to)}
                </td>
                <td>
                  {convertToLocale({ amount: p.amount, currency_code: p.currency })}
                  {/* XP-N20 (spec 12 กฎ 43f): ภาษีหัก ณ ที่จ่ายเมื่อมี snapshot (xendit และ manual ตั้งแต่ XP-N19) — ยอด − ภาษี − ค่าธรรมเนียม = เข้าบัญชี (ค่าจาก API)
                      manual ไม่มีค่าธรรมเนียม; แถวก่อน XP-N19 ไม่มีภาษี (manual ไม่มีบรรทัดย่อยแบบเดิม)
                      XP-N26 (AC-455): ป้ายกับยอดแต่ละคู่ไม่แยกบรรทัด (nowrap ต่อคู่ — ตัดบรรทัดได้เฉพาะที่ " · ") */}
                  {(p.method === "xendit" || p.wht_amount != null) && (
                    <span className="block text-xs text-muted-foreground">
                      {[
                        p.wht_amount != null && (
                          <span key="wht" className="whitespace-nowrap">
                            ภาษีหัก ณ ที่จ่าย <span data-testid="affiliate-payout-wht">{formatMoney(p.wht_amount, p.currency)}</span>
                          </span>
                        ),
                        p.method === "xendit" && (
                          <span key="fee" className="whitespace-nowrap">
                            ค่าธรรมเนียม <span data-testid="affiliate-payout-fee">{formatMoney(p.fee, p.currency)}</span>
                          </span>
                        ),
                        <span key="net" className="whitespace-nowrap">
                          เข้าบัญชี <span data-testid="affiliate-payout-net">{formatMoney(p.net_amount, p.currency)}</span>
                        </span>,
                      ]
                        .filter(Boolean)
                        .flatMap((part, i) => (i ? [" · ", part] : [part]))}
                    </span>
                  )}
                </td>
                <td>
                  {/* qa #857: ป้ายไม่ตัดบรรทัดกลางคำ (Badge ของ shadcn เป็น nowrap อยู่แล้ว) — e2e ตรวจว่า 375 ไม่ล้นแนวนอน */}
                  <Badge variant="secondary" data-testid="affiliate-payout-status" data-status={p.status}>
                    {payoutStatusLabel(p)}
                  </Badge>
                  {payoutFailureMessage(p) && (
                    <span className="block text-xs text-muted-foreground" data-testid="affiliate-payout-failure">
                      {payoutFailureMessage(p)}
                    </span>
                  )}
                </td>
                <td>{p.paid_at ? formatDate(p.paid_at) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : pageOutOfRange(page, result.limit, result.count) ? (
        <PageOutOfRange href={`/${countryCode}/affiliate/payouts`} />
      ) : (
        <p data-testid="affiliate-payouts-empty">ยังไม่มีรายการจ่ายเงิน</p>
      )}
      {result && !pageOutOfRange(page, result.limit, result.count) && <Pager href={`/${countryCode}/affiliate/payouts`} page={page} limit={result.limit} count={result.count} />}
    </div>
  )
}
