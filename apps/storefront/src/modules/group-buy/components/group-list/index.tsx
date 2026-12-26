import { featuredPool, poolJoinState, rankPools } from "@lib/util/group-list"
import { groupDiscountValue, groupSharePath, type GroupProductResult } from "@lib/util/group-page"
import { FLASH_ITEM_QUOTA_FULL_TEXT } from "@lib/util/flash-sale"
import { canCreateTeam, type ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import Link from "next/link"
import { ItemGroup } from "@/components/ui/item"
import CreateTeamButton from "@modules/home/components/campaigns/create-team-button"
import GroupProduct from "../group-product"
import GroupListItem from "./group-list-item"

type Props = {
  campaign: ActiveGroupBuyCampaign
  /** กฎ 80e: ผลของ data function ร่วมกับหน้า `/g/` */
  product: GroupProductResult
  /** กลุ่มของลูกค้าในแคมเปญนี้ (membership ที่ไม่ใช่ cancelled) — null = ไม่มีหรือไม่รู้ */
  myGroup: { id: string; token: string } | null
  countryCode: string
  now: number
}

// GB-N23 (spec 04 กฎ 77b–c, AC-619): หน้ารายการกลุ่ม pool ของแคมเปญ — แต่ละแถวมีความคืบหน้าและนับถอยหลังของกลุ่มตัวเอง
export default function GroupList({ campaign, product, myGroup, countryCode, now }: Props) {
  const discount = groupDiscountValue(campaign.discount)
  // สินค้าไม่ขายใน region / โหลดล้ม → ไม่มีลิงก์ join และปุ่มสร้างทีม (กฎ 77c → 80e)
  const canAct = "product" in product && product.product !== null
  const ctx = { now, myGroupId: myGroup?.id ?? null, inOtherGroup: myGroup !== null }
  const pools = rankPools(campaign, now).map((pool) => ({ pool, state: poolJoinState(pool, campaign, ctx) }))
  const team = canCreateTeam(campaign)

  return (
    <div className="content-container flex flex-col gap-y-6 py-8 small:py-12" data-testid="group-list-page">
      <header className="flex flex-col gap-y-2">
        <span className="text-xs leading-5 font-normal text-muted-foreground">ซื้อกลุ่ม</span>
        <h1 className="text-3xl font-semibold tracking-tight break-words" data-testid="group-list-title">
          {campaign.name}
        </h1>
        {discount && (
          <p className="text-base leading-6 font-semibold text-primary" data-testid="group-list-discount">
            รับส่วนลด {discount} เมื่อกลุ่มครบเป้าหมาย
          </p>
        )}
      </header>

      <GroupProduct result={product} />

      {campaign.sold_out && (
        <p className="text-sm leading-6 font-semibold text-foreground" data-testid="group-list-sold-out">
          {FLASH_ITEM_QUOTA_FULL_TEXT}
        </p>
      )}

      {myGroup && (
        <p className="text-sm leading-6 font-normal" data-testid="group-list-in-other-group">
          คุณอยู่ในกลุ่มของแคมเปญนี้แล้ว{" "}
          <Link href={groupSharePath(countryCode, myGroup.token)} className="text-primary underline underline-offset-4">
            ไปที่กลุ่มของคุณ
          </Link>
        </p>
      )}

      {pools.length > 0 && (
        <ItemGroup className="gap-y-3" data-testid="group-list">
          {pools.map(({ pool, state }, i) => (
            <GroupListItem
              key={pool.id}
              pool={pool}
              campaign={campaign}
              state={state}
              index={i + 1}
              canJoin={canAct}
              countryCode={countryCode}
              now={now}
            />
          ))}
        </ItemGroup>
      )}

      {!featuredPool(campaign, now) && !team && !campaign.sold_out && (
        <p className="text-sm leading-6 font-normal" data-testid="group-list-empty">
          ยังไม่มีกลุ่มที่รับสมาชิกใหม่
        </p>
      )}

      {team && canAct && !campaign.sold_out && !myGroup && (
        <div className="self-start">
          <CreateTeamButton campaignId={campaign.id} countryCode={countryCode} />
        </div>
      )}
    </div>
  )
}
