# 01 Core commerce — สิ่งที่ Medusa v2 มีให้เราอยู่แล้ว

สถานะ: in-progress (ปิดรอบ 37 2026-11-19 — ☑ CORE-66 #412: preview ของ checkout แถว qty 1 ไม่มีราคาต่อหน่วย; ☑ CORE-67 #415: ราคาขีดฆ่าจาก `compare_at_unit_price` ของ price list แบบ sale ไม่ซ้อน promotion; qa ผ่านทั้งคู่ defect ไม่พบ; owner 2026-11-19 คงสรุปยอด `cart-totals` ตามกฎข้อ 125f (หมายเหตุใต้กฎ) — หัวข้อ "Follow-up รอบ 37" done; ไม่มี task เปิดค้างใน spec นี้; รอบ 37 2026-11-18 — owner ตัดสินข้อ ก (2) และ (4) ของ ROADMAP ปิดรอบ 36: preview ของ checkout แถว qty 1 = ข → CORE-66 (กฎข้อ 124, AC-165), price list แบบ sale แสดงราคาขีดฆ่าใน cart/order = ทำ → CORE-67 (กฎข้อ 125, AC-166; ← CORE-66) ☐ owner สั่งทำแล้ว — หัวข้อ "Follow-up รอบ 37"; ปิดรอบ 36 2026-11-18 — ☑ CORE-65 #406: แถว qty 1 ของหน้า order-completed และ account order details ไม่มีราคาต่อหน่วย, qty ≥ 2 คงเดิม; qa ผ่าน defect ไม่พบ — หัวข้อ "Follow-up รอบ 36 ส่วนที่ 2" done; ข้อสังเกต qa (preview ขั้น checkout review, price list sale ไม่ขีดฆ่า) อยู่ใน ROADMAP follow-up ปิดรอบ 36; รอบ 36 ส่วนที่ 2 2026-11-18 — owner ตอบข้อ UX กลุ่ม ค ของ ROADMAP ปิดรอบ 30/31 = ข (ตรวจซ้ำแล้วเปิดเฉพาะข้อที่ยังจริง) และตัดสินราคาซ้ำในหน้า order-completed = ก "ซ่อนราคาต่อหน่วยเมื่อ quantity === 1" → CORE-65 (กฎข้อ 123, AC-164) ☐ owner สั่งทำแล้ว — หัวข้อ "Follow-up รอบ 36 ส่วนที่ 2"; รอบ 34 2026-11-18 — owner ตอบ Q-C11 = ก: คู่มือ + test ของ CORE-64 อย่างเดียว ไม่มี task; ปิดรอบ 33 2026-11-18 — ☑ CORE-64 #392: สวิตช์ "Does promotion include taxes?" ของ dashboard 2.22.1 (ค่าเริ่มต้นปิด) เปิดแล้ว fixed ลดตรงจำนวนที่ตั้ง, คู่มือ `docs/guides/admin-promotions.md`; Q-C11 ยังค้าง; รอบ 33 2026-11-17 — owner ตัดสิน follow-up ปิดรอบ 32: (1) = ก → CORE-64 (promotion fixed `is_tax_inclusive: true` เสมอ + คู่มือ + test, กฎข้อ 122, AC-163) owner สั่งทำแล้ว; (2) = ข และ (5) คงเดิม → ยอมรับใน v1 (กฎข้อ 121b, 115); คำถามใหม่ Q-C11 (หัวข้อ "Follow-up รอบ 33"); ปิดรอบ 32 2026-11-17 — ☑ CORE-61 #388, CORE-62 #384, CORE-63 #386 (sync สถานะ + แก้ข้อเท็จจริง: หมายเหตุ guard `discount_total` ในกฎข้อ 120a, คำสั่งของ AC-160 ไม่มี `--`, อักขระ zero-width ดิบใน AC-162 เป็น escape; follow-up ใหม่อยู่ใน ROADMAP หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 32)"); รอบ 32 2026-11-17 — owner สั่งทำ CORE-61 (e2e hygiene, กฎข้อ 119, AC-160) และ CORE-62 (ป้าย "ก่อนส่วนลด" เฉพาะราคาสินค้าลดจริง — ภาคผนวกกฎข้อ 118a, กฎข้อ 120, AC-161) ☐ พร้อมเริ่ม; Q-C10 = ก owner 2026-11-17 → CORE-63 (zero-width ช่องที่อยู่ที่เหลือ, กฎข้อ 121, AC-162) (หัวข้อ "Follow-up รอบ 32"); ปิดรอบ 30/31 2026-11-14 — ☑ CORE-58 #369, CORE-59 #367, CORE-60 #372 (sync สถานะ + แก้ข้อเท็จจริงกฎข้อ 117c ตาม #367; follow-up ใหม่อยู่ใน ROADMAP หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31)"); รอบ 31 2026-11-13 — owner ตอบ Q-C8 = ก (กฎข้อ 118, AC-159, CORE-60 ☐ owner สั่งทำแล้ว; หมายเหตุในกฎข้อ 115c/AC-156) และ Q-C9 = ก (ภาคผนวก 2026-11-13 ของ ADR-014 ไม่มีโค้ด) (หัวข้อ "Follow-up รอบ 31"); รอบ 30 2026-11-13 — follow-up รอบ 29: CORE-58..59 ☐ พร้อมเริ่ม — owner ยังไม่สั่งทำ, กฎข้อ 116–117, AC-157..158, คำถาม Q-C8/Q-C9 (หัวข้อ "Follow-up รอบ 30"); ปิดรอบ 29 2026-11-13 — owner สั่งทำงานที่พักไว้: ☑ CORE-56 #351, CORE-57 #352 และ ☑ CORE-52 #353, CORE-53 #358, CORE-54 #355 (sync สถานะเท่านั้น ไม่เปลี่ยนกฎ/AC); รอบ 28 2026-11-10 — owner ตอบ Q-C6 = ก (CORE-56 accepted, ตัดทาง ข) และ Q-C7 = ก (แก้กฎข้อ 81b, กฎข้อ 115, AC-156, CORE-57 ในหัวข้อ "Follow-up รอบ 28") — CORE-56/CORE-57 พักไว้ owner ยังไม่สั่งทำ ไม่บล็อก release v0.1.0; ปิดรอบ 27 2026-11-10 — ☑ CORE-55 #336 (เงื่อนไข release v0.1.0 ครบ), แก้ถ้อยคำ AC-154 ตาม review #336, เพิ่ม CORE-56 (กฎข้อ 114, AC-155 — รอ Q-C6), คำถาม Q-C6, Q-C7; รอบ 27 2026-11-10 — CORE-55, กฎข้อ 113, AC-150..154, ADR-022 accepted; ปิดรอบ 26 2026-11-09 — ☑ CORE-4j #314, CORE-19f #310, CORE-49 #312, CORE-50 #309, CORE-51 #328; แก้กฎข้อ 77 + AC-115 ของ CORE-5d, เพิ่ม CORE-54; รอบ 25 2026-11-09 — sync สถานะ: CORE-4i (#222 + #305), CORE-9b/9c/10c/15b/23c/25/26/48 ☑, owner ยืนยัน Q-F1 คง ฿10 placeholder; follow-up ล่าสุด: รอบ 23 2026-11-05 — CORE-50..51, กฎข้อ 108–109, AC-145..146 (หัวข้อ "Follow-up รอบ 23"), CORE-47 ☑ #298 (train #299), qa #298 O-2 และ qa #295 O-1 ปิดโดยไม่สร้าง task;
รอบ 21 2026-11-04 — CORE-47..49, กฎข้อ 105–107, AC-141..144 (หัวข้อ "Follow-up รอบ 21"), CORE-44..46 ☑, แก้ถ้อยคำกฎข้อ 103 ตาม D-1 ของ qa #288 (กฎข้อ 103e, AC-141 ☑ ครอบโดย test ที่ merge แล้ว);
รอบ 20 2026-11-04 — CORE-44..46, กฎข้อ 102–104, AC-138..140 (หัวข้อ "Follow-up รอบ 20"), CORE-40..43 ☑, ขยายกฎข้อ 99 ไป `step=delivery`/ไม่มี step (ถอนข้อ "ยอมรับใน v1" ของรอบ 19); รอบ 19 2026-11-04 — CORE-40..43, กฎข้อ 98–101, AC-134..137 (หัวข้อ "Follow-up รอบ 19"), CORE-29/35..39 ☑, กฎข้อ 96b ปิดโดยไม่แก้โค้ด, escape ตัว pipe ในเซลล์ตาราง; รอบ 18 2026-11-04 — CORE-35..39, กฎข้อ 93–97, AC-129..133 (หัวข้อ "Follow-up รอบ 18"); รอบ 17 2026-11-04 — CORE-33 (ไม่มีวิธีส่งหลังกรอง/method ค้าง, ← #243), CORE-34 (`removePromotionCode` ล้าง error, ← #241), กฎข้อ 91–92, AC-127..128,
หมายเหตุทาง (b) ของ CORE-32 ในกฎข้อ 89; รอบ 16b 2026-11-04 — owner ตัดสิน Q-C3 = B (ADR-019 accepted), Q-C4 = (ข) → ตรวจ shipping profile ตอน join ใน spec 04 GB-14, nit review #240 ของกฎข้อ 86e/87 และ Depends ของ CORE-28/29, CORE-28b (comment e2e core-14g หลัง CORE-28 #241) กฎข้อ 90, AC-126;
รอบ 16 2026-11-04 — CORE-28..32, กฎข้อ 85–89, AC-121..125, ADR-019 (CORE-29), คำถาม Q-C3/Q-C4; รอบ 14 2026-11-03 — CORE-27 กันกดเพิ่มตะกร้าซ้ำ, กฎข้อ 83, AC-119; CORE-14g cookie cart ใน server action (qa #222 D-1), กฎข้อ 84, AC-120; รอบ 13 — CORE-26, CORE-9c, กฎข้อ 81–82, AC-117..118, Q-C1/Q-C2 ตัดสินแล้วโดย owner 2026-11-03)
เป้าหมาย: ร้านค้าพื้นฐานที่สมบูรณ์และพร้อม production โดย **ไม่มี custom commerce logic เลย**
ทุกอย่างใน spec นี้คือการตั้งค่า, seeding, theming และ deployment

## สิ่งที่ Medusa มีให้อยู่แล้ว (ห้ามสร้างใหม่)
| ความสามารถ | Medusa module / feature | สิ่งที่เราทำ |
|------------|-------------------------|------------|
| Products, variants, options, images, categories, collections, tags, types | Product module | Seed + admin |
| Pricing, price lists, currency, tax-inclusive pricing | Pricing module | ตั้งค่า THB |
| Inventory, stock locations, reservations | Inventory + Stock Location | ใช้ 1 location |
| Regions, countries, currencies | Region module | Region "Thailand", THB |
| Sales channels, publishable API keys | Sales Channel + API Key | Default channel |
| Cart, line items, shipping/billing address, totals | Cart module + core flows | Storefront ใช้งาน |
| Promotions, campaigns, budgets, rules, automatic/code | Promotion module | ฐานสำหรับ flash sale |
| Orders, order edits, returns, exchanges, claims | Order module | Admin |
| Payments, sessions, capture, refund, webhooks | Payment module + Stripe provider | Spec 06 |
| Fulfillment, shipping options, providers | Fulfillment module (manual provider) | + digital provider (spec 02) |
| Customers, groups, addresses | Customer module | — |
| Auth (email/password, Google, GitHub) | Auth module | email/password สำหรับลูกค้า |
| Notifications (email providers) | Notification module | Resend/SendGrid provider |
| Tax | Tax module | VAT ไทย 7% แบบรวมในราคา |
| Admin dashboard | `@medusajs/dashboard` | เปลี่ยน theme/logo เท่านั้น |
| UI ของ admin extension (component, hook, utility) | `@medusajs/dashboard/{components,hooks,lib}` (ตั้งแต่ v2.21.0) + `@medusajs/ui` + custom guide (Header) | ใช้เป็นฐานก่อนสร้างเอง — ADR-018 (accepted owner 2026-10-28), spec 08 (ADM-1..9) |
| Storefront: PLP, PDP, cart, checkout, account, orders | Next.js Starter | Theme + ข้อความภาษาไทย (ADR-008 theme/THB, ADR-014) |
| Locale ของเนื้อหา (สินค้า/หมวดหมู่/collection) | Translation module (experimental, feature flag) + Store locales + starter: cookie `_medusa_locale`, header `x-medusa-locale`, `language-select` | backend เปิดแล้วใน CORE-7 (คงไว้); storefront **ไม่ใช้** ในระยะแรก — ลบ `language-select` (ADR-014) |
| ข้อความ UI ของ storefront | ไม่มี (starter hard-code อังกฤษ) | แทนด้วยภาษาไทยตรงในโค้ด ไม่มี i18n library (ADR-014) |
| File storage | File module (S3 provider) | S3-compatible bucket |
| Search | Product `q` filter (v1); `@medusajs/search-postgres` หากจำเป็นในภายหลัง | Default |
| Scheduled jobs, subscribers, workflow engine | Framework | ใช้ Redis ใน prod |

## การตั้งค่าที่ต้องส่งมอบ
- Region: Thailand, THB, tax-inclusive pricing, payment provider จาก spec 06
- Shipping: manual option 1 รายการ "Standard" (ราคาคงที่), 1 รายการ "Digital delivery" (ฟรี สำหรับ voucher)
- Tax: VAT 7% รวมในราคา
- Notification provider: อีเมล (Resend) สำหรับ order placed / shipped / การส่ง voucher
- File provider: S3-compatible
- Admin: ชื่อร้าน, โลโก้, สกุลเงินเริ่มต้น
- Storefront: ภาษาไทยอย่างเดียว (ADR-014), การจัดรูปแบบ THB, brand theme (Tailwind tokens) — รายละเอียดใน
  "CORE-4 Storefront ภาษาไทย / theme / THB" ด้านล่าง
- **ไม่มี guest** (เจ้าของระบบ): เฉพาะการเรียกดู (PLP/PDP/search/หน้าแคมเปญ/affiliate landing)
  เท่านั้นที่เป็นสาธารณะ การกระทำอื่นทุกอย่างในร้าน — สร้าง/แก้ไข cart, เพิ่มลง cart, checkout, orders,
  vouchers, group buy — ต้องเป็น **customer** ที่ล็อกอินแล้ว (affiliate portal ใช้ actor type
  `affiliate` ของตัวเอง, spec 05) บังคับใช้ฝั่ง server ด้วย middleware
  `authenticate("customer", ...)` ของ Medusa บน store route เหล่านั้น พร้อมกับ hook บน
  `createCartWorkflow` ที่ปฏิเสธ cart ที่ไม่มี `customer_id`; storefront
  redirect ไปหน้า login/register เมื่อกด "Add to cart"

## Acceptance criteria
- AC-1 เมื่อร้านถูก seed แล้ว ลูกค้าเรียกดูสินค้า เพิ่มลง cart และ checkout ด้วย manual payment
  provider แล้วจะมี order ปรากฏใน admin โดยมี `payment_status=authorized`;
  หลังจาก admin capture แล้ว `payment_status=captured` (Stripe อยู่ใน M2)
- AC-2 เมื่อมี order อยู่แล้ว และ admin สร้าง fulfillment พร้อม mark ว่า shipped ลูกค้าจะได้รับ
  อีเมล "shipped" (test inbox)
- AC-3 เมื่อลูกค้ามีบัญชีอยู่แล้ว และเปิดดู "My orders" จะเห็นรายการ order ของตนเอง
  พร้อมยอดรวม THB ที่ถูกต้อง
- AC-4 Admin สามารถสร้างสินค้าที่มี 2 variant พร้อม stock และสินค้าปรากฏบน storefront
  ภายใน 5 วินาที (ไม่มี cache ค้างเกิน 60 วินาทีใน prod)
- AC-6 เมื่อ guest กด "Add to cart" จะถูกส่งไปหน้า login; `POST /store/carts`
  และ `POST /store/carts/:id/line-items` โดยไม่มี customer session จะได้ 401 หลังล็อกอิน
  สินค้าจะถูกเพิ่มลง cart
  (หมายเหตุ CORE-104 — กฎข้อ 165d แก้ใหม่, AC-209: หลังล็อกอินกลับหน้าที่กด "Add to cart" (โหมด JS) พร้อม `cart-added-notice`;
  ไม่มี `return_to` ที่ปลอดภัยหรือฟอร์ม no-JS → `/cart` ตามเดิม)
- AC-5 `GET /health` ตอบ 200; แอปบูตได้ทั้งใน mode `server` และ `worker` แยกกัน
(label อังกฤษในเครื่องหมายคำพูดใน spec นี้ เช่น "Add to cart", "My orders" = ชื่อเรียก element; ข้อความจริงเป็นภาษาไทยและ test หาด้วย
test id ตามตารางใน ADR-014)

## แผนการทดสอบ
- Integration (http): smoke test การตั้งค่า region/tax; flow cart→order ด้วย manual payment
- e2e: AC-1, AC-3, AC-4 ผ่าน Playwright พร้อม screenshot
- CORE-4: ดู "แผนการทดสอบ CORE-4" ด้านล่าง

## CORE-4 Storefront ภาษาไทย / theme / THB (ADR-008 ส่วน theme/THB, ADR-014)
ปรับ 2026-10-26 ตาม ADR-014 (owner): storefront **ภาษาไทยอย่างเดียว** — แทนข้อความอังกฤษของ starter ด้วยภาษาไทยตรงในโค้ด
ไม่มี next-intl, ไม่มี locale cookie, ไม่มี language-select (i18n เลื่อนไป ดู "เลื่อนไป (ADR-014)" ท้ายหัวข้อนี้)
Out of scope: i18n ทุกแบบ, การแปลเนื้อหาสินค้า (ข้อมูลจาก backend), แก้ `force-static`/`revalidate` ของ starter, admin dashboard /
`src/admin/`, ค่า brand จริง (owner เปลี่ยน token เอง), หน้าใหม่ของ spec 02–06 (task ของ spec นั้นเขียนข้อความไทยเองตั้งแต่แรก)

### Data model / Workflows / API routes
none (storefront เท่านั้น)

### Business rules
1. รูปแบบเงิน: `convertToLocale` เมื่อ `currency_code` เป็น THB (ไม่สนตัวพิมพ์) ใช้ `Intl.NumberFormat` แบบ
   `style: "currency"`, `currencyDisplay: "narrowSymbol"`; ถ้าค่าที่ปัดเป็น 2 ตำแหน่งแล้วเป็นจำนวนเต็ม → 0 ทศนิยม
   มิฉะนั้น → 2 ทศนิยม ผลลัพธ์เหมือนกันทั้ง locale `th-TH` และ `en-US` default `locale` เปลี่ยนเป็น `th-TH`
   หากผู้เรียกส่ง `minimumFractionDigits`/`maximumFractionDigits` มาเอง ให้ใช้ค่าของผู้เรียก (เช่น price filter ที่ใช้ 0)
   สกุลเงินอื่นคงพฤติกรรมเดิม
2. จำนวนเงินของ Medusa v2 เป็นหน่วยหลัก (บาท) ไม่หาร 100
3. Theme: `tailwind.config.js` มีสีกลุ่ม `brand` (`50`–`900` + `DEFAULT`) ค่า placeholder เป็นโทนเทากลาง และ
   `fontFamily.sans` ตัวแรกคือ `var(--font-noto-sans-thai)` ฟอนต์โหลดผ่าน `next/font/google` (`Noto_Sans_Thai`,
   subsets `thai` + `latin`, `display: "swap"`) ใน root layout ไม่มี `<link>` ไป Google Fonts ตอน runtime
4. **ESLint กันข้อความอังกฤษ** (CORE-4b ตั้ง, 4c/4d เพิ่ม path ของตัวเอง): `no-restricted-syntax` ใน config ของ storefront เปิดเฉพาะ
   path ที่แปลแล้ว (ตาราง AC-49) ห้าม (a) `JSXText` ที่มีตัวอักษรละติน ≥ 2 ตัวติดกัน (`/[A-Za-z]{2,}/`), (b) string literal/template ที่เป็นค่า
   ของ prop `placeholder`, `title`, `alt`, `aria-label`, `label` ที่มีละติน ≥ 2 ตัว; ข้อยกเว้นตาม ADR-014 ข้อ 4 (ชื่อแบรนด์ เช่น "PromptPay")
   ใช้ `// eslint-disable-next-line no-restricted-syntax -- <เหตุผล>` ทีละบรรทัดเท่านั้น (ห้าม disable ทั้งไฟล์)
5. ข้อความที่ storefront สร้างเองและผู้ใช้เห็นเป็นภาษาไทยทั้งหมด: label, ปุ่ม, heading, ข้อความว่าง/loading/error, `metadata` (title,
   description) ของหน้า, ข้อความใน server action ที่ส่งกลับไปแสดง — ข้อมูลจาก backend (ชื่อสินค้า, option, ที่อยู่) แสดงตามที่ได้รับ ไม่แปล;
   error ของ Medusa API แสดงตามที่ได้รับ **หรือ** แปลงเป็นข้อความไทยทั่วไปได้ (แก้ถ้อยคำรอบ 8 ตาม #103) — 401/403 → ข้อความไทยให้เข้าสู่ระบบใหม่;
   (รอบ 10, qa #117/#131) error ของ**หน้า login/register** ต้องเป็นข้อความไทยเสมอ ไม่แสดงข้อความอังกฤษของ auth provider (เช่น "Invalid email or password") — กฎข้อ 62, CORE-4f
6. ไม่มีตัวเลือกภาษา: ลบ component `language-select` และจุดที่ render (nav/side menu); storefront ไม่เขียน cookie `_medusa_locale`;
   ไม่แก้ `lib/util/get-locale-header.ts` (ไม่มี cookie → ไม่ส่ง `x-medusa-locale` → ได้เนื้อหาต้นฉบับภาษาไทย); `<html lang="th">` คงที่
7. ทุก element ที่ e2e ต้องหา ต้องมี `data-testid` (ใช้ของ starter ถ้ามี) e2e ไม่ match ด้วยข้อความ; การตรวจ "เป็นภาษาไทย" ใช้ regex อักษรไทย
   `/[฀-๿]/` ไม่ hard-code ประโยค (ADR-014 ข้อ 3)
(กฎเดิมข้อ 4–8 และ 10 ของ ADR-008 — `resolveLocale`, cookie, `x-medusa-locale` ตาม cookie, `language-select` 2 ภาษา, `messages/*.json`,
`react/jsx-no-literals` — ย้ายไป "เลื่อนไป (ADR-014)")

### Acceptance criteria (CORE-4)
- AC-7 Given `amount=1000`, `currency_code="thb"` When เรียก `convertToLocale` ด้วย locale `th-TH`, `en-US` และไม่ระบุ locale
  Then ได้ `฿1,000` ทุกกรณี
- AC-8 Given THB When amount = `1000.5`, `0.1`, `0`, `-100`, `1234567.891`, `999.999` Then ได้ `฿1,000.50`, `฿0.10`, `฿0`,
  `-฿100`, `฿1,234,567.89`, `฿1,000` ตามลำดับ ทั้ง `th-TH` และ `en-US`; และเมื่อส่ง `maximumFractionDigits: 0` กับ
  `1000.5` ได้ผลตาม `Intl.NumberFormat` ของผู้เรียก (ไม่ถูก override)
- AC-9 Given `tailwind.config.js` When unit test โหลด config Then มี `theme.extend.colors.brand` ครบ key `DEFAULT, 50..900`
  และ `theme.extend.fontFamily.sans[0] === "var(--font-noto-sans-thai)"`
- AC-10 Given storefront รันอยู่ When e2e เปิดหน้าแรก Then `getComputedStyle(document.body).fontFamily` มีคำว่า
  `Noto Sans Thai` และไม่มี request ไป `fonts.googleapis.com`
- AC-11 Given repo When รัน `pnpm --filter storefront test:unit` Then Vitest รัน test ของ AC-7/8/9 ผ่าน และ job CI
  ของ storefront รันคำสั่งนี้
- AC-12..AC-19 เดิม (`resolveLocale`, `messages/*.json`, cookie → `<html lang>`, `language-select`, `x-medusa-locale` ตาม cookie,
  `react/jsx-no-literals`, ข้อความตาม `messages/<locale>.json`) **ยกเลิก** — ย้ายไป "เลื่อนไป (ADR-014)" แทนด้วย AC-46..AC-50
- AC-46 (CORE-4b, กฎข้อ 6) Given ไม่มี cookie When e2e เปิด `/th` และเปิด side menu Then `<html lang="th">`, ไม่มี element
  `data-testid="language-select"`, `document.cookie` ไม่มี `_medusa_locale` และ `document.title` มีอักษรไทย; Given
  `apps/storefront/package.json` Then ไม่มี dependency `next-intl` และไม่มีโฟลเดอร์ `apps/storefront/messages/` (unit/อ่านไฟล์)
- AC-47 (CORE-4b, กฎข้อ 4) Given fixture ใน path ที่เปิด rule When รัน ESLint (Node API ใน Vitest) กับ `<p>Hello</p>`,
  `<input placeholder="Search" />`, `<p>สวัสดี</p>`, `<p>{price} ฿</p>`, และบรรทัด `PromptPay` ที่มี
  `eslint-disable-next-line no-restricted-syntax -- brand` Then สองตัวแรกมี error `no-restricted-syntax`, ที่เหลือไม่มี error
- AC-48 (CORE-4b/4c/4d, กฎข้อ 5, 7) Given storefront + backend ที่ seed แล้ว ไม่มี cookie locale When e2e เปิดหน้าใน path ของ task
  (4b: home, store, `/search`, category, collection, PDP ของสินค้า seed, not-found ของ `(main)`; 4c1: account overview, profile,
  addresses, login/register, orders (รายการ), verify-account; 4c2: cart, order detail, order confirmed, หน้า policy ทั้ง 5 (`/contact`, `/terms`, `/privacy`, `/returns`, `/shipping`);
  4d: ทุกขั้นของ checkout)
  Then element หลักอย่างน้อย 2 ตัวต่อหน้า (หาด้วย test id — builder ระบุรายการใน `REPORT.md`) มี textContent ตรง `/[฀-๿]/`
  และไม่มีคำละติน ≥ 2 ตัวนอกข้อยกเว้นของ ADR-014 ข้อ 4; เก็บ screenshot ≤ 5 รูปต่อ task
- AC-49 (กฎข้อ 4) Given develop หลัง task merge When `pnpm --filter storefront lint` Then ไม่มี error และ config เปิด rule ครบ path ของ task
  ตามตาราง "เจ้าของ path" ด้านล่าง (ทุกไฟล์ใต้ `apps/storefront/src` ที่มี UI หรือข้อความที่ผู้ใช้เห็นอยู่ใน task เดียวพอดี ไม่ทับกัน; glob ของแต่ละ task ต้อง
  ไม่จับไฟล์ของ task อื่น — ใช้ path เต็มของ route group แทน glob กว้างแบบ `src/app/**/page.tsx`) (CI ตรวจผ่าน job lint เดิม)

  | Task | path ใต้ `apps/storefront/src/` (ไล่จากไฟล์จริง 2026-10-26) |
  |------|------|
  | 4b | `app/layout.tsx`, `app/not-found.tsx`; `app/[countryCode]/(main)/{layout,page,not-found}.tsx`; `app/[countryCode]/(main)/{store,search,categories,collections,products}/**`; `modules/{layout,home,store,search,categories,collections,products}/**`; `app/buy/**` (ข้อความตอบกลับที่ผู้ใช้เห็น — ถ้า CORE-14 merge ก่อนให้ CORE-14 แปลแทน) |
  | 4c1 (#92, แยกรอบ 7) | `app/[countryCode]/(main)/{account,verify-account}/**`; `modules/account/**`; ข้อความ error ที่ผู้ใช้เห็นใน `lib/data/customer.ts` |
  | 4c2 (แยกรอบ 7) | `app/[countryCode]/(main)/{cart,order}/**`; หน้า policy **ทั้งไฟล์** `app/[countryCode]/(main)/{contact,terms,privacy,returns,shipping}/page.tsx`; `modules/{cart,order,policies,common,skeletons}/**` (รวม placeholder "Select..." ของ `NativeSelect` ใน `modules/common`); ข้อความ error ที่ผู้ใช้เห็นใน `lib/data/orders.ts` |
  | 4d | route group `app/[countryCode]/(checkout)/**` (รวม `(checkout)/layout.tsx`, `(checkout)/not-found.tsx`, `checkout/page.tsx`); `modules/{checkout,shipping}/**`; `lib/constants.tsx` (ชื่อวิธีชำระเงินที่แสดงใน checkout); ข้อความ error ที่ผู้ใช้เห็นใน `lib/data/cart.ts` |
  ไฟล์ใหม่ที่เกิดหลังวันนี้: task ที่สร้างไฟล์เป็นผู้เพิ่ม path (กฎข้อ 4); `modules/layout/components/language-select/` ถูกลบใน 4b;
  หน้า order transfer ถูกลบแล้วใน CORE-14a (#81) ไม่ต้องแปล
  evidence (รอบ 7): #92 เก็บที่ `docs/evidence/core/CORE-4c-tests.txt` และ `CORE-4c/` — ยอมรับเป็นโฟลเดอร์ของ CORE-4c1 (งบ 5 รูปเต็มแล้ว ไม่ rename);
  CORE-4c2 ใช้ `CORE-4c2-tests.txt` และ `CORE-4c2/` ของตัวเอง (regex ใหม่ของ #87 รับ)
  ข้อความใน `lib/` และ route handler (`app/**/route.ts`) ESLint rule ไม่ครอบ → ตรวจด้วย unit test หรือ grep ข้อความที่ส่งออก
  (`throw new Error(...)`, `new Response(...)`) ในไฟล์ของ task; ยกเว้น `lib/util/product-markdown.ts` (`llms.txt` สำหรับเครื่อง)
- AC-50 (CORE-4b) AC-10 (ฟอนต์บนหน้าแรก) ผ่านด้วย e2e ใน CORE-4b (ยกมาจากเดิม)

### Non-functional
- ไม่เพิ่ม infra และไม่เพิ่ม dependency (ESLint rule เป็น core rule `no-restricted-syntax`)
- ไม่เปลี่ยนโหมด render ของหน้าใด (`force-static`/`revalidate` ของ starter คงเดิม)

### แผนการทดสอบ CORE-4
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-7, AC-8, AC-9, AC-46 (ส่วนอ่านไฟล์), AC-47 |
| CI / lint | AC-11, AC-49 |
| e2e (Playwright, หาด้วย `getByTestId`) | AC-10/AC-50, AC-46, AC-48 |
fixture ตั้ง cookie `_medusa_locale` ของ CORE-5 คงไว้แต่ test ใหม่ไม่ใช้ (ADR-014)

### Tasks (ข้อความไทยตรงในโค้ด — diff แบบแทนบรรทัด แตกตามกลุ่มหน้าให้ ≤ ~400 LOC)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-4a | Vitest (dev dep, `test:unit`, ขั้นตอนใน CI) + THB format ใน `convertToLocale` + Tailwind `brand` tokens + Noto Sans Thai ผ่าน `next/font` + `<html lang="th">` | AC-7, 8, 9, 11 | CORE-1 (☑) |
| CORE-4b | ESLint rule (กฎข้อ 4) + ลบ `language-select` (กฎข้อ 6) + ข้อความไทยตาม path 4b ในตาราง AC-49: layout shell (nav, footer, side menu, cart dropdown, not-found, metadata ของ root/main layout), home, store/PLP, search, categories, collections, PDP + เพิ่ม `data-testid` ที่ขาด | AC-10/50, 46, 47, 48 (4b), 49 (4b) | CORE-4a, CORE-5b, CORE-8 (merge แล้วทั้งหมด) — ไม่รอ CORE-9 |
| CORE-4c1 | (◐ #92, แยกรอบ 7) ข้อความไทยตาม path 4c1 ในตาราง AC-49: account (overview, profile, addresses, login/register, รายการ orders), verify-account, error ใน `lib/data/customer.ts` + `data-testid` ที่ขาด | AC-48 (4c1), 49 (4c1) | CORE-4b (ใช้ rule/config ของ 4b) |
| CORE-4c2 | (แยกรอบ 7) ข้อความไทยตาม path 4c2 ในตาราง AC-49: cart, order detail/confirmed, หน้า policy ทั้ง 5 (ทั้งไฟล์ `page.tsx`), `modules/common` (รวม `NativeSelect` "Select..."), `modules/skeletons`, error ใน `lib/data/orders.ts` + `data-testid` ที่ขาด; **รวม follow-up รอบ 7** (กฎข้อ 41–44): ลิงก์นโยบาย/ข้อกำหนดในฟอร์มสมัคร, `timeZone: "Asia/Bangkok"` ทุกจุดที่แสดงวันที่, "+ N รายการ" ของ order card, test ข้อความไทยของ `lib/data/*` ไม่ hard-code จำนวน, error ไม่มีคำนำหน้า `Error:` (กฎข้อ 45) (แตะไฟล์ใน path 4c1 ได้เฉพาะจุดเหล่านี้) | AC-48 (4c2), 49 (4c2), 77..81 | CORE-4c1 (#92) |
| CORE-4d | ข้อความไทยตาม path 4d ในตาราง AC-49: route group `(checkout)` ทั้งหมด (layout, not-found, checkout ทุกขั้น), shipping nudge, `lib/constants.tsx` **รวมข้อความ UI ที่ PAY-2 (#48) เพิ่ม** (เช่น ปุ่ม/ข้อความ PromptPay) + แปลไทยประโยคยอมรับเงื่อนไขในขั้น review และข้อความใน `(checkout)/layout.tsx` (ชื่อร้าน → `STORE_NAME` ทำแล้วใน #80; ยืนยันรอบ 6, กฎข้อ 39) + `data-testid` ที่ขาด | AC-48 (4d), 49 (4d), 75 | CORE-4b, **PAY-2** (ห้ามแตะไฟล์ checkout ก่อน #48 merge) |
CORE-4c1 ∥ CORE-4d หลัง CORE-4b (คนละ path; ทั้งคู่แก้ ESLint config บรรทัด path — ตัวที่ merge ทีหลัง rebase); CORE-4c2 หลัง CORE-4c1 (∥ CORE-4d)
CORE-4b แตะ `src/modules/store/components/store-hits/` เดียวกับ CORE-15 — ตัวที่ merge ทีหลัง rebase (ข้อความ error ของ CORE-15 เขียนไทยอยู่แล้ว)
ถ้า CORE-4b เกิน ~400 LOC ให้แยก CORE-4b1 (rule + layout shell + home + `language-select`; AC-46, 47, 50) และ CORE-4b2 (store/PLP,
search, categories, collections, PDP; AC-48/49 ส่วนนั้น) — 4b2 depends 4b1
PAY-3, PAY-5, CORE-15, EV-7, FS-6, GB-7, AF-8 (UI storefront ใหม่) เขียนข้อความไทยตั้งแต่แรกและเพิ่ม path ของตัวเองใน rule (กฎข้อ 4) ถ้า
CORE-4b merge แล้ว

### ข้อตัดสินของ owner (CORE-4)
1. (2026-10-25) เนื้อหาสินค้าต้นฉบับใน admin กรอกเป็นภาษาไทย — ยังมีผล; ส่วน "ภาษาอังกฤษมาจาก Translation module" เลื่อนไป (ADR-014)
2. (2026-10-25) ADR-008 ข้อ 1 ครอบคลุมการใช้ Translation module ที่ยังเป็น experimental ใน CORE-7 แล้ว — CORE-7 (merge แล้ว #26) **คงไว้ที่
   backend ไม่ถอด** แต่ storefront ยังไม่ใช้ (ไม่มี cookie → ไม่ส่ง `x-medusa-locale`) (ADR-014 ข้อ 5)
3. (2026-10-26, แทนข้อเดิม) `metadata` (title/description) ของหน้าเขียนเป็นภาษาไทยตรงใน task ของหน้านั้น
4. (2026-10-26) ADR-014 accepted: ภาษาไทยอย่างเดียวในระยะแรก ไม่ทำ i18n
5. (2026-10-26, review #70) `hreflang` ของ alternate link ที่ starter สร้าง เปลี่ยนจาก `en-<CC>` เป็น `th-<CC>` (เช่น `th-TH`) ให้ตรงกับ
   `<html lang="th">` — ทำใน CORE-4b2 (#70)

### เลื่อนไป (ADR-014)
กลับมาทำได้เมื่อมี ADR ใหม่ (dynamic SSR หรือ locale ใน URL) เท่านั้น: `resolveLocale` + cookie `_medusa_locale` เป็นที่มาของ locale,
`<html lang>` ตาม cookie, `language-select` 2 ภาษา + fallback เมื่อ `GET /store/locales` ไม่ตอบ, `x-medusa-locale` ตาม cookie ในฐานะ
ฟีเจอร์, `messages/{th,en}.json` + next-intl + `react/jsx-no-literals`, AC-12..AC-19 เดิม (ดูประวัติใน git ของไฟล์นี้ก่อน 2026-10-26)

## Tasks
| ID | Task | Depends |
|----|------|---------|
| CORE-1 | `create-medusa-app` ลงใน `apps/backend` + starter ลงใน `apps/storefront`; pnpm workspace; Docker Compose (pg, redis); `.env.example`; CI ผ่านด้วย test ว่าง | — |
| CORE-2 | Seed script: region Thailand, THB, VAT 7%, shipping option (Standard + Digital delivery), สินค้าตัวอย่าง, admin user; script `print-publishable-key` ที่ CI ใช้ | CORE-1 |
| CORE-3 | Notification provider (Resend) + template order placed/shipped | CORE-1 |
| CORE-4a | THB format + theme tokens + Noto Sans Thai + Vitest (ดู "CORE-4 Storefront ภาษาไทย / theme / THB") | CORE-1 |
| CORE-4b | ESLint กันข้อความอังกฤษ + ลบ `language-select` + ข้อความไทย: layout shell, home, PLP, categories, collections, PDP (ADR-014) | CORE-4a, CORE-5b, CORE-8 |
| CORE-4c1 | ข้อความไทย: account, login/register, verify-account (#92) | CORE-4b |
| CORE-4c2 | ข้อความไทย: cart, order, policies, common, skeletons + follow-up รอบ 7 | CORE-4c1 |
| CORE-4d | ข้อความไทย: checkout + shipping nudge (รวมข้อความของ PAY-2) | CORE-4b, PAY-2 |
| CORE-5 | ตั้งค่า Playwright แบบ screenshot ทุก step + convention ของโฟลเดอร์ evidence + helper ตั้ง cookie `_medusa_locale` (ADR-008; ไม่ถูกใช้หลัง ADR-014) | CORE-1 |
| CORE-6 | Store route เฉพาะลูกค้า (middleware + cart hook + storefront redirect) + e2e สำหรับ AC-1..AC-4, AC-6 ด้วย manual payment provider (หา element ด้วย `data-testid` ตาม ADR-008) | CORE-2,4a,5 |
| CORE-7 | Backend: เปิด Translation module (feature flag + `medusa-config.ts`) และตั้ง store locales `th-TH`, `en-US` ใน seed เพื่อให้ `GET /store/locales` และ `x-medusa-locale` ใช้งานได้ (ไม่อยู่ใน CORE-4 ตาม ADR-008) — merge แล้ว คงไว้ แต่ storefront ยังไม่ใช้ (ADR-014) | CORE-2 |
| CORE-5b | แก้เครื่องมือ evidence ของ e2e (ดู "Follow-up จาก review/qa") | CORE-5 |
| CORE-8 | ฟอนต์ของ class `txt-*`/`h*-webs` จาก `@medusajs/ui-preset` ใช้ Noto Sans Thai | CORE-4a, CORE-5 |
| CORE-9 | search index เก็บราคา THB → หน้า store แสดงราคา ฿ | CORE-2 |
| CORE-10 | Seed: ชื่อสินค้าไทย, idempotency ต่อขั้น, `.env.example` | CORE-2 (แนะนำ merge หลัง CORE-6) |
| CORE-11 | Notification: อีเมล shipped แสดงเฉพาะ item ที่ส่ง, order placed เคารพ `no_notification` | CORE-3 |
CORE-3, CORE-4a และ CORE-5 ทำขนานกันได้หลังจาก CORE-1; CORE-4c1 ∥ CORE-4d หลัง CORE-4b (4d รอ PAY-2 ด้วย); CORE-4c2 หลัง CORE-4c1
(storefront ไม่ใช้ CORE-7 ตาม ADR-014)
CORE-5b ∥ CORE-8 ∥ CORE-9 ∥ CORE-10 ∥ CORE-11 (ไม่แตะไฟล์เดียวกัน) — CORE-5b, CORE-8 อยู่บน critical path ของ CORE-4b;
(2026-10-26: CORE-9 ไม่เป็น dependency ของ CORE-4 task ใดแล้ว — ADR-014)

## Follow-up จาก review/qa (2026-10-25)
ที่มา: หัวข้อ Backlog ใน `docs/ROADMAP.md` และ `docs/evidence/core/CORE-4a/REPORT.md` (defect 1–4)
Out of scope: เปลี่ยนนิยามของ CORE-6 (เรื่อง cart route ยังไม่บังคับ `authenticate("customer")` เป็นงานของ CORE-6 อยู่แล้ว
และ test ของ PROMO-1/FS-3 ที่สร้าง cart แบบไม่มี token ต้องถูกแก้ใน PR ของ CORE-6 เพื่อให้ CI เขียว)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ราคาต่อสกุลเงินใน search index | Search (`@medusajs/framework/utils` `search`) + `QueryContext({ currency_code })` ของ Pricing | ขยาย: เพิ่ม `thb` ในรายการสกุลเงินของ index (โค้ดเดิมจาก starter) |
| typography ของ storefront | `@medusajs/ui-preset` (class `txt-*`, `h*-webs` ที่ fix ฟอนต์ Inter) | ขยาย: override ใน Tailwind config/CSS ของเรา ห้าม patch `node_modules` |
| seed แบบรันซ้ำได้ | core workflows (`createRegionsWorkflow`, `createShippingOptionsWorkflow`, …) | ใช้ตามเดิม + เช็กการมีอยู่ทีละ resource |
| ข้าม notification ของ order | field `no_notification` ของ Order module (Medusa ใช้ข้ามอีเมลเอง) | ใช้ตามเดิม: subscriber เช็ก field |
| เครื่องมือ evidence | ไม่มี (ของเราเอง จาก CORE-5) | custom (มีอยู่แล้ว แก้ bug) |

### Data model / Workflows / API routes
none

### Business rules
11. task id ของ evidence มีรูปแบบ `^[A-Z]+-\d+[a-z]?$` (รับ `CORE-4a`, `CORE-5b`) — **รอบ 7: #87 ขยายให้รับ task id ที่แยกซ้อนแบบ `GB-6b1`, `CORE-4c1`
    แล้ว** regex ที่ใช้จริงคือ `TASK_ID_RE`/`TESTS_TXT_RE` ใน `apps/storefront/e2e/support/evidence-rules.ts` (source of truth; spec ไม่ copy regex ซ้ำ)
12. `evidence()` ตรวจงบ (≤ 5 PNG, ≤ 300KB) กับ **ชุดไฟล์ที่จะเกิดขึ้นหลังเขียน** ก่อนเขียนไฟล์จริง ถ้าเกินงบ → throw และไม่เขียนไฟล์
    การเขียนทับไฟล์ชื่อเดิมไม่นับเป็นรูปใหม่ (หมายเหตุปิดรอบ 26 — มีผลเมื่อ CORE-5d merge: โฟลเดอร์ที่มี PNG ครบ 5 รูปแล้ว → `console.warn` และไม่เขียน แทน throw รวมกรณีชื่อซ้ำ — กฎข้อ 77a; กรณีอื่นเป็นไปตามข้อนี้)
13. ใน `docs/evidence/<feature>/` (ระดับ feature) อนุญาตเฉพาะไฟล์ `<TASK-ID>-tests.txt` และโฟลเดอร์ `<TASK-ID>/`
    (ตาม `docs/evidence/README.md`) ไฟล์ `*-tests.txt` ที่อยู่ในโฟลเดอร์ `<TASK-ID>/` ต้องย้ายขึ้นมาระดับ feature
14. ทุก element ที่ได้ font-family จาก class ของ `@medusajs/ui-preset` (`txt-*`, `h1-webs`…`h3-webs` และกลุ่ม `*-webs` อื่น)
    ต้องได้ `var(--font-noto-sans-thai)` เป็นตัวแรก โดยไม่ fork/patch package
15. สกุลเงินของ search index = `["thb"]` เท่านั้น (ร้านมี region เดียวคือ Thailand/THB) ทั้ง backend `PRICE_CURRENCIES`
    และ storefront `SEARCH_PRICE_CURRENCIES` ต้องมีค่าเท่ากัน; เพิ่มสกุลเงินในอนาคต = แก้ทั้งสองที่
    **ลำดับ release เมื่อ schema/field ของ search index เปลี่ยน** (แก้ 2026-10-26): `medusa db:migrate` → รีสตาร์ต backend (server + worker;
    index ถูก reindex ตอนบูต) → รอ reindex เสร็จ → ค่อยปล่อย storefront ที่อ่าน field ใหม่ — ถ้าปล่อย storefront ก่อน หน้า `/store` จะ query field
    ที่ยังไม่มีใน index; compose prod บังคับ `migrate` ก่อน server และ storefront รอ server healthy อยู่แล้ว (`docker-compose.prod.yml`)
    รายละเอียดอยู่ใน runbook `docs/ops/production.md` หัวข้อ "ลำดับ release" (spec 07)
16. ชื่อสินค้าตัวอย่างใน seed เป็นภาษาไทย (ADR-008, ข้อตัดสินของ owner ข้อ 1) `handle` คงเดิม (URL/e2e ไม่เปลี่ยน)
17. seed ตรวจการมีอยู่ **ทีละ resource** (region, tax region, stock location, fulfillment set, shipping option ตาม `type.code`,
    publishable key ตาม title, category ตาม **handle** (แก้รอบ 6 — ชื่อเป็นไทยแล้ว ดูกฎข้อ 35), product ตาม handle, inventory level) และสร้างเฉพาะที่ขาด — ไม่ใช้ region
    เป็นตัวตัดสินว่าข้ามทั้งหมด
18. `.env.example` ของ backend: `SEED_ADMIN_PASSWORD=` ว่าง (ไม่มีรหัสตัวอย่าง)
19. ค่าส่ง "Standard" คงค่า `shipping_rate: 10` เดิม (placeholder; owner ยังไม่ตัดสิน Q-F1, 2026-10-25) — CORE-10 ไม่รอ Q-F1
    เมื่อ owner ตัดสินแล้วเป็น task แยก
20. อีเมล shipped แสดงเฉพาะ item และจำนวนที่อยู่ใน fulfillment ของ event `shipment.created` นั้น ไม่ใช่ทุก item ของ order
21. subscriber `order.placed` ไม่ส่งอีเมลเมื่อ `order.no_notification === true`

### Acceptance criteria (follow-up)
- AC-20 Given `evidenceDir` When taskId = `CORE-4a`, `CORE-5b`, `CORE-5`, `GB-12` Then คืน path
  `docs/evidence/<feature>/<taskId>`; When taskId = `core-4a`, `CORE4`, `CORE-4ab`, `CORE-`, `CORE-4A` Then throw (unit)
- AC-21 (แก้ปิดรอบ 26 — จำกัดเป็นระดับ `planEvidenceWrite` ตามที่ `e2e/support/evidence-rules.unit.spec.ts:105–135` ตรวจจริง) Given `existing` มี PNG 5 รูป When `planEvidenceWrite(existing, { name: "06-new.png", … })` Then คืน violation ที่ระบุ 6 PNG;
  When ชื่อซ้ำ `01-existing.png` Then คืน `[]` (ไม่นับเป็นรูปใหม่); Given PNG ใหม่ > 300KB Then คืน violation ที่มีชื่อไฟล์นั้น; Given ไฟล์เดิมเกิน 300KB When เขียนทับชื่อเดิมด้วยขนาดที่อยู่ในงบ Then คืน `[]` (unit test ของ helper ที่คำนวณชุดไฟล์ก่อนเขียน);
  พฤติกรรมของ `evidence()`/`saveEvidencePng` เมื่อโฟลเดอร์ครบ 5 รูปดู AC-115 (กฎข้อ 77a)
- AC-22 Given `docs/evidence/<feature>/` มีไฟล์ระดับ feature ที่ไม่ตรง `^[A-Z]+-\d+[a-z]?-tests\.txt$` (เช่น `x.png`, `CORE-5.txt`)
  When รัน `evidence-budget.unit.spec.ts` Then มี violation ระบุ path; Given ไฟล์ `CORE-2-tests.txt` อยู่ใน `core/CORE-2/` Then มี violation
- AC-23 Given develop หลัง merge When รัน `pnpm --filter storefront test:e2e:unit` Then ผ่าน (ย้าย `*-tests.txt` ทุกไฟล์ที่อยู่ใน
  `<TASK-ID>/` ขึ้นระดับ feature แล้ว) และ `.github/workflows/ci.yml` job `lint-typecheck` มีขั้นตอนรันคำสั่งนี้
- AC-24 Given Vitest ประมวลผล Tailwind (config ของ storefront) กับ content `<div class="txt-compact-small txt-medium h1-webs h2-webs">`
  When อ่าน CSS ที่ได้ Then rule ของทุก class ข้างต้นที่กำหนด `font-family` มีค่าเริ่มด้วย `var(--font-noto-sans-thai)` (unit)
- AC-25 Given storefront รันอยู่ When e2e เปิดหน้าแรก Then มี element ที่ class ตรง `txt-` หรือ `-webs` อย่างน้อย 1 ตัว และ
  `getComputedStyle(el).fontFamily` ของ**ทุกตัว**มีคำว่า `Noto Sans Thai` ก่อน `Inter` (หรือไม่มี `Inter`)
- AC-26 Given `toProductPricing({ thb: [variant ราคา 590, variant ราคา 990] })` (ไม่มีส่วนลด) Then ได้ `min_price_thb=590`,
  `max_price_thb=990`, `original_price_thb=590`, `on_sale_thb=false` และไม่มี field `_eur`/`_usd`; `PRICE_CURRENCIES` และ
  `SEARCH_PRICE_CURRENCIES` เท่ากับ `["thb"]`; `indexedCurrency("THB") === "thb"` (unit ทั้ง backend และ storefront)
- AC-27 Given DB ที่ seed แล้ว และ index สร้างเสร็จ When เรียก `/store/search` (method/body แบบเดียวกับที่ `@medusajs/instantsearch-adapter` ส่ง) ด้วย query ว่าง Then ทุก hit
  มี `min_price_thb` เท่ากับราคา THB ที่ seed (integration http)
- AC-28 Given storefront + backend ที่ seed แล้ว When e2e เปิด `/th/store` Then ราคาบนการ์ดสินค้าทุกใบ (หาด้วย `data-testid`) ตรง regex
  `^฿[\d,]+(\.\d{2})?$` และเก็บ screenshot เป็น evidence
- AC-29 Given DB ว่าง When รัน seed Then สินค้าตัวอย่างทุกตัวมี `title` ที่มีอักษรไทย (`/[฀-๿]/`) และ `handle` เท่าเดิม
- AC-30 Given DB ที่ seed ครบแล้ว When รัน seed ซ้ำ Then จำนวน region, shipping option, publishable key, category, product,
  inventory level ไม่เปลี่ยน; Given DB ที่มีเพียง region "Thailand" (สร้างใน test ก่อน) When รัน seed Then resource อื่นตามกฎข้อ 17
  ถูกสร้างครบและ checkout flow ของ AC-1 ใช้งานได้ (integration)
- AC-31 Given `apps/backend/.env.example` Then มีบรรทัด `SEED_ADMIN_PASSWORD=` ที่ไม่มีค่า (unit test อ่านไฟล์) และ seed ที่ไม่มีรหัสผ่าน
  ข้ามการสร้าง admin (พฤติกรรมเดิม)
- AC-32 Given order ที่มี 2 item (A qty 2, B qty 1) When admin สร้าง fulfillment เฉพาะ A qty 1 แล้ว mark shipped Then อีเมล shipped
  (notification ที่ provider ได้รับ) มีเฉพาะ A จำนวน 1 และไม่มี B (integration http, mock provider)
  (owner 2026-10-26: อีเมล shipped ไม่แสดงราคา — แสดงเฉพาะชื่อสินค้าและจำนวนที่ส่ง ราคาดูได้จากอีเมลยืนยัน order/หน้า order)
- AC-33 Given order ที่ `no_notification=true` When เกิด `order.placed` Then ไม่มี notification ถูกสร้าง; Given `no_notification=false`
  Then มี 1 รายการ (integration)

### แผนการทดสอบ (follow-up)
| ระดับ | AC |
|------|----|
| unit (Playwright project `unit`) | AC-20, AC-21, AC-22, AC-23 |
| unit (Vitest storefront / Jest backend) | AC-24, AC-26, AC-31 |
| integration http | AC-27, AC-30, AC-32, AC-33 |
| integration (seed script บน DB ทดสอบ) | AC-29, AC-30 |
| e2e | AC-25, AC-28 |

### Tasks (follow-up)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-5b | `TASK_ID_RE` รับ suffix ตัวเล็ก, `evidence()` ตรวจงบก่อนเขียน, budget test ตรวจระดับ feature, ย้าย `*-tests.txt` ที่ผิดที่, CI รัน `test:e2e:unit`, อัปเดต `docs/evidence/README.md` | AC-20..23 | CORE-5 |
| CORE-8 | override font-family ของ class `txt-*`/`*-webs` ให้ใช้ `var(--font-noto-sans-thai)` (plugin/`@layer` ใน storefront) + Vitest + e2e | AC-24, AC-25 | CORE-4a, CORE-5 |
| CORE-9 | `PRICE_CURRENCIES`/`SEARCH_PRICE_CURRENCIES` = `["thb"]` + unit/integration + e2e หน้า store | AC-26..28 | CORE-2 |
| CORE-10 | seed: ชื่อสินค้าไทย + ชื่อ option (เช่น Size) เป็นไทย (review #70, AC-68), ชื่อ category ไทย + handle คงที่ (รอบ 6, กฎข้อ 35, AC-72), เช็กการมีอยู่ทีละ resource, `.env.example` ว่าง (ค่าส่ง Standard คงเดิม กฎข้อ 19) + หัวข้อ dev ใน `README.md` (กฎข้อ 36, AC-73) — (รอบ 12, review #159) **AC-72 ยังไม่ได้ทำจริง** (seed ยังชื่ออังกฤษและหา category ด้วย `name`) → CORE-10c | AC-29..31, AC-68, AC-72, AC-73 | CORE-2 (แนะนำ — ไม่บังคับ — ให้ merge หลัง CORE-6 เพราะ e2e ของ CORE-6 ใช้ seed) |
| CORE-11 | อีเมล shipped เฉพาะ item ใน fulfillment, `order.placed` เคารพ `no_notification` | AC-32, AC-33 | CORE-3 |
CORE-5b, CORE-8, CORE-9 ทำขนานกันได้; CORE-5b + CORE-8 เป็น dependency ของ CORE-4b (CORE-9 ไม่เป็น dependency ของ CORE-4 แล้ว — ADR-014);
CORE-10 ∥ CORE-11 นอก critical path และไม่บล็อก release v0.1.0
evidence ของ CORE-8/CORE-9 (e2e) บันทึกได้หลัง CORE-5b merge (ถ้ายังไม่ merge ให้รัน e2e โดยไม่ตั้ง `E2E_SAVE_EVIDENCE`)
fail-fast เมื่อ prod ไม่มี `RESEND_API_KEY` อยู่ใน OPS-7 (spec 07, ADR-010) ไม่อยู่ใน CORE-11

### Open questions (follow-up)
- Q-F1 (owner 2026-10-25: ยังไม่ตัดสิน คง placeholder) ค่าส่ง "Standard" ใน seed/region metadata ควรเป็นเท่าไร
  (ตอนนี้ 10 THB)? ฟรีเมื่อยอดถึงขั้นต่ำหรือไม่
  (ถ้าใช่ ใช้ Medusa shipping option rule/promotion — เป็น task แยก)
  — (2026-10-27) owner ยังไม่ตัดสิน: เพิ่มเป็นข้อใน checklist go-live ของ `docs/ops/production.md` ผ่าน **OPS-13** (spec 07 AC-21) เพื่อไม่ให้เปิดร้านด้วย placeholder
  — (2026-11-09, รอบ 25) owner ยืนยันอีกครั้ง: **คง ฿10 placeholder** ไว้ก่อน ยังเป็นข้อใน checklist go-live เหมือนเดิม (ไม่มี task, ไม่เปลี่ยน seed)

## Follow-up จาก CORE-6 (2026-10-25)
ที่มา: builder CORE-6 (PR #36) — ไม่แก้นิยามของ CORE-6; ทุก task ด้านล่างเริ่มหลัง CORE-6 merge
Out of scope: เปิด `test:e2e:unit` ใน CI — อยู่ใน CORE-5b แล้ว (AC-23: ย้าย `*-tests.txt` + ขั้นตอนใน job `lint-typecheck`)
ไม่สร้าง task ซ้ำ

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ (ตรวจ source 2.22.1) | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| auth ของ customer บน store route | `authenticate("customer", …)` — Medusa ใส่เองเฉพาะ `POST /store/carts/:id/customer`, `GET /store/orders`, `orders/:id/transfer/request\|cancel` | ขยาย: CORE-6 ใส่ให้ cart; CORE-13 ใส่ให้ returns |
| order transfer (ย้าย order ของ guest เข้าบัญชี) | `/store/orders/:id/transfer/request\|accept\|decline\|cancel` | **ปิด** (owner Q-F3): ร้านไม่มี guest order |
| cart/order เป็นของคนที่เรียก | **ไม่มี** — route และ `updateCartWorkflow` ไม่เทียบ `customer_id` กับ auth context; `GET /store/orders/:id`, `/store/payment-collections*` ไม่มี auth | ขยาย: middleware ตรวจ owner (ADR-013) |
| แก้ middleware ของ route Medusa | `defineMiddlewares` (matcher + method) | ใช้ตามเดิม |
| storefront สร้าง cart ผ่านลิงก์/agent (UCP) | starter: `/buy/[items]`, `/ucp/*`, `cart/resume/[cartId]` สร้าง/เปิด cart โดยไม่มี session | ปรับ (CORE-14, owner Q-F2): `/buy` บังคับล็อกอิน, ปิด UCP |

### Data model / Workflows
none (middleware + storefront เท่านั้น)

### API routes
ไม่มี route ใหม่ เพิ่ม middleware บน route ของ Medusa:
- CORE-12 ownership (หลัง `authenticate("customer", ["session","bearer"])`, ทุก method): `/store/carts/:id` และ `/store/carts/:id/*`;
  `POST /store/payment-collections` (`body.cart_id`); `/store/payment-collections/:id/payment-sessions*` (owner ของ cart หรือ order ที่
  link กับ collection); `GET /store/shipping-options` (`query.cart_id`); `POST /store/shipping-options/:id/calculate` (`body.cart_id`);
  `GET /store/orders/:id` (`order.customer_id`)
  - auth: CORE-6 ใส่ `authenticate("customer")` ให้แค่ `/store/carts*` และ `/store/payment-collections*` → CORE-12 ต้อง **เพิ่ม
    `authenticate("customer", ["session","bearer"])` เอง** ที่ `/store/shipping-options*` และ `GET /store/orders/:id` ก่อน middleware ownership
- CORE-13 auth + ownership ของ order: `POST /store/returns` (`body.order_id`); ปิด `POST /store/orders/:id/transfer/request|accept|decline|cancel`
  ด้วย middleware ที่ตอบ 404 — ต้องลงทะเบียน**แบบไม่ระบุ method** (อยู่ใน bucket global ของ `routes-sorter.js` จึงทำงานก่อน
  middleware แบบระบุ method) เพราะ core ใส่ `authenticate` แบบระบุ method ไว้ที่ `transfer/request` และ `transfer/cancel` ถ้าเราระบุ
  method ด้วย จะทำงานหลัง `authenticate` ของ core แล้วคำขอที่ไม่มี token ได้ 401 แทน 404

### Business rules
22. (ADR-013) store route ที่อ้าง cart/order/payment collection ต้องผ่าน customer auth และ resource ต้องเป็นของ
    `auth_context.actor_id`; ไม่ตรง, ไม่พบ หรือ owner เป็น null → **404** (ไม่ใช่ 403) ไม่มี token → 401
23. route ของเราเองที่รับ `cart_id`/`order_id` (เช่น GB join, spec 04) ใช้ helper เดียวกับกฎ 22
24. no-guest ครอบ `POST /store/returns`: ต้องล็อกอินและเป็น owner ของ order; order transfer ทั้งชุดปิดใน v1 (owner Q-F3)
    — เปิดใหม่ต้องมี ADR
25. storefront ห้ามมี flow ที่สร้าง cart โดยไม่มี customer session (ต่อจาก CORE-6): `/buy/[items]` บังคับล็อกอิน; UCP (`/ucp/*`,
    `lib/ucp/*`, `cart/resume`) ปิดทั้งชุดใน v1 (owner Q-F2) — เปิดใหม่ต้องมี ADR เรื่องให้ agent ทำงานแทน customer
26. flow Add to cart แบบไม่มี JS (CORE-6: redirect `/account?add_variant=`) ต้องไม่ติด Suspense stream ของ `account/loading.tsx`
    (ไฟล์ starter) — redirect/ฟอร์ม login ต้องอยู่ใน HTML ที่ได้โดยไม่ต้องรัน JS, คง `quantity` ที่ผู้ใช้เลือกไว้ข้าม login,
    และ `add_variant` ที่ไม่มีอยู่จริง/ขายไม่ได้แสดงข้อความ error (`data-testid="add-variant-error"`) ไม่เงียบ

### Acceptance criteria (follow-up CORE-6)
- AC-34 Given customer A มี cart CA และ customer B ล็อกอิน When B เรียก `GET /store/carts/CA`, `POST /store/carts/CA`,
  `POST /store/carts/CA/line-items`, `POST` และ `DELETE /store/carts/CA/line-items/:line_id`, `POST` และ `DELETE /store/carts/CA/promotions`,
  `POST /store/carts/CA/shipping-methods`, `POST /store/carts/CA/taxes`, `POST /store/carts/CA/complete`, `POST /store/carts/CA/customer`
  Then ทุกตัวได้ 404 และ CA ไม่เปลี่ยน (items, promotions, shipping methods, `email`, `completed_at`); When A เรียกชุดเดียวกัน Then ได้ผลเหมือนก่อน CORE-12
- AC-35 Given CA มี payment collection PC When B เรียก `POST /store/payment-collections {cart_id: CA}`,
  `POST /store/payment-collections/PC/payment-sessions`, `GET /store/shipping-options?cart_id=CA`,
  `POST /store/shipping-options/:id/calculate {cart_id: CA}` Then 404 และไม่มี payment session ใหม่; A → 200 ยกเว้น `calculate`:
  A ผ่าน auth + ownership ไปถึง handler ของ Medusa (status **ไม่ใช่** 401/404) — option ใน seed เป็นราคา flat ของ provider manual
  ซึ่งคำนวณไม่ได้ handler จึงตอบ error ของตัวเอง (เช่น 500/400) ซึ่งไม่ใช่สิ่งที่ AC นี้ทดสอบ (แก้ถ้อยคำ 2026-10-26 ตามผล review CORE-12)
- AC-36 Given ไม่มี token When `GET /store/carts/CA` หรือ `GET /store/orders/:id` Then 401
- AC-37 Given order OA ของ A When B `GET /store/orders/OA` Then 404; A → 200
- AC-38 Given cart ที่ `customer_id` เป็น null (สร้างตรงผ่าน module ใน test) When customer ใดเรียก `GET /store/carts/:id` Then 404
- AC-39 (CORE-13) Given order OA ของ A When ไม่มี token `POST /store/returns {order_id: OA}` Then 401; B → 404 และไม่มี return;
  A → 200 และมี return ของ OA
- AC-40 (CORE-13) Given order OA ของ A When เรียก `POST /store/orders/OA/transfer/request`, `/accept`, `/decline`, `/cancel` ทั้งแบบไม่มี
  token, token ของ B และ token ของ A (body ถูกต้องตาม validator ของ Medusa) Then ทุกครั้งได้ 404, ไม่มี order change ประเภท transfer
  ถูกสร้าง และ `OA.customer_id` ยังเป็น A (middleware ปิด route ไม่ระบุ method — ดู "API routes")
- AC-41 (CORE-14a) Given ไม่มี customer session When `GET /buy/<variant_id>:1` Then redirect ไปหน้า login
  ที่มี return URL กลับ `/buy/...` และจำนวน cart ใน DB ไม่เปลี่ยน; Given ล็อกอินแล้ว Then 303 ไป `/<cc>/checkout` และ cart ใหม่มี
  `customer_id` ของผู้ล็อกอิน; (nit review CORE-14a, รอบ 7 — ทำใน CORE-14c #117; **แก้ถ้อยคำรอบ 10** ให้ตรงกับ #117: route `/buy` ตอบ **303** เสมอ) e2e กรณีไม่มี session
  ยิงด้วย `maxRedirects: 0` แล้ว assert status = 303 และ header `location` ชี้หน้า login **ก่อน**ตาม redirect (ไม่ assert เพียงหน้าปลายทาง)
- AC-42 (CORE-14a) `GET /ucp/v1`, `POST /ucp/v1/cart`, `GET /<cc>/cart/resume/<id>` → 404; (รอบ 10 — ที่มาจริงของ nit 307/308 ใน review #81 r2, ทำใน #117) e2e ของ `/ucp/v1` ยิง
  `maxRedirects: 0` แล้ว assert redirect แรกเป็น 307/308 ไป `/th/ucp/...` (middleware ของ country code) ก่อนตามถึง 404 — ไม่มี 2xx ระหว่างทาง
- AC-43 (CORE-14a) Given ไม่มี session แต่มี cookie `_medusa_cart_id` ค้าง When เปิด `/<cc>/cart` Then แสดงหน้า cart ว่างหรือ redirect login
  (ไม่มี 5xx) และ cookie cart ถูกล้าง (e2e)
- AC-44 (CORE-14b, QA CORE-6 D-1, กฎ 26) Given browser ปิด JavaScript และไม่มี session When กด "Add to cart" บน PDP ที่เลือก quantity 3
  Then response HTML ของ `/account?add_variant=…` มีฟอร์ม login (หาด้วย `data-testid` ของฟอร์ม login) ไม่ใช่เพียง spinner ของ `loading.tsx`;
  When login สำเร็จ (ยังไม่มี JS) Then cart มี line ของ variant นั้น `quantity=3`
- AC-45 (CORE-14b, กฎ 26) Given ล็อกอินแล้ว When เปิด `/account?add_variant=variant_ไม่มีจริง` Then เห็น `data-testid="add-variant-error"`
  และ cart ไม่เปลี่ยน; ทั้งแบบเปิดและปิด JS

### แผนการทดสอบ (follow-up CORE-6)
| ระดับ | AC |
|------|----|
| unit (Jest) | resolver ของ owner ต่อ matcher (cart/body/query/collection/order) |
| integration http | AC-34..AC-40 |
| e2e / route test ของ storefront | AC-41, AC-42, AC-43, AC-44 (Playwright context `javaScriptEnabled: false`), AC-45 |

### Tasks (follow-up CORE-6)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-12 | **ความปลอดภัย**: middleware `ensureStoreOwnership` ตาม ADR-013 + matcher ทั้งหมดของ CORE-12 ใน "API routes" + เพิ่ม `authenticate("customer")` ที่ `/store/shipping-options*` และ `GET /store/orders/:id` + integration test | AC-34..38 | CORE-6 |
| CORE-13 | auth + ownership ของ order สำหรับ `POST /store/returns` (ใช้ helper จาก CORE-12) + ปิด order transfer ทั้งชุด (404) | AC-39, AC-40 | CORE-12 (แก้ `src/api/middlewares.ts` ไฟล์เดียวกัน) |
| CORE-14a | (◐ #81, แยกรอบ 6) storefront: `/buy/[items]` บังคับล็อกอินแล้วสร้าง cart พร้อม customer; ปิด `/ucp/*`, `lib/ucp/*`, `cart/resume` (ลบ route); จัดการ cookie cart ค้างเมื่อไม่มี session; ลบหน้า order transfer | AC-41, 42, 43, 56 | CORE-6 |
| CORE-14b | (แยกรอบ 6) แก้ flow no-JS ของ `/account?add_variant=` (กฎ 26, QA CORE-6 D-1) + error ของ `add_variant` | AC-44, 45 | CORE-6 (∥ CORE-14a; แตะ `account` คนละไฟล์ — ถ้าชนตัวที่ merge ทีหลัง rebase) |
| CORE-14c | (เล็ก, follow-up review #81 รอบ 6) login ขณะมี cookie `_medusa_cart_id` ค้างที่เป็น cart ของ**คนอื่น** (มี jwt แล้ว) → `transferCart()` ได้ 404 จาก ownership ของ CORE-12 → ต้องไม่ทำให้ login ล้ม (กฎข้อ 40, AC-76); **รวม nit review CORE-14a (รอบ 7)**: e2e AC-41 กรณีไม่มี session assert 307/308 + `location` ก่อนตาม redirect | AC-76, AC-41 (nit) | CORE-14a |
CORE-12 ∥ CORE-14a ∥ CORE-14b; CORE-13 หลัง CORE-12; CORE-12 ควร merge ก่อน release แรกที่เปิดให้ลูกค้าจริงใช้; CORE-14c หลัง CORE-14a (แตะ `lib/data/customer.ts`
เดียวกับ CORE-4c1 — ตัวที่ merge ทีหลัง rebase)
การแทน "Medusa Store" ในหน้า account (register, metadata `@login`/`profile`) **ไม่ใช่**ขอบเขตของ CORE-14 — อยู่ใน CORE-18 (#80, AC-61, กฎข้อ 38)

### ข้อตัดสินของ owner (follow-up CORE-6, 2026-10-25)
- ADR-013 accepted
- ~~Q-F2~~ `/buy/[items]` เก็บไว้แต่บังคับล็อกอิน; ปิด UCP (`/ucp/*`, `lib/ucp/*`, `cart/resume`) ทั้งชุดใน v1 (เปิดภายหลังต้องมี ADR)
- ~~Q-F3~~ ปิด order transfer ทั้งชุด (request/accept/decline/cancel)

## Follow-up รอบ 4 จาก review/qa + ข้อตัดสินของ owner (2026-10-26)
ไม่เปลี่ยนนิยามของ CORE-12 (#51) — AC-35 แก้เฉพาะถ้อยคำของ `calculate` (ดูใน AC-35); กฎข้อ 15 เพิ่มลำดับ release (runbook ใน
`docs/ops/production.md`) ไม่มี task โค้ด
Out of scope: rate limit ของ `/store/search` (OPS-3), ข้อความ UI อื่นของหน้า `/store` (CORE-4b)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| คำนวณราคา/ภาษีของสินค้าตาม cart | `GET /store/products*`, `/store/product-variants*` รับ `cart_id` ใน query แล้วใช้ region/ที่อยู่ของ cart นั้น — **ไม่ตรวจเจ้าของ cart** (QA พบ: cart ของคนอื่นได้ 200) | ขยาย: middleware ของ CORE-12 (ADR-013) ตรวจ `query.cart_id` (CORE-12b) |
| auth แบบไม่บังคับ | `authenticate("customer", ["session","bearer"], { allowUnauthenticated: true })` | ใช้ตามเดิม (เฉพาะเมื่อมี `cart_id`) |
| ค้นหาสินค้าบนหน้า store | `/store/search` + `@medusajs/instantsearch-adapter` ของ starter | ใช้ตามเดิม; แก้ฝั่ง storefront เมื่อ error (CORE-15) |
| ที่วาง evidence ของ hotfix | ไม่มี (convention ของเรา, CORE-5b) | กำหนด convention (กฎข้อ 27) ไม่แก้โค้ด |

### Data model / Workflows
none

### API routes (CORE-12b)
ไม่มี route ใหม่ เพิ่ม middleware ใน `src/api/store/ownership/` บน `GET /store/products`, `GET /store/products/:id`,
`GET /store/product-variants`, `GET /store/product-variants/:id` และ store route อื่นของ Medusa 2.22.1 ที่อ่าน `cart_id` จาก query
(builder ค้น source ของ `@medusajs/medusa` `api/store/**` แล้วระบุรายการครบใน PR) — ทำงาน**เฉพาะเมื่อ query มี key `cart_id`**:
ไม่มี token → 401; มี token แต่ cart ไม่ใช่ของผู้เรียก/ไม่พบ/ค่าไม่ใช่ string เดี่ยว → 404 (helper `cartOwner`/`assertOwner` ของ CORE-12);
ไม่มี `cart_id` → ผ่านโดยไม่ต้อง auth (การเรียกดูยังเป็นสาธารณะ)

### Business rules
27. (evidence ของ hotfix/chore ที่ไม่มี task id) ผล test ใส่ใน body ของ PR เท่านั้นเป็นค่าเริ่มต้น; ถ้าต้องเก็บไฟล์ใช้
    `docs/evidence/ops/HOTFIX-<เลข PR>[-tests.txt|/]` ซึ่งตรง `TASK_ID_RE` (ดูกฎข้อ 11) อยู่แล้ว — ไม่แก้ regex/budget test
    (`docs/evidence/README.md`)
28. (CORE-12b, ADR-013) store route ของ Medusa ที่ใช้ `cart_id` ใน query เพื่อคำนวณราคา/ภาษี ต้องผ่านกฎ 22 **เมื่อมี `cart_id`** เท่านั้น
29. (CORE-15) เมื่อ `/store/search` ตอบ error หน้า `/store` ต้อง**หยุดยิง request** (ไม่มี retry อัตโนมัติวนไม่จบ; เปลี่ยน filter/หน้า/ค้นหาใหม่
    โดยผู้ใช้ = request ใหม่ได้ตามปกติ) และแสดง `data-testid="products-error"` เป็นข้อความภาษาไทย (ADR-014) แทนรายการสินค้า

### Acceptance criteria (follow-up รอบ 4)
- AC-51 (CORE-12b) Given customer A มี cart CA (region Thailand) และ B ล็อกอิน When B เรียก `GET /store/products?cart_id=CA`,
  `GET /store/products/:id?cart_id=CA`, `GET /store/product-variants?cart_id=CA`, `GET /store/product-variants/:id?cart_id=CA` Then ทุกตัว 404;
  When A เรียกชุดเดียวกัน Then 200 และ `calculated_price` เท่ากับก่อนเพิ่ม middleware (integration http)
- AC-52 (CORE-12b) Given ไม่มี token When เรียก 4 route ใน AC-51 พร้อม `cart_id=CA` Then 401; When ไม่มี `cart_id` (มี `region_id`) Then 200
  ทั้ง 4 route (การเรียกดูสาธารณะไม่เปลี่ยน)
- AC-53 (CORE-12b) Given A ล็อกอิน When `cart_id=` (ว่าง), `cart_id=cart_ไม่มีจริง`, หรือ `cart_id=CA&cart_id=CA` (array) Then ไม่ใช่ 200
  (404 จาก middleware หรือ 400 จาก validator ของ Medusa) และไม่มี 5xx
- AC-54 (CORE-15, กฎข้อ 29) Given storefront + backend ที่ seed แล้ว และ Playwright `page.route("**/store/search**")` ตอบ 500 ทุกครั้ง
  When เปิด `/th/store` แล้วรอ 6 วินาที Then จำนวน request ไป `/store/search` ≤ 3 (นับด้วย `page.on("request")`), `products-error` มองเห็นได้
  และ textContent มีอักษรไทย, ไม่มี `pageerror` (e2e, screenshot)
- AC-55 (CORE-15) Given สถานะของ AC-54 When ยกเลิก route mock แล้ว reload Then เห็นการ์ดสินค้า (test id ของการ์ดใน store-hits) และ
  ไม่มี `products-error` (e2e)
- AC-69 (CORE-15, D-1 จาก qa CORE-4b2) Given Playwright context locale `en-US` When เปิด `/th/store` Then ป้ายช่วงราคาใต้ slider ตัวกรองราคา
  แสดงสกุลเงินแบบ `฿` (ผ่าน `convertToLocale`) ไม่มีสตริง `THB` — ป้ายค่าต่ำสุดและสูงสุดแต่ละตัวตรง `/^฿[\d,]+(\.\d{2})?$/` ทั้งก่อนและหลังลาก slider
  (e2e; หา element ด้วย `data-testid` ที่ CORE-15 เพิ่มให้ป้ายถ้ายังไม่มี)

### แผนการทดสอบ (follow-up รอบ 4)
| ระดับ | AC |
|------|----|
| unit (Jest) | resolver `cart_id` จาก query: ไม่มี key → ข้าม, string → ตรวจ, array/ว่าง → 404 |
| integration http | AC-51, AC-52, AC-53 |
| e2e | AC-54, AC-55, AC-69 |

### Tasks (follow-up รอบ 4)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-12b | **ความปลอดภัย (เล็ก)**: ขยาย ownership middleware ของ CORE-12 (`src/api/store/ownership/`) ให้ตรวจ `query.cart_id` บน products/product-variants (+ store route อื่นที่อ่าน `cart_id` จาก query ตามที่ตรวจ source) ตามกฎข้อ 28 + integration test | AC-51..53 | CORE-12 |
| CORE-15 | storefront: หน้า `/store` หยุดยิง `/store/search` ซ้ำเมื่อ error และแสดง `products-error` ภาษาไทย (กฎข้อ 29) + e2e; รวม defect D-1 จาก qa CORE-4b2: ป้ายช่วงราคาใต้ slider (`store-refinements/price-range.tsx` `formatAmount`) ใช้ `convertToLocale` แสดง `฿590` ไม่ใช่ `THB 590` เมื่อ browser เป็น en-US (AC-69) | AC-54, AC-55, AC-69 | CORE-9 |
CORE-12b ∥ CORE-15 ∥ CORE-13 (CORE-12b แตะ `src/api/store/ownership/` — ถ้า CORE-13 แตะไฟล์เดียวกันให้ตัวที่ merge ทีหลัง rebase);
CORE-12b ควร merge ก่อน release แรกที่เปิดให้ลูกค้าจริงใช้ (เหมือน CORE-12); CORE-15 กับ CORE-4b แตะ `store-hits` เดียวกัน — ตัวที่ merge ทีหลัง rebase

## Follow-up รอบ 5 + ข้อตัดสินของ owner (2026-10-26)
บันทึก CORE-16 (merge แล้ว #63) ตามที่ทำจริง, CORE-17 (#71 — AC-60a..f ตรงกับ AC-a..f ใน body ของ PR ตามที่ reviewer ขอ
และระบุว่า rule รับเฉพาะ operator `eq` ตามที่ #71 ทำ (rule แบบ `in` ถูกปฏิเสธโดยการออกแบบ ไม่บังคับ test แยก); ส่วนที่เพิ่มจาก review
แยกเป็น CORE-21) และ follow-up จาก qa/review
ไม่เปลี่ยนนิยามของ CORE-11 (#64), CORE-4b2 (#70); CORE-14 (ยังไม่เริ่ม) ได้ขอบเขตเพิ่ม 1 ข้อ (ลบหน้า order transfer, AC-56); CORE-10 (ยังไม่เริ่ม)
ได้ขอบเขตเพิ่ม 1 ข้อ (ชื่อ option ไทย, AC-68); CORE-18 เพิ่มการลบ `product-onboarding-cta` (AC-67)
Out of scope: นโยบายคืนสินค้า/ค่าส่งคืนจริง (Q-F1 ยังเป็น placeholder), การรับของคืน/refund ฝั่ง admin (ใช้หน้า order ของ Medusa admin ตามเดิม)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ (2.22.1) | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ลูกค้าขอคืนสินค้า | `POST /store/returns` → `createAndCompleteReturnOrderWorkflow` | ใช้ตามเดิม + middleware ปิดฟิลด์ที่ store ไม่ควรกำหนด (CORE-16) และตรวจ option (CORE-17) |
| return shipping option | shipping option ที่มี rule `is_return=true` (+ `enabled_in_store`) ใน service zone | ใช้ตามเดิม: seed สร้าง "Standard return" (CORE-16) |
| stock location ↔ sales channel | link `sales_channel ↔ stock_location` ของ Medusa (อ่านด้วย `query.graph`) | ใช้ตามเดิมใน CORE-21 |
| เหตุผลการคืน | Return reasons (`GET /store/return-reasons`, admin) | ใช้ตามเดิม (CORE-20) |
| รับของคืน / refund | admin order page (receive return, refund) | ใช้ตามเดิม — store ห้าม `receive_now` |
| หน้าขอคืนสินค้าใน storefront | ไม่มีใน starter | custom page (CORE-20) |
| ตัวนับ cart / search drawer / ปุ่ม "Continue to review" | starter (มี bug เดิม) | แก้ใน storefront (CORE-19a/b) |
| เนื้อหาหน้าร้าน (hero, footer) | starter มีข้อความโฆษณา Medusa/Next.js/GitHub | แทนด้วยเนื้อหาร้าน (CORE-18) |

### Data model / Workflows
none (CORE-16/17 เป็น middleware บน route ของ Medusa; seed เพิ่ม shipping option)

### API routes
ไม่มี route ใหม่ — middleware บน `POST /store/returns` ต่อจาก auth + ownership ของ CORE-13 (`src/api/store/ownership/`):
- CORE-16 (`rejectStoreReturnOverrides`, อ่าน `req.body` ดิบ): body มี key `return_shipping.price`, `receive_now` หรือ `location_id`
  (ค่าใดก็ได้ รวม `0`/`false`) → 400 `invalid_data` ข้อความระบุชื่อฟิลด์; body/`return_shipping` ที่ไม่ใช่ object → ปล่อยให้ validator ของ core ตอบ
- CORE-17: `return_shipping.option_id` ต้องเป็น shipping option ที่ (1) มี rule `is_return` = `"true"`, (2) มี rule `enabled_in_store` = `"true"`,
  (3) อยู่ใน service zone ที่ครอบที่อยู่จัดส่งของ order (geo zone ตาม `order.shipping_address.country_code`) — ไม่ผ่านข้อใด หรือ id ไม่มีจริง → 400 `invalid_data`
  rule ข้อ (1)/(2) นับว่าผ่าน**เฉพาะ operator `eq`** กับค่า `"true"` — rule ที่ใช้ operator อื่น (เช่น `in` แม้ค่าเป็น `["true"]`) ถือว่าไม่ผ่าน (ตามที่ #71 ทำ
  และ reviewer ยอมรับ 2026-10-26); ทำงานหลัง auth + ownership ของ CORE-13 (ADR-013)
- CORE-21 (follow-up review #71): นอกจากข้างบน stock location ของ return option (location ของ fulfillment set ที่ service zone ของ option สังกัด)
  ต้องผูกกับ sales channel ของ order (`order.sales_channel_id`) — ไม่ผูก → 400 `invalid_data`

### Business rules
30. (CORE-16) store กำหนดราคาส่งคืน, stock location ที่รับคืน และการรับของคืนทันทีเองไม่ได้ — ราคา/location มาจาก return option,
    admin เป็นผู้รับของคืน
31. (CORE-16) seed มี return option "Standard return" หาด้วย `type.code = "standard-return"` (ไม่ใช่ชื่อ): flat, provider/service zone/
    shipping profile เดียวกับ "Standard", rules `is_return=true` + `enabled_in_store=true`, ราคา THB = 0 ถ้า `free_returns` ไม่เช่นนั้น =
    `shipping_rate` (`DEFAULT_REGION_STORE_POLICIES`, ตอนนี้ 10 THB placeholder ตาม Q-F1); seed สร้างเฉพาะเมื่อยังไม่มี (รันซ้ำได้) — admin ที่จะ
    เลิกใช้ให้ปิด `enabled_in_store` แทนการลบ (ลบแล้ว seed ครั้งถัดไปสร้างกลับ)
32. (CORE-17) return option ที่ลูกค้าเลือกต้องผ่านเงื่อนไข 3 ข้อใน "API routes" — **ต้อง merge ก่อน release แรกที่เปิดให้ลูกค้าจริงใช้**
33. (CORE-18, owner) storefront ห้ามมีข้อความ/ลิงก์โฆษณาของ starter (Medusa, Next.js, GitHub, `medusajs.com`, `github.com`) ที่ผู้ใช้เห็น
    ใช้เนื้อหาร้านภาษาไทย — จนกว่า owner ส่งเนื้อหาจริงใช้ placeholder ไทยที่มีคอมเมนต์ `TODO(owner-content)` — ต้องเสร็จก่อน release แรก
    (owner 2026-10-26: placeholder ไทยไปก่อน รวมเป็นค่าคงที่ที่แก้ได้ง่าย) และไม่มี component ของ starter ที่ลิงก์ไป `localhost:7001`
    (`product-onboarding-cta`)
34. (CORE-19a) การลบ item ใน cart dropdown ต้องอัปเดตตัวนับใน nav โดยไม่ต้อง reload (starter เดิมไม่อัปเดต)

### Acceptance criteria (follow-up รอบ 5)
- AC-56 (CORE-14a) Given storefront When `GET /th/order/<id>/transfer/<token>`, `.../accept`, `.../decline` Then 404; และไม่มีไฟล์ใต้
  `apps/storefront/src/app/[countryCode]/(main)/order/[id]/transfer/` และไม่มีการเรียก `/store/orders/*/transfer` ใน `apps/storefront/src` (grep ใน test)
- AC-57 (CORE-16 ✓ #63) Given order OA ของ A (2 ชิ้น fulfill แล้ว) When A `POST /store/returns` พร้อม `return_shipping.price: 0`,
  `receive_now: true` (คืนครบ), `receive_now: false`, หรือ `location_id: <stock location จริง>` (ทีละกรณี) Then 400 `type=invalid_data`
  และ OA ไม่มี return (integration http `store-returns-overrides.spec.ts`; unit `return-overrides.unit.spec.ts`)
- AC-58 (CORE-16 ✓ #63) Given seed When A `POST /store/returns` ด้วย `return_shipping: { option_id: <Standard return> }` ไม่มีฟิลด์ต้องห้าม
  Then 200, return `status=requested`, `received_at=null`, shipping method มี `shipping_option_id` = option นั้นและ `amount` = ราคาตามกฎข้อ 31,
  fulfillment ของ return ไปที่ stock location ของ option
- AC-59 (CORE-16 ✓ #63) Given DB ว่าง When seed Then มี option `type.code="standard-return"` 1 รายการตามกฎข้อ 31 (name "Standard return",
  `price_type=flat`, `provider_id=manual_manual`, มี location); Given DB ที่ seed ก่อน CORE-16 (ลบ option ออก) When seed 2 ครั้ง Then มี 1 รายการ
  (integration `seed.spec.ts`)
- AC-60 (CORE-17, ตรงกับ AC-a..AC-f ใน body ของ PR #71) Given order OA ของ A (fulfill แล้ว, ที่อยู่ประเทศ TH) When A `POST /store/returns` ด้วย
  `return_shipping.option_id` = … Then:
  - AC-60a option ที่ไม่ใช่ return (เช่น "Standard" ขาออก, `is_return` ≠ `"true"`) → 400 `invalid_data` ข้อความ `Shipping option is not a return option`
    และ OA ไม่มี return
  - AC-60b return option ที่ `enabled_in_store` ≠ `"true"` (rule ที่ใช้ operator อื่นที่ไม่ใช่ `eq` เช่น `in` ถือว่าไม่ผ่านเช่นกัน) → 400 ข้อความ
    `Return shipping option is not available in store` และ OA ไม่มี return
  - AC-60c return option ใน service zone ที่ไม่ครอบที่อยู่ของ order (zone ประเทศอื่น สร้างใน test) หรือ order ไม่มี `country_code` → 400 `invalid_data` ข้อความ
    `Return shipping option does not serve the order's shipping address` และ OA ไม่มี return
  - AC-60d id ที่ไม่มีจริง → 400 `invalid_data` (ไม่ใช่ 500) และ OA ไม่มี return
  - AC-60e "Standard return" จาก seed → 200 (AC-58 ยังผ่าน)
  - AC-60f ตรวจ option หลัง customer auth + owner check (CORE-13) และ override check (CORE-16): ไม่มี token → 401; customer B → 404
    (test 401/404 ของ CORE-13 ใช้ยืนยันได้) — ไม่ห่อ route ของ Medusa (ADR-013)
  (integration http `store-returns-*.spec.ts`; unit ของตัวตรวจ rule ถ้าแยกเป็น pure function)
- AC-66 (CORE-21) Given return option R ที่ผ่าน AC-60 ทุกข้อ แต่ stock location ของ fulfillment set ของ R ไม่ผูกกับ sales channel ของ OA (สร้างใน test)
  When A `POST /store/returns` ด้วย R Then 400 `invalid_data` และ OA ไม่มี return; "Standard return" จาก seed → 200 (integration http)
- AC-67 (CORE-18) Given `apps/storefront/src` Then ไม่มีโฟลเดอร์/การ import `product-onboarding-cta` และไม่มีสตริง `localhost:7001` (grep ใน test);
  PDP ของสินค้า seed ยังแสดงปกติ (e2e ของ AC-61)
- AC-68 (CORE-10, review #70) Given DB ว่าง When รัน seed Then `title` ของทุก product option ของสินค้าตัวอย่าง (เดิม `Size`, `Color`) มีอักษรไทย
  (`/[฀-๿]/`); ค่า option ที่เป็นรหัสสากล (เช่น `S`, `M`, `L`, `XL`) คงเดิมได้, ค่าที่เป็นคำ (เช่น `Black`, `White`) เป็นไทย; `handle` ของสินค้าเท่าเดิม
  (integration seed)
- AC-61 (CORE-18, กฎข้อ 33) Given storefront + backend ที่ seed แล้ว When e2e เปิด `/th` (home), `/th/store`, PDP ของสินค้า seed และ
  `/th/account` (ไม่ล็อกอิน) Then **ข้อความที่ storefront เขียนเอง** ไม่ตรง `/Medusa|Next\.js|GitHub/i` และไม่มี `a[href*="github.com"]`,
  `a[href*="medusajs.com"]`, `a[href*="nextjs.org"]`; hero และ footer มีอักษรไทย (screenshot home)
  (แก้ถ้อยคำรอบ 6) ข้อมูลจาก backend (ชื่อสินค้า/option/collection/category จาก seed) **ไม่นับ** ตาม ADR-014 ข้อ 4 (และกฎ CORE-4 ข้อ 5): e2e clone `document.body`
  แล้วลบ element ข้อมูลสินค้าที่หาด้วย `data-testid` (เช่น ชื่อสินค้าบนการ์ด/PDP, option value, ชื่อ collection/category) ออกก่อนอ่าน `innerText` — ระบุรายการ
  test id ที่ตัดออกในตัว test; (รอบ 6, review #80) e2e สลับไปฟอร์มสมัครบน `/th/account` แล้วตรวจข้อความแบบเดียวกัน และ `document.title`/meta description
  ของหน้า login และ profile ไม่ตรง `/Medusa/i` — CORE-18 แทน "Medusa Store" ใน `register/index.tsx`, `@login/page.tsx`, `@dashboard/profile/page.tsx`
  ด้วย `STORE_NAME` (กฎข้อ 38) จึง**ไม่มี**รายการยกเว้นรายไฟล์ใน test
- AC-62 (CORE-19a, กฎข้อ 34) Given ลูกค้าล็อกอินมี cart 2 line (qty 1, 1) When เปิด cart dropdown แล้วกดลบ line หนึ่ง Then ตัวนับใน nav
  (หาด้วย test id) เป็น 1 ภายใน 5 วินาทีโดยไม่ reload (e2e)
- AC-63 (CORE-19a) Given viewport 375×812 When เปิด search drawer แล้วพิมพ์ข้อความ 200 ตัวอักษรไม่มีช่องว่าง Then
  `document.documentElement.scrollWidth <= 375` และ input/ผลลัพธ์ไม่ล้นออกนอก drawer (`scrollWidth <= clientWidth` ของ container) (e2e, screenshot)
- AC-64 (CORE-19b) Given checkout ที่กรอกที่อยู่/shipping/payment ครบ When กด "Continue to review" **ครั้งเดียว** วนซ้ำ 20 รอบ (cart ใหม่ทุกรอบ หรือ
  ย้อนกลับขั้น payment) Then ทุกรอบ URL มี `step=review` ภายใน 10 วินาทีนับจากคลิก (เมื่อ backend ไม่ถูกหน่วงใน e2e; ถ้า backend ช้า งบ 5/10 วินาทีของกฎข้อ 71 นับจากจุดเริ่มล็อกตามกฎข้อนั้น — แก้ถ้อยคำรอบ 26); และ helper `continueToReview` ใน `e2e/support/stripe.ts` ไม่มีการกดซ้ำ
  (retry click) แล้ว (e2e + grep)
- AC-65 (CORE-20) Given order ของ A ที่ fulfill แล้ว When A เปิดหน้า order detail แล้วกดขอคืนสินค้า (`data-testid="order-return-button"`) เลือก item,
  จำนวน, เหตุผล (จาก return reasons ของ Medusa) แล้วยืนยัน Then มี return `requested` ของ order นั้นใน DB ที่ใช้ option "Standard return" และหน้าแสดง
  ข้อความสำเร็จภาษาไทย (`order-return-success`); request ที่ storefront ส่งไม่มีฟิลด์ต้องห้ามของกฎข้อ 30; order ที่ยังไม่ fulfill ไม่มีปุ่ม (e2e, screenshot)

### แผนการทดสอบ (follow-up รอบ 5)
| ระดับ | AC |
|------|----|
| unit (Jest) | AC-57 (`storeReturnOverrides`), AC-60a..b (ตัวตรวจ rule `eq`/`in` ถ้าแยกเป็น pure function) |
| unit (Vitest/grep storefront) | AC-67 |
| integration http | AC-57, AC-58, AC-59, AC-60a..f, AC-66 |
| integration (seed) | AC-68 |
| e2e / route test ของ storefront | AC-56, AC-61, AC-62, AC-63, AC-64, AC-65 |

### Tasks (follow-up รอบ 5)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-16 | ✓ #63 — middleware ปฏิเสธ `return_shipping.price`/`receive_now`/`location_id` บน `POST /store/returns` + seed "Standard return" | AC-57..59 | CORE-13 |
| CORE-17 | **ความปลอดภัย**: ตรวจ `return_shipping.option_id` ตามกฎข้อ 32 (`is_return`, `enabled_in_store` แบบ operator `eq` เท่านั้น, service zone ของ order) + integration test — ปิดก่อน release แรก | AC-60a..f | CORE-16 |
| CORE-18 | storefront: แทนข้อความ/ลิงก์โฆษณาของ starter (hero, footer, nav, metadata) ด้วยเนื้อหาร้านภาษาไทย placeholder (owner 2026-10-26: ใช้ placeholder ไปก่อน รวมไว้เป็นค่าคงที่ในไฟล์เดียว เช่น `src/lib/store-content.ts` (ไม่สร้างโฟลเดอร์ `lib/constants/` ชนกับ `lib/constants.tsx`) ที่มี `TODO(owner-content)` ให้แก้ง่าย) + ลบ component `product-onboarding-cta` ของ starter (ลิงก์ไป `localhost:7001`, review #70) + แทน "Medusa Store" ในหน้า account ด้วย `STORE_NAME` (รอบ 6, review #80, กฎข้อ 38) — ก่อน release แรก | AC-61, AC-67, AC-74 | CORE-4b2 (#70; แตะ layout/home/PDP ที่ 4b2 แปลแล้ว) |
| CORE-21 | (เล็ก, follow-up review #71) `POST /store/returns`: stock location ของ return option ต้องผูกกับ sales channel ของ order (ต่อจาก middleware ของ CORE-17) — เขียน test AC-66 ก่อน ถ้า `createAndCompleteReturnOrderWorkflow` ของ Medusa ปฏิเสธให้อยู่แล้ว (test ผ่านโดยไม่แก้) PR มีแค่ test; **เพิ่มรอบ 6**: test AC-60c กรณี order ไม่มี `country_code` (AC-70) + error "ไม่พบ option" ไม่สะท้อน `option_id` จาก input (AC-71) | AC-66, AC-70, AC-71 | CORE-17 (#71; แตะ middleware เดียวกัน) |
| CORE-19a | storefront: ตัวนับ cart ใน nav อัปเดตหลังลบใน dropdown + search drawer ไม่ล้นที่ 375px | AC-62, AC-63 | CORE-4b2 (แตะ `modules/layout`, `modules/search`) |
| CORE-19b | storefront: ปุ่ม "Continue to review" ไม่ค้าง + ลบการกดซ้ำใน `continueToReview` ของ e2e — (แก้ถ้อยคำรอบ 11 ตาม review #151) ต้นเหตุจริงคือ **race**: server action ที่สร้าง payment session คืนผลก่อน cart ใหม่เข้า props ของ component → กด Continue แล้วสร้าง session ซ้ำ; แก้โดยล็อกปุ่มจน cart มี session ของ provider ที่เลือก (ไม่ใช่ `router.push` ของ starter ตามที่เขียนเดิม) — ◐ #151; กรณี RSC refresh ไม่มาถึงแล้วปุ่มล็อกค้าง → CORE-19e | AC-64 | CORE-4d (แตะไฟล์ checkout เดียวกัน) |
| CORE-20 | (◐ #112) storefront: หน้าขอคืนสินค้าจาก order detail (เลือก item/จำนวน/เหตุผล → `POST /store/returns` ด้วย return option ของร้าน) ข้อความไทย + path ใหม่ใน ESLint rule (กฎ CORE-4 ข้อ 4) | AC-65 | CORE-17, CORE-4c2 (แตะ `modules/order`) |
CORE-17 ∥ CORE-18 ∥ CORE-19a; CORE-19b หลัง CORE-4d; CORE-20 หลัง CORE-17 และ CORE-4c2; CORE-21 หลัง CORE-17 (∥ CORE-20) — CORE-17, CORE-18
อยู่บนเงื่อนไข release แรก (CORE-21 แนะนำก่อน release แรก ไม่บังคับ: ร้านมี sales channel/stock location เดียว)
CORE-14 เพิ่มขอบเขต: ลบหน้า order transfer `(main)/order/[id]/transfer/**` และโค้ดที่เรียก transfer ใน `lib/data` (AC-56; backend ปิด route แล้วใน CORE-13)
— ส่วนนี้อยู่ใน CORE-14a (#81) ตามการแยกรอบ 6

### Open questions (รอบ 5)
- ~~Q-F4~~ ตัดสินแล้ว (owner 2026-10-26): CORE-18 ใช้เนื้อหา placeholder ภาษาไทยไปก่อน เก็บเป็นค่าคงที่ที่แก้ได้ง่าย (กฎข้อ 33) owner ส่งเนื้อหาจริง
  ภายหลัง = แก้ค่าคงที่ ไม่ต้องมี task ใหม่
- ~~Q-F5~~ (CORE-20) **owner ตัดสิน 2026-10-26**: ปุ่มขอคืนแสดงเฉพาะภายใน N วันหลังได้รับของ (นับจาก `delivered_at` ของ fulfillment ถ้าไม่มีใช้ `shipped_at`; ใช้ `return_window_days` ใน region metadata ที่
  storefront อ่านอยู่แล้ว; ~~backend ไม่บังคับใน v1~~ — **owner เปลี่ยนเป็นบังคับ 2026-10-27 (Q-F6, CORE-20b)**) และซ่อนสำหรับ e-voucher/item ที่ไม่ต้องจัดส่ง (spec 02 กฎข้อ 6)

## Follow-up รอบ 6 จาก review/qa (2026-10-26)
แยก CORE-14 เป็น 14a (#81)/14b + follow-up 14c (transferCart 404 ตอน login); เพิ่มขอบเขตเล็กให้ CORE-10, CORE-21 และ CORE-18 (#80: "Medusa Store" ในหน้า account
→ `STORE_NAME`) และยืนยันขอบเขต CORE-4d; แก้ถ้อยคำ AC-61 (CORE-18) ให้ไม่นับข้อมูลจาก backend;
บันทึก nit ของ CORE-12b; CORE-15 AC-69 มีอยู่แล้ว (เติมรายละเอียด regex)
Out of scope: เปลี่ยนชื่อไทยใน DB ที่ seed ไปแล้ว (seed ไม่ rename resource ที่มีอยู่ — กฎข้อ 36)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| category ที่มี handle คงที่ | `createProductCategoriesWorkflow` รับ `handle` (ไม่ส่ง = สร้างจาก `name`) | ใช้ตามเดิม: ส่ง `handle` เองเพราะชื่อเป็นไทย |
| error ของ request ที่ไม่ถูกต้อง | `MedusaError(INVALID_DATA, message)` → 400 | ใช้ตามเดิม (ข้อความคงที่ ไม่ต่อ input) |
| โอน cart เข้าบัญชีตอน login | `POST /store/carts/:id/customer` (starter เรียกผ่าน `transferCart()` ใน `lib/data/customer.ts`) + ownership ของ CORE-12 | ใช้ตามเดิม; storefront จัดการ 404 (CORE-14c, กฎข้อ 40) |

### Data model / Workflows / API routes
none

### Business rules
35. (CORE-10, รอบ 6) ชื่อ category ตัวอย่างใน seed เป็นภาษาไทย และส่ง `handle` คงที่ `shirts`, `sweatshirts` (= handle ที่ Medusa สร้างจากชื่ออังกฤษเดิม —
    URL `/categories/<handle>` และ e2e ไม่เปลี่ยน); seed หา category ด้วย `handle` (กฎข้อ 17)
36. (CORE-10, รอบ 6) `README.md` หัวข้อ local dev ระบุ: ต้องตั้ง `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` ใน `apps/backend/.env` เอง (ไม่มีค่าตัวอย่าง กฎข้อ 18)
    และตั้ง `E2E_ADMIN_EMAIL`/`E2E_ADMIN_PASSWORD` (หรือใช้ค่า `SEED_ADMIN_*` เดียวกัน ตามที่ `e2e/support/medusa.ts` อ่าน) ก่อนรัน e2e admin; DB ที่ seed ก่อน
    CORE-10 จะ**ไม่**ได้ชื่อไทย (seed ไม่เปลี่ยนชื่อ resource ที่มีอยู่) → ต้อง reset DB (drop + `db:migrate` + `seed`) ถ้าต้องการชื่อไทย
37. (CORE-21, review #71) error ของ middleware ตรวจ return option ใช้ข้อความคงที่ — ห้ามต่อค่า `return_shipping.option_id` (หรือ input อื่น) ลงใน `message`
    (ไม่สะท้อน input ของผู้ใช้กลับ)
38. (**CORE-18 #80**, รอบ 6 ตาม review — ไม่ใช่ CORE-14) แทนคำ "Medusa Store" ที่ storefront เขียนเองใน `modules/account/components/register/index.tsx`
    (heading, คำอธิบาย, ข้อความยอมรับเงื่อนไข) และ `metadata.description` ของ `app/[countryCode]/(main)/account/@login/page.tsx` และ `.../@dashboard/profile/page.tsx`
    ด้วย `STORE_NAME` (`lib/util/site.ts`; ค่าเป็นเนื้อหาร้าน placeholder ตามกฎข้อ 33 ไม่ใช่ "Medusa Store") — ข้อความรอบ ๆ ยังเป็นอังกฤษได้จนกว่า CORE-4c1 แปล
    (ไฟล์อยู่ใน path ของ 4c1; ตัวที่ merge ทีหลัง rebase) ตรวจด้วย AC-61; **#80 แทนชื่อร้านใน checkout ไปแล้วด้วย** (`(checkout)/layout.tsx` และ
    `checkout/components/review/index.tsx`: "Medusa Store" → `STORE_NAME`, ลบ `MedusaCTA`) — CORE-4d และ reviewer ห้าม revert ส่วนนี้ (กฎข้อ 39)
39. (CORE-4d, ยืนยันรอบ 6) การแทนชื่อร้าน/ลบ `MedusaCTA` ใน checkout ทำแล้วใน CORE-18 (#80, กฎข้อ 38); CORE-4d เหลือเพียง**แปลเป็นไทย** ประโยคยอมรับเงื่อนไข
    ในขั้น review (`modules/checkout/components/review/index.tsx` "By clicking the Place Order button…") และข้อความอื่นใน `(checkout)/layout.tsx` โดยคง `STORE_NAME`
    ไว้ — อยู่ใน path 4d ของตาราง AC-49 อยู่แล้ว ไม่ใช่ task ใหม่ (AC-75)
40. (CORE-14c, review #81) login ขณะมี cookie `_medusa_cart_id` ที่ชี้ไป cart ของ customer อื่น (เช่น เครื่องที่ใช้ร่วมกัน): `transferCart()` ได้ 404 จาก ownership
    middleware ของ CORE-12 (ADR-013) → login ต้อง**สำเร็จ**ตามปกติ, ล้าง cookie cart นั้น (ไม่แสดง error ของ cart ให้ผู้ใช้) — 404 จาก transfer เท่านั้นที่ถูกกลืน
    error อื่น (5xx/network) ยังส่งต่อตามเดิม; ห้ามแก้ backend ให้โอน cart ของคนอื่น (ADR-013)

### Acceptance criteria (follow-up รอบ 6)
- AC-70 (CORE-21, AC-60c ส่วน "order ไม่มี `country_code`") Given order OA ของ A ที่ `shipping_address.country_code` เป็น null (หรือไม่มี shipping address —
  ตั้งใน test ผ่าน module) When A `POST /store/returns` ด้วย "Standard return" Then 400 `invalid_data` ข้อความ
  `Return shipping option does not serve the order's shipping address`, ไม่มี 5xx และ OA ไม่มี return (integration http)
- AC-71 (CORE-21, กฎข้อ 37) Given A ล็อกอิน When `POST /store/returns` ด้วย `return_shipping.option_id = "so_<script>x</script>"` (ไม่มีจริง) Then 400
  `invalid_data` และ `message` ไม่มีสตริง `so_<script>` / `option_id` ที่ส่งไป (เทียบ substring); ข้อความเท่ากันทุกครั้งไม่ว่า id ใด (integration http)
- AC-72 (CORE-10, กฎข้อ 35) Given DB ว่าง When รัน seed Then category ตัวอย่างทุกตัวมี `name` ที่มีอักษรไทยและ `handle` ∈ {`shirts`, `sweatshirts`};
  When รัน seed ซ้ำ Then จำนวน category ไม่เปลี่ยน; Given DB ที่มี category `handle=shirts` ชื่ออังกฤษ (สร้างใน test) When seed Then ไม่มี category ใหม่ที่
  `handle` ซ้ำความหมาย (เช่น `shirts-1`) และชื่อเดิมไม่ถูกเปลี่ยน (integration seed)
- AC-73 (CORE-10, กฎข้อ 36) Given `README.md` Then มีหัวข้อ local dev ที่กล่าวถึง `SEED_ADMIN_PASSWORD`, `E2E_ADMIN_PASSWORD` และการ reset DB เพื่อให้ได้ชื่อไทย
  (unit test อ่านไฟล์ร่วมกับ AC-31)
- AC-74 (CORE-18 #80, กฎข้อ 38) Given `apps/storefront/src` When grep `Medusa Store` Then ไม่พบในไฟล์ register และ page ของ `@login`/`profile` และ
  `lib/util/site.ts` ไม่มีค่า `"Medusa Store"`; ส่วน e2e อยู่ใน AC-61 (ฟอร์มสมัคร + title/description) (unit grep)
- AC-76 (CORE-14c, กฎข้อ 40) Given customer B มี cart CB และ browser มี cookie `_medusa_cart_id=CB` (ตั้งใน test) When customer A login ผ่านฟอร์ม Then login สำเร็จ
  (เข้าหน้า account ของ A), ไม่มี error บนหน้า, cookie `_medusa_cart_id` ถูกล้างหรือชี้ cart ใหม่ของ A และ `CB.customer_id` ยังเป็น B; Given unit test ของ action
  login (mock SDK) ที่ transfer ได้ 500 Then error ถูกส่งต่อ (e2e + unit Vitest)
- AC-75 (CORE-4d, กฎข้อ 39) Given checkout ขั้น review When e2e อ่าน textContent ของบล็อกยอมรับเงื่อนไข (test id ที่ CORE-4d เพิ่ม) Then มีอักษรไทยและไม่ตรง `/Medusa/i`;
  `(checkout)/layout.tsx` ไม่มีสตริง `Medusa Store` (grep) — เป็นส่วนหนึ่งของ AC-48 (4d)

### แผนการทดสอบ (follow-up รอบ 6)
| ระดับ | AC |
|------|----|
| integration http | AC-70, AC-71 (CORE-21) |
| integration (seed) | AC-72 (CORE-10) |
| unit (Jest อ่านไฟล์) | AC-73 (CORE-10) |
| unit grep + e2e | AC-74 (CORE-18), AC-75 (CORE-4d) |
| e2e + unit Vitest | AC-76 (CORE-14c) |

### Tasks (follow-up รอบ 6)
แยก CORE-14 เป็น CORE-14a (#81) / CORE-14b / CORE-14c (follow-up review #81) — ตาราง "Tasks (follow-up CORE-6)"; เพิ่มในแถวเดิม: CORE-10 (AC-72, AC-73;
ตาราง "Tasks (follow-up)"), CORE-21 (AC-70, AC-71; ตาราง "Tasks (follow-up รอบ 5)"), CORE-18 (AC-61 แก้ถ้อยคำ + AC-74, กฎข้อ 38) และ CORE-4d (AC-75; ตาราง Tasks ของ CORE-4)
- nit review CORE-12b: comment ที่อธิบาย `authenticate(..., { allowUnauthenticated: true })` ซ้ำกันใน `src/api/store/ownership/middlewares.ts` บรรทัด 52-58
  → เหลือที่เดียว (แก้ใน PR ของ CORE-12b ก่อน merge ถ้ายังไม่ merge มิฉะนั้นแก้ใน PR ถัดไปที่แตะไฟล์นี้ เช่น CORE-21 — ไม่เปิด PR แยก)
  **(รอบ 8)** ยังไม่ได้แก้ → ย้ายไปรวมในงานเล็ก GB-N1 (spec 04) พร้อม nit CORE-18: comment "onboarding status" ล้าสมัยใน `apps/storefront/src/middleware.ts` ราวบรรทัด 88

## Follow-up รอบ 7 จาก review/qa (2026-10-26)
แยก CORE-4c เป็น CORE-4c1 (#92) / CORE-4c2 (ตาราง AC-49 + ตาราง Tasks ของ CORE-4); follow-up review #92 และ qa รวมเข้า CORE-4c2; nit review CORE-14a รวมเข้า CORE-14c
(AC-41); กฎข้อ 11 อ้าง regex ของ #87
Out of scope: i18n (ADR-014), หน้า `/content/*` (ไม่สร้าง — ใช้หน้า policy ที่มีอยู่)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| หน้า policy | ไม่มีใน Medusa — storefront มี `(main)/{privacy,terms,...}/page.tsx` ของเราแล้ว | ใช้ตามเดิม (ลิงก์ให้ถูก) |
| แสดงวันที่ตามเขตเวลา | ไม่ใช่งานของ Medusa — `Intl.DateTimeFormat` option `timeZone` | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules
41. (CORE-4c2, qa #92) ลิงก์ "นโยบายความเป็นส่วนตัว" และ "ข้อกำหนดการใช้งาน" ในฟอร์มสมัคร (`modules/account/components/register/index.tsx`) ชี้ `/<cc>/privacy` และ
    `/<cc>/terms` (หน้าที่มีจริง) — ไม่ใช่ `/content/privacy-policy`, `/content/terms-of-use` ของ starter ซึ่งเป็น 404
42. (CORE-4c2, review #92) ทุกจุดใน storefront ที่แสดงวันที่/เวลา (`toLocaleDateString`, `toLocaleString`, `Intl.DateTimeFormat` — เช่น order card, overview, order detail)
    ระบุ `timeZone: "Asia/Bangkok"` เสมอ — server (UTC) กับ browser จึงได้ข้อความเดียวกัน (ไม่มี hydration mismatch) และวันไม่เพี้ยนช่วง 00:00–07:00 เวลาไทย;
    มีหลายจุดแล้วจึงรวมเป็น helper เดียวใน `lib/util/` ได้
43. (CORE-4c2, review #92) order card แสดงสินค้าสูงสุด 3 line และแสดง "+ N รายการ" เมื่อมีมากกว่า 3 line โดย N = จำนวน line ที่**ไม่ได้แสดง** (`items.length − 3`)
    — แก้ logic ของ starter ที่แสดง 3 แต่ลบ 4 และนับจาก `quantity`; ≤ 3 line ไม่แสดงตัวนับ
44. (CORE-4c1/4c2, review #92) test ที่ตรวจว่าข้อความที่ผู้ใช้เห็นใน `lib/data/*.ts` เป็นไทย ต้องหาข้อความจาก source ทุกรูปแบบที่ส่งออก (`throw new Error(…)`, string ที่ return
    เป็น error, template literal) แล้วตรวจทีละตัว — ห้าม hard-code จำนวนข้อความที่คาด (เช่น `toHaveLength(7)`) เพื่อให้ข้อความใหม่ถูกตรวจอัตโนมัติ
45. (CORE-4c2, qa #92) ข้อความ error ที่ storefront สร้างจาก `String(error)` (หรือ `error.toString()`) ต้องไม่มีคำนำหน้า `Error:` — ใช้ `error.message` (หรือข้อความไทยของเรา)
46. (CORE-22, qa #92 D-1 — defect ของ starter) `document.title` ของหน้า account เมื่อล็อกอินแล้วต้องตรงกับหน้า: overview "บัญชีของฉัน", profile "โปรไฟล์", addresses "ที่อยู่",
    orders "คำสั่งซื้อ", order detail "คำสั่งซื้อ #<display_id>" (ตามด้วยชื่อร้านได้) — ปัจจุบัน metadata ของ parallel route `@login` ทับ `@dashboard` ทุกหน้าเป็น "เข้าสู่ระบบ";
    หน้า login (ไม่ล็อกอิน) ยังเป็น "เข้าสู่ระบบ" builder ตรวจกลไก metadata ของ parallel route ใน Next เวอร์ชันที่ใช้จริงก่อนแก้
47. (CORE-22, D-2) profile ของลูกค้าที่ไม่มีเบอร์โทร (`phone` null/ว่าง) ต้องไม่แสดงสตริง `null`/`undefined` — แสดงข้อความไทยว่ายังไม่ได้ระบุ (หรือว่าง)
48. (CORE-22, D-3) panel แก้ไขของ account (Disclosure ของ starter) ที่**ปิดอยู่**ต้องไม่รับ click/focus — ปัจจุบันซ่อนด้วย `max-h-0 opacity-0` แต่ `overflow-visible`
    ทำให้ที่ 1280px การกด "แก้ไข" เบอร์โทรไปโดนปุ่มบันทึกที่ซ่อนของ editor อีเมล; panel ที่ปิดต้อง `overflow-hidden` + `pointer-events-none` (หรือ `inert`/ไม่ render)

### Acceptance criteria (follow-up รอบ 7)
- AC-77 (CORE-4c2, กฎข้อ 41) Given ไม่ล็อกอิน When e2e เปิด `/th/account` แล้วสลับไปฟอร์มสมัคร Then ลิงก์ `register-privacy-link` และ `register-terms-link` (test id ที่ 4c2
  เพิ่มถ้ายังไม่มี) มี `href` ลงท้าย `/th/privacy` และ `/th/terms`, ไม่มี `a[href*="/content/"]` ในหน้า และ `GET` ของทั้งสอง href ตอบ 200 (e2e)
- AC-78 (CORE-4c2, กฎข้อ 42) Given `2026-10-25T18:30:00Z` When จัดรูปแบบวันที่ด้วยโค้ดของ order card/overview ภายใต้ `TZ=UTC` และ `TZ=America/New_York` Then ได้วันที่ 26
  ต.ค. เหมือนกันทั้งสองกรณี (unit Vitest); Given `apps/storefront/src` Then ทุกการเรียก `toLocaleDateString(`/`toLocaleString(`/`new Intl.DateTimeFormat(` ระบุ
  `timeZone: "Asia/Bangkok"` หรือผ่าน helper ที่ระบุ (unit grep); Given e2e เปิดหน้า orders ของ account Then console ไม่มีข้อความ hydration mismatch
- AC-79 (CORE-4c2, กฎข้อ 43) Given order 5 line (qty 2 ทุก line) Then order card แสดงสินค้า 3 รายการ และตัวเลขใน `order-card-more-count` (test id) = 2; order 4 line qty 1 → 1;
  order 3 line qty 5 → ไม่มี `order-card-more-count` (unit/component Vitest)
- AC-80 (CORE-4c1/4c2, กฎข้อ 44) Given test ข้อความไทยของ `lib/data/*` When เพิ่ม `throw new Error("Something failed")` ชั่วคราวใน `lib/data/orders.ts` (หรือ `customer.ts`)
  Then test ล้มโดยไม่ต้องแก้ test (positive control บันทึกใน evidence); source ของ test ไม่มีการ assert จำนวนข้อความแบบตัวเลขตายตัว (review)
- AC-81 (CORE-4c2, กฎข้อ 45) Given action/data function ที่ห่อ error เป็นข้อความ When dependency throw `new Error("x")` (mock) Then ข้อความที่คืนไม่ขึ้นต้นด้วย `Error:`;
  Given `apps/storefront/src` Then ไม่มี `String(error)`/`String(err)`/`.toString()` ของ error ในข้อความที่ส่งให้ผู้ใช้ (unit Vitest + grep)
- AC-82 (CORE-22, กฎข้อ 46) Given customer ล็อกอิน When e2e เปิด `/th/account`, `/th/account/profile`, `/th/account/addresses`, `/th/account/orders`,
  `/th/account/orders/details/<id>` Then `document.title` (ค่าจริงใน browser) ของแต่ละหน้าต่างกันทั้ง 5, มีอักษรไทย, ไม่มีคำ "เข้าสู่ระบบ" และหน้า order detail มี `display_id`
  ของ order; Given ไม่ล็อกอิน When เปิด `/th/account` Then title มี "เข้าสู่ระบบ" (e2e)
- AC-83 (CORE-22, กฎข้อ 47) Given customer ที่ `phone` เป็น null When เปิด profile Then textContent ของบล็อกเบอร์โทร (test id ของ starter/เพิ่มใหม่) ไม่มี `null`/`undefined`
  (e2e หรือ component Vitest)
- AC-84 (CORE-22, กฎข้อ 48) Given viewport 1280×800 และ profile ที่ editor ทุกตัวปิด When คลิกปุ่ม "แก้ไข" ของเบอร์โทร (test id) Then editor เบอร์โทรเปิด, editor อีเมลยังปิด
  และไม่มี request update customer; Given editor ใดปิด Then panel ของ editor นั้นมี computed `pointer-events: none` (หรือ `inert`/ไม่อยู่ใน DOM) (e2e)

### แผนการทดสอบ (follow-up รอบ 7)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-78 (format + grep), AC-79, AC-80, AC-81, AC-83 (ถ้าเป็น component test) |
| e2e | AC-77, AC-78 (hydration), AC-41 nit (CORE-14c), AC-82, AC-83, AC-84 |

### Tasks (follow-up รอบ 7)
แยก CORE-4c → CORE-4c1 (#92) / CORE-4c2 ในตาราง Tasks ของ CORE-4 (AC-77..81 อยู่ใน CORE-4c2; AC-80 ส่วน `customer.ts` ทำใน #92 ถ้ายังไม่ merge มิฉะนั้นใน 4c2);
CORE-14c รับ nit AC-41
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-22 | (storefront เล็ก, qa #92 — defect ของ starter) title ของหน้า account ที่ล็อกอินแล้วตรงหน้า (D-1, กฎข้อ 46), เบอร์โทรว่างไม่แสดง `null` (D-2, กฎข้อ 47), panel แก้ไขที่ปิดไม่รับ click (D-3, กฎข้อ 48) + e2e | AC-82, AC-83, AC-84 | CORE-4c1 (#92) (∥ CORE-4c2; แตะ `modules/account`/`(main)/account` ที่ 4c2 แตะเฉพาะลิงก์ register/order card — ตัวที่ merge ทีหลัง rebase) |

## Follow-up รอบ 8 จาก qa CORE-22 (#99) — defect ของ starter (2026-10-26)
Out of scope: เปลี่ยนอีเมลของลูกค้า (ต้องเปลี่ยน auth identity — ไม่ทำใน v1)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| แก้เบอร์โทร | `POST /store/customers/me` (field `phone`) | ใช้ตามเดิม — builder ตรวจ validator 2.22.1 ว่าล้างค่าได้ด้วย `""` หรือ `null` ถ้าไม่ได้ทั้งคู่ให้หยุดและรายงาน |
| เปลี่ยนอีเมล | `POST /store/customers/me` ไม่ใช่ช่องทางเปลี่ยนอีเมลที่ login ได้ (ผูกกับ auth identity) — builder ยืนยันจาก validator | ไม่ทำ: ซ่อน editor อีเมล แสดงอย่างเดียว |
| หน้า 404 | `notFound()` ของ Next.js ตอบ HTTP 404 | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules
49. (CORE-23, qa #99) ลูกค้าลบเบอร์โทรได้: บันทึกช่องว่าง → `phone` ของ customer ว่าง/null และหน้า profile แสดงข้อความ "ยังไม่ได้ระบุ" ตามกฎข้อ 47
50. (CORE-23) editor อีเมลของ starter (TODO ที่แสดง success โดยไม่บันทึก) ถูกเอาออก — แสดงอีเมลแบบอ่านอย่างเดียว ไม่มีปุ่ม "แก้ไข" ของอีเมล
51. (CORE-23) หน้า order detail ของ account ที่หา order ไม่พบ (id ไม่มีอยู่/ไม่ใช่ของลูกค้า) ตอบ HTTP **404** ผ่าน `notFound()` (ไม่ใช่ soft 404 ที่ตอบ 200)
52. (CORE-23) เมื่อ token หมดอายุระหว่างบันทึก profile (เช่นเบอร์โทร) ต้องแสดงข้อความ error ภาษาไทย (หรือพาไปหน้า login) — ห้ามแสดง error ดิบของ React
    (เช่น "Minified React error #441") หรือข้อความอังกฤษ
53. (CORE-23) ข้อความ "ยังไม่ได้ระบุ" ของช่องที่ว่างใน profile จัดชิดแนวเดียวกับค่าของช่องอื่น (ไม่เยื้องขวา)

### Acceptance criteria (follow-up รอบ 8)
- AC-85 (กฎข้อ 49) Given customer ที่มีเบอร์ `0812345678` When ล้างช่องเบอร์ใน editor แล้วบันทึก Then `GET /store/customers/me` คืน `phone` ว่างหรือ null
  และบล็อกเบอร์โทรแสดง "ยังไม่ได้ระบุ" (e2e)
- AC-86 (กฎข้อ 50) Given หน้า profile Then ไม่มีปุ่มแก้ไขของอีเมล (test id ของ editor อีเมลไม่อยู่ใน DOM) และอีเมลของลูกค้าแสดงอยู่ (e2e) — e2e ของ AC-84 ส่วน "editor อีเมลยังปิด" ปรับใน CORE-23 ให้ตรวจ editor อื่นที่ยังมีแทน
- AC-87 (กฎข้อ 51) Given customer ล็อกอิน When `GET /th/account/orders/details/order_doesnotexist` (และ order id ของ customer อื่น) Then HTTP status = 404 (e2e `page.goto` response)
- AC-88 (กฎข้อ 52) Given customer อยู่หน้า profile แล้ว token ถูกลบ/หมดอายุ (ลบ cookie `_medusa_jwt` ใน test) When บันทึกเบอร์โทร Then หน้าไม่มีข้อความ `Minified React error`
  และไม่มี error ดิบ; ข้อความ error ที่แสดง (ถ้ามี) มีอักษรไทย หรือ URL เป็นหน้า login (e2e)
- AC-89 (กฎข้อ 53) Given customer ที่ `phone` null When เปิด profile Then `boundingBox().x` ของข้อความ "ยังไม่ได้ระบุ" (test id) เท่ากับ x ของค่าในบล็อกชื่อ (±2px) (e2e)

### Tasks (follow-up รอบ 8)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-23 | ☑ #105 — (storefront เล็ก, qa #99 — defect ของ starter) ลบเบอร์โทรได้, เอา editor อีเมลออก, order ไม่พบตอบ 404, error token หมดเป็นไทย, จัดแนว "ยังไม่ได้ระบุ" (กฎข้อ 49–53) + e2e | AC-85..89 | CORE-22 (#99) (แตะ `modules/account` profile เดียวกัน); ∥ CORE-4c2 (#102/#103 — แตะ order detail ร่วมได้ ตัวที่ merge ทีหลัง rebase) |

## Follow-up รอบ 9 จาก review/qa (2026-10-27)
ที่มา: review/qa ของ #105 (CORE-23), #109 (CORE-4d), #112 (CORE-20), #113 (CORE-14b), #98 (PAY-6b1 — ส่วนข้อความ)
Out of scope: i18n (ADR-014), เปลี่ยนนโยบายคืนสินค้า (Q-F1/Q-F5), loading UI ใหม่ทั้งร้าน

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ข้อความใน Stripe Elements เป็นไทย | option `locale` ของ `<Elements>` ใน `@stripe/react-stripe-js` (Stripe.js รองรับ `"th"`) | ใช้ตามเดิม — ส่ง `locale: "th"` |
| ตรวจ return ฝั่ง backend | `POST /store/returns` → `createAndCompleteReturnOrderWorkflow`; middleware chain ของ CORE-13/16/17/21 (ADR-013 ทางเลือก A) | ขยาย: middleware ตัวถัดไปใน chain เดิม (CORE-20b) ไม่ห่อ route |
| จำนวนที่ส่งแล้วของ line | `order.items[].detail.shipped_quantity` / `fulfilled_quantity` ของ Order module | ใช้ตามเดิม — นับ `shipped_quantity` |
| progress ระหว่างเปลี่ยนหน้า | `loading.tsx` / `useLinkStatus` ของ Next.js (App Router) | ใช้ตามเดิม (builder ตรวจเวอร์ชัน Next ของ starter) |
| re-throw redirect/notFound ใน server action | `unstable_rethrow` ของ `next/navigation` | ใช้ตามเดิม |

### Data model / Workflows
none

### API routes
- CORE-20b (owner ตัดสิน Q-F6 2026-10-27 — แทน Q-F5 ส่วน "backend ไม่บังคับใน v1"): middleware ใหม่บน `POST /store/returns` ต่อท้าย chain เดิม (หลัง auth + ownership
  ของ CORE-13, override CORE-16, option CORE-17/21 — ADR-013 ทางเลือก A ไม่ห่อ route ของ Medusa): ทุก item ใน body ต้อง (a) เป็น line ที่ `requires_shipping=true`
  (e-voucher/สินค้าไม่ต้องจัดส่ง → 400 `invalid_data`) และ (b) อยู่ในช่วงคืน: `now ≤ วันอ้างอิง + return_window_days` โดยวันอ้างอิง = `delivered_at` ของ fulfillment ที่มี
  item นั้น ถ้าไม่มีใช้ `shipped_at`; ไม่มีทั้งคู่ (ยังไม่ส่ง) → 400; `return_window_days` อ่านจาก metadata ของ region ของ order (`order.region_id`) ค่าเริ่มต้นตาม
  `region-store-policies.ts`; ข้อความ error ไม่สะท้อนค่าจาก input (แบบ CORE-21 กฎข้อ 37); (รอบ 10, บันทึกตามที่ #124 ทำ — review) line ที่ถูกส่งหลายรอบ (หลาย fulfillment)
  ใช้วันอ้างอิง**ล่าสุด**ในบรรดา fulfillment ที่มี item นั้น; nit "อ่าน region รวมใน query เดียวกับ order" ไม่มี task (ประสิทธิภาพเล็กน้อย — แก้เมื่อแตะไฟล์ครั้งถัดไป)

### Business rules
54. (CORE-4e, #109; owner ยืนยัน 2026-10-27) ชื่อวิธีชำระเงินพร้อมเพย์ในข้อความที่ storefront เขียนเอง ใช้ **"พร้อมเพย์"** แบบเดียวทั้ง checkout/หน้า pay (ไม่ปน "PromptPay"); "PromptPay" เหลือได้เฉพาะ
    ที่มาจาก Stripe (โลโก้/ข้อความใน Elements) — ไม่ต้องใช้ข้อยกเว้น ESLint
55. (CORE-4e) `<Elements>` ของ Stripe ส่ง `locale: "th"`; error ที่มาจาก server action ของ checkout (`setAddresses`, `submitPromotionForm`, `renewPromptPaySession` และ
    ข้อความรอสร้าง order ของพร้อมเพย์) ผ่าน `friendlyErrorMessage` (กฎ CORE-4 ข้อ 5) ไม่ส่ง `e.message`/`body.message` ภาษาอังกฤษของ Medusa ตรง; `STORE_NAME` ตามด้วยคำไทยมีเว้นวรรค
    (`{STORE_NAME} แล้ว`); placeholder ของ `CountrySelect` = "เลือกประเทศ" (**ท่อน `CountrySelect` แทนด้วย ADR-034 / spec 09 รอบ 50 กฎ 70 — ไม่มีช่องประเทศแล้ว เมื่อ SFUI-20b merge**)
56. (CORE-4e, qa #109) (**ท่อนที่อ้างช่องประเทศ/`CountrySelect` แทนด้วย ADR-034 / spec 09 รอบ 50 กฎ 70 — SFUI-20b; ส่วน popup/nudge ยังมีผล**) popup ทักทายที่อยู่และ shipping nudge มี `data-testid`; ปุ่มปิด (X) มี `aria-label` ภาษาไทย; floating label ของ input ที่อยู่ไม่ซ้อนกับค่าที่เติมจากการเลือก
    ที่อยู่ที่บันทึกไว้
57. (CORE-14d, #113) หลัง login แบบ no-JS ที่มี `add_variant` หน้า `/th/cart` ต้องแสดง cart (ไม่ค้าง skeleton) โดยไม่ต้องใช้ JavaScript; error ระหว่างเพิ่มลง cart หลัง login
    ไม่ถูกกลืน (`catch {}` ใน `lib/data/customer.ts`): ส่งต่อเป็น flag `add_error` ให้หน้าแสดง `add-variant-error` และ re-throw redirect/notFound ด้วย `unstable_rethrow`
58. (CORE-14d — owner ตัดสิน 2026-10-27 จาก QA #128 D-1 และ review #128; แทนข้อที่ planner ตัดสินเดิม "เพิ่มอัตโนมัติแล้ว redirect")
    (a) ลูกค้าที่**ล็อกอินอยู่แล้ว**เปิด `/account?add_variant=<id>&add_quantity=<n>` → **ไม่เพิ่มลง cart อัตโนมัติ**: หน้าแสดงการ์ดยืนยัน `add-variant-pending` (ตัวเลือกของ
    variant, จำนวน, ราคา) พร้อมปุ่ม `add-variant-confirm` ซึ่งเป็นฟอร์ม `POST` (server action — ใช้ได้แม้ปิด JavaScript) กดแล้วเพิ่ม variant ตามจำนวนลง cart และ redirect `/cart`
    (b) request `GET` ของ `/account?add_variant=` (page render ของหน้า account/การ์ดยืนยัน) **ไม่แก้ cart** — กันลิงก์ `<a>`/`<img>` จากเว็บอื่นเพิ่มของลง cart ของลูกค้าที่ล็อกอินอยู่
    (CSRF ผ่าน GET) และการกด Back แล้วเพิ่มซ้ำ; ขอบเขตเฉพาะ path นี้ — **ไม่**ครอบ `/buy/[items]` (cart permalink ที่ `GET` สร้าง cart ตาม Q-F2/AC-41 ที่อนุมัติแล้ว คงเดิม)
    (c) ลูกค้าที่**ยังไม่ล็อกอิน** → login ผ่านฟอร์ม (`POST`) แล้วเพิ่มลง cart อัตโนมัติและ redirect `/cart` เหมือนเดิม (CORE-14b, กฎข้อ 26/57) — การเพิ่มเกิดใน `POST` ของ login
        (CORE-104 — กฎข้อ 165d แก้ใหม่: มี `return_to` ที่ปลอดภัย → กลับหน้านั้นพร้อม `notice=cart_added` แทน `/cart`; ปุ่ม `add-variant-confirm` ของข้อ a คงไป `/cart`)
    (d) variant ขายไม่ได้ (ไม่มีอยู่/ไม่อยู่ใน sales channel/ไม่มี stock) → แสดง `add-variant-error` และ**ไม่มี**ปุ่ม `add-variant-confirm` (กฎข้อ 26)
59. (CORE-24, #113) PDP มีตัวเลือกจำนวน (`product-quantity-select`, 1..10 ค่าเริ่มต้น 1) ทั้งโหมด JS และฟอร์ม no-JS (แทน `<input type="hidden" name="quantity" value="1">`)
    — จำนวนที่เลือกถูกส่งต่อข้าม login ตาม CORE-14b
60. (CORE-20c, #112) storefront คำนวณสิทธิ์คืนจาก `return_window_days` ของ region ของ order (`order.region_id`) ไม่ใช่ `countryCode` ใน URL; จำนวนที่คืนได้ต่อ line =
    `shipped_quantity − (return_requested_quantity + return_received_quantity + return_dismissed_quantity)` (ไม่ใช้ `fulfilled_quantity`); ตรวจ `canRequestReturn` ครั้งเดียวต่อ action
    และ `listOrders` ไม่ใช้ `force-cache` (สถานะ return ต้องเห็นทันทีหลังส่ง); (re-review #112) การอ่าน region ของหน้า `/returns` และ structured data ไม่ใช้
    `listRegions` แบบ `force-cache` (ค่า `return_window_days` ที่ admin แก้ต้องมีผลโดยไม่ต้อง redeploy); e2e ที่แก้ metadata ของ region ต้องไม่กระทบ test อื่น — ใช้ region
    แยกของ test หรือรันแบบ `serial` แล้วคืนค่าเดิม
61. (CORE-23b, qa/review #105) เปลี่ยนหน้าใน account แสดง progress indicator (`account-nav-pending`) ระหว่างโหลด; ฟอร์ม profile ที่บันทึก**ล้ม**คงค่าที่ผู้ใช้พิมพ์ไว้
    (ไม่ถูก reset โดย React 19 form action)

### Acceptance criteria (follow-up รอบ 9)
- AC-90 (CORE-4e, กฎข้อ 54–55) Given `apps/storefront/src` path 4d When grep ข้อความ UI Then ไม่มี `PromptPay` ในข้อความที่ storefront เขียนเอง (ยกเว้น id/ค่า provider/
  comment); `stripe-wrapper.tsx` ส่ง `locale: "th"` ให้ `<Elements>` (unit อ่าน props ที่ render หรือ grep); unit ของ `setAddresses`/`submitPromotionForm`/`renewPromptPaySession`
  ที่ mock SDK throw `new Error("Cart not found")` Then ข้อความที่คืนมีอักษรไทยและไม่มี `Cart not found` (Vitest); test ของ `renewPromptPaySession` ไม่ตัด source ด้วย `indexOf`
- AC-91 (CORE-4e, กฎข้อ 55–56) (**ขั้น `CountrySelect` แทนด้วย ADR-034 / spec 09 AC-63 — SFUI-20b ลบขั้นนี้**) Given checkout ขั้นที่อยู่ When e2e เปิด `CountrySelect` Then placeholder มีอักษรไทย; popup ทักทาย/nudge หาได้ด้วย test id และปุ่ม X มี `aria-label`
  ที่มีอักษรไทย; เลือกที่อยู่ที่บันทึกไว้แล้ว `boundingBox` ของ label ไม่ทับกับข้อความค่าใน input; textContent รอบ `STORE_NAME` ไม่มีรูป `<STORE_NAME>แล้ว` ติดกัน (e2e, screenshot 1)
- AC-92 (CORE-14d, กฎข้อ 57) Given Playwright `javaScriptEnabled: false` และลูกค้าไม่ล็อกอิน When เปิด `/th/account?add_variant=<ขายได้>&add_quantity=2` แล้ว login Then ไปหน้า
  `/th/cart` ที่มี `product-row` ของ variant นั้น qty 2 และไม่มี skeleton (`data-testid` ของ skeleton cart ไม่อยู่ใน DOM) ภายใน 10 วินาที; Given SDK เพิ่มลง cart ล้ม (variant ที่ลบระหว่างทาง) Then เห็น
  `add-variant-error` (e2e) และ unit ยืนยันว่า error ถูกส่งต่อ (ไม่มี `catch {}` ว่างใน `lib/data/customer.ts` — grep);
  (กฎข้อ 58 (b)/(c), QA #128 D-1) หลังไปถึง `/th/cart` ที่ qty 2 แล้ว When กด Back ของ browser (กลับไปหน้า account ที่มี query `add_variant`/`add_quantity=2` เดิม — ตอนนี้ล็อกอินแล้ว)
  Then เห็นการ์ด `add-variant-pending` และปุ่ม `add-variant-confirm` และ qty ของ variant นั้นใน cart ยังเป็น 2 (ไม่เพิ่มซ้ำ) (e2e no-JS)
- AC-93 (CORE-14d, กฎข้อ 58) Given ลูกค้าล็อกอินแล้วและ cart ว่าง — ทำทั้ง `javaScriptEnabled: true` และ `false`:
  (a) When เปิด `/th/account?add_variant=<ขายได้>&add_quantity=3` (GET) Then ยังอยู่หน้า account เห็นการ์ด `add-variant-pending` และปุ่ม `add-variant-confirm` และไม่ถูก redirect ไป `/cart`
  (ไม่มีการเพิ่มอัตโนมัติ)
  (b) When กด `add-variant-confirm` Then redirect ไป `/th/cart` และมี `product-row` ของ variant นั้น qty 3
  (c) Given variant ขายไม่ได้ When เปิดลิงก์เดียวกัน Then เห็น `add-variant-error` และไม่มี `add-variant-confirm` ใน DOM — (รอบ 10, review #128) ข้อ (c) render ฝั่ง server ล้วน
  จึงทดสอบด้วย `javaScriptEnabled: false` **ครั้งเดียว**พอ (อยู่นอก loop JS on/off ได้); (a)/(b) ยังต้องทำทั้งสองโหมด
  (e2e `apps/storefront/e2e/core-14d-cart-after-login.spec.ts`) — ตรวจเพิ่มโดย qa ด้วย Playwright (รอบ 2 ของ #128, บันทึกใน `REPORT.md`): ลิงก์ `<a>`/`<img>` จากหน้าเว็บอื่นที่ชี้
  `/th/account?add_variant=` ขณะลูกค้าล็อกอินอยู่ไม่ทำให้ cart เปลี่ยน, กด Back หลังกดยืนยันแล้วไม่เพิ่มเอง และการ์ดแสดงตัวเลือก/จำนวน/ราคา
- AC-94 (CORE-24, กฎข้อ 59) Given PDP ของสินค้า seed When เลือก 3 ใน `product-quantity-select` แล้วกดเพิ่มลง cart Then cart มี line qty 3; Given `javaScriptEnabled: false` และไม่ล็อกอิน
  When เลือก 2 แล้ว submit และ login Then cart มี qty 2 (e2e)
- AC-95 (CORE-20b, owner ตัดสิน Q-F6) Given order OA ของ A ที่ ship แล้วเมื่อ `return_window_days + 1` วันก่อน (ตั้ง `shipped_at`/`delivered_at` ใน test) When A `POST /store/returns`
  ด้วย "Standard return" Then 400 `invalid_data` และ OA ไม่มี return; ship เมื่อ 1 วันก่อน → 200; มี `delivered_at` → ใช้ `delivered_at` แทน `shipped_at`; Given line e-voucher
  (`requires_shipping=false`) Then 400; ยังไม่ ship → 400; ข้อความ error ไม่มีค่า `item.id` จาก input; ลำดับ middleware: ไม่มี token → 401, customer B → 404 (ไม่ถึง middleware นี้)
  (integration http)
- AC-96 (CORE-20c, กฎข้อ 60) Given order ที่ line L qty 3, `fulfilled_quantity=3`, `shipped_quantity=2` และ return requested 1 When เปิดหน้าขอคืน Then จำนวนสูงสุดที่เลือกได้ของ L = 1;
  Given URL `/th/...` แต่ region ของ order มี `return_window_days=7` (region อื่นใน test) Then ปุ่ม `order-return-button` คิดจาก 7 วัน; unit ของ `returnableItems`/`canRequestReturn`
  (Vitest) และหลังส่ง return หน้า order detail แสดงสถานะใหม่โดยไม่ต้องรอ cache (e2e); grep: ไม่มี `force-cache` ในการเรียก `listOrders` และ `listRegions` ของหน้า `/returns`/
  structured data; e2e ที่แก้ region ใช้ region แยกหรือ `test.describe.configure({ mode: "serial" })` พร้อมคืนค่าใน `afterAll`
- AC-97 (CORE-23b, กฎข้อ 61) Given ลูกค้าอยู่ `/th/account` When คลิกเมนู orders (หน่วงเวลาโหลดด้วย route mock) Then `account-nav-pending` มองเห็นก่อนหน้าใหม่แสดง; Given
  บันทึกเบอร์โทรล้ม (mock 500) Then ค่าใน input ยังเป็นค่าที่พิมพ์; e2e ของ AC-88 ไม่มี `if (await x.isVisible())` ครอบ `expect` (grep) (e2e)

### Tasks (follow-up รอบ 9)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-4e | (storefront เล็ก, nit/qa #109 + qa #98) Stripe Elements `locale: "th"`, `friendlyErrorMessage` ใน `setAddresses`/`submitPromotionForm`/`renewPromptPaySession` + ข้อความรอสร้าง order ของพร้อมเพย์ (ถ้า #109 ยังไม่ครอบ), "พร้อมเพย์" แบบเดียว, `{STORE_NAME} แล้ว`, placeholder "เลือกประเทศ", test id/aria-label ของ popup ที่อยู่ + nudge, floating label ซ้อน, test `renewPromptPaySession` ไม่ใช้ `indexOf` (กฎข้อ 54–56) | AC-90, AC-91 | CORE-4d (#109) |
| CORE-14d | (storefront เล็ก, nit/qa #113; ☑ #128) `/cart` ไม่ค้าง skeleton หลัง login no-JS, `add_error` + `unstable_rethrow` แทน `catch {}`, `/account?add_variant=&add_quantity=` ตอนล็อกอินแล้ว = การ์ด `add-variant-pending` + ปุ่ม `add-variant-confirm` (ฟอร์ม POST) ไม่เพิ่มอัตโนมัติ, GET ของ path นี้ไม่แก้ cart (ไม่ครอบ `/buy/[items]`) (กฎข้อ 57–58, owner 2026-10-27) | AC-92, AC-93 | CORE-14b (#113) |
| CORE-24 | (storefront เล็ก, qa #113) ตัวเลือกจำนวนบน PDP ทั้ง JS/no-JS (กฎข้อ 59) | AC-94 | CORE-14b (#113) (∥ CORE-14d: CORE-24 แตะ `modules/products`, CORE-14d แตะ `lib/data/customer.ts`/account/cart) |
| CORE-20b | (backend เล็ก, review #112; owner ตัดสิน Q-F6 2026-10-27 — เริ่มได้): middleware บังคับช่วงคืน N วัน + กัน line ที่ไม่ต้องจัดส่งบน `POST /store/returns` (ADR-013 ทางเลือก A, ต่อ chain ของ CORE-17/21) | AC-95 | CORE-21 ☑ (#86) — เริ่มได้ทันที; ∥ CORE-20c |
| CORE-20c | (storefront เล็ก, nit review/re-review #112) `return_window_days` จาก region ของ order, `returnableItems` นับ `shipped_quantity`, ตัด `canRequestReturn` ซ้ำ, `listOrders`/`listRegions` ของ `/returns` + structured data ไม่ `force-cache`, e2e region แยก/serial (กฎข้อ 60) | AC-96 | CORE-20 (#112) |
| CORE-23b | (storefront เล็ก, qa/review #105) progress ตอนเปลี่ยนหน้า account, ฟอร์มไม่ล้างค่าเมื่อบันทึกล้ม, e2e AC-88 ไม่ใช้ `if(isVisible)` (กฎข้อ 61) | AC-97 | CORE-23 ☑ (#105) |
CORE-19b (เดิม, AC-64) กับ CORE-4e แตะไฟล์ checkout เดียวกัน — ไม่ขนานกัน ทำ CORE-4e ก่อน แล้ว CORE-19b (ทั้งคู่ ← CORE-4d #109); CORE-14d ∥ CORE-24 ∥ CORE-20c ∥ CORE-23b ∥ CORE-4e (คนละโมดูล — ถ้าชน `lib/data/*` ตัวที่ merge ทีหลัง rebase); CORE-20b เป็น backend ∥ ทุกตัว
CORE-15 (AC-69 ป้ายราคา ฿) ยังไม่เริ่ม — ไม่เปลี่ยนนิยาม

### Open questions (รอบ 9)
- ~~Q-F6~~ ตัดสินแล้ว (owner 2026-10-27): backend บังคับช่วงคืน N วันและกัน line ที่ไม่ต้องจัดส่งบน `POST /store/returns` (CORE-20b, AC-95) — แทน Q-F5 ส่วน "backend ไม่บังคับใน v1"
- ~~ชื่อพร้อมเพย์~~ ตัดสินแล้ว (owner 2026-10-27): ใช้ "พร้อมเพย์" (กฎข้อ 54)
- ~~Q-F7~~ ตัดสินแล้ว (owner 2026-10-27): ฟอร์ม no-JS (ปุ่มเพิ่มลง cart บน PDP และ `add-variant-confirm`) กดซ้ำเร็วๆ ส่ง `POST` 2 ครั้ง → line ได้ qty สองเท่า (โหมด JS กันด้วย disable
  ระหว่างส่งอยู่แล้ว) — **ยังไม่ทำใน v1** (เกิดเฉพาะผู้ใช้ที่ปิด JavaScript และกดซ้ำ, แก้ได้เองในหน้า cart); ย้าย **CORE-14e** (nonce ครั้งเดียวต่อฟอร์มฝั่ง server, cookie httpOnly
  อายุสั้น ไม่เพิ่ม infra) ไป backlog หลัง v1.0 ไม่มี AC — (รอบ 10, qa #128 r2 O-2) ขอบเขตของ CORE-14e รวมกรณี no-JS ส่ง `add-variant-confirm`/ฟอร์ม login ซ้ำพร้อมกันตอน
  ยังไม่มี cart → ได้ cart ค้าง 2 ใบ (กลไก nonce เดียวกันแก้ได้; planner รวมเข้า — CORE-14e ยังไม่ทำใน v1 ตามคำตัดสิน Q-F7 ของ owner 2026-10-27)
- ~~Q-F8~~ ตัดสินแล้ว (owner 2026-10-27, QA #128 D-1 / review #128): ลูกค้าที่ล็อกอินแล้วเปิด `/account?add_variant=` → การ์ดยืนยัน + ปุ่ม POST ไม่เพิ่มอัตโนมัติ; GET ของ path นี้ไม่แก้ cart
  (ไม่ครอบ `/buy/[items]` ตาม Q-F2/AC-41) (กฎข้อ 58, AC-92, AC-93)

## Follow-up รอบ 10 จาก review/qa (2026-10-27)
ที่มา: qa/review ของ #117 (CORE-14c), #118 (CORE-19a), #124 (CORE-20b), #128 (CORE-14d), #130 (CORE-20c), #131 (CORE-4e) และ tooling evidence ของ CORE-22
แก้ถ้อยคำในที่เดิม: AC-41/AC-42 (303 ของ `/buy` vs 307/308 ของ `/ucp`), กฎข้อ 5 (error หน้า login/register), API ของ CORE-20b (หลาย fulfillment), AC-93 (c), ขอบเขต CORE-14e
คำตัดสิน owner ที่บันทึกแล้วในรอบ 9 ยังมีผล: Q-F6 (CORE-20b ☑ #124), "พร้อมเพย์", Q-F7 (CORE-14e หลัง v1.0), กฎข้อ 58 (#132); owner อนุมัติ merge #130 (2026-10-27)
Out of scope: i18n (ADR-014), nonce กันส่งซ้ำของฟอร์ม no-JS (CORE-14e หลัง v1.0), เปลี่ยนนโยบายคืนสินค้า (Q-F1)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ใส่ promotion code ให้ cart | `POST /store/carts/:id/promotions` — code ที่ใช้ไม่ได้ (เช่น campaign หมดอายุ) ได้ **200** และ cart ไม่มี code นั้น (ไม่ throw) | ใช้ตามเดิม; storefront ตรวจ `cart.promotions` หลังส่ง (กฎข้อ 63) |
| status ของ error จาก Store API | `FetchError` ของ `@medusajs/js-sdk` มี `status` | ใช้ตามเดิม — อย่าทิ้ง status ใน `medusaError` (กฎข้อ 63) |
| region ตาม id | `GET /store/regions/:id` (`sdk.store.region.retrieve`) | ใช้ตามเดิมแทนการ list ทุก region (กฎข้อ 66) |
| ค่าเริ่มต้นของนโยบาย region | `DEFAULT_REGION_STORE_POLICIES` ใน `apps/backend/src/lib/region-store-policies.ts` (ของเรา) | ใช้ค่าเดียวกันทั้ง backend และ storefront (กฎข้อ 66) |

### Data model / Workflows / API routes
none (storefront + e2e tooling)

### Business rules
62. (CORE-4f — qa #117 CORE-14c, qa #131 CORE-4e) หน้า login/register: error ทุกกรณี (รหัสผ่านผิด, อีเมลซ้ำ, 5xx, network) แสดงเป็นข้อความไทยผ่าน `friendlyErrorMessage`
    ใน `login-error-message`/`register-error` (ไม่แสดงข้อความของ auth provider); login/register ที่ล้ม**คงค่าอีเมลที่พิมพ์ไว้** (ไม่ถูก reset โดย React 19 form action — แบบเดียวกับกฎข้อ 61)
    — รหัสผ่านล้างได้
63. (CORE-4g — review/qa #131) (a) `medusaError` ใน `lib/data/cart.ts` (และ util ที่ใช้ร่วม) ต้องคง HTTP `status` ของ error เดิม เพื่อให้ `friendlyErrorMessage` แยก 401/403
    (ข้อความไทยให้เข้าสู่ระบบใหม่) ออกจาก fallback ทั่วไปได้; (b) ใส่โค้ดส่วนลดแล้ว cart ที่ได้กลับ**ไม่มี** code นั้นใน `promotions` (Medusa ตอบ 200) → แสดง `promotion-error`
    ข้อความไทย "ใช้โค้ดนี้ไม่ได้" (หมดอายุ/ไม่ตรงเงื่อนไข) ไม่เงียบ; (c) `compareAddresses` ถือ `null`/`undefined`/`""` เท่ากัน — เลือกที่อยู่ที่บันทึกไว้แล้ว dropdown แสดงที่อยู่นั้น
    ไม่ใช่ "เลือกที่อยู่"; (d) `CountrySelect` สูงเท่า `Input` ในแถวเดียวกัน (±1px) (**(d) แทนด้วย ADR-034 / spec 09 รอบ 50 กฎ 70 — ไม่มี `CountrySelect` แล้ว (SFUI-20b); ช่องในแถวเดียวกันสูงเท่ากันยังมีผล**)
64. (CORE-19c — qa #118 CORE-19a) `DeleteButton` (`modules/common/components/delete-button`) ส่งต่อ `data-testid` ที่ผู้เรียกส่งมา (เช่น `cart-item-remove-button` ของ starter) ไปที่ `<button>`;
    ลบล้ม → แสดงข้อความไทย `cart-item-remove-error` ใกล้ปุ่มและหยุด spinner (ไม่กลืน error เงียบ)
65. (CORE-14f — qa #128 r2) การ์ด `add-variant-pending` (กฎข้อ 58) ห้ามบอกว่าสินค้า "ยังไม่ได้อยู่ในตะกร้า" — ถ้า variant อยู่ใน cart แล้วแสดงจำนวนปัจจุบัน (`add-variant-in-cart-qty`)
    ไม่เช่นนั้นใช้ข้อความกลาง ("เพิ่มสินค้านี้ลงตะกร้า?"); ค่า `countryCode` (path/ฟอร์ม) ที่ไม่ใช่ประเทศของ region ใดใน flow `add_variant` และ `/account` → ไม่มี 5xx:
    แสดง `add-variant-error` ข้อความไทย หรือ redirect ไป `/th/...` (ไม่โยน error ดิบ)
66. (CORE-20d — review/qa #124, #130) ให้ storefront กับ backend (CORE-20b) ตัดสินสิทธิ์คืนแบบเดียวกัน:
    (a) region ไม่ตั้ง `return_window_days` → ใช้ค่าเริ่มต้นเดียวกับ backend (`DEFAULT_REGION_STORE_POLICIES`, ตอนนี้ 30) ทั้งปุ่ม `order-return-button`, หน้า `/returns` และ JSON-LD
    (ไม่แสดง `PoliciesUnavailable` เพราะ key หาย)
    (b) ช่วงคืนคิด**ต่อ line**: วันอ้างอิงของ line = `delivered_at` (ไม่มีใช้ `shipped_at`) **ล่าสุด**ในบรรดา fulfillment ที่มี item นั้น (ตาม API ของ CORE-20b) — line ที่พ้นช่วงเลือกไม่ได้
    ในฟอร์ม และปุ่มแสดงเมื่อมี line ที่คืนได้ ≥ 1 (ไม่ใช้ fulfillment ล่าสุดของทั้ง order)
    (c) error code ของ CORE-20b (`RETURN_ITEM_NOT_SHIPPABLE`, `RETURN_ITEM_NOT_SHIPPED`, `RETURN_WINDOW_EXPIRED`) และ code อื่นที่ storefront map → ข้อความไทย: ใช้ `code` ถ้า
    js-sdk เก็บไว้ ไม่เช่นนั้น map ด้วยข้อความคงที่ของ backend **พร้อม contract test** (Vitest อ่าน source `apps/backend/src/api/store/ownership/return-window.ts`) ที่ล้มเมื่อข้อความ backend
    เปลี่ยนโดยไม่แก้ map
    (d) PDP/หน้าที่ต้องใช้ region อ่านด้วย `GET /store/regions/:id` ไม่ list ทุก region แบบไม่ cache
    (e) ฟอร์มคืนสินค้าที่ส่งล้มคงจำนวน/เหตุผลที่เลือกไว้; e2e cleanup ตรวจผลของ `request.delete` (ไม่เงียบเมื่อลบ region ของ test ไม่สำเร็จ)
    (f) ค่าที่ admin แก้มีผลกับหน้า `/returns` ภายในรอบ ISR (สังเกต 71–85 วินาทีใน qa #130) — ยอมรับ ≤ 90 วินาที ไม่มี task
67. (CORE-5c — qa #131 พบตอนรัน e2e ด้วย `E2E_SAVE_EVIDENCE=1`) การเก็บ evidence ของ e2e เขียนได้เฉพาะโฟลเดอร์ของ `evidenceTarget` ใน spec ที่กำลังรัน — spec ที่ไม่ตั้ง
    `evidenceTarget` ไม่เขียนไฟล์ evidence; screenshot อัตโนมัติของ `step()` นับรวมในงบ ≤ 5 PNG (กฎข้อ 12) (หมายเหตุปิดรอบ 26: ตั้งแต่ #169 `step()` แนบเข้า HTML report อย่างเดียว ไม่เขียนไฟล์ — กฎข้อ 77d) — ปัจจุบันรัน e2e ทั้งชุดแล้ว `CORE-22/` เกิน 5 รูปและไฟล์ของ task อื่นถูกเขียนทับ
    (builder หาสาเหตุใน fixture `e2e/support/` ก่อนแก้)

### Acceptance criteria (follow-up รอบ 10)
- AC-98 (CORE-4f, กฎข้อ 62) Given ลูกค้ามีบัญชี When login ด้วยรหัสผ่านผิด Then `login-error-message` มีอักษรไทย ไม่ตรง `/Invalid|email|password/i` และ input อีเมลยังมีค่าเดิม;
  Given สมัครด้วยอีเมลที่มีบัญชีแล้ว Then error ของฟอร์มสมัครมีอักษรไทยและอีเมลยังอยู่; unit ของ action login/register (mock SDK throw 401/500/network) Then ข้อความที่คืนมีอักษรไทยทุกกรณี
  (e2e + unit Vitest)
- AC-99 (CORE-4g, กฎข้อ 63) unit: `medusaError` ของ `FetchError` status 401 คืน error ที่ `friendlyErrorMessage` แปลงเป็นข้อความ "เข้าสู่ระบบใหม่" (ต่างจากข้อความ fallback ของ status 500);
  `compareAddresses({…, company: null}, {…, company: ""})` = true; e2e: ใส่โค้ดของ promotion ที่ campaign หมดอายุ (สร้างผ่าน admin API) Then เห็น `promotion-error` มีอักษรไทย และ
  `cart.promotions` ไม่มี code นั้น; เลือกที่อยู่ที่บันทึกไว้ที่มี field ว่างแล้ว dropdown ไม่แสดงข้อความ placeholder; หลัง `document.fonts.ready` ความสูงของ `CountrySelect` (**ขั้นนี้แทนด้วย ADR-034 / spec 09 AC-63 — SFUI-20b ลบ**) ต่างจาก `Input`
  ข้างเคียง ≤ 1px; e2e ที่สร้าง/ลบข้อมูลตรวจ `response.ok()` ของ `request.delete` ใน `finally` (grep) (unit Vitest + e2e)
- AC-100 (CORE-19c, กฎข้อ 64) Given cart 2 line When เปิด `/th/cart` และ cart dropdown Then ทุก line มี `cart-item-remove-button` ใน DOM; Given route mock ให้ request ของ
  server action ที่ลบ line (browser ส่งเป็น `POST` ไปที่หน้าเดิมพร้อม header `next-action` — `DELETE /store/carts/:id/line-items/:id` ยิงจาก Next server จึง mock จาก browser ไม่ได้)
  ตอบ 500 When กดลบ Then เห็น `cart-item-remove-error` มีอักษรไทย, spinner หายภายใน 5 วินาที และ line ยังอยู่ (e2e)
  (แก้ถ้อยคำรอบ 11 ตาม review #142 — ตรงกับที่ #142 ทดสอบ)
- AC-101 (CORE-14f, กฎข้อ 65) Given ลูกค้าล็อกอินและ cart มี variant V qty 2 When เปิด `/th/account?add_variant=V&add_quantity=1` Then การ์ด `add-variant-pending` มี
  `add-variant-in-cart-qty` = 2 และ textContent ไม่มี "ยังไม่ได้อยู่ในตะกร้า"; When เปิด `/zz/account?add_variant=V` หรือส่งฟอร์ม `add-variant-confirm` ที่แก้ `countryCode` เป็น `zz`
  Then HTTP status < 500 และเห็นข้อความไทย (`add-variant-error`) หรือ URL ปลายทางขึ้นต้น `/th/` (e2e ทั้ง JS on/off สำหรับข้อแรก, no-JS สำหรับฟอร์ม)
- AC-102 (CORE-20d, กฎข้อ 66) Given region R ที่ไม่มี `return_window_days` และ order ที่ ship แล้ว 10 วัน When เปิด order detail และ `/th/returns` Then เห็น `order-return-button`,
  หน้า `/returns` แสดงจำนวนวันคืน = ค่าเริ่มต้นของ backend (เทียบกับค่าที่อ่านจาก `region-store-policies.ts` ใน test) และ JSON-LD มีนโยบายคืน; Given order 2 line ที่ line A ship เมื่อ
  `window + 1` วันก่อน และ line B ship เมื่อวาน Then ฟอร์มคืนเลือกได้เฉพาะ B และ backend ตอบ 200 เมื่อส่ง B; Given backend ตอบ 400 `RETURN_WINDOW_EXPIRED` (route mock) Then ข้อความไทย
  เฉพาะของ code นั้น และจำนวนที่เลือกยังอยู่; contract test ล้มเมื่อแก้ข้อความใน `return-window.ts` (positive control ใน evidence); grep: ไฟล์ของ PDP อ่าน region ผ่าน
  `GET /store/regions/:id` และไม่เรียก `listRegions` (แก้ถ้อยคำรอบ 12 ตาม review #168 ให้ตรงกฎข้อ 66d) (e2e + unit Vitest)
- AC-103 (CORE-5c, กฎข้อ 67) Given `E2E_SAVE_EVIDENCE=1` When รันเฉพาะ `core-22-account-fixes.spec.ts` Then `git status --porcelain docs/evidence` แสดงการเปลี่ยนเฉพาะใต้
  `docs/evidence/core/CORE-22/` และ PNG ในโฟลเดอร์นั้น ≤ 5; When รัน spec อื่น 1 ไฟล์ (เช่น `core-23-*.spec.ts`) Then ไม่มีไฟล์ใต้ `CORE-22/` เปลี่ยน; unit ของ fixture: spec ที่ไม่ตั้ง
  `evidenceTarget` เรียก `evidence()`/`step()` แล้วไม่เขียนไฟล์ (Playwright project `unit` + e2e)

### แผนการทดสอบ (follow-up รอบ 10)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-98 (action), AC-99 (`medusaError`, `compareAddresses`), AC-102 (contract test, window ต่อ line) |
| unit (Playwright project `unit`) | AC-103 (fixture) |
| e2e | AC-98, AC-99, AC-100, AC-101, AC-102, AC-103 |

### Tasks (follow-up รอบ 10)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-4f | (storefront เล็ก, qa #117/#131) error หน้า login/register เป็นไทยผ่าน `friendlyErrorMessage` + คงอีเมลเมื่อ login/register ล้ม (กฎข้อ 62) — path 4c1 (`modules/account`, `lib/data/customer.ts`) | AC-98 | CORE-14d ☑ (#128) — เริ่มได้ |
| CORE-4g | (storefront เล็ก, review/qa #131) `medusaError` คง status, `promotion-error` เมื่อโค้ดใช้ไม่ได้, `compareAddresses` null/"", ความสูง `CountrySelect`, e2e รอ `document.fonts.ready` + ตรวจผลลบใน `finally` (กฎข้อ 63) | AC-99 | CORE-4e ☑ (#131) — ∥ CORE-19b/PAY-6c/EV-7c (แตะ checkout คนละ component; ชน `lib/data/cart.ts` ตัวที่ merge ทีหลัง rebase) |
| CORE-19c | (storefront เล็ก, qa #118) `DeleteButton` ส่งต่อ `data-testid` + แสดง error เมื่อลบล้ม (กฎข้อ 64) | AC-100 | CORE-19a ☑ (#118) |
| CORE-14f | (storefront เล็ก, qa #128 r2 O-1/O-3) ข้อความการ์ด `add-variant-pending` ตามสถานะ cart + `countryCode` ที่ไม่มีจริงไม่ทำให้ 5xx (กฎข้อ 65) — O-2 (ส่งซ้ำ → cart 2 ใบ) อยู่ใน CORE-14e หลัง v1.0 | AC-101 | CORE-14d ☑ (#128) — เริ่มได้ |
| CORE-20d | (storefront เล็ก, review/qa #124/#130) ค่าเริ่มต้น window เดียวกับ backend ทุกหน้า, window ต่อ line, map error code + contract test, `GET /store/regions/:id`, ฟอร์มคงค่าเมื่อล้ม, e2e cleanup ตรวจผล (กฎข้อ 66) | AC-102 | CORE-20c (#130 — owner อนุมัติ merge 2026-10-27), CORE-20b ☑ (#124) |
| CORE-5c | (e2e tooling เล็ก, qa #131) evidence เขียนได้เฉพาะโฟลเดอร์ของ `evidenceTarget`, screenshot ของ `step()` อยู่ในงบ, ไม่เขียนทับ task อื่น (กฎข้อ 67) | AC-103 | CORE-5b ☑ |
CORE-19c ∥ CORE-5c ∥ CORE-4g ∥ CORE-4f ∥ CORE-14f เริ่มได้ทันที (CORE-14d ☑ #128; CORE-4f กับ CORE-14f แตะ `lib/data/customer.ts`/account ร่วมกัน — ตัวที่ merge ทีหลัง rebase);
CORE-20d หลัง CORE-20c (◐ #130 คิว merge)
CORE-15, CORE-19b, CORE-23b (รอบเดิม) ยังไม่เริ่ม — นิยามไม่เปลี่ยน; CORE-19b และ CORE-4g ← CORE-4e ☑ เริ่มได้แล้ว
(รอบ 11 สถานะ) CORE-19c ☑ #142 · CORE-4f ☑ #144 · CORE-14f ◐ #150 · CORE-20c ☑ #130 (CORE-20d เริ่มได้) · CORE-24 ☑ #134 · CORE-19b ◐ #151 · CORE-4g, CORE-5c, CORE-15, CORE-23b ☐

## Follow-up รอบ 11 จาก review/qa (2026-10-27)
ที่มา: review/qa ของ #142 (CORE-19c), #144 (CORE-4f), #151 (CORE-19b), builder CORE-4f และคำตัดสิน owner spec 03 Q6 (CORE-10b)
แก้ถ้อยคำในที่เดิม: AC-100 (mock request ของ server action ไม่ใช่ `DELETE` — review #142), แถว CORE-19b (ต้นเหตุคือ race ไม่ใช่ `router.push` — review #151)
Out of scope: nonce กันส่งซ้ำของฟอร์ม no-JS (CORE-14e หลัง v1.0) — กฎข้อ 69 กันเฉพาะการกดซ้ำตอน JS ทำงาน

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| status ของ error จาก Store API ใน server action | `FetchError.status` ของ `@medusajs/js-sdk` (ฝั่ง Next server) | ใช้ตามเดิม แต่ Next ใน production **ซ่อน** message/property ของ error ที่ throw จาก server action → ต้อง**คืนค่า** แทน throw (กฎข้อ 68) |
| สถานะ pending ของฟอร์ม | `useFormStatus`/`useActionState` ของ React 19 | ใช้ตามเดิม (กฎข้อ 69) |
| สร้าง collection และผูกสินค้าใน seed | `createCollectionsWorkflow` / workflow ของ product ใน `@medusajs/medusa/core-flows` | ใช้ตามเดิม (กฎข้อ 70) |

### Data model / Workflows / API routes
none (storefront)

### Business rules
68. (CORE-19d — review/qa #142) server action `deleteLineItem` คืนผลแบบมีโครงสร้าง `{ error: "unauthorized" | "failed" } | { ok: true }` แทนการ throw — status 401/403 ของ
    `FetchError` → `"unauthorized"`, อื่นๆ → `"failed"`; `DeleteButton` แสดง `cart-item-remove-error` ข้อความไทย "เข้าสู่ระบบใหม่" สำหรับ `unauthorized` (ต่างจากข้อความ fallback)
    — ไม่สร้าง helper กลางจนกว่าจะมี action ที่สองต้องใช้ (CLAUDE.md ข้อ 3)
69. (CORE-4h — review/qa #144, builder CORE-4f) ต่อจากกฎข้อ 62: (a) `completeLogin`/action login คืน `reason: "invalid_credentials"` (จาก status 401 ของ auth) และ UI ตัดสินจาก `reason`
    ไม่เทียบข้อความอังกฤษ; register 401 ที่ไม่ใช่อีเมลซ้ำ → ข้อความไทยทั่วไปของการสมัคร (ไม่บอกว่า "มีบัญชีอยู่แล้ว"); (b) ฟอร์มสมัครที่ล้มคงชื่อ/นามสกุล/เบอร์/อีเมล (รหัสผ่านล้างได้);
    (c) ปุ่ม login/register disabled ระหว่างส่ง (`dblclick` = action 1 ครั้ง); (d) หน้า verify-account (`confirmEmailVerification`) แสดง error เป็นข้อความไทยผ่าน `friendlyErrorMessage`
    ไม่แสดง `errorMessage` ดิบ
70. (CORE-10b — owner ตัดสิน spec 03 Q6, 2026-10-27) seed สร้าง product collection ตัวอย่าง handle คงที่ `featured` ชื่อไทย (เช่น "สินค้าแนะนำ") ใส่สินค้าที่ seed สร้าง 2–4 รายการ
    ด้วย workflow ของ Medusa (`createCollectionsWorkflow` + การผูกสินค้าผ่าน workflow ของ product) เพื่อให้หน้าแรกของ dev/staging มี rail สินค้า; idempotent แบบ CORE-10 (เช็กด้วย handle
    ก่อนสร้าง; มีอยู่แล้ว → ไม่สร้าง/ไม่แก้); e2e ของ FS-17 **ไม่**พึ่ง collection นี้ (สร้างข้อมูลเอง)
71. (CORE-19e — review #151 CORE-19b) ปุ่ม Continue ของขั้นชำระเงินที่ CORE-19b ล็อกไว้จน cart (props) มี session ของ provider ที่เลือก ต้อง**ไม่ค้างถาวร**เมื่อ RSC refresh ไม่มาถึง:
    ล็อกเกิน 5 วินาที → เรียก `router.refresh()` 1 ครั้ง; เกิน 10 วินาทีนับจากเริ่มล็อก → ปลดล็อกปุ่มและแสดง `payment-session-pending-error` ข้อความไทย (ให้ลองอีกครั้ง) — cart ได้ session
    เมื่อใดก็ปลดล็อกทันทีและยกเลิก timer (ไม่ refresh); (แก้ถ้อยคำรอบ 26) "เริ่มล็อก" = ตอน action สร้าง session คืนผลสำเร็จแล้ว prop `cart` ยังไม่มี session (`sessionNotInCartYet` เป็น true — `modules/checkout/components/payment/index.tsx`)
    ไม่ใช่ตอนคลิก — เวลาที่รอ action/backend ไม่นับรวมในงบ 5/10 วินาที และ timer เริ่มใหม่เมื่อ `sessionNotInCartYet` เปลี่ยนเป็น true อีกครั้ง

### Acceptance criteria (follow-up รอบ 11)
- AC-104 (CORE-19d, กฎข้อ 68) unit (Vitest, mock SDK): `deleteLineItem` เมื่อ SDK throw `FetchError` 401 → คืน `{ error: "unauthorized" }`, 500/network → `{ error: "failed" }`, สำเร็จ → `{ ok: true }`
  และไม่ throw; unit ของ `DeleteButton`: `unauthorized` กับ `failed` แสดงข้อความไทยต่างกันใน `cart-item-remove-error`; e2e: AC-100 ยังผ่าน (unit Vitest + e2e)
- AC-105 (CORE-4h, กฎข้อ 69) Given ลูกค้ามีบัญชี When `dblclick` ปุ่ม login ด้วยรหัสผ่านผิด Then มี request ของ action login 1 ครั้ง (นับ `POST` ที่มี header `next-action`) และ
  `login-error-message` มีอักษรไทย; When สมัครด้วยอีเมลที่มีบัญชีแล้ว Then input ชื่อ/นามสกุล/เบอร์/อีเมลยังมีค่าเดิมและ error มีอักษรไทย; Given token ยืนยันอีเมลไม่ถูกต้อง
  When เปิดหน้า verify-account Then ข้อความ error มีอักษรไทยและไม่ตรง `/[A-Za-z]{4,}/`; unit ของ action login (mock 401) คืน `reason: "invalid_credentials"`; unit ของ component login:
  action คืน `{ reason: "invalid_credentials", message: "<ข้อความใดก็ได้ที่ไม่ใช่ของ auth provider>" }` Then แสดงข้อความไทยเฉพาะของรหัสผ่านผิด (ตัดสินจาก `reason` ไม่ใช่ข้อความ);
  unit ของ action register (mock 401 ที่ไม่ใช่อีเมลซ้ำ) Then ข้อความไม่มี "มีบัญชีอยู่แล้ว" (แก้รอบ 11 ตาม review #152 — grep `"Invalid"` เดิมผ่านอยู่แล้วหลัง #144 จึงตัดออก) (e2e + unit Vitest)
- AC-106 (CORE-10b, กฎข้อ 70) Given DB ว่าง When รัน seed **สองครั้ง** Then มี product collection handle `featured` **1 รายการ** ชื่อมีอักษรไทย มีสินค้า seed ≥ 2 รายการ และจำนวนสินค้าใน
  collection เท่าเดิมหลังรันครั้งที่สอง; `GET /store/collections?handle[]=featured` (publishable key ของ seed) คืน collection นั้น; Given admin แก้ชื่อ collection `featured` (handle เดิม)
  When รัน seed อีกครั้ง Then ชื่อที่ admin แก้ยังอยู่และไม่มี collection ใหม่ (integration — test seed แบบเดียวกับ CORE-10)
- AC-107 (CORE-19e, กฎข้อ 71) unit (Vitest + fake timers) ของ component ขั้นชำระเงิน: Given เลือกวิธีชำระแล้ว action สร้าง session สำเร็จแต่ prop `cart` ยังไม่มี session ของ provider นั้น
  (แก้ถ้อยคำรอบ 12 ตาม review #166 — session ถูกสร้างตอนเลือกวิธีชำระ ไม่ใช่ตอนกด Continue)
  When เวลาผ่าน 5 วินาที Then `router.refresh` (mock) ถูกเรียก 1 ครั้งและปุ่มยัง disabled; When ผ่าน 10 วินาที Then ปุ่มกดได้และเห็น `payment-session-pending-error` มีอักษรไทย;
  Given prop `cart` ได้ session ที่ 2 วินาที Then ปุ่มปลดล็อก, ไม่มีการเรียก `router.refresh` และไม่มี error หลังเวลาผ่าน 10 วินาที; e2e AC-64 ยังผ่าน (unit Vitest + e2e)

### Tasks (follow-up รอบ 11)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-19d | (storefront เล็ก, review/qa #142) `deleteLineItem` คืนผลแบบมีโครงสร้าง + `DeleteButton` แยก unauthorized (กฎข้อ 68) — ไฟล์: `lib/data/cart.ts`, `modules/common/components/delete-button` | AC-104 | CORE-19c ☑ (#142) — เริ่มได้; ชน `lib/data/cart.ts` กับ CORE-4g ตัวที่ merge ทีหลัง rebase |
| CORE-4h | (storefront เล็ก, review/qa #144) `reason` ของ login, ฟอร์มสมัครคงค่า, กันกดซ้ำ login/register, error ไทยหน้า verify-account (กฎข้อ 69) — ไฟล์: `lib/data/customer.ts`, `modules/account/components/{login,register}`, หน้า verify-account | AC-105 | CORE-4f ☑ (#144) — เริ่มได้; ชน `lib/data/customer.ts` กับ CORE-14f (◐ #150) ตัวที่ merge ทีหลัง rebase |
| CORE-10b | (backend seed เล็ก, owner Q6 spec 03) collection ตัวอย่าง `featured` ใน seed (กฎข้อ 70) — ไฟล์: `apps/backend/src/scripts/seed.ts` (+ test ของ seed) | AC-106 | CORE-10 ☑ (#76) — เริ่มได้ |
| CORE-19e | (storefront เล็ก, review #151) ปุ่ม Continue ที่ล็อกรอ session ไม่ค้าง: `router.refresh()` ที่ 5s, ปลดล็อก + error ไทยที่ 10s (กฎข้อ 71) — ไฟล์: component ขั้นชำระเงินใน `modules/checkout` ที่ CORE-19b แก้ | AC-107 | CORE-19b (#151 merge) — ชนไฟล์ checkout กับ CORE-4g/EV-7c ตัวที่ merge ทีหลัง rebase |
CORE-19d ∥ CORE-4h ∥ CORE-10b (คนละไฟล์); CORE-19e หลัง #151
(รอบ 12 สถานะ) ☑ ทั้งหมดของรอบ 10–11: CORE-14f #150 · CORE-19b #151 · CORE-23b #154 · CORE-10b #159 · CORE-19d #160 · CORE-4h #162 · CORE-19e #166 · CORE-20d #168 ·
CORE-5c #169 · CORE-4g #170 · CORE-15 #177

## Follow-up รอบ 12 จาก review/qa (2026-10-28)
ที่มา: review/qa ของ #150, #154 (CORE-23b), #159 (CORE-10b), #160, #164 (FS-17), #166 (CORE-19e), #168 (CORE-20d), #169 (CORE-5c), #170 (CORE-4g), #173, #177 (CORE-15),
#178 (FS-15 — defect PDP เดิม), builder FS-15/FS-17/CORE-4h/AF-12c
แก้ถ้อยคำในที่เดิม: แถว "UI ของ admin extension" (ADR-018 accepted), AC-102 (grep region ของ PDP — review #168), AC-107 (session สร้างตอนเลือกวิธีชำระ — review #166),
แถว CORE-10 (AC-72 ยังไม่ทำ → CORE-10c)
ไม่ทำ/ยอมรับ (planner รอบ 12):
- review #168: ownership middleware ของ `GET /store/regions/:id` ไม่ระบุ method — route มีเฉพาะ GET จึงไม่กระทบพฤติกรรม; `/returns` ค้างค่า ~60s หลัง e2e คืนค่า = ISR ตามกฎข้อ 66f
- qa #168: Store order API ส่ง field ระดับ fulfillment (`data`, `provider_id`, `delivery_address`, `created_by`) ให้เจ้าของ order — เป็นของ Medusa core; provider ที่ใช้ใน v1
  (manual, `digital` ของ EV-3) ไม่ใส่ข้อมูลภายในใน `data` → ยอมรับใน v1; ทบทวนเมื่อเพิ่ม fulfillment provider ใหม่ (ใส่ใน PR ของ provider นั้น)
- qa CORE-14f: `/zz/account` → `/th/zz/account` (404 ภาษาไทย) — ตรง AC-101 แล้ว ไม่แก้ middleware
- builder CORE-4h: register อีเมลซ้ำยังเทียบข้อความ `Identity with email already exists` — auth ของ Medusa 2.22.1 ไม่มี code แยก จึงคงไว้และเพิ่มในเช็กลิสต์ bump (spec 07 ข้อ 8)
- builder CORE-5c: ตัวเลือก `E2E_SAVE_EVIDENCE=<TASK-ID>` — ไม่ทำ: CORE-5c จำกัดการเขียนตาม `evidenceTarget` แล้ว เหลือแค่ชื่อไฟล์ไม่ตรง (กฎข้อ 77)
- review #154: ปุ่ม `Loading...` ใน `modules/common/components/ui/index.tsx` — แก้แล้ว (เป็น "กำลังดำเนินการ...")
Out of scope: nonce กันส่งซ้ำของฟอร์ม no-JS (CORE-14e ⏸), แปลงตัวพิมพ์ของโค้ดส่วนลด (กฎข้อ 73)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| error ของ server action ใน production | ไม่มี — Next ซ่อน message/property ของ error ที่ throw | คืนค่าแทน throw (กฎข้อ 68 → ขยายเป็นกฎข้อ 72) |
| ให้ RSC refresh ได้ cart ใหม่ | `revalidateTag` ของ Next + tag ของ cart ที่ starter ใช้ใน `retrieveCart` | ใช้ตามเดิม (กฎข้อ 75) |
| category ที่ handle คงที่ | `createProductCategoriesWorkflow` รับ `handle`; `query.graph` กรองด้วย `handle` | ใช้ตามเดิม (กฎข้อ 80) |
| ผูกสินค้าเข้า collection | workflow ของ product ใน core-flows (ที่ CORE-10b ใช้) | ใช้ตามเดิม (กฎข้อ 80) |

### Data model / Workflows / API routes
none (แก้ seed, search ingestion และ storefront เท่านั้น)

### Business rules
72. (CORE-4i — builder FS-15, review #160/#170, qa #142) server action ใน `lib/data/cart.ts` ที่ UI แสดง error (อย่างน้อย `applyPromotions`, `setAddresses`, `initiatePaymentSession`,
    `placeOrder`, `updateLineItem` — builder ตรวจผู้เรียก**ทั้งหมด** รวมหน้า `/account/orders/:id/pay` ของ PAY-3b1/PAY-3b2 ที่ใช้ component ชำระเงินเดียวกัน) คืน
    `{ error: "unauthorized" | "failed" | <code ที่ UI แยก — อย่างน้อย `PAYMENT_ALREADY_COMPLETED` (spec 06 กฎข้อ 9 d), `FLASH_*`, `PROMOTION_NOT_COMBINABLE`> }` แทนการ throw
    (แบบกฎข้อ 68) และผู้เรียกทุกตัวต้องอ่านค่าที่คืน (ไม่มีผู้เรียกที่ห่อ `try/catch` แล้วถือว่าไม่ throw = สำเร็จ) — แยกทางของ spec 06 กฎข้อ 9 (d)/(d2)/401 ต้องคงพฤติกรรมเดิม (review #188); `redirect`/`notFound`
    ของ Next ยัง throw ได้; ตอนนี้มีผู้ใช้ ≥ 2 ที่ → ย้ายการแปลง `FetchError` → ผล เป็น helper เดียวใน `lib/util/` (ใช้ร่วมกับ `deleteLineItem` ของ CORE-19d); UI แสดง `unauthorized`
    ด้วย constant `SIGN_IN_AGAIN_MESSAGE` ตัวเดียวทั้งเว็บ; ข้อยกเว้น literal `"unauthorized"`/`"failed"` ใน `user-messages-thai.test` จำกัดเฉพาะไฟล์ที่ใช้จริง (ไม่ยกเว้นทั้งโฟลเดอร์)
73. (CORE-4j — qa/review #170) (a) โค้ดส่วนลด trim ช่องว่างหัวท้ายก่อนส่ง — **ไม่**แปลงตัวพิมพ์ (Medusa เทียบตัวพิมพ์ และ code ของร้านมีตัวเล็กได้ เช่น `GB-<token>`);
    (b) ใส่โค้ดส่วนลดขณะฟอร์มที่อยู่ยังไม่บันทึก → ค่าที่พิมพ์ในฟอร์มที่อยู่ไม่หาย; (c) `billing-country-code-select` สูงเท่า input ข้างเคียง (±1px) (**(c) แทนด้วย ADR-034 / spec 09 รอบ 50 กฎ 70 — ไม่มี select ประเทศแล้ว (SFUI-20b)**);
    (d) helper e2e `createExpiredPromotion` ตรวจ `response.ok()` ของการลบ campaign
74. (CORE-23c — qa/review #154, #150, qa #164 O-2) หน้า account: (a) ฟอร์มเพิ่ม/แก้ที่อยู่ (`address-card/add-address.tsx`, `edit-address-modal.tsx`) ที่บันทึกล้ม**คงค่าที่พิมพ์**
    และแสดง error ไทย (แบบกฎข้อ 61); (b) ฟอร์มที่อยู่ใบเสร็จ (`profile-billing-address`) เมื่อ server action ล้มระดับ network/5xx แสดง error ไทยในฟอร์ม ไม่ใช่หน้า "This page couldn't load";
    (c) กด "แก้ไข" แล้วพิมพ์ทันที ค่าที่พิมพ์ไม่หาย (ช่องไม่อยู่ใต้ `inert` หลังเปิด); (d) ลิงก์บริการลูกค้าใน `account-layout.tsx` ชี้ `/contact` (หน้าที่มีอยู่) แทน `/customer-service` ที่ไม่มี;
    (e) `.catch(() => null)` ใน `lib/data/customer.ts` ที่ review #150 ชี้ log error ก่อนคืน `null`
75. (CORE-19f — qa #166, qa #151) ขั้นชำระเงิน: (a) action ที่สร้าง payment session เรียก `revalidateTag` ของ cart ก่อนคืนผล — `router.refresh()` ของกฎข้อ 71 จึงได้ cart ที่มี session (ไม่ค้าง
    `force-cache`); (b) หลังปุ่มปลดล็อกจาก timeout (กฎข้อ 71) กด Continue ขณะ cart ยังไม่มี session ของ provider ที่เลือก → สร้าง session ใหม่ ไม่ไปขั้น review ที่ส่วนการชำระเงินว่าง;
    (c) สลับ บัตร → พร้อมเพย์ → บัตร แล้วกด Continue ครั้งเดียว → ขั้น review แสดงวิธีบัตร
76. (CORE-15b — review #177) search drawer ที่ header: request ค้นหาล้ม → แสดง `search-drawer-error` ข้อความไทย ไม่มี uncaught error (`pageerror`) และ `console.error` 1 บรรทัดเพื่อ debug;
    `instantsearch.js` ใน `apps/storefront/package.json` pin เวอร์ชันเดียวกับที่ `react-instantsearch` ใช้ (lockfile มีสำเนาเดียว)
77. (CORE-5d — qa #169, qa #173, builder CORE-5c/AF-12c; **แก้ปิดรอบ 26 2026-11-09 ตามคำตัดสินของ session หลัก** — ผลสำรวจบน develop: ชื่อ `evidence()` ไม่ตรง PNG ที่ commit ราว 80 จุดในกว่า 30 spec เพราะ qa ตั้งชื่อรูปเอง; ถ้าแก้ชื่อให้ตรง
    การรันด้วย `E2E_SAVE_EVIDENCE=1` จะเขียนทับรูปหลักฐานของ qa ซึ่งบางชื่อถ่ายคนละ state กับรูปเดิม จึง**ไม่แก้ชื่อใน spec e2e** และแก้ที่ fixture แทน) รัน e2e ทั้งชุดด้วย `E2E_SAVE_EVIDENCE=1` ต้องไม่ล้มเพราะงบจำนวนรูป และไม่เขียนทับรูปในโฟลเดอร์ที่ครบงบ:
    (a) `saveEvidencePng` (`e2e/support/evidence-save.ts`): ถ้าโฟลเดอร์ปลายทางมีไฟล์ `.png` ≥ `EVIDENCE_MAX_FILES` (5) อยู่แล้ว → **ไม่เขียนไฟล์** ไม่แตะไฟล์เดิม เรียก `console.warn` 1 ครั้งต่อการเรียก (ข้อความมีชื่อไฟล์และโฟลเดอร์) แล้วคืน `null` — แทนการ throw ทั้งกรณีชื่อใหม่และชื่อซ้ำ และตรวจก่อน `planEvidenceWrite`;
    (b) นอกกรณี (a) พฤติกรรมเดิมของ CORE-5b/5c คงไว้: PNG เกิน 300KB หรือมีไฟล์ต้องห้ามในโฟลเดอร์ → throw ไม่เขียน; โฟลเดอร์ที่มี < 5 รูปยังเขียนรูปใหม่ได้ และชื่อซ้ำเขียนทับได้ (qa/builder ใช้เก็บรูปของ task ที่ยังไม่ครบ); งบ ≤ 5 PNG ยังคงอยู่เพราะรูปที่ 6 ไม่ถูกเขียน; ข้อห้ามรัน `E2E_SAVE_EVIDENCE=1` กับ e2e ทั้งชุดใน `docs/evidence/README.md` จึงยังอยู่ — "ทั้งชุดไม่ล้ม" เป็นการกันความเสียหาย ไม่ใช่การอนุญาตให้รัน;
    (c) `E2E_SAVE_EVIDENCE=1` และ spec ไม่ตั้ง `evidenceTarget` แต่เรียก `evidence()` → `console.warn` 1 ครั้งต่อไฟล์ spec (`saveEvidencePng` รับ `specFile` จาก `testInfo.file`; ยังไม่เขียนไฟล์ ตามกฎข้อ 67); ไม่เปิด `E2E_SAVE_EVIDENCE` → ไม่ warn;
    (d) `step()` ไม่อยู่ในกฎนี้ — แนบเข้า HTML report อย่างเดียว ไม่เขียนไฟล์ (`fixtures.ts`);
    (e) (review #154) static test ที่ห้าม `if (await x.isVisible())` ใน e2e (ของ CORE-23b) จับรูปแบบ `getByTestId("…").isVisible()` และ locator แบบ chain ด้วย
78. (CORE-25 — qa #178 defect PDP ของ starter, flaky `core-19a-nav-cart-search.spec.ts:183`) PDP: option ที่ลูกค้าเลือกต้อง**ไม่ถูกรีเซ็ต**เป็นค่าจาก `v_id` ใน URL เมื่อ effect
    ที่ขึ้นกับ `product.variants` ทำงานซ้ำ (เลือก S → M แล้วกดเพิ่มทันที → line ใน cart เป็น M เสมอ — ลูกค้าต้องไม่ได้ไซซ์ผิด); helper `uiAddSizes` ของ e2e รอ `v_id` ของ variant
    ที่เลือกก่อนกดเพิ่ม; แถบปุ่มของ PDP บนมือถือที่ 375px ไม่ทับปุ่มเพิ่มลงตะกร้าหลัก
79. (CORE-9b — builder FS-17) search ingestion รับ event ลบที่ payload ไม่มี relation (เช่น `product-option.deleted`) โดยไม่ throw: `apps/backend/src/search/helpers/resolve-product-ids.ts`
    ข้าม row ที่หา `product_id` ไม่ได้ (ไม่อ่าน property ของ `undefined`) — สินค้าที่ได้รับผลถูก index ใหม่จาก event ของ product ที่ Medusa ส่งตามมา (builder ยืนยันใน 2.22.1;
    ถ้าไม่มี event ตามมา ให้หา `product_id` จากข้อมูลที่ payload มีหรือรายงานใน PR)
80. (CORE-10c — review #159) ทำกฎข้อ 35/AC-72 ให้จริง: category ตัวอย่างชื่อไทย `handle` คงที่ `shirts`/`sweatshirts` และ `ensureCategories` หาด้วย `handle` (ไม่ใช่ `name`);
    collection `featured` ที่มีอยู่แต่**ไม่มีสินค้า** (seed ล้มกลางทางรอบก่อน) → ผูกสินค้า seed ตามกฎข้อ 70 (ไม่แก้ชื่อ) — collection ที่มีสินค้าแล้วไม่แตะ;
    หมายเหตุ (รอบ 13, review #202): seed แยกไม่ออกว่า `featured` ว่างเพราะ seed ล้มหรือเพราะ admin เอาสินค้าออกเอง — รัน seed ซ้ำจึง**เติมสินค้า seed กลับเข้า `featured` ที่ admin ทำว่าง**
    (ยอมรับ: seed ใช้กับ dev/สภาพแวดล้อมใหม่ ไม่รันซ้ำบน production ที่ admin จัดการ collection เอง — ไม่มี task)

### Acceptance criteria (follow-up รอบ 12)
- AC-108 (CORE-9b, กฎข้อ 79) unit ของ `resolve-product-ids` ด้วย payload `product-option.deleted` ที่ไม่มี relation → คืนรายการ (อาจว่าง) ไม่ throw; integration: Given สินค้า P ที่มี option
  When ลบ option ผ่าน admin API Then spy logger ไม่มีบรรทัด warn/error ที่มี `Cannot read properties of undefined` และ `POST /store/search` ค้นด้วยชื่อ P ยังคืน P (unit jest + integration http)
  — (แก้ถ้อยคำรอบ 13 ตาม review #200: route ค้นหาของเราเป็น `POST /store/search` ไม่ใช่ `GET ?q=`)
- AC-109 (CORE-10c, กฎข้อ 80) integration seed ที่อ้าง AC-72 (ชื่อ category มีอักษรไทย, `handle` ∈ {`shirts`, `sweatshirts`}, รันซ้ำจำนวนเท่าเดิม, category อังกฤษ `handle=shirts` เดิมไม่ถูกเปลี่ยน
  และไม่มี `shirts-1`); Given collection `featured` ที่ไม่มีสินค้า When seed Then มีสินค้า seed ≥ 2 ใน collection และชื่อเดิมไม่เปลี่ยน; test ของ AC-30 assert จำนวน product collection = 1
- AC-110 (CORE-4i, กฎข้อ 72) unit (Vitest, mock SDK): ทุก action ที่เปลี่ยนเมื่อ SDK throw `FetchError` 401 → `{ error: "unauthorized" }`, 500/network → `{ error: "failed" }` (หรือ code ที่ UI แยก) และ
  ไม่ throw; component: ผล `unauthorized` แสดง `SIGN_IN_AGAIN_MESSAGE`; static (Vitest อ่าน source): ใน `modules/checkout/**` และ `modules/cart/**` ไม่มี `friendlyErrorMessage(` ที่รับค่าจาก
  `catch` ของการเรียก server action, ข้อยกเว้นใน `user-messages-thai.test` ระบุรายชื่อไฟล์; unit: action สร้าง session ที่ SDK throw 409 code `PAYMENT_ALREADY_COMPLETED` → คืน
  `{ error: "PAYMENT_ALREADY_COMPLETED" }` และหน้า `/account/orders/:id/pay` เข้าทาง poll ของ spec 06 กฎข้อ 9(d); e2e AC-99, AC-100, AC-22 (spec 03), AC-19, AC-7 และ (รอบ 13) AC-20
  (spec 06 — กลับจาก redirect ของ Stripe, PAY-3b2 #203) ยังผ่าน; (รอบ 13, Q-C2 = (ก) owner 2026-11-03) unit: ผลของ `createPaymentSession` (`lib/data/payment.ts`) และ `initiatePaymentSession` (`lib/data/cart.ts`)
  ผ่าน helper กลาง — ผู้เรียกใน UI ทั้งสองที่ได้ผลรูปแบบเดียว `{ ok: true } | { error }` (non-2xx อื่น → `"failed"`, 401 → `"unauthorized"`, 409 `PAYMENT_ALREADY_COMPLETED` → code นั้น)
  (รอบ 14, owner 2026-11-03) หมายเหตุ: ข้อ 1 ของ AC นี้ (ผล `unauthorized` แสดง `SIGN_IN_AGAIN_MESSAGE`) บนหน้า `/cart` เมื่อ JWT หายแต่ cookie `_medusa_cart_id` ยังอยู่ ไม่ขึ้นใน e2e เพราะ
  middleware ล้าง cookie ใน request ของ server action แล้วหน้าถูก render เป็นตะกร้าว่าง (qa #222 D-1) — **ปิดใน CORE-14g** (กฎข้อ 84, AC-120) ไม่ใช่ใน CORE-4i-a; หลังทั้งสอง merge ต้องรัน e2e ข้อนี้ซ้ำ
- AC-111 (CORE-4j, กฎข้อ 73) e2e: ใส่โค้ด `"  <code ที่ใช้ได้>  "` → `cart.promotions` มี code นั้น; กรอกฟอร์มที่อยู่ (ยังไม่กดบันทึก) แล้วใส่โค้ดส่วนลด → input ที่อยู่ยังมีค่าเดิม; หลัง
  `document.fonts.ready` ความสูง `billing-country-code-select` ต่างจาก input ข้างเคียง ≤ 1px; grep: `createExpiredPromotion` ตรวจ `ok()` ของการลบ
- AC-112 (CORE-23c, กฎข้อ 74) e2e: route mock request ของ server action เพิ่มที่อยู่/แก้ที่อยู่ให้ตอบ 500 → ค่าที่พิมพ์ยังอยู่และ error มีอักษรไทย; mock action ที่อยู่ใบเสร็จให้ล้มระดับ network →
  ยังเห็นฟอร์มพร้อม error ไทย (ไม่มีข้อความ "This page couldn't load"); กดแก้ไขแล้ว `type` ทันที → input มีค่าที่พิมพ์; เปิด `/th/account` → ไม่มี response 404 ของ path ใดใต้ `/th/`
  และลิงก์บริการลูกค้ามี `href` ลงท้าย `/contact`; unit: ฟังก์ชันใน `customer.ts` ที่ review #150 ชี้เรียก logger เมื่อ error (e2e + unit Vitest)
- AC-113 (CORE-19f, กฎข้อ 75) unit: action สร้าง session เรียก `revalidateTag` ด้วย tag ของ cart (mock `next/cache`); component (jsdom + fake timers): หลังปลดล็อกจาก timeout กด Continue
  ขณะ prop `cart` ไม่มี session → เรียก action สร้าง session และไม่เรียกการไปขั้น review; e2e (เมื่อ `HAS_STRIPE_UI`): สลับ บัตร → พร้อมเพย์ → บัตร แล้วกด Continue 1 ครั้ง → ขั้น review
  แสดงส่วนวิธีชำระเป็นบัตร; AC-64, AC-107 ยังผ่าน (unit Vitest + e2e)
- AC-114 (CORE-15b, กฎข้อ 76) e2e: route mock ของ request ค้นหาตอบ 500 → เปิด search ที่ header แล้วพิมพ์ → เห็น `search-drawer-error` มีอักษรไทย และ `page.on("pageerror")` ไม่ถูกเรียก;
  unit (อ่าน `pnpm-lock.yaml`): `instantsearch.js` มีเวอร์ชันเดียว (e2e + unit Vitest)
- AC-115 (CORE-5d, กฎข้อ 77 — แก้ปิดรอบ 26) unit (`e2e/support/evidence-save.unit.spec.ts`, Playwright project `unit`, repoRoot ชั่วคราว + spy `console.warn` — โฟลเดอร์ `core/CORE-22` มี `qa-01..05.png` + `REPORT.md` ตาม `beforeEach` เดิม):
  (a) `saveEvidencePng({ save: true, target: CORE-22, name: "01-order-detail-title", … })` (ชื่อใหม่) → คืน `null` ไม่ throw, `snapshotFiles` เท่าเดิม, `console.warn` 1 ครั้งข้อความมี `01-order-detail-title.png` และ `CORE-22`;
  (b) เรียกด้วย `name: "qa-01"` และเนื้อ PNG ต่างจากไฟล์เดิม → ผลเหมือน (a) และ sha1 ของ `qa-01.png` ไม่เปลี่ยน; (c) test เดิมของ CORE-5c ชื่อ `โฟลเดอร์ปลายทางมี PNG ครบงบแล้ว → throw และ PNG ยังไม่เกิน 5` ถูกลบ/แทนที่ด้วย (a)–(b) (grep: ไม่มีชื่อ test นี้ในไฟล์);
  (d) โฟลเดอร์ที่มี 4 PNG: ครั้งแรกชื่อใหม่ → เขียนไฟล์ ไม่ warn (PNG = 5), ครั้งถัดไปชื่อใหม่ → ไม่เขียน + warn (PNG ยัง = 5); (e) 5 PNG + `png` เกิน `EVIDENCE_MAX_BYTES` → warn ไม่ throw; โฟลเดอร์ < 5 PNG + `png` เกิน → ยัง throw `/เกินงบ/` และไม่เขียน (CORE-5b);
  (f) `save: true`, `target: undefined`, `specFile: "a.spec.ts"` เรียก 2 ครั้ง → `console.warn` 1 ครั้งข้อความมี `a.spec.ts` และไม่เขียนไฟล์; `specFile: "b.spec.ts"` อีกครั้ง → รวม 2 ครั้ง; (g) `save: false` กับโฟลเดอร์ครบ 5 และกับไม่มี target → `console.warn` 0 ครั้ง;
  static: `fixtures.ts` ส่ง `specFile: testInfo.file`; `git diff --name-only` ของ PR ไม่มี `e2e/*.spec.ts` นอกจากไฟล์ของ CORE-23b และไม่แตะ `docs/evidence/**/*.png`;
  e2e: `E2E_SAVE_EVIDENCE=1` กับ `core-22-account-fixes.spec.ts` (CORE-22 — PNG ครบ 5) และ `affiliate-portal-pages.spec.ts` (AF-8b — PNG ครบ 5) → ไม่มี error จากงบ evidence และ `git status --porcelain docs/evidence` ว่าง (FS-10, AF-6 ที่ AC เดิมระบุมี 4 PNG จึงไม่ใช่โฟลเดอร์ที่เต็ม — ตัดออก; ชุดเต็มคุมด้วย unit (a)–(e) เพราะ builder ไม่รัน e2e ทั้งชุดในเครื่องตาม CLAUDE.md);
  `e2e/evidence-guard.spec.ts` ผ่านโดยไม่แก้; static test เรื่อง `isVisible` ล้มกับ fixture `if (await page.getByTestId("x").isVisible())` (positive control ใน evidence)
- AC-116 (CORE-25, กฎข้อ 78) e2e (`--repeat-each=10` ใน evidence): PDP สินค้า 2 ไซซ์ เลือก S → M แล้วกดเพิ่มทันที (ไม่รอ) → line ใน cart เป็น M ทุกรอบ; `core-19a-nav-cart-search.spec.ts:183`
  ผ่าน `--repeat-each=10`; ที่ 375×812 `boundingBox` ของแถบปุ่มมือถือไม่ทับปุ่มเพิ่มลงตะกร้าหลักเมื่อปุ่มหลักอยู่ในจอ

### แผนการทดสอบ (follow-up รอบ 12)
| ระดับ | AC |
|------|----|
| unit (jest backend) | AC-108 |
| integration (http / seed) | AC-108, AC-109 |
| unit (Vitest / Playwright `unit`) | AC-110, AC-112, AC-113, AC-114, AC-115 |
| e2e | AC-110 (regression), AC-111, AC-112, AC-113, AC-114, AC-115, AC-116 |

### Tasks (follow-up รอบ 12)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-9b | (backend เล็ก, builder FS-17) search ingestion ไม่ throw กับ event ลบที่ไม่มี relation (กฎข้อ 79) — ไฟล์: `src/search/helpers/resolve-product-ids.ts` + test — ☑ #200 | AC-108 | CORE-9 ☑ |
| CORE-10c | (backend seed เล็ก, review #159) category ไทย + `handle` คงที่ + หาด้วย handle, ซ่อม `featured` ที่ว่าง, test AC-72/AC-30 (กฎข้อ 80) — ไฟล์: `src/scripts/seed.ts` + test seed — ☑ #202 | AC-72, AC-109 | CORE-10b ☑ (#159) |
| CORE-4i | (storefront, FS-15/#160/#170) server action ของ `lib/data/cart.ts` คืนผลแบบมีโครงสร้าง + helper กลาง + `SIGN_IN_AGAIN_MESSAGE` เดียว (กฎข้อ 72) — ไฟล์: `lib/data/cart.ts`, `lib/util/` (helper), component ใน `modules/checkout`/`modules/cart` และหน้า `/account/orders/:id/pay` ที่เรียก action, `user-messages-thai.test` — เกิน ~400 LOC ให้ builder แยก (เช่น 4i-a: helper + `applyPromotions`/`updateLineItem` + cart; 4i-b: action ชำระเงิน + ผู้เรียก checkout/หน้า pay); (รอบ 13) + `lib/data/payment.ts` (`createPaymentSession`) และ `modules/order/components/order-pay` ตาม Q-C2 = (ก) (helper กลาง `{ ok } \| { error }`) — ☑ CORE-4i-a #222 + CORE-4i-b #305 (train #307) | AC-110 | CORE-19d ☑, FS-15 ☑ (#178), PAY-3b1 ☑ (#189), **PAY-3b2 (#203) merge** (spec 06 — contract error ของ action สร้าง session เดียวกัน; review #188) |
| CORE-4j | (storefront เล็ก, qa/review #170) trim โค้ดส่วนลด, ฟอร์มที่อยู่ไม่หายเมื่อใส่โค้ด, ความสูง billing select, `ok()` ใน helper e2e (กฎข้อ 73) — ☑ #314 | AC-111 | CORE-4i (แตะ `applyPromotions`/ฟอร์ม checkout เดียวกัน) |
| CORE-23c | (storefront เล็ก, qa/review #154/#150/#164) ฟอร์มที่อยู่ใน account คงค่าเมื่อล้ม, ที่อยู่ใบเสร็จไม่ล่มทั้งหน้า, พิมพ์หลังกดแก้ไข, ลิงก์ `/contact`, log ใน `customer.ts` (กฎข้อ 74) — ไฟล์: `modules/account/components/{address-card,profile-billing-address}`, `modules/account/templates/account-layout.tsx`, `lib/data/customer.ts` — ☑ #214 | AC-112 | CORE-23b ☑ (#154) — **เริ่มได้** (∥ CORE-4i — คนละไฟล์) |
| CORE-19f | (storefront เล็ก, qa #166/#151) revalidate cart หลังสร้าง session, Continue หลัง timeout ไม่ข้าม session, e2e สลับวิธีชำระ (กฎข้อ 75) — ไฟล์: `lib/data/cart.ts` (action สร้าง session), `modules/checkout/components/payment` — ☑ #310 | AC-113 | CORE-19e ☑ (#166), CORE-4i (แตะ action เดียวกัน — CORE-4i รอ PAY-3b1/3b2 อยู่แล้ว) |
| CORE-15b | (storefront เล็ก, review #177) error ของ search drawer ที่ header + pin `instantsearch.js` (กฎข้อ 76) — ไฟล์: `modules/search` (drawer), `apps/storefront/package.json`, `pnpm-lock.yaml` — ☑ #213 | AC-114 | CORE-15 ☑ (#177) — **เริ่มได้** |
| CORE-5d | (e2e tooling เล็ก ~90 LOC รวม test, qa #169/#173; **นิยามใหม่ปิดรอบ 26**) โฟลเดอร์มี PNG ครบ 5 แล้ว `saveEvidencePng` ไม่เขียนและ `console.warn` แทน throw + `console.warn` เมื่อไม่มี `evidenceTarget` (กฎข้อ 77; ไม่แก้ชื่อใน spec e2e) — ไฟล์ (`apps/storefront/`): `e2e/support/evidence-save.ts`, `e2e/support/fixtures.ts` (ส่ง `specFile`), `e2e/support/evidence-save.unit.spec.ts` (แทนที่ test "ครบงบแล้ว → throw" ของ CORE-5c + เคสใหม่), `e2e/core-23b-no-conditional-expect.unit.spec.ts` (กฎข้อ 77e) — ☑ #330 | AC-115 | CORE-5c ☑ (#169), **PR เอกสารปิดรอบ 26 (branch `docs/close-round-26`) merge**; ∥ ทุกตัว (ไม่ชนไฟล์กับ task ที่เปิดอยู่) |
| CORE-25 | (storefront เล็ก, **defect ที่ลูกค้าอาจได้ไซซ์ผิด** — qa #178) option บน PDP ไม่ถูกรีเซ็ตจาก `v_id`, `uiAddSizes` รอ `v_id`, แถบมือถือไม่ทับปุ่มหลัก (กฎข้อ 78) — ไฟล์: `modules/products/components/product-actions/{index,mobile-actions}.tsx`, e2e ของ CORE-19a (รอบ 13: #199 จริงแตะ `product-actions/index.tsx` + `lib/hooks/use-in-view.tsx` ใหม่) — ☑ #199 | AC-116 | — |
(รอบ 13 สถานะ) CORE-9b ◐ #200, CORE-10c ◐ #202, CORE-25 ◐ #199; CORE-23c ∥ CORE-15b ∥ CORE-5d เริ่มได้ทันที; PAY-3b1 (#189) → PAY-3b2 → CORE-4i → (CORE-4j ∥ CORE-19f ∥ EV-7d ของ spec 02)

## Follow-up รอบ 13 จาก review/qa (2026-11-03)
ที่มา: review/qa ของ #199 (CORE-25), #200 (CORE-9b), #202 (CORE-10c), #203 (PAY-3b2 — contract ของ action สร้าง session ที่ค้างจากรอบ 12)
แก้ถ้อยคำในที่เดิม: AC-108 (`POST /store/search`), กฎข้อ 80 (หมายเหตุ seed เติม `featured` ที่ admin ทำว่าง), AC-110 (+ AC-20 ของ spec 06, Q-C2), แถว CORE-4i (← #203); owner ตัดสิน Q-C1/Q-C2 ตามข้อเสนอ (ก) ทั้งหมด 2026-11-03
ไม่ทำ/ยอมรับ (planner รอบ 13):
- review #200: option กลางที่ผูกหลายสินค้า — `query.graph` ของ `resolve-product-ids` ไม่แบ่งหน้า → **backlog** (ไม่มี AC): ทำเมื่อ option ตัวเดียวผูกสินค้าหลักร้อยจริง (แคตตาล็อก v1 เล็ก)
- review #199: แถบมือถือจาง 300ms ทับปุ่มหลักชั่วครู่เมื่อเลื่อนเร็ว → FS-19 (spec 03 กฎข้อ 24b — แตะไฟล์เดียวกับเรื่องรอ `flash.loading`)
Out of scope: เปลี่ยนรูปแบบ `cart-totals` ของหน้า `/cart`/checkout นอกจากให้แถวรวมกันได้ยอดสุทธิ (กฎข้อ 81b), i18n

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ยอดรวมของ cart หลังส่วนลด | field ที่ Medusa คำนวณใน cart: `item_total` (รวมภาษี หลังส่วนลด), `item_subtotal`, `subtotal`, `discount_total`/`discount_subtotal`, `tax_total`, `total` | ใช้ตามเดิม — ห้ามคำนวณยอดเองใน storefront (กฎข้อ 81) |
| dropdown ของตะกร้า | `cart-dropdown` ของ Medusa Next.js Starter (เปิดเอง 5 วินาทีเมื่อจำนวนชิ้นเปลี่ยน) | ขยาย — แก้ยอดรวมและพฤติกรรมเปิดเอง (กฎข้อ 81, Q-C1) |
| รอ event ใน integration test | `medusaIntegrationTestRunner` + logger ใน container (`ContainerRegistrationKeys.LOGGER`) | ใช้ตามเดิม — ไม่ spy property private ของ event bus (กฎข้อ 82) |

### Data model / Workflows / API routes
none

### Business rules
81. (CORE-26 — **qa #199: ลูกค้าสับสนเรื่องราคา**, review #199) **(รอบ 51: (a) ยอดของ dropdown + ราคารวมต่อแถว → กฎข้อ 159d (SFUI-24c); (b) → กฎข้อ 158 (SFUI-24a))** (a) dropdown ของตะกร้า (`nav-cart-dropdown`) แสดงยอดรวมจาก field ที่ Medusa คำนวณซึ่ง**สอดคล้องกับราคาต่อ line ที่แสดง
    (หลังส่วนลด flash/promotion และรวม VAT ตามราคาร้าน)** — ตาม Q-C1 (1) = (ก) (owner 2026-11-03): `cart.item_total` พร้อมป้าย "ยอดรวมสินค้า (รวม VAT)" แทน `cart.subtotal` + "(ไม่รวมภาษี)" ที่เป็นยอดก่อนส่วนลด
    และไม่รวมภาษี (เคส qa: line ฿2,360 × 2 แต่ยอดรวม ฿5,514.02 = 5,900/1.07); ห้ามคำนวณเอง (ไม่หาร 1.07, ไม่ `reduce` ราคา line); (b) `cart-totals` ของ `/cart` และ checkout: แถวที่แสดง
    (ยอดก่อนส่วนลด, ส่วนลด, ค่าจัดส่ง, ภาษี) ต้องรวมได้ `total` (±0.01) — ใช้ field ฐานภาษีเดียวกัน (`item_subtotal − discount_subtotal + shipping_subtotal + tax_total = total` — ไม่ใช้ `subtotal`
    ของ cart เพราะใน Medusa v2 รวม `shipping_subtotal` แล้ว จะนับค่าส่งซ้ำกับแถวค่าจัดส่ง) ถ้าปัจจุบันไม่รวมกันได้ให้แก้ใน task เดียวกัน
    — **(แก้รอบ 28, Q-C7 = ก owner 2026-11-10) ฐานของแถวเปลี่ยนจาก "ก่อนภาษี" เป็น "รวม VAT ทั้งชุด" ตามกฎข้อ 115 (CORE-57); หลักการ "แถวที่บวก/ลบรวมได้ `total`" คงเดิม
    แต่แถวภาษีกลายเป็นข้อมูลไม่บวกซ้ำ — จนกว่า CORE-57 merge โค้ดยังเป็นตามถ้อยคำเดิมของข้อนี้** (ปิดรอบ 29: CORE-57 ☑ #352 — ใช้ฐานตามกฎข้อ 115 แล้ว);
    (c) dropdown ที่เปิดเองหลังจำนวนชิ้นเปลี่ยน (เช่นกดเพิ่มบน PDP) ต้องปิดเองภายใน 5 วินาที**แม้ mouse ค้างอยู่ใต้ panel ตั้งแต่ตอนเปิด** (panel เปิดทับปุ่มที่ลูกค้าเพิ่งกด — review #199:
    ค้างเปิดทับคอลัมน์ขวาของ PDP จน e2e ต้อง `dispatchEvent`) — การชี้ที่ `nav-cart-link` ยังเปิดค้างได้ตามเดิมของ starter (Q-C1 (2) = (ก), owner 2026-11-03); (d) (review #199 CORE-25)
    unit ของ PDP มีกรณีเปลี่ยน `product.id` (render สินค้าใหม่พร้อม `v_id` ของสินค้าใหม่) → option เป็นของ variant ตาม `v_id` ใหม่ ไม่ค้างค่าของสินค้าเดิม; (e) (review #202) comment
    ใน `apps/storefront/e2e/thai-ui-pages.spec.ts` ราวบรรทัด 11 ที่ยังอ้างชื่อ category "Shirts" แก้ตามชื่อไทยของกฎข้อ 80
82. (CORE-9c — review #200 CORE-9b) `integration-tests/http/search-option-deleted.spec.ts`: (a) รอผลของ ingestion ด้วยการ poll ค่าที่ test ต้องการ (เช่นผลของ `POST /store/search`)
    พร้อม timeout ชัดเจน แทน `sleep(3000)` คงที่; (b) ตรวจ log ผ่าน `logger` ที่ export สาธารณะจาก `@medusajs/framework/logger` ไม่ spy `logger_` ที่เป็น property private ของ event bus
    (แก้ระหว่าง CORE-9c 2026-11-03 ตามที่ session หลักอนุมัติ: ถ้อยคำเดิมให้ใช้ logger จาก container (`ContainerRegistrationKeys.LOGGER`) แต่ใน
    `medusaIntegrationTestRunner` ของ 2.22.1 เป็นคนละ instance — `medusa-test-runner.js:89-91` ตั้ง `LOGGER` = `logger` ของ framework แล้ว `appLoader.load()`
    สร้าง module ก่อน (event bus เก็บ logger ไว้ใน constructor, `medusa-module.js:285-292`) จากนั้น `loaders/index.js:97-100` จึงตั้ง `LOGGER = configDir.logger`
    (JSON logger ของ `medusa-config.ts`) ทับ — probe: `eventBus.logger_ === logger` เป็น true, `=== container.resolve(LOGGER)` เป็น false spy ที่ container จึงจับ log
    ของ event bus ไม่ได้ เป็นพฤติกรรมเฉพาะ test runner: ใน production (`medusa start`/worker) `initializeContainer` ตั้ง `LOGGER = configDir.logger ?? logger` ก่อน load
    module event bus จึงใช้ JSON logger ของ `medusa-config.ts` ตามปกติ) —
    ก่อน assert "ไม่มีบรรทัด error" ต้องยืนยันว่า spy จับ log ได้จริง (positive control: log ที่รู้ว่าเกิดในช่วงเดียวกัน หรือ assert ว่า spy ถูกเรียก ≥ 1 ครั้ง)

### Acceptance criteria (follow-up รอบ 13)
- AC-117 (CORE-26, กฎข้อ 81) e2e: Given แคมเปญ flash −20% ของสินค้า X ราคา ฿2,950 และ cart ของลูกค้ามี X qty 2 When ชี้ `nav-cart-link` Then `cart-subtotal` ใน `nav-cart-dropdown`
  มี `data-value` เท่ากับ `item_total` ของ `GET /store/carts/:id` (เทียบตัวเลข) = ผลรวมราคา line ที่แสดง (±0.01) และป้ายเป็น "ยอดรวมสินค้า (รวม VAT)" ไม่มีคำ "ไม่รวมภาษี" (Q-C1 (1) = (ก)); ที่ `/th/cart` แถวของ
  `cart-totals` (ยอดก่อนส่วนลด − ส่วนลด + ค่าจัดส่ง + ภาษี — ตาม field ที่แสดง; หมายเหตุรอบ 28: เมื่อ CORE-57 merge แถวภาษีเป็นข้อมูลไม่บวก — สูตรตามกฎข้อ 115b/AC-156) = ยอดรวม ±0.01; static (Vitest อ่าน source): `cart-dropdown/index.tsx` ไม่มี `1.07` และไม่มี `.reduce(` ที่อ่าน `unit_price`/`total`/`subtotal` (regex
  `/\.reduce\([\s\S]*?\b(unit_price|total|subtotal)\b/` กับ source ที่ตัด `countItems` ออกแล้ว — `countItems` ที่ `reduce` รวม `quantity` ได้รับยกเว้น;
  review #206: regex เดิม `reduce\([^)]*…` หยุดที่ `)` ของ arrow function จึงจับโค้ดจริงไม่ได้);
  e2e (desktop 1280px): กด `add-product-button` บน PDP โดยไม่ขยับ mouse → `nav-cart-dropdown` ปรากฏแล้วหายภายใน 6 วินาที และกด `add-product-button` ซ้ำได้ด้วย `click()` ปกติ (ไม่ใช้
  `dispatchEvent` — grep e2e ของ CORE-25/CORE-19a: ไม่มี `dispatchEvent("click")` กับปุ่มนี้); ชี้ `nav-cart-link` → dropdown ยังเปิดค้างตามเดิม; unit (Vitest + jsdom) ของ PDP: rerender ด้วย
  `product` ใหม่ + `v_id` ของ variant ในสินค้าใหม่ → option ที่เลือกตรง variant นั้น; grep: `thai-ui-pages.spec.ts` ไม่มี `Shirts` (e2e + unit Vitest)
- AC-118 (CORE-9c, กฎข้อ 82) grep `search-option-deleted.spec.ts`: ไม่มี `sleep(`/`setTimeout(` ที่รอเวลาคงที่ และไม่มี `logger_`; มีการ poll ที่มี timeout; spy ของ logger ถูกเรียก ≥ 1 ครั้งในช่วง test
  (positive control) และไม่มีบรรทัด warn/error ที่มี `Cannot read properties of undefined`; suite ผ่าน 3 run ติดใน CI (run id ใน PR); AC-108 ยังผ่าน (integration http)

### แผนการทดสอบ (follow-up รอบ 13)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-117 (static + PDP rerender) |
| integration (http) | AC-118 |
| e2e | AC-117 |

### Tasks (follow-up รอบ 13)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-26 | (storefront เล็ก, **qa #199 — ยอดรวมใน dropdown ไม่ตรงราคาหลังส่วนลด**, review #199/#202) ยอดรวมของ `nav-cart-dropdown` จาก field ของ Medusa ที่สอดคล้องกับส่วนลด, แถว `cart-totals` รวมได้ยอดสุทธิ, dropdown ที่เปิดเองปิดเองแม้ mouse อยู่ใต้ panel, unit PDP เปลี่ยน `product.id`, comment "Shirts" (กฎข้อ 81) — ไฟล์: `modules/layout/components/cart-dropdown/index.tsx`, `modules/common/components/cart-totals` (ถ้าแถวไม่รวมกัน), `src/core-25-pdp-option-reset.test.ts` (+ `product-actions/index.tsx` ถ้า test ล้ม), `e2e/thai-ui-pages.spec.ts`, e2e ใหม่ของ CORE-26 — ☑ #209 | AC-117 | **CORE-25 (#199) merge** (test/e2e ของ PDP + ชน `product-actions`), CORE-10c (#202) เป็น dependency อ่อน — **ไม่บล็อก** (เริ่มหลัง #199 ได้; ส่วน (e) comment "Shirts" ใช้ชื่อ category ไทยของ #202 — ถ้า #202 ยังไม่ merge ตอนเปิด PR ให้ rebase แล้วทำ (e) ก่อน merge หรือข้าม (e) ไป PR ถัดไปที่แตะไฟล์นั้น); ∥ FS-19 (spec 03 — ชน `product-actions/index.tsx` ได้ ตัวที่ merge ทีหลัง rebase); ชน `cart-totals` กับ EV-7d (spec 02) ตัวที่ merge ทีหลัง rebase — **ควรทำก่อน** (ลูกค้าเห็นราคาสับสน) |
| CORE-9c | (backend test-only เล็ก, review #200) `search-option-deleted.spec.ts` poll + timeout แทน `sleep`, spy `logger` ของ `@medusajs/framework/logger` (ไม่ใช่ `logger_`) + positive control (กฎข้อ 82) — ไฟล์: `integration-tests/http/search-option-deleted.spec.ts` — ☑ #218 | AC-118 | **CORE-9b (#200) merge** |
CORE-26 ∥ CORE-9c ∥ FS-19 (spec 03) หลัง PR ที่ระบุ merge; CORE-4i ← PAY-3b2 (#203)

### Open questions (รอบ 13 — ปิดแล้ว)
- ~~Q-C1~~ ตัดสินแล้ว (owner 2026-11-03): **(1) = (ก)** `item_total` ป้าย "ยอดรวมสินค้า (รวม VAT)", **(2) = (ก)** คงเปิดเองแต่ปิดเองใน 5 วินาทีแม้ mouse อยู่ใต้ panel → กฎข้อ 81, AC-117, CORE-26;
  คำถามเดิม (CORE-26, qa/review #199) dropdown ของตะกร้า: (1) ยอดรวมที่แสดง — (ก) **[แนะนำ]** `item_total` ป้าย "ยอดรวมสินค้า (รวม VAT)": ตรงกับราคาต่อ line ที่ลูกค้าเห็น (หลังส่วนลด รวม VAT
  เพราะราคาร้านรวม VAT) ไม่รวมค่าส่งที่ยังไม่ได้เลือก; (ข) `total` — รวมค่าส่ง/ภาษีทั้งหมด แต่ก่อนเลือกวิธีส่งไม่ตรงกับยอดที่จะจ่าย อาจสับสนอีกแบบ; (ค) คง `subtotal` (ก่อนส่วนลด ไม่รวมภาษี)
  แล้วเพิ่มแถวส่วนลด/ภาษี — ครบแต่ dropdown ยาวขึ้นและยังขัดกับราคา line ที่รวม VAT; (2) dropdown เปิดเองหลังกดเพิ่ม — (ก) **[แนะนำ]** คงการเปิดเอง (feedback ว่าเพิ่มแล้ว) แต่ปิดเองใน 5 วินาที
  แม้ mouse อยู่ใต้ panel (กฎข้อ 81c); (ข) ไม่เปิดเองบน PDP (ใช้ toast/ข้อความใต้ปุ่มแทน — ต้องมีข้อความใหม่); (ค) คงตามเดิมของ starter (ปัญหาค้างทับปุ่มยังอยู่)
- ~~Q-C2~~ ตัดสินแล้ว (owner 2026-11-03): **(ก)** helper กลาง — ผู้เรียกใน UI ได้ `{ ok: true } | { error }` รูปแบบเดียว (`createPaymentSession` คงเป็นตัวส่ง request ระดับล่าง) → กฎข้อ 72, AC-110, CORE-4i;
  คำถามเดิม (CORE-4i, ค้างจากรอบ 12 — ชน PAY-3b2 #203) action สร้าง payment session มีสองรูปแบบผล: `createPaymentSession` (`lib/data/payment.ts`, ใช้ fetch ตรง) คืน `{ status, code }`
  ให้หน้า pay แยกกฎข้อ 9 d/d2/401 ของ spec 06 ส่วน `initiatePaymentSession` (`lib/data/cart.ts`) คืน `{ error }` ตามกฎข้อ 72 — (ก) **[แนะนำ]** คง `createPaymentSession` เป็นตัวส่ง request
  ระดับล่าง (ต้องใช้ status/code จาก fetch ตรงเพราะ `FetchError` ไม่เก็บ code) แต่ผู้เรียกใน UI ทั้งหน้า pay และ checkout ได้ผลผ่าน helper กลางของกฎข้อ 72 รูปแบบเดียว `{ ok: true } | { error }`
  (`401` → `"unauthorized"`, 409 `PAYMENT_ALREADY_COMPLETED` → code นั้น, non-2xx อื่น/network → `"failed"`) — การแยกทางของกฎข้อ 9 d/d2/401 ทำได้ครบจากค่านี้ และ UI มีรูปแบบผลเดียวทั้งเว็บ;
  (ข) คงสองรูปแบบ + บันทึกเหตุผลใน JSDoc — แก้น้อยสุด แต่ผู้เรียกต้องจำสองแบบ (ขัดเจตนา "helper เดียว" ของกฎข้อ 72); (ค) ทุก action คืน `{ status, code }` — ต้องแก้ผู้เรียกของกฎข้อ 68/72
  ทั้งหมดที่ทำไปแล้ว; ไม่กระทบ EV-7d (spec 02 กฎข้อ 28 — redirect ผ่าน `safeCountryCode`; EV-7d ยังรอ CORE-4i ตามเดิม)

## Follow-up รอบ 14 (2026-11-03 — owner สั่ง: กันกดเพิ่มตะกร้าซ้ำบน storefront)
ที่มา: qa #211 (FS-19) — `el.click()` สองครั้งใน tick เดียวที่ `add-product-button` หรือ `mobile-cart-button` → line ได้ quantity 2 (ปัญหาเดิมของ starter ไม่ใช่ regression;
qa #209 ใช้ dblclick ของ Playwright ได้ +1 เพราะมีจังหวะให้ React render ระหว่างคลิก) ต้นเหตุ: ปุ่ม disable ด้วย state `isAdding` ซึ่งยังไม่ render ตอนคลิกที่สองใน tick เดียว;
review #211: `mobile-cart-button` ไม่ disable ด้วย `!isValidVariant`/`optionsDisabled`/`isAdding` ครบแบบปุ่มหลัก
ค้นแล้ว (`apps/storefront/src`): จุดเดียวใน UI ที่เรียก `addToCart` คือ `handleAddToCart` ของ `product-actions/index.tsx` (ทั้งสองปุ่มเรียก handler นี้) — `lib/data/customer.ts` เรียกฝั่ง server
หลัง login (pending add ครั้งเดียว ไม่ใช่ปุ่ม) จึง**ไม่สร้าง hook ใหม่** (CLAUDE.md ข้อ 3 — ผู้ใช้ที่เดียว); hook ที่มีอยู่ `lib/hooks/use-submit-once.tsx` (login/register, กฎข้อ 69c)
ไม่ใช้ เพราะผูกกับ `FormEvent` ของ `<form>` และปลด guard ผ่าน `useEffect` ตาม `isPending` ของ form action ขณะที่ `mobile-cart-button` เป็น `onClick` นอก form และ `handleAddToCart` เรียก `addToCart` ตรง
Out of scope: backend / Store API (เพิ่มสินค้าเดิมซ้ำโดยตั้งใจยังต้องรวม quantity ตามเดิม), ปุ่มอื่นของ storefront ที่ไม่ใช่เพิ่มตะกร้า

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| เพิ่ม line ลง cart | `POST /store/carts/:id/line-items` (variant เดิมรวม quantity) ผ่าน `addToCart` ของ Medusa Next.js Starter (`lib/data/cart.ts`) | ใช้ตามเดิม — ไม่แตะ |
| ปุ่ม/สถานะ loading | `Button` ของ `@medusajs/ui` (`isLoading`, `disabled`) + state `isAdding` ของ `ProductActions` ใน starter | ขยาย — เพิ่ม guard แบบ synchronous (`useRef`) ใน `handleAddToCart` เพราะ state ไม่ทันในคลิกที่สองของ tick เดียว |
| กันยิงซ้ำฝั่ง server | Store API ไม่มี idempotency key ของ line item | ไม่ทำ — owner กำหนดไม่แตะ backend; กันที่ client พอสำหรับการกดซ้อนของคนเดียว |

### Data model / Workflows / API routes
none

### Business rules
83. (CORE-27 — qa/review #211) ปุ่มเพิ่มลงตะกร้าทั้งสองจุดของ PDP ต้องกันการยิงซ้อน**แบบ synchronous** (ฟอร์ม login/register อยู่ใต้กฎข้อ 69c + `use-submit-once` ตามเดิม — กฎนี้ไม่ซ้อน/ไม่แก้กฎนั้น) — (a) `handleAddToCart`
    ใน `product-actions/index.tsx` ใช้ `useRef` in-flight: ถ้ามี request ค้างอยู่ให้ return ทันที ตั้งค่าก่อน `await` แรก และปลดใน `finally` (ทั้งสำเร็จและ error) — `isAdding` ยังใช้แสดงผล/disable
    ได้ แต่ห้ามเป็นตัวกันเพียงอย่างเดียว; (b) หลัง request แรกจบ กดเพิ่มอีกครั้งต้องได้ (quantity สะสมตาม Medusa); (c) `mobile-cart-button` disable ด้วยเงื่อนไขเดียวกับ `add-product-button`
    (`!inStock`, `!variant`, `!isValidVariant`, `optionsDisabled`, `isAdding`, `qtyExceeded`, และ prop `flashLoading` ที่ FS-19 #211 เพิ่มตามกฎข้อ 24a ของ spec 03) — ส่งค่าที่ขาดเป็น prop จาก `index.tsx`;
    (d) ไม่สร้าง hook/abstraction ใหม่จนกว่าจะมีจุดที่สองที่ต้องใช้จริง

### Acceptance criteria (follow-up รอบ 14)
- AC-119 (CORE-27, กฎข้อ 83) unit (Vitest + jsdom, `src/core-27-add-to-cart-guard.test.ts`): `addToCart` mock คืน promise ที่ยังไม่ resolve; Given PDP render แล้ว When เรียก `.click()`
  ที่ `add-product-button` สองครั้งภายใน `act()` เดียว (ไม่ให้ React render ระหว่างคลิก — test นี้ต้อง fail กับโค้ดก่อนแก้) Then `addToCart` ถูกเรียก 1 ครั้ง; เหมือนกันกับ `mobile-cart-button`
  (mock `useIntersection` คืน `false` — หลัง #211 แถบ mount เฉพาะ `inView === false`) และคลิกปุ่มหลัก + ปุ่มมือถือสลับกันใน `act()` เดียว → 1 ครั้ง; resolve request แรกแล้วคลิกอีกครั้ง → เรียกครั้งที่ 2; mock reject → ปลด guard แล้วคลิกอีกครั้งได้;
  render ด้วย variant ที่ไม่ valid / `disabled` → `mobile-cart-button` มี attribute `disabled`; ทุกกรณีคลิกต้อง mock `useFlashOffer` คืน `loading: false` และ assert ว่าปุ่ม**ไม่ disabled ก่อนคลิก**
  (ไม่งั้นปุ่ม disabled ตั้งแต่ต้น test ผ่านโดยไม่ได้ทดสอบ guard);
  e2e (`e2e/core-27-add-to-cart-guard.spec.ts`, customer login, desktop 1280px และ 375×812 สำหรับ `mobile-cart-button`): เริ่มนับ request ของ server action เพิ่มตะกร้า (POST ที่มี header
  `next-action` จาก `page.on("request")`) **ก่อน** `page.evaluate` ที่เรียก `el.click()` สองครั้งติดกัน → รอ network idle + ช่วงคงที่ที่กำหนดในไฟล์ (เช่น 1 วินาที) → จำนวน request = **1 พอดี**
  (กัน false-pass: โค้ดเดิมยิงสอง action พร้อมกัน ตัวแรกจบแล้วอ่าน cart ได้ 1 ขณะตัวที่สองยังค้าง) แล้ว quantity ของ line ใน `GET /store/carts/:id` = 1; จากนั้น `click()` ปกติแล้วรอ → จำนวน request = 2
  และ quantity = 2; ผ่าน `--repeat-each=5` (ผลใน evidence) และต้อง fail กับโค้ดก่อนแก้ (แนบผลรันก่อนแก้ใน PR)

### แผนการทดสอบ (follow-up รอบ 14)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-119 (คลิกซ้อน, หลัง resolve/reject, disabled ของปุ่มมือถือ) |
| e2e | AC-119 (desktop + 375px) |

### Tasks (follow-up รอบ 14)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-27 | (storefront เล็ก, qa/review #211) guard `useRef` in-flight ใน `handleAddToCart` + `mobile-cart-button` disable ครบแบบปุ่มหลัก (กฎข้อ 83) — ไฟล์: `modules/products/components/product-actions/index.tsx`, `modules/products/components/product-actions/mobile-actions.tsx`, `src/core-27-add-to-cart-guard.test.ts` ใหม่, `e2e/core-27-add-to-cart-guard.spec.ts` ใหม่ | AC-119 | **FS-19 (#211) merge** (แตะ `index.tsx` + `mobile-actions.tsx` และเพิ่ม `flash.loading` ใน prop เดียวกัน); CORE-26 (#209) — ชน e2e/unit ของ PDP (core-25) ตัวที่ merge ทีหลัง rebase (ไม่บล็อกถ้า #211 merge แล้ว) |
(รอบ 14 สถานะ) CORE-27 ☐ (← FS-19 #211); ไม่มีคำถามค้าง

### Open questions (รอบ 14)
none

## Follow-up รอบ 14b (2026-11-03 — owner อนุมัติ: cookie cart ใน server action, qa #222 D-1)
ที่มา: qa #222 (CORE-4i-a) D-1 + builder ยืนยันบน develop — ลูกค้า login อยู่หน้า `/cart` แล้ว JWT หาย/หมดอายุ แต่ cookie `_medusa_cart_id` ยังอยู่ → กดแก้จำนวน/ใส่โค้ด/ลบโค้ด/ลบสินค้า →
`clearStaleCartCookie` (`lib/util/stale-cart-cookie.ts`, middleware ของ CORE-14a) ล้าง cookie ใน request ของ server action ด้วย → Next render `/cart` ใหม่ใน response เดียวกันโดยไม่มี cart id →
เห็นตะกร้าว่างทับผล `{ error: "unauthorized" }` และไม่ขึ้น `SIGN_IN_AGAIN_MESSAGE` (cart ใน backend ยังอยู่ครบ) — AC-43 ครอบเฉพาะตอน**เปิดหน้า** ส่วนกฎข้อ 68/72 + AC-104/AC-110 ต้องบอกให้เข้าสู่ระบบใหม่
สองข้อนี้ไม่ขัดกันถ้า middleware ไม่ล้าง cookie ใน request ของ server action
Out of scope: backend, การ refresh token อัตโนมัติ, การย้าย cart หลัง login ใหม่ (CORE-14c เดิม)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ปฏิเสธการแก้ cart เมื่อไม่มี token | ownership ของ CORE-6/CORE-12 → Store API ตอบ 401 | ใช้ตามเดิม |
| แยก request ของ server action | Next.js ส่ง header `next-action` ในทุก POST ของ server action | ใช้ตามเดิม — เงื่อนไขเพิ่มใน `clearStaleCartCookie` |
| ล้าง cookie cart ค้าง | middleware ของ starter + `clearStaleCartCookie` (CORE-14a) | ขยาย — ข้ามเฉพาะ request ของ server action |

### Data model / Workflows / API routes
none

### Business rules
84. (CORE-14g — qa #222 D-1, owner 2026-11-03) `clearStaleCartCookie` **ไม่ล้าง** `_medusa_cart_id` เมื่อ request มี header `next-action` (server action) — ให้ action ทำงานกับ cart id เดิม
    ได้รับ 401 จาก backend แล้วคืน `{ error: "unauthorized" }` ตามกฎข้อ 68/72 และหน้าแสดง `SIGN_IN_AGAIN_MESSAGE` โดยแถวสินค้ายังอยู่; request อื่น (GET หน้า/RSC navigation) ยังล้างตาม AC-43
    เหมือนเดิม; ความปลอดภัยไม่ลด เพราะ action ตรวจ JWT ก่อนเรียก SDK และ backend ตอบ 401 สำหรับ cart ที่ไม่มี token (CORE-12) — ไม่แก้ middleware ส่วนอื่น ไม่เพิ่ม helper ใหม่

### Acceptance criteria (follow-up รอบ 14b)
- AC-120 (CORE-14g, กฎข้อ 84) unit (Vitest, `stale-cart-cookie.test.ts` เดิม): request ที่มี `_medusa_cart_id` ไม่มี `_medusa_jwt` และมี header `next-action` → response ไม่มี `Set-Cookie` ของ `_medusa_cart_id`;
  เหมือนกันแต่ไม่มี `next-action` (GET) → ล้าง (`maxAge: 0`) ตาม test เดิม; มี `_medusa_jwt` → ไม่ล้างทั้งสองแบบ (test เดิมยังผ่าน);
  e2e (`e2e/core-14g-action-stale-jwt.spec.ts`, customer login มี cart ที่มีสินค้า 1 line + โค้ดส่วนลด 1 ตัว): เปิด `/th/cart` แล้วลบ cookie `_medusa_jwt` ออกจาก context (คง `_medusa_cart_id`) โดยไม่ reload
  แล้วทำทีละอย่าง — (1) เปลี่ยนจำนวน (2) ลบโค้ดส่วนลด (3) ใส่โค้ด (4) ลบสินค้า — แต่ละครั้ง Then เห็นข้อความเท่ากับ `SIGN_IN_AGAIN_MESSAGE` (import constant ไม่ match ข้อความ hard-code) และแถวสินค้ายังอยู่
  (`data-testid` ของแถวใน cart), cookie `_medusa_cart_id` ยังเป็นค่าเดิม และ cart ใน backend (อ่านด้วย token เดิมผ่าน API) ไม่เปลี่ยน; จากนั้น reload `/th/cart` → cookie `_medusa_cart_id` ถูกล้าง
  และหน้าเป็นตามที่ AC-43 กำหนด; test ต้อง fail กับโค้ดก่อนแก้ (แนบผลรันก่อนแก้ใน PR)

### แผนการทดสอบ (follow-up รอบ 14b)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-120 (`next-action` → ไม่ล้าง, GET → ล้าง, มี JWT → ไม่ล้าง) |
| e2e | AC-120 (จำนวน / ลบโค้ด / ใส่โค้ด / ลบสินค้า + reload → AC-43) |

### Tasks (follow-up รอบ 14b)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-14g | (storefront เล็ก ~60–80 LOC, qa #222 D-1; owner เรียก "CORE-14d" แต่เลขนี้ใช้แล้ว ☑ #128) เงื่อนไข `!request.headers.has("next-action")` ใน `clearStaleCartCookie` (กฎข้อ 84) — ไฟล์: `lib/util/stale-cart-cookie.ts`, `lib/util/stale-cart-cookie.test.ts`, `e2e/core-14g-action-stale-jwt.spec.ts` ใหม่ | AC-120 | CORE-4i-a (#222) — ขนานได้ (คนละไฟล์) แต่ e2e ของ AC-120 พึ่งผล `unauthorized` ของ #222: ถ้า #222 ยังไม่ merge ให้ merge ก่อนเปิด PR; หลังทั้งสอง merge รัน AC-110 ข้อ 1 ซ้ำ |
(รอบ 14b สถานะ) CORE-14g ☐ เริ่มได้; ไม่มีคำถามค้าง

### Open questions (รอบ 14b)
none

## Follow-up รอบ 16 จาก review/qa (2026-11-04 — owner อนุมัติเปิด task)
ที่มา: qa CORE-4i (#222) O-2, qa GB-7a2 (#238) ข้อสังเกต 1 และ D1, qa GB-7c (#239) AC-48 (ไม่ login → `/th/account` แล้วไม่กลับหน้าเดิม), รอบ 14b (ตะกร้าหายหลัง login ใหม่ — เดิม out of scope),
review/qa 2026-11-04 (ปุ่มคัดลอกซ้ำกัน 2 ที่, comment ค้างใน e2e core-19c) — ตรวจโค้ดบน develop `abbbc92` แล้วยังเป็นจริงทุกข้อ:
`promotion-error` อยู่ใต้ `{isOpen && ...}` (`discount-code/index.tsx` ~95–118); `readReturnTo` รับเฉพาะ `/buy/` (`lib/util/login-return.ts`) และหน้ากลุ่ม/ปุ่มสร้างทีม `router.push("/<cc>/account")`
ไม่มี return URL; `VoucherCopyButton` เรียก `navigator.clipboard.writeText` เองซ้ำกับ `ShareLinkButton`; checkout/หน้ากลุ่มแสดงทุก option จาก `GET /store/shipping-options` (ไม่กรอง);
comment `core-19c-delete-button-error.spec.ts` ~180–181 ยังว่า middleware ล้าง cookie ก่อนถึง action (จะผิดเมื่อ CORE-14g #234 merge)
ย้ายไป spec 04 (GB-12 กฎข้อ 32c): ข้อความส่วนลด fixed "ต่อชิ้น" — อยู่ใน `groupDiscountValue` ของหน้ากลุ่ม/การ์ด group buy (qa GB-7a1 ข้อสังเกต 2) ไม่ใช่ checkout
Out of scope: กฎข้อ 84/AC-120 (CORE-14g ☑ #234 — ไม่แก้), refresh token อัตโนมัติ, merge cart สองใบ, กรอง/ห่อ `GET /store/shipping-options` ฝั่ง backend,
การตรวจ shipping profile ตอน join ฝั่ง backend (Q-C4 = ข → spec 04 GB-14 กฎข้อ 35 — ไม่อยู่ใน spec นี้), i18n

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| หา cart ล่าสุดของ customer หลัง login | **ไม่มี** — Store API 2.22.1 ไม่มี `GET /store/carts` (`api/store/carts/route.ts` export แค่ `POST`), อ่าน cart ได้ด้วย id ที่ storefront เก็บเท่านั้น; `metadata` ของ customer แก้ได้ผ่าน `POST /store/customers/me` | ขยาย — **ADR-019 (accepted owner 2026-11-04)** ทางเลือก B: จำ id ของตะกร้าหลักใน `customer.metadata` แล้วกู้ตอน login; ownership ของ CORE-12 ตรวจ cart ที่กู้ (กฎข้อ 86) |
| โอน cart ตอน login | `transferCart()` → `POST /store/carts/:id/customer` (+ กฎข้อ 40) | ใช้ตามเดิม — กู้เฉพาะเมื่อหลังขั้นนี้ไม่มี cookie cart |
| return URL หลัง login | `RETURN_TO_PARAM` + `readReturnTo` + `loginPathForReturn` ของ CORE-14 (รับเฉพาะ `/buy/<items>`) | ขยาย allow-list (กฎข้อ 87) |
| วิธีส่งที่ใช้ได้กับสินค้าใน cart | `GET /store/shipping-options?cart_id=` คืน `shipping_profile_id` ของ option แต่**ไม่กรอง**ตาม shipping profile ของสินค้า (`list-shipping-options-for-cart` 2.22.1 กรองแค่ fulfillment set/ที่อยู่); Medusa ตรวจ profile ตอน complete cart (`validate-shipping`) | ขยาย — กรองฝั่ง storefront (กฎข้อ 89); ไม่ห่อ route ของ Medusa; join ของ group buy ไม่ผ่าน complete cart → ตรวจที่ backend ใน spec 04 GB-14 (Q-C4 = ข) |
| ปุ่มคัดลอก | `Button` (`@modules/common/components/ui`) + `navigator.clipboard`; `ShareLinkButton` (spec 05) และ `VoucherCopyButton` (spec 02) ทำซ้ำกัน | custom — component คัดลอกกลางตัวเดียว (ผู้ใช้จริง 3 ที่ — CLAUDE.md ข้อห้าม 3) |

### Data model / Workflows / API routes
none — ADR-019 ทางเลือก B (accepted) ใช้ `POST /store/customers/me` และ `GET /store/carts/:id` ของ Medusa

### Business rules
85. (**r76b: ช่องใส่โค้ดอยู่ใน dialog — "ช่องปิด" = dialog ปิด; ส่วนแสดงผลตามกฎข้อ 217g**) (CORE-28 — qa #222 O-2) `promotion-error` ใน `modules/checkout/components/discount-code` render **นอก** `isOpen` — error ของการใส่/ลบโค้ด (รวม `SIGN_IN_AGAIN_MESSAGE`) เห็นทันทีไม่ว่าช่องใส่โค้ดเปิดหรือปิด
    และยังอยู่หลังกดปิดช่อง; การใส่/ลบครั้งถัดไปที่สำเร็จล้าง error (พฤติกรรมเดิม); comment ใน `e2e/core-19c-delete-button-error.spec.ts` (~180–181) แก้ให้ตรงกฎข้อ 84 (action ไม่ถูกล้าง cookie)
86. (CORE-29 — รอบ 14b, **ADR-019 accepted ทางเลือก B — owner 2026-11-04**) กู้ตะกร้าหลัง login ใหม่:
    (a) ทุกจุดที่ตั้ง cookie `_medusa_cart_id` เป็น cart ใหม่ (`getOrSetCart` ใน `lib/data/cart.ts`, `activateCart` ใน `lib/util/server-cart.ts`, `app/api/payment-return/route.ts`) บันทึก
      `metadata.active_cart_id = <cart id>` ของ customer ผ่าน `sdk.store.customer.update` จาก helper เดียวใน `lib/data/` — เขียนไม่สำเร็จ → log แล้วไปต่อ (การสร้าง cart ไม่ล้ม);
      cart ของ group buy ไม่ถูกตั้งเป็น cookie (spec 04 กฎข้อ 14c) จึงไม่ถูกบันทึก
    (b) `completeLogin` หลัง `transferCart()`: ถ้า**ไม่มี** cookie `_medusa_cart_id` (ไม่มีมาแต่แรก หรือถูกทิ้งเพราะ 404 ตามกฎข้อ 40) → อ่าน `metadata.active_cart_id` → `GET /store/carts/:id` ด้วย token ใหม่
      → 200 และ `completed_at` null → `setCartId` + revalidate tag `carts`; ไม่มีค่า / 404 (ไม่ใช่ของตัวเอง — CORE-12) / complete แล้ว / error อื่น → ไม่ตั้ง cookie และ login สำเร็จตามเดิม
    (c) มี cookie cart อยู่แล้วหลัง `transferCart()` → ไม่แตะ (ไม่ทับ ไม่ merge)
    (d) ไม่แก้กฎข้อ 84 / AC-43 (GET ที่ไม่มี JWT ยังล้าง cookie ค้าง)
    (e) ส่งเฉพาะ key `active_cart_id` — `MedusaInternalService.update` ของ v2.22.1 (`packages/core/utils/src/modules-sdk/medusa-internal-service.ts`) merge `metadata` ด้วย
      `mergeMetadata(entity.metadata ?? {}, update.metadata)` อยู่แล้ว (ตรวจ source โดย review #240) key อื่นของ customer จึงไม่หาย — ไม่ต้องอ่าน-แล้ว-merge เองฝั่ง storefront; test ยืนยัน (AC-122)
87. (CORE-30 — qa #239 AC-48, #238 AC-47) ลูกค้าที่ยังไม่ login กด `group-join-button` (หน้ากลุ่ม) หรือ `group-create-team-button` (การ์ดหน้าแรก) → ไป `loginPathForReturn(<cc>, <path ของหน้านั้น>)`
    และหลัง login สำเร็จ redirect กลับ path นั้น: `readReturnTo` รับเพิ่มเฉพาะ `^/[a-z]{2}/g/[A-Za-z0-9_-]+$` (หน้ากลุ่ม) และ `^/[a-z]{2}$` (หน้าแรก) นอกเหนือจาก `/buy/<items>` เดิม —
    ค่าอื่น (URL เต็ม, `//`, `\`, `..`, path อื่น) → `null` แล้วทำตามเดิม (`/account`); ข้อ "มี query → `null`" ใช้กับ **path ใหม่สองแบบนี้เท่านั้น** (`/th/g/abc?x=1`, `/th?x=1` → `null`)
    — `/buy/<items>` เดิมยังรับ query ได้ตาม CORE-14 และคงพฤติกรรมเดิม (สร้าง cart แล้วไป checkout); หลังกลับ**ไม่** join/สร้างทีมให้อัตโนมัติ
    (ลูกค้ากดเอง — ไม่ยิง POST แทนลูกค้า); ฟอร์ม no-JS ใช้ hidden input เดิมของ `PendingAddToCartFields`
88. (CORE-31 — review 2026-11-04) ปุ่มคัดลอกของ storefront ใช้ component กลาง `modules/common/components/copy-button` — `navigator.clipboard.writeText` อยู่ไฟล์เดียวใต้ `src/modules`:
    props = ข้อความที่คัดลอก, label, ข้อความสถานะสำเร็จ, test id ของปุ่ม/สถานะ; กันกดซ้ำระหว่างทำงาน; ล้ม → สถานะ "คัดลอกไม่สำเร็จ" พร้อมข้อความให้คัดลอกเอง; `ShareLinkButton`
    ใช้ component นี้ในทางที่ไม่มี Web Share (แปลง URL relative เป็น absolute ก่อนส่งเหมือนเดิม); `VoucherCopyButton` ใช้ component นี้ (หรือถูกแทน) โดยคง `data-testid="voucher-copy-button"`
    และข้อความเดิม — e2e เดิมของ EV-7b, AF-8a/8b, GB-7a1 ไม่ต้องแก้ locator
89. (CORE-32 — qa #238 ข้อสังเกต 1, D1) option วิธีส่งที่แสดงที่ checkout (`modules/checkout/templates/checkout-form` → `shipping`) และหน้ากลุ่ม (`prepareGroupCart` ใน `lib/data/group-join.ts`)
    ผ่าน helper เดียว `lib/util/shipping-options.ts`: (a) ถ้า Store API คืน shipping profile ของสินค้าใน line (เช่น `items.product.shipping_profile.id` — builder ตรวจว่า 2.22.1 อนุญาต field ใด)
    แสดงเฉพาะ option ที่ `shipping_profile_id` อยู่ใน profile ของ line ที่ `requires_shipping = true`; (b) ถ้า Store API ไม่คืน profile ของสินค้า → cart ที่มี line `requires_shipping = true`
    ซ่อน option ที่ `type.code === "digital-delivery"` (ตัวระบุเดียวกับ spec 02 กฎข้อ 8 — ไม่ใช้ชื่อ) — ระบุใน PR ว่าใช้ทาง (a) หรือ (b); (c) cart ที่ทุก line `requires_shipping = false`
    ทำตาม EV-7c เดิม (ข้ามขั้น delivery — ไม่แตะ); (d) กรองแล้วไม่เหลือ option → ข้อความไม่มีวิธีส่งเดิมของแต่ละหน้า; CORE-32 แก้ storefront อย่างเดียว —
    ด่านฝั่ง backend ของ join (Q-C4 = ข) อยู่ที่ **spec 04 GB-14 กฎข้อ 35 / AC-54** (ทำขนานกันได้; checkout ปกติ Medusa ตรวจตอน complete อยู่แล้ว)
    **หมายเหตุ (รอบ 17, CORE-32 #243)**: builder ใช้ทาง **(b)** เพราะ Store API 2.22.1 ไม่คืน shipping profile ของสินค้าใน line → ตอนนี้กรองได้**เฉพาะ** option `type.code = "digital-delivery"`;
    ถ้าร้านเพิ่ม shipping profile อื่น (เช่น สินค้าชิ้นใหญ่/ของสด) ต้องทบทวนกฎนี้ — ทาง (a) ต้องมี route ของเราเองที่คืน profile ของ line (เขียน ADR ก่อน เพราะเป็นการห่อข้อมูลที่ Medusa ไม่เปิดใน Store API)
90. (CORE-28b — รอบ 16b, session หลัก 2026-11-04; test-only) comment ใน `e2e/core-14g-action-stale-jwt.spec.ts` (~125) ที่ว่า "promotion-error แสดงเฉพาะเมื่อเปิดช่องใส่โค้ด" ไม่จริงหลังกฎข้อ 85 (CORE-28 #241)
    → แก้ comment ให้บอกเหตุผลจริงของการเปิดช่อง (ขั้น (3) ต้องใช้ `discount-input`) โดยไม่เปลี่ยนขั้นตอน/assertion ของ test; แยกจาก CORE-28 เพราะ PR #241 เปิดแล้ว

### Acceptance criteria (follow-up รอบ 16)
- AC-121 (CORE-28, กฎข้อ 85) unit (Vitest + jsdom, `src/core-28-promotion-error.test.ts`): Given cart มีโค้ด 1 ตัว ช่องใส่โค้ด**ปิด** (ไม่กด `add-discount-button`) และ `applyPromotions` mock คืน
  `{ error: "unauthorized" }` When กด `remove-discount-button` Then `promotion-error` มีข้อความเท่ากับ `SIGN_IN_AGAIN_MESSAGE` (import constant) โดยไม่ต้องเปิดช่อง; Given เปิดช่องแล้วใส่โค้ดที่ใช้ไม่ได้
  (mock คืน `codes` ที่ไม่มีโค้ดนั้น) When กด `add-discount-button` เพื่อปิดช่อง Then `promotion-error` ยังมีข้อความ; ลบโค้ดสำเร็จ → `promotion-error` ว่าง; test ต้อง fail กับโค้ดก่อนแก้ (แนบผลใน PR);
  grep: `e2e/core-19c-delete-button-error.spec.ts` ไม่มีวลี "ก่อนถึง action"
- AC-122 (CORE-29, กฎข้อ 86; ADR-019 accepted owner 2026-11-04) e2e (`e2e/core-29-restore-cart.spec.ts`): Given customer A login และมี cart C (เพิ่มสินค้า 1 line ผ่าน PDP) When ลบ cookie `_medusa_jwt` แล้วเปิด `/th/cart`
  (cookie `_medusa_cart_id` ถูกล้างตาม AC-43) แล้ว login ใหม่ผ่านฟอร์ม Then cookie `_medusa_cart_id = C`, `/th/cart` มีแถวสินค้าเดิม (`data-testid` ของแถว) และ `nav-cart-link` มีจำนวนเดิม;
  Given C ถูก complete แล้ว (ผ่าน API ด้วย manual payment) When ลบ JWT แล้ว login ใหม่ Then ไม่มี cookie `_medusa_cart_id`; Given `metadata.active_cart_id` ของ A ถูกตั้ง (ผ่าน API) เป็น cart ของ B
  When A login Then login สำเร็จ ไม่มี cookie cart และ cart ของ B ยังมี `customer_id = B`; Given browser มี cookie cart D ของ A อยู่แล้วตอน login Then cookie ยังเป็น D;
  unit (Vitest, mock sdk): สร้าง cart ใหม่ผ่าน `getOrSetCart`/`activateCart`/payment-return → `customer.update` ถูกเรียกด้วย `{ metadata: { active_cart_id: <id> } }` 1 ครั้ง; `customer.update` reject →
  การสร้าง cart ยังสำเร็จ; `prepareGroupCart` ไม่เรียก `customer.update`; e2e/อ่าน API: key อื่นใน `metadata` ของ customer (ตั้งไว้ก่อน test) ยังอยู่หลังบันทึก (กฎข้อ 86e)
- AC-123 (CORE-30, กฎข้อ 87) unit (`lib/util/login-return.test.ts`): `readReturnTo` รับ `/th/g/abc_D-1`, `/th`, `/buy/<items>` (เคสเดิม); คืน `null` สำหรับ `https://evil.example/th`, `//evil.example`,
  `/th/g/../account`, `/th/g/a/b`, `/th/account`, `/th/g/abc?x=1`, `\evil`; e2e (`e2e/core-30-login-return.spec.ts`): Given ไม่ login When เปิด `/th/g/<pool token>` แล้วกด `group-join-button`
  Then URL เป็นหน้า login ที่มี `return_to=/th/g/<token>`; login ผ่านฟอร์ม → URL เป็น `/th/g/<token>` และไม่มี membership ใหม่ (อ่านผ่าน admin API); เหมือนกันสำหรับ `group-create-team-button` บน `/th` →
  กลับ `/th` และจำนวนทีมของแคมเปญไม่เพิ่ม; แก้ `return_to` เป็น `https://evil.example` แล้ว login → URL เป็น `/th/account`; AC-41 (`/buy`) ยังผ่าน
- AC-124 (CORE-31, กฎข้อ 88) grep: `navigator.clipboard.writeText` อยู่ในไฟล์เดียวใต้ `apps/storefront/src/modules` (`common/components/copy-button`); unit (Vitest + jsdom): คลิกสองครั้งใน `act()` เดียว →
  `writeText` ถูกเรียก 1 ครั้ง; resolve → สถานะตาม prop; reject → ข้อความล้มที่มีข้อความให้คัดลอกเอง; `ShareLinkButton` (ไม่มี `navigator.share`) คัดลอก URL แบบ absolute;
  e2e เดิมผ่านโดยไม่แก้ locator: EV-7b (`voucher-copy-button`), AF-8a/8b (Profile/Products), GB-7a1 (`group-share-copy`, `group-share-copy-status`)
- AC-125 (CORE-32, กฎข้อ 89) unit (`lib/util/shipping-options.test.ts`): Standard (profile Default) + Digital delivery (profile Digital, `type.code = "digital-delivery"`) กับ cart ที่มี line `requires_shipping = true`
  ของสินค้า profile Default → เหลือ Standard; ไม่มี option ที่ตรง → `[]`; e2e: Given cart ของ A มี t-shirt (seed) When เปิดขั้น delivery ของ `/th/checkout` Then ไม่มี option ที่ id = Digital delivery
  (id จาก `GET /store/shipping-options?cart_id=` ด้วย `type.code` — ไม่ match ข้อความ) และมี Standard; หน้ากลุ่ม: หลังกด `group-shipping-load` `group-shipping-option` ไม่มี `<option value=<id ของ Digital delivery>>`;
  spec 02 AC-37 (cart voucher ล้วน) และ spec 04 AC-28 ยังผ่าน
- AC-126 (CORE-28b, กฎข้อ 90) grep: `apps/storefront/e2e/core-14g-action-stale-jwt.spec.ts` ไม่มีวลี "แสดงเฉพาะเมื่อเปิดช่อง"; `git diff` ของไฟล์นั้นเปลี่ยนเฉพาะบรรทัด comment
  (ไม่มีบรรทัดโค้ดที่เพิ่ม/ลบนอกจาก `//`); e2e core-14g ยังผ่าน (CI)

### แผนการทดสอบ (follow-up รอบ 16)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-121, AC-122 (helper บันทึก/กู้ — mock sdk), AC-123 (allow-list), AC-124, AC-125 |
| e2e | AC-122, AC-123, AC-124 (regression ของ e2e เดิม), AC-125, AC-126 (regression core-14g) |
| grep | AC-126 |

### Tasks (follow-up รอบ 16)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-28 | (storefront เล็ก ~60 LOC, qa #222 O-2) `promotion-error` นอก `isOpen` + แก้ comment ค้างใน e2e core-19c (กฎข้อ 85) — ไฟล์: `modules/checkout/components/discount-code/index.tsx`, `src/core-28-promotion-error.test.ts` ใหม่, `e2e/core-19c-delete-button-error.spec.ts` (comment) — ☑ #241 | AC-121 | CORE-14g ☑ (#234 merge แล้ว 2026-11-04 — e2e ของ AC-120 ลบ/ใส่โค้ดตอน JWT หาย + comment อ้างพฤติกรรมของ #234) — **เริ่มได้** |
| CORE-29 | (storefront ~180 LOC, รอบ 14b) บันทึก `metadata.active_cart_id` เมื่อตั้ง cookie cart ใหม่ + กู้ตอน login เมื่อไม่มี cookie cart (กฎข้อ 86) — ไฟล์: helper ใหม่ใน `lib/data/` (+ unit), `lib/data/cart.ts`, `lib/util/server-cart.ts`, `app/api/payment-return/route.ts`, `lib/data/customer.ts` (`completeLogin`), `e2e/core-29-restore-cart.spec.ts` ใหม่ — ☑ #263 (train #268) | AC-122 | CORE-14g ☑ (#234 — พฤติกรรม cookie เมื่อ JWT หาย), **CORE-30** (ชน `lib/data/customer.ts` — ทำทีละตัว CORE-30 ก่อน) |
| CORE-30 | (storefront เล็ก ~150 LOC, qa #239/#238) return URL ของหน้ากลุ่ม/หน้าแรกหลัง login (กฎข้อ 87) — ไฟล์: `lib/util/login-return.ts` (+ test), `lib/data/customer.ts` (`continueAfterAuth`), `modules/group-buy/components/group-page/group-join.tsx`, `modules/home/components/campaigns/create-team-button.tsx`, `e2e/core-30-login-return.spec.ts` ใหม่ — ☑ #258 | AC-123 | none — **เริ่มได้** (GB-7a2 ☑ #238, GB-7c ☑ #239); ชน `group-join.tsx` กับ GB-12 (spec 04) ตัวที่ merge ทีหลัง rebase |
| CORE-31 | (storefront เล็ก ~120 LOC, review 2026-11-04) component คัดลอกกลาง ใช้โดย `ShareLinkButton` และ `VoucherCopyButton` (กฎข้อ 88) — ไฟล์: `modules/common/components/copy-button/index.tsx` ใหม่ (+ unit), `modules/common/components/share-link-button/index.tsx`, `modules/evoucher/components/voucher-copy-button/index.tsx` — ☑ #254 | AC-124 | none — **เริ่มได้** (∥ ทุกตัว) |
| CORE-32 | (storefront ~150 LOC, qa #238) กรอง option วิธีส่งตาม shipping profile ที่ checkout และหน้ากลุ่ม (กฎข้อ 89) — ไฟล์: `lib/util/shipping-options.ts` ใหม่ (+ unit), `modules/checkout/templates/checkout-form/index.tsx` (หรือ `components/shipping`), `lib/data/group-join.ts`, `lib/data/cart.ts` (field ของ line ถ้าใช้ทาง (a)), e2e — ☑ #243 (ทาง (b)) | AC-125 | none — **เริ่มได้** (∥; `lib/data/group-join.ts` ไม่มี task อื่นแตะ; ∥ GB-14 ของ spec 04 — ไม่มีไฟล์ชน: GB-14 แตะ `lib/util/group-join-error.ts` ไม่แตะ `group-join.ts`/`shipping-options.ts`) |
| CORE-28b | (test-only เล็ก ~2 LOC, รอบ 16b) แก้ comment ค้างใน e2e core-14g หลังกฎข้อ 85 (กฎข้อ 90) — ไฟล์: `e2e/core-14g-action-stale-jwt.spec.ts` — ☑ #251 | AC-126 | **CORE-28 (#241) merge** (∥ ทุกตัว; ไฟล์นี้ไม่มี task อื่นแตะ) |
(รอบ 16 สถานะ) CORE-30 ∥ CORE-31 ∥ CORE-32 เริ่มได้; CORE-28 ← #234; CORE-29 ← ADR-019 + #234 + CORE-30; ไม่บล็อก release ใด แต่ CORE-30/CORE-32 ควรมีก่อน release v0.5.0 (flow ของ group buy)
(รอบ 16b สถานะ 2026-11-04) #234 ☑ และ ADR-019 accepted → CORE-28 เริ่มได้ (◐ รอบ 17), CORE-32 ◐ รอบ 17; CORE-29 ← CORE-30 เท่านั้น; CORE-30 ∥ CORE-31 เริ่มได้
(รอบ 17 สถานะ 2026-11-04) CORE-28 ◐ #241, CORE-32 ◐ #243 → follow-up CORE-33 (← #243), CORE-34 (← #241) ในหัวข้อ "Follow-up รอบ 17"

### Open questions (รอบ 16)
- ~~**Q-C3**~~ **ตัดสินแล้ว (owner 2026-11-04) = (B)** → ADR-019 accepted: จำ id ตะกร้าหลักใน `customer.metadata` ด้วย API ของ Medusa ไม่มี backend ใหม่ (กฎข้อ 86, CORE-29) —
  คำถามเดิม: (A) route ใหม่ `GET /store/customers/me/carts/latest` + marker ของ cart กลุ่ม; (B) **[แนะนำ]** `customer.metadata`; (C) ไม่กู้
- ~~**Q-C4**~~ **ตัดสินแล้ว (owner 2026-11-04) = (ข)** → ตรวจฝั่ง backend ตอน join ใน `validateJoinStep` ว่า shipping method ของ cart ครอบ shipping profile ของทุก line ที่ `requires_shipping = true`
  ไม่ครอบ → 400 code `GB_SHIPPING_PROFILE_NOT_COVERED` — **spec 04 GB-14 (กฎข้อ 35, AC-54)**; CORE-32 ยังเป็น storefront อย่างเดียว — คำถามเดิม: (ก) ไม่ใน v1 (storefront กรองอย่างเดียว);
  (ข) ตรวจใน `validateJoinStep` → 400 code ใหม่

## Follow-up รอบ 17 จาก review/qa (2026-11-04 — owner อนุมัติเปิด task)
ที่มา: qa CORE-32 (#243) O-1, O-2; qa CORE-28 (#241) O-3; review/qa test hygiene ของ #243 — ตรวจโค้ดบน develop `e45b046`:
`removePromotionCode` ใน `modules/checkout/components/discount-code/index.tsx` (~43–53) ไม่เรียก `setErrorMessage("")` ก่อนส่ง ต่างจาก `addPromotionCode` (~56) — ยังจริง;
ปุ่ม `submit-delivery-option-button` ใน `modules/checkout/components/shipping/index.tsx` (~385) disabled ด้วย `!cart.shipping_methods?.[0]` และค่าเริ่มของ radio มาจาก
`cart.shipping_methods?.at(-1)?.shipping_option_id` (~63–64) โดยไม่เทียบกับรายการที่แสดง — ยังจริง; การกรองและ `delivery-options-container` ที่ว่างอยู่ในโค้ดของ #243 (ยังไม่ merge — ยืนยันจากรายงาน qa)
Out of scope: แปลง error 400 ของ `completeCartWorkflow` (`validate-shipping`) เป็นข้อความไทยเมื่อลูกค้าข้ามขั้น delivery ด้วย URL `?step=payment` (ด่านจริงคือ backend ของ Medusa — ยอมรับใน v1),
ทาง (a) ของกฎข้อ 89 — **(รอบ 18)** กรณี cart ค้าง method ที่ถูกกรองออกแล้วเข้า `?step=payment`/`?step=review` ตรงๆ ถูกยกขึ้นเป็น CORE-35 (กฎข้อ 93) เพราะ
`deliveryStepDone` ยังนับ method ค้างเป็น "เสร็จ"; ข้อยอมรับเดิมเหลือเฉพาะ race ที่ cart เปลี่ยนระหว่างเปิดหน้า (backend ตอบ 400 ตามเดิม)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| วิธีส่งที่ cart เลือกไว้ | `cart.shipping_methods[].shipping_option_id` ของ Store API | ใช้ตามเดิม — storefront เทียบกับรายการที่กรองแล้วของกฎข้อ 89 (กฎข้อ 91) |
| ตรวจวิธีส่งตอน complete | `validateShippingStep` ใน `completeCartWorkflow` (400 เมื่อไม่ครอบ profile) | ใช้ตามเดิม — ไม่แก้ |
| แทนวิธีส่งเดิมของ cart | `POST /store/carts/:id/shipping-methods` (`setShippingMethod` เดิม) | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules
91. (CORE-33 — qa #243 O-1, O-2) ขั้น delivery ของ checkout (`modules/checkout/components/shipping`) หลังกรองตามกฎข้อ 89:
    (a) กรองแล้วไม่เหลือ option (ทั้งส่งและรับเอง) → แสดงข้อความไทยใน `delivery-options-empty` (เช่น "ไม่มีวิธีจัดส่งสำหรับสินค้าในตะกร้านี้ กรุณาติดต่อร้าน" — ปรับถ้อยคำได้ใน PR)
      แทน `delivery-options-container` ที่ว่าง และ `submit-delivery-option-button` disabled;
    (b) วิธีส่งที่ถือว่า "เลือกแล้ว" = `shipping_option_id` ของ `cart.shipping_methods` ตัวล่าสุด**ที่อยู่ในรายการที่กรองแล้ว**เท่านั้น — cart เก่าที่ค้าง method ที่ถูกกรองออก (เช่น Digital delivery
      บน cart ที่ต้องจัดส่ง) → ไม่มี radio ถูกเลือก, `submit-delivery-option-button` disabled จนลูกค้าเลือก option ในรายการ, และสรุปตอนขั้นปิดไม่แสดงชื่อ method นั้น;
      เงื่อนไขอยู่ใน helper pure ใน `lib/util/shipping-options.ts` เดิม (+ unit) ไม่กระจาย `cart.shipping_methods?.[0]` หลายที่
    (c) cart ที่ทุก line `requires_shipping = false` ทำตาม EV-7c เดิม (ไม่แตะ)
    (d) e2e `e2e/core-32-shipping-profile-filter.spec.ts` (~70 ใน #243 — บล็อกที่เรียก `cartReadyForPayment` ซึ่ง default เป็น variant ของ **t-shirt**) มี comment อธิบายเหตุผลจริง:
      หน้ากลุ่ม join ด้วย cart ใหม่ที่ test เข้าถึง id ไม่ได้ จึงสร้าง cart t-shirt อีกใบเพื่ออ่าน id ของ option Digital delivery จาก `GET /store/shipping-options?cart_id=` (ใช้แทนกันได้เพราะ seed
      ให้ id ของ option เดียวกันกับทุก cart) และบล็อกนี้ยัง assert ว่า Store API **คืน** Digital delivery ให้ cart t-shirt (พิสูจน์ว่าการซ่อนมาจากการกรองของ storefront) — แก้ comment เท่านั้น
92. (CORE-34 — qa #241 O-3) `removePromotionCode` ใน `modules/checkout/components/discount-code` ล้าง error เดิม (`setErrorMessage("")`) ก่อนเรียก `submitPromotionCodes` แบบเดียวกับ `addPromotionCode`
    — error ของรอบก่อนไม่ค้างระหว่างลบรอบใหม่; ผลของการลบ (สำเร็จ/ล้ม) ตั้ง error ตามเดิมของกฎข้อ 85

### Acceptance criteria (follow-up รอบ 17)
- AC-127 (CORE-33, กฎข้อ 91) unit (`lib/util/shipping-options.test.ts`): helper "option ที่เลือกแล้ว" — method ล่าสุดเป็น Standard ที่อยู่ในรายการ → id ของ Standard; method ล่าสุดเป็น Digital delivery ที่ไม่อยู่ในรายการ
  (และไม่มี method อื่นในรายการ) → `null`; ไม่มี method → `null`; e2e: Given cart ของ A มี t-shirt (seed) และตั้ง shipping method เป็น Digital delivery ผ่าน `POST /store/carts/:id/shipping-methods`
  ด้วย token ของ A (id ของ option จาก `type.code` — ไม่ match ข้อความ) When เปิดขั้น delivery ของ `/th/checkout` Then ไม่มี radio ใน `delivery-options-container` ที่ `checked`/`aria-checked="true"`
  และ `submit-delivery-option-button` disabled; When เลือก Standard Then ปุ่ม enabled และ `GET /store/carts/:id` มี `shipping_methods` ที่ `shipping_option_id` = Standard;
  component test (Vitest + jsdom): Given component ขั้น delivery ได้รายการ option (prop เดิมของ starter) เฉพาะ Digital delivery กับ cart ที่มี line ต้องจัดส่ง (รายการที่กรองแล้วว่าง) Then มี `delivery-options-empty` ข้อความตรง regex อักษรไทย,
  ไม่มี radio และปุ่ม disabled; component test: Given ขั้น delivery **ปิด** และ `cart.shipping_methods` ตัวล่าสุดเป็น method ที่ถูกกรองออก (fixture `name = "Digital delivery"`, option ไม่อยู่ในรายการที่กรองแล้ว)
  Then ส่วนสรุปของขั้น delivery ไม่มีข้อความ `name` ของ method นั้น (เทียบกับค่าใน fixture ไม่ใช่ข้อความ UI) และไม่ render ราคาของ method นั้น (กฎข้อ 91b);
  grep: `core-32-shipping-profile-filter.spec.ts` มี comment ภาษาไทยในบล็อกที่สร้าง cart ใบที่สอง; AC-125 และ spec 02 AC-37 ยังผ่าน
- AC-128 (CORE-34, กฎข้อ 92) unit (Vitest + jsdom, ต่อจาก `src/core-28-promotion-error.test.ts` หรือไฟล์ใหม่): Given `promotion-error` มีข้อความจากการใส่โค้ดที่ล้ม และ `applyPromotions` mock
  คืน promise ที่ยังไม่ resolve When กด `remove-discount-button` Then ก่อน resolve ไม่มี element `promotion-error` (`ErrorMessage` คืน `null` เมื่อไม่มีข้อความ); resolve สำเร็จ → ยังไม่มี element `promotion-error`; resolve `{ error: "unauthorized" }` → `SIGN_IN_AGAIN_MESSAGE`;
  test ต้อง fail กับโค้ดก่อนแก้ (แนบผลใน PR); AC-121 ยังผ่าน

### แผนการทดสอบ (follow-up รอบ 17)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-127 (helper), AC-128 |
| e2e / component | AC-127 |
| grep | AC-127 (comment) |

### Tasks (follow-up รอบ 17)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-33 | (storefront เล็ก ~100 LOC, qa #243 O-1/O-2) ข้อความเมื่อไม่มีวิธีส่งหลังกรอง + method ค้างที่ถูกกรองออกถือว่ายังไม่เลือก + comment e2e core-32 (กฎข้อ 91) — ไฟล์: `lib/util/shipping-options.ts` (+ test), `modules/checkout/components/shipping/index.tsx`, `e2e/core-32-shipping-profile-filter.spec.ts` (comment + เคสใหม่) — ☑ #255 | AC-127 | **CORE-32 (#243) merge** (แก้โค้ด/e2e ที่ #243 เพิ่ม); ∥ CORE-34 (คนละไฟล์) |
| CORE-34 | (storefront เล็ก ~30 LOC, qa #241 O-3) `removePromotionCode` ล้าง error ก่อนส่ง (กฎข้อ 92) — ไฟล์: `modules/checkout/components/discount-code/index.tsx`, unit — ☑ #252 | AC-128 | **CORE-28 (#241) merge** (ไฟล์เดียวกัน); ∥ CORE-28b, CORE-33 |
(รอบ 17) ไม่บล็อก release ใด; CORE-33 ควรมีก่อน release v0.5.0 ถ้า CORE-32 อยู่ใน release นั้น (cart เก่าที่ค้าง Digital delivery)
(รอบ 18 สถานะ 2026-11-04) merge แล้วผ่าน merge train: CORE-28 ☑ #241, CORE-32 ☑ #243 (train #248); CORE-28b ☑ #251, CORE-34 ☑ #252, CORE-31 ☑ #254, CORE-33 ☑ #255 (train #256);
CORE-30 ☑ #258 (train #260); CORE-29 ☑ #263 (train #268)

### Open questions (รอบ 17)
none

## Follow-up รอบ 18 จาก review/qa (2026-11-04 — session หลักส่ง follow-up ของ #252/#254/#255/#258)
ที่มา: review #255, qa #252 (`docs/evidence/core/CORE-34/REPORT.md` O-2), qa/review #254 (`CORE-31/REPORT.md` ข้อสังเกต 2–4), qa #255 O-2 (`CORE-33/REPORT.md`),
qa #258 O-3 (`CORE-30/REPORT.md`, ภาพ qa-04), review #258 nits — ตรวจโค้ดบน develop `2c0fea6`:
`lib/util/digital-checkout.ts` `deliveryStepDone` = `isDigitalOnlyCart || shipping_methods.length > 0` (บรรทัด 16–18) ใช้ใน `payment/index.tsx` (~88), `review/index.tsx` (~22),
`payment-button/index.tsx` (~31) — ยังจริง; `discount-code/index.tsx` ปุ่ม `remove-discount-button` (~167–182) ไม่มีสถานะกำลังลบ และ `submitPromotionCodes` ใช้ `PROMOTION_FAILED` ร่วมกันทั้งใส่/ลบ — ยังจริง;
`common/components/copy-button/index.tsx` ข้อความล้ม `คัดลอกไม่สำเร็จ กรุณาคัดลอกเอง: ${value}` ใน `<span class="... break-all">` เดียว (~52, ~75) และ `share` ที่ throw (ไม่ใช่ `AbortError`) ไปตกที่ข้อความเดียวกันโดยไม่ลองคัดลอก — ยังจริง;
`voucher-card/index.tsx` วาง `VoucherCopyButton` (ปุ่ม + สถานะใน `flex-col`) ในแถว `flex-wrap items-center` (~20–26) → สถานะที่ขึ้นใต้ปุ่มดันปุ่มขึ้นและแถวสูงขึ้น — ยังจริง;
`VoucherCopyButton` ส่ง `size="small"` แล้ว (#254) — **ไม่ต้องทำ**; `checkout/components/addresses/index.tsx` สรุปที่อยู่ 3 คอลัมน์ `w-1/3` แถวเดียวทุกความกว้าง (~153–226) — ยังจริง;
`common/components/input/index.tsx` label ลอย `top-3.5` + `-translate-y-3` (globals.css ~20–28) กับ input `h-12 pt-5` — ภาพ qa-04 label ทับค่าที่กรอก — ยังจริง (ต้นเหตุเชิงเรขาคณิตให้ builder ยืนยัน);
`lib/util/login-return.ts` `GROUP_PAGE_RE` = `[A-Za-z0-9_-]+` ไม่จำกัดความยาว, `login-return.test.ts` ไม่มีเคส `/\evil`, `%2F%2Fevil`, `/th/g/abc\n`, `continueAfterAuth` ใน `lib/data/customer.ts` (~214–245)
ไม่มี comment ลำดับเมื่อมีทั้ง `return_to` และ `add_variant` — ยังจริง
Out of scope: แสดงค่าส่งในสรุปตะกร้าของ method ค้าง (qa #255 O-3 — ฿0 ของ Digital delivery; หายเองเมื่อลูกค้าเลือกวิธีส่งใหม่ — ยอมรับใน v1), เปลี่ยนป้ายปุ่มคัดลอกกลับเป็นสถานะบนปุ่ม (qa #254 ข้อ 1 — reviewer ยอมรับแล้ว)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ตรวจวิธีส่งตอน complete | `validateShippingStep` ใน `completeCartWorkflow` | ใช้ตามเดิม — CORE-35 แค่ไม่ให้ UI พาไปถึงขั้นนั้นด้วย method ค้าง |
| รายการ option ของ cart | `GET /store/shipping-options?cart_id=` (`listCartShippingMethods` เดิม) + helper `shippingOptionsForCart`/`selectedShippingOptionId` (CORE-32/33) | ใช้ตามเดิม — ไม่ยิง API เพิ่ม (checkout-form ดึงอยู่แล้ว) |
| สถานะปุ่มกำลังทำงาน | `Button` ของ `@medusajs/ui` (re-export ที่ `@modules/common/components/ui`) prop `isLoading` | ใช้ตามเดิม (ปุ่มลบโค้ด, CopyButton) |
| label ของ input | `Input` ของ starter (`modules/common/components/input`) | ขยาย — แก้ CSS ใน component เดิม ไม่สร้าง input ใหม่ |

### Data model / Workflows / API routes
none

### Business rules
93. (CORE-35 — review #255) ขั้น delivery ของ checkout ถือว่า "เสร็จ" = cart digital-only (EV-7c) **หรือ** `selectedShippingOptionId(cart, <รายการที่กรองแล้วของกฎข้อ 89>) !== null` (helper เดียวกับกฎข้อ 91b)
    — ไม่ใช่แค่ `shipping_methods.length > 0`: (a) `deliveryStepDone` รับรายการที่กรองแล้วเป็น argument (ไม่มี argument = พฤติกรรมเดิม สำหรับ `checkoutStep` ของหน้าตะกร้าที่ไม่มีรายการ option);
    (b) `checkout-form` (server) คำนวณครั้งเดียวจาก `listCartShippingMethods` ที่ดึงอยู่แล้วแล้วส่งเป็น prop ให้ Payment/Review/PaymentButton — ไม่ยิง API เพิ่มฝั่ง client;
    (c) เปิด `/<cc>/checkout?step=payment` หรือ `?step=review` ตรงๆ ขณะขั้น delivery ยังไม่เสร็จ → พาไป `?step=delivery` (redirect ฝั่ง server หรือ `router.replace` — เลือกใน PR)
    และไม่มีทางกด `submit-order-button`; หน้าตะกร้า (`checkoutStep`) ไม่ต้องแก้ เพราะปลายทางตรวจซ้ำตามข้อ (c)
94. (CORE-36 — qa #252 O-2) ปุ่ม `remove-discount-button` ระหว่างลบ: disabled + แสดงสถานะกำลังทำงาน (spinner หรือ `aria-busy="true"`) และกันคลิกซ้อนใน tick เดียว (ref in-flight แบบ CORE-27)
    (r67: ปุ่มนี้คง `aria-busy` ที่ส่งเอง — ปุ่มที่มี spinner ทุกตัวได้ `aria-busy` ผ่าน wrapper ตามกฎ 118 spec 09);
    ลบล้มด้วยเหตุที่ไม่ใช่ auth → ข้อความไทยเฉพาะการลบ (เช่น "ลบโค้ดส่วนลดไม่สำเร็จ กรุณาลองอีกครั้ง" — ปรับถ้อยคำได้ใน PR แต่ต่างจาก `PROMOTION_FAILED`);
    auth ยังเป็น `SIGN_IN_AGAIN_MESSAGE` (กฎข้อ 85); การใส่โค้ดคงข้อความเดิม
95. (CORE-37 — qa/review #254) `CopyButton` กลาง (กฎข้อ 88): (a) คัดลอกล้ม → ข้อความนำ "คัดลอกไม่สำเร็จ กรุณาคัดลอกเอง" แยกจากค่าที่ให้คัดลอก — ค่าอยู่ใน element ของตัวเอง
    (`<statusTestId>-value`, `select-all`, ตัดบรรทัดแบบ `break-words`/`overflow-wrap:anywhere` ไม่ใช่ `break-all` ของทั้งประโยค); (b) `share` throw error ที่ไม่ใช่ `AbortError` → ลองคัดลอกด้วย clipboard ต่อ
    (สำเร็จ = ข้อความสำเร็จ, ล้ม = ข้อ (a)); (c) การ์ด voucher: แถวรหัสวางปุ่มคัดลอกไม่เยื้องเมื่อสถานะขึ้น — สถานะไม่ดันปุ่ม (เช่น แถว `items-start` หรือสถานะอยู่แถวของตัวเองใต้แถวรหัส)
96. (CORE-38 — qa #255 O-2, qa #258 O-3) layout ฟอร์ม/สรุปที่ 375px: (a) สรุปที่อยู่ของขั้น address (`shipping-address-summary`, `shipping-contact-summary`, `billing-address-summary` และคู่ digital-only)
    ที่ความกว้าง < 640px (`sm`) เรียงเป็นแนวตั้ง, ≥ 640px คงแถวเดียว; อีเมล/ข้อความยาวตัดบรรทัดในคอลัมน์ของตัวเอง (`break-words`/`overflow-wrap:anywhere`) ไม่ล้นทับคอลัมน์ข้าง;
    (b) `Input` ของ starter: label ที่ลอยแล้ว (มีค่าหรือ focus) ไม่ทับข้อความในช่อง — แก้ที่ `modules/common/components/input` / `globals.css` ที่เดียว (มีผลทุกฟอร์มที่ใช้ `Input`)
    — **(รอบ 19) ปิดโดยไม่แก้โค้ด**: qa #267 ยืนยันว่าภาพ qa-04 ของ #258 เป็นภาพที่ถ่ายกลาง transition 300ms ของ label (หลัง transition จบ label ไม่ทับค่า — ผ่าน AC-132 ส่วน label
      ที่ 375/639/640/1280 บนฟอร์ม register, login และที่อยู่ checkout) ดู `docs/evidence/core/CORE-38/REPORT.md` Observation 1; #267 แก้เฉพาะข้อ (a) (+ D-1 ข้อความยาวไม่มีช่องว่าง)
97. (CORE-39 — nit review #258; ไม่เปลี่ยนพฤติกรรมของ path ที่ถูกต้อง) (a) `GROUP_PAGE_RE` ใน `lib/util/login-return.ts` จำกัดความยาว token `{1,64}`;
    (b) comment ใน `continueAfterAuth` (`lib/data/customer.ts`) บอกลำดับเมื่อฟอร์มมีทั้ง `return_to` และ `add_variant` ~~(`return_to` ที่ผ่าน allow-list มาก่อน — `add_variant` ถูกข้าม)~~ ตามโค้ดจริงตอนแก้ — **แทนโดยกฎข้อ 165d (CORE-103)**: `add_variant` มาก่อน `return_to`;
    (c) unit ถาวรใน `login-return.test.ts` ของเคสที่ qa #258 ลองมือ: `/\evil`, `/%2F%2Fevil`, `/th/g/abc\n`, token ยาว 65 ตัว → `null`; token ยาว 64 ตัว → คืนค่า

### Acceptance criteria (follow-up รอบ 18)
- AC-129 (CORE-35, กฎข้อ 93) unit (Vitest, ต่อจาก `src/ev-7c-digital-only-checkout.test.ts`): `deliveryStepDone(cart, options)` — cart ต้องจัดส่ง + method ล่าสุดเป็น Digital delivery ที่ไม่อยู่ใน `options` → `false`;
  method Standard อยู่ใน `options` → `true`; digital-only ไม่มี method → `true`; ไม่ส่ง `options` → ผลเท่าเดิม (`shipping_methods.length > 0`) — expectation เดิมของไฟล์ผ่านโดยไม่แก้;
  e2e (ต่อจาก `e2e/core-32-shipping-profile-filter.spec.ts` หรือไฟล์ใหม่ `e2e/core-35-*.spec.ts`): Given cart ของ A มี t-shirt + ที่อยู่ + shipping method = Digital delivery ตั้งผ่าน
  `POST /store/carts/:id/shipping-methods` ด้วย token ของ A (id จาก `type.code`) When เปิด `/th/checkout?step=payment` และ `/th/checkout?step=review` (แยกกัน)
  Then URL มี `step=delivery`, `submit-delivery-option-button` disabled, ไม่มี `submit-order-button` ที่ enabled และไม่มี request `POST /store/carts/<id>/complete` (นับด้วย `page.on("request")`);
  When เลือก Standard แล้วกด `submit-delivery-option-button` Then URL มี `step=payment` และขั้น payment เปิดอยู่ (ไม่ถูกพากลับ delivery); AC-127, AC-125 และ spec 02 AC-37 ยังผ่าน
- AC-130 (CORE-36, กฎข้อ 94) unit (Vitest + jsdom, ต่อจาก `src/core-28-promotion-error.test.ts`): `applyPromotions` mock คืน promise ที่ยังไม่ resolve When กด `remove-discount-button` สองครั้งใน `act()` เดียว
  Then `applyPromotions` ถูกเรียก 1 ครั้ง และปุ่ม `disabled` (และ `aria-busy="true"` ถ้าใช้) ก่อน resolve; resolve แล้วปุ่มกดได้อีก (ถ้าแถวยังอยู่); mock reject/คืน error ที่ไม่ใช่ `unauthorized` →
  `promotion-error` มีข้อความตรง regex อักษรไทยและ**ไม่เท่ากับ**ข้อความ fallback ของการใส่โค้ด (import หรือ export constant — ไม่ hard-code ซ้ำ); `{ error: "unauthorized" }` → `SIGN_IN_AGAIN_MESSAGE`;
  การใส่โค้ดที่ล้มยังได้ข้อความเดิม; AC-121, AC-128 ยังผ่าน
- AC-131 (CORE-37, กฎข้อ 95) unit (Vitest + jsdom, ต่อจาก `src/core-31-copy-button.test.ts`): `writeText` reject → มี element `<statusTestId>-value` ที่ `textContent` เท่ากับค่าที่ส่ง (เทียบ prop ไม่ hard-code)
  และข้อความนำตรง regex อักษรไทยอยู่นอก element นั้น; `share` reject `NotAllowedError` → `writeText` ถูกเรียก 1 ครั้งด้วยค่าเดิม และ resolve → สถานะสำเร็จ; `share` reject `AbortError` → `writeText` 0 ครั้ง สถานะว่าง (เดิม);
  e2e 375×812 (หน้า `/th/account/vouchers`, override `writeText` ให้ reject): ค่าใน `voucher-copy-status-value` อยู่ใน element เดียวที่ `getComputedStyle(...).wordBreak !== "break-all"`, `document.documentElement.scrollWidth ≤ 375`;
  e2e 1280: ตำแหน่ง y ของ `voucher-copy-button` ก่อน-หลังคลิก (สำเร็จ) ต่างกัน ≤ 1px และ y-center ของ `voucher-code` กับปุ่มต่างกัน < 5px; e2e เดิมของ AC-124 ผ่านโดยไม่แก้ locator
- AC-132 (CORE-38, กฎข้อ 96) e2e 375×812 (checkout ของ A ที่อีเมลยาว ≥ 40 ตัวไม่มีช่องว่าง, ใช้ที่อยู่เดียวกัน, หลังกด `submit-address-button`): bounding box ของ `shipping-contact-summary` และ
  `billing-address-summary` ไม่ซ้อนกัน (intersection = 0) และไม่ซ้อนกับ `shipping-address-summary`, ข้อความอีเมลอยู่ภายในกล่องของ `shipping-contact-summary`, `scrollWidth ≤ 375`; ที่ 1280 ทั้งสามกล่องมี top เท่ากัน (±2px);
  e2e 375 และ 1280 หน้า register (`/th/account` → สลับไปฟอร์มสมัคร) หลังกรอกทุกช่องแล้ว blur และรอ transition จบ: ทุก label ของ input ในฟอร์ม `getBoundingClientRect().bottom` ≤
  `input.getBoundingClientRect().top + parseFloat(getComputedStyle(input).paddingTop)` (label ไม่ลงไปในพื้นที่ข้อความ); เงื่อนไขเดียวกันผ่านสำหรับฟอร์ม login และฟอร์มที่อยู่ของ checkout ที่มีค่าเติม (regression);
  ภาพ evidence 375 ของ register และสรุปที่อยู่
- AC-133 (CORE-39, กฎข้อ 97) unit (`lib/util/login-return.test.ts`): `/\evil`, `/%2F%2Fevil`, `"/th/g/abc\n"`, `/th/g/<65 ตัว>` → `null`; `/th/g/<64 ตัว>` → คืนค่าเดิม; เคสเดิมทั้งหมดผ่านโดยไม่แก้ expectation;
  grep: `login-return.ts` มี `{1,64}`; `lib/data/customer.ts` มี comment ที่กล่าวถึงทั้ง `return_to` และ `add_variant` ใน `continueAfterAuth`; AC-123 (e2e) ยังผ่าน

### แผนการทดสอบ (follow-up รอบ 18)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-129, AC-130, AC-131, AC-133 |
| e2e | AC-129, AC-131 (375/1280), AC-132 (375/1280 + regression ฟอร์ม login/ที่อยู่) |
| grep | AC-133 |

### Tasks (follow-up รอบ 18)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-35 | (storefront ~120 LOC, review #255) ขั้น delivery "เสร็จ" ใช้ option ที่เลือกในรายการที่กรองแล้ว + `?step=payment`/`review` ตรงๆ พากลับ delivery (กฎข้อ 93) — ไฟล์: `lib/util/digital-checkout.ts` (+ `src/ev-7c-digital-only-checkout.test.ts`), `modules/checkout/templates/checkout-form/index.tsx`, `modules/checkout/components/{payment,review,payment-button}/index.tsx`, e2e — ☑ #266 (train #270) | AC-129 | none — **เริ่มได้** (CORE-32/33 ☑); ∥ CORE-36..39 (คนละไฟล์); ชน `checkout-form` กับ CORE-4i/CORE-19f (spec ☐) ตัวที่ merge ทีหลัง rebase — **ควรก่อน release v0.5.0** (ลูกค้าเจอ 400 อังกฤษตอนจ่าย) |
| CORE-36 | (storefront เล็ก ~50 LOC, qa #252 O-2) ปุ่มลบโค้ดส่วนลดมีสถานะกำลังลบ + กันคลิกซ้อน + ข้อความล้มเฉพาะการลบ (กฎข้อ 94) — ไฟล์: `modules/checkout/components/discount-code/index.tsx`, `src/core-28-promotion-error.test.ts` — ☑ #264 (train #268) | AC-130 | none — **เริ่มได้** (CORE-28/34 ☑); ∥ ทุกตัว |
| CORE-37 | (storefront เล็ก ~80 LOC, qa/review #254) ข้อความล้มของปุ่มคัดลอกแยกค่า + Web Share ล้มแล้วลองคัดลอก + แถวรหัสของการ์ด voucher ไม่เยื้อง (กฎข้อ 95) — ไฟล์: `modules/common/components/copy-button/index.tsx`, `src/core-31-copy-button.test.ts`, `modules/evoucher/components/voucher-card/index.tsx`, e2e — ☑ #265 (train #268) | AC-131 | none — **เริ่มได้** (CORE-31 ☑ #254); ∥ ทุกตัว (EV-7e ☐ แตะ `voucher-card` — ตัวที่ merge ทีหลัง rebase) |
| CORE-38 | (storefront เล็ก ~60 LOC + e2e, qa #255 O-2 / qa #258 O-3) สรุปที่อยู่ของ checkout เรียงแนวตั้งที่ < 640px + label ลอยของ `Input` ไม่ทับค่า (กฎข้อ 96) — ไฟล์: `modules/checkout/components/addresses/index.tsx`, `modules/common/components/input/index.tsx` และ/หรือ `styles/globals.css`, e2e ใหม่ — ☑ #267 (train #270; ส่วน (b) ปิดโดยไม่แก้ `Input` — ดูกฎข้อ 96b) | AC-132 | none — **เริ่มได้**; ∥ ทุกตัว (CORE-4j ☐ แตะฟอร์มที่อยู่ — ตัวที่ merge ทีหลัง rebase) |
| CORE-39 | (storefront test/nit เล็ก ~25 LOC, review #258) จำกัดความยาว token ใน `return_to`, comment ลำดับ `return_to`/`add_variant`, unit เคสที่ qa ลองมือ (กฎข้อ 97) — ไฟล์: `lib/util/login-return.ts` (+ test), `lib/data/customer.ts` (comment) — ☑ #271 (train #272) | AC-133 | **CORE-29 merge** (ชน `lib/data/customer.ts` — `completeLogin`/`continueAfterAuth` ไฟล์เดียวกัน; ไม่แตก branch ระหว่าง CORE-29 เปิด); ไม่บล็อก release |
(รอบ 18) CORE-35 ∥ CORE-36 ∥ CORE-37 ∥ CORE-38 เริ่มได้ทันที; CORE-39 ← CORE-29; CORE-35 ควรมีก่อน release v0.5.0, ที่เหลือไม่บล็อก release
(รอบ 19 สถานะ 2026-11-04) merge แล้วผ่าน merge train: CORE-29 ☑ #263, CORE-36 ☑ #264, CORE-37 ☑ #265 (train #268); CORE-35 ☑ #266, CORE-38 ☑ #267 (train #270); CORE-39 ☑ #271 (train #272)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 18)
- ปุ่ม voucher `size="small"` (qa #254 ข้อ 2) — ทำแล้วใน #254 (`voucher-copy-button/index.tsx` ส่ง `size="small"`); ที่ 375px ปุ่มเต็มความกว้างการ์ดเป็นพฤติกรรมของแถว `flex-wrap` ซึ่ง CORE-37 ข้อ (c) จัดใหม่อยู่แล้ว
- ค่าส่ง ฿0 ในสรุปตะกร้าขณะ cart ค้าง Digital delivery (qa #255 O-3) — ยอดจริงคำนวณใหม่เมื่อเลือกวิธีส่ง และ CORE-35 กันไม่ให้จ่ายด้วย method ค้าง

## Follow-up รอบ 19 จาก review/qa (2026-11-04 — owner สั่ง "เปิดเลย")
ที่มา: qa #264 (`docs/evidence/core/CORE-36/REPORT.md` O-1, O-2, O-4), review/qa #266 (`CORE-35/REPORT.md` Observation 1, 5), qa/review #265 (`CORE-37/REPORT.md` O-1),
qa #267 (`CORE-38/REPORT.md` Observation 3), nit review #267 — ตรวจโค้ดบน develop `028f353`:
`modules/checkout/components/discount-code/index.tsx` — `removingRef`/`removingCode` (~48–57) กันเฉพาะการลบซ้อนกัน; `SubmitButton` `discount-apply-button` (~129–134) ไม่ disabled ระหว่างลบ
และ `addPromotionCode` (~87–90) สร้างรายการจาก `promotions` ของ prop ตอนคลิก (ยังมีโค้ดที่กำลังลบ) → ได้ `[A, B]` ตามที่ qa ทำซ้ำ 2/2 — **ยังจริง (bug)**; ทางกลับกัน (ลบระหว่างใส่โค้ด) ปุ่มลบก็ไม่ disabled — ยังจริง;
`modules/checkout/templates/checkout-form/index.tsx` (~36–40) redirect `?step=payment`/`review` ไป `step=delivery` เสมอเมื่อ delivery ยังไม่เสร็จ แม้ยังไม่มีที่อยู่ (ฟอร์มที่อยู่เปิดเฉพาะ `step=address` —
`addresses/index.tsx` ~33) — ยังจริง; `checkoutStep` ใน `lib/util/digital-checkout.ts` (~32–37) มีลำดับ address → delivery → payment อยู่แล้วแต่ไม่รับรายการที่กรองแล้ว;
`modules/cart/components/item/index.tsx` ช่องรูป `w-24` + ช่องจำนวน `w-28` + padding ของ `Table.Cell` ที่ 375px (คอลัมน์ราคา `hidden small:table-cell` แล้ว) — ยังจริงตามภาพ qa-04 ของ #264;
`modules/common/components/copy-button/index.tsx` (~94–96) span สถานะ `basis-full` อยู่ใน DOM ตลอด (สูง 0) + `gap-y-1` ของแถวใน `voucher-card/index.tsx` (~21) → ช่องว่าง 4px — ยังจริง;
e2e `core-4g-checkout-polish.spec.ts:112–113`, `ev-7c-digital-only-checkout.spec.ts:103–104`/`:175–176`, `thai-ui-checkout.spec.ts:42`, `core-38-mobile-layout.spec.ts:141–142` และไฟล์อื่น
ใช้ `click()` ของ `add-product-button` ตามด้วย `toBeEnabled()` (timeout default 5s) เป็นตัวแทน "ใส่ตะกร้าเสร็จ" — เงื่อนไขผิด: ผ่านได้ทันทีก่อนปุ่มเข้าสถานะ pending หรือล้มเมื่อ action ช้ากว่า 5s
ตอนเครื่องโหลดสูง — ยังจริง; `core-38-mobile-layout.spec.ts` เคส digital-only (~262–275) ไม่กรอก `LONG_CITY` และ input เขต/อำเภอของ `billing_address/index.tsx` (~77–83) **ไม่มี `data-testid`** — ยังจริง
Out of scope: เปิด `?step=delivery` ตรงๆ ตอนยังไม่มีที่อยู่ (พฤติกรรมเดิมของ starter — ไม่ได้ถูกรายงาน; ขยายกฎข้อ 99 ไป delivery ต้องแก้ setup ของ e2e เดิมที่ตั้ง shipping method ผ่าน API — ยอมรับใน v1; **รอบ 20 ถอน → CORE-45 กฎข้อ 103**),
spinner ของปุ่มลบโค้ด (qa #264 O-3 — ตรงกฎข้อ 94 แล้ว), `force-cache` ของ `retrieveCart` เมื่อเปลี่ยน method จากนอก storefront (qa #266 Observation 2 — ไม่ใช่ flow ของผู้ใช้)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ตั้งชุดโค้ดของ cart | `POST /store/carts/:id` (`promo_codes`) ผ่าน `applyPromotions` เดิม — แทนทั้งชุด | ใช้ตามเดิม — CORE-40 แก้เฉพาะลำดับ/การกันกดฝั่ง component (ไม่มี route ลบโค้ดทีละตัวที่ต้องใช้) |
| สถานะ pending ของฟอร์ม | `useFormStatus` ของ React ใน `SubmitButton` ของ starter + prop `disabled` ของ `Button` (`@medusajs/ui`) | ใช้ตามเดิม |
| ลำดับขั้น checkout | `checkoutStep` เดิม (EV-7c) + `selectedShippingOptionId` (CORE-33) | ขยาย — รับรายการที่กรองแล้ว (แบบ `deliveryStepDone` ของกฎข้อ 93) |
| ตารางสินค้า | `Table` ของ `@medusajs/ui` (starter) | ใช้ตามเดิม — แก้ className ของ cell |
| รอผล async ใน e2e | `expect.poll`, `page.waitForResponse`, `expect(locator).toHaveCount/toHaveAttribute` ของ Playwright | ใช้ตามเดิม — ไม่เพิ่ม dependency |

### Data model / Workflows / API routes
none

### Business rules
98. (CORE-40 — qa #264 O-1, **bug**) ช่องโค้ดส่วนลด (`modules/checkout/components/discount-code`) มี action โค้ด (ใส่ **หรือ** ลบ) ค้างได้ทีละหนึ่งเท่านั้น:
    (a) ระหว่างมี action ค้าง `discount-apply-button` และทุก `remove-discount-button` disabled; ref in-flight ตัวเดียวกันกันทั้ง `addPromotionCode` และ `removePromotionCode`
    (ขยาย `removingRef` เดิมของ CORE-36 — ไม่สร้าง hook ใหม่) — คลิกใน tick เดียวกันไม่ยิง action ที่สอง;
    (b) รายการโค้ดที่ส่งตอนใส่โค้ด = ชุดโค้ดล่าสุดที่รู้ (`result.codes` ของ action ที่สำเร็จล่าสุด ถ้าใหม่กว่า prop `cart.promotions`; ไม่งั้น prop) + โค้ดใหม่ —
    โค้ดที่เพิ่งลบสำเร็จไม่ถูกส่งกลับไปแม้ prop ยังไม่ refresh; ลบล้ม → ชุดเดิม (โค้ดยังอยู่) — ข้อความ error ตามกฎข้อ 85/92/94 เดิม;
    (c) โค้ดอัตโนมัติ (`is_automatic`) คงพฤติกรรมเดิม
99. (CORE-41 — review/qa #266 Observation 1) เปิด `/<cc>/checkout?step=payment` หรือ `?step=review` ตรงๆ ขณะขั้นก่อนหน้ายังไม่เสร็จ → redirect ไป**ขั้นแรกที่ยังไม่เสร็จ**:
    ไม่มีที่อยู่/อีเมล → `?step=address` (ฟอร์มที่อยู่เปิด); มีที่อยู่แต่ delivery ยังไม่เสร็จตามกฎข้อ 93 → `?step=delivery` (เดิม);
    ใช้ helper เดียว `checkoutStep(cart, options?)` ใน `lib/util/digital-checkout.ts` (ส่ง `options` = รายการที่กรองแล้ว → delivery ใช้ `deliveryStepDone(cart, options)`; ไม่ส่ง = พฤติกรรมเดิมของหน้าตะกร้า)
    แทนเงื่อนไขใน `checkout-form` — ไม่ยิง API เพิ่ม; cart digital-only ข้าม delivery ตามเดิม
    (รอบ 21: `checkoutStep` ยังเป็น pure แต่ `checkout-form` อ่าน cart แบบ fresh เพิ่ม 1 ครั้งเมื่อ cart จาก cache บอกให้ redirect — ดูกฎข้อ 103e)
100. (CORE-42 — qa #264 O-4, qa/review #265 O-1) layout มือถือ: (a) หน้า `/cart` ที่ 375px ตารางสินค้าไม่ล้นขอบขวา — คอลัมน์ "รวม" (`product-price`) เห็นครบในจอ
     (ลดความกว้างของช่องรูป/ช่องจำนวนที่ < `small` หรือจัด cell ใหม่ — เลือกใน PR; ≥ `small` คง layout เดิม); (b) แถวรหัสของการ์ด voucher ไม่มีช่องว่างใต้แถวเมื่อสถานะของ `CopyButton` ว่าง —
     span สถานะยังอยู่ใน DOM พร้อม `aria-live="polite"` (ไม่ใช้ `display:none`/ไม่ unmount เพราะ live region ที่ถูกซ่อนแล้วแสดงอาจไม่ถูกอ่าน) เช่น ย้ายระยะห่างไปเป็น margin ของ span เมื่อมีเนื้อหา
     (`empty:` variant) แทน `gap-y` ของแถว; แถวรหัสมี `data-testid="voucher-code-row"`; กฎข้อ 95c เดิมยังผ่าน
101. (CORE-43 — test hygiene, qa #264 O-2 / #266 Observation 5 / #267 Observation 3, nit review #267) e2e ของ storefront รอ**เงื่อนไขที่ถูกต้อง**แทน timeout default:
     (a) helper `addToCartFromPdp(page, ...)` ใน `e2e/support/` (ผู้ใช้จริง ≥ 2 ที่) กด `add-product-button` แล้วรอผลจริง — response ของ server action (request `POST` ที่มี header `next-action` ของหน้า PDP)
     สำเร็จ **และ** จำนวนสินค้าใน cart ของ cookie `_medusa_cart_id` ตาม Store API (`expect.poll` + token ของลูกค้า) เพิ่มตามที่คาด — แทน `click()` + `toBeEnabled()` ทุกจุดใน `e2e/*.spec.ts`
     (ยกเว้น test ที่ตั้งใจทดสอบสถานะปุ่มเอง เช่น FS-16/CORE-27 — ระบุใน PR);
     (b) `core-14-buy-login` AC-41, `ev-7c` AC-37/AC-3, `thai-ui-checkout` AC-48/75, `core-4g-checkout-polish` AC-99 (และ `core-4e` AC-91 ถ้า trace ชี้ pattern เดียวกัน):
     builder อ่าน trace ของรอบที่ล้ม (CI artifact หรือรันในเครื่องด้วย `--repeat-each` ขณะโหลดสูง) แล้วระบุ assertion ที่ล้มจริงใน PR ก่อนแก้; แก้ด้วยการรอเงื่อนไขของขั้นนั้น
     (เช่น URL ปลายทางหลัง redirect หลายต่อ, response ของ action, สถานะ cart ผ่าน API) — **ห้าม**เพิ่ม `expect.timeout`/`timeout` ระดับ config, ห้าม `waitForTimeout`;
     timeout ต่อ assertion ได้เฉพาะการรอ navigation ฝั่ง server หลายต่อที่ระบุเหตุผลใน comment (≤ 1 จุดต่อ test); ถ้าต้นเหตุคือ cold start ของ storefront process แรก (qa #267 Observation 3)
     ให้แนบหลักฐานและเสนอใน PR (warm-up ใน global setup ได้ — ไม่ใช่ infra ใหม่);
     (c) `core-38-mobile-layout.spec.ts` เคส digital-only กรอก `LONG_CITY` ลงช่องเขต/อำเภอของที่อยู่ใบเสร็จ — เพิ่ม `data-testid="billing-city-input"` ใน `billing_address/index.tsx`
     (ชื่อตามแบบ `shipping-city-input`) และเคส billing ต่างจาก shipping ของไฟล์เดียวกันกรอก `LONG_CITY` ลงช่องนี้ด้วย

### Acceptance criteria (follow-up รอบ 19)
- AC-134 (CORE-40, กฎข้อ 98) unit (Vitest + jsdom, ต่อจาก `src/core-28-promotion-error.test.ts`): Given cart prop มีโค้ด A และ `applyPromotions` mock คืน promise ที่ยังไม่ resolve When กด `remove-discount-button`
  Then `discount-apply-button` disabled; When ส่งฟอร์มใส่โค้ด B (submit) ระหว่างนั้น Then `applyPromotions` ถูกเรียกรวม 1 ครั้ง; When resolve การลบด้วย `codes: []` **โดยไม่ re-render prop** (cart ยังมี A)
  แล้วใส่ B Then การเรียกครั้งที่ 2 ได้ argument `["B"]` (ไม่มี A); Given การลบ resolve เป็น error ที่ไม่ใช่ `unauthorized` Then การใส่ B ครั้งถัดไปส่ง `["A", "B"]`; Given การใส่โค้ดค้าง
  Then ทุก `remove-discount-button` disabled และคลิกไม่เรียก `applyPromotions` เพิ่ม; test ส่วนรายการโค้ดต้อง fail กับโค้ดก่อนแก้ (แนบผลใน PR); AC-121, AC-128, AC-130 ยังผ่าน;
  e2e (`/th/checkout`, cart ของ A มีโค้ด A ผ่าน Store API): ค้าง server action ของการลบด้วย `page.route` → `discount-apply-button` `toBeDisabled()`; ปล่อย แล้วใส่ B ผ่าน UI
  → `GET /store/carts/:id` (token ของ A) มี `promotions[].code` = `[B]` เท่านั้น
- AC-135 (CORE-41, กฎข้อ 99) unit (Vitest, ต่อจาก `src/ev-7c-digital-only-checkout.test.ts`): `checkoutStep(cart, options)` — ไม่มีที่อยู่ + method Standard อยู่ใน `options` → `"address"`;
  มีที่อยู่ + method Digital ค้างที่ไม่อยู่ใน `options` → `"delivery"`; มีที่อยู่ + Standard อยู่ใน `options` → `"payment"`; digital-only ไม่มีที่อยู่ → `"address"`, มีที่อยู่ → `"payment"`;
  ไม่ส่ง `options` → expectation เดิมของไฟล์ผ่านโดยไม่แก้; e2e: Given cart ของ A มี t-shirt ไม่มีที่อยู่ When เปิด `/th/checkout?step=payment` และ `?step=review` (แยกกัน) Then URL มี `step=address`,
  `shipping-first-name-input` visible และไม่มี `submit-order-button`; Given cart digital-only ไม่มีที่อยู่ When `?step=review` Then `step=address` และ `billing-first-name-input` visible;
  AC-129 (มีที่อยู่ + method ค้าง → `step=delivery`) และ e2e checkout ปกติ (มีที่อยู่ + Standard → `?step=payment` ไม่ถูก redirect) ยังผ่าน
- AC-136 (CORE-42, กฎข้อ 100) e2e 375×812: (a) `/th/cart` ของ A ที่มี t-shirt 1 line → `document.documentElement.scrollWidth ≤ 375` และทุก `product-price` มี `getBoundingClientRect().right ≤ 375`
  และ `left ≥ 0` และไม่ถูกตัดโดย ancestor (`elementFromPoint` ที่จุดกลางของ `product-price` อยู่ภายใน `product-price`); ที่ 1280 คอลัมน์ราคาต่อหน่วยยังแสดง (`cart-items-header` มี header cell 5 ช่องที่ visible) — regression e2e ของ `/cart` เดิมผ่าน;
  (b) `/th/account/vouchers` ที่ 375 และ 1280 ขณะสถานะว่าง: `voucher-code-row` bottom − max(bottom ของ `voucher-code`, `voucher-copy-button`) ≤ 1px,
  `voucher-copy-status` อยู่ใน DOM, `aria-live="polite"` และ `getComputedStyle(...).display !== "none"`; หลังคัดลอกล้ม (override `writeText` reject) สถานะ + `voucher-copy-status-value` อยู่ใน `voucher-code-row`
  ใต้ปุ่ม และ AC-131 (ตำแหน่งปุ่มก่อน-หลัง ≤ 1px) ยังผ่าน
- AC-137 (CORE-43, กฎข้อ 101) grep: `apps/storefront/e2e/*.spec.ts` ไม่มีลำดับ `getByTestId("add-product-button").click()` ตามด้วย `toBeEnabled()` ของปุ่มเดียวกันในบรรทัดถัดไป
  (ยกเว้นบรรทัดที่มี comment อ้างกฎข้อ 101a); `e2e/support/` มี helper ของข้อ (a) + unit ของ helper (Playwright `unit` project, mock `page`) ถ้ามี logic เลือก request;
  `playwright.config.ts` ไม่เปลี่ยนค่า `timeout`/`expect.timeout`; diff ไม่มี `waitForTimeout`; PR ระบุ assertion ที่ล้มจริงของแต่ละ test ในข้อ (b) จาก trace;
  `core-14-buy-login`, `ev-7c-digital-only-checkout`, `thai-ui-checkout`, `core-4g-checkout-polish` รัน `--repeat-each=5` ผ่านทุกรอบ (ใน CI job `storefront-e2e` หรือในเครื่องขณะรัน 4 workers — แนบผลใน PR);
  grep: `billing_address/index.tsx` มี `billing-city-input` และ `core-38-mobile-layout.spec.ts` ใช้ `LONG_CITY` กับ `billing-city-input` ทั้งเคส digital-only และเคส billing ต่างกัน; AC-132 ยังผ่าน

### แผนการทดสอบ (follow-up รอบ 19)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-134, AC-135 |
| e2e | AC-134, AC-135, AC-136 (375/1280), AC-137 (repeat 5 + regression ที่แตะ) |
| grep | AC-137 |

### Tasks (follow-up รอบ 19)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-40 | (storefront เล็ก ~120 LOC รวม test, **bug** qa #264 O-1) ช่องโค้ดส่วนลดมี action ค้างได้ทีละหนึ่ง + รายการโค้ดตอนใส่ไม่พาโค้ดที่เพิ่งลบกลับมา (กฎข้อ 98) — ไฟล์: `modules/checkout/components/discount-code/index.tsx`, `src/core-28-promotion-error.test.ts`, e2e ใหม่ `e2e/core-40-*.spec.ts` — ☑ #275 (train #282) | AC-134 | none — **เริ่มได้** (CORE-36 ☑ #264); ∥ ทุกตัว; ชน `discount-code` กับ CORE-4j (☐, trim โค้ด) ตัวที่ merge ทีหลัง rebase — **ควรทำก่อน** (ลูกค้าได้ส่วนลดที่ลบแล้วกลับมาเงียบๆ) |
| CORE-41 | (storefront เล็ก ~120 LOC รวม test, review/qa #266) `?step=payment`/`review` ตรงๆ → ขั้นแรกที่ยังไม่เสร็จ (`step=address` เมื่อไม่มีที่อยู่) ผ่าน `checkoutStep(cart, options)` (กฎข้อ 99) — ไฟล์: `lib/util/digital-checkout.ts` (+ `src/ev-7c-digital-only-checkout.test.ts`), `modules/checkout/templates/checkout-form/index.tsx`, e2e (ต่อจาก e2e ของ CORE-35 หรือไฟล์ใหม่) — ☑ #276 (train #279) | AC-135 | none — **เริ่มได้** (CORE-35 ☑ #266); ∥ ทุกตัว; ชน `checkout-form` กับ CORE-4i/CORE-19f (☐) ตัวที่ merge ทีหลัง rebase |
| CORE-42 | (storefront เล็ก ~100 LOC รวม e2e, qa #264 O-4 + qa/review #265 O-1) ตารางสินค้า `/cart` ที่ 375 ไม่ล้น + แถวรหัส voucher ไม่มีช่องว่างเมื่อสถานะว่าง (กฎข้อ 100) — ไฟล์: `modules/cart/components/item/index.tsx` (และ/หรือ `cart/templates/items.tsx`), `modules/common/components/copy-button/index.tsx`, `modules/evoucher/components/voucher-card/index.tsx`, e2e ใหม่ — ☑ #278 (train #283) | AC-136 | none — **เริ่มได้** (CORE-37 ☑ #265); ∥ ทุกตัว; ชน `voucher-card` กับ EV-7e (☐) และ `item/index.tsx` กับ CORE-4i (☐) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| CORE-43 | (e2e test hygiene ~150 LOC, qa #264/#266/#267 + nit review #267) helper ใส่ตะกร้าจาก PDP ที่รอผลจริง แทน `click()` + `toBeEnabled()`, แก้ assertion ที่ล้มจริงของ test ที่ไม่นิ่งด้วยเงื่อนไขที่ถูก, `LONG_CITY` + `billing-city-input` ของ core-38 (กฎข้อ 101) — ไฟล์: `e2e/support/` (helper ใหม่ หรือใน `medusa.ts`), `e2e/*.spec.ts` ที่ใช้ pattern เดิม, `e2e/core-38-mobile-layout.spec.ts`, `modules/checkout/components/billing_address/index.tsx` (test id) — ☑ #281 (train #283) | AC-137 | none — **เริ่มได้**; ∥ ทุกตัว (แตะ e2e หลายไฟล์ — ตัวที่ merge ทีหลัง rebase; e2e ใหม่ของ CORE-40/41/42 สร้าง cart ผ่าน Store API หรือใช้ helper ถ้า CORE-43 merge แล้ว ไม่เพิ่ม pattern เดิม); ไม่บล็อก release; ถ้าเกิน ~400 LOC แยก (a)+(c) / (b) |
(รอบ 19) CORE-40 ∥ CORE-41 ∥ CORE-42 ∥ CORE-43 เริ่มได้ทันที; CORE-40 ควรทำก่อน (bug ส่วนลด) และควรมีก่อน release ถัดไป; ที่เหลือไม่บล็อก release
(รอบ 20 สถานะ 2026-11-04) merge แล้วผ่าน merge train: CORE-41 ☑ #276 (train #279); CORE-40 ☑ #275 (train #282 — train #280 ปิดเพราะ e2e ของ CORE-42 พึ่ง stock ของสินค้า seed);
CORE-42 ☑ #278, CORE-43 ☑ #281 (train #283)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 19)
- ~~เปิด `?step=delivery` ตรงๆ ตอนยังไม่มีที่อยู่ — ดู Out of scope ด้านบน (ไม่ถูกรายงาน; ปลายทาง payment/review ถูกกันแล้วด้วยกฎข้อ 93/99)~~ — **(รอบ 20) ถอน**: qa #276 Observation 1 รายงานแล้ว → CORE-45 (กฎข้อ 103)
- สถานะกำลังลบของปุ่มลบโค้ดเห็นได้น้อย (qa #264 O-3) — ตรงกฎข้อ 94 (`aria-busy` + disabled) และ CORE-40 เพิ่ม disabled ให้ปุ่มใส่โค้ดด้วย
- การ์ด Products ของ affiliate ที่ 375 ตัด URL หลายบรรทัด (qa #265 O-3) — ไม่ล้นจอและอ่านได้; หน้า Profile ล้นจริง → spec 05 AF-18

### Open questions (รอบ 18)
none

## Follow-up รอบ 20 จาก review/qa (2026-11-04 — owner สั่ง "ตกลง")
ที่มา: qa #278 (`docs/evidence/core/CORE-42/REPORT.md` D-2, O-1), qa #276 (`CORE-41/REPORT.md` Observation 1–2 + negative case `?step=foo`/ไม่มี step), nit review #281 + ข้อเสนอของ builder CORE-43,
nit review #278, บทเรียน train #280 (ปิดเพราะ e2e ของ CORE-42 ใช้ stock ของสินค้า seed) — ตรวจโค้ดบน develop `256aecd`:
`modules/cart/templates/index.tsx` (~23) grid `small:grid-cols-[1fr_360px] gap-x-40` — ที่ 1024px (`small`) คอลัมน์ซ้ายเหลือราว 456px (976 − 160 − 360) และ `1fr` มีค่าต่ำสุด = min-content ของตาราง
→ แถวที่มีราคาขีดฆ่า + ราคาลดดันคอลัมน์สรุปล้นขวา (qa วัด `scrollWidth` 1029–1057; base เท่ากัน) — ยังจริง;
`modules/cart/components/item/index.tsx` (~101–114) ตัวเลือกจำนวน 1..`Math.min(maxQuantity, 10)` + `<option value={1}>` ซ้ำท้าย (ของ starter) → line จำนวน > 10 แสดง "1" เพราะ `value` ไม่อยู่ในรายการ
(ลูกค้าเห็นจำนวนผิดและเลือก "1" เพื่อลดจำนวนไม่ได้ เพราะ `onChange` ไม่ยิง) — ยังจริง;
`modules/checkout/templates/checkout-form/index.tsx` (~45–51) redirect เฉพาะ `step=payment`/`review`: `step=delivery` ตอนไม่มีที่อยู่เปิดขั้น delivery ได้, ไม่มี step/step ไม่รู้จัก/step ซ้ำ (array → `undefined` ที่ `checkout/page.tsx:33`)
→ ทุก section ปิด — และ `app/buy/[items]/route.ts:29`, `lib/data/customer.ts:239` พาลูกค้าไป `/<cc>/checkout` ที่ไม่มี step — ยังจริง;
`e2e/support/stripe.ts:104–105` `checkoutToPayment` ยัง `click()` + `toBeEnabled()` (grep ของ AC-137 ครอบเฉพาะ `e2e/*.spec.ts` ไม่ครอบ `e2e/support/`) — ยังจริง;
`e2e/support/server-action.ts:8` comment ว่า `page.waitForResponse` "ไม่มี timeout ของ assertion (ใช้ timeout ของ test)" — review #281 ชี้ว่าไม่ตรง (ต้องยืนยันกับ docs ของ Playwright);
`core-19a-nav-cart-search.spec.ts:60`, `core-24-pdp-quantity.spec.ts:54`, `:177` `waitForResponse` รับ response ใดก็ได้ที่ request มี `next-action` (อาจจับ action ราคา/สถานะ login ที่ PDP ยิงตอนโหลด — เหตุผลเดียวกับ `isAddToCartBody` ของ CORE-43) — ยังจริง;
`e2e/affiliate-admin-programs.spec.ts:35`, `group-buy-admin-detail.spec.ts:22`, `group-buy-admin-dates.spec.ts:21` ดึง `/admin/products?limit=1` (ตัวแรกตามลำดับ default — อาจเป็นสินค้าชั่วคราวที่ test อื่นสร้างแล้วลบระหว่างรัน) — ยังจริง
Out of scope: `ECONNRESET` ระหว่าง Playwright `request` กับ backend ตอนรัน 12 workers ในเครื่อง (ดู "ยอมรับใน v1" ด้านล่าง), ชื่อสินค้ายาวตัดหลายบรรทัดที่ 375 (qa #278 O-2 — ไม่ล้น อ่านได้)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| layout หน้าตะกร้า | template `/cart` ของ starter + `Table` ของ `@medusajs/ui` | ขยาย — แก้ className ของ grid/cell เดิม |
| แก้จำนวนของ line + ตรวจ stock | `updateLineItem` เดิม → `POST /store/carts/:id/line-items/:line_id` (`updateLineItemInCartWorkflow` ตรวจ inventory เอง) | ใช้ตามเดิม — UI แสดงจำนวนจริงเท่านั้น ไม่สร้างเพดานเอง |
| ลำดับขั้น checkout | `checkoutStep(cart, options)` (CORE-41) + `deliveryStepDone` (CORE-35) | ขยาย — ใช้เป็นปลายทางของทุก step ที่ใช้ไม่ได้ |
| รอ server action ใน e2e | `waitForServerAction`, `isAddToCartBody`, `addToCartFromPdp` ใน `e2e/support/server-action.ts` (CORE-43) | ใช้ตามเดิม — ไม่เขียน helper ใหม่ |
| หาสินค้า seed ผ่าน admin API | `GET /admin/products?handle=<handle>` | ใช้ตามเดิม |

### Data model / Workflows / API routes
none

### Business rules
102. (CORE-44 — qa #278 D-2, O-1) หน้า `/cart`: (a) ที่ ≥ 1024px (`small`) คอลัมน์สรุปไม่ล้นขอบขวาเมื่อมีโค้ดส่วนลด (ราคาขีดฆ่า + ราคาลด) — คอลัมน์ซ้ายของ grid หดได้ (`minmax(0,1fr)`)
     และ/หรือระยะห่างคอลัมน์ช่วง `small` ถึงก่อน `large` เล็กลง (เลือกใน PR ตามผลวัด); คอลัมน์สรุปกว้าง 360px เท่าเดิม; ค่าใน `product-price` ไม่ถูกตัด; < 1024px คงตาม CORE-42 (กฎข้อ 100a);
     (b) `product-select-button` แสดงจำนวนจริงของ line: ตัวเลือก = 1..10 และเพิ่ม `item.quantity` เมื่อ > 10 (เรียงน้อยไปมาก ไม่มีค่าซ้ำ — ตัด `<option value={1}>` ซ้ำท้ายของ starter)
     ผ่าน helper pure `cartQuantityOptions(quantity)` ใน `lib/util/` (+ unit); ~~ไม่เพิ่มเพดานจำนวนเอง (Medusa ตรวจ stock ตอนแก้จำนวน)~~
     **แก้โดยกฎข้อ 202 (CORE-N22 — owner ตัดสินใน r73 "จำกัดตามสต็อก")**: เพดาน = `min(10, inventory_quantity)` ของ variant ที่ managed/ไม่ backorder; backend ยังตรวจซ้ำ
103. (CORE-45 — qa #276 Observation 1–2; **ขยายกฎข้อ 99 และถอนข้อ "ยอมรับใน v1" ของรอบ 19**) `checkout-form` redirect ไป `?step=<checkoutStep(cart, options)>` เมื่อ:
     (a) ไม่มี `step` หรือ `step` ไม่ใช่ค่าใดใน `address`/`delivery`/`payment`/`review` แบบตรงตัว (`REVIEW`, `foo`, step ซ้ำ ถือว่าไม่รู้จัก);
     (b) `step=delivery` และ `checkoutStep` = `"address"`; (c) `step=delivery` บน cart digital-only (ไม่มีขั้น delivery); (d) `step=payment`/`review` ตามกฎข้อ 99 เดิม;
     ไม่ redirect: `step=address` ทุกกรณี และ `step=delivery` เมื่อมีที่อยู่แล้ว (รวมเมื่อ delivery เสร็จแล้ว — ลูกค้ากลับมาเปลี่ยนวิธีส่ง); ปลายทางของ redirect ต้องไม่เข้าเงื่อนไขซ้ำ (ไม่วน);
     ตัดสินด้วย helper pure `checkoutRedirectStep(step, cart, options)` (คืน step ปลายทางหรือ `null`) ใน `lib/util/digital-checkout.ts` ข้าง `checkoutStep` — ~~ไม่ยิง API เพิ่ม~~
     **(รอบ 21 แก้ถ้อยคำตามของที่ merge แล้ว #288)** `checkoutRedirectStep` ยังเป็น pure (ไม่ยิง API);
     (e) (D-1 ของ qa #288: หลังกด `submit-address-button` หน้าเด้งกลับ `step=address` เพราะ cart ที่หน้าอ่านแบบ `force-cache` ยังเป็นค่าก่อน `setAddresses`)
     `checkout-form` ตัดสินผ่าน `checkoutRedirectWithLatest(step, cart, optionsFor, loadLatest)` (`lib/util/digital-checkout.ts:74–86`): ถ้า cart จาก cache **ไม่**ต้อง redirect
     → ไม่อ่าน cart เพิ่ม; ถ้าต้อง redirect → อ่าน cart แบบ fresh (`retrieveCart(cart.id, undefined, { fresh: true })` = `cache: "no-store"`, `lib/data/cart.ts:69`) **เพิ่ม 1 ครั้ง**
     แล้วตัดสินซ้ำด้วย `checkoutRedirectStep` และ render ด้วย cart/options ล่าสุดนั้น (`checkout-form/index.tsx:46–56`); อ่าน fresh ไม่ได้ (`null`) → ใช้ผลจาก cart เดิม
104. (CORE-46 — test hygiene, nit review #281/#278, builder CORE-43) (a) `checkoutToPayment` ใน `e2e/support/stripe.ts` ใส่ตะกร้าด้วย `addToCartFromPdp` (มี `request`/`pk`/`customer` ใน argument อยู่แล้ว);
     (b) comment ใน `e2e/support/server-action.ts` (~6–8) บอกที่มาของ timeout ของ `page.waitForResponse` ตรงตามจริง — builder ตรวจกับ docs ของ Playwright เวอร์ชันที่ pin และ `playwright.config.ts`
     (ค่า default ของ `timeout` option, ผลของ `actionTimeout`/`setDefaultTimeout`) แล้วอ้าง URL ของ docs ใน comment — ห้ามเดา; ถ้าตรวจแล้วเดิมถูก ให้เพิ่ม URL อ้างอิงอย่างเดียวและบอกใน PR;
     (c) `core-19a-nav-cart-search.spec.ts` และ `core-24-pdp-quantity.spec.ts` ที่รอ action ของการเพิ่มลงตะกร้าใช้ `waitForServerAction(page, isAddToCartBody)` (หรือ `addToCartFromPdp` ถ้า test ไม่ได้ทดสอบสถานะปุ่มเอง);
     (d) e2e admin ที่ต้องการ "สินค้าใดก็ได้" ดึงสินค้า seed ด้วย handle คงที่ (`GET /admin/products?handle=<handle>`) แล้ว assert ได้ 1 รายการ — แทน `limit=1`;
     handle = สินค้าที่ `limit=1` ได้อยู่แล้วบน DB ที่ seed ใหม่ (builder ตรวจแล้วระบุใน PR — คงพฤติกรรมเดิมของ test เช่น exclusivity ของแคมเปญ group buy/flash กับสินค้านั้น)

### Acceptance criteria (follow-up รอบ 20)
- AC-138 (CORE-44, กฎข้อ 102) unit (Vitest): `cartQuantityOptions(3)` = `[1..10]`; `cartQuantityOptions(10)` = `[1..10]`; `cartQuantityOptions(99)` = `[1..10, 99]`; ทุกผลไม่มีค่าซ้ำและเรียงน้อยไปมาก;
  grep: `modules/cart/components/item/index.tsx` เรียก `cartQuantityOptions` และไม่มี `<option value={1} key={1}>` ซ้ำท้าย;
  e2e (สินค้าของ test เองที่สร้างผ่าน admin API มี stock ≥ 200 หรือ `manage_inventory: false` — ไม่ใช้ stock ของ t-shirt seed; ลบใน `afterAll`) ที่ 1024×768 และ 1280×800:
  cart ของ A แบบ 1 line จำนวน 99 และ 3 line + โค้ดส่วนลด 5% ผ่าน Store API (token ของ A) → `document.documentElement.scrollWidth ≤ viewport`, คอลัมน์ขวาของ grid
  (เพิ่ม `data-testid="cart-summary-column"` ที่ `div.relative` ใน `cart/templates/index.tsx`) มี `right ≤ viewport` และกว้าง 360px (±1), ทุก `product-price` มี `right ≤ left` ของ `cart-summary-column`
  และ `elementFromPoint` ที่จุดกลางอยู่ภายใน `product-price`; `product-select-button` ของ line จำนวน 99 มี `inputValue() === "99"`; `selectOption("2")` → `GET /store/carts/:id` (token ของ A) ได้ quantity 2;
  AC-136 (375) และ e2e เดิมของ `/cart` (`core-42`, `thai-ui-cart-order`, `core-26-cart-dropdown-total`, `core-19c-delete-button-error`) ผ่านโดยไม่แก้ locator
- AC-139 (CORE-45, กฎข้อ 103) unit (Vitest, ต่อจาก `src/ev-7c-digital-only-checkout.test.ts`): `checkoutRedirectStep` — `undefined`/`"foo"`/`"REVIEW"` + cart ไม่มีที่อยู่ → `"address"`,
  + cart มีที่อยู่ + Standard อยู่ใน `options` → `"payment"`; `"delivery"` + ไม่มีที่อยู่ → `"address"`; `"delivery"` + มีที่อยู่ (method ค้างหรือ Standard แล้ว) → `null`;
  `"delivery"` + digital-only ไม่มีที่อยู่ → `"address"`, มีที่อยู่ → `"payment"`; `"address"` + ทุก fixture → `null`; `"payment"`/`"review"` ได้ผลเดียวกับ AC-135;
  ทุก fixture cart × ทุก step ที่ทดสอบ: ถ้าผล = `s` (ไม่ใช่ `null`) แล้ว `checkoutRedirectStep(s, cart, options) === null` (ไม่วน); expectation เดิมของไฟล์ผ่านโดยไม่แก้;
  e2e: Given cart ของ A มี t-shirt ไม่มีที่อยู่ When เปิด `/th/checkout?step=delivery`, `/th/checkout`, `/th/checkout?step=foo` (แยกกัน) Then URL มี `step=address`, `shipping-first-name-input` visible
  และไม่มี `delivery-option-radio`; Given มีที่อยู่ + Standard When `/th/checkout` Then `step=payment`, When `?step=delivery` Then URL ยังเป็น `step=delivery` และ `delivery-option-radio` visible;
  Given digital-only มีที่อยู่ When `?step=delivery` Then `step=payment`; ทุกเคสมี navigation ≤ 2 (นับ `framenavigated` ของ main frame) และไม่มี request `POST /store/carts/<id>/complete`;
  regression: AC-135, AC-129, e2e `core-32-shipping-profile-filter`, `core-40-discount-action-race` (เปิด `/th/checkout`), `thai-ui-checkout`, `core-14-buy-login` (`/buy` → `/th/checkout`) ผ่าน —
  ถ้า e2e เดิมเปิด `step=delivery` บน cart ที่ไม่มีที่อยู่ ให้ตั้งที่อยู่ผ่าน Store API ใน setup ของ test นั้น (ไม่ผ่อนกฎ) และระบุใน PR;
  (รอบ 21) เคส cart ใน cache ค้าง (กฎข้อ 103e) แยกเป็น AC-141
- AC-140 (CORE-46, กฎข้อ 104) grep: ทุกไฟล์ใน `apps/storefront/e2e/**/*.ts` (รวม `support/`) ไม่มีลำดับ `getByTestId("add-product-button").click()` ตามด้วย `toBeEnabled()` ของปุ่มเดียวกันในบรรทัดถัดไป
  (ยกเว้นบรรทัดที่มี comment อ้างกฎข้อ 101a — ขยาย AC-137 ไป `support/`); `checkoutToPayment` เรียก `addToCartFromPdp`; `core-19a-nav-cart-search.spec.ts` และ `core-24-pdp-quantity.spec.ts`
  ไม่มี `headers()["next-action"]` (ใช้ `waitForServerAction`/`isAddToCartBody`); `e2e/support/server-action.ts` มี URL `playwright.dev` ใน comment เรื่อง timeout และ PR ยกข้อความจาก docs ที่ยืนยัน;
  `apps/storefront/e2e/` ไม่มี `admin/products?limit=1` และสามไฟล์ที่แก้ใช้ `handle=` พร้อม assertion จำนวน 1; `playwright.config.ts` ไม่เปลี่ยน, diff ไม่มี `waitForTimeout`;
  spec ที่แตะ (`core-19a-nav-cart-search`, `core-24-pdp-quantity`, `affiliate-admin-programs`, `group-buy-admin-detail`, `group-buy-admin-dates` และ e2e ที่เรียก `checkoutToPayment`) ผ่าน `--repeat-each=3` (CI หรือในเครื่อง 4 workers — แนบผลใน PR)

### แผนการทดสอบ (follow-up รอบ 20)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-138, AC-139 |
| e2e | AC-138 (1024/1280 + regression `/cart`), AC-139 (+ regression checkout), AC-140 (repeat 3) |
| grep | AC-138, AC-140 |

หมายเหตุ (บทเรียน train #280 — แนวปฏิบัติของ e2e ตั้งแต่รอบ 20, reviewer ตรวจใน PR ที่เพิ่ม/แก้ e2e): e2e ที่ใส่จำนวนมาก (≥ 10 ชิ้นต่อ line) หรือทำให้ stock ลด/หมด
ต้องสร้างสินค้า/variant ของตัวเองผ่าน admin API (stock ของตัวเองหรือ `manage_inventory: false`) แล้วลบใน `afterAll` — ห้ามใช้ stock ของสินค้า seed (`t-shirt`, `sweatshirt`) ที่ test อื่นใช้ร่วม
(train #280: e2e ของ CORE-42 ใส่ t-shirt ของ seed จำนวน 99 ทำให้ e2e ของ CORE-40 ที่รันใน train เดียวกันใส่ตะกร้าไม่ได้); test ที่แค่ต้องการ "สินค้าใดก็ได้" อ่านสินค้า seed ด้วย handle คงที่ (กฎข้อ 104d) ไม่ใช่ตัวแรกของรายการ

### Tasks (follow-up รอบ 20)
| ID | Task | AC | Depends |
|----|------|----|---------|
| CORE-44 | (storefront เล็ก ~130 LOC รวม test, qa #278 D-2 + O-1) หน้า `/cart`: คอลัมน์สรุปไม่ล้นที่ ≥ 1024 เมื่อมีส่วนลด + ตัวเลือกจำนวนแสดงจำนวนจริงของ line (กฎข้อ 102) — ไฟล์: `modules/cart/templates/index.tsx`, `modules/cart/components/item/index.tsx`, `lib/util/cart-quantity-options.ts` ใหม่ (+ test), e2e ใหม่ `e2e/core-44-*.spec.ts` — ☑ #287 (train #290) | AC-138 | none — **เริ่มได้** (CORE-42 ☑ #278); ∥ ทุกตัว; ชน `item/index.tsx` กับ CORE-4i (☐) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| CORE-45 | (storefront เล็ก ~150 LOC รวม test, qa #276 Observation 1–2) checkout เปิด step ที่ใช้ไม่ได้ (ไม่มี step, step ไม่รู้จัก, `delivery` ก่อนมีที่อยู่, `delivery` ของ digital-only) → ขั้นแรกที่ยังไม่เสร็จ ผ่าน `checkoutRedirectStep` (กฎข้อ 103) — ไฟล์: `lib/util/digital-checkout.ts` (+ `src/ev-7c-digital-only-checkout.test.ts`), `modules/checkout/templates/checkout-form/index.tsx`, e2e (ต่อจาก `e2e/core-41-checkout-first-step.spec.ts`) — ☑ #288 (train #291; รวม D-1 ของ qa #288 → กฎข้อ 103e) | AC-139 | none — **เริ่มได้** (CORE-41 ☑ #276); ∥ ทุกตัว; ชน `checkout-form` กับ CORE-4i/CORE-19f (☐) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| CORE-46 | (e2e test hygiene ~60 LOC, nit review #281/#278 + builder CORE-43) `checkoutToPayment` ใช้ `addToCartFromPdp`, comment timeout ของ `waitForResponse` ตาม docs, core-19a/core-24 เลือก action ด้วย `isAddToCartBody`, e2e admin ดึงสินค้า seed ด้วย handle (กฎข้อ 104) — ไฟล์: `e2e/support/{stripe,server-action}.ts`, `e2e/core-19a-nav-cart-search.spec.ts`, `e2e/core-24-pdp-quantity.spec.ts`, `e2e/affiliate-admin-programs.spec.ts`, `e2e/group-buy-admin-detail.spec.ts`, `e2e/group-buy-admin-dates.spec.ts` — ☑ #289 (train #290) | AC-140 | none — **เริ่มได้** (CORE-43 ☑ #281); ∥ ทุกตัว (CORE-44/45 สร้าง e2e ไฟล์ใหม่ ไม่ชน); ไม่บล็อก release |
(รอบ 20) CORE-44 ∥ CORE-45 ∥ CORE-46 เริ่มได้ทันที — ไม่มีตัวใดบล็อก release
(รอบ 21 สถานะ 2026-11-04) merge แล้วผ่าน merge train: CORE-44 ☑ #287, CORE-46 ☑ #289 (train #290); CORE-45 ☑ #288 (train #291)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 20)
- `ECONNRESET` ระหว่าง Playwright `request` กับ backend ตอนรัน e2e 12 workers ในเครื่อง (builder CORE-43) — CI รัน `workers: 1` (`playwright.config.ts:14`) จึงไม่เกิดใน gate;
  เกิดเฉพาะเครื่อง dev ที่ใช้ค่า default (ครึ่งหนึ่งของจำนวน core) กับ backend process เดียวแบบ dev — ไม่ใช่พฤติกรรมของ production (spec 07 มี load test แยก) และการแก้ต้องเพิ่ม retry/infra ใน test
  ซึ่งขัด CLAUDE.md ข้อ 3; แนวทาง: รันในเครื่องด้วย `--workers=4` (ค่าเดียวกับ AC-137/AC-140) — ถ้าเกิดใน CI จริงค่อยเปิด task พร้อม log
- ชื่อสินค้ายาวตัดหลายบรรทัดที่ 375 (qa #278 O-2) — ไม่ล้นและอ่านได้

### Open questions (รอบ 20)
none

## Follow-up รอบ 21 จาก review/qa (2026-11-04 — owner อนุมัติเปิด task)
ที่มา: qa #288 (`docs/evidence/core/CORE-45/REPORT.md` D-1, Observation 1), qa #287 (`CORE-44/REPORT.md` O-1, O-2), nit review #289 (CORE-46), qa #286 (`affiliate-admin-programs` — ดู spec 05 AF-20 สำหรับ O-1),
qa #285 O-1 (spec 04 GB-15 → หมายเหตุใน spec 07 Deliverables ข้อ 11) — ตรวจโค้ดบน develop `167faba`:
- `lib/util/digital-checkout.ts:50–67` `checkoutRedirectStep` ยัง pure; `:74–86` `checkoutRedirectWithLatest` อ่าน cart ล่าสุดเฉพาะเมื่อผลจาก cart เดิมบอกให้ redirect;
  `modules/checkout/templates/checkout-form/index.tsx:46–51` ส่ง `retrieveCart(cart.id, undefined, { fresh: true })` (`cache: "no-store"` — `lib/data/cart.ts:69`) → ถ้อยคำ "ไม่ยิง API เพิ่ม" ของกฎข้อ 103 ไม่ตรงแล้ว
  → **แก้ถ้อยคำในกฎข้อ 103e (ไม่มีโค้ด ไม่สร้าง task)**;
- `checkout-form/index.tsx:33` `listCartShippingMethods(cart.id)` (`lib/data/fulfillment.ts:12–26` tag `fulfillment` + `force-cache`) ไม่ถูกอ่านใหม่เมื่อ `checkoutRedirectWithLatest` อ่าน cart แบบ fresh
  (`:49` กรองรายการเดิมด้วย cart ล่าสุด) — ข้อสังเกต ไม่เปิด task (ดู "ยอมรับใน v1" ด้านล่าง);
- `modules/cart/components/item/index.tsx:72–80` ช่องชื่อสินค้าไม่มีการตัดคำ/`min-w-0`, `:121–143` ช่อง "รวม" ไม่มี `whitespace-nowrap`; `modules/common/components/line-item-price/index.tsx:23–58` แสดงราคาขีดฆ่า + ราคาลดคนละบรรทัด —
  ที่ 375 ตาม qa (ชื่อไทยปนอังกฤษ ~90 ตัว, จำนวน 99 ยอด 7 หลัก ฿1,222,221.33 → ฿1,161,110.26 พร้อมส่วนลด + อีก line จำนวน 11) ตารางกว้างเกินจอ → `product-price` ล้นขวา 10px (`scrollWidth` 385) — ยังจริง
  (ชื่อสั้นไม่ล้น = AC-136 ผ่าน);
- `item/index.tsx:20–26` `changeLineQuantity` → `actionErrorMessage(result.error, UPDATE_QUANTITY_FAILED)`; `lib/data/cart.ts:213–216` `updateLineItem` → `actionFailure(error)` ไม่ส่ง `codes`
  (`lib/util/action-result.ts:18–32` รู้จักเฉพาะ code ใน `CHECKOUT_CONFLICTS` = 409 ของ complete — `lib/util/checkout-error.ts:4–20`) → stock ไม่พอได้ `"failed"` → ข้อความทั่วไป — ยังจริง;
  Medusa: `confirmInventoryStep` ของ `@medusajs/core-flows` (เรียกจาก `updateLineItemInCartWorkflow` ผ่าน `confirmVariantInventoryWorkflow`) throw
  `MedusaError(MedusaError.Types.NOT_ALLOWED, "Some variant does not have the required inventory", MedusaError.Codes.INSUFFICIENT_INVENTORY)` (`type` = `not_allowed`, `code` = `insufficient_inventory`)
  → `errorHandler` ของ Medusa ตอบ **400** (backend `src/api/error-handler.ts:32–36` ส่ง error ที่ไม่อยู่ใน allow-list 409 ให้ handler ของ Medusa ตามเดิม);
  `FetchError` ของ js-sdk 2.22.1 เก็บแค่ message/status (comment `checkout-error.ts:2`) → จับคู่ด้วย status 400 + `code` (ถ้ามี) หรือข้อความคงที่;
  storefront ที่อื่น**ไม่มี**ตัวแยก error นี้: PDP (`modules/products/components/product-actions/index.tsx:32–33`, `:150–151`) ใช้ fallback ที่บอกเรื่อง stock อยู่แล้วกับทุก error
  (error ที่ throw จาก server action ถูกซ่อนข้อความใน production); `modules/account/components/add-variant-error/index.tsx:36` ตรวจ stock ก่อนด้วย `canPurchaseVariant` ไม่ได้อ่าน error
  → ไม่มี helper ให้ใช้ซ้ำ ต้องเพิ่มที่เดียว;
- `e2e/core-46-e2e-hygiene.unit.spec.ts:65` `not.toMatch(/timeout/i)` (ซ้ำ `core-43-e2e-hygiene.unit.spec.ts:43`) ล้มได้แค่เพราะคำว่า timeout ใน comment; `:18–30` ซ้ำ `core-43…:12–24`
  (core-46 ครอบมากกว่า: `e2e/**/*.ts` รวม `support/`); `:59` `toMatch(/toHaveLength\(1\)/)` ค้นทั้งไฟล์ — ทั้งสามไฟล์มี `toHaveLength(1)` ของ assertion อื่น
  (`group-buy-admin-detail.spec.ts:98`, `:141`, `:206`, `:214`; `affiliate-admin-programs.spec.ts:132`) → ลบ assertion ข้าง `handle=` ทิ้งก็ยังผ่าน — ยังจริง;
- `e2e/affiliate-admin-programs.spec.ts:79`, `:124`, `:128` `waitForTimeout(300)` (core-46 unit `:63` ยกเว้นไฟล์นี้ไว้) — ยังจริง;
- `e2e/core-25-pdp-option-reset.spec.ts:40`, `core-26-cart-dropdown-total.spec.ts:221`, `flash-sale-fs19.spec.ts:162` รอ response ของ action **ใดก็ได้** ที่มี `next-action` (อาจจับ action ราคา/flash ที่ PDP ยิงตอนโหลด)
  และ `flash-sale-fs19.spec.ts:43` อ่าน header เองใน route handler — ยังจริง
Out of scope: ไฟล์ e2e อื่นที่อ่าน `next-action` เอง (เช่น `core-27`, `core-19c`, `core-4h`, `payments-*` — action อื่นหรือ mock เฉพาะ ไม่ถูกรายงาน), ข้อความ error ของการเพิ่มลงตะกร้าบน PDP (บอกเรื่อง stock อยู่แล้ว)

### สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| ตรวจ stock ตอนแก้จำนวน | `updateLineItemInCartWorkflow` → `confirmVariantInventoryWorkflow` / `confirmInventoryStep` (400, `type` `not_allowed`, `code` `insufficient_inventory`) | ใช้ตามเดิม — storefront แปลงเป็นข้อความไทยเท่านั้น ไม่ตรวจ stock เอง |
| แปลงผล server action เป็นข้อความ | `actionFailure` / `actionErrorMessage` ของ CORE-4i (`lib/util/action-result.ts`) | ขยาย — เพิ่ม code ที่รู้จัก 1 ตัว |
| ตารางสินค้า | `Table` ของ starter (`@modules/common/components/ui` — ตัวแทน `@medusajs/ui` ที่ใช้ `clsx` ต่อ `className`) | ใช้ตามเดิม — CORE-47 ส่ง className แบบ breakpoint ให้ `Table`/`Table.Header`/`Table.Body`/row/cell (กฎข้อ 105) ไม่แก้ component |
| อ่าน cart แบบไม่ cache | `retrieveCart(..., { fresh: true })` (`cache: "no-store"`) | ใช้ตามเดิม (ของ #288) |
| รอ server action ใน e2e | `waitForServerAction`, `isServerAction`, `isAddToCartBody` (`e2e/support/server-action.ts`) | ใช้ตามเดิม |
| รอ animation ของ dialog ใน e2e | `locator.evaluate` + Web Animations API (`getAnimations()`), `expect(locator).toBeVisible()` ของ Playwright | ใช้ตามเดิม — ไม่เพิ่ม dependency |

### Data model / Workflows / API routes
none

### Business rules
105. (CORE-47 — qa #287 O-1; ขยายกฎข้อ 100a; **owner เลือกทาง (C) "จัดแถวใหม่สำหรับมือถือ" 2026-11-04**) **(รอบ 51: ราคารวมในบรรทัดล่างของการ์ด → ราคาต่อชิ้นตามกฎข้อ 159a — SFUI-24c)** หน้า `/cart` ที่ < 1024px (`small` ใน `apps/storefront/tailwind.config.js` = `1024px`)
     แต่ละ line item (`Item` แบบ `type="full"`) แสดงเป็นแถวแบบการ์ด อ่านได้แม้ชื่อสินค้ายาว (~90 ตัว ไทยปนอังกฤษ) และยอดรวม 7 หลักมีทศนิยมพร้อมราคาขีดฆ่า
     (ที่มา: ทางเดิม "แก้เฉพาะ className ของ cell" ของ builder `a74a496` ไม่ล้นจอแต่ที่ 375 container 327px เหลือช่องชื่อ 16px — รูป 59, จำนวน 128, รวม 108 — ชื่อยาวตัดราว 50 บรรทัด):
     (a) โครงการ์ด: รูปอยู่ซ้าย; ชื่อสินค้า (`product-title`) + ตัวเลือก (`product-variant`) ใช้ความกว้างที่เหลือทั้งหมดทางขวาของรูป และตัดคำตามปกติ (`break-words` กันคำยาวล้น —
     ไม่บังคับ `[overflow-wrap:anywhere]`); บรรทัดล่างมีปุ่มลบ (`product-delete-button`), select จำนวน (`product-select-button`) และราคารวมชิดขวา
     (`product-original-price` ขีดฆ่า + `product-price`) — ตัวเลขแต่ละค่าอยู่บรรทัดเดียว (`whitespace-nowrap` ที่ cell ของ "รวม" เฉพาะ < small) ไม่ถูกตัด/ทับ และอยู่ในจอครบ;
     ข้อความ error ของการลบ/แก้จำนวน (`cart-item-remove-error`, `product-error-message`) และ `CartFlashExceedsRemaining` อยู่ในการ์ดของ line นั้น (AC-100 ที่ 375 ยังผ่าน);
     (b) วิธีทำ: **render ครั้งเดียว** — คง `<tr>` 1 ตัวและ `<td>` 5 ตัวเดิมตามลำดับเดิม แล้วสลับ display ด้วย class breakpoint: < small `tr` เป็น `grid`
     (เช่น `grid grid-cols-[auto_minmax(0,1fr)_auto]` + วาง cell ด้วย `col-span`/`row-span`/`col-start` — เลือกใน PR) และ `td` เป็น `block`; ≥ small `small:table-row` / `small:table-cell`;
     ใน `modules/cart/templates/items.tsx` < small `Table` และ `Table.Body` เป็น `block` (`block small:table`, `block small:table-row-group`) และ `Table.Header` ซ่อน
     (`hidden small:table-header-group`) — หัวคอลัมน์ "สินค้า/จำนวน/ราคา/รวม" ไม่มีความหมายในการ์ด และ `thead` ที่ยังเป็น table-row จะกำหนดความกว้างคอลัมน์ทับ grid;
     `Table` (`@modules/common/components/ui` — `clsx` ต่อ `className` ท้าย class เดิม) รับ className ได้อยู่แล้ว ไม่ต้องแก้ `ui/index.tsx`;
     (c) **ห้าม render สองชุด** (ชุดมือถือ + ชุดตาราง ซ่อนด้วย `hidden`/`small:hidden`): testid จะซ้ำใน DOM — `toHaveCount`/`getByTestId` ของ Playwright นับ element ที่ซ่อนด้วย
     (`core-19c-delete-button-error.spec.ts:115` คาด `product-delete-button` 1 ตัวต่อแถว) และ `core-42-cart-voucher-layout.spec.ts:72–78` อ่าน `td` ทั้งหมดของแถวกับ `product-select-button` ตัวแรกใน DOM;
     testid เดิมทุกตัว (`product-row`, `product-title`, `product-variant`, `product-delete-button`, `product-select-button`, `product-error-message`, `product-unit-price`, `product-price`,
     `product-original-price`, `cart-items-header`) ต้องมี **1 ตัวต่อแถวใน DOM** และไม่แก้ locator ของ e2e เดิม;
     (d) class ของการ์ดทั้งหมดใน `Item` ใส่ผ่านเงื่อนไข `type === "full"` (`clx({...})`) — **`type="preview"` ห้ามเปลี่ยน** (`modules/cart/templates/preview.tsx` = สรุปตะกร้าใน checkout
     ซึ่งแสดงที่ < 1024 ด้วย) DOM/class ของ preview ต้องเท่าเดิม;
     (e) ≥ 1024 (`small:`) layout ตารางเหมือนเดิมทุกพิกเซล: header 5 ช่อง, padding ของ th/td = `DESKTOP_BASELINE` ของ `core-42-cart-voucher-layout.spec.ts:84–88`,
     กล่องลบ/จำนวน `w-28` (112px), รูป `small:w-24`, `product-unit-price` แสดง — กฎข้อ 100a/102a และ CORE-44 (AC-138) ห้ามถอย;
     (f) **ไม่แก้** `LineItemPrice`, `LineItemOptions`, `LineItemUnitPrice`, `DeleteButton`, `CartItemSelect` (ใช้ร่วมกับ order/checkout/dropdown) และไม่แก้ logic
     (`changeLineQuantity`, `cartQuantityOptions`) — แตะเฉพาะ className/โครงสร้าง wrapper ใน `item/index.tsx` และ className ใน `items.tsx`;
     `SkeletonLineItem` (ตอนโหลด) คงเดิม
106. (CORE-48 — qa #287 O-2) แก้จำนวนบน `/cart` แล้ว Medusa ตอบ stock ไม่พอ → `product-error-message` แสดงข้อความไทยเฉพาะ
     `INSUFFICIENT_INVENTORY_MESSAGE` = "สินค้ามีไม่พอตามจำนวนที่เลือก กรุณาลดจำนวนแล้วลองใหม่อีกครั้ง" (ค่าคงที่ที่เดียว):
     (a) `updateLineItem` (`lib/data/cart.ts`) คืน `{ error: "INSUFFICIENT_INVENTORY" }` เมื่อ error มี status 400 **และ** (`code === "insufficient_inventory"` หรือข้อความ
     (ตัด `.` ท้าย ไม่สนตัวพิมพ์ — แบบ `normalize` ของ `checkout-error.ts:23`) = `"Some variant does not have the required inventory"`) ผ่าน helper pure ตัวเดียวใน `lib/util/`
     (เช่น `isInsufficientInventory(error)`) ที่ `actionFailure` ใช้ (ขยาย argument `codes` เดิม หรือเรียกก่อน `actionFailure` — เลือกใน PR);
     **ไม่**เพิ่มลง `CHECKOUT_CONFLICTS` (map ของ 409 ตอน complete ที่ `src/checkout-conflict-contract.test.ts:40–44` นับจำนวนให้เท่ากับ backend);
     (b) error อื่น (5xx, network, 400 อื่น) คง `UPDATE_QUANTITY_FAILED`; 401/403 คง `SIGN_IN_AGAIN_MESSAGE` (กฎข้อ 72);
     (c) หลัง error `product-select-button` แสดงจำนวนจริงของ line (Medusa ไม่แก้ line) และ error หายเมื่อแก้จำนวนสำเร็จครั้งถัดไป;
     (d) ~~ไม่ตรวจ stock ฝั่ง storefront เอง ไม่ตั้งเพดานจำนวน (กฎข้อ 102b คงเดิม)~~ **แก้โดยกฎข้อ 202 (CORE-N22 — owner ตัดสินใน r73)**: ตัวเลือกมีเพดานตามสต็อก;
         ข้อความ (a) เมื่อ backend ตอบของไม่พอยังคงไว้
107. (CORE-49 — test hygiene, nit review #289 + qa #286/#288) (a) grep test "`add-product-button` `click()` ตามด้วย `toBeEnabled()`" และการตรวจ `playwright.config.ts` อยู่ที่เดียวใน
     `e2e/core-46-e2e-hygiene.unit.spec.ts` (ครอบ `e2e/**/*.ts` รวม `support/`) — ลบตัวที่ซ้ำใน `core-43-e2e-hygiene.unit.spec.ts:12–24` และ `:43`;
     (b) การตรวจ config ห้ามเฉพาะ**การตั้งค่า** timeout: regex ของ key `timeout`, `actionTimeout`, `navigationTimeout` ที่ตามด้วย `:` (เช่น `/\b(timeout|actionTimeout|navigationTimeout)\s*:/`)
     — ครอบ `timeout`/`expect.timeout` (กฎข้อ 101b) และ `actionTimeout` (ที่ comment ของ `e2e/support/server-action.ts:8–13` อ้างว่าไม่ได้ตั้ง) โดยคำว่า timeout ใน comment ไม่ทำให้ล้ม;
     (c) assertion จำนวน 1 ของสินค้า seed (กฎข้อ 104d) ต้องอยู่ติดการดึง: ในสามไฟล์ `toHaveLength(1)` อยู่ภายใน 3 บรรทัดถัดจากบรรทัดที่มี `/admin/products?handle=` (regex หลายบรรทัด) — ไม่ค้นทั้งไฟล์;
     (d) `affiliate-admin-programs.spec.ts` ไม่มี `waitForTimeout`: `:79` (ไม่มี POST หลัง validation ล้ม) และ `:124` (ไม่มี DELETE หลัง "Keep program") ใช้ assertion ที่พิสูจน์ได้แทนการรอเวลา —
     คง `expect(requests).toEqual([])` ทันทีหลัง error แสดง และให้ assertion นับ request ของขั้นถัดไปเป็นตัวพิสูจน์ (`:89` คาด `POST` เดียว, `:132` คาด `DELETE` เดียว — request เกินจะล้มที่นั่น) พร้อม comment;
     `:128` (animation ก่อนถ่าย evidence) รอ `alertdialog` visible แล้วรอ animation ของ dialog จบ (`getAnimations({ subtree: true })` → `finished`) — builder ยืนยันในเครื่องว่าภาพ evidence ไม่ใช่ภาพกลาง transition;
     (e) `core-25-pdp-option-reset.spec.ts:40`, `core-26-cart-dropdown-total.spec.ts:221`, `flash-sale-fs19.spec.ts:162` ใช้ `waitForServerAction(page, isAddToCartBody)`;
     `flash-sale-fs19.spec.ts:43` (route handler ที่ mock action ข้อมูล flash) ใช้ `isServerAction(req, (body) => body.includes(variantId))` — พฤติกรรมของ test คงเดิม

### Acceptance criteria (follow-up รอบ 21)
- AC-141 (กฎข้อ 103e — ☑ ครอบแล้วโดย #288 ไม่มี task) unit (Vitest) `src/ev-7c-digital-only-checkout.test.ts:261–301`: Given cart จาก cache ไม่มีที่อยู่ + cart ล่าสุดมีที่อยู่ When `checkoutRedirectWithLatest("delivery", …)`
  Then `redirectStep === null`, ใช้ cart ล่าสุด และ `loadLatest` ถูกเรียก 1 ครั้ง; ไม่มี step + cart ล่าสุดพร้อมจ่าย → `"payment"`; cart ล่าสุดก็ยังไม่มีที่อยู่ → `"address"`;
  cart จาก cache ไม่ต้อง redirect → `loadLatest` ไม่ถูกเรียก; `loadLatest` คืน `null` → ใช้ผลจาก cart เดิม;
  e2e `e2e/core-41-checkout-first-step.spec.ts:206–230` (D-1): Given หน้าเปิด `/th/checkout?step=address` ขณะ cart ไม่มีที่อยู่ (cache cart ไว้) แล้วตั้งที่อยู่ผ่าน Store API ตรง (ไม่มี `revalidateTag`)
  When เปิด `?step=delivery` Then URL ยังเป็น `step=delivery`, `delivery-option-radio` visible, `shipping-first-name-input` count 0, navigation ≤ 2 และไม่มี `POST …/complete`;
  grep: `checkout-form/index.tsx` เรียก `checkoutRedirectWithLatest` และ `{ fresh: true }`
- AC-142 (CORE-47, กฎข้อ 105) e2e `e2e/core-47-cart-375-long-title.spec.ts`: Given สินค้าของ test เอง (`manage_inventory: false` ผ่าน admin API, ลบใน `afterAll` — แนวปฏิบัติรอบ 20) 2 ตัว
  ชื่อคงที่ในไฟล์ test ยาว 85–95 ตัว ที่มีทั้งอักษรไทย (`/[฀-๿]/`) และคำอังกฤษ ราคาต่อหน่วย ฿12,345.67; cart ของ A: line 1 จำนวน 99 (ยอด ≥ ฿1,000,000.00) และ line 2 จำนวน 11
  + โค้ดส่วนลด 5% ผ่าน Store API (token ของ A)
  (a) 375×812 When เปิด `/th/cart` Then `product-row` count 2; `document.documentElement.scrollWidth ≤ 375`; ทุก testid ในกฎข้อ 105c (ที่ line มี) count 1 ภายในแต่ละ `product-row`;
  ทุก `product-title`: `textContent` เท่ากับชื่อที่สร้าง, `right ≤ 375`, ความกว้าง `≥ 0.6 ×` ความกว้างของ `product-row` ของแถวนั้น
  (เหตุผล: เหลือได้แค่ช่องรูป ≤ 40% — ถ้าช่องชื่อยังอยู่แถวเดียวกับช่องจำนวน 128px + ช่องรวม ≥ 108px จะได้ ≤ ~28% ของแถว 327px; `a74a496` ได้ 16px ≈ 5%)
  และจำนวนบรรทัด `Math.round(height / lineHeight) ≤ 5` โดย `lineHeight = parseFloat(getComputedStyle(el).lineHeight)` ต้องเป็นตัวเลข (ไม่ใช่ `normal`)
  (เหตุผล: ~90 ตัวที่กว้าง ≥ 196px ได้ราว 3–4 บรรทัด เผื่อฟอนต์ไทยของเครื่อง CI กว้างกว่า 1 บรรทัด; ก่อนแก้ ~50 บรรทัด);
  ทุก `product-price` และ `product-original-price`: `left ≥ 0`, `right ≤ 375`, `elementFromPoint` ที่จุดกลางอยู่ภายใน element นั้น และ `Range` ที่ครอบเนื้อหา (`selectNodeContents`)
  มี `getClientRects().length === 1` (ตัวเลขไม่ถูกตัดบรรทัด); ราคาชิดขวา: `max(right ของ product-price, product-original-price) ≥ right ของ product-row − 2`;
  ราคา/select/ปุ่มลบอยู่บรรทัดล่าง: `top` ของ `product-price`, `product-select-button` และ `product-delete-button` `≥ bottom` ของ `product-variant` ในแถวเดียวกัน (−1px);
  `product-select-button` และ `product-delete-button` มี `elementFromPoint` ที่จุดกลางอยู่ภายใน element นั้น (`el.contains(hit)`) และ `cart-items-header` ไม่ visible;
  (b) 375 When `selectOption("2")` ที่ `product-select-button` ของแถวจำนวน 11 (หาแถวด้วย `product-row` ที่ `product-title` ตรงชื่อ) Then `inputValue() === "2"` และ `GET /store/carts/:id` (token ของ A)
  line นั้น quantity = 2 (`expect.poll`); When คลิก `product-delete-button` ของแถวเดียวกัน Then `product-row` count 1 และ Store API มี 1 line;
  (c) 1023×800 When เปิด `/th/cart` Then `getComputedStyle(product-row).display !== "table-row"` (ขอบ breakpoint เป็นการ์ด) และ `scrollWidth ≤ 1023`;
  (d) 1024×768 และ 1280×800 (cart เดียวกันก่อนข้อ b) When เปิด `/th/cart` Then `cart-items-header` มี `th` 5 ตัว visible ทั้งหมด; ทุก `product-row` `display === "table-row"`
  และ `td` ทุกตัว `display === "table-cell"`; padding ของ th/td แถวแรกเท่า `DESKTOP_BASELINE` ของ `core-42-cart-voucher-layout.spec.ts:84–88` และกล่องลบ/จำนวน
  (`product-select-button.closest("td").firstElementChild`) กว้าง 112; ลิงก์รูปกว้าง 96; `product-unit-price` visible; `scrollWidth ≤` ความกว้าง viewport;
  (e) preview ไม่เปลี่ยน: 375×812 When เปิด `/th/checkout` (cart เดียวกัน ไม่กรอกข้อมูล ไม่กดชำระ) Then ทุก `product-row` ภายใน `items-table` มี `display === "table-row"` (ถ้าที่ 375 สรุปตะกร้าถูกพับหรือหา `items-table` ไม่เจอ ให้เปิดสรุปตะกร้าก่อน ถ้าทำไม่ได้ให้ตรวจที่ 1280 แทน และเพิ่ม grep ว่า class ของการ์ดอยู่ภายใต้เงื่อนไข `type === "full"` เท่านั้น — session หลัก 2026-11-04);
  test ต้อง fail กับ develop `1c664a9` (ข้อ a: ความกว้าง/บรรทัดของ `product-title` หรือ `scrollWidth`) — แนบผลใน PR;
  e2e เดิมผ่านโดยไม่แก้ locator: `core-42-cart-voucher-layout` (AC-136, 375 + 1280), `core-44-cart-summary-qty` (AC-138, 1024/1280), `core-19c-delete-button-error` (AC-100, 1280 + 375),
  `thai-ui-cart-order`, `core-14g-action-stale-jwt`, `flash-sale-fs15`, `core-26-cart-dropdown-total`;
  qa เทียบภาพ `/th/cart` ที่ 1024 และ 1280 กับ develop (ข้อมูลเดียวกัน) ว่าไม่ต่าง และแนบภาพ 375 ชื่อยาวใน `REPORT.md`
- AC-143 (CORE-48, กฎข้อ 106) unit (Vitest): helper คืน `true` กับ `{ status: 400, message: "Some variant does not have the required inventory" }`, ข้อความเดียวกันที่มี `.` ท้าย/ตัวพิมพ์ต่าง,
  และ `{ status: 400, code: "insufficient_inventory", message: "x" }`; คืน `false` กับ 400 ข้อความอื่น, 500 ข้อความเดียวกัน, 409, `null`/`undefined`/string;
  `updateLineItem` (mock `sdk.store.cart.updateLineItem` reject ด้วย error ข้างต้น, มี JWT + cart id) → `{ error: "INSUFFICIENT_INVENTORY" }`;
  `changeLineQuantity` → `INSUFFICIENT_INVENTORY_MESSAGE` เมื่อได้ code นี้, `UPDATE_QUANTITY_FAILED` เมื่อ `"failed"`, `SIGN_IN_AGAIN_MESSAGE` เมื่อ `"unauthorized"`; `src/checkout-conflict-contract.test.ts` ผ่านโดยไม่แก้;
  e2e ที่ 1280×800 และ 375×812: Given สินค้าของ test เอง `manage_inventory: true` stock 5 (location ของ seed, ลบใน `afterAll`), cart ของ A จำนวน 1 ผ่าน Store API When `/th/cart` → `selectOption("10")` ของ `product-select-button`
  Then `product-error-message` visible, `textContent` เท่ากับ `INSUFFICIENT_INVENTORY_MESSAGE` และตรง `/[฀-๿]/`, `product-select-button` `inputValue() === "1"`,
  `GET /store/carts/:id` (token ของ A) quantity = 1; When `selectOption("3")` Then `product-error-message` count 0 (หรือว่าง) และ quantity = 3 — e2e นี้ยืนยันข้อความ/สถานะจริงของ Medusa 2.22.1 ที่ pin
  (ถ้าไม่ตรงให้หยุดรายงาน ไม่เดา); AC-138 และ `core-19c-delete-button-error` ผ่าน
- ☑ AC-144 (CORE-49, กฎข้อ 107) grep/unit (Playwright `unit` project): `core-43-e2e-hygiene.unit.spec.ts` ไม่มี `add-product-button").click()` และไม่อ่าน `playwright.config.ts`; `core-46-e2e-hygiene.unit.spec.ts` มีทั้งสอง;
  regex ของ config ผ่านกับ `playwright.config.ts` ปัจจุบัน และ PR แนบผล mutation: เพิ่ม comment ที่มีคำว่า timeout → ยังผ่าน, เพิ่ม `timeout: 1`, `actionTimeout: 1` หรือ `expect: { timeout: 1 }` → ล้ม;
  ลบ `toHaveLength(1)` ที่อยู่ถัดจาก `handle=` ในไฟล์ใดไฟล์หนึ่งของสามไฟล์ → test ของกฎข้อ 104d ล้ม (แนบผลใน PR); `affiliate-admin-programs.spec.ts` ไม่มี `waitForTimeout` และอยู่ในรายการไฟล์ที่ตรวจ
  `waitForTimeout` ของ core-46 (ลบ comment ยกเว้นที่ `:63`); `core-25-pdp-option-reset.spec.ts`, `core-26-cart-dropdown-total.spec.ts`, `flash-sale-fs19.spec.ts` ไม่มี `headers()["next-action"]` และมี
  `waitForServerAction(page, isAddToCartBody)` (fs19 มี `isServerAction(` ด้วย); `playwright.config.ts` ไม่เปลี่ยน; diff ไม่มี `waitForTimeout`;
  e2e `affiliate-admin-programs`, `core-25-pdp-option-reset`, `core-26-cart-dropdown-total`, `flash-sale-fs19` ผ่าน `--repeat-each=3` (CI หรือในเครื่อง 4 workers — แนบผลใน PR)

### แผนการทดสอบ (follow-up รอบ 21)
| ระดับ | AC |
|------|----|
| unit (Vitest) | AC-141 (มีแล้ว), AC-143 |
| unit (Playwright `unit` project, grep) | AC-144 |
| e2e | AC-141 (มีแล้ว), AC-142 (375 + 1023 + regression 1024/1280 + preview ใน checkout 375), AC-143 (1280/375), AC-144 (repeat 3) |

### Tasks (follow-up รอบ 21)
| ID | Task | ไฟล์ที่แตะ | ขนาด | Viewport | AC | Depends |
|----|------|------|------|------|----|---------|
| CORE-47 | (storefront, qa #287 O-1; **owner เลือกทาง (C) 2026-11-04** แทนทางเดิม "แก้เฉพาะ className ของ cell" — `a74a496` ไม่ล้นแต่ช่องชื่อเหลือ 16px) `/cart` ที่ < 1024 แต่ละ line เป็นแถวแบบการ์ด: รูปซ้าย, ชื่อ + ตัวเลือกใช้ความกว้างที่เหลือ, บรรทัดล่างปุ่มลบ + select จำนวน + ราคารวมชิดขวาไม่ตัดตัวเลข; ≥ 1024 ตารางเดิมทุกพิกเซล; `type="preview"` ไม่เปลี่ยน (กฎข้อ 105) | `modules/cart/components/item/index.tsx` (className แบบ breakpoint ของ `tr`/`td` + wrapper เฉพาะ `type === "full"`), `modules/cart/templates/items.tsx` (className ของ `Table`/`Table.Header`/`Table.Body`), e2e ใหม่ `e2e/core-47-cart-375-long-title.spec.ts` — ☑ #298 (train #299) | ~150 LOC รวม e2e | 375×812, 1023×800 (+ regression 1024×768, 1280×800) | AC-142 | none — **เริ่มได้**; ∥ ทุกตัว; ชน `item/index.tsx` กับ CORE-48 (และ CORE-4i ☐) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| CORE-48 | (storefront, qa #287 O-2) แก้จำนวนเกิน stock → ข้อความไทยว่าสินค้าไม่พอ แทนข้อความทั่วไป (กฎข้อ 106) | `lib/data/cart.ts` (`updateLineItem`), helper ใหม่ใน `lib/util/` (+ unit Vitest ใน `src/`), `modules/cart/components/item/index.tsx` (`changeLineQuantity` + ค่าคงที่ข้อความ), e2e ใหม่ `e2e/core-48-cart-insufficient-stock.spec.ts` — ☑ #300 (train #307) | ~130 LOC รวม test | 1280×800, 375×812 | AC-143 | none — **เริ่มได้** (CORE-4i-a ☑, CORE-44 ☑ #287); ∥ ทุกตัว; ชน `item/index.tsx` กับ CORE-47/CORE-4i และ `lib/data/cart.ts` กับ CORE-4i (☐) ตัวที่ merge ทีหลัง rebase; ไม่บล็อก release |
| CORE-49 | (e2e test hygiene, nit review #289 + qa #286/#288) รวม grep test ไว้ที่ core-46, regex config เฉพาะ key timeout, `toHaveLength(1)` ติด `handle=`, ตัด `waitForTimeout` ของ affiliate-admin-programs, core-25/core-26/fs19 ใช้ `waitForServerAction`/`isServerAction` (กฎข้อ 107) | `e2e/core-46-e2e-hygiene.unit.spec.ts`, `e2e/core-43-e2e-hygiene.unit.spec.ts`, `e2e/affiliate-admin-programs.spec.ts`, `e2e/core-25-pdp-option-reset.spec.ts`, `e2e/core-26-cart-dropdown-total.spec.ts`, `e2e/flash-sale-fs19.spec.ts` — ☑ #312 | ~70 LOC | ไม่มี UI ใหม่ (e2e เดิมรันที่ viewport เดิมของแต่ละไฟล์) | AC-144 | none — **เริ่มได้** (CORE-46 ☑ #289); ∥ ทุกตัว (ไม่มี task อื่นแตะไฟล์เหล่านี้); ไม่บล็อก release |
(รอบ 21) CORE-47 ∥ CORE-48 ∥ CORE-49 เริ่มได้ทันที (และ ∥ AF-20 ของ spec 05) — ไม่มีตัวใดบล็อก release; CORE-47 กับ CORE-48 แตะ `item/index.tsx` คนละส่วน (CORE-47 = className/JSX ของแถว, CORE-48 = `changeLineQuantity` + ค่าคงที่ข้อความ) ตัวที่ merge ทีหลัง rebase

### ยอมรับใน v1 / ไม่เปิด task (รอบ 21)
- กฎข้อ 103 "ไม่ยิง API เพิ่ม" → แก้ถ้อยคำเป็นกฎข้อ 103e + AC-141 (ครอบโดย test ที่ merge แล้วใน #288) — ไม่มีโค้ด
- รายการ shipping option ใน `checkout-form/index.tsx:33` มาจาก cache tag `fulfillment` ของ request ก่อนหน้า (ไม่ถูกอ่านใหม่ตอนอ่าน cart แบบ fresh ของกฎข้อ 103e):
  **ไม่มีผลตอนนี้** — seed มี service zone เดียวทั้งประเทศ (`apps/backend/src/scripts/seed.ts:246` geo zone `country` = TH) option จึงไม่ขึ้นกับที่อยู่ และ e2e D-1 (`core-41-checkout-first-step.spec.ts:220–227`)
  ที่ cache หน้าไว้ตอนยังไม่มีที่อยู่ก็ยังเห็น `delivery-option-radio` หลังตั้งที่อยู่; mutation ของ cart ใน storefront revalidate tag `fulfillment` พร้อม `carts` อยู่แล้ว (`lib/data/cart.ts:134–135`, `:222–223`)
  — ถ้าเพิ่ม service zone/geo zone ระดับจังหวัดหรือ option ที่ขึ้นกับที่อยู่ ให้ task นั้นอ่านรายการ option แบบ fresh คู่กับ cart ใน `checkoutRedirectWithLatest`
- (qa #288 Observation 1) ตอนรัน e2e 12 workers ในเครื่อง (load average 32–63) กด `checkout-button` บน `/th/cart` แล้วบางครั้งไม่ย้ายหน้าภายใน 30 วินาที (RSC ของ `?step=address` ตอบ 200 แต่ router ไม่ย้าย);
  ที่ 8 workers ไม่เกิด — CI รัน `workers: 1` (`playwright.config.ts:14`) จึงไม่อยู่ใน gate และเป็นอาการเดียวกับ `ECONNRESET` ของรอบ 20 (เครื่องโหลดเกิน ไม่ใช่พฤติกรรมของ production);
  แนวทาง: รันในเครื่องด้วย `--workers=4` ถ้าเกิดใน CI หรือที่ ≤ 4 workers ค่อยเปิด task สอบสวนพร้อม trace
- (qa #285 O-1) `medusa start` (NODE_ENV=production) ตั้ง session cookie ของ admin เป็น `Secure` → login admin ผ่าน http ที่ไม่ใช่ localhost ไม่ติด — เป็นพฤติกรรมตั้งใจของ Medusa;
  บันทึกเป็นข้อกำหนดของ prod ใน spec 07 Deliverables ข้อ 11 (spec 07 ยังไม่เคยระบุ)

### Open questions (รอบ 21)
none

## Follow-up รอบ 23 จาก review/qa (2026-11-05 — owner อนุมัติให้ทำรอบถัดไป)
ที่มา: qa CORE-47 #298 (`docs/evidence/core/CORE-47/REPORT.md` O-1), qa AF-20 #295 (`docs/evidence/affiliate/AF-20/REPORT.md` O-1, O-2), nit review #295 (AF-20) และ #298 (CORE-47)
— merge แล้วผ่าน train #299: CORE-47 #298, AF-20 #295 (spec 05); ตรวจโค้ดบน develop `a349676` (path ย่อจาก `apps/storefront/`):
- `src/modules/layout/templates/nav/index.tsx:17–58`: nav เป็น 3 คอลัมน์ — ซ้าย `nav-menu-button` (`flex-1 basis-0`), กลาง `nav-store-link` (`txt-compact-xlarge-plus uppercase`, ไม่มี `whitespace-nowrap`),
  ขวา `nav-search-button` + (`hidden small:flex` บัญชี) + `nav-cart-link` ใน `gap-x-6` (`flex-1 basis-0`); `content-container` = `px-6` (`src/styles/globals.css:54–56`) → ที่ 320 เหลือ 272px
  ให้ทั้งสามคอลัมน์; `nav-cart-link` (`src/modules/layout/components/cart-dropdown/index.tsx:112–116`, ข้อความ `ตะกร้า (${totalItems})`) ไม่มี `whitespace-nowrap` → "ตะกร้า (116)" ตัด 2 บรรทัด
  เกือบชนไอคอนค้นหา (qa #298 O-1) และชื่อร้าน "ร้านค้าของเรา" ชิดไอคอนค้นหา (qa #295 O-2) — ยังจริง
- `e2e/core-42-cart-voucher-layout.spec.ts:84–88` และ `e2e/core-47-cart-375-long-title.spec.ts:29–34` มี `DESKTOP_BASELINE` ค่าเดียวกันสองชุด (comment `:29` บอกว่าคัดลอกเพราะ import ไฟล์ spec จะลงทะเบียน test ซ้ำ)
  — ผู้ใช้ 2 ที่แล้ว → ย้ายไป `e2e/support/` — ยังจริง
- `e2e/support/affiliate.ts:13–20` `createActiveAffiliate(request, admin, prefix?, email?, name?, code?)` optional แบบตำแหน่ง 4 ตัว ผู้เรียก 20 จุดใน 10 ไฟล์
  (`affiliate-header-overflow.spec.ts:120–127` ต้องส่ง `undefined` แทน email) — ยังจริง;
  `e2e/affiliate-header-overflow.spec.ts:92–99` `longCode()` สุ่ม a-z (`letters`) ความกว้างของรหัสจึงต่างกันทุกรอบ (`w` กับ `i`) — ยังจริง;
  `:11` `test.use({ evidenceTarget: { …, taskId: "AF-19" } })` ระดับไฟล์ครอบ describe ของ AC-52 (AF-20, `:111–160`) ด้วย — ยังจริง (test ของ AF-20 ไม่เรียก `evidence()` จึงยังไม่มีไฟล์ผิดโฟลเดอร์)
- CORE-49 (☐ — ไม่อยู่ในรายการงานที่กำลังทำของ session หลัก 2026-11-05) แตะ `core-43/core-46-e2e-hygiene.unit.spec.ts`, `affiliate-admin-programs`, `core-25`, `core-26`, `flash-sale-fs19` — **ไม่มีไฟล์ซ้ำ**กับรายการข้างบน แต่รวมแล้ว diff เกิน ~200 LOC
  และขอบเขตต่างกัน (CORE-49 = รอเงื่อนไขจริง; รายการนี้ = ของกลาง/API ของ helper) → **เปิดเป็น task ใหม่ CORE-51** ไม่ขยาย CORE-49
Out of scope: เปลี่ยนข้อความ/ไอคอนของ nav (คง "เมนู", ชื่อร้าน, "ตะกร้า (n)" ตาม ADR-014), nav ที่ ≥ 1024, header ของ affiliate portal

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 23)
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| nav ของร้าน | `Nav` ของ Medusa Next.js Starter (`templates/nav`) + Tailwind | ขยาย — แก้ className แบบ breakpoint `< small` เท่านั้น ไม่เพิ่ม component |
| วัด layout ใน e2e | Playwright `boundingBox`, `evaluate` + `Range.getClientRects` (แบบ AC-142) | ใช้ตามเดิม |
| ของกลาง e2e | `e2e/support/*` | ขยาย — เพิ่มไฟล์ค่าคงที่ของ layout cart |

### Data model / Workflows / API routes
none

### Business rules (รอบ 23)
108. (CORE-50 — qa #298 O-1 + qa #295 O-2) nav ที่ < 1024px (`small`) ตั้งแต่ 320px:
     (a) `nav-menu-button`, `nav-store-link`, `nav-search-button`, `nav-cart-link` ไม่ทับกัน — ระยะแนวนอนระหว่างตัวที่ติดกัน ≥ 8px และทุกตัวอยู่ใน `[0, viewport]`;
     (b) `nav-cart-link` และ `nav-store-link` อยู่บรรทัดเดียว (`whitespace-nowrap`) และชื่อร้านแสดงครบ (ไม่ตัดด้วย `truncate`/ellipsis) แม้ตะกร้ามี 3 หลัก; ความสูง header คง `h-16`;
     (c) วิธีทำเลือกใน PR ตามผลวัด เฉพาะ class `< small` (เช่น `gap-x-6` → `gap-x-3`, ขนาดตัวอักษรชื่อร้านเล็กลง, `min-w-0`/`shrink-0` ของคอลัมน์, padding ของ `content-container` ภายใน nav) —
         **ห้าม render สองชุด** (testid ซ้ำ — กฎข้อ 105c) และไม่เปลี่ยนข้อความ; ถ้าที่ 320 ทำ (a)+(b) พร้อมกันไม่ได้โดยไม่เปลี่ยนข้อความ ให้หยุดรายงาน planner (owner ตัดสินเรื่องข้อความ/ไอคอน);
     (d) ≥ 1024 เหมือนเดิม: ชื่อร้านอยู่กึ่งกลาง viewport, `nav-account-link` แสดง, class `small:` เดิมไม่เปลี่ยน
109. (CORE-51 — test hygiene, nit review #295/#298) (a) `DESKTOP_BASELINE` อยู่ที่ `e2e/support/cart-layout.ts` (ใหม่) ไฟล์เดียว — `core-42-cart-voucher-layout.spec.ts`
     และ `core-47-cart-375-long-title.spec.ts` import (ลบ comment "คัดลอก" ที่ core-47 `:29`) ค่าเท่าเดิม;
     (b) `createActiveAffiliate(request, admin, options?)` รับ `{ prefix?, email?, name?, code? }` ค่า default เท่าเดิม (`prefix` = `"e2e-af2"`, `name` = `` `E2E ${prefix}` ``, `code` = `<prefix>-<สุ่ม>`, `email` = `<code>@example.com`)
         ผู้เรียกทุกจุดเปลี่ยนเป็น object (ไม่ส่ง `undefined` แทนตำแหน่ง);
     (c) `longCode()` ใน `affiliate-header-overflow.spec.ts` ไม่สุ่มตัวอักษร: ส่วนที่ต่างกันต่อรอบเป็นตัวเลขเท่านั้น (เช่น timestamp ฐาน 10) ตัวอักษรที่เหลือคงที่ ยาว 32 ตัว มี `-` ≥ 3 ตัว
         และผ่าน regex ของ register เดิม — ความกว้างของรหัสคงที่ทุกรอบ;
     (d) describe ของ AC-52 (AF-20) ใน `affiliate-header-overflow.spec.ts` ตั้ง `evidenceTarget` เป็น `{ feature: "affiliate", taskId: "AF-20" }` ของตัวเอง (AC-51 คง AF-19);
         ไม่เพิ่มการเรียก `evidence()` (โฟลเดอร์ AF-20 มีภาพครบงบ 5 รูปแล้ว)

### Acceptance criteria (follow-up รอบ 23)
- AC-145 (CORE-50, กฎข้อ 108) e2e ใหม่ `e2e/core-50-nav-narrow.spec.ts`: Given สินค้าของ test เอง (`manage_inventory: false` ผ่าน admin API, ลบใน `afterAll` — แนวปฏิบัติรอบ 20) และ cart ของ A
  จำนวนรวม 116 (ผ่าน Store API, token ของ A) When เปิด `/th` ที่ 320×640, 375×812, 639×812 และ 1023×800 Then `nav-cart-link` `textContent` ตรง `/^ตะกร้า \(116\)$/` (มีอักษรไทย `/[฀-๿]/`);
  สำหรับคู่ที่ติดกัน (`nav-menu-button`→`nav-store-link`→`nav-search-button`→`nav-cart-link`) `left ของตัวขวา − right ของตัวซ้าย ≥ 8`; ทุกตัว `left ≥ 0`, `right ≤ viewport`;
  `Range.selectNodeContents` ของ `nav-cart-link` และ `nav-store-link` มี `getClientRects().length === 1`; `nav-store-link` มี `scrollWidth ≤ clientWidth` และ `textContent` = ชื่อร้านเต็ม;
  `document.documentElement.scrollWidth ≤ viewport`; ความสูงของ `header` = 64; When 1280×800 Then `|centerX(nav-store-link) − 640| ≤ 1`, `nav-account-link` visible และระยะ/ขนาดของทั้ง 4 ตัว
  เท่ากับที่วัดบน develop `a349676` (±1px — แนบค่าใน PR); test ต้องล้มบน develop ที่ 320 (บรรทัดของ `nav-cart-link` หรือระยะ < 8);
  e2e เดิมผ่านโดยไม่แก้ locator: `core-19a-nav-cart-search` (375), `core-26-cart-dropdown-total`; qa แนบภาพ 320 ใน `REPORT.md`
- AC-146 (CORE-51, กฎข้อ 109) grep/unit (Playwright `unit` project, ต่อจาก `core-46-e2e-hygiene.unit.spec.ts`): ใน `e2e/**/*.ts` มี `DESKTOP_BASELINE = {` เฉพาะ `e2e/support/cart-layout.ts`
  และสองไฟล์ cart import จากที่นั่น; ทุกการเรียก `createActiveAffiliate(` (regex หลายบรรทัด) มีอาร์กิวเมนต์ไม่เกิน 3 ตัวและตัวที่ 3 (ถ้ามี) ขึ้นต้นด้วย `{`; `affiliate-header-overflow.spec.ts`
  ไม่มี `letters(` ใน `longCode` และมี `taskId: "AF-20"`; ใน test ของ AC-52 assertion ใหม่ `code.replace(/\d/g, "0")` เท่ากับค่าคงที่ในไฟล์; `pnpm --filter storefront typecheck` (หรือ `pnpm typecheck`) ผ่าน;
  e2e `core-42-cart-voucher-layout`, `core-47-cart-375-long-title`, `affiliate-header-overflow` และไฟล์ที่เรียก `createActiveAffiliate` ทั้ง 10 ไฟล์ผ่าน (CI)

### แผนการทดสอบ (follow-up รอบ 23)
| ระดับ | AC |
|------|----|
| unit (Playwright `unit` project, grep) | AC-146 |
| e2e | AC-145 (320/375/639/1023 + regression 1280), AC-146 (ไฟล์ที่แตะทั้งหมด) |

### Tasks (follow-up รอบ 23)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | Viewport | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|------|----|---------|------|
| CORE-50 | (storefront, qa #298 O-1 + qa #295 O-2) nav ที่ < 1024 ตั้งแต่ 320: ชื่อร้าน/ไอคอนค้นหา/"ตะกร้า (n)" ไม่ชิด/ทับกัน และ "ตะกร้า (n)" บรรทัดเดียว (กฎข้อ 108) | `src/modules/layout/templates/nav/index.tsx`, `src/modules/layout/components/cart-dropdown/index.tsx` (เฉพาะ className ของ `nav-cart-link`), `src/modules/layout/components/side-menu/index.tsx` (ถ้าต้องแก้ className), e2e ใหม่ `e2e/core-50-nav-narrow.spec.ts` — ☑ #309 | ~120 LOC รวม e2e | 320×640, 375×812, 639×812, 1023×800 (+ regression 1280×800) | AC-145 | none — **เริ่มได้**; ∥ ทุกตัว; ไม่บล็อก release | ไม่ชน CORE-48 (`item/index.tsx`, `cart.ts`), CORE-4i-b (`cart.ts`/`payment.ts`), ADM-* |
| CORE-51 | (e2e test hygiene, nit review #295/#298) `DESKTOP_BASELINE` ไป `e2e/support/cart-layout.ts`, `createActiveAffiliate` รับ options object, `longCode()` ความกว้างคงที่, `evidenceTarget` ของ AC-52 เป็น AF-20 (กฎข้อ 109) | `e2e/support/cart-layout.ts` (ใหม่), `e2e/core-42-cart-voucher-layout.spec.ts`, `e2e/core-47-cart-375-long-title.spec.ts`, `e2e/support/affiliate.ts`, ผู้เรียก 10 ไฟล์ (`e2e/affiliate-{admin-names,admin-payouts,admin-payout-create,header-overflow,profile-overflow,portal,portal-pages,portal-polish,tracking,last-click}.spec.ts`), `e2e/core-46-e2e-hygiene.unit.spec.ts` (grep ใหม่) — ☑ #328 | ~110 LOC (ส่วนใหญ่เปลี่ยนบรรทัดเรียก) | ไม่มี UI ใหม่ (e2e เดิมรันที่ viewport เดิม) | AC-146 | none — **เริ่มได้**; ไม่บล็อก release | **ชน ADM-8a** (แก้ข้อความเงินใน `affiliate-admin-*.spec.ts` — `affiliate-admin-{payouts,payout-create,names}`) และ ADM-8b (locator ปุ่มต่อแถวในไฟล์เดียวกัน) → ตัวที่ merge ทีหลัง rebase (เปลี่ยนเฉพาะบรรทัดเรียก); **ชน CORE-49** ที่ `core-46-e2e-hygiene.unit.spec.ts` → ตัวที่ merge ทีหลัง rebase; ไม่ชน CORE-48, CORE-4i-b |
(รอบ 23) CORE-50 ∥ CORE-51 เริ่มได้ทันที (และ ∥ ADM-10..12 ของ spec 08); CORE-47 ☑ #298 (train #299)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 23)
- (qa #298 O-2) ราคาในการ์ด `/cart` อยู่กึ่งกลางแนวตั้งเมื่อมี error/คำเตือนในแถวล่าง — ความสวยงามเล็กน้อย ไม่ทับ อ่านได้ (qa ยืนยัน) — ไม่เปิด task
- (qa #295 O-1) รหัสแนะนำ 32 ตัวที่เป็นตัวกว้าง (`w`/`m`) ถูกตัดหลัง `-` ที่ 375/320 — spec 05 กฎ 44(b) อนุญาตเมื่อรหัสกว้างเกินบรรทัด, คัดลอกได้ตรงตัว,
  และทางเลือก (ตัดกลางคำด้วย `break-all` หรือย่อตัวอักษร) อ่านยากกว่า — ปิดโดยไม่สร้าง task (บันทึกใน spec 05 รอบ 23)

### Open questions (รอบ 23)
none (คำถามของรอบนี้อยู่ที่ spec 08 Q7)

## Follow-up รอบ 26 จาก review/qa รอบ 25 (2026-11-09)
ที่มา: qa #320 (EV-7d), review #312, #314, #315, #320 — ตรวจโค้ดใน worktree `origin/develop` (path ย่อจาก `apps/storefront/`):
- `src/app/[countryCode]/(checkout)/checkout/page.tsx:18–22` กันเฉพาะ `!cart` — cart ที่ว่างจากอีกแท็บผ่าน `checkoutRedirectStep` ได้ (เพราะมีที่อยู่แล้ว) จึงถึง review และกดยืนยันไม่เกิด order
- `src/lib/data/cart.ts:462–516` `setAddresses` ไม่ตัดช่องว่างก่อนส่ง → ที่อยู่ช่องว่างล้วนบันทึกได้
- `src/modules/order/components/shipping-details/index.tsx` render ทุก order (`order-completed-template.tsx:43`, `order-details-template.tsx:51`) → order voucher มี "การจัดส่ง"/"วิธีจัดส่ง (฿0)"
- ฟอร์ม `setAddresses` เป็น `useActionState` (React reset ฟอร์มหลัง action) แต่ `shipping-country-select`/`billing-country-select` คุมด้วย state → หลัง error ค่าใน DOM กลับเป็นว่าง
- e2e/hygiene: `core-46-e2e-hygiene.unit.spec.ts:19–22`, `core-4j-e2e-hygiene.unit.spec.ts:10–22`, `core-4g-checkout-polish.spec.ts:62–63`, `core-4j-checkout-discount-address.spec.ts:65–70`, `shipping-address/index.tsx:104`
Out of scope: เปลี่ยน flow ขั้นตอน checkout, validation ฝั่ง backend ของที่อยู่ (Medusa รับช่องว่างได้ — ด่านเดียวคือ action)

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 26)
| ความต้องการ | Medusa / ไลบรารีมีให้ | ใช้ตามเดิม / ขยาย / custom |
|------|------|------|
| หน้าตะกร้าว่าง | `EmptyCartMessage` ของ starter (`empty-cart-message`) | ใช้ตามเดิม — redirect ไป `/cart` |
| ตัด "ไม่ใช้งาน" ของ section จัดส่ง | ไม่มี (starter render เสมอ) | ขยาย component เดิม |
| validation ที่อยู่ | ไม่มี (Store API รับ string อะไรก็ได้) | ขยาย `setAddresses` |

### Data model / Workflows / API routes
none

### Business rules (รอบ 26)
110. (CORE-52 — qa/review #320, review #314) (a) `/checkout` ที่ cart มี `items` ว่าง → redirect `/<countryCode>/cart`; `placeOrder` บน cart ที่ไม่มี item → redirect ไป `/<countryCode>/cart` เช่นกัน (ไม่เกิด order ไม่มีข้อความ error เงียบ);
     (b) `setAddresses` trim ช่องบังคับ (`first_name`, `last_name`, `address_1`, `postal_code`, `city` — **รายการแทนด้วย spec 09 กฎ 55 (+`address_2`, รอบ 49) และกฎ 69 (+`province`, ADR-034 รอบ 50 — SFUI-20a)**) ของ shipping และ billing (รวม path `digital_only`) — ว่างหลัง trim → คืนข้อความไทยใน `address-error-message`, ไม่เรียก `updateCart`;
     (c) `ShippingDetails` ไม่ render เมื่อ order ไม่มี `shipping_methods` (voucher ล้วน) — ทั้งหน้า confirmed และ `/account/orders/details/:id`;
     (d) หลัง `setAddresses` คืน error `shipping-country-select`/`billing-country-select` คงค่าที่ผู้ใช้เลือก (form reset ของ React ต้องไม่ล้าง) (**(d) แทนด้วย ADR-034 / spec 09 รอบ 50 กฎ 70 — ประเทศเป็น hidden `th` คงที่ (SFUI-20b); เจตนา "ค่าที่กรอกไม่หายหลัง error" ของช่องอื่นยังมีผล**);
     (e) `shipping-address/index.tsx:104` เลิก `eslint-disable` ใช้แบบ "ปรับ state เมื่อ prop เปลี่ยน" (`prevKey` ใน state เทียบระหว่าง render — review #314)
111. (CORE-53 — test hygiene, review #312/#314) (a) `setsTimeout` จับ shorthand `{ timeout }`/`{ actionTimeout }` และไม่ตัด `/*` ที่อยู่ใน string; (b) `functionBody` ใน `core-4j-e2e-hygiene` ไม่อาศัย `indexOf("):")` และไม่นับวงเล็บ/`.ok()` ใน string/comment (เขียนใหม่หรือใช้ `typescript` ที่มีอยู่ — ไม่เพิ่ม dependency);
     (c) `core-4g-checkout-polish.spec.ts` ข้อความของ cleanup รวม `await promotion.text()`; (d) `core-4j-checkout-discount-address.spec.ts` cleanup ใน `finally` ใช้ `expect.soft` (ไม่กลบ error ของ `run()`)

### Acceptance criteria (follow-up รอบ 26)
- AC-147 (CORE-52, กฎข้อ 110) e2e ใหม่ `e2e/core-52-checkout-guards.spec.ts`: Given ลูกค้าที่ checkout ถึงขั้น review (cart ใช้ได้) When ลบ item ทั้งหมดผ่าน Store API (token เจ้าของ cart) แล้ว reload `/th/checkout?step=review` Then URL = `/th/cart` และ `empty-cart-message` visible;
  When อยู่ขั้น review โดยไม่ reload แล้วลบ item ผ่าน API แล้วกดยืนยัน Then URL = `/th/cart`, `GET /store/orders` ไม่มี order ใหม่; When กรอก `shipping-city-input` เป็น `"   "` แล้วส่ง Then `address-error-message` มีอักษรไทย, URL ยังเป็น `step=address`, `GET` cart ไม่มีเมืองว่างใหม่;
  และ `shipping-country-select` `toHaveValue("th")` (ค่าที่เลือกก่อน submit — ทำซ้ำกับ `billing-country-select` บน cart digital-only) (**ขั้นนี้แทนด้วย ADR-034 / spec 09 AC-63: hidden `country_code` = `th` หลัง error — SFUI-20b**);
  Given order voucher ล้วน When เปิดหน้า confirmed และ `/th/account/orders/details/<id>` Then ไม่มี `shipping-details-heading`; Given order มีสินค้าจัดส่ง Then ยังมี `shipping-details-heading`; grep: `shipping-address/index.tsx` ไม่มี `eslint-disable`; AC-42 (spec 02), AC-111 ผ่าน
- AC-148 (CORE-53, กฎข้อ 111) unit (Playwright `unit` project): `setsTimeout("{ timeout }") === true`, `setsTimeout('const a="/*"; export default { timeout: 1 }') === true`, comment ที่มีคำว่า timeout ยัง `false` (AC-144 เดิม); `functionBody` กับ fixture function ไม่มี return type คืน body ที่ถูก และ fixture ที่ `${name}.ok()` อยู่แค่ใน comment → test AC-111 ล้ม (positive control ใน PR);
  grep: `core-4g-checkout-polish.spec.ts` บรรทัด cleanup มี `promotion.text()`, `core-4j-checkout-discount-address.spec.ts` มี `expect.soft(res.ok()`; e2e `core-4g-*`, `core-4j-*` ผ่าน

### แผนการทดสอบ (follow-up รอบ 26)
| ระดับ | AC |
|------|----|
| unit (Playwright `unit` project, grep) | AC-148 |
| e2e | AC-147 (qa แนบภาพ confirmed ของ voucher + error ที่อยู่) |

### Tasks (follow-up รอบ 26)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | Viewport | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|------|----|---------|------|
| CORE-52 | (storefront, qa #320 + review #314) checkout: ตะกร้าว่างจากอีกแท็บ → `/cart`, ที่อยู่ช่องว่างไม่ผ่าน, ไม่แสดง section จัดส่งบน order voucher, select ประเทศคงค่าหลัง error, เลิก `eslint-disable` (กฎข้อ 110) — ☑ #353 | `src/app/[countryCode]/(checkout)/checkout/page.tsx`, `src/lib/data/cart.ts` (`setAddresses`, `placeOrder`), `src/modules/order/components/shipping-details/index.tsx` (หรือ template ผู้เรียก), `src/modules/checkout/components/{shipping-address,billing_address,country-select}/index.tsx`, e2e ใหม่ | ~200 LOC รวม e2e | 1280×800, 375×812 | AC-147 | **#320 (EV-7d) merge** (แตะ `lib/data/cart.ts`, ฟอร์มที่อยู่เดียวกัน); ไม่บล็อก release | ไม่ชน ADM-*, OPS-21; ชน CORE-19f/CORE-4j ถ้ามี PR แตะ `cart.ts` อยู่ — ตัวที่ merge ทีหลัง rebase |
| CORE-53 | (e2e hygiene, nit review #312/#314) `setsTimeout`, parser `core-4j`, ข้อความ cleanup `core-4g`, cleanup `core-4j` ไม่กลบ error (กฎข้อ 111) — ☑ #358 | `e2e/core-46-e2e-hygiene.unit.spec.ts`, `e2e/core-4j-e2e-hygiene.unit.spec.ts`, `e2e/core-4g-checkout-polish.spec.ts`, `e2e/core-4j-checkout-discount-address.spec.ts` | ~60 LOC | ไม่มี UI ใหม่ | AC-148 | none — **เริ่มได้**; ∥ ทุกตัว; ไม่บล็อก release | ไม่ชน CORE-52 (คนละไฟล์) |
(รอบ 26) CORE-53 เริ่มได้ทันที; CORE-52 หลัง #320 (ปิดรอบ 26: #320 merge แล้ว CORE-52 เริ่มได้)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 26)
- (qa #309 O-1, CORE-50) ตะกร้า 4 หลักที่ 320px ระยะชื่อร้าน→ไอคอนค้นหา 5.83px < 8 — ไม่ทับ/ไม่ล้น และ ≥ 340px ได้ ≥ 15.83px (qa); กฎข้อ 108b ครอบถึง 3 หลัก และตะกร้า ≥ 1,000 ชิ้นไม่ใช่กรณีใช้งานจริงของร้าน — ไม่เปิด task

### Open questions (รอบ 26)
none

## Follow-up ปิดรอบ 26 (2026-11-09)
ที่มา: nit review #328 (CORE-51) — ตรวจโค้ดบน develop `0d1c678b`: `apps/storefront/e2e/core-46-e2e-hygiene.unit.spec.ts:147` ถ้า `function longCode` ไม่อยู่ใน source `indexOf` ได้ -1 แล้ว `slice` ได้สตริงว่าง `.not.toContain("letters(")` จึงผ่านเงียบ; `:113` `[\s\S]*` แบบ greedy เดินข้าม `}` ของ object ตัวแรก จึงรับ `request, admin, { a: 1 }, { b: 2 }` (tsc จับได้อยู่แล้ว)
Out of scope: แก้ `setsTimeout`/parser `core-4j`/cleanup ของ CORE-53, เปลี่ยน signature ของ `createActiveAffiliate`

### สิ่งที่ Medusa มีให้อยู่แล้ว
none (grep test ใน e2e ของเราเอง)

### Business rules (ปิดรอบ 26)
112. (CORE-54 — nit review #328) `e2e/core-46-e2e-hygiene.unit.spec.ts`: (a) test AC-146 (กฎข้อ 109c) ต้องล้มเมื่อหา body ของ `longCode` ไม่เจอ ไม่ผ่านเงียบ; (b) ตัวตรวจอาร์กิวเมนต์ของ `createActiveAffiliate` ปฏิเสธอาร์กิวเมนต์ตัวที่ 4 แม้ตัวสุดท้ายเป็น object

### Acceptance criteria (ปิดรอบ 26)
- AC-149 (CORE-54, กฎข้อ 112) unit (Playwright project `unit`, ไฟล์เดียวกัน): helper หา body ของ `longCode` กับ source ที่ไม่มี `longCode` → throw (`expect(() => longCodeBody("const other = 1")).toThrow()` หรือชื่อเทียบเท่า), กับไฟล์จริงยังผ่าน;
  ตัวตรวจอาร์กิวเมนต์: `'request, admin, { a: 1 }, { b: 2 }'` → ไม่ผ่าน, `'request, admin, { a: { b: 1 } }'` และ `'request, await adminHeaders(request), {\n  prefix: "x",\n  name,\n}\n'` → ผ่าน; เคสเดิมของ AC-146 ผ่านโดยไม่แก้

### แผนการทดสอบ (ปิดรอบ 26)
| ระดับ | AC |
|------|----|
| unit (Playwright `unit` project) | AC-149 |

### Tasks (ปิดรอบ 26)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-54 | (e2e hygiene, nit review #328) ตัวตรวจใน `core-46-e2e-hygiene` ไม่ผ่านเงียบเมื่อหา `longCode` ไม่เจอ และไม่รับอาร์กิวเมนต์เกิน 3 ตัว (กฎข้อ 112) — ☑ #355 | `e2e/core-46-e2e-hygiene.unit.spec.ts` | ~20 LOC | AC-149 | none — **เริ่มได้**; ไม่บล็อก release | ชน CORE-53 ที่ไฟล์เดียวกัน (คนละ test) → ตัวที่ merge ทีหลัง rebase |

### Open questions (ปิดรอบ 26)
none

## Follow-up รอบ 27 จากการทดสอบจริงบน develop `84b9e610` (2026-11-10 — owner สั่งแก้)
Status: accepted (ADR-022 accepted 2026-11-10)
Goal (owner): return ที่ลูกค้าขอจากหน้าเว็บต้องรับของใน Admin ได้ — **บล็อก release v0.1.0**
อาการ: ขอคืนจาก `/th/account/orders/details/<id>/return` แล้วกด Receive items → `POST /admin/returns/:id/receive/confirm` ตอบ 500 `Cannot receive the Return at location null`, `return.location_id` เป็น null, หลังล้ม `status=received`, `received_quantity=0`, stock ไม่คืน, ปุ่มหาย, ไม่เกิด `order.return_received` และ reversal ค่าคอม (ต้นเหตุและทางเลือก: ADR-022)
Out of scope: เปิดให้ client กำหนด `location_id`, backfill return เก่า (spec 02 Q12), แก้/patch `@medusajs/core-flows`, return ที่สร้างจาก Admin

### What Medusa already gives us (รอบ 27)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| สร้าง return จาก store | `POST /store/returns` + `createAndCompleteReturnOrderWorkflow` (`input.location_id`) | ใช้ตามเดิม |
| รับ `location_id` ที่ server กำหนด | core route ส่ง `req.validatedBody` เข้า workflow และ validator ของ core ทำงานก่อน middleware ของเรา | **extend** ด้วย middleware (ADR-022 ทางเลือก ก) — ไม่สร้าง route |
| location ของ return option | `service_zone.fulfillment_set.location` ผ่าน Query | ใช้ตามเดิม (query แบบเดียวกับ CORE-21) |
| รับของ, คืน stock, event | `POST /admin/returns/:id/receive`, `/receive-items`, `/receive/confirm` + `confirmReturnReceiveWorkflow` (`order.return_received`) | ใช้ตามเดิม |
| ปุ่ม/หน้า Receive items | หน้า order ของ dashboard | ใช้ตามเดิม ไม่ override |
| reversal ค่าคอมเมื่อรับของ | subscriber `affiliate-reversal.ts` ฟัง `order.return_received` | ใช้ตามเดิม |
| ตรวจ variant มี level ที่ location | `throwIfManagedItemsNotStockedAtReturnLocation` ของ core ไม่ถูก export | **custom** ใน middleware เท่าที่จำเป็น |

### Data model
none

### Workflows
none (ใช้ workflow ของ core ทั้งหมด)

### API routes
`POST /store/returns` (auth/ownership เดิม): body เดิม ห้าม `location_id` เดิม (CORE-16); ผลใหม่คือ return มี `location_id` และเพิ่ม 400 ตามกฎข้อ 113b–c

### Admin UI และ Storefront
none (ไม่แก้หน้า; ข้อความ error ของกฎข้อ 113c ใช้ fallback ไทยเดิมของหน้า return)

### Business rules (รอบ 27)
113. (CORE-55; ADR-022) `POST /store/returns`:
    (a) `return.location_id` = `service_zone.fulfillment_set.location.id` ของ return option ที่ผ่าน CORE-17/21 แล้ว — กำหนดโดย middleware `assignStoreReturnLocation` (ไฟล์ใหม่ `src/api/store/ownership/return-location.ts`, ตัวสุดท้ายของ chain) ซึ่งตั้ง `req.validatedBody.location_id`; **client กำหนดไม่ได้** `rejectStoreReturnOverrides` คงเดิม;
    (b) option ไม่มี stock location → 400 `invalid_data` ไม่สร้าง return (ข้อความคงที่ตามกฎข้อ 37) — **ถูกปฏิเสธอยู่แล้วบน develop** โดย CORE-21 (`return-shipping-option.ts:94–96`) และ core (`create-complete-return.js:86–88`) ก่อนถึง middleware ใหม่ จึงเป็นการตรวจกันไว้ (defensive) ใน `assignStoreReturnLocation` สำหรับ location ที่หายระหว่าง request เท่านั้น;
    (c) มี line ใน body ที่ `variant.manage_inventory=true` แต่ไม่มี inventory level ที่ location นั้น → 400 `invalid_data` ข้อความคงที่ `"This item cannot be returned online"` ไม่สร้าง return ไม่มี fulfillment และ `logger.warn` พร้อม `order_id`/`location_id` ให้ ops — storefront แสดง fallback ไทยเดิม (`returnErrorMessage`) ไม่เพิ่ม code ใน `RETURN_ERRORS`; ตรวจต่อ line เพราะการตรวจของ core ตอน confirm ผ่านเมื่อ line ใด line หนึ่งมี level;
    (d) ไม่ backfill (spec 02 Q12)

### Acceptance criteria (รอบ 27)
ทุกข้อ integration อยู่ใน `integration-tests/http/store-returns-receive.spec.ts` (ใหม่; ใช้ token ลูกค้าเจ้าของ order ตาม CORE-13) เว้นแต่ระบุ
- AC-150 (CORE-55, กฎข้อ 113a) Given order ของ A มี variant `manage_inventory=true` qty 2 ที่ fulfill + ship แล้ว When A `POST /store/returns` ด้วย return option ที่ seed และ 1 ชิ้น Then 200, `query.graph` ของ return ได้ `location_id` = location ของ option (ค่าเดียวกับ `fulfillments.location_id`) และ `status=requested`, `received_at=null` — **ล้มบน develop**
- AC-151 (CORE-55, กฎข้อ 113a) Given return ของ AC-150 และ stock เดิม When admin `POST /admin/returns/:id/receive` → `/receive-items` 1 ชิ้น → `/receive/confirm` Then ทั้งสามตอบ 200; `return.status=received`, `items[0].received_quantity=1`, `stocked_quantity` ของ inventory level ที่ location นั้น +1 และ `reserved_quantity` ไม่เปลี่ยน; subscriber ของ `order.return_received` ถูกเรียกด้วย `{ order_id, return_id }`;
  Given order ที่มี attribution ค่าคอม เมื่อรับของครบ Then มี entry ใหม่สถานะ `reversed` เหตุผล `returned` ยอดตามสัดส่วน (กฎ 28c ของ spec 05) — **ล้มบน develop**
- AC-152 (CORE-55, กฎข้อ 113a) Given ทุกเคส `location_id` เดิมใน `store-returns-overrides.spec.ts` (ค่าใดก็ได้ รวม `null`) When POST Then 400 `invalid_data`, ไม่มี return และ test เดิมผ่านโดยไม่แก้; unit `return-location.unit.spec.ts`: ตั้ง `req.validatedBody.location_id` จาก Query ไม่อ่าน `req.body.location_id` แล้วเรียก `next()`; chain ของ `/store/returns` จบด้วย `validateStoreReturnWindow` → `assignStoreReturnLocation`
- AC-153 (CORE-55, กฎข้อ 113b–c) Given return option ที่ fulfillment set ไม่มี link กับ location When POST Then 400 `invalid_data` และไม่มี return (test กันถอย — **ผ่านบน develop อยู่แล้ว** ไม่นับเป็น test ที่ต้อง fail ก่อน); Given variant `manage_inventory=true` ที่ไม่มี level ที่ location ของ option (order ผูกกับ level ที่ location อื่น) When POST Then 400 `invalid_data` ข้อความตามกฎข้อ 113c, ไม่มี return และไม่มี fulfillment ใหม่; Given variant `manage_inventory=false` When ขอคืนและรับของครบ Then 200, return มี `location_id`, confirm 200 และ inventory ไม่เปลี่ยน
- AC-154 (CORE-55) e2e ใหม่ `e2e/core-55-return-receive.spec.ts` (`ADMIN_UI_OPTIONS`, 1280×800, ใช้สินค้าของ test เอง `manage_inventory=true` พร้อม level ที่ location ของ return option ลบใน `afterAll`): Given A มี order ที่ fulfill + ship แล้ว When A ขอคืนผ่านหน้าเว็บ (`order-return-button` → `return-item-quantity` → `return-submit-button`, เห็น `order-return-success`) แล้ว `loginAdmin` เปิด `/app/orders/<id>` คลิก `a[href$="/orders/<id>/returns/<return_id>/receive"]` แล้วรอ POST `/admin/returns/<return_id>/receive` 200 และ POST `/admin/returns/<return_id>/receive-items` 200 — **ทั้งสอง request drawer ของ dashboard 2.22.1 ยิงเองตอนเปิด** (`order-receive-return-*.mjs`: `initiateReceiveReturn` แล้ว `addReceiveItems` ด้วยจำนวนเต็มของทุก item ใน return; แก้ถ้อยคำปิดรอบ 27 ตาม nit 3 ของ review #336 — เดิมเขียนว่ากรอกจำนวนแล้ว blur จึงยิง `/receive-items`), ตรวจ `input[name="items.0.quantity"]` มีค่า 1 (return ขอคืน 1 ชิ้น — ไม่ต้องกรอก; การแก้จำนวนแล้ว blur ยิง `/receive-items/<action_id>` ซึ่ง AC นี้ไม่ต้องใช้), คลิก `[role="dialog"] button[type="submit"]` Then POST `/receive/confirm` ตอบ 200, `GET /admin/returns/<return_id>` ได้ `status=received` และ `items[0].received_quantity=1`, stock +1, และลิงก์ `.../receive` บนหน้า order หายไป (qa บันทึก ≤ 5 รูปใน `REPORT.md`) — **ล้มบน develop**; หน้า order เป็นของ Medusa ใส่ `data-testid` ไม่ได้ จึงหา element ด้วย attribute แบบ `loginAdmin` ไม่ match ข้อความ

### Non-functional (รอบ 27)
- เพิ่ม query อ่าน 1–2 ครั้งต่อการขอคืน ไม่เพิ่ม infra; ไม่มี concurrency ใหม่ (return ยังสร้างใน workflow ของ core)

### Test plan (รอบ 27)
| ระดับ | AC |
|---|---|
| unit jest | AC-152 |
| integration http | AC-150, AC-151, AC-153 + `store-returns-overrides.spec.ts` (AC-152) |
| e2e admin + storefront | AC-154 |

TDD: เขียน integration AC-150/151, เคส variant ไม่มี level ของ AC-153 และ e2e AC-154 ให้ล้มบน develop ก่อน แล้วจึงเพิ่ม middleware (เคส option ไม่มี location ของ AC-153 ผ่านอยู่แล้ว — กฎข้อ 113b); แก้ unit เดิมที่ล็อก chain ไว้ — `return-window.unit.spec.ts:94–98` และ `src/lib/__tests__/store-ownership.unit.spec.ts:132, :200` — ให้นับ middleware ใหม่

### Tasks (รอบ 27)
| ID | Task | ไฟล์ที่แตะ (`apps/backend/` ยกเว้นระบุ) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-55 | **บล็อก release v0.1.0** — server กำหนด `location_id` ของ return จาก option + ปฏิเสธเมื่อหา location/level ไม่ได้ (กฎข้อ 113) | `src/api/store/ownership/return-location.ts` (ใหม่) + unit, `src/api/store/ownership/middlewares.ts`, `src/api/store/ownership/__tests__/return-window.unit.spec.ts`, `src/lib/__tests__/store-ownership.unit.spec.ts`, `integration-tests/http/store-returns-receive.spec.ts` (ใหม่), `apps/storefront/e2e/core-55-return-receive.spec.ts` (ใหม่; ถ้าใช้ `fulfillAndShip` ซ้ำให้ย้ายจาก `core-20-return-request.spec.ts` ไป `e2e/support/medusa.ts`) — ☑ #336 | ~350 LOC | AC-150..154 | PR spec นี้ merge + **ADR-022 accepted**; qa ผ่านปุ่มจริงก่อน merge | ไม่ชน EV-16/AF-21/ADM-20 |

### Open questions (รอบ 27)
- Q-C5 ✅ owner เลือก ADR-022 ทางเลือก ก (middleware ตั้ง `req.validatedBody.location_id` ฝั่ง server) 2026-11-10; ยืนยันแล้วว่าเป็นบั๊กของ Medusa ไม่ใช่การตั้งใจปิด

## Follow-up ปิดรอบ 27 (2026-11-10)
ที่มา: qa #336 D-1 (CORE-55) — ลูกค้าเปิดสองแท็บแล้วกดขอคืน line qty 1 พร้อมกัน → ได้ return `requested` 2 รายการ; stock ไม่เพิ่มเกิน (รับได้แค่ตัวเดียว) แต่แอดมินเจอ return ค้างที่รับของไม่ได้
ต้นเหตุ (ตรวจโค้ด 2.22.1): `createAndCompleteReturnOrderWorkflow` ไม่มี `acquireLockStep` และ step ตรวจ (`create-complete-return.js:152–155`) ไม่ตรวจจำนวน — จำนวนที่ขอคืนได้ตรวจใน Order module ตอนคำนวณ action `RETURN_ITEM`
(`@medusajs/order/dist/utils/actions/return-item.js:28–31`: `fulfilled − (return_requested + received + dismissed)` → 400 `invalid_data`) ซึ่งถูกเมื่อ request มาทีละตัว แต่สอง request ที่อ่าน order พร้อมกันผ่านทั้งคู่
Status: accepted (owner ตอบ Q-C6 = ก 2026-11-10; CORE-56 พักไว้ — owner ยังไม่สั่งทำ) · ปิดรอบ 29: owner สั่งทำ 2026-11-13 → CORE-56 ☑ #351
Out of scope: แก้/patch `@medusajs/core-flows`, override route `POST /store/returns`, return ที่สร้างจาก Admin, ล้าง return ค้างของ dev (spec 02 Q12 — admin ยกเลิกเองได้ที่หน้า order)

### What Medusa already gives us (ปิดรอบ 27)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจจำนวนที่ขอคืนได้ | Order module action `RETURN_ITEM` (`return-item.js:28–31`) — 400 `invalid_data` เมื่อเกิน | ใช้ตามเดิม — แค่ทำให้ request ของ order เดียวกันวิ่งทีละตัว |
| lock แบบกระจาย | Locking module (`Modules.LOCKING`, provider Redis ที่ใช้อยู่) — `acquire`/`release` ของ service | ใช้ตามเดิม (ไม่เพิ่ม infra) — เรียกจาก middleware |
| สร้าง return จาก store | `POST /store/returns` + `createAndCompleteReturnOrderWorkflow` | ใช้ตามเดิม — ขยายด้วย middleware ตัวสุดท้ายของ chain (Q-C6 = ก) ไม่แทน route |

### Data model / Workflows / API routes
none ใหม่ — middleware ใหม่ตัวสุดท้ายของ chain `/store/returns` (Q-C6 = ก); `POST /store/returns` ผลใหม่คือ request ที่แพ้ race ตอบ 4xx ตามกฎข้อ 114

### Business rules (ปิดรอบ 27)
114. (CORE-56 — qa #336 D-1; Q-C6 = ก owner 2026-11-10) `POST /store/returns` ของ order เดียวกันต้องไม่สร้าง return เกินจำนวนที่ขอคืนได้แม้ยิงพร้อมกัน:
    (a) request ของ order เดียวกันถูกทำทีละตัว — middleware ใหม่ (`src/api/store/ownership/return-lock.ts`) เป็นตัวสุดท้ายของ chain `/store/returns` ต่อจาก `assignStoreReturnLocation` ขอ lock ผ่าน Locking module
    แล้ว release เมื่อ response `finish` หรือ `close` (ตัวใดเกิดก่อน, release ครั้งเดียว) (lock key `store-return:<order_id>`, `ownerId` ต่อ request, TTL ≥ เวลาของ workflow) — ตัวที่ได้ lock ทีหลังเห็น `return_requested_quantity` ใหม่แล้ว Order module ปฏิเสธเอง (400 `invalid_data`);
    (b) รอ lock ไม่เกิน timeout สั้น (≤ 5 วินาที) — เกินแล้วตอบ 409 ไม่สร้าง return; error ของ Redis ไม่ถูกกลบเป็น 409 (แบบกฎข้อ 21 ของ spec 02);
    (c) release lock ทุกทาง (สำเร็จ, 4xx, 5xx, client ตัดการเชื่อมต่อ) และไม่ลบ lock ของ owner อื่น;
    (d) order คนละใบไม่รอกัน; request ที่ไม่ผ่าน middleware ก่อนหน้า (auth/ownership/option/window/location) ไม่ถือ lock

### Acceptance criteria (ปิดรอบ 27)
- AC-155 (CORE-56, กฎข้อ 114) integration http ต่อจาก `integration-tests/http/store-returns-receive.spec.ts` (token ลูกค้าเจ้าของ order): Given order ที่มี line `manage_inventory=true` qty 1 fulfill + ship แล้ว When ยิง `POST /store/returns` ขอคืน 1 ชิ้นสองครั้งพร้อมกัน (`Promise.allSettled`, ทำซ้ำ 5 รอบด้วย order ใหม่) Then ทุกรอบได้ 200 หนึ่งตัวและอีกตัว 400 `invalid_data` (หรือ 409 ตามกฎข้อ 114b) — **ล้มบน develop**, `query.graph` ของ entity `return` (filter `order_id`) มี `status=requested` 1 รายการ และ `query.graph` ของ entity `order` field `items.detail.return_requested_quantity` ของ line นั้น = 1 (field อยู่ที่ `OrderItem` ของ Order module 2.22.1 ไม่ใช่ `ReturnItem` — path เดียวกับ `src/workflows/affiliate/reverse-commission.ts:75` ซึ่งอ่าน `return_received_quantity` — คนละ field);
  Given ยิงทีละครั้ง Then ครั้งที่สอง 400 `invalid_data` (ผ่านบน develop อยู่แล้ว — กันถอย); Given order สองใบของลูกค้าคนเดียวยิงพร้อมกัน Then 200 ทั้งคู่; Given request แรกล้มด้วย 400 (เช่น option ผิด) Then request ถัดไปของ order เดียวกันได้ 200 ทันที (lock ไม่ค้าง);
  unit (`return-lock.unit.spec.ts`): lock ถูก release เมื่อ handler ถัดไป throw, เมื่อ response `finish`, และเมื่อ response `close` ก่อน `finish` (client ตัดการเชื่อมต่อ) — release ครั้งเดียวด้วย `ownerId` ของ request นั้น;
  chain ของ `/store/returns` จบด้วย `assignStoreReturnLocation` → middleware lock; AC-150..153 ยังผ่าน

### Test plan (ปิดรอบ 27)
| ระดับ | AC |
|---|---|
| integration http | AC-155 (เขียนเคสพร้อมกันให้ล้มบน develop ก่อน) |
| unit jest | AC-155 ส่วน release lock |

### Tasks (ปิดรอบ 27)
| ID | Task | ไฟล์ที่แตะ (`apps/backend/`) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-56 | (qa #336 D-1) lock ต่อ order บน `POST /store/returns` กัน return ซ้ำจากสองแท็บ ด้วย middleware (กฎข้อ 114, Q-C6 = ก) — ☑ #351 (owner สั่งทำ 2026-11-13) | `src/api/store/ownership/return-lock.ts` (ใหม่) + `__tests__/return-lock.unit.spec.ts` (ใหม่), `src/api/store/ownership/middlewares.ts`, unit ที่ล็อก chain (`return-location.unit.spec.ts:156–159`, `return-window.unit.spec.ts:94–100`, `src/lib/__tests__/store-ownership.unit.spec.ts`), `integration-tests/http/store-returns-receive.spec.ts` | ~150 LOC | AC-155 | none (PR spec รอบ 28 merge; CORE-55 ☑ #336); ไม่บล็อก release v0.1.0 | ไม่ชนงานที่เปิดอยู่ |

### Open questions (ปิดรอบ 27)
- ~~Q-C6~~ ✅ owner ตอบ ก 2026-11-10 → กฎข้อ 114a, AC-155, CORE-56 (พักไว้ — owner ยังไม่สั่งทำ; ปิดรอบ 29: ☑ #351); คำถามเดิม (CORE-56, กฎข้อ 114) กัน return ซ้ำจาก `POST /store/returns` ที่ยิงพร้อมกันด้วยทางใด:
  (ก) **[แนะนำ]** middleware ตัวสุดท้ายของ chain `/store/returns` (ต่อจาก `assignStoreReturnLocation`) ขอ lock `store-return:<order_id>` ผ่าน Locking module แล้ว release เมื่อ response `finish`/`close` — ไม่แทน route ของ core, ใช้ validation จำนวนของ Order module เดิม;
  ข้อเสีย: lock คร่อมจาก middleware ถึง route handler โดยอาศัย event ของ response (ต้อง test ทางที่ client ตัดการเชื่อมต่อ) และถ้า process ตายต้องรอ TTL
  (ข) override route `POST /store/returns` ให้เรียก workflow ของเราที่ห่อ `acquireLockStep` → `createAndCompleteReturnOrderWorkflow.runAsStep` → `releaseLockStep` (แบบ lock ของ e-voucher/affiliate) — lock อยู่ใน workflow มี compensation ชัด;
  ข้อเสีย: แทน route ของ core (ต้องคง validator/response shape เดิม, ตรวจซ้ำทุก bump) จึงต้องเขียน ADR และได้รับอนุมัติก่อน
  (ค) middleware ปฏิเสธ 409 ถ้า order มี return `requested` อยู่แล้ว (ไม่มี lock) — ง่ายที่สุดแต่ไม่ปิด race (สองแท็บผ่านการตรวจพร้อมกันได้) และห้ามขอคืน line อื่นของ order เดียวกันจนกว่าจะรับของรอบแรก
  (ง) ยอมรับใน v1 ไม่มี task — admin ยกเลิก return ที่ค้างเองที่หน้า order ของ dashboard (stock ไม่เพี้ยนตามผล qa)
- ~~Q-C7~~ ✅ owner ตอบ ก 2026-11-10 → กฎข้อ 81b (แก้), กฎข้อ 115, AC-156, CORE-57 ในหัวข้อ "Follow-up รอบ 28" (พักไว้ — owner ยังไม่สั่งทำ; ปิดรอบ 29: ☑ #352); คำถามเดิม (ค่าส่ง — จาก qa รอบ 27) ราคาเดียวกันแสดงสองค่า: ขั้นเลือกวิธีจัดส่งแสดงราคา option ฿10 (รวม VAT) แต่ `cart-totals` แถว "ค่าจัดส่ง" แสดง `shipping_subtotal` ฿9.35 (ก่อน VAT — ตามกฎข้อ 81b ที่ให้ทุกแถวใช้ฐานก่อนภาษีแล้วบวก `tax_total` ให้รวมได้ `total`) ลูกค้าอาจคิดว่าราคาไม่ตรง:
  (ก) **[แนะนำ]** แถวยอดรวมใช้ฐานรวม VAT ทั้งชุด: `item_total` ("ยอดรวมสินค้า (รวม VAT)" แบบกฎข้อ 81a), ส่วนลด `discount_total`, ค่าจัดส่ง `shipping_total` (฿10) และแถว "รวม VAT แล้ว" `tax_total` เป็นข้อมูลไม่บวกซ้ำ — แก้กฎข้อ 81b, task storefront เล็ก (`cart-totals` + e2e ยอดรวม) ~80 LOC;
  (ข) คงตัวเลขเดิม เปลี่ยนป้ายเป็น "ค่าจัดส่ง (ก่อน VAT)" และป้ายขั้นจัดส่งบอกว่า "รวม VAT" — งานน้อยแต่ลูกค้ายังเห็นสองตัวเลข;
  (ค) คงเดิม — ตัดสินพร้อม Q-F1 (ราคาค่าส่งจริง) ใน go-live checklist

## Follow-up รอบ 28 (2026-11-10 — เอกสารล้วน: บันทึกคำตัดสินของ owner)
ที่มา: owner ตอบ "ตามที่แนะนำ" ทุกข้อ — Q-C6 = ก (หัวข้อปิดรอบ 27 → accepted), Q-C7 = ก (หัวข้อนี้) **แต่สั่งว่ายังไม่ต้องทำตอนนี้** → CORE-56 และ CORE-57 พักไว้ ไม่บล็อก release v0.1.0 (ปิดรอบ 29: owner สั่งทำ 2026-11-13 → CORE-56 ☑ #351, CORE-57 ☑ #352)
Status: accepted (CORE-57 พักไว้ — owner ยังไม่สั่งทำ) · ปิดรอบ 29: owner สั่งทำ 2026-11-13 → CORE-57 ☑ #352
Out of scope: dropdown ของตะกร้า (กฎข้อ 81a คงเดิม), ราคาค่าส่งจริง (Q-F1 — go-live checklist), ~~หน้า order ในบัญชีลูกค้า (`order-summary` — ไม่ใช้ `cart-totals`)~~ (**ถอดในรอบ 51** — หน้ารายละเอียดคำสั่งซื้อใช้ `CartTotals` ตามกฎข้อ 158, SFUI-24a), credit line/gift card (v1 ไม่มี)

### What Medusa already gives us (รอบ 28)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ยอดรวมแบบรวม VAT ของ cart/order | `decorateCartTotals` ของ `@medusajs/utils` 2.22.1 (`dist/totals/cart/index.js`): `original_item_total` (Σ `item.original_total` — รวม VAT ก่อนส่วนลด), `item_total` (Σ `item.total` — รวม VAT **หลังหักส่วนลดแล้ว**), `discount_total` (รวม VAT, **รวมส่วนลดของ line และของ shipping method**), `original_shipping_total` (รวม VAT ก่อนส่วนลดค่าส่ง), `shipping_total` (รวม VAT หลังส่วนลดค่าส่ง), `tax_total`, `total` = `subtotal + tax_total − discount_subtotal − credit_line_total` | ใช้ตามเดิม — ทุก field อยู่ใน `defaultStoreCartFields` และ default ของ store order (`api/store/{carts,orders}/query-config.js`) ไม่ต้องเพิ่ม `fields` ใน `retrieveCart`/`retrieveOrder` |
| แสดงยอดรวม | `cart-totals` ของ Medusa Next.js Starter (ใช้ที่ `/cart`, checkout summary, order-completed) | ขยาย — เปลี่ยน field/ป้ายของแถว (กฎข้อ 115) |

### Data model / Workflows / API routes
none

### Business rules (รอบ 28)
115. (CORE-57 — Q-C7 = ก owner 2026-11-10; แทนฐาน "ก่อนภาษี" ของกฎข้อ 81b) **(แทนด้วยกฎข้อ 158 — รอบ 51, owner 2026-11-29; มีผลจน SFUI-24a merge)** `cart-totals` (`modules/common/components/cart-totals/index.tsx` — ทั้ง `/cart`, checkout และหน้า order-completed ที่ส่ง `order`) แสดงทุกแถวด้วยฐาน**รวม VAT** และไม่คำนวณยอดเอง (กฎข้อ 81):
    (a) แถวและ field (ตรวจกับ 2.22.1 แล้ว — ดูตารางข้างบน; `data-testid` และ `data-value` = ค่าของ field คงชื่อเดิม):
        "ยอดรวมสินค้า (รวม VAT)" `cart-subtotal` = `original_item_total`; "ส่วนลด" `cart-discount` = `discount_total` แสดงเมื่อ > 0 และเป็นยอดลบ;
        "ค่าจัดส่ง" `cart-shipping` = `original_shipping_total` (= ราคา option ที่ขั้นเลือกวิธีจัดส่งแสดง เช่น ฿10); "รวม VAT แล้ว" `cart-taxes` = `tax_total` เป็นข้อมูล**ไม่บวกซ้ำ**; "ยอดรวมทั้งสิ้น" `cart-total` = `total`;
    (b) แถวที่บวก/ลบรวมได้ยอดสุทธิ: `original_item_total − discount_total + original_shipping_total = total` (±0.01; `credit_line_total` = 0 ใน v1) —
        **ไม่ใช้ `item_total`/`shipping_total` ตามถ้อยคำของตัวเลือก ก ตรงตัว** เพราะใน 2.22.1 ทั้งสองหักส่วนลดแล้ว แต่ `discount_total` รวมส่วนลดเดียวกันอีก จะหักซ้ำเมื่อมีโปรโมชัน/flash (เช่นเคส AC-117)
        หรือส่วนลดค่าส่ง; เมื่อไม่มีส่วนลด ค่าเท่ากัน (`original_item_total = item_total`, `original_shipping_total = shipping_total`) ตรงตามเจตนาของ owner;
    (c) cart digital-only (spec 02 กฎข้อ 28a) ยังซ่อนแถวค่าจัดส่งเมื่อไม่มีค่าจัดส่งเก็บจริง — เงื่อนไขใช้ `original_shipping_total` แทน `shipping_subtotal`; ป้ายแถวสินค้าเป็น "ยอดรวมสินค้า (รวม VAT)" ทุกกรณี (**แก้รอบ 31, Q-C8 = ก owner 2026-11-13**: เมื่อ `discount_total > 0` ใช้ป้ายตามกฎข้อ 118 — ตัวเลข/field คงเดิม) —
        ใน `cart-totals` ไม่มีคำ "ไม่รวมภาษี"/"ก่อน VAT" และ source ไม่อ้าง `item_subtotal`, `shipping_subtotal`, `discount_subtotal` หรือ `1.07`; **(รอบ 56 — owner 2026-12-02)** cart ที่ไม่ใช่ digital-only และยังไม่มีวิธีจัดส่ง แสดง "คำนวณในขั้นถัดไป" แทนยอด 0 ตามกฎข้อ 167;
    (d) dropdown ของตะกร้า (กฎข้อ 81a) ไม่เปลี่ยน

### Acceptance criteria (รอบ 28)
- AC-156 (CORE-57, กฎข้อ 115) unit (Vitest `renderToStaticMarkup` — ไฟล์ใหม่ `src/core-57-cart-totals.test.ts`): Given totals `{ currency_code: "thb", original_item_total: 5900, item_total: 4720, discount_total: 1180, original_shipping_total: 10, shipping_total: 10, tax_total: 309.44, total: 4730, item_subtotal: 5514.02, shipping_subtotal: 9.35 }`
  Then `cart-subtotal` `data-value="5900"`, `cart-discount` `data-value="1180"`, `cart-shipping` `data-value="10"`, `cart-taxes` `data-value="309.44"`, `cart-total` `data-value="4730"`, HTML มีป้าย "ยอดรวมสินค้า (รวม VAT)" และ "รวม VAT แล้ว" และไม่มี "ไม่รวมภาษี" (**แก้รอบ 31**: fixture นี้มีส่วนลด → ป้ายแถวแรกตรวจตาม AC-159 แทน "ยอดรวมสินค้า (รวม VAT)"; assertion อื่นคงเดิม);
  Given ส่วนลดค่าส่ง (`original_shipping_total: 10, shipping_total: 0, discount_total: 10`, ไม่มีส่วนลด line) Then `cart-shipping` `data-value="10"` และ subtotal − discount + shipping = total;
  Given cart digital-only ที่ `original_shipping_total` = 0 Then ไม่มี `cart-shipping` และไม่มีคำ "ค่าจัดส่ง"; Given digital-only ที่ `original_shipping_total` = 10 Then มี `cart-shipping` `data-value="10"` (แทนเคส review #320 เดิมใน `ev-7d-digital-only-totals.test.ts` — แก้ test เดิมให้ใช้ field ใหม่);
  static (อ่าน source): `cart-totals/index.tsx` ไม่มี `item_subtotal`, `shipping_subtotal`, `discount_subtotal`, `1.07`;
  e2e (1280×800, ลูกค้า login, ใช้ shipping option ที่ seed ราคา ฿10 — **เงื่อนไข**: option นั้นใน `GET /store/shipping-options?cart_id=` มี `is_tax_inclusive: true` (จาก `is_calculated_price_tax_inclusive` ของราคา — `list-shipping-options-for-cart.js:276–277` ของ core-flows 2.22.1; seed ตั้ง `is_tax_inclusive: true` ที่ region และ currency THB) e2e assert เงื่อนไขนี้ก่อนและเทียบกับ `amount` ของ option ไม่ hardcode 10; ถ้า Q-F1 เปลี่ยน seed จนราคาค่าส่งไม่รวม VAT จะได้ `original_shipping_total` = `amount` + VAT ≠ ราคา option → ทบทวนกฎข้อ 115a ก่อน ไม่แก้ test ให้ผ่าน): Given cart ที่เลือกวิธีจัดส่งแล้ว When เปิด `/th/cart` และขั้น review ของ checkout Then `cart-shipping` `data-value` = `amount` ของ option (seed: 10) = `original_shipping_total` ของ `GET /store/carts/:id` = ราคาที่ขั้นเลือกวิธีจัดส่งแสดง (`data-value` ของ option ที่เลือก หรือ `amount` ของ option จาก API ถ้าไม่มี),
  `cart-subtotal − cart-discount + cart-shipping` = `cart-total` (±0.01) และ `cart-total` = `total` ของ API; step "/th/cart" ของ `e2e/core-26-cart-dropdown-total.spec.ts` (AC-117 — flash) ใช้สูตรเดียวกัน (ไม่บวก `cart-taxes`) และยังผ่าน; ป้ายใน `cart-totals` มีอักษรไทย (`expectThai` ของ `thai-ui-cart-order.spec.ts` ยังผ่าน)

### Non-functional (รอบ 28)
none (แสดงผลล้วน ไม่มี request เพิ่ม)

### Test plan (รอบ 28)
| ระดับ | AC |
|---|---|
| unit (Vitest) + static | AC-156 |
| e2e storefront | AC-156 (+ AC-117 step `/th/cart`, AC-42 ของ spec 02 ยังผ่าน) |

TDD: เขียน unit/e2e ของ AC-156 ให้ล้มบน develop ก่อน (ปัจจุบัน `cart-shipping` = `shipping_subtotal` 9.35)

### Tasks (รอบ 28)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-57 | (storefront เล็ก — Q-C7 = ก) `cart-totals` ใช้ฐานรวม VAT ทั้งชุด ค่าจัดส่งตรงกับราคา option (กฎข้อ 115) + `e2e/support/thai-text.ts` (`ALLOWED` = `VAT` ให้ `expectThai` ผ่านกับป้ายของกฎข้อ 115a) — ☑ #352 (owner สั่งทำ 2026-11-13) | `src/modules/common/components/cart-totals/index.tsx`, `src/core-57-cart-totals.test.ts` (ใหม่), `src/ev-7d-digital-only-totals.test.ts`, `e2e/core-26-cart-dropdown-total.spec.ts` (step `/th/cart`), e2e ใหม่ `e2e/core-57-cart-totals.spec.ts` | ~80 LOC | AC-156 | none (PR spec รอบ 28 merge); ไม่บล็อก release v0.1.0 | ∥ CORE-56 (คนละ app) |

### Open questions (รอบ 28)
none

## Follow-up รอบ 30 (2026-11-13 — เอกสารล้วน: follow-up จาก review/qa รอบ 29 #351–#363)
ที่มา: owner อนุมัติให้แปลง follow-up ของรอบ 29 เป็น spec/task (2026-11-13) — ตรวจโค้ดบน develop `8fb44d70` (path ย่อจาก `apps/storefront/`):
- `src/lib/data/cart.ts:526` `required()` ของ `addressFrom` ใช้ `String.prototype.trim()` ซึ่งไม่ตัด zero-width (`U+200B`, `U+200C`, `U+200D`, `U+2060` ไม่ใช่ white space ตาม ECMAScript; `U+FEFF` ถูกตัดอยู่แล้วแต่รวมไว้ในชุดของกฎข้อ 116a) → ช่องบังคับที่มีแค่ `U+200B` ผ่านกฎข้อ 110b แล้วบันทึกเมือง/เขตที่มองไม่เห็น (qa #353 O-1)
- `normalize` ของข้อความ error มี 3 สำเนา: `src/lib/util/checkout-error.ts:23` (export — ผู้ใช้ `empty-cart-completion.ts`), `src/lib/util/insufficient-inventory.ts:15`, `src/lib/util/group-join-error.ts:31` (มี `.trim()` เพิ่ม) (re-review #353; มีก่อน CORE-52)
- `e2e/core-4g-checkout-polish.spec.ts:91`, `:95` cleanup ใน `finally` ใช้ `expect` ธรรมดา → ลบ promotion ล้มแล้ว throw กลบ error ของ `checkout()` และข้ามการลบ campaign (review #358 — ส่วนที่กฎข้อ 111d ทำกับ `core-4j` แล้วแต่ยังไม่ทำกับ `core-4g`)
- `e2e/core-4j-e2e-hygiene.unit.spec.ts:57` นับ `request.delete(` ด้วย regex บนข้อความของ body จึงนับที่อยู่ใน comment/string ด้วย (review #358)
- `e2e/core-46-e2e-hygiene.unit.spec.ts:138` `VALID_AFFILIATE_ARGS` รับปีกกาซ้อนได้ 2 ชั้นและไม่รู้จัก string — ไม่มี comment บอกข้อจำกัด (review #355)
- ป้าย "ยอดรวมสินค้า (รวม VAT)" อยู่สองที่ด้วยตัวเลขต่างความหมาย: dropdown `src/modules/layout/components/cart-dropdown/index.tsx:211` = `item_total` (หลังส่วนลด, กฎข้อ 81a) และ `src/modules/common/components/cart-totals/index.tsx:39` = `original_item_total` (ก่อนส่วนลด, กฎข้อ 115a) — มีส่วนลดแล้วตัวเลขใต้ป้ายเดียวกันต่างกัน (qa #352) → Q-C8
- `e2e/support/thai-text.ts:8` `ALLOWED = ["VAT"]` (เพิ่มใน CORE-57 #352) ยกเว้นให้ `expectThai` ทุก test ขณะที่ ADR-014 ข้อ 4 ไม่ได้ระบุ "VAT" ไว้ชัด (review #352) → Q-C9
Status: done (CORE-58 ☑ #369, CORE-59 ☑ #367 — owner สั่งทำ 2026-11-13; Q-C8 = ก, Q-C9 = ก owner 2026-11-13 → หัวข้อ "Follow-up รอบ 31")
Out of scope: validation ฝั่ง backend ของที่อยู่ (เหมือนรอบ 26), ฟอร์มที่อยู่ในหน้าบัญชี (`/account/addresses`), ป้ายยอดรวม (ทำใน CORE-60 รอบ 31)

### What Medusa already gives us (รอบ 30)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจช่องที่อยู่ที่มองไม่เห็น | ไม่มี — Store API รับ string อะไรก็ได้ (เหมือนรอบ 26) | ขยาย `setAddresses` (กฎข้อ 110b → 116a) |
| ยอดรวมของ cart | `item_total`/`original_item_total`/`discount_total` ของ `decorateCartTotals` 2.22.1 (ตารางรอบ 28) | ใช้ตามเดิม — Q-C8 เป็นเรื่องป้าย ไม่ใช่ field |
| test hygiene | none (test ของเราเอง; `typescript` มีใน devDependencies แล้ว) | — |

### Data model / Workflows / API routes
none

### Business rules (รอบ 30)
116. (CORE-58 — qa #353 O-1, re-review #353) (a) (**ชุดช่องบังคับตามกฎข้อ 110b ฉบับแทน — รวม `address_2` (spec 09 กฎ 55) และ `province` (spec 09 กฎ 69, ADR-034 — SFUI-20a)**) ช่องบังคับของ `setAddresses` (กฎข้อ 110b) ถือว่าว่างเมื่อไม่เหลืออักขระหลังตัด white space ของ JS **และ** zero-width `U+200B`, `U+200C`, `U+200D`, `U+2060`, `U+FEFF` → คืน `MISSING_ADDRESS_MESSAGE` ไม่เรียก `updateCart`;
     ค่าที่ส่งให้ `updateCart` ตัด white space และอักขระชุดนี้ที่หัว/ท้าย (คงอักขระกลางข้อความ) — ทำใน helper pure ของ `src/lib/util/` เพื่อ unit test (ไม่มี dependency ใหม่);
     (b) `normalize` ของข้อความ error เหลือที่เดียว — `insufficient-inventory.ts` และ `group-join-error.ts` import ตัวเดียวกับ `checkout-error.ts`/`empty-cart-completion.ts` (ตัวกลางรวม `.trim()` ของ `group-join-error` ไว้); ผลของ map และ contract test เดิมไม่เปลี่ยน
     **(ปิดรอบ 41 — ล้าสมัย)** หลัง CORE-82..84 (กฎข้อ 140) ไม่มี `normalize` ของข้อความ error เหลือใน storefront แล้ว (map ข้อความถูกแทนด้วย code; CORE-84 ลบตัวสุดท้าย) — ข้อ (b) ไม่มีผลบังคับอีก
     และ grep ของ AC ข้อนี้ที่หา `const normalize =` ผ่านโดยปริยาย; ข้อยกเว้นที่ยังเทียบข้อความอยู่ใน `lib/util/medusa-api-error.ts` ที่เดียว
117. (CORE-59 — review #355/#358; ต่อจากกฎข้อ 111) (a) `core-4g-checkout-polish.spec.ts` cleanup ใน `finally` ใช้ `expect.soft` ทั้งสองตัว (ลบ promotion ล้มแล้วยังลบ campaign ต่อ และ error ของ `checkout()` ไม่ถูกกลบ) แบบกฎข้อ 111d;
     (b) `core-4j-e2e-hygiene.unit.spec.ts` นับ `request.delete(` จาก AST (helper ที่เดินโหนดเดียวกับ `uncheckedDeletes` คืนจำนวน call จริง) แล้ว test AC-111 assert `> 0` จากค่านั้นแทน regex บนข้อความ;
     (c) comment เหนือ `VALID_AFFILIATE_ARGS` ใน `core-46-e2e-hygiene.unit.spec.ts` ระบุข้อจำกัด: รับ object ซ้อนได้ 2 ชั้น และไม่รู้จัก `{` `}` `,` ใน string (tsc จับอาร์กิวเมนต์ผิดรูปอยู่แล้ว)
         (**แก้ข้อเท็จจริง ปิดรอบ 30/31** ตาม #367: develop มี comment ข้อจำกัดอยู่แล้วก่อน CORE-59 — CORE-59 เติมเฉพาะประโยคเรื่อง tsc)

### Acceptance criteria (รอบ 30)
- AC-157 (CORE-58, กฎข้อ 116) Vitest (ไฟล์ใหม่ `src/core-58-address-invisible.test.ts`): helper ของกฎข้อ 116a — `"\u200B"`, `" \u200B\uFEFF "`, `"\u2060"`, `"\u200C\u200D"` → `""`; `"\u200Bวัฒนา\u200B"` → `"วัฒนา"`; `"  วัฒนา "` → `"วัฒนา"`; `"วัฒ\u200Bนา"` → `"วัฒ\u200Bนา"` (คงกลางข้อความ; เขียนเป็น escape ของ JS ใน test);
  e2e (ต่อจาก `e2e/core-52-checkout-guards.spec.ts`, 1280×800, ลูกค้า login เจ้าของ cart): Given ขั้น address When กรอก `shipping-city-input` เป็น `"\u200B"` (ช่องอื่นถูกต้อง) แล้วส่ง Then `address-error-message` มีอักษรไทย, URL ยังเป็น `step=address`
  และ `shipping_address.city` ของ `GET /store/carts/:id` (token เจ้าของ cart) ไม่เท่ากับ `"\u200B"` — **ล้มบน develop**; ทำซ้ำกับ `billing-city-input` บน cart digital-only; AC-147 ยังผ่าน;
  grep: `src/lib/util/insufficient-inventory.ts` และ `src/lib/util/group-join-error.ts` ไม่มี `const normalize =`; Vitest/contract test เดิมของสองไฟล์และ `checkout-conflict-contract` ผ่านโดยไม่แก้ assertion
- AC-158 (CORE-59, กฎข้อ 117) unit (Playwright `unit` project): helper นับ delete จาก AST กับ fixture ที่มี `request.delete(` อยู่แค่ใน comment และ string → 0, กับ `core-4g-checkout-polish.spec.ts` ฟังก์ชัน `createExpiredPromotion` → ≥ 1; test AC-111 ไม่มี `body.match(/request\.delete\(/g)`;
  grep: บล็อก `finally` ของ `core-4g-checkout-polish.spec.ts` มี `expect.soft(promotion.ok()` และ `expect.soft(campaign.ok()` และไม่มี `expect(promotion.ok()`/`expect(campaign.ok()` ใน `finally`; comment เหนือ `VALID_AFFILIATE_ARGS` มีคำว่า `string`; e2e `core-4g-*` และ unit AC-111/146/148/149 ผ่าน

### Non-functional (รอบ 30)
none

### Test plan (รอบ 30)
| ระดับ | AC |
|---|---|
| unit Vitest + e2e storefront | AC-157 (เขียน e2e `U+200B` ให้ล้มบน develop ก่อน) |
| unit (Playwright `unit` project, grep) | AC-158 |

### Tasks (รอบ 30)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-58 | (storefront เล็ก — qa #353 O-1, re-review #353) ช่องที่อยู่ที่มีแต่อักขระ zero-width ไม่ผ่าน + `normalize` ของข้อความ error เหลือที่เดียว (กฎข้อ 116) — ☑ #369 (owner สั่งทำ 2026-11-13) | `src/lib/data/cart.ts` (`addressFrom`/`missingRequired`), `src/lib/util/` (helper ใหม่ + ตัวกลาง `normalize`), `src/lib/util/{insufficient-inventory,group-join-error,checkout-error}.ts`, `src/core-58-address-invisible.test.ts` (ใหม่), `e2e/core-52-checkout-guards.spec.ts` | ~70 LOC รวม test | AC-157 | none (CORE-52 ☑ #353); ไม่บล็อก release | ∥ CORE-59 (คนละไฟล์) |
| CORE-59 | (e2e hygiene — review #355/#358) cleanup `core-4g` ใช้ `expect.soft`, นับ `request.delete(` จาก AST, comment ข้อจำกัด `VALID_AFFILIATE_ARGS` (กฎข้อ 117) — ☑ #367 (owner สั่งทำ 2026-11-13) | `e2e/core-4g-checkout-polish.spec.ts`, `e2e/core-4j-e2e-hygiene.unit.spec.ts`, `e2e/core-46-e2e-hygiene.unit.spec.ts` | ~30 LOC | AC-158 | none (CORE-53 ☑ #358, CORE-54 ☑ #355); ไม่บล็อก release | ∥ CORE-58 |
(รอบ 30) CORE-58 ∥ CORE-59 ทำขนานกันแล้ว (☑ #369, ☑ #367); Q-C8 = ก → CORE-60 ในหัวข้อ "Follow-up รอบ 31" (☑ #372); Q-C9 = ก ไม่มี task

### ยอมรับใน v1 / ไม่เปิด task (รอบ 30)
- (#353, qa #353) `layout/components/cart-button` อ่าน cart แบบ `force-cache` (`src/lib/data/cart.ts:72`) — ทุก server action ของ storefront revalidate tag ของ cart บน Next server เดียวกัน จำนวนบน nav ค้างได้เฉพาะเมื่อ cart เปลี่ยนนอก storefront (admin/API ตรง) แบบที่ยอมรับแล้วในรอบ 19 (qa #266 Obs 2); qa #353 ล้างตะกร้าจากอีกแท็บแล้วไม่พบค่าค้าง → ไม่เปิด task
- (qa #352) `data-value` ของ `cart-discount`/`cart-total`/`cart-taxes` มีทศนิยมเกิน 2 ตำแหน่ง — เป็นค่าดิบของ field ตามกฎข้อ 115a (`data-value` = ค่าของ field) และ test เทียบ ±0.01 อยู่แล้ว ข้อความที่แสดงผ่าน `convertToLocale` — ไม่ใช่ defect
- (review #352) helper `dataValue` ซ้ำใน e2e `core-26-*`/`core-57-*` — ย้ายไป `e2e/support/` เมื่อมีผู้ใช้ที่สาม (CLAUDE.md ข้อห้ามข้อ 3)
- (review #358) `STRING_OR_COMMENT` ของ `core-46-e2e-hygiene.unit.spec.ts:19` ไม่รู้จัก regex literal — ผู้ใช้เดียว (`setsTimeout` อ่าน config ของ Playwright ที่ไม่มี regex literal) → เปลี่ยนเป็น `ts.createSourceFile` เมื่อมีผู้ใช้ที่สอง
- (review #351 nit 1) lock ของ `POST /store/returns` (กฎข้อ 114) ปล่อยเมื่อ response `close` แม้ workflow ยังทำอยู่ และ TTL 60s ไม่ต่ออายุ — เป็นข้อเสียที่ระบุไว้แล้วในทาง ก ของ Q-C6 (owner เลือก); ผลที่เหลือคือ client ตัดการเชื่อมต่อ + แท็บสองยิงในช่วงนั้นอาจได้ return `requested` ซ้ำ ซึ่ง admin ยกเลิกได้ที่หน้า order (เท่าทาง ง) — ไม่เปิด task; ทบทวนถ้าพบบน production
- (#351) integration ของ lock รันบน locking provider แบบ in-memory (integration ไม่ตั้ง `REDIS_URL`) — เหมือน lock ทุกตัวของโปรเจกต์ (flash sale, e-voucher, affiliate); production ใช้ `locking-redis` ผ่าน `src/lib/infra-modules.ts` (ตรวจแล้วรอบ 9) และ job `docker-worker-mode`/load test รันกับ Redis จริง — ไม่เปิด task

### Open questions (รอบ 30)
- ~~Q-C8~~ ✅ owner ตอบ ก 2026-11-13 → กฎข้อ 118, AC-159, CORE-60 ในหัวข้อ "Follow-up รอบ 31" (☑ #372); คำถามเดิม (qa #352 — ถ้อยคำที่ลูกค้าเห็น) ป้าย "ยอดรวมสินค้า (รวม VAT)" อยู่สองที่ด้วยตัวเลขต่างความหมาย: dropdown ตะกร้าบน nav = `item_total` **หลังส่วนลด** (Q-C1 (1) = ก — ให้ตรงราคาต่อ line ที่ dropdown แสดง) และแถวแรกของ `cart-totals` บน `/cart`/checkout = `original_item_total` **ก่อนส่วนลด** (Q-C7 = ก — ให้ "ยอดรวมสินค้า − ส่วนลด + ค่าจัดส่ง = ยอดรวมทั้งสิ้น")
  เมื่อมีส่วนลด (เช่นเคส AC-117: dropdown ฿4,720 แต่ `/cart` ฿5,900) ลูกค้าเห็นสองตัวเลขใต้ป้ายเดียวกัน — ตัวเลขทั้งสองถูกต้อง ปัญหาคือป้าย:
  (ก) **[แนะนำ]** `cart-totals` เปลี่ยนป้ายแถวแรกเป็น "ยอดรวมสินค้าก่อนส่วนลด (รวม VAT)" **เฉพาะเมื่อมีแถวส่วนลด** (`discount_total > 0`); ไม่มีส่วนลดคงป้ายเดิม; dropdown คงเดิม — เหตุผล: ไม่แตะคำตัดสิน Q-C1/Q-C7 และตัวเลข, แถว "ส่วนลด" อยู่ติดกันจึงอ่านเป็นสมการได้ทันที;
      ผลกระทบ: task storefront เล็ก ~30 LOC (ป้าย + เคสใน unit AC-156 + e2e ป้ายมีอักษรไทย) ป้ายยาวขึ้นต้องตรวจที่ 375 (กฎข้อ 105)
  (ข) dropdown เปลี่ยนป้ายเป็น "ยอดรวมหลังส่วนลด (รวม VAT)" (ทุกกรณี หรือเฉพาะเมื่อมีส่วนลด) `cart-totals` คงเดิม — ผลกระทบ: แก้ถ้อยคำที่ owner เลือกใน Q-C1, ป้ายยาวขึ้นในกล่อง dropdown, ~20 LOC
  (ค) ทั้งสองที่ใช้ตัวเลขเดียวกัน — dropdown ใช้ `original_item_total` (กลับไปเป็นปัญหาเดิมของ CORE-26/qa #199 ที่ลูกค้าสับสนราคา) หรือ `cart-totals` ใช้ `item_total` (หักส่วนลดซ้ำกับแถวส่วนลด — ขัดกฎข้อ 115b) — ไม่แนะนำ
  (ง) คงเดิม ไม่มี task — ผลกระทบ: ลูกค้าที่ใช้โค้ด/flash sale เห็นตัวเลขต่างกันระหว่าง nav กับ `/cart`
  (ถ้าเลือก (ค) ของ Q-C9 ถ้อยคำในตัวเลือกนี้เปลี่ยน "VAT" เป็นคำไทยตาม Q-C9)
- ~~Q-C9~~ ✅ owner ตอบ ก 2026-11-13 → ภาคผนวก 2026-11-13 ของ ADR-014 ("VAT" นับอยู่ในกลุ่ม "หน่วย/รหัส" ของข้อ 4) ไม่มี task โค้ด — `ALLOWED` ของ `e2e/support/thai-text.ts` และ `eslint-disable` 3 จุดคงเดิม (หัวข้อ "Follow-up รอบ 31"); คำถามเดิม (review #352 — ข้อยกเว้นของ ADR-014 ข้อ 4 ซึ่ง accepted แล้ว จึงต้องให้ owner ตัดสิน) "VAT" ในป้ายของกฎข้อ 81a/115a เป็นคำละตินในข้อความ UI ที่ ADR-014 ข้อ 4 ไม่ได้ระบุไว้ชัด (ยกตัวอย่างชื่อแบรนด์ เช่น "PromptPay" และหน่วย/รหัส เช่น `THB`);
  ปัจจุบันโค้ดใช้ `eslint-disable-next-line no-restricted-syntax` ต่อจุด (3 ที่: `cart-dropdown/index.tsx:212`, `cart-totals/index.tsx:38`, `:75`) และ CORE-57 เพิ่ม `ALLOWED = ["VAT"]` ใน `e2e/support/thai-text.ts` ซึ่งยกเว้นให้ `expectThai` **ทุก test**:
  (ก) **[แนะนำ]** ยืนยันว่า "VAT" เป็นตัวย่อทางภาษีที่ใช้ทั่วไปในไทย นับอยู่ในกลุ่ม "หน่วย/รหัส" ของข้อ 4 → planner เพิ่มภาคผนวกลงวันที่ใน ADR-014 (เอกสารล้วน ไม่มี task โค้ด; `ALLOWED` และ comment `eslint-disable` คงเดิม) — เหตุผล: ป้ายที่ owner อนุมัติใน Q-C1/Q-C7 ใช้คำนี้อยู่แล้ว และเป็นคำที่ลูกค้าไทยเห็นบนใบเสร็จทั่วไป;
      ผลกระทบ: `expectThai` จะไม่จับ "VAT" ที่หลุดเข้ามาในข้อความอื่น (ESLint ยังบังคับ `eslint-disable` พร้อมเหตุผลทีละจุด)
  (ข) ยกเว้นเฉพาะจุด: `expectThai(page, ids, { allow: ["VAT"] })` ใช้เฉพาะ test ของ `cart-totals`/dropdown, `ALLOWED` กลับเป็นว่าง; ADR ไม่แก้ — ผลกระทบ: task e2e เล็ก ~30 LOC
  (ค) ไม่ยกเว้น: เปลี่ยนป้ายเป็นไทยล้วน (เช่น "ยอดรวมสินค้า (รวมภาษีมูลค่าเพิ่ม)", "รวมภาษีมูลค่าเพิ่มแล้ว") แล้วลบ `ALLOWED`/`eslint-disable` — ผลกระทบ: แก้ถ้อยคำที่ owner อนุมัติใน Q-C1/Q-C7, ป้ายยาวขึ้น (ตรวจ dropdown และ 375), task storefront ~40 LOC

## Follow-up รอบ 31 (2026-11-13 — เอกสารล้วน: บันทึกคำตัดสินของ owner Q-C8/Q-C9)
ที่มา: owner ตอบ Q-C8 = (ก) และ Q-C9 = (ก) ของหัวข้อ "Follow-up รอบ 30" (2026-11-13) และสั่งทำ CORE-60 — ตรวจโค้ดบน develop `fef9b65b` (path ย่อจาก `apps/storefront/`):
`src/modules/common/components/cart-totals/index.tsx:39` ป้ายแถวแรกเป็น `<span>` ไม่มี `data-testid` (dropdown มี `cart-subtotal-label` ที่ `cart-dropdown/index.tsx:209`);
assertion ป้ายแถวแรกที่ fixture มีส่วนลดมีที่เดียว: `src/core-57-cart-totals.test.ts:48` (`:83` และ `src/ev-7d-digital-only-totals.test.ts:67`, `:78`, `:100` ไม่มีส่วนลด — ผ่านต่อโดยไม่แก้);
e2e ที่ assert ป้ายเป็นข้อความตรงตัวคือของ dropdown (`e2e/core-26-cart-dropdown-total.spec.ts:181`) ซึ่งไม่เปลี่ยน
Status: done (Q-C8 = ก, Q-C9 = ก owner 2026-11-13; CORE-60 ☑ #372)
Out of scope: dropdown ของตะกร้า (กฎข้อ 81a คงเดิม), ตัวเลข/field ของ `cart-totals` (กฎข้อ 115 คงเดิม), ~~`order-summary` ของหน้าบัญชี (ไม่ใช้ `cart-totals`)~~ (**ถอดในรอบ 51** — กฎข้อ 158, SFUI-24a), แก้ `ALLOWED`/`eslint-disable` เดิม (Q-C9 = ก)

### What Medusa already gives us (รอบ 31)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| รู้ว่ามีส่วนลด | `discount_total` ของ `decorateCartTotals` 2.22.1 (อยู่ใน default fields ของ store cart/order — ตารางรอบ 28) | ใช้ตามเดิม — เงื่อนไขเดียวกับแถว `cart-discount` ที่มีอยู่ |
| ป้ายยอดรวม | `cart-totals` ของ Medusa Next.js Starter (ขยายแล้วใน CORE-57) | ขยาย — ป้ายตามเงื่อนไข + `data-testid` ของป้าย |
| ข้อยกเว้น "VAT" (Q-C9) | none (กติกาของโปรเจกต์ — ADR-014) | เอกสารล้วน: ภาคผนวก 2026-11-13 ของ ADR-014 |

### Data model / Workflows / API routes
none

### Business rules (รอบ 31)
118. (CORE-60 — Q-C8 = ก owner 2026-11-13, qa #352; ต่อจากกฎข้อ 115a/c) **(แทนด้วยกฎข้อ 158 — รอบ 51, owner 2026-11-29; มีผลจน SFUI-24a merge)** ป้ายแถวแรกของ `cart-totals` (ทุกที่ที่ใช้: `/cart`, checkout, order-completed ที่ส่ง `order`):
     (a) เมื่อ `discount_total > 0` (เงื่อนไขเดียวกับที่ render `cart-discount`) ป้ายเป็น "ยอดรวมสินค้าก่อนส่วนลด (รวม VAT)"; เมื่อ `discount_total` เป็น 0/null/undefined คง "ยอดรวมสินค้า (รวม VAT)";
         **(ภาคผนวก 2026-11-17 — owner ตัดสิน, qa #372; แทนเงื่อนไขของข้อ (a) ข้างบน — ทำใน CORE-62 กฎข้อ 120)** ป้าย "ก่อนส่วนลด" ใช้เฉพาะเมื่อ**ราคาสินค้าลดจริง** (ส่วนลดระดับสินค้า > 0);
         ส่วนลดเฉพาะค่าส่งใช้ป้ายเดิม "ยอดรวมสินค้า (รวม VAT)"; แถว `cart-discount`, ตัวเลข, ข้อ (b)–(d) และ dropdown ไม่เปลี่ยน
     (b) element ของป้ายมี `data-testid="cart-subtotal-label"` (ชื่อเดียวกับป้ายของ dropdown — test หาภายใน `cart-totals` เสมอ เพราะ dropdown อาจอยู่ใน DOM ของหน้าเดียวกัน);
     (c) ไม่เปลี่ยน: `cart-subtotal` (`original_item_total`, `data-value`), แถวอื่น, ลำดับแถว และ dropdown (กฎข้อ 81a); "VAT" ในป้ายใหม่ใช้ `eslint-disable-next-line no-restricted-syntax` พร้อมเหตุผลอ้างภาคผนวก 2026-11-13 ของ ADR-014 (Q-C9 = ก) —
         ไม่แก้ `ALLOWED` ของ `e2e/support/thai-text.ts` และป้ายไม่มี "ก่อน VAT"/"ไม่รวมภาษี" (static ของ AC-156 ยังผ่าน);
     (d) ที่ 375×812 (กฎข้อ 105 — `/cart` < small) ป้ายที่ยาวขึ้นตัดบรรทัดได้ แต่จำนวนเงิน `cart-subtotal` อยู่บรรทัดเดียว ไม่ทับป้าย และไม่ล้นจอ (วิธีทำเลือกใน PR เช่น `whitespace-nowrap` ที่จำนวนเงิน + `min-w-0` ที่ป้าย)

### Acceptance criteria (รอบ 31)
- AC-159 (CORE-60, กฎข้อ 118) unit (Vitest — ต่อใน `src/core-57-cart-totals.test.ts`; อ่านข้อความของ `cart-subtotal-label` จาก HTML ของ `renderToStaticMarkup`):
  Given fixture flash ของ AC-156 (`discount_total: 1180`) Then มี `cart-subtotal-label` 1 ตัว ข้อความมีอักษรไทย (`/[฀-๿]/`) และมีคำ "ก่อนส่วนลด", `cart-subtotal` `data-value="5900"` (เท่าเดิม) — แทน assertion `toContain("ยอดรวมสินค้า (รวม VAT)")` ของเคสนี้บรรทัดเดียว;
  Given ส่วนลดค่าส่งอย่างเดียว (fixture ที่สองของ AC-156, `discount_total: 10`) Then ป้ายเท่ากับของเคส flash (**ภาคผนวก 2026-11-17: เคสนี้ถูกแทนด้วย AC-161 ของ CORE-62 — ป้ายเดิม**); Given `discount_total: 0` และ Given ไม่ส่ง `discount_total` Then มี `cart-subtotal-label` 1 ตัว ข้อความไม่มี "ก่อนส่วนลด" และไม่เท่ากับป้ายของเคสมีส่วนลด;
  assertion อื่นของ AC-156 และ `src/ev-7d-digital-only-totals.test.ts` ผ่านโดยไม่แก้; static ของ AC-156 (ไม่มี "ก่อน VAT"/"ไม่รวมภาษี") ยังผ่าน — unit เคสมีส่วนลด**ล้มบน develop** (ไม่มี testid ของป้าย);
  e2e ใหม่ `e2e/core-60-cart-subtotal-label.spec.ts` (`evidenceTarget` `CORE-60`; ลูกค้า login เจ้าของ cart; หาด้วย `getByTestId("cart-totals").getByTestId(...)` เท่านั้น ไม่ match ประโยคไทยตรงตัว):
  (a) 1280×800 Given cart จาก `cartReadyForPayment` ที่ `discount_total` ของ `GET /store/carts/:id` = 0 (assert ก่อน) When เปิด `/th/cart` Then `cart-discount` count 0 และเก็บข้อความ `cart-subtotal-label` เป็น A — มีอักษรไทย และ `latinWordsOutsideAllowList(A)` ว่าง;
  (b) When admin สร้าง promotion โค้ดของ test (`is_automatic: false`, percentage `target_type: "order"` แบบ `e2e/core-42-cart-voucher-layout.spec.ts`) แล้วใช้กับ cart ผ่าน `POST /store/carts/:id/promotions` (token เจ้าของ cart) จน API ได้ `discount_total > 0` แล้ว reload `/th/cart`
  Then `cart-discount` visible, ข้อความ `cart-subtotal-label` = B มีอักษรไทย, `latinWordsOutsideAllowList(B)` ว่าง และ B ≠ A, `cart-subtotal` `data-value` = `original_item_total` ของ API (±0.01) และ `cart-subtotal − cart-discount + cart-shipping = cart-total` (±0.01);
  (c) When ไปขั้น review (`pp_system_default` + `continueToReview` แบบ AC-156) Then ข้อความ `cart-subtotal-label` ใน `cart-totals` = B;
  (d) 375×812 `/th/cart` (cart เดียวกัน) Then `document.documentElement.scrollWidth ≤ 375`, `getBoundingClientRect().right ≤ 375` ของ `cart-subtotal-label` และ `cart-subtotal`, กล่องของทั้งสองไม่ซ้อนกัน (intersection = 0) และ `cart-subtotal` มี `getClientRects().length === 1` (บรรทัดเดียว);
  cleanup: ลบ promotion ใน `finally` ด้วย `deleteAllThenExpectOk` (หรือ `expect.soft` แบบกฎข้อ 111d) ไม่กลบ error ของ test; evidence ≤ 5 PNG (a)–(d); AC-156 (`e2e/core-57-cart-totals.spec.ts`) และ AC-117 (`e2e/core-26-cart-dropdown-total.spec.ts`) ยังผ่านโดยไม่แก้

### Non-functional (รอบ 31)
none (แสดงผลล้วน ไม่มี request เพิ่ม)

### Test plan (รอบ 31)
| ระดับ | AC |
|---|---|
| unit (Vitest) | AC-159 (เขียนเคสมีส่วนลดให้ล้มบน develop ก่อน) |
| e2e storefront | AC-159 (a)–(d) (+ AC-156, AC-117 ยังผ่าน) |

### Tasks (รอบ 31)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-60 | (storefront เล็ก — Q-C8 = ก, qa #352) ป้ายแถวแรกของ `cart-totals` เป็น "ยอดรวมสินค้าก่อนส่วนลด (รวม VAT)" เฉพาะเมื่อมีส่วนลด + `data-testid="cart-subtotal-label"` (กฎข้อ 118) — ☑ #372 (owner สั่งทำ 2026-11-13) | `src/modules/common/components/cart-totals/index.tsx`, `src/core-57-cart-totals.test.ts` (แทน assertion `:48` + เคส AC-159), e2e ใหม่ `e2e/core-60-cart-subtotal-label.spec.ts` | ~30 LOC โค้ด + unit; e2e ใหม่ ~100 LOC | AC-159 | PR เอกสารรอบ 31 (#370) merge; CORE-57 ☑ #352; ไม่บล็อก release | ไม่ชน — ∥ CORE-58 (แตะ `src/lib/data/cart.ts`, `src/lib/util/*`, `e2e/core-52-checkout-guards.spec.ts`) ∥ CORE-59 (แตะ `e2e/core-4g-*`, `e2e/core-4j-*`, `e2e/core-46-*`) |
(รอบ 31) CORE-60 ไม่ใช้ไฟล์ร่วมกับ CORE-58/CORE-59 จึงทำขนานกันได้; Q-C9 = ก ไม่มี task

### Open questions (รอบ 31)
none

## Follow-up รอบ 32 (2026-11-17 — เอกสารล้วน: follow-up ของปิดรอบ 30/31)
ที่มา: ROADMAP หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31)" — owner อนุมัติ 2026-11-17 "ตามที่เสนอ" และตัดสินข้อ (4) เอง; ตรวจโค้ดบน develop `a9fec926` (path ย่อจาก `apps/storefront/`):
- `e2e/group-buy-join.spec.ts:86` test A ล้ม 2/4 บน prod build ในเครื่อง ที่ `group-shipping-option` `toBeVisible()` (`:106`) และ `toHaveURL(/account/orders$/)` (`:116`) ด้วย timeout default 5s (qa #369 O-1, `docs/evidence/core/CORE-58/REPORT.md`) —
  ทั้งสองจุดรอผลของ server action: ปุ่ม `group-shipping-load` เรียก `prepareGroupCart({ countryCode, addressId, items })` และปุ่ม `group-join-button` เรียก `setShippingMethod` → `syncCartAffiliate` → `joinGroupBuy(token, cartId)` แล้ว `router.push` ไป `/account/orders`
  (`src/modules/group-buy/components/group-page/group-join.tsx:88`, `:102`, `:108`, `:115`) — test ยังไม่ใช้ `waitForServerAction` (กฎข้อ 101)
- `PAGINATION_TEXT = /\d+ of \d+ (results|pages)/` ประกาศซ้ำ 4 ไฟล์: `e2e/affiliate-admin-forms.spec.ts:341`, `e2e/group-buy-admin-pages.spec.ts:16`, `e2e/evoucher-admin-pool-page.spec.ts:27`, `e2e/evoucher-admin-forms.spec.ts:118` (review #381)
- `e2e/affiliate-admin-payout-create.spec.ts` (AC-44 ของ spec 05) สร้าง affiliate `e2e-af12c-ann/sue/pat` + program + entry + payout แล้วไม่ลบ (qa #375); `:88-92` เคส `pat` (count 0) ผ่านได้ก่อนรายการ render — ไม่ได้ตรวจ response ว่า `affiliates` ว่าง (review #375);
  ไม่มี DELETE affiliate ใน admin API → ลบด้วย SQL แบบ `e2e/affiliate-admin-forms.spec.ts:212`
- `e2e/flash-sale-fs19.spec.ts:194` ล้มใน CI ครั้งเดียว (run 43469877641): ในโค้ดมีจุดที่ไวต่อเวลา — `:245` `expect.poll(barHidden, { timeout: 100, intervals: [5] })` วัดผ่าน round-trip ของ `page.evaluate` (CDP) ขณะที่ข้อกำหนดเดียวกัน
  (แถบซ่อน ≤ 100ms หลัง scroll) ตรวจแล้วจาก timestamp ของ rAF ในหน้า (`:258`) — ยังไม่ยืนยันว่าเป็นจุดที่ล้ม (ต้องอ่าน log ของ run)
- `e2e/affiliate-admin-forms.spec.ts:47` (AC-12 ของ spec 08) ล้มใน CI ครั้งเดียว (run 43475980049): อ่านโค้ดแล้ว**ไม่พบสาเหตุชัด** (ทุกขั้นรอ response/element จริง) → ไม่รวมใน task; เปิด task เมื่อเกิดซ้ำ
- `src/modules/common/components/cart-totals/index.tsx:41` ป้ายแถวแรกใช้ `discount_total` เป็นเงื่อนไข → ส่วนลดค่าส่งอย่างเดียวก็ได้ป้าย "ก่อนส่วนลด" (qa #372); `decorateCartTotals` 2.22.1 (`@medusajs/utils` `dist/totals/cart/index.js:132–148`)
  ตั้ง `item_total` (หักส่วนลดแล้ว), `original_item_total`, `item_discount_total`, `shipping_discount_total` แยกกัน; default fields ของ store cart มี `item_discount_total`/`original_item_total` (`api/store/carts/query-config.js:26–27`)
  และของ store order มี `item_total`/`original_item_total`; fixture ของ `src/core-57-cart-totals.test.ts` มี `original_item_total`/`item_total` (`:33–34`, `:46–47`) แต่ไม่มี `item_discount_total`
Status: done (ปิดรอบ 32 2026-11-17 — ☑ CORE-61 #388, CORE-62 #384, CORE-63 #386; owner สั่งทำ 2026-11-17; Q-C10 = ก owner 2026-11-17)
Out of scope: validation ของที่อยู่ฝั่ง backend (Q-C10 ทาง ข ไม่ทำ), เปลี่ยน `playwright.config.ts`/timeout ระดับ config, `waitForTimeout(1_000)` ของ e2e กฎ 24d ใน 3 ไฟล์ admin (ดู "ยอมรับ" ข้างล่าง), ตัวเลข/แถวอื่นของ `cart-totals`, dropdown (กฎข้อ 81a)

### What Medusa already gives us (รอบ 32)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| รอผลของ server action ใน e2e | none (Next.js) — helper ของเรา `waitForServerAction` (`e2e/support/server-action.ts`, CORE-43) | ใช้ตามเดิม |
| รู้ว่าราคาสินค้าลดจริง | `original_item_total` และ `item_total` (หักส่วนลดแล้ว) ของ `decorateCartTotals` 2.22.1 — มีทั้งใน default fields ของ cart และ order; `item_discount_total` มีใน cart | ใช้ตามเดิม — ผลต่างของสอง field (มีใน fixture และ payload ของทุกที่ที่ใช้ `cart-totals`) |
| ป้ายยอดรวม | `cart-totals` ของ Medusa Next.js Starter (ขยายแล้วใน CORE-57/60) | ขยาย — เปลี่ยนเงื่อนไขของป้าย |
| ตัด zero-width ในที่อยู่ (CORE-63) | ไม่มี — Store API (`/store/carts/:id`, `/store/customers/me/addresses`) รับ string อะไรก็ได้; ฟอร์มที่อยู่ในหน้าบัญชีเป็นของ starter | ขยาย data function ของ starter ด้วย `trimInvisible` ของ CORE-58 (กฎข้อ 121) |

### Data model / Workflows / API routes
none

### Business rules (รอบ 32)
119. (CORE-61 — e2e hygiene: qa #369 O-1, qa/review #375, review #381; ต่อจากกฎข้อ 101/117) test-only ไม่เปลี่ยนพฤติกรรมของแอป:
     (a) `e2e/group-buy-join.spec.ts` test A รอผลจริงของ action: เริ่ม `waitForServerAction(page, body ที่มี addressIds[1])` **ก่อน** dblclick `group-shipping-load` แล้ว await (status 200) ก่อน assert `group-shipping-option`;
         เริ่ม `waitForServerAction(page, body ที่มี ctx.token)` (action `joinGroupBuy`) **ก่อน** dblclick `group-join-button` แล้ว await (200) ก่อน `toHaveURL` —
         `toHaveURL` หลังจากนั้นใช้ timeout ต่อ assertion ได้ 1 จุดพร้อม comment (navigation ฝั่ง server หลัง `router.push` — กฎข้อ 101b); builder อ่าน trace/รันซ้ำก่อนแก้และระบุ assertion ที่ล้มจริงใน PR; ใช้ helper ตัวเดียวกันกับ test อื่นในไฟล์นี้ที่กด 2 ปุ่มเดียวกันใน happy path ถ้ามี;
     (b) `PAGINATION_TEXT` export จาก `e2e/support/admin.ts` ที่เดียว แล้ว 4 ไฟล์ข้างบน import (ผู้ใช้ 4 ที่);
     (c) `e2e/affiliate-admin-payout-create.spec.ts`: ลบข้อมูลที่ test สร้าง (payout, commission entry ของ `order_e2e_af12c`, affiliate 3 ราย, program) ใน `finally` ด้วย SQL ตามลำดับ FK ห่อ `expect.soft`
         ไม่กลบ error ของ test; เคส `pat` ตรวจ response ของ `searched` ว่า `affiliates` เป็น array ว่างก่อน `toHaveCount(0)` (ann/sue ตรวจว่ามี email นั้นใน response)
     (d) `e2e/flash-sale-fs19.spec.ts:194`: builder อ่าน log/trace ของ run 43469877641 (artifact หมดอายุ → อ่าน log ของ job) ถ้าจุดที่ล้มคือ `:245` → ลบ `expect.poll(barHidden, { timeout: 100 … })` (การรอให้ sampler จบใช้ `__fs19.done` ที่ `:247` และเกณฑ์ ≤ 100ms ตรวจที่ `:258` อยู่แล้ว);
         ถ้าล้มที่อื่นหรืออ่าน log ไม่ได้ → ไม่แก้ไฟล์นี้ บันทึกใน PR (เปิด task เมื่อเกิดซ้ำ);
     (e) ห้ามเพิ่ม `waitForTimeout`, `expect.timeout`/`timeout` ระดับ config และห้ามแตะโค้ดใต้ `src/`
     (หมายเหตุ รอบ 36, 2026-11-18 — review #388: static ของ (c) ใน `e2e/core-46-e2e-hygiene.unit.spec.ts:231–239` ผ่านได้แม้ไม่มี cleanup — `finally` ตรงกับ helper `sql()` และไฟล์ไม่มี `request.delete(` แล้ว →
     แก้ใน ADM-30 (spec 08 กฎ 34d, AC-35) ให้ตรวจ `finally` ของ test AC-44 จริง; พฤติกรรมที่ต้องได้ของ (c) ไม่เปลี่ยน — ☑ #402 ปิดรอบ 36: static ใหม่ล้มเมื่อลบ `softSql` ที่ลบ `affiliate` ออกจาก `finally`)
120. (CORE-62 — owner ตัดสิน 2026-11-17, qa #372; แทนเงื่อนไขของกฎข้อ 118a ตามภาคผนวก 2026-11-17) **(แทนด้วยกฎข้อ 158 — รอบ 51, owner 2026-11-29; มีผลจน SFUI-24a merge)** ป้ายแถวแรกของ `cart-totals` (`cart-subtotal-label`; ทุกที่ที่ใช้: `/cart`, checkout, order-completed):
     (a) "ยอดรวมสินค้าก่อนส่วนลด (รวม VAT)" เมื่อ**ส่วนลดระดับสินค้า** `original_item_total − item_total > 0.005` (กันเศษ float — ค่าดิบของ field ตามกฎข้อ 115a); ไม่มี field ใด field หนึ่ง/เป็น null → ถือว่าไม่ลด;
         (หมายเหตุ ปิดรอบ 32 ตาม review #384: โค้ดที่ merge (`itemDiscounted` ใน `cart-totals/index.tsx`) ต้องมี `discount_total` truthy ร่วมด้วย เพื่อให้ป้ายสอดคล้องกับการ render แถว `cart-discount` —
         ไม่เปลี่ยนพฤติกรรมกับข้อมูลจริงของ Medusa 2.22.1 เพราะ `original_item_total > item_total` เกิดจากส่วนลดซึ่งนับรวมใน `discount_total` เสมอ)
     (b) นอกนั้น (รวมส่วนลดเฉพาะค่าส่ง `discount_total > 0` แต่ `original_item_total === item_total`) ใช้ "ยอดรวมสินค้า (รวม VAT)";
     (c) ไม่เปลี่ยน: การ render แถว `cart-discount` (ยังใช้ `discount_total`), ตัวเลขทุกแถว/`data-value`, กฎข้อ 118b–d, dropdown; helper เงื่อนไขเป็น pure function ใน `src/lib/util/` (ทดสอบด้วย unit) หรือ inline ในคอมโพเนนต์ — เลือกใน PR
     ถ้าระหว่างทำพบว่า payload ของที่ใดไม่มี `item_total`/`original_item_total` → หยุดและรายงาน planner (ห้ามคำนวณยอดเอง — กฎข้อ 81)
121. (CORE-63 — Q-C10 = ก owner 2026-11-17; ขยายกฎข้อ 116 ที่เดิมครอบเฉพาะช่องบังคับของ checkout) storefront ล้วน ใช้ `trimInvisible` (`src/lib/util/trim-invisible.ts`) ตัว**เดิม** ไม่สร้าง helper ใหม่:
     (a) (**`province` ไม่ใช่ช่องไม่บังคับแล้ว — แทนด้วย ADR-034 / spec 09 กฎ 69 (SFUI-20a); `country_code` มาจาก hidden `th` ตามกฎ 70 (SFUI-20b) — การตัดด้วย `trimInvisible` ยังมีผล**) `setAddresses` (`src/lib/data/cart.ts` `addressFrom`): ช่องไม่บังคับ `company`, `province`, `phone` ผ่าน `trimInvisible` ด้วย — ว่างหลังตัดส่ง `""`; `country_code` ไม่แตะ (ค่าจาก select); ช่องบังคับคงกฎข้อ 116a;
     (b) ฟอร์มที่อยู่ในหน้าบัญชี — `addCustomerAddress`/`updateCustomerAddress` (`src/lib/data/customer.ts`; ผู้เรียก: `modules/account/components/address-card/{add-address,edit-address-modal}.tsx`, `profile-billing-address/index.tsx`):
         ทุกช่องข้อความผ่าน `trimInvisible`; ช่องบังคับชุดเดียวกับ checkout (`first_name`, `last_name`, `address_1`, `postal_code`, `city` — ย้าย `REQUIRED_ADDRESS_FIELDS` และ `MISSING_ADDRESS_MESSAGE` จาก `cart.ts` ไป `src/lib/util/` ที่เดียว (ผู้ใช้ 2 ที่ และ `cart.ts`/`customer.ts` เป็น `"use server"` ซึ่ง export ได้เฉพาะ async function))
         ว่างหลังตัด → คืน `{ success: false, error: <ข้อความไทยเดียวกับ MISSING_ADDRESS_MESSAGE> }` **ไม่เรียก** Store API; `phone` ของ `updateCustomerAddress` ที่ว่างหลังตัดคงพฤติกรรมเดิม (ไม่ส่ง key) — **รอบ 33: owner (2) = ข คงเดิม 2026-11-17 → ยอมรับใน v1 ว่าล้างช่องแล้วเบอร์เดิมยังอยู่ (qa #386 O-2)**;
     (c) (qa #369 O-2 — ยอมรับ) หลัง error ช่องที่ผู้ใช้พิมพ์ยังแสดงค่าเดิม ไม่ล้างให้;
     (d) ไม่แตะ backend/`src/api/middlewares.ts` (ทาง ข ของ Q-C10 ไม่ทำ) และไม่เปลี่ยนข้อความ/ป้ายอื่น

### Acceptance criteria (รอบ 32)
- AC-160 (CORE-61, กฎข้อ 119) e2e: `pnpm --filter storefront test:e2e e2e/group-buy-join.spec.ts -g "A:" --repeat-each=5` บน prod build
  (แก้ปิดรอบ 32 ตาม #388: เดิมเขียนมี `--` ซึ่ง pnpm ส่ง `--` ต่อให้ playwright แล้ว argument หลังจากนั้นไม่ถูกใช้เป็นตัวกรอง → รันทั้ง suite) ผ่าน 5/5 (แนบใน `docs/evidence/core/CORE-61-tests.txt`), AC-44 (spec 05) และ test ที่ import `PAGINATION_TEXT` (AC-30 ของ spec 08) ผ่าน;
  หลัง AC-44 จบ query `select count(*) from affiliate where id = any($1)` (id ทั้ง 3) = 0 (assert ใน `finally` ด้วย `expect.soft`);
  unit (Playwright `unit` project — ต่อใน `e2e/core-46-e2e-hygiene.unit.spec.ts`): body ของ test A ใน `group-buy-join.spec.ts` มี `waitForServerAction(` ≥ 2 ครั้งและไม่มี `waitForTimeout`;
  `const PAGINATION_TEXT` ปรากฏใน `e2e/**/*.ts` ที่ไฟล์ `e2e/support/admin.ts` เท่านั้น; `affiliate-admin-payout-create.spec.ts` มี `finally` และไม่มี `request.delete(` ที่ไม่ตรวจ ok (hygiene ของกฎข้อ 111 ผ่าน);
  `playwright.config.ts` ไม่เปลี่ยน; ถ้าแก้ fs19 (กฎข้อ 119d) PR ระบุบรรทัดที่ล้มจาก log และ AC-26 ของ fs19 ผ่าน `--repeat-each=5`
- AC-161 (CORE-62, กฎข้อ 120) unit (Vitest — `src/core-57-cart-totals.test.ts`): Given fixture ส่วนลดค่าส่งอย่างเดียว (`discount_total: 10`, `original_item_total: 590`, `item_total: 590`) Then `cart-subtotal-label` 1 ตัว ข้อความไม่มี "ก่อนส่วนลด"
  และเท่ากับป้ายของเคส `discount_total: 0`, แถว `cart-discount` ยังแสดง `data-value="10"` — **ล้มบน develop** (แทน assertion เคสค่าส่งของ AC-159 บรรทัดเดียว); Given fixture flash (`original_item_total: 5900`, `item_total: 4720`) Then ป้ายมี "ก่อนส่วนลด" (เดิม);
  Given `original_item_total`/`item_total` ไม่ส่ง Then ป้ายไม่มี "ก่อนส่วนลด"; assertion อื่นของ AC-156/AC-159 และ `src/ev-7d-digital-only-totals.test.ts` ผ่านโดยไม่แก้;
  e2e (ต่อใน `e2e/core-60-cart-subtotal-label.spec.ts`, 1280×800, ลูกค้า login เจ้าของ cart, หาภายใน `getByTestId("cart-totals")`): Given cart จาก `cartReadyForPayment` When admin สร้าง promotion โค้ดของ test ที่ลด**ค่าส่ง**
  (`application_method.target_type: "shipping_methods"`, percentage 100 หรือจำนวนที่ ≤ ค่าส่ง) ใช้กับ cart ผ่าน `POST /store/carts/:id/promotions` จน API ได้ `discount_total > 0` และ `|original_item_total − item_total| ≤ 0.005` (assert ก่อน — เกณฑ์เดียวกับกฎข้อ 120a) แล้ว reload `/th/cart`
  Then `cart-discount` visible, ข้อความ `cart-subtotal-label` = A ของ AC-159(a) (ป้ายเมื่อไม่มีส่วนลด) และ `cart-subtotal − cart-discount + cart-shipping = cart-total` (±0.01); cleanup promotion ใน `finally` แบบ AC-159; AC-159 (a)–(d) ยังผ่าน; evidence ≤ 2 PNG ใหม่
- AC-162 (CORE-63, กฎข้อ 121) unit (Vitest — ไฟล์ใหม่ `src/core-63-address-invisible.test.ts`; mock `sdk.store.customer.createAddress`/`updateAddress` และ `updateCart`):
  (a) `setAddresses` ด้วย `company`/`province`/`phone` = `"\u200B"` (ช่องบังคับถูกต้อง) → `updateCart` ได้สามช่องนั้นเป็น `""`; `"\u200Bบริษัท\u200B"` → `"บริษัท"`;
  (b) `addCustomerAddress` ด้วย `city` = `"\u200B"` → คืน `success: false` และ `error` มีอักษรไทย (เท่ากับ `MISSING_ADDRESS_MESSAGE`) และ `createAddress` ไม่ถูกเรียก; ทุกช่องถูกต้องแต่มี ZWSP หัว/ท้าย → `createAddress` ได้ค่าที่ตัดแล้ว;
  (c) `updateCustomerAddress` แบบเดียวกับ (b) กับ `updateAddress` — **(a)–(c) ล้มบน develop**;
  grep: `const REQUIRED_ADDRESS_FIELDS` และ `const MISSING_ADDRESS_MESSAGE` ปรากฏใน `src/` ที่ไฟล์เดียวใต้ `src/lib/util/`; AC-157 (Vitest + e2e) ผ่านโดยไม่แก้ assertion;
  e2e (ไฟล์ใหม่ `e2e/core-63-address-invisible.spec.ts`, `evidenceTarget` `CORE-63`, 1280×800, ลูกค้า login): Given `/th/account/addresses` When `add-address-button` กรอกช่องถูกต้องยกเว้น `city-input` = `"\u200B"` แล้ว `save-button`
  Then `address-error` มีอักษรไทย, modal ยังเปิด และ `GET /store/customers/me/addresses` (token ลูกค้า) จำนวนไม่เพิ่ม; When แก้ `city-input` เป็นค่าจริงแล้วบันทึก Then จำนวนเพิ่ม 1; evidence ≤ 2 PNG; cleanup ลบที่อยู่ที่สร้างด้วย `request.delete` ที่ตรวจ ok

### Non-functional (รอบ 32)
none

### Test plan (รอบ 32)
| ระดับ | AC |
|---|---|
| unit (Playwright `unit` project) + e2e `--repeat-each=5` | AC-160 (test-only — ไม่ต้องมี qa REPORT; แนบผลใน `CORE-61-tests.txt`) |
| unit (Vitest) + e2e storefront | AC-161 (เขียนเคสค่าส่งให้ล้มบน develop ก่อน; qa ถ่ายรูป `/cart` ที่ลดแค่ค่าส่ง) |
| unit (Vitest) + e2e storefront | AC-162 (เขียน unit (a)–(c) ให้ล้มบน develop ก่อน; qa ถ่ายรูปข้อความ error ในหน้าบัญชี) |

### Tasks (รอบ 32)
| ID | Task | ไฟล์ที่แตะ (`apps/storefront/`) | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-61 | (e2e hygiene — qa #369 O-1, qa/review #375, review #381, CI flaky fs19) test A ของ group join รอ server action, `PAGINATION_TEXT` ที่เดียว, AC-44 ลบข้อมูล + ตรวจ response ของ `pat`, fs19 `:245` ถ้า log ยืนยัน (กฎข้อ 119) — ☑ #388 (owner สั่งทำ 2026-11-17; fs19 ไม่แก้ — log run 43469877641 ล้มที่ step แรก `:199` ไม่ใช่ `:245`) | `e2e/group-buy-join.spec.ts`, `e2e/support/admin.ts`, `e2e/{affiliate-admin-forms,group-buy-admin-pages,evoucher-admin-pool-page,evoucher-admin-forms}.spec.ts` (import อย่างเดียว), `e2e/affiliate-admin-payout-create.spec.ts`, `e2e/core-46-e2e-hygiene.unit.spec.ts`, `e2e/flash-sale-fs19.spec.ts` (เงื่อนไข 119d) | ~100 LOC | AC-160 | PR เอกสารรอบ 32 merge; ไม่บล็อก release | ∥ CORE-62, CORE-63 (คนละไฟล์), ∥ GB-17 (backend), ∥ OPS-26; **ชน ADM-27** (spec 08) ที่ `e2e/{affiliate-admin-forms,evoucher-admin-forms,evoucher-admin-pool-page}.spec.ts`/`e2e/support/admin.ts` → CORE-61 merge ก่อน แล้ว ADM-27 rebase |
| CORE-62 | (storefront เล็ก — owner ตัดสิน 2026-11-17, qa #372) ป้าย "ก่อนส่วนลด" เฉพาะเมื่อราคาสินค้าลดจริง ส่วนลดค่าส่งอย่างเดียวใช้ป้ายเดิม (กฎข้อ 120, ภาคผนวกกฎข้อ 118a) — ☑ #384 (owner สั่งทำ 2026-11-17) | `src/modules/common/components/cart-totals/index.tsx`, `src/core-57-cart-totals.test.ts`, `e2e/core-60-cart-subtotal-label.spec.ts` (+ `src/lib/util/` ถ้าแยก helper) | ~20 LOC + unit; e2e +~50 LOC | AC-161 | PR เอกสารรอบ 32 merge; CORE-60 ☑ #372; ไม่บล็อก release | ∥ CORE-61 (ไม่มีไฟล์ร่วม — CORE-61 ไม่แตะ `core-60-*`/`core-57-*`/`cart-totals`), ∥ GB-17 |
| CORE-63 | (storefront เล็ก — Q-C10 = ก owner 2026-11-17, #369 CORE-58) zero-width ในช่องที่อยู่ไม่บังคับของ checkout + ฟอร์มที่อยู่หน้าบัญชี ใช้ `trimInvisible` เดิม, ช่องบังคับว่างหลังตัด → ข้อความไทยไม่เรียก API (กฎข้อ 121) — ☑ #386 (owner สั่งทำ 2026-11-17) | `src/lib/data/{cart,customer}.ts`, `src/lib/util/` (ย้าย `REQUIRED_ADDRESS_FIELDS`/`MISSING_ADDRESS_MESSAGE`), `src/core-63-address-invisible.test.ts` (ใหม่), `e2e/core-63-address-invisible.spec.ts` (ใหม่) | ~80 LOC + unit; e2e ~70 LOC | AC-162 | PR เอกสารรอบ 32 merge; CORE-58 ☑ #369; ไม่บล็อก release | ไม่ชน CORE-62 (`cart-totals`/`core-57`/`core-60`) และ CORE-61 (ไฟล์ e2e อื่น); `src/lib/data/cart.ts` ไม่มี task อื่นแตะ → ∥ ทุกตัว |
(รอบ 32) CORE-61 ∥ CORE-62 ∥ CORE-63 ∥ GB-17 (spec 04) ∥ ADM-27 (spec 08) ∥ OPS-26 (spec 07) เริ่มขนานกันได้ — ไฟล์ชนกันคู่เดียว CORE-61 × ADM-27 (ไฟล์ e2e admin) ให้ CORE-61 merge ก่อน; มี UI: CORE-62, CORE-63 (ต้องผ่าน qa);
ลำดับ merge ที่แนะนำ: GB-17 → CORE-61 → CORE-62 → CORE-63 → ADM-27, OPS-26 อิสระ (เล็กไปใหญ่; CORE-61 เปลี่ยนแค่ test จึง merge ก่อนตัวที่มี UI เพื่อลด flaky ใน CI ของตัวถัดไป)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 32)
- (review #381) `waitForTimeout(1_000)` หลัง refetch ล้มใน e2e กฎ 24d (`e2e/evoucher-admin-pool-page.spec.ts:483`, `e2e/group-buy-admin-pages.spec.ts:391`, `e2e/affiliate-admin-forms.spec.ts:456`) — เป็นหน้าต่างของ negative assertion
  ("ไม่มี testid error") หลัง request ล้มครบ 2 ครั้งแล้ว ไม่มีเงื่อนไขบวกให้รอแทน → คงไว้ (comment ในโค้ดอธิบายอยู่แล้ว)
- (CI run 43475980049) `e2e/affiliate-admin-forms.spec.ts:47` AC-12 ล้มครั้งเดียว ไม่พบสาเหตุในโค้ด test → เปิด task เมื่อเกิดซ้ำ (แนบ log/trace) — **เกิดซ้ำแล้ว (#388 run 44071909424) → รอบ 33 owner สั่งเปิด ADM-28 (spec 08 กฎ 32, AC-33)**

### Open questions (รอบ 32)
- ~~**Q-C10**~~ ✅ **owner ตอบ ก 2026-11-17** → กฎข้อ 121, AC-162, CORE-63 (storefront ล้วน; qa #369 O-2 ยอมรับ); คำถามเดิม: (#369 CORE-58 + qa #369 O-2 — ขอบเขตของกฎข้อ 116 เดิม) อักขระ zero-width ที่ยังเหลือ: ช่อง**ไม่บังคับ**ของ `setAddresses` (`company`/`province`/`phone` — `src/lib/data/cart.ts:533–538` ส่งค่าดิบ) และฟอร์มที่อยู่ในหน้าบัญชี
  (`addCustomerAddress`/`updateCustomerAddress` ใน `src/lib/data/customer.ts:479`, `:538` ไม่ตัดแม้แต่ white space — ช่องบังคับที่เป็นช่องว่างล้วนผ่าน `required` ของ browser ได้) ส่วน Store API ของ Medusa รับ string อะไรก็ได้:
  (ก) **[แนะนำ]** storefront ล้วน: ทุกช่องของ `setAddresses` ผ่าน `trimInvisible` (ช่องไม่บังคับที่ว่างหลังตัดส่ง `""`), ฟอร์ม `/account/addresses` ตัดแบบเดียวกันและช่องบังคับว่างหลังตัด → ข้อความไทยแบบ `MISSING_ADDRESS_MESSAGE` ไม่เรียก API;
      qa #369 O-2 (ช่องที่มีแต่ ZWSP ยังแสดงค่าที่พิมพ์หลัง error) ยอมรับ — ฟอร์มคงค่าที่ผู้ใช้พิมพ์ตามปกติ — เหตุผล: ใช้ helper เดิมของ CORE-58, ทุกทางที่ลูกค้าบันทึกที่อยู่ผ่าน storefront ถูกครอบ; ผลกระทบ: task storefront ~80 LOC + unit + e2e หน้าบัญชี 1 เคส
  (ข) (ก) + validation ฝั่ง backend: middleware ของเราบน `POST /store/carts/:id` และ `/store/customers/me/addresses*` ปฏิเสธช่องบังคับที่ว่างหลังตัด → 400 — ครอบ client อื่นนอก storefront; ผลกระทบ: +~150 LOC + integration test,
      เพิ่ม middleware บน route core ของ Medusa (แตะ `src/api/middlewares.ts` — จุดที่เคย conflict), ข้อความ 400 ต้อง map เป็นไทย
  (ค) คงเดิม ไม่มี task — ผลกระทบ: ที่อยู่ในหน้าบัญชีที่เป็นช่องว่าง/zero-width ล้วนบันทึกได้ แล้วเมื่อเลือกใช้ตอน checkout จะถูกกฎข้อ 116 ปฏิเสธ (ลูกค้าต้องแก้ที่ checkout)
- (บันทึก) ข้อ (4) ของ follow-up ปิดรอบ 30/31 (ป้าย "ก่อนส่วนลด" เมื่อลดแค่ค่าส่ง) **owner ตัดสินแล้ว 2026-11-17** ไม่เป็นคำถาม → กฎข้อ 120, CORE-62

## Follow-up รอบ 33 (2026-11-17 — เอกสารล้วน: คำตัดสินของ owner ต่อ follow-up ปิดรอบ 32)
ที่มา: ROADMAP หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 32)" กลุ่ม ก — owner ตัดสิน 2026-11-17: (1) = ก "ให้ลดตามที่ตั้งเป๊ะ" → CORE-64 (หัวข้อนี้); (2) = ข คงเดิม → ยอมรับใน v1 (ข้างล่าง);
(3) = ก หยุด วัดตอนมี staging → spec 07 (รายการก่อน go-live); (4) = เปิด task หาสาเหตุ → ADM-28 (spec 08 กฎ 32, AC-33); (5) = คงเดิม → ยอมรับใน v1 (ข้างล่าง) ·
ตรวจโค้ดบน develop `1c55193f` และ `@medusajs/dashboard` 2.22.1 ที่ติดตั้ง (path ย่อจาก `node_modules/@medusajs/dashboard/src/routes/promotions/`):
- **ฟอร์มสร้าง promotion ของ dashboard ตั้ง `is_tax_inclusive` ได้แล้ว**: สวิตช์ "Does promotion include taxes?" (`promotions.form.taxInclusive.title`, คำอธิบาย "Enable this field to apply the promotion after taxes")
  render เมื่อ template ไม่ซ่อน field นี้ (`promotion-create/components/create-promotion-form/create-promotion-form.tsx:602–634`) และส่งใน body ของ `POST /admin/promotions` (`:98`, `:160`);
  template ที่**แสดง**สวิตช์ = แบบ fixed ทั้งสอง — `amount_off_products` และ `amount_off_order` (`create-promotion-form/templates.ts:3–11`, `:38–70`);
  template ที่**ซ่อน** = `percentage_off_product`, `percentage_off_order`, `buy_get`, `shipping_discount` (`templates.ts:13–36`); **ค่าเริ่มต้น `false`** (`create-promotion-form.tsx:59`) → admin ต้องเปิดเองทุกครั้ง
- ฟอร์มแก้ (`promotion-edit-details/components/edit-promotion-form/edit-promotion-details-form.tsx:204–212`) แสดงสวิตช์เฉพาะ `value_type === "fixed"` และ `type === "standard"` และตั้งกลับเป็น `false` เมื่อไม่ใช่ fixed (`:107–111`);
  หน้า detail แสดงค่า "Tax Inclusive" True/False (`promotion-detail/components/promotion-general-section/promotion-general-section.tsx:192`) → admin ตรวจย้อนหลังได้โดยไม่ต้องสร้างอะไรเพิ่ม
- promotion ที่โค้ดของเราสร้าง: group buy ตั้ง `is_tax_inclusive` ค่าเริ่มต้น `true` อยู่แล้ว (spec 04 กฎข้อ 12 — `src/api/admin/group-buy/validators.ts:42`, `src/workflows/group-buy/campaign.ts:229`, `src/admin/lib/group-buy-form.ts:61`);
  `src/scripts/seed.ts` ไม่สร้าง promotion; `src/scripts/seed-load.ts:98–117` สร้างแบบ percentage (ไม่กระทบ); flash sale ไม่มีโค้ดสร้าง promotion (admin สร้างใน dashboard — ADR-003);
  e2e ของ storefront ที่สร้าง promotion (`e2e/**` ผ่าน `POST /admin/promotions`) เป็น percentage ทั้งหมด; integration ที่ตั้ง fixed + `false` โดยตั้งใจ (`integration-tests/http/flash-sale-active.spec.ts:131–148` `FS4FIXED100` ตรวจ preview ฝั่ง `false`,
  `integration-tests/http/group-buy-groups.spec.ts:467–479` control ของ AC-20c ของ spec 04) **คงไว้** — เป็น test ของพฤติกรรมฝั่ง `false` ไม่ใช่ promotion ของร้าน
- ไม่มีที่เก็บคู่มือ admin ในโปรเจกต์ (`docs/ops/**` เป็น runbook ฝั่ง ops ที่ unit test อ่านและนับเป็นโค้ด backend ใน `tools/ci/classify-changes.sh`) → คู่มือใหม่ที่ `docs/guides/admin-promotions.md` (เอกสารล้วน)

Status: done (ปิดรอบ 33 2026-11-18 — CORE-64 ☑ #392; owner สั่งทำ 2026-11-17; รอบ 34: Q-C11 = ก owner 2026-11-18 — คู่มือ + test อย่างเดียว ไม่มี task)
**ผล CORE-64 (#392)**: ยืนยันด้วย integration + e2e + qa ผ่าน dashboard จริง — สวิตช์ "Does promotion include taxes?" ของ `@medusajs/dashboard` 2.22.1 (ค่าเริ่มต้นปิด) เปิดแล้ว promotion fixed ลดตรงจำนวนที่ตั้ง (`discount_total` = 100 ทั้ง items/order),
ปิดไว้คลาด ~7% ตามที่ qa #384 O-1 พบ, percentage ไม่กระทบ; ไม่แก้โค้ดใต้ `src/`; คู่มือ admin `docs/guides/admin-promotions.md` (evidence `docs/evidence/core/CORE-64/REPORT.md`)
Out of scope: โค้ดบังคับ/เตือนเมื่อ fixed ไม่ได้ตั้ง `is_tax_inclusive` (widget/middleware — Q-C11 = ก ไม่ทำ), แก้/patch ฟอร์ม promotion ของ dashboard, เปลี่ยน promotion ที่มีอยู่แล้วใน DB, แก้ test ฝั่ง `false` ที่ระบุข้างบน, ลบเบอร์โทร (กฎข้อ 121b — ยอมรับ), แถวค่าจัดส่งเมื่อลด 100% (กฎข้อ 115 — ยอมรับ)

### What Medusa already gives us (รอบ 33)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ส่วนลด fixed ที่เป็นยอดรวม VAT | field `is_tax_inclusive` ของ promotion (Promotion module) — Medusa คิดจำนวน fixed บนฐานรวมภาษีเมื่อ `true` (ยืนยันแล้วใน spec 04 AC-20c: fixed ฿100 บนสินค้า ฿1,070 → `cart.total` ลด 100 พอดี) | ใช้ตามเดิม — ตั้งค่า ไม่มีโค้ด |
| ตั้งค่าผ่าน admin | สวิตช์ "Does promotion include taxes?" ในฟอร์มสร้าง/แก้ promotion ของ `@medusajs/dashboard` 2.22.1 (เฉพาะ fixed — ดูข้อเท็จจริงข้างบน) + ค่า "Tax Inclusive" ในหน้า detail | ใช้ตามเดิม — คู่มือบอกให้เปิดทุกครั้ง |
| ส่วนลด percentage | Medusa คิด % บนฐานตาม `is_tax_inclusive` แต่สัดส่วนเท่ากันทั้งสองฐาน (dashboard ซ่อนสวิตช์ของ template percentage) | ใช้ตามเดิม — ไม่ต้องตั้ง |
| คู่มือ admin | none | custom — เอกสาร `docs/guides/admin-promotions.md` |

### Data model / Workflows / API routes
none

### Business rules (รอบ 33)
122. (CORE-64 — owner ตัดสิน (1) = ก 2026-11-17, qa #384 O-1) promotion แบบ **fixed** (`application_method.type: "fixed"` ทั้ง `target_type` `items` และ `order`) ของร้านตั้ง `is_tax_inclusive: true` **เสมอ** เพราะราคา THB ของร้านรวม VAT (seed) —
     ส่วนลดที่ลูกค้าเห็น (`discount_total`) จึงเท่าจำนวนที่ admin ตั้งพอดี; percentage/buy-get/ส่วนลดค่าส่งไม่ต้องตั้ง:
     (a) admin ตั้งผ่านสวิตช์ "Does promotion include taxes?" ของ dashboard (ค่าเริ่มต้นปิด — ต้องเปิดเองทุกครั้ง) และตรวจที่หน้า detail ว่า "Tax Inclusive" = True — ไม่มีโค้ด admin ใหม่;
         **r73: แทนด้วยกฎข้อ 198 + 206 (CORE-N18/N26 — backend บังคับ true + ข้อความใน admin; owner Q-R73-1 = ก 2026-12-25) — ข้อ (a)(c) นี้และ Q-C11 = ก ถูกแทนแล้ว**;
     (b) คู่มือ `docs/guides/admin-promotions.md` (ภาษาไทย, ชื่อปุ่ม/ป้ายของ dashboard คงอังกฤษตามจริง): ขั้นสร้าง promotion แบบ fixed (template "Amount off products"/"Amount off order") เปิดสวิตช์นี้, ตรวจ "Tax Inclusive" = True ก่อนเปลี่ยนสถานะเป็น active,
         promotion ที่สร้างแล้วแต่ลืมเปิด → แก้ด้วยฟอร์มแก้ (Edit details) ได้, percentage ไม่ต้องตั้ง (สวิตช์ไม่แสดง), ใช้กับ promotion ของ flash sale (ADR-003) ด้วย; group buy ตั้งให้อัตโนมัติ (spec 04 กฎข้อ 12);
         ตัวอย่างตัวเลข: สินค้า ฿1,070 รวม VAT + fixed ฿100 — เปิด → ลด ฿100, ปิด → ลด ~฿107;
     (c) โค้ดของเราที่สร้าง promotion fixed ในอนาคต (script/workflow/e2e helper ที่ไม่ได้ตั้งใจทดสอบฝั่ง `false`) ต้องส่ง `is_tax_inclusive: true` — ตอนนี้ไม่มีจุดที่ต้องแก้ (ดูข้อเท็จจริงข้างบน) → CORE-64 **ไม่แก้โค้ดใต้ `src/`**;
     (d) ถ้าระหว่างทำพบว่า `discount_total` ไม่เท่าจำนวนที่ตั้งแม้ `is_tax_inclusive: true` (เกิน ±0.01) → หยุดและรายงาน planner (ห้ามคำนวณชดเชยเอง)
- (ยอมรับใน v1 — owner (2) = ข คงเดิม 2026-11-17, qa #386 O-2) **กฎข้อ 121b คงเดิม**: ล้างช่อง phone ของที่อยู่ในหน้าบัญชีแล้วบันทึก → ไม่ส่ง key `phone` เบอร์เดิมยังอยู่แม้ขึ้นว่าบันทึกสำเร็จ — ไม่มี task
- (ยอมรับใน v1 — owner (5) คงเดิม 2026-11-17, qa #384 O-2) **กฎข้อ 115 คงเดิม** (รอบ 51: ส่วนลดค่าส่งที่มาจากโค้ดยังแยกบรรทัด "ส่วนลด"; ส่วนลดค่าส่งอัตโนมัติแสดงเป็นค่าจัดส่งหลังลดตามกฎข้อ 158c): ส่วนลดค่าส่ง 100% แสดง "ค่าจัดส่ง ฿10" (`original_shipping_total`) และ "ส่วนลด −฿10" แยกกัน — สูตร subtotal − ส่วนลด + ค่าส่ง = ยอดรวม ตรวจได้ทุกแถว; ไม่มี task

### Acceptance criteria (รอบ 33)
- AC-163 (CORE-64, กฎข้อ 122)
  (a) integration (`apps/backend/integration-tests/http/core-64-promotion-tax-inclusive.spec.ts` ใหม่; region THB ราคารวม VAT + tax rate 7% แบบ fixture ของ AC-20c spec 04; cart สร้างและแก้ด้วย token ของลูกค้าเจ้าของ cart — `integration-tests/helpers/customer.ts`):
      Given สินค้าราคา ฿1,070 (รวม VAT) qty 1 When admin `POST /admin/promotions` แบบ fixed 100 THB `target_type: "items"`, `allocation: "each"`, `is_tax_inclusive: true` (รูป body เดียวกับที่ฟอร์ม dashboard ส่ง) แล้ว `POST /store/carts/:id/promotions` ด้วยโค้ดนั้น
      Then `discount_total` = 100 (±0.01) และ `total` ลดลงจากก่อนใส่โค้ด 100 (±0.01);
      Given แบบเดียวกันแต่ `target_type: "order"`, `allocation: "across"` Then `discount_total` = 100 (±0.01);
      control: fixed 100 items ที่ `is_tax_inclusive: false` Then `|discount_total − 100| > 1` (พฤติกรรมที่ qa #384 O-1 พบ — ยืนยันว่า test แยกสองฝั่งได้);
      percentage 10 ของ items ที่ไม่ส่ง `is_tax_inclusive` และที่ส่ง `true` Then `discount_total` = 107 (±0.01) ทั้งคู่ (10% ของราคารวม VAT — % ไม่กระทบ);
      ข้อมูลที่ test สร้างอยู่ใน `beforeEach`/ใน test (DB reset ทุก test); error ของ axios ห่อเป็น `Error` ที่มีแค่ status/body
  (b) e2e storefront (`apps/storefront/e2e/core-64-promotion-fixed-vat.spec.ts` ใหม่, `evidenceTarget` `{ feature: "core", taskId: "CORE-64" }`, 1280×800, ลูกค้า login เจ้าของ cart, หาภายใน `getByTestId("cart-totals")`):
      Given cart ที่มีสินค้า seed (ราคารวม VAT) และเลือกวิธีจัดส่งแล้ว (helper เดิม เช่น `cartReadyForPayment`) When admin สร้าง promotion fixed 100 items `is_tax_inclusive: true` โค้ดของ test แล้วใช้กับ cart ผ่าน `POST /store/carts/:id/promotions` และ reload `/th/cart`
      Then `cart-discount` `data-value` = 100 (±0.01) และ `cart-subtotal − cart-discount + cart-shipping = cart-total` (±0.01); cleanup promotion ใน `finally` ด้วย `deleteAllThenExpectOk` (กฎข้อ 111); evidence ≤ 2 PNG
  (c) คู่มือ: `docs/guides/admin-promotions.md` มีอยู่, มีคำ "Does promotion include taxes?", "Tax Inclusive", "Amount off products", "Amount off order" และอักษรไทย (`/[฀-๿]/`) — ตรวจด้วย unit (Playwright `unit` project ต่อใน `e2e/core-46-e2e-hygiene.unit.spec.ts` หรือไฟล์ unit ใหม่ของ CORE-64 — เลือกใน PR)
  (d) qa (Playwright MCP — หลักฐาน ไม่ใช่ test ใน CI): สร้าง promotion "Amount off products" ฿100 ผ่านหน้า `/app/promotions/create` ของ dashboard โดยเปิดสวิตช์ตามคู่มือ แล้ว `GET /admin/promotions/:id` ได้ `is_tax_inclusive: true` และหน้า detail แสดง "Tax Inclusive" True;
      ใช้ promotion นั้นกับ cart แล้ว `/th/cart` แสดง `cart-discount` = 100; หน้า core ของ dashboard ไม่มี `data-testid` และเราแก้ไม่ได้ → qa หา element ด้วย role/label เฉพาะขั้นนี้ (บันทึกใน REPORT); รูป ≤ 3 PNG (`docs/evidence/core/CORE-64/REPORT.md`)

### Non-functional (รอบ 33)
none

### Test plan (รอบ 33)
| ระดับ | AC |
|---|---|
| integration (`test:integration:http`) | AC-163(a) — เคส `true` ผ่านบน develop ได้ทันที (Medusa ทำอยู่แล้ว) จึงไม่มีขั้น "ล้มก่อน" ของโค้ด; ขั้น "ล้มก่อน" คือ control `false` ต้องแยกจากเคส `true` (ลองสลับค่าแล้ว test ต้องล้ม — ระบุใน PR) |
| e2e storefront + unit (Playwright) | AC-163(b), (c) |
| qa (manual ผ่าน MCP) | AC-163(d) — มี REPORT |

### Tasks (รอบ 33)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-64 | (owner (1) = ก 2026-11-17, qa #384 O-1) promotion fixed ตั้ง `is_tax_inclusive: true` เสมอ: ยืนยันด้วย integration + e2e ว่าลดเท่าที่ตั้ง (% ไม่กระทบ), คู่มือ admin, qa สร้างผ่าน dashboard จริง — ไม่แก้โค้ดใต้ `src/` (กฎข้อ 122) — ☑ #392 (owner สั่งทำ 2026-11-17; AC-163(c) ใช้ไฟล์ unit ใหม่ `e2e/core-64-admin-promotions-guide.unit.spec.ts`) | `apps/backend/integration-tests/http/core-64-promotion-tax-inclusive.spec.ts` (ใหม่), `apps/storefront/e2e/core-64-promotion-fixed-vat.spec.ts` (ใหม่), `apps/storefront/e2e/core-46-e2e-hygiene.unit.spec.ts` (หรือ unit ใหม่ — AC-163(c)), `docs/guides/admin-promotions.md` (ใหม่) | integration ~120 LOC + e2e ~80 LOC + คู่มือ ~40 บรรทัด | AC-163 | PR เอกสารรอบ 33 merge; ไม่บล็อก release | ∥ ADM-28 (spec 08 — แตะแค่ `e2e/affiliate-admin-forms.spec.ts` (+ `e2e/support/admin.ts` ถ้าจำเป็น)); `core-46-e2e-hygiene.unit.spec.ts` ไม่มี task อื่นที่เปิดแตะ |
(รอบ 33) CORE-64 ∥ ADM-28 (spec 08) เริ่มขนานกันได้ ไม่มีไฟล์ร่วม; CORE-64 มี qa (AC-163(d)); ADM-28 เป็น test-only (ไม่ต้องมี qa REPORT) — ลำดับ merge ที่แนะนำ: ADM-28 → CORE-64 (ลด flaky ใน CI ของตัวถัดไป)

### ยอมรับใน v1 / ไม่เปิด task (รอบ 33)
- (owner (2) = ข 2026-11-17) ลบเบอร์โทรในที่อยู่ของหน้าบัญชีไม่ได้ — กฎข้อ 121b คงเดิม (ดู Business rules รอบ 33)
- (owner (5) คงเดิม 2026-11-17) ส่วนลดค่าส่ง 100% แสดงแถวค่าจัดส่งและส่วนลดแยกกัน — กฎข้อ 115 คงเดิม
- (ADR) ไม่มี ADR ใหม่: ใช้ field/ฟอร์มของ Medusa ตามเดิม ไม่มีทางเลือกที่ต้องตัดสินนอกจาก Q-C11

### Open questions (รอบ 33)
- ~~Q-C11~~ ✅ owner ตอบ ก 2026-11-18 (รอบ 34) → คู่มือ `docs/guides/admin-promotions.md` + test ของ CORE-64 อย่างเดียว ไม่มี task ไม่มี ADR (ทาง ข/ค ไม่ทำ); คำถามเดิม (CORE-64 — ไม่บล็อก CORE-64) ฟอร์มสร้าง promotion ของ dashboard ตั้ง `is_tax_inclusive` ค่าเริ่มต้น `false` (`create-promotion-form.tsx:59`) → ถ้า admin ลืมเปิดสวิตช์ ส่วนลด fixed จะคลาดไป ~7% โดยไม่มีอะไรเตือน; ต้องการกันเพิ่มจากคู่มือไหม:
  (ก) **[แนะนำ]** คู่มือ + test ของ CORE-64 เท่านั้น — เหตุผล: ใช้ของ Medusa ตามเดิม, หน้า detail แสดง "Tax Inclusive" ให้ตรวจก่อนเปิดใช้, ฟอร์มสร้างเริ่มที่สถานะ draft จึงมีจังหวะตรวจก่อน active; ผลกระทบ: ไม่มีงานเพิ่ม, พึ่งวินัยของ admin
  (ข) widget ที่ zone `promotion.details.before` ของ dashboard แสดง `Alert` (`@medusajs/ui`) เมื่อ promotion เป็น fixed และ `is_tax_inclusive` = false (ไม่บล็อก) — ผลกระทบ: task admin ~60 LOC + e2e (หน้า detail ของ Medusa — widget ของเรามี `data-testid` ได้), เตือนหลังสร้างเท่านั้น
  (ค) middleware ของเราบน `POST /admin/promotions` และ `POST /admin/promotions/:id` ปฏิเสธ 400 เมื่อ fixed และ `is_tax_inclusive` ไม่ใช่ `true` — ผลกระทบ: ~100 LOC + integration, แตะ `src/api/middlewares.ts` (จุดที่เคย conflict), ข้อความ error ใน dashboard เป็น toast ข้อความดิบ,
      ต้องจัดการกรณีแก้ `value_type` ผ่าน route อื่นของ promotion ด้วย และบล็อก promotion ฝั่ง `false` ที่ test ตั้งใจสร้าง (ต้องแก้ test เดิม) — ควรมี ADR เพราะเปลี่ยนพฤติกรรมของ route core

## Follow-up รอบ 36 ส่วนที่ 2 (2026-11-18 — owner ตัดสินราคาซ้ำในหน้า order-completed)
Status: done (ปิดรอบ 36 2026-11-18 — CORE-65 ☑ #406; owner สั่งทำ 2026-11-18; ไม่บล็อก release) · Out of scope: หน้า cart/checkout (`LineItemUnitPrice` ในตะกร้าคงเดิม — กฎข้อ 105c, AC-142), แก้ `LineItemUnitPrice`/`LineItemPrice` เอง, รูปแบบเงิน, `data-value` float ของ `cart-totals` (ยอมรับแล้วใน "Follow-up รอบ 30")
ที่มา: ROADMAP "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31)" กลุ่ม ค (qa #372) — owner ตอบ ข "ตรวจซ้ำบน develop" 2026-11-18; qa ตรวจบน develop `8425a53f` (prod build) **ยังจริง** ที่ 1280 และ 375:
qty 1 ลด 10% แสดง "1x ~~฿590~~ ฿531 ~~฿590~~ ฿531", ไม่ลดแสดง "1x ฿590 ฿590", qty 2 ไม่ซ้ำ (ต่อหน่วย vs รวม) — ต้นเหตุ `apps/storefront/src/modules/order/components/item/index.tsx:39–50` แสดง `LineItemUnitPrice` คู่ `LineItemPrice` เสมอ (ของ Medusa Next.js starter)
**คำตัดสินของ owner 2026-11-18 = ก**: ซ่อนราคาต่อหน่วยเมื่อ `quantity === 1`; ≥ 2 ชิ้นคงแสดงต่อหน่วย + รวมเหมือนเดิม (ทางที่ไม่เลือก: ราคาต่อหน่วยไม่ขีดฆ่า ขีดฆ่าเฉพาะราคารวม)
**ผล CORE-65 (☑ #406; qa `docs/evidence/core/CORE-65/REPORT.md`)**: e2e `core-65-order-item-unit-price.spec.ts` ผ่าน (order 4 ใบ × 1280/375 + account details) — red/green อยู่ใน PR #406 (nit review: log red รันบน test ฉบับก่อนสุดท้าย);
qa บน prod build: order ผ่าน UI จริง qty ผสม 1/1/2/3 → ซ่อนราคาต่อหน่วยเฉพาะแถว qty 1 (ลด/ไม่ลด/ลด 100%/เศษสตางค์), ที่ 375 ไม่ล้น, หน้า cart และ preview ขั้น review ของ checkout ไม่ถูกแตะ (กฎ 123d), e2e ตะกร้าเดิมผ่านโดยไม่แก้; defect ไม่พบ ·
ข้อสังเกต qa → ROADMAP follow-up ปิดรอบ 36: preview ขั้น checkout review แถว qty 1 ยังแสดงราคาซ้ำ (O-1 — ตรงกฎ 123d), price list แบบ sale ไม่มีราคาขีดฆ่าแม้มี `compare_at_unit_price` (O-2 — มีบน develop), โค้ดใช้ `quantity > 1` ผลเท่ากับ `=== 1` (O-3)

### What Medusa already gives us (รอบ 36 ส่วนที่ 2)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคาต่อหน่วย/รวมของ line ใน order | `LineItemUnitPrice`, `LineItemPrice` ของ Medusa Next.js starter (`modules/common/components/…`) + `item.total`/`original_total`/`quantity` ของ Store API | ใช้ตามเดิม — เงื่อนไขการแสดงที่ `Item` ของ order อย่างเดียว ไม่แก้สอง component |

### Data model / Workflows / API routes
none

### Business rules (รอบ 36 ส่วนที่ 2)
123. (CORE-65 — owner ก 2026-11-18) **(แทนด้วยกฎข้อ 159 — รอบ 51, owner 2026-11-29: ราคาต่อชิ้น × จำนวนทุก qty ไม่มีราคารวมต่อแถว; มีผลจน SFUI-24c merge)** `modules/order/components/item/index.tsx` (`Item` ของ order — ใช้ทั้งหน้า order-completed และ `/account/orders/details/[id]` ผ่าน `components/items`):
     (a) `item.quantity === 1` → ไม่ render `LineItemUnitPrice` (ไม่มี `product-unit-price`/`product-unit-original-price` ในแถว); คง `product-quantity` ("1x") และ `LineItemPrice` (`product-price` และ `product-original-price` เมื่อลด);
     (b) `quantity ≥ 2` → เหมือนเดิมทุกอย่าง (ต่อหน่วย + รวม);
     (c) หน้าตาส่วนอื่นของแถวคงเดิม และไม่ล้นแนวนอนที่ 375;
     (d) ไม่แตะหน้า cart/checkout และ `LineItemUnitPrice`/`LineItemPrice` — หน้า account order details เปลี่ยนตามไปด้วยเพราะใช้ `Item` ตัวเดียวกัน (สอดคล้องกัน ไม่ใช่ขอบเขตใหม่)
         — **(รอบ 37)** preview ของ checkout ใช้กฎ (a) ด้วยตามคำตัดสิน owner 2026-11-18 (กฎข้อ 124, CORE-66); หน้า `/cart` คงตามข้อนี้

### Acceptance criteria (รอบ 36 ส่วนที่ 2)
- AC-164 (CORE-65, กฎข้อ 123) e2e ใหม่ `apps/storefront/e2e/core-65-order-item-unit-price.spec.ts` (`evidenceTarget` `{ feature: "core", taskId: "CORE-65" }`, ลูกค้า login เจ้าของ order) — **ล้มบน develop**:
  Given order 4 ใบผ่าน `placeOrder` ของ `e2e/support/medusa.ts` (เพิ่ม option promotion ใน `CartOptions` ได้): {ไม่ลด, ลด 10% แบบ percentage ของ items} × {qty 1, qty 2}
  When เปิดหน้า order-completed ของแต่ละใบที่ 1280×800 และ 375×812 Then ภายใน `getByTestId("order-complete-container")` → `getByTestId("product-row")` 1 แถว:
  (a) qty 1: `product-unit-price` และ `product-unit-original-price` count 0; `product-price` 1 visible และตัวเลขเท่ากับ `item.total` ของ order จาก API (±0.01); ลด → `product-original-price` 1 visible (เท่ากับ `original_total`), ไม่ลด → 0;
  (b) qty 2: `product-unit-price` 1 visible (= `total / 2`) และ `product-price` 1 visible; ลด → `product-unit-original-price` 1 และ `product-original-price` 1; ไม่ลด → ทั้งสอง 0;
  (c) `product-quantity` แสดงจำนวนของ line ทุกกรณี; ที่ 375 `document.documentElement.scrollWidth ≤ 375`;
  (d) หน้า `/account/orders/details/<id>` ของ order qty 1 แบบลด ที่ 1280: ภายใน `order-details-container` เป็นไปตาม (a);
  (e) หาด้วย `data-testid` เท่านั้น (ตัวเลขเทียบหลังตัดอักขระที่ไม่ใช่ตัวเลข/จุด) ไม่ match ป้ายข้อความ; e2e ของตะกร้าเดิม (`core-47-cart-375-long-title`, `core-42-cart-voucher-layout`) ผ่านโดยไม่แก้; ลบ promotion ที่สร้างใน `finally` ด้วยการตรวจ `ok()` (กฎข้อ 119);
  (f) qa REPORT `docs/evidence/core/CORE-65/REPORT.md`: แถวสินค้า qty 1 ลด/ไม่ลด และ qty 2 ลด ที่ 1280 และ 375 — screenshot ≤ 4

### Test plan (รอบ 36 ส่วนที่ 2)
| ระดับ | AC |
|---|---|
| e2e storefront (Playwright) + e2e ตะกร้าเดิมใน CI | AC-164(a)–(e) |
| qa (manual ผ่าน MCP) | AC-164(f) — มี REPORT |

### Tasks (รอบ 36 ส่วนที่ 2)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-65 | (owner ก 2026-11-18 — qa #372, ตรวจซ้ำรอบ 36) `Item` ของ order ไม่แสดงราคาต่อหน่วยเมื่อ `quantity === 1`; ≥ 2 คงเดิม (กฎข้อ 123) — ☑ #406 (owner สั่งทำ 2026-11-18; qa ผ่าน defect ไม่พบ) | `apps/storefront/src/modules/order/components/item/index.tsx`, `apps/storefront/e2e/core-65-order-item-unit-price.spec.ts` (ใหม่), `apps/storefront/e2e/support/medusa.ts` (option promotion ถ้าจำเป็น), `docs/evidence/core/CORE-65/REPORT.md` (qa — session หลัก commit) | ~10 LOC โค้ด + ~150 LOC e2e | AC-164 | PR เอกสารรอบ 36 ส่วนที่ 2 merge; ไม่บล็อก release | ∥ ADM-32, ADM-33 (spec 08) ไม่มีไฟล์ร่วม; ณ ตอนเปิด task (#405 merge) PR ที่เปิดอยู่คือ OPS-28 #403, ADM-31 #404 (ADM-30 #402 merge แล้ว) — ไม่มีไฟล์ร่วม |

## Follow-up รอบ 37 (2026-11-18 — owner ตัดสินข้อ ก (2) และ (4) ของ ROADMAP "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 36)")
Status: done (ปิดรอบ 37 2026-11-19 — CORE-66 ☑ #412, CORE-67 ☑ #415; owner สั่งทำ 2026-11-18; ไม่บล็อก release) · Out of scope: หน้า `/cart` แถว qty 1 (คงราคาต่อหน่วยตามกฎข้อ 123d/105c), ราคาบนหน้าสินค้า/การ์ดสินค้า (starter ใช้ `calculated_price` อยู่แล้ว),
หน้า group buy, แถว `cart-subtotal` ของ `cart-totals` (กฎข้อ 118/120 คงเดิม), รูปแบบเงิน, แก้/patch โค้ดของ Medusa
ที่มา (ตรวจบน develop `99a52afb`):
- qa #406 O-1: `modules/cart/templates/preview.tsx:34–39` (checkout summary ทุก step) render `cart/components/item` `type="preview"` ซึ่งแสดง `LineItemUnitPrice` คู่ `LineItemPrice` เสมอ (`item/index.tsx:168–182`) → แถว qty 1 ราคาซ้ำ (ลดแล้วขีดฆ่าซ้ำสองชุด)
- qa #406 O-2: `order_line_item.compare_at_unit_price` = 500 แต่ `LineItemPrice` (`common/components/line-item-price/index.tsx:17–20`) และ `LineItemUnitPrice` (`line-item-unit-price/index.tsx:16–18`) เทียบแค่ `total` กับ `original_total` → ราคาจาก price list แบบ sale ไม่มีราคาขีดฆ่า;
  ผู้ใช้สอง component: `cart/components/item` (หน้า `/cart` + preview), `order/components/item` (order-completed + account order details), `layout/components/cart-dropdown/index.tsx:186` (`LineItemPrice` อย่างเดียว)
**คำตัดสินของ owner 2026-11-18**: (2) = ข "ใช้กฎข้อ 123a เฉพาะ `type="preview"` หน้า cart คงเดิม"; (4) = ทำ (แม้ข้อแนะนำเดิมคือคงเดิม) — ใช้ `compare_at_unit_price` ที่ Medusa เก็บไว้ และไม่ซ้อนกับการขีดฆ่าจาก promotion

### What Medusa already gives us (รอบ 37)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ราคาก่อน sale ของ line | `compare_at_unit_price` ของ cart/order line item — core-flows 2.22.1 ตั้งให้เมื่อ `calculated_price.price_list_type === "sale"` และ `original_amount ≠ calculated_amount` (`cart/utils/prepare-line-item-data.js:15–22`) แล้วคัดลอกลง order | ใช้ตามเดิม — อ่าน field ที่มีอยู่ ไม่คำนวณราคาเดิมเอง |
| field ใน payload ของ storefront | `*items` ใน `retrieveCart` (`lib/data/cart.ts:53`) และ `retrieveOrder` (`lib/data/orders.ts:20`) ขยายทุก column ของ line item | ใช้ตามเดิม — builder ยืนยันใน e2e ว่า field มาจริง; ถ้าไม่มาเพิ่ม `+items.compare_at_unit_price` ใน fields (ไม่เพิ่ม route) |
| ราคาต่อหน่วย/รวม + ขีดฆ่า | `LineItemUnitPrice`/`LineItemPrice` ของ Medusa Next.js starter | ขยาย — เปลี่ยนแหล่ง "ราคาเดิม" ผ่าน pure helper เดียว (ผู้ใช้ 2 component) ไม่สร้าง component ใหม่ |

### Data model / Workflows / API routes
none

### Business rules (รอบ 37)
124. (CORE-66 — owner ข 2026-11-18; qa #406 O-1) **(แทนด้วยกฎข้อ 159 — รอบ 51, owner 2026-11-29: ราคาต่อชิ้น × จำนวนทุก qty ไม่มีราคารวมต่อแถว; มีผลจน SFUI-24c merge)** `modules/cart/components/item/index.tsx` เมื่อ `type="preview"` (checkout summary):
     (a) `item.quantity === 1` → ไม่ render `LineItemUnitPrice` (ในแถวไม่มี `product-unit-price`/`product-unit-original-price`); คงจำนวน ("1x") และ `LineItemPrice` (`product-price`, `product-original-price` เมื่อลด);
     (b) `quantity ≥ 2` → เหมือนเดิม (ต่อหน่วย + รวม);
     (c) ตัวเลขจำนวนในแถว preview ห่อด้วย `data-testid="product-quantity"` (แบบ `order/components/item:37`) — ข้อความที่เห็นเท่าเดิม;
     (d) `type="full"` (หน้า `/cart`) ไม่เปลี่ยนทุกพิกเซล (คอลัมน์ราคาต่อหน่วยของ qty 1 ยังอยู่ — กฎข้อ 105c, AC-142); ไม่แตะ `LineItemUnitPrice`/`LineItemPrice`;
     (e) (nit review #406 — แตะไฟล์ e2e ของ CORE-65 เท่านั้น) `e2e/core-65-order-item-unit-price.spec.ts` เทียบตัวเลขด้วย `toBeCloseTo(…, 2)` แทนการปัด 2 ตำแหน่ง และยกเลิก order ที่สร้างใน `finally`
         ผ่าน `POST /admin/orders/:id/cancel` ด้วยการตรวจ `ok()` (กฎข้อ 119)
         — **(ปิดรอบ 37 แก้ถ้อยคำ — review #412/#415)** "`toBeCloseTo(…, 2)`" ในข้อนี้และ AC-165/AC-166 หมายถึงเทียบได้ไม่เกินการปัดแสดงผล 2 ตำแหน่ง:
         ใช้ `expectAmounts`/`expectAmountClose` ของ `e2e/support/amounts.ts` (CORE-67 #415 ย้ายจาก core-65/66) ที่ยอม `|actual − expected| ≤ 0.005 + 1e-6`
         (`toBeCloseTo(v, 2)` ของ Playwright ต้องต่าง < 0.005 จึงล้มเมื่อค่าจริงลงท้าย .xx5 พอดี — ไม่ใช้ `toBeCloseTo` ตรงในเคสราคาอีก)
125. (CORE-67 — owner สั่งทำ 2026-11-18; qa #406 O-2) **(รอบ 51: (b)–(d) แทนด้วยกฎข้อ 159b — ขีดฆ่าเฉพาะราคาต่อชิ้น; หมายเหตุ "คงเดิม" ของ (f) (owner 2026-11-19) ถูกแทนด้วยคำตัดสิน 2026-11-29; มีผลจน SFUI-24c merge)** ราคาขีดฆ่าของ line ใช้ `compare_at_unit_price` เมื่อมี (ทุกที่ที่ใช้ `LineItemPrice`/`LineItemUnitPrice`: `/cart`, preview ของ checkout, cart dropdown, order-completed, account order details):
     (a) pure helper ใน `src/lib/util/` (เช่น `line-item-compare-at.ts` + `.test.ts`) คืน "ยอดอ้างอิงก่อนลด" ของทั้ง line:
         ถ้า `compare_at_unit_price` เป็นตัวเลข, `unit_price > 0` และ `compare_at_unit_price − unit_price > 0.005` → `compare_at_unit_price × original_total ÷ unit_price`
         (= ราคาเดิมต่อหน่วย × จำนวน ปรับฐานภาษีเดียวกับ `original_total` — ราคารวม VAT ได้ `compare_at × quantity`); นอกนั้น → `original_total ?? 0` (พฤติกรรมเดิม);
     (b) `LineItemPrice`: ราคาขีดฆ่า (`product-original-price`) = ยอดอ้างอิงของ (a); แสดงเมื่อ `total` น้อยกว่ายอดอ้างอิงเกิน 0.005; % ของ style `default` คิดจากยอดอ้างอิง; ราคาปัจจุบัน (`product-price`) = `total` เดิม;
     (c) `LineItemUnitPrice`: ราคาขีดฆ่าต่อหน่วย (`product-unit-original-price`) = ยอดอ้างอิง ÷ `quantity`; ราคาต่อหน่วย = `total ÷ quantity` เดิม;
     (d) **ไม่ซ้อน**: line ที่มีทั้ง sale และ promotion มีราคาขีดฆ่า**ตัวเดียว**ต่อ component (= ยอดอ้างอิงจาก `compare_at_unit_price`) และราคาปัจจุบันคือ `total` หลังทุกส่วนลด;
     (e) line ที่ไม่มี `compare_at_unit_price` (หรือไม่มากกว่า `unit_price`) แสดงเหมือนเดิมทุกตัวเลข — e2e ตะกร้า/order เดิมผ่านโดยไม่แก้;
     (f) ไม่แตะ `cart-totals` (แถว subtotal ยังเป็น `original_item_total` ของ Medusa — กฎข้อ 81/118/120), ไม่คำนวณยอดจาก `variant.calculated_price` เอง, ไม่เพิ่ม route; กฎข้อ 123/124 (ซ่อนราคาต่อหน่วยเมื่อ qty 1) ยังใช้
         — **หมายเหตุ (ปิดรอบ 37 — qa #415 O-1; owner ตัดสิน 2026-11-19 = คงเดิม)**: แถวสินค้าแบบ sale ขีดฆ่าจากราคาเดิม (เช่น ฿1,000 สำหรับ ฿500 × 2) แต่แถวแรกของ `cart-totals`
           ("ยอดรวมสินค้าก่อนส่วนลด" — กฎข้อ 118/120) เป็น `original_item_total` ของ Medusa ซึ่งคิดจากราคา price list แล้ว (฿900) — ส่วนต่างของ sale จึงไม่อยู่ในสรุปยอด
           และป้าย "ก่อนส่วนลด" ขึ้นเฉพาะเมื่อมีส่วนลดจาก promotion; ยอมรับตามนี้ ไม่มี task (ไม่คำนวณยอดเองจาก `compare_at_unit_price`); ข้อสังเกตเดิมคง: ที่ < `small` หน้า `/cart` ซ่อนคอลัมน์ราคาต่อหน่วยทุก qty (qa #415 O-2 — พฤติกรรมของ starter)

### Acceptance criteria (รอบ 37)
- AC-165 (CORE-66, กฎข้อ 124) ☑ #412 (a–f ผ่าน: red บน develop `e9352c91` — preview แถว qty 1 มี `product-unit-price` 1 (คาด 0) → green core-66 + core-65 (หลังแก้ตามกฎข้อ 124e) + core-42/core-47 5/5; qa ที่ 1280/375 defect ไม่พบ — `docs/evidence/core/CORE-66-tests.txt`, `CORE-66/REPORT.md`) e2e ใหม่ `apps/storefront/e2e/core-66-checkout-preview-unit-price.spec.ts` (`evidenceTarget` `{ feature: "core", taskId: "CORE-66" }`, ลูกค้า login เจ้าของ cart) — **ล้มบน develop**:
  Given cart 4 ใบ {ไม่ลด, ลด 10% แบบ percentage ของ items} × {qty 1, qty 2} (ใช้ helper เดิมของ `e2e/support/medusa.ts`) When เปิด `/<cc>/checkout` ที่ 1280×800 และ 375×812 Then ภายใน `getByTestId("items-table")` → `product-row` 1 แถว:
  (a) qty 1: `product-unit-price` และ `product-unit-original-price` count 0; `product-price` 1 visible = `item.total` จาก Store API (`toBeCloseTo(…, 2)`); ลด → `product-original-price` 1 (= `original_total`), ไม่ลด → 0;
  (b) qty 2: `product-unit-price` 1 (= `total / 2`) และ `product-price` 1; ลด → `product-unit-original-price` 1 และ `product-original-price` 1;
  (c) `product-quantity` แสดงจำนวนของ line; ที่ 375 `document.documentElement.scrollWidth ≤ 375`;
  (d) `/<cc>/cart` ของ cart qty 1 แบบลด ที่ 1280: `product-unit-price` 1 visible (หน้า cart ไม่เปลี่ยน — กฎข้อ 124d);
  (e) หาด้วย `data-testid` เท่านั้น; e2e เดิม (`core-47-cart-375-long-title`, `core-42-cart-voucher-layout`, `core-65-order-item-unit-price` หลังแก้ตามกฎข้อ 124e) ผ่าน; ลบ promotion ใน `finally` ด้วยการตรวจ `ok()`;
  (f) qa REPORT `docs/evidence/core/CORE-66/REPORT.md`: แถว preview qty 1 ลด/ไม่ลด และ qty 2 ลด ที่ 1280 และ 375 — screenshot ≤ 3
- AC-166 (CORE-67, กฎข้อ 125) ☑ #415 (a–d ผ่าน: red — unit หา `./line-item-compare-at` ไม่เจอ, e2e `/cart` ของ S1 ไม่มี `product-original-price` (0 คาด 1) แม้ Store API ส่ง `compare_at_unit_price` = 500 → green unit 7/7, e2e ใหม่ + เดิม 8/8;
  ไม่ต้องแก้ `lib/data/{cart,orders}.ts`; qa: sale ล้วน/sale + promotion ขีดฆ่าตัวเดียวทุกหน้า, defect ไม่พบ — `docs/evidence/core/CORE-67-tests.txt`, `CORE-67/REPORT.md`)
  (a) unit Vitest ของ helper — ล้มก่อนมีโค้ด: ไม่มี `compare_at_unit_price` → `original_total`; `{ unit_price: 450, compare_at_unit_price: 500, quantity: 2, original_total: 900 }` → 1000;
      compare ≤ unit (`450`/`450`, `450`/`449.999`) → `original_total`; ฐานไม่รวมภาษี `{ unit_price: 100, compare_at_unit_price: 120, quantity: 1, original_total: 107 }` → 128.4 (±0.001); `unit_price` 0 → `original_total`; field เป็น null/undefined → `original_total ?? 0`;
  (b) e2e ใหม่ `apps/storefront/e2e/core-67-sale-price-strikethrough.spec.ts` (`evidenceTarget` CORE-67) — **ล้มบน develop**: Given สินค้าที่ variant ราคาฐาน THB 500 และ price list `type: "sale"` `status: "active"` (admin API) ตั้ง THB 450;
      cart ของลูกค้า: S1 = sale qty 1, S2 = sale qty 2, SP = sale + promotion 10% ของ items qty 1; ก่อน assert UI ตรวจจาก Store API (fields เดียวกับ storefront) ว่า line มี `compare_at_unit_price` = 500 (ถ้าไม่มี → เพิ่ม field ตามตาราง "What Medusa already gives us" แล้วจึงผ่าน)
      Then ค่าที่คาด `ref = compare_at_unit_price × original_total ÷ unit_price` จาก API (`toBeCloseTo(…, 2)`):
      (b1) `/<cc>/cart` 1280: S2 `product-unit-original-price` = `ref / 2`, `product-unit-price` = `total / 2`, `product-original-price` = `ref`, `product-price` = `total`;
      (b2) checkout preview (`items-table`): S1 ไม่มีราคาต่อหน่วย (กฎข้อ 124), `product-original-price` 1 = `ref`; S2 มีทั้งต่อหน่วยและรวม;
      (b3) SP: ทุกหน้าที่ตรวจ (`/cart`, preview, order-completed หลัง `placeOrder`) มี `product-original-price` **1** ตัวต่อแถว = `ref` (500 ไม่ใช่ 450) และ `product-price` = `total` (หลัง promotion);
      (b4) order-completed ของ S1 (`order-complete-container`): `product-original-price` 1 = `ref`, `product-price` = `total`;
      (b5) ลบ price list, promotion และยกเลิก order ใน `finally` ด้วยการตรวจ `ok()` (กฎข้อ 119); หาด้วย `data-testid` เท่านั้น;
  (c) e2e เดิมของตะกร้า/checkout/order (รวม `core-65`, `core-66`, `core-64-promotion-fixed-vat`) ผ่านโดยไม่แก้ assertion (CI `storefront-e2e`);
  (d) qa REPORT `docs/evidence/core/CORE-67/REPORT.md`: sale ล้วน และ sale + promotion ใน `/cart`, preview, order-completed (1280 และ 375 อย่างน้อยหน้าละ 1 จุด) + cart dropdown ของ sale — screenshot ≤ 5

### Test plan (รอบ 37)
| ระดับ | AC |
|---|---|
| e2e storefront + e2e เดิมใน CI + qa | AC-165 |
| unit Vitest + e2e storefront + e2e เดิมใน CI + qa | AC-166 |

### Tasks (รอบ 37)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | ชนกับงานที่กำลังทำ |
|----|------|------|------|----|---------|------|
| CORE-66 | (owner ข 2026-11-18 — qa #406 O-1) preview ของ checkout ไม่แสดงราคาต่อหน่วยเมื่อ qty 1; หน้า cart คงเดิม + nit review #406 ใน e2e ของ CORE-65 (กฎข้อ 124); red→green: AC-165a ล้มบน develop (`product-unit-price` 1 ในแถว qty 1); qa — ☑ #412 (owner สั่งทำ 2026-11-18; qa ผ่าน defect ไม่พบ) | `apps/storefront/src/modules/cart/components/item/index.tsx`, `apps/storefront/e2e/core-66-checkout-preview-unit-price.spec.ts` (ใหม่), `apps/storefront/e2e/core-65-order-item-unit-price.spec.ts`, `apps/storefront/e2e/support/medusa.ts` (ถ้าต้องมี helper cart), `docs/evidence/core/CORE-66/REPORT.md` (qa — session หลัก commit) | ~10 LOC โค้ด + ~150 LOC e2e | AC-165 | PR เอกสารรอบ 37 merge; ไม่บล็อก release | ∥ GB-18 (spec 04), ADM-34–36 (spec 08) — ไม่มีไฟล์ร่วม |
| CORE-67 | (owner สั่งทำ 2026-11-18 — qa #406 O-2) ราคาขีดฆ่าจาก `compare_at_unit_price` (price list แบบ sale) ใน cart/preview/dropdown/order ไม่ซ้อนกับ promotion (กฎข้อ 125); red→green: unit AC-166a และ e2e AC-166b ล้มบน develop (ไม่มี `product-original-price` ของ S1); qa — ☑ #415 (หลัง CORE-66 #412; helper `e2e/support/amounts.ts` ใช้ร่วม core-65/66/67; qa ผ่าน defect ไม่พบ) | `apps/storefront/src/lib/util/line-item-compare-at.ts` (ใหม่ + `.test.ts`), `apps/storefront/src/modules/common/components/line-item-price/index.tsx`, `apps/storefront/src/modules/common/components/line-item-unit-price/index.tsx`, `apps/storefront/src/lib/data/{cart,orders}.ts` (เฉพาะถ้า field ไม่มาใน payload), `apps/storefront/e2e/core-67-sale-price-strikethrough.spec.ts` (ใหม่), `apps/storefront/e2e/support/medusa.ts` (helper price list ถ้าจำเป็น), `docs/evidence/core/CORE-67/REPORT.md` (qa — session หลัก commit) | ~40 LOC โค้ด + ~60 LOC unit + ~200 LOC e2e | AC-166 | **CORE-66 merge** (e2e ของ preview ตามกฎข้อ 124 + `e2e/support/medusa.ts` ร่วม); ไม่บล็อก release | ∥ GB-18, ADM-34–36 — ไม่มีไฟล์ร่วม |

หมายเหตุจาก CORE-1:
- CORE-2: seed ต้องใส่ metadata ของ store/region ที่ storefront อ่าน (key และค่า default ตาม
  `apps/backend/src/lib/region-store-policies.ts` เช่น `return_window_days`, `shipping_rate`) ลงใน region ที่สร้าง
  เพราะ migration script `region-store-policies.ts` เติมให้เฉพาะ region ที่มีอยู่แล้วตอน `db:migrate`
- CORE-6: ต้องลบ `if: ${{ false }}` ของ job `storefront-e2e` ใน `.github/workflows/ci.yml` เพื่อเปิด e2e ใน CI

## Follow-up รอบ 40 (2026-11-21 — การทดสอบ manual เฟส 3a/9 บน v0.2.0; owner สั่งแก้ทั้งหมดใน release เดียวก่อน go-live)
Status: done (ปิดรอบ 41 2026-11-23 — ☑ ทุก task: CORE-68 #462, CORE-69 #449, CORE-70 #459, CORE-71 #448, CORE-72 #455, CORE-73 #458, CORE-74 #431, CORE-75 #465)
Goal (owner's words): แก้ bug/UX ที่เจอในการทดสอบ manual — "10 ข้อ + ทุกข้อที่ต้องตัดสิน" รวมใน release เดียวแล้วค่อย go-live; owner 2026-11-21 เพิ่มเรื่องที่เคยเป็น follow-up ให้ทำในแผนเดียวกัน
Out of scope: หน้า order ใน admin แสดงราคารวม VAT, ฟอร์ม Refund ของ Medusa ค่าเริ่มต้นยอดเต็ม, ป้าย (ICT) บนเครื่อง UTC (owner ไม่ทำ — พฤติกรรมที่ยอมรับ); แผนทดสอบ manual (Claude Docs) session หลักแก้เอง
งานรอบ 40 ใน spec อื่น: spec 02 EV-19..22, spec 03 FS-20..22, spec 04 GB-20..25, spec 05 AF-24, spec 06 PAY-8..9, spec 07 OPS-30..32, spec 08 ADM-39..42

### What Medusa already gives us (รอบ 40)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| รายการ order แบ่งหน้า | `GET /store/orders?limit&offset` คืน `count` (starter `listOrders(limit, offset)`) | ใช้ตามเดิม — เพิ่มแค่ UI แบ่งหน้า (กฎข้อ 126) |
| ค้นหาสินค้า | `POST /store/search` (index + `@medusajs/instantsearch-adapter` — drawer, `/store`) และ `GET /store/products?q=` (หน้า `/search`) — **สองกลไก ผลต่างกัน** | ใช้ `/store/search` ทุกที่ (กฎข้อ 128, Q-C12) |
| routing ของ InstantSearch | `routing`/`stateMapping` ของ `react-instantsearch` | ใช้ตามเดิม map `?q=` (กฎข้อ 128) |
| ตรวจตัวตนที่มีอยู่ | `POST /auth/customer/emailpass/register` → 401 `Identity with email already exists`; token จาก login มี `actor_id` เมื่อมี customer แล้ว | ใช้ตามเดิม (กฎข้อ 131) |
| สถานะ order ก่อนส่งอีเมล | `query.graph` entity `order` field `status` | ใช้ตามเดิม (กฎข้อ 132) |

### Business rules (รอบ 40)
126. (CORE-68) หน้า `/<cc>/account/orders` แสดง order ปกติหน้าละ 10 พร้อมแบ่งหน้าจาก `count` ของ Medusa (`orders-pagination`, `?page=` 1-based, หน้าเกินจำนวน → หน้าสุดท้าย) ใช้ component แบ่งหน้าเดิมของ starter (`modules/store/components/pagination`) ไม่สร้างใหม่;
     หน้า overview ของ account คง 5 ล่าสุด + ลิงก์ "ดูทั้งหมด"; รายการ group buy (GB-8) คงเดิม
127. (CORE-69) `?step=review` (หรือ step ใดที่ข้อมูลก่อนหน้ายังไม่ครบ) เมื่อ cart ยังไม่มี payment session ที่ใช้ได้ → redirect ไป `step=payment` (ขั้นแรกที่ยังไม่เสร็จ — ขยายกฎของ CORE-45 ให้ครอบขั้นชำระเงิน) ไม่ค้างหน้า review ที่ไม่มีปุ่ม
     — **ข้อยกเว้น** (PAY-19 D-2, session หลักตัดสิน 2026-11-24): ขั้นก่อนหน้าเสร็จแล้วและ `refundedWithoutSession(cart)` เป็นจริง → คงขั้น review เพื่อแสดง notice คืนเงิน — spec 06 กฎข้อ 21(e) มาก่อนกฎข้อนี้เฉพาะกรณีนั้น
     — **แก้ 2026-11-29 (PAY-27, spec 06 กฎข้อ 29i)**: การตัดสิน review→payment ของกฎนี้ทำฝั่ง client ใน `Review` (`router.replace`) ไม่ใช่ `checkout-form` (server) —
       server action ที่ revalidate ทำให้ server render หน้า review ใหม่ใน response ของ action และ server แยก "session เพิ่งถูกลบเพราะยอดเปลี่ยน" ออกจาก "ไม่เคยมี session" ไม่ได้;
       session ที่ใช้ได้ = `pending`/`requires_more` (spec 06 กฎข้อ 30f)/`authorized` หรือ gift card ยอด 0;
       **ข้อยกเว้นที่ 2**: `payment_sessions` ว่างหลังเคยเห็น session ระหว่างที่ขั้น review เปิดต่อเนื่อง → คงขั้น review (spec 06 กฎข้อ 29a/e); ขั้นก่อนหน้า (address/delivery) ไม่ครบยัง redirect ฝั่ง server ตามกฎข้อ 99/103
128. (CORE-70 — owner "ผลตรงกัน + `/store` รับ `?q=`") (a) drawer, หน้า `/<cc>/search?q=` และ `/<cc>/store?q=` ใช้ `POST /store/search` เดียวกัน (adapter/`searchClient` เดิม) ด้วยพารามิเตอร์เดียวกัน → ผลชุดเดียวกัน;
     builder หาสาเหตุที่ drawer ค้น "shirt" ไม่เจอ (เช่น `match_strategy`, field ที่ index, การตัดคำ) แล้วแก้ที่ config ของ index/adapter ไม่ใช่ทำ fallback ไป `GET /store/products?q`;
     (b) `/store?q=<คำ>` ตั้งคำค้นเริ่มต้นของ InstantSearch (map `q` ↔ `product[query]` ใน `stateMapping`) และ URL ของ `/store` หลังพิมพ์ใช้ `q`; (c) หน้า `/search` คง SEO ปัจจุบัน (`robots: noindex`)
129. (CORE-71) คืนสินค้าแล้วล้มเพราะ stock location ไม่มีของ (error ของ Medusa ที่ builder ระบุ type/code จริง) → ข้อความไทย "ไม่สามารถสร้างคำขอคืนสินค้านี้ทางเว็บได้ กรุณาติดต่อร้าน" + ลิงก์ `/contact` (`return-contact-store`) แทน "ลองใหม่"; error อื่นคงเดิม
130. (CORE-72) ลิงก์ตะกร้าใน nav ไม่แสดง "(0)" ระหว่างโหลด: render แรกแสดง "ตะกร้า" ไม่มีตัวเลข (`aria-busy="true"`) จนรู้จำนวนจริง; ตะกร้าว่างจริงจึงแสดง "(0)"
     (เป็นลิงก์ ไม่ใช่ปุ่ม — กฎ 118 spec 09 (r67) ไม่ครอบ; ข้อนี้และข้อ 135 คงเดิม)
131. (CORE-73 — owner 2026-11-21 แทนพฤติกรรมเดิมของ starter ที่ login ให้เงียบๆ) สมัครด้วยอีเมลที่มี**บัญชีลูกค้าแล้ว** (register ได้ `Identity with email already exists` แล้ว login ด้วยรหัสที่กรอกได้ token ที่มี `actor_id`)
     → **ไม่**ตั้ง cookie/session, ไม่สร้าง customer, แสดง `register-email-exists` "อีเมลนี้มีบัญชีแล้ว" + ลิงก์ไปหน้าเข้าสู่ระบบ (`register-login-link`) คงค่าที่กรอก (กฎข้อ 69b);
     รหัสผิด → ข้อความเดียวกัน (ไม่บอกว่ารหัสถูก/ผิด); identity มีอยู่แต่**ยังไม่มี customer** (เช่นอีเมลเดียวกับบัญชี affiliate — `actor_id` ว่าง) → พฤติกรรมเดิม (ผูก customer ใหม่) — เทียบข้อความ Medusa ตามเดิมพร้อมเช็กลิสต์ bump (spec 07 ข้อ 13)
132. (CORE-74 — owner) subscriber ที่ส่งอีเมล `order-placed` อ่าน `order.status` ใหม่ก่อนส่ง: `canceled` → ไม่ส่ง + log info `order_placed_email_skipped_canceled` (กรณี event ค้างใน queue ขณะ worker หยุดแล้ว order ถูกยกเลิกก่อน worker กลับมา);
     สถานะอื่นส่งตามเดิม (รวม order ที่มาจาก group buy — spec 04 กฎข้อ 9)
133. (CORE-75 — owner ตัดสิน 2026-11-21 หลัง review #459) ค้นคำไทยที่อยู่กลาง/ท้ายชื่อสินค้าได้ทุกหน้า: ทุก request ของ `searchClient` (drawer, `/<cc>/search`, `/<cc>/store`)
     ส่ง `search_options.typo_tolerance: true` ของ Medusa — `@medusajs/search-postgres` เพิ่มเงื่อนไข `word_similarity(q, search_text) > 0.3` (pg_trgm ที่ migration ของ provider เปิดไว้) จาก lexeme เดียวของชื่อไทยที่ไม่เว้นวรรค;
     ไม่เพิ่ม infra/tokenizer ไทย; ทุกหน้ายังได้ผลชุดเดียวกัน (กฎข้อ 128); ข้อแลกที่ยอมรับ: ผลใกล้เคียงหลุดมาได้ (จัดอันดับต่ำกว่าคำที่ตรง) และเป็น seq scan ต่อ query;
     ข้อจำกัดที่ยอมรับ (วัดจริง): คำค้นสั้น ≤ 3 อักขระที่อยู่**กลาง**คำ (มีอักษรต่อทั้งหน้าและหลัง เช่น "ยืด" ใน "เสื้อยืดคอกลม") ได้ similarity 0.25 จึงไม่เจอ — ท้ายคำ ("เสื้อยืด Medusa") และคำ ≥ 4 อักขระเจอ;
     ฐานข้อมูลต้องมี `LC_CTYPE` ที่รู้จักอักษรไทย (เช่น `en_US.utf8`/`C.UTF-8`) — `LC_CTYPE=C` ทำให้ pg_trgm ทิ้งอักษรไทยทั้งหมด (ค้นไทยกลางคำไม่ได้เลย)

### Acceptance criteria (รอบ 40)
- ☑ AC-167 (CORE-68, กฎข้อ 126) e2e: ลูกค้าที่มี 12 order → หน้า 1 มี 10 แถว, `orders-pagination` ไปหน้า 2 ได้ 2 แถว (order เก่าสุดอยู่หน้า 2) — ล้มบน develop (ไม่มีหน้า 2); unit ของการคำนวณ offset/page
- ☑ AC-168 (CORE-69, กฎข้อ 127) e2e: cart ที่มีที่อยู่ + วิธีส่งแต่ไม่มี payment session เปิด `/th/checkout?step=review` → URL เป็น `step=payment` ภายใน 5 วินาที และเห็นตัวเลือกการชำระเงิน (ล้มบน develop)
  — (PAY-27 2026-11-29) redirect ย้ายไปฝั่ง client: `e2e/core-69-review-without-payment.spec.ts` ต้องผ่านโดยไม่แก้ค่าที่คาด (รวม 5 วินาที); unit ของ `checkoutRedirectStep` ย้ายไปตาม AC-39 ของ spec 06
- ☑ AC-169 (CORE-70, กฎข้อ 128) e2e (สินค้า tag ตัวอักษร 2 ชิ้นชื่อมีคำเดียวกัน + 1 ชิ้นไม่มี): คำค้นเดียวกันได้ชุด product handle เดียวกันจาก drawer, `/th/search?q=`, `/th/store?q=` (เทียบ set);
  seed "shirt" ใน drawer ได้ ≥ 1 ผล (ล้มบน develop); เปิด `/th/store?q=<คำ>` → ช่องค้นหามีคำนั้นและผลถูกกรอง (ล้มบน develop)
- ☑ AC-170 (CORE-71, กฎข้อ 129) e2e route mock + unit: error stock location ของการคืน → เห็น `return-contact-store` (อักษรไทย + ลิงก์ `/contact`) ไม่เห็นข้อความ "ลองใหม่"; error อื่น → ข้อความเดิม
- AC-171 (CORE-72, กฎข้อ 130) ☑ (ผ่าน: red บน develop `026d3027` — MutationObserver เห็น "ตะกร้า (0)" 11 ครั้งก่อน "(2)" → green `e2e/core-72-cart-count-no-flash.spec.ts` `--repeat-each=3`) e2e: หน่วง request cart 2 วินาที (route mock) ลูกค้าที่มี 2 ชิ้น → ระหว่างรอ `nav-cart-link` ไม่มีข้อความ "(0)" และหลังโหลดเป็น "(2)"; ตะกร้าว่าง → "(0)"
- ☑ AC-172 (CORE-73, กฎข้อ 131) e2e + unit (mock SDK): สมัครด้วยอีเมลลูกค้าที่มีอยู่ + รหัสถูก → อยู่หน้าสมัคร เห็น `register-email-exists` + `register-login-link`, ไม่มี cookie `_medusa_jwt` (ล้มบน develop — login ให้); รหัสผิด → ข้อความเดียวกัน;
  integration/unit: identity ของ affiliate ที่ยังไม่มี customer สมัครเป็นลูกค้าได้ (regression)
- ☑ AC-173 (CORE-74, กฎข้อ 132) integration (mock notification): emit `order.placed` ของ order ที่ `canceled` แล้ว → ไม่มี notification `order-placed` และมี log info; order ปกติ → 1 ฉบับ (ล้มบน develop)
- ☑ AC-174 (CORE-75, กฎข้อ 133) integration (`POST /store/search` ด้วย body เดียวกับ storefront, seed + สินค้า "กางเกงยีนส์ขายาว"): "ยืด" → t-shirt, "สเวตเตอร์" → sweatshirt, "ยีนส์"/"ขายาว" → กางเกง (ล้มก่อนแก้),
  คำนำหน้า "เสื้อ"/"กางเกง" ไม่ถดถอย, "หมวก"/"รองเท้า" ไม่เจอ, "เสื้อ ยืด" อันดับแรกคือ t-shirt; Vitest: adapter ส่ง `typo_tolerance: true`;
  e2e: คำไทยเฉพาะ run กลางชื่อ 2 ชิ้น + 1 ชิ้นไม่มี → drawer, `/th/search?q=`, `/th/store?q=` ได้ชุดเดียวกัน (ล้มบน develop); เวลา query กับสินค้า ~1000 รายการอยู่ใน PR

### Test plan (รอบ 40)
| ระดับ | AC |
|---|---|
| e2e + unit Vitest (+ qa สำหรับงาน UI) | AC-167, AC-168, AC-169, AC-170, AC-171, AC-172, AC-174 |
| integration (`POST /store/search`) | AC-174 |
| integration (mock notification) | AC-173 |

### Tasks (รอบ 40)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| CORE-68 | ☑ #462 — แบ่งหน้า order ในหน้า account (กฎข้อ 126); qa | `apps/storefront/src/lib/data/orders.ts`, `app/[countryCode]/(main)/account/@dashboard/{page,orders/page}.tsx`, `modules/account/components/order-overview`, e2e | ~60 LOC + ~120 LOC test | AC-167 | PR เอกสารรอบ 40 | `orders/page.tsx` (GB-22 แตะรายการ group — คนละ component; ตัวหลัง sync) |
| CORE-69 | ☑ #449 — `?step=review` ไม่มี payment session → `step=payment` (กฎข้อ 127); qa | `modules/checkout/templates/checkout-form` / util step ของ CORE-45, e2e | ~30 LOC + ~80 LOC test | AC-168 | PR เอกสารรอบ 40 | ขั้น review (FS-21 ปุ่ม disabled — คนละ condition; ตัวหลัง sync) |
| CORE-70 | ☑ #459 — ค้นหาให้ผลตรงกันทุกที่ + `/store?q=` (กฎข้อ 128); qa | `apps/storefront/src/lib/search-client.ts`, `app/[countryCode]/(main)/search/page.tsx`, `modules/store/templates/index.tsx`, `modules/layout/components/search/*`, backend config index ถ้าต้อง, e2e | ~120 LOC + ~150 LOC test | AC-169 | PR เอกสารรอบ 40 (Q-C12 = ก ☑) | — |
| CORE-71 | ☑ #448 — ข้อความคืนสินค้าเมื่อ location ไม่มีของ (กฎข้อ 129); qa | `modules/account/components/return*` / action ของ return, helper error, test | ~30 LOC + ~80 LOC test | AC-170 | PR เอกสารรอบ 40 | — |
| CORE-72 | ☑ #455 — ตะกร้าไม่กระพริบ "(0)" (กฎข้อ 130); qa | `modules/layout/components/cart-button*`/`nav`, e2e | ~20 LOC + ~60 LOC test | AC-171 | PR เอกสารรอบ 40 | — |
| CORE-73 | ☑ #458 — สมัครด้วยอีเมลที่มีบัญชี → "อีเมลนี้มีบัญชีแล้ว" ไม่ login ให้ (กฎข้อ 131); qa | `apps/storefront/src/lib/data/customer.ts`, `modules/account/components/register`, test | ~40 LOC + ~120 LOC test | AC-172 | PR เอกสารรอบ 40 | — |
| CORE-74 | ☑ #431 — ไม่ส่ง `order-placed` ให้ order ที่ยกเลิกแล้ว (กฎข้อ 132) | `apps/backend/src/subscribers/order-placed*.ts`, integration | ~15 LOC + ~80 LOC test | AC-173 | PR เอกสารรอบ 40 | — |
| CORE-75 | ☑ #465 — ค้นคำไทยกลาง/ท้ายคำได้ทุกหน้าด้วย `typo_tolerance` ของ Medusa (กฎข้อ 133 — owner ตัดสิน 2026-11-21); qa | `apps/storefront/src/lib/search-client.ts`, integration `search-thai-substring`, e2e (+ ปรับคำค้นของ `flash-sale-fs14` ที่อาศัยการไม่มีผลใกล้เคียง) | ~5 LOC + ~250 LOC test | AC-174 | CORE-70 (#459 ☑) | — |

### Open questions (รอบ 40)
- ~~**Q-C12**~~ **ตัดสินแล้ว (owner 2026-11-21) = (ก)** `POST /store/search` ทุกหน้า (กฎข้อ 128) — คำถามเดิม: (CORE-70) กลไกค้นหาเดียวที่ใช้ทุกที่: (ก) **[Recommended]** `POST /store/search` (index ของ Medusa — `/store` ใช้อยู่แล้วพร้อม facet/ราคา; แก้ config ให้ค้น "shirt" เจอ);
  (ข) `GET /store/products?q=` (core ILIKE — หน้า `/search` ใช้อยู่) ทุกที่ — ต้องเขียน `/store` ใหม่โดยไม่มี facet ของ index (~300 LOC) ไม่แนะนำ

## Follow-up รอบ 41 (2026-11-21 — คำตัดสิน owner: follow-up รอบ 40 ทุกข้อทำใน release v0.3.0)
Status: done (ปิดรอบ 41 2026-11-23 — ☑ ทุก task: CORE-76 #474, CORE-77 #487, CORE-78 #489, CORE-79 #480, CORE-80 #470, CORE-81 #475, CORE-82 #514, CORE-83 #517, CORE-84 #519, CORE-85 #518, CORE-86 #510, CORE-87 #496, CORE-88 #501)
Goal (owner's words): "ทุกข้อทำใน release v0.3.0" — ข้อความที่ลองใหม่ไม่ช่วย, ป้ายตะกร้าค้าง, หน้า orders ของ account, ปุ่ม login บนมือถือ, อีเมลตัวเล็กฝั่ง backend + แปลงข้อมูลเก่า,
จับ error ด้วย code, หน้า `/th/contact` ข้อมูลจริง, e2e hygiene
Out of scope: flaky `nav-cart-link` 2 ตัวที่ 375px (แยกเป็น hotfix `fix/nav-cart-link-duplicate` — session หลัก 2026-11-21); งานรอบ 41 ใน spec อื่น: 02 EV-23..25, 03 FS-23..24, 04 GB-26..28, 05 AF-25..26, 06 PAY-10..14, 07 OPS-33..34, 08 ADM-43..46
เลขกฎ/AC ต่อจาก CORE-75 (#465 — กฎข้อ 133, AC-174)

### What Medusa already gives us (รอบ 41)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| อีเมลตัวเล็ก | **ไม่มี** — `@medusajs/auth-emailpass` 2.22.1 ใช้ `email` ตามที่ส่งเป็น `entity_id` ตรงๆ (`dist/services/emailpass.js:53-69, 93-125`) และ customer module ไม่แปลง | extend: middleware ของเราก่อน route ของ Medusa (กฎข้อ 138) |
| แก้ `entity_id` / อีเมล | `authModuleService.updateProviderIdentities({ id, entity_id })` (`types/dist/auth/common/auth-identity.d.ts:122-140`), `updateCustomersWorkflow`, service ของ module affiliate | ใช้ตามเดิมใน workflow + compensation (กฎข้อ 139) |
| code ของ error จาก Store API | backend ส่ง `{ type, code, message }` แต่ `FetchError` ของ `@medusajs/js-sdk` 2.22.1 เก็บแค่ `message/statusText/status` (`dist/esm/client.js:96-112`) และอ่าน body ไปแล้วก่อน throw ไม่มี option ส่ง `fetch` เอง | custom ตาม ADR-028 (accepted — owner ตัดสิน 2026-11-21, กฎข้อ 140) |
| แบ่งหน้า | `Pagination` ของ starter (`modules/store/components/pagination`), `count` ของ `GET /store/orders` | ใช้ตามเดิม + a11y (กฎข้อ 136) |
| สถานะ cart ใน nav | `retrieveCart` ของ starter | ใช้ตามเดิม (กฎข้อ 135) |

### Business rules (รอบ 41)
134. (CORE-76 — รวม review #464 ข้อ 2) ข้อความที่ "ลองใหม่" ไม่ช่วย: (a) complete ด้วย manual payment (ไม่มีการตัดเงิน) ล้มด้วยสต็อกไม่พอ (`isOutOfStockAtCompletion` ของ FS-22) → แสดง `INSUFFICIENT_INVENTORY_MESSAGE`
     (`lib/util/insufficient-inventory.ts` — บอกให้ลดจำนวน) แทนข้อความทั่วไป และไม่มีคำ "คืนเงิน";
     (a2) ขั้น review ทางบัตร: notice คืนเงิน (`checkout-refunded-notice`) เป็น **state ของตัวเอง** (เช่น `{ kind: "refunded" }` จาก `placeOrder`) ไม่ผูกกับการเทียบ `errorMessage === REFUNDED_NOTICE`;
         หลัง PaymentIntent `succeeded`/`requires_capture` จัดผลของ complete เป็น kind ด้วย **allow-list** (pure helper เดียว `placeOrderOutcome` — แก้ตาม review #467: "4xx ใดๆ" กว้างเกิน):
         `refunded` = เฉพาะ error ที่รู้แน่ว่า workflow ล้มหลัง capture แล้ว Medusa คืนเงิน — `FLASH_LIMIT_EXCEEDED`, `FLASH_SOLD_OUT`, code อื่นใน `CHECKOUT_CONFLICTS` ของ hook complete และสต็อกไม่พอ (`isOutOfStockAtCompletion`);
         `PROMOTION_NOT_COMBINABLE` เป็น `refunded` เช่นกันแต่ใช้ข้อความของตัวเอง "โปรโมชันที่ใช้ไม่สามารถใช้ร่วมกันได้ ระบบคืนเงินเต็มจำนวนให้อัตโนมัติแล้ว …" (`PROMOTION_REFUNDED_NOTICE`) ไม่ใช้ "สินค้า/สิทธิ์ราคาพิเศษหมด" (session หลักตัดสิน 2026-11-21 ตามรายงาน builder CORE-76);
         ทาง manual (ไม่ได้ตัดเงิน) kind `refunded` แสดงข้อความเดิมของ code / สต็อกไม่พอ → `INSUFFICIENT_INVENTORY_MESSAGE` (ข้อ a);
         `processing` = 409 code `CART_COMPLETION_IN_PROGRESS` (webhook กำลัง complete cart นี้ — ปกติได้ order) (session หลักตัดสิน 2026-11-21 ตามรายงาน builder CORE-76): route complete ของ Medusa 2.22.1 throw CONFLICT **ไม่มี code** ข้อความ
         "Cart is already being completed by another request" แต่ `errorHandler` ของ Medusa เขียนทับข้อความ 409 เป็นข้อความกลาง (`invalid_state_error`) จึงไปไม่ถึง storefront —
         `businessErrorHandler` ของ backend (`src/api/error-handler.ts`) จับข้อความนี้ (type `conflict` ไม่มี code) แล้วตอบ 409 `{ type: "conflict", code: "CART_COMPLETION_IN_PROGRESS", message }`;
         constant อยู่ที่ `src/api/store/carts/errors.ts` ที่เดียว พร้อม contract test **ฝั่ง backend** เทียบกับ source ของ `@medusajs/medusa` `dist/api/store/carts/[id]/complete/route.js` (เช็กลิสต์ bump spec 07 ข้อ 17);
         storefront ตัดสินจาก code — `FetchError` ของ js-sdk 2.22.1 ไม่เก็บ code จึงจับคู่ code **หรือ**ข้อความคงที่ของ backend แบบ `CHECKOUT_CONFLICTS` (contract test storefront↔backend) จนกว่า CORE-82 (ADR-028) ย้ายไปอ่าน code;
         → อ่าน cart/order ใหม่: มี order → ไปหน้า order confirmed, ยังไม่มี → ข้อความ `checkout-processing-notice` "กำลังดำเนินการคำสั่งซื้อ กรุณารอสักครู่" แล้วอ่านซ้ำตามกลไก poll เดิมของ PAY-6b
         (เรียก complete ซ้ำทุก `PROMPTPAY_POLL_MS` — cart ที่ complete แล้วได้ order เดิม; รวมไม่เกิน `PROMPTPAY_FALLBACK_MAX_REQUESTS` ครั้ง แล้วทางบัตร → `promptpay-order-delayed` (ติดต่อร้าน), manual → ข้อความ fallback เดิม) (ไม่ใช่ notice คืนเงิน);
         `unauthorized` = 401 **และ 403** (คงพฤติกรรมเดิมของ `actionFailure` (session หลักตัดสิน 2026-11-21 ตามรายงาน builder CORE-76)) → พาไปหน้า login `/<cc>/account` ~~**ไม่มี `return_to`** (`readReturnTo` ไม่รับ path ของ checkout — ข้อจำกัดที่ยอมรับ (session หลักตัดสิน 2026-11-21 ตามรายงาน builder CORE-76))~~
         **แทนโดยกฎข้อ 165a (CORE-103)**: ยังไม่จ่าย → พร้อม `return_to=/<cc>/checkout?step=review` (ไม่ใช่ notice คืนเงิน);
         ปุ่ม manual ใช้การจัดผลชุดเดียวกัน (refunded แสดงตามข้อ a เพราะไม่ได้ตัดเงิน);
         error อื่น / network / 5xx / timeout → พฤติกรรมเดิม; PAY-11 และ PAY-12 ใช้ helper เดียวกันนี้ (spec 06 กฎข้อ 13–14);
     (b) คืนสินค้าได้ 400 ข้อความ `RETURN_NO_LOCATION_MESSAGE` ("Return shipping option has no stock location" — `apps/backend/src/api/store/ownership/return-location.ts`) → แสดง `return-contact-store` แบบกฎข้อ 129
     (export ข้อความจาก backend เป็น constant แล้ว contract test เทียบกับ storefront แบบ `RETURN_NOT_STOCKED`)
135. (CORE-77) ลิงก์ตะกร้าใน nav เมื่ออ่าน cart **ล้ม** (throw/reject ของ server action หรือ fetch) → ป้าย "ตะกร้า" ไม่มีตัวเลข และ**ไม่มี** `aria-busy` (ไม่ค้างสถานะโหลด), ลิงก์ยังพาไป `/cart`;
     อ่านใหม่อัตโนมัติ 1 ครั้งเมื่อ pathname เปลี่ยน (ไม่วนซ้ำ ไม่ตั้ง timer); สำเร็จ → ตัวเลขตามกฎข้อ 130
136. (CORE-78) หน้า `/<cc>/account/orders` และ overview: (a) ส่วนคำสั่งซื้อแบบกลุ่ม (GB-8/GB-22) แสดงเฉพาะหน้า 1 (`page` ไม่ใช่ 1 → ไม่ render ส่วนนี้);
     (b) overview แสดงลิงก์ "ดูทั้งหมด" เมื่อมี order ปกติ ≥ 1 **หรือ** membership แบบกลุ่ม ≥ 1 (เดิมเฉพาะ order ปกติ)
         (ปิดรอบ 41 — review #489: นับ membership ทุกสถานะรวม `cancelled` โดยตั้งใจ เพราะหน้า orders แสดงรายการกลุ่มที่ยกเลิกด้วย);
     (c) `Pagination` ของ starter: `nav` มี `aria-label="แบ่งหน้า"`, ปุ่มหน้าปัจจุบันมี `aria-current="page"`, ป้าย/`aria-label` ของปุ่มเป็นภาษาไทย (เช่น "หน้า 2") — ใช้ร่วมทุกหน้าที่ใช้ component นี้
         (แก้ปิดรอบ 41 ตาม review #489: ผู้ใช้จริงคือ orders + หน้า collection/category; vouchers มี nav ของตัวเอง และ `/store` ใช้ `SearchPagination` ของ InstantSearch — a11y ของตัวนั้นอยู่ในกฎข้อ 148c);
     (d) helper เดียว `pageFromSearchParam(page, pageSize)` (+ `totalPages`) ใน `lib/util/pagination.ts` แทน `ordersPage` (CORE-68) และ `vouchersPagination` (ผู้ใช้ 2 ที่ — CLAUDE.md ข้อ 3) ผลเดิมทุกกรณี (unit เดิมย้ายตาม)
137. (CORE-79) **(ท่อน "≥ 44px" แทนด้วย ADR-034 — spec 09 กฎ 63b: เป็น `Button variant="link"` size default สูง 36px เมื่อ SFUI-19b merge; ส่วนเติมอีเมลยังมีผล)** ที่ 375px ปุ่ม `register-login-link` มีพื้นที่แตะสูง ≥ 44px; กดแล้วสลับเป็นฟอร์ม login ที่ช่อง `email-input` มีอีเมลที่กรอกในฟอร์มสมัคร (ช่องรหัสผ่านว่าง)
138. (CORE-80) backend แปลงอีเมลเป็นตัวเล็ก (`trim().toLowerCase()` — pure helper `normalizeEmail` ที่เดียว) ก่อนถึง route ของ Medusa: field `email` และ `identifier` (reset password) ที่เป็น string ใน body ของ
     (a) `POST /auth/{customer,affiliate}/emailpass`, `.../emailpass/register`, `.../emailpass/reset-password` — **เฉพาะ actor `customer` และ `affiliate`** (Q-C13 = ก owner ตัดสิน 2026-11-21: ไม่แตะ `/auth/user/*` ของแอดมิน); (b) `POST /store/customers`, `POST /admin/customers`, `POST /admin/customers/:id`;
     (c) route ของเราที่รับอีเมลของ affiliate จาก body (builder ตรวจ — ปัจจุบัน affiliate อ่านอีเมลจาก auth identity) ไม่แตะ field อื่น; storefront ที่แปลงอยู่แล้ว (CORE-73) คงไว้
139. (CORE-81) script `apps/backend/src/scripts/lowercase-emails.ts` (`medusa exec`): ค่าเริ่มต้น **dry-run** พิมพ์จำนวน/รายการ id ที่ `x ≠ lower(x)` ของ `provider_identity.entity_id` (provider `emailpass` ของ auth identity ที่ผูก customer หรือ affiliate เท่านั้น — Q-C13 = ก; identity ของแอดมินไม่แตะ),
     `customer.email`, `affiliate.email`; **ชนกัน** (สองแถวขึ้นไปของตารางเดียวกันได้ค่าตัวเล็กเท่ากัน ภายใต้ unique เดิม: `(entity_id, provider)`, `(email, has_account)` ของ customer, `affiliate.email`) → พิมพ์รายการชนแล้ว exit ≠ 0 โดยไม่แก้อะไร;
     คำ `apply` (`medusa exec … lowercase-emails.ts apply` — `medusa exec` ปฏิเสธ flag `--apply` ที่ไม่รู้จัก) แก้ผ่าน workflow ของเรา (step ต่อ module + compensation คืนค่าเดิม — ไม่ SQL ตรง) แล้วพิมพ์สรุป; unique violation ระหว่าง apply → ข้อความมีแค่ตาราง/id (ไม่มีอีเมล); ตรวจชนนับ identity ที่ soft-delete แล้วด้วย (unique `(entity_id, provider)` ไม่ใช่ partial); รันซ้ำหลัง apply → 0 แถว; ไม่ลบแถวใด
140. (CORE-82..84 — **ADR-028 accepted**, owner ตัดสิน 2026-11-21: ทางเลือก 2 + 3, 3 PR ปิดท้ายรอบ) storefront ตัดสิน error ของ Store API ด้วย `code`/`type` แทนการเทียบข้อความ backend
     ผ่าน helper เดียว `lib/data/medusa-fetch.ts` (`fetch` ตรง + header เดียวกับ SDK → `MedusaApiError { status, type, code, message }`) เฉพาะ mutation ที่ตัดสินจาก error; เปิด issue upstream ให้ `FetchError` เก็บ `code`/`type` (session หลักเปิด);
     error ของ Medusa core ที่ไม่มี code (สต็อกไม่พอตอน complete, `Identity with email already exists`) ยังเทียบ `type` + ข้อความ (ข้อยกเว้นที่บันทึกใน helper);
     เมื่อย้ายแต่ละกลุ่ม helper แล้วลบ map ข้อความของกลุ่มนั้น (เช่น `CHECKOUT_CONFLICTS`, `RETURN_ERRORS`, `insufficient-inventory.ts`) และ contract test เปลี่ยนเป็นเทียบ code; ข้อความไทยที่ลูกค้าเห็นไม่เปลี่ยน
     **(ปิดรอบ 41 — ตำแหน่งโค้ดจริงหลัง CORE-82..84, review #514)** `medusaFetch` อยู่ที่ `lib/data/medusa-fetch.ts` (`server-only`; ผู้เรียก = **ทุกไฟล์ที่ import `./medusa-fetch`** (ตรวจด้วย grep — ณ ปิดรอบ 41 บน develop `8d509076` มี 7 ไฟล์ใน `lib/data/`: `payment.ts`, `cart.ts`, `returns.ts`, `customer.ts` (CORE-83 register), `group-join.ts`, `group-buy.ts` (CORE-84 สร้างกลุ่ม), `affiliate-portal.ts`)
     — affiliate ส่ง token ของ actor `affiliate` ผ่านพารามิเตอร์ `authHeaders`; แก้ตาม review #520);
     class `MedusaApiError` และ**รายการข้อยกเว้นที่เดียว** `UNCODED_MEDUSA_ERRORS` + `isUncodedMedusaError` อยู่ที่ `lib/util/medusa-api-error.ts` (แยกไฟล์ให้ helper ฝั่ง client import ได้):
     `OUT_OF_STOCK_AT_RESERVE` (400 `not_allowed` prefix "Not enough stock available for item "), `EMPTY_CART_COMPLETION` (400 `invalid_data` prefix "Cannot complete a cart with no items"), `IDENTITY_EXISTS` (401 `unauthorized` ข้อความ "Identity with email already exists");
     `insufficient-inventory.ts` ยังอยู่แต่ตัดสินจาก code `insufficient_inventory` + ข้อยกเว้น `OUT_OF_STOCK_AT_RESERVE` (ไม่มี map ข้อความ); ข้อยกเว้นใหม่ต้องเพิ่มใน `UNCODED_MEDUSA_ERRORS` เท่านั้น (static ของ AC-181 c สแกนการเทียบ `message` นอกสองไฟล์นี้)
141. (CORE-85 — owner ส่งข้อมูลติดต่อ **2026-11-23**) หน้า `/<cc>/contact` แสดงช่องทางติดต่อจริงที่ owner ส่ง (อย่างน้อย 1 ช่องทางเป็นลิงก์ `mailto:`/`tel:`/URL — testid `contact-channel` ต่อช่องทาง) ไม่มีเนื้อหาตัวอย่างของ starter
     (ค่าอยู่ใน `contact/page.tsx` ที่เดียว — ย้ายไป `lib/store-content.ts` เมื่อมีผู้ใช้ที่ 2 เช่น JSON-LD `contactPoint`/footer; builder #518)
142. (CORE-86 — e2e hygiene, session หลัก 2026-11-21) `e2e/core-75-thai-substring-search.spec.ts` (~`:47`) และ `e2e/flash-sale-fs14.spec.ts` (~`:118`) ใช้ตารางแปลงเลขเป็นอักษรไทยชุดเดียวกัน → คำค้นชนกันเมื่อรันหลาย worker;
     แต่ละ spec ใช้คำนำหน้าคงที่ของตัวเองที่ไม่เป็น substring ของอีกตัว — ไม่เปลี่ยนสิ่งที่ test ตรวจ
     **(ปิดรอบ 41 — ตรงกับที่ทำจริงใน #510)** คำนำหน้าอย่างเดียวไม่พอ (word_similarity ~0.67 ยังชน) → แต่ละ spec มี**คำนำหน้า + ชุดอักษรแทนตัวเลขของตัวเอง**ที่ไม่มีอักษร/trigram ร่วมกับ spec อื่น
     (`SEARCH_WORD_SCHEMES` ใน `e2e/support/search-word.ts` + unit `search-word.unit.spec.ts` ตรวจทุกคู่); e2e ใหม่ที่ค้นคำไทยเฉพาะ run ต้องเพิ่ม scheme ของตัวเองในไฟล์นี้
143. (CORE-87 — qa #465; owner ยืนยันให้ทำ 2026-11-21) หน้า `/<cc>/store` หัวของ facet option (เช่น "ขนาด") ต้องไม่แสดงจำนวนที่ขัดกับค่าย่อย (เคสที่เจอ: หัว "ขนาด (0)" แต่ค่าย่อย F 3, L 2):
     builder หาสาเหตุ (อ่าน count จาก key ไหนของผล facet ของ `POST /store/search`) แล้วแก้ให้ตัวเลขที่หัว = จำนวนสินค้าในผลปัจจุบันที่มีค่าใดค่าหนึ่งของ option นั้น;
     ถ้าผลของ index ไม่มีตัวเลขนี้ → ไม่แสดงตัวเลขที่หัว (ไม่คำนวณเองจากผลรวมค่าย่อย เพราะสินค้าหนึ่งมีหลายค่า)
144. (CORE-88 — Q-C15 = ก owner ตัดสิน 2026-11-21) คำค้นสั้น (เช่น 2 อักขระ "ขา") ไม่คืนสินค้าทั้ง catalog เพราะ `search_text` มีค่า option (เช่น "ขนาด:F") ที่ word_similarity ≈ 0.33 > เกณฑ์ 0.3 ของ `typo_tolerance` (CORE-75):
     `searchClient` ส่ง `typo_tolerance` **เฉพาะ**คำค้นที่ trim แล้วยาว ≥ 3 อักขระ (นับ **code point** ด้วย `[...q].length` — "ขา" = 2, "ยืด" = 3; แก้ตาม review #467: นับ grapheme ได้ "ยืด" = 2 ทำให้ AC-174 regress); สั้นกว่า → ส่ง body แบบก่อน CORE-75 (ยอมรับ: คำ 2 อักขระกลางคำไทยไม่เจอ); ทุกหน้า (drawer, `/search`, `/store`) ใช้ helper เดียว

### Acceptance criteria (รอบ 41)
- ☑ AC-175 (CORE-76, กฎข้อ 134) unit Vitest + e2e route mock — **ล้มบน develop** ก่อน: (a) complete ของ manual payment ตอบ 400 `Not enough stock available for item …` → ข้อความ = `INSUFFICIENT_INVENTORY_MESSAGE` ไม่มีคำ "คืนเงิน"; ทางบัตร → `checkout-refunded-notice` (regression FS-22);
  (a2) unit `placeOrderOutcome`: `FLASH_SOLD_OUT`/`FLASH_LIMIT_EXCEEDED`/สต็อกไม่พอ → `refunded`; 400 `not_allowed` ที่ไม่อยู่ใน allow-list → **ไม่ใช่** `refunded` (พฤติกรรมเดิม); 409 `CART_COMPLETION_IN_PROGRESS` → `processing`; 401/403 → `unauthorized`; 500/network → ไม่ใช่ `refunded`;
       e2e route mock: 409 `CART_COMPLETION_IN_PROGRESS` แล้ว order มีอยู่ → URL เป็นหน้า order confirmed ภายใน 10 วินาที, order ยังไม่มี → เห็น `checkout-processing-notice` ไม่เห็น `checkout-refunded-notice`; 401 → ไปหน้า login (ไม่เห็น `checkout-refunded-notice`);
       component แสดง notice จาก kind ไม่ใช่จากข้อความ (static: ไม่มี `=== REFUNDED_NOTICE`); contract test **ฝั่ง backend**: constant ข้อความ "Cart is already being completed by another request" ตรงกับ source ของ `@medusajs/medusa` ที่ติดตั้ง และ CONFLICT ข้อความนี้ → 409 code `CART_COMPLETION_IN_PROGRESS` (unit `error-handler`); contract storefront↔backend ของ code/ข้อความ;
  (b) `POST /store/returns` ตอบ 400 ข้อความ `RETURN_NO_LOCATION_MESSAGE` → เห็น `return-contact-store` ไม่มีคำ "ลองใหม่"; contract test ข้อความ backend = storefront
- ☑ AC-176 (CORE-77, กฎข้อ 135) e2e route mock: ให้การอ่าน cart ของ nav ล้ม (500) → ภายใน 5 วินาที `nav-cart-link` มีข้อความ "ตะกร้า" ไม่มีวงเล็บตัวเลขและไม่มี attribute `aria-busy` (ล้มบน develop — ค้าง `aria-busy`); เลิก mock แล้วไปหน้าอื่น → เห็นจำนวนจริง; นับ request อ่าน cart ≤ 2 ต่อการเปลี่ยนหน้า (ผ่าน: red บน develop `b1896690` ค้าง `aria-busy="true"` + unit 3/6 ล้ม → green `e2e/core-77-cart-label-error.spec.ts` + unit `src/core-77-cart-label-error.test.ts` 6/6)
- ☑ AC-177 (CORE-78, กฎข้อ 136) e2e + unit: ลูกค้า 12 order + membership กลุ่ม 1 → หน้า 1 เห็นส่วนกลุ่ม, `?page=2` ไม่เห็น (ล้มบน develop+CORE-68); ลูกค้าที่มีแต่ membership กลุ่ม → overview เห็นลิงก์ "ดูทั้งหมด";
  `orders-pagination` ปุ่มหน้าปัจจุบันมี `aria-current="page"` และ `aria-label` ทุกปุ่มมีอักษรไทย; unit `pageFromSearchParam` ครอบกรณีของ `ordersPage`/`vouchersPagination` เดิมทั้งหมด (ผ่าน: red บน develop `b1896690` — `?page=2` ยังเห็น `group-orders`, ไม่มีลิงก์ "ดูทั้งหมด", `nav` ไม่มี `aria-label` → green `e2e/core-78-orders-page-cleanup.spec.ts` + `src/lib/util/pagination.test.ts`)
- ☑ AC-178 (CORE-79, กฎข้อ 137) (**เกณฑ์ `≥ 44` แทนด้วย ADR-034 — spec 09 AC-58: สูง 36px**) e2e 375×812: `register-login-link` `boundingBox().height ≥ 44`; กรอกอีเมลในฟอร์มสมัคร → กดลิงก์ → `email-input` ของฟอร์ม login มีค่าเดียวกัน (ล้มบน develop ทั้งสองข้อ) (ผ่าน: red บน develop `7d47192f` สูง 20px และ `email-input` ว่าง → green `e2e/core-79-login-link-mobile.spec.ts`)
- ☑ AC-179 (CORE-80, กฎข้อ 138) unit + integration http — **ล้มบน develop** ก่อน (ผ่าน: red บน develop `fd39a681` 6/7 ล้ม → green `integration-tests/http/core-80-normalize-email.spec.ts` 7/7 + unit 12/12): register `Foo.Bar@Example.COM` → `provider_identity.entity_id = "foo.bar@example.com"`; login ด้วย `FOO.bar@example.com` → 200;
  register ซ้ำด้วยตัวพิมพ์ต่าง → 401 `Identity with email already exists`; `POST /admin/customers { email: "A@B.CO" }` → `a@b.co`; affiliate register แบบเดียวกัน; field อื่นใน body ไม่เปลี่ยน
- ☑ AC-180 (CORE-81, กฎข้อ 139) integration (`medusa exec` ของ script หรือเรียก function ตรง) (ผ่าน: red กับ stub 4/4 + unit 3/5 ล้ม → green `integration-tests/http/core-81-lowercase-emails.spec.ts` 4/4 + unit 5/5; แก้ตาม review #475: soft-delete + unique violation ไม่มี PII red 3/3 → green 7/7; `medusa exec` เป็น yargs strict จึงรับคำ `apply` แทน flag `--apply`): seed identity/customer/affiliate ตัวพิมพ์ใหญ่ 1 ชุด → dry-run พิมพ์ 3 แถว DB ไม่เปลี่ยน; `apply` → ตัวเล็กครบและ login ด้วยตัวเล็กได้; รันซ้ำ → 0;
  seed คู่ชน (`A@x.co` + `a@x.co`) → exit ≠ 0 พร้อมรายการชน DB ไม่เปลี่ยน; step ที่สองล้ม (mock) → ค่าเดิมคืนครบ
- AC-181 (CORE-82..84, กฎข้อ 140) ☑ (a)(b)(c) ครบ unit Vitest + e2e route mock ต่อกลุ่ม: (a) unit helper — response 4xx `{ type, code, message }` → `MedusaApiError` มี `code`/`type`/`status` ครบ; header (publishable key, auth, locale) เท่ากับที่ `sdk.client.fetch` ส่ง;
  (b) ต่อ PR: ทุก error ที่กลุ่มนั้นเคยจับด้วยข้อความ → จับด้วย code แล้วข้อความไทยเดิม (e2e/unit เดิมผ่าน); static: ไม่มี map ข้อความอังกฤษของกลุ่มนั้นเหลือ ยกเว้นรายการข้อยกเว้นของ helper; (c) CORE-84 ปิดท้าย: ไม่มีการเทียบข้อความ backend นอกข้อยกเว้นทั้ง storefront
  — ความคืบหน้า: CORE-82 (a) + (b) กลุ่ม checkout/cart/payment ผ่าน (unit `src/core-82-medusa-fetch.test.ts` red 17 → green 20; e2e เดิม core-48/core-76/core-52/fs15/payments-order-pay/pay-9/pay-12 ผ่านกับ backend จริง); CORE-83 (b) กลุ่ม account/returns/auth ผ่าน (register + `POST /store/returns` ผ่าน `medusaFetch`; backend CORE-55 ใส่ code `RETURN_ITEM_NOT_STOCKED`/`RETURN_NO_LOCATION`; `RETURN_ERRORS` เหลือ code + ข้อความไทย; `Identity with email already exists` เป็นข้อยกเว้น `IDENTITY_EXISTS` ของ helper; unit `src/core-83-account-returns-codes.test.ts` + test เดิม red 25 → green); CORE-84 (b) กลุ่ม group buy/flash/affiliate + (c) ผ่าน (join/สร้างทีม และ register ของ affiliate ผ่าน `medusaFetch` — affiliate ส่ง token ของ actor `affiliate` ผ่านพารามิเตอร์ `authHeaders`; backend ใส่ code `GB_CART_EMPTY` (join cart ว่าง) และ `AFFILIATE_CODE_RESERVED` (middleware ก่อน validator — refine ของ schema คงไว้ตาม AC-53 spec 05); `group-join-error.ts`/`affiliate-register-error.ts` เหลือ code + ข้อความไทย, ลบ `normalize`; identity ซ้ำของ affiliate ใช้ข้อยกเว้น `IDENTITY_EXISTS`; flash ไม่มีจุดเทียบข้อความเหลือ (409 ตอน complete อยู่ใน CORE-82); static (c) สแกน source ทั้ง storefront ว่าไม่เทียบ `message` นอก `medusa-api-error.ts`/`medusa-fetch.ts`; unit `src/core-84-gb-affiliate-codes.test.ts` red 14 → green; e2e group-buy-join/home-campaigns/affiliate-portal ผ่านกับ backend จริง โดย expected มาจาก code ≠ fallback)
- ☑ AC-182 (CORE-85, กฎข้อ 141) e2e: `/th/contact` มี `contact-channel` ≥ 1 ที่ href ขึ้นต้น `mailto:`/`tel:`/`https://` และไม่มีข้อความตัวอย่างของ starter (รายการคำที่ builder ระบุจากหน้าเดิม); ตรวจอักษรไทย (ผ่าน: red บน develop `1d83ccf1` ไม่มี `contact-intro`/`contact-channel` และยังมี `policy-placeholder` → green `e2e/core-85-contact-page.spec.ts` 1280 + 375 px 2/2; คำตัวอย่างที่ตรวจ: `policy-placeholder`, "ข้อความตัวอย่าง", "Questions about an order", "customer service", "example.com"; ข้อมูลติดต่อจาก owner 2026-11-23)
- ☑ AC-183 (CORE-86, กฎข้อ 142) unit/static: คำนำหน้าของสอง spec ต่างกันและไม่เป็น substring กัน; รันสอง spec พร้อมกัน `--workers=2 --repeat-each=3` ผ่าน (ผ่าน: red บน develop `f01c0cee` core-75 ล้ม 3/3 เพราะได้ `e2e-fs14-y-*` เพิ่มในผลค้น → green 21/21; คำนำหน้าอย่างเดียวยังได้ word_similarity ~0.67 จึงให้แต่ละ spec มีชุดอักษรแทนตัวเลขของตัวเองที่ไม่ซ้ำกันด้วย — helper `e2e/support/search-word.ts` + unit `search-word.unit.spec.ts` ตรวจทุกคู่ไม่มีอักษร/trigram ร่วม)
- ☑ AC-184 (CORE-87, กฎข้อ 143) e2e (สินค้า tag 2 ชิ้นมี option "ขนาด" ค่า F/L) + unit ของ helper ที่อ่าน facet: หัว facet "ขนาด" ไม่มี "(0)" — ตัวเลข (ถ้ามี) = 2 ตามผลปัจจุบัน (ล้มบน develop+CORE-75) (ผ่าน: red บน develop `fe32fb87` หัวเป็น "ขนาด(0)" ทั้ง unit + e2e → green `e2e/core-87-facet-heading.spec.ts` + unit `src/core-87-facet-heading.test.ts` 2/2; สาเหตุ = หัวแสดงจำนวนค่าที่เลือก ไม่ใช่ค่าจาก facet และ facet ของ index มีแค่ `option_values` ต่อ "<option>:<ค่า>" จึงไม่แสดงตัวเลขที่หัว)
- ☑ AC-185 (CORE-88, กฎข้อ 144) integration `POST /store/search` body เดียวกับ storefront บน seed: คำค้น 2 อักขระที่ไม่อยู่ในชื่อสินค้าใด (เช่น "ขา" กับ seed ที่ไม่มีคำนี้) → 0 hit (ล้มบน develop+CORE-75);
  regression AC-174 ("ยืด", "สเวตเตอร์", "ยีนส์"/"ขายาว") ยังผ่าน; unit: "ขา" และ "  ขา  " (trim แล้ว 2 code point) → body ไม่มี `typo_tolerance`; "ยืด" (3 code point), "ยีนส์" และทุกคำของ AC-174 → มี (ผ่าน: red บน develop `7c6dd55c` — integration "ขา"/"  ขา  " ได้ทั้ง catalog 3 ชิ้น, unit 3 กรณีคำสั้นยังส่ง `typo_tolerance` → green integration `search-thai-substring` 1/1 + unit `search-client.test.ts` 19/19; ใช้ `transformQuery` ของ `@medusajs/instantsearch-adapter`)

### Test plan (รอบ 41)
| ระดับ | AC |
|---|---|
| unit Vitest + e2e (+ qa) | AC-175, AC-176, AC-177, AC-178, AC-182, AC-184 |
| unit + integration http | AC-179, AC-180, AC-185 |
| static/e2e | AC-183 |

### Tasks (รอบ 41)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| CORE-76 | ☑ #474 — ข้อความสต็อกไม่พอของ manual payment + notice คืนเงินเป็น state ของตัวเอง (allow-list `refunded`/`processing`/`unauthorized` ด้วย `placeOrderOutcome`) + คืนสินค้า `NO_LOCATION_MESSAGE` → ติดต่อร้าน (กฎข้อ 134); qa | `apps/storefront/src/lib/data/cart.ts` (`placeOrder`), `apps/storefront/src/lib/util/{checkout-error,insufficient-inventory,return-request}.ts`, `modules/checkout/components/payment-button`, `apps/backend/src/api/store/ownership/return-location.ts` (export constant), test | ~70 LOC + ~150 LOC test | AC-175 | **FS-22 (#464)** | `cart.ts`/`checkout-error.ts` (PAY-11, PAY-12 — ตัวหลัง sync) |
| CORE-77 | ☑ #487 — ป้ายตะกร้าไม่ค้างเมื่ออ่าน cart ล้ม (กฎข้อ 135); qa | `modules/layout/components/cart-dropdown/index.tsx`, `modules/layout/templates/nav/index.tsx`, e2e | ~30 LOC + ~80 LOC test | AC-176 | **hotfix `fix/nav-cart-link-duplicate`** (ไฟล์เดียวกัน) | nav/cart-dropdown |
| CORE-78 | ☑ #489 — orders ของ account: กลุ่มเฉพาะหน้า 1 + "ดูทั้งหมด" + a11y ของ `Pagination` + helper แบ่งหน้าเดียว (กฎข้อ 136); qa | `app/[countryCode]/(main)/account/@dashboard/{page,orders/page,vouchers/page}.tsx`, `modules/store/components/pagination`, `lib/util/{pagination,orders-pagination,evoucher}.ts`, test | ~90 LOC + ~150 LOC test | AC-177 | **CORE-68 (#462)** | `orders/page.tsx` |
| CORE-79 | ☑ #480 — ปุ่ม `register-login-link` ≥ 44px + เติมอีเมลในฟอร์ม login (กฎข้อ 137); qa | `modules/account/{templates/login-template.tsx,components/register,components/login}`, e2e | ~30 LOC + ~60 LOC test | AC-178 | PR เอกสารรอบ 41 | — |
| CORE-80 | ☑ #470 — middleware อีเมลตัวเล็กฝั่ง backend (กฎข้อ 138) | `apps/backend/src/lib/normalize-email.ts` (+ unit), `apps/backend/src/api/middlewares.ts` (หรือไฟล์ middleware ย่อยที่ spread), integration | ~50 LOC + ~150 LOC test | AC-179 | PR เอกสารรอบ 41 (Q-C13 = ก ☑) | `middlewares.ts` (GB-26, OPS-34 — sync) |
| CORE-81 | ☑ #475 — script แปลงอีเมลเก่าเป็นตัวเล็ก dry-run/`apply` + ตรวจชน (กฎข้อ 139) + บรรทัด go-live checklist ใส่คำสั่งจริง | `apps/backend/src/scripts/lowercase-emails.ts`, `apps/backend/src/workflows/lowercase-emails.ts`, `docs/ops/production.md` (Go-live ข้อ 11), integration | ~150 LOC + ~200 LOC test | AC-180 | **CORE-80** (ใช้ `normalizeEmail`) | `production.md` (OPS-33, EV-25 คนละบรรทัด) |
| CORE-82..84 | ☑ CORE-82 #514, CORE-83 #517, CORE-84 #519 — จับ error ด้วย code ตาม ADR-028 แบ่งตามกลุ่ม helper: 82 = checkout/cart/payment, 83 = account/returns/auth, 84 = group buy/flash/affiliate (กฎข้อ 140); qa ต่อ PR | ตาม ADR-028 | ≤ ~350 LOC ต่อ PR | AC-181 | ADR-028 accepted ☑ (owner 2026-11-21); 82 ← CORE-76, PAY-11, PAY-12, PAY-14; 83 ← **CORE-82**, CORE-76, CORE-79; 84 ← **CORE-83**, FS-23, GB-27 | helper error ทุกกลุ่ม — ทำหลัง task หน้าร้านอื่นที่แตะ helper เดียวกัน |
| CORE-85 | ☑ #518 — `/th/contact` ข้อมูลติดต่อจริง (กฎข้อ 141); qa | `app/[countryCode]/(main)/contact/page.tsx`, e2e | ~40 LOC + ~40 LOC test | AC-182 | **owner ส่งข้อมูลติดต่อ** (ส่งแล้ว 2026-11-23) | — |
| CORE-86 | ☑ #510 — e2e hygiene คำนำหน้าคำค้นของ core-75 กับ fs14 (กฎข้อ 142) | `apps/storefront/e2e/core-75-thai-substring-search.spec.ts`, `e2e/flash-sale-fs14.spec.ts`, `e2e/support/*` | ~20 LOC | AC-183 | **CORE-75 (#465)** | `flash-sale-fs14.spec.ts` (FS-23 ถ้าแตะ — ไม่คาดว่าแตะ) |
| CORE-87 | ☑ #496 — หัว facet `/store` ไม่แสดงจำนวนผิด (กฎข้อ 143); qa | `modules/store/components/store-refinements/*`, test | ~20 LOC + ~80 LOC test | AC-184 | **CORE-75 (#465)** | `store-refinements` (CORE-88 ถ้าแตะ) |
| CORE-88 | ☑ #501 — ส่ง `typo_tolerance` เฉพาะคำค้น ≥ 3 อักขระ (กฎข้อ 144) | `apps/storefront/src/lib/search-client.ts` (+ unit), integration `search-thai-substring` | ~10 LOC + ~100 LOC test | AC-185 | **CORE-75 (#465)** (Q-C15 = ก ☑) | `search-client.ts` |

ลำดับ: CORE-79, CORE-85 อิสระ; CORE-76 ← FS-22; CORE-87 ← CORE-75; CORE-88 ← CORE-75; CORE-77 ← hotfix; CORE-78 ← CORE-68; CORE-80 → CORE-81; CORE-86 ← CORE-75; CORE-82..84 ท้ายสุด (← ADR-028 + task หน้าร้านที่แตะ helper เดียวกัน)

### Open questions (รอบ 41)
- ~~**Q-C13**~~ **ตัดสินแล้ว (owner 2026-11-21) = (ก)** เฉพาะ customer + affiliate (กฎข้อ 138–139) — คำถามเดิม: (CORE-80/81) อีเมลตัวเล็กครอบ actor `user` (แอดมิน) ด้วยไหม — `/auth/*/emailpass*` ตามที่ owner เขียนรวม `/auth/user/emailpass`:
  (ก) **[Recommended]** เฉพาะ `customer` + `affiliate` — เหตุผล: ปัญหาที่เจอคือลูกค้า/affiliate; แอดมินสร้างด้วย CLI/invite จำนวนน้อย ถ้า identity ของแอดมินเก็บตัวใหญ่แล้ว middleware แปลง → login admin ไม่ได้จนรัน script; ขนาดงานเท่ากัน
  (ข) ทุก actor รวม `user` — script ข้อ 139 ต้องแปลง `user.email` และ identity ของ `user` ด้วย (+~30 LOC) และต้องรัน script ก่อน deploy middleware ไม่งั้นแอดมินที่มีตัวใหญ่ login ไม่ได้
- ~~**Q-C14**~~ **ตัดสินแล้ว (owner 2026-11-21) = อนุมัติ ADR-028** (ทางเลือก 2 + 3; CORE-82..84 เป็น 3 PR ปิดท้ายรอบ + เปิด issue upstream) — คำถามเดิม: (CORE-82..84) อนุมัติ ADR-028 (ทางจับ error ด้วย code)
- ~~**Q-C15**~~ **ตัดสินแล้ว (owner 2026-11-21) = (ก)** ส่ง `typo_tolerance` เฉพาะคำค้น ≥ 3 อักขระ (กฎข้อ 144) — คำถามเดิม: (CORE-88 — qa #465) คำค้น 2 อักขระได้ทั้ง catalog (word_similarity ของ "ขา" กับ "ขนาด:F" ≈ 0.33 > 0.3) — เกณฑ์ 0.3 ฝังอยู่ใน provider ของ Medusa (ปรับต่อ request ไม่ได้ — builder ยืนยันจาก source ใน PR):
  (ก) **[Recommended]** storefront ส่ง `typo_tolerance` เฉพาะคำค้นที่ยาว ≥ 3 อักขระ (code point — แก้ปิดรอบ 41 ให้ตรงกฎข้อ 144; เดิมเขียน grapheme ซึ่งนับ "ยืด" = 2) — ~10 LOC ใน `search-client.ts` ไม่แตะ provider;
      ผลข้างเคียง: คำ 2 อักขระที่อยู่กลางคำไทย (เช่น "ขา" ใน "กางเกงขายาว") จะไม่เจอ (กลับไปเป็นพฤติกรรมก่อน CORE-75 สำหรับคำสั้น) — คำค้นจริงส่วนใหญ่ ≥ 3 อักขระ
  (ข) ตัดค่า option ออกจาก `search_text` (ยังเป็น facet ได้) — แก้ต้นเหตุ คำ 2 อักขระกลางคำยังเจอ แต่ทำได้เฉพาะถ้า config ของ index ใน 2.22.1 แยก "ค้นได้" กับ "กรองได้" — ไม่งั้นต้อง patch provider (ต้องมี ADR, ตรวจทุก bump); ต้อง reindex; ~60 LOC + spike ตรวจความเป็นไปได้ก่อน
  (ค) ยอมรับ — คำ 2 อักขระคืนผลกว้าง (เรียงตามความใกล้) ไม่มีงาน
  (ง) กรองผลฝั่ง storefront — ไม่แนะนำ: count/facet/แบ่งหน้าจาก index ไม่ตรงกับรายการที่แสดง

## Follow-up รอบ 42 (ปิดรอบ 41 2026-11-23 — follow-up ของ review/qa/builder #462–#519; ไม่บล็อก release v0.3.0 — Q-R42 = ก owner 2026-11-23: release v0.3.1)
Status: done (☑ CORE-89..95 merge แล้ว — ปิดรอบ 42 2026-11-24)
Goal (owner's words): — (planner แปลง follow-up ที่ยังเป็นจริงบน develop `8d509076` เป็น task; owner ยังไม่สั่ง)
Out of scope: เปลี่ยน URL ของ `/store` เป็น `?page=` (routing ของ InstantSearch — qa #489), งานรอบ 42 ใน spec อื่น: 02 EV-26, 03 FS-25, 04 GB-31..32, 05 AF-27, 06 PAY-16..18, 07 OPS-35, 08 ADM-47..48
เลขกฎ/AC ต่อจาก CORE-88 (กฎข้อ 144, AC-185)

### What Medusa already gives us (รอบ 42)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ปุ่ม/ลิงก์ของหน้าร้าน | `LocalizedClientLink` ของ starter; `Button` ของหน้าร้านเป็น component ของ starter/เรา (ไม่ใช่ของ `@medusajs/ui` และไม่มี `asChild` — แก้ถ้อยคำปิดรอบ 42 ตาม review #525) | ใช้ตามเดิม — ลิงก์ที่หน้าตาเป็นปุ่มใช้ `buttonClassName` บน `LocalizedClientLink` แทนการซ้อน `<button>` ใน `<a>` (กฎข้อ 146b) |
| แบ่งหน้าผลค้นหา | `SearchPagination` ของเรา (`store-hits/pagination.tsx` — InstantSearch) | ขยาย a11y แบบ `Pagination` ของกฎข้อ 136c (กฎข้อ 148c) |
| facet ของ index | `option_values` ต่อ "<option>:<ค่า>" (CORE-87 ยืนยัน) | ใช้ตามเดิม (กฎข้อ 149) |

### Business rules (รอบ 42)
145. (CORE-89 — qa #474, qa #514) ขั้น payment ที่ปิดแล้ว (สรุป "วิธีชำระเงิน"/"รายละเอียดการชำระเงิน" ใน `modules/checkout/components/payment/index.tsx` ~`:394–422`) ที่ความกว้าง < 640px (`sm` ของ Tailwind — `small` ของ starter คือ 1024px; แก้ถ้อยคำปิดรอบ 42) แสดงสองกล่องซ้อนกันเต็มความกว้าง
     (ไม่ใช่ `w-1/3` คู่กัน) — ข้อความไม่ถูกตัดทีละคำ; ≥ 640px คงเดิม
146. (CORE-90 — a11y, qa #480/#484, builder #480) (a) **(ท่อน "≥ 44px" แทนด้วย ADR-034 — spec 09 กฎ 63b: `Button variant="link"` size default สูง 36px เมื่อ SFUI-19b merge; testid ไม่ซ้ำยังมีผล)** ปุ่มสลับฟอร์มท้ายหน้า login ("สมัครสมาชิก") และ register ("เข้าสู่ระบบ") มีพื้นที่แตะสูง ≥ 44px ที่ 375px และ testid ไม่ซ้ำกับปุ่ม submit:
         ปุ่มสลับใน login = `login-to-register-button` (เดิม `register-button` ซ้ำกับ submit ของฟอร์มสมัคร), ปุ่มสลับใน register = `register-to-login-button` (เดิมไม่มี) — แก้ e2e ที่ใช้ `register-button` เพื่อสลับฟอร์มให้ใช้ testid ใหม่;
     (b) ลิงก์ที่หน้าตาเป็นปุ่ม `promptpay-go-to-cart` (`promptpay-payment/index.tsx`) และ `group-order-pay-link` (`account-group-orders/index.tsx`) เป็น element ที่ focus ได้ตัวเดียว (ไม่ซ้อน `<button>` ใน `<a>`) — Tab หยุด 1 ครั้งต่อลิงก์; testid คงเดิมบน element ที่ focus;
         builder grep รูปแบบ `<LocalizedClientLink …>\s*<Button` ทั้ง storefront แล้วแก้ทุกจุดที่พบ (รายการใน PR)
147. (CORE-91 — review #487, hotfix #485) ตะกร้าใน nav: (a) ระหว่างโหลดหรือเมื่ออ่าน cart ล้ม (กฎข้อ 135) dropdown ที่เปิดด้วย hover/focus **ไม่**แสดงข้อความ "ตะกร้าของคุณยังว่างอยู่" ของ starter (แสดงเฉพาะเมื่อรู้แน่ว่าว่าง);
     (b) หน้า dynamic ที่ server ส่ง cart มาแล้ว (รวมกรณี server บอกว่าไม่มี cart) `CartDropdown` ไม่เรียก `retrieveCart` ซ้ำตอน mount; (c) e2e ที่นับ request `next-action` ทั้งหมด
     (`core-4h-auth-reason`, `core-19b-continue-to-review`, `group-buy-join` ของ storefront) นับเฉพาะ action ที่ test ตรวจ (แบบ hotfix #485) — ไม่ลดสิ่งที่ตรวจ
148. (CORE-92 — review/qa #489) หน้า account: (a) overview ที่มีแต่ membership แบบกลุ่ม (ไม่มี order ปกติ) ไม่แสดง "ยังไม่มีคำสั่งซื้อ" คู่กับลิงก์ "ดูทั้งหมด"; (b) overview เรียก GB-8 ด้วย `limit=1` เพื่อตรวจว่ามี membership (เดิม 50);
     (c) `SearchPagination` ของ `/store`: `nav` มี `aria-label="แบ่งหน้า"`, ปุ่มหน้าปัจจุบัน `aria-current="page"`, `aria-label` ของปุ่มเป็นไทย (แบบกฎข้อ 136c); (d) ลบ `eslint-disable` purity ที่ `orders/page.tsx` (~`:56`) โดยย้ายค่าที่ไม่ pure ออกจาก render
149. (CORE-93 — review #496, qa #496; แก้ถ้อยคำตาม owner Q-C17 = ก 2026-11-24) (a) หัว option ของ `OptionsPicker` (`refinement-list/options-picker/index.tsx` ~`:96–113`) ไม่แสดง `({selectedCount})` แบบเดียวกับกฎข้อ 143
     — component นี้ถูกซ่อนบนหน้า collection/category ด้วย `hideOptionsPicker` (ค่าจาก starter) จึงแก้ที่ component เท่านั้น **ห้าม**ลบ `hideOptionsPicker` หรือเปลี่ยนพฤติกรรมหน้า collection/category;
     (b) chip ของตัวกรองที่เลือกบน `/<cc>/store` (`store-refinements/current-refinements.tsx` — รวม chip "ป้ายกำกับ") ตัดข้อความยาวด้วย `truncate` บรรทัดเดียว + `title` = ข้อความเต็มของ chip ไม่ตัดบรรทัดกลางคำ
150. (CORE-94 — test/code hygiene storefront; review #474, #501, #514, #519, builder CORE-88) (a) `search-client.ts` + `search-client.test.ts` ผ่าน `prettier --check`; `it.each` เพิ่ม "หมวก", "รองเท้า", "เสื้อ ยืด";
     (b) `cart.ts` `updateLineItem`/`applyPromotions` อ่าน cookie ครั้งเดียวต่อ action; (c) `checkout-affiliate-coverage.test.ts` จับผู้เรียก `placeOrder` ที่ส่ง metadata ผ่าน ternary (เช่น `payment-button/index.tsx:270` รอบ retry ส่ง `undefined`) — ตรวจว่าทุกทาง**ครั้งแรก**ส่ง metadata ของ cart และทาง retry มี comment อธิบาย;
     (d) regex `COMPARE` ใน `core-84-gb-affiliate-codes.test.ts` จับรูป `/…/.test(err.message)` และ `.message.includes(` ด้วย (mutation: เติมรูปนี้ในไฟล์ใดก็ได้ → test ล้ม)
151. (CORE-95 — Q-C16 = ก owner ตัดสิน 2026-11-23; review #474) ทางบัตรที่ PaymentIntent `succeeded`/`requires_capture` แล้ว `placeOrderOutcome` ได้ `unauthorized` (401/403 — session หมดระหว่างจ่าย):
     (a) ปุ่มบัตร (`payment-button/index.tsx` แขนง `outcome.kind === "unauthorized"` ~`:48`) พาไป `/<cc>/account?notice=payment_received` แทน `/<cc>/account` เปล่า — **เฉพาะ**ทางบัตรที่จ่ายแล้ว (manual/PromptPay ที่ยังไม่จ่ายคงเดิม);
     (b) หน้า login (`login-template`) อ่าน `notice` แบบ allow-list ค่าเดียว `payment_received` → แสดง `login-payment-received-notice` ข้อความไทย "ได้รับชำระเงินแล้ว กรุณาเข้าสู่ระบบเพื่อดูคำสั่งซื้อ" (ค่าอื่น → ไม่แสดง ไม่ render ค่าจาก URL);
     (c) login สำเร็จจากหน้านี้ → ไป `/<cc>/account/orders` (ถ้า `readReturnTo` ไม่รับ path นี้ ให้ส่งเป็นค่าคงที่ฝั่ง server action ตาม `notice` ไม่รับ path จาก URL — ไม่เปิดช่อง open redirect);
     (d) ไม่เปลี่ยนการตัดสินเรื่องเงิน (order มาจาก webhook ตาม ADR-015 — ข้อความไม่สัญญาว่ามี order แล้ว);
     (e) (ปิดรอบ 42 — review #546, ตามโค้ดที่ merge) "ทางบัตรที่จ่ายแล้ว" ของ (a) รวมทุกทางที่ `placeOrder` ถูกเรียกหลังรู้ว่าเงินเข้าแล้ว: ปุ่มบัตรหลัง `confirmPayment` สำเร็จ
         และ `PAYMENT_ALREADY_COMPLETED` (ADR-015 — รวมพร้อมเพย์ที่จ่ายแล้ว) — ทั้งสองใช้ `usePlaceOrder(true)` จึงได้ notice เดียวกัน; test ล็อกใน CORE-100

### Acceptance criteria (รอบ 42)
- ☑ AC-186 (CORE-89, กฎข้อ 145) e2e 375×812 ขั้น review ของ manual payment: `boundingBox()` ของ `payment-details-summary` อยู่ใต้ `payment-method-summary` (y ≥ bottom ของตัวแรก) และกว้าง ≥ 300px (ล้มบน develop — คอลัมน์ `w-1/3` ~110px ตัดทีละคำ); 1280 → สองกล่องอยู่แถวเดียวกันเหมือนเดิม (ผ่าน: red บน develop `59c6af18` ที่ 375 กล่องรายละเอียดอยู่แถวเดียวกัน y 753 < bottom 775 → green `e2e/core-89-payment-summary-mobile.spec.ts` 375/640/1280 3/3; breakpoint ใช้ `sm` ของ Tailwind = 640px ตามตัวเลขในกฎข้อ 145 — `small` ของ starter คือ 1024px แบบเดียวกับ CORE-38/GB-12)
- ☑ AC-187 (CORE-90, กฎข้อ 146) (**เกณฑ์ `≥ 44` แทนด้วย ADR-034 — spec 09 AC-58: สูง 36px**) e2e 375×812: `login-to-register-button` และ `register-to-login-button` `boundingBox().height ≥ 44` (ล้มบน develop); `page.getByTestId("register-button")` บนหน้า login view = 0 ตัว;
  keyboard: Tab จาก element ก่อนหน้าไป `promptpay-go-to-cart` และ `group-order-pay-link` หยุด 1 ครั้งต่อลิงก์ (ล้มบน develop — 2 ครั้ง); static: ไม่มี `<Button` เป็นลูกตรงของ `LocalizedClientLink` ใน `src/modules/**`
  (ผ่าน: red บน develop `59c6af18` — static พบ 11 จุด, `register-button` บนหน้า login = 1, Tab จาก `group-order-pay-link` หยุดซ้ำที่ `<button>` ข้างใน → green `e2e/core-90-auth-toggle.spec.ts` + `e2e/core-90-link-button.unit.spec.ts` + ขั้น Tab ใน `group-buy-account-orders.spec.ts`/`pay-15-promptpay-go-to-cart.spec.ts` (helper `e2e/support/keyboard.ts`; pay-15 ต้องใช้ Stripe UI → พิสูจน์ใน CI);
  ลิงก์ที่เคยซ้อนปุ่มทั้ง 11 จุดใช้ `buttonClassName` บน `LocalizedClientLink` แทน — `Button` ของ storefront เป็น component ของเราเอง ไม่มี `asChild`)
- ☑ AC-188 (CORE-91, กฎข้อ 147) e2e route mock: หน่วง/ทำให้การอ่าน cart ของ nav ล้ม แล้ว hover `nav-cart-link` → ไม่มีข้อความ "ตะกร้าของคุณยังว่างอยู่" (ล้มบน develop); ตะกร้าว่างจริง → มีข้อความนี้;
  หน้า dynamic ที่ server ส่ง cart แล้ว → request `retrieveCart` จาก `CartDropdown` = 0 ครั้งตอน mount; e2e สามไฟล์ใน (c) ผ่าน `--repeat-each=3`
  (ผ่าน: red บน develop `43a889b3` — dropdown ระหว่างโหลด/อ่านล้มมีข้อความตะกร้าว่าง, `/th/account` ที่ server บอกว่าไม่มี cart อ่านซ้ำ 1 ครั้ง + unit 7/10 ล้ม
  → green `e2e/core-91-cart-dropdown-known.spec.ts` `--repeat-each=3` 15/15 + unit `src/core-91-cart-dropdown-known.test.ts` 10/10;
  `CartButton` ส่ง `undefined` เมื่อหน้า `force-static` (headers ว่าง) หรือมี cookie แต่อ่าน cart ไม่ได้, `null` เมื่อหน้า dynamic ไม่มี cookie cart;
  ยังไม่รู้ → dropdown แสดง `nav-cart-dropdown-loading`/`nav-cart-dropdown-error` (มีลิงก์ไป `/cart`); (c) helper `isNavCartReadBody` ใน `e2e/support/server-action.ts` —
  `core-19b`/`group-buy-join` นับทุก action ยกเว้นการอ่าน cart ของ nav, `core-4h` ใช้ `isLoginFormBody` (#485) อยู่แล้ว; สามไฟล์ `--repeat-each=3` 27 passed + 3 skipped (PromptPay ต้องใช้ Stripe → CI))
- ☑ AC-189 (CORE-92, กฎข้อ 148) e2e: ลูกค้าที่มีแต่ membership กลุ่ม → overview ไม่มีข้อความ "ยังไม่มีคำสั่งซื้อ" และมีลิงก์ "ดูทั้งหมด"; request GB-8 จาก overview มี `limit=1`;
  `/th/store` ที่มี ≥ 2 หน้า: `nav` ของ `SearchPagination` มี `aria-label` อักษรไทย และปุ่มหน้าปัจจุบัน `aria-current="page"` (ล้มบน develop); `pnpm lint` ไม่มี `eslint-disable` ใน `orders/page.tsx` (ผ่าน: red บน develop `59c6af18` unit 6/6 ล้ม → green unit `src/core-92-overview-pagination.test.ts` 7/7 + `group-buy-account-actions.test.ts` + e2e `e2e/core-92-overview-pagination.spec.ts` 2/2; GB-8 ของ overview ยิงฝั่ง server ที่ Playwright มองไม่เห็น จึงพิสูจน์ `limit=1` ด้วย unit ที่ render หน้า overview; `/th/store` ≥ 2 หน้าใช้ route mock แก้แค่ `metadata.count` ของผลจริงเป็น 40; `Date.now()` ย้ายไปอ่านคู่กับ GB-8 นอก render — lint ล้มด้วย `react-hooks/purity` ถ้าลบแค่ comment)
- ☑ AC-190 (CORE-93, กฎข้อ 149; แก้ตาม owner Q-C17 = ก 2026-11-24) (a) unit Vitest แบบ `core-87-facet-heading.test.ts` render `OptionsPicker` ที่มี option "ขนาด": หัว "ขนาด" ไม่มีวงเล็บตัวเลขทั้งก่อนและหลังเลือกค่า (ล้มบน develop — "ขนาด(2)", "สี(0)");
  (b) e2e `/th/store` กรองด้วย tag ชื่อยาว 80 ตัว → ข้อความใน chip "ป้ายกำกับ" อยู่บรรทัดเดียวและ chip มี `title` = "ป้ายกำกับ: <ชื่อเต็ม>" (ล้มบน develop — 4 บรรทัด ไม่มี `title`) (ผ่าน: red บน develop `59c6af18` ทั้ง unit 2/2 + e2e → green unit `src/core-93-options-picker-heading.test.ts` 2/2 + `e2e/core-93-label-chip.spec.ts`; e2e ของ `/store` เดิม core-70/75/87 ผ่าน)
- ☑ AC-191 (CORE-94, กฎข้อ 150) `prettier --check` ของสองไฟล์ผ่าน; unit `search-client.test.ts` มีคำทั้งสามใน `it.each`; unit ของ `cart.ts` นับการเรียก `getAuthHeaders`/cookie ต่อ action = 1;
  mutation ของ (c) และ (d) (แนบใน PR): เอา metadata ออกจากทางครั้งแรก → coverage test ล้ม; เพิ่ม `/x/.test(err.message)` ในไฟล์ storefront → `core-84` ล้ม
- ☑ AC-192 (CORE-95, กฎข้อ 151) unit Vitest + e2e route mock — **ล้มบน develop** ก่อน: (a) ทางบัตร PI `succeeded` (Stripe test mode หรือ mock แบบ AC-175) + complete ตอบ 401 → URL `/th/account?notice=payment_received`
  และเห็น `login-payment-received-notice` อักษรไทย; (b) login แล้ว URL เป็น `/th/account/orders`; (c) `/th/account?notice=<script>` และ `?notice=x` → ไม่มี notice; (d) manual + 401 → ~~`/th/account`~~ ไม่มี `notice` (regression CORE-76) — **แทนโดยกฎข้อ 165a (CORE-103)**: URL เป็น `/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dreview` (ยังไม่มี `notice`);
  unit: helper เลือกปลายทางตาม (ทางชำระ, kind) ครบตาราง
  (ผ่าน: red บน develop `b9421ecf` unit 4/30 ล้ม (บัตร + unauthorized ได้ `/th/account`, ไม่มี notice/hidden input, login ไม่ไป orders) + `core-76` แถวบัตร + e2e (a)(b) ล้ม
  → green unit `src/core-95-payment-received-notice.test.ts` 30/30 (ตาราง {บัตร, manual} × {unauthorized, failed, processing, refunded} บน `PaymentButton` จริง)
  + e2e `e2e/core-95-payment-received-notice.spec.ts`; (a) ทางบัตรจริง = บัตร 4242 แล้วลบ `_medusa_jwt` ก่อนกดยืนยัน (complete ได้ 401 จริง ไม่ mock) ต้องใช้ Stripe UI → พิสูจน์ใน CI;
  (d) เพิ่มตรวจ notice = 0 ใน `core-76-place-order-outcome.spec.ts` (a2) 401; helper `lib/util/login-notice.ts` — ฟอร์ม login ส่ง `notice` + `country_code` แบบ hidden
  เฉพาะเมื่อผ่าน allow-list และ server action ใช้ `return_to` ที่ผ่าน `readReturnTo` ก่อน notice; country ผิดรูป → `/account/orders`)

### Test plan (รอบ 42)
| ระดับ | AC |
|---|---|
| e2e (+ qa) | AC-186, AC-187, AC-188, AC-189, AC-190 |
| unit/static + mutation | AC-191 |
| unit Vitest + e2e route mock (+ qa) | AC-192 |

### Tasks (รอบ 42)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| CORE-89 | ☑ #524 — สรุปขั้น payment ไม่ตัดคำที่ 375px (กฎข้อ 145); qa | `modules/checkout/components/payment/index.tsx`, e2e | ~10 LOC + ~50 LOC test | AC-186 | PR เอกสารปิดรอบ 41 | `payment/index.tsx` (PAY-16 — ตัวหลัง sync) |
| CORE-90 | ☑ #525 — a11y ปุ่มสลับฟอร์ม ≥ 44px + testid ไม่ซ้ำ + ลิงก์ไม่ซ้อนปุ่ม (กฎข้อ 146); qa | `modules/account/components/{login,register}/index.tsx`, `promptpay-payment/index.tsx`, `group-buy/components/account-group-orders/index.tsx`, e2e ที่ใช้ `register-button` | ~40 LOC + ~80 LOC test | AC-187 | PR เอกสารปิดรอบ 41 | `promptpay-payment/index.tsx` (PAY-17) |
| CORE-91 | ☑ #539 — dropdown ตะกร้าไม่บอกว่าว่างระหว่างโหลด/ล้ม + ไม่อ่าน cart ซ้ำ + e2e นับเฉพาะ action (กฎข้อ 147); qa | `modules/layout/components/cart-dropdown/index.tsx`, `templates/nav`, e2e 3 ไฟล์ | ~40 LOC + ~100 LOC test | AC-188 | PR เอกสารปิดรอบ 41 | `cart-dropdown` |
| CORE-92 | ☑ #535 — account overview/orders hygiene + a11y `SearchPagination` (กฎข้อ 148); qa | `account/@dashboard/{page,orders/page}.tsx`, `modules/store/components/store-hits/pagination.tsx`, e2e | ~40 LOC + ~80 LOC test | AC-189 | PR เอกสารปิดรอบ 41 | `orders/page.tsx` |
| CORE-93 | ☑ #533 — หัว option ของ `OptionsPicker` (unit; ซ่อนบน collection/category — Q-C17 = ก) + chip ป้ายกำกับ (กฎข้อ 149); qa | `modules/store/components/refinement-list/options-picker/index.tsx`, chip ของตัวกรอง, e2e | ~15 LOC + ~60 LOC test | AC-190 | PR เอกสารปิดรอบ 41 | `refinement-list` |
| CORE-94 | ☑ #530 — hygiene storefront: prettier/it.each ของ search, cookie ครั้งเดียว, coverage guard, regex COMPARE (กฎข้อ 150) | `lib/search-client.ts` (+ test), `lib/data/cart.ts`, `checkout-affiliate-coverage.test.ts`, `core-84-gb-affiliate-codes.test.ts` | ~30 LOC + ~80 LOC test | AC-191 | PR เอกสารปิดรอบ 41 | `cart.ts` |
| CORE-95 | ☑ #546 — (Q-C16 = ก owner 2026-11-23) จ่ายบัตรแล้ว session หมด → notice "ได้รับชำระเงินแล้ว…" บนหน้า login แล้วไปหน้า orders (กฎข้อ 151); qa | `modules/checkout/components/payment-button/index.tsx`, `lib/util/` helper ปลายทาง (+ test), `modules/account/templates/login-template.tsx`, server action login ใน `lib/data/customer.ts`, e2e | ~40 LOC + ~100 LOC test | AC-192 | PR เอกสารปิดรอบ 41; **PAY-17** (`payment-button/index.tsx`) | `payment-button/index.tsx` (PAY-17, test ของ CORE-94), `customer.ts`, `login-template.tsx` (CORE-90 แตะ `login/index.tsx` คนละไฟล์) |

ลำดับ: CORE-89..94 อิสระ (คลื่น A); CORE-95 หลัง PAY-17 (คลื่น C — ไฟล์ `payment-button/index.tsx`); ไฟล์ร่วมข้าม spec: `payment/index.tsx` CORE-89 → PAY-16, `promptpay-payment/index.tsx` CORE-90 → PAY-17

### Open questions (รอบ 42)
- ~~**Q-C16**~~ **ตัดสินแล้ว (owner 2026-11-23) = (ก)** → CORE-95 (กฎข้อ 151, AC-192) — คำถามเดิม: (review #474 — CORE-76 ทางบัตร) ลูกค้าจ่ายบัตรสำเร็จ (PI `succeeded`) แล้ว `placeOrder` ได้ 401/403 (session หมดระหว่างจ่าย) → `placeOrderOutcome` = `unauthorized` → พาไปหน้า login **โดยไม่มีข้อความว่ารับเงินแล้ว**
  (webhook ยัง complete cart และได้ order ตามปกติ — เงินไม่หาย แต่ลูกค้าอาจจ่ายซ้ำหรือกังวล):
  (ก) **[Recommended — owner เลือก]** CORE-95: ทางบัตรที่ PI จ่ายแล้วเท่านั้น พาไปหน้า login พร้อม notice ไทย "ได้รับชำระเงินแล้ว กรุณาเข้าสู่ระบบเพื่อดูคำสั่งซื้อ" และหลัง login ไป `/<cc>/account/orders` (~40 LOC + e2e route mock; param `notice` แบบ allow-list ตามกฎข้อ 151 — แก้ปิดรอบ 41: storefront ไม่มีกลไก `reason` เดิมให้ใช้)
  (ข) คงเดิม — กรณีเกิดยาก (token หมดอายุระหว่างกรอกบัตร) และ order ถูกสร้างจาก webhook อยู่แล้ว
- ~~**Q-C17**~~ **ตัดสินแล้ว (owner 2026-11-24) = (ก)** → กฎข้อ 149/AC-190 แก้ตามของจริง (หัว `OptionsPicker` ตรวจด้วย unit เพราะซ่อนบน collection/category ด้วย `hideOptionsPicker`; chip ป้ายกำกับตรวจ e2e บน `/th/store`) — บันทึกปิดรอบ 42

## Follow-up รอบ 43 (เสนอ — ปิดรอบ 42 2026-11-24; ☐ รอ owner สั่งทำ)
Status: accepted สำหรับ CORE-96, CORE-97, CORE-98 (owner สั่งเข้ารอบ 55 "ก่อนเปิดร้าน" 2026-12-01 — ตรวจซ้ำกับโค้ดบน develop `790c93bd` หลัง SFUI/ADR-030, Medusa 2.23.1, CORE-102/103/104 แล้วแก้ path/ถ้อยคำในหัวข้อนี้) · CORE-99 accepted — owner สั่งทำ 2026-12-02 (ย้ายเข้ารอบ 56) · CORE-100 draft (☐ หลัง go-live — รอ owner สั่ง; Q-R43-ฉ = ก owner 2026-11-25) · ที่มา: review/qa/builder #524–#546 ที่ยังเป็นจริงบน develop `599009b6` · เลขกฎ/AC ต่อจาก CORE-95 (กฎข้อ 151, AC-192)
Out of scope: ลบ `OptionsPicker` (ดูรายการไม่ทำใน `docs/roadmap/history.md` หัวข้อ "รอบ 42 — ผลจริง"), งานรอบ 43 ใน spec อื่น (03 FS-26, 04 GB-33, 06 PAY-22..25, 07 OPS-36..38, 08 ADM-49..50)
### What Medusa already gives us (รอบ 43)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| dropdown ตะกร้า | `Popover`/`PopoverAnchor`/`PopoverContent` ของ shadcn (Radix — ADR-030; SFUI-3c แทน Headless UI ของ starter แล้ว) | ใช้ตามเดิม — ลิงก์อยู่ใน `PopoverAnchor` แล้ว (SFUI-3c, spec 09 กฎ 4b) CORE-97 แค่ล็อกด้วย test (กฎข้อ 153a) |
| toggle facet | `useToggleRefinement` ของ react-instantsearch (`value.onFacetValue.count`) | ใช้ตามเดิม — อ่านค่าที่ถูก field (กฎข้อ 154d) |
| อ่าน cart | `retrieveCart` ของ starter (`lib/data/cart.ts`) | ขยายเฉพาะทางที่ nav ใช้ (กฎข้อ 153c) |
### Business rules (รอบ 43)
152. (CORE-96 — qa #524, CORE-89 #524, review #541) ขั้น payment (`modules/checkout/components/payment/index.tsx`):
     (a) สรุปที่ปิดแล้วที่ ≥ 640px: ข้อความในกล่อง "วิธีชำระเงิน"/"รายละเอียดการชำระเงิน" ไม่ถูกตัดทีละคำ (เคสที่เจอ 640–~700 และ 1024–~1260 — `sm:w-1/3` ~`:411`, ~`:423` เหลือ ~133px ที่ 1024) — คอลัมน์ไม่ fix 1/3 (builder เลือกวิธี เช่น `sm:flex-1` + `min-w-0`);
     (b) ทางบัตรของขวัญ (`paidByGiftcard` ทั้งในฟอร์มและสรุป ~`:349`, ~`:442` — `w-1/3` ไม่มี prefix) ใช้ layout เดียวกับ (a);
     (c) `setPaymentMethod` (~`:149`) ล้าง `renewedFrom` (state ~`:87` — ตอนนี้ล้างแค่ `sessionReset`; spec 06 กฎข้อ 18 — เดิม `router.refresh` เกิน 1 ครั้งเมื่อสลับเป็น manual ระหว่างรอ); (d) ไฟล์ผ่าน `prettier --check`
153. (CORE-97 — qa #525, CORE-91 #539 builder/qa D-1/review) ตะกร้าใน nav:
     (a) `nav-cart-link` (`<a>`) ไม่ซ้อนในปุ่ม — **โครงสร้างทำแล้วโดย SFUI-3c** (ลิงก์อยู่ใน `PopoverAnchor` ของ `cart-dropdown/index.tsx` ~`:171–182` ไม่มี `PopoverTrigger`/`<button>`); CORE-97 ล็อกด้วย test: Tab หยุดที่ "ตะกร้า" 1 ครั้ง; hover ยังเปิด dropdown ตามกฎข้อ 147;
     (b) หลัง logout ป้าย "ตะกร้า (n)" ไม่ค้างค่าเดิม — server ส่ง `null` → ใช้ค่าจาก server แทน client cart เก่า (ตอนนี้ `cartState` ~`:39` = `serverCart ?? clientCart` จึงได้ client cart เก่า);
     (c) "ไม่มี cart" (ไม่มี cookie หรือ 404 → `null`) แยกจาก "อ่านไม่ได้" (5xx/network และ 401 → `undefined` = สถานะ error ของกฎข้อ 147a) — backend ล่มแล้ว nav ไม่บอก "ตะกร้า (0)"/ตะกร้าว่าง;
         401 ในทางของ nav (JWT หมดอายุแต่ cookie cart ยังอยู่) = "อ่านไม่ได้" ไม่ redirect/ไม่ล้าง JWT — ไม่ขัดกฎข้อ 164 ซึ่งใช้กับ flow ที่ต้องเป็นลูกค้า (การอ่าน cart เบื้องหลังของ nav ไม่ใช่; ลิงก์ `/cart` พาไป login ตาม CORE-102 — review #703);
         ก่อน CORE-97 `retrieveCart` (`lib/data/cart.ts` ~`:56–97` หลัง CORE-97) `.catch(() => null)` รวมทุก error; เปลี่ยนเฉพาะทางที่ nav ใช้ (ที่ `cart-dropdown` เรียก `retrieveCart(undefined, undefined, { fresh: true, distinguishUnreadable: true })` ~`:101`) — ผู้เรียก `retrieveCart` อื่น (รวมทาง 401 ของ CORE-102) พฤติกรรมเดิม;
     (d) การตัดสินสถานะของ dropdown (`cartState` ~`:36`) แยกเป็น helper ที่มีชื่อ + test
154. (CORE-98 — qa/review #535, qa #533) (a) overview ของบัญชีเมื่อโหลด GB-8 ล้ม ไม่แสดง "ยังไม่มีคำสั่งซื้อ" (`no-orders-message`) (แบบหน้า orders — spec 04 กฎข้อ 32e1; ตอนนี้ `account/@dashboard/page.tsx:49` ส่ง `hasGroupOrders` = false เมื่อ GB-8 ล้ม); (b) มีแต่ membership กลุ่ม → ไม่ render `<ul data-testid="orders-wrapper">` ว่าง (ตอนนี้ `overview/index.tsx` ~`:86–148` render `<ul>` เสมอ และวาง `<span>` เป็นลูกตรงของ `<ul>`);
     (c) `SearchPagination` (`store/components/store-hits/pagination.tsx`): ใช้ `PaginationLink` ของ shadcn (`<a>` — SFUI-19c) แล้ว หน้าปัจจุบัน (`aria-current="page"`) จึงอยู่ใน Tab order (ส่วน `aria-disabled` แทน `disabled` เดิมไม่เกี่ยวแล้ว); คงข้อ: หลัง Enter เปลี่ยนหน้า focus อยู่ที่ลิงก์หน้าที่เลือก (ไม่หลุด `BODY`);
     (d) toggle "เฉพาะสินค้าลดราคา" (`store/components/store-refinements/on-sale-toggle.tsx` ~`:38–39`) แสดงจำนวนของสถานะเปิด (`value.onFacetValue.count`) ไม่ใช่ `value.count` ของสถานะปัจจุบัน
155. (CORE-99 — a11y ต่อจาก CORE-90; review/qa #525) (a) static ของกฎข้อ 146b ครอบ `<button`/`<Button` ที่อยู่ภายใน `<a`, `LocalizedClientLink` หรือ `Link` ของ `next/link` (ไม่ใช่แค่ลูกตรง) — แก้ทุกจุดที่พบ (nav = CORE-97);
     (b) `buttonClassName` ไม่ใส่ `disabled:*` ให้ `<a>` (**แทนด้วย SFUI-6 (ADR-030)**: `buttonClassName` ถูกลบ ลิงก์ใช้ `buttonVariants` ของ shadcn — `disabled:*` ไม่มีผลกับ `<a>`; CORE-99 ไม่ต้องทำ); (c) helper `expectSingleTabStop` (`e2e/support/keyboard.ts`) ล้มเมื่อ focus อยู่ที่ `BODY`;
     (d) ปุ่มสลับ login/register: "." ท้ายประโยคไม่ถูกแยกจากคำด้วย padding (`px-2`) (**แทนด้วย spec 09 กฎ 85 — แก้ในรอบ 50 — SFUI-23**: ประโยคไม่มี "." แล้ว; ข้อ (d) ครบเมื่อ SFUI-23 merge — CORE-99 ไม่ต้องทำ); (e) ลิงก์ใน `cart/components/sign-in-prompt` ใช้ testid `cart-sign-in-link` (เดิม `sign-in-button` ซ้ำกับ submit ของ login — แบบกฎข้อ 146a) และแก้ e2e ที่ใช้
156. (CORE-100 — test/code hygiene storefront; review #530, #533, #541, #546, CORE-92 #535) (a) ลบ `eslint-disable` `react-hooks/purity` ที่ `(main)/page.tsx` ~`:116`, `g/[token]/page.tsx` ~`:46`, `orders/[id]/pay/page.tsx` ~`:37` แบบกฎข้อ 148d;
     (b) `checkout-affiliate-coverage.test.ts`: ชื่อ metadata arg เทียบด้วย `/^(is)?retry$/i` + กรณีควบคุม `noRetry`; `core-84` regex `COMPARE` จับ `.test(` ที่ prettier ตัดหลายบรรทัด;
     (c) `core-93-label-chip` e2e ยืนยันว่าถูกตัดจริง (`scrollWidth > clientWidth` + `text-overflow: ellipsis`); (d) e2e ที่จับรูป payload ของ server action (`actionPayload` ของ PAY-16) ระบุเวอร์ชัน Next ที่ probe ใน comment;
     (e) unit ล็อกกฎข้อ 151e (`PAYMENT_ALREADY_COMPLETED` → notice `payment_received`) และ notice ไปพร้อม `return_to`
### Acceptance criteria (รอบ 43)
- ☑ AC-193 (CORE-96, กฎข้อ 152) e2e manual payment ขั้น review ที่ 640, 700, 1024, 1280: `payment-details-summary` กว้าง ≥ 240px และข้อความในกล่องสูง ≤ 2 เท่าของ line-height (ล้มบน develop ที่ 1024);
  static: ไม่มี `w-1/3` ที่ไม่มี prefix breakpoint ในไฟล์; unit Vitest: สลับเป็น manual ระหว่างรอ refresh → `router.refresh` ≤ 1 ครั้ง (ล้มบน develop); `prettier --check` ผ่าน
- ☑ AC-194 (CORE-97, กฎข้อ 153) e2e: Tab ผ่าน nav หยุดที่ "ตะกร้า" 1 ครั้ง (ผ่านบน develop แล้วหลัง SFUI-3c — เป็น regression lock); static: `nav-cart-link` อยู่ภายใน `PopoverAnchor` และไม่มี `<a`/`LocalizedClientLink` ภายใน `PopoverTrigger`/`<button`/`<Button` ของ `cart-dropdown` (mutation: ห่อลิงก์ด้วย `PopoverTrigger` → ล้ม);
  login ที่มี cart 1 ชิ้น → logout → ป้ายไม่แสดง (1) (ล้มบน develop); unit: อ่าน cart 404 → `null`, 500/network → `undefined` และ dropdown แสดง `nav-cart-dropdown-error`; e2e ของ CORE-91 ผ่าน
- ☑ AC-195 (CORE-98, กฎข้อ 154) unit render overview: GB-8 ล้ม + ไม่มี order → ไม่มี `no-orders-message`; มีแต่กลุ่ม → ไม่มี `ul` ที่ไม่มี `li` (ล้มบน develop);
  e2e `/th/store` ≥ 2 หน้า (route mock แบบ AC-189): Tab ถึงลิงก์ `aria-current="page"` ได้ และ Enter ที่หน้า 2 → `document.activeElement` คือลิงก์หน้า 2 (`--repeat-each=3`; ส่วน Enter/focus ต้องล้มบน develop — ถ้าผ่านแล้วหลัง SFUI-19c builder แนบผลใน PR และกฎข้อ 154c เหลือแค่ test) — **ผลจริง (CORE-98): ผ่านบน develop `dcffb69a` แล้ว 3/3 → กฎข้อ 154c เหลือแค่ test กันถอยหลัง (mutation: key ของลิงก์เปลี่ยนตามหน้า → ล้ม)**;
  unit toggle: `onFacetValue.count` = 1, `value.count` = 2 → แสดง "(1)" (ล้มบน develop)
- ☑ AC-196 (CORE-99 #708, กฎข้อ 155) static + mutation: ห่อ `<button>` ใน `<a>` หรือ `Link` ในไฟล์ใดก็ได้ → test ล้ม; ~~unit: class ของ `buttonClassName` ไม่มี `disabled:`~~ (**แทนด้วย SFUI-6 (ADR-030)**: `buttonClassName` ถูกลบ ลิงก์ใช้ `buttonVariants` ของ shadcn — `disabled:*` ไม่มีผลกับ `<a>`; CORE-99 ไม่ต้องทำ); unit ของ helper: focus `BODY` → throw;
  e2e 375: ข้อความรอบปุ่มสลับไม่มีช่องว่างก่อน "." (**แทนด้วย spec 09 AC-75 — แก้ในรอบ 50 — SFUI-23**: ไม่มี "."); หน้า cart ไม่มี `sign-in-button` และหน้า login มี 1 ตัว
- AC-197 (CORE-100, กฎข้อ 156) lint ไม่มี `eslint-disable` purity ในสามไฟล์; mutation ของ (b)(c) (แนบใน PR): metadata arg ชื่อ `noRetry` ยังถูกนับ, `COMPARE` หลายบรรทัดถูกจับ, ลบ `truncate` → e2e ล้ม; unit (e) ผ่าน
### Test plan (รอบ 43)
| ระดับ | AC |
|---|---|
| e2e + unit (+ qa) | AC-193, AC-194, AC-195, AC-196 |
| lint/static/unit + mutation | AC-197 |
### Tasks (รอบ 43)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| CORE-96 | ☑ #700 — สรุปขั้น payment ไม่ตัดคำทุกความกว้าง + บัตรของขวัญ + `renewedFrom` (กฎข้อ 152); qa | `modules/checkout/components/payment/index.tsx`, e2e `core-89-payment-summary-mobile.spec.ts`, unit | ~20 LOC + ~80 LOC test | AC-193 | PR เอกสารรอบ 55 | `payment/index.tsx` |
| CORE-97 | ☑ #703 — nav ตะกร้า: ลิงก์ไม่ซ้อนปุ่ม, ป้ายไม่ค้างหลัง logout, แยก "ไม่มี" กับ "อ่านไม่ได้" (กฎข้อ 153); qa | `modules/layout/components/cart-dropdown/index.tsx`, `cart-button`, `lib/data/cart.ts` (ทางของ nav), e2e/unit (test เดิมที่อ้าง `cart-dropdown`/`nav-cart` — e2e: `core-19a-nav-cart-search`, `core-19c-delete-button-error`, `core-26-cart-dropdown-total`, `core-29-restore-cart`, `core-50-nav-narrow`, `core-72-cart-count-no-flash`, `core-77-cart-label-error`, `core-91-cart-dropdown-known`, `core-104-add-to-cart-return`, `fs-34-split-rows`, `fs-37-flash-text-fixes`, `sfui-3c-select`, `sfui-9a-font`, `sfui-19-button-size`, `sfui-24c-line-rows`, `thai-ui-shell` (`.spec.ts`); static `core-46-e2e-hygiene`, `sfui-21-consistency` (`.unit.spec.ts`); unit Vitest `src/core-26-cart-dropdown.test.ts`, `src/core-77-cart-label-error.test.ts`, `src/core-91-cart-dropdown-known.test.ts`, `src/fs-34-split-rows.test.ts` — `core-77-cart-label-error` มีทั้ง `.spec.ts` และ `.test.ts`) | ~50 LOC + ~120 LOC test | AC-194 | PR เอกสารรอบ 55 | `cart.ts` (CORE-97 เท่านั้นในรอบ 55; CORE-102/104 แก้ไปแล้ว — อ่านโค้ดปัจจุบัน) |
| CORE-98 | ☑ #698 — overview GB-8 ล้ม/`<ul>` ว่าง + a11y `SearchPagination` + จำนวนของ toggle ลดราคา (กฎข้อ 154); qa | `modules/account/components/overview/index.tsx`, `store/components/store-hits/pagination.tsx`, `store/components/store-refinements/on-sale-toggle.tsx`, `app/[countryCode]/(main)/account/@dashboard/page.tsx`, test | ~30 LOC + ~100 LOC test | AC-195 | PR เอกสารรอบ 55 | — |
| CORE-99 | ☑ #708 — a11y ลิงก์/ปุ่ม: static ครอบทุกรูป, ~~`buttonClassName`~~ (แทนด้วย SFUI-6), `expectSingleTabStop`, "." ของปุ่มสลับ, testid `cart-sign-in-link` (กฎข้อ 155); qa | `e2e/core-90-link-button.unit.spec.ts`, `e2e/support/keyboard.ts`, `modules/account/components/{login,register}`, `cart/components/sign-in-prompt`, ไฟล์ที่ static พบ | ~40 LOC + ~60 LOC test | AC-196 | PR เอกสารปิดรอบ 42 | ไฟล์ที่ static พบ (ถ้าชน CORE-97 — ตัวหลัง sync) |
| CORE-100 | hygiene storefront: purity 3 ไฟล์, coverage/COMPARE, e2e chip, comment payload, unit กฎ 151e (กฎข้อ 156) | ไฟล์ในกฎข้อ 156 | ~30 LOC + ~60 LOC test | AC-197 | PR เอกสารปิดรอบ 42 | — |

ลำดับ: ทั้งห้าตัวขนานกันได้ (∥) — ไม่มีไฟล์ร่วมกันเว้นแต่ static ของ CORE-99 พบจุดใน nav (ให้ CORE-97 แก้; CORE-97 อยู่รอบ 55 — ถ้า merge ก่อน CORE-99 ให้ CORE-99 แก้จุดใน nav เอง) · รอบ 55 (owner 2026-12-01): CORE-96, CORE-97, CORE-98 · รอบ 56 (owner 2026-12-02): CORE-99 (CORE-97 ☑ #703 แล้ว — CORE-99 แก้จุดใน nav ที่ static พบเอง)
### Open questions (รอบ 43)
- ~~**Q-C18**~~ **ตัดสินแล้ว (owner 2026-11-25) = (ก) คงไว้** ไม่มี task — คำถามเดิม: (review #535 — แจ้ง owner ตอนปิดรอบ) overview นับ "มีคำสั่งซื้อกลุ่ม" จาก GB-8 รวม membership ที่ `cancelled` (ความหมายเดิมของ CORE-78/กฎข้อ 136b) → ลูกค้าที่มีแต่กลุ่มที่ยกเลิกเห็นลิงก์ "ดูทั้งหมด" ไม่เห็น "ยังไม่มีคำสั่งซื้อ":
  (ก) **[Recommended]** คงไว้ — หน้า orders แสดง membership ที่ยกเลิกด้วย (ลูกค้าดูประวัติ/การคืนเงินได้) สองหน้าจึงตรงกัน; ไม่มีงาน;
  (ข) ไม่นับ `cancelled` — ต้องเพิ่ม filter ใน GB-8 หรือฝั่ง storefront ~15 LOC + test และ overview จะต่างจากหน้า orders

## Follow-up รอบ 51 (2026-11-29 — ทดสอบด้วยมือบน `615b9cde` ก่อน release v0.4.0; owner สั่งแก้ทั้งหมดก่อน release — #603 พักจนรอบนี้ merge)
Status: done (ปิดรอบ 51 2026-11-30 — PAY-26 #640, SFUI-24a #642, SFUI-24c #643, SFUI-24b #641) · accepted (owner 2026-11-29 — คำตัดสิน B1/B2 ด้านล่าง; ADR-035 accepted) · เลขกฎ/AC ต่อจาก CORE-100 (กฎข้อ 156, AC-197) · B3/B4 อยู่ใน spec 09 หัวข้อ "ส่วนเก็บตกทดสอบด้วยมือ (รอบ 51)"
Goal (owner's words): "แก้ทั้งหมดก่อน release" — (B1) จ่ายพร้อมเพย์ล้ม 500 หลังเคยจ่ายบัตร; (B2) สรุปยอดทุกหน้าบวกไม่ลงตัว/ป้าย "รวม VAT แล้ว" ชวนงง/แถวสินค้าดูเหมือนลดซ้ำ
Out of scope: ย้าย/รวม Stripe customer เดิมที่มี 2 ตัว (ADR-035 ข้อ 5); คำสั่งซื้อที่มีการรับคืน/ยกเลิกรับคืนแล้ว (`return_received`/`return_dismissed` — Medusa คิด totals ของ line จากจำนวนคงเหลือ
`line-item/index.js:64–70` แต่แถวแสดงจำนวนที่สั่ง → เอกลักษณ์ของกฎข้อ 158d ไม่บังคับกับ order แบบนี้); ราคาบน PDP/การ์ดสินค้า (`calculated_price` ของ starter); ~~หน้า group buy/pay (ไม่ใช้ `CartTotals`)~~ (**ถอดในรอบ 51 ชุด B** — กฎข้อ 162, SFUI-24d);
credit line/gift card (v1 ไม่มี — `gift_card_total` ของ `order-summary` เดิมถอดไปพร้อม component); เปลี่ยนกติกา "code ชนะ flash" (ADR-009 คงเดิม)

### What Medusa already gives us (รอบ 51)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| Stripe customer ของลูกค้า | `createPaymentSessionsWorkflow` + `createAccountHolder` ของ Payment module + `StripeProviderService`/`StripePromptpayService` ของ `@medusajs/payment-stripe` 2.22.1 — **bug**: idempotency key = `customer.id` ข้าม provider (#12526) | **ขยาย** — subclass provider override `createAccountHolder` เท่านั้น (ADR-035, กฎข้อ 157) |
| totals ของ line/ค่าส่ง/cart/order | `getLineItemTotals`/`getShippingMethodTotals`/`decorateCartTotals` ของ `@medusajs/utils` 2.22.1 (`dist/totals/{line-item,shipping-method,adjustment,cart}/index.js`): `total`, `tax_total`, `is_tax_inclusive`; adjustment แปลงฐานด้วย `tax_lines.rate` (`adjustment/index.js:18–24`) | ใช้ตามเดิม — แยกส่วนลดอัตโนมัติ/โค้ดจาก adjustment ด้วยสูตรเดียวกับ Medusa (กฎข้อ 158c) |
| field ใน Store API | cart default (`api/store/carts/query-config.js`): `items.{unit_price,compare_at_unit_price,is_tax_inclusive,quantity}`, `items.tax_lines.rate`, `items.adjustments.{code,promotion_id,amount,is_tax_inclusive}`, `shipping_methods.{amount,is_tax_inclusive,tax_lines.rate,adjustments.{code,amount}}`, `promotions.{id,code,is_automatic}`; extra ที่ต้องขอ: `items.tax_total`, `shipping_methods.{total,tax_total}` · order default (`api/store/orders/query-config.js`): `*items`, `*items.tax_lines`, `*items.adjustments`, `*shipping_methods`(+`tax_lines`,`adjustments`); extra: `promotions.{code,is_automatic}` | ใช้ตามเดิม — เพิ่ม `+field` ใน `retrieveCart`/`retrieveOrder` (ไม่เพิ่ม route) |
| รู้ว่าส่วนลดมาจากไหน | flash = promotion `is_automatic: true` (spec 03 FS-5, exclusive ด้วย rule `exclusivity.code_applied` — ADR-009); ซื้อกลุ่ม = โค้ด `GB-<token>` `is_automatic: false` ที่ **workflow ใส่ให้** (`join-group.ts` `applyGroupCodeStep`, prefix `GB-` — `promotion-exclusivity.ts:6`, ADR-011); price list แบบ sale = ไม่มี adjustment, ราคาเดิมอยู่ที่ `compare_at_unit_price` (กฎข้อ 125); order link กับทุก promotion ของ cart รวมอัตโนมัติ (`complete-cart.js:516–520`) | ใช้ตามเดิม — "โค้ดที่ลูกค้าใส่เอง" = promotion `is_automatic === false` และ code ไม่ขึ้นต้น `GB-` (กฎข้อ 158b) |
| สรุปยอด / แถวสินค้า | `cart-totals`, `LineItemUnitPrice`, `LineItemPrice`, `order-summary` ของ Medusa Next.js Starter | **ขยาย** `CartTotals` ให้ทุกหน้าใช้ (ลบ `order-summary`, `LineItemPrice`); helper pure ใหม่ 1 ไฟล์ (ผู้ใช้ ≥ 2: `CartTotals`, แถว 3 ที่) |

### Data model / Workflows / API routes
none (ไม่มี model/workflow/route ใหม่ — PAY-26 เปลี่ยน provider ที่ register; SFUI-24a เพิ่ม `fields` ของ route เดิม)

### Business rules (รอบ 51)
157. (PAY-26 — B1; ADR-035) payment provider ของ Stripe ที่ register ใน `medusa-config.ts` คือ module ของเรา `src/modules/stripe-shared-customer/` (subclass `StripeProviderService` + `StripePromptpayService`
     ของ `@medusajs/payment-stripe/dist/services`, `id: 'stripe'`, options เดิม):
     (a) provider id คงเดิม `pp_stripe_stripe`, `pp_stripe-promptpay_stripe`; webhook `/hooks/payment/stripe_stripe` (ADR-023) ไม่เปลี่ยน;
     (b) `createAccountHolder`: ถ้า `context.customer.account_holders` มี holder ของ **อีก** Stripe provider ที่มี `data.id` → คืน `{ id: data.id, data: holder.data }` โดยไม่เรียก Stripe;
         ไม่มี → `super.createAccountHolder` ด้วย `idempotency_key` = `` `${customer.id}:${identifier}` `` (ไม่ใช้ `customer.id` เปล่าของ Payment module);
     (c) ลูกค้า 1 คนมี Stripe customer 1 ตัวสำหรับบัตรและพร้อมเพย์ (account holder 2 แถว `external_id` เดียวกัน) ไม่ว่าจะเริ่มวิธีไหนก่อน และไม่ว่าจะแก้ที่อยู่/ชื่อ/เบอร์ระหว่างนั้น;
     (d) method อื่นของ provider ไม่ override (รวม `deleteAccountHolder` — ข้อควรระวังใน ADR-035); dependency `@medusajs/payment-stripe` pin `2.22.1` ใน `apps/backend/package.json`
158. (SFUI-24a — B2 สรุปยอด; owner 2026-11-29; **แทนกฎข้อ 81b, 115, 118, 120** — ข้อเหล่านั้นมีผลจน SFUI-24a merge) `CartTotals` (`modules/common/components/cart-totals`) เป็นสรุปยอด**ตัวเดียว**
     ของ `/cart`, checkout (ทุกขั้น), order-completed และ `/account/orders/details/[id]` (แทน `order/components/order-summary` — ลบไฟล์; คง wrapper `data-testid="order-summary"` + หัวข้อ "สรุปคำสั่งซื้อ"):
     (a) แถวตามลำดับ: "รวมค่าสินค้า" (`cart-subtotal`, ป้าย `cart-subtotal-label`) · "ค่าจัดส่ง" (`cart-shipping`; ซ่อนตามกฎ 115c เดิม — digital-only ที่ไม่มีค่าส่ง; **cart ที่ยังไม่มีวิธีจัดส่งแสดง "คำนวณในขั้นถัดไป" แทน ฿0 — กฎข้อ 167, รอบ 56**) ·
         "ส่วนลด (โค้ด <codes>)" (`cart-discount`, ป้าย `cart-discount-label`; แสดงเมื่อ > 0.005, ยอดลบ; หลายโค้ดคั่นด้วย ", ") ·
         "ภาษีมูลค่าเพิ่ม <rate>%" (`cart-taxes`, ป้าย `cart-taxes-label`; **แสดงเมื่อ > 0.005 เท่านั้น**; rate จาก `tax_lines.rate` ของรายการที่ไม่รวม VAT — ถ้ามีหลาย rate ป้ายไม่มี %) · เส้นคั่น · "ยอดรวมทั้งสิ้น" (`cart-total`);
         `data-value` ของทุกแถว = ค่าดิบก่อนปัด; ไม่มีคำ "รวม VAT", "รวม VAT แล้ว", "VAT", "ก่อนส่วนลด", "ไม่รวมภาษี" ในป้าย;
     (b) adjustment ของ "โค้ดที่ลูกค้าใส่เอง" = `code` ตรงกับ promotion ใน `promotions` ที่ `is_automatic === false` **และ** code ไม่ขึ้นต้น `GB-` (prefix ของ group buy — ค่าคงที่ในไฟล์ helper พร้อม comment อ้าง
         `apps/backend/src/lib/promotion-exclusivity.ts`); ลำดับตรวจ: ขึ้นต้น `GB-` → อัตโนมัติเสมอ (แม้ไม่พบใน `promotions`) ก่อน แล้ว code ที่ไม่พบใน `promotions` (เช่น promotion ถูกลบ) นับเป็นโค้ด (แสดงในบรรทัดส่วนลด — ไม่ซ่อนเงิน); นอกนั้น = "ส่วนลดอัตโนมัติ" (flash, group buy);
     (c) คำนวณทีละรายการ (line item และ shipping method) ในฐานของรายการนั้น (`is_tax_inclusive` ของรายการ; `r` = Σ `tax_lines.rate` / 100) — สูตรเดียวกับ `calculateAdjustmentTotal` ของ Medusa:
         adjustment บนฐานรายการ = `item.is_tax_inclusive ? s × (1 + r) : s` โดย `s = adj.is_tax_inclusive ? amount ÷ (1 + r) : amount` (adjustment ของค่าส่งใน cart ไม่มี `is_tax_inclusive` → false);
         ยอดของรายการ = `unit_price × quantity` (ค่าส่ง: `amount`) − Σ adjustment อัตโนมัติบนฐานรายการ;
         "รวมค่าสินค้า" = Σ ยอดของ line · "ค่าจัดส่ง" = Σ ยอดของ shipping method · "ส่วนลด" = Σ adjustment โค้ดบนฐานรายการ (line + shipping) ·
         "ภาษีมูลค่าเพิ่ม" = Σ `tax_total` ของรายการที่ `is_tax_inclusive === false` (ร้านตั้ง THB/region รวม VAT → ตอนนี้ไม่แสดง) · "ยอดรวมทั้งสิ้น" = `total` ของ Medusa (ไม่คำนวณเอง);
     (d) เอกลักษณ์: รวมค่าสินค้า + ค่าจัดส่ง − ส่วนลด + ภาษี = `total` (±0.01, `credit_line_total` = 0) — ถ้าข้อมูลจริงไม่เป็นไปตามนี้ให้หยุดและรายงาน planner (ห้ามปรับสูตรให้ผ่าน);
     (e) helper pure ไฟล์เดียว `src/lib/util/price-breakdown.ts` (+ `.test.ts`) ใช้ทั้ง `CartTotals` และแถว (กฎข้อ 159) — storefront ไม่มี `MathBN`: คำนวณด้วย `Number` เพื่อ**แสดงผลเท่านั้น**
         ปัด 2 ตำแหน่งครั้งเดียวตอนแสดง ไม่ส่งตัวเลขกลับ backend (แบบ helper ของ CORE-67); กฎ "ห้ามคำนวณยอดเอง" ของข้อ 81/115/120 ยกเว้นเฉพาะการแยกอัตโนมัติ/โค้ด/ภาษีข้างบน;
     (f) `retrieveCart` เพิ่ม `+items.tax_total,+shipping_methods.total,+shipping_methods.tax_total` (และ field ในตาราง "What Medusa already gives us" ที่ payload ไม่มี); `retrieveOrder` เพิ่ม `+promotions.code,+promotions.is_automatic`
         (+ field ของ shipping method ถ้าไม่มา) — builder ยืนยันใน e2e จาก API จริง ไม่ hardcode
159. (รอบ 52: line ที่ได้ราคาแฟลชเซลบางชิ้น → สองบรรทัดย่อยตาม spec 03 กฎข้อ 39 — Σ ยังเท่ากับข้อ (c)) (SFUI-24c — B2 แถวสินค้า; owner 2026-11-29; **แทนกฎข้อ 123, 124, 125b–d และราคารวมของแถวในกฎข้อ 81a/105a**) แถวสินค้าใน `/cart`, preview ของ checkout, dropdown ตะกร้า, order-completed และ account order details:
     (a) **ไม่มียอดรวมต่อแถว** — ไม่ render `product-price`/`product-original-price` ในแถว (ลบ `common/components/line-item-price` เมื่อไม่มีผู้ใช้; `product-price` ของ PDP/การ์ดสินค้าเป็นคนละ component ไม่เปลี่ยน);
         แสดงราคาต่อชิ้น `product-unit-price` = ยอดของ line (กฎข้อ 158c) ÷ `quantity` และจำนวน `product-quantity` ในรูป "฿<ราคาต่อชิ้น> × <จำนวน>" ทุก qty (เลิกซ่อนเมื่อ qty 1);
         `/cart` (`type="full"`) จำนวนคือ select เดิม (`product-select-button`) — ไม่มีข้อความ "× n" ซ้ำ; ลบคอลัมน์ "รวม" ของตาราง; < small (กฎข้อ 105) ราคาต่อชิ้นอยู่ตำแหน่งเดิมของราคารวม;
     (b) ราคาขีดฆ่า `product-unit-original-price` เมื่อ**ลดโดยไม่ต้องใส่โค้ด**: อ้างอิง = `compare_at_unit_price` ถ้า > `unit_price` + 0.005 (price list แบบ sale) ไม่งั้น `unit_price`;
         แสดงเมื่ออ้างอิง − ราคาต่อชิ้น > 0.005 (ส่วนลดอัตโนมัติ flash/group buy และ/หรือ sale) — ราคาขีดฆ่าตัวเดียวต่อแถว; ส่วนลดจากโค้ดที่ลูกค้าใส่**ไม่**ลดราคาในแถว (อยู่ในบรรทัด "ส่วนลด" ของกฎข้อ 158);
     (c) Σ (ราคาต่อชิ้น × จำนวน) ทุกแถว = "รวมค่าสินค้า" ของ `CartTotals` หน้าเดียวกัน (ค่าดิบ ±0.01; ค่าที่แสดงหลังปัดดู Q-R51-3);
     (d) dropdown ตะกร้า (`nav-cart-dropdown`): แถวตามข้อ (a)(b) และบรรทัดยอด (`cart-subtotal-label`/`cart-subtotal`) = "รวมค่าสินค้า" จาก helper เดียวกัน (แทน `item_total` + "ยอดรวมสินค้า (รวม VAT)" ของกฎข้อ 81a;
         ไม่แสดงแถวอื่นของ `CartTotals` — default ของ Q-R51-1);
     (e) testid ที่คงไว้: `product-row`, `product-title`, `product-variant`, `product-quantity`, `product-unit-price`, `product-unit-original-price`, `cart-item*` (ยกเว้น `cart-item-quantity`), `product-select-button`;
         dropdown ตะกร้า**ไม่มี**บรรทัด "จำนวน: n" (`cart-item-quantity` — ลบ) จำนวนอยู่ใน "฿x × n" ของแถวที่เดียว (owner 2026-11-29); `/cart` คงไม่มี "× n" ตามข้อ (a) (owner 2026-11-29)
160. (SFUI-24c — ผลตามมาของกฎข้อ 158b) รายการ "โค้ดส่วนลดที่ใช้" (`checkout/components/discount-code` — ทั้ง `/cart` และ checkout) แสดงเฉพาะ promotion ที่เป็นโค้ดของลูกค้า (กฎข้อ 158b) — ไม่แสดง
     promotion อัตโนมัติ (เช่น `FLASH-SWEATER`); ชุดโค้ดที่ส่งให้ action (กฎข้อ 98b เดิม) ไม่รวมโค้ดอัตโนมัติ; ไม่มีโค้ดของลูกค้า → ไม่มีหัวข้อรายการ

### Acceptance criteria (รอบ 51)
- ☑ AC-198 (PAY-26 #640, กฎข้อ 157) integration ใหม่ `integration-tests/http/pay-26-shared-stripe-customer.spec.ts` (แบบ `payment-collection-reset.spec.ts`: `_makeRequest` ยิงจริง → throw) —
  mock `Stripe.resources.Customers.prototype.create` **บังคับกติกา idempotency ของ Stripe**: key เดิม + params เดิม → คืน customer เดิม; key เดิม + params ต่าง → throw error แบบ Stripe (`StripeIdempotencyError`);
  (a) Given ลูกค้าไม่มีที่อยู่ สร้าง payment session `pp_stripe_stripe` (200) When เพิ่มที่อยู่ (`POST /store/customers/me/addresses`) แล้วสร้าง session `pp_stripe-promptpay_stripe` ของ cart เดียวกัน Then 200
      (**ล้มบน develop** — 500), `Customers.create` ถูกเรียก 1 ครั้ง, account holder 2 แถวของลูกค้า `external_id` เท่ากัน และ `PaymentIntents.create` ของ session พร้อมเพย์ได้ `customer` = id นั้น;
  (b) ทิศกลับ (พร้อมเพย์ก่อน → เพิ่มที่อยู่ → บัตร) ผลเดียวกัน; (c) ลูกค้าใหม่ที่ยังไม่มี holder: `idempotencyKey` ของ `Customers.create` = `` `${customer.id}:stripe` `` หรือ `` `${customer.id}:stripe-promptpay` `` ตาม provider;
  (d) provider id ของ session = `pp_stripe_stripe`/`pp_stripe-promptpay_stripe` และ webhook test เดิม (`/hooks/payment/stripe_stripe`) ผ่านโดยไม่แก้; unit ของ pure function เลือก holder (holder ของอีก provider ไม่มี `data.id` → ไม่ reuse)
- ☑ AC-199 (PAY-26 #640, กฎข้อ 157) e2e Stripe test จริง ใหม่ `apps/storefront/e2e/pay-26-shared-stripe-customer.spec.ts` (`evidenceTarget` PAY-26): ลูกค้าใหม่ที่ไม่มีที่อยู่ → checkout เลือกบัตร (session ถูกสร้าง) →
  เพิ่มที่อยู่ในบัญชี → กลับ checkout เลือกพร้อมเพย์ Then QR แสดง (helper ของ `core-19f`); Stripe API (`customers.list({ email })`) มี customer **1** ตัว; e2e บัตร/3DS/พร้อมเพย์เดิม (`core-19f*`, `sfui-3d-payment`, spec ใน CI `storefront-e2e`) ผ่าน
- AC-200 (SFUI-24a, กฎข้อ 158b–e) ☑ #642 — unit Vitest `src/lib/util/price-breakdown.test.ts` — **ล้มบน develop** (ไม่มีไฟล์); fixture คำนวณตามสูตร Medusa ในกฎข้อ 158c (ระบุที่มาใน comment) และทุกเคส assert เอกลักษณ์ 158d (±0.01):
  (1) รวม VAT ล้วน + flash 30%: เสื้อสเวตเตอร์ `unit_price` 990 qty 1 adjustment อัตโนมัติ 297 (inclusive) + ค่าส่ง 10 → รวมค่าสินค้า 693, ค่าจัดส่ง 10, ส่วนลด 0, ภาษี 0, total 703;
  (2) มีโค้ด: เสื้อยืด 590 × 2 + โค้ด `SAVE50` (fixed 50, inclusive) + ค่าส่ง 10 → รวมค่าสินค้า 1,180, ส่วนลด 50, total 1,140, `codes` = ["SAVE50"];
  (3) ไม่รวม VAT ล้วน: 100 × 1 rate 7 → ภาษี 7, total 107; (4) ปน (ตัวอย่าง owner): A 107 รวม VAT, B 100 ไม่รวม VAT, ค่าส่ง 10 รวม VAT → 207 / 10 / ภาษี 7 / 224;
  (5) ปน + โค้ดลดทั้ง order (adjustment ทั้งแบบ inclusive และไม่ inclusive บนรายการรวม/ไม่รวม VAT); (6) adjustment อัตโนมัติ + โค้ดบน line เดียวกัน (fixture — ในร้านจริง flash exclusive ไม่ซ้อนโค้ด ADR-009);
  (7) ส่วนลดค่าส่ง 100% จากโค้ด (`shipping_methods.adjustments`) และจากอัตโนมัติ; (8) qty 3 ส่วนลด across ที่ต่อชิ้นไม่ลงตัว (เช่น 100 ÷ 3) — ค่าดิบตามข้อ (d); (9) `GB-ABC` (`is_automatic: false`) → อัตโนมัติ และ `GB-XYZ` ที่ไม่พบใน `promotions` → อัตโนมัติเช่นกัน;
  (10) code ที่ไม่มีใน `promotions` → โค้ด; (11) rate ต่างกันสองค่า → ป้ายไม่มี %; (12) digital-only ไม่มี shipping method → ค่าจัดส่ง 0 และ `CartTotals` ไม่มี `cart-shipping` (แทน test เดิมของ `ev-7d-digital-only-totals.test.ts`)
- AC-201 (SFUI-24a, กฎข้อ 158a, 158f) ☑ #642 — unit render (`renderToStaticMarkup` — แทน `src/core-57-cart-totals.test.ts`): ป้ายทุกแถวมีอักษรไทย และไม่มี `/VAT|ก่อนส่วนลด|ไม่รวมภาษี/`; fixture (1) ไม่มี `cart-taxes` และไม่มี `cart-discount`;
  fixture (2) `cart-discount-label` มี "SAVE50"; fixture (4) มี `cart-taxes` `data-value="7"` และ `cart-taxes-label` มี "7%"; static: ไม่มีไฟล์ `order/components/order-summary`, `order-details-template.tsx` import `CartTotals`;
  e2e ใหม่ `e2e/sfui-24a-cart-totals.spec.ts` (1280×800 + 375×812, ลูกค้า login; หาด้วย `getByTestId("cart-totals").getByTestId(...)`):
  Given cart ที่มี (i) สินค้า flash qty 1 (ii) สินค้า price list sale qty 2 + โค้ดของ test (`is_automatic: false`, fixed — แบบ `core-64`) แยกเป็นสองเคส (flash ถูกตัดเมื่อมีโค้ด — ADR-009) When เปิด `/th/cart`, ขั้น review ของ checkout,
  order-completed หลัง `placeOrder` และ `/th/account/orders/details/<id>` Then ทุกหน้า: `cart-subtotal + cart-shipping − cart-discount + cart-taxes(0 ถ้าไม่มี) = cart-total` (±0.01) และ `cart-total` = `total` ของ API;
  `cart-taxes` count 0 (ร้านรวม VAT — assert `is_tax_inclusive` ของ line/method จาก API ก่อน); เคสโค้ด `cart-discount` = Σ adjustment ของโค้ดจาก API; หน้า order details **ล้มบน develop** (ไม่มี `cart-totals`);
  ที่ 375 `scrollWidth ≤ 375`; cleanup promotion/price list/order ใน `finally` ด้วยการตรวจ `ok()` (กฎข้อ 119); e2e เดิมที่แก้ตามกฎใหม่: `core-57-cart-totals`, `core-60-cart-subtotal-label`, `core-64-promotion-fixed-vat`, `ev-7d-digital-only-totals`, `thai-ui-cart-order`, `sfui-9d-font`, `sfui-18-thai-address`, `flash-sale-storefront` (ส่วน totals)
- AC-202 (SFUI-24c, กฎข้อ 159) ☑ #643 — unit render ของแถว (`cart/components/item` full + preview, `order/components/item`, dropdown — render ของจริง) + e2e ใหม่ `e2e/sfui-24c-line-rows.spec.ts` (1280 + 375):
  (a) ทุกแถวของทุกหน้าในกฎข้อ 159: `product-price`/`product-original-price` count 0, `product-unit-price` 1; preview/dropdown/order มี `product-quantity` = `quantity` ของ API;
  (b) flash qty 1: `product-unit-original-price` = 990 (ค่าจาก API `unit_price`), `product-unit-price` = 693; sale qty 2: ขีดฆ่า = `compare_at_unit_price`, ราคาต่อชิ้น = sale; สินค้าที่มีแต่โค้ด: ไม่มี `product-unit-original-price`;
  (c) Σ (`product-unit-price` `data-value` × จำนวน) ของแถวในหน้า = `cart-subtotal` `data-value` ของหน้าเดียวกัน (±0.01) ทุกหน้ารวม dropdown; (d) qty 1 แสดงราคาต่อชิ้น (แทน AC-164/165 ที่คาด count 0);
  (e) order ของ group buy (draft แปลงแล้วผ่าน helper ของ spec 04) ใน account order details: แถวมีราคาขีดฆ่า และ `cart-discount` count 0 (GB = อัตโนมัติ);
  e2e เดิมที่แก้: `core-26-cart-dropdown-total`, `core-42-cart-voucher-layout`, `core-44-cart-summary-qty`, `core-47-cart-375-long-title`, `core-65-order-item-unit-price`, `core-66-checkout-preview-unit-price`,
  `core-67-sale-price-strikethrough`, `flash-sale-fs16`, `flash-sale-storefront`, `sfui-9a-font`, `sfui-9b-font`, `e2e/support/sfui-baseline.json` (+ `src/core-26-cart-dropdown.test.ts`, `line-item-compare-at.test.ts` หรือลบพร้อม helper ถ้าไม่มีผู้ใช้)
- AC-203 (SFUI-24c, กฎข้อ 160) ☑ #643 — unit render `DiscountCode`: promotions = [`FLASH-SWEATER` อัตโนมัติ, `SAVE50` โค้ด] → รายการมี 1 แถว (`SAVE50`) (**ล้มบน develop** — 2); มีแต่อัตโนมัติ → ไม่มีหัวข้อรายการ;
  e2e: cart ที่มีสินค้า flash ไม่มีโค้ด เปิด `/th/cart` และ checkout → ไม่มีแถวของ promotion อัตโนมัติในรายการโค้ด (หาภายใน testid ของ `discount-code`)

### Non-functional (รอบ 51)
- PAY-26: ไม่มี request Stripe เพิ่ม (reuse = 0 request); สร้างสองวิธีพร้อมกันครั้งแรก → อาจได้ 2 customer แต่ไม่ error (key ต่าง provider) — ยอมรับ (ADR-035)
- SFUI-24a/24c: แสดงผลล้วน ไม่มี request เพิ่ม (field เพิ่มใน request เดิม)

### Test plan (รอบ 51)
| ระดับ | AC |
|---|---|
| unit (jest backend) + integration http | AC-198 |
| e2e Stripe test จริง (CI `storefront-e2e`; ในเครื่องเมื่อมี key ตาม CLAUDE.md) + qa | AC-199 |
| unit Vitest (helper + render ของจริง) | AC-200, AC-201 (unit/static), AC-202 (unit), AC-203 (unit) |
| e2e storefront (prod build) + qa | AC-201, AC-202, AC-203 |

TDD: integration AC-198 (a) ล้มบน develop ก่อน; unit AC-200 ล้มเพราะไม่มี helper; e2e AC-201 หน้า order details ล้ม; AC-203 unit ล้ม (2 แถว) ·
builder รัน e2e **ทุก** spec ที่อ้าง testid ที่แตะ (รายการใน AC-201/202) ก่อน push · qa บน prod build: ทุกหน้าสรุปยอดด้วย cart flash และ cart sale + โค้ด + qty > 1 (ดู Q-R51-2) ตรวจ: ผลรวมแถว = รวมค่าสินค้า,
ตัวเลขบวกลงตัว, ไม่มีบรรทัดภาษี, ขีดฆ่าในแถวเฉพาะลดอัตโนมัติ/sale, บรรทัดส่วนลดเฉพาะโค้ด; PAY-26: บัตร → เพิ่มที่อยู่ → พร้อมเพย์ได้ QR และ Stripe มี customer เดียว · evidence `docs/evidence/r51/<TASK>/`

### Tasks (รอบ 51)
| ID | Task | ไฟล์ที่แตะ (เจ้าของ) | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| PAY-26 | ☑ #640 — (B1, ADR-035) provider subclass บัตร + พร้อมเพย์ reuse Stripe customer, key ต่อ provider (กฎข้อ 157) | `apps/backend/src/modules/stripe-shared-customer/*` (ใหม่ + unit), `apps/backend/medusa-config.ts` (provider Stripe), `apps/backend/package.json` + `pnpm-lock.yaml`, `integration-tests/http/pay-26-shared-stripe-customer.spec.ts` (ใหม่), `apps/storefront/e2e/pay-26-shared-stripe-customer.spec.ts` (ใหม่) | ~40 LOC + ~250 LOC test | AC-198, AC-199 | PR เอกสารรอบ 51 | ✓ (flow จ่ายเงิน) | — (backend ล้วน + e2e ใหม่) |
| SFUI-24a | ☑ #642 — (B2) helper `price-breakdown` + `CartTotals` ป้ายใหม่ทุกหน้า + order details ใช้ `CartTotals` (ลบ `order-summary`) + fields (กฎข้อ 158) | `src/lib/util/price-breakdown.ts` (ใหม่ + test), `modules/common/components/cart-totals`, `modules/order/templates/order-details-template.tsx`, `modules/order/components/order-summary` (ลบ), `lib/data/{cart,orders}.ts` (fields), test/e2e ใน AC-200/201 | ~120 LOC + ~300 LOC test | AC-200, AC-201 | PR เอกสารรอบ 51 | ✓ | `cart-totals`, `cart.ts`/`orders.ts` (24a เท่านั้น) |
| SFUI-24c | ☑ #643 — (B2) แถวสินค้า: ราคาต่อชิ้น × จำนวน, ขีดฆ่าเฉพาะลดอัตโนมัติ/sale, ลบคอลัมน์รวม, dropdown ยอด = รวมค่าสินค้า, "โค้ดส่วนลดที่ใช้" เฉพาะโค้ดลูกค้า (กฎข้อ 159–160) | `modules/cart/components/item`, `modules/cart/templates/items.tsx` (หัวตาราง), `modules/order/components/item`, `modules/layout/components/cart-dropdown`, `modules/common/components/line-item-unit-price`, `line-item-price` (ลบ), `lib/util/line-item-compare-at.ts` (ลบถ้าไม่มีผู้ใช้), `checkout/components/discount-code`, test/e2e ใน AC-202/203 | ~80 LOC + ~250 LOC test | AC-202, AC-203 | **SFUI-24a** (helper + `cart-subtotal` ใหม่) | ✓ | e2e/`sfui-baseline.json` ที่ 24a แตะ → 24c sync หลัง 24a |
| SFUI-24b | ☑ #641 — (spec 09 B3 + B4) กล่องทักทายที่อยู่ไม่เยื้อง + ตัวกรองไม่มี "Default option" (spec 09 กฎ 86–87) | ดู spec 09 Tasks รอบ 51 | ~30 LOC + ~80 LOC test | spec 09 AC-76, AC-77 | PR เอกสารรอบ 51 | ✓ | — |
| R51-close | ปิดรอบ: ติ๊ก AC/task, ROADMAP + ย้ายตารางรอบ 44–51 ไป `history.md`, อัปเดต body #603 (session หลัก) | `docs/spec/{01,03,05,06,08,09}`, `docs/ROADMAP.md`, `docs/roadmap/history.md` | เอกสาร | — | ทุก task ข้างบน | — | — |

ลำดับ: PAY-26 ∥ SFUI-24a ∥ SFUI-24b → SFUI-24c (หลัง 24a) → R51-close · stack ได้แบบรอบ 44–50 (24c แตกจาก branch ของ 24a) หรือทีละ PR · merge: PAY-26 → 24a → 24c → 24b (ตัวหลัง sync `origin/develop`) ·
ทุก task มี UI/flow ลูกค้า → ผ่าน qa ก่อน merge (มี `REPORT.md`) · ไม่มี dependency ใหม่ยกเว้น `@medusajs/payment-stripe` 2.22.1 ของ PAY-26 (ADR-035)

### Open questions (รอบ 51)
- **Q-R51-1** ✅ owner ตอบ (ก) 2026-11-29 — (ไม่ block 24a; 24c ใช้ default) dropdown ตะกร้าแสดงอะไรในส่วนยอด — (ก) **[แนะนำ — default]** บรรทัด "รวมค่าสินค้า" บรรทัดเดียวจาก helper เดียวกับ `CartTotals` (dropdown ยังไม่มีค่าส่ง/โค้ด — ลูกค้าเห็นตัวเลขเดียวกับแถวแรกของสรุปในหน้าตะกร้า);
  (ข) ฝัง `CartTotals` ทั้งชุดใน dropdown — ซ้ำกับหน้าตะกร้า และ dropdown สูงขึ้น ~4 แถว
- **Q-R51-2** ✅ owner ตอบ (ก) 2026-11-29 — (ข้อมูลขัดกับตัวอย่าง — ไม่ block) ตัวอย่าง "+ เสื้อยืด S ฿590 × 2 + โค้ด SAVE50" ของแผนรวม flash ฿693 กับโค้ดใน cart เดียว แต่ flash เป็น promotion อัตโนมัติแบบ exclusive (ADR-009 "code ชนะ flash", spec 03 FS-5):
  ใส่โค้ดแล้วเสื้อสเวตเตอร์กลับเป็น ฿990 → ตะกร้าจริงได้ รวมค่าสินค้า ฿2,170 / ส่วนลด −฿50 / ยอดรวม ฿2,130 (ไม่ใช่ ฿1,833) — (ก) **[แนะนำ]** คง ADR-009; qa/e2e ใช้ "price list แบบ sale + โค้ด + qty > 1" แทน "flash + โค้ด" (AC-201/202)
  และ unit ครอบเคสซ้อนด้วย fixture (AC-200 (6)); (ข) ให้ flash ซ้อนโค้ดได้ — เปลี่ยน ADR-009/spec 03 (นอกขอบเขตรอบนี้)
- **Q-R51-3** ✅ owner ตอบ (ก) 2026-11-29 — (ไม่ block) ราคาต่อชิ้นหลังส่วนลดอัตโนมัติที่หารไม่ลงตัว (ส่วนลดแบบ `across` เช่น ฿100 ลดบน 3 ชิ้น → ฿33.333…/ชิ้น) แสดงปัดเป็น ฿33.33 × 3 = ฿99.99 แต่ "รวมค่าสินค้า" = ฿100.00 —
  (ก) **[แนะนำ — default]** ยอมรับต่างได้ไม่เกิน 0.005 × จำนวน เฉพาะกรณีนี้ (ค่าดิบบวกลงตัวตามกฎ 158d; ราคา THB ของร้านเป็นจำนวนเต็มและ flash ใช้ % ต่อชิ้น จึงเกิดยาก);
  (ข) แถวที่หารไม่ลงตัวแสดงยอดของแถวเพิ่มในวงเล็บ — กลับไปมียอดรวมต่อแถวบางกรณี (ขัดข้อ 3 ของคำตัดสิน); (ค) ปัดราคาต่อชิ้นก่อนแล้วรวม — สรุปบวกไม่ได้ `total` ของ Medusa ±สตางค์
- คำตัดสินที่ planner ใช้ (ไม่ใช่คำถาม — แก้ได้ถ้า owner ไม่เห็นด้วย): group buy (`GB-*`) นับเป็นส่วนลดอัตโนมัติ (ขีดฆ่าในแถว ไม่อยู่ในบรรทัดส่วนลด); code ที่ไม่พบ promotion นับเป็นโค้ด;
  `/cart` ไม่มีข้อความ "× n" ซ้ำกับ select จำนวน; หลายโค้ดรวมบรรทัดเดียว "ส่วนลด (โค้ด A, B)"

## Follow-up รอบ 51 ชุด B (2026-11-29 — qa exploratory ก่อน v0.4.0; owner สั่งแก้ทุกข้อก่อน release)
Status: done (ปิดรอบ 51 2026-11-30 — SFUI-24d #648) · accepted (owner 2026-11-29) · ต่อจากกฎข้อ 160, AC-203 · ข้อค้นพบอื่นของชุด B: spec 03 (FS-27/28), 05 (AF-28), 06 (PAY-27, PAY-28 — ADR-036), 08 (ADM-51), 09 (SFUI-25a/b) — ตารางรวมอยู่ใน ROADMAP รอบ 51
Goal (owner's words): (#6) หัวข้อ "โค้ดส่วนลดที่ใช้:" ใหญ่เกิน; (#8) หน้าจ่าย order ซื้อกลุ่มแสดงแค่สินค้า × จำนวน และยอดชำระ ไม่มีส่วนลดกลุ่ม/ค่าส่ง
Out of scope: ข้อความของหัวข้อ (คง "โค้ดส่วนลดที่ใช้:"), ขั้นตอนจ่ายเงินของหน้า order-pay (PAY-3b/6c คงเดิม), หน้ารายการกลุ่มในบัญชี (`account-group-orders`)

### What Medusa already gives us (รอบ 51 ชุด B)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| totals/adjustment ของ draft order ซื้อกลุ่ม | `query.graph` entity `order` คำนวณ `total`/`tax_total`/`item_total` และคืน `items.adjustments`, `items.tax_lines`, `shipping_methods.*` (GB-8 route ใช้ `query.graph` อยู่แล้ว — `api/store/customers/me/group-buy/orders/[order_id]/route.ts`) | **ขยาย** — เพิ่ม field ใน `FIELDS` ของ route เดิม (กฎข้อ 162c) ไม่มี route ใหม่ |
| สรุปยอด/แถวสินค้า | `CartTotals` + helper `price-breakdown` + แถวตามกฎข้อ 159 (SFUI-24a/24c) | ใช้ตามเดิม (ผู้ใช้เพิ่มอีกหนึ่งหน้า) |
| หัวข้อย่อย | utility มาตรฐานของ Tailwind (spec 09 กฎ 22) | ใช้ตามเดิม |

### Data model / Workflows / API routes
none (GB-8 route เพิ่ม field ของ `query.graph` เดิม — response เพิ่ม key ตามกฎข้อ 162c; auth `authenticate("customer")` เดิม)

### Business rules (รอบ 51 ชุด B)
161. (SFUI-24d — #6) `checkout/components/discount-code` หัวข้อรายการโค้ด (`h2` ~`:188`, ข้อความเดิม "โค้ดส่วนลดที่ใช้:"): `font-semibold text-2xl mb-2` → `text-sm leading-6 font-semibold mb-2` (14px/24px/600) + `data-testid="discount-codes-heading"`;
     แสดงตามเงื่อนไขของกฎข้อ 160 (ไม่มีโค้ดของลูกค้า → ไม่มีหัวข้อ)
162. (SFUI-24d — #8; **ถอด "หน้า group buy/pay" ออกจาก Out of scope ของรอบ 51**) หน้าชำระเงินของ order ซื้อกลุ่ม (`order/components/order-pay/index.tsx` — `/account/orders/[id]/pay`):
     (a) รายการ `title × quantity` → แถวตามกฎข้อ 159 (a)(b) (`product-row`, `product-title`, `product-unit-price`, `product-unit-original-price` เมื่อมีส่วนลดกลุ่ม, `product-quantity`) ด้วย component/helper เดิมของ 24c (ไม่เขียน formatter ใหม่);
     (b) `order-pay-total` เดี่ยว → `CartTotals` (กฎข้อ 158) ของ order จาก GB-8: ส่วนลดกลุ่ม (`GB-*` = อัตโนมัติ กฎข้อ 158b) อยู่ที่ราคาขีดฆ่าในแถว ไม่อยู่บรรทัด "ส่วนลด"; มี "ค่าจัดส่ง" ของ shipping method ของ draft order;
         ลบ testid `order-pay-total` — e2e ที่อ้าง (builder grep `order-pay-total`) อ่าน `cart-total` แทน;
     (c) GB-8 route เพิ่ม field ที่ helper ต้องใช้ (ตาราง "What Medusa already gives us (รอบ 51)"): `items.{unit_price,compare_at_unit_price,is_tax_inclusive,tax_total}`, `items.tax_lines.rate`,
         `items.adjustments.{code,promotion_id,amount,is_tax_inclusive}`, `shipping_methods.{name,amount,is_tax_inclusive,total,tax_total}`, `shipping_methods.tax_lines.rate`, `shipping_methods.adjustments.{code,amount}`, `promotions.{code,is_automatic}`
         แล้ว map ลง response แบบ field เดิม (ไม่ส่ง object ของ Query ทั้งก้อน — ไม่มี PII/field อื่นเพิ่ม); type `GroupBuyOrder` (`lib/util/order-pay.ts`) ตาม;
     (d) เอกลักษณ์กฎข้อ 158d ต้องจริงบน draft order — ไม่จริง (เช่น Query ไม่คำนวณ totals ของ draft) → หยุดรายงาน planner (ห้ามปรับสูตร)

### Acceptance criteria (รอบ 51 ชุด B)
- AC-204 (SFUI-24d, กฎข้อ 161) ☑ #648 — unit render `DiscountCode` ที่มีโค้ด `SAVE50`: `discount-codes-heading` ไม่มี class `text-2xl`; e2e `/th/cart` (1280 + 375) ที่ใส่โค้ดของ test:
  `getComputedStyle` ของ `discount-codes-heading` font-size `14px`, font-weight `600` (**ล้มบน develop** — ไม่มี testid / 24px); `sfui-baseline.json` และ e2e ที่อ้าง `discount-row` ผ่าน
- AC-205 (SFUI-24d, กฎข้อ 162) ☑ #648 — integration ของ GB-8 (ไฟล์เดิมที่ทดสอบ `group-buy/orders/:order_id` — builder grep) — **ล้มบน develop**: response ของ order ที่แปลงแล้วมี field ของกฎข้อ 162c ครบ และ key ของ `order` เท่าชุดที่กำหนด (ไม่มี key อื่น);
  e2e (helper ของ spec 04 สร้างกลุ่มสำเร็จ → `/th/account/orders/<id>/pay`, 1280 + 375): `cart-totals` มี และ `cart-subtotal + cart-shipping − cart-discount + cart-taxes(0 ถ้าไม่มี) = cart-total` = `order.total` ของ GB-8 (±0.01);
  `cart-discount` count 0; ทุก `product-row` มี `product-unit-original-price` > `product-unit-price` และ Σ (ราคาต่อชิ้น × จำนวน) = `cart-subtotal` (±0.01); `order-pay-total` count 0; ที่ 375 `scrollWidth ≤ 375`
  (**ล้มบน develop** — ไม่มี `cart-totals`); e2e จ่ายเงินเดิมของหน้านี้ผ่าน

### Non-functional (รอบ 51 ชุด B)
ไม่มี request เพิ่ม (field เพิ่มใน request เดิมของ GB-8)

### Test plan (รอบ 51 ชุด B)
| ระดับ | AC |
|---|---|
| unit Vitest (render ของจริง) | AC-204 |
| integration http (GB-8) | AC-205 |
| e2e storefront (prod build) + qa | AC-204, AC-205 |

qa: `/th/cart` + checkout ที่มีโค้ด (หัวข้อเล็กลง) และหน้าจ่ายของกลุ่มที่สำเร็จ (ขีดฆ่าในแถว, ค่าส่ง, ยอดบวกลงตัว) · evidence `docs/evidence/r51/SFUI-24d/`

### Tasks (รอบ 51 ชุด B)
| ID | Task | ไฟล์ที่แตะ (เจ้าของ) | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| SFUI-24d | ☑ #648 — (#6 + #8) หัวข้อโค้ดส่วนลด 14px + หน้าจ่าย order ซื้อกลุ่มใช้แถวกฎข้อ 159 + `CartTotals` + field ของ GB-8 (กฎข้อ 161–162) | `modules/checkout/components/discount-code/index.tsx` (หัวข้อ), `modules/order/components/order-pay/index.tsx`, `lib/util/order-pay.ts` (type), `apps/backend/src/api/store/customers/me/group-buy/orders/[order_id]/route.ts` + integration, unit/e2e ใน AC-204/205 | ~70 LOC + ~220 LOC test | AC-204, AC-205 | **SFUI-24c** (#643 — แก้ `discount-code` + แถว; ต่อจาก SFUI-24a) | ✓ | `discount-code` 24c → 24d; `sfui-baseline.json` (ตัวหลัง sync) |

R51-close ครอบชุด B ด้วย (ติ๊ก AC ของ spec 01/03/05/06/08/09) · ไม่มี dependency ใหม่ในชุด B

### Open questions (รอบ 51 ชุด B)
none — คำถามของชุด B ตอบครบแล้ว 2026-11-29: spec 03 Q-R51-4 = (ก), Q-R51-5 = (ก); spec 06 Q-R51-6 = (ค); spec 09 Q-R51-7 = (ก) default (owner ไม่ค้าน)

## Follow-up รอบ 51 CI (2026-11-29 — flaky `core-14g` AC-120; ADR-037)
Status: accepted (owner 2026-11-29: หาสาเหตุและแก้ ไม่พึ่ง retry) · ต่อจากกฎข้อ 162, AC-205 · งาน CI (shard/retry/trace) อยู่ใน spec 07 "Follow-up รอบ 51 (CI)" · ไม่บล็อก v0.4.0/R51-close
Goal (owner's words): flaky ที่รู้แล้ว `e2e/core-14g-action-stale-jwt.spec.ts:102` (AC-120) — "ใส่เป็น task แยกให้หาสาเหตุ/แก้ (ไม่ใช่แค่พึ่ง retry)"
Out of scope: เปลี่ยนกติกา AC-43 (GET ที่ไม่มี JWT ล้าง cookie cart) หรือกฎข้อ 84 (เว้น server action) โดยไม่ผ่าน owner; flaky ตัวอื่น

### What Medusa already gives us (รอบ 51 CI)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| cart/auth ของ server action | `lib/data/cart.ts` ของ Medusa Next.js Starter + middleware ของเรา (`lib/util/stale-cart-cookie.ts` — CORE-14/14g) | ไม่เปลี่ยน (เว้นกฎข้อ 163c ซึ่งต้องหยุดรายงานก่อน) |

### Data model / Workflows / API routes
none

### Business rules (รอบ 51 CI)
163. (CORE-101 — CI ของ #651 และ #660: `core-14g-action-stale-jwt.spec.ts:102` AC-120 ล้มที่ "browser ยังมี cookie cart ตัวเดิม" (`:96–99`) Expected `cart_…` Received `undefined`
     = cookie ถูกลบ ไม่ใช่ค่าอื่น):
     (a) สอบสวนก่อนแก้: builder อ่าน log ของ job ที่ล้ม (`gh run view <run> --log-failed`) และ trace ใน artifact `e2e-evidence` ของ run นั้น (trace `"on"` ก่อน OPS-43;
         artifact หมดอายุ 14 วันหลัง run — อ่านก่อน) แล้วระบุ: ขั้น (1)–(4) ที่ล้ม และ request ที่ตอบ `Set-Cookie: _medusa_cart_id=` แบบ `Max-Age=0` ก่อน assertion
         (method, path, header `next-action`/`next-router-prefetch`/`rsc`, เวลาเทียบกับ response ของ action);
         สมมติฐาน (ยังไม่ยืนยัน): **H1** GET ที่ไม่ใช่ action (prefetch ของลิงก์ที่ render หลังข้อความ error หรือเมื่อ viewport เปลี่ยน) เกิดหลังลบ JWT → middleware ล้าง cookie ตาม AC-43
         (ถูกตาม spec — แบบ qa D-1 เดิมที่แก้ด้วย `networkidle` ก่อนลบ JWT `:130–132` แต่ไม่ครอบ request ที่เกิดหลัง action);
         **H2** app เรียก `router.refresh()`/RSC GET เองหลัง action คืน `unauthorized` → การใช้งานจริงก็เสีย cookie (action ถัดไปไม่มี cart id = ผิดเจตนากฎข้อ 84); **H3** อื่นตามหลักฐาน
     (b) H1 → แก้ที่ test: ระหว่างขั้น (1)–(4) กัน GET ที่เป็นการคาดเดา (header `next-router-prefetch`) ไม่ให้ถึง middleware (เช่น `page.route` abort เฉพาะ request ที่มี header นั้น
         แล้ว `unroute` ก่อนขั้น reload) หรือ assert cookie ทันทีหลัง response ของ action ก่อน request อื่น — คง assertion เดิมทุกตัว (cookie ใน request ของ action, response ไม่ล้าง cookie,
         ข้อความ, แถวสินค้า, cart ใน backend ไม่เปลี่ยน, reload แล้ว cookie ถูกล้าง) และ comment อ้างกฎข้อนี้; ไม่เพิ่ม `waitForTimeout`/timeout
     (c) H2 (หรือ H3 ที่เป็น product) → **หยุดและรายงาน planner/owner** (แก้ product แตะกฎข้อ 84/AC-43) ห้ามแก้ test ให้ผ่าน
     (d) ทำซ้ำไม่ได้และหลักฐานหมดอายุ → ไม่แก้ตามการเดา รายงานพร้อมผลที่รัน (แบบ spec 08 กฎ 32d)

### Acceptance criteria (รอบ 51 CI)
- ☑ AC-206 (CORE-101, กฎข้อ 163 — (d) ตรวจแล้วใน train #666 ที่รวม OPS-43: run 46335871067 summary `storefront-e2e` "ไม่มี test flaky" ล้มจริง 0) (a) PR และ `docs/evidence/core/CORE-101-tests.txt` มี run id ที่อ่าน, ขั้นที่ล้ม, request ที่ล้าง cookie พร้อม header และข้อสรุป H — ไม่มีข้อนี้ = ไม่ผ่าน;
  (b) diff ของ spec: จำนวน `expect(` ใน `expectSignInAgain` และขั้น reload ไม่ลด, ไม่มี `waitForTimeout`, ไม่เปลี่ยน timeout ใดๆ;
  (c) ในเครื่อง (prod build) `pnpm --filter storefront exec playwright test e2e/core-14g-action-stale-jwt.spec.ts --repeat-each=20` ผ่าน 20/20 — ถ้าทำให้ล้มได้ก่อนแก้ (เช่น `--repeat-each` ขณะเครื่องโหลดสูง) แนบผล red;
  (d) CI ของ PR เขียว; ส่วน "ไม่อยู่ในรายการ flaky ของ summary `storefront-e2e`" ให้ตรวจใน **PR ที่ merge หลังสุด**ระหว่าง CORE-101 กับ OPS-43
      (CORE-101 merge ทีหลัง → ตรวจใน CI ของ CORE-101 เอง; OPS-43 merge ทีหลัง → ตรวจใน CI ของ OPS-43 แล้วติ๊กข้อนี้) — ถ้าทั้งคู่ merge ก่อนมีหลักฐาน PR ปิดรอบตรวจและติ๊กแทน;
      CORE-101 merge ได้เมื่อ (a)–(c) และครึ่งแรกของ (d) ผ่าน

### Test plan (รอบ 51 CI)
| ระดับ | AC |
|---|---|
| วิเคราะห์ log/trace + e2e `--repeat-each=20` + CI | AC-206 |

แก้ test เท่านั้น → ไม่ต้องมี qa REPORT (ถ้าเข้ากฎข้อ 163c → task ใหม่ที่มี qa)

### Tasks (รอบ 51 CI)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| CORE-101 | ☑ #666 (train) — (CI) หาสาเหตุ/แก้ flaky `core-14g` AC-120 — cookie cart หายหลัง action (กฎข้อ 163) | `apps/storefront/e2e/core-14g-action-stale-jwt.spec.ts`, `docs/evidence/core/CORE-101-tests.txt` | ~20 LOC test | AC-206 | PR เอกสาร OPS-CI (ADR-037) | — (test เท่านั้น) | — |

ลำดับ: CORE-101 ∥ OPS-42 ∥ OPS-43 (spec 07) — อ่าน artifact ของ #651/#660 ก่อนหมดอายุ

### Open questions (รอบ 51 CI)
none

## Follow-up รอบ 54 (2026-12-01 — JWT ใช้ไม่ได้แล้ว storefront เงียบ; owner สั่ง)
Status: accepted (owner 2026-12-01) · ต่อจากกฎข้อ 163, AC-206 · **ขยาย** CORE-14 (กฎข้อ 25, AC-43) และ CORE-14g (กฎข้อ 84, AC-120) ซึ่งครอบเฉพาะตอน cookie `_medusa_jwt` **หาย** — ไม่เปลี่ยนกติกาเดิม
Goal (owner's words): บน server ทดสอบ (Medusa 2.23.1) หลัง backend restart cookie `_medusa_jwt` ได้ 401 จากทุก customer route (`GET /store/orders`, `/store/customers/me/*`, `POST /store/carts`)
แต่ `/th/account` ยังแสดงหน้าแบบล็อกอินอยู่ (ชื่อ/โปรไฟล์ — น่าจะจาก cache) และกด "เพิ่มลงตะกร้า" บน PDP แล้วเงียบ (ไม่มีสินค้า ไม่มีข้อความ log มีแค่ `⨯ Error: Unauthorized` จาก server action)
— logout แล้ว login ใหม่จึงหาย; production จะเจอเมื่อ JWT หมดอายุ / เปลี่ยน secret / session ถูกเพิกถอน "ห้ามเงียบ"
Out of scope: refresh token อัตโนมัติ; กฎข้อ 25/84 และ AC-43/AC-120 (JWT หาย); **server action** อื่นที่คืน `unauthorized` แล้วแสดง `SIGN_IN_AGAIN_MESSAGE` ในหน้า (แก้จำนวน/โค้ดส่วนลด/ลบสินค้าในตะกร้า, ขั้น checkout — กฎข้อ 68/72 ไม่เงียบแต่ไม่ล้าง cookie);
(แก้ถ้อยคำตาม qa #691 O1: การ**เปิดหน้า** `/cart`/`/checkout` เดิมเงียบ — ตะกร้าว่าง/404 — จึงอยู่ใน scope ที่กฎข้อ 164f)
nav ของหน้าสาธารณะที่อ่าน customer จาก cache ต่อ token (ไม่ใช่ flow ที่ต้องเป็นลูกค้า — หายเมื่อ flow ข้อ 164 ล้าง cookie); ไม่แตะ backend

### สาเหตุ (สอบสวนบน develop `2c8521b1`)
- CORE-14/14g ตัดสินจาก "มี/ไม่มี cookie `_medusa_jwt`" อย่างเดียว (`clearStaleCartCookie` ใน middleware, `getAuthHeaders`, เช็ก `"authorization" in headers` ใน action/route) — JWT ที่**ยังอยู่แต่ใช้ไม่ได้**ผ่านทุกด่าน
- `retrieveCustomer` ใช้ `force-cache` + tag `customers-<_medusa_cache_id>`; key ของ fetch cache ใน Next 16 รวม header (`authorization`) → token เดิมได้ customer เดิมจาก cache แม้ backend ตอบ 401 แล้ว
  (= อาการ `/th/account` บน server ทดสอบ) และเมื่อไม่มี cache `.catch(() => null)` กลืน 401
- `addToCart`: `retrieveCart` กลืน 401 เป็น `null` → `cart.create` throw `FetchError` 401 ข้าม boundary ของ server action (Next prod ซ่อนรายละเอียด) และไม่มีจุดใดล้าง cookie → กดกี่ครั้งก็ล้ม;
  route no-JS `/<cc>/cart/add` ตอบ 400
- ไม่มีจุดใดล้าง `_medusa_jwt` เมื่อได้ 401 นอกจาก `signout`

### What Medusa already gives us (รอบ 54)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจ token ของลูกค้า | `authenticate("customer", ["session", "bearer"])` ของ Store API ตอบ 401 | ใช้ตามเดิม (ไม่แก้ backend) |
| ล้าง cookie + redirect | Medusa Next.js Starter `removeAuthToken` (`lib/data/cookies.ts`) + `cookies()`/`redirect` ของ Next | ขยาย — helper กลาง `lib/data/session.ts` (`expireSession`, `redirectIfSessionExpired`) |
| ข้อความบนหน้า login | allow-list `notice` ของ CORE-95 (`lib/util/login-notice.ts`) | ขยาย — ค่าที่สอง `session_expired` |
| login แล้วเพิ่มสินค้าที่ค้าง | `loginPathForAddToCart` + `add_variant` (CORE-6/14b) | ใช้ตามเดิม |

### Data model / Workflows / API routes
none (backend) · storefront: route handler `GET /api/session-expired` (ไม่ใช่ infra ใหม่ — server component ตั้ง cookie ระหว่าง render ไม่ได้ จึงต้องผ่าน route handler)

### Business rules (รอบ 54)
164. (CORE-102) cookie `_medusa_jwt` **มีอยู่**แต่ Store API ตอบ **401** ใน flow ที่ต้องเป็นลูกค้า:
     (a) server action / route handler: ล้าง `_medusa_jwt` + revalidate tag `customers` ผ่าน `expireSession` (`lib/data/session.ts` — จุดร่วมจุดเดียว) แล้ว redirect หน้า login ของ flow นั้นพร้อม
         `notice=session_expired` — ไม่ throw ไม่เงียบ; จุดที่ยิง backend แล้วได้ 401 (`placeOrder`, `getPromptPayState` ของ PAY-29 และ action ที่ผ่าน `redirectIfSessionExpired`) ไม่ตรวจซ้ำว่ามี JWT หรือไม่ —
         กรณี "ไม่มี JWT" แยกได้เฉพาะจุดที่ตรวจ `authorization` ก่อนยิง (`addToCart`, `/<cc>/cart/add` → login ไม่มี notice; `/api/session-expired`; `deleteLineItem`/`updateLineItem`/`applyPromotions` คืน `unauthorized` ก่อนยิง)
         และ route handler `/api/payment-return` (PAY-22, spec 06 กฎข้อ 25d) — review #715, #732; 403 และ error อื่นคงพฤติกรรมเดิม; ~~cookie cart ไม่ล้างเอง (middleware ล้างตาม AC-43 ใน GET ถัดไป และ CORE-29 กู้ตะกร้าหลัง login)~~
         **แก้โดย spec 06 กฎข้อ 37 (PAY-37, รอบ 59)**: `expireSession` ล้าง cookie cart พร้อม JWT แล้ว CORE-29 กู้ตะกร้าหลัง login (redirect จาก server action ไม่ผ่าน GET ของ middleware — qa #786 O-1)
         — เพิ่มลงตะกร้า: `addToCart` (PDP ปุ่มหลักและ mobile ใช้ action เดียวกัน) และ no-JS `/<cc>/cart/add` (303) ใช้ `loginPathForAddToCart` เดิม → login แล้วเพิ่ม variant ที่ค้างตาม CORE-6/14b
     (b) `/account` (layout `app/[countryCode]/(main)/account/layout.tsx`) อ่าน customer สด (`cache: "no-store"` — `retrieveAccountCustomer`; เฉพาะ field ที่ layout ใช้ `ACCOUNT_CUSTOMER_FIELDS` = `id,first_name,last_name,email` ไม่ join orders — review #691) ทุก request: 401 → redirect
         `GET /api/session-expired?country_code=<cc>` ซึ่ง**ยืนยันกับ backend อีกครั้ง** (token ยังใช้ได้ → 303 `/<cc>/account` ไม่ล้าง — ลิงก์ที่ถูกส่งมาเองทำให้ลูกค้าหลุดไม่ได้) แล้วล้างตาม (a)
         และ 303 ไป `/<cc>/account?notice=session_expired`; รหัสประเทศผิดรูป → `/account` (middleware เลือก); ไม่มี JWT → `/<cc>/account`; error อื่น (5xx/network) → แสดงหน้า login ตามเดิม (ไม่ redirect); route ตรวจซ้ำแล้ว**ไม่ใช่** 401 (backend ตอบไม่สม่ำเสมอ) → ตั้ง cookie `_medusa_session_check` อายุ 30 วินาที และ gate ที่เห็น marker นี้ไม่ redirect ซ้ำ (แสดงหน้า login ตามเดิม — กันวน; ใช้ cookie เพราะ layout ไม่ได้รับ searchParams — review #691)
         — request ของ client router (header `rsc: 1` — เปิด `/account` จากลิงก์) route ตอบ 200 `text/html` ว่าง (ไม่ยิง backend ไม่ล้าง; ไม่ใช้ `text/plain` ซึ่ง Next นับเป็น flight เมื่อ `output: "export"`; ทุก response ของ route `Cache-Control: no-store` + `Vary: rsc`; ตรวจ `next/dist/client/components/router-reducer/fetch-server-response.js` ทุกครั้งที่ bump Next) ให้ router ของ Next ทำ document navigation มาที่ route นี้ใหม่:
         redirect ต่อเป็น HTTP จาก RSC request ที่ layout `redirect()` (303 จาก route หรือ 307 จาก middleware) ทำให้หน้าว่าง และ redirect กลับมา layout `/account` เองทำให้ router ดึงซ้ำไม่จบ (ทดลองแล้วทั้งสามแบบ);
         ไม่ตรวจใน middleware เพราะ Next ตัด header `rsc`/`next-router-prefetch` ออกจาก request ของ middleware → แยก prefetch ไม่ได้ (ยิง backend ทุก prefetch ของลิงก์บัญชีและล้าง cookie เงียบๆ โดยไม่มี notice)
     (c) หน้า login แสดง `SESSION_EXPIRED_NOTICE` = "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่" ใน `login-session-expired-notice` (กล่องเดียวกับ CORE-95 `role="status"`); notice นี้**ไม่**ถูกส่งเข้า action login
         (ปลายทางหลัง login คงเดิม — `return_to`/`add_variant`/`/account`) ต่างจาก `payment_received` (กฎข้อ 151c ไปหน้า orders) — `loginNoticeRedirect` ตรวจเฉพาะ `payment_received`
     (d) หลัง login ใหม่ใน `/account` ได้หน้า dashboard; ~~หน้า account ย่อย (`/account/orders` ฯลฯ) กลับมาที่ `/account` (ไม่มี `return_to` ของหน้าเหล่านี้ใน allow-list ของ `readReturnTo` — ไม่ขยายในรอบนี้)~~
         **แก้โดยกฎข้อ 165 (CORE-103)**: หน้า account ย่อย (+ query) ได้ `return_to` ของตัวเอง (จาก header ของ middleware) → login แล้วกลับหน้าย่อยนั้น
     (e) ผลตามมา: e2e `core-29-restore-cart.spec.ts` (AC-122 ขั้น "browser มี cookie cart D ตอน login") เดิมใช้ JWT ค้างที่ใช้ไม่ได้ให้ middleware ไม่ล้าง cookie cart ตอนเปิดหน้า login —
         ข้อ (b) ล้าง JWT นั้นแล้ว (AC-43 จึงล้าง cookie cart ตามกติกา) → test ตั้ง cookie D หลังหน้า login โหลดแทน (request ของ server action ไม่ถูกล้าง — กฎข้อ 84) และตัด prefetch แบบกฎข้อ 163b; assertion เดิม
     (f) (qa #691 O1) เปิดหน้า `/<cc>/cart` ที่มี cookie cart แต่อ่าน cart ไม่ได้ และ `/<cc>/checkout` ที่ไม่มี cart (เดิมแสดงตะกร้าว่าง / 404 เงียบ) → `redirectIfStaleSession` (`lib/data/session.ts`):
         มี JWT และ backend ตอบ 401 → route ข้อ (b) → หน้า login พร้อม notice; ตรวจเฉพาะทางที่ไม่ปกตินี้ (ไม่ยิง backend เพิ่มเมื่ออ่าน cart ได้) — cart ที่ได้จาก data cache ด้วย token ค้างยังแสดง
         และ action ในหน้าคืน `unauthorized` ตามกฎข้อ 68/72; หลัง login ~~ไป `/<cc>/account` (`/cart` ไม่อยู่ใน allow-list `return_to` — CORE-29 กู้ตะกร้าเดิม)~~
         **แก้โดยกฎข้อ 165a (CORE-103)**: กลับ `/<cc>/cart` / `/<cc>/checkout` (+ query) ที่เปิดไว้ (CORE-29 กู้ตะกร้าเดิมตามเดิม)
     (g) (qa #691 O2) gate ของ `/account` คง query ที่ปลอดภัยของหน้า login ผ่าน route: layout ไม่ได้รับ searchParams จึงให้ slot `@login` (page) เป็นผู้เรียก `redirectIfStaleSession` พร้อม
         `safeLoginQuery` — allow-list เดิมเท่านั้น: `return_to` ที่ผ่าน `readReturnTo`, `add_variant` (≤ 100 ตัวอักษร) + `add_quantity` ที่ clamp, `notice=payment_received`; route กรองซ้ำ (URL แก้ได้)
         แล้วต่อ `notice=session_expired` — **ยกเว้น**มี `payment_received` อยู่แล้ว → คงตัวนั้นตัวเดียว (ข้อความบอกให้ login อยู่แล้ว และ login แล้วไปหน้า orders ตามกฎข้อ 151c); หน้าย่อย (`default.tsx`) ไม่มี query

### Acceptance criteria (รอบ 54)
- ☑ AC-207 (CORE-102, กฎข้อ 164) e2e `e2e/core-102-stale-jwt-401.spec.ts` (prod build) ใช้ token ที่ payload เหมือนของจริงแต่เซ็นด้วย secret อื่น (test ยืนยันว่า backend ตอบ 401):
  (ก) เปิด `/<cc>/account` → URL `…/account?notice=session_expired`, `login-page` และ `login-session-expired-notice` = `SESSION_EXPIRED_NOTICE` (import จากโค้ด และ ≠ `SIGN_IN_AGAIN_MESSAGE`/`GENERIC_ERROR_MESSAGE`),
      ไม่มี `account-nav`/`overview-page-wrapper`, browser ไม่มี cookie `_medusa_jwt`; login ใหม่ → `overview-page-wrapper`; เหมือนกันเมื่อเปิดจาก `nav-account-link` บนหน้าแรก (client navigation);
  (ข) PDP (JS) กด `add-product-button` → `…/account?add_variant=<variant>&notice=session_expired` + เงื่อนไขหน้า login/notice/cookie เดียวกับ (ก); login ใหม่ → `/<cc>/cart` มี `product-row` 1 แถว;
  (ค) ปิด JS → เหมือนส่วนแรกของ (ข) (route `/cart/add`);
  (ง) มี cookie cart แล้วเปิด `/<cc>/cart` และ `/<cc>/checkout` → status < 400, URL `…/account?notice=session_expired` + เงื่อนไขเดียวกับ (ก) (กฎข้อ 164f);
  (จ) เปิด `/<cc>/account?notice=payment_received` → URL คง `notice=payment_received`, `login-payment-received-notice` = `PAYMENT_RECEIVED_NOTICE`, cookie ถูกล้าง; login → `/<cc>/account/orders` (กฎข้อ 164g/151c);
  (ฉ) หน้ากลุ่ม `/<cc>/g/<token>` กด `group-join-button` → `/account` ที่มี `return_to=/<cc>/g/<token>` และ `notice=session_expired`; login → กลับหน้ากลุ่ม (กฎข้อ 164g);
  (ก)–(ค) fail บน develop และ (ง)–(ฉ) fail บน `b26a4783` (ผล red ใน `docs/evidence/core/CORE-102-tests.txt`); unit `safeLoginQuery` (return_to ภายนอก/`//`/`\`/notice อื่น/key อื่นถูกทิ้ง),
  `redirectIfStaleSession` (401 → route พร้อม query, marker/200/5xx/ไม่มี JWT ไม่ redirect), route คง query ที่ปลอดภัย; unit `src/core-102-session-expired.test.ts` ครอบ: 500 ไม่ล้าง/ไม่ redirect, 401 ตอนสร้าง cart และตอนเพิ่ม line,
  route ยืนยันกับ backend (token ยังใช้ได้/5xx ไม่ล้าง), request `rsc: 1` ได้ 200 `text/html` โดยไม่ล้าง, `no-store` + `Vary: rsc`, gate ไม่ query `*orders`, marker กันวน (ด้านล่าง), ประเทศผิดรูป, gate ของ `/account` ใช้ `no-store`, notice ไม่ถูกส่งเข้า action login
  และ `payment_received` ยังไปหน้า orders

### Non-functional (รอบ 54)
- `/account` ยิง `GET /store/customers/me` แบบไม่ cache (`ACCOUNT_CUSTOMER_FIELDS`) เพิ่ม 1 ครั้งต่อการเปิดหน้า account (หน้าอื่นใช้ cache ตามเดิม) — ยอมรับ แลกกับการไม่แสดงสถานะล็อกอินปลอม;
  `/cart`/`/checkout` ยิงเฉพาะเมื่ออ่าน cart ไม่ได้ (กฎข้อ 164f); token ค้างยิงซ้ำอีก 1–2 ครั้งในทางที่หมดอายุเท่านั้น (layout + slot login + route)

### Test plan (รอบ 54)
| ระดับ | AC |
|---|---|
| unit (Vitest) — helper, action, route, template จริง | AC-207 |
| e2e Playwright (prod build) + regression ของ spec ที่แตะหน้า account/login/เพิ่มลงตะกร้า | AC-207 |

### Tasks (รอบ 54)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| CORE-102 | ☑ #691 — (storefront) JWT ใช้ไม่ได้ (401) → ล้าง cookie + หน้า login พร้อม notice ทั้ง `/account` และเพิ่มลงตะกร้า (กฎข้อ 164) | `lib/data/session.ts` ใหม่, `app/api/session-expired/route.ts` ใหม่, `lib/util/login-notice.ts`, `lib/data/{cart,customer}.ts`, `app/[countryCode]/(main)/account/layout.tsx`, `app/[countryCode]/(main)/cart/add/route.ts`, `app/[countryCode]/(main)/{cart/page.tsx,account/@login/page.tsx}`, `app/[countryCode]/(checkout)/checkout/page.tsx`, `lib/data/cookies.ts`, `modules/account/templates/login-template.tsx`, unit + e2e ใหม่, `e2e/core-29-restore-cart.spec.ts` (กฎข้อ 164e), `src/cart-add-route.test.ts` (mock), `src/core-52-checkout-guards.test.ts` (params) | ~160 + ~400 test | AC-207 | — | ✓ | `lib/data/cart.ts` (CORE-97 รอบ 43 — ตัวที่ merge ทีหลัง sync) |
| CORE-103 | ☑ #692 — (storefront) login/สมัครสำเร็จกลับหน้าเดิม — `return_to` = path + query ของทุกหน้าในร้าน ยกเว้นหน้า auth (กฎข้อ 165) | `lib/util/login-return.ts` (+ test), `lib/util/login-notice.ts`, `lib/data/{customer,session}.ts`, `middleware.ts`, `modules/common/components/account-link` ใหม่, `modules/layout/{templates/nav,components/side-menu}`, `modules/cart/components/sign-in-prompt`, `modules/account/components/pending-add-to-cart-fields`, `modules/group-buy/components/group-page/group-join.tsx`, `modules/checkout/components/payment-button` (comment), unit + e2e ใหม่, e2e `core-102`/`core-76` + unit `core-76`/`core-95`/`core-102`/side-menu (ผลตามกฎข้อ 165e) | ~200 + ~350 test | AC-208 | CORE-102 ☑ #691 | ✓ | `lib/util/login-return.ts`, `lib/data/session.ts` |
| CORE-104 | ☑ #694 — (storefront) เพิ่มลงตะกร้าหลัง login แล้วกลับหน้าที่กด + `cart-added-notice` (owner 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า" — กฎข้อ 165a/d/f แก้ใหม่) | `lib/util/{login-notice,pending-add-to-cart}.ts`, `lib/data/{cart,customer}.ts`, `modules/products/components/product-actions`, `modules/layout/components/cart-added-notice` ใหม่ (+ test), `app/[countryCode]/(main)/layout.tsx`, unit ใหม่ + `core-102`/`core-103`, e2e ใหม่ + `core-store`/`core-102` | ~80 + ~300 test | AC-209 | CORE-103 ☑ #692 | ✓ | `lib/data/customer.ts` |

### Open questions (รอบ 54)
none — ข้อเสนอ task ต่อ (owner ตัดสิน): ใช้ `redirectIfSessionExpired` กับ server action อื่นที่ตอนนี้คืน `unauthorized` (ในหน้า cart/checkout/กลุ่ม) เพื่อให้ทุก flow ล้าง cookie เหมือนกัน;
(review #691 nit 3) `addToCart`: error ที่ไม่ใช่ 401 ของ `getOrSetCart` throw ดิบ (ไม่ผ่าน `medusaError`) เหมือน develop — ยังไม่แก้ · (รอบ 56) placeOrder 401 → PAY-29 (spec 06 กฎข้อ 31); action แก้ตะกร้าอื่นยังคืน `unauthorized` + `SIGN_IN_AGAIN_MESSAGE` ตามกฎข้อ 68/72 (ไม่อยู่ในรอบ 56)

## Follow-up รอบ 54 — CORE-103 (2026-12-01 — login แล้วกลับหน้าเดิม; owner สั่ง)
Status: accepted (owner 2026-12-01 — เป้าหมาย/ข้อยกเว้นหน้า auth/ความปลอดภัย/`payment_received` ชนะ ตามคำสั่ง; ~~**ลำดับ `add_variant` ชนะ `return_to` (165d) และปลายทาง `/cart` ของเพิ่มลงตะกร้า (165a) เป็นทางที่ builder เลือกเพื่อคงกฎข้อ 26/AC-6 — owner ยังไม่ได้ตัดสิน แจ้งตอน merge**~~
**owner ตัดสินแล้ว 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า"** — เพิ่มลงตะกร้าก่อนแล้วกลับหน้าที่กด (แทนปลายทาง `/cart`) — **แทนโดย CORE-104** (กฎข้อ 165a/d/f, AC-209), review #692) · ต่อจากกฎข้อ 164 (CORE-102), AC-207 · **ขยาย** `return_to` ของ CORE-14 (กฎข้อ 25), CORE-30 (กฎข้อ 87), CORE-39 (กฎข้อ 97), PAY-12 และ CORE-102 (กฎข้อ 164d/f/g)
Goal (owner's words): "อยากให้ login เสร็จกลับมาหน้าเดิมก่อนหน้าได้ ยกเว้นกรณีหน้าที่เกี่ยวกับ auth เช่น login, register และอื่นๆถ้ามี"
Out of scope: portal ของ affiliate (`/<cc>/affiliate/*` — actor `affiliate`, login ของตัวเองใน `lib/data/affiliate-portal.ts`, ไม่ใช้ `return_to`/`readReturnTo` ร่วมกับลูกค้า → ไม่แตะ);
~~PromptPay ที่จ่ายแล้วแต่ session หมดระหว่าง poll (`promptpay-payment` → `/<cc>/account` เฉยๆ ตามเดิม — เป็นเรื่อง "จ่ายแล้ว" แบบกฎข้อ 151 ไม่ใช่การกลับหน้าเดิม)~~ **แทนโดย spec 06 กฎข้อ 31 (PAY-29 รอบ 56)**: `notice=payment_received`; ไม่แตะ backend

### What Medusa already gives us (CORE-103)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลิงก์ที่คง country | Medusa Next.js Starter `LocalizedClientLink` | ใช้ตามเดิม — ห่อด้วย `AccountLink` (เพิ่ม `return_to`) |
| path/query ของหน้า (client) | `usePathname`/`useSearchParams` ของ Next | ใช้ตามเดิม |
| path ของหน้า (server component ที่ไม่ได้รับ searchParams) | — (Next ไม่มี API) | middleware ของ starter ใส่ request header (`NextResponse.next({ request: { headers } })`) |
| ตรวจ `return_to` กัน open redirect | `readReturnTo` (CORE-14/30/39), `safeLoginQuery` (CORE-102) | ขยาย — ตัวตรวจเดียว `safeReturnTo` ไม่สร้างตัวที่สอง |

### Business rules (CORE-103)
165. (CORE-103) login (และสมัครที่ login ให้ — `signup` ใช้ `continueAfterAuth` เดียวกัน) สำเร็จ → กลับหน้าที่ลูกค้าอยู่ก่อนไปหน้า login:
     (a) ทุกทางที่พาไปหน้า login พก `return_to` = path + query ของหน้านั้น: ลิงก์ "บัญชี" ใน nav (`nav-account-link`) และเมนูข้าง (`account-link`) และปุ่มเข้าสู่ระบบในตะกร้า
         (`cart-sign-in-link` — เดิม `sign-in-button`, เปลี่ยนโดย CORE-99 #708) ผ่าน `AccountLink` (`modules/common/components/account-link` — `accountHrefFor`; อยู่ใน Suspense ของ `useSearchParams`, fallback = `/account` เฉยๆ);
         gate ของ `/account` เมื่อ token ค้าง (กฎข้อ 164b/g) — หน้าย่อยของบัญชี, `/cart`, `/checkout` ที่ไม่ได้รับ searchParams ใช้ header `x-storefront-path` ที่ middleware ใส่ให้
         (path + query ไม่รวม `_rsc`; ค่าจาก client ถูกเขียนทับในทุกสาขาที่ส่ง request ต่อ — หน้าที่มี country, path ที่มี `.`, rewrite `/` — review #692) ใน `redirectIfStaleSession` เมื่อ query ยังไม่มี `return_to`; หน้ากลุ่ม (`group-join-button`) ใช้ URL ปัจจุบัน
         (ไม่ผ่าน → path ของหน้ากลุ่มตามกฎข้อ 87); ปุ่มสั่งซื้อที่ได้ `unauthorized` และ**ยังไม่จ่าย** → `return_to=/<cc>/checkout?step=review` (แทน `/<cc>/account` เฉยๆ ของกฎข้อ 134 a2/AC-192 d);
         ~~เพิ่มลงตะกร้า (`add_variant` — CORE-6/14b) **ไม่**พก `return_to` (ปลายทางคือ `/cart` ตามกฎข้อ 26 — ดูลำดับข้อ d)~~
         **แทนโดย CORE-104**: ปุ่มเพิ่มลงตะกร้า (`add-product-button`/ปุ่มบนจอเล็กของ `ProductActions` — ปุ่มเดียวในร้านที่เรียก `addToCart`; หน้ากลุ่มใช้ `group-join-button` ข้างบน)
         ส่ง path + query ของหน้าที่กด (`window.location` ตอนกด — รวม `v_id`) เป็น `addToCart({ returnTo })` → `loginPathForAddToCart` พก `return_to` เมื่อผ่านข้อ c (ทั้งยังไม่ login และ JWT ใช้ไม่ได้ของกฎข้อ 164a);
         ฟอร์ม no-JS (`/<cc>/cart/add`) **ไม่**พก (หน้าสินค้าเป็น static ไม่มี JS แจ้งผลบนหน้าเดิมไม่ได้ → `/cart` ตามกฎข้อ 26)
     (b) **ข้อยกเว้น** — `AUTH_RETURN_EXCLUDED` (`lib/util/login-return.ts` ที่เดียว; path หลัง `/<cc>`): `/account` (หน้า login เอง — ตรงตัวเท่านั้น หน้าย่อยกลับได้),
         `/account/register`, `/account/login`, `/account/logout`, `/account/reset-password`, `/account/forgot-password` (สมัคร/รีเซ็ตยังสลับในหน้า login ไม่มีหน้าของตัวเอง — กันไว้ล่วงหน้า),
         `/verify-account`, `/affiliate` (portal ของ actor อื่น) — สองตัวหลังรวมหน้าย่อย; route นอก `/<cc>` (`/api/session-expired`, `/api/payment-return`) ไม่ผ่านรูปแบบในข้อ c
         → ไม่ใช้เป็น `return_to` และ login แล้วอยู่ `/<cc>/account` (dashboard) ตามเดิม
     (c) ความปลอดภัย — `safeReturnTo` (ตัวตรวจเดียว; `readReturnTo` และ `safeLoginQuery` เรียกตัวนี้): `/<cc>` หรือ `/<cc>/…` (cc = `[a-z]{2}`) + query ของ host เดิม หรือ `/buy/…` (กฎข้อ 25 — query ของ `/buy/` ผ่านกฎ query เดียวกัน, review #692)
         ยาว ≤ `RETURN_TO_MAX_LENGTH` = 512; ไม่รับ `//` ที่ใดก็ตาม, `\`, scheme/host, ช่องว่าง/อักขระควบคุม, `#`, segment ว่าง/`.`/`..`, `%2F`/`%5C`/`%2E`,
         ชื่อ query ที่มี `secret`/`password`/`token` (`%2F`/`%5C`/`%2E` ตรวจทั้งค่ารวม query — คำค้นที่มีอักขระเหล่านี้ไม่ได้ `return_to`: เข้มเกินแต่ปลอดภัย ตั้งใจคงไว้, review #692) (เช่น `payment_intent_client_secret` — PAY-12 D-1), หน้ากลุ่มที่ token ผิดรูป (กฎข้อ 97 คงเดิม) และข้อ b — ไม่ผ่าน → ไม่มี `return_to`
     (d) **ลำดับปลายทางหลัง login/สมัครสำเร็จ** (`continueAfterAuth`): (1) `notice=payment_received` → `/<cc>/account/orders` (กฎข้อ 151c) (2) `add_variant` ที่ผ่าน `readPendingAddToCart`
         → เพิ่มลง cart แล้ว ~~ไป `/<cc>/cart` (CORE-6/14b/14d)~~ **แทนโดย CORE-104**: กลับ `return_to` ที่ผ่านข้อ c (ไม่ใช่ `/buy/…`) + `notice=cart_added` (ข้อ f);
         ไม่มี `return_to` ที่ผ่าน → `/<cc>/cart` เหมือนเดิม; เพิ่มล้ม → `/<cc>/account?add_variant=…&add_error=1` ตามเดิม (CORE-14d — ไม่กลับหน้าเดิม); ปุ่ม `add-variant-confirm` (กฎข้อ 58a) คงไป `/cart` (3) `return_to` ที่ผ่านข้อ c → `/buy/…` สร้าง cart แล้วไป checkout (กฎข้อ 25) อื่นๆ redirect กลับ (4) อยู่ `/<cc>/account`;
         **แทน**ลำดับเดิมที่ `return_to` มาก่อน `add_variant` (กฎข้อ 97b) และก่อน notice (กฎข้อ 151) — เดิมสองค่านี้ไม่มาด้วยกันในทางปกติ แต่ `return_to` ตอนนี้รับเกือบทุกหน้า;
         `PendingAddToCartFields` ส่งทั้ง `return_to` และ `add_variant` เมื่อมีทั้งคู่ (เดิมส่งตัวเดียว)
     (e) ผลตามมา: e2e `core-102` (ก) nav จากหน้าแรกได้ `?return_to=%2F<cc>&notice=session_expired`, (ง) `/cart`/`/checkout` ได้ `return_to` ของหน้านั้น; e2e `core-76` (a2) และ unit `core-76`/`core-95`
         ทางยังไม่จ่ายได้ `return_to` ขั้น review; unit `login-return.test.ts` ค่าที่เดิมถูกปฏิเสธเพราะไม่อยู่ใน allow-list (`/th/g/abc?x=1`, `/th?x=1`, path อื่นของ checkout) ตอนนี้รับ
     (f) (CORE-104 — owner 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า") กลับหน้าเดิมหลังเพิ่มลงตะกร้า → ลูกค้าต้องรู้ว่าเพิ่มแล้ว: `return_to` ถูกต่อ `notice=cart_added`
         (`withCartAddedNotice` — แทน `notice` เดิมถ้ามี, คง query อื่น; allow-list ค่าเดียวคนละชุดกับ notice ของหน้า login — ไม่ render ค่าจาก URL) →
         `CartAddedNotice` (`modules/layout/components/cart-added-notice`, ใน layout `(main)` ใต้ nav) แสดง `cart-added-notice` (`role="status"`, Alert ของ shadcn ที่มีอยู่,
         "เพิ่มสินค้าลงตะกร้าแล้ว" + ลิงก์ `cart-added-notice-link` → `/<cc>/cart`) แล้วลบ `notice` ออกจาก URL ด้วย `history.replaceState` (URL = หน้าเดิมตรงตัว, reload ไม่แจ้งซ้ำ)
         และยิง `notifyCartUpdated` (event เดิมของการเพิ่มลงตะกร้า) ให้ตะกร้าใน nav อ่าน cart ใหม่ (จำนวน + เปิด dropdown เอง — เดิมค้าง "(0)" จากหน้า login);
         ข้อความหายเมื่อเปลี่ยนหน้า — ไม่สร้าง toast system ใหม่; ต้องใช้ JS (no-JS ไม่พก `return_to` ตามข้อ a)

### Acceptance criteria (CORE-103)
- AC-208 (CORE-103, กฎข้อ 165) ☑ #692 e2e `e2e/core-103-login-return-to.spec.ts` (prod build) — **ล้มบน develop** `c2942281` ข้อ (ก)–(ค):
  (ก) จาก PDP (`?ref=…` + `v_id` ที่หน้าเติม), collection `featured?sortBy=price_asc` และ `/cart` กด `nav-account-link` → URL หน้า login มี `return_to` = path + query ของหน้าตอนกด; login → กลับ URL นั้นตรงตัว;
  (ข) token ค้าง (401) เปิด `/<cc>/account/orders?page=1` → หน้า login มี `return_to` ของหน้าย่อย + `notice=session_expired`; login → กลับหน้าย่อยพร้อม query และเห็น `account-nav`;
  (ค) หน้ากลุ่มที่มี query กด `group-join-button` (ยังไม่ login) → login → กลับหน้ากลุ่มพร้อม query เดิม;
  (ง) `nav-account-link` บน `/<cc>/verify-account` และ `/<cc>/account` มี href `/<cc>/account` (ไม่มี `return_to`);
  (จ) `return_to` = หน้า auth (`/account/register`, `/account/reset-password?token=x`, `/verify-account?token=x`, `/affiliate/login`), `/api/session-expired…`, `//evil.example/th`,
      `https://evil.example/th`, `/\evil.example`, path ยาวเกิน → login แล้วอยู่ `/<cc>/account` (เห็น `account-nav`);
  unit `src/lib/util/login-return.test.ts` (ทุกค่าใน `AUTH_RETURN_EXCLUDED` + หน้าย่อย/query, ค่าไม่ปลอดภัยครบข้อ 165c, ขอบความยาว, `accountHrefFor`),
  `src/core-103-login-return-to.test.ts` (ลำดับข้อ 165d ครบ 4 ขั้น + login ล้มไม่ redirect, `redirectIfStaleSession` ใส่ `return_to` จาก header / ไม่ใส่สำหรับหน้า login/ค่าไม่ปลอดภัย / คงค่าเดิม),
  side-menu `account-link` พก `return_to`

### Test plan (CORE-103)
| ระดับ | AC |
|---|---|
| unit (Vitest) — `safeReturnTo`/`accountHrefFor`, `continueAfterAuth`, `redirectIfStaleSession`, side-menu | AC-208 |
| e2e Playwright (prod build) + regression ของทุก spec ที่อ้าง login/register/account/auth/return_to | AC-208 |

### Open questions (CORE-103)
none — ทางที่เลือกเองและแจ้ง owner ใน PR: ~~เพิ่มลงตะกร้าคงปลายทาง `/cart` (ไม่พก `return_to` — กฎข้อ 26/AC-6 คงเดิม)~~ (owner ตัดสิน 2026-12-01 ให้กลับหน้าก่อนหน้า — **แทนโดย CORE-104**); `payment_received` ชนะ `return_to` ตามคำสั่ง (แทนลำดับเดิมของกฎข้อ 151)

### Acceptance criteria (CORE-104 — owner 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า")
- AC-209 (CORE-104, กฎข้อ 165a/d/f แก้ใหม่) ☑ #694 e2e `e2e/core-104-add-to-cart-return.spec.ts` (prod build) — **ล้มบน develop** `45d1a451` ข้อ (ก):
  (ก) guest เปิด PDP `?ref=…` (+ `v_id` ที่หน้าเติม) เลือกจำนวน 2 กด `add-product-button` → หน้า login มี `add_variant`, `add_quantity=2` และ `return_to` = path + query ของ PDP;
      login → URL = PDP เดิมตรงตัว (ไม่มี `notice` ค้าง), เห็น `cart-added-notice` (`role="status"`, อักษรไทย) ลิงก์ `cart-added-notice-link` → `/<cc>/cart`, cart มี variant นั้น ×2,
      `nav-cart-link` แสดง "(2)"; reload → ไม่แจ้งซ้ำ;
  (ข) `/<cc>/account?add_variant=…&return_to=` `//evil.example/th` หรือ `/<cc>/account/register` → login แล้วไป `/<cc>/cart` ตามเดิม;
  (ค) variant ไม่มีจริง + `return_to` → login แล้วอยู่ `/<cc>/account?…&add_error=1` เห็น `add-variant-error` (CORE-14d เดิม);
  regression: e2e `core-store` AC-6 (JS) และ `core-102` AC-207 (ข) ปรับตามข้อ 165a/d (กลับ PDP + notice); no-JS (`core-14b` AC-44, `core-24` AC-94, `core-102` AC-207 ค, `core-14d` AC-92/93) คง `/cart`;
  unit `src/core-104-add-to-cart-return.test.ts` (ลำดับ 165d: กลับหน้าเดิม/fallback `/cart`/เพิ่มล้ม/`payment_received` ชนะ/`confirmPendingAdd` คง `/cart`, `withCartAddedNotice`,
  `loginPathForAddToCart` พกเฉพาะค่าที่ผ่าน `safeReturnTo`), `src/core-102-session-expired.test.ts` (`addToCart({ returnTo })` ยังไม่ login/401/ค่าไม่ปลอดภัย),
  `modules/layout/components/cart-added-notice/index.test.tsx` (render จริง: ข้อความ/ลิงก์, `replaceState` คง query อื่น, `notifyCartUpdated`, หายเมื่อเปลี่ยนหน้า, notice อื่นไม่แสดง),
  `src/core-103-login-return-to.test.ts` ข้อ (2) ปรับตามกฎใหม่

### Open questions (CORE-104)
none — owner ยืนยัน 2026-12-01 ("ตามที่แนะนำ") ทั้ง 3 ข้อที่ builder เลือกเอง: (1) ฟอร์ม no-JS คงไป `/cart` (หน้าสินค้า static แจ้งผลบนหน้าเดิมไม่ได้หากไม่มี JS); (2) ปุ่ม `add-variant-confirm` ของลูกค้าที่ login อยู่แล้ว (กฎข้อ 58a) คงไป `/cart`; (3) `cart-added-notice` ไม่มีปุ่มปิดและไม่หายเอง — หายเมื่อเปลี่ยนหน้า

## Follow-up รอบ 56 — บั๊ก UX ลูกค้า (2026-12-02 — owner สั่งทำทั้งหมด เรียงกลุ่ม 1 ก่อน)
Status: accepted (owner 2026-12-02 สั่งทำ; ข้อ 15 "ค่าจัดส่ง → คำนวณในขั้นถัดไป" และข้อ 16 "Select จำนวน disabled ระหว่างอัปเดต" owner ตัดสินแล้ว — ปิดคำถามรอบ 49 ข้อนี้) ·
ที่มา: ROADMAP "Backlog follow-up หลัง v0.4.0" (รอบ 49–55) + evidence `docs/evidence/{r51/SFUI-24a,core/CORE-96,core/CORE-104}/` — ตรวจทุกข้อกับโค้ดบน develop `97211f94` ·
ต่อจากกฎข้อ 165, AC-209 (AC-210–214 เป็นของ SEC-2 spec 07, AC-215–223 ของการ์ด flash spec 03 รอบ 56 — รอบนี้ใช้ AC-235–246; CORE-114 เพิ่มจาก qa #717) · กลุ่ม 1 (ชำระเงิน/session) ส่วนใหญ่อยู่ใน spec 06 (PAY-29..31, กฎข้อ 31–33, AC-230–233);
ข้อ 12 (draft order กลุ่ม) อยู่ใน spec 04 (GB-34, กฎข้อ 60, AC-234)
Goal (owner's words): ดูรายการ 16 ข้อของ owner 2026-12-02 (ROADMAP รอบ 56) — หัวข้อนี้ครอบข้อ 5, 6 (กลุ่ม 1) และ 7–11, 13–16 (กลุ่ม 2)
Out of scope: ข้อ 1–4 (spec 06), ข้อ 12 (spec 04); การ์ด flash sale แสดงสินค้า (spec 03 FS-42–44); ค่าส่งจริงแทน ฿10 (Q-F1 ก่อน go-live); refresh token อัตโนมัติ; backend

### ผลตรวจกับโค้ดบน develop `97211f94` (ข้อที่ปิดโดยไม่มี task)
- ข้อ 6 (JWT ใช้ไม่ได้หลัง restart backend) **ปิดแล้วบางส่วน**: หน้าบัญชีแสดงชื่อจาก cache → ปิดโดย CORE-102 (กฎข้อ 164b — `/account` อ่าน customer `no-store` แล้วพาไปหน้า login + notice, AC-207 ก);
  `/cart` ว่าง/`/checkout` 404 → ปิดโดย CORE-102 (กฎข้อ 164f, AC-207 ง); เพิ่มลงตะกร้าเงียบ → ปิดโดย CORE-102 (AC-207 ข/ค); ตะกร้าใน nav บนหน้า static (หน้าแรก, PDP) อ่าน cart ใน browser แบบ `no-store`
  → 401 = "อ่านไม่ได้" (CORE-97 กฎข้อ 153c — ไม่แสดงจำนวน) · **ที่ยังจริง**: หน้า dynamic (เช่น `/store`, collection, หน้าย่อยบัญชี) `CartButton` อ่าน cart ฝั่ง server แบบ `force-cache` (`cart-button/index.tsx:19`)
  — key ของ data cache รวม header `authorization` → token เดิมที่ backend ไม่รับแล้วได้ cart เดิมจาก cache → "ตะกร้า (n)" → CORE-113 (กฎข้อ 174)
- ข้ออื่น (5, 7–11, 13–16) ยังจริงทุกข้อ — สาเหตุอยู่ในกฎข้อ 166–174

### What Medusa already gives us (รอบ 56)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตาราง/แถวสินค้า, Select, RadioGroup, Pagination | shadcn ของ storefront (`table`, `select`, `radio-group`, `pagination` — ADR-030; ไม่แก้ `src/components/ui/*`) | ใช้ตามเดิม — ส่ง `disabled`/className จากผู้ใช้; vouchers ประกอบ `Pagination`/`PaginationLink` ตาม docs (`PaginationPrevious/Next` มีข้อความอังกฤษ "Previous/Next" ในไฟล์ CLI → ประกอบ `PaginationLink` + icon `lucide-react` + ข้อความไทยเอง) |
| ยอด/ค่าส่งของ cart | `shipping_methods`, `original_shipping_total` ของ Store API; `CartTotals` + `priceBreakdown` ของเรา (กฎข้อ 158) | ขยาย — สถานะ "ยังไม่เลือกวิธีจัดส่ง" (กฎข้อ 167) |
| facet ตัวเลือก + chip | `useCurrentRefinements`/`useRefinementList`/`usePagination` (`createURL`) ของ react-instantsearch; option "Default option" ของ Medusa admin (spec 09 กฎ 87) | ใช้ตามเดิม — แก้ป้าย/การคลิก (กฎข้อ 169) |
| order ของลูกค้า / GB-8 | `listOrders` (Store API), `listGroupBuyMemberships` (GB-8) | ใช้ตามเดิม — แยกสถานะ "อ่านล้ม" (กฎข้อ 171) |
| อ่าน cart ใน nav | `retrieveCart` ของ starter (+ `fresh`/`distinguishUnreadable` ของ CORE-19a/97) | ใช้ตามเดิม — server ใช้ `fresh` (กฎข้อ 174) |
| จำค่าระหว่างไปหน้า login | — (Medusa/Next ไม่มี) | custom เล็ก: `sessionStorage` ของ browser ต่อแท็บ (กฎข้อ 172) — ไม่ใช่ cookie/state ฝั่ง server |
| จำ "ต้องไปขั้น review เมื่อ session มา" ข้ามการ mount ใหม่ของขั้น payment | — (Medusa/starter ไม่มี; `PaymentWrapper` ของ starter สลับ `Elements` ↔ `<div>` เอง) | ขยาย holder เดิมของ CORE-112 (`PaymentChoice` ใน `payment-wrapper/payment-choice.ts` + `getContinue`/`setContinue`) — ไม่สร้าง store/context ตัวที่สอง |

### Data model / Workflows / API routes
none (storefront เท่านั้น)

### Business rules (รอบ 56)
166. (CORE-105 — ข้อ 7, 16) แถวสินค้า `cart/components/item/index.tsx`:
     (a) (ข้อ 7 — qa รอบ 52 O-1) `type="preview"` (`items-table` ของ checkout `cart/templates/preview.tsx`): ชื่อสินค้ายาวที่ไม่มีช่องว่าง (`product-title`) ตัดบรรทัดในเซลล์ของตัวเอง (`min-w-0` + `[overflow-wrap:anywhere]` หรือเทียบเท่า)
          ที่ทุกความกว้าง — คอลัมน์ราคา (`product-unit-price`) อยู่ในจอและไม่ถูกดันออกนอก `items-table`; `type="full"` (การ์ด < small ของกฎข้อ 105) คงเดิม
     (b) (ข้อ 16 — owner 2026-12-02) Select จำนวน (`product-select-button`) `disabled` ระหว่าง `updating` (ตั้งแต่เลือกจนได้ผลของ action — สำเร็จ/ล้ม) แล้วกลับมาใช้ได้; spinner คงเดิม; ค่าที่แสดงยัง controlled ด้วย `item.quantity` (กฎ 40b spec 09)
167. (CORE-106 — ข้อ 15; owner 2026-12-02 — **แทนการแสดงยอด 0 ของกฎข้อ 158a/115c เดิมเมื่อยังไม่มีวิธีจัดส่ง**) "ค่าจัดส่ง" ก่อนลูกค้าเลือกวิธีจัดส่ง:
     (a) `CartTotals` รับ prop `shippingPending` — ส่งเฉพาะจากหน้าที่เป็น cart: `cart/templates/summary.tsx` (`/cart`) และ `checkout/templates/checkout-summary` (ทุกขั้น) = `!isDigitalOnlyCart(cart) && !cart.shipping_methods?.length`;
          ผู้ใช้ที่เป็น order (order-completed, รายละเอียด order, หน้าจ่าย order กลุ่ม) ไม่ส่ง — คงเดิม
     (b) `shippingPending` → แถว "ค่าจัดส่ง" แสดงข้อความ `SHIPPING_PENDING_TEXT` = "คำนวณในขั้นถัดไป" ใน `cart-shipping` แทน "฿0"; `data-value` คงค่าดิบเดิม (0 — สูตรใน e2e เดิมยังรวมได้) + `data-pending="true"`
     (c) digital-only ที่ไม่มีค่าส่ง → ซ่อนแถวตามเดิม (กฎข้อ 158a/115c); มีวิธีจัดส่งแล้ว (รวมค่าส่ง 0 จริง/ส่วนลดค่าส่ง) → จำนวนเงินตามเดิม; "ยอดรวมทั้งสิ้น" = `total` ของ Medusa ตามเดิม
     (d) ข้อความเดียวกันทุกขั้นที่ยังไม่มีวิธีจัดส่ง (`/cart`, ขั้นที่อยู่, ขั้น delivery ก่อนเลือก) — ขั้นถัดจาก delivery ไปไม่ได้ถ้าไม่มีวิธีจัดส่ง (กฎข้อ 127 เดิม)
168. (CORE-107 — ข้อ 8; qa SFUI-24a ข้อ 1, qa CORE-96 O-2) อีเมลยาวที่ไม่มีช่องว่าง:
     (a) `order/components/shipping-details` (order-completed + รายละเอียด order): layout แบบสรุปของ checkout (กฎข้อ 96/CORE-38) — < sm เรียงแนวตั้ง, ≥ sm แถวเดียว คอลัมน์ `min-w-0` (`sm:w-1/3`) และ overflow-wrap สืบทอดถึงข้อความ
          → `shipping-contact-summary` ไม่ทับ `shipping-method-summary` และหน้าไม่ล้นแนวนอนที่ 375/390
     (b) `order-email` ของ `order/components/order-details` ตัดบรรทัดได้ (ไม่ล้น container)
     (c) อีเมลในสรุป "ข้อมูลติดต่อ" (checkout `shipping-contact-email`, `billing-contact-summary`; order `shipping-contact-summary`) และ `order-email` render ผ่าน component/helper เดียว ที่ให้จุดตัดบรรทัดหลัง "@" และก่อน "." ของโดเมน (`<wbr>`) และห่อส่วนโดเมนเป็นก้อน `inline-block max-w-full` (`<wbr>` อย่างเดียวยังตัด "example / .com" ได้ในบางความยาว — CORE-107 #720)
          → ส่วนโดเมนที่สั้นกว่าคอลัมน์ขึ้นบรรทัดใหม่ทั้งก้อน ไม่ถูกตัดกลางคำ (เคส 1024: "…@example.c / om"); ส่วนที่ยาวกว่าคอลัมน์ยังตัดได้ (fallback overflow-wrap) — ข้อความ/การคัดลอกเท่าเดิม (`<wbr>` ไม่เพิ่มอักขระ)
169. (CORE-108 — ข้อ 10, 14) หน้า store/บัญชี:
     (a) (ข้อ 10 — qa SFUI-24b) chip ตัวกรอง (`current-refinements.tsx` `refinementLabel`) ของ `option_values` คู่ `Default option:Default option value` (ค่าคงที่ที่ export จาก `option-refinements.tsx` — spec 09 กฎ 87 ที่เดียว)
          แสดง `DEFAULT_OPTION_CHIP_LABEL` = "สินค้าที่ไม่มีตัวเลือก" (ไทย) ยังกดลบได้; คู่อื่น (เช่น `Default option:แดง`) คงรูป "<option>: <ค่า>"
     (b) (ข้อ 14) `PaginationLink` ของ `store/components/pagination` (orders/overview) และ `store-hits/pagination` (`/store`): คลิกซ้ายธรรมดา → `preventDefault` + `router.push`/`refine` ตามเดิม;
          คลิกที่มี ctrl/meta/shift/alt หรือปุ่มกลาง → **ไม่** `preventDefault` (browser เปิด `href` ในแท็บ/หน้าต่างใหม่ตามปกติ) — helper เดียว (ผู้ใช้ 2 ที่) ใน `lib/util/`
     (c) (ข้อ 14) `/account/vouchers` (`vouchers-pagination`): ประกอบจาก `Pagination`/`PaginationContent`/`PaginationItem`/`PaginationLink` ของ shadcn (แบบ SFUI-19c spec 09 กฎ 66) — ปุ่มก่อน/ถัดไปเป็น `PaginationLink`
          (ข้อความไทย "หน้าก่อนหน้า"/"หน้าถัดไป" + icon chevron) คง testid `vouchers-prev`/`vouchers-next` และ href `?page=n` เดิม, หน้าปัจจุบันเป็น `PaginationLink isActive` (`aria-current="page"`) "หน้า n";
          `aria-label` ของ nav เป็นไทย; ไม่มี class `underline` ของ starter
170. (**r74 เลิกใช้ — ป้ายนี้ถูกเอาออกจากการ์ดใน FS-N4 ตาม spec 03 กฎข้อ 56; owner 2026-12-25**) (CORE-109 — ข้อ 9; FS-41 qa — ต่อจาก spec 03 กฎข้อ 46) ป้าย `flash-card-sold-out` (`products/components/flash-sale/index.tsx` `CardFlashView`) อยู่บรรทัดเดียว (`whitespace-nowrap`) ทุกความกว้าง;
     กล่องราคาของการ์ด (`product-preview`, `store-hits`) ตัดป้าย/ราคาเป็นหน่วย (`flex-wrap`) — ราคาขึ้นบรรทัดใหม่แทนการหักป้าย; สี/ข้อความเดิม (กฎข้อ 46 spec 03)
171. (CORE-110 — ข้อ 11; CORE-98 review — ปัญหาแบบกฎข้อ 154a อีกฝั่ง) overview บัญชี ส่วน "คำสั่งซื้อล่าสุด":
     (a) `listOrders` ล้ม (`orders` = `null`) → ไม่แสดง `no-orders-message`; แสดง `overview-orders-error` "โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" (ไม่ว่า GB-8 เป็นอย่างไร)
     (b) ไม่มี order ปกติ (`[]`) และ GB-8 ล้ม (`null`) → `overview-orders-error` "โหลดคำสั่งซื้อแบบกลุ่มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" (ข้อความเดียวกับ `group-orders-error` ของหน้า orders) + ลิงก์ "ดูทั้งหมด" (`overview-orders-view-all`)
     (c) มี order ปกติ → รายการเดิม (GB-8 ล้มไม่แสดงข้อความ — หน้า orders แสดงเอง); ทุกแบบอื่นคงกฎข้อ 148a/154a–b; ข้อความ error ใช้ style เดียวกับ `group-orders-error` (`text-destructive`)
172. (CORE-111 — ข้อ 13; CORE-104 qa O-5) จำนวนบน PDP หลัง login แล้วกลับหน้าสินค้า (กฎข้อ 165a/d/f):
     (a) ลูกค้าที่ยังไม่ login (หรือ JWT ใช้ไม่ได้) เลือกจำนวน n แล้วกดเพิ่มลงตะกร้า → login → กลับ PDP เดิมพร้อม `cart-added-notice` → `product-quantity-select` แสดง n (variant เดิม) — เหมือนกรณี login อยู่แล้วที่จำนวนคงค่าที่เลือก
     (b) จำฝั่ง browser ต่อแท็บ (`sessionStorage`) เฉพาะ `{ productId, variantId, quantity, at }` ตอนกดเพิ่ม; ใช้ครั้งเดียวเมื่อ PDP ของสินค้า/variant นั้น mount ภายใน 30 นาที แล้วลบ; ค่าไม่ผ่าน `clampLineItemQuantity` หรือคนละสินค้า → ไม่ใช้;
          ไม่เปลี่ยน URL (AC-209 "URL = PDP เดิมตรงตัว"), ไม่มี cookie/metadata/route ใหม่; storage ใช้ไม่ได้ (private mode) → 1 ตามเดิม; ฟอร์ม no-JS คง 1 (กฎ 47a spec 09)
173. (CORE-112 — ข้อ 5; CORE-96 qa O-1, ต่อจากกฎข้อ 152c และ spec 06 กฎข้อ 18) `RadioGroup` ขั้น payment (`checkout/components/payment/index.tsx`):
     (a) `disabled` เพิ่มระหว่าง `renewSession` ทำงาน (ตั้งแต่เริ่มจนได้ผล action) และระหว่างรอ RSC refresh ของ session ใหม่ (`renewNotInCartYet` — เพดาน 10 วินาทีของกฎข้อ 18c เดิม) นอกเหนือ `awaitingPaidOrder || paidOrder.busy` เดิม
     (b) หลังเลิกรอ (10 วินาที) radio กลับมาใช้ได้; ถ้าลูกค้าเลือกวิธีอื่นแล้ว refresh ที่มาช้ามี session ของวิธีเดิม → ตัวเลือกคงวิธีที่ลูกค้าเลือก (ไม่เด้งกลับ) และไม่ขึ้น notice ของวิธีเดิม
          (builder หาสาเหตุการเด้ง เช่น remount/state เริ่มจาก `activeSession` แล้วแนบใน PR)
174. (CORE-113 — ข้อ 6 ส่วนที่ยังจริง) `CartButton` (`layout/components/cart-button/index.tsx`) บนหน้า dynamic อ่าน cart ด้วย `retrieveCart(cartId, undefined, { fresh: true })` (ไม่ใช้ data cache ที่ key ผูกกับ token)
     → token ที่ backend ไม่รับแล้วได้ "อ่านไม่ได้" (`undefined` → browser อ่านเอง → สถานะ error ของกฎข้อ 135/153c — ไม่แสดงจำนวนเก่า); หน้า static คงอ่านใน browser ตามเดิม; ไม่ล้าง JWT/ไม่ redirect (nav ไม่ใช่ flow ที่ต้องเป็นลูกค้า — กฎข้อ 153c)
175. (CORE-114 — qa #717 CORE-112; มีบน develop `c6fd510f` ไม่ใช่ regression; ต่อจากกฎข้อ 71, 75b และ 173) Continue ของขั้น payment ที่ต้องรอ session (กฎข้อ 75b)
     ต้องไปขั้น review ด้วย**การกดครั้งเดียว** แม้ `PaymentWrapper` สลับ `StripeWrapper` ↔ `<div>` (session เดิมเป็นบัตร/พร้อมเพย์ → manual หรือกลับกัน) จน `Payment` mount ใหม่:
     (a) "ต้องไปต่อเมื่อ session มา" (`provider_id` ที่รอ + เวลาที่เริ่มรอตามกฎข้อ 71) เก็บใน holder ของ CORE-112 ที่อยู่เหนือจุด remount (`PaymentChoice.setContinue` ใน
          `payment-wrapper/payment-choice.ts` — ไม่ใช่ `useRef`/`useState` ใน `Payment`) โดยเก็บก่อนเรียก action (RSC ที่มากับผลของ action อาจ mount `Payment` ใหม่ก่อน await คืน) พร้อมเวลาเริ่มรอ = ตอนเก็บ และ `Payment` ตัวที่เรียก action ตั้งเวลาเริ่มรอใหม่เมื่อ action ok —
          `Payment` ที่ mount ใหม่**ก่อน** action คืนผลนับเวลาจากก่อนเรียก action (refresh/หมดเวลาเร็วขึ้นเท่าเวลาที่ action ใช้ — ยอมรับ, review #731);
          `Payment` ที่ mount ใหม่อ่านค่านี้: cart ใน props มี session ของ provider นั้น + `step=payment` → `router.push(?step=review)` **1 ครั้ง** แล้วล้างค่า;
          ยังไม่มี → ล็อกปุ่มรอต่อแบบกฎข้อ 71 (refresh ที่ 5 วินาที, `payment-session-pending-error` ที่ 10 วินาที) โดยนับจากเวลาที่เก็บไว้ — remount ไม่เริ่มนับใหม่ (เลย 5 วินาทีแล้วไม่ refresh ซ้ำ)
     (b) ค่าถูกล้างเมื่อ: ไปขั้น review แล้ว, ลูกค้าเลือกวิธีอื่น (`setPaymentMethod` — แบบเดิม), ออกจากขั้น payment (กด "แก้ไข" ขั้นอื่น — review #310 เดิม), action ล้ม หรือหมดเวลา 10 วินาที
          → ไม่ดึงลูกค้ากลับไป review ทีหลัง และไม่ push ซ้ำ
     (c) คงพฤติกรรมเดิม: `Elements` key ตามกฎข้อ 75c (บัตร = client secret, พร้อมเพย์ = provider), `retainOnEmpty` ของ PAY-27a, state พร้อมเพย์ของ CORE-52 — **ห้าม**แก้ด้วยการเปลี่ยนเงื่อนไขสลับ
          wrapper/key (จุด remount คงเดิม แก้ที่ตำแหน่งของ state); ตัวเลือกที่แสดงหลัง remount = วิธีที่ลูกค้าเลือก (กฎข้อ 173b — holder เดียวกัน)

### Acceptance criteria (รอบ 56)
- ☑ AC-235 (CORE-105 #725, กฎข้อ 166a) e2e `e2e/core-105-cart-row-long-title.spec.ts` (prod build, 375×812 + 390×844, สินค้าที่ title เป็นคำเดียว ≥ 60 ตัวอักษร ไม่มีช่องว่าง — สร้างผ่าน admin API ใน test แล้วลบใน `finally`) ขั้น review ของ checkout:
  `product-unit-price` ใน `items-table` มี `getBoundingClientRect().right` ≤ ความกว้าง viewport และ ≤ right ของ `items-table`, `document.documentElement.scrollWidth` ≤ viewport (**ล้มบน develop**); `product-title` สูง > 1 บรรทัด (ตัดในเซลล์);
  e2e เดิม `core-47-cart-375-long-title`, `core-66-checkout-preview-unit-price`, `sfui-24c-line-rows`, `fs-34-split-rows` ผ่าน
- ☑ AC-236 (CORE-105 #725, กฎข้อ 166b) unit Vitest render `Item` ของจริง (Select ของ shadcn จริง, mock `updateLineItem` เป็น promise ที่ค้าง): เลือกจำนวนใหม่ → `product-select-button` `disabled` (และ `data-disabled`) ระหว่างรอ (**ล้มบน develop**);
  resolve สำเร็จ/ล้ม → ใช้ได้อีก และ error เดิมแสดงตามกฎข้อ 106; e2e ทุก spec ที่อ้าง `product-select-button` ผ่าน (grep — เช่น `sfui-16-select`, `sfui-3c-select`, `core-44-cart-summary-qty`, `core-48-cart-insufficient-stock`, `core-72-cart-count-no-flash`, `fs-21-customer-limit`, `fs-34-split-rows`)
- ☑ AC-237 (CORE-106 #723, กฎข้อ 167) unit Vitest render `CartTotals`: `shippingPending` → `cart-shipping` ข้อความ = `SHIPPING_PENDING_TEXT` (import; อักษรไทย), ไม่มี "฿0", `data-value="0"`, `data-pending="true"`;
  มี shipping method ยอด 0 → "฿0"; digital-only ไม่มีค่าส่ง → ไม่มี `cart-shipping`; ไม่ส่ง prop (order) → จำนวนเงินเดิม; unit ของ `summary.tsx`/`checkout-summary` ส่ง prop ตามกฎข้อ 167a;
  e2e `e2e/core-106-shipping-pending.spec.ts` (prod build, 1280 + 375): ลูกค้ามี cart สินค้าจัดส่งที่ยังไม่มีวิธีจัดส่ง → `/th/cart` และ `/th/checkout?step=address`: `cart-shipping` ข้อความ = `SHIPPING_PENDING_TEXT` (**ล้มบน develop** — "฿0");
  เลือกวิธีจัดส่งแล้ว (ขั้น review) → `cart-shipping` = ราคา option (สูตร AC-156 เดิม); e2e ที่อ่าน `cart-shipping` (`core-26`, `core-57`, `core-60`, `core-64`, `sfui-24a`, `sfui-24d`, `ev-7d`) ผ่าน
- ☑ AC-238 (CORE-107 #720, กฎข้อ 168) e2e `e2e/core-107-long-email.spec.ts` (prod build; cart email ยาว ≥ 50 ตัวอักษรก่อน "@" ไม่มีช่องว่าง + `@example.com`, manual payment):
  (ก) order-completed ที่ 390×844 และ 375×812: `shipping-contact-summary` ไม่ซ้อนทับ `shipping-method-summary` (กล่องไม่ intersect), `scrollWidth` ≤ viewport, `order-email` อยู่ภายในความกว้างของ container (**ล้มบน develop**);
  (ข) checkout ขั้น review ที่ 1024×768: ใน `shipping-contact-email` ช่วงข้อความ "example.com" อยู่บรรทัดเดียว — นับค่า `top` (ปัดเศษ) ที่ไม่ซ้ำของ `Range.getClientRects()` = 1 (ไม่ใช่จำนวน rect ซึ่ง `<wbr>`/text node แยกได้หลาย rect บนบรรทัดเดียว — review #720) (ไม่ถูกตัดกลางคำ) (**ล้มบน develop**) และ `textContent` เท่ากับอีเมลเดิมตรงตัว;
  e2e เดิมที่อ้าง `shipping-contact-summary`/`order-email`/`shipping-address-summary` ผ่าน (`core-38-mobile-layout`, `sfui-5d-account-order`, `thai-ui-checkout` ฯลฯ)
- ☑ AC-239 (CORE-108 #724, กฎข้อ 169a) unit Vitest `refinementLabel`: `Default option:Default option value` → `DEFAULT_OPTION_CHIP_LABEL` (**ล้มบน develop**), `Default option:แดง` → "Default option: แดง", `ขนาด:M` → "ขนาด: M";
  e2e `/th/store?product[refinementList][option_values][0]=Default option:Default option value` (route mock ของ search response แบบ AC-77 spec 09): `remove-refinement` มีข้อความ = `DEFAULT_OPTION_CHIP_LABEL` (อักษรไทย) และไม่มีข้อความ "Default option"; กดแล้ว chip หาย
- ☑ AC-240 (CORE-108 #724, กฎข้อ 169b/c) unit Vitest render `Pagination` และ `SearchPagination` ของจริง: คลิกพร้อม `metaKey`/`ctrlKey`/`shiftKey` หรือปุ่มกลาง → `defaultPrevented` = false และไม่เรียก `router.push`/`refine` (**ล้มบน develop**); คลิกธรรมดา → preventDefault + เรียก 1 ครั้ง;
  e2e `/th/store` ≥ 2 หน้า (route mock แบบ AC-189): ctrl+click (`modifiers: ["ControlOrMeta"]`) ลิงก์หน้า 2 → เกิดหน้าใหม่ (`context.waitForEvent("page")`) ที่ URL มีพารามิเตอร์หน้า 2 และหน้าเดิมยังอยู่หน้า 1;
  `/th/account/vouchers` (> 20 ใบ — fixture ของ `ev-7e-vouchers-partner`): `vouchers-pagination` มี `data-slot="pagination"`, `vouchers-next` ไม่มี class `underline` และข้อความอักษรไทย; e2e `ev-7e-vouchers-partner`, `core-68-orders-pagination`, `core-92-overview-pagination`, `core-98-search-pagination-focus`, `sfui-19c-search-pagination`, `sfui-19d-refinements`, `core-93-label-chip` และ unit `ev-7e-vouchers-page.test.ts` ผ่าน
- ☑ AC-241 (**r74 แทนด้วย spec 03 AC-603 — FS-N4 ลบ `e2e/core-109-flash-label-one-line.spec.ts`**) (CORE-109 #711, กฎข้อ 170) e2e (ต่อใน `e2e/fs-41-card-sold-out-muted.spec.ts` หรือไฟล์ใหม่ `e2e/core-109-flash-label-one-line.spec.ts`) แคมเปญ sold_out → การ์ด collection ที่ 375×812 และ 390×844:
  `flash-card-sold-out` สูง ≤ line-height + padding บน/ล่าง + 1px (บรรทัดเดียว) (**ล้มบน develop** — 2 บรรทัด) และ right ≤ right ของ `product-wrapper`; สี/ข้อความตาม AC-48 ของ spec 03 เดิม;
  `sfui-21-consistency.unit.spec.ts`, `flash-sale-fs16`, `fs-33-pdp-regular-price` ผ่าน
- ☑ AC-242 (CORE-110 #722, กฎข้อ 171) unit Vitest render `Overview` + page `account/@dashboard/page.tsx` (mock `listOrders` throw / GB-8 null): (ก) `listOrders` ล้ม + GB-8 = 0 → ไม่มี `no-orders-message`, มี `overview-orders-error` ข้อความ (ก) (**ล้มบน develop**);
  (ข) `[]` + GB-8 ล้ม → `overview-orders-error` ข้อความ (ข) + `overview-orders-view-all` (**ล้มบน develop** — ส่วนว่าง); (ค) มี order + GB-8 ล้ม → รายการ ไม่มี error; (ง) `[]` + GB-8 = 0 → `no-orders-message` เดิม; ข้อความทั้งสองมีอักษรไทย;
  AC-195 (CORE-98) เดิมผ่าน
- ☑ AC-243 (CORE-111 #727, กฎข้อ 172) e2e ต่อใน `e2e/core-104-add-to-cart-return.spec.ts` (ก): หลัง login กลับ PDP → `product-quantity-select` `data-value="2"` (**ล้มบน develop** — "1"); reload → "1" (ใช้ครั้งเดียว);
  unit Vitest helper ของการจำ: เกิน 30 นาที/สินค้าอื่น/variant อื่น/ค่าเกินช่วง → ไม่ใช้, อ่านแล้วลบ, `sessionStorage` throw → 1; e2e `core-24-pdp-quantity`, `sfui-16-select` ผ่าน
- ☑ AC-244 (CORE-112 #717, กฎข้อ 173) unit Vitest render ขั้น payment ของจริง (`RadioGroup` ของ shadcn จริง — ไม่ mock; mock `initiatePaymentSession` เป็น promise ที่ควบคุมได้, fake timers):
  ระหว่าง `renewSession` รอผล → radio ทุกตัว `disabled`/`data-disabled` (**ล้มบน develop**); ผล ok + cart ยังไม่ refresh → ยัง disabled; rerender ด้วย session ใหม่ → ใช้ได้; ครบ 10 วินาทีไม่มา → ใช้ได้;
  เลือก manual หลังเลิกรอ แล้ว rerender ด้วย cart ที่มี session บัตรใหม่ → `aria-checked` อยู่ที่ manual (builder แนบผลบน develop ใน PR); e2e `core-19f*`, `pay-14-stale-session`, unit Vitest `src/pay-16-*.test.ts`, `core-89-payment-summary-mobile`, `sfui-3d-payment` ผ่าน
- ☑ AC-245 (CORE-113 #714, กฎข้อ 174) unit Vitest render `CartButton` (mock `headers` มี host, cookie cart, `retrieveCart`): เรียก `retrieveCart` ด้วย `{ fresh: true }` (**ล้มบน develop**); `retrieveCart` คืน `null` (401/อ่านไม่ได้) → `CartDropdown` ได้ `cart` = `undefined`;
  e2e `core-97-nav-cart`, `core-72-cart-count-no-flash`, `core-91-cart-dropdown-known`, `core-77-cart-label-error`, `core-19a-nav-cart-search` ผ่าน (ฉากจริง "token เดิมถูกปฏิเสธหลัง restart backend" ทำซ้ำใน e2e ไม่ได้ — ใช้ unit + qa ด้วยมือบน prod build: เปลี่ยน JWT secret ของ backend แล้ว restart)
- ☑ AC-246 (CORE-114 #731, กฎข้อ 175) e2e `e2e/core-114-continue-after-remount.spec.ts` (prod build; ต้องมี Stripe key แบบ `core-19f` — `HAS_STRIPE_UI`; ลูกค้าใหม่ + `checkoutToPayment`):
  (ก) เลือกบัตร (`payment-option-pp_stripe_stripe`) → รอ cart มี session บัตร (`cartPaymentState`) → เลือก manual (`payment-option-pp_system_default`) → คลิก `submit-payment-button` **ครั้งเดียว**
      → URL มี `step=review` ภายใน 10 วินาทีและเห็น `submit-order-button` (แบบ `continueToReview` — ห้ามคลิกซ้ำ) (**ล้มบน develop** `c6fd510f` — ค้างที่ `step=payment` > 20 วินาที);
      `payment-method-summary` = title ของ `pp_system_default` ใน `paymentInfoMap` ("ชำระเงินแบบแมนนวล"), cart มี session `[pp_system_default]` เท่านั้น, ไม่มี `payment-session-pending-error`;
  (ข) เหมือน (ก) แต่เริ่มจากพร้อมเพย์ (`payment-option-pp_stripe-promptpay_stripe` → รอ `submit-payment-button` enabled) → manual → คลิกครั้งเดียว → review ภายใน 10 วินาที (**ล้มบน develop**);
  (ค) manual → review (คลิกครั้งเดียว) → "แก้ไข" กลับขั้น payment → เลือกบัตร → `fillCard` 4242… → คลิกครั้งเดียว → review ภายใน 10 วินาที,
      `payment-method-summary` = "บัตรเครดิต/เดบิต", cart มี session `[pp_stripe_stripe]` (regression guard ของทิศ `<div>` → `StripeWrapper`);
  unit Vitest render `Payment` ของจริงภายใต้ holder ของ CORE-112 (`RadioGroup` ของ shadcn จริง; mock `initiatePaymentSession` ok, `useRouter`, fake timers) จำลอง remount ด้วย `key` ใหม่ของ `Payment`:
  (1) เลือก manual + คลิก Continue → remount → rerender ด้วย cart ที่มี session manual → `router.push` ถูกเรียกด้วย `step=review` 1 ครั้ง (**ล้มบน develop** — 0 ครั้ง);
  (2) remount ที่ 6 วินาทีหลัง action ok แล้ว cart ไม่มี session → ที่ 10 วินาที (นับจาก action ok) เห็น `payment-session-pending-error` และไม่ push;
  (3) ระหว่างรอ → remount → เลือกวิธีอื่น หรือ `step` ≠ `payment` → cart มี session manual → ไม่ push;
  e2e `core-19b-continue-to-review`, `core-19f-switch-payment-method`, `pay-14-stale-session`, `pay-27-promptpay-amount-changed`, `core-69-review-without-payment`, `sfui-3d-payment`,
  `core-89-payment-summary-mobile`, `thai-ui-checkout` และ unit ของ CORE-112 (AC-244) + `src/pay-16-*.test.ts` ผ่าน

### Non-functional (รอบ 56)
- CORE-113: หน้า dynamic ที่มี cookie cart ยิง `GET /store/carts/:id` แบบไม่ cache 1 ครั้งต่อการ render (แทน data cache) — ยอมรับ แลกกับไม่แสดงจำนวนเก่า (หน้า static ไม่เปลี่ยน); ทางอื่นไม่มี request เพิ่ม
- CORE-111: เก็บใน `sessionStorage` เฉพาะ id สินค้า/variant + จำนวน (ไม่มีข้อมูลส่วนบุคคล)
- CORE-114: ไม่มี request เพิ่ม (ไม่สร้าง session ซ้ำ — push ครั้งเดียวจาก cart ที่ refresh มาตามเดิม); state อยู่ใน memory ของแท็บเท่านั้น (ไม่ใช้ storage/URL)

### Test plan (รอบ 56)
| ระดับ | AC |
|---|---|
| unit Vitest (component/helper render ของจริง ตามบทเรียน PAY-16 — ไม่ mock component UI ทั้งก้อน) | AC-236, AC-237, AC-239, AC-240, AC-242, AC-243, AC-244, AC-245, AC-246 |
| e2e prod build (Playwright, ระบุ path เต็ม) + qa | AC-235, AC-237, AC-238, AC-239, AC-240, AC-241, AC-243, AC-246 (Stripe — CI `storefront-e2e`; ในเครื่องเมื่อมี key) |

TDD: ทุกข้อที่เขียน "ล้มบน develop" เขียนก่อน · regression: ก่อน push รัน e2e ทุก spec ที่อ้างหน้า/testid ที่แตะ (รายชื่อใน AC และ grep ใน `apps/storefront/e2e/`) · evidence `docs/evidence/r56/<TASK>/`

### Tasks (รอบ 56)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| CORE-112 | ☑ #717 — (กลุ่ม 1 ข้อ 5) radio ขั้น payment disabled ระหว่าง renew/รอ refresh + ไม่เด้งกลับ (กฎข้อ 173) | `modules/checkout/components/payment/index.tsx`, unit ใหม่ | ~20 LOC + ~150 test | AC-244 | PR เอกสารรอบ 56 | ✓ | `payment/index.tsx` (PAY-29 ไม่แตะ — ถ้า `usePlaceOrder` เปลี่ยน signature ตัวหลัง sync) |
| CORE-113 | ☑ #714 — (กลุ่ม 1 ข้อ 6) nav หน้า dynamic อ่าน cart สด (กฎข้อ 174) | `modules/layout/components/cart-button/index.tsx`, unit | ~3 LOC + ~60 test | AC-245 | PR เอกสารรอบ 56 | ✓ (qa ด้วยมือ restart backend) | — |
| CORE-114 | ☑ #731 — (ชำระเงิน — qa #717) Continue ขั้น payment ครั้งเดียวไป review แม้ wrapper สลับ Stripe ↔ manual จน `Payment` remount (กฎข้อ 175) | `modules/checkout/components/payment/index.tsx`, `modules/checkout/components/payment-wrapper/payment-choice.ts` (holder ของ CORE-112), unit ใหม่ `src/core-114-continue-after-remount.test.tsx`, e2e ใหม่ `e2e/core-114-continue-after-remount.spec.ts` | ~40 LOC + ~220 test | AC-246 | CORE-112 (#717) | ✓ | `payment/index.tsx`, `payment-choice.ts` กับ CORE-112 (เริ่มหลัง #717 merge — ไม่ขนาน); PAY-29 ถ้าเปลี่ยน `usePlaceOrder` ตัวหลัง sync |
| CORE-105 | ☑ #725 — (ข้อ 7, 16) แถวสินค้า: ชื่อยาวใน preview ไม่ดันราคา + Select จำนวน disabled ระหว่างอัปเดต (กฎข้อ 166) | `modules/cart/components/item/index.tsx`, unit + e2e ใหม่ | ~10 LOC + ~180 test | AC-235, AC-236 | PR เอกสารรอบ 56 | ✓ | — |
| CORE-106 | ☑ #723 — (ข้อ 15) "ค่าจัดส่ง: คำนวณในขั้นถัดไป" ก่อนเลือกวิธีจัดส่ง (กฎข้อ 167) | `modules/common/components/cart-totals/index.tsx`, `modules/cart/templates/summary.tsx`, `modules/checkout/templates/checkout-summary/index.tsx`, unit (`src/sfui-24a-cart-totals.test.ts` เพิ่มเคส) + e2e ใหม่ | ~25 LOC + ~150 test | AC-237 | PR เอกสารรอบ 56 | ✓ | — |
| CORE-107 | ☑ #720 — (ข้อ 8) อีเมลยาวไม่ล้น/ไม่ตัดกลางโดเมน (กฎข้อ 168) | `modules/order/components/{shipping-details,order-details}/index.tsx`, `modules/checkout/components/addresses/index.tsx`, component อีเมลใหม่ใน `modules/common/components/`, e2e ใหม่ | ~45 LOC + ~150 test | AC-238 | PR เอกสารรอบ 56 | ✓ | — |
| CORE-108 | ☑ #724 — (ข้อ 10, 14) chip "Default option" + ctrl/cmd-click เลขหน้า + vouchers ใช้ Pagination ของ shadcn (กฎข้อ 169) | `modules/store/components/{store-refinements/{current-refinements,option-refinements}.tsx, pagination/index.tsx, store-hits/pagination.tsx}`, `app/[countryCode]/(main)/account/@dashboard/vouchers/page.tsx`, helper ใหม่ `lib/util/` (+ test), unit (+ `ev-7e-vouchers-page.test.ts`), e2e | ~70 LOC + ~220 test | AC-239, AC-240 | PR เอกสารรอบ 56 | ✓ | — |
| CORE-109 | ☑ #711 — (ข้อ 9) ป้าย `flash-card-sold-out` บรรทัดเดียวบนมือถือ (กฎข้อ 170) | `modules/products/components/flash-sale/index.tsx` (`CardFlashView`), `modules/products/components/product-preview/index.tsx`, (`store/components/store-hits/index.tsx` ถ้ากล่องราคาเป็นของตัวเอง), e2e | ~5 LOC + ~60 test | AC-241 | PR เอกสารรอบ 56 | ✓ | `flash-sale/index.tsx`, `product-preview` กับ FS-43/FS-44 (spec 03) — **owner 2026-12-02: CORE-109 แยกเป็น task เอง ทำได้ทันที**; FS-43/FS-44 ที่ชนไฟล์ sync ตามหลัง |
| CORE-110 | ☑ #722 — (ข้อ 11) overview: `listOrders`/GB-8 ล้ม ไม่บอก "ยังไม่มีคำสั่งซื้อ"/ไม่ว่างเงียบ (กฎข้อ 171) | `modules/account/components/overview/index.tsx`, `app/[countryCode]/(main)/account/@dashboard/page.tsx`, unit | ~20 LOC + ~100 test | AC-242 | PR เอกสารรอบ 56 | ✓ | — |
| CORE-111 | ☑ #727 — (ข้อ 13) จำนวนบน PDP คงค่าหลัง login แล้วกลับหน้าสินค้า (กฎข้อ 172) | `modules/products/components/product-actions/index.tsx`, helper ใหม่ `lib/util/` (+ test), e2e `core-104-add-to-cart-return.spec.ts` | ~40 LOC + ~120 test | AC-243 | PR เอกสารรอบ 56 | ✓ | `product-actions/index.tsx` — FS-42–44 ไม่แตะ (ถ้าแตะภายหลัง ตัวที่ merge ทีหลัง sync) |

ลำดับ (owner 2026-12-02 — ขนาน): กลุ่มชำระเงิน PAY-29, PAY-30, PAY-31 (spec 06), CORE-112, CORE-113 นำ · FS-42→43→44 (spec 03) ขนานไป · ที่เหลือ CORE-105, CORE-106, CORE-107, CORE-108, CORE-109, CORE-110, GB-34 (spec 04), CORE-111 ตามมา (CORE-109 ทำได้ทันที) ·
ทุกตัวขนานกันได้ (∥) — ไม่มีไฟล์ร่วมกันใน spec 01 รอบ 56; ไฟล์ร่วมข้าม spec: ดูคอลัมน์ "ชนไฟล์" และ spec 06 รอบ 56 · CORE-114 หลัง CORE-112 (#717) merge (ไฟล์เดียวกัน + ใช้ holder ของ CORE-112) — ∥ กับ task อื่นของรอบ 56

### Open questions (รอบ 56)
none — คำตัดสินของ planner (แก้ได้ถ้า owner ไม่เห็นด้วย): (1) chip ของ deep link "Default option" แสดง "สินค้าที่ไม่มีตัวเลือก" (ยังลบได้) แทนการซ่อน chip/ลบตัวกรองเอง — ลูกค้ายังรู้ว่ามีตัวกรองอยู่;
(2) "คำนวณในขั้นถัดไป" ใช้ข้อความเดียวรวมถึงขั้น delivery ก่อนเลือก (ข้อความ owner); (3) จำนวนบน PDP จำด้วย `sessionStorage` ต่อแท็บ 30 นาที (ไม่แตะ URL ของ AC-209);
(4) nav หน้า dynamic อ่าน cart แบบไม่ cache (+1 request ต่อการ render หน้า dynamic ที่มี cookie cart); (5) vouchers คงรูปปุ่มก่อน/ถัดไป (ไม่เปลี่ยนเป็นเลขหน้า) เพื่อคง testid/e2e เดิม;
(6) CORE-114 แก้ด้วยการย้าย state "ไปต่อเมื่อ session มา" ขึ้นไปที่ holder ของ CORE-112 ไม่ใช่เลิกสลับ `Elements` ↔ `<div>` (การสลับ/key จำเป็นตามกฎข้อ 75c, CORE-52, PAY-27a)

## Follow-up รอบ 58 — error ของปุ่มลบดันคอลัมน์ราคาใน `/cart` (2026-12-07 — owner สั่ง)
Status: accepted (owner 2026-12-07 สั่งแก้) · ที่มา: qa #716 / builder CORE-105 — ยังจริงบน v0.7.0 · ต่อจากกฎข้อ 175; AC-293 (AC-291–292 = spec 06, AC-294–295 = spec 09)
Goal (owner's words): `/cart` ที่ 1280 ข้อความ `cart-item-remove-error` ต้องไม่ดันคอลัมน์ราคาออกขอบ
Out of scope: cart dropdown, `items-table` ของ checkout, `product-error-message`

สาเหตุ: `modules/cart/components/item/index.tsx:150` กล่องปุ่มลบ + จำนวนเป็น `w-max max-w-full` และ `DeleteButton` ใช้ `contents!` ทำให้ `FieldError` (`basis-full`,
`modules/common/components/delete-button/index.tsx:86`) เป็น flex item ของกล่อง → กล่องกว้างเท่าข้อความบรรทัดเดียว และ `max-w-full` (เปอร์เซ็นต์) ไม่จำกัดความกว้างขั้นต่ำของเซลล์ตาราง

### What Medusa already gives us (รอบ 58)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| แถวตะกร้า/ข้อความ error | `Table`, `FieldError` ของ shadcn | ใช้ตามเดิม — แก้ className ของผู้ใช้เท่านั้น |

### Data model / Workflows / API routes
none

### Business rules (รอบ 58)
176. (CORE-115) `/cart` (`type="full"`): ข้อความ error ของปุ่มลบทุกความยาวตัดบรรทัดภายในคอลัมน์จำนวน — ตารางไม่ล้น container และคอลัมน์ราคาอยู่ในตาราง
     - แนวที่เสนอ: จำกัดกล่องด้วยความกว้างคงที่ที่ ≥ small (เช่น `small:max-w-64`) และคง `max-w-full` ที่ < small
     - คงเดิม: ไม่มี error กล่องกว้าง 112px (core-42); ข้อความสั้น `REMOVE_FAILED_MESSAGE` สูง ≤ 2 บรรทัดและไม่ทับปุ่ม (AC-100)
177. (CORE-116; owner 2026-12-07 — review #766; บั๊กเดิมของ CORE-52 กฎข้อ 110e; คู่กับ spec 09 กฎ 112) ช่อง `shipping_address.*` และ `email` ของฟอร์มที่อยู่ใน checkout ตามค่าที่บันทึกใน cart
     เมื่อ cart เปลี่ยนจากอีกแท็บขณะ `Addresses` ยัง mount อยู่ (`edit-address-button`/ย้อนกลับ ไม่ mount ใหม่ — Next 16.3.8):
     - สาเหตุ: `shipping-address/index.tsx:105-116` sync เฉพาะเมื่อ `ShippingAddress` mount อยู่ และ `lastSavedKey` เริ่มจากค่าปัจจุบันทุกครั้งที่ mount — ตอนฟอร์มปิด (ไม่ mount) cart เปลี่ยนเป็น B แล้ว
       เปิดฟอร์มใหม่ `ShippingAddress` mount ด้วย key = B จึงไม่ `setValue` ขณะที่ฟอร์มของ `Addresses` ยังถือ A
     - `digitalOnly` (ไม่มีช่อง shipping — EV-7c): ข้ามการ sync ช่อง shipping, sync เฉพาะอีเมล (ช่องอีเมลอยู่ใน `BillingAddress` ของฟอร์ม digital-only)
     - แนวที่เสนอ: ย้ายการ sync (ที่อยู่จัดส่ง + อีเมล) ไปที่ `Addresses` ซึ่ง mount ตลอด แบบเดียวกับ billing ของ SFUI-28 (กฎ 112 spec 09) — กติกาเดิมของ 110e คงไว้: cart refresh ที่ค่าเดิม (object ใหม่) ไม่ทับค่าที่ผู้ใช้พิมพ์ค้าง;
       ค่าที่เลือกจากที่อยู่ที่บันทึกไว้ (`AddressSelect`) ยังทำงานเดิม
     - เลือก spec 01 (ไม่ใช่ spec 09) เพราะเป็นพฤติกรรมของกฎ 110e ที่นี่ และหัวข้อรอบ 58 ของ spec 01 มีตาราง task อยู่แล้ว; กฎ 112 ของ spec 09 ยังเป็นของ billing
     - กฎนี้และกฎ 112 คุมเฉพาะค่าในช่อง — checkbox `same_as_billing` อยู่ในกฎข้อ 178
178. (CORE-117; owner 2026-12-07 — qa #771 O-1; คู่กับกฎ 177 และ spec 09 กฎ 112) checkbox `same_as_billing` (`billing-address-checkbox`) ของฟอร์มที่อยู่ใน checkout
     ตามสถานะที่บันทึกใน cart เมื่อสถานะนั้นเปลี่ยนขณะ `Addresses` ยัง mount อยู่:
     - สถานะที่บันทึก = สูตรเดียวกับ `defaultValues` (ทำแล้วใน #773 เป็นฟังก์ชัน local `savedSameAsBilling(cart)` ใน `addresses/index.tsx` — ไม่ export): มีทั้ง `cart.shipping_address` และ `cart.billing_address` → `compareAddresses(shipping, billing)`
       (เทียบ 10 field รวม `phone`, null = "") ไม่มีอย่างใดอย่างหนึ่ง → `true` — ใช้ฟังก์ชันเดียวทั้ง `defaultValues` และการ sync
     - sync เฉพาะเมื่อสถานะที่บันทึกเปลี่ยน (`true`↔`false`) แบบ ref ของกฎ 112/177: cart refresh ที่สถานะเดิม (เช่น ใส่/ลบโค้ดส่วนลด, อีกแท็บบันทึกที่อยู่ใหม่โดยสถานะคงเดิม)
       ไม่ทับการติ๊ก/เลิกติ๊กที่ผู้ใช้ทำค้างไว้
     - ข้อเท็จจริง Next 16.3.8 (กฎ 112 spec 09): บันทึก (redirect ไป `step=delivery`) → `Addresses` mount ใหม่ (`defaultValues` คำนวณจาก cart ใหม่อยู่แล้ว);
       `edit-address-button` (`router.push`) และ back → **ไม่** mount ใหม่ — บั๊กเกิดในกรณีนี้: checkbox ค้างค่าเดิม (เช่น ติ๊ก) ขณะ cart มี billing แยก → บันทึกต่อ = billing ถูกทับด้วยที่อยู่จัดส่งเงียบๆ
     - effect อยู่ใน `Addresses` (checkbox อยู่ใน `ShippingAddress` ที่ mount เฉพาะตอนฟอร์มเปิด) ถัดจาก effect ของกฎ 112/177; ค่าในช่อง billing มาจากกฎ 112 (ไม่แตะ)
     - สรุปที่อยู่ตอนฟอร์มปิด (`billing-address-summary` ใช้ `sameAsBilling` จากฟอร์ม) จึงตาม cart ด้วย
     - `digitalOnly` (EV-7c): ไม่มี checkbox → ข้าม sync นี้
     - ยอมรับ: อีกแท็บเลิกติ๊กแต่กรอก billing เท่ากับที่อยู่จัดส่งทุก field → สถานะที่บันทึก = `true` → checkbox ติ๊ก (เหมือนตอน mount ใหม่)
     - ไม่เปลี่ยน `setAddresses`/schema

### Acceptance criteria (รอบ 58)
- ☑ AC-293 (CORE-115 #764, กฎข้อ 176) e2e `e2e/core-115-remove-error-width.spec.ts` (prod build, 1280×720, 1024×768, 375×812): `/th/cart` กดลบโดย server action ตอบ 500
  (helper เดียวกับ `core-19c`) แล้วแทนข้อความของ `cart-item-remove-error` ด้วย `CART_EDIT_PAID_MESSAGE` (import — ข้อความยาวสุดของทางนี้; ใช้ตรวจ layout):
  `[data-slot=table-container]` มี `scrollWidth ≤ clientWidth`, `right` ของ `product-unit-price` ≤ `right` ของ container, หน้าไม่เลื่อนแนวนอน (**ล้มบน develop** ที่ 1280)
- ☑ AC-298 (CORE-116 #771, กฎข้อ 177) e2e ต่อใน `e2e/sfui-26f-checkout-field-errors.spec.ts` (ถัดจาก AC-295 ที่ราว `:217-260`; prod build; ใช้ `openCheckout`/`fill` เดิม):
  แท็บแรกบันทึกที่อยู่ A (ติ๊ก `same_as_billing`) → แท็บที่สองบันทึก B (`other = await context.newPage()` แบบ AC-295) → แท็บแรกกด `edit-address-button` (ไม่ reload) →
  `shipping-first-name-input`, `shipping-last-name-input`, `shipping-address-input`, `shipping-address-2-input`, `shipping-city-input`, `shipping-province-input`, `shipping-postal-code-input` = ค่า B
  (**ล้มบน develop** — ค้างเป็น A) และ `shipping-email-input` = อีเมลที่บันทึกล่าสุด (ให้แท็บสองบันทึกอีเมลต่างจากแท็บแรกเพื่อให้ assert ได้); ไม่ reload หน้า (นับ `framenavigated`/`loads` แบบ AC-295);
  กรณีควบคุม: พิมพ์ค้างในช่องจัดส่งแล้ว cart refresh ด้วยค่าเดิม (ใส่โค้ดส่วนลด) → ค่าที่พิมพ์ไม่ถูกทับ (กฎ 110e เดิม — `core-4j-checkout-discount-address` ผ่าน);
  เคส digital-only (cart เฉพาะสินค้า digital): แท็บสองบันทึกอีเมลใหม่ → แท็บแรกเปิดแก้ไข → `billing-email-input` = อีเมลใหม่ และไม่มีช่อง shipping ให้ assert (ไม่ error จาก sync ช่อง shipping);
  AC-295 และ unit `src/core-52-address-form-state.test.ts` ผ่าน
- ☑ AC-299 (CORE-117 #773, กฎข้อ 178) e2e ต่อใน `e2e/sfui-26f-checkout-field-errors.spec.ts` (ถัดจาก AC-298; prod build; ใช้ `openCheckout`/`fill`/`SHIPPING` เดิม;
  แท็บสอง = `context.newPage()` แบบ AC-295; ใส่โค้ดส่วนลด = `add-discount-button` → `discount-input` → `discount-apply-button` แล้วรอ `discount-row` แบบ `core-4j-checkout-discount-address`;
  สถานะ checkbox ตรวจด้วย `aria-checked` ของ `billing-address-checkbox`; รันทั้ง 1280×720 และ 375×812; ไม่ reload หน้า — นับ `load` แบบ AC-298):
  (a) แท็บแรกบันทึก A แบบติ๊ก → แท็บสองเลิกติ๊ก กรอก billing C (ต่างจาก A) บันทึก → แท็บแรกกด `edit-address-button` → `aria-checked="false"`,
      `billing-first-name-input` … `billing-postal-input` = C (**ล้มบน develop** — ยังติ๊ก)
  (b) กลับทิศ: แท็บแรกบันทึกแบบเลิกติ๊ก (billing C) → แท็บสองติ๊กแล้วบันทึก → แท็บแรกกดแก้ไข → `aria-checked="true"` และไม่มี `billing-first-name-input` (**ล้มบน develop**)
  (c) cart refresh ตอนฟอร์มปิด: แท็บแรกบันทึก A แบบติ๊ก (อยู่ `step=delivery`) → แท็บสองเลิกติ๊กบันทึก C → แท็บแรกใส่โค้ดส่วนลด → `billing-address-summary` มีชื่อของ C
      (ไม่ใช่ข้อความ "ใช้ที่อยู่เดียวกับ…") → กดแก้ไข → `aria-checked="false"` (**ล้มบน develop**)
  (d) กรณีควบคุม (cart refresh สถานะเดิมไม่ทับ): ที่ `step=address` หลังบันทึกแบบติ๊ก ผู้ใช้เลิกติ๊ก (ไม่บันทึก) → ใส่โค้ดส่วนลด → ยัง `aria-checked="false"` และ `billing-first-name-input` มองเห็น;
      กลับกัน หลังบันทึกแบบเลิกติ๊ก ผู้ใช้ติ๊ก (ไม่บันทึก) → ใส่โค้ด → ยัง `aria-checked="true"`
  AC-295, AC-298, `core-4j-checkout-discount-address`, unit `src/core-52-address-form-state.test.ts` และ `src/core-116-shipping-sync.test.ts` ผ่าน

### Test plan (รอบ 58)
e2e + qa: AC-293 · regression: `core-19c-delete-button-error`, `core-42*`, `core-47-cart-375-long-title`, `core-105-cart-row-long-title`, `sfui-21d-alert`,
`sfui-24c-line-rows`, `core-14g-action-stale-jwt`, `fs-34-split-rows` + grep `product-delete-button` ใน `e2e/`
· CORE-117: AC-299 (โค้ดส่วนลดใช้ `createPromotion` จาก `e2e/support/promotion.ts` (#773 ย้ายจาก local ของ `core-4j`) + ลบใน `finally`) · regression: AC-266/295/298 ทั้งไฟล์ `sfui-26f-checkout-field-errors`, `core-4j-checkout-discount-address`
+ grep `billing-address-checkbox`/`addresses-section` ใน `e2e/` · unit `src/core-117-same-as-billing-sync.test.ts`: สูตรสถานะที่บันทึก (shipping/billing null, ต่างกันแค่ `phone`, null = "")

### Tasks (รอบ 58)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends |
|----|------|------|------|----|---------|
| CORE-115 | ☑ #764 — error ของปุ่มลบไม่ดันคอลัมน์ราคา (กฎข้อ 176) | `modules/cart/components/item/index.tsx`, e2e ใหม่ | ~3 LOC + ~80 test | AC-293 | PR เอกสารรอบ 58 |
| CORE-116 | ☑ #771 — ช่อง shipping/อีเมลของ checkout ตาม cart ที่บันทึกล่าสุดเมื่อเปลี่ยนจากอีกแท็บ (กฎข้อ 177; owner 2026-12-07, review #766) | `modules/checkout/components/{addresses,shipping-address}/index.tsx`, unit `src/core-116-shipping-sync.test.ts`, `e2e/sfui-26f-checkout-field-errors.spec.ts` (evidence: REPORT + screenshot `ac298-*.png` ของ qa ที่ `docs/evidence/r58/CORE-116/`; screenshot ที่ e2e AC-298 บันทึกเมื่อ `E2E_SAVE_EVIDENCE=1` ไปลง `docs/evidence/storefront-forms-r57/SFUI-26f/` ตาม `evidenceTarget` ระดับไฟล์ — ไม่ย้าย) | ~25 LOC + ~90 test | AC-298 | SFUI-28 ☑ (merge แล้ว — ใช้รูปแบบ sync ใน `Addresses`) |
| CORE-117 | ☑ #773 — checkbox `same_as_billing` ของ checkout ตามสถานะที่บันทึกใน cart เมื่อเปลี่ยนจากอีกแท็บ (กฎข้อ 178; owner 2026-12-07, qa #771 O-1) | `modules/checkout/components/addresses/index.tsx` (+ `shipping-address/index.tsx` เฉพาะ comment), unit `src/core-117-same-as-billing-sync.test.ts`, `e2e/sfui-26f-checkout-field-errors.spec.ts`, `e2e/support/promotion.ts` (ย้าย `createPromotion` จาก `core-4j`) | ~20 LOC + ~150 test | AC-299 | CORE-116 ☑ (#771) |

∥ กับ PAY-32, SFUI-27, SFUI-28 (ไม่มีไฟล์ร่วม) · evidence `docs/evidence/r58/{CORE-115,CORE-116,CORE-117}/` — screenshot ของ describe AC-299 ลง `r58/CORE-117/`
(override `evidenceTarget` ใน describe); AC-298 ใช้ `evidenceTarget` ระดับไฟล์ (`storefront-forms-r57/SFUI-26f`) ดูแถว CORE-116

### Open questions (รอบ 58)
none

## Follow-up รอบ 59 — บั๊ก UI ที่ลูกค้าเห็นจาก backlog (2026-12-08 — owner อนุมัติ)
Status: accepted (owner 2026-12-08 อนุมัติขอบเขตรอบ 59) · ที่มา: backlog "ปิดรอบ 56" (qa #715 N1, qa CORE-107, qa #724) และ "ปิดรอบ 58" (CORE-115 #764) — ยังจริงบน `7a03a758` ·
ต่อจากกฎข้อ 178; AC-303–305 (AC-300–302 = spec 09, AC-306–307 = spec 06, AC-308–310 = spec 02)
Goal (owner's words): แก้ข้อที่ลูกค้าเห็น — notice `session_expired` ถูก header บัง, ราคาหลักแสนล้นใน `/cart` ที่ 1024, vouchers `?page=` เกินหน้าสุดท้าย
Out of scope: `edit-address-button` เลยขอบขวา `addresses-section` 16px (qa CORE-107) — เป็นผลของ spec 09 กฎ 84 (`-mr-4` ให้ข้อความตรงแนว ทุกความกว้าง)
ไม่ตัด/ไม่ scroll แนวนอน และที่ 1024 ช่องห่างถึงคอลัมน์สรุป 160px (`checkout/page.tsx:62` `gap-x-40`) จึงไม่มีผลที่มองเห็นนอกจาก focus ring — **✕ owner 2026-12-08 Q-R59-3 = ก ปิด ไม่แก้** ·
double-click chip ลบ 2 ตัว · notice อื่นนอกหน้า login

### สาเหตุ (path ใต้ `apps/storefront/src/`)
- CORE-118: `modules/checkout/components/payment-button/index.tsx:63` และ `promptpay-payment/index.tsx:201` `router.push` ไปหน้า login (layout `(main)` ที่มี header sticky
  `modules/layout/templates/nav/index.tsx:16` สูง 64px) จากขั้น review ที่ scroll ลงไปแล้ว → ตำแหน่ง scroll ติดไป notice (`modules/account/templates/login-template.tsx:52-67`,
  `login-session-expired-notice`/`login-payment-received-notice`) อยู่ใต้ header (qa #715 N1 — desktop)
- CORE-119: `modules/cart/components/item/index.tsx:152` กล่องปุ่มลบ + จำนวน `small:max-w-64` (256px) — ที่ 1024–1279 เมื่อมี error ของปุ่มลบ + ราคาต่อชิ้นหลักแสน ตารางเกิน container 5px (review #764)
- CORE-120: `app/[countryCode]/(main)/account/@dashboard/vouchers/page.tsx:30-36` ไม่ปัด `?page=` ที่เกินจำนวน → แสดง `vouchers-empty` "ยังไม่มีบัตรกำนัล" ทั้งที่มีบัตร
  (`orders/page.tsx:42-48` ปัดไปหน้าสุดท้ายแล้ว — กฎข้อ 126)

### What Medusa already gives us (รอบ 59)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| จำนวนบัตรกำนัลทั้งหมด | route ของเรา `GET /store/customers/me/evouchers` คืน `count` (EV-7e) | ใช้ตามเดิม + `totalPages` ของ `lib/util/pagination.ts` (ผู้ใช้ที่ 2) |
| เลื่อนหน้าให้เห็น notice | ไม่มี (Next `router.push` scroll ตาม segment) — CSS `scroll-margin-top` + `scrollIntoView` ของ browser | **custom เล็ก** ในหน้า login |
| ตารางตะกร้า | `Table` ของ shadcn | ใช้ตามเดิม — แก้ className ผู้ใช้ |

### Data model / Workflows / API routes
none

### Business rules (รอบ 59)
179. (CORE-118; qa #715 N1) หน้า login (`login-template.tsx`) ที่มี notice (`session_expired` หรือ `payment_received`): หลังโหลด/นำทางฝั่ง client เสร็จ ขอบบนของ notice อยู่ใต้ขอบล่างของ `<header>`
     ทั้งก้อน และ `elementFromPoint` กลาง notice เป็น notice นั้น — ไม่ว่าหน้าก่อนหน้า scroll ไว้เท่าใด
     - วิธี: effect ตอน mount (ใน `login-template.tsx`) เมื่อมี notice → อ่าน `getBoundingClientRect()` ของ notice กับ `<header>` แล้ว **scroll เฉพาะเมื่อ `notice.top < header.bottom`**
       (ถูกบัง) ด้วย `notice.scrollIntoView({ block: "nearest" })` + `scroll-margin-top` บน notice (ค่าเดียวกับกฎ 111 spec 09 — ~7rem) — `nearest` ไม่เลื่อนเมื่อ notice อยู่ในจอแล้ว;
       **ห้าม** `block: "start"` (ขอบบนของ notice ในเอกสาร ≥1024 = 192px, 375 = 144px (header 64 + padding ของ account layout/grid/`py-8` — review #778) → `start` + margin 112px
       จะเลื่อนหน้าลง 80/32px ทั้งที่ notice มองเห็นอยู่แล้ว)
     - ลำดับกับ Next 16.3.8 (review #778 ตรวจ `layout-router.js`): Next scroll ใน `componentDidMount` (layout phase) และไม่ scroll เมื่อขอบบนของ segment อยู่ในจอ — `useEffect` ของเรารันทีหลัง;
       ถ้าทดสอบแล้ว notice ยังถูกบัง ให้ builder รายงานก่อนเปลี่ยนวิธี; ไม่แก้ผู้เรียก `router.push` ทุกจุด (ครอบทุกทางที่มาหน้านี้)
     - ไม่ย้ายตำแหน่ง/หน้าตาของ notice; หน้า login ที่ไม่มี notice หรือ notice ไม่ถูกบัง ไม่ scroll เอง
180. (CORE-119; review #764) `/cart` (`type="full"`) ที่ `small` ถึงก่อน `medium` (1024–1279px): กล่องปุ่มลบ + จำนวนกว้างไม่เกิน 192px (`small:max-w-48 medium:max-w-64` — แทนท่อน
     "แนวที่เสนอ" ของกฎข้อ 176) — ราคาต่อชิ้นถึง 6 หลักพร้อมสตางค์ (เช่น ฿999,999.99 — review #779) + ข้อความ error ของปุ่มลบที่ยาวสุด ตารางไม่ล้น container; ≥ 1280 คง 256px; < 1024 คง `max-w-full`;
     ไม่มี error คงกว้าง 112px (core-42)
181. (CORE-120; qa #724) `/account/vouchers?page=n` ที่ `n` > จำนวนหน้า (`totalPages(count, VOUCHERS_PAGE_SIZE)`) → `redirect` ไป `/<cc>/account/vouchers?page=<หน้าสุดท้าย>`
     (หน้าสุดท้าย = 1 → ไม่มี query) แบบกฎข้อ 126; `count` = 0 กับ `?page=` > 1 → `/<cc>/account/vouchers`; `?page=` ที่ไม่ใช่จำนวนเต็มบวก → หน้า 1 ตามเดิม (`pageFromSearchParam`)
     — อ่าน `count` จากการเรียก `listCustomerEvouchers` ครั้งเดิม (ไม่เรียกเพิ่มก่อนรู้ว่าเกิน); ปุ่มก่อน/ถัดไป/testid คงเดิม (spec 02 กฎข้อ 29a)

### Acceptance criteria (รอบ 59)
- ☑ AC-303 (CORE-118 #784, กฎข้อ 179) e2e ใหม่ `e2e/core-118-login-notice-under-header.spec.ts` (prod build, 1280×720 และ 375×812; manual payment — setup แบบ `e2e/pay-29-place-order-session-expired.spec.ts`):
  ขั้น review → `window.scrollTo(0, document.documentElement.scrollHeight)` (ยืนยัน `scrollY` > 0) → `staleSession` → กด `submit-order-button` → URL มี `notice=session_expired`
  → `login-session-expired-notice` มองเห็น, `getBoundingClientRect().top` ≥ `bottom` ของ `<header>` และ `elementFromPoint` กลาง notice อยู่ใน notice (**ล้มบน develop** ที่ 1280);
  เปิด `/th/account?notice=session_expired` ตรงๆ (ไม่ scroll) → เงื่อนไขเดียวกันผ่านและ `scrollY` = 0 (ทั้ง 1280 และ 375 — notice อยู่ที่ 192/144px ไม่ถูกบัง);
  unit Vitest render `LoginTemplate` (mock `useSearchParams`, stub `getBoundingClientRect` ของ notice/header และ `scrollIntoView`): notice `top` < header `bottom` → `scrollIntoView` ถูกเรียก 1 ครั้งด้วย `{ block: "nearest" }`;
  notice `top` ≥ header `bottom` → ไม่ถูกเรียก; ไม่มี notice → ไม่ถูกเรียก; e2e เดิม `pay-29-place-order-session-expired`, `pay-29-promptpay-session-expired`, `core-102-stale-jwt-401`, `core-95-payment-received-notice` ผ่าน
- ☑ AC-304 (CORE-119 #779, กฎข้อ 180) e2e ต่อใน `e2e/core-115-remove-error-width.spec.ts` (ใช้ helper ของ AC-293): สินค้าราคา ฿999,999.99 ต่อชิ้น (สร้างใน test แล้วลบใน `afterAll`) + ข้อความ error ยาวสุด
  (`CART_EDIT_PAID_MESSAGE`) ที่ 1024×768 → `[data-slot=table-container]` `scrollWidth ≤ clientWidth`, `right` ของ `product-unit-price` ≤ `right` ของ container (**ล้มบน develop**);
  ที่ 1280 กล่องกว้าง ≤ 256px และที่ 1024 ≤ 192px (`getBoundingClientRect().width` ของ ancestor ตัวแรกของ `product-delete-button` ที่ไม่ใช่ `display: contents`); AC-293 เดิมทุกขนาดผ่าน
  (แก้ถ้อยคำตาม review #779 ให้ตรงกับ test: เดิมเขียน ฿999,999 (จำนวนเต็มไม่ล้น) และ "parent ของ `product-delete-button`")
- ☑ AC-305 (CORE-120 #781, กฎข้อ 181) unit Vitest render page `vouchers/page.tsx` (mock `listCustomerEvouchers`, `redirect` — แบบ unit ของ orders ถ้ามี): count 21 (2 หน้า) + `?page=99` → `redirect("/th/account/vouchers?page=2")`
  (**ล้มบน develop**); count 5 + `?page=3` → `/th/account/vouchers`; count 0 + `?page=2` → `/th/account/vouchers`; count 21 + `?page=2` → ไม่ redirect; `?page=abc` → หน้า 1 ไม่ redirect;
  e2e ต่อใน `e2e/ev-7e-vouchers-partner.spec.ts` (spec ที่มีบัตร > 20 ใบและ `vouchers-pagination` อยู่แล้ว — builder เลือกไฟล์นี้หรือ `core-108-pagination-chip.spec.ts` ตามข้อมูลที่มี):
  `?page=99` → URL `?page=<หน้าสุดท้าย>` และมี `voucher-card` ≥ 1 ไม่มี `vouchers-empty` (**ล้มบน develop**)

### Test plan (รอบ 59)
unit Vitest: AC-303 (unit), AC-305 · e2e prod build + qa: AC-303, AC-304, AC-305 (e2e) ·
regression CORE-118: grep `login-session-expired-notice`/`login-payment-received-notice`/`login-template` ใน `e2e/` · CORE-119: ชุด regression ของ AC-293 (Test plan รอบ 58) ·
CORE-120: grep `vouchers-` ใน `e2e/`

### Tasks (รอบ 59)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-118 | ☑ #784 — notice ของหน้า login ไม่ถูก header บังหลัง redirect จากขั้น review (กฎข้อ 179) | `modules/account/templates/login-template.tsx`, unit ใหม่, e2e ใหม่ | ~10 LOC + ~120 test | AC-303 | PR เอกสารรอบ 59 | ✓ (1280/375) |
| CORE-119 | ☑ #779 — `/cart` 1024–1279: ราคาหลักแสน + error ปุ่มลบไม่ล้นตาราง (กฎข้อ 180) | `modules/cart/components/item/index.tsx` (+ comment บรรทัด ~89 ที่ backlog #764 ระบุว่าเก่า), `e2e/core-115-remove-error-width.spec.ts` | ~2 LOC + ~60 test | AC-304 | PR เอกสารรอบ 59 | ✓ (1024/1280) |
| CORE-120 | ☑ #781 — vouchers `?page=` เกินหน้าสุดท้าย → ปัดไปหน้าสุดท้าย (กฎข้อ 181) | `app/[countryCode]/(main)/account/@dashboard/vouchers/page.tsx`, unit ใหม่, e2e vouchers เดิม | ~10 LOC + ~80 test | AC-305 | PR เอกสารรอบ 59 | ✓ (สั้น — 1 รูป) |

∥ ทุกตัว (ไม่มีไฟล์ร่วม) และ ∥ SFUI-29/30, PAY-36 · evidence `docs/evidence/r59/<TASK>/`

### Open questions (รอบ 59)
none (Q-R59-3 ตอบแล้ว = ก ปิด ไม่แก้)

## Follow-up r65 — backlog ที่ยังจริงบน develop: `?page=` มหาศาล, การชำระเงินตัดคำ, scroll หลังสมัคร (2026-12-22 — owner "ทำทั้งหมดเลย")
Status: accepted (owner 2026-12-22 — ผ่าน session หลัก) · ตรวจบน develop `f353ac08` · ต่อจากกฎข้อ 181 · AC-482–484 + AC-491 (CORE-N4 หัวข้อถัดไป) (AC-480–481 = spec 07, AC-485–486 = spec 06, AC-487–490 = spec 09)
Goal (owner's words — ผ่าน session หลัก): คัด backlog เก่าที่ยังจริงบน develop ตั้งเป็น task follow-up
ที่มา: ROADMAP backlog "ปิดรอบ 59" (qa/review #781 `?page=` > `MAX_SAFE_INTEGER`, qa #785 scrollY หลังสมัคร), "ปิดรอบ 56" (builder CORE-107 "ชำระเงินแบบแมน / นวล")
Out of scope: `?page=` ของ categories/collections/flash campaign (`parseInt` ของ starter — grid ว่าง ไม่ใช่ 500; qa FS-43 คงใน backlog) · ข้อความ "ชำระเงินแบบแมนนวล" (คงตาม CORE-4d)

### สาเหตุ (path ใต้ `apps/storefront/src/`)
- CORE-N1: `lib/util/pagination.ts:5` `pageFromSearchParam` รับเลขกี่หลักก็ได้ → `offset` เกินที่ backend รับ (`?page=99999999999999999999`) → `listCustomerEvouchers` ล้ม (route evouchers ตอบ 400) → หน้า 500/404
  ก่อนถึง redirect หน้าสุดท้ายของกฎข้อ 126/181
- CORE-N2: `modules/order/components/payment-details/index.tsx:25` คอลัมน์ `w-1/3` ที่ 390 แคบกว่าคำ `ชำระเงินแบบแมนนวล` (`lib/constants.tsx:41`) — "แมนนวล" ไม่อยู่ในพจนานุกรมตัดคำของ browser จึงตัดกลางคำ
- CORE-N3: ฟอร์มสมัคร (`modules/account/components/register`) สำเร็จแล้ว layout สลับเป็น dashboard โดยไม่มี navigation (`signup` คืน state — `lib/data/customer.ts`) → `scrollY` ค้างที่ตำแหน่งปุ่มสมัคร
  (qa #785: 375px ~705 เห็นแต่ footer) — **ยังไม่ยืนยันบน develop ด้วย e2e** (task เริ่มด้วย e2e red)

### What Medusa already gives us (r65 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| แบ่งหน้า order/voucher | `limit`/`offset` + `count` ของ Store API (และ route `GET /store/customers/me/evouchers` ของเรา) | ใช้ตามเดิม — จำกัดค่าก่อนส่ง (`pageFromSearchParam`) |
| ตัดคำไทย | — (browser) | CSS ของเรา (`whitespace-nowrap`/จัดวาง) |
| scroll หลังสมัคร | — (Next ไม่ scroll เพราะไม่ navigate) | custom เล็กใน component ของเรา |

### Data model / Workflows / API routes
none

### Business rules (r65 — spec 01)
182. (CORE-N1) `pageFromSearchParam`: page ที่เกิน `MAX_PAGE` (ค่าคงที่ในไฟล์เดียวกัน = 10000) → ใช้ `MAX_PAGE` (offset ≤ 9999 × pageSize) — หน้า orders/vouchers จึงได้ `count` แล้ว
     redirect ไปหน้าสุดท้ายตามกฎข้อ 126/181 แทน 500; ค่าที่ไม่ใช่จำนวนเต็มบวกคง → หน้า 1; ไม่แก้หน้า orders/vouchers
183. (CORE-N2) ส่วน "การชำระเงิน" ของหน้า order (`payment-details`) ทุกความกว้าง ≥ 320: ชื่อวิธีชำระ (`payment-method`) ไม่ถูกตัดกลางคำ (ทั้งชื่ออยู่บรรทัดเดียว)
     และไม่ล้นแนวนอน (`scrollWidth ≤ clientWidth` ของกล่องส่วนนี้) — วิธีเลือกได้: `whitespace-nowrap` ที่ชื่อ + คอลัมน์ไม่บีบ (`min-w-fit`/`shrink-0`) หรือซ้อนคอลัมน์บนมือถือ;
     ข้อความ/testid/ลำดับเดิม; ≥ 1024 หน้าตาเดิม (ภาพ qa เทียบ develop)
184. (CORE-N3) สมัครสมาชิกสำเร็จ (ฟอร์มสมัคร JS) → หลัง dashboard แสดง หัวข้อของ dashboard (`account-page-header` ถ้ามี ไม่งั้น element แรกของ `@dashboard`) อยู่ใต้ `<header>` และในจอ
     (`top ≥ header.bottom` และ `top < innerHeight`) ไม่ว่าก่อนกดสมัคร scroll ไว้เท่าใด — scroll ฝั่ง client ครั้งเดียวหลังสำเร็จ; ไม่แตะ login/ทาง no-JS (navigate เต็มหน้าอยู่แล้ว)
     — ถ้า e2e AC-484 (1) **ผ่านบน develop ตั้งแต่แรก** builder หยุดและรายงาน (task ปิดเป็น "แก้แล้ว" พร้อมหลักฐาน ไม่แก้โค้ด)

### Acceptance criteria (r65 — spec 01)
- ☑ #981 AC-482 (CORE-N1, กฎข้อ 182) unit Vitest `src/lib/util/pagination.test.ts` (เพิ่ม/ใหม่): `"99999999999999999999"` → `page` = 10000, `offset` = 9999 × size (**ล้มบน develop** — ได้ 1e20);
  `"10000"` → 10000; `"0"`/`"-1"`/`"abc"`/`undefined`/`["2"]` → 1; e2e ต่อใน spec vouchers/orders เดิม (`core-108-pagination-chip` — builder เลือก):
  `/th/account/vouchers?page=99999999999999999999` และ `/th/account/orders?page=99999999999999999999` → URL ปลายทางไม่มี `page` หรือ `page=<หน้าสุดท้าย>` และ status ของ document < 500, ไม่มีหน้า error
  — ของ vouchers **ล้มบน develop** (route evouchers ตอบ 400 กับ offset นี้); ของ orders เป็น regression test (**ไม่ล้มบน develop** — `/store/orders` รับ offset นี้ได้; review #981)
- ☑ #983 AC-483 (CORE-N2, กฎข้อ 183) e2e ใหม่ `e2e/core-n2-payment-method-wrap.spec.ts` (prod build; order ที่จ่ายแบบ manual — setup แบบ `core-107-long-email.spec.ts`) ที่ 320, 390 และ 1280:
  `Range` ครอบข้อความใน `payment-method` → `getClientRects()` ทุกกล่องมี `top` เดียวกัน (ปัดเศษ 1px) (**ล้มบน develop** ที่ 390);
  กล่องที่ครอบส่วน "การชำระเงิน" `scrollWidth ≤ clientWidth`; ข้อความ `payment-method`/`payment-amount` เท่าค่าเดิม (อักษรไทย)
- ☑ #985 AC-484 (CORE-N3, กฎข้อ 184) e2e ใหม่ `e2e/core-n3-register-scroll-top.spec.ts` (prod build, ไม่ login): (1) 375×812 เปิด `/th/account?view=register` → กรอกฟอร์มสมัคร (รหัส ≥ 8) →
  `register-button.scrollIntoViewIfNeeded()` แล้วยืนยัน `scrollY` > 0 → กดสมัคร → รอ dashboard (`account-nav`; จอ < 1024 `mobile-account-nav`) → หัวข้อที่ตรวจ = element ตัวแรกตามลำดับ DOM ที่ตรง
  `account-page-header` หรือ `overview-page-wrapper` (element แรกของ `@dashboard`) — locator `.or(...).first()` (r66 แก้ถ้อยคำให้ตรง test) และจอ < 1024 วัด `mobile-account-nav` ด้วย (หัวข้อที่เห็นจริง — เนื้อหา overview ซ่อนที่ < 1024) →
  `getBoundingClientRect().top` ของทุกตัวที่วัด ≥ `bottom` ของ `<header>` และ < `innerHeight` (**ล้มบน develop** — ถ้าไม่ล้ม ดูกฎ 184 ท่อนท้าย); (2) เงื่อนไขเดียวกันที่ 1280×720; (3) regression: `sfui-29-password-min-length`, `sfui-26b-auth-field-errors`,
  `core-73-register-existing-email`, `core-79-login-link-mobile` ผ่าน

### Test plan (r65 — spec 01)
unit Vitest: AC-482 · e2e prod build + qa: AC-482 (e2e), AC-483, AC-484 · regression CORE-N1: grep `orders-pagination`/`vouchers-pagination` ใน `e2e/` ·
CORE-N2: grep `payment-method`/`payment-details-heading` ใน `e2e/` · CORE-N3: grep `register-button` ใน `e2e/`

### Tasks (r65 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N1 | ☑ #981 `?page=` มหาศาลของ orders/vouchers ไม่ 500 — จำกัด `MAX_PAGE` แล้ว redirect หน้าสุดท้ายเดิม (กฎข้อ 182) | `src/lib/util/pagination.ts` (+ test), e2e vouchers/orders เดิม 1 ไฟล์ | ~5 LOC + ~60 test | AC-482 | PR เอกสาร r65 | ✓ (สั้น — 1 รูป) |
| CORE-N2 | ☑ #983 หน้า order ส่วน "การชำระเงิน" ไม่ตัดชื่อวิธีชำระกลางคำที่ 320/390 (กฎข้อ 183) | `src/modules/order/components/payment-details/index.tsx`, e2e ใหม่ | ~5 LOC + ~100 test | AC-483 | PR เอกสาร r65 | ✓ (320/390/1280) |
| CORE-N3 | ☑ #985 สมัครสำเร็จแล้ว dashboard เริ่มที่บนสุด (กฎข้อ 184) — เริ่มด้วย e2e red | `src/modules/account/components/register/index.tsx` (หรือ component dashboard ที่ builder พิสูจน์ว่าจำเป็น), e2e ใหม่ | ~10 LOC + ~100 test | AC-484 | PR เอกสาร r65 | ✓ (375/1280) |

∥ กันทั้งสาม (ไม่มีไฟล์ร่วม) และ ∥ ทุก task ของ r65 · SFUI-N2 แก้ `lib/constants.tsx` (`paymentInfoMap`) ที่ CORE-N2 อ่าน — CORE-N2 ห้ามแก้ `constants.tsx` ·
evidence `docs/evidence/r65/<TASK>/` (ผล test `docs/evidence/r65/<TASK>-tests.txt`)

### Open questions (r65 — spec 01)
- ~~Q-R65-1~~ = **ข** (owner 2026-12-22): 401 จาก `initiatePaymentSession`/`updateLineItem` — คงข้อความ "กรุณาเข้าสู่ระบบอีกครั้ง" แล้วเพิ่มลิงก์ "เข้าสู่ระบบ" ใต้ข้อความ → CORE-N4 (หัวข้อถัดไป)

## Follow-up r65 — CORE-N4 ลิงก์ "เข้าสู่ระบบ" ใต้ข้อความ 401 ของแก้จำนวน/สร้าง session ชำระเงิน (2026-12-22 — owner Q-R65-1 = ข)
Status: accepted (owner 2026-12-22) · ตรวจบน develop `f353ac08` · ต่อจากกฎข้อ 184 · AC-491
Goal (owner's words — ผ่าน session หลัก): "คงข้อความ 'กรุณาเข้าสู่ระบบอีกครั้ง' แล้วเพิ่มลิงก์ 'เข้าสู่ระบบ' ใต้ข้อความ" เมื่อ `initiatePaymentSession`/`updateLineItem` ได้ 401
ที่มา: ROADMAP backlog "ปิดรอบ 59" (qa #793 — PAY-37)
Out of scope: redirect อัตโนมัติ/ล้าง JWT (owner เลือก ข ไม่ใช่ ก — กฎข้อ 72 เรื่องข้อความเดียวทั้งเว็บคงเดิม) · action อื่นที่ได้ `SIGN_IN_AGAIN_MESSAGE` (ลบสินค้า, โค้ดส่วนลด, วิธีจัดส่ง, group buy, order-pay) ·
`add_variant` ที่ค้างไปลง cart ของบัญชีใหม่ (CORE-104 เดิม)

### สาเหตุ (path ใต้ `apps/storefront/src/`)
- `modules/cart/components/item/index.tsx:36-44` `changeLineQuantity` คืน `SIGN_IN_AGAIN_MESSAGE` แล้วแสดงใน `product-error-message` (`:198`) — ไม่มีทางไป login
- `modules/checkout/components/payment/index.tsx:41-51` `paymentSessionError` (ผู้เรียก `:206`, `:257`) และ `:158-159` (renew) แสดง `SIGN_IN_AGAIN_MESSAGE` ใน `payment-method-error-message` (`:441-444`) — ไม่มีลิงก์
- กลไกกลับหน้าเดิมมีแล้ว: component `AccountLink` (`modules/common/components/account-link/index.tsx` — CORE-103 กฎข้อ 165a, ผู้ใช้ 3 ที่) = `LocalizedClientLink`
  ที่ `href` = `accountHrefFor(usePathname(), searchParams)` (`lib/util/login-return.ts:87-90` → `/account?return_to=<safeReturnTo(path+query)>`; country ต่อหน้าโดย `LocalizedClientLink`)
  + Suspense fallback `/account`; รับ props ทุกตัวของ `LocalizedClientLink` ยกเว้น `href` (`children`, `className`, `data-testid` ผ่าน `...props`) — `return_to` รับทุกหน้าในร้าน `/<cc>/...` (`safeReturnTo`);
  หน้า `/account` ที่ JWT ใช้ไม่ได้ล้าง cookie เองตามกฎข้อ 164 (CORE-102)

### What Medusa already gives us (CORE-N4)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลิงก์ login + กลับหน้าเดิม | — (ของเรา: `AccountLink` CORE-103 = `accountHrefFor` + `safeReturnTo` + Suspense fallback; `redirectIfStaleSession` CORE-102 ล้าง JWT ที่ใช้ไม่ได้) | **ใช้ตามเดิม** — ไม่สร้าง component ลิงก์ใหม่ ไม่ประกอบ href เอง (CLAUDE.md ข้อ 3) |

### Data model / Workflows / API routes
none

### Business rules (CORE-N4)
185. (CORE-N4 — Q-R65-1 = ข) เมื่อ `updateLineItem` (แก้จำนวนใน `/cart`) หรือ `initiatePaymentSession` (เลือก/ต่อ session วิธีชำระใน checkout — ทุกทางที่ตอนนี้แสดง `SIGN_IN_AGAIN_MESSAGE`) ได้ `unauthorized`:
     (a) ข้อความเดิม `SIGN_IN_AGAIN_MESSAGE` ที่ตำแหน่ง/testid เดิม (`product-error-message`, `payment-method-error-message`) + ใต้ข้อความมีลิงก์ข้อความ `เข้าสู่ระบบ` testid `sign-in-again-link`
     (b) ลิงก์ = `<AccountLink data-testid="sign-in-again-link">เข้าสู่ระบบ</AccountLink>` (ไม่ขยาย props — รับ `data-testid`/`children`/`className` อยู่แล้ว) → `href` = `/<cc>/account?return_to=<path + query ปัจจุบัน>`
         (`/cart` → `return_to=/<cc>/cart`, checkout → `return_to=/<cc>/checkout?step=payment`); ไม่ redirect เอง ไม่ล้าง cookie
         (r67: คงตามนี้ — CORE-N11 ปิดโดยไม่มีโค้ด กฎข้อ 191; ไม่เปลี่ยนเป็น `/api/session-expired`)
     (c) ตัดสินจาก `error === "unauthorized"` ของ action **ไม่เทียบข้อความ** — helper (`changeLineQuantity`, `paymentSessionError`) เปลี่ยนชนิดค่าที่คืนได้ (เช่น `{ message, signIn }`) แล้วแก้ unit เดิม
         (`src/core-4i-ui-results.test.ts`, `src/core-48-ui-results.test.ts`, `src/pay-30-cart-edit-paid-message.test.ts`) ให้ assert ข้อความเดิม + ธงใหม่; error อื่นไม่มีลิงก์
     (d) **ห้าม**สร้าง component/helper ลิงก์ใหม่หรือประกอบ href เองด้วย `loginPathForReturn` — ใช้ `AccountLink` ที่มี (ผู้ใช้ที่ 4–5); ถ้าพบว่าต้องเปลี่ยน `AccountLink` builder หยุดและรายงานก่อน
     (e) login สำเร็จ → กลับหน้าเดิมตามกลไก `return_to` ที่มี (ไม่แก้หน้า login)

### Acceptance criteria (CORE-N4)
- ☑ #986 AC-491 (CORE-N4, กฎข้อ 185) (1) unit Vitest: `changeLineQuantity`/`paymentSessionError` กับ `{ error: "unauthorized" }` → ข้อความ = `SIGN_IN_AGAIN_MESSAGE` และธงลิงก์ = true; `failed`/code อื่น → ธง false
  (**ล้มบน develop** — ไม่มีธง); render component ที่แสดง error (ของจริง — ไม่ mock `AccountLink`; mock `useParams` = `{ countryCode: "th" }`, `usePathname` = `/th/checkout`, `useSearchParams` = `step=payment`) ด้วยผล `unauthorized`
  → `sign-in-again-link` มี `href` = `"/th" + accountHrefFor("/th/checkout", "step=payment")` (ค่าที่คาดสร้างจาก helper จริง) และข้อความ `เข้าสู่ระบบ`; ผล `failed` → ไม่มี `sign-in-again-link`;
  static: ไม่มีไฟล์ใหม่ใต้ `modules/common/components/` จาก task นี้ และผู้แสดงลิงก์ import `@modules/common/components/account-link`;
  (2) e2e ใหม่ `e2e/core-n4-sign-in-again-link.spec.ts` (prod build, ลูกค้า login; ทำ 401 แบบ `staleSession` ของ `pay-29-*`/`core-102-*` หรือ route ที่ตอบ 401 เฉพาะ request นั้น):
      (ก) `/th/cart` เปลี่ยนจำนวนแล้วได้ 401 → `product-error-message` = ข้อความเดิม (อักษรไทย) และ `sign-in-again-link` มองเห็น `href` มี `return_to=%2Fth%2Fcart` (**ล้มบน develop**);
      กดลิงก์ → login ด้วยบัญชีเดิม → URL กลับ `/th/cart`; (ข) checkout `step=payment` เลือกวิธีชำระแล้วได้ 401 → `payment-method-error-message` + `sign-in-again-link` (**ล้มบน develop**) →
      login แล้วกลับ `/th/checkout?step=payment`; (ค) error อื่น (500) → ไม่มี `sign-in-again-link`; (3) regression: `core-102-stale-jwt-401`, `core-14g-action-stale-jwt`, `pay-30-*`, `core-48-*`, `sfui-21e-action-errors` ผ่าน

### Test plan (CORE-N4)
unit Vitest: AC-491 (1) · e2e prod build + qa: AC-491 (2)–(3) · regression: grep `product-error-message`, `payment-method-error-message` ใน `e2e/`

### Tasks (CORE-N4)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N4 | ☑ #986 — 401 ของแก้จำนวน/สร้าง session ชำระเงิน: ข้อความเดิม + ลิงก์ "เข้าสู่ระบบ" ที่กลับหน้าเดิม (กฎข้อ 185) | `src/modules/cart/components/item/index.tsx`, `src/modules/checkout/components/payment/index.tsx` (ใช้ `AccountLink` เดิม — ไม่แก้ไฟล์นั้น), unit เดิม 3 ไฟล์ + unit ใหม่, e2e ใหม่ | ~30 LOC + ~200 test | AC-491 | PR เอกสาร r65 | ✓ (/cart + checkout ที่ 375/1280) |

ไฟล์ร่วม: `modules/cart/components/item/index.tsx` กับ **SFUI-N1** — SFUI-N1 แตะ `:157` (ส่ง `itemTitle` ให้ `DeleteButton`) และ `:195` (`<Spinner` เติม `motion-reduce:animate-none`);
CORE-N4 แตะ `:36-44` (`changeLineQuantity`) และ `:198` (`product-error-message` + `AccountLink`) — `:195` กับ `:198` อยู่ติดกัน conflict ได้ → ไม่ต้องรอ แต่ตัวที่ merge ทีหลัง sync
แก้ conflict เก็บทั้งสองฝั่ง แล้วรัน e2e `/cart` ซ้ำ (`core-19c-delete-button-error`, `core-48-*`, `pay-30-*`, e2e ของ CORE-N4) ·
ไม่ชน PAY-N1 (backend) / PAY-N2 (`promptpay-payment/index.tsx` — คนละไฟล์กับ `payment/index.tsx`) · ∥ task อื่นของ r65 · evidence `docs/evidence/r65/CORE-N4/`

### Open questions (CORE-N4)
none

## Follow-up r66 — scroll หลัง login, เป้าแตะลิงก์ "เข้าสู่ระบบ", `?page=` ที่ไม่ใช่เลข (2026-12-23 — owner "ทำทั้งหมดเลย แบ่ง branch และลำดับให้ดีเหมือนเดิม")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `144b2d6e` · ต่อจากกฎข้อ 185 · AC-492–495 (AC-496 = spec 06, AC-497 = spec 09, AC-498 = spec 07; AC-520 ขึ้นไปสงวนให้ planner ฝั่ง feature)
Goal (owner's words — ผ่าน session หลัก): ทำ follow-up จาก review/qa ของ r65 (#975–#986) ที่ยังจริงบน develop
ที่มา: qa #985 (login แล้ว dashboard ไม่เริ่มบนสุด + nit `useEffect` cleanup ของ CORE-N3), qa #986 (`sign-in-again-link` สูง 20px), review #986 (warning `react-hooks/exhaustive-deps`,
ทาง renew session ยังไม่มี test ลิงก์), qa #981 (`?page=` ที่ไม่ใช่เลขไม่ redirect เป็น URL สะอาด)
Out of scope: ชื่อหน้าปัจจุบันของ pagination (qa #981 ข้อ 2 — **ตรวจแล้วไม่จริง**: orders ใช้ `aria-label` = "หน้า <p>" ที่ `modules/store/components/pagination/index.tsx:48` ซึ่งทับข้อความ "2" →
accessible name = "หน้า 2" เท่ากับ vouchers; unit `src/core-92-overview-pagination.test.ts:120-137` ล็อกไว้แล้ว — ข้อความที่มองเห็นต่างกันโดยตั้งใจ) ·
เป้าแตะของลิงก์ข้อความอื่นทั้งเว็บ (ไม่มีกฎกลางใน spec 09 — ทำเฉพาะลิงก์ของ CORE-N4) · `aria-busy` ของปุ่มลบ (owner ยังไม่ตัดสิน ณ r66 → **owner 2026-12-23: ใส่ทุกปุ่มที่กำลังโหลด** — spec 09 กฎ 118, SFUI-N4 r67)

### สาเหตุ (path ใต้ `apps/storefront/src/`, ตรวจบน `144b2d6e`)
- CORE-N5: `modules/account/components/login/index.tsx` ไม่มีการ scroll หลัง login สำเร็จแบบไม่ redirect (`continueAfterAuth` คืน state เมื่อไม่มี notice/`add_variant`/`return_to` —
  `lib/data/customer.ts:304-336`) → layout สลับเป็น dashboard โดยไม่ navigate (qa #985: 375 `mobile-account-nav` top −304; 1280 `account-nav` อยู่ใต้ header นอกจอ);
  CORE-N3 แก้แค่ฟอร์มสมัคร (`register/index.tsx:73-84`) ด้วย cleanup ของ `useEffect` ซึ่งทำงานหลัง paint → dashboard แวบที่ตำแหน่งเดิม 1 frame
- CORE-N6: `sign-in-again-link` ใช้ class `text-sm` (line-height 20px) ที่ `modules/cart/components/item/index.tsx:211` และ `modules/checkout/components/payment/index.tsx:466-469`
  → สูง 20px < 24px (WCAG 2.2 SC 2.5.8 ขั้นต่ำ — ลิงก์อยู่บรรทัดของตัวเอง ไม่ใช่ลิงก์ในประโยค); `payment/index.tsx:302-304` `useEffect(() => { setError(null) }, [isOpen])` ขาด dep `setError`
  (warning `react-hooks/exhaustive-deps`); ทาง `renewSession` (`:153-182`, กิ่ง `unauthorized` `:174-178`) ยังไม่มี test ว่าแสดง `sign-in-again-link`
- CORE-N7: `lib/util/pagination.ts:7-10` ค่า `?page=` ที่ไม่ใช่จำนวนเต็มบวก (`abc`, `0`, `-5`, `2.5`, `02`, ว่าง, หลายค่า) → หน้า 1 แต่ URL คงค่าเดิม (qa #981 — ตรงกฎข้อ 136d เดิม)

### What Medusa already gives us (r66 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| scroll หลังสลับ layout | — (Next scroll เฉพาะเมื่อ navigate) | custom hook เล็ก ใช้ 2 ที่ (login + register — ครบเงื่อนไข "ใช้จริงสองที่" ของ CLAUDE.md ข้อ 3) |
| ลิงก์ login กลับหน้าเดิม | — (ของเรา `AccountLink` CORE-103) | ใช้ตามเดิม — ส่ง `className` เท่านั้น ไม่แก้ไฟล์ `account-link` |
| แบ่งหน้า | `limit`/`offset`/`count` ของ Store API | ใช้ตามเดิม — แก้แค่การอ่าน `?page=` ของเรา |

### Data model / Workflows / API routes
none

### Business rules (r66 — spec 01)
186. (CORE-N5) login หรือสมัครสำเร็จด้วยฟอร์ม JS แล้ว layout สลับเป็น dashboard โดยไม่ navigate → dashboard เริ่มที่บนสุดตั้งแต่ frame แรก:
     (a) hook ใหม่ไฟล์เดียว `src/lib/hooks/use-scroll-top-on-auth-swap.ts` (ชื่อ builder ปรับได้): รับ `isPending` ของ `useActionForm`; ถ้า component ถูก unmount ขณะ pending → `window.scrollTo(0, 0)`
         ใน cleanup ของ **`useLayoutEffect`** (ก่อน paint — แก้ nit "แวบ 1 frame" ของ CORE-N3); ใช้ใน `login/index.tsx` และ `register/index.tsx` (แทนโค้ด CORE-N3 `:75-84` — ห้ามมีสองกลไกซ้อน)
     (b) ทางที่ redirect (notice, `add_variant`, `return_to`, `/buy/` → checkout) ฟอร์มก็ถูก unmount ขณะ pending เช่นกัน → hook เรียก `scrollTo(0, 0)` ก่อน navigate
         (ไม่มีผลที่มองเห็น — Next scroll หน้าปลายทางเองหลัง navigate; ไม่แยกกิ่ง — review #1000); ทาง no-JS ไม่ผ่าน hook (โหลดหน้าใหม่เต็มหน้า);
         login ล้ม/ต้องยืนยันอีเมล (ฟอร์มยังอยู่ ไม่ unmount) ไม่ scroll
     — ถ้า e2e AC-492 (1) **ผ่านบน develop ตั้งแต่แรก** builder หยุดและรายงาน (แบบกฎข้อ 184)
187. (CORE-N6) (a) `sign-in-again-link` ทั้งสองที่สูง ≥ 24px (WCAG 2.5.8) — ปรับผ่าน `className` ที่ส่งให้ `AccountLink` (เช่น `inline-flex min-h-6 items-center w-fit`) ข้อความ/href/testid/ตำแหน่ง
         (ใต้ข้อความ error) เดิม; ไม่แก้ `account-link/index.tsx` และ `src/components/ui/*`
     (b) `payment/index.tsx` effect ที่ล้าง error ตอน `isOpen` เปลี่ยนเรียก `setErrorState(null)` (setter ของ state — คงที่) แทน `setError(null)` → ไม่มี warning `react-hooks/exhaustive-deps` ในไฟล์นี้;
         พฤติกรรมเดิม (`setError(null)` = `setErrorState(null)`)
     (c) ทาง renew (`renewSession` — ปุ่มใน `payment-session-reset-notice` หรือ `onStaleSession`) ที่ได้ `unauthorized` แสดง `SIGN_IN_AGAIN_MESSAGE` + `sign-in-again-link` ตามกฎข้อ 185 — มี unit ยืนยัน (ไม่เปลี่ยนโค้ดทางนี้)
188. (CORE-N7) หน้า `/account/orders` และ `/account/vouchers`: `?page=` **มีอยู่แต่ไม่ใช่จำนวนเต็มบวกรูปแบบ `^[1-9]\d*$`** (รวมว่าง, หลายค่า) → redirect ไป URL เดิมที่ไม่มี `page`
     (คง query อื่น) แทนการแสดงหน้า 1 ที่ URL เดิม — แทนท่อน "ค่าที่ไม่ใช่จำนวนเต็มบวก → หน้า 1" ของกฎข้อ 136d/182 **เฉพาะเรื่อง URL** (เนื้อหายังเป็นหน้า 1);
     `?page=1` และค่าที่ถูกรูปแบบไม่ redirect เพิ่ม (ลิงก์ "1" ของ `Pagination` สร้าง `?page=1` — ห้ามเกิด redirect ทุกคลิก); ค่าเกิน `MAX_PAGE`/เกินหน้าสุดท้ายตามกฎข้อ 126/181/182 เดิม;
     ตัดสินด้วย helper ใน `lib/util/pagination.ts` (เช่น field `canonical: false` ของผล `pageFromSearchParam`) — ไม่ parse ซ้ำในหน้า

### Acceptance criteria (r66 — spec 01)
- ☑ #1000 AC-492 (CORE-N5, กฎข้อ 186) e2e ใหม่ `e2e/core-n5-login-scroll-top.spec.ts` (prod build): (1) 375×812 และ 1280×720 ลูกค้าที่สมัครไว้แล้ว (สร้างผ่าน API — ไม่ login) เปิด `/th/account` →
  กรอก `email-input`/`password-input` → `sign-in-button.scrollIntoViewIfNeeded()` + เลื่อนลงสุด (`window.scrollTo(0, document.body.scrollHeight)`) แล้วยืนยัน `scrollY` > 0 → กด `sign-in-button` → รอ `account-nav`
  (จอ < 1024 `mobile-account-nav`) → ทุกตัวที่วัดตามเกณฑ์ AC-484 (หัวข้อตามลำดับ DOM ของ `account-page-header`/`overview-page-wrapper` และ `mobile-account-nav` ที่ < 1024)
  มี `getBoundingClientRect().top` ≥ `bottom` ของ `<header>` และ < `innerHeight` (**ล้มบน develop** — ถ้าไม่ล้ม ดูกฎ 186 ท่อนท้าย);
  (2) frame แรก: ก่อนกดปุ่ม (login ใน (1) และสมัครใน `core-n3-register-scroll-top.spec.ts`) ติดตั้ง `MutationObserver` ใน page ที่บันทึก `window.scrollY` ใน callback ครั้งแรกที่ DOM มี
  `[data-testid="account-nav"]` หรือ `[data-testid="mobile-account-nav"]` → ค่าที่บันทึก = 0 (ทาง register **ล้มบน develop** ถ้า cleanup ของ `useEffect` ทำงานหลัง callback — builder บันทึกผล red/green จริงใน
  `docs/evidence/r66/CORE-N5-tests.txt`; ถ้าบน develop ผ่านอยู่แล้ว ระบุไว้และคงเป็นกันถอย);
  (3) unit Vitest ของ hook (render component จริงที่ใช้ hook): unmount ขณะ `isPending` = true → `scrollTo(0, 0)` 1 ครั้ง; unmount ขณะ false → ไม่เรียก; static: `login/index.tsx` และ `register/index.tsx`
  import hook นี้ และ `register/index.tsx` ไม่มี `window.scrollTo` เอง;
  (4) regression: `core-n3-register-scroll-top`, `sfui-26b-auth-field-errors`, `core-73-register-existing-email`, `core-79-login-link-mobile`, `core-103-*` (login แล้วกลับ `return_to`), `core-95-*` ผ่าน
- ☑ #999 AC-493 (CORE-N6, กฎข้อ 187a) e2e ต่อใน `e2e/core-n4-sign-in-again-link.spec.ts` ทั้ง (ก) `/th/cart` และ (ข) checkout: `sign-in-again-link` มี `boundingBox().height` ≥ 24 ที่ 375 และ 1280
  (**ล้มบน develop** — 20px); `href`/ข้อความ `เข้าสู่ระบบ` เดิม; ลิงก์อยู่ใต้ข้อความ error (`top` ของลิงก์ ≥ `bottom` ของ `product-error-message`/`payment-method-error-message`)
- ☑ #999 AC-494 (CORE-N6, กฎข้อ 187b–c) (1) unit ใน `src/core-n4-sign-in-again-link.test.tsx` (describe "eslint (กฎข้อ 187b, AC-494 (1))") อ่าน source
  `src/modules/checkout/components/payment/index.tsx` แล้วตรวจด้วย regex ว่า effect ที่ขึ้นกับ `[isOpen]` เรียก `setErrorState(null)` ไม่ใช่ `setError(null)` (ต้นเหตุ warning
  `react-hooks/exhaustive-deps` — test ไม่ได้รัน eslint เอง) (**ล้มบน develop** — บรรทัด `:302-304`); (2) unit ต่อใน `src/core-n4-sign-in-again-link.test.tsx` (render `Payment` ของจริง แบบเคสเดิมของไฟล์): ทำให้ `payment-session-reset-notice` แสดง
  แล้วกดปุ่ม renew → `initiatePaymentSession` ได้ `{ error: "unauthorized" }` → `payment-method-error-message` = `SIGN_IN_AGAIN_MESSAGE` และ `sign-in-again-link` `href` = `"/th" + accountHrefFor("/th/checkout", "step=payment")`;
  renew ได้ `{ error: "failed" }` → ไม่มี `sign-in-again-link`; (3) unit/e2e เดิมของ `payment/index.tsx` (`core-n4-*`, `pay-16-*`, `core-114-*`, `core-96-*`) ผ่าน
- ☑ #998 AC-495 (CORE-N7, กฎข้อ 188) (1) unit `src/lib/util/pagination.test.ts`: `"abc"`/`"0"`/`"-5"`/`"2.5"`/`"02"`/`""`/`["2","3"]` → `page` 1 และธง canonical = false; `undefined`/`"1"`/`"2"`/`"99999999999999999999"` → canonical = true
  (**ล้มบน develop** — ไม่มีธง); (2) e2e ต่อใน `e2e/core-108-pagination-chip.spec.ts`: `/th/account/vouchers?page=abc` และ `/th/account/orders?page=abc` (และ `?page=0`) → URL ปลายทางไม่มี `page`, status < 500,
  เห็นหน้า 1 (**ล้มบน develop** — URL คง `page=abc`); `?page=1` ไม่ถูก redirect (URL คงเดิม); (3) regression AC-482 และ e2e เดิมของ `orders-pagination`/`vouchers-pagination` ผ่าน

### Non-functional (r66 — spec 01)
CORE-N7: +1 redirect เฉพาะ URL ผิดรูป (ไม่มี request เพิ่มกับ backend — ตัดสินก่อน `listOrders`/`listCustomerEvouchers`)

### Test plan (r66 — spec 01)
unit Vitest: AC-492 (3), AC-494 (1)(2), AC-495 (1) (AC-494 (1) = regex ตรวจ source) · e2e prod build + qa: AC-492 (1)(2), AC-493, AC-495 (2) ·
regression: grep `sign-in-button`, `register-button`, `account-nav`, `sign-in-again-link`, `orders-pagination`, `vouchers-pagination` ใน `e2e/` แล้วรันทุก spec ที่อ้าง (CLAUDE.md)

### Tasks (r66 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N5 | ☑ #1000 login/สมัครสำเร็จแล้ว dashboard เริ่มบนสุดตั้งแต่ frame แรก — hook ร่วม `useLayoutEffect` (กฎข้อ 186) — เริ่มด้วย e2e red | ใหม่ `src/lib/hooks/use-scroll-top-on-auth-swap.ts` (+ unit), `src/modules/account/components/{login,register}/index.tsx`, ใหม่ `e2e/core-n5-login-scroll-top.spec.ts`, `e2e/core-n3-register-scroll-top.spec.ts` (เพิ่ม (2)) | ~20 LOC + ~150 test | AC-492 | PR เอกสาร r66 | ✓ (375/1280 login + สมัคร) |
| CORE-N6 | ☑ #999 `sign-in-again-link` สูง ≥ 24px + เลิก warning exhaustive-deps + unit ทาง renew 401 (กฎข้อ 187) | `src/modules/cart/components/item/index.tsx` (className บรรทัดเดียว), `src/modules/checkout/components/payment/index.tsx`, `src/core-n4-sign-in-again-link.test.tsx`, `e2e/core-n4-sign-in-again-link.spec.ts` | ~5 LOC + ~100 test | AC-493, AC-494 | PR เอกสาร r66 | ✓ (/cart + checkout ที่ 375/1280) |
| CORE-N7 | ☑ #998 `?page=` ที่ไม่ใช่จำนวนเต็มบวก → redirect URL ที่ไม่มี `page` (orders/vouchers) (กฎข้อ 188) | `src/lib/util/pagination.ts` (+ test), `src/app/[countryCode]/(main)/account/@dashboard/{orders,vouchers}/page.tsx`, `e2e/core-108-pagination-chip.spec.ts` | ~15 LOC + ~80 test | AC-495 | PR เอกสาร r66 | — (redirect ตรวจด้วย e2e; หน้าตาไม่เปลี่ยน) |
| CORE-N8 | ☑ #1003 (test-only) แก้ e2e flaky `core-n4-sign-in-again-link.spec.ts:143` ที่พบใน CI ของ PR sync #1002 — เลิก `networkidle` (หน้า checkout โหลด Stripe.js ที่ยิง request ไป `*.stripe.com`/`m.stripe.network` เอง ตัวใดค้าง networkidle ไม่มาจนหมดเวลา) → ตัด prefetch ตั้งแต่ก่อนเปิดหน้า + รอ element hydrate (ยังกันปัญหา AC-43 แบบ core-14g); ไม่มี AC ใหม่ | `e2e/core-n4-sign-in-again-link.spec.ts` | ~25 LOC test | AC-491 (2ข), AC-493 (ข) (ไม่มี AC ใหม่) | CORE-N6 | — (test-only) |

∥ กันทั้งสาม (ไม่มีไฟล์ร่วม) และ ∥ PAY-N3, SFUI-N3, OPS-N4 · CORE-N6 แตะ `payment/index.tsx` — ไม่มี task r66 อื่นแตะ ·
ทั้งสามอยู่ใน closure `refund_email` (spec 07 กฎข้อ 33 — CORE-N6 `modules/{cart,checkout}/*`, CORE-N5/N7 `src/lib/*`) → CI รัน pay-19 · evidence `docs/evidence/r66/<TASK>/` (ผล test `docs/evidence/r66/<TASK>-tests.txt`)

### Open questions (r66 — spec 01)
none

## Follow-up r67 — test ที่ขาดของ CORE-N6/N7, ระยะลิงก์ "เข้าสู่ระบบ" ที่ /cart, หน้า login แวบก่อน reload (2026-12-23 — owner "เปิด r67 ทำทั้งหมด")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `e5e553b9` · ต่อจากกฎข้อ 188 · AC-507–509 (AC-510 ไม่ใช้ — CORE-N11 ปิด) (AC-499–504 = spec 09, AC-505 = spec 07, AC-506 = spec 06; AC-520 ขึ้นไปสงวนให้ฝั่ง feature)
· **เพิ่ม 2026-12-23 (owner ปิด CORE-N11 + task หน้า login)**: CORE-N12 กฎข้อ 192, AC-511–512 (ตรวจบน develop `f22a97bb`; AC-513–514 = spec 09 SFUI-N9)
ที่มา: review #998 (CORE-N7 — หน้า orders ไม่มี unit ยืนยัน redirect ก่อน `listOrders`; e2e `?page=1` ไม่ redirect มีแค่ vouchers; "คง query อื่น" มีแค่ unit),
review #999 (CORE-N6 — AC-494 (1) ตรวจ source ด้วย regex แทน ESLint; UX หน้า login แสดงฟอร์มแวบก่อน reload ไป `notice=session_expired`), qa #999 (ที่ /cart ลิงก์ชิดข้อความ error จน outline แตะ)
Out of scope: focus ring ทั้งเว็บ (spec 09 กฎ 122 — Q-R67-2 = ก คงเดิม, owner 2026-12-23) · `aria-busy` (spec 09 กฎ 118)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `e5e553b9`)
- CORE-N9: `src/core-120-vouchers-page-clamp.test.ts:75-80` ยืนยัน vouchers `?page=abc` → redirect ไม่เรียก `listCustomerEvouchers`; หน้า orders
  (`src/app/[countryCode]/(main)/account/@dashboard/orders/page.tsx:31-36`) ไม่มี unit เทียบ (มีแค่ static อ่าน source ใน `core-92-overview-pagination.test.ts:155`);
  `e2e/core-108-pagination-chip.spec.ts:207-210` ตรวจ `?page=1` เฉพาะ vouchers · `src/core-n4-sign-in-again-link.test.tsx:201-204` ใช้ regex
  `/useEffect\(\(\) => \{\s*setErrorState\(null\)\s*\}, \[isOpen\]\)/` (เปราะ: จัดรูปโค้ดใหม่ test ล้ม, เพิ่ม dep อื่นที่ขาดก็ไม่จับ) — ESLint Node API ใช้แล้วใน `src/line-n7-affiliate-headers.test.ts:50-58`
  และ `src/thai-ui-rule.test.ts:11`
- CORE-N10: `src/modules/cart/components/item/index.tsx:208-213` `sign-in-again-link` ต่อจาก `product-error-message` ไม่มีระยะ (qa #999: 0px; checkout `payment/index.tsx` มี `mt-2` = 8px)
  → outline ตอน focus แตะท้ายข้อความ error
- CORE-N11 (ยังไม่พิสูจน์ — review #999 สังเกตจากการกด): `sign-in-again-link` เป็น `LocalizedClientLink` (client navigation — `account-link/index.tsx:10-28`) ไป `/th/account?return_to=…`
  ขณะ JWT ใช้ไม่ได้ → `@login/page.tsx:37-40` `redirectIfStaleSession` → `/api/session-expired` (`route.ts:31-33` ตอบ HTML ว่างให้ router ทำ document navigation) → 303 ไปหน้า login + notice;
  ระหว่างนี้ review เห็นฟอร์ม login แวบแล้วหน้า reload (ค่าที่พิมพ์หาย) — ยังไม่รู้ว่าแวบจาก render ไหน
  **ผลวัด builder CORE-N11 (2026-12-23, prod build, e2e `MutationObserver` ทุก document ตามร่าง AC-510 (1)): ทำซ้ำไม่ได้** — ฟอร์ม login ไม่แสดงก่อน URL มี
  `notice=session_expired` (ระหว่างทาง `/th/account?return_to=…` เป็นหน้าบัญชีว่าง ไม่มี `sign-in-button`) ผ่านบน develop ทั้ง 4 test (/cart + checkout × 375/1280);
  ค่าที่พิมพ์หาย 1/12 รอบ เกิดตอนกรอกบนหน้า login **ปลายทาง** (URL มี notice แล้ว) ก่อน `email-input` hydrate — รอ hydrate ก่อนกรอกแล้วผ่าน 16/16
  → เป็นเรื่องของหน้า login (CORE-N12) ไม่ใช่ลิงก์ → CORE-N11 ปิดโดยไม่มีโค้ด (กฎข้อ 191)
- CORE-N12 (ตรวจบน `f22a97bb` — กลไกจากการอ่านโค้ด, builder ยืนยันด้วย e2e red): ช่องของฟอร์ม login เป็น controlled (`Controller` + `{...field}` —
  `src/modules/account/components/login/index.tsx:93-142`; สมัคร `register/index.tsx:104-143` โครงเดียวกัน) ค่าเริ่มจาก `defaultValues` ("" หรืออีเมลจาก state)
  · React 19 ตอน hydrate ไม่เขียนทับ `value` ของ DOM ที่ผู้ใช้พิมพ์ไว้ (`initInput` ข้ามเมื่อ `isHydrating`) แต่ค่าใน state ของ RHF ยังเป็นค่าเริ่ม →
  commit ถัดไป (เช่น `useSyncExternalStore` ของ `hydrated` ใน `src/lib/hooks/use-action-form.ts:90-94` ที่พลิกเป็น true หลัง hydrate) React ตั้ง `value` ของ DOM กลับเป็นค่าของ RHF
  → ค่าที่พิมพ์ก่อน hydrate หาย และไม่เคยอยู่ใน RHF (submit ก่อนพิมพ์ใหม่ได้ error "ต้องกรอก") · ฟอร์มที่ใช้ `useActionForm` มี 13 ไฟล์ (login, สมัคร, affiliate auth,
  ที่อยู่, โปรไฟล์, checkout addresses, โค้ดส่วนลด, คืนสินค้า, LINE complete ฯลฯ) — โครง controlled เดียวกันทุกตัว

### What Medusa already gives us (r67 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจ hooks deps | — (`eslint-config-next` + `react-hooks` ใน devDependencies ของ storefront) | ใช้ ESLint Node API ที่ test อื่นใช้แล้ว — ไม่เพิ่ม dependency |
| ล้าง session ที่หมดอายุ | — (route `/api/session-expired` ของเรา CORE-102) | ใช้ตามเดิม |
| ค่าที่พิมพ์ก่อน hydrate (CORE-N12) | — (Medusa ไม่เกี่ยว; React 19 คงค่า DOM ตอน hydrate แต่ RHF ไม่อ่าน; RHF ไม่มี option อ่านค่า DOM ของ `Controller`) | ขยาย hook เดิมของเรา `useActionForm` (ADR-043 D4) — ไม่เปลี่ยนเป็น `register` แบบ uncontrolled (ขัด ADR-043 D2 = `Controller` + `Field`) |

### Data model / Workflows / API routes
none

### Business rules (r67 — spec 01)
189. (CORE-N9 — test-only) (a) หน้า orders มี unit แบบเดียวกับ vouchers (`core-120`): `?page=` ผิดรูป → `redirect` ไป `/<cc>/account/orders` (คง query อื่น) **ก่อน** `listOrders`/`listGroupBuyMemberships`;
     e2e `?page=1` ไม่ redirect ทั้ง orders และ vouchers และ "คง query อื่น" ด้วย e2e อย่างน้อยหนึ่งหน้า; (b) AC-494 (1) ตรวจด้วย ESLint Node API (ไม่ใช่ regex ของ source):
     `payment/index.tsx` ไม่มีข้อความ ruleId `react-hooks/exhaustive-deps` + self-check ว่ากฎนี้ทำงานกับไฟล์นั้นจริง (lint โค้ดที่เรียก `setError(null)` ด้วย `filePath` เดียวกันแล้วพบ ruleId)
190. (CORE-N10) `sign-in-again-link` ที่ /cart ห่างจาก `product-error-message` ≥ 4px (เช่น `mt-1`/`mt-2` — builder เลือกให้ใกล้ checkout ที่มี 8px) — ความสูง ≥ 24px (กฎ 187a), href/ข้อความ/testid เดิม
191. (CORE-N11 — **✕ ปิดโดยไม่มีโค้ด**, owner 2026-12-23 "ปิด N11 + task หน้า login") e2e red ทำซ้ำไม่ได้ (ผลวัดในหัวข้อสาเหตุ) → ปิดตามท่อนท้ายของกฎข้อ 184;
     ลิงก์ `sign-in-again-link` คงเป็น `AccountLink` → `/<cc>/account?return_to=…` ตามกฎข้อ 185 (b)/(d) — ไม่เปลี่ยนเป็น `/api/session-expired`, ไม่มี component `session-expired-link`;
     กฎข้อนี้ไม่มีผลบังคับ (เลขไม่นำไปใช้ซ้ำ) · ค่าที่พิมพ์หายที่พบระหว่างวัด → CORE-N12 (กฎข้อ 192)
192. (CORE-N12 — owner 2026-12-23; ทางแก้ = **Q-R67-3 = ก**: ที่ `useActionForm` ที่เดียว ทุกฟอร์ม) ฟอร์มที่ใช้ `useActionForm`: ค่าที่ผู้ใช้พิมพ์ (หรือ browser autofill) ลงช่องข้อความ
     ก่อน hydrate เสร็จ **ต้องไม่หาย** — หลัง hydrate ช่องยังแสดงค่านั้น และค่านั้นอยู่ใน state ของ RHF (validation/submit เห็นค่าเดียวกับที่ตาเห็น):
     (a) `useActionForm` เป็นที่เดียวที่แก้: หลัง hydrate ครั้งแรก (layout effect ครั้งเดียว — ก่อน commit ที่ทำให้ React เขียน value ทับ) อ่าน `<form>` ผ่าน `ref` ที่ส่งใน `formProps`
         แล้วสำหรับทุกช่องที่ลงทะเบียนกับ RHF ซึ่ง `form.elements.namedItem(name)` คืน element **ตัวเดียว** เป็น `<input>` แบบข้อความ (ไม่ใช่ `hidden`/`checkbox`/`radio`/`file`)
         หรือ `<textarea>` (ได้ `RadioNodeList` — ชื่อซ้ำ → ข้าม; `<select>` อยู่นอกขอบเขต) — เทียบ value ใน DOM กับค่าใน RHF **หลัง normalize `undefined`/`null` เป็น ""**:
         ต่างกัน → `setValue(name, domValue, { shouldDirty: true })` (ไม่ validate ทันที — คง `mode: "onSubmit"`); เท่ากัน → ไม่แตะ (ไม่ `setValue`, ไม่ dirty)
         (ค่าจาก `defaultValues`/state ของ no-JS เดิมที่ผู้ใช้ไม่ได้แก้คงอยู่ — CORE-4f, CORE-79; ค่าเริ่มที่ผู้ใช้แก้หรือลบจนว่างใน DOM ก่อน hydrate → ได้ค่าใน DOM)
     (b) ผู้เรียกไม่ต้องแก้ (spread `formProps` อยู่แล้ว); ถ้าผู้เรียกรายใดมี `ref` บน `<form>` เอง builder รวม ref (ไม่ทิ้งของเดิม); ไม่แก้ `src/components/ui/*`, ไม่เปลี่ยน `Controller` เป็น `register`
     (c) ไม่เปลี่ยนพฤติกรรมอื่นของ hook (กฎ 100 spec 09: `noValidate` หลัง hydrate, กันกดซ้ำ, progressive, error ใต้ช่อง) · ทาง no-JS ไม่เกี่ยว (ไม่มี hydrate)
     — ถ้า e2e AC-511 (1) **ผ่านบน develop ตั้งแต่แรก** builder หยุดและรายงาน (แบบกฎข้อ 184)

### Acceptance criteria (r67 — spec 01)
- ☑ #1011 AC-507 (CORE-N9, กฎข้อ 189a) (1) unit ใหม่ `src/core-n9-orders-page-redirect.test.ts` (render page ของจริงแบบ `core-120`; mock `listOrders`, `listGroupBuyMemberships`, `redirect`):
  `?page=abc`/`?page=0`/`?page=02` → `redirect("/th/account/orders")` และ `listOrders`/`listGroupBuyMemberships` ไม่ถูกเรียก; `?page=abc&foo=1` → `redirect` มี `foo=1` ไม่มี `page`;
  `?page=1` → ไม่ redirect และ `listOrders(10, 0)` (mutant ในเครื่อง: ย้ายท่อน `if (!canonical)` ไปหลัง `Promise.all` → test ล้ม — บันทึกใน `docs/evidence/r67/CORE-N9-tests.txt`);
  (2) e2e ต่อใน `e2e/core-108-pagination-chip.spec.ts`: `/th/account/orders?page=1` URL คงเดิม; `/th/account/vouchers?page=abc&x=1` → URL ปลายทางมี `x=1` ไม่มี `page`
- ☑ #1011 AC-508 (CORE-N9, กฎข้อ 189b) unit ใน `src/core-n4-sign-in-again-link.test.tsx` แทน describe "eslint (กฎข้อ 187b, AC-494 (1))" เดิม: `new ESLint({ cwd })` →
  `lintFiles([payment/index.tsx])` ไม่มี message ที่ `ruleId === "react-hooks/exhaustive-deps"`; self-check: `lintText(<source ที่แทน setErrorState(null) ด้วย setError(null)>, { filePath: payment/index.tsx })`
  พบ ruleId นั้น ≥ 1; timeout ของ test ระบุเองแบบ `line-n7` (ESLint โหลด config ช้า); ไม่มี regex ของ source เหลือ; test อื่นของไฟล์ผ่าน
- ☑ #1013 AC-509 (CORE-N10, กฎข้อ 190) e2e ต่อใน `e2e/core-n4-sign-in-again-link.spec.ts` (ก) `/th/cart` ที่ 375 และ 1280: `top` ของ `sign-in-again-link` − `bottom` ของ `product-error-message` ≥ 4
  (**ล้มบน develop** — 0); ความสูง ≥ 24 (AC-493) และ href/ข้อความเดิม; (ข) checkout ระยะเดิม (≥ 8) ไม่เปลี่ยน
- AC-510 — **ไม่ใช้** (CORE-N11 ปิดโดยไม่มีโค้ด — กฎข้อ 191, owner 2026-12-23); เลขนี้ไม่นำไปใช้ซ้ำ · ร่าง e2e `MutationObserver` ของ builder ผ่านบน develop 4/4 (ไม่ commit)
- ☑ #1020 AC-511 (CORE-N12, กฎข้อ 192) e2e ใหม่ `e2e/core-n12-type-before-hydrate.spec.ts` (prod build, ไม่ login, 375 และ 1280) — ทำให้ "กรอกก่อน hydrate" เกิดทุกครั้ง: `page.route`
  กั้น request ที่ `request.resourceType() === "script"` ใต้ `**/_next/static/chunks/**` ด้วย promise ที่ test ปล่อยเอง (ไม่ใช้เวลาคงที่; ไฟล์ `.css` ใต้ `chunks/` และ document ส่งต่อทันที) → `goto("/th/account", { waitUntil: "domcontentloaded" })` →
  `email-input`/`password-input` มองเห็น (HTML จาก server) และ**ยังไม่มี** fiber ของ React (self-check ว่ากรอกก่อน hydrate จริง) → `fill` อีเมลของลูกค้าที่สร้างผ่าน API + รหัส →
  ปล่อย chunk → รอ `email-input` hydrate (fiber) แล้วรออีก 1 frame → (1) `inputValue()` ของทั้งสองช่อง = ค่าที่กรอก (**ล้มบน develop** — ได้ "";
  ถ้าไม่ล้มดูกฎข้อ 192 ท่อนท้าย); (2) กด `sign-in-button` โดยไม่กรอกซ้ำ → login สำเร็จ (`account-nav` หรือ `mobile-account-nav`), ไม่มี `email-input-error`/`password-input-error`;
  (3) เหมือนกันที่ฟอร์มสมัคร `/th/account?view=register` (`first-name-input`, `last-name-input`, `email-input`, `password-input`) → กด `register-button` แล้วสมัครสำเร็จ
  (อีเมลใหม่ต่อ test); (4) ช่องที่ไม่ได้พิมพ์คงค่าเริ่ม: `/th/account?view=register` กรอกแค่ `email-input` ก่อน hydrate → หลัง hydrate `first-name-input` = "" และ `email-input` = ค่าที่กรอก
- ☑ #1020 AC-512 (CORE-N12, กฎข้อ 192a–c) (1) unit ต่อใน `src/lib/hooks/use-action-form.test.tsx` (component ทดสอบที่ใช้ hook ของจริง + `Controller` + `Input` ของจริง):
  `renderToString` → ใส่ HTML ใน container → ตั้ง `value` ของ input ใน DOM (จำลองการพิมพ์ก่อน hydrate) → `hydrateRoot` → หลัง `act` ตรวจค่าในช่องและ `form.getValues(name)`:
  (a) ช่องค่าเริ่ม "" ที่พิมพ์ใน DOM → ได้ค่าที่พิมพ์ (**ล้มบน develop**);
  (i) ช่องที่ `defaultValues` ไม่ว่าง (เช่น "สมชาย") และ DOM ไม่ถูกแตะ → ค่า = "สมชาย", `getFieldState(name).isDirty` = false;
  (ii) ช่องที่ค่าเริ่มไม่ว่างแต่ถูกแก้ใน DOM ก่อน hydrate → ได้ค่าใน DOM และ dirty — รวมกรณี**ลบจนว่าง** ("สมชาย" → "") → ได้ "" (**ล้มบน develop** ทั้งสองกรณี);
  (iii) ช่องที่ค่าใน RHF เป็น `undefined` และอีกช่องเป็น `null` ขณะ DOM เป็น "" → ไม่ถูก `setValue` (spy) และ `isDirty` = false;
  (iv) `<input type="hidden">` ที่ไม่ได้ลงทะเบียนกับ RHF ไม่ถูกอ่าน และช่องที่ชื่อซ้ำ (`RadioNodeList`) ถูกข้าม; mutant ในเครื่อง:
  ลบการคืนค่าจาก DOM → test ล้ม (บันทึกใน `docs/evidence/r67/CORE-N12-tests.txt`); (2) comment ของ `signInAgain` ใน `e2e/core-n4-sign-in-again-link.spec.ts` (บรรทัดแรกของ
  ฟังก์ชัน — เดิมเขียนว่าหน้า login "แสดงฟอร์มแล้ว" ก่อนเปลี่ยนเป็น notice) แก้ให้ตรงผลวัด: ระหว่างทาง `/account?return_to=` เป็นหน้าบัญชีว่าง ไม่มีฟอร์ม; ที่ต้องรอ notice + hydrate ก่อนกรอก
  เพราะเป็นหน้าปลายทาง (และค่าที่กรอกก่อน hydrate เคยหายจนแก้ใน CORE-N12) — test logic เดิม; (3) regression (หน้าที่ใช้ `useActionForm` + e2e ที่กรอกฟอร์มเหล่านี้):
  unit `use-action-form.test.tsx` เดิม, `auth-field-errors.test.tsx`; e2e `sfui-26b-auth-field-errors`, `sfui-26n-form-post-no-js`, `sfui-29-password-min-length`, `core-79-login-link-mobile`,
  `core-73-register-existing-email`, `core-n5-login-scroll-top`, `core-n3-register-scroll-top`, `core-n4-sign-in-again-link`, `sfui-26f-checkout-field-errors`, `sfui-20-address` ผ่าน
  (grep `email-input`, `useActionForm` ผู้ใช้ทั้ง 13 ไฟล์ใน `e2e/` ตาม CLAUDE.md)

### Non-functional (r67 — spec 01)
none

### Test plan (r67 — spec 01)
unit Vitest: AC-507 (1), AC-508, AC-512 (1) · e2e prod build: AC-507 (2), AC-509, AC-511 (+ qa CORE-N10, CORE-N12) ·
regression: grep `sign-in-again-link`, `orders-pagination`, `vouchers-pagination`, `email-input`, `password-input` ใน `e2e/` แล้วรันทุก spec ที่อ้าง (CLAUDE.md) — AC-512 (3)

### Tasks (r67 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N9 | ☑ #1011 (test-only) unit orders redirect ก่อน `listOrders` + e2e `?page=1`/คง query + AC-494 (1) ตรวจด้วย ESLint API (กฎข้อ 189) | ใหม่ `src/core-n9-orders-page-redirect.test.ts`, `e2e/core-108-pagination-chip.spec.ts`, `src/core-n4-sign-in-again-link.test.tsx` (describe eslint) | ~0 + ~120 test | AC-507, AC-508 | PR เอกสาร r67 | — |
| CORE-N10 | ☑ #1013 `sign-in-again-link` ที่ /cart ห่างข้อความ error ≥ 4px (กฎข้อ 190) | `src/modules/cart/components/item/index.tsx` (className บรรทัดเดียว `:211`), `e2e/core-n4-sign-in-again-link.spec.ts` | ~1 + ~30 test | AC-509 | PR เอกสาร r67 | ✓ (/cart 375/1280 + focus ด้วย Tab) |
| CORE-N11 | ✕ ปิดโดยไม่มีโค้ด (owner 2026-12-23) — e2e red ทำซ้ำไม่ได้: ฟอร์ม login ไม่แวบก่อน notice (4/4 ผ่านบน develop); ค่าหายเป็นเรื่องหน้า login → CORE-N12 (กฎข้อ 191) | — | — | ~~AC-510~~ | — | — |
| CORE-N12 | ☑ #1020 ค่าที่พิมพ์ก่อน hydrate ไม่หาย — `useActionForm` คืนค่าจาก DOM หลัง hydrate ทุกฟอร์ม (กฎข้อ 192; Q-R67-3 = ก) + แก้ comment `signInAgain` | `src/lib/hooks/use-action-form.ts` (+ `use-action-form.test.tsx`), ใหม่ `e2e/core-n12-type-before-hydrate.spec.ts`, `e2e/core-n4-sign-in-again-link.spec.ts` (comment ของ `signInAgain` เท่านั้น) | ~25 LOC + ~200 test | AC-511, AC-512 | PR เอกสารนี้, CORE-N10 (ไฟล์ร่วม `core-n4-sign-in-again-link.spec.ts`) | ✓ (login + สมัคร ที่ 375/1280 กรอกก่อน hydrate — หน่วง JS) |

CORE-N9 ∥ CORE-N10 (ไม่มีไฟล์ร่วม) ∥ task r67 ของ spec 06/07/09 · CORE-N12 แตะ `e2e/core-n4-sign-in-again-link.spec.ts` (comment — ร่วมกับ CORE-N10) → เริ่มได้ทันที
(e2e red + unit) แต่ push หลัง CORE-N10 merge แล้ว sync · CORE-N12 × CORE-N9: ไม่มีไฟล์ร่วม (CORE-N9 แตะ `core-n4-sign-in-again-link.test.tsx` ไม่ใช่ `.spec.ts`) ·
CORE-N12 × SFUI-N4: ไม่มีไฟล์ร่วม (`components/button.tsx` vs `lib/hooks`) แต่ regression ทับกันที่ `sign-in-button`/`register-button` — ตัวที่ merge ทีหลัง sync แล้วรัน AC-512 (3) ซ้ำ ·
follow-up (ปิด r67 2026-12-23 → **r68**: (1) = CORE-N14, (2) = CORE-N13, (3) = ✕ ปิดไม่มี task — หัวข้อ "Follow-up r68"): (1) ตัวรอ hydrate (fiber `__reactFiber`) มี **4 สำเนา** หลัง r67 (grep บน develop หลัง train #1023):
`expectHydrated` ใน `core-n4-sign-in-again-link.spec.ts`, `core-n12-type-before-hydrate.spec.ts`, `sfui-n9-search-pending.spec.ts` และท่อนใน `liffLoadedAfterHydration` ของ `line-6c-liff-state.spec.ts`
(SFUI-N6 ไม่สร้าง helper — สาเหตุ (ข) ไม่ใช่ (ก)) → รวมเป็นตัวเดียวใน `e2e/support/`;
(2) (qa #1020) `cartReadyForPayment` (`e2e/support/medusa.ts:130`) สร้างที่อยู่ที่ไม่มีตำบล/จังหวัด (ช่องบังคับของฟอร์ม checkout) — e2e ที่เปิดขั้นที่อยู่จาก cart นี้แล้วกดบันทึกจะติด validation;
(3) (review #1020) `useActionForm` อ่าน `control._names.mount` (field ภายในของ RHF 7.92.0 ที่ pin — comment ใน `use-action-form.ts:102-103`) → **ตอน bump `react-hook-form`** ตรวจว่ายังมีและยังเก็บชื่อของ
`Controller` ที่ลงทะเบียนตอน render (unit CORE-N12 ใน `use-action-form.test.tsx` ต้องผ่าน) — spec นี้ไม่มี checklist bump ของ storefront จึงบันทึกที่นี่ ·
CORE-N10/N12 อยู่ใน closure `refund_email` (`modules/{cart,checkout}/*`, `src/lib/*` — กฎ 33 spec 07) → CI รัน pay-19 · CORE-N9 ไม่อยู่ใน closure ·
evidence `docs/evidence/r67/<TASK>/` (ผล test `docs/evidence/r67/<TASK>-tests.txt`)

### Open questions (r67 — spec 01)
- ~~**Q-R67-3**~~ = **ก** (owner 2026-12-23) → กฎข้อ 192 (แก้ที่ `useActionForm` ที่เดียว ทุกฟอร์ม 13 ไฟล์ + autofill; regression AC-512 (3)) · คำถามเดิม (CORE-N12) — แก้ค่าที่พิมพ์ก่อน hydrate หายที่ไหน:
  (ก) **[แนะนำ]** ใน `useActionForm` ที่เดียว — ทุกฟอร์มที่ใช้ hook (13 ไฟล์: login, สมัคร, affiliate, ที่อยู่, โปรไฟล์, checkout, โค้ดส่วนลด, คืนสินค้า, LINE) ได้ผลพร้อมกัน
  รวม autofill ก่อน hydrate; ผู้เรียกไม่ต้องแก้; แลกกับ regression กว้าง (AC-512 (3) รัน e2e ของทุกฟอร์ม) ·
  (ข) opt-in เฉพาะ login + สมัคร (option ใหม่ของ hook เช่น `keepPreHydrationValues: true` ส่งจากสองไฟล์) — regression แคบ แต่ฟอร์มอื่นยังทำค่าหายแบบเดียวกัน
  (ที่อยู่/checkout ที่ลูกค้ากรอกยาว) และต้องจำเปิดทีละฟอร์ม ·
  ไม่เสนอ: เปลี่ยนช่องเป็น uncontrolled (`register`) — ขัด ADR-043 D2 (`Controller` + `Field`) และ `register` เขียน `defaultValues` ทับ DOM ตอนผูก ref อยู่ดี;
  ปิดช่อง/ปุ่มจน hydrate — ผู้ใช้ไม่มี JS ส่งไม่ได้ (เหตุผลเดียวกับข้อ "ไม่เสนอ" ของ ADR-043 ภาคผนวก ข)
- ~~**Q-R67-1**~~ = **ก** (owner 2026-12-23) → **ยกเลิกหลังพิสูจน์** (owner 2026-12-23 เลือก "ปิด N11 + task หน้า login"): e2e ของ builder ทำซ้ำการแวบไม่ได้ (ผลวัดในหัวข้อสาเหตุ)
  → ลิงก์คง `AccountLink` → `/<cc>/account?return_to=` ไม่เปลี่ยนเป็น `/api/session-expired`; CORE-N11 ✕ (กฎข้อ 191, AC-510 ไม่ใช้); ค่าที่พิมพ์หาย → CORE-N12 ·
  คำตอบ ก เดิม: ลิงก์ทั้งสองจุดชี้ `/api/session-expired?…&return_to=` ลบ cookie ก่อนถึงหน้า login ในการโหลดครั้งเดียว ·
  คำถามเดิม — ลิงก์ "เข้าสู่ระบบ" หลัง 401 ทำให้ฟอร์ม login แวบก่อน reload (ยังต้องพิสูจน์ด้วย e2e red ก่อนแก้): (ก) **[แนะนำ]** ลิงก์ทั้งสองจุด
  (/cart, checkout) ชี้ route ล้าง session (`/api/session-expired?country_code=…&return_to=…`) แบบ `<a>` (document navigation) — ไปหน้า login + notice ในการโหลดครั้งเดียว ไม่ผ่าน
  render ของหน้า login ระหว่างทาง; route ตรวจ 401 ซ้ำอยู่แล้วจึงไม่ทำให้ลูกค้าที่ token ใช้ได้หลุด; เปลี่ยนแค่ href ของ 2 ลิงก์ · (ข) server action ที่ได้ 401 ล้าง JWT เลย (`expireSession`)
  แล้วลิงก์ไป `/account?…&notice=session_expired` — ไม่ต้อง reload แต่ `expireSession` ล้าง cookie cart ด้วย (PAY-37) หน้า /cart ที่เปิดอยู่จะกลายเป็นตะกร้าว่างหลัง refresh ครั้งถัดไป (ขัดเจตนา Q-R65-1 = ข ที่ให้คงหน้าเดิม) ·
  (ค) ไม่แก้ — แวบสั้นและเกิดเฉพาะเมื่อ JWT ใช้ไม่ได้ (พบไม่บ่อย)

## Follow-up r68 — ที่อยู่ของ cart ใน e2e helper, ตัวรอ hydrate ตัวเดียว (2026-12-23 — owner "ทำรอบ r68 ต่อเลย")
Status: accepted (owner 2026-12-23 — ผ่าน session หลัก) · ตรวจบน develop `5917bca8` · ต่อจากกฎข้อ 192 · AC-543–544
(AC-540–541 + AC-545–546 = spec 09, AC-542 = spec 06; AC-515–519 และ AC-532–539 สงวนไว้ (feature/กันชน), AC-520–531 = ฝั่ง feature)
ที่มา: follow-up ท้าย Tasks r67 ของ spec นี้ — qa #1020 (`cartReadyForPayment`), ปิด r67 (สำเนาตัวรอ hydrate 4 ชุด), review #1020 (`control._names.mount`)
Out of scope: เปลี่ยนโค้ดแอป (ทั้งสอง task เป็น test-only)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `5917bca8`)
- CORE-N13: `e2e/support/medusa.ts:164-171` `cartReadyForPayment` ตั้ง `shipping_address`/`billing_address` = `first_name`, `last_name`, `address_1`, `city`, `postal_code`, `country_code`
  — **ไม่มี** `address_2` (ตำบล/แขวง), `province`, `phone` ซึ่งเป็นช่องบังคับของ `addressSchema` (`src/lib/forms/address.ts:35-39`) ที่ `checkoutAddressSchema` ใช้กับ `shipping_address`
  (`src/lib/forms/checkout-address.ts:26`) → e2e ที่เปิดขั้นที่อยู่จาก cart นี้แล้วกดบันทึกติด validation (ยังไม่มี e2e ที่ล้มตอนนี้ — กับดักของ test ถัดไป) ·
  **ข้อผูกมัด**: `e2e/sfui-18-thai-address.spec.ts:109-129` (AC-51) **ตั้งใจ**ใช้ที่อยู่แบบเดิมจาก helper นี้ (comment `:114` "ตั้งที่อยู่แบบเดิม (ไม่มี address_2/province)")
  และ assert บรรทัด `"1 Sukhumvit Rd Bangkok 10110"` — เปลี่ยนค่าเริ่มโดยไม่ให้ AC-51 เลือกแบบเดิมได้ AC-51 จะล้ม · ผู้เรียก `cartReadyForPayment` 60+ ไฟล์ใน `e2e/`
- CORE-N14: fiber check (`Object.keys(el).some((key) => key.startsWith("__reactFiber"))`) มี 4 สำเนา: `e2e/core-n4-sign-in-again-link.spec.ts:82-89` (`expectHydrated(locator)` poll 30 วิ),
  `e2e/sfui-n9-search-pending.spec.ts:30-37` (ชุดเดียวกัน), `e2e/core-n12-type-before-hydrate.spec.ts:29-36` (`hasFiber` — ใช้ทั้งยืนยันว่า**ยังไม่** hydrate และ `expectHydrated(page, el)` + รอ 1 frame),
  `e2e/line-6c-liff-state.spec.ts:61-64` (`waitForFunction` บน `[data-testid]` ตัวแรกของหน้า ก่อนวนรอ script idle) · ไม่มี `e2e/support/hydration.ts` (SFUI-N6 ไม่สร้าง — สาเหตุ (ข))
- ✕ (review #1020) `useActionForm` อ่าน `form.control._names.mount` (`src/lib/hooks/use-action-form.ts:104`; comment `:102-103`) — `react-hook-form` pin `7.92.0` แบบตรงตัว
  (`apps/storefront/package.json:40`) จึงไม่เปลี่ยนเองโดยไม่ bump · ด่านที่มีอยู่แล้วครอบการ bump: (1) `pnpm typecheck` ล้มถ้า `_names` หาย/เปลี่ยนชนิดใน `Control`;
  (2) unit AC-512 (1) (a)/(ii) ใน `src/lib/hooks/use-action-form.test.tsx` ล้มถ้า `_names.mount` ไม่มี/ไม่เก็บชื่อของ `Controller` (ค่าใน DOM ไม่ถูกคืน) หรือ throw — ทั้งสองรันใน CI
  ทุก PR ที่แตะ storefront (รวม PR bump dependency) → **ไม่ตั้ง task/guard เพิ่ม** (guard ซ้ำกับสองด่านนี้) — บันทึกไว้ที่นี่เป็น checklist ตอน bump: อ่าน changelog ของ RHF เรื่อง `_names`

### What Medusa already gives us (r68 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ที่อยู่ของ cart ใน e2e | `POST /store/carts/:id` (Store API ของ Medusa — `shipping_address`/`billing_address`) | ใช้ตามเดิม — แก้แค่ข้อมูลที่ helper ส่ง |
| รอ hydrate ใน e2e | — (Playwright ไม่มี API "hydrate แล้ว"; Medusa ไม่เกี่ยว) | helper ของเราใน `e2e/support/` (มีผู้ใช้จริง 4 ที่ — ผ่านเกณฑ์ ≥ 2 ของ CLAUDE.md) |

### Data model / Workflows / API routes
none

### Business rules (r68 — spec 01)
193. (CORE-N13 — test-only) ที่อยู่ที่ `cartReadyForPayment` ตั้งให้ cart **ผ่าน `addressSchema`** (ช่องบังคับครบ: เพิ่ม `address_2`, `province`, `phone` — ค่าเช่น `"Khlong Toei Nuea"`, `"Bangkok"`,
     `"0812345678"`; builder เลือกได้แต่ต้องผ่าน schema) โดยสร้างจากฟังก์ชันที่ export จาก `e2e/support/medusa.ts` (เช่น `cartAddress(country, { legacy })`) ตัวเดียวทั้ง shipping และ billing;
     option ใหม่ของ `CartOptions` (เช่น `legacyAddress: true`) ให้ที่อยู่แบบเดิม (ไม่มี `address_2`/`province`/`phone` — ค่าเท่าเดิมทุกช่อง) สำหรับ AC-51 เท่านั้น;
     ผู้เรียกอื่นไม่ต้องแก้ · ไม่เปลี่ยน signature เดิม (option ใหม่ไม่บังคับ)
194. (CORE-N14 — test-only) ตัวรอ hydrate ของ e2e มีที่เดียวคือไฟล์ใหม่ `e2e/support/hydration.ts`: (a) `hasReactFiber(locator)` (evaluate มี timeout ของตัวเอง ~1 วิ) และ
     `expectHydrated(locator, { afterFrame? })` (poll จน `hasReactFiber` = true ภายใน 30 วิ; `afterFrame` = รออีก 1 `requestAnimationFrame` แบบ core-n12) — ชื่อ builder ปรับได้;
     (b) ทั้ง 4 ไฟล์ใช้ helper นี้แทนสำเนาของตัวเอง — core-n12 ใช้ `hasReactFiber` กับ self-check "ยังไม่ hydrate" และ `expectHydrated(…, { afterFrame: true })`;
     line-6c ใช้ `expectHydrated` กับ element `[data-testid]` ตัวแรก แทน `waitForFunction` (ท่อนวนรอ script idle คงในไฟล์ตัวเอง); พฤติกรรม/assert อื่นของ test เดิม;
     (c) ไม่มีไฟล์ใน `e2e/**/*.ts` นอก `support/hydration.ts` ที่มีคำว่า `__reactFiber` — **รวมไฟล์ guard เอง** (ไม่มีข้อยกเว้นให้ guard): guard ประกอบคำจากชิ้นส่วน
         (เช่น `const FIBER = "__react" + "Fiber"`) ทั้งใน pattern ที่ค้นและใน fixture ของ self-check จึงไม่มีคำเต็มอยู่ใน source ของตัวเอง
         (กฎข้อ 120 spec 09 ที่ห้ามแตะ core-n4/line-6c สิ้นผลแล้ว — เป็นงานของข้อนี้);
     (d) `support/hydration.ts` ไม่ถูก import จากไฟล์ใน closure `refund_email` (ไม่งั้นต้องเพิ่ม pattern ใน `tools/ci/classify-changes.sh` + เคสใน `classify-changes.test.sh` ตามกฎ 33e spec 07)

### Acceptance criteria (r68 — spec 01)
- ☑ #1029 AC-543 (CORE-N13, กฎข้อ 193) (1) static/unit ใหม่ `e2e/core-n13-cart-address.unit.spec.ts` (ชุด `test:e2e:unit`): ที่อยู่ค่าเริ่มจากฟังก์ชันที่ export (กฎ 193) แปลงด้วย
  `addressValues` แล้ว `addressSchema.safeParse` สำเร็จ (ถ้า runner ของ e2e unit import schema จาก `src/` ไม่ได้ ให้เทียบว่ามีค่าไม่ว่างครบ `REQUIRED_ADDRESS_FIELDS` + `phone` แทน);
  แบบ legacy ไม่มี `address_2`/`province`/`phone` และช่องอื่นเท่าค่าเดิม (`"1 Sukhumvit Rd"`, `"Bangkok"`, `"10110"`); source ของ `cartReadyForPayment` ส่งที่อยู่จากฟังก์ชันนั้น (ไม่มี object literal ของที่อยู่ในฟังก์ชัน)
  — **ล้มบน develop** (ไม่มี export / ค่าเริ่มไม่ผ่าน schema); (2) `e2e/sfui-18-thai-address.spec.ts` AC-51 ส่ง option legacy และผ่านโดย assert เดิม;
  (3) regression: grep ใน `e2e/` หา `shipping-address-summary`, `billing-address-summary`, `Sukhumvit`, `Bangkok`, `address-2-input`, `state-input`, `phone-input` ในไฟล์ที่เรียก `cartReadyForPayment`
  แล้วรันทุกไฟล์ที่พบ (prod build; ไฟล์ที่ต้องใช้ Stripe รันในเครื่องถ้ามี key ตาม CLAUDE.md ไม่งั้นระบุว่ารอ CI) — ผลใน `docs/evidence/r68/CORE-N13-tests.txt`
- ☑ #1028 AC-544 (CORE-N14, กฎข้อ 194) (1) static ใหม่ `e2e/core-n14-hydration-helper.unit.spec.ts`: ไฟล์ `e2e/**/*.ts` ที่มีคำ `"__react" + "Fiber"` = `["support/hydration.ts"]` เท่านั้น
  — ไม่ยกเว้นไฟล์ guard (กฎ 194c: guard ประกอบคำจากชิ้นส่วนทั้งใน pattern และ fixture) (**ล้มบน develop** — 4 ไฟล์) + self-check (fixture string ที่ประกอบคำเต็มตอน runtime ถูกจับ;
  fixture ที่ไม่มีคำนี้ไม่ถูกจับ) + ตรวจว่า source ของไฟล์ guard เองไม่มีคำเต็ม; `core-n4`, `core-n12`, `sfui-n9`, `line-6c` import จาก `./support/hydration`; (2) e2e ทั้ง 4 ไฟล์ผ่าน (prod build; `line-6c` และ `core-n12`
  ด้วย `--repeat-each=5` — line-6c เคย flaky (LINE-N2)) — ผลใน `docs/evidence/r68/CORE-N14-tests.txt`; (3) `e2e/ops-n2-refund-email-gate.unit.spec.ts` ผ่านโดยไม่แก้ (กฎ 194d)

### Non-functional (r68 — spec 01)
none

### Test plan (r68 — spec 01)
static/unit (`test:e2e:unit`): AC-543 (1), AC-544 (1), (3) · e2e prod build: AC-543 (2)–(3), AC-544 (2)

### Tasks (r68 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N13 | ☑ #1029 (test-only) ที่อยู่ของ `cartReadyForPayment` ผ่าน `addressSchema` + option legacy ให้ AC-51 (กฎข้อ 193) | `e2e/support/medusa.ts`, `e2e/sfui-18-thai-address.spec.ts` (AC-51 ส่ง option), ใหม่ `e2e/core-n13-cart-address.unit.spec.ts` | ~20 + ~50 test | AC-543 | PR เอกสาร r68 | — |
| CORE-N14 | ☑ #1028 (test-only) ตัวรอ hydrate ตัวเดียวใน `e2e/support/hydration.ts` แทน 4 สำเนา + guard (กฎข้อ 194) | ใหม่ `e2e/support/hydration.ts`, `e2e/{core-n4-sign-in-again-link,core-n12-type-before-hydrate,sfui-n9-search-pending,line-6c-liff-state}.spec.ts`, ใหม่ `e2e/core-n14-hydration-helper.unit.spec.ts` | ~30 − ~30 + ~40 test | AC-544 | PR เอกสาร r68 | — |

CORE-N13 ∥ CORE-N14 (ไม่มีไฟล์ร่วม — core-n4 เรียก `cartReadyForPayment` แต่ CORE-N13 ไม่แก้ไฟล์นั้น; ตัวที่ merge ทีหลัง sync แล้วรัน core-n4 ซ้ำ) ·
CORE-N14 × SFUI-N11/N12 (spec 09): ไฟล์ร่วม `e2e/sfui-n9-search-pending.spec.ts` → CORE-N14 merge ก่อน แล้ว SFUI-N11/N12 sync ·
CORE-N13 อยู่ใน closure `refund_email` (`e2e/support/medusa.ts` — กฎ 33 spec 07) → CI รัน pay-19 · CORE-N14 ไม่อยู่ใน closure (กฎ 194d) ·
evidence `docs/evidence/r68/<TASK>-tests.txt`

### Open questions (r68 — spec 01)
none

## Follow-up r69 — helper ของ e2e ที่ซ้ำ (2026-12-23 — owner "ทำรอบ r69 … มีงานค้างอื่นที่ทำได้เลยอีกไหม")
Status: draft · ตรวจบน develop `4d71fc02` · ต่อจากกฎข้อ 194 · AC-550 (AC-547–549 + AC-551 = spec 09; AC-515–519 และ AC-532–539 สงวนไว้, AC-520–531 = ฝั่ง feature)
ที่มา: nit review #1029 (follow-up ท้าย Tasks r68 ของ spec 09 ข้อ (3)) · backlog "ปิดรอบ 58" (CORE-117 #773 — `createPromotion` local)
Out of scope: เปลี่ยนโค้ดแอป (test-only) · `support/promotion.ts` แบบอื่น (campaign/automatic)

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `4d71fc02`)
- `e2e/core-n13-cart-address.unit.spec.ts:11-12` ประกาศ type เอง + cast `medusa as unknown as { cartAddress?: … }` (เขียนตอน export ยังไม่มี — ให้ red บน develop) ทั้งที่
  `e2e/support/medusa.ts` export `cartAddress` แล้ว (CORE-N13 #1029) — `!` ที่ `:16`, `:24` และ `typeof … toBe("function")` เหลือเป็นเศษ
- `createPromotion` local 3 ชุดที่ body เท่ากับ `e2e/support/promotion.ts:10-24` (โค้ด 10% ทั้ง order ไม่ผูก campaign): `e2e/core-14g-action-stale-jwt.spec.ts:25-39`,
  `e2e/core-40-discount-action-race.spec.ts:20-34` (prefix `CORE40${tag}`), `e2e/pay-28-cart-edit-paid-guard.spec.ts:30-46` (ใช้ `admin` ระดับไฟล์ + `ok()`) — ต่างกันแค่รูป `code` (ไม่มี `-`)

### What Medusa already gives us (r69 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| สร้างโค้ดส่วนลดใน e2e | `POST /admin/promotions` (Admin API ของ Medusa) | ใช้ตามเดิมผ่าน helper เดิม `e2e/support/promotion.ts` (มีผู้ใช้ ≥ 2 อยู่แล้ว) |

### Data model / Workflows / API routes
none

### Business rules (r69 — spec 01)
195. (CORE-N15 — test-only) (a) `core-n13-cart-address.unit.spec.ts` import `cartAddress` จาก `./support/medusa` ตรง (ไม่มี `as unknown`, type ประกาศเอง, `!` และ assert `typeof`);
     assert ค่าเดิมทุกตัว; (b) ไฟล์ `e2e/*.spec.ts` ไม่ประกาศ `createPromotion` เอง — ทั้ง 3 ไฟล์เรียก `createPromotion(request, admin, "<PREFIX>")` ของ `support/promotion.ts`
     (prefix คงชื่อ task เช่น `"CORE14G"`, `"CORE40A"`/`"CORE40B"`, `"PAY28"`); ถ้า test ใดพึ่งรูป `code` แบบไม่มี `-` builder หยุดและรายงาน (ไม่แก้ helper ให้คืนรูปเดิม);
     ลบ promotion ใน `finally` เดิม; assert/ลำดับ step อื่นเดิม

### Acceptance criteria (r69 — spec 01)
- ☑ #1040 (train #1041) AC-550 (CORE-N15, กฎข้อ 195) (1) static ใหม่ใน `e2e/core-n13-cart-address.unit.spec.ts` (หรือไฟล์ guard ใหม่ `e2e/core-n15-e2e-helpers.unit.spec.ts`): source ของ `core-n13-cart-address.unit.spec.ts`
  ไม่มี `as unknown`; ไม่มีไฟล์ `e2e/*.spec.ts` ที่ประกาศ `function createPromotion`/`const createPromotion` (regex บน source — ประกอบ pattern จากชิ้นส่วนแบบกฎ 194c เพื่อไม่จับไฟล์ guard เอง)
  + self-check fixture (มีประกาศ → ถูกจับ; มีแค่ import → ไม่ถูกจับ) (**ล้มบน develop** — 3 ไฟล์ + cast); test เดิมของ AC-543 (1) ผ่าน;
  (2) e2e `core-14g-action-stale-jwt`, `core-40-discount-action-race` ผ่าน (prod build); `pay-28-cart-edit-paid-guard` ผ่านในเครื่องถ้ามี Stripe key ตาม CLAUDE.md ไม่งั้นระบุว่ารอ CI —
  ผลใน `docs/evidence/r69/CORE-N15-tests.txt`

### Non-functional (r69 — spec 01)
none

### Test plan (r69 — spec 01)
static (`test:e2e:unit`): AC-550 (1) · e2e prod build: AC-550 (2)

### Tasks (r69 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N15 | ☑ #1040 (train #1041) (test-only) `cartAddress` import ตรง + `createPromotion` local 3 ไฟล์ → `support/promotion.ts` + guard (กฎข้อ 195) | `e2e/core-n13-cart-address.unit.spec.ts`, `e2e/{core-14g-action-stale-jwt,core-40-discount-action-race,pay-28-cart-edit-paid-guard}.spec.ts`, (ใหม่ถ้าแยก) `e2e/core-n15-e2e-helpers.unit.spec.ts` | ~−45 + ~30 test | AC-550 | PR เอกสาร r69 | — |

CORE-N15 ∥ ทุก task r69 (ไม่มีไฟล์ร่วม) · closure `refund_email`: ไฟล์ที่แตะไม่อยู่ในรายการ e2e ของ `tools/ci/classify-changes.sh:50-58` (pay-19 + support ที่ import; `support/promotion.ts` ไม่แตะ)
→ CI ไม่รัน pay-19 (builder ยืนยันด้วย `e2e/ops-n2-refund-email-gate.unit.spec.ts`) · × feature: `support/promotion.ts` ไม่แก้; guard (1) ตรวจ `e2e/*.spec.ts` ของ feature
ตอน PR sync (grep บน develop ไม่พบไฟล์อื่น — ถ้า feature เพิ่มประกาศเองต้องย้ายบน feature ก่อน sync) · evidence `docs/evidence/r69/CORE-N15-tests.txt`

### Open questions (r69 — spec 01)
none

## Follow-up r71 — 404 ของ prefetch ลิงก์สินค้า + guard helper ของ e2e (2026-12-24 — owner "เริ่มเลย")
Status: accepted (owner 2026-12-24 ผ่าน session หลัก) · ตรวจบน develop `26d6d296` · ต่อจากกฎข้อ 195 · AC-560–561 (AC-559 = spec 09, AC-562–563 = spec 06; 520–531 = feature)
ที่มา: ROADMAP "follow-up หลัง r69" ข้อ (4) N-3 (qa #1043) และข้อ (6) (review #1040)
Out of scope: แก้หน้า product/route ของ Medusa ถ้าสาเหตุไม่ใช่ลิงก์ของเรา (บันทึกแล้วปิด) · `playwright.config.ts`

### สาเหตุ (path ใต้ `apps/storefront/`, ตรวจบน `26d6d296`)
- CORE-N16: qa #1043 N-3 เห็น 404 ของ RSC prefetch `/th/products/*` ใน console ที่ 1280 หลังเพิ่มสินค้า (มีบน develop ก่อน SFUI-N13) — ลิงก์สินค้าที่ render หลังเพิ่มสินค้าที่ 1280:
  `modules/layout/components/cart-dropdown/index.tsx:255`, `:270` (`/products/${item.product_handle}`), `modules/cart/components/item/index.tsx:121`; ยังไม่รู้ว่า 404 มาจาก handle ผิด/ว่าง
  หรือหน้า product ตอบ `notFound()` (ทำซ้ำในเครื่องไม่ได้ในการวางแผน — ต้องเริ่มด้วย e2e แบบ CORE-N3)
- CORE-N17: guard AC-550 (`e2e/core-n15-e2e-helpers.unit.spec.ts:24-28`) อ่านเฉพาะ `e2e/*.spec.ts` ชั้นบน — `e2e/support/*.ts` ประกาศ `createPromotion` ซ้ำได้โดยไม่ถูกจับ (ตอนนี้มีที่เดียว `support/promotion.ts:10`)

### What Medusa already gives us / Data model / Workflows / API routes
none (storefront/test เท่านั้น)

### Business rules (r71 — spec 01)
196. (CORE-N16) ลิงก์สินค้าที่ storefront render (cart dropdown, รายการใน `/cart`) ชี้ path ที่หน้า product ตอบ 200 — prefetch RSC ของลิงก์เหล่านั้นไม่ได้ 404;
     ถ้าสาเหตุคือ handle ว่าง/ผิด → ไม่ render ลิงก์ (แสดงชื่อเป็นข้อความ) เมื่อไม่มี handle; ถ้าสาเหตุอยู่นอกลิงก์ของเรา (หน้า product ของสินค้าที่ไม่อยู่ใน region ฯลฯ) → บันทึกสาเหตุใน evidence แล้วปิด
     (task ✕ แบบ CORE-N3 — ไม่แก้โค้ด)
197. (CORE-N17 — test-only) guard "ประกาศ `createPromotion` ที่เดียว" ของกฎข้อ 195 ตรวจ `e2e/*.spec.ts` และ `e2e/support/*.ts` (ยกเว้น `support/promotion.ts`)

### Acceptance criteria (r71 — spec 01)
- ✕ #1059 AC-560 (CORE-N16, กฎข้อ 196 — ปิดไม่มีโค้ด: ทำซ้ำได้ 3/3 แต่ 404 คือ segment prefetch MISS ของ Next.js 16.3.8 เมื่อลิงก์ชี้ pathname ของหน้าที่เปิดอยู่ ไม่ใช่ลิงก์ของเรา — `docs/evidence/r71/CORE-N16-tests.txt`) e2e ใหม่ `e2e/core-n16-product-link-prefetch.spec.ts` (prod build, 1280): login → เพิ่มสินค้า (helper เดิม) → เปิด cart dropdown และหน้า `/th/cart` →
  เก็บ response ทุกตัวที่ URL ตรง `/th/products/` ตลอด test → ไม่มี status 404 และ `href` ของลิงก์สินค้าทุกตัว (`page.request.get`) = 200;
  **red ก่อนแก้** — ถ้าผ่านบน develop: builder หา URL ที่ 404 จาก qa #1043 (artifact/บันทึก) แล้วลองซ้ำที่ 1280 ตามขั้นของ qa 3 ครั้ง; ทำซ้ำไม่ได้ → ปิด ✕ ไม่แก้โค้ด บันทึกผลใน `docs/evidence/r71/CORE-N16-tests.txt`;
  ทำซ้ำได้และสาเหตุอยู่ที่ลิงก์ของเรา → แก้ตามสาเหตุ + test ล้มก่อนแก้/ผ่านหลังแก้ + regression e2e ที่อ้าง `cart-dropdown`/`product-link` (grep testid);
  ทำซ้ำได้แต่สาเหตุอยู่นอกลิงก์ของเรา → บันทึกสาเหตุใน evidence แล้วปิด ✕ ไม่แก้โค้ด (ตรงกฎข้อ 196 — ผลจริงของ #1059)
- ☑ #1055 (train #1060) AC-561 (CORE-N17, กฎข้อ 197) static ต่อใน `e2e/core-n15-e2e-helpers.unit.spec.ts`: ไฟล์ใต้ `e2e/support/*.ts` ที่ประกาศ `createPromotion` = `["promotion.ts"]` เท่านั้น;
  self-check: fixture string ที่ประกาศถูกจับ (ใช้ `declaresPromotion` เดิม); test เดิมของไฟล์ผ่านโดยไม่แก้ค่าที่คาด

### Test plan (r71 — spec 01)
e2e prod build: AC-560 · static (`test:e2e:unit`): AC-561

### Tasks (r71 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N16 | ✕ #1059 ปิดไม่มีโค้ดตามกฎข้อ 196 — ทำซ้ำได้ แต่สาเหตุอยู่นอกลิงก์ของเรา (Segment Cache ของ Next.js 16.3.8 ตอบ 404 MISS ต่อ segment เมื่อ dropdown บน PDP ลิงก์ไปสินค้าเดียวกัน; href = 200; ผลแค่ console) — งาน: 404 ของ prefetch ลิงก์สินค้าที่ 1280 หลังเพิ่มสินค้า เริ่มด้วย e2e red แล้วปิดตามกฎข้อ 196 | `e2e/core-n16-product-link-prefetch.spec.ts` (ใหม่), (ถ้าทำซ้ำได้) `modules/layout/components/cart-dropdown/index.tsx`, `modules/cart/components/item/index.tsx` | ~0–15 LOC + ~60 test | AC-560 | PR เอกสาร r71 | ✓ ถ้ามีการแก้โค้ด (1280: dropdown/cart ลิงก์สินค้าเปิดได้, console ไม่มี 404) |
| CORE-N17 | ☑ #1055 (train #1060) (test-only) guard `createPromotion` ครอบ `e2e/support/` (กฎข้อ 197) | `e2e/core-n15-e2e-helpers.unit.spec.ts` | ~0 + ~10 test | AC-561 | PR เอกสาร r71 | — |

∥ กัน · closure `refund_email`: CORE-N16 แตะ `modules/cart/*`/`modules/layout` (ถ้าแก้ — `modules/cart/*` อยู่ใน closure → pay-19) · CORE-N17 ไม่อยู่ ·
× feature: guard AC-561 ตรวจ `e2e/support/` ของ feature ตอน PR sync (ถ้า feature ประกาศ `createPromotion` ใน support ต้องย้ายบน feature ก่อน) · evidence `docs/evidence/r71/<TASK>-tests.txt` ·
**ผลจริง**: #1054 (spec) → train #1060 (CORE-N17 #1055) → CORE-N16 ✕ #1059 (e2e probe + evidence; ไม่ตั้ง task `prefetch={false}` — reviewer + session หลัก) · ปิด 2026-12-24 ·
follow-up (ยังไม่มี task — ROADMAP "follow-up หลัง r71"): ตอน bump Next.js ลอง probe CORE-N16 ซ้ำตามวิธีใน `docs/evidence/r71/CORE-N16-tests.txt`; (review #1055) filter `.ts` นับ `support/*.unit.spec.ts` ด้วย (ยอมรับ)

### Open questions (r71 — spec 01)
none

## Follow-up r73 — ผลทดสอบของ owner: ส่วนลด VAT, checkout ไม่มี JWT, สถานะ order, ลิงก์ /buy, เพดานจำนวน, เหตุผลการคืน (2026-12-25)
Status: done (☑ 11 task #1068–#1083 — ปิด r73 2026-12-25; owner อนุมัติเรื่องจากผลทดสอบ 2026-12-25; Q-R73-1 = ก, Q-R73-2 = ก, Q-R73-3 = ก — owner 2026-12-25; แก้ตาม review #1067) · ตรวจบน develop `c6176bdb` · ต่อจากกฎข้อ 197 · AC-566–575, AC-581–585, AC-588–589
(เพิ่ม 2026-12-25: CORE-N27/N28 กฎ 207–208 ตรวจบน develop `9179c3e4`; AC-586–587 = spec 04 GB-N11 — session หลักยืนยัน 584–589 กับ feature)
(AC-576 = spec 09, AC-577–578 = spec 06, AC-579–580 = spec 04; AC-515–519, 532–539 สงวน; 520–531 = feature — review #1067 ยืนยัน 566–580 ว่างทั้ง develop และ feature; 581–583 ว่างบน develop — session หลักยืนยันกับ feature)
Goal (owner's words — ผ่าน session หลัก): "ส่วนลดแบบบาทหักเกิน 7%" · "เข้าหน้า checkout ตอนไม่มี JWT เจอ 404" · "คำสั่งซื้อที่ยกเลิกยังขึ้นยังไม่จัดเตรียม" · "หน้ารายการคำสั่งซื้อไม่แสดงสถานะ" ·
"ลิงก์ /buy ที่ผิดตอบ text/plain และมี variant id" · "เพดานจำนวนตามสต็อก — จำกัดตามสต็อก" · "เหตุผลการคืนสินค้า — สร้างรายการเหตุผล + บังคับเลือก"
Out of scope: login แล้วแต่ไม่มี cart เปิด `/checkout` (คง 404 เดิม — backlog) · เพดานจำนวนหักจำนวนที่อยู่ในตะกร้าแล้วบน PDP (ใช้ `inventory_quantity` ตรงตามที่ owner ระบุ) · ช่องจำนวนต่อแถวของซื้อกลุ่ม (กฎ 90 spec 09 เดิม) ·
แก้ฟอร์ม promotion ของ `@medusajs/dashboard` · สถานะอื่นของ order นอกจาก `canceled`

### สิ่งที่พบจากโค้ด (`c6176bdb`, path ใต้ `apps/`)
- (1) `@medusajs/dashboard` 2.23.1 `promotion-create-*.mjs:300` ตั้ง default `is_tax_inclusive: false` และ `:380` **ส่ง key นี้ใน body เสมอ** (ฟอร์มแก้ `promotion-edit-details-*.mjs:103` ก็ส่งเสมอ และ `:127` ตั้ง false เมื่อไม่ใช่ fixed+standard)
  → middleware แบบ "ใส่เมื่อไม่มีค่า" ไม่ช่วย; region/สกุล THB รวมภาษี (`backend/src/scripts/seed.ts:149,170`); Medusa คิด fixed ที่ `is_tax_inclusive=false` เป็นยอดก่อนภาษี (`@medusajs/promotion` `compute-actions/line-items.js:43-90`)
  → ฿100 ลดจริง ≈ ฿107; percentage ไม่กระทบ (`core-64-promotion-tax-inclusive.spec.ts:163-173`); เดิม owner ตัดสิน Q-C11 = ก (คู่มือเท่านั้น — กฎข้อ 122) → **r73 owner เปลี่ยนเป็นกันในระบบ (Q-R73-1 = ก)**
  — ฟอร์มแก้ (`promotion-edit-details-*.mjs:98-112`) ส่ง `application_method` ทุกครั้ง (`value`/`type`/`allocation`/`max_quantity`) **โดยไม่มี `currency_code`/`target_type`** (review #1067);
  buy-get: `compute-actions/buy-get.js` ของ 2.23.1 อ่าน `is_tax_inclusive` แต่ dashboard ซ่อนสวิตช์และฟอร์มแก้ตั้ง false (`:127`);
  ส่วนลดค่าส่ง: `compute-actions/shipping-methods.js` **ไม่อ่าน** `is_tax_inclusive` (ฐาน `method.subtotal` ก่อนภาษี — `:40-85`) → fixed ค่าส่งน่าจะหักเกินแม้ตั้ง true (ยังไม่ยืนยัน — CORE-N25);
  zone ของ admin 2.23.1 สำหรับ promotion (`@medusajs/admin-shared`): `promotion.list.before/after`, `promotion.details.before/after`, `promotion.details.side.before/after` — **ไม่มี zone ในฟอร์มสร้าง/แก้**
- (2) `storefront/src/app/[countryCode]/(checkout)/checkout/page.tsx:43-46`: ไม่มี cart → `redirectIfStaleSession` (ทำงานเฉพาะมี JWT — `lib/data/session.ts:39-41`) แล้ว `notFound()` → ไม่มี JWT = 404
- (4)(5) `modules/order/components/order-details/index.tsx:66` แสดง `fulfillment_status` อย่างเดียว ไม่อ่าน `order.status`; `modules/account/components/order-card/index.tsx` ไม่มีสถานะ;
  `listOrders` (`lib/data/orders.ts:53`) ได้ `status`, `metadata` จาก default ของ Medusa (`api/store/orders/query-config.js:6-17`) แต่ `fulfillment_status`/`payment_status` ต้องขอ `+` (allowed extra `:70-71`)
- (6) `app/buy/[items]/route.ts:22-24` ตอบ `text/plain` ด้วยข้อความจาก `buyFromPermalink` (`lib/util/server-cart.ts:98,105,116,126`) — `:116` ใส่ variant id; ข้อความเดียวกันขึ้นในฟอร์ม login (`lib/data/customer.ts:331-332`);
  มีกลไก notice ของ `/cart?error=` แบบ allow-list อยู่แล้ว (`lib/util/cart-error.ts`, testid `cart-error-notice`)
- (8) PDP `PDP_QUANTITY_OPTIONS` คงที่ 1..10 (`lib/util/pending-add-to-cart.ts:14`; ใช้ที่ `modules/products/components/product-actions/index.tsx:312`) — variant ของ PDP มี `inventory_quantity` (`lib/data/products.ts:78`);
  `/cart` `cartQuantityOptions(quantity)` (`lib/util/cart-quantity-options.ts`) — cart ไม่มี `inventory_quantity` ของ variant (`lib/data/cart.ts:82` ขอ `*items.variant` ซึ่งไม่ใช่ field คำนวณ) แต่ `GET /store/product-variants` ของ Medusa
  คำนวณ `inventory_quantity` ตาม sales channel ให้ (`api/store/product-variants/route.js:12-33`) — อ่านได้ครั้งเดียวต่อหน้าด้วย `id[]`
- (10) ฟอร์มขอคืน: ช่องเหตุผลแสดงเมื่อ `reasons.length > 0` (`modules/returns/components/return-request-form/index.tsx:88`) ไม่บังคับ; schema `lib/forms/return-request.ts` ตรวจแค่จำนวน; `requestReturn` (`lib/data/returns.ts:83-107`)
  ส่ง `reason:<item_id>` ว่างได้; backend ไม่มี return reason (`grep return_reason apps/backend/src` ว่าง); มี `src/migration-scripts/` (รันครั้งเดียวต่อ DB ตอน `db:migrate` — ตัวอย่าง `region-store-policies.ts`)
  และ `createReturnReasonsWorkflow` ของ `@medusajs/core-flows` 2.23.1 (`dist/return-reason/workflows/create-return-reasons`)

### What Medusa already gives us (r73 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ส่วนลดรวมภาษี | `Promotion.is_tax_inclusive` + การคำนวณใน Promotion module | extend: middleware ของเราบน `POST /admin/promotions(/:id)` บังคับค่า (ADR-011 ภาคผนวก r73) + migration script แก้ของเดิม |
| promotion เดิมที่ตั้งผิด | migration scripts (`src/migration-scripts`) + `updatePromotionsWorkflow` | use as-is (script ใหม่) |
| ข้อความในหน้า promotion | admin widget zone `promotion.list.before`/`promotion.details.before` + `Alert` ของ `@medusajs/ui` + i18n ของ admin | use as-is (widget ใหม่ — ฟอร์มสร้าง/แก้ไม่มี zone) |
| ส่วนลดค่าส่ง fixed | Promotion module คิดจาก `method.subtotal` ไม่อ่าน `is_tax_inclusive` (2.23.1) | extend: ปฏิเสธที่ middleware เดียวกันถ้า probe ยืนยัน (กฎ 205) — ไม่แก้การคำนวณของ Medusa |
| login แล้วกลับหน้าเดิม | ของเรา: `loginPathForReturn`/`safeReturnTo` (CORE-103) | use as-is |
| สถานะ order | `order.status` (`canceled`) + `fulfillment_status`/`payment_status` ของ Store API | use as-is (ขอ field) |
| badge | shadcn `Badge` (`src/components/ui/badge.tsx` มีแล้ว) | use as-is |
| notice หน้าตะกร้า | ของเรา: `cartErrorNotice` (PAY-12) | extend allow-list |
| สต็อกคงเหลือ | `GET /store/product-variants` + `inventory_quantity` (sales channel) | use as-is |
| เหตุผลการคืน | Return reason ของ Order module + `createReturnReasonsWorkflow` + `GET /store/return-reasons` + Settings → Return Reasons ของ admin | use as-is (seed ผ่าน migration script) |
| รูป/ชื่อสินค้าในการ์ด order (CORE-N27) | `items[].thumbnail`/`title` ของ `GET /store/orders` (มีใน response เดิม); shadcn `Item` (`ItemMedia variant="image"`, `ItemContent`) | use as-is — `shadcn add item` (ยังไม่มีใน `src/components/ui/`) + `Thumbnail` เดิมของเรา (placeholder + `next/image`) |
| widget ข้อความ VAT ขึ้นบนสุด (CORE-N28) | layout configuration ของ zone (Settings module `getSystemDefaultLayoutConfiguration`/`setSystemDefaultLayoutConfiguration`; แอดมินปรับเองด้วย "Customize layout") — dashboard 2.23.1 ทิ้ง `.before` แล้ววาง widget ท้ายคอลัมน์หลัก | extend: migration script ตั้ง default layout แบบ PAY-10 (`order-refund-blocked-layout.ts`) |

### Data model / Workflows / API routes
none ใหม่ — CORE-N18 เพิ่ม middleware ใน `src/api/admin/promotions/` (ไม่ใช่ route ใหม่) + migration script 1 ตัว; CORE-N25 ต่อ middleware เดียวกัน + script รายงาน 1 ตัว (ถ้า probe ยืนยัน);
CORE-N23 migration script 1 ตัว (ใช้ workflow ของ Medusa); CORE-N26 admin widget 1 ตัว; CORE-N27 storefront component 1 ตัว (ไม่มี API ใหม่);
CORE-N28 migration script 1 ตัว (Settings module ของ Medusa — layout configuration)

### Business rules (r73 — spec 01)
198. (CORE-N18 — **แทนกฎข้อ 122 (a)(c) และ Q-C11 = ก** — owner Q-R73-1 = ก, Q-R73-2 = ก 2026-12-25; ADR-011 ภาคผนวก r73 accepted) promotion ที่สร้าง/แก้ผ่าน `POST /admin/promotions` และ
     `POST /admin/promotions/:id` ของ Medusa ที่ **ค่าผล** ของ `application_method.type` = `"fixed"`, `target_type` ≠ `"shipping_methods"` (ครอบ items/order และ buy-get ที่ target เป็น items) และ `currency_code`
     มี price preference `currency_code` = `is_tax_inclusive: true` (THB ของร้าน) → backend บันทึก `is_tax_inclusive: true` **เสมอ** ไม่ว่า body ส่ง `false`/ไม่ส่ง (รวมต้นแบบ `GBT-*` ที่แก้ที่หน้า promotion — Q-R73-2 = ก):
     (a) แก้ค่าที่ handler ของ Medusa อ่านจริง (`req.validatedBody` — route ของ promotion ใช้ค่านี้ ตรวจแล้วใน review #1067; builder ยืนยันด้วย integration ที่อ่านค่าจาก DB) ไม่เพิ่ม route;
         **ค่าผล = field ต่อ field**: `type`/`target_type`/`currency_code` ที่ body ไม่ส่ง (รวมกรณี body มี `application_method` แต่ไม่มี key นั้น — รูปของฟอร์มแก้ `promotion-edit-details-*.mjs:104-112`) ใช้ค่าของ promotion เดิม
         (query.graph ครั้งเดียวต่อ request — ใช้ตัว cache `once` เดิมของ `group-buy-lock.ts`); create ไม่มี currency → ไม่แตะ; percentage ไม่แตะ (ผลสุทธิเท่ากันทั้งสองค่า — ยืนยันด้วย AC-566 (4));
         ส่วนลดค่าส่ง (`shipping_methods`) ไม่อยู่ในกฎนี้ (→ กฎ 205); สกุลที่ไม่รวมภาษีไม่แตะ;
     (b) ลำดับ middleware: guard GB เดิมของ `adminPromotionLockMiddlewares` (GB-* locked, campaign, status) ทำก่อน — ข้อความ error เดิมไม่เปลี่ยน; conflict ที่ `src/api/middlewares.ts` เก็บทั้งสองฝั่ง (CLAUDE.md);
     (c) migration script ใหม่ `src/migration-scripts/promotion-fixed-tax-inclusive.ts`: promotion ที่เข้าเงื่อนไขข้างต้นและ `is_tax_inclusive = false` → `true` ด้วย `updatePromotionsWorkflow` **ยกเว้น** promotion ที่มี link
         `group_buy_group` (`GB-*` — ส่วนลดของกลุ่มล็อก กฎข้อ 48 spec 04); ต้นแบบ `GBT-*` แก้ได้ (มีผลกับกลุ่มใหม่เท่านั้น — ADR-011 ข้อ 3); log จำนวนที่แก้ (ไม่ log code); idempotent (รันซ้ำไม่แก้อะไร)
     (d) ข้อความใน admin: widget ของกฎ 206 (CORE-N26); คู่มือ `docs/guides/admin-promotions.md` เปลี่ยนเป็น "ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT — ระบบตั้ง Tax inclusive ให้อัตโนมัติ สวิตช์ที่ปิดจะถูกเปิดเมื่อบันทึก"
     (e) workflow ภายในของเรา (`createGroupBuyCampaignWorkflow`, `createGroupWorkflow`, script) ไม่ผ่าน route นี้; API `POST /admin/group-buy/campaigns` คงรับ `false` (Q-R73-2 = ก, ADR-011 หมายเหตุ 2026-10-26)
     (f) e2e/integration ที่สร้าง fixed ผ่าน `POST /admin/promotions` โดยไม่ส่ง/ส่ง `false` (เช่น `e2e/pay-27-promptpay-amount-changed.spec.ts:60`) ได้ส่วนลดเปลี่ยน → builder grep `type: "fixed"` ใน `e2e/` และ `integration-tests/`
         แล้วรันไฟล์ที่เจอ; ค่าที่คาดที่ผูกกับการคลาด 7% แก้ให้เป็นยอดตรง (หรือย้าย test ที่ตั้งใจทดสอบ `false` ไปสร้างด้วย workflow ตรง)
199. (CORE-N19 — ต่อกฎข้อ 164f) เปิด `/<cc>/checkout` (+ query) **ไม่มี cookie `_medusa_jwt`** → 307/303 ไป `loginPathForReturn(cc, <path+query ปัจจุบันที่ผ่าน `safeReturnTo`>)` (เช่น `/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dpayment`)
     ไม่ใช่ 404; ตรวจก่อนอ่าน cart (ไม่ยิง backend); มี JWT → ทางเดิมทั้งหมด (PAY-12/18/32, กฎข้อ 164f, 110a) ไม่เปลี่ยน; login สำเร็จกลับ `/<cc>/checkout…` ตามกฎข้อ 165 (CORE-29 กู้ตะกร้า)
200. (CORE-N20) สถานะ order ที่ลูกค้าเห็น — helper pure ตัวเดียว `orderStatusLabel(order)` ใน `lib/util/` (ย้าย `STATUS_LABELS` ของ `order-details/index.tsx` มาที่นี่):
     (a) `order.status === "canceled"` → "ยกเลิกแล้ว"; นอกนั้น → label ของ `fulfillment_status` (map เดิม) ; `payment_status` แสดงตาม map เดิม
     (b) หน้า order detail `order-status` ใช้ (a) (order ที่ยกเลิกไม่ขึ้น "ยังไม่จัดเตรียม")
     (c) การ์ดในหน้ารายการ (`order-card`) แสดง `Badge` ของ shadcn testid `order-card-status` ข้อความตาม (a); `canceled` ใช้ variant `destructive` อื่นๆ `secondary` (variant ที่ `badge.tsx` มี); `listOrders` ขอ `+fulfillment_status`
         (และ `+payment_status` ถ้า helper ใช้) — ไม่มี request เพิ่ม
201. (CORE-N21) `/buy/[items]` ที่ใช้ไม่ได้: ลูกค้าไม่เห็น `text/plain` และไม่เห็นรหัสภายใน (variant id/รูปแบบ `{variant_id}`):
     (a) `buyFromPermalink` คืน `{ error: <code> }` จากชุด `buy_invalid_link | buy_region | buy_not_found | buy_unavailable` แทนข้อความ; ข้อความไทยอยู่ใน allow-list ของ `cart-error.ts`
         (เช่น "ลิงก์สั่งซื้อนี้ไม่ถูกต้อง", "ร้านยังไม่จัดส่งไปยังประเทศที่ระบุ", "ไม่พบสินค้าในลิงก์นี้ หรือสินค้าเลิกขายแล้ว", "มีสินค้าบางรายการในลิงก์นี้ที่ซื้อไม่ได้ในขณะนี้") — ไม่มีอักษรละติน ≥ 2 ตัวติดกัน
     (b) route ตอบ 303 ไป `/<cc>/cart?error=<code>` (ไม่มี cc ที่ใช้ได้ → `/cart?error=<code>` ให้ middleware เลือกประเทศ) header `Cache-Control: no-store` + `Referrer-Policy: no-referrer` เดิม; หน้า `/cart` แสดง `cart-error-notice` (ไม่สร้างหน้าใหม่)
     (c) login/สมัครที่กลับจาก `/buy` (customer.ts `continueAfterAuth`) แล้วลิงก์ใช้ไม่ได้ → redirect ไป `/<cc>/cart?error=<code>` เดียวกับ (b)
         (session ตั้งแล้ว — คืน error บนฟอร์มไม่ได้ เพราะหน้า render dashboard และ URL ค้าง `return_to` ที่มี variant id — qa #1069 D1); ทาง login/checkout ที่สำเร็จไม่เปลี่ยน
     (d) ข้อความเดิม 4 ข้อความอยู่ใน `e2e/support/sfui-baseline.json` ฟิลด์ `thai` (`:743`, `:820`, `:834`, `:1087` — review #1067) → แทนด้วยข้อความใหม่ของ (a) ให้ `sfui-baseline.unit.spec.ts` (AC-5) ผ่าน;
         ไฟล์นี้ PAY-N11 แก้ด้วย (ข้อความ `promptpay-awaiting-order`) → ตัวที่ merge ทีหลัง sync แล้วเก็บทั้งสองฝั่ง
202. (CORE-N22 — owner r73 "จำกัดตามสต็อก"; **แก้กฎข้อ 102b และ 106d**) เพดานตัวเลือกจำนวน:
     (a) helper pure `stockCap(variant)` ใน `lib/util/inventory.ts`: `manage_inventory` เปิดและ `allow_backorder` ปิด → `max(0, inventory_quantity ?? 0)`; นอกนั้น → `null` (ไม่จำกัด)
     (b) PDP: ตัวเลือก = 1..`min(10, cap)` (cap null → 1..10 เดิม); เปลี่ยน variant แล้วค่าที่เลือกเกินเพดาน → จำนวนที่แสดงและที่ส่งไป add-to-cart เป็นค่าที่ clamp ตอน render (`min(ค่าที่เลือก, เพดาน)`)
         โดย state ค่าที่เลือกเดิมคงไว้ — กลับไป variant ที่สต็อกมากกว่าจะเห็นค่าเดิม (ไม่ setState ใน effect — แก้ถ้อยคำตอนปิด r73 จาก "ปรับเป็นเพดาน"); cap = 0 → ปุ่มสินค้าหมดเดิม (`isVariantInStock`) ไม่เปลี่ยน;
         no-JS `/cart/add` clamp เดิม (backend ตรวจ); `inventory_quantity` ของ PDP มาจาก `listProducts` ที่ `cache: "force-cache"` จึงอาจล้าสมัยได้เท่ากับ `isVariantInStock` ปัจจุบัน — ยอมรับ (backend ตรวจซ้ำ)
     (c) `/cart`: อ่าน `GET /store/product-variants?id[]=<variant ของทุก line>&fields=id,manage_inventory,allow_backorder,+inventory_quantity&limit=<จำนวน id>` (ค่าเริ่มต้น limit 50 —
         แบบ `findMissingVariantIds` `server-cart.ts:53`) **ครั้งเดียวต่อหน้า** (ไม่ cache — สต็อกเปลี่ยนบ่อย); `cartQuantityOptions(quantity, cap)`
         = 1..`min(10, cap)` ∪ {`quantity`} (เรียง ไม่ซ้ำ — จำนวนจริงของ line แสดงเสมอ) ; cap null → เดิม (1..10 ∪ quantity>10)
     (d) line ที่ `quantity > cap` และ cap ≥ 1 → ข้อความใต้ line testid `cart-item-stock-notice` "สินค้าเหลือ {cap} ชิ้น กรุณาลดจำนวน"; cap = 0 → "สินค้าหมดแล้ว กรุณาลบออกจากตะกร้า" และ `product-select-button` disabled
         (ปุ่มลบยังใช้ได้); ด่านตรวจสต็อกก่อนตัดเงิน (ADR-047) และข้อความ `INSUFFICIENT_INVENTORY_MESSAGE` ของกฎข้อ 106 คงเดิม
     (e) อ่านสต็อกล้ม → cap null ทุก line (พฤติกรรมเดิม ไม่แสดง notice ไม่บล็อก); backend ตรวจซ้ำเหมือนเดิม
203. (CORE-N23 — owner r73 "สร้างรายการเหตุผล"; **แทน Q-R51-7 = ก ของ spec 09 กฎ 93b**) migration script `src/migration-scripts/return-reasons-th.ts` สร้าง return reason ไทย 5 รายการด้วย `createReturnReasonsWorkflow`:
     `value`/`label` = `damaged`/"สินค้าชำรุดหรือเสียหาย", `wrong_item`/"ได้รับสินค้าผิด", `not_as_described`/"สินค้าไม่ตรงตามคำอธิบาย", `changed_mind`/"เปลี่ยนใจ", `other`/"อื่นๆ";
     idempotent ตาม `value` (มีแล้วข้าม — ไม่แก้ label ที่ร้านแก้เอง); เหตุผลที่ใช้ migration script แทน seed: รันกับ DB ที่มีอยู่แล้ว (dev/staging/prod) และ DB ใหม่ครั้งเดียวตอน `db:migrate` (seed รันหลัง migrate จึงได้ด้วย)
     และไม่รันซ้ำ → ร้านลบ reason ทิ้งแล้วไม่ถูกสร้างคืน; `seed.ts` ไม่แก้
204. (CORE-N24 — owner r73 "บังคับเลือก") ฟอร์มขอคืน:
     (a) `returnRequestSchema` เป็น factory `returnRequestSchema({ reasonIds })` ใน `lib/forms/return-request.ts` — ตัวเดียวทั้ง client (`useActionForm`) และ `requestReturn`; `reasonIds` ไม่ว่าง → ทุก `quantity:<id>` > 0
         ต้องมี `reason:<id>` ที่อยู่ใน `reasonIds` — ไม่ผ่าน → error ของช่องนั้น (`reason:<id>`, ข้อความ "กรุณาเลือกเหตุผลการคืน") แสดงใต้ `return-item-reason` testid `return-item-reason-error` + `aria-invalid`
         (กฎ 96–98 ของ spec 09 — focus ช่องแรกที่ผิดตามกฎ 111); แถวที่จำนวน 0 ไม่บังคับ
     (b) server: `requestReturn` อ่าน `listReturnReasons()` (no-store เดิม) แล้วใช้ schema เดียวกัน; reason id ที่ไม่อยู่ในรายการ → error เดียวกัน (ไม่ส่งไป Medusa);
         `ReturnRequestState` ตอนนี้คืนแค่ `error` string (`returns.ts:68-74`, `fieldErrors` ยังไม่ตั้ง) → ต้องคืน `fieldErrors` ของ `reason:<id>` ตามรูปของ `useActionForm` (กฎ 98 spec 09) ให้ client แสดงใต้ช่อง
     (c) ร้านลบ reason จนหมด (`[]`) หรืออ่านไม่ได้ (`listReturnReasons` คืน `[]`) → พฤติกรรมเดิม: ซ่อนช่อง ไม่บังคับ, hint "เลือกจำนวนสินค้าที่ต้องการคืน" (กฎ 93b spec 09)
     (d) error ระดับฟอร์มเดิม (ไม่เลือกสักชิ้น — `RETURN_NO_ITEM_MESSAGE`) คงเดิม
205. (CORE-N25 — owner อนุมัติ r73; test-first) ส่วนลดค่าส่งแบบ fixed (`target_type = "shipping_methods"`, `type = "fixed"`) ในสกุลรวมภาษี:
     (a) เริ่มด้วย integration ยืนยันพฤติกรรมจริงของ 2.23.1 (AC-581 (1)) — ค่าส่ง Standard ฿10 รวม VAT ของ seed + fixed ฿5 ที่ `is_tax_inclusive` ทั้ง `true`/`false` → วัด `shipping_discount_total`
         (หรือผลต่าง `shipping_total`) เทียบ 5 (±0.01) — issue medusajs/medusa#16996, #14819
     (b) **หักเกินจริง** (ทั้งสองค่าไม่เท่า 5): middleware ตัวเดียวกับกฎ 198 ปฏิเสธ `POST /admin/promotions` และ `POST /admin/promotions/:id` ที่ค่าผล (field ต่อ field แบบ 198a) เป็น fixed + `shipping_methods`
         + สกุลรวมภาษี ด้วย 400 `NOT_ALLOWED` ข้อความคงที่ `FIXED_SHIPPING_DISCOUNT_MESSAGE` แบบสองภาษา (dashboard แสดงข้อความดิบใน toast; admin e2e ล็อก `lng=en` — ข้อความ error เดิมของ middleware เป็นอังกฤษ):
         "ส่วนลดค่าส่งแบบจำนวนเงินคิดภาษีเกิน กรุณาใช้แบบเปอร์เซ็นต์ (100% = ส่งฟรี) / Fixed-amount shipping discounts over-deduct VAT; use a percentage instead (100% = free shipping)";
         percentage ของค่าส่งผ่านตามเดิม; คู่มือ `docs/guides/admin-promotions.md` เพิ่มหัวข้อนี้
     (c) promotion ค่าส่งแบบ fixed ที่มีอยู่แล้ว: migration script `src/migration-scripts/promotion-fixed-shipping-report.ts` **ไม่แก้อัตโนมัติ** (เปลี่ยน fixed → percentage เปลี่ยนความหมายของส่วนลด) — `logger.warn` จำนวนและ `id`
         ของ promotion ที่เข้าเงื่อนไข (ไม่ log code) ให้ ops ตัดสิน; ไม่มี → ไม่ log
     (d) **ไม่หักเกิน** (ค่าใดค่าหนึ่งเท่า 5): ไม่แก้โค้ด — ถ้า `true` ให้ยอดตรง ให้ขยายกฎ 198 ครอบ `shipping_methods` ด้วย (หยุดถาม planner ก่อน) มิฉะนั้นปิด ✕ พร้อม evidence `docs/evidence/r73/CORE-N25-tests.txt`
     (e) (owner 2026-12-25 เลือกทาง ก — review #1078) update ที่ผลลัพธ์ไม่ใช่ active ผ่านได้ (ปิดใช้งาน/แก้ตอนปิด) เปิดใช้งานกลับไม่ได้จนกว่าจะเปลี่ยนเป็น percentage:
         `POST /admin/promotions/:id` ที่ค่าผลเป็นตาม (b) ผ่านเมื่อ `status` ผลลัพธ์ (body ก่อน ค่าเดิมรอง — `promotionLinks` เดิม) ≠ `"active"`
         (เช่น `{ status: "inactive" }` ของตัวที่ active อยู่, แก้ชื่อ/วันที่/campaign/metadata หรือฟอร์ม Edit details ตอนปิด); ผลลัพธ์ `"active"` → 400 ข้อความเดิม;
         `POST /admin/promotions` (create) ปฏิเสธเสมอตาม (b); log ของ script (c) แนะนำ "ปิดใช้งาน แล้วเปลี่ยนเป็น percentage หรือลบ"
206. (CORE-N26 — owner Q-R73-1 = ก "ข้อความใน UI ว่ายอดส่วนลดเป็นยอดรวม VAT") widget admin `src/admin/widgets/promotion-tax-inclusive-note.tsx` zone `promotion.list.before` และ `promotion.details.before`
     (zone ที่ 2.23.1 มี — ไม่มี zone ในฟอร์มสร้าง/แก้):
     (a) `Alert` ของ `@medusajs/ui` (variant `info`) testid `promotion-tax-inclusive-note` ข้อความผ่าน i18n ของ admin (ADR-031 — `en` = "Fixed-amount discounts are VAT-inclusive. Tax inclusive is set automatically when you save.",
         `th` = "ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT ระบบตั้ง Tax inclusive ให้อัตโนมัติเมื่อบันทึก")
     (b) หน้า list แสดงเสมอ; หน้า detail แสดงเมื่อ promotion เป็น fixed และ target ไม่ใช่ `shipping_methods` (อ่านจาก `data` ของ widget — ไม่มี request เพิ่ม); เมื่อกฎ 205 (b) ใช้ → หน้า detail ของ fixed ค่าส่ง
         แสดงข้อความของกฎ 205 แทน (key i18n แยก)
     (c) ไม่มีปุ่ม/ฟอร์ม (ไม่ต้องกันกดซ้ำ); ใช้ของ Medusa ตามลำดับ CLAUDE.md ข้อ 1 (ไม่มี component ของ dashboard ที่ตรงกว่า `Alert`)
207. (CORE-N27 — owner 2026-12-25 "รูปสินค้าในการ์ดคำสั่งซื้อปกติใหญ่มาก") การ์ด `order-card` (`modules/account/components/order-card/index.tsx`) แสดงสินค้าเป็นแถวรูปเล็ก
     — ที่พบบน `9179c3e4`: `:65-73` grid `grid-cols-2 small:grid-cols-4` + `Thumbnail size="full"` (`w-full aspect-[9/16]` — `thumbnail/index.tsx:36,41`) → 1 รูปสูงหลายร้อย px;
     หน้าอื่นที่แสดงรูปสินค้าเล็กใช้กล่อง `w-16` (64px) + `Thumbnail size="square"` (`order/components/item/index.tsx:22-23`, cart preview `cart/components/item/index.tsx:128`); `globals.css` ไม่มี token ขนาดรูป → ใช้ spacing `size-16` ของ Tailwind (4rem = 64px):
     (a) component ใหม่ `OrderItemsPreview` ที่ `src/modules/common/components/order-items-preview/index.tsx` (ผู้ใช้จริง 2 ที่: `order-card` + แถวซื้อกลุ่มของ GB-N11 กฎ 64 spec 04 — ไม่ใช่ abstraction ล่วงหน้า)
         รับ `items: { id: string; title: string; thumbnail?: string | null; quantity: number }[]` และใช้ `orderPreview` เดิม (`lib/util/order-preview.ts` — สูงสุด 3 line, "+N" นับ line ที่ไม่แสดง; กฎ 43/AC-79 ไม่เปลี่ยน)
     (b) container testid `order-items-preview` = `grid grid-cols-1 small:grid-cols-3 gap-3 my-4` (390 = 1 รายการต่อแถว, ≥1024 = 3 คอลัมน์ — การ์ดที่มี ≤ 3 line สูงแถวเดียวที่ 1280);
         แต่ละรายการใช้ shadcn `Item` (เพิ่มด้วย `pnpm dlx shadcn@4.23.1 add item` — ไฟล์ `src/components/ui/item.tsx` ตรงตัวจาก CLI ห้ามแก้; CLI จะถามเขียนทับ `separator.tsx` ที่มีอยู่ → ตอบไม่เขียนทับ diff มีแค่ `item.tsx`; ADR-030) testid `order-item` บน `Item` (`size="sm"`, ปรับระยะด้วย className เช่น `p-0 gap-3 min-w-0`):
         `ItemMedia variant="image"` testid `order-item-thumbnail` className `size-16 shrink-0` ห่อ `Thumbnail` เดิม `size="square"` (placeholder เดิมเมื่อไม่มีรูป);
         `ItemContent` (`min-w-0 break-words`) มี `item-title` + "x" + `item-quantity` ด้วย element/class ข้อความเดิมของ `order-card/index.tsx:74-82` (ไม่ใช้ `ItemTitle` เพื่อคงตัวอักษร — ค่าที่คาดวัดจาก develop ตามข้อ (f))
     (c) "+N รายการ" (`order-card-more-count` เดิม, ข้อความ "+ N" และ "รายการ" เดิม) เป็นบรรทัดข้อความใต้ grid (ไม่ใช่ cell สูงเท่ารูป)
     (d) `Thumbnail` (`modules/products/components/thumbnail` — ของเรา ไม่ใช่ `components/ui/`) เพิ่ม prop `sizes?: string` (ไม่ส่ง = ค่าเดิม `:63` — ผู้ใช้อื่นไม่เปลี่ยน); `OrderItemsPreview` ส่ง `sizes="64px"`;
         `alt` คง "" (ชื่อสินค้าอยู่ข้างรูป)
     (e) ส่วนอื่นของการ์ดคงเดิม: เลข order + ป้าย "ซื้อกลุ่ม" (กฎ 63d spec 04) + badge สถานะ (กฎ 200c), วันที่/ยอด/"N ชิ้น", `order-details-link`; testid เดิม (`order-item`, `item-title`, `item-quantity`, `order-card-more-count`)
         และข้อความไทยใน `e2e/support/sfui-baseline.json` ยังพบใน `src/**` (AC-5) — ไม่แก้ baseline
     (f) ค่าที่ต้องคง (CLAUDE.md บทเรียน UI): builder วัด `getComputedStyle` ของ `item-title`/`item-quantity` (font-size/line-height/font-weight) และ `order-display-id`/`order-created-at` บน build ของ develop ฐาน
         แล้ว assert ค่าเดิมใน e2e (sfui-9d-font `:113-124` assert ของหัวการ์ดอยู่แล้ว)
208. (CORE-N28 — owner 2026-12-25; ต่อกฎ 206) widget `promotion-tax-inclusive-note` (CORE-N26 #1080) ขึ้น**บนสุด**ของคอลัมน์หลักทั้งหน้า list และ detail ของ promotion
     — ที่พบใน `@medusajs/dashboard` 2.23.1: `promotion-list-*.mjs:356-363` `LayoutComposer` `widgetsZonePrefix: "promotion.list"` (entry `PromotionListTable`),
     `promotion-detail-*.mjs:487-495` `widgetsZonePrefix: "promotion.details"` (entry แรก `PromotionGeneralSection`); suffix `.before` ถูกทิ้ง → widget ต่อท้ายคอลัมน์หลัก (ใต้ตาราง/section สุดท้าย) แบบเดียวกับ PAY-10 (spec 06 กฎข้อ 12):
     (a) migration script ใหม่ `src/migration-scripts/promotion-tax-inclusive-note-layout.ts` ตามแบบ `order-refund-blocked-layout.ts`: ต่อ zone `promotion.list` และ `promotion.details`
         อ่าน `settings.getSystemDefaultLayoutConfiguration(zone)` → ใส่ `widget:<id>` = `{ order: -1 }` แล้ว `setSystemDefaultLayoutConfiguration(zone, { widgets })` โดยเก็บ entry อื่นที่มีอยู่ทั้งหมด;
         `<id>` = `id` ใน `defineWidgetConfig` ของ `src/admin/widgets/promotion-tax-inclusive-note.tsx` บน #1080 (builder ตรวจชื่อจริง — คาดว่า `promotion-tax-inclusive-note`) และต้องเป็น string literal (admin-vite-plugin อ่านเฉพาะ literal)
     (b) **ไม่เขียนทับ**: zone ที่ default layout มี key `widget:<id>` อยู่แล้ว (แอดมิน/รอบก่อนกำหนดไว้ — ซ่อน/ย้าย) → ข้าม zone นั้น; layout ส่วนตัวของแอดมิน (user layout) ไม่แตะ; รันซ้ำ = ไม่เปลี่ยนอะไร (idempotent)
         และ log `info` เฉพาะ zone ที่ตั้งจริง
     (c) helper pure ใช้ร่วม: generalize `withRefundBlockedWidgetFirst` (`src/lib/order-refund-blocked-layout.ts`) เป็น `withWidgetFirst(widgets, key)` (ผู้ใช้ 2 ที่ — PAY-10 + CORE-N28) โดย export เดิมยังทำงานเท่าเดิม
         (unit `src/admin/lib/__tests__/order-refund-blocked.unit.spec.ts` ผ่านโดยไม่แก้ค่าที่คาด) — หรือคง helper เดิมแล้วเพิ่มตัวใหม่ถ้า generalize เกิน ~20 LOC (ระบุใน PR)
     (d) widget/ข้อความ/เงื่อนไขแสดงของกฎ 206 ไม่เปลี่ยน; ไม่เพิ่ม feature flag/route

### Acceptance criteria (r73 — spec 01)
- ☑ AC-566 (CORE-N18, กฎ 198 a/b) integration `integration-tests/http/core-n18-promotion-fixed-tax-inclusive.spec.ts` (fixture ของ `core-64-promotion-tax-inclusive.spec.ts` — สินค้า ฿1,070, seed): (1) `POST /admin/promotions` fixed items/each ฿100
  ส่ง `is_tax_inclusive: false` → `GET` ได้ `true` และ cart ได้ `discount_total` = 100 (±0.01); (2) ไม่ส่ง key → เหมือน (1); (3) fixed order/across → เหมือน (1);
  (4) percentage 10% items ส่ง `false` → คง `false` และ discount 107; ส่ง `true` → discount 107 เท่ากัน (ยืนยันว่าผลสุทธิไม่ขึ้นกับค่า);
  (5) promotion fixed เดิม (สร้างด้วย workflow ให้เป็น `false`) → `POST /admin/promotions/:id` ส่ง `{ is_tax_inclusive: false, code }` → `true`;
  (5b) body รูปเดียวกับฟอร์มแก้ของ dashboard: `{ code, status, is_automatic: false, is_tax_inclusive: false, application_method: { value: 100, type: "fixed", allocation: "each", max_quantity: 1 } }` (ไม่มี `currency_code`/`target_type`)
  → `true` และ discount 100; (5c) buy-get ที่ `application_method.type = "fixed"` สร้างผ่าน route ส่ง `false` → `true`; (6) `GB-*` ที่ผูกกลุ่ม → ได้ error locked เดิม (กฎ 48 spec 04);
  (7) `GBT-*` ของแคมเปญ (สร้างด้วย `POST /admin/group-buy/campaigns` ที่ `is_tax_inclusive: false` → คง `false` — API group buy ไม่ถูกบังคับ) แก้ผ่าน `POST /admin/promotions/:id` แบบ (5b) → `true`;
  test control เดิม AC-163 (`false` → คลาด) **เปลี่ยน**เป็นสร้างด้วย workflow ตรง (ไม่ผ่าน route) — ค่าที่คาดเดิม; ล้มบน develop: (1)(2)(3)(5)(5b)(5c)(7)
- ☑ AC-567 (CORE-N18, กฎ 198 c) integration ไฟล์เดียวกัน: รัน default export ของ `promotion-fixed-tax-inclusive.ts` กับ fixed `false` 1 ตัว, `GB-*` fixed `false` 1 ตัว (ผูก `group_buy_group`), percentage 1 ตัว →
  ตัวแรก `true`, อีกสองตัวไม่เปลี่ยน; รันซ้ำ → ไม่มีการเปลี่ยน; unit ของคู่มือตาม AC-163 (c) (ไฟล์ที่ CORE-64 เลือก — grep `admin-promotions.md` ใน `e2e/`) ปรับคำตามกฎ 198 d
- ☑ AC-568 (CORE-N19, กฎ 199) e2e `e2e/core-n19-checkout-no-session.spec.ts` (context ใหม่ไม่มี cookie): `page.goto("/th/checkout?step=payment")` → URL `/th/account?return_to=%2Fth%2Fcheckout%3Fstep%3Dpayment` (ล้มบน develop — 404)
  → login ด้วยลูกค้าที่มี cart สินค้า 1 ชิ้น (helper เดิม) → URL `/th/checkout` และ `addresses-heading` (CheckoutForm) + `checkout-summary-heading` (CheckoutSummary) มองเห็น (testid เดิมของหน้า — แก้ถ้อยคำตอนปิด r73: testid `checkout-form` ไม่มีในโค้ด); มี JWT ที่ใช้ได้แต่ไม่มี cart → ยังได้ 404 เดิม; e2e `core-102-*`/`core-103-*` ที่อ้าง `/checkout` ผ่าน
- ☑ AC-569 (CORE-N20, กฎ 200 a/b) unit `src/core-n20-order-status.test.ts`: `orderStatusLabel` ของ `{status:"canceled", fulfillment_status:"not_fulfilled"}` = "ยกเลิกแล้ว"; `{status:"pending", fulfillment_status:"shipped"}` = "จัดส่งแล้ว";
  render `OrderDetails` (showStatus) ของ order ที่ยกเลิก → `order-status` = "ยกเลิกแล้ว" (ล้มบน develop)
- ☑ AC-570 (CORE-N20, กฎ 200 c) e2e `e2e/core-n20-order-list-status.spec.ts`: ลูกค้ามี order 2 รายการ (helper เดิม; ยกเลิก 1 รายการด้วย `POST /admin/orders/:id/cancel`) → `/th/account/orders` แต่ละ `order-card` มี `order-card-status` —
  ที่ยกเลิก = "ยกเลิกแล้ว", อีกตัว = "ยังไม่จัดเตรียม" และมีอักษรไทย; หน้า detail ของตัวที่ยกเลิก `order-status` = "ยกเลิกแล้ว"; 390px การ์ดไม่ล้น (`scrollWidth ≤ innerWidth`)
- ☑ AC-571 (CORE-N21, กฎ 201) unit route `src/core-n21-buy-errors.test.ts` (mock แบบ `buy-route-thai.test.ts`): รูปแบบผิด, ประเทศผิด, variant ไม่พบ, สร้าง cart ล้ม → status 303, `location` = `/<cc>/cart?error=buy_*` ตามกรณี,
  ไม่มี body `text/plain`; `buy-route-thai.test.ts` ปรับเป็นตรวจข้อความใน allow-list (ไทย, ไม่มี `variant`/`{`); `sfui-baseline.unit.spec.ts` ผ่านหลังแทนข้อความใน `sfui-baseline.json` (กฎ 201d);
  e2e `e2e/core-n21-buy-link-error.spec.ts`: ลูกค้า login เปิด `/buy/variant_01NOTEXIST:1` (id ASCII ที่ไม่มีจริง — ผ่าน `ITEM_PATTERN` `server-cart.ts:59` จึงถึง `findMissingVariantIds`)
  → URL `/th/cart?error=buy_not_found`, `cart-error-notice` มีอักษรไทยและไม่มีข้อความ `variant_` (ล้มบน develop); เปิด `/buy/abc` (ไม่มี `:`) → `?error=buy_invalid_link`;
  ยังไม่ login เปิด `/buy/variant_01NOTEXIST:1` → หน้า login → login สำเร็จ → `/th/cart?error=buy_not_found` + `cart-error-notice` และ URL ไม่มี `variant_` (กฎ 201c — qa #1069 D1); unit ครอบทั้ง login และสมัคร
- ☑ AC-572 (CORE-N22, กฎ 202 a–c) unit `src/core-n22-stock-cap.test.ts`: `stockCap` ของ (managed, no backorder, 3) = 3, (managed, backorder) = null, (unmanaged) = null, (managed, -2) = 0;
  `cartQuantityOptions(2, 3)` = [1,2,3]; `(5, 3)` = [1,2,3,5]; `(1, null)` = [1..10]; `(12, null)` = [1..10,12]; PDP helper `pdpQuantityOptions(cap)` ของ 3 = [1,2,3], null = [1..10]
- ☑ AC-573 (CORE-N22, กฎ 202 b–e) e2e `e2e/core-n22-stock-cap.spec.ts` (สร้างสินค้า managed สต็อก 3 ผ่าน admin API แบบ helper เดิม): PDP `product-quantity-select-option` count 3 (ล้มบน develop — 10);
  เพิ่ม 2 ชิ้น → `/th/cart` `product-select-button-option` count 3; admin ปรับสต็อกเหลือ 1 → reload → `cart-item-stock-notice` มี "1" และอักษรไทย; ปรับเป็น 0 → notice สินค้าหมด + `product-select-button` disabled + `product-delete-button` (`cart/components/item/index.tsx:170`) ลบได้;
  e2e เดิมที่อ้าง `product-select-button`/`product-quantity-select` ผ่าน (grep `e2e/`)
- ☑ AC-574 (CORE-N23, กฎ 203) integration `integration-tests/http/core-n23-return-reasons.spec.ts`: รัน default export ของ script → `GET /store/return-reasons` (ลูกค้า login) มี 5 `value` ตามกฎ และ label มีอักษรไทย; รันซ้ำ → ยัง 5;
  ลบ `changed_mind` แล้วแก้ label ของ `damaged` → รันซ้ำ → สร้าง `changed_mind` กลับ 1 ตัว และ label ของ `damaged` คงค่าที่แก้ (กฎ "มีแล้วข้าม" — ครั้งแรกที่ migrate เท่านั้นที่รันจริงใน prod)
- ☑ AC-575 (CORE-N24, กฎ 204) unit `src/core-n24-return-reason-required.test.ts`: schema ที่ `reasonIds=["r1"]` — จำนวน 1 ไม่มีเหตุผล → issue path `reason:<id>`; เหตุผล `rx` → issue เดียวกัน; `r1` → ผ่าน; `reasonIds=[]` → ผ่านโดยไม่มีเหตุผล;
  render ฟอร์มของจริง: ส่งโดยเลือกจำนวนไม่เลือกเหตุผล → `return-item-reason-error` + `aria-invalid="true"` (ล้มบน develop); e2e `e2e/sfui-25b-manual-findings.spec.ts` (AC-83) ปรับให้เลือก `return-item-reason-option` ก่อนส่ง +
  ขั้นใหม่ "ไม่เลือกเหตุผล → `return-item-reason-error`"; e2e อื่นที่กด `return-submit-button` (grep) เลือกเหตุผลก่อนส่งและผ่าน;
  unit เดิมที่ใช้ schema (`lib/forms/return-request.test.ts`, `src/sfui-26h-return-form.test.tsx`, `src/sfui-25b-returns.test.ts`) ปรับเป็นเรียก factory (ค่าที่คาดเดิมเมื่อ `reasonIds=[]`) และผ่าน
- ☑ AC-581 (CORE-N25, กฎ 205) integration `integration-tests/http/core-n25-fixed-shipping-discount.spec.ts` (seed + cart ที่มี Standard ฿10): (1) **probe ก่อนแก้**: promotion fixed ฿5 `shipping_methods` สร้างด้วย workflow ตรง
  ทั้ง `is_tax_inclusive` true และ false → บันทึกส่วนลดค่าส่งที่ได้จริงลง evidence; ถ้าไม่เท่า 5 ทั้งคู่ (หักเกิน) → (2) `POST /admin/promotions` fixed `shipping_methods` THB → 400 + `FIXED_SHIPPING_DISCOUNT_MESSAGE`
  (มีอักษรไทย), percentage 100% `shipping_methods` → 200 และค่าส่ง = 0; `POST /admin/promotions/:id` ของ fixed ค่าส่งเดิม (สร้างด้วย workflow) ด้วย body รูปฟอร์มแก้ (ไม่มี `target_type`) → 400; fixed items เดิม → ผ่าน (กฎ 198);
  (กฎ 205e) fixed ค่าส่งเดิมที่ active → `{ status: "inactive" }` → 200 และใน DB เป็น inactive; inactive → แก้ code → 200; inactive → `{ status: "active" }` → 400 ข้อความเดิม;
  ฟอร์ม Edit details (มี `application_method`) ตอน inactive → 200 และในฟอร์มส่ง `status: "active"` → 400; create fixed ค่าส่งที่ status inactive/draft → 400;
  ถ้า probe เท่า 5 → task ปิดตามกฎ 205d (ไม่มี (2)–(3))
- ☑ AC-582 (CORE-N25, กฎ 205 c) integration ไฟล์เดียวกัน: รัน `promotion-fixed-shipping-report.ts` กับ fixed ค่าส่ง 1 ตัว + percentage ค่าส่ง 1 ตัว → ทั้งสองไม่เปลี่ยน และ log (ดักที่ `Transport.prototype.log` ของ winston แบบ
  `line-email-request.spec.ts` — CLAUDE.md) มี `id` ของตัว fixed และไม่มี code; ไม่มี fixed ค่าส่ง → ไม่มี log warn; unit คู่มือ (AC-163 c) ตรวจว่ามีหัวข้อส่วนลดค่าส่ง
- ☑ AC-583 (CORE-N26, กฎ 206) admin e2e `e2e/core-n26-promotion-tax-note.spec.ts` (`loginAdmin`, `lng=en` — ADR-031/040): หน้า `/app/promotions` มี `promotion-tax-inclusive-note` ข้อความ `en` ตามกฎ 206a;
  หน้า detail ของ fixed items → มี; ของ percentage → ไม่มี (`toHaveCount(0)`); unit i18n: key ของ widget มีทั้ง `en`/`th` และ `th` มีอักษรไทย (ตามรูปแบบ unit i18n เดิมของ ADR-031)
- ☑ AC-584 (CORE-N27, กฎ 207 a–d) unit `src/core-n27-order-items-preview.test.ts` (render ของจริง ไม่ mock `Item`/`Thumbnail`): `OrderItemsPreview` ของ 4 line → `order-item` 3 ตัว + `order-card-more-count` = 1;
  3 line → ไม่มี `order-card-more-count`; ทุก `order-item-thumbnail` มี class `size-16` และ `img` มี `sizes="64px"`; line ไม่มี thumbnail → placeholder (ไม่มี `img`);
  render `OrderCard` → มี `order-items-preview` และ**ไม่มี** `aspect-[9/16]` ใน HTML ของการ์ด (ล้มบน develop); `Thumbnail` ที่ไม่ส่ง `sizes` → `sizes` เดิม; `order-preview.test.ts` (AC-79) และ `gb-n10-order-card-group-buy.test.ts` ผ่านโดยไม่แก้
- ☑ AC-585 (CORE-N27, กฎ 207 b, e, f) e2e `e2e/core-n27-order-card-thumbnail.spec.ts` (`evidenceTarget` `{ feature: "r73", taskId: "CORE-N27" }`): สร้างสินค้าเอง 2 ตัวผ่าน admin API —
  ตัวหนึ่งตั้ง `thumbnail` = URL รูปของ `t-shirt` ใน seed (S3 ที่ `remotePatterns` อนุญาต) อีกตัวไม่มีรูป — แล้วสร้าง order ปกติด้วยแต่ละตัว 1 ใบ (helper เดิม) → `/th/account/orders` ที่ **390×844 และ 1280×800**
  (แก้ถ้อยคำตอนปิด r73: สินค้า seed มี thumbnail จริง จึงใช้เป็นเคส placeholder ไม่ได้):
  (1) ทุก `order-item-thumbnail` `getBoundingClientRect` กว้าง = สูง = 64 (±0.5) (ล้มบน develop — ไม่มี testid / กว้าง ≥ 150);
  (2) ความสูงของ `order-item` ≤ 96px; การ์ดของสินค้าที่มีรูปมี `img` ใน `order-item-thumbnail`, ของสินค้าที่ไม่มีรูปมี placeholder;
  (3) `item-title` = ชื่อสินค้า, `order-card-status` และ `order-display-id` ยังแสดง; 390: `document.documentElement.scrollWidth ≤ innerWidth`;
  (4) font ของ `item-title`/`item-quantity` = ค่าที่วัดบน develop (กฎ 207f — เขียนค่าคงที่ในไฟล์ test พร้อม comment ที่มา);
  e2e เดิมที่อ้าง `order-card` ผ่าน (grep — อย่างน้อย `core-store`, `sfui-9d-font`, `core-n20-order-list-status`, `gb-n10-paid-group-order-once`, `core-68-orders-pagination`, `core-78-orders-page-cleanup`,
  `core-108-pagination-chip`, `sfui-19c-search-pagination`, `thai-ui-cart-order`, `pay-29-promptpay-session-expired`, `group-buy-account-orders` (`:212-217` อ้าง `order-card`/`order-card-group-buy`)); `sfui-baseline.unit.spec.ts` (AC-5) ผ่าน
- ☑ AC-588 (CORE-N28, กฎ 208 a–c) integration `integration-tests/http/core-n28-promotion-note-layout.spec.ts` (`TEST_TYPE=integration:http`, Settings module จริง):
  (1) ไม่มี default layout → รัน default export ของ script → `getSystemDefaultLayoutConfiguration("promotion.list")` และ `("promotion.details")` มี `widget:<id>` `{ order: -1 }` (ล้มบน develop — ไม่มี script);
  (2) default layout ของ `promotion.details` มี entry อื่น (`core:PromotionGeneralSection` `{ order: 2 }`, `widget:x` `{ hidden: true }`) → entry เดิมคงอยู่ครบ + มี `widget:<id>`;
  (3) zone ที่มี `widget:<id>` `{ hidden: true }` อยู่แล้ว → หลังรัน**ยังเป็น** `{ hidden: true }` (ไม่ทับ); (4) รันซ้ำ → configuration ไม่เปลี่ยน (เทียบ deep equal) และไม่มี log `info` ครั้งที่สอง
  (ดัก log ที่ `Transport.prototype.log` ของ winston แบบ `line-email-request.spec.ts`); unit helper `withWidgetFirst` (ไฟล์ unit เดิมของ PAY-10 หรือไฟล์ใหม่) ครอบ undefined / มี entry อื่น / มี key แล้ว → `null`;
  unit เดิม `order-refund-blocked.unit.spec.ts` ผ่านโดยไม่แก้ค่าที่คาด
- ☑ AC-589 (CORE-N28, กฎ 208 a, d) admin e2e — ต่อไฟล์ `e2e/core-n26-promotion-tax-note.spec.ts` (`loginAdmin`, `lng=en` — ADR-031/040; CI รัน `db:migrate` ก่อน e2e จึงมี default layout แล้ว):
  หน้า `/app/promotions`: `promotion-tax-inclusive-note` อยู่**ก่อน**ตาราง — `boundingBox().y` ของ note < `y` ของ container ตาราง (`getByRole("table")` ภายใน `main` — container แคบที่สุดที่หาได้, ข้อยกเว้น 4 ADR-018)
  และ `toBeInViewport()` โดยไม่ scroll — ลำดับ `y` ตรวจแบบ `expect.poll` ไม่เกิน 10 วินาที (แก้ถ้อยคำตอนปิด r73 จาก "ทันทีหลังโหลด": `LayoutComposer` วาง widget ตามลำดับเดิมก่อน
  แล้วจัดใหม่เมื่อ layout configuration ของ zone โหลดเสร็จเป็น request แยก); หน้า detail ของ fixed items: note `y` < `y` ของ heading ของ section แรก (`PromotionGeneralSection` — role `heading` ชื่อ = code ของ promotion ภายใน `main`)
  และ `toBeInViewport()`; ล้มบน develop + #1080 (note อยู่ใต้ตาราง/section สุดท้าย); assert ของ AC-583 เดิมผ่าน

### Test plan (r73 — spec 01)
| ระดับ | AC |
|---|---|
| integration (`TEST_TYPE=integration:http`) | AC-566, 567, 574, 581, 582, 588 |
| unit (Vitest / Playwright unit / jest backend) | AC-569, 571, 572, 575, 583 (i18n), 584, 588 (helper) |
| e2e prod build | AC-568, 570, 571, 573, 575, 583 (admin), 585, 589 (admin) |

qa: CORE-N19 (redirect + login), CORE-N20 (badge 390/1280), CORE-N21 (notice), CORE-N22 (PDP/cart 390/1280), CORE-N24 (ฟอร์มคืน), CORE-N26 (admin list/detail) · evidence `docs/evidence/r73/<TASK>/`
- **CORE-N27 (owner ขอภาพก่อน/หลัง)**: qa เก็บ 4 ภาพใน `docs/evidence/r73/CORE-N27/` — `before-orders-390.png`, `before-orders-1280.png` (build ของ develop ก่อน merge — ลูกค้า/ข้อมูลชุดเดียวกับ AC-585),
  `after-orders-390.png`, `after-orders-1280.png` (branch ของ PR) — ภาพเต็มหน้า `/th/account/orders` ส่วนรายการ (≤ 5 รูป, PNG ≤ 300KB; รัน `test:e2e:unit evidence-budget` ก่อน push);
  `REPORT.md` ใส่ความสูงของ `order-card` แรกก่อน/หลังที่ 1280 และ 390 (ตัวเลขจาก `boundingBox`)
- **CORE-N28**: qa เก็บ `after-promotion-list-1280.png` + `after-promotion-detail-1280.png` (note อยู่บนสุด) และ `before-*` จาก develop + #1080 ถ้าทำได้ — admin `lng=en` ไม่ดึงข้อมูลลูกค้า

### Tasks (r73 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N18 | ☑ #1073 promotion fixed (items/order/buy-get) ของสกุลรวมภาษีบันทึก `is_tax_inclusive: true` เสมอ (ค่าผล field ต่อ field) + migration script แก้ของเดิม (กฎ 198) | `src/api/admin/promotions/` (middleware ใหม่), `src/api/middlewares.ts`, ใหม่ `src/migration-scripts/promotion-fixed-tax-inclusive.ts`, integration ใหม่ + `core-64-promotion-tax-inclusive.spec.ts`, `docs/guides/admin-promotions.md`, e2e/integration ที่สร้าง fixed ผ่าน route (198f) | ~100 + ~230 test | AC-566–567 | PR เอกสาร r73 | — (backend) |
| CORE-N25 | ☑ #1078 (test-first; probe หักเกิน 5.35 ทั้ง true/false → 205b/c) ส่วนลดค่าส่ง fixed: probe → หักเกิน = 400 + ข้อความให้ใช้ percentage + script log ของเดิม / ไม่หักเกิน = ✕ evidence (กฎ 205) | middleware ของ CORE-N18, ใหม่ `src/migration-scripts/promotion-fixed-shipping-report.ts`, integration ใหม่, `docs/guides/admin-promotions.md` | ~60 + ~150 test | AC-581–582 | PR เอกสาร r73, **CORE-N18** (ไฟล์ middleware + คู่มือร่วม) | — |
| CORE-N26 | ☑ #1080 widget admin "ยอดส่วนลดแบบจำนวนเงินเป็นยอดรวม VAT" ที่ list + detail ของ promotion (กฎ 206) | ใหม่ `src/admin/widgets/promotion-tax-inclusive-note.tsx`, `src/admin/i18n/json/{en,th}`, e2e admin ใหม่ | ~50 + ~80 test | AC-583 | PR เอกสาร r73, **CORE-N18** (ข้อความอ้างพฤติกรรมของ N18), CORE-N25 ถ้าเพิ่มข้อความค่าส่ง (206b) | ✓ (admin) |
| CORE-N19 | ☑ #1070 `/checkout` ไม่มี JWT → login + `return_to` (กฎ 199) | `app/[countryCode]/(checkout)/checkout/page.tsx`, e2e ใหม่ | ~10 + ~60 test | AC-568 | PR เอกสาร r73 | ✓ |
| CORE-N20 | ☑ #1072 (train #1077) สถานะ "ยกเลิกแล้ว" หน้า detail + badge สถานะในรายการ (กฎ 200) | ใหม่ `lib/util/order-status.ts`, `order/components/order-details/index.tsx`, `account/components/order-card/index.tsx`, `lib/data/orders.ts`, unit + e2e ใหม่ | ~50 + ~120 test | AC-569–570 | PR เอกสาร r73 | ✓ |
| CORE-N21 | ☑ #1069 (train #1077) `/buy` ผิด → `/cart?error=buy_*` ข้อความไทยไม่มีรหัส (กฎ 201) | `app/buy/[items]/route.ts`, `lib/util/server-cart.ts`, `lib/util/cart-error.ts`, `lib/data/customer.ts`, `buy-route-thai.test.ts`, `e2e/support/sfui-baseline.json` (ร่วมกับ PAY-N11), unit + e2e ใหม่ | ~50 + ~120 test | AC-571 | PR เอกสาร r73 | ✓ |
| CORE-N22 | ☑ #1075 (train #1077) เพดานจำนวนตามสต็อก PDP + `/cart` + notice (กฎ 202) | `lib/util/{inventory,cart-quantity-options,pending-add-to-cart}.ts`, `products/components/product-actions/index.tsx`, `cart/components/item/index.tsx`, `app/[countryCode]/(main)/cart/page.tsx` (หรือ template), `lib/data/` (อ่านสต็อก), unit + e2e ใหม่ | ~120 + ~200 test | AC-572–573 | PR เอกสาร r73 | ✓ |
| CORE-N23 | ☑ #1068 migration script return reason ไทย 5 รายการ (กฎ 203) | ใหม่ `src/migration-scripts/return-reasons-th.ts`, integration ใหม่ | ~40 + ~80 test | AC-574 | PR เอกสาร r73 | — |
| CORE-N24 | ☑ #1076 (train #1077) ฟอร์มคืนบังคับเลือกเหตุผล (schema เดียว client/server) (กฎ 204) | `lib/forms/return-request.ts` (+ `return-request.test.ts`), `lib/data/returns.ts`, `returns/components/return-request-form/index.tsx`, unit ใหม่ + `src/sfui-26h-return-form.test.tsx`, `src/sfui-25b-returns.test.ts`, `e2e/sfui-25b-*.spec.ts` + e2e ที่กด `return-submit-button` | ~60 + ~150 test | AC-575 | PR เอกสาร r73, **CORE-N23** (CI DB มี reason แล้ว — e2e เดิมต้องเลือกเหตุผล) | ✓ |
| CORE-N27 | ☑ #1082 การ์ด order: รูปสินค้าแบบ thumbnail 64px ด้วย `OrderItemsPreview` (shadcn `Item`) — คง "+N"/ชื่อ/badge (กฎ 207) | ใหม่ `src/components/ui/item.tsx` (shadcn CLI), ใหม่ `modules/common/components/order-items-preview/index.tsx`, `account/components/order-card/index.tsx`, `products/components/thumbnail/index.tsx` (prop `sizes`), unit + e2e ใหม่ | ~70 (+ item.tsx จาก CLI) + ~170 test | AC-584–585 | PR เอกสาร r73 นี้ (CORE-N20, GB-N10 merge แล้ว) | ✓ (390/1280 ก่อน/หลัง) |
| CORE-N28 | ☑ #1083 migration script ตั้ง default layout ของ `promotion.list`/`promotion.details` ให้ widget VAT ขึ้นบนสุด ไม่ทับ layout ที่ตั้งไว้ (กฎ 208) | ใหม่ `src/migration-scripts/promotion-tax-inclusive-note-layout.ts`, `src/lib/order-refund-blocked-layout.ts` (generalize) หรือ lib ใหม่, unit + integration ใหม่, `e2e/core-n26-promotion-tax-note.spec.ts` | ~40 + ~140 test | AC-588–589 | PR เอกสาร r73 นี้, **CORE-N26 (#1080)** (id ของ widget + ไฟล์ e2e) | ✓ (admin) |

ขนาน: CORE-N18 ∥ N19 ∥ N20 ∥ N21 ∥ N22 ∥ N23 · CORE-N24 หลัง CORE-N23 · CORE-N27 ∥ CORE-N28; GB-N11 (spec 04) หลัง CORE-N27 (ใช้ `OrderItemsPreview`) · CORE-N28 หลัง CORE-N26 ·
CORE-N28 migration script ใหม่อีก 1 ตัว (รันตอน deploy ถัดไป) · closure: CORE-N27 → `src/modules/*` storefront (pay-19 ถ้าตรง closure), CORE-N28 → `backend-tests` + admin e2e · CORE-N25, CORE-N26 หลัง CORE-N18 (N25 ∥ N26 ได้ — ถ้า N25 ใช้ 205b ให้ N26 เพิ่มข้อความค่าส่งตามหลัง) · GB-N10 (spec 04) หลัง CORE-N20 (`order-card/index.tsx` ร่วม) ·
**ไฟล์ร่วม `e2e/support/sfui-baseline.json`: CORE-N21 × PAY-N11 (spec 06)** — แนะนำ CORE-N21 ก่อน แล้ว PAY-N11 sync develop เก็บทั้งสองฝั่ง ·
ไฟล์ใกล้กัน: CORE-N21 × CORE-N22 ไม่ชน (`cart-error.ts` vs `cart/components/item`) แต่ทั้งคู่แตะหน้า `/cart` → ตัวหลังรัน e2e ที่อ้าง `cart-error-notice`/`product-select-button` · CORE-N22 × CORE-105/CORE-N4/N6/N10 (`cart/components/item`) —
คง `disabled` ระหว่างอัปเดต, ลิงก์ `sign-in-again-link` · closure `refund_email`: CORE-N19/N21/N22 (`modules/cart/*`, `checkout`, `src/lib/*`), CORE-N20/N24 (`src/lib/*`) → CI รัน pay-19; CORE-N18/N23/N25/N26 backend →
`backend-tests` · × feature: CORE-N18 แตะ `src/api/middlewares.ts` (feature เพิ่ม route payout — ตอน sync เก็บทั้งสองฝั่ง), CORE-N26 แตะ `src/admin/i18n/json/*` (feature มี key ของตัวเอง — เก็บทั้งสองฝั่ง) ·
migration script ใหม่ 4 ตัว (CORE-N18, N23, N25 + N28) รันตอน deploy ถัดไป (ระบุใน PR release — รายการอยู่ใน `docs/ops/production.md` หัวข้อ "ลำดับ release" ตั้งแต่ PR ปิด r73)

### Open questions (r73 — spec 01)
- ~~**Q-R73-1**~~ **ตัดสินแล้ว (owner 2026-12-25) = ก** + ข้อความใน UI ว่ายอดส่วนลดเป็นยอดรวม VAT (→ CORE-N26 กฎ 206) — แทนกฎ 122 (a)(c) และ Q-C11 = ก; CORE-N18 ปลดพัก ·
  owner อนุมัติ task ส่วนลดค่าส่ง fixed เพิ่ม (→ CORE-N25 กฎ 205) — คำถามเดิม (CORE-N18) กันส่วนลด fixed คลาด 7% แบบไหน (เปลี่ยนคำตัดสินเดิม Q-C11 = ก "คู่มืออย่างเดียว"):
  (ก) **[แนะนำ]** backend บังคับ `is_tax_inclusive: true` ให้ fixed ของสกุลรวมภาษีบน route สร้าง/แก้ของ Medusa (เขียนทับเงียบ) + migration script แก้ promotion เดิม (ยกเว้น `GB-*`) — ไม่มีทางลืม, ไม่ต้องสร้าง UI,
  dashboard ยังโชว์สวิตช์ แต่บันทึกแล้วหน้า detail แสดง True; แลกกับ: admin ตั้ง false ตั้งใจไม่ได้ (ร้านมี THB รวม VAT สกุลเดียวจึงไม่มีกรณีใช้) ·
  (ข) backend ปฏิเสธ 400 เมื่อ fixed + `false` — ชัดเจนกว่าแต่ฟอร์มสร้างเริ่มที่ `false` → ทุกครั้งที่สร้างจะได้ toast error ก่อนเปิดสวิตช์ (น่ารำคาญ) + ต้องแก้ของเดิมเหมือน (ก) ·
  (ค) widget เตือนที่หน้า promotion detail (zone `promotion.details.before`) อย่างเดียว — ไม่กันจริง เตือนหลังสร้าง ·
  (ง) คงเดิม (คู่มือ) — ปัญหาที่ owner เจอยังเกิดได้
- ~~**Q-R73-2**~~ **ตัดสินแล้ว (owner 2026-12-25) = ก** — คำถามเดิม (CORE-N18 × ADR-011 หมายเหตุ 2026-10-26) ต้นแบบ `GBT-*` และ API `POST /admin/group-buy/campaigns` ยังรับ `is_tax_inclusive: false` ได้ไหม:
  (ก) **[แนะนำ]** route ของ Medusa บังคับ true ทุก promotion fixed (รวม `GBT-*` ที่แก้ที่หน้า promotion); API ของ group buy คงรับ `false` ตาม ADR-011 (ฟอร์มของเรา default true และเป็นสวิตช์ที่ตั้งใจ) — ไม่แตะโค้ด GB ·
  (ข) บังคับทุกทางรวม API ของ group buy (แก้ validator + ADR-011 + test GB) — สม่ำเสมอกว่า งานเพิ่ม ~40 LOC + test ·
  (ค) ยกเว้น `GBT-*` จาก middleware (คงข้อความ ADR-011 ตรงตัว)

## Follow-up r76 — ให้ลูกค้ารู้ว่ามีโค้ดส่วนลดอะไรบ้าง: รายการโค้ดสาธารณะ + ลิงก์ใส่โค้ดอัตโนมัติ (2026-12-25)
Status: done (☑ CORE-N29..N34 #1099–#1124 ผ่าน train #1104/#1108 บางส่วน — ปิด r76 2026-12-26; เอกสาร #1097) · approved (owner อนุมัติเรื่อง ข. และ ค. 2026-12-25; ADR-056 accepted; Q-R76-1..5 owner 2026-12-25 = ก ทุกข้อ) · ตรวจบน develop `025b5d74` · ต่อจากกฎข้อ 208 · AC-640–654 · task CORE-N29..N34
(เลข AC ข้าม AC-629–639 โดยตั้งใจ — สงวนให้ planner r75 (PR #1091) ที่ร่างขนานกันอยู่ กันเลขชน; ถ้า r75 ใช้ไม่ครบ ช่วงที่เหลือว่างได้ ไม่ต้องเลื่อนเลข r76)
Goal (owner's words — ผ่าน session หลัก): "ให้ลูกค้ารู้ว่ามีโค้ดส่วนลดอะไรบ้าง" — ข. ลิงก์ใส่โค้ดอัตโนมัติ (กดจากโพสต์ LINE/โซเชียลแล้วได้ส่วนลดโดยไม่ต้องพิมพ์) ·
ค. รายการโค้ดสาธารณะในตะกร้าและหน้าชำระเงิน (แอดมินเลือกว่าโค้ดไหนแสดงต่อสาธารณะ)
Out of scope: เงื่อนไขยอดขั้นต่ำ (Q-R76-1) · โค้ดแบบ buy-get ในรายการสาธารณะ (ข้อความเงื่อนไขซับซ้อน — backlog) · แยกเหตุผลที่โค้ดใช้ไม่ได้ (backlog r73 ข้อ 6 — ใช้ข้อความเดิม) ·
หน้า "โค้ดทั้งหมด" แยก/การ์ดบนหน้าสินค้า · แจ้งโค้ดทาง LINE/อีเมล · แก้ฟอร์ม promotion ของ `@medusajs/dashboard` · i18n storefront (ADR-014)

### สิ่งที่พบจากโค้ด (`025b5d74`, path ใต้ `apps/` และ `node_modules` ของ Medusa 2.23.1)
- Medusa ไม่มี store route อ่าน promotion: store มีแค่ `POST/DELETE /store/carts/:id/promotions` (`@medusajs/medusa/dist/api/store/carts/[id]/promotions/route.js` — ADD เมื่อ `promo_codes` ไม่ว่าง)
  และ `api/store/middlewares.js` ไม่มี matcher ของ promotion → ต้องมี route ของเรา
- โค้ดที่ไม่มีใน DB → `getPromotionCodesToApplyStep` throw `INVALID_DATA` "The promotion code X is invalid" (`core-flows/dist/cart/steps/get-promotion-codes-to-apply.js:62-65`) →
  storefront `actionFailure` ได้ `"failed"` (`lib/util/action-result.ts:19-33`) = `PROMOTION_FAILED`; โค้ดที่มีแต่ไม่ผ่านเงื่อนไข (หมดเวลา/budget/rule) Medusa ตอบ 200 แต่ไม่ใส่ใน `cart.promotions`
  → `PROMOTION_NOT_APPLICABLE` (`lib/forms/discount.ts:6-7`, `discount-code/index.tsx:31-47` `submitPromotionCodes`, กฎข้อ 63b)
- storefront ใส่โค้ดผ่าน `applyPromotions(codes)` (`lib/data/cart.ts:513-547` — `POST /store/carts/:id` ด้วย `promo_codes` = ชุดเต็ม, ต้องมี JWT, 409 `PROMOTION_NOT_COMBINABLE`/`PAYMENT_ALREADY_COMPLETED`)
  ซึ่ง `authenticate("customer", ["session", "bearer"])` matcher `/store/carts*` คุมทั้ง `/store/carts/:id` และ `/store/carts/:id/promotions` (`src/api/middlewares.ts:66-73`;
  `:86-95` คือ guard PAY-28 ของ route แก้ cart) — ไม่มี guest
- `Promotion` มี `metadata` (`@medusajs/promotion/dist/models/promotion.js:46`), `limit`/`used` (`:19-23`), status `draft|active|inactive`; `Campaign` มี `starts_at`/`ends_at` + `budget`
  (`campaign.js`), `CampaignBudget.type` = `spend|usage|use_by_attribute|spend_by_attribute`, `limit`/`used` (`campaign-budget.js`, `utils/dist/promotion/index.js:47-53`)
- admin: `POST /admin/promotions(/:id)` รับ `metadata` (`api/admin/promotions/validators.js:128,159`); หน้า detail ของ dashboard มี `MetadataSection` + drawer แก้ metadata
  (`promotion-detail-*.mjs:519` `detailPageDefaultEntries`, `promotion-metadata-*.mjs` — ค่า `"true"` แปลงเป็น boolean `chunk-KUA2TO5K.mjs:378`);
  zone `promotion.details.side` มีใน `@medusajs/admin-shared` 2.23.1 (`dist/index.js:323`); `@medusajs/dashboard/hooks` export `usePromotions` + `promotionsQueryKeys` แต่**ไม่มี** `usePromotion`/`useUpdatePromotion`
  (`dist/hooks.d.ts:1937,1951`) → mutation ใช้ JS SDK (`src/admin/lib/client.ts`) + Tanstack Query
- rule ของ promotion ที่ admin ตั้งได้: `customer.groups.id`, `region.id`, `shipping_address.country_code`, `sales_channel_id`, `currency_code` + target rule ของสินค้า/ค่าส่ง
  (`api/admin/promotions/utils/rule-attributes-map.js:12-107`) — **ไม่มีเงื่อนไขยอดขั้นต่ำ** (→ Q-R76-1)
- guard admin promotion เดิม: `adminPromotionLockMiddlewares` (`src/api/admin/promotions/group-buy-lock.ts:179-189` — อ่าน link ด้วย `promotionLinks()`/`once()` ครั้งเดียวต่อ request)
  + `adminPromotionTaxInclusiveMiddlewares` (`fixed-tax-inclusive.ts`, กฎข้อ 198/205) ลงทะเบียนที่ `src/api/middlewares.ts:62-64`
- ส่วนลด fixed ของ THB เป็นยอดรวม VAT เสมอหลัง CORE-N18 ☑ #1073 (กฎข้อ 198) → `application_method.value` ของ fixed = ยอดที่ลูกค้าเห็น; fixed ค่าส่ง active ไม่ได้ (CORE-N25 ☑ #1078, กฎข้อ 205b/e)
- ซ้อนกัน: มีโค้ดใดๆ (`is_automatic=false`) → ราคาแฟลชหลุด ("code ชนะ" — ADR-009 เรื่องที่ 2 ข้อ 4, spec 03 AC-8 g; notice เดิม `flash-not-combinable` — `cart/components/flash-code-notice`);
  `GB-*` + โค้ดอื่น → 409 `PROMOTION_NOT_COMBINABLE` (spec 04 กฎข้อ 7a); หน้า `/cart` มีหน่วยราคาแฟลชต่อ line แล้ว (`flashUnitsByLine(flashAllocation)` — `cart/templates/index.tsx:69`),
  checkout ได้ `flashUnits` (`checkout-summary/index.tsx:17`)
- affiliate ไม่มี promotion ของตัวเอง (ไม่มี link ใน `src/links/`; `affiliate.code` เป็น slug ของลิงก์ `/r/<code>` — `modules/affiliate/models/affiliate.ts:9`,
  `app/[countryCode]/r/[code]/route.ts`) → "โค้ด affiliate" = promotion ที่แอดมินตั้งชื่อเท่ากับ `affiliate.code`
- **ชน LIFF**: endpoint ของ LIFF คือ `/th` (ROADMAP "รอบ 60–62 — งาน owner", spec 11) และ LINE ส่ง `?code=&state=` (OAuth) กลับมาที่ endpoint หลัง login → ลิงก์รูป `/<cc>?code=XXX`
  ใช้ไม่ได้ (→ Q-R76-2); มีแบบ landing ที่ตั้ง cookie แล้ว redirect อยู่แล้ว (`app/[countryCode]/r/[code]/route.ts` + `safeRedirectPath` ของ `lib/util/affiliate`)
- cache: catalog ใช้ `CATALOG_REVALIDATE_SECONDS` (`lib/util/catalog-cache`, ADR-017) และมี guard `lib/data/catalog-revalidate.test.ts` ตรวจว่า `force-cache` ทุกจุดมี `revalidate`;
  วันที่ใช้ `formatDateTime` (`lib/util/date.ts` — Asia/Bangkok), เงินใช้ `convertToLocale` (`lib/util/money`)
- shadcn ที่มีแล้ว: `item`, `badge`, `button`, `alert`, `alert-dialog` (`src/components/ui/`) — ไม่ต้อง `shadcn add`

### What Medusa already gives us (r76 — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| เก็บ/ตรวจโค้ด, ช่วงเวลา, budget, จำนวนครั้ง | Promotion module (`Promotion`, `Campaign`, `CampaignBudget`, `limit`/`used`) — ตรวจตอนใส่โค้ดทุกครั้ง | use as-is |
| ใส่โค้ดเข้า cart | `updateCartPromotionsWorkflow` ผ่าน `POST /store/carts/:id` (`promo_codes`) — `applyPromotions` เดิมของเรา | use as-is (+ `authenticate("customer")` เดิม) |
| ซ้อนกับแฟลช/ซื้อกลุ่ม | hook `setPromotionContext`/`validate` ของเรา (ADR-009) | use as-is — storefront แค่เตือนก่อน (กฎข้อ 215) |
| ธง "แสดงต่อสาธารณะ" | `Promotion.metadata` + `POST /admin/promotions/:id` + `MetadataSection` ของ dashboard | extend: key `storefront_public` (ADR-056) + guard middleware บน route เดิม (กฎข้อ 211) |
| รายการโค้ดสาธารณะ | ไม่มี store route ของ promotion | custom: `GET /store/promotion-codes` อ่านอย่างเดียวด้วย `query.graph` (กฎข้อ 210) |
| UI admin เปิด/ปิด | zone `promotion.details.side` + `data` ของ widget; `Container`/`Heading`/`Switch`/`Text`/`toast`/`Badge`/`Copy` ของ `@medusajs/ui`; `promotionsQueryKeys` ของ `@medusajs/dashboard/hooks`; JS SDK (`sdk.admin.promotion.update`) | use as-is (widget ใหม่ 1 ตัว — dashboard ไม่มี component "สวิตช์ metadata"; `MetadataSection` แก้ได้แต่ต้องพิมพ์ key เอง → Q-R76-5) |
| cache รายการบน storefront | Next Data Cache + `revalidate` (ADR-017) | use as-is (`CATALOG_REVALIDATE_SECONDS`) — ไม่เพิ่ม infra |
| การ์ด/ปุ่ม/ยืนยัน storefront | shadcn `Item`, `Badge`, `Button` (wrapper), `AlertDialog`, `Alert` | use as-is (มีแล้ว) |
| landing ลิงก์ + cookie | แบบเดียวกับ `/<cc>/r/<code>` ของ affiliate (route handler + `NextResponse.cookies`) | use as-is (route ใหม่ตามแบบเดิม) |

### Data model / Workflows
none ใหม่ — ใช้ `promotion.metadata.storefront_public` (ADR-056); ไม่มี workflow ใหม่ (route อ่านอย่างเดียว; การเขียน metadata ผ่าน `updatePromotionsWorkflow` ใน route ของ Medusa)

### API routes (r76)
- `GET /store/promotion-codes` — สาธารณะ (publishable key ตาม Medusa, ไม่ต้อง login — CLAUDE.md ข้อ 5 อ่านอย่างเดียว), ไม่มี query param, ไม่มี body
  ```
  200 { promotion_codes: [{
    code: string,
    type: "percentage" | "fixed",
    value: number,                 // fixed = บาทรวม VAT (กฎข้อ 198), percentage = %
    currency_code: string | null,  // fixed เท่านั้น
    target: "items" | "order" | "shipping_methods",
    allocation: "each" | "across" | null,
    max_quantity: number | null,
    limited_items: boolean,        // มี target rule ของสินค้า/หมวด/คอลเลกชัน ("เฉพาะสินค้าที่ร่วมรายการ")
    ends_at: string | null         // campaign.ends_at (ISO)
  }] }
  ```
  ไม่ส่ง `id`, `metadata`, rule, budget, `used`/`limit`, campaign name
- `POST /admin/promotions` และ `POST /admin/promotions/:id` (route ของ Medusa) — guard ใหม่ตามกฎข้อ 211 (400 `NOT_ALLOWED`)

### Admin UI และ Storefront pages
- admin: widget `src/admin/widgets/promotion-storefront-public.tsx` zone `promotion.details.side` (กฎข้อ 212)
- storefront: การ์ดโค้ดสาธารณะใน `DiscountCode` (หน้า `/cart` + checkout — กฎข้อ 214–215); route `app/[countryCode]/promo/[code]/route.ts` + notice โค้ดที่รอใช้ (กฎข้อ 216)

### Business rules (r76 — spec 01)
209. (CORE-N29 — ADR-056) "โค้ดสาธารณะ" = helper pure ตัวเดียว `publicPromotionIneligibility(p, affiliateCodes)` ใน `src/lib/public-promotion.ts` คืน `null` (แสดงได้) หรือเหตุผลแรกที่พบตามลำดับ:
     (a) `metadata.storefront_public !== true` (boolean จริงเท่านั้น — `"true"` string ไม่นับ) → `not_flagged`;
     (b) `is_automatic === true` → `automatic`; (c) `type !== "standard"` (buy-get) → `buyget`;
     (d) มี link `group_buy_group` หรือ `group_buy_campaign` หรือ code ขึ้นต้น `GB-`/`GBT-` (ไม่สนตัวพิมพ์) → `group_buy`;
     (e) มี rule (rules ระดับ promotion) ที่ `attribute` ขึ้นต้น `customer.` (เช่น `customer.groups.id`) → `customer_specific`;
     (f) code ตรงกับ `affiliate.code` ใดๆ แบบไม่สนตัวพิมพ์ → `affiliate`;
     (g) `application_method.type = "fixed"` และ `target_type = "shipping_methods"` → `fixed_shipping` (กฎข้อ 205 — ป้องกันของเก่า);
     (h) code ไม่ตรง `PROMO_LINK_CODE = /^[A-Za-z0-9_-]{1,64}$/` → `code_format` (ลิงก์/การ์ดใช้ code นี้ใน URL และ cookie — กฎข้อ 216)
     สถานะการใช้งาน (เวลา/budget) **ไม่อยู่ใน helper นี้** — ตรวจแยกตอนอ่าน (กฎข้อ 210b) เพราะเปลี่ยนตามเวลา
210. (CORE-N29) `GET /store/promotion-codes` (`src/api/store/promotion-codes/route.ts`):
     (a) `query.graph` ครั้งเดียว entity `promotion` ด้วย filter ที่ export เป็นค่าคงที่ `PUBLIC_PROMOTION_FILTERS` (ให้ integration ใช้ตัวเดียวกัน) และ `pagination.take` เสมอ;
         fields: `code`, `type`, `is_automatic`, `metadata`, `limit`, `used`,
         `rules.attribute`, `application_method.{type,value,currency_code,target_type,allocation,max_quantity}`, `application_method.target_rules.attribute`,
         `campaign.{starts_at,ends_at}`, `campaign.budget.{type,limit,used}`, `group_buy_group.id`, `group_buy_campaign.id`; แล้ว `query.graph` ไม่เกินครั้งเดียว entity `affiliate` filter `code` = รายการ code ที่เหลือ
         (ทั้งตัวเดิมและตัวพิมพ์เล็ก — ไม่มีรายการ = ไม่ query) → รวม **≤ 2 query.graph ต่อ request ไม่ขึ้นกับจำนวน promotion** (ไม่ N+1)
     (a1) **จำนวนแถวที่อ่านต้องไม่โตตามจำนวนกลุ่มซื้อ** (ADR-056 ข้อ 5 — `GB-<token>` สะสม 1 ตัวต่อกลุ่ม ทั้ง `active` และ `is_automatic=false` ไม่มีวันลด) — **ห้ามอ่านทุก promotion ที่ active แล้วกรองในหน่วยความจำ**;
         builder เลือก filter ตามลำดับและต้องพิสูจน์ด้วย integration (AC-642 (2)) บน Medusa 2.23.1:
         ① `{ status: "active", is_automatic: false, metadata: { storefront_public: true } }` กรองใน DB (JSON property ของ MikroORM) + `take: PUBLIC_PROMOTION_SCAN_LIMIT = 200` เรียง `created_at` ใหม่ก่อน
            + `logger.warn` (ไม่มี code ใน log) เมื่อได้ครบ 200 แถว เหมือน ② — ใช้ได้ = จบ (แก้ถ้อยคำตอนปิด r74–r76 จาก `take: PUBLIC_PROMOTION_LIMIT * 2`: แถวที่มีธงแต่หมดเวลา/หมด budget ยัง active สะสมได้
            เพดาน 40 จะทำให้โค้ดที่ใช้ได้หายเงียบ — re-review #1097, review #1099; CORE-N29 ใช้ ①);
         ② ① ไม่ได้ (DAL ทิ้ง/ error) → `{ status: "active", is_automatic: false, code: <ตัด `GB-%`/`GBT-%` แบบไม่สนตัวพิมพ์ ด้วย `$not`+`$ilike` หรือรูปที่ DAL รองรับ> }`
            + `take: PUBLIC_PROMOTION_SCAN_LIMIT = 200` เรียง `created_at` ใหม่ก่อน แล้วกรอง metadata ในหน่วยความจำ; ถ้าได้ครบ 200 แถว → `logger.warn` (ไม่มี code ใน log) ว่าอาจมีโค้ดสาธารณะตกหล่น;
         ③ ทั้งสองใช้ไม่ได้ → หยุดถาม planner (ADR-056 ข้อ 5 ค) — ระบุใน PR ว่าใช้ ① หรือ ② พร้อมผล AC-642 (2)
     (b) ใช้ได้ตอนนี้ (`now` = เวลาของ request): `campaign` null หรือ (`starts_at` null หรือ ≤ now) และ (`ends_at` null หรือ > now); `limit` null หรือ `used < limit`;
         `budget` null หรือ type `use_by_attribute`/`spend_by_attribute` (ต่อคน — สาธารณะไม่รู้ จึงแสดง) หรือ `limit` null หรือ `used < limit` (เทียบด้วย `MathBN` — CLAUDE.md)
     (c) ผ่าน (b) และ helper กฎข้อ 209 คืน `null` → map เป็นรูปของ "API routes (r76)"; `limited_items` = มี `target_rules` อย่างน้อย 1; `value` จาก `raw_value`/`MathBN` เป็น number
     (d) เรียง `ends_at` จากใกล้สุด (null ท้าย) แล้ว `code` ตามตัวอักษร; ส่งไม่เกิน `PUBLIC_PROMOTION_LIMIT = 20`
     (e) ไม่ authenticate, ไม่อ่าน cart/customer; ไม่มีโค้ดสาธารณะ = `{ promotion_codes: [] }` 200
211. (CORE-N30 — ADR-056) guard `guardStorefrontPublic` ใหม่ใน `src/api/admin/promotions/storefront-public.ts` บน `POST /admin/promotions` และ `POST /admin/promotions/:id`
     ลงทะเบียน**หลัง** guard เดิมทั้งหมด (GB-* locked ข้อความเดิมก่อน — แบบกฎข้อ 198b):
     (a) ทำงานเฉพาะเมื่อ **ค่าผล** ของ `metadata.storefront_public` = `true` (body ก่อน, ค่าเดิมรอง — เช่นแก้ code ของโค้ดที่เปิดไว้ก็ตรวจ); ค่าผลอื่น (false/ลบ key/ไม่เคยเปิด) → `next()` เสมอ (ปิดได้ทุกเมื่อ)
     (b) ค่าผลของ promotion (field ต่อ field แบบกฎข้อ 198a: `code`, `is_automatic`, `type`, `application_method.type/target_type` จาก body ก่อน แล้วค่าเดิมจาก `promotionLinks()` — ขยาย fields ของ
         `promotionLinks` ด้วย `code`, `is_automatic`, `type`, `metadata`, `rules.attribute`; promotion ยังเป็น query.graph ครั้งเดียวต่อ request) + rules ของ body (create)
         + `query.graph` entity `affiliate` **อีกไม่เกิน 1 ครั้ง** (filter `code` = code ค่าผล ทั้งตัวเดิมและตัวพิมพ์เล็ก — ทำเฉพาะเมื่อ (a) เป็นจริง) → รวม ≤ 2 query.graph เพิ่มต่อ request → helper กฎข้อ 209 ≠ `null`
         → 400 `NOT_ALLOWED` ข้อความคงที่สองภาษาจาก map เหตุผล → ข้อความ (`STOREFRONT_PUBLIC_MESSAGES`) เช่น `group_buy`: "โค้ดซื้อแบบกลุ่มแสดงต่อสาธารณะไม่ได้ / Group-buy codes cannot be shown publicly",
         `customer_specific`: "โค้ดที่จำกัดลูกค้า/กลุ่มลูกค้าแสดงต่อสาธารณะไม่ได้ / Codes limited to customers or customer groups cannot be shown publicly",
         `affiliate`: "โค้ดนี้ตรงกับรหัส affiliate แสดงต่อสาธารณะไม่ได้ / This code matches an affiliate code and cannot be shown publicly" (ทุกเหตุผลมีข้อความ — unit ตรวจครบ key)
     (c) rule ที่เพิ่มภายหลังผ่าน `/admin/promotions/:id/rules/batch` **ไม่ถูก guard นี้** — route อ่านกรองทิ้งเอง (กฎข้อ 210c) และ widget แสดงเหตุผล (กฎข้อ 212c)
         (**แทนด้วยกฎ 227c** — CORE-N48 เพิ่ม guard ของ `rules/batch`)
     (d) metadata key อื่นคงเดิม (Promotion module merge metadata — builder ยืนยันด้วย integration ว่า key อื่นไม่หาย)
212. (CORE-N31 — Q-R76-5) widget admin `src/admin/widgets/promotion-storefront-public.tsx` zone `promotion.details.side` (`id` string literal `promotion-storefront-public`):
     (a) `Container` + `Heading` "Storefront code list" + `Switch` ของ `@medusajs/ui` testid `promotion-storefront-public-switch` สถานะ = `data.metadata?.storefront_public === true`;
         ข้อความทุกตัวผ่าน i18n ของ admin (`en` = ข้อความอังกฤษข้างต้น, `th` เช่น "แสดงในรายการโค้ดของร้าน" — ADR-031)
     (b) เปลี่ยนสวิตช์ → `sdk.admin.promotion.update(id, { metadata: { storefront_public: <ค่าใหม่> } })` ผ่าน `useMutation` แล้ว invalidate `promotionsQueryKeys.detail(id)` + `promotionsQueryKeys.lists()`;
         ระหว่างส่ง `Switch` disabled (กันกดซ้ำ — CLAUDE.md); สำเร็จ → `toast.success`; 400 → `toast.error` ข้อความจาก backend (กฎข้อ 211b) และสวิตช์กลับค่าเดิม
     (c) helper pure ฝั่ง admin `storefrontPublicHint(promotion)` (ไฟล์ `src/admin/lib/promotion-storefront-public.ts` — ตรวจจาก `data` เท่านั้น ไม่มี request เพิ่ม): automatic/buy-get/`GB-`/`GBT-`/fixed ค่าส่ง/code ผิดรูปแบบ
         → สวิตช์ disabled + `Text` testid `promotion-storefront-public-hint` บอกเหตุผล; status ≠ `active` → hint "แสดงเมื่อเปิดใช้งาน" (แสดงไม่ว่าสวิตช์เปิดหรือปิด — แก้ถ้อยคำตอนปิด r74–r76 ตามโค้ด CORE-N31 review #1107); campaign หมดเวลา → hint "หมดเวลาแล้ว ไม่แสดง"
         (rule ลูกค้า/affiliate ตรวจที่ backend — 211b)
     (d) ลิงก์แชร์ testid `promotion-storefront-link` + `Copy` ของ `@medusajs/ui` แสดง**เมื่อ code ผ่าน `PROMO_LINK_CODE` เท่านั้น ไม่ขึ้นกับสวิตช์** (ลิงก์ใช้ได้กับทุกโค้ด — กฎข้อ 216d; สวิตช์คุมแค่รายการในตะกร้า):
         ค่า = `<storefront_url>/th/promo/<encodeURIComponent(code)>`; `storefront_url` มาจาก route admin ใหม่ `GET /admin/storefront-url` (`src/api/admin/storefront-url/route.ts` — `/admin/*` มี auth ของ
         Medusa แล้ว) ที่อ่าน `process.env.STOREFRONT_URL` **ตอน runtime** ตัด `/` ท้าย คืน `{ storefront_url: string | null }` (null เมื่อไม่ใช่ URL http(s) — แบบ `isHttpUrl` ของ `src/lib/prod-guards.ts`)
         — เหตุผล: admin bundle ฝัง `VITE_*` ตอน build เท่านั้น แต่ Dockerfile/CI/compose ตั้ง `STOREFRONT_URL` แบบ runtime (`apps/backend/Dockerfile:23` ใส่ค่า `build-only.invalid` ตอน build,
         `docker-compose.prod.yml:6`, `ci.yml:186,299`) จึงไม่เพิ่ม build arg/env ใหม่; production บังคับ `STOREFRONT_URL` แล้ว (OPS-7 `prod-guards.ts:41`) → prod ได้ URL เต็มเสมอ;
         dev ที่ไม่ตั้ง → แสดง path `/th/promo/<code>`; อ่านด้วย `useQuery` key คงที่ (`["storefront-url"]`, `staleTime: Infinity`) ครั้งเดียวต่อ session ของ admin
     (e) ไม่สร้าง component ใหม่ที่ dashboard มี; ไม่มีฟอร์มใหม่; route ใหม่มีแค่ (d)
213. (CORE-N32) ข้อความเงื่อนไขของการ์ด — helper pure `publicCodeTerms(code)` ใน `lib/util/public-promotion.ts` คืน `{ headline: string; details: string[] }` ภาษาไทยล้วน (ยกเว้นตัว code):
     (a) `headline`: percentage + items/order → "ลด {value}%"; percentage + shipping 100 → "ส่งฟรี"; percentage + shipping < 100 → "ลดค่าส่ง {value}%";
         fixed + items + `each` → "ลด {เงิน} ต่อชิ้น"; fixed อื่น → "ลด {เงิน}" (`convertToLocale`, รวม VAT — กฎข้อ 198)
     (b) `details`: `max_quantity` ≥ 1 และ allocation `each` → "สูงสุด {n} ชิ้น"; `limited_items` → "เฉพาะสินค้าที่ร่วมรายการ"; `ends_at` → "ใช้ได้ถึง {formatDateTime(ends_at)}";
         ไม่มีบรรทัด "ขั้นต่ำ" (Q-R76-1)
     (c) storefront ตัดการ์ด fixed ที่ `currency_code` ≠ `cart.currency_code` (ไม่แสดง)
214. (CORE-N32) รายการโค้ดสาธารณะใน `/cart` และ checkout:
     (a) data function `listPublicPromotionCodes()` ใน `lib/data/promotions.ts`: `GET /store/promotion-codes` ด้วย `cache: "force-cache"` + `next.revalidate = CATALOG_REVALIDATE_SECONDS` (ADR-017; ไม่ส่ง JWT —
         ผลเหมือนกันทุกคน) — ล้ม/timeout → `[]` (ไม่แสดงส่วนนี้ ไม่บล็อกหน้า); หน้า cart/checkout (server) อ่านครั้งเดียวต่อหน้าแล้วส่ง prop `publicCodes` ผ่าน `Summary`/`CheckoutSummary` → `DiscountCode`
     (b) (**r76b: ตำแหน่งและหัวข้อ → กฎข้อ 217c–d (CORE-N35) — ส่วนนี้อยู่ใน dialog หัวข้อ "เลือกโค้ดของร้าน"; การ์ด/testid คงเดิม**)
         `DiscountCode` แสดงส่วน testid `public-promo-list` ใต้ฟอร์มเพิ่มโค้ด เมื่อมีการ์ด ≥ 1 หลังกฎข้อ 213c: หัวข้อ "โค้ดส่วนลดที่ใช้ได้" + การ์ดละ 1 shadcn `Item` (`variant="outline"`)
         testid `public-promo-card` `data-code=<code>`: `Badge` code testid `public-promo-code`, `headline` testid `public-promo-headline`, `details` testid `public-promo-detail`, ปุ่ม "ใช้โค้ด" testid `public-promo-apply`
     (c) กด "ใช้โค้ด" → ใช้ `submitPromotionCodes([...knownCodes(), code], code, PROMOTION_FAILED, rememberCodes)` เดิม (กฎข้อ 72/98) และ `busyRef`/`removingCode` เดิมของ `DiscountCode`
         (ปุ่มทุกใบ + ฟอร์ม disabled ระหว่างส่ง — action โค้ดค้างได้ทีละหนึ่ง กฎข้อ 98a); ปุ่มที่กดมี `isLoading` (`aria-busy` — spec 09 กฎ 118); error → ข้อความใต้การ์ดนั้น testid `public-promo-error`
         (ข้อความเดิมของ `submitPromotionCodes`: `PROMOTION_NOT_APPLICABLE` / `PROMOTION_FAILED` / unauthorized เดิม)
     (d) code ที่อยู่ใน `cart.promotions` แล้ว (เทียบไม่สนตัวพิมพ์) → การ์ดยังแสดง ปุ่มเปลี่ยนเป็น "ใช้แล้ว" disabled (`public-promo-apply` `disabled`)
     (e) ไม่มี JWT ไม่เกิดในทางปกติ (cart/checkout มีเฉพาะลูกค้าที่ login — CORE-6); ถ้า action คืน unauthorized ใช้ข้อความ/ลิงก์ "เข้าสู่ระบบ" เดิมของ `submitPromotionCodes`
215. (CORE-N33 — Q-R76-4) เตือนก่อนใช้โค้ดที่ทำให้ส่วนลดอื่นหลุด — helper pure `promoConflict({ promotions, flashUnits })` ใน `lib/util/public-promotion.ts`:
     (a) cart มีโค้ด `GB-*` (ไม่สนตัวพิมพ์) → `"group_buy"`; มิฉะนั้นมี line ที่ `flashUnits[line] > 0` → `"flash"`; นอกนั้น `null`
         (`flashUnits` = `flashUnitsByLine(flashAllocation)` ที่ `/cart` มีแล้ว และ `flashUnits` prop ของ checkout — ไม่มี request เพิ่ม)
         **ยอมรับการ degrade**: อ่าน allocation ล้ม (`flashAllocation` null → `flashUnits` ว่าง) → `null` = ไม่มี dialog แฟลช (การ์ดใช้โค้ดได้ทันที; ลิงก์ใส่เอง) —
         ไม่มีส่วนลดผิด (Medusa ตัดราคาแฟลชตาม ADR-009) และ notice `flash-not-combinable` เดิมยังแจ้งหลังใส่; ไม่ยิง request เพิ่มเพื่อกันกรณีนี้
     (b) `"group_buy"` → ปุ่ม `public-promo-apply` ทุกใบ disabled + ข้อความ testid `public-promo-conflict` "โค้ดส่วนลดใช้ร่วมกับราคาซื้อแบบกลุ่มไม่ได้" (spec 04 กฎข้อ 7a — Medusa ปฏิเสธอยู่แล้ว)
     (c) (**r76b (Q-R76B-2 = ก owner 2026-12-26): CORE-N36 แทน `AlertDialog` ด้วยหน้ายืนยันในกล่อง `discount-dialog` — กฎข้อ 218; testid/ข้อความคงเดิม**)
         `"flash"` → กด "ใช้โค้ด" เปิด `AlertDialog` testid `public-promo-confirm` หัวข้อ "ใช้โค้ดแทนราคาแฟลช?" เนื้อหา "สินค้าราคาแฟลชในตะกร้าจะกลับเป็นราคาปกติ เพราะใช้ร่วมกับโค้ดส่วนลดไม่ได้"
         ปุ่ม "ใช้โค้ด" testid `public-promo-confirm-apply` / "ยกเลิก" testid `public-promo-confirm-cancel`; ยกเลิก → ไม่มี request; ยืนยัน → ทางเดียวกับกฎข้อ 214c;
         หลังใส่สำเร็จ notice `flash-not-combinable` เดิมแสดงตามกฎเดิม (AC-8 g) — ไม่เพิ่มข้อความใหม่
     (d) ฟอร์มพิมพ์โค้ดเอง (`discount-input`) **ไม่เปลี่ยน** (ไม่เตือน — คงพฤติกรรม AC-8 g เดิม)
216. (CORE-N34 — Q-R76-2 = ก, Q-R76-3 = ก) ลิงก์ใส่โค้ดอัตโนมัติ:
     (a) route `app/[countryCode]/promo/[code]/route.ts` GET (แบบ `/r/[code]`): code ผ่าน `PROMO_LINK_CODE` (กฎข้อ 209h) → ตั้ง cookie `_pending_promo` = code (`httpOnly`, `sameSite: "lax"`,
         `secure` เมื่อ production, `path: "/"`, `maxAge` = `PENDING_PROMO_MAX_AGE` = 86400 วินาที) ทับค่าเดิม; ไม่ผ่าน → ไม่ตั้ง cookie;
         ทั้งสองทาง 302 ไป `${getRequestOrigin(request)}${affiliateLandingPath(cc, safeRedirectPath(to))}` — **รูปเดียวกับ `/r/[code]` ตรงตัว** (`app/[countryCode]/r/[code]/route.ts:49-55`,
         `lib/util/affiliate.ts:8-20`): `to` เป็น path **ไม่มี country code** (เช่น `?to=/products/<handle>` → `/<cc>/products/<handle>`); `to` ไม่มี/ไม่ขึ้นต้น `/`/ขึ้นต้น `//`/มี `\` หรือ control char
         → `safeRedirectPath` คืน `"/"` → ไป `/<cc>` (หน้าแรก); ใช้ helper เดิมสองตัวโดยไม่แก้ (ไม่ทำ helper ใหม่); `Location` เป็น URL เต็ม (origin ของ request) และ pathname/query **ไม่มี code**
         (มีแค่ query ที่อยู่ใน `to`);
         header `Cache-Control: no-store` + `Referrer-Policy: no-referrer`; ไม่เรียก backend, ไม่อ่าน/เขียนข้อมูลลูกค้า, URL ไม่มีข้อมูลส่วนตัว (มีแค่ code ของร้าน)
     (b) (**r76b: ตำแหน่ง notice เมื่อ login + มีสินค้า และปุ่ม `pending-promo-apply` ของกรณีแฟลช → กฎข้อ 219 (แทนส่วนที่ขัดกันใน (b)–(c))**)
         notice โค้ดที่รอใช้: server component `PendingPromoNotice` ในหน้า `/cart` (ทั้งตะกร้าว่าง/ไม่มี login) และ checkout อ่าน cookie → มีค่า → `Alert` testid `pending-promo-notice`:
         ไม่มี JWT → "โค้ด {code} จะถูกใช้เมื่อเข้าสู่ระบบและมีสินค้าในตะกร้า" + `AccountLink` เดิม (CORE-103, กลับ `/cart`); มี JWT แต่ตะกร้าว่าง → "…จะถูกใช้เมื่อมีสินค้าในตะกร้า";
         ปุ่ม "ไม่ใช้โค้ดนี้" testid `pending-promo-dismiss` → server action ลบ cookie (ไม่มี request ไป backend)
     (c) ใช้อัตโนมัติ: client component `PendingPromoApplier` (ใน `PendingPromoNotice` เมื่อมี JWT + cart มี item) เรียก server action `applyPendingPromotion()` **ครั้งเดียวต่อ mount** (ref กัน StrictMode/re-render):
         action อ่าน cookie → ไม่มี → `{ state: "none" }`; มีแต่ไม่ผ่าน `PROMO_LINK_CODE` (cookie ถูกแก้เอง) → ลบ cookie, `{ state: "none" }` ไม่เรียก backend
         (ตรวจรูปแบบซ้ำทุกครั้งที่อ่าน cookie — ทั้ง (b) และ (c); (b) ไม่แสดง notice ของค่าที่ไม่ผ่าน); ตรวจ `promoConflict` (กฎข้อ 215a — อ่าน cart + allocation ฝั่ง server ด้วย data function เดิม) ≠ null → `{ state: "conflict", reason }` (คง cookie;
         `"flash"` → notice ปุ่ม "ใช้โค้ด" testid `pending-promo-apply` เปิด `AlertDialog` ของกฎข้อ 215c; `"group_buy"` → ข้อความ 215b และปุ่ม "ไม่ใช้โค้ดนี้") ; มิฉะนั้น `applyPromotions([...โค้ดลูกค้าใน cart, code])`:
         สำเร็จและ code อยู่ในผล → ลบ cookie, `{ state: "applied" }` → notice testid `pending-promo-result` "ใช้โค้ด {code} แล้ว"; สำเร็จแต่ไม่อยู่ในผล → ลบ cookie, ข้อความ `PROMOTION_NOT_APPLICABLE`;
         `unauthorized` → คง cookie (ข้อความไม่มี JWT ของ (b)); error อื่น → ลบ cookie + `actionErrorMessage(error, PROMOTION_FAILED)` (กันวนซ้ำ — ลูกค้าพิมพ์เองได้):
         `"failed"` (รวมโค้ดที่ไม่มีใน DB — "สิ่งที่พบจากโค้ด") → fallback `PROMOTION_FAILED` ตรงตัว (AC-652 (2)), 409 `PROMOTION_NOT_COMBINABLE`/`PAYMENT_ALREADY_COMPLETED` → ข้อความเดิมของ code นั้น
         แล้ว `router.refresh()` เมื่อ cart เปลี่ยน
     (d) code ที่ใส่ผ่านลิงก์ไม่ต้องเป็นโค้ดสาธารณะ (Medusa ตรวจเอง); cookie ไม่ถูกส่งไป backend ในทางอื่นนอกจาก `applyPromotions`
     (e) cookie ล้างเมื่อ: ใส่แล้ว/ใช้ไม่ได้ (c), กด "ไม่ใช้โค้ดนี้" (b), logout (`signout` ของ `lib/data/customer.ts`) และ `expireSession` (JWT หมด) — **คงไว้ตอน login/สมัคร** เพราะ flow ต้องใช้หลัง login
         (ต่างจากบทเรียน cookie สถานะชั่วคราวของ LINE-N3 ที่ล้างทุกครั้งที่ตั้ง session — ยอมรับเพราะ code เป็นข้อมูลสาธารณะของร้าน ไม่ผูกตัวตน; Q-R76-3)
     (f) middleware ของ storefront ไม่แก้ (`/<cc>/promo/...` มี country code แล้ว); ไม่ใช้ query `?code=` (ชน LIFF — "สิ่งที่พบจากโค้ด")

### Acceptance criteria (r76 — spec 01)
- ☑ AC-640 (CORE-N29, กฎ 209) unit `src/lib/__tests__/public-promotion.unit.spec.ts`: ตารางเคส (a)–(h) ได้เหตุผลตรงตัวตามลำดับ (เคสที่ผิดหลายข้อได้ข้อแรก); `storefront_public: "true"` (string) → `not_flagged`;
  `GBT-abc`/`gb-x` → `group_buy`; affiliate `MyShop` กับ code `myshop` → `affiliate`; promotion ปกติ percentage items มีธง → `null`; code `SAVE 10` → `code_format`
- ☑ AC-641 (CORE-N29, กฎ 210) integration `integration-tests/http/core-n29-public-promotion-codes.spec.ts` (ไม่ส่ง JWT, ส่ง publishable key): สร้าง (1) `PUB10` percentage 10% items มีธง active,
  (2) `PUBFIX` fixed ฿100 order มีธง, (3) `NOFLAG` ไม่มีธง, (4) `DRAFTPUB` มีธง status draft, (5) `AUTOPUB` automatic มีธง, (6) `CUSTPUB` มีธง + rule `customer.groups.id`, (7) `AFFPUB` มีธง + affiliate code `affpub`,
  (8) `ENDEDPUB` มีธง campaign `ends_at` อดีต, (9) `FUTUREPUB` campaign `starts_at` อนาคต, (10) `BUDGETPUB` campaign budget usage limit 1 used 1, (11) `LIMITPUB` `limit` 1 `used` 1,
  (12) `PERCUST` มีธง budget `use_by_attribute` (attribute `customer_id`) → response 200 มี code **เฉพาะ** `PUB10`, `PUBFIX`, `PERCUST`; object ของ `PUBFIX` = `{ code, type: "fixed", value: 100, currency_code: "thb", target: "order",
  allocation: "across", max_quantity: null, limited_items: false, ends_at: null }`; key ของทุก object = ชุดในหัวข้อ "API routes (r76)" พอดี (ไม่มี `id`/`metadata`); `GB-*` ของกลุ่มที่ฟิกซ์เจอร์ GB สร้างไม่อยู่ในผล;
  `POST` ไป route เดียวกัน → 404 (ไม่มี handler เขียน)
- ☑ AC-642 (CORE-N29, กฎ 210a/d) (1) unit ของ handler ด้วย `query` จำลอง: promotion 300 แถว (มี `GB-*` 250 แถว) → `query.graph` ถูกเรียก ≤ 2 ครั้ง และผลมีไม่เกิน 20 ตัวเรียงตาม `ends_at` (null ท้าย) แล้ว `code`;
  ไม่มีผลผ่าน (a) → ไม่ query affiliate (เรียก 1 ครั้ง); argument ของ `query.graph` promotion มี `pagination.take` ≤ 200 และ filter = `PUBLIC_PROMOTION_FILTERS`;
  (2) **จำนวนแถวที่อ่าน** — integration ไฟล์เดียวกัน: ฟิกซ์เจอร์ข้อ AC-641 + promotion `GB-*` active `is_automatic=false` 250 ตัว (สร้างด้วย workflow ของ Medusa ตรง เร็วกว่าผ่านกลุ่ม) + `GBT-*` 5 ตัว →
  เรียก `query.graph({ entity: "promotion", fields: ["code"], filters: PUBLIC_PROMOTION_FILTERS, pagination: { take: 1000 } })` ตรงจาก container: ทาง ① ได้ `data` เฉพาะ promotion ที่มีธง (ไม่มี `GB-`/`GBT-`/`NOFLAG`)
  · ทาง ② ได้ `data` ที่**ไม่มี code ขึ้นต้น `GB-`/`GBT-` แม้แต่ตัวเดียว** (พิสูจน์ว่าตัดใน DB ไม่ใช่ในหน่วยความจำ) และ `length` = จำนวน promotion ที่ไม่ใช่ GB ในฟิกซ์เจอร์; จากนั้น `GET /store/promotion-codes` → ผลเท่ากับ AC-641;
  ทาง ② เพิ่ม: promotion ที่มีธง 201 ตัวที่ไม่ใช่ GB → handler อ่าน ≤ 200 แถวและมี `logger.warn` 1 ครั้ง (ดักที่ `Transport.prototype.log` ของ winston แบบ `line-email-request.spec.ts`)
- ☑ AC-643 (CORE-N30, กฎ 211) integration `integration-tests/http/core-n30-storefront-public-guard.spec.ts` (admin): (1) `POST /admin/promotions/:id` `{ metadata: { storefront_public: true } }` ของ percentage ปกติ → 200 และ
  `GET` ได้ `true` พร้อม metadata key เดิม (`note: "x"` ที่ตั้งไว้ก่อน) ยังอยู่; (2) ของ promotion ที่มี rule `customer.groups.id` → 400 ข้อความ `customer_specific`; (3) code เท่า affiliate code → 400 `affiliate`;
  (4) `GBT-*` ของแคมเปญ → 400 `group_buy`; (5) `GB-*` ของกลุ่ม → ข้อความ locked เดิม (กฎ 48 spec 04 — guard เดิมมาก่อน); (6) automatic → 400 `automatic`; (7) `{ storefront_public: false }` ของเคส (2)(3)(4)(6) → 200 (แก้ถ้อยคำตอนปิด r74–r76 จาก "ทุกเคสข้างบน": `GB-*` ถูกล็อกทุก POST ตามกฎ 48 spec 04 — review #1102);
  (8) `POST /admin/promotions` สร้างพร้อมธง + rule `customer.groups.id` ใน body → 400 และไม่มี promotion ถูกสร้าง; (9) promotion ที่เปิดธงแล้ว แก้ `code` เป็นค่าที่ตรง affiliate → 400;
  (10) unit: `STOREFRONT_PUBLIC_MESSAGES` มีข้อความทุกเหตุผลของกฎ 209 และทุกข้อความมีอักษรไทยและละติน
- ☑ AC-644 (CORE-N31, กฎ 212) admin e2e `e2e/core-n31-promotion-storefront-public.spec.ts` (`loginAdmin`, `lng=en` — ADR-031/040): หน้า detail ของ promotion percentage ปกติ (สร้างผ่าน API ใน test) →
  `promotion-storefront-public-switch` ไม่ checked และ `promotion-storefront-link` visible แล้ว (ไม่ขึ้นกับสวิตช์) ข้อความ = `<STOREFRONT_URL ของ CI ตัด / ท้าย>/th/promo/<code>` ตรงตัว (CI ตั้ง `http://localhost:8000` — `ci.yml:186,299`)
  → คลิก → `expect.poll` `GET /admin/promotions/:id` ได้ `metadata.storefront_public === true`; promotion code `SAVE 10` → ไม่มี `promotion-storefront-link`;
  integration ของ route `GET /admin/storefront-url` (ไฟล์ `integration-tests/http/core-n31-storefront-url.spec.ts`): ไม่มี token admin → 401; มี → `{ storefront_url: <ค่า env ตัด / ท้าย> }`; env ไม่ใช่ http(s) → `null`;
  คลิกซ้ำเร็ว 2 ครั้งระหว่างส่ง → มี request `POST /admin/promotions/:id` 1 ครั้ง (สวิตช์ disabled); คลิกอีกครั้ง → `false`; หน้า detail ของ promotion automatic → สวิตช์ disabled และ `promotion-storefront-public-hint` visible;
  promotion ที่มี rule `customer.groups.id` → คลิก → toast error ที่มีข้อความ en ของ `customer_specific` และสวิตช์กลับเป็นไม่ checked; unit i18n: key ของ widget มีทั้ง `en` และ `th` และค่า `th` มีอักษรไทย
- ☑ AC-645 (CORE-N32, กฎ 213) unit Vitest `src/core-n32-public-promo-terms.test.ts`: percentage 10 items → headline "ลด 10%"; shipping 100 → "ส่งฟรี"; shipping 50 → "ลดค่าส่ง 50%"; fixed 100 THB order →
  headline = "ลด " + `convertToLocale({ amount: 100, currency_code: "thb" })`; fixed each max 2 → "…ต่อชิ้น" + detail "สูงสุด 2 ชิ้น"; `limited_items` → "เฉพาะสินค้าที่ร่วมรายการ"; `ends_at` → "ใช้ได้ถึง " + `formatDateTime`;
  ทุก headline/detail ไม่มีอักษรละติน ≥ 2 ตัวติดกัน (ยกเว้นในเงิน); fixed `currency_code: "usd"` กับ cart THB → ถูกตัด
- ☑ AC-646 (CORE-N32, กฎ 214) e2e prod build `e2e/core-n32-public-promo-list.spec.ts` (ลูกค้า login, สินค้า seed, promotion สร้างผ่าน admin API: `PUBTEN` percentage 10% items มีธง, `PUBPROD` percentage มีธง + target rule สินค้าอื่นที่ไม่อยู่ในตะกร้า,
  `HIDDEN` ไม่มีธง): ที่ `/th/cart` (390 และ 1280) — `public-promo-card[data-code=PUBTEN]` และ `[data-code=PUBPROD]` visible, ไม่มี `[data-code=HIDDEN]`; ข้อความ `public-promo-headline` ของ `PUBTEN` = ค่าจาก `publicCodeTerms` (import);
  คลิก `public-promo-apply` ของ `PUBTEN` → `discount-row` มี `PUBTEN` และ `cart-discount` > 0 และปุ่มของ `PUBTEN` disabled ข้อความ "ใช้แล้ว"; คลิกของ `PUBPROD` → `public-promo-error` ใต้การ์ดนั้น = `PROMOTION_NOT_APPLICABLE` (≠ `PROMOTION_FAILED`);
  ที่ `/th/checkout?step=…` มี `public-promo-list` เช่นกัน; 390: `document.documentElement.scrollWidth ≤ innerWidth`; e2e เดิมที่อ้าง `discount-input`/`discount-row`/`add-discount-button` ผ่าน (grep — builder ระบุรายชื่อใน PR)
- ☑ AC-647 (CORE-N32, กฎ 214a) unit: `listPublicPromotionCodes` ใช้ `force-cache` + `revalidate: CATALOG_REVALIDATE_SECONDS` (guard `catalog-revalidate.test.ts` เดิมผ่าน) และ fetch ล้ม → `[]`; render `DiscountCode` ด้วย `publicCodes=[]` → ไม่มี `public-promo-list`
- ☑ AC-648 (CORE-N33, กฎ 215a) unit `src/core-n33-promo-conflict.test.ts`: `GB-ABC` ใน promotions → `"group_buy"` (แม้มี flash); `flashUnits { l1: 1 }` → `"flash"`; `{ l1: 0 }`/ว่าง → `null`
- ☑ AC-649 (**r76b: CORE-N35/N36 ปรับไฟล์นี้ตาม AC-658/AC-660**) (CORE-N33, กฎ 215c) e2e `e2e/core-n33-public-promo-flash-confirm.spec.ts` (fixture แฟลชของ spec 03 — สินค้าในแคมเปญแฟลช active + `PUBTEN` มีธง): ตะกร้ามีสินค้าแฟลช → คลิก `public-promo-apply` → `public-promo-confirm` visible;
  `public-promo-confirm-cancel` → dialog ปิด, ไม่มี request `POST /store/carts/*` (route spy) และราคาแถวยังเป็นราคาแฟลช; คลิกอีกครั้ง → `public-promo-confirm-apply` → `discount-row` มี `PUBTEN` และ `flash-not-combinable` visible;
  ฟอร์ม `discount-input` + `discount-apply-button` ใส่โค้ดโดยไม่มี dialog (กฎ 215d)
- ☑ AC-650 (CORE-N33, กฎ 215b) unit render `DiscountCode` (component จริง ไม่ mock `AlertDialog`/`Button` — บทเรียน PAY-16) cart promotions มี `GB-X` → ทุก `public-promo-apply` มี `disabled` และ `public-promo-conflict` มีข้อความกฎ 215b
- ☑ AC-651 (CORE-N34, กฎ 216a) e2e `e2e/core-n34-promo-link.spec.ts` (request ตรงไม่ตาม redirect — `maxRedirects: 0`; เทียบ `new URL(Location).pathname + search` เท่านั้น เพราะ `Location` เป็น URL เต็มตาม origin):
  `GET /th/promo/PUBTEN?to=/products/<handle>` → 302, pathname = `/th/products/<handle>`, search ว่าง, `Location` ทั้งสายไม่มี `PUBTEN`;
  `Set-Cookie` `_pending_promo=PUBTEN` มี `HttpOnly`, `SameSite=Lax`, `Max-Age=86400`; ไม่มี `to` → pathname `/th`; `to=https://evil.example`, `to=//evil.example`, `to=/\evil` → pathname `/th` และ host = host ของ request;
  `GET /th/promo/SAVE%2010` → 302 ไม่มี `Set-Cookie` ของ `_pending_promo`; header `Cache-Control` มี `no-store` และ `Referrer-Policy: no-referrer`
- ☑ AC-652 (**r76b: ตำแหน่ง notice ตาม AC-661 (1)**) (CORE-N34, กฎ 216b–c, e) e2e ไฟล์เดียวกัน: (1) ไม่ login เปิดลิงก์ `PUBTEN` → `/th/cart` มี `pending-promo-notice` ข้อความมี `PUBTEN` และลิงก์เข้าสู่ระบบ; login (helper เดิม) + เพิ่มสินค้าที่ไม่ใช่แฟลช → `/th/cart` →
  `pending-promo-result` "ใช้โค้ด PUBTEN แล้ว" และ `discount-row` มี `PUBTEN`; reload → ไม่มี `pending-promo-notice` (cookie ถูกลบ); (2) ลิงก์ `NOSUCHCODE` (ไม่มีใน DB) → หลัง login + มีสินค้า ข้อความ = `PROMOTION_FAILED` แล้ว cookie หาย;
  ลิงก์ `ENDED` (campaign หมดเวลา) → `PROMOTION_NOT_APPLICABLE`; (2b) ตั้ง cookie `_pending_promo=bad%20code` เองผ่าน `context.addCookies` → `/th/cart` ไม่มี `pending-promo-notice` และ cookie หายหลังโหลด
  (ไม่มี request `POST /store/carts/*`); (3) มี cookie แล้วกด `pending-promo-dismiss` → notice หาย, cookie หาย, ไม่มี request ไป `/store/carts`; (4) มี cookie แล้ว logout → cookie หาย
- ✕ AC-653 (ไม่ใช้ — ปิด r74–r76; **r76b: แทนด้วย AC-661 — CORE-N34 ทำตาม AC-661 (2) แทนข้อนี้**) (CORE-N34, กฎ 216c) e2e ไฟล์เดียวกัน: ตะกร้ามีสินค้าแฟลช + ลิงก์ `PUBTEN` → เปิด `/th/cart` → **ไม่มี** `PUBTEN` ใน `discount-row` (ไม่ใส่เอง), `pending-promo-apply` visible → คลิก → `public-promo-confirm` → ยืนยัน →
  `discount-row` มี `PUBTEN`
- ☑ AC-654 (CORE-N34, กฎ 216c) unit `src/core-n34-apply-pending-promotion.test.ts` (mock `applyPromotions`/cookies): ไม่มี cookie → ไม่เรียก `applyPromotions`; unauthorized → cookie คง; ผลไม่มี code → cookie ถูกลบ + state `not_applicable`;
  `failed` → cookie ถูกลบ; ชุดที่ส่ง = โค้ดลูกค้าเดิมใน cart + code (ไม่รวม automatic/`GB-` ตาม `isCustomerCode` เดิม); conflict → ไม่เรียก `applyPromotions`

### Non-functional (r76)
- query คงที่: route สาธารณะ ≤ 2 `query.graph` ต่อ request และจำนวนแถว promotion ที่อ่านมีเพดาน ไม่โตตามจำนวน `GB-*` (กฎ 210a1, AC-642); guard admin ≤ 2 query เพิ่มต่อ request (กฎ 211b); storefront อ่านรายการครั้งเดียวต่อหน้าและ cache 60 วินาทีแบบ ADR-017 → backend ได้ ≤ 1 request/นาที/instance ของ storefront
- ความสด: โค้ดที่ปิดธง/หมดเวลา/หมด budget อาจค้างในรายการ ≤ ~90 วินาที (ADR-017) — การใส่โค้ดตรวจโดย Medusa เสมอ (ไม่มีส่วนลดผิด)
- กันกดซ้ำ: การ์ด + ฟอร์มใช้ `busyRef` เดียว (กฎ 214c); widget admin disabled ระหว่างส่ง; applier ครั้งเดียวต่อ mount + cookie ถูกลบหลังพยายาม (ไม่วน)
- ความเป็นส่วนตัว: ลิงก์และ cookie มีแค่ code ของร้าน; route สาธารณะไม่ส่ง id/metadata/rule; ไม่ log code ใน backend route (log ใหม่ตัวเดียวคือ warn ของกฎ 210a1 ซึ่งไม่มี code)
- race ที่ยอมรับ (ปิด r76): เปิดธง ∥ แก้ `code` เป็นค่าที่ตรง affiliate พร้อมกัน → ธงอาจค้างบนโค้ด affiliate — ผลกระทบต่ำเพราะ route สาธารณะกรองซ้ำ (กฎ 210c) (review #1102)
- observability: ไม่มี alert ใหม่; log ใหม่ตัวเดียว = `logger.warn` เมื่อ route สาธารณะอ่านถึงเพดาน 200 แถว (กฎ 210a1 — แก้ถ้อยคำตอนปิด r74–r76); error ของ route ใช้ error handler เดิม

### Test plan (r76 — spec 01)
| ระดับ | AC |
|---|---|
| unit backend (jest) | AC-640, 642 (1), 643 (10) |
| integration (`TEST_TYPE=integration:http`) | AC-641, 642 (2), 643 (1–9), 644 (route `GET /admin/storefront-url`) |
| unit storefront (Vitest) | AC-645, 647, 648, 650, 654 |
| e2e prod build (storefront) | AC-646, 649, 651, 652, 653 |
| e2e admin (`lng=en`) | AC-644 |

qa: CORE-N31 (widget 1280), CORE-N32 (การ์ด `/cart` + checkout 390/1280), CORE-N33 (dialog แฟลช), CORE-N34 (notice ไม่ login/สำเร็จ/ใช้ไม่ได้) — evidence `docs/evidence/r76/<TASK>/` ≤ 5 รูป/task

### Tasks (r76 — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N29 | ☑ #1099 helper "โค้ดสาธารณะ" + `GET /store/promotion-codes` (กฎ 209–210) | ใหม่ `src/lib/public-promotion.ts`, ใหม่ `src/api/store/promotion-codes/route.ts` (+ middleware ถ้าต้อง validate query — ไม่มี param จึงไม่ต้อง), unit + integration ใหม่ | ~120 + ~280 test | AC-640–642 | PR เอกสาร r76, ADR-056 accepted | — (backend) |
| CORE-N30 | ☑ #1102 (train #1104) guard `storefront_public` บน `POST /admin/promotions(/:id)` (กฎ 211) | ใหม่ `src/api/admin/promotions/storefront-public.ts`, `group-buy-lock.ts` (fields ของ `promotionLinks`), `src/api/middlewares.ts`, integration ใหม่ | ~90 + ~200 test | AC-643 | **CORE-N29** (helper) | — |
| CORE-N31 | ☑ #1107 (train #1108) widget admin สวิตช์ "แสดงในรายการโค้ดของร้าน" + ลิงก์แชร์ (กฎ 212) | ใหม่ `src/admin/widgets/promotion-storefront-public.tsx`, ใหม่ `src/admin/lib/promotion-storefront-public.ts`, ใหม่ `src/api/admin/storefront-url/route.ts` (อ่าน `STOREFRONT_URL` runtime), `src/admin/i18n/json/{en,th}`, unit + integration + e2e admin ใหม่ — **ไม่แตะ** `Dockerfile`/`ci.yml`/`docker-compose*.yml`/`docs/ops/**` (ใช้ `STOREFRONT_URL` ที่ตั้งอยู่แล้ว: `Dockerfile:23`, `ci.yml:186,299`, `docker-compose.prod.yml:6`; prod บังคับโดย `prod-guards.ts:41`) | ~140 + ~180 test | AC-644 | **CORE-N30** (ข้อความ 400), Q-R76-5 | ✓ admin |
| CORE-N32 | ☑ #1103 (train #1104) ข้อความเงื่อนไข + รายการการ์ดโค้ดสาธารณะใน `/cart` + checkout + ปุ่ม "ใช้โค้ด" (กฎ 213–214) | ใหม่ `lib/util/public-promotion.ts`, ใหม่ `lib/data/promotions.ts`, `checkout/components/discount-code/index.tsx`, `cart/templates/{index,summary}.tsx`, `checkout/templates/checkout-summary`, หน้า cart/checkout (ส่ง prop), unit + e2e ใหม่ | ~150 + ~230 test | AC-645–647 | **CORE-N29** (route) | ✓ 390/1280 |
| CORE-N33 | ☑ #1106 (train #1108) เตือนก่อนใช้โค้ด: แฟลช = AlertDialog ยืนยัน, ซื้อกลุ่ม = ปุ่มปิด (กฎ 215) | `lib/util/public-promotion.ts` (`promoConflict`), `discount-code/index.tsx`, prop `flashUnits` ถึง `DiscountCode`, unit + e2e ใหม่ | ~70 + ~200 test | AC-648–650 | **CORE-N32**, Q-R76-4 | ✓ |
| CORE-N34 | ☑ #1124 ลิงก์ `/<cc>/promo/<code>` + cookie `_pending_promo` + notice/ใช้อัตโนมัติหลัง login (กฎ 216) | ใหม่ `app/[countryCode]/promo/[code]/route.ts`, ใหม่ `lib/data/pending-promo.ts` (server action), ใหม่ `modules/cart/components/pending-promo-notice/`, `lib/data/customer.ts` (`signout`), `lib/data/session.ts` (`expireSession`), หน้า cart/checkout, unit + e2e ใหม่ | ~160 + ~240 test | AC-651–654 (+ AC-661 แทน AC-653 — r76b) | **CORE-N36** (r76b กฎ 219; เดิม CORE-N33), Q-R76-2, Q-R76-3, Q-R76B-5 | ✓ |

ขนาน: CORE-N29 → (CORE-N30 → CORE-N31) ∥ (CORE-N32 → CORE-N33 → **CORE-N35 → CORE-N36 (r76b)** → CORE-N34) — สาย admin กับสาย storefront ขนานกันได้หลัง CORE-N29 ·
ไฟล์ร่วม: `discount-code/index.tsx` CORE-N32 → N33 (→ N34 อ่าน dialog) · `src/api/middlewares.ts` + `group-buy-lock.ts` CORE-N30 (× feature `src/api/middlewares.ts` ตอน sync เก็บทั้งสองฝั่ง) ·
`src/admin/i18n/json/*` CORE-N31 (× feature — เก็บทั้งสองฝั่ง) · หน้า `/cart`/checkout: ตัวหลังรัน e2e ทุก spec ที่อ้าง `discount-*`, `cart-summary-*`, `flash-not-combinable` และ path `/cart`, `/checkout` (grep ตาม path — บทเรียน r73) ·
closure: CORE-N29/N30/N31 → `backend-tests` (+ admin e2e ของ N31); CORE-N32–N34 → storefront (`modules/cart/*`, `checkout`, `src/lib/*` อยู่ใน closure `refund_email` → CI รัน pay-19) ·
ไม่มี migration script ใหม่ · release: CORE-N32 กับ CORE-N33 ควรออก release เดียวกัน (N32 ลำพังไม่เตือนเรื่องแฟลช — ไม่มีส่วนลดผิด แต่ลูกค้าอาจเสียราคาแฟลชโดยไม่ตั้งใจ)

### Open questions (r76 — spec 01)
- ☑ **Q-R76-1** (owner 2026-12-25 ตอบ ก) (CORE-N32 — owner ขอ "ขั้นต่ำ") Medusa 2.23.1 admin **ไม่มีเงื่อนไขยอดขั้นต่ำ** (`rule-attributes-map.js:12-45` มีแค่กลุ่มลูกค้า/region/ประเทศ/sales channel/สกุลเงิน) ร้านจึงสร้างโค้ดขั้นต่ำไม่ได้ตอนนี้:
  (ก) **[แนะนำ]** r76 ไม่แสดง "ขั้นต่ำ" (การ์ดแสดงเฉพาะเงื่อนไขที่ Medusa บังคับจริง) + ตั้ง backlog "โค้ดยอดขั้นต่ำ" ·
  (ข) เพิ่ม 2 task: test-first พิสูจน์ rule `item_total gte <ยอด>` ผ่าน API (Promotion module ประเมิน `gte` ด้วย `MathBN` — `utils/validations/promotion-rule.js:91`; context ของ cart มี `item_total` —
  `core-flows/dist/cart/utils/fields.js:17`) → ช่อง "ยอดขั้นต่ำ" ใน widget admin เขียน rule ผ่าน `POST /admin/promotions/:id/rules/batch` ของ Medusa + การ์ดแสดง "ขั้นต่ำ ฿X" (~+350 LOC; probe ไม่ผ่าน → ADR ใหม่) ·
  (ค) ข้อความเงื่อนไขอิสระใน metadata ที่แอดมินพิมพ์ — ไม่ถูกบังคับจริง อาจไม่ตรงกับที่ระบบคิด (ไม่แนะนำ)
- ☑ **Q-R76-2** (owner 2026-12-25 ตอบ ก) (CORE-N34) รูปแบบลิงก์: (ก) **[แนะนำ]** `https://<ร้าน>/th/promo/<CODE>` (+ `?to=/products/<handle>` ไปหน้าสินค้า — `to` ไม่มี country code แบบ `/r/<code>`; แก้ถ้อยคำตาม review #1097 ไม่เปลี่ยนคำตอบ) — route แบบลิงก์ affiliate `/r/<code>` เดิม ไม่ชนอะไร ·
  (ข) `?promo=<CODE>` ต่อท้ายหน้าใดก็ได้ ผ่าน middleware (ต้องแก้ middleware ทุก request + redirect ตัด param) · (ค) `?code=<CODE>` ตามตัวอย่าง — **ชน LIFF**: LINE ส่ง `?code=` (OAuth) กลับมาที่ `/th` หลัง login (ไม่แนะนำ)
- ☑ **Q-R76-3** (owner 2026-12-25 ตอบ ก) (CORE-N34) อายุ cookie โค้ดที่รอใช้: (ก) **[แนะนำ]** 24 ชม.; ล้างเมื่อใช้แล้ว/ใช้ไม่ได้/กด "ไม่ใช้โค้ดนี้"/logout/JWT หมด; คงไว้ตอน login (flow ต้องใช้หลัง login) ·
  (ข) 7 วัน (ลูกค้ากลับมาซื้อทีหลัง — เครื่องใช้ร่วมเห็นโค้ดนานขึ้น) · (ค) session cookie (in-app browser ของ LINE ปิดบ่อย โค้ดหายง่าย)
- ☑ **Q-R76-4** (owner 2026-12-25 ตอบ ก) (CORE-N33) ตะกร้าที่มีสินค้าราคาแฟลช: (ก) **[แนะนำ]** การ์ดกดได้แต่ต้องยืนยันใน dialog "ราคาแฟลชจะกลับเป็นราคาปกติ"; ลิงก์อัตโนมัติไม่ใส่เองให้ลูกค้ากดยืนยัน ·
  (ข) ซ่อนรายการโค้ดทั้งหมดเมื่อมีสินค้าแฟลช · (ค) ปิดปุ่ม "ใช้โค้ด" เมื่อมีสินค้าแฟลช (ลูกค้ายังพิมพ์เองได้) — ตะกร้าที่มีโค้ดซื้อแบบกลุ่ม ปุ่มปิดเสมอ (Medusa ปฏิเสธอยู่แล้ว — ไม่ใช่คำถาม)
- ☑ **Q-R76-5** (owner 2026-12-25 ตอบ ก) (CORE-N31) วิธีเปิดแสดงใน admin: (ก) **[แนะนำ]** widget สวิตช์ในคอลัมน์ข้างของหน้า promotion + ลิงก์แชร์พร้อมปุ่มคัดลอก (ตามที่ owner เสนอ) ·
  (ข) ใช้ส่วน "Metadata" ที่ Medusa มีอยู่แล้ว (พิมพ์ key `storefront_public` ค่า `true`) ไม่ทำ widget — ตัด CORE-N31 (~270 LOC) แต่พิมพ์ผิดแล้วไม่แสดงโดยไม่รู้ตัว และไม่มีลิงก์แชร์
- ☑ ADR-056 accepted (owner 2026-12-25) — ธงใน `promotion.metadata` แทน module ใหม่

## Follow-up r76b — ย้ายรายการโค้ดสาธารณะเข้า dialog "โค้ดส่วนลด" (owner 2026-12-26)
Status: done (☑ CORE-N35 #1115, CORE-N36 #1120, CORE-N37 #1122, CORE-N38 #1126 — ปิด r76b 2026-12-26; เอกสาร #1113; CORE-N39 ☑ #1128 (stack #1138) follow-up หลัง r76 — กฎ 221, AC-666–667) · approved (owner 2026-12-26 — Q-R76B-1..5 = ก) · ตรวจบน develop `85cff42b` (หลัง CORE-N32 #1104 และ CORE-N33 train #1108) · ต่อจากกฎข้อ 216 · กฎ 217–219 ·
AC-655–661 · task CORE-N35, CORE-N36 · (เพิ่ม 2026-12-26: กฎ 220, AC-665, CORE-N38/N39 — ภาคผนวก ADR-009) · ไม่มี ADR ใหม่ (เป็นการจัดวาง UI ภายใน ADR-030 — Dialog ของ shadcn ที่มีอยู่แล้ว)
Goal (owner's words — ผ่าน session หลัก 2026-12-26): "แก้ที่ UI ให้เป็น dialog หรือ popup หรือที่เหมาะสม กดแล้วเด้งขึ้นมา ให้กรอกโค้ดที่รู้ หรือเลือกจากในรายการที่แสดงในนั้นแทน
ไม่ต้องแสดงรายการโค้ดทั้งหมดในหน้าตลอด" — เดิม CORE-N32 แสดงการ์ดทุกใบใต้ช่องกรอกโค้ด หัวข้อ "โค้ดส่วนลดที่ใช้ได้" ซึ่งคล้าย "โค้ดส่วนลดที่ใช้:" จนสับสน
Out of scope: เปลี่ยน backend/route `GET /store/promotion-codes` · ข้อความเงื่อนไขของการ์ด (กฎ 213 คงเดิม) · การลบโค้ด (คงในสรุปคำสั่งซื้อ) · i18n storefront (ADR-014)

### สิ่งที่พบจากโค้ด (develop `85cff42b` — หลัง CORE-N33 #1108; path ใต้ `apps/storefront/src/`)
- `DiscountCode` (`modules/checkout/components/discount-code/index.tsx`) ตัวเดียวใช้ทั้ง `/cart` (`cart/templates/summary.tsx:36`) และ checkout (`checkout-summary`);
  โครงเดิม: `<form {...formProps}>` (`:229`) > `<Label>` (`:230`) > ปุ่ม `add-discount-button` (Button `variant="link"` `-ml-4`, `:231-240` — comment "ชิดซ้าย <form>" ตามกฎ 84 spec 09)
  ซึ่งสลับ `isOpen` เพื่อแสดงช่อง `discount-input` + `discount-apply-button` แบบ inline ใน form เดียวกัน (`:247-291`);
  `promotion-error` มีสองตำแหน่ง: `FieldError` ของช่อง (`:273`) และ `ErrorMessage` ระดับฟอร์ม (`:294`) = `formError = removeError || (isOpen ? "" : codeError)` (`:224` — กฎ 85);
  แถวโค้ดที่ใช้แล้ว `discount-row` + `remove-discount-button` (`:297-`, `:310`); การ์ด `public-promo-list` (`:373`) + `public-promo-conflict` (`:378`) อยู่ใต้แถวโค้ดตลอดเมื่อมีการ์ด ≥ 1
- `busyRef` ตัวเดียวกันทั้งใส่ (ฟอร์ม/การ์ด) และลบ (`:97`); `busy` = `isPending || removingCode || applyingCode` (`:181`)
- CORE-N33: `confirmCode` + `confirmReturnRef` (`:94-96` — dialog แบบ controlled ไม่มี Trigger จึงคืน focus เองตอนปิด, spec 09 กฎ 131a); `AlertDialog` `public-promo-confirm` (`:430-453`);
  `/cart` ส่ง `flashUnits` ให้ `Summary` → `DiscountCode` แล้ว (`cart/templates/index.tsx:46,86`, `summary.tsx:36`)
- `e2e/sfui-23-followups.spec.ts:261` วัดการชิดซ้ายของ `add-discount-button` จาก `el.closest("form")!` — ถ้า form ย้ายเข้า dialog จะ throw (ต้องแก้ใน CORE-N35)
- shadcn ที่มีแล้ว: `dialog`, `sheet` (+ wrapper `components/sheet.tsx` มี `side="bottom"`), `alert-dialog`, `item`, `badge`, `field`, `input` (`src/components/ui/`) — **ไม่ต้อง `shadcn add`**;
  ไม่มี `drawer` (shadcn Drawer ใช้ `vaul` = dependency ใหม่); แบบ Dialog ที่ใช้อยู่: ที่อยู่ (`account/components/address-card/add-address.tsx:150-182` — `DialogTrigger asChild`,
  `showCloseButton={false}` + ปุ่มปิดไทย `aria-label="ปิด"`, `DialogDescription` sr-only, `max-h-[90vh] overflow-y-auto`) — ปุ่มปิดในตัวของ `DialogContent` มีข้อความ sr-only "Close" (อังกฤษ) จึงต้องปิดแบบเดียวกัน
- `/cart` render `DiscountCode` เฉพาะเมื่อมีตะกร้าที่มีสินค้า (`cart/templates/index.tsx:64-81`) — ตะกร้ามีได้เฉพาะลูกค้าที่ login (CORE-6/12) → ปุ่มเปิด dialog ไม่ต้องตรวจ login เพิ่ม;
  รายการโค้ดมาจาก prop ที่หน้า server อ่านแล้ว (`cart/page.tsx:52`, `checkout/page.tsx:70`) → การเปิด dialog **ไม่มี request**; การใส่โค้ดยังผ่าน `applyPromotions` ที่ต้องมี JWT (`authenticate("customer")`)
- Radix Dialog แบบ modal ทำให้ส่วนนอก dialog กดไม่ได้ (overlay) → e2e ที่กด `remove-discount-button`/ส่วนอื่นของหน้าขณะช่องใส่โค้ดเปิดต้องปิด dialog ก่อน (รายการใน CORE-N35)

### What Medusa already gives us (r76b — spec 01)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ใส่/ลบโค้ด, ตรวจเงื่อนไข | `updateCartPromotionsWorkflow` ผ่าน `POST /store/carts/:id` (`applyPromotions` เดิม) | use as-is — ไม่เปลี่ยน |
| รายการโค้ดสาธารณะ | route ของเรา `GET /store/promotion-codes` (CORE-N29) | use as-is — ไม่เปลี่ยน |
| หน้าต่าง popup + focus trap + ESC + คืน focus | ไม่ใช่ของ Medusa — shadcn `Dialog` (Radix) ที่มีแล้ว (ADR-030) | use as-is (ไม่ `shadcn add`) |
| ฟอร์ม/การ์ด/ข้อความ error | `Field`/`FieldError`/`Input`/`Item`/`Badge`/`Button` (wrapper `@/components/button`) ที่ `DiscountCode` ใช้อยู่ | use as-is — ย้ายตำแหน่งเท่านั้น |

### Data model / Workflows / API routes / Admin UI
none (storefront เท่านั้น — `DiscountCode` + test)

### Storefront
- `/cart` และ checkout: สรุปคำสั่งซื้อเหลือ ปุ่มเปิด `add-discount-button` (+ ข้อความ "มี N โค้ดให้เลือก" — Q-R76B-4 = ก) + `promotion-error` ระดับฟอร์ม + แถวโค้ดที่ใช้แล้ว (เดิม)
- dialog `discount-dialog`: ช่องกรอกโค้ด (เดิม) + ข้อความ conflict (CORE-N33) + รายการการ์ด (เดิมของ CORE-N32) + หน้ายืนยันแฟลชในกล่องเดียวกัน (CORE-N36 — Q-R76B-2 = ก)

### Business rules (r76b — spec 01)
217. (CORE-N35 — **แทนกฎ 214b ส่วน "ใต้ฟอร์มเพิ่มโค้ด" และส่วนแสดงผลของกฎ 85**) `DiscountCode` ใช้ shadcn `Dialog` (`@/components/ui/dialog`) แทนการเปิดช่องแบบ inline:
     (a) `add-discount-button` = `DialogTrigger asChild` ของ Button เดิม (`variant="link"`, `-ml-4`, ข้อความ "เพิ่มโค้ดส่วนลด" — testid/class คงเดิม: `sfui-21-consistency.unit`,
         `sfui-baseline.json` ไม่ต้องแก้; `sfui-19-button-size` **ต้องแก้** ให้คาด `data-slot="dialog-trigger"` เพราะ `DialogTrigger asChild` ทับ data-slot ของ Button — แก้ถ้อยคำตอนปิด r74–r76, review #1115) — Radix ใส่ `aria-haspopup="dialog"`/`aria-expanded` ให้; state `isOpen` เดิม = `open` ของ `Dialog` (controlled)
     (a1) **โครงครอบ**: `<form>` เดิมที่ครอบปุ่ม (`:229`) เปลี่ยนเป็น `<div data-testid="discount-code-section" className="w-full mb-5">` (class เดิมของ form) ซึ่งครอบ `Label` + trigger + `promotion-error` ระดับฟอร์ม;
         `<form {...formProps}>` มีตัวเดียว**อยู่ภายใน `DialogContent`** (ครอบแค่ช่อง + ปุ่มใช้โค้ด) — **ห้ามมี `<form>` ที่ครอบ `DialogContent`/`Dialog` หรือครอบ trigger** เพราะ React ส่ง event
         `submit` ผ่าน portal ขึ้น ancestor ใน React tree (form นอกจะได้ submit ซ้ำ/ผิดตัว) และห้าม form ซ้อน form; unit AC-655 (4) ตรวจ
     (a2) **จุดอ้างอิงการชิดซ้าย** (แก้กฎ 84 spec 09 แถว `add-discount-button`): ขอบซ้ายข้อความของปุ่ม = ขอบซ้ายของ `discount-code-section` (แทน "`<form>` ที่ครอบ") ±1px;
         comment ในโค้ดเปลี่ยนตาม; `e2e/sfui-23-followups.spec.ts:261` เปลี่ยน `el.closest("form")!` เป็น `el.closest('[data-testid="discount-code-section"]')!` (ต้องแก้ — อยู่ในรายการ AC-658)
     (b) `DialogContent` testid `discount-dialog` `showCloseButton={false}` className `max-h-[85vh] overflow-y-auto sm:max-w-md`; หัว `DialogTitle` "โค้ดส่วนลด" + ปุ่มปิดของเรา
         (`DialogClose asChild` → Button ghost icon `X` `aria-label="ปิด"` testid `discount-dialog-close` — แบบ `add-address.tsx`); `DialogDescription` sr-only "กรอกโค้ดที่มี หรือเลือกโค้ดของร้านแล้วกดใช้โค้ด";
         ไม่ autofocus ช่องกรอก (มือถือจะเด้งคีย์บอร์ดบังรายการ — focus แรกตาม Radix = element แรกที่กดได้ คือ `discount-dialog-close`)
     (c) เนื้อหาตามลำดับ: `<form {...formProps}>` (ตัวเดียว ตามข้อ a1 — Controller → Field → `discount-input` → `FieldError` `promotion-error` + `discount-apply-button`) **แสดงเสมอเมื่อ dialog เปิด** (ไม่มีปุ่มสลับซ้อน)
         → `public-promo-conflict` (กฎ 215b ถ้ามี) → `public-promo-list` (หัวข้อเปลี่ยนเป็น **"เลือกโค้ดของร้าน"** — ไม่คล้าย "โค้ดส่วนลดที่ใช้:" อีก) การ์ด/testid/ข้อความ/ปุ่ม "ใช้โค้ด"/"ใช้แล้ว"/`public-promo-error` ตามกฎ 213–214 ตรงตัว;
         ไม่มีการ์ดหลังกฎ 213c (รวม fetch ล้ม → `[]`) → dialog มีแค่ฟอร์ม (ไม่มีหัวข้อ "เลือกโค้ดของร้าน")
     (d) **นอก dialog** (ในสรุป) คงเดิม: `discount-codes-heading` "โค้ดส่วนลดที่ใช้:" + `discount-row` + `remove-discount-button`; ส่วนการ์ด `public-promo-*` **ไม่มีในหน้า** ขณะ dialog ปิด
         (Radix ถอด content ออกจาก DOM เมื่อปิด); ถ้ามีการ์ด ≥ 1 แสดงข้อความรอง (Q-R76B-4 = ก): `<span>` testid `public-promo-count` "มี {n} โค้ดให้เลือก" (`text-xs text-muted-foreground`)
         ข้างปุ่ม และปุ่มมี `aria-describedby` ชี้ span นี้ — ไม่มีการ์ด → ไม่มี span
     (e) กันกดซ้ำคงเดิม: `busyRef`/`busy` ตัวเดียวทั้งฟอร์ม การ์ด และปุ่มลบ (กฎ 98a, 214c) — ไม่มี ref/state ใหม่สำหรับกันกดซ้ำ; เปิด/ปิด dialog ระหว่าง action ค้างได้ (ไม่ล็อก)
     (f) ใส่โค้ด**สำเร็จ** (ฟอร์มหรือการ์ด — ข้อความผล `""`) → ปิด dialog (Q-R76B-1 = ก); Radix คืน focus ไป `add-discount-button`; แถวใหม่เห็นใน `discount-row` และยอดรวมใหม่ทันที
         — ล้ม → dialog เปิดค้าง error อยู่ใต้ช่อง (`promotion-error` FieldError) หรือใต้การ์ด (`public-promo-error`) ตามเดิม; ถ้าผลกลับมาหลังลูกค้าปิด dialog แล้ว ไม่เปิดเอง
     (g) error ขณะ dialog ปิด (แทนส่วนแสดงผลของกฎ 85): `promotion-error` ระดับฟอร์มในสรุป = `removeError || (open ? "" : codeError || cardError?.message || "")`;
         เปิด dialog อีกครั้ง → error ของช่องกลับเป็น `FieldError` และของการ์ดอยู่ใต้การ์ดเดิม (ไม่ซ้ำสองที่); error ของการลบอยู่ในสรุปเสมอ (ปุ่มลบอยู่นอก dialog)
     (h) ESC / คลิก overlay / `discount-dialog-close` ปิด dialog (พฤติกรรม Dialog ปกติ) — ไม่ล้างค่าที่พิมพ์และไม่ยกเลิก action ที่ค้าง
     (i) ขนาด: Dialog เดียวกันทุกความกว้าง (Q-R76B-3 = ก) — ที่ 320/390 กล่องกว้าง `calc(100% - 2rem)` (ค่าเริ่มของ shadcn) รายการยาวเลื่อนในกล่อง; `scrollWidth ≤ innerWidth` ของหน้าและของกล่อง
     (j) ข้อความใหม่ทั้งหมดเป็นไทยตรงในโค้ด (ADR-014) — ห้ามมีข้อความอังกฤษที่ผู้ใช้/โปรแกรมอ่านหน้าจอเห็น (เช่น sr-only "Close" ของ shadcn)
218. (CORE-N36 — Q-R76B-2 = ก; **แทนกฎ 215c ส่วน `AlertDialog`**) ยืนยันแฟลชในกล่องเดียวกัน (ไม่ซ้อน dialog สองชั้น):
     (a) `promoConflict = "flash"` แล้วกด `public-promo-apply` → `discount-dialog` เปลี่ยนเป็น "หน้ายืนยัน" (state `confirmCode`) — ไม่ render `AlertDialog`/`[role=alertdialog]`;
         `DialogTitle` เปลี่ยนเป็น "ใช้โค้ดแทนราคาแฟลช?" (ชื่อที่อ่านได้ของ dialog เปลี่ยนตาม — `aria-labelledby` เดิม) + container testid `public-promo-confirm` ข้อความกฎ 215c ตรงตัว + `Badge` code
         + ปุ่ม "ใช้โค้ด" `public-promo-confirm-apply` / "ยกเลิก" `public-promo-confirm-cancel`; ฟอร์มและรายการซ่อน (ไม่อยู่ใน DOM) ระหว่างหน้ายืนยัน
     (b) focus: เข้าหน้ายืนยัน → focus `public-promo-confirm-cancel` (ค่าเริ่มที่ปลอดภัยแบบ AlertDialog); ยกเลิก (ปุ่มหรือ ESC — `onEscapeKeyDown` preventDefault แล้วกลับหน้ารายการ)
         → กลับหน้ารายการ ไม่มี request, focus ไป `public-promo-apply` ของการ์ดเดิม; ระหว่างหน้ายืนยัน **คลิกนอกกล่องไม่ปิด** (`onInteractOutside` preventDefault — owner 2026-12-26 คงพฤติกรรม
         หน้าต่างยืนยันเดิม) และไม่มีปุ่ม `discount-dialog-close`
     (c) ยืนยัน → กลับหน้ารายการแล้วเรียก `applyPublicCode(code)` เดิม (กฎ 214c — การ์ดนั้น `isLoading`, `busyRef` เดิม) → สำเร็จปิด dialog ตามกฎ 217f; notice `flash-not-combinable` เดิมแสดงตามกฎเดิม
     (d) CORE-N36 ลบ `AlertDialog` ของ CORE-N33 ออกจาก `DiscountCode` (ไม่เหลือ import `@/components/ui/alert-dialog` ในไฟล์นี้); ระหว่าง CORE-N35 → CORE-N36 (ยังไม่ release) `AlertDialog` ซ้อนบน `discount-dialog` ชั่วคราว — ยอมรับ
219. (CORE-N34 — **แก้กฎ 216b–c ให้ตรง UI ใหม่**; Q-R76B-5 = ก) ตำแหน่ง notice และการยืนยันแฟลชของโค้ดจากลิงก์:
     (a) ไม่มี JWT หรือตะกร้าว่าง (ไม่มี `DiscountCode` ในหน้า) → `PendingPromoNotice` server component ตามกฎ 216b เดิม วางบนสุดของ `cart-container` (/cart) — checkout ไม่เกิดกรณีนี้ (ต้องมี cart)
     (b) มี JWT + ตะกร้ามีสินค้า (/cart และ checkout) → หน้า server อ่าน cookie (ตรวจ `PROMO_LINK_CODE` ตามกฎ 216c) แล้วส่ง prop `pendingPromo?: string` ให้ `Summary`/`CheckoutSummary` → `DiscountCode`;
         `DiscountCode` render notice `pending-promo-notice` (`Alert`) **ในสรุป เหนือ `add-discount-button`** และ `PendingPromoApplier` อยู่ในนั้น (applier ครั้งเดียวต่อ mount ตามกฎ 216c ไม่เปลี่ยน);
         ผล `applied`/`not_applicable`/error → ข้อความ `pending-promo-result` ใน notice เดิม (ไม่เปิด dialog เอง)
     (c) conflict `"flash"` → notice มีปุ่ม `pending-promo-apply` "ใช้โค้ด" ที่**เปิด `discount-dialog` ตรงที่หน้ายืนยันของกฎ 218 สำหรับ code นั้น** (code ไม่ต้องอยู่ในรายการสาธารณะ — กฎ 216d; หน้ายืนยันแสดงแค่ `Badge` code)
         → ยืนยัน → ทาง `applyPublicCode` เดิม แล้วเรียก server action ลบ cookie เมื่อผล "สำเร็จ" หรือ "ใช้ไม่ได้" (ไม่ลบเมื่อ unauthorized — กฎ 216c) → `router.refresh()`; ยกเลิก → คง cookie และ notice
         **ยกเลิก/ESC ของหน้ายืนยันที่เปิดจาก `pending-promo-apply`** (ต่างจากกฎ 218b ที่กลับหน้ารายการ — code จากลิงก์อาจไม่มีการ์ดในรายการ กฎ 216d): **ปิด `discount-dialog` ทั้งกล่อง** ไม่มี request
         แล้ว focus กลับ `pending-promo-apply` — dialog เปิดแบบ controlled จากปุ่มนอก `DialogTrigger` จึงจำปุ่มที่เปิดใน ref (แบบ `confirmReturnRef` ของ CORE-N33 `index.tsx:95-96`)
         และคืน focus ใน `onCloseAutoFocus` (preventDefault ค่าเริ่มของ Radix ที่จะ focus `add-discount-button`); คลิกนอกกล่องที่หน้ายืนยันไม่ปิด (กฎ 218b);
         ยืนยันสำเร็จ → dialog ปิด และ focus ไป `add-discount-button` (notice ถูกถอดหลัง cookie ถูกลบ)
     (d) conflict `"group_buy"` → ข้อความกฎ 215b + `pending-promo-dismiss` ใน notice (ไม่มีปุ่มใช้โค้ด); `pending-promo-dismiss` ทุกกรณีเหมือนกฎ 216b
     (e) ไม่มี notice ซ้ำสองที่ในหน้าเดียว: เมื่อ (b) ใช้ได้ `PendingPromoNotice` ของ (a) ไม่ render

220. (CORE-N38 — D-1 จาก qa #1120/#1124; ภาคผนวก ADR-009 2026-12-26, Q-CORE-N38 = ก) โค้ดที่ Medusa ไม่ใช้ต้องไม่ทำให้แฟลชหลุด:
     (a) hook `setPromotionContext` ของ `updateCartPromotionsWorkflow` (`workflows/hooks/promotion-exclusivity.ts`) นับ "code" เพื่อตั้ง `exclusivity.code_applied`
         เฉพาะ promotion `is_automatic=false` ที่ **active ตามนิยามเดียวกับ `computeActions`** (`listActivePromotions` ของ Promotion module: `status = active`
         และอยู่ในช่วง `starts_at`/`ends_at` ของ campaign ถ้ามี) — โค้ด `draft`/`inactive`/campaign ยังไม่เริ่ม/หมดเวลา → ไม่นับ → แฟลชคงอยู่ และ Medusa ไม่ใส่โค้ดนั้นเอง
         (ตอบ 200 โค้ดไม่อยู่ใน `cart.promotions` → storefront แสดง `PROMOTION_NOT_APPLICABLE` ตามกฎข้อ 72 เดิม)
     (b) hook `validate` (`GB-*` ห้ามซ้อนกับ code อื่น — spec 04 กฎข้อ 7) ใช้นิยามเดียวกัน: `GB-*` + โค้ดที่ไม่ active ไม่นับเป็นการซ้อน (200, `GB-*` คงอยู่);
         `GB-*` + โค้ดที่ active ยัง 409 `PROMOTION_NOT_COMBINABLE`
     (c) โค้ดที่ active ยังชนะแฟลช (ADR-009 ข้อ 4) · draft order/order edit ไม่เปลี่ยน (hook ของ `computeAdjustmentsForPreviewWorkflow` ไม่ใช้นิยามนี้)
     (d) โค้ดที่ active แต่ไม่ผ่าน rule/currency/limit/งบ campaign ยังทำให้แฟลชหลุดใน call นั้น (Medusa ไม่ใส่โค้ด และแฟลชกลับมาตอน refresh ครั้งถัดไป) — ครอบใน CORE-N39 (ทาง ข) (**แก้แล้ว: กฎ 221 — dry run `computeActions`**)

### Acceptance criteria (r76b — spec 01)
- ☑ AC-655 (CORE-N35, กฎ 217a–d, j) unit Vitest ใหม่ `src/core-n35-discount-dialog.test.tsx` (render `DiscountCode` ของจริง ไม่ mock `Dialog`/`Button` — บทเรียน PAY-16; render แบบ `src/core-n32-public-promo-list.test.ts` — ไม่เพิ่ม dependency test):
  (1) dialog ปิด → ไม่มี `discount-dialog`, `discount-input`, `public-promo-list`, `public-promo-card` ใน DOM; มี `add-discount-button` `aria-expanded="false"` และ `discount-row` ของโค้ดที่ใช้แล้ว;
  `publicCodes` 2 ใบ → `public-promo-count` = "มี 2 โค้ดให้เลือก" และ `aria-describedby` ของปุ่มชี้ id ของมัน; `publicCodes=[]` → ไม่มี `public-promo-count`;
  (2) คลิก `add-discount-button` → `discount-dialog` (`role="dialog"`, ชื่อที่อ่านได้ "โค้ดส่วนลด") มี `discount-input`, `discount-apply-button`, `public-promo-list` (หัวข้อ "เลือกโค้ดของร้าน") + การ์ด 2 ใบ;
  `document.activeElement` ≠ `discount-input`; ข้อความทุก element ใน dialog (รวม sr-only และ `aria-label`) มีอักษรไทยและไม่มีคำ "Close"; `publicCodes=[]` → dialog มีแค่ฟอร์ม ไม่มี `public-promo-list`;
  (3) ESC → dialog ปิด และ focus อยู่ที่ `add-discount-button`;
  (4) โครง (กฎ 217a1): `add-discount-button` ไม่มี ancestor `form` (`closest("form") === null`) และอยู่ใน `discount-code-section`; ใน document มี `form` ที่มี `discount-input` เพียง 1 ตัว อยู่ภายใน `discount-dialog`
  และไม่มี `form` ใดเป็น ancestor ของ `discount-dialog`; ส่งฟอร์มครั้งเดียว → `applyPromotions` ถูกเรียก 1 ครั้ง (ไม่มี submit ซ้ำผ่าน portal)
- ☑ AC-656 (CORE-N35, กฎ 217e–g) unit ไฟล์เดียวกัน (mock `applyPromotions` แบบ deferred):
  (1) การ์ด: กด `public-promo-apply` → ระหว่างค้าง ทุก `public-promo-apply`, `discount-apply-button` และ `remove-discount-button` (นอก dialog) `disabled`, ปุ่มที่กด `aria-busy="true"`; คลิกซ้ำ → `applyPromotions` 1 ครั้ง;
      resolve สำเร็จ (code อยู่ในผล) → dialog ปิด, focus `add-discount-button`; resolve แบบไม่ใส่ code → dialog ยังเปิด และ `public-promo-error` ใต้การ์ดนั้น = `PROMOTION_NOT_APPLICABLE`
  (2) ฟอร์ม: พิมพ์โค้ดแล้วส่ง → สำเร็จ → dialog ปิด; ล้ม (`failed`) → `promotion-error` เป็น `FieldError` ใน `[data-slot=field]` เดียวกับ `discount-input` = `PROMOTION_FAILED`
      → ปิด dialog → `promotion-error` ระดับฟอร์มในสรุปมีข้อความเดียวกัน (1 element) → เปิดอีกครั้ง → กลับเป็น FieldError และในสรุปไม่มี `promotion-error` (กฎ 85 เดิม)
  (3) ปิด dialog ขณะการ์ดค้าง แล้ว resolve แบบไม่ใส่ code → dialog ยังปิด และ `promotion-error` ในสรุป = `PROMOTION_NOT_APPLICABLE`
  (4) ลบโค้ดได้ unauthorized → `promotion-error` ในสรุป = `SIGN_IN_AGAIN_MESSAGE` โดยไม่เปิด dialog
  (5) cart promotions มี `GB-X` → ใน dialog มี `public-promo-conflict` และทุก `public-promo-apply` `disabled` (AC-650 ย้ายมาอยู่ใน dialog)
- ☑ AC-657 (CORE-N35, กฎ 217) e2e ใหม่ `e2e/core-n35-discount-dialog.spec.ts` (`evidenceTarget` `{ feature: "r76", taskId: "CORE-N35" }`; ลูกค้า login + สินค้า seed + `PUBTEN` มีธง, `PUBPROD`
  มีธง + target rule สินค้าอื่น ผ่าน `support/promotion.ts`) ที่ `/th/cart` **และ** `/th/checkout?step=…` (390×844 และ 1280×800):
  (1) ก่อนเปิด: `public-promo-list`/`public-promo-card` = 0 ใน DOM, `public-promo-count` มีอักษรไทย; (2) คลิก `add-discount-button` → `discount-dialog` visible, `public-promo-card[data-code=PUBTEN]` visible,
  กล่องอยู่ใน viewport ทั้งหมด (`boundingBox` ภายใน `innerWidth`/`innerHeight`) และ `scrollWidth ≤ innerWidth`; (3) คลิก `public-promo-apply` ของ `PUBPROD` → `public-promo-error` = `PROMOTION_NOT_APPLICABLE`
  (≠ `PROMOTION_FAILED`) และ dialog ยังเปิด; (4) คลิกของ `PUBTEN` → dialog ปิด, `discount-row` มี `PUBTEN`, `cart-discount` > 0, `document.activeElement` = `add-discount-button`;
  (5) เปิดอีกครั้ง → ปุ่มของ `PUBTEN` "ใช้แล้ว" `disabled`; ESC → ปิด (กรณีไม่มีโค้ดสาธารณะตรวจใน unit AC-655 (2) — e2e ไม่รอ cache 90 วินาที)
- ☑ AC-658 (CORE-N35, กฎ 217) e2e/unit เดิมปรับแล้วผ่าน — builder ใช้ helper ใหม่ `e2e/support/discount.ts` (`openDiscountDialog(page)`, `applyDiscountCode(page, code)` คืนหลัง dialog ปิดหรือ error แสดง,
  `closeDiscountDialog(page)` = กด `discount-dialog-close`) แทนการคลิก `add-discount-button` ตรง และปิด dialog ก่อนกดส่วนอื่นของหน้า; รายการ (grep `add-discount-button|discount-input|discount-apply-button|public-promo-`
  บน develop `85cff42b` — builder grep ซ้ำบน base ของตัวเองและระบุรายชื่อใน PR): e2e `core-14g-action-stale-jwt`, `core-40-discount-action-race` (ลบค้างก่อน แล้วเปิด dialog ตรวจ `discount-apply-button` disabled),
  `core-4g-checkout-polish`, `core-4j-checkout-discount-address`, `core-n32-public-promo-list` (AC-646 — การ์ดอยู่ใน dialog), `flash-sale-storefront`, `pay-27-promptpay-amount-changed`, `pay-28-cart-edit-paid-guard`,
  `sfui-12b-checkout-forms`, `sfui-19-button-size`, `sfui-21-forms` (columnGap ของแถวช่อง+ปุ่ม — คงโครง DOM ของแถว), `sfui-21d-alert`, `sfui-23-followups` (`:261` `closest("form")` → `closest('[data-testid="discount-code-section"]')` ตามกฎ 217a2), `sfui-26f-checkout-field-errors`,
  `sfui-26g-discount-field-error` (D1 วัดช่อง/ปุ่มใน dialog ที่ 1280 และ 375), `thai-ui-checkout`, static `sfui-21-consistency.unit`; unit `src/core-28-promotion-error.test.ts`, `src/core-34-remove-promotion-error.test.ts`,
  `src/sfui-26g-discount-field-error.test.ts`, `src/core-n32-public-promo-list.test.ts` และของ CORE-N33 (`src/core-n33-*`, `e2e/core-n33-public-promo-flash-confirm.spec.ts`) — ห้ามลบ assertion ของกฎเดิม
  (busy/error/ข้อความ) ได้แค่เพิ่มขั้นเปิด/ปิด dialog; `support/sfui-baseline.json` ไม่เปลี่ยน
- ☑ AC-659 (CORE-N36, กฎ 218a–b) unit `src/core-n36-flash-confirm-in-dialog.test.tsx` (component จริง; `flashUnits { l1: 1 }`): เปิด dialog → กด `public-promo-apply` → ไม่มี `[role=alertdialog]` ใน document,
  `discount-dialog` ชื่อที่อ่านได้ = "ใช้โค้ดแทนราคาแฟลช?", `public-promo-confirm` มีข้อความกฎ 215c, ไม่มี `discount-input`/`public-promo-list`/`discount-dialog-close`, focus = `public-promo-confirm-cancel`;
  ESC → กลับหน้ารายการ (dialog ยังเปิด), ไม่เรียก `applyPromotions`, focus = `public-promo-apply` ของการ์ดเดิม; เข้าหน้ายืนยันอีกครั้งแล้ว `pointerDown` บน overlay → dialog ยังเปิดที่หน้ายืนยัน;
  `public-promo-confirm-apply` → `applyPromotions` 1 ครั้งด้วยชุดเดิม + code
- ☑ AC-660 (CORE-N36, กฎ 218c — แทน AC-649) e2e `e2e/core-n33-public-promo-flash-confirm.spec.ts` (ปรับไฟล์ของ CORE-N33): ตะกร้ามีสินค้าแฟลช → เปิด dialog → `public-promo-apply` → `public-promo-confirm` visible
  ภายใน `discount-dialog` และ `[role=alertdialog]` = 0; ยกเลิก → ไม่มี request `POST /store/carts/*` (route spy) และราคาแถวยังเป็นราคาแฟลช; คลิกนอกกล่องที่หน้ายืนยัน → ยังเปิด;
  ยืนยัน → dialog ปิด, `discount-row` มี `PUBTEN`, `flash-not-combinable` visible; ฟอร์ม `discount-input` ใส่โค้ดโดยไม่มีหน้ายืนยัน (กฎ 215d)
- ☑ AC-661 (CORE-N34, กฎ 219 — แทน AC-653 และส่วนตำแหน่งของ AC-652) e2e `e2e/core-n34-promo-link.spec.ts`: (1) ไม่ login เปิดลิงก์ → `pending-promo-notice` อยู่ใน `cart-container` และไม่อยู่ใน `cart-summary-column`;
  login + สินค้าที่ไม่ใช่แฟลช → `/th/cart` มี `pending-promo-notice` 1 element **ภายใน `cart-summary-column`** ก่อน `add-discount-button` ตามลำดับ DOM → `pending-promo-result` + `discount-row` มี `PUBTEN` (ส่วนอื่นของ AC-652 คงเดิม);
  (2) ตะกร้ามีสินค้าแฟลช + ลิงก์ `PUBTEN` → ไม่มี `PUBTEN` ใน `discount-row`; คลิก `pending-promo-apply` → `discount-dialog` เปิดที่ `public-promo-confirm` → ยกเลิก → `discount-dialog` ปิดทั้งกล่อง (ไม่กลับหน้ารายการ), notice ยังอยู่,
  `document.activeElement` = `pending-promo-apply`, ไม่มี request `POST /store/carts/*`; คลิกอีกครั้ง → ESC → ผลเดียวกัน (dialog ปิด, focus `pending-promo-apply`);
  คลิกอีกครั้ง → ยืนยัน → `discount-row` มี `PUBTEN`; reload → ไม่มี `pending-promo-notice` (cookie ถูกลบ); ตลอดขั้นนี้ `[role=alertdialog]` = 0
- ☑ AC-665 (CORE-N38, กฎ 220) integration ใหม่ `integration-tests/http/core-n38-inactive-code-keeps-flash.spec.ts` (แฟลชจริง: campaign active + `FlashSaleConfig` + rule exclusivity;
  ลูกค้า login เป็นเจ้าของ cart): (1) ตะกร้าแฟลชไม่มีโค้ด → `promotions` = [แฟลช]; (2) ใส่โค้ด `draft`, `inactive`, campaign หมดเวลา, campaign ยังไม่เริ่ม (ทีละตัว) → 200, โค้ดไม่อยู่ใน
  `cart.promotions` ของ response, หลังจากนั้น `promotions`/adjustment = [แฟลช] และ `item_total` เท่าก่อนใส่; (3) โค้ด active → `promotions` = [โค้ด] แฟลชหลุด (ADR-009 เดิม);
  (4) `GB-*` active → [`GB-*`] แฟลชหลุด; (5) cart มี `GB-*` + โค้ด active → 409 `PROMOTION_NOT_COMBINABLE`; (6) cart มี `GB-*` + โค้ด `draft` → 200 และ [`GB-*`] คงอยู่ —
  (2) และ (6) ล้มบน develop `6a49c782`; `promotion-exclusivity.spec.ts` (PROMO-1) และ `fs-31`/`fs-36`/`group-buy-promotion-lock`/`ops-47-exclusivity-orders` ผ่านเหมือนเดิม

### Non-functional (r76b)
- request ไม่เปลี่ยน: เปิด dialog ไม่ยิง request (ข้อมูลจาก prop เดิม); `applyPromotions` เท่าเดิมต่อการกด · ไม่มี dependency ใหม่ (ไม่ `shadcn add`) · ไม่มี log ใหม่
- กันกดซ้ำ: `busyRef` เดิมตัวเดียว (กฎ 217e) · a11y: focus trap/ESC/คืน focus ของ Radix; หน้ายืนยันไม่ซ้อนชั้น (กฎ 218)

### Test plan (r76b — spec 01)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| integration (`medusa-test-utils`) | ใหม่ `integration-tests/http/core-n38-inactive-code-keeps-flash.spec.ts` (CORE-N38) | AC-665 |
| unit Vitest | ใหม่ `src/core-n35-discount-dialog.test.tsx`, `src/core-n36-flash-confirm-in-dialog.test.tsx` + unit เดิมตาม AC-658 | AC-655, 656, 658, 659 |
| e2e prod build | ใหม่ `e2e/core-n35-discount-dialog.spec.ts`, ปรับ `e2e/core-n33-*`, `e2e/core-n34-*` + e2e เดิมตาม AC-658 | AC-657, 658, 660, 661 |

qa: CORE-N35 (ก่อน/หลัง `/cart` + checkout ที่ 390/1280 — ภาพก่อนจาก develop ณ commit ฐาน: รายการการ์ดในหน้า; หลัง: สรุปที่ไม่มีรายการ + dialog เปิด), CORE-N36 (หน้ายืนยันในกล่อง 390) —
evidence `docs/evidence/r76/<TASK>/` ≤ 5 รูป/task

### Tasks (r76b — spec 01)
| ID | Task | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|----|------|------|------|----|---------|------|
| CORE-N35 | ☑ #1115 (train #1118) dialog "โค้ดส่วนลด": ปุ่มเปิด + ช่องกรอก + การ์ดโค้ดสาธารณะย้ายเข้า dialog, ปิดเมื่อสำเร็จ, error ตอนปิด (กฎ 217) | `checkout/components/discount-code/index.tsx`, ใหม่ `src/core-n35-discount-dialog.test.tsx`, ใหม่ `e2e/core-n35-discount-dialog.spec.ts`, ใหม่ `e2e/support/discount.ts`, e2e/unit เดิมตาม AC-658 | ~110 + ~380 test | AC-655–658 | PR เอกสาร r76b, **CORE-N33** (ไฟล์ `discount-code` + conflict) | ✓ ก่อน/หลัง 390/1280 |
| CORE-N36 | ☑ #1120 (train #1123) ยืนยันแฟลชเป็นหน้าในกล่องเดียวกัน แทน `AlertDialog` ซ้อน (กฎ 218) | `discount-code/index.tsx`, ใหม่ `src/core-n36-flash-confirm-in-dialog.test.tsx`, `e2e/core-n33-public-promo-flash-confirm.spec.ts`, unit ของ CORE-N33 | ~60 + ~170 test | AC-659–660 | **CORE-N35** | ✓ 390 |
| CORE-N37 | ☑ #1122 hotfix e2e flaky (develop แดงหลัง #1118): AC-267 (D1) ที่ 375 วัดช่อง/ปุ่มขณะ padding ของ `discount-apply-button` ยัง transition หลังจบ loading (`transition-all` + `has-[>svg]:px-3`) — รอปุ่มพ้น `aria-busy` และ `getAnimations()` ของปุ่มจบก่อนวัด; กฎ D1 (tolerance 1px) คงเดิม ไม่แก้ layout | `e2e/sfui-26g-discount-field-error.spec.ts` | ~5 test | AC-267 (D1 — ไม่เปลี่ยนถ้อยคำ) | — | — |
| CORE-N38 | ☑ #1126 bug: โค้ดที่ใช้ไม่ได้ (`draft`/`inactive`/campaign ไม่อยู่ในช่วง) ทำให้แฟลชหลุด — นับเฉพาะโค้ดที่ active ใน context exclusivity และ hook `validate` (กฎ 220a–c) | `src/workflows/hooks/promotion-exclusivity.ts`, ใหม่ `integration-tests/http/core-n38-inactive-code-keeps-flash.spec.ts`, ADR-009 (ภาคผนวก 2026-12-26) | ~15 + ~210 test | AC-665 | — | — |
| CORE-N39 | ☑ #1128 (stack #1138) (ทาง ข — กฎ 221, AC-666–667 ในหัวข้อ "Follow-up หลัง r76") โค้ดที่ active แต่ไม่ผ่าน rule/currency/limit/งบ campaign ต้องไม่ทำให้แฟลชหลุด: dry run `computeActions` ใน hook ด้วย context `"true"` ถ้าไม่มี action ของโค้ด manual ตัวใดให้ใช้ `"false"` (กฎ 220d) — dry run ทุกครั้งที่มีโค้ด manual active (กฎ 221b) | `src/workflows/hooks/promotion-exclusivity.ts`, ใหม่ `integration-tests/http/core-n39-unusable-code-keeps-flash.spec.ts`, ADR-009 (ภาคผนวก CORE-N39) | ~30 + ~230 test | AC-666–667 | **CORE-N38** | — |

ลำดับ: CORE-N32 ☑ → CORE-N33 → CORE-N35 → CORE-N36 → **CORE-N34** (CORE-N34 Depends = CORE-N36; ทำตามกฎ 219 + AC-661) · ทั้งสายแตะ `discount-code/index.tsx` จึงต่อกันเป็น stack ห้ามขนาน ·
release: **CORE-N32–N36 ออก release เดียวกัน** (N32 ลำพังคือรายการเต็มหน้าที่ owner ไม่ต้องการ) · CORE-N31 (admin) ขนานกับสายนี้ได้ · ไม่มี migration · × feature: ไม่แตะ

### Open questions (r76b — spec 01)
ตัวอย่างหน้าจอตามคำตัดสิน (owner 2026-12-26 เลือก ก ทุกข้อ):
```
สรุปคำสั่งซื้อ (dialog ปิด)              dialog เปิด                         หน้ายืนยัน (ตะกร้ามีแฟลช)
 เพิ่มโค้ดส่วนลด  มี 3 โค้ดให้เลือก      ┌ โค้ดส่วนลด ──────────── [X] ┐      ┌ ใช้โค้ดแทนราคาแฟลช? ──────┐
 โค้ดส่วนลดที่ใช้:                       │ โค้ดส่วนลด [________] [ใช้โค้ด]│      │ [PUBTEN]                   │
  [SAVE10] (10%)            [ถังขยะ]     │ เลือกโค้ดของร้าน              │      │ สินค้าราคาแฟลชในตะกร้าจะ… │
 ยอดรวม ...                              │ [PUBTEN] ลด 10%      [ใช้โค้ด]│      │         [ยกเลิก] [ใช้โค้ด] │
                                         │ [FREESHIP] ส่งฟรี    [ใช้แล้ว]│      └────────────────────────────┘
                                         └───────────────────────────────┘
```
- ☑ **Q-CORE-N38** (owner 2026-12-26 ตอบ "ก แล้วค่อย ข") (CORE-N38) นิยาม "มี code" ของ context exclusivity: (ก) โค้ดที่ active ตาม `listActivePromotions` → กฎ 220 (CORE-N38);
  (ข) dry run `computeActions` ครอบโค้ด active ที่ไม่ผ่าน rule/limit/งบ → ตั้งเป็น CORE-N39 ทำภายหลัง · ภาคผนวก ADR-009 2026-12-26
- ☑ **Q-R76B-1** (owner 2026-12-26 ตอบ ก) (CORE-N35) ใส่โค้ดสำเร็จแล้วปิด dialog ทันที (ล้มแล้วค้างเปิดพร้อม error) → กฎ 217f · ทางเลือกที่ไม่เลือก: (ข) คงเปิด + "ใช้โค้ด X แล้ว"
- ☑ **Q-R76B-2** (owner 2026-12-26 ตอบ ก) (CORE-N36) ยืนยันแฟลชเป็นหน้าในกล่องเดิม ไม่ซ้อนสองชั้น (คลิกนอกไม่ปิด, ESC = กลับรายการ) → กฎ 218 · ไม่เลือก: (ข) `AlertDialog` ซ้อน
- ☑ **Q-R76B-3** (owner 2026-12-26 ตอบ ก) (CORE-N35) Dialog กลางจอแบบเดียวทุกขนาด (สูง ≤ 85% เลื่อนในกล่อง) → กฎ 217b, i · ไม่เลือก: (ข) `Sheet` ล่างจอบนมือถือ, (ค) shadcn Drawer (`vaul`)
- ☑ **Q-R76B-4** (owner 2026-12-26 ตอบ ก) (CORE-N35) คงคำ "เพิ่มโค้ดส่วนลด" + "มี N โค้ดให้เลือก" เมื่อมีโค้ดสาธารณะ; หัวข้อในกล่อง "เลือกโค้ดของร้าน" → กฎ 217c–d · ไม่เลือก: (ข) ไม่บอกจำนวน, (ค) "ใช้โค้ดส่วนลด"
- ☑ **Q-R76B-5** (owner 2026-12-26 ตอบ ก) (CORE-N34) notice ของโค้ดจากลิงก์เมื่อ login + มีสินค้า อยู่ในสรุปเหนือปุ่ม; ตะกร้ามีแฟลช → `pending-promo-apply` เปิด dialog ที่หน้ายืนยัน → กฎ 219 · ไม่เลือก: (ข) บนสุดของหน้า

## Follow-up หลัง r76 — spec 01 (r77 — ปิดแล้ว 2026-12-26)
ที่มา: notes ของ review/qa r76/r76b ตอนปิดรอบ 2026-12-26 (develop `36cf4536`) · CORE-N39 อยู่ในตาราง "Tasks (r76b — spec 01)"
Status: done (☑ CORE-N39..N44, N46..N48 #1128–#1158, CORE-N45 ✕ — ปิด r77 2026-12-26 ที่ develop `eaf7201d`; ผ่าน stack #1138 และ train #1146/#1145 → #1152, #1159) ·
กฎ 221–227 · AC-666–669, 680–686, 689–690, 718–724 (☑ ทั้งหมด) · AC-670–671 จองไว้ให้คลื่น A แต่ไม่ได้ใช้ (ไม่มี AC เลขนี้)

| ID | Task | ที่มา | Depends | สถานะ |
|----|------|------|---------|------|
| CORE-N40 | ตรวจ `GET /store/products?id=` ที่ยังคืนสินค้าที่ถอดออกจาก sales channel แล้ว (ขณะที่ `/store/products/<id>` = 404) — พฤติกรรมของ Medusa หรือ publishable key/ข้อมูล แล้วแก้หรือเขียน ADR | qa #1119 | — | ☑ #1138 (ยอมรับพฤติกรรม Medusa + runbook — หมายเหตุ CORE-N40, AC-669) |
| CORE-N41 | โค้ดสาธารณะที่มี rule region/country/sales channel/currency ยังแสดงในรายการต่อทุกคน (ใส่แล้ว Medusa ปฏิเสธ — ไม่มีส่วนลดผิด) → กรองหรือบอกเงื่อนไขบนการ์ด | review #1099 | — | ☑ #1141 (train #1146 → #1152) |
| CORE-N42 | test ว่า `expireSession` (`lib/data/session.ts`) เรียก `removePendingPromoCookie` จริง (`core-102` แค่ mock) (กฎ 226, AC-718) | review #1124 | — | ☑ #1156 (train #1159) |
| CORE-N43 | test gap backend r76: integration AC-641 กรณี `GB-*` ที่มีธง/มี link (ตอนนี้มีแค่ unit) + ยืนยัน `pagination.order` ของ route สาธารณะ + unit widget CORE-N31 ที่จับ source ด้วย regex (เปราะ) | review #1099, #1107 | — | ☑ #1131 (train #1146 → #1152) |
| CORE-N44 | hint `expired` ของ widget CORE-N31 ยังไม่ดู `campaign.starts_at` ที่ยังไม่ถึง (แสดงว่าโค้ดพร้อมทั้งที่ยังไม่เริ่ม) | review #1107 | — | ☑ #1130 (train #1146 → #1152) |
| CORE-N45 | e2e hygiene r76: `core-n32-*` รอ cache หมดแล้ว reload ≤ 150 วิ ทำ shard ช้า → ลดเวลารอ (เช่น ข้อมูลที่ไม่ผ่าน cache) | qa/review #1103 | — | ✕ ใน #1158 (train #1159) (ปิดโดยไม่แก้ — session หลักตัดสิน (ง) ยอมรับ 2026-12-26: เวลารอจริง ≤ ~65 วิ ตาม cache 60 วิ ของ ADR-017; ทางอื่นต้องเพิ่ม route revalidate + secret/env ใน `ci.yml` ไม่คุ้ม — หมายเหตุ CORE-N48, AC-719–721 เดิมที่จองไว้ย้ายให้ CORE-N48) |
| CORE-N48 | hygiene หลัง r77 — backend/admin/เอกสาร: สกุลเงินเทียบแบบ `===` ตาม Medusa + allow-list rule ที่ไม่ผูก context + guard `rules/batch` (review #1141), unit widget CORE-N31 `staleTime`/`useSingleFlight` (review #1131), runbook ซ่อนสินค้า เหตุผลผลค้นหา + ขั้นตรวจ (review #1138), `fillDatePicker` รองรับ `lng=th` (qa #1151), ปิด CORE-N45 (กฎ 227, AC-719–724) | review #1131, #1138, #1141; qa #1151 | — | ☑ #1158 (train #1159) |
| CORE-N46 | หลังกดยืนยันโค้ดแทนราคาแฟลชใน `discount-dialog` focus ตกที่ `body` (ปุ่มการ์ด disabled ตอนคืน focus) — ตรวจซ้ำหลัง CORE-N36 แล้วกำหนดปลายทาง focus (กฎ 225, AC-689–690) | review #1106 | — | ☑ #1139 (train #1145 → #1152) |
| CORE-N47 | nit ของ CORE-N38/N39: เช็กลิสต์ bump spec 07 ข้อ 21 ระบุว่า context exclusivity พึ่ง `listActivePromotions` + `now` ของ hook กับ `computeActions` แยกกัน (race ระดับ ms) | review #1126 | CORE-N39 | ☑ #1129 (stack #1138) (กฎ 222, AC-668) |

### CORE-N39 — กฎ/AC (follow-up หลัง r76; แถว task อยู่ในตาราง "Tasks (r76b — spec 01)")
221. (CORE-N39 — ทาง ข ของ Q-CORE-N38 = "ก แล้วค่อย ข"; ภาคผนวก ADR-009 CORE-N39; **แทนกฎ 220d**) โค้ด manual ที่ active แต่ Medusa ไม่ใส่ต้องไม่ทำให้แฟลชหลุด:
     (a) hook `setPromotionContext` ของ `updateCartPromotionsWorkflow` หาโค้ด `is_automatic=false` ที่ active ในชุด code ผลลัพธ์ตามกฎ 220a ก่อน; มีอย่างน้อยหนึ่งตัว →
         dry run `computeActions` (ผ่าน `exclusivityDryRun` ใน `workflows/hooks/promotion-exclusivity.ts`) ด้วยชุด code ผลลัพธ์เดียวกับที่ Medusa จะส่ง และ context
         เดียวกับ step `getActionsToComputeFromPromotionsStep` (cart + `exclusivity.code_applied = "true"`) → `"true"` เฉพาะเมื่อมี action `addItemAdjustment`/
         `addShippingMethodAdjustment` ของโค้ด manual active อย่างน้อยหนึ่งตัว ไม่งั้น `"false"` (ครอบ rule ไม่ผ่าน เช่นยอดไม่ถึงขั้นต่ำ, currency ไม่ตรง,
         `PROMOTION_LIMIT_EXCEEDED`, `CAMPAIGN_BUDGET_EXCEEDED`, ไม่มี target เช่นส่งฟรีแต่ยังไม่มี shipping method)
     (b) **dry run ทุกครั้งที่มีโค้ด manual active** ไม่ดูว่ามีแฟลช active หรือไม่ (session หลักตัดสิน 2026-12-26 — ADR-009 เรื่องที่ 2 ข้อ 2: PROMO-1 ห้ามผูกกับ
         module `flash_sale`) — ไม่มีโค้ด manual active (ไม่มีโค้ด หรือมีแต่ draft/inactive/campaign ไม่อยู่ในช่วง) → ไม่ dry run (`computeActions` เท่าเดิม)
     (c) hook `validate` (`GB-*` ห้ามซ้อน — กฎ 220b), ด่านสำรองตอน complete และ hook ของ `computeAdjustmentsForPreviewWorkflow` ไม่เปลี่ยน
         (`GB-*` + โค้ด active ที่ไม่ผ่าน rule ยัง 409 `PROMOTION_NOT_COMBINABLE` เหมือนเดิม)
     (d) storefront ไม่เปลี่ยน: โค้ดไม่อยู่ใน `cart.promotions` ของ response → `PROMOTION_NOT_APPLICABLE` ตามกฎข้อ 72 เดิม

- ☑ AC-666 (CORE-N39, กฎ 221a, c) integration ใหม่ `integration-tests/http/core-n39-unusable-code-keeps-flash.spec.ts` (แฟลชจริง: campaign active + `FlashSaleConfig` + rule exclusivity;
  ลูกค้า login เป็นเจ้าของ cart): (1) ตะกร้าแฟลช + โค้ด active ที่ (ก) ยอดไม่ถึงขั้นต่ำ (rule `item_total gte`), (ข) currency `usd` ≠ cart, (ค) `limit` = `used`, (ง) งบ campaign
  แบบ `usage` หมด, (จ) ส่งฟรีแต่ cart ยังไม่มี shipping method (ทีละตัว) → 200, โค้ดไม่อยู่ใน `cart.promotions` ของ response, หลังจากนั้น `promotions`/adjustment = [แฟลช]
  และ `item_total` เท่าก่อนใส่ — ทั้ง 5 กรณีล้มบน develop `3069c404`; (2) โค้ดที่ใช้ได้ → [โค้ด] แฟลชหลุด; (3) โค้ดใช้ได้ + โค้ดที่ไม่ผ่าน rule ในคำขอเดียว → [โค้ดที่ใช้ได้];
  (4) `GB-*` → [`GB-*`] และ `GB-*` + โค้ด active → 409 `PROMOTION_NOT_COMBINABLE`; `promotion-exclusivity.spec.ts`, `core-n38-*`, `fs-31`/`fs-36`/`group-buy-promotion-lock`/
  `ops-47-exclusivity-orders` ผ่านเหมือนเดิม
- ☑ AC-667 (CORE-N39, กฎ 221b — performance) ไฟล์เดียวกัน: spy `exclusivityDryRun.computeActions` — สร้างตะกร้าแฟลช (ไม่มีโค้ด) → 0 ครั้ง; ใส่โค้ด `inactive` → 0;
  ใส่โค้ดที่ไม่ผ่าน rule → 1; ใส่โค้ดที่ใช้ได้ → รวม 2 (หนึ่งครั้งต่อ call ที่มีโค้ด manual active)

### CORE-N47 — กฎ/AC (follow-up หลัง r76; nit review #1126)
222. (CORE-N47) เวลา `now` ของ context exclusivity: Medusa 2.23.1 `listActivePromotions_` และ `computeActions` (`ComputeActionOptions` มีแค่ `prevent_auto_promotions`,
     `skip_usage_limit_checks`) สร้าง `now = new Date()` เองทุก call — hook ส่ง `now` ร่วมกับ call จริงของ step ไม่ได้ จึง**ยอมรับ** ช่องว่างระดับ ms ระหว่าง
     `manualCodes` → dry run (กฎ 221) → `getActionsToComputeFromPromotionsStep`:
     (a) ผลกระทบเกิดเฉพาะโค้ดที่ `starts_at`/`ends_at` ของ campaign ตกในช่วงนั้นพอดี และเฉพาะ call นั้น: หมดเวลาหลัง dry run → แฟลชหลุดหนึ่ง call (เหมือนก่อน CORE-N39);
         เริ่มหลัง `manualCodes`/dry run → แฟลชซ้อนโค้ดใน call นั้น ซึ่งด่านสำรองตอน complete (ADR-009 เรื่องที่ 2 ข้อ 6) ปฏิเสธ `PROMOTION_NOT_COMBINABLE`;
         refresh ครั้งถัดไป (add-to-cart/แก้จำนวน/ใส่โค้ด) ได้ผลถูก
     (b) ไม่เพิ่ม lock/แคช/สำเนาตรรกะ active ของเราเอง (CLAUDE.md ข้อ 3) — เหตุผลอยู่ใน comment ของ `workflows/hooks/promotion-exclusivity.ts`
     (c) เช็กลิสต์ bump spec 07 ข้อ 21 ระบุว่า context exclusivity พึ่ง `listActivePromotions` + `computeActions` + การ merge context ของ step และให้ทบทวนกฎนี้เมื่อ API รับ `now`

- ☑ AC-668 (CORE-N47, กฎ 222) เอกสาร: spec 07 เช็กลิสต์ bump ข้อ 21 มีย่อหน้า CORE-N47 อ้าง `listActivePromotions`, `computeActions`, `now` และไฟล์ test `core-n38-*`/`core-n39-*`;
  comment ของ `discountedManualCodes` ใน `workflows/hooks/promotion-exclusivity.ts` อ้างกฎ 222 — ไม่เปลี่ยนพฤติกรรม (integration `core-n39-*`/`core-n38-*` ผ่านเหมือนเดิม)

### CORE-N40 — หมายเหตุ/AC (follow-up หลัง r76; qa #1119 — owner 2026-12-26: ยอมรับพฤติกรรม Medusa + เขียน runbook, ไม่ตั้งกฎใหม่ ไม่มี ADR)
- **ข้อเท็จจริง (Medusa 2.23.1)**: middleware `applySalesChannelCrossModuleFilter` ของ `GET /store/products` (`@medusajs/medusa` `dist/api/store/products/middlewares.js`)
  นับ sales channel ทั้งระบบ ถ้า ≤ 1 → **ลบ filter `sales_channel_id`** ออก (ไม่ join `sales_channels`) — สินค้าที่ถอดออกจาก channel เดียวของร้านจึงยังอยู่ในรายการ
  (รวม `?id=`) ขณะที่ `GET /store/products/:id` ใช้ `applyCrossModuleFilter` เสมอ → 404; มี channel ที่สองเมื่อไร รายการกรองตาม channel ตามปกติ
  (reproduce ใน integration ระหว่างตรวจ — ไม่ commit test; สาเหตุไม่ใช่ middleware/route/ข้อมูลของเรา)
- **ผล**: ร้านเรามี sales channel เดียว (seed) → การซ่อนสินค้าจากหน้าร้านให้ตั้ง **status `draft`** (`applyDefaultFilters` กรอง `status = published` ทั้งรายการและ detail)
  **ไม่ใช่**ถอดออกจาก sales channel — runbook `docs/ops/production.md` หัวข้อ "ซ่อนสินค้าจากหน้าร้าน (CORE-N40)"; เช็กลิสต์ bump spec 07 ข้อ 29a ตรวจพฤติกรรมนี้ทุก bump
- ☑ AC-669 (CORE-N40) เอกสาร: `docs/ops/production.md` มีหัวข้อ "ซ่อนสินค้าจากหน้าร้าน (CORE-N40)" ที่ระบุ status `draft` เป็นวิธีซ่อน, ห้ามใช้การถอดออกจาก sales channel,
  อ้าง `applySalesChannelCrossModuleFilter` และวิธีตรวจหลังซ่อน; spec 07 เช็กลิสต์ bump ข้อ 29a ตรวจ middleware นี้ตอน bump; unit `ops-runbook`/`backup-runbook`/`line-env-docs`/
  `prod-guards`/`ci-workflow` (อ่าน `production.md`) ผ่าน


### Business rules (follow-up หลัง r76 — spec 01)
225. (CORE-N46 — review #1106) ปลายทาง focus หลังยืนยันโค้ดแทนราคาแฟลชใน `discount-dialog` (กฎ 218c) **สำเร็จ** (กล่องปิดตามกฎ 217f) = `add-discount-button`
     (ปุ่ม `DialogTrigger` ที่เปิดกล่อง — ค่าเริ่มของ Radix Dialog เหมือนใส่สำเร็จจากฟอร์ม/การ์ดที่ไม่มีแฟลช และยืนยันจาก notice ของกฎ 219c) และคงอยู่หลัง cart refresh;
     ระหว่างส่ง focus อยู่ใน `discount-dialog` (ปุ่มยืนยันถูกถอดเมื่อกลับหน้ารายการ — FocusScope ย้ายไป container) ไม่ตกที่ `body`; ล้ม → ปุ่มการ์ดเดิม (กฎ 218c, review #1120) และ
     ยกเลิกจาก notice → `pending-promo-apply` (กฎ 219c) คงเดิม · ตรวจซ้ำบน develop `3069c404`: nit ของ review #1106 เกิดกับ `AlertDialog` ซ้อนของ CORE-N33 ซึ่ง CORE-N36 ถอดแล้ว (กฎ 218d) —
     ทาง in-dialog ได้ปลายทางนี้อยู่แล้วทั้ง `/cart` และ `/checkout` (คลิกและ Enter) → CORE-N46 ไม่แก้โค้ด เพิ่ม test กันถอยหลัง

### Acceptance criteria (follow-up หลัง r76 — spec 01)
- ☑ AC-689 (CORE-N46, กฎ 225) unit render ของจริง `src/core-n46-flash-confirm-focus.test.tsx`: แฟลช → การ์ด → `public-promo-confirm-apply` → action ค้าง (ปุ่มการ์ด disabled) แล้วสำเร็จ → `discount-dialog` ถูกถอด
  และ `document.activeElement` = `add-discount-button`; ตัวควบคุม: การ์ดไม่มีแฟลชใส่สำเร็จ → `add-discount-button` เช่นกัน (ผ่านบน develop — กันถอยหลัง ไม่มีขั้นล้มเพราะพฤติกรรมถูกอยู่แล้ว)
- ☑ AC-690 (CORE-N46, กฎ 225) e2e `e2e/core-n33-public-promo-flash-confirm.spec.ts` ขั้น 1280 ยืนยันแล้วกล่องปิด: `add-discount-button` focused ทันที และยัง focused หลัง subtotal เปลี่ยนเป็นราคาปกติ (cart refresh)

### CORE-N44 — hint "ยังไม่เริ่ม" ของ widget CORE-N31 (กฎ 224, AC-680)
224. (CORE-N44 — แก้กฎ 212c ส่วน hint สถานะ) `storefrontPublicHint` (`src/admin/lib/promotion-storefront-public.ts`) ใช้ช่วงเวลาเดียวกับ route สาธารณะ (กฎ 210b):
     หลังข้อห้าม (ปิดสวิตช์) ตรวจ hint สถานะตามลำดับ `inactive` (status ≠ `active`) → `not_started` (`campaign.starts_at` มีค่าและ > now) → `expired` (`campaign.ends_at` ≤ now);
     `not_started` บอกอย่างเดียว (`blocked: false` — เปิดสวิตช์ไว้ล่วงหน้าได้) ข้อความผ่าน i18n ของ admin (ADR-031) key `storefrontPublic.hint.not_started`:
     `en` "The campaign hasn't started yet. This code is shown once it starts." · `th` "ยังไม่ถึงเวลาเริ่มแคมเปญ จะแสดงเมื่อเริ่มแล้ว"; widget ไม่เปลี่ยน (แสดง hint ตามผล helper)
- ☑ AC-680 (CORE-N44, กฎ 224) unit `src/admin/lib/__tests__/promotion-storefront-public.unit.spec.ts`: `starts_at` หลัง now 1 วินาที → `{ hint: "not_started", blocked: false }`;
  `starts_at` = now หรือ null → `null`; status `draft` + ยังไม่เริ่ม → `inactive`; ยังไม่เริ่ม + `ends_at` ผ่านแล้ว → `not_started`; key i18n มีทั้ง en/th ตรงตัว (th มีอักษรไทย)

### CORE-N43 — test gap backend r76 (AC-681–683 — test ล้วน ไม่มีกฎใหม่ ไม่เปลี่ยนพฤติกรรม)
- ☑ AC-681 (CORE-N43, กฎ 209d/210) integration `integration-tests/http/core-n29-public-promotion-codes.spec.ts`: ต้นแบบ `GBT-*` (workflow สร้างแคมเปญ — link `group_buy_campaign`)
  และ `GB-*` ของกลุ่ม (workflow สร้างกลุ่ม — link `group_buy_group`) ที่แก้ผ่าน Promotion module ตรงเป็น code `LINKTPL`/`LINKGRP` + ธง + active (จำลองข้อมูลที่ไม่ผ่าน guard — กฎ 211c)
  + `GB-FLAGGED`/`gbt-flagged` มีธงไม่มี link + `PUB10` → `query.graph` ด้วย `PUBLIC_PROMOTION_FILTERS` ได้ทั้ง 5 ตัวพร้อม `group_buy_group.id`/`group_buy_campaign.id` ของตัวที่มี link
  (การตัดมาจากกฎ 209d ไม่ใช่ filter) และ `GET /store/promotion-codes` ได้ `["PUB10"]` เท่านั้น
- ☑ AC-682 (CORE-N43, กฎ 210a1) integration ไฟล์เดียวกัน: โค้ดมีธง `PUBLIC_PROMOTION_SCAN_LIMIT` ตัวสร้างก่อน + `ZNEWEST` สร้างทีหลัง (`ends_at` ใกล้สุด) → ผล 20 ตัวและตัวแรก = `ZNEWEST`
  (พิสูจน์ว่า `pagination.order: { created_at: "DESC" }` มีผลใน DB — เปลี่ยนเป็น `ASC` แล้ว test ล้ม ได้ `OLD000`)
- ☑ AC-683 (CORE-N43, กฎ 212/224) unit `src/admin/__tests__/promotion-storefront-public-widget.unit.spec.ts` แทน describe "widget (กฎ 212)" ที่จับ source ด้วย regex ใน
  `src/admin/lib/__tests__/promotion-storefront-public.unit.spec.ts` (ลบออก): render widget จริงด้วย `react-dom/server` (Switch/Copy/Container ของ `@medusajs/ui` จริง; ไม่เพิ่ม dependency —
  `jest.config.js` เพิ่ม transform `.tsx`) → `config` = `{ id: "promotion-storefront-public", zone: "promotion.details.side" }`; Switch `role="switch"` `aria-checked` ตามธง (boolean เท่านั้น);
  ข้อห้าม + ปิดอยู่ → `disabled` + hint en; ข้อห้ามแต่เปิดอยู่ → กดปิดได้; draft → hint `inactive`; ยังไม่เริ่ม → hint `not_started`; ลิงก์แชร์ URL เต็ม/path/ไม่แสดงระหว่างโหลด/code ผิดรูปแบบไม่แสดง
  + ปุ่ม Copy `aria-label`; ค่าที่ส่งให้ `useMutation` จริง: `mutationFn` → `sdk.admin.promotion.update(id, { metadata: { storefront_public } })`, `onSuccess` → invalidate
  `promotionsQueryKeys.detail(id)` + `lists()` แล้ว `toast.success`, `onError` → `toast.error` ข้อความ backend/`saveFailed` (การคลิกจริง + กันกดซ้ำยังตรวจใน e2e admin AC-644)

### CORE-N41: โค้ดที่ผูกกับ context ของตะกร้าไม่เป็นโค้ดสาธารณะ (กฎ 223, AC-684–686; Q-CORE-N41 = ข owner 2026-12-26, ADR-056 ภาคผนวก)
223. (CORE-N41: **ภาคผนวกของกฎ 209, 210a, 211b, 212c**) owner สั่งว่า "ไม่ให้โค้ดแบบนี้เป็นโค้ดสาธารณะ" ส่วนการพิมพ์โค้ดเองและลิงก์ `/promo/<code>` ใช้ได้เหมือนเดิม:
     (a) helper กฎ 209 เพิ่ม (e2) ต่อจาก (e) `customer_specific` เป็นเหตุผล `context_specific` เมื่อ rule ระดับ promotion มี `attribute` อยู่ใน `CONTEXT_RULE_ATTRIBUTES`
         = `region.id`, `shipping_address.country_code`, `sales_channel_id`, `currency_code` (ชื่อตาม `rule-attributes-map.js` ของ Medusa 2.23.1) (**แทนด้วย allow-list ของกฎ 227a** — CORE-N48);
     (b) หรือ `application_method.currency_code` มีค่าแต่ไม่ตรงกับ `currency_code` ของ region ใดในร้าน (~~ไม่สนตัวพิมพ์~~ เทียบตรงตัวตามกฎ 227b — CORE-N48) ใช้กับ**ทุกชนิด**ส่วนลด เพราะ `computeActions` เทียบ currency ทุกชนิดเมื่อมีค่า
         helper มีพารามิเตอร์ที่ 3 คือ `regionCurrencies: string[] | null` โดย `null` หมายถึงยังไม่รู้และข้ามข้อ (b);
     (c) route กฎ 210 รอบแรกเรียก helper ด้วย `null` แล้ว query affiliate กับ region (`entity: "region"`, field `currency_code`) **ขนานกัน** โดย query region เฉพาะเมื่อ code ที่เหลือมี `currency_code`
         เพดานจึงเป็น ≤ 3 query.graph ต่อ request (แก้ "≤ 2" ของกฎ 210a และ Non-functional r76) ส่วน guard กฎ 211 ใช้ค่าผล `application_method.currency_code` (body ก่อน ค่าเดิมรอง)
         และ query region เฉพาะเมื่อมีค่า (≤ 3 query เพิ่มต่อ request) แล้วตอบ 400 `NOT_ALLOWED` ข้อความ `STOREFRONT_PUBLIC_MESSAGES.context_specific`
         (ถ้อยคำแก้โดยกฎ 227a — CORE-N48) "โค้ดที่มีเงื่อนไขนอกเหนือจากสินค้า ยอดสั่งซื้อ หรือวิธีจัดส่ง (เช่น ภูมิภาค ประเทศ ที่อยู่ ช่องทางการขาย สกุลเงิน) แสดงต่อสาธารณะไม่ได้ / Codes with conditions other than products, order amount or shipping method (such as region, country, address, sales channel or currency) cannot be shown publicly";
     (d) widget กฎ 212c: ถ้า `data.rules` มี attribute ใน (a) จะได้ hint `context_specific` ที่ปิดการเปิดสวิตช์ (ลำดับต่อจาก `group_buy` และอยู่ก่อน `fixed_shipping`; fields เริ่มต้นของ
         `GET /admin/promotions/:id` มี `rules.attribute` อยู่แล้ว จึงไม่มี request เพิ่ม) ข้อความ i18n `storefrontPublic.hint.context_specific`
         (ถ้อยคำแก้โดยกฎ 227a — CORE-N48) `en` "Codes with conditions other than products, order amount or shipping method (such as region, country, address, sales channel or currency) cannot be shown in the code list." · `th` "โค้ดที่มีเงื่อนไขนอกเหนือจากสินค้า ยอดสั่งซื้อ หรือวิธีจัดส่ง (เช่น ภูมิภาค ประเทศ ที่อยู่ ช่องทางการขาย สกุลเงิน) แสดงในรายการโค้ดไม่ได้";
         ส่วนข้อ (b) ต้องรู้ region จึงตรวจที่ backend แล้วแสดงเป็น toast (แบบ `customer_specific`) — admin เก็บสำเนา `CONTEXT_RULE_ATTRIBUTES` ไว้ และ unit ตรวจว่าตรงกับของ backend
- ☑ AC-684 (CORE-N41, กฎ 223) unit:
  - `src/lib/__tests__/public-promotion.unit.spec.ts`: rule 4 attribute ได้ `context_specific`; fixed USD ในร้าน THB ได้ `context_specific`; `THB` ตัวใหญ่ได้ `null`; region ว่างได้ `context_specific`; `null` ข้ามการเทียบ; percentage USD ได้ `context_specific`; ลำดับ customer → context → affiliate
  - `storefront-public.unit.spec.ts`: rule region/sales channel และ fixed USD ได้ 400 (query promotion + affiliate + region); THB ได้ `next()`; currency ใน body มาก่อนค่าเดิม; ไม่มี currency จะไม่ query region; ข้อความครบทุกเหตุผล
  - `route.unit.spec.ts`: 7 แถว (rule 4 แบบ + fixed THB/USD) ได้ผล `["FIXTHB", "PUB"]` และ query 3 entity; ไม่มี currency จะไม่ query region
  - widget: lib unit (hint + สำเนา attribute + i18n) และ render จริง (rule `region.id` ทำให้สวิตช์ disabled และขึ้น hint)
- ☑ AC-685 (CORE-N41, กฎ 223a–c) integration `core-n29-public-promotion-codes.spec.ts` (beforeEach สร้าง region TH/THB แบบ seed): สร้าง `PUB10`, `REGPUB`/`CTRYPUB`/`SCPUB`/`CURPUB` (rule ละแบบ), `FIXTHB`, `FIXUSD`
  แล้ว `GET /store/promotion-codes` ได้ `["FIXTHB", "PUB10"]`
- ☑ AC-686 (CORE-N41, กฎ 223c) integration `core-n30-storefront-public-guard.spec.ts` (11): เปิดธงของ promotion ที่มี rule `region.id` และ fixed USD (ร้าน THB) ได้ 400 `context_specific` โดยธงไม่ถูกตั้ง;
  fixed THB ได้ 200 และธงเป็น `true`; `POST /admin/promotions` พร้อมธง + rule `sales_channel_id` ได้ 400 `context_specific`

### CORE-N42 — กฎ/AC (follow-up หลัง r76; review #1124)
226. (CORE-N42 — review #1124) กฎ 216e "JWT หมด → ล้างโค้ดที่รอใช้" ต้องมี unit ที่ใช้ `expireSession` + `@lib/data/cookies` **ของจริง**
     (mock แค่ `next/headers`/`next/cache`/SDK) แล้วตรวจว่า response ตั้ง `PENDING_PROMO_COOKIE` ด้วย `maxAge ≤ 0`, `path: "/"` (อ่านกลับได้ `undefined`) — test ที่ mock
     `removePendingPromoCookie` (เช่น `core-102`) ไม่นับเป็นหลักฐานของกฎนี้

- ☑ AC-718 (CORE-N42, กฎ 226) unit ใหม่ `apps/storefront/src/core-n42-expire-session-promo.test.ts`: cookie request มี `_medusa_jwt` + `_pending_promo` → `expireSession()` → `_pending_promo` ถูกตั้ง
  `maxAge ≤ 0` + `path "/"`, `getPendingPromoCookie()` = `undefined` และ JWT ถูกลบ; ผ่านบน develop (พฤติกรรมถูกอยู่แล้ว) และ**ล้มเมื่อลบบรรทัด `removePendingPromoCookie()` ออกจาก `expireSession`** (ตรวจแล้ว)

### CORE-N48 — hygiene หลัง r77: backend/admin/เอกสาร (กฎ 227, AC-719–724)
227. (CORE-N48 — nit ของ review #1131, #1138, #1141 และ qa #1151; **แก้กฎ 223a–b และแทนกฎ 211c**)
     (a) **allow-list แทนรายชื่อ 4 attribute** (แทนกฎ 223a): rule ระดับ promotion ที่ไม่ผูก context = ของในตะกร้าที่ผู้ซื้อทำให้ผ่านเองได้ —
         prefix `items.`, `shipping_methods.` และยอด `item_total`, `item_subtotal`, `original_item_total`, `original_item_subtotal`, `shipping_subtotal`, `subtotal`, `total`
         (field ของ `cartFieldsForRefreshSteps` ใน `@medusajs/core-flows` 2.23.1 ที่ส่งเป็น context ของ `computeActions`) ผ่าน helper `isContextRuleAttribute`
         (`src/lib/public-promotion.ts`); attribute อื่นทั้งหมด (`region.id`, `region_id`, `shipping_address.*`, `sales_channel_id`, `currency_code`, `email`, `locale`, `metadata.*`,
         ชื่อที่ไม่รู้จัก, ไม่มีค่า) = `context_specific` · `customer.*`/`customer_id` ยังตรวจก่อนเป็น `customer_specific` (กฎ 209e) · **เหตุผลที่เลือก allow-list**: route ของ Medusa
         รับ `attribute` อิสระ (`AdminCreatePromotionRule.attribute` = `z.string()`; `validateRuleAttribute` ใช้แค่ route ตัวเลือกของ dashboard) — ปฏิเสธเมื่อไม่รู้ปลอดภัยกว่า
         (ผลเสียสุดคือโค้ดไม่ขึ้นรายการ แต่ยังพิมพ์เอง/ลิงก์ `/promo/<code>` ได้ตามกฎ 223) ไม่ต้องไล่รายชื่อทุก bump · widget กฎ 223d ใช้สำเนา allow-list
         (`CART_CONTENT_RULE_PREFIXES`/`CART_CONTENT_RULE_ATTRIBUTES` ใน `src/admin/lib/promotion-storefront-public.ts`) แล้ว hint `context_specific` ทุก rule นอก allow-list ที่ไม่ใช่ `customer.*`/`customer_id`
         **ถ้อยคำอธิบายตัว allow-list** (review #1158 — session หลักตัดสิน): `STOREFRONT_PUBLIC_MESSAGES.context_specific` = "โค้ดที่มีเงื่อนไขนอกเหนือจากสินค้า ยอดสั่งซื้อ หรือวิธีจัดส่ง (เช่น ภูมิภาค ประเทศ ที่อยู่ ช่องทางการขาย สกุลเงิน) แสดงต่อสาธารณะไม่ได้ / Codes with conditions other than products, order amount or shipping method (such as region, country, address, sales channel or currency) cannot be shown publicly"
         และ i18n `storefrontPublic.hint.context_specific` `th` "โค้ดที่มีเงื่อนไขนอกเหนือจากสินค้า ยอดสั่งซื้อ หรือวิธีจัดส่ง (เช่น ภูมิภาค ประเทศ ที่อยู่ ช่องทางการขาย สกุลเงิน) แสดงในรายการโค้ดไม่ได้" · `en` "Codes with conditions other than products, order amount or shipping method (such as region, country, address, sales channel or currency) cannot be shown in the code list."
         · `customer_id` (ไม่มีจุด) นับเป็น `customer_specific` แบบ `customer.*` (helper `isCustomerRuleAttribute` — nit review #1158)
     (b) **สกุลเงินเทียบตรงตัว** (แก้กฎ 223b "ไม่สนตัวพิมพ์"): Medusa 2.23.1 `isCurrencyCodeValid` (`promotion-module.js`) เทียบ `applicationContext.currency_code ===
         applicationMethod.currency_code` — promotion ไม่ normalize ตัวพิมพ์ ส่วน region/cart เก็บตัวเล็ก (`normalizeCurrencyCode`) → helper เทียบ
         `regionCurrencies.includes(currency)` แบบเดียวกัน: `"THB"` ในร้าน `thb` = `context_specific` (ใส่แล้ว Medusa ไม่ให้ส่วนลด จึงไม่แสดง)
     (c) **guard `rules/batch`** (แทนกฎ 211c): `guardStorefrontPublicRulesBatch` บน `POST /admin/promotions/:id/rules/batch` (route ของ Medusa — middleware ต่อจาก
         `validateAndTransformBody` ของ core): ทำงานเมื่อ body มี `create` หรือ `update` และ promotion เดิมมี `metadata.storefront_public === true`;
         rules ค่าผลหลัง batch = rule เดิม − `delete` (ตาม id), `update` ทับ `attribute` ตาม id, + `create` → มี `customer.*`/`customer_id` = 400 `NOT_ALLOWED` ข้อความ `customer_specific`,
         มี attribute นอก allow-list = 400 ข้อความ `context_specific` (ลำดับกฎ 209 e → e2) และ rule ไม่ถูกเขียน · batch ที่มีแค่ `delete` และโค้ดที่ไม่ได้เปิดธง → `next()` ·
         query.graph เพิ่ม 0 ครั้ง (`promotionLinks` อ่านร่วมกับ guard GB — fields เพิ่ม `rules.id`) · `target-rules`/`buy-rules` ไม่ตรวจ (ไม่ผูก context — route สาธารณะไม่อ่าน)
     (d) unit widget CORE-N31 (แทน regex test ที่ CORE-N43 ลบ): query `["storefront-url"]` มี `staleTime: Infinity` และ `queryFn` เรียก `GET /admin/storefront-url`;
         widget เรียก `useSingleFlight` — `locked` ทำให้ Switch disabled และ `onCheckedChange` สองครั้งใน tick เดียวยิง update ครั้งเดียว
     (e) runbook `docs/ops/production.md` หัวข้อ "ซ่อนสินค้าจากหน้าร้าน (CORE-N40)": แยกเหตุผลของ**รายการ** (`applySalesChannelCrossModuleFilter`) กับ**ค้นหา**
         (`POST /store/search` กรอง `status` + `sales_channel_ids` ถูกแล้ว แต่ index ไม่ sync เมื่อถอด channel เพราะ `linkProductsToSalesChannelWorkflow` ไม่ส่ง event —
         TODO ใน `apps/backend/src/search/product.ts`; เปลี่ยน status ส่ง `product.updated` จึงอัปเดตทันที) + ขั้นตรวจว่าสินค้าหายจากผลค้นหาหลังตั้ง draft (body `queries` แบบ storefront)
     (f) e2e helper `fillDatePicker`/`expectDatePicker` (`e2e/support/admin.ts`) รับพารามิเตอร์ `lng` (ค่าเริ่ม `en` — ผู้เรียกเดิมไม่เปลี่ยน) และ `datePickerSegments(value, lng)` (pure):
         `en` = เดือน/วัน/ปี ชั่วโมง 12 ชม./นาที/AM-PM (พิมพ์ต่อกันตามเดิม) · `th` = วัน/เดือน/ปี พ.ศ. (ปฏิทิน buddhist ของ locale `th` ที่ dashboard ส่งให้ react-aria)/ชั่วโมง 24 ชม./นาที —
         คลิกแล้วพิมพ์ทีละ segment (ปี พ.ศ. รับได้ 5 หลักจึงไม่เลื่อนช่องเองหลัง 4 หลัก) แล้วตรวจค่าที่แสดง
- **หมายเหตุ CORE-N45** (ปิดโดยไม่แก้ — session หลักตัดสิน (ง) ยอมรับ 2026-12-26): `core-n32-*` รอ cache หมดแล้ว reload — เวลารอจริง ≤ ~65 วิ ตาม cache 60 วิ ของ ADR-017
  (ไม่ใช่ 150 วิ ซึ่งเป็นเพดาน timeout); ทางที่ลดเวลาได้ต้องเพิ่ม route revalidate ของ storefront + secret/env ใน `ci.yml` ซึ่งไม่คุ้มกับเวลาที่ได้คืน → ไม่มีกฎ/AC (AC-719–721 ที่เคยจองให้ใช้กับ CORE-N48)
- **release note**: โค้ดที่เปิดธงอยู่แล้วและมี rule นอก allow-list (เช่น `region_id`, `shipping_address.province`) หรือสกุลเงินตัวพิมพ์ใหญ่ จะหายจากรายการโค้ดสาธารณะ
  และแก้ผ่าน `POST /admin/promotions/:id` ไม่ได้ (400) จนกว่าจะปิดธง (แบบเดียวกับ CORE-N41); ใน admin สวิตช์ของโค้ดที่มี rule นอก allow-list ขึ้น hint `context_specific` ด้วย

- ☑ AC-719 (CORE-N48, กฎ 227a–b) unit `src/lib/__tests__/public-promotion.unit.spec.ts`: allow-list ตรงตามกฎ; rule `region.id`, `region_id`, `region.currency_code`, `shipping_address.country_code`,
  `shipping_address.province`, `shipping_address.postal_code`, `sales_channel_id`, `currency_code`, `email`, `locale`, `metadata.source`, ชื่อที่ไม่รู้จัก, `""` และ `null` → `context_specific`;
  `items.product.id`, `items.product.categories.id`, `items.variant_id`, `shipping_methods.shipping_option.shipping_option_type_id`, `item_total`, `subtotal` → `null`;
  fixed `"THB"` ในร้าน `["thb"]` → `context_specific` (เดิม `null`) และ `"thb"` → `null`; `customer_id` → `customer_specific` · admin lib unit: ข้อความ hint en/th ตรงตัวตามกฎ 227a, hint `context_specific` ของ `region_id`/`shipping_address.province`/`email`,
  สำเนา allow-list ตรงกับ backend และ hint ตรงกับ `isContextRuleAttribute` (ยกเว้น `customer.*`/`customer_id`) — ล้มบน develop `b1125fb3`
- ☑ AC-720 (CORE-N48, กฎ 227c) unit `storefront-public.unit.spec.ts` (`guardStorefrontPublicRulesBatch`): เปิดธง + create `region.id`/`shipping_address.province` → 400 `context_specific`,
  create `customer.groups.id`/`customer_id` → 400 `customer_specific`, update rule เป็น `email` → 400 (query แค่ promotion); ข้อความ `context_specific` ตรงตัวตามกฎ 227a; create `items.*` → `next()`; delete ล้วน → `next()` ไม่ query;
  update rule context เป็น `item_total` / create พร้อม delete rule context → `next()`; ไม่เปิดธง → `next()`; ลงทะเบียนบน `POST /admin/promotions/:id/rules/batch` ·
  integration `core-n30-storefront-public-guard.spec.ts` (12): โค้ดเปิดธง `rules/batch` create `shipping_address.province`/`region_id` → 400 `context_specific`, `customer.groups.id` → 400
  `customer_specific` และ rules ยังว่าง; `item_total` → 200 และ rules = `["item_total"]`; โค้ดไม่เปิดธง + `region.id` → 200 (ไม่ลงทะเบียน guard → (12) ล้ม 200 ≠ 400)
- ☑ AC-721 (CORE-N48, กฎ 227d) unit `src/admin/__tests__/promotion-storefront-public-widget.unit.spec.ts`: useQuery 1 ตัว key `["storefront-url"]` `staleTime` `Infinity` และ `queryFn` →
  `sdk.client.fetch("/admin/storefront-url")`; useSingleFlight ถูกเรียก + `locked` → Switch `disabled`; `onCheckedChange(true)` สองครั้งใน tick เดียว → `update` 1 ครั้ง, จบแล้วกดใหม่ได้ ·
  เปลี่ยน `staleTime` เป็น 0 / ถอด `runOnce` / ถอด `locked` จาก `disabled` แล้ว test ล้มทั้ง 3
- ☑ AC-722 (CORE-N48, กฎ 227e) unit `src/__tests__/ops-runbook.unit.spec.ts` describe "CORE-N48": หัวข้อ "ซ่อนสินค้าจากหน้าร้าน (CORE-N40)" อ้าง `linkProductsToSalesChannelWorkflow` และ
  `src/search/product.ts`, ไม่มีถ้อยคำเดิม "ยังโผล่ในรายการ/ค้นหา", มีขั้น `POST …/store/search` body `"entity":"product"`; TODO ที่อ้างยังอยู่ใน `src/search/product.ts`;
  unit `backup-runbook`/`line-env-docs`/`prod-guards`/`ci-workflow` ผ่าน
- ☑ AC-723 (CORE-N48, กฎ 227f) e2e unit `e2e/core-n48-date-picker-segments.unit.spec.ts`: `datePickerSegments` en/th (รวมเที่ยงคืน/เที่ยง, พ.ศ. +543) และลำดับ segment ตรงกับ Intl ของ `th`
  (buddhist, h23) / `en-US`; e2e `e2e/group-buy-admin-form.spec.ts` describe "CORE-N48: fillDatePicker lng=th" (`ADMIN_UI_OPTIONS_TH`): กรอก starts_at 09:05/ends_at 23:30 (วันสัมพัทธ์)
  → segment ของ ends_at = วัน/เดือน/ปี พ.ศ./23/30 และ POST มี UTC ของเวลาไทยที่กรอก (ใช้ helper แบบ en ในโหมดไทยแล้วล้ม: คาด "AM" ได้ "05"); spec ที่ใช้ helper ทั้ง 8 ไฟล์ผ่าน
- ☑ AC-724 (CORE-N48, หมายเหตุ CORE-N45) เอกสาร: แถว CORE-N45 เป็น ✕ พร้อมเหตุผล (ง) และหมายเหตุใต้กฎ 227; ROADMAP แถว CORE-N45/CORE-N48 ตรงกัน
