"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useTransition } from "react"

import { Button } from "@/components/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

type SearchFormProps = {
  countryCode: string
  defaultValue?: string
  className?: string
}

/**
 * Plain GET form so search works without JavaScript and for browser agents.
 * SFUI-N9 (spec 09 กฎ 123b1): มี JS → router.push ใน startTransition แล้ว search-submit busy (spinner + disabled + aria-busy)
 * จนหน้าใหม่พร้อม — URL เดียวกับ GET เดิม (คำว่าง → `?q=`)
 * SFUI-N11 (กฎ 125): ระหว่าง pending ใช้ `busy` (ไม่ใช่ `isLoading` ที่แทนข้อความด้วย "กำลังดำเนินการ...") — "ค้นหา" โปร่งใสคงความกว้าง/ชื่อปุ่ม
 * และ Spinner วางทับกลางปุ่มใน span (ไม่เป็นลูกตรงของปุ่ม — `has-[>svg]:px-3` ของ shadcn จะลด padding)
 * SFUI-N12 (กฎ 126): หน้า /search ไม่ remount ฟอร์มตามคำค้น (focus คงที่ช่อง) — เมื่อคำของ URL เปลี่ยน (ค้นใหม่, Back/Forward)
 * ตั้งค่าช่อง (uncontrolled) = `defaultValue` ใหม่; ตอน mount ไม่แตะค่า (คงสิ่งที่พิมพ์ก่อน hydrate) และไม่ย้าย focus
 */
const SearchForm = ({ countryCode, defaultValue, className }: SearchFormProps) => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)
  const syncedValue = useRef(defaultValue)

  useEffect(() => {
    if (syncedValue.current === defaultValue) return
    syncedValue.current = defaultValue
    if (inputRef.current) inputRef.current.value = defaultValue ?? ""
  }, [defaultValue])

  return (
    <form
      role="search"
      method="get"
      action={`/${countryCode}/search`}
      onSubmit={(event) => {
        event.preventDefault()
        if (isPending) return
        const q = String(new FormData(event.currentTarget).get("q") ?? "")
        startTransition(() => router.push(`/${countryCode}/search?q=${encodeURIComponent(q)}`))
      }}
      className={cn("flex gap-2", className)}
      {...{
        toolname: "search_products",
        tooldescription: "Search the store's products by keyword",
      }}
    >
      <label htmlFor="search-q" className="sr-only">
        ค้นหาสินค้า
      </label>
      {/* SFUI-19c (spec 09 กฎ 65a): ตัวอย่าง docs "Input with button" ของ shadcn */}
      <Input
        ref={inputRef}
        id="search-q"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="ค้นหาสินค้า"
        data-testid="search-query-input"
      />
      <Button type="submit" busy={isPending} className="relative" data-testid="search-submit">
        {isPending ? (
          <>
            <span className="text-transparent">ค้นหา</span>
            <span className="absolute inset-0 flex items-center justify-center">
              <Spinner aria-label="กำลังโหลด" aria-hidden="true" className="motion-reduce:animate-none" />
            </span>
          </>
        ) : (
          "ค้นหา"
        )}
      </Button>
    </form>
  )
}

export default SearchForm
