# 13 ข้อมูลผู้รับเงิน/KYC ของ affiliate (ฟอร์มสมัคร + ที่อยู่ + บัญชีธนาคาร + เอกสาร + การตรวจของแอดมิน) — เงื่อนไขของการโอนผ่าน Xendit
Status: draft (planner 2026-12-20; แก้ตามคำตอบ owner Q-KYC-0..5, 7, 8 + review #898; **รอบสอง 2026-12-20 ตามคำตัดสิน owner หลัง #898**: บัญชีธนาคารย้ายเข้า profile + ลบ `payout_info`,
แอดมินแก้ไม่ได้ (Q-KYC-11 = ข), อีเมลติดต่อไม่มีค่าเริ่มต้น (Q-KYC-10 = ข), บังคับทุกช่องรวมเอกสาร (Q-KYC-9), `tax_id` + `terms_ip`/`terms_user_agent`, ที่อยู่ค้นฝั่ง browser ด้วย `@geothai/core`,
เอกสารใน R2 bucket แยก) · ADR-051, ADR-052, ADR-053 = accepted (owner 2026-12-20) · branch `feature/xendit-payout` (ต่อจาก spec 12 — ไม่ merge เข้า develop จนกว่า owner สั่ง) ·
AC ของ spec นี้ AC-417–AC-426, AC-428–AC-438, AC-442–AC-445, AC-447–AC-448, AC-453 (KYC-N4 — follow-up r63) (AC-439–AC-441 อยู่ spec 12 — XP-N19..N23; AC-427 อยู่ spec 12 — XP-N17/N18; AC-416 = XP-N16) · กฎของ spec 12 ที่แตะ: 5–9, 17, 21 (ประตู), 23, 30, 40, 41, **42 (ใหม่ — ที่เก็บบัญชีย้ายมา profile)**

