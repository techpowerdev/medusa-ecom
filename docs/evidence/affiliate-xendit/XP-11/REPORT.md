# XP-11 — ทดสอบถอนเงินกับ Xendit test mode จริง (manual — owner + session หลัก)

- spec: `docs/spec/12-affiliate-xendit-payout.md` แถว XP-11 + กฎ 21 (ประตูก่อน merge `feature/xendit-payout` → develop), กฎ 40 (ชื่อ/ที่อยู่จาก profile ที่ verified),
  กฎ 42 (บัญชีปลายทางอยู่ใน `AffiliatePayeeProfile`), หัวข้อ "ผลค้นคว้า" (1)–(8); `docs/spec/13-affiliate-payee-profile.md` (ประตู XP-11 รอบใหม่)
- ผลรวม: **ผ่าน 2026-12-21** (รอบใหม่หลัง KYC) — รอบ 1 (2026-12-20) ไม่ผ่านเพราะ Xendit บังคับที่อยู่ผู้รับ จึงเกิด spec 13
- Xendit: **test mode** (key test ของ owner สิทธิ์ Money-out write เท่านั้น อ่านจาก env — ไม่มีเงินจริงเคลื่อน) · `POST /v3/payouts` `api-version: 2025-09-01`
- ไม่มี screenshot: ทดสอบผ่าน API (route admin/portal ของเรา + Xendit) ผลดิบอยู่ใน scratchpad ของ session หลัก (ไม่ commit — มี id ภายใน)
- เลขบัญชีในรายงานนี้ mask แล้ว (เลขทดสอบแบบสุ่ม); ไม่มี key/token/อีเมล/IP; payout id ของ Xendit (`po-…`) เป็นของ test mode

## ตาราง AC / ข้อที่ต้องยืนยัน

| ข้อ (แถว XP-11 / กฎ) | Result | Evidence |
|----|--------|----------|
| โอน THB เข้าบัญชีธนาคารจริงผ่านระบบ (approve → `processing` → webhook → `paid`) — กฎ 21 | pass | รอบใหม่ 2026-12-21: `po-ab17aec3-aea0-4488-8b8e-5a97db8485c3` `ACCEPTED` 08:02:34Z → `SUCCEEDED`/`paid` 08:03:52Z |
| ชื่อ/ที่อยู่ส่งจาก profile ที่แอดมิน verified (ภาษาไทย) — กฎ 40, spec 13 กฎ 10 | pass | affiliate สมัครด้วย body ใหม่ (ชื่อ "ทดสอบ เอ็กซ์พีสิบเอ็ด", ที่อยู่ พระบรมมหาราชวัง/พระนคร/กรุงเทพมหานคร 10200) + เอกสาร PNG สังเคราะห์ → admin verify → `payee_missing: []` → Xendit รับ |
| บัญชีปลายทางมาจาก profile — กฎ 42 | pass | snapshot ธนาคาร `TH_KKB` •••• 4923 (ไม่มี `payout_info` แล้วหลัง KYC-10b) |
| webhook จริงถึง `/hooks/xendit/payout` — กฎ 21 | pass | `v3_payout.*` → `POST /hooks/xendit/payout` 200 ผ่าน Cloudflare named tunnel บนโดเมนของ owner; payout เป็น `paid` โดยไม่ต้องรอ job reconcile |
| field บังคับของ recipient | pass (พบความต่างแล้วแก้) | รอบ 1: `recipient.address` ที่มีแค่ `country` → 400 `API_VALIDATION_ERROR` ทุกกรณี; ต้องมี `city` + `street_line_1` → แก้ด้วย spec 13 (ห้ามเติมที่อยู่ปลอม) |
| `routing_type` ของธนาคาร: ยังส่ง `SWIFT` ได้ — กฎ 36a | pass | probe `KASITHBK`/`SICOTHBK` + ที่อยู่ครบ → `ACCEPTED` → `SUCCEEDED`; รอบใหม่ผ่านระบบด้วย SWIFT ของ `banks.ts` |
| อายุ idempotency key ≥ `XENDIT_RESEND_WINDOW` (1 ชม.) — กฎ 16b | pass | `POST /v3/payouts` ซ้ำด้วย key + body เดิมหลัง ~65 นาที (สร้าง 2026-12-19T19:00:16Z) → ได้ payout เดิม (`po-f2c3607b…` `SUCCEEDED`) ไม่สร้างใหม่ → ไม่ต้องลดค่า |
| รหัสธนาคาร (`channel_code`) — กฎ 36 | pass (แก้แล้วใน XP-N13) | `GET /payouts_channels?currency=THB` → 200, 32 channel; รหัสเดิมผิด 4 ตัว (`TH_KBANK`→`TH_KKB`, `TH_BAAC`→`TH_BAA`, `TH_KKP`→`TH_KNB`, `TH_IBANK`→`TH_IBT`) |
| เพดานต่อรายการของ v2 — กฎ 37 | pass (แก้แล้วใน XP-N14) | `amount_limits.maximum` ธนาคาร 700,000 (`TH_PROMPTPAY` 2,000,000 — ปลายทางนี้ตัดแล้วตามกฎ 41); รอบใหม่ quote `maximum_net` = 700000 |
| PromptPay routing (ประวัติ — ตัดแล้วตามกฎ 41) | n/a | probe: `routing_value_1: "TH_PROMPTPAY"` → 400 (ต้องเป็นตัวเลขที่เท่ากับ `account_number`); รอบ 1 ผ่านระบบ 2 กรณี PromptPay → 400 (compensate ถูก คง `requested`) |
| ค่าธรรมเนียมจริงของ Xendit ต่อรายการ | **ยังไม่ยืนยัน** | response และ `GET` ของ v3 ไม่มี field ค่าธรรมเนียม — ต้องดูในสัญญา/ใบแจ้งยอดของบัญชี live (ข้อสังเกต 2) |
| เพดานของ v3 เท่ากับ v2 + ผลของยอดเกินเพดาน (400 `INVALID_VALUE_ERROR` หรือ `FAILED` + `DESTINATION_MAXIMUM_LIMIT`) — กฎ 37g | **ยังไม่ได้ทดสอบ** | ไม่มีการยิงยอด > 700,000 ในทั้งสองรอบ; โค้ดรองรับทั้งสองแบบแล้ว (400 = ถาวร กฎ 11; `FAILED` → `failed` กฎ 14) และ portal/approve กันยอดเกิน 700,000 ไว้ก่อนถึง Xendit (ข้อสังเกต 3) |

