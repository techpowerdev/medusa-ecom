"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@/components/button"
import { Input } from "@/components/ui/input"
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
 */
const SearchForm = ({ countryCode, defaultValue, className }: SearchFormProps) => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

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
        id="search-q"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="ค้นหาสินค้า"
        data-testid="search-query-input"
      />
      <Button type="submit" isLoading={isPending} data-testid="search-submit">
        ค้นหา
      </Button>
    </form>
  )
}

export default SearchForm
