import { GROUP_JOIN_STATE_LABEL, poolJoinState, type PoolJoinState } from "@lib/util/group-list"
import {
  GROUP_CAMPAIGN_ENDED_LABEL,
  GROUP_CLOSED_EARLY_LABEL,
  GROUP_STATUS_LABEL,
  groupCampaignLive,
  groupDiscountValue,
  groupJoinable,
  groupNotStarted,
  groupProgress,
  groupShowCountdown,
  type GroupProductResult,
  type PublicGroupBuyGroupView,
} from "@lib/util/group-page"
import { formatDateTime } from "@lib/util/date"
import { HttpTypes } from "@medusajs/types"
import Countdown from "@modules/common/components/countdown"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ShareLinkButton from "@modules/common/components/share-link-button"
import GroupProduct from "../group-product"
import GroupJoin from "./group-join"

/** กฎ 80b: สถานะที่เข้าร่วมไม่ได้ก่อนกด (ไม่มีฟอร์ม join) — `mine` เห็นฟอร์มตามเดิม, `closed` ใช้พฤติกรรมเดิมของกลุ่มที่หมดเวลา */
const UNAVAILABLE: PoolJoinState[] = ["sold_out", "full", "target_reached", "other_group"]
type Unavailable = Exclude<PoolJoinState, "joinable">

type Props = {
  view: PublicGroupBuyGroupView
  /** สินค้าเดียวของ `product_id` (กฎข้อ 30) — ไม่ขายใน region (`product: null`) แยกจากโหลดล้ม (กฎ 80e) */
  product: GroupProductResult
  shareUrl: string
  /** ที่อยู่ที่บันทึกไว้ของลูกค้า; null = ยังไม่ login */
  addresses: HttpTypes.StoreCustomerAddress[] | null
  /** กลุ่มของลูกค้าในแคมเปญนี้ (GB-8) — null = ไม่มีหรือไม่รู้ (กฎ 80b) */
  myGroup: { id: string } | null
  /** เวลาของ request (server component render ครั้งเดียว) */
  now: number
}

