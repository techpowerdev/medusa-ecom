// spec 08 static checks ของ src/admin — AC-2 (ADM-1, ADM-8a), AC-3/AC-4 (ADM-2b), AC-5 (ADM-2a), AC-6 (ADM-3), AC-7 (ADM-4), AC-12 (ADM-9), AC-13 (ADM-8b)
import { existsSync, readdirSync, readFileSync } from "fs"
import { join } from "path"

const ADMIN_DIR = join(__dirname, "..")
const ROUTES_DIR = join(ADMIN_DIR, "routes")

// route ที่ยังไม่ได้ทำตาม AC-2 — ว่างตั้งแต่ ADM-8a (route ใหม่ที่ยังไม่มี icon ต้องเพิ่มที่นี่ชั่วคราว)
const ICON_PENDING: string[] = []

const routePages = readdirSync(ROUTES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => ({ name: d.name, file: join(ROUTES_DIR, d.name, "page.tsx") }))
  .map((r) => ({ ...r, src: readFileSync(r.file, "utf8") }))
  .filter((r) => r.src.includes("defineRouteConfig("))

describe("route config icon (spec 08 AC-2)", () => {
  it("พบ route ที่ต้องตรวจ", () => {
    expect(routePages.map((r) => r.name)).toEqual(
      expect.arrayContaining(["evouchers", "group-buying"])
    )
  })

  it.each(routePages.filter((r) => !ICON_PENDING.includes(r.name)).map((r) => [r.name, r.src]))(
    "%s มี icon ที่ import จาก @medusajs/icons",
    (_name, src) => {
      const config = src.slice(src.indexOf("defineRouteConfig("))
      const icon = config.match(/\bicon:\s*([A-Za-z0-9_]+)/)
      expect(icon).not.toBeNull()
      const importRe = new RegExp(
        `import\\s*{[^}]*\\b${icon![1]}\\b[^}]*}\\s*from\\s*["']@medusajs/icons["']`
      )
      expect(src).toMatch(importRe)
    }
  )

  // review #186: ลืมลบ route ออกจาก ICON_PENDING หลังใส่ icon แล้ว → ล้ม (it ธรรมดาเพราะ it.each ไม่รับ array ว่าง)
  it("route ใน ICON_PENDING ยังไม่มี icon: (ใส่แล้วต้องลบออกจากรายการ)", () => {
    const withIcon = routePages
      .filter((r) => ICON_PENDING.includes(r.name))
      .filter((r) => /\bicon:/.test(r.src.slice(r.src.indexOf("defineRouteConfig("))))
      .map((r) => r.name)
    expect(withIcon).toEqual([])
  })
})

// spec 08 กฎ 55 / AC-56 (ADM-51): icon sidebar ของ route เราต้องไม่ซ้ำกันเอง ไม่ซ้ำเมนูหลัก และเป็นโทนเดียว (currentColor)
// icon ของเมนูหลัก — อ่านจาก @medusajs/dashboard 2.22.1 src/components/layout/main-layout/main-layout.tsx
// (useCoreRoutes: Orders, Products, Inventory, Customers, Promotions, Price Lists)
const CORE_MENU_ICONS = ["ShoppingCart", "Tag", "Buildings", "Users", "ReceiptPercent", "CurrencyDollar"]
const EXPECTED_ROUTE_ICONS: Record<string, string> = {
  evouchers: "Gift",
  affiliate: "Link",
  "group-buying": "UserGroup",
}
const routeIcon = (src: string) =>
  src.slice(src.indexOf("defineRouteConfig(")).match(/\bicon:\s*([A-Za-z0-9_]+)/)?.[1]

describe("icon sidebar ของ route เรา (spec 08 AC-56, กฎ 55)", () => {
  const icons = routePages.map((r) => [r.name, routeIcon(r.src)] as const)

  it("evouchers = Gift, affiliate = Link, group-buying = UserGroup", () => {
    const actual = Object.fromEntries(
      icons.filter(([name]) => name in EXPECTED_ROUTE_ICONS)
    )
    expect(actual).toEqual(EXPECTED_ROUTE_ICONS)
  })

  it("icon ของ route เราไม่ซ้ำกันเอง", () => {
    const names = icons.map(([, icon]) => icon)
    expect(new Set(names).size).toBe(names.length)
  })

  it("icon ของ route เราไม่ซ้ำ icon ของเมนูหลักของ dashboard", () => {
    expect(icons.filter(([, icon]) => CORE_MENU_ICONS.includes(icon!))).toEqual([])
  })

  it.each(icons)("%s: icon (%s) ไม่มี fill สีคงที่นอก clipPath", (_name, icon) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const React = require("react")
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { renderToStaticMarkup } = require("react-dom/server")
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Icon = require("@medusajs/icons")[icon!]
    expect(Icon).toBeDefined()
    const markup: string = renderToStaticMarkup(React.createElement(Icon))
    expect(markup.replace(/<clipPath[\s\S]*?<\/clipPath>/g, "")).not.toMatch(/fill="#/)
  })
})

// ไฟล์ .ts/.tsx ทั้งหมดใน src/admin (ยกเว้น test) เป็น path สัมพัทธ์ เช่น "widgets/order-evouchers.tsx"
const adminFiles: string[] = (readdirSync(ADMIN_DIR, { recursive: true }) as string[])
  .map((f) => f.split("\\").join("/"))
  .filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__/"))
const read = (file: string) => readFileSync(join(ADMIN_DIR, file), "utf8")

describe("Header + SectionRow (spec 08 AC-5)", () => {
  it("components/common/header.tsx ถูก import อย่างน้อย 2 ไฟล์", () => {
    const importers = adminFiles.filter((f) =>
      /from\s*["'](?:\.{1,2}\/)+components\/common\/header["']/.test(read(f))
    )
    expect(importers.length).toBeGreaterThanOrEqual(2)
  })

  it.each(["widgets/flash-sale-options.tsx", "widgets/variant-evoucher-pool.tsx"])(
    "%s ใช้ SectionRow จาก @medusajs/dashboard/components แทน Field/Row เอง",
    (file) => {
      const src = read(file)
      expect(src).toMatch(
        /import\s*{[^}]*\bSectionRow\b[^}]*}\s*from\s*["']@medusajs\/dashboard\/components["']/
      )
      expect(src).not.toMatch(/const (Field|Row) =/)
    }
  )
})

