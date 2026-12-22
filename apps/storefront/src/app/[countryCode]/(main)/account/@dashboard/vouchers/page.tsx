import { ChevronLeft, ChevronRight } from "lucide-react"
import { Metadata } from "next"
import { redirect } from "next/navigation"

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination"

import { listCustomerEvouchers } from "@lib/data/evouchers"
import { VOUCHERS_PAGE_SIZE, vouchersHasNext } from "@lib/util/evoucher"
import { pageFromSearchParam, queryWithoutPage, totalPages } from "@lib/util/pagination"
import VoucherCard from "@modules/evoucher/components/voucher-card"

export const metadata: Metadata = {
  title: "บัตรกำนัลของฉัน",
  description: "รหัสบัตรกำนัลที่ได้รับจากคำสั่งซื้อของคุณ",
}

// EV-7b (spec 02 กฎข้อ 22, AC-6): code/PIN ของลูกค้า — render ใหม่ทุกครั้ง ไม่ cache
export const dynamic = "force-dynamic"

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Vouchers(props: Props) {
  // EV-7e (กฎข้อ 29a): หน้าละ 20 รายการตาม `?page=` — ไม่ตัดที่ 100
  const searchParams = await props.searchParams
  const pagination = pageFromSearchParam(searchParams.page, VOUCHERS_PAGE_SIZE)
  // CORE-N7 (กฎข้อ 188): ?page= ผิดรูป → URL ที่ไม่มี page (คง query อื่น) ก่อนอ่าน backend
  if (!pagination.canonical) {
    const { countryCode } = await props.params
    redirect(`/${countryCode}/account/vouchers${queryWithoutPage(searchParams)}`)
  }
  const { evouchers, count } = await listCustomerEvouchers(
    VOUCHERS_PAGE_SIZE,
    pagination.offset
  )
  // CORE-120 (spec 01 กฎข้อ 181): หน้าเกินจำนวน → หน้าสุดท้าย แบบ orders (กฎข้อ 126)
  const lastPage = totalPages(count, VOUCHERS_PAGE_SIZE)
  if (pagination.page > lastPage) {
    const { countryCode } = await props.params
    redirect(`/${countryCode}/account/vouchers${lastPage > 1 ? `?page=${lastPage}` : ""}`)
  }
  const hasPrev = pagination.page > 1
  const hasNext = vouchersHasNext(pagination, count)

  return (
    <div className="w-full" data-testid="vouchers-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4" data-testid="account-page-header">
        <h1 className="text-3xl font-semibold tracking-tight">บัตรกำนัลของฉัน</h1>
        <p className="text-sm leading-6 font-normal">
          รหัสบัตรกำนัลจากคำสั่งซื้อของคุณ คัดลอกรหัสไปใช้ตามวิธีใช้ของพาร์ทเนอร์แต่ละราย
        </p>
      </div>
      {evouchers.length ? (
        <ul className="flex flex-col gap-y-4">
          {evouchers.map((voucher) => (
            <VoucherCard key={voucher.id} voucher={voucher} />
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-6 font-normal text-muted-foreground" data-testid="vouchers-empty">
          ยังไม่มีบัตรกำนัล
        </p>
      )}
      {(hasPrev || hasNext) && (
        // CORE-108 (spec 01 กฎข้อ 169c): `Pagination` ของ shadcn แบบ spec 09 กฎ 66 — ปุ่มก่อน/ถัดไปเป็น `PaginationLink`
        // (testid/href `?page=n` เดิม), หน้าปัจจุบันเป็น `PaginationLink isActive`
        <div className="mt-8">
          <Pagination aria-label="แบ่งหน้าบัตรกำนัล" data-testid="vouchers-pagination">
            <PaginationContent>
              {hasPrev && (
                <PaginationItem>
                  <PaginationLink
                    href={`?page=${pagination.page - 1}`}
                    size="default"
                    data-testid="vouchers-prev"
                  >
                    <ChevronLeft aria-hidden="true" />
                    หน้าก่อนหน้า
                  </PaginationLink>
                </PaginationItem>
              )}
              <PaginationItem>
                <PaginationLink
                  href={`?page=${pagination.page}`}
                  size="default"
                  isActive
                >
                  หน้า {pagination.page}
                </PaginationLink>
              </PaginationItem>
              {hasNext && (
                <PaginationItem>
                  <PaginationLink
                    href={`?page=${pagination.page + 1}`}
                    size="default"
                    data-testid="vouchers-next"
                  >
                    หน้าถัดไป
                    <ChevronRight aria-hidden="true" />
                  </PaginationLink>
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}
