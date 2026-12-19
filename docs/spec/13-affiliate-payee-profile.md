# 13 ข้อมูลผู้รับเงิน/KYC ของ affiliate (ใบสมัคร + ที่อยู่ + เอกสาร) — เงื่อนไขของการโอนผ่าน Xendit
Status: draft (planner 2026-12-20) · ADR-051, ADR-052, ADR-053 = proposed · branch `feature/xendit-payout` (ต่อจาก spec 12 — ไม่ merge เข้า develop จนกว่า owner สั่ง) ·
AC ของ spec นี้ AC-417–AC-426 (AC-415 = PR #896, AC-416 สงวนให้ XP-N16 ของ spec 12) · กฎของ spec 12 ที่แตะ: กฎ 40 (ใหม่ — ประตู merge + อ้างกฎของ spec นี้); กฎ 39 สงวนให้ XP-N16

Goal (owner's words, 2026-12-20): "ที่อยู่ = ก: เก็บที่อยู่จริงของ affiliate และให้เก็บข้อมูลครบตามฟอร์มต้นแบบ" — ฟอร์ม "สมัครสมาชิกโปรแกรม KhumKha Affiliate":
ประเภทบัญชี (บุคคลธรรมดา / นิติบุคคล — **ทำเฉพาะบุคคลธรรมดา** แต่เพิ่มนิติบุคคลภายหลังได้โดยไม่รื้อ), ข้อมูลส่วนตัว (ชื่อ-นามสกุลตามบัตรประชาชน*, เลขบัตรประชาชน),
ที่อยู่ตามบัตรประชาชน (ที่อยู่, จังหวัด → เขต/อำเภอ → แขวง/ตำบล → รหัสไปรษณีย์), เอกสารยืนยันตัวตน (รูปบัตรประชาชน JPG/PNG/PDF ≤ 10 MB), ข้อมูลติดต่อ (เบอร์โทร* +66, อีเมลติดต่อ*),
บัญชีธนาคาร (ชื่อบัญชี, ธนาคาร, เลขที่บัญชี, รูปสมุดบัญชี), checkbox ยอมรับข้อตกลงโปรแกรม — ช่อง * บังคับตอนสมัคร; ที่อยู่/บัญชี/เอกสาร "เพิ่มภายหลังได้" แต่ต้องครบก่อนถอนผ่าน Xendit

ที่มา (XP-11 กับ Xendit test mode จริง 2026-12-20 — session หลัก probe `POST /v3/payouts`): `recipient.address` บังคับ `city` + `street_line_1` (ที่เราส่ง `{ country: "TH" }` ได้ 400
`API_VALIDATION_ERROR` ทุกครั้ง) → ไม่มีที่อยู่จริง = โอนไม่ได้เลย; รายละเอียดข้อเท็จจริงอื่นอยู่ spec 12 หัวข้อ "ผลค้นคว้า Xendit"

Out of scope: นิติบุคคล (เฉพาะโครงที่ขยายได้ — ADR-051 D3), ตรวจเลขบัตรกับกรมการปกครอง/บริการ KYC ภายนอก, OCR, ส่ง `details.*` (อีเมล/เบอร์/เลขบัตร) ให้ Xendit (ADR-051 D4),
งานลบเอกสารอัตโนมัติตามระยะเวลาเก็บ (รอ Q-KYC-6 → KYC-9), แจ้งเตือนอีเมลเมื่อแอดมินตรวจเอกสาร, affiliate ดาวน์โหลดเอกสารของตัวเอง (ADR-052 D4),
PromptPay ใน portal (รอ Q-KYC-3), XP-N16 (PromptPay `routing_value_1`, log `errors[]`, mock ตรวจ PromptPay — PR แยกของ spec 12 กฎ 39 / AC-416)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตัวตน/login ของ affiliate | Auth module actor `affiliate` (spec 05) | use as-is — ไม่เปลี่ยนการสมัครบัญชี |
| เก็บไฟล์เอกสาร | File Module + `uploadFilesWorkflow`/`deleteFilesWorkflow` (core-flows), `getDownloadStream`, `access: "private"`; provider `file-local` (dev/CI) / `file-s3` (prod) | **extend** — ตั้ง `private_upload_dir` ของ `file-local` นอก `static`, ตรวจขนาด/ชนิดเอง (File Module ไม่ตรวจ), stream ผ่าน route ของเรา (ADR-052) |
| route upload | `/admin/uploads` ของ Medusa (แอดมิน, public) | ใช้ไม่ได้ (actor ต่าง + public) → custom route ของ portal |
| ข้อมูลจังหวัด/อำเภอ/ตำบลไทย | ไม่มี (Region/Country ระดับประเทศ; `province` ของ address เป็นข้อความ); ไม่มี plugin | **custom** — JSON vendored (ADR-053) |
| model/service | `MedusaService`, DML `model.define`, migration ของ module | extend module `affiliate` — model `AffiliatePayeeProfile` (ADR-051 D1) |
| lock | Locking module `acquireLockStep`/`releaseLockStep` | use as-is — key เดิม `affiliate-payout:<affiliate_id>` (กันแก้ข้อมูลชนกับคำขอถอน — กฎ 11) |
| body ใหญ่ของ route | `bodyParser.sizeLimit` ใน `defineMiddlewares` | use as-is เฉพาะ route อัปโหลด (ADR-052 D2) |
| ปลายทางโอน/การ mask | `payout_info` + `isXenditPayoutReady` + `maskPayoutDestination` (spec 12) | use as-is — ส่วนบัญชีธนาคารเขียน `payout_info` (ADR-051 D2) |
| redact log | `redactPii` ของเรา (spec 07) | extend — เพิ่ม key ใหม่ (กฎ 13) |
| admin UI | `@medusajs/dashboard/components`: `SectionRow`, `ActionMenu`; `@medusajs/ui`: `Drawer`, `Container`, `Heading`, `StatusBadge`, `Button`, `usePrompt`, `Prompt`, `toast`; i18n `ecom-affiliate` | use as-is (ADR-018/031) — ไม่สร้าง component ใน `components/common/` (ใช้ที่เดียว) |
| portal UI | shadcn ที่มีแล้ว: `Field`, `Input`, `RadioGroup`, `Select` (ADR-033), `Checkbox`, `Card`, `Alert`, `Button`, `Separator`; react-hook-form + `zod/mini` (ADR-043) | use as-is — ไฟล์ใช้ `<Input type="file">` (shadcn ไม่มี file input); ไม่ต้อง `shadcn add` ตัวใหม่ (Combobox = `popover` + `command` ไม่จำเป็น: 77 จังหวัดใช้ `Select` ได้) |

## Data model (only new/changed)
`affiliate_payee_profile` (model ใหม่ `AffiliatePayeeProfile` ใน module `affiliate`, migration ใหม่; `MedusaService({ …, AffiliatePayeeProfile })` + test `query.graph` entity `affiliate_payee_profile`):
```
id: model.id({ prefix: "affpayee" }).primaryKey()
affiliate_id: text unique                     // 1:1 กับ affiliate (module เดียวกัน; ใช้ belongsTo ได้ถ้า builder เลือก — ต้อง unique)
account_type: enum ["individual", "business"] default "individual"   // v1 รับเฉพาะ individual (กฎ 1; ADR-051 D3)
first_name?: text, last_name?: text           // ตามบัตรประชาชน (กฎ 2)
national_id?: text                            // 13 หลัก (กฎ 3) — plaintext หรือเข้ารหัสตาม Q-KYC-7
phone?: text                                  // E.164 "+66XXXXXXXX(X)" (กฎ 2)
contact_email?: text
address_line?: text, province_id?: text, district_id?: text, subdistrict_id?: text, postal_code?: text   // id ของ dataset ADR-053 (กฎ 4)
id_card_file_id?: text, id_card_mime?: text, id_card_uploaded_at?: dateTime        // key ของ File Module (กฎ 6) — ไม่มี URL
bank_book_file_id?: text, bank_book_mime?: text, bank_book_uploaded_at?: dateTime
terms_version?: text, terms_accepted_at?: dateTime                                   // กฎ 16
// KYC-7b เท่านั้น (ถ้า Q-KYC-2 = ก/ค): verification_status enum ["pending_review","verified","rejected"], verified_at, verified_by, rejection_reason
```
`affiliate_payout.destination` (JSON เดิม — spec 12 กฎ 8): เพิ่ม key `recipient` ตอน snapshot (กฎ 9):
`{ type: "INDIVIDUAL", given_name, surname, address: { street_line_1, street_line_2, city, province_state, postal_code, country: "TH" } }`
`payout_info` ไม่เปลี่ยน schema (ส่วนบัญชีธนาคารของฟอร์มเขียนที่นี่ — กฎ 5)

## Workflows (name, steps, compensation)
- `upsert-affiliate-payee-profile` (portal; KYC-3): `acquireLockStep(affiliate-payout:<affiliate_id>)` → `validatePayeeEditableStep` (กฎ 11, 12 — อ่านอย่างเดียว) →
  `upsertPayeeProfileStep` (สร้าง/แก้แถว; compensation: สร้าง → ลบแถว, แก้ → คืนค่าเดิมทุก field) → `setPayoutInfoStep` เฉพาะเมื่อ body มีส่วนบัญชี (ใช้ `update-affiliate` เดิมแบบแทนที่ทั้งก้อน
  — spec 12 กฎ 23; compensation ของเดิมคืนทั้งก้อน) → `releaseLockStep`; ตรวจครบก่อนเขียน แล้วเขียนเป็น step ท้าย (บทเรียน #813)
- `upload-affiliate-payee-document` (portal; KYC-4): lock เดียวกัน → `validatePayeeEditableStep` → `uploadFilesWorkflow.runAsStep` (`access: "private"`, filename ตามกฎ 6;
  compensation ของ Medusa ลบไฟล์) → `setPayeeDocumentStep` (บันทึก id/mime/เวลาใหม่; compensation คืนค่าเดิม) → release → **หลัง workflow สำเร็จ** ลบไฟล์เดิมด้วย
  `deleteFilesWorkflow` (ล้ม → log warn `affiliate_payee_document_delete_failed affiliate=<id> kind=<kind>` ไม่มี key/ชื่อไฟล์; ไม่ทำให้ request ล้ม)
- `approve-affiliate-withdrawal` (spec 12; KYC-5): `validateApprovableStep` ตรวจกฎ 8 ของ spec นี้เพิ่ม; `markWithdrawalProcessingStep` snapshot `destination` = ของเดิม + `recipient` (กฎ 9) — compensation คงเดิม (คง `destination`)
- KYC-7b (ถ้า Q-KYC-2 = ก/ค): `verify-affiliate-payee` / `reject-affiliate-payee` (admin) — lock เดียวกัน → ตั้งสถานะ (compensation คืนค่าเดิม)

## API routes (store / admin), auth, request/response shape
- portal (`authenticate("affiliate", ["session","bearer"])` เดิม; สถานะตามกฎ 12):
  - `GET /affiliate/me/payee` → `{ payee: { account_type, first_name, last_name, national_id_last4, phone, contact_email, address_line, province, district, subdistrict, postal_code,
    documents: { id_card: { mime, uploaded_at } | null, bank_book: … | null }, bank: { bank_code, bank_label, account_name, account_last4 } | null, terms_accepted_at, terms_version },
    terms_current_version, missing: string[], ready_for_withdrawal: boolean }` (`province` ฯลฯ = `{ id, name_th }`; ยังไม่มีแถว → `payee` ค่าว่างทุก field + `missing` เต็ม)
  - `POST /affiliate/me/payee` body (`.strict()`): `{ account_type?, first_name?, last_name?, national_id?, phone?, contact_email?, address?: { address_line, province_id, district_id,
    subdistrict_id, postal_code }, bank?: { bank_code, account_name, account_number }, accept_terms_version? }` → response รูปเดียวกับ GET
  - `POST /affiliate/me/payee/documents/:kind` (`kind` ∈ `id_card` | `bank_book`) body `{ content_base64: string }` (`bodyParser.sizeLimit: "14mb"`) → `{ document: { kind, mime, uploaded_at } }`
  - `GET /affiliate/th-address` → `{ provinces: [{ id, name_th, name_en }] }`; `?province_id=` → `{ districts: […] }`; `?district_id=` → `{ subdistricts: [{ id, name_th, name_en, postal_codes: string[] }] }`
    (ส่งพร้อมกันสองพารามิเตอร์/ไม่รู้จัก id → 400 `invalid_data`); `Cache-Control: private, max-age=86400`
  - `GET /affiliate/me/withdrawable` (spec 12): `payout_ready` = กฎ 7 ของ spec 12 **และ** กฎ 7 ของ spec นี้; เพิ่ม `payee_missing: string[]` (KYC-5)
- admin (auth admin เดิม):
  - `GET /admin/affiliate/affiliates/:id/payee` → `{ payee }` รูปเดียวกับ portal แต่ไม่มี `missing`/`ready` → มี `missing` + `verification` (KYC-7b) และไม่มี `bank` (แอดมินดู `payout_info` ใน drawer เดิม)
  - `GET /admin/affiliate/affiliates/:id/payee/documents/:kind` → stream ไฟล์ (กฎ 14) / 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`
  - KYC-7b: `POST /admin/affiliate/affiliates/:id/payee/verify` body `{}` · `/reject` body `{ reason: string (trim 1–500) }`
- error code ใหม่ (`modules/affiliate/errors.ts`, ADR-028): 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`, `AFFILIATE_PAYEE_INVALID` (field ผิดรูปแบบ — message บอกชื่อ field ไม่มีค่า),
  `AFFILIATE_PAYEE_ADDRESS_INVALID`, `AFFILIATE_PAYEE_TERMS_REQUIRED`, `AFFILIATE_PAYEE_DOCUMENT_INVALID`, 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`,
  409 (`type: conflict`) `AFFILIATE_PAYEE_LOCKED`; ถอนเมื่อ profile ไม่ครบใช้ code เดิม `AFFILIATE_PAYOUT_INFO_REQUIRED` (spec 12 กฎ 5, 9)

## Admin UI (widgets/pages) and Storefront pages
- Storefront (portal, ข้อความไทยตรงในโค้ด ADR-014; หาด้วย testid; ฟอร์ม react-hook-form + `zod/mini` schema เดียว client/server — ADR-043, spec 09 กฎ 109):
  - หน้าใหม่ `/[cc]/affiliate/payee` หัวข้อ "สมัครสมาชิกโปรแกรม KhumKha Affiliate" (ชื่อแบรนด์: ใช้ค่าคงที่ชื่อร้านที่มีอยู่ถ้ามี ไม่งั้นตามต้นแบบ) ฟอร์ม `affiliate-payee-form` แบ่ง `Card` ตามหัวข้อของต้นแบบ:
    ประเภทบัญชี `RadioGroup` `affiliate-payee-account-type` (บุคคลธรรมดา เลือกไว้ / นิติบุคคล disabled + "เร็วๆ นี้") ·
    ข้อมูลส่วนตัว `affiliate-payee-first-name`, `affiliate-payee-last-name` (สองช่องใต้ป้าย "ชื่อ-นามสกุล (ตามบัตรประชาชน)" — กฎ 2), `affiliate-payee-national-id` ·
    ที่อยู่ตามบัตรประชาชน (คำอธิบาย "เพิ่มข้อมูลได้ภายหลังเพื่อออกเอกสารและถอนเงิน") `affiliate-payee-address-line` + `Select` `affiliate-payee-province` → `affiliate-payee-district` →
    `affiliate-payee-subdistrict` → `affiliate-payee-postal-code` (เปลี่ยนระดับบน = ล้างระดับล่าง; รหัสไปรษณีย์ตัวเดียว = เลือกให้อัตโนมัติ) ·
    เอกสารยืนยันตัวตน `affiliate-payee-id-card-file` (`<Input type="file" accept="image/jpeg,image/png,application/pdf">` + "ถ่ายให้เห็นข้อมูลบนบัตรชัดเจน", สถานะ `affiliate-payee-id-card-status`) ·
    ข้อมูลติดต่อ `affiliate-payee-phone` (prefix "+66" ด้วย `InputGroup`), `affiliate-payee-email` ·
    บัญชีธนาคาร `affiliate-payee-bank-account-name`, `Select` `affiliate-payee-bank-code` (ตัวเลือกจาก `XENDIT_TH_BANK_CODES` ผ่าน API — ไม่ copy ค่าคงที่), `affiliate-payee-bank-account-number`,
    `affiliate-payee-bank-book-file` + `affiliate-payee-bank-book-status` · `Checkbox` `affiliate-payee-terms` + ลิงก์ `affiliate-payee-terms-link` (ปลายทางตาม Q-KYC-5) ·
    ปุ่ม `affiliate-payee-submit` (disabled ระหว่างส่ง), error `affiliate-payee-error`, ผลสำเร็จ `affiliate-payee-saved`, รายการที่ยังขาดก่อนถอน `affiliate-payee-missing`
  - nav ของ portal เพิ่มลิงก์ "ข้อมูลผู้รับเงิน"; หลังสมัครบัญชี (`affiliateRegister` และสมัครด้วย LINE) redirect ไป `/affiliate/payee` แทนหน้าแรก (ตาม Q-KYC-1)
  - การ์ดถอน (spec 12 `withdraw-card`): notice `payout_info` เดิมเปลี่ยนข้อความเป็น "กรุณากรอกข้อมูลผู้รับเงินให้ครบก่อนถอน" + ลิงก์ `affiliate-withdraw-payee-link` ไป `/affiliate/payee`
  - หน้า Profile: แถว "ข้อมูลรับเงิน" (`affiliate-payout-info-status`) ลิงก์ไป `/affiliate/payee`
  - `next.config`: `experimental.serverActions.bodySizeLimit` ≥ 10 MB + base64 (ADR-052 D2)
- Admin (`src/admin/`, ภาษาผ่าน i18n `ecom-affiliate` en/th — ADR-031):
  - ตาราง Affiliates: menuitem "Payee profile" ใน `ActionMenu` เดิมของแถว → `Drawer` แบบ state (`affiliate-payee-drawer`) แสดง `SectionRow` ทุก field (เลขบัตร mask), รายการที่ขาด,
    ปุ่ม `affiliate-payee-document-id-card` / `affiliate-payee-document-bank-book` เปิดไฟล์ในแท็บใหม่ (route stream — admin session cookie) หรือ "Not uploaded"
  - KYC-7b (ถ้า Q-KYC-2 = ก/ค): `StatusBadge` `affiliate-payee-verification` + ปุ่ม Verify (`usePrompt`) / Reject (`Prompt` + เหตุผล `affiliate-payee-reject-reason`) กันกดซ้ำ `createSingleFlight`

## Business rules (numbered, testable)
1. ประเภทบัญชี: `account_type` ไม่ส่ง = `individual`; `business` → 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED` และไม่เขียนใดๆ; ตรรกะที่ต่างตามประเภท (ความครบ — กฎ 7, mapping Xendit — กฎ 10)
   เป็น `switch (account_type)` ที่เดียวต่อเรื่อง (ADR-051 D3)
2. ข้อมูลบังคับตอนสมัคร (*): `first_name`, `last_name` (trim, ช่องละ 1–50 code point — เพดาน `given_name`/`surname` ของ Xendit จึงไม่ต้องตัด; ห้ามมีตัวเลข),
   `phone` (รับ `0XXXXXXXXX`/`XXXXXXXXX`/`+66XXXXXXXXX` ตัด `-`/ช่องว่าง → เก็บ `+66` + 8–9 หลักที่ไม่ขึ้นต้น 0; อื่น → 400 `AFFILIATE_PAYEE_INVALID`),
   `contact_email` (รูปแบบอีเมล ≤ 254) และยอมรับข้อตกลง (กฎ 16) — POST ครั้งแรก (ยังไม่มีแถว) ที่ขาดตัวใด → 400 `AFFILIATE_PAYEE_INVALID`/`AFFILIATE_PAYEE_TERMS_REQUIRED`;
   ครั้งต่อไปส่งเฉพาะส่วนที่แก้ได้ (field ที่ไม่ส่ง = คงเดิม; ส่ง `null` กับช่องบังคับ → 400)
3. `national_id`: ตัด `-`/ช่องว่าง → 13 หลัก + check digit (`isThaiNationalId` เดิมของ `payout-info.ts`) ไม่งั้น 400 `AFFILIATE_PAYEE_INVALID`
4. ที่อยู่ = ก้อนเดียว (`address`): `address_line` trim 1–255 code point (เพดาน `street_line_1`) และ `subdistrict_id` อยู่ใต้ `district_id` อยู่ใต้ `province_id` และ `postal_code` ∈ รหัสของตำบลนั้น
   ตาม dataset (ADR-053) — ขาด/ไม่สอดคล้อง → 400 `AFFILIATE_PAYEE_ADDRESS_INVALID` (ไม่บันทึกบางส่วน); `address: null` = ล้างที่อยู่
5. บัญชีธนาคาร = ก้อนเดียว (`bank`): เขียน `payout_info` = `{ account_type: "BANK_ACCOUNT", bank_code, bank_name: <name_th ของ bank_code>, account_number (ตัด -/ช่องว่าง), account_name (trim) }`
   แทนที่ทั้งก้อน (spec 12 กฎ 23) ผ่าน validator เดิม (spec 12 กฎ 7 — ผิด → 400 `invalid_data` เดิม); ไม่ส่ง `bank` = `payout_info` คงเดิม (รวม PromptPay ที่แอดมินตั้ง — Q-KYC-3)
6. เอกสาร: ขนาดหลัง decode base64 1–10,485,760 ไบต์ และ magic bytes เป็น JPEG/PNG/PDF (ADR-052 D2) ไม่งั้น 400 `AFFILIATE_PAYEE_DOCUMENT_INVALID` (ไม่มีไฟล์ถูกเก็บ);
   upload `access: "private"`, filename `affiliate-kyc/<affiliate_id>/<kind>.<jpg|png|pdf>` (ไม่ใช้ชื่อจาก client); response/DB ไม่มี URL; อัปโหลดใหม่แทนที่ไฟล์เดิม (ลบหลังบันทึก — Workflows)
7. ความครบก่อนถอนผ่าน Xendit (`missing` ว่าง = `ready_for_withdrawal`): รหัสใน `missing` ตามลำดับนี้ `account_type`, `name`, `national_id`, `phone`, `email`, `terms`, `address`, `id_card_document`,
   `bank_account` (`payout_info` ไม่ผ่าน spec 12 กฎ 7), `bank_book_document` (เฉพาะเมื่อ `payout_info.account_type` เป็น `BANK_ACCOUNT`/ไม่มี), `verification` (เฉพาะ KYC-7b — Q-KYC-2) ·
   `account_type = business` (ข้อมูลแก้ DB ตรง) → `account_type`; ที่อยู่ที่ id ไม่อยู่ใน dataset ปัจจุบัน → `address`; terms version ไม่ตรงปัจจุบัน → `terms` (กฎ 16)
8. ประตูการถอน (spec 12): `GET /affiliate/me/withdrawable` `payout_ready = isXenditPayoutReady(payout_info) && missing ว่าง` และ `payee_missing = missing`;
   `POST /affiliate/me/withdrawals` (ตำแหน่งเดียวกับการตรวจ `payout_info` ของ spec 12 กฎ 5) และ approve (spec 12 กฎ 9 — เมื่อ `destination` ยังว่าง) ไม่ครบ → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`;
   approve ที่ `destination` มีแล้ว (อนุมัติซ้ำ) ไม่ตรวจ profile (ใช้ snapshot — กฎ 9); ทาง manual (spec 05) ไม่ตรวจ profile
9. snapshot ผู้รับ: ครั้งแรกที่อนุมัติ `destination.recipient` = กฎ 10 จาก profile ณ ตอนนั้น (ใต้สอง lock) และไม่ถูกเขียนทับ (spec 12 กฎ 8) — แก้ profile หลังอนุมัติไม่เปลี่ยน body ที่ส่งซ้ำ
10. mapping ไป Xendit (`toXenditPayoutRequest` ที่เดียว — spec 12 กฎ 11): `recipient.type` จาก `destination.recipient.type`; `given_name` = `first_name`, `surname` = `last_name`
    (**เลิกแยกจาก `account_name`** — `account_holder_name` = `account_name` ตามเดิม); `address` = `{ street_line_1: address_line, street_line_2: ชื่อตำบล EN, city: ชื่ออำเภอ EN,
    province_state: ชื่อจังหวัด EN, postal_code, country: "TH" }` (EN จาก dataset; Thai/EN ของ `street_line_1`/ชื่อคน ยืนยันใน XP-11); ไม่ส่ง `details` (ADR-051 D4);
    `destination` ไม่มี `recipient` หรือ `address.city`/`street_line_1` ว่าง → throw `invalid_request` ก่อนยิง (ถาวร — spec 12 กฎ 11)
11. ล็อกการแก้: ขณะ affiliate มี payout `xendit` สถานะ `requested` หรือ `processing` → `POST /affiliate/me/payee` และอัปโหลดเอกสาร → 409 `AFFILIATE_PAYEE_LOCKED` (ไม่เขียนใดๆ);
    ตรวจใต้ lock `affiliate-payout:<affiliate_id>` ตัวเดียวกับคำขอถอน (spec 12) → แก้กับขอถอนพร้อมกันได้ผลแบบอนุกรม; แอดมินแก้ `payout_info` ผ่าน drawer เดิมได้ตามปกติ
12. สิทธิ์ตามสถานะ affiliate (ขยาย spec 05 Q6): `pending` และ `active` อ่าน/เขียน `/affiliate/me/payee*` และอ่าน `/affiliate/th-address`; `suspended` อ่านได้ เขียน → 403;
    affiliate เห็นแค่ข้อมูลของตัวเอง (ไม่มี id ใน path)
13. PII: response ของ portal ไม่มี `national_id` เต็ม (เฉพาะ `national_id_last4`), ไม่มี `payout_info`/เลขบัญชีเต็ม (spec 05 กฎ 8 — `bank.account_last4` เท่านั้น), ไม่มี file id/URL;
    admin JSON เลขบัตร mask 4 ตัวท้าย; ไม่มีค่าใดของ profile/เอกสาร (รวม base64, ชื่อไฟล์, file key) ใน log, ops alert, error message — `redactPii` เพิ่ม key `national_id`,
    `contact_email`, `address_line`, `account_number`, `content_base64` (ค่าที่ยังไม่มีในรายการ); evidence ใช้ข้อมูลปลอม (เลขบัตรที่ผ่าน checksum สร้างใน test, รูปสังเคราะห์)
14. stream เอกสารของแอดมิน: `Content-Type` = mime ที่เก็บ, `Content-Disposition: inline; filename="<kind>.<ext>"`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`;
    ไม่มีไฟล์ → 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`; portal ไม่มี route ดาวน์โหลด
15. `/affiliate/th-address`: ชื่อ th/en ตาม dataset (ADR-053) เรียงตาม `name_th` (`localeCompare("th")`); ตำบลคืน `postal_codes` (unique, เรียง)
16. ข้อตกลงโปรแกรม: ค่าคงที่ `AFFILIATE_TERMS_VERSION` ใน backend; `accept_terms_version` ต้องเท่าค่าปัจจุบัน → บันทึก `terms_version` + `terms_accepted_at = now` (ค่าอื่น → 400
    `AFFILIATE_PAYEE_TERMS_REQUIRED`); version เปลี่ยน → `missing` มี `terms` จนยอมรับใหม่ (ลิงก์/เนื้อหาตาม Q-KYC-5)
17. ไฟล์ของ `file-local`: `private_upload_dir` ไม่อยู่ใต้ `static` ของ backend (ตั้งใน `lib/infra-modules.ts`); S3: CDN/bucket policy ไม่เสิร์ฟ prefix `affiliate-kyc/` (ขั้นตอนใน `production.md` — KYC-8)
18. mock `tools/xendit-mock` (ย้ายมาจาก XP-N16 — coordinator 2026-12-20): `POST /v3/payouts` ที่ `recipient.address.city` หรือ `street_line_1` ว่าง/ไม่มี → 400 `API_VALIDATION_ERROR`
    พร้อม `errors: [{ path: "recipient.address.city" | "recipient.address.street_line_1" }]` แบบ validate เดิม (ตรวจพร้อม field บังคับอื่น) — ทำใน PR เดียวกับกฎ 10 (ไม่งั้นทุก flow ใน CI ล้ม)

## Acceptance criteria (Given/When/Then, numbered)
- AC-417 (KYC-1, กฎ 4, 15) unit `modules/affiliate/utils/__tests__/th-address.unit.spec.ts`: dataset มีจังหวัด 77 ตัว; จังหวัด `name_th` "กรุงเทพมหานคร" มีเขต 50 ตัว; เขต "พระนคร" มีแขวง
  "พระบรมมหาราชวัง" ที่ `postal_codes` มี "10200"; ทุกตำบลมีรหัสไปรษณีย์ 5 หลักอย่างน้อย 1; `isThaiAddressChainValid` ถูก/ผิด (ตำบลข้ามอำเภอ, รหัสไม่ตรง) ตามคาด; static: `data/NOTICE`
  มีคำว่า "MIT" และ SHA 40 ตัวเดียวกับใน `tools/th-address/build.mjs`; integration http `affiliate-th-address.spec.ts`: ไม่มี token → 401; affiliate `pending` → 200 provinces 77
  มี header `cache-control` ที่มี `private`; `?province_id=<กทม>` → 50; `?district_id=<พระนคร>` → มี "พระบรมมหาราชวัง"; id ไม่รู้จัก/ส่งสองพารามิเตอร์ → 400
- AC-418 (KYC-2, กฎ 1–3, 7, 13) unit `utils/__tests__/payee-profile.unit.spec.ts`: phone `"081-234-5678"`/`"812345678"`/`"+66812345678"` → `"+66812345678"`, `"02 123 4567"` → `"+6621234567"`,
  `"12345"`/`"+6608…"` → error; ชื่อ 51 code point/มีตัวเลข → error, 50 ผ่าน; เลขบัตร checksum ผิด → error; `account_type: "business"` → error code `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`;
  `getPayeeMissing` ของ profile ว่าง = ลำดับเต็มตามกฎ 7, ของ profile ครบ + `payout_info` ธนาคารพร้อม + เอกสาร 2 ใบ = `[]`, `payout_info` PromptPay พร้อม + ไม่มีสมุดบัญชี = `[]`,
  terms version เก่า → `["terms"]`; unit `redact-pii`: บรรทัดที่มี key ทั้ง 5 ของกฎ 13 ถูก redact; integration modules: `query.graph` entity `affiliate_payee_profile` คืนแถว, แถวที่สองของ
  `affiliate_id` เดิม → error unique
- AC-419 (KYC-3, กฎ 2–5, 11–13, 16) integration http `affiliate-payee.spec.ts`: affiliate `pending` POST ครั้งแรกครบช่องบังคับ + `accept_terms_version` ปัจจุบัน → 200, GET มี `national_id_last4`
  และ `JSON.stringify(body)` ไม่มีเลขบัตรเต็ม; POST ครั้งแรกขาด `phone` → 400 `AFFILIATE_PAYEE_INVALID` ไม่มีแถว; ไม่ส่ง terms → 400 `AFFILIATE_PAYEE_TERMS_REQUIRED`; `address` ที่ตำบลไม่อยู่ใต้อำเภอ
  → 400 `AFFILIATE_PAYEE_ADDRESS_INVALID` ค่าเดิมไม่เปลี่ยน; `bank` ธนาคาร `TH_KKB` → `GET /admin/affiliate/affiliates/:id` `payout_info` = 5 key ตามกฎ 5 (`bank_name` "กสิกรไทย") ไม่มี key เดิมของ PromptPay;
  response portal ไม่มี `account_number` เต็ม; `suspended` POST → 403, GET → 200; มี payout xendit `requested` → POST 409 `AFFILIATE_PAYEE_LOCKED` และค่าไม่เปลี่ยน; affiliate สองคนไม่เห็นข้อมูลกัน;
  POST สองครั้งพร้อมกัน → มีแถวเดียว ค่าเท่ากับ request หนึ่งในสอง; unit: compensation ของ `upsertPayeeProfileStep` คืนค่าเดิมทุก field เมื่อ `setPayoutInfoStep` throw
- AC-420 (KYC-4, กฎ 6, 13, 14, 17) integration http `affiliate-payee-document.spec.ts`: PNG สังเคราะห์ 1 KB → 200 `{ document: { kind: "id_card", mime: "image/png", uploaded_at } }` และ body ไม่มี
  `url`/`file`/`key`; `GET /admin/affiliate/affiliates/:id/payee/documents/id_card` (admin) → 200 bytes เท่าที่อัป, header `cache-control` = `no-store`, `x-content-type-options` = `nosniff`;
  ไม่มี token admin → 401; PDF (`%PDF-`) → 200 mime `application/pdf`; GIF, ข้อความที่ตั้งชื่อ `.png`, ขนาด 10,485,761 ไบต์ → 400 `AFFILIATE_PAYEE_DOCUMENT_INVALID` และไม่มีไฟล์ใหม่ใน
  `private_upload_dir`; อัปใหม่ → ไฟล์เดิมหายจาก `private_upload_dir` และ route admin ได้ไฟล์ใหม่; portal `GET /affiliate/me/payee/documents/id_card` → 404; spy logger ทั้งชุดไม่มี base64/`affiliate-kyc/`;
  unit `medusa-config.infra.unit.spec.ts`: ไม่ตั้ง `S3_BUCKET` → File Module ใช้ `file-local` ที่ `private_upload_dir` resolve แล้วไม่อยู่ใต้ `<cwd>/static`; ตั้ง → `file-s3` เดิม (AC เดิมผ่าน)
- AC-421 (KYC-5, กฎ 8–10, 18) unit `modules/xendit-payout/__tests__/client.unit.spec.ts` (เพิ่ม): destination มี recipient (`first_name` "สมชาย", `last_name` "ใจดี", `account_name` "นาย สมชาย ใจดี") →
  body `given_name` "สมชาย", `surname` "ใจดี", `address` 6 field ตามกฎ 10 (`city` = ชื่อ EN ของอำเภอจาก dataset), `account_holder_name` "นาย สมชาย ใจดี"; ไม่มี `recipient` / `city` ว่าง → throw ก่อนยิง
  (`fetch` ไม่ถูกเรียก); unit mock (`xendit-mock.unit.spec.ts`): ไม่มี `recipient.address.city` → 400 `API_VALIDATION_ERROR` `errors[].path` มี `recipient.address.city`, ครบ → 2xx (contract AC-375 ผ่านเมื่อ
  fixture มีที่อยู่); integration `affiliate-withdrawal-request.spec.ts`: profile ขาดที่อยู่ → withdrawable `payout_ready=false`, `payee_missing` มี `"address"`, POST → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`;
  ครบ → 200; `affiliate-withdrawal-approve.spec.ts`: approve → `destination.recipient` ตามกฎ 9 (admin GET mask แล้วยังไม่มีเลขบัญชีเต็ม), body ที่ mock ได้มี `address.city` ไม่ว่าง; แก้ profile หลังอนุมัติ
  แล้ว job ส่งซ้ำ → body ที่ mock บันทึกเท่ากับครั้งแรกทุกตัวอักษร; test เดิมของ spec 12 (AC-376–414) ผ่านด้วย helper ที่สร้าง profile ครบ
- AC-422 (KYC-6a, กฎ 2–5, 15) Vitest `modules/affiliate/components/payee-form/*.test.tsx`: schema `zod/mini` ปฏิเสธ/ยอมรับเหมือน AC-418 (เบอร์, ชื่อ, เลขบัตร); เปลี่ยนจังหวัดแล้วค่าอำเภอ/ตำบล/รหัสถูกล้าง;
  ตำบลที่มีรหัสเดียวเลือกรหัสให้; e2e `kyc-6a-payee-form.spec.ts` (1280×800 และ 375×812): affiliate ใหม่กรอกช่องบังคับ + ติ๊ก `affiliate-payee-terms` → `affiliate-payee-saved` visible, reload แล้วค่าคงอยู่
  (`affiliate-payee-national-id` แสดง mask); เลือก cascade กทม → พระนคร → พระบรมมหาราชวัง → `affiliate-payee-postal-code` = 10200; ส่งเบอร์ผิด → error ใต้ช่อง (อักษรไทย) ไม่มี request;
  ข้อความ `affiliate-payee-form` มีอักษรไทย; 375 `scrollWidth ≤ 375`; ปุ่มส่ง disabled ระหว่างส่ง (คลิกสองครั้งได้ POST เดียว)
- AC-423 (KYC-6b, กฎ 6, 7, 8, 11) e2e `kyc-6b-payee-documents.spec.ts`: อัป PNG สังเคราะห์ใน `affiliate-payee-id-card-file` → `affiliate-payee-id-card-status` มีวันที่ ไม่มีรูป/ลิงก์ในหน้า; ไฟล์ GIF → error
  ภาษาไทยใต้ช่อง; ไฟล์ > 10 MB → error ฝั่ง client ไม่มี request; profile ไม่ครบ → การ์ดถอนแสดง notice + `affiliate-withdraw-payee-link` ไปหน้า payee และ `affiliate-payee-missing` มีรายการไทยที่ขาด;
  ครบทุกอย่าง → `affiliate-withdraw-button` แสดง (mock Xendit); มีคำขอ `requested` → กดบันทึก → ข้อความ locked ภาษาไทย; สมัคร affiliate ใหม่ (emailpass) → URL ลงท้าย `/affiliate/payee`
  (ถ้า Q-KYC-1 = ก); AC-387/388/397 ของ spec 12 ผ่าน
- AC-424 (KYC-7a, กฎ 13, 14) e2e admin `kyc-7a-admin-payee.spec.ts` (`lng=en`): menuitem "Payee profile" ใน `affiliate-row-actions` (role + ชื่อ — ADR-018) → `affiliate-payee-drawer` แสดงชื่อ/ที่อยู่/เบอร์,
  เลขบัตรเฉพาะ 4 ตัวท้าย; `affiliate-payee-document-id-card` ชี้ route stream และ `request.get` ด้วย cookie admin ได้ 200; ไม่มีเอกสาร → ข้อความ i18n "Not uploaded"; unit i18n parity en/th
- AC-425 (KYC-7b — เฉพาะ Q-KYC-2 = ก/ค) integration + e2e: profile ครบ `pending_review` → `missing` มี `verification`, ถอนไม่ได้; admin verify → ถอนได้; แก้ชื่อ/เลขบัตร/บัญชี/เอกสารหลัง verified →
  กลับ `pending_review`; reject ต้องมีเหตุผล 1–500 → portal แสดงเหตุผลภาษาเดิมที่แอดมินพิมพ์; verify พร้อมกันสองครั้ง → ผลเดียว (ถ้อยคำละเอียดเขียนเมื่อ owner ตอบ)
- AC-426 (KYC-8, กฎ 17) static `src/__tests__/xendit-ops-docs.unit.spec.ts` (เพิ่ม): `production.md` หัวข้อ "ไฟล์ (S3) และ CDN" มี `affiliate-kyc/` + ข้อห้าม CDN เสิร์ฟ prefix นี้, Go-live checklist
  มีข้อตรวจ prefix นี้ผ่าน CDN ได้ 403/404, หัวข้อ Xendit มีข้อสังเกต webhook URL ต้องเป็นโดเมนจริง (quick tunnel `trycloudflare`/ngrok ถูกปฏิเสธ — ใช้ named tunnel)

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: เขียน profile/เอกสารใต้ lock `affiliate-payout:<affiliate_id>` (timeout 5 วิ, ttl 30 วิ — เท่า request workflow ของ spec 12) → ไม่ชนกับคำขอถอน; อัปโหลดใหญ่ทำก่อน acquire lock ไม่ได้
  เพราะต้องตรวจกฎ 11 ก่อน → ttl 30 วิ ครอบอัปโหลด 10 MB ไป S3 (วัดใน KYC-4; ช้ากว่า 20 วิ → เพิ่ม ttl ใน PR นั้น)
- idempotency: POST payee ส่งซ้ำได้ผลเดิม; อัปโหลดซ้ำ = แทนที่ (ไฟล์เดิมถูกลบ); ถอน — body ของ Xendit คงที่ด้วย snapshot (กฎ 9)
- scale: dataset ~ 7.4k ตำบลโหลดครั้งเดียวต่อ process (import JSON); route ตอบทีละระดับ
- observability: log `affiliate_payee_*` มีแค่ affiliate id/kind/ผล; ไม่มีค่าของผู้ใช้ (กฎ 13)
- PDPA: ข้อมูลใช้เพื่อจ่ายค่าคอม + ตรวจตัวตน; ระยะเก็บ/ลบรอ Q-KYC-6

## Test plan: unit / integration / e2e, mapped to AC numbers
| ระดับ | AC |
|---|---|
| unit (backend jest) | AC-417 (dataset, static NOTICE), AC-418 (validator, missing, redact), AC-419 (compensation), AC-420 (config file-local), AC-421 (request mapping, mock) |
| integration http (ทีละไฟล์) / modules | AC-417, AC-418 (`query.graph`), AC-419, AC-420, AC-421, AC-425 |
| Vitest storefront | AC-422 |
| e2e portal + qa | AC-422, AC-423 |
| e2e admin + qa | AC-424, AC-425 |
| static docs | AC-426 |
| manual (XP-11 รอบใหม่ — owner + session หลัก) | โอนจริงด้วยที่อยู่/ชื่อจาก profile: ธนาคาร + PromptPay; ชื่อ/ที่อยู่อักษรไทยใน `given_name`/`street_line_1` ผ่านไหม |

## Tasks (each = one PR เข้า `feature/xendit-payout`, ≤ ~400 LOC ไม่นับไฟล์ข้อมูล generated, ordered, with dependencies)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| KYC-1 | dataset ที่อยู่ไทย: script + JSON vendored + NOTICE + util lookup/ตรวจ chain + route `GET /affiliate/th-address` (สิทธิ์ตามกฎ 12) | `tools/th-address/build.mjs`, `apps/backend/src/modules/affiliate/data/{th-address.json,NOTICE}`, `utils/th-address.ts` + unit, `src/api/affiliate/th-address/route.ts`, `src/api/affiliate/middlewares.ts`, integration | ~150 + ~120 test (+ JSON) | AC-417 | ADR-053 accepted, PR spec นี้ | — |
| KYC-2 | model `AffiliatePayeeProfile` + migration + key ใน `MedusaService` + validator/normalize (กฎ 1–4) + `getPayeeMissing` (กฎ 7) + key ของ `redactPii` | `models/payee-profile.ts`, `migrations/` + snapshot, `service.ts`, `utils/payee-profile.ts` + unit, `src/lib/redact-pii.ts` + unit, integration modules | ~180 + ~200 test | AC-418 | ADR-051 accepted, KYC-1 (ตรวจที่อยู่), Q-KYC-7 (ชนิดคอลัมน์ `national_id`) | — |
| KYC-3 | portal API `GET/POST /affiliate/me/payee` + workflow upsert (lock, กฎ 11) + ส่วนบัญชี → `payout_info` + error codes + แก้ spec 05 Q5/Q6 และ Out of scope ของ spec 12 | `src/workflows/affiliate/payee-profile.ts`, `src/api/affiliate/me/payee/route.ts`, `src/api/affiliate/{middlewares,validators}.ts`, `modules/affiliate/errors.ts`, integration, `docs/spec/05-affiliate.md`, `docs/spec/12-…md` | ~200 + ~200 test | AC-419 | KYC-2, **Q-KYC-1**, **Q-KYC-3** | — |
| KYC-4 | เอกสาร: config `file-local` private + route อัปโหลด (base64, ตรวจ magic/ขนาด, private, แทนที่+ลบเดิม) + route stream ของแอดมิน | `src/lib/infra-modules.ts` + `medusa-config.infra.unit.spec.ts`, `.gitignore`, `src/workflows/affiliate/payee-document.ts`, `src/api/affiliate/me/payee/documents/[kind]/route.ts`, `src/api/admin/affiliate/affiliates/[id]/payee/documents/[kind]/route.ts`, middlewares (sizeLimit), integration | ~200 + ~180 test | AC-420 | KYC-3 (ไฟล์ workflow/middlewares ร่วม), ADR-052 accepted | — |
| KYC-5 | **(เงิน — โอนได้จริง)** snapshot `recipient` ตอนอนุมัติ + mapping ชื่อ/ที่อยู่ใน `toXenditPayoutRequest` + ประตูความครบใน withdrawable/POST/approve + mock บังคับ address (กฎ 18) + helper สร้าง profile ใน test เดิมทุกไฟล์ | `modules/xendit-payout/request.ts` + `client.unit.spec.ts`, `workflows/affiliate/{affiliate-withdrawal,approve-affiliate-withdrawal}.ts` + unit, `api/affiliate/me/withdrawable/route.ts`, `tools/xendit-mock/server.mjs` + `xendit-mock.unit.spec.ts`, `integration-tests/helpers/` (profile), integration `affiliate-withdrawal-*.spec.ts`, `xendit-payout-*.spec.ts` | ~120 + ~250 test | AC-421 | KYC-2, KYC-3, **XP-N16** (`request.ts`/mock ร่วม — ตัวหลัง sync) | — |
| KYC-6a | portal หน้า `/affiliate/payee`: ฟอร์มข้อมูล + cascade ที่อยู่ + บัญชี + terms + server action + nav/profile link | `apps/storefront/src/app/[countryCode]/(main)/affiliate/payee/page.tsx`, `src/modules/affiliate/components/payee-form/**` (ใหม่) + Vitest, `src/lib/data/affiliate-portal.ts`, `src/lib/forms/affiliate-payee.ts`, `portal-nav`, profile page, e2e | ~350 + ~150 test (เกิน → แยกบัญชีธนาคาร/terms ไป 6b) | AC-422 | KYC-3, KYC-1, **Q-KYC-1**, **Q-KYC-5** (ลิงก์ข้อตกลง — ใส่ placeholder ได้ถ้ายังไม่ตอบ) | ✓ |
| KYC-6b | portal อัปโหลดเอกสาร + `next.config` body limit + redirect หลังสมัคร + notice/ลิงก์ในการ์ดถอน + `affiliate-payee-missing` | `payee-form/documents.tsx`, `next.config.*`, `lib/data/affiliate-portal.ts`, `auth-forms`/`line-register-form` (redirect), `withdraw-card/{index.tsx,messages.ts}` + test, e2e | ~200 + ~150 test | AC-423 | KYC-6a, KYC-4, KYC-5 | ✓ |
| KYC-7a | admin drawer "Payee profile" (อ่าน) + route `GET /admin/affiliate/affiliates/:id/payee` + ปุ่มเปิดเอกสาร + i18n | `src/api/admin/affiliate/affiliates/[id]/payee/route.ts`, `src/admin/components/affiliate/payee-drawer.tsx` (ใหม่), `affiliates-table` (menuitem), `src/admin/lib/affiliate.ts`, i18n `ecom-affiliate` en/th, integration, e2e | ~220 + ~120 test | AC-424 | KYC-4 (route stream) — ∥ KYC-5/6 | ✓ |
| KYC-7b | การตรวจเอกสารของแอดมิน (สถานะ + verify/reject + reset เมื่อแก้ + `missing: verification`) | model/migration, workflows, admin routes, drawer, portal ข้อความ, integration, e2e | ~250 + ~200 test | AC-425 | KYC-7a, KYC-5, **Q-KYC-2 = ก/ค** (ข = ไม่ทำ) | ✓ |
| KYC-8 | เอกสาร ops: `production.md` — prefix `affiliate-kyc/` ห้ามผ่าน CDN + go-live ข้อใหม่ + webhook Xendit ต้องใช้โดเมนจริง (named tunnel) + static | `docs/ops/production.md`, `src/__tests__/xendit-ops-docs.unit.spec.ts` | ~40 + ~40 test | AC-426 | KYC-4 (∥ KYC-5..7) | — |
| KYC-9 | (backlog) ลบเอกสาร/ข้อมูลตามระยะเก็บ — ยังไม่มี AC | job + runbook | — | — | **Q-KYC-6** | — |

ลำดับ: KYC-1 → KYC-2 → KYC-3 → KYC-4 → (KYC-5 ∥ KYC-6a ∥ KYC-7a ∥ KYC-8) → KYC-6b (หลัง 4, 5, 6a) → KYC-7b (ถ้า Q-KYC-2) → XP-11 รอบใหม่ ·
ไฟล์ร่วม: `src/api/affiliate/middlewares.ts` (KYC-1/3/4 — ทำตามลำดับ), `modules/affiliate/errors.ts` (KYC-3/5), `lib/data/affiliate-portal.ts` (KYC-6a/6b), `withdraw-card` (KYC-6b ↔ spec 12),
`request.ts` + mock (KYC-5 ↔ XP-N16 — ตัวหลัง sync แล้วรัน `client.unit.spec.ts` + `xendit-mock.unit.spec.ts`) · migration ของ module `affiliate` (KYC-2, KYC-7b — ต่อกันตามลำดับ ห้ามขนาน)
· **ประตูก่อน merge `feature/xendit-payout` → develop (เสนอ — spec 12 กฎ 40, Q-KYC-0)**: KYC-1..KYC-6b, KYC-7a, KYC-8 (+ KYC-7b ถ้า Q-KYC-2 = ก/ค) แล้ว XP-11 ผ่านด้วยที่อยู่จาก profile

## Open questions (เรียงตามที่ block งาน)
1. **Q-KYC-1 ใครกรอก + ลำดับการสมัคร** (block KYC-3, KYC-6a/6b): (ก) affiliate กรอกเองใน portal: สมัครบัญชีแบบเดิม (อีเมล/รหัส หรือ LINE + ชื่อ + รหัสแนะนำ) → พาไปหน้า "สมัครสมาชิกโปรแกรม"
   (ฟอร์มต้นแบบ) ทันที; บันทึกช่อง * ได้ก่อน ส่วนอื่นเพิ่มภายหลัง; แอดมินยังแก้ `payout_info` ใน drawer ได้ (ข) รวมเป็นฟอร์มเดียวกับการสมัครบัญชี (อัปโหลดก่อนมีบัญชีไม่ได้ — ต้องแยกเอกสารไว้ทีหลังอยู่ดี
   และกระทบ flow LINE) (ค) แอดมินกรอกทั้งหมดตามเดิม (affiliate ส่งเอกสารทางอื่น) — **แนะนำ (ก)**: ตรงกับต้นแบบ ไม่รื้อ auth และเลิกพึ่งแอดมินกรอก (ขัด spec 05 Q5 เดิม → แก้ใน KYC-3)
2. **Q-KYC-2 แอดมินตรวจเอกสารก่อนถอนไหม** (block KYC-7b, ถ้อยคำกฎ 7): (ก) ต้อง "verified" ก่อนถอน Xendit และกลับเป็นรอตรวจทุกครั้งที่แก้ชื่อ/เลขบัตร/บัญชี/เอกสาร (ข) ไม่ตรวจ — ข้อมูลครบ = ถอนได้
   (แอดมินยังกด Approve ทุกรายการอยู่แล้ว — spec 12) (ค) ตรวจครั้งแรกครั้งเดียว — **แนะนำ (ก)**: affiliate แก้บัญชีเองได้แล้ว ถ้าบัญชีถูกยึด ผู้โจมตีเปลี่ยนบัญชีรับเงินได้; การตรวจซ้ำเมื่อเปลี่ยนคือด่านเดียว
3. **Q-KYC-0 ประตู merge** (block การ merge เข้า develop): เพิ่ม KYC-1..6b, 7a, 8 (+7b) เข้า spec 12 กฎ 21 (ร่างเป็นกฎ 40) ไหม — **แนะนำ ใช่**: Xendit บังคับที่อยู่ ไม่มี KYC = โอนไม่ได้ ·
   ทางเลือก: ประตูเฉพาะ KYC-1..5 + 7a (แอดมินกรอกแทนชั่วคราวผ่าน API) แล้วทำ portal ทีหลัง — ไม่แนะนำ (ไม่มี UI กรอกที่อยู่)
4. **Q-KYC-3 PromptPay** (block KYC-3 ส่วน `bank`, KYC-6a): (ก) portal กรอกได้เฉพาะบัญชีธนาคารตามต้นแบบ; แอดมินตั้ง PromptPay แทนได้ใน drawer เดิม (ใครบันทึกทีหลังชนะ) (ข) ตัด PromptPay ออกจาก Xendit
   (ลบตัวเลือกใน drawer) (ค) เพิ่ม PromptPay ในฟอร์ม portal — **แนะนำ (ก)**: ตามต้นแบบ, โค้ด PromptPay มีแล้วและ XP-N16 กำลังแก้ routing; สมุดบัญชีไม่บังคับเมื่อเป็น PromptPay (กฎ 7)
5. **Q-KYC-4 affiliate เดิมที่ยังไม่มีข้อมูล + การอนุมัติ affiliate ใหม่** (ไม่ block โค้ด — กำหนดถ้อยคำ UI/AC): (ก) ใช้ portal/ทาง manual ต่อได้ ถอน Xendit ไม่ได้จนกรอกครบ (notice ในการ์ดถอน);
   แอดมินอนุมัติ `pending → active` ได้แม้ยังไม่กรอก (ข) แอดมินอนุมัติได้เฉพาะเมื่อกรอกช่อง * แล้ว (ค) บังคับกรอกก่อนเข้าหน้าอื่นของ portal — **แนะนำ (ก)** แล้วค่อยเข้ม (ข) ถ้าพบผู้สมัครทิ้งข้อมูล
6. **Q-KYC-5 ข้อตกลงโปรแกรม Affiliate** (block ลิงก์ใน KYC-6a — placeholder ได้): ยังไม่มีหน้าในร้าน (ตรวจ `apps/storefront/src` 2026-12-20) → (ก) owner ส่งเนื้อหา → หน้า `/[cc]/affiliate/terms`
   ข้อความไทยในโค้ด + `AFFILIATE_TERMS_VERSION` (ข) ลิงก์ไปเอกสารภายนอก (Google Docs ฯลฯ) — **แนะนำ (ก)** (ผูก version กับสิ่งที่ยอมรับได้ตรวจย้อนหลัง); เปลี่ยนข้อตกลงแล้วให้ยอมรับใหม่ไหม (กฎ 16 ร่างไว้ว่าใช่)
7. **Q-KYC-6 ระยะเวลาเก็บเอกสาร/ข้อมูล (PDPA)** (block KYC-9 เท่านั้น): (ก) เก็บตลอดที่เป็น affiliate + 5 ปีหลังจ่ายครั้งสุดท้าย (หลักฐานการจ่ายเงิน/ภาษี) แล้วลบเอกสารภาพ (ข) ลบเอกสารภาพหลังแอดมินตรวจผ่าน
   เก็บเฉพาะข้อมูลตัวอักษร (ค) ระยะอื่นตามที่ปรึกษากฎหมาย — **แนะนำ**: ถามที่ปรึกษา/นักบัญชีก่อน; ระหว่างนี้ (ก) + ลบเมื่อ affiliate ขอลบบัญชีและไม่มียอดค้าง
8. **Q-KYC-7 เข้ารหัสเลขบัตรประชาชนใน DB** (block ชนิดคอลัมน์ใน KYC-2): (ก) ไม่เข้ารหัสระดับแอป (เหมือน `payout_info` เดิม) (ข) เข้ารหัส AES-GCM ด้วยกุญแจย่อย — **แนะนำ (ก)** ใน v1 (เหตุผล ADR-052 D3)
9. **Q-KYC-8 เลขบัตรซ้ำกันข้าม affiliate** (ไม่ block): (ก) ไม่ตรวจ (ข) ปฏิเสธเลขบัตรที่ affiliate อื่นใช้แล้ว (กันคนเดียวหลายบัญชี) — **แนะนำ (ก)** ใน v1 (แอดมินเห็นตอนตรวจ — Q-KYC-2); (ข) ขัดกับ (ข) ของ Q-KYC-7
