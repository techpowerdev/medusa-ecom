# ADR-051 ข้อมูลผู้รับเงินของ affiliate (payee profile) รวมบัญชีธนาคาร แยก model ใน module `affiliate` — บุคคลธรรมดาก่อน ขยายนิติบุคคลได้

สถานะ: **accepted** (owner อนุมัติ 2026-12-20 หลังอ่าน PR #902) · ประวัติ: (planner 2026-12-20; แก้ตามคำตอบ owner Q-KYC-1/2/3 + review #898; **รอบสอง 2026-12-20**: บัญชีธนาคารย้ายเข้า profile + ลบ `payout_info`, แอดมินแก้ไม่ได้,
`tax_id`, terms ip/user agent, ชื่อ/ที่อยู่ไทยไป Xendit)
เกี่ยวข้อง: spec 13 (`docs/spec/13-affiliate-payee-profile.md`), spec 12 (กฎ 5–9, 17, 21, 23, 30, 40, 41, 42), spec 05 (กฎ 8, 34, 39, Q5, Q6), ADR-050, ADR-052, ADR-053
branch: `feature/xendit-payout`

## บริบท
- XP-11 (Xendit test mode จริง 2026-12-20): `POST /v3/payouts` ได้ 400 `API_VALIDATION_ERROR` เมื่อ `recipient.address` มีแค่ `{ country: "TH" }` — ต้องมี `city` + `street_line_1`;
  probe รอบสอง: ชื่อ/ที่อยู่**ภาษาไทยทั้งหมด**ใน `given_name`/`surname`/`street_line_1`/`city`/`province_state` → `ACCEPTED` → `SUCCEEDED`; idempotency key ยังใช้ได้หลัง ~65 นาที
- `toXenditPayoutRequest` เดา `given_name`/`surname` จากการแยก `account_name` ด้วยช่องว่าง (ผิดเมื่อมีคำนำหน้า/ชื่อคำเดียว)
- owner (2026-12-20) ให้เก็บข้อมูลครบตามฟอร์มต้นแบบ "สมัครสมาชิกโปรแกรม KhumKha Affiliate" (ประเภทบัญชี, ชื่อ-นามสกุล, เลขบัตร, ที่อยู่, รูปบัตร, เบอร์, อีเมล, บัญชีธนาคาร + รูปสมุดบัญชี, ข้อตกลง)
- เดิม: `affiliate.payout_info` (JSON — แอดมินกรอก, spec 05 Q5) เป็นปลายทางโอนของ spec 12 ทั้งชุด (~49 ไฟล์ใน `apps/` อ้างถึง ณ 6c8766ca)
- แบบของผู้ให้บริการจ่ายเงิน: Opn/Omise Recipient ฝังบัญชีธนาคารใน recipient; Stripe Connect/Adyen ผูกบัญชีรับเงินกับ legal entity/account holder ที่ผ่าน KYC — ข้อมูลตัวตนกับบัญชีปลายทางอยู่ก้อนเดียวกันและถูกตรวจด้วยกัน
- OpenAPI v3 ของ Xendit: `recipient.type` = `INDIVIDUAL` | `BUSINESS`; `given_name`/`surname` ≤ 50; `address.*` ≤ 255; `details.*` ไม่บังคับ

## ทางเลือกและการตัดสินใจ

### D1 ที่เก็บข้อมูล
1. **[เลือก]** model ใหม่ `AffiliatePayeeProfile` ใน module `affiliate` เดิม 1:1 กับ `affiliate` (`affiliate_id` unique) — ตัวตน/ติดต่อ/ที่อยู่/**บัญชีธนาคาร**/เอกสาร/ข้อตกลง/การตรวจ
2. คอลัมน์ใน `affiliate` — ตารางที่ทุก route อ่านพองด้วย PII, เสี่ยงหลุดผ่าน `fields` ของ admin list
3. ขยาย `payout_info` JSON — validator/allow-list ซับซ้อน, แทนที่ทั้งก้อนแล้วข้อมูลอื่นหาย
4. module ใหม่ — ไม่จำเป็น (CLAUDE.md ข้อห้าม 3)

