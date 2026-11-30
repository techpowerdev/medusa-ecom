# QA OPS-47 — Medusa 2.22.7 → 2.23.1 + React 19 / Tailwind 4 / Express 5 (PR #688, commit 607c89dd) — spec 07 AC-73

สภาพแวดล้อม: `NODE_ENV=production pnpm --filter backend build` → `medusa start` (.medusa/server, shared mode + `REDIS_URL` → Redis event bus/workflow/cache/locking/session),
storefront `next build`/`start`, Stripe **test mode**, `stripe listen --events <ชุดเดียวกับ CI>` → `/hooks/payment/stripe_stripe`, DB/Redis db ของ qa แยก
compose prod: `docker-compose.prod.yml` project `ops47qa` (server + worker + migrate + Postgres/Redis ของ project) บนเครื่องนี้
เทียบกับ develop ก่อน bump: `8c8441fe` (2.22.7) บน stack แบบเดียวกัน (DB ใหม่, ข้อมูลชุดเดียวกัน)
Playwright report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` ของ PR #688 (14 วัน)
e2e ทั้งชุดในเครื่อง (1 worker): 670 test — ผ่าน 667, ล้ม 1 (เป็นกับ develop ด้วย — ดูข้อสังเกต), skip 2

หมายเหตุ: qa ทดสอบที่ 607c89dd — commit หลังจากนั้น 3e97761f (แก้ตาม review: `@types/react` 19.0.5, matcher guard กับ `pathToRegexp` จริง, spec 06 AC-40(b)) และ d71f4013 (แก้ D1 + e2e "OPS-47 D1" ที่ล้มก่อนแก้, `evoucher-admin-*` 56/56) ครอบด้วย test และ CI ชุดเต็มของ PR

| Flow (AC-63 a–i + AC-73) | ผล | หลักฐาน |
|------|----|---------|
| 0. login admin/ลูกค้าบน compose prod (session store node-redis + connect-redis 11) | ผ่าน | admin login ผ่าน UI `/app/login` → `POST /auth/session` 200 + `connect.sid` → `/admin/users/me` 200, แท็บใหม่ `/app/customers` ยัง login อยู่, console error 0; มี key `sess:*` ใน Redis ของ project; **restart container server แล้ว cookie เดิมยังได้ 200** (session อยู่ใน Redis); logout → 401; ลูกค้า: register 200 → login 200 (รหัสผิด 401) → `/auth/session` 200 → `/store/customers/me` ด้วย cookie อย่างเดียว 200 → logout → 401 (ภาพ `01-compose-admin-login.png` ถูกแทนด้วยภาพ recheck เพราะงบ 5 รูป) |
| 1. ลูกค้าสมัคร/login/logout + JWT ค้าง CORE-14g (f) | ผ่าน | core-14g, core-4f, core-4h, core-73, core-14-buy-login, core-30, core-90, thai-ui-account ผ่านครบ |
| 2. สมัคร affiliate (`/auth/affiliate/emailpass/register` → `POST /affiliate/register`) + portal login (g) | ผ่าน | affiliate-portal, affiliate-portal-pages/polish, affiliate-tracking, affiliate-last-click ผ่านครบ |
| 3. บัตร 4242 → order (a); พร้อมเพย์ QR → webhook → order (b) | ผ่าน | payments, payments-order-pay, payments-promptpay-*, pay-14/15/17/26/27 ผ่านครบ |
| 4. flash: แถวแยก PDP/cart/checkout/order, limit, หมดเวลา `PROMOTION_ENDED`, คืนเงินอัตโนมัติ (c)(d) | ผ่าน | fs-33, fs-34, fs-21, fs-22, fs-24, fs-28, fs-35, fs-38, flash-sale-* ผ่านครบ |
| 5. ซื้อกลุ่ม สร้าง → join → จ่าย → order (e) | ผ่าน | group-buy-join, group-buy-account-orders, group-buy-group-page, group-buy-not-started ผ่านครบ |
| 6. e-voucher ซื้อ → code ในบัญชี → admin ส่งซ้ำ (f) | ผ่าน | evoucher-storefront, ev-7c/7d/7e, evoucher-admin-resend/retry-allocation/backordered ผ่านครบ |
| 7. admin คืนเงินบัตร บางส่วน/เต็มจำนวน (c) | ผ่าน | payments-refund, pay-9, pay-10 (widget refund-blocked), pay-11 ผ่านครบ |
| 8. หน้า admin custom + widget ทั้ง `lng=en`/`th` (h) | ผ่าน | admin-i18n-{common,affiliate,group-buy,evoucher}, group-buy-admin-*, affiliate-admin-*, evoucher-admin-*, flash-sale-admin-* ผ่านครบ; qa เปิด 10 หน้า × 2 ภาษา (campaign + flash widget, group-buying + detail, affiliate programs/affiliates, evouchers, pool, variant + pool widget, orders, promotions): th มีอักษรไทยทุกหน้า |
| 9. เทียบก่อน/หลัง (Tailwind 4) ≥ 2 หน้า ไม่มีส่วนหาย/ซ้อน (AC-73) | ผ่าน (D1 แก้แล้ว) | flash widget, group buy detail, affiliate, pool, variant pool widget มี layout เท่ากับ develop — `02-before-after-flash-widget.png`, `04-before-after-group-buying-th.png`; ส่วน pool ปุ่มเลือกไฟล์เปลี่ยน (D1, ภาพก่อนแก้) — `03-before-after-evoucher-pool-th.png` |
| 10. ช่องตัวเลขใส่ค่าผิด → ข้อความ error ไม่ว่าง (`withFieldMessage`, i18next 27) | ผ่าน | flash: Total cap `1.5`/`-3`/`0`, Per-customer `2.5` → "Must be a whole number greater than 0" / "ต้องเป็นจำนวนเต็มมากกว่า 0"; pool: Face value `-5` → "Must be a number of 0 or more" / "ต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป", Low-stock `1.5`/`-1` → "Must be a whole number of 0 or more" / "ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป" (ข้อความเดียวกับ develop); admin-form-pilot AC-16 (`e`, `1e`) ผ่าน (ภาพ `05-flash-number-error-th.png` ถูกแทนด้วยภาพ recheck เพราะงบ 5 รูป) |
| 11. console ของ admin ไม่มี error CSP/headers (i) | ผ่าน | 20 หน้า (10 × en/th): console error 0, `securitypolicyviolation` 0, HTTP ≥ 400 0; header `content-security-policy: frame-ancestors 'self'`, `x-frame-options: SAMEORIGIN`, `x-content-type-options: nosniff` |
| 12. storefront ไม่ได้ 400 จาก `fields` (26h) | ผ่าน | backend http log ทั้งรอบ 52,566 request ในนั้น 4,458 มี `fields=` — มี 400 รายการเดียว คือ request ที่ qa ยิงเองผิด route (`/admin/products/variants?…fields=product_id`) ไม่ใช่ storefront; 400 อื่น 29 รายการเป็นเคสที่ test ตั้งใจ (เกิน limit, complete ล้ม, ข้อมูลผิด) |
| 13. เนื้อหาหลายภาษา CORE-7 | ผ่าน | `/store/locales` = th-TH, en-US; `POST /admin/translations/batch` 200; `x-medusa-locale: en-US` (และ `?locale=en-US`) ได้ชื่ออังกฤษ, th-TH/ค่าเริ่มต้นได้ชื่อไทย; PDP storefront แสดงชื่อไทย (ลบคำแปลทดสอบออกแล้ว) |
| 14. log บูต server + worker | ผ่าน | host (shared): มีแค่ 3 บรรทัด `[medusa-config]` เดิม; compose server/worker/migrate ไม่มีบรรทัด warn/error; lint ตอน build มี 4 warnings เท่ากับ develop; seed error "Search index … no active version" 14 บรรทัดเท่ากับ develop |
| 15. `/store/carts/:id/taxes` หลังจ่ายเงิน → 409 (spec 06 กฎ 30a, AC-69) | ผ่าน | บัตร 4242, block placeOrder ให้ webhook เป็นทางเดียวที่ complete: ก่อนจ่ายได้ 200 → หลัง PI succeeded ยิง 2 ครั้งได้ 409 `PAYMENT_ALREADY_COMPLETED` ทั้งคู่ session/PI เดิมยังอยู่ → webhook ได้ order 1 รายการ captured; cart ที่ complete แล้วได้ 409 เช่นกัน; ลูกค้าอื่นได้ 404, ไม่มี token ได้ 401; **develop 8c8441fe ได้ 200** (ยังไม่มี guard) |

## Negative / edge case
| เคส | ผล |
|-----|----|
| webhook replay: ส่ง `payment_intent.succeeded` ของ order ที่ captured แล้วซ้ำ 2 ครั้ง (ลายเซ็นใหม่ถูกต้อง) | ผ่าน — 200/200, cart นี้ยังมี order 1 รายการ, capture 1 รายการ |
| webhook ลายเซ็นผิด | ตอบ 200 แล้วปฏิเสธใน `constructWebhookEvent` (`No signatures found…`) ไม่ประมวลผล — เหมือน develop (OPS-44) |
| `/taxes` ยิงซ้ำ 2 ครั้งหลังจ่ายเงิน | ผ่าน — 409 ทั้งสองครั้ง session ไม่ถูก refresh |
| แคมเปญ flash หมดเวลา / เกิน limit / sold out | ผ่าน — fs-28 (`PROMOTION_ENDED`), fs-21, fs-24, fs-38 |
| กดซ้ำ / save ซ้ำ | ผ่าน — admin-create-double-submit, flash-sale-admin-save, affiliate-portal AF-22, core-27 |
| ช่องตัวเลขเป็น `0`, ติดลบ, ทศนิยม, `e` | ผ่าน — error ใต้ช่อง ไม่มี POST (ข้อ 10) |
| session หลัง restart server (compose) | ผ่าน — cookie เดิมใช้ได้ (ข้อ 0) |

## Defect
- **D1 (เล็ก, UI admin — Tailwind 4) — แก้แล้วใน d71f4013**: หน้า pool e-voucher ส่วน "Import codes" (`src/admin/components/evoucher/import-codes.tsx`) ปุ่ม "Choose File" ของ `<input type="file">` ไม่มีกรอบ/พื้นหลัง (preflight ของ Tailwind 4 reset `::file-selector-button`); เลือกไฟล์/นำเข้ายังทำงาน — `03-before-after-evoucher-pool-th.png` (ภาพก่อนแก้). แก้ด้วย variant `file:` ให้ computed style เท่ากับ develop (dashboard/ui ไม่มี component อัปโหลดไฟล์) + e2e "OPS-47 D1" ใน `evoucher-admin-pool-page.spec.ts` ที่ล้มก่อนแก้

## ข้อสังเกต (ไม่ใช่ defect ใหม่)
- `core-50-nav-narrow.spec.ts:171` (AC-145, 1280×800) ล้ม: ความกว้าง `nav-menu-button` ต่างจาก baseline 1.27px (ยอมได้ ≤ 1) ล้มตรงกันทุกครั้งทั้ง PR (3/3) และ develop 8c8441fe (2/2) บนเครื่องนี้ → น่าจะมาจาก font rendering ของ macOS ต่างจาก baseline ที่วัดบน Linux CI ให้ใช้ CI ของ PR ตัดสิน
- skip 2: `af-28-profile-link` (ข้ามเมื่อตั้ง `NEXT_PUBLIC_BASE_URL` — ในเครื่องต้องตั้งเพื่อใช้ port 8661 ส่วน CI ไม่ตั้ง) และ `pay-19` (ไม่มี secret อีเมลคืนเงินพร้อมเพย์ในเครื่อง → รอ CI)
- log `Encountered an error when trying to recreate a payment session … Invalid string` 6 ครั้ง ช่วง fs-22/24/28/38, pay-9 (คืนเงินหลังจ่าย) — develop 8c8441fe ก็มี (3 ครั้งจาก fs-22 + fs-28) เป็นพฤติกรรมเดิม
- `Stripe: You are using an outdated API version (2024-04-10)` (node warning ของ Stripe SDK 23.2.0 ซึ่งเป็นเวอร์ชันเดียวกันทั้งสองฝั่ง) — develop ก็มี
- `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` / `authorize payment session` error ใน log มาจาก event ของบัญชี Stripe test ที่ใช้ร่วมกับ stack อื่น (`stripe listen` ได้ event ทั้งบัญชี) เหมือน OPS-44

ไม่ได้ทดสอบ: storefront ใน compose (profile `storefront` — storefront ใช้ JWT ไม่ใช้ session store; ทดสอบ storefront บน `next build`/`start` แทน); คืนเงินพร้อมเพย์จริง (pay-19 รอ CI)

## Recheck ed691eef — flash/code exclusivity (ภาคผนวก ADR-009)

สภาพแวดล้อม: backend `NODE_ENV=production pnpm --filter backend build` → `NODE_ENV=production medusa start` (.medusa/server, shared + Redis), storefront `next build`/`start`, Stripe **test mode** + `stripe listen --events <ชุดเดียวกับ CI>` → `/hooks/payment/stripe_stripe`; DB/Redis db ของ qa แยก
DB เดิม: seed + สร้างแคมเปญ flash ผ่าน admin API (`/admin/campaigns`, `/admin/promotions`, `/admin/flash-sales/:id/config` — endpoint ที่ widget ใช้) บน develop `8c8441fe` (2.22.7) แล้วสลับไป PR โดยใช้ DB เดิม; โปรโมชัน `SAVE10` = code ลด 10% ต่อ item; flash = −20% `per_customer_limit=2`
ตรวจ adjustment สองทาง: admin API ที่ไม่เลือก `version` (`*items.adjustments`) และ SQL `order_line_item_adjustment` **ทุก version รวมแถวที่ถูกลบ**

| ข้อ | ผล | หลักฐาน |
|-----|----|---------|
| 1a. migration บน DB เดิม | ผ่าน | ก่อน: rule `exclusivity.code_applied` `ne`/`true` (2.22.7) → `medusa db:migrate` จาก build log `Converted 1 exclusivity rule(s) from 'ne "true"' to 'eq "false"'` → SQL ได้ `eq`/`false`, ค่าใน `promotion_rule_value` 1 แถว ไม่มีแถวค้าง, มี `exclusivity-rule-eq-false.js` ใน `script_migrations` |
| 1b. รันซ้ำ (idempotent) | ผ่าน | `db:migrate` ครั้งที่ 2 ไม่รัน script ซ้ำ และ `medusa exec` script ตรงๆ อีกครั้งไม่แปลงอะไร → ผล SQL เหมือนเดิมทุกตัวอักษร |
| 2a. cart: สินค้า flash ไม่มี code | ผ่าน | adjustment = flash เท่านั้น, ยอดรวม ฿810 ตรงกับ UI |
| 2b. ใส่ SAVE10 ผ่าน UI | ผ่าน | flash หายไป เหลือ `SAVE10` อย่างเดียว ยอดรวม ฿910 + ข้อความแจ้ง — `06-recheck-cart-save10-no-flash.png` |
| 2c. ลบ code | ผ่าน | flash กลับมา ยอดรวม ฿810 |
| 2d. เกินสิทธิ์ (qty 3, limit 2) | ผ่าน | แถวแยก flash × 2 / ปกติ × 1, ยอดรวม ฿2,610 |
| 2e. จ่ายบัตร 4242 → order | ผ่าน | order `captured`, adjustment ทั้ง API และ SQL ทุก version = flash เท่านั้น |
| 3. ซื้อกลุ่ม: cart ที่มี flash → join | ผ่าน | order = `GB-*` เท่านั้น, SQL ทุก version **ไม่มี `FLASH-*` ใน version ใดเลย**, ยอดรวม ฿910 |
| 4. draft order ของ admin: code + สินค้า flash | ผ่าน | `promo_codes: [SAVE10]` → `SAVE10` เท่านั้น ยอดรวม ฿900 ตรงทั้ง API, SQL และหน้า admin — `07-recheck-admin-draft-save10.png`; เพิ่ม SAVE10 ภายหลังผ่าน `/edit/promotions` → `/edit/confirm` ได้ผลเท่ากัน |
| 5a. order edit ของ order flash ไม่มี code | ผ่าน (ที่ ed691eef; 2b789ba8 ตามคำตัดสิน owner (a) ยืนยันด้วย integration `ops-47-exclusivity-orders.spec.ts` 8/8 — ดูตารางผลวัดเทียบ 2.22.7 ใน ADR-009 ภาคผนวกข้อ 3) | เพิ่ม flash 1 ชิ้น + เปลี่ยนจำนวน (carry over) → ทุก item ได้ flash ต่อ |
| 5b. order edit ของ order ที่มี SAVE10 | ผ่าน | ได้ `SAVE10` เท่านั้น ไม่มี flash |
| 6. regression e2e (path เต็ม, 1 worker) | ผ่าน 71/71 | fs-33/34/35, flash-sale-*, group-buy-join, group-buy-home-campaigns, fs-21/23/28, core-26/40/4j/64/67, sfui-24a/24c/24d |

## Negative / edge case (recheck)
| เคส | ผล |
|-----|----|
| ใส่ SAVE10 ซ้ำ | 200, cart มี `SAVE10` ตัวเดียว |
| webhook replay `payment_intent.succeeded` ซ้ำ 2 ครั้ง | 200/200, order เดียว capture เดียว |
| แคมเปญหมดอายุ | cart ใหม่ไม่มี adjustment; preview ของ order edit ไม่มี flash |
| ลูกค้าพิมพ์ code ของ flash เองในช่องโค้ด | ได้แค่ flash เท่าเดิม ไม่ซ้อน |
| rule `ne "true"` ที่สร้าง**หลัง** migrate | GB join ได้ `FLASH-*` ค้างที่ version 1 (กลไกเดียวกับที่ CI ล้ม) ส่วน rule `eq "false"` ไม่มี → ยืนยันว่าการแก้ได้ผลและ migration script จำเป็น |

## ข้อสังเกต
- order edit ของ order flash ให้ flash ครบทุกชิ้นที่เพิ่ม แม้รวมแล้วเกิน `per_customer_limit` (การจำกัดสิทธิ์อยู่ที่ cart) — builder วัดบน 2.22.7 แล้วได้ผลเท่ากัน (เคส 6 ใน ADR-009 ภาคผนวกข้อ 3)
- `db:migrate` แจ้ง script ของ core รอรัน 3 ตัว (rbac) แต่ไม่รัน — พฤติกรรมของ Medusa ไม่เกี่ยวกับ PR