// GB-7a1 (spec 04 กฎข้อ 29b, AC-16a): หน้ากลุ่ม — GB-7a2 เพิ่มการเลือก variant + join (กฎข้อ 29c–f, 31)
export default function GroupPage({ view: { group, campaign }, product, shareUrl, addresses, myGroup, now }: Props) {
  const progress = groupProgress(group, campaign)
  const discount = groupDiscountValue(campaign.discount)
  // กฎข้อ 29e: ปุ่ม join ซ่อนเมื่อกลุ่มไม่ open หรือเลย ends_at แล้ว (job อาจยังไม่ตัดสิน) — ลิงก์แชร์ตามกฎ 82
  const joinable = groupJoinable(group, now)
  // GB-24 (กฎข้อ 49): แคมเปญยังไม่เริ่ม → ไม่มีฟอร์ม join แสดงเวลาเริ่มแทน
  const notStarted = groupNotStarted(campaign, now)
  // GB-27 (กฎข้อ 52): แคมเปญยังไม่เริ่ม → ไม่มีนับถอยหลัง (แสดงเฉพาะ group-starts-at)
  const showCountdown = groupShowCountdown(group, campaign, now)
  const loaded = "product" in product ? product.product : null
  // GB-N26 (กฎ 80b): เข้าร่วมไม่ได้ก่อนกด — team ใช้ helper เดียวกับ pool
  const state = poolJoinState(group, campaign, { now, myGroupId: myGroup?.id ?? null, inOtherGroup: myGroup !== null })
  const campaignLive = groupCampaignLive(campaign, now)
  // GB-N39 (กฎ 89 — แทนกฎ 81b): แคมเปญเริ่มแล้วแต่ไม่ live (admin ปิด/หมดเวลา) → แค่สินค้า + "สิ้นสุดแล้ว" + ลิงก์หน้าสินค้า
  // มาก่อนสถานะกลุ่มทุกตัว (รวม sold_out/mine); sold_out ที่ยัง live ไม่เข้าทางนี้
  if (!campaignLive && !notStarted) {
    return (
      <div className="content-container flex flex-col gap-y-6 py-8 small:py-12" data-testid="group-page">
        <h1 className="text-3xl font-semibold tracking-tight break-words">{campaign.name}</h1>
        <GroupProduct result={product} />
        <p className="text-sm leading-6 font-semibold text-foreground" data-testid="group-campaign-ended">
          {GROUP_CAMPAIGN_ENDED_LABEL}
        </p>
        {loaded && (
          <LocalizedClientLink
            href={`/products/${loaded.handle}`}
            className="self-start text-sm leading-6 font-normal text-primary underline underline-offset-4"
            data-testid="group-ended-product-link"
          >
            ดูหน้าสินค้านี้
          </LocalizedClientLink>
        )}
      </div>
    )
  }
  const unavailable: Unavailable | null = joinable && !notStarted && UNAVAILABLE.includes(state) ? (state as Unavailable) : null
  const unavailableNotice = unavailable && (
    <p className="text-sm leading-6 font-semibold text-foreground" data-testid="group-join-unavailable" data-reason={unavailable}>
      {GROUP_JOIN_STATE_LABEL[unavailable]}
    </p>
  )
  // กฎ 80c: ลิงก์กลุ่มอื่นเมื่อกลุ่มนี้เข้าร่วมไม่ได้ และแคมเปญยัง live (จบแล้วหน้ารายการเป็น notFound)
  const showOtherGroups = (!joinable || unavailable !== null) && campaignLive
  // GB-N28 (กฎ 82): ลิงก์แชร์เฉพาะเมื่อคนอื่น (ไม่ระบุตัว) ยังเข้าร่วมได้ — กลุ่มของผู้ดู/อยู่กลุ่มอื่นไม่มีผล;
  // แคมเปญจบเข้าหน้าสิ้นสุดแล้ว (กฎ 89), สินค้าไม่ขายใน region ซ่อน, โหลดสินค้าล้ม (ชั่วคราว) และแคมเปญยังไม่เริ่มยังแชร์ได้
  const shareable =
    poolJoinState(group, campaign, { now, myGroupId: null, inOtherGroup: false }) === "joinable" &&
    !("product" in product && product.product === null)

  return (
    <div className="content-container flex flex-col gap-y-6 py-8 small:py-12" data-testid="group-page">
      <header className="flex flex-col gap-y-2">
        <span className="text-xs leading-5 font-normal text-muted-foreground">
          {group.kind === "team" ? "ซื้อกลุ่มแบบทีม" : "ซื้อกลุ่มแบบกลุ่มเปิด"}
        </span>
        <h1 className="text-3xl font-semibold tracking-tight break-words">{campaign.name}</h1>
        {discount && (
          <p className="text-base leading-6 font-semibold text-primary underline-offset-4" data-testid="group-discount">
            รับส่วนลด {discount} เมื่อกลุ่มครบเป้าหมาย
          </p>
        )}
      </header>

      <GroupProduct result={product} />

      <section className="flex flex-col gap-y-3 rounded-rounded border border-border p-4">
        <p
          className="text-sm leading-6 font-semibold"
          data-testid="group-status"
          data-status={group.status}
          data-closed-early={group.closed_early ? "true" : undefined}
        >
          {group.closed_early ? GROUP_CLOSED_EARLY_LABEL : GROUP_STATUS_LABEL[group.status]}
        </p>
        <div data-testid="group-progress" className="flex flex-col gap-y-2">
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
        <p className="text-sm leading-6 font-normal" data-testid="group-member-count">
          สมาชิก <span className="tabular-nums">{group.progress_people}</span> คน
        </p>
        {showCountdown && (
          <Countdown
            endsAt={group.ends_at}
            now={now}
            testId="group-countdown"
            expiredLabel="หมดเวลารวมกลุ่มแล้ว"
            className="text-sm leading-6 font-normal"
          />
        )}
      </section>

      {notStarted && campaign.starts_at && (
        <p className="text-sm leading-6 font-semibold" data-testid="group-starts-at">
          เริ่ม {formatDateTime(campaign.starts_at)}
        </p>
      )}

      {/* GB-N29 (กฎ 83): เมื่อ GroupJoin mount อยู่ ให้ GroupJoin แสดงเหตุผลนี้แทน error ของ join (ข้อความเดียว) */}
      {unavailableNotice && !loaded && unavailableNotice}

      {/* mount ไว้แม้หมดเวลา/เข้าร่วมไม่ได้ (joinable=false → ไม่มีฟอร์ม) เพื่อคง error ของ join ที่เพิ่งล้ม เช่น 409 กลุ่มเต็มระหว่างอยู่บนหน้า — qa #238 D2 */}
      {loaded && !notStarted && (
        <GroupJoin
          token={group.join_token}
          product={loaded}
          addresses={addresses}
          maxUnitsPerPerson={campaign.max_units_per_person}
          joinable={joinable && !unavailable}
          unavailableNotice={unavailableNotice}
        />
      )}

      {showOtherGroups && (
        <LocalizedClientLink
          href={`/group-buy/${campaign.id}`}
          className="self-start text-sm leading-6 font-normal text-primary underline underline-offset-4"
          data-testid="group-other-groups-link"
        >
          ดูกลุ่มอื่นของแคมเปญนี้
        </LocalizedClientLink>
      )}

      {/* ลิงก์แชร์ `/g/<token>` + ปุ่มคัดลอก (กฎข้อ 29b, 29g, 82) */}
      {shareable && (
        <section className="flex flex-col gap-y-2">
          <span className="text-xs leading-5 font-normal text-muted-foreground">แชร์ลิงก์นี้ให้เพื่อนเข้าร่วมกลุ่ม</span>
          <a href={shareUrl} className="break-all text-primary underline-offset-4 underline" data-testid="group-share-link">
            {shareUrl}
          </a>
          <div className="self-start">
            <ShareLinkButton
              url={shareUrl}
              label="คัดลอกลิงก์"
              buttonTestId="group-share-copy"
              statusTestId="group-share-copy-status"
            />
          </div>
        </section>
      )}
    </div>
  )
}
