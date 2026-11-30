# ROADMAP — milestone, ลำดับ PR, สถานะ

อัปเดตล่าสุด: 2026-11-30 (ปิดรอบ 51 — รอบ 44–51 merge ครบ ตารางย้ายไป history; v0.4.0 #603 รอ owner merge/tag) · ไฟล์นี้เก็บเฉพาะ "ตอนนี้" — ประวัติรายรอบ/ตาราง task ทุกตัวอยู่ที่
[`docs/roadmap/history.md`](roadmap/history.md) และ follow-up เก่า (รอบ 13–39) อยู่ที่
[`docs/roadmap/followups-archive.md`](roadmap/followups-archive.md)

## สรุปสถานะ (อ่านตรงนี้ก่อน)

- **release ล่าสุด**: v0.4.0 (2026-11-30, #603 `e28133a7`, tag `v0.4.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.0)) — OPS-40 + รอบ 44–51 เป็น 🚀 (ตาราง: history หัวข้อ "รอบ 44–51")
- **ยังไม่ release (→ v0.4.1)**: งาน CI ADR-037 (OPS-42/43 + CORE-101, train #666) + เอกสารรอบ 52/53 ·
  owner **ยังไม่ go-live** (release `develop → main` เป็นของ owner)
- **รอบ 52 (hotfix v0.4.1, ADR-038 accepted 2026-11-30)**: flash ใช้สิทธิ์ครบ/สิทธิ์ไม่พอ/cap ครบ → ส่วนที่เกินคิดราคาปกติ (spec 03 รอบ 52, ADR-038 accepted owner 2026-11-30, Q-R52-1..4 = ก) — 7 task + ปิดรอบ · เริ่ม FS-29
- **รอบปัจจุบัน**: รอบ 51 ปิดแล้ว 2026-11-30 (13 task + SEC-1 ☑ — PR นี้ปิดรอบ) · งาน CI ADR-037 (OPS-42/43 6 shard + CORE-101) ☑ train #666 — median e2e 16.4 นาที ·
  รอบ 43 "หลัง go-live" (14 task) รอ owner สั่ง
- **รอ owner ตัดสิน**: Q-R49-5/6 + `disabled={updating}` (รอบ 49) · เรื่องก่อน go-live (Stripe live, ค่าส่ง, staging)
- **ขั้นต่อไป**: (server ทดสอบของ owner restart บน `eebc0497` และตรวจบน browser แล้ว 2026-11-30) → รอบ 52 (FS-29 → … → v0.4.1) → รอบ 53 ขั้น A (v0.4.2) → ขั้น B →
  go-live (checklist ข้อ 1–17) → **v1.0.0**

### Release

| Release | สถานะ | วันที่ | PR / tag | เนื้อหาหลัก |
|---|---|---|---|---|
| v0.1.0 | 🚀 | 2026-11-11 | #342 (`15fce017`), tag `v0.1.0` | ร้านค้าหลัก + task ทุกตัวที่ merge ถึงวันนั้น (เงื่อนไข: CORE-12/12b/17/18, OPS-21, EV-15, CORE-55) |
| v0.2.0 | 🚀 | 2026-11-19 | #423 (`e274d387`), tag `v0.2.0` | task ใน milestone/Admin UI ที่ merge หลัง v0.1.0 ถึงรอบ 39 |
| v0.3.0 | 🚀 | 2026-11-24 | #521 (`47c3e545`), tag `v0.3.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.3.0) | แก้จากการทดสอบ manual (รอบ 40 = 32 task) + รอบ 41 (36 task; PAY-13 ✕) |
| v0.3.1 | 🚀 | 2026-11-25 | #561 (`88bb0b63`), tag `v0.3.1` | รอบ 42 (21 task 🚀 — history หัวข้อ "รอบ 42 — ผลจริง") + 4 task ก่อน go-live ของรอบ 43 (3 🚀 train #557 + OPS-39 🚀 #559; Q-R43-ฉ = ก แก้เพิ่ม + OPS-39 owner 2026-11-25) |
| v0.4.0 | 🚀 | 2026-11-30 | #603 (`e28133a7`), tag `v0.4.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.0) | OPS-40 #562 + รอบ 44 (#565–#581) + รอบ 45 (#583–#590) + รอบ 46 (#593–#599) + รอบ 47–48 (#600–#610) + SFUI-14 #612 + รอบ 49 (#614–#622) + รอบ 50 (#625–#638) + รอบ 51 (#639–#661) |
| v0.4.1 (hotfix) | ☐ รอบ 52 (ADR-038 accepted 2026-11-30) | — | — | flash: ส่วนที่เกินสิทธิ์/cap คิดราคาปกติ แบ่งราคาในแถวเดียว (ADR-038) — หลัง v0.4.0 (Q-R52-4) |
| go-live | ☐ owner ยังไม่ go-live | — | — | หลัง v0.4.0 (รวม OPS-40 #562) + Go-live checklist ข้อ 1–17 |
| (รอบ 53 อัปเดต Medusa) | ☐ หลัง v0.4.1 | — | — | ขั้น A 2.22.7 (OPS-44/45/46) → ขั้น B 2.23.1 (OPS-47); release ต่อขั้นตาม Q-R53-1 (ADR-039) |
| v1.0.0 | ☐ | — | — | release แรกที่เปิดร้านจริง: Go-live checklist ครบ + smoke test บน production ผ่าน (Q-R43-จ owner 2026-11-25) |
| หลัง go-live | ☐ รอ owner สั่ง | — | — | รอบ 43 อีก 14 task (รวม OPS-41) |

ป้าย release ในหัวข้อ M3–M7 ของ history (v0.3.0 … v1.0.0 🎯) เป็นแผนเดิมก่อนรวม release — ไม่ผูกกับเลข release จริงในตารางนี้

### สัญลักษณ์

☐ ยังไม่ทำ · ◐ อยู่ใน PR · ☑ merge เข้า develop แล้ว · 🚀 release แล้ว · ✕ ปิด (owner ไม่ทำ / ไม่ต้องทำ) · ⏸ เลื่อนหลัง v1.0 · ∥ ทำขนานได้

- `docs/spec/*.md` คง ☑ = merge เข้า develop แล้ว **ไม่ sync ☑→🚀** — ROADMAP เป็นที่เดียวที่บอกสถานะ release (owner 2026-11-12)
- task ที่ merge หลัง v0.3.1 ใช้ ☑ จนถึง release ถัดไป (v0.4.0) · บันทึกประวัติคงสัญลักษณ์ ณ วันที่บันทึก

## งาน CI ต่อจากรอบ 51 (ADR-037 accepted 2026-11-29 — ทำทันที ไม่บล็อก v0.4.0; spec 07 "Follow-up รอบ 51 (CI)", spec 01 "Follow-up รอบ 51 CI")

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-42 | 07 | (CI, ADR-037) shard `storefront-e2e` (6 ชุด — Q-R51-CI-1) + job รวมชื่อเดิม + ตรวจ webhook Stripe ที่ job รวม | PR เอกสาร OPS-CI | — | ☑ #666 |
| OPS-43 | 07 | (CI, ADR-037) `retries` 1 เฉพาะ CI + trace `retain-on-failure` + รายชื่อ flaky ใน job summary | OPS-42 | — | ☑ #666 |
| CORE-101 | 01 | (CI) หาสาเหตุ/แก้ flaky `core-14g` AC-120 (cookie cart หายหลัง action) ไม่พึ่ง retry | PR เอกสาร OPS-CI | — | ☑ #666 |

- ลำดับ: OPS-42 → OPS-43 · CORE-101 ∥ · `ci.yml` OPS-42 → OPS-43 (→ OPS-37) · CLAUDE.md ข้อ 6/หัวข้อ merge: session หลักแก้หลัง OPS-43 merge (ADR-037)
- AC-206 (d) ของ CORE-101 ตรวจใน PR ที่ merge หลังสุดระหว่าง CORE-101 กับ OPS-43 (spec 01 กฎข้อ 163) · ตารางรอบ 51 ฉบับเต็ม: history หัวข้อ "รอบ 44–51"

## รอบ 43 (ปิดรอบ 42 2026-11-24; owner ตอบ Q-R43 2026-11-25)

ที่มา: follow-up ของ review/qa/builder #524–#551 ที่ยังจริงบน develop `599009b6` · เลขกฎ/AC อยู่ในหัวข้อ "Follow-up รอบ 43" ของแต่ละ spec ·
Depends "—" = เฉพาะ PR เอกสารปิดรอบ 42 · ทุกตัวขนานกันได้ (∥) เว้นที่ระบุ

### ก่อน go-live → v0.3.1 (🚀 release 2026-11-25, #561)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-36 | 07 | (PII) redact: ค่าลงท้าย backslash ไม่ทำให้ key ถัดไปหลุด + หลายท่อน | — | — | 🚀 #554 |
| PAY-23 | 06 | (เงิน) alert คืนเงิน: `source`, prefix log, เรียงใหม่ก่อน (Q-P23 = ก), `order_id` | — | — | 🚀 #555 |
| PAY-24 | 06 | (เงิน) ผู้ส่ง `OPS_ALERT_EMAIL` 3 ที่ใช้ `sendOpsAlert` | — | — | 🚀 #556 |
| OPS-39 | 07 | (PII) redact: `\'` ของ inspect ใน JSON escape 1–3 ชั้น + ค่า array ของ key PII + fuzz/ReDoS (owner 2026-11-25) | PR เอกสาร OPS-39 | — | 🚀 #559 |

OPS-36, PAY-23, PAY-24 merge ใน train #557 · OPS-39 เพิ่มหลัง train (review #554) #559 — release ใน v0.3.1 (#561)

### ก่อน go-live — ไม่อยู่ใน v0.3.1 (owner สั่งทำแล้ว 2026-11-25)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-40 | 07 | (PII) redact ค่าเดี่ยว: รูปเปิด key PII ในค่าอื่นไม่ทำให้ key ถัดไปหลุด + `\'` ที่มี `<pii-key>:` + fuzz สองทิศ/ReDoS (review #559) | PR เอกสาร OPS-40 | — | ☑ #562 |

ไม่อยู่ใน v0.3.1 (release ไปก่อนแล้ว) · ต้อง merge ก่อน go-live (ข้อ 13) · ∥ งานหลัง go-live ทุกตัว · `redact-pii.ts` ไม่มี task อื่นแตะ

### หลัง go-live (☐ รอ owner สั่ง)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| CORE-96 | 01 | สรุปขั้น payment ไม่ตัดคำทุกความกว้าง + บัตรของขวัญ + `renewedFrom` | — | ✓ | ☐ |
| CORE-97 | 01 | nav ตะกร้า: ลิงก์ไม่ซ้อนปุ่ม, ป้ายไม่ค้างหลัง logout, backend ล่มไม่บอก (0) — ⚠️ ชน SFUI-3c (`cart-dropdown` → Radix `Popover`); ตัวที่ merge ทีหลังต้องเขียน static check ของ AC-194 ใหม่ให้อ้าง `PopoverAnchor` แทน `PopoverButton` (SFUI-3c ครอบลิงก์ `nav-cart-link` ด้วย `PopoverAnchor` — spec 09 กฎ 4b) | — | ✓ | ☐ |
| CORE-98 | 01 | overview GB-8 ล้ม/`<ul>` ว่าง + a11y `SearchPagination` + จำนวน toggle ลดราคา | — | ✓ | ☐ |
| CORE-99 | 01 | a11y ลิงก์/ปุ่ม: static ครอบทุกรูป, ~~"." ปุ่มสลับ~~ (→ SFUI-23), testid `cart-sign-in-link` | — | ✓ | ☐ |
| CORE-100 | 01 | hygiene storefront: purity 3 ไฟล์, coverage/`COMPARE`, e2e chip, unit กฎ 151e | — | — | ☐ |
| FS-26 | 03 | e2e hygiene flash: `stripeRefunds`/`ok` ร่วม + catch ของ helper | — | — | ☐ |
| GB-33 | 04 | test hygiene: filter ของ AC-69b, เกณฑ์เวลาผูก `LOCK_TIMEOUT`, comment | — | — | ☐ |
| PAY-22 | 06 | `/api/payment-return`: `FAILED`, failed+401 → `step=payment`, notice เมื่อ `succeeded` (Q-P21 = ก) | — | — | ☐ |
| PAY-25 | 06 | ข้อความไทยของ error Stripe ตอนเปิด QR + หน้าจ่าย order | — | ✓ | ☐ |
| OPS-37 | 07 | runbook หลัง go-live (คำสั่ง DELETE) + log backend เต็มเป็น artifact CI | — | — | ☐ |
| OPS-38 | 07 | backend lint warning 4 ไฟล์ (ไม่เปลี่ยน id ของ step/workflow) | — | — | ☐ |
| ADM-49 | 08 | focus หลัง Mark as paid → แถวถัดไป/ปุ่ม Create payout | — | ✓ | ☐ |
| ADM-50 | 08 | test hygiene admin: static ผูกปุ่ม Save, unit hook, e2e campaign | — | — | ☐ |
| OPS-41 | 07 | (PII) `redactPii` แบบ parser นับความลึกวงเล็บ/ชั้น escape แทน regex — ปิดข้อยกเว้น d1/d2/d3 ของกฎ 22d + กรณีรู้แล้ว `cart_13rjFZ` (owner 2026-11-26; fixture ที่ `docs/spec/fixtures/OPS-41/`) | OPS-40 ☑ #562, spec/ADR ของ OPS-41 | — | ☐ |

- **ไฟล์ร่วม** (ตัวที่ merge ทีหลัง sync): `docs/ops/production.md` PAY-23 → OPS-37 · `components/common/*` ADM-49 ↔ ADM-50 ·
  static ของ CORE-99 พบจุดใน nav → ให้ CORE-97 แก้ · `ci.yml` OPS-37 เท่านั้น · `cart.ts` CORE-97 เท่านั้น
- integration หนัก: GB-33 — จำกัดพร้อมกันตามเครื่อง
- ไม่ทำ/backlog ของรอบนี้ (พร้อมเหตุผล): history หัวข้อ "รอบ 42 — ผลจริง"

## Backlog follow-up หลัง v0.4.0 (ยังไม่มี task/AC — owner สั่งเมื่อพร้อม)

ที่มาอยู่ใน history หัวข้อ "รอบ 44–51" และ `docs/evidence/r51/<TASK>/` · บันทึกตอนปิดรอบ 51 (2026-11-30) ไม่มีโค้ดใน PR ปิดรอบ

**รอบ 53 (OPS-47 #688, owner 2026-12-01)**: order edit ให้ flash แยกแคมเปญเท่า 2.22.7 (ต้อง ADR) — ตอนนี้ order ที่มี flash A แล้วเพิ่มสินค้าของ flash B
ใน order edit (carry over promotions) ได้ flash B (ภาคผนวก ADR-009 ข้อ 3; context `exclusivity.code_applied` ค่าเดียวแยก flash เดิมกับ flash แคมเปญอื่นไม่ได้)

**รอบ 52 (review #667)**: ตาราง `FlashSaleCartAllocation` ไม่มีการล้างแถวของ cart ที่ถูกทิ้ง (job ล้างตามอายุ) · dropdown ตะกร้ายิง route allocation ทุกครั้งที่เปิด (เฉพาะ cart ที่มี flash — ยอมรับ) ·
(qa รอบ 52 O-1 — มีก่อนรอบ 52) ชื่อสินค้ายาวไม่มีช่องว่างใน `items-table` ของ checkout ที่ 375/390 ดันคอลัมน์ราคาออกนอกจอ ·
(คำถาม owner) ป้าย `flash-card-sold-out` บนการ์ดสินค้ายังสีแดง (`text-destructive`) ขณะที่ `flash-sold-out` ของ PDP เป็นสี muted แล้ว (FS-37 กฎข้อ 42d) — ให้เหมือน PDP หรือไม่ ·
(FS-40) checkout ขอ allocation ทุก step (preview แสดงทุก step — ลดไม่ได้โดยไม่ cache ราคา; ยอมรับ ไม่ทำ) ·
(review #681) `hasActiveFlashCampaign` ยังอ่าน `listFlashSaleConfigs({})` ทุกแถว (โตตามจำนวนแคมเปญ flash) — ทางเลือก: `listActivePromotions({ is_automatic: true, campaign: { id: { $ne: null } } })` แล้ว config `take: 1`

**งาน CI รอบ 51 (#663/#665/#666)**: flaky ใหม่ `e2e/sfui-25a-manual-findings.spec.ts:57` AC-79 (Enter ใน search drawer) ล้มครั้งแรกแล้วผ่านตอน retry ใน attempt 3 ของ run 46309055176 — ตั้ง task แก้ (ไม่ rerun เงียบ — ADR-037) · nit: JSON report ต่อ shard 17–30 MB (ตัด `attachments[].body` ก่อนอัปโหลด) · `--changed` ของ flaky summary นับเฉพาะ `apps/storefront/e2e/**`

**รอบ 51** (review/qa ของ #640–#660):
- (ตรวจ browser หลัง restart 2026-11-30) JWT เดิมใช้ไม่ได้หลัง restart backend (401) แต่หัวเว็บยังแสดง "ตะกร้า (3)" และหน้าบัญชีแสดงชื่อ ขณะที่ `/cart` ว่าง — storefront ควรล้าง session/พาไป login เมื่อ customer API ตอบ 401 (login ใหม่แล้วปกติ)
- เกณฑ์คัด: ทุกข้อที่ review/qa ของ #640–#660 ขอให้ตามต่อ/บันทึก (follow-up, backlog, task, "บันทึกไว้", "ควร…") และยังจริงบน develop `eebc0497` ·
  **ไม่รวม**: nit ที่ reviewer เขียนว่าไม่ต้องทำโดยไม่ขอให้บันทึก (#641 nit 1–2, #646 nit 1, #647 nit 1, #648 nit 3/5, #656 nit 4, re-review r51e #657 nit 1 `renewCount++`),
  ข้อที่แก้แล้วใน PR ถัดมา (qa PAY-28 U-2 → #656; #656 nit 1–3, #657 nit 1–5, #658 nit 1–4 → re-review r51e/qa) และด่าน merge
- เงิน/ชำระเงิน
  - (qa FS-28) หลัง `checkout-refunded-notice` ปุ่มยืนยันยังกดได้ และ summary ยังแสดงราคา flash จนกว่า webhook จะมา (กดซ้ำไม่เกิด order/คืนเงินซ้ำ)
  - (qa FS-28) replay webhook `payment_intent.succeeded` หลังคืนเงินแล้ว เกิด alert `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` เตือนผิด (session ถูก reset หลังคืนเงิน — ADR-015 D)
  - (qa PAY-28 U-1) หลังจ่ายแล้ว แก้จำนวน/วิธีจัดส่ง/ที่อยู่ ได้ข้อความ fallback "…กรุณาลองใหม่อีกครั้ง" ตามที่กฎข้อ 30d ยอมรับไว้ (action ที่ใช้ `sdk` ไม่เก็บ code)
    แต่ผู้ใช้จะลองซ้ำทั้งที่จะล้มจนได้ order — qa เสนอให้ข้อความกฎข้อ 30d ขึ้นทุก action แก้ตะกร้า
  - (review #652 nit 1) session บัตรที่ถูกปฏิเสธ (`requires_payment_method` + `last_payment_error`) แล้วแก้ cart โดยยอดไม่เปลี่ยน ถูกบันทึกเป็น `error`
    → `paymentStepDone` false → redirect ไปขั้น payment (degrade นุ่มนวล เลือกวิธีใหม่ได้)
  - (review #652 nit 2) `guardCart` query cart พร้อม `RESET_COLLECTION_FIELDS` แล้ว `assertCollectionNotPaid` query collection ซ้ำ = 2 query ต่อการแก้ cart (refactor ส่ง sessions ต่อได้)
  - (review #652 nit 3) fail closed กับ PI ที่ Stripe หาไม่เจอ (`resource_missing` เช่นเปลี่ยนบัญชี/key) ทำให้ cart แก้ไม่ได้ถาวร → runbook ใน `docs/ops/production.md`
  - (review #652 nit 4; re-review: ยอมรับได้ → backlog) `getOrSetCart` (`lib/data/cart.ts:117`) เรียก `sdk.store.cart.update(region_id)` โดยไม่ catch — ช่วงรอ webhook ได้ 409 ขึ้นไปที่ addToCart
  - (review #644 รอบ 2 nit 2) guard PAY-28 บน `POST /store/carts/:id` บล็อกการอัปเดตที่ไม่เปลี่ยนยอดด้วย (เช่น `metadata` ของ affiliate sync — `syncCartAffiliateToken` กลืน error)
    ช่วงที่จ่ายแล้วแต่ webhook ยังไม่ประมวลผล (ปลอดภัยฝั่งเงิน)
  - (review #647 nit 2) หน้าต่างระดับ ms ระหว่าง `listActivePromotions` กับ lock ของ `reserveFlashSaleForCart` ที่ campaign หมดได้ — ยอมรับได้ (ไม่มีระยะผ่อนผัน) บันทึกไว้
  - (review #647 nit 3) type `ActivePromotionLister` แคบ → typecheck ไม่จับเมื่อ Medusa เปลี่ยน/ลบ method ตอน bump — เขียนใน comment ของ type หรือ checklist ของ ADR bump ว่าต้องรัน integration `fs-27`
  - (review #647 nit 4) AC-34 (d) ตรวจ `discount_total = 0` และ `order.total = cart.total` แต่ไม่ได้เทียบกับราคาเต็มของ variant + ค่าส่งโดยตรง
  - (review #640 nit 1) `shared-customer.ts:3-6` hardcode suffix `_stripe` ของ id ใน config — เปลี่ยน `id` ใน `medusa-config.ts` แล้ว reuse หยุดแบบเงียบ
    (ได้ 2 customer ไม่ 500) ควรใส่ comment ชี้ `medusa-config.ts` (integration AC-198 จับได้อยู่แล้ว)
  - (review #640 nit 2) `shared-customer.ts:29-31` branch `context.account_holder` เข้าไม่ถึงผ่าน Payment module 2.22.1 (`payment-module.js:691` คืนค่าก่อน) — ระบุใน comment
  - (review #640 nit 3 — "ไม่ต้องแก้ แค่บันทึกไว้") `data` ที่ reuse เป็น snapshot ของ Stripe customer ตอนสร้าง holder แรก ไม่ update ไป Stripe (เหมือน upstream)
  - (review #640 nit 5) ยังมีเศษ `pp_stripe-ideal_stripe`/`pp_stripe-bancontact_stripe` ใน `apps/storefront/src/lib/constants.tsx:28,32` — reviewer: ควรมี follow-up task
  - (qa PAY-26 O-1) ยิงสร้าง session ของ provider เดียวกันพร้อมกันได้ 400 จาก unique `(provider_id, external_id)` ของ account holder — ของ Medusa 2.22.1 เหมือนบน develop;
    storefront ไม่เกิดเพราะ server action ทำงานตามคิว
  - (re-review r51e #657 nit 2) session ใหม่มาถึงขณะ `notReady` ลูกค้าต้องกดชำระเอง และไม่เห็นข้อความยอดใหม่ (`amountChanged`) — ไม่ขัดกฎ 29d/f (บันทึกเพื่อปรับ UX)
- storefront/UI
  - (qa SFUI-24a ข้อ 1) อีเมลยาวไม่มีช่องว่างในหน้าสั่งซื้อสำเร็จ ส่วน "การจัดส่ง" ล้นทับคอลัมน์ "วิธีจัดส่ง" ที่ 390 (ภาพ 03 ใน `docs/evidence/r51/SFUI-24a/`)
  - (qa SFUI-24a ข้อ 2) "ค่าจัดส่ง ฿0" ใน `/cart` และขั้นที่อยู่ ก่อนเลือกวิธีจัดส่ง (กฎ 115c เดิม) อาจเข้าใจว่าส่งฟรี
  - (qa SFUI-24a ข้อ 3) order ซื้อกลุ่มที่ยังไม่จ่าย (draft) เปิดหน้ารายละเอียดคำสั่งซื้อได้ 404 — ดูยอดได้ในหน้าจ่าย
  - (qa SFUI-24a ข้อ 4) โค้ดส่วนลดค่าส่งใส่ใน `/cart` ก่อนเลือกวิธีจัดส่งไม่ได้ — พฤติกรรมของ Medusa
  - (qa SFUI-24b) chip ของ deep link `?product[refinementList][option_values][0]=Default option:Default option value` ยังแสดง "Default option: Default option value"
    — ต้องมีกฎ/task ใหม่ (`current-refinements.tsx` `refinementLabel`)
  - (review #648 nit 1) testid ชื่อสินค้า: `order/components/item` (order-completed/details) ยังใช้ `product-name` ขัดรายการ testid ในกฎ 159e (`product-title`)
    — planner ตัดสินเปลี่ยน testid (grep e2e ที่อ้าง `product-name`) หรือแก้ 159e
  - (review #648 nit 2) `order-pay/index.tsx:233`: GB-8 ไม่คืน `items.requires_shipping` → `isDigitalOnlyCart` false เสมอ (กลุ่มของสินค้า digital ในอนาคตจะแสดง "ค่าจัดส่ง ฿0")
  - (review #642 nit 1 / #643 nit 2) `price-breakdown.ts:60-64` ถ้าผู้เรียกไม่ส่ง `promotions` ทุก adjustment นับเป็นโค้ด (flash ขึ้นบรรทัดส่วนลด) — เพิ่ม comment หรือ test
  - (review #643 nit 1) `line-item-unit-price/index.tsx` `percentage_diff` หารด้วย `reference` — ได้ NaN เมื่อ `reference` = 0 (ตอนนี้ไม่แสดงเพราะใช้แค่ `style="tight"`)
- test hygiene
  - (review #642 nit 2 — มอบ R51-close; PR ปิดรอบเป็นเอกสารล้วนจึงบันทึกเป็น backlog) comment `e2e/sfui-baseline.unit.spec.ts:16` "ไม่แก้ไฟล์ baseline"
    ไม่ตรงของจริงแล้ว (#642/#643 แก้ `sfui-baseline.json` ตามที่ AC-202 อนุญาต)
  - (review #651 nit 1) `e2e/sfui-12c-feature-forms.spec.ts:248` ใช้ `groupQuantityOptions(5, 0)` (โค้ดที่กำลังทดสอบ) เป็นค่าที่คาด — ควรใช้ค่าตรงตัว `[1, 2, 3, 4, 5]`
  - (review #651 nit 2) AC-78 ที่ 1280 ตรวจแค่ตำแหน่งสัมพัทธ์ ไม่ได้เทียบ bounding box กับค่าฐานที่วัดจาก develop ตามถ้อยคำ AC
  - (review #649 nit 1) guard `if (next !== current) onEdit()` ของ `return-request-form` ไม่มี test ที่ล้มเมื่อเอาออก — เพิ่ม e2e ส่งซ้ำด้วยค่าเดิม หรือแก้ comment ใน `sfui-25b-returns.test.ts`
  - (review #648 nit 4) e2e AC-205 จับคู่ `rows.nth(i)` กับ `order.items[i]` ตาม index — ถ้ามีหลาย item ควรจับคู่ตาม title
  - (review #650 nit 1) `e2e/af-28-profile-link.spec.ts` `test.skip(!!process.env.NEXT_PUBLIC_BASE_URL)` อ่าน env ของ Playwright ไม่ใช่ค่าที่ฝังตอน build
    — ควรเขียน comment ว่าใช้ได้เพราะ CI build กับรันด้วย env เดียวกัน
  - (review #658 nit 5 / re-review FS-28 nit 2) `e2e/fs-28-flash-ended.spec.ts:62` นับ server action ใดก็ได้ที่ body เป็น `[[]]` · `:283` `expect.poll` ซ้อน (ใช้ได้ตอนนี้)
  - (review #646 nit 2) test fill ตรวจแค่ `fill="#` ไม่ครอบ `fill="rgb(`/`stroke="#` · `require` ใน `it.each` เปลี่ยนเป็น import บนไฟล์ได้ (ไม่ต้อง eslint-disable 3 บรรทัด)
  - (review #646 nit 3) `CORE_MENU_ICONS` เป็น constant — ตอน bump `@medusajs/*` ต้องอ่าน `main-layout.tsx` ของ dashboard ใหม่ (comment ระบุไว้แล้ว)
- ops/เอกสาร
  - (review #650 nit 3) `production.md` แถว `NEXT_PUBLIC_BASE_URL`: canonical/JSON-LD/robots/sitemap ใช้ค่านี้เมื่อตั้งเท่านั้น (ไม่ตั้ง → `getSiteOrigin` ใช้ host header)
  - (review #650 nit 2, qa AF-28) Dockerfile ยังรับ `http://localhost:8000` (กฎ 52c ตรวจแค่ขึ้นต้น http(s)) — ถ้าจะกันให้เสนอเป็นกฎใหม่
  - (re-review #639 nit) spec 06 บรรทัด PAY-26 แทรกก่อน "ลำดับ: ทั้งสี่ตัวขนานกันได้" ของรอบ 43 — อาจเข้าใจว่า PAY-26 เป็นหนึ่งใน "สี่ตัว"
- security (เสนอ task แยก SEC-2 — รอ owner)
  - (review #660 followup) `e2e/support/medusa.ts:21` (`request.post`) และ `e2e/support/admin.ts:108` (`page.fill`) ส่ง `SEED_ADMIN_PASSWORD` ลง trace — ใน CI สุ่มใหม่ทุก run + `::add-mask::`
    จึงไม่ block แต่รหัสถาวรผ่าน `E2E_ADMIN_PASSWORD` (ในเครื่อง/staging) จะติดไปด้วย (ADR-037 trace `retain-on-failure` ลดผลแล้ว)
  - (re-review #660 nit; reviewer: ตั้งใจหลบ ไม่ block — คงไว้ตามที่ session หลักสั่ง) guard `sec-1-stripe-key-out-of-trace.unit.spec.ts:30` จับชื่อ env ที่ประกอบด้วย template ไม่ได้
- owner 2026-11-29 ไม่ทำรอบนี้: ข้อ 10 "no limit" ของ dashboard · ข้อ 13 Next prefetch 404

**รอบ 48** (คัดจากตารางรอบ 48 เดิม):
- **backlog หลัง v0.4.0** (owner ตัดสิน — ยังไม่มี task/AC): การ์ด flash sale แสดงสินค้า · affiliate `product_ids` ·
  error จาก server ราย field (Q4 รอบ 48 — server action คืน `fieldErrors`)
- followup เล็กจาก review (ยังไม่มี task): `tsconfig` `downlevelIteration` → `target` ES2017 เมื่อขึ้น TS 6 · ลบ `common/icons/{eye,eye-off}.tsx` ·
  nit focus/`form.reset` ของ 11b · comment บรรทัด ~251 ของ `e2e/sfui-13-form-guard.unit.spec.ts`

**รอบ 49–50** (คัดจากตารางรอบ 50 เดิม — รวม followup ของรอบ 49):
- **backlog รอบ 50** (ยังไม่มี task — หลัง v0.4.0; ตรวจแล้วว่ายังไม่ถูกแก้ในรอบ 50):
  - `vouchers-pagination` (`/account/vouchers`) ยังเป็นลิงก์ `underline` ของเดิม — ตกหล่นจาก audit (ไม่ใช่ `Pagination` ของ shadcn)
  - `PaginationLink` ของ `store/components/pagination` และ `store-hits/pagination` `preventDefault` ทุกคลิก → cmd/ctrl-click เปิดแท็บใหม่ไม่ได้
  - `store/components/refinement-list/options-picker` ไม่มีผู้ render (`categories`/`collections` ส่ง `hideOptionsPicker` ทั้งคู่) — ลบ หรือเพิ่มใน inventory
  - e2e layout ของ `layout/components/country-select` เมื่อมีหลายประเทศ (ตอนนี้มีแค่ unit `side-menu`)
  - `aria-label` ของ `DeleteButton` (`ลบสินค้าออกจากตะกร้า`) ควรมีชื่อสินค้า
  - testid `billing-postcal-code-input` (`profile-billing-address`) สะกดผิด — เปลี่ยนต้องแก้ e2e ที่อ้างพร้อมกัน
  - e2e ช่องว่างล้วนของ `billing-province-input` ในที่อยู่ใบเสร็จของโปรไฟล์ (มีแค่กรณีว่าง)
  - ข้อเสนอ review: Select จำนวนในตะกร้า `disabled={updating}` ระหว่างอัปเดต — **รอ owner** (คำถามรอบ 49)
  - ตรวจ autofill บน Safari/Firefox (กฎ 38 ยืนยันแค่ Chromium)
  - keyframe เก่าของ starter ที่ไม่มีผู้ใช้ใน `globals.css` (`ring`, `fade-in-right`, `fade-in-top`, `fade-out-top`, `slide-in`; `theme-css.test.ts` ยังอ้าง `animate-fade-in-top`)
  - test "Input ผิดก่อน → select ผิดตามหลัง" (focus ช่องแรก) ใน `select-field-error.test.tsx`
  - คอมเมนต์อ้าง `NativeSelect` ที่ค้างใน `common/components/input/index.tsx` (~บรรทัด 49)
  - `core-63-address-invisible.test.ts`: describe ชื่อ "ช่องไม่บังคับ" ทั้งที่ `address_2`/`province` บังคับแล้ว
  - `autoComplete` ของ city ไม่ตรงกัน (บัญชี `locality` vs checkout `address-level2`); `profile-billing-address` city/postal_code ไม่มี `autoComplete`
  - Radix Select: `Escape` แล้ว `Enter` ภายใน ~120ms เลือก item ระหว่าง animation ปิด (default ของ shadcn — qa รอบ 49)

## รอบ 52 — hotfix v0.4.1: flash ใช้สิทธิ์ครบ/สิทธิ์ไม่พอ/cap ครบ → ส่วนที่เกินคิดราคาปกติ (spec 03 "Follow-up รอบ 52", ADR-038 accepted)

ที่มา: owner 2026-11-30 "ลูกค้าซื้อครบสิทธิ์แล้วซื้ออีกไม่ได้เลย ควรซื้อได้แค่ไม่ได้ราคา flash" · กฎข้อ 34–40, AC-36–42 · ADR-038 accepted + Q-R52-1..4 = ก (owner 2026-11-30) → เริ่ม FS-29

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| FS-29 | 03 | model `FlashSaleCartAllocation` + pure `allocateFlashUnits` (ยังไม่เปลี่ยนพฤติกรรม) | PR เอกสารรอบ 52 (ADR-038, Q-R52-1) | — | ☑ #668 (train #672) |
| FS-30 | 03 | (เงิน) complete จองตามหน่วยราคา flash ของ allocation + fallback เต็มจำนวน | FS-29 | — | ☑ #670 (train #672) |
| FS-31 | 03 | (เงิน) `setPromotionContext` ให้ Medusa ลดเฉพาะหน่วยที่มีสิทธิ์ + บันทึก allocation + แก้ test เดิม | FS-30 | — | ☑ #671 (train #672) |
| FS-36 | 03 | handler `setPromotionContext` ไม่ dry run/ไม่เขียน allocation เมื่อไม่มี flash campaign ที่ active (review #671 nit 2, กฎข้อ 41) | FS-31 | — | ☑ #673 |
| FS-39 | 03 | nit backend จาก review รอบ 52 (units 0, `created_at` NaN, `MathBN` ตรง, order กรอง `cart.items.id`, `listActivePromotions` จำกัด — กฎข้อ 44) | FS-29..FS-36 | — | ☑ |
| FS-32 | 03 | route `GET /store/customers/me/flash-sales/allocations` (cart/order) + `stale` | FS-29 ∥ FS-30/31 | — | ☑ #669 (train #672) |
| FS-35 | 03 | `FLASH_*` ตอน complete → ข้อความใหม่ + คำนวณใหม่ทาง manual; `stale` → คำนวณใหม่ครั้งเดียว | FS-31, FS-32 | ✓ | ☑ #674 |
| FS-34 | 03 | แถว "ราคาแฟลชเซล × k / ราคาปกติ × (n−k)" ใน cart/checkout/order + เลิกปิดปุ่มสั่งซื้อเมื่อเกินสิทธิ์ | FS-35 | ✓ | ☑ #675 |
| FS-33 | 03 | PDP/การ์ดไม่ปิดปุ่มเพราะสิทธิ์/cap, "สิทธิ์ราคาพิเศษหมดแล้ว", `flash-qty-split` (Q-R52-2) | FS-34 | ✓ | ☑ #676 |
| FS-37 | 03 | ข้อความ "ราคาปกติ" เฉพาะเมื่อสต็อกยังมี + notice พร้อมเพย์ `FLASH_*` + ป้ายแถวแยกไม่ตัดบรรทัด + สี muted (กฎข้อ 42, review/qa รอบ 52) | FS-33 | ✓ | ☑ #678 (train #680) |
| FS-38 | 03 | `/cart` หลัง race ทางบัตร: retry การคำนวณใหม่เมื่อผลชั่วคราวจนได้ราคาใหม่ + notice (กฎข้อ 43, qa FS-35 O-1) | FS-37 (stack) | ✓ | ☑ #679 (train #680) |
| FS-40 | 03 | nit storefront/เอกสารจาก review/qa รอบ 52 (`FLASH_*` คำนวณใหม่ทุกครั้ง, ยกเลิก loop retry, alias, collection ของ e2e FS-13, ถ้อยคำ/เลขบรรทัดใน spec — กฎข้อ 45) | FS-33..FS-38 (∥ FS-39) | ✓ | ☑ |
| R52-close | 03 | ปิดรอบ: ติ๊ก AC, ROADMAP, body release v0.4.1 | ทุกตัวข้างบน | — | ☐ |

- ลำดับ: 29 → (30 → 31) ∥ 32 → 35 → 34 → 33 → ปิดรอบ · storefront เรียง 35 → 34 → 33 ให้ develop ใช้ได้ทุกจุดที่ merge (เหตุผลใน spec 03)
- ไฟล์ร่วม: `lib/data/flash-sales.ts`, `lib/util/flash-sale.ts`, `checkout-form/index.tsx`, `sfui-baseline.json`, `sfui-21-consistency.unit` 35 → 34 → 33 · `src/lib/flash-sale-allocation.ts` 31 ↔ 32
- e2e/integration เดิมที่ต้องแก้ระบุในแถว task ของ spec 03 (AC-38 j, FS-33/34/35) · ไม่มี dependency/infra ใหม่ · qa ทั้ง flow หลัง FS-33 (`docs/evidence/r52/`)
- release: ~~Q-R52-4~~ = ก — v0.4.0 release แล้ว 2026-11-30 → v0.4.1 ออกจาก `develop` หลังรอบ 52 ครบ

## รอบ 53 — อัปเดต Medusa 2.22.1 → 2.22.7 → 2.23.1 (spec 07 "รอบ 53", ADR-039 accepted)

ที่มา: owner อนุมัติเมื่อ 2026-11-30 ให้ทำสองขั้นหลัง hotfix v0.4.1 (รอบ 52) · กฎ/AC/เช็กลิสต์ bump ข้อ 19–24 อยู่ใน spec 07 · เริ่มได้เมื่อ owner ยอมรับ ADR-039

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-44 | 07 | (ขั้น A) bump `@medusajs/*` 2.22.7 + dependency ของ admin ตาม dashboard + แก้ตามกฎ 26 + เช็กลิสต์ bump ทุกข้อ ณ ตอน bump (รวมข้อที่ FS-31 เพิ่มตาม ADR-038) | v0.4.1 release, PR เอกสารรอบ 53 | ✓ | ☑ #685 |
| OPS-45 | 07 | ถอด soft-delete แถว `failure` ใน `ops-alert.ts` (Notification retry ด้วย id เดิมตั้งแต่ 2.22.7) | OPS-44, Q-R53-2 | — | ☑ #687 |
| OPS-46 | 07 | runbook อัปเกรด/ย้อนกลับข้าม BullMQ 6 + `rediss://` ใน `production.md` | PR เอกสารรอบ 53 | — | ☑ #684 |
| OPS-47 | 07 | (ขั้น B) bump 2.23.1 + React 19/Vite 8/Query/i18next + Express 5 + guard `/taxes` | OPS-44 (+ Q-R53-1), OPS-46 | ✓ | ☐ |

- ลำดับ: OPS-44 ∥ OPS-46 → OPS-45 ∥ OPS-47 · PR bump ทำขั้นละก้อนเดียว เพราะ lockfile และ `@medusajs/*` ต้องเปลี่ยนพร้อมกัน (ADR-039 ข้อ 2)
- ผ่านเมื่อ: CI ทุก job เขียว + load-nightly dispatch + qa flow เงิน/แคมเปญ/admin ทุกหน้า (`docs/evidence/medusa-upgrade/<TASK>/`)
- ไฟล์ร่วม: `production.md` OPS-44 → OPS-46 → OPS-47 (OPS-42 :111) · lockfile OPS-44 → OPS-47 · `middlewares.ts` OPS-47
- ย้อนกลับขั้น B: หยุดทุก instance → restore snapshot → ล้าง Redis (BullMQ 6 downgrade ไม่ได้) · server ทดสอบของ owner ต้องล้าง Redis หลัง merge
- หลัง OPS-45/47: session หลักแก้บทเรียน CLAUDE.md ที่อ้าง 2.22.1 (Notification, log ของ `refundPaymentsStep`, pin)

## คำถามที่รอ owner

- **รอบ 52** ✅ ตอบครบ owner 2026-11-30 (ADR-038 accepted, Q-R52-1..4 = ก) — เดิม: **รอบ 52** (spec 03 "Open questions (รอบ 52)"): ADR-038 accept (บล็อก FS-29) · Q-R52-1 ลำดับชิ้นที่ได้ราคาแฟลชเซล — แนะนำ (ก) เพิ่มลงตะกร้าก่อน (บล็อก FS-29) ·
  Q-R52-2 PDP สิทธิ์ = 0 แสดงราคาปกติ — แนะนำ (ก) (บล็อก FS-33) · Q-R52-3 ข้อจำกัด promotion อัตโนมัติที่ซ้อน — แนะนำ (ก) ยอมรับ · Q-R52-4 release — แนะนำ (ก) v0.4.1 หลัง #603
- **v0.4.0**: รอบ 51 merge ครบ 2026-11-30 → owner merge `develop → main` + tag `v0.4.0` (#603 — body ฉบับปิดรอบ 51 session หลักอัปเดต) · งาน CI ADR-037 ไม่บล็อก
- **ADR-037** (CI e2e shard/retry/trace) ✅ accepted owner 2026-11-29 · ~~Q-R51-CI-1~~ = 6 shard (owner 2026-11-30) → median 16.4 นาที (AC-57c ☑)
- **รอบ 53** (ADR-039 accepted owner 2026-11-30; spec 07 "Open questions (รอบ 53)"):
  - ✅ = (ก) owner 2026-11-30 — Q-R53-1 (ก่อน OPS-47) release ขั้น A เป็น v0.4.2 ก่อนขั้น B — แนะนำ (ก) release แยก ให้ `main` มีจุดย้อนกลับที่ยังเป็น BullMQ 5
  - ✅ = (ก) owner 2026-11-30 — Q-R53-2 (ไม่ block) ถอด soft-delete ใน `ops-alert.ts` (OPS-45) — แนะนำ (ก) ถอด (Medusa 2.22.7 retry แถว failure ด้วย id เดิม)
  - Q-R53-3 (ถามเมื่อเกิด) convert ซื้อกลุ่มหลัง campaign `GB-*` หมดเวลาล้มบน 2.23.1 → แนะนำ (ก) เลื่อนขั้น B + ภาคผนวก ADR-011/026

- คำถาม/คำตัดสินที่ตอบแล้วของรอบ 44–51 (Q-R51-1..7, SFUI-24c, Q-R50-1/2, ADR-030–034 ฯลฯ): history หัวข้อ "รอบ 44–51"

- **รอบ 49**: ADR-033 accepted, ~~Q-R49-1~~ = ก, ~~Q-R49-2~~ = ข, ~~Q-R49-3~~ = stack ได้, ~~Q-R49-4~~ = บังคับ (owner 2026-11-28) · ยังเปิด (ไม่ block รอบ 49):
  - Q-R49-5 ย้าย component ร่วมของรอบ 48 (`Input`, `Checkbox`, spinner) ไปประกอบตามตัวอย่าง docs ของ shadcn ไหม — เสนอ ไม่ทำตอนนี้ (backlog หลัง v0.4.0)
  - Q-R49-6 ใช้ `form` ของ shadcn (react-hook-form + zod — dependency ใหม่ 3 ตัว) ไหม — เสนอ ไม่ใช้ (server action เดิม)
  - ข้อเสนอจาก review: Select จำนวนในตะกร้า `disabled={updating}` ระหว่างอัปเดต (เปลี่ยนพฤติกรรม) ทำไหม — เสนอ ไม่ทำก่อน v0.4.0 (backlog)

- **รอบ 43**: ไม่มีคำถามค้าง — คำตัดสิน owner 2026-11-25:
  - ~~Q-R43-ฉ~~ = ก (owner 2026-11-25) แก้เพิ่ม: 3 task (OPS-36, PAY-23, PAY-24) รวมใน v0.3.1 ไม่แยก v0.3.2 — v0.3.1 รอ 3 task นี้ merge ก่อน owner merge `develop → main`;
    อีก 13 task หลัง go-live (☐ รอ owner สั่ง); owner 2026-11-25 เพิ่ม OPS-39 (PII ที่เหลือจาก review #554) เข้า v0.3.1 ด้วย
    และ OPS-40 (PII ค่าเดี่ยวจาก review #559) ก่อน go-live แต่ไม่อยู่ใน v0.3.1
  - ~~Q-R43-จ~~ = ก: v1.0.0 = release แรกที่เปิดร้านจริง (Go-live checklist ครบ + smoke test บน production ผ่าน); backlog ⏸ คงหลัง v1.0
  - ~~Q-R43-ง~~ = ก: เพิ่มกติกา ROADMAP แบบสั้นใน `.claude/agents/planner.md` ข้อ 5 — session หลักทำใน PR บทเรียน
  - spec 06 ~~Q-P21~~ = ก (PAY-22), ~~Q-P22~~ = คงไว้, ~~Q-P23~~ = เรียงใหม่ก่อน (PAY-23); spec 01 ~~Q-C18~~ = คงไว้
- **follow-up เก่า (รอบ 30–39)**: ข้อ ข/ค (hygiene/backlog) ยังไม่มี task รอ owner สั่ง — [`followups-archive.md`](roadmap/followups-archive.md)
- **ต้องตัดสินก่อน go-live** (คำถามเดิม):
  1. spec 06 Q1 — บัญชี Stripe live นิติบุคคลไทย + เปิด PromptPay + ยื่น account application (Go-live ข้อ 6, 16; owner ยังไม่ยืนยัน)
  2. spec 01 Q-F1 — ค่าส่งจริงแทน ฿10 placeholder (Go-live ข้อ 5)
  3. staging (ADR-027 ยังไม่เขียน) — ต้องมีก่อนวัด checkout แบบ OPS-26 ซ้ำบน staging และก่อน OPS-19 ⏸

## ก่อนเปิดร้านจริง (go-live)

ทำตาม `docs/ops/production.md` หัวข้อ "Go-live checklist" ข้อ 1–17 บน prod (รวม `check:go-live`) โดยเฉพาะข้อที่เพิ่มในรอบ 40–42 และ 51:

| ข้อ | งาน | ที่มา |
|---|---|---|
| 10 | Postgres prod `LC_CTYPE` ไม่ใช่ `C`/`POSIX` (`check:go-live` ตรวจ) | CORE-75, OPS-33 |
| 11 | รัน `lowercase-emails.ts` แปลงอีเมลเดิมเป็นตัวเล็ก | CORE-80/81 |
| 12 | backfill ธง `evoucher_backordered` | EV-25 |
| 13 | log ของ prod ไม่มี PII (access log ไม่ผ่าน redact — OPS-35; OPS-36 + OPS-39 ของ v0.3.1 ปิดช่องหลัก, `\'` ใน JSON escape และ PII ใน array; OPS-40 ☑ #562 — รูปเปิด key PII ค่าเดี่ยวในค่าอื่น; ช่องที่เหลือ → OPS-41 หลัง go-live) | OPS-33, OPS-35, OPS-36, OPS-39, OPS-40 |
| 14 | วัด p95 `POST /store/search` กับ catalog จริง (> ~10k สินค้าหรือ p95 > 300ms → ADR) | CORE-75 |
| 15 | endpoint live สมัคร `refund.updated`/`refund.failed` + ทดสอบบัตร `4000 0000 0000 5126` ว่า alert ถึง ops | PAY-21, ADR-029 |
| 16 | บัญชี Stripe live ยื่น account application ให้เสร็จ (refund พร้อมเพย์ต้องส่งอีเมลขอบัญชีถึงลูกค้า) | PAY-19 (Q-P14/15), ปิดรอบ 42 |
| 17 | build image storefront ด้วย `NEXT_PUBLIC_BASE_URL` = โดเมนจริง https + ลิงก์ Profile affiliate ขึ้นต้นด้วยโดเมนนั้น | AF-28 ☑ #650 |

เพิ่มเติม (ไม่ใช่ task): ข้อ 5–6 ตามคำถามด้านบน · smoke test บน production (`check:go-live` + `tools/ops/smoke-*.sh`) ·
ตั้ง `OPS_ALERT_EMAIL`, `EVOUCHER_ADMIN_EMAIL`, `RESEND_API_KEY` · วัด OPS-26 ซ้ำบน staging (ต้องมี ADR-027 ก่อน)

## Milestone ภาพรวม

รายการ task ทุกตัวพร้อมเลข PR: [`history.md`](roadmap/history.md) (หัวข้อ M0–M7, Admin UI, Release v0.3.0, รอบ 41, รอบ 42 — ผลจริง, รอบ 44–51)

| Milestone | spec | สถานะ | task | หมายเหตุ |
|---|---|---|---|---|
| M0 Scaffold | — | 🚀 | 1/1 | เอกสาร, agents, CI |
| M1 ร้านค้าหลัก | 01 | 🚀 | 104 🚀 + 1 ⏸ | ⏸ CORE-14e |
| M2 การชำระเงิน | 06 | 🚀 | 11 🚀 | PAY-3 แตกเป็น 3a/3b1/3b2 |
| M3 E-voucher | 02 | 🚀 | 27 🚀 | — |
| M4 Flash sale | 03 | 🚀 | 19 🚀 + 2 ✕ | ✕ FS-9, FS-12 |
| M5 Group buying | 04 | 🚀 | 39 🚀 | + ADR-011 #33 |
| M6 Affiliate | 05 | 🚀 | 34 🚀 + 1 ⏸ | ⏸ AF-11 |
| M7 Scale และ hardening | 07 | 🚀 (ส่วนที่ไม่ ⏸) | 32 🚀 + 3 ⏸ | ⏸ OPS-3b, OPS-3c, OPS-19 |
| Admin UI ใช้ component ของ Medusa | 08 | 🚀 | 41 🚀 | ADR-018; ADM-22/36 เป็นผลตรวจไม่มี PR |
| Release v0.3.0 (รอบ 40) | 01–08 | 🚀 | 32 🚀 | รวม CORE-75 #465 |
| รอบ 41 | 01–08 | 🚀 | 36 🚀 + 1 ✕ | ✕ PAY-13 (ปิดโดย hotfix #468) |
| รอบ 42 | 01–08 | 🚀 | 21 🚀 | v0.3.1 (#561); ADR-029 |
| รอบ 44 storefront shadcn/ui | 09 | ☑ | 16 ☑ (#566–#581; เอกสาร #565) | ADR-030 accepted 2026-11-26; stack; งด release ระหว่าง SFUI-2..6 สิ้นสุดแล้ว |
| รอบ 45 เก็บกวาดหลัง SFUI-7 | 09 | ☑ | 7 ☑ (#584–#590; เอกสาร #583) | ฟอนต์ `text-*-regular/semi` + floating label; stack แบบรอบ 44; ไม่งด release |
| รอบ 46 admin ภาษาไทย | 10 | ☑ | 5 ☑ (#594–#597 + AI18N-N1 #599; เอกสาร #593, #598) | ADR-031 accepted 2026-11-26; stack แบบรอบ 44; Q1 = ก; ยังไม่ release |
| รอบ 47 ทดสอบ manual ก่อน v0.4.0 | 02, 10 | ☑ | 2 ☑ (#600, #602; เอกสาร #601) | AI18N-N2, EV-27; วันที่ admin คง พ.ศ. (owner 2026-11-27) |
| รอบ 48 ฟอร์ม storefront แบบ shadcn | 09 | ☑ | 6 ☑ (#605–#610; เอกสาร #604) | ADR-032 accepted 2026-11-27; stack; ยังไม่ release (#603) |
| รอบ 49 select Radix + ที่อยู่ไทย | 09 | ☑ | 9 ☑ (#614–#622) + SFUI-14 ☑ #612 | ADR-033 accepted 2026-11-28; stack; ยังไม่ release (#603) |
| รอบ 50 consistency + ที่อยู่ | 09 | ☑ | 14 ☑ (#625…#638) | ADR-034 accepted 2026-11-28; stack; merge ครบ 2026-11-28 |
| รอบ 51 ทดสอบด้วยมือก่อน v0.4.0 | 01, 03, 05, 06, 08, 09 | ☑ | 13 ☑ + SEC-1 ☑ (#640–#660; เอกสาร #639, #644, #654, #661) + ปิดรอบ | ADR-035/036/037 accepted 2026-11-29; ปิดรอบ 2026-11-30; งาน CI OPS-42/43, CORE-101 แยก (ไม่บล็อก) |
| รอบ 52 hotfix v0.4.1 flash ราคาปกติส่วนเกิน | 03 | ☐ | 7 + ปิดรอบ | ADR-038 accepted; Q-R52-1..4 |
| รอบ 43 | 01, 03, 04, 06–08 | ◐ | 4 🚀 + 1 ☑ + 14 ☐ | 4 🚀 (3 train #557 + OPS-39 #559) ใน v0.3.1; OPS-40 ☑ #562 ก่อน go-live (ไม่อยู่ใน v0.3.1); 14 ตัวหลัง go-live (รวม OPS-41) |
| รอบ 53 อัปเดต Medusa | 07 | ☐ | 4 ☐ | ADR-039 accepted; ขั้น A 2.22.7 → ขั้น B 2.23.1; หลัง v0.4.1 |

จำนวน task นับจากตารางใน history.md ณ 2026-11-24 (รอบ 44–51 ณ 2026-11-30) และตารางรอบ 43 ด้านบน ณ 2026-11-25 (task ที่อยู่หลาย milestone นับที่ milestone หลักของ spec)

## Backlog หลัง v1.0 (owner ตัดสินเลื่อน — ไม่มี AC จนกว่าจะกลับมาทำ)

- **CORE-14e** nonce กันฟอร์ม no-JS ส่งซ้ำ (owner Q-F7 2026-10-27 — กรณี qty สองเท่า; กรณี cart ค้าง 2 ใบ planner รวมเข้า) — spec 01 Open questions รอบ 9
- **OPS-3b** rate limiting (owner Q-O1 2026-10-27) — spec 07 AC-22, ข้อเสนอเดิมใน Q-O1
- **OPS-3c** error tracking Sentry (owner Q-O2 2026-10-27) — spec 07 AC-23, ข้อเสนอเดิมใน Q-O2
- **AF-11** reconcile entry ที่ approve แล้วของ order ที่ยกเลิกแต่ไม่มี reversal (owner Q15 2026-10-27) ·
  dedupe `/affiliate/products` ใน SQL เมื่อแคตตาล็อกใหญ่ (planner, review #122) ·
  entry `pending` ยอดสุทธิ 0 ของ order ที่ยกเลิกค้างและถูกสแกนทุกวัน (planner รอบ 11, review #146)
- **OPS-19** staging load test: burst 500 rps × 60s จริง + p95 < 300ms เป็น gate (owner 2026-11-03, ย้ายจาก AC-2 ของ OPS-4) —
  spec 07 AC-30; ต้องมี ADR staging ก่อน (infra ใหม่)
- **FS-9** ใส่ exclusivity rule ให้ automatic promotion ใหม่อัตโนมัติ (owner 2026-10-27: ไม่ทำใน v1 — admin กด Save ใน widget ของ FS-5 เอง) —
  spec 03 AC-15 (ยกเลิก)
- **resolve-product-ids แบ่งหน้า** `query.graph` ของ option กลางที่ผูกหลายสินค้า (planner รอบ 13, review #200) —
  spec 01 รอบ 13 "ไม่ทำ/ยอมรับ"; ทำเมื่อ option เดียวผูกสินค้าหลักร้อยจริง

## หาหัวข้อเดิม (spec/ADR เก่าอ้างชื่อหัวข้อเหล่านี้ของ ROADMAP)

| หัวข้อเดิมใน ROADMAP | อยู่ที่ |
|---|---|
| บรรทัดสถานะ/ประวัติรายรอบ (รอบ 12–41), "ก่อนเปิดร้านจริง (go-live)" ฉบับเดิม | [`history.md`](roadmap/history.md) หัวข้อ "บันทึกสถานะและประวัติรายรอบ" |
| M0–M7, Admin UI, Release v0.3.0, รอบ 41, รอบ 42 (ฉบับเสนอ) | [`history.md`](roadmap/history.md) ชื่อหัวข้อเดิม |
| "รอบ 42 → release v0.3.1 (รอบปัจจุบัน)" (ตาราง 21 task, merge train, คำตัดสิน) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 42 — ผลจริง" |
| "รอบ 44" … "รอบ 51" (ตาราง task, ไฟล์ร่วม, merge จริง, คำถาม/คำตัดสิน owner ที่ตอบแล้ว) | [`history.md`](roadmap/history.md) หัวข้อ "รอบ 44–51" |
| "Backlog follow-up" / "หัวข้อ Backlog" | [`followups-archive.md`](roadmap/followups-archive.md) |
| "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31–39)" | [`followups-archive.md`](roadmap/followups-archive.md) ชื่อหัวข้อเดิม |

## ข้อตกลงการทำงานต่อ PR

planner (เฉพาะเมื่อ spec เปลี่ยน) → builder (TDD, worktree) → qa (e2e + evidence) →
reviewer (อิสระ) → session หลัก merge เข้า develop (main เป็นของ owner) → PR ถัดไป
คอลัมน์สถานะอัปเดตโดย session หลัก (builder ห้ามแก้ไฟล์นี้)

แต่ละแถว = 1 PR เข้า `develop` แถวที่ทำคู่ขนานได้มีเครื่องหมาย ∥ และ builder หลายตัวสร้างพร้อมกันได้ ·
กติกา merge/CI/dependency ดู `CLAUDE.md` หัวข้อ "Branching และ PR"