### D2 บัญชีธนาคารอยู่ใน profile และลบ `payout_info` (owner 2026-12-20 รอบสอง — แทน D2 ฉบับแรกที่ให้เขียน `payout_info`)
- field `bank_code`, `bank_account_number`, `bank_account_name` ใน profile (ชื่อธนาคารอ่านจาก `banks.ts`); การตรวจรูปแบบ/ความพร้อมใช้ฟังก์ชันเดิมของ spec 12 กฎ 7/41
- **เหตุผล**: บัญชีปลายทางเป็นส่วนหนึ่งของตัวตนผู้รับที่แอดมินตรวจพร้อมรูปสมุดบัญชี (แบบ Opn/Stripe/Adyen) — แยกสองที่ทำให้ต้องรีเซ็ตการตรวจข้ามตาราง/workflow และ snapshot ต้องรวมจากสองแหล่ง
- ทางที่ไม่เลือก: คง `payout_info` เป็นที่เก็บบัญชี (ฉบับแรก) — ต้องดูแลสองที่ + แอดมินแก้ได้ (ขัด D2c)
- ยังไม่ go-live → migration ลบคอลัมน์ `affiliate.payout_info` ได้ (spec 13 กฎ 22); ข้อมูลทดสอบในเครื่อง/CI หายไปกับคอลัมน์ (ไม่ย้าย); payout ที่ snapshot `destination` แล้วไม่กระทบ
- ทาง manual (spec 05): แอดมินอ่านบัญชีจาก drawer "Payee profile" (เลขเต็ม — ADR-052 D4) แล้วโอนเอง
- ลำดับงาน: ทางถอนเปลี่ยนไปอ่าน profile ก่อน (KYC-5a/5b/5c — stack) → ถอด drawer admin (KYC-10a) → ลบคอลัมน์/validator (KYC-10b) — แต่ละขั้น merge ได้โดย CI เขียว
- ชื่อที่ไม่ rename (ลด churn — session หลัก 2026-12-20): `has_payout_info`, `AFFILIATE_PAYOUT_INFO_REQUIRED`/`payout_info_required`, notice reason `"payout_info"`; static ตรวจ token
  `payout_info`/`payoutInfo`/`PayoutInfo` แบบ word boundary + allowlist ทีละไฟล์ (spec 13 AC-433)

### D2b ฟอร์มสมัครเดียว (owner Q-KYC-1 = ข)
- `POST /affiliate/register` รับทุกช่องที่เป็นข้อความ (ชื่อ, `tax_id`, เบอร์, อีเมลติดต่อ, ที่อยู่, บัญชี, ข้อตกลง) และ workflow สมัครสร้าง `affiliate` + profile ก่อน `setAuthAppMetadataKeyStep` (step สุดท้าย);
  เอกสารอัปโหลดหลังได้ token; `Affiliate.name` = ชื่อ + นามสกุล
- ช่วงเปลี่ยนผ่าน: KYC-3 รับทั้ง body เดิม `{ name, code }` (ไม่มี profile) และ body ใหม่; KYC-6b2 ย้าย test แล้วปิด body เดิม; guard (KYC-6c2) หลัง 6b2
- ต้องกรอกครบทุกช่องรวมเอกสาร (owner Q-KYC-9) ก่อนใช้หน้าอื่นของ portal — บังคับที่ layout ของ portal (spec 13 กฎ 19)
- ชื่อ-นามสกุลแยกสองช่อง (owner อนุมัติ); อีเมลติดต่อไม่มีค่าเริ่มต้น (owner Q-KYC-10 = ข)
- `tax_id` แทน `national_id`: บุคคล = เลขประจำตัวประชาชน 13 หลัก (= เลขผู้เสียภาษี); นิติบุคคลใช้ field เดียวกันเป็นเลขทะเบียน 13 หลักภายหลัง
- หลักฐานการยอมรับข้อตกลง: `terms_version`, `terms_accepted_at`, `terms_ip`, `terms_user_agent` (แบบ Stripe `tos_acceptance`) — ip/user agent มาจาก request ของผู้ใช้ที่ storefront ส่งต่อ
  — ip = header `CF-Connecting-IP` (owner 2026-12-20 Q-KYC-16: storefront production หลัง Cloudflare แบบ Proxied) ไม่มี → `null`; ไม่ใช้ `x-forwarded-for` (client ปลอมได้);
  เงื่อนไข ops: origin รับ request ผ่าน Cloudflare เท่านั้น (Tunnel หรือ allowlist IP ของ Cloudflare); ยังเป็น**หลักฐานประกอบ** (ผู้เรียก API ตรงด้วย token ของตัวเองใส่ค่าใน body เองได้)

