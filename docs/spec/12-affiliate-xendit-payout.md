# 12 Affiliate ถอนค่าคอมเอง + โอนผ่าน Xendit
Status: draft (planner 2026-12-19) · ADR-050 proposed · branch `feature/xendit-payout` (ยังไม่ merge เข้า develop — owner 2026-12-19) · ต่อจาก spec 05 (กฎ 1–55, AC สูงสุดทั้งโปรเจกต์ = AC-372)
Goal (owner's words, 2026-12-19): "affiliate กดขอถอนเองใน portal (ยอดที่ `approved` ตามกฎเดิม) → โอนเข้าบัญชีธนาคาร/e-wallet ของ affiliate ผ่าน Xendit → webhook ยืนยันแล้ว mark paid;
ทาง manual เดิม (แอดมินสร้าง payout + mark paid) ต้องยังใช้ได้"
Out of scope: โหมดโอนอัตโนมัติไม่ผ่านแอดมิน (ไม่ปิดทาง — ADR-050 D2), affiliate แก้ข้อมูลบัญชีเอง, ถอนบางส่วน (ถอนได้ทั้งยอดที่ถอนได้เท่านั้น), affiliate ยกเลิกคำขอเอง,
อีเมล/LINE แจ้ง affiliate เมื่อโอนสำเร็จ/ล้ม (portal แสดงสถานะ), สกุลอื่นนอก THB, Xendit ฝั่งรับเงิน, ตรวจชื่อบัญชีก่อนโอน (ไม่มี API — ADR-050 D4), ถอนเงินจากยอดคงเหลือ Xendit เข้าบัญชีร้าน

## คำตัดสิน owner (2026-12-19)
1. **แอดมินอนุมัติก่อนโอนทุกรายการ** — v1 ไม่มีโหมดอัตโนมัติ แต่ออกแบบให้เพิ่มได้โดยไม่รื้อ (กฎ 10)
2. **affiliate จ่ายค่าธรรมเนียมโอน** หักจากยอดขอถอน: ยอดเข้าบัญชี = ยอดขอถอน − ค่าธรรมเนียม; payout เก็บ `amount`, `fee`, `net_amount` (MathBN); portal แสดงก่อนยืนยัน (กฎ 3, 6)
3. **ยอดถอนขั้นต่ำ ฿500** คิดจากยอดขอถอน (ก่อนหักค่าธรรมเนียม) (กฎ 4)
4. **ยังไม่มีบัญชี Xendit** → พัฒนา/ทดสอบด้วย Xendit จำลอง (`tools/xendit-mock`) ทั้งในเครื่องและ CI; ทดสอบกับ Xendit test mode จริงเป็นขั้น manual **XP-M1 ก่อน merge
   `feature/xendit-payout` → develop** + รายการใน go-live checklist (กฎ 21)
5. งานทั้งหมดบน `feature/xendit-payout`: PR ย่อยเปิดเข้า branch นี้ (CI รันกับ `feature/**` แล้ว — `ci.yml`); รวมเข้า develop เมื่อ owner สั่งเท่านั้น

## ผลค้นคว้า Xendit (2026-12-19 — แหล่งอ้างอิงใน ADR-050)
- **รองรับ payout THB**: Payout Coverage มี Thailand/THB (instant, B2C), rail "Local - PromptPay", ETA ~15 นาที, เพดาน 2,000,000 ต่อรายการ; account type ของ THB = `BANK_ACCOUNT` (ค่าเริ่มต้น),
  `MOBILE_NO`, `NATIONAL_ID` (PromptPay); e-wallet = เฉพาะที่ผูก PromptPay กับเบอร์มือถือ
- API: `POST /v3/payouts` + `GET /v3/payouts/{id}` (`api-version: 2025-09-01`, Basic auth, สิทธิ์ `MONEY-OUT`), header `idempotency-key`, หน่วยย่อย (สตางค์), webhook `v3_payout.*` + header `x-callback-token`,
  retry 6 ครั้งใน 24 ชม., มาไม่เรียงได้; `SUCCEEDED` → `REVERSED` ได้; test mode จำลองผลด้วยเลขบัญชี (`121212` `INVALID_DESTINATION`, `999999` `REJECTED_BY_CHANNEL`, `123456` `TEMPORARY_TRANSFER_ERROR`)
- **ยืนยันไม่ได้จากภายนอก** (→ XP-M1): รหัสธนาคาร/`routing_type` ของไทย (ตาราง Airtable ในหน้า docs), field ที่บังคับของ recipient สำหรับ local THB (schema v3 บังคับ `address` ฯลฯ),
  อายุ idempotency key, ค่าธรรมเนียมต่อรายการ, เงื่อนไข KYC/นิติบุคคลไทย (help center: ต้องมี dashboard แยกต่อประเทศ, ยอดคงเหลือต้องพอทั้งยอดโอน + ค่าธรรมเนียม)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| โอนเงินออกให้บุคคลที่สาม | ไม่มี — Payment Module/provider (`payment-stripe`) ผูกกับ payment collection ของ order, refund คืนวิธีจ่ายเดิมเท่านั้น | **custom** module `xendit-payout` (ADR-050 D1) |
| plugin Xendit | ไม่มีใน medusajs.com/integrations และ npm (2026-12-19) | — |
| ledger/payout/entry ที่จ่ายได้ | module `affiliate` ของเรา: `listPayableCommissionEntries` (กฎ 19), `buildPayout` (Q8) | **extend** — สถานะ/field ใหม่ของ `affiliate_payout` (กฎ 2) |
| lock | Locking module + `acquireLockStep`/`releaseLockStep` | use as-is — key `affiliate-payout:<affiliate_id>` → `affiliate-payout-paid:<payout_id>` (spec 05 กฎ 25) |
| route ไม่ผ่าน auth ของ Medusa สำหรับ webhook | custom API route นอก `/store`,`/admin` (`src/api/hooks/...`) | custom route `POST /hooks/xendit/payout` ยืนยันด้วย `x-callback-token` (กฎ 13) |
| job ตามเวลา | Scheduled Jobs (`src/jobs/`) | use as-is (กฎ 16) |
| แจ้ง ops | `sendOpsAlert` (`src/lib/ops-alert.ts`, Notification module) | use as-is — `idempotency_key` ผูกเหตุการณ์ (CLAUDE.md) |
| prod guard / go-live | `src/lib/prod-guards.ts` (`checkBootEnv`), `src/scripts/check-go-live.ts` (ADR-010) | extend (กฎ 20) |
| เงิน | `MathBN` | use as-is |
| admin UI | `ActionMenu` (`@medusajs/dashboard/components`), `DataTable`, `StatusBadge`, `usePrompt`, `Prompt`, `toast`, `Select`, `Drawer` (`@medusajs/ui`), `getLocaleAmount` (`@medusajs/dashboard/lib`), i18n `ecom-affiliate` | use as-is (ADR-018/031) |
| portal UI | shadcn `Card`, `AlertDialog`, `Button`, `Badge` (`src/components/ui/*` — `pnpm dlx shadcn@4.23.1 add` ถ้ายังไม่มี) | use as-is (ADR-030) |

## Env (ชื่อเท่านั้น)
- backend: `XENDIT_SECRET_KEY` (key สิทธิ์ `MONEY-OUT` อย่างเดียว; ไม่ตั้ง = ปิดการถอนผ่าน Xendit — กฎ 19), `XENDIT_WEBHOOK_TOKEN`, `AFFILIATE_WITHDRAWAL_FEE_THB`
  (ค่าธรรมเนียมต่อรายการ ทศนิยม ≤ 2 ตำแหน่ง, 0 ≤ ค่า < 500 — ADR-050 D3) · ทดสอบเท่านั้น: `XENDIT_API_BASE_URL` (ค่าเริ่มต้น `https://api.xendit.co`; ชี้ mock)
- Xendit dashboard (owner, ตอน XP-M1/go-live): webhook URL `${BACKEND_URL}/hooks/xendit/payout` ทุก event `v3_payout.*`; ยอดคงเหลือ THB เพียงพอ

## Data model (only new/changed)
`affiliate_payout` (module `affiliate`, migration ใหม่):
```
status: "draft" | "requested" | "processing" | "paid" | "failed" | "rejected" | "reversed"   // เดิม draft|paid
method: "manual" | "xendit"  (default "manual")     // ทุกแถวเดิม = manual
fee?: bigNumber              // xendit: snapshot ตอนขอ (กฎ 3); manual = null
net_amount?: bigNumber       // xendit: amount − fee (MathBN); manual = null
destination?: json           // snapshot ปลายทางครั้งแรกที่อนุมัติ ไม่เปลี่ยนอีก (กฎ 8) — { account_type, bank_code?, account_number, account_name }
xendit_payout_id?: text (unique where not null), xendit_status?: text, failure_code?: text, rejection_reason?: text
requested_at?: dateTime, approved_at?: dateTime, approved_by?: text   // admin user id ("system" สงวนไว้สำหรับโหมดอัตโนมัติในอนาคต)
```
`payout_info` (JSON เดิมของ `affiliate`, ไม่มี migration): เพิ่ม key ไม่บังคับ `account_type` (`BANK_ACCOUNT` | `MOBILE_NO` | `NATIONAL_ID`, ไม่มี = `BANK_ACCOUNT`) และ `bank_code` (กฎ 7)

## Workflows (name, steps, compensation)
ทุก workflow ที่เปลี่ยนสถานะ payout แบบ `xendit`: `getAffiliatePayoutAffiliateStep` (อ่านไม่ถือ lock — ของเดิม) → `acquireLockStep(affiliate-payout:<affiliate_id>)` →
`acquireLockStep(affiliate-payout-paid:<payout_id>)` (สอง step แยก — LINE-N1) → … → `releaseLockStep` × 2
- `request-affiliate-withdrawal` (portal): lock `affiliate-payout:<affiliate_id>` → `validateWithdrawalStep` (กฎ 3–5, 7, 19 อ่านอย่างเดียว) → `createAffiliatePayoutStep` เดิม
  (`method: "xendit"`, `status: "requested"`, `fee`, `net_amount`, `requested_at`; compensation ลบแถว — ของเดิม) → release
- `approve-affiliate-withdrawal` (admin; `approved_by` เป็น input — กฎ 10): สอง lock → `validateApprovableStep` (กฎ 9) → `markWithdrawalProcessingStep` (`processing`, `approved_at`, `approved_by`,
  `destination` ถ้ายังว่าง; compensation คืน `requested` + ล้าง `approved_at/approved_by` **แต่คง `destination`**) → `sendXenditPayoutStep` (**step สุดท้าย**: ตอบสำเร็จ → บันทึก
  `xendit_payout_id`/`xendit_status`; error ถาวร → throw (compensation คืน `requested`); error ชั่วคราว → ไม่ throw คงไว้ `processing` + `xendit_payout_id = null` ให้ job กู้ — กฎ 11)
- `reject-affiliate-withdrawal` (admin): สอง lock → ตรวจ `requested` → `rejected` + `rejection_reason` (compensation คืน `requested`)
- `apply-xendit-payout-status` (webhook + job): สอง lock → `fetchXenditPayoutStep` (`GET /v3/payouts/{id}` — ความจริง; ไม่มี `xendit_payout_id` → ส่ง create ซ้ำด้วย key/body เดิม) →
  `planXenditTransitionStep` (pure — กฎ 14) → `markPayoutEntriesPaidStep` (เฉพาะ → `paid`: entry `approved → paid` ใน `entry_ids`; compensation `paid → approved` — ข้อยกเว้นเดิมของกฎ 21 spec 05)
  → `setPayoutStatusStep` (compensation คืนสถานะเดิม) → ops alert ตามกฎ 15 (หลังสุด) → release
- เดิมไม่เปลี่ยน: `create-affiliate-payout` (manual → `draft`), `mark-affiliate-payout-paid` (เฉพาะ `draft`), `cancel-affiliate-payout` (เฉพาะ `draft`)

## API routes (store / admin), auth, request/response shape
- portal (`authenticate("affiliate", ["session","bearer"])` จาก `AFFILIATE_PORTAL_MATCHER` เดิม + `requireAffiliateStatus("active")`):
  - `GET /affiliate/me/withdrawable` → `{ enabled, amount, fee, net_amount, currency_code, minimum, payout_ready, destination_hint?, open_payout_id }` (กฎ 3, 6; `destination_hint` ตาม Q-XP-3)
  - `POST /affiliate/me/withdrawals` body `{ expected_amount: string }` (`.strict()`) → `{ payout }` (field portal — กฎ 18) — **ไม่ใช้** `POST /affiliate/me/payouts` (AC-32 กำหนดให้ 404 ต่อไป)
- `GET /affiliate/me/payouts` เดิม: allow-list เพิ่ม `method`, `fee`, `net_amount`, `failure_code`, `requested_at` (ไม่มี `destination`, `xendit_*`, `rejection_reason`, `entry_ids`, `reference`)
- admin (auth admin เดิมของ `/admin/*`):
  - `POST /admin/affiliate/payouts/:id/approve` body `{}` → `{ payout }` · `POST /admin/affiliate/payouts/:id/reject` body `{ reason?: string (trim, 1–500) }` → `{ payout }`
  - `GET /admin/affiliate/payouts(/:id)` เดิม: เพิ่ม field ใหม่; `destination` คืนเฉพาะแบบ mask `{ account_type, bank_code?, account_last4, account_name }`; filter `status`/`method` รับค่าใหม่
- webhook: `POST /hooks/xendit/payout` — ไม่มี auth ของ Medusa; auth = `x-callback-token` เทียบ `XENDIT_WEBHOOK_TOKEN` ด้วย `timingSafeEqual` (กฎ 13) → `200 { received: true }` / `401` / `503`
- error (ADR-028: `code` ใน `src/modules/affiliate/errors.ts`): 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`, `AFFILIATE_PAYOUT_INFO_REQUIRED`, `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`,
  `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM`, `AFFILIATE_PAYOUT_NOT_REQUESTED`, `AFFILIATE_NOT_ACTIVE`, `XENDIT_PAYOUT_REJECTED` · 409 (`type: conflict`) `AFFILIATE_WITHDRAWAL_IN_PROGRESS`,
  `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED`

## Admin UI (widgets/pages) and Storefront pages
- Admin (ภาษาอังกฤษผ่าน i18n `ecom-affiliate` en/th — ADR-031):
  - drawer ข้อมูลรับเงิน (`payout-info-drawer.tsx`): `Select` `affiliate-payout-info-account-type` (Bank account / PromptPay mobile / PromptPay national ID) + `Select` `affiliate-payout-info-bank-code`
    (แสดงเมื่อ Bank account; ตัวเลือกจากค่าคงที่ของ backend ที่ export ร่วม) — ตรวจรูปแบบเลขตามกฎ 7 ก่อนส่ง (`affiliate-payout-info-error`)
  - ตาราง Payouts (`payouts-table.tsx`): คอลัมน์ Method, Fee, Net; `StatusBadge` ตามสถานะใหม่; แถว `requested` มี menuitem "Approve & transfer" และ "Reject" ใน `ActionMenu`
    (`affiliate-payout-row-actions` เดิม) — Approve ยืนยันด้วย `usePrompt` ที่บอกยอดสุทธิ + ปลายทางแบบ mask; Reject ด้วย `Prompt` + ช่องเหตุผล (`affiliate-payout-reject-reason`)
    แบบ `mark-paid-prompt.tsx`; แถว `processing`/`failed`/`rejected`/`reversed` ไม่มี Mark paid/Cancel; `failed` แสดง `failure_code`; กันกดซ้ำ `createSingleFlight` (spec 05 กฎ 37)
  - ไม่สร้าง component ใหม่ใน `components/common/` (ใช้ที่เดียว)
- Storefront (portal `/[cc]/affiliate/payouts` เดิม, ข้อความไทยตรงในโค้ด — ADR-014; หาด้วย testid):
  - การ์ด `affiliate-withdraw-card`: ยอดถอนได้ `affiliate-withdraw-amount`, ค่าธรรมเนียม `affiliate-withdraw-fee`, ยอดเข้าบัญชี `affiliate-withdraw-net` (ค่าจาก API — ไม่คำนวณเงินที่ storefront),
    ปุ่ม `affiliate-withdraw-button` → `AlertDialog` (`affiliate-withdraw-confirm`) แสดงยอด 3 ตัว (+ ปลายทางแบบ mask ตาม Q-XP-3) → POST ด้วย `expected_amount` = `amount` ที่แสดง
  - สถานะที่ถอนไม่ได้แสดง `affiliate-withdraw-notice` ข้อความไทยแทนปุ่ม: ยังไม่มีข้อมูลบัญชีที่พร้อม (ติดต่อร้าน), ต่ำกว่า ฿500, มีคำขอค้าง, ปิดใช้งาน (`enabled=false` → ซ่อนการ์ดทั้งใบ)
  - แถว `affiliate-payout-row` แสดงป้ายสถานะไทย `affiliate-payout-status` (รอแอดมินอนุมัติ / กำลังโอน / โอนแล้ว / โอนไม่สำเร็จ / ถูกปฏิเสธ / ถูกตีกลับ) และ fee/net ของแถว `xendit`;
    `failed` แสดงเหตุแบบไทยจาก `failure_code` (บัญชีไม่ถูกต้อง → "ข้อมูลบัญชีไม่ถูกต้อง กรุณาติดต่อร้าน"; อื่น → "โอนไม่สำเร็จ ยอดกลับมาให้ถอนใหม่ได้")

## Business rules (numbered, testable)
1. ทาง manual (spec 05 AF-5/9/12c) ไม่เปลี่ยน: สร้างได้แค่ `draft`, mark paid/cancel ได้เฉพาะ `draft` — payout `method = xendit` ทุกสถานะ → mark paid/cancel ได้ 400 `NOT_ALLOWED`
2. payout ที่ "จอง" entry (spec 05 กฎ 19 "อยู่ใน `entry_ids` ของ payout ใด") = แถวที่ไม่ถูก soft-delete และ `status ∉ {failed, rejected}` — แก้ SQL ของ
   `listPayableCommissionEntries`; `failed`/`rejected` คืน entry ให้ถอน/สร้าง payout ใหม่ได้ทันที; AC-19/20/27/28 ของ spec 05 ยังผ่าน
3. ยอดถอนได้ ณ เวลา `t`: `amount` = ผลของ `buildPayout(listPayableCommissionEntries({ affiliate_id, period_to: t }))` (Q8 — ไม่มี = 0); `fee` = `AFFILIATE_WITHDRAWAL_FEE_THB`;
   `net_amount = MathBN.sub(amount, fee)`; คำขอ snapshot ทั้งสามค่า + `period_from` = `created_at` ต่ำสุดของ entry, `period_to = t`, `requested_at = t`
4. ขั้นต่ำ: `amount ≥ 500` (THB, ก่อนหักค่าธรรมเนียม — owner ข้อ 3) ไม่งั้น 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`; เพดาน `net_amount ≤ 2,000,000` (Xendit TH) ไม่งั้น
   400 `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` (แอดมินจ่ายทาง manual); config ต้องได้ `0 ≤ fee < 500` → `net_amount > 0` เสมอ (ผิด → throw ตอนบูต — กฎ 20)
5. `POST /affiliate/me/withdrawals` ตรวจตามลำดับ: affiliate `active` (อื่น → 403 ตาม Q6) → Xendit เปิด (กฎ 19) → `payout_info` พร้อม (กฎ 7) ไม่งั้น `AFFILIATE_PAYOUT_INFO_REQUIRED` →
   (ใต้ lock `affiliate-payout:<affiliate_id>`) ไม่มี payout `xendit` สถานะ `requested`/`processing` ไม่งั้น 409 `AFFILIATE_WITHDRAWAL_IN_PROGRESS` → `amount` ปัจจุบันเท่า `expected_amount`
   (`MathBN.eq`) ไม่งั้น 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED` (message มียอดปัจจุบัน) → กฎ 4 → สร้าง payout `requested`; ถอนได้ทั้งยอดเท่านั้น
6. portal แสดง `amount`, `fee`, `net_amount` จาก `GET /affiliate/me/withdrawable` ก่อนยืนยัน; `payout_ready` = กฎ 7 ผ่าน; ไม่คืน `payout_info`/เลขบัญชีเต็มเด็ดขาด (spec 05 กฎ 8)
7. `payout_info` พร้อมโอนผ่าน Xendit เมื่อ: `account_name` ไม่ว่าง และ (`account_type` ไม่มี/`BANK_ACCOUNT` + `bank_code` ∈ `XENDIT_TH_BANK_CODES` + `account_number` 10–12 หลัก (กฎ 39a เดิม))
   หรือ (`MOBILE_NO` + `account_number` ตรง `^0\d{9}$`) หรือ (`NATIONAL_ID` + 13 หลัก + check digit ของเลขประจำตัวประชาชนไทย) — validator admin (`.strict()`) รับ `account_type`, `bank_code`
   เพิ่ม: `bank_code` ไม่อยู่ในรายการ / มากับ PromptPay / เลขไม่ตรงรูปแบบของ type → 400 `invalid_data`; แถวเดิมไม่มี `bank_code` = ไม่พร้อม (ทาง manual ใช้ได้); `bank_name` ยังบังคับ (AC-46 เดิม)
   `XENDIT_TH_BANK_CODES` = ค่าคงที่เดียวใน `src/modules/xendit-payout/banks.ts` (รหัส + ชื่อไทย/อังกฤษ) ค่าเริ่มต้นจากหน้า channel codes (ADR-050 แหล่งอ้างอิง) — ยืนยันใน XP-M1
8. อนุมัติ: `destination` = snapshot จาก `payout_info` ครั้งแรกที่อนุมัติ และไม่ถูกเขียนทับ (รวมหลัง compensation และการอนุมัติซ้ำ) → request ของ Xendit จาก payout เดียวกันเหมือนเดิมทุกครั้ง
9. อนุมัติได้เฉพาะ `method = xendit` + `status = requested` (อื่น → 400 `AFFILIATE_PAYOUT_NOT_REQUESTED`); affiliate ต้องยัง `active` (ไม่งั้น 400 `AFFILIATE_NOT_ACTIVE` — แอดมิน Reject);
   `destination` ว่างและ `payout_info` ไม่พร้อม → `AFFILIATE_PAYOUT_INFO_REQUIRED`; Reject ได้เฉพาะ `requested`
10. โหมดอัตโนมัติ (อนาคต): `approve-affiliate-withdrawal` รับ `approved_by` ไม่อ่าน actor จาก request เอง — v1 มีผู้เรียกเดียวคือ admin route (`approved_by = req.auth_context.actor_id`)
11. ส่งไป Xendit: `reference_id` และ `idempotency-key` = `payout.id`; จำนวน = `net_amount × 100` ด้วย `MathBN` ต้องเป็นจำนวนเต็ม (ไม่งั้น throw ก่อนเรียก); การแปลงอยู่ใน `toXenditPayoutRequest` ฟังก์ชันเดียว;
    error ถาวร = HTTP 400/401/403/404/409 (รวม `DUPLICATE_ERROR`) → `XENDIT_PAYOUT_REJECTED` + `error_code` ของ Xendit (ไม่มี body/PII); error ชั่วคราว = timeout 15 วิ / network / 5xx / 429
12. ถอนซ้ำไม่ได้: (a) ถือ lock ตามหัวข้อ Workflows; (b) idempotency key เดียวต่อ payout → อนุมัติพร้อมกันสองครั้ง/อนุมัติซ้ำ/job ส่งซ้ำ ได้ Xendit payout เดียว; (c) entry อยู่ใน payout ที่จองได้ทีละใบ (กฎ 2)
13. webhook `POST /hooks/xendit/payout`: ไม่มี/ไม่ตรง `x-callback-token` → 401 ไม่อ่าน DB/ไม่เรียก Xendit; `XENDIT_WEBHOOK_TOKEN` ไม่ตั้ง → 401 ทุก request; `data.reference_id` ไม่ใช่ payout `xendit`
    ของเรา → 200 `{ received: true, ignored: true }` (log info ไม่มี payload); ไม่งั้นรัน `apply-xendit-payout-status`; lock ไม่ว่าง/DB/Xendit ล่ม → 503 (Xendit retry); สถานะตัดสินจาก `GET` ไม่ใช่ payload
14. state machine (สถานะ Xendit จาก `GET` → ของเรา; เดินหน้าอย่างเดียว; ซ้ำ = no-op):
    `processing` + `SUCCEEDED` → `paid` (`paid_at` = เวลาประมวลผล, `reference` = `xendit_payout_id`, entry `approved → paid`) ·
    `processing` + `FAILED`/`REJECTED`/`COMPLIANCE_REJECTED`/`CANCELLED`/`EXPIRED` → `failed` (`failure_code`; entry คืนตามกฎ 2) ·
    `paid` + `REVERSED` → `reversed` (entry คง `paid` — Q-XP-4) · สถานะอื่น (`ACCEPTED`, `REQUESTED`, `PENDING_COMPLIANCE*`, `ROUTING`, `READY`, `LOCKED`) → บันทึก `xendit_status` เท่านั้น ·
    คู่อื่น (เช่น `failed` + `SUCCEEDED`, `requested` + ใดๆ) → ไม่เปลี่ยน + ops alert; `reference_id`/`destination_amount`/`destination_currency` จาก `GET` ไม่ตรง payout → ไม่เปลี่ยน + ops alert
15. ops alert (`sendOpsAlert`, `idempotency_key` = `xendit-payout:<payout_id>:<เหตุ>`): `INSUFFICIENT_BALANCE`, `reversed`, ข้อมูลไม่ตรง (กฎ 14), `processing` เกิน 48 ชม. — เนื้อหามีแค่ payout id,
    affiliate id, `failure_code`/สถานะ (ไม่มีเลขบัญชี/ชื่อบัญชี)
16. job `xendit-payout-reconcile` ทุก 15 นาที: payout `xendit` + `processing` ที่ `updated_at` เก่ากว่า 10 นาที → `apply-xendit-payout-status` (ไม่มี `xendit_payout_id` → ส่ง create ซ้ำด้วย key/body เดิม)
    ทีละรายการ ขอ lock ไม่ได้ → ข้ามรอบนี้ (แบบ spec 05 กฎ 32a)
17. PII: เลขบัญชีเต็มอยู่ได้เฉพาะ `payout_info`, `payout.destination` และ request ที่ส่ง Xendit — ห้ามอยู่ใน log, ops alert, error message, response ของ portal และ response admin ของ payout (mask เหลือ 4 ตัวท้าย);
    ไม่ log body ของ Xendit (request/response/webhook)
18. portal payouts: แถวของ affiliate อื่นไม่เห็น (เดิม); field ตามหัวข้อ API; สถานะไทยตาม UI
19. ไม่ตั้ง `XENDIT_SECRET_KEY` → module ไม่ลงทะเบียน; `GET /affiliate/me/withdrawable` คืน `enabled=false`; POST withdrawals/approve → 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; webhook → 401; ทาง manual ทำงานปกติ
20. prod guard (ADR-010): `NODE_ENV=production` + `XENDIT_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS=true` → throw ตอนบูต; ตั้ง `XENDIT_SECRET_KEY` แต่ขาด `XENDIT_WEBHOOK_TOKEN` หรือ
    `AFFILIATE_WITHDRAWAL_FEE_THB` ไม่ถูกรูปแบบ/นอก `[0, 500)` → throw ตอนบูต (ทุก env); `check:go-live` FAIL เมื่อ key ไม่ขึ้นต้น `xnd_production_`, ตั้ง `XENDIT_API_BASE_URL`, หรือ key ตั้งแต่ขาด token
21. ก่อน merge `feature/xendit-payout` → develop: XP-M1 ผ่าน (ผลใน `docs/evidence/affiliate-xendit/XP-M1/REPORT.md`) และ `production.md` มี go-live ข้อใหม่ "โอนถอนจริง ฿500 1 รายการ + webhook ถึง"

## Acceptance criteria (Given/When/Then, numbered)
- AC-373 (XP-1, กฎ 11, 17) unit `src/modules/xendit-payout/__tests__/client.unit.spec.ts` (mock `fetch`): `createPayout` ยิง `POST {base}/v3/payouts` header `authorization: Basic base64(key + ":")`,
  `api-version: 2025-09-01`, `idempotency-key = payout.id`; payout `net_amount = "485.50"` → จำนวน `48550` (integer); `"1.005"` → throw ก่อนยิง; 400/401/403/404/409 → error ถาวรมี `error_code`;
  500/503/429/timeout 15 วิ (fake timer)/network → error ชั่วคราว; ทุก error message และทุก log (spy logger) ไม่มีเลขบัญชี/ชื่อบัญชีของ input; `verifyCallbackToken` ถูก → true, ผิด/ยาวต่าง/ว่าง/token ไม่ตั้ง → false ไม่ throw
- AC-374 (XP-1, กฎ 19, 20) unit config/guard: ไม่ตั้ง `XENDIT_SECRET_KEY` → ไม่มี module `xendit_payout` ใน config; ตั้ง → มี; production + `XENDIT_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS` → throw
  ข้อความมีชื่อตัวแปร (มี → ผ่าน); key ตั้งแต่ไม่มี `XENDIT_WEBHOOK_TOKEN` → throw; fee `"abc"`, `"-1"`, `"500"`, `"1.234"` → throw, `"0"`, `"15"`, `"499.99"` → ผ่าน;
  `check:go-live`: key `xnd_development_…` → FAIL, `XENDIT_API_BASE_URL` ตั้ง → FAIL, `xnd_production_…` + token → ไม่มี FAIL ของ Xendit; `.env.example` มีทั้ง 4 ชื่อ
- AC-375 (XP-2, กฎ 11, 13) mock `tools/xendit-mock/server.mjs` (unit/contract ของ mock ใน backend jest): POST ซ้ำ key + body เดิม → payout id เดิม; key เดิม body ต่าง → 409 `DUPLICATE_ERROR`;
  เลขบัญชี `121212` → GET ได้ `FAILED`/`INVALID_DESTINATION`, `999999` → `REJECTED_BY_CHANNEL`, อื่น → `SUCCEEDED`; endpoint ควบคุม `POST /__control/payouts/:id/status` เปลี่ยนสถานะ (รวม `REVERSED`)
  และส่ง webhook ไป URL ที่ตั้งพร้อม `x-callback-token`; ขาด field บังคับ/จำนวนไม่ใช่จำนวนเต็ม → 400 `API_VALIDATION_ERROR`; นับจำนวน create ต่อ key ได้ (`GET /__control/stats`);
  `POST /__control/fail-next` ทำให้ request ถัดไปตอบ 503 หรือหน่วงตามที่สั่ง (ใช้ใน AC-380)
- AC-376 (XP-3, กฎ 2, 7) integration http `affiliate-withdrawal-model.spec.ts`: payout `failed`/`rejected` ที่มี entry E → `listPayableCommissionEntries` คืน E; `requested`/`processing`/`paid`/`draft` → ไม่คืน;
  AC-19, AC-20, AC-28 ของ spec 05 ผ่านโดยไม่แก้ค่าที่คาด; `POST /admin/affiliate/affiliates/:id` `payout_info` แบบ bank + `bank_code` ในรายการ → 200; `bank_code` นอกรายการ, `MOBILE_NO` + `"0812345678"` → 200 /
  `"812345678"` → 400, `NATIONAL_ID` เลข check digit ถูก → 200 / ผิด → 400, PromptPay + `bank_code` → 400; AC-46 เดิมผ่าน; unit `isXenditPayoutReady` ครบทุกแขนงของกฎ 7 (แถวเดิมไม่มี `bank_code` → false)
- AC-377 (XP-4, กฎ 3–6) integration http `affiliate-withdrawal-request.spec.ts` (`AFFILIATE_WITHDRAWAL_FEE_THB=15`): Ann `active` มี entry approved ฿300 + ฿250 (+ reversed ของ line ที่ approved −฿20) และ payout_info พร้อม →
  `GET /affiliate/me/withdrawable` = `{ enabled: true, amount: 530, fee: 15, net_amount: 515, minimum: 500, payout_ready: true, open_payout_id: null }`; POST `{ expected_amount: "530" }` → 200 payout `method=xendit`,
  `status=requested`, `amount=530`, `fee=15`, `net_amount=515` (เทียบ `MathBN`), `entry_ids` ครบ 3; POST ซ้ำ → 409 `AFFILIATE_WITHDRAWAL_IN_PROGRESS`; `expected_amount: "529"` → 409 `AFFILIATE_WITHDRAWAL_AMOUNT_CHANGED`;
  ยอด ฿499.99 → 400 `AFFILIATE_WITHDRAWAL_BELOW_MINIMUM`; payout_info ไม่มี `bank_code` → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`; Ann `suspended` → 403, `pending` → 403; token customer/ไม่มี token → 401;
  ไม่ตั้ง `XENDIT_SECRET_KEY` → `enabled=false` และ POST → 400 `AFFILIATE_WITHDRAWAL_UNAVAILABLE`; `POST /affiliate/me/payouts` ยัง 404 (AC-32)
- AC-378 (XP-4, กฎ 12c) integration: ยิง POST withdrawals 2 ครั้งพร้อมกัน → 1×200 + 1×409 และมี payout `requested` 1 แถว; ยิง withdrawals พร้อมกับ `POST /admin/affiliate/payouts` (manual) ของ Ann →
  ไม่มี entry ใดอยู่ใน `entry_ids` ของ payout ที่จองมากกว่า 1 ใบ; unit/spy: workflow ขอ lock `affiliate-payout:<affiliate_id>`
- AC-379 (XP-4, กฎ 18) integration: `GET /affiliate/me/payouts` คืนแถว `xendit` ที่มี `method`, `fee`, `net_amount`, `status`, `failure_code` และ**ไม่มี** key `destination`, `xendit_payout_id`, `rejection_reason`, `entry_ids`, `reference`;
  `GET /affiliate/me/withdrawable` และทุก response ของ portal ไม่มีเลขบัญชีเต็ม (ค้น string ใน JSON); AC-32 ผ่าน
- AC-380 (XP-5, กฎ 8–12) integration http `affiliate-withdrawal-approve.spec.ts` (mock): approve payout `requested` → 200 `processing`, `approved_by` = admin id, mock ได้ create 1 ครั้งด้วย key = payout id และ
  จำนวน = `net_amount × 100`; approve พร้อมกัน 2 ครั้ง → mock นับ create ต่อ key = 1 และอีกครั้งได้ 400 `AFFILIATE_PAYOUT_NOT_REQUESTED` (mock ตอบทันที — รอ lock ไม่เกิน 5 วิ);
  approve `draft`/`paid` → 400; Ann ถูก suspend หลังขอ → 400 `AFFILIATE_NOT_ACTIVE`; mock ตอบ 400 → API 400 `XENDIT_PAYOUT_REJECTED`, payout กลับ `requested`, `destination` คงเดิม;
  แก้ `payout_info` แล้ว approve ใหม่ → body ที่ mock ได้เท่าครั้งแรก (ปลายทางเดิม); mock ตอบ 503/หน่วงเกิน timeout → API 200, `processing`, `xendit_payout_id = null`;
  mark-paid และ `DELETE` (cancel) ของ payout `xendit` ทุกสถานะ → 400; reject `{ reason: "บัญชีปิด" }` → `rejected` และ entry ถอนใหม่ได้ (withdrawable = ยอดเดิม); reject `processing` → 400; ไม่มี token admin → 401
- AC-381 (XP-6, กฎ 13, 14) integration http `xendit-payout-webhook.spec.ts` (mock + ส่ง webhook จาก test): ไม่มี/ผิด token → 401 และ payout ไม่เปลี่ยน, mock ไม่ถูกเรียก GET; `SUCCEEDED` → `paid`,
  `reference` = `xendit_payout_id`, entry ใน `entry_ids` ที่ approved → `paid` (reversed คงเดิม), Earnings ของ Ann ย้ายเข้า `paid`; webhook ซ้ำ → 200 ไม่มีการเปลี่ยนเพิ่ม; `FAILED` → `failed` + `failure_code`,
  `GET /affiliate/me/withdrawable` กลับเป็นยอดเดิม และขอใหม่ได้; payload บอก `SUCCEEDED` แต่ mock GET = `FAILED` → `failed`; webhook `failed` มาหลัง `paid` (mock GET = `SUCCEEDED`) → ยัง `paid`;
  reference ไม่รู้จัก → 200 `ignored`; mock GET `destination_amount` ≠ payout → ไม่เปลี่ยน + ops alert 1 รายการ; lock ถูกถือค้าง → 503
- AC-382 (XP-6, กฎ 14, 15) integration: `paid` + mock `REVERSED` → `reversed`, entry คง `paid`, ops alert key `xendit-payout:<id>:reversed` 1 รายการ (webhook ซ้ำไม่เพิ่ม); `FAILED`/`INSUFFICIENT_BALANCE` → ops alert
  key `…:insufficient_balance`; spy transport ของ winston (แบบ `line-email-request.spec.ts`) + notification ที่สร้าง: ไม่มีเลขบัญชี/ชื่อบัญชีของ Ann ตลอดทั้งไฟล์ test (กฎ 17)
- AC-383 (XP-7, กฎ 16) integration (เรียก job ตรง): payout `processing` ที่ `xendit_payout_id = null` อายุ > 10 นาที → job ส่ง create ซ้ำ (mock key เดิม = 1 payout) แล้วได้สถานะตาม mock;
  มี `xendit_payout_id` และ mock `SUCCEEDED` → `paid`; อายุ < 10 นาที → ไม่แตะ; lock ถูกถือ → ข้ามและจบ < 10 วิ; `processing` อายุ > 48 ชม. → ops alert `…:stuck` 1 ครั้งต่อ payout
- AC-384 (XP-8a, กฎ 7) e2e admin `e2e/xp-8a-payout-info.spec.ts` (`lng=en`, `loginAdmin`): เลือก Bank account + bank code + เลข 10 หลัก → บันทึก → `GET` admin ได้ค่า; PromptPay mobile ไม่มีช่อง bank code;
  เลขผิดรูปแบบ → `affiliate-payout-info-error` และไม่มี request; dblclick save = 1 request; e2e admin affiliate เดิม (AC-43, AC-46) ผ่าน; i18n parity en/th ผ่าน
- AC-385 (XP-8b, กฎ 1, 9) e2e admin `e2e/xp-8b-payout-approve.spec.ts` (backend ชี้ mock): แถว `requested` มี menuitem "Approve & transfer"/"Reject" และไม่มี "Mark paid"; Approve → prompt แสดงยอดสุทธิ + `•••• 1234`
  → ยืนยัน (dblclick) → `POST …/approve` 1 ครั้ง แถวเป็น processing โดยไม่ reload; ยกเลิก prompt → ไม่มี request; Reject + เหตุผล → แถว rejected; mock ตอบ 400 → toast error + แถวยัง requested;
  แถว `draft` ยังมี Mark paid/Cancel ตามเดิม (AC-44, AC-26 ผ่าน)
- AC-386 (XP-9, กฎ 3–6, 14) e2e `e2e/xp-9-portal-withdraw.spec.ts` (mock + ส่ง webhook ผ่าน endpoint ควบคุม): Ann มียอด ฿530, fee 15 → `affiliate-withdraw-amount`/`-fee`/`-net` = ฿530/฿15/฿515 (ค่าจาก API);
  กด `affiliate-withdraw-button` → `affiliate-withdraw-confirm` แสดงสามยอด → ยืนยัน (dblclick = POST 1 ครั้ง) → แถวใหม่สถานะ "รอแอดมินอนุมัติ" + การ์ดแสดง notice คำขอค้าง; admin approve ผ่าน API + mock `SUCCEEDED`
  → reload แล้วแถวเป็น "โอนแล้ว"; ข้อความทุกส่วนมีอักษรไทย; 375×812 ไม่ล้นแนวนอน
- AC-387 (XP-9, กฎ 4–6, 19) e2e (ไฟล์เดียวกัน): ยอด ฿499.99 → `affiliate-withdraw-notice` (ต่ำกว่าขั้นต่ำ) ไม่มีปุ่ม; ไม่มีข้อมูลบัญชีพร้อม → notice ติดต่อร้าน; ยอดเปลี่ยนระหว่างเปิด dialog (สร้าง entry ผ่าน API) → ยืนยันแล้วเห็น
  ข้อความไทยว่ายอดเปลี่ยน + ยอดใหม่หลัง refresh ข้อมูล; `failed` + `INVALID_DESTINATION` → แถวแสดง "ข้อมูลบัญชีไม่ถูกต้อง"; unit Vitest: render การ์ดด้วย response mock `amount 530 / fee 15 / net_amount 999`
  → แสดง ฿999 (ใช้ค่าจาก API ไม่คำนวณเอง) และ `enabled=false` ไม่ render การ์ด
- AC-388 (XP-10, กฎ 20, 21) static backend unit `src/__tests__/xendit-ops-docs.unit.spec.ts`: `docs/ops/production.md` มีหัวข้อ "Xendit payout" ที่มีชื่อ env ทั้ง 4, URL webhook `/hooks/xendit/payout`, event `v3_payout.*`,
  คำเตือน `XENDIT_API_BASE_URL` ห้ามตั้งบน staging/prod และ go-live ข้อใหม่ "โอนถอนจริง"; `ops-runbook.unit.spec.ts` เดิมผ่าน

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: lock ตามหัวข้อ Workflows (timeout 5 วิ, ttl 30 วิ เท่าของเดิม; step แยกต่อ key — LINE-N1); webhook/job ขอ lock ไม่ได้ → 503/ข้าม ไม่รอนาน
- idempotency: Xendit idempotency key = payout id (โอนได้ ≤ 1 ครั้งต่อ payout แม้ retry/อนุมัติซ้ำ/job ส่งซ้ำ); webhook ซ้ำ/สลับลำดับ = no-op ด้วย state machine + สถานะจาก `GET`;
  อายุ key ของ Xendit ยืนยันใน XP-M1 (job ส่งซ้ำภายใน 10–15 นาที — ต่ำกว่าอายุที่พบใน XP-M1 ต้องบันทึก)
- เงิน: `MathBN` ทุกจุด (amount/fee/net, ×100 → สตางค์, เทียบยอดจาก Xendit); storefront ไม่คำนวณเงิน
- external call อยู่ step สุดท้ายของ workflow อนุมัติ; ไม่มี compensation ใดเรียก Xendit
- scale: ถอนได้ทีละคำขอต่อ affiliate; job อ่านเฉพาะ `processing` (index `(method, status, updated_at)` ใน migration ของ XP-3)
- observability: log info/warn ชื่อ event `xendit_payout_*` พร้อม payout id/สถานะ/`failure_code` เท่านั้น; ops alert ตามกฎ 15; ไม่ log body ของ Xendit (กฎ 17)
- PII: เลขบัญชีเต็มเฉพาะใน DB + request ไป Xendit; evidence/screenshot ใช้เลขบัญชีปลอมของ test mode เท่านั้น

## Test plan: unit / integration / e2e, mapped to AC numbers
| ระดับ | AC |
|---|---|
| unit (backend jest) | AC-373, AC-374, AC-375 (contract ของ mock), AC-376 (`isXenditPayoutReady`), AC-378 (spy lock), AC-388 |
| integration http (ทีละไฟล์ในเครื่อง; mock เริ่มเป็น process ลูกแบบ `integration-tests/helpers/line.ts`) | AC-376–AC-383 |
| e2e admin + qa | AC-384, AC-385 |
| e2e portal + qa (CI เริ่ม `tools/xendit-mock` แบบ line-mock ใน job `storefront-e2e`) | AC-386, AC-387 |
| manual ก่อน merge เข้า develop (owner มีบัญชี) | XP-M1 |
Xendit จริงไม่ถูกเรียกใน CI เลย (ไม่มี secret Xendit ใน repo/CI)

## Tasks (each = one PR เข้า `feature/xendit-payout`, ≤ ~400 LOC, ordered, with dependencies)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| XP-1 | module `xendit-payout` (client `fetch` + `toXenditPayoutRequest` + `banks.ts`) + ลงทะเบียนตาม env + guard/`check:go-live` + `.env.example` | `src/modules/xendit-payout/**`, `medusa-config.ts`, `src/lib/prod-guards.ts`, `src/scripts/check-go-live.ts`, `.env.example`, unit | ~250 + ~200 test | AC-373, AC-374 | ADR-050 accepted, PR spec นี้ | — |
| XP-2 | Xendit จำลอง `tools/xendit-mock/server.mjs` + helper integration | `tools/xendit-mock/server.mjs`, `integration-tests/helpers/xendit.ts`, unit contract | ~250 + ~120 test | AC-375 | PR spec นี้ (∥ XP-1) | — |
| XP-3 | data model payout (สถานะ/field ใหม่ + migration + index) + SQL กฎ 2 + validator `payout_info` + `isXenditPayoutReady` + admin GET mask | `src/modules/affiliate/models/payout.ts`, `migrations/`, `service.ts`, `utils/payout-info.ts` (ใหม่), `src/api/admin/affiliate/validators.ts`, admin payouts route, integration | ~200 + ~200 test | AC-376 | XP-1 (`XENDIT_TH_BANK_CODES`) — ∥ XP-2 | — |
| XP-4 | portal API: `GET /affiliate/me/withdrawable`, `POST /affiliate/me/withdrawals` + workflow `request-affiliate-withdrawal` + allow-list payouts + error codes | `src/workflows/affiliate/affiliate-withdrawal.ts` (ใหม่), `src/api/affiliate/me/{withdrawable,withdrawals}/route.ts`, `src/api/affiliate/{middlewares,validators}.ts`, `me/payouts/route.ts`, `modules/affiliate/errors.ts`, integration | ~280 + ~250 test | AC-377, AC-378, AC-379 | XP-3 (+ XP-1 สำหรับ `enabled`) | — |
| XP-5 | workflow approve/reject + `sendXenditPayoutStep` + admin routes | `affiliate-withdrawal.ts`, `src/api/admin/affiliate/payouts/[id]/{approve,reject}/route.ts`, `src/api/admin/affiliate/{middlewares,validators}.ts`, integration | ~300 + ~250 test | AC-380 | XP-1, XP-2, XP-4 | — |
| XP-6 | webhook route + `apply-xendit-payout-status` + ops alert | `src/api/hooks/xendit/payout/route.ts`, `src/workflows/affiliate/apply-xendit-payout-status.ts`, `src/api/middlewares.ts` (ถ้าต้องตั้ง body parser), integration | ~300 + ~250 test | AC-381, AC-382 | XP-5 | — |
| XP-7 | job `xendit-payout-reconcile` | `src/jobs/xendit-payout-reconcile.ts`, integration | ~120 + ~150 test | AC-383 | XP-6 | — |
| XP-8a | admin: drawer ข้อมูลรับเงิน (account type + bank code) | `src/admin/components/affiliate/payout-info-drawer.tsx`, `src/admin/lib/affiliate.ts`, i18n `ecom-affiliate` en/th, e2e | ~150 + ~120 test | AC-384 | XP-3 (∥ XP-4..7) | ✓ |
| XP-8b | admin: ตาราง Payouts สถานะใหม่ + Approve/Reject | `payouts-table.tsx`, `reject-prompt.tsx` (ใหม่ แบบ `mark-paid-prompt.tsx`), `lib/affiliate.ts`, i18n, e2e, `ci.yml` (เริ่ม mock ใน e2e — ตัวแรกที่ต้องใช้) | ~300 + ~150 test | AC-385 | XP-5 (∥ XP-6/7); ชน `lib/affiliate.ts`/i18n กับ XP-8a (ตัวหลัง sync) | ✓ |
| XP-9 | portal: การ์ดถอน + dialog + สถานะไทยในแถว payout | `app/[countryCode]/(main)/affiliate/payouts/page.tsx`, `modules/affiliate/components/withdraw-card/**` (ใหม่), `lib/data/affiliate-portal.ts`, ESLint path ไทย, Vitest, e2e | ~300 + ~200 test | AC-386, AC-387 | XP-4, XP-6, XP-8b (`ci.yml` เริ่ม mock) | ✓ |
| XP-10 | เอกสาร ops: `production.md` หัวข้อ Xendit + go-live ข้อใหม่ + runbook ตรวจ payout ค้าง | `docs/ops/production.md`, static unit | ~80 + ~60 test | AC-388 | XP-6 (∥ XP-7–9) | — |
| XP-M1 | **manual (owner + session หลัก)** — Xendit test mode จริง: โอน THB เข้าบัญชีธนาคาร + PromptPay mobile, webhook จริงถึง `/hooks/xendit/payout`, ยืนยัน field บังคับ/รหัสธนาคาร/`routing_type`/อายุ idempotency/ค่าธรรมเนียม; ส่วนต่างจาก mock → PR แก้ `toXenditPayoutRequest`/`banks.ts`/mock ก่อน; evidence `docs/evidence/affiliate-xendit/XP-M1/REPORT.md` | — | — | กฎ 21 | XP-1..10 + Q-XP-1 (บัญชี Xendit) | ✓ |
ลำดับ: (XP-1 ∥ XP-2) → XP-3 → XP-4 → XP-5 → XP-6 → XP-7; XP-8a หลัง XP-3; XP-8b หลัง XP-5; XP-9 หลัง XP-6 + XP-8b; XP-10 หลัง XP-6 · XP-M1 = ประตูก่อน merge เข้า develop
· integration หนัก (XP-3..7) — จำกัดพร้อมกันตามเครื่อง · port ของ mock ต่อ agent ต้องไม่ซ้ำ (helper ใช้ port ว่าง)

## Open questions (เรียงตามที่ block งาน)
1. **Q-XP-1 บัญชี Xendit ไทย** (block XP-M1 = merge เข้า develop; ไม่ block XP-1..10): สมัคร Xendit Thailand ในนามนิติบุคคล/บุคคลของร้าน + KYC + เปิด Payouts THB + key `MONEY-OUT` + ราคาค่าธรรมเนียมในสัญญา — **แนะนำ**: เริ่มสมัครเลย (KYC ใช้เวลา) ถาม sales ให้ยืนยัน local THB payout ผ่าน v3 และ field บังคับ
2. **Q-XP-2 ที่มาค่าธรรมเนียม** (block XP-1/XP-4): (ก) env `AFFILIATE_WITHDRAWAL_FEE_THB` ค่าคงที่ (ข) ตั้งใน admin (ค) ดึงจาก Xendit — **แนะนำ (ก)**: แสดงก่อนยืนยันได้แน่นอน, ไม่มี API ค่าธรรมเนียม local, ราคาเปลี่ยนนานครั้ง (ADR-050 D3)
3. **Q-XP-3 แสดงปลายทางแบบ mask ใน portal** (block XP-4/XP-9): (ก) แสดงธนาคาร/PromptPay + `•••• 4 ตัวท้าย` ใน dialog ยืนยัน (ข้อยกเว้นของ spec 05 Q5) (ข) คง Q5 แสดงแค่ "มีข้อมูลบัญชีแล้ว" — **แนะนำ (ก)**: affiliate เห็นว่าเงินจะไปบัญชีไหนก่อนกด ลดโอนผิด ความเสี่ยงต่ำ
4. **Q-XP-4 ธนาคารตีกลับหลังโอนสำเร็จ (`REVERSED`)** (block XP-6): (ก) payout `reversed` + ops alert แอดมินจัดการนอกระบบ (entry คง `paid`) (ข) คืน entry `paid → approved` ให้ถอนใหม่ได้ (ข้อยกเว้นใหม่ของ spec 05 กฎ 5) — **แนะนำ (ก) ใน v1**: เกิดน้อย ไม่แตะกฎ ledger; ถ้าเกิดบ่อยค่อยทำ (ข)
5. **Q-XP-5 ปลายทางที่รับ** (block XP-3): (ก) บัญชีธนาคาร + PromptPay เบอร์มือถือ + PromptPay เลขบัตรประชาชน (ข) บัญชีธนาคารอย่างเดียว — **แนะนำ (ก)**: Xendit ไทยรองรับทั้งสาม, e-wallet ได้ผ่าน PromptPay เบอร์มือถือเท่านั้น
6. **Q-XP-6 ขั้นต่ำคิดจากยอดสุทธิไหม** (ไม่ block): (ก) ฿500 ก่อนหักค่าธรรมเนียม (คำตัดสินปัจจุบัน) (ข) ยอดสุทธิ ≥ ฿500 — **แนะนำ (ก)**: affiliate เข้าใจง่ายจากยอดที่เห็นในหน้า Earnings, fee < 500 ทำให้ยอดสุทธิ > 0 เสมอ
7. **Q-XP-7 แจ้ง affiliate เมื่อโอนสำเร็จ/ล้ม** (ไม่ block): (ก) portal อย่างเดียวใน v1 (ข) อีเมลผ่าน Notification module — **แนะนำ (ก)** แล้วทำ (ข) เป็น task ถัดไปถ้า affiliate ถามบ่อย
