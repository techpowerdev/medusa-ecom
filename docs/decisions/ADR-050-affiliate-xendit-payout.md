# ADR-050 affiliate ถอนค่าคอมเอง + โอนผ่าน Xendit Payouts (module ของเราเอง, แอดมินอนุมัติทุกรายการ)

สถานะ: accepted (owner 2026-12-19) — เดิม proposed (planner 2026-12-19 — รวมคำตัดสิน owner 2026-12-19 ข้อ 1–4 และ Q-XP-2..5 + แก้ตาม review #842 แล้ว)
เกี่ยวข้อง: spec 12 (`docs/spec/12-affiliate-xendit-payout.md`), spec 05 (กฎ 5, 8, 19, 25, Q5, Q8, Q18, Q20), ADR-005 (payout แบบ manual), ADR-010 (prod guard),
ADR-028 (error code), ADR-048 (pattern provider ภายนอก + mock ใน CI)
branch: งานทั้งหมดอยู่บน `feature/xendit-payout` (owner 2026-12-19) — merge เข้า develop เมื่อ owner สั่งเท่านั้น

## บริบท
- owner (2026-12-19): affiliate กดขอถอนยอด `approved` เองใน portal → โอนเข้าบัญชีธนาคาร/e-wallet ผ่าน Xendit → webhook ยืนยันแล้ว mark paid; ทาง manual เดิมต้องใช้ได้
- ADR-005 กำหนด "การจ่ายเงินทำแบบ manual" และ spec 05 ใส่ "การจ่ายเงินอัตโนมัติ" ไว้นอกขอบเขต → ADR นี้**ขยาย** ADR-005 (เพิ่มทางโอนผ่าน Xendit คู่ทาง manual) ไม่ยกเลิก
- Medusa ไม่มีแนวคิด "จ่ายเงินออกให้บุคคลที่สาม": Payment Module + provider (รวม `payment-stripe`) ทำงานกับ payment session/collection ของ order
  (authorize/capture/refund กลับไปยังวิธีจ่ายเดิมของผู้ซื้อ) ไม่มี method โอนเงินไปบัญชีปลายทางใดๆ
- plugin: ไม่มี Xendit ใน https://medusajs.com/integrations และค้น npm `medusa xendit` ไม่พบ plugin (2026-12-19); integration ที่มีในตลาดทั้งหมดเป็นฝั่งรับเงิน
- Xendit (docs.xendit.co ณ 2026-12-19): Payout Coverage มี **Thailand / THB** (instant, B2B/B2C/C2C/C2B), rail "Local - PromptPay", ETA ~15 นาที, เพดานต่อรายการ 2,000,000;
  API ปัจจุบัน `POST /v3/payouts` (`api-version: 2025-09-01`, Basic auth ด้วย secret key ที่มีสิทธิ์ `MONEY-OUT`, header `idempotency-key` ≤ 100 ตัว — key เดิม body เดิม
  ได้ payout เดิม, body ต่าง → 409 `DUPLICATE_ERROR`), จำนวนเงินเป็นหน่วยย่อย (minor units), สถานะ `ACCEPTED…REQUESTED…SUCCEEDED/FAILED/CANCELLED/REVERSED`
  (`SUCCEEDED` ถูก `REVERSED` ภายหลังได้), webhook `v3_payout.{succeeded,failed,reversed,rejected,pending_compliance}` ยืนยันด้วย header `x-callback-token`,
  retry 6 ครั้งใน 24 ชม. และ "อาจมาไม่เรียงลำดับ"; test mode จำลองผลด้วยเลขบัญชีเฉพาะ (เช่น `121212` → `INVALID_DESTINATION`)
  — รายการรหัสธนาคาร/`routing_type` ของไทยอยู่ในตาราง Airtable ที่ฝังในหน้า docs อ่านไม่ได้จากภายนอก และ field ที่ v3 บังคับ (เช่น `recipient.address`)
  อาจต่างตามประเทศ → **ต้องยืนยันกับ test mode จริง** (ดูข้อ D6)
- owner ยังไม่มีบัญชี Xendit (2026-12-19) → พัฒนา/ทดสอบด้วย Xendit จำลองทั้งหมด

## ทางเลือกและการตัดสินใจ

### D1 รูปแบบ integration
1. **[เลือก]** module ของเราเอง `src/modules/xendit-payout` (service `extends MedusaService({})` ไม่มี model) เรียก REST ด้วย `fetch` ตรง — client ไร้สถานะ
   (`createPayout`, `getPayout`, `verifyCallbackToken`) สถานะการถอนอยู่ใน `affiliate_payout` ของ module `affiliate`; logic ข้าม module อยู่ใน workflow (CLAUDE.md ข้อ 2)
2. SDK `xendit-node` (7.0.0, 2025-05-29) — ชุด payout ของ SDK อิง v2 (`channel_code`/`channel_properties`) ไม่ตรง v3 ที่ docs ปัจจุบันใช้ + dependency ใหญ่เพื่อ 2 endpoint
3. Payment Module provider ของ Medusa — ผิดแนวคิด (ดูบริบท) ต้องสร้าง payment collection ปลอม
4. plugin community — ไม่มี
เหตุผล: ใช้ 2 endpoint + webhook, pattern เดียวกับ provider `line` (ADR-048: `fetch` + base URL ทดสอบ + mock ใน CI)

### D2 flow: แอดมินอนุมัติก่อนโอน (owner 2026-12-19 ข้อ 1)
1. **[เลือก — คำตัดสิน owner]** affiliate ขอ → payout `requested` (จอง entry) → แอดมินกด Approve (โอนทันทีผ่าน Xendit) หรือ Reject → webhook → `paid`/`failed`
2. โอนอัตโนมัติทันทีเมื่อขอ — v1 **ไม่ทำ**; ไม่ปิดทาง: workflow อนุมัติรับ `approved_by` (admin user id) แยกจาก workflow ขอ เปิดโหมดอัตโนมัติภายหลัง = เรียก workflow
   อนุมัติต่อท้ายด้วย `approved_by: "system"` โดยไม่แก้ data model
3. ผสม (อัตโนมัติเมื่อยอด ≤ X) — backlog

### D3 ค่าธรรมเนียมโอน: affiliate จ่าย หักจากยอดขอถอน (owner 2026-12-19 ข้อ 2)
- payout เก็บ `amount` (ยอดขอถอน = Σ entry ตามกฎ 19), `fee`, `net_amount = amount − fee` (MathBN) — entry ทั้งหมดเป็น `paid` เต็มจำนวนเมื่อโอนสำเร็จ;
  ค่าธรรมเนียมไม่ใช่ entry ใหม่ใน ledger (กฎ 5 ไม่เปลี่ยน) โอนไป Xendit = `net_amount`; ร้านจ่ายค่าธรรมเนียมจริงให้ Xendit จากยอดคงเหลือ
- ที่มาของค่าธรรมเนียม:
  1. ค่าคงที่ใน env — planner เสนอ แต่ owner ไม่เลือก (เปลี่ยนราคาต้องแก้ env + restart)
  2. **[เลือก — owner Q-XP-2 = ข, 2026-12-19]** ตั้งในหน้า admin แก้ได้เฉพาะแอดมิน ค่าใน `[0, 500)` ผ่าน `POST /admin/affiliate/settings`
     ที่เก็บ (owner 2026-12-19 รอบสอง — **ไม่ใช้ `store.metadata`** เพราะข้อมูลอาจหาย: หน้า Store ของ Medusa ส่ง metadata ทั้งก้อน `updateStoresStep` 2.23.1 ไม่ merge):
     - **[เลือก]** model ใหม่ `AffiliateSetting` ใน module `affiliate` เดิม — **ตารางแถวเดียว** (`scope` unique ค่า `"global"`) column ชนิดตรง `withdrawal_fee: bigNumber` + `updated_by`;
       แก้ใต้ lock `affiliate-settings` แบบ upsert; อ่านผ่าน service ของ affiliate ใน step (module เดียวกัน)
     - key/value (`key`, `value` text) — ไม่เลือก: เงินต้องเก็บเป็น string แล้ว parse เอง เสีย type `bigNumber`/MathBN และยังมี setting แค่ตัวเดียว (ห้าม over-engineering)
     - module setting ใหม่ — ไม่เลือก: มีผู้ใช้ที่เดียว
  3. ดึงจาก Xendit ต่อรายการ — ไม่มี endpoint ที่ยืนยันได้ และค่าธรรมเนียมที่รู้หลังโอนแสดงก่อนยืนยันไม่ได้
  ค่าที่ snapshot ลง payout ตอนขอ (เปลี่ยนค่าภายหลังไม่กระทบรายการที่ขอแล้ว; คำขอส่ง `expected_fee` กันค่าเปลี่ยนระหว่างดู); โอนล้ม/ถูก reject → ไม่เก็บค่าธรรมเนียม (entry กลับมาถอนใหม่ได้เต็ม)

### D4 ข้อมูลบัญชีรับเงิน
1. **[เลือก]** ขยาย `payout_info` JSON เดิม (แอดมินกรอกเหมือนเดิม — spec 05 Q5/Q18) เพิ่ม `account_type` (`BANK_ACCOUNT` ค่าเริ่มต้น | `MOBILE_NO` | `NATIONAL_ID` — ค่าที่ Xendit
   ระบุสำหรับ THB/PromptPay) และ `bank_code` (บังคับเมื่อ `BANK_ACCOUNT`; ค่าจากรายการคงที่ในโค้ด); แถวเดิมที่ไม่มี `bank_code` = "ยังไม่พร้อมโอนผ่าน Xendit" (ทาง manual ใช้ได้)
   — ไม่มี migration ของ `affiliate` (JSON)
2. affiliate แก้บัญชีเองใน portal — เสี่ยงบัญชีถูกยึดแล้วเปลี่ยนปลายทางก่อนถอน ต้องมี OTP + ช่วงรอ → backlog
3. ตารางบัญชีรับเงินแยกพร้อมประวัติ/สถานะยืนยัน — over-engineering ตอนนี้
การตรวจชื่อบัญชี: ไม่พบ API ตรวจชื่อล่วงหน้าใน docs ของ Xendit — v1 พึ่ง `failure_code = ACCOUNT_NAME_MISMATCH`/`INVALID_DESTINATION` ตอนโอน → payout `failed`,
entry กลับมาถอนได้, แอดมินแก้ข้อมูล; e-wallet = เฉพาะที่ผูก PromptPay กับเบอร์มือถือ (ไม่มี account type ของ e-wallet ID ใน docs)

### D5 กันโอนซ้ำ / webhook
- idempotency key ของ Xendit = `payout.id` และ `reference_id` = `payout.id`; ปลายทางที่ส่งถูก snapshot ลง `payout.destination` ครั้งแรกที่อนุมัติและไม่เปลี่ยนอีก →
  ส่งซ้ำ (retry/อนุมัติซ้ำหลัง compensation/job กู้) ได้ body เดิมเสมอ → Xendit คืน payout เดิม
- lock: ทุก workflow ที่เปลี่ยนสถานะ payout แบบ Xendit ถือ `affiliate-payout:<affiliate_id>` แล้ว `affiliate-payout-paid:<payout_id>` (ลำดับตายตัวของ spec 05 กฎ 25, step แยก — LINE-N1)
- webhook เป็นแค่ตัวกระตุ้น: ตรวจ `x-callback-token` แล้วอ่านสถานะจริงจาก `GET /v3/payouts/{data.payout_id}` ก่อนเปลี่ยนสถานะ (กันลำดับสลับ/payload ปลอมที่หลุด token) — state machine เดินหน้าอย่างเดียว
- **การส่ง create ซ้ำมีเพดาน (review #842)**: Xendit v3 ไม่มี endpoint ค้นด้วย `reference_id` (มีแค่ create / get by id / cancel) ดังนั้นเมื่อ approve ได้ผลไม่แน่ชัด (timeout/5xx หลัง Xendit รับแล้ว)
  เราไม่รู้ id: (ก) webhook ใช้ `data.payout_id` → `GET` → ตรวจ `reference_id`/ยอด/สกุล → เก็บ id **ไม่ส่ง create**; (ข) job ส่ง create ซ้ำ (key/body เดิม) ได้เฉพาะภายใน `XENDIT_RESEND_WINDOW`
  นับจาก `approved_at` = 1 ชม. (ระวังไว้ก่อน — ต้องต่ำกว่าอายุ idempotency key ที่ยืนยันใน XP-11) เลยเพดาน → หยุดส่ง + ops alert ให้แอดมินค้นใน dashboard ของ Xendit แล้วผูก id
  หรือยืนยันว่าไม่มีรายการผ่าน admin API `resolve` — ไม่พึ่งอายุ key ที่ไม่รู้ค่า
- `409 DUPLICATE_ERROR` ถือเป็น "ผลไม่แน่ชัด + เสี่ยงจ่ายซ้ำ" (ไม่คืนเป็น `requested`) เพราะแปลว่ามี payout ของ key นี้อยู่แล้ว
- job กู้ทุก 15 นาทีสำหรับ `processing` ที่ค้าง (webhook หาย/timeout ตอนสร้าง)

### D6 ไม่มีบัญชี Xendit (owner 2026-12-19 ข้อ 4)
- ทุก task พัฒนาและทดสอบกับ `tools/xendit-mock/server.mjs` (แบบ `tools/line-mock`) ที่ทำตามสัญญาใน docs (v3 + idempotency + test scenarios + webhook)
- การแปลง payout → request ของ Xendit อยู่ฟังก์ชันเดียว (`toXenditPayoutRequest`) และรายการ `bank_code` อยู่ค่าคงที่เดียว → ส่วนที่ต้องแก้หลังเจอ test mode จริงแคบ
- **เงื่อนไขก่อน merge `feature/xendit-payout` → develop**: XP-11 (manual, owner มีบัญชีแล้ว) ทดสอบกับ Xendit test mode จริง — โอน THB เข้าบัญชีธนาคาร + PromptPay เบอร์มือถือ/เลขบัตร,
  webhook จริง, ยืนยัน field บังคับ/รหัสธนาคาร/`routing_type` และอายุ idempotency key (≥ `XENDIT_RESEND_WINDOW`) — ผลต่างจาก mock ต้องแก้ใน PR ก่อน merge; และเพิ่ม go-live checklist "โอนจริงยอดต่ำสุด 1 รายการ"
  (ใช้ id `XP-11` เพราะ `TASK_ID` ของ `e2e/support/evidence-rules.ts` ไม่รับ `XP-M1` — review #842)
- ภาคผนวก (2026-12-19): ประตูก่อน merge ทั้งหมดอยู่ที่กฎ 21 ของ spec 12 — นอกจาก XP-11 ต้องมี XP-N5 (กันส่งซ้ำหลัง 409) และ XP-N8 (ttl ของ lock ที่ครอบเวลาเรียก Xendit — owner Q-XP-9 = ก)
- ภาคผนวก (2026-12-20, planner — owner Q-KYC-3 = ข): **ปลายทาง PromptPay (`MOBILE_NO`/`NATIONAL_ID`) ถูกตัด** — การถอนของ affiliate โอนเข้าบัญชีธนาคารอย่างเดียว (spec 12 กฎ 41, XP-N17/N18;
  แทนคำตัดสิน Q-XP-5 และเพดาน PromptPay 2,000,000 ของ XP-N14) → XP-11 รอบใหม่ไม่โอน PromptPay แล้ว (ผล probe PromptPay 2026-12-20 คงเป็นประวัติใน spec 12); PromptPay ของ checkout ลูกค้า
  (Stripe — ADR-007) ไม่เกี่ยว; Xendit บังคับที่อยู่ผู้รับ → ข้อมูลผู้รับเงิน/KYC ตาม spec 13 + ADR-051/052/053 และประตูเพิ่มในกฎ 21

## ผลที่ตามมา
+ ทาง manual เดิม (draft → mark paid / cancel) ไม่เปลี่ยน; ทางใหม่ใช้ `affiliate_payout` ตัวเดิม → portal/รายงานเห็นรายการเดียวกัน
+ ไม่มี infra ใหม่ (ใช้ Locking, scheduled job, Notification สำหรับ ops alert เดิม); dependency ใหม่ = none
− เงินออกจริง: ความผิดพลาดของรหัสธนาคาร/field บังคับจะเห็นตอน XP-11 เท่านั้น (mock ตรวจได้แค่ตาม docs)
− `REVERSED` หลัง `paid` (ธนาคารตีกลับ) — owner Q-XP-4 = ก: payout `reversed` + แจ้ง ops แอดมินจัดการเอง entry คง `paid` (กฎ 5 ของ spec 05 ไม่เปลี่ยน)
− เก็บเลขบัญชีเต็มใน `payout.destination` (เพื่อส่งซ้ำได้ body เดิม) — ความอ่อนไหวเท่า `payout_info` เดิม: ไม่ออก portal, admin API แสดงแบบ mask, ไม่ลง log
− spec 05 Q5 (portal ไม่ส่งข้อมูลบัญชีเลย) — owner Q-XP-3 = ก: ข้อยกเว้นเดียว = ธนาคาร/"พร้อมเพย์" + 4 ตัวท้ายใน `GET /affiliate/me/withdrawable` เพื่อแสดงใน dialog ยืนยัน
− payout ที่ผลไม่แน่ชัดเกินเพดานส่งซ้ำต้องมีคนตรวจใน dashboard ของ Xendit (เกิดเมื่อ timeout + webhook ไม่มาใน 1 ชม.) — ยอมรับเพื่อไม่เสี่ยงโอนซ้ำ

## แหล่งอ้างอิง (เข้าถึง 2026-12-19)
- Payout coverage: https://docs.xendit.co/docs/overview-payouts-coverage.md · Thailand: https://docs.xendit.co/docs/payouts-thailand
- Create payout v3: https://docs.xendit.co/apidocs/create-payout-v3.md · Integration: https://docs.xendit.co/docs/integration-payouts.md
- Webhook v3: https://docs.xendit.co/apidocs/payout-v3-webhook.md · Handling webhooks (`x-callback-token`, ลำดับสลับ): https://docs.xendit.co/docs/handling-webhooks.md
- Webhook retry: https://docs.xendit.co/apidocs/webhook-behavior.md · Status lifecycle: https://docs.xendit.co/docs/payout-status-lifecycle.md
- Test scenarios: https://docs.xendit.co/docs/test-scenarios-payouts.md · บัญชีต่อประเทศ/ยอดคงเหลือต้องพอ: https://help.xendit.co/hc/en-us/articles/360028006891-Can-I-send-Disbursement-via-API-
- รายการรหัสธนาคารไทยแบบเก่า (v2, `TH_` prefix — ใช้เป็นค่าเริ่มต้นของ mock เท่านั้น ต้องยืนยันใน XP-11): https://docs.xendit.co/xendisburse/channel-codes/
- Medusa integrations: https://medusajs.com/integrations · npm: https://registry.npmjs.org/-/v1/search?text=medusa%20xendit
