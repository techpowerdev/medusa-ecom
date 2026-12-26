"use client"

import { type CardFlashState, flashPriceAbsent } from "@lib/util/flash-sale"
import {
  useCardFlashPrice,
  useCardFlashPrices,
  useCardFlashReady,
} from "@modules/products/components/flash-sale"
import { Fragment, type ReactNode } from "react"

/** การ์ดกลุ่มที่ render แล้วฝั่ง server + id สินค้า (null = ไม่มีสินค้าใน products ของหน้าแรก → ไม่ render — GB-N24 กฎ 78d) */
export type GroupCardItem = { id: string; productId: string | null; card: ReactNode }

/** GB-7c: โครงส่วน `home-campaigns` (ใช้ทั้งฝั่ง server เมื่อมีการ์ดแฟลช และ `GroupOnlyCampaigns`) */
export function CampaignsSection({ children }: { children: ReactNode }) {
  return (
    <section className="content-container py-12" data-testid="home-campaigns">
      <h2 className="text-lg leading-[1.8rem] mb-6">แคมเปญที่กำลังจัด</h2>
      <ul className="grid grid-cols-1 gap-4 small:grid-cols-2 medium:grid-cols-3">
        {children}
      </ul>
    </section>
  )
}

// GB-N14 (spec 04 กฎข้อ 67b): การ์ดกลุ่ม render เฉพาะเมื่อยืนยันว่าไม่มีราคาแฟลชให้ซื้อ (สิทธิ์หมดนับว่าไม่มี) — ยังไม่ ready/ล้ม → ไม่ render
// GB-N24 (กฎ 78d แก้กฎ 67b): ไม่มีสินค้า (ไม่ขายใน region หรือ listProducts ล้ม) → ไม่ render — นับรวมในกฎ 67e (ไม่มีหัวข้อเปล่า)
const shown = (state: Pick<CardFlashState, "ready" | "prices">, item: GroupCardItem) =>
  item.productId !== null && flashPriceAbsent(state, item.productId)

function FlashGate({ item }: { item: GroupCardItem & { productId: string } }) {
  const ready = useCardFlashReady()
  const price = useCardFlashPrice(item.productId)
  const state = { ready, prices: price ? { [item.productId]: price } : {} }
  return shown(state, item) ? <>{item.card}</> : null
}

/** มีการ์ดแฟลช: อยู่ใต้ `CardFlashPricesProvider` ของส่วนแคมเปญ (request เดียว — กฎข้อ 67a) ตัดสินทีละใบ */
export function GroupCampaignCards({ items }: { items: GroupCardItem[] }) {
  return (
    <>
      {items.map((item) =>
        item.productId === null ? null : <FlashGate key={item.id} item={{ ...item, productId: item.productId }} />
      )}
    </>
  )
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
      {visible.map((item) => (
        <Fragment key={item.id}>{item.card}</Fragment>
      ))}
    </CampaignsSection>
  )
}
