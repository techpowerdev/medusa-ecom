# ADR-051 ข้อมูลผู้รับเงินของ affiliate (payee profile) แยก model ใน module `affiliate` — บุคคลธรรมดาก่อน ขยายนิติบุคคลได้

สถานะ: proposed (planner 2026-12-20; แก้ตามคำตอบ owner Q-KYC-1/2/3 + review #898 วันเดียวกัน)
เกี่ยวข้อง: spec 13 (`docs/spec/13-affiliate-payee-profile.md`), spec 12 (กฎ 7, 8, 11, 17, 21, 23, 40), spec 05 (กฎ 8, Q5, Q6), ADR-050, ADR-052, ADR-053
branch: `feature/xendit-payout` (เงื่อนไขของการโอน Xendit — ดูบริบท)

## บริบท
- XP-11 (Xendit test mode จริง 2026-12-20): `POST /v3/payouts` ได้ 400 `API_VALIDATION_ERROR` ทุกครั้งที่ `recipient.address` มีแค่ `{ country: "TH" }` — ต้องมี `city` + `street_line_1`;
  เติมที่อยู่แล้ว SWIFT `KASITHBK`/`SICOTHBK` → SUCCEEDED ใน ~3 นาที → **โอนผ่าน Xendit ไม่ได้เลยถ้าไม่มีที่อยู่จริงของผู้รับ**
- `toXenditPayoutRequest` (`modules/xendit-payout/request.ts:125-127` ที่ head `25ff1569`) เดา `given_name`/`surname` จากการแยก `account_name` ด้วยช่องว่าง (ผิดเมื่อมีคำนำหน้า/ชื่อคำเดียว)
- owner (2026-12-20) เลือก "ก: เก็บที่อยู่จริงของ affiliate" และให้เก็บข้อมูลครบตามฟอร์มต้นแบบ "สมัครสมาชิกโปรแกรม KhumKha Affiliate":
  ประเภทบัญชี (บุคคลธรรมดา/นิติบุคคล — ทำเฉพาะบุคคลธรรมดา แต่ขยายได้), ชื่อ-นามสกุลตามบัตร*, เลขบัตรประชาชน, ที่อยู่ตามบัตร (จังหวัด → อำเภอ → ตำบล → รหัสไปรษณีย์),
  รูปบัตรประชาชน, เบอร์โทร* (+66), อีเมลติดต่อ*, บัญชีธนาคาร (ชื่อบัญชี, ธนาคาร, เลขที่, รูปสมุดบัญชี), checkbox ยอมรับข้อตกลงโปรแกรม
- ปัจจุบัน: `affiliate` มี `name`, `email` (จาก auth identity — spec 05 กฎ 13), `payout_info` (JSON — แอดมินกรอก, spec 05 Q5) ซึ่ง spec 12 ทั้งชุดใช้เป็นปลายทางโอน
- OpenAPI v3 (docs.xendit.co `create-payout-v3`, ดึง 2026-12-20): `recipient.type` = `INDIVIDUAL` | `BUSINESS` (`business_name` ≤ 50 เมื่อ BUSINESS;
  `given_name`/`surname` ≤ 50 เมื่อ INDIVIDUAL); `address` = `country`, `province_state`, `city`, `street_line_1`, `street_line_2`, `postal_code` (≤ 255 ทุกตัว);
  `details` (ไม่บังคับ) มี `personal_email`, `personal_mobile_number`, `personal_id_type`/`personal_id_value`, `registration_number` ฯลฯ

## ทางเลือกและการตัดสินใจ

### D1 ที่เก็บข้อมูล
1. **[เลือก]** model ใหม่ `AffiliatePayeeProfile` ใน module `affiliate` เดิม ความสัมพันธ์ 1:1 กับ `affiliate` (`affiliate_id` unique) — ข้อมูลตัวตน/ติดต่อ/ที่อยู่/เอกสาร/การยอมรับข้อตกลง
2. เพิ่มคอลัมน์ใน `affiliate` — ตารางที่ทุก route ของ portal/admin อ่านพองขึ้นด้วย PII ที่ส่วนใหญ่ไม่ต้องใช้ เสี่ยงหลุดผ่าน `fields` ของ admin list
3. เก็บใน `payout_info` JSON — validator/allow-list ซับซ้อน และ spec 12 กฎ 23 แทนที่ทั้งก้อน (แก้บัญชีแล้วที่อยู่หาย)
4. module ใหม่ — ข้อมูลผูกกับ affiliate ใน module เดียว ไม่จำเป็น (CLAUDE.md ข้อห้าม 3)

### D2 บัญชีธนาคารอยู่ที่ `payout_info` เดิม (ไม่ซ้ำใน profile)
- ส่วน "บัญชีธนาคาร" ของฟอร์มเขียน `payout_info` แบบ `BANK_ACCOUNT` (แทนที่ทั้งก้อน — spec 12 กฎ 23) ผ่าน workflow เดียวกับ profile
  → `isXenditPayoutReady`, snapshot `destination`, mask และ test ของ spec 12 ใช้ต่อได้ไม่ต้องรื้อ; profile เก็บเฉพาะรูปสมุดบัญชี
- ปลายทางถอนแบบ PromptPay ถูกตัด (owner 2026-12-20 Q-KYC-3 = ข — spec 12 กฎ 41, XP-N17/N18; PromptPay ของ checkout ลูกค้าผ่าน Stripe ไม่เกี่ยว) → `payout_info` เป็นบัญชีธนาคารอย่างเดียว; แอดมินยังแก้ใน drawer ได้ แต่ต้อง verify ใหม่ (spec 13 กฎ 20)

### D2b ฟอร์มสมัครเดียว (owner 2026-12-20 Q-KYC-1 = ข)
- `POST /affiliate/register` รับช่อง * ของ profile (+ ที่อยู่/บัญชีถ้ามี) และ workflow สมัคร (`src/workflows/create-affiliate-account.ts`) สร้าง `affiliate` + profile (+ `payout_info`)
  ก่อน `setAuthAppMetadataKeyStep` (step สุดท้ายตามเดิม); `Affiliate.name` = ชื่อ + นามสกุล; เอกสารอัปโหลดหลังได้ token; แก้ภายหลังในหน้าโปรไฟล์
- **ช่วงเปลี่ยนผ่าน** (session หลัก 2026-12-20, review #898 รอบสอง): KYC-3 รับทั้ง body เดิม `{ name, code }` (affiliate ไม่มี profile) และ body ใหม่ → test 11 ไฟล์ integration + e2e ที่สมัครแบบเดิม
  ไม่แดงระหว่างทาง; KYC-6a2 ย้าย helper/test ไป body ใหม่แล้วปิด body เดิม; guard กรอกก่อนใช้หน้าอื่น (KYC-6c2) ทำหลัง 6a2 เท่านั้น
- ชื่อ-นามสกุลเก็บและกรอกแยกสองช่อง (owner อนุมัติ 2026-12-20 — ต่างจากต้นแบบที่มีช่องเดียว)

### D2c การตรวจของแอดมิน (owner 2026-12-20 Q-KYC-2 = ก)
- `verification_status` (`pending_review` | `verified` | `rejected`) อยู่ใน profile ตั้งแต่ migration แรก; ทุกการเขียนของ affiliate (และการแก้ `payout_info` ของแอดมิน) รีเซ็ตเป็น `pending_review`;
  verify ส่ง `expected_updated_at` กันอนุมัติข้อมูลที่เพิ่งเปลี่ยน; ถอนได้เมื่อ `verified` เท่านั้น — ไม่ส่งอีเมลแจ้งเมื่อแก้บัญชีใน v1

### D3 นิติบุคคลภายหลัง (ขยายได้โดยไม่รื้อ)
- `account_type` enum `individual` | `business` ใน model ตั้งแต่แรก (default `individual`); v1 validator รับเฉพาะ `individual` (`business` → 400 `AFFILIATE_ACCOUNT_TYPE_UNSUPPORTED`)
- field เฉพาะนิติบุคคล (`business_name`, เลขทะเบียน, ที่อยู่สำนักงาน, หนังสือรับรอง) **ยังไม่สร้าง** — เพิ่มเป็นคอลัมน์ nullable + เอกสาร kind ใหม่ในอนาคต;
  ฟังก์ชันที่ตัดสินความครบ (`getPayeeMissing`) และ mapping ไป Xendit (`recipientOf`) เป็น `switch (account_type)` → เพิ่มแขนง `business` (`type: "BUSINESS"`, `business_name`)
- UI: radio ประเภทบัญชีแสดงสองตัวเลือก ตัว "นิติบุคคล" disabled พร้อมข้อความ "เร็วๆ นี้"

### D4 ส่งอะไรให้ Xendit
- **[เลือก]** ส่งเท่าที่ schema บังคับ + ชื่อจริง: `given_name` = ชื่อ, `surname` = นามสกุล (ไม่แยกจาก `account_name` อีก), `address` ครบ 6 field จาก snapshot
  (`street_line_1` = ที่อยู่ที่พิมพ์, `street_line_2` = ตำบล/แขวง, `city` = อำเภอ/เขต, `province_state` = จังหวัด — ชื่ออังกฤษจาก dataset ADR-053, `postal_code`, `country: "TH"`)
- **ไม่ส่ง** `details.*` (อีเมล, เบอร์, เลขบัตร) — หลักใช้ข้อมูลเท่าที่จำเป็น (PDPA); เพิ่มได้ภายหลังที่ `recipientOf` ถ้า XP-11/Xendit ขอ
- ชื่ออักษรไทยใน `given_name`/`surname` vs `*_non_roman` และที่อยู่ภาษาไทยใน `street_line_1` → ยืนยันใน XP-11 รอบใหม่ (ตอนนี้ Xendit รับที่อยู่ที่ session หลักกรอกใน probe)

### D5 snapshot ผู้รับเข้า `destination` ตอนอนุมัติครั้งแรก
- spec 12 กฎ 8 ห้ามเขียน `destination` ทับ เพื่อให้ body ของ create เหมือนเดิมทุกครั้ง (idempotency key เดียว) → ชื่อ + ที่อยู่ต้องอยู่ใน snapshot เดียวกัน
  (`destination.recipient`) ไม่อ่าน profile สดตอน resend — แก้ profile หลังอนุมัติไม่เปลี่ยน body

### D6 ความพร้อมก่อนถอน
- ถอนผ่าน Xendit ได้เมื่อ profile ครบตาม spec 13 กฎ 7 รวม `verified` — ทาง manual (spec 05) ไม่ขึ้นกับ profile

## ผลที่ตามมา
- module `affiliate` มี model เพิ่ม 1 ตัว + migration; `MedusaService({ …, AffiliatePayeeProfile })` (key ตรงชื่อ model + test `query.graph` — CLAUDE.md)
- portal เปิด route เขียนข้อมูลของตัวเอง → spec 05 Q5/Q6 และ Out of scope ของ spec 12 แก้แล้วใน PR spec 13 (owner Q-KYC-1 = ข)
- body ของ `POST /affiliate/register` เปลี่ยน (ไม่มี `name`) → test เดิมของ spec 05 (AC-12/15/16/53/54) และทุก test ที่สมัคร affiliate ย้ายใน KYC-6a2 (AC-430); affiliate เดิมกรอกช่อง * ที่หน้าโปรไฟล์ก่อนใช้หน้าอื่น (spec 13 กฎ 19)
- payout `processing` ในเครื่องที่ `destination` ไม่มี `recipient` (ข้อมูลทดสอบก่อนนี้) → แปลง request ไม่ได้ = ถาวร (`invalid_request`) — ไม่มีข้อมูลจริงเพราะ branch ยังไม่ deploy
- ความเสี่ยงบัญชีถูกยึดแล้วเปลี่ยนบัญชีรับเงิน: กันด้วยการล็อกแก้ระหว่างมีคำขอค้าง (spec 13 กฎ 11) + การตรวจใหม่ทุกครั้งที่แก้ (D2c)
