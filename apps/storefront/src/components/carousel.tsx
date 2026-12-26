"use client"

import * as React from "react"

import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"

// GB-N25 (spec 04 กฎ 79, ADR-055): แถวปัดด้านข้างบนจอ < small (1024px) / grid 2 คอลัมน์บนจอ ≥ small ใน DOM ชุดเดียว
// ประกอบจาก Carousel/CarouselContent/CarouselItem ของ shadcn (src/components/ui/carousel.tsx ตรงผล CLI) — Embla ปิด (`active: false`)
// ที่ ≥ small ผ่าน option `breakpoints` แล้ว class `small:*` เปลี่ยนเป็น grid; ไม่มีปุ่มลูกศร (กฎ 79b) — ปัด/drag หรือ Tab/ลูกศรบนคีย์บอร์ด
// (Embla เลื่อนไปใบที่ได้ focus ด้วย Tab; ลูกศรซ้าย/ขวาเลื่อนทีละใบ — keydown ของ Carousel)
// ใช้ `cn` ของ `@/lib/utils` แบบ wrapper อื่น — ห้ามส่ง utility ขนาดฟอนต์ของ globals.css (spec 09 กฎ 2)
export const SWIPE_ROW_DESKTOP_QUERY = "(min-width: 1024px)"

function SwipeRow({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<typeof CarouselContent> & { label: string }) {
  return (
    <Carousel aria-label={label} opts={{ align: "start", breakpoints: { [SWIPE_ROW_DESKTOP_QUERY]: { active: false } } }}>
      <CarouselContent className={cn("small:ml-0 small:grid small:grid-cols-2 small:gap-4", className)} {...props}>
        {children}
      </CarouselContent>
    </Carousel>
  )
}

/** ใบในแถว: กว้าง 85% ให้เห็นขอบใบถัดไป (ใบเดียว = เต็มแถว — กฎ 79d); `wide` = เต็มแถวของ grid บนจอ ≥ small */
function SwipeRowItem({ wide = false, className, ...props }: React.ComponentProps<typeof CarouselItem> & { wide?: boolean }) {
  return (
    <CarouselItem
      className={cn("basis-[85%] only:basis-full small:pl-0", wide && "small:col-span-full", className)}
      {...props}
    />
  )
}

export { SwipeRow, SwipeRowItem }
