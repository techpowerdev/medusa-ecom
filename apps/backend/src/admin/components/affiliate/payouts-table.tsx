import { ActionMenu } from "@medusajs/dashboard/components"
import { useDate } from "@medusajs/dashboard/hooks"
import { castNumber, getLocaleAmount } from "@medusajs/dashboard/lib"
import { PaperPlane, CheckCircle, EllipsisHorizontal, XCircle, XMark } from "@medusajs/icons"
import { Badge, createDataTableColumnHelper, IconButton, toast, usePrompt } from "@medusajs/ui"
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query"
import { ReactNode, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { affiliateKeys, approvePayout, cancelPayout, getPayout, Payout } from "../../lib/affiliate"
import {
  approveDestinationOf,
  canCancelPayout,
  canMarkPaid,
  canReviewWithdrawal,
  destinationLabel,
  payoutActionErrorMessage,
  PAYOUTS_TABLE_FIELDS,
  payoutStatusColor,
  withholdingOf,
  withholdingSummary,
} from "../../lib/affiliate-payout"
import { createSingleFlight } from "../../lib/single-flight"
import { useRemountMenu } from "../common/use-remount-menu"
import { AffiliateCell, AffiliateListTable, useAffiliateList, useAffiliateNames } from "./list-table"
import { MarkPaidPrompt } from "./mark-paid-prompt"
import { PayoutFormModal } from "./payout-form"
import { RejectPrompt } from "./reject-prompt"
import { WhtExportModal } from "./wht-export-modal"

const columnHelper = createDataTableColumnHelper<Payout>()

const SUB_LINE = "txt-compact-xsmall text-ui-fg-subtle block truncate"

/**
 * XP-8b D1 (spec 08 กฎ 45; owner 2026-12-19 ใช้บรรทัดย่อยแทนคอลัมน์ Method/Fee/Net): บรรทัดย่อยใต้ค่าหลักของ cell
 * `w-0 min-w-full` = ไม่นับในความกว้างของคอลัมน์ (min-width แบบ % ไม่มีผลตอนคำนวณความกว้างตามเนื้อหา) แต่ใช้ความกว้างเท่าค่าหลัก
 * — ข้อความที่ยาวกว่าถูกตัด (ค่าเต็มใน title)
 */
const SubLines = ({ children }: { children: ReactNode }) => <div className="w-0 min-w-full">{children}</div>

/**
 * ADM-8b (spec 08 AC-13, กฎ 4, 10): Mark paid/Cancel ต่อแถวใน ActionMenu — ถือ prompt/mutation ยกเลิกของแถวเอง (แบบ `*Actions` ของ dashboard)
 * และกันกัน (nit #176): cancel และ mark paid ของ payout เดียวกันใช้ `mutationKey` เดียวกัน (`affiliateKeys.payoutAction`)
 * → ระหว่างอันใดอันหนึ่งกำลังส่ง (รวม refetch หลังสำเร็จ) ทั้ง Mark paid และ Cancel disabled; นับจาก mutation cache ของ Tanstack
 * จึงไม่หายแม้ cell ถูก mount ใหม่ (review #316) — กล่อง mark paid อยู่นอกตาราง (render ใน cell แล้ว Escape ครั้งแรกไม่ปิด)
 */
const PayoutActions = ({
  payout,
  onMarkPaid,
  onReject,
}: {
  payout: Payout
  onMarkPaid: (p: Payout) => void
  onReject: (p: Payout) => void
}) => {
  const { t } = useTranslation("ecom-affiliate")
  const prompt = usePrompt()
  const queryClient = useQueryClient()
  // กล่องยืนยันเปิดอยู่หรือ request ยังไม่จบ → กด Cancel ซ้ำถูกข้าม (กฎ 4)
  const [cancelOnce] = useState(createSingleFlight)
  // XP-8b (spec 12 กฎ 9): โหลดปลายทาง → กล่องยืนยัน → request — กดซ้ำ/dblclick ระหว่างนั้นถูกข้าม (POST approve ครั้งเดียว)
  const [approveOnce] = useState(createSingleFlight)
  // เปิดกล่อง mark paid จาก menuitem: remount เมนู (กฎ 27b) + focus ปุ่ม … ตัวใหม่ให้กล่องคืน focus เมื่อปิด (spec 08 กฎ 51)
  const { menuKey, remountMenu, trigger } = useRemountMenu()

  const refetch = () => queryClient.invalidateQueries({ queryKey: affiliateKeys.list("payouts") })
  const mutationKey = affiliateKeys.payoutAction(payout.id)
  const busy = useIsMutating({ mutationKey }) > 0
  const cancel = useMutation({
    mutationKey,
    mutationFn: cancelPayout,
    onSuccess: () => {
      toast.success(t("payouts.cancelled"))
      return refetch()
    },
    // รอบ 10: ยกเลิกไม่สำเร็จ (เช่น ถูก mark paid ไปแล้ว) → โหลดรายการใหม่ให้ตารางแสดงสถานะจริง
    onError: (e: Error) => {
      toast.error(e.message)
      return refetch()
    },
  })

  const approve = useMutation({
    mutationKey,
    mutationFn: approvePayout,
    onSuccess: () => {
      toast.success(t("payouts.approved"))
      return refetch()
    },
    // Xendit ปฏิเสธ (payout กลับ requested) / ถูกอนุมัติหรือปฏิเสธไปแล้ว → ข้อความตามรหัส แล้วโหลดสถานะจริง
    onError: (e: Error) => {
      toast.error(payoutActionErrorMessage(e))
      return refetch()
    },
  })

  /**
   * กฎ 8, 17, 30: ปลายทางที่จะโอนแบบ mask จาก API — โหลดสดทุกครั้งที่เปิดกล่อง (แอดมินอาจเพิ่งแก้ข้อมูลรับเงิน)
   * null (ยังไม่พร้อมโอน เช่น ไม่มี bank_code) → ไม่เปิดกล่อง (backend จะตอบ AFFILIATE_PAYOUT_INFO_REQUIRED อยู่แล้ว)
   */
  const destinationOf = () =>
    approveDestinationOf(payout, (id) =>
      queryClient.fetchQuery({ queryKey: [...affiliateKeys.list("payouts"), "detail", id], queryFn: () => getPayout(id), staleTime: 0 })
    )

  const confirmApprove = () =>
    approveOnce(async () => {
      const destination = await destinationOf().catch(() => {
        toast.error(t("payouts.errors.payoutInfoLoad"))
        return undefined
      })
      if (destination === undefined) {
        return
      }
      if (!destination) {
        toast.error(t("payouts.errors.payoutInfoRequired"))
        return
      }
      const ok = await prompt({
        title: t("approvePrompt.title"),
        // XP-N20 (กฎ 43f): ภาษีหัก ณ ที่จ่ายต่อท้าย (usePrompt รับ description เป็น string) — payout ก่อน XP-N19 ไม่มีประโยคนี้
        description: [
          t("approvePrompt.description", {
            amount: getLocaleAmount(castNumber(payout.net_amount ?? payout.amount), payout.currency),
            destination: destinationLabel(destination),
          }),
          withholdingSummary(payout),
        ]
          .filter(Boolean)
          .join(" "),
        confirmText: t("approvePrompt.confirm"),
        cancelText: t("approvePrompt.cancel"),
        variant: "confirmation",
      })
      if (ok) {
        await approve.mutateAsync(payout.id).catch(() => undefined)
      }
    })

  const confirmCancel = () =>
    cancelOnce(async () => {
      const ok = await prompt({
        title: t("payouts.cancelPrompt.title"),
        description: t("payouts.cancelPrompt.description"),
        confirmText: t("payouts.cancelPrompt.confirm"),
        cancelText: t("payouts.cancelPrompt.cancel"),
      })
      if (ok) {
        await cancel.mutateAsync(payout.id).catch(() => undefined)
      }
    })

  const actions = [
    ...(canReviewWithdrawal(payout)
      ? [
          {
            label: t("payouts.approve"),
            icon: <PaperPlane />,
            disabled: busy,
            onClick: confirmApprove,
          },
          {
            label: t("payouts.reject"),
            icon: <XMark />,
            disabled: busy,
            onClick: () => {
              remountMenu()
              onReject(payout)
            },
          },
        ]
      : []),
    ...(canMarkPaid(payout)
      ? [
          {
            label: t("payouts.markPaid"),
            icon: <CheckCircle />,
            disabled: busy,
            onClick: () => {
              remountMenu()
              onMarkPaid(payout)
            },
          },
        ]
      : []),
    ...(canCancelPayout(payout)
      ? [
          {
            label: t("actions.cancel", { ns: "translation" }),
            icon: <XCircle />,
            disabled: busy,
            onClick: confirmCancel,
          },
        ]
      : []),
  ]

  // แถวที่ไม่มี action (paid/cancelled) ไม่ render trigger (spec 08 กฎ 10)
  return actions.length ? (
    <ActionMenu key={menuKey} groups={[{ actions }]}>
      <IconButton ref={trigger} size="small" variant="transparent" data-testid="affiliate-payout-row-actions">
        <EllipsisHorizontal />
      </IconButton>
    </ActionMenu>
  ) : null
}

// AF-6 (spec 05 AC-26): เฉพาะแถว `draft` มีปุ่มยกเลิก (route ของ AF-9) ยืนยันด้วย usePrompt และกันกดซ้ำ
// AF-12c (กฎ 37c): ปุ่มสร้าง payout (FocusModal) และ mark paid ต่อแถว `draft` (Prompt พร้อมช่อง reference)
export const PayoutsTable = () => {
  const { t } = useTranslation("ecom-affiliate")
  const { getFullDate } = useDate()
  // XP-N20 (กฎ 43f): ขอ snapshot ภาษีสำหรับบรรทัดย่อยใต้ยอด
  const list = useAffiliateList<Payout>("payouts", "payouts", { fields: PAYOUTS_TABLE_FIELDS })
  const rows = useAffiliateNames(list.rows)
  // `opened` เป็น key ให้ฟอร์ม/กล่องยืนยัน mount ใหม่ทุกครั้งที่เปิด (ค่าเริ่มต้นสด)
  const [creating, setCreating] = useState<number>()
  const [markingPaid, setMarkingPaid] = useState<{ payout: Payout; opened: number }>()
  const [rejecting, setRejecting] = useState<{ payout: Payout; opened: number }>()
  // XP-N21 (spec 12 กฎ 44): FocusModal เลือกช่วงของ export CSV ภาษีหัก ณ ที่จ่าย
  const [exporting, setExporting] = useState<number>()

  // `cell` ต้องคงที่ข้าม render: สร้างใหม่ = React mount `PayoutActions` ทุกแถวใหม่ (state ของแถวหาย และเมนูที่เปิดอยู่ปิดเอง)
  const actionsColumn = useMemo(
    () =>
      columnHelper.display({
        id: "actions",
        // spec 08 กฎ 37: ไม่ห่อด้วย tooltip ของ TruncatedCell — tooltip ที่เปิดเมื่อ focus กลับมาที่ trigger กิน Escape แรกของ ActionMenu
        meta: { ___truncateTooltip: false },
        cell: ({ row }) => (
          <PayoutActions
            payout={row.original}
            onMarkPaid={(payout) => setMarkingPaid((m) => m ?? { payout, opened: Date.now() })}
            onReject={(payout) => setRejecting((r) => r ?? { payout, opened: Date.now() })}
          />
        ),
      }),
    [],
  )

  // คอลัมน์สถานะ (sticky) และปุ่มอยู่ซ้ายสุด เพื่อให้ปุ่มอยู่ในจอที่ 1280px โดยไม่ต้องเลื่อนตาราง (รอบ 10)
  const columns = useMemo(
    () => [
      columnHelper.accessor("status", {
        header: t("payouts.columns.status"),
        // XP-8b: สถานะใหม่ของ spec 12 + method ใต้ป้าย (payout ก่อน XP-3 ไม่มี method = manual); `failed` แสดงรหัสของ Xendit (failure_code)
        // method/fee/net อยู่ใต้ค่าในคอลัมน์เดิม ไม่แยกคอลัมน์: 3 คอลัมน์ใหม่ (~210px) ทำตารางล้นที่ 1280/1440 (spec 08 กฎ 45, AC-46/AC-50)
        cell: ({ getValue, row }) => (
          <div className="flex flex-col items-start">
            {/* Badge 2xsmall เดิม (ไม่ใช่ StatusBadge ที่มีจุดนำหน้า): ป้ายที่ยาวที่สุด "processing" ต้องไม่ดันตารางล้นที่ 1280 (กฎ 45) */}
            <Badge size="2xsmall" color={payoutStatusColor(getValue())} data-testid="affiliate-payout-status">
              {t(`payouts.status.${getValue()}`, { defaultValue: getValue() })}
            </Badge>
            {/* บรรทัดย่อยไม่ขยายคอลัมน์ (SubLines) — method ที่ยาวกว่าป้ายถูกตัด, failure_code เต็มอยู่ใน title */}
            <SubLines>
              <span className={SUB_LINE} title={t(`payouts.method.${row.original.method ?? "manual"}`)} data-testid="affiliate-payout-method">
                {t(`payouts.method.${row.original.method ?? "manual"}`)}
              </span>
              {getValue() === "failed" && row.original.failure_code && (
                <span className={SUB_LINE} title={row.original.failure_code} data-testid="affiliate-payout-failure-code">
                  {row.original.failure_code}
                </span>
              )}
            </SubLines>
          </div>
        ),
      }),
      actionsColumn,
      // ตำแหน่ง (AF-14): ชื่อ/อีเมล affiliate ถัดจากปุ่ม เพื่อให้อยู่ในจอที่ 1280px
      //
      // ความกว้าง (spec 08 กฎ 41a, ADM-37): ชื่อ/อีเมลยาวถูกตัดที่ขอบ cell และมี tooltip ของ TruncatedCell (AffiliateCell ห้ามตัดที่ลูกเอง — กฎ 41b)
      // กฎ 45 (ADM-41): ตารางนี้มี 8 คอลัมน์ — เนื้อหา 250px ทำให้ผลรวมเกินกล่องตาราง (1036px ที่ 1280) จึงเหลือ 126 (+ pr-6 = 150)
      // เผื่อข้อมูลจริงที่กว้างที่สุด (paid + ยอดหลักแสน + period/paid at วันที่สองหลัก) ให้ผลรวมความกว้างขั้นต่ำยังไม่เกิน 1036px
      // กฎ 49 (ADM-45): จอ ≥ 1536 (`2xl`) เนื้อหา 250px — td ได้ width จาก `size` เป็นค่าตั้งต้น (คอลัมน์ไม่ใช่ auto จึงไม่รับส่วนเกินตามกฎ 41c)
      // แล้วขยายตามความกว้างของ div ห่อด้านใน (ไม่มี maxSize — ถ้ามี td ถูกกดเหลือ 150 ทุกจอ); div ห่อไม่ตัด overflow เอง
      // ข้อความจึงยังล้นไปถึง div `.truncate` ของ TruncatedCell → tooltip ชื่อเต็มเหมือนเดิม (กฎ 41b)
      columnHelper.accessor("affiliate_id", {
        header: t("payouts.columns.affiliate_id"),
        size: 150,
        cell: ({ row }) => (
          <div className="w-[126px] 2xl:w-[250px]">
            <AffiliateCell row={row.original} />
          </div>
        ),
      }),
      // spec 08 กฎ 45 (ADM-41): Amount/Period/Paid at เป็นคอลัมน์ auto (`size: undefined` — ไม่งั้นได้ width 150 ค่าเริ่มต้นของ tanstack)
      // รับความกว้างส่วนเกินที่จอกว้างแทนคอลัมน์ Payout (กฎ 41c) — ข้อความสั้นไม่ถูกตัด; ถ้าทุกคอลัมน์มี width Chrome แจกส่วนเกิน
      // ตามสัดส่วนโดยไม่สน maxSize ของคอลัมน์ข้อความ
      // XP-8b: ค่าธรรมเนียม/ยอดสุทธิ (เฉพาะ xendit — manual เป็น null) เป็นบรรทัดย่อยใต้ยอดขอถอน
      // XP-N20 (spec 12 กฎ 43f — คำตัดสิน owner ข้อ 10): ภาษีหัก ณ ที่จ่ายเป็นบรรทัดย่อยแรกแบบ fee (ทั้ง xendit และ manual ตั้งแต่ XP-N19 — manual มี net ด้วย)
      columnHelper.accessor((row) => getLocaleAmount(castNumber(row.amount), row.currency), {
        id: "amount",
        header: t("payouts.columns.amount"),
        size: undefined,
        cell: ({ getValue, row }) => {
          const { fee, net_amount, currency } = row.original
          const wht = withholdingOf(row.original)
          const feeText = fee == null ? null : getLocaleAmount(castNumber(fee), currency)
          const netText = net_amount == null ? null : getLocaleAmount(castNumber(net_amount), currency)
          // D1 (qa XP-8b): ป้าย "Fee"/"Net" อยู่ใน title — บรรทัดที่เห็นเป็น "−ค่าธรรมเนียม" และยอดสุทธิใต้เส้นแบบบรรทัดผลลบ ตัวเล็กซึ่งไม่ยาวกว่ายอดขอถอน
          // (สุทธิ ≤ ยอด) และไม่ขยายคอลัมน์ (SubLines) — ยอด 5–6 หลักไม่ทำตารางล้นที่ 1280 (spec 08 กฎ 45)
          // XP-N6 (spec 12 กฎ 27c): ป้ายแบบ sr-only นำหน้าค่าให้ screen reader — ความกว้างที่เห็นเท่าเดิม; role="presentation" กัน Chrome
          // ใช้ title เป็นชื่อของ span (อ่านซ้ำ — qa #870 N1) โดยยังคง title เป็น tooltip ค่าเต็มของบรรทัดที่ถูกตัด
          return (
            <div className="flex flex-col">
              <span>{getValue()}</span>
              {(wht || feeText || netText) && (
                <SubLines>
                  {wht && (
                    <span
                      className={SUB_LINE}
                      role="presentation"
                      title={`${wht.label} ${wht.amount}`}
                      data-testid="affiliate-payout-wht"
                    >
                      <span className="sr-only">{wht.label} </span>−{wht.amount}
                    </span>
                  )}
                  {feeText && (
                    <span
                      className={SUB_LINE}
                      role="presentation"
                      title={`${t("payouts.columns.fee")} ${feeText}`}
                      data-testid="affiliate-payout-fee"
                    >
                      <span className="sr-only">{t("payouts.columns.fee")} </span>−{feeText}
                    </span>
                  )}
                  {netText && (
                    <span
                      className="txt-compact-xsmall text-ui-fg-base border-ui-border-base block truncate border-t"
                      role="presentation"
                      title={`${t("payouts.columns.net")} ${netText}`}
                      data-testid="affiliate-payout-net"
                    >
                      <span className="sr-only">{t("payouts.columns.net")} </span>
                      {netText}
                    </span>
                  )}
                </SubLines>
              )}
            </div>
          )
        },
      }),
      // XP-N4 (train #866): งวดสองบรรทัด ("<จาก> –" / "<ถึง>") — บรรทัดเดียว ~204px ทำให้ผลรวมความกว้างขั้นต่ำของตารางเกิน 1036px ที่ 1280
      // เมื่อวันที่/เวลาเป็นข้อความยาวสุด (วันสองหลัก + paid_at ชั่วโมงสองหลัก) ร่วมกับยอด 6 หลัก (spec 08 กฎ 45) — แถวสูงไม่เพิ่ม (ชื่อ/อีเมลก็สองบรรทัด)
      columnHelper.accessor(
        (row) => `${getFullDate({ date: row.period_from })} – ${getFullDate({ date: row.period_to })}`,
        {
          id: "period",
          header: t("payouts.columns.period"),
          size: undefined,
          cell: ({ row }) => (
            <div className="flex flex-col" data-testid="affiliate-payout-period">
              <span>{getFullDate({ date: row.original.period_from })} –</span>
              <span>{getFullDate({ date: row.original.period_to })}</span>
            </div>
          ),
        },
      ),
      columnHelper.accessor("paid_at", {
        header: t("payouts.columns.paid_at"),
        size: undefined,
        cell: ({ getValue }) => {
          const value = getValue()
          return value ? getFullDate({ date: value, includeTime: true }) : "-"
        },
      }),
      // spec 08 กฎ 39 (ADM-35): DataTable เป็น auto layout + nowrap คอลัมน์จึงขยายตามข้อความจนปุ่ม … หลุดจอ — จำกัดด้วย size/maxSize
      // (width/max-width ของ td แบบ border-box จึงบวก padding pr-6) ข้อความที่ถูกตัดยังมี tooltip ของ TruncatedCell;
      // กฎ 45 (ADM-41): เนื้อหา 100px (+ pr-6 = 124) แทน 250px ของกฎ 39 ให้ทั้งตารางไม่ล้นที่ 1280
      columnHelper.accessor("reference", {
        header: t("payouts.columns.reference"),
        size: 124,
        maxSize: 124,
        cell: ({ getValue }) => getValue() ?? "-",
      }),
      // spec 08 กฎ 45 (ADM-41): id (`affpay_` + ULID ~250px) ถูกตัดที่เนื้อหา 100px (+ pr-6 = 124) พร้อม tooltip id เต็มของ TruncatedCell
      // — ไม่เป็นคอลัมน์ auto ตามกฎ 41c แล้ว (คอลัมน์ auto กว้างไม่น้อยกว่าข้อความ → ตารางล้นที่ 1280); Amount/Period/Paid at รับส่วนเกินแทน
      columnHelper.accessor("id", { header: t("payouts.columns.id"), size: 124, maxSize: 124 }),
    ],
    [actionsColumn, getFullDate, t],
  )

  return (
    <>
      {/* spec 08 กฎ 18: `action` ของ DataTable ใส่ data-testid ไม่ได้ — e2e หาปุ่มด้วย role + ชื่อภายใน wrapper นี้ */}
      <div data-testid="affiliate-payouts-table">
        <AffiliateListTable
          {...list}
          rows={rows}
          columns={columns}
          heading={t("payouts.heading")}
          subHeading={t("payouts.subHeading")}
          actions={[
            { label: t("payouts.create"), onClick: () => setCreating((c) => c ?? Date.now()) },
            // XP-N21 (spec 12 กฎ 44): ปุ่ม Export WHT ข้างปุ่มสร้าง (e2e หาด้วย role + ชื่อใน wrapper — ADR-018)
            { label: t("whtExport.button"), onClick: () => setExporting((e) => e ?? Date.now()) },
          ]}
          empty={t("payouts.empty")}
        />
      </div>
      {creating && <PayoutFormModal key={creating} onClose={() => setCreating(undefined)} />}
      {exporting && <WhtExportModal key={exporting} onClose={() => setExporting(undefined)} />}
      {markingPaid && (
        <MarkPaidPrompt
          key={markingPaid.opened}
          payout={markingPaid.payout}
          onClose={() => setMarkingPaid(undefined)}
        />
      )}
      {rejecting && (
        <RejectPrompt key={rejecting.opened} payout={rejecting.payout} onClose={() => setRejecting(undefined)} />
      )}
    </>
  )
}
