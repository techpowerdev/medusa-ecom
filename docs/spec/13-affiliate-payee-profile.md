# 13 ข้อมูลผู้รับเงิน/KYC ของ affiliate (ฟอร์มสมัคร + ที่อยู่ + เอกสาร + การตรวจของแอดมิน) — เงื่อนไขของการโอนผ่าน Xendit
Status: draft (planner 2026-12-20; แก้ตามคำตอบ owner Q-KYC-0..5, 7, 8 + review #898 วันเดียวกัน) · ADR-051, ADR-052, ADR-053 = proposed · branch `feature/xendit-payout`
(ต่อจาก spec 12 — ไม่ merge เข้า develop จนกว่า owner สั่ง) · AC ของ spec นี้ AC-417–AC-426, AC-428–AC-430 (AC-427 อยู่ spec 12 — XP-N17/N18; AC-416 = XP-N16) ·
กฎของ spec 12 ที่แตะ: กฎ 21 (ประตู), 40 (KYC), 41 (ตัด PromptPay — XP-N17)

Goal (owner's words, 2026-12-20): "ที่อยู่ = ก: เก็บที่อยู่จริงของ affiliate และให้เก็บข้อมูลครบตามฟอร์มต้นแบบ" — ฟอร์ม "สมัครสมาชิกโปรแกรม KhumKha Affiliate":
ประเภทบัญชี (บุคคลธรรมดา / นิติบุคคล — **ทำเฉพาะบุคคลธรรมดา** แต่เพิ่มนิติบุคคลภายหลังได้โดยไม่รื้อ), ข้อมูลส่วนตัว (ชื่อ-นามสกุลตามบัตรประชาชน*, เลขบัตรประชาชน),
ที่อยู่ตามบัตรประชาชน (ที่อยู่, จังหวัด → เขต/อำเภอ → แขวง/ตำบล → รหัสไปรษณีย์), เอกสารยืนยันตัวตน (รูปบัตรประชาชน JPG/PNG/PDF ≤ 10 MB), ข้อมูลติดต่อ (เบอร์โทร* +66, อีเมลติดต่อ*),
บัญชีธนาคาร (ชื่อบัญชี, ธนาคาร, เลขที่บัญชี, รูปสมุดบัญชี), checkbox ยอมรับข้อตกลงโปรแกรม — ช่อง * บังคับตอนสมัคร; ที่อยู่/บัญชี/เอกสาร "เพิ่มภายหลังได้" แต่ต้องครบก่อนถอนผ่าน Xendit

ที่มา (XP-11 กับ Xendit test mode จริง 2026-12-20): `recipient.address` บังคับ `city` + `street_line_1` (ที่เราส่ง `{ country: "TH" }` ได้ 400 `API_VALIDATION_ERROR` ทุกครั้ง)
→ ไม่มีที่อยู่จริง = โอนไม่ได้เลย; ข้อเท็จจริงอื่นอยู่ spec 12 หัวข้อ "ผลค้นคว้า Xendit"

## คำตัดสิน owner (2026-12-20)
1. **Q-KYC-0 = ใช่** — งาน KYC ทั้งชุด (KYC-1..KYC-8 ยกเว้น KYC-9) + XP-N16 + XP-N17 + XP-N18 เป็นประตูก่อน merge `feature/xendit-payout` → develop (spec 12 กฎ 21)
2. **Q-KYC-1 = ข: รวมในฟอร์มสมัครเดียว** — การสมัคร affiliate (เดิมมีแค่ชื่อ/รหัสแนะนำ/อีเมล/รหัสผ่าน) เปลี่ยนเป็นฟอร์มต้นแบบทั้งหน้า: ช่อง * บังคับตอนสมัคร; ที่อยู่/บัญชี/เอกสาร
   กรอกตอนสมัครหรือเพิ่ม/แก้ภายหลังในหน้าโปรไฟล์ของ portal → spec 05 Q5 และ Out of scope ของ spec 12 แก้แล้วใน PR spec นี้
3. **Q-KYC-2 = ก** — ถอนผ่าน Xendit ได้เมื่อแอดมินตรวจแล้ว (`verified`) และกลับเป็นรอตรวจทุกครั้งที่ affiliate แก้ข้อมูล/บัญชี/เอกสาร (KYC-7b1/7b2 เป็นงานบังคับ)
4. **Q-KYC-3 = ข: ตัด PromptPay ออกจากปลายทางการถอน** — รับเงินผ่านบัญชีธนาคารอย่างเดียว (spec 12 กฎ 41, task XP-N17/N18); PromptPay ของ checkout ลูกค้า (Stripe) คงอยู่
5. **Q-KYC-4 = ค: บังคับกรอกก่อนใช้หน้าอื่น** — ข้อเสนอที่ใช้ในกฎ 19: บังคับ**ช่อง * ** ก่อนเข้าหน้าอื่นของ portal; ส่วน "เพิ่มภายหลัง" ยังเพิ่มภายหลังได้แต่ถอนไม่ได้จนครบ + verified (Q-KYC-9 ยืนยันการตีความ)
6. **Q-KYC-5 = ก** — หน้า `/[cc]/affiliate/terms` ที่มี version (เนื้อหา placeholder จน owner ส่ง) + บันทึก version ที่ยอมรับ (กฎ 16)
7. **Q-KYC-7 = ก** — ไม่เข้ารหัสเลขบัตรประชาชนระดับแอป (ADR-052 D3) · **Q-KYC-8 = ก** — ไม่กันเลขบัตรซ้ำข้าม affiliate
8. (คำถามของ reviewer #898) **ไม่ส่งอีเมลแจ้งเมื่อ affiliate แก้บัญชีใน v1** — แอดมินเห็นว่าเพิ่งแก้ (`pending_review` + เวลา) และต้อง verify ใหม่
9. **ชื่อ-นามสกุลแยกช่อง** ทั้ง model (`first_name`/`last_name`) และ UI: สองช่อง "ชื่อ*" และ "นามสกุล*" (ตามบัตรประชาชน) — ต่างจากต้นแบบที่มีช่องเดียว โดย owner อนุมัติ;
   "ชื่อบัญชี" ของบัญชีธนาคารยังเป็นช่องแยกตามต้นแบบ

Out of scope: นิติบุคคล (เฉพาะโครงที่ขยายได้ — ADR-051 D3), PromptPay (ตัดแล้ว — คำตัดสินข้อ 4), ตรวจเลขบัตรกับกรมการปกครอง/บริการ KYC ภายนอก, OCR, กันเลขบัตรซ้ำ,
ส่ง `details.*` ให้ Xendit (ADR-051 D4), อีเมลแจ้งเมื่อแก้บัญชี/ผลตรวจ, งานลบเอกสารอัตโนมัติ (รอ Q-KYC-6 → KYC-9), affiliate ดาวน์โหลดเอกสารของตัวเอง (ADR-052 D4),
อัปโหลดเอกสารแบบไม่มี JavaScript (กฎ 6), PromptPay ของ checkout ลูกค้า (Stripe — spec 06; ไม่เกี่ยวกับปลายทางถอนและไม่ถูกตัด)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตัวตน/login ของ affiliate | Auth module actor `affiliate` + `/auth/affiliate/emailpass`, provider `line` (spec 05, 11) | use as-is — body ของ `POST /affiliate/register` ขยาย (กฎ 18) |
| ผูก identity กับ actor | `setAuthAppMetadataKeyStep` ของเรา (ADR-048) | use as-is — ยังเป็น step สุดท้ายของ workflow สมัคร |
| เก็บไฟล์เอกสาร | File Module + `uploadFilesWorkflow`/`deleteFilesWorkflow` (core-flows), `getDownloadStream`, `access: "private"`; `file-local` (dev/CI) / `file-s3` (prod) | **extend** — `private_upload_dir` นอก `static`, ชื่อไฟล์ไม่มี `/`, ตรวจขนาด/ชนิดเอง, stream ผ่าน route ของเรา (ADR-052) |
| route upload | `/admin/uploads` ของ Medusa (แอดมิน, public) | ใช้ไม่ได้ (actor ต่าง + public) → custom route ของ portal |
| ข้อมูลจังหวัด/อำเภอ/ตำบลไทย | ไม่มี; ไม่มี plugin | **custom** — JSON vendored (ADR-053) |
| model/service | `MedusaService`, DML, migration ของ module | extend module `affiliate` — model `AffiliatePayeeProfile` (ADR-051 D1) |
| lock | Locking module `acquireLockStep`/`releaseLockStep` | use as-is — key `affiliate-payout:<affiliate_id>` (กฎ 11, 20) |
| body ใหญ่ของ route | `bodyParser.sizeLimit` ใน `defineMiddlewares` | use as-is เฉพาะ route อัปโหลด (ADR-052 D2) |
| ปลายทางโอน/การ mask | `payout_info` + `isXenditPayoutReady` + `maskPayoutDestination` (spec 12) | use as-is — ส่วนบัญชีธนาคารเขียน `payout_info` (ADR-051 D2) |
| redact log | `redactPii` ของเรา (spec 07) | extend — key ใหม่ (กฎ 13) |
| admin UI | `@medusajs/dashboard/components`: `SectionRow`, `ActionMenu`; `@medusajs/ui`: `Drawer`, `Container`, `Heading`, `StatusBadge`, `Button`, `usePrompt`, `Prompt`, `toast`; i18n `ecom-affiliate` | use as-is (ADR-018/031) — ไม่สร้าง component ใน `components/common/` |
| portal UI | shadcn ที่มีแล้ว: `Field`, `Input`, `InputGroup`, `RadioGroup`, `Select` (ADR-033), `Checkbox`, `Card`, `Alert`, `Button`, `Separator`; react-hook-form + `zod/mini` (ADR-043) | use as-is — ไฟล์ใช้ `<Input type="file">` (shadcn ไม่มี file input); ไม่ต้อง `shadcn add` |

## Data model (only new/changed)
`affiliate_payee_profile` (model ใหม่ `AffiliatePayeeProfile` ใน module `affiliate`, migration ใหม่; `MedusaService({ …, AffiliatePayeeProfile })` + test `query.graph` entity `affiliate_payee_profile`):
```
id: model.id({ prefix: "affpayee" }).primaryKey()
affiliate_id: text unique                     // 1:1 กับ affiliate
account_type: enum ["individual", "business"] default "individual"   // v1 รับเฉพาะ individual (กฎ 1; ADR-051 D3)
first_name: text, last_name: text             // ตามบัตรประชาชน (กฎ 2) — บังคับตั้งแต่สมัคร
national_id?: text                            // 13 หลัก plaintext (Q-KYC-7 = ก)
phone: text                                   // E.164 "+66…" (กฎ 2)
contact_email: text                           // ค่าเริ่มต้นในฟอร์ม = อีเมลบัญชี (Q-KYC-10)
address_line?: text, province_id?: text, district_id?: text, subdistrict_id?: text, postal_code?: text   // id ของ dataset ADR-053 (กฎ 4)
id_card_file_id?: text, id_card_mime?: text, id_card_uploaded_at?: dateTime        // key ของ File Module (กฎ 6) — ไม่มี URL
bank_book_file_id?: text, bank_book_mime?: text, bank_book_uploaded_at?: dateTime
terms_version: text, terms_accepted_at: dateTime                                     // กฎ 16
verification_status: enum ["pending_review", "verified", "rejected"] default "pending_review"   // กฎ 20 (Q-KYC-2 = ก)
verified_at?: dateTime, verified_by?: text, rejection_reason?: text, submitted_at?: dateTime    // submitted_at = เวลาที่ affiliate แก้ล่าสุด (กฎ 20)
```
`affiliate_payout.destination` (JSON เดิม — spec 12 กฎ 8): เพิ่ม key `recipient` ตอน snapshot (กฎ 9):
`{ type: "INDIVIDUAL", given_name, surname, address: { street_line_1, street_line_2, city, province_state, postal_code, country: "TH" } }`
`payout_info`: ไม่เปลี่ยน schema; `account_type` เหลือ `BANK_ACCOUNT` อย่างเดียว (spec 12 กฎ 41)

## Workflows (name, steps, compensation)
- `create-affiliate-account` (`src/workflows/create-affiliate-account.ts` เดิม — KYC-3): validate body ครบ (กฎ 18) → สร้าง `affiliate` (`name` = `first_name + " " + last_name` สำหรับ body ใหม่ /
  `name` ที่ส่งมาสำหรับ body เดิมช่วงเปลี่ยนผ่าน) → `createPayeeProfileStep` เฉพาะ body ใหม่ (compensation ลบแถว) → `setPayoutInfoStep` เมื่อมี `bank` (compensation คืน `null`) →
  `setAuthAppMetadataKeyStep` **สุดท้าย** (เดิม — ADR-048/LINE-N4)
- `upsert-affiliate-payee-profile` (portal; KYC-3): `acquireLockStep(affiliate-payout:<affiliate_id>)` → `validatePayeeEditableStep` (กฎ 11, 12 — อ่านอย่างเดียว) →
  `upsertPayeeProfileStep` (แก้ field + `verification_status = "pending_review"`, ล้าง `verified_*`/`rejection_reason`, `submitted_at = now` — กฎ 20; compensation คืนค่าเดิมทุก field) →
  `setPayoutInfoStep` เมื่อมี `bank` (`update-affiliate` เดิม แทนที่ทั้งก้อน — spec 12 กฎ 23; compensation ของเดิมคืนทั้งก้อน) → `releaseLockStep`; ตรวจครบก่อนเขียน แล้วเขียนเป็น step ท้าย (บทเรียน #813)
- `upload-affiliate-payee-document` (portal; KYC-4): lock เดียวกัน → `validatePayeeEditableStep` → `uploadFilesWorkflow.runAsStep` (`access: "private"`, filename ตามกฎ 6; compensation ของ Medusa ลบไฟล์)
  → `setPayeeDocumentStep` (id/mime/เวลาใหม่ + รีเซ็ตการตรวจตามกฎ 20; compensation คืนค่าเดิม) → release → **หลัง workflow สำเร็จ** ลบไฟล์เดิมด้วย `deleteFilesWorkflow`
  (ล้ม → log warn `affiliate_payee_document_delete_failed affiliate=<id> kind=<kind>` ไม่มี key; ไม่ทำให้ request ล้ม)
- `verify-affiliate-payee` / `reject-affiliate-payee` (admin; KYC-7b1): lock เดียวกัน → ตรวจ `expected_updated_at` เท่ากับ `updated_at` ของแถว (ไม่งั้น 409 `AFFILIATE_PAYEE_CHANGED`) →
  verify: `getPayeeMissing` (ไม่นับ `verification`) ต้องว่าง (ไม่งั้น 400 `AFFILIATE_PAYEE_INCOMPLETE`) → `verified` + `verified_at`/`verified_by` · reject: `rejected` + `rejection_reason`
  (compensation คืนค่าเดิม) → release
- `update-affiliate` (admin เดิม — แก้ `payout_info` ใน drawer): เพิ่ม step รีเซ็ตการตรวจของ profile ตามกฎ 20 (Q-KYC-11 ยืนยัน)
- `approve-affiliate-withdrawal` (spec 12; KYC-5): `validateApprovableStep` ตรวจกฎ 8; `markWithdrawalProcessingStep` snapshot `destination` = ของเดิม + `recipient` (กฎ 9) — compensation คงเดิม

## API routes (store / admin), auth, request/response shape
- สมัคร: `POST /affiliate/register` (`allowUnregistered` เดิม) body (`.strict()`) ใหม่ `{ code, first_name, last_name, phone, contact_email, accept_terms_version, account_type?, national_id?,
  address?, bank? }` (`name` คำนวณ; ไม่มี `email` ตามกฎ 13 ของ spec 05) → `{ affiliate }` เดิม; เอกสารอัปโหลดหลังได้ token ผ่าน route เอกสาร (กฎ 6) ·
  **ช่วงเปลี่ยนผ่าน (กฎ 18)**: KYC-3 รับทั้ง body เดิม `{ name, code }` และ body ใหม่ (union แบบ strict แต่ละรูป ผสมกันไม่ได้); KYC-6a2 ปิด body เดิม
- portal (`authenticate("affiliate", ["session","bearer"])` เดิม; สถานะตามกฎ 12):
  - `GET /affiliate/me` (เดิม) เพิ่ม `payee_required_complete: boolean` (กฎ 19)
  - `GET /affiliate/me/payee` → `{ payee: { account_type, first_name, last_name, national_id_last4, phone, contact_email, address_line, province, district, subdistrict, postal_code,
    documents: { id_card: { mime, uploaded_at } | null, bank_book: … | null }, bank: { bank_code, bank_label, account_name, account_last4 } | null, terms_accepted_at, terms_version,
    verification: { status, rejection_reason } }, terms_current_version, missing: string[], ready_for_withdrawal: boolean }` (`province` ฯลฯ = `{ id, name_th }` หรือ `null`;
    ไม่มีแถว (affiliate เดิม) → `payee: null`, `missing` เต็ม)
  - `POST /affiliate/me/payee` body (`.strict()`): `{ account_type?, first_name?, last_name?, national_id?, phone?, contact_email?, address?: { address_line, province_id, district_id,
    subdistrict_id, postal_code } | null, bank?: { bank_code, account_name, account_number }, accept_terms_version? }` → response รูปเดียวกับ GET
  - `POST /affiliate/me/payee/documents/:kind` (`kind` ∈ `id_card` | `bank_book`) body `{ content_base64: string }` (`bodyParser.sizeLimit: "14mb"` — ADR-052 D2) → `{ document: { kind, mime, uploaded_at } }`
  - `GET /affiliate/th-address` → `{ provinces: [{ id, name_th, name_en }] }`; `?province_id=` → `{ districts: […] }`; `?district_id=` → `{ subdistricts: [{ id, name_th, name_en, postal_codes: string[] }] }`
    (สองพารามิเตอร์พร้อมกัน/ไม่รู้จัก id → 400 `invalid_data`); `Cache-Control: private, max-age=86400`
  - `GET /affiliate/me/withdrawable` (spec 12): `payout_ready` = spec 12 กฎ 7 **และ** กฎ 7 ของ spec นี้; เพิ่ม `payee_missing: string[]` (KYC-5)
- admin (auth admin เดิม):
  - `GET /admin/affiliate/affiliates/:id/payee` → `{ payee, missing, updated_at }` — `payee` = รูปเดียวกับ `payee` ของ portal (เลขบัตรเฉพาะ `national_id_last4`, ไม่มี `bank` — แอดมินดู `payout_info`
    ใน drawer เดิม) + ใน `verification` มี `verified_at`, `verified_by`, `submitted_at` เพิ่ม; `missing` ตามกฎ 7; ไม่มีแถว → `{ payee: null, missing: [...], updated_at: null }`
  - `GET /admin/affiliate/affiliates/:id/payee/documents/:kind` → stream ไฟล์ (กฎ 14) / 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`
  - `POST /admin/affiliate/affiliates/:id/payee/verify` body `{ expected_updated_at: string (ISO มี offset) }` · `/reject` body `{ expected_updated_at, reason: string (trim 1–500) }` → `{ payee, missing, updated_at }`
- error code ใหม่ (`modules/affiliate/errors.ts`, ADR-028): 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`, `AFFILIATE_PAYEE_INVALID` (message บอกชื่อ field ไม่มีค่า), `AFFILIATE_PAYEE_ADDRESS_INVALID`,
  `AFFILIATE_PAYEE_TERMS_REQUIRED`, `AFFILIATE_PAYEE_DOCUMENT_INVALID`, `AFFILIATE_PAYEE_INCOMPLETE`, 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`,
  409 (`type: conflict`) `AFFILIATE_PAYEE_LOCKED`, `AFFILIATE_PAYEE_CHANGED`; ถอนเมื่อไม่พร้อมใช้ code เดิม `AFFILIATE_PAYOUT_INFO_REQUIRED` (spec 12 กฎ 5, 9)

## Admin UI (widgets/pages) and Storefront pages
- Storefront (portal, ข้อความไทยตรงในโค้ด ADR-014; หาด้วย testid; ฟอร์ม react-hook-form + `zod/mini` schema เดียว client/server — ADR-043, spec 09 กฎ 109):
  - **หน้าสมัคร `/[cc]/affiliate/register` (ใหม่)** หัวข้อ "สมัครสมาชิกโปรแกรม KhumKha Affiliate" (ชื่อแบรนด์: ค่าคงที่ชื่อร้านที่มีอยู่ถ้ามี ไม่งั้นตามต้นแบบ); หน้า login เดิมเหลือฟอร์มเข้าสู่ระบบ + ลิงก์
    `affiliate-register-link` ไปหน้านี้ (ฟอร์มสมัครเดิมใน `auth-forms` ย้ายมา — testid เดิม `affiliate-register-*` ของช่องที่คงอยู่ใช้ต่อ) ฟอร์ม `affiliate-register-form` แบ่ง `Card` ตามต้นแบบ:
    บัญชีเข้าใช้งาน (อีเมล, รหัสผ่าน, รหัสแนะนำ — เดิม) · ประเภทบัญชี `RadioGroup` `affiliate-payee-account-type` (บุคคลธรรมดา เลือกไว้ / นิติบุคคล disabled + "เร็วๆ นี้") ·
    ข้อมูลส่วนตัว (หัวข้อ "ตามบัตรประชาชน") ช่อง "ชื่อ*" `affiliate-payee-first-name` และ "นามสกุล*" `affiliate-payee-last-name` (สองช่อง — คำตัดสินข้อ 9), `affiliate-payee-national-id` ·
    ที่อยู่ตามบัตรประชาชน (คำอธิบาย "เพิ่มข้อมูลได้ภายหลังเพื่อออกเอกสารและถอนเงิน") component `PayeeAddressFields`: `affiliate-payee-address-line` + `Select` `affiliate-payee-province` →
    `affiliate-payee-district` → `affiliate-payee-subdistrict` → `affiliate-payee-postal-code` (เปลี่ยนระดับบน = ล้างระดับล่าง; รหัสเดียว = เลือกให้) ·
    เอกสาร `affiliate-payee-id-card-file` (`accept="image/jpeg,image/png,application/pdf"` + "ถ่ายให้เห็นข้อมูลบนบัตรชัดเจน", สถานะ `affiliate-payee-id-card-status`) ·
    ข้อมูลติดต่อ `affiliate-payee-phone` (`InputGroup` prefix "+66"), `affiliate-payee-email` (ค่าเริ่มต้น = อีเมลบัญชี) ·
    บัญชีธนาคาร component `PayeeBankFields`: `affiliate-payee-bank-account-name`, `Select` `affiliate-payee-bank-code` (ตัวเลือกจาก API — ไม่ copy ค่าคงที่), `affiliate-payee-bank-account-number`,
    `affiliate-payee-bank-book-file` + `affiliate-payee-bank-book-status` · `Checkbox` `affiliate-payee-terms` + ลิงก์ `affiliate-payee-terms-link` (`/affiliate/terms`, แท็บใหม่) ·
    ปุ่ม `affiliate-register-submit` (เดิม), error `affiliate-register-error` (เดิม)
  - สมัครด้วย LINE (`/affiliate/line/complete`, `line-register-form`): ช่อง * ชุดเดียวกัน (ใช้ component ร่วม) — ไม่มีรหัสผ่าน
  - **หน้าโปรไฟล์ `/[cc]/affiliate/profile` (เดิม)** เพิ่มส่วนแก้ไข `affiliate-payee-form` (component เดียวกับหน้าสมัคร ไม่มีส่วนบัญชีเข้าใช้งาน) + สถานะการตรวจ `affiliate-payee-verification`
    (รอตรวจ / ตรวจแล้ว / ไม่ผ่าน + เหตุผลจากแอดมิน) + รายการที่ขาดก่อนถอน `affiliate-payee-missing`; ปุ่ม `affiliate-payee-submit`, `affiliate-payee-saved`, `affiliate-payee-error`;
    แถว "ข้อมูลรับเงิน" (`affiliate-payout-info-status`) เดิมเปลี่ยนเป็นสรุปจาก `missing`/การตรวจ
  - หน้า `/[cc]/affiliate/terms` (ใหม่, สาธารณะ): หัวข้อ + เนื้อหา placeholder + `affiliate-terms-version` = `AFFILIATE_TERMS_VERSION` (อ่านจาก API — ไม่ซ้ำค่าคงที่)
  - layout ของ portal: กฎ 19 (redirect ไปโปรไฟล์จนช่อง * ครบ) ; การ์ดถอน (spec 12 `withdraw-card`): notice `payout_info` เป็น "กรุณากรอกข้อมูลผู้รับเงินให้ครบและรอแอดมินตรวจก่อนถอน"
    + ลิงก์ `affiliate-withdraw-payee-link` ไป `/affiliate/profile`
  - `next.config`: `experimental.serverActions.bodySizeLimit = "11mb"` และ `experimental.proxyClientMaxBodySize = "11mb"` (Next 16 ตัด body ของ request ที่ผ่าน `src/middleware.ts` ที่ 10 MB ค่าเริ่มต้น —
    matcher ครอบหน้า portal; builder ยืนยันชื่อ option กับ Next ที่ pin) — ค่าเดียวกันทั้งสองตัว (ADR-052 D2)
- Admin (`src/admin/`, ภาษาผ่าน i18n `ecom-affiliate` en/th — ADR-031):
  - ตาราง Affiliates: menuitem "Payee profile" ใน `ActionMenu` เดิมของแถว → `Drawer` แบบ state (`affiliate-payee-drawer`) แสดง `SectionRow` ทุก field (เลขบัตร mask), รายการที่ขาด,
    ปุ่ม `affiliate-payee-document-id-card` / `affiliate-payee-document-bank-book` เปิดไฟล์ในแท็บใหม่ (route stream — admin session cookie) หรือ "Not uploaded" (KYC-7a)
  - (KYC-7b2) `StatusBadge` `affiliate-payee-verification` + เวลาแก้ล่าสุด + ปุ่ม Verify (`usePrompt`) / Reject (`Prompt` + เหตุผล `affiliate-payee-reject-reason`) ส่ง `expected_updated_at` ของข้อมูลที่แสดง,
    409 → toast i18n "ข้อมูลเปลี่ยน กรุณาเปิดใหม่" แล้ว refetch; กันกดซ้ำ `createSingleFlight`; คอลัมน์/ป้ายในตาราง Affiliates "Pending review" ให้เห็นรายการที่รอตรวจ
  - drawer ข้อมูลรับเงินเดิม: ตัดตัวเลือก PromptPay (spec 12 กฎ 41)

## Business rules (numbered, testable)
1. ประเภทบัญชี: ไม่ส่ง = `individual`; `business` → 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED` และไม่เขียนใดๆ; ตรรกะที่ต่างตามประเภท (ความครบ — กฎ 7, mapping Xendit — กฎ 10)
   เป็น `switch (account_type)` ที่เดียวต่อเรื่อง (ADR-051 D3)
2. ช่อง * (บังคับตอนสมัคร — กฎ 18): `first_name`, `last_name` (trim, ช่องละ 1–50 code point — เพดาน `given_name`/`surname` ของ Xendit; ห้ามมีตัวเลข),
   `phone` (รับ `0XXXXXXXXX`/`XXXXXXXXX`/`+66XXXXXXXXX` ตัด `-`/ช่องว่าง → เก็บ `+66` + 8–9 หลักที่ไม่ขึ้นต้น 0; อื่น → 400 `AFFILIATE_PAYEE_INVALID`),
   `contact_email` (รูปแบบอีเมล ≤ 254) และยอมรับข้อตกลง (กฎ 16); แก้ภายหลัง (`POST /affiliate/me/payee`): field ที่ไม่ส่ง = คงเดิม, ส่ง `null` กับช่อง * → 400;
   affiliate ที่ยังไม่มีแถว profile (สมัครด้วย body เดิมช่วงเปลี่ยนผ่าน — กฎ 18a): `POST /affiliate/me/payee` ครั้งแรกสร้างแถวได้เฉพาะเมื่อส่งช่อง * ครบ + `accept_terms_version` = version ปัจจุบัน (กฎ 16)
   ไม่งั้น 400 และไม่มีแถว — ช่อง * ขาด/ผิด → `AFFILIATE_PAYEE_INVALID`, terms ขาด/ไม่ตรง version → `AFFILIATE_PAYEE_TERMS_REQUIRED` (กฎ 16) (helper ของ KYC-5/KYC-6c1/6c2 สร้างแถวแรกผ่าน route นี้)
3. `national_id`: ตัด `-`/ช่องว่าง → 13 หลัก + check digit (`isThaiNationalId` เดิมของ `payout-info.ts`) ไม่งั้น 400 `AFFILIATE_PAYEE_INVALID`
4. ที่อยู่ = ก้อนเดียว (`address`): `address_line` trim 1–255 code point (เพดาน `street_line_1`) และ `subdistrict_id` อยู่ใต้ `district_id` อยู่ใต้ `province_id` และ `postal_code` ∈ รหัสของตำบลนั้น
   ตาม dataset (ADR-053) — ขาด/ไม่สอดคล้อง → 400 `AFFILIATE_PAYEE_ADDRESS_INVALID` (ไม่บันทึกบางส่วน); `address: null` = ล้างที่อยู่
5. บัญชีธนาคาร = ก้อนเดียว (`bank`): เขียน `payout_info` = `{ account_type: "BANK_ACCOUNT", bank_code, bank_name: <name_th ของ bank_code>, account_number (ตัด -/ช่องว่าง), account_name (trim) }`
   แทนที่ทั้งก้อน (spec 12 กฎ 23) ผ่าน validator เดิม (spec 12 กฎ 7/41 — ผิด → 400 `invalid_data`); ไม่ส่ง `bank` = `payout_info` คงเดิม
6. เอกสาร: ขนาดหลัง decode base64 1–10,485,760 ไบต์ (10 MiB) และ magic bytes เป็น JPEG/PNG/PDF (ADR-052 D2) ไม่งั้น 400 `AFFILIATE_PAYEE_DOCUMENT_INVALID` (ไม่มีไฟล์ถูกเก็บ);
   upload `access: "private"`, filename **ไม่มี `/`**: `affiliate-kyc-<affiliate_id>-<kind>.<jpg|png|pdf>` (`file-local` 2.23.1 เลือกโฟลเดอร์ private ด้วย `fileKey.startsWith("private-")` —
   มี `/` ใน filename = key ขึ้นต้นด้วยชื่อโฟลเดอร์ → stream ENOENT/ลบเงียบ; ไม่ใช้ชื่อจาก client — ADR-052 D1); response/DB ไม่มี URL; อัปโหลดใหม่แทนที่ไฟล์เดิม (ลบหลังบันทึก);
   ในหน้าสมัคร ไฟล์อัปโหลดทีละไฟล์**หลัง**สมัครสำเร็จ (ต้องมี token) — ต้องมี JavaScript; ไม่มี JS → ข้อความ "อัปโหลดเอกสารได้ภายหลังในหน้าโปรไฟล์" และสมัครส่วนอื่นได้ตามเดิม
7. ความครบก่อนถอนผ่าน Xendit (`missing` ว่าง = `ready_for_withdrawal`): รหัสใน `missing` ตามลำดับ `account_type`, `name`, `national_id`, `phone`, `email`, `terms`, `address`, `id_card_document`,
   `bank_account` (`payout_info` ไม่ผ่าน spec 12 กฎ 7/41), `bank_book_document`, `verification` (`verification_status ≠ verified`) · ไม่มีแถว (affiliate เดิม) = ทุกรหัส ·
   `account_type = business` (แก้ DB ตรง) → `account_type`; id ของที่อยู่ไม่อยู่ใน dataset ปัจจุบัน → `address`; `terms_version` ไม่ตรงปัจจุบัน → `terms` (กฎ 16)
8. ประตูการถอน (spec 12): `GET /affiliate/me/withdrawable` `payout_ready = isXenditPayoutReady(payout_info) && missing ว่าง` และ `payee_missing = missing`;
   `POST /affiliate/me/withdrawals` (ตำแหน่งเดียวกับการตรวจ `payout_info` ของ spec 12 กฎ 5) และ approve (spec 12 กฎ 9 — เมื่อ `destination` ยังว่าง) ไม่พร้อม → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`;
   approve ที่ `destination` มีแล้ว (อนุมัติซ้ำ) ไม่ตรวจ profile (ใช้ snapshot — กฎ 9); ทาง manual (spec 05) ไม่ตรวจ profile
9. snapshot ผู้รับ: ครั้งแรกที่อนุมัติ `destination.recipient` = กฎ 10 จาก profile ณ ตอนนั้น (ใต้สอง lock) และไม่ถูกเขียนทับ (spec 12 กฎ 8) — แก้ profile หลังอนุมัติไม่เปลี่ยน body ที่ส่งซ้ำ
10. mapping ไป Xendit (`toXenditPayoutRequest` ที่เดียว — spec 12 กฎ 11): `recipient.type` จาก `destination.recipient.type`; `given_name` = `first_name`, `surname` = `last_name`
    (**เลิกแยกจาก `account_name`** — `account_holder_name` = `account_name` ตามเดิม); `address` = `{ street_line_1: address_line, street_line_2: ชื่อตำบล EN, city: ชื่ออำเภอ EN,
    province_state: ชื่อจังหวัด EN, postal_code, country: "TH" }` (EN จาก dataset; ไทย/EN ของ `street_line_1`/ชื่อคน ยืนยันใน XP-11 รอบใหม่); ไม่ส่ง `details` (ADR-051 D4);
    `destination` ไม่มี `recipient` หรือ `address.city`/`street_line_1` ว่าง → throw `invalid_request` ก่อนยิง (ถาวร — spec 12 กฎ 11)
11. ล็อกการแก้: ขณะ affiliate มี payout `xendit` สถานะ `requested` หรือ `processing` → `POST /affiliate/me/payee` และอัปโหลดเอกสาร → 409 `AFFILIATE_PAYEE_LOCKED` (ไม่เขียนใดๆ);
    ตรวจใต้ lock `affiliate-payout:<affiliate_id>` ตัวเดียวกับคำขอถอน (spec 12)
12. สิทธิ์ตามสถานะ affiliate (spec 05 Q6 แก้แล้วใน PR spec นี้ — ทำใน KYC-1): `pending` และ `active` อ่าน/เขียน `/affiliate/me/payee*` และอ่าน `/affiliate/th-address`; `suspended` อ่านได้ เขียน → 403;
    affiliate เห็นแค่ข้อมูลของตัวเอง (ไม่มี id ใน path)
13. PII: response ของ portal ไม่มี `national_id` เต็ม (เฉพาะ `national_id_last4`), ไม่มีเลขบัญชีเต็ม (`bank.account_last4` เท่านั้น), ไม่มี file id/URL; admin JSON เลขบัตร mask 4 ตัวท้าย;
    ไม่มีค่าใดของ profile/เอกสาร (รวม base64, file key) ใน log, ops alert, error message — `redactPii` เพิ่ม key `national_id`, `contact_email`, `address_line`, `account_number`, `content_base64`;
    evidence ใช้ข้อมูลปลอม (เลขบัตรที่ผ่าน checksum สร้างใน test, รูปสังเคราะห์)
14. stream เอกสารของแอดมิน: `Content-Type` = mime ที่เก็บ, `Content-Disposition: inline; filename="<kind>.<ext>"`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`;
    ไม่มีไฟล์ → 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`; portal ไม่มี route ดาวน์โหลด
15. `/affiliate/th-address`: ชื่อ th/en ตาม dataset (ADR-053) เรียงตาม `name_th` (`localeCompare("th")`); ตำบลคืน `postal_codes` (unique, เรียง)
16. ข้อตกลง: ค่าคงที่ `AFFILIATE_TERMS_VERSION` ใน backend (`GET /affiliate/me/payee` คืน `terms_current_version`; หน้า terms อ่านจาก route สาธารณะ `GET /store/affiliate/terms-version` หรือ build-time
    — builder เลือกทางที่ไม่ซ้ำค่า); `accept_terms_version` ต้องเท่าค่าปัจจุบัน → บันทึก `terms_version` + `terms_accepted_at = now` (ค่าอื่น → 400 `AFFILIATE_PAYEE_TERMS_REQUIRED`);
    version เปลี่ยน → `missing` มี `terms` (ถอนไม่ได้) จนยอมรับใหม่ในหน้าโปรไฟล์ (Q-KYC-13 ยืนยัน)
17. ไฟล์ของ `file-local`: `private_upload_dir` ไม่อยู่ใต้ `static` ของ backend (ตั้งใน `lib/infra-modules.ts`); S3: CDN/bucket policy ไม่เสิร์ฟ key ที่ขึ้นต้น `affiliate-kyc-` (ขั้นตอนใน `production.md` — KYC-8)
18. สมัคร (`POST /affiliate/register` — Q-KYC-1 = ข): ช่อง * ตามกฎ 2 + `code` (spec 05 กฎ 14, 45) ขาด/ผิด → 400 และไม่มีแถว `affiliate`/profile และ identity ไม่ถูกผูก
    (ตรวจทั้งหมดก่อนเขียน); `national_id`/`address`/`bank` ส่งได้ (กฎ 3–5); `Affiliate.name` = `first_name + " " + last_name` ·
    **ช่วงเปลี่ยนผ่าน (session หลัก 2026-12-20 — review #898 รอบสอง)** กันไม่ให้ test/e2e เดิมที่สมัครด้วย `{ name, code }` แดงระหว่าง KYC-3 ถึง KYC-6a2:
    (a) ตั้งแต่ KYC-3: body เดิม `{ name, code }` ยังได้ 200 ตามพฤติกรรมเดิม (สร้าง affiliate **ไม่มี** profile = ช่อง * ไม่ครบ — กฎ 7/19) และ body ใหม่ตามข้างบน; key ผสมสองรูป
    (เช่น `name` + `first_name`) → 400; (b) KYC-6a: storefront (ฟอร์มสมัคร emailpass + LINE) ส่ง body ใหม่; (c) **KYC-6a2**: ย้าย helper/test ทุกไฟล์ที่สมัคร affiliate ไป body ใหม่
    แล้วปิด body เดิม (`name` ใน body → 400 strict); (d) ตั้งแต่ KYC-6c2 (guard กฎ 19 — ต้องหลัง KYC-6a2) helper ของ e2e/integration สร้าง affiliate ที่ช่อง * ครบเสมอ (ไม่ถูก redirect)
19. บังคับกรอก (Q-KYC-4 = ค ตามข้อเสนอ): `GET /affiliate/me` `payee_required_complete` = มีแถว profile และช่อง * + terms ปัจจุบันครบ; layout ของ portal: `false` → ทุกหน้าใต้ `/affiliate/*`
    (ยกเว้น `profile`, `terms`, `login`, `register`, `line/*`) redirect ไป `/affiliate/profile` พร้อม notice `affiliate-payee-required` (affiliate เดิมกรอกครั้งแรกที่นี่); backend ไม่บล็อก route อ่าน
    (ข้อมูลของตัวเอง) — การถอนถูกกันด้วยกฎ 8 อยู่แล้ว
20. การตรวจของแอดมิน (Q-KYC-2 = ก): profile ใหม่/ทุกการเขียนของ affiliate (profile, `bank`, เอกสาร) → `verification_status = "pending_review"`, ล้าง `verified_at`/`verified_by`/`rejection_reason`,
    `submitted_at = now`; การแก้ `payout_info` โดยแอดมินใน drawer → รีเซ็ตแบบเดียวกัน (ข้อเสนอ — Q-KYC-11); verify ได้เมื่อ `missing` (ไม่นับ `verification`) ว่าง และ `expected_updated_at` ตรง
    (กันแอดมินอนุมัติข้อมูลที่ affiliate เพิ่งแก้ — 409 `AFFILIATE_PAYEE_CHANGED`); reject ต้องมีเหตุผล → portal แสดงเหตุผล; แก้หลัง reject → `pending_review`
21. mock `tools/xendit-mock` (ย้ายมาจาก XP-N16): `POST /v3/payouts` ที่ `recipient.address.city` หรือ `street_line_1` ว่าง/ไม่มี → 400 `API_VALIDATION_ERROR` พร้อม `errors` เป็น **array ของ string**
    รูปแบบเดียวกับ XP-N16 (#897 — ยืนยันกับ Xendit จริง) ที่ข้อความมีชื่อ path (`recipient.address.city`/`recipient.address.street_line_1`) — ทำใน PR เดียวกับกฎ 10 (ไม่งั้นทุก flow ใน CI ล้ม)

## Acceptance criteria (Given/When/Then, numbered)
- AC-417 (KYC-1, กฎ 4, 12, 15) unit `modules/affiliate/utils/__tests__/th-address.unit.spec.ts`: dataset มีจังหวัด 77 ตัว; จังหวัด `name_th` "กรุงเทพมหานคร" มีเขต 50 ตัว; เขต "พระนคร" มีแขวง
  "พระบรมมหาราชวัง" ที่ `postal_codes` มี "10200"; ทุกตำบลมีรหัสไปรษณีย์ 5 หลักอย่างน้อย 1; `isThaiAddressChainValid` ถูก/ผิด (ตำบลข้ามอำเภอ, รหัสไม่ตรง) ตามคาด; static: `data/NOTICE`
  มีคำว่า "MIT" และ SHA 40 ตัวเดียวกับใน `tools/th-address/build.mjs`; integration http `affiliate-th-address.spec.ts`: ไม่มี token → 401; affiliate `pending` → 200 provinces 77
  (middleware สิทธิ์ตามสถานะแก้ใน task นี้) มี header `cache-control` ที่มี `private`; `?province_id=<กทม>` → 50; `?district_id=<พระนคร>` → มี "พระบรมมหาราชวัง"; id ไม่รู้จัก/สองพารามิเตอร์ → 400
- AC-418 (KYC-2, กฎ 1–3, 7, 13, 20) unit `utils/__tests__/payee-profile.unit.spec.ts`: phone `"081-234-5678"`/`"812345678"`/`"+66812345678"` → `"+66812345678"`, `"02 123 4567"` → `"+6621234567"`,
  `"12345"`/`"+6608…"` → error; ชื่อ 51 code point/มีตัวเลข → error, 50 ผ่าน; เลขบัตร checksum ผิด → error; `account_type: "business"` → `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`;
  `getPayeeMissing(null)` = ลำดับเต็มตามกฎ 7; profile ครบ + `payout_info` ธนาคารพร้อม + เอกสาร 2 ใบ + `verified` = `[]`, เหมือนกันแต่ `pending_review` = `["verification"]`, terms version เก่า → มี `"terms"`;
  unit `redact-pii`: บรรทัดที่มี key ทั้ง 5 ของกฎ 13 ถูก redact; integration modules: `query.graph` entity `affiliate_payee_profile` คืนแถว (default `verification_status = "pending_review"`),
  แถวที่สองของ `affiliate_id` เดิม → error unique
- AC-419 (KYC-3, กฎ 2–5, 11–13, 18, 20) integration http `affiliate-register.spec.ts` + `affiliate-payee.spec.ts`: register ครบช่อง * + terms → 200, `affiliate.name` = "ชื่อ นามสกุล", `GET /affiliate/me/payee`
  มี profile `pending_review`; ขาด `phone`/terms/รหัสสงวน → 400 และไม่มีแถว affiliate/profile และ `app_metadata.affiliate_id` ไม่ถูกตั้ง; body ผสม `name` + `first_name` → 400;
  **body เดิม `{ name, code }` → 200 ตามเดิม ไม่มีแถว profile และ `GET /affiliate/me` `payee_required_complete=false` (ช่วงเปลี่ยนผ่าน — กฎ 18a)**; integration เดิมทุกไฟล์ที่สมัครด้วย body เดิม
  (`affiliate-{admin,attribution,auth,line,portal,program-product-ids,program-scope-replace}`, `core-80-normalize-email`, `core-81-lowercase-emails`, `line-link`, `line-signup-lock`) ผ่านโดยไม่แก้; register พร้อม `bank` → `payout_info` 5 key ตามกฎ 5; affiliate ที่ไม่มีแถว profile (body เดิม) → `POST /affiliate/me/payee` ขาดช่อง * หรือ terms → 400 ไม่มีแถว, ครบ → 200 มีแถว `pending_review` และ `payee_required_complete=true`;
  `POST /affiliate/me/payee` profile `verified` แก้ `address_line` → 200 และ `verification.status = "pending_review"`; `address` ตำบลไม่อยู่ใต้อำเภอ → 400 `AFFILIATE_PAYEE_ADDRESS_INVALID` ค่าเดิมไม่เปลี่ยน;
  `JSON.stringify(body)` ของ GET ไม่มีเลขบัตรเต็ม/เลขบัญชีเต็ม; `suspended` POST → 403, GET → 200; มี payout xendit `requested` → POST 409 `AFFILIATE_PAYEE_LOCKED` ค่าไม่เปลี่ยน;
  affiliate สองคนไม่เห็นข้อมูลกัน; POST สองครั้งพร้อมกัน → แถวเดียว ค่าเท่ากับ request หนึ่งในสอง; unit: compensation ของ `upsertPayeeProfileStep` คืนค่าเดิมทุก field เมื่อ `setPayoutInfoStep` throw;
  AC-12/15/16/53 ของ spec 05 ผ่านทั้ง body เดิมและ body ใหม่ (เพิ่มเคส body ใหม่ใน `affiliate-auth.spec.ts`)
- AC-420 (KYC-4, กฎ 6, 13, 14, 17) integration http `affiliate-payee-document.spec.ts`: PNG สังเคราะห์ 1 KB → 200 `{ document: { kind: "id_card", mime: "image/png", uploaded_at } }` ไม่มี `url`/`file`/`key`;
  `GET /admin/affiliate/affiliates/:id/payee/documents/id_card` (admin) → 200 bytes เท่าที่อัป, `cache-control` = `no-store`, `x-content-type-options` = `nosniff`; ไม่มี token admin → 401;
  PDF ขนาด **10,485,760 ไบต์พอดี** → 200 mime `application/pdf` และ admin stream ได้ไฟล์ขนาดเท่ากัน; GIF, ข้อความที่ตั้งชื่อ `.png`, 10,485,761 ไบต์ → 400 `AFFILIATE_PAYEE_DOCUMENT_INVALID`
  และไม่มีไฟล์ใหม่ใน `private_upload_dir`; อัปใหม่ → ไฟล์เดิมหายจาก `private_upload_dir` (ตรวจด้วย `fs`) และ route admin ได้ไฟล์ใหม่; ไฟล์ที่เก็บอยู่ใน `private_upload_dir` ไม่อยู่ใต้ `static`;
  portal `GET /affiliate/me/payee/documents/id_card` → 404; spy logger ทั้งชุดไม่มี base64/`affiliate-kyc-`; unit `medusa-config.infra.unit.spec.ts`: ไม่ตั้ง `S3_BUCKET` → `file-local` มี `private_upload_dir`
  ที่ resolve แล้วไม่อยู่ใต้ `<cwd>/static`; ตั้ง → `file-s3` เดิม
- AC-421 (KYC-5, กฎ 8–10, 21) unit `modules/xendit-payout/__tests__/client.unit.spec.ts` (เพิ่ม): destination มี recipient (`given_name` "สมชาย", `surname` "ใจดี", `account_name` "นาย สมชาย ใจดี") →
  body `given_name` "สมชาย", `surname` "ใจดี", `address` 6 field ตามกฎ 10, `account_holder_name` "นาย สมชาย ใจดี"; ไม่มี `recipient` / `city` ว่าง → throw ก่อนยิง (`fetch` ไม่ถูกเรียก);
  unit mock (`xendit-mock.unit.spec.ts`): ไม่มี `recipient.address.city` → 400 `API_VALIDATION_ERROR` และ `errors` เป็น array ของ string ที่มีข้อความมี `recipient.address.city`; ครบ → 2xx;
  integration `affiliate-withdrawal-request.spec.ts`: profile ขาดที่อยู่ → withdrawable `payout_ready=false`, `payee_missing` มี `"address"`, POST → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`; ครบ → 200;
  `affiliate-withdrawal-approve.spec.ts`: approve → `destination.recipient` ตามกฎ 9, body ที่ mock ได้มี `address.city`; แก้ profile หลังอนุมัติแล้ว job ส่งซ้ำ → body ที่ mock บันทึกเท่ากับครั้งแรกทุกตัวอักษร;
  helper integration (`integration-tests/helpers/`) + **e2e (`apps/storefront/e2e/support/affiliate-payee.ts`)** สร้าง profile ครบ (ตั้ง `verification_status` ผ่าน API/DB ตามที่ task นั้นมี) และ
  `payout_info` ธนาคาร — e2e เดิม `xp-8b-payout-approve.spec.ts`, `xp-9-portal-withdraw.spec.ts`, `xp-8a-payout-settings.spec.ts` และ integration ของ spec 12 (AC-376–415) ผ่านด้วย helper นี้ใน PR เดียวกัน
- AC-422 (KYC-6a, กฎ 2, 6, 16, 18) Vitest `modules/affiliate/components/register-form/*.test.tsx`: schema `zod/mini` ปฏิเสธ/ยอมรับเหมือน AC-418 (เบอร์, ชื่อ, เลขบัตร), terms ไม่ติ๊ก → error;
  e2e `kyc-6a-affiliate-register.spec.ts` (1280×800, 375×812): `/affiliate/login` มี `affiliate-register-link` → `/affiliate/register`; `affiliate-payee-first-name` และ `affiliate-payee-last-name`
  เป็นสองช่องแยก มี label ของตัวเองและเครื่องหมายบังคับทั้งคู่, เว้น `affiliate-payee-last-name` → error ใต้ช่องนั้น; กรอกช่อง * + ติ๊ก `affiliate-payee-terms` → เข้า portal;
  `affiliate-payee-email` ค่าเริ่มต้นเท่าอีเมลบัญชีที่พิมพ์; เบอร์ผิด → error ใต้ช่อง (อักษรไทย) ไม่มี request; `affiliate-payee-terms-link` ชี้ `/th/affiliate/terms` ที่มี `affiliate-terms-version`;
  375 `scrollWidth ≤ 375`; ปุ่มส่ง disabled ระหว่างส่ง (คลิกสองครั้ง = POST register เดียว); สมัครด้วย LINE stub (`line/complete`) ต้องกรอกช่อง * เดียวกัน; request ที่ storefront ส่งไป
  `POST /affiliate/register` เป็น body ใหม่ (ไม่มี `name` — ตรวจด้วย `page.route` แบบ continue); AC-54 ของ spec 05 ผ่านที่หน้าใหม่; e2e เดิมที่กรอกฟอร์มสมัครเดิม (`affiliate-portal`, `sfui-11b`,
  `sfui-12c`, `sfui-23`, `sfui-26`, `sfui-26n`, `sfui-26o`, `line-8a`, `line-8b`, `line-n10`) และ static `sfui-21-consistency.unit.spec.ts`/`support/sfui-baseline.json` ปรับไปหน้า `/affiliate/register`
  ในแถวนี้หรือ KYC-6a2 (ตัวใดตัวหนึ่ง — ระบุใน PR) และผ่าน
- AC-430 (KYC-6a2, กฎ 18 c) ปิดช่วงเปลี่ยนผ่าน: integration `affiliate-auth.spec.ts`: body เดิม `{ name, code }` → 400 `invalid_data` (strict) ไม่มีแถว affiliate และ identity ไม่ถูกผูก;
  helper `apps/storefront/e2e/support/affiliate.ts` และ helper integration ที่สมัคร affiliate ส่ง body ใหม่ (ช่อง * ครบ + `accept_terms_version` ปัจจุบัน); static: ไม่มี `name:` ใน body ของ
  `/affiliate/register` ใน `apps/backend/integration-tests/**` และ `apps/storefront/e2e/**` (grep `affiliate/register` แล้วตรวจ body); **ทุกไฟล์ test ที่สมัคร affiliate ผ่าน** — integration 11 ไฟล์ของ AC-419,
  e2e ทุกไฟล์ที่ใช้ `e2e/support/affiliate.ts` หรือยิง `/affiliate/register` (รายการใน PR จาก grep)
- AC-423 (KYC-6b, กฎ 4, 5, 15) Vitest `PayeeAddressFields`/`PayeeBankFields`: เปลี่ยนจังหวัดแล้วค่าอำเภอ/ตำบล/รหัสถูกล้าง; ตำบลที่มีรหัสเดียวเลือกให้; ตัวเลือกธนาคารมาจาก props (ไม่ import ค่าคงที่ backend);
  e2e (ต่อ `kyc-6a-affiliate-register.spec.ts`): สมัครพร้อมที่อยู่ กทม → พระนคร → พระบรมมหาราชวัง → `affiliate-payee-postal-code` = 10200 และบัญชี กสิกรไทย → admin API เห็น `payout_info.bank_code` `TH_KKB`
  และ profile มี `subdistrict_id` ตรง
- AC-424 (KYC-7a, กฎ 13, 14) e2e admin `kyc-7a-admin-payee.spec.ts` (`lng=en`): menuitem "Payee profile" ใน `affiliate-row-actions` (role + ชื่อ — ADR-018) → `affiliate-payee-drawer` แสดงชื่อ/ที่อยู่/เบอร์,
  เลขบัตรเฉพาะ 4 ตัวท้าย; `affiliate-payee-document-id-card` ชี้ route stream และ `request.get` ด้วย cookie admin ได้ 200; ไม่มีเอกสาร → ข้อความ i18n "Not uploaded"; unit i18n parity en/th
- AC-425 (KYC-7b1, กฎ 7, 8, 20) integration `affiliate-payee-verification.spec.ts`: profile ครบ `pending_review` → withdrawable `payee_missing = ["verification"]`, POST withdrawals 400; verify ด้วย
  `expected_updated_at` ปัจจุบัน → `verified`, ถอนได้; affiliate แก้ `phone`/`bank`/อัปเอกสาร → กลับ `pending_review`; แอดมินแก้ `payout_info` → `pending_review`; verify ด้วย `expected_updated_at` เก่า
  → 409 `AFFILIATE_PAYEE_CHANGED` สถานะไม่เปลี่ยน; verify ตอนขาดที่อยู่ → 400 `AFFILIATE_PAYEE_INCOMPLETE`; reject ไม่มีเหตุผล/ยาว 501 → 400, มีเหตุผล → `rejected` + portal GET มีเหตุผล;
  verify พร้อมกันสองครั้ง → ครั้งหนึ่ง 200 อีกครั้ง 200 (ผลเดิม) หรือ 409 ไม่มีสถานะอื่น; e2e helper ของ AC-421 verify ผ่าน API นี้
- AC-426 (KYC-8, กฎ 17) static `src/__tests__/xendit-ops-docs.unit.spec.ts` (เพิ่ม): `production.md` หัวข้อ "ไฟล์ (S3) และ CDN" มี `affiliate-kyc-` + ข้อห้าม CDN เสิร์ฟ key ที่ขึ้นต้นด้วยค่านี้ + ข้อความว่า
  `file-s3` ตั้ง `Cache-Control: public, max-age=31536000` ให้ทุก object, Go-live checklist มีข้อตรวจ key นี้ผ่าน CDN ได้ 403/404 และข้อจำกัด body ที่ reverse proxy (route อัปโหลด/หน้าสมัคร/โปรไฟล์เท่านั้น
  ที่เกิน 1 MB — ADR-052 D2); หัวข้อ Xendit มีข้อสังเกต webhook URL ต้องเป็นโดเมนจริง (`trycloudflare`/ngrok ถูกปฏิเสธ — ใช้ named tunnel)
- AC-428 (KYC-6c1 ทุกข้อยกเว้น guard; KYC-6c2 = ข้อ redirect/guard + ข้อ "ทุกไฟล์ e2e ที่เข้า portal ผ่าน"; กฎ 6, 11, 19, 20) e2e `kyc-6c-payee-profile.spec.ts`: affiliate เดิม (ไม่มี profile) เปิด `/th/affiliate/programs` → redirect `/th/affiliate/profile` + `affiliate-payee-required`;
  กรอกช่อง * + terms → เปิด programs ได้; อัป PNG สังเคราะห์ใน `affiliate-payee-id-card-file` → `affiliate-payee-id-card-status` มีวันที่ ไม่มีรูป/ลิงก์ในหน้า; GIF → error ไทยใต้ช่อง;
  > 10 MB → error ฝั่ง client ไม่มี request; ไฟล์ 10,485,760 ไบต์พอดีผ่าน server action ได้ (ไม่ถูกตัดที่ middleware ของ Next); หลังแก้ → `affiliate-payee-verification` = รอตรวจ;
  profile ไม่ครบ → การ์ดถอนมี `affiliate-withdraw-payee-link`; มีคำขอ `requested` → กดบันทึก → ข้อความ locked ภาษาไทย; สมัครหน้าใหม่พร้อมไฟล์บัตร (มี JS) → หลังเข้า portal สถานะเอกสารมีวันที่;
  **ทุกไฟล์ e2e ที่สมัคร/ใช้ affiliate แล้วเข้า portal ผ่าน** (helper ของ AC-430 สร้างช่อง * ครบ จึงไม่ถูก redirect — รายการใน PR จาก grep `e2e/support/affiliate.ts`/`/affiliate/` ใน `apps/storefront/e2e/`)
- AC-429 (KYC-7b2, กฎ 20) e2e admin `kyc-7b2-admin-verify.spec.ts` (`lng=en`): drawer แสดง `affiliate-payee-verification` "Pending review"; Verify → ยืนยัน → "Verified" และ portal `affiliate-payee-verification`
  = ตรวจแล้ว; Reject + เหตุผล → portal แสดงเหตุผล; affiliate แก้ระหว่างเปิด drawer → Verify → toast i18n (ไม่ใช่ข้อความดิบ) และสถานะยัง Pending review; ปุ่มกดซ้ำได้ request เดียว; i18n parity en/th

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: เขียน profile/เอกสาร/การตรวจ ใต้ lock `affiliate-payout:<affiliate_id>` (timeout 5 วิ, ttl 30 วิ) → ไม่ชนกับคำขอถอน; verify ใช้ `expected_updated_at` กันข้อมูลเก่า;
  ttl 30 วิ ต้องครอบอัปโหลด 10 MB ไป S3 (วัดใน KYC-4; ช้ากว่า 20 วิ → เพิ่ม ttl ใน PR นั้น)
- body ใหญ่: route อัปโหลดรับ 14 MB และ Medusa parse body **ก่อน** authenticate → ตั้งเพดานที่ reverse proxy เฉพาะ path นี้ (path อื่น 1 MB) — ADR-052 D2, KYC-8; server action limit 11 MB มีผลทุก action
  ของ storefront → reverse proxy ของ storefront จำกัด > 1 MB เฉพาะหน้าสมัคร/โปรไฟล์ของ portal
- idempotency: POST payee ส่งซ้ำได้ผลเดิม (แต่รีเซ็ตการตรวจ); อัปโหลดซ้ำ = แทนที่; ถอน — body ของ Xendit คงที่ด้วย snapshot (กฎ 9)
- scale: dataset ~7.4k ตำบลโหลดครั้งเดียวต่อ process; route ตอบทีละระดับ
- observability: log `affiliate_payee_*` มีแค่ affiliate id/kind/ผล; ไม่มีค่าของผู้ใช้ (กฎ 13)
- PDPA: ข้อมูลใช้เพื่อจ่ายค่าคอม + ตรวจตัวตน; ระยะเก็บ/ลบรอ Q-KYC-6

## Test plan: unit / integration / e2e, mapped to AC numbers
| ระดับ | AC |
|---|---|
| unit (backend jest) | AC-417 (dataset, NOTICE), AC-418 (validator, missing, redact), AC-419 (compensation), AC-420 (config file-local), AC-421 (request mapping, mock) |
| integration http (ทีละไฟล์) / modules | AC-417, AC-418 (`query.graph`), AC-419, AC-420, AC-421, AC-425 |
| Vitest storefront | AC-422, AC-423 |
| e2e portal + qa | AC-422, AC-423, AC-428 (+ e2e เดิมของ spec 12 ผ่าน helper — AC-421; e2e เดิมที่สมัคร affiliate — AC-430) |
| integration (ย้าย body สมัคร) | AC-430 |
| e2e admin + qa | AC-424, AC-429 |
| static docs | AC-426 |
| manual (XP-11 รอบใหม่ — owner + session หลัก) | โอนจริงด้วยชื่อ/ที่อยู่จาก profile (ธนาคาร); ชื่อ/ที่อยู่อักษรไทยใน `given_name`/`street_line_1` ผ่านไหม |

## Tasks (each = one PR เข้า `feature/xendit-payout`, ≤ ~400 LOC ไม่นับไฟล์ข้อมูล generated, ordered, with dependencies)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| KYC-1 | dataset ที่อยู่ไทย: script + JSON vendored + NOTICE + util lookup/ตรวจ chain + route `GET /affiliate/th-address` + middleware สิทธิ์ตามสถานะ (กฎ 12 — `pending` เข้าได้) | `tools/th-address/build.mjs`, `apps/backend/src/modules/affiliate/data/{th-address.json,NOTICE}`, `utils/th-address.ts` + unit, `src/api/affiliate/th-address/route.ts`, `src/api/affiliate/middlewares.ts`, integration | ~170 + ~120 test (+ JSON) | AC-417 | ADR-053 accepted, PR spec นี้ | — |
| KYC-2 | model `AffiliatePayeeProfile` (รวม `verification_status`) + migration + key ใน `MedusaService` + validator/normalize (กฎ 1–4) + `getPayeeMissing` (กฎ 7) + key ของ `redactPii` | `models/payee-profile.ts`, `migrations/` + snapshot, `service.ts`, `utils/payee-profile.ts` + unit, `src/lib/redact-pii.ts` + unit, integration modules | ~190 + ~200 test | AC-418 | ADR-051 accepted, KYC-1 | — |
| KYC-3 | สมัครด้วย body ใหม่ **และยังรับ body เดิม `{ name, code }`** (กฎ 18a — ช่วงเปลี่ยนผ่าน; workflow สมัครสร้าง profile เฉพาะ body ใหม่) + `GET/POST /affiliate/me/payee` + workflow upsert (lock, กฎ 11, รีเซ็ตการตรวจ กฎ 20) + ส่วน `bank` → `payout_info` + error codes + `payee_required_complete` ของ `/affiliate/me` — test เดิมไม่ต้องแก้ | `src/workflows/create-affiliate-account.ts`, `src/workflows/affiliate/payee-profile.ts` (ใหม่), `src/api/affiliate/{register,me,me/payee}/route.ts`, `src/api/affiliate/{middlewares,validators}.ts`, `modules/affiliate/errors.ts`, integration `affiliate-auth`/`affiliate-payee` | ~230 + ~170 test | AC-419 | KYC-2 | — |
| KYC-4 | เอกสาร: config `file-local` private + route อัปโหลด (base64, magic/ขนาด, private, ชื่อไม่มี `/`, แทนที่+ลบเดิม) + route stream ของแอดมิน | `src/lib/infra-modules.ts` + `medusa-config.infra.unit.spec.ts`, `.gitignore`, `src/workflows/affiliate/payee-document.ts`, `src/api/affiliate/me/payee/documents/[kind]/route.ts`, `src/api/admin/affiliate/affiliates/[id]/payee/documents/[kind]/route.ts`, middlewares (sizeLimit), integration | ~200 + ~180 test | AC-420 | KYC-3 (ไฟล์ workflow/middlewares ร่วม), ADR-052 accepted | — |
| KYC-5 | **(เงิน — โอนได้จริง)** snapshot `recipient` + mapping ชื่อ/ที่อยู่ใน `toXenditPayoutRequest` + ประตูความครบใน withdrawable/POST/approve + mock บังคับ address (กฎ 21) + helper สร้าง profile ใน integration **และ e2e** (`e2e/support/affiliate-payee.ts`) แทนที่ setup เดิมทุกไฟล์ | `modules/xendit-payout/request.ts` + `client.unit.spec.ts`, `workflows/affiliate/{affiliate-withdrawal,approve-affiliate-withdrawal}.ts` + unit, `api/affiliate/me/withdrawable/route.ts`, `tools/xendit-mock/server.mjs` + unit, `integration-tests/helpers/`, integration `affiliate-withdrawal-*`/`xendit-payout-*`, `apps/storefront/e2e/support/affiliate-payee.ts`, e2e `xp-8a`/`xp-8b`/`xp-9` (setup) | ~130 + ~260 test | AC-421 | KYC-2, KYC-3, **XP-N18** (`request.ts`/mock/helper ร่วม — ตัวหลัง sync) | — (e2e เดิมรันใน CI) |
| KYC-6a | หน้า `/affiliate/register` ฟอร์มต้นแบบ (บัญชี + ประเภท + ข้อมูลส่วนตัว + ติดต่อ + terms) + ฟอร์มสมัคร LINE ส่ง body ใหม่ + หน้า `/affiliate/terms` + ลิงก์จาก login (backend ยังรับ body เดิม → e2e เดิมที่ยิง API ไม่แดง; e2e ที่กรอกฟอร์มเดิมปรับในแถวนี้หรือ 6a2) | `apps/storefront/src/app/[countryCode]/(main)/affiliate/{register,terms}/page.tsx`, `modules/affiliate/components/{register-form/**,auth-forms,line-register-form}`, `lib/forms/affiliate.ts`, `lib/data/affiliate-portal.ts`, Vitest, e2e | ~300 + ~120 test | AC-422 | KYC-3 | ✓ |
| KYC-6a2 | ปิดช่วงเปลี่ยนผ่าน: ย้าย helper/test ที่สมัคร affiliate ทั้งหมดไป body ใหม่ (integration 11 ไฟล์, `e2e/support/affiliate.ts`, e2e ที่กรอกฟอร์มเดิมที่ 6a ยังไม่ย้าย, `sfui-21`/`sfui-baseline.json`) แล้ว backend ปฏิเสธ body เดิม (กฎ 18c) + แก้ spec 05 หัวข้อ API ของ register | `src/api/affiliate/validators.ts`, `integration-tests/helpers/` + integration `affiliate-{admin,attribution,auth,line,portal,program-product-ids,program-scope-replace}`, `core-80-normalize-email`, `core-81-lowercase-emails`, `line-link`, `line-signup-lock`, `apps/storefront/e2e/support/affiliate.ts` + e2e `affiliate-portal`, `affiliate-admin-*`, `admin-i18n-affiliate`, `sfui-11b/12c/23/26/26n/26o`, `line-8a/8b`, `line-n10`, `xp-8a` | ~20 + ~300 test (แทนค่า body — เกิน ~400 → แยก integration/e2e เป็นสอง PR) | AC-430 | KYC-6a | — (e2e เดิมรันใน CI) |
| KYC-6b | component `PayeeAddressFields` (cascade) + `PayeeBankFields` ใส่ในหน้าสมัคร | `modules/affiliate/components/payee-fields/**` + Vitest, `register-form`, `lib/data/affiliate-portal.ts` (th-address, banks), e2e | ~220 + ~120 test | AC-423 | KYC-6a, KYC-1 | ✓ |
| KYC-6c1 | หน้าโปรไฟล์แก้ข้อมูล + อัปโหลดเอกสาร (หน้าสมัครและโปรไฟล์) + `next.config` body limit + สถานะการตรวจ + ลิงก์ในการ์ดถอน | `app/[countryCode]/(main)/affiliate/profile/page.tsx`, `modules/affiliate/components/{payee-form,payee-documents}/**`, `next.config.*`, `withdraw-card/{index.tsx,messages.ts}` + test, e2e | ~250 + ~130 test | AC-428 (ยกเว้นข้อ guard) | KYC-6b, KYC-4, KYC-5 | ✓ |
| KYC-6c2 | guard กรอกช่อง * ก่อนใช้หน้าอื่น (กฎ 19) ใน layout — ก่อน push รัน e2e **ทุกไฟล์** ที่เข้า portal (helper ของ KYC-6a2 สร้างช่อง * ครบแล้ว; ไฟล์ที่สร้าง affiliate เองนอก helper ย้ายมาใช้ helper ในแถวนี้) | `app/[countryCode]/(main)/affiliate/layout.tsx`, `lib/data/affiliate-portal.ts`, e2e `kyc-6c-payee-profile.spec.ts` + e2e ที่สร้าง affiliate นอก helper | ~40 + ~120 test | AC-428 (ข้อ guard + "ทุกไฟล์ e2e ที่เข้า portal ผ่าน") | KYC-6c1, **KYC-6a2** | ✓ |
| KYC-7a | admin drawer "Payee profile" (อ่าน) + route `GET /admin/affiliate/affiliates/:id/payee` + ปุ่มเปิดเอกสาร + i18n | `src/api/admin/affiliate/affiliates/[id]/payee/route.ts`, `src/admin/components/affiliate/payee-drawer.tsx` (ใหม่), `affiliates-table` (menuitem), `src/admin/lib/affiliate.ts`, i18n `ecom-affiliate` en/th, integration, e2e | ~220 + ~120 test | AC-424 | KYC-4 (∥ KYC-5/6) | ✓ |
| KYC-7b1 | backend การตรวจ: verify/reject routes + workflow (lock + `expected_updated_at`) + `missing: verification` เข้าในประตูถอน + รีเซ็ตเมื่อแอดมินแก้ `payout_info` + helper e2e/integration verify | `src/workflows/affiliate/payee-verification.ts`, `src/api/admin/affiliate/affiliates/[id]/payee/{verify,reject}/route.ts`, admin `{middlewares,validators}.ts`, `workflows/affiliate/update-affiliate.ts`, `utils/payee-profile.ts`, helpers, integration | ~180 + ~200 test | AC-425 | KYC-5, KYC-7a | — |
| KYC-7b2 | admin UI Verify/Reject + ป้าย Pending review ในตาราง + portal แสดงสถานะ/เหตุผล | `payee-drawer.tsx`, `affiliates-table`, `src/admin/lib/affiliate.ts`, i18n, `apps/storefront` profile (แสดงสถานะ/เหตุผล), e2e | ~200 + ~120 test | AC-429 | KYC-7b1, KYC-6c1 | ✓ |
| KYC-8 | เอกสาร ops: `production.md` — key `affiliate-kyc-` ห้ามผ่าน CDN + Cache-Control ของ `file-s3` + เพดาน body ที่ reverse proxy + go-live + webhook Xendit ต้องโดเมนจริง + static | `docs/ops/production.md`, `src/__tests__/xendit-ops-docs.unit.spec.ts` | ~50 + ~40 test | AC-426 | KYC-4 (∥ KYC-5..7) | — |
| KYC-9 | (backlog — ไม่ใช่ประตู) ลบเอกสาร/ข้อมูลตามระยะเก็บ — ยังไม่มี AC | job + runbook | — | — | **Q-KYC-6** | — |

ลำดับ: XP-N16 → XP-N17 → XP-N18 (spec 12) · KYC-1 → KYC-2 → KYC-3 → KYC-4 → (KYC-5 ∥ KYC-6a ∥ KYC-7a ∥ KYC-8) → KYC-6a2 → KYC-6b → KYC-6c1 → KYC-6c2 → KYC-7b1 → KYC-7b2
→ XP-11 รอบใหม่ (KYC-7b2 ต้องหลัง KYC-6c1 — สถานะในหน้าโปรไฟล์) ·
ไฟล์ร่วม: `src/api/affiliate/middlewares.ts` (KYC-1/3/4 — ตามลำดับ), `modules/affiliate/errors.ts` (KYC-3/5/7b1), `lib/data/affiliate-portal.ts` (KYC-6a/6b/6c1/6c2), `withdraw-card` (KYC-6c1 ↔ spec 12),
`src/api/affiliate/validators.ts` + helper สมัคร (KYC-3 ↔ KYC-6a2), `e2e/support/affiliate.ts` (KYC-6a2 ↔ KYC-6c2 ↔ KYC-5 helper payee),
`request.ts` + mock + e2e helper (KYC-5 ↔ XP-N16/N17/N18 — ตัวหลัง sync แล้วรัน `client.unit.spec.ts` + `xendit-mock.unit.spec.ts` + e2e `xp-*`), migration ของ module `affiliate` (KYC-2 เท่านั้น)
· **ประตูก่อน merge `feature/xendit-payout` → develop (Q-KYC-0 = ใช่ — spec 12 กฎ 21)**: KYC-1..KYC-8 ทุกแถว (ยกเว้น KYC-9) + XP-N16 + XP-N17/N18 แล้ว XP-11 ผ่านด้วยชื่อ/ที่อยู่จาก profile

## Open questions (เรียงตามที่ block งาน)
1. **Q-KYC-9 ตีความ Q-KYC-4 = ค** (block กฎ 19 ใน KYC-6c2): (ก) บังคับเฉพาะช่อง * + terms ก่อนเข้าหน้าอื่น; ที่อยู่/บัญชี/เอกสารเพิ่มภายหลัง (ถอนไม่ได้จนครบ + verified) (ข) บังคับครบทุกส่วนรวมเอกสาร
   ก่อนเข้าหน้าอื่น — **แนะนำ (ก)** (ตรงกับ "เพิ่มภายหลังได้" ของต้นแบบ)
2. **Q-KYC-11 แอดมินแก้ `payout_info` หลังมี self-service** (block KYC-7b1): (ก) แก้ได้ และต้อง verify ใหม่ตามกฎ 20 (ข) แอดมินแก้ไม่ได้ (ปิด drawer เหลืออ่าน) — **แนะนำ (ก)**
3. **Q-KYC-10 อีเมลติดต่อ** (ไม่ block): ค่าเริ่มต้นในฟอร์ม = อีเมลบัญชี แก้ได้ — **แนะนำ ใช่**
4. **Q-KYC-13 เปลี่ยน version ข้อตกลงแล้วต้องยอมรับใหม่ไหม** (ไม่ block — กฎ 16 ร่างว่า "ใช่ ถอนไม่ได้จนยอมรับใหม่"): (ก) ใช่ (ข) ไม่ต้อง — **แนะนำ (ก)**
5. **Q-KYC-6 ระยะเวลาเก็บเอกสาร/ข้อมูล (PDPA)** (block KYC-9 เท่านั้น): (ก) เก็บตลอดที่เป็น affiliate + 5 ปีหลังจ่ายครั้งสุดท้ายแล้วลบเอกสารภาพ (ข) ลบเอกสารภาพหลังแอดมินตรวจผ่าน
   (ค) ตามที่ปรึกษากฎหมาย — **แนะนำ**: ถามที่ปรึกษา/นักบัญชีก่อน; ระหว่างนี้ (ก) + ลบเมื่อ affiliate ขอลบบัญชีและไม่มียอดค้าง
- ตอบแล้ว (owner 2026-12-20 → หัวข้อคำตัดสิน): ~~Q-KYC-0~~ ใช่, ~~Q-KYC-1~~ ข, ~~Q-KYC-2~~ ก, ~~Q-KYC-3~~ ข, ~~Q-KYC-4~~ ค, ~~Q-KYC-5~~ ก, ~~Q-KYC-7~~ ก, ~~Q-KYC-8~~ ก,
  อีเมลแจ้งเมื่อแก้บัญชี = ไม่ส่งใน v1, ~~Q-KYC-12~~ ชื่อ-นามสกุลแยกสองช่องทั้ง model และ UI (คำตัดสินข้อ 9)
