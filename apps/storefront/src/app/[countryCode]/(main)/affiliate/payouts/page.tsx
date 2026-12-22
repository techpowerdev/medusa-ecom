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

/**
 * XP-N33 (spec 12 AC-467): งวดของแถว payout — วันที่แต่ละตัว nowrap (ไม่ตัดกลางวันที่) ตัดบรรทัดได้เฉพาะรอบ "–";
 * ใช้ทั้งเซลล์งวด (≥ 640px) และบรรทัดย่อยในเซลล์ยอด (< 640px)
 */
function PayoutPeriod({ from, to }: { from: string; to: string }) {
  return (
    <>
      <span className="whitespace-nowrap" data-testid="affiliate-payout-period-from">{formatDate(from)}</span> –{" "}
      <span className="whitespace-nowrap" data-testid="affiliate-payout-period-to">{formatDate(to)}</span>
    </>
  )
}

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
        <table className="w-full text-left" data-testid="affiliate-payouts-table">
          <thead>
            <tr className="text-xs leading-5 font-normal text-muted-foreground">
              {/* XP-N33 (Q-R64-1 = ก): ต่ำกว่า sm (640px) แสดง 2 คอลัมน์ ยอด/สถานะ — งวด/วันที่จ่ายย้ายเป็นบรรทัดย่อยในเซลล์ยอด/สถานะ;
                  padding ขวาของคอลัมน์ที่มีคอลัมน์ถัดไปที่แสดง (ระยะห่างคอลัมน์ — AC-466)
                  XP-N34 (AC-473): ต่ำกว่า sm คอลัมน์สถานะกว้างแค่ min-content (`w-px`) = ป้ายยาวสุด (nowrap) — เหตุผลโอนไม่สำเร็จตัดบรรทัดในคอลัมน์
                  แทนการดึงคอลัมน์ให้กว้างตาม max-content; ≥ sm คงเดิม */}
              <th className="pr-4 max-sm:hidden">งวด</th>
              <th className="pr-4">ยอด</th>
              <th className="sm:pr-4 max-sm:w-px">สถานะ</th>
              <th className="whitespace-nowrap max-sm:hidden">วันที่จ่าย</th>
            </tr>
          </thead>
          <tbody>
            {result.payouts.map((p) => (
              <tr key={p.id} className="border-t border-border" data-testid="affiliate-payout-row">
                <td className="py-2 pr-4 align-top max-sm:hidden" data-testid="affiliate-payout-period">
                  <PayoutPeriod from={p.period_from} to={p.period_to} />
                </td>
                {/* XP-N34 (AC-472): ทุกเซลล์มี padding แนวตั้งและชิดบน — ป้ายสถานะตรงบรรทัดแรกของยอด ไม่ลอยกลางเซลล์ที่สูงหลายบรรทัด */}
                <td className="py-2 pr-4 align-top">
                  <span data-testid="affiliate-payout-amount">{convertToLocale({ amount: p.amount, currency_code: p.currency })}</span>
                  {/* XP-N20 (spec 12 กฎ 43f): ภาษีหัก ณ ที่จ่ายเมื่อมี snapshot (xendit และ manual ตั้งแต่ XP-N19) — ยอด − ภาษี − ค่าธรรมเนียม = เข้าบัญชี (ค่าจาก API)
                      manual ไม่มีค่าธรรมเนียม; แถวก่อน XP-N19 ไม่มีภาษี (manual ไม่มีบรรทัดย่อยแบบเดิม)
                      XP-N26 (AC-455) + XP-N30 (AC-460): ป้ายกับยอดแต่ละคู่ไม่แยกบรรทัด — U+00A0 ผูกคำสุดท้ายของป้ายกับยอด
                      (ไม่ใช้ nowrap ทั้งคู่: ที่ 320 ยอดหลักแสนทำตารางล้น 13px; ป้ายยาวตัดบรรทัดภายในป้ายได้) — ป้ายกับ U+00A0 ต้องเป็น string เดียว
                      (text node เดียวหน้า span ของยอด — e2e วัด rect ของ text node นี้); qa #964 D1: U+2060 (WORD JOINER) ภายในคำประสม
                      กัน Chromium ตัด "ที่ / จ่าย", "ค่า / ธรรมเนียม", "เข้า / บัญชี" เมื่อไม่มี nowrap (แบบ AC-415 "ตรวจสอบ") — ยอดไม่มี U+2060
                      XP-N33 (AC-468): ตัวคั่น U+00A0 + "·" (U+00B7) + ช่องว่าง — "·" ผูกกับยอดก่อนหน้า บรรทัดไม่ขึ้นต้นด้วย "·" */}
                  {(p.method === "xendit" || p.wht_amount != null) && (
                    <span className="block text-xs text-muted-foreground" data-testid="affiliate-payout-breakdown">
                      {[
                        p.wht_amount != null && (
                          <span key="wht">
                            {"ภาษี\u2060หัก ณ ที่\u2060จ่าย\u00A0"}
                            <span data-testid="affiliate-payout-wht">{formatMoney(p.wht_amount, p.currency)}</span>
                          </span>
                        ),
                        p.method === "xendit" && (
                          <span key="fee">
                            {"ค่า\u2060ธรรม\u2060เนียม\u00A0"}
                            <span data-testid="affiliate-payout-fee">{formatMoney(p.fee, p.currency)}</span>
                          </span>
                        ),
                        <span key="net">
                          {"เข้า\u2060บัญชี\u00A0"}
                          <span data-testid="affiliate-payout-net">{formatMoney(p.net_amount, p.currency)}</span>
                        </span>,
                      ]
                        .filter(Boolean)
                        .flatMap((part, i) => (i ? ["\u00A0\u00B7 ", part] : [part]))}
                    </span>
                  )}
                  <span className="block text-xs text-muted-foreground sm:hidden" data-testid="affiliate-payout-period-compact">
                    {"งวด\u00A0"}
                    <PayoutPeriod from={p.period_from} to={p.period_to} />
                  </span>
                </td>
                <td className="py-2 align-top sm:pr-4 max-sm:w-px">
                  {/* qa #857: ป้ายไม่ตัดบรรทัดกลางคำ (Badge ของ shadcn เป็น nowrap อยู่แล้ว) — e2e ตรวจว่า 375 ไม่ล้นแนวนอน */}
                  <Badge variant="secondary" data-testid="affiliate-payout-status" data-status={p.status}>
                    {payoutStatusLabel(p)}
                  </Badge>
                  {payoutFailureMessage(p) && (
                    <span className="block text-xs text-muted-foreground" data-testid="affiliate-payout-failure">
                      {payoutFailureMessage(p)}
                    </span>
                  )}
                  {p.paid_at && (
                    <span className="block text-xs text-muted-foreground whitespace-nowrap sm:hidden" data-testid="affiliate-payout-paid-at-compact">
                      {/* qa XP-N33 N1: คำนำหน้า "จ่าย" แยกจากวันสิ้นงวด (และ screen reader ไม่อ่านวันที่ลอยๆ) — U+00A0 แบบบรรทัดงวด */}
                      {"จ่าย\u00A0"}
                      {formatDate(p.paid_at)}
                    </span>
                  )}
                </td>
                <td className="py-2 whitespace-nowrap align-top max-sm:hidden" data-testid="affiliate-payout-paid-at">
                  {p.paid_at ? formatDate(p.paid_at) : "–"}
                </td>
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
