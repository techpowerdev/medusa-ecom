# 05 Affiliate — ค่าคอมมิชชันแบบมีช่วงเวลากำหนด

สถานะ: in-progress (ปิดรอบ 32 2026-11-17: เพดาน `hold_days`/`attribution_window_days` ≤ 36500 merge แล้วใน GB-17 ☑ #387 (spec 04); รอบ 32 2026-11-17: Q21 = ก owner 2026-11-17 — `hold_days`/`attribution_window_days` ≤ 36500 ทำใน GB-17 ของ spec 04 กฎข้อ 40 (ข) (หัวข้อ "Open questions (รอบ 32)"); AF-1 = PR #11; รอบ 7 2026-10-26: กฎ 19 แก้, กฎ 27–28, AC-28..31; รอบ 9 2026-10-27: payouts/paging ของ portal, กฎ 29–30, AC-32..36, AF-7b/AF-10/AF-N1;
รอบ 11 2026-10-27: admin UI แบบเขียนได้ AF-12a/b/c (owner), นิยาม AF-8a/8b/8c, `has_payout_info` AF-13, ชื่อ affiliate ใน admin AF-14 (owner Q17), กฎ 33–38, AC-39..45;
รอบ 12 2026-10-28: AF-15, AF-N3, AF-16, กฎ 39–41, AC-46..48; รอบ 13 2026-11-03: token ว่างของ AF-16 #197 → AF-17 (กฎ 41b แก้, AC-49), nit AF-14 #187 → ADM-8a ของ spec 08;
รอบ 19 2026-11-04: qa #265 O-2 (หน้า Profile ล้นที่ 375 เมื่ออีเมลยาว) → AF-18, กฎ 42, AC-50;
รอบ 20 2026-11-04: AF-18 ☑ #277, qa #277 D-1 (ชื่อละตินยาวไม่มีช่องว่างทำให้ header ของ portal ล้นทุกหน้า) → AF-19, กฎ 43, AC-51;
รอบ 21 2026-11-04: AF-19 ☑ #286, qa #286 O-1 (ป้าย "รหัสแนะนำ" และรหัสแนะนำถูกตัดบรรทัดใน header) → AF-20, กฎ 44, AC-52;
รอบ 23 2026-11-05: AF-20 ☑ #295 (train #299); qa #295 O-1 ปิดโดยไม่สร้าง task (กฎ 44(b)); nit review #295 ของ e2e → CORE-51 ของ spec 01; qa #295 O-2 (nav ของร้าน) → CORE-50 ของ spec 01;
รอบ 27 2026-11-10: AF-21 (qa AF-M-02), กฎ 45, AC-53; ปิดรอบ 27 2026-11-10: AF-21 ☑ #334, qa #334 → AF-22 (กฎ 46, AC-54);
รอบ 28 2026-11-10: AF-22 ☑ #340; AF-M-03 → แก้กฎ 13 + AC-15 ตามพฤติกรรมจริง (owner) ไม่มี task โค้ด;
รอบ 30 2026-11-13: nit review #347 → AF-23 (test-only, กฎ 47, AC-55); follow-up ของ admin affiliate (#360–#362) อยู่ใน ADM-24/25/26 ของ spec 08;
ปิดรอบ 30/31 2026-11-14: AF-23 ☑ #368 (owner สั่งทำ 2026-11-13); ADM-24 ☑ #375, ADM-25 ☑ #381, ADM-26 ☑ #379 ของ spec 08; รอบ 57 2026-12-02: `scope.product_ids` (owner 2026-11-27 — ครอบ variant ใหม่อัตโนมัติ) + product picker ใน admin → AF-29..31, กฎ 53–55, AC-273–278, ADR-044 (accepted 2026-12-02 — ไม่จำกัดจำนวนสินค้า))
เป้าหมาย (เจ้าของ): โปรแกรม affiliate ที่เปิดค่าคอมมิชชันเป็น **ช่วงเวลา** (แบบแคมเปญ
เหมือน affiliate "ปักหมุดสินค้า" ของ TikTok/Shopee) ไม่ใช่เปิดถาวร ร้านค้าเดียว ไม่ใช่ marketplace
การตัดสินใจ: custom module `affiliate` (ADR-005, accepted 2026-10-25) การระบุที่มา (attribution) ผ่านลิงก์ติดตาม → cookie →
cart metadata การจ่ายเงิน (โอนธนาคาร) ทำแบบ **manual** โดย admin; ระบบของเราสร้าง ledger ให้
ความต้องการของเจ้าของ: affiliate ต้อง **เห็นว่าสินค้าใดได้ค่าคอมมิชชันตอนนี้หรือเร็ว ๆ นี้** และ
**แชร์** สินค้าเหล่านั้นได้ (ลิงก์รายสินค้า) — ประสบการณ์แบบ "product showcase" ของ TikTok/Shopee
นอกขอบเขต: การจ่ายเงินอัตโนมัติ, โครงสร้างหลายชั้น/referral tree, เครื่องมือทำคอนเทนต์, การปักหมุด
หน้าร้านส่วนตัว (v2), การเปลี่ยนอีเมลของ affiliate (v1)

## สิ่งที่ Medusa มีให้อยู่แล้ว
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|------|-----------------|-----|
| ตัวตนและการ login ของ affiliate | Auth module **custom actor type `affiliate`** (pattern "custom actor type" ที่ Medusa มีเอกสารรองรับ: `authenticate("affiliate", …)`, `/auth/affiliate/emailpass`) | ใช้ตามเดิม; affiliate ไม่ใช่ customer |
| ผูก auth identity กับ actor | `setAuthAppMetadataStep` (core-flows) | ใช้ตามเดิมใน `createAffiliateAccountWorkflow` |
| Orders, ยอดรวม, refunds | Order module + events | subscribe |
| ยอด line item ไม่รวมภาษี/หลังส่วนลด | Order line item totals (`subtotal`, `discount_subtotal`) | ใช้ตามเดิม |
| คณิตศาสตร์เงิน | `MathBN` / `bigNumber` | ใช้ตามเดิม |
| หน้า admin | Admin UI routes/widgets | custom page |
| ส่วนลดเฉพาะ affiliate สำหรับผู้ซื้อ (ไม่บังคับ) | Promotion module (code) | link แบบไม่บังคับ |
| แปลงขอบเขตโปรแกรม → รายการสินค้าพร้อมราคา/รูป | Product module + Query (`useQueryGraphStep`) | ใช้ตามเดิม |
| lock ข้าม request ของ payout | Locking module (Redis) + `acquireLockStep`/`releaseLockStep` | ใช้ตามเดิม: key `affiliate-payout:<affiliate_id>` ทั้ง create และ cancel (กฎ 25); key `affiliate-attribution:<order_id>` ระหว่าง attribution กับ reversal จาก cancel (กฎ 27) |
| สถานะ order / ยอด refund | Order module (`order.status`, payment collection ของ order) | ใช้ตามเดิม อ่านด้วย `query.graph` (กฎ 27, 28) |
| ปุ่มยืนยันใน admin | `usePrompt` ของ `@medusajs/ui` | ใช้ตามเดิม (AF-6) |
| ฟอร์ม/ตาราง/แจ้งเตือนใน admin | `FocusModal`, `Drawer`, `Select`, `DatePicker`, `toast` ของ `@medusajs/ui` + `sdk`/react-query ที่ admin extension ใช้ | ใช้ตามเดิม (AF-12a/b/c) |
| รายการ collection/category ให้เลือกใน scope | `GET /admin/collections`, `GET /admin/product-categories` ของ Medusa | ใช้ตามเดิม (AF-12a) ไม่สร้าง route ใหม่ |
| CORS | Medusa ใส่ให้เฉพาะ `/store`, `/admin`, `/auth` | ไม่ใช้สำหรับ `/affiliate/*` — portal เรียกจาก server side (กฎ 17) |

## Data model (module `affiliate`)
```
Affiliate                      // separate actor; may share an email with a customer, no link required
  id, email (unique, from auth identity), name, code (unique slug), status: "pending"|"active"|"suspended" (default pending),
  payout_info?: json (never returned by portal API), created_at
  // auth identity: Auth module `auth_identity.app_metadata.affiliate_id`

AffiliateProgram          // a commission window [starts_at, ends_at)
  id, name, starts_at, ends_at,
  status: "draft"|"published"|"ended",   // published = visible to affiliates; "active" / "upcoming" are derived from the window
  announce_text?: text,                       // shown on the portal before start ("coming soon")
  commission_type: "percentage" (v1; fixed types deferred), commission_value,
  scope: { all: bool, variant_ids?: [], product_ids?: [] /* รอบ 57 AF-29 — กฎ 53 */, collection_ids?: [], category_ids?: [] },
  attribution_window_days: int (default 7), cap_per_order?: bigNumber (major units),
  hold_days: int (default 14)

AffiliateAttribution
  id, order_id (unique), affiliate_id, program_id?, attributed_at
  // program_id = null when no active program covered the order time (AC-2)

CommissionEntry           // ledger, append-only
  id, affiliate_id, program_id, order_id, line_item_id?, amount: bigNumber (major units), currency,
  status: "pending"|"approved"|"reversed"|"paid", reason?, created_at, matures_at?
  // index (affiliate_id, status, created_at)
  // unique (order_id, line_item_id) WHERE status='pending'  -- does NOT cover line_item_id NULL
  // AF-4 adds index (status, matures_at) for the maturity job

Payout
  id, affiliate_id, amount, currency, period_from, period_to (timestamptz), status: "draft"|"paid",
  paid_at?, reference?, entry_ids[]
```
หมายเหตุ data model:
- `AffiliateAttribution.program_id` เป็น nullable เพราะ AC-2 ต้องบันทึกว่า order นี้มาจาก affiliate คนไหน
  แม้ไม่มีโปรแกรม active ณ เวลาสั่งซื้อ (ใช้ในรายงาน/ป้องกันการ attribute ซ้ำ) แต่จะไม่มี entry
- `CommissionEntry.matures_at` เป็น nullable: มีค่าเฉพาะ entry ที่สร้างเป็น `pending`
  (`= created_at + hold_days`) และคงค่าเดิมเมื่อเปลี่ยนเป็น `approved`/`paid`; entry `reversed` มี `matures_at = null`
  (ไม่ผ่าน maturity job)

## Workflows
- `createAffiliateAccountWorkflow(authIdentityId, name, code)` (AF-1, เสร็จแล้ว): อ่านอีเมลจาก auth identity →
  สร้าง `Affiliate` (`pending`) → `setAuthAppMetadataStep(actorType "affiliate")` compensation: ลบ affiliate ที่สร้าง
- `trackClickWorkflow(code, path)` (store, public): หา affiliate → ตั้ง signed cookie
  `aff=<signed token>` (สูงสุด 30 วัน แต่ช่วงเวลาของโปรแกรมเป็นตัวกำหนด) การบันทึก click เลื่อนไป v2
- Cart hook: เมื่อสร้าง/อัปเดต cart ใน storefront หากมี cookie → ตั้ง cart
  `metadata.affiliate_token = <signed token>` (HMAC-SHA256 ของ `affiliate_id|clicked_at`
  ด้วย secret ฝั่ง server; storefront เพียงคัดลอกค่า cookie ไม่เคยสร้างเอง)
  Cart metadata เขียนได้จากฝั่ง client ผ่าน Store API ดังนั้น token เป็น input เดียวที่เชื่อถือได้
- Subscriber `order.placed` → workflow attribution: ตรวจสอบลายเซ็นของ `affiliate_token` (ปฏิเสธหากไม่ถูกต้อง/หมดอายุ)
  และ attribution window ตามกฎ 24 (เวลาอ้างอิง = `order.created_at` ไม่ใช่เวลาที่ subscriber รัน) และ affiliate ยัง active → ถ้ามี attribution ของ
  order นี้อยู่แล้ว **หยุด** (กฎ 15) → หาโปรแกรมที่ active ณ `order.created_at` → สร้าง `AffiliateAttribution` (`program_id` = โปรแกรมนั้น หรือ null)
  → ถ้ามีโปรแกรมและไม่ใช่การซื้อเอง (กฎ 12) คำนวณ entry ต่อ line item ที่เข้าเกณฑ์
  (ขอบเขตโปรแกรม ∩ รายการสินค้าใน order; เรียง `order.items` ตามกฎ 26 ก่อนแจก cap) → insert `CommissionEntry` status `pending`,
  `matures_at = now + hold_days`; token ไม่ถูกต้อง/หมดอายุ หรือ affiliate ไม่ active → ไม่สร้างอะไรและ log ระดับ info (ลายเซ็นผิด = warn ตาม AC-11)
- Subscriber เมื่อ refund/cancel/return: insert entry แบบ `reversed` สำหรับยอดที่ได้รับผลกระทบตามกฎ 28
  (ไม่แก้ไข entry เดิม; ledger เป็น append-only); reversal จาก cancel ถือ lock `affiliate-attribution:<order_id>` เดียวกับ attribution (กฎ 27)
- Scheduled job รายวัน: entry `pending` ที่ `matures_at <= now` และไม่มี reversal → `approved`
- `createPayoutWorkflow(affiliate, period)` admin: เลือก entry ตามกฎ 19 → Payout draft;
  `markPayoutPaid` → entry เป็น `paid` (compensation คืน `paid → approved`, กฎ 21)
- `cancelPayoutWorkflow(payout_id)` admin (AF-9): เฉพาะ payout `draft` → ลบ payout (soft-delete) entry ใน `entry_ids` กลับไปเลือกได้
  ในรอบถัดไป (สถานะ entry ไม่เปลี่ยน เพราะ draft ไม่แตะ entry); payout `paid` → 400 `NOT_ALLOWED`;
  (AF-9b, กฎ 25) คง lock `affiliate-payout-paid:<payout_id>` เดิมและเพิ่ม `affiliate-payout:<affiliate_id>` ตัวเดียวกับ `createPayoutWorkflow` ตามลำดับตายตัว
  ตลอด workflow (`acquireLockStep`/`releaseLockStep`)

## API
- Store (public): `GET /store/affiliate/r/:code?to=/path` → ตั้ง cookie, 302 ไปยัง path
- Affiliate portal (actor `affiliate`, `authenticate("affiliate", ["session","bearer"])`):
  `POST /affiliate/register` (หลัง `/auth/affiliate/emailpass/register`; `allowUnregistered: true`;
  body = `{ code, first_name, last_name, tax_id, phone, contact_email, address, bank, accept_terms_version, terms_ip?, terms_user_agent?, account_type? }` (`.strict()`)
  ตามหัวข้อ API ของ spec 13 (`name` = `first_name + " " + last_name` คำนวณ; **body เดิม `{ name, code }` → 400 `invalid_data` ตั้งแต่ KYC-6b2** — spec 13 กฎ 18c);
  สร้าง affiliate สถานะ `pending` (พร้อมแถว `affiliate_payee_profile`) และตั้ง `app_metadata.affiliate_id`;
  ถ้า token มี `actor_id` แล้ว → 400), `GET /affiliate/me`,
  `GET /affiliate/me/programs?limit&offset` (โปรแกรม published ที่ active/upcoming; paging: `limit` ≤ 100 ค่าเริ่มต้น 50, เกิน 100 → 400; response มี `count`, `limit`, `offset`),
  `GET /affiliate/me/earnings?from&to`,
  `GET /affiliate/me/payouts?limit&offset` (owner 2026-10-27 เก็บ route ที่ AF-7 #110 ทำไว้): payout ของตัวเองเท่านั้น **อ่านอย่างเดียว**, field allow-list ตามชื่อใน model
  `payout.ts`: `id, affiliate_id, amount, currency, period_from, period_to, status, paid_at, created_at` — **ไม่ส่ง `entry_ids`**; **ไม่ส่ง `reference`** (owner ตัดสิน
  2026-10-27 — #110 ยังส่งอยู่ การตัดออกพร้อม test เป็นขอบเขตของ **AF-7b**); paging เหมือน programs (`limit` ≤ 100 ค่าเริ่มต้น 50); เรียง `created_at` ใหม่สุดก่อน;
  สิทธิ์ตาม Q6 (`active`, `suspended` อ่านได้; `pending` → 403)
  `GET /affiliate/products?status=active|upcoming&page=` → สินค้าในโปรแกรมที่ published **หนึ่งรายการต่อสินค้า** (กฎ 29)
  (สินค้า, ราคา variant, รูป, % ค่าคอมมิชชัน, ชื่อโปรแกรม, starts_at/ends_at,
  `share_url` = `{storefront}/r/{code}?to=/products/{handle}`) เรียงตาม starts_at
  Login ผ่าน `/auth/affiliate/emailpass` หรือ `/auth/affiliate/line` ด้วย id_token จาก LIFF (รอบ 60 — spec 11; `/affiliate/line-email` ยืนยันอีเมล, `/affiliate/me/line` เชื่อม/ยกเลิก LINE)
  route `/store/*` ของ customer ไม่ถูกแก้ไข; ไม่จำเป็นต้องเป็น customer
  Response ของ portal ใช้ field ของ affiliate: `id, email, name, code, status, created_at` (ไม่มี `payout_info`); (รอบ 11, AF-13) `GET /affiliate/me` เพิ่ม
  `has_payout_info: boolean` ตาม Q5 (กฎ 34)
- Admin: CRUD โปรแกรม; รายการ affiliate/อนุมัติ/ระงับ; `GET /admin/affiliate/entries`;
  สร้าง payout/ทำเครื่องหมายว่าจ่ายแล้ว; `GET /admin/affiliate/reports/summary`

## Admin UI / Storefront
- Admin: route page "Affiliate" → Programs (รายการพร้อมวันที่), Affiliates, Ledger, Payouts — แถว payout `draft` มีปุ่มยกเลิก
  (`affiliate-payout-cancel`, ยืนยันด้วย `usePrompt` ของ `@medusajs/ui`, กันกดซ้ำ) เรียก route ยกเลิกของ AF-9; payout `paid` ไม่มีปุ่ม (AF-6)
  — (รอบ 11, owner 2026-10-27: **admin UI แบบเขียนได้อยู่ใน v1**) สร้าง/แก้/ลบโปรแกรม (AF-12a), อนุมัติ/ระงับ affiliate + ข้อมูลรับเงิน (AF-12b), สร้าง payout + mark paid (AF-12c)
  ผ่าน admin API ของ AF-5 เดิม ไม่แก้ backend (กฎ 37)
- Storefront: portal `/affiliate/*` ที่มี login/register ของตัวเอง (affiliate session แยกจาก
  customer session):
  (ข้อความไทยตรงในโค้ด ADR-014; e2e หาด้วย test id)
  - **Products** (หน้าแรก): สองแท็บ "ได้ค่าคอมมิชชันตอนนี้" (`affiliate-tab-earning`) / "เร็วๆ นี้" (`affiliate-tab-upcoming`);
    แต่ละการ์ดแสดงรูป, ชื่อ, ราคา, % ค่าคอมมิชชัน และยอดประมาณการเป็น ฿ ที่ราคาปัจจุบัน, วันที่ของโปรแกรม (นับถอยหลังถึง
    วันเริ่มสำหรับ upcoming) และปุ่ม **แชร์** (`affiliate-share-button`) (คัดลอกลิงก์; ใช้ Web Share เมื่อ browser รองรับ
    โดยมีการคัดลอกเป็น fallback) สินค้า upcoming แชร์ล่วงหน้าได้ — ลิงก์ใช้งานได้
    ทันทีและเริ่มได้ค่าคอมมิชชันเมื่อช่วงเวลาเปิด
  - Programs, Earnings (pending/approved/paid), Payouts, Profile (code, ลิงก์เริ่มต้น) — (รอบ 11) ส่งมอบใน AF-8b ตามกฎ 33
  หน้า landing สาธารณะผ่าน `/r/<code>`

## Business rules
1. ค่าคอมมิชชันเกิดขึ้น **เฉพาะ** เมื่อ order ถูกสั่งภายในช่วงเวลาของโปรแกรมที่ active และ
   ภายใน attribution window ของ affiliate นับจากการ click ไม่มีโปรแกรม active → ไม่มีค่าคอมมิชชัน
   แม้ cookie จะยังใช้ได้ (แต่ยังบันทึก attribution ด้วย `program_id = null`)
2. ใช้ last-click attribution cookie จะถูกเขียนทับเมื่อมีการ click จาก affiliate รายใหม่กว่า
3. ฐานคำนวณค่าคอมมิชชัน = ยอดที่ **ชำระจริง** ของ line item หลังหักส่วนลด ไม่รวมค่าจัดส่งและภาษี
   (`subtotal − discount_subtotal` ของ line item)
4. บังคับใช้ cap ต่อ order ตอนสร้าง entry วิธีแจก cap ให้แต่ละ line ดู Q3 (owner เลือกตามลำดับ line item)
5. Entry เป็น append-only: ห้ามลบ (ห้ามใช้ `deleteCommissionEntries`/`softDeleteCommissionEntries` ใน workflow ใด)
   และห้ามแก้ `amount`/`order_id`/`line_item_id`/`program_id`; เปลี่ยนได้เฉพาะ `status` ไปข้างหน้า
   `pending → approved → paid` การกลับรายการ (reversal) เป็น entry ติดลบแยกต่างหาก status `reversed`
6. `hold_days` ป้องกันช่วงเวลาที่อาจมี refund; entry บวกที่จ่ายได้มีเฉพาะ `approved` (entry `reversed` ถูกหักใน payout ตามกฎ 19)
7. Affiliate ต้องเป็น `active` ทั้งตอน click และตอนสั่งซื้อ
8. PII: `payout_info` **ไม่ถูกส่งออก** ใน portal API เลย (AF-1 ใช้ allow-list field); ค่าเต็มดูได้เฉพาะ admin
   (การแสดงแบบ mask ในหน้า Profile ดู Q5)
9. การมองเห็น: เฉพาะโปรแกรมที่ `published` เท่านั้นที่แสดงบน portal; `active` = อยู่ในช่วงเวลา,
   `upcoming` = `starts_at > now` โปรแกรม draft จะไม่แสดง
10. ช่วงเวลาโปรแกรมเป็น `[starts_at, ends_at)`: active เมื่อ `status = published` และ `starts_at ≤ t < ends_at`
    โปรแกรม `ended` (admin ปิดก่อนกำหนด) **ไม่ active** แม้ `t` ยังอยู่ในช่วง และไม่แสดงบน portal
    ถ้ามีหลายโปรแกรม active พร้อมกัน → ดู Q7
11. การปัดเศษ: ค่าคอมต่อ line = `base × commission_value / 100` ปัด 2 ตำแหน่งแบบ half-up **ก่อน** แล้วจึงหัก cap;
    line ที่ได้ 0 ไม่สร้าง entry
12. การซื้อเอง: อีเมลของ order เทียบกับ `Affiliate.email` แบบ trim + lowercase ถ้าตรงกัน → ไม่มี entry
13. `Affiliate.email` มาจาก auth identity (emailpass `entity_id`) ตอน register เท่านั้น — `POST /affiliate/register`
    ไม่รับ `email` ใน body เพื่อกันการปลอมอีเมลหลบกฎ 12 — (แก้รอบ 28 ตามพฤติกรรมจริง, AF-M-03 owner 2026-11-10) validator ของ Medusa เป็นแบบ strict
    (`zodValidator` เรียก `.strict()`) จึง**ปฏิเสธ** body ที่มี `email` ด้วย 400 `invalid_data` (`Unrecognized fields: 'email'`) และไม่สร้างแถว affiliate
    (ไม่ใช่ตัดทิ้งแล้วสมัครต่อตามถ้อยคำเดิม); ไม่ส่ง `email` → 200 และ `Affiliate.email` = อีเมลของ identity
    (รอบ 60, LINE-4) identity LINE ที่ไม่มี emailpass: อีเมลมาจาก `user_metadata.email` ของ provider `line` (ที่ LINE ส่ง หรือที่ผู้ใช้**ยืนยันแล้ว**ผ่าน Auth verification) — body ยังห้ามมี `email`
    ทุกกรณี; ไม่มีอีเมลที่ยืนยัน → 400 `LINE_EMAIL_NOT_VERIFIED` (spec 11 กฎ 7, 9) — อีเมลที่ไม่ยืนยันจะทำให้กฎ 12 เทียบกับอีเมลที่ไม่ใช่ของ affiliate จริง (ADR-048)
14. `code` เลือกเองตอน register: slug ตัวพิมพ์เล็ก `^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$` (3–32 ตัว) และ unique
    (ไม่นับแถวที่ soft-delete) การเปลี่ยนภายหลังและคำสงวน ดู Q4
15. Idempotency ของ attribution (AC-10) อิงจาก unique `order_id` ของ `AffiliateAttribution`: workflow ตรวจ/สร้าง
    attribution ก่อนสร้าง entry และหยุดถ้ามีอยู่แล้ว (unique ของ entry ที่ `status='pending'` ไม่พอ
    เพราะ Postgres ถือว่า `line_item_id` NULL ไม่ซ้ำกัน) การสร้าง attribution + entries ต้องอยู่ใน workflow เดียว
    มี compensation ลบ attribution/entries ของรอบที่ล้มเหลว (เป็นข้อยกเว้นหนึ่งของกฎ 5 — ยังไม่ commit; อีกข้อคือกฎ 21)
16. ขอบเขต (scope) = union ของ `variant_ids` ∪ `collection_ids` ∪ `category_ids`; `all = true` คลุมทุกสินค้า
    การนับ category ลูก ดู Q2; AF-3 (คำนวณ) และ AF-7 (`/affiliate/products`) ต้องใช้กฎเดียวกัน — (รอบ 57, AF-29) union เพิ่ม `product_ids` ตามกฎ 53
17. Portal ใน storefront เรียก `/affiliate/*` จาก **server side ของ Next** (server component/route handler
    เก็บ token ใน httpOnly cookie) จึงไม่ต้องตั้ง CORS ให้ `/affiliate/*`; ถ้าภายหลังต้องเรียกจาก browser ตรง → ADR ก่อน
18. ทุก route ใต้ `/affiliate/*` ต้องผ่าน `authenticate("affiliate", ["session","bearer"])` ยกเว้น `/affiliate/register`
    และ (รอบ 60, LINE-4 — spec 11 กฎ 7) `/affiliate/line-email/request`, `/affiliate/line-email/confirm` ที่ใช้ `allowUnregistered: true` (เพิ่มใน regex `AFFILIATE_PORTAL_MATCHER`) (ระวัง: middleware ของ matcher ที่ซ้อนกันทำงานทั้งคู่ — ห้ามใช้ `/affiliate/*`
    แบบไม่มี allowUnregistered คลุม register) สิทธิ์ตามสถานะ affiliate ดู Q6 (ตอนนี้ `/affiliate/me` เปิดทุกสถานะ)
19. (AF-5, แก้ 2026-10-26 owner) การเลือก entry ของ payout: entry ของ affiliate นั้นที่ `created_at < period_to`
    และยังไม่อยู่ใน `entry_ids` ของ payout ใด และเป็น (a) `status = approved` หรือ (b) `status = reversed` **เฉพาะเมื่อ entry ต้นทางของ line เดียวกัน**
    (`order_id` + `line_item_id` เดียวกัน, status ไม่ใช่ `reversed`) เป็น `approved` หรือ `paid` แล้ว — reversed ที่ต้นทางยัง `pending` **ไม่เข้า payout**
    (หักล้างกับ pending ของตัวเอง; ถ้าต้นทางถูก approve ภายหลังตาม Q8 reversed นั้นจึงเข้า payout รอบถัดไป) — **ไม่** ตัดด้วย `period_from`
    (`period_from` เป็นเพียงป้ายของรอบ) เพื่อให้ยอดที่ยกมาจากรอบก่อนตาม Q8 ถูกรวมในรอบถัดไป; filter ทำใน DB (AF-9) และ `created_at < period_to` ใช้กับ reversed ด้วย
20. (AF-5, ตามโค้ด PR #35) สถานะโปรแกรมเรียงเป็น `draft < published < ended` และเปลี่ยนได้เฉพาะไปข้างหน้าหรือคงเดิม:
    `draft → published`, `published → ended` และ **`draft → ended` ตรงได้** (ข้ามขั้น); ย้อนกลับ (เช่น `ended → published`,
    `published → draft`) → 400 `NOT_ALLOWED`; ตั้งค่าเดิมซ้ำไม่ error; ตอนสร้างตั้งได้แค่ `draft`/`published` (`ended` ได้ผ่าน update เท่านั้น)
    ลบ (soft-delete) โปรแกรมได้เฉพาะ `draft` มิฉะนั้น 400 `NOT_ALLOWED`
21. (AF-5) compensation ของ `markPayoutPaid` ที่คืนสถานะ entry `paid → approved` เมื่อ workflow ล้ม (ยังไม่ commit)
    เป็นข้อยกเว้นของกฎ 5 (เช่นเดียวกับ compensation ของกฎ 15)
22. (review AF-2 #66) `AFFILIATE_TOKEN_SECRET` ต้องมีใน production: backend ที่ `NODE_ENV=production` และไม่มีค่านี้ต้อง **throw ตอนบูต** (แบบเดียวกับ
    guard ใน `src/lib/infra-modules.ts`, ADR-010) ไม่ใช่ log warning ทุก click แล้ว attribution หายเงียบ; นอก production เตือน**ครั้งเดียว**ตอนบูต —
    ส่งมอบใน OPS-7 (spec 07 AC-13)
23. (review AF-2 #66, last click ตามกฎ 2) cookie `aff` ถูกคัดลอกลง cart ตอน add to cart เท่านั้น (AF-2) → ถ้าลูกค้า click affiliate B **หลัง** เพิ่มของ
    จากลิงก์ A แล้ว checkout เลย cart ยังเป็นของ A: storefront ต้อง sync cookie ลง `cart.metadata.affiliate_token` อีกครั้ง**ก่อน** `placeOrder`
    (complete cart) เมื่อค่าใน cookie ต่างจากใน cart — ครอบ cart ทุกทางที่สร้าง รวม `/buy/[items]` (CORE-14 AC-41 บังคับ login + customer แล้ว)
    การ sync ใช้ `metadata` จาก cart ที่ storefront อ่านอยู่แล้ว (`retrieveCart`) ไม่ยิง `GET /store/carts/:id` เพิ่ม — ส่งมอบใน **AF-3b**
24. (การตีความ attribution window ตามที่ AF-3 ทำ, บันทึก 2026-10-26) เวลาอ้างอิงทั้งหมดคือ `t = order.created_at` (subscriber ที่รันช้า/retry ให้ผลเท่าเดิม):
    (a) มีโปรแกรม active ณ `t` อย่างน้อยหนึ่งตัว → attribution ผ่านเมื่อมีโปรแกรม active **อย่างน้อย 1 ตัว** ที่ `t − clicked_at ≤ attribution_window_days`
    ของโปรแกรมนั้น; โปรแกรมที่นำมาคิดค่าคอม (รวม Q7) คือเฉพาะโปรแกรมที่ window คลุม click; ไม่มีตัวใดคลุม → ไม่มี attribution (AC-3)
    (b) ไม่มีโปรแกรม active ณ `t` → ใช้อายุ token (30 วัน) เป็น window: `t − clicked_at ≤ 30 วัน` → attribution `program_id = null` ไม่มี entry (AC-2);
    เกิน → ไม่มี attribution
25. (AF-9b, review AF-9) `cancelPayoutWorkflow` **คง** lock เดิม `affiliate-payout-paid:<payout_id>` (ของ #79) และ**เพิ่ม** lock `affiliate-payout:<affiliate_id>`
    ตัวเดียวกับ `createPayoutWorkflow`: อ่าน `affiliate_id` จาก payout ก่อน (ไม่ถือ lock) แล้วถือ lock ตามลำดับตายตัว `affiliate-payout:<affiliate_id>` →
    `affiliate-payout-paid:<payout_id>` จนจบ workflow (รวม compensation) — กัน payout draft ซ้อนกัน (entry เดียวอยู่ใน 2 payout) ในกรณีที่ compensation ของ cancel
    restore payout หลังจาก create หยิบ entry ไปแล้ว; workflow อื่นที่ถือทั้งสอง key ต้องใช้ลำดับเดียวกัน
26. (Q3, AF-4 — review AF-3) ก่อนแจก cap ต่อ order (กฎ 4) เรียง `order.items` ตาม `created_at` จากน้อยไปมาก เสมอกันใช้ `id` — ไม่พึ่งลำดับที่
    `query.graph` คืน (ไม่รับประกันลำดับ) ใช้ลำดับเดียวกันทุกครั้งที่คำนวณ (สร้าง entry และ reversal)
27. (owner 2026-10-26; ฝั่ง attribution = AF-4b #91, ฝั่ง reversal จาก cancel = AF-4 #90) attribution **ไม่สร้าง entry** ให้ order ที่ถูกยกเลิกแล้ว: workflow attribution อ่าน `order.status` (`canceled`) **หลัง**ถือ lock
    `affiliate-attribution:<order_id>` (Locking module) — ยกเลิกแล้ว → ไม่สร้างทั้ง `AffiliateAttribution` และ entry (log info `order_canceled`; Q13 — ตามที่ #91 ทำ); reversal ที่มาจาก cancel ต้องถือ lock key เดียวกัน เพื่อให้ลำดับเป็น
    "attribution ก่อน → reversal เห็น entry" หรือ "cancel ก่อน → attribution เห็น `canceled`" เสมอ (ไม่มี entry pending ค้างของ order ที่ยกเลิก)
28. (การตีความของ AF-4 #90 ที่ **owner ยืนยัน 2026-10-26** — แทนข้อตัดสิน Q3 ส่วน partial refund) เหตุที่ทำให้เกิด reversal มีเพียง cancel, refund เต็ม และการคืนของ:
    (a) **cancel** order → reverse ยอดสุทธิที่เหลือของทุก line
    (b) **refund เต็มจำนวน** — เกณฑ์คือ `isOrderFullyRefunded` (helper ของ #90: ยอด refund สะสมของ order ≥ ยอดที่ชำระ, เทียบด้วย `MathBN`) → reverse ยอดสุทธิที่เหลือของทุก line
    (c) **return** → ต่อ line: จำนวนคืน = จำนวน **received + dismissed** (dismissed = รับคืนแบบชำรุด) ของ return item ของ line นั้น
        (#90 ที่ head a8daf1d นับ `return_received_quantity` + `return_dismissed_quantity` แล้ว);
        reversal = `−entry.amount × จำนวนคืน / line.quantity` (ปัด 2 ตำแหน่ง half-up, `MathBN`) และรวม reversal ของ line ไม่เกิน `entry.amount`
    (d) **refund บางส่วนที่ไม่ได้มาจาก return** (เช่น admin คืนเงินบางส่วนเพื่อชดเชย) → **ไม่** reverse; ถ้าจำเป็น admin ปรับค่าคอมเองนอกระบบ
        (v1 ไม่มี route/UI ปรับ entry ด้วยมือ — ถ้าต้องการต้องเป็น task ใหม่)
29. (รอบ 9, AF-7b/AF-8 — follow-up #110, ตาม Q7) สินค้าที่อยู่ในหลายโปรแกรมพร้อมกัน แสดง**การ์ดเดียวต่อสินค้าต่อแท็บ** ด้วยอัตราที่ได้จริง:
    (a) `status=active`: ในโปรแกรม active ณ `now` ที่ scope คลุม variant ใดของสินค้า เลือกโปรแกรมที่ `commission_value` **สูงสุด** เสมอกันเลือก `starts_at` ล่าสุด
    (เกณฑ์เดียวกับ Q7 ที่ AF-3 ใช้คิดเงิน) — การ์ดแสดงอัตรา ชื่อ และวันที่ของโปรแกรมนั้น; ถ้า variant ต่างกันได้อัตราต่างกัน แสดงอัตราสูงสุดพร้อม flag `rate_varies=true`
    (การ์ดขึ้น "สูงสุด X%")
    (b) `status=upcoming`: ในโปรแกรม upcoming ที่คลุมสินค้า เลือก `starts_at` **เร็วสุด** เสมอกันเลือก `commission_value` สูงสุด — สินค้าอยู่ได้ทั้งสองแท็บ;
    (รอบ 10 ตามที่ AF-7b #122 ทำและ review ยอมรับ — AF-8 ต้องแสดงตามนี้) แท็บ upcoming มี `rate_varies=false` **เสมอ** และอัตรา/ข้อมูลของการ์ดมาจากโปรแกรมที่เลือกเพียงตัวเดียว
    (variant ที่ไม่อยู่ในโปรแกรมนั้นไม่ถูกนำมาคิด) — AF-8 ห้ามคำนวณอัตราใหม่ที่ storefront
    (c) dedupe ทำใน API ก่อน paging (`count` = จำนวนสินค้าไม่ซ้ำ) ไม่ทำที่ storefront
    (d) ยอดประมาณการ ฿ บนการ์ด = ราคาปัจจุบัน × อัตราใน (a)/(b) ปัด 2 ตำแหน่ง half-up (กฎ 11) ไม่รวม cap
        **(แก้รอบ 40 — owner 2026-11-21 "แสดงตามยอดจริง")** "ราคาปัจจุบัน" = ราคา**ก่อน VAT** (ฐานเดียวกับการคิดค่าคอมจริง) — กฎ 48a
30. (รอบ 9, AF-10 — follow-up review #90) ตาข่ายกันพลาดของ reversal จาก cancel: reversal ของ AF-4 retry ใต้ lock ได้ราว 40 วินาที ถ้า DB ล่มนานกว่านั้น event หายและ entry
    `pending` ของ order ที่ยกเลิกจะถูก approve → maturity job รายวัน (AF-4) ก่อน approve ให้อ่าน `order.status` ของ entry ที่ครบกำหนด; order `canceled` และยอดสุทธิของ line > 0
    → สร้าง reversal ตามกฎ 28a (ใต้ lock `affiliate-attribution:<order_id>` ตามกฎ 27, idempotent กับ reversal ที่ subscriber สร้าง) แทนการ approve และ log warn `affiliate_cancel_reconciled`
    — ไม่เพิ่ม job ใหม่ ไม่ครอบ entry ที่ approve ไปแล้ว (owner Q15 2026-10-27: เลื่อนหลัง v1.0 → AF-11 backlog)
31. (รอบ 10, AF-3c — review #119) การ sync cookie `aff` ก่อนชำระ (AF-3b) ต้องครอบ**ทุก**จุดที่ storefront เริ่มการชำระ ใน `modules/checkout/components/**`:
    (a) `stripe.confirmPayment(` (บัตร) อยู่ภายใน argument ของ `syncAffiliateBefore(`; (b) ในฟังก์ชันที่เรียก `confirmPromptPayPayment(` ต้องมี `syncAffiliateBefore(` ก่อนหน้าใน
    ฟังก์ชันเดียวกัน (ตามที่ #119 ทำ: sync ครอบ `retrievePaymentIntent` ตัวแรกแล้วจึง confirm); (c) `placeOrder(` ของ manual ส่ง `cart.metadata` ให้ sync ภายใน; การเรียก
    `retrievePaymentIntent` เพื่อ poll สถานะอย่างเดียวได้รับยกเว้นเมื่ออยู่ใน allow-list ของ test พร้อมเหตุผล — บังคับด้วย static test ที่อ่าน source (แบบ `thai-ui-rule.test.ts`) ไม่พึ่ง review; "cookie ไม่เปลี่ยน → ไม่มี `POST /store/carts/:id`" พิสูจน์ด้วย unit ของ `syncAffiliateBefore` (POST เกิดจาก Next
    server จึงนับใน e2e ฝั่ง browser ไม่ได้ — แก้ถ้อยคำ AC-21)
    (รอบ 12, review #189) **นอกขอบเขตกฎนี้**: หน้า `/account/orders/:id/pay` ของ group buy (`modules/order/components/order-pay/**` ที่เรียก `stripe.confirmPayment` และ `open-qr.ts`
    ที่ PAY-3b2 ใช้จากหน้านี้) — ไม่มี cart ให้ sync และ attribution ของ order กลุ่มอ่าน token จาก `metadata` ของ draft order ที่บันทึกตอน join (กฎ 41, AF-16); static test ของ AF-3c ต้องไม่ตรวจ
    path นี้ (หรือใส่ใน allow-list พร้อมเหตุผลนี้) ส่วน `open-qr.ts` เมื่อถูกเรียกจาก checkout ยังต้องผ่าน `syncAffiliateBefore` ตามข้อ (b)
32. (รอบ 10, AF-N2 — nit review #125/#122) maturity job (AF-10): (a) ขอ lock `affiliate-attribution:<order_id>` ด้วย timeout สั้น (≤ 5 วินาที) — ขอไม่ได้ → **ข้าม** entry นั้นในรอบนี้
    (คง `pending` ไม่ approve) log warn `affiliate_maturity_lock_skipped` พร้อม `order_id` แล้วไปรอบถัดไป (ไม่รอ 30 วินาทีต่อ order); (b) log ตอนสั่ง reversal ที่ workflow ยัง retry แบบ async
    ไม่ใช้คำว่า "failed"/ระดับ error จนกว่า workflow จะล้มจริง; (c) order `canceled` ที่ไม่สร้าง reversal เพราะยอดสุทธิ ≤ 0 อยู่แล้ว log info `affiliate_cancel_reconcile_noop`;
    (d) type `Program` ใน `src/api/affiliate/products/route.ts` ระบุ field ตาม `PORTAL_PROGRAM_FIELDS` + `scope` (ไม่ใช้ `Record<string, unknown>`) — ก่อน AF-8
33. (รอบ 11 — นิยาม AF-8a/AF-8b ที่ค้างจากรอบ 10) AF-8 แตกเป็น: **AF-8a** (☑ #135) = login/register ของ portal + หน้า Products (สองแท็บ, การ์ดเดียวต่อสินค้าตามกฎ 29, ปุ่มแชร์;
    AC-9, AC-35); **AF-8b** = แถบนำทางของ portal (`affiliate-nav-products|programs|earnings|payouts|profile`) + หน้า Programs (`/affiliate/programs`: แถว `affiliate-program-row`
    จาก `GET /affiliate/me/programs` แสดงชื่อ, อัตรา, วันที่, ป้าย active/upcoming, `announce_text`), Earnings (`/affiliate/earnings`: ยอดรวมต่อสถานะจาก `GET /affiliate/me/earnings`
    ใน `affiliate-earnings-pending|approved|paid|reversed` เป็น ฿ — (แก้ตาม review #152) API รวมยอด `GROUP BY status` (`summarizeCommissionEntries`) จึงคืนแถว `reversed`
    **แยก** เป็นยอดติดลบ และ `markPayoutPaid` เปลี่ยนเฉพาะ `approved → paid` (reversed ไม่ย้ายสถานะ) → แสดงแถว `affiliate-earnings-reversed` ตามค่าที่ API ให้ (ติดลบ, ข้อความไทยอธิบายว่าเป็นยอด
    ที่ถูกหักจากการยกเลิก/คืนเงิน) แยกจากสามสถานะ **(แก้รอบ 40 — owner 2026-11-21: `pending` เป็นยอดสุทธิหลังหัก reversal ของ entry ที่ยัง pending และแถว reversed เหลือเฉพาะ reversal ของ entry ที่ approved/paid แล้ว — คำนวณใน API, กฎ 48b)**; storefront **ไม่**คำนวณหักลบหรือรวมยอดเอง (ไม่ทำคณิตเงินที่ storefront); สถานะที่ API ไม่คืนแถวแสดง ฿0), Payouts (`/affiliate/payouts`: แถว `affiliate-payout-row`
    จาก `GET /affiliate/me/payouts` แสดงงวด, ยอด, สถานะ, `paid_at` — ไม่มี `reference` ตาม Q14), Profile (`/affiliate/profile`: ชื่อ, อีเมล, code, `affiliate-default-link` =
    `{storefront}/r/{code}` พร้อมปุ่มคัดลอก, `affiliate-payout-info-status` จาก `has_payout_info` ตามกฎ 34); สิทธิ์ตาม Q6: route ที่ API ตอบ 403 (เช่น `suspended` เปิด Products/Programs,
    `pending` เปิดหน้าใดนอกจาก Profile) → แสดง `affiliate-status-notice` ข้อความไทยตามสถานะ ไม่ใช่หน้า error; ข้อความไทยตรงในโค้ด + path ใหม่ใน ESLint rule (ADR-014)
34. (รอบ 11, AF-13 — Q5) `GET /affiliate/me` คืน `has_payout_info = true` เมื่อ `payout_info` ไม่เป็น null และเป็น object ที่มีอย่างน้อย 1 key ไม่เช่นนั้น `false`; ยังไม่คืน key
    `payout_info` (กฎ 8) — คำนวณใน route/helper ของ portal ไม่เพิ่ม column
35. (รอบ 11 — planner ตัดสินกฎ 29d ตาม review #135) ยอดประมาณการบนการ์ด: (a) `rate_varies=false` → ราคาของ variant ที่ถูกที่สุด × อัตรา (กฎ 29d) และขึ้นต้น "ตั้งแต่" เมื่อ
    variant ของสินค้ามีราคาต่างกัน; (b) `rate_varies=true` → **ไม่แสดงตัวเลขยอดประมาณการ** (ไม่มี `affiliate-estimate`) แสดงเพียง "สูงสุด X%" (`affiliate-rate-varies`) — เพราะ API ไม่ส่ง
    อัตราต่อ variant ผลคูณราคาต่ำสุด × อัตราสูงสุดอาจไม่ตรงกับ variant ใดเลย (ตัวเลขที่ affiliate ได้ไม่จริง)
36. (รอบ 11, AF-8c — qa/review #135) (a) นับถอยหลังของ upcoming: เหลือ ≥ 24 ชั่วโมง → "เริ่มในอีก N วัน" โดย N = **ปัดลง** ของจำนวนวัน; < 24 ชั่วโมง → "เริ่มในอีก N ชั่วโมง"
    (N = ปัดขึ้นของชั่วโมง); < 1 ชั่วโมง → "เริ่มในอีกไม่ถึง 1 ชั่วโมง" (เดิมปัดขึ้นทั้งหมด เริ่มในไม่กี่ชั่วโมงแสดง "1 วัน"); (b) backend ไม่ตอบ/5xx ตอนโหลดหน้า portal → แสดง
    `affiliate-portal-error` ข้อความไทยพร้อมลิงก์ลองใหม่ ไม่ใช่หน้า error ของ Next (401 → redirect ไป login ของ portal ตามเดิม); (c) logout ลบ cookie token อย่างเดียว — ยอมรับใน v1
    (token เป็น JWT แบบ stateless Medusa ไม่มี revoke) ไม่มี task
37. (รอบ 11, AF-12a/b/c — owner 2026-10-27: admin UI ทำใน v1) หน้า admin "Affiliate" (ภาษาอังกฤษ, `src/admin/`) เขียนข้อมูลผ่าน admin API ของ AF-5/AF-9 เท่านั้น **ไม่แก้ backend**:
    ทุกปุ่ม submit/ยืนยัน disabled ระหว่างส่ง + in-flight guard ด้วย `createSingleFlight` ที่มีอยู่แล้ว (`src/admin/lib/single-flight.ts` ของ EV-9 พร้อม unit test) — ไม่เขียน guard ใหม่;
    instance ต้อง**คงที่ตลอดอายุ component** ตามวิธีในหัวไฟล์ (`const [submitOnce] = useState(createSingleFlight)`) ห้ามเรียก `createSingleFlight()` ใน body ของ render (เหตุที่ AF-6 #138
    เลิกใช้ เพราะถูกสร้างใหม่ทุก render) — `dblclick` = 1 request (บทเรียน CLAUDE.md); สำเร็จ → invalidate query แล้วแถวเปลี่ยนโดยไม่ reload; ล้ม → toast error (ข้อความจาก API) และ refetch รายการ
    (a) **Programs** (AF-12a; แก้ testid ปิดรอบ 26 ให้ตรงโค้ดหลัง ADM-8b/ADM-14): ปุ่ม "Create program" ใน `action` ของ `DataTable` (หาภายใน wrapper `affiliate-programs-table` — spec 08 กฎ 18) และ menuitem "Edit" ของ trigger `affiliate-program-row-actions` ต่อแถว เปิดฟอร์ม (`FocusModal`, ปุ่มบันทึก `affiliate-program-save`) field ตาม `AdminCreateAffiliateProgram`: name, starts_at, ends_at,
    commission_value (%), attribution_window_days (ค่าเริ่มต้น 7), hold_days (14), cap_per_order (ว่างได้), announce_text, status; scope = สวิตช์ `all` **หรือ** เลือก collection/category
    หลายตัวจาก admin API ของ Medusa (`GET /admin/collections`, `GET /admin/product-categories`); `variant_ids` แก้ใน UI ไม่ได้ใน v1 (owner Q16: แก้ผ่าน API) — แสดงจำนวน และ
    ฟอร์มส่ง `scope` ทั้งก้อนโดยคง `variant_ids` เดิมเสมอ (`updateAffiliatePrograms` แทนที่ JSON `scope` ทั้งก้อน) **รวมกรณีสลับเป็น `all`** (`all: true` คลุมทุกสินค้าอยู่แล้ว
    `variant_ids` ที่คงไว้ไม่เปลี่ยนผล และกลับมาใช้ได้เมื่อปิด `all`) — admin ล้าง `variant_ids` ได้ทาง API เท่านั้น; (รอบ 57, AF-31) เลือกสินค้ารายตัว (`product_ids`) ใน UI ได้ตามกฎ 55 — `variant_ids` ยังเป็นตาม Q16;
    ตัวเลือก status แสดงเฉพาะที่กฎ 20 อนุญาตจากสถานะปัจจุบัน; ฟอร์มตรวจ `ends_at > starts_at` ก่อนส่ง; menuitem "Delete" ของ `affiliate-program-row-actions` (ยืนยันด้วย `usePrompt`) มีเฉพาะแถว `draft`
    (b) **Affiliates** (AF-12b): ปุ่มตามสถานะ — `pending` → `affiliate-approve` (status `active`); `active` → `affiliate-suspend` (ยืนยันด้วย `usePrompt`); `suspended` → `affiliate-reactivate`;
    `affiliate-payout-info-edit` เปิด drawer ฟอร์มข้อมูลรับเงิน `bank_name`, `account_name`, `account_number` (owner Q18 2026-10-27: 3 ช่องนี้เท่านั้นใน v1; เก็บเป็น `payout_info` JSON;
    ปุ่ม Clear ส่ง `null`) — ค่าเต็มเห็นเฉพาะ admin (กฎ 8)
    (c) **Payouts** (AF-12c; แก้ testid ปิดรอบ 26): ปุ่ม "Create payout" ใน `action` ของ `DataTable` (หาภายใน wrapper `affiliate-payouts-table` — spec 08 กฎ 18) เปิดฟอร์ม (ปุ่มบันทึก `affiliate-payout-save`): เลือก affiliate สถานะ `active`/`suspended` — filter `status` ของ `GET /admin/affiliate/affiliates` รับค่าเดียว
    จึงยิง 2 ครั้ง (`?status=active` และ `?status=suspended`, `limit` ≤ 200) แล้วรวมผล ไม่แก้ validator, `period_from`/`period_to` ค่าเริ่มต้น =
    เดือนก่อนหน้าตามเวลาไทย `[วันที่ 1 00:00, วันที่ 1 ของเดือนนี้ 00:00)` Asia/Bangkok ส่งเป็น ISO (ตั้งแต่ ADM-9: ใช้ `DatePicker` และคำนวณตาม timezone ของเครื่องแอดมิน
    ซึ่งต้องตั้งเป็นเวลาไทย — ADR-018; e2e admin ตั้ง `timezoneId: "Asia/Bangkok"`); 400 (เช่นไม่มี entry/ยอดสุทธิ ≤ 0 ตาม Q8) → toast ไม่มีแถวใหม่; แถว `draft` มี
    menuitem "Mark paid" ของ trigger `affiliate-payout-row-actions` → กล่องยืนยันพร้อม input `reference` (`affiliate-payout-mark-paid-reference`) (แก้ถ้อยคำรอบ 12 ตาม AF-12c #176: `usePrompt` ไม่มีช่องกรอก จึงประกอบ `Prompt` ของ `@medusajs/ui` เองใน
    `mark-paid-prompt.tsx` — ตรงกับกฎ 37c ที่ถามใน AF-12c) (ไม่บังคับ; trim แล้วว่าง → **ไม่ส่ง key `reference`** เพราะ validator เป็น `min(1).optional()` — ส่ง `""` ได้ 400)
    → `POST /admin/affiliate/payouts/:id/mark-paid`; แถว `paid` แสดง `paid_at`, `reference` และไม่มี `affiliate-payout-row-actions`;
    ส่วนเพิ่มของ AC-26 จาก qa #138 (ปุ่มในจอที่ 1280px, ยกเลิกล้ม → refetch + toast) ถ้า #138 ยังไม่ครอบ ทำใน AF-12c
    (d) (ADR-018, owner 2026-10-28) ตั้งแต่ ADM-8b (แก้ถ้อยคำรอบ 12 ตาม nit #183 — ADM-8a ยังไม่ย้ายปุ่ม) ปุ่มต่อแถว (`affiliate-program-edit`/`-delete`, `affiliate-approve`/`-suspend`/`-reactivate`, `affiliate-payout-info-edit`,
    `affiliate-payout-mark-paid`/`-cancel`) ย้ายเข้า `ActionMenu` ของ dashboard — e2e ของ AC-26, AC-42..44 หา trigger ด้วย testid ระดับแถว แล้วหา menuitem ด้วย role + ชื่อ
    ตาม spec 08 กฎ 10; การกันกดซ้ำ (`createSingleFlight`) และ `usePrompt` คงเดิม
38. (รอบ 11, AF-14 — owner ตัดสิน Q17 2026-10-27) Ledger และ Payouts ของ admin แสดง**ชื่อ + อีเมล** ของ affiliate แทน `affiliate_id`: `GET /admin/affiliate/affiliates` รับ filter `id`
    (ค่าเดียวหรือ array `id[]`) เพิ่มใน `AdminListAffiliates` (route เดิมส่ง `req.filterableFields` ให้ `refetchEntities` อยู่แล้ว — ไม่เพิ่ม route, ไม่แก้ model/relation, ไม่มี migration);
    UI รวบ `affiliate_id` ที่ไม่ซ้ำของแถวในหน้าปัจจุบันแล้วยิง **1 request ต่อหน้า** (`fields=id,name,email`, `limit` = จำนวน id) — ไม่ดึง affiliate ทั้งหมดมาจับคู่; หาไม่เจอ → แสดง `affiliate_id`
39. (รอบ 12, AF-15 — review/qa #165 AF-12b) (a) validator ของ admin สำหรับ `payout_info` (สร้าง/แก้ affiliate) รับเฉพาะ `null` หรือ object `{ bank_name, account_name, account_number }`
    ครบ 3 ช่อง เป็น string ที่ trim แล้วไม่ว่าง และไม่มี key อื่น (`.strict()`) — อื่น → 400 `invalid_data` (ตาม owner Q18); `account_number` (owner Q20 = (ข) 2026-10-28) ตัด `-` และ
    ช่องว่างออกแล้วต้องเป็นตัวเลข 10–12 หลัก และเก็บค่าที่ตัดแล้ว — ฟอร์ม admin ตรวจแบบเดียวกันก่อนส่ง (แสดง `affiliate-payout-info-error`); (b) `POST /admin/affiliate/affiliates/:id`
    รับ `expected_status` (ไม่บังคับ) — ส่งมาและไม่ตรงสถานะปัจจุบัน → 409 code `AFFILIATE_STATUS_CHANGED` (กลไก PROMO-2) และไม่เปลี่ยนข้อมูล; การตรวจกับการอัปเดตต้อง atomic
    (conditional update หรือ Locking module — ไม่อ่านแล้วค่อยเขียนแยกโดยไม่มี lock); ปุ่ม approve/suspend/reactivate ของ AF-12b ส่ง `expected_status` = สถานะของแถวที่แสดงเสมอ
    ได้ 409 → toast + refetch; (c) ปุ่ม Clear ข้อมูลรับเงินยืนยันด้วย `usePrompt` ก่อนส่ง `null`; e2e ใช้ `expect.poll` แทน `waitForTimeout`
40. (รอบ 12, AF-N3 — review/qa #173 AF-8b, review #153/#174 AF-3c) portal และ static test: (a) Earnings ไม่ hardcode `"thb"` เป็น fallback ของสกุลเงิน — ใช้ `currency_code`
    ที่ API คืน และสถานะที่ไม่มีแถว (฿0 ตามกฎ 33) ใช้ค่าคงที่สกุลของร้านที่ประกาศที่เดียว; (b) ปุ่มคัดลอกลิงก์ของ Profile กับปุ่มแชร์ของ Products ใช้ component เดียว (ใช้ 2 ที่แล้ว);
    (c) `?page=` เกินจำนวนหน้าของ Programs/Payouts → แสดง `affiliate-page-out-of-range` ข้อความไทยพร้อมลิงก์ไปหน้าแรก ไม่ใช่ข้อความ "ยังไม่มี…"; (d) ยอดติดลบ (reversed) ใช้เครื่องหมาย
    `−` (U+2212); (e) static test ของกฎ 31: (31c) ตรวจว่า argument ที่ส่ง metadata ให้ `placeOrder(` เป็น expression ที่ไม่ใช่ `undefined` (ไม่ใช่แค่นับจำนวน argument), (31b) ตรวจลำดับ
    "sync ก่อน confirm" ภายในฟังก์ชันเดียวกันด้วย AST (ไม่เทียบตำแหน่งตัวอักษรของ source ทั้งไฟล์)
41. (รอบ 12, AF-16 — **owner ตัดสิน Q19 = (ข) 2026-10-28**) order ของ group buy ได้ค่าคอม affiliate ตามกฎเดิมทั้งหมด:
    (a) `joinGroupWorkflow` (GB-3, ขั้นสร้าง draft order ใน `workflows/group-buy/join-group.ts`) คัดลอก `cart.metadata.affiliate_token` (ถ้ามีและไม่ว่าง) ลง `metadata.affiliate_token` ของ draft order
    พร้อม key `group_buy_*` เดิม — ไม่ตรวจลายเซ็นตอน join (ตรวจตอน attribution ตามเดิม);
    (b) attribution (`workflows/affiliate/attribute-order.ts`) อ่าน token จาก `order.cart.metadata.affiliate_token` ก่อน ไม่มีจึงอ่าน `order.metadata.affiliate_token`;
    "ไม่มี" = `undefined`, `null`, ไม่ใช่ string หรือ string ที่ trim แล้วว่าง (แก้ถ้อยคำรอบ 13 ตาม review #197 — `??` ไม่ fallback เมื่อค่าเป็น `""`; ส่งมอบใน AF-17);
    (c) order ที่ `is_draft_order = true` → **ไม่ทำ attribution และไม่บันทึกอะไร** (หยุดเงียบ — attribution เกิดจาก `order.placed` ของการแปลงใน GB-5/GB-10 แทน; กันค่าคอมของ draft ที่ไม่ได้จ่าย/ถูกยกเลิก);
    (d) เวลาอ้างอิงกฎ 24 = `order.created_at` เดิม (= เวลาที่ join เพราะการแปลงไม่สร้าง order ใหม่ — builder ยืนยันใน 2.22.1 ถ้าไม่ใช่ให้หยุดรายงาน); ฐานคำนวณ = ยอดหลังส่วนลด `GB-*` ตามกฎ 3;
    (e) ไม่สร้าง cart/link ใหม่, ไม่แก้ AF-3b/กฎ 31 ฝั่ง checkout — จุด sync cookie ก่อน join เป็นของ GB-7 (spec 04 กฎข้อ 27)
42. (รอบ 19, AF-18 — qa #265 O-2; ตรวจโค้ดบน develop `028f353`) หน้า Profile ของ portal (`app/[countryCode]/(main)/affiliate/profile/page.tsx`) ที่ 375px ไม่ล้นแนวนอนแม้ค่ายาวไม่มีช่องว่าง:
    `<dl>` ใช้ `grid-cols-[max-content_minmax(0,1fr)]` (แทน `1fr` ที่ค่าต่ำสุดเป็น min-content) และ `<dd>` ตัดคำด้วย `break-words`/`[overflow-wrap:anywhere]`;
    `<dd>` ของอีเมลมี `data-testid="affiliate-profile-email"` (ใหม่ — สำหรับ test); ที่ ≥ 640px layout คงเดิม (ป้ายซ้าย ค่าขวา)
43. (รอบ 20, AF-19 — qa #277 D-1; ตรวจโค้ดบน develop `256aecd`) header ของ portal (`app/[countryCode]/(main)/affiliate/layout.tsx` ~32–34: `<p>{affiliate.name} · รหัสแนะนำ ...</p>`
    ใน `flex flex-wrap items-center justify-between`) ไม่ล้นแนวนอนแม้ชื่อละตินยาวไม่มีช่องว่าง (Chromium ตัดคำไทยเองได้ แต่ละตินไม่ได้): `<p>` เป็น flex item ที่หดได้ (`min-w-0`)
    และตัดคำ `[overflow-wrap:anywhere]` (หรือ `break-words` + `min-w-0` — เลือกใน PR ตามผลวัด); ชื่ออยู่ใน element ของตัวเอง `data-testid="affiliate-header-name"` (ใหม่ — สำหรับ test);
    ปุ่ม `affiliate-logout` อยู่ในจอเสมอ; ชื่อสั้นหน้าตาเหมือนเดิม (แถวเดียวกับปุ่มออกจากระบบ); มีผลทุกหน้าที่ใช้ layout นี้ (Products, Programs, Earnings, Payouts, Profile)
44. (รอบ 21, AF-20 — qa #286 O-1; ตรวจโค้ดบน develop `167faba`) header ของ portal (`app/[countryCode]/(main)/affiliate/layout.tsx:33–36`) ใช้ `[overflow-wrap:anywhere]` ทั้ง `<p>`
    และป้าย "รหัสแนะนำ" เป็น text ตรงใน `<p>` → ที่ 375 ป้ายถูกตัดเป็น "รหัส / แนะนำ" และ `affiliate-code` ถูกตัดที่ `-` (เป็นจุดตัดบรรทัดปกติของ browser):
    (a) ป้าย "รหัสแนะนำ" อยู่ใน element ของตัวเอง `data-testid="affiliate-code-label"` (ใหม่) ที่ `whitespace-nowrap` — ไม่ถูกตัดบรรทัดเสมอ;
    (b) `affiliate-code` ไม่ถูกตัดบรรทัด (รวมที่ `-`) เมื่อรหัสทั้งตัวกว้างไม่เกินความกว้างของบรรทัด — ขึ้นบรรทัดใหม่ทั้งก้อนแทน (เช่น `inline-block max-w-full` + ตัดคำได้เฉพาะเมื่อยาวเกินบรรทัด
    หรือ `whitespace-nowrap` ถ้าวัดแล้วรหัสยาวสุด 32 ตัว (กฎของ register `a-z`, `0-9`, `-`) ไม่ล้นที่ 375 — เลือกใน PR ตามผลวัด); ห้ามแทน `-` ด้วยอักขระอื่น (รหัสที่ผู้ใช้คัดลอกต้องตรงตัว);
    (c) ชื่อยังตัดคำได้ตามกฎ 43 — กฎ 43 และ AC-51 ต้องไม่ถอย (ไม่ล้นที่ 375/639, ปุ่มออกจากระบบอยู่ในจอ)
45. (รอบ 27, AF-21 — qa AF-M-02 บน develop `84b9e610`; ทำให้กฎ 14 + Q4 เป็นจริง) `POST /affiliate/register` ปฏิเสธ `code` ที่เป็นคำสงวน `admin, affiliate, store, auth, api, app, www, support, shop`:
    (a) ตรวจใน `PostAffiliateRegisterSchema` (`src/api/affiliate/validators.ts`) ระดับ field `code` — คง object schema ไว้เพราะ `zodValidator` ของ Medusa เรียก `.strict()`; เทียบแบบไม่สนตัวพิมพ์ (`code.toLowerCase()`);
    (b) `r` ของ Q4 ไม่อยู่ในรายการ เพราะ regex ของกฎ 14 บังคับ ≥ 3 ตัวอยู่แล้ว;
    (c) ตอบ 400 `invalid_data` ข้อความคงที่ `"This referral code is reserved"` ไม่ต่อค่าจาก input
        — **(แก้ปิดรอบ 41 ตาม CORE-84 #519)** พร้อม **code `AFFILIATE_CODE_RESERVED`** (`src/modules/affiliate/errors.ts`) จาก middleware `rejectReservedAffiliateCode` (`src/api/affiliate/middlewares.ts`) ที่อยู่**ก่อน** `validateAndTransformBody`
          (error ของ zod validator ไม่มี code) จึงไม่มีคำนำหน้า `Invalid request:` แล้ว; refine ใน `PostAffiliateRegisterSchema` คงไว้เป็นชั้นที่สอง (unit ของ AC-53 ตรวจ schema ตรง);
    (d) storefront: `affiliateRegister` (`lib/data/affiliate-portal.ts`) เรียกผ่าน `medusaFetch` (spec 01 กฎข้อ 140) แล้ว helper pure `affiliateRegisterError` (`lib/util/affiliate-register-error.ts`) **ตัดสินจาก code `AFFILIATE_CODE_RESERVED`**
        (แก้ปิดรอบ 41 — เดิมจับจากข้อความเพราะ `FetchError` ไม่มี `code`) แล้วแสดง "รหัสแนะนำนี้เป็นคำสงวน กรุณาเลือกรหัสอื่น" ที่ `affiliate-register-error`; error อื่นคงข้อความเดิม; contract test เทียบ code กับ `errors.ts` ของ backend;
    (e) ไม่ backfill: แถวและลิงก์ `/r/<code>` ที่มีอยู่แล้วทำงานต่อ; AF-M-03 ไม่อยู่ในกฎนี้ (ตัดสินรอบ 28 → กฎ 13/AC-15)
46. (ปิดรอบ 27, AF-22 — qa #334; ตามแนว spec 01 กฎข้อ 61/CORE-23b) ฟอร์มสมัครและเข้าสู่ระบบของ portal (`modules/affiliate/components/auth-forms/index.tsx`) ใช้ `<form action={...}>` ของ React 19 ซึ่ง reset ฟอร์มหลัง action แม้ล้ม → หลัง error ผู้ใช้ต้องกรอกใหม่หมด:
    (a) ทั้งสองฟอร์มใช้ `onSubmit={submitWithoutReset(action)}` (`lib/util/submit-without-reset.ts` ที่มีอยู่) แทน `action=` — หลัง error ทุกช่องคงค่าที่ผู้ใช้กรอก (รวมรหัสผ่าน) และ error แสดงที่ `affiliate-register-error`/`affiliate-login-error` ตามเดิม;
    (b) กันกดซ้ำ: ผูกกับสถานะของ action โดยตรงแทน `useFormStatus` ของ `SubmitButton` (ซึ่งเห็น pending ของ submit แบบนี้ได้ก็ต่อเมื่อ React เริ่ม host transition ให้ — เงื่อนไขภายในของ React DOM: `preventDefault()` + transition ใน event เดียวกัน) → ปุ่ม `affiliate-register-submit`/`affiliate-login-submit` disabled + loading จากค่าที่สามของ `useActionState` (เพิ่ม prop เลือกได้ให้ `SubmitButton` หรือใช้ `Button` ของ `@medusajs/ui` ตรงๆ — ไม่เขียน helper ใหม่);
    (c) สำเร็จแล้ว redirect เข้า portal ตามเดิม; ไม่เปลี่ยนข้อความ, `data-testid`, validation ฝั่ง browser (`pattern`, `required`)
47. (รอบ 30, AF-23 — nit review #347; test-only) test ของ AC-15 (body ของ `POST /affiliate/register` มี `email` → 400) ต้องยืนยันด้วยว่า auth identity ของ token นั้น**ไม่ถูกผูก** affiliate (`app_metadata.affiliate_id` ไม่ถูกตั้ง) ไม่ใช่แค่กรองแถว affiliate ด้วย email — กันกรณี route สร้างแถวด้วย email อื่นแล้วผูก identity

## Acceptance criteria
- AC-1 เมื่อมีโปรแกรม P ที่ active (10%, สินค้าทั้งหมด, ช่วงเวลาวันนี้) และผู้ซื้อ click
  `/r/ann` แล้วสั่งซื้อ ฿1,000 (ไม่รวมค่าจัดส่ง/ภาษี) ภายในช่วงเวลา แล้วต้องมี entry สถานะ pending จำนวน ฿100 สำหรับ Ann
- AC-2 เมื่อไม่มีโปรแกรม active ณ เวลาสั่งซื้อ flow เดียวกัน → บันทึก attribution ที่ `program_id = null` แต่ **ไม่มี** entry
- AC-3 เมื่อ click เมื่อ 10 วันก่อนและ `attribution_window_days=7` → ไม่มี attribution
- AC-4 เมื่อขอบเขตโปรแกรม = collection C, order มี 1 รายการใน C (฿500) และ 1 รายการที่ไม่อยู่ใน C → entry ฿50
- AC-5 เมื่อมี refund เต็มจำนวนหลังสร้าง entry → มี entry `reversed` จำนวน −฿100 และ `matures_at = null`; ยอดสุทธิ 0
- AC-6 เมื่อ `hold_days=14` entry จะเป็น `approved` หลังผ่านไป 14 วันเท่านั้น (job ที่ควบคุมเวลาได้)
- AC-7 Admin สร้าง payout ให้ Ann สำหรับเดือนที่แล้ว → รวม entry ที่ approved; ทำเครื่องหมายจ่ายแล้ว → entry เป็น `paid`
- AC-8 order ที่อีเมลลูกค้าตรงกับอีเมลของ affiliate (ต่างกันแค่ตัวพิมพ์/ช่องว่าง) → ไม่มี entry
- AC-12 affiliate สามารถ register และ login ที่ `/auth/affiliate/emailpass` ได้โดยไม่ต้องมี
  customer account; customer session ไม่สามารถเข้าถึง `/affiliate/me` ได้ (401)
- AC-9 Affiliate portal แสดงหน้า Products พร้อมแท็บ `affiliate-tab-earning` และ `affiliate-tab-upcoming` (ข้อความมีอักษรไทย) แต่ละการ์ด
  มี % ค่าคอมมิชชันและวันที่ และปุ่ม `affiliate-share-button` คัดลอกลิงก์รายสินค้าได้ (screenshots)
- AC-13 เมื่อโปรแกรม P2 ถูก published โดย `starts_at` เป็นวันพรุ่งนี้ (ขอบเขต: collection C) แล้ว
  `GET /affiliate/products?status=upcoming` ต้องแสดงสินค้าใน C พร้อมอัตราและวันเริ่มของ P2
  และ `status=active` ต้องไม่แสดง; สินค้าของโปรแกรม draft ต้องไม่แสดงในทั้งสองแบบ
- AC-14 ผู้ซื้อที่ click ลิงก์แชร์สินค้า upcoming วันนี้และสั่งซื้อพรุ่งนี้หลัง
  `starts_at` (ภายใน attribution window) ทำให้ได้ค่าคอมมิชชัน; สั่งซื้อวันนี้ไม่ได้ค่าคอมมิชชัน
- AC-10 การส่ง event `order.placed` ซ้ำ (รวมกรณีส่งพร้อมกัน 2 ครั้ง) → มี attribution 1 แถวและชุด entry เพียงชุดเดียว
- AC-11 เมื่อ cart metadata มี `affiliate_token` ที่ถูกปลอมแปลง/ดัดแปลง เมื่อสั่งซื้อแล้ว
  ต้องไม่มีการสร้าง attribution และ entry และมีการ log event นั้น
- AC-15 (แก้รอบ 28 — AF-M-03, กฎ 13) เมื่อ `POST /affiliate/register` ด้วย body `{ name, code, email: "other@x.com" }` และ token ของ identity `ann@x.com`
  → 400 `invalid_data` ข้อความมี `Unrecognized fields: 'email'` และไม่มีแถว affiliate ของ identity นั้น (`query.graph`); body `{ name, code }` (ไม่มี `email`)
  → 200 และ `affiliate.email = "ann@x.com"`; code ที่ไม่ตรง slug (เช่น `"A b"`, 2 ตัว, 33 ตัว) → 400; code ซ้ำ → error และไม่มีแถวใหม่
- AC-16 response ของ `POST /affiliate/register` และ `GET /affiliate/me` ไม่มี key `payout_info` แม้ affiliate มีค่านี้
- AC-17 เมื่อโปรแกรม P มี `status = ended` แต่เวลาสั่งซื้ออยู่ใน `[starts_at, ends_at)` → attribution `program_id = null`
  และไม่มี entry; สั่งซื้อที่ `t = ends_at` พอดีของโปรแกรม published → ไม่มี entry
- AC-18 ทุก route ใต้ `/affiliate/*` ยกเว้น `/affiliate/register` ตอบ 401 เมื่อไม่มี token หรือใช้ token ของ customer
- AC-19 (AF-9) ยกเลิก payout `draft` ของ Ann → payout ไม่อยู่ในรายการ, entry ใน `entry_ids` ยังเป็น `approved`; สร้าง payout ใหม่
  ช่วงเดียวกัน → ได้ entry ชุดเดิมและยอดเท่าเดิม; ยกเลิก payout `paid` → 400 และ payout/entry ไม่เปลี่ยน
- AC-20 (AF-9, กฎ 19) entry `approved` ที่ `created_at` อยู่ก่อน `period_from` และยังไม่อยู่ใน payout ใด ถูกรวมใน payout รอบ
  `[period_from, period_to)`; entry ที่ `created_at >= period_to` ไม่ถูกรวม; entry ที่อยู่ใน payout อื่นแล้วไม่ถูกรวม
- AC-21 (AF-3b, กฎ 23) Given โปรแกรม active และลูกค้า click `/r/ann` แล้ว add to cart When click `/r/bob` (cookie เปลี่ยน) แล้ว checkout ทันทีโดยไม่ add
  เพิ่ม Then `cart.metadata.affiliate_token` ตอน complete เป็นของ Bob และ attribution ของ order เป็นของ Bob (e2e); ~~Given cookie ไม่เปลี่ยน Then ไม่มี
  `POST /store/carts/:id` เพื่อ sync (e2e นับ request)~~ (แก้รอบ 10 ตาม #119 — POST มาจาก Next server e2e นับไม่ได้) Given unit ของ `syncAffiliateBefore` (mock SDK) ที่ cookie
  เท่ากับ `cart.metadata.affiliate_token` Then ไม่เรียก update cart; ค่าต่าง → เรียก 1 ครั้งก่อน step ที่ห่อ (unit Vitest — ส่งมอบใน #119)
- AC-22 (AF-3b, กฎ 23) Given unit test ของ action add-to-cart ใน `lib/data/cart.ts` (mock SDK) When เพิ่มสินค้าโดยมี cookie `aff` Then จำนวนครั้งที่เรียก
  retrieve cart เท่ากับก่อน AF-2 (ไม่มี round-trip `GET /store/carts/:id` เพิ่ม) และ metadata ถูกตั้งเมื่อค่าต่าง (unit Vitest)
- AC-23 (กฎ 24 — logic ส่งมอบใน AF-3 #77 พร้อม unit test แล้ว; **integration test นี้ทำใน AF-4**) Given โปรแกรม P1 active (15%, `attribution_window_days=7`) และ
  P2 active (10%, `attribution_window_days=14`) ครอบสินค้าเดียวกัน, click เมื่อ 10 วันก่อน `order.created_at` Then มี attribution `program_id = P2` และ entry คิดที่ 10%
  (P1 ไม่นับเพราะ window ไม่คลุม click); Given ไม่มีโปรแกรม active, click 20 วันก่อน Then attribution
  `program_id = null` ไม่มี entry; click 31 วันก่อน Then ไม่มี attribution (integration)
- AC-24 (กฎ 24 — integration test ทำใน AF-4 เหมือน AC-23) Given click 6 วันก่อน `order.created_at` (`attribution_window_days=7`) When subscriber ประมวลผล event ช้าไป 3 วัน (ควบคุมเวลาใน test)
  Then ยังมี attribution และ entry (ใช้ `order.created_at` ไม่ใช่เวลาประมวลผล) (integration)
- AC-25 (AF-4, กฎ 26) Given `cap_per_order=฿60`, อัตรา 10%, order มี line L1 (`created_at` ก่อน, ฐาน ฿500) และ L2 (ฐาน ฿500) โดย input ส่ง L2 มาก่อน L1
  Then entry ของ L1 = ฿50 และ L2 = ฿10; สลับลำดับ input อีกแบบ ได้ผลเหมือนเดิม; `created_at` เท่ากัน → ตัดสินด้วย `id` (unit ของฟังก์ชันเรียง/วางแผน)
- AC-26 (AF-6) Given payout `draft` และ payout `paid` ของ Ann When admin เปิดแท็บ Payouts Then เฉพาะแถว `draft` มี `affiliate-payout-cancel`; When กด
  (หรือ `dblclick`) แล้วยืนยัน Then มี request ยกเลิก 1 ครั้งและแถวหายไปโดยไม่ reload; When กดแล้วยกเลิกกล่องยืนยัน Then ไม่มี request (e2e admin)
- AC-27 (AF-9b, กฎ 25) Given Ann มี entry `approved` 3 รายการและ payout `draft` D When cancel D โดย inject ให้ step **หลัง** soft-delete ล้ม (compensation restore D)
  และระหว่างที่ cancel ถือ lock อยู่ (เช่น step ที่ inject รอ signal ของ test) ยิง create payout ช่วงเดียวกันของ Ann Then create รอจน cancel ปล่อย lock, D ถูก restore
  และ create ได้ 400/ไม่มี payout ใหม่ หรือได้ payout ที่ไม่มี entry ซ้ำกับ D — **ไม่มี entry ใดอยู่ใน `entry_ids` ของ payout ที่ยังไม่ถูกลบมากกว่า 1 ตัว**; และ unit/spy
  ยืนยันว่า cancel ขอ lock key `affiliate-payout:<affiliate_id>` และ `affiliate-payout-paid:<payout_id>` ตามลำดับของกฎ 25; When `DELETE` route ยกเลิก payout โดยไม่มี
  token admin Then 401 และ payout ไม่เปลี่ยน (integration http)
- AC-28 (กฎ 19 แก้ 2026-10-26) Given Ann มี line L1: entry E1 `pending` ฿100 + reversed R1 −฿100 (refund เต็มก่อนครบ hold) และ line L2: entry E2 `approved` ฿50
  + reversed R2 −฿20 (ทั้งหมด `created_at < period_to`) When สร้าง payout Then `entry_ids` = {E2, R2}, ยอด ฿30 และ**ไม่มี** R1; Given line L3: E3 `pending` ฿100 +
  reversed R3 −฿40 When สร้าง payout ก่อน E3 ครบ hold Then ไม่มี E3/R3; When maturity job approve E3 แล้วสร้าง payout รอบถัดไป Then มี E3 และ R3 (฿60);
  Given ต้นทาง `paid` แล้วมี reversed ใหม่ Then reversed นั้นเข้า payout ถัดไป (integration http)
- AC-29 (กฎ 27) Given order O ที่มี `affiliate_token` ถูกต้องและโปรแกรม active When order O ถูก cancel **ก่อน** subscriber `order.placed` ประมวลผล (ควบคุมลำดับใน test)
  Then ไม่มี attribution และไม่มี entry ของ O; Given ยิง attribution กับ cancel ของ O พร้อมกัน Then ผลรวม entry + reversal ของ O = 0 และไม่มี entry `pending` ของ O ที่ไม่มี reversal;
  unit/spy ยืนยันว่าทั้งสองทางขอ lock `affiliate-attribution:<order_id>` (integration)
- AC-30 (กฎ 28c) Given entry ของ line L (qty 4) ฿100 When return รับของคืน 1 ชิ้น Then reversal −฿25; When รับคืนอีก 3 ชิ้น Then reversal −฿75 และยอดสุทธิของ L = 0;
  Given entry ฿100, qty 3, รับคืน 1 Then −฿33.33 (half-up); Given entry ฿100, qty 4 When return มี received 1 + dismissed 1 Then reversal −฿50
  (integration + unit ของฟังก์ชันคำนวณ)
- AC-31 (กฎ 28b, 28d) Given order ที่มี entry When admin refund บางส่วน (ไม่สร้าง return) Then ไม่มี reversal; When refund ส่วนที่เหลือจนครบ (`isOrderFullyRefunded` = true)
  Then มี reversal ของยอดสุทธิที่เหลือทุก line และยอดสุทธิของ order = 0; refund ซ้ำ/event ซ้ำ Then ไม่มี reversal เพิ่ม (integration)
- AC-32 (AF-7 #110, owner 2026-10-27) Given Ann (`active`) มี payout 3 รายการ และ Bob มี payout 1 รายการ When Ann `GET /affiliate/me/payouts` Then 200 มี 3 รายการ
  เรียงใหม่สุดก่อน **ทุกรายการมี `affiliate_id` = Ann** และไม่มี key `entry_ids`; `?limit=2` → 2 รายการ, `count=3`; `?limit=101` → 400; ไม่ส่ง `limit` → `limit=50`;
  Ann `suspended` → 200; Ann `pending` → 403; ไม่มี token หรือ token customer → 401; `POST`/`DELETE` ที่ path นี้ไม่มี route (404) (integration http — ส่งมอบใน #110)
  — ส่วน "ไม่มี key `reference`" (owner 2026-10-27) **ส่งมอบใน AF-7b** (ไม่ใช่เงื่อนไขของ #110)
- AC-33 (AF-7 #110) Given โปรแกรม published 3 ตัว When `GET /affiliate/me/programs?limit=2` Then 2 รายการ, `count=3`; `?limit=101` → 400; ค่าเริ่มต้น `limit=50` (integration http)
- AC-34 (AF-7b, กฎ 29) Given สินค้า X อยู่ในโปรแกรม active P1 (10%, starts เมื่อวาน) และ P2 (15%, starts เมื่อ 3 วันก่อน) และ P3 (15%, starts วันนี้) When `GET /affiliate/products?status=active`
  Then X ปรากฏ**ครั้งเดียว** อัตรา 15% ของ P3 (เสมอกันเลือก `starts_at` ล่าสุด) และ `count` นับ X หนึ่งครั้ง; Given X อยู่ใน upcoming U1 (starts พรุ่งนี้ 5%) และ U2 (starts มะรืน 20%)
  When `status=upcoming` Then X ครั้งเดียวกับ U1; Given variant X1 อยู่ใน P1 (10%) อย่างเดียวและ X2 อยู่ใน P2 (15%) Then อัตรา 15% และ `rate_varies=true` (integration http)
- AC-35 (AF-8, กฎ 29) Given ข้อมูลของ AC-34 When affiliate เปิดแท็บ `affiliate-tab-earning` Then มีการ์ด `affiliate-product-card` ของ X 1 ใบ แสดง 15% และยอดประมาณการตามกฎ 29d;
  สินค้า `rate_varies=true` แสดงข้อความ "สูงสุด" (มีอักษรไทย, หาด้วย test id `affiliate-rate-varies`) (e2e)
- AC-36 (AF-10, กฎ 30) Given entry `pending` ของ order O ที่ครบ `matures_at` และ O ถูก cancel โดยไม่มี reversal (จำลอง event หาย: ปิด subscriber ใน test) When maturity job รัน
  Then entry ไม่เป็น `approved`, มี reversal เท่ายอดสุทธิ, ยอดสุทธิของ O = 0 และมี log warn `affiliate_cancel_reconciled`; รัน job ซ้ำ Then ไม่มี reversal เพิ่ม;
  order ที่ไม่ถูก cancel ยัง approve ตามเดิม (AC-6 ผ่าน) (integration)
- AC-37 (AF-3c, กฎ 31) Given source ใต้ `apps/storefront/src/modules/checkout/components/` When static test (Vitest, ตรวจด้วย AST ของ TypeScript — ไม่ตัด source ด้วย `indexOf`)
  ตรวจเงื่อนไข (a)–(c) ของกฎ 31 Then ผ่านบน develop; positive control (fixture ใน test): `stripe.confirmPayment(...)` นอก `syncAffiliateBefore`, ฟังก์ชันที่เรียก
  `confirmPromptPayPayment` โดยไม่มี sync ก่อน, `placeOrder(cart.id)` ที่ไม่ส่ง metadata — แต่ละกรณีทำให้ test ล้ม; allow-list ของการ poll มีเหตุผลกำกับทุกแถว (unit Vitest)
- AC-38 (AF-N2, กฎ 32) Given entry `pending` ครบ `matures_at` ของ order O และ test ถือ lock `affiliate-attribution:O` ค้างไว้ When maturity job รัน Then job จบภายใน 10 วินาที, entry ยัง `pending`,
  มี log warn `affiliate_maturity_lock_skipped` ที่มี O; When ปล่อย lock แล้วรัน job อีกครั้ง Then entry ถูกประมวลผลตามกฎ 30/Q8; Given order canceled ที่ยอดสุทธิ = 0 Then log info
  `affiliate_cancel_reconcile_noop` และไม่มี reversal ใหม่; spy logger: ไม่มีบรรทัดระดับ error ที่มีคำว่า `failed` ระหว่าง workflow reversal ยัง retry; `pnpm typecheck` ผ่านและ
  `src/api/affiliate/products/route.ts` ไม่มี `Record<string, unknown>` (grep) (integration + unit)
- AC-39 (AF-13, กฎ 34) Given Ann มี `payout_info = { bank_name: "x" }` When `GET /affiliate/me` Then `has_payout_info = true` และไม่มี key `payout_info`; Given `payout_info = null` หรือ `{}`
  Then `has_payout_info = false`; AC-16 ยังผ่าน (integration http)
- AC-40 (AF-8b, กฎ 33) Given Ann (`active`) มีโปรแกรม published active 1 + upcoming 1, entry pending ฿30 / approved ฿50 / paid ฿100 และ reversed −฿20 (reversal ของ line ที่ approved)
  และ payout `paid` ที่มี `reference = "TRX-AC40"` When เปิด แต่ละหน้าผ่าน `affiliate-nav-*` Then Programs มี `affiliate-program-row` 2 แถว; Earnings แสดง `affiliate-earnings-pending` ฿30,
  `affiliate-earnings-approved` ฿50, `affiliate-earnings-paid` ฿100 และ `affiliate-earnings-reversed` −฿20 (ตรงกับแถวของ `GET /affiliate/me/earnings` ทีละสถานะ — approved **ไม่**แสดง ฿30);
  Given ไม่มี entry สถานะ reversed Then `affiliate-earnings-reversed` แสดง ฿0;
  Payouts มี `affiliate-payout-row` 1 แถวและ textContent ของหน้าไม่มี `TRX-AC40`; Profile มี `affiliate-default-link` ลงท้าย `/r/<code ของ Ann>` และ `affiliate-payout-info-status` มีอักษรไทย;
  ทุกหน้ามีอักษรไทย; Given Bob `suspended` When เปิด `/th/affiliate` และ Programs Then เห็น `affiliate-status-notice` มีอักษรไทยและ HTTP status < 500; Earnings/Payouts ของ Bob เปิดได้ (e2e)
- AC-41 (AF-8c, กฎ 35, 36) unit (Vitest) ของฟังก์ชันนับถอยหลัง (ควบคุม `now`): เหลือ 3 ชั่วโมง → มี "ชั่วโมง" ไม่มี "วัน"; 30 นาที → "ไม่ถึง 1 ชั่วโมง"; 49 ชั่วโมง → "2 วัน"; การ์ดที่ `rate_varies=true`
  → ไม่มี `affiliate-estimate` แต่มี `affiliate-rate-varies`; `rate_varies=false` ที่ variant ราคา 100/200 อัตรา 10% → `affiliate-estimate` แสดง ฿10 และมี "ตั้งแต่"; data function ของ portal เมื่อ
  fetch ล้มแบบ network/5xx → หน้า render `affiliate-portal-error` (unit ของ component/หน้า ด้วย mock) (unit Vitest)
- AC-42 (AF-12a, กฎ 37a; แก้ testid ปิดรอบ 26) e2e admin (helper ของ OPS-11): When กรอกฟอร์มจากปุ่ม `getByTestId("affiliate-programs-table").getByRole("button", { name: "Create program" })` แล้ว `dblclick` `affiliate-program-save` Then มี `POST /admin/affiliate/programs` **1 ครั้ง** และแถวใหม่สถานะ
  `draft` ปรากฏโดยไม่ reload; When แก้ `commission_value` ผ่าน menuitem "Edit" ของ `affiliate-program-row-actions` Then `GET /admin/affiliate/programs/:id` ได้ค่าใหม่และ `scope.variant_ids` เดิมไม่เปลี่ยน (ตั้งผ่าน API ใน setup);
  Given โปรแกรม `published` Then ตัวเลือก status ไม่มี `draft` และเมนูของแถวไม่มี menuitem "Delete"; Given `draft` When กด menuitem "Delete" แล้วยกเลิก prompt Then ไม่มี `DELETE`;
  ยืนยัน Then แถวหาย; When `ends_at` ก่อน `starts_at` Then ปุ่ม Save ส่งไม่ได้หรือเห็น error และไม่มี `POST` (e2e admin)
- AC-43 (AF-12b, กฎ 37b) Given affiliate `pending` When `dblclick` `affiliate-approve` Then มี `POST /admin/affiliate/affiliates/:id` 1 ครั้งด้วย `status: "active"` และ badge เป็น `active` โดยไม่ reload;
  When `affiliate-suspend` แล้วยกเลิก prompt Then ไม่มี request; ยืนยัน Then `suspended` และมี `affiliate-reactivate`; When บันทึกข้อมูลรับเงิน 3 field Then `GET /admin/affiliate/affiliates/:id`
  มี `payout_info` ตรงกัน; When Clear Then `payout_info = null` (e2e admin)
- AC-44 (AF-12c, กฎ 37c; แก้ testid ปิดรอบ 26) Given Ann มี entry `approved` ใน "เดือนก่อน" (ตั้ง `created_at` ใน setup) When เปิดฟอร์มจากปุ่ม `getByTestId("affiliate-payouts-table").getByRole("button", { name: "Create payout" })` Then ช่วงวันที่ค่าเริ่มต้นคือเดือนก่อนตามเวลาไทย (browser `timezoneId: "Asia/Bangkok"` — ADR-018);
  When เลือก Ann แล้ว `dblclick` `affiliate-payout-save` Then `POST /admin/affiliate/payouts` 1 ครั้งและแถว `draft` ใหม่แสดงยอดรวม; Given affiliate ที่ไม่มี entry Then เห็น toast error และไม่มีแถวใหม่;
  When menuitem "Mark paid" ของ `affiliate-payout-row-actions` ใส่ reference `TRX-AC44` (`affiliate-payout-mark-paid-reference`) แล้วยืนยัน (`affiliate-payout-mark-paid-confirm`) Then แถวเป็น `paid` แสดง `TRX-AC44`, ไม่มี `affiliate-payout-row-actions` และ `GET /admin/affiliate/entries?status=paid`
  มี entry ของ payout นั้นครบ; When ยกเลิก prompt mark paid Then ไม่มี request; When mark paid โดยเว้น reference ว่าง (หรือมีแต่ช่องว่าง) Then body ของ request ไม่มี key `reference`
  และได้ 200; Given affiliate `active` 1 และ `suspended` 1 Then ตัวเลือก affiliate ในฟอร์มมีทั้งสองคนและไม่มีคนที่ `pending`; AC-26 ยังผ่าน (e2e admin)
- AC-45 (AF-14, กฎ 38) Given affiliate A, B, C When `GET /admin/affiliate/affiliates?id[]=A&id[]=B` Then ได้ A และ B เท่านั้น (`count=2`); `?id=A` → A; ไม่มี token admin → 401
  (integration http); Given entry ของ A และ payout ของ B When เปิดแท็บ Ledger และ Payouts Then คอลัมน์ Affiliate แสดงชื่อและอีเมลของเจ้าของแถว (ไม่ใช่ `aff_…`) และต่อหน้าของตารางมี
  `GET /admin/affiliate/affiliates?id[]=…` **1 ครั้ง** (นับด้วย `page.on("request")`); affiliate ที่หาไม่เจอแสดง `affiliate_id` เดิม (e2e admin)
- AC-46 (AF-15, กฎ 39) integration: `payout_info` = `{ bank_name: "K", account_name: "A", account_number: "123-4-56789-0" }` → 200 และเก็บ `account_number = "1234567890"`;
  `account_number` 9 หลัก, 13 หลัก หรือมีตัวอักษร → 400; มี key เกิน (`promptpay_id`), ขาดช่อง หรือค่าว่างหลัง trim → 400;
  `null` → 200; Given affiliate `suspended` When `POST /admin/affiliate/affiliates/:id` `{ status: "active", expected_status: "pending" }` Then 409 `{ type: "conflict", code: "AFFILIATE_STATUS_CHANGED" }`
  และสถานะยัง `suspended`; ไม่ส่ง `expected_status` → พฤติกรรมเดิม (integration http); e2e admin: แท็บอื่นระงับ affiliate แล้วหน้าเดิมกด approve → toast + แถวแสดง `suspended` หลัง refetch;
  กด Clear ข้อมูลรับเงินแล้วยกเลิก prompt → ไม่มี request; grep: e2e ของ AF-12b ไม่มี `waitForTimeout`
- AC-47 (AF-N3, กฎ 40) unit (Vitest): component Earnings ไม่มี literal `"thb"` (static) และแสดงสกุลตาม `currency_code` ของ response ที่ mock; ยอด reversed ขึ้นต้นด้วย `−` (U+2212);
  e2e: `/th/affiliate/payouts?page=99` → เห็น `affiliate-page-out-of-range` มีอักษรไทย; static: ปุ่มคัดลอก/แชร์ import component เดียวกัน; static test ของกฎ 31 ล้มกับ fixture
  `placeOrder(id, undefined)` และ fixture ที่ `syncAffiliateBefore` อยู่ในฟังก์ชันอื่นที่ประกาศก่อน (positive control ใน evidence)
- AC-48 (AF-16, กฎ 41) Given โปรแกรม P active 10% และ cart ของ A มี `metadata.affiliate_token` ที่ถูกต้องของ Ann When A join กลุ่ม Then draft order มี `metadata.affiliate_token` เท่ากับของ cart
  และ `group_buy_membership_id`; When รัน workflow attribution กับ draft order (หรือ event ของการสร้าง draft ถ้ามี) Then ไม่มี `AffiliateAttribution`/entry ของ order นั้น; When กลุ่มสำเร็จ ชำระ
  และแปลง (GB-5, mock provider) Then มี attribution 1 รายการ และ entry ยอด = 10% ของ `subtotal − discount_subtotal` ของ line หลังส่วนลด `GB-*` (เทียบ `MathBN`); Given cart ไม่มี token Then draft order
  ไม่มี key `affiliate_token` และหลังแปลงไม่มี attribution; Given token ของ Ann และอีเมล order = อีเมลของ Ann Then ไม่มี entry (กฎ 12); AC-1, AC-10 เดิมยังผ่าน (integration http)
- AC-49 (AF-17, กฎ 41b — รอบ 13, review #197) unit ของฟังก์ชันเลือก token (แยกเป็น pure function ใน `attribute-order.ts` หรือ helper ข้างไฟล์): cart `""` + order `T` → `T`; cart `"  "` + order `T` → `T`;
  cart `T1` + order `T2` → `T1`; cart ไม่มี + order `""` → ไม่มี token (หยุดเงียบตามเดิม); cart `123` (ไม่ใช่ string) + order `T` → `T`; integration: Given order ที่แปลงจาก draft ซึ่ง cart มี
  `metadata.affiliate_token = ""` และ draft order มี token ที่ถูกต้องของ Ann Then มี attribution 1 รายการของ Ann; AC-48 ยังผ่าน (unit jest + integration http)
- AC-50 (AF-18, กฎ 42) e2e 375×812: Given affiliate `active` ที่อีเมลยาว ≥ 40 ตัวไม่มีช่องว่าง (ตั้งตอน register ใน setup) When เปิด `/th/affiliate/profile` (รอ `affiliate-profile-page`)
  Then `document.documentElement.scrollWidth ≤ 375`, ขอบขวาของ `affiliate-profile-email` (`getBoundingClientRect().right`) ≤ 375 และ `textContent` ของมันเท่ากับอีเมลที่สมัคร (เทียบค่าจาก setup);
  ตรวจซ้ำ 5 รอบ (`--repeat-each=5`) ผ่านทุกรอบ (qa พบ 2/9 รอบ); ที่ 1280: top ของ `<dt>` ป้ายอีเมลกับ `affiliate-profile-email` ต่างกัน ≤ 2px (ยังอยู่แถวเดียวกัน);
  e2e เดิมของ AC-40 (Profile) และ spec 01 AC-124/AC-131 (`affiliate-default-link-*`) ผ่านโดยไม่แก้ locator (e2e)
- AC-51 (AF-19, กฎ 43) e2e ที่ 375×812 และ 639×812: Given affiliate `active` ชื่อ `"AF19"` + `"N".repeat(72)` (ละติน 76 ตัวไม่มีช่องว่าง ตั้งตอน register ใน setup) — **หมายเหตุ KYC-6c2 (2026-12-21)**: spec 13 กฎ 2 ห้ามตัวเลขในชื่อ/นามสกุลและจำกัดช่องละ 50 ตัว ชื่อนี้สร้างผ่านการสมัครไม่ได้แล้ว → e2e ใช้ชื่อ `"W".repeat(50)` + นามสกุล `"Long"` (≈ 750px ยังล้นทั้ง 375/639 ถ้าไม่ตัดคำ — red ยืนยันโดยถอด class กันล้น: `docs/evidence/affiliate-payee/KYC-6c2-tests.txt`)
  When เปิดแต่ละหน้า `/th/affiliate`, `/th/affiliate/programs`, `/th/affiliate/earnings`, `/th/affiliate/payouts`, `/th/affiliate/profile`
  Then `document.documentElement.scrollWidth ≤ viewport`, `affiliate-header-name` มี `getBoundingClientRect().right ≤ viewport` และ `textContent` เท่ากับชื่อที่สมัคร (เทียบค่าจาก setup),
  `affiliate-code` และ `affiliate-logout` visible และขอบขวา ≤ viewport; ที่ 1280 ชื่อสั้น (≤ 20 ตัว): y-center ของ `affiliate-header-name` กับ `affiliate-logout` ต่างกัน < 5px (แถวเดียวกัน);
  `--repeat-each=3` ผ่านทุกรอบ; AC-50 และ e2e เดิมของ `affiliate-portal*` ผ่านโดยไม่แก้ locator (e2e)
- AC-52 (AF-20, กฎ 44) e2e ที่ 375×812 และ 639×812 (ต่อจาก `e2e/affiliate-header-overflow.spec.ts`): Given affiliate `active` ชื่อ `"AF20"` + `"N".repeat(72)` และรหัสแนะนำยาว 32 ตัว (**หมายเหตุ KYC-6c2**: ตามกฎ 2 ของ spec 13 e2e ใช้ชื่อ `"Aftwenty"` + `"N".repeat(42)` นามสกุล `"N".repeat(28)` — ความยาวที่รหัสตกขอบบรรทัดทั้ง 375/639 ถ้าไม่มี class กันตัด; red ยืนยันใน `KYC-6c2-tests.txt`)
  ที่มี `-` หลายตัว (สร้างใน setup ให้ไม่ซ้ำ เช่น `af20-<timestamp>-` เติมด้วย `a-z` จนครบ 32) When เปิด `/th/affiliate` และ `/th/affiliate/profile`
  Then `affiliate-code-label` มี `textContent` = `"รหัสแนะนำ"` (ตรง `/^[฀-๿]+$/`) และ `Range` ที่ครอบเนื้อหา (`selectNodeContents`) มี `getClientRects().length === 1`;
  `affiliate-code` มี `textContent` เท่ากับรหัสที่สมัครและ `Range` ของเนื้อหามี `getClientRects().length === 1` (ไม่ถูกตัดที่ `-`) และ `right ≤ viewport`;
  `document.documentElement.scrollWidth ≤ viewport`; Given ชื่อสั้น (≤ 20 ตัว) + รหัสสั้น ที่ 1280 Then y-center ของ `affiliate-header-name` กับ `affiliate-logout` ต่างกัน < 5px (หน้าตาเดิม);
  test ส่วนป้าย/รหัสต้อง fail กับโค้ดก่อนแก้ (แนบผลใน PR); AC-51 และ AC-50 ผ่านโดยไม่แก้ locator; `--repeat-each=3` ผ่านทุกรอบ (e2e)
- AC-53 (AF-21, กฎ 45) unit jest ใหม่ `src/api/affiliate/__tests__/validators.unit.spec.ts`: `PostAffiliateRegisterSchema.safeParse` กับคำสงวนทั้ง 9 คำ → `success=false` และมี issue ข้อความ `"This referral code is reserved"`; `"ADMIN"`, `"AdMin"` → `success=false` และมี issue เดียวกัน; `"admin1"`, `"my-shop"`, `"ann"` → `success=true` (ล้มบน develop);
  integration (`affiliate-auth.spec.ts`): `POST /affiliate/register` ด้วยโทเคนใหม่และ `code: "admin"` → 400 `invalid_data`, **`code: "AFFILIATE_CODE_RESERVED"`** (เพิ่มปิดรอบ 41 — CORE-84), `message` มี `This referral code is reserved`, ไม่มี affiliate ที่ `code = "admin"`; `code: "admin1"` → 200;
  Vitest: helper คืนข้อความไทย (ตรง regex อักษรไทย) กับ error ที่มี **code `AFFILIATE_CODE_RESERVED`** (แม้ข้อความอังกฤษเปลี่ยน) และคืนข้อความเดิมกับ error อื่น; contract: code ใน helper ตรงกับ `src/modules/affiliate/errors.ts` และ middleware ใช้ code นี้ (แก้ปิดรอบ 41 — เดิมเทียบข้อความกับ `validators.ts`);
  e2e (`affiliate-portal.spec.ts`): สมัครด้วย `affiliate-register-code` = `admin` → `affiliate-register-error` visible ข้อความไทย ไม่พาเข้า portal; แก้เป็นรหัสไม่ซ้ำแล้วส่งอีเมลเดิมซ้ำ → เข้า portal สำเร็จ; AC-1..AC-52 ที่เกี่ยวกับ register ยังผ่าน
- AC-54 (AF-22, กฎ 46) e2e (ต่อจาก `affiliate-portal.spec.ts`, 1280×800 และ 375×812): Given ฟอร์มสมัครกรอก `affiliate-register-name`, `affiliate-register-code` = `admin` (คำสงวนตาม AF-21), `affiliate-register-email`, `affiliate-register-password` When กด `affiliate-register-submit`
  Then `affiliate-register-error` visible (อักษรไทย) และทั้งสี่ช่อง `toHaveValue` ค่าเดิมที่กรอก — **ล้มบน develop** (ช่องว่าง); When แก้เฉพาะ `affiliate-register-code` เป็นรหัสไม่ซ้ำแล้วกดอีกครั้ง Then เข้า portal (ไม่ต้องกรอกช่องอื่นใหม่);
  Given ฟอร์มเข้าสู่ระบบกรอกอีเมลที่มีอยู่ + รหัสผ่านผิด When กด `affiliate-login-submit` Then `affiliate-login-error` visible และ `affiliate-login-email` คงค่าเดิม — **ล้มบน develop**;
  Given request POST ของ server action จาก browser ถูกหน่วงด้วย `page.route` (≥ 1 วินาที) When กดส่ง Then ปุ่ม submit `toBeDisabled()` จนได้ผล และ double-click ส่ง POST ของ action เพียง 1 ครั้ง;
  static (Playwright `unit` project หรือ Vitest): `auth-forms/index.tsx` ไม่มี `action={` บน `<form` และ import `submitWithoutReset`; AC-53 ยังผ่าน
- AC-55 (AF-23, กฎ 47) integration http (`affiliate-auth.spec.ts` เคส AC-15 เดิม): หลังได้ 400 แล้ว `query.graph` ของ entity `auth_identity` (field `id`, `app_metadata`, `provider_identities.entity_id`) ที่มี `provider_identities.entity_id` = อีเมลของ token → มี 1 แถว และ `app_metadata?.affiliate_id` เป็น `undefined`/`null`;
  ยังตรวจไม่มีแถว affiliate ตามเดิม; positive control ใน PR: เคสสมัครสำเร็จ (`affiliate-auth.spec.ts:43`) ยังเห็น `app_metadata.affiliate_id` ตรง id ที่สร้าง

## Non-functional
- Redirect ไม่เขียน DB; < 50ms
- Query ของ ledger มี index บน `(affiliate_id, status, created_at)`; รายงานรวมยอดด้วย SQL
- Maturity job ใช้ index `(status, matures_at)` (เพิ่มใน AF-4)
- Attribution ทนต่อ event ซ้ำ/พร้อมกันด้วย unique `order_id` (กฎ 15); test AC-10 แบบพร้อมกันต้อง assert ว่า**ทั้งสอง** promise เป็น `fulfilled`
  (ตัวที่แพ้ race หยุดเงียบตามกฎ 15 ไม่ throw) — แก้ใน AF-4 (review AF-3)
- payout เลือก entry ด้วย filter ใน DB (AF-9); ยังไม่เพิ่ม GIN index บน `payout.entry_ids` จนกว่าจำนวน payout ทำให้ query ช้าจริง (วัดก่อน — ไม่มี task)

## Test plan
- Unit: การคำนวณค่าคอมมิชชัน (ขอบเขต, cap, ฐานคำนวณ, ปัดเศษ), การตรวจสอบช่วงเวลา `[starts_at, ends_at)` และ `ended` (AC-17 ส่วน logic), การเรียง line (AC-25)
- Integration (http): AC-1..AC-8, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-23, AC-24, AC-27, AC-28, AC-29, AC-30, AC-31
- Unit: สัดส่วน reversal ของ return (AC-30)
- e2e: AC-9 + AC-1 แบบ end-to-end พร้อม cookie, AC-21 (AF-3b); unit (Vitest storefront): AC-22 (AF-3b); e2e admin: AC-26 (AF-6, ใช้ helper ของ OPS-11)
- Integration (http): AC-32 (AF-7; ส่วน `reference` ใน AF-7b), AC-33 (AF-7), AC-34 (AF-7b) + unit ของฟังก์ชันเลือกโปรแกรมต่อสินค้า (กฎ 29); integration: AC-36 (AF-10); e2e: AC-35 (AF-8)
- unit Vitest (static): AC-37 (AF-3c); integration + unit: AC-38 (AF-N2)
- (รอบ 11) integration http: AC-39 (AF-13); e2e: AC-40 (AF-8b); unit Vitest: AC-41 (AF-8c); e2e admin: AC-42 (AF-12a), AC-43 (AF-12b), AC-44 (AF-12c); integration http + e2e admin: AC-45 (AF-14)
- (รอบ 12) integration http + e2e admin: AC-46 (AF-15); unit Vitest + e2e: AC-47 (AF-N3); integration http: AC-48 (AF-16)
- (รอบ 13) unit jest + integration http: AC-49 (AF-17)
- (รอบ 19) e2e (375/1280, repeat 5): AC-50 (AF-18)
- (รอบ 20) e2e (375/639/1280, repeat 3): AC-51 (AF-19)
- (รอบ 21) e2e (375/639/1280, repeat 3): AC-52 (AF-20)
- (รอบ 27) unit jest + integration http + Vitest + e2e: AC-53 (AF-21) — เขียน unit jest ให้ล้มบน develop ก่อน (validator ตรวจแค่ regex)
- (ปิดรอบ 27) e2e + static: AC-54 (AF-22) — เขียน e2e คงค่าหลัง error ให้ล้มบน develop ก่อน
- (รอบ 30) integration http: AC-55 (AF-23)

## Tasks
| ID | Task | Depends |
|----|------|---------|
| AF-1 | models/service/migrations ของ module + auth ของ actor type `affiliate` (register/login) + unit tests สำหรับการคำนวณค่าคอมมิชชัน (AC-12, AC-15, AC-16) — PR #11 | CORE-2 |
| AF-2 | Tracking redirect + cookie + cart metadata hook ใน storefront (เตรียมสำหรับ AC-3) | AF-1 |
| AF-3 | Subscriber `order.placed` สำหรับ attribution + สร้าง entry (AC-1,2,3,4,8,10,11,17) (ตามข้อตัดสิน Q2, Q3, Q7 และกฎ 24 — #77 กรองตาม window ของแต่ละโปรแกรมและใช้ `order.created_at` แล้ว มี unit test) — backend เท่านั้น; ส่วน storefront ย้ายไป AF-3b | AF-2 |
| AF-3b | (แยกจาก AF-3, 2026-10-26) storefront: sync cookie `aff` ลง `cart.metadata.affiliate_token` ก่อน `placeOrder` เมื่อค่าต่าง และเลิก round-trip `GET /store/carts/:id` ที่ AF-2 เพิ่มใน add to cart (กฎ 23; AC-21, AC-22) — แตะ `lib/data/cart.ts` | AF-3 |
| AF-4 | Subscriber สำหรับ reversal + maturity job + migration index `(status, matures_at)` (AC-5, AC-6) — ห้ามลบ entry; ตามข้อตัดสิน Q8; **เพิ่ม 2026-10-26 (owner, review #90)**: เหตุของ reversal ตามกฎ 28 (AC-30, AC-31), reversal จาก cancel ถือ lock `affiliate-attribution:<order_id>` (กฎ 27, AC-29 ส่วน reversal — #90 ทำแล้ว), payout เลือก reversed เฉพาะที่ต้นทาง approved/paid (กฎ 19, AC-28 — แก้ filter ของ `createPayoutWorkflow`) — ☑ #90 (nit review AF-3 ย้ายไป AF-4b) | AF-3 |
| AF-4b | (แยกจาก AF-4, ☑ #91) nit review AF-3 ฝั่ง attribution: เรียง `order.items` ตาม `created_at`/`id` ก่อน `planAttribution` (กฎ 26, AC-25), log info เมื่อ token หมดอายุ/affiliate ไม่ active, integration test ของกฎ 24 (AC-23, AC-24), test AC-10 assert ทั้งสอง promise `fulfilled` + attribution ข้าม order ที่ยกเลิกแล้วใต้ lock `affiliate-attribution:<order_id>` (กฎ 27, AC-29 ส่วน attribution) | AF-3 (∥ AF-4; แตะ workflow attribution — ถ้าชนกับ #90 ที่ lock ตัวที่ merge ทีหลัง rebase) |
| AF-5 | Admin APIs + payout workflows (AC-7) (ตามข้อตัดสิน Q8) | AF-1 |
| AF-6 | หน้า Admin UI รวมปุ่มยกเลิก payout `draft` (AC-26) | AF-5, AF-9 (route ยกเลิก) |
| AF-7 | Portal APIs รวม `/affiliate/products` (แปลงขอบเขต → สินค้า ตามกฎ 16, paging) (AC-13, AC-14, AC-18) — หมายเหตุ: ปรับ middleware matcher ให้คลุมทุก `/affiliate/*` ยกเว้น register (กฎ 18) และสิทธิ์ตามสถานะ (Q6); (รอบ 9, owner 2026-10-27) รวม `GET /affiliate/me/payouts` ที่ #110 ทำไว้ + paging ของ programs/payouts (AC-32 ยกเว้นส่วน `reference`, AC-33) — ◐ #110 | AF-3 |
| AF-7b | (เล็ก, backend, follow-up #110 — **PR แยก เริ่มหลัง #110 merge เท่านั้น**) `/affiliate/products` หนึ่งรายการต่อสินค้าด้วยอัตราที่ได้จริงตามกฎ 29 (dedupe ก่อน paging, `rate_varies`; ปรับ test เดิมของ #110 ที่ยึดคู่โปรแกรม–สินค้า) (AC-34) + ตัด `reference` ออกจาก response ของ `GET /affiliate/me/payouts` พร้อม test (AC-32 ส่วน `reference`) | AF-7 (#110 merged) |
| AF-8 | **แตกรอบ 11 → AF-8a / AF-8b / AF-8c (กฎ 33)** — เดิม: หน้า portal ใน storefront (login ของตัวเอง, เรียก API จาก server side ตามกฎ 17): Products now/soon + Share, Programs, Earnings, Payouts (`/affiliate/me/payouts`), Profile (Q5) + e2e (AC-9, AC-35 การ์ดเดียวต่อสินค้าตามกฎ 29); ข้อความไทยตรงในโค้ด + path ใหม่ใน ESLint rule (spec 01 CORE-4 กฎข้อ 4, ADR-014); แท็บ upcoming ตามกฎ 29(b) รอบ 10 | — |
| AF-8a | ☑ #135 — login/register ของ portal + หน้า Products (แท็บ, การ์ดเดียวต่อสินค้า, แชร์) (AC-9, AC-35) | AF-7 ☑, AF-7b ☑, AF-4 ☑ |
| AF-8b | (storefront) แถบนำทาง + หน้า Programs, Earnings, Payouts, Profile และ `affiliate-status-notice` ตามสิทธิ์ Q6 (กฎ 33) (AC-40) — ไฟล์: `app/[countryCode]/(main)/affiliate/{programs,earnings,payouts,profile}/`, layout ของ portal, data function ของ portal, config ESLint (path ใหม่) | AF-8a ☑ (#135), AF-13 (Profile ใช้ `has_payout_info`) |
| AF-8c | (storefront เล็ก, qa/review #135) นับถอยหลังเป็นชั่วโมงเมื่อ < 24 ชม., การ์ด `rate_varies` ไม่แสดงยอดประมาณการ, `affiliate-portal-error` เมื่อ backend ล่ม (กฎ 35, 36) (AC-41) — ไฟล์: การ์ด/หน้า Products ของ AF-8a, data function ของ portal | AF-8b (แตะ layout/data function เดียวกัน — ทำหลัง AF-8b เพื่อไม่ชน) |
| AF-13 | (backend เล็ก, Q5) `has_payout_info` ใน `GET /affiliate/me` (กฎ 34) + integration test (AC-39) — ไฟล์: `src/api/affiliate/me/route.ts`, `src/api/affiliate/helpers.ts` | AF-1 ☑ — เริ่มได้ทันที (∥ ทุกตัว) |
| AF-12a | (admin UI) Programs: สร้าง/แก้/ลบ draft + เปลี่ยนสถานะตามกฎ 20, scope all/collections/categories (กฎ 37a) (AC-42) — ไฟล์: `src/admin/routes/affiliate/page.tsx`, `src/admin/components/affiliate/` (ฟอร์มใหม่), `src/admin/lib/affiliate.ts` | AF-6 ☑ (#138), AF-5 ☑ |
| AF-12b | (admin UI เล็ก) Affiliates: approve/suspend/reactivate + ข้อมูลรับเงิน (กฎ 37b) (AC-43) — ไฟล์เดียวกับ AF-12a (`page.tsx` คอลัมน์ action, `lib/affiliate.ts`) | AF-6 ☑ (#138) — ∥ AF-12a/12c (ชน `page.tsx`/`lib/affiliate.ts` ตัวที่ merge ทีหลัง rebase) |
| AF-14 | (backend เล็ก + admin UI, owner Q17 2026-10-27) filter `id[]` ใน `GET /admin/affiliate/affiliates` + คอลัมน์ Affiliate ของ Ledger/Payouts แสดงชื่อ/อีเมล ดึงทีละหน้า (กฎ 38) (AC-45) — ไฟล์: `src/api/admin/affiliate/validators.ts`, `src/admin/routes/affiliate/page.tsx` (คอลัมน์ Ledger), `src/admin/components/affiliate/payouts-table.tsx`, `src/admin/lib/affiliate.ts` | AF-6 ☑ (#138) — เริ่มได้; ชน `page.tsx`/`payouts-table.tsx`/`lib/affiliate.ts` กับ AF-12a/12c (ตัวที่ merge ทีหลัง rebase) |
| AF-12c | (admin UI เล็ก) Payouts: สร้าง payout + mark paid (+ ส่วนเพิ่ม AC-26 จาก qa #138 ถ้ายังไม่ครอบ) (กฎ 37c) (AC-44) — ไฟล์: `src/admin/components/affiliate/payouts-table.tsx`, `page.tsx`, `lib/affiliate.ts` | AF-6 ☑ (#138), AF-9 ☑ — ∥ AF-12a/12b (ชนไฟล์เดียวกัน ตัวที่ merge ทีหลัง rebase) |
| AF-10 | (เล็ก, backend, follow-up review #90) maturity job reconcile order ที่ยกเลิกแต่ไม่มี reversal ก่อน approve (กฎ 30) (AC-36) | AF-4 ☑ |
| AF-N1 | (เล็ก, test-only, nit review #107) test lock ของ AF-9b: `await` holding/waiting ต้องมี timeout (ไม่ค้างทั้ง suite เมื่อ lock ผิด), เปลี่ยน `toBeGreaterThanOrEqual(400)` เป็น status ที่คาดแน่นอน — AC-27 ต้องยังผ่าน | AF-9b (#107) |
| AF-9 | follow-up AF-5 (เล็ก): `cancelPayoutWorkflow` + admin route ยกเลิก payout `draft` (คืน entry ให้เลือกได้อีก) และย้ายการกรอง entry ของ `createPayoutWorkflow` ไปทำใน DB (filter ตามกฎ 19 แทนโหลด entry ทั้งหมดแล้วกรองในแอป) (AC-19, AC-20; AC-7 ต้องยังผ่าน) | AF-5 |
| AF-3c | (เล็ก, storefront test-only, รอบ 10 — review #119) static test ว่าทุกจุดเริ่มชำระผ่าน `syncAffiliateBefore` (กฎ 31) (AC-37) — ถ้า test พบจุดที่ไม่ครอบ แก้ใน PR เดียวกัน | AF-3b ☑ (#119) |
| AF-N2 | (เล็ก, backend, รอบ 10 — nit review #125 AF-10 + #122 r2 AF-7b) maturity job ข้าม order ที่ขอ lock ไม่ได้ภายใน ≤ 5s, ถ้อยคำ/ระดับ log ระหว่าง retry, log `affiliate_cancel_reconcile_noop`, type `Program` ระบุ field (กฎ 32) (AC-38) | AF-10 ☑ (#125), AF-7b ☑ (#122) — ควร merge ก่อน AF-8 (type) |
| AF-15 | (backend เล็ก + admin UI, รอบ 12 — review/qa #165) validator `payout_info` 3 ช่องแบบ strict, `expected_status` + 409 `AFFILIATE_STATUS_CHANGED`, prompt ของ Clear, e2e `expect.poll` (กฎ 39) (AC-46) — ไฟล์: `src/api/admin/affiliate/validators.ts`, route/workflow update affiliate, `src/admin/components/affiliate/` (affiliates table, payout info drawer), `src/admin/lib/affiliate.ts`, e2e `affiliate-admin-affiliates`; รวมรูปแบบ `account_number` 10–12 หลัก (owner Q20) — เกิน ~400 LOC ให้ builder แยกเป็น AF-15a backend (validator + `expected_status`) / AF-15b admin UI + e2e — ☑ #215 (PR เดียว) | AF-12b ☑ (#165), AF-14 ☑ (#187 — รอบ 13: **เริ่มได้**) — ควร merge ก่อน ADM-8a (ADM-8a ต้องรอ AF-15 ด้วย) |
| AF-16 | ☑ #197 (AC-48 ☑) — (backend เล็ก, รอบ 12 — owner Q19 = (ข)) คัดลอก `affiliate_token` จาก cart ลง metadata ของ draft order ตอน join, attribution อ่าน `order.metadata` เมื่อไม่มี cart และข้าม order ที่เป็น draft (กฎ 41) (AC-48) — ไฟล์: `src/workflows/group-buy/join-group.ts`, `src/workflows/affiliate/attribute-order.ts` + integration test | AF-3 ☑, GB-3 ☑, GB-5 ☑ (#185) |
| AF-17 | (backend เล็กมาก, รอบ 13 — review #197 AF-16) เลือก token ของ attribution: ค่าว่าง/ไม่ใช่ string ของ `cart.metadata.affiliate_token` ถือว่า "ไม่มี" แล้ว fallback ไป `order.metadata` (แทน `??`) (กฎ 41b) (AC-49) — ไฟล์: `src/workflows/affiliate/attribute-order.ts` + unit/integration test ของ AF-16 — ☑ #207 | AF-16 ☑ (#197) — **เริ่มได้**; ไม่บล็อก GB-7 |
| AF-N3 | (storefront เล็ก, รอบ 12 — review/qa #173, nit #153/#174) สกุลเงินของ Earnings, component คัดลอก/แชร์เดียว, หน้าเกินจำนวน, เครื่องหมาย `−`, static test ของกฎ 31 ด้วย AST (กฎ 40) (AC-47) — ไฟล์: `app/[countryCode]/(main)/affiliate/**`, `modules/affiliate/**`, static test ของ AF-3c | AF-8c ☑ (#182), AF-3c ☑ (#153) — **เริ่มได้** |
| AF-18 | (storefront เล็ก ~40 LOC รวม e2e, รอบ 19 — qa #265 O-2) หน้า Profile ของ portal ไม่ล้นที่ 375 เมื่อค่ายาวไม่มีช่องว่าง: `minmax(0,1fr)` + `break-words` + test id อีเมล (กฎ 42) (AC-50) — ไฟล์: `app/[countryCode]/(main)/affiliate/profile/page.tsx`, e2e (ต่อจาก `e2e/affiliate-portal-pages.spec.ts` หรือไฟล์ใหม่) — ☑ #277 (train #279) | none — **เริ่มได้** (AF-8b ☑, CORE-37 ☑ #265); ∥ ทุกตัว (ไม่มี task อื่นแตะ `affiliate/profile/page.tsx`); ไม่บล็อก release |
| AF-19 | (storefront เล็ก ~50 LOC รวม e2e, รอบ 20 — qa #277 D-1) header ของ portal ไม่ล้นเมื่อชื่อละตินยาวไม่มีช่องว่าง: `min-w-0` + ตัดคำ + test id ชื่อ (กฎ 43) (AC-51) — ไฟล์: `app/[countryCode]/(main)/affiliate/layout.tsx`, e2e (ต่อจาก `e2e/affiliate-profile-overflow.spec.ts` ของ AF-18 หรือไฟล์ใหม่) — ☑ #286 (train #290) | none — **เริ่มได้** (AF-18 ☑ #277); ∥ ทุกตัว (ไม่มี task อื่นแตะ `affiliate/layout.tsx`); ไม่บล็อก release |
| AF-20 | (storefront เล็ก ~50 LOC รวม e2e, รอบ 21 — qa #286 O-1) header ของ portal: ป้าย "รหัสแนะนำ" ไม่ถูกตัดบรรทัด (`whitespace-nowrap` + `affiliate-code-label`) และรหัสแนะนำไม่ถูกตัดที่ `-` เมื่อพอดีบรรทัด โดยกฎ 43 ไม่ถอย (กฎ 44) (AC-52) — ไฟล์: `app/[countryCode]/(main)/affiliate/layout.tsx`, `e2e/affiliate-header-overflow.spec.ts`; viewport 375×812, 639×812 (+ 1280×800 ชื่อสั้น) — ☑ #295 (train #299) | none — **เริ่มได้** (AF-19 ☑ #286); ∥ ทุกตัว (ไม่มี task อื่นแตะ `affiliate/layout.tsx`); ไม่บล็อก release |
| AF-9b | follow-up review AF-9 (เล็ก, backend): `cancelPayoutWorkflow` คง lock `affiliate-payout-paid:<payout_id>` และเพิ่ม `affiliate-payout:<affiliate_id>` ตามลำดับตายตัว (กฎ 25) + test บังคับ path compensation ของ cancel + test route ยกเลิกไม่มี token → 401 (AC-27) | AF-9 |
| AF-21 | (backend + storefront เล็ก ~90 LOC, รอบ 27 — qa AF-M-02) ปฏิเสธคำสงวนตอน register + ข้อความไทย (กฎ 45) (AC-53) — ไฟล์: `apps/backend/src/api/affiliate/validators.ts` + `__tests__/validators.unit.spec.ts` (ใหม่), `apps/backend/integration-tests/http/affiliate-auth.spec.ts`, `apps/storefront/src/lib/data/affiliate-portal.ts`, `apps/storefront/src/lib/util/` (helper ใหม่) + test, `apps/storefront/e2e/affiliate-portal.spec.ts` — ☑ #334 | PR spec รอบ 27 merge; ไม่ชน CORE-55/EV-16/ADM-20; ไม่บล็อก release v0.1.0 |
| AF-22 | (storefront เล็ก ~80 LOC รวม e2e, ปิดรอบ 27 — qa #334) ฟอร์มสมัคร/เข้าสู่ระบบ portal คงค่าหลัง error (`submitWithoutReset`) + ปุ่มกันกดซ้ำจาก `isPending` (กฎ 46) (AC-54) — ไฟล์: `apps/storefront/src/modules/affiliate/components/auth-forms/index.tsx`, `apps/storefront/src/modules/checkout/components/submit-button/index.tsx` (ถ้าเพิ่ม prop), `apps/storefront/e2e/affiliate-portal.spec.ts`; viewport 1280×800, 375×812 — ☑ #340 | none (AF-21 ☑ #334); ∥ ทุกตัว; ไม่บล็อก release v0.1.0 |
| AF-23 | (test-only ~15 LOC, รอบ 30 — nit review #347) เคส AC-15 ยืนยันว่า auth identity ไม่ถูกผูก `affiliate_id` (กฎ 47) (AC-55) — ไฟล์: `apps/backend/integration-tests/http/affiliate-auth.spec.ts` — ☑ #368 (owner สั่งทำ 2026-11-13) | none; ∥ ทุกตัว (ADM-24 แตะ `affiliate-admin*.spec.ts` คนละไฟล์); ไม่บล็อก release |
AF-5 → AF-9 → (AF-6 ∥ AF-9b → AF-N1) ∥ AF-3/AF-4; AF-3 → (AF-3b ∥ AF-4 ∥ AF-4b ∥ AF-7); AF-7 (#110 merge) → AF-7b (PR แยก) → AF-8 (AF-3b ไม่บล็อก AF-8 แต่ต้อง merge ก่อน release v0.6.0);
AF-10 เริ่มได้ทันที (∥ AF-7b/AF-N1/AF-6; แตะ maturity job/workflow ของ AF-4 เท่านั้น)
(รอบ 10) สถานะ: AF-3b ☑ #119, AF-7 ☑ #110, AF-7b ☑ #122, AF-9b ☑ #107, AF-10 ☑ #125, AF-N1 ◐ #137 (คิว merge), AF-6 ◐ #138, AF-8a ◐ #135; AF-3c ∥ AF-N2 เริ่มได้ทันที; AF-8 ← AF-N2 (type ของ products)
(รอบ 11) สถานะ: AF-8a ☑ #135, AF-6 ☑ #138, AF-N1 ☑ #137, AF-N2 ☑ #146, AF-3c ☐ เริ่มได้; ลำดับใหม่: AF-13 ∥ AF-12a ∥ AF-12b ∥ AF-12c ∥ AF-14 เริ่มได้ทันที →
AF-8b (← AF-13) → AF-8c; release v0.6.0 ต้องมี AF-8b, AF-12a/b/c, AF-14
(รอบ 12) สถานะ: AF-3c ☑ #153, AF-13 ☑ #158, AF-12a ☑ #163, AF-12b ☑ #165, AF-8b ☑ #173, AF-12c ☑ #176, AF-8c ☑ #182; AF-14 ◐ #187; ใหม่: AF-N3 ∥ AF-16 เริ่มได้ทันที,
AF-15 หลัง AF-14; owner ตอบ 2026-10-28: Q19 (ข) → กฎ 41/AF-16, Q20 (ข) → กฎ 39a/AF-15; nit admin ของ #163/#176 (วันเวลาของฟอร์มโปรแกรม, scope ว่าง, ตัวเลือก affiliate > 200, mark paid ระหว่าง cancel) รวมใน ADM-8b/ADM-9 (spec 08) เพราะ ADM เขียนฟอร์ม/ปุ่มเหล่านั้นใหม่;
release v0.6.0 ต้องมี AF-14 (AF-15 ควรมี)
(รอบ 13, 2026-11-03) สถานะ: AF-14 ☑ #187, AF-16 ☑ #197 (AC-48 ☑); ใหม่: AF-17 เริ่มได้ (← AF-16 ☑); nit review/qa ของ AF-14 #187 (assertion `safeParse` ใน `affiliate-names.unit.spec.ts` ไม่ยืนยันค่า,
cast `as unknown as` ของ `affiliateNames` ใน `list-table.tsx`, query ชื่อไม่มี `placeholderData: keepPreviousData`) ยังไม่อยู่ใน ADM-8a/AF-15 → **เพิ่มเข้า ADM-8a** (spec 08 — ADM-8a เขียน `list-table` ใหม่อยู่แล้ว)
(รอบ 19, 2026-11-04) ใหม่: AF-18 เริ่มได้ (∥ ทุกตัว, ไม่บล็อก release v0.6.0)
(รอบ 20, 2026-11-04) merge แล้ว: AF-18 ☑ #277 (train #279); ใหม่: AF-19 เริ่มได้ (∥ ทุกตัว, ไม่บล็อก release v0.6.0); nit review #278 (`affiliate-admin-programs.spec.ts:35` `limit=1`) อยู่ใน CORE-46 ของ spec 01 (e2e hygiene ไฟล์เดียวกันกลุ่ม)
(รอบ 21, 2026-11-04) merge แล้ว: AF-19 ☑ #286 (train #290); ใหม่: AF-20 เริ่มได้ (∥ ทุกตัว, ไม่บล็อก release v0.6.0); `waitForTimeout(300)` 3 จุดของ `affiliate-admin-programs.spec.ts` อยู่ใน CORE-49 ของ spec 01
(รอบ 23, 2026-11-05) merge แล้ว: AF-20 ☑ #295 (train #299); **qa #295 O-1 ปิดโดยไม่สร้าง task**: รหัส 32 ตัวที่เป็นตัวกว้าง (`w`/`m`) กว้างเกินบรรทัดที่ 375 (327px)/320 (272px) จึงตัดหลัง `-`
— กฎ 44(b) อนุญาต (ไม่ตัดเฉพาะเมื่อรหัสพอดีบรรทัด), ค่าที่คัดลอกตรงตัว, ไม่ล้นจอ (qa 240 การวัดผ่าน) และทางเลือกอื่น (`break-all` ตัดกลางกลุ่มตัวอักษร, ย่อตัวอักษร) อ่านยากกว่า;
nit review #295 ของ e2e (`createActiveAffiliate` เป็น options object, `longCode()` ความกว้างคงที่, `evidenceTarget` ของ AC-52) → CORE-51 ของ spec 01 (e2e hygiene รวมกับ `DESKTOP_BASELINE`);
qa #295 O-2 (ชื่อร้านใน nav ชิดไอคอนค้นหาที่ 320) → CORE-50 ของ spec 01
(ปิดรอบ 27, 2026-11-10) merge แล้ว: AF-21 ☑ #334; ใหม่: AF-22 เริ่มได้ (qa #334 — ฟอร์มสมัครล้างค่าหลัง error)
(รอบ 28, 2026-11-10) merge แล้ว: AF-22 ☑ #340; AF-M-03 owner ตัดสิน "แก้ AC-15 ให้ตรงพฤติกรรมจริง" → กฎ 13 + AC-15 แก้ถ้อยคำ (body ที่มี `email` → 400 `invalid_data` ไม่สร้างแถว) ไม่มี task โค้ด
(รอบ 30, 2026-11-13) ใหม่: AF-23 (nit review #347 — กฎ 47, AC-55) — ☑ #368 (ปิดรอบ 30/31 2026-11-14); ไม่เปิด task: e2e AF-8a เก็บ `stale` เป็น `Set` กัน id ซ้ำตอนแบ่งหน้า (review #349 — ไม่มีผลตอนนี้ แก้ใน PR ถัดไปที่แตะไฟล์นั้น)
และข้อสังเกตว่า spec อื่นที่สร้างโปรแกรม sweatshirt/`scope: all` > 15% ที่ active พร้อมกันจะกระทบ AF-8a (ระวังตอนเขียน e2e ใหม่)
(รอบ 11, review #146 AF-N2) nit `tryAcquire` ที่ `catch {}` กลืน error ทุกชนิด (ต้องข้ามเฉพาะ lock conflict) และ `.run()` ที่ throw แบบ sync ต้อง release lock — #146 merge แล้ว
ถ้ายังไม่ได้แก้ ให้ PR ถัดไปที่แตะ maturity job แก้ (ไม่สร้าง task); ข้อสังเกต: entry `pending` ของ order ที่ยกเลิกและยอดสุทธิ = 0 ค้าง `pending` ถาวร (กฎ 5 ห้ามแก้ status ย้อน/ข้าม) และถูกสแกนทุกวันพร้อม log `affiliate_cancel_reconcile_noop`
— ยอมรับใน v1 (ปริมาณน้อย; ไม่ใช่ยอดที่จ่ายได้) → backlog หลัง v1.0 พร้อม AF-11
backlog หลัง v1.0 (ไม่มี AC): dedupe ของ `/affiliate/products` ทำใน SQL เมื่อแคตตาล็อกใหญ่ (v1 dedupe ในแอปมีเพดานจำนวนสินค้าตามที่ AF-7b ทำ — review #122);
AF-11 reconcile entry ที่ **approve ไปแล้ว** ของ order ที่ถูกยกเลิกแต่ไม่มี reversal (review #125) — ⏸ หลัง v1.0 (owner Q15 2026-10-27)
(รอบ 10 — qa #138 AF-6, ทำใน #138 ถ้ายังไม่ merge มิฉะนั้นเป็น PR ถัดไปที่แตะหน้า Affiliates) AC-26 เพิ่ม: ที่ viewport 1280×800 ปุ่ม `affiliate-payout-cancel` อยู่ในจอ
(`boundingBox` อยู่ใน viewport หรือ container เลื่อนแนวนอนภายในตัวเองได้) และเมื่อยกเลิก**ไม่สำเร็จ** (route ตอบ 4xx/5xx) ต้อง refetch รายการ payout (มี request GET ใหม่) และแสดง toast error
— ไม่สร้าง task ใหม่; ข้อสังเกตอื่นของ #138 (Ledger/Payouts แสดงแค่ `affiliate_id`, e2e จับกันกดซ้ำไม่ได้มีแค่ unit) รอคำตอบ owner เรื่อง admin UI อ่านอย่างเดียว (Open questions รอบ 10)
AF-3b แตะ `lib/data/cart.ts` เดียวกับ CORE-14/CORE-4d — ตัวที่ merge ทีหลัง rebase
follow-up review AF-2 (#66, 2026-10-26): fail-fast `AFFILIATE_TOKEN_SECRET` ใน production (กฎ 22) ผนวกเข้า **OPS-7** (spec 07 AC-13) ไม่ใช่ task ของ spec นี้;
`/buy/[items]` ที่สร้าง cart โดยไม่มี token อยู่ใน CORE-14 (spec 01 AC-41) แล้ว

## ข้อตัดสินของ owner (2026-10-25)
- Q1 สมัครเองได้: register → `pending` → admin อนุมัติ
- Q2 ขอบเขต `category_ids` **ไม่นับ** category ลูกใน v1 (admin เลือก category ลูกเองใน UI) ใช้กฎเดียวกันทั้ง AF-3 และ AF-7
- Q3 cap ต่อ order แจกให้ line **ตามลำดับ line item** (แบบที่ AF-1 ทำ ไม่ต้องแก้ `utils/commission.ts`; "ลำดับ" = `created_at` แล้ว `id` ตามกฎ 26);
  ~~partial refund ของ line → reversal = `−entry.amount × ยอดที่คืน / base ของ line`~~ (แทนด้วยกฎ 28 ตามที่ #90 ทำ, 2026-10-26: refund บางส่วนที่ไม่ใช่ return
  ไม่ reverse; return ใช้สัดส่วนจำนวนชิ้น)
- Q4 affiliate เปลี่ยน `code` เองไม่ได้ใน v1; คำสงวน `admin, affiliate, store, auth, api, app, www, support, shop, r` (บังคับตาม AF-21, กฎ 45; `r` ถูก regex กันอยู่แล้ว)
- Q5 portal ไม่ส่ง `payout_info` ออกเลย แสดงเพียง boolean `has_payout_info`; ~~admin เป็นผู้กรอก~~ → (owner 2026-12-20 Q-KYC-1 = ข, branch `feature/xendit-payout`)
  affiliate กรอก/แก้บัญชีธนาคารเองในฟอร์มสมัครและหน้าโปรไฟล์ (owner 2026-12-20 รอบสอง: **บัญชีเก็บใน `AffiliatePayeeProfile` และลบ `payout_info`** — spec 13 กฎ 5, 22; spec 12 กฎ 42)
  แอดมินตรวจก่อนถอน (spec 13 กฎ 20) และ**แก้แทนไม่ได้** (Q-KYC-11 = ข — drawer อ่านอย่างเดียวที่เห็นเลขบัญชีเต็มสำหรับทาง manual); portal เห็นเลขบัญชีเฉพาะ 4 ตัวท้าย (spec 13 กฎ 13) ·
  กฎ 8, 34 (`has_payout_info` คำนวณจาก profile), 37b (drawer ข้อมูลรับเงิน), 39a (validator `payout_info`) และ AC-16, AC-39, AC-45, AC-46 อ่านตาม spec 13 กฎ 22 / AC-433 ตั้งแต่ KYC-10a/10b (ชื่อ `has_payout_info` คงไว้) ·
  (owner 2026-12-20 Q-KYC-15) สร้าง draft และ mark paid ของ payout manual (กฎ 19–25 ของ spec นี้) ต้องมี profile ครบ + verified ไม่งั้น 400 `AFFILIATE_PAYOUT_INFO_REQUIRED` ไม่มี override
  (spec 13 กฎ 25, KYC-12a/12b); ตั้งแต่ XP-N19 payout manual หักภาษี ณ ที่จ่ายด้วย (spec 12 กฎ 43)
- Q6 `pending` เข้าได้เฉพาะ `/affiliate/me` (+ `/affiliate/me/payee*` — spec 13 กฎ 12, branch `feature/xendit-payout`); `suspended` เข้า `/affiliate/me`, earnings, payouts แบบอ่านอย่างเดียว
  (+ อ่าน `/affiliate/me/payee`); `/affiliate/products` และ programs เฉพาะ `active` อื่น ๆ → 403
- Q7 หลายโปรแกรม active ครอบ line เดียวกัน: ต่อ line เลือกอัตราสูงสุด เสมอกันเลือก `starts_at` ล่าสุด;
  attribution เก็บ `program_id` ของโปรแกรมที่ให้ค่าคอมรวมมากที่สุด
- Q8 maturity job อนุมัติ entry ที่ยอดสุทธิของ line (รวม reversal) > 0; payout = Σ `approved` + Σ `reversed` **ที่ผ่านกฎ 19** (ต้นทางของ line
  approved/paid แล้ว — แก้ 2026-10-26, AC-28) ที่ยังไม่อยู่ใน `entry_ids` ของ payout ใด; ยอดสุทธิ ≤ 0 → ไม่สร้าง payout ยกยอดไปรอบถัดไป
- Q9 (2026-10-25, AF-9) ยกเลิก payout `draft` = soft-delete (ไม่เพิ่มสถานะ `cancelled`)
- กฎ 20 ให้ตรงกับโค้ดของ PR #35 (`draft → ended` ตรงได้)

## Follow-up รอบ 40 (2026-11-21 — การทดสอบ manual O3 + เฟส 7; owner "แสดงตามยอดจริง")
ที่มา: portal ประมาณค่าคอม ฿59 (คิดจากราคารวม VAT) แต่ได้จริง ฿55.14 (ก่อน VAT); Earnings "รอตรวจสอบ" แสดงยอดก่อนหัก reversal; B-1 (refund ขณะมี return ค้างไม่ reverse ค่าคอม) แก้ที่ spec 06 PAY-8

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 40)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| ราคาก่อน VAT ของ variant | `calculated_price.calculated_amount_without_tax` — **ไม่ได้มาจาก `query.graph` ตรงๆ** แต่ Store API เติมให้ผ่าน helper `wrapProductsWithTaxPrices` (`@medusajs/medusa/api/store/products/helpers` — แก้ชื่อรอบ 41 ตามที่ AF-24 ใช้จริง `src/api/affiliate/products/route.ts:4`) จาก tax context (region + `country_code`) — review #425 | ใช้ helper นี้ (หรืออ่านผ่าน Store API) ไม่คำนวณ VAT เอง |
| รวมยอด | `summarizeCommissionEntries` ของ module เรา | ขยาย (กฎ 48b) |

### Business rules (รอบ 40)
48. (AF-24) (a) `GET /affiliate/products` คืนยอดประมาณการต่อการ์ดจากราคา**ก่อน VAT** (field ของ Medusa ตามตาราง) × อัตรา ปัด 2 ตำแหน่ง half-up ด้วย `MathBN` — คำนวณใน API (storefront ไม่ทำคณิตเงิน);
    ป้ายบนการ์ด "ค่าคอมโดยประมาณ (คิดจากราคาก่อน VAT)"; ไม่มีราคาก่อน VAT (เช่นไม่มี tax rate) → ใช้ราคาที่ได้และป้ายเดิม
    (b) `GET /affiliate/me/earnings`: `pending` = ผลรวม entry `pending` + ผลรวม entry `reversed` ที่ `(order_id, line_item_id)` ตรงกับ entry ที่ยัง `pending` (ยอดติดลบ) — ไม่ต่ำกว่า 0 ต่อ line;
    `reversed` = เฉพาะ reversal ที่ไม่ได้ถูกนับใน `pending`; ผลรวมทุกแถวเท่ากับก่อนแก้ (ไม่มีเงินหาย/ซ้ำ); `approved`/`paid` ไม่เปลี่ยน; ข้อความใต้ `affiliate-earnings-pending` "หักรายการยกเลิก/คืนเงินแล้ว"

### Acceptance criteria (รอบ 40)
- ☑ AC-56 (AF-24, กฎ 48a) integration http — **ล้มบน develop** ก่อน: สินค้าราคา ฿590 (รวม VAT 7%) โปรแกรม 10% → การ์ดได้ประมาณการ = `round(590 / 1.07 × 0.10, 2)` = 55.14 (ตรงกับ entry จริงเมื่อซื้อ 1 ชิ้นใน e2e เดียวกัน);
  storefront (unit Vitest) แสดงค่าจาก API ไม่คำนวณเอง
- ☑ AC-57 (AF-24, กฎ 48b) integration: entry pending ฿100 ของ line L + reversal −฿100 ของ L → `pending=0`, `reversed=0`; entry approved ฿50 ของ line M + reversal −฿50 → `approved=50`, `reversed=−50`;
  ผลรวม pending+approved+paid+reversed เท่ากับผลรวม `amount` ทุก entry (ล้มบน develop ที่ `pending=100`, `reversed=−150` — −100 ของ line L + −50 ของ line M; แก้ตัวเลขปิดรอบ 41 ตาม review #495 เดิมเขียน −100)

### Tasks (รอบ 40)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| AF-24 | ☑ #439 — ประมาณการค่าคอมจากราคาก่อน VAT + `pending` สุทธิหลัง reversal (กฎ 48); qa | `src/api/affiliate/products/route.ts`, `src/modules/affiliate/service.ts` (`summarizeCommissionEntries`), storefront `modules/affiliate/**` (ป้าย), test | ~100 LOC + ~200 LOC test | AC-56, AC-57 | PR เอกสารรอบ 40 | — |
(หมายเหตุ: AF-24 เคยถูกอ้างเป็นเลขสำรองใน Q21 รอบ 32 แต่ไม่ได้ใช้ — Q21 รวมใน GB-17 แล้ว จึงใช้เลขนี้)

## Follow-up รอบ 41 (2026-11-21 — owner: รายงาน admin ใช้ pending สุทธิแบบ portal + ลิงก์แชร์มี `/th`)
ที่มา: review #439 (AF-24 — `GET /admin/affiliate/reports/summary` ยังรวมแบบเดิม), GB-23 เสนอ (`share_url` ของ `GET /affiliate/products` = `<STOREFRONT_URL>/r/<code>?…` ไม่มี country)

### สิ่งที่ Medusa มีให้อยู่แล้ว (รอบ 41)
| ความต้องการ | Medusa มีให้ | วิธีใช้ |
|---|---|---|
| ยอดสุทธิ | `summarizeCommissionEntries({ net_pending_reversals: true })` ของ module เรา (AF-24) — flag ถูกลบใน AF-27 #528 (ยอดสุทธิเป็นค่าเดียวแล้ว, กฎ 51) | ใช้ตามเดิม (กฎ 49) |
| country ของลิงก์ | constant `STOREFRONT_COUNTRY_CODE` (`src/lib/storefront.ts`, GB-23); route `/[countryCode]/r/[code]` ของ storefront เติม country ให้ `to` เอง (`affiliateLandingPath`) | ใช้ตามเดิม (กฎ 50) |

### Business rules (รอบ 41)
49. (AF-25) `GET /admin/affiliate/reports/summary` ใช้ `net_pending_reversals: true` แบบเดียวกับ `GET /affiliate/me/earnings` (กฎ 48b) → `pending`/`reversed` ของ affiliate เดียวกันในช่วงเดียวกันเท่ากับ portal; ผลรวมทุกสถานะเท่าเดิม (หลัง AF-27 #528 ไม่มี flag แล้ว — พฤติกรรมนี้เป็นค่าเดียวของ `summarizeCommissionEntries`)
50. (AF-26) `share_url` = `<STOREFRONT_URL>/<STOREFRONT_COUNTRY_CODE>/r/<code>?to=/products/<handle>` (`to` คงไม่มี country — route ของ storefront เติมเอง); `STOREFRONT_URL` ไม่ตั้ง → path สัมพัทธ์ `/th/r/<code>?…`

### Acceptance criteria (รอบ 41)
- ☑ AC-58 (AF-25, กฎ 49) integration http — **ล้มบน develop** ก่อน: ข้อมูลแบบ AC-57 → admin summary ของ affiliate นั้น `pending=0`, `reversed=0` สำหรับ line L และเท่ากับผลของ `/affiliate/me/earnings` ทุกสถานะ (ล้มบน develop ที่ `pending=100`, `reversed=−150` ของยอดรวม — −100 คือส่วนของ line L, −50 ของ line M; แก้ปิดรอบ 41 ตาม review #495)
- ☑ AC-59 (AF-26, กฎ 50) unit `shareUrl` + integration: `share_url` match `^https?://[^/]+/th/r/<code>\?to=/products/<handle>$`; ไม่ตั้ง env → `/th/r/<code>?to=…` (แก้ assertion เดิม `portal.unit.spec.ts:55,59`)

### Tasks (รอบ 41)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| AF-25 | ☑ #495 — admin summary ใช้ pending สุทธิ (กฎ 49) | `src/api/admin/affiliate/reports/summary/route.ts`, integration | ~5 LOC + ~80 LOC test | AC-58 | PR เอกสารรอบ 41 | — |
| AF-26 | ☑ #502 — `share_url` มี `/th` (กฎ 50) | `src/modules/affiliate/utils/portal.ts`, unit + integration | ~5 LOC + ~40 LOC test | AC-59 | PR เอกสารรอบ 41 | — |

## Follow-up รอบ 42 (ปิดรอบ 41 2026-11-23 — review #495; ไม่บล็อก release v0.3.0)
Status: done (☑ AF-27 #528 — ปิดรอบ 42 2026-11-24) · ไม่มีของ Medusa ที่เกี่ยว (โค้ดของ module เรา)
### Business rules (รอบ 42)
51. (AF-27 — hygiene) ผู้เรียก `summarizeCommissionEntries` ทุกตัวส่ง `net_pending_reversals: true` แล้ว (`/affiliate/me/earnings`, `/admin/affiliate/reports/summary`) → ลบ flag และแขนง `grouped`
    (`src/modules/affiliate/service.ts` ~`:24-26`, ~`:139-144`) ให้การรวมแบบสุทธิ (กฎ 48b) เป็นพฤติกรรมเดียว; ผลของทั้งสอง route ไม่เปลี่ยน; test ที่เรียกแบบไม่ส่ง flag ปรับตาม
### Acceptance criteria (รอบ 42)
- ☑ AC-60 (AF-27, กฎ 51) grep: ไม่มี `net_pending_reversals` ใน `apps/backend/src`; AC-57 และ AC-58 ผ่านโดยไม่แก้ค่าที่คาด; `pnpm --filter backend typecheck` ผ่าน
### Tasks (รอบ 42)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | ชนไฟล์ |
|----|------|------|------|----|---------|------|
| AF-27 | ☑ #528 — ลบโหมด grouped ของ `summarizeCommissionEntries` (กฎ 51) | `src/modules/affiliate/service.ts`, สอง route ข้างบน, test | ~−20 LOC | AC-60 | PR เอกสารปิดรอบ 41 | — |

## Follow-up รอบ 51 (2026-11-29 — qa exploratory ก่อน v0.4.0; owner สั่งแก้ก่อน release)
Status: done (ปิดรอบ 51 2026-11-30 — AF-28 #650) · accepted (owner 2026-11-29) · ต่อจากกฎ 51, AC-60 · ไม่มีคำถาม
Goal (owner's words): ลิงก์แนะนำในหน้า Profile ของ portal (`/th/affiliate/profile`) เป็น `https://localhost:8000/r/<code>` เมื่อไม่ได้ตั้ง `NEXT_PUBLIC_BASE_URL` และตัวแปรนี้ไม่อยู่ในเอกสาร prod —
แก้เอกสาร + กันลืมตั้ง + ลิงก์ Profile ให้เหมือนปุ่มแชร์ของการ์ดสินค้าใน portal (ซึ่งได้ URL ถูก)
Out of scope: `share_url` ของ backend (กฎ 50 คงเดิม); แก้ `getSiteOrigin`/canonical (ข้อมูลเดิม); บังคับ `NEXT_PUBLIC_DEFAULT_REGION` (เอกสารเท่านั้น)

### What Medusa already gives us (รอบ 51)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| URL ของหน้าร้านใน browser | ไม่ใช่ของ Medusa — `ShareLinkButton` ของเรา (`new URL(url, window.location.origin)`) ที่การ์ด Products ใช้กับ `share_url` แบบ relative | ใช้ตามเดิม (กฎ 52a) |
| country ของลิงก์ | route `/[countryCode]/r/[code]` + รูป path ของ `share_url` (กฎ 50) | ใช้ตามเดิม |
| ค่าที่ฝังตอน build | `NEXT_PUBLIC_*` ของ Next.js (ฝังใน bundle ตอน `next build`) — Dockerfile รับเป็น build arg | **ขยาย** — ขั้นตรวจใน Dockerfile (กฎ 52c) |

### Business rules (รอบ 51)
52. (AF-28) (a) Profile (`app/[countryCode]/(main)/affiliate/profile/page.tsx`): ลิงก์เริ่มต้น = path `` `/${countryCode}/r/${code}` `` (รูปเดียวกับ `share_url` ของกฎ 50 ไม่มี `to`);
        ตั้ง `NEXT_PUBLIC_BASE_URL` → ต่อหน้า path ด้วยค่านั้น (ตัด `/` ท้าย); ไม่ตั้ง → แปลงเป็น absolute ใน browser ด้วย `window.location.origin` (แบบ `ShareLinkButton`) — ข้อความ `affiliate-default-link` = ค่าที่คัดลอกเสมอ; เลิกใช้ `getBaseURL()` ในหน้านี้;
    (b) `lib/util/env.ts` fallback `https://localhost:8000` → `http://localhost:8000` (ตรงกับ `.env.example` — dev ไม่มี TLS);
    (c) กันลืมตั้งใน prod: `apps/storefront/Dockerfile` ขั้น build ล้ม (exit ≠ 0 พร้อมข้อความที่มีชื่อ `NEXT_PUBLIC_BASE_URL`) เมื่อค่าว่างหรือไม่ขึ้นต้นด้วย `http://`/`https://` — ตรวจก่อน `pnpm --filter @dtc/storefront build`; ตัวอย่าง `docker build` ใน comment บรรทัดต้นไฟล์ (~`:3`) เพิ่ม `--build-arg NEXT_PUBLIC_BASE_URL=https://…` ให้รันผ่านได้ (review #644 nit 3);
        `docker-compose.prod.yml` เปลี่ยน build arg เป็น `${NEXT_PUBLIC_BASE_URL:-}` (เลิก default `http://localhost:8000` → ไม่ตั้ง = build ล้มตามข้อนี้) — **ไม่ใช้** `${VAR:?}` เพราะ compose ล้มทั้งไฟล์แม้ไม่เปิด profile `storefront`
        (job `docker-worker-mode` ของ CI ใช้ไฟล์นี้); `pnpm --filter storefront build` ในเครื่อง/CI ไม่ถูกบังคับ (ไม่แตะ `next.config.js`/`check-env-variables.js`);
    (d) `docs/ops/production.md` เพิ่มหัวข้อ "Storefront build args": ตาราง `NEXT_PUBLIC_*` ทุกตัวของ Dockerfile (ค่า prod + ผลถ้าผิด — `NEXT_PUBLIC_BASE_URL` = โดเมนจริงของหน้าร้านแบบ `https://` ใช้กับลิงก์แนะนำ/metadata;
        `NEXT_PUBLIC_DEFAULT_REGION` = `th`; ฝังตอน build → เปลี่ยนค่าต้อง build image ใหม่) และ Go-live checklist ข้อ 17 "build image storefront ด้วย `NEXT_PUBLIC_BASE_URL` = โดเมนจริง แล้วเปิด `/th/affiliate/profile`
        ของ affiliate ทดสอบ ลิงก์ขึ้นต้นด้วยโดเมนนั้น"; R51-close แก้ ROADMAP "ข้อ 1–16" → "ข้อ 1–17"

### Acceptance criteria (รอบ 51)
- ☑ AC-61 (AF-28 #650, กฎ 52) e2e (`e2e/af-28-profile-link.spec.ts` ใหม่ หรือต่อ `affiliate-portal-pages.spec.ts`; CI ไม่ตั้ง `NEXT_PUBLIC_BASE_URL`): ข้อความ `affiliate-default-link` = `` `${new URL(page.url()).origin}/th/r/${code}` ``
  (**ล้มบน develop** — `https://localhost:8000/r/<code>`); คลิก `affiliate-default-link-copy` → ค่าที่คัดลอกเท่าข้อความ; e2e ที่อ้าง `affiliate-default-link` เดิมผ่าน (แก้ค่าที่คาดตามกฎ);
  static `e2e/af-28-base-url.unit.spec.ts`: `Dockerfile` มีขั้นตรวจ `NEXT_PUBLIC_BASE_URL` **ก่อน** บรรทัด build, `docker-compose.prod.yml` ไม่มี `localhost` ในค่าของตัวแปรนี้,
  `production.md` มีหัวข้อ "Storefront build args" ที่มี `NEXT_PUBLIC_BASE_URL` และ Go-live ข้อ 17, `env.ts` fallback ขึ้นต้น `http://` (**ล้มบน develop**);
  PR แนบผล `docker build -f apps/storefront/Dockerfile .` ไม่ส่ง arg → exit ≠ 0 และข้อความมีชื่อตัวแปร; `src/__tests__/ops-runbook.unit.spec.ts` (backend — อ่าน `production.md`) ผ่าน

### Test plan (รอบ 51)
| ระดับ | AC |
|---|---|
| static (Playwright unit) + e2e (prod build) + qa | AC-61 |

qa: portal ที่ 1280/390 — ลิงก์แนะนำขึ้นต้นด้วย origin ของหน้า มี `/th/r/`; คัดลอกแล้วเปิดได้ · evidence `docs/evidence/r51/AF-28/` · `docs/ops/**` นับเป็นโค้ด backend → CI รันครบ

### Tasks (รอบ 51)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| AF-28 | ☑ #650 — ลิงก์ Profile แบบเดียวกับ `share_url` + fallback `http` + Dockerfile ล้มเมื่อไม่ตั้ง `NEXT_PUBLIC_BASE_URL` + เอกสาร prod/go-live ข้อ 17 (กฎ 52) | `app/[countryCode]/(main)/affiliate/profile/page.tsx` (+ client component แสดงลิงก์ถ้าจำเป็น), `src/lib/util/env.ts`, `apps/storefront/Dockerfile`, `docker-compose.prod.yml`, `docs/ops/production.md`, e2e/static ใน AC-61 | ~30 LOC + ~100 LOC test + เอกสาร | AC-61 | PR เอกสารชุด B | ✓ | `production.md` (ไม่มี task อื่นในรอบ 51) |

## Follow-up รอบ 57 (2026-12-02 — owner: โปรแกรมเลือกรายสินค้าได้ ด้วย `product_ids`)
Status: done (ปิดรอบ 57 2026-12-02 — AF-29 #735, AF-30 #733 (train R57-a #737), AF-31 #740 (train R57-c #748); AC-273–AC-278 ☑) · accepted (owner 2026-12-02 — ADR-044 accepted: D1 = ก (2026-11-27), D2 = ก **ไม่จำกัดจำนวนสินค้า**, D3 = ก, D4 = ก) · ต่อจากกฎ 52, AC-61 (เลข AC ของรอบนี้อยู่ในช่วงกลางของโปรเจกต์ AC-273+)
Goal (owner's words, 2026-11-27): "affiliate program เลือกเฉพาะบางสินค้าได้" — ใช้ `product_ids` (ไม่แปลงเป็น `variant_ids`) ให้ variant ใหม่ของสินค้าเข้าโปรแกรมอัตโนมัติ;
backend คำนวณ eligible + validation; ฟอร์ม admin ใช้ product picker ของ GB (ย้ายเป็น common เมื่อมีผู้ใช้ที่ 2) แสดง/ลบสินค้าที่เลือกได้
Out of scope: แก้ `variant_ids` ใน UI (Q16 คงเดิม) · แปลง `variant_ids` เดิม · validate `collection_ids`/`category_ids` (พฤติกรรมเดิม) · คิด entry เดิมใหม่เมื่อแก้ scope (กฎ 5) · storefront/portal UI (การ์ดใช้ API เดิม)

### What Medusa already gives us (รอบ 57)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตรวจว่าสินค้ามีอยู่ | Query (`query.graph` entity `product`, filter `id`) | ใช้ตามเดิม ใน step อ่านอย่างเดียวของ workflow โปรแกรม (กฎ 54b) |
| `product_id` ของ line item | Order line item (`items.product_id` — `attribute-order.ts` query อยู่แล้ว) | ใช้ตามเดิม |
| สินค้าในขอบเขตของ portal | Product filter `id` ใน `$or` ของ Query | **ขยาย** `productFiltersForScope` (กฎ 53) |
| ดึงรายการสินค้าใน admin | `useProducts` ของ `@medusajs/dashboard/hooks` (query key ของ Medusa) | ใช้ตามเดิม (picker เดิมของ GB-6b2) |
| ตาราง/เลือกแถว/ค้นหา/แบ่งหน้า | `DataTable` + `useDataTable` + `createDataTableColumnHelper` ของ `@medusajs/ui` | ใช้ตามเดิม |
| รูปย่อ + ชื่อสินค้า / สถานะสินค้า | `ProductCell` (`{ product: Pick<AdminProduct, "thumbnail" \| "title"> }`) และ `ProductStatusCell` (`{ status }`) ของ `@medusajs/dashboard/components` (2.23.1 `dist/components.d.ts`) | **ใช้** — แถวที่เลือก + คอลัมน์ชื่อ/สถานะของตารางเลือก (ไม่ประกอบ `Thumbnail` + ชื่อเอง) |
| ปุ่มลบในรายการที่เลือก | `IconButton` ของ `@medusajs/ui` + icon `XMark` ของ `@medusajs/icons` | ใช้ตามเดิม |
| product picker สำเร็จรูป | ไม่มี — dashboard 2.23.1 ไม่ export `ProductTable`/picker (`dist/components.d.ts` — มีแค่ cell `ProductCell`/`ProductStatusCell` ข้างบน); `Combobox` multiple มี แต่ปิดอยู่แสดงแค่จำนวน (ADR-044 D3) | **ย้าย** picker ของ GB เป็น `components/common/product-picker.tsx` + โหมด multiple |
| ข้อความ admin | i18n ของ Medusa admin (`useTranslation`, `src/admin/i18n/json/{en,th}` — ADR-031) | ใช้ตามเดิม (namespace `ecom-common`, `ecom-affiliate`) |
| plugin จาก medusajs.com/integrations | ไม่มี affiliate ที่ตรงกับ model ของเรา (custom module เดิม — ADR เดิมของ spec 05) | — |

Data model: `scope.product_ids?: string[]` ใน JSON เดิม — ไม่มี migration · Workflows: `create-affiliate-program`/`update-affiliate-program` เพิ่ม step `validate-affiliate-scope-products`
(อ่านอย่างเดียว ไม่มี compensation) ก่อน step สร้าง/แก้ · API: `POST /admin/affiliate/programs(/:id)` รับ `scope.product_ids` (กฎ 54); response คืน `scope` ทั้งก้อนตามเดิม ·
Storefront: none (portal ใช้ `/affiliate/products` เดิม)

### Business rules (รอบ 57)
53. (AF-29 — ADR-044 D1) `scope.product_ids`: line item อยู่ในขอบเขตเมื่อ `scope.all` **หรือ** `variant_id ∈ variant_ids` **หรือ** `product_id ∈ product_ids` **หรือ** collection/category ตรงตามเดิม (กฎ 16);
    ใช้ฟังก์ชันเดียว `isLineItemInScope` ทั้งการคิดค่าคอม (attribution — `CommissionLineItem` เพิ่ม `product_id`) และ `/affiliate/products` (`variantsInScope` ส่ง `product.id`;
    `productFiltersForScope` เพิ่ม `{ id: product_ids }` ใน `$or`) — variant ที่สร้างหลังบันทึกโปรแกรมอยู่ในขอบเขตทันที (ไม่ต้องแก้โปรแกรม); กฎ 29 (การ์ด/อัตรา/`rate_varies`) ใช้ตามเดิม
    **จำนวนมาก (ไม่มีเพดาน — owner 2026-12-02)**: (a) `isLineItemInScope` ตรวจ `product_ids`/`variant_ids` ด้วย `Set` ที่สร้างครั้งเดียวต่อโปรแกรมต่อการคำนวณ (ไม่ `Array.includes` ต่อ line);
    (b) `/affiliate/products`: `product_ids` > 1,000 → query สินค้าของ `product_ids` แยกเป็นชุดละ ≤ 1,000 id แล้ว union (dedupe ตาม product id) กับผลของ key อื่น — ไม่ใส่ id เกิน 1,000 ตัวใน filter เดียว
54. (AF-29 — ADR-044 D2) validation ของ `scope.product_ids` ใน `POST /admin/affiliate/programs` และ `POST /admin/affiliate/programs/:id`:
    (a) validator: array ของ string ไม่ว่าง, ไม่ซ้ำ, **ไม่จำกัดจำนวน** — ว่าง/ซ้ำ → 400 `invalid_data` (validator เป็น `.strict()` ตามเดิม);
        body ขนาดใหญ่: สอง route นี้รับ body ที่มี 10,000 id ได้ — **ต้องตั้ง** `bodyParser: { sizeLimit }` ที่ entry `POST` ของสอง route นี้ใน `src/api/admin/affiliate/middlewares.ts` (entry เดิม — ไม่ใช่ `src/api/middlewares.ts`;
        `MiddlewareRoute.bodyParser.sizeLimit` มีใน `@medusajs/framework@2.23.1`) เพราะค่าเริ่มต้นของ body-parser 100kb ไม่พอ (10,000 id ≈ 340 KB) — ตั้ง ≥ 1 MB และบันทึกค่าใน PR;
    (b) step `validate-affiliate-scope-products` (อ่านอย่างเดียว ไม่มี compensation; อยู่ก่อน `create-affiliate-program`/`update-affiliate-program`): ตรวจเฉพาะ id **ที่เพิ่มใหม่**
        (สร้าง = ทุกตัว; แก้ = ตัวที่ไม่อยู่ใน `scope.product_ids` ที่เก็บไว้) ด้วย `query.graph({ entity: "product", fields: ["id"], filters: { id: chunk } })` **ชุดละ ≤ 1,000 id** วนจนครบ
        — id ที่ไม่พบ (รวมที่ soft-delete) → `MedusaError.INVALID_DATA` ข้อความ `Unknown product ids: <20 ตัวแรก>` (+ ` and N more` ถ้าเกิน) → 400 และ**ไม่สร้าง/ไม่แก้**โปรแกรม;
    (c) สินค้าที่ถูกลบหลังบันทึก: id คงอยู่ใน `scope` ไม่ error (ไม่ match line item/สินค้าใด) และ update ที่ส่ง id เดิมนั้นกลับมา**ผ่าน** (ตาม (b) ตรวจเฉพาะ id ใหม่)
55. (AF-30, AF-31 — ADR-044 D3/D4, ADR-018, ADR-031) admin:
    (a) (AF-30) ย้าย `src/admin/components/group-buy/product-picker.tsx` → `src/admin/components/common/product-picker.tsx`: prop `mode: "single" | "multiple"`, `value: string[]`, `onChange(ids: string[])`, `error?`, `errorTestId?` (ค่าเริ่มต้น `<testid>-error`), `data-testid` (บน wrapper; ลูก `<testid>-count`);
        คอลัมน์ชื่อของตารางเลือก = `ProductCell`, คอลัมน์สถานะ = `ProductStatusCell` ของ `@medusajs/dashboard/components` (แทน text/`productStatus.*` เดิม — testid เท่าเดิม; e2e GB ล้มเพราะสองคอลัมน์นี้ → หยุดแจ้ง planner);
        ข้อความย้ายจาก `ecom-group-buy` (`picker.*`) ไป `ecom-common` `productPicker.*` — ค่า `en` เท่าเดิมทุกตัวอักษร, `th` เท่าเดิม; `productStatus.*` ลบเมื่อไม่มีผู้ใช้; GB ส่ง `mode="single"`, `data-testid="gb-product-picker"`, `errorTestId="gb-product-required-error"` — DOM/testid ของ GB เท่าเดิม e2e ของ GB ผ่านโดยไม่แก้;
    (b) (AF-31) โหมด `multiple`: ติ๊กหลายแถวข้ามหน้า/การค้นหา (state = `value` ของฟอร์ม) และช่อง "เลือกทั้งหน้า" ของ `DataTable` (หน้าละ 20); **ไม่จำกัดจำนวน**;
        `<testid>-count` แสดงจำนวนที่เลือก (`N selected`); ใต้ตารางมีรายการ "Selected products" (`<testid>-selected`) **แบ่งหน้าฝั่ง client หน้าละ 10** (ปุ่ม Prev/Next ของ `DataTable.Pagination` หรือ `@medusajs/ui`)
        แถวละสินค้า (`<testid>-selected-row` + `data-product-id`) = `ProductCell` ของ `@medusajs/dashboard/components` (รูปย่อ + ชื่อ — ไม่ประกอบ `Thumbnail` + ชื่อเอง) + `IconButton` ลบ (`<testid>-remove`, ชื่อที่เข้าถึงได้ `Remove <title>` จาก i18n);
        ไม่แสดงสถานะในแถวที่เลือก (ถ้าจะแสดงภายหลังใช้ `ProductStatusCell`);
        ชื่อ/รูปดึง**เฉพาะ id ของหน้าที่แสดง** ด้วย `useProducts({ id: pageIds, fields: "id,title,thumbnail", limit: pageIds.length })` (query string ≤ 10 id เสมอ);
        id ที่ไม่พบ (สินค้าถูกลบ — ไม่มีข้อมูลให้ `ProductCell`) = แถวเดียวกัน (`<testid>-selected-row` + `data-product-id` = id นั้น) ที่แทน `ProductCell` ด้วย `Text` ของ `@medusajs/ui` (`size="small"`, สี `text-ui-fg-subtle`)
        ข้อความ `productPicker.deleted` = en `Deleted product` / th `สินค้าถูกลบแล้ว` ต่อด้วย id เต็มในวงเล็บ (เช่น `Deleted product (prod_01J…)`) + `IconButton` ลบตัวเดียวกัน (`<testid>-remove`, ชื่อที่เข้าถึงได้ `Remove Deleted product`);
        ลบแล้วแถวในตารางเลือกไม่ถูกติ๊ก;
    (c) (AF-31) ฟอร์มโปรแกรม: เมื่อปิด `all` แสดง picker `data-testid="affiliate-program-product-picker"` ต่อจาก collection/category; ค่าเริ่มต้น = `scope.product_ids` ของโปรแกรม (ไม่ตัด id ที่ถูกลบเอง — กฎ 54c ให้บันทึกผ่าน);
        ส่ง `scope` ทั้งก้อน: `{ all: false, collection_ids, category_ids, product_ids, variant_ids? }` — `variant_ids` เดิมคงเสมอ (Q16, กฎ 37a);
        สลับเป็น `all` → คง `product_ids` ไว้ในฟอร์มแต่ไม่ส่ง (เหมือน collection/category เดิม); error "ไม่มีขอบเขต" นับ `product_ids` ด้วย และข้อความ `programForm.errors.scope`
        = en `Select at least one collection, category or product` / th `เลือกคอลเลกชัน หมวดหมู่ หรือสินค้าอย่างน้อยหนึ่งรายการ`; label `programForm.fields.product_ids` = `Products`/`สินค้า`;
        กันกดซ้ำ/`useSingleFlight` และ `ActionMenu` ตามกฎ 37 เดิม

### Acceptance criteria (รอบ 57)
- ☑ AC-273 (AF-29, กฎ 53) unit `src/modules/affiliate/utils/__tests__/{commission,portal,attribution}.unit.spec.ts` (เพิ่ม): `isLineItemInScope({ product_ids: ["prod_a"] }, { product_id: "prod_a", variant_id: "variant_new" })` = true,
  `product_id: "prod_b"` = false, `product_ids: []` ไม่คลุมอะไร; `productFiltersForScope({ product_ids: ["prod_a"] })` = `{ status: "published", $or: [{ id: ["prod_a"] }] }` และรวมกับ key อื่นเป็น union;
  `variantsInScope({ product_ids: ["prod_a"] }, product prod_a ที่มี 2 variant)` คืนทั้ง 2 variant;
  จำนวนมาก (กฎ 53a — ตรวจโครงสร้าง ไม่ใช้เกณฑ์เวลาเพราะ `Array.includes` ก็ผ่าน): spy `Set` constructor (หรือ helper `scopeLookup` ที่ export) → `calculateCommission` ของโปรแกรมที่ `product_ids` 50,000 ตัว
  กับ order 100 line สร้าง lookup ของโปรแกรมนั้น **1 ครั้ง** (ไม่ใช่ต่อ line) และผลถูกต้อง; `planAttribution` (`utils/attribution.ts` — เดิมเขียน `assignAttribution` ซึ่งไม่มีจริง แก้ตอนปิดรอบ 57 ตาม review #735) ก็สร้าง 1 ครั้งต่อโปรแกรมเช่นกัน; static: `utils/{commission,attribution,portal}.ts` ไม่มี `product_ids.includes`/`variant_ids.includes`;
  helper แบ่งชุด (`chunk(ids, 1000)`) ของ 2,500 id ได้ 3 ชุด (1,000/1,000/500) — ใช้ร่วมใน validation และ portal
- ☑ AC-274 (AF-29, กฎ 54) integration http ใหม่ `integration-tests/http/affiliate-program-product-ids.spec.ts`: (1) สร้างโปรแกรม `scope: { product_ids: [P] }` → 200 และ `GET /admin/affiliate/programs/:id` คืน `scope.product_ids = [P]`;
  (2) `product_ids: [P, "prod_missing"]` → 400 `invalid_data` ข้อความมี `prod_missing` และ `GET /admin/affiliate/programs` จำนวนไม่เพิ่ม; (3) update ที่เพิ่ม id ที่ไม่มี → 400 และ `scope` เดิมไม่เปลี่ยน;
  (4) id ซ้ำ / `""` → 400 `invalid_data`; (5) soft-delete P แล้ว**สร้างใหม่**ด้วย `[P]` → 400 แต่ **update** โปรแกรมเดิมที่มี P อยู่แล้วโดยส่ง `[P, Q]` (Q มีจริง) → 200 (กฎ 54c);
  (6) **จำนวนมาก**: สร้างสินค้า 1,100 ตัว (batch ใน `beforeEach`) แล้วสร้างโปรแกรมด้วย `product_ids` ทั้ง 1,100 → 200 และ `GET` คืนครบ 1,100;
      1,100 ตัวจริง + 1 id ที่ไม่มี (อยู่ในชุดที่สอง) → 400 ข้อความมี id นั้น (พิสูจน์ว่าตรวจครบทุกชุด); body 10,000 id (สุ่ม — ไม่มีจริง) → 400 `invalid_data` "Unknown product ids" (ไม่ใช่ 413)
      และข้อความมี ` and 9980 more`
- ☑ AC-275 (AF-29, กฎ 53) integration http (ไฟล์เดียวกัน): Given โปรแกรม published active `scope: { product_ids: [P] }` แล้ว**เพิ่ม variant V2 ให้ P หลังสร้างโปรแกรม** When order (ผ่าน affiliate token ตาม helper เดิมของ AF-3) มี line ของ V2 และ line ของสินค้า Q
  Then มี `CommissionEntry` ของ line V2 (`amount` ตามกฎ 3/11 ด้วย `MathBN`) และไม่มีของ line Q; `GET /affiliate/products?status=active` มีการ์ดของ P ที่ variant รวม V2 และไม่มี Q;
  **จำนวนมาก** (สินค้า 1,100 ตัวชุดเดียวกับ AC-274 (6)): โปรแกรม published active `product_ids` 1,100 → `GET /affiliate/products?status=active` `count` = 1,100 และสินค้าตัวที่ 1,050 (ชุดที่สอง) อยู่ในผลเมื่อไล่ทุกหน้า (กฎ 53b)
- ☑ AC-276 (AF-30, กฎ 55a) static `src/admin/__tests__/medusa-ui.unit.spec.ts` (แก้ path ของ picker): `components/common/product-picker.tsx` ใช้ `useProducts` ของ dashboard ไม่เรียก `sdk.admin.product.list`,
  ไม่มีไฟล์ `components/group-buy/product-picker.tsx`; unit i18n parity เดิม (`en`/`th` key ตรงกัน) ผ่าน และค่า `en` ของ `ecom-common.productPicker.*` เท่าค่าเดิมของ `ecom-group-buy.picker.*`;
  e2e เดิมผ่านโดยไม่แก้: `group-buy-admin-form.spec.ts`, `admin-create-double-submit.spec.ts`, `admin-i18n-group-buy.spec.ts`
- ☑ AC-277 (AF-31, กฎ 55b–c) e2e ใหม่ `e2e/af-31-program-products.spec.ts` (admin `lng=en`, `timezoneId: "Asia/Bangkok"`, `loginAdmin`; สินค้า P1, P2 ที่ชื่อมี token สุ่ม):
  (1) "Create program" → ปิด `affiliate-program-scope-all` → ใน `affiliate-program-product-picker` ค้นหา (`getByRole("searchbox")`) แล้วติ๊ก P1, ค้นหาใหม่แล้วติ๊ก P2 → `affiliate-program-product-picker-selected-row` = 2 แถว ชื่อ P1, P2;
  (2) กด `affiliate-program-product-picker-remove` ในแถว P2 → เหลือ 1 แถว และ checkbox ของ P2 ในตารางไม่ถูกติ๊ก; (3) Save → request `POST /admin/affiliate/programs` body `scope.product_ids` = `[P1.id]` และไม่มี key `variant_ids`;
  (4) เปิดแก้ (menuitem "Edit") → แถวที่เลือกแสดงชื่อ P1 (ดึงชื่อเอง ไม่อยู่ในหน้าแรกของตารางก็ได้ — สร้างสินค้าเพิ่ม ≥ 20 ตัวให้ P1 อยู่หน้า 2 เพราะตารางโหมด `multiple` หน้าละ 20 ตามกฎ 55b; แก้ถ้อยคำตอนปิดรอบ 57 ตาม review #740) → Save → `GET` ได้ `product_ids = [P1.id]` และ `variant_ids` ที่ตั้งผ่าน API ใน setup ไม่เปลี่ยน;
  (5) ปิด `all` โดยไม่เลือกอะไร → Save → `affiliate-program-error-collection_ids` = `Select at least one collection, category or product` และไม่มี POST;
  (6) dblclick Save = 1 POST (กฎ 37); (7) ลบ P1 (admin API) แล้วเปิดแก้ → แถว `Deleted product` + ปุ่มลบ, Save สำเร็จ (200 — กฎ 54c);
  (8) **จำนวนมาก**: setup สร้างสินค้า 120 ตัว (batch API) + โปรแกรมที่ `product_ids` ทั้ง 120 ผ่าน API → เปิดแก้ → `affiliate-program-product-picker-count` = `120 selected`,
      `-selected-row` = 10 แถวต่อหน้า, ไปหน้าสุดท้าย (หน้า 12) เห็นสินค้าตัวที่ 120; ทุก request `GET /admin/products` ที่ picker ยิงมี `id` ≤ 20 ตัวใน query (นับจาก `page.on("request")`);
      ลบ 1 แถว + "เลือกทั้งหน้า" ในตารางหน้าที่มีสินค้าใหม่ 20 ตัว → Save → body `scope.product_ids` 139 ตัว และ `GET` คืน 139
- ☑ AC-278 (AF-31, กฎ 55c, ADR-031) แก้ e2e เดิมได้เฉพาะ `admin-program-form-errors.spec.ts:41` (ข้อความ error ของ scope) — reviewer ตรวจ `git diff --stat -- apps/storefront/e2e`;
  `th`: ข้อความใหม่ทุก key อยู่ใน `src/admin/i18n/json/th/*.json` และผ่าน test parity; e2e affiliate admin เดิม (`affiliate-admin-programs`, `affiliate-admin-forms`, `admin-i18n-*`) ผ่าน

### Test plan (รอบ 57)
| ระดับ | AC |
|---|---|
| unit (backend jest) | AC-273, AC-276 (static/i18n) |
| integration http (ทีละไฟล์ในเครื่อง) | AC-274, AC-275 |
| e2e admin (Playwright) + qa | AC-276 (ชุดเดิม GB), AC-277, AC-278 |
qa (AF-31): ฟอร์มโปรแกรม 1280 — เลือก/ลบสินค้า, เลือกทั้งหน้า, รายการที่เลือก > 100 แบ่งหน้า, เปิดแก้แสดงชื่อ, `th` แสดงไทย; ≤ 5 รูป `docs/evidence/affiliate/AF-31/`

### Non-functional (รอบ 57)
- scale (ไม่มีเพดาน — owner 2026-12-02): query สินค้าเป็นชุดละ ≤ 1,000 id ทั้ง validation และ portal (กฎ 53b, 54b); คิดค่าคอมด้วย `Set` (กฎ 53a); admin ดึงชื่อเฉพาะหน้าที่แสดง (กฎ 55b);
  body สูงสุดที่ทดสอบ 10,000 id (AC-274 (6)) — เกินจากนี้ไม่ได้ทดสอบ; ถ้าวัดแล้ว attribution/portal ช้าเกิน p95 300 ms (spec 07) ที่สินค้าหลักหมื่น → ADR แยก (ตาราง link แทน JSON)
- idempotency/concurrency: ไม่เปลี่ยน (create/update โปรแกรมเดิม); validation อ่านอย่างเดียว

### Tasks (รอบ 57)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| AF-29 | ☑ — backend `scope.product_ids` — คำนวณ eligible (กฎ 53) + validation (กฎ 54) ไม่จำกัดจำนวน (query เป็นชุด, `Set`, body limit) | `src/modules/affiliate/utils/{commission,portal,attribution}.ts` (+ unit — `attribution.ts:78` เรียก `isLineItemInScope` ต่อ line × program), `src/workflows/affiliate/{affiliate-program,attribute-order}.ts`, `src/api/admin/affiliate/validators.ts`, `src/api/affiliate/products/route.ts` (query เป็นชุด), `src/api/admin/affiliate/middlewares.ts` (**ต้องตั้ง** `bodyParser.sizeLimit` ที่ entry `POST` สอง route — กฎ 54a), integration ใหม่ AC-274/275 | ~180 LOC + ~300 LOC test | AC-273–AC-275 | PR เอกสารรอบ 57 | — | ไม่มี (∥ งานรอบ 56/57 ทุกตัว) |
| AF-30 | ☑ — ย้าย product picker เป็น common (กฎ 55a) — ไม่เปลี่ยนพฤติกรรม GB | `src/admin/components/common/product-picker.tsx` (ใหม่ — ย้าย), `components/group-buy/{product-picker.tsx (ลบ),create-campaign.tsx}`, `src/admin/i18n/json/{en,th}/{ecom-common,ecom-group-buy}.json`, `src/admin/__tests__/medusa-ui.unit.spec.ts` | ~150 LOC | AC-276 | PR เอกสารรอบ 57 | ✓ (GB ไม่เปลี่ยน — qa สั้น) | `ecom-group-buy.json` (ถ้ารอบ 56 แตะ GB admin — ตัวหลัง sync) |
| AF-31 | ☑ — ฟอร์มโปรแกรมเลือกสินค้า (กฎ 55b–c) — ไม่จำกัดจำนวน, รายการที่เลือกแบ่งหน้า | `common/product-picker.tsx` (โหมด multiple + เลือกทั้งหน้า + รายการที่เลือกแบ่งหน้า), `components/affiliate/program-form.tsx`, `lib/affiliate.ts` (type), `lib/affiliate-program-form.ts` (+ unit), i18n `ecom-affiliate`/`ecom-common` (en/th), e2e ใหม่ AC-277 + แก้ AC-278 | ~350 LOC + ~250 LOC test (เกิน ~450 LOC โค้ด หยุดแจ้ง planner — แยกรายการที่เลือกเป็น task) | AC-277, AC-278 | AF-29, AF-30 | ✓ | — |

ลำดับ: AF-29 ∥ AF-30 → AF-31 · ขนานกับ SFUI-26x ทุกตัว (คนละ app/ไฟล์) และกับรอบ 56 ได้ (ไม่รอกลุ่มชำระเงิน) · integration ของ AF-29 หนัก — จำกัดพร้อมกันตามเครื่อง

### Open questions (รอบ 57)
ไม่มีคำถามค้าง — ~~Q-R57-A1~~ (owner 2026-12-02): รับ ADR-044 D2–D4 **ยกเว้นเพดาน 100 สินค้า → ไม่จำกัดจำนวน** (กฎ 53a–b, 54, 55b; AC-273–AC-277 กรณีจำนวนมาก)

## Follow-up AF-N4 (2026-12-19 — bug เงิน: `scope` ของโปรแกรม merge กับค่าเดิม)
Status: done (session หลักเปิด 2026-12-19 — base `develop` เพราะอยู่ในโค้ดที่ release แล้ว) · ต่อจากกฎ 55, AC-278 (เลข AC-391 สูงกว่าทั้ง develop (AC-372) และ `feature/xendit-payout` (ถึง AC-390) — กันชนตอนรวม branch)
ที่มา: `updateAffiliateProgramStep` เรียก `updateAffiliatePrograms(input)` — ใน Medusa 2.23.1 `MikroOrmBaseRepository.update` ใช้ `assign(entity, data, { mergeObjectProperties: true })`
จึง **merge** JSON `scope` กับค่าเดิม: แอดมินเปลี่ยน `{ all: true }` → `{ product_ids: [P] }` ได้ `{ all: true, product_ids: [P] }` → `isLineItemInScope` เห็น `all` → ค่าคอมคิดทั้งร้าน (จ่ายเกิน);
red จริงบน develop `5314cb2b`: order สินค้า P + Q ได้ entry 2 แถว (฿100 + ฿100) แทน 1 แถว (`docs/evidence/affiliate/AF-N4-tests.txt`)
Out of scope: แก้ entry ที่คิดไปแล้ว (กฎ 5 — ops ตรวจย้อนหลังเอง) · `payout_info` ของ `update-affiliate.ts` (แก้ใน XP-N1 #850 บน `feature/xendit-payout` — spec 12 กฎ 23)

### Business rules (AF-N4)
56. (AF-N4) `scope` ของโปรแกรม = **แทนที่ทั้งก้อน** เมื่อ `POST /admin/affiliate/programs/:id` ส่ง `scope` (ไม่ส่ง = คงเดิม): step `update-affiliate-program` ส่ง key ของ `scope` เดิมที่ไม่อยู่ในค่าใหม่เป็น
    `undefined` (helper `replaceScope` ใน `src/workflows/affiliate/affiliate-program.ts` — แบบเดียวกับ `app_metadata` ของ `updateAuthIdentities` ใน CLAUDE.md) — ค่าใน `scope` เป็น boolean/array (array ถูกแทนที่ทั้งก้อนอยู่แล้ว ไม่มี object ซ้อน);
    compensation อ่าน `scope` ปัจจุบันแล้วคืน `scope` เดิมทั้งก้อนด้วยวิธีเดียวกัน; `scope` ที่เก็บหลังบันทึก = ค่าที่ส่งตรงตัว
    (b) ผู้เรียกต้องส่ง `scope` ครบทุก key ที่ต้องการคง — ฟอร์มแก้โปรแกรมของ admin ส่ง `scope` ทั้งก้อนเสมอ (รวม `variant_ids` ที่ UI แก้ไม่ได้ — Q16, กฎ 37a/55c)
        จึงต้อง**โหลดค่าล่าสุด**ก่อนเปิดฟอร์ม: เมนู Edit ของตาราง Programs เรียก `GET /admin/affiliate/programs/:id` (`queryClient.fetchQuery` `staleTime: 0`)
        แล้วเปิด Drawer ด้วยค่านั้น — ไม่ใช้แถวของตาราง (QueryClient ของ dashboard มี staleTime จึงอาจเก่ากว่า DB เช่น `variant_ids` ที่ตั้งผ่าน API หลังโหลดรายการ
        ซึ่งเดิมรอดเพราะ backend merge); กด Edit ซ้ำระหว่างรอถูกข้าม (single-flight), GET ล้ม → toast error ไม่เปิดฟอร์ม

### Acceptance criteria (AF-N4)
- ☑ AC-391 (AF-N4, กฎ 56) integration http ใหม่ `integration-tests/http/affiliate-program-scope-replace.spec.ts`: (1) โปรแกรม published active `{ all: true }` → update `{ product_ids: [P] }`
  → `scope` ที่เก็บ = `{ product_ids: [P] }` และ order (affiliate token) ของ P + Q มี `CommissionEntry` เฉพาะ line P (฿100 ตามกฎ 3) — line Q ไม่มี entry (ค่าคอม 0);
  (2) `{ product_ids: [P], category_ids: [C] }` → `{ all: true }` → เก็บ `{ all: true }`; (3) `{ product_ids: [P, Q] }` → `{ variant_ids: [Vq] }` → เก็บ `{ variant_ids: [Vq] }`;
  (4) update ที่ไม่ส่ง `scope` → `scope` คงเดิม; (5) compensation (workflow ทดสอบ = `updateAffiliateProgramStep` + step ที่ล้ม): `{ product_ids: [P] }` → `{ all: true }` แล้วล้ม → เก็บ `{ product_ids: [P] }`;
  unit `src/workflows/affiliate/__tests__/replace-scope.unit.spec.ts`: key เดิมที่ไม่อยู่ในค่าใหม่เป็น `undefined`, ค่าเดิมที่ไม่ใช่ object → คืนค่าใหม่ตรงตัว; AC-274/AC-275 (`affiliate-program-product-ids.spec.ts`) ยังผ่าน;
  (กฎ 56b) e2e เดิม**ไม่แก้**: AC-277 (4) `e2e/af-31-program-products.spec.ts` (ตั้ง `variant_ids` ผ่าน API หลังโหลดตาราง → เปิดแก้ เปลี่ยนชื่อ Save → `variant_ids` คงเดิม — ล้มใน CI ของ #852 ก่อนแก้ฟอร์ม),
  AC-277 (7) (body ของ Save ยังมี `scope.product_ids`), AC-42 `affiliate-admin-programs.spec.ts` และ e2e admin ที่เปิด/ปิดฟอร์มแก้โปรแกรม (focus/Escape/dblclick) ผ่าน

### Tasks (AF-N4)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| AF-N4 | ☑ — `scope` ของโปรแกรมแทนที่ทั้งก้อนทั้ง update และ compensation (กฎ 56) + ฟอร์ม admin เปิดแก้ด้วยค่าล่าสุด (กฎ 56b) | `src/workflows/affiliate/affiliate-program.ts` (+ unit), `integration-tests/http/affiliate-program-scope-replace.spec.ts` (ใหม่), `src/admin/components/affiliate/programs-table.tsx`, `src/admin/lib/affiliate.ts` | S | AC-391 | — | — | — |

## Follow-up AF-N5 (2026-12-19 — การแก้โปรแกรมพร้อมกัน + scope ว่าง)
Status: done (session หลักเปิด 2026-12-19 จาก review/qa ของ AF-N4 #852 — base `develop`) · ต่อจากกฎ 56b, AC-391 (AC-392 ขึ้นไป สูงกว่าทุก branch ณ วันเปิด: develop AC-372, `feature/xendit-payout` AC-390, #852 AC-391)
ที่มา: (1) review #852 — `update-affiliate-program` อ่าน `previous` (ค่าที่ใช้คืนตอน compensation) โดยไม่มี lock จึงอ่านก่อนอีก request เขียนได้ และแอดมิน 2 คนที่เปิด Drawer ค้าง
กด Save ทีหลังทับค่าของอีกคนทั้งก้อน (scope แทนที่ทั้งก้อน — กฎ 56) โดยไม่รู้ตัว; (2) qa #852 — API รับ `scope` ว่าง (`{}`, `{ all: false }`) ทั้งที่ฟอร์มกันไว้ → โปรแกรมที่ไม่มีสินค้าใดได้ค่าคอม
Out of scope: lock ของการลบโปรแกรม (ลบได้เฉพาะ draft — ไม่มี entry อ้าง)

### Business rules (AF-N5)
57. (AF-N5) การแก้โปรแกรม (`POST /admin/affiliate/programs/:id`) ทำ**ใต้ lock ต่อโปรแกรม** key `affiliate-program:<id>` (`affiliateProgramLockKey`) เป็น step แยก
    (`acquireLockStep` ก่อน `validate-affiliate-scope-products` → `update-affiliate-program` → `releaseLockStep`; ล้มกลางทาง → compensation คืนค่าเดิมก่อนปล่อย lock)
    body รับ `expected_updated_at` (ISO date, ไม่บังคับ): ส่งมาและไม่ตรง `updated_at` ปัจจุบัน (เทียบระดับ ms เท่าที่ API ส่งออก) → **409** `{ type: "conflict", code: "AFFILIATE_PROGRAM_CHANGED" }`
    (`modules/affiliate/errors.ts` + `BUSINESS_CONFLICT_CODES`) ก่อนเขียนใดๆ — ตรวจใน step `update-affiliate-program` ใต้ lock เดียวกับการเขียน; ไม่ส่ง = ไม่ตรวจ (ผู้เรียก API เดิม)
    (a) ฟอร์มแก้โปรแกรมของ admin (Drawer — โหลดค่าล่าสุดตอนเปิดตามกฎ 56b) ส่ง `updated_at` ที่โหลดมาเป็น `expected_updated_at` เสมอ; ได้ 409 → toast `programForm.conflict`
        (i18n en/th: "ถูกแก้โดยผู้อื่น ปิดแล้วเปิดแก้ใหม่เพื่อโหลดค่าล่าสุด") แทนข้อความของ API, Drawer ยังเปิด (การแก้ไม่หาย) และโหลดรายการใหม่ — FetchError ของ JS SDK ไม่เก็บ `code` จึงตัดสินจาก status 409 (`isConflict` ใน `src/admin/lib/fetch-error.ts`)
58. (AF-N5) `scope` ว่างถูกปฏิเสธ **400** ทั้งสร้างและแก้: ต้อง `all: true` หรือมีอย่างน้อยหนึ่ง id ใน `variant_ids`/`product_ids`/`collection_ids`/`category_ids`
    (`{}`, `{ all: false }`, ทุกรายการว่าง → 400; refine ของ `ProgramScope` ใน `src/api/admin/affiliate/validators.ts`) — ตรงกับกฎของฟอร์ม (variant อย่างเดียวผ่าน — Q16);
    ตรวจแล้ว integration/e2e เดิมไม่มีที่สร้าง scope ว่างผ่าน API

### Acceptance criteria (AF-N5)
- ☑ AC-392 (AF-N5, กฎ 57) integration http ใหม่ `integration-tests/http/affiliate-program-concurrency.spec.ts`: (1) ยิง update 2 ครั้งพร้อมกันด้วย `expected_updated_at` เดียวกัน → 200 หนึ่งครั้ง + 409 `AFFILIATE_PROGRAM_CHANGED`
  หนึ่งครั้ง และค่าที่เก็บ = ของ request ที่ได้ 200 (red บน #852: 200 + 200); (2) update สำเร็จแล้วส่ง `expected_updated_at` เดิม (ค่าเก่า) → 409 ไม่เขียน (name/scope คงเดิม) ส่วน `updated_at` ล่าสุด → 200;
  (3) ไม่ส่ง `expected_updated_at` → 200 (ไม่ตรวจ); (4) `expected_updated_at` ไม่ใช่วันที่ → 400; unit: `BUSINESS_CONFLICT_CODES` มี `AFFILIATE_PROGRAM_CHANGED`, `isConflict` (FetchError 409 เท่านั้น),
  body ของฟอร์มแก้ + `expected_updated_at` ผ่าน validator ของ update; (กฎ 57a) e2e ใหม่ `e2e/af-n5-program-conflict.spec.ts`: เปิด Drawer ค้าง อีกคนแก้ผ่าน API แล้ว Save → POST มี `expected_updated_at`
  = `updated_at` ที่โหลด ได้ 409 + toast `programForm.conflict` Drawer ยังเปิดและค่าของอีกคนไม่ถูกทับ; ปิดแล้วเปิดแก้ใหม่ → Save 200 (red ก่อนแก้ฟอร์ม: 200 ทับค่า);
  AC-391 (`affiliate-program-scope-replace.spec.ts`), AC-274/AC-275, AC-7 (`affiliate-admin.spec.ts`) และ e2e admin ของฟอร์มโปรแกรม (AC-277, AC-42, AC-49 ฯลฯ) ยังผ่าน
- ☑ AC-393 (AF-N5, กฎ 58) integration เดียวกัน: สร้างด้วย `{}`, `{ all: false }`, `all: false` + ทุกรายการว่าง → 400 และไม่มีโปรแกรมถูกสร้าง; แก้ด้วยค่าเดียวกัน → 400 และ `scope` เดิมคงอยู่;
  `{ all: true }`, variant อย่างเดียว, collection หนึ่งรายการ → สร้างได้ (red บน #852: 200)

### Tasks (AF-N5)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| AF-N5 | ☑ — lock ต่อโปรแกรม + `expected_updated_at` → 409 `AFFILIATE_PROGRAM_CHANGED` (กฎ 57) + toast ของฟอร์มแก้ (กฎ 57a) + validator กัน scope ว่าง (กฎ 58) | `src/workflows/affiliate/affiliate-program.ts`, `src/api/admin/affiliate/validators.ts`, `src/modules/affiliate/errors.ts`, `src/api/error-handler.ts`, `src/admin/components/affiliate/program-form.tsx`, `src/admin/lib/{affiliate,fetch-error}.ts`, `src/admin/i18n/json/{en,th}/ecom-affiliate.json`, `integration-tests/http/affiliate-program-concurrency.spec.ts` (ใหม่), `e2e/af-n5-program-conflict.spec.ts` (ใหม่) | S | AC-392, AC-393 | AF-N4 | ✓ (toast) | AF-N4 (`affiliate-program.ts`, `program-form.tsx`) |

## Follow-up AF-N6 (2026-12-19 — `expected_updated_at` ที่ไม่ใช่วันเวลาได้ 409 แทน 400)
Status: draft (session หลักเปิด 2026-12-19 จาก qa/review ของ AF-N5 #858 — base `develop`) · ต่อจากกฎ 58, AC-393 (AC-398 สงวนไว้ — สูงกว่าทุก branch ณ วันเปิด:
develop AC-393, `feature/xendit-payout` AC-397; ~~feature branch ใช้ AC-399 ขึ้นไป~~ — ล้าสมัย: เลข AC ล่าสุดดูหัวข้อ "Follow-up AF-N7")
ที่มา: `AdminUpdateAffiliateProgram` ใช้ `expected_updated_at: z.coerce.date().optional()` (`src/api/admin/affiliate/validators.ts`, zod 4.6.7) — coerce เรียก `new Date(value)`
จึงรับ `null`/`0`/`false` เป็น epoch (`1970-01-01T00:00:00.000Z`) และตัวเลขใดๆ เป็นวันที่ → step `update-affiliate-program` เทียบไม่ตรง `updated_at` → **409** `AFFILIATE_PROGRAM_CHANGED`
(บอกผู้เรียกว่า "มีคนแก้ไปแล้ว" ทั้งที่ส่งค่าผิดรูป) แทน 400; string วันที่ล้วนที่ `new Date` parse ได้ (เช่น `"2026-12-19"`) ก็ได้ 409 เช่นกัน มีแค่ `""`/string ที่ parse ไม่ได้ (และ object) ที่ได้ 400 อยู่แล้ว (AC-392 (4) ทดสอบแค่ `"not-a-date"`)
Out of scope: บังคับส่ง `expected_updated_at` (ไม่ส่ง = ไม่ตรวจตามกฎ 57 — เปลี่ยนเป็นบังคับต้องให้ owner ตัดสิน) · `starts_at`/`ends_at`/`period_*`/query `from`/`to` ที่ใช้ `z.coerce.date` เหมือนกัน (Q-AFN6-1)

### Business rules (AF-N6)
59. (AF-N6) `expected_updated_at` ของ `POST /admin/affiliate/programs/:id` รับเฉพาะ **string วันเวลา ISO 8601** (รูปเดียวกับ `updated_at` ที่ API ส่งออก เช่น `2026-12-19T03:04:05.678Z`;
    มี offset ได้ — `z.iso.datetime({ offset: true })` ของ zod 4 แล้ว transform เป็น `Date`; offset ต้องมี colon เช่น `+07:00` — `+0700` ไม่มี colon ถูกปฏิเสธเป็น 400 (zod 4.6.7)) — ค่าอื่นทุกชนิด (`null`, ตัวเลขรวม `0`, boolean, `""`, string ที่ไม่ใช่วันเวลา ISO
    เช่น `"not-a-date"`/`"2026-12-19"` ไม่มีเวลา, object/array) → **400** `invalid_data` จาก validator ก่อนเข้า workflow (ไม่ acquire lock ไม่เขียน)
    ไม่ส่ง field (`undefined`) = ไม่ตรวจ เหมือนกฎ 57; ค่าที่ถูกต้อง = พฤติกรรมเดิมของกฎ 57 ทุกข้อ (ตรง → 200, ไม่ตรง → 409); type ที่ workflow รับยังเป็น `Date` (ไม่แก้ `affiliate-program.ts`)

### Acceptance criteria (AF-N6)
- ☑ AC-398 (AF-N6, กฎ 59) integration `integration-tests/http/affiliate-program-concurrency.spec.ts` (เพิ่มใน describe "optimistic concurrency"): update ด้วย `expected_updated_at`
  แต่ละค่า `null`, `0`, `1734567890000`, `true`, `""`, `"not-a-date"`, `"2026-12-19"`, `{}` → **400** (ไม่ใช่ 409) และ `name`/`updated_at` ของโปรแกรมใน DB คงเดิม (red บน develop: `null`/`0`/ตัวเลข/`true`/`"2026-12-19"` ได้ 409);
  `updated_at` ปัจจุบันที่ API ส่งออก → 200 และค่าเดียวกันแปลงเป็น offset `+07:00` (เวลาเดียวกัน) → 200; AC-392 (1)–(4) และ AC-393 ในไฟล์เดียวกันยังผ่าน;
  unit `src/admin/lib/__tests__/affiliate-program-form.unit.spec.ts` "is accepted by the update validator together with expected_updated_at" (body ของฟอร์มแก้ → `Date`) ยังผ่าน;
  e2e `e2e/af-n5-program-conflict.spec.ts` (AC-392 กฎ 57a) ยังผ่านใน CI (ฟอร์มส่ง `updated_at` ของ API ตรงตัว — ไม่ต้องรันในเครื่อง)

### Tasks (AF-N6)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| AF-N6 | ☑ — validator ของ `expected_updated_at` รับเฉพาะ string วันเวลา ISO → ค่าอื่น 400 แทน 409 (กฎ 59) | `src/api/admin/affiliate/validators.ts`, `integration-tests/http/affiliate-program-concurrency.spec.ts` | S | AC-398 | — | — | — |

### Open questions (AF-N6)
- ~~**Q-AFN6-1**~~ ✅ **owner ตอบ (ก) 2026-12-19** → AF-N7 (กฎ 60, AC-405); คำถามเดิม: (ไม่ block AF-N6) `starts_at`/`ends_at` ของสร้าง/แก้โปรแกรม และ `period_from`/`period_to` ของ `POST /admin/affiliate/payouts` ใช้ `z.coerce.date()` เหมือนกัน
  → `null`/ตัวเลขผ่านเป็น epoch/วันที่ (เช่นสร้างโปรแกรม `starts_at: null` ได้ window เริ่ม 1970) ทางเลือก: (ก) **[แนะนำ]** task follow-up แยกใช้กฎเดียวกับกฎ 59 กับ body ทุกช่องวันที่ของ
  spec 05 (~20 LOC + เคส integration; ฟอร์ม admin ส่ง ISO อยู่แล้ว) — ช่องใน query (`from`/`to` ของ summary) เป็น string เสมอจึงไม่มีปัญหา null; (ข) คงไว้ (admin เท่านั้น ฟอร์มกันอยู่แล้ว)

## Follow-up AF-N7 (2026-12-19 — ช่องวันที่ใน body ของ admin affiliate รับเฉพาะวันเวลา ISO)
Status: draft (owner ตอบ Q-AFN6-1 = (ก) 2026-12-19 — base `develop`) · ต่อจากกฎ 59, AC-398 (AC-405 สงวนไว้ — สูงกว่าทุก branch ณ วันเปิด:
develop AC-398, `feature/xendit-payout` AC-404; feature branch ใช้ AC-407 ขึ้นไป — AC-406 = GB-N8 spec 04)
ที่มา: `src/api/admin/affiliate/validators.ts` (develop `4d71fc02`) ยังใช้ `z.coerce.date()` กับ body 4 ช่อง — `starts_at`/`ends_at` ของ `programFields` (บรรทัด 39–40;
ใช้ทั้ง `AdminCreateAffiliateProgram` บรรทัด 50 และ `AdminUpdateAffiliateProgram` บรรทัด 59 ผ่าน `.partial()`) และ `period_from`/`period_to` ของ `AdminCreatePayout`
(บรรทัด 130–131) → `null`/`0`/`false` ผ่านเป็น epoch 1970 และตัวเลขใดๆ เป็นวันที่ (เช่นสร้างโปรแกรม `starts_at: null` ได้ window เริ่ม 1970; แก้โปรแกรม `starts_at: null`
ย้ายวันเริ่มไป 1970 — workflow ตรวจแค่ `starts_at < ends_at` ที่ `src/workflows/affiliate/affiliate-program.ts:151–154`)
ทั้ง 4 ช่องเป็น `model.dateTime()` ไม่ nullable (`modules/affiliate/models/affiliate-program.ts:7–8`, `models/payout.ts:8–9`) — `null` ไม่เคยมีความหมาย (ไม่มี "ไม่มีวันจบ")
ผู้ส่งจริงส่ง ISO อยู่แล้ว (ตรวจ develop): ฟอร์ม admin ส่ง `Date` จาก `DatePicker` ของ `@medusajs/ui` (`program-form.tsx`, `payout-form.tsx:155`; body type `Date` ที่
`src/admin/lib/affiliate.ts:103–104,128`) ผ่าน `sdk.client.fetch` ซึ่ง `JSON.stringify` → `Date.toJSON()` = `YYYY-MM-DDTHH:mm:ss.sssZ`; ฟอร์มแก้ส่งเฉพาะวันที่ที่เปลี่ยน
(`omitUnchangedDates` — `src/admin/lib/affiliate-program-form.ts:188–194`); integration/e2e ที่ยิง route เหล่านี้ใช้ `.toISOString()`/string ISO (`affiliate-admin.spec.ts:47–48,533–534,837–838`,
`e2e/af-31-program-products.spec.ts:67–68`)
Out of scope: query `from`/`to` ของ `GET /admin/affiliate/summary` (`validators.ts:145–146`) และของ portal `src/api/affiliate/validators.ts:32` (query เป็น string เสมอ ไม่มี `null`/ตัวเลข — owner
สั่งเฉพาะ body) · นอก affiliate: `src/api/admin/group-buy/validators.ts:30–31` (`starts_at` `.nullish()` = ไม่กำหนดวันเริ่ม, `ends_at`) ใช้ `z.coerce.date()` เหมือนกัน — รายงานไว้ ไม่รวม (Q-AFN7-1)
· validator ของ payout บน `feature/xendit-payout` (ถ้ามีช่องวันที่ใหม่ให้ใช้กฎนี้ตอน sync)

### Business rules (AF-N7)
60. (AF-N7) ช่องวันที่ใน body ของ admin route affiliate — `starts_at`/`ends_at` ของ `POST /admin/affiliate/programs` และ `POST /admin/affiliate/programs/:id`,
    `period_from`/`period_to` ของ `POST /admin/affiliate/payouts` — ใช้กฎเดียวกับกฎ 59: รับเฉพาะ **string วันเวลา ISO 8601 ที่มี `Z` หรือ offset แบบมี colon**
    (`z.iso.datetime({ offset: true })` แล้ว transform เป็น `Date`; ใช้ schema ตัวเดียวร่วมกับ `expected_updated_at` ในไฟล์เดียวกัน) — ค่าอื่น (`null`, ตัวเลขรวม `0`, boolean, `""`,
    วันที่ล้วน `"2026-12-19"`, วันเวลาไม่มี offset `"2026-12-19T10:00:00"`, offset ไม่มี colon `+0700`, object) → **400** `invalid_data` ก่อนเข้า workflow (ไม่สร้าง/ไม่แก้/ไม่ lock)
    (a) ความหมายเดิมคง: สร้าง = ทั้ง 4 ช่องบังคับ (ขาด → 400 เหมือนเดิม); แก้โปรแกรม = ไม่ส่ง (`undefined`) = ไม่แก้ช่องนั้น; `starts_at < ends_at` (กฎ 10) /
        `period_from < period_to` ยังตรวจหลังแปลงเป็น `Date` เหมือนเดิม; type ที่ workflow รับยังเป็น `Date` (ไม่แก้ workflow)
    (b) ไม่แก้ฟอร์ม admin (ส่ง ISO `Z` อยู่แล้ว) — unit ที่ป้อน body ของฟอร์ม (มี `Date`) ให้ validator ตรงๆ ต้องแปลงเป็นรูปที่ส่งจริงก่อน (`JSON.parse(JSON.stringify(body))`)
        เพราะ validator ไม่รับ object `Date` อีก (HTTP JSON ไม่มี `Date`)

### Acceptance criteria (AF-N7)
- ☑ AC-405 (AF-N7, กฎ 60) integration http ใหม่ `integration-tests/http/affiliate-admin-dates.spec.ts`: แต่ละค่า `null`, `0`, `1734567890000`, `true`, `""`, `"2026-12-19"`,
  `"2026-12-19T10:00:00"`, `"2026-12-19T10:00:00+0700"`, `{}` →
  (1) สร้างโปรแกรมโดยใส่ค่านั้นที่ `starts_at` (และอีกรอบที่ `ends_at`) → **400** และ `GET /admin/affiliate/programs` ไม่มีโปรแกรมใหม่ (red บน develop: `starts_at` = `null`/`0`/ตัวเลข/`true` ได้ 200 window เริ่ม 1970; ช่อง `ends_at` บางค่าได้ 400 จาก refine ข้ามช่องอยู่แล้ว — ยัง assert ครบทุกค่า);
  (2) แก้โปรแกรมที่มีอยู่ด้วย `{ starts_at: <ค่า> }` (และ `{ ends_at: <ค่า> }`) → **400** และ `starts_at`/`ends_at`/`updated_at` ใน DB คงเดิม;
  (3) สร้าง payout ด้วยค่านั้นที่ `period_from` (และ `period_to`) ของ affiliate ที่มีอยู่ → **400** และ `GET /admin/affiliate/payouts` ไม่มี payout ใหม่;
  ค่าถูก: ISO `Z` (`toISOString()`) และเวลาเดียวกันแบบ `+07:00` → สร้างโปรแกรม/แก้โปรแกรม/สร้าง payout ได้ 200 และค่าที่เก็บเท่ากัน (ms เดียวกัน); แก้โปรแกรมโดยไม่ส่งวันที่ → 200 วันที่เดิมคง;
  ส่งครบแต่ `ends_at` ≤ `starts_at` / `period_to` ≤ `period_from` → 400 เหมือนเดิม; unit `src/admin/lib/__tests__/affiliate-program-form.unit.spec.ts` (ทุกเคสที่เรียก
  `AdminCreateAffiliateProgram`/`AdminUpdateAffiliateProgram.safeParse`) และ `affiliate-payout.unit.spec.ts` "sends the Dates from DatePicker and passes the AF-5 validator" ผ่านด้วย body รูป JSON (กฎ 60b);
  AC-391/392/393/398, `affiliate-admin.spec.ts` และ e2e admin ของฟอร์มโปรแกรม/payout (`affiliate-admin-programs`, `affiliate-admin-payout-create`, `admin-program-form-edit`, `af-n5-program-conflict`) ยังผ่านใน CI

### Tasks (AF-N7)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa | ชนไฟล์ |
|----|------|------|------|----|---------|------|------|
| AF-N7 | ☑ — `starts_at`/`ends_at`/`period_from`/`period_to` ใน body ของ admin affiliate รับเฉพาะวันเวลา ISO มี offset → ค่าอื่น 400 (กฎ 60) | `src/api/admin/affiliate/validators.ts`, `integration-tests/http/affiliate-admin-dates.spec.ts` (ใหม่), `src/admin/lib/__tests__/affiliate-{program-form,payout}.unit.spec.ts` | S | AC-405 | — | — (ไม่แก้ฟอร์ม) | — |

### Open questions (AF-N7)
- ~~**Q-AFN7-1**~~ ✅ **owner ตอบ (ก) 2026-12-19** → GB-N8 (spec 04 กฎข้อ 61, AC-406); คำถามเดิม: (ไม่ block AF-N7) `POST`/แก้แคมเปญ group buy ของ admin (`src/api/admin/group-buy/validators.ts:30–31`) ใช้ `z.coerce.date()` เหมือนกัน → `ends_at: 0`/`true` ผ่านเป็น 1970
  และ `starts_at: 0` ได้วันเริ่ม 1970 (`starts_at` เป็น `.nullish()` — `null`/ไม่ส่งผ่านโดยไม่ coerce และส่งต่อเป็นวันเริ่มของ Medusa campaign ซึ่ง nullable — ต้องคงไว้) ทางเลือก: (ก) **[แนะนำ]** task follow-up spec 04 ใช้กฎเดียวกับกฎ 60 โดย `starts_at` รับ ISO หรือ `null`
  (~10 LOC + เคส integration); (ข) คงไว้ (admin เท่านั้น ฟอร์มส่ง ISO)

## Open questions (รอบ 32 — 2026-11-17)
- ~~**Q21**~~ ✅ **owner ตอบ ก 2026-11-17** → `hold_days` และ `attribution_window_days` ≤ 36500 รวมใน GB-17 (spec 04 กฎข้อ 40 (ข), AC-60 (c)); คำถามเดิม:
  (planner รอบ 32 พบระหว่างตรวจ GB-17 — spec 04 กฎข้อ 40; ตรวจ develop `a9fec926`) `hold_days` ที่ผ่าน validator (`apps/backend/src/api/admin/affiliate/validators.ts:31` `.int().min(0)`) แต่ใหญ่เกินประมาณ 99,979,000 วัน ((8.64e15 − เวลาปัจจุบัน ~1.79e12 ms) ÷ 86,400,000)
  ทำให้ `matures_at: new Date(now + entry.hold_days * DAY_MS)` (`src/workflows/affiliate/attribute-order.ts:206`) เป็น Invalid Date (เกิน `Date` สูงสุด 8.64e15 ms) → workflow attribution ของ order ที่อยู่ในโปรแกรมนั้นล้มตอนบันทึก entry (order ไม่กระทบ แต่ affiliate ไม่ได้ค่าคอม และพบตอนมี order แล้วเท่านั้น);
  GB-17 จำกัดที่ int4 (2147483647) ซึ่งยังใหญ่กว่านี้ (`attribution_window_days` ไม่สร้าง `Date` จึงไม่มีปัญหานี้):
  (ก) **[แนะนำ]** เพดานทางเทคนิค `hold_days ≤ 36500` (100 ปี) และ `attribution_window_days ≤ 36500` ใน validator → 400 `invalid_data` — เหตุผล: ค่าจริงทางธุรกิจไม่ถึงหลักร้อยวัน ตัวเลขนี้แค่กันข้อมูลพัง ไม่จำกัดการใช้งาน;
      ผลกระทบ: +~10 LOC + เคส integration ใน `affiliate-admin.spec.ts` รวมใน GB-17 (ไฟล์เดียวกัน) ถ้าตอบก่อน GB-17 เริ่ม ไม่งั้นเปิด AF-24 แยก (~30 LOC)
  (ข) เพดานทางธุรกิจที่ owner กำหนด (เช่น `hold_days ≤ 365`) — ผลกระทบ: ขนาดเท่า (ก) แต่เป็นกฎธุรกิจใหม่ที่ admin รู้สึกได้ ต้องบอกในฟอร์ม
  (ค) คงแค่ int4 ของ GB-17 — ผลกระทบ: ไม่มีงานเพิ่ม; admin กรอกค่าเกินประมาณ 99,979,000 วันได้แล้ว attribution ล้มเงียบ (admin เท่านั้น โอกาสต่ำ)

## Open questions (รอบ 12 — ปิดแล้ว)
- ~~Q19~~ ตัดสินแล้ว (owner 2026-10-28): **(ข) ให้ค่าคอม** → กฎ 41, AF-16, spec 04 กฎข้อ 27; คำถามเดิม (review #185 GB-5) order ของ group buy **ไม่ได้ค่าคอม affiliate** ในทางปฏิบัติ: attribution (AF-3) อ่าน `cart.metadata.affiliate_token` แต่ draft order ของกลุ่มสร้างด้วย
  `createOrderWorkflow` (GB-3) จึงไม่ผูก cart — ทางเลือก: (ก) **[แนะนำ] ตั้งใจไม่ให้ค่าคอมใน v1** แล้วบันทึกเป็นกฎ (group buy ลดราคาแรงอยู่แล้ว ไม่ซ้อนแรงจูงใจ, ไม่แตะ flow
  เงินที่เพิ่ง merge, ไม่มีงานเพิ่ม — affiliate ยังได้ค่าคอมจาก order ปกติ); (ข) ให้ค่าคอม: ตอน join คัดลอก `affiliate_token` จาก cart ลง `metadata` ของ draft order และ attribution
  อ่าน `order.metadata` เมื่อไม่มี cart (เวลาอ้างอิงกฎ 24 = `created_at` ของ order หลังแปลง หรือของ draft — ต้องตัดสินด้วย) ~150 LOC แตะ GB-3 + AF-3
- ~~Q20~~ ตัดสินแล้ว (owner 2026-10-28): **(ข)** ตัวเลข 10–12 หลักหลังตัด `-`/ช่องว่าง → กฎ 39a, AF-15; คำถามเดิม (AF-12b #165, กฎ 37b) รูปแบบ `account_number`: (ก) ไม่บังคับรูปแบบ (ตอนนี้ — admin กรอกเองและโอนด้วยมือ); (ข) **[แนะนำ]** ตัด `-`/ช่องว่างแล้วต้องเป็นตัวเลข 10–12 หลัก
  (ความยาวเลขบัญชีธนาคารไทยที่ใช้ทั่วไป) ตรวจทั้ง API (AF-15) และฟอร์ม — กันพิมพ์ผิดก่อนโอนเงินจริง ต้นทุนต่ำ; (ค) รูปแบบต่อธนาคาร (ซับซ้อนเกิน v1). ถ้าเลือก (ข) planner เพิ่มในกฎ 39a ก่อน AF-15 เริ่ม

## Open questions (รอบ 6–7)
- ~~Q10~~ ตัดสินแล้ว (owner 2026-10-26): เมื่อหลายโปรแกรม active นับค่าคอม**เฉพาะโปรแกรมที่ window คลุมวันคลิก** (ตามที่ #77 ทำ) — กฎ 24a, AC-23
- ~~Q11~~ ตัดสินแล้ว (owner 2026-10-26, รอบ 7): payout เลือก reversed เฉพาะที่ต้นทาง approved/paid (กฎ 19, AC-28); order ที่ยกเลิกแล้วไม่ได้ entry (กฎ 27, AC-29);
  ยอมรับการตีความของ #90: refund บางส่วนที่ไม่ได้มาจากการคืนของไม่หักค่าคอม, การคืนนับ received + dismissed / quantity, admin ปรับเองถ้าจำเป็น (กฎ 28, AC-30, AC-31)
- ~~Q12~~ ปิดแล้ว (2026-10-26): #91 = AF-4b (เรียง line, log info, test AC-10/23/24, กฎ 27 ฝั่ง attribution); filter payout กฎ 19 อยู่ใน AF-4 #90
- ~~Q13~~ ตัดสินแล้ว (owner ยืนยัน 2026-10-27): order ที่ยกเลิกก่อน attribution ไม่บันทึกทั้ง `AffiliateAttribution` และ entry (ตามที่ AF-4b #91 ทำ) — กฎ 27
- ~~Q14~~ ตัดสินแล้ว (owner 2026-10-27): เก็บ `GET /affiliate/me/payouts` ที่ #110 ทำไว้ (อ่านอย่างเดียว ไม่ส่ง `entry_ids`, paging ≤ 100 ค่าเริ่มต้น 50) และ
  **ไม่แสดง `reference`** ให้ affiliate (ตัดออกใน AF-7b) — API, AC-32
- ~~(รอบ 10, qa #138 AF-6) admin UI อ่านอย่างเดียว~~ ตัดสินแล้ว (owner 2026-10-27 รอบ 6): **ทำ admin UI แบบเขียนได้ใน v1** ใช้ API ของ AF-5 ไม่แก้ backend → AF-12a/12b/12c (กฎ 37);
  ส่วน "แสดงชื่อ/อีเมล affiliate ใน Ledger/Payouts" แยกเป็น Q17 (→ AF-14)
- ~~Q16~~ ตัดสินแล้ว (owner 2026-10-27): **(ก)** คงตามข้อเสนอ — `variant_ids` แก้ผ่าน API ใน v1 (กฎ 37a); คำถามเดิม: scope แบบ `variant_ids` แก้ใน admin UI ไม่ได้ใน v1 (คงค่าเดิม; ตั้งผ่าน API ได้) เพราะ product picker ของ GB-6b2 เลือกระดับ product ไม่ใช่ variant — ทางเลือก:
  (ก) **[แนะนำ]** คงไว้แบบนี้ใน v1: แคมเปญส่วนใหญ่ใช้ collection/category หรือทั้งร้าน และไม่เพิ่ม component; (ข) task เพิ่ม: picker ระดับ product แล้วแปลงเป็น variant ทั้งหมดของ product
  (ใช้ picker ของ GB-6b2 ซ้ำ — การใช้งานที่สองจึงย้ายเป็น component กลางได้) ~200 LOC
  · (รอบ 57, owner 2026-11-27) เลือกรายสินค้าใน UI ด้วย `product_ids` แทน (ทางเลือก ข เดิมแปลงเป็น variant — ไม่ใช้) → กฎ 53–55, ADR-044; `variant_ids` ยังแก้ผ่าน API เท่านั้น
- ~~Q17~~ ตัดสินแล้ว (owner 2026-10-27): **(ก)** ทำใน v1 → AF-14 (กฎ 38, AC-45); คำถามเดิม (รอบ 11, จาก qa #138): Ledger/Payouts ของ admin แสดงแค่ `affiliate_id` เพราะ API ของ AF-5 ไม่ส่งชื่อ/อีเมล และ model ไม่มี relation — ทางเลือก: (ก) **[แนะนำ]** task backend เล็ก (AF-14):
  `GET /admin/affiliate/affiliates` รับ filter `id[]` แล้ว UI ดึงชื่อของ id ในหน้าปัจจุบันครั้งเดียวต่อหน้า (ไม่แก้ model); (ข) คง `affiliate_id` ใน v1 — admin กรองด้วย affiliate ได้อยู่แล้ว;
  (ค) เพิ่ม relation `belongsTo` ใน model + migration (ใหญ่กว่า ไม่จำเป็น)
- ~~Q18~~ ตัดสินแล้ว (owner 2026-10-27): 3 ช่อง `{ bank_name, account_name, account_number }` ไม่มีพร้อมเพย์ใน v1 (กฎ 37b); คำถามเดิม (รอบ 11, AF-12b): รูปแบบ `payout_info` ที่ admin กรอก: ข้อเสนอ `{ bank_name, account_name, account_number }` (โอนธนาคารตาม ADR-005) — ต้องมีพร้อมเพย์ (`promptpay_id`) ด้วยไหม;
  **ข้อเสนอ: 3 field ก่อน** เพิ่มภายหลังได้โดยไม่ต้อง migrate (เป็น JSON)
- ~~Q15~~ ตัดสินแล้ว (owner 2026-10-27): **เลื่อนหลัง v1.0** (AF-11 backlog); คำถามเดิม (รอบ 10, review #125) entry ที่ maturity job **approve ไปแล้ว** ก่อน order ถูกยกเลิก และ event `order.canceled` หาย (reversal ของ AF-4 retry ~40s ไม่สำเร็จ เช่น DB ล่มนาน) จะค้างเป็น
  ค่าคอมที่จ่ายได้ — AF-10 (กฎ 30) ครอบเฉพาะ entry ที่ยัง `pending` ทางเลือก: (ก) **[แนะนำ] เลื่อนหลัง v1.0** (ไม่มี task ตอนนี้) — ต้องเกิดสองเหตุพร้อมกัน (cancel หลังพ้น `hold_days`
  + DB ล่มเกิน 40s ตอนนั้น) และ admin ตรวจ/ยกเลิก payout `draft` ได้ก่อน mark paid; (ข) AF-11: maturity job สแกน entry `approved` ที่ยังไม่อยู่ใน payout `paid` ของ order ที่ถูกยกเลิก
  แล้วสร้าง reversal (กฎ 28a) — เพิ่ม query ข้ามโมดูลทุกวันตามจำนวน entry approved ที่ยังไม่จ่าย