## รายละเอียด

### รอบ 1 (2026-12-20) — ไม่ผ่าน → นำไปสู่ spec 13
1. approve ผ่านระบบ 4 กรณี (ธนาคาร `TH_KKB` ชื่ออังกฤษ, PromptPay เบอร์, PromptPay เลขบัตร, ธนาคาร `TH_SCB` ชื่อไทย) ยอด 515 / ค่าธรรมเนียม 15 / สุทธิ 500
   → ทุกกรณี 400 `XENDIT_PAYOUT_REJECTED` ("Xendit rejected the payout: API_VALIDATION_ERROR"); แถว payout ยัง `requested` ไม่มี `xendit_payout_id` (compensation ถูก)
2. session หลัก probe `POST /v3/payouts` ตรง (body รูปแบบเดียวกับ `toXenditPayoutRequest`, `reference_id` ขึ้นต้น `xp11-probe-`):
   - `address: { country: "TH" }` → 400; เติม `city` + `street_line_1` → `ACCEPTED` → `SUCCEEDED` ใน ~3 นาที (สถานะกลางทาง `REQUESTED`)
   - รูปแบบ error = `{ error_code, message, errors: [<string>] }` ข้อความอ้างชื่อ field ไม่มีค่าที่ส่ง → log ตามกฎ 39(b) (XP-N16)
   - ชื่อ/ที่อยู่ภาษาไทยทั้งหมด (`given_name`, `surname`, `street_line_1`, `city`, `province_state`) → `ACCEPTED` → `SUCCEEDED` → ไม่ต้องเก็บชื่ออังกฤษ
3. webhook: Xendit test mode ปฏิเสธ URL ของ `*.trycloudflare.com`, `ngrok-free.app` และ ngrok static domain ("อาจมี IP ส่วนตัว") → ใช้ Cloudflare named tunnel + DNS บนโดเมนของ owner (บันทึกใน `docs/ops/production.md` แล้ว — KYC-8)
4. idempotency: replay หลัง ~65 นาทีได้ payout เดิม (ดูตาราง)

### รอบใหม่ (2026-12-21) — ผ่าน
- backend ของ `feature/xendit-payout` ที่ `f17d26ea` (หลัง KYC ทุกแถวที่เป็นประตู) รันด้วย `medusa start` จาก `.medusa/server` (ดูข้อสังเกต 1) กับ Xendit test mode จริง
1. affiliate สมัครด้วย body ใหม่ของ spec 13 (ชื่อ/ที่อยู่ไทย + บัญชี `TH_KKB` •••• 4923 + เอกสาร PNG สังเคราะห์)
2. admin verify profile → `GET /affiliate/me/withdrawable`: amount 515 / fee 15 / net 500, `maximum_net` 700000, `payee_missing: []`
3. affiliate ขอถอน → admin `POST /admin/affiliate/payouts/:id/approve` → 200 `{ status: "processing", xendit_status: "ACCEPTED" }` (2026-12-21T08:02:34Z)
4. Xendit ส่ง webhook v3 → `POST /hooks/xendit/payout` 200 → payout `paid` / `SUCCEEDED` ที่ 08:03:52Z (~1 นาที 18 วินาทีหลัง approve)

## Defect
ไม่พบในรอบใหม่ (ความต่างจาก mock ที่พบในรอบ 1 แก้แล้วใน XP-N13, XP-N14, XP-N16..N18 และ spec 13)

## ข้อสังเกต
1. **dev watcher restart (follow-up KYC-N2)**: `medusa develop` restart server ทุกครั้งที่ `file-local` เขียนไฟล์ลง `apps/backend/private-uploads/` (`private_upload_dir` ของ KYC-4c อยู่ใต้ `apps/backend`) → อัปเอกสารใน dev ได้ `ECONNRESET` กลาง request; รอบใหม่จึงรันจาก build (`medusa start`) — กระทบเฉพาะ dev ไม่กระทบ prod (R2)
2. ค่าธรรมเนียม ฿15 ในรายงานนี้คือค่าธรรมเนียมถอนของร้าน (`affiliate_setting.withdrawal_fee`) ไม่ใช่ของ Xendit — ของ Xendit ยังไม่ยืนยัน (ไม่มีใน response)
3. ยอดเกินเพดานกับ Xendit จริงยังไม่ได้ทดสอบ — owner ตัดสินว่าจะทดสอบใน test mode ก่อน go-live หรือยอมรับตามที่โค้ดรองรับทั้งสองแบบแล้ว
4. ETA การโอนใน test mode ~1–3 นาที (`production.md` เขียน ~15 นาทีตามเอกสาร Xendit — live อาจต่าง); จำนวนครั้ง retry ของ webhook (6 ครั้ง/24 ชม.) ไม่ได้ทดสอบ
5. หลังจบ: owner ลบ DNS record/named tunnel และ webhook URL ทดสอบใน Xendit dashboard