// spec 08 กฎ 4–6, AC-12: pattern ต้องห้ามในทุกไฟล์ของ src/admin (รายการข้อยกเว้นของ AC-4 ว่างแล้วตั้งแต่ ADM-9) (กันกดซ้ำด้วย createSingleFlight, วันเวลาด้วย useDate/DatePicker,
// เงินด้วย getLocaleAmount)
const FORBIDDEN: [string, RegExp][] = [
  ["useRef(false)", /useRef\(\s*false\s*\)/],
  ["datetime-local", /datetime-local/],
  ["ictToIso", /\bictToIso\b/],
  ["isoToIct", /\bisoToIct\b/],
  ["timeZone:", /\btimeZone\s*:/],
  ["toLocaleString(", /\.toLocaleString\(/],
  ["toLocaleDateString(", /\.toLocaleDateString\(/],
  ["Intl.DateTimeFormat(", /\bIntl\.DateTimeFormat\(/],
  ["Intl.NumberFormat(", /\bIntl\.NumberFormat\(/],
]

describe("pattern ต้องห้ามของกฎ 4–6 (spec 08 AC-4)", () => {
  it("ตรวจไฟล์ที่ ADM-2a/2b/9 ปรับแล้ว", () => {
    expect(adminFiles).toEqual(
      expect.arrayContaining([
        "widgets/flash-sale-options.tsx",
        "widgets/order-evouchers.tsx",
        "components/group-buy/group-members.tsx",
        "routes/group-buying/[id]/page.tsx",
        "lib/evoucher.ts",
        "lib/group-buy.ts",
        "components/affiliate/program-form.tsx",
        "components/affiliate/payout-form.tsx",
        "lib/affiliate-program-form.ts",
        "lib/affiliate-payout.ts",
      ])
    )
  })

  it.each(adminFiles)("%s ไม่มี pattern ต้องห้าม", (file) => {
    const src = read(file)
    const found = FORBIDDEN.filter(([, re]) => re.test(src)).map(([name]) => name)
    expect(found).toEqual([])
  })
})

describe("กันกดซ้ำด้วย createSingleFlight (spec 08 กฎ 4, ADM-2b)", () => {
  it.each([
    "widgets/flash-sale-options.tsx",
    "widgets/order-evouchers.tsx",
    "components/group-buy/group-members.tsx",
    "components/group-buy/groups-section.tsx",
    "routes/group-buying/[id]/page.tsx",
    "components/evoucher/codes-table.tsx",
  ])("%s ใช้ useState(createSingleFlight) และไม่มี useRef", (file) => {
    const src = read(file)
    expect(src).toMatch(/useState\(createSingleFlight\)/)
    expect(src).not.toMatch(/\buseRef\b/)
  })
})

describe("แสดงวันเวลาด้วย useDate (spec 08 AC-3, ADM-2b)", () => {
  it.each(["lib/evoucher.ts", "lib/group-buy.ts"])("%s ไม่มี formatDate/formatDateTime", (file) => {
    expect(read(file)).not.toMatch(/\bformatDate(Time)?\b/)
  })

  it.each([
    "widgets/order-evouchers.tsx",
    "components/evoucher/codes-table.tsx",
    "components/group-buy/group-members.tsx",
    "components/group-buy/groups-section.tsx",
    "routes/group-buying/page.tsx",
    "routes/group-buying/[id]/page.tsx",
  ])("%s (ผู้เรียกเดิม) ใช้ useDate จาก @medusajs/dashboard/hooks", (file) => {
    const src = read(file)
    expect(src).toMatch(/import\s*{[^}]*\buseDate\b[^}]*}\s*from\s*["']@medusajs\/dashboard\/hooks["']/)
    expect(src).not.toMatch(/\bformatDate(Time)?\b/)
  })
})

describe("ฟอร์ม pilot ใช้ Form + KeyboundForm + zod (spec 08 AC-6, กฎ 8, ADM-3)", () => {
  it.each(["widgets/flash-sale-options.tsx", "widgets/variant-evoucher-pool.tsx"])(
    "%s ใช้ Form/KeyboundForm ของ dashboard + useForm + zodResolver และไม่ถือค่าฟอร์มด้วย useState",
    (file) => {
      const src = read(file)
      expect(src).toMatch(
        /import\s*{[^}]*\bForm\b[^}]*\bKeyboundForm\b[^}]*}\s*from\s*["']@medusajs\/dashboard\/components["']/
      )
      expect(src).toMatch(/import\s*{[^}]*\buseForm\b[^}]*}\s*from\s*["']react-hook-form["']/)
      expect(src).toMatch(/import\s*{[^}]*\bzodResolver\b[^}]*}\s*from\s*["']@hookform\/resolvers\/zod["']/)
      // กันกดซ้ำด้วย single-flight — variant pool (ฟอร์มสร้างของกฎ 43) ตรวจ useSingleFlight + disabled แยกใน describe ของกฎ 50 (ADM-48)
      expect(src).toMatch(/useState\(createSingleFlight\)|useSingleFlight\(\)/)
      expect(src).not.toMatch(/\b(toForm|EMPTY|parseLimit|setForm)\b/)
      expect(src).not.toMatch(/\buseRef\b/)
    }
  )

  it.each(["lib/flash-sale-form.ts", "lib/evoucher-pool-form.ts"])(
    "%s ใช้ optionalInt จาก @medusajs/dashboard/lib (ไม่ import ui/components/hooks — กฎ 2)",
    (file) => {
      const src = read(file)
      expect(src).toMatch(/import\s*{[^}]*\boptionalInt\b[^}]*}\s*from\s*["']@medusajs\/dashboard\/lib["']/)
      expect(src).not.toMatch(/from\s*["']@medusajs\/(ui|dashboard\/components|dashboard\/hooks)["']/)
    }
  )
})

const importsFrom = (src: string, name: string, from: string) =>
  new RegExp(`import\\s*{[^}]*\\b${name}\\b[^}]*}\\s*from\\s*["']${from}["']`).test(src)

describe("หน้า e-voucher ใช้ของ Medusa (spec 08 AC-7, ADM-4)", () => {
  it.each(["components/evoucher/pools-table.tsx", "components/evoucher/codes-table.tsx"])(
    "%s ใช้ DataTable ของ @medusajs/dashboard/components (แบ่งหน้าใน URL) ไม่ใช่ state เอง",
    (file) => {
      const src = read(file)
      expect(importsFrom(src, "DataTable", "@medusajs/dashboard/components")).toBe(true)
      expect(importsFrom(src, "DataTable", "@medusajs/ui")).toBe(false)
      expect(src).not.toMatch(/\bDataTablePaginationState\b/)
      // ADM-10: offset จาก URL ผ่าน usePageOffset (กฎ 13)
      expect(src).toMatch(/usePageOffset\(PREFIX,/)
    }
  )

  it("codes-table: Reveal ต่อแถวอยู่ใน ActionMenu (trigger evoucher-code-row-actions) และกรองสถานะด้วย filters ของ DataTable", () => {
    const src = read("components/evoucher/codes-table.tsx")
    expect(importsFrom(src, "ActionMenu", "@medusajs/dashboard/components")).toBe(true)
    expect(src).toContain('data-testid="evoucher-code-row-actions"')
    expect(src).toMatch(/\bfilters=/)
    expect(importsFrom(src, "Select", "@medusajs/ui")).toBe(false)
  })

  it.each(["routes/evouchers/page.tsx", "routes/evouchers/pools/[id]/page.tsx"])(
    "%s ใช้ LayoutComposer ของ @medusajs/dashboard/components",
    (file) => {
      const src = read(file)
      expect(importsFrom(src, "LayoutComposer", "@medusajs/dashboard/components")).toBe(true)
      expect(src).not.toMatch(/className="flex flex-col gap-y-3"/)
    }
  )

  it("หน้า pool ใช้ Header + SectionRow", () => {
    const src = read("routes/evouchers/pools/[id]/page.tsx")
    expect(importsFrom(src, "SectionRow", "@medusajs/dashboard/components")).toBe(true)
    expect(src).toMatch(/from\s*["'](?:\.{1,2}\/)+components\/common\/header["']/)
  })

  // EV-21 (spec 02 กฎข้อ 37): ลบ pool จาก ActionMenu ทั้งหน้า pool และตาราง pools — prompt/toast ของ @medusajs/ui,
  // กันกดซ้ำด้วย single-flight และ badge "No codes" เป็น StatusBadge สีเทา
  it.each([
    ["routes/evouchers/pools/[id]/page.tsx", "evoucher-pool-actions"],
    ["components/evoucher/pools-table.tsx", "evoucher-pool-row-actions"],
  ])("%s: Delete อยู่ใน ActionMenu (trigger %s) ผ่าน PoolDeleteMenu + useState(createSingleFlight)", (file, testid) => {
    const src = read(file)
    expect(src).toContain(`data-testid="${testid}"`)
    expect(src).toMatch(/<PoolDeleteMenu\b/)
    expect(src).toMatch(/useState\(createSingleFlight\)/)
    expect(src).toMatch(/<PoolStockBadge\b/)
  })

  // D1 (qa #454): คลิกที่สองของ dblclick ปุ่มยืนยันทะลุไปโดนแถว (rowHref) — ตารางกันการนำทางระหว่างลบ/คลิกต่อเนื่อง
  it("pools-table.tsx กันคลิกแถวด้วย onClickCapture (event.detail > 1 หรือ deleteOnce.isPending())", () => {
    const src = read("components/evoucher/pools-table.tsx")
    expect(src).toMatch(/onClickCapture=\{/)
    expect(src).toMatch(/\.detail > 1/)
    expect(src).toMatch(/deleteOnce\.isPending\(\)/)
  })

  it("components/evoucher/pool-delete.tsx ใช้ ActionMenu + usePrompt + toast + StatusBadge ของ Medusa และ createSingleFlight", () => {
    const src = read("components/evoucher/pool-delete.tsx")
    expect(importsFrom(src, "ActionMenu", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "usePrompt", "@medusajs/ui")).toBe(true)
    expect(importsFrom(src, "toast", "@medusajs/ui")).toBe(true)
    expect(importsFrom(src, "StatusBadge", "@medusajs/ui")).toBe(true)
    expect(src).toMatch(/StatusBadge color="grey"/)
    expect(src).toMatch(/createSingleFlight/)
  })

  it("import-codes ใช้ Header และกันกดซ้ำด้วย useState(createSingleFlight) (useRef ใช้แค่อ้าง input file)", () => {
    const src = read("components/evoucher/import-codes.tsx")
    expect(src).toMatch(/from\s*["'](?:\.{1,2}\/)+common\/header["']/)
    expect(src).toMatch(/useState\(createSingleFlight\)/)
    expect(src).not.toMatch(/upload\.mutate\(/)
  })
})

describe("ฟอร์มสร้างแคมเปญ group buy ใช้ Form + DatePicker และ product picker ใช้ useProducts (spec 08 AC-10, ADM-7)", () => {
  const campaign = () => read("components/group-buy/create-campaign.tsx")
  // AF-30 (spec 05 กฎ 55a): picker ย้ายเป็น common
  const picker = () => read("components/common/product-picker.tsx")

  it("create-campaign ใช้ Form/KeyboundForm ของ dashboard + useForm + zodResolver และไม่ถือค่าฟอร์มด้วย useState", () => {
    const src = campaign()
    expect(src).toMatch(
      /import\s*{[^}]*\bForm\b[^}]*\bKeyboundForm\b[^}]*}\s*from\s*["']@medusajs\/dashboard\/components["']/
    )
    expect(importsFrom(src, "useForm", "react-hook-form")).toBe(true)
    expect(importsFrom(src, "zodResolver", "@hookform/resolvers/zod")).toBe(true)
    expect(src).toMatch(/\{ raw: true \}/)
    expect(src).toMatch(/\bnoValidate\b/)
    expect(src).not.toMatch(/\b(setForm|useState\(emptyCampaignForm)\b/)
  })

  it("create-campaign กรอกวันเวลาด้วย DatePicker granularity=minute ไม่มี datetime-local", () => {
    const src = campaign()
    expect(importsFrom(src, "DatePicker", "@medusajs/ui")).toBe(true)
    expect(src.match(/granularity="minute"/g)?.length).toBeGreaterThanOrEqual(1)
    expect(src).not.toMatch(/datetime-local/)
  })

  it("create-campaign คง toCampaignBody → form.setError และ idempotency key ของ GB-15 ที่ตั้งเมื่อ open เปลี่ยน false → true (กฎ 16)", () => {
    const src = campaign()
    expect(src).toMatch(/toCampaignBody\(/)
    expect(src).toMatch(/form\.setError\(/)
    expect(src).toMatch(/newIdempotencyKey\(\)/)
    expect(src).toMatch(/idempotency_key/)
  })

  it("create-campaign กันกดซ้ำด้วย useState(createSingleFlight) และไม่มี useRef", () => {
    const src = campaign()
    // ADM-46 (กฎ 50): useSingleFlight = useState(createSingleFlight) + สถานะ lock ของปุ่ม Save
    expect(src).toMatch(/useSingleFlight\(\)/)
    expect(src).not.toMatch(/\buseRef\b/)
  })

  it("product-picker ใช้ useProducts ของ dashboard ไม่เรียก sdk.admin.product.list เอง และยังเป็น single select (GB-6e)", () => {
    const src = picker()
    expect(importsFrom(src, "useProducts", "@medusajs/dashboard/hooks")).toBe(true)
    expect(src).not.toMatch(/sdk\.admin\.product\.list/)
    expect(src).not.toMatch(/\buseQuery\b/)
    expect(src).toMatch(/pickerSelection\(/)
  })

  it("AC-276: picker อยู่ใน common เท่านั้น ใช้ ProductCell/ProductStatusCell ของ dashboard + DataTable ของ ui และ GB ส่ง mode single + testid เดิม", () => {
    const src = picker()
    expect(existsSync(join(ADMIN_DIR, "components/group-buy/product-picker.tsx"))).toBe(false)
    expect(importsFrom(src, "ProductCell", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "ProductStatusCell", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "DataTable", "@medusajs/ui")).toBe(true)
    expect(importsFrom(src, "useDataTable", "@medusajs/ui")).toBe(true)
    expect(src).toMatch(/useTranslation\("ecom-common"\)/)
    expect(src).not.toMatch(/productStatus\./)
    const gb = campaign()
    expect(gb).toMatch(/from\s*["']\.\.\/common\/product-picker["']/)
    expect(gb).toMatch(/mode="single"/)
    expect(gb).toMatch(/data-testid="gb-product-picker"/)
    expect(gb).toMatch(/errorTestId="gb-product-required-error"/)
  })

  // AF-31 (spec 05 กฎ 55b–c): โหมด multiple — รายการที่เลือกใช้ ProductCell + IconButton/XMark, ดึงชื่อเฉพาะ id ของหน้า (≤ 10)
  it("AF-31: picker โหมด multiple ใช้ IconButton + XMark, ดึงชื่อด้วย useProducts({ id: pageIds }) และฟอร์มโปรแกรมใช้ picker กลาง", () => {
    const src = picker()
    expect(importsFrom(src, "IconButton", "@medusajs/ui")).toBe(true)
    expect(importsFrom(src, "XMark", "@medusajs/icons")).toBe(true)
    expect(src).toMatch(/useProducts\(\s*\{\s*id:\s*page\.ids,\s*fields:\s*"id,title,thumbnail",\s*limit:\s*page\.ids\.length/)
    expect(src).toMatch(/selectedPage\(/)
    expect(src).toMatch(/selectedRows\(/)
    expect(src).not.toMatch(/<Thumbnail\b/)
    const form = read("components/affiliate/program-form.tsx")
    expect(form).toMatch(/from\s*["']\.\.\/common\/product-picker["']/)
    expect(form).toMatch(/mode="multiple"/)
    expect(form).toMatch(/data-testid="affiliate-program-product-picker"/)
    expect(read("lib/product-picker.ts")).not.toMatch(/group-buy-form/)
    expect(read("lib/group-buy-form.ts")).not.toMatch(/selectSingleProduct/)
  })

  it("lib/group-buy-form.ts ใช้ z.date() และไม่ import ui/components/hooks (กฎ 2)", () => {
    const src = read("lib/group-buy-form.ts")
    expect(src).toMatch(/z\.date\(\)/)
    expect(src).not.toMatch(/from\s*["']@medusajs\/(ui|dashboard\/components|dashboard\/hooks)["']/)
  })
})

describe("ตาราง/ฟอร์ม partner ใช้ของ Medusa (spec 08 AC-8, ADM-5)", () => {
  const file = "components/evoucher/partners-section.tsx"

  it("ใช้ DataTable, ActionMenu, NoRecords, Form, KeyboundForm ของ @medusajs/dashboard/components และ usePageOffset", () => {
    const src = read(file)
    for (const name of ["DataTable", "ActionMenu", "NoRecords", "Form", "KeyboundForm"]) {
      expect(importsFrom(src, name, "@medusajs/dashboard/components")).toBe(true)
    }
    expect(importsFrom(src, "DataTable", "@medusajs/ui")).toBe(false)
    expect(src).toMatch(/usePageOffset\(PREFIX,/)
    expect(src).not.toMatch(/\bDataTablePaginationState\b/)
  })

  it("Edit/Delete ต่อแถวอยู่ใน ActionMenu (trigger evoucher-partner-row-actions) และว่างแสดง evoucher-partners-empty", () => {
    const src = read(file)
    expect(src).toContain('data-testid="evoucher-partner-row-actions"')
    expect(src).toContain('data-testid="evoucher-partners-empty"')
  })

  it("ฟอร์มใช้ useForm + zodResolver (raw) + noValidate และกันกดซ้ำด้วย useState(createSingleFlight)", () => {
    const src = read(file)
    expect(src).toMatch(/import\s*{[^}]*\buseForm\b[^}]*}\s*from\s*["']react-hook-form["']/)
    expect(src).toMatch(/import\s*{[^}]*\bzodResolver\b[^}]*}\s*from\s*["']@hookform\/resolvers\/zod["']/)
    expect(src).toMatch(/raw:\s*true/)
    expect(src).toMatch(/\bnoValidate\b/)
    // ADM-46 (กฎ 50): useSingleFlight = useState(createSingleFlight) + สถานะ lock ของปุ่ม Save
    expect(src).toMatch(/useSingleFlight\(\)/)
    expect(src).not.toMatch(/\b(toForm|toBody|setForm)\b/)
    expect(src).not.toMatch(/\buseRef\b/)
    expect(src).not.toMatch(/toast\.error\("Name is required"\)/)
  })

  it("lib/evoucher-partner-form.ts ตรวจ URL ด้วย new URL(...).protocol และไม่ import ui/components/hooks (กฎ 2)", () => {
    const src = read("lib/evoucher-partner-form.ts")
    expect(src).toMatch(/new URL\(/)
    expect(src).toMatch(/\.protocol\b/)
    expect(src).toMatch(/\bfieldErrorMap\b/)
    expect(src).not.toMatch(/from\s*["']@medusajs\/(ui|dashboard\/components|dashboard\/hooks)["']/)
  })

  it("listPartners รับ limit/offset จากผู้เรียก ไม่ตัดที่ limit: 100 เอง (กฎ 11)", () => {
    const src = read("lib/evoucher.ts")
    const listPartners = src.slice(src.indexOf("listPartners:"), src.indexOf("createPartner:"))
    expect(listPartners).toMatch(/limit:\s*number;\s*offset:\s*number/)
    expect(listPartners).not.toMatch(/limit:\s*100/)
  })
})

describe("ตาราง affiliate ใช้ของ Medusa (spec 08 AC-2, AC-11, ADM-8a)", () => {
  const TABLES = [
    "components/affiliate/programs-table.tsx",
    "components/affiliate/affiliates-table.tsx",
    "components/affiliate/payouts-table.tsx",
    "routes/affiliate/page.tsx",
  ]

  it("lib/affiliate-format.ts ถูกลบแล้ว (เงินใช้ getLocaleAmount, วันเวลาใช้ useDate)", () => {
    expect(adminFiles).not.toContain("lib/affiliate-format.ts")
    expect(adminFiles.filter((f) => /affiliate-format/.test(read(f)))).toEqual([])
  })

  it("route affiliate อยู่ในชุดที่ตรวจ icon ของ AC-2", () => {
    expect(routePages.map((r) => r.name)).toContain("affiliate")
  })

  it("list-table: DataTable ของ dashboard + usePageOffset, ไม่มี state แบ่งหน้าเองและไม่มี as unknown as", () => {
    const src = read("components/affiliate/list-table.tsx")
    expect(importsFrom(src, "DataTable", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "DataTable", "@medusajs/ui")).toBe(false)
    expect(src).toMatch(/usePageOffset\(prefix,/)
    expect(src).not.toMatch(/\b(DataTablePaginationState|useDataTable)\b/)
    expect(src).not.toMatch(/as unknown as/)
  })

  it("query ชื่อ affiliate ตั้ง placeholderData: keepPreviousData (AF-14 nit #187)", () => {
    const queries = read("components/affiliate/list-table.tsx").split("useQuery(").slice(1)
    const names = queries.filter((q) => q.includes("listAffiliateNames("))
    expect(names).toHaveLength(1)
    expect(names[0].slice(0, names[0].indexOf("})"))).toMatch(/placeholderData:\s*keepPreviousData/)
  })

  it("แต่ละแท็บใช้ prefix ไม่ซ้ำกัน (กฎ 9)", () => {
    const prefixes = TABLES.flatMap((f) =>
      [...read(f).matchAll(/useAffiliateList(?:<[^>]*>)?\(\s*"[a-z]+",\s*"([a-z_]+)"/g)].map((m) => m[1])
    )
    expect(prefixes.sort()).toEqual(["affiliates", "ledger", "payouts", "programs"])
  })

  it.each(TABLES)("%s ใช้ useDate/getLocaleAmount ของ dashboard ไม่ใช่ formatter เอง", (file) => {
    const src = read(file)
    expect(src).not.toMatch(/\bformat(Date|Amount)\b/)
    expect(importsFrom(src, "useDate", "@medusajs/dashboard/hooks")).toBe(true)
  })

  it.each(["routes/affiliate/page.tsx", "components/affiliate/payouts-table.tsx", "components/affiliate/mark-paid-prompt.tsx"])(
    "%s แสดงเงินด้วย getLocaleAmount + castNumber จาก @medusajs/dashboard/lib",
    (file) => {
      const src = read(file)
      expect(importsFrom(src, "getLocaleAmount", "@medusajs/dashboard/lib")).toBe(true)
      expect(importsFrom(src, "castNumber", "@medusajs/dashboard/lib")).toBe(true)
    }
  )

  it("หน้า affiliate ใช้ Header ของ components/common", () => {
    expect(read("routes/affiliate/page.tsx")).toMatch(/from\s*["'](?:\.{1,2}\/)+components\/common\/header["']/)
  })

  // ADM-40 (spec 08 กฎ 44, AC-45): ช่องค้นหาของ DataTable ของ dashboard (`<prefix>_q` ใน URL) — ไม่สร้าง input/debounce เอง
  it("ค้นหา affiliates: q จาก useQueryParams + useDebouncedSearch ของ dashboard, reset offset ด้วย usePageOffset, เปิดเฉพาะแท็บ Affiliates", () => {
    const src = read("components/affiliate/list-table.tsx")
    expect(importsFrom(src, "useQueryParams", "@medusajs/dashboard/hooks")).toBe(true)
    expect(importsFrom(src, "useDebouncedSearch", "@medusajs/dashboard/hooks")).toBe(true)
    expect(src).toMatch(/usePageOffset\(prefix, PAGE_SIZE, \{ count, resetOn: [a-z]+ \}\)/)
    expect(src).not.toMatch(/<(Input|input)\b/)
    expect(src).toMatch(/enableSearch=\{searchable && !loadFailed\}/)
    const searchables = TABLES.filter((f) => /useAffiliateList[^(]*\([^)]*\{ searchable: true[,\s}]/.test(read(f)))
    expect(searchables).toEqual(["components/affiliate/affiliates-table.tsx"])
  })
})

describe("ฟอร์ม affiliate ใช้ของ Medusa (spec 08 AC-12, กฎ 4, 5, 8, 11, 15, ADM-9)", () => {
  const FORMS = [
    "components/affiliate/program-form.tsx",
    "components/affiliate/payout-form.tsx",
    "components/affiliate/mark-paid-prompt.tsx",
  ]

  it.each(FORMS)("%s ใช้ Form + KeyboundForm + useForm และกันกดซ้ำด้วย single-flight (createSingleFlight หรือ useSingleFlight)", (file) => {
    const src = read(file)
    expect(importsFrom(src, "Form", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "KeyboundForm", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "useForm", "react-hook-form")).toBe(true)
    // ฟอร์มสร้างของกฎ 43 (program/payout) ตรวจ useSingleFlight + disabled แยกใน describe ของกฎ 50 (ADM-48)
    expect(src).toMatch(/useState\(createSingleFlight\)|useSingleFlight\(\)/)
    expect(src).not.toMatch(/\bsetForm\b/)
    expect(src).not.toMatch(/useState(<[^>]*>)?\(\(?\s*(\(\)\s*=>\s*)?\(?(emptyProgramForm|programToForm)/)
  })

  it.each(["components/affiliate/program-form.tsx", "components/affiliate/payout-form.tsx"])(
    "%s กรอกวันเวลาด้วย DatePicker granularity=minute",
    (file) => {
      const src = read(file)
      expect(importsFrom(src, "DatePicker", "@medusajs/ui")).toBe(true)
      expect(src).toMatch(/granularity="minute"/)
      expect(src).not.toMatch(/type:?=?\s*"date"/)
    }
  )

  it("scope เป็น Combobox + useComboboxData ไม่มี limit: 200", () => {
    const src = read("components/affiliate/program-form.tsx")
    expect(importsFrom(src, "Combobox", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "useComboboxData", "@medusajs/dashboard/hooks")).toBe(true)
    expect(src).not.toMatch(/limit:\s*200/)
    expect(src).not.toMatch(/\bCheckbox\b/)
  })

  it("ตัวเลือก affiliate เป็น Combobox + useComboboxData ค้นด้วย q ทีละหน้า และแสดง error ใต้ช่อง (กฎ 11, 21)", () => {
    const src = read("components/affiliate/payout-form.tsx")
    expect(importsFrom(src, "Combobox", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "useComboboxData", "@medusajs/dashboard/hooks")).toBe(true)
    expect(src).not.toMatch(/<Select\b/)
    expect(src).not.toMatch(/fetchAllAffiliates|useQuery\(/)
    for (const prop of ["searchValue", "onSearchValueChange", "fetchNextPage", "isFetchingNextPage"]) {
      expect(src).toMatch(new RegExp(`\\b${prop}=\\{`))
    }
    expect(src).toMatch(/selectedValue:/)
    expect(src).toMatch(/isError/)
    expect(src).toMatch(/data-testid="affiliate-payout-options-error"/)
    expect(read("lib/affiliate-payout.ts")).not.toMatch(/fetchAllAffiliates/)
    expect(read("lib/affiliate.ts")).not.toMatch(/limit:\s*200/)
  })

  it("ช่อง number ของฟอร์มโปรแกรมใช้ NumberInput ของกลาง (กฎ 15)", () => {
    const src = read("components/affiliate/program-form.tsx")
    expect(src).toMatch(/from\s*["'](?:\.{1,2}\/)+common\/number-input["']/)
    expect(src).not.toMatch(/type="number"/)
  })

  it("ฟอร์มแก้โปรแกรมส่งวันเวลาเฉพาะเมื่อแก้", () => {
    expect(read("components/affiliate/program-form.tsx")).toMatch(/omitUnchangedDates\(/)
  })

  // spec 13 AC-433 (KYC-10a, กฎ 22): แอดมินไม่มีทางเขียนข้อมูลรับเงิน — drawer เดิม + menuitem ถูกลบ (ดูได้ผ่าน "Payee profile" อ่านอย่างเดียว)
  it("AC-433: ไม่มี drawer ข้อมูลรับเงินเดิม และตาราง Affiliates ไม่อ้างถึง", () => {
    expect(existsSync(join(ADMIN_DIR, "components/affiliate/payout-info-drawer.tsx"))).toBe(false)
    const table = read("components/affiliate/affiliates-table.tsx")
    // token เดิมประกอบจากส่วนย่อย — static `no-payout-info` (KYC-10b) ห้าม token เดิมทั้ง repo
    expect(table).not.toMatch(new RegExp(["Payout" + "Info", "payout" + "_info", "affiliates\\.actions\\.payout" + "Info"].join("|")))
    expect(table).toMatch(/affiliates\.actions\.payee/)
    expect(adminFiles.filter((file) => /affiliate-payout-info-(drawer|save|clear|error)/.test(read(file)))).toEqual([])
  })

  // spec 13 KYC-10b (AC-448, review #930): ป้าย Pending review อ่าน relation `payee_profile` ที่ตารางขอผ่าน `fields` (ไม่ใช่ field ที่ route แนบพิเศษ)
  it("AC-448: ตาราง Affiliates ขอ +payee_profile.verification_status ผ่าน useAffiliateList และอ่านจาก row.payee_profile", () => {
    const table = read("components/affiliate/affiliates-table.tsx")
    expect(table).toMatch(/useAffiliateList<AdminAffiliate>\("affiliates", "affiliates", \{ searchable: true, fields: AFFILIATES_TABLE_FIELDS \}\)/)
    expect(table).toMatch(/row\.original\.payee_profile\?\.verification_status === "pending_review"/)
    expect(table).not.toMatch(/payee_verification_status/)
    expect(read("lib/affiliate.ts")).toMatch(/AFFILIATES_TABLE_FIELDS = "\+payee_profile\.verification_status"/)
    expect(read("components/affiliate/list-table.tsx")).toMatch(/\.\.\.\(fields \? \{ fields \} : \{\}\)/)
  })
})

describe("ปุ่มต่อแถวของ affiliate อยู่ใน ActionMenu (spec 08 AC-13, กฎ 4, 10, ADM-8b)", () => {
  // testid ปุ่มต่อแถวเดิม (ก่อน ADM-8b) — e2e หา menuitem ด้วย role + ชื่อแทน
  const OLD_ROW_TESTIDS = [
    "affiliate-approve",
    "affiliate-suspend",
    "affiliate-reactivate",
    "affiliate-payout-info-edit",
    "affiliate-program-edit",
    "affiliate-program-delete",
    "affiliate-payout-mark-paid",
    "affiliate-payout-cancel",
  ]

  it.each([
    ["components/affiliate/affiliates-table.tsx", "affiliate-row-actions"],
    ["components/affiliate/programs-table.tsx", "affiliate-program-row-actions"],
    ["components/affiliate/payouts-table.tsx", "affiliate-payout-row-actions"],
  ])("%s import ActionMenu ของ dashboard, trigger %s และไม่มี testid ปุ่มต่อแถวเดิม", (file, trigger) => {
    const src = read(file)
    expect(importsFrom(src, "ActionMenu", "@medusajs/dashboard/components")).toBe(true)
    expect(src).toContain(`data-testid="${trigger}"`)
    expect(OLD_ROW_TESTIDS.filter((id) => new RegExp(`["'\`]${id}["'\`]`).test(src))).toEqual([])
    expect(src).toMatch(/useState\(createSingleFlight\)/)
  })

  // `cell` ที่สร้างใหม่ทุก render (usePrompt/useDate คืนฟังก์ชันใหม่ทุกครั้ง) = React mount แถวใหม่ → เมนูที่เปิดอยู่ปิดเองเมื่อรายการ refetch
  // (พบใน e2e: คลิก trigger ตอนชื่อ affiliate โหลดเสร็จแล้วเมนูไม่เปิด)
  it.each([
    "components/affiliate/affiliates-table.tsx",
    "components/affiliate/programs-table.tsx",
    "components/affiliate/payouts-table.tsx",
  ])("%s: คอลัมน์ action memo แยกด้วย deps ว่าง `[]` (cell ไม่ถูกสร้างใหม่ — review #316) และใช้ใน columns", (file) => {
    const src = read(file)
    const start = src.indexOf("const actionsColumn = useMemo(")
    expect(start).toBeGreaterThan(-1)
    const deps = src.slice(start).match(/\n {4}\[([^\]]*)\],?\n {2}\)/)
    expect(deps).not.toBeNull()
    expect(deps![1].trim()).toBe("")
    expect(src).toMatch(/^\s+actionsColumn,$/m)
  })

  it("lib/affiliate-account.ts ไม่ถือ testid ของปุ่มต่อแถวแล้ว", () => {
    expect(read("lib/affiliate-account.ts")).not.toMatch(/\btestId\b/)
  })

  it("components/affiliate/** ไม่มี useRef(false)", () => {
    const files = adminFiles.filter((f) => f.startsWith("components/affiliate/"))
    expect(files.length).toBeGreaterThan(0)
    expect(files.filter((f) => /useRef\(\s*false\s*\)/.test(read(f)))).toEqual([])
  })

  it("payouts-table: Mark paid และ Cancel ของแถวเดียวกันกันกัน (disabled ระหว่างอีก action ทำงาน — nit #176)", () => {
    const src = read("components/affiliate/payouts-table.tsx")
    // spec 10 (AI18N-4): label เป็น t(...) — หา action จาก expression ของ label
    const action = (label: string) => {
      const i = src.indexOf(`label: ${label}`)
      expect(i).toBeGreaterThan(-1)
      return src.slice(i, src.indexOf("}", src.indexOf("onClick", i)))
    }
    // ทั้งสอง action disabled จากตัวนับ mutation ของ payout เดียวกัน (cancel + mark paid ใช้ mutationKey เดียวกัน)
    expect(src).toMatch(/const busy = useIsMutating\(\{ mutationKey \}\) > 0/)
    expect(src).toMatch(/const mutationKey = affiliateKeys\.payoutAction\(payout\.id\)/)
    expect(src).toMatch(/useMutation\(\{\s*mutationKey,/)
    expect(action('t("payouts.markPaid")')).toMatch(/disabled:\s*busy\b/)
    expect(action('t("actions.cancel", { ns: "translation" })')).toMatch(/disabled:\s*busy\b/)
    expect(read("components/affiliate/mark-paid-prompt.tsx")).toMatch(
      /useMutation\(\{[^}]*mutationKey:\s*affiliateKeys\.payoutAction\(payout\.id\)/
    )
  })

  it("programs-table: deps ของ useMemo คอลัมน์ครบ ไม่ใช่แค่ [remove.isPending] (nit #163)", () => {
    const src = read("components/affiliate/programs-table.tsx")
    expect(src).not.toMatch(/\[remove\.isPending(, getFullDate)?\]/)
    expect(src).not.toMatch(/ที่ stable/)
  })
})

// ADM-10 (spec 08 กฎ 13, AC-14): offset ใน URL ของตาราง DataTable ของ dashboard ผ่านของกลางชุดเดียว
describe("page offset ของกลาง (spec 08 AC-14)", () => {
  const PAGE_OFFSET_USERS = [
    "routes/group-buying/page.tsx",
    "components/evoucher/pools-table.tsx",
    "components/evoucher/codes-table.tsx",
    // กฎ 13e: ตารางที่ merge ก่อน ADM-10
    "components/evoucher/partners-section.tsx",
    "components/affiliate/list-table.tsx",
  ]
  const importsHook = (src: string) =>
    /import\s*{[^}]*\busePageOffset\b[^}]*}\s*from\s*["'](?:\.{1,2}\/)+(?:components\/)?common\/use-page-offset["']/.test(src)

  it("lib/group-buy-campaign.ts ไม่มี pageOffset", () => {
    expect(read("lib/group-buy-campaign.ts")).not.toMatch(/\bpageOffset\b/)
  })

  it("lib/evoucher-query.ts ไม่มี toOffset", () => {
    expect(read("lib/evoucher-query.ts")).not.toMatch(/\btoOffset\b/)
  })

  it("use-page-offset ถูก import อย่างน้อย 3 ไฟล์", () => {
    expect(adminFiles.filter((f) => importsHook(read(f))).length).toBeGreaterThanOrEqual(3)
  })

  it.each(PAGE_OFFSET_USERS)("%s ใช้ usePageOffset และไม่เขียน offset ลง URL เอง", (file) => {
    const src = read(file)
    expect(importsHook(src)).toBe(true)
    expect(src).not.toMatch(/\bsetSearchParams\b/)
  })

  // hotfix: ปุ่ม Next ที่กดก่อน URL ถูกแก้หาย เพราะ DataTable parseInt ค่าดิบเอง — offset ผิดรูปต้องไม่ถึง DataTable
  it.each(PAGE_OFFSET_USERS)("%s ครอบ DataTable ด้วย PageOffsetGate", (file) => {
    expect(read(file)).toMatch(/<PageOffsetGate prefix=\{(PREFIX|prefix)\}>\s*(?:\{\/\*[^]*?\*\/\}\s*)?<DataTable\b/)
  })

  it("codes-table.tsx ไม่มี useSearchParams (reset เมื่อ filter เปลี่ยนอยู่ใน hook — กฎ 13c)", () => {
    expect(read("components/evoucher/codes-table.tsx")).not.toMatch(/\buseSearchParams\b/)
  })
})

// ADM-12 (spec 08 AC-16, กฎ 15): ช่อง number ที่ว่างได้ผ่านของกลางชิ้นเดียว — ตรวจ validity.badInput ไม่ให้ "e" กลายเป็น "ว่าง"
describe("ช่อง number ใช้ NumberInput ของกลาง (spec 08 AC-16, ADM-12)", () => {
  const NUMBER_INPUT_FROM = String.raw`(?:\.{1,2}\/)+components\/common\/number-input`

  it.each(["widgets/flash-sale-options.tsx", "widgets/variant-evoucher-pool.tsx"])(
    "%s import NumberInput จาก components/common/number-input และไม่มี Input type number เอง",
    (file) => {
      const src = read(file)
      expect(importsFrom(src, "NumberInput", NUMBER_INPUT_FROM)).toBe(true)
      expect(src).not.toMatch(/type(?:=|:\s*)["']number["']|"number"\)/)
    }
  )

  it("components/common/number-input.tsx ห่อ Input ของ @medusajs/ui และตรวจ badInput ผ่าน helper เดียว", () => {
    const src = read("components/common/number-input.tsx")
    expect(importsFrom(src, "Input", "@medusajs/ui")).toBe(true)
    expect(importsFrom(src, "numberInputValue", String.raw`(?:\.{1,2}\/)+lib\/form-validation`)).toBe(true)
  })
})

// ADM-13 (spec 08 AC-17, กฎ 16, 18): หัวตารางและปุ่มสร้างอยู่ใน DataTable ของ dashboard; CreateCampaign เป็น controlled
describe("หน้ารายการแคมเปญใช้หัวตารางของ DataTable (spec 08 AC-17, ADM-13)", () => {
  const LIST_PAGE = "routes/group-buying/page.tsx"
  const CREATE_CAMPAIGN = "components/group-buy/create-campaign.tsx"

  it("routes/group-buying/page.tsx ไม่ import components/common/header", () => {
    expect(read(LIST_PAGE)).not.toMatch(/components\/common\/header/)
  })

  it("heading/subHeading/action อยู่ที่ DataTable ภายใน wrapper gb-campaigns-table และเปิด modal แบบ controlled", () => {
    const src = read(LIST_PAGE)
    const wrapper = src.slice(src.indexOf('data-testid="gb-campaigns-table"'))
    expect(wrapper).toMatch(/<DataTable\b/)
    // spec 10 AC-7 (AI18N-2): ข้อความเป็น key ของ ecom-group-buy (ค่า en เดิม — i18n-group-buy.unit.spec.ts)
    expect(wrapper).toMatch(/heading=\{t\("list\.heading"\)\}/)
    expect(wrapper).toMatch(/subHeading=/)
    expect(wrapper).toMatch(/action=\{\{\s*label: t\("list\.create"\),\s*onClick:/)
    expect(src).toMatch(/<CreateCampaign\s+open=\{\w+\}\s+onOpenChange=\{\w+\}/)
  })

  it("คำเตือน GBT- อยู่ในหน้าเดียวกันด้วย testid gb-template-warning", () => {
    expect(read(LIST_PAGE)).toMatch(/data-testid="gb-template-warning"/)
  })

  it("create-campaign ไม่มีปุ่ม gb-campaign-create (คง gb-campaign-create-submit)", () => {
    const src = read(CREATE_CAMPAIGN)
    expect(src).not.toMatch(/["']gb-campaign-create["']/)
    expect(src).toMatch(/data-testid="gb-campaign-create-submit"/)
  })

  it("CreateCampaign รับ open/onOpenChange ไม่ถือ state open เอง และตั้ง key + reset ฟอร์มเมื่อเปิด", () => {
    const src = read(CREATE_CAMPAIGN)
    expect(src).toMatch(/CreateCampaign = \(\{\s*open,\s*onOpenChange,?\s*\}/)
    expect(src).not.toMatch(/useState\(false\)/)
    expect(src).toMatch(/<FocusModal open=\{open\}/)
    expect(src).toMatch(/useEffect\(\(\) => \{\s*if \(!open\) return\s*setIdempotencyKey\(newIdempotencyKey\(\)\)\s*form\.reset\(emptyCampaignForm\(\)\)/)
  })
})

// ADM-14 (spec 08 AC-18, กฎ 18): ปุ่มสร้างของตารางที่เหลืออยู่ใน `action` ของ DataTable ภายใน wrapper testid (ไม่มี Header แยก)
describe("ปุ่มสร้างของ Partners/Programs/Payouts อยู่ใน action ของ DataTable (spec 08 AC-18, กฎ 18, ADM-14)", () => {
  const PARTNERS = "components/evoucher/partners-section.tsx"
  const PROGRAMS = "components/affiliate/programs-table.tsx"
  const PAYOUTS = "components/affiliate/payouts-table.tsx"
  // spec 10 (AI18N-4): heading/label ของตาราง affiliate เป็น key ของ `ecom-affiliate` (เจตนาเดิม: อยู่ที่ตารางภายใน wrapper)
  const AFFILIATE_CASES: [string, string, string, string][] = [
    [PROGRAMS, "affiliate-programs-table", "programs.heading", "programs.create"],
    [PAYOUTS, "affiliate-payouts-table", "payouts.heading", "payouts.create"],
  ]

  // spec 10 AC-7 (AI18N-3): partners แปลแล้ว — heading/label ของ action เป็น key ของ ecom-evoucher (เจตนาเดิม: อยู่ที่ตารางใน wrapper)
  it(`${PARTNERS} ไม่ใช้ Header แยก — heading/action อยู่ที่ตารางภายใน wrapper evoucher-partners-table`, () => {
    const src = read(PARTNERS)
    expect(src).not.toMatch(/common\/header/)
    expect(src).not.toMatch(/<Header\b/)
    const inside = src.slice(src.indexOf('data-testid="evoucher-partners-table"'))
    expect(src).toContain('data-testid="evoucher-partners-table"')
    expect(inside).toMatch(/<DataTable\b/)
    expect(inside).toContain('heading={t("partners.heading")}')
    expect(inside).toMatch(/action=\{\{\s*label: t\("partners\.create"\),\s*onClick:/)
  })

  it.each(AFFILIATE_CASES)("%s ไม่ใช้ Header แยก — heading/action (key) อยู่ที่ตารางภายใน wrapper %s", (file, wrapper, heading, label) => {
    const src = read(file)
    expect(src).not.toMatch(/common\/header/)
    expect(src).not.toMatch(/<Header\b/)
    const inside = src.slice(src.indexOf(`data-testid="${wrapper}"`))
    expect(src).toContain(`data-testid="${wrapper}"`)
    expect(inside).toMatch(/<AffiliateListTable\b/)
    expect(inside).toContain(`heading={t("${heading}")}`)
    // XP-N21 (spec 12 กฎ 44): Payouts มีปุ่ม Export WHT ด้วย → `actions` (ปุ่มสร้างเป็นตัวแรก)
    expect(inside).toMatch(new RegExp(`(?:action=\\{|actions=\\{\\[\\s*)\\{\\s*label: t\\("${label}"\\),\\s*onClick:`))
  })

  it.each([
    [PROGRAMS, "affiliate-program-create"],
    [PAYOUTS, "affiliate-payout-create"],
  ])("%s ไม่มี testid เดิม %s", (file, testid) => {
    expect(read(file)).not.toContain(testid)
  })

  it("AffiliateListTable ส่ง action ต่อให้ DataTable", () => {
    expect(read("components/affiliate/list-table.tsx")).toMatch(/\baction=\{action\}/)
    expect(read("components/affiliate/list-table.tsx")).toMatch(/\bactions=\{actions\}/)
  })

  it("Partners ไม่มี partner แสดง NoRecords ใน emptyState ของ DataTable ตัวเดียว (toolbar + ปุ่มสร้างยังอยู่)", () => {
    const src = read(PARTNERS)
    expect(src.match(/<DataTable\b/g)).toHaveLength(1)
    expect(src).toMatch(/custom:\s*\(\s*<div data-testid="evoucher-partners-empty">/)
  })

  it("กดปุ่มสร้างซ้ำขณะ modal เปิดอยู่ไม่เปิดใหม่/ไม่ล้างฟอร์ม (กฎ 18)", () => {
    expect(read(PROGRAMS)).toMatch(/setModal\(\(\w+\) => \w+ \?\? \{ program: null,/)
    expect(read(PAYOUTS)).toMatch(/setCreating\(\(\w+\) => \w+ \?\? Date\.now\(\)\)/)
    expect(read(PARTNERS)).toMatch(/const openCreate = \(\) => \{\s*if \(createOpen\) return/)
  })
})

// ADM-16 (spec 08 กฎ 20, AC-20): ตาราง e-voucher — `cell` ของปุ่มต่อแถวคงที่ข้าม render (ต้นแบบ programs-table.tsx),
// empty state ไม่กระพริบระหว่าง offset เกินยังไม่ถูก clamp และ static ของ AC-14
describe("ตาราง e-voucher: คอลัมน์ action คงที่ + offset (spec 08 AC-20, กฎ 20, ADM-16)", () => {
  const ROW_ACTIONS: [string, string][] = [
    ["components/evoucher/codes-table.tsx", "CodesTable"],
    ["components/evoucher/partners-section.tsx", "PartnersSection"],
  ]

  it.each(ROW_ACTIONS)("%s: actionsColumn memo แยกที่ deps ไม่มี prompt/getFullDate และ columns ใช้ actionsColumn", (file) => {
    const src = read(file)
    const start = src.indexOf("const actionsColumn = useMemo(")
    expect(start).toBeGreaterThan(-1)
    const deps = src.slice(start).match(/\n {4}\[([^\]]*)\],?\n {2}\)/)
    expect(deps).not.toBeNull()
    expect(deps![1]).not.toMatch(/\b(prompt|getFullDate)\b/)
    const columns = src.slice(src.indexOf("const columns = useMemo("))
    expect(src).toContain("const columns = useMemo(")
    expect(columns).toMatch(/^\s+actionsColumn,$/m)
  })

  it.each(ROW_ACTIONS)("%s: usePrompt อยู่เฉพาะใน component ต่อแถว ไม่อยู่ใน %s", (file, main) => {
    const src = read(file)
    const mainStart = src.indexOf(`export const ${main} = `)
    expect(mainStart).toBeGreaterThan(-1)
    expect(src.slice(mainStart)).not.toMatch(/\busePrompt\(/)
    expect(src.slice(0, mainStart)).toMatch(/\n(?:export )?const \w+Actions = [^]*?\busePrompt\(\)/)
  })

  it("use-page-offset.ts แก้ URL แบบ replace: true และ codes-table.tsx reset ด้วย resetOn: status (AC-14)", () => {
    expect(read("components/common/use-page-offset.ts")).toMatch(/\{\s*replace:\s*true\s*\}/)
    expect(read("components/evoucher/codes-table.tsx")).toMatch(/usePageOffset\(PREFIX, PAGE_SIZE, \{[^}]*\bresetOn:\s*status\b/)
  })

  it("codes-table.tsx: หน้าที่เกินจำนวนแถว (count > 0 แต่ไม่มีแถว) แสดง loading ไม่ใช่ empty state", () => {
    const src = read("components/evoucher/codes-table.tsx")
    expect(src).not.toMatch(/isLoading=\{isLoading\}/)
    expect(src).toMatch(/isLoading=\{isLoading \|\| pastLastPage\}/)
  })
})

// ADM-23 (spec 08 กฎ 27, AC-28): เงื่อนไข "offset เกินกำลัง clamp" เป็น helper กลางใน lib/page-offset (codes + partners)
// และ PartnerActions remount เมนูก่อนเปิด Drawer แบบ ProgramActions + Edit disabled ระหว่างลบ
describe("partners: clamp ไม่กระพริบ + PartnerActions แบบ ProgramActions (spec 08 AC-28, กฎ 27, ADM-23)", () => {
  const PARTNERS = "components/evoucher/partners-section.tsx"

  it.each(["components/evoucher/codes-table.tsx", PARTNERS])("%s: ใช้ isPastLastPage ของ lib/page-offset และแสดง loading", (file) => {
    const src = read(file)
    expect(src).toMatch(/import \{ isPastLastPage \} from "\.\.\/\.\.\/lib\/page-offset"/)
    expect(src).toMatch(/const pastLastPage = isPastLastPage\(/)
    expect(src).toMatch(/isLoading=\{isLoading \|\| pastLastPage\}/)
  })

  it("partners-section.tsx ไม่มี branch \"No partners on this page\"", () => {
    expect(read(PARTNERS)).not.toContain("No partners on this page")
  })

  it("PartnerActions: ActionMenu key={menuKey}, remountMenu() ก่อน onEdit และ Edit disabled: removing", () => {
    const src = read(PARTNERS)
    expect(src).toMatch(/<ActionMenu\s+key=\{menuKey\}/)
    expect(src).toMatch(/const \{ menuKey, remountMenu, trigger \} = useRemountMenu\(\)/)
    expect(src).toMatch(/label: t\("actions\.edit", \{ ns: "translation" \}\),[^}]*disabled: removing,[^}]*onClick: \(\) => \{\s*remountMenu\(\)\s*onEdit\(partner\)/)
  })
})

// ADM-21a (spec 08 กฎ 25, AC-25): ตาราง e-voucher เมื่อ query รายการล้มและไม่มีข้อมูลในมือ → error ผ่าน emptyState ของ DataTable
// (คงหัวตาราง/ปุ่มใน action) แทนข้อความ empty เดิม; 401 → throw ให้ ErrorBoundary ของ dashboard พาไป /login (กฎ 24b)
describe("ตาราง e-voucher: สถานะ error แทน empty (spec 08 AC-25, กฎ 25, ADM-21a)", () => {
  const ERROR_TABLES: [string, string, string][] = [
    // spec 10 AC-7 (AI18N-3): heading error เป็น key ของ ecom-evoucher (ค่า en = ข้อความเดิม)
    ["components/evoucher/pools-table.tsx", "evoucher-pools-error", "pools.loadError"],
    ["components/evoucher/codes-table.tsx", "evoucher-codes-error", "codes.loadError"],
    ["components/evoucher/partners-section.tsx", "evoucher-partners-error", "partners.loadError"],
  ]

  it.each(ERROR_TABLES)("%s: isError && !data → %s และ heading error อยู่ใน emptyState ของ DataTable", (file, testId, heading) => {
    const src = read(file)
    expect(src).toMatch(/const loadFailed = isError && !data\b/)
    // prop emptyState ของ <DataTable ... /> (ตั้งแต่ emptyState= จนปิด tag)
    const emptyState = src.match(/<DataTable\b[\s\S]*?emptyState=([\s\S]*?)\/>/)?.[1] ?? ""
    expect(emptyState).toMatch(new RegExp(`loadFailed\\s*\\?\\s*\\{ heading: t\\("${heading}"\\), description: error\\?\\.message \\}`))
    expect(src).toContain(`data-testid={loadFailed ? "${testId}" : undefined}`)
  })

  it("codes-table.tsx: มี filter ใน URL (emptyState.filtered) ล้มแล้วแสดง error ด้วย", () => {
    const src = read("components/evoucher/codes-table.tsx")
    expect(src).toMatch(/filtered: loadFailed\s*\?\s*\{ heading: t\("codes\.loadError"\), description: error\?\.message \}/)
  })

  it.each(ERROR_TABLES)("%s: 401 → throw error ผ่าน isUnauthorized ของ lib/fetch-error", (file) => {
    const src = read(file)
    expect(src).toMatch(/import \{ isUnauthorized \} from "\.\.\/\.\.\/lib\/fetch-error"/)
    expect(src).toMatch(/if \(isUnauthorized\(error\)\) \{\s*throw error\s*\}/)
  })
})

// ADM-21b (spec 08 กฎ 25, AC-26): ตาราง affiliate (ทุกแท็บ) และ group buy groups/members เมื่อ query รายการล้มและไม่มีข้อมูลในมือ
// → error ผ่าน emptyState ของ DataTable (คงหัวตาราง/ปุ่ม) แทนข้อความ empty เดิม; 401 → throw ให้ ErrorBoundary พาไป /login (กฎ 24b)
describe("ตาราง affiliate / group buy: สถานะ error แทน empty (spec 08 AC-26, กฎ 25, ADM-21b)", () => {
  // [ไฟล์, testid error, heading error (regex), tag ที่รับ emptyState]
  const ERROR_TABLES: [string, string, string, string][] = [
    // ADM-25 (กฎ 29b): heading ต่อ resource จาก key `list.loadError.<resource>` (spec 10 AI18N-4; แท็บ Ledger = "ledger entries")
    ["components/affiliate/list-table.tsx", "affiliate-list-error", "t\\(`list\\.loadError\\.\\$\\{resource\\}`\\)", "DataTable"],
    // spec 10 AC-7 (AI18N-2): heading เป็น key ของ ecom-group-buy (ค่า en "Could not load groups/members")
    ["components/group-buy/groups-section.tsx", "gb-groups-error", 't\\("groups\\.loadError"\\)', "DataTable.Table"],
    ["components/group-buy/group-members.tsx", "gb-memberships-error", 't\\("members\\.loadError"\\)', "DataTable.Table"],
  ]
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

  it.each(ERROR_TABLES)("%s: isError && !data → %s และ heading error อยู่ใน emptyState", (file, testId, heading, tag) => {
    const src = read(file)
    expect(src).toMatch(/const loadFailed = isError && !data\b/)
    // prop emptyState ของ <DataTable ... /> หรือ <DataTable.Table ... /> (ตั้งแต่ emptyState= จนปิด tag) — ไม่แทนตารางด้วย NoRecords
    const emptyState = src.match(new RegExp(`<${escape(tag)}\\b[\\s\\S]*?emptyState=([\\s\\S]*?)\\/>`))?.[1] ?? ""
    expect(emptyState).toMatch(
      new RegExp(`empty:\\s*loadFailed\\s*\\?\\s*\\{\\s*heading:\\s*${heading},\\s*description:\\s*error\\?\\.message\\s*\\}`)
    )
    expect(src).toContain(`data-testid={loadFailed ? "${testId}" : undefined}`)
    expect(src).not.toMatch(/\bNoRecords\b/)
  })

  it.each(ERROR_TABLES)("%s: 401 → throw error ผ่าน isUnauthorized ของ lib/fetch-error", (file) => {
    const src = read(file)
    expect(src).toMatch(/import \{ isUnauthorized \} from "\.\.\/\.\.\/lib\/fetch-error"/)
    expect(src).toMatch(/if \(isUnauthorized\(error\)\) \{\s*throw error\s*\}/)
  })

  it("useAffiliateList คืน loadFailed/error/resource ให้ AffiliateListTable (ผู้เรียก spread {...list})", () => {
    const src = read("components/affiliate/list-table.tsx")
    expect(src).toMatch(/const \{ data, isLoading, isError, error \} = useQuery\(/)
    expect(src).toMatch(/return \{[^}]*\bloadFailed\b[^}]*\berror\b[^}]*\bresource\b[^}]*\}/)
  })
})

// ADM-25 (spec 08 กฎ 29, AC-30): ตอน error (isError && !data) ไม่แสดงแถบแบ่งหน้า ("0 of 0 results"/"2 of 1 pages")
// — DataTable ของ dashboard ปิดด้วย enablePagination, DataTable ของ @medusajs/ui ไม่ render DataTable.Pagination
describe("ตาราง admin: ซ่อนแถบแบ่งหน้าตอน error (spec 08 AC-30, กฎ 29, ADM-25)", () => {
  const DASHBOARD_TABLES = [
    "routes/group-buying/page.tsx",
    "components/evoucher/pools-table.tsx",
    "components/evoucher/codes-table.tsx",
    "components/evoucher/partners-section.tsx",
    "components/affiliate/list-table.tsx",
  ]
  const UI_TABLES = ["components/group-buy/groups-section.tsx", "components/group-buy/group-members.tsx"]

  it.each(DASHBOARD_TABLES)("%s: <DataTable ... enablePagination={!loadFailed} />", (file) => {
    const tag = read(file).match(/<DataTable\b[\s\S]*?\/>/)?.[0] ?? ""
    expect(tag).toContain("enablePagination={!loadFailed}")
  })

  it.each(UI_TABLES)("%s: render DataTable.Pagination เฉพาะเมื่อไม่ error", (file) => {
    const src = read(file)
    // AI18N-N2: ส่ง translations (ข้อความแถบแบ่งหน้าตามภาษา) — ยัง render เฉพาะเมื่อไม่ error
    expect(src).toMatch(/\{!loadFailed && <DataTable\.Pagination translations=\{paginationTranslations\} \/>\}/)
    expect(src.match(/<DataTable\.Pagination\b/g)).toHaveLength(1)
  })

  it("list-table.tsx: heading error ของแท็บ Ledger (resource entries) = \"Could not load ledger entries\" แท็บอื่นคงชื่อ resource", () => {
    // spec 10 (AI18N-4): ข้อความอยู่ใน key `list.loadError.<resource>` ของ ecom-affiliate — ค่า en เท่าข้อความเดิม
    expect(read("components/affiliate/list-table.tsx")).toContain("t(`list.loadError.${resource}`)")
    expect(JSON.parse(read("i18n/json/en/ecom-affiliate.json")).list.loadError).toEqual({
      programs: "Could not load programs",
      affiliates: "Could not load affiliates",
      entries: "Could not load ledger entries",
      payouts: "Could not load payouts",
    })
  })

  it("pools-table.tsx: comment กฎ 25 อยู่ติด div ที่ใส่ testid error (กฎ 29d)", () => {
    expect(read("components/evoucher/pools-table.tsx")).toMatch(
      /\/\/ กฎ 25: DataTable ไม่มี prop error[^\n]*\n\s*<div data-testid=\{loadFailed \? "evoucher-pools-error" : undefined\}>/
    )
  })
})

describe("Escape ขณะ Combobox ขยายไม่ปิด FocusModal ของฟอร์ม affiliate (spec 08 AC-31, กฎ 30c, ADM-26)", () => {
  it.each(["components/affiliate/payout-form.tsx", "components/affiliate/program-form.tsx"])(
    "%s: FocusModal.Content ใช้ onEscapeKeyDown={keepModalOpenWhileComboboxExpanded} จาก lib/combobox-escape",
    (file) => {
      const src = read(file)
      expect(src).toMatch(/import \{ keepModalOpenWhileComboboxExpanded \} from "\.\.\/\.\.\/lib\/combobox-escape"/)
      // ADM-34 (กฎ 38b): props อื่น (handler ของ useRestoreOpenerFocus) อยู่ร่วมได้ — onEscapeKeyDown เดิมต้องคงอยู่
      expect(src).toMatch(/<FocusModal\.Content\b[^>]*\bonEscapeKeyDown=\{keepModalOpenWhileComboboxExpanded\}[^>]*>/)
      // คงเงื่อนไขเดิม: ปิดระหว่างบันทึกไม่ได้ — ADM-27 ย้ายเงื่อนไขเข้า useConfirmDiscard (กฎ 31c)
      expect(src).toMatch(/useConfirmDiscard\(\{ form, isPending: save\.isPending, onClose \}\)/)
      expect(src).toContain("<FocusModal open onOpenChange={confirmClose}>")
    }
  )

  it("lib/combobox-escape.ts ตรวจ aria-expanded ของ input combobox และ preventDefault เท่านั้น (ไม่ดัก keydown ระดับ window/document)", () => {
    const src = read("lib/combobox-escape.ts")
    expect(src).toContain('[role="combobox"][aria-expanded="true"]')
    expect(src).toContain("event.preventDefault()")
    expect(src).not.toMatch(/addEventListener|dispatchEvent|stopPropagation/)
  })
})

describe("ฟอร์มใน FocusModal/Drawer แบบ state ถามก่อนปิดเมื่อ dirty (spec 08 AC-32, กฎ 31, ADM-27)", () => {
  const FORMS = [
    "widgets/variant-evoucher-pool.tsx",
    "widgets/flash-sale-options.tsx",
    "components/affiliate/payout-form.tsx",
    "components/affiliate/program-form.tsx",
    "components/group-buy/create-campaign.tsx",
    "components/evoucher/partners-section.tsx",
  ]

  it.each(FORMS)("%s: import useConfirmDiscard จาก components/common และส่ง form (isDirty/isSubmitting) + onOpenChange={confirmClose}", (file) => {
    const src = read(file)
    expect(src).toMatch(/import \{ useConfirmDiscard \} from "(\.\.\/common|\.\.\/components\/common)\/use-confirm-discard"/)
    expect(src).toMatch(/useConfirmDiscard\(\{\s*form,/)
    // ทุกทางปิด (Escape / close / Cancel ที่เป็น Drawer.Close / คลิกนอก) ผ่าน onOpenChange ตัวเดียว
    expect(src).toMatch(/<(FocusModal|Drawer) open(=\{[^}]+\})? onOpenChange=\{confirmClose\}>/)
    expect(src).not.toMatch(/onOpenChange=\{(setOpen|setCreateOpen)\}/)
    expect(src).not.toMatch(/addEventListener\("keydown"|beforeunload|useBlocker/)
  })

  it("partners-section.tsx: modal สร้างและ Drawer แก้ใช้ handler เดียวกัน", () => {
    expect(read("components/evoucher/partners-section.tsx").match(/onOpenChange=\{confirmClose\}/g)).toHaveLength(2)
  })

  it("hook ใช้ usePrompt ของ @medusajs/ui + ถ้อยคำของ dashboard, กันระหว่างบันทึกและ prompt ซ้อน", () => {
    const src = read("components/common/use-confirm-discard.ts")
    expect(src).toMatch(/import \{ usePrompt \} from "@medusajs\/ui"/)
    // spec 10 AC-7 (AI18N-1): ถ้อยคำของ dashboard อ้างผ่าน key ของ Medusa (ค่า en เท่าเดิม — ตรวจใน i18n.unit.spec.ts)
    expect(src).toContain('t("general.unsavedChangesTitle", { ns: "translation" })')
    expect(src).toContain('t("general.unsavedChangesDescription", { ns: "translation" })')
    // qa #389 D-1 (กฎ 31c): ช่วงหลังกด Save ก่อน isPending render ถือว่ากำลังบันทึก (isSubmitting ของ react-hook-form)
    // และตัดสินใจหลัง event เดิมจบด้วยค่าล่าสุด (ref) ไม่ใช่ค่าใน closure ตอนกด
    expect(src).toContain("form.formState.isSubmitting")
    expect(src).toMatch(/const \{ busy, isDirty, onClose \} = latest\.current/)
    expect(src).toMatch(/if \(busy\) return/)
    // nit review #389: setTimeout มี cleanup ตอน unmount; prompt ไม่ซ้อนอาศัย dedupe ของ usePrompt (ไม่มี flag ซ้ำ)
    expect(src).toMatch(/useEffect\(\(\) => \(\) => clearTimeout\(timer\.current\), \[\]\)/)
    expect(src).not.toContain("createSingleFlight")
    expect(src).not.toMatch(/addEventListener|beforeunload|useBlocker/)
  })

  it("ไม่มีสำเนาข้อความ prompt ในไฟล์อื่นของ src/admin (hook กลางตัวเดียว)", () => {
    const copies = adminFiles.filter(
      (file) =>
        !file.includes("__tests__") &&
        (read(file).includes("Are you sure you want to leave this form?") || read(file).includes("general.unsavedChangesTitle"))
    )
    expect(copies).toEqual(["components/common/use-confirm-discard.ts"])
  })
})

describe("ทุก FocusModal มี FocusModal.Title asChild ห่อ heading เดิม (spec 08 AC-36a, กฎ 35, ADM-31)", () => {
  const withContent = adminFiles.filter((file) => read(file).includes("<FocusModal.Content"))
  const count = (src: string, re: RegExp) => src.match(re)?.length ?? 0

  it("พบไฟล์ FocusModal อย่างน้อย 5 จุดที่รู้จัก (FocusModal ใหม่ในอนาคตถูกตรวจด้วย test ถัดไปอัตโนมัติ)", () => {
    expect(withContent).toEqual(
      expect.arrayContaining([
        "components/evoucher/partners-section.tsx",
        "components/affiliate/program-form.tsx",
        "components/affiliate/payout-form.tsx",
        "components/group-buy/create-campaign.tsx",
        "widgets/variant-evoucher-pool.tsx",
      ])
    )
  })

  it.each(withContent)("%s: <FocusModal.Title asChild> ห่อ <Heading> จำนวนเท่ากับ <FocusModal.Content", (file) => {
    const src = read(file)
    const contents = count(src, /<FocusModal\.Content\b/g)
    expect(count(src, /<FocusModal\.Title\b/g)).toBe(contents)
    // asChild ทุกตัว: Radix ใส่ id ให้ Heading เดิม (aria-labelledby) โดยไม่เพิ่ม element/สไตล์ (กฎ 35a)
    expect(count(src, /<FocusModal\.Title asChild>\s*<Heading\b[^>]*>[^<]*<\/Heading>\s*<\/FocusModal\.Title>/g)).toBe(contents)
  })
})

// spec 08 AC-38a, กฎ 37 (ADM-33): `TruncatedCell` ของ `DataTable` (@medusajs/ui 4.2.8) ห่อทุก cell ด้วย `Tooltip` ที่ซ่อนแต่ยัง mount
// — tooltip ของคอลัมน์ actions เปิดเมื่อ focus กลับมาที่ trigger แล้วกิน Escape แรกของ `ActionMenu` → ทุกคอลัมน์ actions ต้อง opt-out
describe("คอลัมน์ actions ของ DataTable ปิด tooltip ของ cell (spec 08 AC-38a, กฎ 37, ADM-33)", () => {
  /** object ของ `.display({ ... })` ทุกตัว (นับวงเล็บปีกกาจนปิด) — คืนข้อความใน `{}` */
  const displayObjects = (src: string) => {
    const found: string[] = []
    for (let i = src.indexOf(".display({"); i !== -1; i = src.indexOf(".display({", i + 1)) {
      const start = src.indexOf("{", i)
      let depth = 0
      for (let j = start; j < src.length; j++) {
        if (src[j] === "{") depth++
        else if (src[j] === "}" && --depth === 0) {
          found.push(src.slice(start, j + 1))
          break
        }
      }
    }
    return found
  }
  const isActions = (obj: string) => /\bid:\s*["']actions["']/.test(obj)
  /** ข้อความใน `{}` ที่เริ่มที่ `start` (นับวงเล็บจนปิด แบบ `balanced()` ของ e2e/core-46-e2e-hygiene.unit.spec.ts) */
  const balanced = (src: string, start: number) => {
    let depth = 0
    for (let i = start; i < src.length; i++) {
      if (src[i] === "{") depth++
      else if (src[i] === "}" && --depth === 0) return src.slice(start + 1, i)
    }
    return ""
  }
  // nit review #409 (กฎ 38e): object ทั้งก้อนของ `meta` (ไม่ใช้ `[^}]*` ที่หยุดที่ `}` ของ object ซ้อน)
  const optsOut = (obj: string) => {
    const at = obj.search(/\bmeta:\s*{/)
    return at !== -1 && /\b___truncateTooltip:\s*false\b/.test(balanced(obj, obj.indexOf("{", at)))
  }

  const actionColumns = adminFiles.flatMap((file) =>
    displayObjects(read(file))
      .filter(isActions)
      .map((obj) => [file, obj] as const)
  )

  it("self-check: object ที่ไม่มี meta หรือ meta เป็น true ไม่ผ่าน, ที่มี ___truncateTooltip: false ผ่าน", () => {
    const sample = `x.display({ id: "actions", cell: () => <A /> }) y.display({ id: "actions", meta: { ___truncateTooltip: true }, cell: () => null })`
    const objects = displayObjects(sample)
    expect(objects).toHaveLength(2)
    expect(objects.every(isActions)).toBe(true)
    expect(objects.some(optsOut)).toBe(false)
    expect(optsOut(displayObjects(`c.display({ id: "actions", meta: { ___truncateTooltip: false }, cell: () => null })`)[0])).toBe(true)
    // meta ที่มี object ซ้อนก่อน ___truncateTooltip ยังผ่าน; ___truncateTooltip นอก meta ไม่ผ่าน
    expect(optsOut(`{ id: "actions", meta: { a: { b: 1 }, ___truncateTooltip: false }, cell: () => null }`)).toBe(true)
    expect(optsOut(`{ id: "actions", meta: { a: { b: 1 } }, x: { ___truncateTooltip: false } }`)).toBe(false)
  })

  it("พบคอลัมน์ actions อย่างน้อย 5 จุด (กัน vacuous)", () => {
    expect(actionColumns.map(([file]) => file)).toEqual(
      expect.arrayContaining([
        "components/evoucher/partners-section.tsx",
        "components/evoucher/codes-table.tsx",
        "components/affiliate/programs-table.tsx",
        "components/affiliate/affiliates-table.tsx",
        "components/affiliate/payouts-table.tsx",
      ])
    )
    expect(actionColumns.length).toBeGreaterThanOrEqual(5)
  })

  it.each(actionColumns)("%s: .display({ id: \"actions\" }) มี meta: { ___truncateTooltip: false }", (_file, obj) => {
    expect(optsOut(obj)).toBe(true)
  })
})

// ADM-47 (spec 08 กฎ 51, AC-52): ฟอร์มที่เปิดจากเมนู … ของ programs/partners/payouts/affiliates ปิดแล้ว focus ปุ่ม … ของแถว
// — remount เมนู + focus trigger ตัวใหม่ผ่าน hook กลาง useRemountMenu (ย้ายจาก ProgramActions ของ ADM-44 เมื่อมีผู้ใช้ ≥ 2 ที่)
// และ Content ของฟอร์ม (Drawer/Prompt) spread handler ของ useRestoreOpenerFocus เพื่อคืน focus ให้ trigger นั้น
describe("เมนู … คืน focus หลังปิดฟอร์ม (spec 08 กฎ 51, AC-52, ADM-47)", () => {
  const TABLES = [
    ["components/affiliate/programs-table.tsx", "affiliate-program-row-actions"],
    ["components/evoucher/partners-section.tsx", "evoucher-partner-row-actions"],
    ["components/affiliate/payouts-table.tsx", "affiliate-payout-row-actions"],
    ["components/affiliate/affiliates-table.tsx", "affiliate-row-actions"],
  ]
  // ฟอร์มที่เปิดจาก menuitem และ Content ของมัน
  const FORMS = [
    ["components/affiliate/program-form.tsx", "Drawer.Content"],
    ["components/evoucher/partners-section.tsx", "Drawer.Content"],
    ["components/affiliate/mark-paid-prompt.tsx", "Prompt.Content"],
    ["components/affiliate/payee-drawer.tsx", "Drawer.Content"],
  ]

  it.each(TABLES)("%s: ใช้ useRemountMenu() — ActionMenu key={menuKey} และ trigger %s มี ref={trigger}", (file, testid) => {
    const src = read(file)
    expect(src).toMatch(/import \{ useRemountMenu \} from "\.\.\/common\/use-remount-menu"/)
    expect(src).toMatch(/const \{ menuKey, remountMenu, trigger \} = useRemountMenu\(\)/)
    expect(src).toMatch(/<ActionMenu\s+key=\{menuKey\}/)
    expect(src).toMatch(new RegExp(`<IconButton ref=\\{trigger\\}[^>]*data-testid="${testid}"`))
    expect(src).toMatch(/onClick: \(\) => \{\s*remountMenu\(\)/)
  })

  it("ไม่มี useReducer remount เมนูแบบ inline เหลือใน src/admin (logic อยู่ใน hook กลางตัวเดียว)", () => {
    expect(adminFiles.filter((file) => /useReducer\(\(k: number\) => k \+ 1/.test(read(file)))).toEqual([
      "components/common/use-remount-menu.ts",
    ])
  })

  it("use-remount-menu: focus trigger ใน useLayoutEffect เมื่อ menuKey เปลี่ยน (ก่อน effect ของ FocusScope ในฟอร์ม)", () => {
    const src = read("components/common/use-remount-menu.ts")
    expect(src).toMatch(/useLayoutEffect\(\(\) => \{\s*if \(menuKey\) trigger\.current\?\.focus\(\)\s*\}, \[menuKey\]\)/)
  })

  it.each(FORMS)("%s: <%s spread handler ของ useRestoreOpenerFocus", (file, content) => {
    const src = read(file)
    expect(src).toMatch(/\bconst restoreFocus = useRestoreOpenerFocus\(\)/)
    expect(src).toMatch(new RegExp(`<${content.replace(".", "\\.")}\\s+\\{\\.\\.\\.restoreFocus\\}`))
  })
})

// spec 08 AC-39a, กฎ 38 (ADM-34): FocusModal แบบ state ไม่มี FocusModal.Trigger → Radix คืน focus ให้ปุ่มที่เปิดไม่ได้ (activeElement = BODY)
// ทุก <FocusModal.Content ต้องได้ handler ของ useRestoreOpenerFocus (spread) — ไม่มี onCloseAutoFocus แบบ inline เหลือ
// ADM-48 (nit #513): เฉพาะฟอร์มสร้างของกฎ 43 — useSingleFlight() และปุ่ม Save disabled ตาม lock (กฎ 50)
describe("ฟอร์มสร้างของกฎ 43: Save disabled ตาม lock ของ useSingleFlight (spec 08 กฎ 50, AC-51/AC-53, ADM-46/ADM-48)", () => {
  const CREATE_FORMS = [
    "components/evoucher/partners-section.tsx",
    "components/affiliate/program-form.tsx",
    "components/affiliate/payout-form.tsx",
    "components/group-buy/create-campaign.tsx",
    "widgets/variant-evoucher-pool.tsx",
  ]

  it.each(CREATE_FORMS)("%s: const [submitOnce, submitLocked] = useSingleFlight() และ disabled={submitLocked}", (file) => {
    const src = read(file)
    expect(importsFrom(src, "useSingleFlight", "(\\.\\./)+lib/single-flight")).toBe(true)
    expect(src).toMatch(/const \[submitOnce, submitLocked\] = useSingleFlight\(\)/)
    expect(src).toMatch(/disabled=\{submitLocked\}/)
  })
})

describe("FocusModal คืน focus ให้ปุ่มที่เปิดด้วย useRestoreOpenerFocus (spec 08 AC-39a, กฎ 38, ADM-34)", () => {
  /**
   * props ของทุก `<FocusModal.Content ...>` — ตัดแท็กที่ `>` ตัวแรกนอก `{}` (นับวงเล็บแบบ `balanced()` ข้างบน)
   * ไม่ใช้ `[^>]*` ที่หยุดที่ `>` ของ `=>` ใน arrow function (nit review #416)
   */
  const contentProps = (src: string) =>
    Array.from(src.matchAll(/<FocusModal\.Content\b/g), (m) => {
      const start = m.index + m[0].length
      let depth = 0
      for (let i = start; i < src.length; i++) {
        if (src[i] === "{") depth++
        else if (src[i] === "}") depth--
        else if (src[i] === ">" && depth === 0) return src.slice(start, i)
      }
      return src.slice(start)
    })
  /**
   * จำนวน <FocusModal.Content ทั้งหมด และจำนวนที่ props มี `{...<ตัวแปรที่ได้จาก useRestoreOpenerFocus()>}`
   * โดยไม่ตั้ง onOpenAutoFocus/onCloseAutoFocus เองทับ handler ของ hook (nit review #413)
   */
  const restoreUsage = (src: string) => {
    const names = Array.from(src.matchAll(/\bconst (\w+) = useRestoreOpenerFocus\(\)/g), ([, name]) => name)
    const contents = contentProps(src)
    const withHandler = contents.filter(
      (props) => names.some((name) => props.includes(`{...${name}}`)) && !/\bon(Open|Close)AutoFocus=/.test(props)
    )
    return { contents: contents.length, withHandler: withHandler.length }
  }
  const withContent = adminFiles.filter((file) => read(file).includes("<FocusModal.Content"))

  it("self-check: Content ที่ไม่มี handler หรือไม่ได้เรียก hook ไม่ผ่าน, ที่ spread ผลของ hook ผ่าน", () => {
    expect(restoreUsage(`<FocusModal.Content onEscapeKeyDown={x}>`)).toEqual({ contents: 1, withHandler: 0 })
    expect(restoreUsage(`<FocusModal.Content {...restoreFocus}>`)).toEqual({ contents: 1, withHandler: 0 })
    expect(
      restoreUsage(`const restoreFocus = useRestoreOpenerFocus()\n<FocusModal.Content {...restoreFocus} onEscapeKeyDown={x}>`)
    ).toEqual({ contents: 1, withHandler: 1 })
    // nit review #416: props มี `=>` (ตัว `>` ใน arrow function) ต้องไม่ตัดแท็กก่อนถึง handler ที่ทับ hook
    expect(
      restoreUsage(
        `const restoreFocus = useRestoreOpenerFocus()\n<FocusModal.Content {...restoreFocus} onEscapeKeyDown={(e) => e} onCloseAutoFocus={noop}>`
      )
    ).toEqual({ contents: 1, withHandler: 0 })
  })

  it("พบไฟล์ที่มี <FocusModal.Content อย่างน้อย 5 ไฟล์ (กัน vacuous)", () => {
    expect(withContent.length).toBeGreaterThanOrEqual(5)
  })

  it.each(withContent)("%s: เรียก useRestoreOpenerFocus( และทุก <FocusModal.Content ได้ handler ของ hook", (file) => {
    const src = read(file)
    expect(src).toMatch(/\buseRestoreOpenerFocus\(/)
    const { contents, withHandler } = restoreUsage(src)
    expect(withHandler).toBe(contents)
    // nit review #413 (ADM-35): handler ที่ตั้งเองหลัง spread จะทับ handler ของ hook — ห้ามตั้ง onOpenAutoFocus/onCloseAutoFocus ที่ Content
    for (const props of contentProps(src)) {
      expect(props).not.toMatch(/\bon(Open|Close)AutoFocus=/)
    }
  })

  it("ไม่มี onCloseAutoFocus={( แบบ inline ใน src/admin (logic อยู่ใน hook กลางตัวเดียว)", () => {
    expect(adminFiles.filter((file) => read(file).includes("onCloseAutoFocus={("))).toEqual([])
  })

  it("hook จำ activeElement ตอนเปิดด้วย useState และคืน focus เมื่อ element ยังอยู่ใน DOM", () => {
    const src = read("components/common/use-restore-opener-focus.ts")
    expect(src).toMatch(/\buseState<HTMLElement \| null>\(null\)/)
    expect(src).toMatch(/document\.activeElement instanceof HTMLElement/)
    expect(src).toMatch(/if \(opener\?\.isConnected\) \{\s*e\.preventDefault\(\)\s*opener\.focus\(\)/)
    expect(src).not.toMatch(/\buseRef\b/)
  })

  it("ADM-48 (กฎ 52a): คืน focus แล้วข้าม keydown Enter ที่ repeat บนปุ่มเปิดจน keyup/blur (Enter ค้างบน Save ไม่เปิดฟอร์มใหม่)", () => {
    const src = read("components/common/use-restore-opener-focus.ts")
    expect(src).toMatch(/opener\.focus\(\)\s*ignoreEnterRepeat\(opener\)/)
    expect(src).toMatch(/if \(e\.repeat && e\.key === "Enter"\) e\.preventDefault\(\)/)
    for (const event of ["keydown", "keyup", "blur"]) {
      expect(src).toMatch(new RegExp(`el\\.addEventListener\\("${event}"`))
      expect(src).toMatch(new RegExp(`el\\.removeEventListener\\("${event}"`))
    }
  })
})

// spec 07 AC-70 (OPS-47, กฎข้อ 27h — ADR-039 ขั้น B): admin 2.23 ใช้ Tailwind 4 ซึ่งเปลี่ยนชื่อ/ความหมายของ utility เหล่านี้
// (คำเดี่ยวใน string ของ class) — ห้ามใช้ใน src/admin/**/*.tsx ส่วน `rounded-lg` ฯลฯ ไม่เปลี่ยน
const TAILWIND4_CHANGED_EXACT = [
  "outline-none",
  "rounded",
  "shadow",
  "shadow-sm",
  "blur",
  "ring",
  "flex-shrink",
  "flex-grow",
  "overflow-ellipsis",
  "decoration-slice",
  "decoration-clone",
]
const TAILWIND4_CHANGED_PREFIX = ["flex-shrink-", "flex-grow-", "bg-opacity-", "text-opacity-"]
// ช่องสำหรับ mutation check (AC-70): ใส่ `'className="outline-none"'` ชั่วคราวแล้ว test "ไฟล์ .tsx…" ต้องล้ม
const TAILWIND4_FIXTURE: string[] = []

function tailwind4Changed(src: string): string[] {
  const strings = [...src.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3])
  return strings
    .flatMap((s) => s.split(/\s+/))
    .map((token) => token.replace(/^!/, "").split(":").pop()!.replace(/^!/, ""))
    .filter((c) => TAILWIND4_CHANGED_EXACT.includes(c) || TAILWIND4_CHANGED_PREFIX.some((p) => c.startsWith(p)))
}

describe("utility ที่ Tailwind 4 เปลี่ยน (spec 07 AC-70, กฎข้อ 27h)", () => {
  it.each([
    ['<div className="outline-none" />', ["outline-none"]],
    ['<div className="hover:shadow-sm rounded" />', ["shadow-sm", "rounded"]],
    ["clx('flex-shrink-0', `bg-opacity-50`)", ["flex-shrink-0", "bg-opacity-50"]],
    ['<div className="rounded-lg shadow-elevation-card-rest ring-0 shrink-0" />', []],
  ] as const)("ตัวตรวจ: %s", (src, expected) => {
    expect(tailwind4Changed(src)).toEqual(expected)
  })

  it("ไฟล์ .tsx ของ src/admin (ไม่รวม __tests__) ไม่ใช้ utility ที่ Tailwind 4 เปลี่ยน", () => {
    const tsx = adminFiles.filter((f) => f.endsWith(".tsx"))
    expect(tsx.length).toBeGreaterThan(10)
    const found = [...tsx.map((f) => [f, read(f)] as const), ...TAILWIND4_FIXTURE.map((s, i) => [`fixture-${i}`, s] as const)]
      .map(([f, src]) => [f, tailwind4Changed(src)] as const)
      .filter(([, classes]) => classes.length > 0)
    expect(found).toEqual([])
  })
})

// spec 07 กฎข้อ 27f (OPS-47): React 19 / TanStack Table v9 ใน admin
describe("API ที่ React 19 / TanStack Table v9 เลิกใช้ (spec 07 กฎข้อ 27f)", () => {
  it.each([
    ["ElementRef (ใช้ ComponentRef)", /\bElementRef\b/],
    ["useRef ที่ไม่มี argument", /\buseRef(?:<[^>]*>)?\(\s*\)/],
    ["createColumnHelper/ColumnDef/getToggleSelectedHandler ของ @tanstack/react-table", /\bcreateColumnHelper\b|(?<!DataTable)\bColumnDef\b|\bgetToggleSelectedHandler\b/],
  ])("ไม่มี %s", (_name, pattern) => {
    expect(adminFiles.filter((f) => pattern.test(read(f)))).toEqual([])
  })
})

// spec 13 KYC-7a (AC-424, กฎ 13, 24; คำตัดสินข้อ 11): drawer "Payee profile" อ่านอย่างเดียว — ของ Medusa ตาม ADR-018
describe("drawer Payee profile ของ affiliate (spec 13 KYC-7a)", () => {
  const file = "components/affiliate/payee-drawer.tsx"

  it("ใช้ Drawer/StatusBadge ของ @medusajs/ui + SectionRow ของ dashboard + useDate และข้อมูลจาก useQuery(affiliateKeys.payee)", () => {
    const src = read(file)
    expect(importsFrom(src, "SectionRow", "@medusajs/dashboard/components")).toBe(true)
    expect(importsFrom(src, "useDate", "@medusajs/dashboard/hooks")).toBe(true)
    expect(importsFrom(src, "Drawer", "@medusajs/ui")).toBe(true)
    expect(importsFrom(src, "StatusBadge", "@medusajs/ui")).toBe(true)
    expect(src).toMatch(/useQuery\(\{\s*queryKey: affiliateKeys\.payee\(/)
    // review #923: โหลดใหม่ทุกครั้งที่เปิด ไม่ใช้ cache 90 วิของ dashboard (เลขบัญชีเต็ม/สถานะการตรวจเก่า → โอนผิดบัญชี)
    const query = src.slice(src.indexOf("useQuery({"), src.indexOf("})", src.indexOf("useQuery({")))
    expect(query).toMatch(/staleTime: 0,/)
    expect(query).toMatch(/gcTime: 0,/)
    expect(src).toContain('data-testid="affiliate-payee-drawer"')
  })

  // KYC-7b2: drawer มี mutation ได้เฉพาะ verify (reject อยู่ใน payee-reject-prompt.tsx) — ยังไม่มีช่องกรอก/ฟอร์มแก้ข้อมูลผู้รับเงิน
  it("ไม่มีช่องกรอก/ฟอร์ม/ปุ่มบันทึก (แอดมินแก้ข้อมูลไม่ได้ — คำตัดสินข้อ 11); mutation เดียวคือ verify (KYC-7b2)", () => {
    const src = read(file)
    expect(src).not.toMatch(/\b(Input|Textarea|Select|Form|KeyboundForm|useForm)\b/)
    expect(src).not.toMatch(/method:\s*"POST"/)
    expect(src.match(/useMutation\(/g)).toHaveLength(1)
    expect(src).toMatch(/mutationFn: \(\) => verifyAffiliatePayee\(affiliate\.id, \{ expected_updated_at: updatedAt \}\)/)
    expect(src).not.toMatch(/updateAffiliate\b|\/affiliate\/me\/payee/)
  })

  it("KYC-7b2: Verify ผ่าน usePrompt + createSingleFlight, Reject ผ่าน PayeeRejectPrompt; สำเร็จ/ล้มโหลด drawer + ตาราง Affiliates ใหม่", () => {
    const src = read(file)
    expect(importsFrom(src, "usePrompt", "@medusajs/ui")).toBe(true)
    expect(src).toMatch(/useState\(createSingleFlight\)/)
    expect(src).toMatch(/<PayeeRejectPrompt\b/)
    expect(src).toContain("queryKey: affiliateKeys.payee(affiliate.id)")
    expect(src).toContain('queryKey: affiliateKeys.list("affiliates")')
    expect(src).toMatch(/onError: \(e: Error\) => \{\s*toast\.error\(payeeActionErrorMessage\(e\)\)\s*return refresh\(\)/)
    const prompt = read("components/affiliate/payee-reject-prompt.tsx")
    expect(importsFrom(prompt, "Prompt", "@medusajs/ui")).toBe(true)
    expect(importsFrom(prompt, "Form", "@medusajs/dashboard/components")).toBe(true)
    expect(prompt).toContain('data-testid="affiliate-payee-reject-reason"')
    expect(prompt).toMatch(/useState\(createSingleFlight\)/)
    expect(prompt).toMatch(/rejectAffiliatePayee\(affiliate\.id, \{ expected_updated_at: expectedUpdatedAt, reason \}\)/)
  })

  it("ตาราง Affiliates มี menuitem Payee profile ที่เปิด drawer แบบ state (remountMenu ก่อนเปิด)", () => {
    const src = read("components/affiliate/affiliates-table.tsx")
    expect(src).toContain('label: t("affiliates.actions.payee")')
    expect(src).toMatch(/<PayeeDrawer\b/)
    const i = src.indexOf('label: t("affiliates.actions.payee")')
    expect(src.slice(i, src.indexOf("}", src.indexOf("onClick", i)))).toMatch(/remountMenu\(\)/)
  })
})