Goal (owner's words, 2026-12-20): "ที่อยู่ = ก: เก็บที่อยู่จริงของ affiliate และให้เก็บข้อมูลครบตามฟอร์มต้นแบบ" — ฟอร์ม "สมัครสมาชิกโปรแกรม KhumKha Affiliate":
ประเภทบัญชี (บุคคลธรรมดา / นิติบุคคล — **ทำเฉพาะบุคคลธรรมดา** แต่เพิ่มนิติบุคคลภายหลังได้โดยไม่รื้อ), ข้อมูลส่วนตัว (ชื่อ-นามสกุลตามบัตรประชาชน, เลขบัตรประชาชน),
ที่อยู่ตามบัตรประชาชน, เอกสารยืนยันตัวตน (รูปบัตรประชาชน JPG/PNG/PDF ≤ 10 MB), ข้อมูลติดต่อ (เบอร์โทร +66, อีเมลติดต่อ),
บัญชีธนาคาร (ชื่อบัญชี, ธนาคาร, เลขที่บัญชี, รูปสมุดบัญชี), checkbox ยอมรับข้อตกลงโปรแกรม

ที่มา (XP-11 กับ Xendit test mode จริง 2026-12-20): `recipient.address` บังคับ `city` + `street_line_1` → ไม่มีที่อยู่จริง = โอนไม่ได้; probe รอบสอง (session หลัก 2026-12-20):
ชื่อ/ที่อยู่ภาษาไทยทั้งหมด (`given_name`, `surname`, `street_line_1`, `city`, `province_state`) → `ACCEPTED` → `SUCCEEDED` (spec 12 หัวข้อ "ผลค้นคว้า Xendit")

## คำตัดสิน owner (2026-12-20)
1. **Q-KYC-0 = ใช่** — งาน KYC ทั้งชุด (ทุกแถวในตาราง Tasks ยกเว้น KYC-9) + XP-N16 + XP-N17 + XP-N18 เป็นประตูก่อน merge `feature/xendit-payout` → develop (spec 12 กฎ 21)
2. **Q-KYC-1 = ข: ฟอร์มสมัครเดียว** — การสมัคร affiliate เปลี่ยนเป็นฟอร์มต้นแบบทั้งหน้า (ช่วงเปลี่ยนผ่าน body สมัครเดิม — กฎ 18, KYC-3 → KYC-6b2)
3. **Q-KYC-2 = ก** — ถอนผ่าน Xendit ได้เมื่อแอดมินตรวจแล้ว (`verified`) และกลับเป็นรอตรวจทุกครั้งที่ affiliate แก้ข้อมูล/บัญชี/เอกสาร
4. **Q-KYC-3 = ข: ตัด PromptPay ออกจากปลายทางการถอน** (spec 12 กฎ 41 — XP-N17/N18 ☑); PromptPay ของ checkout ลูกค้า (Stripe) คงอยู่
5. **Q-KYC-4 = ค + Q-KYC-9 = ทุกช่อง** — ต้องกรอก**ทุกช่องรวมเอกสารทั้งสองใบ** + ยอมรับข้อตกลงก่อนใช้หน้าอื่นของ portal (กฎ 19); การตรวจของแอดมินไม่ใช่เงื่อนไขเข้า portal (เป็นเงื่อนไขถอน — กฎ 8)
6. **Q-KYC-5 = ก** — หน้า `/[cc]/affiliate/terms` ที่มี version + บันทึก version ที่ยอมรับ (กฎ 16) · **Q-KYC-13 = ก** — เปลี่ยน version แล้วต้องยอมรับใหม่
7. **Q-KYC-7 = ก** — ไม่เข้ารหัสเลขผู้เสียภาษีระดับแอป (ADR-052 D3) · **Q-KYC-8 = ก** — ไม่กันเลขซ้ำข้าม affiliate
8. ไม่ส่งอีเมลแจ้งเมื่อ affiliate แก้บัญชีใน v1 — แอดมินเห็น `pending_review` + เวลาแก้ล่าสุด และต้อง verify ใหม่
9. **ชื่อ-นามสกุลแยกสองช่อง** ทั้ง model และ UI ("ชื่อ" / "นามสกุล" ตามบัตรประชาชน); "ชื่อบัญชี" ของบัญชีธนาคารเป็นช่องแยกตามต้นแบบ
10. **(รอบสอง) บัญชีธนาคารเก็บใน `AffiliatePayeeProfile` และลบ `Affiliate.payout_info`** (แบบ Opn/Omise Recipient ที่บัญชีฝังใน recipient, Stripe/Adyen ที่บัญชีผูกกับ legal entity) —
    ยังไม่ go-live → migration ลบคอลัมน์ได้ (กฎ 22); ทาง manual (แอดมินโอนเอง) อ่านบัญชีจาก profile
11. **(รอบสอง) Q-KYC-11 = ข: แอดมินแก้ข้อมูลรับเงิน/บัญชีไม่ได้** — admin เห็นอย่างเดียว + verify/reject; affiliate เป็นผู้แก้คนเดียว (กฎ 20, 22)
12. **(รอบสอง) Q-KYC-10 = ข: อีเมลติดต่อไม่มีค่าเริ่มต้น** — affiliate กรอกเอง
13. **(รอบสอง) `national_id` → `tax_id`** (13 หลักของบุคคล = เลขประจำตัวผู้เสียภาษี; นิติบุคคลใช้ field เดียวกันภายหลัง) + บันทึก `terms_ip`, `terms_user_agent` ตอนยอมรับข้อตกลง (แบบ Stripe `tos_acceptance`)
14. **(รอบสอง) ที่อยู่**: ค้นด้วยช่องเดียว (ตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์) จาก `@geothai/core` **ฝั่ง browser** (lazy-load) เก็บเป็นชื่อภาษาไทยอย่างเดียว ไม่เก็บ id; backend ตรวจตอนบันทึกเท่านั้น;
    ไม่พบที่อยู่ → กรอกเองได้ (`address_manual`) แล้วแอดมินเทียบกับรูปบัตรตอน verify (ADR-053; กฎ 4, 15, 24)
15. **(รอบสอง) เอกสารบน production อยู่ใน Cloudflare R2 bucket ส่วนตัวแยกจากรูปสินค้า** (ปิด public ทั้งหมด) — dev/CI ใช้ `file-local` นอก `static` (ADR-052)
16. **(รอบสาม — ปิด Q-KYC-14) custom File Module Provider `r2-file` ตัวเดียว ใช้สอง bucket**: `access: "public"` → bucket public (รูปสินค้า), private/ไม่ระบุ → bucket private (key ขึ้นต้น `private/`)
    แทน `file-s3` (ADR-052 D1; กฎ 17)
17. **(รอบสี่ — owner "ตามที่คุณแนะนำ") Q-KYC-15 = ต้อง verified ทั้งทาง manual และ Xendit** — สร้าง draft และ mark paid ของ payout manual ต้องมี profile ครบ + `verified`; **ไม่มีปุ่ม override**
    (กันบัญชีถูกยึดแล้วเปลี่ยนเลขบัญชี + ภาษีบังคับชื่อ/`tax_id`/ที่อยู่อยู่แล้ว) — กฎ 25, KYC-12a/12b
18. **(รอบสี่) Q-KYC-16 = storefront production อยู่หลัง Cloudflare แบบ Proxied** → `terms_ip` = header `CF-Connecting-IP` (ไม่มี → `null`; ไม่ใช้ `x-forwarded-for`); เงื่อนไข: origin รับ request
    ผ่าน Cloudflare เท่านั้น (Cloudflare Tunnel หรือ firewall allowlist IP ของ Cloudflare) — กฎ 16, KYC-8
19. **(รอบสี่) Q-KYC-17 = หักภาษี ณ ที่จ่ายในระบบ อัตราตั้งค่าได้** (`withdrawal_wht_rate` ใน `AffiliateSetting`; ไม่ตั้ง = ปิดการถอน/ปิดการสร้าง payout manual) ใช้ทั้ง Xendit และ manual + export CSV
    สำหรับ ภ.ง.ด./50 ทวิ — **กฎ/AC/task อยู่ spec 12 (กฎ 43–44, XP-N19..N23)**; ประตู = ก่อน go-live (ไม่ใช่ก่อน merge เข้า develop); อัตราก้าวหน้าต่อคนต่อปีไม่ทำ (backlog)
20. **(รอบสี่) Q-KYC-6 = ข้อมูลภาษี** (ชื่อ, `tax_id`, ที่อยู่, ประวัติการจ่าย) **เก็บ ≥ 5 ปีหลังปิดบัญชีของปีที่จ่าย** (พ.ร.บ.การบัญชี ม.14 — ไม่ลบอัตโนมัติ); **รูปบัตร/รูปสมุดบัญชีเก็บตลอดที่เป็น
    affiliate + 1 ปีหลังยุติ แล้วลบอัตโนมัติ** (กฎ 26, KYC-9) — ตัวเลขรอนักบัญชียืนยัน (ไม่ block)
21. **(รอบห้า 2026-12-20) Q-KYC-18 = หน้าสมัคร affiliate ต้องมี JavaScript** (ถามในแชทในชื่อ "Q-KYC-17" — เลขในเอกสารเปลี่ยนเพราะ Q-KYC-17 = ข้อ 19) — ฟอร์มสมัครแบบใหม่
    (Combobox ที่อยู่, `Select` ธนาคาร, `Checkbox` ข้อตกลง ของ shadcn/Radix) ยกเลิกเงื่อนไข "ส่งข้อมูลสมัครได้แบบไม่มี JS" (spec 09 กฎ 110 ส่วนสมัคร → กฎ 110f; ADR-043 ภาคผนวก ค);
    ไม่มี JS แสดง `<noscript>` "ต้องเปิด JavaScript เพื่อสมัคร" (กฎ 6); **login affiliate แบบไม่มี JS คงเดิม** (spec 09 กฎ 110 ส่วน login) และ**อัปโหลดเอกสารในหน้าโปรไฟล์แบบไม่มี JS คงเดิม** (กฎ 6) ·
    ผลต่อ task: route สาธารณะอ่านอย่างเดียว `GET /store/affiliate/{terms-version,banks}` (session หลักยอมให้แก้ backend 2026-12-20) เป็น KYC-6b0 (PR แรกของ stack ก่อน KYC-6b — review #916)
    และฟอร์มสมัคร LINE แยกเป็น KYC-6b1
22. **(2026-12-20 — หลัง qa #928 D1) เบอร์โทรผู้รับเงินไม่มี +66 ใน UI**: หน้าสมัคร, สมัครด้วย LINE และหน้าโปรไฟล์ตัดทั้ง prefix "+66" (`InputGroupText`) และ "+66" ในค่าของช่อง —
    ผู้ใช้กรอกและเห็นเบอร์แบบ `0XXXXXXXXX` ตามปกติ; schema ของฟอร์ม normalize เป็น `+66…` (E.164) ก่อนส่ง backend และ DB เก็บ `+66…` เหมือนเดิม (กฎ 2);
    หน้าโปรไฟล์แปลงค่าที่เก็บ `+66…` → `0…` ตอนแสดง (KYC-6c2) · admin drawer (KYC-7a) แสดงค่าที่เก็บตามเดิม
- หมายเหตุ planner/session หลัก 2026-12-20 (ไม่ใช่คำตัดสิน owner): **ฟอร์มสมัคร LINE ไม่ prefill ชื่อ LINE** (KYC-6b1, AC-444) — กฎ 2 ต้องเป็นชื่อ-นามสกุลตามบัตรประชาชน
  ซึ่งชื่อแสดงของ LINE ไม่ใช่ (prefill = เสี่ยงส่งชื่อเล่นไป Xendit/50 ทวิ); ใส่หมายเหตุแก้ไขใน spec 11 (คำอธิบายฟอร์ม `affiliate-line-complete-form` และ AC-340); owner เปลี่ยนได้
- หมายเหตุ session หลัก 2026-12-20 (ไม่ใช่คำตัดสิน owner): **KYC-5c Depends = KYC-5a, KYC-4b** — AC-431 ให้ helper e2e อัปเอกสารสังเคราะห์ผ่าน API ของ portal ซึ่งเป็น route ของ KYC-4b;
  Depends เดิม (แค่ 5a) ขัดกับ AC-431 → คงถ้อยคำ AC-431 แก้ Depends และลำดับงานให้ตรง (5a/5b ยังไม่รอ 4b — helper integration ใช้แถวเอกสารปลอมใน DB)

Out of scope: นิติบุคคล (เฉพาะโครงที่ขยายได้ — ADR-051 D3), PromptPay (ตัดแล้ว), ตรวจเลขบัตรกับกรมการปกครอง/บริการ KYC ภายนอก, OCR, กันเลขซ้ำ,
ส่ง `details.*` ให้ Xendit (ADR-051 D4), อีเมลแจ้งเมื่อแก้บัญชี/ผลตรวจ, งานลบเอกสารอัตโนมัติ (รอ Q-KYC-6 → KYC-9), affiliate ดาวน์โหลดเอกสารของตัวเอง (ADR-052 D4),
การสมัคร affiliate แบบไม่มี JavaScript ทั้งหน้า (คำตัดสินข้อ 21 — เดิมเฉพาะอัปโหลดเอกสาร; หน้าโปรไฟล์อัปโหลดได้แบบไม่มี JS และ login ไม่มี JS คงเดิม — กฎ 6), แอดมินแก้ข้อมูลแทน affiliate (คำตัดสินข้อ 11), ค้นที่อยู่ผ่าน backend/บริการภายนอก (ADR-053),
ภาษาอังกฤษของที่อยู่ (Xendit รับไทย — คำตัดสินข้อ 14), PromptPay ของ checkout ลูกค้า (Stripe — spec 06; ไม่เกี่ยวและไม่ถูกตัด)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตัวตน/login ของ affiliate | Auth module actor `affiliate` + `/auth/affiliate/emailpass`, provider `line` (spec 05, 11) | use as-is — body ของ `POST /affiliate/register` ขยาย (กฎ 18) |
| ผูก identity กับ actor | `setAuthAppMetadataKeyStep` ของเรา (ADR-048) | use as-is — ยังเป็น step สุดท้ายของ workflow สมัคร |
| เก็บไฟล์เอกสาร | File Module + `uploadFilesWorkflow`/`deleteFilesWorkflow`/`getDownloadStream`, `access: "private"`; **1 instance มี provider ได้ตัวเดียว** (`FileProviderService` 2.23.1); เขียน provider เองได้ด้วย `AbstractFileProviderService` + `ModuleProvider(Modules.FILE, …)` (docs "File Module Provider"); `file-s3` ใช้ bucket เดียว (R2 ไม่มี object ACL) | **extend** — provider ของเรา `r2-file` (สอง bucket ตาม access/prefix — ADR-052 D1) แทน `file-s3`; dev/CI `file-local` นอก `static`; เอกสาร KYC ใช้ workflow ของ core ตรง; ตรวจขนาด/ชนิดเอง; stream ผ่าน route ของเรา |
| route สาธารณะอ่านอย่างเดียว (version ข้อตกลง, รายการธนาคาร — KYC-6b0) | `/store/*` ของ Medusa บังคับ header `x-publishable-api-key` ให้ทุก route รวม custom (`ensurePublishableApiKeyMiddleware` ใน `@medusajs/framework` 2.23.1; integration ของ repo ใช้ `storeHeadersFor(pk)`) และ JS SDK ของ storefront ใส่ key ให้เอง | use as-is — ไม่เพิ่ม middleware auth (GET อ่านอย่างเดียว ไม่สร้าง/แก้ข้อมูล — CLAUDE.md ข้อ 5) |
| route upload | `/admin/uploads` ของ Medusa (แอดมิน, public) | ใช้ไม่ได้ (actor ต่าง + public) → custom route ของ portal |
| ข้อมูลตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์ไทย | ไม่มี (Region/Country ระดับประเทศ; `province` ของ address เป็นข้อความอิสระ); ไม่มี plugin ใน medusajs.com/integrations | **custom** — npm `@geothai/core` 5.0.1 ผ่าน wrapper ต่อ app (ADR-053) |
| model/service | `MedusaService`, DML, migration ของ module | extend module `affiliate` — model `AffiliatePayeeProfile` (ADR-051 D1) + migration ลบ `affiliate.payout_info` (กฎ 22) |
| lock | Locking module `acquireLockStep`/`releaseLockStep` | use as-is — key `affiliate-payout:<affiliate_id>` (กฎ 11, 20) |
| body ใหญ่ของ route | `bodyParser.sizeLimit` ใน `defineMiddlewares` | use as-is เฉพาะ route อัปโหลด (ADR-052 D2) |
| ปลายทางโอน/การ mask | `isXenditPayoutReady` + `maskPayoutDestination` + `toPayoutDestination` (spec 12) | **extend** — เปลี่ยนแหล่งจาก `payout_info` เป็น field บัญชีของ profile (กฎ 5; spec 12 กฎ 42) |
| redact log | `redactPii` ของเรา (spec 07) | extend — key ใหม่ (กฎ 13) |
| admin UI | `@medusajs/dashboard/components`: `SectionRow`, `ActionMenu`; `@medusajs/ui`: `Drawer`, `Container`, `Heading`, `StatusBadge`, `Badge`, `Button`, `usePrompt`, `Prompt`, `toast`; i18n `ecom-affiliate` | use as-is (ADR-018/031) — drawer อ่านอย่างเดียว ไม่มี `Form`; ไม่สร้าง component ใน `components/common/` (ผู้ใช้ที่เดียว) |
| portal UI | shadcn ที่มีแล้ว: `Field`, `Input`, `InputGroup`, `RadioGroup`, `Select`, `Checkbox`, `Card`, `Alert`, `Button`, `Separator`, `Popover`, `Spinner`; react-hook-form + `zod/mini` (ADR-043) | use as-is + **`pnpm dlx shadcn@4.23.1 add command`** (dependency `cmdk` 1.1.1 — ADR-053 D5) สำหรับ Combobox ที่อยู่ ตามตัวอย่าง Combobox ของ shadcn (Popover + Command); ไฟล์ใช้ `<Input type="file">` |

## Data model (only new/changed)
`affiliate_payee_profile` (model ใหม่ `AffiliatePayeeProfile` ใน module `affiliate`, migration ใหม่; `MedusaService({ …, AffiliatePayeeProfile })` + test `query.graph` entity `affiliate_payee_profile`):
```
id: model.id({ prefix: "affpayee" }).primaryKey()
affiliate_id: text unique                     // 1:1 กับ affiliate
account_type: enum ["individual", "business"] default "individual"   // v1 รับเฉพาะ individual (กฎ 1; ADR-051 D3)
first_name: text, last_name: text             // ตามบัตรประชาชน (กฎ 2)
tax_id: text                                  // 13 หลัก — บุคคล = เลขประจำตัวประชาชน (กฎ 3); plaintext (Q-KYC-7 = ก)
phone: text                                   // E.164 "+66…" (กฎ 2)
contact_email: text                           // affiliate กรอกเอง (Q-KYC-10 = ข)
address_line: text                            // บ้านเลขที่/หมู่บ้าน/ซอย/อาคาร (กฎ 4)
subdistrict: text, district: text, province: text, postal_code: text   // ชื่อไทยรูปแบบมาตรฐาน — ไม่เก็บ id (กฎ 4; ADR-053)
address_manual: boolean default false         // true = กรอกเองเพราะไม่พบในรายการ (กฎ 24)
bank_code: text, bank_account_number: text, bank_account_name: text   // แทน `affiliate.payout_info` (กฎ 5, 22)
id_card_file_id?: text, id_card_mime?: text, id_card_uploaded_at?: dateTime        // file id (= key) ของ File Module (กฎ 6) — ไม่มี URL
bank_book_file_id?: text, bank_book_mime?: text, bank_book_uploaded_at?: dateTime
terms_version: text, terms_accepted_at: dateTime, terms_ip?: text, terms_user_agent?: text   // กฎ 16
verification_status: enum ["pending_review", "verified", "rejected"] default "pending_review"   // กฎ 20
verified_at?: dateTime, verified_by?: text, rejection_reason?: text, submitted_at: dateTime   // submitted_at = เวลาที่ affiliate แก้ล่าสุด
```
`affiliate`: **ลบคอลัมน์ `payout_info`** (migration ของ KYC-10b — กฎ 22) · KYC-9: `affiliate.suspended_at?: dateTime` (กฎ 26b) และ `affiliate_payee_profile.documents_purged_at?: dateTime` · `affiliate_payout.destination` (JSON เดิม — spec 12 กฎ 8): snapshot จาก profile (spec 12 กฎ 42) + key `recipient` (กฎ 9):
`{ account_type: "BANK_ACCOUNT", bank_code, account_number, account_name, recipient: { type: "INDIVIDUAL", given_name, surname, address: { street_line_1, street_line_2, city, province_state, postal_code, country: "TH" } } }`

## Workflows (name, steps, compensation)
- `create-affiliate-account` (`src/workflows/create-affiliate-account.ts` เดิม — KYC-3): validate body ครบ (กฎ 18) + `isValidThaiAddress` (กฎ 4) **ก่อนเขียน** → สร้าง `affiliate`
  (`name` = `first_name + " " + last_name` / `name` ที่ส่งมาสำหรับ body เดิมช่วงเปลี่ยนผ่าน) → `createPayeeProfileStep` เฉพาะ body ใหม่ (compensation ลบแถว) →
  `setAuthAppMetadataKeyStep` **สุดท้าย** (เดิม — ADR-048/LINE-N4)
- `upsert-affiliate-payee-profile` (portal; KYC-3): `acquireLockStep(affiliate-payout:<affiliate_id>)` → `validatePayeeEditableStep` (กฎ 11, 12 + ตรวจ body/ที่อยู่ทั้งหมด — อ่านอย่างเดียว) →
  `upsertPayeeProfileStep` (field ที่ส่ง + รีเซ็ตการตรวจตามกฎ 20; compensation คืนค่าเดิมทุก field / ลบแถวถ้าเพิ่งสร้าง) → `releaseLockStep` — ตรวจครบก่อนเขียน เขียนเป็น step ท้าย (บทเรียน #813)
- `upload-affiliate-payee-document` (portal; KYC-4b): lock เดียวกัน → `validatePayeeEditableStep` → `uploadFilesWorkflow.runAsStep` ของ core (`access: "private"`, filename ตามกฎ 6; compensation ของ Medusa ลบไฟล์ที่เพิ่งอัป)
  → `setPayeeDocumentStep` (id/mime/เวลาใหม่ + รีเซ็ตการตรวจตามกฎ 20; compensation คืนค่าเดิม) → release → **หลัง workflow สำเร็จ** ลบไฟล์เดิมด้วย `deleteFilesWorkflow` (ล้ม → log warn `affiliate_payee_document_delete_failed affiliate=<id> kind=<kind>` ไม่มี key; request ไม่ล้ม)
- `set-affiliate-payee-verification` (admin; KYC-7b1 — **workflow เดียว** ใช้ทั้ง route verify และ reject ต่างกันที่ `decision`; `src/workflows/affiliate/payee-verification.ts`
  — แก้ถ้อยคำ 2026-12-22 จากเดิมที่เขียนเป็นสอง workflow `verify-affiliate-payee`/`reject-affiliate-payee`): `acquireLockStep(affiliate-payout:<affiliate_id>)` (lock เดียวกัน) →
  `setPayeeVerificationStep` (`set-payee-verification` — ไม่มีแถว → 404; `expected_updated_at` ต้องเท่ากับ `updated_at` ของแถว (ไม่งั้น 409 `AFFILIATE_PAYEE_CHANGED`) →
  verify: `getPayeeMissing` (ไม่นับ `verification`) ต้องว่าง (ไม่งั้น 400 `AFFILIATE_PAYEE_INCOMPLETE`) → `verified` + `verified_at`/`verified_by` · reject: `rejected` + `rejection_reason`;
  ตรวจครบก่อนเขียนภายใน step เดียวใต้ lock; compensation คืนค่าเดิมของ 4 field การตรวจ) → `releaseLockStep`
- `update-affiliate` (admin เดิม): **ไม่รับ `payout_info` แล้ว** (กฎ 22) — เหลือ `status`/`expected_status` ตาม spec 05 กฎ 39b
- `request-affiliate-withdrawal` / `approve-affiliate-withdrawal` (spec 12; KYC-5a): อ่านบัญชี + ความครบจาก profile ใต้ lock เดิม (กฎ 8); `markWithdrawalProcessingStep` snapshot `destination` จาก profile + `recipient` (กฎ 9) — compensation คงเดิม

## API routes (store / admin), auth, request/response shape
- สมัคร: `POST /affiliate/register` (`allowUnregistered` เดิม) body (`.strict()`) ใหม่ `{ code, first_name, last_name, tax_id, phone, contact_email, address, bank, accept_terms_version,
  terms_ip?, terms_user_agent?, account_type? }` — `address = { address_line, subdistrict, district, province, postal_code, manual? }`, `bank = { bank_code, account_number, account_name }`
  (`name` คำนวณ; ไม่มี `email` ตาม spec 05 กฎ 13) → `{ affiliate }` เดิม; เอกสารอัปโหลดหลังได้ token (กฎ 6) ·
  **ช่วงเปลี่ยนผ่าน (กฎ 18)**: KYC-3 รับทั้ง body เดิม `{ name, code }` และ body ใหม่ (union แบบ strict แต่ละรูป ผสมกันไม่ได้); KYC-6b2 ปิด body เดิม
- store สาธารณะ (KYC-6b0; ไม่มี auth ของ customer/affiliate, ต้องมี publishable key ตาม Medusa — GET อย่างเดียว):
  - `GET /store/affiliate/terms-version` → `{ terms_version: string }` = `AFFILIATE_TERMS_VERSION` (`modules/affiliate/utils/payee-profile.ts`) — หน้าสมัคร (ส่ง `accept_terms_version`) และหน้า terms อ่านจากที่นี่ (กฎ 16)
  - `GET /store/affiliate/banks` → `{ banks: [{ code, name_th }] }` จาก `XENDIT_TH_BANK_CODES` (`modules/xendit-payout/banks.ts`) ลำดับเดิม ไม่มี `name_en`/`swift` — ตัวเลือกของ `PayeeBankFields` (หน้าสมัคร, LINE, โปรไฟล์)
- portal (`authenticate("affiliate", ["session","bearer"])` เดิม; สถานะตามกฎ 12):
  - `GET /affiliate/me` (เดิม) เพิ่ม `payee_complete: boolean` (กฎ 19); `has_payout_info` (spec 05 กฎ 34) คำนวณจาก profile = มีบัญชีธนาคารที่ผ่านกฎ 5 (กฎ 22)
  - `GET /affiliate/me/payee` → `{ payee: { account_type, first_name, last_name, tax_id_last4, phone, contact_email, address: { address_line, subdistrict, district, province, postal_code, manual },
    documents: { id_card: { mime, uploaded_at } | null, bank_book: … | null }, bank: { bank_code, bank_label, account_name, account_last4 }, terms_accepted_at, terms_version,
    verification: { status, rejection_reason } }, terms_current_version, missing: string[], ready_for_withdrawal: boolean }` (ไม่มีแถว (affiliate เดิม) → `payee: null`, `missing` เต็ม;
    ไม่คืน `terms_ip`/`terms_user_agent`)
  - `POST /affiliate/me/payee` body (`.strict()`): `{ account_type?, first_name?, last_name?, tax_id?, phone?, contact_email?, address?, bank?, accept_terms_version?, terms_ip?, terms_user_agent? }`
    (รูป `address`/`bank` เดียวกับสมัคร; แต่ละก้อนแทนที่ทั้งก้อน) → response รูปเดียวกับ GET
  - `POST /affiliate/me/payee/documents/:kind` (`kind` ∈ `id_card` | `bank_book`) body `{ content_base64: string }` (`bodyParser.sizeLimit: "14mb"` — ADR-052 D2) → `{ document: { kind, mime, uploaded_at } }`
  - `GET /affiliate/me/withdrawable` (spec 12): `payout_ready` = กฎ 8; เพิ่ม `payee_missing: string[]`
  - **ไม่มี route ค้นที่อยู่** — ค้นใน browser (กฎ 15, ADR-053)
- admin (auth admin เดิม):
  - `GET /admin/affiliate/affiliates/:id/payee` → `{ payee, missing, updated_at }` — `payee` = รูปของ portal แต่ `bank` มี `account_number` **เต็ม** (แอดมินโอนเองทาง manual — กฎ 13) แทน
    `account_last4`, เลขผู้เสียภาษีเฉพาะ `tax_id_last4`, มี `terms_ip`, `terms_user_agent`, และใน `verification` มี `verified_at`, `verified_by`, `submitted_at`; ไม่มีแถว → `{ payee: null, missing: [...], updated_at: null }`
  - `GET /admin/affiliate/affiliates/:id/payee/documents/:kind` → stream ไฟล์ (กฎ 14) / 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`
  - `POST /admin/affiliate/affiliates/:id/payee/verify` body `{ expected_updated_at: string (ISO มี offset) }` · `/reject` body `{ expected_updated_at, reason: string (trim 1–500) }` → `{ payee, missing, updated_at }`
  - `POST /admin/affiliate/affiliates/:id`: `payout_info` ใน body → 400 `invalid_data` (strict — กฎ 22); `GET /admin/affiliate/affiliates[/:id]` ไม่มี key `payout_info`
  - ไม่มี route ให้แอดมินเขียน profile (คำตัดสินข้อ 11)
- error code ใหม่ (`modules/affiliate/errors.ts`, ADR-028): 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`, `AFFILIATE_PAYEE_INVALID` (message บอกชื่อ field ไม่มีค่า), `AFFILIATE_PAYEE_ADDRESS_INVALID`,
  `AFFILIATE_PAYEE_TERMS_REQUIRED`, `AFFILIATE_PAYEE_DOCUMENT_INVALID`, `AFFILIATE_PAYEE_INCOMPLETE`, 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`,
  409 (`type: conflict`) `AFFILIATE_PAYEE_LOCKED`, `AFFILIATE_PAYEE_CHANGED`; ถอนเมื่อไม่พร้อมใช้ code เดิม `AFFILIATE_PAYOUT_INFO_REQUIRED` (spec 12 กฎ 5, 9)

## Admin UI (widgets/pages) and Storefront pages
- Storefront (portal, ข้อความไทยตรงในโค้ด ADR-014; หาด้วย testid; ฟอร์ม react-hook-form + `zod/mini` schema เดียว client/server — ADR-043, spec 09 กฎ 109):
  - **หน้าสมัคร `/[cc]/affiliate/register` (ใหม่ — ต้องมี JavaScript, คำตัดสินข้อ 21)** หัวข้อ "สมัครสมาชิกโปรแกรม KhumKha Affiliate"; `<noscript>` ก่อนช่องแรกของฟอร์ม:
    `<p data-testid="affiliate-register-js-required">ต้องเปิด JavaScript เพื่อสมัคร</p>` (ฟอร์มยัง render ได้ ไม่ต้องซ่อน — ไม่ progressive จึงส่ง `method="post"` ตาม spec 09 กฎ 109);
    หน้า login เดิมเหลือฟอร์มเข้าสู่ระบบ (ไม่มี JS ใช้ได้เหมือนเดิม) + ลิงก์ `affiliate-register-link` (`<a href>` — เปิดได้แม้ไม่มี JS)
    (ฟอร์มสมัครเดิมใน `auth-forms` ย้ายมา — testid เดิม `affiliate-register-*` ของช่องที่คงอยู่ใช้ต่อ) ฟอร์ม `affiliate-register-form` แบ่ง `Card` ตามต้นแบบ — **ทุกช่องบังคับ** (กฎ 2, 19):
    บัญชีเข้าใช้งาน (อีเมล, รหัสผ่าน, รหัสแนะนำ — เดิม) · ประเภทบัญชี `RadioGroup` `affiliate-payee-account-type` (บุคคลธรรมดา เลือกไว้ / นิติบุคคล disabled + "เร็วๆ นี้") ·
    ข้อมูลส่วนตัว (หัวข้อ "ตามบัตรประชาชน") "ชื่อ" `affiliate-payee-first-name`, "นามสกุล" `affiliate-payee-last-name`, "เลขประจำตัวผู้เสียภาษี (เลขบัตรประชาชน)" `affiliate-payee-tax-id` ·
    ที่อยู่ตามบัตรประชาชน (component `PayeeAddressFields` — กฎ 15) · ข้อมูลติดต่อ `affiliate-payee-phone` (`Input` ช่องเดียว กรอก `0XXXXXXXXX` — ~~`InputGroup` prefix "+66"~~ ตัดออกตามคำตัดสินข้อ 22), `affiliate-payee-email` (ว่างเริ่มต้น) ·
    บัญชีธนาคาร (component `PayeeBankFields`): `affiliate-payee-bank-account-name`, `Select` `affiliate-payee-bank-code` (ตัวเลือกจาก props ที่หน้าโหลดจาก `GET /store/affiliate/banks` — ไม่ copy ค่าคงที่),
    `affiliate-payee-bank-account-number` · เอกสาร (component `PayeeDocumentFields`): `affiliate-payee-id-card-file` (`accept="image/jpeg,image/png,application/pdf"` + คำแนะนำ `affiliate-payee-id-card-hint` ตามกฎ 6: "อัปโหลดเฉพาะด้านหน้าบัตร
    ถ่ายให้เห็นข้อมูลชัดเจน และปิดทับช่องศาสนาก่อนถ่าย"),
    `affiliate-payee-bank-book-file`, สถานะ `affiliate-payee-{id-card,bank-book}-status` · `Checkbox` `affiliate-payee-terms` + ลิงก์ `affiliate-payee-terms-link` (`/affiliate/terms`, แท็บใหม่) ·
    ปุ่ม `affiliate-register-submit` (เดิม), error `affiliate-register-error` (เดิม) — ขั้นตอนส่งตามกฎ 6
  - `PayeeAddressFields` (กฎ 4, 15, 24): `Input` `affiliate-payee-address-line` ("ที่อยู่" — บ้านเลขที่/หมู่บ้าน/ซอย/อาคาร) + **Combobox ตัวเดียว** `affiliate-payee-address-search`
    (Popover + Command ของ shadcn, `shouldFilter={false}`; placeholder "พิมพ์ตำบล อำเภอ จังหวัด หรือรหัสไปรษณีย์"; รายการ `affiliate-payee-address-option` แสดง "ตำบล › อำเภอ › จังหวัด › รหัส") →
    เลือกแล้วเติม 4 ช่องอ่านอย่างเดียว `affiliate-payee-{subdistrict,district,province,postal-code}`; แก้ = ค้นเลือกใหม่ (แทนทั้งชุด) หรือปุ่มล้าง `affiliate-payee-address-clear`;
    กำลังโหลดข้อมูลครั้งแรก `affiliate-payee-address-loading`; โหลดล้ม `affiliate-payee-address-load-error`; ลิงก์ `affiliate-payee-address-manual` "ไม่พบที่อยู่ของฉัน" → 4 ช่องเป็นช่องกรอกเอง
    (testid เดิม) + ข้อความ "แอดมินจะตรวจที่อยู่กับรูปบัตรประชาชน"; error ของชุดที่อยู่ (รวม `AFFILIATE_PAYEE_ADDRESS_INVALID` จาก server) แสดงใต้ช่องค้นหา `affiliate-payee-address-error`
  - สมัครด้วย LINE (`/affiliate/line/complete`, `line-register-form` — **KYC-6b1**): ช่องชุดเดียวกัน (component ร่วม) — ไม่มีอีเมล/รหัสผ่านบัญชี (identity มีอีเมลแล้ว);
    "ชื่อ"/"นามสกุล" ว่างเริ่มต้น (ไม่ prefill ชื่อ LINE — ต้องเป็นชื่อตามบัตร กฎ 2); ไม่มี `<noscript>` (ล็อกอินด้วย LINE ต้องมี JS อยู่แล้ว — spec 11 Out of scope);
    ช่องไฟล์ + ขั้นอัปหลังสมัครเหมือนหน้าสมัคร (ตรวจฝั่ง client ใน 6b1, อัปจริงใน KYC-6c1)
  - **หน้าโปรไฟล์ `/[cc]/affiliate/profile` (เดิม)** ส่วนแก้ไข `affiliate-payee-form` (component เดียวกับหน้าสมัคร ไม่มีส่วนบัญชีเข้าใช้งานและไม่มีช่องไฟล์) + ส่วนเอกสาร: ฟอร์มละไฟล์
    `affiliate-payee-{id-card,bank-book}-upload-form` (ทำงานได้แม้ไม่มี JavaScript — กฎ 6) + สถานะการตรวจ `affiliate-payee-verification` (รอตรวจ / ตรวจแล้ว / ไม่ผ่าน + เหตุผล) +
    รายการที่ยังขาด `affiliate-payee-missing`; ปุ่ม `affiliate-payee-submit`, `affiliate-payee-saved`, `affiliate-payee-error`; แถว "ข้อมูลรับเงิน" (`affiliate-payout-info-status`) เปลี่ยนเป็นสรุปจาก `missing`/การตรวจ
  - หน้า `/[cc]/affiliate/terms` (ใหม่, สาธารณะ): หัวข้อ + เนื้อหา placeholder + `affiliate-terms-version` = `AFFILIATE_TERMS_VERSION` (อ่านจาก `GET /store/affiliate/terms-version` — ไม่ซ้ำค่าคงที่)
  - ท้ายฟอร์มสมัครและหน้าโปรไฟล์: attribution ข้อมูลที่อยู่ `affiliate-payee-address-attribution` (ADR-053 D3 — CC-BY-4.0)
  - layout ของ portal: กฎ 19; การ์ดถอน (spec 12 `withdraw-card`): notice เหตุข้อมูลรับเงินเป็น "กรุณากรอกข้อมูลผู้รับเงินให้ครบและรอแอดมินตรวจก่อนถอน" + ลิงก์ `affiliate-withdraw-payee-link` ไป `/affiliate/profile`
  - `next.config`: `experimental.serverActions.bodySizeLimit = "11mb"` และ `experimental.proxyClientMaxBodySize = "11mb"` (ADR-052 D2; builder ยืนยันชื่อ option กับ Next ที่ pin)
- Admin (`src/admin/`, ภาษาผ่าน i18n `ecom-affiliate` en/th — ADR-031):
  - ตาราง Affiliates: menuitem "Payee profile" ใน `ActionMenu` เดิมของแถว → `Drawer` แบบ state (`affiliate-payee-drawer`) **อ่านอย่างเดียว**: `SectionRow` ทุก field (เลขผู้เสียภาษี mask,
    เลขบัญชีเต็ม + ชื่อธนาคาร, เวลา/ip/user agent ที่ยอมรับข้อตกลง), ป้าย `affiliate-payee-address-manual` เมื่อ `manual` (ข้อความ i18n "Entered manually — check against ID card"), รายการที่ขาด,
    ปุ่ม `affiliate-payee-document-id-card` / `affiliate-payee-document-bank-book` เปิดไฟล์ในแท็บใหม่ (route stream — cookie admin) หรือ "Not uploaded" (KYC-7a)
  - (KYC-7b2) ปุ่ม Verify (`usePrompt`) / Reject (`Prompt` + เหตุผล `affiliate-payee-reject-reason`) ใน footer ของ drawer ส่ง `expected_updated_at` ของข้อมูลที่แสดง,
    409/400 → toast i18n แล้ว refetch drawer + ตาราง; กันกดซ้ำ `createSingleFlight`; ป้าย "Pending review" ในตาราง Affiliates (~~`payee_verification_status` ที่ `GET /admin/affiliate/affiliates`
    แนบให้เฉพาะชุด field เริ่มต้น~~ → KYC-10b (review #930 nit 1, session หลัก 2026-12-21): ตารางขอ `fields=+payee_profile.verification_status` ผ่าน relation ภายใน module — AC-448) — `StatusBadge` `affiliate-payee-verification` + แถวเวลาแก้ล่าสุด/เวลาตรวจ ทำแล้วใน KYC-7a (ปรับถ้อยคำตาม review #923 — builder KYC-7b2)
  - (KYC-10a) ลบ drawer ข้อมูลรับเงินเดิม (`payout-info-drawer.tsx`) + menuitem ของมัน + `lib/affiliate-account.ts` ส่วน `payout_info` + i18n key ที่ไม่ใช้

## Business rules (numbered, testable)
1. ประเภทบัญชี: ไม่ส่ง = `individual`; `business` → 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED` และไม่เขียนใดๆ; ตรรกะที่ต่างตามประเภท (ความครบ — กฎ 7, mapping Xendit — กฎ 10)
   เป็น `switch (account_type)` ที่เดียวต่อเรื่อง (ADR-051 D3)
2. ช่องข้อความทั้งหมดบังคับ (Q-KYC-9): `first_name`, `last_name` (trim, ช่องละ 1–50 code point — เพดาน `given_name`/`surname` ของ Xendit; ห้ามมีตัวเลข),
   `phone` (รับ `0XXXXXXXXX`/`XXXXXXXXX`/`+66XXXXXXXXX` ตัด `-`/ช่องว่าง → เก็บ `+66` + 8–9 หลักที่ไม่ขึ้นต้น 0), `contact_email` (รูปแบบอีเมล ≤ 254; ไม่มีค่าเริ่มต้น), `tax_id` (กฎ 3),
   `address` (กฎ 4), `bank` (กฎ 5) และยอมรับข้อตกลง (กฎ 16) — ผิด/ขาด → 400 `AFFILIATE_PAYEE_INVALID` (ที่อยู่ → กฎ 4, terms → กฎ 16) ไม่เขียนใดๆ ·
   แก้ภายหลัง (`POST /affiliate/me/payee`): field ที่ไม่ส่ง = คงเดิม, ส่ง `null` กับ field ใด → 400 · ยังไม่มีแถว (affiliate เดิม/สมัครด้วย body เดิม — กฎ 18a): POST แรกต้องมีทุกช่องข้างบน +
   `accept_terms_version` ปัจจุบัน ไม่งั้น 400 และไม่มีแถว (helper ของ test สร้างแถวผ่าน route นี้)
3. `tax_id`: ตัด `-`/ช่องว่าง → 13 หลัก + check digit (`isThaiNationalId` เดิมของ `payout-info.ts`) สำหรับ `individual` ไม่งั้น 400 `AFFILIATE_PAYEE_INVALID`
4. ที่อยู่ = ก้อนเดียว `address`: `address_line` trim 1–255 code point; `subdistrict`, `district`, `province` แต่ละช่อง trim 1–100 code point (NFC); `postal_code` = 5 หลัก ·
   **ค่าที่เก็บ = `name_th` ของแถวใน dataset ตรงตัว** ยกเว้นอำเภอของกรุงเทพมหานครที่ตัดคำว่า "เขต" ที่ต้นชื่อออก (dataset ของกรุงเทพฯ มี "เขต" นำหน้า ต่างจังหวัดไม่มี) — ฟังก์ชัน `toStoredArea(row)` ของ wrapper;
   **ไม่ตัดคำนำหน้าแบบกว้าง** (เช่นตำบล "จ.ป.ร." อ.กระบุรี จ.ระนอง ต้องคงเดิม) · `manual` ไม่ส่ง/false → `await isValidThaiAddress(subdistrict, district, province, postal_code)` ของ wrapper backend
   ใช้ `match()` ของ `@geothai/core` (ไม่สนคำนำหน้า, รับ postal code) แล้วต้องได้แถวที่ `toStoredArea(row)` เท่ากับค่าที่ส่งมาทั้ง 3 ชื่อ และรหัสอยู่ในรหัสของแถวนั้น ไม่งั้น
   400 `AFFILIATE_PAYEE_ADDRESS_INVALID` (ไม่บันทึกบางส่วน) · `manual: true` → ตรวจแค่รูปแบบข้างบน, เก็บ `address_manual = true` (กฎ 24) · ที่อยู่ที่บันทึกแล้ว**ไม่ตรวจซ้ำ**
   (dataset เปลี่ยนภายหลังไม่ทำให้ `missing` มี `address` — กฎ 23) · ไม่มีโค้ดใดนอก wrapper import `@geothai/core` · wrapper backend โหลดด้วย `await import("@geothai/core")` แบบ cache promise
   (backend `"module": "Node16"` — static import ของ package ESM-only ได้ TS1479) จึง `isValidThaiAddress` เป็น **async**; jest unit เพิ่ม `@geothai` ใน `transformIgnorePatterns` แบบที่ OPS-47 ทำ
5. บัญชีธนาคาร = ก้อนเดียว `bank` เก็บใน profile (`bank_code`, `bank_account_number`, `bank_account_name`) แทนที่ทั้งก้อน: `bank_code` ∈ `XENDIT_TH_BANK_CODES`, `account_number` ตัด `-`/ช่องว่างแล้ว
   10–12 หลัก, `account_name` trim 1–255 code point (กฎเดียวกับ spec 12 กฎ 7/41 — ใช้ฟังก์ชันเดิม) ไม่งั้น 400 `AFFILIATE_PAYEE_INVALID`; ชื่อธนาคารไม่เก็บ (อ่านจาก `banks.ts`)
6. เอกสาร: ขนาดหลัง decode base64 1–10,485,760 ไบต์ และ magic bytes เป็น JPEG/PNG/PDF (ADR-052 D2) ไม่งั้น 400 `AFFILIATE_PAYEE_DOCUMENT_INVALID` (ไม่มีไฟล์ถูกเก็บ);
   upload `access: "private"`, filename **ไม่มี `/`**: `affiliate-kyc-<affiliate_id>-<kind>.<jpg|png|pdf>` (`file-local` 2.23.1 เลือกโฟลเดอร์ private ด้วย `fileKey.startsWith("private-")`; ไม่ใช้ชื่อจาก client);
   response/DB ไม่มี URL; อัปโหลดใหม่แทนที่ไฟล์เดิม (ลบหลังบันทึก) ·
   **PDPA (ADR-052 D5)**: ขอ**เฉพาะด้านหน้า**บัตรประชาชน (ไม่ขอด้านหลังที่มี laser code) และแนะนำให้**ปิดทับช่องศาสนา** (ข้อมูลอ่อนไหว PDPA ม.26) ก่อนถ่าย — ข้อความ
   `affiliate-payee-id-card-hint` ใต้ช่องไฟล์ทั้งหน้าสมัครและโปรไฟล์; แอดมินไม่ปฏิเสธเพราะเห็นศาสนา (ระบบไม่ตรวจภาพ) ·
   **หน้าสมัคร** (ต้องมี JavaScript): client ตรวจว่าเลือกไฟล์ครบสองใบ (ชนิด/ขนาด) ก่อนส่ง → สมัคร (`POST /affiliate/register`) → ได้ session portal → อัปโหลดทีละไฟล์ผ่าน server action
   (ปุ่มส่งแสดงสถานะ "กำลังอัปโหลดเอกสาร…") → สำเร็จทั้งสอง = เข้า portal; อัปโหลดใดล้ม = บัญชีถูกสร้างแล้ว → ไปหน้าโปรไฟล์พร้อม notice `affiliate-payee-document-retry`
   "สมัครสำเร็จ แต่อัปโหลดเอกสารไม่สำเร็จ กรุณาอัปโหลดอีกครั้ง" (guard กฎ 19 บังคับให้ทำต่อ) ·
   ~~ไม่มี JS: หน้าสมัครส่งข้อมูลอื่นได้ (ช่องไฟล์ถูกข้าม) แล้ว guard พาไปหน้าโปรไฟล์~~ → **แก้ 2026-12-20 (คำตัดสินข้อ 21, Q-KYC-18)**: ไม่มี JS = **สมัครไม่ได้** —
   หน้าแสดง `<noscript>` `affiliate-register-js-required` "ต้องเปิด JavaScript เพื่อสมัคร"; ฟอร์มไม่ progressive (spec 09 กฎ 109/110f — ส่งแบบไม่มี JS ได้หน้าเดิม 200 ไม่มีค่าใน URL
   และไม่มี affiliate ถูกสร้าง); **login ไม่มี JS คงเดิม** (spec 09 กฎ 110 ส่วน login) ·
   **หน้าโปรไฟล์**: ฟอร์มละไฟล์ `<form action={serverAction}>` + `<input type="file" name="file">` (progressive — ทำงานได้แม้ไม่มี JS)
7. ความครบ (`missing` — ลำดับคงที่): `account_type`, `name`, `tax_id`, `phone`, `email`, `terms`, `address`, `id_card_document`, `bank_account`, `bank_book_document`, `verification`
   (`verification_status ≠ verified`) · ไม่มีแถว = ทุกรหัส · `account_type = business` (แก้ DB ตรง) → `account_type`; `bank_account` = ก้อน `bank` ไม่ผ่านกฎ 5 (แถวที่แก้ DB ตรง/รหัสธนาคารถูกถอด);
   `terms_version` ไม่ตรงปัจจุบัน → `terms` (กฎ 16); `address` = ช่องใดว่าง (ไม่ตรวจกับ dataset — กฎ 4) · `ready_for_withdrawal` = `missing` ว่าง
8. ประตูการถอน (spec 12 กฎ 5, 9, 40, 42): `GET /affiliate/me/withdrawable` `payout_ready = missing ว่าง`, `payee_missing = missing`; `POST /affiliate/me/withdrawals` (ตำแหน่งเดียวกับการตรวจ
   `payout_info` เดิมของ spec 12 กฎ 5) และ approve (spec 12 กฎ 9 — เมื่อ `destination` ยังว่าง) ไม่พร้อม → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`; approve ที่ `destination` มีแล้วไม่ตรวจ profile
   (snapshot — กฎ 9); ทาง manual (spec 05) ตรวจตามกฎ 25 (Q-KYC-15 = ต้อง verified)
9. snapshot ผู้รับ: ครั้งแรกที่อนุมัติ `destination` = บัญชีจาก profile (spec 12 กฎ 42) + `recipient` ตามกฎ 10 ณ ตอนนั้น (ใต้สอง lock) และไม่ถูกเขียนทับ (spec 12 กฎ 8)
10. mapping ไป Xendit (`toXenditPayoutRequest` ที่เดียว — spec 12 กฎ 11): `recipient.type` จาก `destination.recipient.type`; `given_name` = `first_name`, `surname` = `last_name`
    (**เลิกแยกจาก `account_name`**); `account_holder_name` = `bank_account_name`; `address` = `{ street_line_1: address_line, street_line_2: "<แขวง|ตำบล><subdistrict>",
    city: "<เขต|อำเภอ><district>", province_state: province, postal_code, country: "TH" }` (ต่อกันไม่มีช่องว่าง เช่น "เขตพระนคร") — คำนำหน้า "แขวง"/"เขต" เมื่อ `province` = "กรุงเทพมหานคร" ไม่งั้น "ตำบล"/"อำเภอ"
    (ภาษาไทยทั้งหมด — Xendit probe 2026-12-20 รับแล้ว; ทุกค่า ≤ 255 ตาม maxLength โดยกฎ 4); ไม่ส่ง `details` (ADR-051 D4);
    `destination` ไม่มี `recipient` หรือ `address.city`/`street_line_1` ว่าง → throw `invalid_request` ก่อนยิง (ถาวร — spec 12 กฎ 11)
11. ล็อกการแก้: ขณะ affiliate มี payout `xendit` สถานะ `requested` หรือ `processing` → `POST /affiliate/me/payee` และอัปโหลดเอกสาร → 409 `AFFILIATE_PAYEE_LOCKED` (ไม่เขียนใดๆ);
    ตรวจใต้ lock `affiliate-payout:<affiliate_id>` ตัวเดียวกับคำขอถอน (spec 12)
12. สิทธิ์ตามสถานะ affiliate (spec 05 Q6 — ทำใน KYC-3): `pending` และ `active` อ่าน/เขียน `/affiliate/me/payee*`; `suspended` อ่านได้ เขียน → 403; affiliate เห็นแค่ข้อมูลของตัวเอง (ไม่มี id ใน path)
13. PII: response ของ portal ไม่มี `tax_id` เต็ม (`tax_id_last4`), ไม่มีเลขบัญชีเต็ม (`account_last4`), ไม่มี file id/URL, ไม่มี `terms_ip`/`terms_user_agent`; admin: `tax_id` mask 4 ตัวท้าย,
    เลขบัญชีเต็มเฉพาะ `GET /admin/affiliate/affiliates/:id/payee` (ทาง manual) — response admin ของ payout ยัง mask ตาม spec 12 กฎ 17 ·
    ไม่มีค่าใดของ profile/เอกสาร (รวม base64, file key, ip, user agent) ใน log, ops alert, error message — `redactPii` ครอบทุก field PII ของ profile + key ของ body: เดิมมี `first_name`, `last_name`, `phone`, `province`, `postal_code`;
    เพิ่ม (KYC-2, review #908) `tax_id`, `contact_email`, `address_line`, `subdistrict`, `district`, `bank_account_number`, `bank_account_name`, `account_number`, `account_name`
    (key `name` ไม่ครอบ `*_name` เพราะ lookbehind), `id_card_file_id`, `bank_book_file_id`, `content_base64`, `terms_ip`, `terms_user_agent`; evidence ใช้ข้อมูลปลอม (เลขที่ผ่าน checksum สร้างใน test, รูปสังเคราะห์) และไม่แสดง ip จริง
14. stream เอกสารของแอดมิน: `Content-Type` = mime ที่เก็บ, `Content-Disposition: inline; filename="<kind>.<ext>"`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`;
    ไม่มีไฟล์ → 404 `AFFILIATE_PAYEE_DOCUMENT_NOT_FOUND`; portal ไม่มี route ดาวน์โหลด
15. ค้นที่อยู่ (ADR-053 — ทั้งหมดใน browser ไม่มี request ไป backend/ภายนอก): wrapper storefront `searchThaiAddress(q)` เป็นที่เดียวที่ import `@geothai/core` ฝั่ง storefront และโหลดด้วย
    `import()` เท่านั้น (ไม่อยู่ใน bundle แรกของหน้าใด; ไม่ import `@geothai/core/abolished`) · การโหลด (ADR-053 D4): (1) **prefetch ตอน idle** — หน้าที่มี `PayeeAddressFields` (สมัคร, LINE complete,
    โปรไฟล์) เรียก `preloadThaiAddress()` หลัง mount ผ่าน `requestIdleCallback` (ไม่มี → `setTimeout` 1 วิ) (2) focus/เปิด Combobox ขณะยังโหลดไม่เสร็จ → รอ promise เดียวกัน (ไม่ import ซ้ำ) พร้อม loading
    (3) chunk มี content hash ใน `/_next/static/chunks/` ซึ่ง Next ตั้ง `Cache-Control: public, max-age=31536000, immutable` เอง (ทับใน `next.config` ไม่ได้) → ดาวน์โหลดครั้งเดียวต่อเวอร์ชัน;
    CDN/reverse proxy หน้า storefront ต้องไม่ทับ header นี้ (KYC-8) (4) ไม่ทำ service worker (5) หน้าที่ไม่มีฟอร์มที่อยู่ไม่โหลด chunk ข้อมูลที่อยู่ ·
    (a) เริ่มค้นเมื่อมีตัวเลข ≥ 1 ตัว หรือมีอักษรไทย ≥ 2 ตัว (หลัง normalize); ไม่ debounce (ค้นใน memory)
    (b) normalize **เฉพาะข้อความที่ผู้ใช้พิมพ์** (ไม่ใช่ค่าที่เก็บ): NFC, ตัดคำนำหน้า `ต.`/`ตำบล`/`แขวง`/`อ.`/`อำเภอ`/`เขต`/`จ.`/`จังหวัด` ที่ต้นแต่ละคำ และช่องว่างซ้ำ;
        แยกคำด้วยช่องว่าง — **ทุกคำต้องตรง** (AND) โดยแต่ละคำตรงช่องใดก็ได้ (ตำบล/อำเภอ/จังหวัด/รหัส) เช่น "บางรัก กรุงเทพ", "หนองบัว 40"; ชื่อในข้อมูลเทียบแบบ "มีคำอยู่ข้างใน"
        จึงพิมพ์ "จ.ป.ร." ยังพบตำบล "จ.ป.ร." (คำค้นกลายเป็น "ป.ร." ซึ่งอยู่ในชื่อ); ค้นเองไม่ใช้ `search()` ของ library เพราะไม่มีแถวต่อรหัสไปรษณีย์และไม่ AND หลายคำ (ADR-053 D2)
    (c) อันดับ (คำแรกเป็นตัวตัดสิน แล้วเรียงตามชื่อตำบล `localeCompare("th")`): รหัสไปรษณีย์ตรงทั้งหมด > ตำบลขึ้นต้นด้วยคำ > อำเภอขึ้นต้น > จังหวัดขึ้นต้น > มีคำอยู่ข้างใน; คืน ≤ 20 รายการ
    (d) ตำบลที่มีหลายรหัสไปรษณีย์ = หนึ่งรายการต่อรหัส (ไม่เดารหัสให้)
    (e) โหลด chunk ล้ม → `affiliate-payee-address-load-error` "โหลดรายการที่อยู่ไม่สำเร็จ" + ปุ่มลองใหม่; ลิงก์ "ไม่พบที่อยู่ของฉัน" ยังใช้ได้
    (f) validate ฝั่ง client (zod): ต้องเลือกจากรายการ (หรือโหมดกรอกเอง) ครบ 4 ช่อง; server ตรวจตามกฎ 4 — error แสดงใต้ช่องค้นหา ข้อมูลอื่นในฟอร์มคงอยู่
    (g) รายการที่เลือกให้ค่า 4 ช่องเป็น `toStoredArea(row)` (กฎ 4); `toStoredArea` มีสองสำเนา (wrapper backend + storefront — คนละ app ไม่มี package ร่วม; ADR-053 D2) ตรึงด้วยตารางกรณีเดียว
        `tools/thai-address/stored-area-cases.json` (เช่น "เขตพระนคร" กรุงเทพฯ → "พระนคร", "จ.ป.ร." คงเดิม) ที่ unit ของทั้งสอง app อ่าน; การค้น/จัดอันดับมีที่เดียว (storefront)
16. ข้อตกลง: ค่าคงที่ `AFFILIATE_TERMS_VERSION` ใน backend (`GET /affiliate/me/payee` คืน `terms_current_version`; หน้า terms และหน้าสมัครอ่านจาก route สาธารณะ `GET /store/affiliate/terms-version`
    — กำหนดแล้ว 2026-12-20: KYC-6b0, AC-442; เดิมให้เลือก build-time ได้); `accept_terms_version` ต้องเท่าค่าปัจจุบัน (ค่าอื่น → 400 `AFFILIATE_PAYEE_TERMS_REQUIRED`) → บันทึก `terms_version`, `terms_accepted_at = now`,
    `terms_ip`, `terms_user_agent` (แบบ Stripe `tos_acceptance`) — ip/user agent มาจาก server action ของ storefront ที่อ่าน header ของ request ของผู้ใช้ แล้วส่งเป็น field ใน body;
    **ip = header `CF-Connecting-IP` เท่านั้น** (Q-KYC-16 = Cloudflare Proxied — Cloudflare ตั้งค่านี้เองทับค่าที่ client ส่ง) ไม่มี header (dev/CI/เรียกตรง) → ไม่ส่ง = `terms_ip` เป็น `null`;
    **ไม่ใช้ `x-forwarded-for`** (client ปลอมได้) — อ่านที่ helper เดียวของ storefront; ความถูกต้องขึ้นกับเงื่อนไข ops: origin ของ storefront รับ request ผ่าน Cloudflare เท่านั้น
    (Cloudflare Tunnel หรือ firewall allowlist IP ของ Cloudflare — ไม่งั้นยิงตรงที่ origin แล้วปลอม header ได้) ซึ่งอยู่ใน `production.md` + Go-live checklist (KYC-8); ยังเป็นหลักฐานประกอบ
    (ผู้เรียก API ตรงด้วย token ของตัวเองใส่ค่าใน body เองได้) ไม่ใช้ตัดสินสิทธิ์; user agent = header `user-agent` ตัดที่ 512; backend ตรวจ ip ด้วย `net.isIP` (ผิด → 400) และ user agent ≤ 512
    — ส่ง `terms_*` โดยไม่มี `accept_terms_version` → 400; version เปลี่ยน → `missing` มี `terms` จนยอมรับใหม่ในหน้าโปรไฟล์ (Q-KYC-13 = ก)
17. ที่เก็บไฟล์ (ADR-052 D1 — ปิด Q-KYC-14): File Module ตัวหลักมี provider ตัวเดียวเลือกตาม env ใน `src/lib/infra-modules.ts`:
    (a) ตั้ง `S3_BUCKET` → **provider ของเรา `r2-file`** (`src/modules/r2-file/`, `extends AbstractFileProviderService`, `ModuleProvider(Modules.FILE, …)`) แทน `file-s3`; implement `upload`, `delete`,
        `getPresignedDownloadUrl`, `getDownloadStream`, `getAsBuffer`, `getUploadStream`, `getPresignedUploadUrl` (import CSV ของ dashboard ใช้ presigned upload)
    (b) เลือก bucket: `access === "public"` → bucket public (`S3_BUCKET`); `"private"`/ไม่ส่ง → bucket private (`KYC_S3_BUCKET`) และ key **ขึ้นต้น `private/`**; key public ไม่ขึ้นต้น `private/`
        (filename ที่ขึ้นต้นด้วยค่านี้ถูกตัดตอน public upload); `delete`/`getPresignedDownloadUrl`/`getDownloadStream`/`getAsBuffer` เลือก bucket จาก prefix ของ `fileKey`; path traversal ถูกตัด
    (c) URL: public = `S3_FILE_URL` + key; private **ไม่มี URL สาธารณะ** — `upload` และ `getPresignedDownloadUrl` คืน presigned GET ของ bucket private อายุสั้น (ค่าเริ่มต้น 1 ชม.) ไม่ขึ้นต้นด้วย `S3_FILE_URL`
    (d) R2: `endpoint` จาก `S3_ENDPOINT` (`https://<account_id>.r2.cloudflarestorage.com`), `region` `S3_REGION` (`auto`), **ไม่ส่ง ACL**; `Cache-Control` public `public, max-age=31536000`, private `private, no-store`;
        `delete` ที่ R2 ล้ม → throw (ไม่กลืนแบบ `file-s3`)
    (e) env (ชื่อเท่านั้น): `S3_*` เดิม (bucket public) + `KYC_S3_BUCKET` (บังคับเมื่อตั้ง `S3_BUCKET` — ไม่ตั้ง → `checkBootEnv` throw ทุก env) + `KYC_S3_ACCESS_KEY_ID`/`KYC_S3_SECRET_ACCESS_KEY`
        (ไม่บังคับ; ไม่ตั้ง = ใช้ credential ของ `S3_*` — ops เลือก token เดียวสองสิทธิ์หรือแยก); `NODE_ENV=production` ไม่ตั้ง `S3_BUCKET` → `check:go-live` FAIL
    (f) ไม่ตั้ง `S3_BUCKET` (dev/CI) → `@medusajs/medusa/file-local` พร้อม `private_upload_dir` นอก `static` (เช่น `<cwd>/private-uploads`, `.gitignore`) — ไม่ลงทะเบียนสอง provider พร้อมกัน
    (g) dependency ตรงใหม่ของ backend: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@aws-sdk/lib-storage` pin ตรงตัวเท่าที่ lockfile resolve ให้ `@medusajs/file-s3` 2.23.1
    (h) ผลต่อ core: รูปสินค้า (`/admin/uploads` ส่ง `"public"`) → bucket public; export/import CSV (ไม่ส่ง access / presigned `access ?? "private"`) → bucket private + ดาวน์โหลดด้วย presigned URL
18. สมัคร (`POST /affiliate/register`): body ใหม่ตามหัวข้อ API — ตรวจตามกฎ 1–5, 16 + `code` (spec 05 กฎ 14, 45) ขาด/ผิด → 400 และไม่มีแถว `affiliate`/profile และ identity ไม่ถูกผูก
    (ตรวจทั้งหมดก่อนเขียน); `Affiliate.name` = `first_name + " " + last_name` ·
    **ช่วงเปลี่ยนผ่าน** กันไม่ให้ test/e2e เดิมที่สมัครด้วย `{ name, code }` แดงระหว่าง KYC-3 ถึง KYC-6b2:
    (a) ตั้งแต่ KYC-3: body เดิม `{ name, code }` ยังได้ 200 ตามพฤติกรรมเดิม (affiliate **ไม่มี** profile) และ body ใหม่; key ผสมสองรูป → 400; (b) KYC-6b: storefront ฟอร์ม emailpass ส่ง body ใหม่; **KYC-6b1**: ฟอร์ม LINE ส่ง body ใหม่ (ระหว่าง 6b ถึง 6b1 ฟอร์ม LINE ยังส่ง body เดิมได้ตาม (a));
    (c) **KYC-6b2**: ย้าย helper/test ทุกไฟล์ที่สมัคร affiliate ไป body ใหม่แล้วปิด body เดิม (`name` ใน body → 400 strict); (d) **KYC-6c2** (guard — หลัง KYC-6b2): helper ของ e2e/integration
    สร้าง affiliate ที่ profile ครบ**รวมเอกสารสองใบ** (`payee_complete = true`) เสมอ
19. บังคับกรอกครบ (Q-KYC-4 = ค, Q-KYC-9 = ทุกช่อง): `GET /affiliate/me` `payee_complete` = มีแถว profile และ `missing` ไม่มีรหัสอื่นนอกจาก `verification`; layout ของ portal: `false` → ทุกหน้าใต้
    `/affiliate/*` (ยกเว้น `profile`, `terms`, `login`, `register`, `line/*`) redirect ไป `/affiliate/profile` พร้อม notice `affiliate-payee-required` (affiliate เดิมกรอกครั้งแรกที่นี่);
    backend ไม่บล็อก route อ่าน (ข้อมูลของตัวเอง) — การถอนถูกกันด้วยกฎ 8 ·
    **วิธีทำ (KYC-6c2)**: guard เป็น `requirePortalAffiliate(countryCode)` ใน `lib/data/affiliate-portal.ts` เรียกใน**แต่ละหน้า**ที่ถูกกัน (`/affiliate`, `programs`, `earnings`, `payouts`) แทนการ
    redirect ใน `layout.tsx` — layout ของ App Router ไม่ render ใหม่ตอนเปลี่ยนหน้าแบบ client (เช่นกดแถบนำทางจากหน้าโปรไฟล์) จึงกันไม่ได้; Vitest static บังคับว่าทุก `page.tsx`
    ใต้ `/affiliate` อยู่ในรายการที่ถูกกันหรือข้อยกเว้นข้างบน (หน้าใหม่ต้องเลือกฝั่ง); notice แสดงเมื่อ `?payee=required` และ `payee_complete = false`
20. การตรวจของแอดมิน (Q-KYC-2 = ก): profile ใหม่/ทุกการเขียนของ affiliate (profile, `bank`, ที่อยู่, เอกสาร, ยอมรับข้อตกลงใหม่) → `verification_status = "pending_review"`, ล้าง `verified_at`/`verified_by`/
    `rejection_reason`, `submitted_at = now`; verify ได้เมื่อ `missing` (ไม่นับ `verification`) ว่าง และ `expected_updated_at` ตรง (ไม่งั้น 409 `AFFILIATE_PAYEE_CHANGED`); reject ต้องมีเหตุผล → portal แสดงเหตุผล;
    แก้หลัง reject → `pending_review` · แอดมินไม่มีทางเขียน profile/บัญชี (Q-KYC-11 = ข — กฎ 22)
21. mock `tools/xendit-mock`: `POST /v3/payouts` ที่ `recipient.address.city` หรือ `street_line_1` ว่าง/ไม่มี → 400 `API_VALIDATION_ERROR` พร้อม `errors` เป็น **array ของ string** (รูปแบบ XP-N16 #897)
    ที่ข้อความมีชื่อ path — ทำใน PR เดียวกับกฎ 10 (ไม่งั้นทุก flow ใน CI ล้ม)
22. ลบ `payout_info` (คำตัดสินข้อ 10, 11 — KYC-10a UI, KYC-10b backend): migration `alter table "affiliate" drop column "payout_info"` (+ `.snapshot-affiliate.json`); model ไม่มี field;
    validator admin ไม่มี key (ส่งมา → 400 strict); admin list/detail ไม่คืน key; `has_payout_info` (spec 05 กฎ 34) = profile มีก้อน `bank` ที่ผ่านกฎ 5;
    **ชื่อที่คงไว้โดยตั้งใจ** (session หลัก 2026-12-20 — ไม่ rename เพื่อลด churn): `has_payout_info`/`hasPayoutInfo`, `AFFILIATE_PAYOUT_INFO_REQUIRED`/`payout_info_required`, notice reason `"payout_info"`
    ของ `withdraw-card` (testid `data-reason` เดิม), i18n admin `payouts.errors.payoutInfoRequired`/`payoutInfoLoad` (ข้อความ en/th เปลี่ยนเป็น "ให้ affiliate กรอกและรอตรวจ" — แอดมินแก้เองไม่ได้),
    ชื่อไฟล์ `modules/affiliate/utils/payout-info.ts`; ข้อมูลทดสอบในเครื่อง/CI ที่มี `payout_info` หายไปกับคอลัมน์ (ยังไม่ go-live — ไม่ย้ายค่า); payout ที่ `destination` snapshot แล้วไม่กระทบ
23. bump `@geothai/core`: (a) pin เวอร์ชันตรงตัวเดียวกันใน `apps/backend/package.json` และ `apps/storefront/package.json` (static test ตรวจว่าเท่ากัน) — bump พร้อมกันใน PR เดียว
    (b) PR ที่ bump รัน `tools/thai-address/compare-dataset.py` (task KYC-11 — ย้ายจาก scratchpad `xp-addr-scripts/tau_vs_official.py` ตอน bump ครั้งแรก; รับ path ของ dataset สองชุดเป็น argument,
    ไม่ดาวน์โหลดเอง) และแนบผลสรุป (จำนวนตำบล/แถวที่หาย/รหัสที่เปลี่ยน) ใน PR (c) runbook ใน `production.md`: SQL หา profile ที่ `address_manual = false` และชุดที่อยู่ไม่อยู่ใน dataset ใหม่ (script ที่ใช้ wrapper `isValidThaiAddress`
    รายงาน affiliate id เท่านั้น) — ที่อยู่ที่บันทึกแล้วยังใช้ได้ (กฎ 4) แอดมินแจ้ง affiliate ถ้าต้องแก้
24. ที่อยู่กรอกเอง (`address_manual = true` — owner เลือก ข): ข้ามการตรวจชุดฝั่ง server (กฎ 4) แต่ไม่ข้ามรูปแบบ; drawer ของแอดมินแสดงป้าย `affiliate-payee-address-manual`; verify ทำได้ตามกฎ 20
    (แอดมินเทียบกับรูปบัตรเอง — ไม่มี check ในระบบ); affiliate ค้นแล้วเลือกจากรายการภายหลัง → `address_manual = false`
25. ทาง manual ต้อง verified (Q-KYC-15 = ต้อง verified — KYC-12a): (a) `create-affiliate-payout` (`prepareAffiliatePayoutStep` ใน `workflows/affiliate/affiliate-payout.ts:34` — ใต้ lock
    `affiliate-payout:<affiliate_id>` เดิม) และ (b) `mark-affiliate-payout-paid` (`markAffiliatePayoutEntriesPaidStep` `:98` — ก่อนเขียนใดๆ) ตรวจ `getPayeeMissing` ของ affiliate ต้องว่าง (รวม `verified`)
    ไม่งั้น 400 `AFFILIATE_PAYOUT_INFO_REQUIRED` (code เดิมของทางถอน — admin มี toast `payouts.errors.payoutInfoRequired` อยู่แล้ว; message บอกรหัสใน `missing` ไม่มีค่าของผู้ใช้) และไม่สร้าง/ไม่เปลี่ยน payout/entry;
    (c) mark-paid ต้องถือ lock `affiliate-payout:<affiliate_id>` ก่อน `affiliate-payout-paid:<payout_id>` (ลำดับเดียวกับ cancel — `getAffiliatePayoutAffiliateStep` → สอง step แยก) เพื่อไม่ให้ affiliate แก้ profile
    (ถือ lock เดียวกัน — กฎ 11) ระหว่างตรวจ; (d) **ไม่มี override** ของแอดมิน (ไม่มี body/flag ข้าม); (e) `cancel` draft ไม่ตรวจ profile; (f) affiliate ที่มี draft manual อยู่แล้วแก้ profile ได้
    (กฎ 11 ล็อกเฉพาะ payout xendit `requested`/`processing`) → mark paid ได้เมื่อแอดมิน verify ใหม่
26. ระยะเก็บ (Q-KYC-6 — KYC-9; ตัวเลขรอนักบัญชียืนยัน ไม่ block): (a) **ข้อมูลภาษี** (ชื่อ, `tax_id`, ที่อยู่ใน profile, payout และ snapshot ภาษีของ spec 12 กฎ 43) **ไม่ลบอัตโนมัติ** — เก็บ ≥ 5 ปี
    หลังปิดบัญชีของปีที่จ่าย (พ.ร.บ.การบัญชี ม.14); (b) **รูปบัตร/รูปสมุดบัญชี** ลบอัตโนมัติเมื่อ affiliate "ยุติ" ครบ 365 วัน — **นิยาม "ยุติ"** = `affiliate.status = "suspended"` ต่อเนื่อง
    (นับจาก field ใหม่ `affiliate.suspended_at` ที่ตั้งตอนเปลี่ยนเป็น `suspended` และล้างเมื่อ reactivate — migration ใน KYC-9) หรือ affiliate ถูก soft-delete (นับจาก `deleted_at`) — และไม่มี payout ใดสถานะ
    `draft`/`requested`/`processing`; (c) job `affiliate-kyc-retention` (วันละครั้ง, ทีละรายการใต้ lock `affiliate-payout:<affiliate_id>`, ขอ lock ไม่ได้ → ข้ามรอบนี้) ลบไฟล์ด้วย `deleteFilesWorkflow` (provider
    throw เมื่อลบล้ม — กฎ 17d → ไม่ล้าง key แล้วลองรอบหน้า) แล้วล้าง `*_file_id`/`*_mime`/`*_uploaded_at` + ตั้ง `documents_purged_at` (field ใหม่ของ profile); (d) audit = log info
    `affiliate_kyc_documents_purged affiliate=<id> kinds=<id_card,bank_book>` (ไม่มี key/ชื่อ) + นับต่อรอบ; (e) reactivate หลังลบ → `missing` มีเอกสาร → guard กฎ 19 ให้อัปใหม่ + `pending_review`
27. คำนำหน้าเขตปกครองของที่อยู่กรอกเอง (KYC-N1 — review #916; ตรวจโค้ด `toXenditPayoutRequest` ใน branch `feat/KYC-5a-withdraw-from-profile` แล้ว: เติม `"แขวง"|"ตำบล"` + `subdistrict`
    และ `"เขต"|"อำเภอ"` + `district` โดยไม่ตรวจค่าที่มีคำนำหน้าอยู่แล้ว และเลือกกรุงเทพฯ จาก `province === "กรุงเทพมหานคร"` ตรงตัว → manual "เขตบางรัก" ได้ `city` "เขตเขตบางรัก",
    "ต.หนองบัว" ได้ "ตำบลต.หนองบัว", จังหวัด "กทม."/"กรุงเทพฯ" ได้ "ตำบล…"/"อำเภอ…" ผิด):
    (a) **ตอนบันทึก** (`address.manual = true` — validator ของ `POST /affiliate/register` และ `POST /affiliate/me/payee`): ตัดคำนำหน้าที่ต้นค่าแล้ว trim — `subdistrict`: `ตำบล`, `แขวง`, `ต.`;
        `district`: `อำเภอ`, `เขต`, `อ.`; `province`: `จังหวัด`, `จ.` — ตัดครั้งเดียว และ**ตัดรูปย่อ (`ต.`/`อ.`/`จ.`) เฉพาะเมื่อส่วนที่เหลือไม่มี `.`** (กันชื่อจริงที่เป็นอักษรย่อ เช่น "จ.ป.ร.");
        `province` ที่ normalize แล้วอยู่ในชุด `กทม`, `กทม.`, `กรุงเทพ`, `กรุงเทพฯ`, `กรุงเทพมหานคร` → `"กรุงเทพมหานคร"`; ผลว่างหลังตัด → 400 `AFFILIATE_PAYEE_ADDRESS_INVALID` เหมือนช่องว่างตามกฎ 4 (ความยาว 1–100) และ UI แสดงใต้ช่องที่อยู่ (session หลักตัดสิน 2026-12-20 จาก review #920 — เดิม `AFFILIATE_PAYEE_INVALID`); ก่อนตัดรวมสระอำแยก "ํา" (U+0E4D U+0E32) เป็น "ำ" (U+0E33) เพราะ NFC ไม่รวมให้ (review #920) ·
        ที่อยู่จากรายการ (`manual` false) ไม่ผ่านขั้นนี้ (เก็บ `toStoredArea(row)` ตามกฎ 4 อยู่แล้ว)
    (b) **ตอน map** (`toXenditPayoutRequest` — กันข้อมูล/snapshot เก่าที่บันทึกก่อน KYC-N1): ไม่เติมคำนำหน้าเมื่อค่าขึ้นต้นด้วยคำนำหน้าเต็มของระดับนั้นแล้ว (`แขวง`/`ตำบล`, `เขต`/`อำเภอ`)
        และตัดสินกรุงเทพฯ ด้วยชุดชื่อเดียวกับ (a) — ฟังก์ชันชุดชื่อ/คำนำหน้าอยู่ที่เดียวใน backend ใช้ทั้ง (a) และ (b)
    (c) ไม่เปลี่ยนผลของที่อยู่จากรายการ: ทุกแถวของ dataset ที่แปลงด้วย `toStoredArea` แล้ว map → คำนำหน้าปรากฏครั้งเดียว

## Acceptance criteria (Given/When/Then, numbered)
- AC-417 (KYC-1, กฎ 4, 15g, 23a) ☑ unit backend `modules/affiliate/utils/__tests__/thai-address.unit.spec.ts` (ทุก assertion `await`): `isValidThaiAddress("พระบรมมหาราชวัง", "พระนคร", "กรุงเทพมหานคร", "10200")` → true;
  `"เขตพระนคร"` แทน `"พระนคร"` → false (ต้องส่งค่ารูปที่เก็บ); รหัส `"10210"` → false; ตำบลข้ามอำเภอ → false; ตำบลที่มีหลายรหัส → true ทุกรหัสของมัน; ตำบล "จ.ป.ร." อ.กระบุรี จ.ระนอง
  กับรหัสของมัน → true (ไม่ถูกตัดคำนำหน้า); round trip: **ทุกแถว** ของ dataset ที่แปลงด้วย `toStoredArea(row)` → `isValidThaiAddress` true; ทุกกรณีใน `tools/thai-address/stored-area-cases.json`
  ผ่าน `toStoredArea`; loader ถูกเรียกครั้งเดียวเมื่อเรียกพร้อมกันหลายครั้ง (cache promise); static: ไฟล์ใน `apps/backend/src` ที่อ้าง `@geothai/core` มีแค่ wrapper และเป็น `import()`;
  jest config มี `@geothai` ใน `transformIgnorePatterns`; `apps/backend/package.json` และ `apps/storefront/package.json` pin `@geothai/core` ค่าเดียวกันแบบตรงตัว (ไม่มี `^`/`~`) — ตรวจเมื่อมีทั้งสอง
  (ก่อน KYC-6a ตรวจเฉพาะ backend); `NOTICE`/attribution ของข้อมูล (CC-BY-4.0) อยู่ใน repo
- AC-418 (KYC-2, กฎ 1–5, 7, 13, 20) ☑ unit `utils/__tests__/payee-profile.unit.spec.ts`: phone `"081-234-5678"`/`"812345678"`/`"+66812345678"` → `"+66812345678"`, `"02 123 4567"` → `"+6621234567"`,
  `"12345"`/`"+6608…"` → error; ชื่อ 51 code point/มีตัวเลข → error, 50 ผ่าน; `tax_id` checksum ผิด → error; `account_type: "business"` → `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`; `bank` รหัสนอกรายการ/เลข 9 หลัก → error;
  `getPayeeMissing(null)` = ลำดับเต็มตามกฎ 7; profile ครบ + เอกสาร 2 ใบ + `verified` = `[]`, เหมือนกันแต่ `pending_review` = `["verification"]`, terms version เก่า → มี `"terms"`, ไม่มีเอกสารบัตร → มี
  `"id_card_document"`; unit `redact-pii`: บรรทัดที่มี key ทั้งหมดของกฎ 13 ถูก redact; integration modules (`modules/affiliate/__tests__/payee-profile.spec.ts`): default `verification_status = "pending_review"`,
  `address_manual = false`, แถวที่สองของ `affiliate_id` เดิม → error unique; integration http (`affiliate-payee-model.spec.ts` — runner ของ module ไม่ลงทะเบียน module custom กับ Query):
  `query.graph` entity `affiliate_payee_profile` คืนแถว
- AC-419 (KYC-3, กฎ 2–5, 11–13, 16, 18–20) ☑ integration http `affiliate-register.spec.ts` + `affiliate-payee.spec.ts`: register body ใหม่ครบ (ip/UA ปลอม) → 200, `affiliate.name` = "ชื่อ นามสกุล",
  `GET /affiliate/me/payee` มี profile `pending_review`, `bank.account_last4`, `address.manual = false`, `missing` = `["id_card_document","bank_book_document","verification"]`, `GET /affiliate/me` `payee_complete = false`;
  ขาด `phone`/`tax_id`/`bank`/terms/รหัสสงวน, `contact_email` ว่าง, ที่อยู่ไม่ตรง dataset (`manual` ไม่ส่ง), `terms_ip` = `"x"` → 400 ตาม code ของกฎ และไม่มีแถว affiliate/profile และ `app_metadata.affiliate_id` ไม่ถูกตั้ง;
  ที่อยู่เดียวกันแต่ `manual: true` → 200 + `address_manual = true`; body ผสม `name` + `first_name` → 400; **body เดิม `{ name, code }` → 200 ไม่มีแถว profile (กฎ 18a)** (หมายเหตุ 2026-12-22: ข้อย่อยนี้ใช้ได้เฉพาะช่วงเปลี่ยนผ่าน
  — ตั้งแต่ KYC-6b2 ถูก**แทนด้วย AC-430** (body เดิม → 400 `invalid_data`); test ปัจจุบันตรวจตาม AC-430);
  integration เดิมทุกไฟล์ที่สมัครด้วย body เดิม (`affiliate-{admin,attribution,auth,line,portal,program-product-ids,program-scope-replace}`, `core-80-normalize-email`, `core-81-lowercase-emails`,
  `line-link`, `line-signup-lock`) ผ่านโดยไม่แก้; affiliate ไม่มีแถว → `POST /affiliate/me/payee` ขาดช่องใด/terms → 400 ไม่มีแถว, ครบ → 200 มีแถว; profile `verified` (ตั้งใน DB) แก้ `address_line` → 200
  และ `pending_review`; ส่ง `phone: null` → 400 ค่าเดิมไม่เปลี่ยน; `JSON.stringify(body)` ของ GET ไม่มี `tax_id` เต็ม/เลขบัญชีเต็ม/ip/UA; `suspended` POST → 403, GET → 200; `pending` POST → 200;
  มี payout xendit `requested` → POST 409 `AFFILIATE_PAYEE_LOCKED` ค่าไม่เปลี่ยน; affiliate สองคนไม่เห็นข้อมูลกัน; POST สองครั้งพร้อมกัน → แถวเดียว ค่าเท่ากับ request หนึ่งในสอง;
  unit: compensation ของ `upsertPayeeProfileStep` คืนค่าเดิมทุก field เมื่อ step ถัดไป throw; AC-12/15/16/53 ของ spec 05 ผ่านทั้ง body เดิมและ body ใหม่ (เพิ่มเคส body ใหม่ใน `affiliate-auth.spec.ts`)
- AC-420 (KYC-4c = ข้อ config/guard, KYC-4b = ที่เหลือ; กฎ 6, 13, 14, 17) ☑ (ข้อ config/guard — KYC-4c; ที่เหลือ — KYC-4b) integration http `affiliate-payee-document.spec.ts`: PNG สังเคราะห์ 1 KB → 200 `{ document: { kind: "id_card", mime: "image/png", uploaded_at } }` ไม่มี `url`/`file`/`key`;
  `GET /admin/affiliate/affiliates/:id/payee/documents/id_card` (admin) → 200 bytes เท่าที่อัป, `cache-control` = `no-store`, `x-content-type-options` = `nosniff`; ไม่มี token admin → 401;
  PDF ขนาด **10,485,760 ไบต์พอดี** → 200 และ admin stream ได้ขนาดเท่ากัน; GIF, ข้อความที่ตั้งชื่อ `.png`, 10,485,761 ไบต์ → 400 `AFFILIATE_PAYEE_DOCUMENT_INVALID` และไม่มีไฟล์ใหม่ในโฟลเดอร์ KYC;
  อัปใหม่ → ไฟล์เดิมหาย (ตรวจด้วย `fs`) และ route admin ได้ไฟล์ใหม่; ไฟล์ KYC อยู่ใน `private_upload_dir` นอก `static`; `GET /static/<ชื่อไฟล์>` ไม่พบไฟล์ KYC;
  portal `GET /affiliate/me/payee/documents/id_card` → 404; spy logger ทั้งชุดไม่มี base64/`affiliate-kyc-` · (ข้อ KYC-4c) unit `medusa-config.infra.unit.spec.ts`: ไม่ตั้ง `S3_BUCKET` → provider
  `file-local` ที่ `private_upload_dir` resolve แล้วไม่อยู่ใต้ `<cwd>/static`; ตั้ง `S3_BUCKET` + `KYC_S3_BUCKET` → provider เดียวคือ `r2-file` (ไม่มี `file-s3`) ที่ option มี bucket public/private, endpoint, region
  และ credential ของ private = ของ `S3_*` เมื่อไม่ตั้ง `KYC_S3_ACCESS_KEY_ID`; ตั้ง `S3_BUCKET` ไม่ตั้ง `KYC_S3_BUCKET` → `checkBootEnv` throw ข้อความมีชื่อตัวแปร; `NODE_ENV=production` ไม่ตั้ง `S3_BUCKET` →
  `check:go-live` FAIL; `.env.example` มีชื่อ `KYC_S3_*` ทั้ง 3
- AC-421 (KYC-5a ทุกข้อยกเว้น "ส่วน KYC-5b"; กฎ 5, 8–10, 21; spec 12 กฎ 42) ☑ (ทุกข้อยกเว้น "ส่วน KYC-5b" — KYC-5a; ส่วน KYC-5b ☑ — KYC-5b) unit `modules/xendit-payout/__tests__/client.unit.spec.ts` (เพิ่ม): destination มี recipient (`given_name` "สมชาย", `surname` "ใจดี",
  address กรุงเทพฯ, `account_name` "นาย สมชาย ใจดี") → body `given_name` "สมชาย", `surname` "ใจดี", `street_line_2` "แขวงพระบรมมหาราชวัง", `city` "เขตพระนคร", `province_state` "กรุงเทพมหานคร",
  `account_holder_name` "นาย สมชาย ใจดี"; จังหวัดอื่น → "ตำบล …"/"อำเภอ …"; ไม่มี `recipient` / `city` ว่าง → throw ก่อนยิง (`fetch` ไม่ถูกเรียก);
  unit mock: ไม่มี `recipient.address.city` → 400 `API_VALIDATION_ERROR` + `errors` เป็น array ของ string ที่มี `recipient.address.city`; ครบ → 2xx;
  integration `affiliate-withdrawal-request.spec.ts`: profile ไม่ verified → withdrawable `payout_ready=false`, `payee_missing` = `["verification"]`, POST → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED`;
  verified (helper — ตั้งแต่ KYC-7b1 verify ผ่าน admin API) → 200 และ `destination_hint` = ชื่อธนาคาร + 4 ตัวท้ายจาก profile;
  `affiliate-withdrawal-approve.spec.ts`: approve → `destination` = บัญชีจาก profile + `recipient` ตามกฎ 9, body ที่ mock ได้มี `address.city`; แก้ profile หลังอนุมัติแล้ว job ส่งซ้ำ → body ที่ mock
  บันทึกเท่ากับครั้งแรกทุกตัวอักษร; `GET /admin/affiliate/payouts/:id` `destination_preview` มาจาก profile (spec 12 กฎ 30, 42); helper integration (`integration-tests/helpers/affiliate-payee.ts`) สร้าง profile ครบ
  + แถวเอกสารปลอมใน DB (file id ปลอม — ไม่ต้องมีที่เก็บไฟล์จริง จึงไม่รอ KYC-4b) + `verified` แทนการตั้ง `payout_info`; unit เดิมที่แตะ `payout_info` ของทางถอนผ่านด้วยค่าจาก profile
  (`payout-info.unit.spec.ts`, `approve-affiliate-withdrawal.unit.spec.ts`, `affiliate-withdrawal.unit.spec.ts`) ·
  **ส่วน KYC-5b**: integration ที่เหลือซึ่งตั้ง `payout_info` เพื่อเตรียมถอน — `affiliate-withdrawal-reject`, `affiliate-settings` (`:163`, `:191` assert `payout_ready: true`), `affiliate-withdrawal-model`
  (เฉพาะ setup — เคส validator `payout_info` คงไว้จน KYC-10b), `xendit-payout-conflict-guard`, `xendit-payout-reconcile`, `xendit-payout-webhook` — ใช้ helper และผ่านโดยค่าที่คาดเดิม; (review #915) approve ที่ `destination` ธนาคารไม่มี/ไม่ครบ `recipient` (กฎ 10) → 400 `XENDIT_PAYOUT_REJECTED` (invalid_request) ใต้ lock ก่อนเขียน ไม่เรียก Xendit (unit `approve-affiliate-withdrawal.unit.spec.ts` + integration `affiliate-withdrawal-approve.spec.ts`)
- AC-431 (KYC-5c, spec 12 กฎ 42) ☑ e2e helper `apps/storefront/e2e/support/affiliate-payee.ts` สร้าง profile ครบผ่าน API ของ portal (`POST /affiliate/me/payee` + อัปเอกสารสังเคราะห์) แล้ว verify
  (เดิม DB ตรง → KYC-7b1 แทนด้วย admin API `POST …/payee/verify` แล้ว); e2e `xp-8b-payout-approve.spec.ts`, `xp-9-portal-withdraw.spec.ts` ใช้ helper แทนการตั้ง `payout_info` และผ่าน;
  ข้อมูลในภาพ/ข้อความ step ไม่มีเลขบัญชีเต็ม
- AC-432 (KYC-6a, กฎ 4, 15, 24) ☑ Vitest storefront `lib/thai-address/*.test.ts` + `modules/affiliate/components/payee-fields/*.test.tsx`: `searchThaiAddress("10200")` มีรายการ "พระบรมมหาราชวัง › พระนคร ›
  กรุงเทพมหานคร › 10200" เป็นอันดับต้น; `"บางรัก กรุงเทพ"` ทุกผลมีจังหวัดกรุงเทพมหานคร และ "บางรัก" ในช่องใดช่องหนึ่ง; `"หนองบัว 40"` ทุกผลมีรหัสขึ้นต้น/มี "40" และมี "หนองบัว"; `"ต.หนองบัว"` ผลเท่ากับ `"หนองบัว"`;
  `"ก"` (ไทย 1 ตัว) → `[]`, `"1"` → มีผล; ผล ≤ 20; ตำบลที่มีหลายรหัสใน dataset → รายการแยกต่อรหัส; `"จ.ป.ร."` → มีตำบล "จ.ป.ร." และค่าที่เลือกคือ "จ.ป.ร." (ไม่ถูกตัด); ค่า 4 ช่องของทุกผล = `toStoredArea(row)`;
  ทุกกรณีใน `tools/thai-address/stored-area-cases.json` ผ่าน `toStoredArea` ฝั่ง storefront;
  component (ไม่เรียก preload): ก่อน focus ไม่มีการ import โมดูลข้อมูล (spy loader ของ wrapper), focus → `affiliate-payee-address-loading` แล้วหาย; `preloadThaiAddress()` เรียกสองครั้ง + focus ระหว่างโหลด
  → loader ถูกเรียกครั้งเดียว; import ล้ม → `affiliate-payee-address-load-error` และลิงก์ manual ใช้ได้, ปุ่มลองใหม่เรียก loader อีกครั้ง;
  เลือกรายการ → 4 ช่องอ่านอย่างเดียวมีค่า, ปุ่มล้าง → ว่าง; โหมด manual → 4 ช่องแก้ได้และ `manual = true` ในค่าที่ส่ง; schema `zod/mini` ปฏิเสธเมื่อไม่ได้เลือก/ไม่ครบ;
  static: ไฟล์ใน `apps/storefront/src` ที่ import `@geothai/core` มีแค่ wrapper และเป็น `import()` แบบ dynamic, ไม่มีที่ import `@geothai/core/abolished`; `src/components/ui/command.tsx` เป็นผล shadcn CLI
  (ไม่ถูกแก้ — ตรวจตามกฎ ADR-030 เดิม)
- AC-422 (KYC-6b, กฎ 2, 3, 5, 16, 18) ☑ Vitest `modules/affiliate/components/register-form/*.test.tsx`: schema `zod/mini` ปฏิเสธ/ยอมรับเหมือน AC-418 (เบอร์, ชื่อ, `tax_id`, บัญชี), terms ไม่ติ๊ก → error, อีเมลติดต่อว่าง → error;
  e2e `kyc-6b-affiliate-register.spec.ts` (1280×800, 375×812): `/affiliate/login` มี `affiliate-register-link` → `/affiliate/register`; `affiliate-payee-first-name`/`affiliate-payee-last-name` เป็นสองช่องแยก
  มี label และเครื่องหมายบังคับ, เว้นช่องใด → error ใต้ช่องนั้น (อักษรไทย) ไม่มี request; `affiliate-payee-email` ว่างตอนเปิดหน้า (ไม่เท่าอีเมลบัญชี); `affiliate-payee-terms-link` ชี้ `/th/affiliate/terms`
  ที่มี `affiliate-terms-version`; 375 `scrollWidth ≤ 375`; ปุ่มส่ง disabled ระหว่างส่ง (คลิกสองครั้ง = POST register เดียว); request ที่ storefront ส่งไป `POST /affiliate/register` เป็น body ใหม่
  (ไม่มี `name`; มี `terms_user_agent`) — ตรวจด้วย `page.route` แบบ continue; ~~สมัครด้วย LINE stub ต้องกรอกช่องชุดเดียวกัน~~ (ย้ายไป AC-444 — KYC-6b1); AC-54 ของ spec 05 ผ่านที่หน้าใหม่;
  `affiliate-payee-bank-code` มีตัวเลือกครบตาม `GET /store/affiliate/banks` (จำนวนและ `name_th` เท่ากัน — test อ่านจาก route);
  **(แก้ 2026-12-20) e2e/static เดิมที่อ้างฟอร์มสมัครบนหน้า login ย้าย/ปรับในแถวนี้ (ไม่เลื่อนไป 6b2 — ฟอร์มออกจากหน้า login ใน PR นี้จึงล้มทันที)** และผ่าน
  (grep `affiliate-register-` ใน `apps/storefront/e2e` ณ head ของ PR spec นี้ ได้ 10 ไฟล์ = 9 ไฟล์ในรายการนี้ + `line-8a-portal` ซึ่งเจอเพราะ import `lib/util/affiliate-register-error` เท่านั้น — ไฟล์นั้นอยู่ใน KYC-6b1/6b2): e2e `affiliate-portal`, `sfui-11b-field-errors`, `sfui-12c-feature-forms`, `sfui-23-followups`,
  `sfui-26-feature-field-errors`, `sfui-26n-form-post-no-js` (เคสสมัคร → AC-443 (4)), `sfui-26o-affiliate-no-js` (AC-289 (3)(4) → AC-443 (1)–(3), step กฎ 110d), static `sfui-21-consistency.unit.spec.ts`
  (map testid `affiliate-register-error` → ไฟล์ฟอร์มใหม่), `support/sfui-baseline.json`; + static ที่มีรายการ path ของไฟล์ฟอร์ม (`affiliate/components/auth-forms/index.tsx` — ถ้าฟอร์มสมัครย้ายไปไฟล์ใหม่ให้เพิ่ม path ใหม่):
  `sfui-13-form-guard.unit.spec.ts`, `sfui-26-forms.unit.spec.ts` (allow-list AC-260), `sfui-11-form-field.unit.spec.ts`, `sfui-8-floating-label.unit.spec.ts`, `src/af-22-portal-forms.test.ts`;
  e2e ที่ยิง `/affiliate/register` ด้วย body เดิมตรง (`support/affiliate.ts`, `affiliate-admin-{affiliates,row-actions}`, `admin-i18n-affiliate`, `line-8a`, `line-8b`, `line-n10`, `xp-8a`) ไม่แก้ในแถวนี้ (KYC-6b2);
  ส่วน UI ของฟอร์ม LINE (`line-8a`, `line-n10`, `line-n11`) ไม่แก้ในแถวนี้ (KYC-6b1); helper กรอกฟอร์มสมัครใหม่ `e2e/support/affiliate-register-form.ts` (ผู้ใช้ ≥ 2 ไฟล์) ใช้ร่วม;
  e2e อื่น**ทุกไฟล์ที่ grep `affiliate/login` ใน `apps/storefront/e2e` เจอ** (ณ PR spec นี้ 20 ไฟล์ — นอกจากที่อยู่ในรายการปรับข้างบน/6b1/6b2 ได้แก่ `af-28-profile-link`, `affiliate-header-overflow`,
  `affiliate-portal-pages`, `affiliate-portal-polish`, `affiliate-profile-overflow`, `core-103-login-return-to`, `sfui-19-button-size`, `sfui-21-heading`, `sfui-25a-manual-findings`, `sfui-9e-font`, `xp-9-portal-withdraw`)
  ผ่านโดยไม่แก้ (builder grep ซ้ำที่ head ของตัวเองแล้วรันในเครื่องทุกไฟล์);
  **Vitest เดิมใน `apps/storefront/src` ที่ส่ง FormData/schema สมัครแบบเดิม (`name`, `code`) ของฟอร์ม emailpass — ปรับในแถวนี้** (grep `/affiliate/register|registerAffiliate|affiliateRegister` ใน `src/**/*.test.*`):
  `src/lib/data/affiliate-portal-field-errors.test.ts`, `src/core-84-gb-affiliate-codes.test.ts`, `src/core-73-register-existing-email.test.ts` (~:240), `src/lib/data/affiliate-line.test.ts` เฉพาะ describe `affiliateRegister (emailpass)` (~:265),
  `src/lib/forms/affiliate.test.ts` (describe `affiliateRegisterSchema`); ไม่กระทบ: `core-82-medusa-fetch.test.ts` (ทดสอบ `medusaFetch` ด้วย path อย่างเดียว), `lib/util/affiliate-register-error.test.ts` (map error)
- AC-423 (KYC-6b, กฎ 4, 5, 15, 24) ☑ (ข้อ "admin API `GET …/payee`": KYC-6b ตรวจแถวใน DB ชั่วคราว → KYC-7b1 เปลี่ยนเป็น admin API แล้ว) e2e (ต่อ `kyc-6b-affiliate-register.spec.ts`): พิมพ์ "10200" ใน `affiliate-payee-address-search` → เลือก "พระบรมมหาราชวัง" → `affiliate-payee-postal-code` = 10200
  และเลือกบัญชี กสิกรไทย → สมัครสำเร็จ → admin API `GET …/payee` เห็น `province` "กรุงเทพมหานคร", `district` "พระนคร", `bank.bank_code` `TH_KKB`, `address.manual = false`;
  สมัครอีกคนด้วย "ไม่พบที่อยู่ของฉัน" กรอกเอง → `address.manual = true`; ระหว่างพิมพ์ไม่มี request เครือข่ายที่มีคำค้น (ตรวจ `page.on("request")`); ไฟล์ attribution ปรากฏ (`affiliate-payee-address-attribution`)
- AC-435 (KYC-6b, กฎ 15 การโหลด) ☑ e2e (`kyc-6b-affiliate-register.spec.ts`): เก็บ body ของ response JS ทุกตัว (`page.on("response")`, `resourceType() === "script"`) — เปิด `/th`, `/th/affiliate/login` →
  ไม่มี body ใดมีสตริงตัวอย่างของข้อมูลที่อยู่ ("พระบรมมหาราชวัง" — ตรวจทั้งรูปอักษรไทยตรงและรูป escape `\uXXXX` ตัวพิมพ์เล็ก/ใหญ่ เพราะ bundler อาจ escape อักษรนอก ASCII); เปิด `/th/affiliate/register` แล้วรอ idle **ก่อน** focus ช่องค้นหา → มี script ที่มีสตริงนั้น (prefetch) และ URL อยู่ใต้ `/_next/static/chunks/`;
  header `cache-control` ของ script นั้นมี `immutable` (CI รัน `storefront build` + `start` อยู่แล้ว — `ci.yml:423`; ในเครื่องที่ใช้ dev server ข้ามข้อ header ได้ ระบุใน PR)
- AC-442 (KYC-6b0, กฎ 5, 16; API "store สาธารณะ") ☑ integration http ใหม่ `integration-tests/http/affiliate-store-public.spec.ts` (header จาก `storeHeadersFor(pk)` ของ `helpers/customer.ts`, ไม่มี token ใดๆ):
  (1) `GET /store/affiliate/terms-version` → 200 body เท่ากับ `{ terms_version: AFFILIATE_TERMS_VERSION }` (import ค่าจาก `src/modules/affiliate/utils/payee-profile`);
  (2) `GET /store/affiliate/banks` → 200 `banks` เท่ากับ `XENDIT_TH_BANK_CODES.map(({ code, name_th }) => ({ code, name_th }))` (ลำดับเดียวกัน; ทุก object มี key แค่ `code`, `name_th`);
  (3) ทั้งสอง path ไม่ส่ง `x-publishable-api-key` → status 4xx และ body ไม่มี key `terms_version`/`banks`; (4) `POST` ไปทั้งสอง path (มี publishable key) → status ไม่ใช่ 2xx
- AC-443 (KYC-6b, กฎ 6, คำตัดสินข้อ 21; แทน AC-289 (3)(4) และขั้นสมัครของ AC-286 ใน spec 09) ☑ e2e:
  `sfui-26o-affiliate-no-js.spec.ts` context `javaScriptEnabled: false`: (1) `/th/affiliate/login` → `affiliate-register-link` มี `href` ที่ pathname = `/th/affiliate/register`; คลิก → URL pathname =
  `/th/affiliate/register`, `affiliate-register-js-required` มองเห็นและข้อความ (trim) = `ต้องเปิด JavaScript เพื่อสมัคร` (ผ่าน regex อักษรไทย), `<form` ของ `affiliate-register-form` ใน HTML มี `method="post"`;
  (2) `/th/affiliate/login` มี `affiliate-login-email`/`affiliate-login-password`/`affiliate-login-submit` ตามเดิม และ `affiliate-register-form` + `[data-testid^="affiliate-register-"]` ที่ไม่ใช่ `affiliate-register-link` = 0; AC-289 (1) และส่วน login ของ (2) ผ่าน;
  (3) context ปกติ (มี JS): `/th/affiliate/register` หลังฟอร์ม hydrate → `affiliate-register-js-required` = 0;
  `sfui-26n-form-post-no-js.spec.ts`: (4) `request.post` แบบ `form` (urlencoded, ไม่มี header `Next-Action`, field `email`/`password`/`code` ค่าสุ่ม) ไป `/th/affiliate/register` → status 200,
  HTML มี `data-testid="affiliate-register-form"` และ `data-testid="affiliate-register-js-required"` และ response ไม่มี header `set-cookie` ของ session portal (ไม่มี server action ทำงาน — spec 09 กฎ 109c);
  **ไม่มี affiliate ถูกสร้าง** (กฎ 6): ใช้ `code` สุ่มที่ไม่ซ้ำ แล้ว admin API (`adminHeaders` — ADR-040) `GET /admin/affiliate/affiliates` (ทุกหน้า) ไม่มีแถวที่ `code` เท่ากับค่านั้น
  (builder ตรวจ query/filter ที่ route รองรับจริงก่อนเขียน — ไม่มี filter → ไล่หน้า); ข้อความ `expect(x, msg)`/title ของ step ไม่มีค่าที่กรอก (กฎ 30d4 spec 07)
- AC-444 (KYC-6b1, กฎ 2–5, 16, 18b) ☑ (ข้อ "admin API `GET …/payee`": KYC-6b1 ตรวจแถวใน DB เพราะ route ของแอดมินยังไม่ merge — KYC-6b2 เปลี่ยน `line-8a` เป็น `GET /admin/affiliate/affiliates/:id/payee` และ `terms_version` เทียบกับ `GET /store/affiliate/terms-version`) Vitest `line-register-form` (render จริง ไม่ mock RHF/primitive): ช่องชุดเดียวกับหน้าสมัคร (`affiliate-payee-*`) ไม่มีช่องอีเมล/รหัสผ่านบัญชี,
  `affiliate-payee-first-name`/`last-name` ว่างเริ่มต้น (ไม่ใช้ชื่อ LINE), เว้นช่องใด/ไม่ติ๊ก terms → action ไม่ถูกเรียก; e2e (LINE stub เดิม): `line-8a-portal.spec.ts` สมัครด้วย LINE กรอกครบ → เข้า portal
  และ request ที่ storefront ส่งไป `POST /affiliate/register` เป็น body ใหม่ (ไม่มี `name`; มี `first_name`, `bank`, `address`, `accept_terms_version` — `page.route` แบบ continue) และ admin API
  `GET …/payee` มีแถว profile; รหัสสงวน → `affiliate-line-complete-code-error` = `AFFILIATE_RESERVED_CODE_MESSAGE` (เดิม); `line-n10-portal-otp-recover.spec.ts`, `line-n11-complete-layout.spec.ts`
  ปรับขั้นกรอกฟอร์ม/การวัด layout ไปชุดช่องใหม่และผ่าน (การยิง API ด้วย body เดิมในไฟล์เหล่านี้คงไว้จน KYC-6b2); `line-8a` assertion prefill ชื่อ (`:121`, `:170`) เปลี่ยนเป็นช่องชื่อ/นามสกุลว่าง;
  static ที่มี path `line-register-form` (`sfui-13-form-guard`, `sfui-26-forms`) ผ่าน; **Vitest เดิมที่ส่ง FormData `name`/`code` ให้ `registerAffiliateWithLine` ปรับเป็นชุดใหม่และผ่าน**:
  `src/lib/data/affiliate-line.test.ts` (describe `registerAffiliateWithLine` ~:141), `src/lib/data/line-n10-portal-recover.test.ts` (helper `form({ name, code })` ~:76 — กฎ 25b–d ของ spec 11 ยังผ่าน)
- AC-430 (KYC-6b2, กฎ 18c) ☑ ปิดช่วงเปลี่ยนผ่าน: integration `affiliate-auth.spec.ts`: body เดิม `{ name, code }` → 400 `invalid_data` ไม่มีแถว affiliate และ identity ไม่ถูกผูก;
  helper `apps/storefront/e2e/support/affiliate.ts` และ helper integration ที่สมัคร affiliate ส่ง body ใหม่ครบ; static: ไม่มี `name:` ใน body ของ `/affiliate/register` ใน `apps/backend/integration-tests/**`
  และ `apps/storefront/e2e/**`; **ทุกไฟล์ test ที่สมัคร affiliate ผ่าน** — integration 11 ไฟล์ของ AC-419, e2e ทุกไฟล์ที่ใช้ `e2e/support/affiliate.ts` หรือยิง `/affiliate/register` (รายการใน PR จาก grep — รวม `kyc-7a-admin-payee` ที่เพิ่มหลัง grep 2026-12-20, review #923);
  static ข้อ "ไม่มี `name:`": เหลือเฉพาะ test ที่**คาด 400** (body เดิม/ผสม — `affiliate-auth` AC-430, `affiliate-register` body ผสม) ซึ่งต้องส่ง `name` โดยเจตนา
- AC-428 (KYC-6c1 ทุกข้อยกเว้น guard; KYC-6c2 = ข้อ guard + ข้อ "ทุกไฟล์ e2e ที่เข้า portal ผ่าน"; กฎ 6, 11, 19, 20) ☑ (ทุกข้อยกเว้น guard — KYC-6c1; ข้อ guard + "ทุกไฟล์ e2e ที่เข้า portal ผ่าน" ☑ — KYC-6c2) e2e `kyc-6c-payee-profile.spec.ts`: affiliate เดิม (ไม่มี profile) เปิด
  `/th/affiliate/programs` → redirect `/th/affiliate/profile` + `affiliate-payee-required`; กรอกทุกช่อง + terms แต่ยังไม่มีเอกสาร → ยัง redirect (ทั้งเปิดตรงและกดแถบนำทางแบบ client — KYC-6c2); อัปเอกสารครบสองใบ → เปิด programs ได้ (ยัง `pending_review`);
  อัป PNG สังเคราะห์ → `affiliate-payee-id-card-status` มีวันที่ ไม่มีรูป/ลิงก์ในหน้า; GIF → error ไทยใต้ช่อง; > 10 MB → error ฝั่ง client ไม่มี request; ไฟล์ 10,485,760 ไบต์พอดีผ่าน server action ได้;
  context `javaScriptEnabled: false` อัปไฟล์ผ่าน `affiliate-payee-id-card-upload-form` ได้; หลังแก้ → `affiliate-payee-verification` = รอตรวจ; profile ไม่ verified → การ์ดถอนมี `affiliate-withdraw-payee-link`;
  มีคำขอ `requested` → กดบันทึก → ข้อความ locked ภาษาไทย; สมัครหน้าใหม่พร้อมไฟล์สองใบ (มี JS) → เข้า portal ได้ทันทีและสถานะเอกสารมีวันที่; จำลองอัปโหลดล้ม (`page.route` ของ server action → 500)
  → หน้าโปรไฟล์ + `affiliate-payee-document-retry`; **ทุกไฟล์ e2e ที่สมัคร/ใช้ affiliate แล้วเข้า portal ผ่าน** (helper ของ AC-430 + เอกสาร — กฎ 18d; รายการใน PR จาก grep)
  · **ส่วนเพิ่มของ KYC-6c2** (session หลัก 2026-12-20 รวมงานที่ส่งต่อ): (1) คำตัดสินข้อ 22 — Vitest ช่อง `affiliate-payee-phone` ของหน้าสมัคร/โปรไฟล์ไม่มี "+66" (ไม่มี `InputGroup`),
  หน้าโปรไฟล์แสดง `+66812345678` เป็น `0812345678` และไม่นับว่าเปลี่ยน; e2e หลังบันทึกช่องแสดง `0812345678` และ DB เก็บ `+66812345678` (qa #928 D1);
  (2) follow-up review #927 — `createActiveAffiliate` ส่งชื่อผ่าน body สมัคร (`firstName`/`lastName` ไม่มีตัวเลข — กฎ 2) เลิกเขียน `affiliate.name` ใน DB ตรง; e2e ที่ส่งชื่อมีตัวเลขเปลี่ยนเป็นชื่อตัวอักษรล้วน
  (`letterTag`) โดยค่าที่ assert ยังเข้มเท่าเดิม (ชื่อยาวของ AF-19/20, ADM-35/37/38 ยาวเต็มเพดานกฎ 2 ที่ยังล้นคอลัมน์/จอถ้าไม่ตัด);
  (3) nits review #928 — Vitest cookie `_affiliate_documents_pending` maxAge 600 และถูกลบเมื่อ login/logout; แก้ชื่อบัญชีอย่างเดียวไม่กรอกเลข → error ไม่ POST; สองแท็บส่งค่าที่บันทึกแล้ว → ไม่ POST;
  `affiliate-withdraw-payee-link` เป็น `LocalizedClientLink`
- AC-424 (KYC-7a, กฎ 13, 14, 24) ☑ e2e admin `kyc-7a-admin-payee.spec.ts` (`lng=en`): menuitem "Payee profile" ใน `affiliate-row-actions` (role + ชื่อ — ADR-018) → `affiliate-payee-drawer` แสดงชื่อ/ที่อยู่/เบอร์,
  เลขผู้เสียภาษีเฉพาะ 4 ตัวท้าย, เลขบัญชีเต็ม + ชื่อธนาคาร; ไม่มีช่องกรอก/ปุ่มบันทึกใน drawer (`getByRole("textbox")` = 0 ภายใน drawer); `affiliate-payee-document-id-card` ชี้ route stream และ
  `request.get` ด้วย cookie admin ได้ 200; ไม่มีเอกสาร → "Not uploaded"; profile `address_manual` → มี `affiliate-payee-address-manual`; integration: `GET …/payee` ไม่มีแถว → `payee: null`; unit i18n parity en/th
- AC-425 (KYC-7b1, กฎ 7, 8, 20) ☑ integration `affiliate-payee-verification.spec.ts`: profile ครบ `pending_review` → withdrawable `payee_missing = ["verification"]`, POST withdrawals 400; verify ด้วย
  `expected_updated_at` ปัจจุบัน → `verified`, ถอนได้; affiliate แก้ `phone`/`bank`/ที่อยู่/อัปเอกสาร → กลับ `pending_review`; verify ด้วย `expected_updated_at` เก่า → 409 `AFFILIATE_PAYEE_CHANGED` สถานะไม่เปลี่ยน;
  verify ตอนขาดเอกสาร → 400 `AFFILIATE_PAYEE_INCOMPLETE`; profile `address_manual = true` ครบ → verify 200; reject ไม่มีเหตุผล/ยาว 501 → 400, มีเหตุผล → `rejected` + portal GET มีเหตุผล;
  verify พร้อมกันสองครั้ง → ครั้งหนึ่ง 200 อีกครั้ง 200 (ผลเดิม) หรือ 409 ไม่มีสถานะอื่น; helper ของ AC-421 (5a/5b)/AC-431 (5c) verify ผ่าน API นี้แทน DB
- AC-429 (KYC-7b2, กฎ 20) ☑ e2e admin `kyc-7b2-admin-verify.spec.ts` (`lng=en`): drawer แสดง `affiliate-payee-verification` "Pending review"; Verify → ยืนยัน → "Verified" และ portal `affiliate-payee-verification`
  = ตรวจแล้ว; Reject + เหตุผล → portal แสดงเหตุผล; affiliate แก้ระหว่างเปิด drawer → Verify → toast i18n (ไม่ใช่ข้อความดิบ) และสถานะยัง Pending review; ปุ่มกดซ้ำได้ request เดียว; i18n parity en/th
- AC-426 (KYC-8, กฎ 17, 23c) ☑ static `src/__tests__/xendit-ops-docs.unit.spec.ts` (เพิ่ม): `production.md` หัวข้อ "ไฟล์ (S3) และ CDN" เขียนใหม่เป็น R2 สอง bucket: ชื่อ env `S3_*` + `KYC_S3_BUCKET`, `KYC_S3_ACCESS_KEY_ID`,
  `KYC_S3_SECRET_ACCESS_KEY` (กฎ 17e), ข้อห้ามเปิด r2.dev/custom domain/public access ของ bucket private, CORS ของ bucket private (origin ของ admin, method `PUT`), ทางเลือก token เดียวสองสิทธิ์หรือแยก,
  provider `r2-file` (ไม่ใช้ `file-s3`); Go-live checklist มีข้อตรวจว่า bucket private เปิดจาก URL สาธารณะไม่ได้ และข้อจำกัด body ที่ reverse proxy (route อัปโหลด/หน้าสมัคร/โปรไฟล์เท่านั้นที่เกิน 1 MB —
  ADR-052 D2); ข้อห้าม CDN/reverse proxy หน้า storefront ทับ `Cache-Control` ของ `/_next/static/*` (กฎ 15); storefront หลัง Cloudflare แบบ Proxied + origin รับ request ผ่าน
  Cloudflare เท่านั้น (Cloudflare Tunnel หรือ firewall allowlist IP ของ Cloudflare) และ Go-live checklist มีข้อตรวจว่ายิงตรงที่ origin ไม่ได้ (กฎ 16 — `CF-Connecting-IP`); runbook bump `@geothai/core` (กฎ 23c); หัวข้อ Xendit มีข้อสังเกต webhook URL ต้องเป็นโดเมนจริง (`trycloudflare`/ngrok ถูกปฏิเสธ — ใช้ named tunnel)
- AC-433 (KYC-10a = ข้อ admin UI/e2e/static ของ `src/admin`; KYC-10b = ที่เหลือ; กฎ 22) ☑ (ข้อ KYC-10a; ที่เหลือ KYC-10b) static `src/__tests__/no-payout-info.unit.spec.ts` (KYC-10b) ไล่ไฟล์ใน `apps/backend/src/**`,
  `apps/backend/integration-tests/**`, `apps/storefront/src/**`, `apps/storefront/e2e/**` ด้วย regex token `\b(payout_info|payoutInfo|PayoutInfo)\b` (word boundary ทำให้ชื่อที่คงไว้ `has_payout_info`,
  `hasPayoutInfo`, `payout_info_required`, `AFFILIATE_PAYOUT_INFO_REQUIRED`, `payoutInfoRequired`, `payoutInfoLoad`, `getAffiliatePayoutInfo`, `payout-info.ts` ไม่ match; **นับรวม comment และชื่อ test** — เช่น comment ใน `admin/lib/affiliate-payout.ts:51`, `storefront/.../profile/page.tsx:15`,
`lib/data/affiliate-portal.ts:38`, `withdraw-card.test.tsx:263`, ชื่อ test `affiliate-withdrawal-review.unit.spec.ts:97`, key ตัวอย่าง `payoutInfo` ใน `xendit-no-promptpay.unit.spec.ts:35,72` แก้ถ้อยคำ/เปลี่ยนชื่อใน KYC-10b) → ไม่พบ ยกเว้น **allowlist ทีละไฟล์**:
  `apps/backend/src/modules/affiliate/migrations/Migration20261025085824.ts` (สร้างตารางเดิม), migration ใหม่ที่ drop คอลัมน์, `apps/storefront/src/modules/affiliate/components/withdraw-card/{messages.ts,withdraw-card.test.tsx}`
  (เฉพาะ literal `"payout_info"` ของ notice reason — ตรวจว่าทุก match ในสองไฟล์นี้เป็น `"payout_info"` ในเครื่องหมายคำพูด), และไฟล์ static นี้เอง
  (KYC-10b เพิ่มในกลุ่ม literal เดียวกัน: `withdraw-card/index.tsx` (เทียบ reason) + e2e `kyc-6c-payee-profile.spec.ts`, `xp-9-portal-withdraw.spec.ts` (assert `data-reason`) — reason ที่คงไว้ตามกฎ 22;
  test/integration ที่ต้องอ้างชื่อ key เดิมเพื่อพิสูจน์ 400/ไม่มี key ประกอบชื่อจากส่วนย่อย); positive control ใน PR: ใส่ `payout_info: model.json()` กลับใน
  `models/affiliate.ts` แล้ว test ล้ม; `.snapshot-affiliate.json` ไม่มีคอลัมน์ `payout_info` · integration: `POST /admin/affiliate/affiliates/:id` `{ payout_info: {...} }` → 400 `invalid_data`;
  `GET /admin/affiliate/affiliates/:id` ไม่มี key `payout_info`; `GET /affiliate/me` `has_payout_info` = true เมื่อ profile มีบัญชีผ่านกฎ 5 / false เมื่อไม่มีแถว (AC-39 ของ spec 05 — `affiliate-auth.spec.ts`,
  unit `has-payout-info.unit.spec.ts` รับ profile แทน JSON); `information_schema.columns` ไม่มี `affiliate.payout_info` หลัง migrate ·
  (KYC-10a) e2e admin `affiliate-admin-affiliates.spec.ts`: ไม่มี menuitem ข้อมูลรับเงินเดิม (AC-45 ของ spec 05 ถูกแทนด้วย AC-424); e2e `xp-8a-payout-settings.spec.ts` เหลือเฉพาะส่วนค่าธรรมเนียม;
  i18n admin ไม่มี section `payoutInfo` และ `affiliates.actions.payoutInfo` (en/th); `payouts.errors.payoutInfoRequired` en/th บอกให้ affiliate กรอก/รอตรวจ (ไม่มีคำว่า "Update it"/"แก้ไข" ข้อมูลรับเงินโดยแอดมิน);
  unit admin ที่อ้างของที่ลบ (`i18n-affiliate.unit.spec.ts` import `payoutInfoSchema`/`PAYOUT_INFO_FIELDS`, `medusa-ui.unit.spec.ts:519,568`, `affiliate-account.unit.spec.ts`) และ static backend
  (`xendit-ops-docs.unit.spec.ts:118-119` ที่อ่าน i18n key ที่ลบ, `xendit-no-promptpay.unit.spec.ts` รายการไฟล์ที่มี `payout-info-drawer.tsx`) ปรับ/ลบและผ่าน;
  `affiliate-withdrawal-review.unit.spec.ts` (static ไม่มี `getAffiliatePayoutInfo`) ยังผ่าน
- AC-434 (KYC-4a = ข้อ unit, KYC-4c = ข้อ integration + `docker-worker-mode`; กฎ 17, ADR-052 D1) ☑ (ส่วน unit — KYC-4a; integration `file-local-storage.spec.ts` + `docker-worker-mode` — KYC-4c) unit `src/modules/r2-file/__tests__/service.unit.spec.ts` (mock `S3Client.send` — ไม่เรียก R2 จริง): `upload({ access: "public" })` → `PutObject` ไป bucket public,
  key ไม่ขึ้นต้น `private/`, url = `S3_FILE_URL/<key>`, ไม่มี header ACL; `upload({ access: "private" })` และ `upload({})` (ไม่ส่ง access) → bucket private, key ขึ้นต้น `private/`, url ไม่ขึ้นต้นด้วย
  `S3_FILE_URL` (เป็น presigned ของ bucket private), `CacheControl` = `private, no-store`; public upload ที่ filename ขึ้นต้น `private/` หรือมี `../` → key ไม่ขึ้นต้น `private/` และไม่มี `..`;
  `delete`/`getAsBuffer`/`getDownloadStream`/`getPresignedDownloadUrl` ของ key `private/…` → bucket private, key อื่น → bucket public; `getUploadStream`/`getPresignedUploadUrl` ตาม access แบบเดียวกัน;
  R2 ตอบ error ตอน `delete` → throw; ทุก method ที่ abstract class บังคับถูก implement (เรียกแล้วไม่ได้ "must be overridden"); integration http (`file-local`, CI): `POST /admin/uploads` รูป → url อยู่ใต้ static
  public, ไฟล์ private (เช่น export สินค้า) ไปโฟลเดอร์ `private_upload_dir`; job CI `docker-worker-mode` (บูต server + worker ด้วย image production) ผ่านด้วย config ใหม่
- AC-436 (KYC-12a, กฎ 25) ☑ integration http `affiliate-manual-payout-verified.spec.ts`: affiliate `active` มี entry approved แต่ไม่มี profile / profile ครบแต่ `pending_review` / `rejected` →
  `POST /admin/affiliate/payouts` → 400 `AFFILIATE_PAYOUT_INFO_REQUIRED` และไม่มีแถว payout ใหม่; verify แล้ว → 200 `draft`; affiliate แก้ `phone` หลังมี draft (→ `pending_review`) → `POST …/mark-paid` → 400
  code เดิม, payout คง `draft`, entry คง `approved`; verify ใหม่ → mark-paid 200; body มี key อื่นนอก validator เดิม (เช่น `force: true`) → 400 `invalid_data` (ไม่มี override — **regression guard**: schema เป็น
  `.strict()` อยู่แล้ว จึงพิสูจน์ red ก่อนแก้ไม่ได้; มีไว้กันการเพิ่ม flag ข้ามในอนาคต); cancel draft ตอน `pending_review` → 200;
  unit (spy lock): mark-paid ขอ `affiliate-payout:<affiliate_id>` ก่อน `affiliate-payout-paid:<payout_id>` เป็นสอง step; integration เดิมทุกไฟล์ที่สร้าง/mark paid payout manual
  (`affiliate-admin`, `affiliate-admin-dates`, `affiliate-reversal`, `affiliate-withdrawal-{approve,model,reject,request}` ส่วน manual) ผ่านด้วย helper verified ของ AC-425
- AC-437 (KYC-12b, กฎ 25) ☑ e2e admin ทุกไฟล์ที่สร้าง/mark paid payout manual (`affiliate-admin-payout-create`, `affiliate-admin-payouts`, `affiliate-admin-row-actions`, `affiliate-admin-forms`,
  `affiliate-admin-names`, `admin-create-double-submit`, `admin-row-menu-return-focus`, `admin-table-long-text`, `affiliate-portal-pages` — รายการใน PR จาก grep `/admin/affiliate/payouts`) ใช้ helper verified และผ่าน;
  เพิ่มเคสใน `affiliate-admin-payout-create.spec.ts` (`lng=en`): affiliate ไม่ verified → Create payout → toast i18n ของ `payoutInfoRequired` (ไม่ใช่ข้อความดิบ) และไม่มีแถวใหม่
  (เพิ่มโดยคำตัดสิน session หลัก 2026-12-21 — ไม่ใช่คำตัดสิน owner) ฟอร์มสร้าง payout + กล่อง mark paid ของ admin แสดง error ผ่าน `payoutActionErrorMessage` (ไม่ใช่ `e.message` ดิบ)
  และข้อความ en/th ของ `payouts.errors.payoutInfoRequired` ใช้ได้ทั้งสร้าง/mark paid/อนุมัติ (ไม่ผูกกับ "ก่อนอนุมัติ"); เคส mark paid: profile ถูก reject หลังสร้าง draft → mark paid → toast เดียวกัน และยังเป็น `draft`
- AC-438 (KYC-9, กฎ 26) integration `affiliate-kyc-retention.spec.ts` (เรียก job function ตรง, เวลาจำลอง): suspended ครบ 365 วัน ไม่มี payout ค้าง → ไฟล์สองใบหายจาก `private_upload_dir`, `*_file_id = null`,
  `documents_purged_at` ไม่ว่าง, `tax_id`/ชื่อ/ที่อยู่/payout ยังอยู่ครบ; 364 วัน → ไม่ลบ; มี payout `requested` → ไม่ลบ; reactivate (status `active`) → `suspended_at = null`; soft-deleted ครบ 365 วัน → ลบ;
  provider ลบล้ม (mock throw) → key คงเดิม รอบหน้าลองใหม่; log มี `affiliate_kyc_documents_purged` + affiliate id ไม่มี file key/ชื่อ; หลังลบ affiliate ที่ reactivate → `missing` มี `id_card_document`
- AC-445 (KYC-N1, กฎ 27, 10) ☑ unit `utils/__tests__/payee-profile.unit.spec.ts` (เพิ่ม): manual `{ subdistrict: "ต.หนองบัว", district: "อำเภอเมือง", province: "จ.อุดรธานี" }` → เก็บ "หนองบัว"/"เมือง"/"อุดรธานี";
  `"แขวงบางรัก"`/`"เขตบางรัก"`/`"กทม."` → "บางรัก"/"บางรัก"/"กรุงเทพมหานคร"; `"กรุงเทพฯ"`, `"กทม"`, `"กรุงเทพ"` → "กรุงเทพมหานคร"; subdistrict `"จ.ป.ร."` คงเดิม; district `"เขต"` (เหลือว่าง) → `AFFILIATE_PAYEE_ADDRESS_INVALID` (session หลักตัดสิน 2026-12-20 จาก review #920); สระอำแยก "ตําบล…" ถูกตัดเหมือน "ตำบล…";
  `manual` false ไม่ถูกตัด; unit `modules/xendit-payout/__tests__/client.unit.spec.ts` (เพิ่ม): destination ที่ `street_line_2`/`city` เป็น "เขตบางรัก"/"แขวงบางรัก" + province "กรุงเทพมหานคร" → body `city` "เขตบางรัก",
  `street_line_2` "แขวงบางรัก" (ไม่ซ้อน); province "กทม." + district "บางรัก" → `city` "เขตบางรัก"; "ตำบลหนองบัว" จังหวัดอื่น → "ตำบลหนองบัว"; **ทุกแถวของ dataset** (`toStoredArea(row)` → map) → `city`/`street_line_2`
  ขึ้นต้นด้วยคำนำหน้าเพียงครั้งเดียว (มีแถวล้ม = ชื่อจริงขึ้นต้นด้วยคำนำหน้า → builder หยุดแจ้ง planner); integration `affiliate-payee.spec.ts` (เพิ่ม): `POST /affiliate/me/payee` manual "เขตบางรัก"
  → `GET /affiliate/me/payee` `address.district` = "บางรัก" (route ของ portal — ไม่รอ KYC-7a)
- AC-447 (KYC-N3, Non-functional "body ใหญ่"; review #928) ☑ static `src/__tests__/xendit-ops-docs.unit.spec.ts` (เพิ่ม): รายการหน้าที่อัปเอกสาร**อ่านจากโค้ด storefront** (import closure ของ `page.tsx`
  ใต้ `app/[countryCode]` ที่ถึงไฟล์ที่เรียก `uploadAffiliatePayeeDocument` — ณ วันเปิด: `/affiliate/register`, `/affiliate/line/complete`, `/affiliate/profile`); `production.md` หัวข้อ
  "Reverse proxy และ Cloudflare (spec 13)" มีตัวอย่าง nginx ของ storefront: `client_max_body_size 1m` + `location ~` (สนตัวพิมพ์) regex `^…$` ที่ match `/th<หน้า>` และ `/TH<หน้า>` ของทุกหน้าที่อัป
  แต่ไม่ match `<หน้า>/x`, `/th<หน้า ตัวพิมพ์ใหญ่>` (เช่น `/th/affiliate/PROFILE`), path ไม่มี countryCode และ**ทุกหน้าอื่น**ของ storefront (รวม `/affiliate/programs`, `/account/line/complete`); เพดานของข้อยกเว้น = `serverActions.bodySizeLimit`
  ของ `next.config.js` (= `proxyClientMaxBodySize`) และบรรทัดในเอกสารระบุทุกหน้า + ค่าเดียวกัน; อธิบาย `Next-Action`, `multipart/form-data`, 10,485,760 และ base64 ขา backend;
  go-live ข้อ 21 ยิง 2 MB ไป `/th/affiliate/profile` (+ อีกสองหน้า) ต้องไม่ได้ 413 และ `/th/affiliate/programs` → 413; อัปจริงด้วยภาพสังเคราะห์ + ขั้นล้าง (Suspend + ลบ object prefix `private/affiliate-kyc-<affiliate_id>-` ใน bucket private); ADR-052 มีภาคผนวก 2026-12-21 (KYC-N3) ต่อท้ายภาคผนวก 2026-12-20
- AC-448 (KYC-10b — จาก review #930 nit 1, session หลัก 2026-12-21) ☑ relation ภายใน module: `affiliate.payee_profile` (`model.hasOne`, nullable) ↔ `affiliate_payee_profile.affiliate`
  (`model.belongsTo` — คอลัมน์ `affiliate_id` เดิม, unique index เดิม + foreign key ใหม่ใน migration เดียวกับการ drop คอลัมน์); integration `affiliate-payee-model.spec.ts`: `query.graph` entity `affiliate`
  fields `payee_profile.verification_status` (ไม่มี profile → `null`) และ entity `affiliate_payee_profile` fields `affiliate.code`; module test `payee-profile.spec.ts`: `affiliate_id` ที่ไม่มีแถว affiliate → ถูกปฏิเสธ;
  integration `affiliate-payee-admin.spec.ts`: `GET /admin/affiliate/affiliates?fields=+payee_profile.verification_status` → สถานะต่อแถว (ไม่มี profile → `null`) + field เริ่มต้นครบ, ไม่มี key `payee_verification_status`,
  ไม่มี PII ของ profile; ไม่ส่ง `fields` → ไม่มี relation; `fields=id,name` (AF-14/ADM-17) → shape เดิม; route รายการไม่แนบ field พิเศษ;
  **(review #939 + re-review — กฎ 13, session หลักตัดสินตาม reviewer)** relation ห้ามเป็นทางอ่าน PII: `GET /admin/affiliate/affiliates`, `GET`/`POST /admin/affiliate/affiliates/:id`
  ตั้ง `allowed` ของ Medusa (`validateAndTransformQuery`) = field ของแถว affiliate + `updated_at` + `payee_profile.verification_status` — field อื่นของ profile ทุกคอลัมน์ในทุกรูป
  (`+payee_profile.<col>`, `id,payee_profile.<col>`, `id,-payee_profile.<col>`, `id,--…`, `*payee_profile`, `-*payee_profile`, `payee_profile.*`, `payee_profile` เปล่า, `payee_profile.affiliate.*`, สลับลำดับ)
  → **200 และถูกตัดทิ้ง** (`payee_profile` มีได้แค่ `verification_status`, body ไม่มีเลขบัญชี/เลขผู้เสียภาษี — รายชื่อคอลัมน์จาก schema ของ model); `order=name`/`created_at` ยังผ่าน;
  route portal `/affiliate/*` อ่าน affiliate ด้วย field คงที่ (ไม่รับ `fields`); ตาราง Affiliates ขอ field นี้ผ่าน `useAffiliateList({ fields })`
  และป้าย Pending review อ่าน `row.payee_profile` (unit static `medusa-ui.unit.spec.ts` + e2e `kyc-7b2-admin-verify.spec.ts` เดิมผ่าน)
- AC-453 (KYC-N4 — follow-up r63, owner อนุมัติ 2026-12-22) ☑ static `src/__tests__/xendit-ops-docs.unit.spec.ts` (เพิ่ม): ทุกคำสั่ง `magick` ใน `production.md` มี `-depth 8`
  (ImageMagick แบบ Q16 ที่ไม่ระบุได้ PNG 16-bit ~10 MB เกินช่วง "2–10 MB" ของ go-live ข้อ 21) และคำสั่งสร้างภาพสังเคราะห์ของข้อ 21 ยังมี `+noise Random` + ขนาด `1500x1100` + ชื่อไฟล์ `kyc-n3-synthetic.png`;
  test เดิมของ AC-426/AC-447 ผ่านโดยไม่แก้ค่าที่คาด

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: เขียน profile/เอกสาร/การตรวจ ใต้ lock `affiliate-payout:<affiliate_id>` (timeout 5 วิ, ttl 30 วิ) → ไม่ชนกับคำขอถอน; verify ใช้ `expected_updated_at` กันข้อมูลเก่า;
  ttl 30 วิ ต้องครอบอัปโหลด 10 MB ไป R2 (วัดใน KYC-4b; ช้ากว่า 20 วิ → เพิ่ม ttl ใน PR นั้น)
- body ใหญ่: route อัปโหลดรับ 14 MB และ Medusa parse body **ก่อน** authenticate → เพดานที่ reverse proxy เฉพาะ path นี้ (path อื่น 1 MB) — ADR-052 D2, KYC-8; server action limit 11 MB มีผลทุก action
  ของ storefront → reverse proxy ของ storefront จำกัด > 1 MB เฉพาะหน้าที่อัปเอกสาร (สมัคร/สมัครด้วย LINE/โปรไฟล์ของ portal — path ตรงตัว; KYC-N3, AC-447)
- idempotency: POST payee ส่งซ้ำได้ผลเดิม (แต่รีเซ็ตการตรวจ); อัปโหลดซ้ำ = แทนที่; ถอน — body ของ Xendit คงที่ด้วย snapshot (กฎ 9)
- ประสิทธิภาพที่อยู่: ค้นใน browser ไม่มี round trip (ADR-053); chunk ข้อมูล ~538 KB raw / ~117 KB gzip prefetch ตอน idle ของหน้าที่มีฟอร์มที่อยู่ แล้ว browser cache แบบ `immutable` (กฎ 15);
  ถ้าวัดแล้วช้าจริงค่อยพิจารณาตัดข้อมูลไทยอย่างเดียวตอน build (ADR-053 ทางที่ไม่เลือก); backend โหลด dataset ครั้งเดียวต่อ process (ใช้ตอนบันทึกเท่านั้น)
- observability: log `affiliate_payee_*` มีแค่ affiliate id/kind/ผล; ไม่มีค่าของผู้ใช้ (กฎ 13)
- PDPA: ข้อมูลใช้เพื่อจ่ายค่าคอม + ตรวจตัวตน + หลักฐานการยอมรับข้อตกลง (ip/user agent); ที่อยู่ที่พิมพ์ค้นไม่ออกจาก browser; ระยะเก็บ/ลบตามกฎ 26 (KYC-9)

## Test plan: unit / integration / e2e, mapped to AC numbers
| ระดับ | AC |
|---|---|
| unit (backend jest) | AC-417 (wrapper async + `match()`, `toStoredArea`, static pin), AC-418 (validator, missing, redact), AC-419 (compensation), AC-420 (config ที่เก็บ KYC, guard), AC-421 (request mapping, mock), AC-433 (static), AC-445 (normalize คำนำหน้า + map) |
| integration http (ทีละไฟล์) / modules | AC-418 (`query.graph`), AC-419, AC-442, AC-420, AC-421, AC-425, AC-430, AC-433, AC-434, AC-436, AC-438, AC-448 |
| Vitest storefront | AC-422, AC-432, AC-444 |
| e2e portal + qa | AC-422, AC-423, AC-435 (network/cache ของ chunk), AC-443 (ปิด JS — noscript), AC-444 (LINE), AC-428 (+ e2e เดิมของ spec 12 ผ่าน helper — AC-431; e2e เดิมที่สมัคร affiliate — AC-430) |
| e2e admin + qa | AC-424, AC-429, AC-433 (affiliate-admin, xp-8a), AC-437 (manual payout ต้อง verified) |
| static docs | AC-426, AC-447, AC-453 |
| manual (XP-11 รอบใหม่ — owner + session หลัก) | โอนจริงด้วยชื่อ/ที่อยู่ภาษาไทยจาก profile ที่ verified (ธนาคาร) — ยืนยัน mapping กฎ 10 กับ Xendit จริง |

## Tasks (each = one PR เข้า `feature/xendit-payout`, ≤ ~400 LOC ไม่นับไฟล์ข้อมูล/lockfile, ordered, with dependencies)
| ID | Task | ไฟล์ที่น่าจะแตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| KYC-1 | ☑ `@geothai/core` ใน backend: wrapper async `isValidThaiAddress` (ใช้ `match()` ของ library) + `toStoredArea` — โหลดด้วย `await import()` แบบ cache promise (backend `"module": "Node16"` → static import ได้ TS1479) + jest `transformIgnorePatterns` เพิ่ม `@geothai` (แบบ OPS-47) + ตารางกรณี `stored-area-cases.json` + attribution | `apps/backend/package.json` + lockfile, jest config, `src/modules/affiliate/utils/thai-address.ts` + unit, `tools/thai-address/stored-area-cases.json`, `NOTICE` (ข้อมูล), static | ~70 + ~100 test | AC-417 | ADR-053 accepted, PR spec นี้ | — |
| KYC-2 | ☑ model `AffiliatePayeeProfile` (field ตาม Data model รวมบัญชี/ที่อยู่ชื่อไทย/`tax_id`/terms ip-UA/`verification_status`) + migration + key ใน `MedusaService` + validator/normalize (กฎ 1–5) + `getPayeeMissing` (กฎ 7) + key ของ `redactPii` | `models/payee-profile.ts`, `migrations/` + snapshot, `service.ts`, `utils/payee-profile.ts` + unit, `src/lib/redact-pii.ts` + unit, integration modules | ~200 + ~200 test | AC-418 | ADR-051 accepted, KYC-1 | — |
| KYC-3 | ☑ สมัครด้วย body ใหม่ **และยังรับ body เดิม** (กฎ 18a) + `GET/POST /affiliate/me/payee` + workflow upsert (lock, กฎ 11, รีเซ็ตการตรวจ) + middleware สิทธิ์ (`pending` เขียนได้ — กฎ 12) + error codes + `payee_complete` ของ `/affiliate/me` — test เดิมไม่ต้องแก้ | `src/workflows/create-affiliate-account.ts`, `src/workflows/affiliate/payee-profile.ts` (ใหม่), `src/api/affiliate/{register,me,me/payee}/route.ts`, `src/api/affiliate/{middlewares,validators,helpers}.ts`, `modules/affiliate/errors.ts`, integration `affiliate-auth`/`affiliate-payee` | ~240 + ~160 test | AC-419 | KYC-2 | — |
| KYC-4a | ☑ provider `r2-file` (สอง bucket ตาม access/prefix, ทุก method) + dependency `@aws-sdk/*` — ยังไม่ลงทะเบียนใน config (ไม่มีผลกับ runtime) | `src/modules/r2-file/{index,service}.ts` + `__tests__/service.unit.spec.ts`, `apps/backend/package.json` + lockfile | ~170 + ~180 test | AC-434 (ข้อ unit) | ADR-052 accepted (∥ KYC-2/3 — ไม่แตะไฟล์ affiliate) | — |
| KYC-4c | ☑ config ตาม env: ตั้ง `S3_BUCKET` → `r2-file` แทน `file-s3` / dev `file-local` + `private_upload_dir` นอก `static` + guard `KYC_S3_BUCKET` + `check:go-live` + `.env.example` + `.gitignore` + integration `file-local` + ผ่าน `docker-worker-mode` | `src/lib/infra-modules.ts` + `medusa-config.infra.unit.spec.ts`, `src/lib/prod-guards.ts` + unit, `src/scripts/check-go-live.ts` + unit, `.env.example`, `.gitignore`, integration | ~70 + ~150 test | AC-434 (ข้อ integration + `docker-worker-mode`), AC-420 (ข้อ config/guard) | KYC-4a | — |
| KYC-4b | ☑ route อัปโหลด (base64, magic/ขนาด, private, ชื่อไม่มี `/`, แทนที่ + ลบเดิม) + workflow + route stream ของแอดมิน + sizeLimit | `src/workflows/affiliate/payee-document.ts`, `src/api/affiliate/me/payee/documents/[kind]/route.ts`, `src/api/admin/affiliate/affiliates/[id]/payee/documents/[kind]/route.ts`, middlewares, integration | ~180 + ~180 test | AC-420 (ที่เหลือ) | KYC-3, KYC-4c | — |
| KYC-5a | ☑ **(เงิน)** ทางถอนอ่านบัญชี/ความครบจาก profile (withdrawable, POST withdrawals, approve snapshot `destination` + `recipient`, `destination_preview`) + mapping ชื่อ/ที่อยู่ไทยใน `toXenditPayoutRequest` + mock บังคับ address (กฎ 21) + helper integration (profile ครบ + แถวเอกสารปลอมใน DB + verified) + integration หลักของทางถอน | src: `modules/xendit-payout/request.ts`, `modules/affiliate/utils/payout-info.ts`, `workflows/affiliate/{affiliate-withdrawal,approve-affiliate-withdrawal}.ts`, `api/affiliate/me/withdrawable/route.ts`, `api/admin/affiliate/payouts/[id]/route.ts`, `modules/affiliate/errors.ts` (comment), `tools/xendit-mock/server.mjs` · test: `xendit-payout/__tests__/client.unit.spec.ts`, `src/__tests__/xendit-mock.unit.spec.ts`, `utils/__tests__/payout-info.unit.spec.ts`, `workflows/affiliate/__tests__/{approve-affiliate-withdrawal,affiliate-withdrawal}.unit.spec.ts`, `integration-tests/helpers/affiliate-payee.ts`, integration `affiliate-withdrawal-{request,approve}.spec.ts` | ~140 + ~250 test | AC-421 (ยกเว้น "ส่วน KYC-5b") | KYC-2, KYC-3 (ไม่รอ KYC-4a/4b — เอกสารใน helper เป็นแถว DB ปลอม) | — |
| KYC-5b | ☑ integration ที่เหลือซึ่งตั้ง `payout_info` เพื่อเตรียมถอน → helper ของ 5a (แทนค่า setup ล้วน ไม่แก้ค่าที่คาด) | `integration-tests/http/{affiliate-withdrawal-reject,affiliate-settings,affiliate-withdrawal-model,xendit-payout-conflict-guard,xendit-payout-reconcile,xendit-payout-webhook}.spec.ts` | ~180 test | AC-421 ("ส่วน KYC-5b") | KYC-5a | — |
| KYC-5c | ☑ e2e helper `affiliate-payee.ts` + e2e `xp-8b`/`xp-9` ใช้ helper แทน `payout_info` | `apps/storefront/e2e/support/affiliate-payee.ts`, `e2e/{xp-8b-payout-approve,xp-9-portal-withdraw}.spec.ts` | ~140 test | AC-431 | KYC-5a, **KYC-4b** (แก้ 2026-12-20 session หลัก — helper ของ AC-431 อัปเอกสารผ่าน route ของ 4b; เดิมระบุแค่ 5a) | — (e2e เดิมรันใน CI) |
| KYC-6a | ☑ storefront: `pnpm dlx shadcn@4.23.1 add command` + `@geothai/core` + wrapper `searchThaiAddress`/`preloadThaiAddress` (lazy `import()` promise เดียว, normalize, อันดับ, ≤ 20) + `PayeeAddressFields` (Combobox, loading/error, manual) + `PayeeBankFields` — ยังไม่ใส่หน้าใด | `apps/storefront/package.json` + lockfile, `src/components/ui/command.tsx` (CLI), `src/lib/thai-address/**` + Vitest, `src/modules/affiliate/components/payee-fields/**` + Vitest, static | ~260 + ~140 test | AC-432 | ADR-053 accepted, KYC-1 (ตาราง `stored-area-cases.json`) — ∥ KYC-2..5 | — (ยังไม่มีหน้า; qa ใน KYC-6b) |
| KYC-6b0 | ☑ **PR แรกของ stack 6b (backend — ยอมให้แก้ 2026-12-20; แยกตาม review #916)**: route สาธารณะ `GET /store/affiliate/terms-version` + `GET /store/affiliate/banks` + integration 1 ไฟล์ — ไม่แตะ storefront | `apps/backend/src/api/store/affiliate/{terms-version,banks}/route.ts`, `integration-tests/http/affiliate-store-public.spec.ts` | ~40 + ~70 test | AC-442 | KYC-3 (∥ KYC-4..5, 6a) | — |
| KYC-6b | ☑ หน้า `/affiliate/register` ฟอร์มต้นแบบทุกช่อง (ใช้ 6a) **ต้องมี JS + `<noscript>`** (คำตัดสินข้อ 21) + ช่องไฟล์ (ตรวจฝั่ง client; อัปจริงใน 6c1) + terms ip/UA จาก header + หน้า `/affiliate/terms` + ลิงก์จาก login + อ่าน banks/terms-version จาก route ของ 6b0 · ย้าย/ปรับ e2e + static + Vitest เดิมที่อ้างฟอร์มสมัคร emailpass (รายการใน AC-422) · ฟอร์ม LINE → KYC-6b1 | storefront: `app/[countryCode]/(main)/affiliate/{register,terms}/page.tsx`, `modules/affiliate/components/{register-form/**,auth-forms}`, `lib/forms/affiliate.ts`, `lib/data/affiliate-portal.ts` (+ อ่าน banks/terms-version), Vitest, e2e ใหม่ `kyc-6b-affiliate-register.spec.ts` + helper `e2e/support/affiliate-register-form.ts` · e2e/static ที่ปรับ: `affiliate-portal`, `sfui-11b`, `sfui-12c`, `sfui-23`, `sfui-26-feature-field-errors`, `sfui-26n`, `sfui-26o`, `sfui-21-consistency.unit`, `support/sfui-baseline.json` (+ static รายการ path ตาม AC-422) · Vitest เดิม: `src/lib/data/affiliate-portal-field-errors.test.ts`, `src/core-84-gb-affiliate-codes.test.ts`, `src/core-73-register-existing-email.test.ts`, `src/lib/data/affiliate-line.test.ts` (ส่วน emailpass), `src/lib/forms/affiliate.test.ts` | ~300 src + ~450 test (e2e ~300 + Vitest เดิม ~100 ที่ต้องปรับ + ใหม่; เกินเพดานเพราะ test ที่ย้ายบังคับอยู่ PR เดียวกับการย้ายฟอร์ม — ระบุใน PR) | AC-422, AC-423, AC-435, AC-443 | KYC-6b0, KYC-6a | ✓ |
| KYC-6b1 | ☑ ฟอร์มสมัคร LINE (`line-register-form`) ใช้ช่องชุดเดียวกัน (component ร่วมจาก 6a/6b) ส่ง body ใหม่ — ไม่มีอีเมล/รหัสผ่าน ไม่ prefill ชื่อ LINE (ระหว่าง 6b → 6b1 ฟอร์ม LINE ส่ง body เดิมได้ตามกฎ 18a) | `modules/affiliate/components/line-register-form/**` + Vitest, `app/[countryCode]/(main)/affiliate/line/complete/page.tsx` (โหลด banks/terms-version), `lib/forms/affiliate.ts` (`affiliateLineRegisterSchema`), `lib/data/affiliate-portal.ts` (`registerAffiliateWithLine`), e2e `line-8a-portal`, `line-n10-portal-otp-recover`, `line-n11-complete-layout` (ส่วน UI), Vitest เดิม `src/lib/data/{affiliate-line,line-n10-portal-recover}.test.ts` (ส่วน LINE) | ~150 + ~220 test | AC-444 | KYC-6b | ✓ |
| KYC-6b2 | ☑ ปิดช่วงเปลี่ยนผ่าน: ย้าย helper/test ที่สมัคร affiliate ทั้งหมดไป body ใหม่ (integration 11 ไฟล์, `e2e/support/affiliate.ts`, e2e ที่ยิง API ด้วย body เดิมตรง — ฟอร์มย้ายแล้วใน 6b/6b1) แล้ว backend ปฏิเสธ body เดิม + แก้ spec 05 หัวข้อ API ของ register | `src/api/affiliate/validators.ts`, `integration-tests/helpers/` + integration ตาม AC-419, `apps/storefront/e2e/support/affiliate.ts` + e2e ที่ยิง `/affiliate/register` ตรง (grep 2026-12-20): `affiliate-admin-affiliates`, `affiliate-admin-row-actions`, `admin-i18n-affiliate`, `line-8a`, `line-8b`, `line-n10`, `xp-8a`, `kyc-7a-admin-payee` (review #923) | ~20 + ~250 test (เกิน ~400 → แยก integration/e2e เป็นสอง PR) | AC-430 | KYC-6b, **KYC-6b1** (ฟอร์ม LINE ต้องส่ง body ใหม่ก่อนปิด body เดิม) | — (e2e เดิมรันใน CI) |
| KYC-6c1 | ☑ หน้าโปรไฟล์แก้ข้อมูล (component เดียวกัน) + อัปเอกสาร (โปรไฟล์ฟอร์มละไฟล์แบบ progressive; หน้าสมัครอัปหลังสมัคร + notice retry) + `next.config` body limit + สถานะการตรวจ + ลิงก์ในการ์ดถอน | `app/[countryCode]/(main)/affiliate/profile/page.tsx`, `modules/affiliate/components/{payee-form,payee-documents}/**`, `register-form` + `line-register-form` (ขั้นอัปโหลด), `next.config.*`, `withdraw-card/{index.tsx,messages.ts}` + test, e2e | ~270 + ~130 test | AC-428 (ยกเว้นข้อ guard) | KYC-6b, KYC-6b1, KYC-4b, KYC-5a | ✓ |
| KYC-6c2 | ☑ guard ครบทุกช่องรวมเอกสาร (กฎ 19 — ในแต่ละหน้าที่ถูกกัน ไม่ใช่ layout: ดู "วิธีทำ" ของกฎ 19) + helper e2e สมัครพร้อมเอกสาร (กฎ 18d; helper integration ไม่เปลี่ยน — backend ไม่กัน route ตามกฎ 19 และ profile ครบพร้อมเอกสารมีแล้วที่ `createVerifiedPayeeProfile`) — ก่อน push รัน e2e **ทุกไฟล์** ที่เข้า portal · **รวมงานส่งต่อ** (session หลัก 2026-12-20): เบอร์โทรไม่มี +66 ใน UI (คำตัดสินข้อ 22, qa #928 D1), ชื่อ affiliate ใน e2e ผ่าน body สมัคร (follow-up review #927), nits review #928 ข้อ 1, 2, 5 | `app/[countryCode]/(main)/affiliate/{page,programs/page,earnings/page,payouts/page,profile/page}.tsx`, `lib/data/affiliate-portal.ts`, `e2e/support/{affiliate,affiliate-payee}.ts`, e2e `kyc-6c-payee-profile.spec.ts` + e2e ที่สร้าง affiliate นอก helper (`line-8a-portal`, `line-8b-portal-profile-link`) + e2e ที่ส่งชื่อ, `payee-fields/payee-register-sections.tsx`, `payee-form`, `lib/forms/payee-profile.ts`, `withdraw-card` + Vitest | ~120 + ~530 test (+ docs/evidence ~150 — diff จริง; ประมาณเดิม ~60 + ~140 ก่อนรวมงานส่งต่อ) | AC-428 (ข้อ guard + "ทุกไฟล์ e2e ที่เข้า portal ผ่าน") | KYC-6c1, **KYC-6b2** | ✓ |
| KYC-7a | ☑ admin drawer "Payee profile" อ่านอย่างเดียว (เลขบัญชีเต็มสำหรับ manual, ป้าย manual, terms ip/UA) + route `GET /admin/affiliate/affiliates/:id/payee` + ปุ่มเปิดเอกสาร + i18n | `src/api/admin/affiliate/affiliates/[id]/payee/route.ts`, `src/admin/components/affiliate/payee-drawer.tsx` (ใหม่), `affiliates-table` (menuitem), `src/admin/lib/affiliate.ts`, i18n `ecom-affiliate` en/th, integration, e2e | ~220 + ~120 test | AC-424 | KYC-4b (∥ KYC-5/6) | ✓ |
| KYC-7b1 | ☑ backend การตรวจ: verify/reject routes + workflow (lock + `expected_updated_at`) + `verification` ในประตูถอน + helper e2e/integration verify ผ่าน API | `src/workflows/affiliate/payee-verification.ts`, `src/api/admin/affiliate/affiliates/[id]/payee/{verify,reject}/route.ts`, admin `{middlewares,validators}.ts`, `utils/payee-profile.ts`, helpers, integration | ~170 + ~200 test | AC-425 | KYC-5c, KYC-7a | — |
| KYC-7b2 | ☑ admin UI Verify/Reject + ป้าย Pending review ในตาราง (portal แสดงสถานะ/เหตุผลมีแล้วใน KYC-6c1 — ไม่แก้; badge สถานะ + แถวเวลามีแล้วใน KYC-7a — review #923) | `payee-drawer.tsx` + `payee-reject-prompt.tsx`, `affiliates-table`, `src/admin/lib/{affiliate,affiliate-payee}.ts`, i18n, `api/admin/affiliate/affiliates/route.ts` (แนบ `payee_verification_status`), `modules/affiliate/errors.ts` + `payee-verification.ts` (ค่าคงที่ข้อความ error), integration `affiliate-payee-admin`, e2e | ~200 + ~120 test | AC-429 | KYC-7b1, KYC-6c1 | ✓ |
| KYC-8 | ☑ เอกสาร ops: `production.md` — สร้าง R2 สอง bucket (public + custom domain / private ปิด public ทั้งหมด), CORS ของ bucket private (origin admin `PUT` สำหรับ import CSV), env `S3_*` + `KYC_S3_*`, token สิทธิ์ + เพดาน body ที่ reverse proxy + ห้ามทับ cache header ของ `/_next/static` + go-live + runbook bump `@geothai/core` + webhook Xendit ต้องโดเมนจริง + static | `docs/ops/production.md`, `src/__tests__/xendit-ops-docs.unit.spec.ts` | ~60 + ~40 test | AC-426 | KYC-4c (∥ KYC-5..7) | — |
| KYC-10a | ☑ **ลบ `payout_info` ฝั่ง admin UI** (backend ยังรับ key — merge ได้โดยลำพัง): ลบ drawer ข้อมูลรับเงิน + menuitem + `lib/affiliate-account.ts` ส่วน `payoutInfo*`/`PAYOUT_INFO_FIELDS` + type ใน `lib/affiliate.ts` + i18n section `payoutInfo`/`affiliates.actions.payoutInfo` (en/th) + ข้อความ `payouts.errors.payoutInfoRequired` ใหม่ + test/static ที่อ้าง | src: `admin/components/affiliate/{payout-info-drawer (ลบ),affiliates-table}.tsx`, `admin/lib/{affiliate-account,affiliate}.ts`, `admin/i18n/json/{en,th}/ecom-affiliate.json` · test: `admin/lib/__tests__/{affiliate-account,i18n-affiliate}.unit.spec.ts`, `admin/__tests__/medusa-ui.unit.spec.ts` (`:519`, `:568-570`), `src/__tests__/xendit-ops-docs.unit.spec.ts` (`:118-119`), `src/__tests__/xendit-no-promptpay.unit.spec.ts` (รายการไฟล์), e2e `affiliate-admin-affiliates.spec.ts`, `xp-8a-payout-settings.spec.ts` | ~-300 ลบ + ~150 แก้ test | AC-433 (ข้อ KYC-10a) | KYC-7a (drawer ใหม่ก่อนถอดเดิม), KYC-6b2 (`xp-8a` ร่วม — ตัวหลัง sync) | ✓ (ตาราง Affiliates + payouts toast) |
| KYC-10b | ☑ **ลบ `payout_info` ฝั่ง backend**: migration drop column + snapshot, model, validator admin (400 strict), `AFFILIATE_FIELDS`, `update-affiliate` + compensation, `hasPayoutInfo` จาก profile, comment/ชื่อ test ที่เหลือ + static `no-payout-info` (allowlist) · (session หลัก 2026-12-21 — review #930 nit 1) relation `affiliate.payee_profile` ↔ `affiliate_payee_profile.affiliate` + ตาราง admin ขอ `fields=+payee_profile.verification_status` แทนการแนบใน route (AC-448) · (review/qa #937) comment `admin/lib/affiliate.ts` (XP-N8) + i18n en/th `affiliates.subHeading`, `payouts.errors.aboveMaximum` ไม่สื่อว่าแอดมินจัดการข้อมูลรับเงิน (กฎ 22) + หมายเหตุใน spec 08 กฎ 10/AC-52 | src: `modules/affiliate/{models/affiliate.ts,migrations/ + .snapshot-affiliate.json}`, `api/admin/affiliate/{validators,middlewares,affiliates/[id]/route}.ts`, `api/affiliate/{helpers,me/route}.ts`, `workflows/affiliate/update-affiliate.ts`, `admin/lib/affiliate-payout.ts` (comment), `admin/lib/affiliate.ts` (comment + type/`AFFILIATES_TABLE_FIELDS`), `admin/components/affiliate/{affiliates-table,list-table}.tsx`, `api/admin/affiliate/affiliates/route.ts`, `modules/affiliate/models/payee-profile.ts`, `admin/i18n/json/{en,th}/ecom-affiliate.json`, storefront comment (`profile/page.tsx`, `lib/data/affiliate-portal.ts`, `withdraw-card.test.tsx:263`) · test: `api/affiliate/__tests__/has-payout-info.unit.spec.ts`, `workflows/affiliate/__tests__/replace-payout-info.unit.spec.ts` (ลบ), `admin/lib/__tests__/affiliate-withdrawal-review.unit.spec.ts` (ชื่อ test), `src/__tests__/{no-payout-info (ใหม่),xendit-no-promptpay}.unit.spec.ts`, integration `affiliate-admin.spec.ts` (17 จุด), `affiliate-payout-info-replace.spec.ts` (ลบ), `affiliate-auth.spec.ts` (AC-16/39), `affiliate-withdrawal-model.spec.ts` (เคส validator), `affiliate-payee-model.spec.ts` + module `payee-profile.spec.ts` + `affiliate-payee-admin.spec.ts` (AC-448), `admin/__tests__/medusa-ui.unit.spec.ts`, `admin/lib/__tests__/i18n-affiliate.unit.spec.ts`, comment ใน integration อื่น | ~-200 ลบ + ~200 test (เกิน → แยก integration `affiliate-admin`/`affiliate-auth` เป็น KYC-10c) | AC-433 (ที่เหลือ), AC-448 | KYC-10a, KYC-5b, KYC-5c | — |
| KYC-12a | ☑ **ทาง manual ต้อง verified** (กฎ 25): ตรวจ `getPayeeMissing` ใน create draft + mark paid, mark-paid ถือ lock affiliate ก่อน payout-paid, ไม่มี override + ย้าย integration เดิมที่สร้าง/mark paid manual ไปใช้ helper verified | src: `workflows/affiliate/affiliate-payout.ts` (+ unit spy lock), `modules/affiliate/errors.ts` (message) · test: integration ใหม่ `affiliate-manual-payout-verified.spec.ts` + `affiliate-admin`, `affiliate-admin-dates`, `affiliate-reversal`, `affiliate-withdrawal-{approve,model,reject,request}` (setup manual) | ~40 + ~250 test | AC-436 | KYC-7b1 (helper verify ผ่าน API), KYC-5b | — |
| KYC-12b | ☑ e2e admin ที่สร้าง/mark paid payout manual ใช้ helper verified + เคส toast ไม่ verified — **stack กับ KYC-12a** (หลัง 12a e2e เดิมสร้าง payout ไม่ได้) | `apps/storefront/e2e/support/*` (helper), e2e ตาม AC-437 · (session หลัก 2026-12-21) src: `src/admin/components/affiliate/{payout-form,mark-paid-prompt}.tsx`, i18n en/th `payouts.errors.payoutInfoRequired` · test: unit `admin/lib/__tests__/affiliate-withdrawal-review.unit.spec.ts` | ~150 test | AC-437 | KYC-12a, KYC-5c | ✓ (toast) |
| KYC-N1 | ☑ **(เงิน — ประตูก่อน merge develop; review #916)** normalize คำนำหน้าเขตปกครองของที่อยู่กรอกเอง + ชื่อกรุงเทพฯ ตอนบันทึก และไม่เติมคำนำหน้าซ้อนตอน map ไป Xendit (กฎ 27) | `modules/affiliate/utils/payee-profile.ts` (หรือ helper ร่วมใน `utils/thai-address.ts`), `modules/xendit-payout/request.ts` · test: `utils/__tests__/payee-profile.unit.spec.ts`, `xendit-payout/__tests__/client.unit.spec.ts`, integration `affiliate-payee.spec.ts` | ~50 + ~120 test | AC-445 | KYC-5a (`request.ts` ของ 5a) | — |
| KYC-N2 | **(dev only — ไม่ใช่ประตูก่อน merge/go-live; session หลัก 2026-12-21 จาก XP-11 รอบใหม่)** `medusa develop` restart server ทุกครั้งที่ `file-local` เขียนไฟล์ลง `apps/backend/private-uploads/` (`private_upload_dir` ของ KYC-4c อยู่ใต้ cwd ของ backend ที่ watcher ดู) → อัปเอกสาร KYC ใน dev ได้ `ECONNRESET` กลาง request: ย้าย `private_upload_dir` ออกนอก `apps/backend` (เช่นตั้งผ่าน env ของ dev พร้อมค่าเริ่มต้นนอก repo/ใต้ path ที่ watcher ไม่ดู) **หรือ** ให้ watcher ของ `medusa develop` ไม่ดูโฟลเดอร์นี้ (ตรวจ API ของ Medusa 2.23.1 ก่อนเลือก — ห้ามแก้ `node_modules`) โดยคงเงื่อนไข AC-420 (นอก `static`, provider เดียว) — prod ใช้ `r2-file` ไม่กระทบ | `src/lib/infra-modules.ts`, `apps/backend/.gitignore` (ถ้าย้าย path), `src/__tests__/medusa-config.infra.unit.spec.ts`, `docs/ops/production.md` (บรรทัด dev ของ `private-uploads/` ที่ static `xendit-ops-docs.unit.spec.ts` อ้าง) | ~20 + ~40 test | AC-420 (คงเดิม) + unit ใหม่ตอนตั้ง task | KYC-4c | — |
| KYC-N3 | ☑ **(ประตูก่อน go-live — review #928)** เพดาน body ที่ reverse proxy ของ storefront: ข้อยกเว้น path ตรงตัว 11 MB สำหรับหน้าที่อัปเอกสารผ่าน server action (สมัคร, สมัครด้วย LINE, โปรไฟล์ — Next 16 POST ไปที่ URL ของหน้า) + ตัวอย่าง nginx + go-live ข้อ 21 + ADR-052 ภาคผนวก 2026-12-21 | `docs/ops/production.md`, `docs/decisions/ADR-052-affiliate-kyc-documents-storage.md` (ภาคผนวก), `src/__tests__/xendit-ops-docs.unit.spec.ts` | ~30 + ~150 test | AC-447 | KYC-8, KYC-6c1 | — |
| KYC-N4 | ☑ (ไม่ใช่ประตู — follow-up r63, owner อนุมัติ 2026-12-22; base `feature/xendit-payout`; builder ทำเพราะ `docs/ops/**` CI นับเป็นโค้ด backend) คำสั่ง `magick` สร้างภาพสังเคราะห์ใน go-live ข้อ 21 เติม `-depth 8` | `docs/ops/production.md` (บรรทัดเดียวในข้อ 21), `src/__tests__/xendit-ops-docs.unit.spec.ts` | ~1 + ~15 test | AC-453 | — (∥ ทุกแถว r63; ไฟล์ร่วม `production.md` กับ KYC-N2, KYC-9 และ KYC-11 — ตัวหลัง sync) | — |
| KYC-9 | (ไม่ใช่ประตูก่อน merge/go-live — ต้องเสร็จก่อน affiliate รายแรกยุติครบ 365 วัน) ระยะเก็บรูปเอกสาร (กฎ 26): `affiliate.suspended_at` (ตั้ง/ล้างใน `update-affiliate`) + `profile.documents_purged_at` + migration + job `affiliate-kyc-retention` + log audit + runbook ใน `production.md` | `models/{affiliate,payee-profile}.ts`, `migrations/` + snapshot, `workflows/affiliate/update-affiliate.ts`, `src/jobs/affiliate-kyc-retention.ts`, `workflows/affiliate/payee-document.ts` (purge), `docs/ops/production.md`, integration | ~150 + ~180 test | AC-438 | KYC-4b, KYC-10b (migration ต่อกัน) | — |
| KYC-11 | (backlog — ไม่ใช่ประตู; ทำใน PR ที่ bump `@geothai/core` ครั้งแรก) `tools/thai-address/compare-dataset.py` (ย้ายจาก scratchpad) + fixture + test (`python3 -I`) + runbook หา affiliate ที่ที่อยู่หาย (กฎ 23b–c) | `tools/thai-address/**`, `docs/ops/production.md` | ~80 + ~60 test | — (AC ตอนตั้ง task) | KYC-1, KYC-8 | — |

ลำดับ: XP-N16 → XP-N17 → XP-N18 ☑ · KYC-1 → KYC-2 → KYC-3 → (KYC-5a → KYC-5b ∥ KYC-5c — **stack: 5a ทำให้ integration/e2e ที่ตั้ง `payout_info` ถอนไม่ได้ จึงเปิด PR 5a/5b/5c พร้อมกันหรือ train เดียว**)
∥ (KYC-4a [∥ KYC-2/3] → KYC-4c → KYC-4b [หลัง 3] → KYC-7a ∥ KYC-8 [หลัง 4c]) — **KYC-5c ต้องรอ KYC-4b** (helper AC-431 อัปเอกสารผ่าน route ของ 4b — session หลัก 2026-12-20; 5a/5b ไม่รอ 4b)
→ train 5a/5b/5c รวมได้เมื่อ 4b merge แล้ว · KYC-5a → KYC-N1 · KYC-6b0 (หลัง 3) · KYC-6a ∥ KYC-2..5 (หลัง KYC-1) → KYC-6b (หลัง 6b0) → KYC-6b1 → KYC-6b2 → KYC-6c1 (หลัง 6b1, 4b, 5a) → KYC-6c2 · KYC-7b1 (หลัง 5c + 7a) → KYC-7b2 ·
KYC-10a (หลัง 7a) → KYC-10b (หลัง 10a, 5b, 5c) → XP-11 รอบใหม่ · KYC-7b1 → (KYC-12a + 12b stack/train เดียว) · KYC-9 หลัง KYC-10b (migration) ·
spec 12 XP-N19..N23 (หักภาษี — ประตูก่อน go-live; N19/N20/N22/N23 train เดียว) หลัง KYC-5c, KYC-12a/12b · การอ้าง `payout_info`/`payoutInfo` ใน `apps/` (grep 2026-12-20 ที่ head ของ PR นี้: 57 ไฟล์) แบ่งครบใน KYC-5a/5b/5c/10a/10b
+ ชื่อที่คงไว้ตามกฎ 22 (storefront `has_payout_info`/`payout_info_required`/notice `"payout_info"`: `af-24-portal-estimate.test.ts`, `af-8c-portal.test.ts`, `af-n3-portal-polish.test.ts`,
`xp-9-portal-withdraw.test.ts`, `lib/data/affiliate-portal.ts`, `withdraw-card/messages.ts` — ข้อความ notice เปลี่ยนใน KYC-6c1; admin `payouts-table.tsx` key `payoutInfoRequired`/`payoutInfoLoad`) ·
ไฟล์ร่วม: `src/api/affiliate/middlewares.ts` (KYC-3/4b), `modules/affiliate/errors.ts` (KYC-3/5a/7b1), `lib/data/affiliate-portal.ts` (KYC-6b/6b1/6c1/6c2/10b), `lib/forms/affiliate.ts` + `line-register-form` (KYC-6b ↔ 6b1 ↔ 6c1), `line-8a`/`line-n10` (KYC-6b1 UI ↔ 6b2 API body), `withdraw-card` (KYC-6c1/10b comment),
`src/api/affiliate/validators.ts` + helper สมัคร (KYC-3 ↔ KYC-6b2), `e2e/support/affiliate.ts` (KYC-6b2 ↔ KYC-6c2), `integration-tests/helpers/` (KYC-5a ↔ 6b2 ↔ 6c2 ↔ 7b1),
`affiliates-table.tsx` + i18n (KYC-7a ↔ 7b2 ↔ 10a), `xp-8a-payout-settings.spec.ts` (KYC-6b2 ↔ 10a), `affiliate-withdrawal-model.spec.ts` (KYC-5b ↔ 10b), `xendit-no-promptpay.unit.spec.ts` (KYC-10a ↔ 10b),
migration ของ module `affiliate` (KYC-2 → KYC-10b → แล้ว KYC-9 กับ XP-N19 ทีละตัว — ไม่ทำขนาน), `workflows/affiliate/affiliate-payout.ts` (KYC-12a ↔ XP-N19),
`workflows/affiliate/update-affiliate.ts` (KYC-10b ↔ KYC-9), `package.json` + lockfile (KYC-1 backend ↔ KYC-6a storefront — ตัวหลัง sync) ·
**ประตูก่อน merge `feature/xendit-payout` → develop (spec 12 กฎ 21)**: ทุกแถวข้างบน (ยกเว้น KYC-9, KYC-11, KYC-N2 (dev only); **รวม KYC-6b0, KYC-6b1, KYC-N1**) + XP-N16..N18 แล้ว XP-11 ผ่านด้วยชื่อ/ที่อยู่จาก profile ที่ verified ·
**ประตูก่อน go-live (ไม่ใช่ก่อน merge)**: XP-N19..N23 ของ spec 12 (หักภาษี ณ ที่จ่าย — `check:go-live` FAIL เมื่อยังไม่ตั้งอัตรา)

## Open questions (เรียงตามที่ block งาน)
none — owner ตัดสินครบ 2026-12-20 ("ตามที่คุณแนะนำ" — หัวข้อคำตัดสินข้อ 17–20)
- หมายเหตุถึงนักบัญชี (ไม่ block — ปรับค่า/backlog ได้ภายหลัง): (1) ค่าคอม affiliate บุคคลหัก 3% เหมาได้ไหม หรือต้องคำนวณแบบ ม.50(1) อัตราก้าวหน้าต่อคนต่อปี (ระบบทำแบบอัตราเดียวตั้งค่าได้ —
  spec 12 กฎ 43; ก้าวหน้า = backlog) (2) ยื่น ภ.ง.ด.1 หรือ ภ.ง.ด.3 (3) ยอดจ่ายน้อยต้องหักไหม/มีเกณฑ์ขั้นต่ำ (4) ระยะเก็บรูปเอกสาร 1 ปีหลังยุติ และข้อมูลภาษี ≥ 5 ปี (กฎ 26) ถูกต้องไหม
  — ข้อ (1)–(2) รวมกับการปัดเศษ ถามละเอียดที่ spec 12 Open questions Q-XP-11 (แบบ/รหัส/ก้าวหน้า — block XP-N24 และ go-live) และ Q-XP-16 (ปัดเศษ) (owner 2026-12-21)
- ประวัติคำถาม (ก่อนตัดสิน) — ข้อความเดิมด้านล่างคงไว้เป็นบันทึก:
1. ~~**Q-KYC-17 หักภาษี ณ ที่จ่าย**~~ → คำตัดสินข้อ 19 (ไม่ block งาน KYC แต่**กระทบสูตรยอดโอนของ spec 12** — รอนักบัญชี): ค่าคอมที่จ่ายบุคคลอาจต้องหักภาษี ณ ที่จ่าย (ม.50(1)) ยื่น ภ.ง.ด.1 และออกหนังสือรับรอง 50 ทวิ —
   ระบบยังไม่มี (spec 12 กฎ 3: `net_amount = amount − fee` ไม่มีภาษี) · (ก) ทำในระบบ: เพิ่ม `withholding_tax` ใน payout (snapshot อัตรา/ยอด, MathBN), `net_amount = amount − fee − withholding_tax`,
   portal/admin แสดง, รายงานต่อเดือนสำหรับ ภ.ง.ด.1, ออก 50 ทวิ → spec ใหม่ + กระทบ request ของ Xendit/ขั้นต่ำ/เพดาน (spec 12 กฎ 3–4, 37) (ข) นักบัญชีทำนอกระบบ: ระบบส่งออกข้อมูล
   (ชื่อ, `tax_id`, ที่อยู่, ยอดจ่ายรายเดือน) ให้นักบัญชี — แต่ยอดที่โอนต้องหักแล้วหรือไม่ยังต้องตัดสิน (ค) ไม่หัก (ถ้านักบัญชียืนยันว่าไม่ต้อง) — **แนะนำ**: ถามนักบัญชีก่อน merge เข้า develop เพราะ (ก)
   เปลี่ยนยอดที่โอนจริง; ข้อมูลที่ต้องใช้ (ชื่อ + `tax_id` 13 หลัก + ที่อยู่) เก็บครบแล้วใน spec นี้
2. ~~**Q-KYC-15 ทาง manual ต้อง verified ไหม**~~ → คำตัดสินข้อ 17 (ต้อง verified, ไม่มี override): ตอนนี้ (กฎ 8) แอดมินสร้าง payout manual ได้โดยไม่ตรวจ profile — (ก) คงเดิม (แอดมินดูป้ายสถานะใน drawer เอง)
   (ข) สร้าง payout manual ได้เฉพาะ `verified` — **แนะนำ (ก)** (manual เป็นทางสำรองเมื่อ Xendit มีปัญหา) · ผลค้นคว้า (ไม่ใช่คำปรึกษากฎหมาย): กฎหมายไม่บังคับ "verified";
   ด้านภาษีต้องมี ชื่อ + เลขผู้เสียภาษี 13 หลัก + ที่อยู่ ของผู้รับก่อนจ่าย**ทุกทาง** (หนังสือรับรอง 50 ทวิ ตามประกาศอธิบดีกรมสรรพากร ฉบับที่ 186) — ทาง manual ก็ต้องมีข้อมูลนี้
   (ช่องเหล่านี้บังคับตั้งแต่สมัครแล้ว — กฎ 2); เก็บข้อมูลภาษี ≥ 5 ปีหลังปิดบัญชี (พ.ร.บ.การบัญชี ม.14 — Q-KYC-6)
3. ~~**Q-KYC-16 แหล่ง ip ของการยอมรับข้อตกลงที่เชื่อถือได้**~~ → คำตัดสินข้อ 18 (`CF-Connecting-IP`) (ไม่ block — ค่าเริ่มต้นระหว่างรอ: ค่าแรกของ `x-forwarded-for` ซึ่งปลอมได้ บันทึกเป็นหลักฐานประกอบ — กฎ 16): หน้า storefront บน production
   อยู่หลังอะไร — (ก) Cloudflare (proxied) → ใช้ `CF-Connecting-IP` (Cloudflare ตั้งเองทับค่าที่ client ส่ง) (ข) reverse proxy ของเราเอง (nginx ฯลฯ) ที่ตั้ง `X-Real-IP` จาก socket → ใช้ header นั้น
   (ค) ไม่ทราบ/ยังไม่ deploy → คงค่าเริ่มต้น — **แนะนำ (ก) ถ้าใช้ Cloudflare** (owner ใช้ Cloudflare tunnel อยู่แล้วตอนทดสอบ); เปลี่ยนแหล่งที่ helper เดียวของ storefront + ข้อใน `production.md`
4. ~~**Q-KYC-6 ระยะเวลาเก็บรูปบัตร/รูปสมุดบัญชี (PDPA)**~~ → คำตัดสินข้อ 20 (รูป: ตลอดที่เป็น affiliate + 1 ปีหลังยุติ; ข้อมูลภาษี ≥ 5 ปี) (block KYC-9 เท่านั้น — รอ owner/นักบัญชี): **แยกจากข้อมูลภาษี** (ชื่อ, `tax_id`, ที่อยู่, ยอดจ่าย — เก็บ ≥ 5 ปีหลังปิดบัญชีตาม
   พ.ร.บ.การบัญชี ม.14 ไม่ลบก่อน) · สำหรับรูป: (ก) เก็บตลอดที่เป็น affiliate + 5 ปีหลังจ่ายครั้งสุดท้ายแล้วลบ (ข) ลบหลังแอดมินตรวจผ่าน (ค) ตามที่ปรึกษากฎหมาย — **แนะนำ**: ถามที่ปรึกษา/นักบัญชีก่อน;
   ระหว่างนี้ (ก) + ลบรูปเมื่อ affiliate ขอลบบัญชีและไม่มียอดค้าง (ข้อมูลภาษีคงไว้ตามกฎหมาย)
- ตอบแล้ว (owner 2026-12-20 → หัวข้อคำตัดสิน): ~~Q-KYC-0~~ ใช่, ~~Q-KYC-1~~ ข, ~~Q-KYC-2~~ ก, ~~Q-KYC-3~~ ข, ~~Q-KYC-4~~ ค, ~~Q-KYC-5~~ ก, ~~Q-KYC-7~~ ก, ~~Q-KYC-8~~ ก,
  ~~Q-KYC-9~~ ทุกช่องรวมเอกสาร, ~~Q-KYC-10~~ ข (ไม่มีค่าเริ่มต้น), ~~Q-KYC-11~~ ข (แอดมินแก้ไม่ได้), ~~Q-KYC-12~~ ชื่อ-นามสกุลแยกสองช่อง, ~~Q-KYC-13~~ ก, ~~Q-KYC-14~~ provider `r2-file` สอง bucket (คำตัดสินข้อ 16), ~~Q-KYC-15~~ ต้อง verified (ข้อ 17), ~~Q-KYC-16~~ `CF-Connecting-IP` (ข้อ 18),
  ~~Q-KYC-17~~ หักภาษีในระบบ อัตราตั้งค่าได้ (ข้อ 19), ~~Q-KYC-6~~ รูป +1 ปีหลังยุติ / ภาษี ≥ 5 ปี (ข้อ 20), อีเมลแจ้งเมื่อแก้บัญชี = ไม่ส่งใน v1,
  ~~Q-KYC-18~~ (ถามในชื่อ "Q-KYC-17") หน้าสมัครต้องมี JavaScript + `<noscript>` (ข้อ 21)