### D2c การตรวจของแอดมิน (owner Q-KYC-2 = ก, Q-KYC-11 = ข)
- `verification_status` (`pending_review` | `verified` | `rejected`); ทุกการเขียนของ affiliate รีเซ็ตเป็น `pending_review`; verify ส่ง `expected_updated_at`; ถอนได้เมื่อ `verified` เท่านั้น
- **แอดมินแก้ข้อมูล/บัญชีไม่ได้** — เห็นอย่างเดียว + verify/reject (affiliate เป็นผู้แก้คนเดียว → ข้อมูลที่ verify คือสิ่งที่เจ้าของบัญชีกรอกเอง ไม่มีการแก้แทนที่ตรวจย้อนไม่ได้)
- ไม่ส่งอีเมลแจ้งเมื่อแก้บัญชีใน v1

### D3 นิติบุคคลภายหลัง (ขยายได้โดยไม่รื้อ)
- `account_type` enum `individual` | `business` ตั้งแต่แรก (default `individual`); v1 รับเฉพาะ `individual`
- field เฉพาะนิติบุคคล (`business_name`, หนังสือรับรอง ฯลฯ) ยังไม่สร้าง — เพิ่มเป็นคอลัมน์ nullable + เอกสาร kind ใหม่; `getPayeeMissing` และ mapping ไป Xendit เป็น `switch (account_type)`
- UI: radio "นิติบุคคล" disabled + "เร็วๆ นี้"

### D4 ส่งอะไรให้ Xendit
- **[เลือก]** `given_name` = ชื่อ, `surname` = นามสกุล, `account_holder_name` = ชื่อบัญชี, `address` 6 field เป็น**ภาษาไทย** (probe ยืนยันแล้ว): `street_line_1` = ที่อยู่ที่พิมพ์,
  `street_line_2` = แขวง/ตำบล, `city` = เขต/อำเภอ, `province_state` = จังหวัด, `postal_code`, `country: "TH"` (คำนำหน้าตามจังหวัด — ADR-053 D3)
- **ไม่ส่ง** `details.*` (อีเมล, เบอร์, เลขบัตร) — ใช้ข้อมูลเท่าที่จำเป็น (PDPA)
- ไม่ต้องมีชื่ออังกฤษ (ไม่ใช้ `*_non_roman`)

### D5 snapshot ผู้รับเข้า `destination` ตอนอนุมัติครั้งแรก
- spec 12 กฎ 8 ห้ามเขียน `destination` ทับ → บัญชี + ชื่อ + ที่อยู่อยู่ใน snapshot เดียวกัน (`destination` + `destination.recipient`) ไม่อ่าน profile สดตอน resend

### D6 ความพร้อมก่อนถอน
- ถอนผ่าน Xendit ได้เมื่อ profile ครบตาม spec 13 กฎ 7 รวม `verified`; **ทาง manual ก็ต้อง verified** (owner 2026-12-20 Q-KYC-15 — สร้าง draft และ mark paid; ไม่มี override ของแอดมิน
  — spec 13 กฎ 25) เหตุผล: กันบัญชีถูกยึดแล้วเปลี่ยนเลขบัญชีแล้วให้แอดมินโอนมือ + ภาษีบังคับชื่อ/`tax_id`/ที่อยู่ก่อนจ่ายทุกทางอยู่แล้ว · ทางที่ไม่เลือก: manual ไม่ตรวจ (ทางสำรองเร็วกว่าแต่เปิดช่องข้างต้น)

## ผลที่ตามมา
- module `affiliate` มี model เพิ่ม 1 ตัว + migration (KYC-2) และ migration ลบ `payout_info` (KYC-10b); `MedusaService({ …, AffiliatePayeeProfile })` + test `query.graph`
- spec 05 กฎ 8/34/39 และ AC-16/39/45/46, spec 12 กฎ 5–9/17/23/30/36a/41a อ่านตาม spec 12 กฎ 42 / spec 13 กฎ 22 (แก้ในเอกสารแล้วใน PR นี้)
- test ทุกไฟล์ที่ตั้ง `payout_info` ผ่าน admin API ย้ายไป helper สร้าง profile (KYC-5a/5b) — ก้อนงาน test ใหญ่ที่สุดของชุด
- body ของ `POST /affiliate/register` เปลี่ยน → test เดิมทุกไฟล์ที่สมัคร affiliate ย้ายใน KYC-6b2
- ความเสี่ยงบัญชีถูกยึดแล้วเปลี่ยนบัญชีรับเงิน: กันด้วยล็อกแก้ระหว่างมีคำขอค้าง (spec 13 กฎ 11) + ตรวจใหม่ทุกครั้งที่แก้ (D2c)
