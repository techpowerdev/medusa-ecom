# 09 Storefront ใช้ shadcn/ui (Radix) บน Tailwind v4 (SFUI)
Status: accepted (owner 2026-11-26: ADR-030 accepted, Q1 = ยอมรับ, Q2 = งด release ระหว่าง SFUI-2..6) — **ทำงานแบบ stack ได้** (owner อนุญาต 2026-11-26 เป็นข้อยกเว้นของกติกา
"ห้ามแตก branch จาก PR ที่ยังไม่ merge" เฉพาะชุด SFUI): SFUI-1a แตกจาก branch เอกสาร `docs/SFUI-shadcn-adr-spec`, task ถัดไปแตกต่อจาก branch ของ task ที่อยู่ใน Depends
(task ขนานแตกจาก SFUI-2 ตัวเดียวกัน; SFUI-6 แตกจาก branch ที่รวม 3a..5e แล้ว) โดยไม่ต้องรอ PR merge → เปิด PR ทั้งชุดพร้อมกันตอนท้าย (base = `develop`) แล้ว merge ตามลำดับในตาราง Tasks
· SFUI-1a..7 ☑ (#565–#581); รอบ 45 เก็บกวาด (SFUI-8, 9a–9e, 10) ดูหัวข้อ "ส่วนเก็บกวาดหลัง SFUI-7" (owner 2026-11-26 "เก็บต่อเลย");
รอบ 48 ฟอร์ม (SFUI-11a..13, ADR-032 accepted 2026-11-27) ☑ (#605–#610; เอกสาร #604) ดูหัวข้อ "ส่วนฟอร์ม (รอบ 48)";
รอบ 49 select เป็น Radix + ช่องตำบล/ที่อยู่ไทย (SFUI-15..18c, ADR-033 accepted 2026-11-28) ☑ (#614–#622) + SFUI-14 ☑ #612 ดูหัวข้อ "ส่วน select + ที่อยู่ไทย (รอบ 49)";
รอบ 50 ปุ่มขนาดเดียว/ซ่อนประเทศ/จังหวัดบังคับ/consistency (SFUI-19a..22, ADR-034 accepted 2026-11-28) ☑ (#625…#637) + SFUI-23 เก็บตกจาก qa ☑ #638 ดูหัวข้อ "ส่วน consistency + ที่อยู่ (รอบ 50)";
รอบ 51 เก็บตกทดสอบด้วยมือ (SFUI-24b ☑ #641; ชุด B SFUI-25a ☑ #651, SFUI-25b ☑ #649 — SFUI-24a/24c/24d อยู่ใน spec 01) ดูหัวข้อ "ส่วนเก็บตกทดสอบด้วยมือ (รอบ 51)";
รอบ 57 (**done** 2026-12-02 — ☑ ทั้ง 15 task) ฟอร์ม react-hook-form + zod (`zod/mini`) ตามคู่มือ shadcn + error ราย field จาก server (SFUI-26a..26o, ADR-043 accepted 2026-12-02; SFUI-26m ลด bundle = ADR-043 ภาคผนวก ก accepted owner 2026-12-02 — Q-R57-6 = ง) ดูหัวข้อ "ส่วนฟอร์ม react-hook-form + error ราย field (รอบ 57)"
Goal (owner's words, 2026-11-26): เปลี่ยน storefront (`apps/storefront`) จาก UI ของ Medusa เป็น shadcn/ui (Radix) — แทนทั้ง 4 ชั้น (shim `common/components/ui`,
`@medusajs/ui-preset` + `thai-ui-preset.js` + class `txt-*`/`h*-webs`, `@medusajs/icons` → `lucide-react`, `@headlessui/react` → Radix ผ่าน shadcn) และถอด `tailwindcss-radix`;
อัป Tailwind v3 → v4 ก่อนแล้วใช้ shadcn CLI รุ่นล่าสุด; ยอมให้หน้าตาเปลี่ยนเป็นสไตล์ shadcn แต่ยังใช้สี brand ตาม ADR-008
Out of scope: admin (`apps/backend/src/admin` — ADR-018), เปลี่ยนพฤติกรรม/flow/ข้อความไทย/route ของร้าน, dark mode, i18n (ADR-014), icon SVG ที่ starter เขียนเองใน
`src/modules/common/icons/*`, สไตล์ภายใน Stripe Elements (appearance API), หน้าใหม่, เปลี่ยน `data-testid`

การตัดสินใจและเวอร์ชัน dependency: ADR-030 (accepted 2026-11-26)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ชั้น commerce ของ storefront (route, data layer, JS SDK, cache, Stripe Elements) | Medusa Next.js Starter (ADR-002) | ใช้ตามเดิม — ไม่แตะ |
| design token + typography | `@medusajs/ui-preset` 2.22.1 — Tailwind **v3 เท่านั้น** (`peer tailwindcss ^3.4.3`) | **แทน** ด้วย token ของ shadcn ใน `@theme` (owner: อัป v4) — ชั้นเข้ากันได้ชั่วคราวระหว่างย้าย (กฎ 16) |
| component (Button, Input, Table ฯลฯ) | `@medusajs/ui` (ของ admin; starter ของเราใช้ shim ที่เขียนเองแทนอยู่แล้ว) | **แทน** shim ด้วย shadcn `button`, `input`, `label`, `badge`, `table`, `checkbox`, `radio-group` (`<select>` native คงเป็นของเราเอง — กฎ 4) |
| icon | `@medusajs/icons` | **แทน** ด้วย `lucide-react` (iconLibrary ของ shadcn) |
| overlay/select/disclosure | ไม่มี (starter ใช้ `@headlessui/react`) | **แทน** ด้วย shadcn `dialog`, `sheet`, `popover`, `select`, `collapsible` (Radix) |
| accordion/slider | ไม่มี (starter ใช้ `@radix-ui/react-accordion`/`-slider` ตรง) | shadcn `accordion`, `slider` (Radix เดิม ห่อแบบ shadcn) |
| plugin UI จาก medusajs.com/integrations | ไม่มีสำหรับ storefront | — |
| Text/Heading/Container ของ shim | shadcn ไม่มี component typography (ใช้ utility) | **ไม่สร้าง component ใหม่** — เขียนเป็น element ธรรมดา + utility ตามตาราง map (กฎ 20) |

## Data model (only new/changed)
none

## Workflows (name, steps, compensation)
none

## API routes (store / admin), auth, request/response shape
none

## Admin UI (widgets/pages) and Storefront pages
- Admin: none
- Storefront: ไม่มีหน้าใหม่; ทุกหน้าเปลี่ยนชั้นแสดงผล ไฟล์ใหม่: `apps/storefront/components.json`, `src/components/ui/*.tsx` (จาก CLI), `src/lib/utils.ts`,
  `src/styles/legacy-medusa.css` (ชั่วคราว SFUI-1a → ลบ SFUI-6); ไฟล์ที่ลบ: `tailwind.config.js`, `src/styles/thai-ui-preset.js`, `src/styles/ui-preset-font.test.ts`,
  `src/styles/tailwind-config.test.ts` (SFUI-1a), `src/modules/common/components/{ui,radio}/`, `src/modules/common/components/modal/` (SFUI-3a), `legacy-medusa.css` (SFUI-6)

## Business rules (numbered, testable)
1. Tailwind 4.3.5 แบบ CSS-first: ไม่มี `tailwind.config.*`; `postcss.config.*` มี plugin `@tailwindcss/postcss` ตัวเดียว; `globals.css` ขึ้นต้นด้วย `@import "tailwindcss"`
   ค่า theme เดิม (brand, grey, breakpoints `2xsmall`/`xsmall`/`small`/`medium`/`large`/`xlarge`/`2xlarge`, `borderRadius` `soft`/`base`/`rounded`/`large`/`circle`, `max-w-8xl`,
   `text-3xl` = 2rem, keyframes/animation `ring`, `fade-in-right`, `fade-in-top`, `fade-out-top`, `accordion-*`, `enter`, `leave`, `slide-in`) ย้ายเป็น `@theme` ชื่อ class เดิมใช้ได้
   (`accordion-*` ของ v3 และ token `--chart-*`/`--sidebar-*` ที่ shadcn init สร้างถูกลบใน SFUI-6 เพราะไม่มีผู้ใช้ — `Accordion` ของ shadcn ใช้ `animate-accordion-down/up` ของ `tw-animate-css`);
   class เดิมใน `globals.css` ที่ถูก `@apply` (`text-xsmall-regular` … `text-3xl-semi`) เป็น `@utility` (ลบใน SFUI-10 — กฎ 24)
2. `components.json` ตาม ADR-030 ข้อ 2 (style `new-york`, ติดตั้งด้วย `pnpm dlx shadcn@4.23.1 init -b radix`, `tailwind.config: ""`, `baseColor: "neutral"`, `iconLibrary: "lucide"`,
   aliases `@/components`, `@/components/ui`, `@/lib/utils`, `@/lib`, `@/hooks`); `tsconfig.json` มี `"@/*": ["*"]`; `src/lib/utils.ts` export `cn` ที่สร้างด้วย `createCn` จาก `cn/config` โดย extend classGroups `font-size` ด้วย utility ขนาดฟอนต์ `text-*` ของ `globals.css` (`FONT_SIZE_UTILITIES`) — กัน tailwind-merge ตัด `text-xl-semi` ฯลฯ เมื่อคู่กับ `text-ui-fg-*` (ตัดสิน 2026-11-26 ระหว่าง SFUI-2) — ใช้กับโค้ดนอก `src/components/ui/` (**จนถึง SFUI-10** — หลังจากนั้น `src/lib/utils.ts` = `export { cn } from "cn"` ตาม ADR-030 ข้อ 3; กฎ 24);
   **component ใน `src/components/ui/*` ใช้ `cn` ตามผล CLI (`import { cn } from "cn"` — SFUI-7, owner 2026-11-26)** ซึ่งไม่รู้จัก utility ขนาดฟอนต์ของเรา (ถือเป็นสีตัวอักษร: ตัด `text-<สี>` ของ primitive
   หรือถูกตัดเมื่อคู่กับ `text-<สี>`) และ package `cn` 0.5.2 ไม่มี config ระดับ global (config ทำได้แค่ `createCn` ของ `cn/config` ที่ได้ฟังก์ชันใหม่ หรือ `cn build`/`withCn` ที่สร้างตาราง
   ให้ `cn/engine` — `import { cn } from "cn"` ใช้ตารางค่าเริ่มต้นเสมอ) → **className/argument ที่ส่งเข้า component ของ `@/components/**` ห้ามมี `text-{xsmall,small,base,large,xl,2xl,3xl}-{regular,semi}`**
   ใช้ utility มาตรฐานที่ได้ค่าเท่ากัน (ตาม `@apply` ใน `globals.css`): `xsmall-*` → `text-[10px] leading-4`, `small-*` → `text-xs leading-5`, `base-*` → `text-sm leading-6`, `large-*` → `text-base leading-6`,
   `xl-*` → `text-2xl leading-[36px]`, `2xl-*` → `text-[30px] leading-[48px]`, `3xl-*` → `text-[32px] leading-[44px]` + `font-normal` (`-regular`) / `font-semibold` (`-semi`) — AC-19
3. component ของ shadcn เพิ่มด้วย `pnpm dlx shadcn@4.23.1 add <name>` ลง `src/components/ui/` เท่านั้น และเฉพาะตัวที่ task ระบุ (ตาราง Tasks); add ตัวที่มีอยู่แล้วซ้ำใช้ `--overwrite`;
   **ห้ามแก้ไฟล์ใน `src/components/ui/`** — ต้องตรงกับผลของ CLI ตามตัวอักษร (SFUI-7, owner 2026-11-26): ตรวจกับ CLI จริงในเครื่อง (ต้องใช้เน็ต) ด้วย
   `pnpm dlx shadcn@4.23.1 add <name> --dry-run --diff` ทีละตัวครบทุกไฟล์ใน `ui/` ต้องได้ "No changes." ทุกตัว (ไม่เขียนไฟล์; ใส่หลายตัวในคำสั่งเดียว CLI แสดง diff แค่ 5 ไฟล์แรก);
   hash ของแต่ละไฟล์อยู่ใน `e2e/support/shadcn-ui.json` (test offline ของ AC-19) — add/`--overwrite` แล้วอัปเดตด้วย `shasum -a 256 src/components/ui/<name>.tsx`
   (test พิมพ์ hash จริงเมื่อไม่ตรง) และห้ามรับการแก้ `package.json`/lockfile/`globals.css` ที่ CLI เสนอ (ADR-030 ข้อ 3, 7); ปรับด้วย className/props ที่ primitive รับ หรือ **wrapper** `src/components/<name>.tsx` (ชื่อไฟล์และชื่อ export เดียวกับใน `ui/`
   เปลี่ยนแค่ path import) ที่ประกอบจาก export ของ `ui/*` ก่อน — ถ้า `ui/*` ไม่เปิด prop ที่ต้องใช้ ประกอบจาก primitive ของ `radix-ui` ด้วย class เดียวกับไฟล์ใน `ui/` พร้อม test เทียบ DOM
   กับของ CLI (`src/components/wrappers.test.tsx`); wrapper ปัจจุบัน: `button` (`isLoading` — กฎ 20), `sheet` (`SheetContent` + `overlayProps`; ไม่มีปุ่มปิดในตัว — ผู้เรียกใส่ `SheetClose` เอง), `slider` (`thumbLabels`),
   `radio-group` (`RadioGroupItem` render `children`); ผู้เรียกที่ไม่ใช้ความสามารถเพิ่มใช้ `@/components/ui/*` ตรง; ปุ่มปิดในตัวของ `DialogContent`/`SheetContent`/`DialogFooter` จาก CLI
   มีข้อความ "Close" → ใช้จาก `ui/` ต้องส่ง `showCloseButton={false}` แล้วใส่ปุ่มปิดชื่อไทยเอง (`DialogClose`/`SheetClose`); wrapper ใช้ `cn` ของ `@/lib/utils` (ต่างจาก `ui/` ที่ใช้ package `cn`)
   แต่ utility ขนาดฟอนต์ของ `globals.css` ห้ามส่งเข้า wrapper เช่นเดียวกับ `ui/` (กฎ 2); test ของ component อยู่นอก `ui/` (AC-19);
   ห้ามสร้างไฟล์ใน `src/components/ui/` ที่ไม่มาจาก registry ของ shadcn; task 2–5 ห้ามแก้ `package.json`/`pnpm-lock.yaml`
   (component ต้องการ dependency ใหม่ → หยุดรายงาน planner)
4. map primitive (ADR-030 ข้อ 5): modal ที่อยู่ → `Dialog`; side menu → `Sheet side="left"`, search drawer → `Sheet side="top"`, mobile actions → `Sheet side="bottom"`;
   cart dropdown → `Popover` (คงการเปิดเมื่อ hover/เพิ่มสินค้า และปิดตามเดิม); `layout/country-select`, `checkout/address-select` → `Select`; `account-info` → `Collapsible`;
   ตัวเลือกจัดส่ง/ชำระเงิน → `RadioGroup` + `RadioGroupItem`; filter/sort ของ store → `RadioGroup`; accordion/slider → `Accordion`/`Slider` ของ shadcn;
   `<select>` native ทุกตัว (`common/native-select`, จำนวนสินค้า, ประเทศในฟอร์มที่อยู่, คืนสินค้า, group buy) คงเป็น `<select>` ของเราเอง (`common/components/native-select` จัด style ด้วย token + icon lucide) — **ไม่ใช้ `NativeSelect` ของ shadcn** เพราะ wrapper ตั้ง `w-fit` ตายตัวทำ CORE-4g ล้ม (ตัดสิน 2026-11-26 ระหว่าง SFUI-5a; ลบ `src/components/ui/native-select.tsx`) — `selectOption` ใช้ได้เหมือนเดิม
   ส่วนที่เดิมใช้ `static` / `Transition` ของ headless (ต้องคง DOM และพฤติกรรมเดิม):
   (a) `account-info/index.tsx` — `Disclosure.Panel static` 3 ตัว (L83/102/120): แผง `success-message`/`error-message` ไม่มีปุ่ม toggle → เป็น `<div>` ธรรมดา (คง class/transition เดิม);
       `edit-panel` → `Collapsible open={state}` + `CollapsibleContent forceMount` (render ตลอด ซ่อน/แสดงด้วย class เดิม) และคง `data-open={state}` ไว้ตรงๆ บน element ที่มี testid
       (core-22 ต้องเจอ `edit-panel` ที่ `data-open="false"`; `data-state` ของ Radix ไม่ใช้แทน)
   (b) `cart-dropdown/index.tsx` — `PopoverPanel static` ใน `Transition show={cartDropdownOpen}` (L151–165): ใช้ `Popover open={cartDropdownOpen}` (state เดิมของเรา, `modal={false}`)
       และ `onOpenChange` เรียก `close`/`open` เดิม; `PopoverAnchor` ครอบลิงก์ `nav-cart-link` (ไม่ห่อลิงก์ด้วยปุ่ม); `PopoverContent` มี testid `nav-cart-dropdown` และถูก mount เฉพาะตอนเปิด
       เหมือนเดิม (ไม่ใช้ `forceMount`); ชน `cart-dropdown` กับ CORE-97 (ROADMAP รอบ 43 — ลิงก์ไม่ซ้อนปุ่ม) ตัวที่ merge ทีหลัง sync
   (c) `mobile-actions.tsx` — แถบ `mobile-actions` (L80–92, `Transition appear` จาง 300ms เมื่อ `show`): คงเงื่อนไข `{show && …}` และแทน `Transition` ด้วย class `animate-in fade-in duration-300`
       ของ `tw-animate-css` บน `<div data-testid="mobile-actions">` (จบที่ `opacity: 1` — FS-19 กฎ 24b ไม่มี leave transition); **`Sheet side="bottom"` แทนเฉพาะ `Dialog` ของ `mobile-actions-modal`** (L183–245)
       ไม่ใช่แถบ `mobile-actions`
5. `radix-ui`/`@radix-ui/*` ถูก import ได้เฉพาะใน `src/components/**` (`ui/` ของ CLI + wrapper ตามกฎ 3 — SFUI-7) — `src/modules/**`, `src/app/**`, `src/lib/**` import component จาก `@/components/ui/*` หรือ wrapper `@/components/*`
6. icon มาจาก `lucide-react` เท่านั้น (ขนาดด้วย `size-*`): `ArrowUpRightMini`→`ArrowUpRight`, `ArrowRightMini`→`ArrowRight`, `ChevronDownMini`→`ChevronDown`,
   `ChevronUpDown`→`ChevronsUpDown`, `CheckCircleSolid`→`CircleCheck`, `XMark`/`XMarkMini`→`X`, `MagnifyingGlass`→`Search`, `Plus`→`Plus`, `PencilSquare`→`SquarePen`,
   `Trash`→`Trash2`, `Spinner`/`Loader`→`LoaderCircle` + `animate-spin`, `ExclamationCircleSolid`→`CircleAlert`, `EllipseMiniSolid`→`Circle` (`fill-current size-2`),
   `CreditCard`→`CreditCard`, `Scan`→`QrCode`, `ArrowRightOnRectangle`→`LogOut`; ปุ่มที่มีแต่ icon ต้องมีชื่อที่เข้าถึงได้เป็นภาษาไทยไม่น้อยกว่าเดิม
7. token (ADR-030 ข้อ 7): `@theme` มี `--color-brand` และ `--color-brand-50..900` ค่า hex เดิม (`DEFAULT #525252`, 50 `#FAFAFA` … 900 `#171717`) และ `--color-grey-0..90` เดิม;
   `:root` มี `--primary: var(--color-brand-900)`, `--primary-foreground: var(--color-brand-50)`, `--ring: var(--color-brand-400)`; token อื่นตาม `neutral`; ไม่มี selector `.dark`; `@custom-variant dark (&:where([data-mode=dark] *))` เพื่อไม่ให้ `dark:` ของ component shadcn ทำงานตาม `prefers-color-scheme` (ตัดสิน 2026-11-26 ระหว่าง SFUI-2);
   โค้ดใหม่ไม่ใช้สี hex แบบ arbitrary (`[#…]`) ใน `className`
8. ฟอนต์: `--font-sans` ขึ้นต้นด้วย `var(--font-noto-sans-thai)`; `body` ใช้ `font-sans`; `src/app/layout.tsx` ยังโหลด `Noto_Sans_Thai` (`variable: "--font-noto-sans-thai"`) — แทนกฎ 14 ของ spec 01 (CORE-8)
9. `data-testid` ทุกค่าใน baseline (`e2e/support/sfui-baseline.json`, SFUI-1a) ต้องยังอยู่ใน `src/` และอยู่บน element ที่ e2e ใช้งานจริง:
   `DialogContent`/`SheetContent` (แทน `Dialog.Panel`), `SelectTrigger`/`SelectItem` (แทน `ListboxButton`/`ListboxOption`), `PopoverContent`/`PopoverTrigger`,
   `CollapsibleContent` (`forceMount` ตามกฎ 4a), `RadioGroupItem` (ปุ่ม `role="radio"`), `Checkbox` root (ปุ่ม `role="checkbox"` — `toBeChecked` ใช้ได้); ใช้ `asChild` → testid อยู่ที่ลูก; attribute อื่นที่ e2e อ่านอยู่บน element เดียวกันตามเดิม
   (`data-option-id`, `data-provider`, `data-open="true|false"` ของ `edit-panel`, `data-state` ของแถวโปรแกรม affiliate)
10. ข้อความไทยทุกข้อความใน baseline ต้องยังอยู่ (ไม่สนช่องว่าง/การตัดบรรทัด); ข้อความใหม่ (title/description ของ overlay, `sr-only`) เป็นภาษาไทย; ESLint rule ข้อความไทยของ CORE-4 ผ่าน
11. overlay ทุกตัว (`DialogContent`, `SheetContent`) มี `DialogTitle`/`SheetTitle` และ `DialogDescription`/`SheetDescription` (ซ่อนด้วย `sr-only` ได้) — ไม่มี console error/warning
    ของ Radix ที่มีคำว่า `DialogTitle` หรือ `aria-describedby`; `Escape` ปิด; focus กลับไปที่ปุ่มที่เปิด; `Tab` วนอยู่ใน overlay; ปุ่มปิดคง testid เดิม (`close-modal-button` ฯลฯ — ใช้
    `showCloseButton={false}` + `DialogClose`/`SheetClose` ของเราเมื่อ component ของ CLI มีปุ่มปิดในตัว)
12. `Select`: เปิดด้วย `Enter`/`Space`/`ArrowDown` บน trigger, เลือกด้วยลูกศร + `Enter`, `Escape` ปิดโดยไม่เปลี่ยนค่า; `RadioGroup`: ลูกศรเปลี่ยนตัวเลือก
13. ฟอร์ม server action ส่ง `FormData` ชื่อ/ค่าเดิม: `Input`/`native-select` เป็น element native; `Checkbox`/`RadioGroup` ที่อยู่ใน `<form>` ต้องมี `name` เดิม (Radix สร้าง input ซ่อนให้)
14. ลิงก์ที่หน้าตาเป็นปุ่มใช้ `cn(buttonVariants({...}), className)` บนลิงก์ (หรือ `<Button asChild>` ครอบลิงก์) — ห้าม `<Button>` เป็นลูกของ `LocalizedClientLink` (spec 01 กฎ 146b, AC-187)
15. pattern ต้องห้าม (หลัง task เจ้าของไฟล์ merge): import `@medusajs/icons`, `@medusajs/ui-preset`, `@headlessui/react`, `@radix-ui/react-*`, `tailwindcss-radix`, `clsx`,
    `@modules/common/components/ui`, `@modules/common/components/radio`, `@modules/common/components/modal` (รวม `vi.mock("…")` ใน test); class `txt-*`, `h[1-3]-(webs|core|docs)`,
    `(text|bg|border|ring|divide|fill|stroke|placeholder|outline|accent)-ui-*`, `var(--fg-*)`/`var(--bg-*)`/`var(--border-*)` ดิบของ preset, `shadow-(borders|elevation|buttons|details)-*`, `radix-state-*` ในไฟล์ที่ไม่ใช่ test;
    บังคับทีละไฟล์ด้วยรายการ `PENDING` แยก key ตาม task (AC-6) — task ต้องลบ key ของตัวเองใน PR เดียวกัน
16. ชั้นเข้ากันได้ `src/styles/legacy-medusa.css` (SFUI-1a): `@utility` ของ `txt-*`/`h*-webs` และ `@theme` ของ `--color-ui-*`/`--shadow-*` และตัวแปรดิบของ preset ใน `:root` (เช่น `--fg-interactive`, `--fg-muted` ที่ใช้ผ่าน `var(...)`) **เฉพาะชื่อที่ใช้จริงใน `src/`**; static test บังคับว่าทุก `var(--…)` ใน `src/` ที่ไม่ใช่ของ Tailwind/next/font/shadcn มีนิยาม
    ค่าคัดลอกจาก `@medusajs/ui-preset@2.22.1/dist/index.js` (light) font-family = `var(--font-sans)`; `@custom-variant radix-state-open/closed` (+ แบบ `group-`); ห้ามเพิ่มชื่อใหม่หลัง SFUI-1a;
    ลบทั้งไฟล์และ `@import` ใน SFUI-6; task 5a/5c ที่ย้าย `interactive-link`, `not-found`, `discount-code` ต้องแทน `var(--fg-*)` ด้วย token ของ shadcn
17. หน้าในรายการ AC-17 ที่ viewport 390×844 ไม่ล้นแนวนอน (`document.documentElement.scrollWidth <= window.innerWidth`)
18. admin ไม่ถูกแก้ (`git diff` ของ `apps/backend/**` ว่างในทุก task) และ e2e ที่เปิดหน้า admin (`/app`) ไม่ถูกแก้: `e2e/*admin*.spec.ts`, `e2e/support/admin.ts`,
    `e2e/core-55-return-receive.spec.ts`, `e2e/pay-10-refund-blocked-widget.spec.ts`, `e2e/payments-refund.spec.ts` (รายการนี้ = ไฟล์ใน `e2e/` ที่อ้าง `/app` ณ 2026-11-26)
19. e2e storefront ที่มีอยู่ผ่าน **โดยไม่แก้ locator/assertion** ยกเว้น: `e2e/ui-preset-font.spec.ts` (เขียนใหม่ใน SFUI-1a — AC-3) — assertion CSS ที่มีอยู่ต้องผ่านตามเดิม
    (`line-through` ของ `flash-original-price`/`product-price`/`s`, `opacity: 1` ของ `mobile-actions` และ error ใน `core-23c`, `[aria-checked="true"], [checked]` = 0 ใน `core-32`)
20. **(ท่อน `Button` `small|medium|large` → `sm|default|lg` + "`large` → `lg` + `h-12` คงความสูง 48px" แทนด้วยรอบ 50 — ADR-034, กฎ 59–61, 63a: ทุกปุ่ม size `default`/`icon` 36px รวมปุ่มจ่ายเงิน; มีผลเมื่อ SFUI-19a merge; ถ้อยคำเดิมคงไว้เป็นประวัติ)**
    ตาราง map ของ shim (SFUI-5x, 3x): `Text` → `<p className="text-sm">` (หรือ `<span>`/`<div>` ตาม `as`); `Heading` h1/h2/h3 → `<hN className="text-3xl|text-2xl|text-xl font-semibold">`;
    `Container` → `<div className="rounded-lg bg-card p-4">` (บน develop `.bg-white`/`.p-4` ของ shim อยู่หลัง `bg-*`/`p-*` ส่วนใหญ่ของผู้เรียกใน CSS v3 จึงชนะ → คง `bg-card p-4` แม้ผู้เรียกส่ง `bg-ui-bg-subtle`/`bg-gray-*`/`p-2` — ตรวจด้วยการ compile v3 ของ develop; ตัดสิน 2026-11-26 จาก review SFUI-5d); `Badge color` → shadcn `Badge` (`grey`→`secondary`, `red`→`destructive`, อื่น → `outline` + `bg-<สี>-100 text-<สี>-700`);
    `IconBadge` → `Badge variant="secondary"`; `IconButton` → `Button variant="ghost" size="icon"`; `Button` `primary|secondary|transparent` → `default|outline|ghost`,
    `small|medium|large` → `sm|default|lg` (`large` → `lg` + `h-12` คงความสูง 48px ของ develop — D-1 จาก qa: `lg` ของ shadcn สูง 40px ทำให้คลิก `submit-payment-button` หลังกรอกบัตรตกใน iframe ของ Stripe แล้วค้างที่ `step=payment`; shim ใส่ให้ เมื่อย้ายไปใช้ shadcn ตรงต้องใส่ `h-12` เอง — กฎ 19 ชนะกฎ 20); `buttonClassName(o, c)` → `cn(buttonVariants(o), c)`; `clx` → `cn`; `Label`/`Input`/`Table.*` → shadcn ชื่อเดียวกัน (`TableCell`/`TableHead` ของ shadcn มี `whitespace-nowrap` และ `TableHead` สูง `h-10` ซึ่ง `Table.Cell`/`.HeaderCell` เดิมไม่มี/สูง `h-12` → ผู้ใช้ใส่ `whitespace-normal` และหัวตาราง `h-12` เอง — review SFUI-5d/SFUI-6; shim ส่ง `px-4` ให้ `TableHead` และ `p-4` ให้ `TableCell` และ `Text` ค่าเริ่มต้น `text-sm leading-[1.4rem]` ที่ไม่ทับ `txt-*`/`h*-webs` ของผู้เรียก)
    (`Table.Header`→`TableHeader`, `.Body`→`TableBody`, `.Row`→`TableRow`, `.Head`/`.HeaderCell`→`TableHead`, `.Cell`→`TableCell`); `Button isLoading` → prop `isLoading` ที่เพิ่มใน
    `src/components/ui/button.tsx` (SFUI-2 — แสดง "กำลังดำเนินการ..." + disabled ตามเดิม; SFUI-7 ย้ายไป wrapper `src/components/button.tsx` — กฎ 3)
    หมายเหตุ (review SFUI-6): ค่าเริ่มต้นที่ระบุในวงเล็บข้างบน (`Text` = `text-sm leading-[1.4rem]` ที่ไม่ทับ `txt-*` ของผู้เรียก ฯลฯ) เป็นพฤติกรรมของ shim ฉบับ SFUI-2 ไม่ใช่ develop —
    บน develop shim ใช้ clsx โดยไม่ merge ค่าที่ render จึงขึ้นกับลำดับ CSS ของ v3 (เช่น `txt-medium` ของ `Text` ชนะ `txt-small`/`txt-compact-*` ของผู้เรียก) → ยึดค่าที่ render บน develop ตามกฎ 19;
    ปุ่มปิดของ `free-shipping-price-nudge` เปลี่ยนจากสี่เหลี่ยมมุมมน (`IconButton`) เป็นวงกลม `Button variant="ghost" size="icon"` — ยอมรับเป็นหน้าตา shadcn ตาม ADR-030
    `Checkbox` (shim native → shadcn, ใน `common/components/checkbox/index.tsx` ของ SFUI-5a; ผู้ใช้เดียวคือ `checkout/components/shipping-address/index.tsx:212` `name="same_as_billing"`):
    `<Checkbox id checked={checked} defaultChecked={checked} onClick={onChange} name={name} data-testid={dataTestId} />` ห่อด้วย `<span>` — **ไม่ใช้ `onCheckedChange`** เพราะ Radix ฟัง event `reset` ของ form แล้วเรียก `onCheckedChange` ด้วยค่าตอน mount ทำให้ติ๊กกลับเองหลัง action คืน error (qa #353 D-1; ตัดสิน 2026-11-26 ระหว่าง SFUI-5a); Enter ไม่ toggle ตาม WAI-ARIA (Space toggle); เอา `role`/`readOnly`/`aria-checked` ที่ใส่เองออก (Radix root เป็น
    `role="checkbox"` + `aria-checked` เองและ testid อยู่บน root จึง `toBeChecked` ใช้ได้); ใน `<form>` Radix สร้าง input ซ่อนที่ส่ง `same_as_billing=on` เมื่อติ๊ก
    และไม่ส่งเมื่อไม่ติ๊ก (`cart.ts:541` อ่าน `=== "on"` — `value` ต้องคงค่าเริ่มต้น `"on"`); `Label htmlFor` ชี้ id เดิม
    `RadioGroup` ใน `common/components/filter-radio-group/index.tsx` (SFUI-5a; sort/filter ของ store): `<RadioGroup value={value} onValueChange={handleChange} data-testid={dataTestId}>`
    + `RadioGroupItem value id className="sr-only"` (ไม่ใช้ `hidden` — `display:none` ทำให้ label คลิกไม่ถึง) + `Label htmlFor` ที่คง `data-testid="radio-label"` และ `data-active` เดิม;
    `EllipseMiniSolid` → `Circle` ตามกฎ 6
21. map class (SFUI-5x, 3x): `txt-*xsmall*`→`text-xs`, `txt-*small*`→`text-sm`, `txt-*medium*`→`text-sm leading-[1.4rem]` (คง line-height 22.4px เดิม — core-38), `txt-*large*`→`text-base`, `txt-*xlarge*`→`text-lg`, `-plus`→`+ font-medium`, `compact`→`+ leading-5`;
    `h1-webs`→`text-6xl font-medium`, `h2-webs`→`text-5xl font-medium`, `h3-webs`→`text-4xl font-medium`; `text-ui-fg-base`→`text-foreground`, `text-ui-fg-subtle`/`-muted`→`text-muted-foreground`,
    `text-ui-fg-disabled`→`text-muted-foreground/60`, `text-ui-fg-interactive`→`text-primary underline-offset-4`, `text-ui-fg-error`→`text-destructive`, `text-ui-fg-on-color`/`-on-inverted`→`text-primary-foreground`,
    `bg-ui-bg-base`/`-field`→`bg-background`, `bg-ui-bg-subtle`/`-component`→`bg-muted`, `bg-ui-bg-interactive`→`bg-primary`, `bg-ui-bg-disabled`→`bg-muted opacity-50`,
    `border-ui-border-base`/`-strong`→`border-border`/`border-input`, `shadow-borders-*`→`border border-input` (+ `ring-[3px] ring-ring/50` แบบ focus), `shadow-elevation-*`→`shadow-sm`/`shadow-md`,
    `ui-tag-<สี>-*`→`<สี>-100`/`<สี>-700`; ชื่อที่ไม่อยู่ในตาราง → token ของ shadcn ที่ใกล้ที่สุด (บันทึกใน PR); **กฎ 19 ชนะกฎ 20/21**: ถ้าการ map ทำให้ e2e เดิมล้ม (ขนาด/ตำแหน่ง/ระยะ) ให้คงค่าเดิมด้วย utility ของ Tailwind แทน เช่น `TableHead` ของ cart/order/skeleton คง `px-4` และ `TableCell` คง `p-4` (shim ส่งให้แล้วตั้งแต่ SFUI-2; เมื่อย้ายไปใช้ shadcn ตรงต้องใส่เอง — core-42/47) (ตัดสิน 2026-11-26 จาก triage)
    `<Heading>`/h1–h3 ของ shim ที่ผู้เรียกส่ง `text-*-regular`/`text-*-semi` ของ `globals.css` มาด้วย → ใช้**ค่าที่ชนะบน develop**: ใน v3 class เหล่านั้นอยู่ใน `@layer components`
    จึงแพ้ utility ของ shim (`text-3xl`/`text-2xl`/`text-xl` + `font-semibold`) ทุก property ที่ชน; property ที่ utility ไม่ตั้ง (เช่น line-height ของ `text-3xl` = 2rem ไม่มี line-height) มาจาก `text-*-regular/semi`
    — h2 = `text-2xl font-semibold` (24px/32px/600), h1 + `text-3xl-regular` = 32px/44px/600 (ไม่พึ่ง `@utility text-*-regular` ของ v4 ที่ตั้ง `font-normal` ด้วย) (ตัดสิน 2026-11-26 จาก review SFUI-5b/5c)

## Acceptance criteria (Given/When/Then, numbered AC-1..n)
- AC-1 (SFUI-1a, 1b, 6; กฎ 1–3) static `e2e/sfui-deps.unit.spec.ts`: Given `apps/storefront/package.json` Then เวอร์ชันตรงตาราง ADR-030 ข้อ 10 แบบ exact ตามขั้น
  (หลัง 1a: `tailwindcss`/`@tailwindcss/postcss` 4.3.5 และไม่มี `@medusajs/ui-preset`, `tailwindcss-radix`, `autoprefixer`; หลัง 1b: + `tw-animate-css`, `radix-ui`, `class-variance-authority`, `cn`, `lucide-react`;
  หลัง 6: ไม่มี `@medusajs/icons`, `@headlessui/react`, `@radix-ui/react-*`, `clsx`); ไม่มีไฟล์ `tailwind.config.*`; postcss config มี plugin เดียว `@tailwindcss/postcss`;
  และ `pnpm --filter storefront build`, `typecheck`, `lint`, `test:unit` ผ่าน
- AC-2 (SFUI-1a, กฎ 16) static `e2e/sfui-legacy-css.unit.spec.ts`: Given ทุกไฟล์ `src/**/*.{ts,tsx}` ที่ไม่ใช่ test When ดึง class ตาม pattern ของกฎ 15 Then ทุกชื่อมีนิยามใน `legacy-medusa.css`
  (`@utility <ชื่อ>` หรือ `--color-<token>`/`--shadow-<token>`) — ไม่มี class ของ preset ที่ไม่มีสไตล์เงียบๆ; และ `legacy-medusa.css` ไม่มีชื่อที่ไม่ถูกใช้
- AC-3 (SFUI-1a, กฎ 8 — แทน spec 01 AC-24/AC-25 และส่วนฟอนต์ของ AC-9) unit: `globals.css` มี `--font-sans:` ที่ค่าตัวแรกคือ `var(--font-noto-sans-thai)`; e2e `ui-preset-font.spec.ts` (เขียนใหม่):
  Given หน้าแรก When อ่าน `getComputedStyle(el).fontFamily` ของ `body`, `h1`, `h2`, `p`, `button`, `input` และทุก element ที่มี class `txt-*`/`*-webs` (ถ้ายังมี) Then ทุกค่ามี `Noto Sans Thai`
  และอยู่ก่อน `Inter` (ถ้ามี); `expect(samples.length).toBeGreaterThan(0)`
- AC-4 (SFUI-1a/1b/2, กฎ 7 — แทนส่วน brand ของ spec 01 AC-9) unit อ่าน `globals.css`: มี `--color-brand` และ `--color-brand-50..900` ค่า hex เดิมทุกตัว; (1b) `--primary: var(--color-brand-900)`,
  `--primary-foreground: var(--color-brand-50)`, `--ring: var(--color-brand-400)`, ไม่มี `.dark`; (2) e2e: Given PDP When อ่านสีพื้นของ `add-product-button` Then เป็น `rgb(23, 23, 23)`
  (= brand-900 `#171717` ผ่าน `--primary`)
- AC-5 (SFUI-1a, กฎ 9–10) static `e2e/sfui-baseline.unit.spec.ts` + `e2e/support/sfui-baseline.json` (สร้างจาก `origin/develop` ก่อนแก้ใดๆ ใน SFUI-1a): `testids` = ทุกค่าสตริงที่ตามหลัง `data-testid=` / `"data-testid":`
  (รวมรูป `={"…"}` และ template literal เก็บตามตัวอักษร) ใน `src/**` (ไม่ใช่ test), `thai` = ทุกช่วงข้อความที่มีอักษรไทย `/[฀-๿]/` ระหว่างเครื่องหมายคำพูด/`>`…`<`;
  Then ทุกค่ายังพบใน `src/**` (เทียบหลังลบช่องว่างทั้งหมด) — แก้ baseline ได้เฉพาะเมื่อ spec นี้ระบุ; ข้อยกเว้น (เก็บเป็นรายการใน test ไม่แก้ไฟล์ baseline):
  `radio-button` — ค่า default ของ `common/components/radio` (`MedusaRadio`): บน develop render ใน checkout (address-select, payment-container, shipping) แต่หายจาก DOM ตั้งแต่ SFUI-3d/3e ที่เปลี่ยนเป็น
  `RadioGroupItem` + วงกลม `OptionDot` (testid ของตัวเลือกอยู่บนปุ่ม `role="radio"` — ADR-030 ข้อ 11) และ AC-16 สั่งลบไฟล์; ไม่มีไฟล์ใน `e2e/` (รวม `support/`) อ้าง (SFUI-6);
  `flash-card-sold-out` — ป้ายสิทธิ์แฟลชหมดบนการ์ดสินค้า (`CardFlashView`) ถูกเอาออกตาม spec 03 กฎข้อ 56 (FS-N4, owner 2026-12-25); ไม่มีไฟล์ใน `e2e/` (รวม `support/`) อ้าง
  (ข้อความ "สิทธิ์ราคาพิเศษหมดแล้ว" ยังอยู่ใน `src/` ผ่าน `FLASH_CARD_SOLD_OUT_TEXT` ของ PDP/ป้ายระดับแคมเปญ — ไม่ใช่ข้อยกเว้นของ `thai`)
- AC-6 (ทุก task, กฎ 15) static `e2e/sfui-legacy.unit.spec.ts` มี `PENDING: Record<"SFUI-2"|"SFUI-3a"|…|"SFUI-6", string[]>` (สร้างใน SFUI-1a ตามตารางเจ้าของไฟล์):
  (a) ไฟล์ที่มี pattern ต้องห้ามทุกไฟล์อยู่ใน `PENDING` ของ key ใด key หนึ่ง; (b) ทุกไฟล์ใน `PENDING` ยังมีและยังมี pattern (บังคับให้ลบออกเมื่อย้ายเสร็จ)
  — ข้อ (b) ทำให้ **SFUI-2 ต้องปรับ `PENDING` ของ shim ด้วย**: SFUI-1a ใส่ `common/components/ui/index.tsx` ไว้ใต้ key `SFUI-2` (มี `clsx` + `txt-medium`);
  SFUI-2 ส่งต่อไป shadcn แล้ว pattern ในไฟล์นี้หาย → ลบ key `SFUI-2` ออก (การลบไฟล์ shim ใน SFUI-6 ยังถูกบังคับผ่านไฟล์ผู้ใช้ที่ import `@modules/common/components/ui` ซึ่งอยู่ใต้ key ของ 3x/4/5x
  และ AC-16); หลัง SFUI-6 ไฟล์นี้เหลือเฉพาะการตรวจ (a) กับรายการว่าง
  — reviewer ตรวจ (ไม่ใช่ static): task ที่จะ merge ลบ key ของตัวเองออกจาก `PENDING` ครบ และไม่ลบ key ของ task อื่น
- AC-7 (SFUI-1b, กฎ 2) static: `components.json` มีค่าตามกฎ 2 ทุก field; `tsconfig.json` มี `@/*`; `src/lib/utils.ts` export `cn` (สร้างด้วย `createCn` ตามกฎ 2 และทุก utility ขนาดฟอนต์ใน `globals.css` อยู่ใน `FONT_SIZE_UTILITIES` — **SFUI-10 แทนข้อนี้ด้วย AC-24 ข้อ (c)**); `vitest.config.mts` มี alias `"@"` → `src` และ `include` ครอบ `src/**/*.test.ts` + `src/**/*.test.tsx`;
  unit `src/lib/utils.test.ts` ที่ `import { cn } from "@/lib/utils"` (ผ่าน alias ไม่ใช่ path สัมพัทธ์) ผ่าน: `cn("px-2", "px-4") === "px-4"`
- AC-8 (SFUI-2, กฎ 3, 14, 20) unit (jsdom) `src/components/ui/button.test.tsx` (SFUI-7 ย้ายเป็น `src/components/button.test.tsx` ทดสอบ wrapper `src/components/button.tsx`) — ต้อง**ถูกรันจริง** (ปรากฏในผล `pnpm --filter storefront test:unit` ของ PR; include `*.test.tsx` จาก SFUI-1b) — ของ `src/components/button.tsx` (SFUI-2–6 อยู่ใน `src/components/ui/button.tsx`): `isLoading` → ปุ่ม disabled และข้อความมีอักษรไทย; `buttonVariants({ variant: "outline", size: "sm" })` คืน string;
  shim `Button`/`Badge`/`Label`/`Input`/`Table`/`IconButton`/`buttonClassName`/`clx` ส่งต่อไป shadcn (`Button` ที่ render มี `data-slot="button"`); e2e AC-4 ข้อ (2);
  `e2e/core-90-link-button.unit.spec.ts` (AC-187) ผ่าน
- AC-9 (SFUI-3a, กฎ 4, 9, 11) e2e ใหม่ `e2e/sfui-3a-dialog.spec.ts` (ลูกค้าที่ login): Given `/<cc>/account/addresses` When กด `add-address-button` Then `getByRole("dialog")` มีชื่อที่เข้าถึงได้และเป็นภาษาไทย
  (`expectThai`), `Tab` 20 ครั้งแล้ว focus ยังอยู่ใน dialog, `Escape` ปิดและ focus กลับ `add-address-button`; เหมือนกันกับปุ่มแก้ไขที่อยู่ (testid เดิมของ `edit-address-modal`);
  ระหว่าง test ไม่มี console message ที่มี `DialogTitle` หรือ `aria-describedby`; e2e `core-23c-account-forms`, `core-22-account-fixes`, `thai-ui-account` ผ่านโดยไม่แก้
- AC-10 (SFUI-3b, กฎ 4, 4c, 11) e2e ใหม่ `e2e/sfui-3b-sheet.spec.ts`: side menu (`nav-menu-button`), search drawer (ปุ่มค้นหาใน nav), และ Sheet ตัวเลือกสินค้าบนมือถือ
  `mobile-actions-modal` (เปิดด้วย `mobile-actions-button` บน PDP ที่ 390px — **ไม่ใช่**แถบ `mobile-actions` ซึ่งไม่ใช่ overlay และต้องยัง `opacity: 1` ตาม `flash-sale-fs19`) — แต่ละตัว `role="dialog"` มีชื่อภาษาไทย,
  `Escape` ปิด, focus กลับปุ่มเปิด, ไม่มี console message ตาม AC-9; e2e `core-19a-nav-cart-search`, `core-15b-search-drawer-error`, `core-70-unified-search`, `core-75-thai-substring-search`,
  `core-50-nav-narrow`, `thai-ui-shell`, `flash-sale-fs14`, `flash-sale-fs19` ผ่านโดยไม่แก้
- AC-11 (SFUI-3c, กฎ 4, 9, 12) e2e ใหม่ `e2e/sfui-3c-select.spec.ts`: Given checkout ที่ลูกค้ามีที่อยู่ ≥ 2 When focus `shipping-address-select` กด `ArrowDown` แล้ว `ArrowDown` + `Enter` Then ที่อยู่ที่สองถูกเลือก
  (ฟิลด์ที่อยู่ในฟอร์มเปลี่ยนตาม) และ `Escape` ระหว่างเปิดไม่เปลี่ยนค่า; Given หน้า account profile When กดแก้ไขเบอร์โทร Then `edit-panel` มี `data-open="true"` และแผงอื่น `"false"`;
  e2e `core-26-cart-dropdown-total`, `core-91-cart-dropdown-known`, `core-19a-nav-cart-search`, `core-22-account-fixes`, `core-23-profile-order`, `core-23b-account-progress`, `core-4j-checkout-discount-address`,
  `core-4g-checkout-polish`, `core-63-address-invisible` ผ่านโดยไม่แก้
- AC-12 (SFUI-3d, กฎ 4, 12–13) unit 5 ไฟล์ (`core-19f-continue-after-timeout`, `pay-16-payment-container`, `pay-16-payment-step-state`, `payment-session-lock-timeout`, `pay-14-stale-session`, `core-4i-b-ui-results` — ย้ายจาก AC-13) และ e2e ของหน้าจ่าย order (`order-pay`) ผ่านโดยไม่แก้
  ไม่ mock/import `@headlessui/react` และ assert พฤติกรรมเดิม (จำนวน/ชื่อ test ไม่ลด); e2e: Given ขั้น payment When focus ตัวเลือกบัตรแล้วกด `ArrowDown` Then PromptPay ถูกเลือก
  (`aria-checked="true"`); e2e `payments*.spec.ts`, `pay-*.spec.ts`, `core-52-checkout-guards`, `thai-ui-checkout` ผ่านโดยไม่แก้
- AC-13 (SFUI-3e, กฎ 4, 9) e2e `core-32-shipping-profile-filter` (`aria-checked`/`[checked]` = 0 ตอนเริ่ม, เลือกด้วย
  `delivery-option-radio` ที่มี `data-option-id`), `group-buy-*`, `ev-7c-digital-only-checkout`, `ev-7d-digital-only-totals` ผ่านโดยไม่แก้
- AC-14 (SFUI-4, กฎ 4–5) static: ไฟล์ของ task ไม่ import `@radix-ui/*`/`clsx` และ import `Accordion`/`Slider` จาก `@/components/ui/*`; e2e: Given `/<cc>/store` When กด `Enter` บนหัว filter Then เนื้อหา
  เปิด (`data-state="open"`) และ `ArrowRight` บน thumb ของช่วงราคาเปลี่ยนค่า; e2e ทุก spec ที่ grep พบ testid ของ filter/ช่วงราคา/แท็บ PDP (เช่น `core-store`) ผ่านโดยไม่แก้
- AC-15 (SFUI-5a–5e, กฎ 15, 19–21) static: key ของ task ไม่อยู่ใน `PENDING` (AC-6) และไฟล์ในขอบเขตไม่มี pattern ต้องห้าม; e2e ทุก spec ที่ grep พบ path/testid ของหน้าในขอบเขตผ่านโดยไม่แก้
- AC-16 (SFUI-6, กฎ 1, 15–16) static: `PENDING` ว่าง; ไม่มี `src/styles/legacy-medusa.css`, `src/modules/common/components/ui/`, `src/modules/common/components/radio/`;
  `globals.css` ไม่ `@import` legacy; dependency ตาม AC-1 ข้อหลัง 6; `CLAUDE.md` หัวข้อ Stack ระบุ Tailwind v4 + shadcn/ui (Radix); e2e storefront ทั้งชุดผ่านใน CI
- AC-17 (SFUI-1a สร้าง, ทุก task รัน, กฎ 17) e2e ใหม่ `e2e/sfui-mobile-390.spec.ts` (`viewport: { width: 390, height: 844 }`, ลูกค้าที่ login + cart มีสินค้า 1 ชิ้น):
  `/<cc>`, `/<cc>/store`, PDP, `/<cc>/cart`, `/<cc>/checkout?step=address`, `/<cc>/account`, `/<cc>/account/orders` — ทุกหน้า `scrollWidth <= innerWidth`
- AC-18 (ทุก task, กฎ 18) reviewer ตรวจ: `git diff origin/develop --stat -- apps/backend` และ diff ของไฟล์ e2e ที่เปิด `/app` ตามรายการในกฎ 18 ว่าง; e2e เหล่านั้นผ่านใน CI
- AC-19 (SFUI-7, กฎ 2, 3, 5, 10) static `e2e/sfui-7-ui-pristine.unit.spec.ts`: ไฟล์ใน `src/components/ui/` มีชุดชื่อและ sha256 ตรงกับ `e2e/support/shadcn-ui.json` (ผล `shadcn@4.23.1 add --overwrite`),
  ไม่มี `SFUI:`/import `@/lib/utils`/ไฟล์ test; `radix-ui` ถูก import เฉพาะใน `src/components/**`; className/argument ที่ส่งเข้า `@/components/**` (รวมค่าคงที่ในไฟล์เดียวกัน) ไม่มี utility ขนาดฟอนต์ของ `globals.css`;
  `DialogContent`/`SheetContent` จาก `ui/` มี `showCloseButton={false}` และ `DialogFooter` ไม่เปิดปุ่มปิด; unit `src/components/button.test.tsx` (ย้ายจาก `ui/` — AC-8) และ `src/components/wrappers.test.tsx`
  (wrapper ที่ไม่ใช้ความสามารถเพิ่มได้ DOM เท่ากับของ CLI, `overlayProps`/`thumbLabels`/`children` ถึง DOM); `pnpm dlx shadcn@4.23.1 add <name> --dry-run --diff` ทุกไฟล์ใน `ui/` ได้ "No changes." (บันทึกใน evidence);
  e2e ที่อ้างหน้าที่แตะผ่านโดยไม่แก้ (กฎ 19)

## Non-functional (concurrency, idempotency, scale, observability)
- กันกดซ้ำ: ปุ่มที่ย้ายไป shadcn คง `disabled`/single-flight เดิม (ไม่มี logic ใหม่)
- bundle: บันทึก First Load JS ของ `/[countryCode]` และ PDP จาก `next build` ก่อน (SFUI-1a) และหลัง (SFUI-6) ใน PR — ไม่ใช่ gate
- browser ขั้นต่ำตาม Tailwind v4 (Safari 16.4+, Chrome 111+, Firefox 128+) — Q1
- Vitest + jsdom ที่ render Radix `Select`/`Slider`: polyfill ใน test ไฟล์นั้น (ไม่ใส่ global setup ใหม่ถ้ามีผู้ใช้ที่เดียว)

## Test plan: unit / integration / e2e, mapped to AC numbers
| ชนิด | AC |
|---|---|
| static (`pnpm --filter storefront test:e2e:unit`, `e2e/*.unit.spec.ts`) | AC-1, AC-2, AC-5, AC-6, AC-7, static ของ AC-14/15/16, AC-19 |
| unit (Vitest) | AC-3 (CSS), AC-4 (CSS), AC-7 (`cn`), AC-8, AC-12, AC-13, AC-19 (wrapper) |
| integration | none (ไม่แตะ backend) |
| e2e storefront (Playwright) | AC-3, AC-4 (2), AC-9..AC-15, AC-17 + ชุดเดิมทั้งหมด (กฎ 19) |
qa เก็บ evidence ทุก task ที่มี UI (ทุก task ยกเว้น SFUI-1b) — screenshot ก่อน/หลังของหน้าที่ task แตะ ≤ 5 รูป; builder รัน e2e **ทุก** spec ที่อ้างหน้าที่ task แตะ (CLAUDE.md)

## Tasks (each = one PR, ≤ ~400 LOC, ordered, with dependencies)
เจ้าของไฟล์: **แต่ละไฟล์ถูกแก้โดย task เดียว** (ยกเว้น `globals.css`: 1a → 1b → 6 ตามลำดับ, shim: 2 → 6, `e2e/sfui-legacy.unit.spec.ts`: แต่ละ task ลบ key ตัวเอง)
— task ที่เป็นเจ้าของไฟล์ย้ายไฟล์นั้น**ครบทุกชั้น** (primitive + icon + class + import shim) ในครั้งเดียว · icon ไม่แยก task (ร่างเดิม SFUI-4 icons) เพื่อไม่ให้สอง task แตะไฟล์เดียวกัน ·
ไฟล์ที่มี pattern ต้องห้ามแต่ไม่ได้ระบุชื่อในตารางเป็นของ task 5x ตามโฟลเดอร์ · LOC ประมาณการ**ไม่นับ**ไฟล์ที่ generate: `pnpm-lock.yaml`, `src/components/ui/*` ที่ CLI สร้าง
(นับเฉพาะส่วนที่แก้เพิ่มด้วยมือ), `e2e/support/sfui-baseline.json`, และรายการ `PENDING` ที่สร้างจากสคริปต์ใน SFUI-1a

| Task | งาน — ไฟล์ที่เป็นเจ้าของ | shadcn add | AC | Depends | ∥ |
|---|---|---|---|---|---|
| SFUI-1a | Tailwind v4 + ชั้นเข้ากันได้: `package.json`/lockfile (กฎ 1, AC-1 ขั้น 1a), `postcss.config.js`, ลบ `tailwind.config.js`, `src/styles/globals.css` (`@import "tailwindcss"`, `@theme` ค่าเดิม, `@utility`, `--font-sans`), `src/styles/legacy-medusa.css` (ใหม่), ลบ `thai-ui-preset.js` + `ui-preset-font.test.ts` + `tailwind-config.test.ts` → `src/styles/theme-css.test.ts` (AC-3/4 ส่วน CSS), `src/app/layout.tsx` (comment), เขียนใหม่ `e2e/ui-preset-font.spec.ts`; ใหม่ `e2e/sfui-{deps,legacy-css,baseline,legacy}.unit.spec.ts`, `e2e/support/sfui-baseline.json`, `e2e/sfui-mobile-390.spec.ts`; utility ที่ v4 เปลี่ยนชื่อในไฟล์ใดก็ได้ (codemod `@tailwindcss/upgrade` — เฉพาะ rename ไม่แตะอย่างอื่น) | — | AC-1..AC-6, AC-17, AC-18 | branch เอกสาร `docs/SFUI-shadcn-adr-spec` (stack — owner อนุญาต 2026-11-26; PR เอกสาร merge ก่อน SFUI-1a) | — |
| SFUI-1b | `shadcn init -b radix`: `components.json`, `tsconfig.json` (`@/*`), `src/lib/utils.ts` + `src/lib/utils.test.ts`, `vitest.config.mts` (alias `"@": src`, include `src/**/*.test.tsx` เพิ่ม), `globals.css` (`@import "tw-animate-css"`, `:root` token neutral, `--primary`/`--primary-foreground`/`--ring` → brand, `@theme inline`), `package.json`/lockfile (dependency ขั้น 1b), เพิ่มข้อตรวจใน `theme-css.test.ts` | — | AC-4 (1b), AC-7 | SFUI-1a | — |
| SFUI-2 | primitive พื้นฐาน + shim ส่งต่อ: `src/components/ui/*` (CLI) + `button.tsx` เพิ่ม `isLoading` (กฎ 20), `src/modules/common/components/ui/index.tsx` (คง API เดิม, ส่งต่อ shadcn; `clx` = `cn`), unit `src/components/ui/button.test.tsx`, e2e ข้อ (2) ของ AC-4 ใน `e2e/sfui-2-brand.spec.ts` | `button input label badge table checkbox radio-group` (`native-select` ที่ add ไว้ถูกลบใน SFUI-5a — กฎ 4) | AC-4 (2), AC-8 | SFUI-1b | — |
| SFUI-3a | modal ที่อยู่ → `Dialog`: `common/components/modal/index.tsx` (ลบ; ผู้ใช้ 2 ที่ใช้ `Dialog` ตรง), `lib/context/modal-context.tsx` (ลบถ้าไม่มีผู้ใช้อื่น), `account/components/address-card/{edit-address-modal,add-address}.tsx`, e2e ใหม่ `sfui-3a-dialog.spec.ts` | `dialog` | AC-9 | SFUI-2 | ∥ 3b–5e |
| SFUI-3b | แผงเต็มจอ → `Sheet`: `layout/components/side-menu/index.tsx`, `layout/components/search/{drawer,index,hit}.tsx`, `products/components/product-actions/mobile-actions.tsx`, e2e ใหม่ `sfui-3b-sheet.spec.ts` | `sheet` | AC-10 | SFUI-2 | ∥ |
| SFUI-3c | listbox/popover/disclosure: `layout/components/cart-dropdown/index.tsx` → `Popover`, `layout/components/country-select/index.tsx` + `checkout/components/address-select/index.tsx` → `Select`, `account/components/account-info/index.tsx` → `Collapsible`, e2e ใหม่ `sfui-3c-select.spec.ts` | `popover select collapsible` | AC-11 | SFUI-2 | ∥ |
| SFUI-3d | ขั้นชำระเงิน → `RadioGroup`: `checkout/components/payment/index.tsx`, `checkout/components/payment-container/index.tsx`, `src/lib/constants.tsx` (icon), `order/components/order-pay/index.tsx` (ใช้ `PaymentContainer` ตัวเดียวกัน — ย้ายจาก 3e 2026-11-26), unit `src/{core-19f-continue-after-timeout,pay-16-payment-container,pay-16-payment-step-state,payment-session-lock-timeout,pay-14-stale-session,core-4i-b-ui-results}.test.ts`, e2e ใหม่ใน `sfui-3d-payment.spec.ts` | — | AC-12 | SFUI-2 | ∥ |
| SFUI-3e | ตัวเลือกจัดส่ง → `RadioGroup`: `checkout/components/shipping/index.tsx` (ถ้า unit `core-4i-b-ui-results` ส่วน shipping ต้องแก้ ให้แก้ต่อจาก 3d) | — | AC-13 | SFUI-3d | — |
| SFUI-4 | Radix เดิม → shadcn: `store/components/refinement-list/options-picker/index.tsx`, `store/components/store-refinements/{option-refinements,price-range,refinement-group}.tsx`, `products/components/product-tabs/accordion.tsx` (ลบ variant `radix-state-*`), e2e ใหม่ใน `sfui-4-store.spec.ts` | `accordion slider` | AC-14 | SFUI-2 | ∥ |
| SFUI-5a | ร่วม + layout: `src/modules/common/**` (ยกเว้น `ui/`, `modal/`, `radio/`), `src/modules/layout/**` (ยกเว้นไฟล์ของ 3b/3c), `src/modules/{skeletons,shipping,policies}/**`, `src/app/not-found.tsx`, `src/app/[countryCode]/(main)/**` ที่ไม่อยู่ใน 5b–5e (หน้าแรก, contact, terms, privacy, returns, shipping, verify-account, not-found, layout) | — | AC-15 | SFUI-2 | ∥ |
| SFUI-5b | catalog: `src/modules/{products,store,home,categories,collections,search}/**` (ยกเว้นไฟล์ของ 3b/4), `src/app/[countryCode]/(main)/{store,products,categories,collections,search}/**` | — | AC-15 | SFUI-2 | ∥ |
| SFUI-5c | checkout + cart: `src/modules/{checkout,cart,returns}/**` (ยกเว้นไฟล์ของ 3c/3d/3e), `src/app/[countryCode]/(checkout)/**`, `src/app/[countryCode]/(main)/cart/**` | — | AC-15 | SFUI-2 | ∥ |
| SFUI-5d | account + order: `src/modules/{account,order}/**` (ยกเว้นไฟล์ของ 3a/3c/3e), `src/app/[countryCode]/(main)/{account,order}/**` (ยกเว้น `account/@dashboard/vouchers/**` ของ 5e) | — | AC-15 | SFUI-2 | ∥ |
| SFUI-5e | ฟีเจอร์: `src/modules/{group-buy,affiliate,evoucher}/**`, `src/app/[countryCode]/(main)/{affiliate,g}/**`, `src/app/[countryCode]/(main)/account/@dashboard/vouchers/**` | — | AC-15 | SFUI-2 | ∥ |
| SFUI-6 | ปิดงาน: ลบ shim `common/components/ui/`, `common/components/radio/`, `legacy-medusa.css` + `@import`, dependency ขั้น 6 (`package.json`/lockfile), `e2e/sfui-legacy.unit.spec.ts` เหลือข้อ (a) รายการว่าง, `e2e/sfui-legacy-css.unit.spec.ts` (ลบ), `CLAUDE.md` หัวข้อ Stack (+ ข้อความ storefront ที่อ้าง preset ถ้ามี — owner อนุมัติใน review), บันทึก bundle ก่อน/หลัง | — | AC-1 (ขั้น 6), AC-16 | SFUI-1a..SFUI-5e ทั้งหมด | — |
| SFUI-7 | ไฟล์ใน `ui/` = ผล CLI ตรงตัว (owner 2026-11-26): `src/components/ui/*` (คืนเป็นผล `shadcn add --overwrite`), wrapper ใหม่ `src/components/{button,sheet,slider,radio-group}.tsx`, ย้าย `src/components/ui/button.test.tsx` → `src/components/button.test.tsx`, ใหม่ `src/components/wrappers.test.tsx`, `e2e/support/shadcn-ui.json`, `e2e/sfui-7-ui-pristine.unit.spec.ts`, แก้ `e2e/sfui-4-store.unit.spec.ts` (AC-14 ข้อ import Slider/`cn` ตามกฎใหม่), ผู้เรียก wrapper และจุดที่ส่ง utility ขนาดฟอนต์เข้า primitive (`account-info`, `address-select`, `country-select`, `search/drawer`, `shipping`), กฎ 2/3/5, ADR-030 ข้อ 3–4, `CLAUDE.md` หัวข้อ Stack | ทุกตัวใน `ui/` (`--overwrite`) | AC-19 | SFUI-6 | — |

ลำดับ: SFUI-1a → SFUI-1b → SFUI-2 → (SFUI-3a ∥ 3b ∥ 3c ∥ 3d ∥ SFUI-4 ∥ 5a ∥ 5b ∥ 5c ∥ 5d ∥ 5e; 3e หลัง 3d) → SFUI-6 → SFUI-7
- ไฟล์ร่วมของกลุ่มขนาน: `e2e/sfui-legacy.unit.spec.ts` (ต่างคนต่างลบ key ของตัวเอง — ตัวที่ merge ทีหลัง sync), `src/components/ui/*` (แต่ละ task เพิ่มคนละไฟล์ตามคอลัมน์ shadcn add)
- ประมาณ LOC: 1a ~400 (CSS ชั่วคราวคัดลอกค่า), 1b ~150, 2 ~250, 3a–3e/4 ~200–350 ต่อ task, 5a–5e ~250–380 ต่อ task (5c ใหญ่สุด: `addresses` ~45 จุด) — เกิน 450 ให้หยุดแตกตามโฟลเดอร์ย่อยแล้วแจ้ง planner
- ขนานพร้อมกันได้ตามเครื่อง — e2e storefront ทั้งชุดรันใน CI; ในเครื่องรันเฉพาะ spec ที่อ้างหน้าที่แตะ
- **stack (owner อนุญาต 2026-11-26)**: แต่ละ task แตก branch ต่อจาก branch ของ Depends ในเครื่องโดยไม่รอ merge (task ขนานแตกจาก `feat/SFUI-2-*` ตัวเดียวกัน; SFUI-6 แตกจาก
  branch ที่รวม 3a..5e) → เปิด PR ทั้งชุดพร้อมกันตอนท้าย (base = `develop`) → merge ตามลำดับข้างบน ทีละตัวตามกติกา merge ของ CLAUDE.md (sync `origin/develop` + CI เขียวก่อนแต่ละตัว)
- **งด release `develop → main`** ตั้งแต่ SFUI-2 merge จนถึง SFUI-6 merge ยกเว้น hotfix (owner 2026-11-26)

## ส่วนเก็บกวาดหลัง SFUI-7 (รอบ 45 — owner 2026-11-26 "เก็บต่อเลย")
Goal (owner's words): (1) เลิกใช้ utility ขนาดฟอนต์ของ Medusa starter (`text-{xsmall,small,base,large,xl,2xl,3xl}-{regular,semi}` 13 ตัวที่ `globals.css` นิยามด้วย `@utility`)
แทนด้วย utility มาตรฐานของ Tailwind ที่ได้ค่าเท่าเดิม แล้วลบนิยาม + `cn` ที่ extend (`FONT_SIZE_UTILITIES`/`createCn`); (2) แก้ rule floating label ใน `globals.css` ที่จับ `<label>` ทุกตัวที่ตามหลัง `<input>`
Out of scope: เปลี่ยนค่าที่ render ของ element ใดนอกจากรายการของกฎ 23 · utility อื่นใน `globals.css` (`content-container`, `contrast-btn`, `no-scrollbar`, `--text-3xl` ของ `@theme`) · `src/components/ui/*` (กฎ 3)
ADR: ไม่มีฉบับใหม่ — อยู่ในกรอบ ADR-030 (ข้อ 3 กำหนด `src/lib/utils.ts` = `export { cn } from "cn"` อยู่แล้ว; `createCn` เป็นทางเลี่ยงชั่วคราวของ SFUI-2 ที่หมดเหตุผลเมื่อไม่มี utility ขนาดฟอนต์ของเราเอง)
และการแก้ floating label เป็นการแก้บั๊ก (owner สั่ง) ไม่มีทางเลือกเชิงสถาปัตยกรรม

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| utility ขนาดฟอนต์ `text-*-regular/semi` | Medusa Next.js Starter (`globals.css` — เราย้ายเป็น `@utility` ใน SFUI-1a) | **เลิกใช้** → utility มาตรฐานของ Tailwind v4 (`text-*`, `leading-*`, `font-*`) |
| floating label ของช่องกรอก | Starter (`common/components/input` + rule `input ~ label` ใน `globals.css`) | **แก้** ให้ผูกเฉพาะ input ของ `common/components/input` |
| `cn` | shadcn (package `cn` ตาม ADR-030 ข้อ 3) | ใช้ตามเดิมไม่ extend |

Data model / Workflows / API routes: none · Admin UI: none · Storefront pages: ไม่มีหน้าใหม่ — PDP (และหน้าที่ระบุในกฎ 23c) หน้าตาเปลี่ยนตามกฎ 23

### Business rules (ต่อจากกฎ 21)
22. (SFUI-9a–9e) แทน token `text-{xsmall,small,base,large,xl,2xl,3xl}-{regular,semi}` **ทุกจุด**ในไฟล์ของ task (รวม comment, ค่า default ของ prop, ค่าคงที่, template literal) ด้วย utility มาตรฐาน
    ที่ให้ **ค่าที่ render ที่ปลาย develop** (commit ที่ branch แตกออกมา ก่อนแก้ใดๆ) ของ `font-size`, `line-height`, `font-weight` เท่าเดิมทั้งบน element นั้นและลูกที่สืบทอดค่า — กฎ 19 ชนะ:
    (a) ค่าเริ่มต้นตามตาราง map ของกฎ 2 (`xsmall-*` → `text-[10px] leading-4`, `small-*` → `text-xs leading-5`, `base-*` → `text-sm leading-6`, `large-*` → `text-base leading-6`, `xl-*` → `text-2xl leading-[36px]`,
        `2xl-*` → `text-[30px] leading-[48px]`, `3xl-*` → `text-[32px] leading-[44px]` + `font-normal`/`font-semibold`) ใช้ได้เฉพาะเมื่อ token ไม่ชนกับ class อื่น
    (b) token อยู่ใน `cn(...)`/`cn` ของ wrapper ร่วมกับ class ที่ตั้ง font-size/line-height/font-weight (รวมแบบมีเงื่อนไข) → ผลปัจจุบันมาจาก `cn` ที่ extend (token เป็นกลุ่ม font-size: font-size ที่มาทีหลังตัด token
        ทั้งก้อนรวม line-height/น้ำหนัก และ token ที่มาทีหลังตัด `text-<ขนาด>`/`leading-*` ก่อนหน้า) ซึ่งต่างจาก `cn` มาตรฐานหลังแทน → เขียน class ที่ให้ผลลัพธ์เท่าค่าที่ render เดิม**ทุกกิ่งของเงื่อนไข**
    (c) className เดียวกันมีสอง class ที่ตั้ง property เดียวกันโดยไม่มี variant (เช่น token + `font-medium`, token + `text-xs`) → ผลขึ้นกับลำดับใน CSS ที่ compile ไม่ใช่ลำดับใน className →
        คงเฉพาะ class ที่ชนะจริง (ห้ามเหลือสอง class ไม่มี variant ที่ตั้ง property เดียวกันในจุดที่แทน)
    (d) element ที่ property ถูกทับด้วย rule ที่ specificity สูงกว่า (floating label กฎ 23, `<hN>` ที่ผู้เรียกตั้งขนาดเอง) → แทนตาม (a)–(c) ของ class; ค่าที่ render ไม่เปลี่ยนเพราะ rule เดิมยังชนะ (กฎ 23 เป็นเจ้าของการเปลี่ยน)
    (e) ห้ามสร้าง `@utility`/component/ค่าคงที่ใหม่มาแทน token (เขียน utility ตรงทุกจุด); comment ที่อ้างชื่อ token เขียนใหม่เป็นค่า (เช่น "12px/20px/400")
    — builder บันทึกใน PR: ตารางจุดที่เข้า (b)/(c) พร้อมค่าที่วัดที่ปลาย develop และ class ที่เลือก
23. (SFUI-8) floating label: (a) rule `input:focus ~ label`, `input:not(:placeholder-shown) ~ label` และ `input:focus ~ label` (transition) ใน `globals.css` ต้องไม่จับ `<label>` อื่นนอกจาก label ลอยของ
    `src/modules/common/components/input/index.tsx` — วิธีที่แนะนำ: ลบสอง rule ออกจาก `globals.css` แล้วใส่ `peer` ให้ input (ผ่าน `className` ของ `Input` จาก `ui/` — กฎ 3) และ variant `peer-focus:`/`peer-not-placeholder-shown:`
    บน label; ถ้า variant ให้ค่าไม่เท่าเดิม ใช้ selector ใน `globals.css` ที่ผูก attribute เฉพาะ เช่น `label[data-floating-label]` ได้ (ห้ามผูกด้วย `data-slot="input"` เพราะ `Input` ของ shadcn ใช้ที่อื่นด้วย)
    (b) label ลอยทำงานเหมือนเดิมทุกค่า: ตอนว่างและไม่ focus = ตำแหน่ง/ขนาดเดิม (สืบทอด `text-sm leading-5`), ตอน focus หรือมีค่า = `font-size` 10px, `line-height` 16px, น้ำหนัก 400, เลื่อนขึ้น 12px
        (v4 ใช้ property `translate` — วัดค่าจริงที่ปลาย develop), ตอน focus = `left: 0px` + transition 300ms; ค่าที่เติมจากโค้ดลอยทันทีไม่มี transition (CORE-4e)
    (c) **เปลี่ยนหน้าตา (แก้บั๊กที่ owner สั่ง — มีมาตั้งแต่ starter)**: `<label>` ที่ไม่ใช่ floating label แต่เคยถูก rule เดิมจับ ได้ค่าตาม className ของตัวเอง (หรือที่สืบทอด) และไม่เลื่อน
        — อย่างน้อย `option-button` (`products/components/product-actions/option-select.tsx`) และ label ที่ครอบ `product-quantity-select` (`product-actions/index.tsx`) บน PDP:
        12px / 20px / 400 (`text-small-regular` → `text-xs leading-5 font-normal`) และ `translate` = `none` (เดิม 10px/16px และ -12px); builder หา `<label>` อื่นที่ตรง selector เดิมบนหน้าใน AC-17 + หน้า group buy
        + หน้าที่มี `Checkbox`/`RadioGroup` ใน `<form>` (Radix สร้าง `<input>` ซ่อนเป็นพี่น้อง) ด้วย `document.querySelectorAll("input:not(:placeholder-shown) ~ label")` ที่ปลาย develop แล้วระบุใน PR
        พร้อมค่าก่อน/หลัง; label ที่ค่าหลังไม่ตรง className ของตัวเอง = blocker
    (d) SFUI-8 ไม่แก้ไฟล์ของ SFUI-9x (`option-select.tsx`, `product-actions/index.tsx` เป็นของ 9b) — ค่าหลังแก้ของ (c) ได้จาก token หรือ utility ที่แทนแล้วก็เท่ากัน (กฎ 22a)
24. (SFUI-10) หลัง SFUI-8 และ 9a–9e merge: ลบ `@utility text-*-regular/semi` ทั้ง 13 ตัวจาก `globals.css`; `src/lib/utils.ts` = `export { cn } from "cn"` (ADR-030 ข้อ 3 — ไม่มี `cn/config`, `createCn`, `FONT_SIZE_UTILITIES`);
    test ที่อ้าง token/`createCn` ปรับตาม (`src/lib/utils.test.ts` คง `cn("px-2", "px-4") === "px-4"`, `src/styles/theme-css.test.ts`, AC-7 ใน `e2e/sfui-shadcn-init.unit.spec.ts`, ตัวอย่าง class ใน `e2e/sfui-legacy.unit.spec.ts`);
    guard static กัน token กลับมา (AC-24); กฎ 2 ส่วนที่ห้ามส่ง token เข้า `@/components/**` (AC-19) คงไว้ (ไม่มีผลเมื่อไม่มี token)
25. ทุก task ของรอบ 45: e2e เดิมผ่านโดยไม่แก้ locator/assertion (กฎ 19) — ข้อยกเว้นเดียวคือ assertion ที่ยึดค่าบั๊กของกฎ 23c (ถ้ามี) ซึ่ง SFUI-8 แก้พร้อมเหตุผลใน PR; `src/components/ui/*`, `apps/backend/**`,
    `package.json`/lockfile ไม่ถูกแก้ (กฎ 3, 18)

### Acceptance criteria (ต่อจาก AC-19)
- AC-20 (SFUI-9a–9e, กฎ 22) static (คำสั่งใน PR + reviewer): `grep -rnoE "\btext-(xsmall|small|base|large|xl|2xl|3xl)-(regular|semi)\b"` บนไฟล์ในขอบเขตของ task = 0 บรรทัด
- AC-21 (SFUI-9a–9e, กฎ 22) e2e ใหม่ `e2e/sfui-9<x>-font.spec.ts` (ลูกค้าที่ login + seed ของ CORE-2; รูปแบบเดียวกับ `sfui-5b-catalog.spec.ts`): Given หน้าในขอบเขตของ task When อ่าน
  `getComputedStyle` (`fontSize`, `lineHeight`, `fontWeight`) Then เท่าค่าที่วัดที่ปลาย develop ก่อนแก้ — จุดตัวอย่าง = **ทุก token ที่ต่างกันในขอบเขตอย่างน้อย 1 จุด + ทุกจุดที่เข้ากฎ 22b/22c** ที่ render ได้ด้วย seed
  (จุดที่ render ไม่ได้ระบุใน PR พร้อมเหตุผล); หาด้วย `data-testid` (หรือ role ภายใน container ที่มี testid); ห้ามใช้ element ที่ถูก rule floating label เดิมจับ (กฎ 23c — เป็นของ AC-23);
  **spec นี้ต้องผ่านทั้งบน commit ฐาน (ก่อนแก้ — รันไฟล์ spec ใหม่บน worktree ของ commit ฐาน) และหลังแก้** — แนบผลรันทั้งสองใน PR/evidence; e2e ทุก spec ที่อ้างหน้าในขอบเขต (รวม `sfui-5*`, `sfui-6-parity`, `sfui-3e-shipping`) ผ่านโดยไม่แก้
- AC-22 (SFUI-8, กฎ 23a) static `e2e/sfui-8-floating-label.unit.spec.ts`: Given `globals.css` Then ไม่มี selector ที่ลงท้ายด้วย `~ label` หรือ `+ label` โดย `label` ไม่มี class/attribute กำกับ
  (เช่น `input:focus ~ label`); ถ้าใช้ทางเลือก attribute ของกฎ 23a: attribute นั้นพบใน `src/**/*.tsx` เฉพาะ `common/components/input/index.tsx`
- AC-23 (SFUI-8, กฎ 23b–c) e2e ใหม่ `e2e/sfui-8-floating-label.spec.ts`:
  (1) Given หน้า login/register และ checkout `step=address` When ยังไม่กรอก Then label ลอยมี `translate` = `none` และขนาดสืบทอดเดิม; When focus ช่อง Then label 10px/16px/400 และ `translate` เลื่อนขึ้น 12px, `left` = 0px;
      When กรอกแล้ว blur Then ยัง 10px/16px และเลื่อนขึ้น 12px — ค่าทุกตัวเท่าที่วัดที่ปลาย develop (spec ผ่านบน commit ฐานด้วย สำหรับข้อ 1);
  (2) Given PDP `/<cc>/products/t-shirt` Then ทุก `option-button` และ label ที่ครอบ `product-quantity-select` เป็น 12px/20px/400, `translate` = `none` และ `option-button` ไม่ทับ `legend` ของ fieldset
      (`option-button.top >= legend.bottom`) — ข้อนี้ **ล้มบน commit ฐาน** (บั๊กที่แก้) แนบผลใน PR; (3) label อื่นในรายการของกฎ 23c ได้ค่าตาม className ของตัวเอง;
  e2e `core-38-mobile-layout` (AC-132), `sfui-5a-common`, `core-4e-checkout-polish`, `core-24-pdp-quantity`, `core-25-pdp-option-reset`, `core-14b-add-variant`, `fs-21-customer-limit`, `fs-23-pdp-cart-aware-limit`,
  `flash-sale-fs15`, `group-buy-join`, `group-buy-ui-polish` ผ่าน (กฎ 25)
- AC-24 (SFUI-10, กฎ 24) static `e2e/sfui-10-font-utilities.unit.spec.ts`: (a) ทุกไฟล์ใน `apps/storefront/src/**` (รวม `.css`, test, comment) ไม่มี regex ของ AC-20; (b) `globals.css` ไม่มี `@utility text-`;
  (c) `src/lib/utils.ts` มีเพียง `export { cn } from "cn"` และไม่มีไฟล์ใน `src/` ที่อ้าง `cn/config`, `createCn`, `FONT_SIZE_UTILITIES`; `pnpm --filter storefront build`, `typecheck`, `lint`, `test:unit`,
  `test:e2e:unit` ผ่าน; e2e storefront ทั้งชุดผ่านใน CI (รวม AC-21 ของทุก 9x และ AC-23)
- AC-25 (ทุก task รอบ 45, กฎ 25) reviewer: `git diff origin/develop --stat -- apps/backend apps/storefront/src/components/ui apps/storefront/package.json pnpm-lock.yaml` ว่าง

### Test plan
| ชนิด | AC |
|---|---|
| static (`test:e2e:unit`) | AC-22, AC-24 |
| unit (Vitest) | AC-24 (`utils.test.ts`, `theme-css.test.ts` ที่ปรับ) |
| e2e (Playwright) | AC-21 (ทุก 9x), AC-23 + ชุดเดิมทั้งหมด (กฎ 25) |
| คำสั่ง/reviewer | AC-20, AC-25 |
qa เก็บ evidence ทุก task (UI): 9a–9e screenshot ก่อน/หลังของหน้าตัวอย่าง (ต้องเหมือนกัน); SFUI-8 ก่อน/หลังของ PDP (ป้ายตัวเลือก/จำนวน) + ช่องกรอกที่ label ลอย; SFUI-10 ไม่มี UI ใหม่ (ไม่ต้อง qa ถ้า CI e2e ผ่าน)

### Tasks (รอบ 45)
เจ้าของไฟล์: แต่ละไฟล์มี task เดียว ยกเว้น `globals.css`: SFUI-8 (rule floating label) → SFUI-10 (`@utility`) ตามลำดับ · ขอบเขตโฟลเดอร์ของ 9a–9e = ขอบเขตของ 5a–5e **รวม**ไฟล์ที่ 5x เคยยกเว้นให้ 3x/4 แล้ว
(งานเหล่านั้น merge แล้ว) · จำนวนนับ ณ `b2b27ccc` (grep regex ของ AC-20 บน `src/`)

| Task | งาน — ไฟล์ที่เป็นเจ้าของ | AC | Depends | ∥ | LOC |
|---|---|---|---|---|---|
| SFUI-8 | floating label (กฎ 23): `src/styles/globals.css` (เฉพาะ rule `… ~ label` ใน `@layer utilities`), `src/modules/common/components/input/index.tsx`, ใหม่ `e2e/sfui-8-floating-label.{spec,unit.spec}.ts`, assertion เดิมที่ยึดค่าบั๊ก (ถ้ามี — กฎ 25) | AC-22, AC-23, AC-25 | PR เอกสารรอบ 45 | ∥ 9a–9e | ~150 |
| SFUI-9a | common + layout + หน้าคงที่: `src/modules/{common,layout,skeletons,shipping,policies}/**` (ยกเว้น `common/components/input/**` ของ SFUI-8), `src/app/not-found.tsx`, `src/app/[countryCode]/(main)/**` ที่ไม่อยู่ใน 9b–9e (`not-found.tsx`, `verify-account/**` ฯลฯ) — ~21 จุด/14 ไฟล์; ใหม่ `e2e/sfui-9a-font.spec.ts` | AC-20, AC-21, AC-25 | PR เอกสารรอบ 45 | ∥ | ~120 |
| SFUI-9b | catalog: `src/modules/{products,store,home,categories,collections,search}/**`, `src/app/[countryCode]/(main)/{store,products,categories,collections,search}/**` — ~50 จุด/22 ไฟล์; ใหม่ `e2e/sfui-9b-font.spec.ts` | AC-20, AC-21, AC-25 | PR เอกสารรอบ 45 | ∥ | ~200 |
| SFUI-9c | checkout + cart + returns: `src/modules/{checkout,cart,returns}/**`, `src/app/[countryCode]/(checkout)/**`, `src/app/[countryCode]/(main)/cart/**` — ~20 จุด/11 ไฟล์; ใหม่ `e2e/sfui-9c-font.spec.ts` | AC-20, AC-21, AC-25 | PR เอกสารรอบ 45 | ∥ | ~120 |
| SFUI-9d | account + order: `src/modules/{account,order}/**`, `src/app/[countryCode]/(main)/{account,order}/**` (ยกเว้น `account/@dashboard/vouchers/**` ของ 9e) — ~63 จุด/20 ไฟล์; ใหม่ `e2e/sfui-9d-font.spec.ts` | AC-20, AC-21, AC-25 | PR เอกสารรอบ 45 | ∥ | ~250 |
| SFUI-9e | ฟีเจอร์: `src/modules/{group-buy,affiliate,evoucher}/**`, `src/app/[countryCode]/(main)/{affiliate,g}/**`, `src/app/[countryCode]/(main)/account/@dashboard/vouchers/**` — ~63 จุด/14 ไฟล์; ใหม่ `e2e/sfui-9e-font.spec.ts` | AC-20, AC-21, AC-25 | PR เอกสารรอบ 45 | ∥ | ~250 |
| SFUI-10 | ปิดงาน (กฎ 24): `src/styles/globals.css` (ลบ `@utility` 13 ตัว), `src/lib/utils.ts`, `src/lib/utils.test.ts`, `src/styles/theme-css.test.ts`, `e2e/sfui-shadcn-init.unit.spec.ts` (AC-7), `e2e/sfui-legacy.unit.spec.ts` (ตัวอย่าง class), ใหม่ `e2e/sfui-10-font-utilities.unit.spec.ts` | AC-24, AC-25 | SFUI-8, SFUI-9a..9e ทั้งหมด | — | ~120 |

ลำดับ: (SFUI-8 ∥ 9a ∥ 9b ∥ 9c ∥ 9d ∥ 9e) → SFUI-10
- ไฟล์ที่ไม่อยู่ในขอบเขตใดแต่ grep พบ token → เป็นของ 9x ตามโฟลเดอร์ที่ใกล้ที่สุด แจ้ง planner ถ้าไม่ชัด; รวมแล้วเกิน ~450 LOC ให้หยุดแตกตามโฟลเดอร์ย่อยแล้วแจ้ง planner
- กลุ่มขนานไม่มีไฟล์ร่วม (SFUI-8 ไม่แตะไฟล์ของ 9x — กฎ 23d); `globals.css` แตะโดย 8 → 10 เท่านั้น
- **stack (วิธีเดียวกับรอบ 44 — owner อนุญาต 2026-11-26, ADR-030)**: SFUI-8 และ 9a–9e แตก branch จาก branch เอกสาร `docs/SFUI2-font-utilities`; SFUI-10 แตกจาก branch ที่รวม 8 + 9a..9e แล้ว
  โดยไม่รอ merge → เปิด PR ทั้งชุดตอนท้าย (base = `develop`) → merge ตามลำดับข้างบน ทีละตัวตามกติกา merge ของ CLAUDE.md (sync `origin/develop` + CI เขียวก่อนแต่ละตัว); "ปลาย develop" ของกฎ 22/AC-21
  = commit ที่ branch ของ task แตกออกมา (ก่อนแก้)
- ไม่งด release ระหว่างรอบ 45 (แต่ละ task merge แล้ว develop ยังสมบูรณ์: 9x ไม่เปลี่ยนค่าที่ render, SFUI-8 เป็นการแก้บั๊ก, SFUI-10 ลบของที่ไม่มีผู้ใช้)

## ส่วนฟอร์ม (รอบ 48 — owner 2026-11-27, ก่อน release v0.4.0)
Status: done — SFUI-11a..13 ☑ (#605–#610, merge 2026-11-27; เอกสาร #604) · AC-26..37 ☑ (qa ไม่พบ defect — `docs/evidence/storefront-forms/SFUI-*/REPORT.md`)
· SFUI-14 (defect จากทดสอบ manual 2026-11-28 — กฎของ starter ใน `globals.css` ทับ shadcn: ขอบช่องกรอกตอน autofill, เมนูเปิดแบบซูม) ☑ #612 · AC-38, AC-39 ☑ (`docs/evidence/storefront-forms/SFUI-14/REPORT.md`)
(owner 2026-11-27 — ADR-032 accepted "รับตามข้อเสนอ" D1–D5 = ก, Q3 = ตามข้อเสนอ, Q4 = ไม่ทำรอบนี้, Q5 = stack ได้; เพิ่มกติกาการจัดวาง กฎ 37 + ความสูง 36px ตาม default)
Goal (owner's words, 2026-11-27): **ทุกฟอร์มของ storefront** ปรับช่องกรอกให้ "คงตาม default ที่ shadcn ให้มาพร้อม component" — label อยู่เหนือช่อง (ไม่ใช่ floating label อีกต่อไป),
พร้อมข้อความ error, ป้ายบังคับกรอก (*) และ placeholder ตามความเหมาะสม
Out of scope: เปลี่ยนกฎ validation/ข้อความ error ของ server action/`name`/ค่าใน `FormData`/flow · ช่องที่ไม่ใช่ฟอร์มกรอกข้อมูล (allow-list ของกฎ 26 — Q3) · Stripe Elements (สไตล์ภายใน iframe) ·
error ราย field จาก server (Q4) · `apps/backend/**` · หน้าอื่นนอกจากฟอร์มในตาราง inventory
ที่ตั้ง: เป็นส่วนของ spec 09 (ไม่แยก spec ใหม่) เพราะเป็นชั้นแสดงผล storefront บน shadcn ตาม ADR-030 และต้องอ้าง/ยกเว้นกฎ 3, 4, 13, 19, 22 ของ spec นี้โดยตรง; ทางเลือกอยู่ใน ADR-032

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ช่องกรอก + label + error ของ storefront | Starter: `common/components/input` (floating label) — ไม่มี error/describedby | **แทน** ด้วย shadcn `field` (CLI) ประกอบใน component ร่วมเดิม (ADR-032 D1) |
| `<select>` ของฟอร์ม | Starter: `common/components/native-select` (ไม่มี label) | **ขยาย** ให้รับ label/error ผ่าน `field`; คง `<select>` native (กฎ 4) |
| ปุ่มในช่อง (แสดงรหัสผ่าน) | ไม่มี | shadcn `input-group` (CLI — ADR-032 D5) |
| validation + ข้อความ error | ไม่มี (Medusa คืน error ของ API; storefront ใช้ attribute native) | **custom เล็ก**: แปลผล `ValidityState` เป็นข้อความไทย (`src/lib/util/field-validation.ts`) — shadcn ไม่มี (คู่มือ useActionState ยัง "Coming Soon") |
| plugin จาก medusajs.com/integrations | ไม่มีสำหรับ UI ของ storefront | — |

Data model / Workflows / API routes: none · Admin UI: none · Storefront pages: ไม่มีหน้าใหม่ — ฟอร์มในตาราง inventory หน้าตาเปลี่ยน

### ตาราง inventory (ณ `2fc21531`) — ช่องในขอบเขต, ป้ายบังคับ, placeholder (ADR-032 D2), task เจ้าของ
`*` = `required` เดิม (ไม่เปลี่ยนว่าช่องไหนบังคับ) · placeholder ว่าง = ไม่มี · label = ข้อความเดิม (ช่องที่ยังไม่มี label ระบุข้อความใหม่)

| Task | ฟอร์ม (ไฟล์ใน `src/modules/`) | ช่อง (testid ของ control) — `*` บังคับ | placeholder | หมายเหตุ |
|---|---|---|---|---|
| 12a | login `account/components/login` | `email-input`*, `password-input`* | — | รหัสผ่านใช้ `InputGroup` (11a) |
| 12a | register `account/components/register` | `first-name-input`*, `last-name-input`*, `email-input`*, `phone-input`, `password-input`* | `phone-input`: `เช่น 0812345678` | |
| 12a | `account/components/profile-name` | `first-name-input`*, `last-name-input`* | — | ใน `edit-panel` ของ `account-info` |
| 12a | `account/components/profile-phone` | `phone-input` | `เช่น 0812345678` | `type="phone"`/`autoComplete="phone"` → `tel` (กฎ 33b) |
| 12a | `account/components/profile-password` | `old-password-input`*, `new-password-input`*, `confirm-password-input`* | — | ยังไม่ทำงาน (TODO ของ starter) — เปลี่ยนแค่หน้าตา |
| 12a | `account/components/profile-billing-address` | `billing-first-name-input`*, `billing-last-name-input`*, `billing-company-input`, `billing-phone-input`*, `billing-address-1-input`*, `billing-address-2-input`, `billing-postcal-code-input`*, `billing-city-input`*, `billing-province-input`, `billing-country-code-select`* (label ใหม่ "ประเทศ") | phone, postal | `type`/`autoComplete` ของ phone → `tel` |
| 12a | `account/components/address-card/{add-address,edit-address-modal}` | `first-name-input`*, `last-name-input`*, `company-input`, `address-1-input`*, `address-2-input`, `postal-code-input`*, `city-input`*, `state-input`, `country-select`*, `phone-input` | phone, postal | ใน `Dialog`; `autoComplete="phone"` → `tel` |
| 12b | `checkout/components/shipping-address` | `shipping-first-name-input`*, `shipping-last-name-input`*, `shipping-address-input`*, `shipping-company-input`, `shipping-postal-code-input`*, `shipping-city-input`*, `shipping-country-select`*, `shipping-province-input`, `billing-address-checkbox` (horizontal), `shipping-email-input`*, `shipping-phone-input` | phone, postal | |
| 12b | `checkout/components/billing_address` | `billing-first-name-input`*, `billing-last-name-input`*, `billing-address-input`*, `billing-company-input`, `billing-postal-input`*, `billing-city-input`*, `billing-country-select`*, `billing-province-input`, `billing-phone-input` | phone, postal | |
| 12b | `checkout/components/addresses` (cart digital-only) | `billing-email-input`* | — | |
| 12b | `checkout/components/discount-code` | `discount-input` (label ใหม่ "โค้ดส่วนลด") | — | `promotion-error` คงเป็นระดับฟอร์ม (CORE-28) แต่ผูก `aria-describedby` เมื่อช่องเปิด (กฎ 32d) |
| 12c | `returns/components/return-request-form` | ต่อแถว: `return-item-quantity` ("จำนวนที่คืน"), `return-item-reason` ("เหตุผล") | — (option ว่างเดิม) | id ไม่ซ้ำต่อแถว |
| 12c | `group-buy/components/group-page/group-join` | `group-quantity` ("จำนวน"), `group-address-select` ("ที่อยู่จัดส่ง"), `group-shipping-option` ("วิธีจัดส่ง") | — | ไม่ใช่ `<form>` แต่เป็นชุดช่องกรอก → ใช้ `NativeSelect` + `field` |
| 12c | `affiliate/components/auth-forms` | login: `affiliate-login-email`*, `affiliate-login-password`*; register: `affiliate-register-name`*, `affiliate-register-code`*, `affiliate-register-email`*, `affiliate-register-password`* | — | label ของรหัสแนะนำคงข้อความเดิม (baseline กฎ 10) |

### Business rules (ต่อจากกฎ 25)
26. ขอบเขต = ทุกช่องในตาราง inventory. **allow-list (ไม่ใช่ฟอร์มกรอกข้อมูล — คงเดิม, Q3)** = คู่ "ไฟล์ + element" ตามตารางนี้เท่านั้น (AC-35 ใช้ตารางเดียวกันเป็นค่าคงที่ใน test;
    path ใต้ `src/modules/` ยกเว้นที่ระบุ):

    | ไฟล์ | element ที่ยกเว้น (testid ของ control หรือเงื่อนไข) | เหตุผล |
    |---|---|---|
    | `store/components/store-search-box/index.tsx` | `<input type="search">` `store-search-input` | ช่องค้นหา |
    | `search/components/search-form/index.tsx` | `<input type="search">` `search-query-input` | ช่องค้นหา |
    | `layout/components/search/index.tsx` | `<input type="search">` `search-input` | ช่องค้นหาใน drawer |
    | `store/components/store-refinements/on-sale-toggle.tsx` | `<input type="checkbox">` `on-sale-toggle` | ตัวกรอง |
    | `store/components/store-refinements/refinement-group.tsx` | `<input type="checkbox">` ใน `refinement-<attribute>` | ตัวกรอง |
    | `products/components/product-actions/option-select.tsx` | `<input type="radio">` (sr-only — testid `option-button` อยู่บน label) | ตัวเลือกสินค้า |
    | `products/components/product-actions/index.tsx` | `<select name="quantity">` `product-quantity-select` | จำนวนบน PDP |
    | `cart/components/cart-item-select/index.tsx` | `<select>` (testid จากผู้เรียก) | จำนวนในตะกร้า |
    | `group-buy/components/group-page/group-join.tsx` | `<input type="number">` `group-selection-quantity` **เท่านั้น** (select สามตัวของไฟล์นี้อยู่ในขอบเขต — 12c) | จำนวนต่อแถวในรายการที่เลือก |
    | ทุกไฟล์ใน `src/modules/**`, `src/app/**` | `<input type="hidden">` | ไม่ใช่ช่องที่ผู้ใช้กรอก |

    ไม่ต้องอยู่ใน allow-list เพราะไม่ใช่ `<input>`/`<select>`/`<textarea>` ของ JSX: `checkout/components/address-select` (`Select` ของ Radix), `common/components/filter-radio-group` และตัวเลือกจัดส่ง/ชำระเงิน (`RadioGroup`)
27. **ยกเว้นกฎ "คง computed style" (กฎ 19, 22 และบทเรียน CLAUDE.md เรื่องงานย้าย class)** — รอบนี้**ตั้งใจเปลี่ยนหน้าตา**เฉพาะ: control ในตาราง inventory, label/ป้าย `*`/คำอธิบาย/ข้อความ error ของช่องนั้น,
    ระยะระหว่างช่องที่ `Field` กำหนด และ **grid ของช่อง** (container ที่จัดช่องเป็นแถว/คู่ตามกฎ 37); ส่วนอื่นของหน้า (ปุ่ม, หัวข้อ, ข้อความระดับฟอร์ม, layout ของหน้ารอบฟอร์ม) **ยังอยู่ใต้กฎ 19**
    (a) e2e/static ที่ยึดหน้าตาช่องกรอกเดิมแก้ได้**เฉพาะรายการใน AC-29** (+ ไฟล์ที่ task ระบุในตาราง Tasks) พร้อมเหตุผลใน PR; e2e อื่นผ่านโดยไม่แก้
    (b) ค่าที่ test ใหม่ assert = ค่าจาก component ของ shadcn ที่ render จริง (วัดด้วย `getComputedStyle` บน build ของ branch) ไม่ใช่ค่าที่อ่านจากชื่อ class
    (c) **ประกาศการแทนถ้อยคำ (ไม่แก้ไฟล์ spec 01 ในรอบนี้ — ข้อนี้มีผลเหนือถ้อยคำเดิม)**: ตั้งแต่ SFUI-11a merge ถ้อยคำต่อไปนี้ถูกแทนด้วยกฎ 28 (label เหนือช่อง ไม่ทับค่าโดยโครงสร้าง) และกฎ 35/37:
        - spec 01 **กฎข้อ 56** — เฉพาะท่อน "floating label ของ input ที่อยู่ไม่ซ้อนกับค่าที่เติมจากการเลือก" (ส่วน `data-testid`/`aria-label` ของ popup และ nudge ยังมีผล)
        - spec 01 **กฎข้อ 63d** — เฉพาะความสูง `h-12` ของ `CountrySelect`/`Input` (เจตนา "ช่องในแถวเดียวกันสูงเท่ากัน" ยังมีผล — กฎ 35)
        - spec 01 **กฎข้อ 96** — เฉพาะส่วน label ลอยของ `Input` ไม่ทับค่า (ส่วนสรุปที่อยู่ของ checkout ยังมีผล)
        - spec 01 **AC-91** — เฉพาะขั้น "label ไม่ทับค่าที่เติมจากที่อยู่ที่บันทึกไว้" (placeholder ไทย/testid/aria-label ยังมีผล); **AC-132** — เฉพาะขั้น label ของฟอร์ม register/login/ที่อยู่ไม่ทับค่า
        - spec 09 **กฎ 23b** และ **AC-23 (1)** (ทั้งข้อ)
        e2e ของข้อเหล่านั้นแก้ตาม AC-29; กฎ 23a/23c, AC-22, AC-23 (2)(3) (label อื่นไม่ถูก rule ลอยจับ) ยังมีผล
28. (11a) โครงของช่อง = ตัวอย่างของ shadcn: `Field` (vertical) → `FieldLabel htmlFor={id}` → control (`id`) → `FieldDescription` (ถ้ามี) → `FieldError` (ถ้ามี); checkbox = `Field orientation="horizontal"`
    → control → `FieldLabel`; **ห้ามส่ง className ที่เปลี่ยนสไตล์ default** ของ `Field`/`FieldLabel`/`FieldDescription`/`FieldError`/`Input`/`InputGroup*` (ยอมเฉพาะ layout ภายนอก เช่น `w-full`, ตำแหน่งใน grid ที่ผู้เรียกส่งให้ `Field` ผ่าน prop `className`);
    ไม่มี variant ของ floating label เดิม (`peer-focus:`, `peer-not-placeholder-shown:`) ในโค้ดของเรา, `placeholder=" "` หรือ label แบบ `absolute` — class `peer/field-label`, `peer-disabled:` ฯลฯ
    ที่มากับไฟล์ของ CLI ใน `ui/` ไม่นับ (ตรงกับ AC-26 (b)); label อยู่เหนือ control (`label.bottom <= control.top`) และชิดซ้ายเดียวกัน — "control" ของช่องรหัสผ่าน = กล่อง `InputGroup` (`[data-slot="input-group"]`)
    ไม่ใช่ `<input>` ภายใน (ซึ่งเป็น `flex-1` ข้าง addon)
    (หมายเหตุสำหรับ qa/reviewer: `*` ห่างข้อความ label ~8px เพราะ `FieldLabel` ของ shadcn เป็น `flex gap-2` — default ของ shadcn **ไม่ใช่ defect**)
29. (11a) id/การผูก: `id` = prop `id` ของผู้เรียก หรือ `useId()` (ไม่ใช้ `name` — ฟอร์มที่อยู่ใน `Dialog` หลายตัว/ checkout มีชื่อซ้ำได้); `input.labels[0]` = `FieldLabel` ของช่อง;
    testid ใหม่ (เมื่อ control มี `data-testid="<t>"`): `<t>-label` บน `FieldLabel`, `<t>-description` บน `FieldDescription`, `<t>-error` บน `FieldError` — ต้องไม่ชนกับ testid ใน baseline (`e2e/support/sfui-baseline.json`)
30. (11a — ADR-032 D3) ป้ายบังคับ: control มี `required` ⇔ `FieldLabel` มี `<span aria-hidden="true">*</span>` (สี `text-destructive`) ต่อท้าย; ชื่อที่เข้าถึงได้ของ control = ข้อความ label ไม่มี `*`;
    ห้ามเขียน `*` ในข้อความ label ของผู้เรียก; ช่องไม่บังคับ**ไม่มีป้ายใดๆ** (ไม่ใส่ "(ไม่บังคับ)" — owner 2026-11-27)
31. (11a, 12x — ADR-032 D2) placeholder: `Input` รับ prop `placeholder` (เลิก `Omit`); ค่าตามตาราง inventory เท่านั้น (`เช่น 0812345678` ช่องเบอร์โทรศัพท์, `เช่น 10110` ช่องรหัสไปรษณีย์);
    `NativeSelect`/`CountrySelect` คง option ว่าง disabled เดิม (`เลือกประเทศ` — AC-91) (**ท่อน `CountrySelect` แทนด้วยรอบ 50 กฎ 70 — SFUI-20b**); placeholder ไม่แทน label
    (a) **ชุด option ของ `<select>` ทุกตัวต้องเท่าเดิม** (ไม่เพิ่ม ไม่ซ้ำ ไม่หาย): `NativeSelect` ปัจจุบันใส่ `<option disabled value="">` เองเสมอ → 11a เพิ่ม prop `placeholder={false}` (ไม่ render option ว่าง; ค่าเริ่มต้นคงพฤติกรรมเดิม)
        และ 12c ใช้กับ `group-quantity` (เดิมไม่มี option ว่าง — มีแค่ `PDP_QUANTITY_OPTIONS`), `group-address-select` (เดิมไม่มี option ว่าง) และ `group-shipping-option` (เดิมมี option ว่าง disabled "เลือกวิธีจัดส่ง" ของตัวเอง →
        ส่งเป็น `placeholder="เลือกวิธีจัดส่ง"` แทน option ที่เขียนเอง ให้เหลือตัวเดียว); `return-item-quantity`/`return-item-reason`/`billing-country-code-select` คง option เดิม (รวม `<option value="">-</option>` ของ billing)
        — AC-34 ตรวจด้วยรายการ `value`+ข้อความของ option เทียบกับ commit ฐาน
32. (11b — ADR-032 D4) error:
    (a) ระดับช่องจาก validation native ที่มีอยู่ (`required`, `type="email"`, `pattern`) เท่านั้น — **ไม่เพิ่ม/ลดกฎ** (ช่องว่างล้วนยังผ่าน client แล้ว server ตอบ error ตามเดิม — CORE-52/AC-147)
    (b) event `invalid` → `preventDefault()` + แสดง `fieldErrorMessage(validity, { label, title, control })` ใน `FieldError`: `valueMissing` → `กรุณากรอก<label>` (input) / `กรุณาเลือก<label>` (select);
        `typeMismatch` → `title` ของช่อง ถ้าไม่มี `กรุณากรอก<label>ให้ถูกต้อง`; `patternMismatch` → `title` ถ้าไม่มี `รูปแบบ<label>ไม่ถูกต้อง`; อื่นๆ → `<label>ไม่ถูกต้อง`; valid → ไม่มีข้อความ
        (`<label>` = prop `label` ไม่มี `*`); `Field` มี `data-invalid`, control มี `aria-invalid="true"`, `aria-describedby` มี id ของ `FieldError`
    (c) focus ช่องแรกที่ผิดตามลำดับ DOM: ช่องที่ได้ event `invalid` จะ focus ตัวเองเมื่อ `document.activeElement` ไม่ใช่ตัวเองและไม่ใช่ช่องอื่นที่ `:invalid` ในฟอร์มเดียวกัน
        (browser ส่ง `invalid` ตามลำดับ DOM → ช่องแรกได้ focus ช่องถัดไปไม่แย่ง); ไม่มีการส่ง server action
    (d) ข้อความหาย และ `aria-invalid`/การอ้าง id หายเมื่อค่าเปลี่ยน (พิมพ์ เลือก หรือ `value` จากโค้ด เช่น เลือกที่อยู่ที่บันทึกไว้) แล้ว `validity.valid`;
        prop `error` ของผู้เรียก (ถ้ามี) แสดงแบบเดียวกัน; `aria-describedby` อ้างเฉพาะ id ที่มี element อยู่จริง (description และ/หรือ error)
    (e) ระดับฟอร์ม: ข้อความจาก server action คงตำแหน่ง/testid/ข้อความเดิม (`login-error-message`, `register-error`, `register-email-exists`, `address-error-message`, `address-error`,
        `promotion-error`, `return-error`, `return-contact-store`, `affiliate-login-error`, `affiliate-register-error`, `error-message` ของ `account-info`) — ข้อยกเว้นเดียว: 12b ผูก `promotion-error` (กฎ 32d)
    (f) ไม่มี JS → bubble native ของ browser ตามเดิม (ฟอร์มยังส่งได้แบบเดิม)
33. (12x) ความถูกต้องของช่อง: (a) `name`/ค่าใน `FormData`/`required`/`type="email"`/`pattern`/`title`/`autoComplete` เดิมคงไว้ (กฎ 13); `Checkbox` คงพฤติกรรมของกฎ 20 (`onClick`, `defaultChecked`, ค่า `on`);
    (b) แก้ค่า HTML ที่ผิดมาแต่เดิม: `type="phone"` → `type="tel"`, `autoComplete="phone"` → `autoComplete="tel"` (ไม่มีผลกับ `FormData`)
34. (11a — ADR-032 D5) ช่องรหัสผ่าน: `InputGroup` + `InputGroupInput` (testid เดิมอยู่บน `<input>`) + `InputGroupAddon align="inline-end"` + `InputGroupButton` `type="button"` มีชื่อที่เข้าถึงได้ไทย
    `แสดงรหัสผ่าน`/`ซ่อนรหัสผ่าน` ตามสถานะ + `aria-pressed`; testid ใหม่ `<t>-toggle`
35. (11a) ขนาด: `Input`/`InputGroup` ตาม default ของ shadcn (`h-9` = 36px — owner 2026-11-27: ไม่ override); `NativeSelect` ใช้ class ตาม registry `native-select` ของ shadcn 4.23.1 (ไม่ใช้ component — กฎ 4) และสูงเท่า `Input` —
    ผู้เรียกเลิกส่ง `h-12` (`CountrySelect`, `profile-billing-address`); ช่องในแถวเดียวกันสูงเท่ากัน (spec 01 กฎ 63d เจตนาเดิม — e2e core-4g/core-4j ผ่านโดยไม่แก้)
36. (ทุก task รอบ 48) component ใหม่ใน `ui/` มาจาก `pnpm dlx shadcn@4.23.1 add field input-group` เท่านั้น (ได้ `field`, `separator`, `input-group`, `textarea`; `button`/`input`/`label` ที่มีแล้วต้อง "No changes.")
    + hash ใน `e2e/support/shadcn-ui.json` (AC-19); `package.json`/lockfile/`globals.css`/`apps/backend/**` ไม่ถูกแก้ (AC-25); ข้อความใหม่ทุกข้อความเป็นไทย (ESLint CORE-4 ผ่าน, กฎ 10)
37. (12a, 12b — owner 2026-11-27, ADR-032 ข้อ 6: "เรื่อง breakpoint ใช้ตาม class มาตรฐานของ tailwind") การจัดวาง — ใช้ breakpoint มาตรฐานของ Tailwind (`sm` 640, `md` 768, `lg` 1024;
    มีอยู่แล้วคู่กับ breakpoint ของ starter ใน `globals.css`) **ห้ามใช้ breakpoint ของ starter** (`2xsmall:`/`xsmall:`/`small:`/`medium:`/`large:`/`xlarge:`/`2xlarge:`) กับ container ของช่องกรอกในขอบเขต:
    (a) viewport < 768px: **ทุกช่องแถวละช่อง** เต็มความกว้างของฟอร์ม ตามลำดับ DOM เดิม (เดิมฟอร์มที่อยู่ของ checkout และคู่ชื่อในบัญชีเป็น `grid-cols-2` ทุกขนาดจอ → เปลี่ยน)
    (b) ≥ 768px (แท็บเล็ตขึ้นไป): คู่ในตารางนี้วางแถวเดียวกัน (ช่องแรกซ้าย) ด้วย `grid-cols-1 md:grid-cols-2`; คู่ที่เดิมใช้ `grid-cols-[144px_1fr]` (รหัสไปรษณีย์–เขต/อำเภอ) → `grid-cols-1 md:grid-cols-[144px_1fr]`;
        ช่องที่ไม่อยู่ในตารางวางแถวละช่อง (คงตามฟอร์มเดิม)

    | ฟอร์ม | คู่ที่วางแถวเดียวกันที่ ≥ 768px | ที่มา |
    |---|---|---|
    | checkout `shipping-address` | ชื่อ–นามสกุล, ที่อยู่–บริษัท, รหัสไปรษณีย์–เขต/อำเภอ, ประเทศ–จังหวัด, อีเมล–เบอร์โทรศัพท์ | คงคู่เดิม (`grid-cols-2`) |
    | checkout `billing_address` | ชื่อ–นามสกุล, ที่อยู่–บริษัท, รหัสไปรษณีย์–เขต/อำเภอ, ประเทศ–จังหวัด; เบอร์โทรศัพท์แถวถัดไป | คงคู่เดิม (`grid-cols-2` 9 ช่อง) |
    | checkout `addresses` (digital-only) | อีเมลแถวเดียว (ไม่มีคู่ — เดิมอยู่ใน `grid-cols-2` เพียงช่องเดียว) | คงเดิม |
    | `profile-name` | ชื่อ–นามสกุล | คงคู่เดิม |
    | `profile-password` | รหัสผ่านเดิม–รหัสผ่านใหม่; ยืนยันรหัสผ่านแถวถัดไป | คงคู่เดิม (grid 2 คอลัมน์ 3 ช่อง) |
    | `profile-billing-address`, `add-address`, `edit-address-modal` | ชื่อ–นามสกุล, รหัสไปรษณีย์–เขต/อำเภอ (`md:grid-cols-[144px_1fr]`), **จังหวัด–ประเทศ** | คงคู่เดิม + **planner เสนอ** จังหวัด–ประเทศ (สอดคล้องคู่ประเทศ–จังหวัดของ checkout) |
    | login, register, affiliate login/สมัคร, `profile-phone`, คืนสินค้า, group buy | ไม่มีคู่ — แถวละช่องทุกขนาดจอ (login/register กว้าง `max-w-sm` แคบเกินสำหรับสองช่อง; affiliate วางสองฟอร์มข้างกันที่ `small:` อยู่แล้ว — ระดับฟอร์มไม่ใช่ container ของช่อง จึงคงไว้; คืนสินค้าคง `small:flex-row` ของแถวสินค้าเดิม — เป็น layout ของแถวสินค้า ไม่ใช่คู่ช่อง) | คงเดิม |

    (c) ช่องในแถวเดียวกันสูงเท่ากันและ label อยู่ระดับเดียวกัน (label บรรทัดเดียวที่ ≥ 768px); `Dialog` ที่อยู่คง `sm:max-w-xl` เดิม (ไม่ใช่ช่องกรอก — กฎ 19)
    (d) **ข้อควรรู้ — layout ของหน้าเปลี่ยนที่ `small:` (1024) ของ starter คนละจุดกับ grid ของช่อง (`md:` 768)** และไม่แก้ในรอบนี้ (กฎ 19): checkout `page.tsx` `grid-cols-1 small:grid-cols-[1fr_416px]`,
        account `account-layout.tsx` `small:grid-cols-[240px_1fr]` → ที่ 768–1023px ฟอร์มกว้างเต็มหน้า (สรุปคำสั่งซื้อ/เมนูบัญชีอยู่ล่าง/บน) และเป็นคู่ช่อง; ที่ ≥ 1024px คอลัมน์ฟอร์มแคบลงเพราะมีคอลัมน์ข้าง
        แต่ยังเป็นคู่ช่อง (เท่ากับ `grid-cols-2` เดิม) — ไม่ขัดกัน; ถ้าคู่ใดที่ 1024–1279px label ตัดสองบรรทัดจนผิดข้อ (c) ให้ builder รายงาน planner (ไม่เปลี่ยน breakpoint เอง)

38. (SFUI-14 — defect owner 2026-11-28) สถานะ autofill ของ browser ต้องไม่เปลี่ยนขอบ เงา พื้น และ ring โฟกัสของช่องกรอก: กฎ `:-webkit-autofill` ของ starter ใน `globals.css` (`@layer utilities`, selector เช่น
    `input:-webkit-autofill` specificity 0,1,1 ชนะ utility class 0,1,0 ใน layer เดียวกัน) **ห้ามมี property `border*` และ `box-shadow`/`-webkit-box-shadow`** — เดิม `border: 1px solid #212121` ทับ `border-0` ของ `InputGroupInput`
    (กล่องเหลี่ยมดำซ้อนในช่องรหัสผ่าน) และ `border-input` ของ `Input` (ขอบดำ); `-webkit-box-shadow: 0 0 0 1000px #fff inset` ทับขอบบน/ล่าง/มุมของ `InputGroup` (control สูง 36px เท่ากลุ่ม) และทับ ring โฟกัส/`shadow-xs` ของ `Input`
    → คงเฉพาะ `-webkit-text-fill-color` + `transition: background-color 5000s …` (กันพื้นสีของ autofill — ยืนยันใน Chromium; Safari ยังไม่ได้ยืนยัน) · ข้อยกเว้นของกฎ 36 (`globals.css` ไม่ถูกแก้) เฉพาะ task นี้
    (b) keyframe ใน `globals.css` ต้องไม่ชื่อชนกับ keyframe ของ `tw-animate-css` (`enter`, `exit`, `accordion-*`, `collapsible-*`, `caret-blink`) — `@keyframes` ชื่อเดียวกันตัวหลังทับทั้งก้อน:
    เดิม `@keyframes enter` ของ starter (scale 0.9 + opacity) ทับ `enter` ที่ `animate-in` ของ shadcn ใช้ → Sheet/Dialog/Popover/Select เปิดแบบซูม (popup) แทนการเลื่อน/ซูม 95% ตามที่ shadcn กำหนด
    (owner เห็นที่เมนู `nav-menu-button`); ลบ `--animate-enter`/`--animate-leave` + `@keyframes enter`/`leave` ของ starter (ไม่มีผู้ใช้). keyframe อื่นของ starter (`ring`, `fade-in-right`, `fade-in-top`, `fade-out-top`, `slide-in`)
    ไม่ชนชื่อ — คงไว้ (ไม่มีผู้ใช้ใน `src/` ยกเว้น unit `theme-css.test.ts` ที่ตรวจ `animate-fade-in-top`)

### Acceptance criteria (ต่อจาก AC-25)
- AC-26 (SFUI-11a, กฎ 28, 35, 36) ☑ #605 static `e2e/sfui-11-form-field.unit.spec.ts`: (a) `common/components/{input,native-select,checkbox}/index.tsx` import `Field` และ `FieldLabel` จาก `@/components/ui/field`;
  (b) ไม่มีไฟล์ใน `src/**` (ไม่ใช่ test) ที่มี class `peer-focus:`/`peer-not-placeholder-shown:` หรือ `placeholder=" "`; (c) `CountrySelect`/`profile-billing-address` ไม่ส่ง `h-12` ให้ `NativeSelect`;
  (d) `src/components/ui/{field,separator,input-group,textarea}.tsx` อยู่ใน `e2e/support/shadcn-ui.json` (AC-19 ผ่าน); (e) className ที่ส่งเข้า `FieldLabel`/`FieldError`/`FieldDescription`/`ShadcnInput`/`InputGroupInput` ในสามไฟล์ข้อ (a) ไม่มี utility ของ font-size/line-height/font-weight/padding/height/สี
- AC-27 (SFUI-11a, กฎ 28–30, 34) ☑ #605 unit (jsdom) `src/modules/common/components/input/input.test.tsx` (render component จริง ไม่ mock primitive — บทเรียน PAY-16):
  `<Input label="อีเมล" name="email" required data-testid="email-input" />` → `FieldLabel` อยู่ก่อน `<input>` ใน DOM (`compareDocumentPosition`), `input.labels[0]` = label ที่มี testid `email-input-label`,
  `id` ไม่ว่างและต่างกันเมื่อ render สองตัวชื่อเดียวกัน, label มี `*` ใน element `aria-hidden="true"`, ชื่อที่เข้าถึงได้ (`getByRole("textbox", { name })`) = `อีเมล`; ไม่มี `required` → ไม่มี `*`;
  `placeholder` ส่งถึง `<input>`; `type="password"` + `data-testid="password-input"` → ปุ่ม `password-input-toggle` มีชื่อไทย, กดแล้ว `type` เป็น `text` และ `aria-pressed="true"`; `NativeSelect` + `label` และ `Checkbox` (horizontal: control ก่อน label) ตรวจแบบเดียวกัน
- AC-28 (SFUI-11a, กฎ 28–30, 35) ☑ #605 e2e ใหม่ `e2e/sfui-11-form-field.spec.ts`: Given `/<cc>/account` (ยังไม่ login) — ฟอร์ม login และ register (`login-to-register-button`); Given `/<cc>/checkout?step=address` (ลูกค้าที่ login + cart)
  When อ่านทุกช่องของสามฟอร์มนี้ในตาราง inventory Then `<t>-label` มองเห็น, `label.bottom <= box.top + 0.5`, `|label.left - box.left| <= 1` (`box` = กล่องของ control; ช่องรหัสผ่านใช้กล่อง
  `[data-slot="input-group"]` ที่ครอบ `<t>` แทน `<input>` — กฎ 28; checkbox ใช้เกณฑ์ horizontal ด้านล่างแทน), `control.labels[0]` = `<t>-label` (ประเมินใน browser),
  ข้อความ label ผ่าน `expectThai`; ช่อง `*` ในตารางมี `required` และ `[aria-hidden="true"]` ภายใน label มีข้อความ `*`; ช่องไม่บังคับไม่มี; `billing-address-checkbox`: `label.left >= checkbox.right`;
  `getComputedStyle(control).height` ของ `email-input` = ค่าที่วัดบน build (คาด `36px`) และ `shipping-country-select` สูงเท่า `shipping-city-input` (±1px) (**ท่อนประเทศแทนด้วยรอบ 50 — AC-63; SFUI-20b ลบขั้นนี้**); ไม่มี label ที่ `translate` ≠ `none`; หน้า 390px ไม่ล้นแนวนอน (AC-17)
- AC-29 (SFUI-11a, กฎ 27a) ☑ #605, #609 e2e เดิมที่ยึด floating label แก้ได้เฉพาะ: `sfui-8-floating-label.spec.ts` (ลบ AC-23 (1); (2)(3) คงไว้), `sfui-8-floating-label.unit.spec.ts` (test ที่ 3 → ไม่มี `peer` ใน `common/components/input`),
  `sfui-5a-common.spec.ts` (test "label ลอย" → label เหนือช่องและมองเห็น), `core-38-mobile-layout.spec.ts` + `core-4e-checkout-polish.spec.ts` (หา label ด้วย `input.labels[0]` แทน `parentElement.querySelector("label")`;
  เกณฑ์ "label ไม่ทับค่า" คงไว้), `sfui-9a-font.spec.ts` (ขั้น NativeSelect ของที่อยู่ใบเสร็จ → ค่าที่วัดบน build ใหม่); 12c แก้ `sfui-9e-font.spec.ts` (label ของ `group-quantity`) และขั้น group buy ของ `sfui-8-floating-label.spec.ts` —
  reviewer: `git diff origin/develop --stat -- apps/storefront/e2e` ของ task มีเฉพาะไฟล์ใหม่ของ task + ไฟล์ในรายการนี้ที่เป็นของ task
- AC-30 (SFUI-11b, กฎ 32b) ☑ #606 unit `src/lib/util/field-validation.test.ts`: `fieldErrorMessage` คืนค่าตามกฎ 32b ทุกกิ่ง (valueMissing input/select, typeMismatch มี/ไม่มี `title`, patternMismatch มี/ไม่มี `title`, กิ่งอื่น, valid → `null`)
  และทุกค่าที่ไม่ใช่ `null` มีอักษรไทย `/[฀-๿]/` และไม่มี `*`
- AC-31 (SFUI-11b, กฎ 32b–d) ☑ #606 unit `input.test.tsx` (เพิ่ม): prop `error="…"` → `<t>-error` มี `role="alert"`, control `aria-invalid="true"`, `aria-describedby` มี id ของ error; prop `description` → `aria-describedby` มี id ของ `<t>-description`;
  ไม่มี error → ไม่มี `aria-invalid` และทุก id ใน `aria-describedby` มี element อยู่จริง; dispatch `invalid` บนช่อง `required` ที่ว่าง → `defaultPrevented === true` และแสดง `กรุณากรอก<label>`; เปลี่ยนค่าแล้ว valid → error หาย
- AC-32 (SFUI-11b, กฎ 32) ☑ #606 e2e ใหม่ `e2e/sfui-11b-field-errors.spec.ts`: Given ฟอร์ม login When กด `sign-in-button` โดยช่องว่าง Then `email-input-error` และ `password-input-error` มองเห็นและเป็นไทย, ข้อความเท่ากับ
  `fieldErrorMessage` ที่คำนวณจาก label จริงใน DOM (ไม่ hard-code), `email-input` focus และมี `aria-invalid="true"` + `aria-describedby` ที่อ้าง id ของ `email-input-error`, URL ไม่เปลี่ยนและ `login-error-message` = 0;
  When กรอก `abc` ในอีเมลแล้วส่ง Then `email-input-error` = ค่า attribute `title` ของ `email-input`; When กรอกอีเมลถูก Then `email-input-error` = 0 และไม่มี `aria-invalid`;
  Given checkout `step=address` ช่องว่าง When กด `submit-address-button` Then `shipping-first-name-input-error` และ `shipping-country-select-error` (`กรุณาเลือกประเทศ` — **แทนด้วยรอบ 50 AC-63: ไม่มีช่องประเทศ**) มองเห็น และ focus อยู่ที่ช่องแรกที่ผิด;
  When เลือกที่อยู่ที่บันทึกไว้ (`shipping-address-select`) Then error ของช่องที่ถูกเติมหาย (กฎ 32d); `affiliate-register-code` ที่ผิด `pattern` → error = `title` ของช่อง
- AC-33 (SFUI-11b, 12x, กฎ 32e–f, 33a) ☑ #606–#609 e2e เดิมของ error ระดับฟอร์มและการคงค่าหลัง error ผ่านโดยไม่แก้: `core-4f-auth-errors`, `core-4h-auth-reason`, `core-20d-return-window`, `core-23c-account-forms`, `core-52-checkout-guards`,
  `core-73-register-existing-email`, `core-79-login-link-mobile`, `core-40-discount-action-race`, `affiliate-portal*.spec.ts` และทุก spec ที่ grep พบ testid ในกฎ 32e
- AC-34 (SFUI-12a/12b/12c, กฎ 28–31, 33b) ☑ #607–#609 e2e ใหม่ `e2e/sfui-12<x>-*-forms.spec.ts` (12a `account`, 12b `checkout`, 12c `feature`): Given ทุกฟอร์มของ task ในตาราง inventory (เปิด `edit-panel`/`Dialog`/view ที่ซ่อนอยู่ก่อนวัด)
  Then ทุกช่องผ่านเกณฑ์เดียวกับ AC-28 และ placeholder = ค่าในตาราง (`toHaveAttribute`) หรือไม่มี attribute; 12a: ช่องเบอร์โทรของ `profile-phone`/`add-address`/`edit-address-modal`/`profile-billing-address` มี `type="tel"` และ `autocomplete="tel"`;
  12b: เมื่อกด `add-discount-button` → `discount-input-label` อยู่เหนือ `discount-input` และเมื่อ `promotion-error` แสดงขณะช่องเปิด `discount-input` มี `aria-describedby` ที่อ้าง id ของ `promotion-error`;
  12c: `return-item-quantity`/`return-item-reason` ทุกแถวมี label ของตัวเองที่ `labels[0]` ชี้ถูกแถว (id ไม่ซ้ำ), `group-quantity`/`group-address-select`/`group-shipping-option` มี label เหนือช่อง;
  ทุก `<select>` ของ task (12a `billing-country-code-select`, `country-select`; 12b `shipping-country-select`, `billing-country-select` — **select ประเทศแทนด้วยรอบ 50 AC-63**; 12c ทุกตัวข้างต้น) มีรายการ `[value, ข้อความ, disabled]` ของ option
  เท่ากับที่วัดบน commit ฐาน (spec ผ่านบน commit ฐานด้วย — กฎ 31a; `group-shipping-option` มี option ว่าง disabled ตัวเดียว, `group-quantity`/`group-address-select` ไม่มี)
- AC-35 (SFUI-13, กฎ 26, 28) ☑ #610 static `e2e/sfui-13-form-guard.unit.spec.ts`: ทุก JSX `<input` (ยกเว้น `type="hidden"`), `<select`, `<textarea`, `<Input` ของ `@/components/ui/input` ใน `src/modules/**`, `src/app/**` (ไม่ใช่ test)
  อยู่ใน `common/components/{input,native-select,checkbox}` หรือตรงคู่ "ไฟล์ + element" ในตาราง allow-list ของกฎ 26 (test เก็บตารางเดียวกันเป็นค่าคงที่ — ระบุ testid/`type`/`name` ต่อไฟล์;
  ไฟล์ใน allow-list ที่มี element อื่นนอกจากที่ระบุ = ล้ม เช่น `<select>` ใน `group-join.tsx`); ไม่มีไฟล์ใดนอก `src/components/**` และ `common/components/input` import `@/components/ui/input`
  (`checkout/components/discount-code` ย้ายไป `common/components/input` ใน 12b); ทุก `<Input`/`<NativeSelect`/`<CountrySelect`/`<Checkbox` ของ `common/components` ในไฟล์ของตาราง inventory มี prop `label`
  (หรือค่าเริ่มต้นของ component — `CountrySelect` มี label เริ่มต้น `ประเทศ` — **ท่อน `CountrySelect` แทนด้วยรอบ 50 กฎ 70 (SFUI-20b); allow-list แก้ตามกฎ 65d/67b (19c/19d)**)
- AC-36 (ทุก task รอบ 48, กฎ 36, 27) ☑ #605–#610 reviewer: `git diff origin/develop --stat -- apps/backend apps/storefront/package.json pnpm-lock.yaml apps/storefront/src/styles/globals.css` ว่าง (ยกเว้น SFUI-14 #612 ที่แก้ `globals.css` ตามกฎ 38 — ข้อยกเว้นของกฎ 36 เฉพาะ task นี้), ไฟล์ใน `src/components/ui/` เป็นไฟล์ใหม่ของ CLI เท่านั้น
  (`--dry-run --diff` ได้ "No changes." — บันทึกใน PR), AC-5 (baseline testid/ข้อความไทย), AC-17 (390px), AC-19 ผ่าน; e2e storefront ทั้งชุดผ่านใน CI
- AC-37 (SFUI-12a, 12b, กฎ 37) ☑ #607, #608 (static ข้อ 3 #610) e2e — ใน `sfui-12a-account-forms.spec.ts` และ `sfui-12b-checkout-forms.spec.ts` (ทุกฟอร์มในตารางกฎ 37b ของ task; หาด้วย testid ของ control, เปิด `edit-panel`/`Dialog` ก่อนวัด):
  (1) Given viewport `375×812` When อ่าน `boundingBox` ของ **`[data-slot="field"]` ที่ครอบ control แต่ละตัว** (`page.getByTestId(t).locator("xpath=ancestor::*[@data-slot='field'][1]")` — ไม่ใช่ `<input>` เพราะ
      `InputGroupInput` เป็น `flex-1` ข้าง addon และ checkbox กว้าง 16px) Then เรียงตามลำดับ DOM แถวละช่อง: `Field` ถัดไป `top >=` `bottom` ของ `Field` ก่อนหน้า, ทุก `Field` `left` เท่ากัน (±1px)
      และกว้างเท่ากัน (±1px) — **ยกเว้นแถว checkbox** (`billing-address-checkbox`: ตรวจแค่ `left` และลำดับ ไม่ตรวจความกว้าง), `scrollWidth <= innerWidth`;
  (2) Given viewport `768×1024` และ `1280×800` Then ทุกคู่ในตารางกฎ 37b (`a`, `b` = กล่อง `[data-slot="field"]` แบบข้อ 1; ความสูงเทียบที่กล่อง control — `<select>`/`<input>`/`InputGroup`): `|a.top - b.top| <= 1`, `b.left >= a.right`, ความสูง control เท่ากัน (±1px) และ `<t>-label` ของทั้งคู่ `top` เท่ากัน (±1px); ช่องที่ไม่อยู่ในคู่ไม่มี control อื่นที่ `top` เท่ากัน;
  (3) Given viewport `767×1024` Then เหมือนข้อ (1) (ขอบ breakpoint `md`); static (ใน `sfui-13-form-guard.unit.spec.ts`): container ของช่องกรอกในไฟล์ของตาราง inventory ไม่มี variant breakpoint ของ starter
  (`2xsmall:`/`xsmall:`/`small:`/`medium:`/`large:`/`xlarge:`/`2xlarge:`) และไม่มี `grid-cols-2`/`grid-cols-[…]` ที่ไม่มี prefix `md:` (ยกเว้น container ระดับฟอร์มที่ระบุใน "ไม่มีคู่" ของตาราง)
- AC-38 (SFUI-14, กฎ 38) ☑ #612 e2e ใหม่ `e2e/sfui-14-autofill-border.spec.ts` (Chromium เต็ม — `channel: "chromium"`): (1) Given `/<cc>/account` (login) When จำลอง cascade ของ `:-webkit-autofill` บน `email-input`/`password-input`
  (สำเนากฎ autofill ทุกข้อใน layer และตำแหน่งเดิม แทน pseudo-class ด้วย attribute selector specificity เท่ากัน — Chrome autofill ช่องรหัสผ่านผ่าน CDP ไม่ได้) Then ขอบทั้งสี่ด้าน (ความกว้าง + สี) ของ
  `[data-slot=input-group-control]` (border-0) และ `Input` เท่าสถานะปกติ, computed `box-shadow` ของ `[data-slot=input-group-control]` และ `Input` เท่าสถานะปกติ (ไม่มีพื้นขาว inset ทับขอบ `InputGroup`),
  เมื่อโฟกัส: `box-shadow` ของ control และ ring ของ `InputGroup`/`Input` (spread 3px) เท่าตอนโฟกัสในสถานะปกติ; กฎ autofill ใน CSS ที่โหลดไม่มี property `border*`/`box-shadow` และยังมี `-webkit-text-fill-color` + `transition`;
  (2) Given ฟอร์ม register When Chrome autofill ที่อยู่จริงผ่าน CDP `Autofill.trigger` (ชื่อ/นามสกุล/อีเมล/เบอร์) Then ทุกช่องที่ `:-webkit-autofill` ขอบและ `box-shadow` เท่าสถานะปกติ, พื้น (`background-color`) alpha 0
  เท่าสถานะปกติ (ไม่เป็นสีฟ้าของ autofill) และเมื่อโฟกัส `email-input` ring เท่าตอนโฟกัสในสถานะปกติ
- AC-39 (SFUI-14, กฎ 38b) ☑ #612 (1) unit `src/styles/keyframes.test.ts`: ชื่อ `@keyframes` ใน `globals.css` ไม่ซ้ำกับของ `tw-animate-css/dist/tw-animate.css` (ไม่มี `enter`/`exit`); (2) e2e ใหม่ `e2e/sfui-14-menu-animation.spec.ts`:
  Given หน้าแรก When คลิก `nav-menu-button` Then ทุกเฟรมระหว่าง animation ของ `nav-menu-popup` (animationName `enter` ของ tw-animate-css) computed transform เป็น `matrix(1, 0, 0, 1, tx, 0)` (เลื่อนอย่างเดียว ไม่ scale) และมีเฟรมที่ `tx < 0` (เข้าจากซ้าย)

### Test plan
| ชนิด | AC |
|---|---|
| static (`test:e2e:unit`) | AC-26, AC-35 (+ AC-5, AC-19 เดิม) |
| unit (Vitest + jsdom) | AC-27, AC-30, AC-31 |
| e2e (Playwright) | AC-28, AC-29 (ที่แก้), AC-32, AC-33, AC-34, AC-37, AC-38, AC-39 + ชุดเดิม (กฎ 27a) |
| reviewer | AC-29 (รายการไฟล์), AC-36 |
qa: `*` ห่างข้อความ label ~8px (`FieldLabel` = `flex gap-2` ของ shadcn) และช่องสูง 36px เป็น default — ไม่บันทึกเป็น defect (กฎ 28, 35) · qa เก็บ evidence ทุก task ยกเว้น SFUI-13: screenshot ก่อน/หลังของฟอร์มในขอบเขต ≤ 5 รูป (11a: login + checkout ที่อยู่ 1280/390; 11b: error ใต้ช่อง; 12x: ฟอร์มของกลุ่ม) — `docs/evidence/storefront-forms/<task>/`;
builder รัน e2e **ทุก** spec ที่อ้างหน้าที่แตะ (grep path/testid ใน `apps/storefront/e2e/`) ก่อน push

### Tasks (รอบ 48)
เจ้าของไฟล์: task เดียวต่อไฟล์ ยกเว้นไฟล์ที่แก้**ตามลำดับ stack**: `common/components/input/index.tsx` + `input.test.tsx` + `native-select/index.tsx` (11a → 11b), `profile-billing-address` (11a แค่ `h-12` → 12a),
`sfui-8-floating-label.spec.ts` (11a → 12c) · ไฟล์ในกลุ่มขนาน (12a ∥ 12b ∥ 12c) ไม่ซ้ำกัน · LOC ไม่นับไฟล์ที่ CLI สร้างและ `shadcn-ui.json`

| Task | งาน — ไฟล์ที่เป็นเจ้าของ | AC | Depends | ∥ | LOC |
|---|---|---|---|---|---|
| SFUI-11a | ☑ #605 — component กลาง (กฎ 28–31, 34–36): `shadcn add field input-group` (`src/components/ui/{field,separator,input-group,textarea}.tsx`), `e2e/support/shadcn-ui.json`; เขียนใหม่ `common/components/input/index.tsx` (Field, `useId`, `*`, placeholder, `InputGroup` รหัสผ่าน), `common/components/native-select/index.tsx` (prop `label`/`id` + `placeholder={false}` ไม่ render option ว่าง — กฎ 31a + class ตาม shadcn + `h-9`), `common/components/checkbox/index.tsx` (horizontal, `useId`), `checkout/components/country-select/index.tsx` (label `ประเทศ`, เลิก `h-12`), `account/components/profile-billing-address/index.tsx` (เฉพาะเลิก `h-12`); unit ใหม่ `common/components/input/input.test.tsx`; e2e ใหม่ `sfui-11-form-field.{spec,unit.spec}.ts`; แก้ e2e ตาม AC-29 (ส่วนของ 11a) | AC-26–AC-29, AC-36 | PR เอกสารรอบ 48 (stack) | — | ~450 (e2e เดิมต้องแก้ใน PR เดียวกันให้เขียว; เกิน ~500 หยุดแจ้ง planner) |
| SFUI-11b | ☑ #606 — error ระดับช่อง (กฎ 32): ใหม่ `src/lib/util/field-validation.{ts,test.ts}`; `input/index.tsx` + `native-select/index.tsx` (prop `error`/`description`, `onInvalid`, `aria-invalid`/`aria-describedby`, focus ช่องแรก, ล้างเมื่อ valid); เพิ่มใน `input.test.tsx`; e2e ใหม่ `sfui-11b-field-errors.spec.ts` | AC-30–AC-33, AC-36 | SFUI-11a (stack) | — | ~300 |
| SFUI-12a | ☑ #607 — account (ตาราง inventory 12a): `account/components/{login,register,profile-name,profile-phone,profile-password,profile-billing-address}/index.tsx`, `account/components/address-card/{add-address,edit-address-modal}.tsx` (placeholder, label ประเทศของที่อยู่ใบเสร็จ, `tel`, การจัดวางกฎ 37); e2e ใหม่ `sfui-12a-account-forms.spec.ts` | AC-33, AC-34, AC-36, AC-37 | SFUI-11b (stack) | ∥ 12b, 12c | ~300 |
| SFUI-12b | ☑ #608 — checkout (ตาราง inventory 12b): `checkout/components/{shipping-address,billing_address,addresses,discount-code}/index.tsx` (**`discount-code` เลิก import `@/components/ui/input` ตรง → ใช้ `common/components/input` พร้อม `label="โค้ดส่วนลด"`**; `ui/label` ที่ครอบ `add-discount-button` คงไว้ — กฎ 19; คง `id="promotion-input"`, `name="code"`, testid เดิม — AC-35), `checkout/components/error-message/index.tsx` (prop `id` ไม่บังคับ — ใช้ผูก `promotion-error`), การจัดวางกฎ 37; e2e ใหม่ `sfui-12b-checkout-forms.spec.ts` | AC-33, AC-34, AC-36, AC-37 | SFUI-11b (stack) | ∥ | ~250 |
| SFUI-12c | ☑ #609 — returns + group buy + affiliate (ตาราง inventory 12c): `returns/components/return-request-form/index.tsx`, `group-buy/components/group-page/group-join.tsx` (select สามตัว → `NativeSelect` + label โดยชุด option เท่าเดิม — กฎ 31a; `group-selection-quantity` คงเดิม), `affiliate/components/auth-forms/index.tsx` (ไม่ต้องแก้โค้ด — ใช้ `Input` ของ 11a อยู่แล้ว; ตรวจด้วย e2e); e2e ใหม่ `sfui-12c-feature-forms.spec.ts`; แก้ `sfui-9e-font.spec.ts` + ขั้น group buy ของ `sfui-8-floating-label.spec.ts` (AC-29) | AC-29, AC-33, AC-34, AC-36 | SFUI-11b (stack) | ∥ | ~250 |
| SFUI-13 | ☑ #610 — guard (กฎ 26, 28, 37): ใหม่ `e2e/sfui-13-form-guard.unit.spec.ts` (allow-list ตามกฎ 26 เป็นค่าคงที่ใน test + static ของ AC-37 ข้อ 3) | AC-35, AC-36, AC-37 (static) | SFUI-12a, 12b, 12c | — | ~120 |
| SFUI-14 | ☑ #612 — defect owner 2026-11-28 (กฎ 38): `src/styles/globals.css` ลบ `border` และ `-webkit-box-shadow` ออกจากกฎ `:-webkit-autofill` ของ starter (คง text-fill + transition) และลบ `--animate-enter`/`--animate-leave` + `@keyframes enter`/`leave` ของ starter (กฎ 38b); e2e ใหม่ `sfui-14-autofill-border.spec.ts`, `sfui-14-menu-animation.spec.ts`; unit ใหม่ `src/styles/keyframes.test.ts` | AC-38, AC-39 | SFUI-11a | — | ~300 |

ลำดับ: SFUI-11a → SFUI-11b → (12a ∥ 12b ∥ 12c) → SFUI-13 · merge จริงตามลำดับนี้ทีละตัว (sync `origin/develop` + CI เขียวก่อนแต่ละตัว)
- **stack** (วิธีเดียวกับรอบ 44–45 — owner อนุญาต 2026-11-27, Q5): 11a แตกจาก branch เอกสาร `docs/storefront-form-fields`, 11b จาก 11a, 12a/12b/12c จาก 11b, 13 จาก branch ที่รวม 12a..12c → เปิด PR ทั้งชุดตอนท้าย (base = `develop`)
- ~~**release v0.4.0 (#603) พักจนรอบ 48 merge ครบ** (owner 2026-11-27) — ระหว่าง 11a merge ถึง 12c merge หน้าตาฟอร์มผสม จึงไม่ release กลางรอบ~~ สิ้นสุดแล้ว — merge ครบ 2026-11-27 (#605 → #610)
- ถ้า `shadcn@4.23.1 add field`/`input-group` ต้องการ dependency ใหม่ หรือ registry ต่างจากที่ ADR-032 บันทึก (`label`+`separator`, `button`+`input`+`textarea`) → หยุดแจ้ง planner

## ส่วน select + ที่อยู่ไทย (รอบ 49 — owner 2026-11-28, ก่อน release v0.4.0)
Status: done — SFUI-15..18c ☑ (#614–#622, merge 2026-11-28) · AC-40..54 ☑ (qa ปลาย stack `34d1be28` ไม่พบ defect — `docs/evidence/storefront-select/SFUI-18c/REPORT.md`;
ภาพ evidence ของ 16a–18c อยู่ใน `docs/evidence/storefront-select/<task>/` ที่ commit มากับ PR #622 (QA ปลาย stack) ไม่ได้อยู่ใน PR ของแต่ละ task; ผล test ต่อ task `SFUI-*-tests.txt`)
· accepted (owner 2026-11-28 — ADR-033 accepted: D1 = ใช้ component ของ shadcn จาก CLI + ประกอบตามตัวอย่าง docs, D2–D5/D7 = ก, D6 = ข; Q-R49-1 = ก, Q-R49-2 = ข, Q-R49-3 = stack ได้,
Q-R49-4 = ตำบลบังคับกรอก) · release v0.4.0 (#603) ~~พักจนรอบ 49 + SFUI-14 (#612) merge ครบ~~ (owner 2026-11-28) สิ้นสุดแล้ว — merge ครบ 2026-11-28 → #603 พร้อมให้ owner merge/tag
· **#612 (SFUI-14) แก้ spec 09 ด้วย** (เพิ่มกฎ 38 + 38b และ AC-38, AC-39 ในส่วนฟอร์มรอบ 48) — **เลขของรอบ 49 จึงเลื่อนหนีแล้ว: กฎ 39–57, AC-40–AC-54**;
PR ที่ merge ทีหลัง (เอกสารรอบ 49 หรือ #612) sync `origin/develop` แล้วเก็บทั้งสองฝั่งของ spec 09 (ส่วนรอบ 49 อยู่หลังส่วนที่ #612 แก้ทั้งหมด)
Goal (owner's words, 2026-11-28): (1) "ปรับพวก select เช่น ช่อง จำนวน และอื่นๆ ให้ใช้ shadcn อย่าใช้ native" — ทุก `<select>` ของ storefront รวมที่รอบ 48 ตัดออก (Q3: จำนวนบน PDP/ตะกร้า);
(2) ฟอร์มที่อยู่ทุกจุดเพิ่มช่อง **ตำบล/แขวง** ใช้ field `address_2` ของ Medusa (ไม่แก้ backend/migration) และเรียงช่องแบบที่อยู่ไทย: บ้านเลขที่/หมู่/ซอย/ถนน (`address_1`) → ตำบล/แขวง (`address_2`)
→ อำเภอ/เขต (`city`) → จังหวัด (`province`) → รหัสไปรษณีย์ (`postal_code`)
Out of scope: autocomplete ที่อยู่จากรหัสไปรษณีย์ (owner ไม่อนุมัติ) · ตัวเลือกภูมิภาค `layout/country-select` และ `checkout/address-select` (เป็น Radix อยู่แล้ว — ไม่แตะยกเว้นการแสดง `address_2` กฎ 57) ·
`<select>` ใน iframe ของ Stripe · `apps/backend/**` · `src/components/ui/*`, `globals.css` (SFUI-14 #612 เป็นเจ้าของ), `package.json`/lockfile · error ราย field จาก server (backlog เดิม)
ทางเลือก select: ADR-033 (accepted) · ที่อยู่ไทย: owner ตัดสิน field (`address_2`) และบังคับกรอกแล้ว จึงไม่มี ADR

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| select ของ storefront | ไม่มี (starter ใช้ `<select>` native) — shadcn registry 4.23.1: `select` (Radix), `field`, `label` **ติดตั้งด้วย CLI แล้ว** ใน `ui/`; `native-select` (native — ไม่ใช้), `combobox` (Base UI — dependency ใหม่ ขัด ADR-030), `form` (react-hook-form + zod — ไม่ใช้ Q-R49-6) | **ใช้** `ui/select` + `ui/field` + `ui/label` ตรงที่ผู้เรียก ประกอบตามตัวอย่าง docs (ADR-033 D1) — ยืนยันตรง registry ด้วย `add --dry-run --diff` ไม่มี component กลางใหม่ |
| ส่งค่าใน `<form>` / `required` | Radix render `<select>` ซ่อนที่มี `name`/`required`/`disabled`/`autoComplete` | ใช้ตามนั้น (กฎ 42) |
| error ระดับช่องของ select | shadcn docs: ใส่ `Field data-invalid` + `SelectTrigger aria-invalid` เอง — ไม่มี validation | **custom เล็ก**: ขยาย `useFieldError` เดิม (กฎ 43) |
| ตำบล/แขวง | Address ของ Medusa (cart/order/customer) มี `address_1`, `address_2`, `city`, `province`, `postal_code` | **ใช้ `address_2` as-is** (owner) — ไม่ใช้ `metadata`, ไม่ migration |
| ส่งที่อยู่ให้ Stripe | `payment-button` ส่ง `line2 = address_2`, `state = province` อยู่แล้ว | as-is |
| อีเมลแจ้งคำสั่งซื้อ | ไม่มี template ที่ render ที่อยู่ใน `apps/backend/src/subscribers` (ตรวจ 2026-11-28) | none |
| plugin จาก medusajs.com/integrations | ไม่มี UI storefront/ที่อยู่ไทย | — |

Data model / Workflows / API routes: none · Admin UI: none (dashboard ของ Medusa แสดง `address_2` เป็น "Address 2" ตามเดิม) · Storefront pages: ไม่มีหน้าใหม่

### Inventory `<select>` (ณ `58e2436a`) — control 11 ตัว, task เจ้าของ
| Task | ไฟล์ใน `src/modules/` (หน้า) | testid | ข้อมูล / พฤติกรรม |
|---|---|---|---|
| 16d | `products/components/product-actions/index.tsx` (PDP) | `product-quantity-select` | `<select name="quantity">` ในฟอร์ม POST `/<cc>/cart/add` (no-JS — spec 01 กฎ 59); controlled `qty`; disabled เมื่อหมด/กำลังเพิ่ม; option `pdpQuantityOptions` (จำกัดสิทธิ์ flash) |
| 16c | `cart/components/cart-item-select` ← `cart/components/item` (`/cart`) | `product-select-button` | ไม่อยู่ใน `<form>`; controlled `item.quantity`; เปลี่ยน → server action `updateLineItem` ทันที; option ว่าง disabled `เลือก...` + `cartQuantityOptions` |
| 16a | `returns/components/return-request-form` (ขอคืนสินค้า) | `return-item-quantity`, `return-item-reason` (ต่อแถว) | `NativeSelect` ใน `<form action>` (`useActionState`); `name` `quantity:<line>`/`reason:<line>`; uncontrolled `defaultValue` + remount ด้วย `key`; placeholder `จำนวน`/`เลือกเหตุผล` |
| 16a | `group-buy/components/group-page/group-join.tsx` (`/g/<token>`) | `group-quantity`, `group-address-select`, `group-shipping-option` | `NativeSelect` ไม่อยู่ใน `<form>`; controlled; `placeholder={false}` สองตัวแรก, `เลือกวิธีจัดส่ง` ตัวที่สาม; disabled ขณะ `busy` |
| 16b | `account/components/profile-billing-address` (`/account/profile`) | `billing-country-code-select` | `NativeSelect` `name="country_code"` `required` uncontrolled; option `เลือก...` + `<option value="">-</option>` + ประเทศ |
| 16b | `checkout/components/country-select` ← `checkout/components/{shipping-address,billing_address}` (`/checkout?step=address`) | `shipping-country-select`, `billing-country-select` | controlled + `required` + `autoComplete="country"`; คงค่าหลัง form reset (spec 01 กฎ 110d — hack `defaultSelected`) |
| 16b | `checkout/components/country-select` ← `account/components/address-card/{add-address,edit-address-modal}` (`Dialog`) | `country-select` | uncontrolled (`defaultValue` ใน edit) + `required` |

ไม่ใช่ `<select>`: ตัวเลือกสินค้า (`option-select` = radio + label), sort/filter (`RadioGroup`), `group-selection-quantity` (`<input type="number">`) · ไม่มี select ตัวใดที่เปลี่ยนแล้ว navigate
(ตัวเลือกภูมิภาค `layout/country-select` เป็น Radix แล้ว) · e2e ใช้ `selectOption` กับ select ของเรา ~47 ครั้ง/25 ไฟล์ (+ `toHaveValue`/อ่าน `<option>` ~18 จุด) — รวม `support/stripe.ts` ~บรรทัด 116 (`shipping-country-select` ของเรา — เปลี่ยนใน 16b);
`fillCard` ในไฟล์เดียวกัน (~บรรทัด 158) เป็น select ใน iframe ของ Stripe (ไม่แตะ)

### Business rules — select (ต่อจากกฎ 38/38b ของ SFUI-14 #612; ADR-033)
39. ขอบเขต = ทุก control ในตาราง inventory; หลัง SFUI-17 ไม่มี `<select` ใน JSX ของ `src/modules/**`, `src/app/**` และไม่มี `common/components/native-select`, `cart/components/cart-item-select`
40. (ADR-033 D1 — owner: "ทุก component ที่มีอยู่แล้วใน shadcn ให้ใช้คำสั่ง add ของ shadcn … อย่าสร้างหรือประกอบเองโดยไม่จำเป็น")
    (a) component: `select`, `field`, `label` ใน `ui/` (มีแล้ว) — SFUI-15 รัน `pnpm dlx shadcn@4.23.1 add select --dry-run --diff`, `… add field …`, `… add label …` ทีละตัวต้องได้ "No changes."
        (ไม่ตรง → `add <name> --overwrite` + hash ใน `shadcn-ui.json`, ไม่รับการแก้ `package.json`/lockfile/`globals.css` — กฎ 3); **ไม่สร้าง component กลางใหม่** (ไม่มี `SelectField`/wrapper)
    (b) ผู้เรียกประกอบตรงที่ใช้ตามตัวอย่าง docs ของ shadcn: `Field` (`data-invalid` เมื่อ error) → `FieldLabel htmlFor={id}` (+ `<span aria-hidden="true">*</span>` เมื่อ `required` — กฎ 30) → `Select`
        (`name`, `required`, `disabled`, `autoComplete`, `value`/`onValueChange` หรือ `defaultValue`) → `SelectTrigger id={id} data-testid="<t>" data-value={ค่าปัจจุบัน} aria-invalid` →
        `SelectValue placeholder="…"` (children = ข้อความของ**ค่าปัจจุบัน** → HTML จาก server มีข้อความ) → `SelectContent data-testid="<t>-options"` → `SelectItem value data-testid="<t>-option" data-value={value}` →
        **Radix 2.4.1: `SelectValue` ที่มี children แสดง children ตายตัว** → ผู้เรียกทุกจุดต้องรู้ค่าปัจจุบัน: controlled ใช้ `value` ของตัวเอง; แบบที่เดิม uncontrolled
        (คืนสินค้า `quantity:`/`reason:`, `billing-country-code-select`, `country-select` ใน add/edit address) เก็บค่าปัจจุบันใน state จาก `onValueChange` (เริ่มจาก `defaultValue`;
        ยังส่ง `defaultValue` + `name` ให้ `Select` ตามเดิม) แล้วคำนวณ children และ `data-value` ของ trigger จาก state นั้น — ข้อความบน trigger ต้องตรงค่าใน `FormData` เสมอ;
        `FieldError` (กฎ 43); `id` จาก `useId()`; ไม่มี label ที่มองเห็น → ไม่มี `Field` และ `SelectTrigger aria-label` ไทย; className ที่ส่งเข้า part ของ `ui/` เป็น layout เท่านั้น (`w-full`/`w-auto`) — กฎ 28
    (c) **(ข้อ (2) และ (3) — `CountrySelect` + กัน reset ทับค่าประเทศ — แทนด้วยรอบ 50 กฎ 70: ลบพร้อมช่องประเทศใน SFUI-20b; (1) และ (4) ยังมีผล)**
        **ส่วนที่เขียนเองได้ — เท่านี้** (ADR-033 ข้อ 2): (1) error ระดับช่อง = ขยาย `useFieldError` เดิมใน `common/components/input/index.tsx` (กฎ 43); (2) กัน form reset ทับค่า controlled
        ใน `checkout/components/country-select` (กฎ 42 — ผู้ใช้เดียว ไม่แยก hook); (3) `CountrySelect` คงไว้เป็น component ของโดเมน (แปลง `region.countries` เป็น `SelectItem`, ผู้ใช้ 4 ฟอร์ม);
        (4) helper e2e (กฎ 48) — ห้ามมี helper/hook/component อื่นสำหรับ select (reviewer ตรวจ; แยกเป็น helper ได้เมื่อมีผู้ใช้จริง ≥ 2 และระบุเหตุผลใน PR)
41. **(ส่วนประเทศ — placeholder `เลือกประเทศ`, option ของ `billing-country-code-select` — แทนด้วยรอบ 50 กฎ 70 เมื่อ SFUI-20b merge)** (D2) ค่า `""` = ยังไม่เลือก แสดง placeholder (trigger มี `data-placeholder`); item = option เดิมที่ value ไม่ว่าง ลำดับ/ข้อความ/disabled เดิม; placeholder เดิมคงข้อความ
    (`เลือก...`, `เลือกประเทศ`, `จำนวน`, `เลือกเหตุผล`, `เลือกวิธีจัดส่ง`); `<option value="">-</option>` ของ `billing-country-code-select` ตัดออก; `placeholder={false}` เลิกใช้ (ช่องที่ไม่เคยมี option ว่างมีค่าเสมอ)
42. **(ท่อน "controlled คงค่าปัจจุบันเมื่อฟอร์ม reset … กันใน `CountrySelect`" แทนด้วยรอบ 50 กฎ 70 — ไม่มี select ประเทศแล้ว (SFUI-20b); ส่วนอื่นยังมีผล)** (D4) ใน `<form>`: `FormData` ชื่อ/ค่าเดิม (กฎ 13/33a) ผ่าน select ซ่อนของ Radix (`name`, `required`, `disabled`, `autoComplete`); uncontrolled ใช้ `defaultValue`;
    **controlled คงค่าปัจจุบันเมื่อฟอร์ม reset** (React 19 reset หลัง action — spec 01 กฎ 110d): `onValueChange` ของผู้เรียกไม่ถูกเรียกจาก reset — กันใน `CountrySelect` (controlled ในฟอร์มมีเฉพาะ
    ประเทศของ checkout); เลิก hack `defaultSelected`; `onValueChange(value: string)` แทน `onChange` แบบ event (ผู้เรียกปรับเอง)
43. (D3 — แทนกฎ 32 ส่วน `<select>`) `useFieldError` (export เดิม) ขยายให้รับ select: `invalid` ของ select ซ่อน (listener แบบ capture บน element ของ `Field`) → `preventDefault()`,
    `<t>-error` (`FieldError`) = `fieldErrorMessage(validity, { label, control: "select" })` (`กรุณาเลือก<label>`), `Field data-invalid` + `SelectTrigger aria-invalid="true"` (ตาม docs) + `aria-describedby` อ้าง id ของ error,
    focus trigger ของช่องแรกที่ผิดตามลำดับ DOM (กฎ 32c); ค่าเปลี่ยนจน valid → error/`aria-invalid` หาย; prop/ค่า `error` ของผู้เรียกแสดงแบบเดียวกัน; ไม่เขียน logic ข้อความซ้ำ
    (ใช้กับ select ที่ `required` ทุกตัว: ประเทศ 4 ฟอร์ม + `billing-country-code-select` — **รายการนี้แทนด้วยรอบ 50 กฎ 70** (select ประเทศถูกลบใน SFUI-20b); `useFieldError` สำหรับ select ยังมีผลกับ select `required` ที่เหลือ/ที่เพิ่มในอนาคต)
44. (ยังมีผลกับ select ที่เหลือ — ตัวอย่างช่องประเทศไม่มีแล้วหลังรอบ 50 กฎ 70) a11y: trigger `role="combobox"` ชื่อที่เข้าถึงได้ = ข้อความ label (ไม่มี `*`) หรือ `aria-label`; `aria-required="true"` เมื่อ `required`; คีย์บอร์ดตามกฎ 12; disabled → trigger `disabled`
45. หน้าตา (ADR-033 ข้อ 3): trigger/กล่องรายการ = default ของ shadcn (`h-9` = 36px, `SelectContent` `item-aligned`) — **ยกเว้นกฎ 19/27** เฉพาะ trigger/กล่องรายการ/label ของ control ในตาราง inventory;
    ช่องในแถวเดียวกันสูงเท่ากัน (กฎ 35); PDP: label `จำนวน` เหนือ trigger (`Field` vertical เหมือน `group-quantity`); ตะกร้า: ไม่มี label ที่มองเห็น — `aria-label="จำนวน"`; การ์ดตะกร้า 375px ไม่ล้น (core-47)
46. มือถือ (Q-R49-1 = ก, owner 2026-11-28): popover ของ Radix ทุกอุปกรณ์; แตะ trigger แล้ว `<t>-options` อยู่ในจอทั้งกล่อง เลือกได้ และหน้าไม่ล้นแนวนอน (AC-17)
47. no-JS (Q-R49-2 = ข, owner 2026-11-28): `Select` ของ PDP **ไม่มี `name`** (โหมด JS ส่งจำนวนผ่าน `addToCart` ไม่ใช้ `FormData`) → ฟอร์ม no-JS ไม่ส่ง `quantity` → route `/<cc>/cart/add`
    ได้จำนวน 1 จาก `clampLineItemQuantity` (มีอยู่แล้ว — ไม่แก้ route); ปิด JS แล้ว trigger แสดง `1` แต่เปิดไม่ได้; ไม่มี native fallback; ช่องอื่นไม่รองรับการปิด JS (กฎ 32f ไม่ใช้กับ select)
    (a) **ประกาศการแทนถ้อยคำ (ไม่แก้ไฟล์ spec 01 — แบบเดียวกับกฎ 27c; มีผลตั้งแต่ SFUI-16d merge)**:
        - spec 01 **กฎข้อ 59** — "ทั้งโหมด JS และฟอร์ม no-JS" → "โหมด JS; ฟอร์ม no-JS ส่งจำนวน 1 เสมอ (ไม่มีตัวเลือกเมื่อปิด JS)" (การส่งจำนวนข้าม login ตาม CORE-14b ยังมีผล)
        - spec 01 **AC-44** — "บน PDP ที่เลือก quantity 3 … Then cart มี line ของ variant นั้น `quantity=3`" → "กด Add to cart บน PDP (ไม่เลือกจำนวน) … URL มี `add_variant=` และ**ไม่มี** `add_quantity` (`loginPathForAddToCart` ใส่เฉพาะ quantity > 1),
          HTML ไม่มี `name="add_quantity"` … login แล้ว cart มี `quantity=1`"
        - spec 01 **AC-94** — ท่อน no-JS "เลือก 2 แล้ว submit และ login Then cart มี qty 2" → "submit (ไม่เลือกจำนวน) และ login Then cart มี qty 1"; ท่อน JS (เลือก 3 → qty 3) ยังมีผล
48. e2e (D7): helper `e2e/support/select.ts` — `chooseOption(trigger, value)` (อ่าน testid ของ trigger, คลิกซ้ำจน `aria-expanded="true"` แล้วคลิก `<t>-option[data-value=…]` ใน `<t>-options`,
    รอ `data-value` ของ trigger เปลี่ยน — option `{ waitValue: false }` ไม่รอ: ใช้ได้ทั้งกรณี server ปฏิเสธค่า (controlled ที่ค่าคงเดิม เช่น จำนวนในตะกร้าเมื่อ stock ไม่พอ/ต้อง login ใหม่ — SFUI-16c) และกรณีผู้เรียกรอผลของ server เอง (**แก้ในรอบ 50 — SFUI-22 ตาม review**) ผู้เรียก assert ผลเอง),
    `expectSelected(trigger, value)` (`data-value`), `selectOptions(trigger)` → `{ placeholder, options: [value, ข้อความ, disabled][] }` (เปิด-อ่าน-`Escape`);
    หาด้วย testid เท่านั้น (ไม่ใช้ `getByRole`/`getByText`/`selectOption`); loop "เลือกซ้ำจน hydrate" เดิมถูกแทนด้วย helper
49. แก้ e2e เดิมได้เฉพาะบรรทัดที่โต้ตอบ/อ่าน select: `selectOption` → `chooseOption`, `toHaveValue` บน testid ของ select → `expectSelected`, ตัวอ่าน `<option>`/`locator("option")` → `selectOptions`,
    `xpath=..` ของ select ในตะกร้า (core-19c) → trigger; ค่าที่คาดของ AC-34 เปลี่ยนตามกฎ 41; assertion ผลทางธุรกิจคงเดิม — ยกเว้น no-JS ของ core-14b (spec 01 AC-44) และ core-24 (spec 01 AC-94)
    ที่เปลี่ยนตามกฎ 47a (ลบ `selectOption`, คาดจำนวน 1); `support/stripe.ts` `fillCard` (iframe ของ Stripe) คง `selectOption`
50. testid เดิมคงที่ (อยู่บน trigger); testid ใหม่ `<t>-options`, `<t>-option` (+ `<t>-label`/`<t>-error` กฎ 29) ไม่ชน baseline; ข้อความไทยของ baseline คงอยู่ (กฎ 10); `aria-label` ใหม่เป็นไทย
51. ไม่แก้ `src/components/ui/*` ด้วยมือ (ถ้า `--dry-run --diff` ไม่ตรง ใช้ `add --overwrite` เท่านั้น — กฎ 40a), `globals.css`, `package.json`/lockfile, `apps/backend/**`; ไม่ add `native-select`/`combobox`/`form`

### Business rules — ที่อยู่ไทย (owner 2026-11-28)
52. ตำบล/แขวง = `address_2` ของ Medusa ทุกที่ (cart shipping/billing, ที่อยู่ของลูกค้า, ที่อยู่ใบเสร็จในโปรไฟล์ = ที่อยู่ของลูกค้า); ช่องใหม่ใน checkout: `name` `shipping_address.address_2` testid `shipping-address-2-input`,
    `billing_address.address_2` testid `billing-address-2-input` (testid เดียวกับช่องของ `profile-billing-address` — คนละหน้า); ช่องบัญชีเดิม (`address-2-input`, `billing-address-2-input`) เปลี่ยน label เป็นตำบล
53. **(ช่อง "ประเทศ" ในลำดับ DOM แทนด้วยรอบ 50 กฎ 70 — เป็น hidden `th` ไม่ render (SFUI-20b); จังหวัดบังคับตามกฎ 69)** label/ลำดับ DOM ในทั้ง 5 ฟอร์ม (checkout `shipping-address`, `billing_address`, บัญชี `add-address`, `edit-address-modal`, `profile-billing-address`):
    ชื่อ → นามสกุล → บริษัท → **`บ้านเลขที่ หมู่ ซอย ถนน`** (`address_1`, placeholder `เช่น 99/1 หมู่ 2 ซ.สุขุมวิท 3 ถ.สุขุมวิท`, `autoComplete="address-line1"`) →
    **`ตำบล/แขวง`** (`address_2`, `autoComplete="address-level3"`) → `เขต/อำเภอ` (`city` — ข้อความเดิม) → `จังหวัด` → `รหัสไปรษณีย์` → ประเทศ → (อีเมล/เบอร์โทรศัพท์ตามฟอร์มเดิม);
    label เดิม `ที่อยู่` (ช่อง `address_1`) และ `อาคาร ห้อง ฯลฯ` เลิกใช้ — `e2e/support/sfui-baseline.json` แก้ได้**เฉพาะ** 3 ข้อความ: `ที่อยู่` (ลบเมื่อ AC-5 ไม่พบแล้ว), `อาคาร ห้อง ฯลฯ` (ลบ),
    `MISSING_ADDRESS_MESSAGE` (ค่าใหม่ตามกฎ 55) + เพิ่ม testid `shipping-address-2-input` (รายการเดียวกับ AC-54)
54. **(แถว "ประเทศ" แทนด้วยรอบ 50 กฎ 70 — ไม่มีช่องแล้ว; gap ระหว่างช่องเป็น `gap-4` ตามกฎ 73)** การจัดวาง (แทนแถวที่อยู่ของตารางกฎ 37b): ≥ 768px คู่ **ชื่อ–นามสกุล, ตำบล/แขวง–เขต/อำเภอ, จังหวัด–รหัสไปรษณีย์** (`md:grid-cols-2`; เลิก `md:grid-cols-[144px_1fr]`)
    + checkout `shipping-address` อีเมล–เบอร์โทรศัพท์ (เดิม); บริษัท, บ้านเลขที่…, ประเทศ, เบอร์โทรศัพท์ (billing/บัญชี) แถวละช่อง; < 768px แถวละช่อง (กฎ 37a) — คู่ ที่อยู่–บริษัท, ประเทศ–จังหวัด,
    รหัสไปรษณีย์–เขต/อำเภอ, จังหวัด–ประเทศ ของรอบ 48 ยกเลิก
55. **(`REQUIRED_ADDRESS_FIELDS` และ `MISSING_ADDRESS_MESSAGE` แทนด้วยรอบ 50 กฎ 69 — เพิ่ม `province` + ข้อความใหม่ เมื่อ SFUI-20a merge; ส่วน "ข้อมูลเดิมยังใช้ได้" ยังมีผล)** บังคับกรอก (Q-R49-4 — owner 2026-11-28: บังคับ): ช่องตำบล `required` ทั้ง 5 ฟอร์ม และ `REQUIRED_ADDRESS_FIELDS` เพิ่ม `address_2` (ช่องว่างล้วนถือว่าไม่กรอก — spec 01 กฎ 110b);
    `MISSING_ADDRESS_MESSAGE` = `กรุณากรอกชื่อ นามสกุล ที่อยู่ ตำบล/แขวง เขต/อำเภอ และรหัสไปรษณีย์ให้ครบ (ช่องที่มีแต่ช่องว่างถือว่ายังไม่ได้กรอก)`;
    **ข้อมูลเดิมที่ไม่มี `address_2` ยังใช้ได้**: order/ที่อยู่เดิมแสดงผลได้ (กฎ 57), group join ด้วยที่อยู่ที่บันทึกไว้ไม่ตรวจเพิ่ม, เลือกที่อยู่เดิมใน checkout → ช่องตำบลว่างแสดง error ระดับช่อง (กฎ 32) จนกรอก
56. การไหลของข้อมูล: `lib/data/cart.ts` `addressFrom` อ่าน `<prefix>.address_2` (ตัดช่องว่าง/zero-width เหมือนช่องอื่น) แทน `""`; `lib/util/compare-addresses.ts` และ
    `checkout/components/shipping-address` (`SAVED_ADDRESS_FIELDS`, state เริ่มต้น, `setFormAddress`) + `billing_address` (state) มี `address_2`; `lib/data/customer.ts`, `lib/data/group-join.ts`,
    backend `join-group.ts` และ `payment-button` (`line2`) มี `address_2` อยู่แล้ว — ไม่แก้
57. **(บรรทัด `"<COUNTRY>"` และ "บรรทัดประเทศของ `profile-billing-address`" แทนด้วยรอบ 50 กฎ 71 — ไม่แสดงประเทศ เมื่อ SFUI-20c merge; ลำดับบรรทัดที่อยู่ยังมีผล)** แสดงผลตามลำดับไทย: helper pure `src/lib/util/address-lines.ts` (ผู้ใช้ ≥ 2) คืน `[ "<address_1> <address_2> <city> <province> <postal_code>" (ข้ามช่องว่าง), "<COUNTRY>" ]`
    ใช้ที่ `checkout/components/addresses` (สรุปจัดส่ง/ใบเสร็จ 3 กล่อง), `checkout/components/shipping` (ข้อความที่อยู่), `order/components/shipping-details`, `checkout/components/address-select` (รายการ),
    การ์ด `edit-address-modal`, สรุป `profile-billing-address`, `group-join` (`addressLabel` = ชื่อ + บรรทัดแรก); ไม่มีจุลภาค/ช่องว่างซ้อนเมื่อช่องใดว่าง
    · บรรทัดประเทศของสรุปที่อยู่ใบเสร็จใน `profile-billing-address` คงแสดงชื่อเต็มของประเทศได้ (พฤติกรรมเดิม — reviewer SFUI-18a รับ; จุดอื่นแสดงรหัสประเทศตัวใหญ่)

### Acceptance criteria (ต่อจาก AC-39 ของ SFUI-14 #612)
- AC-40 (SFUI-15, กฎ 40b, 42, 44) ☑ #614 unit `src/modules/common/components/input/select-field-error.test.tsx` (render `Field` + `Select*` ของ `ui/` จริงตามโครงกฎ 40b ในไฟล์ test — ไม่มี component กลาง;
  polyfill jsdom; ไม่ mock primitive): `<t>-label` อยู่ก่อน trigger, trigger `role="combobox"` ชื่อ `ประเทศ`, `aria-required="true"`, `*` อยู่ใน `aria-hidden`; `renderToString` มีข้อความของค่าที่เลือก (children ของ `SelectValue`);
  ใน `<form>` เลือก item (คีย์บอร์ด) → `new FormData(form).get(name)` = ค่า และ trigger `data-value` = ค่า; `defaultValue` เข้า `FormData`;
  แบบ `defaultValue` + state จาก `onValueChange` (กฎ 40b): เลือก item อื่น → ข้อความของ trigger เปลี่ยนเป็นข้อความของ item นั้น และตรงกับค่าใน `FormData` (เทียบ item ที่มี `data-value` = ค่าใน `FormData`)
- AC-41 (SFUI-15, กฎ 43) ☑ #614 unit (ไฟล์เดียวกัน) — `useFieldError` กับ select: ช่อง `required` ว่างใน `<form>` → `form.requestSubmit()` ไม่ส่ง, event `invalid` `defaultPrevented`, `<t>-error` = `fieldErrorMessage` ของ select
  (`กรุณาเลือกประเทศ`), `Field` มี `data-invalid`, trigger `aria-invalid="true"` + `aria-describedby` มี id ของ `<t>-error`, `document.activeElement` = trigger; เลือกค่าแล้ว error หาย; สองช่องผิด → focus ช่องแรก;
  test เดิมของ `Input` ใน `input.test.tsx` ผ่านไม่แก้
- AC-42 (SFUI-15, กฎ 40a, 48, 51) ☑ #614 static `e2e/sfui-15-select.unit.spec.ts` + บันทึกใน PR: `--dry-run --diff` ของ `select`, `field`, `label` ได้ "No changes." (แนบผลใน PR); AC-19 ผ่าน;
  ไม่มีไฟล์ใหม่ใน `src/components/**` และ `src/modules/common/components/**` นอกจาก test (ไม่มี component กลางของ select); `e2e/support/select.ts` ไม่มี `getByRole`/`getByText`/`selectOption`
- AC-43 (SFUI-16a) ☑ #615 e2e: `core-20-return-request`, `core-20c/20d-return-window`, `core-55-return-receive`, `core-71-return-contact-store`, `group-buy-join`, `group-buy-ui-polish`, `core-32-shipping-profile-filter`,
  `sfui-12c-feature-forms`, `sfui-8-floating-label`, `sfui-9e-font` ผ่านโดยแก้ตามกฎ 49 เท่านั้น; ใหม่ `e2e/sfui-16-select.spec.ts` (ส่วน 16a): `return-item-quantity` เปิดด้วย `Enter`, `ArrowDown` + `Enter` เปลี่ยนค่า, `Escape` ไม่เปลี่ยน;
  เลือก `return-item-reason` แล้วข้อความบน trigger = ข้อความของ item ที่เลือก (กฎ 40b);
  trigger สูง 36px; `selectOptions` ของ `group-shipping-option` มี placeholder `เลือกวิธีจัดส่ง` และไม่มี item value ว่าง
- AC-44 (SFUI-16b) ☑ #616 (**ส่วนประเทศแทนด้วยรอบ 50 — AC-63; SFUI-20b ลบขั้นที่เลือก/ตรวจประเทศ**) e2e: checkout/บัญชีผ่านโดยแก้ตามกฎ 49 (`core-store`, `core-38`, `core-52`, `core-63`, `core-23c`, `ev-7c`, `ev-7d`, `thai-ui-checkout`, `affiliate-last-click`, `support/stripe.ts` (~บรรทัด 116 `shipping-country-select` — ไม่ใช่ `fillCard`),
  `sfui-11-form-field`, `sfui-11b-field-errors`, `sfui-12a/12b`, `core-4e/4g/4j`, `sfui-9a`) — โดยเฉพาะ: core-52 ค่าประเทศคงหลัง error ของ server (`expectSelected`), sfui-11b `shipping-country-select-error` = `กรุณาเลือกประเทศ`
  และ focus อยู่ที่ trigger, `billing-country-code-select` ไม่มี item `-` (กฎ 41); unit `core-52-address-form-state.test.ts` (controlled + `form.reset()` → ค่าไม่เปลี่ยน, `onValueChange` ไม่ถูกเรียก)
  และ `checkout-thai-polish.test.ts` (placeholder `เลือกประเทศ`) ปรับตาม `CountrySelect` ใหม่
- AC-45 (SFUI-16c) ☑ #617 e2e: `core-44`, `core-47`, `core-48`, `pay-18`, `core-14g`, `core-19c`, `core-42`, `flash-sale-fs15` (ตะกร้า), `fs-21` (ตะกร้า) ผ่านโดยแก้ตามกฎ 49; ใหม่ (ใน `sfui-16-select.spec.ts`):
  เลือก 2 ใน `product-select-button` → server action `updateLineItem` ถูกส่ง **1 ครั้ง** และ cart ใน backend จำนวน 2; trigger ชื่อที่เข้าถึงได้ `จำนวน`
- AC-46 (SFUI-16d, กฎ 47) ☑ #618 e2e: `core-24` (JS), `core-14b` (JS), `flash-sale-fs15` (PDP), `fs-21`, `fs-23`, `sfui-8-floating-label` (ป้าย PDP) ผ่านโดยแก้ตามกฎ 49;
  **no-JS (กฎ 47a)**: `core-14b` (spec 01 AC-44) — ไม่เลือกจำนวน กด `add-product-button` → URL มี `add_variant=` และไม่มี `add_quantity`
  (`lib/util/pending-add-to-cart.ts` `loginPathForAddToCart` ใส่เฉพาะ quantity > 1 — route/util ไม่แก้), HTML ของหน้า login ไม่มี `name="add_quantity"`, login แล้ว cart มี `quantity=1`;
  `core-24` (spec 01 AC-94) no-JS — เกณฑ์ URL/HTML เดียวกัน, submit แล้ว login → cart qty 1;
  ใหม่ (ใน `sfui-16-select.spec.ts`): ปิด JS → ไม่มี `select[name="quantity"]` ในหน้า และ `product-quantity-select` แสดง `1`; เปิด JS → `product-quantity-select` เป็น `button[role="combobox"]`, เลือก 3 แล้วเพิ่ม → cart qty 3
- AC-47 (SFUI-17, กฎ 39, 40c) ☑ #619 static (ขยาย `sfui-13-form-guard.unit.spec.ts`): ไม่มี `<select` ใน JSX ของ `src/modules/**`/`src/app/**`; ไม่มีไดเรกทอรี/การ import `common/components/native-select`, `cart/components/cart-item-select`;
  `ALLOW_LIST` ไม่มีรายการ `select`; ทุก `<SelectTrigger` ในไฟล์ของตาราง inventory มี `id` ที่ตรงกับ `htmlFor` ของ `FieldLabel` ในไฟล์เดียวกัน (ข้อความ expression เดียวกัน) หรือมี `aria-label`
  (แทนข้อตรวจ label ของ `NativeSelect` ใน `FIELD_COMPONENTS`); `selectOption(` ใน `e2e/**` มีเฉพาะใน `fillCard` ของ `support/stripe.ts` (select ใน iframe ของ Stripe)
- AC-48 (ทุก task select) ☑ #614–#622 reviewer: `git diff origin/develop --stat -- apps/backend apps/storefront/package.json pnpm-lock.yaml apps/storefront/src/styles/globals.css apps/storefront/src/components/ui` ว่าง;
  diff ของ e2e เดิมเปลี่ยนเฉพาะบรรทัดตามกฎ 49; AC-5, AC-17, AC-19 ผ่าน; e2e storefront ทั้งชุดผ่านใน CI
- AC-49 (SFUI-16b, 16c, กฎ 46) ☑ #616, #617 e2e ใน `sfui-16-select.spec.ts`: viewport 390×844 — แตะ `shipping-country-select` (**แทนด้วยรอบ 50: ใช้ select อื่นในฟอร์ม checkout ไม่ได้แล้ว → SFUI-20b ย้ายขั้นนี้ไปที่ `shipping-address-select` เมื่อมีที่อยู่ที่บันทึกไว้**) และ `product-select-button` → `<t>-options` มองเห็นและ boundingBox อยู่ในจอทั้งกล่อง, เลือก item ได้, `scrollWidth <= innerWidth`
- AC-50 (SFUI-18a, กฎ 56–57) ☑ #620 unit: `src/lib/util/address-lines.test.ts` ลำดับครบ/ข้ามช่องว่าง (ไม่มี `,` หรือช่องว่างซ้อน); `compare-addresses` ต่างกันแค่ `address_2` → `false`;
  `addressFrom` (ใน `core-63-address-invisible.test.ts`) ส่ง `address_2` ที่ตัดช่องว่าง/zero-width แล้ว (เดิมคาด `""`)
- AC-51 (SFUI-18a) ☑ #620 e2e ใหม่ `e2e/sfui-18-thai-address.spec.ts`: ที่อยู่ที่บันทึกไว้มี `address_2` (สร้างผ่าน API) → checkout เลือกจาก `shipping-address-select` แล้วส่ง → `cart.shipping_address.address_2` = ค่านั้น (API);
  `shipping-address-summary` ของ checkout และหน้าคำสั่งซื้อมี `address_1`, `address_2`, `city`, `province`, `postal_code` ตามลำดับ (`indexOf` เพิ่มขึ้น); ที่อยู่เดิมไม่มี `address_2` แสดงได้ไม่มี `,` ซ้อน;
  group join ด้วยที่อยู่ที่มี `address_2` → cart ของกลุ่มมี `address_2`
- AC-52 (SFUI-18b, กฎ 52–54) ☑ #621 e2e (ใน `sfui-18-thai-address.spec.ts`): ทั้ง 5 ฟอร์ม — label ของ `address_1` และตำบลตามกฎ 53 (`expectThai`), ลำดับ DOM ของ testid ตามกฎ 53 (`compareDocumentPosition`),
  กรอกตำบลแล้วบันทึก → ค่าใน API (cart, `/store/customers/me/addresses`, ที่อยู่ใบเสร็จของโปรไฟล์) = ค่าที่กรอก; จัดวาง 375/767 แถวละช่อง, 768/1280 คู่ตามกฎ 54 (เกณฑ์ AC-37) — แก้ `sfui-12a/12b` ส่วน AC-37 ให้ตรงตารางใหม่
- AC-53 (SFUI-18c, กฎ 55) ☑ #622 (**ข้อความ `MISSING_ADDRESS_MESSAGE` แทนด้วยรอบ 50 — กฎ 69, AC-62**) unit `address-required` + `error-message.test.ts`: `address_2` ว่าง/ช่องว่างล้วน → missing, ข้อความใหม่; e2e: ส่งโดยตำบลว่าง → `shipping-address-2-input-error` = `fieldErrorMessage` จาก label จริง;
  ตำบลเป็นช่องว่างล้วน → `address-error-message` = `MISSING_ADDRESS_MESSAGE`; e2e เดิมที่กรอกฟอร์มที่อยู่เพิ่มบรรทัดกรอกตำบล (เพิ่มเท่านั้น — ข้อยกเว้นดู AC-54)
- AC-54 (SFUI-18a/18b/18c) ☑ #620–#622 reviewer: `apps/backend/**` ไม่ถูกแก้; `sfui-baseline.json` เปลี่ยนเฉพาะรายการของกฎ 53: ข้อความ `ที่อยู่`, `อาคาร ห้อง ฯลฯ`, `MISSING_ADDRESS_MESSAGE`
  และ testid ใหม่ `shipping-address-2-input`; diff ของ e2e ใน 18c เป็นบรรทัดเพิ่ม (กรอกตำบล) เท่านั้น ยกเว้น flag บังคับของช่องตำบลในตาราง AC-37 (18c แก้ 4 บรรทัดให้ตรงกฎ 55 — reviewer รับ)

### Test plan
| ชนิด | AC |
|---|---|
| static (`test:e2e:unit`) | AC-42, AC-47 (+ AC-5, AC-19, AC-35 เดิม) |
| unit (Vitest + jsdom) | AC-40, AC-41, AC-50, AC-53 (unit) |
| e2e (Playwright) | AC-43–AC-46, AC-49, AC-51–AC-53 + ชุดเดิม (กฎ 49) |
| reviewer | AC-48, AC-54 |
qa: หน้าตา select/popover และช่องที่อยู่ที่เปลี่ยนเป็น default ของ shadcn — ไม่ใช่ defect (กฎ 45); evidence `docs/evidence/storefront-select/<task>/` ≤ 5 รูป (15 ไม่มี UI ไม่ต้อง qa) ·
builder รัน e2e **ทุก** spec ที่อ้างหน้าที่แตะ (grep path/testid) ก่อน push

### Tasks (รอบ 49)
เจ้าของไฟล์ร่วม (แก้ตามลำดับ stack): `e2e/sfui-13-form-guard.unit.spec.ts` (16a → 16b → 16c → 16d → 17 — 16a/16b แก้เฉพาะตัวนับใน guard; ปรับตามความจริงตอนปิดรอบ), `flash-sale-fs15`/`fs-21` (16c → 16d), `sfui-8-floating-label` (16a → 16d),
ฟอร์มที่อยู่ + `sfui-12a/12b`/`core-52` + `sfui-baseline.json` + `sfui-18-thai-address.spec.ts` (16b → 18a → 18b → 18c), `group-join.tsx` (16a → 18a), `input/index.tsx` (15 เท่านั้น) · ไม่แตะ `globals.css` (SFUI-14 #612) · ผู้เรียกทุกจุดประกอบ `Field` + `Select*` ตามกฎ 40b (ไม่มี component กลาง)

| Task | งาน — ไฟล์ที่เป็นเจ้าของ | AC | Depends | ∥ | LOC |
|---|---|---|---|---|---|
| SFUI-15 | ☑ #614 — ฐาน: ยืนยัน `select`/`field`/`label` ตรง registry (`add --dry-run --diff`, กฎ 40a), ขยาย `useFieldError` ใน `common/components/input/index.tsx` ให้รับ select (กฎ 43), unit ใหม่ `common/components/input/select-field-error.test.tsx`, ใหม่ `e2e/support/select.ts`, ใหม่ `e2e/sfui-15-select.unit.spec.ts` | AC-40–AC-42, AC-48 | PR เอกสารรอบ 49 (stack) | — | ~300 |
| SFUI-16a | ☑ #615 — คืนสินค้า + group buy → `Field` + `Select*` (กฎ 40b): `returns/components/return-request-form`, `group-buy/components/group-page/group-join.tsx` (3 ตัว); e2e ตาม AC-43 + ใหม่ `sfui-16-select.spec.ts` (ส่วน 16a) | AC-43, AC-48 | SFUI-15 | ∥ 16b, 16c | ~280 |
| SFUI-16b | ☑ #616 — ประเทศ: `checkout/components/country-select` (`Field` + `Select*` + กัน reset ทับค่า, ลบ hack `defaultSelected`), ผู้เรียก `checkout/components/{shipping-address,billing_address}` (`onValueChange`), `account/components/{address-card/add-address,address-card/edit-address-modal}`, `account/components/profile-billing-address` (ประกอบเอง — ไม่ใช่ `CountrySelect`); unit 2 ไฟล์ + e2e ตาม AC-44, AC-49 (checkout) | AC-44, AC-48, AC-49 | SFUI-15 | ∥ 16a, 16c | ~420 — เกินเพดานเพราะ e2e ~20 ไฟล์แก้บรรทัดแบบกลไก (~120 LOC ผ่าน helper); แยกไม่ได้เพราะ `CountrySelect` ใช้ร่วม 4 ฟอร์ม — แยกแล้ว PR แรกแดง; เกิน ~500 หยุดแจ้ง planner |
| SFUI-16c | ☑ #617 — จำนวนในตะกร้า: ลบ `cart/components/cart-item-select/` แล้วประกอบ `Select*` (ไม่มี `Field`, `aria-label="จำนวน"`) ใน `cart/components/item/index.tsx`; ลบรายการ allow-list ของไฟล์นี้; e2e ตาม AC-45, AC-49 (ตะกร้า) | AC-45, AC-48, AC-49 | SFUI-15 | ∥ 16a, 16b | ~250 |
| SFUI-16d | ☑ #618 — จำนวนบน PDP: `products/components/product-actions/index.tsx` (`Field` + `Select*` ไม่มี `name`, label `จำนวน` — กฎ 47); ลบรายการ allow-list; e2e ตาม AC-46 รวม no-JS ของ `core-14b`/`core-24` (กฎ 47a) | AC-46, AC-48 | SFUI-16a, SFUI-16c | — | ~200 |
| SFUI-17 | ☑ #619 — ปิดงาน select: ลบ `common/components/native-select/`, ส่วน `NativeSelect` ใน `input/input.test.tsx`; guard `sfui-13-form-guard` ข้อ AC-47 (แทน `FIELD_COMPONENTS` ของ `NativeSelect` ด้วยข้อตรวจ `SelectTrigger`) | AC-47, AC-48 | SFUI-16d, SFUI-16b | ∥ 18a, 18b, 18c | ~170 |
| SFUI-18a | ☑ #620 — ที่อยู่ไทย — ข้อมูล + การแสดงผล (กฎ 56–57): `lib/data/cart.ts` (`addressFrom`), `lib/util/compare-addresses.ts`, ใหม่ `lib/util/address-lines.{ts,test.ts}`, state ของ `checkout/components/{shipping-address,billing_address}`, จุดแสดงผล 7 ไฟล์ในกฎ 57; unit `core-63-address-invisible.test.ts`; e2e ใหม่ `sfui-18-thai-address.spec.ts` (AC-51) + e2e ที่ assert รูปแบบสรุปที่อยู่เดิม (grep `address-summary`) | AC-50, AC-51, AC-54 | SFUI-16a, SFUI-16b | ∥ 16c, 16d, 17 | ~300 |
| SFUI-18b | ☑ #621 — ที่อยู่ไทย — ฟอร์ม **ยังไม่บังคับ** (กฎ 52–54): ช่องตำบล (ไม่มี `required`) + ลำดับ + label/placeholder + จัดวาง ใน 5 ฟอร์ม, `sfui-baseline.json` (`ที่อยู่`, `อาคาร ห้อง ฯลฯ`, testid ใหม่ — AC-54), แก้ AC-37 ใน `sfui-12a/12b`, ส่วน AC-52 ของ `sfui-18-thai-address.spec.ts` | AC-52, AC-54 | SFUI-18a | — | ~300 |
| SFUI-18c | ☑ #622 — ที่อยู่ไทย — บังคับกรอก (กฎ 55): `required` ของช่องตำบลใน 5 ฟอร์ม, `lib/util/address-required.ts` (+ test, `error-message.test.ts`, `core-63-address-invisible.test.ts` ส่วนข้อความ), `sfui-baseline.json` (`MISSING_ADDRESS_MESSAGE`), **เพิ่มบรรทัดกรอกตำบล** ใน e2e/`support/stripe.ts` และ fixture ที่อยู่ที่บันทึกไว้ (ผ่าน API) ที่ไฟล์ e2e ใช้ (~15 ไฟล์ — เพิ่มอย่างเดียว), ส่วน AC-53 ของ `sfui-18-thai-address.spec.ts` | AC-53, AC-54 | SFUI-18b | — | ~250 |

ลำดับ: SFUI-15 → (16a ∥ 16b ∥ 16c) → 16d (หลัง 16a + 16c) → 17 (หลัง 16d + 16b) · 18a (หลัง 16a + 16b) → 18b → 18c · merge จริงทีละตัว: 15 → 16a → 16b → 16c → 16d → 17 → 18a → 18b → 18c
(18b ยังไม่บังคับกรอก → e2e เดิมที่กรอกที่อยู่ผ่านโดยไม่ต้องเพิ่มบรรทัด; 18c เพิ่ม `required` พร้อมบรรทัดกรอกตำบลใน PR เดียว — แต่ละ PR เขียวได้เอง)
(sync `origin/develop` + CI เขียวก่อนแต่ละตัว) · **stack** แบบรอบ 44–48 (Q-R49-3 = ได้, owner 2026-11-28): 15 แตกจาก branch เอกสาร `docs/storefront-shadcn-select`, task ที่มี Depends สองตัวแตกจาก branch ที่รวมทั้งสองแล้ว →
เปิด PR ทั้งชุดตอนท้าย (base = `develop`) · ~~release v0.4.0 (#603) พักจน 18c และ SFUI-14 (#612) merge~~ สิ้นสุดแล้ว (merge ครบ 2026-11-28)

### Open questions (รอบ 49)
- ~~Q-R49-1~~ = ก (owner 2026-11-28): popover ของ Radix ทุกอุปกรณ์
- ~~Q-R49-2~~ = **ข** (owner 2026-11-28): ปิด JS แล้วจำนวนบน PDP = 1 เสมอ — แทนถ้อยคำ spec 01 กฎ 59, AC-44, AC-94 (กฎ 47a)
- ~~Q-R49-3~~ = stack ได้ (owner 2026-11-28)
- ~~Q-R49-4~~ = บังคับกรอก (owner 2026-11-28 — ตามข้อเสนอ; กฎ 55) · ข้อสังเกต: ที่อยู่ในบัญชีที่ลูกค้าเคยกรอก "อาคาร ห้อง ฯลฯ" ไว้ใน `address_2` จะแสดงในช่องตำบล (ลูกค้าแก้เอง — ไม่ย้ายข้อมูล)
- ~~ADR-033 D1–D7~~ = accepted (owner 2026-11-28): D1 = ใช้ component ของ shadcn จาก CLI + ประกอบตามตัวอย่าง docs (ไม่มี `SelectField`), D2–D5/D7 = ก, D6 = ข
- ~~Q-R49-5~~ **owner 2026-12-02: ทำ** (รอบ 57 — ADR-043 D6, SFUI-26a..26l) (ทบทวนรอบ 48 — ไม่แก้ในรอบนี้): component ร่วมของรอบ 48 ที่ "ประกอบเอง" ทั้งที่ shadcn มีตัวอย่าง/ชิ้นส่วนให้ — ควรย้ายไปประกอบตามตัวอย่าง docs ตรงที่ผู้เรียกไหม?
  ข้อสังเกตของ planner (ตรวจ registry 4.23.1 + โค้ดที่ `58e2436a`):
  (a) `common/components/input` (`Input` ที่มี label/`*`/`useId`/error/ปุ่มรหัสผ่าน) — ชิ้นส่วนเป็นของ shadcn ครบ (`field`, `input`, `input-group`) แต่ห่อเป็น component กลางของเรา ผู้เรียก ~45 ช่อง;
      สิ่งที่ shadcn **ไม่มี** จริงคือ `*` (กฎ 30), error ไทยจาก validation native (`useFieldError`) และ `useId`/`aria-describedby` อัตโนมัติ
  (b) `common/components/native-select` — shadcn **มี** `native-select` ใน registry แต่รอบ 44 เลือกเขียนเอง (wrapper `w-fit` ทำ CORE-4g ล้ม) — ถูกลบใน SFUI-17 อยู่แล้ว
  (c) `common/components/checkbox` — `Field orientation="horizontal"` + `Checkbox` ตามตัวอย่าง docs บวกการกัน reset (`onClick` + `defaultChecked`, qa #353) ซึ่ง shadcn ไม่มี — เหตุผลเดียวกับกฎ 42
  (d) `useFieldError` — shadcn ไม่มี validation นอก `form` (react-hook-form) → จำเป็นถ้าไม่ใช้ `form`
  (e) นอกฟอร์ม: registry มี `spinner` แต่ `Button` wrapper (`isLoading`) และ `cart/components/item` ใช้ icon หมุนของเรา (`common/icons/spinner`/`LoaderCircle`)
  **เสนอ**: ไม่ย้ายตอนนี้ (ก่อน v0.4.0) — ถ้า owner ต้องการ ให้เป็น backlog หลัง v0.4.0: (a) แตก `Input` ออกเป็นการประกอบตาม docs ทีละฟอร์ม + คง `useFieldError` เป็น hook, (e) ใช้ `spinner` ของ shadcn
- ~~Q-R49-6~~ **owner 2026-12-02: ใช้** react-hook-form + zod (รอบ 57 — ADR-043 D1/D2, Q-R57-2) (`form` ของ shadcn): registry มี `form` (react-hook-form + `@hookform/resolvers` + `zod` — dependency ใหม่ 3 ตัว, state/validation ฟอร์มย้ายไป client แทน server action + `useActionState`)
  ถ้าใช้จะแทน `useFieldError` ได้ แต่ต้องเขียนฟอร์มทุกตัวใหม่และ e2e การคงค่าหลัง error (CORE-4f/4h/20d/23c/52) เสี่ยง — **ไม่เลือกในรอบนี้** (ADR-032 D1 ค เดิม); **เสนอ คงไม่ใช้** · ถาม owner ว่ายืนยันไหม
- ข้อเสนอของ planner ที่ owner แย้งได้ (ไม่ใช่คำถามบังคับ): label `บ้านเลขที่ หมู่ ซอย ถนน` + placeholder ตัวอย่าง, ป้าย `เขต/อำเภอ` คงข้อความเดิม, คู่ช่องใหม่ (กฎ 54), บริษัทอยู่ก่อนบ้านเลขที่,
  รูปแบบสรุปที่อยู่บรรทัดเดียวตามลำดับไทย (กฎ 57), ตัด option `-` ของประเทศในที่อยู่ใบเสร็จ (กฎ 41)

## ส่วน consistency + ที่อยู่ (รอบ 50 — owner 2026-11-28, ก่อน release v0.4.0)
Status: done — SFUI-19a..23 ☑ (#625…#638) · AC-55..71 ☑ (qa ปลาย stack บน browser จริง — `docs/evidence/storefront-consistency/SFUI-22/REPORT.md`; ผล test ต่อ task `SFUI-*-tests.txt`)
· **SFUI-23 ☑ #638** (`docs/evidence/storefront-consistency/SFUI-23/REPORT.md`; เก็บตก D1–D3 + "ควรพิจารณา" 1–2 ของ REPORT นั้น — owner 2026-11-28 สั่งแก้ก่อน v0.4.0; inventory 38–42, กฎ 81–85, AC-72..75)
· accepted (owner 2026-11-28 — ตัดสินทุกข้อก่อนเขียน; ADR-034 accepted) · **release v0.4.0 (#603) พร้อม merge หลังรอบ 50 merge ครบ (รวม SFUI-23)** (owner 2026-11-28 — พักจนรอบนี้ merge)
Goal (owner's words, 2026-11-28): "ช่องจังหวัดต้องบังคับกรอก", "ซ่อนช่องประเทศ ส่ง th (เปิดขายแค่ไทย) และซ่อนบรรทัดประเทศในสรุปที่อยู่", "ทุกปุ่มขนาดเท่ากัน = default ของ shadcn รวมปุ่มจ่ายเงิน
และลิงก์สลับ login/สมัคร", ตรวจ consistency ทั้งร้านบน browser จริงแล้วแก้ — "ใช้ค่ามาตรฐานของ component shadcn ที่ติดตั้ง ไม่แก้โดยไม่จำเป็น; ถ้า shadcn มี component ให้ `shadcn add` และประกอบตาม docs";
gap ฟอร์มค่าเดียว 16px; `h1` ทุกหน้าขนาดเดียว (ถอด `uppercase`, hero คงได้); ซ่อนตัวเลือก region ในเมนูข้างเมื่อมีประเทศเดียว; รวมใน v0.4.0
Out of scope: `apps/backend/**` · แก้ไฟล์ใน `src/components/ui/*` (เพิ่มได้เฉพาะไฟล์ใหม่จาก `shadcn add` ตามกฎ 64) · `package.json`/lockfile · สไตล์ภายใน iframe ของ Stripe · หน้าใหม่/flow ใหม่ ·
รายการ "ควรพิจารณา" ที่ไม่รวม (ตาราง "ไม่รวม" ด้านล่าง) · autocomplete/รายการจังหวัดแบบเลือก (จังหวัดยังเป็นช่องพิมพ์)
อินพุต: audit ของ qa บน prod build ของ develop `523056bb` (1280×800 + 390×844, `getComputedStyle`) + คำตัดสิน owner 2026-11-28 · ทางเลือก: ADR-034

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ปุ่ม/แบ่งหน้า/toggle/checkbox/ช่องค้นหาของ storefront | ไม่มี (Medusa ไม่มี UI storefront; medusajs.com/integrations ไม่มี plugin UI storefront) — shadcn registry 4.23.1: `button`, `checkbox`, `input`, `input-group`, `dialog`, `sheet`, `accordion`, `select` **มีแล้ว**; `pagination`, `toggle-group` (+ `toggle`), `alert` ยังไม่ติดตั้ง | **ใช้** ของ `ui/` ตาม default (การ์ดตัวเลือก = Choice Card ของ `field` + `radio-group`); **`shadcn add pagination`, `toggle-group`, `alert`** (กฎ 64) — ไม่มี component กลางใหม่ |
| ประเทศของที่อยู่ | Address ของ Medusa (`country_code`) + region ปฏิเสธประเทศนอก region | ส่ง `th` คงที่ผ่าน hidden input (กฎ 70) — ไม่แก้ backend |
| จังหวัด | Address ของ Medusa มี `province` (string) | as-is — บังคับฝั่ง storefront (กฎ 69) |
| ส่งที่อยู่ให้ Stripe | `payment-button` ส่ง `state = province`, `country = country_code` อยู่แล้ว | as-is |

Data model / Workflows / API routes: none · Admin UI: none · Storefront pages: ไม่มีหน้าใหม่ — หน้าตาเปลี่ยนตามตาราง inventory

### Inventory สิ่งที่ต้องแก้ (ณ `523056bb`; path ใต้ `apps/storefront/src/`, บรรทัดตาม audit)
| # | Task | ไฟล์:บรรทัด | testid / ที่ผิด (ค่าที่วัด) | แก้เป็น |
|---|---|---|---|---|
| 1 | 19a | `modules/checkout/components/shipping/index.tsx:371-373` | `submit-delivery-option-button` 48px (`lg` + `h-12`, className `mt` พิมพ์ผิด) | `Button` default (กฎ 59) |
| 2 | 19a | `modules/checkout/components/payment/index.tsx:392-394` | `submit-payment-button` 48px | default + พิสูจน์ Stripe (กฎ 61) |
| 3 | 19a | `modules/checkout/components/payment-button/index.tsx:265,310`; `modules/checkout/components/promptpay-payment/index.tsx:73,307` | `submit-order-button` (บัตร/พร้อมเพย์) และปุ่มของพร้อมเพย์ 48px | default |
| 4 | 19a | `modules/order/components/order-pay/pay-buttons.tsx:42-43,136-137` | `order-pay-card-button`, `order-pay-promptpay-button` 48px | default |
| 5 | 19a | `modules/layout/components/cart-dropdown/index.tsx:284`; `modules/checkout/components/refunded-go-to-cart/index.tsx:14` | `go-to-cart-button` 48px; ไปตะกร้าหลังคืนเงิน `lg` + `h-12` | default |
| 6 | 19a | `modules/cart/templates/summary.tsx:33`; `modules/cart/components/sign-in-prompt/index.tsx:17` | `checkout-button` 40px; ปุ่มเข้าสู่ระบบ `h-10` | default |
| 7 | 19a | `modules/products/components/product-actions/index.tsx:310` | `add-product-button` 40px (ปุ่มมือถือ `mobile-cart-button` 36px) | default |
| 8 | 19a | `modules/account/components/address-card/add-address.tsx:188`, `edit-address-modal.tsx:257` | `cancel-button` 40px คู่ `save-button` 36px | default |
| 9 | 19a | `modules/evoucher/components/voucher-copy-button/index.tsx:12` → `modules/common/components/copy-button/index.tsx:86` | `voucher-copy-button` 32px (`sm` จาก prop legacy `small`/`medium`) | ลบ prop `size` ของ `CopyButton`, default |
| 10 | 19a | `modules/group-buy/components/group-page/group-join.tsx:202-203` | ปุ่ม ghost `sm` 32px | ghost default |
| 11 | 19a | `modules/account/components/account-info/index.tsx:81-82` | `edit-button` `w-[100px] min-h-[25px]` padding 4px 16px | default (ไม่มี className ขนาด) |
| 12 | 19a | `modules/shipping/components/free-shipping-price-nudge/index.tsx:216`; `modules/layout/components/cart-mismatch-banner/index.tsx:45` | ปุ่ม icon รูปทรงเอง; ghost `p-0` | `size="icon"` / ghost default |
| 13 | 19a | `styles/globals.css` (`@utility contrast-btn`) | ไม่มีผู้ใช้ | ลบ (กฎ 62) |
| 14 | 19b | `modules/order/templates/order-details-template.tsx:46-47` | `order-return-button` 42px ขอบเอง | `Button asChild variant="outline"` + ลิงก์ |
| 15 | 19b | `modules/account/components/login/index.tsx:90-95`; `modules/account/components/register/index.tsx:99,147-152` | `login-to-register-button`, `register-to-login-button`, `register-login-link` 44px 12px underline | `Button variant="link"` default (กฎ 63) |
| 16 | 19b | `modules/checkout/components/addresses/index.tsx:64-67`; `shipping/index.tsx:168-171`; `payment/index.tsx:290-293,379`; `discount-code/index.tsx:138-142,231` | `edit-address-button`, `edit-delivery-button`, `edit-payment-button` 22.4px hover ต่างกัน; `add-discount-button` | `Button variant="link"` default |
| 17 | 19b | `modules/account/components/address-card/edit-address-modal.tsx:115-126` | `address-edit-button`, `address-delete-button` 20px 12px outline ของ browser | `Button variant="ghost"` default |
| 18 | 19b | `modules/common/components/delete-button/index.tsx:54-57` | `product-delete-button`, `cart-item-remove-button` | `Button variant="ghost"` (`size="icon"` เมื่อไม่มีข้อความ) |
| 19 | 19b | `modules/account/components/account-nav/index.tsx:110-114,181-184`; `app/[countryCode]/(main)/affiliate/layout.tsx:46` | `logout-button` กับ `affiliate-logout` หน้าตาต่างกัน | ทั้งคู่ `Button variant="ghost"` default |
| 20 | 19b | `modules/account/components/overview/index.tsx:125-127` | `open-order-button` icon ดิบ 16px | `Button variant="ghost" size="icon"` (+ `asChild` ถ้าเป็นลิงก์) |
| 21 | 19c | `modules/search/components/search-form/index.tsx:24-39` | `search-query-input` `<input>` ดิบ 40px; `search-submit` 40px `bg-black` | `Input` + `Button` ตามตัวอย่าง docs "Input with button" (กฎ 65) |
| 22 | 19c | `modules/store/components/store-search-box/index.tsx:43-67` | `store-search-input` 46.4px ไม่มีกรอบ; `store-search-clear` 15px | `InputGroup` + addon icon + `InputGroupButton size="icon-xs"` (กฎ 65) |
| 23 | 19c | `modules/store/components/store-hits/pagination.tsx:17-36`; `modules/store/components/pagination/index.tsx:36` | `product-pagination` และแบ่งหน้าของ orders/หมวด 28.8px 18px | `shadcn add pagination` (กฎ 66) |
| 24 | 19d | `modules/store/components/store-refinements/option-refinements.tsx:109-119`; `refinement-list/options-picker/index.tsx:118-122` | `option-refinement` 40px 12px | `shadcn add toggle-group` (กฎ 67) |
| 25 | 19d | `modules/store/components/store-refinements/current-refinements.tsx:85,107` | `clear-refinements` ลิงก์เอง; `remove-refinement` chip `h-8` | `Button variant="link"`; `Button variant="outline"` default |
| 26 | 19d | `modules/store/components/store-refinements/refinement-group.tsx:36-39`, `on-sale-toggle.tsx:25-28` | `refinement-<attribute>`, `on-sale-toggle` checkbox native 13px | `ui/checkbox` + `Field orientation="horizontal"` (กฎ 67) |
| 27 | 19d | `modules/products/components/product-tabs/accordion.tsx:38`; `option-refinements.tsx:96` | `AccordionTrigger` override `px-1 py-1.5` (32px) และ `py-3` (44px) | `AccordionTrigger` default (กฎ 68) — จาก "ควรพิจารณา" |
| 28 | 20a | ฟอร์มที่อยู่ 5 ตัว (`checkout/components/{shipping-address,billing_address}`, `account/components/{address-card/add-address,address-card/edit-address-modal,profile-billing-address}`) + `lib/util/address-required.ts` | จังหวัดไม่บังคับ (UI + server) | บังคับ (กฎ 69) |
| 29 | 20b | ฟอร์มที่อยู่ 5 ตัว + `modules/checkout/components/country-select/` | ช่องประเทศ (modal เพิ่มที่อยู่ส่งค่าว่าง → "กรุณาเลือกประเทศ") | hidden `th`, ลบ `CountrySelect` ของ checkout (กฎ 70) |
| 30 | 20c | `lib/util/address-lines.ts` + ผู้ใช้ 7 ไฟล์ (กฎ 57) | สรุปที่อยู่มีบรรทัดประเทศ (checkout review แสดง "TH") | ไม่มีบรรทัดประเทศ (กฎ 71) |
| 31 | 20c | `modules/layout/components/side-menu/index.tsx:93-107`; `modules/layout/components/country-select/index.tsx:83-84` | ตัวเลือก region แสดง "Thailand" ตัวเลือกเดียว, dropdown ทับข้อความที่ 390px, trigger override 28px | ซ่อนเมื่อ ≤ 1 ประเทศ + ถอด override (กฎ 72) |
| 32 | 21a | `shipping-address/index.tsx:142,239`; `billing_address/index.tsx:34`; `add-address.tsx`/`edit-address-modal.tsx` (`gap-2` + `gap-y-2` :95/:154); `profile-billing-address:126`; `profile-name:62`; `profile-phone:60`; `profile-password:43`; `login:52`; `register:48`; `discount-code:157` | gap ระหว่างช่อง 8px/16px ปน (`gap-2`, `gap-y-2`, `gap-x-4 gap-y-2`) | `gap-4` (16px) ทุกฟอร์ม (กฎ 73) |
| 33 | 21d, 21e | `modules/checkout/components/error-message/index.tsx:8` (ผู้ใช้ 12 ไฟล์ ~19 จุด) + hard-code `text-rose-500` (`add-address.tsx:177`, `edit-address-modal.tsx:246`, `register/index.tsx:95`, `return-request-form/index.tsx:150,158`, `group-join.tsx:134,215,290`) + Badge destructive ของ `account-info` `error-message` + span ของ `delete-button` | error `text-rose-500`/`text-xs` 12–14px ปนกัน ทั้งระดับฟอร์มและในแถว | ระดับฟอร์ม → `Alert variant="destructive"` ผ่าน `ErrorMessage`; ในแถว/เซลล์ → `FieldError` ตรง (กฎ 74 — owner Q-R50-2 ทาง (ข); ตาราง testid ครบทั้งร้านในกฎ 74c รวม PDP/flash/campaign/cart notice ของ 21e) |
| 34 | 21a | `modules/checkout/components/address-select/index.tsx:45-47` | `shipping-address-select` 46px `px-16` | `SelectTrigger` default (กฎ 75) |
| 35 | 21a | `add-address.tsx:86-88`; `edit-address-modal.tsx:144-146`; `layout/components/side-menu/index.tsx:62-68`; `layout/components/search/drawer.tsx:49`; `products/components/product-actions/mobile-actions.tsx:193-195` | ปุ่มปิด overlay เขียนเอง icon 20px (mobile-actions 48×48) | `DialogClose`/`SheetClose asChild` + `Button variant="ghost" size="icon"` (กฎ 76) — จาก "ควรพิจารณา" |
| 36 | 21b | `<h1` 27 ไฟล์ใน `src/` (ยกเว้น `modules/home/components/hero`) | 16px `uppercase` (auth/verify/affiliate login), 24/36 (affiliate), 30/48 (account/404/search/policy/group), 32/40 (PDP), 32/48 (order) | `text-3xl font-semibold tracking-tight` (กฎ 77) |
| 37 | 21c | `modules/checkout/components/shipping/index.tsx:31,218-356` (`OPTION_CLASS` 3 จุด); `modules/checkout/components/payment-container/index.tsx:34-67` | การ์ดจัดส่งมีขอบ 1px ที่ `RadioGroupItem` แต่การ์ดชำระเงิน `border-0` กรอบอยู่ที่ container + `OptionDot` วาดเอง | Choice Card ของ docs shadcn (`FieldLabel` + `Field` + `RadioGroupItem`) ทั้งสอง (กฎ 80 — owner Q-R50-1) |
| 38 | 23 | `modules/affiliate/components/auth-forms/index.tsx:20,40` | `<form>` login/สมัครของ affiliate `gap-y-2` (8px) ขณะ login ลูกค้า 16px — ตกจากข้อ 32 (qa ปลาย stack D1) | `gap-4` (กฎ 73, 81) |
| 39 | 23 | `modules/shipping/components/free-shipping-price-nudge/index.tsx:203-225` | `free-shipping-nudge-popup` กล่อง `w-[400px]` + `fixed right-5` ล้นจอซ้ายที่ 375/390 ข้อความ/ปุ่มถูกตัด (มีก่อนรอบ — qa D2) | กว้างตามจอเมื่อแคบ (กฎ 82) |
| 40 | 23 | `free-shipping-price-nudge/index.tsx:271-283` | ลิงก์ "ดูตะกร้าสินค้า"/"ดูสินค้า" เขียนเอง ~44px `rounded-2xl py-2.5 text-[15px] outline-hidden` ไม่มี focus ring, ไม่มี testid (qa D3 — AC-67 ไม่จับเพราะไม่มี `data-variant`) | `Button asChild` size default (กฎ 83) |
| 41 | 23 | `account/components/account-nav/index.tsx:111-118,178-185`; `checkout/components/addresses/index.tsx:65`; `checkout/components/shipping/index.tsx:166`; `checkout/components/payment/index.tsx:290`; `checkout/components/discount-code/index.tsx:139-146`; `account/components/register/index.tsx:101-116` | ข้อความของ `logout-button` (มือถือ x=72 ขณะ icon ของแถวอื่น x=56; desktop เยื้อง 16px), `edit-address-button`/`edit-delivery-button`/`edit-payment-button`, `add-discount-button`, `register-login-link` เยื้องจากแนวคอลัมน์ 16px เพราะ `px-4` ของ size default (qa "ควรพิจารณา" 1) | margin ติดลบด้านที่ชิดคอลัมน์ (กฎ 84) |
| 42 | 23 | `account/components/login/index.tsx:89-101`; `account/components/register/index.tsx:149-161` | ประโยค 12px (`text-xs`) + ลิงก์สลับ 14px + `.` ท้ายประโยคถูกแยกด้วย padding 16px ของปุ่ม (qa "ควรพิจารณา" 2) | ประโยค `text-sm` + ปุ่มท้ายบรรทัด ไม่มี `.` (กฎ 85) |

**ไม่รวม** (จาก "ควรพิจารณา" ของ audit — ไม่ใช่การถอด override กลับ default และไม่ใช่การใช้ component ของ shadcn ที่ตรงตัว; การ์ดตัวเลือกเดิมอยู่ที่นี่ — owner ตัดสินให้ทำ → ข้อ 37):
| รายการ audit | เหตุผล |
|---|---|
| `option-button` บน PDP/group (radio sr-only + label 40px — `option-select.tsx:38-50`) → toggle-group | radio native เป็นส่วนของฟอร์ม no-JS ของ PDP; ToggleGroup ของ Radix ไม่ส่งค่าใน `<form>` (ADR-034 D4 ง) |
| icon `size-[15px]`/`size={20}` นอกปุ่มที่แปลงในรอบนี้ (`layout/components/search/index.tsx:144` ของ `nav-search-button`, `account-nav/index.tsx:57-117`) | ไม่ใช่ override ของ component (`nav-search-button` ล็อกขนาดด้วย core-50); icon **ใน**ปุ่มที่แปลงแล้วใช้ default `size-4` ของ `Button` (กฎ 60) |
| "จำนวน: 1" ใน cart dropdown ตัวใหญ่กว่าข้อความ variant | ข้อความธรรมดา ไม่ใช่ component — backlog |
| `search-input` ใน search drawer 54.4px (`layout/components/search/index.tsx:72`) | แถบค้นหาเต็มกว้างไร้กรอบแบบ `CommandInput` — เปลี่ยนเป็น `command` = ออกแบบใหม่ (ADR-034 D4 จ) |
| `nav-menu-button` สูงเต็ม nav 63px; การ์ด `add-address-button` 220px | layout/ดีไซน์ตั้งใจ (audit) |
| ลิงก์ช่องทางติดต่อ ≥ 44px (`contact-channel`, spec 01 CORE-85) | ลิงก์ข้อความ ไม่ใช่ปุ่ม — คงไว้ |

### Business rules (ต่อจากกฎ 57; ADR-034) — กฎ 58–85 (81–85 = SFUI-23)
58. ขอบเขต = ตาราง inventory รอบ 50. **ยกเว้นกฎ "คง computed style" (กฎ 19, 22, 27 และบทเรียน CLAUDE.md เรื่องงานย้าย class) เฉพาะ element ในตาราง** — ค่าที่ test ใหม่ assert
    = ค่าที่ component ของ shadcn render จริงบน build ของ branch (`getComputedStyle`) ไม่ใช่ค่าจากชื่อ class; ส่วนอื่นของหน้ายังอยู่ใต้กฎ 19; e2e เดิมแก้ได้เฉพาะตามกฎ 78
59. (ADR-034 D1) ทุก `Button` (`@/components/button` หรือ `@/components/ui/button`) และ `buttonVariants(...)` ใน `src/modules/**`, `src/app/**`, `src/components/*.tsx` (นอก `ui/`):
    prop/argument `size` ไม่มี หรือเป็น `"default"` หรือ `"icon"` (ปุ่มที่มีแต่ icon — ต้องมี `aria-label` ไทย) เท่านั้น; className/argument ที่ส่งเข้า **ห้ามมี** token ขนาด:
    `h-*`, `min-h-*`, `max-h-*`, `size-*`, `w-[…]`, `min-w-*`, `p-*`/`px-*`/`py-*`/`pt-*`/`pr-*`/`pb-*`/`pl-*`, `text-{xs,sm,base,lg,xl,2xl,…}`/`text-[…]`, `leading-*`, `rounded-*`, `font-*` (รวมแบบมี prefix breakpoint/state เช่น `md:h-10`, `has-[>svg]:px-2`)
    — ยอมเฉพาะ layout ภายนอก (`w-full`, `w-auto`, `w-fit`, `flex-1`, `grow`, `shrink-0`, `self-*`, `m*-*`, `order-*`, `hidden`/`flex` ตาม breakpoint, `justify-*` ของเนื้อหา) และสีตามบทบาทที่ไม่เปลี่ยนขนาด;
    ข้อยกเว้นเดียว: **`InputGroupButton size="icon-xs"` ภายใน `InputGroupAddon`** (pattern ของ docs `input-group` — ปุ่มแสดงรหัสผ่าน `<t>-toggle`, `store-search-clear`); `InputGroupButton` size อื่นห้ามใช้;
    wrapper `@/components/button` (`isLoading`) ใช้ได้ตามเดิม
60. (D3) ปุ่ม/ลิงก์ที่ไม่ใช่ shadcn ในตาราง inventory: action → `<Button>`; navigation → `<Button asChild>` ครอบลิงก์ (`LocalizedClientLink`/`<a>` — ได้ `data-slot="button"`, ลิงก์ไม่ซ้อนปุ่ม spec 01 กฎ 146b);
    variant ตามบทบาท: การกระทำหลักของขั้นตอน `default`; รอง/ย้อนกลับ/ยกเลิก `outline`; การกระทำในบรรทัดข้อความ (แก้ไข, สลับฟอร์ม, ล้างทั้งหมด, เพิ่มโค้ดส่วนลด) `link`; ในรายการ/แถว (แก้/ลบที่อยู่, ออกจากระบบ) `ghost`;
    icon อย่างเดียว `ghost` + `size="icon"`; icon ใน `Button` ไม่ส่ง `size-*` (ใช้ default `size-4` ของ `buttonVariants`); testid/`aria-*`/ข้อความไทย/`onClick`/`href`/`type`/`disabled` คงเดิม
61. (D2) ปุ่มจ่ายเงินทุกตัว (`submit-payment-button`, `submit-order-button` บัตร/พร้อมเพย์, `order-pay-card-button`, `order-pay-promptpay-button`) สูง 36px; **ห้ามแก้ปัญหาคลิกตก iframe ด้วยความสูงปุ่ม**:
    หลังกรอกบัตรใน Stripe Elements `document.elementFromPoint(จุดกลางของปุ่ม)` ต้องเป็นปุ่มหรือลูกของปุ่ม; ถ้าไม่ใช่ ให้ปรับระยะห่าง/layout รอบปุ่ม (เช่น `mt-*` ของ container) แล้วบันทึกใน PR
    หรือหยุดรายงาน planner — ไม่ใส่ `h-*` กลับ
62. `@utility contrast-btn` ใน `src/styles/globals.css` ถูกลบ (ไม่มีผู้ใช้ — ข้อยกเว้นของกฎ 36/51 เฉพาะ SFUI-19a เฉพาะบล็อกนี้); `e2e/sfui-button-lg.unit.spec.ts` ถูกลบและแทนด้วย guard ของ AC-55
63. **ประกาศการแทนถ้อยคำ (ไม่ลบถ้อยคำเดิม — มีผลตั้งแต่ task ที่ระบุ merge)**:
    (a) spec 09 **กฎ 20** ท่อน "`large` → `lg` + `h-12` คงความสูง 48px ของ develop …" → "`small|medium|large` → size `default` (36px) ทั้งหมด (กฎ 59)" — SFUI-19a
    (b) spec 01 **กฎข้อ 137** "`register-login-link` มีพื้นที่แตะสูง ≥ 44px" และ **กฎข้อ 146 (a)** "≥ 44px ที่ 375px" → "เป็น `Button variant="link"` size default สูง 36px";
        **AC-178** / **AC-187** ท่อน `boundingBox().height ≥ 44` → `= 36` (ส่วนเติมอีเมล, testid ไม่ซ้ำ, `register-button` = 0 ตัว ยังมีผล) — SFUI-19b
    (c) spec 09 กฎ 31, 40c, 41–44, 53–55, 57 และ AC-28, AC-32, AC-34, AC-35, AC-44, AC-49, AC-53 ส่วนประเทศ/ช่องบังคับ/บรรทัดประเทศ → กฎ 69–72 — SFUI-20a/20b/20c (หมายเหตุในแต่ละข้อ)
    (d) spec 01 กฎข้อ 55/56 + AC-91 (placeholder `CountrySelect`), 63(d) + AC-99 (ความสูง `CountrySelect`), 73(c) (`billing-country-code-select` สูงเท่า input), 110(d) + AC-147 (select ประเทศคงค่าหลัง error / `toHaveValue("th")`)
        → กฎ 70 (SFUI-20b); 110(b), 116(a) (รายการช่องบังคับ) และ 121(a) (`province` เป็นช่องไม่บังคับ) → กฎ 69 (SFUI-20a) — หมายเหตุในแต่ละข้อของ spec 01
    (e) spec 09 กฎ 32e/AC-33 "ข้อความระดับฟอร์มคงตำแหน่ง/testid/ข้อความเดิม" ยังมีผล — หน้าตาเปลี่ยนเป็น `Alert` ตามกฎ 74 (SFUI-21d)
64. (D4) component ใหม่ใน `ui/` มาจาก `pnpm dlx shadcn@4.23.1 add pagination` (SFUI-19c), `pnpm dlx shadcn@4.23.1 add toggle-group` (SFUI-19d — ได้ `toggle` + `toggle-group`)
    และ `pnpm dlx shadcn@4.23.1 add alert` (SFUI-21d) **เท่านั้น**;
    ตัวที่มีแล้ว (`button`) ต้อง "No changes." (`--dry-run --diff`); hash ของไฟล์ใหม่ใน `e2e/support/shadcn-ui.json` (AC-19); ไม่รับการแก้ `package.json`/lockfile/`globals.css` ที่ CLI เสนอ
    (ต้องการ dependency ใหม่ → หยุดรายงาน planner); ไม่ add `switch`, `command`, `native-select`, `combobox`, `form`
65. ช่องค้นหา: (a) `search-form` = ตัวอย่าง docs "Input with button": `<Input type="search" id="search-q" name="q" …>` ของ `@/components/ui/input` + `<Button type="submit">` default ใน container `flex gap-2`;
    ยังเป็น GET form ที่ทำงานเมื่อปิด JS (`role="search"`, `action`, label `sr-only` คงเดิม); (b) `store-search-box` = `InputGroup` → `InputGroupAddon` (icon `Search`) → `InputGroupInput type="search"` (`aria-label` เดิม)
    → `InputGroupAddon align="inline-end"` → `InputGroupButton size="icon-xs"` `store-search-clear` (`aria-label="ล้างคำค้นหา"`); (c) ช่อง `search-input` ของ drawer คงเดิม (ตาราง "ไม่รวม");
    (d) แก้ allow-list กฎ 26 + AC-35 (`sfui-13-form-guard.unit.spec.ts`): ลบรายการ `<input type="search">` ของ `store-search-box` และ `search-form`; `search/components/search-form/index.tsx` เป็นไฟล์เดียวนอก `src/components/**`
    และ `common/components/input` ที่ import `@/components/ui/input` ได้ (element `<Input type="search">` `search-query-input` เท่านั้น); `store-search-box` ใช้ `InputGroupInput` (ไม่ใช่ `<input` ใน JSX)
66. แบ่งหน้า (`Pagination` ของ starter + `SearchPagination` ของ store): `Pagination` (`aria-label="แบ่งหน้า"` ทับค่าอังกฤษ, testid เดิมบน `<nav>`) → `PaginationContent` → `PaginationItem` → `PaginationLink`
    (`href` = URL ของหน้านั้นจริง: starter `?page=<n>` บน path ปัจจุบัน, store `createURL(page)` ของ `usePagination`; `onClick` → `preventDefault()` + `router.push`/`refine` เดิม; `isActive` บนหน้าปัจจุบัน → `aria-current="page"`;
    `aria-label` ไทย `หน้า <n>` เดิม — spec 01 กฎ 136c/148c ยังมีผล); จุดไข่ปลาคง `<span aria-hidden="true">` เดิม (ไม่ใช้ `PaginationEllipsis`/`PaginationPrevious`/`PaginationNext` — ข้อความอังกฤษตายตัว);
    ไม่ส่ง className ขนาดเข้า part ของ `pagination` (ระยะห่าง `mt-12` ของ container ภายนอกคงได้)
67. ตัวกรองของ store: (a) chip ตัวเลือก (`option-refinement` ทั้งสองไฟล์) = `ToggleGroup type="multiple" variant="outline" spacing={2}` (className layout `flex-wrap` ได้) → `ToggleGroupItem value data-testid="option-refinement"`;
    `value` ของกลุ่ม = ค่าที่ `isRefined`; `onValueChange(next)` เรียก `refine(v)` **ครั้งเดียว** สำหรับค่าที่ต่างจากเดิม (เพิ่มหรือเอาออก); ข้อความ + จำนวน `(<count>)` เดิม; `aria-pressed` มาจาก Radix;
    (b) checkbox หมวด/`on-sale-toggle` = ตัวอย่าง docs `Field orientation="horizontal"` → `Checkbox` (`@/components/ui/checkbox`, `checked={isRefined}`, `onCheckedChange={() => refine(…)}` — ไม่อยู่ใน `<form>` จึงไม่ติดเรื่อง reset ของกฎ 20)
    → `FieldLabel htmlFor`; testid เดิมอยู่บน `Checkbox` root (`role="checkbox"`); ไม่ใช้ `common/components/checkbox` (ตัวนั้นเพื่อฟอร์ม server action); allow-list กฎ 26 ลบสองรายการนี้;
    (c) `clear-refinements` = `Button variant="link"`, `remove-refinement` = `Button variant="outline"` (icon `X` ไม่มี `size-*`; `title`/`aria-label`/`truncate` ของข้อความเดิม — spec 01 กฎข้อ 149)
68. `AccordionTrigger` (`product-tabs/accordion.tsx`, `option-refinements.tsx`) ไม่มี className ที่เปลี่ยน padding/ความสูง/ตัวอักษร (ใช้ default ของ shadcn); `AccordionContent` คง className เดิม
69. (owner — จังหวัดบังคับ) ช่องจังหวัดใน 5 ฟอร์ม (`shipping-province-input`, checkout `billing-province-input`, `state-input` ของ add/edit address, `billing-province-input` ของ `profile-billing-address`) มี `required`
    (ป้าย `*` ตามกฎ 30; error ระดับช่องตามกฎ 32); `REQUIRED_ADDRESS_FIELDS` = `["first_name", "last_name", "address_1", "address_2", "city", "province", "postal_code"]`;
    `MISSING_ADDRESS_MESSAGE` = `กรุณากรอกชื่อ นามสกุล ที่อยู่ ตำบล/แขวง เขต/อำเภอ จังหวัด และรหัสไปรษณีย์ให้ครบ (ช่องที่มีแต่ช่องว่างถือว่ายังไม่ได้กรอก)` (ตรงตัว);
    ข้อมูลเดิมที่ไม่มี `province` แสดงผลได้, group join ด้วยที่อยู่ที่บันทึกไว้ไม่ตรวจเพิ่ม, เลือกที่อยู่เดิมใน checkout → ช่องจังหวัดว่างแสดง error ระดับช่องจนกรอก (เหมือนกฎ 55)
70. (D5 — owner: ซ่อนประเทศ) ทั้ง 5 ฟอร์ม **ไม่ render ช่องประเทศ** และมี `<input type="hidden">` ชื่อเดิม (`shipping_address.country_code`, `billing_address.country_code`, `country_code` ×3) ค่า `ADDRESS_COUNTRY_CODE`
    (= `"th"` export จาก `src/lib/util/address-required.ts` — ที่เดียว);
    **state ของ checkout (`shipping-address`, `billing_address`): `formData["<prefix>.country_code"]` = `ADDRESS_COUNTRY_CODE` คงที่ทุกกรณี** (state เริ่มต้น, `setFormAddress` เมื่อเลือกที่อยู่ที่บันทึกไว้หรือเติมจาก cart —
    ไม่คัดลอกประเทศจากที่อยู่ต้นทาง) และไม่มี UI ที่เขียนค่านี้ — **ทางเลือก (ก) ของ review #624**: `AddressSelect` เทียบ `formData` กับที่อยู่ที่บันทึกไว้ด้วย `compareAddresses` (ซึ่งรวม `country_code`)
    ที่อยู่ที่บันทึกไว้ของร้านเป็น `th` จึงยังจับคู่ได้; ไม่แก้ `compareAddresses`/unit ของมัน (เปลี่ยนน้อยกว่าทาง (ข) และ `formData` = ค่าที่จะส่งจริง — ที่อยู่เดิมที่ประเทศไม่ใช่ `th` ไม่ถูกแสดงว่า "เลือกอยู่" ซึ่งถูกต้อง
    เพราะส่งแล้วจะกลายเป็น `th`; ทาง (ข) เอา `country_code` ออกจาก `FIELDS` จะกระทบการตัดสิน "ใบเสร็จเหมือนที่อยู่จัดส่ง" ใน `checkout/components/addresses` ด้วย); ลบ `modules/checkout/components/country-select/` และ unit ที่ทดสอบมัน
    (`core-52-address-form-state.test.ts` ส่วน `CountrySelect`, `checkout-thai-polish.test.ts` ข้อ placeholder `เลือกประเทศ`); การ์ด `profile-billing-address` ไม่ประกอบ `Select` ประเทศเอง; คู่ช่อง (กฎ 54) ไม่มีแถวประเทศ;
    testid `shipping-country-select`, `billing-country-select`, `country-select`, `billing-country-code-select` ไม่มีใน `src/` แล้ว; `useFieldError` สำหรับ select (กฎ 43) และ `e2e/support/select.ts` คงไว้ (select อื่นยังใช้)
71. (owner — ซ่อนบรรทัดประเทศ) `addressLines(address)` คืน `string[]` ที่มีเฉพาะบรรทัดที่อยู่ตามลำดับไทยของกฎ 57 (`[]` เมื่อทุกช่องว่าง) — ไม่มีบรรทัดประเทศ; ผู้ใช้ 7 ไฟล์ของกฎ 57 ไม่แสดงประเทศ
    (`address-province-country` ของการ์ดใน `edit-address-modal` ถูกลบ, `<span>{country}</span>` ของ `profile-billing-address` ถูกลบ, checkout review/สรุปจัดส่ง/ใบเสร็จ, `order/components/shipping-details`, `address-select`, `shipping`, `group-join` ไม่มี "TH")
72. (D6 — owner) เมนูข้าง: รวม `regions.flatMap((r) => r.countries ?? [])` ได้ ≤ 1 ประเทศ → ไม่ render `CountrySelect` ของ layout และ `country-select-arrow`; ≥ 2 → แสดงตามเดิม;
    `SelectTrigger` ของ `layout/components/country-select` ไม่มี className ขนาด (กฎ 75); `SheetDescription` คงข้อความเดิม (baseline กฎ 10)
73. (owner — gap) container ที่จัดช่องกรอกของทุกฟอร์มในตาราง inventory ของรอบ 48 (ระดับ grid/flex ของช่อง รวมคู่ `md:grid-cols-2`) ใช้ **`gap-4`** (16px ทั้งแนวตั้ง/แนวนอน) — ไม่มี `gap-2`, `gap-y-*`, `gap-x-*`
    ปนในระดับช่อง; ไม่ใช้ `FieldGroup` (default `gap-7` ต่างค่าที่ owner เลือก); ระยะภายใน `Field` (label–control–error) เป็นของ shadcn ไม่แก้
74. (owner 2026-11-28 — Q-R50-2 = ใช้ `Alert` **กับ error ระดับฟอร์ม** เช่น login ผิด, จ่ายเงินไม่สำเร็จ, ที่อยู่ไม่ครบ — ทาง (ข) ของ re-review #624) แยกสองแบบ **โดยไม่สร้าง component/prop ใหม่**:
    (a) **ระดับฟอร์ม/ขั้นของฟอร์ม** = `Alert` ของ shadcn (`pnpm dlx shadcn@4.23.1 add alert` — กฎ 64) ตามตัวอย่าง docs: `<Alert variant="destructive" id={id} data-testid="<เดิม>">` → icon `CircleAlert`
        (lucide, ไม่ส่ง `size-*`) → `<AlertDescription>{ข้อความ}</AlertDescription>` (ไม่มี `AlertTitle`); `ErrorMessage` ของ `checkout/components/error-message` (prop เดิม `error`/`id`/`data-testid`,
        `error` ว่าง → ไม่ render) เปลี่ยนไส้เป็นโครงนี้ และ**ใช้เฉพาะ error ระดับฟอร์ม/การกระทำ/ขั้น**; จุด hard-code แบบ (a) เปลี่ยนไปใช้ `ErrorMessage` —
        ยกเว้น `cart-error-notice` ที่ประกอบ `Alert` (variant `default`) + `AlertDescription` ตรงใน component เดิม (โทนกลาง ไม่ใช่ destructive)
    (b) **ในแถว/เซลล์/ใต้ตัวเลือก (inline)** = `FieldError` ของ `@/components/ui/field` ใช้ตรง (`<FieldError data-testid="<เดิม>">{ข้อความ}</FieldError>` — `text-sm text-destructive`, `role="alert"`, ไม่มีกรอบ;
        className layout ได้ เช่น `basis-full order-last`) — ไม่ผ่าน `ErrorMessage`
    (c) ตาราง testid (จากโค้ดจริง ณ `523056bb` — 12 ไฟล์ที่ import `ErrorMessage` + hard-code; testid ใหม่ที่ไม่อยู่ในตารางนี้ → reviewer ถาม planner):

    | testid | ไฟล์ (`src/modules/`) | แบบ |
    |---|---|---|
    | `login-error-message` | `account/components/login/index.tsx` | (a) |
    | `register-error`, `register-email-exists` (hard-code) | `account/components/register/index.tsx` | (a) |
    | `affiliate-login-error`, `affiliate-register-error` | `affiliate/components/auth-forms/index.tsx` | (a) |
    | `address-error-message` (×2) | `checkout/components/addresses/index.tsx` | (a) |
    | `address-error` (hard-code) | `account/components/address-card/{add-address,edit-address-modal}.tsx` | (a) |
    | `error-message` (Badge destructive ใน wrapper ที่มี transition — testid คงบน wrapper, `ErrorMessage` ไม่ส่ง testid อยู่ข้างใน) | `account/components/account-info/index.tsx` | (a) |
    | `promotion-error` (`id` ผูก `aria-describedby` — กฎ 32d) | `checkout/components/discount-code/index.tsx` | (a) — error ของฟอร์มโค้ดส่วนลด |
    | `delivery-option-error-message` | `checkout/components/shipping/index.tsx` | (a) — error ของขั้นจัดส่ง |
    | `payment-method-error-message`, `payment-session-pending-error` | `checkout/components/payment/index.tsx` | (a) |
    | `stripe-payment-error-message`, `manual-payment-error-message` (ผ่าน `PlaceOrderNotice`) | `checkout/components/payment-button/index.tsx` | (a) |
    | `promptpay-payment-error-message` (×4 — รวมกรณี Stripe ไม่พร้อม :76-79) | `checkout/components/promptpay-payment/index.tsx` | (a) |
    | `order-pay-error`, `order-pay-element-error` | `order/components/order-pay/index.tsx` | (a) |
    | `order-pay-card-error`, `promptpay-payment-error-message` | `order/components/order-pay/pay-buttons.tsx` | (a) |
    | `return-error`, `return-contact-store` (hard-code; มีลิงก์ติดต่อร้านใน `AlertDescription` ได้) | `returns/components/return-request-form/index.tsx` | (a) |
    | `group-join-error` (×2, hard-code) | `group-buy/components/group-page/group-join.tsx` | (a) |
    | `group-units-limit` (hard-code — ใต้รายการที่เลือก) | `group-buy/components/group-page/group-join.tsx` | (b) |
    | `product-error-message` (ใน `TableCell` ของแถวตะกร้า) | `cart/components/item/index.tsx:172` | (b) — เลิกใช้ `ErrorMessage` |
    | `cart-item-remove-error` (span `text-xs` ในแถว) | `common/components/delete-button/index.tsx` | (b) |
    | `review-flash-exceeds-customer-limit` (ขั้น review — กดสั่งซื้อไม่ได้) | `checkout/components/review/index.tsx:64-68` | (a) — error ของขั้น (21d) |
    | `add-variant-error` (กล่องเขียนเอง `border-destructive bg-muted p-4`) | `account/components/add-variant-error/index.tsx:84-86` | (a) — error ของการกระทำเพิ่มลงตะกร้าหลัง login (21d) |
    | `add-to-cart-error` | `products/components/product-actions/index.tsx:320-324` | (a) — error ของการกระทำ "เพิ่มลงตะกร้า" (21e) |
    | `mobile-add-to-cart-error` | `products/components/product-actions/mobile-actions.tsx:172-176` | (a) (21e) |
    | `group-create-team-error` | `home/components/campaigns/create-team-button.tsx:52` | (a) — error ของการกระทำ "สร้างทีม" (21e) |
    | `cart-error-notice` (กล่องเทา ข้อความสีปกติ — `?error=` จากการกลับจากหน้าชำระเงิน) | `cart/components/cart-error-notice/index.tsx:25-31` | (a) แต่ **`Alert` variant `default`** (คงโทนกลางแบบเดิม — PAY-12) (21e) |
    | `flash-qty-exceeds-remaining` (ใต้ตัวเลือกจำนวนบน PDP) | `products/components/flash-sale/qty-exceeds-remaining.tsx:15-17` | (b) — ผูกกับตัวเลือกจำนวน (21e) |
    | `flash-customer-limit-reached` (ใต้ตัวเลือกจำนวน; `flash-customer-limit` ข้างกันเป็นข้อความปกติ ไม่เปลี่ยน) | `products/components/flash-sale/customer-limit.tsx:31-33` | ~~(b) (21e)~~ **ไม่รวม** ตั้งแต่รอบ 52 FS-37 — ข้อความสถานะสี muted (ยังซื้อได้ราคาปกติ; spec 03 กฎข้อ 42d) |
    | `cart-flash-exceeds-remaining`, `cart-flash-exceeds-customer-limit` (ในแถวตะกร้า) | `cart/components/flash-exceeds-remaining/index.tsx:15-16,39-40` | (b) (21e) |
    | `group-leave-error` (ในแถวคำสั่งซื้อกลุ่ม) | `group-buy/components/account-group-orders/leave-button.tsx:72` | (b) — ผูกกับแถว (21e) |
    | `products-error`, `search-drawer-error`, `nav-cart-dropdown-error`, `group-orders-error`, `affiliate-portal-error`, `verify-account-error` | `store-hits`, `layout/search`, `cart-dropdown`, `account-group-orders/index.tsx:28`, `affiliate/portal-error`, `account/verify-account` | **ไม่รวม** — ข้อความแทนเนื้อหาของส่วน/หน้าเมื่อโหลดไม่ได้ (empty state) ไม่ใช่ error ของฟอร์มหรือการกระทำ |
    | `overview-orders-error` (ส่วน "คำสั่งซื้อล่าสุด" ของ overview บัญชี — CORE-110, spec 01 กฎข้อ 171) | `account/components/overview/index.tsx` | **ไม่รวม** — ข้อความแทนเนื้อหาเมื่อ `listOrders`/GB-8 โหลดไม่ได้ style เดียวกับ `group-orders-error` (AC-242) |
    | `checkout-refunded-notice`, `payment-session-reset-notice` (`role="alert"` สีปกติ มีปุ่ม/ลิงก์ในบรรทัด) | `checkout/components/payment-button/index.tsx:89`, `checkout/components/payment/index.tsx:377` | **ไม่รวม** — notice ของสถานะ ไม่ใช่ error; มีปุ่มการกระทำในบรรทัด (layout เฉพาะ — PAY-16/FS-22) |
    | `checkout-processing-notice`, `order-pay-refund-notice`, `group-order-refund-notice`, `affiliate-status-notice`, `login-payment-received-notice` (ข้อความ/กล่องสีปกติบอกสถานะ) | `checkout/components/payment-button/index.tsx`, `order/components/order-pay/index.tsx`, `group-buy/components/account-group-orders/index.tsx`, `affiliate/components/status-notice/index.tsx`, `account/templates/login-template.tsx` | **ไม่รวม** — notice ของสถานะ (ชำระแล้ว/กำลังดำเนินการ/คืนเงิน/สถานะ affiliate) ไม่ใช่ error ของฟอร์มหรือการกระทำ (review #624 รอบสี่) |
    | `review-refunded-notice`, `promptpay-refunded` (`RefundedGoToCart` ข้อความสีจาง + ลิงก์ไปตะกร้า) | `checkout/components/review/index.tsx`, `checkout/components/refunded-go-to-cart`, `checkout/components/promptpay-payment` | **ไม่รวม** — notice ของสถานะ (คืนเงินแล้ว) เหมือน `checkout-refunded-notice` (SFUI-21d ถาม) |
    | `flash-sold-out` (รอบ 52 FS-37: สี muted แล้ว — ไม่ใช้ `text-destructive`, spec 03 กฎข้อ 42d), `flash-card-sold-out` (รอบ 54 FS-41: สี muted แล้ว — ไม่ใช้ `text-destructive`, spec 03 กฎข้อ 46; **r74 FS-N4 ลบออกจากการ์ดแล้ว — spec 03 กฎข้อ 56**), "สินค้าหมดแล้ว" ของ `flash-campaign-card`; ราคา `text-red-700` ของ `store-hits/price.tsx` | `products/components/flash-sale/index.tsx:186,273`, `home/components/campaigns/flash-campaign-card.tsx:19`, `store/components/store-hits/price.tsx:48` | **ไม่รวม** — ป้ายสถานะ/ราคา ไม่ใช่ error |
    | `*` ของ label (`text-destructive`) | `common/components/input`, `profile-billing-address`, `checkout/components/country-select` | **ไม่รวม** — ป้ายบังคับ (กฎ 30) |

    ที่มาของตาราง: grep `text-destructive`, `text-red-`, `text-rose-`, `role="alert"`, `<ErrorMessage` และ testid ที่มี `error`/`warning`/`limit`/`exceeds`/`reached`/`notice` ใน `src/**` (ไม่ใช่ test) ณ `523056bb` —
    builder grep ซ้ำตอนเริ่ม 21d/21e; เจอตัวที่ไม่อยู่ในตาราง → หยุดถาม planner (ไม่จัดเอง)

    (d) ทั้งสองแบบ: testid คงเดิมบน root (`Alert`/`FieldError` — `role="alert"` จาก component); `id` ของ `promotion-error` อยู่บน root; `textContent` = ข้อความเดิม (icon ไม่มีข้อความ);
        ไม่มี className ที่เปลี่ยนสี/padding/ขนาดตัวอักษรของ `Alert`/`FieldError` (ระยะห่าง/ตำแหน่งภายนอกได้); ไม่มี `text-rose-` ใน `src/**` (ไม่ใช่ test); error ระดับช่อง (`useFieldError`, กฎ 32) ไม่เปลี่ยน;
        ข้อความสำเร็จ (`success-message` Badge) ไม่อยู่ในขอบเขต; **ผลข้างเคียงที่ตั้งใจ**: ตัวที่เดิมไม่มี `role="alert"` (`group-units-limit`, `group-leave-error`, `cart-flash-exceeds-*`,
        `return-error`, `return-contact-store`, `address-error` ฯลฯ) ได้ `role="alert"` จาก `Alert`/`FieldError` — screen reader อ่านเมื่อปรากฏ (ไม่มี e2e ที่ใช้ `getByRole("alert")` — ตรวจแล้วใน re-review #624)
75. `SelectTrigger` ทุกตัวใน `src/modules/**` ไม่มี className ขนาด (`h-*`, `px-*`, `py-*`, `text-*` ขนาด) — layout `w-full`/`w-auto` ได้ (กฎ 40b); ใช้กับ `checkout/address-select` และ `layout/country-select`
76. ปุ่มปิด overlay ในตาราง inventory ข้อ 35 = `DialogClose asChild`/`SheetClose asChild` → `<Button variant="ghost" size="icon" aria-label="<ไทยเดิม>" data-testid="<เดิม>">` + icon `X` (default `size-4`);
    ยังใช้ `showCloseButton={false}` กับ content ของ `ui/` (ปุ่มในตัวมีข้อความ "Close" — กฎ 3); focus/Escape/คืน focus ตามกฎ 11
77. (owner — h1) ทุก `<h1` ใน `src/**` ยกเว้น `modules/home/components/hero` มี className ด้าน typography **เท่านี้**: `text-3xl font-semibold tracking-tight` (+ สี `text-foreground` และ layout ภายนอกได้;
    ไม่มี `uppercase`, `text-[…]`, `text-{xs…2xl}`, `leading-*`, `font-{normal,medium,bold}`) → computed ทุกหน้า font-size 32px (`--text-3xl` ของ theme = 2rem), font-weight 600, letter-spacing และ line-height เท่ากันทุกหน้า,
    `text-transform: none`; `<h1>` ที่เดิมไม่มี class (เช่น `store-page-title`) ใส่ class เดียวกัน; หัวข้อระดับอื่น (h2/h3) ไม่อยู่ในขอบเขต
78. testid/ข้อความ/baseline/e2e: testid เดิมคงที่บน element ที่ทำหน้าที่เดิม (ยกเว้นที่กฎ 70/71 ลบ); `e2e/support/sfui-baseline.json` แก้ได้**เฉพาะ**: ลบ testid `shipping-country-select`, `billing-country-select`, `country-select`,
    `billing-country-code-select`, `address-province-country` และข้อความ `เลือกประเทศ` (20b/20c), ข้อความ `MISSING_ADDRESS_MESSAGE` เป็นค่าใหม่ของกฎ 69 (20a); e2e เดิมแก้ได้เฉพาะไฟล์ที่ task ระบุในตาราง Tasks
    และเฉพาะ (i) ค่าที่คาดของขนาด/ฟอนต์ที่รอบนี้ตั้งใจเปลี่ยน (`sfui-3d-payment`, `core-79`, `core-90`, `sfui-9a..9e-font`, `sfui-5b-catalog`, `sfui-5c-checkout-heading`, `sfui-6-parity` ถ้าเกี่ยว; ของ error ตามกฎ 74 (SFUI-21d): `sfui-9c-font.spec.ts:99-101` (`address-error-message`)
    และ `sfui-9a-font.spec.ts:155-157` (`cart-item-remove-error`) — เฉพาะค่าที่คาดของฟอนต์ ที่ grep `font(`/`getComputedStyle`/`toHaveCSS` บน testid ในตารางกฎ 74c พบ ณ `523056bb`;
    **แก้ในรอบ 50 — SFUI-23**: + ค่าฟอนต์ของประโยคลิงก์สลับใน `sfui-9d-font.spec.ts` (กฎ 85) และค่าขนาด/ตำแหน่งของ element ใน inventory 38–42 ที่ e2e เดิม assert),
    (ii) ลบบรรทัดเลือก/ตรวจประเทศ (20b), (iii) เพิ่มบรรทัดกรอกจังหวัด + fixture API ที่อยู่ที่บันทึกไว้เติม `province` (20a — เพิ่มอย่างเดียว), (iv) ตัวโต้ตอบที่ element เปลี่ยนชนิด (checkbox ตัวกรอง, chip, แบ่งหน้า, การ์ดตัวเลือกจัดส่ง/ชำระเงินที่ข้อความย้ายออกจาก `RadioGroupItem` ไปอยู่ใน `FieldLabel` — กฎ 80)
    โดย assertion ผลทางธุรกิจคงเดิม
79. ปิดรอบ (SFUI-22): ไม่มี JSX `<button` ใน `src/modules/**`, `src/app/**` (ไม่ใช่ test) นอก allow-list ใน guard (ไฟล์ + testid + เหตุผล — เช่น trigger ของ Radix ที่ใช้ `asChild` ไม่ได้);
    ปุ่มที่ไม่อยู่ใต้กฎขนาด (**รายการปิด**): `RadioGroupItem`, `Checkbox`, `AccordionTrigger`, `SelectTrigger`, `ToggleGroupItem` (36px โดย default อยู่แล้ว), `SheetTrigger` ของ `nav-menu-button`, การ์ด `add-address-button`,
    `[data-slot="input-group-addon"] [data-size="icon-xs"]`; ถ้า SFUI-22 พบปุ่มอื่นที่ไม่ใช่ 36px หรือ `<button` ดิบที่ไม่อยู่ใน allow-list → **หยุดรายงาน planner** (ไม่เพิ่มรายการยกเว้น/allow-list เอง)
80. (owner 2026-11-28 — Q-R50-1 = ทำรอบนี้) การ์ดตัวเลือกจัดส่ง (`checkout/components/shipping/index.tsx` 3 จุดที่ใช้ `OPTION_CLASS`) และชำระเงิน (`checkout/components/payment-container/index.tsx` ทั้ง `PaymentContainer`
    และ `StripePaymentContainer`) ใช้**โครงเดียวกัน = pattern "Choice Card" ของ docs shadcn (`field` + `radio-group`)**: ภายใน `RadioGroup` เดิม → `FieldLabel htmlFor={id}` → `Field orientation="horizontal"`
    → `FieldContent` (`FieldTitle` = ชื่อวิธี/ตัวเลือก, `FieldDescription` = ราคา/รายละเอียด หรือ icon ของวิธีชำระ) → `RadioGroupItem value id` (indicator ของ shadcn — **เลิก** `OptionDot`/การซ่อน
    `[data-slot=radio-group-indicator]` และ className ที่ทำให้ `RadioGroupItem` เต็มการ์ด); กรอบ/สีเมื่อเลือกมาจาก `FieldLabel` ของ `ui/field` (`has-data-[state=checked]:border-primary bg-primary/5`) —
    ลบ `OPTION_CLASS` และกรอบของ container ใน `payment-container`; **testid และ attribute ที่ e2e อ่าน (`delivery-option-radio`, `payment-option-<id>`, `data-option-id`, `data-provider`, `aria-disabled`, `aria-checked`)
    คงอยู่บน `RadioGroupItem`** (`role="radio"` — กฎ 9); ช่องกรอกบัตร/QR (children ของ `PaymentContainer`) render **ถัดจาก `FieldLabel` นอก label** ใน wrapper `flex flex-col gap-2` ของรายการนั้น
    (ไม่มี iframe ของ Stripe ใน `<label>`); คลิกที่ใดก็ได้ในการ์ด (label) เลือกตัวเลือก, ลูกศรเปลี่ยนตัวเลือก (กฎ 12), disabled คงพฤติกรรมเดิม; ไม่ใส่ className ที่เปลี่ยนสไตล์ของ part ใน `ui/field`/`ui/radio-group`
    (ระยะห่างระหว่างการ์ด `gap-*` ของ container ได้)

#### กฎ 81–85 — เก็บตกจาก qa ปลาย stack (SFUI-23, owner 2026-11-28 สั่งแก้ก่อน v0.4.0)
81. (D1 — inventory 38) `<form>` ทั้งสองของ `affiliate/components/auth-forms` ใช้ `flex flex-col gap-4` แทน `gap-y-2` — อยู่ในขอบเขตกฎ 73 อยู่แล้ว (ฟอร์ม affiliate ของ 12c) แต่ตกจากรายการไฟล์ข้อ 32;
    `mb-4` ของหัวข้อและ `mt-4` ของ `SubmitButton` คงไว้ (ระยะภายนอก); เพิ่มไฟล์นี้ใน `GAP_FILES` ของ `sfui-21-consistency.unit.spec.ts` (**แก้ในรอบ 50 — SFUI-23**: AC-66 ครอบไฟล์นี้ด้วย)
82. (D2 — inventory 39) `FreeShippingPopup`: root `fixed bottom-5 inset-x-5 sm:left-auto` (แทน `right-5`; ขวา 20px ทุกขนาด, < 640px ซ้าย 20px ด้วย) + `pointer-events-none`
    และลูกตรงทั้งสอง (แถวปุ่มปิด, กล่องเนื้อหา) `pointer-events-auto` (root กว้างเต็มจอเมื่อแคบ — พื้นที่ว่างข้างปุ่มปิดต้องไม่กินการแตะของหน้า);
    กล่องเนื้อหา `w-full sm:w-[400px]` (แทน `w-[400px]`); แถวข้อความ `flex justify-between` เพิ่ม `flex-wrap gap-x-2` ได้ถ้าข้อความล้น;
    สี/ข้อความ/testid/transition/เงื่อนไขแสดง-ซ่อนเดิม; ≥ 640px หน้าตาเดิม (กว้าง 400px ชิดขวา 20px)
83. (D3 — inventory 40) ลิงก์สองตัวในกล่อง = `Button asChild` ครอบ `LocalizedClientLink` (กฎ 60) size default: "ดูตะกร้าสินค้า" `variant="ghost"` (`href="/cart"`, testid ใหม่ `free-shipping-nudge-cart-link`),
    "ดูสินค้า" `variant="secondary"` + `className="grow"` (`href="/store"`, testid ใหม่ `free-shipping-nudge-store-link`) — ไม่มี className อื่น (กฎ 59; ไม่ใส่ `rounded-*`/`text-[15px]`/`outline-hidden`/สีทับ);
    focus ring = default ของ `buttonVariants` (`focus-visible:ring-[3px]`); เหตุผลของ variant: กล่องพื้นดำ — `outline`/`default` มีพื้น `bg-background`/`bg-primary` ทั้งคู่จนลำดับความสำคัญหาย,
    `ghost` สืบสีขาวของกล่อง (ใกล้ปุ่มโปร่งเดิม) และ `secondary` พื้นอ่อน (ใกล้ปุ่มขาวเดิม); testid ใหม่ 2 ตัวไม่ต้องเพิ่มใน `sfui-baseline.json` — ถ้า guard ของ baseline บังคับ
    ให้เพิ่มได้เฉพาะ 2 ตัวนี้ (**แก้ในรอบ 50 — SFUI-23**: ข้อยกเว้นของกฎ 78)
84. (qa "ควรพิจารณา" 1 — inventory 41) ปุ่ม ghost/link ที่มีข้อความและวางชิดแนวคอลัมน์ ใช้ **margin ติดลบเท่า padding แนวนอนของ size default** ด้านที่ชิดคอลัมน์ ให้ข้อความตรงแนว
    (**รายการปิด**; ±1px วัดจาก `Range` ของ text node):

    | testid | margin | ขอบข้อความต้องตรงกับ |
    |---|---|---|
    | `logout-button` ใน `mobile-account-nav` | `-ml-4` | ขอบซ้ายของ icon (`svg`) ใน `profile-link` |
    | `logout-button` ใน `account-nav` (desktop) | `-ml-4` | ขอบซ้ายข้อความของ `overview-link` |
    | `add-discount-button` | `-ml-4` | ขอบซ้ายของ `<form>` ที่ครอบ (**r76b CORE-N35: ขอบซ้ายของ `discount-code-section` — `div` ที่แทน form เดิม; form ย้ายเข้า dialog — spec 01 กฎ 217a1–a2**) |
    | `register-login-link` (ใน `AlertDescription` ของ `register-email-exists` — grid `justify-items-start` ปุ่มขึ้นบรรทัดของตัวเอง) | `-ml-4` | ขอบซ้ายของข้อความ `<span>` ใน `AlertDescription` เดียวกัน |
    | `edit-address-button`, `edit-delivery-button`, `edit-payment-button` | `-mr-4` | ขอบขวาของแถวหัวข้อ (ancestor ที่ใกล้ที่สุดซึ่ง computed `justify-content` = `space-between`) |

    16px = `px-4` ของ size default (ปุ่มที่มี `svg` ใช้ `-ml-3`/`-mr-3` ตาม `has-[>svg]:px-3` — ในรายการไม่มี); ห้าม `px-0`/`p-0`, variant/size ใหม่, แก้ `ui/button.tsx` (กฎ 59, ADR-030) —
    margin เป็น layout ภายนอกที่กฎ 59 อนุญาต ขนาด 36px/padding/hover/focus ring/พื้นที่กดคงตาม default (AC-56, AC-59 ไม่เปลี่ยน — margin ไม่อยู่ในเกณฑ์ "เท่ากัน" ของ `logout-button` กับ `affiliate-logout`);
    shadcn ไม่มี variant/size ที่ไม่มี padding จึงไม่มีทางที่ "ตรง default" กว่านี้โดยไม่ลดพื้นที่กด; **ไม่รวม** (คง default): `affiliate-logout` (**แทนด้วยกฎ 91a — รอบ 51 ชุด B**; เดิม: หัว `flex-wrap` — จอกว้างอยู่ขวา, 390 ขึ้นบรรทัดชิดซ้าย
    ไม่มีด้านเดียวที่ตรงแนว), `clear-refinements`, `cart-item-remove-button`, `address-edit-button`/`address-delete-button`, `payment-session-retry`, ghost ของ `group-join`, ลิงก์สลับของกฎ 85;
    พบปุ่มอื่นที่เยื้องแบบนี้ → หยุดแจ้ง planner (ไม่เพิ่มรายการเอง)
85. (qa "ควรพิจารณา" 2 — inventory 42) ประโยคลิงก์สลับของ `login` (`login-to-register-button`) และ `register` (`register-to-login-button`): แทน `<span className="… text-xs … mt-6">ข้อความ{" "}<Button …/>.</span>`
    ด้วย `<div className="mt-6 flex flex-wrap items-center justify-center text-sm text-foreground">` → `<span>ยังไม่เป็นสมาชิก?</span>` (register: `เป็นสมาชิกอยู่แล้ว?`) → `<Button type="button" variant="link" …>` เดิม
    (ไม่มี className, testid/`onClick`/ข้อความเดิม); **ไม่มี `{" "}` และไม่มี `.` ท้ายประโยค**; ระยะระหว่างประโยคกับข้อความลิงก์ = padding ซ้าย 16px ของปุ่ม (ไม่ใช้ margin ติดลบ — padding ทำหน้าที่เว้นวรรค
    และ margin ติดลบจะให้พื้นที่กดของปุ่มทับข้อความประโยค); ประโยคกับปุ่มขนาดตัวอักษรเดียวกัน (14px — `text-sm` เท่า `buttonVariants`) แบบ block login ของ shadcn (`text-center text-sm` + ลิงก์ท้ายประโยค)
    แต่ลิงก์ยังเป็น `Button variant="link"` size default 36px ตาม ADR-034/กฎ 63b — **AC-58 คงเดิมไม่ขัด**; ประโยคนโยบายของ register (`register-privacy-link`, `register-terms-link` — ลิงก์ข้อความ ไม่ใช่ปุ่ม) ไม่อยู่ในขอบเขต;
    spec 01 กฎข้อ 155 (d) + AC-196 ท่อน "." ของปุ่มสลับ → ไม่มี "." แล้ว (**แก้ในรอบ 50 — SFUI-23**; หมายเหตุใน spec 01); e2e เดิม: ค่าฟอนต์ของ parent ปุ่มสลับใน `sfui-9d-font.spec.ts` (~บรรทัด 51 `SMALL_REGULAR` → 14px) แก้ได้ตามกฎ 78 (i)

### Acceptance criteria (ต่อจาก AC-54)
- AC-55 (SFUI-19a, กฎ 59, 62) ☑ #625 static ใหม่ `e2e/sfui-19-button-size.unit.spec.ts` (แทน `sfui-button-lg.unit.spec.ts` ที่ถูกลบ): parse TSX ของ `src/modules/**`, `src/app/**`, `src/components/*.tsx` (นอก `ui/`) —
  ทุก JSX `<Button`/`<…Close asChild><Button` และ call `buttonVariants(...)` มี `size` ไม่มี/`"default"`/`"icon"`; className (string literal, template, `cn(...)` ที่ครอบ) ไม่มี token ขนาดของกฎ 59;
  `<InputGroupButton` มี `size="icon-xs"` และเป็นลูกของ `InputGroupAddon`; positive/negative control ในไฟล์ (เช่น `<Button size="lg">`, `<Button className="h-12">`, `buttonVariants({ size: "sm" })`, `<Button className="md:h-10">` → ผิด;
  `<Button className="w-full mt-4">`, `<Button size="icon" aria-label="ลบ">` → ผ่าน); `globals.css` ไม่มี `contrast-btn`; ไฟล์ `e2e/sfui-button-lg.unit.spec.ts` ไม่มีแล้ว
- AC-56 (SFUI-19a, กฎ 58–59) ☑ #625 e2e ใหม่ `e2e/sfui-19-button-size.spec.ts`: Given viewport `1280×800` และ `390×844` บนชุดหน้า P (หน้าแรก, `/store`, PDP, `/cart` มีสินค้า, cart dropdown เปิด, checkout `step=address|delivery|payment|review`,
  `/account` overview/profile (เปิด `edit-panel`)/addresses (เปิด modal เพิ่ม/แก้)/orders/order details, order confirmed, หน้าจ่าย order ค้างจ่าย, `/g/<token>`, `/account/vouchers` ที่มี voucher, หน้าคืนเงินแล้วไปตะกร้าถ้าสร้างได้ใน test)
  When อ่านทุก element ที่มองเห็นและตรง `button, [data-variant][data-size]:not([data-slot="toggle-group"]), [role="button"]` (**แก้ในรอบ 50 — SFUI-22 ตาม review 19b**: เดิม `[data-slot="button"]` ซึ่งไม่จับ Button ใต้ `<…Trigger asChild>` ที่ Slot ทับ `data-slot`;
  `[data-variant][data-size]` ครอบ `Button asChild` บน `<a>`/`<span>`) ที่ไม่อยู่ในรายการปิดของกฎ 79 **และยกเว้น `[data-slot="input-group-addon"] [data-size="icon-xs"]`** (ข้อยกเว้นของกฎ 59 — `<t>-toggle` ของช่องรหัสผ่าน, `store-search-clear`;
  ตรวจแยกว่าเป็น 24×24) Then `getComputedStyle(el).height` = `36px` และ `data-size="icon"` → width = `36px` ด้วย; และ testid ของตาราง inventory ข้อ 1–12 ที่อยู่ในหน้าสูง 36px (±0.5)
- AC-57 (SFUI-19a, กฎ 61) ☑ #625 e2e (Stripe test จริง — CI มี secret): แก้ `sfui-3d-payment.spec.ts` step D-1 → `submit-payment-button` สูง 36px และหลัง `fillCard` (บัตร `4242…`) `elementFromPoint` ที่จุดกลางของปุ่มคือปุ่ม/ลูกของปุ่ม,
  คลิกแล้ว URL มี `step=review`; ใหม่ (ใน `sfui-19-button-size.spec.ts`): บัตร 3DS (`4000 0027 6000 3184`) → กด `submit-order-button` → challenge → คำสั่งซื้อสำเร็จ; พร้อมเพย์ → กดปุ่มของพร้อมเพย์แล้ว QR แสดง;
  e2e เดิมที่จ่ายผ่าน `support/stripe.ts` ผ่านโดยไม่แก้ assertion (CI ชุดเต็ม) — `support/stripe.ts` เพิ่ม `waitUntilHittable` (scroll แล้วรอ `elementFromPoint` ที่จุดกลางเป็นปุ่ม + boundingBox นิ่ง ก่อนคลิกครั้งเดียว ไม่ retry click) ใน `continueToReview` (review SFUI-19a: ปุ่ม 36px ทำให้คลิกที่ Playwright ส่งทันทีหลัง scroll ถูก hit-test กับตำแหน่งเดิมของ iframe Stripe — จังหวะ automation ไม่ใช่ปุ่มถูกบัง)
- AC-58 (SFUI-19b, กฎ 60, 63b) ☑ #626 e2e: แก้ `core-79-login-link-mobile.spec.ts` และ `core-90-auth-toggle.spec.ts` เฉพาะเกณฑ์ขนาด → ที่ 375×812 `register-login-link`, `login-to-register-button`, `register-to-login-button`
  มี `data-slot="button"`, `data-variant="link"`, สูง 36px; พฤติกรรมเดิมผ่าน (เติมอีเมลในฟอร์ม login, `register-button` บนหน้า login = 0 ตัว)
- AC-59 (SFUI-19b, กฎ 60) ☑ #626 e2e ใหม่ (ใน `sfui-19-button-size.spec.ts`): ข้อ 14–20 ของตาราง — `order-return-button` เป็น `<a>` ที่มี `data-slot="button"` `data-variant="outline"` (Tab หยุด 1 ครั้ง);
  `edit-address-button`/`edit-delivery-button`/`edit-payment-button`/`add-discount-button` `data-variant="link"`; `address-edit-button`/`address-delete-button`/`logout-button`/`affiliate-logout` `data-variant="ghost"` และ
  `logout-button` กับ `affiliate-logout` มี computed `height`/`padding`/`font-size`/`color` เท่ากัน; `product-delete-button`/`open-order-button` `data-size="icon"` 36×36 มี `aria-label` ไทย; `cart-item-remove-button` ghost `data-size="default"` (มีข้อความ `ลบ` — กฎ 60 / inventory 18; **แก้ในรอบ 50 — SFUI-22 ตามคำตัดสิน review 19b**: เดิมระบุเป็น icon);
  ทุกตัวสูง 36px; e2e เดิมที่กดปุ่มเหล่านี้ผ่านโดยไม่แก้
- AC-60 (SFUI-19c, กฎ 64–66) ☑ #627 (1) static: `src/components/ui/pagination.tsx` อยู่ใน `shadcn-ui.json` (AC-19 ผ่าน), `--dry-run --diff` ของ `pagination` และ `button` = "No changes." (บันทึกใน PR); `sfui-13-form-guard` ผ่านตามกฎ 65d;
  (2) e2e ใหม่ `e2e/sfui-19c-search-pagination.spec.ts`: `search-query-input` `data-slot="input"` สูง 36px และ `search-submit` `data-slot="button"` สูง 36px; ปิด JS แล้วกรอก + submit → URL `/th/search?q=<คำ>`;
  `store-search-input` อยู่ใน `[data-slot="input-group"]` สูง 36px, พิมพ์แล้ว `store-search-clear` (`InputGroupButton` render `ui/button` → DOM มี `data-slot="button"` + `data-size="icon-xs"`
  และอยู่ภายใน `[data-slot="input-group-addon"]`, `aria-label` = `ล้างคำค้นหา`) กดแล้วช่องว่าง;
  `product-pagination` เป็น `nav` `aria-label="แบ่งหน้า"`, ลิงก์หน้า 36×36 มี `href` ของหน้านั้น, หน้าปัจจุบัน `aria-current="page"`, กด `หน้า 2` → ผลลัพธ์ชุดใหม่และ URL มีหน้า 2; แบ่งหน้าของ `/account/orders` กดหน้า 2 → `?page=2`;
  ไม่มีข้อความ `Previous`/`Next`/`More pages`/`pagination` ใน `textContent`/`aria-label` ของหน้า
- AC-61 (SFUI-19d, กฎ 64, 67–68) ☑ #628 (1) static: `toggle.tsx`, `toggle-group.tsx` ใน `shadcn-ui.json`; allow-list ของ `sfui-13-form-guard` ไม่มีรายการ checkbox ของ `on-sale-toggle`/`refinement-group`; `AccordionTrigger` ในสองไฟล์ไม่มี className ขนาด;
  (2) e2e ใหม่ `e2e/sfui-19d-refinements.spec.ts` บน `/store`: `option-refinement` เป็น `[data-slot="toggle-group-item"]` สูง 36px, กดแล้ว `aria-pressed="true"` และรายการสินค้าถูกกรอง, กดซ้ำ → `false` และกลับครบ;
  `refinement-<attribute>`/`on-sale-toggle` เป็น `role="checkbox"` 16×16, คลิก label แล้ว `aria-checked="true"` และกรองจริง; `remove-refinement`/`clear-refinements` สูง 36px กดแล้วลบตัวกรอง;
  AccordionTrigger ของ PDP tabs และกลุ่มตัวเลือกใน store มี computed padding เท่ากัน; e2e เดิมของตัวกรอง (grep testid เหล่านี้) ผ่านโดยแก้ตามกฎ 78 (iv) เท่านั้น
- AC-62 (SFUI-20a, กฎ 69) ☑ #629 unit: `address-required` — `province` ว่าง/ช่องว่างล้วน/zero-width → missing; `MISSING_ADDRESS_MESSAGE` ตรงตัวกับกฎ 69 (`error-message.test.ts`, `core-63-address-invisible.test.ts` ส่วนข้อความ);
  e2e (ใน `e2e/sfui-20-address.spec.ts` ใหม่): ทั้ง 5 ฟอร์ม ช่องจังหวัด `required` และ label มี `*`; ส่งโดยจังหวัดว่าง → `<t>-error` = `fieldErrorMessage` จาก label จริง ไม่ส่ง server action;
  จังหวัดเป็นช่องว่างล้วน → `address-error-message` (checkout) / `address-error` (modal ที่อยู่ในบัญชี) = `MISSING_ADDRESS_MESSAGE` ใหม่ (ค่าจาก import ไม่ hard-code) และ ≠ ข้อความ fallback; e2e เดิมที่กรอกที่อยู่ผ่านโดยเพิ่มบรรทัดกรอกจังหวัด
- AC-63 (SFUI-20b, กฎ 70) ☑ #630 e2e (ใน `sfui-20-address.spec.ts`): ทั้ง 5 ฟอร์ม ไม่มี testid ประเทศเดิมและไม่มี `[role="combobox"]` ภายในฟอร์มที่ label/ชื่อเป็นประเทศ; มี `input[type="hidden"][name="<ชื่อเดิม>"][value="th"]`;
  checkout ส่งที่อยู่ → `cart.shipping_address.country_code` และ `billing_address.country_code` = `th` (API); modal เพิ่มที่อยู่ (เดิมขึ้น "กรุณาเลือกประเทศ") บันทึกสำเร็จ → ที่อยู่ใน `/store/customers/me/addresses` `country_code` = `th`;
  แก้ที่อยู่ + ที่อยู่ใบเสร็จของโปรไฟล์ → `th`; **ลูกค้าที่มีที่อยู่ที่บันทึกไว้ (สร้างผ่าน API, `country_code: "th"`) เลือกจาก `shipping-address-select` → trigger แสดงข้อความของที่อยู่นั้น
  (ข้อความของ trigger มี `address_1` ของที่อยู่นั้น และ trigger ไม่มี `data-placeholder`) ทั้งก่อนส่งและหลัง reload ที่ cart มีที่อยู่นั้นแล้ว** (กฎ 70 ทาง (ก));
  static: ไม่มีไดเรกทอรี/การ import `modules/checkout/components/country-select`; unit `address-required` มี `ADDRESS_COUNTRY_CODE === "th"`
- AC-64 (SFUI-20c, กฎ 71–72) ☑ #631 unit `address-lines.test.ts`: คืน `[line]` ไม่มีรหัสประเทศ, ทุกช่องว่าง → `[]`; unit ใหม่ `side-menu` (render จริง): regions รวม 1 ประเทศ → ไม่มี `country-select-button`/`country-select-arrow`, 2 ประเทศ → มี;
  e2e (ใน `sfui-20-address.spec.ts`): สรุปที่อยู่ของ checkout review (`shipping-address-summary` + ใบเสร็จ), หน้าคำสั่งซื้อ, รายการ `shipping-address-select`, การ์ดที่อยู่, `current-info` ของที่อยู่ใบเสร็จ ไม่มีคำ `TH`/`Thailand`/`ประเทศไทย`
  (regex คำเต็ม) และไม่มี `address-province-country`; เมนูข้าง (seed มีไทยประเทศเดียว) ไม่มี `country-select-button`; แก้ `sfui-3b-sheet.spec.ts` ขั้นรายการประเทศ → ตรวจว่าไม่แสดง (กฎ 78 (ii))
- AC-65 (SFUI-21b, กฎ 77) ☑ #632 (1) static ใหม่ใน `e2e/sfui-21-consistency.unit.spec.ts`: ทุก `<h1` ใน `src/**` (ไม่ใช่ test, ยกเว้น hero) มี token `text-3xl`, `font-semibold`, `tracking-tight` และไม่มี token typography อื่นของกฎ 77;
  (2) e2e ใหม่ `e2e/sfui-21-heading.spec.ts`: หน้าที่มี `h1` ในชุด P + login/register/verify/affiliate login/affiliate dashboard (payouts, earnings, profile, programs)/search/policy/404/categories/collections
  ที่ 1280 และ 390 — computed `font-size` = `32px`, `font-weight` = `600`, `text-transform` = `none`, `letter-spacing` และ `line-height` เท่ากันทุกหน้า; hero คงค่าเดิม (`sfui-5b-catalog` ข้อ hero ไม่แก้)
- AC-66 (SFUI-21a, กฎ 73, 75–76) ☑ #633 (**แก้ในรอบ 50 — SFUI-23**: (1) และ (2) ครอบฟอร์ม affiliate login/สมัคร (inventory 38) ด้วย — ดู AC-72) (1) static (ใน `sfui-21-consistency.unit.spec.ts`): container ช่องของไฟล์ในข้อ 32 ไม่มี `gap-2`/`gap-y-`/`gap-x-`; `SelectTrigger` ใน `src/modules/**` ไม่มี className ขนาด;
  ปุ่มปิดในข้อ 35 เป็น `Button` ภายใต้ `DialogClose`/`SheetClose asChild`; (2) e2e ใหม่ `e2e/sfui-21-forms.spec.ts`: ทุกฟอร์มในตาราง inventory รอบ 48 (เปิด `edit-panel`/`Dialog` ก่อนวัด) container ของช่อง
  computed `row-gap` = `16px` (และ `column-gap` = `16px` ที่ ≥ 768px สำหรับคู่); `shipping-address-select` สูง 36px; ปุ่มปิด `close-modal-button`/`close-menu-button`/ปุ่มปิด search drawer/mobile actions สูงและกว้าง 36px,
  `aria-label` ไทย, `Escape` ยังปิด, focus กลับ trigger (กฎ 11)
- AC-67 (SFUI-22, กฎ 79) ☑ #637 (1) static (ใน `sfui-21-consistency.unit.spec.ts`): ไม่มี JSX `<button` นอก allow-list ของกฎ 79; (2) e2e (ใน `sfui-19-button-size.spec.ts` ขยาย): ชุดหน้า P + หน้า login/register/store ที่ 1280 และ 390 —
  ทุก element ที่มองเห็นและตรง `button, [data-variant][data-size]:not([data-slot="toggle-group"]), [role="button"]` (**แก้ในรอบ 50 — SFUI-22 ตาม review 19b**: เดิม `button, a[data-slot="button"], [role="button"]`) + ลิงก์ที่ใช้ `buttonVariants(...)` ตรง (ไม่มี `data-variant` — review 19a: `hero-cta`, `order-details-link`, `continue-shopping-button`, `group-order-*-link`, `pagination-link`) ที่ไม่อยู่ในรายการยกเว้นของกฎ 79 (รายการปิด — เจอนอกรายการ = หยุดแจ้ง planner ไม่เพิ่มเอง) สูง 36px (icon 36×36); (3) AC-5, AC-17, AC-19 ผ่าน
- AC-68 (ทุก task รอบ 50) ☑ #625…#637 reviewer: `git diff origin/develop --stat -- apps/backend apps/storefront/package.json pnpm-lock.yaml` ว่าง; `apps/storefront/src/components/ui` มีเฉพาะไฟล์ใหม่จาก CLI ของกฎ 64 (19c, 19d, 21d);
  `globals.css` เปลี่ยนเฉพาะการลบ `contrast-btn` (19a); `sfui-baseline.json` เปลี่ยนเฉพาะรายการกฎ 78; diff ของ e2e เดิมเป็นไปตามกฎ 78; e2e storefront ทั้งชุดผ่านใน CI
- AC-69 (SFUI-21c, กฎ 80) ☑ #634 (1) static (ใน `sfui-21-consistency.unit.spec.ts`): `shipping/index.tsx` ไม่มี `OPTION_CLASS`; `payment-container/index.tsx` ไม่ import `OptionDot` และไม่มี `radio-group-indicator]:hidden`;
  ทุก `RadioGroupItem` ในสองไฟล์อยู่ภายใน `FieldLabel` → `Field orientation="horizontal"` และไม่มี className; (2) e2e ใหม่ `e2e/sfui-21c-choice-card.spec.ts` (checkout ที่มีตัวเลือกจัดส่ง ≥ 2 และวิธีชำระ ≥ 2, 1280 + 390):
  การ์ดของ `delivery-option-radio` และ `payment-option-<id>` (`[data-slot="field-label"]` ที่ครอบ) มี computed `border-width`, `border-radius`, `padding` ของ `[data-slot="field"]` เท่ากันทั้งสองขั้น;
  การ์ดที่เลือก `border-color` เท่ากันทั้งสองขั้นและต่างจากการ์ดที่ไม่เลือก; คลิกที่ `FieldTitle` ของการ์ด → `aria-checked="true"` บน testid ของการ์ดนั้น; ลูกศรเปลี่ยนตัวเลือก; Stripe Payment Element
  อยู่นอก `<label>` (`iframe.closest("label") === null`) และกรอกบัตร + `submit-payment-button` ไปขั้น review ได้ (Stripe test); e2e เดิมที่เลือกตัวเลือกจัดส่ง/ชำระเงิน (75 จุด/32 ไฟล์) ผ่านโดยแก้ตามกฎ 78 (iv) เท่านั้น
- AC-70 (SFUI-21d, กฎ 64, 74) ☑ #635 (1) static (ใน `sfui-21-consistency.unit.spec.ts`): `src/components/ui/alert.tsx` ใน `shadcn-ui.json` (`--dry-run --diff` "No changes." ใน PR); ไม่มี `text-rose-` ใน `src/**`;
  `checkout/components/error-message/index.tsx` render `Alert variant="destructive"` + `AlertDescription`; testid แบบ (a) ของแถวที่เป็นของ 21d ในตารางกฎ 74c อยู่บน `<ErrorMessage` (หรือ `error-message` ของ `account-info` ที่ครอบ `ErrorMessage`)
  และแบบ (b) ของ 21d อยู่บน `<FieldError`; `cart/components/item/index.tsx` ไม่ import `ErrorMessage`;
  (2) unit `error-message` (render จริง): `error` ว่าง → ไม่ render; มีค่า → root `role="alert"`, `data-slot="alert"`, มี testid และ `id` ที่ส่งเข้า, `textContent` = ข้อความ;
  (3) e2e ใหม่ `e2e/sfui-21d-alert.spec.ts`: trigger error ระดับฟอร์มจริง (`address-error-message` ด้วยจังหวัดช่องว่างล้วน, `login-error-message` รหัสผิด, `register-email-exists` หรือ `register-error`, `promotion-error` โค้ดผิด,
  `address-error` ใน modal ที่อยู่, `error-message` ของ `account-info`) → testid (หรือลูก) เป็น `[data-slot="alert"]`, `role="alert"`, ข้อความเป็นไทยตามเดิม; `discount-input` `aria-describedby` ยังอ้าง id ของ `promotion-error` (กฎ 32d);
  inline: `product-error-message` (stock ไม่พอ — ตามแนว core-48) และ `cart-item-remove-error` (ลบไม่สำเร็จ — ตามแนว core-19c) เป็น `[data-slot="field-error"]` ไม่มี `[data-slot="alert"]`, computed `font-size` 14px
  และสีเท่า `FieldError`, ที่ 390px แถวตะกร้าไม่ล้นแนวนอนและ error ไม่ทับ element อื่นในแถว;
  e2e เดิมที่ตรวจ error เหล่านี้ (AC-33, core-19c, core-48 ฯลฯ) ผ่านโดยไม่แก้ **ยกเว้นค่าที่คาดของฟอนต์ตามกฎ 78 (i)** (`sfui-9c-font` ขั้น `address-error-message`, `sfui-9a-font` ขั้น `cart-item-remove-error`)
  — ถ้า core-19c (error ≤ 2 บรรทัด) ล้มเพราะตัวอักษร 14px → หยุดรายงาน planner; `review-flash-exceeds-customer-limit` (ตามแนว fs-21) และ `add-variant-error` (ตามแนว core-14d) เป็น `[data-slot="alert"]`
- AC-71 (SFUI-21e, กฎ 74) ☑ #636 (1) static (ใน `sfui-21-consistency.unit.spec.ts`): testid แบบ (a) ของ 21e อยู่บน `<ErrorMessage` ยกเว้น `cart-error-notice` ที่อยู่บน `<Alert` (ไม่มี `variant="destructive"`); แบบ (b) ของ 21e อยู่บน `<FieldError`;
  ไม่มี element ใน `src/modules/**`/`src/app/**` (ไม่ใช่ test) ที่มีทั้ง `text-destructive` และ `data-testid` นอกแถว "ไม่รวม" ของตารางกฎ 74c; (2) e2e ใหม่ `e2e/sfui-21e-action-errors.spec.ts` (**นอก checkout**):
  PDP เลือกจำนวนเกิน stock แล้วกดเพิ่ม (ตามแนว core-24 qa D-1) → `add-to-cart-error` เป็น `[data-slot="alert"]` `role="alert"` ข้อความไทยเดิม; POST สร้างทีมตอบ 400 (ตามแนว group-buy-home-campaigns AC-48)
  → `group-create-team-error` เป็น `[data-slot="alert"]`; `/cart?error=<ค่าที่รู้จัก>` → `cart-error-notice` เป็น `[data-slot="alert"]` และ computed `color` เท่าสีข้อความปกติของหน้า (`body`) ไม่ใช่สี destructive;
  PDP flash เลือกเกิน remaining (ตามแนว flash-sale-fs15) → `flash-qty-exceeds-remaining` เป็น `[data-slot="field-error"]`; ที่ 390px PDP และแถวตะกร้าไม่ล้นแนวนอน;
  (3) e2e เดิมที่อ้าง testid ของ 21e (`core-24`, `flash-sale-fs15`, `flash-sale-fs19`, `fs-21`, `fs-23`, `group-buy-home-campaigns`, `group-buy-account-orders`, `pay-12`, `pay-18`) ผ่านโดยไม่แก้
- AC-72 (SFUI-23, กฎ 81) ☑ #638 (1) static: `GAP_FILES` ของ `sfui-21-consistency.unit.spec.ts` มี `affiliate/components/auth-forms/index.tsx` และ `fieldGapViolations` ของไฟล์ = `[]` (บน `cfa91f46` ได้ 2 จุด `:20`, `:40`);
  (2) e2e ใหม่ `e2e/sfui-23-followups.spec.ts`: `/th/affiliate/login` (ยังไม่ login) ที่ 1280×800 และ 390×844 — `<form>` ที่ครอบ `affiliate-login-email` และที่ครอบ `affiliate-register-email`
  computed `row-gap` = `16px` (เท่า container ช่องของ `login-page` — AC-66 (2))
- AC-73 (SFUI-23, กฎ 82–83) ☑ #638 e2e (ใน `sfui-23-followups.spec.ts`; ตั้งข้อมูลตามแนว `core-4e-checkout-polish` ขั้น "shipping nudge" — customer ที่ login + สินค้าในตะกร้ายังไม่ถึงเกณฑ์ส่งฟรี → `/th/store`):
  ที่ 375×812, 390×844 และ 1280×800 — `free-shipping-nudge-popup` มองเห็น; boundingBox ของ popup และของทุก element ที่มองเห็นข้างในอยู่ใน `[0, innerWidth]`; `documentElement.scrollWidth <= innerWidth`;
  กล่องเนื้อหา (ลูกตรงของ popup ที่ครอบ `free-shipping-nudge-cart-link`) `scrollWidth <= clientWidth`; ที่ 1280 กล่องเนื้อหากว้าง 400px และขอบขวา = `innerWidth − 20` (±0.5 — คงหน้าตาเดิม);
  ที่ 390 `document.elementFromPoint(10, <y กลางของ free-shipping-nudge-close>)` ไม่อยู่ใน popup (กฎ 82 `pointer-events`);
  `free-shipping-nudge-cart-link` / `free-shipping-nudge-store-link` เป็น `<a>` ที่มี `data-slot="button"`, `data-variant` = `ghost` / `secondary`, `data-size="default"`, สูง 36px, `href` ลงท้าย `/th/cart` / `/th/store`;
  focus `free-shipping-nudge-close` แล้วกด `Tab` → `document.activeElement` = `free-shipping-nudge-cart-link` และ computed `box-shadow` ≠ `none` (focus ring), `Tab` อีกครั้ง → `free-shipping-nudge-store-link` ได้ ring เช่นกัน;
  กด `free-shipping-nudge-store-link` → URL `/th/store`; static: `free-shipping-price-nudge/index.tsx` ไม่มี `outline-hidden`, `rounded-2xl`, `text-[15px]` บนลิงก์ และ guard AC-55 ผ่าน;
  `core-4e-checkout-polish` ขั้น shipping nudge และ AC-56/AC-67 (`sfui-19-button-size`) ผ่านโดยไม่แก้ (ลิงก์ใหม่ถูกนับใน selector `[data-variant][data-size]` อัตโนมัติ)
- AC-74 (SFUI-23, กฎ 84) ☑ #638 e2e (ใน `sfui-23-followups.spec.ts`): ขอบข้อความ (`Range.getBoundingClientRect()` ของ text node) ของทุกแถวในตารางกฎ 84 ตรงกับ reference ของแถวนั้น ±1px —
  `logout-button` มือถือที่ 390×844 (`/th/account`), desktop ที่ 1280×800; `add-discount-button`, `edit-address-button`, `edit-delivery-button`, `edit-payment-button` ที่ 1280 และ 390 (checkout ขั้น review ตามแนวชุดหน้า P ของ `sfui-19-button-size`);
  `register-login-link` ที่ 1280 และ 375 (สมัครด้วยอีเมลที่มีบัญชีแล้ว ตามแนว `core-79`); ทุกตัวยัง `data-size="default"` สูง 36px และ computed `padding-left`/`padding-right` = `16px`;
  static (ใน `sfui-21-consistency.unit.spec.ts`): className ของแต่ละ testid ในตาราง = token margin ของแถวนั้นพอดี (ไม่มี token อื่น) และ `ui/button.tsx` ไม่เปลี่ยน (AC-19); AC-59 ผ่านโดยไม่แก้
- AC-75 (SFUI-23, กฎ 85) ☑ #638 e2e (ใน `sfui-23-followups.spec.ts`) ที่ 375×812 และ 1280×800 บน `/th/account` (login) และหลังกด `login-to-register-button` (register): element พ่อของ `login-to-register-button` /
  `register-to-login-button` มี `textContent.trim()` = `ยังไม่เป็นสมาชิก?สมัครสมาชิก` / `เป็นสมาชิกอยู่แล้ว?เข้าสู่ระบบ` (ไม่มี `.` และไม่มี text node ช่องว่าง); computed `font-size` ของ `<span>` ประโยค = ของปุ่ม = `14px`;
  ระยะจากขอบขวาข้อความประโยค ถึงขอบซ้ายข้อความลิงก์ (Range) = computed `padding-left` ของปุ่ม ±1px; จุดกึ่งกลางแนวตั้งของข้อความทั้งสองต่างกัน ≤ 1px; boundingBox ของ element พ่ออยู่ในจอ;
  AC-58 (`core-79`, `core-90`) และ `sfui-11-form-field`, `sfui-21-forms` ที่กดปุ่มสลับ ผ่านโดยไม่แก้; `sfui-9d-font` แก้เฉพาะค่าที่คาดของฟอนต์ประโยค (กฎ 78 (i))

### Test plan
| ชนิด | AC |
|---|---|
| static (`test:e2e:unit`) | AC-55, AC-60 (1), AC-61 (1), AC-63 (static), AC-65 (1), AC-66 (1), AC-67 (1), AC-69 (1), AC-70 (1), AC-71 (1), AC-72 (1), AC-73 (static), AC-74 (static) (+ AC-5, AC-19, AC-35 เดิม) |
| unit (Vitest + jsdom — render ของจริง ไม่ mock primitive) | AC-62 (unit), AC-63 (`ADDRESS_COUNTRY_CODE`), AC-64 (unit), AC-70 (2) |
| e2e (Playwright, prod build) | AC-56, AC-57 (Stripe test จริง), AC-58, AC-59, AC-60 (2), AC-61 (2), AC-62–AC-64 (e2e), AC-65 (2), AC-66 (2), AC-67 (2), AC-69 (2) (Stripe test), AC-70 (3), AC-71 (2)(3), AC-72 (2), AC-73–AC-75 (`sfui-23-followups.spec.ts`, 1280 + 390/375) + ชุดเดิม (กฎ 78) |
| reviewer | AC-68 |
- SFUI-23: ตำแหน่งข้อความวัดด้วย `document.createRange()` + `selectNodeContents(textNode)` (ไม่ใช่ boundingBox ของปุ่มซึ่งรวม padding); focus ring ตรวจหลัง `Tab` จริง (`:focus-visible` ไม่ติดเมื่อ `.focus()` จาก script);
  e2e ที่ต้องรันก่อน push เพิ่ม: `core-4e-checkout-polish`, `core-79`, `core-90`, `sfui-9d-font`, `sfui-11-form-field`, `sfui-19-button-size`, `sfui-21-forms`, `sfui-21d-alert`, `core-73-register-existing-email`,
  `affiliate-portal*`, `affiliate-header-overflow`, `core-4j-checkout-discount-address`, `core-40-discount-action-race` (grep testid ของ inventory 38–42)
- guard ขนาดปุ่ม (AC-55) **แทน** `sfui-button-lg.unit.spec.ts` (ลบใน 19a); ค่า 36px ใน e2e = ค่าที่วัดจาก `getComputedStyle` บน build ของ branch (กฎ 58)
- Stripe (AC-57): builder รันในเครื่องได้เมื่อมี key (`source ~/.zshrc` + `stripe listen` ตาม CLAUDE.md) ไม่มี key → ระบุว่ารอ CI; ห้ามข้าม step พิสูจน์ `elementFromPoint`
- payload ประเทศ (AC-63): ตรวจทั้ง hidden input ใน DOM และค่าใน API หลังส่ง (ไม่ใช่แค่ DOM)
- ข้อความ server (AC-62): ค่าที่คาด import จาก `src/lib/util/address-required.ts` และ assert ≠ ข้อความ fallback (บทเรียน CORE-83)
- qa ปลาย stack บน **browser จริง** (prod build 1280 + 390): ทุกปุ่ม 36px (icon 36×36), ฟอร์มที่อยู่ไม่มีช่องประเทศ, payload `country_code=th`, จังหวัดว่าง → error ใต้ช่อง + server ปฏิเสธด้วยข้อความใหม่, สรุปที่อยู่ไม่มีบรรทัดประเทศ,
  รายการ audit ในตาราง inventory ถูกแก้ครบ; หน้าตาที่เปลี่ยนเป็น default ของ shadcn ไม่ใช่ defect (กฎ 58) · evidence `docs/evidence/storefront-consistency/<TASK>/` (`REPORT.md` + ภาพ ≤ 5, PNG ≤ 300KB; 22 ไม่มี UI ใหม่ — ภาพรวมปลาย stack)
- builder รัน e2e **ทุก** spec ที่อ้างหน้า/testid ที่แตะ (grep ใน `apps/storefront/e2e/`) ก่อน push

### Tasks (รอบ 50)
เจ้าของไฟล์ร่วม (แก้ตามลำดับ stack — Depends ในตารางครอบทุกสายนี้แล้ว): ฟอร์มที่อยู่ add/edit address (19a → 19b → 20a → 20b → 20c → 21a → 21d), `checkout/components/shipping/index.tsx` (19a → 19b → 20c → 21c),
`checkout/components/payment/index.tsx` (19a → 19b), `payment-container` (21c เท่านั้น), `group-join.tsx` (19a → 20c → 21d), `login`/`register` (19b → 21b → 21a → 21d), `option-refinements.tsx` (19d เท่านั้น),
`checkout/components/error-message` + `returns/components/return-request-form` + `cart/components/item` (21d เท่านั้น), `common/components/delete-button` (19b → 21d), `account-info` (19a → 21d),
`sfui-9c-font.spec.ts` (21b → 21d), `e2e/sfui-13-form-guard.unit.spec.ts` (19c → 19d → 20b), `e2e/sfui-19-button-size.{spec,unit.spec}.ts` (19a → 19b → 22),
`e2e/sfui-20-address.spec.ts` (20a → 20b → 20c), `e2e/sfui-21-consistency.unit.spec.ts` (21b → 21a → 21c → 21d → 21e → 22), `product-actions/index.tsx` (19a → 21e), `mobile-actions.tsx` (21a → 21e), `sfui-baseline.json` (20a → 20b → 20c), `sfui-9a-font.spec.ts` (20b → 21b → 21d),
`shadcn-ui.json` (19c → 19d → 21d) · ไม่แตะ `apps/backend/**`, `package.json`/lockfile · LOC ไม่นับไฟล์ที่ CLI สร้างและ `shadcn-ui.json`
· SFUI-23 ต่อท้ายทุกสาย (แตกจาก SFUI-22 `cfa91f46`): `login`/`register`, `account-nav`, `checkout/components/{addresses,shipping,payment,discount-code}`, `affiliate/components/auth-forms`,
`free-shipping-price-nudge`, `sfui-21-consistency.unit.spec.ts`, `sfui-9d-font.spec.ts` (… → 22 → 23)

| Task | งาน — ไฟล์ที่เป็นเจ้าของ | AC | Depends | ∥ | LOC |
|---|---|---|---|---|---|
| SFUI-19a | ☑ #625 — ปุ่ม shadcn ที่ override ขนาด → default (inventory 1–13): ไฟล์ในข้อ 1–12 **+ ทุกจุดที่ guard AC-55 พบเพิ่ม** (ระบุใน PR; เกิน ~10 ไฟล์นอกตารางหยุดแจ้ง planner), `globals.css` (ลบ `contrast-btn`); ลบ `e2e/sfui-button-lg.unit.spec.ts`; ใหม่ `e2e/sfui-19-button-size.{unit.spec,spec}.ts`; แก้ `sfui-3d-payment.spec.ts` (D-1 → 36px + `elementFromPoint` หลัง `waitUntilHittable`), `e2e/support/stripe.ts` (เพิ่ม `waitUntilHittable` ใน `continueToReview` — ดู AC-57); หมายเหตุกฎ 20 แทนแล้ว | AC-55, AC-56, AC-57, AC-68 | PR เอกสารรอบ 50 (stack) | — | ~300 |
| SFUI-19b | ☑ #626 — ปุ่ม/ลิงก์ที่ไม่ใช่ shadcn — account/checkout/order (inventory 14–20): `order-details-template.tsx`, `account/components/{login,register,account-nav,overview}`, `address-card/edit-address-modal.tsx` (ข้อ 17), `checkout/components/{addresses,shipping,payment,discount-code}`, `common/components/delete-button`, `app/[countryCode]/(main)/affiliate/layout.tsx`; แก้ `core-79`, `core-90` ตาม AC-58; ขยาย `sfui-19-button-size.spec.ts` (AC-59) | AC-58, AC-59, AC-68 | SFUI-19a | ∥ 19c, 19d | ~280 |
| SFUI-19c | ☑ #627 — ค้นหา + แบ่งหน้า (inventory 21–23): `shadcn add pagination`; `search/components/search-form`, `store/components/store-search-box`, `store/components/store-hits/pagination.tsx`, `store/components/pagination/index.tsx`; `sfui-13-form-guard` (กฎ 65d); e2e เดิม `core-68`, `core-78`, `core-92` (เลขหน้าเป็นลิงก์ — กฎ 78 (iv)), `sfui-5b-catalog` (ค่าฟอนต์/icon ของ `store-search-input` — กฎ 78 (i)); unit `src/core-92-overview-pagination.test.ts`; ใหม่ `e2e/sfui-19c-search-pagination.spec.ts` | AC-60, AC-68 | SFUI-19a | ∥ 19b | ~280 |
| SFUI-19d | ☑ #628 — ตัวกรอง store + accordion (inventory 24–27): `shadcn add toggle-group`; `store/components/store-refinements/{option-refinements,current-refinements,refinement-group,on-sale-toggle}.tsx`, `store/components/refinement-list/options-picker/index.tsx`, `products/components/product-tabs/accordion.tsx`; `sfui-13-form-guard` (allow-list checkbox), `sfui-legacy.unit.spec.ts` (AC-16 นับ CSS variable ที่ `ui/toggle-group.tsx` ของ CLI ตั้งใน inline style ว่ามีนิยาม); ใหม่ `e2e/sfui-19d-refinements.spec.ts`; e2e เดิมของตัวกรองตามกฎ 78 (iv) | AC-61, AC-68 | SFUI-19c (`sfui-13-form-guard`, `shadcn-ui.json`) | ∥ 19b | ~330 |
| SFUI-20a | ☑ #629 — จังหวัดบังคับ (inventory 28, กฎ 69): `required` ใน 5 ฟอร์ม, `lib/util/address-required.ts` (+ `ADDRESS_COUNTRY_CODE` สำหรับ 20b), unit `address-required.test.ts`, `error-message.test.ts`, `core-63-address-invisible.test.ts`; `sfui-baseline.json` (ข้อความ); **เพิ่มบรรทัดกรอกจังหวัด** ใน e2e/`support/stripe.ts`/`support/medusa.ts`/`support/group-buy.ts` + fixture API (~15 ไฟล์ — เพิ่มอย่างเดียว); ตาราง AC-37 ของ `sfui-12a/12b` และตาราง AC-28 ของ `sfui-11-form-field` (flag บังคับของจังหวัด); unit fixture เพิ่มบรรทัด `province` ใน `core-4g-checkout-polish`, `core-52-checkout-guards` (+ `REQUIRED` ในไฟล์), `ev-7c-digital-only-checkout`, `ev-7d-digital-only-totals`; `core-63-address-invisible` ย้าย province จาก test ช่องไม่บังคับไป test ช่องบังคับ; `cartReadyForPayment` ของ `support/medusa.ts` **ไม่เติม** province (AC-51 ของ sfui-18 ใช้ที่อยู่เดิมที่ไม่มีจังหวัด) และ `support/group-buy.ts` เพิ่มแค่ type; ใหม่ `e2e/sfui-20-address.spec.ts` (ส่วน AC-62) | AC-62, AC-68 | SFUI-19b | — | ~300 |
| SFUI-20b | ☑ #630 — ซ่อนประเทศ (inventory 29, กฎ 70): 5 ฟอร์ม (hidden `th`), ลบ `checkout/components/country-select/`, unit `core-52-address-form-state.test.ts`/`checkout-thai-polish.test.ts` (ส่วน CountrySelect), `sfui-11-form-field.unit.spec.ts` (AC-26 (c)), `sfui-13-form-guard` (ตัวนับ/`CountrySelect`); `sfui-baseline.json` (testid/ข้อความประเทศ); e2e ~25 ไฟล์ที่เลือก/ตรวจประเทศ (ลบบรรทัด — กฎ 78 (ii)) รวม `support/stripe.ts`; ขั้นมือถือ checkout ของ AC-49 ใน `sfui-16-select.spec.ts` ย้ายไป `shipping-address-select` (ข้อยกเว้นเดียวของกฎ 78 (ii)); state ประเทศของ checkout = `ADDRESS_COUNTRY_CODE` คงที่ (กฎ 70 ทาง (ก) — ไม่แก้ `compare-addresses`); ส่วน AC-63 ของ `sfui-20-address.spec.ts` (รวมการจับคู่ `shipping-address-select`); **`checkout/components/address-select` (inventory 34 ย้ายมาจาก 21a — 2026-11-28: AC-49 ที่ย้ายมาใช้ `shipping-address-select` เผยว่ารายการล้นจอ 390 → `SelectTrigger` default + `SelectContent` กว้างเท่า trigger `w-(--radix-select-trigger-width)` ให้ข้อความที่อยู่ตัดบรรทัดในจอ)**; ไฟล์ test เดิมที่ต้องลบบรรทัด/ขั้นของประเทศเพิ่ม: `core-4g-checkout-polish`, `core-4j-checkout-discount-address`, `sfui-9a-font`, `sfui-11b-field-errors`, `core-4g-e2e-hygiene.unit` (เอา core-4g-checkout-polish ออกจากรายการรอ fonts), `sfui-12b-checkout-forms` (`SHIPPING_ORDER` 8 ช่อง) | AC-63, AC-68 | SFUI-20a, SFUI-19d (`sfui-13-form-guard`) — แตกจาก branch ที่รวมทั้งสอง | — | ~450 (owner รับ 2026-11-28) — เกินเพดานเพราะส่วนใหญ่เป็นการ**ลบ** (`CountrySelect` ~125, unit ~80, บรรทัด e2e ~150 ผ่าน helper); แยกไม่ได้เพราะเอาช่องออกแล้ว e2e ที่เลือกประเทศล้มทันที; เกิน ~550 หยุดแจ้ง planner |
| SFUI-20c | ☑ #631 — สรุปที่อยู่ไม่มีประเทศ + ตัวเลือก region (inventory 30–31, กฎ 71–72): `lib/util/address-lines.{ts,test.ts}`, ผู้ใช้ 7 ไฟล์ของกฎ 57, `layout/components/side-menu/index.tsx`, `layout/components/country-select/index.tsx` (ถอด override); unit ใหม่ `side-menu` (multi-country); `sfui-baseline.json` (`address-province-country`); แก้ `sfui-3b-sheet.spec.ts` + e2e ที่ assert บรรทัดประเทศ (grep `address-summary`, `address-province-country`); ส่วน AC-64 ของ `sfui-20-address.spec.ts`; `sfui-3c-select.spec.ts` (ตัวเลือกประเทศใน side menu → ตรวจว่าไม่แสดง; กรณีหลายประเทศครอบด้วย unit `side-menu`); nit จาก review 20b: ลบ prop `region`/`addresses` ที่ไม่ใช้ใน `address-card/{add-address,edit-address-modal}.tsx` + ผู้เรียก `account/components/address-book/index.tsx`, คอมเมนต์ใน `src/checkout-thai-polish.test.ts` | AC-64, AC-68 | SFUI-20b | — | ~220 |
| SFUI-21b | ☑ #632 — `h1` ขนาดเดียว (inventory 36, กฎ 77): `<h1` 27 ไฟล์; ใหม่ `e2e/sfui-21-consistency.unit.spec.ts` (AC-65 (1)), `e2e/sfui-21-heading.spec.ts`; แก้ค่าที่คาดของ `h1` ใน `sfui-9a..9e-font`, `sfui-5c-checkout-heading` (กฎ 78 (i)) ; `sfui-5b-catalog` ค่าที่คาด line-height ของ `product-title` (h1 PDP) 40px → 48px ตามกฎ 78 (i) (CI #632 พบ); review 20c: ลบ prop `region`/`regions` ที่ไม่ใช้จาก `account/components/address-book` + `profile-billing-address` และหยุดส่งจาก `account/@dashboard/{addresses,profile}/page.tsx` | AC-65, AC-68 | SFUI-19b, SFUI-20b (`sfui-9a-font`) | ∥ 20c | ~300 |
| SFUI-21a | ☑ #633 — ฟอร์ม consistency (inventory 32, 34, 35 — กฎ 73, 75–76): gap ในไฟล์ข้อ 32, ~~`checkout/components/address-select` (ข้อ 34)~~ (ย้ายไป SFUI-20b), ปุ่มปิด overlay ข้อ 35 (`add-address`, `edit-address-modal`, `side-menu`, `search/drawer.tsx`, `mobile-actions.tsx`); ขยาย `sfui-21-consistency.unit.spec.ts` (AC-66 (1)); ใหม่ `e2e/sfui-21-forms.spec.ts` | AC-66, AC-68 | SFUI-20c, SFUI-21b | — | ~230 |
| SFUI-21c | ☑ #634 — การ์ดตัวเลือกจัดส่ง/ชำระเงิน = Choice Card ของ shadcn (inventory 37, กฎ 80 — owner Q-R50-1): `checkout/components/shipping/index.tsx` (3 จุด `OPTION_CLASS`), `checkout/components/payment-container/index.tsx` (ลบ `OptionDot` ถ้าไม่มีผู้ใช้อื่น); ขยาย `sfui-21-consistency.unit.spec.ts` (AC-69 (1)); ใหม่ `e2e/sfui-21c-choice-card.spec.ts`; e2e เดิมที่อ่านข้อความในตัวเลือกตามกฎ 78 (iv) ; ไฟล์เดิมที่ต้องแก้: e2e `core-57-cart-totals`, `thai-ui-checkout` (อ่านข้อความตัวเลือกที่ label ของการ์ด — กฎ 78 (iv)), `sfui-9c-font` (locator `FieldTitle`/การ์ด + ค่าฟอนต์ default ของ `ui/field` — กฎ 78 (i)+(iv)); unit `src/sfui-3e-shipping-radio.test.ts`, `src/pay-16-payment-container.test.ts`; ถอด `className="block"` ของ `RadioGroup` ใน `checkout/components/payment/index.tsx`, `order/components/order-pay/index.tsx`; ลบ `common/components/option-dot` และ wrapper `src/components/radio-group.tsx` (ไม่มีผู้ใช้ — review 21c) + describe ใน `src/components/wrappers.test.tsx` และรายการใน `e2e/sfui-15-select.unit.spec.ts` | AC-69, AC-68 | SFUI-21a (`sfui-21-consistency`; ได้ 20c ของ `shipping/index.tsx` มาด้วย) | — | ~280 |
| SFUI-21d | ☑ #635 — error ระดับฟอร์ม = `Alert`, inline = `FieldError` (inventory 33, กฎ 74 — owner Q-R50-2 ทาง (ข)): `shadcn add alert`; `checkout/components/error-message/index.tsx` + unit ใหม่; จุด hard-code ระดับฟอร์ม (`add-address`, `edit-address-modal`, `register`, `returns/components/return-request-form`, `group-join.tsx` `group-join-error`, `account/components/account-info` `error-message`) → `ErrorMessage`; `checkout/components/review/index.tsx` `review-flash-exceeds-customer-limit`, `account/components/add-variant-error` → `ErrorMessage`; inline (`cart/components/item/index.tsx` `product-error-message`, `group-join.tsx` `group-units-limit`, `common/components/delete-button` `cart-item-remove-error`) → `FieldError`; ค่าฟอนต์ของ error ใน `sfui-9c-font.spec.ts` และ `sfui-9a-font.spec.ts` (กฎ 78 (i)); ขยาย `sfui-21-consistency.unit.spec.ts` (AC-70 (1)); ใหม่ `e2e/sfui-21d-alert.spec.ts` | AC-70, AC-68 | SFUI-21c (`sfui-21-consistency`; ได้ 19d ของ `shadcn-ui.json`, 19b ของ `delete-button`, 21a ของฟอร์มที่อยู่/register, 20c ของ `group-join`, 21b ของ `sfui-9a-font` มาด้วย) | — | ~360 |
| SFUI-21e | ☑ #636 — error ของการกระทำ/ข้อความผูกตัวเลือกนอก checkout (ตารางกฎ 74c แถว 21e): `products/components/product-actions/{index,mobile-actions}.tsx` (`add-to-cart-error`, `mobile-add-to-cart-error` → `ErrorMessage`), `home/components/campaigns/create-team-button.tsx` (`ErrorMessage`), `cart/components/cart-error-notice` (`Alert` variant default), `products/components/flash-sale/{qty-exceeds-remaining,customer-limit}.tsx`, `cart/components/flash-exceeds-remaining`, `group-buy/components/account-group-orders/leave-button.tsx` (→ `FieldError`); ขยาย `sfui-21-consistency.unit.spec.ts` (AC-71 (1)); ใหม่ `e2e/sfui-21e-action-errors.spec.ts` | AC-71, AC-68 | SFUI-21d (`sfui-21-consistency`, `ErrorMessage`/`alert`; ได้ 19a ของ `product-actions` และ 21a ของ `mobile-actions` มาด้วย) | — | ~220 |
| SFUI-22 | ☑ #637 — ปิดรอบ: guard `<button` ดิบ + allow-list (กฎ 79 — เจอนอกรายการหยุดแจ้ง planner) ใน `sfui-21-consistency.unit.spec.ts`; ขยาย `sfui-19-button-size.spec.ts` (AC-67 (2)); ติ๊ก AC-55–71 + Status ของส่วนนี้; ROADMAP; อัปเดต body #603 (session หลัก) | AC-67, AC-68 | SFUI-21e | — | ~150 |
| SFUI-23 | ☑ #638 — เก็บตกจาก qa ปลาย stack (inventory 38–42, กฎ 81–85 — owner 2026-11-28 แก้ก่อน v0.4.0): `affiliate/components/auth-forms/index.tsx` (gap), `shipping/components/free-shipping-price-nudge/index.tsx` (popup + ลิงก์ `Button asChild`), `account/components/account-nav/index.tsx`, `checkout/components/{addresses,shipping,payment,discount-code}/index.tsx` (margin ติดลบ), `account/components/{login,register}/index.tsx` (ประโยคลิงก์สลับ + `register-login-link`); ขยาย `sfui-21-consistency.unit.spec.ts` (`GAP_FILES` + static AC-73/74); ใหม่ `e2e/sfui-23-followups.spec.ts`; e2e เดิมที่อาจต้องแก้ตามกฎ 78 (i) เท่านั้น: `sfui-9d-font.spec.ts` (~:51 ฟอนต์ประโยค 12px → 14px) — ไฟล์อื่นในรายการ test plan ต้องผ่านโดยไม่แก้ (ล้ม → หยุดแจ้ง planner); `sfui-baseline.json` ไม่แก้ (ยกเว้นกฎ 83); ติ๊ก AC-72..75 + Status; evidence `docs/evidence/storefront-consistency/SFUI-23/` (ภาพ popup 375 + ประโยคลิงก์สลับ 375 + เมนูบัญชีมือถือ) | AC-72, AC-73, AC-74, AC-75, AC-68 | SFUI-22 | — | ~250 |

ลำดับ: 19a → (19b ∥ (19c → 19d)) → 20a (หลัง 19b) → 20b (หลัง 20a + 19d) → 20c · 21b (หลัง 19b + 20b) ∥ 20c → 21a (หลัง 20c + 21b) → 21c → 21d → 21e → 22 → 23
· merge จริงทีละตัว: 19a → 19b → 19c → 19d → 20a → 20b → 20c → 21b → 21a → 21c → 21d → 21e → 22 → 23 (sync `origin/develop` + CI เขียวก่อนแต่ละตัว; แต่ละ PR เขียวได้เอง — 20a เพิ่ม `required` พร้อมบรรทัดกรอกจังหวัดใน PR เดียว)
· **stack** แบบรอบ 44–49 (owner อนุญาตชุด SFUI): 19a แตกจาก branch เอกสาร `docs/storefront-r50-consistency`, task ที่มี Depends สองตัวแตกจาก branch ที่รวมทั้งสองแล้ว → เปิด PR ทั้งชุดตอนท้าย (base = `develop`)
· **release v0.4.0 (#603) พร้อม merge หลังรอบ 50 merge ครบ** (owner 2026-11-28 — พักจนรอบนี้ merge)

### Open questions (รอบ 50)
- ~~Q-R50-1~~ = **ทำรอบนี้** (owner 2026-11-28): การ์ดจัดส่ง/ชำระเงินใช้โครงเดียวกัน = Choice Card ของ shadcn (กฎ 80, SFUI-21c)
- ~~Q-R50-2~~ = **ใช้ `Alert` ของ shadcn กับ error ระดับฟอร์ม** (owner 2026-11-28 — ทาง (ข)): ระดับฟอร์ม = `Alert variant="destructive"`, inline ในแถว/เซลล์ = `FieldError` (กฎ 74, SFUI-21d)
- SFUI-20b ~450 LOC — owner รับ (2026-11-28) · review #624 blocker 3 → กฎ 70 ทาง (ก) (`formData` เก็บ `ADDRESS_COUNTRY_CODE`)
- SFUI-23 (owner 2026-11-28 สั่งแก้ D1–D3 + "ควรพิจารณา" 1–2): planner เลือก default ไว้แล้ว ไม่ block — (ก) ลิงก์ในกล่องส่งฟรีพื้นดำ `ghost` + `secondary` (กฎ 83; ทางอื่น: เปลี่ยนกล่องเป็นพื้นขาวแบบ card
  แล้วใช้ `outline` + `default`); (ข) แนวข้อความใช้ margin ติดลบ (กฎ 84; ทางอื่น: คง padding ของ default แล้วยอมรับการเยื้อง); (ค) ประโยคลิงก์สลับไม่มี "." และเว้นด้วย padding ของปุ่ม (กฎ 85) ·
  "ควรพิจารณา" 3–5 ของ REPORT SFUI-22 ไม่อยู่ใน SFUI-23 (ข้อ 3–4 อยู่ในตาราง "ไม่รวม" แล้ว; ข้อ 5 นอกขอบเขตกฎ 77)

## ส่วนเก็บตกทดสอบด้วยมือ (รอบ 51 — owner 2026-11-29, ก่อน release v0.4.0)
Status: done (ปิดรอบ 51 2026-11-30 — SFUI-24b #641) · accepted (owner 2026-11-29 "แก้ทั้งหมดก่อน release") · ที่มา: ทดสอบด้วยมือบน `615b9cde` — B3, B4 (B1/B2 อยู่ใน spec 01 หัวข้อ "Follow-up รอบ 51", ADR-035) · กฎ 86–87, AC-76–77, task SFUI-24b
Out of scope: ตัวเลือก "Default option" บน PDP (option select ของ starter — ไม่ได้รายงาน), สร้าง option ใหม่ให้สินค้าที่ไม่มี option, index ค้นหาฝั่ง backend (ไม่ re-index)

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| กล่องเลือกที่อยู่ที่บันทึกไว้ | `AddressSelect` + `Select` ของ shadcn (รอบ 49) | ใช้ตามเดิม — ถอด class ของกล่องครอบ (กฎ 86) |
| option ของสินค้าที่ไม่มีตัวเลือก | Medusa admin 2.22.1 สร้าง option `title: "Default option"`, `values: ["Default option value"]` ให้เมื่อสร้างสินค้าแบบไม่มี variant (`@medusajs/dashboard` `dist/product-create-*.mjs` `createDefaultOptionAndVariant`); Store API คืนเป็น option ปกติ | ใช้ตามเดิม — storefront ข้ามคู่นี้ในตัวกรอง (กฎ 87) |
| facet ตัวเลือกใน `/store` | `useRefinementList` ของ react-instantsearch (label `"<option>:<ค่า>"`) | ใช้ตามเดิม — กรองใน `groupItems` |

### Business rules (ต่อจากกฎ 85)
86. (B3) `checkout/components/shipping-address/index.tsx` กล่อง `saved-address-greeting` (~`:124–127`): ถอด `rounded-lg bg-card p-5` (พื้น `bg-card` สีเดียวกับพื้นหน้า — มองไม่เห็นกล่อง เห็นแค่ระยะเยื้อง 20px)
    คง `mb-6 flex flex-col gap-y-4` และ testid; ข้อความและ `AddressSelect` ชิดแนวซ้ายเดียวกับช่องฟอร์มด้านล่าง; ไม่แตะไฟล์อื่น
87. (B4) `store/components/store-refinements/option-refinements.tsx` `groupItems` (~`:28`): ข้าม item ที่ title = `"Default option"` **และ** ค่า = `"Default option value"` (ค่าคงที่ที่มีชื่อ + comment อ้าง dashboard ของ Medusa 2.22.1)
    ก่อนสร้างกลุ่ม → ไม่มีกลุ่ม/ปุ่ม "Default option" (กลุ่มที่ไม่มีค่าไม่ถูกสร้าง); option อื่นชื่อ "Default option" แต่ค่าอื่น หรือค่าเดียวกันใต้ title อื่น ยังแสดง; export `groupItems` ให้ unit test ได้

### Acceptance criteria (ต่อจาก AC-75)
- AC-76 (SFUI-24b, กฎ 86) ☑ #641 e2e (`e2e/sfui-24b-manual-findings.spec.ts`, 1280×800 + 375×812, ลูกค้า login ที่มีที่อยู่บันทึกไว้ → checkout ขั้นที่อยู่): `saved-address-greeting` `getComputedStyle` padding ทั้ง 4 ด้าน `0px`
  และ `backgroundColor` โปร่งใส (`rgba(0, 0, 0, 0)`) (**ล้มบน develop** — 20px); `getBoundingClientRect().left` ของ greeting = left ของ `shipping-first-name-input` (±1px); e2e เดิมที่อ้าง testid นี้ (grep `saved-address-greeting`) ผ่าน
- AC-77 (SFUI-24b, กฎ 87) ☑ #641 unit Vitest `groupItems`: items มี `Default option:Default option value` + `ขนาด:M` → ได้ 1 กลุ่ม (`ขนาด`) (**ล้มบน develop** — 2 กลุ่ม); `Default option:แดง` → กลุ่ม "Default option" ยังมี;
  e2e `/th/store` (route mock ของ search response แบบ AC-189/AC-195 ของ spec 01 ที่เพิ่ม facet `Default option:Default option value`): ไม่มี `option-refinement-title` ที่ข้อความเท่ากับ `"Default option"` และจำนวน `option-refinement` = จำนวน facet ที่ไม่ใช่คู่ default

### Test plan
| ชนิด | AC |
|---|---|
| unit (Vitest) | AC-77 (`groupItems`) |
| e2e (Playwright, prod build) + qa | AC-76, AC-77 |
- qa บน prod build: checkout กล่องทักทายไม่เยื้อง (1280 + 375), `/th/store` ไม่มี "Default option" กับข้อมูลจริงที่มีบัตรกำนัล · evidence `docs/evidence/r51/SFUI-24b/`

### Tasks (รอบ 51)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-24b | ☑ #641 — กล่อง `saved-address-greeting` ไม่เยื้อง + ตัวกรองข้าม "Default option" (กฎ 86–87) | `modules/checkout/components/shipping-address/index.tsx`, `modules/store/components/store-refinements/option-refinements.tsx`, unit + `e2e/sfui-24b-manual-findings.spec.ts` (ใหม่), `docs/evidence/r51/SFUI-24b/REPORT.md` (qa — session หลัก commit) | ~30 LOC + ~80 LOC test | AC-76, AC-77 | PR เอกสารรอบ 51 | ✓ |

ลำดับ: ∥ PAY-26, SFUI-24a, SFUI-24c ของ spec 01 (ไม่มีไฟล์ร่วม) — ตาราง/ลำดับรวมอยู่ใน spec 01 "Tasks (รอบ 51)" และ ROADMAP

### Open questions (รอบ 51)
none (คำถาม Q-R51-1..3 ของ B2 อยู่ใน spec 01)

### ชุด B — qa exploratory 2026-11-29 (owner สั่งแก้ก่อน v0.4.0)
Status: done (ปิดรอบ 51 2026-11-30 — SFUI-25a #651, SFUI-25b #649) · accepted (owner 2026-11-29) · กฎ 88–93, AC-78–83, task SFUI-25a/25b · ข้อ #6/#8 อยู่ใน spec 01 (SFUI-24d) · ตารางรวม ROADMAP รอบ 51
Goal (owner's words): (#4) กล่อง "มีคำถาม?" ใน /account เยื้องขวาที่ 390; (#5) หน้ารายละเอียดคำสั่งซื้อที่ 390 หัวข้อตัดกลางคำ และลิงก์กลับ 2 บรรทัด;
(#7) ฟอร์มคืนสินค้า error ค้างหลังเลือกจำนวน, คำแนะนำพูดถึง "เหตุผล" ที่ไม่มีช่อง, หน้ารายละเอียดไม่บอกว่ามีคำขอคืน; (#11) หน้า /g ที่ `max_units_per_person=2` ให้เลือก 1–10;
(#12) search drawer กด Enter ไม่มีอะไรเกิด; (#14) portal affiliate ที่ 390 ปุ่ม "ออกจากระบบ" เยื้อง และเมนู "โปรไฟล์" ตกบรรทัด
Out of scope: ข้อ 10 ("no limit" ของ dashboard) และข้อ 13 (Next prefetch 404) → backlog (owner 2026-11-29); สร้าง return reason ใน seed (Q-R51-7 ทาง (ข)); ยกเลิกคำขอคืนจากหน้าร้าน

#### What Medusa already gives us (ชุด B)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ค้นหาเต็มหน้า | หน้า `/[countryCode]/search?q=` ของเรา (CORE-70) + `useRouter` ของ Next | ใช้ตามเดิม (กฎ 89) |
| คำขอคืนที่รออยู่ | `items.detail.return_requested_quantity` — default field ของ store order 2.22.1 (`api/store/orders/query-config.js:138`) | ใช้ตามเดิม (กฎ 93c) ไม่เพิ่ม request |
| เหตุผลการคืน | `GET /store/return-reasons` (ฟอร์มใช้อยู่แล้ว) + Settings → Return Reasons ของ admin Medusa | ใช้ตามเดิม (Q-R51-7) |
| จำนวนสูงสุดต่อคนของ group buy | `max_units_per_person` จาก route ของกลุ่มเดิม (ส่งเข้า `GroupJoin` แล้ว) | ใช้ตามเดิม (กฎ 90) |
| จัดวาง | breakpoint มาตรฐาน (`sm` 640px, `small` 1024px ของโปรเจกต์) + `Button` default (กฎ 59, 84) | ใช้ตามเดิม |

#### Business rules (ต่อจากกฎ 87)
88. (#4 — SFUI-25a) `account/templates/account-layout.tsx` (~`:24`) แถว "มีคำถาม?": `items-end` → `items-start small:items-end` — < small `account-help` และ `account-help-link` ชิดซ้ายแนวเดียวกับเนื้อหา; ≥ small คงเดิม
89. (#12 — SFUI-25a) search drawer (`layout/components/search/index.tsx`): `search-input` อยู่ใน `<form role="search" action="/<cc>/search">` (`name="q"`); submit (Enter) ที่คำค้นหลัง trim ไม่ว่าง →
    `preventDefault`, `router.push("/<cc>/search?q=" + encodeURIComponent(trim))` แล้วปิด drawer (`onNavigate`); คำว่าง → ไม่ไปไหน (drawer คงเปิด); ผลค้นหาใน drawer ระหว่างพิมพ์คงเดิม (debounce/`refine` ไม่เปลี่ยน)
90. (#11 — SFUI-25a; ต่อ spec 04 กฎข้อ 29) `group-page/group-join.tsx` ตัวเลือก `group-quantity`: `maxUnitsPerPerson` มีค่า → ตัวเลือก = 1..min(ค่าสูงสุดของ `PDP_QUANTITY_OPTIONS`, `maxUnitsPerPerson − units` ในรายการที่เลือกแล้ว)
    (pure helper + unit); เหลือ 0 → `group-quantity` และ `group-add-variant` disabled; ค่าที่เลือกเกินเพดานใหม่ → ปรับเป็นเพดาน; ไม่มีค่า → 1..10 เดิม;
    `group-units-limit` และด่าน backend `GB_UNITS_LIMIT_EXCEEDED` คงเดิม (ช่องตัวเลขต่อแถวยังพิมพ์เกินได้ — ข้อความเดิมเตือน)
91. (#14 — SFUI-25a) portal affiliate ที่ < `sm`: (a) หัว (`app/[countryCode]/(main)/affiliate/layout.tsx`) `flex flex-wrap … justify-between` → `flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between`;
        `affiliate-logout` เพิ่ม `max-sm:-ml-4` (วิธีของกฎ 84 — ขอบข้อความของปุ่มตรงขอบซ้ายของ `affiliate-header-name` ±1px; ≥ sm อยู่ขวาเดิม) — **แทน "ไม่รวม `affiliate-logout`" ของกฎ 84**; AF-19/AF-20 (ตัดคำชื่อ/รหัส) คงเดิม;
    (b) `PortalNav` (`modules/affiliate/components/portal-nav`): `gap-x-4 sm:gap-x-6` + `flex-nowrap` + `overflow-x-auto` (whitespace-nowrap ต่อรายการ) — 5 รายการอยู่บรรทัดเดียวที่ 375 และ 390 โดยหน้าไม่ล้นแนวนอน
92. (#5 — SFUI-25b) `order/templates/order-details-template.tsx` แถวหัว: `flex gap-2 justify-between items-center` → `flex flex-col items-start gap-2 small:flex-row small:items-center small:justify-between`;
    `back-to-overview-button` `whitespace-nowrap` → < small หัวข้อ `order-details-heading` และลิงก์อยู่คนละบรรทัด แต่ละอันบรรทัดเดียว; ≥ small แถวเดียวเดิม
93. (#7 — SFUI-25b) คืนสินค้า: (a) `return-request-form`: error ของ action (`return-error`/`return-contact-store`) ซ่อนเมื่อลูกค้าเปลี่ยนจำนวน/เหตุผลช่องใดหลังได้ error (ผูกกับ object `state` ที่แสดง — ส่งใหม่แล้วได้ error ใหม่จึงแสดงอีก);
    (b) `return-request-hint`: `reasons.length === 0` → "เลือกจำนวนสินค้าที่ต้องการคืน" (ไม่มีคำ "เหตุผล"); มี reason → ข้อความเดิม (Q-R51-7 = (ก) default — owner ไม่ค้าน 2026-11-29; ไม่ seed;
        **owner ตัดสินใหม่ใน r73 = สร้างรายการเหตุผล + บังคับเลือก → spec 01 กฎข้อ 203–204 (CORE-N23/N24)**; hint เมื่อ `reasons.length === 0` ข้างต้นคงเดิม);
    (c) `/account/orders/details/[id]`: Σ `items.detail.return_requested_quantity` > 0 → `order-return-requested` ข้อความไทย "มีคำขอคืนสินค้า N ชิ้น รอร้านตรวจสอบ" ใน `order/components/order-details` (ใต้สถานะ); 0 → ไม่แสดง;
        builder ยืนยันใน e2e ว่า `POST /store/returns` ของ Medusa ทำให้ค่านี้ > 0 — ไม่ใช่ → หยุดรายงาน planner (ห้ามเพิ่ม route)

#### Acceptance criteria (ต่อจาก AC-77)
- AC-78 (SFUI-25a, กฎ 88) ☑ #651 — e2e ใหม่ `e2e/sfui-25a-manual-findings.spec.ts` (390×844 + 375×812 + 1280×800, ลูกค้า login): ที่ 390/375 left ของ `account-help` = left ของ `account-help-link` = left ของ `account-nav`/เนื้อหาแรกของ `account-page` (±1px)
  (**ล้มบน develop** ที่ 390 — ชิดขวา); ที่ 1280 bounding box ของทั้งสองเท่า develop (±1px)
- AC-79 (SFUI-25a, กฎ 89) ☑ #651 — e2e: เปิด drawer (`nav-search-button`) พิมพ์ "เสื้อ" แล้ว Enter → URL = `/th/search?q=` + คำที่ encode, `search-page-title` มีคำค้น และ drawer ปิด (**ล้มบน develop** — URL ไม่เปลี่ยน);
  ช่องว่าง Enter → URL ไม่เปลี่ยน drawer ยังเปิด; e2e เดิม `core-15b-search-drawer-error`, `core-19a-nav-cart-search`, `core-70-unified-search`, `sfui-3b-sheet` ผ่าน
- AC-80 (SFUI-25a, กฎ 90) ☑ #651 — unit helper: limit null → [1..10]; limit 2 เลือกแล้ว 0 → [1, 2]; เลือกแล้ว 2 → []; limit 15 → [1..10]; e2e `/th/g/<token>` ของแคมเปญ `max_units_per_person=2`:
  `group-quantity-option` count 2 (**ล้มบน develop** — 10); เพิ่ม 2 ชิ้นในรายการ → `group-add-variant` disabled; e2e `group-buy-join`, `sfui-16-select` ผ่าน
- AC-81 (SFUI-25a, กฎ 91) ☑ #651 — e2e portal (affiliate login) 390/375: left ของข้อความใน `affiliate-logout` (`Range`) = left ของ `affiliate-header-name` ±1px (**ล้มบน develop** — +16px);
  `top` ของ `affiliate-nav-*` ทั้ง 5 เท่ากัน ±1px (**ล้มบน develop** — "โปรไฟล์" ตกบรรทัด); `document.documentElement.scrollWidth ≤ innerWidth`; ที่ 1280 `affiliate-logout` อยู่ขวาของ `affiliate-header-name` แถวเดียว;
  e2e `affiliate-header-overflow`, `affiliate-portal-pages`, `sfui-19-button-size` ผ่าน (AC-56/59 ของรอบ 50 — margin ไม่อยู่ในเกณฑ์ "เท่ากัน")
- AC-82 (SFUI-25b, กฎ 92) ☑ #649 — e2e order details 390/375: ข้อความของ `order-details-heading` และของ `back-to-overview-button` แต่ละตัว `Range.getClientRects()` บรรทัดเดียว (**ล้มบน develop**); ที่ 1280 ทั้งสอง `top` อยู่แถวเดียว (กึ่งกลางต่างกัน ≤ 4px)
- AC-83 (SFUI-25b, กฎ 93) ☑ #649 — unit render ฟอร์มของจริง: state มี error → เลือกจำนวนใหม่ → `return-error` count 0 (**ล้มบน develop**); `reasons` = [] → `return-request-hint` ไม่มีคำ "เหตุผล";
  e2e (order ที่ fulfill แล้ว, ลูกค้าเจ้าของ): ส่งโดยไม่เลือก → error → เลือกจำนวน 1 → error หาย → ส่งสำเร็จ → หน้ารายละเอียดมี `order-return-requested` ที่มีเลข 1 และอักษรไทย (**ล้มบน develop**);
  order ที่ไม่มีคำขอ → count 0; e2e เดิม `core-20d-return-window`, `core-71-return-contact-store`, `sfui-12c-feature-forms`, `sfui-16-select` ผ่าน

#### Test plan (ชุด B)
| ชนิด | AC |
|---|---|
| unit (Vitest) | AC-80 (helper), AC-83 (render) |
| e2e (Playwright, prod build) + qa | AC-78–83 |

qa บน prod build ที่ 390 + 1280: /account, drawer ค้นหา + Enter, /g ที่จำกัดต่อคน, portal affiliate, order details + ฟอร์มคืน · evidence `docs/evidence/r51/<TASK>/`

#### Tasks (ชุด B)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-25a | ☑ #651 — (#4, #11, #12, #14) กล่องมีคำถาม, Enter ในค้นหา, จำนวน /g ตาม limit, หัว/เมนู portal ที่ < sm (กฎ 88–91) | `modules/account/templates/account-layout.tsx`, `modules/layout/components/search/index.tsx`, `modules/group-buy/components/group-page/group-join.tsx` + helper ใน `lib/util/` (+ unit), `app/[countryCode]/(main)/affiliate/layout.tsx`, `modules/affiliate/components/portal-nav/index.tsx`, `e2e/sfui-25a-manual-findings.spec.ts` (ใหม่) | ~60 LOC + ~250 LOC test | AC-78–81 | PR เอกสารชุด B | ✓ |
| SFUI-25b | ☑ #649 — (#5, #7) หัว order details ไม่ตัดคำ + ฟอร์มคืนสินค้า + แสดงคำขอคืน (กฎ 92–93) | `modules/order/templates/order-details-template.tsx`, `modules/order/components/order-details/index.tsx`, `modules/returns/components/return-request-form/index.tsx`, unit + `e2e/sfui-25b-manual-findings.spec.ts` (ใหม่) | ~50 LOC + ~200 LOC test | AC-82, AC-83 | **SFUI-24a** (แก้ `order-details-template.tsx`) | ✓ |

ลำดับ: SFUI-25a ∥ ทุกตัว · SFUI-25b หลัง SFUI-24a · ไฟล์ร่วม: `e2e/support/sfui-baseline.json` (ถ้าข้อความ hint อยู่ในนั้น — ตัวหลัง sync) · ไม่มี dependency ใหม่ · admin/backend ไม่กระทบ

#### Open questions (ชุด B)
- ~~**Q-R51-7**~~ **ตัดสินแล้ว (2026-11-29) = (ก) default — owner ไม่ค้าน** (ไม่ seed, กฎ 93b) · **owner ตัดสินใหม่ r73 (2026-12-25) = สร้างรายการเหตุผล + บังคับเลือก**
  (ใกล้ (ข) แต่บังคับเลือก และสร้างด้วย migration script ไม่ใช่ seed — spec 01 กฎข้อ 203–204, CORE-N23/N24) — คำถามเดิม: (SFUI-25b) ช่อง "เหตุผล" ของฟอร์มคืนสินค้าไม่ขึ้นเพราะ seed ไม่มี return reason:
  (ก) **[แนะนำ — default]** ไม่ seed — คำแนะนำไม่พูดถึงเหตุผลเมื่อไม่มี (กฎ 93b); admin สร้างเองได้ที่ Settings → Return Reasons ของ Medusa แล้วช่องขึ้นเอง;
  (ข) seed return reason ไทย 3–4 รายการ (เช่น "สินค้าชำรุด", "ได้รับสินค้าผิด", "ไม่ตรงตามคำอธิบาย", "เปลี่ยนใจ") ด้วย `createReturnReasonsWorkflow` ของ Medusa (idempotent ตาม `value`) ~30 LOC + test ของ seed — ช่องขึ้นทุกร้าน (ไม่บังคับเลือก)

## ส่วนฟอร์ม react-hook-form + error ราย field (รอบ 57 — owner 2026-12-02)
Status: done (ปิดรอบ 57 2026-12-02 — SFUI-26a..26o ☑ ทั้ง 15 task, AC-260–AC-272 + AC-279–AC-290 ☑; develop `334ac4e3`) · accepted (owner 2026-12-02 — ADR-043 accepted D1–D6 = ก; Q-R57-1 = รับ, Q-R57-2 = ก, Q-R57-3 = คงกล่อง + ผูกช่อง, Q-R57-4 = stack ได้ (session หลักตัดสิน), Q-R57-5 = ย้าย `group-join` ด้วย → SFUI-26l)
Goal (owner's words, 2026-12-02): "error จาก server รายช่อง" — server action ของฟอร์ม storefront คืน `fieldErrors` แล้วแสดงใต้ช่องที่ผิดแทนข้อความรวม ทำคู่กับ
Q-R49-5 (ย้าย component ร่วมของรอบ 48 — `Input`, `Checkbox`, spinner — ไปประกอบตามตัวอย่าง docs ของ shadcn) และ Q-R49-6 (ใช้ form ของ shadcn: react-hook-form + zod)
Out of scope: `apps/backend/**` · หน้าตาช่องกรอก (คงตามรอบ 48–50 — กฎ 27–31, 34–35, 37, 40–55, 58–85) · ข้อความ error ที่มีอยู่ (ข้อความเดิมทุกตัว — ย้ายตำแหน่งได้ตามกฎ 102/107 เท่านั้น) ·
flow/เงื่อนไขปุ่มของการเข้าร่วมกลุ่ม (กฎ 107 — เปลี่ยนแค่การถือค่า/แสดง error) · ฟอร์มที่ไม่มีช่องกรอก (`add-variant-error`, logout ของ affiliate, ฟอร์ม PDP — กฎ 47) · ช่องค้นหา/ตัวกรอง (allow-list กฎ 26) · Stripe Elements · ทำให้ฟอร์มที่ต้องมี JS อยู่แล้วใช้ได้แบบไม่มี JS (**ยกเว้น** login/สมัคร affiliate — SFUI-26o, กฎ 110, owner Q-R57-7 = ข 2026-12-02)
ที่ตั้ง: ส่วนของ spec 09 (ชั้นฟอร์ม storefront บน shadcn — ต่อจากรอบ 48/49) · การตัดสินใจและทางเลือก: ADR-043

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ส่งฟอร์มไป Medusa | Starter: server action (`src/lib/data/*`) + `useActionState` | **ใช้ตามเดิม** — เพิ่ม `fieldErrors` ใน state (กฎ 98) |
| validation ของ storefront | ไม่มี (Store API ตอบ error ภาษาอังกฤษระดับ request; starter ใช้ attribute native) | **custom**: schema zod ต่อฟอร์ม ใช้ทั้ง client/server (กฎ 96) |
| state ฟอร์มฝั่ง client + แสดง error ใต้ช่อง | ไม่มี — shadcn: คู่มือ React Hook Form (`Controller` + `Field*` ที่ add แล้ว) + `zodResolver` | **ใช้ตามคู่มือ** shadcn (ADR-043 D2 ก) — dependency ใหม่ `react-hook-form`, `@hookform/resolvers`, `zod` (กฎ 95) |
| ผูก RHF กับ `useActionState`/server action | ไม่มี (คู่มือ useActionState ของ shadcn "Coming Soon"; `<Form>` ของ RHF ส่งไป URL ไม่ใช่ server action) | **custom เล็ก** hook `useActionForm` (กฎ 100) |
| ป้าย `*`, ช่องรหัสผ่านพร้อมปุ่มแสดง | shadcn ไม่มีป้าย `*`; `input-group` มี (ประกอบเอง) | **custom เล็ก** `RequiredMark`, `PasswordInput` ประกอบจาก `ui/input-group` (กฎ 104) |
| icon กำลังโหลด | shadcn `spinner` (registry 4.23.1 — ไม่มี dependency ใหม่) | **add** ผ่าน CLI แล้วใช้แทน `LoaderCircle animate-spin`/`common/icons/spinner` (กฎ 105) |
| ขนาด JS ของ validation ฝั่ง client (SFUI-26m) | ไม่มี (Medusa/starter ไม่มี validation lib) — package `zod` 4.6.7 ที่ pin มี entry `zod/mini` (API แบบฟังก์ชัน tree-shake ได้, ไม่โหลด locale); `zodResolver` ของ `@hookform/resolvers` 6.0.0 รับ schema zod 4 ทุกตัวที่มี `_zod` + method `parse`/`parseAsync` ซึ่ง `ZodMiniType` มี (ตรวจจาก source ใน `node_modules`) | **ใช้ของ package เดิม** — ไม่มี dependency ใหม่ (กฎ 108, ADR-043 ภาคผนวก ก — accepted owner 2026-12-02) |
| plugin จาก medusajs.com/integrations | ไม่มีสำหรับฟอร์ม storefront | — |
| ฟอร์มที่ต้องมี JS ไม่ส่งค่าลง URL เมื่อ submit ก่อน hydrate/ปิด JS (SFUI-26n) | HTML `method="post"`; Next 16.3.8: POST แบบ urlencoded ที่ไม่มี action id → render หน้าเดิม (ไม่ใช่ 405 — ตรวจจาก source, กฎ 109c); React ตั้ง `method`/`encType` ให้เองเฉพาะ `<form action={fn}>` | **ใช้ attribute มาตรฐาน** — ไม่มีโค้ดใหม่นอกจาก key `method` ใน `formProps` (กฎ 109) |

Data model / Workflows / API routes: none · Admin UI: none · Storefront pages: ไม่มีหน้าใหม่ — ฟอร์มในตาราง inventory (กฎ 94) เปลี่ยนการทำงานภายใน หน้าตาเดิม

### Business rules (ต่อจากกฎ 93; ADR-043)
94. **inventory (ณ `97211f94`)** — ฟอร์มในขอบเขต, server action, ส่งได้แบบไม่มี JS (PE), error ที่ระบุช่องได้ (→ ใต้ช่อง) / ที่ไม่ผูกช่อง (→ ระดับฟอร์ม testid เดิม), task เจ้าของ
    (ไฟล์ใต้ `src/modules/`; "ช่องบังคับ" = control ที่มี `required` ตามตาราง inventory รอบ 48 + ตำบล/จังหวัดรอบ 49–50):

    | Task | ฟอร์ม | server action | PE | → ใต้ช่อง (key ของ `fieldErrors`) | → ระดับฟอร์ม (testid เดิม) |
    |---|---|---|---|---|---|
    | 26b | `account/components/login` | `login` | ✓ | `email` (ว่าง/รูปแบบ), `password` (ว่าง) | `login-error-message` (รหัสผ่าน/อีเมลไม่ถูก — ไม่ระบุช่อง, ล้มอื่น), `login-verification-message` |
    | 26b | `account/components/register` | `signup` | ✓ | `first_name`, `last_name`, `email`, `password` (ว่างหลังตัดช่องว่าง/รูปแบบ) | `register-error`; อีเมลมีบัญชีแล้ว = `register-email-exists` + ผูกช่อง `email` (กฎ 102c) |
    | 26c | `account/components/profile-name` | ใหม่ `updateCustomerName` (`lib/data/customer.ts`) | — | `first_name`, `last_name` | `error-message` (`account-info`) |
    | 26c | `account/components/profile-phone` | ใหม่ `updateCustomerPhone` | — | — (ไม่บังคับ) | `error-message` |
    | 26c | `account/components/profile-password` | ไม่มี (TODO ของ starter — คงไม่ทำงาน) | — | client เท่านั้น: 3 ช่องบังคับ | — |
    | 26d | `account/components/address-card/{add-address,edit-address-modal}` | `addCustomerAddress`, `updateCustomerAddress` | — | ช่องบังคับของที่อยู่ (`REQUIRED_ADDRESS_FIELDS`) | `address-error` |
    | 26e | `account/components/profile-billing-address` | `addCustomerAddress`, `updateCustomerAddress` | — | ช่องบังคับของที่อยู่ | `error-message` |
    | 26f | `checkout/components/addresses` + `shipping-address` + `billing_address` (+ ฟอร์ม digital-only อีเมล) | `setAddresses` | ✓ | `shipping_address.<f>`, `billing_address.<f>` (ช่องบังคับ), `email` (ว่าง/รูปแบบ) | `address-error-message` (ไม่มี cart, cart เปลี่ยน, ล้มจาก API) |
    | 26g | `checkout/components/discount-code` | closure ฝั่ง client `<form action={(a) => addPromotionCode(a)}>` → `submitPromotionCodes` (ใน component เดียวกัน, มี `onCodes` ของ CORE-40) → `applyPromotions(codes)` (`lib/data/cart.ts`) — `useActionForm` ห่อ `addPromotionCode` เป็น `action` (client function ที่คืน state `{ error, fieldErrors }` แทน `setErrorMessage`) ไม่ย้ายไป server action; `submitPromotionForm` (`cart.ts:535`) ไม่มีผู้เรียก — ไม่ใช้ | — | `code` — ทุกข้อความของ**การใส่โค้ด**ที่เดิมแสดงใน `promotion-error` (ช่องไม่บังคับตามเดิม: schema ไม่มีกฎ — ค่าว่างได้ผลจาก server แบบเดิม) (session หลัก 2026-12-02 Q2 = ค) | `promotion-error` (Alert เดิม นอก `isOpen` — กฎ 85): error ของ**การลบโค้ด** และ error ของการใส่โค้ดขณะช่องปิด |
    | 26h | `returns/components/return-request-form` | `requestReturn` | ✓ | — (ไม่มี error ของช่องเดียว) | `return-error` (ไม่เลือกสักชิ้น — client และ server), `return-contact-store` |
    | 26i | `affiliate/components/auth-forms` (login) | `affiliateLogin` | ✓ (26o — กฎ 110) | `email`, `password` (ว่าง/รูปแบบ) | `affiliate-login-error` |
    | 26i | `affiliate/components/auth-forms` (สมัคร) | `affiliateRegister` | ✓ (26o — กฎ 110) | `name`, `code` (ว่าง/`pattern`/รหัสสงวน `AFFILIATE_RESERVED_CODE`), `email`, `password` | `affiliate-register-error` (อีเมลมีบัญชี, รหัสอาจถูกใช้ — ไม่รู้ว่าช่องไหน, ล้มอื่น) |
    | 26l | `group-buy/components/group-page/group-join.tsx` (ชุดช่องเข้าร่วมกลุ่ม → `<form>`) | `prepareGroupCart`, `joinGroupBuy` (รับ object ไม่ใช่ FormData — ไม่แก้ signature) | — | `selection` (`GB_UNITS_LIMIT_EXCEEDED`, `GB_ITEMS_NOT_ELIGIBLE`), `selection.<i>.quantity`, `address_id`, `shipping_option_id` (`GB_SHIPPING_PROFILE_NOT_COVERED`) — กฎ 107 | `group-join-error` (code อื่นทุกตัว: กลุ่มเต็ม, ปิดรับ, อยู่กลุ่มอื่น, unauthorized, failed ฯลฯ) |
    | LINE-6b (spec 11 กฎ 16) | `line/components/line-complete-form` (ขั้นอีเมล + ขั้นรหัส — สองฟอร์มในไฟล์เดียว) | `requestLineEmailCode`, `confirmLineEmailCode` (`lib/data/line-auth.ts`) | — (หน้า LINE ต้องมี JS — spec 11 กฎ 12f) | `email` (ว่าง/รูปแบบ, `LINE_EMAIL_INVALID`, `LINE_EMAIL_VERIFICATION_LIMIT`), `code` (ว่าง/ไม่ใช่เลข 6 หลัก, `LINE_EMAIL_VERIFICATION_{INVALID,EXPIRED,LOCKED}`) | `line-complete-request-error`, `line-complete-submit-error` (`LINE_LINK_BUSY`, `LINE_EMAIL_NOT_ALLOWED`, ล้มอื่น) |

95. (26a, 26j — ADR-043 D1/D6) dependency: `apps/storefront/package.json` เพิ่ม `react-hook-form` `7.92.0`, `@hookform/resolvers` `6.0.0`, `zod` `4.6.7` (ตรงตัว ไม่มี `^` — เท่ากับ `apps/backend`) +
    lockfile — **เฉพาะ SFUI-26a** (ข้อยกเว้นของกฎ 3 "ห้ามแก้ `package.json`"); component ใหม่ใน `ui/` = `spinner` เท่านั้น (`pnpm dlx shadcn@4.23.1 add spinner` ใน 26j + hash ใน `e2e/support/shadcn-ui.json`);
    **ไม่ add `form`** (ADR-043 D2 ก — ไม่มี `src/components/ui/form.tsx`); `react-hook-form`/`zod` import ได้เฉพาะ `src/lib/forms/**`, `src/lib/hooks/use-action-form.ts` และไฟล์ฟอร์มในตารางกฎ 94
96. (26a + ทุก task ฟอร์ม) schema: ฟอร์มละหนึ่ง schema zod ที่ `src/lib/forms/<ฟอร์ม>.ts` (ไม่ใช่ไฟล์ `"use server"`) — **ตัวเดียวกัน** ใช้ (a) client: `zodResolver(schema)` ใน `useActionForm`;
    (b) server action: `schema.safeParse(formDataToObject(formData))` **ก่อน**เรียก Medusa ทุกครั้ง — ไม่ผ่าน → คืน state พร้อม `fieldErrors` และไม่เรียก Medusa/ไม่ redirect;
    (c) กฎของ schema = attribute เดิมของช่อง (`required`, `type="email"`, `pattern` + `title`) + ช่องบังคับที่เป็นข้อความถูกตัดด้วย `trimInvisible` ก่อนตรวจ (กฎเดียวกับ server เดิม CORE-52/63 — ไม่มีกฎใหม่ที่ server ไม่มี);
    ช่องไม่บังคับไม่มีกฎ; `formDataToObject` แปลง key ที่มี `.` เป็น object ซ้อน (`shipping_address.first_name` → `{ shipping_address: { first_name } }`) และเก็บ key อื่นตรงตัว
97. (26a) ข้อความ error = ข้อความชุดเดียวกับกฎ 32b จาก `src/lib/util/field-validation.ts` (export helper ที่ `fieldErrorMessage` ใช้ — e2e เดิม import `fieldErrorMessage` จึงคงไว้):
    ว่าง → `กรุณากรอก<label>` (input) / `กรุณาเลือก<label>` (select); รูปแบบอีเมล/`pattern` ผิด → ค่า `title` ของช่อง; `<label>` = ข้อความ label ของช่อง (ไม่มี `*`) — schema ระบุ label ไทยของแต่ละช่องตรงกับ label ใน UI
98. (ทุก task ฟอร์ม — ADR-043 D3) `fieldErrors`: state ของ action **เพิ่ม** key `fieldErrors?: Record<string, string>` (key เดิมทุกตัวคงไว้ — `state`, `reason`, `email`, `fields`, `values`, `success`, `contactStore` ฯลฯ
    ยังใช้เป็นค่าเริ่มต้นของช่องเมื่อ server render ผลแบบไม่มี JS); key = `name` ของ control ใน `FormData` (เช่น `shipping_address.address_2`, `quantity:<item_id>`), ค่า = ข้อความแรกของช่องนั้น;
    `setAddresses` เปลี่ยนผลจาก `string` เป็น `{ error: string | null; fieldErrors?: Record<string, string> }` (ผู้เรียกเดียว `checkout/components/addresses`)
99. (ทุก task ฟอร์ม — ADR-043 D2 ก) ช่องประกอบตามคู่มือ React Hook Form ของ shadcn **ที่ผู้เรียก**: `Controller` → `Field data-invalid={fieldState.invalid}` → `FieldLabel htmlFor={id}` (+ `RequiredMark` เมื่อบังคับ)
    → control (`Input`/`PasswordInput`/`SelectTrigger`/`Checkbox` จาก `@/components/ui/*` หรือ `common/components/password-input`) ที่มี `{...field}`, `id`, `aria-invalid={fieldState.invalid}`,
    `aria-describedby` = id ของ `FieldError` เมื่อมี error (+ id ของ `FieldDescription` ถ้ามี) → `FieldError id data-testid="<t>-error"` แสดง `fieldState.error.message`;
    คงทุกอย่างของรอบ 48–50: testid `<t>`/`<t>-label`/`<t>-error`/`<t>-toggle`, `name`/`type`/`required`/`pattern`/`title`/`autoComplete`/`placeholder` เดิม (กฎ 31, 33),
    layout/grid กฎ 37 และกฎ 54, `Select` กฎ 40–47 (`SelectTrigger` ลูกตรงของ `Select`, `name` บน `Select`), ห้ามส่ง className ที่เปลี่ยนสไตล์ default (กฎ 28) —
    **DOM/computed style ของช่องเท่ากับก่อนย้าย** (e2e รอบ 48–50 ผ่านโดยไม่แก้ ยกเว้นรายการใน AC-269)
100. (26a — ADR-043 D4) `useActionForm({ schema, action, initialState, defaultValues, progressive })` ที่ `src/lib/hooks/use-action-form.ts` คืน `form` (RHF), `state`, `isPending`, `formProps`:
     (a) `onSubmit` → `handleSubmit` ของ RHF (`preventDefault` เสมอ) → ผ่าน schema → `startTransition(() => action(new FormData(<form>)))` — FormData จาก DOM (รวม hidden input เดิม);
         ไม่ผ่าน → ไม่เรียก action, focus ช่องแรกที่ผิดตามลำดับ DOM; (b) `mode: "onSubmit"`, `reValidateMode: "onChange"` — แก้ค่าจนผ่าน → error ของช่องนั้นหาย (กฎ 32d เดิม);
     (c) `state.fieldErrors` → `useForm({ errors })` (object คงที่ต่อ state) แล้ว focus ช่องแรกที่ผิดตามลำดับ DOM; ส่งใหม่ล้าง error จาก server รอบก่อน;
     (d) กันกดซ้ำ: ระหว่าง action ทำงาน (`isPending` หรือ submit ที่ยังไม่เริ่ม transition) submit ซ้ำไม่เรียก action — dblclick = 1 action (แทน `useSubmitOnce`, CORE-4h);
     (e) React ไม่ reset ฟอร์ม (submit ผ่าน `preventDefault`) → ค่าที่กรอกคงอยู่หลัง error โดยไม่ต้องมี `submitWithoutReset`/`keepFormValues`/`defaultValue` จาก state (มีผลเมื่อมี JS);
     (f) `formProps.noValidate` = `true` หลัง hydrate เท่านั้น
101. (26b, 26f, 26h, 26o — progressive enhancement, ADR-043 D4 ก 2–3) ฟอร์มที่ PE = ✓ ในกฎ 94 คง `action={formAction}` บน `<form>`: HTML ที่ server render **ไม่มี** `novalidate` (ไม่มี JS → bubble native ตามกฎ 32f);
     ส่งแบบไม่มี JS แล้ว server คืน `fieldErrors` → HTML ของผลมี `<t>-error` ข้อความตาม `fieldErrors`, control `aria-invalid="true"` และค่าที่กรอกยังอยู่ (จาก key เดิมของ state — กฎ 98);
     **ข้อยกเว้น (owner 2026-12-08 Q-R57-C3 = ข — รอบ 59)**: ฟอร์มที่อยู่ของ checkout (26f) ไม่ต้องคง "ค่าที่กรอกยังอยู่" เมื่อปิด JS (`fieldErrors` + `aria-invalid` ยังต้องมี) —
     ขั้นจ่ายบัตร/พร้อมเพย์ต้องใช้ JS อยู่แล้ว ลูกค้าที่ปิด JS ทำ checkout ไม่จบอยู่ดี; ไม่แก้โค้ด;
     ฟอร์มที่ PE = — คงต้องมี JS ตามเดิม (ไม่เพิ่ม `action`)
102. (ทุก task ฟอร์ม — ADR-043 D3 ก) ตำแหน่งของ error:
     (a) error ใน "→ ใต้ช่อง" ของกฎ 94 แสดงใต้ช่องนั้นเท่านั้น — element ระดับฟอร์มของฟอร์มนั้น**ไม่แสดง** (เช่นที่อยู่ที่มีช่องว่างล้วนไม่มี `MISSING_ADDRESS_MESSAGE` ใน `address-error`/`address-error-message`/`error-message` แล้ว);
     (b) error ใน "→ ระดับฟอร์ม" แสดงที่เดิม testid เดิม ข้อความเดิม (กฎ 32e) และไม่มีช่องใด `aria-invalid`;
     (c) อีเมลที่มีบัญชีแล้วตอนสมัคร: คง `register-email-exists` (ข้อความ + ปุ่ม `register-login-link` — CORE-73/79) และ `email-input` มี `aria-invalid="true"` + `aria-describedby` ที่อ้าง id ของ `register-email-exists`; ไม่มี `email-input-error`;
     (d) โค้ดส่วนลด: error ของ**การใส่โค้ด** — `promotion-error` (testid/ข้อความเดิม) เป็น `FieldError` ของช่อง `discount-input` (ใน `[data-slot="field"]` เดียวกัน) — แทนท่อน "คงเป็นระดับฟอร์ม" ของกฎ 32d/32e และ inventory รอบ 48 แถว `discount-code`;
         error ของ**การลบโค้ด** (และของการใส่โค้ดเมื่อปิดช่องแล้ว) คงเป็น Alert ระดับฟอร์มนอก `isOpen` testid `promotion-error` เดิม (spec 01 กฎ 85/AC-121, CORE-28) ช่องไม่ `aria-invalid` — testid เดียวทั้งสองตำแหน่ง (e2e เดิมอ้างทั้งสองกรณี) แสดงทีละตำแหน่ง (session หลัก 2026-12-02 Q2 = ค);
     (e) ไม่เลือกสินค้าที่คืนสักชิ้น: client ตรวจด้วย schema (refine) แล้วแสดงใน `return-error` ข้อความเดียวกับ server (`กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น`) โดยไม่เรียก action
103. (26f — Q-R49-5 (c)) `same_as_billing`: ประกอบ `Field orientation="horizontal"` → `Checkbox` (`name="same_as_billing"`, `checked`/`onCheckedChange` ผ่าน `Controller`, testid `billing-address-checkbox`) → `FieldLabel` ตามตัวอย่าง docs;
     ค่าใน `FormData` = `on` เมื่อติ๊ก/ไม่มี key เมื่อไม่ติ๊ก (กฎ 20 เดิม, `cart.ts` อ่าน `=== "on"`); ค่าคงเดิมหลัง action คืน error (ไม่มี reset — กฎ 100e) — เลิก `onClick` + `defaultChecked`
104. (26a) ของที่สร้างเอง (ADR-043 D2 ก — shadcn ไม่มี): (a) `src/modules/common/components/required-mark/index.tsx` — `<span aria-hidden="true" className="text-destructive">*</span>` (กฎ 30);
     (b) `src/modules/common/components/password-input/index.tsx` — `InputGroup` + `InputGroupInput` + `InputGroupAddon align="inline-end"` + `InputGroupButton` (กฎ 34 ทุกข้อ: ชื่อไทยตามสถานะ, `aria-pressed`, testid `<t>-toggle`; forward `ref`/props ของ `field`);
     (c) ไม่มี component อื่นที่ห่อ `Field`/`Input` (guard AC-271)
105. (26j — Q-R49-5 (e)) spinner: `Spinner` ของ `ui/spinner` แทน `LoaderCircle` + `animate-spin` และ `common/icons/spinner` ทุกจุดใน `src/` (ลบ `common/icons/spinner.tsx`); ส่ง `aria-label` ไทย `กำลังโหลด`
     (ค่าเริ่มต้นของ CLI เป็น `Loading` — ห้ามเหลือ); `Button` wrapper (`src/components/button.tsx`) `isLoading` = `<Spinner data-icon="inline-start" />` + ข้อความ `กำลังดำเนินการ...` เดิม + `disabled` (กฎ 20 เดิม + ตัวอย่าง docs);
     ขนาด/ตำแหน่ง icon ของจุดเดิมคงไว้ด้วย className ที่ส่งให้ `Spinner` (เช่น `size-4`) — ปุ่ม 36px ตามกฎ 59–61
106. **ประกาศการแทนถ้อยคำ (มีผลเมื่อ task ที่ระบุ merge; ไม่แก้ไฟล์ spec 01/05 ในรอบนี้ — ข้อนี้มีผลเหนือถ้อยคำเดิม)**:
     - spec 09 กฎ 28 ท่อน "component กลาง" และ ADR-032 D1, AC-26 (a)(e), AC-27, AC-31 → แทนด้วยกฎ 99/104 (26k แก้ test static/unit ที่อ้าง `common/components/{input,checkbox}`)
     - spec 09 กฎ 32a (ท่อน "ช่องว่างล้วนยังผ่าน client แล้ว server ตอบ error"), 32b (ท่อน `invalid` → `preventDefault`), 32c (focus โดย event `invalid`), 32e (เฉพาะ error ใน "→ ใต้ช่อง" ของกฎ 94) → กฎ 96–102;
       32f (ไม่มี JS → bubble native) **ยังมีผล**
     - spec 09 กฎ 20 ย่อหน้า `Checkbox` (`onClick` + `defaultChecked`) → กฎ 103; กฎ 26/AC-35 guard → AC-271 (allow-list ของกฎ 26 คงเดิม ยกเว้นแถว `group-join.tsx` ที่ลบ)
     - spec 01 กฎข้อ 110b + AC-147 (CORE-52) และกฎข้อ 121b (CORE-63) ท่อน "ช่องว่างล้วนผ่าน `required` ของ browser → server ตอบข้อความรวม" → client และ server ตอบใต้ช่อง (กฎ 96c, 102a);
       spec 01 กฎข้อ 61/62 (CORE-23b/4f คงค่าหลัง error) — เจตนาเดิมมีผล กลไกเป็นกฎ 100e
     - spec 05 กฎ 46 (AF-22 `submitWithoutReset` คงค่าที่กรอก) — เจตนาเดิมมีผล กลไกเป็นกฎ 100e
     - spec 09 กฎ 26 แถว `group-join.tsx` (`group-selection-quantity` อยู่ใน allow-list) → ลบแถวนี้ (26l — ช่องนี้อยู่ใน `Controller` ตามกฎ 107)
107. (26l — owner Q-R57-5) ชุดช่องเข้าร่วมกลุ่ม `group-join.tsx`:
     (a) ห่อชุดช่องด้วย `<form noValidate onSubmit={form.handleSubmit(join)}>` ที่ใช้ `useForm` + `zodResolver` ตรง (ไม่ใช้ `useActionForm` — action รับ object, ไม่มี PE — ต้องมี JS ตามเดิม);
         schema `src/lib/forms/group-join.ts`: `selection` (array ≥ 1 รายการ, ผลรวมจำนวน ≤ เพดานต่อคนของแคมเปญ — ข้อความเดิมของ `group-units-limit`), `selection.<i>.quantity` (จำนวนเต็ม 1..เพดานเดิมของช่อง),
         `address_id` (`กรุณาเลือกที่อยู่จัดส่ง`), `shipping_option_id` (`กรุณาเลือกวิธีจัดส่ง`) — ข้อความว่างตามกฎ 97 จาก label เดิม (`ที่อยู่จัดส่ง`, `วิธีจัดส่ง`);
         ช่องตัวเลือก variant + `group-quantity` (ก่อนกด `group-add-variant`) เป็นค่าใน RHF แต่ไม่ต้องผ่าน schema ตอน join
     (b) ทุกช่อง (`group-quantity`, `group-selection-quantity` ต่อแถว, `group-address-select`, `group-shipping-option`) ประกอบตามกฎ 99 (`Controller` + `Field` + `FieldError` testid `<t>-error`;
         `group-selection-quantity` ต่อแถวมี label ซ่อน `sr-only` "จำนวน <ชื่อสินค้า>" ถ้าเดิมไม่มี label — ชื่อที่เข้าถึงได้ไม่ว่าง); `group-units-limit` = `FieldError` ของ `selection` (testid/ข้อความเดิม, ใต้ `group-selection`)
     (c) server error: `joinGroupBuy`/`prepareGroupCart` คืน code → map ตามแถว 26l ของกฎ 94 ด้วย `form.setError(<field>, { type: "server", message: groupJoinErrorMessage(code) })`
         (ข้อความเดิมของ `group-join-error.ts`) + focus ช่องนั้น; code อื่นแสดงที่ `group-join-error` ตามเดิม; เปลี่ยนค่าช่องแล้ว error จาก server ของช่องนั้นหาย
     (d) **คง flow เดิม**: ลำดับ (เลือกสินค้า → ที่อยู่ → `group-shipping-load` → วิธีจัดส่ง → `group-join-button`), เงื่อนไข `disabled` ของทุกปุ่ม, การ sync cookie `aff` ก่อน join (spec 05 กฎ 31),
         ข้อความ/testid ทุกตัวเดิม, ปุ่ม login เมื่อยังไม่ login (`addresses === null`); กันกดซ้ำ — `group-join-button`/`group-shipping-load` dblclick = 1 action
108. (26m — ADR-043 ภาคผนวก ก D7 — **accepted** owner 2026-12-02: Q-R57-6 = ง (ขั้น 1 → วัด → ขั้น 2 เมื่อไม่ถึงเกณฑ์) + รับเกณฑ์ AC-281) ลด JS ของ route ที่มีฟอร์ม **โดยไม่เปลี่ยน dependency**
     (`package.json`/lockfile/`next.config.js` ไม่แก้ — เวอร์ชัน pin ตามกฎ 95; เปลี่ยนต้องมี ADR):
     (a) เกณฑ์ → AC-281; วิธีวัด (ชุดเดียวทุก route ทุก commit): `pnpm --filter storefront build` (`next build` — Turbopack ค่าเริ่มต้นของ Next 16.3.8) แล้ว script ใหม่ `apps/storefront/scripts/route-js-size.mjs`
         รวม gzip (`zlib.gzipSync` ค่าเริ่มต้น) ของไฟล์ JS ไม่ซ้ำที่ browser โหลดตอนเปิด route = `rootMainFiles` ของ `.next/build-manifest.json` ∪ chunk ของทุก segment/slot ของ route จาก
         `page_client-reference-manifest.js` (วิธีของ PR #744); รับ `--next-dir <path>` (วัด build ของ commit อื่นใน worktree แยกได้) และพิมพ์ JSON ต่อ route `{ route, files, gzipBytes, zod }`
         (`zod` = มีไฟล์ที่มีสตริง `$ZodType` หรือไม่); ตรวจครั้งเดียวใน PR ว่า R1 ของ AC-281 (ไม่ login) ต่างจากผลรวม `<script src>` ใน HTML ของ `next start` (วิธีของ PR #746) ≤ 5% — เกินหยุดแจ้ง planner
         (ผลรวม `<script src>` **ไม่นับ** `<script noModule>` polyfill ของ Next ซึ่ง browser ที่รองรับ module ไม่โหลด — session หลักยอมรับ 2026-12-02; reviewer #756 วัดได้ต่าง 0.000% เมื่อตัด)
     (b) ขั้น 1: value import ของ zod ทุกไฟล์ใน `src/lib/forms/**` เป็น `import * as z from "zod"` (เลิก `import { z } from "zod"` — สันนิษฐานว่า namespace `z` ที่ถูกใช้เป็นค่าทำให้ Turbopack ดึง `locales` ทุกภาษา
         ซึ่ง PR #746 วัดได้ในก้อน zod ~93 KB gzip) แล้ววัดตาม (a) — ผ่านเกณฑ์ AC-281 ทุก route → จบ task ที่ขั้นนี้ (ไม่ทำขั้น 2)
     (c) ขั้น 2 (เฉพาะเมื่อขั้น 1 ไม่ผ่าน): schema ทุกตัวใน `src/lib/forms/**` ใช้ `zod/mini` (package `zod` 4.6.7 เดิม) ด้วย `import * as z from "zod/mini"` (รูปแบบใน docs ของ zod) และ type ของ zod
         ใน `src/lib/forms/form-data.ts`, `src/lib/hooks/use-action-form.ts` มาจาก `zod/mini` (`ZodError` → `z.core.$ZodError`); แปลง method เป็น check/ฟังก์ชันของ mini (`.min(1, m)` → `.check(z.minLength(1, m))`,
         `.refine` → `z.refine`, `.trim()` → `z.trim()`, `.pipe` → `z.pipe`, `.optional()` → `z.optional`, `.superRefine` → `z.superRefine`, `.int(m)` → check จำนวนเต็มที่ให้ข้อความ `m` เดิม);
         ถ้า chunk ยังมี locale ของ zod (Turbopack ไม่ตัด `export * as locales`) ใช้ named import จาก `zod/mini` แทนได้; ยังไม่ผ่านเกณฑ์ → หยุดแจ้ง planner
     (d) `zodResolver` (`@hookform/resolvers/zod` 6.0.0) ใช้กับ schema ของ `zod/mini` ตรง ไม่มี adapter — resolver ตรวจ `_zod` แล้วเรียก method `parse`/`parseAsync` ของ schema (มีใน `ZodMiniType`)
         และรู้จัก error จาก `_zod.traits.has("$ZodError")` (ตรวจจาก source: `@hookform/resolvers/zod/src/zod.ts` 6.0.0, `zod/v4/mini/schemas.js` 4.6.7)
     (e) ไม่ตั้ง locale ของ zod (`z.config`/`locales` ห้ามใช้ใน `src/**`) — ข้อความที่แสดงทุกตัวมาจาก schema (กฎ 97); `zod/mini` ไม่โหลดภาษาอังกฤษ issue ที่ไม่มีข้อความของเราจึงเป็น "Invalid input" (ไม่มีช่องใดแสดง)
     (f) พฤติกรรมเท่าเดิมทุกข้อ (กฎ 96–98, 100, 102e, 107a): ข้อความ, ลำดับ issue (ข้อความแรกต่อช่อง), การตัดช่องว่าง (`trimInvisible`; อีเมล `trim` ก่อนตรวจรูปแบบ), key ของ `fieldErrors`, ช่องไม่บังคับไม่มีกฎ;
         ไม่แก้ไฟล์ใต้ `src/modules/**`, `src/components/**`, `src/app/**` (component ฟอร์มใช้ schema/`zodResolver` ผ่าน import เดิม) · ณ `31c4a480` ตรวจแล้วว่า `src/lib/forms/*` ถูก import ฝั่ง client
         เฉพาะจาก component ฟอร์มในตารางกฎ 94 (+ `use-action-form.ts` → `form-data.ts` ที่ import zod แบบ type) — ไม่มี layout/component ร่วมที่ดึง schema เกินจำเป็น

109. (26n — ความเป็นส่วนตัว; พบโดย qa #743) ฟอร์มที่ส่งด้วย JS เท่านั้น (PE = — ในกฎ 94 รวม `profile-password`, `group-join.tsx` และ `<form>` ใดใน `src/**` ที่ไม่มี `action`)
     ต้อง**ไม่ส่งค่าลง URL** เมื่อถูก submit ก่อน hydrate (กด Enter ระหว่างโหลด) หรือเมื่อปิด JS — เดิม `<form>` ไม่มี `action`/`method` → browser ส่ง GET ไป URL ปัจจุบัน
     ค่าทุกช่อง (อีเมล รหัสผ่าน ชื่อ เบอร์ ที่อยู่) ไปอยู่ใน query string (ประวัติเบราว์เซอร์, log ของ server/proxy, Referer):
     (a) `useActionForm`: `progressive` ≠ `true` → `formProps.method = "post"` (ไม่มี `action`, ไม่มี `encType`); `progressive: true` → `formProps` **ไม่มี** key `method`
         (React ตั้ง `method`/`encType` ให้ `<form action={fn}>` เอง และเตือน "Cannot specify a encType or method for a form that specifies a function as the action" ถ้าส่งมาด้วย —
         `next/dist/compiled/react-dom/cjs/react-dom-client.development.js` ของ Next 16.3.8)
     (b) `<form>` ที่ไม่ใช้ `formProps` และไม่มี `action`: ใส่ `method="post"` ตรงบน tag — `account/components/profile-password/index.tsx`, `group-buy/components/group-page/group-join.tsx`,
         `account/components/profile-billing-address/index.tsx` (เฉพาะเมื่อ 26e ยังไม่ merge — หลัง 26e ใช้ `formProps`); `<form action="<URL string>">` ต้องมี `method` ระบุเอง (เช่น `product-actions` มี `method="post"` อยู่แล้ว)
     (c) ผลที่คาดเมื่อส่งแบบไม่มี JS (ตรวจจาก source Next 16.3.8: `server/lib/server-action-request-meta.js` — POST `application/x-www-form-urlencoded` = `isPossibleServerAction` จึงไม่โดน 405 ใน `server/base-server.js`;
         `server/app-render/action-handler.js` `handleAction` คืน `null` เมื่อเป็น urlencoded ที่ไม่มี header `Next-Action` → render หน้าตามปกติ):
         POST ไป path เดิม → **200 หน้าเดิม** (ฟอร์มว่าง ไม่มี server action ใดทำงาน ไม่มีข้อความ error) และ URL ไม่มี query string — ฟอร์มยัง "ต้องมี JS" ตามเดิม
         (ADR-043 D4 ข้อ 2 — ยกเว้น login/สมัคร affiliate ที่เป็น progressive ใน 26o ตามกฎ 110 / ADR-043 ภาคผนวก ข) แค่ไม่ให้ค่าออกไปนอก body ของ request; ใช้ `encType` ค่าเริ่มต้น (ผลข้อนี้ตรวจเฉพาะ urlencoded — ห้ามใส่ `multipart/form-data`)
         ผลเดียวกันใช้กับทุกหน้า (เช่น `/account/profile` ของ `profile-password`, หน้ากลุ่มของ `group-join`) — ยืนยันจาก source ข้างต้น (ไม่ขึ้นกับหน้า) + AC-286 (3) ยิง POST urlencoded ไปหน้า account + qa ตรวจ HTML ปิด JS ของ `<form>` ในหน้า profile (ฟอร์มเปลี่ยนรหัสผ่านไม่ render ในหน้า — session หลัก 2026-12-02);
         ผลนี้มาจากพฤติกรรมภายในของ Next (urlencoded ที่ไม่ใช่ server action ถูกปล่อยให้ render หน้า) → **AC-286 คือ regression guard ตอน bump Next** — ล้มหลัง bump = ทบทวนกฎ 109 ก่อน merge bump
     (d) ฟอร์ม GET ที่ตั้งใจมีเฉพาะช่องค้นหา `layout/components/search/index.tsx`, `search/components/search-form/index.tsx` (`role="search"`, ค่าเดียวคือคำค้น) — allow-list ของ AC-285; ฟอร์ม GET ใหม่ต้องแก้ allow-list ใน spec
110. (26o — owner Q-R57-7 = ข 2026-12-02, ADR-043 ภาคผนวก ข) login/สมัคร affiliate (`affiliate/components/auth-forms/index.tsx`) ส่งได้แบบไม่มี JS แบบเดียวกับ login ลูกค้า (กฎ 101):
     (a) ทั้งสองฟอร์มใช้ `useActionForm({ ..., progressive: true, defaultValues: (state) => ... })` → `<form action={formAction}>` (ผ่าน `formProps`); HTML จาก server ไม่มี `novalidate`;
         hidden `countryCode`, testid, ข้อความ, DOM ของช่องเดิมทุกตัว
     (b) `affiliateLogin`/`affiliateRegister` (`lib/data/affiliate-portal.ts`) คง signature `(state, formData)`, `safeParse` schema เดิม (`src/lib/forms/affiliate.ts`) ก่อนเรียก Medusa, ข้อความเดิม และ `redirect` เดิมเมื่อสำเร็จ;
         ทุกกิ่งที่คืน state (`fieldErrors` จาก schema, รหัสสงวน, `error` ระดับฟอร์ม) เพิ่ม `values` = ค่าที่กรอก**ยกเว้นรหัสผ่าน** (login: `email`; สมัคร: `name`, `code`, `email`) —
         **ห้ามมี key `password`/ค่ารหัสผ่านใน state** (state ถูก serialize ลง HTML/RSC payload) · type `AffiliateAuthState` เพิ่ม `values?`
     (c) `defaultValues` อ่านจาก `state.values` (กฎ 98) → ส่งแบบไม่มี JS แล้วล้ม: HTML ของผลแสดง error ที่ตำแหน่งเดิม (ใต้ช่องตามแถว 26i ของกฎ 94 / `affiliate-login-error` / `affiliate-register-error`),
         control ที่ผิด `aria-invalid="true"`, ค่าที่กรอกยังอยู่ และช่องรหัสผ่านว่าง; สำเร็จ → redirect `/<cc>/affiliate` พร้อม cookie session เดิม
     (d) สองฟอร์มอยู่หน้าเดียวกัน: `useActionState` แต่ละตัวผูก action ของตัวเอง → ผลแบบไม่มี JS ของฟอร์มหนึ่งไม่แสดง error/ค่าในอีกฟอร์ม
     (e) มี JS: พฤติกรรมเดิมทุกข้อ (กฎ 100, AC-268 (2)) — ไม่แก้ e2e เดิม; หลัง 26o affiliate ไม่อยู่ใต้กฎ 109 แล้ว (static AC-285 ยังผ่านด้วย spread `formProps`)
### Acceptance criteria (เลขช่วง AC-260+ ของรอบ 57; รอบ 56 ใช้ถึง AC-245)
- AC-260 (SFUI-26a, กฎ 95) ☑ SFUI-26a — static ใหม่ `e2e/sfui-26-forms.unit.spec.ts`: `apps/storefront/package.json` มี `react-hook-form` = `"7.92.0"`, `@hookform/resolvers` = `"6.0.0"`, `zod` = `"4.6.7"` (ไม่มี `^`/`~`)
  และเท่ากับ `apps/backend/package.json`; ไม่มีไฟล์ `src/components/ui/form.tsx`; ไฟล์ใน `src/**` (ไม่ใช่ test) ที่ import `react-hook-form`/`zod`/`@hookform/resolvers` อยู่ใน `src/lib/forms/**`,
  `src/lib/hooks/use-action-form.ts` หรือไฟล์ฟอร์มในตารางกฎ 94 เท่านั้น
- AC-261 (SFUI-26a, กฎ 96–98) ☑ SFUI-26a — unit ใหม่ `src/lib/forms/form-data.test.ts`: `formDataToObject` ของ FormData `{ "shipping_address.first_name": "ก", same_as_billing: "on", "quantity:item_1": "2" }`
  → `{ shipping_address: { first_name: "ก" }, same_as_billing: "on", "quantity:item_1": "2" }`; `toFieldErrors(zodError)` คืน key แบบจุด (`shipping_address.first_name`) ข้อความแรกต่อช่อง;
  `toRhfErrors` แปลงเป็น object ซ้อนที่ RHF ใช้ (`errors.shipping_address.first_name.message`); schema ตัวอย่างใน test: ช่องบังคับที่เป็นช่องว่างล้วน (ช่องว่าง 2 ตัว + U+200B + ช่องว่าง — เขียนแบบ escape ใน test) ล้ม `กรุณากรอก<label>`,
  ข้อความทุกตัวผ่าน regex ไทย `/[฀-๿]/` ไม่มี `*` และ**เท่ากับ** `fieldErrorMessage(...)` ของกิ่งเดียวกัน (valueMissing input/select, typeMismatch มี `title`, patternMismatch มี `title`)
- AC-262 (SFUI-26a, กฎ 100, 104) ☑ SFUI-26a — unit ใหม่ `src/lib/hooks/use-action-form.test.tsx` (render component ทดสอบจริงด้วย `Controller` + `Field` + `Input` ของ `ui/` และ `PasswordInput` — ไม่ mock RHF/primitive):
  (1) submit ช่องบังคับว่าง → action ไม่ถูกเรียก, `<t>-error` = `กรุณากรอก<label>`, control `aria-invalid="true"` และ `aria-describedby` อ้าง id ของ `<t>-error`, `document.activeElement` = ช่องแรกที่ผิด;
  (2) กรอกครบ → action ถูกเรียก 1 ครั้งด้วย FormData ที่มีทุก `name` รวม `<input type="hidden">`; dblclick/submit สองครั้งติดระหว่าง pending → 1 ครั้ง;
  (3) action คืน `{ fieldErrors: { email: "ข้อความ" } }` → `email-error` = "ข้อความ", focus `email`; พิมพ์ค่าที่ผ่าน schema → `email-error` หาย และไม่มี `aria-invalid`;
  (4) หลัง mount `<form>` มี `noValidate`; `renderToString` ของ component เดียวกันไม่มี `novalidate`;
  (5) `PasswordInput`: ปุ่ม `<t>-toggle` ชื่อไทยตามสถานะ, กดแล้ว `type="text"` + `aria-pressed="true"`; `RequiredMark` อยู่ใน label ด้วย `aria-hidden="true"` และชื่อที่เข้าถึงได้ของช่องไม่มี `*`
- ☑ AC-263 (SFUI-26b–26i, 26l, กฎ 99) e2e ของรอบ 48–50 ที่ตรวจหน้าตา/การผูกช่องผ่าน**โดยไม่แก้**: `sfui-11-form-field.spec.ts`, `sfui-11b-field-errors.spec.ts` (ข้อความคาดคำนวณจาก `fieldErrorMessage` + label ใน DOM),
  `sfui-12a-account-forms.spec.ts`, `sfui-12b-checkout-forms.spec.ts`, `sfui-12c-feature-forms.spec.ts`, `sfui-14-autofill-border.spec.ts`, `sfui-16-select.spec.ts` (ส่วนคืนสินค้า), `sfui-18-thai-address.spec.ts` ส่วน AC-51/52,
  `sfui-21-forms.spec.ts`, `core-4g-checkout-polish.spec.ts`, `core-38-mobile-layout.spec.ts` — task ใดทำให้ spec ในรายการนี้ล้มต้องแก้โค้ด ไม่แก้ test (นอกจากรายการ AC-269)
- AC-264 (SFUI-26b, กฎ 94, 96, 101, 102c) ☑ SFUI-26b — e2e ใหม่ `e2e/sfui-26b-auth-field-errors.spec.ts`:
  (1) Given ฟอร์มสมัคร (JS) When กรอก `first-name-input` = `"   "` ช่องอื่นถูกต้องแล้วกด submit Then `first-name-input-error` = `fieldErrorMessage` ของช่องนั้น (`กรุณากรอกชื่อ`), ไม่มี request ที่มี header `next-action` และ `register-error` = 0;
  (2) Given `javaScriptEnabled: false` When ส่งฟอร์มสมัครแบบเดียวกัน Then หน้าใหม่แสดง `first-name-input-error` ข้อความเดียวกัน, `first-name-input` `aria-invalid="true"`, `email-input` มีค่าที่กรอก
      และไม่มี customer อีเมลนั้น (`GET /admin/customers?q=` ผ่าน `adminHeaders`); `<form>` ใน HTML ไม่มี attribute `novalidate`;
  (3) Given อีเมลที่มีบัญชีแล้ว When สมัคร Then `register-email-exists` มองเห็น (ข้อความเดิม), `email-input` `aria-invalid="true"` และ `aria-describedby` มี id ของ `register-email-exists`, `email-input-error` = 0;
  (4) e2e เดิมผ่านโดยไม่แก้: `core-4f-auth-errors`, `core-4h-auth-reason`, `core-73-register-existing-email`, `core-79-login-link-mobile`, `core-14d-cart-after-login` (AC-92 ปิด JS), `core-102-stale-jwt-401`
- ☑ AC-265 (SFUI-26c/26d/26e, กฎ 94, 96, 102a) e2e ใหม่ `e2e/sfui-26-account-field-errors.spec.ts` (login แล้ว; เปิด `edit-panel`/`Dialog` ก่อน):
  ทุกฟอร์มของ 26c (ชื่อ), 26d (`add-address`, `edit-address-modal`), 26e (`profile-billing-address`) — When ช่องบังคับหนึ่งช่องต่อฟอร์ม (ชื่อ, `address-2-input`, `billing-province-input`) = `"  "` แล้วบันทึก
  Then `<t>-error` = `fieldErrorMessage` ของช่องนั้น, ไม่มี request `next-action`, `address-error`/`error-message` = 0, ค่าที่อยู่เดิมใน `GET /store/customers/me` ไม่เปลี่ยน;
  unit (vitest, mock `sdk`) ใหม่ `src/lib/data/customer-field-errors.test.ts` (ที่อยู่ — 26d) + `src/lib/data/customer-profile-field-errors.test.ts` (ชื่อ/เบอร์ — 26c; แยกไฟล์ตอน train R57-c เพราะ mock ของ sdk ต่างกัน): `addCustomerAddress`/`updateCustomerAddress`/`updateCustomerName` กับ FormData ที่ช่องบังคับเป็นช่องว่างล้วน
  → `{ success: false, fieldErrors: { <name>: "กรุณากรอก<label>" } }` และ `sdk.store.customer.*` ไม่ถูกเรียก; e2e เดิม `core-23c-account-forms`, `core-63-address-invisible` (ส่วนที่ไม่อยู่ใน AC-269) ผ่าน
- ☑ AC-266 (SFUI-26f, กฎ 94, 96, 98, 101–103) e2e ใหม่ `e2e/sfui-26f-checkout-field-errors.spec.ts` (ลูกค้า login + cart):
  (1) `step=address` When `shipping-address-2-input` (ตำบล/แขวง) = `"  "` และ `shipping-email-input` = `"abc"` ช่องอื่นถูกต้อง แล้วกด `submit-address-button`
      Then error ใต้สองช่องนั้นตามกฎ 97, `address-error-message` = 0, URL ยังเป็น `step=address`, ไม่มี request `next-action`;
  (2) ติ๊ก `billing-address-checkbox` ออก → ช่อง billing ว่างแล้วส่ง → error ใต้ช่องบังคับของ billing; เลือกที่อยู่ที่บันทึกไว้ (`shipping-address-select`) → error ของช่องที่ถูกเติมหาย (กฎ 100b);
  (3) server: unit ใหม่ `src/lib/data/set-addresses-field-errors.test.ts` (mock `sdk`/cookies) — FormData ที่ `shipping_address.address_2` = ช่องว่าง + U+200B (escape ใน test) → `{ error: null, fieldErrors: { "shipping_address.address_2": "กรุณากรอก<label>" } }` และไม่เรียก `updateCart`;
  (4) `billing-address-checkbox` ติ๊กอยู่ → error จาก API (Medusa ตอบ 500) → ยังติ๊กอยู่และค่าที่กรอกทุกช่องคงเดิม — Medusa ถูกเรียกจากฝั่ง server ของ Next (`page.route` ไม่เห็น)
      จึงทำ 500 ด้วย reverse proxy เล็กใน test หน้า backend (`MEDUSA_BACKEND_URL` ของ storefront ที่ start สำหรับ spec นี้ชี้ proxy ที่ตอบ 500 เฉพาะ `POST /store/carts/:id`
      ส่วนอื่นส่งต่อ — แบบที่ qa เคยใช้) หรือถ้าไม่สะดวกใน CI ให้แยกเป็น unit ของ action (`set-addresses-field-errors.test.ts` mock `sdk` throw 500 → state `{ error, fieldErrors: undefined }`)
      + e2e ส่วน UI ที่ mock คำตอบของ request server action (header `next-action`) ด้วย `page.route` ให้คืน state error แล้วตรวจว่าค่าคงเดิม;
  (5) e2e เดิมผ่าน: `core-52-checkout-guards` (ส่วนที่ไม่อยู่ใน AC-269), `core-4j-checkout-discount-address`, `core-4e-checkout-polish`, `pay-28-cart-edit-paid-guard`, ทุก spec ที่ grep พบ `submit-address-button`
- AC-267 (SFUI-26g, กฎ 102d) ☑ SFUI-26g — e2e ใหม่ `e2e/sfui-26g-discount-field-error.spec.ts`: Given checkout ที่กด `add-discount-button` When ใส่โค้ดที่ไม่มีอยู่แล้วกด `discount-apply-button`
  Then `promotion-error` มองเห็น ข้อความเท่ากับบน develop (ข้อความจาก `actionErrorMessage` — คำนวณจากโค้ด ไม่ hard-code และไม่เท่ากับข้อความ fallback ถ้า server ให้ข้อความเฉพาะ),
  `promotion-error` อยู่ภายใน `[data-slot="field"]` ตัวเดียวกับ `discount-input`, `discount-input` `aria-invalid="true"` + `aria-describedby` มี id ของ `promotion-error`;
  When แก้ค่าช่อง Then `aria-invalid` หาย; ช่องไม่มี `required` (เดิม) และไม่มี `discount-input-error`; e2e เดิม `core-40-discount-action-race`, `core-4e-checkout-polish`, `core-4j-checkout-discount-address`, `core-14g-action-stale-jwt`, `sfui-21d-alert`, `pay-28-cart-edit-paid-guard` ผ่านโดยไม่แก้
- ☑ AC-268 (SFUI-26h/26i, กฎ 94, 102e) e2e ใหม่ `e2e/sfui-26-feature-field-errors.spec.ts`:
  (1) ☑ SFUI-26h — คืนสินค้า: ทุกแถวจำนวน 0 แล้วส่ง → `return-error` = `กรุณาเลือกจำนวนสินค้าที่ต้องการคืนอย่างน้อย 1 ชิ้น`, ไม่มี request `next-action`; ปิด JS ส่งแบบเดียวกัน → หน้าใหม่แสดง `return-error` ข้อความเดียวกัน;
  (2) ☑ SFUI-26i — affiliate สมัคร: `affiliate-register-code` = รหัสสงวน (ค่าจาก `RESERVED_CODES` ใน `apps/backend/src/api/affiliate/validators.ts` — แก้ชื่อตอนปิดรอบ 57 ตาม review #743) → `affiliate-register-code-error` = `AFFILIATE_RESERVED_CODE_MESSAGE`, `affiliate-register-error` = 0;
      `affiliate-register-name` = `"  "` → `affiliate-register-name-error` = `กรุณากรอก<label>` ไม่มี request `next-action`; affiliate login ว่าง → error ใต้สองช่อง;
  (3) e2e เดิมผ่าน: `core-20d-return-window`, `core-71-return-contact-store`, `sfui-25b-manual-findings`, `affiliate-portal*.spec.ts` (ส่วนที่ไม่อยู่ใน AC-269)
- ☑ AC-269 (ทุก task รอบ 57) e2e/static เดิมแก้ได้**เฉพาะรายการนี้** (เหตุ: ข้อความรวม → ใต้ช่อง หรือ guard ของ component ที่ลบ) พร้อมเหตุผลใน PR — reviewer: `git diff origin/develop --stat -- apps/storefront/e2e`
  มีเฉพาะไฟล์ใหม่ของ task + ไฟล์ในรายการที่เป็นของ task: 26a — `sfui-15-select.unit.spec.ts` (`KNOWN_COMPONENT_FILES` + `required-mark`/`password-input` ของกฎ 104), `sfui-13-form-guard.unit.spec.ts` (AC-35 กฎ 28: ไฟล์ที่ import `ui/input` ได้เพิ่ม = `use-action-form.test.tsx` + ไฟล์ในตารางกฎ 94 แบบ path ตรงตัว) (session หลัก 2026-12-02 — guard เดิมขัดกับกฎ 104/AC-262 และจะ block 26b–26i, 26l); 26d/26e/26f — `sfui-18-thai-address.spec.ts` (ส่วน AC-53), `sfui-20-address.spec.ts`, `sfui-21d-alert.spec.ts` (ขั้นที่ยึด `MISSING_ADDRESS_MESSAGE`),
  `core-52-checkout-guards.spec.ts` (ขั้นช่องว่างล้วน), `core-63-address-invisible.spec.ts`; 26i — `affiliate-portal.spec.ts` (รหัสสงวน); 26g — `sfui-21d-alert.spec.ts` (AC-70 (3) ขั้นใส่โค้ด → ตรวจ `FieldError` ของ `discount-input`), `sfui-21-consistency.unit.spec.ts` (`promotion-error` ออกจาก `ALERT_21D` → ตาราง `MIXED_21D` = `ErrorMessage` + `FieldError`) (session หลักยืนยันแล้ว 2026-12-02 — review #742); 26b–26l — `sfui-13-form-guard.unit.spec.ts` (ตัวนับช่อง common ของ AC-35 กฎ 28–30 ลดตามช่องที่ย้ายจริง + comment ต่อ task — session หลัก 2026-12-02; ตัวที่ merge ทีหลัง sync ตัวเลข; 26d: −18 = 9 ช่อง × `add-address`/`edit-address-modal`; 26e: −9 = 9 ช่องของ `profile-billing-address`; 26f: −21 = ช่อง checkout ที่อยู่ 20 + checkbox `same_as_billing`; 26c: static AC-37 (b) ของ profile-password ตรวจ `FIELDS` ด้วย TS AST (3 object พอดี) + `Controller` + `PasswordInput` แทน `<Input>` ของ common — review #745 ยืนยันว่าไม่ผ่อน); 26f — `sfui-26-forms.unit.spec.ts` (ลบแถวของตัวเองจาก `LEGACY_SPINNER_PENDING` — แถวสุดท้าย จึงลบ `common/icons/spinner.tsx` ตามคำอธิบายของ test), `sfui-9c-font.spec.ts` (ขั้นที่อยู่: error ระดับฟอร์มเกิดจาก API จริงด้วย hidden `shipping_address.country_code="zz"` + ฟอนต์ FieldError ใต้ช่อง — session หลัก 2026-12-02); 26m — ไม่แก้ e2e/static เดิม (เพิ่ม AC-280 ใน `sfui-26-forms.unit.spec.ts` — ไฟล์ของรอบ 57) และแก้ได้เฉพาะบรรทัด import/การสร้าง schema ของ unit test ใน `src/**` (AC-282); 26k — `sfui-11-form-field.unit.spec.ts` (AC-26 (a)(e)),
  `sfui-13-form-guard.unit.spec.ts` (AC-35 → AC-271), `support/sfui-baseline.json` (ลบ `MISSING_ADDRESS_MESSAGE` เมื่อไม่มีใน `src/`),
  `sfui-8-floating-label.unit.spec.ts` (AC-22 test ที่ 3 อ่าน `common/components/input/index.tsx` โดยตรง → ตรวจ `common/components/**` + ไฟล์ฟอร์มกฎ 94 แทน — กฎ 106 "26k แก้ test static/unit ที่อ้าง `common/components/{input,checkbox}`"),
  `sfui-26-forms.unit.spec.ts` (describe ใหม่ท้ายไฟล์: guard อักขระ zero-width/BOM ดิบใน `src/**/*.test.{ts,tsx}` และ `e2e/**/*.ts` — งานที่ session หลักมอบ 2026-12-02 จาก review #751 N1); พบ spec อื่นที่ต้องแก้ → หยุดแจ้ง planner
  · หมายเหตุ session หลัก 2026-12-02: ทุก task 26b–26l ลดตัวนับ `expect(counted)` ของ AC-35 (กฎ 28–30) ใน `sfui-13-form-guard.unit.spec.ts` ตามช่องที่ย้ายจริงได้
  (พร้อม comment ว่าช่องไหน — ตัวที่ merge ทีหลัง sync ตัวเลขให้ตรง); 26b — ตัวนับ AC-35 (−7: login 2 + สมัคร 5) และไฟล์ src `account/templates/login-template.tsx`
  (`?view=register` + ลิงก์สลับมุมมองเป็น `Button asChild` + `Link` คู่ onClick เดิม — เปิดฟอร์มสมัครได้โดยไม่มี JS ให้ AC-264 (2) ทำงานได้)
- ☑ AC-270 (SFUI-26j, กฎ 105) unit `src/components/button.test.tsx` (เพิ่ม): `isLoading` → มี `[role="status"]` ที่ `aria-label="กำลังโหลด"` อยู่ก่อนข้อความ `กำลังดำเนินการ...` และปุ่ม `disabled`;
  static ใน `e2e/sfui-26-forms.unit.spec.ts`: ไม่มีไฟล์ใน `src/**` (ไม่ใช่ test/`ui/`) ที่มี `LoaderCircle` คู่กับ `animate-spin` หรือ import `common/icons/spinner`, ไม่มีข้อความ `"Loading"` ใน JSX นอก `ui/`;
  `src/components/ui/spinner.tsx` อยู่ใน `shadcn-ui.json` (AC-19); e2e เดิมที่อ้างปุ่ม loading (`core-4h`, `core-40`) ผ่าน
- ☑ AC-271 (SFUI-26k, กฎ 99, 104, 106) static (แทน AC-35 ใน `sfui-13-form-guard.unit.spec.ts`): (a) ไม่มี `src/modules/common/components/{input,checkbox}/`, `src/lib/util/submit-without-reset.ts`,
  `src/lib/hooks/use-submit-once.tsx` และไม่มีไฟล์ import path เหล่านี้; (b) ตรวจ**ทีละฟอร์ม**ตามแถวของตารางกฎ 94 (ไม่ใช่ทีละไฟล์ — แถว 26f = 3 ไฟล์ `addresses`/`shipping-address`/`billing_address` เป็นฟอร์มเดียว: ไฟล์ของฟอร์มนั้นรวมกันต้องมี):
      import `useActionForm` (ยกเว้น `profile-password` และ `group-join.tsx` ที่ใช้ `useForm` ตรง — กฎ 107a) และ `Controller` (ถ้อยคำแก้ตอนปิดรอบ 57 ตาม review #757 N2);
  (c) **เฉพาะไฟล์ในตารางกฎ 94** (ฟอร์มที่รอบ 57 ย้าย): ทุก JSX `<input`/`<select`/`<textarea`/`<Input`/`<InputGroupInput`/`<PasswordInput`/`<SelectTrigger`/`<Checkbox` อยู่ใน `render` ของ `Controller`
      หรือ `type="hidden"` — control แบบ shadcn นอกฟอร์ม (ช่องค้นหา `store-search-box`/`search-form`, ตัวกรอง `store-refinements`, Select จำนวนบน PDP/ในตะกร้า, `country-select`,
      `shipping-address-select`) ไม่ใช่ฟอร์มที่ส่งค่า ไม่มี error รายช่อง และอยู่นอกขอบเขต (Out of scope ของหัวข้อนี้ + Q3 รอบ 48) จึงไม่ตรวจ;
      guard tag native ทั่ว `src/modules/**`, `src/app/**` ของกฎ 26/AC-35 คงตามเดิม (allow-list ค่าคงที่เดิมของ test **ลบแถว `group-join.tsx`** — กฎ 106);
  (d) ไม่มีไฟล์ใน `src/modules/**` ที่ export component ซึ่ง render `Field` และรับ prop `label` (กฎ 104c); (e) static AC-37 ข้อ 3 (breakpoint) คงตรวจตามเดิม
- ☑ AC-272 (ทุก task รอบ 57) reviewer: `git diff origin/develop --stat -- apps/backend` ว่าง; `package.json`/lockfile เปลี่ยนเฉพาะใน 26a; ไฟล์ใน `src/components/ui/` เปลี่ยนเฉพาะ `spinner.tsx` ใหม่ใน 26j
  (`--dry-run --diff` ได้ "No changes." ทุกตัว — บันทึกใน PR); AC-5 (baseline testid/ข้อความไทย), AC-17 (390px), AC-19 ผ่าน; e2e storefront ทั้งชุดผ่านใน CI;
  PR 26b และ 26k แนบขนาด First Load JS ของ `/[countryCode]/account` และ `/[countryCode]/checkout` จาก `next build` ก่อน/หลัง
- AC-279 (SFUI-26l, กฎ 107) ☑ SFUI-26l — (1) unit ใหม่ `src/modules/group-buy/components/group-page/group-join.test.tsx` (render จริง ไม่ mock RHF/Select; mock `prepareGroupCart`/`joinGroupBuy`):
  `joinGroupBuy` คืน `{ error: "GB_UNITS_LIMIT_EXCEEDED" }` → `group-units-limit` = ข้อความของ code นั้น และ `group-join-error` = 0; `GB_SHIPPING_PROFILE_NOT_COVERED` → `group-shipping-option-error` = ข้อความของ code,
  `group-shipping-option` `aria-invalid="true"` + `aria-describedby` มี id ของ error, เลือกวิธีจัดส่งอื่น → error หาย; `GB_GROUP_FULL` → `group-join-error` ข้อความเดิม ไม่มีช่องใด `aria-invalid`;
  แก้ `group-selection-quantity` เป็น `0` → `group-selection-quantity-error` ไม่ว่างและ `joinGroupBuy` ไม่ถูกเรียก; dblclick `group-join-button` → `joinGroupBuy` 1 ครั้ง;
  (2) static (ใน `sfui-26-forms.unit.spec.ts`): `group-join.tsx` มี `<form` และ import `Controller`, `useForm`; ทุก control ในไฟล์อยู่ใน `render` ของ `Controller`; ยังเรียก `syncAffiliateBefore`/การ sync เดิมก่อน `joinGroupBuy` (spec 05 กฎ 31 static เดิมผ่าน);
  (3) e2e group buy เดิมผ่าน**โดยไม่แก้** (รันซ้ำทุกตัวก่อน push): `group-buy-join.spec.ts`, `group-buy-group-page.spec.ts`, `group-buy-ui-polish.spec.ts`, `group-buy-not-started.spec.ts`,
      `group-buy-home-campaigns.spec.ts`, `core-30-login-return.spec.ts`, `core-32-shipping-profile-filter.spec.ts`, `core-102-stale-jwt-401.spec.ts`, `core-103-login-return-to.spec.ts`,
      `sfui-5e-features.spec.ts`, `sfui-8-floating-label.spec.ts` (ขั้น group buy), `sfui-9e-font.spec.ts`, `sfui-12c-feature-forms.spec.ts`, `sfui-16-select.spec.ts` (ส่วน 16a), `sfui-18-thai-address.spec.ts`,
      `sfui-19-button-size.spec.ts`, `sfui-21e-action-errors.spec.ts`, `sfui-25a-manual-findings.spec.ts`, `sfui-21-consistency.unit.spec.ts` (ทุกไฟล์ที่ grep พบ testid `group-*` ของไฟล์นี้ ณ `97211f94`);
      แก้ได้เฉพาะ `sfui-13-form-guard.unit.spec.ts` แถว allow-list ของ `group-join.tsx` (ใน 26k ตาม AC-271)
      และ `group-buy-join.spec.ts` test "join ตอบ 409 GB_UNITS_LIMIT_EXCEEDED" ให้คาดข้อความเดิมที่ `group-units-limit` แทน `group-join-error` ตามกฎ 107c
      (session หลัก 2026-12-02 — เดิมขัดกับ AC-279 (1); test เดียวกันของ `GB_GROUP_FULL` ยังคาด `group-join-error`)
- AC-280 (SFUI-26m, กฎ 108b–c, 108e) ☑ SFUI-26m (จบขั้น 2) — static เพิ่มใน `e2e/sfui-26-forms.unit.spec.ts` — ไฟล์ใน `src/**` ที่ไม่ใช่ test (`*.test.*`):
  (1) ทุก value import ของ zod เป็น `import * as z from S` (ขั้น 2: หรือ named import จาก `"zod/mini"` ตามกฎ 108c) โดย S = `"zod"` เมื่อ task จบที่ขั้น 1 / `"zod/mini"` เมื่อจบที่ขั้น 2 —
      S เป็นค่าคงที่ใน test พร้อม comment ว่าจบขั้นไหน; ไม่มี `import { z } from`/`import z from` ของ specifier `zod*`, ไม่มี specifier `zod/v4`, `zod/v4/classic`, `zod/locales`, `zod/v4/locales/*`;
      ขั้น 2: ไม่มี specifier `"zod"` เลย (รวม `import type`); (2) ไม่มี `z.config(` และไม่มีการ import `locales` ของ zod; (3) regex ที่ AC-260 ใช้หาไฟล์ที่ import zod นับ specifier `zod` และ `zod/…` ทุกแบบ
      (ไฟล์ที่ import ยังอยู่ใน allow-list เดิมของ AC-260); (4) ตัว test ตรวจตัวเองด้วย fixture string: `import { z } from "zod"` ถูกจับว่าผิด และ `import * as z from S` ผ่าน (กัน regex ที่ไม่จับอะไร)
- ☑ AC-281 (SFUI-26m, กฎ 108a) ขนาด JS ต่อ route (gzip bytes จาก `route-js-size.mjs` บน `next build`) — ตารางใน `docs/evidence/storefront-forms-r57/SFUI-26m-tests.txt` และ PR:
  route ที่มีฟอร์ม R1 `/[countryCode]/account` (มุมมอง login/สมัคร — 26b), R2 `/[countryCode]/account/profile` (26c, 26e), R3 `/[countryCode]/account/addresses` (26d), R4 `/[countryCode]/checkout` (26f, 26g),
  R5 `/[countryCode]/cart` (26g), R6 `/[countryCode]/account/orders/details/[id]/return` (26h), R7 `/[countryCode]/affiliate/login` (26i), R8 `/[countryCode]/g/[token]` (26l); route ควบคุม C1 `/[countryCode]`, C2 `/[countryCode]/products/[handle]`
  (1) R1–R8: ค่าของ PR ≤ ค่าของ baseline `97211f94` (ก่อน SFUI-26a — build ใน worktree แยกด้วย script เดียวกัน) + 51,200 B;
  (2) R1–R3: ค่าของ PR < ค่าของ merge-base ของ PR (ลดจริง — ค่าอ้างอิงจาก PR ก่อนหน้าคนละวิธีวัด: R1 328 → 431 KB #746, R2 296.6 → 401.9 KB #745, R3 ~167 → ~276 KB #744);
  (3) C1, C2: `zod` = `false` ทั้ง baseline และ PR; (4) ตารางมีคอลัมน์ baseline / merge-base / PR / PR − baseline ต่อ route + ขั้นที่จบ (1 หรือ 2) + ผลตรวจ ≤ 5% ของกฎ 108a (ไม่นับ `<script noModule>` polyfill — session หลักยอมรับ 2026-12-02, reviewer #756 ต่าง 0.000% เมื่อตัด);
  reviewer รัน script กับ build ของ PR ซ้ำอย่างน้อย R1, R2 ได้ค่าต่างจากตาราง ≤ 1%; route ใดไม่ผ่าน (1) → builder หยุดแจ้ง planner พร้อมแยก bytes ของไฟล์ที่ `zod` = true กับไฟล์อื่น (ไม่เปลี่ยน dependency/config เอง)
- AC-282 (SFUI-26m, กฎ 108c–d, 108f) ☑ SFUI-26m — unit: (1) unit เดิมทั้งหมดของ storefront ผ่าน และ `git diff origin/develop -- 'apps/storefront/src/**/*.test.ts' 'apps/storefront/src/**/*.test.tsx'`
  ไม่มีบรรทัดที่เพิ่ม/ลบซึ่งมี `expect(` นอกจาก test ใหม่ของ (2) — schema ทุกตัว (`address`, `auth`, `profile`, `discount`, `return-request`, `affiliate`, `group-join`) ให้ข้อความ/key เดิม;
  (2) ใหม่ใน `src/lib/forms/form-data.test.ts`: schema ที่สร้างด้วย specifier S ของ AC-280 `object({ shipping_address: object({ first_name: <string บังคับข้อความ "กรุณากรอกชื่อ"> }) })`
      กับ `{ shipping_address: { first_name: "" } }` → `toFieldErrors(safeParse(...).error)` = `{ "shipping_address.first_name": "กรุณากรอกชื่อ" }` และ
      `zodResolver(schema)(values, undefined, { fields: {}, shouldUseNativeValidation: false })` คืน `errors.shipping_address.first_name.message` = `กรุณากรอกชื่อ` (ยืนยันว่า resolver 6.0.0 ใช้กับ schema แบบที่เลือกได้);
  (3) ขั้น 2: `src/lib/hooks/use-action-form.test.tsx` สร้าง schema จาก `zod/mini` (static: ไฟล์ไม่ import `"zod"`) และ assertion เดิมผ่านโดยไม่แก้
- ☑ AC-283 (SFUI-26m, กฎ 108f) (1) e2e storefront ทั้งชุดผ่านใน CI **โดยไม่แก้ไฟล์ e2e**: `git diff origin/develop --stat -- apps/storefront/e2e` มีเฉพาะ `sfui-26-forms.unit.spec.ts`;
  builder รันในเครื่องก่อน push (path เต็ม): `e2e/sfui-26b-auth-field-errors.spec.ts`, `e2e/sfui-26-account-field-errors.spec.ts`, `e2e/sfui-26f-checkout-field-errors.spec.ts`, `e2e/sfui-26g-discount-field-error.spec.ts`,
  `e2e/sfui-26-feature-field-errors.spec.ts`, `e2e/sfui-11b-field-errors.spec.ts`, `e2e/group-buy-join.spec.ts` (รวมขั้นปิด JS ของ AC-264 (2), AC-268 (1) — server action ใช้ schema ตัวเดียวกัน);
  (2) reviewer: `git diff origin/develop --stat` ไม่มี `apps/backend/**`, `apps/storefront/package.json`, `pnpm-lock.yaml`, `apps/storefront/next.config.js`, `apps/storefront/src/{modules,components,app}/**`

- AC-284 (SFUI-26n, กฎ 109a) ☑ SFUI-26n — unit เพิ่มใน `src/lib/hooks/use-action-form.test.tsx` (render จริง ไม่ mock RHF):
  (1) ไม่ส่ง `progressive` → `formProps.method === "post"` และ `"action" in formProps === false`; `renderToString` ของ component ทดสอบมี `method="post"` บน `<form>` และไม่มี `action=` และไม่มี `enctype=`;
  (2) `progressive: true` → `"method" in formProps === false`; mount ฟอร์ม progressive โดย spy `console.error` → ไม่มี call ที่มีข้อความ `encType or method`;
  (3) assertion เดิมของ AC-262 ผ่านโดยไม่แก้
- AC-285 (SFUI-26n, กฎ 109a–b, 109d) ☑ SFUI-26n — static ใหม่ `e2e/sfui-26n-form-method.unit.spec.ts` (TypeScript AST — ไม่ใช่ regex ของ tag): ทุก JSX element `form` ในไฟล์ `src/**/*.tsx` (ไม่ใช่ `*.test.*`, ไม่ใช่ `src/components/ui/**`) ต้องเข้าข้อใดข้อหนึ่ง:
  (i) มี spread attribute ที่ expression เป็น `formProps` หรือ property access ที่ลงท้าย `.formProps`; (ii) มี attribute `method` ค่า `"post"` (ไม่สนตัวพิมพ์);
  (iii) มี attribute `action` ที่ค่าเป็น identifier ซึ่งเป็น (α) binding ที่ import จาก `@lib/data/*` (ไฟล์ server action) หรือ (β) สมาชิกตัวที่ 2 ของ array destructuring จาก `useActionState(` ในไฟล์เดียวกัน (ฟังก์ชัน — React ตั้ง POST เอง); expression อื่นใน `action` (ตัวแปร string, call, member ฯลฯ) ไม่เข้า (iii); (iv) อยู่ใน allow-list GET ของกฎ 109d และมี `role="search"`;
  `action` ที่เป็น string/template literal โดยไม่มี `method="post"` และไม่อยู่ใน allow-list = ล้ม; จำนวน `form` ที่ตรวจ ≥ 15 (กันตรวจไม่เจออะไร);
  test ตรวจตัวเองด้วย fixture string: `<form noValidate onSubmit={f}>` ล้ม, ``<form action={`/x`}>`` นอก allow-list ล้ม, `<form {...login.formProps}>`, ``<form method="post" action={`/x`}>``, `<form action={serverAction}>` ที่ `import { serverAction } from "@lib/data/x"` ผ่าน, `const [s, formAction] = useActionState(a, null)` + `<form action={formAction}>` ผ่าน, ``const u = `/x`;`` + `<form action={u}>` ล้ม (GET-risk), `<form action={u}>` ที่ `u` ไม่ได้ประกาศตามข้อ (iii) ล้ม;
  และ `src/lib/hooks/use-action-form.ts` มีสตริง `method: "post"`
- AC-286 (SFUI-26n, กฎ 109c) ☑ SFUI-26n — e2e ใหม่ `e2e/sfui-26n-form-post-no-js.spec.ts` (context `javaScriptEnabled: false`, ไม่ login):
  Given `/th/affiliate/login` When กรอก `affiliate-login-email` (อีเมลสุ่มที่ไม่มีบัญชี) + `affiliate-login-password` (ค่าสุ่ม) แล้วกด `affiliate-login-submit`
  Then request แบบ document ที่เกิดเป็น `POST`, response status = 200, `new URL(page.url())` pathname = `/th/affiliate/login` และ `search` = `""`,
  `page.url()` ไม่มีสตริง `password`, `email` และไม่มีค่าที่กรอก (ทั้งแบบดิบและ `encodeURIComponent`), `affiliate-login-title` มองเห็น;
  When ฟอร์มสมัคร (`affiliate-register-name`, `affiliate-register-code`, `affiliate-register-email`, `affiliate-register-password` ค่าที่ผ่าน attribute ของช่อง — ไม่มี JS = validation native; `affiliate-register-code` = รหัสสงวนตัวแรกของ `RESERVED_CODES` ใน `apps/backend/src/api/affiliate/validators.ts` (test อ่านจากไฟล์), ชื่อ/อีเมล/รหัสผ่านสุ่ม → ไม่มี affiliate ถูกสร้างทั้งก่อนและหลัง 26o; **ยอมรับ** auth identity `emailpass` ที่ค้างหลังสมัครด้วยรหัสสงวน — พฤติกรรมของ flow สมัครเดิม ไม่ assert/ไม่ลบ (review #752/#755, ปิดรอบ 57)) กด `affiliate-register-submit` → ตรวจชุดเดียวกัน (+ ไม่มี `code`/`name` ใน URL);
  ข้อความของ `expect(x, msg)`/title ของ step ไม่มีค่าที่กรอก (กฎ 30d4 spec 07); status ≠ 200 หรือหน้าไม่ใช่หน้าเดิม → builder หยุดแจ้ง planner (ผลของกฎ 109c มาจากการอ่าน source)
  · ไม่ assert ว่าหน้าว่างหรือมีข้อความ error (ก่อน 26o = หน้าเดิมว่าง, หลัง 26o = error ของ server action ตามกฎ 110) — ทุก assertion ของ AC นี้ต้องผ่านทั้งก่อนและหลัง 26o (26o ไม่แก้ไฟล์นี้);
  (3) regression guard ของกฎ 109c (ไม่ขึ้นกับว่าฟอร์มใด progressive): `request.post` แบบ `form` (urlencoded, ไม่มี header `Next-Action`, field `email`/`password` ค่าสุ่ม) ไป `/th/affiliate/login` และไป `/th/account/profile` ด้วย cookie ของลูกค้าที่ login (helper เดิมของ e2e) → status 200, HTML มี `data-testid="affiliate-login-page"` / testid ของ wrapper หน้าโปรไฟล์ที่มีอยู่แล้ว (`profile-page-wrapper`) และ**ทุก** `<form` ใน HTML ของหน้าโปรไฟล์ (ยกเว้น `role="search"` ตามกฎ 109d; ≥ 3 ตัว — ชื่อ เบอร์ ที่อยู่ใบเสร็จ) มี `method="post"` (session หลัก 2026-12-02: แทนการตรวจฟอร์มเปลี่ยนรหัสผ่าน เพราะ `<ProfilePassword>` ถูก comment ออกจากหน้า profile ตั้งแต่ starter (CORE-1) — `profile-password` คุมด้วย static AC-285); **AC นี้คือ regression guard ตอน bump Next** — ล้มหลัง bump = ทบทวนกฎ 109 ก่อน merge bump (ไม่แก้ test ให้ผ่าน)
- ☑ AC-287 (SFUI-26n — reviewer #754 ผ่าน) reviewer: `git diff origin/develop --stat -- apps/storefront/e2e` มีเฉพาะไฟล์ใหม่สองไฟล์ของ AC-285/286; ไม่มี `apps/backend/**`, `package.json`, lockfile, `src/components/ui/**`;
  DOM/หน้าตาของฟอร์มไม่เปลี่ยนนอกจาก attribute `method` (e2e เดิมผ่านโดยไม่แก้ — builder รันในเครื่อง: `e2e/affiliate-portal.spec.ts`, `e2e/sfui-26-feature-field-errors.spec.ts`,
  `e2e/sfui-26-account-field-errors.spec.ts`, `e2e/sfui-12a-account-forms.spec.ts`, `e2e/group-buy-join.spec.ts`, `e2e/sfui-26g-discount-field-error.spec.ts` + ทุก spec ที่ grep พบ testid ของฟอร์มที่แตะ)
- AC-288 (SFUI-26o, กฎ 110b) ☑ SFUI-26o — unit เพิ่มใน `src/lib/data/affiliate-portal-field-errors.test.ts` (mock `medusaFetch`/`login`/cookies):
  (1) `affiliateLogin` อีเมลรูปแบบผิด → `{ fieldErrors: { email }, values: { email: <ค่าที่ส่ง> } }`; Medusa ตอบ 401 → `{ error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง", values: { email } }`;
  (2) `affiliateRegister` รหัสสงวน → `{ fieldErrors: { code: AFFILIATE_RESERVED_CODE_MESSAGE }, values: { name, code, email } }`; ชื่อ `"  "` → `fieldErrors.name` + `values`; อีเมลมีบัญชี → `error` ข้อความเดิม + `values`;
  (3) ทุกกิ่งของ (1)(2): `JSON.stringify(state)` ไม่มีค่ารหัสผ่านที่ส่ง และไม่มี key `password`; สำเร็จ → `redirect` ไป `/<cc>/affiliate` (เดิม)
- AC-289 (SFUI-26o, กฎ 110a, 110c–d) ☑ SFUI-26o — e2e ใหม่ `e2e/sfui-26o-affiliate-no-js.spec.ts` (context `javaScriptEnabled: false`; affiliate ทดสอบสร้างด้วย helper เดิมของ e2e affiliate):
  (1) login ถูกต้อง → URL pathname = `/th/affiliate` และหน้า portal แสดง (testid เดิมของ portal); (2) รหัสผ่านผิด → `affiliate-login-error` = `อีเมลหรือรหัสผ่านไม่ถูกต้อง`,
  `affiliate-login-email` มีค่าที่กรอก, `affiliate-login-password` ว่าง, `affiliate-register-error` และ `affiliate-register-*-error` = 0 (กฎ 110d);
  (3) สมัครด้วยรหัสสงวน → `affiliate-register-code-error` = `AFFILIATE_RESERVED_CODE_MESSAGE`, `affiliate-register-code` `aria-invalid="true"`, ชื่อ/รหัส/อีเมลมีค่าที่กรอก, รหัสผ่านว่าง, `affiliate-register-error` = 0;
  (4) สมัครด้วย `affiliate-register-name` = `"  "` (ผ่าน `required` native) → `affiliate-register-name-error` = `กรุณากรอก<label>` (คำนวณจาก `fieldErrorMessage` + label ใน DOM);
  (5) ทุกขั้น: `<form>` ใน HTML ไม่มี `novalidate`, `page.url()` ไม่มีค่าที่กรอก, ไม่มี response 5xx; ข้อความของ `expect(x, msg)`/title ของ step ไม่มีค่าที่กรอก (กฎ 30d4 spec 07)
- ☑ AC-290 (SFUI-26o — reviewer #755 ผ่าน) reviewer: `git diff origin/develop --stat -- apps/storefront/e2e` มีเฉพาะไฟล์ใหม่ของ AC-289; ไม่มี `apps/backend/**`, `package.json`, lockfile, `src/components/ui/**`, `src/lib/hooks/use-action-form.ts`;
  e2e เดิมผ่านโดยไม่แก้ (builder รันในเครื่อง path เต็ม): `e2e/affiliate-portal.spec.ts` (+ `affiliate-portal*.spec.ts` ทุกไฟล์), `e2e/sfui-26-feature-field-errors.spec.ts`, `e2e/sfui-26n-form-post-no-js.spec.ts` (ถ้า 26n merge แล้ว),
  `e2e/sfui-12c-feature-forms.spec.ts`, `e2e/sfui-11b-field-errors.spec.ts` + ทุก spec ที่ grep พบ testid `affiliate-login-*`/`affiliate-register-*`
### Non-functional
- concurrency: กันกดซ้ำตามกฎ 100d (dblclick = 1 action) — ไม่เพิ่มกลไก backend; server action ตรวจ schema ก่อนเรียก Medusa (ไม่มี request ที่รู้ว่าจะล้ม)
- ขนาด bundle: บันทึกก่อน/หลัง (AC-272); ผลจริงหลัง 26b–26d โต ~+105 KB gzip ต่อหน้า (เกิน 50 KB — แจ้ง planner แล้ว, review #746 ให้ปิดก่อนจบรอบ 57) → SFUI-26m (กฎ 108): ทุก route ที่มีฟอร์ม ≤ baseline `97211f94` + 50 KB gzip (AC-281 — ADR-043 ภาคผนวก ก accepted owner 2026-12-02, Q-R57-6 = ง)
- observability: none (ไม่ log ค่าในฟอร์ม — ข้อมูลลูกค้า)
- ความเป็นส่วนตัว (26n): ค่าในฟอร์มไม่อยู่ใน URL ไม่ว่ามี JS หรือไม่ (กฎ 109) — ฟอร์ม GET มีเฉพาะช่องค้นหา (กฎ 109d)

### Test plan
| ชนิด | AC |
|---|---|
| static (`test:e2e:unit`) | AC-260, AC-270 (static), AC-271, AC-279 (2), AC-280 (+ AC-5, AC-19, AC-37 static เดิม) |
| unit (Vitest + jsdom) | AC-261, AC-262, AC-265 (action), AC-266 (3), AC-270 (button), AC-279 (1), AC-282 |
| e2e (Playwright) | AC-263 (ชุดเดิม), AC-264, AC-265, AC-266, AC-267, AC-268, AC-279 (3), AC-283 (1) (ชุดเดิมไม่แก้) |
| reviewer | AC-269, AC-272, AC-281 (`route-js-size.mjs` — builder บันทึก, reviewer รันซ้ำ R1/R2), AC-283 (2) |
qa (ทุก task ที่มี UI): ฟอร์มของ task ที่ 1280/390 — error ใต้ช่องจาก client และจาก server (ช่องว่างล้วน), ระดับฟอร์มยังขึ้นกรณีไม่ผูกช่อง, ค่าคงหลัง error; ≤ 5 รูป `docs/evidence/storefront-forms-r57/<task>/`;
builder รัน e2e **ทุก** spec ที่อ้างหน้าที่แตะ (grep path/testid ใน `apps/storefront/e2e/`) ก่อน push
SFUI-26n: unit AC-284 · static AC-285 · e2e AC-286 · reviewer AC-287 · qa สั้น: ปิด JS ส่งฟอร์ม login/สมัคร affiliate → URL ไม่มีค่า + ปิด JS เปิด `/th/account/profile` (login แล้ว) ตรวจว่าทุก `<form>` ในหน้า profile (ชื่อ เบอร์ ที่อยู่ใบเสร็จ) ใน HTML มี `method="post"` — ฟอร์มเปลี่ยนรหัสผ่านไม่ render ในหน้า (session หลัก 2026-12-02) (≤ 2 รูป `docs/evidence/storefront-forms-r57/SFUI-26n/`)
SFUI-26o: unit AC-288 · e2e AC-289 · reviewer AC-290 · qa: ปิด JS login ผิด/สมัครรหัสสงวน ที่ 1280/390 — error ตำแหน่งเดิม ค่าคงอยู่ รหัสผ่านว่าง (≤ 3 รูป `docs/evidence/storefront-forms-r57/SFUI-26o/`)

### Tasks (รอบ 57)
เจ้าของไฟล์: task เดียวต่อไฟล์ ยกเว้นไฟล์ร่วม (ตัวที่ merge ทีหลัง sync `origin/develop`): `src/lib/data/customer.ts` (26b → 26c → 26d; 26e ไม่แตะ — ใช้ action ของ 26d),
`src/lib/util/field-validation.ts` (26a เท่านั้น), `e2e/sfui-26-forms.unit.spec.ts` (26a สร้าง → 26j, 26l, 26m เพิ่ม), `src/lib/forms/**` (task ฟอร์มสร้าง → 26m แก้ทุกไฟล์หลัง 26e/26f), `sfui-13-form-guard.unit.spec.ts` (26k เท่านั้น),
`lib/data/cart.ts` (26f ↔ 26g + PAY-29/PAY-30 ของรอบ 56) ·
LOC ไม่นับไฟล์ที่ CLI สร้าง, lockfile และ `shadcn-ui.json` · ทุก task: e2e ของรอบ 48–50 ผ่านโดยไม่แก้ (AC-263) ยกเว้น AC-269

| Task | งาน — ไฟล์ที่เป็นเจ้าของ | AC | Depends | ∥ | UI/qa | LOC |
|---|---|---|---|---|---|---|
| SFUI-26a | ☑ — ฐาน (กฎ 95–98, 100, 104): `package.json` + lockfile (3 ตัว), ใหม่ `src/lib/forms/form-data.{ts,test.ts}` (`formDataToObject`, `toFieldErrors`, `toRhfErrors`), `src/lib/util/field-validation.ts` (export helper ข้อความ), ใหม่ `src/lib/hooks/use-action-form.{ts,test.tsx}`, ใหม่ `common/components/{required-mark,password-input}/index.tsx`, ใหม่ `e2e/sfui-26-forms.unit.spec.ts` (AC-260), ผ่อน guard ตาม AC-269 (26a) ใน `sfui-15-select.unit.spec.ts` + `sfui-13-form-guard.unit.spec.ts` (session หลัก 2026-12-02) — ไม่แตะหน้า | AC-260–AC-262, AC-269, AC-272 | PR เอกสารรอบ 57 (ADR-043 accepted) | — | — | ~350 |
| SFUI-26b | ☑ (PR ของ SFUI-26b) — login + สมัคร: `account/components/{login,register}/index.tsx`, `account/templates/login-template.tsx` (`?view=register` — session หลัก 2026-12-02), ใหม่ `src/lib/forms/auth.ts`, `lib/data/customer.ts` (`login`/`signup` ตรวจ schema + `fieldErrors`); e2e ใหม่ AC-264 | AC-263, AC-264, AC-272 | SFUI-26a + รอบ 56: **CORE-99** (#708 — แก้ `modules/account/components/{login,register}`) | ∥ 26c, 26d, 26g, 26h, 26i, 26j | ✓ | ~350 |
| SFUI-26c | ☑ (PR ของ SFUI-26c) — profile: `account/components/{profile-name,profile-phone,profile-password}/index.tsx`, ใหม่ `src/lib/forms/profile.ts`, `lib/data/customer.ts` (ใหม่ `updateCustomerName`/`updateCustomerPhone` — ย้าย logic จาก component), unit ส่วน name ของ AC-265 | AC-263, AC-265 | SFUI-26a (+ sync 26b ถ้า merge ก่อน — `customer.ts`) | ∥ | ✓ | ~300 |
| SFUI-26d | ☑ (PR ของ SFUI-26d) — ที่อยู่ในบัญชี: `account/components/address-card/{add-address,edit-address-modal}.tsx` (+ spinner ของไฟล์นี้ตามกฎ 105), ใหม่ `src/lib/forms/address.ts` (schema ที่อยู่ + prefix สำหรับ checkout), `lib/data/customer.ts` (`addCustomerAddress`/`updateCustomerAddress` → `fieldErrors`), `lib/util/address-required.ts` (ถ้ามีผู้ใช้เหลือ), unit ส่วนที่อยู่ของ AC-265, e2e AC-265 (ส่วน 26d) + แก้ตาม AC-269 | AC-263, AC-265, AC-269 | SFUI-26a | ∥ | ✓ | ~400 |
| SFUI-26e | ☑ (PR ของ SFUI-26e) — ที่อยู่ใบเสร็จในโปรไฟล์: `account/components/profile-billing-address/index.tsx`; e2e AC-265 (ส่วน 26e) | AC-263, AC-265 | SFUI-26d | ∥ 26f | ✓ | ~200 |
| SFUI-26f | ☑ (PR ของ SFUI-26f) — checkout ที่อยู่ทั้งฟอร์ม: `checkout/components/{addresses,shipping-address,billing_address}/index.tsx` (+ spinner ของ `addresses`), `lib/data/cart.ts` (`setAddresses` → `{ error, fieldErrors }`, ลบ `keepFormValues`), `same_as_billing` ตามกฎ 103; unit + e2e AC-266 + แก้ตาม AC-269 | AC-263, AC-266, AC-269 | SFUI-26d (`lib/forms/address.ts`) + รอบ 56: **PAY-29, PAY-30** (`lib/data/cart.ts` — `setAddresses`/action แก้ตะกร้า), **CORE-106** (ค่าจัดส่งในขั้นที่อยู่/สรุป), **CORE-107** (สรุปข้อมูลติดต่อของ checkout — ถ้าแตะ `addresses`) | ∥ 26e | ✓ | ~500 (เพดาน ~600 — เกินหยุดแจ้ง planner) · คงเป็น task เดียว: ถ้าแยก shipping กับ billing ระหว่างรอบ server จะคืน `fieldErrors` ของ `billing_address.*` ที่ UI เดิมยังแสดงใต้ช่องไม่ได้ (ขัดกฎ 102a) |
| SFUI-26g | ☑ (PR ของ SFUI-26g) — โค้ดส่วนลด: `checkout/components/discount-code/index.tsx` (กฎ 102d), ใหม่ `src/lib/forms/discount.ts`, ไม่แก้ `lib/data/cart.ts` (`applyPromotions` คืน error เดิม — map เป็น `fieldErrors.code` ฝั่ง client ใน `addPromotionCode`); e2e AC-267 | AC-263, AC-267 | SFUI-26a + รอบ 56: **PAY-29, PAY-30** (`lib/data/cart.ts`), **CORE-106** (cart totals ข้าง `discount-code`) (+ sync 26f — `cart.ts`) | ∥ | ✓ | ~150 |
| SFUI-26h | ☑ (PR ของ SFUI-26h) — คืนสินค้า: `returns/components/return-request-form/index.tsx` (Select ใน `Controller` — กฎ 40b), ใหม่ `src/lib/forms/return-request.ts`, `lib/data/returns.ts` (`requestReturn` ใช้ schema เดียวกัน); e2e AC-268 (1) | AC-263, AC-268 | SFUI-26a | ∥ | ✓ | ~250 |
| SFUI-26i | ☑ (#743, train R57-b #747) — affiliate: `affiliate/components/auth-forms/index.tsx`, ใหม่ `src/lib/forms/affiliate.ts`, `lib/data/affiliate-portal.ts` (`fieldErrors` + รหัสสงวน → `code`); e2e AC-268 (2) + แก้ตาม AC-269 | AC-263, AC-268, AC-269 | SFUI-26a | ∥ | ✓ | ~250 |
| SFUI-26j | ☑ (PR ของ SFUI-26j; evidence `docs/evidence/storefront-forms-r57/SFUI-26j/REPORT.md` — PR body เดิมชี้ `storefront-forms/` ผิด, review #736) — spinner (กฎ 105): `pnpm dlx shadcn@4.23.1 add spinner`, `shadcn-ui.json`, `src/components/button.tsx` + test, ผู้ใช้ `LoaderCircle animate-spin`/`common/icons/spinner` ที่ไม่ใช่ไฟล์ของ 26d/26f (`cart/components/item`, `common/components/delete-button`, `checkout/components/shipping`, `account/components/account-nav`), ลบ `common/icons/spinner.tsx` เมื่อไม่มีผู้ใช้; static AC-270 | AC-270, AC-272 | PR เอกสารรอบ 57 + รอบ 56: **CORE-105** (`cart/components/item` — Select จำนวน/spinner), **CORE-106** (`checkout/components/shipping`), **PAY-30** (action แก้ตะกร้า — `delete-button`/`item`/`shipping`), **CORE-112** (`checkout/components/payment`) · CORE-108 (pagination/vouchers), CORE-109 (flash-card) ไม่มี spinner ณ `97211f94` — ถ้า PR ของสองตัวนี้เพิ่ม `LoaderCircle animate-spin` 26j sync แล้วแทนด้วย (static AC-270 จับ) | ∥ ทุกตัว | ✓ | ~150 |
| SFUI-26l | ☑ (#741, train R57-c #748 — ติ๊กตอนปิดรอบ 57) — ชุดช่องเข้าร่วมกลุ่ม (กฎ 107, owner Q-R57-5): `group-buy/components/group-page/group-join.tsx` (→ `<form>` + `useForm` + `Controller`), ใหม่ `src/lib/forms/group-join.ts`, unit ใหม่ `group-join.test.tsx`, static AC-279 (2) ใน `sfui-26-forms.unit.spec.ts`; ไม่แก้ `lib/data/group-join.ts`/`lib/util/group-join-error.ts` (ใช้ map เดิม) | AC-263, AC-279 | SFUI-26a (+ sync GB-34 ของรอบ 56 ถ้าแตะ `group-join.tsx`) | ∥ 26b–26j | ✓ | ~300 |
| SFUI-26m | ☑ (#756, train R57-e #758 — จบขั้น 2 `zod/mini`) — ลด JS ของฟอร์ม (กฎ 108, ADR-043 ภาคผนวก ก accepted — Q-R57-6 = ง): ใหม่ `apps/storefront/scripts/route-js-size.mjs` (กฎ 108a); `src/lib/forms/**` ทุกไฟล์ (ขั้น 1 import แบบ namespace; ขั้น 2 เมื่อขั้น 1 ไม่ถึงเกณฑ์: `zod/mini`), type zod ใน `src/lib/hooks/use-action-form.ts` (ขั้น 2); unit ใหม่ใน `src/lib/forms/form-data.test.ts` (+ บรรทัด import ของ unit test ใน `src/lib/**`); static AC-280 + regex AC-260 ใน `e2e/sfui-26-forms.unit.spec.ts`; ตารางขนาดใน `docs/evidence/storefront-forms-r57/SFUI-26m-tests.txt` | AC-280–AC-283 | **SFUI-26e + SFUI-26f** merge เข้า `develop` แล้ว (ยังเปิด PR อยู่ ณ วันเขียน — 26f เพิ่ม/ซ้อน schema ที่อยู่ของ checkout ใน `lib/forms/**` และฟอร์ม checkout = R4; 26e ใช้ schema ที่อยู่ใน R2) + PR เอกสาร #750 (Q-R57-6 ตอบแล้ว 2026-12-02 = ง) | ∥ 26k (ไฟล์ไม่ชน: 26m ไม่แตะ `common/components/{input,checkbox}`, `use-submit-once`, `submit-without-reset`, `address-required.ts`, `sfui-13-form-guard.unit.spec.ts`, `src/modules/**`, `CLAUDE.md`; 26k ไม่แตะ `lib/forms/**`; `sfui-26-forms.unit.spec.ts` ทั้งคู่แตะ — 26k เพิ่ม describe guard zero-width/BOM ดิบท้ายไฟล์ตามที่ session หลักมอบ (AC-269 26k) ตัวหลัง sync เก็บทั้งสองฝั่ง — แก้ถ้อยคำตอนปิดรอบ 57 ตาม review #757 N4) — ต้อง merge ก่อนปิดรอบ 57 (review #746); ถ้า 26m merge ก่อน 26k และจบขั้น 2 บรรทัด Stack ของ 26k ใน `CLAUDE.md` เขียน "zod (`zod/mini`)" | — (ไม่เปลี่ยน UI — e2e AC-283) | ~80 (จบขั้น 1) / ~350 (ขั้น 2) |
| SFUI-26k | ☑ (#757, train R57-e #758; บรรทัด `CLAUDE.md` ทำใน PR ปิดรอบ 57 — owner อนุมัติ 2026-12-02) — ปิดงาน (กฎ 104c, 106): ลบ `common/components/{input,checkbox}/` (+ test), `lib/util/submit-without-reset.ts`, `lib/hooks/use-submit-once.tsx`, `lib/util/address-required.ts` ส่วน `MISSING_ADDRESS_MESSAGE` ถ้าไม่มีผู้ใช้; แก้ static ตาม AC-269 (26k) + AC-271 (ลบแถว allow-list `group-join.tsx`; ส่วนผ่อน AC-35 กฎ 28 ให้ไฟล์ฟอร์มกฎ 94 import `ui/input` ทำแล้วใน 26a — session หลัก 2026-12-02 — 26k ปิด guard ฉบับสุดท้าย); ติ๊ก AC/Status; `CLAUDE.md` หัวข้อ Stack เพิ่ม "ฟอร์ม storefront: react-hook-form + zod ตามคู่มือ shadcn (ADR-043)" (owner อนุมัติใน review) | AC-269, AC-271, AC-272 | SFUI-26b..26j และ **SFUI-26l** ทั้งหมด | — | — | ~250 |
| SFUI-26n | ☑ (PR ของ SFUI-26n) — ฟอร์มที่ต้องมี JS ส่ง POST ไม่ให้ค่าลง URL (กฎ 109 — qa #743): `src/lib/hooks/use-action-form.ts` (`method: "post"` เมื่อไม่ progressive) + test AC-284; `method="post"` บน `account/components/profile-password/index.tsx`, `group-buy/components/group-page/group-join.tsx` (+ `account/components/profile-billing-address/index.tsx` ถ้า 26e ยังไม่ merge); ใหม่ `e2e/sfui-26n-form-method.unit.spec.ts` (AC-285), `e2e/sfui-26n-form-post-no-js.spec.ts` (AC-286) | AC-284–AC-287 | ไม่มี · ไฟล์ร่วม (ตัวที่ merge ทีหลัง sync เก็บทั้งสองฝั่ง): `use-action-form.{ts,test.tsx}` ↔ 26m (ขั้น 2 เปลี่ยน import type ของ zod), `profile-billing-address` ↔ 26e (หลัง 26e ใช้ `formProps` — ไม่ต้องมี `method` บน tag) | ∥ 26e, 26f, 26k, 26m — ต้อง merge ก่อนปิดรอบ 57 / release ถัดไป (ข้อมูลส่วนตัวลง URL) | ✓ (qa สั้น ปิด JS) | ~150 (รวม test) |
| SFUI-26o | ☑ (PR ของ SFUI-26o) — login/สมัคร affiliate ส่งได้แบบไม่มี JS (กฎ 110, owner Q-R57-7 = ข, ADR-043 ภาคผนวก ข): `affiliate/components/auth-forms/index.tsx` (`progressive: true` + `defaultValues` จาก `state.values`), `lib/data/affiliate-portal.ts` (`values` ใน state ไม่มีรหัสผ่าน, type `AffiliateAuthState`); unit AC-288 ใน `affiliate-portal-field-errors.test.ts`; e2e ใหม่ `e2e/sfui-26o-affiliate-no-js.spec.ts` | AC-263, AC-288–AC-290 | ไม่มี — แยกจาก 26n (ไม่รวม task): 26n = แก้ความเป็นส่วนตัวของทุกฟอร์ม (เล็ก ควร merge เร็ว) ส่วน 26o = เพิ่มความสามารถ (คนละเรื่อง review), รวมกัน~400 LOC ชนเพดาน และไฟล์ไม่ชนกัน (26n ไม่แตะ `auth-forms`/`affiliate-portal.ts`; 26o ไม่แตะ `use-action-form.ts` — `progressive` มีอยู่แล้ว; AC-286 ของ 26n ผ่านทั้งก่อน/หลัง 26o) | ∥ 26n, 26e, 26f, 26k, 26m — ต้อง merge ก่อนปิดรอบ 57 | ✓ | ~250 |

ลำดับ: 26a → (26b ∥ 26c ∥ 26d ∥ 26g ∥ 26h ∥ 26i ∥ 26j ∥ 26l) → 26e/26f (หลัง 26d) → 26k ∥ 26m (26m หลัง 26e + 26f merge — Q-R57-6 ตอบแล้ว = ง; ทั้งคู่ต้อง merge ก่อนปิดรอบ 57 — ตัวที่ merge ทีหลังเปลี่ยน Status ของหัวข้อเป็น done) · merge จริงทีละตัว (sync `origin/develop` + CI เขียวก่อนแต่ละตัว)
- stack ได้ (owner Q-R57-4 — session หลักตัดสินตามแนวทางเดิม): 26a แตกจาก branch เอกสาร, task กลางแตกจาก 26a, 26e/26f จาก 26d, 26k จาก branch ที่รวมทุกตัว
- รอบ 57 เริ่มหลังรอบ 56 กลุ่มชำระเงิน (PAY-29, PAY-30, PAY-31, CORE-112, CORE-113): Depends รอบ 56 ระบุ id ต่อ task ในตาราง (26b, 26f, 26g, 26j) · ไล่ไฟล์ของ task รอบ 56 (spec 01/03/04/06) เทียบแล้ว ไฟล์ที่ชนจริง:
  `account/components/{login,register}` 26b ↔ CORE-99 · `lib/data/cart.ts` 26f/26g ↔ PAY-29/PAY-30 · `checkout/components/addresses` 26f ↔ CORE-107 · `cart/components/item` 26j ↔ CORE-105 ·
  `e2e/support/sfui-baseline.json` 26k (AC-269) ↔ FS-44 (ถ้าแตะ — ตัวหลัง sync) · CORE-99 "ไฟล์ที่ static พบ" อาจเพิ่มไฟล์ — ตัวที่ merge ทีหลัง sync;
  Depends อื่นใน 26f/26g/26j (CORE-106, PAY-30 ของ action แก้ตะกร้า, CORE-112) เป็นลำดับตามพฤติกรรม/การ์ดสรุปที่อยู่ติดกัน ไม่ใช่ไฟล์ชน · GB-34 แก้แค่หน้า order details ไม่แตะ `group-join.tsx`
  · task อื่นของรอบ 57 (26a, 26c, 26d, 26e, 26h, 26i, 26l, AF-29..31) ไม่ชนไฟล์กับรอบ 56
- ระหว่างรอบหน้าตาไม่ผสม (กฎ 99 DOM เท่าเดิม) → ไม่ต้องพัก release
- ถ้า `pnpm dlx shadcn@4.23.1 add spinner` ต้องการ dependency ใหม่หรือแก้ไฟล์อื่นใน `ui/` → หยุดแจ้ง planner; `pnpm install` ใน CI ล้มเพราะ `minimumReleaseAge` → ตรวจ `npm view <pkg>@<ver> time` (เวอร์ชันนี้อยู่ใน lockfile ของ admin แล้ว)
- SFUI-26n อิสระ (ไม่มี Depends) แตกจาก `develop` ได้ทันที ∥ ทุกตัวที่เหลือ; ถ้า 26e หรือ 26f merge ก่อน — static AC-285 ตรวจฟอร์มของตัวนั้นด้วย (spread `formProps`/`action` ผ่านเอง)
- SFUI-26o อิสระ (ไม่มี Depends) ∥ 26n — ตัวที่ merge ทีหลัง sync `origin/develop` แล้วรัน `e2e/sfui-26n-form-post-no-js.spec.ts` + `e2e/sfui-26o-affiliate-no-js.spec.ts` ก่อน push

### Open questions (รอบ 57)
ไม่มีคำถามค้าง — คำตัดสิน owner 2026-12-02:
- ~~Q-R57-6~~ = **ง** — SFUI-26m ทำขั้น 1 (`import * as z from "zod"`) ก่อนแล้ววัด ไม่ถึงเกณฑ์จึงทำขั้น 2 (`zod/mini`) ใน task เดียวกัน (กฎ 108b–c);
  **รับเกณฑ์ AC-281** (ทุก route ที่มีฟอร์ม ≤ baseline `97211f94` + 50 KB gzip) → ADR-043 ภาคผนวก ก accepted
- ~~Q-R57-1~~ = รับ ADR-043 D1–D6 (ก ทุกข้อ) → accepted
- ~~Q-R57-2~~ = ก `Controller` + `Field` ตามคู่มือปัจจุบัน (ไม่ add `form.tsx`)
- ~~Q-R57-3~~ = คงกล่อง `register-email-exists` + ผูกช่องอีเมล `aria-invalid`/`aria-describedby` (กฎ 102c)
- ~~Q-R57-4~~ = stack ได้ (session หลักตัดสินตามแนวทางเดิมของโปรเจกต์)
- ~~Q-R57-5~~ = **ย้าย `group-join` ด้วยให้ครบทุกจุด** (ข้อเสนอเดิมของ planner คือไม่ย้าย) → กฎ 107, AC-279, SFUI-26l
- ~~Q-R57-7~~ = **ข ทำ login/สมัคร affiliate เป็น progressive** (owner 2026-12-02; planner เสนอ ก) → กฎ 110, AC-288–AC-290, SFUI-26o, ADR-043 ภาคผนวก ข (กฎ 109 ยังทำตามเดิมสำหรับฟอร์มอื่นที่ต้องมี JS)

## Follow-up รอบ 58 — focus ใต้ header และที่อยู่ใบเสร็จใน checkout (2026-12-07 — owner สั่ง)
Status: accepted (owner 2026-12-07 สั่งแก้) · ที่มา: qa #743 (`docs/evidence/storefront-forms-r57/SFUI-26i/REPORT.md`), review #751 N2 — ยังจริงบน v0.7.0 ·
ต่อจากกฎ 110; AC-294–295 (AC-291–292 = spec 06, AC-293 = spec 01)
Goal (owner's words): ช่องที่ผิดที่ถูก focus ต้องเห็น label (ไม่โดน header บัง); เลิกติ๊ก `same_as_billing` แล้วช่อง billing แสดง `cart.billing_address`
Out of scope: notice `session_expired` ถูก header บัง (backlog รอบ 56); backlog รอบ 57 ข้ออื่น (รวม N3/N4, Q-R57-C1..C3)

### สาเหตุ (path ใต้ `apps/storefront/src/`)
- focus: `lib/hooks/use-action-form.ts` ให้ RHF เรียก `focus()` ซึ่ง browser นับช่องใต้ header sticky (`modules/layout/templates/nav/index.tsx:16-17`, สูง 64px)
  ว่า "เห็นแล้ว" จึงไม่เลื่อน และไม่มี `scroll-margin`/`scroll-padding` ใน `src/`
- billing: `modules/checkout/components/addresses/index.tsx:50-63` ตั้ง `billing_address` จาก cart ครั้งเดียวตอน mount (`defaultValues`);
  `Addresses` ไม่ unmount เมื่อเปลี่ยนขั้น และการ sync จาก cart (`shipping-address/index.tsx:105-116`) ครอบเฉพาะ `shipping_address`/อีเมล

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| focus ช่องที่ผิด | `useActionForm` ของเรา (react-hook-form) | ขยาย — CSS `scroll-margin-top` (ไม่เขียน scroll เอง) |
| ค่าที่อยู่ใบเสร็จ | `cart.billing_address` + `addressValues` | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules (ต่อจากกฎ 110)
111. (SFUI-27) ทุกฟอร์มที่ใช้ `useActionForm`: หลัง submit ไม่ผ่าน (error จาก client หรือ server) label ของช่องที่ได้ focus อยู่ใต้ขอบล่างของ header sticky ทั้งก้อน
     - ทำที่จุดเดียว: `formProps` ใส่ attribute `data-action-form` และ `src/styles/globals.css` ตั้ง `scroll-margin-top` (≥ ความสูง header + label + ระยะห่าง, ~7rem)
       ให้ control ที่ focus ได้ภายใน (`input`, `textarea`, `select`, `[role=checkbox]`, `[role=radio]`, `[role=combobox]`); ไม่ใช้ selector `[aria-invalid]`
       (RHF focus ก่อน re-render ได้) และไม่แก้ `src/components/ui/*`
     - ถ้า browser ของ e2e ไม่ใช้ `scroll-margin` กับ `focus()` ให้ builder รายงานก่อนเปลี่ยนวิธี
     - layout/ระยะที่เห็นไม่เปลี่ยน
112. (SFUI-28) ฟอร์มที่อยู่ของ checkout: เมื่อค่า `billing_address` ที่บันทึกใน cart เปลี่ยน → ค่า `billing_address.*` ของฟอร์มตาม cart
     (แบบเดียวกับ shipping ของ CORE-52 กฎข้อ 110e spec 01 — cart refresh ที่ค่าเดิมไม่ทับค่าที่พิมพ์ค้าง)
     - effect อยู่ใน `Addresses` (ช่อง billing ไม่ mount ขณะติ๊ก `same_as_billing`); ไม่เปลี่ยน `setAddresses`/schema
     - ยอมรับ: พิมพ์ billing ค้างไว้ → ติ๊ก → บันทึกโดย `cart.billing_address` ไม่เปลี่ยนค่า → ค่าที่พิมพ์ยังอยู่ในฟอร์ม
     - ข้อเท็จจริง (review #766 2026-12-07, probe DOM marker บน prod build ทั้ง develop และ PR): บันทึกที่ `step=address` (server action `redirect`
       ไป `step=delivery`) → `Addresses` **mount ใหม่** (`defaultValues` อ่าน cart ใหม่); `edit-address-button` (`router.push`) และ back → **ไม่ mount ใหม่**
       (Next 16.3.8 ไม่นับ search params ใน state key ของ page segment) — บั๊กเกิดเมื่อ `cart.billing_address` เปลี่ยนขณะ `Addresses` ยัง mount อยู่
       ไม่ว่าอยู่ step ไหน (เช่น อีกแท็บบันทึกที่อยู่ระหว่างที่แท็บนี้อยู่ `step=delivery` แล้วกดแก้ไข)
     - ช่อง shipping ในกรณีเดียวกันยังค้างค่าเดิม (บั๊กเดิมของ CORE-52 กฎ 110e — `ShippingAddress` mount ใหม่แล้ว `lastSavedKey` เริ่มจากค่าปัจจุบัน) นอกขอบเขต SFUI-28
     - กฎนี้คุมเฉพาะค่าในช่อง billing — checkbox `same_as_billing` ตามกฎข้อ 178 spec 01 (CORE-117)

### Acceptance criteria (ต่อจาก AC-290)
- ☑ AC-294 (SFUI-27 #765, กฎ 111) e2e `e2e/sfui-27-focus-under-header.spec.ts` (prod build, 375×812): ในฟอร์ม (ก) แก้ชื่อในโปรไฟล์ (`/th/account/profile`)
  และ (ข) สมัครสมาชิก: ทำให้ช่องแรกผิด → เลื่อนหน้าจน `getBoundingClientRect().top` ของ input อยู่ระหว่าง 0–70px → `form.requestSubmit()` (ไม่คลิก กัน Playwright เลื่อนเอง)
  → ช่องนั้นได้ focus และ `top` ของ label ≥ `bottom` ของ `<header>` และ `elementFromPoint` กลาง label เป็น label นั้น (**ล้มบน develop**);
  unit Vitest `use-action-form`: `formProps` มี `data-action-form`; e2e `sfui-26*field-error*.spec.ts` (ที่ตรวจ focus) ผ่าน
- ☑ AC-295 (SFUI-28 #766, กฎ 112) unit Vitest render `Addresses` ของจริง (Checkbox ของ shadcn จริง): mount ด้วย cart ที่ shipping = billing = A (ติ๊ก `same_as_billing` ตอน mount — สภาพจริงก่อนบันทึก) → rerender ด้วย cart ที่บันทึก
  shipping = billing = B → เลิกติ๊ก `billing-address-checkbox` → `billing-first-name-input` ฯลฯ = B (**ล้มบน develop** — A); พิมพ์ค้างแล้ว rerender ด้วย cart object ใหม่
  ค่าเดิม → ค่าที่พิมพ์คงอยู่; e2e ใน `e2e/sfui-26f-checkout-field-errors.spec.ts` (review #766 2026-12-07): (ก) **ตัวพิสูจน์** บันทึก A แบบติ๊ก → `step=delivery` →
  แท็บที่สองใน context เดียวกันบันทึก B → แท็บแรกกด `edit-address-button` → เลิกติ๊ก → ช่อง billing = B (**ล้มบน develop** — A); (ข) regression บันทึกแบบติ๊ก →
  `edit-address-button` โดยไม่ reload → เลิกติ๊ก → ช่อง billing = ที่อยู่ที่บันทึก (ผ่านบน develop ด้วย เพราะการบันทึก redirect แล้ว `Addresses` mount ใหม่ — กฎ 112 ข้อเท็จจริง)

### Test plan
unit Vitest: AC-294 (attribute), AC-295 · e2e prod build + qa: AC-294, AC-295 ·
regression: SFUI-27 = e2e ของฟอร์มทุกตัวที่ใช้ `useActionForm` (`sfui-26*`, `sfui-12*`, `sfui-21-forms`, `affiliate-portal`, `core-20*` return);
SFUI-28 = `sfui-26f-checkout-field-errors`, `core-4j-checkout-discount-address`, `core-52-checkout-guards`, `core-41-checkout-first-step`, `sfui-12b-checkout-forms`,
`sfui-18-thai-address`, `sfui-20-address`, `ev-7c-digital-only-checkout`, `ev-7d-digital-only-totals`, `core-38-mobile-layout`, unit `src/core-52-address-form-state.test.ts`

### Tasks (รอบ 58)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends |
|----|------|------|------|----|---------|
| SFUI-27 | ☑ #765 — label ของช่องที่ focus ไม่ถูก header บัง (กฎ 111) | `lib/hooks/use-action-form.ts` (+ test), `styles/globals.css`, e2e ใหม่ | ~10 LOC + ~100 test | AC-294 | PR เอกสารรอบ 58 |
| SFUI-28 | ☑ #766 — ช่อง billing ตาม `cart.billing_address` ที่บันทึกล่าสุด (กฎ 112) | `modules/checkout/components/addresses/index.tsx`, unit ใหม่, `e2e/sfui-26f-checkout-field-errors.spec.ts` | ~15 LOC + ~100 test | AC-295 | PR เอกสารรอบ 58 |

ขนานกันได้ (∥) และ ∥ กับ PAY-32, CORE-115 · evidence `docs/evidence/r58/<TASK>/`

### Open questions (รอบ 58)
none

## Follow-up รอบ 59 — รหัสผ่านขั้นต่ำ + เบอร์โทรในที่อยู่ของบัญชี (2026-12-08 — owner Q-R57-C1..C3)
Status: accepted (owner 2026-12-08: Q-R57-C1 = ก, Q-R57-C2 = ค, Q-R57-C3 = ข) · ต่อจากกฎ 112; AC-300–302 (ชุดเลขรวมกับ spec 01/06) ·
C3 = แก้ถ้อยคำกฎ 101 ใน PR เอกสารรอบ 59 แล้ว (ข้อยกเว้น checkout — ไม่มี task) · AC-303–305 = spec 01, AC-306–307 = spec 06, AC-308–310 = spec 02
Goal (owner's words): C1 "รหัสผ่านสมาชิกขั้นต่ำ 8 ตัว + ข้อความไทย" (สมัคร + เปลี่ยนรหัส ไม่ใช่ login) · C2 "เบอร์ต้องใช้ในที่อยู่จัดส่ง" → ทุกที่อยู่ที่บันทึกในบัญชีต้องมีเบอร์
Out of scope: middleware backend กันยิง `/auth/customer/emailpass/register` ตรง (C1) · รหัสผ่านของ affiliate (`affiliateRegister`) · รูปแบบเบอร์โทร (บังคับแค่ไม่ว่าง) ·
group buy (`group-address-select` เลือกจาก `customer.addresses` — ไม่แก้) · ที่อยู่เก่าที่ไม่มีเบอร์ (ยังไม่ go-live — ข้อมูลทดสอบ) · ที่อยู่ใบเสร็จของ cart (ไม่บันทึกลงบัญชี — ไม่บังคับเบอร์)

### สาเหตุ / ข้อเท็จจริง (path ใต้ `apps/storefront/src/`, ณ `7a03a758`)
- C1: `lib/forms/auth.ts:43-49` `signupSchema.password` = `requiredText` (ไม่ว่างเท่านั้น); `lib/forms/profile.ts:31-35` `profilePasswordSchema.new_password` = `requiredPassword` (ไม่ว่างเท่านั้น);
  `ProfilePassword` ไม่ถูก render ในหน้า (`app/[countryCode]/(main)/account/@dashboard/profile/page.tsx:40` ถูก comment ไว้ — TODO ของ starter) จึงทดสอบได้ด้วย unit เท่านั้น
- C2: `lib/forms/address.ts:38` `phone: optionalText` — ใช้โดย `add-address.tsx:60`, `edit-address-modal.tsx:68`, server action ร่วม (`lib/data/customer.ts:604-607` `invalidAddress`)
  และ `shipping_address` + `billing_address` ของ checkout (`lib/forms/checkout-address.ts:23,32`); `lib/forms/profile-billing-address.ts` (`billingAddressSchema` = `addressSchema` + เบอร์บังคับ)
  ใช้เฉพาะฝั่ง client ของ `profile-billing-address/index.tsx:13,73` — server action ตรวจด้วย `addressSchema` (เบอร์ไม่บังคับ) จึงไม่ตรงกับกฎ 96;
  `updateCustomerAddress` (`customer.ts:679-683`) ใส่ `phone` เฉพาะเมื่อมีค่า (ส่งว่าง = ไม่แก้เบอร์เดิม)
- ช่องเบอร์ของ checkout: `shipping-phone-input` (`shipping-address/index.tsx:162`) และ `billing-phone-input` (`billing_address/index.tsx:94-101`) ไม่มี `required`;
  testid `billing-phone-input` ใช้ซ้ำในโปรไฟล์ (`profile-billing-address/index.tsx:191` — มี `required`) คนละหน้า

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ความยาวรหัสผ่านขั้นต่ำ | ไม่มี — `emailpass` ของ Auth module ไม่ตรวจความยาว | **custom** ใน schema zod ของ storefront (กฎ 96) — ไม่แตะ backend (owner C1) |
| เบอร์ในที่อยู่ | `phone` ของ `customer_address`/`cart_address` (ไม่บังคับใน Store API) | ใช้ตามเดิม — บังคับที่ schema ของ storefront |
| ฟอร์ม/ข้อความ error | ชั้นฟอร์มรอบ 57 (`useActionForm`, `RequiredMark`, `FieldError`) | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules (ต่อจากกฎ 112)
113. (SFUI-29 — Q-R57-C1 = ก) รหัสผ่านสมาชิกยาวอย่างน้อย **8** หน่วย (`String.length` — ค่าดิบไม่ตัดช่องว่าง เท่ากับ `minlength` ของ browser):
     (a) `signupSchema.password` (client + server ตัวเดียวกัน — กฎ 96): ว่างหลัง `trimInvisible` → `กรุณากรอกรหัสผ่าน` (เดิม); ไม่ว่างแต่สั้นกว่า 8 → `tooShortMessage(label, 8)` =
         `รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร` (helper ใหม่ใน `lib/util/field-validation.ts` ข้าง `valueMissingMessage` — กฎ 97); ค่าว่างแสดงข้อความ "กรุณากรอก…" เท่านั้น (ไม่ซ้อนสองข้อความ)
     (b) `profilePasswordSchema.new_password` (client เท่านั้น — ไม่มี server action): กฎเดียวกัน label `รหัสผ่านใหม่` → `รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร`;
         `old_password`/`confirm_password` คงเดิม (ไม่ตรวจความยาว — รหัสเดิมของบัญชีเก่าอาจสั้นกว่า)
     (c) `loginSchema` และ `affiliate` ไม่เปลี่ยน
     (d) ช่อง `password-input` ของฟอร์มสมัครเพิ่ม attribute `minLength={8}` (ฟอร์ม PE — ไม่มี JS ได้ bubble native ตามกฎ 32f; กฎ 96c "schema = attribute ของช่อง") — ช่องอื่น/หน้าตาไม่เปลี่ยน;
         `new-password-input` ไม่ต้องเพิ่ม (ฟอร์ม `noValidate` และไม่ render)
     (e) server action `signup` ที่ได้รหัสสั้น → `{ state: "invalid", fieldErrors: { password } }` และไม่เรียก `/auth/customer/emailpass/register` (กฎ 96b)
114. (SFUI-30 — Q-R57-C2 = ค) **ทุกที่อยู่ที่บันทึกในบัญชีต้องมีเบอร์** — schema เดียว client + server (กฎ 96):
     (a) `addressSchema` (`lib/forms/address.ts`): `phone: requiredText(ADDRESS_LABELS.phone)` → ว่าง/ช่องว่างล้วน = `กรุณากรอกเบอร์โทรศัพท์`; ใช้กับ `add-address`, `edit-address-modal`,
         `profile-billing-address` และ `invalidAddress` ของ `addCustomerAddress`/`updateCustomerAddress`; **ลบ** `lib/forms/profile-billing-address.ts` + `.test.ts` (ย้ายเคสที่ยังมีความหมายไป `address.test.ts`)
         และ `profile-billing-address/index.tsx` ใช้ `addressSchema`/`AddressFormValues`; `REQUIRED_ADDRESS_FIELDS` (7 ช่อง — `src/lib/util/address-required.test.ts`) คงเดิม — test ของ schema คาด `[...REQUIRED_ADDRESS_FIELDS, "phone"]`
     (b) checkout (`checkoutAddressSchema`): `shipping_address` = `addressSchema` (เบอร์**บังคับ**); `billing_address` (ไม่ติ๊ก `same_as_billing` และ digital-only — EV-7c) ตรวจด้วย
         schema ใหม่ `cartBillingAddressSchema = z.extend(addressSchema, { phone: optional })` ใน `checkout-address.ts` (ผู้ใช้เดียว) — เบอร์**ไม่บังคับ** (ไม่บันทึกลงบัญชี);
         digital-only ที่ใช้ billing เป็น shipping ด้วย (`cart.ts:640`) ก็ไม่บังคับ
     (c) UI: `phone-input` (`add-address`, `edit-address-modal`) และ `shipping-phone-input` ใส่ `required` + `RequiredMark` (แบบช่องบังคับอื่น — กฎ 30, 99);
         `billing-phone-input` ของ checkout คงไม่บังคับ; ของโปรไฟล์บังคับอยู่แล้ว; ตำแหน่ง/ลำดับ/placeholder/`autoComplete` เดิม
     (d) `updateCustomerAddress`: หลัง schema ผ่าน `phone` ไม่ว่างเสมอ → ส่ง `phone` ทุกครั้ง (ค่าที่ `trimInvisible` แล้ว); ส่งเบอร์ว่าง/ช่องว่างล้วน → `fieldErrors.phone` และ**ไม่เรียก** `sdk.store.customer.updateAddress`
         (ลบเบอร์ออกจากที่อยู่ไม่ได้ — เดิม "ว่าง = คงเบอร์เดิม") · `addCustomerAddress` ส่ง `phone` ตามเดิม
     (e) ไม่เปลี่ยน: `setAddresses` (นอกจาก schema), `addressFrom`, group buy, `REQUIRED_ADDRESS_FIELDS`, backend
     (f) ประกาศการแทนถ้อยคำ (มีผลเมื่อ SFUI-30 merge; ไม่แก้ข้อความเดิมใน spec 01): spec 01 กฎข้อ 121a/121b ท่อน "`phone` เป็นช่องไม่บังคับ" ของที่อยู่ในบัญชีและ `shipping_address`
         **และคำตัดสินเดิมใน กฎข้อ 121b เรื่อง `phone` ว่างของ `updateCustomerAddress` (รอบ 33 owner (2) = ข "คงเดิม" 2026-11-17 — ว่าง = ไม่ส่ง key เบอร์เดิมยังอยู่; spec 01 บรรทัดรอบ 33 ที่อ้างคำตัดสินนี้ด้วย)** → กฎ 114a/114d นี้ (ว่าง = `fieldErrors.phone`)
         (การตัดด้วย `trimInvisible` ยังมีผล); spec 09 แถว 26d/26e ของกฎ 94 "ช่องบังคับของที่อยู่" รวม `phone`

### Acceptance criteria (ต่อจาก AC-299)
- ☑ AC-300 (SFUI-29 #785, กฎ 113) unit Vitest (**ล้มบน develop**): (1) `src/lib/forms/auth.test.ts` — `signupSchema` password `"1234567"` → error ของ `password` = `tooShortMessage("รหัสผ่าน", 8)` (ค่าที่คาดสร้างจาก helper
  และไม่เท่า `valueMissingMessage`); `"12345678"` ผ่าน; `""` → `กรุณากรอกรหัสผ่าน` เท่านั้น (issue ของ path `password` 1 ตัว); `loginSchema` password `"1"` ผ่าน;
  (2) unit ของ action `signup` (mock `medusaFetch` แบบ `src/lib/data/customer-auth-field-errors.test.ts`) FormData รหัส 7 ตัว → `fieldErrors.password` และ `medusaFetch` ไม่ถูกเรียก;
  (3) `profilePasswordSchema` new_password `"1234567"` → `tooShortMessage("รหัสผ่านใหม่", 8)`, old_password `"1"` ผ่าน; render `ProfilePassword` ของจริง (test เดิมใน `profile-name/index.test.tsx`)
  กรอก new 7 ตัวแล้ว submit → `new-password-input-error` = ข้อความนั้น;
  e2e ใหม่ `e2e/sfui-29-password-min-length.spec.ts` (prod build, ไม่ login): (4) ฟอร์มสมัคร (JS) รหัส 7 ตัว ช่องอื่นถูก → `password-input-error` = ข้อความของกฎ 113a (อักษรไทย), ไม่มี request header `next-action`;
  (5) `javaScriptEnabled: false` + `?view=register`: `password-input` มี attribute `minlength="8"` (**ล้มบน develop**); กรอกรหัส 7 ตัว ช่องอื่นถูกแล้วกด `register-button`
  → ไม่มี customer อีเมลนั้น (`GET /admin/customers?q=` ผ่าน `adminHeaders`) — browser กันด้วย native validation (กฎ 32f); ทาง server ตรวจด้วย (2);
  (6) e2e/unit เดิมที่สมัครผ่านแล้ว: e2e ที่สมัครผ่าน UI ใช้รหัส ≥ 8 ตัวอยู่แล้ว ณ `7a03a758` (`secret-26b`, `secret-sfui27`, `not-a-real-password`; builder ตรวจไฟล์ที่ใช้ตัวแปร);
      **unit ที่ต้องแก้** (เรียก `signup` ด้วยรหัส `"wrong"` 5 ตัวเพื่อทดสอบการแปลง error ของ Medusa — หลังแก้จะได้ `fieldErrors` ก่อนถึง register):
      `src/core-4h-auth-reason.test.ts:51` และ `src/auth-errors-thai.test.ts:37` → เปลี่ยนรหัสเป็น ≥ 8 ตัว (เช่น `"wrong-password"`) ไม่แก้ assertion อื่น;
      grep `signup(` ใน `src/**/*.test.*` หาไฟล์อื่นที่ส่งรหัส < 8
- ☑ AC-301 (SFUI-30 #783, กฎ 114a–b, 114d) unit Vitest (**ล้มบน develop**): (1) `src/lib/forms/address.test.ts` — ค่าว่างทั้งหมด → key ของ error = `[...REQUIRED_ADDRESS_FIELDS, "phone"]`;
  `phone` = ช่องว่าง + U+200B + ช่องว่าง (escape ใน test) → `กรุณากรอกเบอร์โทรศัพท์` (= `valueMissingMessage(ADDRESS_LABELS.phone)`); ไม่มีไฟล์ `src/lib/forms/profile-billing-address.ts`;
  (2) `checkoutAddressSchema`: `shipping_address` ครบแต่ `phone` ว่าง → error ที่ `shipping_address.phone`; ไม่ติ๊ก + `billing_address` ครบแต่ `phone` ว่าง → ผ่าน;
  ฟอร์ม digital-only (ไม่มี `shipping_address`) `billing_address.phone` ว่าง → ผ่าน;
  (3) `src/lib/data/customer-field-errors.test.ts` (mock `sdk`): `addCustomerAddress` และ `updateCustomerAddress` (มี `addressId`) กับ FormData ที่ `phone` = `"  "` →
  `{ success: false, fieldErrors: { phone: "กรุณากรอกเบอร์โทรศัพท์" } }` และ `sdk.store.customer.{createAddress,updateAddress}` ไม่ถูกเรียก; `updateCustomerAddress` เบอร์ `" 0812345678 "` → payload `phone` = `"0812345678"`;
  (4) `src/lib/data/set-addresses-field-errors.test.ts`: FormData `shipping_address.phone` = `" "` → `fieldErrors["shipping_address.phone"]`, ไม่เรียก Medusa; ไม่ติ๊ก + `billing_address.phone` ว่าง → ไม่มี error ของ billing
- ☑ AC-302 (SFUI-30 #783, กฎ 114c) e2e ใหม่ `e2e/sfui-30-address-phone-required.spec.ts` (prod build, ลูกค้า login; 1280×720):
  (1) สมุดที่อยู่: `add-address-button` → กรอกทุกช่องยกเว้น `phone-input` → `save-button` → `phone-input-error` = `กรุณากรอกเบอร์โทรศัพท์` (อักษรไทย), `phone-input-label` มี `*`, `phone-input` มี `required`,
      ไม่มี request `next-action`, `GET /store/customers/me` จำนวนที่อยู่ไม่เพิ่ม (**ล้มบน develop**); `edit-address-modal` ลบเบอร์แล้วบันทึก → error เดียวกัน เบอร์ใน API ไม่เปลี่ยน;
  (2) โปรไฟล์ `account-billing-address-editor`: `billing-phone-input` ว่าง → `billing-phone-input-error` (พฤติกรรมเดิม — regression);
  (3) checkout `step=address`: `shipping-phone-input` ว่าง → `shipping-phone-input-error`, URL ยัง `step=address` (**ล้มบน develop**); เลิกติ๊ก `billing-address-checkbox` กรอก billing ครบยกเว้น
      `billing-phone-input` + เบอร์จัดส่ง → บันทึกได้ไป `step=delivery`; `billing-phone-input-label` ไม่มี `*`;
  (4) e2e เดิมที่กรอกที่อยู่ผ่าน UI ผ่านหลังเพิ่มเบอร์ (รายการในแถว SFUI-30 ของตาราง Tasks) — แก้ได้เฉพาะการเติม `fill` ของ `phone-input`/`shipping-phone-input` และค่าที่คาดของช่องบังคับ

### Test plan
unit Vitest: AC-300 (1)–(3), AC-301 · e2e prod build + qa: AC-300 (4)–(6), AC-302 ·
regression SFUI-29: `sfui-26b-auth-field-errors`, `core-73-register-existing-email`, `core-79-login-link-mobile`, `core-38-mobile-layout`, `sfui-23-followups`, `sfui-27-focus-under-header`;
SFUI-30: AC-265/266/295/298/299 (`sfui-26-account-field-errors`, `sfui-26f-checkout-field-errors`), `core-23c-account-forms`, `core-63-address-invisible`, `sfui-12a-account-forms`,
`sfui-12b-checkout-forms`, `sfui-18-thai-address`, `sfui-20-address`, `sfui-21-forms`, `ev-7c-digital-only-checkout`, `ev-7d-digital-only-totals`, `core-52-checkout-guards`,
`core-4e-checkout-polish`, `core-4j-checkout-discount-address`, `group-buy-join` (เลือกที่อยู่จากบัญชี) + unit `src/core-52-address-form-state.test.ts`, `src/core-63-address-invisible.test.ts`

### Tasks (รอบ 59)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-29 | ☑ #785 — รหัสผ่านสมาชิกขั้นต่ำ 8 ตัว — สมัคร (client+server) + เปลี่ยนรหัส (client) (กฎ 113) | `lib/forms/{auth,profile}.ts` (+ `auth.test.ts`), `lib/util/field-validation.ts` (`tooShortMessage`), `modules/account/components/register/index.tsx` (`minLength`), `profile-name/index.test.tsx`, unit action `signup`, แก้รหัสใน `src/core-4h-auth-reason.test.ts:51` + `src/auth-errors-thai.test.ts:37`, e2e ใหม่ | ~15 LOC + ~160 test | AC-300 | PR เอกสารรอบ 59 | ✓ (สมัคร JS/no-JS ที่ 375/1280) |
| SFUI-30 | ☑ #783 — ทุกที่อยู่ในบัญชีต้องมีเบอร์ + checkout แยก schema shipping (บังคับ)/billing (ไม่บังคับ) (กฎ 114) | `lib/forms/{address,checkout-address}.ts` (+ test), ลบ `lib/forms/profile-billing-address{,.test}.ts`, `lib/data/customer.ts` (`updateCustomerAddress`), `modules/account/components/{address-card/add-address,address-card/edit-address-modal,profile-billing-address/index}.tsx`, `modules/checkout/components/shipping-address/index.tsx`, unit `customer-field-errors`/`set-addresses-field-errors`, e2e ใหม่ + e2e เดิมที่กรอกที่อยู่ผ่าน UI โดยไม่ใส่เบอร์ — grep ณ `7a03a758` (builder grep ซ้ำ): checkout ที่กรอก `shipping-postal-code-input` แต่ไม่อ้าง `shipping-phone-input` = `support/stripe.ts` (`checkoutToPayment`), `affiliate-last-click`, `core-52-checkout-guards`, `core-store`, `sfui-20-address`, `sfui-21d-alert`, `sfui-26f-checkout-field-errors`, `thai-ui-checkout`; สมุดที่อยู่ที่ต้องตรวจทีละ test (กรอก `postal-code-input` — บางไฟล์ใส่ `phone-input` แล้ว) = `core-23c-account-forms`, `core-63-address-invisible`, `sfui-12a-account-forms`, `sfui-18-thai-address`, `sfui-20-address`, `sfui-21-forms`, `sfui-21d-alert` (`:144-170` action 500 → `address-error` ไม่กรอก `phone-input` — review #778), `sfui-26-account-field-errors`; `core-38-mobile-layout` แตะแค่ checkout และกรอก `shipping-phone-input` อยู่แล้ว (ไม่ต้องแก้ — regression) | ~30 LOC + ~200 test + ~40 แก้ e2e | AC-301, AC-302 | PR เอกสารรอบ 59 | ✓ (สมุดที่อยู่/โปรไฟล์/checkout ที่ 375/1280) |

∥ กัน (ไม่มีไฟล์โค้ดร่วม; e2e ที่ทั้งสองแตะ เช่น `core-38-mobile-layout` — ตัวที่ merge ทีหลัง sync) · ∥ ทุก task ของรอบ 59 ใน spec 01/06 ·
evidence `docs/evidence/r59/<TASK>/` (ผล test `docs/evidence/r59/<TASK>-tests.txt` ระดับ feature — `e2e/support/evidence-rules.ts:56-59` ไม่รับไฟล์นี้ในโฟลเดอร์ task)

### Open questions (รอบ 59)
none

## Follow-up r65 — a11y + โค้ดค้างจาก starter (2026-12-22 — owner "ทำทั้งหมดเลย")
Status: accepted (owner 2026-12-22 — ผ่าน session หลัก) · ตรวจบน develop `f353ac08` · ต่อจากกฎ 114 · AC-487–490
Goal (owner's words — ผ่าน session หลัก): คัด backlog เก่าที่ยังจริงบน develop ตั้งเป็น task follow-up
ที่มา: ROADMAP backlog "ปิดรอบ 57" (qa #736 spinner อ่านซ้ำ/ไม่มี `motion-reduce:`), "รอบ 49–50" (`aria-label` ของ `DeleteButton` ไม่มีชื่อสินค้า, `autoComplete` city ไม่ตรงกัน,
keyframe เก่า), "รอบ 48" (`common/icons/{eye,eye-off}`), "ปิดรอบ 51" (review #640 nit 5 — `pp_stripe-ideal_stripe`/`pp_stripe-bancontact_stripe`)
Out of scope: แก้ `src/components/ui/spinner.tsx` (ผล CLI — กฎ 2–3) · testid `billing-postcal-code-input` สะกดผิด (ไม่คุ้ม — 9 ไฟล์ + baseline) · `OptionsPicker` ที่ไม่มีผู้ render
(spec 01 กฎ 149/AC-190 อ้างอยู่ — คงไว้) · `PayPal` ใน `paymentInfoMap` (คงตาม starter)

### สาเหตุ (path ใต้ `apps/storefront/src/`, ตรวจบน `f353ac08`)
- `components/button.tsx:20` ระหว่าง `isLoading` render `Spinner` (`role="status"` + `aria-label="กำลังโหลด"`) ข้างข้อความ `กำลังดำเนินการ...` → screen reader อ่านซ้ำ + live region ซ้อน;
  `Spinner` ทุกจุด (9 ไฟล์ — grep `@/components/ui/spinner`) ไม่มี `motion-reduce:animate-none`
- `modules/common/components/delete-button/index.tsx:75` `aria-label="ลบสินค้าออกจากตะกร้า"` ทุกแถวเหมือนกัน (ผู้เรียก `modules/cart/components/item/index.tsx:157`, `modules/layout/components/cart-dropdown/index.tsx:295`)
- `modules/account/components/address-card/{add-address.tsx:121,edit-address-modal.tsx:140}` city `autoComplete: "locality"` (**ไม่ใช่ token ของ HTML** — checkout ใช้ `address-level2`);
  `profile-billing-address/index.tsx:182,186` city/postal_code ไม่มี `autoComplete`
- โค้ดไม่มีผู้ใช้: `modules/common/icons/{eye,eye-off,ideal,bancontact}.tsx` (ideal/bancontact ใช้แค่ `lib/constants.tsx:28-35` ของ provider ที่ร้านไม่เปิด);
  `styles/globals.css:65-69,73-120` `--animate-{ring,fade-in-right,fade-in-top,fade-out-top,slide-in}` + `@keyframes` (ไม่มี class ใช้ใน `src/` — มีแค่ `styles/theme-css.test.ts:122,138-139`)

### What Medusa already gives us (r65 — spec 09)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| spinner | `Spinner` ของ shadcn (`ui/spinner`) | ใช้ตามเดิม — ส่ง props/className ที่ผู้เรียก (กฎ 2–3) |
| ชื่อสินค้าในแถว | `item.product_title` ของ cart line (Store API) | ใช้ตามเดิม |
| autofill ที่อยู่ | — (HTML `autocomplete` tokens) | แก้ค่าในฟอร์มของเรา |

### Data model / Workflows / API routes
none

### Business rules (r65 — spec 09)
115. (SFUI-N1) a11y:
     (a) `Button` wrapper ตอน `isLoading`: `Spinner` มี `aria-hidden="true"` (ชื่อของปุ่ม = `กำลังดำเนินการ...` อย่างเดียว ไม่มี `role=status` ใน accessibility tree) — **แทนท่อน `[role="status"]` ของ AC-270**
         (`aria-label` ไทยคงได้ — static AC-270 ยังห้าม `"Loading"`)
     (b) ทุก `<Spinner` ใน `src/` (ยกเว้น `ui/`) มี class `motion-reduce:animate-none`; spinner ที่ยืนเดี่ยว (ไม่อยู่ในปุ่ม) คง `role=status` + `aria-label` ไทย;
         **spinner ทุกตัวที่อยู่ในปุ่ม** (ปุ่มมีชื่อจากข้อความหรือ `aria-label` แล้ว) มี `aria-hidden="true"` เหมือน (a) — `DeleteButton` (ทั้งแบบไอคอนและแบบมีข้อความ)
         และ `address-delete-button` ของ `edit-address-modal.tsx` (qa #984 D2 — session หลักตัดสิน 2026-12-22)
     (c) `DeleteButton` รับ prop ชื่อสินค้า `itemTitle` → `aria-label` = `ลบ <ชื่อสินค้า> ออกจากตะกร้า` ทั้งแบบไม่มีข้อความ และแบบมีข้อความ (cart dropdown "ลบ" — ข้อความที่มองเห็น
         เป็นต้นวลีของชื่อ ตาม WCAG 2.5.3 label in name; qa #984 D1); ไม่มีชื่อ → ค่าเดิม (ไอคอน = `ลบสินค้าออกจากตะกร้า`, มีข้อความ = ไม่มี `aria-label`); ผู้เรียกทั้งสองส่ง `item.product_title`; testid/หน้าตาเดิม
     (d) `autoComplete` ของที่อยู่ในบัญชี = ชุดเดียวกับ checkout: city `address-level2`, postal_code `postal-code` (add-address, edit-address-modal, profile-billing-address); ช่องอื่นเดิม
116. (SFUI-N2) ลบโค้ดค้างจาก starter: ไฟล์ icon `eye`, `eye-off`, `ideal`, `bancontact` + entry `pp_stripe-ideal_stripe`/`pp_stripe-bancontact_stripe` ใน `paymentInfoMap` (+ import) +
     comment CORE-4d ที่อ้างแบรนด์ทั้งสอง + `--animate-*`/`@keyframes` ห้าตัวใน `globals.css`; ไม่ลบของที่ยังมีผู้ใช้ (`paypal`, keyframe ของ shadcn/`tw-animate-css`)

### Acceptance criteria (r65 — spec 09)
- ☑ #984 AC-487 (SFUI-N1, กฎ 115a–b) unit Vitest `src/components/button.test.tsx` (แก้ AC-270): `isLoading` → `queryByRole("status")` ภายในปุ่ม = null, `getByRole("button", { name: "กำลังดำเนินการ..." })` พบ,
  svg ของ spinner มี `aria-hidden="true"` และ class `motion-reduce:animate-none` (**ล้มบน develop**); static ใน `e2e/sfui-26-forms.unit.spec.ts` (เพิ่ม): ทุก `<Spinner` ใน `src/**/*.tsx` (ไม่ใช่ `ui/`/test)
  มี `motion-reduce:animate-none` (**ล้มบน develop**) — self-check ด้วย fixture string ที่ไม่มี class แล้วต้องถูกจับ; e2e เดิมที่อ้างปุ่ม loading (`core-4h`, `core-40`) ผ่าน
  · หมายเหตุ feature (session หลักตัดสิน 2026-12-22): `feature/xendit-payout` มี Spinner อีก 2 จุดที่ยังไม่มี class — `modules/affiliate/components/payee-documents/register-upload.tsx:68`
  (ในปุ่ม — ต้อง `aria-hidden` ด้วยตามกฎ 115a) และ `payee-fields/payee-address-fields.tsx:116` → task ฝั่ง feature **XP-N37** (planner ฝั่ง feature ตั้ง) เติมให้; guard นี้ไม่ลด scope
  และจะครอบ 2 ไฟล์นั้นเมื่อ feature merge · **PR sync develop→feature ที่ตามหลัง SFUI-N1 merge ต้องมี XP-N37 merge บน feature แล้ว** (ไม่งั้น static นี้แดงบน PR sync) —
  SFUI-N1 ไม่ต้องรอ XP-N37 และห้ามแก้ไฟล์ KYC/payee
  - ☑ #984 AC-487 (b) (qa #984 D2, กฎ 115b) static ใน `e2e/sfui-26-forms.unit.spec.ts`: ทุก `<Spinner` ที่อยู่ใต้ปุ่มใน JSX (`<button>`/component ชื่อลงท้าย `Button`) มี `aria-hidden="true"` + self-check fixture;
    unit `src/sfui-n1-delete-button-label.test.tsx`: กดลบ (action ค้าง) ทั้งแบบไอคอนและแบบมีข้อความ → spinner `aria-hidden="true"`, ปุ่ม disabled, `aria-label` เดิม;
    e2e `core-19c-delete-button-error.spec.ts` (cart dropdown) และ `sfui-20-address.spec.ts` (`address-delete-button`): ระหว่างลบ spinner `aria-hidden`, `toHaveAccessibleName` เดิม (`ลบ`/`ลบ <ชื่อ> ออกจากตะกร้า`), `getByRole("status")` ในปุ่ม = 0 (**ล้มบน `1ae4e9d2`**)
- ☑ #984 AC-488 (SFUI-N1, กฎ 115c) unit Vitest render `DeleteButton` ของจริง: `itemTitle="เสื้อยืด"` → ปุ่มมีชื่อ `ลบ เสื้อยืด ออกจากตะกร้า`; ไม่ส่ง → `ลบสินค้าออกจากตะกร้า`;
  e2e ต่อใน `e2e/core-19c-delete-button-error.spec.ts`: ปุ่ม `product-delete-button` ใน `/cart` มี `aria-label` ที่มี `product_title` ของแถว (อักษรไทย/ชื่อสินค้าจาก API — ไม่ match ข้อความ fallback) (**ล้มบน develop**)
  - ☑ #984 AC-488 (b) (qa #984 D1, กฎ 115c) unit: `DeleteButton` มีข้อความ `ลบ` + `itemTitle="เสื้อยืด"` → `aria-label` `ลบ เสื้อยืด ออกจากตะกร้า` ขึ้นต้นด้วยข้อความที่มองเห็น; ไม่ส่ง `itemTitle` → ไม่มี `aria-label`;
    e2e `core-19c-delete-button-error.spec.ts`: `cart-item-remove-button` ใน cart dropdown มี accessible name `ลบ <product_title> ออกจากตะกร้า` ที่ขึ้นต้นด้วยข้อความที่มองเห็น (**ล้มบน `1ae4e9d2`**)
- ☑ #984 AC-489 (SFUI-N1, กฎ 115d) e2e ต่อใน `e2e/sfui-20-address.spec.ts` (หรือไฟล์สมุดที่อยู่/โปรไฟล์เดิมที่ builder เลือก): `city-input` ของฟอร์มเพิ่ม/แก้ที่อยู่ และ `billing-city-input` ของโปรไฟล์
  มี attribute `autocomplete="address-level2"`, `billing-postcal-code-input` มี `autocomplete="postal-code"` (**ล้มบน develop**); static: ไม่มี `"locality"` ใน `src/**/*.tsx`
- AC-490 (SFUI-N2, กฎ 116) ☑ #976 static ใน unit ใหม่ `e2e/sfui-n2-dead-code.unit.spec.ts`: ไม่มีไฟล์ `modules/common/icons/{eye,eye-off,ideal,bancontact}.tsx`, ไม่มี `ideal`/`bancontact` ใน `lib/constants.tsx`,
  (ตรวจคำว่า `ideal`/`bancontact` แบบ**ไม่สนตัวพิมพ์** — รวม comment CORE-4d ที่เขียน "iDeal, Bancontact"), `globals.css` ไม่มีชื่อ keyframe ทั้งห้า; `styles/theme-css.test.ts` แก้รายการ (ไม่อ้าง `animate-fade-in-top`) และผ่าน; `pnpm --filter storefront build` + typecheck ผ่าน;
  e2e เดิมที่อ้าง `payment-method`/หน้า checkout ผ่าน (CI)

### Test plan (r65 — spec 09)
unit Vitest: AC-487, AC-488 (unit), `theme-css.test.ts` · static (`test:e2e:unit`): AC-487, AC-489, AC-490 · e2e prod build + qa: AC-488, AC-489 ·
regression SFUI-N1: grep `cart-item-remove-spinner`, `product-delete-button`, `city-input`, `billing-city-input` ใน `e2e/` · SFUI-N2: `sfui-14*`, `sfui-baseline.unit.spec.ts`

### Tasks (r65 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N1 | ☑ #984 a11y: spinner ในปุ่มไม่อ่านซ้ำ + `motion-reduce` ทุก spinner, ชื่อสินค้าใน `aria-label` ปุ่มลบ, `autoComplete` ที่อยู่ในบัญชี (กฎ 115) | `src/components/button.tsx` (+ test), ผู้เรียก `Spinner` 8 ไฟล์ (className), `modules/common/components/delete-button/index.tsx`, `modules/cart/components/item/index.tsx`, `modules/layout/components/cart-dropdown/index.tsx`, `modules/account/components/{address-card/add-address,address-card/edit-address-modal,profile-billing-address/index}.tsx`, `e2e/sfui-26-forms.unit.spec.ts`, e2e เดิม 2 ไฟล์ | ~30 LOC + ~150 test | AC-487–489 | PR เอกสาร r65 | ✓ (ปุ่มลบ/ที่อยู่ ที่ 375/1280 + ตรวจชื่อปุ่มด้วย accessibility snapshot) |
| SFUI-N2 | ☑ #976 ลบ icon/keyframe/provider ที่ไม่มีผู้ใช้จาก starter (กฎ 116) | ลบ `modules/common/icons/{eye,eye-off,ideal,bancontact}.tsx`, `src/lib/constants.tsx`, `src/styles/globals.css`, `src/styles/theme-css.test.ts`, ใหม่ `e2e/sfui-n2-dead-code.unit.spec.ts` | ~−120 LOC + ~30 test | AC-490 | PR เอกสาร r65 | — |

SFUI-N1 ∥ SFUI-N2 (ไม่มีไฟล์ร่วม — SFUI-N2 ใช้ unit ใหม่ของตัวเอง) ·
SFUI-N1 × feature: (1) static AC-487 ครอบ Spinner 2 จุดของ feature เมื่อรวม → XP-N37 บน feature ต้อง merge ก่อน PR sync develop→feature ที่ตามหลัง SFUI-N1 (ดูหมายเหตุ AC-487);
(2) ชนไฟล์ `e2e/sfui-26-forms.unit.spec.ts` (feature เพิ่มรายการใน `FORM_FILES`) — merge ได้ ตอน sync เก็บทั้งสองฝั่ง ·
SFUI-N1 × CORE-N4: ไฟล์ร่วม `modules/cart/components/item/index.tsx` — SFUI-N1 แตะ `:157` (`itemTitle` ของ `DeleteButton`) และ `:195` (`<Spinner` + `motion-reduce:animate-none`);
CORE-N4 แตะ `:36-44` และ `:198` (ติดกับ `:195`) → ตัวที่ merge ทีหลัง sync เก็บทั้งสองฝั่ง แล้วรัน e2e `/cart` ซ้ำ ·
SFUI-N1 แตะ `edit-address-modal.tsx` (Spinner className + autoComplete) — ไม่มี task r65 อื่นแตะ · ∥ ทุก task ของ r65 · evidence `docs/evidence/r65/<TASK>/`

### Open questions (r65 — spec 09)
none

## Follow-up r66 — คำ iDeal/Bancontact ที่ค้างหลัง SFUI-N2 (2026-12-23 — owner "ทำทั้งหมดเลย แบ่ง branch และลำดับให้ดีเหมือนเดิม")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `144b2d6e` · ต่อจากกฎ 116 · AC-497
ที่มา: review #976 — SFUI-N2 ลบ provider/icon แล้ว แต่ยังมี `src/user-messages-thai.test.ts:24` `BRANDS = ["PayPal", "iDeal", "Bancontact"]` (allow-list ของแบรนด์ที่ไม่มีแล้ว)
และ comment `src/lib/data/cookies.ts:73-78` "redirect-based payment method (iDEAL, Bancontact, ...)"; guard AC-490 (`e2e/sfui-n2-dead-code.unit.spec.ts`) ตรวจแค่ `lib/constants.tsx`
Out of scope: เปลี่ยนค่า `sameSite: "lax"` ของ cookie (เหตุผลยังจริงกับ redirect กลับจากหน้า 3-D Secure/`return_url` ของ Stripe — แก้แค่ตัวอย่างใน comment) ·
ข้อ review #984 "spinner ในปุ่ม 'ลบ' แบบมีข้อความยังมี role=status" — **ตรวจแล้วแก้ใน #984 แล้ว** (`delete-button/index.tsx:60` และ `edit-address-modal.tsx:219` มี `aria-hidden="true"`;
static/e2e AC-487 (b) ล็อกไว้ — `docs/evidence/r65/SFUI-N1-tests.txt:43-54`) ไม่ตั้ง task · `aria-busy` ของปุ่มลบ (owner ยังไม่ตัดสิน ณ r66 → **owner 2026-12-23: ใส่ทุกปุ่มที่กำลังโหลด** — กฎ 118, SFUI-N4 r67)

### What Medusa already gives us / Data model / Workflows / API routes
none

### Business rules (r66 — spec 09)
117. (SFUI-N3) ไม่มีคำ `ideal`/`bancontact` (ไม่สนตัวพิมพ์, ขอบคำ `\b`) ในไฟล์ใดใต้ `apps/storefront/src/` — `BRANDS` ของ `user-messages-thai.test.ts` เหลือ `["PayPal"]`
     (ยังมีใน `paymentInfoMap` — กฎ 116); comment ใน `cookies.ts` ยกตัวอย่างเป็นทาง redirect ที่ร้านใช้จริง (เช่น 3-D Secure/`return_url` ของ Stripe) หรือไม่ยกตัวอย่าง; guard AC-490 ขยายจาก `lib/constants.tsx`
     เป็นทุกไฟล์ `.ts`/`.tsx` ใต้ `src/` (ยกเว้นไม่มี)

### Acceptance criteria (r66 — spec 09)
- AC-497 (SFUI-N3, กฎ 117) ☑ #995 static ใน `e2e/sfui-n2-dead-code.unit.spec.ts` (เพิ่ม test): อ่านทุก `src/**/*.{ts,tsx}` → ไม่มีบรรทัดที่ตรง `/\b(ideal|bancontact)\b/i`
  (**ล้มบน develop** ที่ `user-messages-thai.test.ts:24`, `lib/data/cookies.ts:74`) + self-check: fixture string `"// (iDEAL, Bancontact)"` ถูกจับ, `"ideally"` ไม่ถูกจับ;
  unit Vitest `src/user-messages-thai.test.ts` ผ่านด้วย `BRANDS = ["PayPal"]`; test เดิมของ AC-490 ผ่าน

### Test plan (r66 — spec 09)
static (`test:e2e:unit`) + unit Vitest: AC-497

### Tasks (r66 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N3 | ☑ #995 ลบคำ iDeal/Bancontact ที่ค้างใน test/comment + guard ทั้ง `src/` (กฎ 117) | `src/user-messages-thai.test.ts`, `src/lib/data/cookies.ts` (comment), `e2e/sfui-n2-dead-code.unit.spec.ts` | ~5 + ~20 test | AC-497 | PR เอกสาร r66 | — |

∥ ทุก task r66 (ไม่มีไฟล์ร่วม) · feature มีสองจุดเดียวกัน (ไม่มีจุดใหม่ — grep บน `feature/xendit-payout` `0685d587`) → PR sync develop → feature หลัง SFUI-N3 ไม่ต้องมี task ฝั่ง feature ·
evidence `docs/evidence/r66/SFUI-N3-tests.txt`

### Open questions (r66 — spec 09)
none

## Follow-up r67 — `aria-busy` ปุ่มกำลังโหลด, e2e flaky 2 ไฟล์, hygiene ของ guard SFUI-N3, focus ring (2026-12-23 — owner "เปิด r67 ทำทั้งหมด")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `e5e553b9` · ต่อจากกฎ 117 · AC-499–504 (AC-504 ไม่ใช้ — Q-R67-2 = ก) (AC-505 = spec 07, AC-506 = spec 06, AC-507–509 + AC-511–512 = spec 01
(AC-510 ไม่ใช้); AC-520 ขึ้นไปสงวนให้ฝั่ง feature — r67 ฝั่ง feature ใช้ AC-530–531) · **เพิ่ม 2026-12-23 (owner — review #1014)**: SFUI-N9 กฎ 123, AC-513–514 (ตรวจบน develop `f22a97bb`)
ที่มา: **owner ตัดสิน 2026-12-23**: ปุ่มที่กำลังโหลด (spinner + disabled) ใส่ `aria-busy="true"` ทุกปุ่มผ่าน wrapper ปุ่มกลางที่เดียว (คำถามค้างจาก review #984 —
หัวข้อ r65/r66 ที่เขียนว่า "owner ยังไม่ตัดสิน" → กฎ 118) · flaky CI ของ r66 (`sfui-mobile-390.spec.ts:52`, `sfui-25a-manual-findings.spec.ts:57` — ROADMAP "ปิด r66") ·
review #995 (helper ซ้ำ + comment `cookies.ts`) · qa #999 (focus ring จาง — ข้อสังเกต ไม่ใช่ defect)
Out of scope: `aria-busy` ของ element ที่ไม่ใช่ปุ่ม (`nav-cart-link` ตามกฎข้อ 130/135 spec 01 — ไม่เปลี่ยน) · แก้ `src/components/ui/*` (กฎ 2–3) ·
ระยะห่างลิงก์ `sign-in-again-link` ที่ /cart (เป็นของ spec 01 — CORE-N10)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `e5e553b9`)
- SFUI-N4: wrapper `src/components/button.tsx:16-27` ตอน `isLoading` ใส่แค่ `disabled` ไม่มี `aria-busy`; ปุ่มที่ render `Spinner` เอง (ไม่ผ่าน `isLoading` เพราะต้องคง children):
  `modules/common/components/delete-button/index.tsx:57-88` (import `Button` จาก `@/components/ui/button` ตรง — มี `disabled` แต่ไม่มี `aria-busy`) และ
  `modules/account/components/address-card/edit-address-modal.tsx:217-221` `address-delete-button` (wrapper แต่ไม่มีทั้ง `disabled` และ `aria-busy` ระหว่าง `removing` → กดซ้ำได้);
  ปุ่มที่มี `aria-busy` เองอยู่แล้ว: `remove-discount-button` (`discount-code/index.tsx:280` — กฎ 94 spec 01), `add-product-button`/`mobile-cart-button` ช่วง `flash.loading`
  (`product-actions/index.tsx:349`, `mobile-actions.tsx:158` — กฎ 21/24 spec 03); spinner ที่ยืนเดี่ยว (`account-nav:236`, `line-login:138`, `liff-state-redirect:39`,
  `checkout/addresses:289`, `checkout/shipping:259`, `cart/components/item:205`) ไม่อยู่ในปุ่ม
- SFUI-N5: `e2e/sfui-mobile-390.spec.ts:52` `waitForLoadState("networkidle")` ทุกหน้า รวม `/th/checkout?step=address` ที่ `payment-wrapper/index.tsx:27-32` เรียก `loadStripe` ระดับ module
  (มี `NEXT_PUBLIC_STRIPE_KEY` ใน CI) → request ของ Stripe.js ค้างแล้ว networkidle ไม่มา (สาเหตุเดียวกับ CORE-N8 #1003) · ไล่ทั้ง `e2e/`: networkidle แบบไม่มี timeout อีก 10 ไฟล์
  (`admin-detail-loader`, `core-14g`, `core-23c`, `core-91`, `fs-44`, `group-buy-admin-detail`, `group-buy-join`, `sfui-16-select` (หลัง `goto("/cart")`), `thai-ui-shell`, `ui-preset-font`)
  อยู่บนหน้าที่ไม่ import `PaymentWrapper` (หน้าเดียวที่ import คือ checkout และ `account/orders/:id/pay` ของ group buy); `sfui-19-button-size.spec.ts:121` มี timeout 5 วิ + `catch` แล้ว
- SFUI-N6: AC-79 (`sfui-25a-manual-findings.spec.ts:57`) ล้มรอบแรกผ่านตอน retry 3 ครั้ง (รอบ 51 run 46309055176, #708, CI #1002 run 51185457794) — annotation ไม่มีบรรทัดที่ล้ม;
  ทางที่เป็นไปได้จากโค้ด (ยังไม่พิสูจน์): (ก) คลิก `nav-search-button` ก่อน hydrate → `Link` พาไป `/th/search` แบบไม่มี JS (`layout/components/search/index.tsx:147-160`)
  จึงไม่มี `search-input` ของ drawer; (ข) `router.push` ไป `/th/search?q=` (`:69`) — URL เปลี่ยนเมื่อหน้าปลายทาง (server ค้น + `listProducts` + flash) render เสร็จ ซึ่งช้ากว่า timeout ของ `expect` บน runner;
  (ค) อื่นๆ ที่พบจาก artifact
- SFUI-N7: `e2e/sfui-n2-dead-code.unit.spec.ts:70-76` `allTsFiles` ซ้ำกับ `sourceFiles()` + `allTestFiles()` (ไม่ export) ของ `e2e/support/sfui-source.ts:14-25,205-213`;
  comment `src/lib/data/cookies.ts:76-77` "render a 404 for the checkout page" — ทาง `return_url` ของ Stripe กลับผ่าน `/api/payment-return` แล้วหน้า checkout ที่มี `cart_id` แต่ไม่มี cart
  ไป order/รายการคำสั่งซื้อ (`checkout/page.tsx:28-35` — PAY-12) ไม่ใช่ 404
- SFUI-N8: `src/styles/globals.css:109` `outline-ring/50` (base ของ shadcn) → ลิงก์ข้อความ (`<a>`) ตอน `:focus-visible` ได้ outline สี `--ring` (`brand-400` — `:200`) โปร่ง 50% (qa #999 "มองเห็นได้แต่จาง");
  ปุ่มของ shadcn มี `focus-visible:ring-[3px]` ของตัวเองอยู่แล้ว (กฎ 83/ตาราง SFUI-23)
- SFUI-N9 (review #1014 — กด Enter แล้วหน้าค้างหลายวินาทีไม่มี feedback; ตรวจบน `f22a97bb`): `src/app/[countryCode]/(main)/search/page.tsx:33-56` รอ `getRegion` → `searchProductIds` →
  `listProducts` → `getCardFlashPrices` ทีละตัว (`getRegion` กับ `searchProductIds` ไม่ขึ้นต่อกัน); ไม่มี `loading.tsx`/Suspense · ทางเข้าหน้า 2 ทาง ไม่มีสถานะระหว่างรอทั้งคู่:
  (1) ฟอร์มหน้า /search `modules/search/components/search-form/index.tsx` = `<form method="get">` (document navigation — หน้าเดิมค้างจน server ตอบ);
  (2) drawer `modules/layout/components/search/index.tsx:65-71` `router.push` แล้ว `onNavigate()` ปิด drawer ทันที → เห็นหน้าเดิมจนหน้าใหม่ render เสร็จ (เกี่ยวกับสาเหตุ (ข) ของ SFUI-N6)
  · **ข้อขัดของ `loading.tsx`** (owner ให้ตรวจ): ในโปรเจกต์นี้ `loading.tsx` เคยทำ (i) `notFound()` ใน Suspense ตอบ 200 แทน 404 (CORE-23 —
  `docs/evidence/core/CORE-23-tests.txt:9-10`; spec 01 กฎข้อ 51) และ (ii) ปิด JS แล้วค้างที่ skeleton เพราะเนื้อหาที่ stream ต้องใช้ script สลับเข้า (CORE-6 D-1, CORE-14b, PAY-33 O1;
  spec 01 กฎข้อ 26, 57) — หน้า /search ตั้งใจให้ใช้ได้แบบไม่มี JS (`search-form` "Plain GET form so search works without JavaScript", กฎ 109d, AC-60 (2) `sfui-19c-search-pagination.spec.ts:83-91`)
  และเรียก `notFound()` เมื่อไม่มี region → ครอบทั้งหน้าด้วย `loading.tsx` ขัดสองเรื่องนี้ (Q-R67-4 = ก: ไม่ใช้ `loading.tsx`)

### What Medusa already gives us (r67 — spec 09)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| สถานะกำลังโหลดของปุ่ม | — (`Button`/`Spinner` ของ shadcn ไม่มี prop loading/`aria-busy`) | ขยาย wrapper เดิมของเรา `src/components/button.tsx` (กฎ 3) — ไม่แก้ `ui/*` |
| focus ring | `outline-ring/50` ของ base shadcn | ใช้ตามเดิม (Q-R67-2 = ก คงเดิม — owner 2026-12-23) |
| feedback ระหว่างไปหน้าค้นหา (SFUI-N9) | — (Medusa ไม่เกี่ยว) · React/Next: `useTransition` + `router.push` (`isPending` จนหน้าใหม่ commit) · `Form` ของ `next/form` + `useFormStatus` **ใช้ไม่ได้** (action string ไม่ใช่ React form action → `pending` false ตลอด — review #1017) | ใช้ `useTransition` ทั้งฟอร์มหน้า /search และ drawer โดยคง `<form method="get">` สำหรับ no-JS (Q-R67-4 = ก — ไม่ใช้ `loading.tsx`); ปุ่มใช้ wrapper `@/components/button` (`isLoading`/`busy` — กฎ 118) ไม่สร้างปุ่ม/spinner ใหม่ |

### Data model / Workflows / API routes
none

### Business rules (r67 — spec 09)
118. (SFUI-N4 — owner 2026-12-23) ปุ่มที่อยู่ในสถานะกำลังโหลด (spinner + disabled) มี `aria-busy="true"` **ทุกปุ่ม**; ปุ่มที่ไม่โหลดไม่มี attribute นี้ (ยกเว้นผู้เรียกส่งเองตาม (e)):
     (a) wrapper `src/components/button.tsx` เป็นที่เดียวที่ตัดสิน: `isLoading` → `aria-busy="true"` + `disabled` (เดิม); prop ใหม่ `busy` (ชื่อ builder ปรับได้) สำหรับปุ่มที่คง children เอง
         (spinner เป็น icon ของปุ่ม) → `aria-busy="true"` + `disabled` โดยไม่แทน children; ค่า `aria-busy` ที่ผู้เรียกส่งมา OR กับสองค่านี้ (ห้ามถูก `{...props}` ทับเป็น false) —
         `aria-busy` เป็นชนิด Booleanish ของ React: นับว่า busy เฉพาะ `=== true || === "true"` (`"false"` ไม่นับ); ไม่ busy → ส่ง `undefined` (ไม่มี attribute) ไม่ใช่ `false`;
         ไม่แก้ `src/components/ui/button.tsx`/`ui/spinner.tsx`
     (b) ปุ่มที่ render `Spinner` เองใช้ wrapper + `busy`: `DeleteButton` ทั้งแบบไอคอนและแบบมีข้อความ (เปลี่ยน import จาก `@/components/ui/button` เป็น `@/components/button`;
         testid/`aria-label`/หน้าตาเดิม — กฎ 115c) และ `address-delete-button` (ได้ `disabled` ระหว่างลบด้วย — กันกดซ้ำตาม CLAUDE.md; error/พฤติกรรมอื่นเดิม)
     (c) `<Spinner` ที่อยู่ใต้ปุ่มใน JSX (`BUTTON_TAG` ของ AC-487 (b)) ต้องอยู่ใต้ wrapper `Button` ที่ import จาก `@/components/button` และมี attribute `busy` หรือ `isLoading` —
         spinner ที่ยืนเดี่ยวนอกปุ่มไม่เกี่ยว (คง `role=status` ตามกฎ 115b)
     (d) ไม่ครอบ element ที่ไม่ใช่ปุ่ม: `nav-cart-link` คงกฎข้อ 130 spec 01 (ระหว่างโหลด `aria-busy="true"`) และกฎข้อ 135 (อ่าน cart ล้ม → **ไม่มี** `aria-busy`)
     (e) `aria-busy` เดิมที่ผู้เรียกส่งเอง คงตามกฎของมัน: `remove-discount-button` (กฎ 94 spec 01 — ไม่มี spinner), `add-product-button`/`mobile-cart-button` ช่วง `flash.loading`
         (กฎ 21/24 spec 03) — ช่วง `isLoading` ของปุ่มเหล่านี้ได้ `aria-busy` จาก (a) ด้วย
119. (SFUI-N5 — test-only) e2e ห้ามรอ `networkidle` แบบไม่มี timeout บนหน้าที่โหลด Stripe.js (checkout, `account/orders/:id/pay`) — รอ element ของหน้านั้น (testid ที่มีจริง)
     + `document.fonts.ready` แทน; ไฟล์ e2e ที่ยังรอ `networkidle` แบบไม่มี timeout ต้องอยู่ใน allow-list ของ guard (หน้าที่ไม่มี Stripe) — เพิ่มไฟล์ใหม่ = แก้ allow-list พร้อมเหตุผล;
     call ที่ไม่นับ (ไม่ต้องอยู่ใน allow-list) = มี option `timeout` **และ** ต่อด้วย `.catch(...)` (แบบ `sfui-19-button-size.spec.ts:121`) — มี timeout อย่างเดียวยังนับ (หมดเวลาแล้ว throw = flaky เหมือนเดิม)
120. (SFUI-N6 — test-only ถ้าสาเหตุอยู่ที่ test) AC-79 แก้ตามสาเหตุที่พิสูจน์จาก artifact/การทำซ้ำ — ไม่ใช่เพิ่ม timeout/retry เปล่าๆ: สาเหตุ (ก) hydrate → รอ element hydrate
     (fiber ของ React แบบ `expectHydrated` ของ `core-n4-sign-in-again-link.spec.ts:82-89`) ก่อนคลิก `nav-search-button`; สาเหตุ (ข) → รอ URL ด้วย timeout ที่วัดจากเวลา render จริงของ
     `/th/search` บน runner (บันทึกค่าที่วัด) หรือแก้ความช้าที่ต้นเหตุ; สาเหตุอื่น → builder รายงานก่อนแก้ · ถ้าสาเหตุเป็นแอป (ไม่ใช่ test) หยุดและรายงาน (ต้องมี AC พฤติกรรม) ·
     helper hydrate ใหม่ (ถ้าสาเหตุ (ก)) เป็นไฟล์ใหม่ใน `e2e/support/` — **ห้ามย้าย/แก้ `expectHydrated` ของ `core-n4-sign-in-again-link.spec.ts`** (ชนไฟล์ CORE-N10/N11) และไม่แตะ `line-6c`;
     การรวมสำเนา 3 ชุดเป็นตัวเดียวเป็น follow-up หลัง r67 (spec 01 r67 ท้าย Tasks)
121. (SFUI-N7) guard ของกฎ 117 ใช้ตัวอ่านไฟล์จาก `e2e/support/sfui-source.ts` (export ตัวรวม source + test เช่น `allSourceAndTestFiles()`) ไม่มี `allTsFiles` ซ้ำในไฟล์ spec;
     comment `cookies.ts` อธิบายผลของ cookie แบบ `"strict"` ให้ตรงโค้ดปัจจุบัน (กลับจาก redirect ข้ามไซต์แล้วไม่เห็น session/cart → ไปหน้าคำสั่งซื้อ/หน้าไม่พบแทนการกลับขั้นที่ค้าง — ไม่ระบุ "404" ตายตัว);
     ค่า `sameSite: "lax"` เดิม
122. (SFUI-N8 — ✕ ไม่ทำ: Q-R67-2 = **ก คงเดิม**, owner 2026-12-23) focus ring ของลิงก์ข้อความคงค่าเริ่มของ shadcn (`outline-ring/50` ใน `globals.css:109`) — ไม่มี task;
     ระยะห่างลิงก์ `sign-in-again-link` ที่ /cart ยังทำใน CORE-N10 (spec 01 กฎข้อ 190)
123. (SFUI-N9 — owner 2026-12-23 จาก review #1014; ท่อน (b) = **Q-R67-4 = ก**, owner 2026-12-23) หน้า `/<cc>/search?q=`:
     (a) server: **เริ่ม** `searchProductIds(query, …)` ก่อน (ไม่ await) แล้ว `await getRegion(countryCode)` — ทั้งสองทำงานพร้อมกัน; ไม่มี region → `notFound()` ตอบ **404**
         (ไม่ใช่ soft 404) **เสมอไม่ว่าผลการค้นจะเป็นอย่างไร** และ promise การค้นที่เริ่มไว้ต้องมี `.catch` กัน (ไม่มี unhandled rejection เมื่อออกด้วย `notFound()`);
         มี region → `await` ผลการค้น (error ของการค้นเป็นไปตามเดิม); `listProducts` หลังได้ `ids` (ไม่เรียกเมื่อ ids ว่าง — เดิม); `getCardFlashPrices` หลังได้สินค้า + region;
         ผล/ลำดับ/ข้อความ/testid ของหน้าเดิม
     (b) feedback ทันทีหลังสั่งค้นหา **โดยไม่ครอบเนื้อหาหน้าด้วย `loading.tsx`/Suspense** (คง HTML เต็มของทาง no-JS และ status 404 — สาเหตุ "ข้อขัดของ `loading.tsx`"):
         (b1) ฟอร์มหน้า /search (`search-form`) เป็น client component ที่**คง** `<form role="search" method="get" action="/<cc>/search">` เดิม (ไม่มี JS = GET เดิม — กฎ 109d, AC-60 ไม่ต้องแก้;
              `toolname`/`tooldescription`, `search-query-input`, `search-submit` เดิม); มี JS: `onSubmit` → `preventDefault` + `startTransition(() => router.push("/<cc>/search?q=<คำ encode>"))`
              ของ `useTransition` (คำว่าง → `?q=` เหมือน GET เดิม) แล้วส่ง `isPending` ให้ `isLoading` ของ wrapper `@/components/button` ที่ `search-submit`
              (spinner + disabled + `aria-busy="true"` ตามกฎ 118) จน navigation เสร็จ — แบบเดียวกับ drawer (b2); ไม่ใช้ `next/form` (action string ไม่มี React form action →
              `useFormStatus().pending` เป็น false ตลอด — review #1017 ตรวจ `next/dist/client/app-dir/form.js` 16.3.8)
         (b2) drawer: `router.push` อยู่ใน `startTransition` ของ `useTransition`; ระหว่าง pending แสดง `Spinner` (`role="status"` — กฎ 115b) testid `search-drawer-pending` ข้างช่อง
              (แทนไอคอนค้นหา) และ drawer **ยังเปิด**; navigation เสร็จ (pending → false หลัง push) → ปิด drawer (`onNavigate`) — ผลของกฎ 89 (ไปหน้าค้นหาแล้วปิด drawer) คงเดิม
              เปลี่ยนแค่จังหวะปิด; Enter ซ้ำระหว่าง pending ไม่ push ซ้ำ; คำว่างไม่ไปไหน (เดิม)
     (c) guard ของกฎ 109d (`e2e/sfui-26n-form-method.unit.spec.ts`) และกฎ 26/65d (`e2e/sfui-13-form-guard.unit.spec.ts`) **ไม่แก้** — `search-form` ยังเป็น `<form role="search">`
         ใน allow-list เดิมและมี `<Input type="search">` ตัวเดียว; ถ้า guard ล้มเพราะรูปแบบไฟล์เปลี่ยน builder หยุดและรายงาน (ไม่ขยาย allow-list เอง)

### Acceptance criteria (r67 — spec 09)
- ☑ #1015 AC-499 (SFUI-N4, กฎ 118a) unit Vitest `src/components/button.test.tsx` (render wrapper ของจริง): `isLoading` → ปุ่ม `aria-busy="true"` + `disabled` (**ล้มบน develop**);
  ไม่ส่งอะไร → `hasAttribute("aria-busy")` = false; `busy` → `aria-busy="true"` + `disabled` + children เดิม (ข้อความ/ไอคอนที่ส่งมายังอยู่ ไม่มี "กำลังดำเนินการ...") (**ล้มบน develop**);
  `aria-busy={true}` ที่ผู้เรียกส่ง + `isLoading` false → `"true"`; `aria-busy={false}` + `isLoading` → `"true"`; test เดิมของ AC-270/AC-487 ในไฟล์นี้ผ่าน
- ☑ #1015 AC-500 (SFUI-N4, กฎ 118b–e) (1) unit `src/sfui-n1-delete-button-label.test.tsx` (render `DeleteButton` ของจริง, action ค้าง): ทั้งแบบไอคอนและแบบมีข้อความ ระหว่างลบ ปุ่ม `aria-busy="true"` + disabled,
  `aria-label` เดิม (**ล้มบน develop**); action คืน error แล้ว → ไม่มี `aria-busy` และกดได้; (2) static ต่อใน `e2e/sfui-26-forms.unit.spec.ts`: ทุก `<Spinner` ใต้ปุ่มใน JSX ของ
  `src/**/*.tsx` (ไม่ใช่ `ui/`/test และไม่ใช่ตัว wrapper `src/components/button.tsx` ซึ่ง render `<Spinner` ใต้ `ShadcnButton` เอง) อยู่ใต้ element ชื่อ `Button` ที่ import จาก `@/components/button` และมี attribute `busy` หรือ `isLoading` + self-check fixture
  (`<Button>` ไม่มี `busy` ถูกจับ, import จาก `@/components/ui/button` ถูกจับ, มี `busy` ผ่าน) (**ล้มบน develop** ที่ `edit-address-modal.tsx:217-219`);
  (3) e2e ต่อใน `e2e/core-19c-delete-button-error.spec.ts` (ปุ่มลบใน `/cart` และ cart dropdown — route ของการลบหน่วง) และ `e2e/sfui-20-address.spec.ts` (`address-delete-button`):
  ระหว่างลบ `toHaveAttribute("aria-busy", "true")` + `toBeDisabled()`, จบแล้วไม่มี `aria-busy` (**ล้มบน develop**); (4) regression: `core-77-cart-label-error` (AC-176 — `nav-cart-link` ไม่มี `aria-busy`
  เมื่ออ่านล้ม), `core-72-cart-count-no-flash`, `flash-sale-fs16`, `flash-sale-fs19`, `fs-33-pdp-regular-price`, unit `core-28-promotion-error`, `fs-19-mobile-actions`, `core-77-cart-label-error` ผ่าน
- AC-501 (SFUI-N5, กฎ 119) ☑ #1012 (1) `e2e/sfui-mobile-390.spec.ts` ไม่มี `networkidle`: แต่ละหน้า `goto(path, { waitUntil: "domcontentloaded" })` แล้วรอ testid ของหน้านั้น `toBeVisible()`
  (builder เลือก testid ที่มีจริง เช่น checkout `submit-address-button`) + `document.fonts.ready` ก่อนวัด `scrollWidth`; เกณฑ์ AC-17 เดิม; รันในเครื่องบน prod build ที่ตั้ง
  `NEXT_PUBLIC_STRIPE_KEY` แบบ CI ด้วย `--repeat-each=5` ผ่าน (ผลใน `docs/evidence/r67/SFUI-N5-tests.txt`); (2) static ใหม่ `e2e/sfui-n5-networkidle.unit.spec.ts` (AST):
  รายชื่อไฟล์ `e2e/**/*.spec.ts` ที่เรียก `waitForLoadState("networkidle")` แบบที่นับตามกฎ 119 (ไม่มี timeout หรือมี timeout แต่ไม่มี `.catch`) = allow-list ที่เขียนไว้
  (10 ไฟล์ข้างบน — ไม่มี `sfui-mobile-390`) + self-check fixture (timeout + `.catch` ไม่ถูกนับ; ไม่มี timeout ถูกนับ; timeout อย่างเดียวถูกนับ) (**ล้มบน develop** — มี `sfui-mobile-390`)
- AC-502 (SFUI-N6, กฎ 120) ☑ #1014 (1) `docs/evidence/r67/SFUI-N6-tests.txt` ระบุบรรทัดที่ล้มและสาเหตุ — จาก HTML report ของ artifact `e2e-evidence-<i>` ของ run 51185457794 (ถ้ายังไม่หมดอายุ 14 วัน)
  หรือจากการทำซ้ำในเครื่อง (prod build, `--repeat-each=50`, ใส่โหลด CPU เช่นรัน shard อื่นพร้อมกัน) — red ก่อนแก้ถ้าทำซ้ำได้; (2) หลังแก้ `e2e/sfui-25a-manual-findings.spec.ts` ด้วยเงื่อนไขเดียวกัน
  `--repeat-each=50` ล้ม 0; (3) ถ้าสาเหตุ (ก): helper รอ hydrate ใหม่ใน `e2e/support/` ใช้กับทุกจุดที่คลิก `nav-search-button` ทันทีหลัง `goto` (grep: `core-15b`, `core-19a`, `core-70`, `core-75`,
  `sfui-3b`, `sfui-21-forms`, `sfui-25a`) และไฟล์เหล่านั้นผ่าน; ทำซ้ำไม่ได้และ artifact หมดอายุ → แก้ตาม (ก) แบบกันไว้ก่อน + บันทึกว่าไม่พิสูจน์สาเหตุ
- AC-503 (SFUI-N7, กฎ 121) ☑ #1009 static `e2e/sfui-n2-dead-code.unit.spec.ts`: ไม่มีฟังก์ชันอ่านไฟล์ของตัวเอง (import จาก `support/sfui-source.ts`); test AC-497 ยังยืนยันว่ารายการไฟล์มี
  `src/user-messages-thai.test.ts` และ `src/lib/data/cookies.ts` และ self-check เดิมผ่าน; `src/lib/data/cookies.ts` ไม่มีคำว่า `404` ใน comment ของ `sameSite` (static เพิ่มในไฟล์เดียวกัน); unit ที่ใช้
  `sfui-source.ts` (`sfui-baseline.unit.spec.ts`, `sfui-legacy*.unit.spec.ts`) ผ่าน
- AC-504 — **ไม่ใช้** (SFUI-N8 ไม่ทำ: Q-R67-2 = ก คงเดิม, owner 2026-12-23); เลขนี้ไม่นำไปใช้ซ้ำ
- ☑ #1021 AC-513 (SFUI-N9, กฎ 123a) unit Vitest ใหม่ `src/sfui-n9-search-page-parallel.test.ts` (render `SearchPage` ของจริงแบบ `core-120`; mock `getRegion`, `searchProductIds`, `listProducts`,
  `getCardFlashPrices`, `notFound`): `getRegion` เป็น promise ที่ยังไม่ resolve → `searchProductIds` ถูกเรียกแล้ว (**ล้มบน develop** — เรียกหลัง region); region = null → `notFound` ถูกเรียก;
  **region = null + `searchProductIds` reject** → `notFound` ถูกเรียก (error ที่ page throw คือของ `notFound` ไม่ใช่ error ของการค้น — ไม่เป็น 500) และไม่มี unhandled rejection
  (ดัก `process.on("unhandledRejection")` ระหว่าง test แล้วยืนยันว่าไม่ถูกเรียก); region มี + การค้น reject → error ของการค้นถูก throw ตามเดิม; `?q=` ว่าง → ไม่เรียก `searchProductIds`/`listProducts`; ids ว่าง → ไม่เรียก `listProducts`; ผลเรียงตามลำดับ ids เดิม
- ☑ #1021 AC-514 (SFUI-N9, กฎ 123b–c — Q-R67-4 = ก) e2e ใหม่ `e2e/sfui-n9-search-pending.spec.ts` (prod build, 375 และ 1280):
  `page.route` กั้น request ไป `/th/search?…q=` (ทั้ง RSC `_rsc` และ document) ด้วย promise ที่ test ปล่อยเอง (ไม่ใช้เวลาคงที่) แล้วส่งต่อ (`route.continue()`):
  (1) `/th/search` (รอ `search-query-input` hydrate) กรอกคำที่มีผล (seed: `shirt`) กด Enter → ภายใน 500 ms `search-submit` มี `aria-busy="true"` และ disabled (**ล้มบน develop** —
  `<form method="get">` ไม่มี state) → ปล่อย request → URL มี `q=shirt` + `search-results` มีสินค้า → `search-submit` ไม่มี `aria-busy`; (2) drawer: รอ `nav-search-button` hydrate → คลิก → พิมพ์ใน `search-input` + Enter → ภายใน 500 ms
  `search-drawer-pending` มองเห็นและ `search-input` ยังอยู่ (**ล้มบน develop** — drawer ปิดทันที) → ปล่อย request → URL `/th/search?q=` → drawer ปิด (`search-input` count 0);
  (3) no-JS (`javaScriptEnabled: false`): AC-60 (2) เดิมผ่าน (กรอก + submit → `/th/search?q=shirt` ด้วย GET) + หน้า `/th/search?q=shirt` มี `search-results` ที่มีสินค้า ≥ 1
  และไม่มี `products-list-loader` (HTML เต็ม ไม่ใช่ skeleton);
  (4) static: ไม่มีไฟล์ `src/app/[countryCode]/(main)/search/loading.tsx`, `search/page.tsx` ไม่ import `Suspense`, `search-form` ไม่ import `next/form`;
  guard 109d/26/65d เดิมผ่านโดยไม่แก้ (กฎ 123c);
  (5) regression: grep `search-input`, `search-query-input`, `search-submit`, `nav-search-button` ใน `e2e/` แล้วรันทุก spec ที่อ้าง (อย่างน้อย `sfui-25a-manual-findings` AC-79,
  `core-15b-search-drawer-error`, `core-70-unified-search`, `core-75-thai-substring-search`, `sfui-19c-search-pagination`, `sfui-5b-catalog`, `thai-ui-pages`)

### Non-functional (r67 — spec 09)
SFUI-N4 ไม่เพิ่ม render/request · SFUI-N9: เวลารอของหน้า /search ลดลงเท่าเวลาของ `getRegion` (ขนานกับการค้น) — ไม่เพิ่ม request; ไม่มี cache/infra ใหม่

### Test plan (r67 — spec 09)
unit Vitest: AC-499, AC-500 (1) · static (`test:e2e:unit`): AC-500 (2), AC-501 (2), AC-503 · e2e prod build + qa: AC-500 (3) · e2e ซ้ำ (`--repeat-each`): AC-501 (1), AC-502 ·
regression SFUI-N4: grep `aria-busy`, `isLoading=`, `cart-item-remove`, `product-delete-button`, `address-delete-button`, `sign-in-button` ใน `e2e/` แล้วรันทุก spec ที่อ้าง (CLAUDE.md) ·
SFUI-N9: unit AC-513 · static + e2e prod build + qa AC-514 (regression ตาม AC-514 (5))

### Tasks (r67 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N4 | ☑ #1015 `aria-busy` ทุกปุ่มกำลังโหลดผ่าน wrapper (`isLoading` + prop `busy`) + `DeleteButton`/`address-delete-button` ใช้ `busy` + static/e2e (กฎ 118) | `src/components/button.tsx` (+ `button.test.tsx`), `src/modules/common/components/delete-button/index.tsx`, `src/modules/account/components/address-card/edit-address-modal.tsx` (บรรทัด `:217-219`), `src/sfui-n1-delete-button-label.test.tsx`, `e2e/sfui-26-forms.unit.spec.ts`, `e2e/core-19c-delete-button-error.spec.ts`, `e2e/sfui-20-address.spec.ts` | ~25 LOC + ~180 test | AC-499, AC-500 | PR เอกสาร r67 | ✓ (ปุ่มลบ /cart + dropdown + สมุดที่อยู่ ที่ 375/1280 + accessibility snapshot ระหว่างลบ) |
| SFUI-N5 | ☑ #1012 (test-only) `sfui-mobile-390` เลิก `networkidle` → รอ element + fonts + guard allow-list networkidle (กฎ 119) | `e2e/sfui-mobile-390.spec.ts`, ใหม่ `e2e/sfui-n5-networkidle.unit.spec.ts` | ~20 + ~60 test | AC-501 | PR เอกสาร r67 | — |
| SFUI-N6 | ☑ #1014 (test-only) หาสาเหตุ flaky AC-79 จาก artifact/ทำซ้ำ แล้วแก้ตามสาเหตุ (กฎ 120) | `e2e/sfui-25a-manual-findings.spec.ts` (+ ถ้าสาเหตุ (ก): ใหม่ `e2e/support/hydration.ts` และจุดคลิก `nav-search-button` ใน `e2e/{core-15b-search-drawer-error,core-19a-nav-cart-search,core-70-unified-search,core-75-thai-substring-search,sfui-3b-sheet,sfui-21-forms}.spec.ts`) | ~10–40 test | AC-502 | PR เอกสาร r67 | — |
| SFUI-N7 | ☑ #1009 guard SFUI-N3 ใช้ตัวอ่านไฟล์กลาง + comment `cookies.ts` ไม่อ้าง 404 (กฎ 121) | `e2e/sfui-n2-dead-code.unit.spec.ts`, `e2e/support/sfui-source.ts` (export ตัวรวม), `src/lib/data/cookies.ts` (comment) | ~5 + ~20 test | AC-503 | PR เอกสาร r67 | — |
| SFUI-N8 | ✕ ไม่ทำ — Q-R67-2 = ก คงเดิม (owner 2026-12-23; กฎ 122) | — | — | ~~AC-504~~ | — | — |
| SFUI-N9 | ☑ #1021 หน้า /search: ค้นขนานกับ `getRegion` (404 เสมอเมื่อไม่มี region, `.catch` กัน unhandled) + feedback ทันทีหลัง Enter ด้วย `useTransition` ทั้งฟอร์มหน้า /search (คง `<form method="get">`) และ drawer ไม่ใช้ `loading.tsx` (กฎ 123; Q-R67-4 = ก) | `src/app/[countryCode]/(main)/search/page.tsx`, `src/modules/search/components/search-form/index.tsx` (เป็น client component), `src/modules/layout/components/search/index.tsx`, ใหม่ `src/sfui-n9-search-page-parallel.test.ts`, ใหม่ `e2e/sfui-n9-search-pending.spec.ts` (guard 109d/26 ไม่แก้) | ~40 LOC + ~200 test | AC-513, AC-514 | PR เอกสารนี้, SFUI-N4 (`busy`/`aria-busy` ของ wrapper), SFUI-N6 (AC-79 drawer → /search) | ✓ (/search + drawer ที่ 375/1280 ภายใต้ request หน่วง + ปิด JS) |

∥ ทั้งสี่ตัว SFUI-N4..N7 (ไม่มีไฟล์ร่วม; SFUI-N8 ไม่ทำ) และ ∥ task r67 ของ spec 01/06/07 · SFUI-N6 ถ้าแตะ `sfui-21-forms.spec.ts`/`core-19a` — ไม่มี task r67 อื่นแตะ ·
SFUI-N4 แตะ `edit-address-modal.tsx`/`delete-button` — ไม่มี task r67 อื่นแตะ ·
**SFUI-N9** ไม่ชนไฟล์กับ SFUI-N4 แต่ใช้ `busy`/`aria-busy` ของ wrapper (กฎ 118) และเปลี่ยนจังหวะปิด drawer ที่ AC-79 (`sfui-25a`, SFUI-N6) รอ → push หลัง SFUI-N4 + SFUI-N6 merge
(เริ่มงานในเครื่องได้ทันที) · SFUI-N9 × SFUI-N6: ถ้า SFUI-N6 แตะ `sfui-21-forms`/`core-19a`/`core-15b`/`core-70`/`core-75` (helper hydrate) ตัวที่ merge ทีหลัง sync แล้วรัน AC-514 (5) ซ้ำ ·
SFUI-N9 ไม่อยู่ใน closure `refund_email` (แตะ `app/(main)/search`, `modules/{search,layout}`, test/e2e ใหม่ — ไม่ใช่ pattern ใน `tools/ci/classify-changes.sh`; ถ้าแตะ `src/lib/*`
หรือ `src/components/*` เพิ่ม จะเข้า closure) ·
follow-up (owner 2026-12-23 บันทึกไว้ → **r68**: D1 = SFUI-N10, N-1 = SFUI-N11 (Q-R68-1 = ก), focus = SFUI-N12 (Q-R68-2 = ก), `core-50-nav-narrow` = ✕ — หัวข้อ "Follow-up r68"): (qa #1015 D1) `modules/account/components/address-card/edit-address-modal.tsx:171-175` `removeAddress`
ไม่มี `try/finally` → `deleteCustomerAddress` throw แล้ว `removing` ค้าง true: ปุ่ม `address-delete-button` ค้าง spinner + `aria-busy` (+ `disabled` หลัง SFUI-N4) และไม่มีข้อความ error
ต้อง reload (มีก่อน SFUI-N4) → แก้ด้วย `finally` + แสดง error ใต้ปุ่มแบบปุ่มลบอื่น (`DeleteButton` — กฎ 115) + e2e route ให้ action ล้ม ·
(qa #1021 N-1 — ปิด r67) ปุ่ม `search-submit` กว้างขึ้น 63.6 → 155px ระหว่าง pending (ข้อความ "กำลังดำเนินการ..." ของ `isLoading` ใน wrapper `Button`)
→ ช่อง `search-query-input` หดลงชั่วคราวจน navigation เสร็จ ·
(qa #1021 — ปิด r67) ค้นคำใหม่ด้วย JS แล้ว focus ไปอยู่ที่ `body` เพราะ input remount (`key={query}`) — เท่ากับทาง no-JS (โหลดหน้าใหม่); ผู้ใช้คีย์บอร์ดต้อง Tab กลับเข้าช่องเอง ·
e2e `core-50-nav-narrow` AC-145 ที่ 1280 ล้มในเครื่อง macOS (width ของ `nav-menu-button` ต่าง 1.27px — font ของเครื่อง) ทั้งบน develop; CI ผ่าน ·
SFUI-N4 และ SFUI-N7 อยู่ใน closure `refund_email` (`src/components/*`, `modules/common/*`, `src/lib/*` — กฎ 33 spec 07)
→ CI รัน pay-19 ·
**SFUI-N4 × feature**: บน `feature/xendit-payout` ปุ่มสมัคร affiliate ระหว่างอัปโหลดเอกสาร (`SubmitButton` + `UploadingLabel` — `register-upload.tsx:65-72`) disabled + spinner แต่ไม่ผ่าน
`isLoading` → ไม่มี `aria-busy` → task ฝั่ง feature **XP-N40** (spec 12) หลัง PR sync develop → feature ที่มี SFUI-N4; static AC-500 (2) **ไม่แดงบน PR sync** (spinner ของ `UploadingLabel`
อยู่ใน fragment ของไฟล์ตัวเอง ไม่อยู่ใต้ปุ่มใน JSX — grep บน `b51985a2`) · evidence `docs/evidence/r67/<TASK>/` (ผล test `docs/evidence/r67/<TASK>-tests.txt`)

### Open questions (r67 — spec 09)
- ~~**Q-R67-4**~~ = **ก** (owner 2026-12-23) → กฎ 123b, AC-514 · **เปลี่ยนกลไก (review #1017, 2026-12-23 — session หลักแจ้ง owner)**: เจตนาเดิมคง
  (spinner ที่ปุ่ม/drawer จนหน้าใหม่พร้อม, ไม่ใช้ `loading.tsx`) แต่ฟอร์มหน้า /search เปลี่ยนจาก `next/form` + `useFormStatus` เป็น `<form method="get">` เดิม + `useTransition`
  + `router.push` แบบเดียวกับ drawer — เพราะ `Form` ของ `next/form` ที่ action เป็น string ไม่มี React form action → `useFormStatus().pending` เป็น false ตลอด (ใช้ไม่ได้) ·
  คำถามเดิม (SFUI-N9) — feedback หลังกด Enter ค้นหา: owner สั่ง "เพิ่ม `loading.tsx`/Suspense" และให้ตรวจข้อขัด → **พบข้อขัด** (หัวข้อสาเหตุ SFUI-N9):
  (ก) **[แนะนำ]** ไม่ใช้ `loading.tsx` — สถานะ pending ฝั่ง client ตรงที่ผู้ใช้กด: หน้า /search ใช้ `Form` ของ `next/form` + ปุ่มอ่าน `useFormStatus` (spinner + `aria-busy` ผ่าน wrapper),
  drawer ใช้ `useTransition` แสดง spinner และปิดเมื่อหน้าใหม่พร้อม — ไม่มี JS ได้ HTML เต็มเหมือนเดิม, 404 คงเดิม; แลกกับ: ระหว่างรอยังเห็นหน้าเดิม (ไม่ใช่ skeleton ของหน้าใหม่) และ drawer ปิดช้าลง ·
  (ข) `search/loading.tsx` (skeleton grid ของ starter) ตามที่ review แนะนำ — เปลี่ยนเป็น skeleton ของหน้าใหม่ทันทีเมื่อมี JS; แต่ปิด JS แล้วค้าง skeleton (ผลค้นหาไม่ขึ้น — ขัดเจตนา GET form
  ที่ใช้ได้ไม่มี JS) และ region ไม่มีได้ 200 แทน 404 (บทเรียน CORE-23); drawer ต้องเปลี่ยนเป็น `Link`/prefetch ด้วยถึงจะเห็น skeleton ทันที ·
  (ค) Suspense เฉพาะส่วนผลค้นหา (หัวข้อ + ฟอร์มนอก Suspense, เช็ก region ก่อน → 404 คงเดิม) — มี JS เห็นหัวข้อ + skeleton ของผลทันที; ปิด JS เห็นฟอร์มแต่ผลค้าง skeleton
- ~~**Q-R67-2**~~ = **ก คงเดิม** (owner 2026-12-23) → SFUI-N8 ไม่ทำ, AC-504 ไม่ใช้ · คำถามเดิม — focus ring ของลิงก์ข้อความทั้งเว็บ: ตอนนี้ลิงก์ `<a>` ตอน focus ด้วยคีย์บอร์ดได้ outline สี brand โปร่ง 50% จาก base ของ shadcn (`globals.css:109`)
  qa #999 "มองเห็นได้แต่จาง" — (ก) คงเดิม (ค่าเริ่มของ shadcn; ไม่มี task) · (ข) **[แนะนำ]** เฉพาะลิงก์ `<a>`: outline ทึบ 2px สี `--ring` + offset 2px ใน `@layer base`
  (ปุ่ม/ช่องกรอกคง ring ของ shadcn) — ชัดขึ้นทั้งเว็บ แก้ที่เดียว ไม่แตะ `ui/*` แต่หน้าตาตอน Tab เปลี่ยนทุกหน้า (qa ทุกหน้าหลัก) · (ค) เปลี่ยน `outline-ring/50` เป็นทึบทั้งหมด
  (กระทบทุก element ที่ focus ได้ รวม Radix ที่มี ring ของตัวเอง — ซ้อนสองชั้นได้)

## Follow-up r68 — ลบที่อยู่ล้มแล้วปุ่มค้าง, ปุ่ม/focus ของหน้า /search ระหว่างและหลังค้น (2026-12-23 — owner "ทำรอบ r68 ต่อเลย")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก; Q-R68-1 = ก, Q-R68-2 = ก — owner 2026-12-23) · ตรวจบน develop `5917bca8` · ต่อจากกฎ 123 · AC-540–541, AC-545–546
(AC-542 = spec 06, AC-543–544 = spec 01; AC-515–519 และ AC-532–539 สงวนไว้ (feature/กันชน), AC-520–531 = ฝั่ง feature)
ที่มา: follow-up ท้าย Tasks r67 ของ spec นี้ — qa #1015 D1, qa #1021 N-1, qa #1021 (focus), `core-50-nav-narrow` ในเครื่อง macOS
Out of scope: เปลี่ยนข้อความ/ความกว้างของปุ่ม `isLoading` ทั้งเว็บ (wrapper `src/components/button.tsx` คงกฎ 20/105/118) · focus หลังค้นผ่าน drawer (Radix คืน focus ให้ `nav-search-button` เมื่อ drawer ปิด) ·
แก้ `src/components/ui/*` (กฎ 2–3)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `5917bca8`)
- SFUI-N10: `src/modules/account/components/address-card/edit-address-modal.tsx:171-175` `removeAddress` = `setRemoving(true)` → `await deleteCustomerAddress(id)` → `setRemoving(false)` ไม่มี `try/finally`
  → server action reject (request ของ action ล้ม/5xx — qa #1015 ใช้ route ตอบ 500) แล้ว `removing` ค้าง true: `address-delete-button` ค้าง spinner + `aria-busy` + `disabled` (กฎ 118b) ไม่มีข้อความ ต้อง reload ·
  **พบเพิ่ม**: `deleteCustomerAddress` (`src/lib/data/customer.ts:602-620`) คืน `Promise<void>` — `.catch` ของ SDK คืน `{ success: false, error }` ทิ้งไป → backend ตอบ error (4xx/5xx/401)
  แล้ว action **resolve เงียบ**: ปุ่มกลับมากดได้ ที่อยู่ไม่หาย และไม่มีข้อความบอก · ผู้ใช้ `deleteCustomerAddress` มีที่เดียว (grep `src/`) · แบบที่มีอยู่แล้ว: `DeleteButton`
  (`modules/common/components/delete-button/index.tsx:18-52` — `settleAction` + `actionErrorMessage` + `FieldError` `cart-item-remove-error`; spec 01 กฎข้อ 64, 68, 72) และ `actionFailure` (`src/lib/util/action-result.ts:19-33`)
- SFUI-N11: `src/modules/search/components/search-form/index.tsx:54` `<Button type="submit" isLoading={isPending}>` → wrapper (`src/components/button.tsx:29-33`) แทน children ด้วย Spinner + "กำลังดำเนินการ..."
  → qa #1021 วัด `search-submit` 63.6 → 155px ระหว่าง pending; `search-query-input` (flex ข้างปุ่ม — `className="flex gap-2"` `:36`) หดตามจน navigation เสร็จ
- SFUI-N12: `src/app/[countryCode]/(main)/search/page.tsx:69-74` `<SearchForm key={query} …>` (comment `:68` — ให้ช่อง uncontrolled ตรงกับ URL เมื่อ Back/Forward) → ค้นคำใหม่ด้วย JS
  แล้ว form remount, element ที่ focus อยู่ถูกถอด → `document.activeElement` = `body` (เท่ากับทาง no-JS ที่โหลดหน้าใหม่); Back/Forward ล็อกไว้ที่ `e2e/sfui-n9-search-pending.spec.ts:106-117`
- ✕ `e2e/core-50-nav-narrow.spec.ts:181` (AC-145 ที่ 1280) เทียบ `width` กับ baseline ที่วัดบน CI (`:32-39` — `nav-menu-button` 17px) ด้วย tolerance 1px; บนเครื่อง macOS
  font ที่ render ต่าง → 1.27px ล้ม ทั้งบน develop; CI (Linux — แหล่งค่าจริงตาม CLAUDE.md "computed style ที่ browser render จริง") ผ่านทุก run → **ไม่ตั้ง task**:
  ไม่ใช่ bug ของแอป/test (ขยาย tolerance = เลิกจับการเปลี่ยน class `small:` ตามกฎ 108d spec 01) — ถ้าล้มในเครื่อง macOS ข้อนี้ข้อเดียว ให้ยืนยันด้วย CI แล้วระบุใน PR

### What Medusa already gives us (r68 — spec 09)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลบที่อยู่ของลูกค้า | `sdk.store.customer.deleteAddress` (Store API `DELETE /store/customers/me/addresses/:id`) | ใช้ตามเดิม — แก้แค่การคืนผลของ server action เรา |
| ผล/ข้อความของ action ที่ล้ม | — (ของเรา: `actionFailure`, `settleAction`, `actionErrorMessage`, `FieldError` ของ shadcn) | ใช้ของเดิม — ไม่สร้าง helper ใหม่ |
| ปุ่มกำลังโหลดที่คงความกว้าง / focus หลัง client navigation | — (shadcn `Button`/`Spinner` ไม่มี; Next `router.push` ไม่จัด focus) | ปรับในไฟล์ของหน้า /search (ไม่แก้ wrapper ทั้งเว็บ, ไม่แก้ `ui/*`) — ใช้ `busy` ของ wrapper (กฎ 118a) + `Spinner` ของ shadcn ที่มีอยู่ (Q-R68-1/2 = ก) |

### Data model / Workflows / API routes
none (`deleteCustomerAddress` เป็น server action ของ storefront — ไม่มี route ใหม่)

### Business rules (r68 — spec 09)
124. (SFUI-N10) ลบที่อยู่ในสมุดที่อยู่ (`address-delete-button`):
     (a) server action `deleteCustomerAddress` คืน `ActionResult` (`{ ok: true }` | `{ error: "unauthorized" | "failed" }` ผ่าน `actionFailure` — แบบ `deleteLineItem` กฎข้อ 68 spec 01)
         แทน `void`; `revalidateTag` ของ customers เฉพาะเมื่อสำเร็จ (เดิม)
     (b) client: ผลจาก `settleAction(deleteCustomerAddress(id))` (reject → `"failed"`); ทุกทางที่ไม่สำเร็จ `removing` กลับเป็น false (ปุ่มไม่มี `aria-busy`, กดได้) และแสดงข้อความใต้ปุ่ม
         ด้วย `FieldError` (role="alert") testid `address-delete-error` = `actionErrorMessage(error, "ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")` (`unauthorized` → `SIGN_IN_AGAIN_MESSAGE`);
         กดลบอีกครั้งล้างข้อความก่อนส่ง; สำเร็จ → การ์ดหายตาม revalidate (เดิม) ไม่มีข้อความ
     (c) testid/ข้อความ "ลบ"/`busy` ระหว่างลบ (กฎ 118b, AC-487 (b), AC-500 (3)) คงเดิม; ไม่แตะฟอร์มแก้ที่อยู่ (`EditAddressForm`)
125. (SFUI-N11 — **Q-R68-1 = ก**, owner 2026-12-23) ระหว่าง pending ของฟอร์มหน้า /search (กฎ 123b1) ปุ่ม `search-submit` **กว้างเท่าตอนไม่ pending** และช่องไม่หด:
     (a) ใช้ `busy={isPending}` ของ wrapper `@/components/button` แทน `isLoading` — wrapper (`src/components/button.tsx:12-38`) ตอน `busy` ใส่แค่ `aria-busy="true"` + `disabled`
         และ render `children` ตามเดิม (**ไม่** render Spinner เอง — Spinner + "กำลังดำเนินการ..." มีเฉพาะทาง `isLoading`) → Spinner ต้องอยู่ใน children ที่ `search-form` ส่งเอง
     (b) children ระหว่าง pending = `Spinner` ของ shadcn (`aria-hidden="true"` + `motion-reduce:animate-none` ตามกฎ 115a–b; วางทับกลางปุ่ม เช่น `absolute` บนปุ่ม `relative`)
         + ข้อความ "ค้นหา" ใน element ที่ใส่ `text-transparent` (มองไม่เห็นแต่ยังกินความกว้างเท่าเดิมและเป็นชื่อปุ่ม) — ห้าม `invisible`/`hidden`/`sr-only`/`display:none` กับข้อความนี้
         (ตัดออกจากชื่อปุ่มหรือเปลี่ยนความกว้าง); ไม่ pending → children = "ค้นหา" ตามเดิม (Spinner ไม่ render)
     (c) ความกว้างของ `search-submit` และ `search-query-input` ระหว่าง pending ต่างจากก่อนกด ≤ 1px; ชื่อที่อ่านได้ของปุ่ม = "ค้นหา"; Spinner อยู่ใต้ `Button` ที่มี `busy` (กฎ 118c — static AC-500 (2) ผ่าน);
         ไม่แก้ wrapper และ `ui/*`; ปุ่ม `isLoading` อื่นทั้งเว็บคงข้อความ "กำลังดำเนินการ..." (กฎ 20/105)
126. (SFUI-N12 — **Q-R68-2 = ก**, owner 2026-12-23) ค้นคำใหม่ด้วย JS จากฟอร์มหน้า /search (กฎ 123b1): หลังหน้าใหม่ commit focus **ยังอยู่ที่** `search-query-input` และค่า = คำของ URL
     — ฟอร์มไม่ remount ด้วย `key={query}` (ถอด `key` ที่ `search/page.tsx:70`) แต่ sync ค่าของช่อง (uncontrolled) กับ `defaultValue` เมื่อคำของ URL เปลี่ยน — Back/Forward ช่องยังตรงกับ URL
     (`sfui-n9` `:106-117`) — หรือวิธีอื่นที่ผล e2e AC-546 เท่ากัน; โหลดหน้าครั้งแรกไม่ย้าย focus (ไม่ `autoFocus`); ทาง no-JS เดิม (AC-60); `isPending` ไม่ค้างหลัง navigation (AC-514 (1) เดิม)

### Acceptance criteria (r68 — spec 09)
- ☑ #1030 AC-540 (SFUI-N10, กฎ 124) unit Vitest ใหม่ `src/sfui-n10-address-delete-error.test.tsx`:
  (1) action (`deleteCustomerAddress` จริงจาก `@lib/data/customer`; mock `@lib/config` sdk + `@lib/data/cookies` + `next/cache` แบบ `pay-32-completed-cart.test.tsx`): `deleteAddress` reject `FetchError` 500 → `{ error: "failed" }`
  และ `revalidateTag` ไม่ถูกเรียก; 401 → `{ error: "unauthorized" }`; สำเร็จ → `{ ok: true }` + `revalidateTag` ถูกเรียก (**ล้มบน develop** — คืน `undefined`);
  (2) component (render `EditAddress` ของจริง, mock `deleteCustomerAddress`): reject → หลัง settle ปุ่มไม่มี `aria-busy` + enabled และ `address-delete-error` = `"ลบที่อยู่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"`
  (**ล้มบน develop** — ค้าง busy); resolve `{ error: "failed" }` → แบบเดียวกัน (**ล้มบน develop** — ไม่มีข้อความ); `{ error: "unauthorized" }` → ข้อความ = `SIGN_IN_AGAIN_MESSAGE` (import จาก `@lib/util/error-message`)
  และไม่เท่าข้อความ fallback; `{ ok: true }` → ไม่มี `address-delete-error`; กดซ้ำหลัง error ระหว่าง pending → ไม่มี `address-delete-error` และปุ่ม `aria-busy="true"`
- ☑ #1030 AC-541 (SFUI-N10, กฎ 124) e2e ต่อใน `e2e/sfui-20-address.spec.ts` (prod build, 375 และ 1280, ลูกค้าที่มีที่อยู่ 2 รายการผ่าน API): route POST ของ server action (header `next-action`) ตัวแรกหลังกด
  `address-delete-button` ตอบ 500 (แบบ `failed === 0` ของ `core-19c-delete-button-error.spec.ts:71`) → `address-delete-error` มองเห็น ข้อความ = ค่าคงที่จากโค้ด, ปุ่มไม่มี `aria-busy` และ enabled,
  จำนวน `address-container` เท่าเดิม (**ล้มบน develop** — ปุ่มค้าง busy); ปล่อย route แล้วกดอีกครั้ง → ข้อความหาย, จำนวนการ์ดลด 1; regression: test AC-487 (b)/AC-500 (3) ในไฟล์เดียวกัน
  และ `e2e/sfui-19-button-size.spec.ts` (addresses) ผ่าน
- ☑ #1033 AC-545 (SFUI-N11, กฎ 125) (1) e2e ต่อใน `e2e/sfui-n9-search-pending.spec.ts` AC-514 (1) (375 และ 1280, ช่วงที่ request ถูกกั้น):
  `boundingBox().width` ของ `search-submit` และ `search-query-input` ระหว่าง pending ต่างจากก่อนกด ≤ 1px (**ล้มบน develop** — 63.6 → 155); `expect(getByTestId("search-submit")).toHaveAccessibleName("ค้นหา")`
  ระหว่าง pending (หาด้วย testid แล้วตรวจชื่อ — ไม่หา element ด้วยข้อความ); `aria-busy="true"` + disabled เดิม; ใน `search-submit` ไม่มีข้อความ "กำลังดำเนินการ..." (`not.toContainText`);
  หลังปล่อย request ความกว้างเท่าเดิม และไม่มี Spinner ในปุ่ม; (2) unit ต่อใน `src/components/button.test.tsx` **ไม่ต้องแก้** (wrapper ไม่เปลี่ยน — AC-499 เดิมผ่าน);
  (3) static AC-500 (2) และ AC-487 (b) ผ่าน; regression ตาม AC-514 (5)
- ☑ #1034 AC-546 (SFUI-N12, กฎ 126) e2e ต่อใน `e2e/sfui-n9-search-pending.spec.ts` (375 และ 1280): หลังค้นคำใหม่ด้วย Enter
  และ `search-page-title` มีคำใหม่ → `document.activeElement` มี `data-testid="search-query-input"` และค่า = คำใหม่ (**ล้มบน develop** — `body`); พิมพ์ต่อได้ทันที (`keyboard.type` แล้วค่าต่อท้าย);
  step Back/Forward เดิม (`:106-117`) ผ่าน; no-JS AC-514 (3)/AC-60 (2) ผ่าน; regression ตาม AC-514 (5)

### Non-functional (r68 — spec 09)
none

### Test plan (r68 — spec 09)
unit Vitest: AC-540 · e2e prod build + qa: AC-541, AC-545, AC-546 · regression SFUI-N10: grep `address-delete-button`, `address-container` ใน `e2e/` แล้วรันทุก spec ที่อ้าง (CLAUDE.md) ·
SFUI-N11/N12: AC-514 (5) ทั้งชุด

### Tasks (r68 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N10 | ☑ #1030 ลบที่อยู่ล้มแล้วปุ่มไม่ค้าง + ข้อความใต้ปุ่ม; action คืน `ActionResult` (กฎ 124) | `src/lib/data/customer.ts` (`deleteCustomerAddress`), `src/modules/account/components/address-card/edit-address-modal.tsx` (`removeAddress` + `FieldError`), ใหม่ `src/sfui-n10-address-delete-error.test.tsx`, `e2e/sfui-20-address.spec.ts` | ~25 LOC + ~150 test | AC-540, AC-541 | PR เอกสาร r68 | ✓ (สมุดที่อยู่ 375/1280: ลบล้ม → ข้อความ + กดใหม่สำเร็จ; screen reader อ่าน alert) |
| SFUI-N11 | ☑ #1033 `search-submit` ระหว่าง pending กว้างเท่าเดิม: `busy` + Spinner กลางปุ่ม + "ค้นหา" `text-transparent` (กฎ 125; Q-R68-1 = ก) | `src/modules/search/components/search-form/index.tsx`, `e2e/sfui-n9-search-pending.spec.ts` | ~10 LOC + ~30 test | AC-545 | PR เอกสาร r68, CORE-N14 (ไฟล์ร่วม `sfui-n9`) | ✓ (/search 375/1280 ระหว่าง request หน่วง) |
| SFUI-N12 | ☑ #1034 focus คงที่ `search-query-input` หลังค้นคำใหม่ด้วย JS — ถอด `key={query}` + sync ค่ากับ URL (กฎ 126; Q-R68-2 = ก) | `src/app/[countryCode]/(main)/search/page.tsx` (`key`), `src/modules/search/components/search-form/index.tsx`, `e2e/sfui-n9-search-pending.spec.ts` | ~15 LOC + ~30 test | AC-546 | PR เอกสาร r68, CORE-N14, SFUI-N11 (ไฟล์ร่วม `search-form` + `sfui-n9`) | ✓ (/search 375/1280 ด้วยคีย์บอร์ดเท่านั้น + Back/Forward) |

SFUI-N10 ∥ ทุก task r68 (ไม่มีไฟล์ร่วม) · SFUI-N11 → SFUI-N12 ตามลำดับ (ไฟล์ร่วม `search-form/index.tsx` + `sfui-n9-search-pending.spec.ts`; ตัวที่ merge ทีหลัง sync แล้วรัน AC-514 (5) ซ้ำ) ·
ทั้งสองหลัง CORE-N14 (spec 01 — แก้ `expectHydrated` ใน `sfui-n9`) — เริ่มงานในเครื่องได้ทันที แต่ push หลัง dependency merge แล้ว sync ·
closure `refund_email` (กฎ 33 spec 07): SFUI-N10 อยู่ (`src/lib/data/customer.ts`) → CI รัน pay-19; SFUI-N11/N12 ไม่อยู่ (`modules/search`, `app/(main)/search`, e2e ที่ไม่อยู่ในรายการ — ถ้าแตะ `src/components/*`/`src/lib/*` เพิ่มจะเข้า) ·
evidence `docs/evidence/r68/<TASK>/` (ผล test `docs/evidence/r68/<TASK>-tests.txt`) ·
follow-up (ปิด r68 2026-12-23 → **r69** 2026-12-23: (1)–(2) = SFUI-N13 (Q-R69-1 = ข), (3) = CORE-N15 (spec 01), (4) ✕ บันทึกเฉยๆ — หัวข้อ "Follow-up r69"):
(1) (qa #1030) หลังลบที่อยู่ล้ม focus หลุดไป `body` — ปุ่ม `address-delete-button` ถูก `disabled` ระหว่างลบ (พฤติกรรมเดิมจาก AC-500 (3) / กฎ 118b) ผู้ใช้คีย์บอร์ดต้อง Tab กลับเอง;
ข้อความ `address-delete-error` ยังถูกอ่านผ่าน role alert ·
(2) (review #1034) กดปุ่ม `search-submit` เอง (เมาส์ หรือ Tab ไปที่ปุ่มแล้ว Enter) focus หลุดไป `body` เพราะปุ่ม `disabled` ระหว่าง pending (พฤติกรรมเดิม — นอก AC-546
ซึ่งครอบเฉพาะ Enter ในช่องค้นหา) · (1)–(2) เป็นเรื่องเดียวกัน (ปุ่มที่ `disabled` ระหว่างทำงานทำให้ focus หลุด) → อาจรวมเป็น task เดียวที่แก้ระดับ wrapper `src/components/button.tsx`
หรือแนวทางกลาง (เช่น `aria-disabled` แทน `disabled` ระหว่าง `busy`/`isLoading` หรือคืน focus หลังจบ) — กระทบปุ่มกำลังโหลดทั้งเว็บและกฎกันกดซ้ำ จึงต้องให้ owner ตัดสินถ้าทำ ·
(3) (nit review #1029 — spec 01 CORE-N13) `e2e/core-n13-cart-address.unit.spec.ts:12` cast ผ่าน `unknown` — ตอนนี้ import `cartAddress` ตรงได้ ·
(4) (nit review #1033) `aria-label` บน Spinner ที่ `aria-hidden` ใน `search-submit` ไม่มีผล — คงไว้ตาม pattern เดิมของ Spinner (บันทึกเฉยๆ ไม่ตั้ง task)

### Open questions (r68 — spec 09)
- ~~**Q-R68-1**~~ = **ก** (owner 2026-12-23) → กฎ 125, AC-545 · คำถามเดิม (SFUI-N11 — qa #1021 N-1): ระหว่างรอผลค้นหา ปุ่ม `search-submit` เปลี่ยนเป็น "กำลังดำเนินการ..." กว้าง 63.6 → 155px ทำให้ช่องค้นหดชั่วคราว — ต้องการแบบไหน:
  (ก) **[แนะนำ]** ปุ่มกว้างเท่าเดิม: แสดง spinner กลางปุ่มแทนข้อความ ชื่อที่ screen reader อ่านยังเป็น "ค้นหา" + `aria-busy` — ช่องไม่ขยับเลย แก้ในไฟล์ฟอร์มค้นหาที่เดียว
  แลกกับ: ปุ่มนี้ต่างจากปุ่มกำลังโหลดอื่นทั้งเว็บที่ขึ้นข้อความ "กำลังดำเนินการ..." ·
  (ข) คงคำ "ค้นหา" + spinner นำหน้า (แบบปุ่ม "ลบ" ในตะกร้า) — ปุ่มกว้างขึ้นราว 24px ช่องหดเล็กน้อย ·
  (ค) คงเดิม (ข้อความเดียวกับปุ่มกำลังโหลดทั้งเว็บ) — ยอมรับช่องหดชั่วคราว, SFUI-N11 ✕ ·
  ไม่เสนอ: เปลี่ยน wrapper ให้ทุกปุ่ม `isLoading` คงความกว้าง (กระทบปุ่มทั้งเว็บ + e2e ที่ assert "กำลังดำเนินการ..." — เกินขอบเขต follow-up)
- ~~**Q-R68-2**~~ = **ก** (owner 2026-12-23) → กฎ 126, AC-546 · คำถามเดิม (SFUI-N12 — qa #1021): ค้นคำใหม่จากช่องบนหน้า /search แล้ว focus หลุดไปที่ `body` (ผู้ใช้คีย์บอร์ดต้อง Tab กลับ) — ต้องการให้ focus ไปที่ไหน:
  (ก) **[แนะนำ]** คงอยู่ในช่องค้นหา (ค่า = คำใหม่) — ค้นต่อ/แก้คำได้ทันที เหมือนช่องค้นหาของเว็บทั่วไป; แลกกับ: screen reader ไม่ได้ยินหัวข้อผลใหม่อัตโนมัติ (ต้องอ่านต่อเอง) ·
  (ข) ย้ายไปหัวข้อผล "ผลการค้นหา "…"" — screen reader อ่านหัวข้อใหม่ทันที, Tab ครั้งถัดไปกลับเข้าช่อง; แลกกับ: ผู้ใช้ที่จะแก้คำต้อง Tab หนึ่งครั้ง ·
  (ค) คงเดิม (เท่ากับการโหลดหน้าใหม่แบบไม่มี JS) — SFUI-N12 ✕

## Follow-up r69 — focus หลุดเมื่อปุ่มกำลังโหลด, focus ช่องที่ผิดของฟอร์มซื้อกลุ่ม, hygiene ของ guard/comment (2026-12-23 — owner "ทำรอบ r69 แก้ focus หลุดเลย")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก; Q-R69-1 = ข, Q-R69-2 = ก) · ตรวจบน develop `4d71fc02` · ต่อจากกฎ 126 · AC-547–549, AC-551 (AC-550 = spec 01;
AC-515–519 และ AC-532–539 สงวนไว้, AC-520–531 = ฝั่ง feature)
ที่มา: follow-up ท้าย Tasks r68 ข้อ (1)–(2) (qa #1030, review #1034) · backlog "ปิดรอบ 58" (SFUI-27 `group-join.tsx`, ค่า `7rem`), "ปิดรอบ 59" (CORE-118 `7rem` ซ้ำ),
"ปิดรอบ 57" (review #757 N1/N3 — `LEGACY_SPINNER_PENDING`, comment ล้าสมัย)
Out of scope: focus หลังลบ**สำเร็จ** (การ์ด/แถวถูกถอดจาก DOM — Q-R69-2 = ก ยังไม่ทำ, เก็บ backlog) · `aria-disabled` แทน `disabled` (Q-R69-1 ทาง ก ไม่เลือก) · control ที่ไม่ผ่าน wrapper `@/components/button` (Select จำนวนในตะกร้า CORE-105, trigger ของ Radix,
`remove-discount-button` ที่ใช้ `@/components/ui/button`) · admin (`src/admin/` ใช้ `@medusajs/ui`) · ข้อความ/ความกว้างของปุ่ม `isLoading` (กฎ 20/105/125) · แก้ `src/components/ui/*` (กฎ 2–3)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `4d71fc02`)
- SFUI-N13: wrapper `src/components/button.tsx:25` ตั้ง `disabled={disabled || isLoading || busy}` → ปุ่มที่ถือ focus (คลิกด้วยเมาส์ใน Chromium หรือ Tab แล้ว Enter/Space) ถูก disable
  ระหว่างทำงาน → browser ถอด focus (`document.activeElement` = `body`) และเมื่อจบก็ไม่มีใครคืน — qa #1030 (`address-delete-button` ลบล้ม — `edit-address-modal.tsx:223`),
  review #1034 (`search-submit` — `search-form/index.tsx:68`) · ผู้ใช้ wrapper ที่ disable ระหว่างทำงาน: `isLoading=` 31 จุด (รวม `SubmitButton`
  `checkout/components/submit-button/index.tsx:30` ที่ส่งต่อ 11 จุด, ปุ่มจ่ายเงิน `payment-button` `:356`/`:413`, `order-pay/pay-buttons.tsx:49`/`:141`, `promptpay-payment` `:550`/`:594`)
  + `busy=` 4 จุด (`delete-button/index.tsx:75`/`:85`, `edit-address-modal.tsx:223`, `search-form/index.tsx:68`) — grep `isLoading=|busy=` ใน `src/` ที่ไม่ใช่ test ·
  test ที่ล็อก `disabled` ระหว่างทำงาน: e2e AC-500 (3) (`core-19c-delete-button-error`, `sfui-20-address`), AC-514/545 (`sfui-n9-search-pending`), AC-541; unit AC-499
  (`src/components/button.test.tsx`), AC-500 (1) (`sfui-n1-delete-button-label.test.tsx`), AC-540 (`sfui-n10-address-delete-error.test.tsx`), `core-27-add-to-cart-guard.test.ts` ฯลฯ
  (unit ตรวจ property `.disabled` — ไม่มี jest-dom) · Playwright `toBeDisabled()` นับ `aria-disabled="true"` ด้วย (docs `LocatorAssertions`) แต่ property `.disabled` ของ DOM ไม่นับ ·
  `admin-row-menu-return-focus` เป็นหน้า admin (`@medusajs/ui`) ไม่ผ่าน wrapper นี้ — ไม่กระทบ
- SFUI-N14: `src/modules/group-buy/components/group-page/group-join.tsx:239` `<form method="post" noValidate …>` ไม่มี `data-action-form` (ฟอร์มนี้ใช้ `useForm` ตรง ไม่ผ่าน `useActionForm`
  — comment `:63`) แต่ focus ช่องที่ผิดด้วย `form.setFocus`/`shouldFocus` (`:120`, `:152`) → selector `scroll-margin-top` ของกฎ 111 (`src/styles/globals.css:129-131`) ไม่ครอบ:
  ช่องที่ผิดอาจโดน header sticky บังแบบที่ AC-294 แก้ให้ฟอร์มอื่น · ค่า `7rem` มีสองที่: `globals.css:130` และ `scroll-mt-28` ของ notice หน้า login
  (`modules/account/templates/login-template.tsx:68`, unit `src/core-118-login-notice-scroll.test.tsx:74` ตรวจชื่อ class)
- SFUI-N15: `e2e/sfui-26-forms.unit.spec.ts:240-265` `LEGACY_SPINNER_PENDING` เป็น array ว่างแล้ว (ไฟล์ `src/modules/common/icons/spinner.tsx` ไม่มีแล้ว) แต่กลไก `legacyIcon` ยังอยู่ ·
  comment/ชื่อ test ที่ยังพูดถึง `common/components/input` (ถูกลบใน SFUI-26k) เหมือนยังมีอยู่: `src/styles/globals.css:152`, `e2e/sfui-5a-common.spec.ts:24` (ชื่อ test),
  `e2e/sfui-11-form-field.spec.ts:101`, `e2e/sfui-8-floating-label.spec.ts:14`, `e2e/sfui-8-floating-label.unit.spec.ts:7` (ไม่แตะ `e2e/affiliate-portal.spec.ts:273` — พื้นที่ของ `feature/xendit-payout`)

### What Medusa already gives us (r69 — spec 09)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ปุ่มกำลังโหลดที่ไม่ทำ focus หลุด | — (Medusa ไม่เกี่ยว; shadcn `Button` เป็น `<button>` ธรรมดา ไม่มีสถานะ pending — `src/components/ui/button.tsx:7` ใช้ `disabled:` อย่างเดียว) | ปรับใน wrapper `src/components/button.tsx` ที่เดียว (กฎ 118a เป็นที่ตัดสินสถานะ busy อยู่แล้ว) ไม่แก้ `ui/*` |
| scroll-margin ของช่องที่ focus | — (ของเรา: กฎ 111 + `useActionForm`) | ใช้ selector เดิม — แค่ใส่ attribute ที่ฟอร์มซื้อกลุ่ม |

### Data model / Workflows / API routes
none

### Business rules (r69 — spec 09)
127. (SFUI-N13 — **Q-R69-1 = ข**, owner 2026-12-23: คง `disabled` + คืน focus ให้ปุ่มเมื่อเสร็จ/ล้ม)
     ปุ่มของ wrapper `@/components/button` ที่อยู่ในสถานะ busy (`isLoading` หรือ `busy` — กฎ 118a) ไม่ทำให้ผู้ใช้คีย์บอร์ดเสีย focus:
     (a) คง `disabled` + `aria-busy="true"` ระหว่าง busy ตามกฎ 118 (กันกดซ้ำตาม CLAUDE.md เดิมทุกประการ — Enter/Space/คลิก/implicit submit ของฟอร์มไม่ทำงานเพราะปุ่ม disabled)
     (b) wrapper จำว่า**ปุ่มถือ focus ตอนเริ่ม busy** (อ่าน `document.activeElement === ปุ่ม` ทันทีที่ busy เปลี่ยน false → true
         — โค้ดของ #1043 อ่านใน `useLayoutEffect` คือ**หลัง** commit `disabled` ซึ่ง Chromium ยังไม่ทำ focus fixup ในจังหวะนั้น; พิสูจน์แล้วเฉพาะ Chromium ด้วย e2e AC-548
         (Playwright project chromium อย่างเดียว — Firefox/WebKit ยังไม่ตรวจ ถ้าถอด focus เร็วกว่า ผลแย่สุดเท่าก่อน SFUI-N13 คือไม่คืน focus)) แล้วเมื่อ busy จบ (true → false) คืน focus ให้ปุ่มด้วย `focus({ preventScroll: true })`
         **เฉพาะเมื่อ** ปุ่มยังอยู่ใน DOM, ไม่ `disabled` จากผู้เรียก และ focus ยังหลุดอยู่ (`document.activeElement` เป็น `body` หรือ `null`) — ผู้ใช้ย้าย focus ไปที่อื่นระหว่างรอ → ไม่ดึงกลับ;
         ปุ่มไม่ได้ถือ focus ตอนเริ่ม → ไม่ย้าย focus
     (c) ref ของผู้เรียก (object/function ref — เช่น `DialogTrigger asChild` ส่ง ref ผ่าน Slot) ยังได้ element ของปุ่ม; ไม่เพิ่ม prop ใหม่ที่ผู้เรียกต้องส่ง (call site 35 จุดไม่ต้องแก้);
         `asChild` ที่ไม่ busy ทำงานเดิม
     (d) ปุ่มที่ busy จบเพราะ unmount (navigation สำเร็จ, การ์ด/แถวถูกลบ) ไม่ทำอะไร (ไม่ throw) — focus หลังลบสำเร็จอยู่นอกขอบเขต (Q-R69-2 = ก)
     (e) คงกฎ 118 (`aria-busy`), 115 (Spinner `aria-hidden`), 20/105/125 (ข้อความ/ความกว้าง) และกลไก lock ของผู้เรียก (`useActionForm` `locked`, `addInFlight` ฯลฯ) — ไม่ถอด
128. (SFUI-N14) ฟอร์มซื้อกลุ่ม (`group-join.tsx`) อยู่ใต้ selector ของกฎ 111: `<form>` มี attribute `data-action-form=""` → ช่องที่ผิดที่ RHF focus ได้ `scroll-margin-top` เดียวกับฟอร์มอื่น;
     ค่าระยะของกฎ 111 และ notice หน้า login (CORE-118) มาจาก custom property ตัวเดียวใน `globals.css` (ชื่อ builder เลือก เช่น `--focus-scroll-margin: 7rem` ใน `:root`) —
     `globals.css` ใช้ `var(--…)` และ `login-template.tsx` ใช้ class `scroll-mt-(--…)` ของ Tailwind v4 แทน `scroll-mt-28`; computed `scroll-margin-top` เท่าเดิม (112px) ทั้งสองที่;
     พฤติกรรมอื่นของฟอร์มซื้อกลุ่ม (validation, `focusTick`, testid) เดิม
129. (SFUI-N15 — test/comment เท่านั้น) ถอดกลไก `LEGACY_SPINNER_PENDING`/`legacyIcon` ออกจาก `e2e/sfui-26-forms.unit.spec.ts` (guard ห้าม import icon spinner เดิมคงตรวจทุกไฟล์ใน `src/`);
     comment/ชื่อ test 5 จุดในสาเหตุ SFUI-N15 เขียนเป็นอดีต/ชี้ component ปัจจุบัน (เช่น "label ของช่องกรอก (`Field` + `Input` ของ shadcn)") — ไม่เปลี่ยน assert/พฤติกรรมของ test

### Acceptance criteria (r69 — spec 09)
- ☑ #1043 AC-547 (SFUI-N13, กฎ 127) unit Vitest ต่อใน `src/components/button.test.tsx` (render wrapper ของจริง; DOM ของ test ไม่ทำ focus fixup เอง → จำลองด้วย `button.blur()` ระหว่าง busy):
  (1) ปุ่มถือ focus → `busy` true → blur → `busy` false → `document.activeElement` = ปุ่ม (**ล้มบน develop**); แบบเดียวกันกับ `isLoading` และกับ `SubmitButton` ที่ `isLoading` จากภายนอก;
  ระหว่าง busy focus ไป `<input>` อื่น → จบแล้ว focus ยังอยู่ที่ input; ปุ่มไม่ได้ถือ focus ตอนเริ่ม → จบแล้ว `activeElement` ไม่เปลี่ยน; จบ busy แต่ผู้เรียกส่ง `disabled` → ไม่ focus;
  unmount ระหว่าง busy → ไม่ throw; function ref + object ref ของผู้เรียกได้ `HTMLButtonElement`; mutant (ถอดการคืน focus) ทำให้ข้อแรกล้ม
  (2) ระหว่าง busy ปุ่ม `disabled` + `aria-busy="true"` (AC-499 เดิมผ่านโดยไม่แก้); test เดิมของ AC-270/AC-487/AC-499 ในไฟล์นี้ และ AC-500 (1), AC-540 ผ่านโดยไม่แก้
- ☑ #1043 AC-548 (SFUI-N13, กฎ 127) e2e (prod build, 375 และ 1280) — action/request ถูกกั้นด้วย route ที่ test ปล่อยเอง:
  (1) ต่อใน `e2e/sfui-20-address.spec.ts`: focus `address-delete-button` ด้วยคีย์บอร์ด (`focus()` แล้ว `keyboard.press("Enter")`) โดย route POST server action ตัวแรกตอบ 500 (แบบ AC-541)
  → หลัง `address-delete-error` มองเห็น `document.activeElement` มี `data-testid="address-delete-button"` (**ล้มบน develop** — `body`); ระหว่างรอ (ก่อนปล่อย route) กด Enter และ Space
  อีกครั้ง → จำนวน request POST ที่มี header `next-action` = 1; ทำซ้ำด้วย `click()` ของเมาส์ → focus กลับที่ปุ่มเช่นกัน
  (2) ต่อใน `e2e/core-19c-delete-button-error.spec.ts`: ปุ่มลบแถวใน `/cart` ลบล้ม (route เดิมของไฟล์) ด้วยคีย์บอร์ด → focus กลับที่ปุ่มลบของแถวนั้น (**ล้มบน develop**)
  (3) ต่อใน `e2e/sfui-n9-search-pending.spec.ts`: Tab ไป `search-submit` แล้ว Enter (และอีกรอบด้วย `click()`) → ระหว่างกั้น `search-submit` `aria-busy="true"` + disabled (เดิม);
  ปล่อย request → หลัง `search-results` แสดง `document.activeElement` มี `data-testid="search-submit"` (**ล้มบน develop** — `body`); ระหว่างกั้นกด Enter ซ้ำ → request document/RSC ของ `/th/search?…q=` = 1;
  AC-546 (Enter ในช่อง → focus คงที่ช่อง) ผ่านโดยไม่แก้
  (4) regression: AC-500 (3), AC-541, AC-545, AC-546, ชุด AC-514 (5), `e2e/sfui-19-button-size.spec.ts`; grep `aria-busy`, `toBeDisabled`, `isLoading=` testid ของปุ่มที่แตะ (`sign-in-button`,
  `register-button`, `submit-address-button`, `save-button`, `cart-item-remove-button`) ใน `e2e/` แล้วรันทุก spec ที่อ้าง (CLAUDE.md) — ผลใน `docs/evidence/r69/SFUI-N13-tests.txt`
- ☑ #1042 AC-549 (SFUI-N14, กฎ 128) (1) e2e ต่อใน `e2e/sfui-27-focus-under-header.spec.ts` (prod build, 375): หน้ากลุ่มที่มีฟอร์มซื้อกลุ่ม (helper `teamGroup` ของ `support/group-buy.ts`)
  ส่งฟอร์มโดยช่องจำนวนผิด หลัง scroll ให้ช่องอยู่ใต้ header (วิธีเดียวกับ AC-294) → ช่องที่ focus และ label ของช่องมี `boundingBox().y` ≥ ขอบล่างของ header (**ล้มบน develop** ถ้าช่องโดนบัง —
  ถ้าบน develop ผ่านเพราะ RHF/browser เลื่อนให้เอง builder บันทึกผลวัดใน `docs/evidence/r69/SFUI-N14-tests.txt` และ (2) ยังต้องผ่าน); (2) static/unit: `<form>` ใน `group-join.tsx` มี `data-action-form`
  (render ของจริงต่อใน `src/modules/group-buy/components/group-page/group-join.test.tsx` — `hasAttribute`) (**ล้มบน develop**); (3) e2e: computed `scroll-margin-top` ของช่องในฟอร์ม `useActionForm` หนึ่งฟอร์ม (เช่น login) และของ notice
  `session_expired` หน้า login = `"112px"` ทั้งสองที่; static: `src/**` มี `7rem` ที่ประกาศ custom property เท่านั้น และไม่มี `scroll-mt-28`; unit `core-118-login-notice-scroll.test.tsx` ตรวจ class ใหม่;
  regression: AC-294 ทั้งไฟล์ `sfui-27-focus-under-header`, CORE-118 (`core-118-login-notice-under-header`), `group-buy-join`
- ☑ #1039 (train #1041) AC-551 (SFUI-N15, กฎ 129) static ต่อใน `e2e/sfui-26-forms.unit.spec.ts`: ไม่มีคำ `LEGACY_SPINNER_PENDING`/`legacyIcon` ใน source ของไฟล์ตัวเอง (อ่านด้วย `fs` แล้วประกอบคำจากชิ้นส่วนแบบกฎ 194c spec 01)
  และ guard เดิมยังจับ fixture ที่ import `@modules/common/icons/spinner` (self-check); static ใหม่ในไฟล์เดียวกัน: ไฟล์ใต้ `src/**` และ `e2e/**` ที่มีคำ `common/components/input`
  = allow-list `["e2e/sfui-13-form-guard.unit.spec.ts", "e2e/sfui-8-floating-label.unit.spec.ts"]` (guard ที่อ้างถึงการลบโดยตั้งใจ — บรรทัด `:7` ของไฟล์หลังต้องเขียนเป็นอดีต) (**ล้มบน develop** — 4 ไฟล์เกิน);
  `pnpm --filter storefront test:e2e:unit` ผ่านทั้งชุด

### Non-functional (r69 — spec 09)
SFUI-N13 ไม่เพิ่ม render/request (อ่าน `document.activeElement` ตอนเริ่ม/จบ busy เท่านั้น) · ไม่มี infra ใหม่

### Test plan (r69 — spec 09)
unit Vitest: AC-547, AC-549 (2) · static (`test:e2e:unit`): AC-549 (3) ส่วน static, AC-551 · e2e prod build + qa: AC-548, AC-549 (1)/(3) ·
regression SFUI-N13: AC-548 (4) — ปุ่มทั้งเว็บผ่าน wrapper จึงรัน spec ที่อ้างปุ่มเหล่านั้นทั้งหมด (ไฟล์ที่ต้องใช้ Stripe ระบุว่ารอ CI ถ้าไม่มี key)

### Tasks (r69 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N13 | ☑ #1043 ปุ่ม busy ไม่ทำ focus หลุด: คง `disabled` + wrapper คืน focus เมื่อ busy จบ (กฎ 127; Q-R69-1 = ข) | `src/components/button.tsx`, `src/components/button.test.tsx`, `e2e/{sfui-20-address,core-19c-delete-button-error,sfui-n9-search-pending}.spec.ts` | ~30 LOC + ~180 test | AC-547, AC-548 | PR เอกสาร r69 | ✓ (คีย์บอร์ดล้วน 375/1280: ลบที่อยู่ล้ม, ลบแถว /cart ล้ม, ปุ่มค้นหา; screen reader อ่านปุ่มหลังจบ) |
| SFUI-N14 | ☑ #1042 ฟอร์มซื้อกลุ่มมี `data-action-form` + ค่า scroll-margin ตัวเดียว (กฎ 128) | `src/modules/group-buy/components/group-page/group-join.tsx`, `src/styles/globals.css`, `src/modules/account/templates/login-template.tsx`, `src/core-118-login-notice-scroll.test.tsx`, `src/modules/group-buy/components/group-page/group-join.test.tsx` (ต่อ), `e2e/sfui-27-focus-under-header.spec.ts` | ~5 LOC + ~60 test | AC-549 | PR เอกสาร r69 | ✓ (ฟอร์มซื้อกลุ่ม 375: ช่องผิดไม่โดน header บัง) |
| SFUI-N15 | ☑ #1039 (train #1041) (test/comment) ถอด `LEGACY_SPINNER_PENDING` + comment `common/components/input` ล้าสมัย + guard (กฎ 129) | `e2e/sfui-26-forms.unit.spec.ts`, `src/styles/globals.css` (comment), `e2e/{sfui-5a-common,sfui-11-form-field,sfui-8-floating-label}.spec.ts`, `e2e/sfui-8-floating-label.unit.spec.ts` | ~−15 + ~30 test | AC-551 | PR เอกสาร r69 | — |

SFUI-N13 ∥ SFUI-N14 ∥ SFUI-N15 ยกเว้นไฟล์ร่วม: SFUI-N14 × SFUI-N15 (`src/styles/globals.css` — คนละบรรทัด `:126-131` กับ `:152`; ตัวที่ merge ทีหลัง sync) ·
SFUI-N13 แตะ wrapper ที่ทุกปุ่มใช้ → merge ท้ายสุดของ spec นี้ (e2e regression กว้างสุด) · closure `refund_email` (กฎ 33 spec 07): SFUI-N13 อยู่ (`src/components/*`) → CI รัน pay-19;
SFUI-N14/N15 ไม่อยู่ (`src/styles/*`, `modules/group-buy`, `modules/account`, e2e — `tools/ci/classify-changes.sh:71-75`) ·
× feature: wrapper ไม่เปลี่ยน API → ปุ่มฝั่ง feature (เช่น `SubmitButton` ของ XP-N40) ได้พฤติกรรมเดียวกันเมื่อ sync โดยไม่ต้องมี task ฝั่ง feature; guard AC-551 ตรวจ `e2e/**` ของ feature ตอน PR sync
(ถ้า feature มีคำ `common/components/input` ในไฟล์ของตัวเองต้องแก้บน feature ก่อน sync) · evidence `docs/evidence/r69/<TASK>/` (ผล test `docs/evidence/r69/<TASK>-tests.txt`) ·
**ผลจริง**: #1038 (spec) → train #1041 (SFUI-N15 #1039, CORE-N15 #1040) → SFUI-N14 #1042 → SFUI-N13 #1043 · CI flaky 0 ทุกตัว · qa ผ่าน SFUI-N13, SFUI-N14 · ปิด 2026-12-24 ·
follow-up (ปิด r69 2026-12-24 — ยังไม่มี task):
(1) (qa #1042 D1 — ต่ำ) ดับเบิลคลิกเร็วที่ "เลือกวิธีจัดส่ง" ขณะช่องจำนวนผิด → คลิกแรก focus ช่อง + หน้าเลื่อน 82px → คลิกที่สองตกที่ช่องเลือกที่อยู่ → listbox เปิด
(ข้อมูลไม่เปลี่ยน, Esc ปิดได้) — ผลทั่วไปของ scroll-margin กฎ 111 ·
(2) (review #1043 nit) การอ่าน focus ใน `useLayoutEffect` ยืนยันแค่ Chromium — Firefox/WebKit ยังไม่ตรวจ (แย่สุดเท่าก่อน SFUI-N13); ถ้อยคำกฎ 127 (b) แก้ให้ตรงโค้ดแล้วในเอกสารปิดรอบนี้ ·
(3) (review #1043 nit) PR body อ้างว่าปุ่มใน server component จะ hydrate เพิ่ม — ไม่จริง (ผู้ใช้ทุกจุดเป็น client อยู่แล้ว; บันทึกเฉยๆ); `asChild` + `isLoading` ไม่คืน focus (remount) — ยังไม่มี call site ·
(4) (qa #1043 N-1) กด Space ระหว่างรอทำให้หน้าเลื่อน (focus อยู่ `body`) → หลังคืน focus แบบ `preventScroll` ปุ่มอาจอยู่นอกจอ (ตามกฎ 127 (b)); N-2 = Q-R69-2 (focus หลังบันทึก/ลบสำเร็จ — backlog แล้ว);
N-3 404 ของ RSC prefetch `/th/products/*` ใน console ที่ 1280 หลังเพิ่มสินค้า (มีบน develop เดิม) ·
(5) (review #1042 nit) `labelBelowHeader` ใน e2e AC-549 (1) มีน้ำหนักน้อย (label เป็น sr-only); test AC-549 (3) ไม่ห่อ `step` ·
(6) (review #1040 nit — spec 01) guard AC-550 ตรวจเฉพาะ `e2e/*.spec.ts` ชั้นบน ไม่ครอบ `e2e/support/` (ยอมรับได้) ·
(7) × feature: PR sync develop → feature ต้องแก้ไฟล์ฝั่ง feature ให้ผ่าน guard AC-551 (คำ `common/components/input` เช่น `e2e/affiliate-portal.spec.ts:273`) และ AC-550 (`createPromotion` local)

### Open questions (r69 — spec 09)
- ~~**Q-R69-1**~~ = **ข** (owner 2026-12-23) → กฎ 127, AC-547–548, SFUI-N13 · คำถามเดิม (SFUI-N13 — qa #1030, review #1034): ปุ่มที่กำลังทำงาน (ลบ, ค้นหา, บันทึก, ชำระเงิน — ทุกปุ่มที่ขึ้น spinner) ถูก disable ทำให้ผู้ใช้คีย์บอร์ดเสีย focus ไปที่ `body` ต้องการแก้แบบไหน:
  (ก) ระหว่างทำงานใช้ `aria-disabled="true"` แทน `disabled` + wrapper กันคลิก/Enter/Space/การกด Enter ในช่องของฟอร์มเอง (`preventDefault` ใน `onClick`) + style `aria-disabled:` —
  focus ไม่หลุดเลย screen reader อยู่ที่ปุ่มตลอด (แบบ `isPending` ของ React Aria); แลกกับ: เปลี่ยนกลไกกันกดซ้ำของปุ่มกำลังโหลด 35 จุด **รวมปุ่มชำระเงิน**, unit ที่ตรวจ `.disabled` ~10 ไฟล์ต้องแก้,
  งานใหญ่ขึ้นเป็น 2 PR และต้องพิสูจน์กันกดซ้ำใหม่ทุกทาง ·
  (ข) **[แนะนำ]** คง `disabled` แบบเดิม แล้ว wrapper คืน focus ให้ปุ่มเมื่อทำงานเสร็จ ถ้าปุ่มถือ focus อยู่ตอนเริ่มและ focus ยังหลุดอยู่ — กันกดซ้ำเหมือนเดิม 100%, test เดิมไม่ต้องแก้,
  PR เดียวเล็ก; แลกกับ: **ระหว่างรอ** focus ยังหลุดชั่วคราว (screen reader อาจเงียบช่วงนั้น) แล้วกลับมาที่ปุ่มเมื่อเสร็จ/ล้ม ·
  (ค) แก้เฉพาะสองปุ่มที่เจอ (ลบที่อยู่, ค้นหา) ในไฟล์ของตัวเอง — ไม่แนะนำ: โค้ดซ้ำ ปุ่มอื่นยังหลุด ·
  (ง) คงเดิม — SFUI-N13 ✕
- ~~**Q-R69-2**~~ = **ก** (owner 2026-12-23) → ไม่ทำรอบนี้, เก็บใน backlog ของ ROADMAP · คำถามเดิม (นอกขอบเขต SFUI-N13): หลังลบ**สำเร็จ** การ์ดที่อยู่/แถวในตะกร้าหายไปพร้อมปุ่ม focus จึงไป `body` เช่นกัน — ต้องการไหม:
  (ก) **[แนะนำ]** ยังไม่ทำรอบนี้ (คงใน backlog) — ต้องเลือกปลายทางต่อหน้า (การ์ดถัดไป/หัวข้อ/ปุ่มเพิ่มที่อยู่) และ screen reader ได้ยินผลจากการ์ดที่หายอยู่แล้ว ·
  (ข) ทำ task เพิ่ม: focus ไปปุ่มลบของการ์ด/แถวถัดไป (ไม่มีแล้ว → หัวข้อของส่วนนั้น) ทั้งสมุดที่อยู่ `/cart` และ cart dropdown

## Follow-up r71 — test AC-549 ที่ตรวจสิ่งที่มองเห็น (2026-12-24 — owner "เริ่มเลย")
Status: accepted (owner 2026-12-24 ผ่าน session หลัก) · ตรวจบน develop `26d6d296` · ต่อจากกฎ 129 · AC-559 (AC-560–561 = spec 01, AC-562–563 = spec 06; 520–531 = feature)
ที่มา: follow-up ท้าย Tasks r69 ข้อ (5) (review #1042) — ผลคัดข้ออื่นของ r69 อยู่ใน ROADMAP "follow-up หลัง r69" (ผลต่อข้อ) และหัวข้อ "follow-up r71" bullet "✕ ปิดไม่ตั้ง task"
Out of scope: เปลี่ยนโค้ดแอป (test-only)

### สาเหตุ (ตรวจบน `26d6d296`)
`e2e/sfui-27-focus-under-header.spec.ts:134-143` (AC-549 (1)) ตรวจกรอบของ `label` ซึ่งเป็น sr-only (กฎ 107b — comment `:97`) จึงแทบไม่บอกอะไรเรื่อง "ผู้ใช้เห็นช่อง";
test AC-549 (3) (`:149-156`) ไม่ห่อ `step` → ไม่มีชื่อ step/ภาพใน HTML report แบบ test อื่นของไฟล์

### What Medusa already gives us / Data model / Workflows / API routes
none (test-only)

### Business rules (r71 — spec 09)
130. (SFUI-N16 — test-only) (a) AC-549 (1) ตรวจสิ่งที่มองเห็นแทน label sr-only: ช่องที่ focus และข้อความ error ของช่องนั้น (`group-selection-quantity-error`) มี `getBoundingClientRect().top` ≥ ขอบล่างของ header;
     ตัด `labelBelowHeader` (comment `:97` แก้ตาม); (b) ห่อ AC-549 (3) ด้วย fixture `step` (title ไม่มี body/ข้อมูลลูกค้า — กฎ 30d4 spec 07); assert/ค่าที่คาดอื่นเดิม

### Acceptance criteria (r71 — spec 09)
- ☑ #1056 (train #1060) AC-559 (SFUI-N16, กฎ 130) `e2e/sfui-27-focus-under-header.spec.ts`: (1) AC-549 (1) poll ได้ `{ inputBelowHeader: true, errorBelowHeader: true }` — `group-selection-quantity-error` render ใต้ช่อง
  (`group-join.tsx:344,357`) จึงแทบตามช่องเสมอ (review #1054): **หลักฐานหลักคือ mutant ในเครื่อง** (ไม่ commit): ลบ `data-action-form` (`group-join.tsx:240`) → test ล้ม
  (ถ้าไม่ล้มเพราะ browser เลื่อนให้เอง บันทึกผลแบบ AC-549 (1) เดิม — ผล mutant ทั้งสองทางต้องอยู่ใน evidence); (2) AC-549 (3) อยู่ใน `step` อย่างน้อย 1 ตัว และ assert เดิม; (3) test อื่นในไฟล์ผ่านโดยไม่แก้ — ผลใน `docs/evidence/r71/SFUI-N16-tests.txt`

### Test plan (r71 — spec 09)
e2e prod build (375): AC-559

### Tasks (r71 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N16 | ☑ #1056 (train #1060) (test-only) AC-549 (1) ตรวจช่อง + ข้อความ error ใต้ header แทน label sr-only + ห่อ AC-549 (3) ด้วย `step` (กฎ 130) | `e2e/sfui-27-focus-under-header.spec.ts` | ~0 + ~10 test | AC-559 | PR เอกสาร r71 | — |

∥ ทุก task r71 · ไม่อยู่ใน closure `refund_email` · × feature: ไม่แตะ ·
**ผลจริง**: #1054 (spec) → train #1060 (SFUI-N16 #1056 — sfui-27 รันผ่านใน CI) · ปิด 2026-12-24 ·
follow-up (ยังไม่มี task — ROADMAP "follow-up หลัง r71"): (review #1056) ตัวอ่าน `top(error)` เป็น strict locator — ถ้าวันหลังมี error หลายแถวต้องระบุแถว

### Open questions (r71 — spec 09)
none

## Follow-up r73 — ยืนยันก่อนลบที่อยู่ (2026-12-25 — owner อนุมัติจากผลทดสอบ)
Status: done (☑ SFUI-N17 #1074 ผ่าน train #1077 — ปิด r73 2026-12-25) · ตรวจบน develop `c6176bdb` · ต่อจากกฎ 130 · AC-576 (AC-566–575 = spec 01, 577–578 = spec 06, 579–580 = spec 04)
Goal (owner's words — ผ่าน session หลัก): "ลบที่อยู่ไม่ถามยืนยัน"
Out of scope: focus หลังลบสำเร็จ (Q-R69-2 = ก — backlog เดิม) · ยืนยันก่อนลบของ `/cart`/cart dropdown

### สิ่งที่พบจากโค้ด (`c6176bdb`)
`modules/account/components/address-card/edit-address-modal.tsx:223` ปุ่ม `address-delete-button` เรียก `removeAddress` (`:175-181`) ทันที; AlertDialog ของ shadcn **มีแล้ว** (`src/components/ui/alert-dialog.tsx`,
ใช้ที่ `modules/line/components/line-link/index.tsx:136-166`) → ไม่ต้อง `shadcn add`

### What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลบที่อยู่ | `deleteCustomerAddress` (ของเรา — SFUI-N10 เรียก Store API ของ Medusa) | use as-is |
| dialog ยืนยัน | — (storefront) shadcn `AlertDialog` ที่มีแล้ว | use as-is |

### Business rules (r73 — spec 09)
131. (SFUI-N17) ลบที่อยู่ต้องยืนยันก่อน:
     (a) `address-delete-button` เป็น `AlertDialogTrigger asChild` (ref ผ่าน Slot — กฎ 127c) เปิด `AlertDialogContent` testid `address-delete-dialog`: title "ลบที่อยู่นี้?", description มีบรรทัดที่อยู่ (`addressLines(address)[0]`)
         และ "ลบแล้วกู้คืนไม่ได้"; ปุ่ม `address-delete-cancel` ("ยกเลิก" — `AlertDialogCancel`) และ `address-delete-confirm` ("ลบ", variant `destructive`)
     (b) ยกเลิก/Esc → ไม่เรียก action, dialog ปิด focus กลับ `address-delete-button` (Radix); คลิกนอก dialog (overlay) → ไม่เรียก action และ dialog **คงเปิด**
         (พฤติกรรมของ Radix AlertDialog ตาม WAI-ARIA `alertdialog` — แก้ถ้อยคำตอนปิด r73 จาก "คลิกนอก → dialog ปิด"; session หลักตัดสิน, reviewer #1074 เห็นด้วย)
     (c) ยืนยัน → dialog ปิด แล้วเรียก `removeAddress` เดิม: busy/`aria-busy`/spinner อยู่ที่ `address-delete-button` ตามกฎ 118b, ล้ม → `address-delete-error` ใต้ปุ่มตามกฎ 124b,
         เสร็จ/ล้ม → คืน focus ให้ปุ่มตามกฎ 127 — กลไกเดิมไม่เปลี่ยน; **ลำดับ** (review #1067): กดยืนยันแค่ตั้ง flag "รอลบ" แล้วเริ่ม `removeAddress` ใน `onCloseAutoFocus` ของ `AlertDialogContent`
         (หลัง Radix คืน focus ให้ trigger) — ปุ่มจึงถือ focus ตอนเริ่ม busy (เงื่อนไขของกฎ 127b) ไม่ใช่ disabled ก่อน focus กลับ; กดยืนยันซ้ำเร็วๆ เรียก action ครั้งเดียว (flag + dialog ปิดแล้ว + ปุ่ม busy disabled)
     (d) testid/ข้อความ "ลบ" ของ `address-delete-button`, AC-487 (b), AC-500 (3), AC ของ SFUI-N10 (กฎ 124) และ SFUI-N13 (กฎ 127) คงเดิม — test ที่กดลบเพิ่มขั้นกด `address-delete-confirm`; ไม่แก้ `src/components/ui/alert-dialog.tsx`

### Acceptance criteria (r73 — spec 09)
- ☑ AC-576 (SFUI-N17, กฎ 131) unit render ของจริง `src/sfui-n17-address-delete-confirm.test.tsx`: คลิก `address-delete-button` → `address-delete-dialog` (role `alertdialog`) และ `deleteCustomerAddress` ไม่ถูกเรียก (ล้มบน develop);
  `address-delete-cancel` → ไม่เรียก; `address-delete-confirm` → เรียก 1 ครั้งด้วย id, ปุ่มการ์ด `aria-busy="true"` ระหว่างรอ; action คืน `{ error: "failed" }` → `address-delete-error` (กฎ 124b);
  e2e `e2e/sfui-n17-address-delete-confirm.spec.ts` (390 + 1280, ลูกค้ามีที่อยู่ 2 รายการ): กดลบ → Esc → `address-container` ยัง 2 และ focus อยู่ที่ `address-delete-button`; กดลบ → `address-delete-confirm` → เหลือ 1;
  คีย์บอร์ด: Tab ถึงปุ่ม → Enter → Tab ถึง `address-delete-confirm` → Enter → ลบได้; คีย์บอร์ด + `page.route` ให้ server action ลบตอบ 500 → `address-delete-error` และ
  `document.activeElement` = `address-delete-button` หลังเสร็จ (กฎ 127 ยังทำงานหลังยืนยัน — 131c); e2e เดิมที่อ้าง `address-delete-button` (grep `e2e/` เช่น SFUI-N4/N10/N13) เพิ่มขั้นยืนยันแล้วผ่าน

### Test plan / Tasks (r73 — spec 09)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| SFUI-N17 | ☑ #1074 (train #1077) AlertDialog ยืนยันก่อนลบที่อยู่ (กฎ 131) | `modules/account/components/address-card/edit-address-modal.tsx`, unit ใหม่, e2e ใหม่ + e2e เดิมที่กดลบ | ~40 + ~150 test | AC-576 | PR เอกสาร r73 | ✓ (390/1280 + คีย์บอร์ด) |

∥ ทุก task r73 · closure `refund_email`: ไม่อยู่ (`modules/account/*`) — ยกเว้น e2e support ที่แตะ · evidence `docs/evidence/r73/SFUI-N17/`

### Open questions (r73 — spec 09)
none — ทาง "dialog ปิดแล้วค่อยลบ" (คง busy/error/focus เดิมที่การ์ด) planner เลือกเพื่อคงกฎ 118b/124b/127 ตรงตัว; ทางแบบ LINE (dialog ค้างระหว่างลบ + error ใน dialog) ต้องเปลี่ยนกฎ 124b

## Follow-up หลัง r76 — spec 09 (r77 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review/qa r74–r76 ตอนปิดรอบ 2026-12-26 (develop `36cf4536`) · Status: done (☑ SFUI-N18..N21 #1136–#1161 ผ่าน train #1145 → #1152, #1152, #1162 — ปิด r77 2026-12-26) · กฎ 132–135 · AC-687–688, 695–697, 730–734

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| SFUI-N18 | ปุ่ม `isLoading` ทุกตัวกว้างขึ้นแบบ animate ~150ms หลังจบ loading (`ui/button` `transition-all` + `has-[>svg]:px-3`) → แก้ที่ wrapper `components/button.tsx` (ห้ามแก้ `ui/`); e2e ที่วัด layout ทันทีหลังกดอาจ flaky แบบ CORE-N37 (กฎ 134, AC-695–697) | review #1122 | — | ☑ #1143 (train #1152) |
| SFUI-N19 | footer: ชื่อ collection ยาว (ตัวเลขติดกัน) ไม่ตัดคำ ล้นแนวนอนที่ 320/390 → `break-words` (กฎ 132, AC-687) | qa #1117 | — | ☑ #1136 (train #1145 → #1152) |
| SFUI-N20 | `line-link/index.tsx` focus ของ `AlertDialog` ไม่เข้า dialog แบบเดียวกับที่ CORE-N33 พบ (ปุ่มยกเลิกไม่ใช่ `AlertDialogCancel`) (กฎ 133, AC-688) | review #1106 | — | ☑ #1137 (train #1145 → #1152) |
| SFUI-N21 | hygiene หน้าร้านหลัง r77: focus หลังยกเลิกเชื่อม LINE สำเร็จ (customer + affiliate), ปุ่มที่ import `ui/button` ตรง → wrapper (กฎ 134), comment/กฎ 134a เรื่อง `cn`, e2e `sfui-n18` `unrouteAll` ใน `finally`, comment `sfui-26g`, e2e `sfui-n19` ไม่พึ่งลำดับ `slice(0,6)`, flaky `pay-27` (j) (root cause Stripe 429 `lock_timeout`), e2e เปลี่ยน option แล้ว gallery เปลี่ยน (กฎ 135, AC-730–734) | review/qa #1136–#1140, #1143, #1152, #1154 | SFUI-N18, SFUI-N19, SFUI-N20 | ☑ #1161 (train #1162) |

### Business rules (follow-up หลัง r76 — spec 09)
132. (SFUI-N19 — qa #1117) ชื่อคำเดียวยาวใน footer (ชื่อ collection/หมวดหมู่ที่ admin ตั้ง เช่นตัวเลขติดกันจากข้อมูล e2e) ต้องตัดบรรทัดในคอลัมน์ของตัวเอง:
     `break-words` (`overflow-wrap: break-word`) ที่ grid คอลัมน์ลิงก์ของ `modules/layout/templates/footer/index.tsx` (track ของ `grid-cols-2`/`grid-cols-3` เป็น `minmax(0, 1fr)` อยู่แล้ว —
     ล้นเพราะข้อความไม่ตัด ไม่ใช่ track ขยาย จึงไม่ต้อง `min-w-0`); ลิงก์ collection มี testid `footer-collection-link`; ข้อความสั้นไม่เปลี่ยนการแสดงผล (font/ระยะของ AC-21 คงเดิม)
133. (SFUI-N20 — review #1106) AlertDialog ยกเลิกการเชื่อม LINE (`modules/line/components/line-link/index.tsx` — โปรไฟล์ร้านและ Profile ของ portal, spec 11 กฎ 18):
     (a) ปุ่ม `line-unlink-cancel` ("ไม่ยกเลิก") เป็น `AlertDialogCancel` → เปิด dialog แล้ว focus อยู่ที่ปุ่มนี้ใน dialog (ค่าเริ่มที่ปลอดภัยของ `alertdialog` — Radix focus Cancel ตอนเปิด);
         ยังปิดผ่าน `onOpenChange` เดิม (ระหว่างส่งปิดไม่ได้, `disabled` ระหว่างส่ง) — ปุ่มยืนยันคงเป็น `Button` `isLoading` (dialog ค้างระหว่างส่ง + error ใน dialog ตาม LINE-7)
     (b) ปุ่มเปิด `line-unlink-button` ไม่ใช่ `AlertDialogTrigger` (dialog อยู่ท้ายส่วน) → `onCloseAutoFocus` ของ `AlertDialogContent` `preventDefault` แล้ว focus ปุ่มเปิด
         (แบบ CORE-N33 — ไม่งั้น focus ตกที่ `body` เมื่อ focus เคยเข้า dialog); ไม่แก้ `src/components/ui/alert-dialog.tsx`; testid/ข้อความเดิมคงเดิม

### Acceptance criteria (follow-up หลัง r76 — spec 09)
- ☑ AC-687 (SFUI-N19, กฎ 132) e2e `e2e/sfui-n19-footer-long-collection.spec.ts`: สร้าง 4 collection ชื่อคำเดียว ≥ 30 ตัว (ตัวเลขติดกัน; > 3 = รายการ 2 คอลัมน์) → reload `/<cc>/shipping`
  จน footer มี `footer-collection-link` ชื่อนั้น (Data Cache — FS-17) → ที่ 320 และ 390: `document.documentElement.scrollWidth` = `innerWidth`, ขอบขวาลิงก์ ≤ viewport และชื่อตัด > 1 บรรทัด (ล้มบน develop)
- ☑ AC-688 (SFUI-N20, กฎ 133) unit render ของจริง `src/sfui-n20-line-unlink-dialog-focus.test.tsx` (actor customer + affiliate): เปิด → `document.activeElement` = `line-unlink-cancel` อยู่ใน `line-unlink-dialog`
  (role `alertdialog`; ล้มบน develop); ไม่ยกเลิก/Esc → ปิด ไม่เรียก action focus = `line-unlink-button`; ยืนยันแล้วล้ม → dialog คงเปิด error ใน dialog focus ยังอยู่ใน dialog;
  e2e `e2e/line-7-profile-link.spec.ts` ขั้นยกเลิกเชื่อม: คลิกปุ่ม → `line-unlink-cancel` focused → Escape → `line-unlink-button` focused → เปิดอีกครั้งแล้วยืนยันตามเดิม


### Business rules (follow-up หลัง r76 — spec 09)
134. (SFUI-N18 — review #1122) ปุ่มของ wrapper `src/components/button.tsx` ไม่ transition property ของ layout (padding/width/height/margin):
     (a) wrapper ส่ง class `transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,box-shadow,opacity]` ผ่าน `cn` (package `cn` ของ shadcn — แทน clsx + tailwind-merge; ถ้อยคำแก้โดย SFUI-N21 กฎ 135c)
         ทับ `transition-all` ของ `ui/button` (ห้ามแก้ `src/components/ui/button.tsx` — กฎ 2–3) — รายการ = สีชุดเดียวกับ `transition-colors` ของ Tailwind + `box-shadow` (ring ของ focus) + `opacity` (disabled);
         duration/timing คงค่าเดิมของ Tailwind (150ms); `transition-*` ที่ผู้เรียกส่งใน `className` ยังชนะ (ลำดับของ `cn`) และใช้กับ `asChild` ด้วย (class ส่งให้ลูกผ่าน Slot)
     (b) root cause: `has-[>svg]:px-3` ของ size default ทำให้ padding ระหว่าง loading (มี Spinner) = 12px แล้ว `transition-all` ค่อยๆ คืน 16px 150ms หลังจบ loading
         (ปุ่มกว้างขึ้นแบบ animate และช่องที่ถูก flex หดขยายชั่วคราว — CORE-N37); หลังแก้ padding เปลี่ยนทันทีทั้งตอนเข้าและออก loading
     (c) computed style อื่นของปุ่มทุกตัว (ขนาด, padding, สี, radius, ring, opacity, `transition-duration`) เท่า develop — ต่างแค่ `transition-property`; hover/focus ยังมี transition สี/ring

### Acceptance criteria (follow-up หลัง r76 — spec 09)
- ☑ AC-695 (SFUI-N18, กฎ 134a) unit `src/sfui-n18-button-transition.test.tsx`: ปุ่มปกติ/`isLoading`/`busy`/size sm + className/`asChild` ไม่มี class `transition-all` และมี class transition ของกฎ 134a
  (ล้มบน develop); `transition-none` ของผู้เรียกชนะ; `src/components/button.test.tsx` "DOM เท่ากับ Button ของ shadcn" เทียบโดยรวม class transition นี้ (ต่างกันที่เดียว)
- ☑ AC-696 (SFUI-N18, กฎ 134a–b) e2e `e2e/sfui-n18-button-loading-transition.spec.ts` (`sign-in-button` — login อีเมลสุ่ม, server action ถ่วง 600ms): computed `transition-property`
  ไม่มี `all`/property ของ layout และมี color/background-color/border-color/box-shadow/opacity, `transition-duration` 0.15s; ระหว่าง loading → จบ ไม่มี `transitionrun` ของ padding/width/height
  และ `padding-left` ทันทีที่ `aria-busy` หาย (MutationObserver ก่อน paint) = ค่าปกติ (ล้มบน develop: `transitionrun` ของ `padding-left`/`padding-right`)
- ☑ AC-697 (SFUI-N18, กฎ 134c) e2e เดียวกัน: hover → `transitionrun` ของ `background-color`; focus ด้วยคีย์บอร์ด → `transitionrun` ของ `box-shadow`; computed style ของ `[data-slot=button]`
  บน build จริง (/account, /store, /products/t-shirt, /cart ที่ 390/1280) เทียบ develop ต่างแค่ `transition-property`; e2e เดิมที่วัดปุ่ม (`sfui-19-button-size`, `sfui-26g`, `elementFromPoint` ADR-034 ฯลฯ) ผ่าน


### Business rules (follow-up หลัง r76 — spec 09, SFUI-N21)
135. (SFUI-N21 — hygiene หลัง r77; ไม่เปลี่ยนหน้าตา ยกเว้น focus ของ (a))
     (a) ยกเลิกการเชื่อม LINE สำเร็จ (`line-link/index.tsx` — customer และ affiliate) → ปุ่ม `line-unlink-button` จะหายหลัง `router.refresh` (focus เคยตกที่ `body`)
         → `onCloseAutoFocus` ของ dialog focus ข้อความสำเร็จ `line-link-success` (`Alert` ของ shadcn + `tabIndex={-1}` — อยู่ใน state จึงคงอยู่หลัง refresh และบอกผลของการกระทำ);
         ปิดแบบไม่ยกเลิก/Esc → focus ปุ่มเปิดตามกฎ 133b เดิม; ยืนยันแล้วล้ม → dialog คงเปิดตามเดิม
     (b) นอก `src/components/**` ไม่ import `Button` จาก `@/components/ui/button` ตรง — ใช้ wrapper `@/components/button` (transition ไม่รวม layout ตามกฎ 134; props อื่นส่งผ่าน
         ตรงตัวรวม `asChild`/`ref`) · `buttonVariants` (class ของลิงก์ที่หน้าตาเป็นปุ่ม) ยัง import จาก `ui/` ได้ (wrapper ไม่ export, ไม่ใช่ `<button>`) · wrapper เป็น client component —
         server component ที่ใช้ (`affiliate/layout`, `line-button`, `login`, `overview`) ส่งเฉพาะ props ที่ serialize ได้อยู่แล้ว
     (c) comment ใน `src/components/button.tsx` และถ้อยคำกฎ 134a เรียก `cn` ว่า package `cn` ของ shadcn (ADR-030 ข้อ 3) ไม่ใช่ tailwind-merge
     (d) e2e `sfui-n18-button-loading-transition` ถอด route ถ่วง server action ใน `finally` (assertion ล้มกลาง step แล้ว route ไม่ค้าง)
     (e) comment ใน `e2e/sfui-26g-discount-field-error.spec.ts` อธิบาย `transition-all` เป็นอดีต (ก่อนกฎ 134) — การรอ animation คงไว้เป็นตาข่าย
     (f) e2e `sfui-n19-footer-long-collection`: footer แสดง `slice(0, 6)` ของ `/store/collections` ที่ Medusa เรียง id ASC (ulid — เก่าก่อน) → หลังสร้าง collection อ่านรายการด้วย
         query เดียวกับ footer แล้วเลือกชื่อของ test ที่อยู่ใน 6 อันแรกจริง (collection ที่สร้างทีหลังเรียงต่อท้าย จึงดันออกไม่ได้) แล้วรอชื่อนั้นตรงตัว — ไม่อยู่ใน 6 อันแรก = ล้มทันทีพร้อมเหตุผล
     (g) flaky `pay-27-promptpay-amount-changed.spec.ts:400` (j) (CI #1152 shard 5): root cause = Stripe ตอบ 429 `lock_timeout` ให้ `GET /v1/payment_intents/<id>` ที่
         `authorizePromptPay` poll ระหว่าง Stripe ยังประมวลผล authorize ของ PI นั้น → `stripeApi` throw ใน callback ของ `expect.poll` → test ล้มทันที (15.5 วิ ไม่ถึง timeout ของ poll)
         → `stripeApi` (`e2e/support/stripe-api.ts`) ลอง **GET** ที่ได้ 429 ใหม่ 4 ครั้งเว้น 250/500/1000/2000ms (Stripe แนะนำให้ retry); POST ไม่ลองซ้ำ; status อื่นล้มทันที;
         ไม่แตะ assertion ของ pay-27 · ในเครื่องไม่มี Stripe key จริง (ทำซ้ำด้วย `--repeat-each` ไม่ได้) — พิสูจน์จาก log ของ CI
     (h) `ImageGallery` ของ PDP มี testid `variant-image-gallery` (กล่อง) และ `variant-image` + `data-image-id` (ต่อรูป) ให้ e2e ตรวจว่ารูปตาม variant ที่เลือก (`?v_id=`)

### Acceptance criteria (follow-up หลัง r76 — spec 09, SFUI-N21)
- ☑ AC-730 (SFUI-N21, กฎ 135a) unit render ของจริง `src/sfui-n20-line-unlink-dialog-focus.test.tsx` (customer + affiliate): ยืนยันสำเร็จ → dialog ปิด, `document.activeElement` = `line-link-success`
  และหลัง render ใหม่เป็นยังไม่เชื่อม (ปุ่มเปิดหาย) focus ยังอยู่ที่ข้อความสำเร็จ ไม่ใช่ `body` (ล้มบน develop — focus ไปปุ่มเปิดที่กำลังจะหาย) ·
  e2e `line-7-profile-link.spec.ts`/`line-8b-portal-profile-link.spec.ts` ขั้นยกเลิกเชื่อม: หลัง `line-link-button` ขึ้น `line-link-success` focused
- ☑ AC-731 (SFUI-N21, กฎ 135b–c) static unit `e2e/sfui-n21-button-wrapper.unit.spec.ts` (parse ด้วย TypeScript): นอก `src/components/**` ไม่มีไฟล์ import `Button` จาก `ui/button`
  (ล้มบน develop — 16 ไฟล์) + self-check (alias/หลายบรรทัดถูกจับ, `buttonVariants`/comment ไม่ถูกจับ) · unit/e2e เดิมของหน้าที่ปุ่มเปลี่ยน import ผ่าน
- ☑ AC-732 (SFUI-N21, กฎ 135d–f) e2e `sfui-n18-button-loading-transition`, `sfui-26g-discount-field-error`, `sfui-n19-footer-long-collection` ผ่าน (n19 เลือกชื่อจาก query ของ footer)
- ☑ AC-733 (SFUI-N21, กฎ 135g) unit `e2e/sec-1-stripe-key-out-of-trace.unit.spec.ts` (describe "SFUI-N21"): GET 429 `lock_timeout` 2 ครั้งแล้ว 200 → คืนผล (เรียก 3 ครั้ง);
  429 ทุกครั้ง → ล้มหลัง 5 ครั้งด้วย error เดิม (ไม่มี key); POST 429 → 1 ครั้ง; GET 404 → 1 ครั้ง (สองเคสแรกล้มบน develop) · guard SEC-1 เดิมผ่าน · pay-27 รัน CI (ต้องใช้ Stripe key)
- ☑ AC-734 (SFUI-N21, กฎ 135h) e2e ใหม่ `e2e/sfui-n21-pdp-variant-gallery.spec.ts` ที่ 390 และ 1280: สินค้า 2 สี 3 รูป (variant images) → เลือกแดง → `v_id` ของแดง และ gallery = รูปที่ 1;
  เปลี่ยนเป็นน้ำเงิน → รูปที่ 2–3; กลับเป็นแดง → รูปที่ 1

## Follow-up หลัง r77 — spec 09 (r78 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review r77 ตอนปิดรอบ 2026-12-26 (develop `eaf7201d`) · ยังไม่มีกฎ/AC — planner เขียนก่อนเริ่ม

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| SFUI-N22 | ทดสอบ `line-link-success` หลังยกเลิกเชื่อม LINE (กฎ 135a — `Alert` ของ shadcn มี `role="alert"` + ถูก focus) กับ screen reader จริง (VoiceOver macOS/iOS + NVDA) ทั้ง customer และ affiliate: อ่านซ้ำ 2 รอบหรือไม่ → ถ้าซ้ำ เสนอทาง (เช่นถอด `role="alert"` เมื่อ focus เอง) ให้ owner ตัดสินก่อนแก้ | review #1161 | — | ✕ ใน PR ปิดรอบ r78 (ปิดโดยไม่แก้ — owner ตัดสิน "ยอมรับ" 2026-12-26: ไม่ทดสอบกับ screen reader จริง; ผลกระทบสูงสุดคืออ่านข้อความสำเร็จซ้ำเฉพาะผู้ใช้ screen reader ตอนยกเลิกเชื่อม LINE ซึ่งเกิดไม่บ่อย) |
## Open questions
- ~~ADR-032 D1–D5~~ ตัดสินแล้ว (owner 2026-11-27): **รับตามข้อเสนอ** — D1 = ก, D2 = ก (placeholder เฉพาะเบอร์โทร/รหัสไปรษณีย์), D3 = ก (`*` อย่างเดียว ไม่ใส่ "(ไม่บังคับ)"),
  D4 = ก, D5 = ก; ความสูงช่อง 36px ตาม default ของ shadcn; เพิ่มกติกาการจัดวาง (กฎ 37, AC-37) — breakpoint ตาม class มาตรฐานของ Tailwind: คู่ช่องตั้งแต่ `md:` (owner 2026-11-27)
- ~~Q3~~ ตัดสินแล้ว (owner 2026-11-27): ตามข้อเสนอ — ช่องค้นหา/ตัวกรอง/ตัวเลือกและจำนวนบน PDP/จำนวนในตะกร้า/ช่องจำนวนต่อแถวของ group buy ไม่อยู่ในขอบเขต (allow-list กฎ 26)
- ~~Q4~~ ตัดสินแล้ว (owner 2026-11-27): error จาก server ราย field **ไม่ทำรอบนี้** — backlog หลัง v0.4.0 · **owner 2026-12-02 สั่งทำในรอบ 57** คู่กับ Q-R49-5/6 → หัวข้อ "ส่วนฟอร์ม react-hook-form + error ราย field (รอบ 57)", ADR-043
- ~~Q5~~ ตัดสินแล้ว (owner 2026-11-27): ทำแบบ stack แบบรอบ 44–45 ได้
- ~~Q1~~ ตัดสินแล้ว (owner 2026-11-26): **ยอมรับ** browser ขั้นต่ำของ Tailwind v4 (Safari 16.4+, Chrome 111+, Firefox 128+)
- ~~Q2~~ ตัดสินแล้ว (owner 2026-11-26): **งด release `develop → main`** ระหว่าง SFUI-2 merge จนถึง SFUI-6 merge (ยกเว้น hotfix); ทำงานแบบ stack ได้ (ดูหัวข้อ Tasks)

## Follow-up หลัง r78 — spec 09 (r79 — ปิดแล้ว 2026-12-27)
ที่มา: notes ของ qa r78 ตอนปิดรอบ 2026-12-26 · owner สั่ง 2026-12-27 "ทำ follow-up ต่อ"

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| SFUI-N23 | ปุ่มเลือก option บน PDP เรียงค่าแบบ string (เช่น 500/1000/2000 แสดงเป็น 1000, 2000, 500) — พฤติกรรมเดิม; ตรวจว่ามาจาก starter หรือของเรา แล้วเสนอการเรียง (ตาม `rank`/ลำดับ variant ของ Medusa หรือเลข) ให้ owner ตัดสินก่อนแก้ | qa #1166 | — | ☑ #1169 (train r79) (กฎ 136, AC-744–747) |
| SFUI-N24 | ปุ่มค่า option บน PDP ที่เป็นอักษรไทยล้วนยาวเท่ากัน (เช่น "แดง" ฿111 กับ "ฟ้า" ฿222) ได้ id ของ radio ซ้ำกัน → กด "ฟ้า" แล้วได้ราคาและ `v_id` ของ "แดง" (บั๊กเดิมก่อน r79) | qa #1169 (D2) | SFUI-N23 | ☑ #1170 (train r79) (กฎ 137, AC-748–750) |
### กฎ (follow-up หลัง r78 — spec 09)
136. (SFUI-N23 — owner 2026-12-27 "ตามที่แอดมินตั้ง แล้วตามตัวเลข") ลำดับค่าของ product option บนหน้าร้าน:
     (a) ที่มา: `OptionSelect` (`product-actions/option-select.tsx` — มาจาก starter) แค่ `option.values.map` → ลำดับตามที่ store API คืน ซึ่ง Medusa ไม่เรียงให้
         (Postgres ไม่การันตี — qa #1166 เห็น 1000, 2000, 500)
     (b) (review #1169 ทาง ก — ตามถ้อยคำ owner) เรียงด้วย helper `sortOptionValues` (`src/lib/util/option-value-order.ts`): ค่าที่มี `rank` ของ product option value
         เรียงตาม rank ก่อน (Medusa ≥ 2.16 — admin ลากเรียงที่ Settings > Product Options; rank 0 นับเป็น rank) → ค่าที่ไม่มี rank (null/undefined) อยู่หลังค่าที่มี rank:
         ถ้าค่าที่ไม่มี rank **ขึ้นต้นด้วยตัวเลขทุกค่า** (เลขอารบิกหรือเลขไทย เช่น 500/1000/2000, "2 ชิ้น"/"10 ชิ้น") → natural (`Intl.Collator("th", { numeric: true })` — 500 < 1000 < 2000);
         ไม่ใช่ทุกค่า (เช่น S/M/L ของสินค้า seed, ข้อความไทย, ตัวเลขผสมข้อความ) → คงลำดับที่ API คืน **ไม่เรียงตามตัวอักษร** (owner ไม่ได้ตัดสินให้เรียงข้อความ);
         rank เท่ากัน → คงลำดับที่ API คืน (sort แบบ stable); คืน array ใหม่ (ไม่ mutate prop)
     (c) ใช้ที่ `OptionSelect` (PDP desktop + mobile และฟอร์มซื้อกลุ่ม `/g/` — component เดียวกัน) เท่านั้น · ไม่แตะ `OptionsPicker` (ถูกซ่อนด้วย `hideOptionsPicker`
         ทุกจุดที่ใช้ — qa #1169 D1) · ตัวกรองที่เห็นจริงบน `/store` คือ facet ของ `store-refinements/option-refinements.tsx` (search index `sortBy: ["name:asc"]`)
         ยังเรียงตามชื่อ — แยกเป็น follow-up
     (d) `rank` มากับ field เริ่มต้น `*options.values` ของ `GET /store/products` และ `fields=*values` ของ `GET /store/product-options` — ไม่ต้องเพิ่ม fields
137. (SFUI-N24 — qa #1169 D2) id ของ radio ในปุ่มค่า option (`OptionSelect`) ต้องไม่ซ้ำกันแน่นอน:
     (a) ต้นเหตุ: id เดิมสร้างจาก `` `${name}-${value}` `` แล้วแทนอักขระที่ไม่ใช่ `A-Za-z0-9_-` ด้วย "-" → ค่าที่เป็นอักษรไทยล้วนและยาวเท่ากัน ("แดง"/"ฟ้า" = 3 อักขระ)
         ได้ id เดียวกัน (`options-<option id>-----`); ปุ่มเป็น native `<input type="radio">` + `<label htmlFor>` (ไม่ใช่ Radix) และ browser ผูก `htmlFor` กับ element
         แรกที่มี id นั้น → label ทุกปุ่มชี้ radio ตัวแรก กด "ฟ้า" แล้ว `onChange` ของ "แดง" ทำงาน (ราคา/`v_id`/ตะกร้าได้แดง)
     (b) id = `useId()` ของ `OptionSelect` ชุดนั้น + ลำดับปุ่ม (แนวเดียวกับ id ของฟอร์มอื่นในหน้าร้าน) → ไม่ซ้ำทั้งในชุดและข้ามชุด (PDP desktop + แถบมือถือ
         render พร้อมกัน, ฟอร์มซื้อกลุ่ม `/g/`) และไม่ขึ้นกับข้อความของค่า · `name`/`value` ของ radio, testid `option-button`/`product-options`/
         `group-options` คงเดิม · ในหน้าร้านไม่มีจุดอื่นที่สร้าง id จากข้อความด้วย regex แบบเดียวกัน (grep `src/`)

### Acceptance criteria (follow-up หลัง r78 — spec 09, SFUI-N23)
- ☑ AC-744 (SFUI-N23, กฎ 136b) unit `src/sfui-n23-option-value-order.test.tsx` (describe "sortOptionValues"): ไม่มี rank → 500, 1000, 2000 (และ "1 ชิ้น", "2 ชิ้น", "10 ชิ้น");
  rank ชนะตัวเลข (rank 0 นับ); rank null/undefined อยู่หลังแล้ว natural; rank เท่ากัน → คงลำดับ input; ไม่ mutate array เดิม, รับ null/undefined (ล้มบน stub ที่ไม่เรียง) ·
  ข้อความ (review #1169): S/M/L/XL ไม่มี rank → คงลำดับ input (ไม่ใช่ L, M, S, XL); ค่าไทย → คงลำดับ input; ตัวเลขผสมข้อความ → คงลำดับ input;
  rank บางค่า + ที่เหลือเป็นตัวเลข → rank ก่อนแล้ว natural; rank บางค่า + ที่เหลือเป็นข้อความ → rank ก่อนแล้วคงลำดับ input (5 เคสข้อความล้มบน helper เดิมของ PR)
- ☑ AC-745 (SFUI-N23, กฎ 136c) unit render ของจริงในไฟล์เดียวกัน: `OptionSelect` ปุ่ม `option-button` เรียง 500, 1000, 2000 และตาม rank เมื่อมี (prop เดิมไม่ถูกเรียง;
  ล้มบน develop — ได้ 1000, 2000, 500); S/M/L ไม่มี rank → S, M, L
- ☑ AC-746 (SFUI-N23, กฎ 136a–b) e2e ใหม่ `e2e/sfui-n23-option-value-order.spec.ts` ที่ 390 และ 1280: สินค้าของ test ที่ option มีค่า 1000/2000/500 ไม่มี rank → ปุ่มใน
  `product-options` เรียง 500, 1000, 2000 (ล้มบน develop — ได้ 1000, 2000, 500)
- ☑ AC-747 (SFUI-N23, กฎ 136b, d) e2e ไฟล์เดียวกัน: สินค้าอีกตัวตั้ง `ranks` `{ "2000": 0, "1000": 1 }` ผ่าน `POST /admin/product-options/:id` (validator
  `AdminUpdateProductOption.ranks` — ยืนยันค่าที่บันทึก: 500 = null) ก่อนเปิดหน้าครั้งแรก (PDP cache แคตตาล็อก 60 วิ — ADR-017) → ปุ่มเรียง 2000, 1000, 500
  (ล้มบน develop) · `afterAll` ลบสินค้าแล้วลบ option ของ test

### Acceptance criteria (follow-up หลัง r78 — spec 09, SFUI-N24)
- ☑ AC-748 (SFUI-N24, กฎ 137a–b) unit `src/sfui-n24-thai-option-id.test.tsx` render `OptionSelect` ของจริง (native radio + label — ไม่ mock) ค่า "แดง"/"ฟ้า":
  id ของ radio ไม่ซ้ำ, `label.control` ของแต่ละปุ่มคือ radio ของค่านั้น และคลิก label "ฟ้า" → `updateOption("opt_color", "ฟ้า")` (ล้มก่อนแก้ — id `options-opt_color-----` ซ้ำ)
- ☑ AC-749 (SFUI-N24, กฎ 137b) unit ไฟล์เดียวกัน: `OptionSelect` สองชุดที่ `name` เดียวกันในหน้าเดียว (เช่น PDP + แถบมือถือ) → id ทั้ง 4 ไม่ซ้ำ และ label แต่ละตัวชี้ radio
  ในปุ่มเดียวกัน (ล้มก่อนแก้ — id `x----` ซ้ำ 4 ตัว)
- ☑ AC-750 (SFUI-N24, กฎ 137a) e2e ใหม่ `e2e/sfui-n24-thai-option-id.spec.ts` ที่ 390 และ 1280: สินค้าของ test option "สี" ค่า แดง (฿111) / ฟ้า (฿222) → กด ฟ้า → แดง → ฟ้า
  แต่ละครั้ง `v_id` ใน URL = variant ของสีนั้น, `product-price` `data-value` = ราคาของสีนั้น และปุ่มนั้นถูกเลือก (ล้มก่อนแก้ — กดฟ้าได้ `v_id` ของแดง) ·
  `afterAll` ลบสินค้าแล้วลบ option ของ test

## Follow-up หลัง r79 — spec 09 (r80 — ปิดแล้ว 2026-12-27)
ที่มา: notes ของ review/qa r79 ตอนปิดรอบ 2026-12-27 · ยังไม่มีกฎ/AC — planner เขียนก่อนเริ่ม

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| SFUI-N25 | ตัวกรองตัวเลือกบน `/store` (`store-refinements/option-refinements.tsx` — facet จาก search index `sortBy: ["name:asc"]`) ยังเรียงแบบ string (500/1000/2000 → 1000, 2000, 500) ต่างจาก PDP (กฎ 136) → เสนอวิธีให้ owner ตัดสิน (ใช้กฎ 136 ฝั่งหน้าร้าน / `rank` ใน index) — owner 2026-12-27 "เรียงตัวเลขอย่างเดียว" (กฎ 139, AC-756–758) | qa #1169 D1, กฎ 136c | SFUI-N23 | ☑ #1172 (train r80) (กฎ 139, AC-756–758) |
| SFUI-N26 | hygiene หลัง SFUI-N23/N24: (1) ค่าทศนิยมเรียงผิด (`1, 1.5, 1.25` — collator numeric เทียบทีละช่วง) (2) e2e `sfui-n24` ตรวจปุ่มที่เลือกด้วย class `border-primary` → `toBeChecked()` (3) seed `t-shirt`/`sweatshirt` ไม่ตั้ง `ranks` ทำให้หน้าร้านแสดง L, M, S → ตั้ง ranks ใน seed | review #1169/#1170, qa #1170 | SFUI-N24 | ☑ #1173 (train r80) (กฎ 138, AC-752–755) |

### กฎ (follow-up หลัง r79 — spec 09, SFUI-N26)
138. (SFUI-N26 — review #1169/#1170, qa #1170; hygiene หลังกฎ 136–137) ลำดับค่า option และ test ที่เกี่ยวข้อง:
     (a) แก้กฎ 136b เฉพาะกรณีค่าที่ไม่มี rank **ขึ้นต้นด้วยตัวเลขทุกค่า**: เรียงตาม **ค่าตัวเลขจริง** ของส่วนตัวเลขนำหน้า (เลขอารบิก/เลขไทย ๐–๙ ปนกันได้
         และทศนิยมแบบจุด เช่น 1 < 1.25 < 1.5, "๑.๕" < "๒" < "10") แล้วจึงใช้ `Intl.Collator("th", { numeric: true })` เป็นตัวตัดสินรองเมื่อค่าตัวเลขเท่ากัน
         ("2 กล่อง" < "2 แพ็ก") — เดิม collator numeric เทียบทีละช่วงตัวเลข จึงได้ 1, 1.5, 1.25 · กติกาอื่นของกฎ 136b คงเดิมทั้งหมด (rank ก่อน, ค่าที่ไม่มี rank
         ที่มีข้อความปน → คงลำดับ API, stable, ไม่ mutate) · ไม่รองรับตัวคั่นหลักพัน ("1,000" อ่านเป็น 1 — เหมือนก่อนแก้)
     (b) e2e `sfui-n24-thai-option-id.spec.ts` ตรวจปุ่มที่เลือกที่ radio ซึ่ง label `option-button` ผูกด้วย `for` (`toBeChecked()`/`not.toBeChecked()`
         + `toHaveValue(<ค่าของปุ่ม>)`) แทน class `border-primary` ของ label — ถ้า id ซ้ำ (บั๊กกฎ 137a) label ชี้ radio ของอีกค่า value จะไม่ตรง
     (c) `seed.ts` ตั้ง `rank` ของค่า "ขนาด" ของสินค้าตัวอย่างตามลำดับใน `values` (t-shirt S=0/M=1/L=2, sweatshirt M=0/L=1) → หน้าร้านแสดง S, M, L
         (เดิมไม่มี rank ค่าข้อความคงลำดับที่ API คืน — เห็น L, M, S); Medusa 2.23.1 รับ `ranks` ใน type `CreateProductOptionDTO` แต่
         `normalizeCreateProductInput` ของ product module ทิ้งค่าเมื่อสร้าง option พร้อมสินค้า → ตั้งด้วย `updateProductOptionsWorkflow`
         (`{ selector: { id }, update: { ranks } }` — แบบเดียวกับ `POST /admin/product-options/:id`) หลัง `createProductsWorkflow` เฉพาะสินค้าที่ seed เพิ่งสร้าง;
         สินค้าที่มีอยู่แล้วไม่แตะ (spec 01 กฎข้อ 17) → ร้านที่ seed ไว้ก่อนแก้ต้องให้แอดมินตั้ง rank เอง (Settings > Product Options)

### Acceptance criteria (follow-up หลัง r79 — spec 09, SFUI-N26)
- ☑ AC-752 (SFUI-N26, กฎ 138a) unit `src/sfui-n26-option-value-order.test.ts`: ทศนิยม 1.5/1/1.25 → 1, 1.25, 1.5 และ 10/2.75/0.5 → 0.5, 2.75, 10; ทศนิยมตามด้วยหน่วย;
  เลขไทย (๑๐/๑.๕/๒/๑.๒๕ → ๑.๒๕, ๑.๕, ๒, ๑๐) และปนเลขอารบิก; ค่าตัวเลขเท่ากัน → collator ตัดสินรอง; rank ก่อน/ข้อความปนคงลำดับ API ยังเดิม
  (4 ใน 5 เคสล้มบน helper เดิม — ได้ 1, 1.5, 1.25) · unit เดิม `sfui-n23-option-value-order`/`sfui-n24-thai-option-id` ผ่านไม่แก้
- ☑ AC-753 (SFUI-N26, กฎ 138b) e2e `e2e/sfui-n24-thai-option-id.spec.ts` (390 + 1280) ผ่านด้วยการตรวจ radio (`toBeChecked` + `toHaveValue`) ทุกครั้งที่กด ฟ้า → แดง → ฟ้า
  ไม่มีการอ้าง class `border-primary`
- ☑ AC-754 (SFUI-N26, กฎ 138c) integration `integration-tests/http/seed.spec.ts` ("AC-754 ranks the size values…"): rank ของค่า "ขนาด" = `{ t-shirt: { S: 0, M: 1, L: 2 },
  sweatshirt: { M: 0, L: 1 } }` (ล้มก่อนแก้ — null ทุกค่า; ส่ง `ranks` ใน `createProductsWorkflow` ตรงๆ ก็ยัง null) · test อื่นของไฟล์ (รวม AC-30 รันซ้ำไม่สร้างเพิ่ม) ผ่าน
- ☑ AC-755 (SFUI-N26, กฎ 138c) e2e ใหม่ `e2e/sfui-n26-seed-option-order.spec.ts` (390 + 1280, อ่านอย่างเดียว): PDP `t-shirt` ปุ่ม `option-button` = S, M, L และ `sweatshirt` = M, L
  บน DB ที่ seed ใหม่ (ล้มเมื่อล้าง rank — ได้ L, M, S)

### กฎ (follow-up หลัง r79 — spec 09, SFUI-N25)
139. (SFUI-N25 — owner 2026-12-27 "เรียงตัวเลขอย่างเดียว" = ทางกฎ 136 ฝั่งหน้าร้าน ไม่ใช้ `rank`) ลำดับค่าในตัวกรองตัวเลือกของ `/store`
     (`store-refinements/option-refinements.tsx`):
     (a) ที่มา: facet `option_values` ของ search index (`@medusajs/search-postgres` — `apps/backend/src/search/product.ts`) คืนแค่ค่า `"<option>:<ค่า>"` กับจำนวน
         ไม่มี `rank`/id และรวมค่าของ option ชื่อเดียวกันจากหลายสินค้า (option ที่สร้างพร้อมสินค้าเป็น exclusive — rank ของแต่ละสินค้าขัดกันได้);
         หน้าร้านเรียงด้วย `sortBy: ["name:asc"]` ของ `useRefinementList` แบบ string → 1000, 2000, 500
     (b) `groupItems` เรียงค่าในแต่ละกลุ่ม (option) แยกกันด้วย `sortOptionValues` เดิม (กฎ 136b ส่วนที่ไม่มี rank — ส่งชื่อค่า ไม่ส่ง rank): ค่าในกลุ่ม
         **ขึ้นต้นด้วยตัวเลขทุกค่า** → natural (500 < 1000 < 2000, "2 ชิ้น" < "10 ชิ้น"); ไม่ใช่ทุกค่า (S/M/L, ข้อความไทย, ผสม) → คงลำดับฐาน `name:asc` เดิม
         (ไม่เหมือน PDP ที่คงลำดับ API — facet ไม่มีลำดับ API ให้คง); ลำดับกลุ่ม, `value` ที่ใช้ `refine`, `count`, `isRefined` และ chip ของ `current-refinements` คงเดิม
     (c) ไม่แก้ search index/backend (ไม่ต้อง reindex) และไม่แก้ helper `option-value-order.ts` (ผลของการแก้ทศนิยมใน SFUI-N26 ตามมาเอง)

### Acceptance criteria (follow-up หลัง r79 — spec 09, SFUI-N25)
- ☑ AC-756 (SFUI-N25, กฎ 139b) unit `src/sfui-n25-store-facet-order.test.ts` (`groupItems`): `ความจุ:1000/2000/500` → 500, 1000, 2000; `แพ็ก:10 ชิ้น/2 ชิ้น` → 2 ชิ้น, 10 ชิ้น
  (ล้มบน develop — ได้ลำดับฐาน); `ขนาด:L/M/S` → L, M, S และค่าผสม `1000/500/Free` → คงลำดับฐาน
- ☑ AC-757 (SFUI-N25, กฎ 139b) unit ไฟล์เดียวกัน: หลายกลุ่ม (ขนาด/ความจุ/สี) เรียงแยกกัน ลำดับกลุ่มคงเดิม; หลังเรียง `value` (`"<option>:<ค่า>"`), `count`, `isRefined`
  ติดไปกับค่าของตัวเอง (ล้มบน develop เฉพาะส่วนลำดับ)
- ☑ AC-758 (SFUI-N25, กฎ 139a–b) e2e ใหม่ `e2e/sfui-n25-store-facet-order.spec.ts` ที่ 390 และ 1280: สินค้าของ test (tag ของ run) option "ความจุ" 1000/2000/500 + "ขนาด" S/L
  → กรองด้วย tag แล้วรอ index (`toPass` — ไม่ใช้ `networkidle`) → ปุ่ม `option-refinement` ของ "ความจุ" เรียง 500, 1000, 2000 และ "ขนาด" L, S (ล้มบน develop — ได้ 1000, 2000, 500)
  · `afterAll` ลบสินค้า, option และ tag ของ test
