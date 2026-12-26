"use client"

import { type CardFlashState, flashPriceAbsent } from "@lib/util/flash-sale"
import { useCardFlashPrices, useCardFlashState } from "@modules/products/components/flash-sale"
import type { ReactNode } from "react"

import { SwipeRow, SwipeRowItem } from "@/components/carousel"

/** การ์ดกลุ่มที่ render แล้วฝั่ง server + id สินค้า (null = ไม่มีสินค้าใน products ของหน้าแรก → ไม่ render — GB-N24 กฎ 78d) */
export type GroupCardItem = { id: string; productId: string | null; card: ReactNode }

const SECTION_TITLE = "แคมเปญที่กำลังจัด"

/**
 * GB-7c: โครงส่วน `home-campaigns` (ใช้ทั้งฝั่ง server เมื่อมีการ์ดแฟลช และ `GroupOnlyCampaigns`)
 * GB-N25 (spec 04 กฎ 79, ADR-055): จอ < small ปัดด้านข้าง / ≥ small grid 2 คอลัมน์ — ลูกคือ `CampaignSlides`/`Slides`
 */
export function CampaignsSection({ children }: { children: ReactNode }) {
  return (
    <section className="content-container py-12" data-testid="home-campaigns">
      <h2 className="text-lg leading-[1.8rem] mb-6">{SECTION_TITLE}</h2>
      <SwipeRow label={SECTION_TITLE} data-testid="home-campaigns-list">
        {children}
      </SwipeRow>
    </section>
  )
}

/** การ์ดแฟลชที่ render แล้วฝั่ง server (`wide` = มีแถวสินค้า เต็มแถวบนจอ ≥ small — FS-44 กฎข้อ 49d) */
export type FlashCardItem = { id: string; wide: boolean; card: ReactNode }

/** GB-N25: ใบของส่วนแคมเปญ — ชื่อใบ "i จาก N" ตามแบบ carousel ของ WAI-ARIA APG */
export function CampaignSlide({
  index,
  total,
  wide,
  children,
}: {
  index: number
  total: number
  wide?: boolean
  children: ReactNode
}) {
  return (
    <SwipeRowItem wide={wide} aria-label={`${index} จาก ${total}`} data-testid="home-campaigns-item">
      {children}
    </SwipeRowItem>
  )
}

// GB-N14 (spec 04 กฎข้อ 67b): การ์ดกลุ่ม render เฉพาะเมื่อยืนยันว่าไม่มีราคาแฟลชให้ซื้อ (สิทธิ์หมดนับว่าไม่มี) — ยังไม่ ready/ล้ม → ไม่ render
// GB-N24 (กฎ 78d แก้กฎ 67b): ไม่มีสินค้า (ไม่ขายใน region หรือ listProducts ล้ม) → ไม่ render — นับรวมในกฎ 67e (ไม่มีหัวข้อเปล่า)
const shown = (state: Pick<CardFlashState, "ready" | "prices">, item: GroupCardItem) =>
  item.productId !== null && flashPriceAbsent(state, item.productId)

/** ใบทั้งหมดตามลำดับเดิม (แฟลชก่อน แล้วการ์ดกลุ่มที่แสดงได้) — นับ N จากใบที่ render จริง */
function Slides({ flash, groups }: { flash: FlashCardItem[]; groups: GroupCardItem[] }) {
  const total = flash.length + groups.length
  return (
    <>
      {flash.map((item, i) => (
        <CampaignSlide key={item.id} index={i + 1} total={total} wide={item.wide}>
          {item.card}
        </CampaignSlide>
      ))}
      {groups.map((item, i) => (
        <CampaignSlide key={item.id} index={flash.length + i + 1} total={total}>
          {item.card}
        </CampaignSlide>
      ))}
    </>
  )
}

/** มีการ์ดแฟลช: อยู่ใต้ `CardFlashPricesProvider` ของส่วนแคมเปญ (request เดียว — กฎข้อ 67a) ตัดสินการ์ดกลุ่มทีละใบ */
export function CampaignSlides({ flash, items }: { flash: FlashCardItem[]; items: GroupCardItem[] }) {
  const state = useCardFlashState()
  return <Slides flash={flash} groups={items.filter((item) => shown(state, item))} />
}

/**
 * ไม่มีการ์ดแฟลช (กฎข้อ 67e): ไม่มีการ์ดกลุ่มที่ render ได้ → ไม่ render ทั้งส่วน (ไม่มีหัวข้อเปล่า)
 * ไม่มี consumer อื่นของราคาแฟลช จึงดึงสถานะเองด้วย hook เดียวกับ `CardFlashPricesProvider` (ยัง request เดียว)
 */
export function GroupOnlyCampaigns({
  regionId,
  variantIdsByProduct,
  items,
}: {
  regionId: string
  variantIdsByProduct: Record<string, string[]>
  items: GroupCardItem[]
}) {
  const state = useCardFlashPrices(regionId, variantIdsByProduct)
  const visible = items.filter((item) => shown(state, item))
  if (!visible.length) return null
  return (
    <CampaignsSection>
      <Slides flash={[]} groups={visible} />
    </CampaignsSection>
  )
}
