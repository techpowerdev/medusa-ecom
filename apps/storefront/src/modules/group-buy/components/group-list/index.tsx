import { getProductPrice } from "@lib/util/get-product-price"
import { featuredPool, poolJoinState, rankPools } from "@lib/util/group-list"
import { groupDiscountValue, groupSharePath } from "@lib/util/group-page"
import { FLASH_ITEM_QUOTA_FULL_TEXT } from "@lib/util/flash-sale"
import { canCreateTeam, type ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import { HttpTypes } from "@medusajs/types"
import Link from "next/link"
import { ItemGroup } from "@/components/ui/item"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CreateTeamButton from "@modules/home/components/campaigns/create-team-button"
import Thumbnail from "@modules/products/components/thumbnail"
import GroupListItem from "./group-list-item"

/** กฎ 80e: `listProducts` สำเร็จ (สินค้าหรือ null = ไม่ขายใน region) แยกจากโหลดล้ม */
export type GroupListProduct = { product: HttpTypes.StoreProduct | null } | { error: true }

type Props = {
  campaign: ActiveGroupBuyCampaign
  product: GroupListProduct
  /** กลุ่มของลูกค้าในแคมเปญนี้ (membership ที่ไม่ใช่ cancelled) — null = ไม่มีหรือไม่รู้ */
  myGroup: { id: string; token: string } | null
  countryCode: string
  now: number
}

// GB-N23 (spec 04 กฎ 77b–c, AC-619): หน้ารายการกลุ่ม pool ของแคมเปญ — แต่ละแถวมีความคืบหน้าและนับถอยหลังของกลุ่มตัวเอง
export default function GroupList({ campaign, product, myGroup, countryCode, now }: Props) {
  const discount = groupDiscountValue(campaign.discount)
  const loaded = "product" in product ? product.product : null
  const price = loaded ? getProductPrice({ product: loaded }).cheapestPrice : null
  // สินค้าไม่ขายใน region / โหลดล้ม → ไม่มีลิงก์ join และปุ่มสร้างทีม (กฎ 77c → 80e)
  const canAct = loaded !== null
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

      {loaded ? (
        <LocalizedClientLink href={`/products/${loaded.handle}`} className="flex items-center gap-x-4" data-testid="group-product">
          <div className="w-24 shrink-0">
            <Thumbnail thumbnail={loaded.thumbnail} images={loaded.images} size="square" alt={loaded.title} />
          </div>
          <div className="flex min-w-0 flex-col gap-y-1">
            <span className="text-sm leading-6 font-semibold break-words">{loaded.title}</span>
            {price && (
              <span className="text-xs leading-5 font-normal text-muted-foreground">ราคาปกติเริ่มต้น {price.calculated_price}</span>
            )}
          </div>
        </LocalizedClientLink>
      ) : "error" in product ? (
        <p className="text-sm leading-6 font-normal" data-testid="group-product-load-error">
          โหลดข้อมูลสินค้าไม่สำเร็จ กรุณาลองใหม่
        </p>
      ) : (
        <p className="text-sm leading-6 font-normal" data-testid="group-product-unavailable">
          สินค้านี้ยังไม่เปิดขายในประเทศที่คุณเลือก
        </p>
      )}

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
