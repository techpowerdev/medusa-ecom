# 12 Affiliate ถอนค่าคอมเอง + โอนผ่าน Xendit
Status: draft (planner 2026-12-19; แก้ตาม owner Q-XP-2..5 + review #842 วันเดียวกัน; follow-up XP-N3/N5/N6/N7 + กฎ 24–27 + AC-394–397 วันเดียวกัน; follow-up XP-N8/N9 + กฎ 28–32 + AC-399–404 วันเดียวกัน; Q-XP-9 = ก วันเดียวกัน; follow-up XP-N10/N11 + กฎ 33–34 + AC-407–409 วันเดียวกัน; portal ใช้ U+00A0 ตามกฎ 34 ด้วย (owner) วันเดียวกัน; follow-up XP-N12 + กฎ 35 + AC-410 วันเดียวกัน; follow-up XP-N13/N14 + กฎ 36–37 + AC-411–414 (planner 2026-12-20 จาก `GET /payouts_channels?currency=THB` ของ Xendit test mode จริง — owner อนุมัติ XP-N13 2026-12-20); follow-up XP-N15 + กฎ 38 + AC-415 (session หลัก 2026-12-20 จาก qa #894 N1/N2 — builder XP-N15 เพิ่ม)) · ADR-050 accepted 2026-12-19 · branch `feature/xendit-payout` (ยังไม่ merge เข้า develop — owner 2026-12-19) · ผล probe `POST /v3/payouts` 2026-12-20 + กฎ 40 (KYC — spec 13) + กฎ 41/AC-427 (ตัด PromptPay — XP-N17) + กฎ 21 (ประตูรวม KYC, XP-N16, XP-N17) ตามคำตอบ owner Q-KYC-0..5 (planner 2026-12-20) · **กฎ 42 (บัญชีปลายทางย้ายจาก `payout_info` ไป payee profile ของ spec 13) + ผล XP-11 รอบสอง (idempotency ≥ 1 ชม., ชื่อ/ที่อยู่ไทย) — planner 2026-12-20 รอบสอง ตามคำตัดสิน owner**
ต่อจาก spec 05 (กฎ 1–55) · AC ของ spec นี้ AC-373–AC-390, AC-394–AC-397, AC-399–AC-404 และ AC-407–AC-415 (AC-391–393 อยู่ spec 05; AC-398 สงวนให้ AF-N6 ฝั่ง develop; AC-405 อยู่ develop (AF-N7);
AC-406 สงวนให้ GB-N8 ฝั่ง develop) + AC-416 (XP-N16), AC-427 (XP-N17/N18) — AC-439–AC-441 (XP-N19..N23), AC-449–AC-452 (XP-N24), AC-454–AC-458 (follow-up r63 XP-N25..N29), AC-460–AC-465 (follow-up r64 XP-N30..N32c), AC-466–AC-468 (XP-N33), AC-472–AC-478 (follow-up r65 XP-N34..N37), AC-520 (follow-up r66 XP-N38), AC-530–531 (follow-up r67 XP-N39/N40) — AC สูงสุดบน feature = **AC-531** (AC-492–498 = r66 ฝั่ง develop, AC-499–510 = r67 ฝั่ง develop, AC-511–519 และ AC-521–529 ว่าง — กันชน); AC-469 ว่าง, AC-470–471 = GB-N9 ฝั่ง develop (spec 04), AC-479 ว่าง, AC-480 ขึ้นไปสงวนให้ planner ฝั่ง develop (r65) (กันชนตอน merge feature → develop) (AC-417–AC-426, AC-428–AC-438 อยู่ spec 13; AC-446 อยู่ spec 07, AC-442–AC-445, AC-447–AC-448 และ AC-453 (KYC-N4) อยู่ spec 13; AC-459 (LINE-N12) อยู่ spec 11) (2026-12-22 follow-up r65; ก่อนหน้า ปิดรอบ r64 + XP-N33 AC-468, follow-up r64 AC-465, r63 AC-459) (2026-12-21 XP-N24 — แก้ตาม review #947 + owner 2026-12-21; ก่อนหน้า AC-448, รอบสี่ 2026-12-20 AC-441, develop AC-407)
Goal (owner's words, 2026-12-19): "affiliate กดขอถอนเองใน portal (ยอดที่ `approved` ตามกฎเดิม) → โอนเข้าบัญชีธนาคาร/e-wallet ของ affiliate ผ่าน Xendit → webhook ยืนยันแล้ว mark paid;
ทาง manual เดิม (แอดมินสร้าง payout + mark paid) ต้องยังใช้ได้"
Out of scope: โหมดโอนอัตโนมัติไม่ผ่านแอดมิน (ไม่ปิดทาง — ADR-050 D2), ~~affiliate แก้ข้อมูลบัญชีเอง~~ (เปลี่ยนแล้ว — owner 2026-12-20 Q-KYC-1 = ข: affiliate กรอก/แก้บัญชีธนาคารเองในฟอร์มสมัครและหน้าโปรไฟล์ (เก็บใน profile — กฎ 42) แอดมินตรวจก่อนถอนและแก้แทนไม่ได้ — spec 13),
ปลายทางถอนแบบ PromptPay (ตัดแล้ว — กฎ 41; **PromptPay ของ checkout ลูกค้าผ่าน Stripe คงอยู่ ไม่เกี่ยวกับ spec นี้**), ถอนบางส่วน (ถอนได้ทั้งยอดที่ถอนได้เท่านั้น), affiliate ยกเลิกคำขอเอง,
อีเมล/LINE แจ้ง affiliate เมื่อโอนสำเร็จ/ล้ม (portal แสดงสถานะ — Q-XP-7), สกุลอื่นนอก THB, Xendit ฝั่งรับเงิน, ตรวจชื่อบัญชีก่อนโอน (ไม่มี API — ADR-050 D4), ถอนเงินจากยอดคงเหลือ Xendit เข้าบัญชีร้าน,
UI ของการแก้ payout ที่ยืนยันกับ Xendit ไม่ได้ (กฎ 16c — v1 ทำผ่าน admin API + runbook), คืน entry เมื่อธนาคารตีกลับ (Q-XP-4),
ภาษีหัก ณ ที่จ่ายแบบอัตราก้าวหน้าต่อคนต่อปี (ม.50(1)) และออก PDF 50 ทวิ ในระบบ (กฎ 43h — backlog)

## คำตัดสิน owner (2026-12-19)
1. **แอดมินอนุมัติก่อนโอนทุกรายการ** — v1 ไม่มีโหมดอัตโนมัติ แต่ออกแบบให้เพิ่มได้โดยไม่รื้อ (กฎ 10)
2. **affiliate จ่ายค่าธรรมเนียมโอน** หักจากยอดขอถอน: ยอดเข้าบัญชี = ยอดขอถอน − ค่าธรรมเนียม; payout เก็บ `amount`, `fee`, `net_amount` (MathBN); portal แสดงก่อนยืนยัน (กฎ 3, 6)
3. **ยอดถอนขั้นต่ำ ฿500** คิดจากยอดขอถอน (ก่อนหักค่าธรรมเนียม) (กฎ 4)
4. **ยังไม่มีบัญชี Xendit** → พัฒนา/ทดสอบด้วย Xendit จำลอง (`tools/xendit-mock`) ทั้งในเครื่องและ CI; ทดสอบกับ Xendit test mode จริงเป็นขั้น manual **XP-11 ก่อน merge
   `feature/xendit-payout` → develop** + รายการใน go-live checklist (ประตูทั้งหมดดูกฎ 21)
5. งานทั้งหมดบน `feature/xendit-payout`: PR ย่อยเปิดเข้า branch นี้ (CI รันกับ `feature/**` แล้ว — `ci.yml`); รวมเข้า develop เมื่อ owner สั่งเท่านั้น
6. **Q-XP-2 = (ข) ค่าธรรมเนียมตั้งในหน้า admin** (ไม่ใช่ env) แก้ได้เฉพาะแอดมิน ค่าใน `[0, 500)` payout snapshot ค่า ณ ตอนขอถอน — **เก็บในตารางใหม่ `affiliate_setting` ของ module `affiliate`** ไม่ใช้ `store.metadata` (owner 2026-12-19 รอบสอง: metadata อาจหาย
   เช่นถูกหน้า Store ของ Medusa เขียนทับ) (กฎ 22)
7. **Q-XP-3 = (ก)** dialog ยืนยันของ portal แสดงปลายทางแบบ mask (ธนาคาร/PromptPay + 4 ตัวท้าย) — ข้อยกเว้นของ spec 05 Q5 (กฎ 6)
8. **Q-XP-4 = (ก)** `REVERSED` หลังโอนสำเร็จ → payout `reversed` + แจ้ง ops แอดมินจัดการเอง entry คง `paid` (กฎ 14, 15)
9. ~~**Q-XP-5 = (ก)** ปลายทาง = บัญชีธนาคาร + PromptPay เบอร์มือถือ + PromptPay เลขบัตรประชาชน (กฎ 7)~~ → **แทนด้วย Q-KYC-3 = ข (owner 2026-12-20): บัญชีธนาคารอย่างเดียว** (กฎ 41)
10. **ตาราง Payouts ของ admin ใช้บรรทัดย่อยแทนคอลัมน์ Method/Fee/Net** (owner 2026-12-19, จาก review/qa ของ XP-8b #860 — builder XP-8b แก้ spec): 3 คอลัมน์ใหม่ทำตารางล้นที่ 1280
    (spec 08 กฎ 45, AC-46/AC-50) → method อยู่ใต้ป้ายสถานะ, ค่าธรรมเนียม (−) และยอดสุทธิอยู่ใต้ยอดขอถอน; บรรทัดย่อยไม่ขยายคอลัมน์ (ยาวกว่าค่าหลัก = ตัด + ค่าเต็มใน `title`)
11. **Q-XP-8 = (ก)** (owner 2026-12-19, review PR #868): payout ที่เคยได้ 409 แต่ Xendit support ยืนยันเป็นลายลักษณ์อักษรว่าไม่มีรายการ → ไม่มีทางใน API; ทีมพัฒนาล้าง `xendit_conflict_at`
    ใน DB ตาม runbook พร้อมบันทึกเลขเคสของ Xendit แล้วแอดมินใช้ `not_found_at_xendit` ตามปกติ (กฎ 24(f))
12. **Q-XP-9 = (ก) ใช่** (owner 2026-12-19): XP-N8 (ttl ของ lock ที่ครอบเวลาเรียก Xendit, คิวของ job reconcile, ปลายทาง mask จาก API — กฎ 28–30)
    เป็นประตูก่อน merge `feature/xendit-payout` → develop คู่กับ XP-N5 และ XP-11 (กฎ 21)

## ผลค้นคว้า Xendit (2026-12-19 — แหล่งอ้างอิงใน ADR-050)
- **รองรับ payout THB**: Payout Coverage มี Thailand/THB (instant, B2C), rail "Local - PromptPay", ETA ~15 นาที, เพดาน 2,000,000 ต่อรายการ; account type ของ THB = `BANK_ACCOUNT` (ค่าเริ่มต้น),
  `MOBILE_NO`, `NATIONAL_ID` (PromptPay); e-wallet = เฉพาะที่ผูก PromptPay กับเบอร์มือถือ
- API: `POST /v3/payouts` + `GET /v3/payouts/{payout_id}` (`api-version: 2025-09-01`, Basic auth, สิทธิ์ `MONEY-OUT`), header `idempotency-key`, หน่วยย่อย (สตางค์); **ไม่มี endpoint ค้นด้วย
  `reference_id`** (ดัชนี docs.xendit.co/llms.txt มีแค่ create/get by id/cancel/webhook ของ v3 — ตรวจ 2026-12-19); webhook `v3_payout.*` (payload `data.payout_id` prefix `po-`, `data.reference_id`)
  + header `x-callback-token`, retry 6 ครั้งใน 24 ชม., มาไม่เรียงได้; `SUCCEEDED` → `REVERSED` ได้; test mode จำลองผลด้วยเลขบัญชี (`121212` `INVALID_DESTINATION`,
  `999999` `REJECTED_BY_CHANNEL`, `123456` `TEMPORARY_TRANSFER_ERROR`)
- **ยืนยันไม่ได้จากภายนอก** (→ XP-11): รหัสธนาคาร/`routing_type` ของไทย (ตาราง Airtable ในหน้า docs), field ที่บังคับของ recipient สำหรับ local THB (schema v3 บังคับ `address` ฯลฯ),
  **อายุ idempotency key** (กำหนดเพดานส่งซ้ำของเรา — กฎ 16), ค่าธรรมเนียมต่อรายการ, เงื่อนไข KYC/นิติบุคคลไทย (help center: dashboard แยกต่อประเทศ, ยอดคงเหลือต้องพอทั้งยอดโอน + ค่าธรรมเนียม)
- **ยืนยันแล้ว 2026-12-20** (session หลักเรียก `GET https://api.xendit.co/payouts_channels?currency=THB` (API v2) ด้วย test key ของ owner → 200, 32 channel): รหัสธนาคาร (`channel_code`)
  ของเราผิด 4 ตัว (กฎ 36) และ `amount_limits.maximum` ต่อรายการ = **700,000 ทุกธนาคาร / 2,000,000 เฉพาะ `TH_PROMPTPAY`** (`minimum` 1, `minimum_increment` 0.01) — เดิมเราใช้ 2,000,000
  ทุกปลายทาง (กฎ 37); ~~ยังต้องยืนยันใน XP-11: v3 ใช้เพดานเดียวกับ v2 ไหม และยอดเกินเพดานได้ 400 `INVALID_VALUE_ERROR` (sync) หรือรับแล้ว `FAILED` + `DESTINATION_MAXIMUM_LIMIT`
  (OpenAPI v3 มีทั้งสองแบบ)~~ — **ยืนยันแล้ว 2026-12-21 (XP-11)**: v3 ใช้เพดานเดียวกับ v2 และยอดเกินได้ **400 `INVALID_VALUE_ERROR` แบบ sync** (ผลค้นคว้า (9)); v3 ของไทยยังส่งธนาคารด้วย `routing_type_1: "SWIFT"` ได้ไหม (ตอนนี้ไม่ส่ง channel code — กฎ 36(a))
- **ยืนยันแล้ว 2026-12-20 (XP-11 — session หลัก probe `POST /v3/payouts`, `api-version: 2025-09-01`, test key ของ owner)**:
  (1) ธนาคาร: `routing_type_1: "SWIFT"` + รหัส SWIFT ของ `banks.ts` ถูกต้อง — แต่ `recipient.address` บังคับ `city` + `street_line_1` (`{ country: "TH" }` อย่างเดียวได้ 400 `API_VALIDATION_ERROR`
      ทุกกรณี); เติมที่อยู่แล้ว SWIFT `KASITHBK`/`SICOTHBK` → `ACCEPTED` → `SUCCEEDED` ใน ~3 นาที และ webhook `v3_payout.*` ถึงจริง → ที่อยู่จริงของ affiliate = **spec 13** (กฎ 40; ห้ามเติมที่อยู่ปลอม)
  (2) PromptPay (ประวัติ — ปลายทาง PromptPay ถูกตัดแล้วตามกฎ 41): `routing_value_1: "TH_PROMPTPAY"` → 400 `errors: ["MOBILE_NO routing value must contain only digits"]`; ตัวเลขแต่ไม่เท่า
      `account_number` → 400 `["recipient.account_details.account_number must match recipient.account_details.routing_value_1 for proxy routing types when provided"]`; `routing_value_1` = `account_number`
      = เบอร์ `08xxxxxxxx` หรือเลขบัตร 13 หลัก → `SUCCEEDED` (XP-N16 กฎ 39)
  (3) รูปแบบ error = `{ error_code, message, errors: [<string>] }` (ข้อความอ้างชื่อ field ไม่มีค่าที่ส่ง; OpenAPI v3 ไม่มี schema ของ `errors[]`) → log ตามกฎ 39(b)
  (4) response/GET v3 ไม่มี field ค่าธรรมเนียม; สถานะกลางทาง `REQUESTED` (โค้ดรองรับเป็นกลางทางแล้ว — กฎ 14); อายุ idempotency key กำลังทดสอบ (ผลภายหลัง)
  (5) webhook: test mode ปฏิเสธ URL ของ `trycloudflare.com`/ngrok ("อาจมี IP ส่วนตัว") แต่รับโดเมนของ owner ผ่าน Cloudflare named tunnel → เขียนใน `production.md` (spec 13 KYC-8)
  (6) **อายุ idempotency key ≥ 1 ชม. (ยืนยันแล้ว)**: `POST /v3/payouts` ซ้ำด้วย key + body เดิมหลัง ~65 นาที ได้ payout เดิม (สถานะ `SUCCEEDED`) ไม่สร้างรายการใหม่ → `XENDIT_RESEND_WINDOW` 1 ชม. (กฎ 16b)
      ต่ำกว่าอายุที่ยืนยันแล้ว ไม่ต้องแก้ค่า
  (7) **ชื่อ/ที่อยู่ภาษาไทยใช้ได้**: `given_name`, `surname`, `street_line_1`, `city`, `province_state` เป็นอักษรไทยทั้งหมด → `ACCEPTED` → `SUCCEEDED` → mapping ของ spec 13 กฎ 10 ส่งไทยตรง ไม่ต้องมีชื่ออังกฤษ
- **XP-11 รอบใหม่ผ่าน 2026-12-21** (`docs/evidence/affiliate-xendit/XP-11/REPORT.md`): (8) โอนผ่านระบบจริงที่ `f17d26ea` — profile verified (ชื่อ/ที่อยู่ไทย, `TH_KKB`) → approve 200 `ACCEPTED`
  → webhook `v3_payout.*` ถึง `/hooks/xendit/payout` → `paid`/`SUCCEEDED` (~1 นาที 18 วินาที); **ยังไม่ยืนยัน**: ค่าธรรมเนียมต่อรายการของ Xendit (ไม่มีใน response v3),
  จำนวนครั้ง retry ของ webhook (ไม่ใช่ข้อของแถว XP-11) · **ค่าธรรมเนียมจริงของ Xendit: owner 2026-12-21 เลื่อนไปตรวจตอน go-live** (`production.md` go-live ข้อ 19 — ใบแจ้งยอดของรายการ ฿500
  เทียบราคาในสัญญาของ Q-XP-1; ยืนยันใน test mode ไม่ได้)
  (9) **เพดานของ v3 = v2 (ยืนยันแล้ว 2026-12-21 — session หลัก probe `POST /v3/payouts` test mode, ธนาคาร SWIFT `SICOTHBK`, `api-version: 2025-09-01`)**: `destination_amount` 70000000
  (฿700,000.00 พอดีเพดาน) → 200 `ACCEPTED`; 70000001 (฿700,000.01) → **400 `INVALID_VALUE_ERROR`** แบบ sync (`errors: null`, message "The transfer amount requested is higher than the
  prescribed maximum for the region. Amend the transfer amount before retrying." — ตรงกับ mock) ไม่ใช่ `FAILED` + `DESTINATION_MAXIMUM_LIMIT` → โค้ดถือ 400 เป็นถาวร (`kind: "rejected"` —
  `PERMANENT_STATUSES` ใน `modules/xendit-payout/service.ts`, กฎ 11) อยู่แล้ว ไม่ต้องแก้โค้ด/mock

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| โอนเงินออกให้บุคคลที่สาม | ไม่มี — Payment Module/provider (`payment-stripe`) ผูกกับ payment collection ของ order, refund คืนวิธีจ่ายเดิมเท่านั้น | **custom** module `xendit-payout` (ADR-050 D1) |
| plugin Xendit | ไม่มีใน medusajs.com/integrations และ npm (2026-12-19) | — |
| ที่เก็บค่าตั้งของร้าน (ค่าธรรมเนียมถอน) | Store module มี `store.metadata` แต่หน้า Store ของ Medusa ส่ง metadata ทั้งก้อน (`updateStoresStep` 2.23.1 ไม่ merge) → key ของเราหายได้ | **custom** — model `AffiliateSetting` แถวเดียวใน module `affiliate` เดิม (กฎ 22, ADR-050 D3) ไม่สร้าง module ใหม่ |
| ledger/payout/entry ที่จ่ายได้ | module `affiliate` ของเรา: `listPayableCommissionEntries` (กฎ 19), `buildPayout` (Q8) | **extend** — สถานะ/field ใหม่ของ `affiliate_payout` (กฎ 2), ผลรวมแบบ BigNumber (กฎ 3) |
| lock | Locking module + `acquireLockStep`/`releaseLockStep` | use as-is — key `affiliate-payout:<affiliate_id>` → `affiliate-payout-paid:<payout_id>` (spec 05 กฎ 25) |
| route ไม่ผ่าน auth ของ Medusa สำหรับ webhook | custom API route นอก `/store`,`/admin` (`src/api/hooks/...`) | custom route `POST /hooks/xendit/payout` ยืนยันด้วย `x-callback-token` (กฎ 13) |
| job ตามเวลา | Scheduled Jobs (`src/jobs/`) | use as-is (กฎ 16) |
| แจ้ง ops | `sendOpsAlert` (`src/lib/ops-alert.ts`, Notification module) | use as-is — `idempotency_key` ผูกเหตุการณ์ (CLAUDE.md) |
| prod guard / go-live | `src/lib/prod-guards.ts` (`checkBootEnv`), `src/scripts/check-go-live.ts` (ADR-010) | extend (กฎ 20) |
| เงิน | `MathBN` | use as-is |
| admin UI | `ActionMenu`, `SectionRow`, `Form` (`@medusajs/dashboard/components`), `getLocaleAmount` (`@medusajs/dashboard/lib`), `DataTable`, `StatusBadge`, `usePrompt`, `Prompt`, `toast`, `Select`, `Drawer`, `Container`, `Heading` (`@medusajs/ui`), i18n `ecom-affiliate` | use as-is (ADR-018/031) |
| portal UI | shadcn `Card`, `AlertDialog`, `Button`, `Badge` (`src/components/ui/*` — `pnpm dlx shadcn@4.23.1 add` ถ้ายังไม่มี) | use as-is (ADR-030) |
| ไฟล์ภาษีหัก ณ ที่จ่ายรูปแบบ RD Prep | ไม่มี (Medusa ไม่มีเรื่องภาษีไทย; ไม่พบ plugin ใน medusajs.com/integrations) | custom: route stream + pure formatter (refactor `streamWhtExport` ของ XP-N21 #946 ให้รับ prefix/serializer + export `thaiParts` — ห้าม copy); UI ใช้ `FocusModal`/`RadioGroup`/`Select` (เดือน)/`toast` ของ `@medusajs/ui` + `Form` ของ `@medusajs/dashboard/components` |

## Env (ชื่อเท่านั้น)
- backend: `XENDIT_SECRET_KEY` (key สิทธิ์ `MONEY-OUT` อย่างเดียว; ไม่ตั้ง = ปิดการถอนผ่าน Xendit — กฎ 19), `XENDIT_WEBHOOK_TOKEN` · ทดสอบเท่านั้น: `XENDIT_API_BASE_URL`
  (ค่าเริ่มต้น `https://api.xendit.co`; ชี้ mock), `XENDIT_HTTP_TIMEOUT_MS` (จำนวนเต็มบวก ms ค่าเริ่มต้น 15000 ตามกฎ 11 — integration ตั้งสั้นเพื่อจำลอง timeout; prod ไม่ต้องตั้ง; XP-1 #844;
  **XP-N8 กฎ 28b: ตั้งได้แค่สั้นลง** — ค่าเกิน 15000 ถูก client ตัดเหลือ 15000 (`XENDIT_HTTP_TIMEOUT_MAX_MS`) เพื่อให้ ttl ของ lock 90 วิครอบเวลาเรียก Xendit เสมอ)
  — ค่าธรรมเนียมถอน**ไม่ใช่ env** (กฎ 22)
- Xendit dashboard (owner, ตอน XP-11/go-live): webhook URL `${BACKEND_URL}/hooks/xendit/payout` ทุก event `v3_payout.*`; ยอดคงเหลือ THB เพียงพอ

## Data model (only new/changed)
`affiliate_payout` (module `affiliate`, migration ใหม่):
```
status: "draft" | "requested" | "processing" | "paid" | "failed" | "rejected" | "reversed"   // เดิม draft|paid
method: "manual" | "xendit"  (default "manual")     // ทุกแถวเดิม = manual
fee?: bigNumber              // xendit: snapshot ค่าตั้ง ณ ตอนขอ (กฎ 3, 22); manual = null
net_amount?: bigNumber       // xendit: amount − fee (MathBN); manual = null
destination?: json           // snapshot ปลายทางครั้งแรกที่อนุมัติ ไม่เปลี่ยนอีก (กฎ 8) — { account_type, bank_code?, account_number, account_name }
xendit_payout_id?: text (unique where not null), xendit_status?: text, failure_code?: text, rejection_reason?: text
requested_at?: dateTime, approved_at?: dateTime, approved_by?: text   // admin user id ("system" สงวนไว้สำหรับโหมดอัตโนมัติในอนาคต)
resend_stopped_at?: dateTime // ตั้งเมื่อหยุดส่ง create ซ้ำ (กฎ 16b: 401/403/404 ตอนส่งซ้ำ หรือเลยเพดาน) — ตั้งแล้ว job ไม่ส่ง create อีก และ resolve ได้ทันที (16c)
xendit_conflict_at?: dateTime // XP-N5: เวลาที่ create ได้ HTTP 409 (ทุก error_code) ครั้งแรก (approve หรือ resend) — เขียนครั้งเดียว ไม่มีทางล้างในโค้ด (ล้างได้ตาม runbook Q-XP-8 เท่านั้น); ตั้งแล้วโค้ดไม่ปิดเป็น failed เอง (กฎ 24)
reconcile_checked_at?: dateTime // XP-N8: job ตั้งก่อนตรวจรายการนั้นทุกรอบ (สำเร็จหรือล้ม) — ใช้เรียงคิวของ job ไม่ให้หัวคิวค้าง (กฎ 29); ไม่อยู่ใน response ของ portal
wht_rate?: bigNumber, wht_amount?: bigNumber  // XP-N19 (กฎ 43): snapshot ตอนสร้าง (ขอถอน/draft manual) ทั้งสอง method; แถวก่อน XP-N19 = null
wht_payee?: json             // XP-N19 (กฎ 43e): snapshot ตัวตนผู้รับสำหรับ 50 ทวิ { first_name, last_name, tax_id, address_line, subdistrict, district, province, postal_code } — PII: ไม่อยู่ใน response ใดนอก export (กฎ 44)
index (method, status, updated_at)
```
`payout_info` (JSON เดิมของ `affiliate`, ไม่มี migration): เพิ่ม key ไม่บังคับ `account_type` (`BANK_ACCOUNT` | `MOBILE_NO` | `NATIONAL_ID`, ไม่มี = `BANK_ACCOUNT`) และ `bank_code` (กฎ 7) — ตั้งแต่ XP-N17 เหลือ `BANK_ACCOUNT` อย่างเดียว (กฎ 41) · **ตั้งแต่ KYC-5a อ่านบัญชีจาก profile และ KYC-10b ลบคอลัมน์นี้ (กฎ 42)**
`affiliate_setting` (model ใหม่ `AffiliateSetting` ใน module `affiliate`, migration ใหม่; `MedusaService({ …, AffiliateSetting })` — key ตรงชื่อ model + test `query.graph` entity `affiliate_setting`) (กฎ 22):
```
id: model.id({ prefix: "affset" }).primaryKey()
scope: text unique, default "global"   // แถวเดียวทั้งร้าน — unique กันแถวที่สองระดับ DB แม้ lock ถูกข้าม
withdrawal_fee?: bigNumber             // null = ยังไม่ตั้ง → ปิดการถอน
updated_by?: text                      // admin user id ที่บันทึกล่าสุด; updated_at/created_at ของ model
withdrawal_wht_rate?: bigNumber        // XP-N19 (กฎ 43): อัตราหักภาษี ณ ที่จ่ายเป็นเปอร์เซ็นต์ 0–35 ทศนิยม ≤ 2; null = ยังไม่ตั้ง → ปิดการถอนและการสร้าง payout manual
```

## Workflows (name, steps, compensation)
ทุก workflow ที่เปลี่ยนสถานะ payout แบบ `xendit` (ยกเว้น request ที่ยังไม่มี payout): `getAffiliatePayoutAffiliateStep` (อ่านไม่ถือ lock — ของเดิม) → `acquireLockStep(affiliate-payout:<affiliate_id>)` →
`acquireLockStep(affiliate-payout-paid:<payout_id>)` (สอง step แยก — LINE-N1) → … → `releaseLockStep` × 2
- `update-affiliate-settings` (admin): `acquireLockStep(affiliate-settings)` → `upsertAffiliateSettingStep` (หาแถว `scope = "global"` → ไม่มีสร้าง / มีแก้ `withdrawal_fee` + `updated_by`;
  compensation: สร้างใหม่ → ลบแถว, แก้ → คืนค่าเดิม) → `releaseLockStep` — ค่าเดิมซ้ำ = ผลเดิม (idempotent); แถวที่สองชน unique `scope` → error ไม่ใช่แถวซ้ำ
- `request-affiliate-withdrawal` (portal): lock `affiliate-payout:<affiliate_id>` → `validateWithdrawalStep` (กฎ 3–5, 7, 19, 22 อ่านอย่างเดียว) → `createAffiliatePayoutStep` เดิม
  (`method: "xendit"`, `status: "requested"`, `fee`, `net_amount`, `requested_at`; compensation ลบแถว — ของเดิม) → release
- `approve-affiliate-withdrawal` (admin; `approved_by` เป็น input — กฎ 10): สอง lock → `validateApprovableStep` (กฎ 9) → `markWithdrawalProcessingStep` (`processing`, `approved_at`, `approved_by`,
  `destination` ถ้ายังว่าง; compensation คืน `requested` + ล้าง `approved_at/approved_by` **แต่คง `destination`**) → `sendXenditPayoutStep` (**step สุดท้าย**: ตอบสำเร็จ → บันทึก
  `xendit_payout_id`/`xendit_status`; error ถาวร → throw (compensation คืน `requested`); ผลไม่แน่ชัด → ไม่ throw คงไว้ `processing` + `xendit_payout_id = null` — กฎ 11)
- `reject-affiliate-withdrawal` (admin): สอง lock → ตรวจ `requested` → `rejected` + `rejection_reason` (compensation คืน `requested`)
- `apply-xendit-payout-status` (webhook + job + resolve; input = `payout_id` + `xendit_payout_id` ที่จะใช้): สอง lock → `fetchXenditPayoutStep` (**`GET /v3/payouts/{xendit_payout_id}` เท่านั้น —
  ไม่มี create**) → `linkXenditPayoutIdStep` (กฎ 13b: ตรวจ `reference_id`/ยอด/สกุล แล้วบันทึก id ถ้ายังว่าง; compensation ล้างกลับเป็น null) → `planXenditTransitionStep` (pure — กฎ 14) →
  `markXenditPayoutEntriesPaidStep` (**step ใหม่** ชื่อ `mark-xendit-payout-entries-paid` — ไม่ใช้ `markAffiliatePayoutEntriesPaidStep` เดิมซึ่ง throw เมื่อ payout ไม่ใช่ `draft`
  (`affiliate-payout.ts:80`); ทำเฉพาะ → `paid`: entry `approved → paid` ใน `entry_ids`; compensation `paid → approved` — ข้อยกเว้นเดิมของกฎ 21 spec 05) → `setPayoutStatusStep`
  (compensation คืนสถานะเดิม) → ops alert ตามกฎ 15 (หลังสุด) → release
- `resend-xendit-payout` (job เท่านั้น — กฎ 16b): สอง lock → ตรวจ `processing` + `xendit_payout_id = null` + ภายในเพดาน → `sendXenditPayoutStep` ตัวเดียวกับ approve (key/body เดิม) →
  ได้ id → ต่อด้วย `apply-xendit-payout-status`
- XP-N5 (กฎ 24): `sendXenditPayoutStep` แขนง create ได้ **HTTP 409 ทุก `error_code`** (รวมไม่มีรหัส/body อ่านไม่ได้; ทั้ง approve และ resend) → update เดียว: `xendit_conflict_at = now`
  และ `resend_stopped_at = now` (เฉพาะ field ที่ยังว่าง — หยุดส่งซ้ำทันที) **ก่อน** ส่ง alert `duplicate_risk:conflict_409` (ใต้สอง lock เดิม; ไม่ throw — เขียนล้ม → log error
  `xendit_payout_conflict_mark_failed payout=<id>` แล้วยังส่ง alert และคืน outcome `uncertain` เพราะคำสั่งอาจถึง Xendit แล้ว ห้ามคืน `requested`);
  `XenditPayoutError.duplicate` (`modules/xendit-payout/errors.ts:35`) เปลี่ยนเป็น `status === 409` (ไม่ผูก `DUPLICATE_ERROR`) — alert ใช้เงื่อนไขเดียวกัน (data `error_code` = รหัสจริงหรือ `"NONE"`);
  ไม่มี compensation ใดล้างสอง field นี้ (`markWithdrawalProcessingStep` คืนเฉพาะ `status`/`approved_*` เท่าเดิม) · `checkXenditResendStep` คืน `"none"` เมื่อ `xendit_conflict_at` ตั้ง (ซ้ำกับ
  `resend_stopped_at` โดยตั้งใจ — กันกรณีเขียนได้ไม่ครบ) · `resolve-xendit-payout` → `validateXenditResolvableStep` แบบ `not_found` ตรวจเพิ่มหลังเงื่อนไขเดิม: `xendit_conflict_at` ไม่ว่าง
  → 400 `AFFILIATE_PAYOUT_XENDIT_CONFLICT` (ก่อนเขียนใดๆ); แบบ `link` ไม่เปลี่ยน
- เดิมไม่เปลี่ยนพฤติกรรม: `create-affiliate-payout` (manual → `draft`), `mark-affiliate-payout-paid` / `cancel-affiliate-payout` (เฉพาะ manual `draft` — เพิ่มการตรวจ method ตามกฎ 1)

## API routes (store / admin), auth, request/response shape
- portal (`authenticate("affiliate", ["session","bearer"])` จาก `AFFILIATE_PORTAL_MATCHER` เดิม + `requireAffiliateStatus("active")`):
  - `GET /affiliate/me/withdrawable` → `{ enabled, amount, fee, net_amount, currency_code, minimum, payout_ready, destination_hint, open_payout_id }`
    (`destination_hint` = `{ label, account_last4 }` หรือ `null` — กฎ 6) + `maximum_net` (string — XP-N3 กฎ 25; ตั้งแต่ XP-N14 = เพดานตามชนิดปลายทางของ `payout_info` ปัจจุบัน `"700000"`/`"2000000"` — กฎ 37b); `net_amount = null` เมื่อ `amount < minimum` (XP-N3 กฎ 25)
  - `POST /affiliate/me/withdrawals` body `{ expected_amount: string, expected_fee: string }` (`.strict()`) → `{ payout }` (field portal — กฎ 18) — **ไม่ใช้** `POST /affiliate/me/payouts`
    (AC-32 กำหนดให้ 404 ต่อไป)
- `GET /affiliate/me/payouts` เดิม: allow-list เพิ่ม `method`, `fee`, `net_amount`, `failure_code`, `requested_at` (ไม่มี `destination`, `xendit_*`, `rejection_reason`, `entry_ids`, `reference`)
- admin (auth admin เดิมของ `/admin/*`):
  - `GET /admin/affiliate/settings` → `{ withdrawal_fee: string | null }` · `POST /admin/affiliate/settings` body `{ withdrawal_fee: string }` (`.strict()`) → `{ withdrawal_fee }` (กฎ 22)
  - `POST /admin/affiliate/payouts/:id/approve` body `{}` → `{ payout }` · `POST /admin/affiliate/payouts/:id/reject` body `{ reason?: string (trim, 1–500) }` → `{ payout }`
  - `POST /admin/affiliate/payouts/:id/resolve` body `{ xendit_payout_id: string }` **หรือ** `{ not_found_at_xendit: true }` → `{ payout }` (กฎ 16c — ไม่มี UI ใน v1; not_found ของ payout ที่เคย 409 → 400 `AFFILIATE_PAYOUT_XENDIT_CONFLICT` — กฎ 24)
  - `GET /admin/affiliate/payouts(/:id)` เดิม: เพิ่ม field ใหม่ (รวม `xendit_conflict_at` — XP-N5; **ไม่อยู่ใน** allow-list ของ portal); `destination` คืนเฉพาะแบบ mask `{ account_type, bank_code?, account_last4, account_name }`; filter `status`/`method` รับค่าใหม่
    · `GET /admin/affiliate/payouts/:id` (ตัวเดียว ไม่ใช่ list) เพิ่ม `destination_preview` = ปลายทางแบบ mask รูปเดียวกับ `destination` จาก `payout_info` ปัจจุบัน หรือ `null` (XP-N8 กฎ 30)
- webhook: `POST /hooks/xendit/payout` — ไม่มี auth ของ Medusa; auth = `x-callback-token` เทียบ `XENDIT_WEBHOOK_TOKEN` ด้วย `timingSafeEqual` (กฎ 13) → `200 { received: true }` / `401` / `503`
- error (ADR-028: `code` ใน `src/modules/affiliate/errors.ts`): 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`, `AFFILIATE_PAYOUT_INFO_REQUIRED`, `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`,
  `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM`, `AFFILIATE_PAYOUT_NOT_REQUESTED`, `AFFILIATE_PAYOUT_NOT_MANUAL`, `AFFILIATE_PAYOUT_NOT_RESOLVABLE`, `AFFILIATE_NOT_ACTIVE`, `XENDIT_PAYOUT_REJECTED`,
  `XENDIT_PAYOUT_MISMATCH`, `AFFILIATE_PAYOUT_XENDIT_CONFLICT` (XP-N5) · 409 (`type: conflict`) `AFFILIATE_WITHDRAWAL_IN_PROGRESS`, `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED`

## Admin UI (widgets/pages) and Storefront pages
- Admin (ภาษาอังกฤษผ่าน i18n `ecom-affiliate` en/th — ADR-031):
  - หน้า Affiliate แท็บ Payouts ด้านบนตาราง: ส่วน "Withdrawal fee" (`Container` + `Heading` + `SectionRow` แสดงค่า `affiliate-withdrawal-fee` หรือ "Not set") ปุ่ม `affiliate-withdrawal-fee-edit`
    เปิด `Drawer` ฟอร์ม (`Form` ของ dashboard + react-hook-form + zod — ADR-018 Q5) ช่อง `affiliate-withdrawal-fee-input`, บันทึก `affiliate-withdrawal-fee-save` (ตรวจ `[0, 500)` + ทศนิยม ≤ 2
    ก่อนส่ง, error `affiliate-withdrawal-fee-error`), กันกดซ้ำ `createSingleFlight`
  - drawer ข้อมูลรับเงิน (`payout-info-drawer.tsx`): `Select` `affiliate-payout-info-account-type` (Bank account / PromptPay mobile / PromptPay national ID) + `Select` `affiliate-payout-info-bank-code`
    (แสดงเมื่อ Bank account; ตัวเลือกจากค่าคงที่ของ backend ที่ export ร่วม) — ตรวจรูปแบบเลขตามกฎ 7 ก่อนส่ง (`affiliate-payout-info-error`)
  - ตาราง Payouts (`payouts-table.tsx`, คำตัดสิน owner ข้อ 10): ป้ายสถานะ (`Badge` 2xsmall — `affiliate-payout-status`) ตามสถานะใหม่ + บรรทัดย่อย method (`affiliate-payout-method`)
    และ `failure_code` ของ `failed` (`affiliate-payout-failure-code`); ใต้ Amount มีค่าธรรมเนียม (`affiliate-payout-fee`) และยอดสุทธิ (`affiliate-payout-net`) ของแถว xendit — บรรทัดย่อยไม่ขยายคอลัมน์
    (ป้าย "Fee"/"Net" + ค่าเต็มใน `title`) ตารางไม่ล้นที่ 1280 ด้วยยอด 5–6 หลักทั้ง en/th; แถว `requested` มี menuitem "Approve & transfer" และ "Reject" ใน `ActionMenu`
    (`affiliate-payout-row-actions` เดิม) — Approve ยืนยันด้วย `usePrompt` ที่บอกยอดสุทธิ + ปลายทางแบบ mask (XP-N8: จาก `destination`/`destination_preview` ของ API — ไม่ดึง `payout_info` เต็ม กฎ 30; "••••" กับ 4 ตัวท้ายไม่แยกบรรทัด — XP-N10 กฎ 34); Reject ด้วย `Prompt` + ช่องเหตุผล (`affiliate-payout-reject-reason`)
    แบบ `mark-paid-prompt.tsx`; แถว `processing`/`failed`/`rejected`/`reversed` ไม่มี Mark paid/Cancel; `failed` แสดง `failure_code`; กันกดซ้ำ `createSingleFlight` (spec 05 กฎ 37)
  - ไม่สร้าง component ใหม่ใน `components/common/` (ใช้ที่เดียว)
- Storefront (portal `/[cc]/affiliate/payouts` เดิม, ข้อความไทยตรงในโค้ด — ADR-014; หาด้วย testid):
  - การ์ด `affiliate-withdraw-card`: ยอดถอนได้ `affiliate-withdraw-amount`, ค่าธรรมเนียม `affiliate-withdraw-fee`, ยอดเข้าบัญชี `affiliate-withdraw-net` (ค่าจาก API — ไม่คำนวณเงินที่ storefront),
    ปุ่ม `affiliate-withdraw-button` → `AlertDialog` (`affiliate-withdraw-confirm`) แสดงยอด 3 ตัว + ปลายทาง `affiliate-withdraw-destination` (เช่น "กสิกรไทย •••• 1234" / "พร้อมเพย์ •••• 5678")
    → POST ด้วย `expected_amount`/`expected_fee` = ค่าที่แสดง; dialog ที่ข้อมูลถูก refresh จนถอนไม่ได้ → ปุ่มยืนยัน disabled + `affiliate-withdraw-confirm-notice` (XP-N9 กฎ 31)
    — notice ใน dialog ประกอบ `Alert variant="destructive"` ตรง (ข้อยกเว้น spec 09 กฎ 74(a)), ซ่อนปลายทาง และไม่แสดง error ที่ความหมายซ้ำกับ notice (XP-N10 กฎ 33)
  - สถานะที่ถอนไม่ได้แสดง `affiliate-withdraw-notice` ข้อความไทยแทนปุ่ม: ยังไม่มีข้อมูลบัญชีที่พร้อม (ติดต่อร้าน), ต่ำกว่า ฿500, มีคำขอค้าง, ปิดใช้งาน (`enabled=false` → ซ่อนการ์ดทั้งใบ)
  - แถว `affiliate-payout-row` แสดงป้ายสถานะไทย `affiliate-payout-status` (รอแอดมินอนุมัติ / กำลังโอน / โอนแล้ว / โอนไม่สำเร็จ / ถูกปฏิเสธ / ถูกตีกลับ) และ fee/net ของแถว `xendit`;
    `failed` แสดงเหตุแบบไทยจาก `failure_code` (`INVALID_DESTINATION`/`ACCOUNT_NAME_MISMATCH` → "ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน"; อื่น → "โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้")

## Business rules (numbered, testable)
1. ทาง manual (spec 05 AF-5/9/12c) ไม่เปลี่ยน: สร้างได้แค่ `draft`, mark paid/cancel ได้เฉพาะ `draft` — payout `method = xendit` ทุกสถานะ → mark paid/cancel ได้ 400 `not_allowed`
   code `AFFILIATE_PAYOUT_NOT_MANUAL` ข้อความ `"Only manual draft payouts can be marked paid or cancelled"` (ตรวจก่อนการตรวจ `draft` เดิม — ไม่ใช้ข้อความ "Payout is already paid")
2. payout ที่ "จอง" entry (spec 05 กฎ 19 "อยู่ใน `entry_ids` ของ payout ใด") = แถวที่ไม่ถูก soft-delete และ `status ∉ {failed, rejected}` — แก้ SQL ของ
   `listPayableCommissionEntries`; `failed`/`rejected` คืน entry ให้ถอน/สร้าง payout ใหม่ได้ทันที; AC-19/20/27/28 ของ spec 05 ยังผ่าน
3. ยอดถอนได้ ณ เวลา `t`: `amount` = ผลรวมแบบ BigNumber ของ entry จาก `listPayableCommissionEntries({ affiliate_id, period_to: t })` ตาม Q8 (`buildPayout` คืนยอดเป็น BigNumber เพิ่ม — ห้ามใช้
   `toNumber()` ในทางถอน; ทาง manual คงเดิม); `fee` = ค่าตั้งตามกฎ 22; `net_amount = MathBN.sub(amount, fee)`; คำขอ snapshot ทั้งสามค่า + `period_from` = `created_at` ต่ำสุดของ entry,
   `period_to = t`, `requested_at = t`; สกุลของ entry ต้องเป็น `thb` ไม่งั้น 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE` · (ตั้งแต่ XP-N19: `net_amount = amount − wht_amount − fee` และ snapshot ภาษีด้วย — กฎ 43)
4. ขั้นต่ำ: `amount ≥ 500` (THB, ก่อนหักค่าธรรมเนียม — owner ข้อ 3) ไม่งั้น 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`; เพดาน `net_amount ≤ เพดานของชนิดปลายทาง` (Xendit TH — ธนาคาร 700,000 / PromptPay 2,000,000 ตั้งแต่ XP-N14 กฎ 37; เดิม 2,000,000 ทุกปลายทาง) ไม่งั้น
   400 `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` (แอดมินจ่ายทาง manual); ค่าธรรมเนียม `< 500` (กฎ 22) → `net_amount > 0` เสมอ
5. `POST /affiliate/me/withdrawals` ตรวจตามลำดับ: affiliate `active` (อื่น → 403 ตาม Q6) → Xendit เปิดและตั้งค่าธรรมเนียมแล้ว (กฎ 19, 22) → `payout_info` พร้อม (กฎ 7) ไม่งั้น
   `AFFILIATE_PAYOUT_INFO_REQUIRED` → (ใต้ lock `affiliate-payout:<affiliate_id>`) ไม่มี payout `xendit` สถานะ `requested`/`processing` ไม่งั้น 409 `AFFILIATE_WITHDRAWAL_IN_PROGRESS` →
   `amount` และ `fee` ปัจจุบันเท่า `expected_amount`/`expected_fee` (`MathBN.eq`) ไม่งั้น 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED` (message มียอดและค่าธรรมเนียมปัจจุบัน) → กฎ 3 (สกุล) → กฎ 4 →
   สร้าง payout `requested`; ถอนได้ทั้งยอดเท่านั้น · (ตั้งแต่ KYC-5a: "`payout_info` พร้อม" = spec 13 กฎ 8 — กฎ 42)
6. portal แสดง `amount`, `fee`, `net_amount` และ `destination_hint` จาก `GET /affiliate/me/withdrawable` ก่อนยืนยัน (Q-XP-3 = ก): `label` = ชื่อธนาคารไทยจาก `XENDIT_TH_BANK_CODES` หรือ
   "พร้อมเพย์" (`MOBILE_NO`/`NATIONAL_ID`), `account_last4` = 4 ตัวท้ายของเลข; `payout_info` ไม่พร้อม → `destination_hint = null`; ไม่คืน `payout_info`/เลขเต็ม/ชื่อบัญชีเด็ดขาด
   — ข้อยกเว้นเดียวของ spec 05 Q5/กฎ 8; `payout_ready` = กฎ 7 ผ่าน (ตั้งแต่ KYC-5a: ป้าย/4 ตัวท้ายจากบัญชีใน profile, `payout_ready` = spec 13 กฎ 8 — กฎ 42)
7. (แขนง PromptPay ถูกตัดโดยกฎ 41 — XP-N17; เหลือเฉพาะบัญชีธนาคาร) `payout_info` พร้อมโอนผ่าน Xendit (Q-XP-5 = ก) เมื่อ: `account_name` ไม่ว่าง และ (`account_type` ไม่มี/`BANK_ACCOUNT` + `bank_code` ∈ `XENDIT_TH_BANK_CODES` + `account_number` 10–12 หลัก (กฎ 39a เดิม))
   หรือ (`MOBILE_NO` + `account_number` ตรง `^0\d{9}$`) หรือ (`NATIONAL_ID` + 13 หลัก + check digit ของเลขประจำตัวประชาชนไทย) — validator admin (`.strict()`) รับ `account_type`, `bank_code`
   เพิ่ม: `bank_code` ไม่อยู่ในรายการ / มากับ PromptPay / เลขไม่ตรงรูปแบบของ type → 400 `invalid_data`; แถวเดิมไม่มี `bank_code` = ไม่พร้อม (ทาง manual ใช้ได้); `bank_name` ยังบังคับ (AC-46 เดิม)
   `XENDIT_TH_BANK_CODES` = ค่าคงที่เดียวใน `src/modules/xendit-payout/banks.ts` (รหัส + ชื่อไทย/อังกฤษ) ค่าเริ่มต้นจากหน้า channel codes (ADR-050 แหล่งอ้างอิง) — รหัสยืนยันกับ Xendit test mode แล้ว 2026-12-20 (แก้ 4 ตัว — กฎ 36, XP-N13)
   · (ตั้งแต่ KYC-5a: เงื่อนไขเดียวกันใช้กับก้อน `bank` ของ profile แทน `payout_info`; validator admin ของ `payout_info` ถูกลบใน KYC-10b — กฎ 42)
8. อนุมัติ: `destination` = snapshot จาก `payout_info` (ตั้งแต่ KYC-5a: จาก profile + `recipient` — กฎ 42) ครั้งแรกที่อนุมัติ และไม่ถูกเขียนทับ (รวมหลัง compensation และการอนุมัติซ้ำ) → request ของ Xendit จาก payout เดียวกันเหมือนเดิมทุกครั้ง
9. อนุมัติได้เฉพาะ `method = xendit` + `status = requested` (อื่น → 400 `AFFILIATE_PAYOUT_NOT_REQUESTED`); affiliate ต้องยัง `active` (ไม่งั้น 400 `AFFILIATE_NOT_ACTIVE` — แอดมิน Reject);
   `destination` ว่างและ `payout_info` ไม่พร้อม (ตั้งแต่ KYC-5a: profile ไม่พร้อมตาม spec 13 กฎ 8 — กฎ 42) → `AFFILIATE_PAYOUT_INFO_REQUIRED`; Reject ได้เฉพาะ `requested`
10. โหมดอัตโนมัติ (อนาคต): `approve-affiliate-withdrawal` รับ `approved_by` ไม่อ่าน actor จาก request เอง — v1 มีผู้เรียกเดียวคือ admin route (`approved_by = req.auth_context.actor_id`)
11. ส่งไป Xendit: `reference_id` และ `idempotency-key` = `payout.id`; จำนวน = `net_amount × 100` ด้วย `MathBN` ต้องเป็นจำนวนเต็ม (ไม่งั้น throw ก่อนเรียก); การแปลงอยู่ใน `toXenditPayoutRequest` ฟังก์ชันเดียว;
    error ถาวร = HTTP 400/401/403/404 → `XENDIT_PAYOUT_REJECTED` + `error_code` ของ Xendit (ไม่มี body/PII) → compensation คืน `requested`;
    **ผลไม่แน่ชัด** (Xendit อาจรับคำสั่งแล้ว) = timeout 15 วิ / network / 5xx / 429 / 409 → คงไว้ `processing` + `xendit_payout_id = null` (409 ทุก `error_code` → ops alert "เสี่ยงจ่ายซ้ำ" ทันที
    + หยุดส่งซ้ำ — กฎ 24, XP-N5)
12. ถอนซ้ำไม่ได้: (a) ถือ lock ตามหัวข้อ Workflows; (b) idempotency key เดียวต่อ payout; (c) **ส่ง create ได้จากสองที่เท่านั้น**: workflow อนุมัติ (ครั้งแรก/อนุมัติใหม่หลัง error ถาวร) และ
    `resend-xendit-payout` ภายในเพดานของกฎ 16b — webhook, `apply-xendit-payout-status` และ resolve **ห้ามส่ง create**; (d) entry อยู่ใน payout ที่จองได้ทีละใบ (กฎ 2)
13. webhook `POST /hooks/xendit/payout`: (a) ไม่มี/ไม่ตรง `x-callback-token` → 401 ไม่อ่าน DB/ไม่เรียก Xendit; `XENDIT_WEBHOOK_TOKEN` ไม่ตั้ง → 401 ทุก request; `data.reference_id` ไม่ใช่ payout `xendit`
    ของเรา → 200 `{ received: true, ignored: true }` (log info ไม่มี payload); ไม่งั้นรัน `apply-xendit-payout-status` ด้วย `data.payout_id`; lock ไม่ว่าง/DB/Xendit ล่ม → 503 (Xendit retry); สถานะตัดสินจาก `GET`
    ไม่ใช่ payload; (b) `linkXenditPayoutIdStep`: `GET /v3/payouts/{data.payout_id}` ต้องได้ `reference_id = payout.id`, `destination_currency = THB`, `destination_amount = net_amount × 100` —
    payout ที่ `xendit_payout_id = null` → บันทึก id นี้ (ปิดกรณี timeout ของกฎ 11 โดยไม่ส่ง create); มี id อยู่แล้วแต่ต่างจาก `data.payout_id` → ไม่เปลี่ยน + ops alert "Xendit มีสองรายการต่อ payout
    เดียว — เสี่ยงจ่ายซ้ำ"; ข้อมูลไม่ตรง → ไม่เปลี่ยน + ops alert (`XENDIT_PAYOUT_MISMATCH`)
14. state machine (สถานะ Xendit จาก `GET` → ของเรา; เดินหน้าอย่างเดียว; ซ้ำ = no-op):
    `processing` + `SUCCEEDED` → `paid` (`paid_at` = เวลาประมวลผล, `reference` = `xendit_payout_id`, entry `approved → paid`) ·
    `processing` + `FAILED`/`REJECTED`/`COMPLIANCE_REJECTED`/`CANCELLED`/`EXPIRED` → `failed` (`failure_code`; entry คืนตามกฎ 2) ·
    `paid` + `REVERSED` → `reversed` (entry คง `paid` — Q-XP-4 = ก; ops alert ตามกฎ 15) ·
    `processing` + `REVERSED` (webhook `SUCCEEDED` หาย — review #859) → ทำเหมือน `processing → paid → reversed`: `reversed` + `paid_at`/`reference` แบบทาง paid, entry `approved → paid` (Q-XP-4 = ก), ops alert `reversed` · สถานะอื่น (`ACCEPTED`, `REQUESTED`, `PENDING_COMPLIANCE*`, `ROUTING`, `READY`, `LOCKED`) → บันทึก `xendit_status` เท่านั้น ·
    `failed` + `SUCCEEDED` → ไม่เปลี่ยน + ops alert **"เสี่ยงจ่ายซ้ำ: entry ถูกคืนแล้วและอาจถูกถอน/จ่ายซ้ำ"** พร้อม id ของ payout ใหม่ที่ใช้ entry เดียวกัน (ถ้ามี) · คู่อื่น (เช่น `requested` + ใดๆ) → ไม่เปลี่ยน + ops alert `unexpected_status`
15. ops alert (`sendOpsAlert`, `idempotency_key` = `xendit-payout:<payout_id>:<เหตุ>[:<เหตุการณ์ย่อย>]` — key ผูกกับเหตุการณ์ ไม่ให้ alert หนึ่งกลืนอีกเหตุ): `insufficient_balance`, `reversed`, `mismatch`,
    `duplicate_risk` แยกเหตุการณ์ย่อยใน key: `duplicate_risk:conflict_409` (กฎ 11), `duplicate_risk:second_id` (กฎ 13b), `duplicate_risk:failed_succeeded` (กฎ 14) — `code`/`data.reason` = `duplicate_risk`,
    `unexpected_status:<สถานะของเรา>_<สถานะ Xendit>` (คู่อื่นของกฎ 14; code `XENDIT_PAYOUT_UNEXPECTED_STATUS`), `unconfirmed:<cause>` (กฎ 16b; cause = `window` เลยเพดาน, `http_401`/`http_403`/`http_404` ตอนส่งซ้ำ, `invalid_request` — XP-7),
    `stuck` (`processing` เกิน 48 ชม.) — เนื้อหามีแค่ payout id, affiliate id, `failure_code`/สถานะ/เหตุ (ไม่มีเลขบัญชี/ชื่อบัญชี)
16. job `xendit-payout-reconcile` ทุก 15 นาที — payout `xendit` + `processing` ที่ `updated_at` เก่ากว่า 10 นาที ทีละรายการ (ขอ lock ไม่ได้ → ข้ามรอบนี้ แบบ spec 05 กฎ 32a):
    (a) มี `xendit_payout_id` → `apply-xendit-payout-status` (GET อย่างเดียว);
    (b) ไม่มี id, `resend_stopped_at = null` และ `now − approved_at < XENDIT_RESEND_WINDOW` (ค่าคงที่ในโค้ด **1 ชม.** — XP-11 ยืนยันแล้ว 2026-12-20 ว่า key ยังใช้ได้หลัง ~65 นาที (หัวข้อผลค้นคว้า (6)); ต้องต่ำกว่าอายุ key ที่ยืนยันแล้วเสมอ) → `resend-xendit-payout`
        (key/body เดิม — Xendit คืน payout เดิมถ้ารับไปแล้ว); ผลไม่แน่ชัดอีก → รอรอบถัดไป (ยกเว้น 409 → หยุดทันที กฎ 24 — XP-N5); **400** (validation ของ body เดิมทุกตัวอักษร — ถ้าครั้งแรกเข้าแล้วจะได้ payout เดิมไม่ใช่ 400) → `failed` + `failure_code = XENDIT_<error_code>`;
        **401/403/404 ในทางส่งซ้ำ → ห้าม `failed`** (ไม่ได้พิสูจน์ว่า Xendit ไม่มีรายการ — คืน entry แล้วอาจโอนซ้ำ) → คง `processing`, ตั้ง `resend_stopped_at = now` (หยุดส่งซ้ำถาวร แม้ยังไม่ครบเพดาน) + ops alert `unconfirmed` → แอดมินใช้ resolve (16c);
        (ทาง approve ครั้งแรกตามกฎ 11 คงเดิม — ยังไม่เคยส่งสำเร็จ จึงคืน `requested` ได้);
        ไม่มี id และเลยเพดาน (หรือ `resend_stopped_at` ตั้งแล้ว) → **ไม่ส่ง create**, ตั้ง `resend_stopped_at` ถ้ายังว่าง + ops alert `unconfirmed` ครั้งเดียว ("ตรวจใน dashboard ของ Xendit ด้วย reference_id = payout id แล้วใช้ resolve") — payout คง `processing` (entry ยังถูกจอง);
    (c) resolve (admin API, เฉพาะ `processing` + `xendit_payout_id = null` ไม่งั้น 400 `AFFILIATE_PAYOUT_NOT_RESOLVABLE`): `{ xendit_payout_id }` ได้เมื่อเลยเพดาน **หรือ** `resend_stopped_at` ตั้งแล้ว
        → `apply-xendit-payout-status` (ตรวจตามกฎ 13b; ไม่ตรง หรือ GET ได้ 404/400 → 400 `XENDIT_PAYOUT_MISMATCH`; GET ได้ 401/403/5xx/timeout = error ของระบบ ไม่ใช่ MISMATCH);
        `{ not_found_at_xendit: true }` ได้**เฉพาะเมื่อ `resend_stopped_at` ตั้งแล้ว** (job ตั้งใต้ lock เมื่อเลยเพดานหรือได้ 401/403/404 — กันการ resolve ขณะ job อาจยังส่ง create อยู่; เลยเพดานตามนาฬิกาแต่ job ยังไม่หยุด → 400
        `AFFILIATE_PAYOUT_NOT_RESOLVABLE` — review #861 ตัดสินโดย session หลัก) **และไม่เคยได้ 409 (กฎ 24 — XP-N5)** → `failed` + `failure_code = NOT_FOUND_AT_XENDIT` (แอดมินยืนยันว่าไม่มีรายการใน dashboard); runbook ใน `production.md` (XP-10)
        · เพดาน (b) ตัดสินด้วยเวลา ณ ตอนตรวจใต้ lock ของแต่ละรายการ ไม่ใช่เวลาต้นรอบของ job (review #861)
17. PII: เลขบัญชีเต็มอยู่ได้เฉพาะ `payout_info` (ตั้งแต่ KYC-5a/10: `affiliate_payee_profile.bank_account_number` + route admin payee ของ spec 13 กฎ 13 — กฎ 42), `payout.destination` และ request ที่ส่ง Xendit — ห้ามอยู่ใน log, ops alert, error message, response ของ portal และ response admin ของ payout (mask เหลือ 4 ตัวท้าย);
    ไม่ log body ของ Xendit (request/response/webhook)
18. portal payouts: แถวของ affiliate อื่นไม่เห็น (เดิม); field ตามหัวข้อ API; สถานะไทยตาม UI
19. ไม่ตั้ง `XENDIT_SECRET_KEY` → module ไม่ลงทะเบียน; `GET /affiliate/me/withdrawable` คืน `enabled=false`; POST withdrawals/approve → 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; webhook → 401; ทาง manual ทำงานปกติ
20. prod guard (ADR-010): `NODE_ENV=production` + `XENDIT_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS=true` → throw ตอนบูต; ตั้ง `XENDIT_SECRET_KEY` แต่ขาด `XENDIT_WEBHOOK_TOKEN` → throw ตอนบูต (ทุก env);
    `check:go-live` FAIL เมื่อ key ไม่ขึ้นต้น `xnd_production_`, ตั้ง `XENDIT_API_BASE_URL`, key ตั้งแต่ขาด token, หรือ key ตั้งแต่ค่าธรรมเนียม (กฎ 22) ยังไม่ตั้ง
21. ก่อน merge `feature/xendit-payout` → develop: XP-N5 merge แล้ว (กฎ 24), XP-N8 merge แล้ว (กฎ 28–30; Q-XP-9 = ก — คำตัดสินข้อ 12), XP-N13 + XP-N14 merge แล้ว (กฎ 36–37; Q-XP-10 = ก owner 2026-12-20), XP-11 ผ่าน (ผลใน `docs/evidence/affiliate-xendit/XP-11/REPORT.md`) และ `production.md` มี go-live ข้อใหม่ "โอนถอนจริง ฿500 1 รายการ + webhook ถึง" ·
    **เพิ่ม (owner 2026-12-20 Q-KYC-0 = ใช่)**: XP-N16 (กฎ 39) + XP-N17 + XP-N18 (กฎ 41) + ทุกแถวในตาราง Tasks ของ spec 13 (KYC-1, 2, 3, 4a, 4c, 4b, 5a, 5b, 5c, 6a, 6b, 6b2, 6c1, 6c2,
    7a, 7b1, 7b2, 8, 10a, 10b, 12a, 12b — รวมการลบ `payout_info` ของกฎ 42 และ manual ต้อง verified; ยกเว้น KYC-9, KYC-11) merge แล้ว ·
    **ไม่ใช่ประตูก่อน merge แต่เป็นประตูก่อน go-live**: XP-N19..N23 (หักภาษี ณ ที่จ่าย — กฎ 43g `check:go-live`; N19/N20/N22/N23 เป็น train เดียว)
    และ XP-11 รอบใหม่โอนสำเร็จด้วยชื่อ/ที่อยู่จาก profile ที่แอดมิน verified (กฎ 40)
22. ค่าธรรมเนียมถอน (Q-XP-2 = ข, ที่เก็บตาม owner 2026-12-19 รอบสอง): `affiliate_setting.withdrawal_fee` (bigNumber) แถว `scope = "global"` — แก้ได้ผ่าน `POST /admin/affiliate/settings`
    เท่านั้น (admin auth; `updated_by` = `req.auth_context.actor_id`): body เป็น string ทศนิยม ≤ 2 ตำแหน่ง, `0 ≤ ค่า < 500` (เทียบด้วย `MathBN`) ไม่งั้น 400 `invalid_data` และค่าเดิมไม่เปลี่ยน;
    แก้พร้อมกันถือ lock `affiliate-settings` (ผลสุดท้าย = request ที่ได้ lock ทีหลัง ไม่มีแถวซ้ำ); อ่านผ่าน service ของ `affiliate` ใน step (module เดียวกัน) — ไม่มีแถวหรือ `withdrawal_fee = null`
    = "ยังไม่ตั้ง" → `enabled=false`, POST withdrawals → 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; ค่าที่อ่านได้นอกช่วง (แก้ DB ตรง) ถือว่ายังไม่ตั้ง + log warn `affiliate_withdrawal_fee_invalid`;
    `request-affiliate-withdrawal` อ่านค่าใต้ lock `affiliate-payout:<affiliate_id>` แล้วเทียบ `expected_fee` (กฎ 5); payout snapshot ค่า ณ ตอนขอ — เปลี่ยนค่าภายหลังไม่กระทบ payout ที่ขอแล้ว
23. (**ถูกแทนด้วยกฎ 42 ตั้งแต่ KYC-10b** — `payout_info` ถูกลบ; หลัก "แทนที่ทั้งก้อน" ใช้กับก้อน `bank`/`address` ของ profile ตาม spec 13 กฎ 4–5) `payout_info` ใน `POST /admin/affiliate/affiliates/:id` (XP-N1, session หลัก 2026-12-19) = **แทนที่ทั้งก้อน** ไม่ merge กับค่าเดิม: ไม่ส่ง = คงเดิม, `null` = ล้าง, object = ค่าที่เก็บ
    เท่ากับที่ส่งมาหลังผ่าน validator (กฎ 7) ทุก key — key เดิมที่ไม่อยู่ในค่าใหม่ (`account_type`, `bank_code` ฯลฯ) ถูกลบ; ไม่ส่ง `account_type` = `BANK_ACCOUNT` ตาม Data model (ไม่บังคับส่ง
    เพื่อให้ข้อมูลเดิมของทาง manual ที่ไม่มี `account_type` ยังใช้ได้และฟอร์ม/client เดิมไม่ต้องเปลี่ยน — ความเสี่ยงมาจากค่าเดิมค้าง ไม่ใช่ค่า default); compensation ของ `update-affiliate`
    คืน `payout_info` เดิมทั้งก้อน (รวม `null`) — ต้นเหตุ: `updateX` ของ `MedusaService` (2.23.1) เรียก MikroORM `assign(..., { mergeObjectProperties: true })` ที่ merge JSON
    → ส่ง key เดิมที่ไม่อยู่ในค่าใหม่เป็น `undefined` (แบบ `app_metadata` ใน CLAUDE.md); XP-5a snapshot ปลายทางจาก `payout_info` จึงต้องได้ค่านี้ก่อน
24. (XP-N5, review #864/#868 — เงินจริง) invariant: payout ที่ create เคยได้ **HTTP 409 (ทุก `error_code` — create ใช้ idempotency key = payout id จึงแปลว่า Xendit มีรายการของ key นี้แล้ว
    ไม่ว่ารหัสใด; ADR-050)** โค้ดห้ามปิดเป็น `failed`/คืน entry เอง ยกเว้นตามสถานะจริงจาก Xendit ของรายการที่ผูก id แล้ว — ไม่พึ่ง runbook/log:
    (a) 409 ทั้งทาง approve และ resend ตั้ง `xendit_conflict_at` + `resend_stopped_at` (ค่าที่ยังว่างเท่านั้น — 409 ซ้ำไม่เขียนทับ) ใต้สอง lock ก่อน ops alert `duplicate_risk:conflict_409` (alert ทุก 409 เช่นกัน);
    (b) **หยุดส่ง create ซ้ำทันทีหลัง 409** (job ข้ามเพราะ `resend_stopped_at`/`xendit_conflict_at`) — ส่ง body ซ้ำก็ได้ 409 อีก และปิดทาง resend ได้ 400 → `failed` ของกฎ 16b
    (body ที่ต่างจากครั้งแรก เช่น `toXenditPayoutRequest` เปลี่ยนระหว่าง deploy อาจได้ 400 ก่อนตรวจ key — review #868);
    (c) resolve `{ not_found_at_xendit: true }` ของ payout ที่ `xendit_conflict_at` ไม่ว่าง → 400 `AFFILIATE_PAYOUT_XENDIT_CONFLICT` ข้อความ
    `"This payout got HTTP 409 from Xendit: link it with xendit_payout_id or contact Xendit support"` — payout คง `processing`, entry ยังจอง; ตรวจหลังเงื่อนไข `AFFILIATE_PAYOUT_NOT_RESOLVABLE` เดิม
    (payout ที่ resolve ไม่ได้อยู่แล้วยังได้ code เดิม; หลัง (a) `resend_stopped_at` ตั้งแล้ว จึงได้ code ใหม่ทันที);
    (d) ทางที่ตั้ง `failed` ในโค้ดมีสามทาง (ตรวจ `a73ba8e1`) และผลกับ payout ที่ conflict: resend 400 (`resend-xendit-payout.ts` `decideResend`) → **ไม่เกิด** ตาม (b);
    resolve not_found (`resolve-xendit-payout`) → **400** ตาม (c); `apply-xendit-payout-status` (webhook / job ข้อ 16a / resolve แบบ link) `processing` + GET `FAILED`/`REJECTED`/… → `failed` + คืน entry
    **คงเดิม** — เชื่อได้เพราะเป็นสถานะจาก `GET /v3/payouts/{id}` ของรายการที่ผ่านกฎ 13b (`reference_id` = payout id, ยอด, สกุล) ซึ่งคือรายการของ key นี้เอง (รายการที่สองของ payout เดียว →
    `duplicate_risk:second_id` ไม่เปลี่ยนสถานะ ตามเดิม); ทาง manual mark paid/cancel/reject ใช้กับ `processing` ของ xendit ไม่ได้อยู่แล้ว (กฎ 1, 9);
    (e) `{ xendit_payout_id }` ยังใช้ได้ตามกฎ 16c (ได้ทันทีเพราะ `resend_stopped_at` ตั้งแล้ว);
    (f) ทางออกเมื่อ Xendit support ยืนยันเป็นลายลักษณ์อักษรว่าไม่มีรายการ = **Q-XP-8 (ก) owner 2026-12-19**: ไม่มี API — ทีมพัฒนาล้าง `xendit_conflict_at` ใน DB ตรงตาม runbook พร้อมบันทึกเลขเคส
    ของ Xendit แล้วแอดมินใช้ not_found ตามปกติ;
    (g) `xendit_conflict_at` อยู่ใน response admin ของ payout ไม่อยู่ใน portal; (h) runbook `production.md` อ้างการกันในโค้ดแทนการค้น log `xendit_payout_create_failed … status=409`,
    บอกว่าหลัง 409 ระบบหยุดส่งซ้ำทันที (แทนข้อความเดิม "ส่งซ้ำทุกรอบจนเพดาน"), alert `conflict_409` มาแต่ `xendit_conflict_at` ว่าง (เขียนล้ม — log `xendit_payout_conflict_mark_failed`)
    = ถือว่าเคย 409 ห้าม not_found และมีขั้นตอน (f) (SQL `UPDATE … SET xendit_conflict_at = NULL WHERE id = '<payout_id>'` ทีละแถว + บันทึกเลขเคส/ผู้ทำใน ticket ก่อนทำ)
25. (XP-N3, review #848/#857) `GET /affiliate/me/withdrawable`: (a) `amount < minimum` **หรือ `net_amount ≤ 0`** (owner 2026-12-21 Q1 — ภาษี + ค่าธรรมเนียม ≥ ยอด ตั้งแต่ XP-N19, กฎ 43c) → `net_amount = null`
    (ไม่คืนยอดสุทธิติดลบ/ศูนย์ เช่น ยอด 0 ค่าธรรมเนียม 15 เดิมได้ `-15`; ฿500 อัตรา 35% ค่าธรรมเนียม 400 เดิมได้ `-75`) — ตัดสินที่ route GET เท่านั้น
    `quoteWithdrawal`/`validateWithdrawalStep` คงเดิม (POST ยอดต่ำ/สุทธิ ≤ 0 ยังได้ `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM` ไม่ใช่ `UNAVAILABLE`); `amount ≥ minimum` และ `net_amount > 0` คงเดิม;
    portal แยกเหตุ "ยอดสุทธิไม่พอหลังหักภาษี/ค่าธรรมเนียม" เองจาก `amount ≥ minimum && net_amount == null` (ไม่เพิ่ม field ใหม่); (b) เพิ่ม `maximum_net` = `WITHDRAWAL_MAXIMUM_NET`
    เป็น string (portal ใช้ตัดสินปุ่ม — กฎ 26; ค่าตามชนิดปลายทางตั้งแต่ XP-N14 — กฎ 37b); (c) entry หลายสกุลปน → GET และ POST 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE` (มี `code` — เดิม `buildPayout` throw `invalid_data` ไม่มี code)
    — ทาง manual (`create-affiliate-payout`) คงเดิม
26. (XP-N7, qa #857 N2) portal: `net_amount > maximum_net` (เทียบ string ทศนิยมแบบ `decimalLessThan` เดิม ไม่ผ่าน float) → `affiliate-withdraw-notice` `data-reason="above_maximum"`
    ข้อความไทย "ยอดสุทธิเกินเพดานการโอนต่อครั้ง กรุณาติดต่อร้าน" แทนปุ่ม; ลำดับเหตุ: คำขอค้าง → ข้อมูลบัญชี → ต่ำกว่าขั้นต่ำ → เกินเพดาน
27. (XP-N6, review/qa #849, #860) admin: (a) ช่องค่าธรรมเนียมใช้ `CurrencyInput` ของ `@medusajs/ui` + `decimalsLimit={2}` (พิมพ์ทศนิยมเกิน 2 ตำแหน่งไม่ได้; ค่าในฟอร์มยังเป็น string ผ่าน zod เดิม ห้ามแปลงเป็น number) และค่าติดลบได้ข้อความช่วง
    (`withdrawalFee.errors.range`) ไม่ใช่ข้อความรูปแบบ — ข้อความตามกรณี (qa #870 D2, `src/admin/lib/affiliate-settings.ts:17-28`): ว่าง → `withdrawalFee.errors.required`,
    ไม่ใช่ตัวเลข (เช่น `-`, `1.`, `.5`, `abc`) → `withdrawalFee.errors.number`, ทศนิยมเกิน 2 ตำแหน่ง → `withdrawalFee.errors.format`, ติดลบหรือ ≥ 500 → `withdrawalFee.errors.range`; บันทึกล้มแสดง toast ข้อความ i18n `withdrawalFee.errors.saveFailed` (ไม่แสดง `e.message` ดิบ เช่น "Failed to fetch");
    (b) drawer ข้อมูลรับเงิน: toast `payoutInfo.fillAll` เฉพาะเมื่อมีช่องบังคับว่าง — ผิดรูปแบบอย่างเดียวแสดงแค่ error ใต้ช่อง; `account_name` > 255 code point → error ใต้ช่อง
    (`payoutInfo.errors.accountNameLength`) ไม่มี request (เท่า validator ของ API); prompt Clear บอกว่าลบประเภทบัญชีและธนาคารด้วย; (c) ตาราง Payouts: บรรทัดย่อย fee/net มีข้อความ
    `sr-only` ป้ายจาก i18n (`payouts.columns.fee`/`net`) นำหน้าค่า — ความกว้างที่เห็นเท่าเดิม (คำตัดสินข้อ 10)
28. (XP-N8 — เงิน) lock ของ workflow ที่เรียก Xendit ขณะถือ lock ต้องไม่หมดอายุก่อน workflow ปล่อย: `acquireLockStep` ของ Medusa 2.23.1 ตั้ง `expire = ttl` ครั้งเดียว
    ไม่ต่ออายุ (`@medusajs/core-flows/dist/locking/steps/acquire-lock.js:36-40`); ทุกตัวตอนนี้ `ttl: 30` (`approve-affiliate-withdrawal.ts:286-287`, `resend-xendit-payout.ts:207-208` และ `:306-307` (resolve),
    `apply-xendit-payout-status.ts:364-365`) แต่ resend ถือ lock ระหว่าง create + GET ของ sub-workflow (`resend-xendit-payout.ts:211-221`) แต่ละครั้งได้ถึง 15 วิ (`xendit-payout/service.ts:35,108`)
    บวกรอ lock ตัวที่สองได้ถึง 5 วิ ขณะ lock ตัวแรกนับอายุแล้ว = ≥ 35 วิ > 30 → (a) ค่าคงที่เดียว `XENDIT_PAYOUT_LOCK_TTL_S = 90` (export ที่เดียว) ใช้กับ acquire ทั้งสองตัวของ
    `approve-affiliate-withdrawal`, `resend-xendit-payout`, `resolve-xendit-payout`, `apply-xendit-payout-status` และต้องเป็นจริง:
    `XENDIT_PAYOUT_LOCK_TTL_S × 1000 ≥ 5 × 1000 (timeout ของ lock) + 2 × XENDIT_HTTP_TIMEOUT_MAX_MS + 30_000` (30 วิ = เผื่อ DB + ops alert);
    (b) `XENDIT_HTTP_TIMEOUT_MAX_MS = 15_000` (= ค่าเริ่มต้นเดิม export จาก module `xendit-payout`) — client ใช้ `min(http_timeout_ms, XENDIT_HTTP_TIMEOUT_MAX_MS)` (env `XENDIT_HTTP_TIMEOUT_MS` ตั้งได้แค่สั้นลง;
    ตอนนี้รับจำนวนเต็มบวกใดก็ได้ `medusa-config.ts:106-107`); (c) workflow อื่นที่ใช้ key เดียวกันแต่ไม่เรียก Xendit (request `affiliate-withdrawal.ts:211`, reject `:267-268`, manual `affiliate-payout.ts`) คง `ttl: 30`;
    ผลข้างเคียงที่ยอมรับ: process ตายขณะถือ lock → webhook ได้ 503 นานขึ้นถึง 90 วิ (Xendit retry); ops alert ใต้ lock (`sendOpsAlert` → provider อีเมล) ไม่มีเพดานเวลาของเรา — ครอบด้วยส่วนเผื่อ 30 วิ ไม่แก้ในข้อนี้;
    (d) `docs/ops/production.md` หัวข้อ Xendit ต้องตรงกับโค้ด (review #875): `:269` บอกว่า `XENDIT_HTTP_TIMEOUT_MS` ตั้งได้ไม่เกิน 15000 (ค่าที่มากกว่าถูกตัด) และ `:372` เปลี่ยน "lock ต่อ payout มี ttl 30 วิ"
    เป็น ttl 90 วิ (`XENDIT_PAYOUT_LOCK_TTL_S`) ของ workflow ที่เรียก Xendit + ผลข้างเคียง "process ตายขณะถือ lock → webhook ได้ 503 นานสุด 90 วิ แล้ว Xendit ส่งซ้ำเอง"
29. (XP-N8) job `xendit-payout-reconcile` ไม่ให้หัวคิวค้าง: ตอนนี้ดึง stale เรียง `updated_at ASC` ทีละ `XENDIT_RECONCILE_BATCH = 100` (`xendit-payout-reconcile.ts:21,47-56`) และเมื่อรายการล้ม
    (GET ล้ม — `fetchXenditPayoutStep` throw ก่อนเขียนใดๆ `apply-xendit-payout-status.ts:130-136`; lock ไม่ว่าง; resend ได้ผลไม่แน่ชัด → `decideResend` คืน `none` `resend-xendit-payout.ts:108`) job แค่ log
    (`xendit-payout-reconcile.ts:69-71`) ไม่เขียนแถว → `updated_at` ไม่ขยับ: ถ้ามีแถวที่ล้มซ้ำ ≥ 100 แถว แถวที่เหลือไม่ถูกตรวจเลย; `stuck` (`:75-89`) เรียง `approved_at ASC` take 100 → แถวที่ 101+
    ไม่ได้ alert ตลอดไป (100 แถวแรกถูก dedupe ด้วย key ทุกรอบ) →
    (a) job ตั้ง `reconcile_checked_at = now` (Data model) ของรายการ**ก่อน**เรียก workflow ของรายการนั้น — เขียนด้วย `updateAffiliatePayouts({ id, reconcile_checked_at })` **เท่านั้น** ห้าม retrieve แล้วเขียนกลับทั้ง object
    (job ไม่ถือ lock — เขียนทั้ง object ทับ `status`/`xendit_payout_id` ที่ webhook/resend ใต้ lock เพิ่งเขียนได้ = lost update); เขียนล้ม → log `xendit_payout_reconcile_mark_failed payout=<id>` แล้วข้ามรายการนั้น;
    เรียง stale ด้วย `reconcile_checked_at ASC NULLS FIRST, id ASC` — ต้องระบุ `NULLS FIRST` ชัด (Postgres ASC ค่าเริ่มต้นเป็น NULLS LAST → แถวที่ไม่เคยตรวจจะไปท้ายคิว); builder ตรวจก่อนว่า `order` ของ
    `listAffiliatePayouts` (DAL ของ Medusa 2.23.1 / MikroORM) ส่ง nulls ordering ได้ (เช่น `"ASC NULLS FIRST"`) — ไม่ได้ → ทางสำรองตามลำดับ: (1) ดึงแถว `reconcile_checked_at IS NULL` (`id ASC`) ก่อน
    แล้วเติมด้วยแถวที่ไม่ null (`reconcile_checked_at ASC, id ASC`) จนครบ batch — สอง query ผ่าน service เดิม (2) SQL ตรงใน service ของ module `affiliate` แบบ `listPayableCommissionEntries`
    เรียง `COALESCE(reconcile_checked_at, '-infinity'), id`; ระบุทางที่ใช้ใน PR — เงื่อนไข stale (`updated_at` เก่ากว่า 10 นาที) และ `$or` เดิมคงเดิม (การเขียนนี้ขยับ `updated_at` ด้วย: รายการถูกตรวจทุกรอบ 15 นาทีเท่าเดิม);
    batch ส่งเป็น option ของ `reconcileXenditPayouts` ได้ (ค่าเริ่มต้น 100 — ให้ test ใช้ค่าเล็ก); (b) `stuck` ไล่ทุกแถว (keyset ทีละ batch เรียง `approved_at, id`) ไม่หยุดที่ batch แรก — alert idempotent ด้วย key เดิม;
    ทางที่ไม่เลือก: ไล่ stale ทุกแถวในรอบเดียว (แถวละ ≤ 35 วิเมื่อ Xendit ช้า → รอบยาวเกิน 15 นาทีได้)
30. (XP-N8, review #860 — เดิมอยู่ "ไม่รับเป็น task") prompt อนุมัติไม่ดึง `payout_info` เต็มมา browser: ตอนนี้ `payouts-table.tsx:98-110` เรียก `GET /admin/affiliate/affiliates/:id`
    (`src/admin/lib/affiliate.ts:168-169`) แล้ว mask ฝั่ง client → `GET /admin/affiliate/payouts/:id` คืน `destination_preview` = `maskPayoutDestination` (`modules/affiliate/utils/payout-info.ts:73`)
    ของ `payout_info` ปัจจุบันของ affiliate เมื่อ `method = xendit` + `status = requested` + `destination = null` + `isXenditPayoutReady` ผ่าน; กรณีอื่น `null` (key มีเสมอใน route นี้ — คำนวณจาก field ที่ route อ่านเองแยกจาก `refetchEntity` ของ `req.queryConfig.fields`
    (`method`, `status`, `destination`, `affiliate_id` ของ payout + `payout_info` ของ affiliate) ไม่ขึ้นกับ `fields` ที่ client ขอ; list ไม่มี key นี้ —
    ไม่ query affiliate ต่อแถว); prompt: `payout.destination` มีแล้ว → ใช้เลย; ไม่มี → `GET /admin/affiliate/payouts/:id` สด (`staleTime: 0`) ใช้ `destination ?? destination_preview`; `null` → toast
    `payouts.errors.payoutInfoRequired` ไม่เปิด prompt (AC-386 เดิม); ลบ `getAffiliatePayoutInfo`/`maskPayoutInfo` ฝั่ง admin ถ้าไม่มีผู้ใช้อื่น; drawer ข้อมูลรับเงินยังเห็น `payout_info` เต็มตามเดิม (แก้ข้อมูล — กฎ 17 ไม่เปลี่ยน)
    · (ตั้งแต่ KYC-5a: `destination_preview` คำนวณจาก profile ที่พร้อมตาม spec 13 กฎ 8; ตั้งแต่ KYC-10a drawer ข้อมูลรับเงินถูกแทนด้วย drawer "Payee profile" แบบอ่านอย่างเดียว — กฎ 42)
31. (XP-N9, qa #872 N1) portal: dialog `affiliate-withdraw-confirm` ที่เปิดค้างแล้วข้อมูลถูก refresh (หลัง POST ได้ error เช่น `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED` — `withdraw-card/index.tsx:83-87`)
    จน `withdrawNoticeReason(q) !== null` → ปุ่ม `affiliate-withdraw-submit` `disabled` (ตอนนี้มีแค่ `isLoading` — `:147`; คลิกไม่ส่งคำขอ), ใน dialog แสดง `affiliate-withdraw-confirm-notice`
    (`data-reason` + ข้อความเดียวกับ `withdrawNoticeMessage`) และแสดงแค่ยอดถอนได้ (แบบ `amountOnly` ของการ์ด — ไม่แสดงยอดสุทธิ); ปุ่มยกเลิกยังใช้ได้; backend ปฏิเสธถูกอยู่แล้ว (กฎ 4–5)
32. (XP-N9, review XP-N5) runbook "ล้าง `xendit_conflict_at` (Q-XP-8)" (`docs/ops/production.md:357-366`): SQL อยู่ block เดียว `BEGIN; UPDATE …; COMMIT;` — วางทั้ง block ใน psql จะ COMMIT ก่อนเห็น
    `UPDATE 1` → แยก: block แรก `BEGIN;` + `UPDATE …;` (ไม่มี `COMMIT`) → ข้อความให้ตรวจว่าได้ `UPDATE 1` → block ที่สองมีแค่ `COMMIT;`; `UPDATE 0` → `ROLLBACK;` แล้วหยุด (ข้อความเดิม);
    static `src/__tests__/xendit-ops-docs.unit.spec.ts:327-346` ปรับตาม (ตอนนี้ล็อก `BEGIN;[\s\S]*COMMIT;` ใน block แรก `:343`)
33. (XP-N10, qa #877 N1 — ต่อกฎ 31) portal dialog `affiliate-withdraw-confirm` เมื่อ `notice = withdrawNoticeReason(q) !== null`: ตอนนี้ (`withdraw-card/index.tsx:127-142`) notice เป็น `Alert`
    ค่าเริ่มต้น (ข้อความ `text-muted-foreground` — `components/ui/alert.tsx:57`) จางกว่า `affiliate-withdraw-error` (`ErrorMessage` = `Alert variant="destructive"` — `checkout/components/error-message/index.tsx:15`),
    error ที่ยังค้างใน state (`index.tsx:84`) แสดงซ้อน notice ที่ความหมายเดียวกัน (เช่น error "มีคำขอถอนที่รอดำเนินการอยู่แล้ว" + notice `in_progress`; `above_maximum` ข้อความตรงกันทุกตัวอักษร
    — `messages.ts:53`) และยังแสดงบรรทัด "โอนเข้า …" (`index.tsx:134-141`) →
    (a) ข้อความเดียวต่อเหตุ: `affiliate-withdraw-error` ไม่ render เมื่อ error คู่กับ notice ปัจจุบันตามตาราง (ที่เดียวใน `messages.ts`): `in_progress`→`in_progress`, `below_minimum`→`below_minimum`,
        `above_maximum`→`above_maximum`, `payout_info_required`→`payout_info`; error ที่ไม่คู่ (เช่น `amount_changed` แล้ว refresh ได้ notice `above_maximum` — e2e AC-402 เดิม) แสดงคู่กับ notice ตามเดิม;
        ไม่มี notice → error แสดงตามเดิม (AC-388); ไม่ล้าง state `error` (ข้อมูลอาจ refresh อีกจนไม่มี notice)
    (b) notice ใน dialog เป็นกล่อง destructive: **ประกอบ `<Alert variant="destructive" data-testid="affiliate-withdraw-confirm-notice" data-reason={notice}>` + `<CircleAlert />` + `<AlertDescription>`
        ตรงใน `withdraw-card/index.tsx`** — ข้อยกเว้นของ spec 09 กฎ 74(a) แบบเดียวกับ `cart-error-notice` (ประกอบ `Alert` ตรง) เพราะต้องมี `data-reason` บน root ซึ่ง `ErrorMessage` ไม่รับ;
        **ไม่เพิ่ม prop ให้ `ErrorMessage`** และไม่ห่อด้วย wrapper (testid ต้องอยู่บน `Alert` ตัวเอง); spec 09 กฎ 74(a) ระบุข้อยกเว้นนี้ และตาราง 74(c) มีแถว `affiliate-withdraw-error`,
        `affiliate-withdraw-confirm-notice` และ `affiliate-withdraw-notice` (ไม่รวม) แล้ว (planner 2026-12-19, review #886); testid/`data-reason`/ข้อความเดิม (กฎ 31);
        notice บนการ์ด (`affiliate-withdraw-notice`) คงแบบเดิม (เป็นสถานะ ไม่ใช่ผลของการกระทำ)
    (c) ไม่ render บรรทัดปลายทาง (ป้าย "โอนเข้า" + `affiliate-withdraw-destination`) — dialog ปกติ (ไม่มี notice) แสดงเหมือนเดิม (AC-387)
    ห้ามแก้ `src/components/ui/*` (ADR-030); backend ไม่เปลี่ยน; AC-388, AC-402 เดิมไม่ต้องแก้ถ้อยคำ
34. (XP-N10, qa #879 N1) admin `destinationLabel` (`src/admin/lib/affiliate-payout.ts:65-77`) คืน `` `${name} •••• ${last4}` `` ช่องว่างธรรมดา (`:76`) → prompt Approve ภาษา en ชื่อธนาคารยาวตัด "••••"
    กับ 4 ตัวท้ายคนละบรรทัด → ช่องว่างระหว่าง "••••" กับ 4 ตัวท้ายเป็น U+00A0 (non-breaking space) ทุกชนิดปลายทาง ทั้ง en/th; ช่องว่างระหว่างชื่อกับ "••••" คงเดิม (ตัดบรรทัดได้);
    ผู้ใช้ `destinationLabel` มีที่เดียวคือ prompt Approve (`payouts-table.tsx:119`) — ตาราง Payouts ไม่แสดงปลายทาง (ตรวจแล้ว);
    **portal ด้วย (owner 2026-12-19):** `destinationText` (`withdraw-card/messages.ts`) ใช้ U+00A0 ระหว่าง "••••" กับ 4 ตัวท้ายเช่นเดียวกัน (`` `${label} ••••${NBSP}${last4}` ``)
    ให้สอดคล้องกับ admin; ช่องว่างระหว่างป้ายกับ "••••" คงเดิม
35. (XP-N12, qa #889 N1) ข้อความ error `amount_changed` (`WITHDRAW_ERROR_MESSAGES` ใน `withdraw-card/messages.ts`) ไม่ชวนให้ "ยืนยันอีกครั้ง" — หลัง refresh ยอดใหม่อาจถอนไม่ได้
    (notice ใดก็ได้ของ `withdrawNoticeReason` — `in_progress`/`payout_info`/`below_minimum`/`no_net`/`above_maximum` — + ปุ่มยืนยันถูกปิดตามกฎ 31; r66 แก้วงเล็บให้ครบตามโค้ด — review #891) → ข้อความ = "ยอดที่ถอนได้เปลี่ยนไปแล้ว กรุณาตรวจสอบยอดใหม่" (ไม่มีคำว่า "ยืนยัน"); การแสดงคู่กับ notice ตามกฎ 33(a) คงเดิม
36. (XP-N13, Xendit test mode จริง 2026-12-20 — หัวข้อผลค้นคว้า) `XENDIT_TH_BANK_CODES[].code` (`banks.ts`) ต้องเท่ากับ `channel_code` ของ Xendit: แก้ 4 ตัว
    `TH_KBANK`→`TH_KKB` (กสิกรไทย), `TH_BAAC`→`TH_BAA` (ธ.ก.ส.), `TH_KKP`→`TH_KNB` (เกียรตินาคินภัทร), `TH_IBANK`→`TH_IBT` (อิสลามแห่งประเทศไทย); อีก 12 ตัวตรงแล้ว;
    `name_th`/`name_en`/`swift` ไม่เปลี่ยน; **ไม่มี alias** ของรหัสเดิม (รหัสเดิม = ไม่อยู่ในรายการ = ไม่พร้อมโอนตามกฎ 7);
    ผล `GET /payouts_channels?currency=THB` เก็บเป็น fixture ของ test (`channel_code` + `amount_limits` เท่านั้น ไม่มี secret) ให้ test ผูกรหัส (และเพดานของกฎ 37) กับข้อมูลจริงของ Xendit —
    XP-11 เรียกซ้ำแล้วแทนไฟล์นี้ถ้าต่าง ·
    (a) `code` เป็น id ภายใน: เก็บใน `payout_info.bank_code`/`payout.destination.bank_code`, ใช้หาชื่อ/`swift` และเป็นค่าของ `Select` ใน drawer admin — request v3 ส่งแค่
        `routing_type_1: "SWIFT"` + `routing_value_1 = swift` (`request.ts:86-94`) **ไม่ส่ง `code` ไป Xendit** (ตรวจทุกที่ที่ใช้ `findXenditThBank`/`XENDIT_TH_BANK_CODES` แล้ว: `request.ts`,
        `affiliate-withdrawal.ts:58` ป้าย portal, `modules/affiliate/utils/payout-info.ts` ความพร้อม, `api/admin/affiliate/validators.ts` validator, admin `payout-info-drawer.tsx`/`lib/affiliate-account.ts`
        (ตัวเลือก/schema) และ `lib/affiliate-payout.ts` (ป้าย)) → body ที่ส่ง Xendit ไม่เปลี่ยน;
        เหตุที่ต้องแก้: ค่าที่เก็บ/แสดง/ค้นใน dashboard ตรงกับ Xendit และพร้อมถ้า XP-11 พบว่า v3 ของไทยต้องส่ง channel code แทน SWIFT ·
    (b) ไม่เพิ่ม channel ที่ Xendit มีแต่เราไม่มี — สาขาธนาคารต่างชาติ (`TH_ANZ`, `TH_BOA`, `TH_BOC`, `TH_BNP`, `TH_CITI`, `TH_DEUTSCHE`, `TH_HKS`, `TH_JPM`, `TH_MICB`, `TH_MIZUHO`,
        `TH_RBS`, `TH_SC`, `TH_SMBC`), ธนาคารแห่งประเทศไทย `TH_BT` และไทยเครดิต `TH_TTCR`: affiliate เป็นบุคคลที่รับเงินบัญชีออมทรัพย์ในประเทศ ยังไม่มีผู้ต้องใช้
        และต้องหา `swift` ที่ยืนยันได้เพิ่ม — เพิ่มทีหลังได้ด้วยแถวเดียวใน `banks.ts` (+ fixture ผ่านอยู่แล้ว) ·
    (c) ไม่มี data migration: `feature/xendit-payout` ยังไม่ merge/deploy → ไม่มีข้อมูลจริงที่ใช้รหัสเดิม; DB ในเครื่อง/ทดสอบที่มีรหัสเดิมค้าง: `payout_info` → ไม่พร้อมโอน
        (portal แสดง notice ข้อมูลบัญชี) → แอดมินเลือกธนาคารใหม่ใน drawer แล้วบันทึก; payout `requested` ที่มี `destination` รหัสเดิมแล้ว (เคย approve แล้วถูกปฏิเสธ) → approve
        ได้ error ถาวร `invalid_request` ("bank_code is not a supported Thai bank" ก่อนเรียก Xendit) และกลับ `requested` (กฎ 8 ห้ามเขียน `destination` ทับ) → แอดมิน Reject
        แล้ว affiliate ขอใหม่ — หรือ reset DB ในเครื่อง; ไม่เพิ่มใน `production.md` (ไม่มีกรณีใน prod) ·
    (d) evidence เดิมที่มีรหัสเดิม (`docs/evidence/affiliate-xendit/**`) ไม่แก้ (บันทึก ณ วันนั้น); AC เดิมที่อ้าง `TH_KBANK` (เช่น AC-409 (1)) อ่านเป็นรหัสใหม่โดยไม่แก้ถ้อยคำ
37. (XP-N14, Xendit 2026-12-20: `amount_limits.maximum` ธนาคาร 700,000 / `TH_PROMPTPAY` 2,000,000; `minimum` 1 และ `minimum_increment` 0.01 ครอบด้วยขั้นต่ำ ฿500 และสตางค์เต็มของเราอยู่แล้ว)
    เพดานยอดสุทธิต่อรายการ**ตามชนิดปลายทาง** แทน `WITHDRAWAL_MAXIMUM_NET = "2000000"` ค่าเดียว (`affiliate-withdrawal.ts:41` — ตอนนี้ธนาคาร ฿700,000.01–2,000,000 ผ่านการตรวจของเรา
    แล้วไปถูก Xendit ปฏิเสธ):
    (a) ค่าคงที่ที่เดียวใน module `xendit-payout` (ไฟล์ใหม่ `limits.ts`): `BANK_ACCOUNT` = `"700000"`, `MOBILE_NO`/`NATIONAL_ID` = `"2000000"` (string ทศนิยมแบบ `amount`) +
        `maximumNetFor(account_type)` (ไม่มี/ไม่รู้จัก = ค่าของ `BANK_ACCOUNT` ตาม Data model) + comment อ้าง XP-11 (ยืนยันว่า v3 ใช้เพดานเดียวกัน); ลบ `WITHDRAWAL_MAXIMUM_NET`
    (b) `GET /affiliate/me/withdrawable` ใช้ field `maximum_net` เดิม (**ไม่เพิ่ม field**) = `maximumNetFor(payout_info.account_type)` ของ `payout_info` ปัจจุบัน; `payout_info` ไม่พร้อม/ไม่มี
        → ค่าของ `BANK_ACCOUNT` (ค่าต่ำสุด — notice `payout_info` มาก่อน `above_maximum` อยู่แล้ว กฎ 26) → ตรรกะปุ่มของ portal (กฎ 26, 31) ไม่เปลี่ยน
    (c) `POST /affiliate/me/withdrawals` (`validateWithdrawalStep` ใต้ lock เดิม ตำแหน่งเดิมในกฎ 5): `net_amount > maximumNetFor` ของ `payout_info` ที่อ่านใต้ lock → 400
        `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` ข้อความ `` `Maximum net withdrawal for this destination is ${max}` ``
    (d) approve (`validateApprovableStep` ใต้สอง lock ก่อนเขียนใดๆ — แบบ "ตรวจก่อน เขียนทีหลัง"): ปลายทางที่จะโอน = `payout.destination` ถ้ามีแล้ว (กฎ 8) ไม่งั้น `payout_info` ปัจจุบัน;
        `net_amount > maximumNetFor(ปลายทางนั้น.account_type)` (`MathBN`) → 400 `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` ข้อความ `PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX` (ค่าคงที่ใหม่ใน
        `modules/affiliate/errors.ts`, เช่น `"Net amount exceeds the transfer limit of this destination: "`) + เพดาน; payout คง `requested`, `destination`/`approved_*` ไม่เปลี่ยน, ไม่เรียก Xendit;
        ตรวจหลัง `AFFILIATE_NOT_ACTIVE` และ `AFFILIATE_PAYOUT_INFO_REQUIRED` — กรณีจริง: ขอถอน ฿1,000,000 ตอนเป็น PromptPay แล้วแอดมินเปลี่ยน `payout_info` เป็นธนาคารก่อนอนุมัติ
        → แอดมิน Reject หรือเปลี่ยนกลับเป็น PromptPay; resend/apply/resolve ไม่ตรวจ (ส่ง body เดิมของ payout ที่ผ่านการตรวจตอน approve แล้ว — ถ้า Xendit ปฏิเสธใช้ทางเดิมของกฎ 11, 14, 16b)
    (e) admin: `PAYOUT_ACTION_ERROR_MESSAGES` เพิ่ม `{ code: AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM, message: PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX, prefix: true }` + `PAYOUT_ERROR_KEYS` →
        i18n `payouts.errors.aboveMaximum` en/th ที่แทรกเพดานแบบเงินผ่าน `{{amount}}` (ตั้งแต่ XP-N15 กฎ 38(a) — เดิม `{{code}}` เลขดิบ "700000") และบอกให้ Reject หรือเปลี่ยนข้อมูลรับเงิน; ไม่แสดงเพดานที่อื่นใน admin
    (f) portal: ข้อความ notice `above_maximum` (`withdrawNoticeMessage` — การ์ดและ dialog) บอกเพดาน: "ยอดสุทธิเกินเพดานการโอนต่อครั้งของบัญชีนี้ (สูงสุด <`formatMoney(maximum_net)`>)
        กรุณาติดต่อร้าน" — ใช้ `maximum_net` จาก API ไม่คำนวณ/ไม่ hard-code ตัวเลข; `WITHDRAW_ERROR_MESSAGES.above_maximum` (error จาก POST) คงเดิมไม่มีตัวเลข (เมื่อ notice แสดง error คู่ถูกซ่อน
        ตามกฎ 33(a)); `data-reason`/testid เดิม
    (g) mock `tools/xendit-mock`: `POST /v3/payouts` ที่ `destination_amount` (สตางค์) เกินเพดานตาม `recipient.account_details.routing_type_1` (`SWIFT` 70,000,000 / `MOBILE_NO`,`NATIONAL_ID`
        200,000,000) → 400 `INVALID_VALUE_ERROR` ข้อความของ `Http400InvalidValueError_AmountTooHigh` (OpenAPI v3 ที่ดึง 2026-12-19) และไม่บันทึก payout; ตรวจหลัง validate เดิม ก่อนหา key ซ้ำ —
        ~~XP-11 ยืนยันแบบจริง (sync 400 หรือ `FAILED` + `DESTINATION_MAXIMUM_LIMIT`)~~ **XP-11 ยืนยันแล้ว 2026-12-21: sync 400 `INVALID_VALUE_ERROR` ข้อความเดียวกับ mock** (ผลค้นคว้า (9))
        → mock ตรงของจริง ไม่ต้องแก้; โค้ดถือเป็นถาวรตามกฎ 11 (ทาง `FAILED` → `failed` ของกฎ 14 ยังคงไว้เผื่อ Xendit เปลี่ยน)
    ทางที่ไม่เลือก: เพดานเดียว 700,000 ทุกปลายทาง (ง่ายกว่า แต่ตัดยอด PromptPay 700,000–2,000,000 ที่ Xendit รับได้)
38. (XP-N15, qa #894 N1/N2 — owner สั่ง 2026-12-20) การแสดงผลของข้อความเพดานและข้อความ error ของ portal:
    (a) admin: toast `payouts.errors.aboveMaximum` แสดงเพดานด้วย `getLocaleAmount(castNumber(เพดาน), "thb")` จาก `@medusajs/dashboard/lib` (ตัวเดียวกับเงินในตาราง Payouts — ADR-018)
        ไม่ใช่เลขดิบจากข้อความ backend: `payoutActionErrorMessage` แปลงเฉพาะรหัส `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` แล้วส่งเป็น `{{amount}}`; ข้อความ en/th ไม่มีหน่วยซ้ำ
        ("THB"/"บาท") เพราะ formatter มีสัญลักษณ์แล้ว (เช่น "฿700,000.00" ตาม locale ของเครื่องแอดมิน); รหัสอื่นใช้ `{{code}}` เดิม
    (b) portal: ข้อความใน `WITHDRAW_ERROR_MESSAGES` ไม่ถูกตัดบรรทัดกลางคำที่ 375 — พจนานุกรมตัดคำของ browser แยก "ตรวจ / สอบ" ของ `amount_changed` (และ "ภาย / หลัง" ของ `unavailable`)
        → ใส่ U+2060 WORD JOINER ระหว่างพยางค์ (`messages.ts` เขียนเป็น escape `\u2060` ไม่ใส่อักขระดิบ); ข้อความที่อ่านได้ตามกฎ 35 ไม่เปลี่ยน (ไม่มีคำว่า "ยืนยัน")
        ไม่แก้ `src/components/ui/*` (ADR-030, spec 09 กฎ 2–3) · ทางที่ไม่เลือก: ครอบคำด้วย `<span>` `whitespace-nowrap` (ข้อความเป็นสตริง ต้องเปลี่ยนชนิดเป็น JSX ทั้งตาราง)
        และเปลี่ยนถ้อยคำ (ขัดกฎ 35)
    (c) (XP-N38 — r66, qa #974) เหตุผลของแถว `failed` (`payoutFailureMessage` ใน `messages.ts` → `affiliate-payout-failure` ของ `/affiliate/payouts`) ไม่ถูกตัดกลางคำ/วลีที่ < 640px
        (qa พบ "ถูก / ต้อง" และ "ติดต่อ / ร้าน" ที่ 320/375 หลัง XP-N34 ให้คอลัมน์สถานะแคบ) → ใช้ค่าคงที่ `WJ` (U+2060) เดิมของไฟล์ผูก "ถูก+ต้อง", "ติดต่อ+ร้าน" ของ
        "ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน" และพยางค์ของคำใน "โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้" ที่ builder วัดแล้วถูกตัดกลางคำ (บันทึกคำที่วัดใน evidence);
        ข้อความที่อ่านได้ (ตัด U+2060 ออก) เท่าเดิมทุกตัวอักษร · ช่องว่างระหว่างวลี (หลัง "ถูกต้อง") ยังตัดบรรทัดได้ · ไม่แก้ `page.tsx`/class ของคอลัมน์ (XP-N34 คงเดิม) ·
        ทางที่ไม่เลือก: `whitespace-nowrap` ทั้งข้อความ (ล้นคอลัมน์ที่ 320 — ขัด AC-473 (2))
    (d) (XP-N39 — r67, review #997) test ของข้อความที่**ไม่มี** U+2060 โดยตั้งใจ (`REJECTED_BY_CHANNEL` — builder XP-N38 วัดแล้วไม่ตัดกลางคำ) เทียบค่าดิบด้วย `toBe` ตรง
        (ไม่ตัด U+2060 ก่อนเทียบ) — WJ ที่หลุดเข้าข้อความนี้ต้องทำให้ test ล้ม; ข้อความที่มี WJ (`INVALID_DESTINATION`/`ACCOUNT_NAME_MISMATCH`) คงเทียบหลังตัดตาม (c)
39. (XP-N16, Xendit test mode จริง 2026-12-20 — หัวข้อผลค้นคว้า; owner สั่ง 2026-12-20) routing ของ PromptPay และ log ของ error จาก Xendit:
    (a) `toXenditPayoutRequest` (`request.ts`): `MOBILE_NO`/`NATIONAL_ID` → `account_number` = `routing_value_1` = เลขปลายทางที่ตัด `-`/ช่องว่าง (แบบ `normalizeAccountNumber`) ต้องเป็นตัวเลขล้วน
        ไม่งั้น throw `invalid_request` ก่อนยิง (ข้อความไม่มีค่า — กฎ 17); ลบค่าคงที่ `"TH_PROMPTPAY"` (นั่นคือ `channel_code` ของ `payouts_channels` ไม่ใช่ routing value); ธนาคารไม่เปลี่ยน (`SWIFT`)
    (b) log `xendit_payout_<create|get>_failed` เพิ่ม `errors=<JSON>` จาก `errors[]` ของ response ที่ไม่ใช่ 2xx เมื่อเป็น array — ข้อยกเว้นเดียวของ "ไม่ log body" ในกฎ 17: แต่ละข้อที่ไม่ใช่ string,
        มีเลขยาว ≥ 6 หลัก (นับข้าม `-`/ช่องว่าง), มี `@` หรือมีอักขระนอก ASCII ที่พิมพ์ได้ (เช่น ชื่อไทย) → `"[redacted]"`; ตัดข้อละ ≤ 200 ตัว และไม่เกิน 5 ข้อ; ไม่ใส่ใน error message
        (ไปถึง admin/workflow) — ให้ ops เห็นเหตุของ 400 โดยไม่ต้องเปิด dashboard Xendit
    (c) mock `tools/xendit-mock`: `routing_type_1` `MOBILE_NO`/`NATIONAL_ID` → `routing_value_1` ไม่ใช่ตัวเลขล้วน → 400 `API_VALIDATION_ERROR` `errors: ["<routing_type_1> routing value must contain only digits"]`;
        ตัวเลขแต่ไม่เท่า `account_number` → `errors` ข้อความ mismatch ของหัวข้อผลค้นคว้า; error validation อื่นของ mock คืน `errors[]` เป็น string อ้างชื่อ field (ไม่มีค่าที่ส่ง); **ไม่**บังคับ address
        (ข้อความของ `NATIONAL_ID` ยืนยันจากของจริงเฉพาะทางสำเร็จ — ข้อความ error ใช้รูปแบบเดียวกับ `MOBILE_NO`)
    ทางที่ไม่เลือก: log `errors[]` ทั้งก้อนไม่กรอง (ขัดกฎ 17 ถ้า Xendit ใส่ค่าที่ส่งมาในอนาคต) · เติม address จำลอง (ขัดข้อเท็จจริง/KYC — spec 13)
40. (spec 13 — planner 2026-12-20) ข้อมูลผู้รับเงิน/KYC เป็นเงื่อนไขของการโอน: Xendit บังคับ `recipient.address.city` + `street_line_1`
    (หัวข้อผลค้นคว้า 2026-12-20 (1)) → (a) ความพร้อมถอน (กฎ 5, 6 `payout_ready`, 9) = spec 13 กฎ 7–8 (บัญชีใน profile ตามกฎ 42 + แอดมิน verified — spec 13 กฎ 20); (b) snapshot `destination` (กฎ 8)
    มี `recipient` ตาม spec 13 กฎ 9; (c) `toXenditPayoutRequest` (กฎ 11) ใช้ชื่อ/ที่อยู่ตาม spec 13 กฎ 10 — เลิกแยกชื่อจาก `account_name`; (d) PII ตามกฎ 17 ขยายด้วย spec 13 กฎ 13;
    (e) **ประตูก่อน merge เข้า develop (owner 2026-12-20 Q-KYC-0 = ใช่)** ตามกฎ 21
41. (XP-N17/N18 — owner 2026-12-20 Q-KYC-3 = ข) **ตัด PromptPay ออกจากปลายทางการถอนของ affiliate — รับเงินผ่านบัญชีธนาคารอย่างเดียว**
    (ขอบเขต = ปลายทางรับเงิน/`payout_info`/Xendit เท่านั้น; **PromptPay ของ checkout ลูกค้า (Stripe — spec 06, ADR-007, `lib/constants.tsx`, `pp_stripe-promptpay_stripe`) คงอยู่ ไม่แตะ**):
    (a) `PAYOUT_ACCOUNT_TYPES` = `["BANK_ACCOUNT"]`; validator admin `payout_info` รับ `account_type` ไม่มี หรือ `"BANK_ACCOUNT"` เท่านั้น (`MOBILE_NO`/`NATIONAL_ID` → 400 `invalid_data`);
        `isXenditPayoutReady` ของ `payout_info` ที่ `account_type` อื่น → false; ลบ `isPromptPayMobile` และแขนง PromptPay ของ `isAccountNumberOfType` (คง `isThaiNationalId` — spec 13 ใช้)
    (b) `toXenditPayoutRequest`: `routingOf` เหลือแขนง `BANK_ACCOUNT` (SWIFT); ลบ routing PromptPay ของกฎ 39 (XP-N16) — ส่วน log `errors[]` ของกฎ 39 คงเดิม; destination ชนิดอื่น → `invalid_request` (ถาวร)
    (c) `limits.ts`: เพดานเดียว `"700000"` (`maximumNetFor` คืนค่าเดียวหรือแทนด้วยค่าคงที่ — builder เลือก, ไม่มี `"2000000"` ใน `apps/backend/src`); `maximum_net` ของ withdrawable = `"700000"` เสมอ;
        กฎ 37(a)(b)(d) ส่วน "ตามชนิดปลายทาง" ถูกแทน (ข้อความ notice/ toast ของกฎ 37(e)(f), 38 คงเดิม)
    (d) portal: `destination_hint.label` = ชื่อธนาคารเท่านั้น (ลบป้าย "พร้อมเพย์" ของกฎ 6 ใน `workflows/affiliate/affiliate-withdrawal.ts`); admin: drawer ข้อมูลรับเงินลบ `Select` `affiliate-payout-info-account-type` (เหลือธนาคาร),
        `destinationLabel` ลบแขนง PromptPay (กฎ 34 คง U+00A0), i18n key ของ PromptPay ลบทั้ง en/th
    (e) mock `tools/xendit-mock`: ลบเพดาน/การตรวจที่ใช้กับ `MOBILE_NO`/`NATIONAL_ID` เท่านั้น; `routing_type_1` อื่นนอก `SWIFT` → 400 `API_VALIDATION_ERROR` (`errors` string ตามกฎ 39)
        — เป็นด่านกันโค้ดของเราส่ง PromptPay หลุด ไม่ใช่พฤติกรรมของ Xendit (comment ในไฟล์บอกไว้)
    (f) test/fixture/e2e ที่ใช้ปลายทาง PromptPay (ไฟล์ครบตามแถว XP-N17/N18 — grep 2026-12-20 ที่ head `25ff1569`; AC-376 ข้อ PromptPay, AC-385, AC-390, AC-403 (1), AC-408, AC-412–AC-414
        ข้อ PromptPay, AC-416 ข้อ routing): ลบเคส PromptPay หรือเปลี่ยนเป็นเคส "ส่ง PromptPay ได้ 400/ไม่พร้อม"; AC เดิมอ่านโดยตัดข้อย่อย PromptPay ออก (ไม่แก้ถ้อยคำเดิม — อ้างกฎนี้);
        fixture `th-payout-channels.json` (ข้อมูลจริงของ Xendit มี `TH_PROMPTPAY`) คงเดิม
    (g) ข้อมูลเดิม: ยังไม่ go-live ไม่มีข้อมูลจริง → ไม่มี data migration; DB ในเครื่อง/ทดสอบที่ `payout_info` เป็น PromptPay = ไม่พร้อมโอน (แอดมินกรอกบัญชีธนาคารใหม่);
        payout `requested` ที่ `destination` เป็น PromptPay → approve ได้ `invalid_request` แล้วกลับ `requested` → แอดมิน Reject; ไม่เพิ่ม runbook
    กฎที่ถูกแทน: คำตัดสิน owner ข้อ 9 (Q-XP-5), กฎ 6 (ป้าย "พร้อมเพย์"), กฎ 7 (แขนง `MOBILE_NO`/`NATIONAL_ID`), กฎ 37 ส่วนเพดาน PromptPay 2,000,000 (a, b, d, g), กฎ 39 ส่วน routing PromptPay;
    หัวข้อผลค้นคว้าเรื่อง PromptPay คงไว้เป็นประวัติ
42. (spec 13 KYC-5a/5b/10 — owner 2026-12-20 รอบสอง: บัญชีธนาคารย้ายเข้า `AffiliatePayeeProfile` และลบ `Affiliate.payout_info`; แอดมินแก้ไม่ได้ Q-KYC-11 = ข) **ที่เก็บบัญชีปลายทาง**:
    (a) แหล่งบัญชี = field `bank_code`, `bank_account_number`, `bank_account_name` ของ profile (spec 13 กฎ 5); เงื่อนไขความพร้อมของบัญชี = กฎ 7/41 เดิม (ฟังก์ชันเดียวกัน รับก้อนจาก profile)
        และความพร้อมถอนทั้งหมด = spec 13 กฎ 7–8 (`missing` ว่าง รวม `verified`)
    (b) แทนที่ในกฎเดิม (ข้อความเดิมคงไว้เป็นประวัติ อ่านแทนตามนี้ตั้งแต่ KYC-5a): กฎ 5 "`payout_info` พร้อม" → spec 13 กฎ 8 · กฎ 6 `destination_hint` → ชื่อธนาคาร + 4 ตัวท้ายของ
        `bank_account_number`, `payout_ready` → spec 13 กฎ 8 · กฎ 7 → เงื่อนไขบัญชีของก้อน `bank` · กฎ 8–9 snapshot `destination` = `{ account_type: "BANK_ACCOUNT", bank_code, account_number:
        bank_account_number, account_name: bank_account_name, recipient }` จาก profile ใต้สอง lock (spec 13 กฎ 9) · กฎ 17 ที่อยู่ของเลขบัญชีเต็ม = profile + route admin payee (spec 13 กฎ 13) ·
        กฎ 23 (แทนที่ทั้งก้อนของ `payout_info`) → ไม่มีแล้วหลัง KYC-10b; ก้อน `bank`/`address` ของ profile แทนที่ทั้งก้อน (spec 13 กฎ 4–5) · กฎ 30 `destination_preview` จาก profile;
        drawer ข้อมูลรับเงิน → drawer "Payee profile" อ่านอย่างเดียว (spec 13 KYC-7a) · กฎ 36(a) `payout_info.bank_code` → `bank_code` ของ profile · กฎ 41(a) validator admin ของ `payout_info` ถูกลบ
        (ส่ง key นี้ → 400 strict — spec 13 กฎ 22)
    (c) ทาง manual (spec 05): แอดมินอ่านบัญชีจาก drawer "Payee profile" (เลขเต็ม) — การสร้าง/mark paid ของ payout manual ไม่เปลี่ยน
    (d) AC เดิมของ spec นี้ที่ตั้ง `payout_info` ผ่าน admin API เพื่อเตรียมข้อมูล (AC-376, 378, 380–388, 394–397, 399–404, 407–416, 427) อ่านเป็น "สร้าง profile ครบ + verified ผ่าน helper"
        (spec 13 AC-421 = KYC-5a/5b, AC-431 = KYC-5c) โดยไม่แก้ถ้อยคำเดิม; ข้อย่อยที่ทดสอบ validator/การแทนที่ของ `payout_info` เอง (AC-376 ข้อ validator, AC-385 drawer, AC-390, AC-427 ข้อ validator/drawer)
        ถูกแทนด้วย spec 13 AC-418/AC-419 (validator ของ `bank`) และ AC-433 (ไม่มี `payout_info`) — test ของข้อย่อยเหล่านั้นลบใน KYC-10a (UI/e2e) / KYC-10b (backend/integration)
    (e) ลำดับ: KYC-5a เปลี่ยนการอ่าน (ยังไม่ลบคอลัมน์) + KYC-5b (integration ที่เหลือ) + KYC-5c (e2e) เป็น stack/train เดียว → KYC-10a ถอด drawer admin (backend ยังรับ key) →
        KYC-10b ลบคอลัมน์/validator — แต่ละขั้น CI เขียวโดยลำพัง
    (f) ชื่อที่คงไว้ไม่ rename (session หลัก 2026-12-20): `has_payout_info`, `AFFILIATE_PAYOUT_INFO_REQUIRED`/`payout_info_required`, notice reason `"payout_info"`, i18n `payouts.errors.payoutInfoRequired`/`payoutInfoLoad` (spec 13 กฎ 22)
    ทางที่ไม่เลือก: คง `payout_info` เป็นที่เก็บบัญชีคู่กับ profile (ฉบับแรกของ spec 13 — ต้องดูแลสองที่และแอดมินแก้ได้ ขัด Q-KYC-11)
43. (XP-N19/N20/N22/N23 — owner 2026-12-20 Q-KYC-17 = หักภาษี ณ ที่จ่ายในระบบ อัตราตั้งค่าได้; **ประตูก่อน go-live ไม่ใช่ก่อน merge เข้า develop**) **หักภาษี ณ ที่จ่าย (WHT)**:
    (a) ค่าตั้ง `affiliate_setting.withdrawal_wht_rate` (เปอร์เซ็นต์) แก้ผ่าน `POST /admin/affiliate/settings` เดิม (workflow `update-affiliate-settings` + lock เดิม): string ทศนิยม ≤ 2 ตำแหน่ง, `0 ≤ ค่า ≤ 35`
        (`MathBN`) ไม่งั้น 400 `invalid_data` ค่าเดิมไม่เปลี่ยน; validator `AdminUpdateAffiliateSettings` (`api/admin/affiliate/validators.ts:186-192` ตอนนี้บังคับ `withdrawal_fee` + `.strict()`)
        เปลี่ยนเป็น **`withdrawal_fee` และ `withdrawal_wht_rate` ไม่บังคับทั้งคู่** (ยัง `.strict()`) — ช่องที่ไม่ส่งคงค่าเดิม (upsert แก้เฉพาะ key ที่ส่ง), body ไม่มีทั้งสอง key → 400 `invalid_data`;
        GET settings คืนทั้งสองค่า; `"0"` ได้ (นักบัญชีจัดการนอกระบบ); ไม่มีแถว/`null` = **ยังไม่ตั้ง** → `GET /affiliate/me/withdrawable` `enabled=false`,
        `POST /affiliate/me/withdrawals` 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE` (แบบค่าธรรมเนียม — กฎ 22) และ `POST /admin/affiliate/payouts` (manual) 400 `AFFILIATE_WHT_RATE_REQUIRED` (code ใหม่)
    (b) สูตร (MathBN ทุกจุด): `wht_amount = ปัดลงเป็นสตางค์(amount × rate ÷ 100)` (ROUND_DOWN ที่ 2 ตำแหน่ง — ไม่ใช้ float); xendit: `net_amount = amount − wht_amount − fee`; manual:
        `net_amount = amount − wht_amount` (manual ไม่มีค่าธรรมเนียม — ตั้งแต่ XP-N19 manual มี `net_amount` ด้วย) — `amount` คือยอดค่าคอมก่อนหัก (กฎ 3 เดิม)
    (c) ขั้นต่ำ/เพดาน: ขั้นต่ำ ฿500 ยังคิดจาก `amount` (กฎ 4 เดิม) **และ** `net_amount > 0` ไม่งั้น 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM` (manual: 400 code เดิมของ Q8 "Nothing to pay");
        เพดาน 700,000 (กฎ 37/41) คิดจาก `net_amount` (ยอดที่โอนจริง) ตามเดิม; request ของ Xendit ใช้ `net_amount` ตามเดิม (กฎ 11 ไม่เปลี่ยน);
        `GET /affiliate/me/withdrawable` ที่ `net_amount ≤ 0` ถือว่ายังถอนไม่ได้ → `net_amount = null` ตามกฎ 25a (owner 2026-12-21 Q1)
    (d) snapshot: `wht_rate`/`wht_amount` บันทึกตอนสร้าง payout (ขอถอนใต้ lock `affiliate-payout:<affiliate_id>`, draft manual ใต้ lock เดิม) — เปลี่ยนอัตราภายหลังไม่กระทบ payout ที่สร้างแล้ว;
        `POST /affiliate/me/withdrawals` รับ `expected_wht_amount` (บังคับ, string) เทียบ `MathBN.eq` แบบ `expected_fee` → ไม่ตรง 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED` (กฎ 5)
        — storefront ส่ง field นี้ใน XP-N20 จึง **XP-N19 + XP-N20 + XP-N22 + XP-N23 เป็น stack/train เดียว merge พร้อมกัน** (session หลักเลือก — review #902);
        mark paid ของ draft manual ที่ไม่มี snapshot (สร้างก่อน XP-N19) → 400 `AFFILIATE_WHT_RATE_REQUIRED` (แอดมิน cancel แล้วสร้างใหม่ — ยังไม่ go-live ไม่มีข้อมูลจริง)
    (e) `wht_payee` = snapshot จาก profile (spec 13) ตอนสร้าง payout (ชื่อ, `tax_id`, ที่อยู่) — profile ครบและ verified อยู่แล้วตาม spec 13 กฎ 8/25; ใช้เฉพาะ export (กฎ 44) ไม่อยู่ใน response อื่น/log
    (f) แสดงผล: withdrawable เพิ่ม `wht_rate`, `wht_amount` (string); portal การ์ด + dialog ยืนยันมีบรรทัด "ภาษีหัก ณ ที่จ่าย <rate>%" `affiliate-withdraw-wht` ระหว่างยอดถอนกับค่าธรรมเนียม; แถว payout ของ portal
        เพิ่ม field `wht_amount` และแสดง "ภาษีหัก ณ ที่จ่าย" `affiliate-payout-wht` เมื่อไม่ใช่ null (xendit: ภาษี · ค่าธรรมเนียม · เข้าบัญชี; manual: ภาษี · เข้าบัญชี — review #943); admin: ส่วนค่าธรรมเนียมเดิมเพิ่มช่องอัตรา (`affiliate-withdrawal-wht-rate`), ตาราง Payouts บรรทัดย่อยภาษีใต้ยอด (แบบ fee — คำตัดสิน owner ข้อ 10), prompt Approve และ Mark paid
        แสดงภาษี + ยอดสุทธิ (เงินด้วย `getLocaleAmount`);
        (owner 2026-12-21) ยอดถึงขั้นต่ำแต่ภาษี + ค่าธรรมเนียม ≥ ยอด (withdrawable คืน `net_amount: null`) → ถือว่ายังถอนไม่ได้: การ์ดไม่แสดงยอดติดลบ ไม่มีปุ่มถอน
        และแสดงเหตุผล "หลังหักภาษี ณ ที่จ่ายและค่าธรรมเนียมแล้วไม่เหลือยอดให้โอน" (`affiliate-withdraw-notice` `data-reason="no_net"`, ข้อความ testid `affiliate-withdraw-no-net`;
        ใน dialog `affiliate-withdraw-confirm-no-net`)
    (g) `check:go-live` FAIL เมื่อ `withdrawal_wht_rate` ยังไม่ตั้ง (ทุกกรณี — manual ก็ใช้); `production.md` go-live checklist ข้อ "ตั้งอัตราหักภาษี ณ ที่จ่ายตามที่นักบัญชียืนยัน"
    (h) ไม่ทำ: อัตราก้าวหน้าต่อคนต่อปี (ม.50(1)) — backlog ถ้านักบัญชียืนยันว่าต้องใช้; ออกเอกสาร 50 ทวิ เป็น PDF ในระบบ (ใช้ export กฎ 44 ให้นักบัญชี)
        — (owner 2026-12-21) ถ้า Q-XP-11 ตอบว่าต้องหักแบบก้าวหน้า ม.50(1) → backlog นี้ขึ้นเป็น task แก้สูตรกฎ 43 และ**การถอนทั้งหมด (xendit + manual) รอ go-live จน task นั้น merge** (กฎ 45h)
    · หมายเหตุถามนักบัญชี (ไม่ block การ build XP-N19..N23): หัก 3% เหมาได้ไหม, ยื่น ภ.ง.ด.1 หรือ ภ.ง.ด.3, ยอดน้อยต้องหักไหม — spec 13 หัวข้อ Open questions
        (หมายเหตุถึงนักบัญชีข้อ (1)–(2)); ข้อ ภ.ง.ด.1/3 + อัตรา + การปัดเศษ = Q-XP-11/Q-XP-16 ท้าย spec นี้ (block XP-N24 และ go-live — owner 2026-12-21)
44. (XP-N21 — Q-KYC-17) **export รายการจ่ายสำหรับ ภ.ง.ด./50 ทวิ**: `GET /admin/affiliate/payouts/wht-export?paid_from=&paid_to=` (admin auth; วันที่ ISO มี offset แบบ AF-N7 กฎ 60, ช่วง ≤ 366 วัน,
    ผิด → 400 `invalid_data`) → `text/csv; charset=utf-8` มี BOM (เปิดใน Excel ภาษาไทยได้), `Content-Disposition: attachment; filename="affiliate-wht-<from>-<to>.csv"` (`YYYYMMDD` วันที่ไทย; `<to>` = **วันสุดท้ายที่รวม** = วันที่ไทยของ `paid_to − 1 ms` เช่น เลือก พ.ย. `[1 พ.ย., 1 ธ.ค.)` → `affiliate-wht-20261101-20261130.csv` — owner 2026-12-21), `Cache-Control: no-store`;
    แถว = payout ที่ `paid_at` อยู่ในช่วง `[paid_from, paid_to)` และสถานะ **`paid` เท่านั้น** (owner 2026-12-21 ตัด `reversed` ออก; คอลัมน์ `status` คงไว้เพื่อความเข้ากันได้ของรูปไฟล์ — ค่าเป็น `paid` เสมอ) เรียง `paid_at, id`; คอลัมน์: `payout_id`, `method`, `status`, `paid_at` (เวลาไทย `YYYY-MM-DD HH:mm:ss` ปี ค.ศ. — owner 2026-12-21), `first_name`, `last_name`,
    `tax_id` (เต็ม), `address` (ต่อ 5 ช่องของ `wht_payee`), `amount`, `wht_rate`, `wht_amount`, `fee`, `net_amount` — จาก snapshot ของ payout (ไม่อ่าน profile สด); แถวที่ไม่มี snapshot (ก่อน XP-N19)
    ช่อง `wht_*`/ตัวตนว่าง; สร้างเป็น stream ใน response **ไม่เก็บไฟล์ใน File Module** (PII); body ไม่ลง log/ops alert (spec 13 กฎ 13);
    รูปแบบ **RFC 4180**: ทุกช่องครอบ `"` และ `"` ในค่าเป็น `""`, แยกบรรทัดด้วย CRLF (ที่อยู่มีจุลภาค/ขึ้นบรรทัดได้); **กัน CSV injection เฉพาะคอลัมน์ข้อความ** (`payout_id`, `method`, `status`,
    `first_name`, `last_name`, `tax_id`, `address`): ค่าที่ขึ้นต้นด้วย `=`, `+`, `-`, `@`, tab (`\t`) หรือ CR (`\r`) ใส่ `'` นำหน้า; คอลัมน์ตัวเลข/วันที่ไม่แตะ;
    admin UI: ปุ่ม "Export WHT" ใน `action` ของตาราง Payouts → `FocusModal` เลือกช่วงด้วย `DatePicker` (ADR-018) → ดาวน์โหลด; กันกดซ้ำ
45. (XP-N24 — owner 2026-12-21 "export แล้ว import เข้า RD Prep ได้เลย"; ADR-054 accepted owner 2026-12-21) **ไฟล์สำหรับโอนย้ายเข้า RD Prep**: `GET /admin/affiliate/payouts/wht-export/rdprep?tax_month=YYYY-MM`
    (admin auth; `tax_month` = เดือนภาษีแบบ ค.ศ. เดือน 01–12 ตามเวลาไทย; ผิด/ขาด/มี key อื่น → 400 `invalid_data`) — CSV ของกฎ 44 คงเดิม (สำหรับนักบัญชี/50 ทวิ)
    · **แบบเดียว (owner 2026-12-21)**: รอนักบัญชีตอบ Q-XP-11 เป็นลายลักษณ์อักษร แล้ว implement เฉพาะแบบที่ยืนยัน — ไม่มี param `form` และไม่มีตัวเลือกแบบใน UI;
      แบบ (`pnd1`/`pnd3`) เป็นค่าคงที่ในโค้ด ไม่ใช่ setting · **XP-N24 เริ่ม build ไม่ได้จนกว่า Q-XP-11 ตอบ** และก่อนส่ง builder planner แก้กฎนี้ให้เหลือทางเดียว (ลบทางที่ไม่ใช้ในรายการอ้างอิงช่อง 1 ของ 45d)
    (a) แหล่งรูปแบบ: เมนู "โอนย้ายข้อมูล" ของ RD Prep รับ text file แบ่งข้อมูลด้วยสัญลักษณ์ `|` แล้วให้ผู้ใช้ลากจับคู่คอลัมน์กับช่องของแบบ (จำการจับคู่ไว้ใช้เดือนถัดไป)
        และเลือกรูปแบบวันที่ (พ.ศ./ค.ศ. + `dd/mm/yyyy`) — ไม่มีเอกสารทางการของกรมฯ ที่กำหนดลำดับคอลัมน์ของไฟล์นำเข้า RD Prep (ADR-054 ผลค้นคว้า);
        ชนิดค่า/ความยาว/รหัสอ้างจาก "รูปแบบข้อมูล (FORMAT กลาง)" Version 2.0 ปรับปรุง 16/06/2568 ของ ภ.ง.ด.1 และ ภ.ง.ด.3 (ส่วน DETAIL)
    (b) ไฟล์: `text/plain; charset=utf-8` **ไม่มี BOM**, ไม่มีแถวหัว, 1 แถว = 1 payout, คั่นด้วย `|` (ไม่มี `|` หัว/ท้ายแถว), แยกบรรทัดด้วย CRLF, ไม่ครอบ `"`;
        `Content-Disposition: attachment; filename="affiliate-wht-<pnd1|pnd3 ตามแบบที่ยืนยัน>-<YYYY>-<MM>.txt"`, `Cache-Control: no-store`; stream ทีละ batch แบบกฎ 44
        (ใช้ของ `src/modules/affiliate/utils/wht-export.ts` (#946) ร่วม — **ห้าม copy**: refactor `streamWhtExport` ซึ่งตอนนี้เขียน BOM + header CSV + `toCsvLine` ตายตัว
        ให้รับ prefix (BOM/header) และ serializer ต่อแถวเป็น parameter โดย CSV ของกฎ 44 ส่งค่าเดิม (AC-441 ต้องผ่านโดยไม่แก้) และ export `thaiParts` (ตอนนี้ไม่ได้ export) ใช้กับเวลาไทย; `WHT_EXPORT_BATCH` ใช้ตามเดิม),
        ไม่เก็บไฟล์ใน File Module, body ไม่ลง log (เหมือนกฎ 44)
    (c) แถว = payout สถานะ `paid` ที่ `paid_at` (เวลาไทย) อยู่ในเดือนภาษี เรียง `paid_at, id`; มีแถว `paid` ในเดือนที่ snapshot `wht_payee`/`wht_rate`/`wht_amount` เป็น null
        **หรือ** ช่องบังคับใน `wht_payee` (`tax_id`, `first_name`, `district`, `province`, `postal_code` — `WhtPayee` ทุก key nullable) ว่าง/null
        → 409 `AFFILIATE_WHT_SNAPSHOT_MISSING` (body มี `payout_ids` ของทุกแถวที่ขาด) ไม่ส่งไฟล์ครึ่งๆ — ตรวจทั้งเดือนก่อนส่ง header (ไม่ใช่ระหว่าง stream); ไม่มีแถว → 200 body ว่าง
    (d) คอลัมน์ (17 ช่อง ตามลำดับ; 1–11 ตรงลำดับหน้าจับคู่ ภ.ง.ด.1 ของ RD Prep 0–10 ตามคู่มือ ม.บูรพา — ADR-054; ยืนยันด้วยการลองนำเข้าตามกฎ 45h):
        1 ประเภทเงินได้ = ค่าคงที่ตามแบบที่นักบัญชียืนยันใน Q-XP-11 (รายการอ้างอิงด้านล่าง — implement ทางเดียว) ·
        2 ลำดับที่ (1..n ต่อไฟล์) · 3 `tax_id` (13 หลัก) · 4 คำนำหน้าชื่อ = `-` (FORMAT กลาง: "กรณีไม่มีให้ใส่ขีด") · 5 `first_name` · 6 ชื่อกลาง = ว่าง ·
        7 `last_name` · 8 วันที่จ่าย `dd/mm/yyyy` ปี พ.ศ. (ค.ศ. + 543) ของ `paid_at` เวลาไทย · 9 `amount` · 10 `wht_amount` · 11 เงื่อนไขการหัก = `1` (หัก ณ ที่จ่าย) ·
        12 `wht_rate` · 13 `address_line` · 14 `subdistrict` · 15 `district` · 16 `province` · 17 `postal_code`
        อ้างอิงช่อง 1 ตามคำตอบ Q-XP-11 (ภาคผนวก — ไม่ใช่ตัวเลือกใน runtime; อ้าง FORMAT กลาง V2.0 ส่วน DETAIL):
        (ก) 40(2) หักตาม ม.50(1) อัตราก้าวหน้า → `pnd1`, รหัส INC_TYPE_PND `4` ("40(2) ผู้รับอยู่ในประเทศไทย") — สูตรอัตราเดียวของกฎ 43 ผิด → task แก้สูตร + การถอนรอ go-live (45h ข้อ 2) ·
        (ข) เงินได้ ม.40(1) ที่ได้รับอนุมัติจากกรมสรรพากรให้หักอัตราร้อยละ 3 (รหัส `2` — แบบ ภ.ง.ด.1 ฉบับจริงข้อ 2; FORMAT กลางช่อง 13 เขียนย่อว่า "40(2)ร้อยละ3" ซึ่งคลาดเคลื่อน)
            ถ้านักบัญชียืนยันว่าค่าคอมเข้าข่าย 40(1) และร้านมีหนังสืออนุมัติ → `pnd1`, รหัส `2` — สูตรกฎ 43 เดิม ·
        (ค) 40(8) ค่าบริการ หักเหมา 3% → `pnd3`, ข้อความประเภทเงินได้ตามที่นักบัญชีกำหนด (Q-XP-12) — **ไม่ใช้ `ค่านายหน้า`** (ค่านายหน้า = 40(2) ซึ่งยื่น ภ.ง.ด.1) — สูตรกฎ 43 เดิม
    (e) เงิน/อัตรา: string ทศนิยม 2 ตำแหน่งตายตัวจาก `raw_*` ผ่าน `MathBN` (ไม่ผ่าน `Number`/float, ไม่มีตัวคั่นหลักพัน เช่น `1000.00`, `3.00`);
        ทุกค่ามาจาก snapshot ของ payout (ไม่อ่าน profile สด); การปัดเศษของ `wht_amount` ตามกฎ 43b จนกว่า Q-XP-16 ตอบ (formatter ไม่ปัดซ้ำ)
    (f) ข้อความ: แทน `|`, CR, LF, tab ด้วยช่องว่าง 1 ตัวแล้ว trim (กันไฟล์เสียโครงสร้าง) — **ไม่ตัด** อักขระอื่น (เช่น `/` ในบ้านเลขที่) จนกว่า Q-XP-13 ตอบ
    (g) admin UI: `FocusModal` "Export WHT" เดิม (กฎ 44) เพิ่ม `RadioGroup` รูปแบบ (`affiliate-wht-export-format`: CSV | RD Prep) — RD Prep แสดง `Select` ปี/เดือน
        (`affiliate-wht-export-month`, ค่าเริ่ม = เดือนก่อนหน้าของเดือนปัจจุบันตามเวลาเครื่อง) แทน `DatePicker` ช่วง (ไม่มีตัวเลือกแบบ — owner 2026-12-21); กันกดซ้ำแบบเดิม;
        409 → `toast.error` ข้อความ i18n ของ code `AFFILIATE_WHT_SNAPSHOT_MISSING` (ไม่แสดง message ดิบ)
    (h) ประตู go-live (owner 2026-12-21) — `production.md` go-live checklist เพิ่ม 3 ข้อ:
        1. นักบัญชีตอบ Q-XP-11 (แบบ + รหัส/ข้อความช่อง 1), Q-XP-12 (ถ้าเป็น ภ.ง.ด.3), Q-XP-13 (อักขระ), Q-XP-14 (หลาย payout ต่อคน), Q-XP-15 (ที่อยู่ยาว)
           และ Q-XP-16 (การปัดเศษ) เป็นลายลักษณ์อักษรพร้อมกัน และแบบ/ค่าที่ build ใน XP-N24 ตรงกับคำตอบ (คำตอบที่ต่างจากค่าเริ่มของกฎ 45 → task แก้ก่อน go-live)
        2. ถ้าคำตอบ Q-XP-11 = (ก) หักแบบก้าวหน้า ม.50(1): **การถอนทั้งหมด (ขอถอน xendit + payout manual) ไม่เปิดจนกว่า task แก้สูตรกฎ 43 merge** (ไม่ใช่แค่ XP-N24 —
           `wht_amount`/`net_amount` ของ withdrawable, ขอถอน, manual, ขั้นต่ำ/เพดานผิดทั้งชุด); payout ที่จ่ายด้วยอัตราเหมาก่อน go-live ไม่มี (ยังไม่เปิดใช้จริง) จึงไม่ต้องจัดการย้อนหลัง
        3. นักบัญชีลองนำเข้าไฟล์ RD Prep ของเดือนแรกจริงเข้า RD Prep รุ่นที่ใช้จริงได้ครบทุกแถวก่อนยื่นแบบของเดือนนั้น (บันทึกรุ่น RD Prep + การจับคู่คอลัมน์ + ผลตรวจการปัดเศษ)
    (i) ไม่ทำ: ไฟล์ FORMAT กลาง แบบ Header/Detail สำหรับยื่นผ่านสื่อ/SWC (ADR-054 ทางเลือก ข) · ภ.ง.ด.53 (นิติบุคคล — spec 13 ยังไม่รองรับ) · รวมหลาย payout ของคนเดียวเป็นแถวเดียว (Q-XP-14) ·
        ตัวเลือกแบบ ภ.ง.ด.1/ภ.ง.ด.3 ใน runtime (owner 2026-12-21)
46. (XP-N40 — r67, owner 2026-12-23 "`aria-busy` ทุกปุ่มที่กำลังโหลด" = spec 09 กฎ 118 ฝั่ง develop) ปุ่มส่งของฟอร์มสมัคร affiliate (`affiliate-register-submit`) และสมัครด้วย LINE
    (`affiliate-line-complete-submit`) ระหว่างขั้นอัปโหลดเอกสารหลังสมัคร (`upload.uploading` — KYC-6c1, `register-upload.tsx`) มี `aria-busy="true"` + disabled และข้อความ
    "กำลังอัปโหลดเอกสาร…" + spinner เดิม (`UploadingLabel`): `SubmitButton` (`modules/checkout/components/submit-button`) รับ prop `busy` ส่งต่อให้ wrapper `Button` (prop `busy` ของกฎ 118a)
    และสองฟอร์มส่ง `busy={upload.uploading}` แทน `disabled={upload.uploading}`; ช่วง `register.isPending && !upload.uploading` ได้ `aria-busy` จาก `isLoading` ของ wrapper อยู่แล้ว ·
    ไม่แก้ `src/components/ui/*` · หน้าตา/ข้อความ/testid เดิม

## Acceptance criteria (Given/When/Then, numbered)
- AC-373 (XP-1, กฎ 11, 17) ☑ unit `src/modules/xendit-payout/__tests__/client.unit.spec.ts` (mock `fetch`): `createPayout` ยิง `POST {base}/v3/payouts` header `authorization: Basic base64(key + ":")`,
  `api-version: 2025-09-01`, `idempotency-key = payout.id`; payout `net_amount = "485.50"` → จำนวน `48550` (integer); `"1.005"` → throw ก่อนยิง; 400/401/403/404 → error ถาวรมี `error_code`;
  409 `DUPLICATE_ERROR`/500/503/429/timeout 15 วิ (fake timer)/network → ผลไม่แน่ชัด (409 แยกชนิดได้); `getPayout(id)` ยิง `GET {base}/v3/payouts/{id}`; ทุก error message และทุก log (spy logger)
  ไม่มีเลขบัญชี/ชื่อบัญชีของ input; `verifyCallbackToken` ถูก → true, ผิด/ยาวต่าง/ว่าง/token ไม่ตั้ง → false ไม่ throw; client ไม่มี method ค้นด้วย `reference_id`
- AC-374 (XP-1, กฎ 19, 20) ☑ unit config/guard: ไม่ตั้ง `XENDIT_SECRET_KEY` → ไม่มี module `xendit_payout` ใน config; ตั้ง → มี; production + `XENDIT_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS` → throw
  ข้อความมีชื่อตัวแปร (มี → ผ่าน); key ตั้งแต่ไม่มี `XENDIT_WEBHOOK_TOKEN` → throw; `check:go-live`: key `xnd_development_…` → FAIL, `XENDIT_API_BASE_URL` ตั้ง → FAIL,
  `xnd_production_…` + token → ไม่มี FAIL ของ env Xendit; `.env.example` มีทั้ง 3 ชื่อและไม่มี `AFFILIATE_WITHDRAWAL_FEE_THB`
- AC-375 (XP-2, กฎ 11, 13) ☑ mock `tools/xendit-mock/server.mjs` (unit/contract ของ mock ใน backend jest): POST ซ้ำ key + body เดิม → payout id เดิม; key เดิม body ต่าง → 409 `DUPLICATE_ERROR`;
  เลขบัญชี `121212` → GET ได้ `FAILED`/`INVALID_DESTINATION`, `999999` → `REJECTED_BY_CHANNEL`, `123456` → `FAILED`/`TEMPORARY_TRANSFER_ERROR`, อื่น → `SUCCEEDED`; endpoint ควบคุม
  `POST /__control/payouts/:id/status` เปลี่ยนสถานะ (รวม `REVERSED`) และส่ง webhook (`data.payout_id`, `data.reference_id`) ไป URL ที่ตั้งพร้อม `x-callback-token`; ขาด field บังคับ/จำนวนไม่ใช่จำนวนเต็ม
  → 400 `API_VALIDATION_ERROR`; นับจำนวน create ต่อ key ได้ (`GET /__control/stats`); `POST /__control/fail-next` ทำให้ request ถัดไปตอบ 503 หรือหน่วงตามที่สั่ง **หลังจากบันทึก payout แล้ว**
  (จำลอง "Xendit รับแล้วแต่เราไม่ได้คำตอบ") หรือก่อนบันทึก (เลือกได้); `GET /v3/payouts?reference_id=` → 404 (ตรงกับ Xendit ที่ไม่มี endpoint นี้)
- AC-376 (XP-3, กฎ 2, 3, 7) ☑ integration http `affiliate-withdrawal-model.spec.ts`: payout `failed`/`rejected` ที่มี entry E → `listPayableCommissionEntries` คืน E; `requested`/`processing`/`paid`/`draft` → ไม่คืน;
  AC-19, AC-20, AC-28 ของ spec 05 ผ่านโดยไม่แก้ค่าที่คาด; `POST /admin/affiliate/affiliates/:id` `payout_info` แบบ bank + `bank_code` ในรายการ → 200; `bank_code` นอกรายการ → 400, `MOBILE_NO` + `"0812345678"` → 200 /
  `"812345678"` → 400, `NATIONAL_ID` เลข check digit ถูก → 200 / ผิด → 400, PromptPay + `bank_code` → 400; AC-46 เดิมผ่าน; unit `isXenditPayoutReady` ครบทุกแขนงของกฎ 7 (แถวเดิมไม่มี `bank_code` → false);
  unit `buildPayout` ของ entry `0.1 × 3` + `0.2` ได้ยอด BigNumber `= 0.5` (`MathBN.eq`) และทางถอนไม่เรียก `toNumber()` (static grep ในไฟล์ workflow ถอน — ไฟล์เกิดใน XP-4 จึงเขียน test ใน XP-4; XP-3 ให้ `buildPayout(entries, { exact: true })`)
- AC-377 (XP-3b, กฎ 22) ☑ (ส่วน `GET /affiliate/me/withdrawable` `enabled=false` ☑ XP-4 ใน `affiliate-withdrawal-request.spec.ts`; XP-3b ตรวจ null + log warn ผ่าน `GET /admin/affiliate/settings`) integration http `affiliate-settings.spec.ts`: `GET /admin/affiliate/settings` ตอนยังไม่ตั้ง → `{ withdrawal_fee: null }`; POST `"15"` → 200, `GET` ได้ `"15"`,
  `query.graph({ entity: "affiliate_setting" })` มี 1 แถว `scope = "global"`, `updated_by` = admin id; POST `"20"` → ยัง 1 แถว ค่า 20; `"0"`, `"499.99"` → 200; `"500"`, `"-1"`, `"1.234"`, `"abc"`, `15` (number)
  → 400 และค่าเดิมไม่เปลี่ยน; ไม่มี token admin → 401; POST พร้อมกัน 2 ครั้ง (`"10"`, `"12"`) → ทั้งคู่ 200, มี 1 แถว ค่าเป็นหนึ่งในสองค่า; แก้ `withdrawal_fee` ใน DB เป็น 900 ตรง →
  `GET /affiliate/me/withdrawable` `enabled=false` และมี log warn `affiliate_withdrawal_fee_invalid`; แก้ metadata ของ store ผ่าน `POST /admin/stores/:id` → ค่าธรรมเนียมไม่เปลี่ยน; unit: ชื่อ method
  `listAffiliateSettings`/`updateAffiliateSettings` มีใน service (key ของ `MedusaService` ตรงชื่อ model)
- AC-378 (XP-4, กฎ 3–6) ☑ integration http `affiliate-withdrawal-request.spec.ts` (ค่าธรรมเนียม `"15"`): Ann `active` มี entry approved ฿300 + ฿250 (+ reversed ของ line ที่ approved −฿20) และ payout_info
  bank `bank_code` ในรายการ เลข `1234567890` → `GET /affiliate/me/withdrawable` = `{ enabled: true, amount: 530, fee: 15, net_amount: 515, minimum: 500, payout_ready: true, open_payout_id: null,
  destination_hint: { label: <ชื่อไทยของธนาคาร>, account_last4: "7890" } }` (ตัวเลขเทียบ `MathBN`); POST `{ expected_amount: "530", expected_fee: "15" }` → 200 payout `method=xendit`, `status=requested`,
  `amount=530`, `fee=15`, `net_amount=515`, `entry_ids` ครบ 3; แอดมินเปลี่ยนค่าธรรมเนียมเป็น `"20"` หลังขอ → payout เดิมยัง `fee=15`; POST ซ้ำ → 409 `AFFILIATE_WITHDRAWAL_IN_PROGRESS`;
  `expected_amount: "529"` หรือ `expected_fee: "10"` → 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED`; ยอด ฿499.99 → 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`; payout_info ไม่มี `bank_code` → 400
  `AFFILIATE_PAYOUT_INFO_REQUIRED` และ `destination_hint = null`; PromptPay `MOBILE_NO` → `label = "พร้อมเพย์"`; entry สกุล `usd` → 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; Ann `suspended` → 403,
  `pending` → 403; token customer/ไม่มี token → 401; ไม่ตั้ง `XENDIT_SECRET_KEY` หรือยังไม่ตั้งค่าธรรมเนียม → `enabled=false` และ POST → 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; `POST /affiliate/me/payouts` ยัง 404 (AC-32);
  ไม่ตั้ง `XENDIT_SECRET_KEY` ทดสอบใน `affiliate-settings.spec.ts` (runner ที่ไม่ลงทะเบียน module); unit static `affiliate-withdrawal.unit.spec.ts`: ไฟล์ workflow ถอน + route withdrawable/withdrawals
  ไม่มี `toNumber()`/`Number()`/`parseFloat` (ข้อย่อยของ AC-376 — เงินใช้ MathBN/BigNumber ทั้งหมด)
- AC-379 (XP-4, กฎ 12d, 18) ☑ integration: ยิง POST withdrawals 2 ครั้งพร้อมกัน → 1×200 + 1×409 และมี payout `requested` 1 แถว; ยิง withdrawals พร้อมกับ `POST /admin/affiliate/payouts` (manual) ของ Ann →
  ไม่มี entry ใดอยู่ใน `entry_ids` ของ payout ที่จองมากกว่า 1 ใบ; unit/spy: workflow ขอ lock `affiliate-payout:<affiliate_id>`; `GET /affiliate/me/payouts` คืนแถว `xendit` ที่มี `method`, `fee`, `net_amount`,
  `status`, `failure_code` และ**ไม่มี** key `destination`, `xendit_payout_id`, `rejection_reason`, `entry_ids`, `reference`; ทุก response ของ portal ไม่มีเลขบัญชีเต็มและชื่อบัญชี (ค้น string ใน JSON); AC-32 ผ่าน
- AC-380 (XP-5a, กฎ 8–12) ☑ integration http `affiliate-withdrawal-approve.spec.ts` (mock): approve payout `requested` → 200 `processing`, `approved_by` = admin id, mock ได้ create 1 ครั้งด้วย key = payout id และ
  จำนวน = `net_amount × 100`; approve พร้อมกัน 2 ครั้ง → mock นับ create ต่อ key = 1 และอีกครั้งได้ 400 `AFFILIATE_PAYOUT_NOT_REQUESTED` (mock ตอบทันที — รอ lock ไม่เกิน 5 วิ);
  approve `draft`/`paid` → 400 `AFFILIATE_PAYOUT_NOT_REQUESTED`; Ann ถูก suspend หลังขอ → 400 `AFFILIATE_NOT_ACTIVE`; mock ตอบ 400 → API 400 `XENDIT_PAYOUT_REJECTED`, payout กลับ `requested`,
  `destination` คงเดิม; แก้ `payout_info` แล้ว approve ใหม่ → body ที่ mock ได้เท่าครั้งแรก (ปลายทางเดิม); `fail-next` (หลังบันทึก) แบบ 503/หน่วงเกิน timeout → API 200, `processing`, `xendit_payout_id = null`
  และ mock มี payout 1 รายการของ key นี้; mock 409 `DUPLICATE_ERROR` → `processing` + ops alert `duplicate_risk`
- AC-381 (XP-5b, กฎ 1, 9) ☑ integration: mark-paid และ `DELETE` (cancel) ของ payout `xendit` ทุกสถานะ → 400 code `AFFILIATE_PAYOUT_NOT_MANUAL`; manual `draft` ยัง mark paid/cancel ได้ (AC-7, AC-19 ผ่าน);
  reject `{ reason: "บัญชีปิด" }` → `rejected` และ entry ถอนใหม่ได้ (withdrawable = ยอดเดิม); reject `processing` → 400; `reason` 501 ตัว → 400; ไม่มี token admin → 401 ทั้ง approve/reject
- AC-382 (XP-6a, กฎ 12c, 13, 14) ☑ integration http `xendit-payout-webhook.spec.ts` (mock + webhook จาก endpoint ควบคุม): ไม่มี/ผิด token → 401 และ payout ไม่เปลี่ยน, mock ไม่ถูกเรียก GET; `SUCCEEDED` → `paid`,
  `reference` = `xendit_payout_id`, entry ที่ approved ใน `entry_ids` → `paid` (reversed คงเดิม), Earnings ของ Ann ย้ายเข้า `paid`; webhook ซ้ำ → 200 ไม่มีการเปลี่ยนเพิ่ม; `FAILED` → `failed` + `failure_code`,
  `GET /affiliate/me/withdrawable` กลับเป็นยอดเดิม และขอใหม่ได้; payload บอก `SUCCEEDED` แต่ mock GET = `FAILED` → `failed`; webhook `failed` มาหลัง `paid` (mock GET = `SUCCEEDED`) → ยัง `paid`;
  reference ไม่รู้จัก → 200 `ignored`; **payout `processing` ที่ `xendit_payout_id = null` (สร้างด้วย `fail-next` หลังบันทึก) + webhook `SUCCEEDED` → mock นับ create เพิ่ม 0 ครั้ง, payout ได้ `xendit_payout_id`
  = `data.payout_id` และเป็น `paid`**; webhook ที่ `data.payout_id` ของ payout อื่น (reference ไม่ตรงเมื่อ GET) → ไม่บันทึก id; lock ถูกถือค้าง → 503
- AC-383 (XP-6b, กฎ 13b, 14, 15, 17) ☑ integration: GET `destination_amount` ≠ payout → ไม่เปลี่ยน + ops alert `mismatch` 1 รายการ; payout มี id แล้วได้ webhook ของ id อื่นที่ reference ตรง → ไม่เปลี่ยน + alert `duplicate_risk`;
  `paid` + mock `REVERSED` → `reversed`, entry คง `paid`, alert `reversed` 1 รายการ (webhook ซ้ำไม่เพิ่ม); `FAILED`/`INSUFFICIENT_BALANCE` → alert `insufficient_balance`; `failed` + GET `SUCCEEDED` → ไม่เปลี่ยน
  + alert `duplicate_risk` ที่ข้อความมีคำว่าเสี่ยงจ่ายซ้ำ; spy transport ของ winston (แบบ `line-email-request.spec.ts`) + notification ที่สร้าง: ไม่มีเลขบัญชี/ชื่อบัญชีของ Ann ตลอดทั้งไฟล์ test
- AC-384 (XP-7, กฎ 16) ☑ integration http `xendit-payout-reconcile.spec.ts` + unit `resend-xendit-payout.unit.spec.ts` (เรียก job ตรง, ควบคุมเวลา): (1) `processing` มี id + mock `SUCCEEDED` → `paid`; (2) ไม่มี id, `approved_at` 30 นาทีก่อน (เก่ากว่า 10 นาที) → job ส่ง create ซ้ำ
  ด้วย key เดิม (mock มี payout 1 รายการต่อ key) แล้วได้ id + สถานะตาม mock; (3) ไม่มี id, `approved_at` 2 ชม.ก่อน → **mock นับ create เพิ่ม 0**, payout ยัง `processing` + `resend_stopped_at` ไม่ว่าง, alert `unconfirmed` 1 ครั้ง (รัน job ซ้ำไม่เพิ่ม);
  (4) `updated_at` < 10 นาที → ไม่แตะ; (5) lock ถูกถือ → ข้ามและจบ < 10 วิ; (6) `processing` อายุ > 48 ชม. → alert `stuck` 1 ครั้งต่อ payout; (7) resolve `{ xendit_payout_id }` ของรายการใน (3) → ผูก id + สถานะตาม GET,
  id ที่ reference ไม่ตรง → 400 `XENDIT_PAYOUT_MISMATCH`; `{ not_found_at_xendit: true }` → `failed` + `NOT_FOUND_AT_XENDIT` และ entry ถอนใหม่ได้; resolve payout ที่ยังในเพดานและ `resend_stopped_at = null` หรือมี id แล้ว → 400 `AFFILIATE_PAYOUT_NOT_RESOLVABLE`;
  (8) ไม่มี id ภายในเพดาน + mock ตอบ create ซ้ำด้วย 401/403/404 (ผ่าน `fail-next`) → payout ยัง `processing`, `resend_stopped_at` ไม่ว่าง, entry ยังถูกจอง (withdrawable ไม่เพิ่ม), alert `unconfirmed` 1 ครั้ง และรันรอบถัดไป (ยังไม่ครบ 1 ชม.) mock นับ create เพิ่ม 0;
  resolve payout นี้ทันที (ยังไม่ครบ 1 ชม.) ด้วย `{ not_found_at_xendit: true }` → 200 `failed`; อีก payout ที่ถูกหยุดแบบเดียวกัน resolve ด้วย `{ xendit_payout_id }` ที่ reference ตรง → ผูก id + สถานะตาม GET;
  mock ตอบ 400 → `failed` + `failure_code = XENDIT_<error_code>`;
  unit: `XENDIT_RESEND_WINDOW` = 1 ชม. และมี comment อ้าง XP-11
- AC-385 (XP-8a, กฎ 7, 22) ☑ e2e admin `e2e/xp-8a-payout-settings.spec.ts` (`lng=en`, `loginAdmin`): ส่วน "Withdrawal fee" แสดง "Not set" → edit ใส่ `15` → save (dblclick = 1 request) → `affiliate-withdrawal-fee` แสดง 15
  โดยไม่ reload; `500` → `affiliate-withdrawal-fee-error` และไม่มี request; drawer ข้อมูลรับเงิน: Bank account + bank code + เลข 10 หลัก → บันทึก → `GET` admin ได้ค่า; PromptPay mobile ไม่มีช่อง bank code;
  เลขผิดรูปแบบ → `affiliate-payout-info-error` และไม่มี request; e2e admin affiliate เดิม (AC-43, AC-46) ผ่าน; i18n parity en/th ผ่าน
- AC-386 (XP-8b, กฎ 1, 9) ☑ e2e admin `e2e/xp-8b-payout-approve.spec.ts` (backend ชี้ mock): แถว `requested` มี menuitem "Approve & transfer"/"Reject" และไม่มี "Mark paid"; Approve → prompt แสดงยอดสุทธิ + `•••• 1234`
  → ยืนยัน (dblclick) → `POST …/approve` 1 ครั้ง แถวเป็น processing โดยไม่ reload; ยกเลิก prompt → ไม่มี request; Reject + เหตุผล → แถว rejected; mock ตอบ 400 → toast error + แถวยัง requested;
  แถว `draft` ยังมี Mark paid/Cancel ตามเดิม (AC-44, AC-26 ผ่าน); payout_info ยังไม่พร้อมโอน → toast และไม่เปิด prompt (ไม่มี request);
  ยอด 5–6 หลักทุกสถานะของ xendit + งวด 45 วัน + `failure_code` ยาว → ตารางไม่ล้นแนวนอนที่ 1280 ทั้ง en/th (คำตัดสินข้อ 10, spec 08 กฎ 45)
- AC-387 (XP-9, กฎ 3–6, 14) ☑ ส่วน portal (XP-9) · ☑ ข้อย่อย "admin approve ผ่าน API + mock `SUCCEEDED` → reload แล้วแถวเป็น โอนแล้ว" ปิดใน **XP-N2** (XP-9 ตั้งสถานะใน DB ตามกฎ 14 ชั่วคราว
  เพราะ approve (XP-5a)/webhook (XP-6a) ยังไม่ merge — review #857) e2e `e2e/xp-9-portal-withdraw.spec.ts` (mock + webhook ผ่าน endpoint ควบคุม): Ann มียอด ฿530, ค่าธรรมเนียม 15 → `affiliate-withdraw-amount`/`-fee`/`-net` = ฿530/฿15/฿515 (ค่าจาก API);
  กด `affiliate-withdraw-button` → `affiliate-withdraw-confirm` แสดงสามยอด + `affiliate-withdraw-destination` มี `•••• 7890` และไม่มีเลขเต็ม → ยืนยัน (dblclick = POST 1 ครั้ง) → แถวใหม่สถานะ "รอแอดมินอนุมัติ"
  + การ์ดแสดง notice คำขอค้าง; admin approve ผ่าน API + mock `SUCCEEDED` → reload แล้วแถวเป็น "โอนแล้ว"; ข้อความทุกส่วนมีอักษรไทย; 375×812 ไม่ล้นแนวนอน
- AC-388 (XP-9, กฎ 4–6, 19) ☑ e2e (ไฟล์เดียวกัน): ยอด ฿499.99 → `affiliate-withdraw-notice` (ต่ำกว่าขั้นต่ำ) ไม่มีปุ่ม; ไม่มีข้อมูลบัญชีพร้อม → notice ติดต่อร้าน; ยอดเปลี่ยนระหว่างเปิด dialog (สร้าง entry ผ่าน API) → ยืนยันแล้วเห็น
  ข้อความไทยว่ายอดเปลี่ยน + ยอดใหม่หลัง refresh ข้อมูล; `failed` + `INVALID_DESTINATION` → แถวแสดง "ข้อมูลบัญชีไม่ถูกต้อง"; unit Vitest: render การ์ดด้วย response mock `amount 530 / fee 15 / net_amount 999`
  → แสดง ฿999 (ใช้ค่าจาก API ไม่คำนวณเอง) และ `enabled=false` ไม่ render การ์ด
- AC-389 (XP-10, กฎ 16c, 20, 21) ☑ static backend unit `src/__tests__/xendit-ops-docs.unit.spec.ts`: `docs/ops/production.md` มีหัวข้อ "Xendit payout" ที่มีชื่อ env ทั้ง 3, URL webhook `/hooks/xendit/payout`, event `v3_payout.*`,
  คำเตือน `XENDIT_API_BASE_URL` ห้ามตั้งบน staging/prod, ขั้นตั้งค่าธรรมเนียมในหน้า admin, runbook payout `unconfirmed` (ค้นใน dashboard ด้วย reference → `POST …/resolve`) และ go-live ข้อใหม่ "โอนถอนจริง";
  `check:go-live` FAIL เมื่อ key ตั้งแต่ยังไม่ตั้งค่าธรรมเนียม; `ops-runbook.unit.spec.ts` เดิมผ่าน
- AC-390 (XP-N1, กฎ 7, 23) ☑ integration http `affiliate-payout-info-replace.spec.ts`: เดิม `MOBILE_NO` → POST บัญชีธนาคาร (+ `bank_code`) ไม่ส่ง `account_type` → ค่าที่เก็บเท่ากับที่ส่งทุก key
  (ไม่มี `account_type`) และ `isXenditPayoutReady` = true; เดิมธนาคาร → PromptPay → ไม่มี `bank_code` ค้าง (พร้อมโอน); ธนาคารมี `bank_code` → ไม่มี `bank_code` → ถูกลบ (ไม่พร้อม — manual ใช้ได้);
  `null` ล้างแล้วตั้งใหม่ได้; body ไม่มี `payout_info` (เปลี่ยน status) → ค่าเดิมคงอยู่; `payout_info` ไม่ครบช่อง → 400 `invalid_data` ค่าเดิมไม่เปลี่ยน; workflow ที่ step หลัง `update-affiliate`
  ล้ม → compensation คืนค่าเดิมทั้งก้อน (รวม `null`); unit `replacePayoutInfo`; `affiliate-admin.spec.ts` (AC-46) และ `affiliate-withdrawal-model.spec.ts` (AC-376) เดิมผ่าน
- AC-394 (XP-N5, กฎ 11, 16b, 16c, 24) ☑ integration http `xendit-payout-conflict-guard.spec.ts` (mock, เรียก job ตรงควบคุมเวลาแบบ AC-384):
  (1) approve ขณะ `fail-next { when: "after", status: 409, error_code: "DUPLICATE_ERROR" }` → 200 `processing`, `xendit_payout_id = null`, `GET /admin/affiliate/payouts/:id` มี `xendit_conflict_at`
  และ `resend_stopped_at` ไม่ว่าง, alert `duplicate_risk:conflict_409` 1 รายการ; (1b) เหมือน (1) แต่ `error_code: "IDEMPOTENCY_KEY_CONFLICT"` (รหัสอื่น — ต้องส่งชัดเพราะ mock map 409 → `DUPLICATE_ERROR`
  เป็นค่าเริ่มต้น `server.mjs:52`) → ผลเท่า (1);
  (2) job รอบถัดไปภายในเพดาน (`approved_at` 30 นาทีก่อน) → mock นับ create เพิ่ม 0 (หยุดส่งซ้ำทันทีหลัง 409); payout ที่ approve ได้ 503 (ไม่มี 409) แล้ว resend ได้ 409 → `xendit_conflict_at`
  และ `resend_stopped_at` ถูกตั้ง, รอบถัดไป create เพิ่ม 0; (2b) **ทาง 400 ปิดแล้ว**: payout จาก (2) ตั้ง `fail-next { status: 400 }` แล้วรัน job → payout ยัง `processing`, `failure_code = null`,
  withdrawable ไม่เพิ่ม, mock นับ create เพิ่ม 0;
  (3) payout จาก (1) → resolve `{ not_found_at_xendit: true }` (ทันที — `resend_stopped_at` ตั้งแล้ว) → 400 code `AFFILIATE_PAYOUT_XENDIT_CONFLICT`, payout ยัง `processing`, `failure_code = null`,
  `GET /affiliate/me/withdrawable` ของ affiliate ได้ `amount` เท่าก่อน resolve (entry ยังจอง), mock นับ create เพิ่ม 0; (4) payout เดียวกัน resolve `{ xendit_payout_id }` = id ที่ mock บันทึกไว้ของ key นี้
  → 200 ผูก id + สถานะตาม GET; (4b) payout conflict อีกตัวที่ผูก id แล้ว + mock ตั้งสถานะ `FAILED` ผ่าน endpoint ควบคุม (webhook) → `failed` + `failure_code` ตาม GET และ entry คืน
  (กฎ 24(d) — สถานะจริงจาก Xendit ยังเชื่อได้); (5) payout ที่ไม่เคย 409 + `resend_stopped_at` ตั้ง → not_found ยัง 200 `failed` + `NOT_FOUND_AT_XENDIT` (AC-384 (7)(8) เดิมผ่านโดยไม่แก้ค่าที่คาด);
  (6) ตั้ง `xendit_conflict_at` ตรงใน DB ให้ payout ที่ยังในเพดาน + `resend_stopped_at = null` → job ไม่ส่ง create (เพิ่ม 0) และ not_found ได้ `AFFILIATE_PAYOUT_NOT_RESOLVABLE` (เงื่อนไขเดิมก่อน);
  (7) payout ที่เคย 409 อีกตัว (สร้างแบบ (1), ยังไม่ผูก id) ล้าง `xendit_conflict_at` ใน DB ตาม runbook Q-XP-8 → not_found 200 `failed` + `NOT_FOUND_AT_XENDIT`; (8) `GET /affiliate/me/payouts` ไม่มี key `xendit_conflict_at`;
  unit: `XenditPayoutError.duplicate` = true สำหรับ 409 ไม่มี `error_code`/รหัสอื่น/`DUPLICATE_ERROR` และ false สำหรับ 400/429/503 (client unit: 409 body ไม่ใช่ JSON → duplicate); ฟังก์ชันตรวจ resolvable
  คืนผลแยก `conflict` เมื่อ `xendit_conflict_at` ตั้ง (mode `not_found`) และไม่กระทบ mode `link`; `checkXenditResendStep` คืน `"none"` เมื่อ `xendit_conflict_at` ตั้ง; `sendXenditPayoutStep` แขนง 409
  เมื่อ `updateAffiliatePayouts` throw → step ไม่ throw, log `xendit_payout_conflict_mark_failed payout=<id>`, ยังส่ง alert `duplicate_risk:conflict_409`, outcome `uncertain`; static
  `xendit-ops-docs.unit.spec.ts`: แถว `duplicate_risk:conflict_409` และ runbook `unconfirmed` มี `AFFILIATE_PAYOUT_XENDIT_CONFLICT`, `xendit_conflict_at`, `xendit_payout_conflict_mark_failed`, ขั้นล้างค่า
  ใน DB พร้อมเลขเคสของ Xendit (Q-XP-8), **ไม่มี**คำสั่งค้น log `xendit_payout_create_failed ref=<payout_id>` และไม่มีข้อความ "ส่งซ้ำทุกรอบ" คู่กับ 409
- AC-395 (XP-N3, กฎ 25, 3, 14) ☑ integration http `affiliate-withdrawal-request.spec.ts` (เพิ่ม, ค่าธรรมเนียม `"15"`): ยอด 0 → `GET /affiliate/me/withdrawable` `amount = "0"`, `net_amount = null`;
  ยอด ฿499.99 → `net_amount = null` และ POST `{ expected_amount: "499.99", expected_fee: "15" }` → 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`; ยอด ฿530 → `net_amount = "515"` (AC-378 เดิม);
  ทุก response GET มี `maximum_net = "2000000"`; entry `thb` + `usd` ปน → GET และ POST 400 code `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; POST สำเร็จ → payout `period_from` = `created_at` ต่ำสุดของ entry ใน
  `entry_ids` และ `period_to = requested_at`; reject แล้ว step หลัง `reject-affiliate-withdrawal` ล้ม (แบบ AC-390) → payout กลับ `requested` และ `rejection_reason = null` (compensation `affiliate-withdrawal.ts:236-242` — review #853);
  unit client: create ตอบ 2xx (เช่น 201) แต่ `reference_id` ไม่ตรง → log `xendit_payout_create_failed` มี `status=<status จริง>` ไม่ใช่ `status=200` คงที่; unit `toXenditPayoutRequest`:
  `account_name` คำแรกมี emoji ZWJ (เช่น 👨‍👩‍👧) จนเกิน 50 code point → `given_name` ≤ 50 code point และไม่ตัดกลาง grapheme; static `xendit-ops-docs.unit.spec.ts`: `production.md` บอกว่าแก้ค่าธรรมเนียม
  ใน DB ตรงต้องแก้ทั้ง `withdrawal_fee` และ `raw_withdrawal_fee` (ทางปกติ = หน้า admin)
- AC-396 (XP-N6, กฎ 27) ☑ unit (backend jest) `withdrawalFeeSchema` (`affiliate-settings.unit.spec.ts`): `"-1"` → ข้อความช่วง (`errors.range`); `""`/`"  "` → `errors.required`;
  `"-"`/`"1."`/`".5"`/`"abc"` → `errors.number`; `"1.234"` → `errors.format`; `payoutInfoSchema`: `account_name` 255 code point ผ่าน, 256 → `payoutInfo.errors.accountNameLength`; i18n parity en/th
  ผ่าน และ `payoutInfo.clearPrompt.description` (en) มีคำ "account type" และ "bank"; e2e admin `e2e/xp-8a-payout-settings.spec.ts` (เพิ่ม, `lng=en`): ช่อง `affiliate-withdrawal-fee-input` (ใน `CurrencyInput`)
  (`decimalsLimit={2}`) ใส่ `15` → save → แสดง 15 (AC-385 เดิม); พิมพ์ `1.234` → ค่าในช่องเป็น `1.23` และ save ส่ง request 1 ครั้งด้วย body `{ withdrawal_fee: "1.23" }` → 200 แสดง 1.23; route `POST /admin/affiliate/settings` ถูก abort → toast เท่าข้อความ en ของ
  `withdrawalFee.errors.saveFailed` (อ่านจาก `src/admin/i18n/json/en`) และไม่เท่า "Failed to fetch"; drawer ข้อมูลรับเงินช่องครบแต่เลขผิดรูปแบบ → `affiliate-payout-info-error` และไม่มี toast
  `payoutInfo.fillAll`; ช่องว่าง → toast `payoutInfo.fillAll` (เดิม); e2e `e2e/xp-8b-payout-approve.spec.ts` (เพิ่ม): `affiliate-payout-fee`/`affiliate-payout-net` มีข้อความป้าย en ของ
  `payouts.columns.fee`/`net` ใน element `sr-only` และเคสไม่ล้นที่ 1280 ทั้ง en/th (AC-386, XP-N4) ยังผ่าน
- AC-397 (XP-N7, กฎ 26) ☑ Vitest `withdraw-card.test.tsx` (เพิ่ม): `net_amount "2000000.01"`, `maximum_net "2000000"` → `withdrawNoticeReason` = `above_maximum` และไม่ render `affiliate-withdraw-button`;
  `net_amount "2000000"` → ปุ่มแสดง; e2e `e2e/xp-9-portal-withdraw.spec.ts` (เพิ่ม): Ann ยอด ฿2,000,100 ค่าธรรมเนียม 15 → `affiliate-withdraw-notice` `data-reason="above_maximum"` ข้อความมีอักษรไทย
  และไม่มี `affiliate-withdraw-button`; ยอด ฿0 → การ์ดไม่มีข้อความที่ขึ้นต้นด้วย "-" หรือ "−" ตามด้วย "฿" (ยอดสุทธิไม่ render — e2e ข้อนี้ยังไม่มี assertion ปิดใน AC-403 (2)); 375×812 ไม่ล้นแนวนอน
- AC-399 (XP-N8, กฎ 28) ☑ unit `src/workflows/affiliate/__tests__/xendit-payout-lock.unit.spec.ts` (ใหม่): `XENDIT_PAYOUT_LOCK_TTL_S * 1000 >= 5_000 + 2 * XENDIT_HTTP_TIMEOUT_MAX_MS + 30_000`;
  static: ทุก `acquireLockStep(` ใน `approve-affiliate-withdrawal.ts` (2 ที่), `resend-xendit-payout.ts` (4 ที่) และ `apply-xendit-payout-status.ts` (2 ที่) ใช้ `ttl: XENDIT_PAYOUT_LOCK_TTL_S` และไม่มี
  `ttl: <ตัวเลข>` ในสามไฟล์นี้; `affiliate-withdrawal.ts` และ `affiliate-payout.ts` ยัง `ttl: 30`; client unit (fake timer, `client.unit.spec.ts`): `http_timeout_ms: 60_000` → abort ที่ 15,000 ms
  (ผลไม่แน่ชัด `reason: "timeout"`) และยังไม่ abort ที่ 14,999 ms; `http_timeout_ms: 200` → 200 ms (เดิม); static `src/__tests__/xendit-ops-docs.unit.spec.ts` (เพิ่ม — กฎ 28d):
  หัวข้อ Xendit ของ `production.md` ไม่มี "ttl 30 วิ", มี `90` คู่กับ `XENDIT_PAYOUT_LOCK_TTL_S` และ `503`, บรรทัดของ `XENDIT_HTTP_TIMEOUT_MS` มี `15000` พร้อมคำว่าเพดาน/ไม่เกิน; AC-380, AC-384, AC-394 เดิมผ่าน
- AC-400 (XP-N8, กฎ 29) ☑ integration http `xendit-payout-reconcile.spec.ts` (เพิ่ม; เรียก `reconcileXenditPayouts(container, now, { batch: 2 })` ควบคุมเวลาแบบ AC-384): payout A, B `processing`
  ผูก `xendit_payout_id` ที่ mock ไม่มี (GET ล้มทุกครั้ง — mock 404 `server.mjs:247`) และ `updated_at` เก่ากว่า C (เงื่อนไขที่ทำให้ test ล้มบนโค้ดเดิม); C ผูก id ของ mock ที่สถานะ `SUCCEEDED`;
  **สร้าง A, B ก่อน C** (id เป็น ULID เรียงตามเวลา — รอบแรก `reconcile_checked_at` เป็น null ทั้งหมด ลำดับตัดสินด้วย `id ASC`) — รอบ 1 → A, B มี `reconcile_checked_at`, C ยัง `processing`;
  รอบ 2 (+15 นาที) → C `paid`; รอบ 3 (+30 นาที) → `reconcile_checked_at` ของ A, B ขยับ; job ไม่ throw ทุกรอบ; `stuck`: payout `processing` อายุ > 48 ชม. 3 รายการ + batch 2 → รอบเดียวได้ alert `stuck`
  3 รายการ (รอบถัดไปไม่เพิ่ม); unit job: เขียน `reconcile_checked_at` ล้ม (mock service) → log `xendit_payout_reconcile_mark_failed payout=<id>` และไม่เรียก workflow ของรายการนั้น แต่รายการถัดไปยังทำ;
  `GET /affiliate/me/payouts` ไม่มี key `reconcile_checked_at`; AC-384 เดิมผ่าน
- AC-401 (XP-N8, กฎ 30, 17) ☑ integration http `affiliate-withdrawal-approve.spec.ts` (เพิ่ม): payout `requested` + `payout_info` ธนาคารพร้อมโอน → `GET /admin/affiliate/payouts/:id` มี
  `destination_preview = { account_type: "BANK_ACCOUNT", bank_code, account_last4: <4 ตัวท้าย>, account_name }` และ JSON ทั้ง response ไม่มีเลขบัญชีเต็ม; `payout_info` ไม่มี `bank_code` →
  `destination_preview = null`; หลัง approve (มี `destination`) → `destination_preview = null` และ `destination` แบบ mask เดิม; payout manual `draft` → `null`; `GET /admin/affiliate/payouts` ไม่มี key `destination_preview`;
  e2e `xp-8b-payout-approve.spec.ts` (เพิ่ม): เปิด prompt Approve ของแถว `requested` → prompt มี `•••• 1234` (AC-386 เดิม) และตลอด step นั้นไม่มี request ที่ path ขึ้นต้น `/admin/affiliate/affiliates/`
  (นับด้วย `page.on("request")`); บรรทัดย่อย `affiliate-payout-fee`/`affiliate-payout-net` ของแถว xendit ตรวจด้วย `toMatchAriaSnapshot` ว่า a11y tree มีป้าย en ของ `payouts.columns.fee`/`net` + ค่า
  ครั้งเดียว (ไม่ซ้ำจาก `title` — XP-N6 N1 qa #870); static: `src/admin/**` ไม่มี `getAffiliatePayoutInfo`; AC-386, AC-396 เดิมผ่าน
- AC-402 (XP-N9, กฎ 31) ☑ Vitest `withdraw-card.test.tsx` (เพิ่ม): render การ์ดที่ถอนได้ (`530`/`15`/`515`) เปิด dialog แล้ว rerender ด้วยข้อมูลใหม่ที่ `withdrawNoticeReason` = `below_minimum`
  (`amount "490"`) / `in_progress` (`open_payout_id` ตั้ง) / `above_maximum` (`net_amount "2000000.01"`) → `affiliate-withdraw-submit` disabled, `affiliate-withdraw-confirm-notice` `data-reason` ตามเหตุ
  และข้อความไทย, ไม่มี `affiliate-withdraw-confirm-net`; คลิก submit → `requestAffiliateWithdrawal` ไม่ถูกเรียก; `affiliate-withdraw-cancel` ปิด dialog ได้; e2e `xp-9-portal-withdraw.spec.ts` (เพิ่ม):
  Ann ยอด ฿530 ค่าธรรมเนียม 15 เปิด dialog → สร้าง entry ฿2,000,000 ผ่าน API → กดยืนยัน → ข้อความยอดเปลี่ยน (AC-388 เดิม) แล้ว dialog แสดง `affiliate-withdraw-confirm-notice`
  `data-reason="above_maximum"` ข้อความมีอักษรไทย, submit disabled, คลิกแล้วจำนวนคำขอถอน (นับแบบ test เดิม) ยังเท่าเดิม; 375×812 ไม่ล้นแนวนอน
- AC-403 (XP-N9 — hygiene test) ☑ (1) e2e `xp-8a-payout-settings.spec.ts`: หลังบันทึก PromptPay `payoutInfoOf(...)` `toEqual(promptpay)` (ไม่มี `bank_code` ค้าง — กฎ 23) และไม่มีข้อความ
  "API รวม JSON" ใน `apps/storefront/e2e/xp-8a-payout-settings.spec.ts` และ `apps/backend/src/admin/lib/__tests__/affiliate-account.unit.spec.ts` (comment ล้าสมัยหลัง XP-N1); (2) e2e `xp-9-portal-withdraw.spec.ts`
  (describe XP-N7): Ann ไม่มียอด (0) ค่าธรรมเนียม 15 → `expect(card).not.toContainText(/[-−]฿/)` และไม่มี `affiliate-withdraw-net`; (3) integration `xendit-payout-conflict-guard.spec.ts` เคส AC-394 (2)
  "ไม่มี alert unconfirmed" (`:199-208` ชื่อ test อ้างแต่ยังไม่ assert): หลัง job สองรอบ notification ที่ `idempotency_key` ขึ้นต้น `xendit-payout:<payout_id>:unconfirmed` = 0
- AC-404 (XP-N9, กฎ 32) ☑ static `src/__tests__/xendit-ops-docs.unit.spec.ts` (แก้): ในหัวข้อ "ล้าง `xendit_conflict_at` (Q-XP-8)" block ```` ```sql ```` แรกมี `BEGIN;` และ
  `UPDATE affiliate_payout SET xendit_conflict_at = NULL WHERE` ครบ 6 เงื่อนไขเดิม และ**ไม่มี** `COMMIT`; block ```` ```sql ```` ถัดไป (ตัด comment/ช่องว่าง) เท่ากับ `COMMIT;`; ข้อความระหว่างสอง block มี
  `` `UPDATE 1` ``; ข้อความ `UPDATE 0` → `ROLLBACK` + หยุด คงเดิม; `SET xendit_conflict_at = NULL` ทั้งไฟล์ยังมีที่เดียว และไม่มี SQL ตั้ง `resend_stopped_at` (เดิม); AC-389, AC-394 (static) เดิมผ่าน
- AC-407 (XP-N10, กฎ 33, 31) ☑ Vitest `withdraw-card.test.tsx` (เพิ่ม): (1) `it.each` ของ AC-402 เพิ่มเหตุ `payout_info` สองแบบ — `{ payout_ready: false, destination_hint: null }` และ
  `{ payout_ready: false }` (hint เดิม "กสิกรไทย") — assertion เดิมของ AC-402 ครบ และทุกเหตุ (รวม 3 เหตุเดิม): dialog ไม่มี `affiliate-withdraw-destination`, `className` ของ notice มี `text-destructive`
  และ notice มี `svg`; (2) `it.each` 4 คู่ของกฎ 33(a): `requestAffiliateWithdrawal` คืน `{ state: "error", reason }` → คลิก submit → rerender ด้วยข้อมูลที่ notice = เหตุคู่ → ไม่มี `affiliate-withdraw-error`,
  notice `data-reason` ตามคู่; (3) error `amount_changed` → rerender ได้ `above_maximum` → มีทั้ง `affiliate-withdraw-error` (= `WITHDRAW_ERROR_MESSAGES.amount_changed`) และ notice; (4) dialog ปกติยังมี
  `affiliate-withdraw-destination` = "กสิกรไทย •••• 7890"; e2e `xp-9-portal-withdraw.spec.ts` step AC-402 (เพิ่ม): เมื่อ notice `above_maximum` ปรากฏ → ใน dialog `affiliate-withdraw-destination` count 0
  และ `getComputedStyle(...).color` ของ `[data-slot=alert-description]` ใน notice เท่ากับของ `[data-slot=alert-description]` ใน `affiliate-withdraw-error` (เทียบ description กับ description — root ใช้
  `text-destructive` แต่ description ใช้ `text-destructive/90` `components/ui/alert.tsx:12`); static `e2e/sfui-21-consistency.unit.spec.ts` (เพิ่ม แบบเคส `cart-error-notice` `:408-420`):
  ใน `withdraw-card/index.tsx` testid `affiliate-withdraw-confirm-notice` อยู่บน `<Alert` ที่มี `variant="destructive"` และ `affiliate-withdraw-error` อยู่บน `<ErrorMessage`, `error-message/index.tsx`
  ไม่มี prop `data-reason`; AC-387 (ปลายทางใน dialog ปกติ), AC-388, AC-402, AC-70, AC-71 (spec 09) เดิมผ่าน
- AC-408 (XP-N10, กฎ 34) ☑ unit `src/admin/lib/__tests__/affiliate-withdrawal-review.unit.spec.ts` (แก้): `destinationLabel(bank)` (`NBSP = String.fromCharCode(0xa0)`; ช่องว่างที่เห็นในสตริงของ AC นี้เป็นช่องว่างธรรมดาทั้งหมด) en = `` `Kasikornbank ••••${NBSP}1234` `` (ภาษา en), th = `` `กสิกรไทย ••••${NBSP}1234` `` (ภาษา th),
  MOBILE_NO/NATIONAL_ID ลงท้าย `` `••••${NBSP}<last4>` `` (เช่น `5678`); ทุกผลไม่ match `/•••• \d/` (ช่องว่างธรรมดา); e2e `xp-8b-payout-approve.spec.ts` (เพิ่ม): `textContent` ของ prompt Approve (อ่านด้วย
  `evaluate` — `toContainText` normalize whitespace จึงพิสูจน์ไม่ได้) มี `` `••••${NBSP}1234` `` (เลข `1234` ของ test เดิม); assertion เดิม `toContainText("Kasikornbank •••• 1234")` (AC-386/AC-401) ยังผ่าน; portal (owner 2026-12-19): Vitest `withdraw-card.test.tsx` `destinationText({ label: "กสิกรไทย", account_last4: "7890" })` = `` `กสิกรไทย ••••${NBSP}7890` ``
  (และพร้อมเพย์ `5678` แบบเดียวกัน) ไม่ match `/•••• \d/`; assertion เดิมที่เทียบ "กสิกรไทย •••• 7890" แบบตรงตัว (`toBe`/`toEqual` — Vitest AC-387, AC-407 (4)) ใช้ `${NBSP}`;
  e2e ที่ใช้ `toHaveText`/`toContainText` (normalize whitespace) ไม่ต้องแก้
- AC-409 (XP-N11, กฎ 29, 30 — test เท่านั้น ไม่แก้โค้ด) ☑ (1) integration `affiliate-withdrawal-approve.spec.ts` เคส AC-380 mock 400 (`:441-484`, เพิ่ม): หลังแก้ `payout_info` เป็น `TH_SCB` ที่พร้อมโอน
  (`:465-472`) ก่อน approve ใหม่ → `GET /admin/affiliate/payouts/:id` `status = requested`, `destination` แบบ mask (`bank_code: "TH_KBANK"`, `account_last4` = 4 ตัวท้ายของ `ACCOUNT_NUMBER`),
  `destination_preview = null` (มี `destination` แล้ว — `payouts/[id]/route.ts:25`) และ JSON ไม่มี `ACCOUNT_NUMBER`/`NEW_ACCOUNT_NUMBER` เต็ม; (2) unit `src/jobs/__tests__/xendit-payout-reconcile.unit.spec.ts`
  (เพิ่ม): call ของ `listAffiliatePayouts` ที่ filter มี `updated_at` (stale) ได้ `order` `toEqual({ reconcile_checked_at: "ASC NULLS FIRST", id: "ASC" })` และ `take` = 100 (ค่าเริ่มต้น) / 2 (`{ batch: 2 }`);
  call ของ stuck ได้ `order` `toEqual({ approved_at: "ASC", id: "ASC" })` — PR แสดงว่าเปลี่ยน order ของ stale เป็น `updated_at` แล้ว test ล้ม; (3) integration `xendit-payout-reconcile.spec.ts` (เพิ่ม แบบเคส
  stuck ของ AC-400 `:302-318`): payout `processing` 3 รายการตั้ง `approved_at` ค่าเดียวกัน (> 48 ชม. ก่อน `now`) ผ่าน `updateAffiliatePayouts` (แบบ `:386`) + `{ batch: 2 }` → รอบเดียว alert `stuck`
  ครบ 3 รายการ (หน้าที่สองได้มาจาก tie-break `id > last.id` เท่านั้น — `xendit-payout-reconcile.ts:96`); รอบถัดไปไม่เพิ่ม; AC-380, AC-400, AC-401 เดิมผ่าน
- AC-410 (XP-N12, กฎ 35) ☑ Vitest `withdraw-card.test.tsx` (เพิ่ม): `WITHDRAW_ERROR_MESSAGES.amount_changed` มี "ยอดที่ถอนได้เปลี่ยนไปแล้ว" และไม่ match `/ยืนยัน/`; AC-388, AC-402, AC-407 (3) (เทียบกับค่าคงที่ ไม่ใช่ข้อความตรงตัว) เดิมผ่าน
- AC-411 (XP-N13, กฎ 36, 7) ☑ unit (backend jest) `src/modules/xendit-payout/__tests__/banks.unit.spec.ts` (ใหม่) + fixture `__tests__/fixtures/th-payout-channels.json` (ผล 2026-12-20 เฉพาะ
  `channel_code` + `amount_limits`): (1) ทุก `code` ของ `XENDIT_TH_BANK_CODES` อยู่ใน `channel_code` ของ fixture และชุด `code` เรียงแล้ว `toEqual` 16 รหัส `TH_BAA`, `TH_BAY`, `TH_BBL`,
  `TH_CIMB`, `TH_GHB`, `TH_GSB`, `TH_IBT`, `TH_ICBC`, `TH_KKB`, `TH_KNB`, `TH_KTB`, `TH_LHB`, `TH_SCB`, `TH_TISCO`, `TH_TTB`, `TH_UOB`; (2) `findXenditThBank("TH_KKB")` → `name_th` "กสิกรไทย",
  `swift` "KASITHBK"; `findXenditThBank` ของ `TH_KBANK`/`TH_BAAC`/`TH_KKP`/`TH_IBANK` → `undefined`; (3) `toXenditPayoutRequest` ปลายทางธนาคาร `TH_KKB` → `routing_type_1 "SWIFT"`,
  `routing_value_1 "KASITHBK"` และ `JSON.stringify(body)` ไม่มี `"TH_KKB"` (code ไม่ถูกส่งไป Xendit); (4) `isXenditPayoutReady` ของ `bank_code: "TH_KBANK"` → false, `"TH_KKB"` → true;
  (5) static: ไฟล์ใต้ `apps/backend/src`, `apps/backend/integration-tests`, `apps/storefront/src`, `apps/storefront/e2e`, `tools/` (ยกเว้นไฟล์ test นี้ และข้าม `node_modules`, `.next`, `.medusa`) ไม่มี `TH_KBANK`/`TH_BAAC`/`TH_KKP`/`TH_IBANK`;
  test เดิมที่ใช้รหัสเหล่านี้เป็น fixture (AC-376, 378, 380, 385, 386, 387, 390, 401, 408, 409 ฯลฯ) ผ่านหลังเปลี่ยนเป็นรหัสใหม่โดยไม่แก้ค่าที่คาดอื่น
- AC-412 (XP-N14, กฎ 37 a–d, 4, 5) ☑ integration http `affiliate-withdrawal-request.spec.ts` (เพิ่ม, ค่าธรรมเนียม `"15"`): `payout_info` ธนาคาร → `GET /affiliate/me/withdrawable`
  `maximum_net = "700000"`; ยอด ฿700,015 (สุทธิ 700,000) → POST 200; ยอด ฿700,015.01 (สุทธิ 700,000.01) → POST 400 `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM`; `MOBILE_NO` และ `NATIONAL_ID`
  → `maximum_net = "2000000"` และยอด ฿700,015.01 → POST 200; `payout_info` ไม่พร้อม (ไม่มี `bank_code`) → `maximum_net = "700000"`; ค่าที่คาด `maximum_net "2000000"` ของ fixture ธนาคารใน AC-395
  เปลี่ยนเป็น `"700000"` ใน PR นี้; integration `affiliate-withdrawal-approve.spec.ts` (เพิ่ม): PromptPay `MOBILE_NO` ขอถอนสุทธิ ฿1,000,000 → แอดมินเปลี่ยน `payout_info` เป็นธนาคารที่พร้อมโอน →
  approve → 400 code `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM`, `GET /admin/affiliate/payouts/:id` ยัง `requested`, `destination = null`, `approved_at = null`, mock นับ create ของ key = 0;
  เปลี่ยนกลับเป็น PromptPay → approve 200 `processing`; unit `approve-affiliate-withdrawal.unit.spec.ts` (เพิ่ม): payout มี `destination` ธนาคาร + `net_amount "700000.01"` และ `payout_info`
  ปัจจุบันเป็น PromptPay → `validateApprovableStep` throw `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` (ใช้ `destination` ก่อน — กฎ 8); unit `limits`: `maximumNetFor` ของ `BANK_ACCOUNT`/`undefined` = `"700000"`,
  `MOBILE_NO`/`NATIONAL_ID` = `"2000000"` และเท่ากับ `amount_limits.maximum` ใน fixture ของ AC-411 (ทุกธนาคารของเรา / `TH_PROMPTPAY`); static: ไม่มี `WITHDRAWAL_MAXIMUM_NET` ใน `apps/backend/src`;
  ไฟล์ workflow ถอน + route ยังไม่มี `toNumber()`/`Number()`/`parseFloat` (AC-378 static เดิม); AC-378, AC-380, AC-395 (ยกเว้นค่าข้างต้น) เดิมผ่าน
- AC-413 (XP-N14, กฎ 37f, 26, 31, 33) ☑ Vitest `withdraw-card.test.tsx` (เพิ่ม): `maximum_net "700000"` + `net_amount "700000.01"` → notice `data-reason="above_maximum"` ข้อความ
  `toContain(formatMoney("700000", "thb"))` (คำนวณใน test ด้วย `formatMoney` จริง ไม่ hard-code) มีอักษรไทย และไม่เท่ากับ `WITHDRAW_ERROR_MESSAGES.above_maximum`; `net_amount "700000"` → ปุ่มแสดง;
  `maximum_net "2000000"` + `"2000000.01"` → ข้อความมี `formatMoney("2000000", "thb")`; dialog (กฎ 31) notice ข้อความเดียวกับการ์ด; คู่ error `above_maximum` + notice `above_maximum` ยังไม่แสดง
  `affiliate-withdraw-error` (AC-407 (2)); assertion เดิมที่เทียบข้อความ notice กับ `WITHDRAW_ERROR_MESSAGES.above_maximum` (AC-397 Vitest `:137`, e2e `xp-9-portal-withdraw.spec.ts:359`, `:431`)
  เปลี่ยนเป็นข้อความตามกฎ 37f; e2e `xp-9-portal-withdraw.spec.ts` (เพิ่ม): Ann `payout_info` PromptPay `MOBILE_NO` ยอด ฿1,000,000 ค่าธรรมเนียม 15 → มี `affiliate-withdraw-button` และไม่มี
  `affiliate-withdraw-notice`; ข้อ AC-397 เดิม (ธนาคาร ฿2,000,100) → notice มีเพดาน ฿700,000 ตาม `formatMoney`; 375×812 ไม่ล้นแนวนอนทั้งสองข้อ; AC-387, AC-388, AC-402, AC-407 เดิมผ่าน
- AC-414 (XP-N14, กฎ 37e, 37g) ☑ unit `src/admin/lib/__tests__/affiliate-withdrawal-review.unit.spec.ts` (เพิ่ม): `payoutActionErrorMessage(new Error(PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX + "700000"))`
  (ภาษา en) = ข้อความ en ของ `payouts.errors.aboveMaximum` ที่แทนค่า `700000` และไม่เท่าข้อความดิบ; รายการ code ของ `PAYOUT_ACTION_ERROR_MESSAGES` (`:167`) มี `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM`;
  i18n parity en/th ผ่าน; e2e `xp-8b-payout-approve.spec.ts` (เพิ่ม, `lng=en`): payout `requested` ของ PromptPay สุทธิ ฿1,000,000 → เปลี่ยน `payout_info` เป็นธนาคารผ่าน API → Approve → ยืนยัน →
  toast = ข้อความ en ของ `payouts.errors.aboveMaximum` (อ่านจาก `src/admin/i18n/json/en`, แทนค่าเพดาน) และแถวยัง requested; unit `src/__tests__/xendit-mock.unit.spec.ts` (เพิ่ม): `routing_type_1 "SWIFT"`
  `destination_amount` 70,000,000 → 2xx, 70,000,001 → 400 `error_code "INVALID_VALUE_ERROR"` และ `payouts` ของ `GET /__control/stats` ไม่เพิ่ม (`creates` ของ key นับเพิ่มตามเดิม); `MOBILE_NO` 200,000,000 → 2xx,
  200,000,001 → 400 เดียวกัน; contract เดิมของ AC-375 ผ่าน
- AC-415 (XP-N15, กฎ 38, 37e, 35) ☑ unit `src/admin/lib/__tests__/affiliate-withdrawal-review.unit.spec.ts` (แก้/เพิ่ม): `payoutActionErrorMessage(new Error(PAYOUT_ABOVE_MAXIMUM_MESSAGE_PREFIX + "700000"))`
  ทั้ง `en` และ `th` มี `getLocaleAmount(castNumber("700000"), "thb")` (คำนวณใน test) ไม่มี "700000" ดิบ และไม่มี "THB"/"บาท"; en = ข้อความ en ที่แทน `{{amount}}`; e2e `xp-8b-payout-approve.spec.ts`
  (AC-414 แก้): toast = ข้อความ en แทน `{{amount}}` ด้วยรูปแบบเดียวกับ `getLocaleAmount` ใน browser และไม่มี toast ที่มี "700000"; Vitest `withdraw-card.test.tsx` (เพิ่ม): `amount_changed` มี
  `ตรวจ\u2060สอบ` และเมื่อตัด U+2060 = ข้อความของกฎ 35, `unavailable` มี `ภาย\u2060หลัง`; e2e `xp-9-portal-withdraw.spec.ts` (เพิ่ม, 375): error `amount_changed` ใน dialog ของ AC-388 และ
  AC-402 — คำว่า "ตรวจสอบ" มี top ของ `Range.getClientRects()` ค่าเดียว (ล้มก่อนแก้: 2 บรรทัด); AC-410, AC-388, AC-402, AC-414 เดิมผ่าน
- AC-416 (XP-N16, กฎ 39, 11, 17) ☑ unit `src/modules/xendit-payout/__tests__/client.unit.spec.ts` (แก้/เพิ่ม): `toXenditPayoutRequest` ของ `MOBILE_NO` `0812345678` และ `NATIONAL_ID` 13 หลัก →
  `routing_value_1` = `account_number` = เลขนั้น (`/^\d+$/`, เดิม `"TH_PROMPTPAY"`); เลขที่มี `-`/ช่องว่าง → ทั้งสอง field เป็นตัวเลขล้วน; มีตัวอักษร → `XenditPayoutError` `invalid_request` ไม่มีค่าใน message;
  `createPayout` ได้ 400 ที่มี `errors[]` → warn `xendit_payout_create_failed` มี `errors=` ที่ข้อความจริงคงอยู่ ข้อที่มีเลขบัญชี/เบอร์มีขีด/อีเมล/ชื่อไทย/ไม่ใช่ string = `"[redacted]"`, ตัด 200 ตัว,
  ≤ 5 ข้อ, `errors` ไม่ใช่ array → ไม่มี `errors=`, error message ไม่มีข้อความ errors (spy logger + ตรวจ PII ท้ายไฟล์เดิม); unit `src/__tests__/xendit-mock.unit.spec.ts` (เพิ่ม): `MOBILE_NO`/`NATIONAL_ID`
  `routing_value_1 "TH_PROMPTPAY"` → 400 `errors` = `["<type> routing value must contain only digits"]` ไม่บันทึก; ตัวเลขไม่เท่า `account_number` → `errors` ข้อความ mismatch; เท่ากัน → 200 `ACCEPTED` → `SUCCEEDED`
  (body มีแค่ `address.country`); error validation ทุกแบบ `errors[]` เป็น string ไม่มีค่าที่ส่ง; integration `affiliate-withdrawal-approve.spec.ts` (เดิม AC-412 — approve PromptPay `MOBILE_NO` → 200
  `processing`) ล้มกับ mock ใหม่ + `request.ts` เดิม (400, log `errors=["MOBILE_NO routing value must contain only digits"]`) และผ่านหลังแก้; AC-373, AC-375, AC-412, AC-414 เดิมผ่าน
- AC-427 (XP-N17 = ส่วน backend/mock, XP-N18 = ส่วน admin/portal/e2e; กฎ 41) ส่วน N17 ☑ integration http `affiliate-payout-info-replace.spec.ts`/`affiliate-withdrawal-model.spec.ts` (แก้): `POST /admin/affiliate/affiliates/:id` `payout_info` `account_type: "MOBILE_NO"` หรือ
  `"NATIONAL_ID"` → 400 `invalid_data` ค่าเดิมไม่เปลี่ยน; ธนาคาร (ไม่ส่ง `account_type` / `"BANK_ACCOUNT"`) → 200; unit `payout-info.unit.spec.ts`: `isXenditPayoutReady` ของ PromptPay ที่ใส่ใน DB ตรง → false;
  unit `client.unit.spec.ts`: destination `MOBILE_NO` → throw `invalid_request` ก่อนยิง (`fetch` ไม่ถูกเรียก), body ของธนาคารไม่เปลี่ยน (AC-411 (3) ผ่าน), log `errors[]` ของ AC-416 ยังผ่าน;
  unit `limits.unit.spec.ts`: เพดาน = `"700000"` เท่ากับ `amount_limits.maximum` ของทุกธนาคารใน fixture AC-411; integration `affiliate-withdrawal-request.spec.ts`: `maximum_net = "700000"` เสมอ;
  unit mock: `routing_type_1 "MOBILE_NO"` → 400 `API_VALIDATION_ERROR` `errors` เป็น array ของ string;
  static (`src/__tests__/xendit-no-promptpay.unit.spec.ts` ใหม่ — **เฉพาะไฟล์ของปลายทางถอน** ไม่แตะ checkout PromptPay ของ Stripe): ไฟล์ในรายการ
  `apps/backend/src/modules/affiliate/utils/payout-info.ts`, `apps/backend/src/modules/xendit-payout/{request,limits,banks}.ts`, `apps/backend/src/api/admin/affiliate/validators.ts`,
  `apps/backend/src/workflows/affiliate/affiliate-withdrawal.ts`, `apps/backend/src/admin/lib/{affiliate-account,affiliate-payout}.ts`, `apps/backend/src/admin/components/affiliate/payout-info-drawer.tsx`,
  `apps/backend/src/admin/i18n/json/{en,th}/ecom-affiliate.json`, `apps/storefront/src/modules/affiliate/components/withdraw-card/messages.ts` ไม่มี token literal `"MOBILE_NO"`/`"NATIONAL_ID"`
  (regex `["']MOBILE_NO["']`, `["']NATIONAL_ID["']`), `\bTH_PROMPTPAY\b`, `"2000000"`, `พร้อมเพย์` และไม่มี key i18n ที่มี `promptpay` (ไม่สนตัวพิมพ์); fixture `th-payout-channels.json` และ
  ไฟล์นอกรายการ (เช่น `apps/storefront/src/lib/constants.tsx` ของ checkout) ไม่ถูกตรวจ; positive control ใน PR: ใส่ `"MOBILE_NO"` กลับใน `payout-info.ts` แล้ว test ล้ม;
  ส่วน N18 ☑ e2e `xp-8a-payout-settings.spec.ts` (แก้, `lng=en`): drawer ข้อมูลรับเงินไม่มี `affiliate-payout-info-account-type`; e2e `xp-8a`/`xp-8b`/`xp-9` ที่เหลือผ่านโดยไม่มีเคส PromptPay
- AC-439 (XP-N19, กฎ 43 a–e, g) ส่วน XP-N19 ☑ unit `modules/affiliate/utils/__tests__/withholding.unit.spec.ts`: amount `"1000"` rate `"3"` → wht `"30"`; `"333.33"` × `"3"` → `"9.99"` (ปัดลง 9.9999); `"100.10"` × `"3"`
  → `"3"`; rate `"0"` → `"0"`; ไม่มี `Number`/`parseFloat` ในไฟล์ (static); integration `affiliate-settings.spec.ts` (เพิ่ม): `withdrawal_wht_rate` `"3"` → 200, `"35.01"`/`"-1"`/`"3.001"`/`"abc"` → 400 ค่าเดิมไม่เปลี่ยน;
  ส่งเฉพาะ `withdrawal_wht_rate` → `withdrawal_fee` คงค่าเดิม และส่งเฉพาะ `withdrawal_fee` → rate คงค่าเดิม; body `{}` → 400; key อื่น → 400 (strict);
  `affiliate-withdrawal-request.spec.ts` (เพิ่ม, fee `"15"`, rate `"3"`, ยอด ฿1,000): withdrawable `wht_rate "3"`, `wht_amount "30"`, `net_amount "955"`; POST ด้วย `expected_wht_amount "30"` → payout `wht_rate "3"`,
  `wht_amount "30"`, `net_amount "955"`, `wht_payee` ตรง profile; `expected_wht_amount "29"` → 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED`; rate ไม่ตั้ง → `enabled=false` + POST 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`;
  ยอด ฿500 rate `"35"` fee `"400"` → GET `net_amount` null (กฎ 25a — owner 2026-12-21 Q1) + POST 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM` (net ≤ 0); ขอบ net = 0 พอดี (fee `"485"` rate `"3"`) → GET null + POST 400 เดียวกัน, net 0.01 → `"0.01"`; approve → body ที่ mock ได้ `amount` = 95500 สตางค์; เปลี่ยน rate หลังขอถอน → payout เดิมคง snapshot;
  `POST /admin/affiliate/payouts` (manual, verified) rate `"3"` → draft `wht_amount`/`net_amount = amount − wht`; rate ไม่ตั้ง → 400 `AFFILIATE_WHT_RATE_REQUIRED` ไม่มีแถว; draft ที่ไม่มี snapshot → mark-paid 400 code เดิม;
  portal `GET /affiliate/me/payouts` ไม่มี key `wht_payee`, admin `GET /admin/affiliate/payouts[/:id]` ไม่มี `wht_payee`; unit `check:go-live`: rate ไม่ตั้ง → FAIL ข้อความมีชื่อค่าตั้ง; static `xendit-ops-docs`:
  go-live checklist มีข้อตั้งอัตราหักภาษี ·
  **ส่วน XP-N22** (integration เดิมทุกไฟล์ที่สร้าง payout manual หรือถอน — grep `/admin/affiliate/payouts`, `me/withdrawals`, `withdrawal_fee` ใน `apps/backend/integration-tests/` 2026-12-20):
  `affiliate-admin`, `affiliate-admin-dates`, `affiliate-manual-payout-verified`, `affiliate-payee-verification`, `affiliate-reversal`, `affiliate-settings`, `affiliate-withdrawal-{approve,model,reject,request}`, `xendit-payout-{conflict-guard,reconcile,webhook}` ตั้ง rate `"0"`
  (`affiliate-settings`, `affiliate-withdrawal-request` ย้ายใน XP-N19 แล้ว — ส่วนที่เหลือ XP-N22) ผ่าน helper settings ใน `integration-tests/helpers/` (ไฟล์ที่ไม่เคยตั้งค่าธรรมเนียมก็ต้องตั้ง rate) และทุก `POST /affiliate/me/withdrawals` ส่ง `expected_wht_amount` → ผ่านโดยค่าที่คาดเดิม ☑ (XP-N22; payout manual ที่ seed ตรงแล้ว mark-paid มี snapshot `wht_rate`/`wht_amount` "0") ·
  **ส่วน XP-N23** ☑ (e2e เดิม): ไฟล์ที่สร้าง payout manual `admin-create-double-submit`, `admin-row-menu-return-focus`, `admin-table-long-text`, `affiliate-admin-forms`, `affiliate-admin-names`,
  `affiliate-admin-payout-create`, `affiliate-admin-payouts`, `affiliate-admin-row-actions`, `affiliate-portal-pages` + ไฟล์ถอน/ค่าตั้ง `xp-8a-payout-settings`, `xp-8b-payout-approve`, `xp-9-portal-withdraw`
  ตั้ง rate `"0"` ผ่าน helper (`e2e/support/`) และผ่าน — รายการสุดท้ายจาก grep (XP-N23 2026-12-21): helper `e2e/support/affiliate-settings.ts` (`setWithdrawalSettings`)
  ใช้ใน `admin-row-menu-return-focus`, `affiliate-admin-forms`, `affiliate-admin-names`, `affiliate-admin-payout-create`, `affiliate-admin-payouts`, `affiliate-admin-row-actions`,
  `affiliate-portal-pages`, `xp-9-portal-withdraw` + `kyc-6c-payee-profile` (ตั้งค่าธรรมเนียม + ขอถอนผ่าน API ส่ง `expected_wht_amount` จาก withdrawable);
  `admin-create-double-submit` (mock POST payout), `admin-table-long-text`/`xp-8b-payout-approve` (payout ใส่ตรงใน DB) และ `xp-8a-payout-settings` (ตั้งเฉพาะค่าธรรมเนียม; เคส XP-N20 ตั้งอัตราเอง) ผ่านโดยไม่ต้องแก้
- AC-440 (XP-N20, กฎ 43f) ☑ e2e `xp-8a-payout-settings.spec.ts` (เพิ่ม, `lng=en`): ตั้ง `affiliate-withdrawal-wht-rate` "3" → บันทึก → reload เห็น "3"; "40" → error i18n ใต้ช่อง ไม่มี request สำเร็จ;
  e2e `xp-9-portal-withdraw.spec.ts` (เพิ่ม): การ์ดและ dialog มี `affiliate-withdraw-wht` ที่มี "3%" และยอดภาษีแบบเงินไทย, ยอดสุทธิ = ยอด − ภาษี − ค่าธรรมเนียม (ค่าจาก API ไม่คำนวณใน storefront);
  ยอด ฿500 อัตรา 35% ค่าธรรมเนียม 400 (net ≤ 0 → `net_amount: null`) → การ์ดมี `affiliate-withdraw-no-net` ข้อความไทย ไม่มีปุ่มถอน ไม่มียอดติดลบ;
  e2e `xp-8b-payout-approve.spec.ts` (เพิ่ม): บรรทัดย่อยภาษีใต้ยอดในตาราง Payouts และใน prompt Approve, ตารางไม่ล้นที่ 1280 (AC-46/50 เดิม); Vitest `withdraw-card.test.tsx` (เพิ่ม) แถวภาษี + เหตุ `no_net`; i18n parity en/th
- AC-441 (XP-N21, กฎ 44) ☑ integration `affiliate-wht-export.spec.ts`: payout paid 2 รายการ (xendit + manual) ในช่วง + 1 นอกช่วง + 1 `requested` → CSV มี 2 แถวข้อมูล + header ตามลำดับคอลัมน์ของกฎ 44, ขึ้นต้นด้วย BOM;
  (owner 2026-12-21) `reversed` ในช่วงไม่อยู่ในไฟล์, ช่วง `[2020-01-01, 2020-02-01)` ไทย → ชื่อไฟล์ `affiliate-wht-20200101-20200131.csv`, 501 แถว (เกิน 1 batch) ครบไม่ซ้ำเรียง `paid_at, id`;
  `tax_id` เต็มจาก snapshot (แก้ profile หลังจ่ายแล้ว CSV ยังเป็นค่าเดิม), `cache-control: no-store`; ไม่มี token admin → 401; `paid_from` ไม่มี offset / ช่วง 367 วัน → 400;
  parse ด้วย parser RFC 4180 เล็กใน test (ไม่เพิ่ม dependency) ได้ค่าตรง: ที่อยู่ที่มี `,`, `"` และขึ้นบรรทัด คงครบในช่องเดียว; ชื่อขึ้นต้น `=`/`+`/`-`/`@`/tab/CR → ค่ามี `'` นำหน้า;
  คอลัมน์ `amount`/`wht_amount` ไม่มี `'`; บรรทัดลงท้าย CRLF;
  spy logger ไม่มี `tax_id`/ชื่อ; ไม่มีไฟล์ใหม่ในโฟลเดอร์ของ File Module; e2e admin (`lng=en`): ปุ่ม "Export WHT" (role + ชื่อใน wrapper `affiliate-payouts-table` — ADR-018) → เลือกช่วง → ได้ download ชื่อ
  `affiliate-wht-*.csv` (ตรวจด้วย `page.waitForEvent("download")`); กดซ้ำได้ request เดียว
- AC-449 (XP-N24, กฎ 45d–f) unit `src/modules/affiliate/utils/__tests__/wht-rdprep.unit.spec.ts`: payout snapshot 2 รายการ (`raw_amount` "1000", `raw_wht_rate` "3", `raw_wht_amount` "30", `paid_at` 2027-01-31T17:30:00Z)
  → 2 แถว 17 ช่อง แถวแรก `<ช่อง 1>|1|<tax_id>|-|<first>||<last>|01/02/2570|1000.00|30.00|1|3.00|<address_line>|<subdistrict>|<district>|<province>|<postal>`
  (วันที่ข้ามเที่ยงคืนเวลาไทย + ปี พ.ศ.) โดย `<ช่อง 1>` = ค่าของแบบที่นักบัญชียืนยัน (กฎ 45d — planner ใส่ค่าจริงตอนแก้กฎ 45 ให้เหลือทางเดียว) และไม่เท่ากับ `ค่านายหน้า` เมื่อแบบเป็น `pnd3`;
  ชื่อที่มี `|`/CRLF/tab → แทนด้วยช่องว่าง; `address_line` "12/3 ซอย 4" คง `/`;
  `raw_amount` "1234.5" → `1234.50` และ "1000" → `1000.00`, `raw_wht_amount` "37.03" → `37.03` (formatter ไม่ปัดซ้ำ), `raw_amount` "1234567890123456.78" → `1234567890123456.78` (เกินความแม่นของ float — `Number` ได้ `.75` — อ่าน raw ผ่าน `MathBN`)
- AC-450 (XP-N24, กฎ 45b–c) integration `affiliate-wht-rdprep-export.spec.ts`: payout `paid` 2 รายการในเดือน + 1 นอกเดือน (ขอบเวลาไทย) + 1 `requested` + 1 `reversed`
  → 200 `text/plain; charset=utf-8`, 3 byte แรกไม่ใช่ BOM, `Content-Disposition` ตามรูปแบบ, `Cache-Control: no-store`, 2 บรรทัดคั่น CRLF ลำดับ `paid_at, id`;
  เดือนที่มี payout `paid` ไม่มี snapshot → 409 `AFFILIATE_WHT_SNAPSHOT_MISSING` + `payout_ids`; snapshot มีแต่ `wht_payee.tax_id`/`first_name`/`district`/`province`/`postal_code`
  ว่างทีละช่อง (แก้ DB ใน test) → 409 เดียวกัน `payout_ids` มี id นั้น และ body ไม่มีแถวข้อมูล; เดือนว่าง → 200 body ว่าง
- AC-451 (XP-N24, กฎ 45) integration ไฟล์เดียวกัน: ไม่มี admin session → 401; `tax_month` `2027-13`/`2027-1`/ขาด และมี key `form` (ไม่มี param นี้ — owner 2026-12-21) → 400 `invalid_data`;
  log ของ request ไม่มี `tax_id` (ดักที่ `Transport.prototype.log` แบบ `line-email-request.spec.ts`)
- AC-452 (XP-N24, กฎ 45g–h) e2e `xp-n24-wht-rdprep-export.spec.ts` (`lng=en`, `page.clock` ตั้งเวลา 2027-02-10 เวลาไทย): Payouts → Export WHT → เลือก RD Prep
  → ไม่มี element `affiliate-wht-export-form`; `affiliate-wht-export-month` ค่าเริ่ม = 2027-01 → เลือกเดือนที่มี payout paid → ดาวน์โหลดได้ชื่อ `affiliate-wht-<แบบที่ยืนยัน>-<YYYY>-<MM>.txt`
  และบรรทัดแรกมี 17 ช่องคั่น `|`; กดซ้ำระหว่างโหลดยิง request เดียว; `page.route` ตอบ 409 `AFFILIATE_WHT_SNAPSHOT_MISSING` → toast = ข้อความ en ของ i18n key ของ code นี้
  (อ่านจาก `src/admin/i18n/json/en`) และไม่ใช่ message ดิบ; static unit: `production.md` go-live checklist มีทั้ง 3 ข้อของกฎ 45h

### AC follow-up r63 (owner อนุมัติรายการ 2026-12-22 — ไม่ใช่ประตูก่อน merge develop/go-live; ไม่มีกฎธุรกิจใหม่)
- AC-454 (XP-N25 — scale ของ export กฎ 44/45) ☑ model `affiliate_payout` มี index `(status, paid_at)` ผ่าน `.indexes()` ของ DML แล้วสร้าง migration ด้วย `db:generate` ของ module affiliate
  (ไม่เขียน SQL เอง; snapshot อัปเดต); integration `affiliate-wht-export.spec.ts` (เพิ่ม): `select indexdef from pg_indexes where tablename = 'affiliate_payout'` มีแถวเดียวที่ index บน `(status, paid_at)`
  และมี `WHERE (deleted_at IS NULL)`; เคสเดิมของ AC-441 ผ่านโดยไม่แก้ค่าที่คาด; `db:generate` ซ้ำบน branch ไม่สร้าง migration ใหม่ (ระบุผลใน PR)
- AC-455 (XP-N26 — nit N2 ใน `docs/evidence/affiliate-xendit/XP-N20/REPORT.md`) ☑ portal `/th/affiliate/payouts` ที่ 375px และ 1280px (e2e `xp-9-portal-withdraw.spec.ts` เพิ่ม — ข้อมูลเดิมของไฟล์ (แถว xendit ฿1,000 อัตรา 3%) และเคสใหม่ ฿999.99 อัตรา 2.75% ค่าธรรมเนียม 15 (ข้อมูลของ nit N2 — ภาษี ฿27.49 · ค่าธรรมเนียม ฿15 · เข้าบัญชี ฿957.50) ที่ล้มบนโค้ดก่อนแก้ — review #953):
  ทุก `affiliate-payout-wht`/`affiliate-payout-fee`/`affiliate-payout-net` อยู่บรรทัดเดียวกับคำสุดท้ายของป้ายหน้าตัวมัน ("ภาษีหัก ณ ที่จ่าย"/"ค่าธรรมเนียม"/"เข้าบัญชี") — `top` ของ `getBoundingClientRect()` ของยอด
  ต่างจาก `top` ของ rect สุดท้ายของ `Range` ที่ครอบ text node ของป้าย ≤ 1px; หน้าไม่มี scroll แนวนอน (`scrollWidth ≤ clientWidth`); ป้ายสถานะ `affiliate-payout-status` ยังบรรทัดเดียว (เดิม — qa #857)
- AC-456 (XP-N27 — zod 4 รัน `.refine` ของ object แม้ช่องข้างในไม่ผ่าน) ☑ unit ใหม่ `src/api/admin/affiliate/__tests__/validators-date-range.unit.spec.ts` (`safeParse` ตรง):
  `AdminCreatePayout` `{ affiliate_id, period_from: "abc", period_to: <ISO ถูก> }` → `success = false` และทุก issue มี `path[0] = "period_from"` (ไม่มี issue ข้อความ "period_to must be after period_from");
  `period_to: "abc"` กับ `period_from` ถูก → issue เฉพาะ `period_to` ที่เป็น error รูปแบบวันเวลา; `AdminCreateAffiliateProgram` `ends_at: "abc"`/`starts_at: "abc"` แบบเดียวกัน (ไม่มี "ends_at must be after starts_at");
  `AdminWhtExportParams` `paid_from: "abc"` → ไม่มี issue ช่วงวันที่ (ล็อกพฤติกรรมเดิม — XP-N21); กันถอย: ค่าถูกทั้งคู่แต่ปลาย ≤ ต้น → issue ช่วงวันที่ที่ path เดิม (`period_to`/`ends_at`/`paid_to`) ข้อความเดิม;
  ค่าถูกและเรียงถูก → `success = true`; integration เดิมที่ตรวจ 400 ของสาม route ผ่านโดยไม่แก้
- AC-457 (XP-N28 — บทเรียน CLAUDE.md "อย่าปล่อย error ของ axios หลุดออกจาก test") ☑ unit ใหม่ `src/__tests__/plain-http-error.unit.spec.ts`: helper `integration-tests/helpers/http-error.ts` — interceptor ติดตั้งใน `beforeAll` ภายใน `testSuite` (proxy `api` ของ `medusaIntegrationTestRunner` เป็น `undefined` จน runner สร้าง axios ใน `beforeAll` — ติดตั้งระดับ body ได้ TypeError)
  แปลง error แบบ axios ที่มี circular reference (`e.request.res.req = e.request`) + `response: { status: 409, data: { code: "X" }, headers, config }` → `Error` ที่ `message` = `409 {"code":"X"}`,
  `response` = `{ status, data }` เท่านั้น และ `JSON.stringify` ไม่ throw; error ที่ไม่มี `response` (network) → `Error` ที่ message มี `e.message` และ `response` = undefined;
  `integration-tests/http/affiliate-admin.spec.ts` ติดตั้ง helper เป็น response interceptor ของ `api` **ครั้งเดียว**ต่อ suite (ไม่ใช่ใน `beforeEach` — interceptor สะสม) → ทุก `.catch((e) => e.response)` เดิมยังได้ `status`/`data`
  (ไฟล์ไม่อ่าน `headers`/`config` ของ response — grep 2026-12-22) และไฟล์ผ่านใน CI (worker) โดยไม่แก้ค่าที่คาด; static ในไฟล์ unit เดียวกัน: `affiliate-admin.spec.ts` import helper นี้,
  เรียก `installPlainHttpErrors(` ครั้งเดียวใน `beforeAll` หลัง `testSuite:` และไม่อ่าน `headers`/`config`/`request` ของ response ที่ได้จาก error (planner r64 — XP-N31 ข้อ (ข): แก้ AC ให้ครอบ static ที่ XP-N28 ทำเกิน
  แทนการลด test เพราะ XP-N32 ใช้ static ชุดนี้ตรวจทุกไฟล์ที่ติดตั้ง helper — ไม่ต้องแก้โค้ด)
- AC-458 (XP-N29 — nit review #946) ☑ unit `src/modules/affiliate/utils/__tests__/wht-export.unit.spec.ts` (เพิ่ม): `streamWhtExport` คืน `Promise<void>` (ไม่มีผู้ใช้ค่า boolean — route ไม่อ่าน);
  `page(skip)` reject กลาง stream → `streamWhtExport` reject ด้วย error เดิม, ไม่เรียก `end()`, ไม่ query ต่อ; unit ใหม่ของ route `src/api/admin/affiliate/__tests__/wht-export-route.unit.spec.ts` (req/res ปลอม
  แบบ `payee-document-stream.unit.spec.ts`): `page(0)` reject → handler throw ก่อนตั้ง header (error handler ตอบ JSON), `page(500)` reject หลังเขียนแล้ว → `res.destroy()` 1 ครั้ง + logger.warn
  `affiliate_wht_export_stream_failed code=<code ของ error หรือ unknown>` และ log ไม่มีค่าใดจาก `wht_payee` ของ fixture; `waitForDrainOrClose` ไม่เปลี่ยน (คืน void อยู่แล้ว)

### AC follow-up r64 (owner 2026-12-22 "ทำงานเล็กที่เหลือได้เลย" — ไม่ใช่ประตูก่อน merge develop/go-live; ไม่มีกฎธุรกิจ/ADR ใหม่)
- AC-460 (XP-N30 — `docs/evidence/affiliate-xendit/XP-N26/REPORT.md` ข้อสังเกต: ที่ 320 ขอบขวาตารางอยู่ที่ x=333 หน้าล้นแนวนอน 13px จาก `whitespace-nowrap` ของ XP-N26) ☑ #964 portal `/th/affiliate/payouts` ที่ **320**, 375 และ 1280px
  (e2e `xp-9-portal-withdraw.spec.ts` — สามชุดข้อมูล ค่าธรรมเนียม 15 ทุกชุด: สองชุดของ AC-455 (แถว xendit ฿1,000 อัตรา 3% และ ฿999.99 อัตรา 2.75%) และชุด ฿123,456.78 อัตรา 2.75%
  (ภาษี ฿3,395.06 · เข้าบัญชี ฿120,046.72 — ข้อมูลที่ qa XP-N26 วัดได้ขอบขวาตาราง x=333)):
  (1) หน้าไม่มี scroll แนวนอน (`document.documentElement.scrollWidth ≤ clientWidth`) — **ล้มที่ 320 บนโค้ดก่อนแก้ด้วยชุด ฿123,456.78** (สองชุดของ AC-455 ไม่ล้นที่ 320 บนโค้ดเดิม —
  ขอบขวาตาราง x=292 — จึงล้มที่ข้อ (2) U+00A0 แทน; `docs/evidence/affiliate-xendit/XP-N30-tests.txt`);
  (2) ทุกคู่ `affiliate-payout-wht`/`-fee`/`-net` อยู่บรรทัดเดียวกับคำสุดท้ายของป้ายหน้าตัวมัน (เกณฑ์เดิมของ AC-455: ระยะ `top` ≤ 1px) และ text node ของป้ายลงท้ายด้วย U+00A0
  (ไม่ใช่ช่องว่างธรรมดา) — `getComputedStyle(<ยอด>.parentElement).whiteSpace` ไม่ใช่ `nowrap` (ตัด nowrap ของคู่ทิ้ง; ป้ายยาวตัดบรรทัดภายในป้ายได้);
  คำประสมในป้าย (ภาษีหัก, ที่จ่าย, ค่าธรรมเนียม, เข้าบัญชี) อยู่บรรทัดเดียว (U+2060 แบบ AC-415 — `Range.getClientRects` ไม่ว่างและ `top` เดียว) และ `textContent` ของยอดไม่มี U+2060 (qa #964 D1);
  (3) ป้ายสถานะ `affiliate-payout-status` ยังบรรทัดเดียว (เดิม); (4) helper ใน e2e ที่วัดด้วย `getClientRects()` (`labelAmountGap`, `wordLineCount`) คืนจำนวน rect ด้วย
  และ test assert `> 0` ก่อนอ่าน rect สุดท้าย/นับบรรทัด (nit review XP-N26 — rect ว่างเคยทำ `last.top` เป็น TypeError หรือนับได้ 0 แบบเงียบ); AC-415/AC-455 เดิมผ่านโดยไม่แก้ค่าที่คาด
- AC-461 (XP-N31 ข้อ (ก) — nit review XP-N25) ☑ #961 (train #965) `src/modules/affiliate/utils/wht-export.ts` export `whtExportFilters(paid_from, paid_to)` (= `{ status: "paid", paid_at: { $gte, $lt } }`) และ
  `WHT_EXPORT_ORDER` (= `{ paid_at: "ASC", id: "ASC" }`) ที่ route `wht-export/route.ts` ใช้ตรงๆ ใน `listAffiliatePayouts`; integration AC-454 สร้าง SQL ของ `EXPLAIN` จากสองค่านี้
  (แปลง `status` เท่ากับ, `paid_at` `$gte`/`$lt`, ลำดับ key ของ order → `WHERE … AND deleted_at IS NULL ORDER BY …`) แทน SQL เขียนมือ — ตัวแปลงใน test throw เมื่อพบ key/operator อื่น
  (route เปลี่ยน filter แล้ว test ล้มแทนการผ่านเงียบ — unit ของตัวแปลง: `{ method: "xendit" }` หรือ `paid_at: { $lte }` → throw); plan ยังมี `Index Cond` ของ `status`/`paid_at` เหมือนเดิม;
  integration เดิมของ AC-441 ผ่านโดยไม่แก้ค่าที่คาด
- AC-462 (XP-N31 ข้อ (ค) — nit review XP-N29) ☑ #961 (train #965) `wht-export.ts` export `WHT_EXPORT_STREAM_FAILED_LOG = "affiliate_wht_export_stream_failed"`; route ใช้ค่าคงที่นี้ใน `logger.warn` และ
  `wht-export-route.unit.spec.ts` assert ด้วยค่าคงที่ (ข้อความ log ที่ออกจริงเท่าเดิม — `affiliate_wht_export_stream_failed code=<code|unknown>`); static ในไฟล์ unit เดียวกัน: string `affiliate_wht_export_stream_failed`
  ปรากฏใน `apps/backend/src/**/*.ts` (ไม่นับ `__tests__`) ครั้งเดียว — ที่ `wht-export.ts`
- AC-463 (XP-N32a) ☑ #962 (train #965) static ใน `src/__tests__/plain-http-error.unit.spec.ts` เปลี่ยนจากตรวจ `affiliate-admin.spec.ts` ไฟล์เดียว เป็นวนทุก `integration-tests/http/*.spec.ts` ที่ import `installPlainHttpErrors`
  (หาด้วย glob ไม่ใช่รายชื่อเขียนมือ — PR ของ XP-N32b/c ไม่ต้องแก้ไฟล์นี้) แต่ละไฟล์ผ่านเกณฑ์ static ของ AC-457 (เรียกครั้งเดียวใน `beforeAll` หลัง `testSuite:`, ไม่อ่าน `headers`/`config`/`request` ของ response จาก error)
  และจำนวนไฟล์ที่พบ ≥ 24 (`affiliate-admin` + กลุ่ม a 23 ไฟล์); ติดตั้ง helper ในไฟล์กลุ่ม a (คอลัมน์ไฟล์ของ XP-N32a) — ไม่แก้ค่าที่คาดของ test ใด (diff ของไฟล์ spec มีแค่บรรทัด import + `beforeAll`) และทุกไฟล์ผ่านใน CI
  (ผล test อยู่ใน PR body ของ #962/#965 — ไม่มีไฟล์ `-tests.txt` เพราะ task id ที่มีตัวอักษรต่อท้าย `XP-N32a` ไม่ผ่าน `TASK_ID` ของ `apps/storefront/e2e/support/evidence-rules.ts`; เช่นเดียวกับ AC-464/465)
- AC-464 (XP-N32b) ☑ #963 (train #965) ติดตั้ง helper ในไฟล์กลุ่ม b แบบเดียวกับ AC-463 (ไม่แก้ค่าที่คาด, diff แค่ import + `beforeAll`) และทุกไฟล์ผ่านใน CI + static ของ AC-463 หลัง sync
  (ผล test ใน PR body ของ #963/#965)
- AC-465 (XP-N32c) ☑ #966 ติดตั้ง helper ในไฟล์กลุ่ม c แบบเดียวกัน + static ความครบ (ไฟล์ unit เดียวกับ AC-463): ทุก `integration-tests/http/*.spec.ts` ที่เรียก `api.<get|post|delete|put|patch>`
  (รวมแบบข้ามบรรทัด `api\n  .post(`) import `installPlainHttpErrors` ยกเว้นรายชื่อยกเว้นคงที่ในไฟล์ test (`NOT_INSTALLED` จำนวน **5** ไฟล์ที่อ่าน `headers` ของ response จาก error — คอลัมน์ไฟล์ของ XP-N32c;
  ต้องมีเหตุผลต่อไฟล์) → รายชื่อไฟล์ที่ขาด `== []`; ไฟล์ในรายชื่อยกเว้นต้องมีอยู่จริง, เรียก `api`, ไม่ import helper และยังอ่าน `.response.headers` (กันรายชื่อค้าง);
  จำนวนไฟล์เป็น**ขั้นต่ำ** ไม่ล็อกตายตัว (กัน glob/regex พังเงียบจนเจอ 0 ไฟล์ — PR ที่เพิ่มไฟล์ integration ไม่ต้องแก้ test): เรียก `api` ≥ 104 ไฟล์, ติดตั้ง helper ≥ 99 ไฟล์ (ค่า ณ XP-N32c: 104 = 99 + ยกเว้น 5);
  ไฟล์ใหม่จาก develop ตอน sync ที่เรียก `api` แต่ไม่ติดตั้ง → test นี้ล้ม (ตั้งใจ) (ผล test ใน PR body ของ #966)

### AC XP-N33 (planner 2026-12-22 ปิดรอบ r64 — ข้อสังเกต N1–N4 ใน `docs/evidence/affiliate-xendit/XP-N30/REPORT.md`; ไม่ใช่ประตู; เลย์เอาต์ < 640px ตาม Q-R64-1 = ก — owner ตอบ 2026-12-22)
ที่มา (วัดจากโค้ดหน้า + qa XP-N30; ตัวเลขของ qa เป็นพิกัดขอบขวา x ไม่ใช่ความกว้าง — review #967): ที่ 320 `content-container` (`px-6`) ให้กรอบเนื้อหา x 24–296
(กว้าง **272px**) แต่ตาราง 4 คอลัมน์เมื่อยอดหลักแสนมีขอบขวาที่ x=310 > 296 (กว้าง ~286px > 272px) ทั้งที่คอลัมน์งวด/วันที่จ่ายถูกบีบจนตัดทุกช่องว่างแล้ว
→ เติม padding ระหว่างคอลัมน์หรือห้ามตัดกลางวันที่ใน 4 คอลัมน์ทำให้หน้าล้น (AC-460 (1) ล้ม) จึงต้องลดคอลัมน์บนจอแคบ:
ต่ำกว่า `sm` (640px) ตารางแสดง 2 คอลัมน์ "ยอด"/"สถานะ" — งวดเป็นบรรทัดย่อยในเซลล์ยอด, วันที่จ่ายเป็นบรรทัดย่อยใต้ป้ายสถานะ; ตั้งแต่ 640px คง 4 คอลัมน์เดิม
(2 คอลัมน์ต้องพอดี 272px ที่ 320: ป้ายสถานะ "รอแอดมินอนุมัติ" ~95px + padding → เซลล์ยอด ~170px)
**red บนโค้ดเดิม**: e2e หา element ด้วย testid ใหม่ซึ่งไม่มีในโค้ดเดิม → commit แรกของ builder เพิ่ม `data-testid` อย่างเดียว (ไม่แตะ class/โครงสร้าง/ข้อความ — เลย์เอาต์เดิม)
แล้วรัน e2e เก็บผล red ใน `docs/evidence/affiliate-xendit/XP-N33-tests.txt`; assertion แต่ละข้อของ AC-466–468 ต้องรันได้แยกกัน (`expect.soft` หรือแยก step)
เพื่อให้เห็นว่าข้อที่ระบุ "ล้มบนเลย์เอาต์เดิม" ล้มด้วยเหตุผลของตัวเอง ไม่ใช่เพราะหา locator ไม่เจอหรือล้มที่ AC-466 (1) ก่อน
ชุดข้อมูล = สามชุดของ AC-460 (แถว `requested` "รอแอดมินอนุมัติ" — ป้ายสถานะยาวสุด, งวดสองวันที่, วันที่จ่าย "–") ที่ 320, 375, 1280 + แถว `paid` ของ test AC-387 (฿530 "โอนแล้ว") ที่ 375 และ 1280
- AC-466 (XP-N33 — N2, N3) ☑ #968 portal `/th/affiliate/payouts` (e2e `xp-9-portal-withdraw.spec.ts`):
  (1) ตาราง `affiliate-payouts-table`: จำนวน `th` และ `td` ของแถวแรก `affiliate-payout-row` ที่ `display ≠ none` = 2 ที่ 320/375 และ = 4 ที่ 1280;
  (2) ระยะห่างคอลัมน์ ≥ 8px: ในแถวหัวตารางและแถวแรก ทุกคู่เซลล์ที่ติดกันและแสดงอยู่ — `left` ของ union ของ `Range.getClientRects()` ของ text node ทุกตัวในเซลล์ขวา
  ลบ `right` ของ union เดียวกันของเซลล์ซ้าย ≥ 8 (rect ไม่ว่าง — assert `> 0` ก่อนคำนวณ) — **ล้มที่ 320 บนเลย์เอาต์เดิมที่เพิ่มแค่ testid ด้วยชุด ฿123,456.78** ("2569฿123,456.78" ระยะ 0px);
  (3) ตารางอยู่ในกรอบเนื้อหาของ `affiliate-payouts-page`: `table.left ≥ page.left + paddingLeft − 0.5` และ `table.right ≤ page.right − paddingRight + 0.5`
  (`getBoundingClientRect` + `getComputedStyle`) — **ล้มที่ 320 บนเลย์เอาต์เดิมที่เพิ่มแค่ testid ด้วยชุด ฿123,456.78** (ขอบขวาตาราง x=310 > ขอบขวาเนื้อหา x=296);
  (4) AC-387, AC-455 และ AC-460 (1)–(4) ผ่านโดยไม่แก้ค่าที่คาด **ยกเว้นข้อเดียว** (ใน test ของ AC-387): เช็กของ qa #857 ที่ 375 `th:nth-child(4)` ("วันที่จ่าย") บรรทัดเดียว
  → ที่ 375 หัวคอลัมน์นี้ `toBeHidden()` และย้ายเช็กบรรทัดเดียว (`oneLine` เดิม) ไปที่ 1280 (planner อนุญาต — หัวคอลัมน์ไม่แสดงบนจอแคบตาม Q-R64-1 = ก)
- AC-467 (XP-N33 — N1) ☑ #968 งวดและวันที่จ่ายไม่ตัดกลางวันที่:
  (1) ที่ 320/375 `affiliate-payout-period-compact` แสดงและอยู่ใน `td` เดียวกับ `affiliate-payout-net` (`closest("td")` เท่ากัน) ส่วน `affiliate-payout-period` (เซลล์งวด) `toBeHidden()`;
  ที่ 1280 กลับกัน; `-compact` มีอักษรไทย (ป้าย "งวด" นำหน้า — ตรวจด้วย regex อักษรไทย);
  (2) ใน wrapper ที่แสดง: `affiliate-payout-period-from` และ `-to` (หาแบบ scoped ใน wrapper) แต่ละตัว `Range.getClientRects()` ของข้อความไม่ว่างและมี `top` (ปัด) ค่าเดียว
  (วันที่ "21 ธ.ค. 2569" ไม่แตกบรรทัด) และข้อความ (normalize ช่องว่าง/U+00A0) เท่ากันระหว่าง wrapper ทั้งสอง;
  (3) wrapper ที่แสดงกินไม่เกิน 2 บรรทัด (จำนวน `top` ที่ต่างกันของ rect ของ text node ทั้งหมดใน wrapper ≤ 2) — **ล้มที่ 320 บนเลย์เอาต์เดิมที่เพิ่มแค่ testid** (เซลล์งวด `affiliate-payout-period` 5–6 บรรทัด — วัดที่เซลล์นี้เพราะบนเลย์เอาต์เดิมยังไม่มี `-compact`);
  (4) แถว `paid` ของ test AC-387 หลัง "โอนแล้ว": ที่ 375 `affiliate-payout-paid-at-compact` แสดงใน `td` เดียวกับ `affiliate-payout-status`, บรรทัดเดียว (rect ไม่ว่าง, `top` เดียว)
  ขึ้นต้นด้วยคำนำหน้า "จ่าย" + U+00A0 (qa XP-N33 N1 — แยกจากวันสิ้นงวดและ screen reader ไม่อ่านวันที่ลอยๆ; session หลักตัดสิน 2026-12-22)
  และส่วนวันที่หลังคำนำหน้าตรงกับ `affiliate-payout-paid-at` (เซลล์วันที่จ่ายที่ซ่อน); ที่ 1280 `affiliate-payout-paid-at` แสดงบรรทัดเดียวและ `-compact` `toBeHidden()`;
  แถว `requested` (ชุดของ AC-460) ไม่มี `affiliate-payout-paid-at-compact` (`toHaveCount(0)` ใน row) และ `affiliate-payout-paid-at` = "–"
- AC-468 (XP-N33 — N4) ☑ #968 บรรทัดย่อย `affiliate-payout-breakdown` (span ที่ครอบคู่ภาษี/ค่าธรรมเนียม/เข้าบัญชี): ทุกตัวคั่น "·" อยู่บรรทัดเดียวกับยอดหน้าตัวมัน —
  `top` ของ rect ของ "·" (`Range` ครอบอักขระนั้น) ต่างจาก `top` ของ rect สุดท้ายของ pair span ก่อนหน้า ≤ 1px (ไม่มีบรรทัดขึ้นต้นด้วย "·") ที่ 320/375/1280 ทุกชุดข้อมูล
  (จำนวนตัวคั่นที่วัด = จำนวนคู่ − 1 และ > 0); ข้อนี้เป็นกันถอย ไม่บังคับ red บนโค้ดเดิม (qa พบที่ 375 บนเลย์เอาต์ 4 คอลัมน์ ซึ่งความกว้างเซลล์เปลี่ยนตาม AC-466) —
  ระบุผลบนเลย์เอาต์เดิมที่เพิ่มแค่ testid ใน `XP-N33-tests.txt`

### AC follow-up r65 (planner 2026-12-22 — owner "ทำทั้งหมดเลย"; ข้อสังเกต N2/N3 ใน `docs/evidence/affiliate-xendit/XP-N33/REPORT.md` + nit; ไม่ใช่ประตู)
ที่มา XP-N34 (วัดจาก `page.tsx` หลัง #968): `td` มีแค่ `pr-4`/`sm:pr-4` ไม่มี padding แนวตั้ง และไม่ตั้ง `vertical-align` (ค่าเริ่ม `middle`) → ป้ายสถานะลอยกลางเซลล์เมื่อเซลล์ยอดสูงหลายบรรทัด (N3);
`table-layout: auto` แบ่งความกว้างตาม max-content → เหตุผล `affiliate-payout-failure` ("ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน") ดึงคอลัมน์สถานะเป็น 109px ที่ 320 คอลัมน์ยอดเหลือ 163px ทุกแถวสูงขึ้น (N2)
**red บนโค้ดเดิม**: commit แรกของ builder เพิ่มแค่ `data-testid="affiliate-payout-amount"` (span inline ครอบยอดหลัก `convertToLocale(...)` — ไม่แตะ class/โครงสร้างอื่น) แล้วเก็บผล red ใน
`docs/evidence/affiliate-xendit/XP-N34-tests.txt`; assertion แต่ละข้อรันแยกกันได้ (`expect.soft` หรือแยก step) แบบ XP-N33 ·
ชุดข้อมูล = สามชุดของ AC-460 ที่ 320/375/1280 + ชุดใหม่ "หลายสถานะ" ของ affiliate เดียว: แถว `failed` `INVALID_DESTINATION` (approve + `settleXenditPayout` ทางเดียวกับ test AC-388)
แล้วขอถอนใหม่เป็นแถว `requested` (กฎ 2: failed คืนยอดให้ถอนใหม่ได้) ที่ 320/375/1280
- AC-472 (XP-N34 — N3) ☑ #974 ทุกชุดข้อมูล ที่ 320/375/1280: (1) ทุก `td` ที่แสดงของทุก `affiliate-payout-row` มี computed `paddingTop` ≥ 8px, `paddingBottom` ≥ 8px และ `verticalAlign` = `"top"` —
  **ล้มบนเลย์เอาต์เดิม** (0px / `middle`); (2) ป้ายตรงบรรทัดแรกของยอด: |กึ่งกลางแนวตั้งของ `affiliate-payout-status` (`getBoundingClientRect`) − กึ่งกลางแนวตั้งของ rect แรกของ
  `Range.getClientRects()` ของข้อความใน `affiliate-payout-amount`| ≤ 6px (rect ไม่ว่าง — assert `> 0` ก่อน) — **ล้มที่ 320 และ 375 บนเลย์เอาต์เดิม** (เซลล์ยอดมีบรรทัดย่อย breakdown + งวด)
- AC-473 (XP-N34 — N2) ☑ #974 ชุด "หลายสถานะ": (1) ที่ 320 และ 375 ทุกแถว ความกว้างของ td สถานะ (`closest("td")` ของ `affiliate-payout-status`) ≤ ความกว้างสูงสุดของ `affiliate-payout-status`
  ในตาราง + `paddingLeft` + `paddingRight` ของ td นั้น + 1px — **ล้มที่ 320 บนเลย์เอาต์เดิม** (td 109px > ป้ายยาวสุด "รอแอดมินอนุมัติ");
  (2) ที่ 320/375/1280 ทุก rect ของข้อความ `affiliate-payout-failure` อยู่ในกรอบเนื้อหาของ td (`left ≥ td.left + paddingLeft − 0.5`, `right ≤ td.right − paddingRight + 0.5` — ตัดบรรทัดในคอลัมน์ ไม่ล้น),
  หน้าไม่ล้นแนวนอน (`noHorizontalOverflow` เดิม) และตารางอยู่ในกรอบเนื้อหาตามเกณฑ์ AC-466 (3);
  (3) ที่ 1280 `affiliate-payout-failure` บรรทัดเดียว (จำนวน `top` ที่ปัดแล้วต่างกัน = 1 — กันถอย: แก้เฉพาะ < 640px ไม่บีบคอลัมน์สถานะของ desktop)
- AC-474 (XP-N34 — กันถอย) ☑ #974 AC-387, AC-388, AC-455, AC-460 (1)–(4) และ AC-466–AC-468 ผ่านโดยไม่แก้ค่าที่คาด (ไม่แก้บรรทัด assertion เดิม — มีแต่เพิ่ม); ใน `XP-N34-tests.txt`
  ระบุผลบนเลย์เอาต์เดิมที่เพิ่มแค่ testid: ข้อที่ล้มต้องเป็นเฉพาะข้อที่ AC-472/473 ระบุว่าล้ม
- AC-475 (XP-N35 ข้อ (ก)) ☑ #973 e2e AC-387 ฟังก์ชัน `expectPaidAt` (`xp-9-portal-withdraw.spec.ts`) ที่ < 640px: `textContent` ดิบ (ไม่ normalize) ของ `affiliate-payout-paid-at-compact`
  ขึ้นต้นด้วย `"จ่าย\u00a0"` (`startsWith` — แบบเช็ก `endsWith("\u00a0")` ของป้าย AC-455; ในโค้ด test เขียน escape `\u00a0` ไม่ใช่อักขระดิบ); เช็ก prefix/วันที่เดิมคงไว้ไม่แก้ค่าที่คาด;
  red = รันกับ mutant ในเครื่อง (แทน U+00A0 หลัง "จ่าย" ใน `page.tsx` ด้วยช่องว่างธรรมดา — ไม่ commit) แล้วเช็กใหม่ล้มขณะเช็กเดิมผ่าน — บันทึกใน `docs/evidence/affiliate-xendit/XP-N35-tests.txt`
- AC-476 (XP-N35 ข้อ (ข)) ☑ #973 `apps/backend/integration-tests/http/affiliate-tracking.spec.ts` test "cart metadata.affiliate_token": `api.post` สร้าง cart (บรรทัด 144) และแก้ metadata (146)
  ผ่าน wrapper `raw(...)` ของไฟล์ (error ของ axios ไม่หลุดออกจาก test); สร้าง cart แล้ว assert status 2xx ก่อนใช้ `data.cart.id`; ค่าที่คาดเดิมไม่เปลี่ยน (`updated.status` 200, metadata, 404, 401);
  ไฟล์ยังอยู่ใน `NOT_INSTALLED` (จำนวน 5 เท่าเดิม — ไม่ import helper ของ XP-N28) · static ใหม่ใน `src/__tests__/plain-http-error.unit.spec.ts`: ใน `affiliate-tracking.spec.ts`
  จำนวน `api.<get|post|put|patch|delete>(` = จำนวนที่อยู่ใน `raw(` (regex `raw\(\s*api\.(get|post|put|patch|delete)\(` — รวมแบบข้ามบรรทัด) และ ≥ 5 (ค่า ณ 2026-12-22: 5 = ห่อแล้ว 3 + บรรทัด 144/146) — **ล้มบนโค้ดเดิม** (2 ตัวไม่ห่อ)
- AC-477 (XP-N36 — ข้อ (ค) ของ XP-N35 แยกเพราะแตะ config/CI นอก xendit) ☑ #980 spec e2e ที่เขียนค่าตั้ง global `affiliate_setting` (เรียก `setWithdrawalSettings(`, query `affiliate_setting`
  หรือ `/admin/affiliate/settings` — grep 2026-12-22: `admin-row-menu-return-focus`, `affiliate-admin-forms`, `affiliate-admin-names`, `affiliate-admin-payout-create`, `affiliate-admin-payouts`,
  `affiliate-admin-row-actions`, `affiliate-portal-pages`, `kyc-6c-payee-profile`, `xp-8a-payout-settings`, `xp-9-portal-withdraw` = 10 ไฟล์) รันใน project Playwright แยก `chromium-affiliate-settings`
  ที่ตั้ง `workers: 1` (`testProject.workers` — มีใน `@playwright/test` 1.64.1 ที่ pin) ไม่ขนานกันเองเมื่อรันในเครื่องหลาย worker:
  (1) unit (project `unit`) ไฟล์ใหม่ `e2e/affiliate-settings-project.unit.spec.ts`: import config แล้วตรวจว่า project `chromium-affiliate-settings` มี `workers` = 1 และ `testMatch` ครอบไฟล์ชุดเดียวกับ
  ผล grep ของ `e2e/*.spec.ts` (ไม่รวม `*.unit.spec.ts`) ด้วย regex ข้างต้น — **ไม่ใช่รายชื่อเขียนมือใน test** (spec ใหม่ที่เขียน setting แล้วไม่อยู่ใน project → ล้ม); จำนวน ≥ 10;
  project `chromium` ไม่ match ไฟล์ชุดนี้ (`testIgnore`) — **ล้มบนโค้ดเดิม** (ไม่มี project);
  (2) `.github/workflows/ci.yml` คำสั่ง e2e ของ job `storefront-e2e` ระบุทั้ง `--project=chromium` และ `--project=chromium-affiliate-settings` (static อยู่ที่ `apps/backend/src/__tests__/ci-workflow.unit.spec.ts` test "(a) storefront-e2e-shard"
  ที่อ่าน `ci.yml` อยู่แล้ว — ไม่ใช่ไฟล์ unit ของ (1); กัน test ชุดนี้หลุดจาก CI);
  (3) `playwright test --list --project=chromium --project=chromium-affiliate-settings` นับ test ได้เท่ากับ `--list --project=chromium` บน base (ไม่มี test หาย/ซ้ำ) — ผลทั้งสองบันทึกใน
  `docs/evidence/affiliate-xendit/XP-N36-tests.txt`; ไม่แก้ค่าที่คาดของ e2e ใด
- AC-478 (XP-N37 — เตรียมรับ SFUI-N1 ของ develop: spec 09 กฎ 115, AC-487) ☑ #972 `<Spinner` สองจุดที่มีแค่บน feature:
  (1) `UploadingLabel` (`src/modules/affiliate/components/payee-documents/register-upload.tsx` — อยู่ในปุ่มส่งของ `register-form` และ `line-register-form`) และ
  (2) `loadingNote` (`src/modules/affiliate/components/payee-fields/payee-address-fields.tsx`, testid `affiliate-payee-address-loading`) —
  ทั้งสองมี class `motion-reduce:animate-none` (ส่งผ่าน `className` — `Spinner` ของ shadcn รวมด้วย `cn` และ spread props ทับค่าเริ่ม) และตัวใน (1) มี `aria-hidden="true"`
  (ไม่ให้อ่านซ้ำกับข้อความปุ่ม); ยังส่ง `aria-label="กำลังโหลด"` ทั้งสองจุดตาม static AC-270 (`e2e/sfui-26-forms.unit.spec.ts`) ไม่แก้ `src/components/ui/spinner.tsx`;
  ตรวจด้วย Vitest ที่ render component จริง (ไม่ mock `Spinner`): (1) ใหม่ `register-upload.test.tsx` render `<UploadingLabel />` → `svg` มี class `motion-reduce:animate-none`
  และ `animate-spin`, `aria-hidden="true"`; (2) เพิ่มเคสใน `payee-address-fields.test.tsx` ตอนสถานะกำลังโหลด → `svg` ใน `affiliate-payee-address-loading` มี class `motion-reduce:animate-none`
  — **ทั้งสองล้มบนโค้ดเดิม**; AC-270 และ test เดิมของ `payee-address-fields` ผ่านโดยไม่แก้ค่าที่คาด

### AC follow-up r66 (planner 2026-12-23 — owner "ทำทั้งหมดเลย แบ่ง branch และลำดับให้ดีเหมือนเดิม"; qa #974; ไม่ใช่ประตู)
- AC-520 (XP-N38, กฎ 38(c)) ☑ #997 (1) Vitest `withdraw-card.test.tsx` (เคส "เหตุของ failed จาก failure_code"): ค่าที่คืนของ `INVALID_DESTINATION`/`ACCOUNT_NAME_MISMATCH` มี U+2060 ระหว่าง "ถูก" กับ "ต้อง"
  และระหว่าง "ติดต่อ" กับ "ร้าน" (regex ในโค้ด test เขียนแบบ escape ไม่ใส่อักขระดิบ — แบบ test ของ `amount_changed` เดิม) และเมื่อตัด U+2060 ออกเท่ากับข้อความเดิมทุกตัวอักษร (**ล้มบนโค้ดเดิม** ท่อน U+2060);
  (2) e2e `xp-9-portal-withdraw.spec.ts` ชุด "หลายสถานะ" ของ AC-473 ที่ 320 และ 375: `Range` ครอบ substring "ถูก…ต้อง" และ "ติดต่อ…ร้าน" ใน text node ของ `affiliate-payout-failure`
  (หา offset หลังตัด U+2060 — helper ใหม่) → `getClientRects()` ไม่ว่าง และ `top` (ปัด) ค่าเดียวต่อ substring (**ล้มบนโค้ดเดิม** ที่ 320 — qa #974) + คำที่ builder ผูกเพิ่มในข้อความที่สองตรวจแบบเดียวกัน
  ในชุดข้อมูลที่ทำให้แถว `failed` ด้วยรหัสอื่น (ถ้ามี — ไม่งั้นครอบด้วย (1));
  (3) assertion เดิมที่เทียบข้อความเหตุผล (`toContainText("ข้อมูลบัญชีไม่ถูกต้อง")` ที่ `xp-9-portal-withdraw.spec.ts:738` และ `:1077`) เทียบหลังตัด U+2060 (ไม่เปลี่ยนข้อความที่คาด —
  `toContainText` ไม่ normalize U+2060) และ `toBe` เดิมของ `withdraw-card.test.tsx:405-412` เทียบหลังตัด U+2060 เช่นกัน; AC-388, AC-460, AC-472–AC-474 ผ่านโดยไม่แก้ค่าที่คาดอื่น ·
  ก่อน push grep ข้อความทั้งสองใน `e2e/` + `src/**/*.test.*` แล้วรันทุกไฟล์ที่อ้าง (CLAUDE.md)

### AC follow-up r67 (planner 2026-12-23 — owner "เปิด r67 ทำทั้งหมด"; review #997 + owner ตัดสิน `aria-busy`; ไม่ใช่ประตู)
- AC-530 (XP-N39, กฎ 38(d)) ☑ #1008 Vitest `withdraw-card.test.tsx` (เคส "เหตุของ failed จาก failure_code"): `payoutFailureMessage(row({ status: "failed", failure_code: "REJECTED_BY_CHANNEL" }))`
  `toBe("โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้")` กับค่าดิบ (ไม่ผ่าน `readable`) + `not.toMatch` regex ของ U+2060 (ในโค้ด test เขียนแบบ escape ไม่ใส่อักขระดิบ); **mutant ในเครื่อง** (ไม่ commit): ใส่ `${WJ}` กลางคำในข้อความนี้ใน
  `messages.ts` → test **ล้ม** (เดิมผ่าน — บันทึกผลทั้งสองใน `docs/evidence/affiliate-xendit/XP-N39-tests.txt`); assertion อื่นของเคสเดิม (AC-520 (1)(3)) ผ่านโดยไม่แก้ค่าที่คาด
- AC-531 (XP-N40, กฎ 46) ☑ #1022 (1) Vitest (render ของจริง ไม่ mock `Button`/`Spinner`): `SubmitButton` ที่ได้ `busy` → `<button>` มี `aria-busy="true"` + `disabled` และ children เดิม
  (ไม่ใช่ "กำลังดำเนินการ..."); ไม่ส่ง `busy` → ไม่มี `aria-busy`; (2) Vitest ของฟอร์มสมัคร (ไฟล์ test เดิมของ `register-form`/`line-register-form` หรือใหม่ — builder เลือก):
  ทำให้ `upload.uploading` = true (action ที่สมัครผ่านแล้วอัปโหลดค้าง) → ปุ่ม `affiliate-register-submit` (และ `affiliate-line-complete-submit`) `aria-busy="true"` + disabled +
  ข้อความ "กำลังอัปโหลดเอกสาร…" (**ล้มบนโค้ดเดิม** ท่อน `aria-busy`); (3) AC-478, AC-270, AC-487, AC-499–500 (static/unit ของ develop ที่ sync มา) และ e2e สมัคร affiliate เดิม
  (`kyc-6c*`, `affiliate-register*` ที่อ้าง testid ทั้งสอง — grep) ผ่าน

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: lock ตามหัวข้อ Workflows (timeout 5 วิ, ttl 30 วิ — 90 วิ (`XENDIT_PAYOUT_LOCK_TTL_S`) สำหรับ workflow ที่เรียก Xendit ใต้ lock — กฎ 28 XP-N8; step แยกต่อ key — LINE-N1);
  webhook/job ขอ lock ไม่ได้ → 503/ข้าม ไม่รอนาน · job เรียงคิวด้วย `reconcile_checked_at` (กฎ 29 XP-N8)
- idempotency / กันโอนซ้ำ: Xendit idempotency key = payout id; ส่ง create ได้เฉพาะ approve และ job ภายใน `XENDIT_RESEND_WINDOW` (1 ชม. — ต้อง < อายุ key ที่ XP-11 ยืนยัน; ถ้า XP-11 พบอายุสั้นกว่า
  ให้ลดค่าใน PR ก่อน merge); webhook/resolve ใช้ GET อย่างเดียว; เลยเพดาน = หยุด + คนตรวจ; webhook ซ้ำ/สลับลำดับ = no-op ด้วย state machine + สถานะจาก `GET`
- เงิน: `MathBN` ทุกจุด (amount/fee/net เป็น BigNumber ตั้งแต่ผลรวม, ×100 → สตางค์, เทียบยอดจาก Xendit); storefront ไม่คำนวณเงิน
- external call อยู่ step สุดท้ายของ workflow ที่ส่ง create; ไม่มี compensation ใดเรียก Xendit
- scale: ถอนได้ทีละคำขอต่อ affiliate; job อ่านเฉพาะ `processing` (index `(method, status, updated_at)`)
- observability: log info/warn ชื่อ event `xendit_payout_*` พร้อม payout id/สถานะ/`failure_code` เท่านั้น; ops alert ตามกฎ 15; ไม่ log body ของ Xendit (กฎ 17)
- PII: เลขบัญชีเต็มเฉพาะใน DB + request ไป Xendit; evidence/screenshot ใช้เลขบัญชีปลอมของ test mode เท่านั้น

## Test plan: unit / integration / e2e, mapped to AC numbers
| ระดับ | AC |
|---|---|
| unit (backend jest) | AC-373, AC-374, AC-375 (contract ของ mock), AC-376 (`isXenditPayoutReady`, `buildPayout`), AC-379 (spy lock), AC-384 (ค่าเพดาน), AC-389, AC-394 (resolvable + static runbook), AC-395 (client log, truncate, static), AC-396 (schema, i18n), AC-399, AC-400 (job mark ล้ม), AC-401 (static), AC-404, AC-408 (`destinationLabel`), AC-409 (2), AC-411 (รหัส + fixture + static), AC-412 (`maximumNetFor`, `validateApprovableStep`, static), AC-414 (`payoutActionErrorMessage`, contract mock), AC-415 (toast เพดานจัดรูปแบบ en/th), AC-416 (routing PromptPay, log `errors[]` กรองแล้ว, contract mock) |
| integration http (ทีละไฟล์ในเครื่อง; mock เริ่มเป็น process ลูกแบบ `integration-tests/helpers/line.ts`) | AC-376–AC-384, AC-390, AC-394, AC-395, AC-400, AC-401, AC-403 (3), AC-409 (1)(3), AC-412, AC-416 (approve PromptPay กับ mock ใหม่) |
| e2e admin + qa | AC-385, AC-386, AC-396, AC-401 (prompt + aria), AC-403 (1), AC-408 (prompt), AC-414 (toast เกินเพดาน), AC-415 (toast เพดานจัดรูปแบบ) |
| e2e portal + qa (CI เริ่ม `tools/xendit-mock` แบบ line-mock ใน job `storefront-e2e`) | AC-387, AC-388, AC-397, AC-402 (+ Vitest), AC-403 (2), AC-407 (+ Vitest), AC-410 (Vitest), AC-413 (+ Vitest), AC-415 (คำไม่ตัดกลางที่ 375 + Vitest) |
| manual ก่อน merge เข้า develop (owner มีบัญชี) | XP-11 |
| XP-N24 (กฎ 45 — build หลัง Q-XP-11 ตอบ) | unit AC-449 (formatter `src/modules/affiliate/utils/wht-rdprep.ts`) · integration AC-450, AC-451 · e2e AC-452 (+ static `production.md` 3 ข้อของกฎ 45h ใน AC-452) · manual (นักบัญชี): ลองนำเข้า RD Prep เดือนแรกจริง (45h ข้อ 3 — ไม่ใช่ CI) |
| follow-up r63 | unit AC-456, AC-457, AC-458 · integration AC-454 (+ `affiliate-admin.spec.ts` ผ่านใน CI — AC-457) · e2e + qa AC-455 |
| follow-up r64 | e2e + qa AC-460 (320/375/1280) · integration AC-461 (+ unit ตัวแปลง) · unit AC-462 · unit static + integration ที่ติดตั้ง helper ผ่านใน CI AC-463–AC-465 |
| XP-N33 | e2e + qa AC-466–AC-468 (320/375/1280; ก่อน push รัน e2e ทุก spec ที่อ้างหน้า payouts ของ portal: `xp-9-portal-withdraw`, `affiliate-portal-pages`, `affiliate-portal-polish`, `kyc-6c-payee-profile`) + unit `sfui-baseline` (ข้อความไทย "งวด"/"วันที่จ่าย" ยังอยู่) |
| XP-N34 | e2e + qa AC-472–AC-474 (320/375/1280 + ชุดหลายสถานะ; ก่อน push รัน e2e ทุก spec ที่อ้างหน้า payouts แบบ XP-N33) |
| XP-N35 | e2e AC-475 (+ mutant ในเครื่อง) · unit static + integration `affiliate-tracking.spec.ts` (ทีละไฟล์) AC-476 |
| XP-N36 | unit (project `unit`) AC-477 (1) · unit jest backend `ci-workflow.unit.spec.ts` AC-477 (2) · `playwright test --list` AC-477 (3) · รัน 10 ไฟล์ของ project ใหม่ในเครื่องด้วย `--workers=4` ผ่าน (ผลใน `XP-N36-tests.txt`) |
| XP-N37 | Vitest AC-478 (`register-upload.test.tsx` ใหม่ + เคสใน `payee-address-fields.test.tsx`) + `test:e2e:unit sfui-26-forms` (AC-270 ยังผ่าน) |
| XP-N38 | Vitest AC-520 (1) · e2e + qa AC-520 (2)(3) (320/375/1280 ชุดหลายสถานะ; ก่อน push รัน e2e ทุก spec ที่อ้างหน้า payouts ของ portal แบบ XP-N33) |
| XP-N39 | Vitest AC-530 (+ mutant ในเครื่อง) |
| XP-N40 | Vitest AC-531 (1)(2) · `test:e2e:unit sfui-26-forms` + e2e สมัคร affiliate ที่อ้าง testid ปุ่มส่งทั้งสอง (CI) AC-531 (3) |
Xendit จริงไม่ถูกเรียกใน CI เลย (ไม่มี secret Xendit ใน repo/CI)

## Tasks (each = one PR เข้า `feature/xendit-payout`, ≤ ~400 LOC รวม test, ordered, with dependencies)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-1 | module `xendit-payout` (client `fetch` create/get + `toXenditPayoutRequest` + `banks.ts`) + ลงทะเบียนตาม env + guard/`check:go-live` (env) + `.env.example` | `src/modules/xendit-payout/**`, `medusa-config.ts`, `src/lib/prod-guards.ts`, `src/scripts/check-go-live.ts`, `.env.example`, unit | ~200 + ~180 test | AC-373, AC-374 | ADR-050 accepted, PR spec นี้ | — |
| XP-2 | ☑ Xendit จำลอง `tools/xendit-mock/server.mjs` + helper integration | `tools/xendit-mock/server.mjs`, `integration-tests/helpers/xendit.ts`, unit contract | ~250 + ~120 test | AC-375 | PR spec นี้ (∥ XP-1) | — |
| XP-3 | ☑ data model payout (สถานะ/field ใหม่ + migration + index) + SQL กฎ 2 + `buildPayout` BigNumber + validator `payout_info` + `isXenditPayoutReady` + admin GET mask | `src/modules/affiliate/models/payout.ts`, `migrations/`, `service.ts`, `utils/{payout,payout-info}.ts`, `src/api/admin/affiliate/validators.ts`, admin payouts route, integration | ~180 + ~200 test | AC-376 | XP-1 (`XENDIT_TH_BANK_CODES`) — ∥ XP-2 | — |
| XP-3b | ☑ ค่าธรรมเนียมถอน: model `AffiliateSetting` (แถวเดียว `scope` unique) + migration + key ใน `MedusaService` + workflow `update-affiliate-settings` (lock + upsert) + `GET/POST /admin/affiliate/settings` + `check:go-live` ข้อค่าธรรมเนียม | `src/modules/affiliate/models/affiliate-setting.ts` (ใหม่), `src/modules/affiliate/migrations/` (ใหม่), `src/modules/affiliate/service.ts`, `src/modules/affiliate/utils/withdrawal-fee.ts` (parse/validate), `src/workflows/affiliate/affiliate-settings.ts`, `src/api/admin/affiliate/settings/route.ts`, `src/api/admin/affiliate/{middlewares,validators}.ts`, `src/scripts/check-go-live.ts`, integration (`query.graph`) | ~150 + ~180 test | AC-377 | **XP-3** (แตะ `service.ts`, `migrations/` + `.snapshot-affiliate.json`, admin `validators.ts` เดียวกัน — migration ต้องสร้างต่อจากของ XP-3 จึงไม่ทำขนาน); `check-go-live.ts` ชนกับ XP-1 (ตัวหลัง sync) | — |
| XP-N1 | ☑ `payout_info` ของ `POST /admin/affiliate/affiliates/:id` แทนที่ทั้งก้อน (ไม่ merge) + compensation คืนทั้งก้อน (กฎ 23; พบใน XP-8a #849) | `src/workflows/affiliate/update-affiliate.ts`, unit, integration | ~30 + ~150 test | AC-390 | — (ก่อน XP-5a) | — |
| XP-4 | ☑ portal API: `GET /affiliate/me/withdrawable`, `POST /affiliate/me/withdrawals` + workflow `request-affiliate-withdrawal` + allow-list payouts + error codes | `src/workflows/affiliate/affiliate-withdrawal.ts` (ใหม่), `src/api/affiliate/me/{withdrawable,withdrawals}/route.ts`, `src/api/affiliate/{middlewares,validators}.ts`, `me/payouts/route.ts`, `modules/affiliate/errors.ts`, integration | ~220 + ~180 test (ถ้าเกินแยก allow-list + AC-379 เป็น XP-4b) | AC-378 (+ static ไม่มี `toNumber()` ในทางถอน — ข้อย่อย AC-376), AC-379 | XP-3, XP-3b | — |
| XP-5a | ☑ workflow approve + `sendXenditPayoutStep` + `POST …/approve` | `src/workflows/affiliate/approve-affiliate-withdrawal.ts` (แยกไฟล์ลด conflict กับ XP-5b — #854), `src/api/admin/affiliate/payouts/[id]/approve/route.ts`, admin middlewares, integration | ~180 + ~200 test | AC-380 | XP-1, XP-2, XP-4, XP-N1 | — |
| XP-5b | ☑ workflow reject + `POST …/reject` + guard method ของ mark-paid/cancel (กฎ 1) | `affiliate-withdrawal.ts`, `payouts/[id]/reject/route.ts`, `affiliate-payout.ts`, admin validators, integration | ~100 + ~150 test | AC-381 | XP-4 (∥ XP-5a; ชน `affiliate-withdrawal.ts`/middlewares ตัวหลัง sync) | — |
| XP-6a | ☑ webhook route + `apply-xendit-payout-status` (fetch, link id, state machine, entry → paid) | `src/api/hooks/xendit/payout/route.ts`, `src/workflows/affiliate/apply-xendit-payout-status.ts`, integration | ~220 + ~180 test | AC-382 | XP-5a | — |
| XP-6b | ☑ ops alert ทุกเหตุของกฎ 15 (ยกเว้น `unconfirmed`/`stuck`) + `reversed` + PII spy | `apply-xendit-payout-status.ts`, `src/lib/ops-alert.ts` (ถ้าต้องเพิ่ม type), integration | ~80 + ~180 test | AC-383 | XP-6a | — |
| XP-7 | ☑ job `xendit-payout-reconcile` + `resend-xendit-payout` + เพดาน + `POST …/resolve` | `src/jobs/xendit-payout-reconcile.ts`, `src/workflows/affiliate/resend-xendit-payout.ts`, `payouts/[id]/resolve/route.ts`, `src/api/admin/affiliate/{middlewares,validators}.ts` (route resolve), integration | ~180 + ~220 test | AC-384 | XP-6b | — |
| XP-8a | ☑ admin: ส่วนค่าธรรมเนียม + drawer ข้อมูลรับเงิน (account type + bank code) | `src/admin/components/affiliate/{withdrawal-fee-section,payout-info-drawer}.tsx`, `src/admin/routes/affiliate/page.tsx`, `src/admin/lib/affiliate.ts`, i18n `ecom-affiliate` en/th, e2e | ~220 + ~150 test | AC-385 | XP-3, XP-3b (∥ XP-4..7) | ✓ |
| XP-8b | ☑ admin: ตาราง Payouts สถานะใหม่ + Approve/Reject | `payouts-table.tsx`, `reject-prompt.tsx` (ใหม่ แบบ `mark-paid-prompt.tsx`), `lib/affiliate.ts`, i18n, e2e, `ci.yml` (เริ่ม mock ใน e2e — ตัวแรกที่ต้องใช้) | ~250 + ~150 test | AC-386 | XP-5a, XP-5b (∥ XP-6/7); ชน `lib/affiliate.ts`/i18n/`page.tsx` กับ XP-8a (ตัวหลัง sync) | ✓ |
| XP-9 | ☑ portal: การ์ดถอน + dialog (ปลายทาง mask) + สถานะไทยในแถว payout | `app/[countryCode]/(main)/affiliate/payouts/page.tsx`, `modules/affiliate/components/withdraw-card/**` (ใหม่), `lib/data/affiliate-portal.ts`, ESLint path ไทย, Vitest, e2e | ~250 + ~150 test | AC-387, AC-388 | XP-4, XP-6a, XP-8b (`ci.yml` เริ่ม mock) | ✓ |
| XP-N2 | ☑ e2e AC-387 ข้อย่อย approve/webhook: เปลี่ยนการตั้งสถานะใน DB ของ `xp-9-portal-withdraw.spec.ts` (processing/paid/failed) เป็น `POST /admin/affiliate/payouts/:id/approve` + Xendit จำลอง `SUCCEEDED`/`FAILED` ผ่าน webhook จริง (พบใน review #857) | `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` | ~60 test | AC-387 (ข้อย่อย approve/webhook) | XP-6a, XP-8b (`ci.yml` เริ่ม mock) | ✓ |
| XP-N4 | ☑ ตาราง Payouts admin: Period สองบรรทัดให้ไม่ล้นที่ 1280 ในกรณีวันเวลายาวสุด + e2e D1 ตรึงข้อมูลเลวสุดแบบ deterministic (e2e D1 en ล้มใน CI ของ train #866 — #867) | `payouts-table.tsx`, `e2e/xp-8b-payout-approve.spec.ts` | ~20 + ~60 test | AC-386 | XP-8b | ✓ |
| XP-10 | ☑ เอกสาร ops: `production.md` หัวข้อ Xendit + runbook `unconfirmed`/resolve + ขั้นตั้งค่าธรรมเนียมในหน้า admin + go-live ข้อใหม่ | `docs/ops/production.md`, static unit | ~80 + ~60 test | AC-389 | XP-7, XP-3b (∥ XP-8/9) | — |
| XP-11 | ☑ **ผ่าน 2026-12-21** (รอบใหม่: `po-ab17aec3…` `ACCEPTED` → webhook → `paid`/`SUCCEEDED` ด้วยชื่อ/ที่อยู่ไทยจาก profile ที่ verified — ผลค้นคว้า (8); เพดาน v3 = v2 + ยอดเกิน → sync 400 `INVALID_VALUE_ERROR` — ผลค้นคว้า (9); **ค่าธรรมเนียมจริงของ Xendit: owner 2026-12-21 เลื่อนไปตรวจตอน go-live** (`production.md` go-live ข้อ 19 ผูก Q-XP-1 — v3 ไม่มี field ค่าธรรมเนียม); บัญชี test mode ของ owner พอสำหรับ XP-11 — ส่วน live ของ Q-XP-1 ยังค้างจนถึง go-live) **manual (owner + session หลัก)** — Xendit test mode จริง: โอน THB เข้าบัญชีธนาคาร (~~+ PromptPay mobile/national ID~~ — ตัดแล้วตามกฎ 41; รอบใหม่ใช้ชื่อ/ที่อยู่จาก profile ที่ verified — กฎ 40), webhook จริงถึง `/hooks/xendit/payout`, ยืนยัน field บังคับ/`routing_type` (ธนาคารยังส่ง SWIFT ได้ไหม — กฎ 36a)/**อายุ idempotency key (≥ `XENDIT_RESEND_WINDOW`)**/ค่าธรรมเนียมจริง/**เพดานของ v3 เท่ากับ v2** (ธนาคาร 700,000; ~~PromptPay 2,000,000~~ — ตัดแล้วตามกฎ 41) และผลของยอดเกินเพดาน (400 `INVALID_VALUE_ERROR` หรือ `FAILED` + `DESTINATION_MAXIMUM_LIMIT` — กฎ 37g); **ยืนยันแล้ว 2026-12-20 (API v2 `payouts_channels`)**: รหัสธนาคาร (แก้ใน XP-N13) + เพดาน v2 (แก้ใน XP-N14) — เรียกซ้ำแล้วเทียบกับ fixture ของ AC-411; **ยืนยันแล้ว 2026-12-20 (probe `POST /v3/payouts`)**: ธนาคาร `SWIFT` ใช้ได้ + routing ของ PromptPay (แก้ใน XP-N16 — กฎ 39); `recipient.address` ต้องมี `city` + `street_line_1` (แก้แล้วใน spec 13 KYC-5a — ที่อยู่จริงจาก profile); **ยืนยันแล้ว 2026-12-20 รอบสอง**: อายุ idempotency key ≥ 1 ชม. (ผลค้นคว้า (6)) + ชื่อ/ที่อยู่ไทยใช้ได้ (ผลค้นคว้า (7)) — รอบใหม่เหลือโอนจริงด้วย profile ที่ verified; ส่วนต่างจาก mock → PR แก้ `toXenditPayoutRequest`/`banks.ts`/mock/เพดานก่อน; evidence `docs/evidence/affiliate-xendit/XP-11/REPORT.md` | — | — | กฎ 21 | XP-1..10 + Q-XP-1 (บัญชี Xendit) | ✓ |
ลำดับ: (XP-1 ∥ XP-2) → XP-3 → XP-3b → XP-4 (+ XP-N1) → (XP-5a ∥ XP-5b) → XP-6a → XP-6b → XP-7; XP-8a หลัง XP-3 + XP-3b; XP-8b หลัง XP-5a + XP-5b; XP-9 หลัง XP-6a + XP-8b; XP-10 หลัง XP-7 ·
XP-11 (+ XP-N5, XP-N8, XP-N13, XP-N14 — กฎ 21) = ประตูก่อน merge เข้า develop · integration หนัก (XP-3..7) — จำกัดพร้อมกันตามเครื่อง · port ของ mock ต่อ agent ต้องไม่ซ้ำ (helper ใช้ port ว่าง)

**follow-up หลัง XP-10 (planner 2026-12-19 จากโน้ต review/qa #842–#867 — ตรวจกับโค้ดที่ `a73ba8e1` แล้ว)** — XP-N5 เป็นประตูก่อน merge เข้า develop เหมือน XP-11 (เงินจริง);
XP-N3/N6/N7 เป็น hygiene ไม่บังคับก่อน merge (แนะนำให้เสร็จก่อน)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N5 | ☑ **เงินจริง** payout ที่เคยได้ HTTP 409 (ทุกรหัส) โค้ดไม่ปิดเป็น `failed` เอง: field `xendit_conflict_at` + migration, `duplicate` = ทุก 409, แขนง 409 ของ `sendXenditPayoutStep` ตั้ง `xendit_conflict_at` + `resend_stopped_at` (หยุดส่งซ้ำทันที), `checkXenditResendStep` ข้าม, `validateXenditResolvableStep` กัน not_found, code ใหม่, admin field list, runbook + ขั้น Q-XP-8 (review #864, #868) — แก้ค่าที่คาดของ `xendit-payout-reconcile.spec.ts:342-352` ("ไม่หยุดส่ง" → `resend_stopped_at` ไม่ว่าง) และ static `xendit-ops-docs.unit.spec.ts:245-272` | `models/payout.ts`, `migrations/` + `.snapshot-affiliate.json`, `modules/xendit-payout/errors.ts` + client unit, `workflows/affiliate/{approve-affiliate-withdrawal,resend-xendit-payout}.ts` + unit, `modules/affiliate/errors.ts`, `api/admin/affiliate/middlewares.ts`, `docs/ops/production.md`, `src/__tests__/xendit-ops-docs.unit.spec.ts`, integration ใหม่ + `xendit-payout-reconcile.spec.ts` | ~110 + ~280 test | AC-394 | — (∥ XP-N3/N6/N7; ชน `production.md` + `xendit-ops-docs.unit.spec.ts` กับ XP-N3 ตัวหลัง sync) | — |
| XP-N3 | ☑ hygiene backend: withdrawable `net_amount` null ใต้ขั้นต่ำ + `maximum_net`, entry หลายสกุลมี code, log status จริงของ reference ไม่ตรง, test `period_from`/compensation reject/truncate emoji, runbook แก้ค่าธรรมเนียมใน DB | `api/affiliate/me/withdrawable/route.ts`, `workflows/affiliate/affiliate-withdrawal.ts`, `modules/xendit-payout/{service,request}.ts` + unit, `docs/ops/production.md`, `xendit-ops-docs.unit.spec.ts`, integration `affiliate-withdrawal-request.spec.ts` | ~50 + ~200 test | AC-395 | — (∥ XP-N5/N6) | — |
| XP-N6 | ☑ hygiene admin: `CurrencyInput` ค่าธรรมเนียม + ข้อความช่วงของค่าติดลบ + toast i18n ตอนบันทึกล้ม, drawer ข้อมูลรับเงิน (toast เฉพาะช่องว่าง, `account_name` ≤ 255, prompt Clear), `sr-only` ป้าย Fee/Net | `src/admin/components/affiliate/{withdrawal-fee-section,payout-info-drawer,payouts-table}.tsx`, `src/admin/lib/{affiliate-settings,affiliate-account}.ts` + unit, i18n `ecom-affiliate` en/th, e2e `xp-8a`/`xp-8b` | ~90 + ~120 test | AC-396 | — (∥ XP-N3/N5/N7) | ✓ |
| XP-N7 | ☑ portal: notice `above_maximum` แทนปุ่มเมื่อยอดสุทธิเกินเพดาน (ใช้ `maximum_net` จาก XP-N3) | `modules/affiliate/components/withdraw-card/{index.tsx,messages.ts,withdraw-card.test.tsx}`, `lib/data/affiliate-portal.ts` (type), e2e `xp-9-portal-withdraw.spec.ts` | ~30 + ~80 test | AC-397 | **XP-N3** (`maximum_net`) | ✓ |

**follow-up รอบสอง (planner 2026-12-19 จาก review/qa #848–#872 — ตรวจกับโค้ดที่ `4956665d` แล้ว)** — ทำขนานได้ แต่มี**ไฟล์ร่วม 2 ไฟล์ที่แก้คนละหัวข้อ** (review #875): `docs/ops/production.md` (XP-N8 แก้หัวข้อ env/lock ของ Xendit `:269`, `:372` — กฎ 28d;
XP-N9 แก้ runbook "ล้าง `xendit_conflict_at` (Q-XP-8)" `:357-366` — กฎ 32) และ `apps/backend/src/__tests__/xendit-ops-docs.unit.spec.ts` (XP-N8 เพิ่ม `it` ของ lock/env — AC-399; XP-N9 แก้ `it` ของ SQL Q-XP-8
`:327-346` — AC-404) → ตัวที่ merge ทีหลัง/ตอนรวม train merge `origin/feature/xendit-payout` แล้ว resolve โดยเก็บทั้งสองฝั่ง และรัน `xendit-ops-docs.unit.spec.ts` ก่อน push;
XP-N8 เป็นงานเงิน/ops และเป็นประตูก่อน merge เข้า develop คู่กับ XP-N5/XP-11 (Q-XP-9 = ก, owner 2026-12-19 — กฎ 21); XP-N9 ไม่บังคับก่อน merge
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N8 | ☑ **เงิน/ops** ttl ของ lock ที่ครอบเวลาเรียก Xendit + clamp timeout (กฎ 28), job เรียงคิวด้วย `reconcile_checked_at` + `stuck` ไล่ทุกแถว (กฎ 29), `destination_preview` ของ admin payout แทนการดึง `payout_info` เต็มใน prompt อนุมัติ (กฎ 30) + `toMatchAriaSnapshot` ของบรรทัดย่อย Fee/Net (XP-N6 N1 — ไฟล์ e2e เดียวกัน) | `src/workflows/affiliate/{approve-affiliate-withdrawal,resend-xendit-payout,apply-xendit-payout-status}.ts` + unit ใหม่ `__tests__/xendit-payout-lock.unit.spec.ts`, `src/modules/xendit-payout/service.ts` + `__tests__/client.unit.spec.ts`, `src/jobs/xendit-payout-reconcile.ts`, `src/modules/affiliate/models/payout.ts`, `migrations/` + `.snapshot-affiliate.json`, `src/api/admin/affiliate/payouts/[id]/route.ts`, `src/admin/components/affiliate/payouts-table.tsx`, `src/admin/lib/{affiliate,affiliate-payout}.ts` + `__tests__/affiliate-withdrawal-review.unit.spec.ts`, integration `xendit-payout-reconcile.spec.ts` + `affiliate-withdrawal-approve.spec.ts`, e2e `apps/storefront/e2e/xp-8b-payout-approve.spec.ts`, **ไฟล์ร่วมกับ XP-N9 (คนละหัวข้อ)**: `docs/ops/production.md` (`:269`, `:372` — กฎ 28d) + `apps/backend/src/__tests__/xendit-ops-docs.unit.spec.ts` (`it` ของ lock/env) | ~145 + ~270 test (เกิน ~400 → แยกกฎ 30 + aria เป็น PR ที่สองของ task นี้) | AC-399, AC-400, AC-401 | — (∥ XP-N9) | ✓ (prompt อนุมัติ) |
| XP-N9 | ☑ UI/test/docs: dialog ถอนปิดปุ่มยืนยันเมื่อถอนไม่ได้ (กฎ 31), e2e `xp-8a` `toEqual` + ลบ comment ล้าสมัย, e2e `xp-9` ข้อ ฿0, assertion "ไม่มี alert unconfirmed" ของ AC-394 (2), runbook แยก `COMMIT;` (กฎ 32) | `apps/storefront/src/modules/affiliate/components/withdraw-card/{index.tsx,withdraw-card.test.tsx}`, `apps/storefront/e2e/{xp-9-portal-withdraw,xp-8a-payout-settings}.spec.ts`, `apps/backend/src/admin/lib/__tests__/affiliate-account.unit.spec.ts` (comment), `apps/backend/integration-tests/http/xendit-payout-conflict-guard.spec.ts`, **ไฟล์ร่วมกับ XP-N8 (คนละหัวข้อ)**: `docs/ops/production.md` (runbook Q-XP-8 `:357-366` เท่านั้น) + `apps/backend/src/__tests__/xendit-ops-docs.unit.spec.ts` (`it` ของ SQL Q-XP-8 `:327-346`) | ~30 + ~120 test | AC-402, AC-403, AC-404 | — (∥ XP-N8) | ✓ (portal dialog) |

**follow-up รอบสาม (planner 2026-12-19 จาก qa/review #877–#879 ของ train #880 — ตรวจกับโค้ดบน `origin/feature/xendit-payout` วันเดียวกัน)** — ไม่กระทบความถูกต้องของเงิน
ไม่บังคับก่อน merge เข้า develop (กฎ 21 ไม่เปลี่ยน); PR spec นี้แก้ spec 09 กฎ 74(a)/(c) ด้วย (ข้อยกเว้น `affiliate-withdraw-confirm-notice` — review #886); สองแถว**ไม่มีไฟล์ร่วม** ทำขนานได้ (XP-N10 = UI portal + admin, XP-N11 = test backend อย่างเดียว) — แต่ละตัวติ๊กเฉพาะ AC ของตัวเอง
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N10 | ☑ UI: dialog ถอนแสดงข้อความเดียวต่อเหตุ + notice แบบ destructive + ซ่อนปลายทางเมื่อถอนไม่ได้ (กฎ 33), `destinationLabel` ของ admin ใช้ U+00A0 ระหว่าง "••••" กับ 4 ตัวท้าย (กฎ 34) — ก่อน push รัน e2e ทุก spec ที่อ้างหน้า `/affiliate/payouts` และ prompt Approve (grep testid `affiliate-withdraw-`/`affiliate-payout-row-actions` ใน `apps/storefront/e2e/`) | `apps/storefront/src/modules/affiliate/components/withdraw-card/{index.tsx,messages.ts,withdraw-card.test.tsx}`, `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts`, `apps/storefront/e2e/sfui-21-consistency.unit.spec.ts` (static กฎ 74), `apps/backend/src/admin/lib/affiliate-payout.ts` + `__tests__/affiliate-withdrawal-review.unit.spec.ts`, `apps/storefront/e2e/xp-8b-payout-approve.spec.ts` | ~30 + ~130 test | AC-407, AC-408 | — (∥ XP-N11) | ✓ (portal dialog + admin prompt) |
| XP-N11 | ☑ test backend ที่ขาด: `destination_preview = null` หลัง Xendit 400, unit ตรึง `order` ของ job, stuck keyset กรณี `approved_at` เท่ากัน (ไม่แก้โค้ด — ถ้า test ใหม่ล้มบนโค้ดปัจจุบันให้หยุดรายงาน session หลัก) | `apps/backend/integration-tests/http/{affiliate-withdrawal-approve,xendit-payout-reconcile}.spec.ts`, `apps/backend/src/jobs/__tests__/xendit-payout-reconcile.unit.spec.ts` | ~110 test | AC-409 | — (∥ XP-N10) | — |

**follow-up รอบสี่ (session หลัก 2026-12-19 จาก qa/review #888–#889 ของ train #890)** — ถ้อยคำ/comment/เอกสาร ไม่กระทบเงิน ไม่บังคับก่อน merge เข้า develop (กฎ 21 ไม่เปลี่ยน);
qa = — เพราะเปลี่ยนเฉพาะสตริงของข้อความ error ที่ e2e/Vitest เดิมเทียบกับค่าคงที่ (AC-402, AC-407 (3)) จึงครอบคลุมการแสดงผลอยู่แล้ว
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N12 | ☑ ข้อความ `amount_changed` ไม่ชวนให้ยืนยัน (กฎ 35), comment `banks.ts` ระบุ U+00A0 (กฎ 34), บรรทัด Status บันทึกคำตัดสิน portal NBSP | `apps/storefront/src/modules/affiliate/components/withdraw-card/{messages.ts,withdraw-card.test.tsx}`, `apps/backend/src/modules/xendit-payout/banks.ts` (comment), spec นี้ | ~5 + ~5 test | AC-410 | — | — (สตริงเท่านั้น) |

**follow-up รอบห้า (planner 2026-12-20 จากผล `GET /payouts_channels?currency=THB` ของ Xendit test mode จริง — owner อนุมัติ XP-N13 2026-12-20; ตรวจกับโค้ดที่ `dcc9118a` แล้ว)** — **เงิน/การโอนจริง**:
ทั้งสองแถวเป็นประตูก่อน merge `feature/xendit-payout` → develop (Q-XP-10 = ก owner 2026-12-20 — กฎ 21); ทำตามลำดับ XP-N13 → XP-N14 (XP-N14 ใช้ fixture ของ XP-N13
และแตะ test ไฟล์เดียวกัน `affiliate-withdrawal-{request,approve}.spec.ts`, `xp-9-portal-withdraw.spec.ts`, `xp-8b-payout-approve.spec.ts`); แยกสองแถวเพราะรวมกันเกิน ~400 LOC
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N13 | ☑ **(เงิน)** รหัสธนาคาร 4 ตัวให้ตรง `channel_code` ของ Xendit + fixture ผล `payouts_channels` + test ผูกรหัส/ไม่ส่ง code ไป Xendit (กฎ 36) — แทนรหัสเดิมใน fixture ของ test ทุกไฟล์ (ไม่แตะ evidence); แก้ comment หัว `banks.ts:2-3` ("ยังยืนยันจากภายนอกไม่ได้") เป็นยืนยันแล้วกับ `payouts_channels` 2026-12-20 (review #892) | `apps/backend/src/modules/xendit-payout/banks.ts` + `__tests__/{banks.unit.spec.ts,fixtures/th-payout-channels.json}` (ใหม่), แทนค่าใน `apps/backend/integration-tests/http/{affiliate-payout-info-replace,affiliate-settings,affiliate-withdrawal-approve,affiliate-withdrawal-model,affiliate-withdrawal-reject,affiliate-withdrawal-request,xendit-payout-conflict-guard,xendit-payout-reconcile,xendit-payout-webhook}.spec.ts`, `apps/backend/src/{admin/lib/__tests__/{affiliate-account,affiliate-withdrawal-review}.unit.spec.ts,modules/affiliate/utils/__tests__/payout-info.unit.spec.ts,modules/xendit-payout/__tests__/client.unit.spec.ts,workflows/affiliate/__tests__/approve-affiliate-withdrawal.unit.spec.ts}`, `apps/storefront/e2e/{xp-8a-payout-settings,xp-8b-payout-approve,xp-9-portal-withdraw}.spec.ts` | ~5 + ~90 test + ~50 แทนค่า | AC-411 | — | — (ป้ายชื่อธนาคารที่แสดงไม่เปลี่ยน; e2e เดิมรันใน CI) |
| XP-N14 | ☑ **(เงิน)** เพดานยอดสุทธิตามชนิดปลายทาง (ธนาคาร 700,000 / PromptPay 2,000,000): withdrawable `maximum_net`, POST withdrawals, approve ใต้ lock, toast admin, notice portal บอกเพดาน, mock ปฏิเสธเกินเพดาน (กฎ 37) — ก่อน push รัน e2e ทุก spec ที่อ้าง `affiliate-withdraw-`/`affiliate-payout-row-actions`; แก้ comment `errors.ts:17` ("ยอดสุทธิ > 2,000,000") ให้ตรงเพดานตามปลายทาง (review #892) | `apps/backend/src/modules/xendit-payout/limits.ts` (ใหม่) + unit, `src/workflows/affiliate/{affiliate-withdrawal,approve-affiliate-withdrawal}.ts` + `__tests__/approve-affiliate-withdrawal.unit.spec.ts`, `src/api/affiliate/me/withdrawable/route.ts`, `src/modules/affiliate/errors.ts`, `src/admin/lib/affiliate-payout.ts` + `__tests__/affiliate-withdrawal-review.unit.spec.ts`, i18n `ecom-affiliate` en/th, `tools/xendit-mock/server.mjs` + `src/__tests__/xendit-mock.unit.spec.ts`, integration `affiliate-withdrawal-{request,approve}.spec.ts`, `apps/storefront/src/modules/affiliate/components/withdraw-card/{messages.ts,withdraw-card.test.tsx}`, e2e `xp-9-portal-withdraw.spec.ts`, `xp-8b-payout-approve.spec.ts` | ~70 + ~260 test | AC-412, AC-413, AC-414 | **XP-N13** (fixture + ไฟล์ test ร่วม) | ✓ (notice การ์ด/dialog portal + toast admin) |

**follow-up รอบหก (session หลัก 2026-12-20 จาก qa #894 N1/N2 — builder XP-N15 เพิ่มแถวนี้)** — การแสดงผล ไม่กระทบเงิน ไม่ใช่ประตูก่อน merge เข้า develop (กฎ 21 ไม่เปลี่ยน)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N15 | ☑ toast เกินเพดานของ admin แสดงเพดานด้วย `getLocaleAmount` (ไม่ใช่เลขดิบ ไม่ซ้ำหน่วย) + ข้อความ error ของ portal ไม่ตัด "ตรวจ / สอบ" (และ "ภาย / หลัง") ข้ามบรรทัดที่ 375 ด้วย U+2060 (กฎ 38); ปรับถ้อยคำกฎ 37e — ก่อน push รัน e2e ทุก spec ที่อ้าง `affiliate-withdraw-`/`affiliate-payout-row-actions` | `apps/backend/src/admin/lib/affiliate-payout.ts` + `__tests__/affiliate-withdrawal-review.unit.spec.ts`, i18n `ecom-affiliate` en/th, `apps/storefront/src/modules/affiliate/components/withdraw-card/{messages.ts,withdraw-card.test.tsx}`, e2e `xp-8b-payout-approve.spec.ts`, `xp-9-portal-withdraw.spec.ts`, spec นี้, ROADMAP | ~15 + ~80 test | AC-415 | XP-N14 | ✓ (toast admin + error ใน dialog portal ที่ 375) |

**follow-up รอบเจ็ด (session หลัก 2026-12-20 จากผล probe `POST /v3/payouts` ของ XP-11 — owner สั่ง; builder XP-N16 เพิ่มแถวนี้)** — **เงิน/การโอนจริง**: ไม่แก้ = โอน PromptPay ทุกรายการถูก Xendit ปฏิเสธ 400;
(owner 2026-12-20 Q-KYC-0 = ใช่ → เป็นประตูตามกฎ 21) เดิมเสนอให้เป็นประตูก่อน merge `feature/xendit-payout` → develop คู่กับ XP-11 (session หลัก/owner ตัดสิน — PR นี้ไม่แก้กฎ 21)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N16 | ☑ **(เงิน)** PromptPay ส่ง `routing_value_1` = `account_number` (ตัวเลขล้วน) แทน `"TH_PROMPTPAY"` + log `errors[]` ของ Xendit ที่กรองแล้ว + mock ปฏิเสธรูปแบบเดิมด้วยข้อความจริงและคืน `errors[]` เป็น string (กฎ 39) | `apps/backend/src/modules/xendit-payout/{request,service}.ts` + `__tests__/client.unit.spec.ts`, `tools/xendit-mock/server.mjs` + `src/__tests__/xendit-mock.unit.spec.ts`, spec นี้, ROADMAP | ~45 + ~130 test | AC-416 | XP-N14 | — (ไม่มี UI) |

**follow-up รอบแปด (planner 2026-12-20 — owner Q-KYC-3 = ข ตัด PromptPay)** — **ประตูก่อน merge เข้า develop** (กฎ 21); ทำหลัง XP-N16 (แตะ `request.ts`/mock เดียวกัน) และก่อน KYC-5a ของ spec 13
(KYC-5a แก้ `request.ts`/mock/helper e2e ต่อ); ขอบเขตเฉพาะปลายทางถอน — **checkout PromptPay ของ Stripe ไม่แตะ** (ไฟล์ checkout/stripe/group-buy/seed ที่ grep เจอคำว่า PromptPay ไม่อยู่ในรายการ);
รายการไฟล์จาก grep `MOBILE_NO|NATIONAL_ID|PromptPay|พร้อมเพย์|TH_PROMPTPAY` ที่ head `25ff1569` (~95 จุดในไฟล์ปลายทางถอน) → แยกสองแถว (รวมเกิน ~400 LOC); XP-N18 ต่อจาก XP-N17
(XP-N17 ทำให้ API ปฏิเสธ PromptPay — e2e ที่ตั้ง PromptPay ผ่าน API ล้มจน XP-N18 → ทำเป็น stack แล้วเปิด PR พร้อมกัน หรือ train เดียว)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N17 | ☑ **(เงิน)** ตัดปลายทาง PromptPay ฝั่ง backend + mock (กฎ 41 a–c, e, g + ป้าย portal ใน workflow): `PAYOUT_ACCOUNT_TYPES`/`isXenditPayoutReady`/validator, `request.ts` routing, `limits.ts` เพดานเดียว, ป้าย "พร้อมเพย์" ของ `destination_hint`, mock, static `xendit-no-promptpay` (ไฟล์ backend) | src: `apps/backend/src/modules/affiliate/utils/payout-info.ts`, `src/api/admin/affiliate/validators.ts`, `src/modules/affiliate/errors.ts` (comment), `src/modules/xendit-payout/{request,limits}.ts`, `src/workflows/affiliate/affiliate-withdrawal.ts`, `tools/xendit-mock/server.mjs` · test: `src/modules/affiliate/utils/__tests__/payout-info.unit.spec.ts`, `src/modules/xendit-payout/__tests__/{client,limits}.unit.spec.ts`, `src/__tests__/xendit-mock.unit.spec.ts`, `src/workflows/affiliate/__tests__/{affiliate-withdrawal,approve-affiliate-withdrawal,replace-payout-info}.unit.spec.ts`, `src/__tests__/xendit-no-promptpay.unit.spec.ts` (ใหม่), integration `affiliate-{payout-info-replace,withdrawal-approve,withdrawal-model,withdrawal-request}.spec.ts` | ~60 ลบ/แก้ + ~220 test | AC-427 (ส่วน backend/mock/static) | XP-N16 | — |
| XP-N18 | ☑ ตัดปลายทาง PromptPay ฝั่ง admin + portal + e2e (กฎ 41 d, f): drawer ไม่มีตัวเลือกประเภทบัญชี, `destinationLabel`, i18n, ข้อความ portal, e2e — ก่อน push รัน e2e ทุก spec ที่อ้าง `affiliate-payout-info-`/`affiliate-withdraw-`/`affiliate-payout-row-actions`; static ของ XP-N17 เพิ่มไฟล์ admin/storefront | src: `apps/backend/src/admin/components/affiliate/payout-info-drawer.tsx`, `src/admin/lib/{affiliate-account,affiliate-payout}.ts`, `src/admin/i18n/json/{en,th}/ecom-affiliate.json`, `apps/storefront/src/modules/affiliate/components/withdraw-card/messages.ts` · test: `src/admin/lib/__tests__/{affiliate-account,affiliate-withdrawal-review}.unit.spec.ts`, `withdraw-card/withdraw-card.test.tsx`, e2e `apps/storefront/e2e/{xp-8a-payout-settings,xp-8b-payout-approve,xp-9-portal-withdraw}.spec.ts`, `src/__tests__/xendit-no-promptpay.unit.spec.ts` | ~40 ลบ/แก้ + ~150 test | AC-427 (ส่วน admin/portal/e2e) | XP-N17 | ✓ (drawer admin + portal) |

**follow-up รอบเก้า (planner 2026-12-20 — owner Q-KYC-17 = หักภาษี ณ ที่จ่ายในระบบ อัตราตั้งค่าได้)** — **ประตูก่อน go-live ไม่ใช่ก่อน merge `feature/xendit-payout` → develop** (owner เห็นด้วย; กฎ 21
ไม่เปลี่ยน); ทำหลัง KYC-5c (helper profile ใน test) และ KYC-12a/12b ของ spec 13 (`affiliate-payout.ts` + helper test ร่วม — manual ต้อง verified); migration ของ module `affiliate` ต่อจาก KYC-10b (ไม่ทำขนานกับ KYC-9) ·
**XP-N19 + XP-N20 + XP-N22 + XP-N23 = stack/train เดียว merge พร้อมกัน** (review #902 — session หลักเลือก ข): XP-N19 ทำให้ rate ว่างปิดการถอน/สร้าง manual และบังคับ `expected_wht_amount` → test เดิมทุกไฟล์
และ storefront เดิมแดงจนกว่า XP-N20/N22/N23 เข้า; ก่อน push ของ train รัน integration ตามรายการ XP-N22 และ e2e ตามรายการ XP-N23; XP-N21 merge หลัง train ได้โดยลำพัง
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N19 | ☑ **(เงิน)** `withdrawal_wht_rate` + `wht_rate`/`wht_amount`/`wht_payee` ของ payout + migration + สูตร ROUND_DOWN สตางค์ ใน withdrawable/POST withdrawals (`expected_wht_amount`)/draft manual + ขั้นต่ำ net > 0 + validator settings (สองช่องไม่บังคับ) + code `AFFILIATE_WHT_RATE_REQUIRED` + `check:go-live` + go-live checklist (กฎ 43 a–e, g) — test ใหม่ของ AC-439 เท่านั้น (ย้าย test เดิม = XP-N22/N23) | `models/{affiliate-setting,payout}.ts`, `migrations/` + snapshot, `utils/{withholding (ใหม่),withdrawal-fee}.ts` + unit, `workflows/affiliate/{affiliate-settings,affiliate-withdrawal,affiliate-payout}.ts`, `api/admin/affiliate/{validators,settings/route}.ts`, `api/affiliate/{validators,me/withdrawable/route}.ts`, `modules/affiliate/errors.ts`, `src/scripts/check-go-live.ts` + unit, `docs/ops/production.md` + static, integration helper settings (เพิ่ม rate) + เคสใหม่ใน `affiliate-withdrawal-request`/`affiliate-settings` | ~200 + ~180 test | AC-439 (ยกเว้นส่วน XP-N22/N23) | KYC-5c, KYC-12a, KYC-12b, KYC-10b (migration ต่อกัน — ห้ามทำขนานกับ KYC-9) · **train กับ XP-N20/N22/N23** | — |
| XP-N20 | ☑ แสดงภาษี: admin ช่องอัตรา + บรรทัดย่อยตาราง Payouts + prompt Approve/Mark paid; portal การ์ด/dialog/แถว payout (กฎ 43f) | `src/admin/components/affiliate/{withdrawal-fee-section,payouts-table,mark-paid-prompt}.tsx`, `src/admin/lib/{affiliate-settings,affiliate-payout}.ts` + unit, i18n en/th, `apps/storefront/src/modules/affiliate/components/withdraw-card/**` + Vitest, `apps/storefront/src/app/[countryCode]/(main)/affiliate/payouts/page.tsx` (ภาษีในแถว payout — review #943), `lib/data/affiliate-portal.ts` (ส่ง `expected_wht_amount` ใน `POST /affiliate/me/withdrawals` + type), `apps/backend/src/api/affiliate/helpers.ts` (`PORTAL_PAYOUT_FIELDS` + `wht_amount` — review #941) + เคส integration ใน `affiliate-withdrawal-request`, e2e เคสใหม่ของ AC-440 ใน `xp-8a`/`xp-8b`/`xp-9` | ~190 + ~150 test | AC-440 | XP-N19 · **train เดียวกัน** | ✓ |
| XP-N22 | ☑ ย้าย integration เดิมทุกไฟล์ที่สร้าง payout manual/ถอน: ตั้ง rate `"0"` ผ่าน helper + ส่ง `expected_wht_amount` (ไม่แก้ค่าที่คาด) | `integration-tests/helpers/` (settings), `integration-tests/http/{affiliate-admin,affiliate-admin-dates,affiliate-manual-payout-verified,affiliate-payee-verification,affiliate-reversal,affiliate-withdrawal-approve,affiliate-withdrawal-model,affiliate-withdrawal-reject,xendit-payout-conflict-guard,xendit-payout-reconcile,xendit-payout-webhook}.spec.ts` (`affiliate-settings`, `affiliate-withdrawal-request`, `prod-guards` ย้ายใน XP-N19; `affiliate-manual-payout-verified`, `affiliate-payee-verification` พบเพิ่มตอนทำ XP-N19) | ~220 test | AC-439 (ส่วน XP-N22) | XP-N19 · **train เดียวกัน** | — |
| XP-N23 | ☑ ย้าย e2e เดิมทุกไฟล์ที่สร้าง payout manual/ถอน/ตั้งค่า: ตั้ง rate `"0"` ผ่าน helper `e2e/support/` | `apps/storefront/e2e/support/affiliate-settings.ts` (ใหม่ — helper settings), e2e `admin-row-menu-return-focus`, `affiliate-admin-forms`, `affiliate-admin-names`, `affiliate-admin-payout-create`, `affiliate-admin-payouts`, `affiliate-admin-row-actions`, `affiliate-portal-pages`, `xp-9-portal-withdraw`, `kyc-6c-payee-profile` (ขอถอนผ่าน API ส่ง `expected_wht_amount`); ตรวจแล้วผ่านโดยไม่ต้องแก้: `admin-create-double-submit`, `admin-table-long-text`, `xp-8a-payout-settings`, `xp-8b-payout-approve` | ~150 test | AC-439 (ส่วน XP-N23) | XP-N19, XP-N20 (`xp-*` ร่วม — ตัวหลัง sync) · **train เดียวกัน** | — (e2e เดิมรันใน CI) |
| XP-N21 | ☑ export CSV สำหรับ ภ.ง.ด./50 ทวิ: route stream + admin ปุ่ม/FocusModal เลือกช่วง (กฎ 44) | `src/api/admin/affiliate/payouts/wht-export/route.ts`, admin `{middlewares,validators}.ts`, `src/admin/components/affiliate/{payouts-table,wht-export-modal}.tsx`, i18n, integration, e2e | ~180 + ~150 test | AC-441 | XP-N19 (∥ XP-N20 — ชน `payouts-table.tsx`/i18n ตัวหลัง sync) | ✓ |
| XP-N24 | export ไฟล์โอนย้ายเข้า RD Prep รายเดือน **แบบเดียวตามคำตอบ Q-XP-11** (ไม่มีตัวเลือกแบบ — owner 2026-12-21) + ตัวเลือก RD Prep/เดือนใน FocusModal Export WHT + go-live checklist 3 ข้อ (กฎ 45) | `src/modules/affiliate/utils/wht-rdprep.ts` (ใหม่ — pure formatter) + unit, `src/modules/affiliate/utils/wht-export.ts` (refactor `streamWhtExport` รับ prefix/serializer + export `thaiParts` — กฎ 45b; ~30 + unit เดิมผ่าน), `src/api/admin/affiliate/payouts/wht-export/rdprep/route.ts`, admin `{middlewares,validators}.ts`, `modules/affiliate/errors.ts` (`AFFILIATE_WHT_SNAPSHOT_MISSING`), `src/admin/components/affiliate/wht-export-modal.tsx`, i18n en/th, `docs/ops/production.md` + static, integration, e2e | ~220 (รวม `wht-export.ts` ~30) + ~190 test | AC-449–AC-452 | **Q-XP-11 ตอบเป็นลายลักษณ์อักษร + planner แก้กฎ 45 ให้เหลือทางเดียว (build ไม่ได้ก่อนนั้น)** · Q-XP-12 (ถ้าคำตอบเป็น ภ.ง.ด.3) · XP-N21 (+ PR #946 — ตัวหลัง sync) · XP-N29 ☑, XP-N31 ☑ #961 (ใช้ `whtExportFilters`/`WHT_EXPORT_ORDER` ของ `wht-export.ts` ซ้ำกับช่วงเดือน — ไม่เขียน filter/order ใหม่) · Q-XP-13..16 ไม่ block build (ค่าเริ่มตามกฎ 45) แต่**ต้องได้คำตอบก่อน go-live** (กฎ 45h ข้อ 1) | ✓ |

**Follow-up r63** (owner อนุมัติรายการ 2026-12-22 "ตามที่เสนอ") — ทุกแถว base `feature/xendit-payout` (ไม่ใช่ develop) · ไม่ใช่ประตูก่อน merge develop/go-live · ไม่มีกฎธุรกิจ/ADR ใหม่ ·
ทุกแถว ∥ กันได้ (ไฟล์โค้ดไม่ทับกัน — คอลัมน์ไฟล์) ยกเว้นที่ระบุ; ไฟล์ร่วมมีแค่การติ๊ก AC-454–458 (ติดกัน — sync เก็บทุกฝั่ง)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N25 | ☑ index `(status, paid_at)` ของ `affiliate_payout` สำหรับ export WHT (CSV กฎ 44 และ RD Prep กฎ 45 กรอง `status = paid` + ช่วง `paid_at` เรียง `paid_at, id`) — `.indexes()` ใน model + `db:generate` | `src/modules/affiliate/models/payout.ts`, `src/modules/affiliate/migrations/` (ใหม่) + `.snapshot-affiliate.json`, `integration-tests/http/affiliate-wht-export.spec.ts` | ~5 + migration + ~25 test | AC-454 | — (**ห้ามขนานกับ KYC-9** — migration/snapshot ของ module affiliate ต่อกันทีละตัว; ตัวหลังสร้าง migration ใหม่หลัง sync) | — |
| XP-N26 | ☑ portal แถวรายการจ่าย: ป้ายกับยอดของแต่ละคู่ (ภาษี/ค่าธรรมเนียม/เข้าบัญชี) ไม่แยกบรรทัดที่ 375 — `whitespace-nowrap` ที่ span ของคู่ (ถ้าทำให้ตารางล้นแนวนอนที่ 375 ใช้ U+00A0 ระหว่างคำสุดท้ายของป้ายกับยอดแทน แล้วระบุใน PR) | `apps/storefront/src/app/[countryCode]/(main)/affiliate/payouts/page.tsx`, `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` | ~5 + ~50 test | AC-455 | — | ✓ qa (375/1280; evidence `docs/evidence/affiliate-xendit/XP-N26/`) |
| XP-N27 | ☑ validator admin ที่เทียบวันที่ (`AdminCreatePayout`, `AdminCreateAffiliateProgram`) เทียบเฉพาะเมื่อทั้งสองช่อง parse เป็น `Date` แล้ว (แบบ `AdminWhtExportParams` หรือ option `when` ของ zod 4 — ผลเท่ากัน) + unit ล็อก `AdminWhtExportParams` | `src/api/admin/affiliate/validators.ts`, ใหม่ `src/api/admin/affiliate/__tests__/validators-date-range.unit.spec.ts` | ~10 + ~80 test | AC-456 | — (∥ ทุกแถว r63; ไฟล์ร่วม `validators.ts` กับ XP-N24 — ตัวหลัง sync) | — |
| XP-N28 | ☑ integration `affiliate-admin.spec.ts` ไม่ปล่อย error ของ axios (circular → jest worker crash): helper แปลงเป็น `Error` ที่มี status/body + interceptor ของ `api` ครั้งเดียวต่อ suite | ใหม่ `apps/backend/integration-tests/helpers/http-error.ts`, `integration-tests/http/affiliate-admin.spec.ts` (ติดตั้ง helper — ไม่แก้ค่าที่คาด), ใหม่ `src/__tests__/plain-http-error.unit.spec.ts` | ~25 + ~60 test | AC-457 | — | — |
| XP-N29 | ☑ nit review #946: `streamWhtExport` คืน `void` + unit กรณี `page()` reject (helper และ route) | `src/modules/affiliate/utils/wht-export.ts` (signature + comment), `src/modules/affiliate/utils/__tests__/wht-export.unit.spec.ts`, ใหม่ `src/api/admin/affiliate/__tests__/wht-export-route.unit.spec.ts` | ~5 + ~90 test | AC-458 | — (**merge ก่อนเริ่ม XP-N24** — XP-N24 refactor `wht-export.ts` ไฟล์เดียวกัน; แยก task เพราะ XP-N24 รอนักบัญชี Q-XP-11 ไม่มีกำหนด) | — |

**Follow-up r64** (owner 2026-12-22 "ทำงานเล็กที่เหลือได้เลย") — ทุกแถว base `feature/xendit-payout` · ไม่ใช่ประตูก่อน merge develop/go-live · ไม่มีกฎธุรกิจ/ADR ใหม่ ·
XP-N31 ข้อ (ข) ปิดในเอกสารแล้ว (planner แก้ถ้อยคำ AC-457 ให้ครอบ static ที่มีอยู่ — ไม่มีโค้ด) · XP-N32a/b/c แตะไฟล์ integration ที่มีบน develop ด้วย แต่ helper มีแค่บน feature
→ ทำบน feature และเข้า develop ตอน merge feature (ยอมรับ diff ข้ามฟีเจอร์); ไฟล์ร่วมมีแค่การติ๊ก AC-460–465 (ติดกัน — sync เก็บทุกฝั่ง)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N30 | ☑ #964 portal แถวรายการจ่ายรองรับ 320: ตัด `whitespace-nowrap` ของคู่ป้าย/ยอด ใช้ U+00A0 ระหว่างคำสุดท้ายของป้ายกับยอดแทน (ทางสำรองที่ XP-N26 เขียนไว้) + e2e 320 + helper `getClientRects()` assert ไม่ว่าง | `apps/storefront/src/app/[countryCode]/(main)/affiliate/payouts/page.tsx`, `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` | ~5 + ~30 test | AC-460 | — (∥ ทุกแถว r64) | ✓ qa (320/375/1280; evidence `docs/evidence/affiliate-xendit/XP-N30/`) |
| XP-N31 | ☑ #961 (train #965) hygiene nit review r63: (ก) EXPLAIN ของ AC-454 สร้างจาก filter/order ที่ route ใช้จริง (ค) ค่าคงที่ชื่อ log `affiliate_wht_export_stream_failed` | `src/modules/affiliate/utils/wht-export.ts` (export `whtExportFilters`, `WHT_EXPORT_ORDER`, `WHT_EXPORT_STREAM_FAILED_LOG`), `src/api/admin/affiliate/payouts/wht-export/route.ts`, `src/api/admin/affiliate/__tests__/wht-export-route.unit.spec.ts`, `integration-tests/http/affiliate-wht-export.spec.ts` (เฉพาะ test AC-454) | ~15 + ~50 test | AC-461, AC-462 | — (**merge ก่อนเริ่ม XP-N24** — XP-N24 refactor `wht-export.ts` ไฟล์เดียวกันและใช้ `whtExportFilters` ซ้ำกับช่วงเดือน) · ∥ XP-N30, XP-N32a/b/c (ไม่ทับไฟล์ — `affiliate-wht-export.spec.ts` อยู่ในรายชื่อยกเว้นของ XP-N32) | — |
| XP-N32a | ☑ #962 (train #965) ติดตั้ง `installPlainHttpErrors` (XP-N28) กลุ่ม a + static วนทุกไฟล์ที่ import helper | `src/__tests__/plain-http-error.unit.spec.ts`; `integration-tests/http/` 23 ไฟล์: `affiliate-admin-dates`, `affiliate-attribution`, `affiliate-auth`, `affiliate-group-buy`, `affiliate-line`, `affiliate-manual-payout-verified`, `affiliate-payee-admin`, `affiliate-payee-verification`, `affiliate-payee`, `affiliate-portal`, `affiliate-program-concurrency`, `affiliate-program-product-ids`, `affiliate-program-scope-replace`, `affiliate-register`, `affiliate-settings`, `affiliate-store-public`, `affiliate-withdrawal-approve`, `affiliate-withdrawal-model`, `affiliate-withdrawal-reject`, `affiliate-withdrawal-request`, `xendit-payout-conflict-guard`, `xendit-payout-reconcile`, `xendit-payout-webhook` (`.spec.ts`) | ~95 + ~30 test | AC-463 | — (∥ XP-N32b) | — |
| XP-N32b | ☑ #963 (train #965) ติดตั้ง helper กลุ่ม b | `integration-tests/http/` 35 ไฟล์: `evoucher-*` 14 ไฟล์ (ทุกไฟล์ที่เรียก `api` ยกเว้น `evoucher-store`): `admin-ui`, `admin`, `allocate`, `backfill-backordered`, `digital-checkout`, `hardening`, `order-canceled`, `orphan-shipping`, `pagination-order`, `partner-url`, `pool-guards`, `resend`, `retry-allocation`, `void-expiry`; `flash-sale-{active,admin-config,allowance,limits}`; `fs-{27-promotion-ended,30-reserve-allocation,31-flash-split-pricing,32-allocations,36-skip-flash-dry-run,42-flash-sale-products}`; `group-buy-*` 11 ไฟล์ (ยกเว้น `group-buy-store-memberships`): `campaigns`, `draft-order-summary`, `groups`, `join`, `memberships`, `outcome`, `payment-check`, `payment-closed`, `payment`, `promotion-lock`, `public` | ~140 | AC-464 | — (∥ XP-N32a; static ของ AC-463 ตรวจหลัง sync) | — |
| XP-N32c | ☑ #966 ติดตั้ง helper กลุ่ม c + static ความครบ + รายชื่อยกเว้น | `src/__tests__/plain-http-error.unit.spec.ts`; `integration-tests/http/` 40 ไฟล์: `admin-refund-guard`, `complete-after-payment-log`, `core-64-promotion-tax-inclusive`, `core-80-normalize-email`, `core-81-lowercase-emails`, `customer-only-store`, `file-local-storage`, `health`, `line-{auth,email-confirm,email-request,link,signup-lock}`, `load-seed`, `ops-47-exclusivity-orders`, `order-shipped-items`, `pay-26-shared-stripe-customer`, `pay-28-cart-edit-paid-guard`, `pay-38-inventory-availability`, `payment-collection-reset`, `payment-session-draft-order`, `payment-session-guard`, `prod-guards`, `promotion-exclusivity`, `search-{handle,option-deleted,thai-substring,thb}`, `seed-partial`, `seed`, `store-{locales,ownership,product-cart-ownership,returns-option,returns-overrides,returns-receive,returns-transfer,returns-window}`, `stripe-refund-webhook`, `stripe-webhook` · รายชื่อยกเว้น (ไม่แตะ — อ่าน `e.response.headers`): `affiliate-payee-document`, `affiliate-tracking`, `affiliate-wht-export`, `evoucher-store`, `group-buy-store-memberships` | ~160 + ~25 test | AC-465 | XP-N32a, XP-N32b (static ความครบต้องเห็นทุกกลุ่ม) | — |

XP-N32 — กติกาสำหรับ builder: ถ้าไฟล์ในกลุ่มของตัวเองอ่าน `headers`/`config`/`request` ของ response จาก error (static ของ AC-463 ล้ม) หรือ test ล้มเพราะข้อความ error เปลี่ยน
→ **ห้ามแก้ค่าที่คาด** ย้ายไฟล์นั้นไปรายชื่อยกเว้น (XP-N32c) และระบุใน PR · ไฟล์ทั้ง 104 ไฟล์ที่เรียก `api` (grep 2026-12-22 บน feature) = `affiliate-admin` (XP-N28) + a 23 + b 35 + c 40 + ยกเว้น 5 ·
integration ในเครื่องรันทีละไฟล์ตาม CLAUDE.md (ไม่ต้องรันครบทุกไฟล์ในเครื่อง — CI รัน)

r64 ปิดแล้ว (2026-12-22): spec #958 → XP-N31/N32a/N32b ผ่าน train #965 → XP-N30 #964 → XP-N32c #966 (ฝั่ง develop: spec #959 + GB-N9 #960 — spec 04)

**XP-N33** (planner 2026-12-22 ปิดรอบ r64 จากข้อสังเกต qa XP-N30 N1–N4) — base `feature/xendit-payout` · ไม่ใช่ประตู · ไม่มีกฎธุรกิจ/ADR ใหม่ · ใช้ `Badge` เดิม;
ไม่ย้ายไป shadcn `Table` (`src/components/ui/table.tsx` ใส่ `overflow-x-auto` + `whitespace-nowrap` ทุกเซลล์ = ตารางเลื่อนแนวนอนในกรอบที่ 320 ซึ่งขัด AC-460/466 และ nowrap ขัด AC-460 (2))
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N33 | ☑ #968 portal ตารางรายการจ่ายบนจอแคบ: padding แนวนอนของ `th`/`td` (N2); ต่ำกว่า `sm` ซ่อนคอลัมน์งวด/วันที่จ่าย (`max-sm:hidden`) แล้วแสดงเป็นบรรทัดย่อย `affiliate-payout-period-compact` ในเซลล์ยอด และ `affiliate-payout-paid-at-compact` ใต้ป้ายสถานะ (เฉพาะเมื่อมี `paid_at`) — วันที่แต่ละตัวห้ามตัดกลาง (`whitespace-nowrap`/U+00A0) (N1, N3); testid ใหม่ `affiliate-payouts-table`, `affiliate-payout-period`(`-compact`), `-period-from`/`-to` (ใน wrapper), `affiliate-payout-paid-at`(`-compact`), `affiliate-payout-breakdown`; ตัวคั่นบรรทัดย่อยผูกกับยอดก่อนหน้า: U+00A0 + `·` + ช่องว่าง (ในโค้ดเขียนเป็น escape แบบป้ายเดิมของไฟล์ ไม่ใช่อักขระดิบ) (N4); แก้ comment e2e "qa #955" → `docs/evidence/affiliate-xendit/XP-N26/REPORT.md` | `apps/storefront/src/app/[countryCode]/(main)/affiliate/payouts/page.tsx`, `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` | ~35 + ~120 test | AC-466–AC-468 | — (XP-N30 ☑ #964) · เลย์เอาต์ < 640px ตาม Q-R64-1 = ก (owner 2026-12-22) | ✓ qa (320/375/1280 + แถว paid; evidence `docs/evidence/affiliate-xendit/XP-N33/`) |

**Follow-up r65** (owner 2026-12-22 "ทำทั้งหมดเลย") — base `feature/xendit-payout` · ไม่ใช่ประตู · ไม่มีกฎธุรกิจ/ADR ใหม่ · ใช้ `Badge` เดิม (ไม่ย้ายไป shadcn `Table` — เหตุผลเดียวกับ XP-N33) ·
ทั้งสามแถว ∥ กัน: XP-N34 กับ XP-N35 แตะ `xp-9-portal-withdraw.spec.ts` ร่วมกัน — **XP-N34 ห้ามแก้ฟังก์ชัน `expectPaidAt`** (เพิ่ม test/helper ใหม่ได้) ส่วน XP-N35 แตะเฉพาะ `expectPaidAt`
→ hunk ไม่ทับ ตัวหลัง sync แล้วรัน xp-9 ทั้งไฟล์; XP-N36 แตะแค่ config/CI/unit ใหม่; ไฟล์ร่วมมีแค่การติ๊ก AC-472–478 (ติดกัน — sync เก็บทุกฝั่ง) ·
XP-N36 เลือก project แยก `workers: 1` เพราะ: `test.describe.configure({ mode: "serial" })` มีผลแค่ในไฟล์; คืนค่า setting ใน `afterAll` (xp-9/kyc-6c ทำอยู่แล้ว) ไม่กันไฟล์อื่นเขียนทับระหว่าง test
(และ `afterAll` ที่ลบแถวเองก็เป็นต้นเหตุ); "ตั้งค่าเองก่อนใช้" ก็ยังถูกเขียนทับหลังตั้ง — ไม่แตะโค้ดของ 10 ไฟล์ และ CI (`workers=1`) ผลเหมือนเดิม ·
XP-N37 (session หลัก 2026-12-22): develop r65 ตั้ง SFUI-N1 (spec 09 กฎ 115, AC-487 — static "ทุก `<Spinner` ใน `apps/storefront/src/**/*.tsx` มี `motion-reduce:animate-none`")
→ spinner สองตัวที่มีแค่บน feature ทำให้ PR sync develop → feature แดงหลัง SFUI-N1 merge — **XP-N37 ต้อง merge บน feature ก่อน PR sync นั้น** (ไม่ต้องรอ SFUI-N1) ·
ไม่รับ: qa XP-N33 N4 (U+2060 ใน accessible name) — ต้องทดสอบกับ screen reader จริง (manual) ไม่มีเกณฑ์เครื่อง
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N34 | ☑ #974 (train #982) portal ตารางรายการจ่าย: `td` padding แนวตั้ง ≥ 8px + `align-top` (N3); < 640px คอลัมน์สถานะกว้างเท่าป้ายยาวสุด เหตุผลโอนไม่สำเร็จตัดบรรทัดในคอลัมน์ (เช่น `max-sm:w-px` ที่ th/td สถานะ — builder เลือก class ที่ผ่าน AC) ≥ 640px คงเดิม (N2); commit แรกเพิ่มแค่ testid `affiliate-payout-amount` + red | `apps/storefront/src/app/[countryCode]/(main)/affiliate/payouts/page.tsx`, `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` (test/helper ใหม่ + ชุดหลายสถานะ) | ~10 + ~130 test | AC-472–AC-474 | — (XP-N33 ☑ #968) ∥ XP-N35, XP-N36 | ✓ qa (320/375/1280 + ชุดหลายสถานะ; evidence `docs/evidence/affiliate-xendit/XP-N34/`) |
| XP-N35 | ☑ #973 (train #982) test hygiene: (ก) เช็ก `startsWith("จ่าย\u00a0")` ใน `expectPaidAt` (ข) ห่อ `api.post` สร้าง/แก้ cart ด้วย `raw(...)` + static | `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` (เฉพาะ `expectPaidAt`), `apps/backend/integration-tests/http/affiliate-tracking.spec.ts`, `apps/backend/src/__tests__/plain-http-error.unit.spec.ts` | ~0 + ~40 test | AC-475, AC-476 | — ∥ XP-N34 (hunk ไม่ทับ — ดูบรรทัดบน), XP-N36 | — (ไม่มี UI ใหม่) |
| XP-N36 | ☑ #980 (train #982) e2e ที่เขียนค่าตั้ง global `affiliate_setting` 10 ไฟล์ย้ายไป project `chromium-affiliate-settings` (`workers: 1`) + `testIgnore` ใน `chromium` + CI รันทั้งสอง project + unit static (รายชื่อจาก grep ไม่ใช่เขียนมือ) — แก้ AC-440 ล้มเมื่อรันในเครื่องหลาย worker (CI `workers=1` ไม่เกิด) | `apps/storefront/playwright.config.ts`, `.github/workflows/ci.yml` (บรรทัด `test:e2e --project=chromium`), ใหม่ `apps/storefront/e2e/affiliate-settings-project.unit.spec.ts` (+ ถ้าต้องแชร์รายชื่อ: ใหม่ `apps/storefront/e2e/support/affiliate-settings-files.ts`) | ~20 + ~60 test | AC-477 | — ∥ XP-N34, XP-N35 (spec ใหม่ใน PR อื่นที่เขียน setting → static ล้มตอน sync = ตั้งใจ: เพิ่มเข้า project) | — |
| XP-N37 | ☑ #972 (train #982) spinner บน feature สองจุด: `motion-reduce:animate-none` ทั้งสอง + `aria-hidden="true"` ที่ตัวในปุ่ม (`UploadingLabel`) — คง `aria-label` ตาม AC-270, ไม่แก้ `ui/spinner.tsx` | `apps/storefront/src/modules/affiliate/components/payee-documents/register-upload.tsx`, ใหม่ `.../payee-documents/register-upload.test.tsx`, `apps/storefront/src/modules/affiliate/components/payee-fields/payee-address-fields.tsx`, `.../payee-fields/payee-address-fields.test.tsx` | ~2 + ~40 test | AC-478 | — ∥ XP-N34..N36 (ไฟล์ไม่ชน) · **merge บน feature ก่อน PR sync develop → feature ที่มี SFUI-N1** | — (ไม่ต้อง qa: ผู้ใช้ทั่วไปเห็นเหมือนเดิม — ต่างเฉพาะเครื่องที่ตั้ง reduce motion (spinner หยุดหมุน) และ screen reader ไม่อ่าน spinner ในปุ่มซ้ำ ซึ่ง Vitest ตรวจ class/attribute ได้ตรงกว่า screenshot) |

r65 ปิดแล้ว (2026-12-23): spec #971 → train #982 (XP-N37 #972, XP-N35 #973, XP-N34 #974, XP-N36 #980) · sync develop → feature #969, #989 (ฝั่ง develop: spec #970 + 9 task — spec 01/06/07/09)

**Follow-up r66** (owner 2026-12-23 "ทำทั้งหมดเลย แบ่ง branch และลำดับให้ดีเหมือนเดิม") — base `feature/xendit-payout` `0685d587` · ไม่ใช่ประตู · ไม่มี ADR ใหม่ ·
แก้ในเอกสาร (PR spec r66 ฝั่ง feature — ไม่มีโค้ด): กฎ 35 วงเล็บ notice ครบทุกเหตุของ `withdrawNoticeReason` (review #891), spec 07 กฎ OPS-27 (d) + AC-57 (a) เติมหมายเหตุคำสั่ง
`--project=chromium --project=chromium-affiliate-settings` (หลักฐานรอบ 51 ไม่แก้), ADR-037 ย้ายวงเล็บ "ค่า ณ วันที่เขียน ADR" ไปท้ายประโยค ·
ไม่รับเป็น task (ตรวจแล้ว): `affiliate-tracking.spec.ts:144,146` ห่อ `api.post` — ทำแล้วใน XP-N35 #973 (บรรทัด 144/149 อยู่ใน `raw(...)`; static AC-476) ·
e2e ที่พึ่งข้อมูลของ spec อื่นใน shard เดียวกัน (r65 #982) — ไล่บน `0685d587`: `.first()`/`nth(0)` บนแถวตาราง admin/affiliate (`admin-row-menu-escape` กรองด้วย run tag,
`affiliate-admin-tables` สร้าง filler เอง, `admin-i18n-group-buy`/`group-buy-admin-pages` อยู่ในตารางของแคมเปญที่ test สร้าง, `xp-8b` รอแถวแล้วหาแถวของตัวเอง, `xp-9` แถวของ affiliate ที่สร้างเอง)
และ assertion "มีข้อมูล > 0" ของรายการ global (เหลือ `sfui-26n` AC-443 (4) ซึ่งแก้แล้วใน train #982) → **ไม่พบตัวที่เหลือ**; static guard ไม่ทำ (Q-R66-1 = ก — owner 2026-12-23)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N38 | ☑ #997 portal `/affiliate/payouts`: เหตุผลของแถว `failed` ไม่ตัดกลางคำที่ < 640px — ผูกด้วย `WJ` (U+2060) เดิมของ `messages.ts` ("ถูก+ต้อง", "ติดต่อ+ร้าน" + คำที่วัดได้ในข้อความที่สอง) + e2e วัด rect + test เดิมเทียบหลังตัด U+2060 (กฎ 38(c)) | `apps/storefront/src/modules/affiliate/components/withdraw-card/messages.ts`, `.../withdraw-card/withdraw-card.test.tsx`, `apps/storefront/e2e/xp-9-portal-withdraw.spec.ts` | ~3 + ~60 test | AC-520 | PR spec r66 ฝั่ง feature | ✓ qa (320/375/1280 ชุดหลายสถานะ; evidence `docs/evidence/affiliate-xendit/XP-N38/`) |

r66 ปิดแล้ว (2026-12-23): spec #993 → XP-N38 #997 · sync develop → feature #1002 (ฝั่ง develop: spec #992 + train #1001 (OPS-N4, SFUI-N3, PAY-N3, CORE-N5..N7) + CORE-N8 #1003 — spec 01/06/07/09) ·
ไม่รับ: qa XP-N38 N1 (ข้อความเหตุผลที่คัดลอกมี U+2060 ติดไป — วางในแอปอื่นแล้วค้น "ถูกต้อง" แบบตรงตัวไม่เจอ) — รับรู้แล้ว เป็นผลของการเลือก U+2060 ตั้งแต่ XP-N15
และกฎ 38(c) (ทางอื่น เช่น span `whitespace-nowrap` ต่อวลี ต้องตั้ง task ใหม่ถ้า owner ต้องการ); test ในโปรเจกต์หา element ด้วย testid และเทียบข้อความหลังตัด U+2060 จึงไม่กระทบ — ไม่มี task

ไม่รับเป็น task (ตรวจแล้ว): mock `description` maxLength 100 — `toXenditPayoutRequest` ไม่ส่ง `description` · request workflow ไม่ตรวจ `active` ซ้ำใต้ lock — ตั้งใจ (กฎ 9 ตรวจตอนอนุมัติ) ·
GET withdrawable query `created_at` ที่ route ทิ้ง — 1 query/request ไม่คุ้มแยก path · ~~prompt อนุมัติ mask ฝั่ง client~~ → รับเป็น XP-N8 กฎ 30 (review #860) ·
approve ตรวจ `active` ใต้ lock — มีแล้ว (`validateApprovableStep` `approve-affiliate-withdrawal.ts:80-83` รันหลัง acquire `:286-287`; AC-380 `affiliate-withdrawal-approve.spec.ts:307`) ·
entry หลายสกุล → code — มีแล้ว (XP-N3 `buildPayoutForWithdrawal` `affiliate-withdrawal.ts:90-99`); ข้อความ "Withdrawals are only available in THB" throw เฉพาะทาง portal ซึ่ง storefront map ด้วย code
(`apps/storefront/src/lib/data/affiliate-portal.ts:226`) ไม่ผ่าน `PAYOUT_ACTION_ERROR_MESSAGES` (ตารางของ approve/reject ฝั่ง admin — `errors.ts:61-68`) จึงไม่ต้องเพิ่ม ·
`Form.ErrorMessage` ใช้ testid ร่วม `affiliate-payout-info-error` — ตามหัวข้อ Admin UI · ป้าย "รอแอดมินอนุมัติ"/หัวคอลัมน์ "วันที่จ่าย" ที่ 375 — แก้แล้วใน XP-9 (nowrap)

**Follow-up r67** (owner 2026-12-23 "เปิด r67 ทำทั้งหมด" แบ่ง branch/ลำดับแบบ r65/r66) — base `feature/xendit-payout` `b51985a2` · ไม่ใช่ประตู · ไม่มี ADR ใหม่ ·
ที่มา: review #997 (XP-N38) + owner ตัดสิน `aria-busy` ทุกปุ่มที่กำลังโหลด (develop spec 09 กฎ 118, SFUI-N4 — AC-499–500) ·
ไม่รับเป็น task (ตรวจบน `b51985a2`): `phraseLineCount` ซ้ำโครง `wordLineCount` (`e2e/xp-9-portal-withdraw.spec.ts:149-199` — callback ของ `locator.evaluate` serialize แยกกัน
รวมเป็นตัวเดียวต้องส่ง source ของฟังก์ชันเข้า browser ซับซ้อนกว่าโค้ดซ้ำ ~15 บรรทัด) · portal payouts qa N2 (คอลัมน์สถานะกว้างเมื่อเหตุผลยาว — แก้แล้ว XP-N34 `max-sm:w-px`),
N3 (`td` padding — XP-N34), U+00A0 หลัง "จ่าย" (XP-N35), N4 U+2060 กับ screen reader (ไม่มีเกณฑ์เครื่อง — ไม่รับตั้งแต่ r65) · กฎ 35 วงเล็บ notice (แก้แล้ว r66) ·
`affiliate-tracking.spec.ts` wrap (XP-N35) · AC-440 หลาย worker (XP-N36)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-N39 | ☑ #1008 (test-only) `REJECTED_BY_CHANNEL` เทียบค่าดิบด้วย `toBe` ตรง + `not.toMatch` U+2060 + mutant (กฎ 38(d)) | `apps/storefront/src/modules/affiliate/components/withdraw-card/withdraw-card.test.tsx` | ~0 + ~5 test | AC-530 | PR spec r67 ฝั่ง feature | — |
| XP-N40 | ☑ #1022 ปุ่มสมัคร affiliate ระหว่างอัปโหลดเอกสาร `aria-busy` ผ่าน `SubmitButton` → `busy` ของ wrapper (กฎ 46) | `apps/storefront/src/modules/checkout/components/submit-button/index.tsx` (+ unit ใหม่ข้างไฟล์ หรือใน test ฟอร์ม), `apps/storefront/src/modules/affiliate/components/register-form/index.tsx` (+ `index.test.tsx`), `.../line-register-form/index.tsx` (+ `index.test.tsx`) | ~6 + ~80 test | AC-531 | PR spec r67 ฝั่ง feature, **SFUI-N4 merge เข้า develop แล้ว sync develop → feature** (ต้องมี prop `busy` ของ wrapper) | — (ไม่ต้อง qa: หน้าตาเหมือนเดิม — ต่างแค่ attribute ที่ Vitest ตรวจได้ตรงกว่า screenshot; regression e2e สมัคร affiliate ใน CI) |

XP-N39 ∥ XP-N40 (ไฟล์ไม่ชน) · XP-N39 เริ่มได้ทันทีหลัง PR spec · XP-N40 แตะ `submit-button/index.tsx` ซึ่งเป็นไฟล์ของ develop (ไม่มี task r67 ฝั่ง develop แตะ — ตอน merge feature → develop
เก็บทั้งสองฝั่งถ้า develop แก้ภายหลัง) · XP-N40 อยู่ใน closure `refund_email` ของ CI (`modules/checkout/*` → รัน pay-19); XP-N39 ไม่อยู่ · evidence `docs/evidence/affiliate-xendit/<TASK>/`
(ผล test `docs/evidence/affiliate-xendit/<TASK>-tests.txt`)

## Open questions (เรียงตามที่ block งาน)
1. **Q-XP-1 บัญชี Xendit ไทย** (block XP-11 = merge เข้า develop; ไม่ block XP-1..10): สมัคร Xendit Thailand ในนามนิติบุคคล/บุคคลของร้าน + KYC + เปิด Payouts THB + key `MONEY-OUT` + ราคาค่าธรรมเนียมในสัญญา —
   **แนะนำ**: เริ่มสมัครเลย (KYC ใช้เวลา) ถาม sales ให้ยืนยัน local THB payout ผ่าน v3, field บังคับ และอายุ idempotency key
   (2026-12-21) XP-11 ผ่านด้วยบัญชี test mode ของ owner — ส่วนที่ยังค้างของข้อนี้ (บัญชี live + **ราคาค่าธรรมเนียมในสัญญา**) ตรวจที่ `production.md` go-live ข้อ 19 (owner เลื่อนการยืนยันค่าธรรมเนียมจริงไป go-live)
2. **Q-XP-6 ขั้นต่ำคิดจากยอดสุทธิไหม** (ไม่ block): (ก) ฿500 ก่อนหักค่าธรรมเนียม (คำตัดสินปัจจุบัน) (ข) ยอดสุทธิ ≥ ฿500 — **แนะนำ (ก)**: affiliate เข้าใจง่ายจากยอดในหน้า Earnings
   (ตั้งแต่ XP-N19 มีภาษีหัก ณ ที่จ่ายด้วย → เพิ่มเงื่อนไข `net_amount > 0` — กฎ 43c)
3. **Q-XP-7 แจ้ง affiliate เมื่อโอนสำเร็จ/ล้ม** (ไม่ block): (ก) portal อย่างเดียวใน v1 (ข) อีเมลผ่าน Notification module — **แนะนำ (ก)** แล้วทำ (ข) เป็น task ถัดไปถ้า affiliate ถามบ่อย
4. **Q-XP-11 ยื่นแบบไหน (ถามนักบัญชี)** (**block XP-N24** และ go-live — owner 2026-12-21 "รอนักบัญชีตอบแล้วทำแบบเดียว"; ซ้ำ/ต่อจาก spec 13 หัวข้อ Open questions
   "หมายเหตุถึงนักบัญชี" ข้อ (1)–(2) — ตอบที่เดียวแล้วอ้างถึงกัน): ค่าคอมของ affiliate บุคคลธรรมดาเป็น "ค่านายหน้า" ซึ่งหนังสือตอบข้อหารือของกรมสรรพากรหลายฉบับจัดเป็นเงินได้ ม.40(2)
   (การรับทำงานให้ — ยังไม่ได้ยืนยันว่าใช้กับ affiliate ของเรา) และตารางแบบของกรมฯ (rd.go.th/7064.html) ระบุ ภ.ง.ด.1 = "หักภาษี ณ ที่จ่ายตามมาตรา 50(1) สำหรับเงินได้พึงประเมิน
   ตามมาตรา 40(1)(2)" ส่วน ภ.ง.ด.3 = "ตามมาตรา 50(3)(4)(5) สำหรับเงินได้พึงประเมินตามมาตรา 40(5)(6)(7)(8)"; FORMAT กลาง ภ.ง.ด.1 V2.0 ช่อง INC_TYPE_PND มีรหัส
   `4` = "40(2) ผู้รับอยู่ในประเทศไทย" และรหัส `2` ซึ่งแบบ ภ.ง.ด.1 ฉบับจริง (https://www.rd.go.th/fileadmin/tax_pdf/withhold/200360_WHT1.pdf ข้อ 2) คือ
   "เงินได้ตามมาตรา 40(1) … กรณีได้รับอนุมัติจากกรมสรรพากรให้หักอัตราร้อยละ 3" (FORMAT กลางช่อง 13 เขียนย่อว่า "40(2)ร้อยละ3" ซึ่งคลาดเคลื่อน) — ทางเลือก (รายละเอียดช่อง 1 ดูกฎ 45d):
   (ก) ภ.ง.ด.1 รหัส `4` + หักตาม ม.50(1) อัตราก้าวหน้าต่อคนต่อปี → task แก้สูตรกฎ 43 และ**การถอนทั้งหมดรอ go-live จน task นั้น merge** (กฎ 43h, 45h ข้อ 2)
   (ข) ภ.ง.ด.1 รหัส `2` หักร้อยละ 3 — ถามนักบัญชีว่าค่าคอม affiliate เข้าข่ายเงินได้ ม.40(1) ไหม และร้านมี/ขอหนังสืออนุมัติจากกรมสรรพากรให้หักร้อยละ 3 ได้ไหม
   (ถ้าไม่เข้าข่าย 40(1) หรือไม่มีหนังสืออนุมัติ ทางนี้ใช้ไม่ได้)
   (ค) ภ.ง.ด.3 เหมา 3% (ถ้านักบัญชียืนยันว่าลักษณะงานเป็นค่าบริการ ม.40(8)) + ข้อความประเภทเงินได้ (Q-XP-12)
   — **แนะนำ**: ให้นักบัญชีตอบเป็นลายลักษณ์อักษร (ข้อ go-live — กฎ 45h ข้อ 1) แล้ว planner แก้กฎ 45 ให้เหลือทางเดียวก่อนส่ง builder
5. **Q-XP-12 ข้อความ "ประเภทเงินได้" ของ ภ.ง.ด.3** (block XP-N24 เฉพาะเมื่อ Q-XP-11 = (ค)): ไม่มีค่าเริ่ม — `ค่านายหน้า` ใช้ไม่ได้เพราะเป็น 40(2) ซึ่งยื่น ภ.ง.ด.1 (review #947);
   นักบัญชีกำหนดข้อความ (เช่น "ค่าบริการ") — เป็นค่าคงที่ในโค้ด ไม่ทำเป็น setting จนกว่ามีเหตุ
6. **Q-XP-13 อักขระต้องห้าม** (ไม่ block build; ตอบก่อน go-live): FORMAT กลาง V2.0 ข้อกำหนดข้อ 11 ห้าม `* + / \ ! $ % # & @` จุลภาค และเครื่องหมายคำพูดทั้งเดี่ยว (`'`) และคู่ — ไม่พบว่า RD Prep (โอนย้าย) บังคับเหมือนกันหรือไม่
   — (ก) คงไว้ (ค่าเริ่ม; บ้านเลขที่ "12/3" ไม่เสีย) (ข) แทนด้วยช่องว่าง — **แนะนำ (ก)** แล้วยืนยันด้วยการลองนำเข้าเดือนแรกจริง (กฎ 45h ข้อ 3)
7. **Q-XP-14 หลาย payout ของคนเดียวในเดือน** (ไม่ block build; ตอบก่อน go-live): (ก) 1 แถวต่อ payout (ค่าเริ่ม — ตรงกับ 50 ทวิ/CSV) (ข) รวมต่อ `tax_id` ต่อเดือน (วันที่จ่าย = วันล่าสุด) — **แนะนำ (ก)** เว้นนักบัญชีขอ (ข)
8. **Q-XP-15 ที่อยู่ยาว** (ไม่ block build; ตอบก่อน go-live): `address_line` เก็บได้ถึง 255 ตัว (spec 13 กฎ 4) แต่ช่องที่อยู่ของ FORMAT กลางยาว 20–100 ตัวต่อช่อง (เช่น "เลขที่" ภ.ง.ด.3 = 20) และมีรายงาน
   (FlowAccount) ว่า RD Prep มีปัญหากับที่อยู่ > 100 ตัว — (ก) ส่งเต็ม ให้นักบัญชีจับคู่ช่องเอง (ค่าเริ่ม) (ข) จำกัด `address_line` ≤ 100 ใน spec 13 — **แนะนำ (ก)** จนกว่าการลองนำเข้าเดือนแรก (กฎ 45h ข้อ 3) พบปัญหา;
   ภ.ง.ด.1 รายเดือนใน RD Prep ไม่มีช่องที่อยู่ในหน้าจับคู่ (ช่อง 13–17 ไม่ต้องจับคู่)
9. **Q-XP-16 การปัดเศษภาษี (ถามนักบัญชี)** (ไม่ block build ของ XP-N24; ตอบก่อน go-live — กฎ 45h ข้อ 1): กฎ 43b ปัดลง (ROUND_DOWN) เป็นสตางค์ แต่ FORMAT กลาง V2.0
   ข้อกำหนดข้อ 10 ให้ปัดครึ่งขึ้น — เช่น 1234.50 × 3% = 37.035 → ระบบได้ `37.03` ปัดครึ่งขึ้นได้ `37.04` — (ก) คงปัดลง (ข) เปลี่ยนเป็นปัดครึ่งขึ้น (task แก้สูตรกฎ 43b + test เงิน)
   — **แนะนำ**: ถามนักบัญชีพร้อม Q-XP-11 และให้การลองนำเข้าเดือนแรก (กฎ 45h ข้อ 3) ตรวจยอดภาษีด้วย
10. ~~**Q-R66-1 กัน e2e ที่พึ่งข้อมูลของ spec อื่นใน shard เดียวกัน**~~ = **ก ไม่ทำ guard** (owner 2026-12-23) — คงกติกาใน review "test ที่อ่านรายการ global ต้องสร้างข้อมูลเองแล้วกรองด้วยข้อมูลนั้น"; ไม่มี task · คำถามเดิม: (ไม่ block task ใด — r65 #982: `sfui-26n` AC-443 (4) ล้มเมื่อขอบเขต shard เลื่อน เพราะ seed ไม่สร้าง affiliate;
    แก้แล้วใน train #982 และ planner r66 ไล่ทั้งชุดบน `0685d587` ไม่พบตัวอื่น — หัวข้อ Tasks "Follow-up r66"): static guard ตัดสิน "พึ่งข้อมูลคนอื่นไหม" จาก source ไม่ได้แม่น
    (ต้องรู้ว่าแถวมาจาก test เอง/seed/spec อื่น — regex/AST ได้แค่ heuristic ที่ false positive สูง) —
    (ก) ไม่ทำ guard; คงกติกาใน review: "test ที่อ่านรายการ global ต้องสร้างข้อมูลเองแล้วกรองด้วยข้อมูลนั้น" (เพิ่มเป็นบทเรียน CLAUDE.md ได้ถ้า owner ต้องการ) ·
    (ข) static heuristic: ห้าม `expect(<…>.length|count).toBeGreaterThan(0)` และ `.first()` บน `tbody tr`/แถว admin ที่ไม่มี `filter`/`hasText` ใน `e2e/*.spec.ts` (+ allow-list) — จับรูปที่เคยเกิดได้ แต่ต้องดูแล allow-list ·
    (ค) job nightly รันแต่ละไฟล์ e2e ที่แตะ admin/affiliate แยกบน DB สด — แม่นสุด แต่เพิ่มเวลา/infra CI (ขัดเป้า CI เร็ว — ADR-037)
    — **แนะนำ (ก)**: เคยเกิด 1 ครั้งและแก้แล้ว; เมื่อเกิดอีก CI แดงเอง (ล้มทั้งรอบแรกและ retry ของ ADR-037 — ไม่หลุดเงียบ)
- ~~Q-R64-1~~ (เลย์เอาต์ตารางรายการจ่ายของ portal บนจอแคบ) = **ก** (owner 2026-12-22): ที่ 320 ตาราง 4 คอลัมน์ไม่มีที่พอสำหรับระยะห่างคอลัมน์
   และวันที่ไม่ตัดกลาง (ขอบขวาตาราง x=310 > ขอบขวาเนื้อหา x=296 — ตารางกว้าง ~286px > กรอบ 272px; AC XP-N33 ที่มา) — (ก) ต่ำกว่า 640px แสดง 2 คอลัมน์ "ยอด"/"สถานะ" งวดเป็นบรรทัดย่อยในเซลล์ยอด
   วันที่จ่ายใต้ป้ายสถานะ, ≥ 640px คง 4 คอลัมน์ (ข) 2 คอลัมน์ทุกความกว้าง (โค้ดสั้นกว่า ไม่มีข้อความซ้ำใน DOM แต่ desktop เปลี่ยน) (ค) shadcn `Table` ให้ตารางเลื่อนแนวนอนในกรอบ
   (ป้ายสถานะต้องปัดดูที่ 320 — ไม่แนะนำ) — **แนะนำ (ก)**: desktop เหมือนเดิม จอแคบเห็นครบไม่ต้องเลื่อน
- ~~Q-XP-10~~ (XP-N13 + XP-N14 เป็นประตูก่อน merge → develop ไหม) = **ก ใช่** (owner 2026-12-20): เพิ่มในกฎ 21 คู่กับ XP-N5/XP-N8/XP-11
- ตอบแล้ว (owner 2026-12-19 → หัวข้อคำตัดสิน ข้อ 6–9): ~~Q-XP-2~~ = ข (ตั้งใน admin), ~~Q-XP-3~~ = ก, ~~Q-XP-4~~ = ก, ~~Q-XP-5~~ = ก ·
  ~~Q-XP-8~~ (ทางออกของ payout ที่เคย 409 แต่ Xendit support ยืนยันว่าไม่มีรายการ) = **ก** (owner 2026-12-19, PR #868): ไม่มีทางใน API — ทีมพัฒนาล้าง `xendit_conflict_at` ใน DB ตาม runbook
  พร้อมบันทึกเลขเคสของ Xendit แล้วแอดมินใช้ not_found ตามปกติ (กฎ 24(f), คำตัดสินข้อ 11) ·
  ~~Q-XP-9~~ (XP-N8 เป็นประตูก่อน merge `feature/xendit-payout` → develop ไหม) = **ก ใช่** (owner 2026-12-19): เพิ่มในกฎ 21 คู่กับ XP-N5/XP-11 (คำตัดสินข้อ 12) —
  เหตุผล: lock หมดอายุกลาง resend เปิดทางให้ webhook/approve อื่นเขียนสถานะ payout เดียวกันพร้อมกัน และ `releaseLockStep` ของ workflow ที่ lock หมดอายุแล้ว DEL lock ของ workflow อื่นได้
  (owner `"*"` — review #875)
