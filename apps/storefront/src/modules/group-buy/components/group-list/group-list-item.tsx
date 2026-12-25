import { GROUP_JOIN_STATE_LABEL, type PoolJoinState } from "@lib/util/group-list"
import { groupSharePath, type PublicGroupBuyCampaign } from "@lib/util/group-page"
import { poolProgress, type PublicPoolGroup } from "@lib/util/home-campaigns"
import Link from "next/link"
import { Button } from "@/components/button"
import { Item, ItemActions, ItemContent } from "@/components/ui/item"
import Countdown from "@modules/common/components/countdown"

type Props = {
  pool: PublicPoolGroup
  campaign: PublicGroupBuyCampaign
  state: PoolJoinState
  /** ลำดับในรายการ (เริ่ม 1) — ชื่อของกลุ่มที่ไม่มี `name` */
  index: number
  /** false เมื่อสินค้าไม่ขายใน region / โหลดล้ม (กฎ 80e) */
  canJoin: boolean
  countryCode: string
  now: number
}

// GB-N23 (spec 04 กฎ 77b): 1 แถวของรายการกลุ่ม — joinable/mine มีลิงก์ไป `/g/<token>`; สถานะอื่นแสดงข้อความตามกฎ 76c
export default function GroupListItem({ pool, campaign, state, index, canJoin, countryCode, now }: Props) {
  const progress = poolProgress(pool, campaign)
  const link = canJoin && (state === "joinable" || state === "mine")

  return (
    // `Item` ใส่ data-variant/data-size ก่อน `{...props}` — ล้างทั้งคู่ (e2e กฎ 79 ของ sfui-19 นับ `[data-variant][data-size]` เป็นปุ่ม) แบบ order-items-preview
    <Item
      role="listitem"
      variant="outline"
      className="flex-col items-stretch small:flex-row small:items-center"
      data-variant={undefined}
      data-size={undefined}
      data-testid="group-list-item"
      data-join-state={state}
      data-token={pool.join_token}
    >
      <ItemContent className="min-w-0 gap-y-2">
        <span className="text-sm leading-6 font-semibold break-words" data-testid="group-list-item-name">
          {pool.name || `กลุ่มที่ ${index}`}
        </span>
        <div className="flex flex-col gap-y-2" data-testid="group-list-item-progress">
          <span className="text-sm leading-6 font-normal">
            ความคืบหน้า{" "}
            <span className="tabular-nums">
              {progress.current} / {progress.target}
            </span>{" "}
            {progress.unit}
          </span>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="ความคืบหน้าของกลุ่ม"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
          >
            <div className="h-full bg-primary" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>
        <span className="text-xs leading-5 font-normal text-muted-foreground" data-testid="group-list-item-members">
          สมาชิก <span className="tabular-nums">{pool.progress_people}</span> คน
        </span>
        <Countdown endsAt={pool.ends_at} now={now} testId="group-list-item-countdown" expiredLabel="หมดเวลารวมกลุ่มแล้ว" />
      </ItemContent>
      <ItemActions>
        {link ? (
          <Button asChild variant={state === "mine" ? "outline" : "default"}>
            <Link href={groupSharePath(countryCode, pool.join_token)} data-testid="group-list-item-join">
              {state === "mine" ? "ดูกลุ่มของคุณ" : "เข้าร่วมกลุ่มนี้"}
            </Link>
          </Button>
        ) : (
          state !== "joinable" && (
            <span className="text-sm leading-6 font-normal text-foreground" data-testid="group-list-item-state">
              {GROUP_JOIN_STATE_LABEL[state]}
            </span>
          )
        )}
      </ItemActions>
    </Item>
  )
}
