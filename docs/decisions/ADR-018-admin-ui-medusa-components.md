# ADR-018 Admin UI ใช้ component, hook และ utility ของ Medusa เป็นฐาน

สถานะ: **accepted** (owner 2026-10-28 — ทางเลือก A + คำตัดสิน Q2–Q6 ด้านล่าง; เสนอโดย planner 2026-10-28) · หมายเหตุ 2026-11-05 ท้ายเอกสาร (แถว #2 ตามที่ทำจริง; (2) ข้อยกเว้นของหลักการ 7–8 ตาม spec 08 Q7 = ก)
เกี่ยวข้อง: spec 08 (task ADM-1..9, AC-1..13), CLAUDE.md ข้อ 1 และ 3, spec 05 กฎ 37 (`createSingleFlight`), spec 00 (เวลา), spec 03 กฎ 5, spec 05 กฎ 37c/AC-44
— หมายเหตุ 2026-11-26: [ADR-031](ADR-031-admin-extensions-thai-i18n.md) (accepted 2026-11-26) แก้แถว #35 (`i18n/index.ts` ใช้จริง — admin ของเราสองภาษา en/th) และ "ชื่ออังกฤษ" ในหลักการ 7 / หมายเหตุท้ายเอกสาร
หมายถึงค่า `en` ของ i18n ภายใต้การล็อก `lng=en` ของ e2e

## บริบท
- owner (2026-10-28): "หลังบ้าน admin ทั้งหมดได้ใช้ component, hook, utility และอื่นที่ medusa ให้แล้วหรือยัง ถ้ายังให้วางแผนปรับใช้ตามที่ medusa มีให้ก่อนเป็นฐาน
  อย่าสร้างซ้ำกับที่มีแล้ว ถ้าไม่มีที่ใช้ได้จริงๆค่อยสร้างเพิ่ม"
- ตั้งแต่ Medusa v2.21.0 แพ็กเกจ `@medusajs/dashboard` export ของให้ extension import ได้ 3 subpath ([Admin Components](https://docs.medusajs.com/resources/admin-components));
  เรา pin `@medusajs/dashboard` 2.22.1 — ตรวจ `exports` ใน `package.json` ของ 2.22.1 แล้วมี `./components`, `./hooks`, `./lib` จริง
  - `@medusajs/dashboard/components`: `ActionMenu`, `SectionRow`, `JsonViewSection`, `DisplayId`, `NoRecords`/`NoResults`, `Listicle`, `Thumbnail`, `IconAvatar`,
    `ConditionalTooltip`, `Form`, `KeyboundForm`, `Combobox`, `CountrySelect`, `HandleInput`, `RouteDrawer`, `RouteFocusModal`, `StackedDrawer`, `StackedFocusModal`,
    `DataTable`, `ConfigurableDataTable`, `DataGrid`, product table cells, `LayoutComposer` (**ไม่มี** `DateRangeDisplay` — ตรวจ `src/exports/components.tsx` ของ v2.22.1)
  - `@medusajs/dashboard/hooks`: hook ของ resource หลัก (`useProducts`, `useOrder`, …) + query key factory, `useComboboxData`, `useDate` (`getFullDate({ date, includeTime })`,
    รูปแบบ date-fns `PP p`, timezone ของ browser), `useDebouncedSearch`, `useQueryParams`, data-table helpers
  - `@medusajs/dashboard/lib`: `getLocaleAmount` (`Intl.NumberFormat([], { style: "currency", currencyDisplay: "narrowSymbol" })`), `getStylizedAmount`, `castNumber`,
    `optionalInt`, `optionalFloat`, `partialFormValidation`, address helpers, `defineSearchEntity`
  - `ActionMenu` รับ `groups` + `children` (ถ้ามี children ใช้เป็น trigger ผ่าน `DropdownMenu.Trigger asChild`); `Action` = `{ icon, label, disabled?, disabledTooltip?, onClick | to }`
    ไม่รับ `data-testid`
- ลำดับการเลือกที่ใช้ตรวจ: **export ของ dashboard → `@medusajs/ui` → custom component guide ของ docs (คัดลอก) → สร้างเอง**
  - "import ได้" = export ของ `@medusajs/dashboard/*` หรือ `@medusajs/ui` (มี `DataTable`/`useDataTable`, `usePrompt`, `toast`, `FocusModal`, `Drawer`,
    `StatusBadge`, `DatePicker`, `CurrencyInput`, `Tooltip`, `Copy`, `Skeleton` ฯลฯ)
  - "pattern ที่ guide ให้คัดลอก" = หน้า `guides/*` ใช้เฉพาะของที่ dashboard ไม่ export: **Header** และ **Container** wrapper
    ([Header guide](https://docs.medusajs.com/resources/admin-components/guides/header)) — หน้า `/archive` (Action Menu, JSON View, Section Row, layouts) ถูกแทนด้วย export แล้ว **ห้ามคัดลอก**
- รูปแบบส่ง request ที่ docs แนะนำ ([Admin tips](https://docs.medusajs.com/learn/fundamentals/admin/tips)): JS SDK ใน `src/admin/lib/` + Tanstack Query `useQuery`/`useMutation`
- dependency ของ `@medusajs/dashboard@2.22.1`: `@medusajs/ui` **4.2.8**, `react-hook-form` 7.83.0, `@hookform/resolvers` 5.5.7, `zod` 4.2.0, `@tanstack/react-query` 5.64.2,
  `react-router-dom` 7.18.2 — แต่ backend pin `@medusajs/ui` **4.2.6** → `pnpm-lock.yaml` มี `@medusajs/ui` สองเวอร์ชัน (4.2.6 ของเรา, 4.2.8 ของ dashboard)
  และ pnpm ไม่ hoist `react-hook-form` ให้ `src/admin` import ได้
- หน้า campaign/promotion ของ Medusa: ฟอร์มใช้ `DatePicker` `granularity="minute"` ผูก `Form.Field` (`routes/campaigns/common/components/create-campaign-form-fields`), แสดงด้วย
  `useDate` — ทั้งคู่ตาม timezone ของเครื่องแอดมิน; เงินในหน้า order/product ใช้ `getLocaleAmount`/`getStylizedAmount` ตาม locale ของ browser

## ผลตรวจ (ทุกไฟล์ใน `apps/backend/src/admin/**` ที่ `origin/develop` 2026-10-28, 35 ไฟล์ไม่นับ test/README/tsconfig)
สรุป: **ใช้ของ Medusa อยู่แล้ว** ในทุกไฟล์ UI (route/widget config, JS SDK, Tanstack Query, `DataTable` ของ `@medusajs/ui` 7 ตาราง, `usePrompt` 7 ไฟล์, `toast`,
`FocusModal`/`Drawer` ตาม Forms guide) แต่ **ยังไม่ใช้ export ของ `@medusajs/dashboard` เลย (0 import)** — พบ 14 กลุ่มที่เขียนเองซ้ำกับของ Medusa (รวม ~50 จุด: หัว section 13, in-flight `useRef` 7, ฟอร์ม state เอง 6, แบ่งหน้าเอง 5, formatter/converter ซ้ำ 6,
แถว key/value 4, layout 3, icon 3, อื่นๆ 6 — และ `@medusajs/ui` คนละเวอร์ชันกับ dashboard) และ 3 เรื่องที่ Medusa ไม่มีให้จริง (`createSingleFlight`, file input, `onRowClick` ใน `DataTable` ของ dashboard)
— ปุ่มต่อแถวและวันเวลาไทย ซึ่งเดิมจัดเป็น "ไม่มีจริง" owner ตัดสินให้ใช้ของ Medusa (Q3, Q4)

### ตารางตรวจทีละไฟล์
| # | ไฟล์ (`src/admin/…`) | ใช้ของ Medusa แล้ว | เขียนเองซ้ำ → ของ Medusa ที่ใช้แทน | ไม่มีของ Medusa จริง (เหตุผล) | Task |
|---|---|---|---|---|---|
| 1 | `routes/affiliate/page.tsx` | `defineRouteConfig`, `Container`/`Heading`/`Tabs`/`Badge`, column helper | หัวหน้า L49–52 → Header (guide); `formatDate`/`formatAmount` L8,17,21 → `useDate` + `getLocaleAmount`; config ไม่มี `icon` L70 → `@medusajs/icons` | — | ADM-8a |
| 2 | `routes/evouchers/page.tsx` | `defineRouteConfig`, `Container`/`Heading`/`Text` | `div flex-col gap-y-3` L10 → `LayoutComposer` `core:single-column`; หัว L12–17 → Header (subtitle); ไม่มี `icon` L25 | — | ADM-1, ADM-4 |
| 3 | `routes/evouchers/pools/[id]/page.tsx` | `loader` + `handle.breadcrumb` L77–82 (ตาม UI routes docs), `Badge` | layout L20 → `LayoutComposer`; หัว L22–42 → Header; บล็อก How to use L57–66 → `SectionRow` | — | ADM-4 |
| 4 | `routes/group-buying/page.tsx` | `DataTable` ของ ui, `defineRouteConfig` | state แบ่งหน้าเอง L64–75 → `DataTable` ของ dashboard (`prefix`, `pageSize`, `rowHref`, `heading`) + `useQueryParams`; หัว L89–102 → Header; ไม่มี `icon` L118 | — | ADM-1, ADM-6 |
| 5 | `routes/group-buying/[id]/page.tsx` | `usePrompt`, `toast`, `FetchError` ของ js-sdk | `useRef` in-flight L45–82 → `createSingleFlight`; วันที่ → `useDate`; ตารางฟิลด์ L154–175 → `SectionRow`; หัว+ปุ่ม L130–153 → Header; loading/not-found L84–111 → `NoRecords`; ไม่มี `loader`/breadcrumb (หน้า pool มี) | — | ADM-2b, ADM-6 |
| 6 | `widgets/flash-sale-options.tsx` | `defineWidgetConfig` zone `campaign.details`, `Alert`, `Drawer`, `Switch` | `Field` L63–72 → `SectionRow`; `useRef` L80,121–124 → `createSingleFlight`; state ฟอร์ม + `parseLimit` L38–61,109–132 → `Form` + zod + `optionalInt` (+ refine/transform); หัว L136–141 → Header | — | ADM-2a, ADM-2b, ADM-3 |
| 7 | `widgets/order-evouchers.tsx` | zone `order.details`, `Table` ของ ui (รายการสั้นไม่แบ่งหน้า — ถูกแล้ว), `Badge` | `useRef` L19,33–39 → `createSingleFlight`; หัว L48–62 → Header; `formatDate` → `useDate` | — | ADM-2a, ADM-2b |
| 8 | `widgets/variant-evoucher-pool.tsx` | zone `product_variant.details.side`, `FocusModal`, `Select`, `Button asChild` + `Link` | `Row` L31–40 → `SectionRow`; state ฟอร์ม `EMPTY` L22–29,46,83–105 → `Form` + zod; หัว L109–123 → Header | — | ADM-2a, ADM-3 |
| 9 | `components/affiliate/list-table.tsx` | `DataTable`/`useDataTable` ของ ui | state แบ่งหน้า L15–35 → `DataTable` ของ dashboard + `useQueryParams` (`prefix` ต่อแท็บ) | — | ADM-8a |
| 10 | `components/affiliate/affiliates-table.tsx` | `usePrompt`, `toast`, `Badge`, `createSingleFlight` | ปุ่มต่อแถว (approve/suspend/reactivate/payout info) → `ActionMenu` (trigger มี testid — Q3); `formatDate` → `useDate` | — | ADM-8a, ADM-8b |
| 11 | `components/affiliate/payouts-table.tsx` | `usePrompt`, `toast` | `useRef` L16,33–51 → `createSingleFlight`; ปุ่มต่อแถว (cancel/mark paid) → `ActionMenu`; `formatAmount`/`formatDate` → `getLocaleAmount`/`useDate` | — | ADM-8a, ADM-8b |
| 12 | `components/affiliate/payout-info-drawer.tsx` | `Drawer`, `Input`, `Label`, `createSingleFlight` | state ฟอร์ม/errors L23–51,60–81 → `Form` + zod (`Form.ErrorMessage`) | — | ADM-9 |
| 13 | `components/affiliate/program-form.tsx` | `FocusModal`, `Select`, `Switch`, `Checkbox`, `sdk.admin.productCollection/productCategory` | state ฟอร์ม L104–144 → `Form`; `<input type="datetime-local">` → `DatePicker` + `z.date()` (Q4); `ScopeList` L44–95 (`limit: 200` ไม่มีค้นหา) → `Combobox` + `useComboboxData` | — | ADM-9 |
| 14 | `components/affiliate/programs-table.tsx` | `usePrompt`, `createSingleFlight`, `toast` | แถบปุ่ม Create L101–110 → `action` ของ `DataTable` (dashboard) หรือ Header; ปุ่มต่อแถว (edit/delete) → `ActionMenu`; `formatDate` → `useDate` | — | ADM-8a, ADM-8b |
| 15 | `components/evoucher/codes-table.tsx` | `DataTable` + Toolbar, `Copy`, `Drawer`, `usePrompt` | state แบ่งหน้า L38–54 → `DataTable` ของ dashboard; `Select` กรองสถานะ + ค่า `ALL` L131–152 → `filters` ของ `DataTable`; ปุ่ม Reveal ต่อแถว L89–92 → `ActionMenu`; `formatDate` → `useDate` | — | ADM-2b, ADM-4 |
| 16 | `components/evoucher/import-codes.tsx` | `Container`/`Heading`/`Button`/`toast` | หัว L34–39 → Header | `<input type="file">` L41 — `@medusajs/ui` ไม่มี file input และ dashboard ไม่ export `FileUpload` | ADM-4 |
| 17 | `components/evoucher/partners-section.tsx` | `FocusModal` (สร้าง) + `Drawer` (แก้) ตาม Forms guide, `usePrompt`, `createSingleFlight` | รายการเขียนเอง L146–182 (ดึงแค่ `limit: 100` ที่ `lib/evoucher.ts` L88 ไม่แบ่งหน้า) → `DataTable` + `NoRecords`; ปุ่ม Edit/Delete ต่อแถว L167–172 → `ActionMenu`; state ฟอร์ม L25–38,73,123–130 → `Form` + zod; หัว → Header | — | ADM-5 |
| 18 | `components/evoucher/pools-table.tsx` | `DataTable` ของ ui | state แบ่งหน้า L42–63 → `DataTable` ของ dashboard (`rowHref`) | — | ADM-4 |
| 19 | `components/group-buy/create-campaign.tsx` | `FocusModal`, `Select`, `Switch` | `useRef` L45,64–80 → `createSingleFlight`; state ฟอร์ม L41–49 → `Form` (คง `toCampaignBody` + `setError`); `datetime-local` → `DatePicker` + `z.date()` (Q4) | — | ADM-7 |
| 20 | `components/group-buy/group-members.tsx` | `DataTable` ของ ui, `usePrompt` | `useRef` L78–100 → `createSingleFlight`; `formatDateTime` → `useDate` | — | ADM-2b |
| 21 | `components/group-buy/groups-section.tsx` | `DataTable` ของ ui + `onRowClick` เลือกแถว | `useRef` L44–62 → `createSingleFlight`; หัว L108–122 → Header | `DataTable` ของ dashboard ไม่มี `onRowClick` (มีแค่ `rowHref`) → คง `DataTable` ของ ui | ADM-6 |
| 22 | `components/group-buy/product-picker.tsx` | `DataTable` (selection + search), `sdk.admin.product.list` | `useQuery` เอง L31–35 → `useProducts` (dashboard/hooks) | product picker ไม่ถูก export (คง `DataTable` ของ ui ใน modal) | ADM-7 |
| 23 | `lib/client.ts` | JS SDK ตาม Admin tips (`auth.type: "session"`) | — | — | — |
| 24 | `lib/single-flight.ts` | — | — | กันคลิกซ้อนแบบ synchronous: `isPending` ของ `useMutation` และ `isSubmitting` ของ react-hook-form เปลี่ยนหลัง render จึงไม่กัน dblclick ใน tick เดียว — Medusa ไม่มี | — (คงไว้ เป็น guard ตัวเดียว) |
| 25 | `lib/affiliate.ts` | `sdk.client.fetch` สำหรับ custom route (ตาม docs) | — | type/endpoint ของ route ของเราเอง | — |
| 26 | `lib/affiliate-format.ts` | — | `formatDate` → `useDate`; `formatAmount` → `getLocaleAmount` + `castNumber` | — | ADM-8a (ลบไฟล์) |
| 27 | `lib/affiliate-account.ts` | — | `parsePayoutInfo` → schema zod (ADM-9) | map ปุ่มตามสถานะ — domain logic (ใช้สร้าง `groups` ของ `ActionMenu`) | ADM-9 |
| 28 | `lib/affiliate-payout.ts` | — | — | domain logic | — |
| 29 | `lib/affiliate-program-form.ts` | — | `ictToIso`/`isoToIct` L24–31 → ลบ; builder รับ `Date` จาก `DatePicker` (Q4) | builder + กฎ 20 (domain, มี unit test) | ADM-9 |
| 30 | `lib/evoucher.ts` | `sdk.client.fetch` | `formatDate` L128 → `useDate` ในผู้เรียก; `listPartners` `limit: 100` L88 → แบ่งหน้า | domain types | ADM-2b, ADM-5 |
| 31 | `lib/evoucher-resend.ts` | — | — | domain logic | — |
| 32 | `lib/group-buy.ts` | `sdk.client.fetch` | `formatDateTime` L82 → `useDate` ในผู้เรียก | domain types | ADM-2b |
| 33 | `lib/group-buy-campaign.ts` | — | — | domain logic | — |
| 34 | `lib/group-buy-form.ts` | — | `ictToIso` L53 → ลบ; builder รับ `Date` (Q4) | builder (domain, มี unit test) | ADM-7 |
| 35 | `i18n/index.ts` | scaffold i18n ของ admin (admin เป็นอังกฤษตาม CLAUDE.md) | — | — | — |

ภาพรวมระดับ package: `@medusajs/ui` 4.2.6 ≠ 4.2.8 ที่ dashboard ใช้ (สองสำเนาใน bundle — ของ dashboard ที่เราจะ import เช่น `Form`, `DataTable`, `ActionMenu` ใช้ 4.2.8;
context ของ ui เช่น `TooltipProvider` ข้ามสำเนาไม่ได้) → ADM-1

### ของ Medusa ที่ตรวจแล้ว**ไม่ใช้** (พร้อมเหตุผล)
- `ConfigurableDataTable` — ต้องเปิด view configuration feature และให้ backend resolve คอลัมน์ของ entity; ตารางเราเป็น custom route ไม่คุ้ม → ใช้ `DataTable` ของ dashboard
- `RouteFocusModal`/`RouteDrawer` — ต้องเป็น root ของ nested UI route; widget สร้าง route ไม่ได้ และ Forms guide เองใช้ `FocusModal`/`Drawer` แบบ state → คงแบบ state (Q5)
- `JsonViewSection`/`DisplayId`/`Thumbnail` — ยังไม่มีจุดที่แสดง metadata/รูป (`DisplayId` ตัด id เหลือ 7 ตัว แต่ e2e ของ payouts/affiliates หาแถวด้วย id เต็ม)
- `DateRangeDisplay` — ไม่ถูก export ใน 2.22.1 → ช่วงเวลาแสดงสองค่าด้วย `useDate` (ไม่คัดลอก component ภายในของ dashboard)

## หลักการ
1. ก่อนเขียน UI admin ใหม่ ตรวจตามลำดับ: export ของ `@medusajs/dashboard/{components,hooks,lib}` → `@medusajs/ui` → custom guide ของ docs → สร้างเอง; เหตุผลที่ไม่ใช้ของ Medusa
   ต้องอยู่ในตาราง "What Medusa already gives us" ของ spec หรือ PR
2. ของที่สร้างเอง/คัดลอกจาก guide ที่ใช้ร่วม ≥ 2 ที่ อยู่ใน `src/admin/components/common/` (component) หรือ `src/admin/lib/` (pure function) — ต่ำกว่า 2 ที่ให้อยู่ในไฟล์ที่ใช้ (CLAUDE.md ข้อ 3)
3. `src/admin/lib/*.ts` ที่มี unit test ไม่ import `@medusajs/ui`/`@medusajs/dashboard/{components,hooks}` — `@medusajs/dashboard/lib` ได้เมื่อ jest โหลดได้ (spec 08 AC-1)
4. กันกดซ้ำด้วย `createSingleFlight` ตัวเดียว (spec 05 กฎ 37) ห้าม `useRef(false)` เป็น guard — รวม `onClick` ของ action ใน `ActionMenu`
5. วันเวลาทำแบบหน้า campaign/promotion ของ Medusa: แสดงด้วย `useDate`, กรอกด้วย `DatePicker` `granularity="minute"` + zod `z.date()` ส่ง `Date` เข้า API ตรงๆ — ตาม timezone ของเครื่องแอดมิน
   (ข้อกำหนดการใช้งาน: เครื่องแอดมินตั้งเวลาไทย); ไม่มี `lib/ict.ts`/`ictToIso`/`datetime-local` ใน admin; backend เก็บ UTC และ storefront แสดงเวลาไทยตามเดิม (spec 01 กฎ 42)
6. เงินแสดงด้วย `getLocaleAmount` (locale ของ browser เหมือนหน้า admin หลักของ Medusa); e2e admin ตั้ง `locale: "en-US"` และ `timezoneId: "Asia/Bangkok"` ให้ผลตายตัว
7. ปุ่มต่อแถวใช้ `ActionMenu`; testid อยู่ที่ trigger (ส่งเป็น `children`) และ e2e หา menuitem ด้วย role `menuitem` + ชื่ออังกฤษ — ข้อยกเว้นเดียวของกฎ "หาด้วย `data-testid`" (CLAUDE.md)
8. ไม่เปลี่ยน `data-testid` และ label ที่ e2e ใช้ (`getByLabel("Name *")`, `"Per-customer limit"`, …); e2e admin เดิมผ่านโดยไม่แก้ locator ยกเว้นปุ่มต่อแถว (7) และการกรอก `DatePicker` (5)
9. ฟอร์ม: `Form` + `KeyboundForm` ของ dashboard กับ `useForm` ของ `react-hook-form`; validation ตาม guide ด้วย zod — ยกเว้นฟอร์มที่มี builder + unit test อยู่แล้ว
   (`toProgramBody`, `toCampaignBody`) ใช้ builder เดิม (รับ `Date`) แล้ว map error เข้า `form.setError` ไม่เขียนกฎซ้ำเป็น zod
10. version ของ `@medusajs/ui`, `react-hook-form`, `@hookform/resolvers`, `zod`, `@tanstack/react-query`, `react-router-dom` ใน backend ต้องเท่ากับ dependency ของ `@medusajs/dashboard`
    ที่ pin (ตรวจด้วย unit test ใน ADM-1) — bump `@medusajs/*` ยังต้องผ่าน ADR ตาม CLAUDE.md

## ทางเลือก
- **A. ปรับทั้งหมดทีละ module ตาม task ADM-1..9** — foundation (dependency + ของกลาง) ก่อน, pilot ฟอร์มใน widget, แล้ว e-voucher / group buy / affiliate
  ข้อดี: ครบตามคำสั่ง owner, PR เล็กทีละ module, มี static test กันถอยกลับ; ข้อเสีย: ~11 PR + qa admin e2e ทุก PR ที่มี UI, ต้องรอ #176/AF-14 สำหรับ affiliate
- **B. ปรับเฉพาะเมื่อแตะไฟล์ (opportunistic)** — บังคับหลักการกับ PR ใหม่, ไม่มี task แยก
  ข้อดี: ไม่มีงานเพิ่มตอนนี้; ข้อเสีย: ไฟล์ที่ไม่มีใครแตะคงซ้ำตลอด, dependency สองเวอร์ชันค้าง, ไม่ตรงคำสั่ง owner ที่ให้ "วางแผนปรับใช้"
- **C. A แบบแบ่งช่วง** — ทำ ADM-1..3 ตอนนี้ ที่เหลือหลัง release v0.6.0 หรือ v1.0
  ข้อดี: ลดความเสี่ยงก่อน release; ข้อเสีย: ช่วงหนึ่งมีสองแบบปนกัน

## การตัดสินใจ (owner 2026-10-28)
- **A** ทำครบ ADM-1..9 (ADM-2 และ ADM-8 แยกเป็น a/b ตามขนาด PR) ไม่บล็อก release ใด; ADM-8a/8b/9 เริ่มหลัง #176 (AF-12c) และ AF-14 merge
- Q2: **อนุมัติ bump `@medusajs/ui` 4.2.6 → 4.2.8** ให้ตรงกับ dependency ของ `@medusajs/dashboard` 2.22.1 (ADR นี้คือ ADR การ bump ตาม CLAUDE.md; ทำใน ADM-1)
- เงิน: ใช้ `getLocaleAmount` ยอมรับรูปแบบตาม locale ของ browser (en-US → `฿1,234.50` แทน `THB 1,234.50` เดิมของ AF-6)
- Q3: **ใช้ `ActionMenu`** สำหรับปุ่มต่อแถว — ข้อยกเว้นการหาด้วย testid เฉพาะ menuitem (หลักการ 7); การกันกดซ้ำยังต้องมี
- Q4: **ตาม Medusa ทั้งหมด** — `DatePicker` + `z.date()` และ `useDate` ตาม timezone ของเครื่อง; เลิกแผน `lib/ict.ts`; เครื่องแอดมินต้องตั้งเวลาไทย; e2e admin ตั้ง `timezoneId: "Asia/Bangkok"`
- Q5: คง `FocusModal`/`Drawer` แบบ state
- Q6: ยอมรับ pagination ใน URL (`?<prefix>_offset=`)

## ผลที่ตามมา
- เพิ่ม dependency ใน `apps/backend/package.json` (pin ตรงกับ dashboard): `react-hook-form` 7.83.0, `@hookform/resolvers` 5.5.7, `@medusajs/icons` 2.22.1;
  bump `@medusajs/ui` 4.2.6 → 4.2.8 (อนุมัติแล้ว — Q2)
- `src/admin/components/common/` มี `header.tsx` + `container.tsx` (คัดลอกจาก guide); ลบ `lib/affiliate-format.ts`, `formatDate`/`formatDateTime` ใน `lib/evoucher.ts`/`lib/group-buy.ts`
  และ `ictToIso`/`isoToIct` ใน `lib/group-buy-form.ts`/`lib/affiliate-program-form.ts`
- **ข้อกำหนดการใช้งาน**: เวลาที่แอดมินเห็นและกรอกขึ้นกับ timezone ของเครื่อง — เครื่องที่ไม่ได้ตั้งเวลาไทยจะเห็น/กรอกเวลาเลื่อน (เหมือนหน้า campaign/promotion ของ Medusa อยู่แล้ว);
  spec 00 (เวลา), spec 03 กฎ 5, spec 05 กฎ 37c/AC-44 แก้ให้สอดคล้องแล้ว; storefront ไม่เปลี่ยน
- e2e admin ที่กดปุ่มต่อแถวหรือกรอกวันเวลาต้องแก้ locator/วิธีกรอก (spec 08 กฎ 7) และ e2e admin ทั้งหมดรันด้วย `locale: "en-US"`, `timezoneId: "Asia/Bangkok"`
- pagination ของตารางที่ใช้ `DataTable` ของ dashboard ไปอยู่ใน URL (`?<prefix>_offset=`) — back/refresh คงหน้าเดิม
- ไฟล์ static test `src/admin/__tests__/medusa-ui.unit.spec.ts` ตรวจ pattern ต้องห้าม (เช่น `useRef(false)`, `datetime-local`, `toLocaleString`/`Intl.NumberFormat`) เพิ่มข้อตรวจทีละ task
- ถ้า Medusa bump dashboard ในอนาคต unit test ของ ADM-1 จะล้มจนกว่าจะปรับ version ที่ต้องตรงกัน

## หมายเหตุ 2026-11-05 (planner รอบ 23 — บันทึกสิ่งที่ทำจริง ไม่เปลี่ยนการตัดสินใจ)
- **ตารางตรวจแถว #2** (`routes/evouchers/page.tsx`): ที่ทำจริงใน ADM-4 (#296) หัวตาราง pool **ไม่ใช้ Header แยก** แต่ใช้ `heading`/`subHeading` ของ `DataTable` ของ dashboard
  (`components/evoucher/pools-table.tsx` — แบบหน้า list ของ Medusa) เพราะ `DataTable` render แถว toolbar เสมอ Header แยกจะทำให้มีแถว toolbar ว่างซ้อนอยู่ใต้หัว
  — review #296 และ #293 ยอมรับแล้ว; ข้อความ "หัว L12–17 → Header (subtitle)" ในแถว #2 ให้อ่านเป็น "หัว → `heading`/`subHeading` ของ `DataTable`"
- แนวปฏิบัติจากนี้: หน้า list ที่ใช้ `DataTable` ของ dashboard ใส่หัวด้วย `heading`/`subHeading` (และปุ่มสร้างด้วย `action`) แทน Header แยก; Header (guide) ใช้กับ section ที่ไม่ใช่ตาราง
  — แถว #4 (`routes/group-buying/page.tsx`, ADM-6 #293 ยังมี Header + แถวว่าง) ปรับใน ADM-13 ของ spec 08
- **ยังไม่เปลี่ยนหลักการ 7–8**: `action` ของ `DataTable` ไม่รับ `data-testid` (`DataTableAction` ใน `@medusajs/dashboard` 2.22.1) การย้ายปุ่มที่มี testid เข้า `action` จึงรอ owner ตัดสิน spec 08 Q7
- ข้อจำกัดของ `@medusajs/dashboard` 2.22.1 ที่พบ (spec 08 รอบ 23): `queryClient` ไม่ถูก export (หน้ารายละเอียดใช้ `initialData` จาก `useLoaderData()` แทน `ensureQueryData` — กฎ 14),
  `DataTable` อ่าน `<prefix>_offset` ด้วย `parseInt` ค่าดิบ (normalize ด้วย hook กลาง — กฎ 13) และเปลี่ยน filter/sort จากหน้า 2 แล้ว offset ไม่ reset
  (workaround คงไว้จน upstream แก้ — กฎ 17, ร่าง issue อยู่ใน spec 08)

## หมายเหตุ 2026-11-05 (2) — owner ตอบ spec 08 Q7 = (ก): ข้อยกเว้นของหลักการ 7–8 (ไม่แก้ข้อความเดิมด้านบน)
- บริบท: `action` ของ `DataTable` ของ `@medusajs/dashboard` 2.22.1 = `{ label, disabled?, tooltip?, onClick | to }` และ `DataTableAction`
  (`dist/chunk-6CQCXI3F.mjs:799–816`) render ปุ่มโดย**ไม่ส่งต่อ `data-testid`** — ย้ายปุ่มสร้างเข้า `action` แล้ว testid ของปุ่ม (เช่น `gb-campaign-create`) หายไป
- การตัดสินใจ: ปุ่มสร้างของหน้า list ที่ใช้ `DataTable` ของ dashboard อยู่ใน `action` ได้ (ไม่มี Header แยก → ไม่มีแถว toolbar ว่าง); `DataTable` ห่อด้วย element ที่มี wrapper testid
  และ e2e หาปุ่มด้วย `page.getByTestId("<wrapper>").getByRole("button", { name: "<Label อังกฤษ>" })` แบบเดียวกับ menuitem ของ `ActionMenu`
- ผลต่อหลักการ: หลักการ 7 "ข้อยกเว้นเดียว" → มีข้อยกเว้น**สองข้อ** (menuitem ของ `ActionMenu` และปุ่มใน `action` ของ `DataTable` ภายใน wrapper ที่มี testid);
  หลักการ 8 "ไม่เปลี่ยน `data-testid`" → ยกเว้น testid ของปุ่มที่ย้ายเข้า `action` ซึ่งหายได้ และ e2e แก้เฉพาะ locator ของปุ่มนั้น
- รายการ wrapper testid และ task: spec 08 กฎ 7c, 18 (`gb-campaigns-table` — ADM-13; `evoucher-partners-table`, `affiliate-programs-table`, `affiliate-payouts-table` — ADM-5/ADM-14);
  แถว #14 ของตารางตรวจ (`programs-table.tsx` "→ `action` ของ `DataTable` หรือ Header") ให้อ่านเป็น "→ `action` ของ `DataTable`" (ADM-14)
- ถ้า `@medusajs/dashboard` เวอร์ชันที่ bump ในอนาคตส่งต่อ `data-testid` ใน `action` ได้ ให้ PR ที่ bump กลับไปใช้ testid ที่ปุ่มและตัดข้อยกเว้นนี้ (แก้ CLAUDE.md ด้วย)
- CLAUDE.md (หัวข้อ Language และข้อห้ามข้อ 1) แก้ประโยคข้อยกเว้นให้ตรงกันใน PR เดียวกับหมายเหตุนี้ (owner อนุญาต 2026-11-05)

## ภาคผนวก 2026-11-21 — ข้อยกเว้นที่ 3: searchbox ของ `DataTable` (owner อนุมัติ 2026-11-21 ตาม review ADM-40)
- บริบท: ช่องค้นหาของ `DataTable` (`search` ของ dashboard/`DataTable.Search` ของ `@medusajs/ui`) ไม่รับ `data-testid` เหมือนปุ่มใน `action` (หมายเหตุ (2))
- การตัดสินใจ: e2e หาช่องค้นหาด้วย `page.getByTestId("<wrapper ของตาราง>").getByRole("searchbox")` — ข้อยกเว้น**ที่ 3** ของการหาด้วย testid (ต่อจาก menuitem ของ `ActionMenu` และปุ่มใน `action`)
- ผล: spec 08 กฎ 44 แก้ testid `affiliates-search` (ไม่มีจริง) เป็น locator นี้; ตารางที่จะมีช่องค้นหาในอนาคตใช้แบบเดียวกัน; CLAUDE.md หัวข้อ Language แก้ประโยคข้อยกเว้นเป็นสามข้อ (session หลักแก้ — owner อนุมัติ 2026-11-21)
- ถ้า bump แล้ว search ส่งต่อ `data-testid` ได้ → กลับไปใช้ testid และตัดข้อยกเว้นนี้

## ภาคผนวก 2026-11-23 — บทเรียนจาก PAY-10 (#471) เรื่อง hook และ injection zone ของ dashboard 2.22.1 (ปิดรอบ 41; ไม่เปลี่ยนการตัดสินใจ)
- **hook ของ `@medusajs/dashboard/hooks` บางตัว queryKey ไม่รวม query**: `useOrderChanges(id, query)` ใช้ key `changes(id)` → เรียกด้วย query ต่างกันในหน้าเดียวกัน cache ชนกับ timeline ของหน้า order จนหน้า crash
  และ mutation ของ return/claim/exchange/edit ไม่ invalidate key นี้ → ก่อนใช้ hook ของ dashboard **พร้อม query ของเราเอง** ให้ตรวจ queryKey ใน `dist` ก่อน;
  ถ้า key ไม่รวม query ให้ใช้ hook ที่หน้า Medusa ใช้อยู่แล้วแบบไม่ส่ง query (PAY-10 ใช้ `useOrderPreview(id)`) หรือ `useQuery` + JS SDK ด้วย key ต่อท้าย query key factory ของ dashboard (ลำดับข้อ "ดึงข้อมูล" ของการตัดสินใจเดิมยังใช้ได้)
- **suffix `.before`/`.after` ของ zone ไม่มีผลกับตำแหน่ง** ใน dashboard 2.22.1 (`getWidgetsForSections` ทิ้ง suffix แล้ววาง widget ต่อท้ายคอลัมน์หลัก) → widget ที่ต้องอยู่ตำแหน่งใดให้ตั้ง `id` ใน `defineWidgetConfig`
  แล้วกำหนด system default layout ของ zone ผ่าน migration script (`setSystemDefaultLayoutConfiguration` ของ Settings module — แบบ `src/migration-scripts/order-refund-blocked-layout.ts`); แอดมินที่บันทึก layout ส่วนตัวไว้ก่อนเห็นตาม layout ของตัวเอง
- ตรวจ widget ปัจจุบันบน develop `8d509076`: มีเพียง `order-refund-blocked.tsx` ที่ใช้ zone `*.before` (จัดตำแหน่งด้วย layout แล้ว); `order-evouchers.tsx` (`order.details`), `variant-evoucher-pool.tsx` (`product_variant.details.side`), `flash-sale-options.tsx` (`campaign.details`) ไม่พึ่ง suffix — ไม่มีงานเพิ่ม

## ภาคผนวก 2026-11-23 (2) — ข้อยกเว้นที่ 4: element ในหน้าของ `@medusajs/dashboard` (owner ตัดสิน spec 08 Q13 = ก, 2026-11-23)
- บริบท: e2e ของ PAY-10 (#471, AC-23 ของ spec 06) ต้องกด element ที่หน้า/route ของ Medusa เอง render (เช่นปุ่ม Cancel Return บนหน้า order, ฟอร์ม Create Return)
  — extension ใส่ `data-testid` ให้ element เหล่านี้ไม่ได้ถ้าไม่ patch library (ขัดหลักการไม่แก้ library ของ ADR นี้) ทางเลือก (ข) "ใช้ API ของ Medusa ตั้งสถานะแทนการคลิก" ไม่ครอบ "widget หายเองเมื่อแอดมินกดในหน้า Medusa"
- การตัดสินใจ: element ที่ render โดยหน้า/route ของ `@medusajs/dashboard` (ไม่ใช่โค้ดใน `src/admin/` ของเรา) หาด้วย role + ชื่อ (label อังกฤษของ dashboard) **ภายใน container ที่แคบที่สุดที่หาได้**
  (เช่น `getByRole("dialog")`, section/การ์ดที่มี heading ของมัน หรือ wrapper testid ของ widget เราที่อยู่ใกล้ที่สุด) — ข้อยกเว้น**ที่ 4** ของการหาด้วย testid ต่อจาก menuitem ของ `ActionMenu`, ปุ่มใน `action` และ searchbox ของ `DataTable`
- ขอบเขต: เฉพาะ e2e admin; element ใน `src/admin/` ของเรา (widget/route/component) ยังต้องมีและหาด้วย `data-testid` ตามเดิม; ไม่ใช้กับ storefront; ห้ามหาด้วยข้อความล้วนระดับทั้งหน้า (`page.getByText(...)`) โดยไม่มี container
- ผล: CLAUDE.md หัวข้อ Language และข้อห้ามข้อ 1 แก้ประโยคข้อยกเว้นเป็น 4 ข้อ (owner อนุมัติ 2026-11-23); label ของ dashboard เปลี่ยนเมื่อ bump `@medusajs/*` → e2e ล้มใน CI ของ PR ที่ bump และแก้ locator ใน PR นั้น
- ถ้า dashboard เวอร์ชันที่ bump ส่งต่อ/มี `data-testid` ให้ element นั้น → กลับไปใช้ testid

## ภาคผนวก 2026-12-22 — บันทึกข้อยกเว้นที่ใช้อยู่แล้ว: ปุ่มใน alertdialog ของ `usePrompt` (planner — ไม่เปลี่ยนการตัดสินใจ; owner รับรองถ้อยคำ CLAUDE.md 2026-12-22)
- บริบท: `usePrompt()` ของ `@medusajs/ui` (หลักการลำดับ 2 ของ ADR นี้) render `Prompt` (role `alertdialog`) จาก option `title`/`description`/`confirmText`/`cancelText`/`variant`/`verificationText`/`verificationInstruction`
  เท่านั้น — ไม่รับ `data-testid` ของ dialog หรือปุ่ม (ตรวจ `@medusajs/ui` `hooks/use-prompt/render-prompt` ใน `node_modules` 2026-12-22) จึงใส่ testid ไม่ได้โดยไม่ patch library
- สิ่งที่ทำจริงอยู่แล้ว: e2e admin หาปุ่มของ prompt ด้วย `page.getByRole("alertdialog").getByRole("button", { name: "<confirmText/cancelText ของ en>" })`
  (เช่น `apps/storefront/e2e/admin-form-discard-prompt.spec.ts` — "Continue editing"/"Leave") — container คือ alertdialog ซึ่งเปิดได้ทีละตัว
- การจัดประเภท: เข้าข่ายข้อยกเว้น**ที่ 4** (element ที่ library ของ Medusa render และ extension ใส่ testid ไม่ได้ → role + ชื่อภายใน container ที่แคบที่สุด) แม้ prompt ถูกเรียกจากโค้ดใน `src/admin/` ของเรา
  — ไม่ใช่ข้อยกเว้นข้อใหม่ (ถ้อยคำเดิมของข้อ 4 เขียนว่า "element ในหน้าของ `@medusajs/dashboard`" จึงไม่ครอบ `@medusajs/ui` ตรงตัว — ภาคผนวกนี้ขยายถ้อยคำให้ครอบ)
- ขอบเขต: เฉพาะปุ่มของ alertdialog ที่มาจาก `usePrompt`; ชื่อปุ่มมาจากข้อความ `en` ของ i18n (ADR-031, e2e ล็อก `lng=en`); prompt ที่เราสร้างเองเป็น component (ไม่ผ่าน `usePrompt`) ยังต้องมี testid
- ผล: CLAUDE.md ประโยคข้อยกเว้นข้อ 4 ควรระบุ `usePrompt` ด้วย — **owner อนุมัติแก้ CLAUDE.md 2026-12-22** (แก้แล้วทั้งสองที่ — หัวข้อ Language ใช้ถ้อยคำด้านล่างเต็ม, ข้อห้ามข้อ 1 ใช้รูปย่อแบบเดิมของข้อนั้นโดยไม่มีตัวอย่าง locator) — ถ้อยคำ (แทนวลีข้อยกเว้นข้อ 4 ทั้งในหัวข้อ Language และข้อห้ามข้อ 1):
  เดิม: "element ในหน้าของ `@medusajs/dashboard` ที่ extension ใส่ testid ไม่ได้ ที่หาด้วย role + ชื่อภายใน container ที่แคบที่สุด"
  ใหม่: "element ที่ `@medusajs/dashboard`/`@medusajs/ui` render เองซึ่ง extension ใส่ testid ไม่ได้ (หน้าของ dashboard, ปุ่มใน alertdialog ของ `usePrompt` — `getByRole("alertdialog").getByRole("button", { name })`) ที่หาด้วย role + ชื่อภายใน container ที่แคบที่สุด"
