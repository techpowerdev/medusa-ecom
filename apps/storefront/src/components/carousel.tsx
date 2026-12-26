"use client"

import * as React from "react"

import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"

// GB-N25 (spec 04 กฎ 79, ADR-055): แถวปัดด้านข้างบนจอ < small (1024px) / grid 2 คอลัมน์บนจอ ≥ small ใน DOM ชุดเดียว
// ประกอบจาก Carousel/CarouselContent/CarouselItem ของ shadcn (src/components/ui/carousel.tsx ตรงผล CLI) — Embla ปิด (`active: false`)
// ที่ ≥ small ผ่าน option `breakpoints` แล้ว class `small:*` เปลี่ยนเป็น grid; ไม่มีปุ่มลูกศร (กฎ 79b) — ปัด/drag หรือ Tab/ลูกศรบนคีย์บอร์ด
// (Embla เลื่อนไปใบที่ได้ focus ด้วย Tab; ลูกศรซ้าย/ขวาเลื่อนทีละใบ — keydown ของ Carousel)
// จอ < small: แถวล้นถึงขอบจอ (`-mx-6` เท่า padding ของ `content-container`) — padding ซ้ายของแถว + margin ขวาของใบสุดท้าย 1.5rem
// ให้ใบแรก/ใบสุดท้ายตรงแนว content (Embla นับ padding ของ container เป็น startGap และ margin ขวาของใบสุดท้ายเป็น endGap)
// การ์ดกว้าง 83vw (~85% ของ viewport — กฎ 79b) และยังเห็นขอบใบถัดไปที่ 320/390
// ใช้ `cn` ของ `@/lib/utils` แบบ wrapper อื่น — ห้ามส่ง utility ขนาดฟอนต์ของ globals.css (spec 09 กฎ 2)
export const SWIPE_ROW_DESKTOP_QUERY = "(min-width: 1024px)"
/** ระยะจากขอบซ้ายของแถวถึงใบที่ snap (px) = padding ของ content-container (1.5rem) — ใบที่ปัดมาหยุดตรงแนว content แบบใบแรก */
const SNAP_OFFSET_PX = 24
const alignToContent = () => SNAP_OFFSET_PX

// GB-N30 (spec 04 กฎ 86): เคารพ `prefers-reduced-motion: reduce` — Embla ไม่มี option นี้เอง (ui/carousel.tsx ตรงผล CLI ห้ามแก้)
// จึงตั้งผ่าน wrapper: `duration: 0` = scrollNext/scrollPrev/ลูกศรคีย์บอร์ดเลื่อนทันที (ScrollBody ของ Embla 8.6 ถือ duration 0 เป็น instant)
// ส่วนหลังปล่อยนิ้ว/เมาส์ Embla ใช้ความเร็วตายตัว (ไม่อ่าน option) → ที่ `pointerUp` สั่ง `scrollTo(snap ที่เลือก, jump = true)` ให้หยุดที่ snap ทันที
// ระหว่างลากใบยังตามนิ้ว (การควบคุมโดยตรง ไม่ใช่ animation) · `data-reduced-motion` บน region บอกว่า option ใหม่มีผลแล้ว (e2e รอ attribute นี้)
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(onChange: () => void) {
  const mql = window.matchMedia(REDUCED_MOTION_QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

/** ค่าเริ่มต้นฝั่ง server = false (ไม่รู้ค่าของเครื่อง) แล้วอ่านค่าจริงตอน hydrate */
function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false
  )
}

function jumpToSelected(api: NonNullable<CarouselApi>) {
  api.scrollTo(api.selectedScrollSnap(), true)
}

function SwipeRow({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<typeof CarouselContent> & { label: string }) {
  const reduceMotion = usePrefersReducedMotion()
  const [api, setApi] = React.useState<CarouselApi>()

  React.useEffect(() => {
    if (!api || !reduceMotion) return
    api.on("pointerUp", jumpToSelected)
    return () => {
      api.off("pointerUp", jumpToSelected)
    }
  }, [api, reduceMotion])

  return (
    <Carousel
      aria-label={label}
      className="-mx-6 small:mx-0"
      setApi={setApi}
      data-reduced-motion={reduceMotion || undefined}
      opts={{
        align: alignToContent,
        breakpoints: { [SWIPE_ROW_DESKTOP_QUERY]: { active: false } },
        ...(reduceMotion && { duration: 0 }),
      }}
    >
      <CarouselContent className={cn("pl-6 small:ml-0 small:grid small:grid-cols-2 small:gap-4 small:pl-0", className)} {...props}>
        {children}
      </CarouselContent>
    </Carousel>
  )
}

/** ใบในแถว: การ์ด 83vw (+ pl-4 ของ CLI) ให้เห็นขอบใบถัดไป (ใบเดียว = เต็มแนว content — กฎ 79d); `wide` = เต็มแถวของ grid บนจอ ≥ small */
function SwipeRowItem({ wide = false, className, ...props }: React.ComponentProps<typeof CarouselItem> & { wide?: boolean }) {
  return (
    <CarouselItem
      className={cn(
        "basis-[calc(83vw+1rem)] last:mr-6 only:basis-[calc(100%-1.5rem)] small:pl-0 small:last:mr-0",
        wide && "small:col-span-full",
        className
      )}
      {...props}
    />
  )
}

export { SwipeRow, SwipeRowItem }
