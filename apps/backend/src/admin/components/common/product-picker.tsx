import { ProductCell, ProductStatusCell } from "@medusajs/dashboard/components"
import { useProducts } from "@medusajs/dashboard/hooks"
import { HttpTypes } from "@medusajs/framework/types"
import {
  createDataTableColumnHelper,
  DataTable,
  DataTablePaginationState,
  DataTableRowSelectionState,
  Text,
  useDataTable,
} from "@medusajs/ui"
import { keepPreviousData } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { pickerSelection, type ProductPickerMode } from "../../lib/product-picker"
import { usePaginationTranslations } from "./use-pagination-translations"

type Product = Pick<HttpTypes.AdminProduct, "id" | "title" | "status" | "thumbnail">

const columnHelper = createDataTableColumnHelper<Product>()

// GB-6b2: dashboard ไม่ export product picker ให้ extension → DataTable ของ ui (อยู่ใน modal — spec 08)
// ADM-7 (spec 08 AC-10): ดึงสินค้าด้วย useProducts ของ dashboard (query key ของ Medusa) แทนการเรียก sdk เอง
// GB-6e (spec 04 กฎข้อ 30d, AC-50): single select — เลือกตัวใหม่แทนตัวเดิม; id อยู่ใน state ของฟอร์ม จึงคงอยู่ข้ามหน้า/การค้นหา
// AF-30 (spec 05 กฎ 55a, ADR-044 D3): ย้ายจาก group-buy เป็น common + prop `mode`; ชื่อ/สถานะใช้ cell ของ dashboard
export const ProductPicker = ({
  mode,
  value,
  onChange,
  error,
  errorTestId,
  "data-testid": testId,
}: {
  mode: ProductPickerMode
  value: string[]
  onChange: (ids: string[]) => void
  error?: string | null
  errorTestId?: string
  "data-testid": string
}) => {
  const { t } = useTranslation("ecom-common")
  const paginationTranslations = usePaginationTranslations()
  const columns = useMemo(
    () => [
      // GB-6e: single เลือกได้สินค้าเดียว — ไม่มีช่อง "เลือกทั้งหน้า"
      mode === "single" ? columnHelper.select({ header: () => null }) : columnHelper.select(),
      columnHelper.accessor("title", {
        header: t("productPicker.columns.product"),
        cell: ({ row }) => <ProductCell product={row.original} />,
      }),
      columnHelper.accessor("status", {
        header: t("productPicker.columns.status"),
        cell: ({ getValue }) => <ProductStatusCell status={getValue()} />,
      }),
    ],
    [t, mode]
  )
  const [search, setSearch] = useState("")
  const [pagination, setPagination] = useState<DataTablePaginationState>({ pageIndex: 0, pageSize: 5 })
  const limit = pagination.pageSize
  const offset = pagination.pageIndex * limit

  const { products, count, isLoading } = useProducts(
    { q: search || undefined, limit, offset, fields: "id,title,status,thumbnail" },
    { placeholderData: keepPreviousData }
  )

  const rowSelection = useMemo(
    () => Object.fromEntries(value.map((id) => [id, true])) as DataTableRowSelectionState,
    [value]
  )

  const table = useDataTable({
    data: (products ?? []) as Product[],
    columns,
    getRowId: (product) => product.id,
    rowCount: count ?? 0,
    isLoading,
    rowSelection: {
      state: rowSelection,
      onRowSelectionChange: (next) => onChange(pickerSelection(mode, value, next)),
    },
    search: {
      state: search,
      onSearchChange: (q) => {
        setSearch(q)
        setPagination((p) => ({ ...p, pageIndex: 0 }))
      },
    },
    pagination: { state: pagination, onPaginationChange: setPagination },
  })

  return (
    <div data-testid={testId} className="flex flex-col gap-y-2">
      <Text size="small" weight="plus">
        {t("productPicker.product")}
      </Text>
      {/* โหมด multiple: ข้อความจำนวน/รายการที่เลือกมาใน AF-31 (กฎ 55b) */}
      {mode === "single" && (
        <Text size="xsmall" className="text-ui-fg-subtle" data-testid={`${testId}-count`}>
          {value.length ? t("productPicker.summarySelected") : t("productPicker.summaryNone")}
        </Text>
      )}
      {error && (
        <Text size="xsmall" className="text-ui-fg-error" data-testid={errorTestId ?? `${testId}-error`}>
          {error}
        </Text>
      )}
      <div className="shadow-elevation-card-rest rounded-lg">
        <DataTable instance={table}>
          <DataTable.Toolbar>
            <DataTable.Search placeholder={t("productPicker.search")} />
          </DataTable.Toolbar>
          <DataTable.Table />
          <DataTable.Pagination translations={paginationTranslations} />
        </DataTable>
      </div>
    </div>
  )
}
