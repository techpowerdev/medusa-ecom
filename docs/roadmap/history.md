# ROADMAP — ประวัติ (archive)

ย้ายจาก `docs/ROADMAP.md` เมื่อ 2026-11-24 (owner สั่งให้ ROADMAP อ่านง่าย) — **คัดลอกตรงทุกตัวอักษร ไม่ตัดเนื้อหา**
สถานะ/สัญลักษณ์ในไฟล์นี้คง ณ วันที่บันทึก — **สถานะปัจจุบันดู [`docs/ROADMAP.md`](../ROADMAP.md)** ·
follow-up เก่า (Backlog follow-up + ปิดรอบ 30/31–39) อยู่ที่ [`followups-archive.md`](followups-archive.md)

## สารบัญ (ค้นด้วยชื่อหัวข้อ)

1. บันทึกสถานะและประวัติรายรอบ — สัญลักษณ์, release v0.1.0/v0.2.0/v0.3.0, บรรทัดสถานะรอบ 41 → 25 (ใหม่ไปเก่า)
   ตามด้วยรอบ 12 → 23 (เก่าไปใหม่), "ก่อนเปิดร้านจริง (go-live)" ฉบับเดิม
2. M0 Scaffold
3. M1 ร้านค้าหลัก (ชำระเงิน manual, ข้อมูลทดสอบ) — รวมตาราง "ไม่บล็อก release v0.1.0"
4. M2 การชำระเงิน
5. M3 E-voucher
6. M4 Flash sale
7. M5 Group buying
8. M6 Affiliate
9. M7 Scale และ hardening — รวมบรรทัด hotfix/chore
10. Admin UI ใช้ component ของ Medusa (ADR-018 accepted, spec 08)
11. Release v0.3.0 — แก้จากการทดสอบ manual 2026-11 (รอบ 40) — ตาราง task, critical path, ไฟล์ร่วม, upstream, ไม่ทำ
12. รอบ 41 — ตาราง task, คำตัดสิน owner, ไฟล์ร่วม, ปิดรอบ 41
13. รอบ 42 (ฉบับเสนอ 2026-11-23 — สถานะในตารางยังเป็น ☐ ตามวันที่บันทึก) — ไฟล์ร่วม, dispatch, ไม่ทำ/backlog, คำถาม owner
14. Backlog หลัง v1.0 (สำเนา ณ วันย้าย — ฉบับปัจจุบันอยู่ใน ROADMAP)
15. รอบ 42 — ผลจริง (ย้ายจาก ROADMAP ตอนปิดรอบ 42, 2026-11-24) — ตาราง 21 task พร้อม PR, merge train, คำตัดสิน owner, ไม่ทำของรอบ 43
16. รอบ 44–51 (ย้ายจาก ROADMAP ตอนปิดรอบ 51, 2026-11-30) — บันทึกปิดรอบ 51, ตารางรอบ 51 → 44 พร้อม PR, ไฟล์ร่วม, backlog เดิม, คำถาม/คำตัดสิน owner
17. รอบ 52–53 (ย้ายจาก ROADMAP ตอนปิดรอบ 53, 2026-12-01) — release v0.4.1/v0.4.2, งาน CI ADR-037, ตารางรอบ 52 (flash ราคาปกติส่วนเกิน) และรอบ 53 (Medusa 2.22.7 → 2.23.1), คำตัดสิน owner
18. รอบ 54 (ย้ายจาก ROADMAP ตอนปิดรอบ 54, 2026-12-01) — release v0.5.0, ตาราง FS-41/CORE-102/CORE-103/CORE-104, คำตัดสิน owner
19. รอบ 55 — ก่อนเปิดร้าน (ย้ายจาก ROADMAP ตอนปิดรอบ 55, 2026-12-02) — ตาราง SEC-2a/2b, PAY-22, PAY-25, CORE-96/97/98, สิ่งที่ scanner พบ, คำตัดสิน owner
20. รอบ 56 — การ์ด flash แสดงสินค้า + บั๊ก UX ลูกค้า (ย้ายจาก ROADMAP ตอนปิดรอบ 56, 2026-12-02) — ตาราง 18 task พร้อม PR/train, ไฟล์ร่วม, คำตัดสิน owner
21. รอบ 57 — ฟอร์ม react-hook-form + error รายช่อง, affiliate เลือกรายสินค้า (ย้ายจาก ROADMAP ตอนปิดรอบ 57, 2026-12-02) — ตาราง 18 task พร้อม PR/train, release v0.6.0 (train R57-a), บทเรียน, คำตัดสิน owner
22. รอบ 58 — บั๊กลูกค้าเห็นจาก backlog (ย้ายจาก ROADMAP ตอนปิดรอบ 58, 2026-12-08) — ตาราง 8 task พร้อม PR, ไฟล์ร่วม, คำตัดสิน owner (ADR-045, Q-R58-1/2, release v0.7.1)
23. รอบ 59 — รหัสผ่าน/เบอร์ + บั๊กลูกค้าเห็น + ตะกร้าผสม + ตรวจสต็อกก่อนตัดเงิน (ย้ายจาก ROADMAP ตอนปิดรอบ 59, 2026-12-09) — ตาราง 16 task + 3 ✕ พร้อม PR/train,
    ไฟล์ร่วม, ข้อสังเกต qa ตะกร้าผสม, flaky, คำตัดสิน owner (Q-R57-C1..C3, Q-R59-1..6, ADR-047)
24. รอบ 60 — LINE Login ผ่าน LIFF SDK (browser + LINE app) (ย้ายจาก ROADMAP ตอนปิดรอบ 60, 2026-12-13) — ตาราง 17 task + LINE-N3 พร้อม PR, ไฟล์ร่วม, flaky,
    ถ้อยคำที่แก้ใน PR ปิดรอบ, คำตัดสิน owner (Q-R60-1..10, Q-R60-C1/C2, ADR-048)
25. รอบ 61 — CI นิ่ง + LINE hygiene (ย้ายจาก ROADMAP ตอนปิดรอบ 61, 2026-12-14) — ตาราง 7 task พร้อม PR/train, CI ระหว่างรอบ, แก้ใน PR ปิดรอบ,
    คำตัดสิน owner (Q-R61-1..5, ADR-049)
26. รอบ 62 — portal กู้ต่อ LINE + hygiene (ย้ายจาก ROADMAP ตอนปิดรอบ 62, 2026-12-15) — ตาราง 4 task พร้อม PR/train, แก้ใน PR ปิดรอบ, คำตัดสิน owner

## บันทึกสถานะและประวัติรายรอบ (เดิมอยู่หัวไฟล์ ROADMAP)

<!-- BEGIN VERBATIM (docs/ROADMAP.md เดิม บรรทัด 2–605) -->

สัญลักษณ์: ☐ ยังไม่ทำ · ◐ อยู่ใน PR · ☑ merge เข้า develop แล้ว · 🚀 release แล้ว · ✕ ปิด (owner ไม่ทำ / ไม่ต้องทำ) · ⏸ เลื่อนหลัง v1.0
`docs/spec/*.md` คง ☑ = merge เข้า develop แล้ว **ไม่ sync ☑→🚀** — ROADMAP เป็นที่เดียวที่บอกสถานะ release (owner 2026-11-12) · บันทึกประวัติของแต่ละรอบคงสัญลักษณ์ ณ วันที่บันทึก
แต่ละแถว = 1 PR เข้า `develop` แถวที่ทำคู่ขนานได้มีเครื่องหมาย ∥ และ builder หลายตัวสร้างพร้อมกันได้
**release v0.3.0 แล้ว (2026-11-24)** — PR #521 `develop → main` (merge commit `47c3e545`, tag `v0.3.0`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.3.0)): ทุก task ในตาราง "Release v0.3.0" (รอบ 40) และ "รอบ 41" ที่เคยเป็น ☑ เปลี่ยนเป็น 🚀 (PAY-13 คง ✕; บรรทัดประวัติคงสัญลักษณ์ ณ วันที่บันทึก; รอบ 42 ยัง ☐) · task ที่ merge เข้า develop หลังจากนี้ใช้ ☑ จนถึง release ถัดไป (v0.3.1) ·
**release v0.2.0 แล้ว (2026-11-19)** — PR #423 `develop → main` (merge commit `e274d387`, tag `v0.2.0`): ทุก task ในตาราง milestone/Admin UI ที่เคยเป็น ☑ เปลี่ยนเป็น 🚀 (บรรทัดประวัติคงสัญลักษณ์ ณ วันที่บันทึก) · task ที่ merge เข้า develop หลังจากนี้ใช้ ☑ จนถึง release ถัดไป ·
**release v0.1.0 แล้ว (2026-11-11)** — PR #342 `develop → main` (merge commit `15fce017`, tag `v0.1.0`): ทุก task ที่เคยเป็น ☑ ใน ROADMAP เปลี่ยนเป็น 🚀 · task ที่ merge เข้า develop หลังจากนี้ใช้ ☑ จนถึง release ถัดไป ·
**สถานะล่าสุด (2026-11-24)**: ไม่มี PR เปิด (นอกจาก PR เอกสารนี้) · รอบ 42 (☐ 19 task ณ วันนั้น — ภายหลังเพิ่มเป็น 21 task ☑ ครบ 2026-11-24, ดูหัวข้อ "รอบ 42 — ผลจริง" ท้ายไฟล์) → release v0.3.1 · ไม่มีคำถาม owner ค้าง · ก่อน go-live ยังต้องทำ Go-live checklist ใน `docs/ops/production.md` ·
(ประวัติ) **ปิดรอบ 41 (2026-11-23, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — ณ วันนั้นรอ release v0.3.0; release แล้ว 2026-11-24): ทุก task ของหัวข้อ "Release v0.3.0" (รอบ 40 — 31 task + CORE-75 #465) และ "รอบ 41" (CORE-76..88, OPS-33/34, EV-23..25, PAY-10..12/14/15, GB-26..30, FS-23/24, AF-25/26, ADM-43..46) — PAY-13 ✕ ปิดโดย hotfix #468 ·
**เงื่อนไข release v0.3.0 ครบ** (owner เป็นผู้ merge `develop → main`) · planner ปิดรอบหลัง CORE-84 #519 / CORE-85 #518 merge (owner 2026-11-23) · คำตัดสิน owner 2026-11-23: ไม่ทำ migration ให้ต้นแบบ `GBT-*` ที่ active ก่อนกฎข้อ 56, ข้อมูลติดต่อ CORE-85 มาจาก owner, ยังไม่เปิด issue upstream ของ `FetchError` ·
follow-up ที่ยังเป็นจริง → **รอบ 42 (☐ 19 task เสนอ — รอ owner สั่ง; release v0.3.1; ผลจริง 21 task ☑ ครบ 2026-11-24)** ในหัวข้อ "รอบ 42" ใต้ตาราง v0.3.0 ·
**owner ตัดสิน 2026-11-23**: Q-R42 = ก (release v0.3.0 ตอนนี้ รอบ 42 ไป v0.3.1), spec 04 Q26 = ก (เพดาน 200 ต่อรอบ), spec 01 Q-C16 = ก (CORE-95), spec 06 Q-P12 = ข ทำ (PAY-19), spec 08 Q13 = ก (ข้อยกเว้น testid ที่ 4 — ADR-018 ภาคผนวก 2026-11-23 (2) + `CLAUDE.md`) ·
`CLAUDE.md` เพิ่มบทเรียน 4 ข้อ (owner อนุมัติ 2026-11-23: Postgres container, `gh pr checks --watch`, รัน e2e ทุก spec ที่อ้างหน้าที่แก้, assert ข้อความ error ≠ fallback) · **ไม่มีคำถาม owner ค้าง** · ไม่มี ADR ใหม่ · (ณ 2026-11-23 PR เปิดคือ release PR #521 — owner merge แล้ว 2026-11-24) ·
ก่อน go-live ยังต้องทำตาม Go-live checklist ของ `docs/ops/production.md` (ข้อ 10–14 รวมรัน `lowercase-emails.ts` และ backfill ธง backordered บน prod DB) ·
(ประวัติ) **รอบ 40b (2026-11-21, เอกสารล้วน)**: owner ไม่ยอมรับ race ของ GB-20 (จ่ายก่อน deadline แต่ webhook มาช้า → ถูกยกเลิก) → เพิ่ม **GB-20b** (ตรวจสถานะ PI ก่อนยกเลิก — ADR-024 ภาคผนวก, spec 04 กฎข้อ 50/AC-68) หลัง GB-20 (#435) ในตาราง v0.3.0 ·
แก้ nit review: spec 02 AC-49 (100 code), spec 08 กฎ 43 (pool group ไม่มี modal)

(ประวัติ) **รอบ 40 (2026-11-21, เอกสารล้วน)**: owner ทดสอบ manual เฟส 1–9 บน v0.2.0 (develop `87cb20df`) แล้วสั่งแก้ทั้งหมดใน **release เดียว (เสนอ v0.3.0) ก่อน go-live** →
30 task ☐ ในหัวข้อ "Release v0.3.0 — แก้จากการทดสอบ manual 2026-11" ด้านล่าง (spec 01–08 หัวข้อ "Follow-up รอบ 40") · **ADR ใหม่ accepted (owner 2026-11-21)**: ADR-024 (GB กัน + ยกเลิก PI + คืนเงินอัตโนมัติ — ฉบับแก้ตาม review #425), ADR-025 (reset payment collection ของ cart ที่ถูกคืนเงิน),
ADR-026 (ล็อกส่วนลดของกลุ่ม) + ภาคผนวก ADR-016 (allow-list `payment_status`) · **owner ตอบครบ 2026-11-21**: spec 04 Q24 = ก, Q25 อนุมัติ, spec 06 Q10 อนุมัติ, spec 01 Q-C12 = ก, กฎลบ pool (spec 02 กฎ 36) ยืนยัน,
เปิด issue upstream ทั้งสองเรื่องได้ (session หลักเปิด; ร่างอยู่ใน PAY-8/OPS-32) · ไม่มีคำถามค้าง ·
เลข ADR สำหรับ staging/เปลี่ยนวิธี deploy (เดิมอ้าง ADR-024) เลื่อนเป็นเลขว่างถัดไป (ADR-027) · ไม่มี PR เปิด (นอกจาก PR เอกสารรอบนี้) ·
(ประวัติ) **ปิดรอบ 39 (2026-11-19, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): ADM-38 #421 + เอกสาร #420 (รอบ 39) ·
ผล ADM-38: ตาราง Ledger คอลัมน์ Affiliate td 274px (เนื้อหา 250px) คง tooltip "ชื่อ อีเมล" ของ `TruncatedCell`, คอลัมน์สุดท้าย Status เป็น auto → เห็น Status โดยไม่เลื่อนแนวนอน (qa ที่ 1280: ตาราง 3163px → 1036px, Status right 3395 → 1268px; Status auto 174/334/734px ที่ 1280/1440/1920) ·
red 3 ขั้น: (1) develop + wrapper testid ล้มที่เนื้อหา cell Affiliate 2589.5px (ไม่ใช่ locator) → (2) + `size`/`maxSize` ยังล้ม 261.9/409.1px → (3) + Status auto green; `--repeat-each=5` 45/45, ชุด admin เต็ม 98/98; reviewer APPROVE + CI เขียว; qa REPORT defect ไม่พบ ·
หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 38)": ข้อ ก ☑ ครบ (ADM-38 #421) · ข/ค ที่ยังไม่มี task คงไว้ ·
ไม่มี PR เปิด · ไม่มีงานพักไว้ · ไม่มี task ที่ owner สั่งค้าง · ไม่มีคำถาม owner ค้าง · follow-up ใหม่ (hygiene/backlog/บทเรียน — ไม่มีข้อที่ต้องให้ owner ตัดสิน) → หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 39)" ·
ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) · ที่เหลือคือ go-live — ดูบรรทัด "ก่อนเปิดร้านจริง (go-live)" ·
(ประวัติ) **รอบ 39 (2026-11-19, เอกสารล้วน)**: owner ตอบข้อ ก ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 38)" 2026-11-19 = **ก แก้แบบ ADM-37** (รวม nit กลุ่ม ข ของ review #418) ·
**owner สั่งทำ 2026-11-19 (☐; ไม่บล็อก release; เริ่มได้เมื่อ PR เอกสารรอบ 39 merge)**: **ADM-38** (spec 08 หัวข้อ "Follow-up รอบ 39" กฎ 42, AC-43 — ตาราง Ledger คอลัมน์ Affiliate `size`/`maxSize` 274 คง tooltip "ชื่อ อีเมล" ของ `TruncatedCell`,
คอลัมน์สุดท้าย Status เป็น auto, wrapper testid `affiliate-ledger-table`, e2e 1280/1920 + `tag()` prefix ต่อ task + แยก comment AF-14/กฎ 41a ใน payouts; qa) ·
ไม่มี PR เปิด · ไม่มีงานพักไว้ · ไม่มีคำถาม owner ใหม่ · ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) · ที่เหลือก่อน go-live ดูบรรทัด "ก่อนเปิดร้านจริง (go-live)" ·
(ประวัติ) **ปิดรอบ 38 (2026-11-19, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): ADM-37 #418 + เอกสาร #417 (ปิดรอบ 37) ·
ผล ADM-37: คอลัมน์ Affiliate ของ payouts จำกัด 274px คง tooltip ของ `TruncatedCell` เป็น "ชื่อ อีเมล" (ตาราง payouts 3744px → 1418px ที่ 1280 — qa) · คอลัมน์ข้อความของ programs/affiliates/payouts ≤ 250px ที่ 1920 โดยคอลัมน์สุดท้ายรับส่วนเกิน
(**owner ตอบ spec 08 Q12 = ก 2026-11-19** — ช่องว่างหลังปุ่ม `…` 122/122/91px แทน 479/421px ของทาง ข) · red 4/7 → green, `--repeat-each=5` 60/60; reviewer APPROVE + CI เขียว; qa REPORT defect ไม่พบ ·
ยกจากบรรทัดประวัติรอบ 37 (nit review #417 ข้อ 3): task ของรอบ 37 ☑ ครบในปิดรอบ 37 (GB-18, CORE-66, CORE-67, ADM-34, ADM-35; ADM-36 ☑ ผลวัด) และคำถามของรอบ 37 ตอบครบในปิดรอบ 37 (Q23 = ก, Q11 = ก) ·
ไม่มี PR เปิด · ไม่มีงานพักไว้ · ไม่มี task ที่ owner สั่งค้าง · **คำถาม owner (ไม่บล็อก release)**: ตาราง Ledger คอลัมน์ Affiliate กว้าง 2600px (qa #418 O-2 — Recommended ก ทำแบบ ADM-37) → ข้อ ก ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 38)" ท้ายไฟล์ ·
ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) · ที่เหลือก่อน go-live ดูบรรทัด "ก่อนเปิดร้านจริง (go-live)" ·
(ประวัติ) **ปิดรอบ 37 (2026-11-19, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): CORE-66 #412, ADM-34 #413, GB-18 #414, CORE-67 #415, ADM-35 #416 + เอกสาร #411 (รอบ 37) ·
ผล: ส่วนลด fixed ≥ ราคาฐานต่ำสุดของ variant ตอนสร้างแคมเปญ → 400 `invalid_data` (red 5 เคสได้ 200 → green 47/47) · preview ของ checkout แถว qty 1 ไม่มีราคาต่อหน่วย · price list แบบ sale แสดงราคาขีดฆ่าจาก `compare_at_unit_price` ตัวเดียวแม้มี promotion ·
ปิด `FocusModal` 5 ฟอร์มแล้ว focus กลับปุ่มที่เปิด (hook `useRestoreOpenerFocus`; qa 30/30) · ข้อความยาวใน 4 ตารางไม่ดันปุ่ม `…` ออกนอกจอ (ตาราง partners 4839px → 1036px ที่ 1280; tooltip ของ Medusa คงอยู่) · ทุก PR reviewer APPROVE + CI เขียว; งาน UI มี qa REPORT defect ไม่พบ (D-1 test-only ของ #416 แก้ใน PR) ·
**ADM-36 ☑ ผลวัด (ไม่มี PR โค้ด — `docs/evidence/admin-ui/ADM-36-tests.txt`)**: Escape เฟรมแรกถูกทิ้งเหมือนกันที่ customer groups ของ Medusa (19/20) และ programs ของเรา (20/20) = ทาง (A) → **owner ตอบ spec 08 Q11 = ก 2026-11-19 ปิดข้อนี้** ·
**owner ตอบแล้ว 2026-11-19**: spec 04 Q23 = ก (คงข้อจำกัด GB-18 กันได้แค่ตอนสร้าง — ไม่เปิด GB-19) · สรุปยอด `cart-totals` กับราคาขีดฆ่าของ price list ไม่ตรงกัน (qa #415 O-1) = คงเดิม (หมายเหตุใต้กฎข้อ 125f ของ spec 01) ·
**owner สั่งทำ 2026-11-19 (☐; ไม่บล็อก release; เริ่มได้เมื่อ PR เอกสารปิดรอบ 37 merge)**: **ADM-37** (spec 08 หัวข้อ "Follow-up รอบ 38" กฎ 41, AC-42 — คอลัมน์ Affiliate ของ payouts จำกัด 250px คง tooltip ของ `TruncatedCell` + คอลัมน์ auto รับความกว้างส่วนเกินใน programs/affiliates/payouts ให้คอลัมน์ข้อความ ≤ 250px ที่ 1920; qa) ·
ไม่มี PR เปิด · ไม่มีงานพักไว้ · **คำถาม owner (ไม่บล็อก ADM-37)**: spec 08 Q12 (คอลัมน์ auto = คอลัมน์สุดท้ายแทน actions ที่อยู่กลางตาราง — Recommended ก) · follow-up ใหม่ → หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 37)" ท้ายไฟล์ ·
ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **รอบ 37 (2026-11-18, เอกสารล้วน)**: owner ตัดสินข้อ ก (1)–(5) ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 36)" ครบ 2026-11-18 = **ทำทุกข้อ** (1 = ก, 2 = ข, 3 ทำ, 4 ทำ, 5 ทำ) ·
**owner สั่งทำ 2026-11-18 (☐; ไม่บล็อก release; เริ่มได้เมื่อ PR เอกสารรอบ 37 merge)**: **GB-18** (spec 04 กฎข้อ 41, AC-61 — backend ตอบ 400 เมื่อส่วนลด fixed ≥ ราคาฐานต่ำสุดของ variant ตอนสร้างแคมเปญ; ไม่มี qa) ∥
**CORE-66** (spec 01 กฎข้อ 124, AC-165 — preview ของ checkout แถว qty 1 ไม่มีราคาต่อหน่วย; qa) → **CORE-67** (spec 01 กฎข้อ 125, AC-166 — ราคาขีดฆ่าจาก `compare_at_unit_price` ของ price list แบบ sale ใน cart/preview/dropdown/order ไม่ซ้อน promotion; qa) ∥
**ADM-34** (spec 08 กฎ 38, AC-39 — ปิด `FocusModal` ที่เปิดจากปุ่มแล้ว focus กลับปุ่ม, hook ใน `components/common/` ผู้ใช้ 5 ที่; qa) → **ADM-35** (spec 08 กฎ 39, AC-40 — ข้อความยาวใน `DataTable` ไม่ดันปุ่ม `…` ออกนอกจอ คง tooltip ของ Medusa + nit #409; qa) →
**ADM-36** (spec 08 กฎ 40, AC-41 — Escape เฟรมแรก: ด่านวัดเทียบ customer groups ของ Medusa ก่อน; upstream → หยุดแล้วถาม Q11) · ลำดับ: CORE-66 → CORE-67 (`e2e/support/medusa.ts` + ความคาดหวังของ preview); ADM-34 → ADM-35 (`partners-section.tsx`) → ADM-36 (ไฟล์ตาราง + `admin-row-menu-escape.spec.ts`);
สามสายขนานกันได้ (GB-18 ∥ สาย CORE ∥ สาย ADM — ไม่มีไฟล์ร่วม) · รวม nit กลุ่ม ข ที่แตะไฟล์เดียวกัน: review #406 → CORE-66, review #404 + `optsOut` #409 → ADM-34, review/qa #409 ที่เหลือ → ADM-35 ·
ข้อเท็จจริงที่ตรวจ: Medusa 2.22.1 คุม adjustment ไม่ให้เกินยอดของ line (ยอดไม่ติดลบ แต่ส่วนลด ≥ ราคา = ของฟรี); `/app/products` ใช้ `_DataTable` คนละ implementation — ตัวเทียบของ ADM-36 คือ customer groups ·
ไม่มี PR เปิด · ไม่มีงานพักไว้ · **คำถาม owner (ไม่บล็อก task ใด)**: spec 04 Q23 (กันส่วนลดตอนแก้ที่หน้า promotion ผ่าน hook `promotionsUpdated` — Recommended ก คงข้อจำกัด); spec 08 Q11 (ถามเฉพาะเมื่อ ADM-36 ได้ทาง A) ·
ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **ปิดรอบ 36 (2026-11-18, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): ADM-30 #402, OPS-28 #403, ADM-31 #404, CORE-65 #406, OPS-29 #407, ADM-32 #408, ADM-33 #409 + เอกสาร #401 (รอบ 36), #405 (รอบ 36 ส่วนที่ 2) ·
ผล: ขั้นตรวจ "ต้องไม่พบ" ใน CI เป็น fail-closed (`tools/ci/assert-absent.sh` — เดิมผ่านเงียบ exit 0 เมื่อ path ไม่มี, ใหม่ exit 2) และ step OPS-15 ล้มเมื่อไม่มี log · image ไม่มีไฟล์ test (`__tests__` 23 → 0 directory, `*.spec.js` 97 → 0) ·
static ของ e2e ล้มเมื่อสิ่งที่ตรวจหาย (mutation M1–M3) · ฟอร์ม `FocusModal` 5 จุด (6 ฟอร์ม) มี accessible name ไม่มี console error `DialogTitle` (หน้าตาต่าง 0 px) · error รูปค่าของช่องตัวเลขในฟอร์ม Create campaign อยู่ใต้ช่อง ·
เมนูต่อแถว 5 ตารางปิดด้วย Escape ครั้งเดียว (qa 30/30; develop ค้าง 19/30) · แถว qty 1 ของ order ไม่มีราคาต่อหน่วย · ทุก task reviewer APPROVE + CI เขียว; งาน UI มี qa REPORT defect ไม่พบ ·
ไม่มี PR เปิด · ไม่มีงานพักไว้ · **รอ owner ตัดสิน (ไม่บล็อก release)**: กลุ่ม ก (1)–(5) ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 36)" ท้ายไฟล์ (**ตัดสินครบในรอบ 37**) · ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **รอบ 36 ส่วนที่ 2 (2026-11-18, เอกสารล้วน)**: owner ตอบข้อ UX กลุ่ม ค ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31)" = **ข "ตรวจซ้ำบน develop แล้วเปิด task เฉพาะข้อที่ยังจริง"** → qa ตรวจบน develop `8425a53f` (prod build) และ
owner ตัดสินราคาซ้ำในหน้า order-completed = **ก "ซ่อนราคาต่อหน่วยเมื่อ quantity === 1"** (2026-11-18) · **owner สั่งทำ 2026-11-18 (☐; ไม่บล็อก release)**:
**ADM-32** (spec 08 กฎ 36, AC-37 — error รูปค่าของช่องจำนวนในฟอร์ม Create campaign ใต้ช่อง ≤ `INT4_MAX`; 400 อื่นคง toast; qa) ∥ **ADM-33** (spec 08 กฎ 37, AC-38 — `meta.___truncateTooltip: false` ในคอลัมน์ actions 5 ตาราง → Escape ครั้งเดียวปิดเมนู; `closeRowMenu` ตามผลวัด; qa) — **ทั้งคู่ ← ADM-31 (#404)** (ไฟล์ร่วม `create-campaign.tsx` / `partners-section.tsx` + `medusa-ui.unit.spec.ts`) ∥
**CORE-65** (spec 01 กฎข้อ 123, AC-164 — `Item` ของ order ไม่แสดงราคาต่อหน่วยเมื่อ qty 1; qa; เริ่มได้เมื่อ PR เอกสารนี้ merge) · ADM-32 ∥ ADM-33 ∥ CORE-65 ไม่มีไฟล์ร่วมกัน และไม่ชน OPS-28 #403 (ADM-30 #402 merge ก่อน #405) — ☑ ครบในปิดรอบ 36 ·
ปิด (ไม่มี task): ข้อความ 400 ของ `status` (zod union — upstream เหมือนกัน, UI ทำให้เกิดไม่ได้), `data-value` float (ยอมรับแล้ว spec 01 รอบ 30) · ไม่มีคำถามค้างของ owner · ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **รอบ 36 (2026-11-18, เอกสารล้วน)**: owner สั่ง "ให้ planner เริ่มรอบ 36" → planner รวบ follow-up ของหัวข้อปิดรอบ 30/31–35 ท้ายไฟล์ (ตรวจกับโค้ดบน develop `14837f04`) เป็น task hygiene 4 ตัว
**(☐ เสนอ — รอ owner สั่งทำ; ไม่บล็อก release — owner สั่งทำทั้ง 4 ตัว 2026-11-18, ☑ ครบในปิดรอบ 36)**: **OPS-28** (spec 07 AC-43 — ขั้นตรวจ "ต้องไม่พบ" ใน CI ล้มเมื่อ grep error ไม่ผ่านเงียบ, `tools/ci/assert-absent.sh` + test, step OPS-15 ล้มเมื่อไม่มี log) →
**OPS-29** (spec 07 AC-44 — `.dockerignore` ตัด `__tests__` ไม่ให้ไฟล์ test ที่ compile แล้วเข้า image + ขั้นตรวจ image; ← OPS-28 เพราะ step เดียวกันของ `ci.yml`) ∥
**ADM-30** (spec 08 กฎ 34, AC-35 — static ของ e2e ที่ผ่านได้แม้ไม่มีสิ่งที่ตรวจ: comment ไม่นับ, บังคับ `pathname`, `finally` ของ AC-44 จริง; test-only) ∥
**ADM-31** (spec 08 กฎ 35, AC-36 — `FocusModal.Title asChild` ของ `@medusajs/ui` ในฟอร์ม `FocusModal` 5 จุด แก้ console error `DialogTitle` + dialog ไม่มีชื่อ; qa REPORT) ·
ทำขนานได้: OPS-28 ∥ ADM-30 ∥ ADM-31 (ไม่มีไฟล์ร่วม); OPS-29 หลัง OPS-28 merge · ไม่มีคำถามบังคับของ owner (ข้อ UX ที่ค้างอยู่เป็นทางเลือก — ดูหัวข้อ follow-up ปิดรอบ 30/31 ข้อ ค) · ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **ปิดรอบ 35 (2026-11-18, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): OPS-27 #399 + เอกสาร #398 (รอบ 35) ·
ผล OPS-27: Dockerfile/CI/คำสั่ง prod-like ใน `CLAUDE.md` build ด้วย `NODE_ENV=production` (placeholder ของ guard inline เฉพาะบรรทัด build — Q-O6 = ก) → admin bundle ไม่มี "Development Mode" (เล็กลง ~336KB), qa ซ้ำ AC-27 ไม่มี stack ทุกเคส, image รันโดยไม่มี env ยังล้มที่ guard ·
ไม่มี PR เปิด · ไม่มีคำถามค้างของ owner · ไม่มีงานพักไว้ · follow-up → หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 35)" ท้ายไฟล์ ·
(ประวัติ) **รอบ 35 (2026-11-18, เอกสารล้วน)**: owner สั่งทำ ADM-22 2026-11-18 → qa ตรวจบน build production (develop `9cd0770d`, ไม่มี PR) **☑ ผลตรวจ** (`docs/evidence/admin-ui/ADM-22/REPORT.md`): เข้า spec 08 กฎ 26b — หน้า error ของ admin แสดง "Error Details (Development Mode)" + stack
แต่สาเหตุระดับ build (`medusa build` ตั้ง `NODE_ENV=development` เองเมื่อไม่มีค่า → ฝังใน admin bundle ทุกหน้า) · **owner ตัดสินข้อ ก "แก้ที่การ build" 2026-11-18** → ADM-22 ไม่พักแล้ว, **ADM-22b ✕ ไม่เปิด** ·
**owner สั่งทำ 2026-11-18 (☐ พร้อมเริ่มหลัง PR เอกสารรอบ 35 merge)**: OPS-27 (spec 07 หัวข้อ "Follow-up รอบ 35", AC-42 — `NODE_ENV=production` เฉพาะขั้น build ใน Dockerfile + CI + คำสั่ง prod-like ใน `CLAUDE.md`; ขั้นตรวจ bundle/image ใน CI; qa ซ้ำ AC-27 บน build ใหม่) ·
**owner ตอบแล้ว 2026-11-18**: spec 07 Q-O6 = ก — `medusa build` โหลด `medusa-config.ts` ทำให้ guard (ADR-010/OPS-7/OPS-21) throw ใน stage build ของ Dockerfile ที่ไม่มี env → ก: placeholder inline เฉพาะบรรทัด build (ไม่มี `ALLOW_TEST_PROVIDERS`, ไม่แตะ guard/ADR) · ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **ปิดรอบ 34 (2026-11-18, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): ADM-29 #396 + เอกสาร #395 (รอบ 34) ·
ผล ADM-29: test payout ใช้ tag ตัวอักษร + assert `count` = 1 ของผล `q` (red: tag ที่บังคับให้มี "249" ล้มใน 2.0s ที่ `count` = 250 ไม่ใช่ timeout; green `--repeat-each=20` 20/20; static ครอบ AC-12 ตัวแรก + payout) ·
**พักไว้ (☐ — owner ยังไม่สั่งทำ)**: ADM-22 · ไม่มีคำถามค้างของ owner · ไม่มี task id ใหม่ · follow-up → หัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 34)" ท้ายไฟล์ ·
(ประวัติ) **รอบ 34 (2026-11-18, เอกสารล้วน)**: owner ตัดสินข้อ ก (1)–(2) ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 33)" ครบ 2026-11-18 ·
spec 01 Q-C11 = ก → คู่มือ + test ของ CORE-64 อย่างเดียว (ไม่มี task) · **owner สั่งทำ 2026-11-18 (☐ พร้อมเริ่ม — ☑ ในปิดรอบ 34)**: ADM-29 (spec 08 กฎ 33, AC-34 — test payout ใช้ tag ตัวอักษร + assert `count` = 1; static "tag ไม่มีตัวเลข" ครอบสอง test; test-only) ·
spec 08 กฎ 32f แก้ถ้อยคำเป็น "assert จำนวนผลก่อนใช้ผลการค้น" (nit review #394) · **พักไว้ (☐ — owner ยังไม่สั่งทำ)**: ADM-22 · ไม่มีคำถามค้างของ owner · ไม่มี ADR ใหม่ (ADR-024 ยังว่าง) ·
(ประวัติ) **ปิดรอบ 33 (2026-11-18, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): ADM-28 #393, CORE-64 #392 + เอกสาร #391 (รอบ 33) ·
ผล ADM-28: สาเหตุ flaky AC-12 ยืนยันจาก trace ทั้งสอง run — tag `adm9${Date.now()}` บังเอิญมีเลข "249" และ `q` ของ Medusa 2.22.1 แยกคำด้วยช่องว่างแล้ว AND ILIKE → "<tag> col 249" ตรงทั้ง 250 collection; แก้ tag เป็นตัวอักษร + assert `count === 1` (test-only; บทเรียนใน spec 08 กฎ 32f) ·
ผล CORE-64: dashboard 2.22.1 มีสวิตช์ "Does promotion include taxes?" (ค่าเริ่มต้นปิด) เปิดแล้ว fixed ลดตรงจำนวนที่ตั้ง — คู่มือ `docs/guides/admin-promotions.md` ·
**รอ owner ตัดสิน ณ ปิดรอบ 33** (**ตอบครบในรอบ 34**): spec 01 Q-C11 และข้อ [แนะนำเปิด task] ในหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 33)" ท้ายไฟล์ · **พักไว้ (☐ — owner ยังไม่สั่งทำ)**: ADM-22 · ไม่มี task id ใหม่ ·
(ประวัติ) **รอบ 33 (2026-11-17, เอกสารล้วน)**: owner ตัดสินกลุ่ม ก (1)–(5) ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 32)" ครบ 2026-11-17 ·
**owner สั่งทำ 2026-11-17 (☐ พร้อมเริ่ม — ☑ ครบในปิดรอบ 33)**: CORE-64 (spec 01 — promotion fixed `is_tax_inclusive: true` เสมอ + คู่มือ + integration/e2e) ∥ ADM-28 (spec 08 — หาสาเหตุ flaky AC-12 จาก trace; **เริ่มเร็ว** artifact ของ run 44071909424 หมดอายุราว 2026-12-01) — ไม่มีไฟล์ร่วม (ยกเว้นอาจแตะ `e2e/core-46-e2e-hygiene.unit.spec.ts` ทั้งคู่ คนละ test); ลำดับ merge ที่แนะนำ ADM-28 → CORE-64 ·
ยอมรับใน v1 (ไม่มี task): (2) ลบเบอร์โทรในหน้าบัญชีไม่ได้ (spec 01 กฎข้อ 121b), (5) ลดค่าส่ง 100% แสดงแยก (กฎข้อ 115) · (3) OPS-26 หยุด → วัดบน staging เป็นรายการก่อน go-live (spec 07) · **คำถามใหม่ถึง owner**: spec 01 Q-C11 (กันลืมเปิด `is_tax_inclusive` เพิ่มจากคู่มือไหม — ไม่บล็อก CORE-64) · ไม่มี ADR ใหม่ ·
(ประวัติ) **ปิดรอบ 32 (2026-11-17, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): CORE-62 #384, OPS-26 #385, CORE-63 #386, GB-17 #387, CORE-61 #388, ADM-27 #389 + เอกสาร #383 (รอบ 32) ·
ผล OPS-26: 2 process ลด median checkout ~13% แต่ไม่เกินความแปรปรวน (ค่าละ 1 run, runner 4 vCPU ร่วมกับ k6) → ไม่เปลี่ยนวิธี deploy prod **ไม่เปิด ADR-024** (`docs/evidence/scale/OPS-26/REPORT.md`; spec 07 กฎ (d) แก้เป็น 10 × (n + 1)) ·
**พักไว้ (☐ — owner ยังไม่สั่งทำ)**: ADM-22 · **รอ owner ตัดสิน**: กลุ่ม ก (1)–(5) ของหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 32)" ท้ายไฟล์ (**ตัดสินครบในรอบ 33**) · ไม่มี task id ใหม่ ·
(ประวัติ) **ปิดรอบ 30/31 (2026-11-14, เอกสารล้วน)**: merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): OPS-25 #366, CORE-59 #367, AF-23 #368, CORE-58 #369, OPS-23 #371, CORE-60 #372, ADM-23 #373, ADM-15 #374, ADM-24 #375,
ADM-18 #377, ADM-26 #379, ADM-19 #380, ADM-25 #381 + เอกสาร #364 (บทเรียน evidence ใน `CLAUDE.md`), #365 (รอบ 30), #370 (รอบ 31), #376 (ADM-18 = ก + แก้ AC-40), #378 (ADM-26 = ก) ·
ผล OPS-23: คง default pool 10 (ไม่ตั้ง `DATABASE_POOL_MAX`) **ไม่เปิด ADR-020** (`docs/evidence/scale/OPS-23/REPORT.md`) ·
(ประวัติ) **รอบ 32 (2026-11-17, เอกสารล้วน) — owner อนุมัติ "ตามที่เสนอ"**: **owner สั่งทำ 2026-11-17 (☐ พร้อมเริ่ม — รอ PR เอกสารรอบ 32 merge, ไม่บล็อก release — ☑ ครบในปิดรอบ 32)**: GB-17 (spec 04 — int4 ใน admin validator 4 module + `hold_days`/`attribution_window_days` ≤ 36500) ∥ CORE-61 (spec 01 — e2e hygiene/flaky) ∥ CORE-62 (spec 01 — ป้าย "ก่อนส่วนลด" เฉพาะราคาสินค้าลดจริง; owner ตัดสินข้อ (4) เอง) ∥ CORE-63 (spec 01 — zero-width ช่องที่อยู่ที่เหลือ) ∥ ADM-27 (spec 08 — prompt ก่อนปิดฟอร์ม dirty) ∥ OPS-26 (spec 07 — วัด server 1 vs 2 process) ·
ชนไฟล์กันคู่เดียว: CORE-61 × ADM-27 (ไฟล์ e2e admin 3 ไฟล์ + `e2e/support/admin.ts`) → **CORE-61 merge ก่อน** แล้ว ADM-27 rebase; ลำดับ merge ที่แนะนำ: GB-17 → CORE-61 → CORE-62 → CORE-63 → ADM-27; OPS-26 อิสระ (เป็น run วัดผล) ·
**คำตัดสินของ owner 2026-11-17 (คำถามรอบ 32 ตอบครบ)**: spec 07 Q-O5 = ก → OPS-26 · spec 08 Q9 = ก → ADM-27 · spec 01 Q-C10 = ก → CORE-63 · spec 08 Q10 = ก (คงเดิม ไม่มี task) · spec 05 Q21 = ก → รวมใน GB-17 · ไม่มีคำถามค้างของ owner ·
**พักไว้ (☐ — owner ยังไม่สั่งทำ)**: ADM-22 (qa ยืนยันบน build production ก่อน — spec 08 กฎ 26, AC-27) ·
(ประวัติ) **รอ owner ตัดสิน ณ ปิดรอบ 30/31** (กลุ่ม ก ของหัวข้อ follow-up ท้ายไฟล์ — **แปลงแล้วในรอบ 32**): (1) bug int4 ใน campaign → GB-17 · (2) งาน CPU ของ checkout → Q-O5 · (3) prompt ก่อนปิดฟอร์มที่ dirty → Q9 · (4) ป้าย "ก่อนส่วนลด" → CORE-62 · (5) zero-width → Q-C10 · (6) ปุ่ม Prev/ลองใหม่ → Q10 ·
(ประวัติ) **รอบ 30 (2026-11-13, เอกสารล้วน)**: owner อนุมัติให้แปลง follow-up ของรอบ 29 (#351–#363) เป็น spec/task → task ใหม่ทั้งหมด ☐ ไม่บล็อก release — **owner สั่งทำทั้งหมด 2026-11-13** (บันทึกในรอบ 31):
spec 01 CORE-58 (ที่อยู่ zero-width + `normalize` ที่เดียว) ∥ CORE-59 (e2e hygiene) · spec 05 AF-23 (test-only) · spec 07 OPS-25 (comment CI) · spec 08 ADM-23 ∥ ADM-24 → ADM-25 (← ADM-23) ∥ ADM-26 (← ADM-24; ยืนยันก่อน) ·
**คำตัดสินของ owner 2026-11-13 (รอบ 31, เอกสารล้วน)**: spec 01 Q-C8 = ก → **CORE-60** (ป้ายแถวแรกของ `cart-totals` เป็น "ยอดรวมสินค้าก่อนส่วนลด (รวม VAT)" เฉพาะเมื่อมีส่วนลด, dropdown คงเดิม — กฎข้อ 118, AC-159; เริ่มได้เมื่อ PR เอกสารรอบ 31 merge) ·
Q-C9 = ก → ภาคผนวก 2026-11-13 ของ ADR-014 ("VAT" = กลุ่ม "หน่วย/รหัส" ของข้อ 4; `ALLOWED`/`eslint-disable` คงเดิม ไม่มีโค้ด) · ไม่มีคำถามค้างของ owner · ไม่มี ADR ใหม่ ·
**คำตัดสินของ owner 2026-11-14 (เอกสารล้วน)**: ADM-18 = ก — Esc ก่อน URL commit ทำ filter ของ `evoucher-codes` หาย (ต้นเหตุ `@medusajs/ui` 4.2.8) ยอมรับใน v1, ไม่เปิด issue upstream; ADM-18 เป็น test-only (AC-22 รอ URL commit ก่อนกด Esc — spec 08 กฎ 22) · ADM-26 = ก "กันฟอร์มปิด" — ยืนยันแล้ว Escape ขณะ `Combobox` เปิดปิดทั้ง `FocusModal` ฟอร์ม payout/program (10/10, develop `e994246f`; ต้นเหตุ Radix dismissable-layer × Ariakit ใน `@medusajs/ui` 4.2.8/`@medusajs/dashboard` 2.22.1) → `onEscapeKeyDown` กัน modal ปิดขณะ combobox ขยาย, Escape ไม่ปิดรายการ (ยอมรับ), ไม่เปิด issue upstream ตอนนี้ (spec 08 กฎ 30, AC-31) · แก้ข้อเท็จจริง spec 07 AC-40 (unit test ที่อ่าน `docs/ops/**` รันเมื่อ `backend=true`) ·
(ประวัติ) **ปิดรอบ 29 (2026-11-13, เอกสารล้วน)**: owner สั่งทำต่อ 2026-11-13 ("ตามที่เสนอ") → merge เข้า develop แล้ว (☑ — รอ release ถัดไปหลัง v0.1.0): CORE-56 #351, CORE-57 #352, CORE-52 #353,
OPS-22 #354 (รวมแก้ `CLAUDE.md` 2 จุดที่ owner อนุมัติ), CORE-54 #355, OPS-24 #356, GB-16 #357, CORE-53 #358, ADM-16 #359, ADM-17 #360, ADM-21a #361, ADM-21b #362 (ADM-16/17 ทำเพราะเป็น dependency ของ ADM-21a/21b) + chore #350 (เลิก track `next-env.d.ts` ของ storefront) ·
**พักไว้ (☐ — owner ยังไม่สั่งทำ)**: ADM-22 (qa ยืนยันบน build production ก่อน — spec 08 กฎ 26, AC-27) ·
**owner สั่งทำ 2026-11-13 (☐ ไม่บล็อก release — ☑ ครบในปิดรอบ 30/31)**: CORE-58 ∥ CORE-59 ∥ CORE-60 (← PR เอกสารรอบ 31) · AF-23 · OPS-25 · OPS-23 · ADM-23 ∥ ADM-24 → ADM-25 (← ADM-23) ∥ ADM-26 (← ADM-24) · ADM-15 · ADM-18 · ADM-19 · ไม่มีคำถามค้างของ owner ·
**ก่อนเปิดร้านจริง (go-live)**: spec 06 Q1 ยืนยันบัญชี Stripe live นิติบุคคลไทย + PromptPay (ข้อ 6 ของ go-live checklist ใน `docs/ops/production.md`), spec 01 Q-F1 ค่าส่ง ฿10 เป็น placeholder (ข้อ 5), smoke test บน production (`check:go-live` + `tools/ops/smoke-*.sh`),
(รอบ 33, owner (3) = ก) วัด checkout แบบ OPS-26/AC-41 ซ้ำบน staging ที่แยก k6 ออกจาก stack แล้วตัดสินจำนวน server process/replica (staging ต้องมี ADR ก่อน; เปลี่ยนวิธี deploy → ADR-024 — spec 07 ท้ายหัวข้อ "Follow-up รอบ 32"; **รอบ 40: ADR-024 ถูกใช้แล้ว → ใช้เลขว่างถัดไป ADR-027**) ·
**(รอบ 40) release v0.3.0 ต้องครบก่อน go-live** — หัวข้อ "Release v0.3.0 — แก้จากการทดสอบ manual 2026-11" ·
(ประวัติ) **รอบ 28 (2026-11-10, เอกสารล้วน)**: merge เพิ่มหลังปิดรอบ 27: EV-18 #339, AF-22 #340 · **เงื่อนไข release v0.1.0 ครบทุกข้อ** (CORE-12/12b/17/18, OPS-21 #325, EV-15 #326, CORE-55 #336 ☑ — `develop → main` owner เป็นผู้ merge) ·
**คำตัดสินของ owner รอบ 28 ("ตามที่แนะนำ" ทุกข้อ แต่ยังไม่สั่งทำ)**: Q-C6 = ก (CORE-56 middleware lock — spec 01 กฎข้อ 114), Q-C7 = ก (CORE-57 `cart-totals` ฐานรวม VAT — spec 01 กฎข้อ 115, AC-156), AF-M-03 = แก้ AC-15 ให้ตรงพฤติกรรมจริง (spec 05 กฎ 13; ไม่มี task), ADM-21 = ทำ (แยก ADM-21a/21b — spec 08 กฎ 25, AC-25..26), ADM-22 = ยืนยันก่อน (qa บน build production — spec 08 กฎ 26, AC-27) ·
**พักไว้ (☐ พร้อมเริ่ม — owner ยังไม่สั่งทำ)**: CORE-56, CORE-57, ADM-21a, ADM-21b, ADM-22 — ไม่บล็อก release ·
**เริ่มได้ ไม่บล็อก release**: CORE-52, CORE-53, CORE-54, GB-16, OPS-22, OPS-23, OPS-24, ADM-15, ADM-16, ADM-17, ADM-18, ADM-19 · ไม่มีคำถามค้างของ owner ·
(ประวัติ) **ปิดรอบ 27 (2026-11-10, เอกสารล้วน)**: merge เข้า develop แล้ว: EV-16 #333, AF-21 #334, ADM-20 #335, **CORE-55 #336**, EV-17 #337 →
**เงื่อนไข release v0.1.0 ครบทุกข้อแล้ว** (CORE-12/12b/17/18 ☑, OPS-21 ☑ #325, EV-15 ☑ #326, CORE-55 ☑ #336 — `develop → main` owner เป็นผู้ merge) ·
follow-up ใหม่ (ไม่บล็อก release): EV-18 ∥ AF-22 เริ่มได้ทันที (คนละไฟล์) · CORE-56 รอ owner ตอบ Q-C6 (spec 01) ·
ยังรอ owner: ADM-21, ADM-22 (สั่งทำหรือไม่), AF-M-03, Q-C7 วิธีแสดงค่าส่ง (สรุปยอด ฿9.35 ก่อน VAT vs ขั้นจัดส่ง ฿10 — spec 01) ·
(ประวัติ) **รอบ 27 (2026-11-10, เอกสารล้วน) — บั๊กจากการทดสอบจริงบน develop `84b9e610`**: **บล็อก release v0.1.0: CORE-55 ☐** (return จากหน้าเว็บรับของไม่ได้; ADR-022 accepted — เริ่มได้หลัง PR spec รอบ 27 merge) · ไม่บล็อก: EV-16 ∥ AF-21 ∥ ADM-20 (เริ่มได้เมื่อ PR รอบนี้ merge, ไม่ชนไฟล์กัน) · follow-up ที่ยังไม่สั่งทำ: ADM-21, ADM-22 · EV-17 (← EV-16; owner ตอบ Q14 = ก) ·
**ปิดรอบ 26 (2026-11-09, เอกสารล้วน)**: merge เข้า develop แล้วถึง #328 — #308 เอกสาร sync รอบ 25, CORE-50 #309, CORE-19f #310, ADM-11 #311, CORE-49 #312, ADM-12 #313, CORE-4j #314, ADM-10 #315, ADM-8b #316, OPS-20b #318, OPS-5 #319, EV-7d #320, ADM-13 #321, ADM-9 #322, #323 spec รอบ 26, #324 hotfix ADM-10 (`PageOffsetGate`), OPS-21 #325, EV-15 #326, ADM-14 #327, CORE-51 #328 (#317 draft พิสูจน์ของ CORE-49 ปิดโดยไม่ merge) ·
เงื่อนไข release v0.1.0 ของรอบ 26 ครบ (OPS-21 ☑, EV-15 ☑) แต่**รอบ 27 เพิ่ม CORE-55** (ปิดรอบ 27: ☑ #336) · งานที่เหลือ ☐ ไม่บล็อก release: CORE-52, CORE-53, CORE-54, GB-16, OPS-22, OPS-23, OPS-24, ADM-15..19 (+ ปิดรอบ 27: EV-18, AF-22, CORE-56) ·
ก่อนเปิดร้านจริง: Q-F1 ค่าส่ง ฿10 เป็น placeholder (ข้อ 5) และ spec 06 Q1 ยืนยันบัญชี Stripe ไทย/PromptPay (ข้อ 6) อยู่ใน go-live checklist ของ `docs/ops/production.md`; ลด AC-15 ของ spec 08 กลับเป็น ≤ 2 (Q8) อยู่ใน checklist bump `@medusajs/*` ข้อ 9 ของ spec 07 ·
**รอบ 26 (2026-11-09, เอกสารล้วน)** — follow-up จาก review/qa รอบ 25: **บล็อก release v0.1.0: OPS-21, EV-15** · ไม่บล็อก: OPS-22, CORE-52 (← #320), CORE-53, GB-16, ADM-15 (← #321), ADM-16, ADM-17 (← #322) · OPS-23 (← OPS-20b) · owner ตัดสิน 2026-11-09: Q-O4 = ก, Q8 (spec 08) = ก, Q12 = ก และ Q13 = ก (spec 02; ADR-021 accepted — EV-15 เริ่มได้เมื่อ PR รอบนี้ merge), OPS-22 ปรับประโยคใน `CLAUDE.md` ·
**สถานะรอบ 25 (2026-11-09)** — merge เข้า develop แล้วถึง #307 (train #307 รอบ 24: CORE-48 #300, CORE-4i-b #305, ADM-7 #301, ADM-5 #302, ADM-8a #304), **ไม่มี PR เปิด** ·
sync สถานะที่ค้างเป็น ☐/◐: CORE-25 #199, CORE-9b #200, EV-N2 #201, CORE-10c #202, GB-9 #196, AF-17 #207, GB-10 #208, CORE-26 #209, FS-19 #211, CORE-15b #213, CORE-23c #214, AF-15 #215,
FS-18 #216, EV-7e #217, CORE-9c #218, EV-N3 #219, CORE-4i (#222 4i-a + #305 4i-b) ·
**งานที่ owner สั่งรอบ 2026-11-09 เสร็จครบ** (CORE-4j, CORE-5d, CORE-19f, CORE-49, CORE-50, CORE-51, EV-7d, ADM-8b, ADM-9..14, OPS-5, OPS-20b) ·
**owner ตัดสิน 2026-11-09**: spec 02 Q1–Q3 = ยืนยันค่าเริ่มต้น (PIN optional, วันหมดอายุต่อ code ในคอลัมน์ CSV optional, code จาก order ที่คืนเงินไม่นำกลับมาขาย) ·
spec 06 Q1 ยังไม่ยืนยัน — ใช้ Stripe test mode ต่อ, ยืนยันนิติบุคคลไทย + PromptPay เป็นข้อ 6 ของ go-live checklist (`docs/ops/production.md`) · spec 01 Q-F1 คง ฿10 placeholder (ยังอยู่ใน go-live checklist)

(ประวัติ) สถานะตาม PR #1–#185 (2026-10-28, **รอบ 12** — ข้อมูลจาก session หลัก): merge แล้วถึง #185 — รอบนี้ #148 FS-14, #149 EV-N1, #150 CORE-14f, #151 CORE-19b, #152 spec รอบ 11,
#153 AF-3c, #154 CORE-23b, #155 EV-7a, #156 OPS-15, #157 PAY-3a, #158 AF-13, #159 CORE-10b, #160 CORE-19d, #161 GB-N3, #162 CORE-4h, #163 AF-12a, #164 FS-17, #165 AF-12b, #166 CORE-19e,
#167 EV-13, #168 CORE-20d, #169 CORE-5c, #170 CORE-4g, #171 EV-5c, #172 OPS-12, #173 AF-8b, #174 EV-7c, #175 OPS-4, #176 AF-12c, #177 CORE-15, #178 FS-15, #179 EV-7b, #180 OPS-16,
#181 (กฎ admin ใช้ของ Medusa), #182 AF-8c, #183 ADR-018/spec 08, #184 spec PAY-3b (race 400), #185 GB-5;
#186 ADM-1 ☑ (กำลัง merge); เปิดอยู่ (◐): #187 AF-14, #188 spec รอบ 12, #189 PAY-3b1 (PAY-3b แยกเป็น 3b1/3b2 โดย session หลัก 2026-10-28)
**owner ตัดสิน 2026-10-27 (รอบ 6)**: admin UI ของ affiliate แบบเขียนได้**อยู่ใน v1** → AF-12a/12b/12c (spec 05 กฎ 37) · **รอบ 11 (2026-10-27)**: ADR-017 accepted A, spec 05 Q16 (ก) คงเดิม,
Q17 → AF-14, Q18 = 3 ช่อง, spec 03 Q6 → CORE-10b · รอบ 5: ADR-016 accepted A, EV Q10 = (ก), Q-O3 ตามข้อเสนอ, AF Q15 ⏸, EV Q11 คงเดิม · **owner 2026-10-28**: ADR-018 accepted + spec 08 Q1–Q6
**owner ตอบคำถามรอบ 12 (2026-10-28)**: spec 04 Q13 = (ก) manual + alert + runbook + GB-10, Q14 = (ก) ใช้ `order-placed`, spec 05 Q19 = (ข) ให้ค่าคอม affiliate กับ order กลุ่ม → AF-16,
Q20 = (ข) เลขบัญชี 10–12 หลัก → รวมใน AF-15 · ไม่มีคำถามค้าง
**รอบ 13 (2026-11-03 — owner สั่งเปิด task จาก follow-up)**: merge แล้วหลังรอบ 12: #186 ADM-1, #187 AF-14, #188 spec รอบ 12, #189 PAY-3b1, #190 FS-16, #191–#193 เอกสาร OPS-4, #194 OPS-18, #195 EV-14, #197 AF-16, #198 (spec OPS-20a/20b + REPORT OPS-18);
เปิดอยู่ (◐): #196 GB-9, #199 CORE-25, #200 CORE-9b, #201 EV-N2, #202 CORE-10c, #203 PAY-3b2, #204 OPS-20a, #205 ADM-2a;
task ใหม่/ขยาย: CORE-26 (**ยอดรวม dropdown ตะกร้าไม่ตรงส่วนลด — ควรทำก่อน**), CORE-9c, EV-N3, FS-19, AF-17, OPS-17a; ขยาย GB-10 (แยก GB-10b ได้ถ้าเกิน ~400 LOC), OPS-17, FS-18, ADM-5, ADM-8a ·
**owner ตอบคำถามรอบ 13 (2026-11-03) ตามข้อเสนอทั้งหมด**: spec 01 Q-C1 (1) = (ก) `item_total` ป้าย "ยอดรวมสินค้า (รวม VAT)", (2) = (ก) คงเปิดเองแต่ปิดเองใน 5 วินาที → CORE-26;
Q-C2 = (ก) helper กลาง `{ ok } | { error }` → CORE-4i · ไม่มีคำถามค้าง
**รอบ 14 (2026-11-03 — owner สั่ง)**: กันกดเพิ่มตะกร้าซ้ำบน PDP (qa/review #211) → CORE-27 (spec 01 กฎข้อ 83, AC-119; ← FS-19 #211) ·
spec 01 (owner อนุมัติ, qa #222 D-1): JWT หายบนหน้า `/cart` แล้ว server action เห็นตะกร้าว่างแทน `SIGN_IN_AGAIN_MESSAGE` → CORE-14g (กฎข้อ 84, AC-120; ← CORE-4i-a #222) ·
spec 04 (builder GB-7 พบ route สาธารณะที่ spec ระบุแต่ไม่มี task): GB-11 (backend, กฎข้อ 28, AC-45..46) + แยก GB-7 → GB-7a1 (← GB-11) → GB-7a2 ∥ GB-7c / GB-7b (◐ #223) ·
**owner ตอบ spec 04 Q15–Q19 (2026-11-03)**: Q15 แสดงทุกแคมเปญบนหน้าแรก (→ GB-7c), Q16 join ด้วย cart ใหม่เฉพาะสินค้าที่เลือก (กฎข้อ 14c แทนที่),
Q17 = (ก) (กฎข้อ 29f ปรับถ้อยคำตาม Q16), Q18 = (ก), Q19 (review #224) เลือกที่อยู่ + วิธีส่งบนหน้ากลุ่มก่อน join (→ GB-7a2) · ไม่มีคำถามค้าง
**รอบ 15 (2026-11-03 — owner ตัดสิน: group buy 1 แคมเปญ = 1 สินค้า)**: หน้ากลุ่ม = ตะกร้าเฉพาะสินค้านั้น เลือกหลาย variant + จำนวน → spec 04 กฎข้อ 30–31, AC-49..50,
GB-6e (admin picker สินค้าเดียว + backend validation) ∥ GB-11 (`product_id`) ∥ GB-7a2a (error map) → GB-7a1 → GB-7a2 (หลาย variant) ∥ GB-7c (การ์ดสินค้าเดียว) ·
**owner ตอบ spec 04 Q20 (2026-11-03) = ตามค่าตั้งต้นทั้งหมด**: ไม่จำรายการข้ามหน้า, หลัง join แก้ไม่ได้ (leave แล้ว join ใหม่), `max_units_per_person` รวมทุก variant, คงเป้า orders/units/people (กฎข้อ 31d) · ไม่มีคำถามค้าง
**รอบ 16 (2026-11-04 — owner อนุมัติเปิด task จาก follow-up ของ review/qa 2026-11-04)**: spec 01 CORE-28 (`promotion-error` เมื่อช่องโค้ดปิด) · CORE-29 (กู้ตะกร้าหลัง login ใหม่ ← **ADR-019 proposed**) ·
CORE-30 (กลับหน้าเดิมหลัง login) · CORE-31 (ปุ่มคัดลอกกลาง) · CORE-32 (ซ่อน Digital delivery ของสินค้าที่ต้องจัดส่ง) · spec 04 GB-12 (UI group buy) · GB-13 (idempotency สร้างแคมเปญ ← Q21) · GB-N4 (test hygiene) ·
spec 07 OPS-17b (redact JWT ใน log ของ load test) · **คำถามค้างสำหรับ owner**: spec 01 Q-C3 (= อนุมัติ ADR-019), Q-C4 (บังคับ backend เรื่อง shipping profile ไหม),
spec 04 Q21 (ขัด Q10 เดิม — ทำ `POST /admin/group-buy/campaigns` ให้ idempotent ไหม)
**รอบ 16b (2026-11-04 — owner ตัดสิน)**: spec 01 Q-C3 = B (**ADR-019 accepted**; CORE-29 ← CORE-30 เท่านั้น) · Q-C4 = (ข) → **GB-14** (spec 04 กฎข้อ 35, AC-54: ตรวจ shipping profile ตอน join
+ code `GB_SHIPPING_PROFILE_NOT_COVERED`; ∥ CORE-32) · spec 04 Q21 = (ก) (GB-13 ← GB-N4) · CORE-28b (comment e2e core-14g หลัง CORE-28 #241; กฎข้อ 90, AC-126) · nit review #240 (spec 07 AC-34 `run.sh:132`,
spec 01 กฎข้อ 86e/87) · merge แล้วตั้งแต่รอบ 16: #220 OPS-17a, #221 CORE-27, #223 GB-7b, #230 GB-11, #231 GB-6e, #234 CORE-14g, #235 OPS-17, #236 GB-7a1, #237 AF-N3, #238 GB-7a2, #239 GB-7c, #240 spec รอบ 16 ·
**รอบ 17 กำลังทำ (◐)**: CORE-28 #241, OPS-17b #242, CORE-32 #243, GB-12 #244, GB-N4 #246, GB-14 #247 ·
**owner ตัดสินรอบ 17 (2026-11-04)**: spec 04 Q22 = (ก) ไม่ปฏิเสธ join ที่ไม่มีวิธีส่งเลย (กฎข้อ 35c) · หน้า orders เมื่อโหลด group orders ล้มไม่แสดง `no-orders-container` (กฎข้อ 32e1, AC-51 — ใน GB-12 #244) ·
task ใหม่จาก review/qa รอบ 17: spec 01 CORE-33 (← #243) · CORE-34 (← #241) · spec 04 GB-N5 (← #247, #246) · spec 07 OPS-17c (← #242; ก่อน OPS-20b) · ไม่มีคำถามค้าง
**รอบ 18 (2026-11-04)**: merge แล้วผ่าน merge train — train #248: CORE-28 #241, OPS-17b #242, CORE-32 #243 · train #250: GB-12 #244, GB-N4 #246, GB-14 #247 ·
train #256: CORE-28b #251, CORE-34 #252, OPS-17c #253, CORE-31 #254, CORE-33 #255 · train #260: GB-N5 #257, CORE-30 #258 · เปิดอยู่ (◐): GB-13 #259 (train #261), CORE-29 (กำลังทำ) ·
task ใหม่จาก review/qa รอบ 17–18: spec 01 **CORE-35** (delivery "เสร็จ" ใช้ option ที่เลือกในรายการที่กรองแล้ว — **ควรก่อน v0.5.0**) ∥ CORE-36 (ปุ่มลบโค้ด) ∥ CORE-37 (ปุ่มคัดลอก/การ์ด voucher)
∥ CORE-38 (layout 375px: สรุปที่อยู่ + label ลอย) · CORE-39 (← CORE-29: nit `return_to`) · spec 04 GB-N6 (← GB-13 #259: toast ใน e2e admin + test error หลัง lock) ·
แก้ถ้อยคำ spec 04 กฎข้อ 36b/AC-55 (core-flows 2.22.1 ลบเฉพาะ method ที่ profile ชน + refresh ทิ้ง method ของ profile ที่ไม่มี item ใช้) และ AC-52 (e2e admin `page.route` แทน component test) · ไม่มีคำถามค้าง
**รอบ 19 (2026-11-04 — owner สั่ง "เปิดเลย")**: merge แล้วผ่าน merge train — train #261: GB-13 #259 · train #268: CORE-29 #263, CORE-36 #264, CORE-37 #265 ·
train #270: CORE-35 #266, CORE-38 #267, GB-N6 #269 · train #272: CORE-39 #271 — GB-N6 ข้อ (a) ปิดโดย #259 (commit `016f204`); CORE-38 ข้อ (b) ปิดโดยไม่แก้โค้ด (ภาพ qa-04 ของ #258 เป็นภาพกลาง transition — spec 01 กฎข้อ 96b) ·
task ใหม่: spec 01 **CORE-40** (bug: ใส่โค้ดระหว่างลบโค้ดทำให้โค้ดที่ลบกลับมา — **ควรทำก่อน**) ∥ CORE-41 (`?step=payment`/`review` ไม่มีที่อยู่ → `step=address`) ∥ CORE-42 (ตาราง cart 375 + ช่องว่างแถวรหัส voucher)
∥ CORE-43 (test hygiene e2e: รอเงื่อนไขจริงแทน timeout 5s, `LONG_CITY`) · spec 04 GB-N7 (comment ของ assertion ใน test GB-N6) · spec 05 AF-18 (Profile ล้นที่ 375) ·
แก้ตารางที่แตก (escape pipe ในเซลล์: spec 01 ตาราง CORE-6 และแถว CORE-4i, spec 07 `workerMode`) · ไม่มีคำถามค้าง
**รอบ 20 (2026-11-04 — owner สั่ง "ตกลง")**: merge แล้ว — GB-N7 #274 (merge ตรง) · train #279: CORE-41 #276, AF-18 #277 · train #282: CORE-40 #275 (train #280 ปิดเพราะ e2e CORE-42 พึ่ง stock seed) ·
train #283: CORE-42 #278, CORE-43 #281 · **owner เลือกทาง (ก)**: key ของฟอร์มสร้างแคมเปญใช้ `crypto.getRandomValues` → spec 04 **GB-15** (กฎข้อ 33d, AC-58 — admin ผ่าน http เปิดฟอร์มไม่ได้; ควรมีก่อน v0.5.0) ·
task ใหม่: spec 01 CORE-44 (`/cart` 1024 + จำนวนจริงในตัวเลือก) ∥ CORE-45 (step ที่ใช้ไม่ได้ → ขั้นแรกที่ยังไม่เสร็จ; ถอน "ยอมรับ" `step=delivery` ของรอบ 19) ∥ CORE-46 (e2e hygiene) ·
spec 05 AF-19 (header portal ชื่อละตินยาว) · แก้แถว PAY-3b2 ที่แตกบรรทัดใน spec 06 (+ สถานะ ☑ #203) · ไม่มีคำถามค้าง
**รอบ 21 (2026-11-04 — owner อนุมัติเปิด task)**: merge แล้ว — train #290: GB-15 #285, AF-19 #286, CORE-44 #287, CORE-46 #289 · train #291: CORE-45 #288 ·
task ใหม่: spec 01 CORE-47 (`/cart` 375 ชื่อยาว + ยอด 7 หลัก) ∥ CORE-48 (แก้จำนวนเกิน stock → ข้อความ "สินค้ามีไม่พอ") ∥ CORE-49 (e2e hygiene: grep test ที่เดียว, regex config, `waitForTimeout` ของ affiliate-admin-programs, `waitForServerAction` ใน core-25/26/fs19) ·
spec 05 AF-20 (ป้าย "รหัสแนะนำ"/รหัสไม่ถูกตัดบรรทัด) · spec 01 แก้ถ้อยคำกฎข้อ 103 (103e + AC-141 ครอบแล้วโดย #288) · spec 07 Deliverables ข้อ 11 (prod ต้อง HTTPS — cookie `Secure`, qa #285 O-1) · ไม่มีคำถามค้าง
**รอบ 23 (2026-11-05 — owner อนุมัติให้ทำรอบถัดไป)**: merge แล้ว — train #299: ADM-3 #294, ADM-4 #296, ADM-6 #293, AF-20 #295, CORE-47 #298 · กำลังทำ: ADM-5, ADM-7, ADM-8a, CORE-48, CORE-4i-b ·
task ใหม่: spec 08 ADM-10 (offset ใน URL ผ่าน hook กลาง) ∥ ADM-11 (`initialData` จาก loader + breadcrumb E-vouchers) ∥ ADM-12 (ช่อง number `badInput`) · ADM-13 (หัวตารางแคมเปญใน `DataTable`, ← ADM-7 + ADM-10) ·
spec 01 CORE-50 (nav 320) ∥ CORE-51 (e2e hygiene: `DESKTOP_BASELINE`, `createActiveAffiliate` options, `longCode`, `evidenceTarget`) · ADR-018 หมายเหตุ 2026-11-05 (แถว #2 ตามที่ทำจริง) ·
ร่าง issue upstream `DataTable` ไม่ reset offset (spec 08 รอบ 23 — owner ส่ง) · ~~คำถามค้าง spec 08 Q7~~ owner ตอบ **(ก)** 2026-11-05: ปุ่มใน `action` ของ `DataTable` หาด้วย
`getByTestId("<wrapper>").getByRole("button", { name })` (ข้อยกเว้นที่สองของ testid — spec 08 กฎ 7c/18, ADR-018 หมายเหตุ 2026-11-05 (2), CLAUDE.md) → ADM-13 ปลดล็อก (← ADM-7 + ADM-10) ·
task ใหม่ ADM-14 (ปุ่มสร้าง Partners/Programs/Payouts เข้า `action`, ← ADM-5 + ADM-8b; AC-18) · ไม่มีคำถามค้าง

## M0 Scaffold
| PR | Task | สถานะ |
|----|------|--------|
| 1 | เอกสาร, agents, CI, PR template (ไม่มีโค้ดแอป) | 🚀 |

## M1 ร้านค้าหลัก (ชำระเงิน manual, ข้อมูลทดสอบ)
| Task | งาน | สถานะ |
|------|-----|--------|
| CORE-1 | Monorepo + แอป Medusa + starter + compose + CI | 🚀 #3 |
| CORE-2 | Seed: ประเทศไทย/THB/VAT/การจัดส่ง/สินค้า/admin | 🚀 #6 |
| CORE-3 | Resend notifications + templates | 🚀 #8 |
| CORE-4a | THB format + theme tokens + Noto Sans Thai + Vitest (ADR-008) | 🚀 #19 |
| CORE-5b ∥ CORE-8 ∥ CORE-9 | เครื่องมือ evidence e2e ∥ ฟอนต์ ui-preset → Noto Sans Thai ∥ ราคา THB หน้า store | 🚀 #40 ∥ 🚀 #41 ∥ 🚀 #45 |
| CORE-4b (4b1) | ESLint กันข้อความละติน, ลบ language-select, layout shell/home (ADR-014) | 🚀 #57 |
| CORE-4b2 | ข้อความไทย store/PLP, search, categories, collections, PDP, `/buy` + hreflang `th-<CC>` (owner 2026-10-26) | 🚀 #70 |
| CORE-4c1 ∥ 4d | ข้อความไทย: account/login/register/verify-account ∥ checkout (รวมข้อความของ PAY-2 + ประโยคยอมรับเงื่อนไขขั้น review) | 🚀 #92 ∥ 🚀 #109 |
| CORE-4c2 | ข้อความไทย: cart, order detail/confirmed, policy 5 หน้า, common/skeletons + follow-up รอบ 7 | 🚀 #102 + #103 |
| CORE-4e | Stripe Elements `locale: "th"`, `friendlyErrorMessage` ใน action ของ checkout, "พร้อมเพย์" แบบเดียว, placeholder "เลือกประเทศ", test id/aria-label popup ที่อยู่ (AC-90, 91) | 🚀 #131 |
| CORE-4f ∥ CORE-14f | (รอบ 10) error login/register เป็นไทย + คงอีเมลเมื่อล้ม (AC-98) ∥ ข้อความการ์ด `add-variant-pending` + `countryCode` ปลอมไม่ 5xx (AC-101) | 🚀 #144 ∥ 🚀 #150 |
| CORE-4h | (รอบ 11, review/qa #144) `reason` ของ login, ฟอร์มสมัครคงค่า, กันกดซ้ำ login/register, error ไทยหน้า verify-account (AC-105) | 🚀 #162 |
| CORE-4g | (รอบ 10, review/qa #131) `medusaError` คง status, `promotion-error` เมื่อโค้ดใช้ไม่ได้, `compareAddresses`, ความสูง `CountrySelect` (AC-99) | 🚀 #170 |
| CORE-4i | (รอบ 12) server action ของ `lib/data/cart.ts` คืนผลแบบมีโครงสร้าง + helper กลาง + `SIGN_IN_AGAIN_MESSAGE` เดียว (AC-110) | 🚀 #222 (CORE-4i-a) + #305 (CORE-4i-b, train #307) |
| CORE-4j | (รอบ 12, #170) trim โค้ดส่วนลด, ฟอร์มที่อยู่ไม่หายเมื่อใส่โค้ด, ความสูง billing select (AC-111) | 🚀 #314 |
| CORE-22 | (qa #92, defect starter) title หน้า account, เบอร์ว่างไม่แสดง `null`, panel แก้ไขที่ปิดไม่รับ click (AC-82..84) | 🚀 #99 |
| CORE-23 | (qa #99, defect starter รอบ 8) ลบเบอร์โทรได้, editor อีเมลออก, order ไม่พบตอบ 404, error token หมดเป็นไทย, จัดแนว "ยังไม่ได้ระบุ" (AC-85..89) | 🚀 #105 |
| CORE-23b | (รอบ 9, qa/review #105) progress ตอนเปลี่ยนหน้า account, ฟอร์มไม่ล้างค่าเมื่อบันทึกล้ม, e2e AC-88 (AC-97) | 🚀 #154 |
| CORE-23c | (รอบ 12, #154/#150/#164) ฟอร์มที่อยู่ใน account คงค่าเมื่อล้ม, ที่อยู่ใบเสร็จไม่ล่มทั้งหน้า, พิมพ์หลังกดแก้ไข, ลิงก์ `/contact` (AC-112) | 🚀 #214 |
| CORE-5 | Playwright + convention การเก็บ evidence | 🚀 #7 |
| CORE-5c | (รอบ 10, e2e tooling) evidence เขียนเฉพาะโฟลเดอร์ของ `evidenceTarget`, `step()` อยู่ในงบ (AC-103) | 🚀 #169 |
| CORE-5d | (รอบ 12, #169/#173; นิยามใหม่ปิดรอบ 26) โฟลเดอร์มี PNG ครบ 5 แล้ว `saveEvidencePng` ไม่เขียนและ `console.warn` แทน throw (ไม่แก้ชื่อใน spec e2e) — รัน e2e ทั้งชุดด้วย `E2E_SAVE_EVIDENCE=1` ไม่ล้มและไม่เขียนทับรูปของ qa ในโฟลเดอร์ที่ครบงบ (กฎข้อ 77, AC-115) | 🚀 #330 |
| CORE-6 | store route เฉพาะ customer + e2e AC-1..4, AC-6 | 🚀 #36 |
| CORE-12 | ownership middleware: cart/payment-collection/order ต้องเป็นของ customer ที่ล็อกอิน (ADR-013) | 🚀 #51 |
| CORE-13 | `POST /store/returns` ต้องเป็นเจ้าของ order + ปิด order transfer ทั้งชุด | 🚀 #56 |
| CORE-16 | ปิด `return_shipping.price`/`receive_now`/`location_id` บน `POST /store/returns` + seed "Standard return" | 🚀 #63 |
| CORE-17 | **ความปลอดภัย** return option ต้อง `is_return`/`enabled_in_store` (`eq` เท่านั้น) + service zone ของ order | 🚀 #71 |
| CORE-18 | เนื้อหาร้านไทย placeholder แทนโฆษณา starter + ลบ `product-onboarding-cta` + "Medusa Store" → `STORE_NAME` | 🚀 #80 |
| CORE-7 | Translation module + store locales | 🚀 #26 |
| OPS-1 | Dockerfiles, worker mode, health | 🚀 #9 (+ hotfix #18) |
| CORE-55 | (รอบ 27, **บล็อก release v0.1.0**) return จากหน้าเว็บรับของใน Admin ได้: server กำหนด `location_id` จาก return option, ยังห้าม client ส่ง, ปฏิเสธเมื่อหา location/level ไม่ได้ + e2e ผ่านปุ่มจริง (กฎข้อ 113, AC-150..154; ADR-022 accepted) | 🚀 #336 |
**Release v0.1.0** — ร้านค้าที่เข้าชมได้, ชำระเงิน manual (เงื่อนไข release แรกที่เปิดให้ลูกค้าจริง: CORE-12 🚀, CORE-12b 🚀, CORE-17 🚀, CORE-18 🚀; **รอบ 26 เพิ่ม: OPS-21 🚀 #325, EV-15 🚀 #326; รอบ 27 เพิ่ม: CORE-55 🚀 #336** — **ครบทุกข้อแล้ว (ปิดรอบ 27)**; รายละเอียดด้านล่าง/M3/M7)

ไม่บล็อก release v0.1.0:
| Task | งาน | สถานะ |
|------|-----|--------|
| CORE-10 | seed follow-up (ชื่อไทย, idempotency, หัวข้อ dev ใน README; ค่าส่งคง placeholder) | 🚀 #76 |
| CORE-10b | (รอบ 11, owner Q6 spec 03) seed collection ตัวอย่างให้หน้าแรกของ dev มี rail สินค้า (spec 01 กฎข้อ 70, AC-106) | 🚀 #159 |
| CORE-10c | (รอบ 12, review #159) AC-72 ที่ CORE-10 ยังไม่ได้ทำจริง: category ไทย + handle คงที่, ซ่อม `featured` ที่ว่าง (AC-109) | 🚀 #202 |
| CORE-9b | (รอบ 12, builder FS-17) search ingestion ไม่ throw กับ `product-option.deleted` (AC-108) | 🚀 #200 |
| CORE-9c | (รอบ 13, review #200) test `search-option-deleted` poll + timeout แทน `sleep`, logger จาก container + positive control (AC-118) | 🚀 #218 |
| CORE-11 | อีเมล shipped เฉพาะ item ใน fulfillment / `no_notification` | 🚀 #64 |
| CORE-12b | **ความปลอดภัย** ownership ของ `cart_id` ใน query products/variants | 🚀 #78 |
| CORE-14a | storefront `/buy` บังคับล็อกอิน, ปิด UCP/`cart/resume`, cookie cart ค้าง, ลบหน้า order transfer (AC-41..43, 56) | 🚀 #81 |
| CORE-14b ∥ CORE-14c | no-JS login + error `add_variant` (AC-44, 45) ∥ login ไม่ล้มเมื่อ `transferCart()` ได้ 404 (AC-76) + e2e redirect แรกของ `/buy` (303), `/ucp` (307/308) | 🚀 #113 ∥ 🚀 #117 |
| CORE-14d ∥ CORE-24 | `/cart` ไม่ค้าง skeleton หลัง login no-JS, `add_error` + `unstable_rethrow`, `add_variant` ตอนล็อกอินแล้ว = การ์ดยืนยัน (กฎ 58, #132) (AC-92, 93 — รอบ 10: AC-93 (c) ทดสอบ no-JS ครั้งเดียวพอ) ∥ ตัวเลือกจำนวนบน PDP (AC-94) | 🚀 #128 ∥ 🚀 #134 |
| CORE-14e | ⏸ หลัง v1.0 (owner Q-F7 2026-10-27): nonce กันฟอร์ม no-JS ส่งซ้ำ (qty สองเท่า — owner ตัดสิน; cart ค้าง 2 ใบ จาก qa #128 O-2 — planner รวมเข้า) — ไม่มี AC | ⏸ |
| CORE-15 | หน้า `/store` หยุดยิงซ้ำเมื่อ search error + ป้ายราคา ฿ (AC-69) | 🚀 #177 |
| CORE-15b | (รอบ 12, review #177) error ของ search drawer ที่ header ไม่เป็น `pageerror` + pin `instantsearch.js` (AC-114) | 🚀 #213 |
| CORE-19a ∥ CORE-19b | ตัวนับ cart + search drawer 375px ∥ ปุ่ม "Continue to review" ไม่ค้าง | 🚀 #118 ∥ 🚀 #151 |
| CORE-19c | (รอบ 10, qa #118) `DeleteButton` ส่งต่อ `data-testid` + error เมื่อลบล้ม (AC-100 — ถ้อยคำแก้รอบ 11: mock request ของ server action) | 🚀 #142 |
| CORE-19d | (รอบ 11, review/qa #142) `deleteLineItem` คืนผลแบบมีโครงสร้าง แยก 401 ใน prod (AC-104) | 🚀 #160 |
| CORE-19e | (รอบ 11, review #151) ปุ่ม Continue ที่ CORE-19b ล็อกรอ session ไม่ค้างเมื่อ RSC refresh ไม่มา: `router.refresh()` 5s, ปลดล็อก + error ไทย 10s (AC-107) | 🚀 #166 |
| CORE-19f | (รอบ 12, qa #166/#151) revalidate cart หลังสร้าง session, Continue หลัง timeout ไม่ข้าม session, e2e สลับวิธีชำระ (AC-113) | 🚀 #310 |
| CORE-25 | (รอบ 12, **defect qa #178 — ลูกค้าอาจได้ไซซ์ผิด**) option บน PDP ไม่ถูกรีเซ็ตจาก `v_id` + ปิด flaky `core-19a:183` + แถบมือถือ (AC-116) | 🚀 #199 |
| CORE-26 | (รอบ 13, **qa #199 — ยอดรวมใน dropdown ตะกร้าเป็นยอดก่อนส่วนลด ลูกค้าสับสนราคา**) ยอดรวมจาก field ของ Medusa ที่ตรงส่วนลด, แถว `cart-totals` รวมได้ยอดสุทธิ, dropdown ที่เปิดเองไม่ค้างทับ PDP, unit PDP เปลี่ยน `product.id`, comment "Shirts" (AC-117) | 🚀 #209 |
| CORE-27 | (รอบ 14, qa/review #211) ปุ่มเพิ่มลงตะกร้าทั้งสองจุดของ PDP กันคลิกซ้อนใน tick เดียวด้วย `useRef` in-flight + `mobile-cart-button` disable ครบแบบปุ่มหลัก (AC-119) | 🚀 #221 |
| CORE-14g | (รอบ 14b, qa #222 D-1) `clearStaleCartCookie` ไม่ล้าง `_medusa_cart_id` ใน request ของ server action (`next-action`) → แก้จำนวน/โค้ด/ลบสินค้าตอน JWT หายแสดง `SIGN_IN_AGAIN_MESSAGE` แถวสินค้ายังอยู่; GET ถัดไปยังล้างตาม AC-43 (AC-120) | 🚀 #234 |
| CORE-28 | (รอบ 16, qa #222 O-2) `promotion-error` render นอก `isOpen` — error ของการใส่/ลบโค้ดเห็นได้แม้ช่องปิด + แก้ comment ค้างใน e2e core-19c (AC-121) | 🚀 #241 |
| CORE-28b | (รอบ 16b, test-only) แก้ comment ค้างใน `e2e/core-14g-action-stale-jwt.spec.ts` ~125 ที่ไม่จริงหลัง CORE-28 (กฎข้อ 90, AC-126) | 🚀 #251 |
| CORE-29 | (รอบ 16, รอบ 14b) กู้ตะกร้าหลัง login ใหม่: จำ id ตะกร้าหลักใน `customer.metadata` แล้วกู้เมื่อไม่มี cookie cart (AC-122; ADR-019 accepted owner 2026-11-04) | 🚀 #263 |
| CORE-30 | (รอบ 16, qa #239/#238) ไม่ login กด join/สร้างทีม → login แล้วกลับ `/<cc>/g/<token>` หรือ `/<cc>` (allow-list ของ `return_to`) (AC-123) | 🚀 #258 |
| CORE-31 | (รอบ 16) ปุ่มคัดลอกกลางใช้ร่วม `ShareLinkButton` + `VoucherCopyButton` (AC-124) | 🚀 #254 |
| CORE-32 | (รอบ 16, qa #238) กรอง option วิธีส่งตาม shipping profile ที่ checkout และหน้ากลุ่ม — ไม่แสดง Digital delivery ให้สินค้าที่ต้องจัดส่ง (AC-125) | 🚀 #243 (ทาง (b)) |
| CORE-33 | (รอบ 17, qa #243 O-1/O-2) ข้อความไทยเมื่อกรองแล้วไม่มีวิธีส่ง + method ค้างที่ถูกกรองออก (Digital delivery บน cart เก่า) ถือว่ายังไม่เลือก + comment e2e core-32 (AC-127) | 🚀 #255 |
| CORE-34 | (รอบ 17, qa #241 O-3) `removePromotionCode` ล้าง error เดิมก่อนส่ง (AC-128) | 🚀 #252 |
| CORE-35 | (รอบ 18, review #255) `deliveryStepDone` ใช้ option ที่เลือกในรายการที่กรองแล้ว + `?step=payment`/`review` ตรงๆ พากลับ delivery — cart ค้าง Digital ไม่ไปจบ 400 อังกฤษตอน complete (กฎข้อ 93, AC-129) | 🚀 #266 |
| CORE-36 | (รอบ 18, qa #252 O-2) ปุ่ม `remove-discount-button` disabled/สถานะกำลังลบ + กันคลิกซ้อน + ข้อความล้มเฉพาะการลบ (กฎข้อ 94, AC-130) | 🚀 #264 |
| CORE-37 | (รอบ 18, qa/review #254) ข้อความคัดลอกล้มแยกค่าให้เลือกง่าย, Web Share ล้มแล้วลองคัดลอก, แถวรหัสของการ์ด voucher ไม่เยื้อง (กฎข้อ 95, AC-131) | 🚀 #265 |
| CORE-38 | (รอบ 18, qa #255 O-2 / #258 O-3) สรุปที่อยู่ checkout เรียงแนวตั้งที่ < 640px + label ลอยของ `Input` ไม่ทับค่า (กฎข้อ 96, AC-132) | 🚀 #267 (ข้อ (b) ปิดโดยไม่แก้โค้ด — กฎข้อ 96b) |
| CORE-39 | (รอบ 18, nit review #258) token ของ `return_to` `{1,64}`, comment ลำดับ `return_to`/`add_variant`, unit เคสที่ qa ลองมือ (กฎข้อ 97, AC-133) | 🚀 #271 |
| CORE-40 | (รอบ 19, **bug** qa #264 O-1) ช่องโค้ดส่วนลดมี action ค้างได้ทีละหนึ่ง (ปุ่มใส่/ลบ disabled + ref เดียว) + รายการโค้ดตอนใส่ไม่พาโค้ดที่เพิ่งลบกลับมา (กฎข้อ 98, AC-134) | 🚀 #275 (train #282) |
| CORE-41 | (รอบ 19, review/qa #266) `?step=payment`/`review` ตรงๆ → ขั้นแรกที่ยังไม่เสร็จ (`step=address` เมื่อไม่มีที่อยู่) ผ่าน `checkoutStep(cart, options)` (กฎข้อ 99, AC-135) | 🚀 #276 (train #279) |
| CORE-42 | (รอบ 19, qa #264 O-4 / #265 O-1) ตารางสินค้า `/cart` ไม่ล้นที่ 375 + แถวรหัส voucher ไม่มีช่องว่างเมื่อสถานะว่าง (คง `aria-live`) (กฎข้อ 100, AC-136) | 🚀 #278 (train #283) |
| CORE-43 | (รอบ 19, test hygiene) helper ใส่ตะกร้าจาก PDP ที่รอผลจริง, แก้ assertion ที่ล้มจริงของ e2e ไม่นิ่ง (ห้ามเพิ่ม timeout ระดับ config), `LONG_CITY` + `billing-city-input` (กฎข้อ 101, AC-137) | 🚀 #281 (train #283) |
| CORE-44 | (รอบ 20, qa #278 D-2/O-1) `/cart` ที่ ≥ 1024 คอลัมน์สรุปไม่ล้นเมื่อมีส่วนลด + `product-select-button` แสดงจำนวนจริงของ line (> 10) (กฎข้อ 102, AC-138) | 🚀 #287 (train #290) |
| CORE-45 | (รอบ 20, qa #276 Obs 1–2) checkout ไม่มี step/step ไม่รู้จัก/`delivery` ก่อนมีที่อยู่/`delivery` ของ digital-only → ขั้นแรกที่ยังไม่เสร็จผ่าน `checkoutRedirectStep` (กฎข้อ 103, AC-139; + D-1 ของ qa → กฎข้อ 103e, AC-141) | 🚀 #288 (train #291) |
| CORE-46 | (รอบ 20, test hygiene — nit review #281/#278) `checkoutToPayment` ใช้ `addToCartFromPdp`, comment timeout ตาม docs, core-19a/core-24 ใช้ `isAddToCartBody`, e2e admin ดึงสินค้า seed ด้วย handle แทน `limit=1` (กฎข้อ 104, AC-140) | 🚀 #289 (train #290) |
| CORE-47 | (รอบ 21, qa #287 O-1) `/cart` ที่ < 1024 แต่ละ line เป็นแถวแบบการ์ด อ่านได้เมื่อชื่อสินค้ายาว ~90 ตัว + ยอด 7 หลักพร้อมส่วนลด; ≥ 1024 ตารางเดิม (owner เลือกทาง (C) 2026-11-04; กฎข้อ 105, AC-142) | 🚀 #298 (train #299) |
| CORE-48 | (รอบ 21, qa #287 O-2) แก้จำนวนเกิน stock บน `/cart` → ข้อความไทยว่าสินค้าไม่พอ (400 `insufficient_inventory` ของ Medusa) (กฎข้อ 106, AC-143) | 🚀 #300 (train #307) |
| CORE-49 | (รอบ 21, test hygiene — nit review #289 + qa #286/#288) grep test ที่เดียว, regex config เฉพาะ key timeout, `toHaveLength(1)` ติด `handle=`, ตัด `waitForTimeout` ของ affiliate-admin-programs, core-25/26/fs19 ใช้ `waitForServerAction` (กฎข้อ 107, AC-144) | 🚀 #312 |
| CORE-50 | (รอบ 23, qa #298 O-1 + qa #295 O-2) nav ที่ < 1024 ตั้งแต่ 320: ชื่อร้าน/ค้นหา/"ตะกร้า (n)" ไม่ชิดกัน, "ตะกร้า (n)" บรรทัดเดียว (กฎข้อ 108, AC-145) | 🚀 #309 |
| CORE-51 | (รอบ 23, test hygiene — nit review #295/#298) `DESKTOP_BASELINE` ใน `e2e/support/`, `createActiveAffiliate` options object, `longCode()` ความกว้างคงที่, `evidenceTarget` AF-20 (กฎข้อ 109, AC-146; ชน ADM-8a/8b/CORE-49 — ตัวที่ merge ทีหลัง rebase) | 🚀 #328 |
| CORE-52 | (รอบ 26, qa #320 + review #314) checkout: ตะกร้าว่างจากอีกแท็บ → `/cart`, ที่อยู่ช่องว่างไม่ผ่าน, ไม่แสดง section จัดส่งบน order voucher, select ประเทศคงค่าหลัง error (กฎข้อ 110, AC-147; ไม่บล็อก release) | 🚀 #353 |
| CORE-53 | (รอบ 26, test hygiene — nit review #312/#314) `setsTimeout`, parser `core-4j`, cleanup `core-4g`/`core-4j` ไม่กลบ error (กฎข้อ 111, AC-148; ไม่บล็อก release) | 🚀 #358 |
| CORE-54 | (ปิดรอบ 26, test hygiene — nit review #328) `core-46-e2e-hygiene`: หา `longCode` ไม่เจอต้องล้ม ไม่ผ่านเงียบ, ตัวตรวจอาร์กิวเมนต์ไม่รับเกิน 3 ตัว (กฎข้อ 112, AC-149; ไม่บล็อก release; ชน CORE-53 ไฟล์เดียวกัน — ตัวที่ merge ทีหลัง rebase) | 🚀 #355 |
| CORE-56 | (ปิดรอบ 27, qa #336 D-1) lock ต่อ order บน `POST /store/returns` ด้วย middleware ตัวสุดท้ายของ chain (Q-C6 = ก รอบ 28) — สองแท็บขอคืนพร้อมกันได้ return `requested` ซ้ำ (กฎข้อ 114, AC-155; ไม่บล็อก release) | 🚀 #351 (owner สั่งทำ 2026-11-13) |
| CORE-57 | (รอบ 28, Q-C7 = ก) `cart-totals` ใช้ฐานรวม VAT ทั้งชุด — ค่าจัดส่ง ฿10 ตรงกับขั้นเลือกวิธีจัดส่ง, แถวภาษีเป็นข้อมูลไม่บวกซ้ำ (กฎข้อ 115, AC-156; storefront ~80 LOC; ไม่บล็อก release) | 🚀 #352 (owner สั่งทำ 2026-11-13) |
| CORE-58 | (รอบ 30, qa #353 O-1 + re-review #353) ช่องที่อยู่ที่มีแต่อักขระ zero-width (`U+200B` ฯลฯ) ไม่ผ่าน checkout + `normalize` ของข้อความ error เหลือที่เดียว (กฎข้อ 116, AC-157; storefront ~70 LOC; ∥ CORE-59; ไม่บล็อก release) | 🚀 #369 (owner สั่งทำ 2026-11-13) |
| CORE-59 | (รอบ 30, e2e hygiene — review #355/#358) cleanup `core-4g` ใช้ `expect.soft`, นับ `request.delete(` จาก AST, comment ข้อจำกัด `VALID_AFFILIATE_ARGS` (กฎข้อ 117, AC-158; ~30 LOC; ไม่บล็อก release) | 🚀 #367 (owner สั่งทำ 2026-11-13) |
| CORE-60 | (รอบ 31, Q-C8 = ก — qa #352) ป้ายแถวแรกของ `cart-totals` เป็น "ยอดรวมสินค้าก่อนส่วนลด (รวม VAT)" เฉพาะเมื่อมีส่วนลด + `data-testid="cart-subtotal-label"`; dropdown คงเดิม (กฎข้อ 118, AC-159; storefront ~30 LOC + e2e ใหม่; ∥ CORE-58 ∥ CORE-59 — คนละไฟล์; ไม่บล็อก release) | 🚀 #372 (owner สั่งทำ 2026-11-13; หลัง PR เอกสารรอบ 31 #370) |
| CORE-61 | (รอบ 32, e2e hygiene — qa #369 O-1, qa/review #375, review #381, CI flaky fs19) test A ของ `group-buy-join` รอ server action (`waitForServerAction`), `PAGINATION_TEXT` ที่ `e2e/support/admin.ts` ที่เดียว, AC-44 ลบข้อมูล `e2e-af12c-*` + ตรวจ response ของ `pat`, fs19 `:245` เฉพาะเมื่อ log ยืนยัน (กฎข้อ 119, AC-160; test-only ~100 LOC; ∥ CORE-62 ∥ GB-17; ไม่บล็อก release) | 🚀 #388 (fs19 ไม่แก้ — log ล้มที่ `:199`) |
| CORE-62 | (รอบ 32, owner ตัดสิน 2026-11-17 — qa #372) ป้ายแถวแรกของ `cart-totals` เป็น "ก่อนส่วนลด" เฉพาะเมื่อราคาสินค้าลดจริง (`original_item_total − item_total > 0.005`); ลดแค่ค่าส่งใช้ป้ายเดิม (กฎข้อ 120 + ภาคผนวกกฎข้อ 118a, AC-161; storefront ~20 LOC + unit + e2e; ∥ CORE-61 ∥ CORE-63 ∥ GB-17; ไม่บล็อก release) | 🚀 #384 |
| CORE-63 | (รอบ 32, Q-C10 = ก owner 2026-11-17 — #369) `trimInvisible` ทุกช่องที่อยู่ของ checkout (รวมช่องไม่บังคับ) และฟอร์ม `/account/addresses`; ช่องบังคับว่างหลังตัด → ข้อความไทยไม่เรียก API; ยอมรับ qa #369 O-2 (กฎข้อ 121, AC-162; storefront ~80 LOC + unit + e2e; ไม่ชน CORE-62/CORE-61; ไม่บล็อก release) | 🚀 #386 |
| CORE-64 | (รอบ 33, owner (1) = ก "ให้ลดตามที่ตั้งเป๊ะ" 2026-11-17 — qa #384 O-1) promotion fixed ตั้ง `is_tax_inclusive: true` เสมอ (สวิตช์ "Does promotion include taxes?" ของ dashboard 2.22.1 มีอยู่แล้ว ค่าเริ่มต้นปิด): integration fixed ฿100 → `discount_total` 100 (items + order, control `false`, % ไม่กระทบ), e2e `/th/cart`, คู่มือ `docs/guides/admin-promotions.md`, qa สร้างผ่าน dashboard จริง — ไม่แก้โค้ดใต้ `src/` (กฎข้อ 122, AC-163; integration ~120 + e2e ~80 LOC + คู่มือ; ∥ ADM-28; Q-C11 ไม่บล็อก; ไม่บล็อก release) | 🚀 #392 (เปิดสวิตช์แล้วลดตรง 100; qa ผ่าน) |
| CORE-65 | (รอบ 36 ส่วนที่ 2, owner ก 2026-11-18 — qa #372 ตรวจซ้ำบน `8425a53f`) หน้า order-completed (และ account order details — `Item` ตัวเดียวกัน) ไม่แสดงราคาต่อหน่วยเมื่อ `quantity === 1`; ≥ 2 คงต่อหน่วย + รวม (กฎข้อ 123, AC-164 ลด/ไม่ลด × qty 1/2 × 1280/375; ~10 LOC + e2e ~150 LOC; qa; ∥ ADM-32/ADM-33; ไม่บล็อก release) | 🚀 #406 (owner สั่งทำ 2026-11-18; qa ผ่าน defect ไม่พบ) |
| CORE-66 | (รอบ 37, owner ข 2026-11-18 — qa #406 O-1) preview ของ checkout (`cart/components/item` `type="preview"`) ไม่แสดงราคาต่อหน่วยเมื่อ qty 1; หน้า `/cart` คงเดิม; testid `product-quantity` ในแถว preview + nit review #406 ใน e2e ของ CORE-65 (กฎข้อ 124, AC-165; ~10 LOC + e2e ~150 LOC; qa; ∥ GB-18/ADM-34–36; ไม่บล็อก release) | 🚀 #412 (owner สั่งทำ 2026-11-18; qa ผ่าน defect ไม่พบ) |
| CORE-67 | (รอบ 37, owner สั่งทำ 2026-11-18 — qa #406 O-2) ราคาขีดฆ่าจาก `compare_at_unit_price` (price list แบบ sale) ใน `/cart`, preview, cart dropdown, order-completed/account ผ่าน pure helper ที่ `LineItemPrice`/`LineItemUnitPrice` ใช้ร่วม; sale + promotion มีขีดฆ่าตัวเดียว (กฎข้อ 125, AC-166; ~40 LOC + unit ~60 + e2e ~200 LOC; qa; **← CORE-66**; ∥ GB-18/ADM-34–36; ไม่บล็อก release) | 🚀 #415 (qa ผ่าน defect ไม่พบ; O-1 สรุปยอดไม่รวมส่วนต่าง sale — owner คงเดิม 2026-11-19) |
| CORE-20 | หน้าขอคืนสินค้าจาก order detail | 🚀 #112 |
| CORE-20b ∥ CORE-20c | backend บังคับช่วงคืน N วัน + กัน line ไม่ต้องจัดส่ง (AC-95) ∥ storefront: window จาก region ของ order, `shipped_quantity`, ไม่ `force-cache` (AC-96) | 🚀 #124 ∥ 🚀 #130 |
| CORE-20d | (รอบ 10) ค่าเริ่มต้น window ตรง backend ทุกหน้า, window ต่อ line, map error code + contract test, `GET /store/regions/:id` (AC-102) | 🚀 #168 |
| CORE-21 | return option: stock location ต้องอยู่ใน sales channel ของ order + test order ไม่มี `country_code` + error ไม่สะท้อน `option_id` | 🚀 #86 |

## M2 การชำระเงิน
| Task | งาน | สถานะ |
|------|-----|--------|
| PAY-1 | Stripe provider + webhooks | 🚀 #13 |
| PAY-2 | UI checkout บัตร + PromptPay + e2e | 🚀 #48 |
| PAY-3 | **แยกรอบ 10** (builder หยุด: Store API อ่าน draft order ไม่ได้) → PAY-3a + GB-8 + PAY-3b | — |
| PAY-3a | (backend test-only) ownership ของ session route บน collection ของ draft order + guard × webhook บน collection ของ order (AC-18) | 🚀 #157 |
| PAY-3b1 | หน้า `/account/orders/:id/pay` อ่านจาก GB-8 + บัตร + 409/non-2xx → ตรวจสถานะ GB-8 + poll มีเพดาน (กฎข้อ 9 d/d2 จาก #184) + e2e (AC-19) | 🚀 #189 |
| PAY-3b2 | พร้อมเพย์บนหน้า pay (AC-7) + แยก `open-qr.ts` ใช้ร่วม checkout, allow-list ใน static test AF-3c กฎ 31 (หน้า order ไม่มี cart) + กลับจาก redirect ของ Stripe (AC-20) | 🚀 #203 |
| PAY-4 | Refund e2e (refund บางส่วน → `partially_refunded` + credit line) | 🚀 #94 |
| PAY-5 | race QR หมดอายุ × จ่ายสำเร็จ — ยืนยันกรณี (b) + ADR-015 | 🚀 #65 |
| PAY-6a | ADR-015 A ฝั่ง backend: guard + 409 `PAYMENT_ALREADY_COMPLETED` | 🚀 #82 |
| PAY-6b | storefront poll + complete cart ทางสำรอง (6b1) ∥ alert + runbook + script `refund-orphan-payment.ts` (6b2) | 🚀 #98 ∥ 🚀 #97 |
| PAY-6c | เพดานการลองซ้ำ 10 ครั้ง + UI เงินถูกคืนแล้ว (spec 06 กฎข้อ 8, AC-17) — ควรก่อน release ที่เปิดพร้อมเพย์จริง | 🚀 #136 |
**Release v0.2.0** — ชำระเงินจริงใน test mode; checklist go-live สำหรับ live keys

## M3 E-voucher — **v0.3.0**
EV-1 🚀 #15 · EV-2 🚀 #25 · EV-3 🚀 #31 · EV-4 🚀 #67 · EV-5 🚀 #43 · EV-5b 🚀 #111 · EV-6 🚀 #39 · EV-8 🚀 #54 · EV-10 🚀 #85 · EV-11 🚀 #88 · EV-12 🚀 #123 ·
EV-7 **แตกรอบ 10** → EV-7a 🚀 #155 → EV-7b 🚀 #179 ∥ EV-7c 🚀 #174 · EV-9 🚀 #139 · EV-13 🚀 #167 · EV-5c 🚀 #171 · EV-N1 🚀 #149 ·
(รอบ 12) **EV-14 🚀 #195** (`terms_url`/`logo_url` รับเฉพาะ http(s); AC-40; รอบ 13: ฟอร์ม admin ตรวจฝั่ง client → ADM-5) ∥ **EV-N2 🚀 #201** (lock owner/TTL ของ allocation + nit EV-7a; AC-41) →
(รอบ 13) **EV-N3 🚀 #219** (← #201: ข้อความ resend ไม่มีจุดซ้อนที่ต้นเหตุ backend + test รูปแบบ `ownerId`; AC-44) ∥
**EV-7e 🚀 #217** (vouchers แบ่งหน้า, `support_contact`, บล็อก partner บน PDP; AC-43) · **EV-7d 🚀 #320** (cart-totals digital-only, redirect ผ่าน `safeCountryCode`; AC-42)
(รอบ 26) **EV-15 🚀 #326 — เงื่อนไข release v0.1.0** (Medusa 2.22.1 ไม่ลบ shipping method เมื่อเหลือ method เดียว: เก็บค่าส่งจากตะกร้า digital-only — hook `beforeRefreshingPaymentCollection`; กฎข้อ 31, AC-45; ADR-021 accepted)
(รอบ 27) **EV-16 🚀 #333** (code `allocated` ของ order ที่ยกเลิกกลับเป็น `available`, คง code `delivered`, idempotent, workflow + lock; กฎข้อ 32, AC-46; ไม่บล็อก release v0.1.0) →
**EV-17 🚀 #337** (stock ของ pool เกินเมื่อยกเลิก fulfillment ของ code ที่ส่งมอบแล้ว — Q14 = ก: สร้าง shipment `no_notification` หลังอีเมลสำเร็จ, order ที่มี voucher ส่งแล้วยกเลิกไม่ได้; กฎข้อ 33, AC-47; ไม่บล็อก release v0.1.0) ·
(ปิดรอบ 27) **EV-18 🚀 #339** (review #333: allocation ข้าม order ที่ยกเลิกแล้ว — ไม่ claim/flag/อีเมล backordered, log info; กฎข้อ 34, AC-48; ไม่บล็อก release v0.1.0)

## M4 Flash sale — **v0.4.0**
PROMO-1 🚀 #21 (+ #24) · FS-1 🚀 #14 (+ hotfix #22) · FS-3 🚀 #28 · FS-2 🚀 #37 · FS-4 🚀 #32 · FS-5 🚀 #38 · FS-7 🚀 #53 · PROMO-2 🚀 #50 ·
FS-10 🚀 #74 · FS-6 🚀 #115 · FS-8 🚀 #69 · FS-11 🚀 #83 · FS-13 🚀 #129 ·
FS-12 ✕ (รอบ 10: ปิด — QA #115 พิสูจน์ preview = cart ทั้ง 5 แบบ target rule) · FS-9 ✕ (owner ตัดสินไม่ทำ 2026-10-27) ·
FS-14 🚀 #148 (🚀 เต็ม — FS-17 🚀) → FS-17 🚀 #164 ∥ FS-15 🚀 #178 →
FS-16 🚀 #190 (ปุ่มรอข้อมูล flash, `product-price` ขีดฆ่า, ป้าย sold out บนการ์ด; AC-23) → (รอบ 13) **FS-19 🚀 #211** (← CORE-25 #199: `mobile-cart-button` รอ `flash.loading`, แถบมือถือไม่จางทับปุ่มหลัก; AC-26) ∥
**FS-18 🚀 #216** (รอบ 12: `revalidate` ให้ fetch ที่เหลือใน `lib/data`, e2e ลบข้อมูลครบ (รอบ 13: + `flash-sale-fs16.spec.ts`), `/store` ไม่ยิงข้อมูล flash ชุดเก่า; AC-25)
(FS-2 คืนโควตาเมื่อ cancel หรือ refund เต็มจำนวน ไม่ว่ามาจาก return — owner 2026-10-25)

## M5 Group buying — **v0.5.0**
GB-1 🚀 #17 · ADR-011 🚀 #33 · GB-2a 🚀 #42 → GB-2b 🚀 #49 → GB-2c 🚀 #58 ·
GB-3 🚀 #68 → (GB-3b 🚀 #95 ∥ GB-3c 🚀 #100 ∥ GB-4 🚀 #89) →
(รอบ 10) PAY-3a 🚀 #157 ∥ GB-8 🚀 #145 →
GB-5 🚀 #185 (+ ops alert/runbook เงินค้าง) ∥ PAY-3b1 🚀 #189 → PAY-3b2 🚀 #203 → GB-7 (รอบ 14 แยก: **GB-7b 🚀 #223** หน้า account จาก GB-8 + ออกจากกลุ่ม + ลิงก์ชำระเงิน; AC-2 e2e, AC-16b ∥
**GB-11 🚀 #230** route สาธารณะ `GET /store/group-buy/campaigns/active` + `GET /store/group-buy/groups/:token` ไม่คืน PII; AC-45..46 → **GB-7a1 🚀 #236** หน้ากลุ่ม `/<cc>/g/<token>` อ่านอย่างเดียว; AC-16a →
(**GB-7a2 🚀 #238** เลือกที่อยู่ + วิธีส่ง (Q19) + join ด้วย cart ใหม่ (ไม่แตะ cart ปัจจุบัน), sync `aff`, ข้อความ error ต่อ code; AC-28, AC-47 ∥
**GB-7c 🚀 #239** แคมเปญ flash + group buy บนหน้าแรก + สร้างทีม; rebase กับ #216 FS-18; AC-48)) ;
(รอบ 15 — 1 แคมเปญ = 1 สินค้า) **GB-6e 🚀 #231** (picker สินค้าเดียว + validation + แก้ seed-load/e2e/unit เดิมที่ใช้หลายสินค้า/variant scope (review #227); AC-49..50; ชน `product-picker.tsx` กับ ADM-7) ∥ **GB-7a2a 🚀 #229** (error map — `lib/util/group-join-error.ts`) →
GB-7a2 ใช้หลาย variant (← GB-7a1, GB-7a2a, GB-6e); GB-7c การ์ดแสดงสินค้าเดียว; Q20 ตัดสินแล้ว (owner 2026-11-03, กฎข้อ 31d) ;
(รอบ 12) **GB-9 🚀 #196** (alert เงินค้างอ่านสถานะใหม่ + runbook ตรวจ draft ก่อน refund; AC-43) → **GB-10 🚀 #208** (PR เดียว ไม่แยก GB-10b) (← #196 — รอบ 13 รวม follow-up ของ #196 (เกิน ~400 LOC → แยก GB-10b): subscriber fail-open, `loadMembership` ที่เดียว,
test `membership_joined`, ขอบหัวข้อ runbook; membership `paid` เมื่อ ops แปลง draft เอง + noop ใต้ lock ในเส้นทางปกติ; AC-44) — ควรก่อน release v0.5.0;
owner Q13 = (ก) manual, Q14 = (ก) `order-placed` (2026-10-28) ;
GB-6a 🚀 #75 → (GB-6b1 🚀 #87 ∥ GB-6b2 🚀 #96) → GB-6c1 🚀 #114 → GB-6c2 🚀 #121 → GB-6d 🚀 #143 → GB-N3 🚀 #161 ;
GB-N1 🚀 #106 · GB-N2 🚀 #126 (nit `trackSubscribers` คัดลอก `subscriberId` ถ้ายังไม่แก้ใน #126 → แก้ใน PR ถัดไปที่แตะ `group-buy-join.spec.ts`) · Q11 owner ยืนยัน (ก) ยอมรับ lock TTL 60s ใน v1 — ไม่มี task
(รอบ 16) **GB-12 🚀 #244** (countdown กลาง, ชื่อสินค้า/ราคาใน `group-selection`, fixed "ต่อชิ้น", กล่องยืนยันออกจากกลุ่ม 375px + empty state เดียว
+ รอบ 17: ไม่แสดง empty state เมื่อโหลด group orders ล้ม (กฎข้อ 32e1); AC-51 — ควรก่อน v0.5.0) ∥
**GB-N4 🚀 #246** (test hygiene; AC-53) → **GB-13 🚀 #259 (train #261)** (Q21 = ก owner 2026-11-04: `idempotency_key` ของการสร้างแคมเปญ; AC-52 — รอบ 18 แก้ถ้อยคำเป็น e2e admin `page.route`) →
(รอบ 18) **GB-N6 🚀 #269 (train #270)** (ข้อ (a) toast ปิดโดย #259 commit `016f204`; #269 ส่งมอบ integration test error หลังขอ lock แล้ว key เดิมใช้ต่อได้ทันที; AC-56) →
(รอบ 19) **GB-N7 🚀 #274** (comment เหนือ assertion "percentage number between 0 and 100" ว่ายืนยันการล้มหลัง lock ไม่ใช่ zod; AC-57) →
(รอบ 20) **GB-15 🚀 #285 (train #290)** (owner ทาง (ก): key ของฟอร์มสร้างแคมเปญจาก `crypto.getRandomValues` รูป UUID v4 แทน `crypto.randomUUID()` ที่ใช้ไม่ได้บน http; กฎข้อ 33d, AC-58 — ควรมีก่อน v0.5.0; ชน `create-campaign.tsx` กับ ADM-7) ∥
(รอบ 16b) **GB-14 🚀 #247** (Q-C4 = ข: ตรวจ shipping profile ตอน join → 400 `GB_SHIPPING_PROFILE_NOT_COVERED` + ข้อความไทยใน `group-join-error.ts`; AC-54; ∥ CORE-32 ไม่มีไฟล์ชน — ควรก่อน v0.5.0;
Q22 = (ก) owner 2026-11-04: cart ไม่มีวิธีส่งเลยไม่ถูกปฏิเสธ) →
(รอบ 17) **GB-N5 🚀 #257** (ตัด `!profile ||`, ขั้น O_dig → O_std ผ่าน Store API, helper admin ของ integration test, ชื่อตัวแปร pool ใน `home-campaigns.test.ts`; AC-55 — รอบ 18 แก้ถ้อยคำกฎข้อ 36b ตาม core-flows จริง) ·
CORE-30 🚀 #258, CORE-32 🚀 #243, CORE-33 🚀 #255, CORE-35 🚀 #266 (spec 01) ·
(รอบ 26) **GB-16 🚀 #357** (filter ของ job `group-buy-deadline` รวมสถานะกลุ่ม ให้ใช้ index `(status, pay_deadline_at)`; กฎข้อ 39, AC-59; ไม่บล็อก release)
(รอบ 32) **GB-17 🚀 #387** (owner สั่งทำ 2026-11-17) (qa #374 D-1: จำนวนเต็มที่ลง column `integer` ≤ 2147483647 ใน validator ของ admin route group buy/flash sale/affiliate/e-voucher → 400 `invalid_data` แทน 500 + `hold_days`/`attribution_window_days` ≤ 36500 (spec 05 Q21 = ก owner 2026-11-17); กฎข้อ 40, AC-60; backend ~160 LOC; ∥ CORE-61 ∥ CORE-62; ไม่บล็อก release)
(รอบ 37) **GB-18 🚀 #414** (ปิดรอบ 37; Q23 = ก owner 2026-11-19 — คงข้อจำกัด ไม่เปิด GB-19) (owner ก 2026-11-18 — qa #408 O-1: ส่วนลด fixed ไม่มีเพดาน → `createGroupBuyCampaignWorkflow` ตอบ 400 `invalid_data` เมื่อ fixed ≥ ราคาฐานต่ำสุดของ variant ในสกุลเงินของส่วนลด (กันได้เฉพาะตอนสร้าง — owner รับทราบ; กันตอนแก้ → spec 04 Q23);
กฎข้อ 41, AC-61; backend ~60 LOC + test ~150 LOC; ไม่มี qa; ∥ CORE-66/67 ∥ ADM-34–36; ไม่บล็อก release)

## M6 Affiliate — **v0.6.0**
AF-1 🚀 #11 · AF-2 🚀 #66 · AF-5 🚀 #35 → AF-3 🚀 #77 → (AF-3b 🚀 #119 ∥ AF-4 🚀 #90 ∥ AF-4b 🚀 #91 ∥ AF-7 🚀 #110) → AF-7b 🚀 #122 →
AF-N2 🚀 #146 (nit #125/#122; AC-38) · AF-8 แตกรอบ 11: AF-8a 🚀 #135 → AF-13 🚀 #158 → AF-8b 🚀 #173 → AF-8c 🚀 #182 ;
AF-5 → AF-9 🚀 #79 → (AF-6 🚀 #138 ∥ AF-9b 🚀 #107 → AF-N1 🚀 #137) → **admin UI แบบเขียนได้ (owner 2026-10-27)**: AF-12a 🚀 #163 ∥ AF-12b 🚀 #165 ∥ AF-12c 🚀 #176 ;
AF-10 🚀 #125 · AF-3c 🚀 #153 · AF-11 ⏸ หลัง v1.0 (owner Q15 2026-10-27) · AF-14 🚀 #187 (AC-45; รอบ 13: nit ของ #187 → ADM-8a) ·
(รอบ 12) **AF-15 🚀 #215** (← AF-14 🚀: `payout_info` 3 ช่องแบบ strict + เลขบัญชี 10–12 หลัก (Q20), `expected_status` กันกด approve จากหน้าเก่า, prompt ของ Clear; AC-46; เกิน ~400 LOC แยก backend/UI) ∥
AF-N3 🚀 #237 (portal: สกุลเงิน, หน้าเกิน, `−`, static test AST; AC-47) ∥ **AF-16 🚀 #197** (owner Q19 = ข: ค่าคอม affiliate ของ order group buy — token บน draft order, attribution ตอนแปลง; AC-48 🚀) →
(รอบ 13) **AF-17 🚀 #207** (← AF-16 🚀 #197: token ว่างใน cart fallback ไป `order.metadata`; AC-49) ·
(รอบ 19) **AF-18 🚀 #277 (train #279)** (qa #265 O-2: หน้า Profile ล้นที่ 375 เมื่ออีเมลยาวไม่มีช่องว่าง → `minmax(0,1fr)` + `break-words`; AC-50) →
(รอบ 20) **AF-19 🚀 #286 (train #290)** (qa #277 D-1: header ของ portal ล้นทุกหน้าเมื่อชื่อละตินยาวไม่มีช่องว่าง → `min-w-0` + ตัดคำ + `affiliate-header-name`; กฎ 43, AC-51) →
(รอบ 21) **AF-20 🚀 #295 (train #299)** (qa #286 O-1: ป้าย "รหัสแนะนำ" `whitespace-nowrap` + `affiliate-code-label`, รหัสแนะนำไม่ถูกตัดที่ `-`; กฎ 44, AC-52 — รอบ 23: qa #295 O-1 ปิดโดยไม่สร้าง task, nit e2e → CORE-51) ·
release v0.6.0 ต้องมี AF-14 (ที่เหลือ 🚀 แล้ว; AF-15, AF-16 ควรมี) · owner รอบ 11: Q16 คง `variant_ids` ผ่าน API, Q18 `payout_info` 3 ช่อง ·
(รอบ 27) **AF-21 🚀 #334** (ปฏิเสธรหัสแนะนำที่เป็นคำสงวนแบบไม่สนตัวพิมพ์ + ข้อความไทย; กฎ 45, AC-53; ไม่รวม AF-M-03; ไม่บล็อก release v0.1.0) →
(ปิดรอบ 27) **AF-22 🚀 #340** (qa #334: ฟอร์มสมัคร/เข้าสู่ระบบ portal คงค่าหลัง error ด้วย `submitWithoutReset` + ปุ่มกันกดซ้ำ; กฎ 46, AC-54; ไม่บล็อก release v0.1.0) ·
(รอบ 28) AF-M-03 owner ตัดสิน: แก้กฎ 13 + AC-15 ให้ตรงพฤติกรรมจริง (body ที่มี `email` → 400 `invalid_data` ไม่สร้างแถว) — ไม่มี task โค้ด ·
(รอบ 30) **AF-23 🚀 #368** (owner สั่งทำ 2026-11-13; test-only, nit review #347: เคส AC-15 ยืนยันว่า auth identity ไม่ถูกผูก `affiliate_id`; กฎ 47, AC-55; ไม่บล็อก release)

## M7 Scale และ hardening — **v1.0.0** 🎯
OPS-2 🚀 #27 · OPS-6 🚀 #47 · OPS-3 🚀 #120 (JSON logs + alert `Error running event bus worker`, AC-18) · OPS-3b ⏸ rate limiting · OPS-3c ⏸ Sentry (owner Q-O1/Q-O2 2026-10-27: เลื่อนหลัง v1.0) ·
OPS-7 🚀 #108 · OPS-8 🚀 #101 · OPS-13 🚀 #127 · OPS-9 🚀 #72 · OPS-11 🚀 #87 (รวมใน GB-6b1) ·
OPS-14 🚀 #133 · OPS-10 🚀 #141 → OPS-15 🚀 #156 → OPS-12 🚀 #172 → OPS-16 🚀 #180 → (รอบ 13) **OPS-17a 🚀 #220 — ความปลอดภัย** (← OPS-20a #204: artifact k6 ไม่มี `setup_data`/JWT ของลูกค้า load test + ขั้นตรวจใน `run.sh`; AC-33) →
(รอบ 12) OPS-17 🚀 #235 (← OPS-17a; `prod-guards` อ่าน YAML ด้วย parser, `IMAGE_TAG` ของ load test, ตัด cast; รอบ 13: `hold_rank_corr` O(n); AC-28) ·
OPS-13b 🚀 #147 · OPS-4 🚀 #175 (load-nightly run 40590093846 success — `docs/evidence/scale/OPS-4/REPORT.md` 🚀 #191; **owner 2026-11-03: AC-2 🚀** — nightly บน runner เป็น gate ความถูกต้อง ยอมรับอัตรา burst ที่ runner ทำได้, **AC-3 🚀**) →
OPS-18 🚀 #194 (run 41617065775: lock ไม่ใช่สาเหตุ, ≥ 95% ของ checkout อยู่นอก lock; AC-29 🚀) →
OPS-20a 🚀 #204 (owner 2026-11-03 — ปิด burst ได้ผ่าน dispatch input + แตกเวลาก่อน/ใน/หลัง hook, สรุป burst vs workflow; AC-31) → OPS-17a → OPS-17 → OPS-20b 🚀 #318 (ตัวชี้วัดความอิ่มตัว; AC-32)
— ลำดับ `tools/load/*` (รอบ 13): OPS-20a → OPS-17a → OPS-17 → OPS-20b (ชน `run.sh`) · OPS-19 ⏸ (staging load test 500 rps × 60s + p95 < 300ms gate; AC-30 — ต้องมี ADR staging ก่อน) ·
OPS-5 🚀 #319 (index/migration + runbook backup/restore; AC-4)
(รอบ 16) **OPS-17b 🚀 #242 — ความปลอดภัย** (scan secret ก่อนพิมพ์ลง job log + redact JWT ใน console ของ k6 + `run.sh:132` `k6-failures.txt` ผ่าน redact (nit review #240); AC-34) →
(รอบ 17) **OPS-17c 🚀 #253** (stdout/stderr ของ `docker run` k6 ผ่าน redact, static test จับ `JSON.stringify(`, ตัวตรวจไม่ข้ามบรรทัด `grep -q`; AC-35) → OPS-20b (ชน `run.sh`)
(รอบ 26) **OPS-21 🚀 #325 — เงื่อนไข release v0.1.0** (compose prod ส่ง `EVOUCHER_ENCRYPTION_KEY`/`EVOUCHER_ADMIN_EMAIL`/`OPS_ALERT_EMAIL`/`TZ` + guard บูต; AC-36) ·
**OPS-22 🚀 #354** (`classify-changes.sh` นับ `docs/ops/**` เป็นโค้ด + แก้ `CLAUDE.md` 2 จุดที่ owner อนุมัติ; AC-37) · **OPS-23 🚀 #371** (owner สั่งทำ 2026-11-13; OPS-20b 🚀 #318; owner Q-O4 = ก 2026-11-09 เทียบ `DATABASE_POOL_MAX` 10/20/40; AC-38 — ผล: pool ไม่ใช่คอขวด server CPU เต็ม ~115% ทุกค่า pool ใหญ่ขึ้นแย่ลง → **คง default 10 ไม่เปิด ADR-020**; `docs/evidence/scale/OPS-23/REPORT.md`) ·
**OPS-24 🚀 #356** (ปิดรอบ 26, nit review #325: comment `export` ใน `docker-compose.prod.yml` + `.trim()` ของ env อีเมลแจ้งเตือนใน `checkBootEnv`; AC-39; ไม่บล็อก release) ·
(รอบ 32) **OPS-26 🚀 #385** (owner สั่งทำ 2026-11-17; ผล: ไม่เปลี่ยนวิธี deploy prod ไม่เปิด ADR-024 — `docs/evidence/scale/OPS-26/REPORT.md`) (Q-O5 = ก: input `server_processes` ของ load-nightly → `medusa start --cluster <n>` วัด 1 vs 2 process แบบ OPS-23; AC-41; ~40 LOC + REPORT ไม่แตะโค้ด app; ADR-024 เฉพาะเมื่อผลให้เปลี่ยนวิธี deploy prod; ไม่บล็อก release)
(รอบ 30) **OPS-25 🚀 #366** (owner สั่งทำ 2026-11-13; comment ล้วน, nit review #354: เหตุผลเรื่อง `docs/ops/**` ใน `classify-changes.sh` + "35 เคส" ใน `ci.yml`; AC-40; ไม่บล็อก release)
(รอบ 35) **OPS-27 🚀 #399** (owner ข้อ ก "แก้ที่การ build" + สั่งทำ 2026-11-18 — ผล qa ADM-22: admin ถูก build แบบ development): `NODE_ENV=production` เฉพาะขั้น build ใน `apps/backend/Dockerfile` (+ placeholder ของ guard inline ตาม Q-O6 ก) และ step build ของ `storefront-e2e`,
ขั้นตรวจ "Development Mode" ใน bundle/image ใน CI, คำสั่ง prod-like ใน `CLAUDE.md` (owner อนุมัติ), static ใน `ci-workflow.unit.spec.ts`, qa ซ้ำ AC-27 ของ spec 08 บน build ใหม่ (AC-42; ~70 LOC + REPORT `docs/evidence/scale/OPS-27/`; Depends none — หลัง PR เอกสารรอบ 35 merge (Q-O6 = ก owner 2026-11-18); ไม่บล็อก release)
(รอบ 36) **OPS-28 🚀 #403** (review #399 — owner สั่งทำ 2026-11-18; ผล: เนื้อ step เดิมผ่านเงียบ exit 0 → ใหม่ exit 2, `assert-absent.test.sh` 12/12): ขั้นตรวจ "ต้องไม่พบ" 3 จุดใน `ci.yml` (`Development Mode`/`build-only`) ผ่านเฉพาะเมื่อ grep คืน 1 ผ่าน `tools/ci/assert-absent.sh` (+ `.test.sh` ใน `lint-typecheck`), step OPS-15 ล้มเมื่อไม่มี log, static ใน `ci-workflow.unit.spec.ts` (AC-43; ~120 LOC; Depends PR เอกสารรอบ 36; ไม่บล็อก release) →
**OPS-29 🚀 #407** (builder/qa/review #399 — owner สั่งทำ 2026-11-18; ผล: image `__tests__` 23 → 0, `*.spec.js` 97 → 0, เล็กลง ~225KB): `.dockerignore` ตัด `apps/backend/src/**/__tests__` → image ไม่มี `/app/src/**/__tests__` + ขั้นตรวจ image ใน `docker-worker-mode` (AC-44; ~40 LOC; ← OPS-28; ไม่แก้ `tsconfig.json` เพื่อให้ typecheck ยังครอบไฟล์ test)

hotfix/chore: #46 (test FS-4 × CORE-6), #52 (jest integration heap OOM), #59 (ลด CI ซ้ำซ้อน — ตัด push ไป develop)

## Admin UI ใช้ component ของ Medusa (ADR-018 accepted, spec 08) — ไม่บล็อก release ใด
owner 2026-10-28: ให้ admin ใช้ component/hook/utility ของ Medusa เป็นฐาน (`@medusajs/dashboard/{components,hooks,lib}` ตั้งแต่ v2.21.0 → `@medusajs/ui` → custom guide → สร้างเอง)
owner ตัดสิน spec 08 Q1–Q6 (2026-10-28): ทำครบ ADM-1..9, bump `@medusajs/ui` 4.2.8, ปุ่มต่อแถวใช้ `ActionMenu`, วันเวลาใช้ `DatePicker`/`useDate` ตาม timezone เครื่อง (เลิก `lib/ict.ts` ใน admin),
เงินใช้ `getLocaleAmount`, ฟอร์มแบบ state, pagination ใน URL — ADR-018/spec 08 🚀 #183
| Task | งาน | สถานะ |
|------|-----|--------|
| ADM-1 | dependency ตรงกับ dashboard (`@medusajs/ui` 4.2.8, `react-hook-form`, `@hookform/resolvers`, `@medusajs/icons`) + jest โหลด `@medusajs/dashboard/lib` ได้ + `icon` ของ route (AC-1, 2) | 🚀 #186 |
| ADM-2a | Header/Container (guide) + Header/`SectionRow` ใน 3 widget + เพิ่มข้อตรวจใน `medusa-ui.unit.spec.ts` เดิม (AC-5; รอบ 12 + nit EV-13 #167) | 🚀 #205 |
| ADM-2b | `createSingleFlight` แทน `useRef`, วันที่ผ่าน `useDate` (locale จากภาษาของ admin — แก้รอบ 12), Playwright admin `locale`/`timezoneId` (AC-3, AC-4) | 🚀 #225 |
| ADM-3 ∥ ADM-4 ∥ ADM-6 | pilot ฟอร์ม widget (`Form` + zod, AC-6) ∥ หน้า e-voucher (`LayoutComposer`, `DataTable` dashboard, `ActionMenu` Reveal, AC-7) ∥ หน้า group buy (AC-9; ← GB-N3 ถ้ายังเปิดอยู่) | 🚀 #294 ∥ 🚀 #296 ∥ 🚀 #293 (train #299) |
| ADM-5 ∥ ADM-7 | partners ตาราง + ฟอร์ม + `ActionMenu` (AC-8; รอบ 13: + ตรวจ URL http(s) ของ partner ฝั่งฟอร์ม — follow-up EV-14 #195) ∥ ฟอร์มสร้างแคมเปญ + `DatePicker` + `useProducts` (AC-10) | 🚀 #302 ∥ 🚀 #301 (train #307) |
| ADM-8a | affiliate ตาราง (`DataTable` dashboard, `getLocaleAmount`, `useDate`, icon + ลบ `affiliate` จาก `ICON_PENDING`; AC-2, AC-11; รอบ 13: + nit AF-14 #187 — assertion `safeParse`, cast `as unknown as`, `keepPreviousData` ของ query ชื่อ) | 🚀 #304 (train #307) |
| ADM-8b | affiliate ปุ่มต่อแถวเป็น `ActionMenu` + แก้ locator e2e + (รอบ 12) Cancel/Mark paid ของแถวเดียวกันกันกัน (AC-13) | 🚀 #316 |
| ADM-9 | affiliate ฟอร์ม (`Form`, `DatePicker`, `Combobox` scope, ฟอร์มของ AF-12c; รอบ 12: ส่งวันที่เฉพาะที่แก้, scope ว่าง → error, ตัวเลือก affiliate ค้นหาได้; AC-12) | 🚀 #322 |
| ADM-10 ∥ ADM-11 ∥ ADM-12 | (รอบ 23) offset ใน URL ผ่าน `pageOffset`/`clampOffset` + hook `usePageOffset` (qa #296 O-1/O-2; AC-14) ∥ `initialData` จาก loader + breadcrumb E-vouchers (qa #293 Obs 4; AC-15) ∥ ช่อง number ตรวจ `badInput` (qa #294 Obs 1; AC-16) | 🚀 #315 (+ hotfix #324) ∥ 🚀 #311 ∥ 🚀 #313 |
| ADM-13 | (รอบ 23) หัวตารางแคมเปญ group buy ใช้ `heading`/`subHeading`/`action` ของ `DataTable`, `CreateCampaign` controlled (qa #293 Obs 1; AC-17) | 🚀 #321 |
| ADM-14 | (Q7 = ก) ปุ่มสร้างของ Partners/Programs/Payouts เข้า `action` ของ `DataTable` + wrapper testid `evoucher-partners-table`/`affiliate-programs-table`/`affiliate-payouts-table` (spec 08 กฎ 18; AC-18) | 🚀 #327 |
| ADM-15 | (รอบ 26, รอบ 25 ข้อ D + #321) `create-campaign`: `NumberInput`, focus กลับปุ่มหลังปิด modal, e2e dblclick/`form.reset` (กฎ 19; AC-19) | 🚀 #374 (owner สั่งทำ 2026-11-13) |
| ADM-16 | (รอบ 26, #316/#315) deps คอลัมน์ `codes-table`/`partners-section`, empty state ไม่กระพริบ, static AC-14 (กฎ 20; AC-20) | 🚀 #359 |
| ADM-17 | (รอบ 26, #322) `q` ของ affiliate + `useComboboxData` + error ของรายการ + nit e2e (กฎ 21; AC-21) | 🚀 #360 |
| ADM-18 | (ปิดรอบ 26, qa #324) e2e filter + Esc ระหว่าง loader หน่วง — ต้องยืนยันก่อน ไม่ใช่บั๊กที่ยืนยันแล้ว; แก้เฉพาะเมื่อทำซ้ำได้ (กฎ 22; AC-22) — ยืนยันแล้ว 2026-11-14 ต้นเหตุ `@medusajs/ui`, owner = ก ยอมรับ → test-only | 🚀 #377 (owner สั่งทำ 2026-11-13) |
| ADM-19 | (ปิดรอบ 26, qa/review #327) e2e `partners_offset` ผิดรูปตอนไม่มี partner + REPORT หลัง sync develop (กฎ 23; AC-23) | 🚀 #380 (owner สั่งทำ 2026-11-13) |
| ADM-20 | (รอบ 27, qa ADM-M-10) `/app/group-buying` ตอน API ล้มแสดง `NoRecords` แทน empty state (กฎ 24; AC-24) | 🚀 #335 |
| ADM-21a | (รอบ 27 follow-up → รอบ 28 owner "ทำ") สถานะ error แทน empty ของตาราง e-voucher: pools, codes, partners (กฎ 25; AC-25) | 🚀 #361 (owner สั่งทำ 2026-11-13) |
| ADM-21b | (รอบ 27 follow-up → รอบ 28 owner "ทำ") สถานะ error แทน empty ของตาราง affiliate ทุกแท็บ + group buy groups/members (กฎ 25; AC-26) | 🚀 #362 (owner สั่งทำ 2026-11-13) |
| ADM-22 | (รอบ 27 follow-up → รอบ 28 owner "ยืนยันก่อน") qa ตรวจ stack trace ของ loader หน้า pool บน build production — ไม่พบ → ✕ ไม่มีโค้ด; พบ → ADM-22b (กฎ 26; AC-27) | 🚀 ผลตรวจ 2026-11-18 (owner สั่งทำ 2026-11-18; ไม่มี PR — `docs/evidence/admin-ui/ADM-22/REPORT.md`): พบ stack แต่สาเหตุระดับ build → owner แก้ที่ build = **OPS-27** (M7, spec 07 AC-42); ADM-22b ✕ ไม่เปิด |
| ADM-23 | (รอบ 30, #359) partners ไม่กระพริบ "No partners on this page" ตอน clamp offset (helper กลางใน `lib/page-offset.ts`) + `PartnerActions` remount เมนู/Edit disabled ระหว่างลบ (กฎ 27; AC-28; ~90 LOC; ∥ ADM-24) | 🚀 #373 (owner สั่งทำ 2026-11-13) |
| ADM-24 | (รอบ 30, review #360) `status` หลายค่าใน `GET /admin/affiliate/affiliates` + combobox payout request เดียวเรียงชื่อข้ามหน้า + 401 ไป `/login` + comment `tiebreakById` (กฎ 28; AC-29; ~150 LOC) | 🚀 #375 (owner สั่งทำ 2026-11-13) |
| ADM-25 | (รอบ 30, qa/review #361/#362) สถานะ error ของกฎ 24/25: ซ่อนแถบแบ่งหน้า, หัวข้อ "Could not load ledger entries", e2e กฎ 24d อัตโนมัติ (กฎ 29; AC-30; ~220 LOC; ← ADM-23) | 🚀 #381 (owner สั่งทำ 2026-11-13; หลัง ADM-23 #373) |
| ADM-26 | (รอบ 30, qa #360 O-2 — ยืนยันแล้ว 2026-11-14, owner = ก) ขณะ `Combobox` ขยาย Escape ไม่ปิด `FocusModal` ฟอร์ม payout/program (`onEscapeKeyDown`; Escape ไม่ปิดรายการ — ยอมรับ) (กฎ 30; AC-31; ~40 LOC + e2e; ← ADM-24) | 🚀 #379 (owner สั่งทำ 2026-11-13; หลัง ADM-24 #375) |
| ADM-27 | (รอบ 32, Q9 = ก owner 2026-11-17 — qa #379 O-1) ถามยืนยันด้วย `usePrompt` ก่อนปิดฟอร์มที่ dirty ใน `FocusModal`/`Drawer` แบบ state 7 จุด ผ่าน hook กลางใน `components/common/`; กันกดซ้ำ/prompt ซ้อน; `onEscapeKeyDown` ของ ADM-26 ยังทำงานก่อน (กฎ 31; AC-32; ~250 LOC รวม e2e — เกิน ~400 แบ่ง ADM-27a/27b; ← CORE-61 แนะนำ merge ก่อนเพราะชนไฟล์ e2e) | 🚀 #389 |
| ADM-28 | (รอบ 33, owner สั่ง 2026-11-17 — CI flaky #373 run 43475980049, #388 run 44071909424) หาสาเหตุ timeout 2 นาทีของ AC-12 ตัวแรก (`affiliate-admin-forms.spec.ts:47`, step "พิมพ์ชื่อ collection ลำดับที่ 250") จาก trace ก่อน artifact หมดอายุ (~2026-12-01) แล้วแก้ตามสาเหตุ — ห้ามแก้แค่เพิ่ม timeout; trace อ่านไม่ได้และทำซ้ำไม่ได้ → หยุดรายงาน (กฎ 32; AC-33 `--repeat-each=20`; test ~40 LOC (+ ≤ ~50 ถ้าแก้ `program-form.tsx`); ∥ CORE-64; **เริ่มเร็ว**) | 🚀 #393 (สาเหตุ: tag ตัวเลขชนคำค้น `q` — แก้ฝั่ง test) |
| ADM-29 | (รอบ 34, owner สั่ง 2026-11-18 — ROADMAP ปิดรอบ 33 ข้อ ก (2) + nit review #393/#394) test payout ใน `affiliate-admin-forms.spec.ts` (tag `adm9${Date.now()}` `:170`, คำค้น `"<tag> aff 249"` `:202–205`) มีจุดอ่อนเดียวกับ ADM-28 → tag ตัวอักษร + รอ response `q` แล้ว assert `count` = 1 ก่อนใช้ผล; static ใน `core-46-e2e-hygiene.unit.spec.ts` ตรวจ "tag ไม่มีตัวเลข" ครอบทั้ง AC-12 ตัวแรกและ payout; ห้ามเพิ่ม timeout/retries/skip/แก้ `playwright.config.ts` (กฎ 33; AC-34 red ด้วย tag ที่มี "249" + `--repeat-each=20`; test-only ~15–30 LOC; ← PR เอกสารรอบ 34) | 🚀 #396 (red: tag มี "249" ล้มใน 2.0s ที่ `count` = 250; green 20/20) |
| ADM-30 | (รอบ 36 — review #396, #388) static ของ e2e ต้องล้มเมื่อสิ่งที่ตรวจหาย: กฎ 33d ตัด comment ก่อน match + self-check, บังคับ `pathname ===` ใน predicate ที่ตรวจ `q`, `new URL` ครั้งเดียวใน predicate, static ของ spec 01 กฎข้อ 119c ตรวจ `finally` ของ AC-44 (ลำดับ `softSql` + `expect.soft`) แทนทั้งไฟล์ (กฎ 34; AC-35; test-only ~50–80 LOC; ∥ ADM-31/OPS-28) | 🚀 #402 (owner สั่งทำ 2026-11-18; static ใหม่ล้มกับ mutation ทุกกรณี) |
| ADM-31 | (รอบ 36 — qa #399 O-1) `FocusModal.Title asChild` ห่อ `Heading` เดิมในฟอร์ม `FocusModal` 5 จุด (partner, program, payout, campaign, variant pool) → dialog มี accessible name และไม่มี console error `DialogTitle`; static ใน `medusa-ui.unit.spec.ts` + e2e `admin-dialog-title.spec.ts` + qa (กฎ 35; AC-36; ~20 LOC + ~80 LOC test; ∥ ADM-30/OPS-28) | 🚀 #404 (owner สั่งทำ 2026-11-18; qa: หน้าตาต่าง 0 px, console `DialogTitle` 0) |
| ADM-32 | (รอบ 36 ส่วนที่ 2, owner ข 2026-11-18 — qa ตรวจซ้ำบน `8425a53f`, เดิม qa #374 O-1) ฟอร์ม Create campaign: จำนวนเต็ม > 0 และ ≤ `INT4_MAX` ของ 7 ช่อง + `discount_value` > 0 ใน `campaignFormSchema` → error ใต้ช่อง (`Form.ErrorMessage`, testid `gb-<field>-error`), 400 อื่นคง toast (กฎ 36; AC-37; ~30 LOC + ~120 LOC test; qa; **← ADM-31** `create-campaign.tsx`; ∥ ADM-33/CORE-65) | 🚀 #408 (owner สั่งทำ 2026-11-18; qa ผ่าน defect ไม่พบ) |
| ADM-33 | (รอบ 36 ส่วนที่ 2, owner ข 2026-11-18 — qa ตรวจซ้ำ 6/6, เดิม ADM-23 O-1) เมนูต่อแถวใน `DataTable` ต้องกด Escape 2 ครั้ง เพราะ `TruncatedCell` tooltip ของ `@medusajs/ui` 4.2.8 → `meta: { ___truncateTooltip: false }` ในคอลัมน์ actions 5 ตาราง (partners, codes, programs, affiliates, payouts) + static + e2e Escape ครั้งเดียว + `closeRowMenu` ครั้งเดียวถ้าผ่าน `--repeat-each=10` (กฎ 37; AC-38; ~10 LOC + ~150 LOC test; qa; **← ADM-31** `partners-section.tsx`/`medusa-ui.unit.spec.ts`; ∥ ADM-32/CORE-65) | 🚀 #409 (owner สั่งทำ 2026-11-18; `closeRowMenu` เป็น Escape ครั้งเดียว; qa 30/30) |
| ADM-34 | (รอบ 37, owner สั่งทำ 2026-11-18 — qa #404 O-1) hook `useRestoreOpenerFocus` (`components/common/`, ผู้ใช้ 5 ที่) คืน focus ให้ปุ่มที่เปิด `FocusModal` เมื่อปิด — partner, program, payout, pool + create-campaign ย้ายจาก inline (กฎ 19b เดิม); static + e2e `admin-modal-return-focus` + nit review #404/`optsOut` #409 (กฎ 38; AC-39; ~40 LOC + ~150 LOC test; qa; ∥ GB-18/CORE-66/67) | 🚀 #413 (owner สั่งทำ 2026-11-18; qa 30/30 defect ไม่พบ) |
| ADM-35 | (รอบ 37, owner สั่งทำ 2026-11-18 — qa #409 O-1) คอลัมน์ข้อความอิสระของ partners/programs/affiliates/payouts จำกัดความกว้างเนื้อหา 250px แบบ `ProductCell` ของ dashboard ด้วย className/column option คง tooltip ของ `TruncatedCell` → ปุ่ม `…` อยู่ในจอที่ 1280 + nit review/qa #409 ของ e2e (กฎ 39; AC-40; ~15 LOC + ~160 LOC test; qa; **← ADM-34** `partners-section.tsx`) | 🚀 #416 (`size`/`maxSize` 298/274; qa D-1 test-only แก้ใน PR; O-1/O-3 → ADM-37) |
| ADM-36 | (รอบ 37, owner สั่งทำ 2026-11-18 — qa #409 O-2) Escape ในเฟรมแรกที่เมนูต่อแถวโผล่: ด่านวัด (probe `MutationObserver` 20 ครั้ง) เทียบ customer groups ของ Medusa (`DataTable` แบบเดียวกัน — ไม่ใช่ `/app/products`) → แก้เฉพาะเมื่อเป็นจุดต่างในโค้ดเรา; upstream → หยุด ไม่มี PR แล้วถาม owner spec 08 Q11 (กฎ 40; AC-41; ด่านวัด ~80 LOC, ทาง B ≤ ~150 LOC; qa เฉพาะทาง B; **← ADM-35** — ด่านวัดเริ่มได้ทันที) | 🚀 ผลวัด 2026-11-19 (owner สั่งทำ 2026-11-18; ไม่มี PR — `docs/evidence/admin-ui/ADM-36-tests.txt`): ทาง (A) customer groups ของ Medusa ทิ้ง Escape เฟรมแรก 19/20 เท่ากับ programs 20/20 → owner Q11 = ก ปิดข้อนี้ ไม่มีโค้ด |
| ADM-37 | (รอบ 38 / ปิดรอบ 37, owner สั่งทำ 2026-11-19 ก "ทำแบบ ADM-35" — qa #416 O-1/O-3, builder #416) คอลัมน์ Affiliate ของ payouts (`AffiliateCell`) `size`/`maxSize` 274 คง tooltip ของ `TruncatedCell` (+ `{" "}` ระหว่างชื่อกับอีเมล) และคอลัมน์ auto รับความกว้างส่วนเกินใน programs/affiliates/payouts (actions `size: undefined` หรือคอลัมน์สุดท้ายตาม Q12) → คอลัมน์ข้อความ ≤ 250px ที่ 1280 และ 1920 (spec 08 กฎ 41; AC-42; ~10 LOC + ~130 LOC test; qa; ← PR เอกสารปิดรอบ 37) | 🚀 #418 (owner สั่งทำ 2026-11-19; Q12 = ก — คอลัมน์สุดท้ายเป็น auto; qa defect ไม่พบ; O-1/O-2 → follow-up ปิดรอบ 38) |
| ADM-38 | (รอบ 39, owner สั่งทำ 2026-11-19 ก "แก้แบบ ADM-37" — qa #418 O-2 + nit review #418) ตาราง Ledger คอลัมน์ Affiliate (`AffiliateCell`) `size`/`maxSize` 274 คง tooltip "ชื่อ อีเมล" ของ `TruncatedCell` + คอลัมน์สุดท้าย Status `size: undefined` + wrapper testid `affiliate-ledger-table` → คอลัมน์ Affiliate ≤ 250px และเห็น Status โดยไม่เลื่อนแนวนอนที่ 1280/1920; รวม `tag()` prefix ต่อ task ใน `admin-table-long-text.spec.ts` และแยก comment AF-14/กฎ 41a ใน `payouts-table.tsx` (spec 08 กฎ 42; AC-43 — red ขั้น (1) = develop + เฉพาะ wrapper testid แล้วล้มที่เนื้อหา cell Affiliate > 250.5 ไม่ใช่ที่ locator/timeout, (2) + `size`/`maxSize` บันทึกผลวัด 1280/1920, (3) + Status auto = green; ~10 LOC + ~90 LOC test; qa; ← PR เอกสารรอบ 39) | 🚀 #421 (owner สั่งทำ 2026-11-19; red 3 ขั้น → green; qa defect ไม่พบ; O-1 + nit review → follow-up ปิดรอบ 39) |

## Release v0.3.0 — แก้จากการทดสอบ manual 2026-11 (รอบ 40, owner สั่ง 2026-11-21 — ต้องครบก่อน go-live)
ที่มา: การทดสอบ manual เฟส 1–9 บน v0.2.0 (2026-11-20) · owner: รวมทั้งหมดใน release เดียวแล้วค่อย go-live · เลข v0.3.0 = release ถัดจาก v0.2.0 (ป้าย v0.3.0–v1.0 ของ M3–M7 ด้านบนเป็นแผนเดิมก่อนรวม release — ไม่ผูกกับเลขนี้)
เงื่อนไข release: ทุกแถวด้านล่าง ☑ (ADR-024/025/026 accepted แล้ว 2026-11-21) · ไม่มี task ใดแก้ `CLAUDE.md`/`.claude/agents/*`
| ลำดับ | Task | spec | งาน | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| 1 | PAY-8 | 06 | **เงิน (B-1)** กัน refund ของ admin เมื่อ order มี return/claim/exchange/edit ค้าง (+ ร่าง issue upstream) | PR เอกสารรอบ 40 | — | 🚀 #426 |
| 1 | GB-20 | 04 | **เงิน (GB-BUG-1)** guard `GB_PAYMENT_CLOSED` + ลบ session ที่ค้าง (cancel PI) ตอนหมดเวลาชำระ | PR เอกสารรอบ 40 | — | 🚀 #429 |
| 1 | GB-21 | 04 | **เงิน** คืนเงินอัตโนมัติ (`refundPaymentsWorkflow`) เมื่อเงินเข้าหลังสิทธิ์ยกเลิก + alert + runbook | PR เอกสารรอบ 40 | — | 🚀 #428 |
| 2 | GB-22 | 04 | **เงิน (UI)** หน้า pay ไม่ขึ้น "ชำระแล้ว" เมื่อยกเลิก + รายการ account "กำลังยืนยัน" เมื่อจ่ายแล้วแต่ยัง draft | GB-20 | ✓ | 🚀 #444 |
| 2 | PAY-9 | 06 | **เงิน (O-2)** reset payment collection ของ cart ที่ถูกคืนเงินก่อนจ่ายซ้ำ | GB-20 | ✓ | 🚀 #445 |
| 2 | GB-20b | 04 | **เงิน (รอบ 40b — owner ไม่ยอมรับ race ของ GB-20)** job ตรวจสถานะ PI ที่ provider ก่อนยกเลิก: จ่ายแล้วได้ order / ยังไม่จ่ายยกเลิก / ตรวจไม่ได้ลองใหม่ ≤ 15 นาที + alert (กฎข้อ 50, AC-68, ADR-024 ภาคผนวก) | GB-20 (#435 merge) | — | 🚀 #447 |
| 3 | ADM-39 | 08 | (ADM-B1) ฟอร์มสร้างทุกตัวใน admin ไม่ยิงซ้ำระหว่าง modal ปิด | PR เอกสารรอบ 40 | ✓ | 🚀 #430 |
| 3 | EV-19 | 02 | (EV-M-12) `id` เป็น key เรียงรองของรายการ code | PR เอกสารรอบ 40 | — | 🚀 #427 |
| 4 | ADM-40 ∥ ADM-41 ∥ ADM-42 | 08 | ค้นหา Affiliates (UI) ∥ Payouts ไม่ล้น 1280/1440 ∥ error ทุกช่องในฟอร์ม program | ADM-39 | ✓ | 🚀 #442 · #452 · #451 |
| 4 | EV-20 → EV-21 | 02 | ลบ pool ที่ยังไม่ส่ง code + `low_stock` (backend) → ปุ่ม Delete + badge "No codes" | EV-21 ← EV-20 + ADM-39 | EV-21 ✓ | 🚀 #437 · #454 |
| 4 | EV-22 | 02 | ธง backordered เห็นใน admin | PR เอกสารรอบ 40 | ✓ | 🚀 #446 |
| 4 | FS-20 → FS-21 | 03 | route สิทธิ์ flash ที่เหลือ → PDP/cart/review จำกัดจำนวน + เตือนก่อนจ่าย | FS-21 ← FS-20 | FS-21 ✓ | 🚀 #434 · #441 |
| 4 | FS-22 | 03 | ข้อความ "คืนเงินอัตโนมัติแล้ว" เมื่อแพ้ race flash/e-voucher | PR เอกสารรอบ 40 | ✓ | 🚀 #464 |
| 4 | GB-23 ∥ GB-24 | 04 | API ตรวจ `max_units_per_person ≤ max_quantity` + `pay_url` มี `/th` ∥ แคมเปญยังไม่เริ่มซ่อน join + ลิงก์แชร์ `/th/g/` | PR เอกสารรอบ 40 | GB-24 ✓ | 🚀 #433 · #436 |
| 4 | GB-25 | 04 | ล็อกส่วนลดของกลุ่ม (middleware `/admin/promotions/:id*` + `/admin/campaigns/:id*`) | PR เอกสารรอบ 40 (sync `middlewares.ts`) | — | 🚀 #463 |
| 4 | AF-24 | 05 | ประมาณการค่าคอมก่อน VAT + pending สุทธิหลัง reversal | PR เอกสารรอบ 40 | ✓ | 🚀 #439 |
| 4 | CORE-68 … CORE-74 | 01 | แบ่งหน้า order ∥ `step=review` → `step=payment` ∥ ค้นหาผลตรงกัน + `/store?q=` ∥ ข้อความคืนสินค้าไม่มี stock ∥ ตะกร้าไม่กระพริบ (0) ∥ สมัครด้วยอีเมลที่มีบัญชี ∥ ไม่ส่ง order-placed ของ order ที่ยกเลิก | PR เอกสารรอบ 40 | 68–73 ✓, 74 — | 🚀 68 #462 · 69 #449 · 70 #459 · 71 #448 · 72 #455 · 73 #458 · 74 #431 (+ CORE-75 #465 ใน spec 01 รอบ 40) |
| 4 | OPS-30 ∥ OPS-31 ∥ OPS-32 | 07 | `LOG_LEVEL=http` + เอกสาร HTTPS ∥ warning ซ้ำตอน migrate + publishable key เดียว ∥ log ชัดเมื่อ complete ล้มหลังจ่าย + runbook | PR เอกสารรอบ 40 | — | 🚀 #432 · #457 · #438 |

**critical path (เงินก่อน)**: PR เอกสารรอบ 40 → PAY-8 ∥ GB-20 ∥ GB-21 → (GB-22, PAY-9, **GB-20b** หลัง GB-20 — train #435 merge) → ADM-39 → EV-19 → ที่เหลือ
- `apps/backend/src/jobs/group-buy-deadline.ts` + `src/workflows/group-buy/membership-payment.ts`: GB-20 (#435) → GB-20b; `src/modules/resend/templates.ts`: GB-21, GB-23, GB-20b (คนละ template)
**ไฟล์ร่วมที่ต้องเรียง merge** (ตัวที่ merge ทีหลัง merge `origin/develop` แล้วรอ CI ใหม่):
- `apps/backend/src/api/middlewares.ts`: PAY-8 → GB-20 → PAY-9 → GB-25 (ลำดับ middleware บน `POST /store/payment-collections/:id/payment-sessions` ตาม ADR-025: ownership → GB guard → reset → `guardPaidStripeSession`)
- `apps/storefront/src/lib/data/cart.ts`: PAY-9 ∥ FS-22 (คนละฟังก์ชัน)
- admin `affiliate/*`, `evoucher/*` ที่ใช้ `createSingleFlight`: ADM-39 ก่อน ADM-40/41/42, EV-21 (EV-22 ถ้าแตะ `order-evouchers.tsx`)
- `docs/ops/production.md`: GB-21, OPS-30, OPS-32 (คนละหัวข้อ)
- ขั้น review ของ checkout: CORE-69 ∥ FS-21; หน้า account orders: CORE-68 ∥ GB-22
**ทำขนานได้ทันทีหลัง PR เอกสาร merge**: PAY-8, GB-20, GB-21, GB-25 (sync `middlewares.ts` ตามลำดับข้างบน), ADM-39, EV-19, EV-20, EV-22, FS-20, FS-22, GB-23, GB-24, AF-24, CORE-68..74, OPS-30..32 (จำกัด builder พร้อมกันตามเครื่อง — CLAUDE.md)
**รายงาน upstream (owner อนุมัติเปิด issue 2026-11-21 — session หลักเปิด)**: B-1 `refundPaymentWorkflow` refund ก่อน credit line (PAY-8), `compensatePaymentIfNeededStep` recreate session ด้วย `data` เดิม + log `[object Object]` (OPS-32/ADR-025)
**ไม่ทำ (owner 2026-11-21 — พฤติกรรมที่ยอมรับ)**: ฟอร์ม Refund ของ Medusa ค่าเริ่มต้นยอดเต็ม (dashboard core), ป้าย "(ICT)" บนเครื่อง UTC (เครื่องแอดมินตั้งเวลาไทย — ADR-018), หน้า order admin แสดงราคารวม VAT
**ก่อน go-live (เพิ่มจากการทดสอบ — config ไม่ใช่ task)**: ตั้ง `OPS_ALERT_EMAIL`, `EVOUCHER_ADMIN_EMAIL`, `RESEND_API_KEY` (เฟส 3b/4); เก็บกวาดข้อมูลทดสอบใน DB dev ตามบันทึกการทดสอบ (ไม่เกี่ยวกับ prod)

### รอบ 41 (owner ตัดสิน 2026-11-21 — follow-up รอบ 40 ทุกข้อทำใน release v0.3.0)
ที่มา: follow-up รอบ 40 (review/qa #426–#465), คำตัดสิน owner 2026-11-21 ข้อ 1–22 + ข้อเพิ่มของ session หลัก (hygiene e2e CORE-75×FS-14, facet `/store`, คำค้นสั้น, review #464)
PR ที่เปิดอยู่และต้อง merge ก่อน task ที่อ้าง: #462 CORE-68, #463 GB-25, #464 FS-22, #465 CORE-75, hotfix `fix/nav-cart-link-duplicate`
แก้แล้วใน PR เอกสารรอบ 41 (ไม่ใช่ task): `docs/ops/production.md` (`worker_mode: "migrate"`, runbook collection ไม่มีเจ้าของหลัง PAY-9, เวลา refund ของ FS-22, Go-live ข้อ 10–14), spec 05 ชื่อ helper `wrapProductsWithTaxPrices`,
spec 08 กฎ 41a/41c/43/44/45, spec 07 เช็กลิสต์ bump ข้อ 14–15 + ADR-025 ภาคผนวก (#17948), ADR-018 ภาคผนวก (ข้อยกเว้นที่ 3), ADR-026 ภาคผนวก; AC-49 ของ spec 02 ใช้ 100/10 แล้วตั้งแต่ PR เอกสารรอบ 40 (ไม่ต้องแก้)
**CLAUDE.md** (owner อนุมัติ 2026-11-21): session หลักแก้เองใน PR เอกสารรอบ 41 — planner ไม่แตะ (ร่างข้อความอยู่ในรายงาน planner รอบ 41)
| คลื่น | Task | spec | งาน | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| A | OPS-33 | 07 | **PII** redact log ของ prod (`json-logger.ts`) | PR เอกสารรอบ 41 | — | 🚀 #473 |
| A | EV-23 → EV-24 | 02 | route Retry allocation → ปุ่มใน widget order | EV-24 ← EV-23 | EV-24 ✓ | 🚀 #472 · #504 |
| A | EV-25 | 02 | script backfill ธง backordered (dry-run/`--apply`) | PR เอกสารรอบ 41 | — | 🚀 #476 |
| A | AF-25 ∥ AF-26 | 05 | admin summary pending สุทธิ ∥ `share_url` มี `/th` | PR เอกสารรอบ 41 | — | 🚀 #495 · #502 |
| A | FS-23 | 03 | PDP หักจำนวนในตะกร้า + คนไม่ login เห็นจำกัดต่อคน | PR เอกสารรอบ 41 | ✓ | 🚀 #490 |
| A | GB-27 ∥ GB-28 | 04 | ซ่อนนับถอยหลังก่อนเริ่ม ∥ nits GB-20b | PR เอกสารรอบ 41 | GB-27 ✓ | 🚀 #506 · #505 |
| A | CORE-79 | 01 | ปุ่ม login บนมือถือ ≥ 44px + เติมอีเมล | PR เอกสารรอบ 41 | ✓ | 🚀 #480 |
| A | ADM-43 ∥ ADM-44 ∥ ADM-45 → ADM-46 | 08 | ค้นด้วย code/แท็บใน URL ∥ ends_at + edit Drawer ∥ Payouts กว้างที่จอใหญ่ → Save disabled ระหว่างปิด + Enter ค้าง | ADM-46 ← ADM-44 | ✓ | 🚀 #491 · #499 · #507 · #513 |
| A | OPS-34 ∥ PAY-13 | 07/06 | hygiene backend (tsconfig `.medusa`, nits #428–#434, PAY-9 404) ∥ e2e pay-9 จ่ายใหม่ไม่ flaky | PR เอกสารรอบ 41 | — | OPS-34 🚀 #497 · PAY-13 ✕ ปิดโดย hotfix #468 (ไม่มี PR แยก — spec 06 AC-26) |
| B | CORE-76 | 01 | **เงิน (UI)** notice คืนเงินเป็น state + 4xx หลังตัดบัตร + manual สต็อกไม่พอ + คืนสินค้าไม่มี location | FS-22 (#464) | ✓ | 🚀 #474 |
| B | GB-26 | 04 | ล็อกการเพิ่ม/ถอด promotion ของ campaign group buy + clone ใช้ campaign จาก link | GB-25 (#463) | — | 🚀 #488 |
| B | GB-29 | 04 | (owner ตัดสิน 2026-11-22, review #488) กันเปลี่ยน `campaign_id` ของต้นแบบ `GBT-*` + กันย้าย/สร้าง promotion อื่นเข้า campaign group buy ผ่าน `/admin/promotions` (แก้ส่วนลดต้นแบบยังได้ — Q5) | GB-26 (#488) | — | 🚀 #493 |
| B | GB-30 | 04 | (owner สั่ง 2026-11-23, follow-up #493) กัน `DELETE /admin/promotions/:id` ของต้นแบบ `GBT-*` → 400 `not_allowed` + (owner ตัดสินเพิ่ม 2026-11-23) กันเปลี่ยน `status` ต้นแบบเป็น `active` (~45 LOC + ~200 LOC test) | GB-29 (#493) + PR เอกสาร GB-30 | — | 🚀 #503 |
| B | CORE-78 | 01 | orders: กลุ่มเฉพาะหน้า 1, "ดูทั้งหมด", a11y Pagination, helper แบ่งหน้าเดียว | CORE-68 (#462) | ✓ | 🚀 #489 |
| B | CORE-77 | 01 | ป้ายตะกร้าไม่ค้างเมื่อโหลด cart ล้ม | hotfix `fix/nav-cart-link-duplicate` | ✓ | 🚀 #487 |
| B | CORE-86 ∥ CORE-87 | 01 | e2e prefix core-75×fs14 ∥ หัว facet `/store` ไม่แสดง "(0)" ผิด | CORE-75 (#465) | CORE-87 ✓ | 🚀 #510 · #496 |
| C | PAY-11 ∥ PAY-12 | 06 | **เงิน (UI)** PromptPay ทางสำรองไม่ค้าง + บอกเหตุ ∥ `/api/payment-return` → `error=refunded` + cart อ่าน `error` | FS-22, CORE-76 | ✓ | 🚀 #479 · #481 |
| C | PAY-14 | 06 | (owner สั่ง 2026-11-21, review #468) ขั้น payment ไม่ติด session ชั่วคราวที่ชี้ PI จบแล้ว — สร้าง session ใหม่อัตโนมัติ/คลิกตัวเลือกเดิมได้, ไม่โชว์ error อังกฤษของ Stripe, ไม่ confirm PI เดิม | CORE-76 | ✓ | 🚀 #482 |
| C | PAY-15 | 06 | (owner ตัดสิน 2026-11-22, review #479) PromptPay refunded ที่รู้เหตุ → ลิงก์ "ไปที่ตะกร้า" แทนปุ่มเริ่มชำระใหม่ | PAY-11 (#479) | ✓ | 🚀 #484 |
| C | FS-24 | 03 | e2e race จริงทางบัตร (Stripe test mode) แทน route mock | FS-22, CORE-76 | — | 🚀 #509 |
| A | PAY-10 | 06 | widget `order.details.before` แจ้ง refund ถูกกัน (Q-P11 = ก owner ตัดสิน 2026-11-21) | PAY-8 (#426) | ✓ | 🚀 #471 |
| A | CORE-80 → CORE-81 | 01 | อีเมลตัวเล็กฝั่ง backend (เฉพาะ customer + affiliate — Q-C13 = ก owner 2026-11-21) → script แปลงอีเมลเก่า (dry-run, ตรวจชน) | CORE-81 ← CORE-80 | — | 🚀 #470 · #475 |
| B | CORE-88 | 01 | ส่ง `typo_tolerance` เฉพาะคำค้น ≥ 3 อักขระ (Q-C15 = ก owner 2026-11-21) | CORE-75 (#465) | — | 🚀 #501 |
| owner | CORE-85 | 01 | `/th/contact` ข้อมูลจริง | **owner ส่งข้อมูลติดต่อ** (ส่งแล้ว 2026-11-23) | ✓ | 🚀 #518 |
| ท้าย | CORE-82 → CORE-83 → CORE-84 | 01 | จับ error ด้วย code ตาม ADR-028 (accepted owner 2026-11-21 — 3 PR ปิดท้ายรอบ; issue upstream: owner ตัดสิน 2026-11-23 ยังไม่เปิด — ADR-028 ภาคผนวก): checkout/payment → account/returns/auth → group buy/flash/affiliate | task หน้าร้านที่แตะ helper เดียวกัน (82 ← CORE-76, PAY-11, PAY-12, PAY-14; 83 ← CORE-79, CORE-82; 84 ← FS-23, GB-27, CORE-83) | ✓ | 🚀 #514 · #517 · #519 |

**owner ตัดสิน 2026-11-21**: Q-P11 = ก, Q-C13 = ก, Q-C14 = อนุมัติ ADR-028, Q-C15 = ก; owner ยืนยัน (2026-11-21 ตาม review #467) ให้ทำ **CORE-87** (หัว facet `/store`) และ **Go-live ข้อ 14** (วัด p95 ของ `POST /store/search` กับ catalog จริง เกิน ~10k สินค้าหรือ p95 > 300ms ต้องมี ADR) Go-live ข้อ 10 (`LC_CTYPE` — เงื่อนไขทางเทคนิคของ CORE-75) owner ยืนยัน 2026-11-21 (`check:go-live` ตรวจ `datctype` ให้ใน OPS-33); PAY-14 owner สั่งเพิ่ม 2026-11-21 (review #468) — เหลือรอเฉพาะข้อมูลติดต่อของ CORE-85; **issue upstream** (session หลักเปิด): js-sdk `FetchError` ไม่เก็บ `code`/`type` (ADR-028)
**owner ตัดสินเพิ่ม (group buy)**: 2026-11-22 GB-29 (review #488 — spec 04 กฎข้อ 54, AC-72); 2026-11-23 GB-30 (งานต่อเนื่องของ #493 กัน DELETE ต้นแบบ — spec 04 กฎข้อ 55; ตัดสินเพิ่มวันเดียวกัน กันเปิดใช้ต้นแบบ `status: "active"` เพราะลูกค้าจะใช้โค้ด `GBT-*` เป็นส่วนลดตรงได้โดยไม่เข้ากลุ่ม — กฎข้อ 56; AC-73, ADR-026 ภาคผนวก 2026-11-23)
**critical path (เงิน/PII ก่อน)**: PR เอกสารรอบ 41 → OPS-33 ∥ EV-23 ∥ EV-25 ∥ PAY-10 ∥ CORE-80 → (#464 merge) CORE-76 → PAY-11 ∥ PAY-12 ∥ PAY-14 ∥ FS-24 → CORE-81 → ที่เหลือ → CORE-82..84 ปิดท้าย
**ไฟล์ร่วม** (ตัวที่ merge ทีหลัง merge `origin/develop` แล้วรอ CI ใหม่):
- `apps/storefront/src/lib/data/cart.ts` + `lib/util/checkout-error.ts`/`insufficient-inventory.ts`: FS-22 → CORE-76 → (PAY-11 ∥ PAY-12 ∥ PAY-14 — PAY-14 แตะ `modules/checkout/components/payment` ด้วย) → CORE-82
- `apps/backend/src/api/middlewares.ts`: GB-25 → GB-26, CORE-80, OPS-34 (ย้าย matcher), EV-23 (middleware/validator ของ route allocate ถ้าลงไฟล์นี้) — เก็บทั้งสองฝั่งเมื่อ conflict (CLAUDE.md)
- `docs/ops/production.md`: CORE-81 (Go-live ข้อ 11), EV-25 (ข้อ 12), OPS-33 (ข้อ 13 + หมายเหตุ OPS-32) — คนละบรรทัด
- `src/admin/components/affiliate/program-form.tsx`: ADM-44 → ADM-46; `src/admin/lib/single-flight.ts`: ADM-46 (EV-24 ใช้อย่างเดียว — ถ้า ADM-46 merge ก่อน EV-24 sync)
- `src/admin/widgets/order-evouchers.tsx`: EV-24 เท่านั้น; `apps/storefront/e2e/admin-table-long-text.spec.ts`: ADM-45
- `modules/layout/components/cart-dropdown` + `templates/nav`: hotfix → CORE-77; `account/@dashboard/orders/page.tsx`: CORE-68 → CORE-78
- `lib/search-client.ts` + `store-refinements`: CORE-75 → CORE-87 ∥ CORE-88; `e2e/flash-sale-fs14.spec.ts`: CORE-75 → CORE-86
- `src/modules/resend/templates.ts`: GB-28; `modules/products/components/product-actions`: FS-23; `group-page/index.tsx`: GB-27
- `src/api/admin/promotions/group-buy-lock.ts` + `integration-tests/http/group-buy-promotion-lock.spec.ts`: GB-25 → GB-26 → GB-29 → GB-30 (ทีละตัว — GB-30 แตก branch หลัง #493 merge)
**คำแนะนำ dispatch**: คลื่น A ทำขนานได้ทันทีหลัง PR เอกสารรอบ 41 merge (จำกัด builder พร้อมกันตามเครื่อง — integration หนัก: OPS-33, EV-23, EV-25, OPS-34; เบา: AF-25/26, GB-27, CORE-79, ADM-43..45, PAY-13);
คลื่น B เริ่มทีละตัวเมื่อ PR ที่อ้าง merge จริง (`gh pr view <n> --json state`); คลื่น C หลัง CORE-76; CORE-85 รอข้อมูลติดต่อจาก owner; CORE-82..84 ทำทีละ PR หลังทุก task หน้าร้านที่แตะ helper error merge

**ปิดรอบ 41 (2026-11-23, เอกสารล้วน — PR นี้)**: ทุก task ของตาราง "Release v0.3.0" (รอบ 40) และ "รอบ 41" ☑ แล้ว (PAY-13 ✕ ปิดโดย hotfix #468) → **เงื่อนไข release v0.3.0 ครบ** — release `develop → main` owner เป็นผู้ทำ ·
planner ปิดรอบหลัง CORE-84 (#519) และ CORE-85 (#518) merge ตามคำสั่ง owner 2026-11-23 · คำตัดสิน owner 2026-11-23 ที่บันทึกใน spec: ไม่ทำ migration ให้ต้นแบบ `GBT-*` ที่ active อยู่ก่อนกฎข้อ 56 (spec 04 — ยังไม่ go-live),
ข้อมูลติดต่อของ CORE-85 มาจาก owner 2026-11-23 (spec 01 กฎข้อ 141), ยังไม่เปิด issue upstream ของ js-sdk `FetchError` (ADR-028 ภาคผนวก — PR #516) ·
แก้ถ้อยคำ spec ให้ตรงโค้ดใน PR นี้ (ไม่ใช่ task): spec 02 กฎข้อ 40 (ข้อความที่ 3 + `toast.warning`), spec 08 กฎ 41a (`maxSize` ถูกเอาออกใน ADM-45), spec 01 กฎข้อ 142 (คำนำหน้า + ชุดอักษร), Q-C15 (code point),
กฎข้อ 140 (ตำแหน่ง `medusa-api-error.ts` + รายการข้อยกเว้น) + ADR-028 ภาคผนวก, กฎข้อ 136b/c (review #489), กฎข้อ 116b (normalize ถูกลบแล้ว), spec 05 กฎ 45(c)(d) + AC-53 (code `AFFILIATE_CODE_RESERVED`), AC-57/AC-58 (−150), spec 04 กฎข้อ 56 (จำกัด Q5 เฉพาะ `status: "active"`),
spec 06 AC-28 (วงเล็บ "ล้มบน develop"), spec 07 เช็กลิสต์ bump ข้อ 16 (ยืนยัน + รายละเอียด) และข้อ 18 ใหม่ (route/job ที่ลบหรือเปลี่ยน status ของ promotion — review #498), ADR-018 ภาคผนวก 2026-11-23 (บทเรียน PAY-10 #471) ·
ไม่มี ADR ใหม่ (ADR-029 ไม่ใช้) · (ณ 2026-11-23 PR เปิดคือ release PR #521 และ PR เอกสารบทเรียน/Q13/Q-P12 — release แล้ว 2026-11-24)

### รอบ 42 (เสนอ — ปิดรอบ 41 2026-11-23; ☐ รอ owner สั่งทำ; **release v0.3.1** — Q-R42 = ก owner 2026-11-23, ไม่บล็อก v0.3.0)
ที่มา: follow-up ของ review/qa/builder #462–#519 ที่ตรวจแล้วว่ายังเป็นจริงบน develop `8d509076` · one task one PR · nit ไฟล์เดียวกันรวมเป็น task hygiene เดียว · เลขกฎ/AC อยู่ในหัวข้อ "Follow-up รอบ 42" ของแต่ละ spec
| คลื่น | Task | spec | งาน | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|---|
| A | CORE-89 | 01 | สรุปขั้น payment ไม่ตัดคำที่ 375px | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| A | CORE-90 | 01 | a11y: ปุ่มสลับฟอร์ม login/register ≥ 44px + testid ไม่ซ้ำ + ลิงก์ไม่ซ้อน `<button>` | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| A | CORE-91 | 01 | dropdown ตะกร้าไม่บอกว่าว่างระหว่างโหลด/ล้ม + ไม่อ่าน cart ซ้ำ + e2e นับเฉพาะ action | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| A | CORE-92 | 01 | overview/orders hygiene + a11y `SearchPagination` ของ `/store` | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| A | CORE-93 | 01 | หัว option ของ collection/category ไม่แสดง `(n)` + chip ป้ายกำกับ | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| A | CORE-94 | 01 | hygiene storefront: prettier/it.each ของ search, cookie ครั้งเดียวใน `cart.ts`, coverage guard ของ metadata, regex `COMPARE` | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | EV-26 | 02 | toast warning ของ "Still backordered" + helper e2e ร่วม + ตัวจัดข้อความ error ร่วม | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | FS-25 | 03 | e2e hygiene flash: helper ร่วม 3 ไฟล์ + PDP `?v_id=` | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | GB-31 | 04 | พิสูจน์ lock ของ AC-63b + guard อ่าน link ครั้งเดียว + test ลำดับ/ended/ขอบเขต + assert code ของ join + `GB_CART_EMPTY` | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | GB-32 | 04 | job หมดเวลาชำระ: เพดานตรวจต่อรอบ 200 (Q26 = ก) + อ่านซ้ำเมื่อ skip เกิน + `query.graph` best-effort + test เร็ว + lint | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | AF-27 | 05 | ลบโหมด grouped ของ `summarizeCommissionEntries` | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | PAY-18 | 06 | `/api/payment-return` failed+5xx → `step=payment`, checkout `cart_id` ≠ cookie, notice ของ cart หายหลังแก้ตะกร้า | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| A | OPS-35 | 07 | redact backtick/JSON escape/`'` + runbook access log และ reset layout | PR เอกสารปิดรอบ 41 | — | ☐ |
| A | ADM-47 | 08 | focus กลับปุ่ม `…` หลังปิดฟอร์มจากเมนูของ partners/payouts/affiliates | PR เอกสารปิดรอบ 41 | ✓ | ☐ |
| B | PAY-16 | 06 | สถานะขั้น payment: notice reset หายเมื่อเปลี่ยนวิธี, guard ref, timeout refresh, radio disabled ระหว่างรอ order | CORE-89 (`payment/index.tsx`) | ✓ | ☐ |
| B | PAY-17 | 06 | ข้อความไทยของ error Stripe ขั้น review + PromptPay poll ไม่ตัดสินระหว่าง finishing | CORE-90 (`promptpay-payment/index.tsx`) | ✓ | ☐ |
| B | ADM-48 | 08 | Enter ค้างบน Save ไม่เปิดฟอร์มใหม่ + nit e2e/static ของ #513 | ADM-47 (ไฟล์ตาราง/คืน focus) | ✓ | ☐ |
| C | CORE-95 | 01 | (Q-C16 = ก owner 2026-11-23) จ่ายบัตรแล้ว session หมด → notice "ได้รับชำระเงินแล้ว…" บนหน้า login แล้วไปหน้า orders | PAY-17 (`payment-button/index.tsx`) | ✓ | ☐ |
| C | PAY-19 | 06 | (Q-P12 = ข owner 2026-11-23) PromptPay จำผล refunded ต่อ cart จาก payment collection ของ Medusa: reload/Back ยังเห็น notice คืนเงิน + ลิงก์ตะกร้าแทนปุ่มจ่าย | PAY-17 (`promptpay-payment/index.tsx`, `promptpay-finish.ts`) | ✓ | ☐ |

**ไฟล์ร่วม** (ตัวที่ merge ทีหลัง merge `origin/develop` แล้วรอ CI ใหม่): `modules/checkout/components/payment/index.tsx` CORE-89 → PAY-16 · `promptpay-payment/index.tsx` + `promptpay-finish.ts` CORE-90 → PAY-17 → PAY-19 · checkout page PAY-18 ↔ PAY-19 (ถ้า PAY-19 ต้องเพิ่ม field — ตัวหลัง sync) ·
`payment-button/index.tsx` PAY-17 → CORE-95 (CORE-94 แตะเฉพาะ test ที่อ่านไฟล์นี้ — ถ้า PAY-17/CORE-95 ย้ายบรรทัด `placeManual` ให้ CORE-94 sync) · `lib/data/customer.ts` CORE-95 (server action login) · ไฟล์ตาราง admin `partners-section.tsx`/`payouts-table.tsx`/`affiliates-table.tsx` ADM-47 → ADM-48 ·
`lib/data/cart.ts` CORE-94 เท่านั้น · `docs/ops/production.md` OPS-35 เท่านั้น · `group-buy-lock.ts` GB-31 เท่านั้น; `group-buy-deadline.ts`/`membership-payment.ts` GB-32 เท่านั้น
**คำแนะนำ dispatch**: คลื่น A ขนานได้ทันทีหลัง PR นี้ merge และ owner สั่ง (integration หนัก: GB-31, GB-32, OPS-35 — จำกัดพร้อมกันตามเครื่อง; เบา: AF-27, EV-26, FS-25, CORE-94); คลื่น B เริ่มเมื่อ dependency merge จริง; คลื่น C (CORE-95, PAY-19 — ขนานกันได้ คนละไฟล์) หลัง PAY-17 merge
**ไม่ทำ/backlog (พร้อมเหตุผล — ตรวจบน develop `8d509076`)**:
- (#491) `%`/`_` ของ `q` ใน route อื่น — route ของเราที่รับ `q` มีแค่ affiliates (แก้แล้ว ADM-43); ที่เหลือคือ route core ของ Medusa (`/admin/products` ของ product picker) → ไม่ patch
- (qa #519) ข้อความของ `GB_CAMPAIGN_SINGLE_PRODUCT_REQUIRED` ขึ้นต้นด้วยชื่อ code — `SINGLE_PRODUCT_MESSAGE` ใช้ร่วมกับ zod validator ของ admin ที่ไม่มี field `code` (prefix คือทางเดียวที่ admin/API client เห็น code) → คงไว้
- (PAY-12 #481) `pending-add-to-cart-fields` ใส่ `return_to` ลง hidden input ตรง — React escape attribute และ server action ตรวจซ้ำด้วย `readReturnTo` (CORE-14) → ไม่มีช่อง XSS/open redirect; `redirect_status=failed` ส่ง `client_secret` ต่อ (พฤติกรรมเดิมของ starter/Stripe redirect)
- (review #497 nit 2) `.medusa` ถูก exclude จาก typecheck → `query.graph` แบบ type-safe ไม่ถูกตรวจในเครื่อง; TS2531 6 จุดใน test ที่ใช้ `any` → backlog (CI ไม่มี `.medusa/types` อยู่แล้ว)
- (review #510) "ยืด" อาจชนอักษรใน prefix อื่น (ทฤษฎี — unit ของ CORE-86 ตรวจ trigram ร่วมแล้ว) · trigram check ซ้ำใน test ที่ 3 → ไม่ทำ
- (CORE-80 #470) trim บน `/store/customers` ได้ 400 จาก validator ก่อน middleware, ไม่มี integration reset-password ของ affiliate, draft order สร้าง customer `has_account=false` + อีเมลบน cart/order ไม่ normalize → นอก Q-C13 (ยอมรับ)
- (CORE-81 #475) script ไม่แบ่งหน้า/เขียนทีละแถว — ใช้ครั้งเดียวตอน go-live (ยอมรับ)
- (PAY-9 review) เทียบยอดคืนกับ `payment.amount` ไม่ใช่ยอด captured — ใช้ automatic capture เท่านั้น (spec 06 Q8) → ทบทวนเมื่อเปิด manual/partial capture
- (EV-21 D1) คลิกที่สองของ dblclick ในตาราง pools ถูกข้าม (ผลข้างเคียงที่ตั้งใจของกันกดซ้ำ) · (ADM-46 nit) Cancel กดได้ระหว่าง hold (ปิดซ้ำไม่มีผล) · (ADM-43 qa) พิมพ์คำค้นแล้วสลับแท็บภายใน debounce คำค้นหาย (edge)
- (FS-23 review) ปุ่มเพิ่มตะกร้ากดได้อีกครั้งก่อนสิทธิ์โหลดใหม่ (backend กันด้วย hook ตอน complete + FS-21 เตือนในตะกร้า) · ส่ง variant ทุก line ไปตรวจสิทธิ์ (ชุดละ 24 ตาม FS-20)
- (qa #514) e2e หน้า `/account/orders/:id/pay` mock ที่ server action (code ของ `createPaymentSession` คุมด้วย unit `core-82-medusa-fetch` + integration) · (review #517) `return-location.unit.spec.ts:130` pin code ซ้ำกับ contract ฝั่ง storefront (ตั้งใจ — สองฝั่งคุมกันเอง)
- (#466/#468 nits) timeout 15s ใน `core-72:169`, `expect.poll` ชั้นนอก 30s ไม่มีผล, test `/th` ไม่ red ก่อนแก้ — test ผ่านและเสถียรแล้ว ไม่แตะ · (review #509) ลูกค้า/สินค้าของ e2e ไม่ถูกลบ (DB ของ CI ใช้ครั้งเดียว)
- upstream/Medusa ไม่แก้: tooltip `TruncatedCell` ค้าง/บังแถว (qa #507, #421), คลิกนอก Drawer ครั้งแรกหลัง "Continue editing" (qa #499 O-2), ⌘/Ctrl+Enter ใน segment ของ `DatePicker` (qa #499 O-3), วินาทีของ `starts_at` ที่สร้างผ่าน API (qa #499 O-4)
- (followups รอบ 13–39 ที่ไม่ได้ระบุในรอบนี้) คงอยู่ในหัวข้อ "follow-up ที่รอ planner รอบถัดไป (ปิดรอบ 30/31–39)" ท้ายไฟล์ตามเดิม — owner ยังไม่สั่ง
**คำถาม owner (รอบ 42)**: ตัดสินแล้ว 2026-11-23 — Q-R42 = ก, spec 04 Q26 = ก (เพดาน 200), spec 01 Q-C16 = ก (CORE-95), spec 06 Q-P12 = **ข ทำ** (PAY-19 — owner ไม่เลือก Recommended ก), spec 08 Q13 = ก (ข้อยกเว้น testid ที่ 4 — ADR-018 ภาคผนวก 2026-11-23 (2) + `CLAUDE.md`; ไม่มี task) · **ไม่มีคำถามค้าง**
- ~~**Q-R42**~~ **ตัดสินแล้ว (owner 2026-11-23) = (ก)** release v0.3.0 ตอนนี้ รอบ 42 ไป v0.3.1 — คำถามเดิม: รอบ 42 อยู่ใน release ไหน: (ก) **[Recommended]** release v0.3.0 ตามที่เป็น (เงื่อนไขครบแล้ว) แล้ว go-live; รอบ 42 เป็น release ถัดไป (v0.3.1) — ไม่มีข้อใดกระทบเงิน/ความปลอดภัย (เงินถูกกันที่ backend แล้ว) และไม่ให้ go-live ช้าเพื่อ hygiene;
  (ข) รวมรอบ 42 ใน v0.3.0 ก่อน release — go-live ช้าออกไปตามจำนวน task (17 PR); (ค) ทำเฉพาะข้อที่ลูกค้าเห็น (CORE-89..93, PAY-16..18, ADM-47..48) ก่อน v0.3.0 ที่เหลือไป v0.3.1

## Backlog หลัง v1.0 (owner ตัดสินเลื่อน — ไม่มี AC จนกว่าจะกลับมาทำ)
- **CORE-14e** nonce กันฟอร์ม no-JS ส่งซ้ำ (owner Q-F7 2026-10-27 — กรณี qty สองเท่า; กรณี cart ค้าง 2 ใบ planner รวมเข้า) — spec 01 Open questions รอบ 9
- **OPS-3b** rate limiting (owner Q-O1 2026-10-27) — spec 07 AC-22, ข้อเสนอเดิมใน Q-O1
- **OPS-3c** error tracking Sentry (owner Q-O2 2026-10-27) — spec 07 AC-23, ข้อเสนอเดิมใน Q-O2
- **AF-11** reconcile entry ที่ approve แล้วของ order ที่ยกเลิกแต่ไม่มี reversal (owner Q15 2026-10-27) · dedupe `/affiliate/products` ใน SQL เมื่อแคตตาล็อกใหญ่ (planner, review #122) ·
  entry `pending` ยอดสุทธิ 0 ของ order ที่ยกเลิกค้างและถูกสแกนทุกวัน (planner รอบ 11, review #146)
- **OPS-19** staging load test: burst 500 rps × 60s จริง + p95 < 300ms เป็น gate (owner 2026-11-03, ย้ายจาก AC-2 ของ OPS-4) — spec 07 AC-30; ต้องมี ADR staging ก่อน (infra ใหม่)
- **FS-9** ใส่ exclusivity rule ให้ automatic promotion ใหม่อัตโนมัติ (owner 2026-10-27: ไม่ทำใน v1 — admin กด Save ใน widget ของ FS-5 เอง) — spec 03 AC-15 (ยกเลิก)

- **resolve-product-ids แบ่งหน้า** `query.graph` ของ option กลางที่ผูกหลายสินค้า (planner รอบ 13, review #200) — spec 01 รอบ 13 "ไม่ทำ/ยอมรับ"; ทำเมื่อ option เดียวผูกสินค้าหลักร้อยจริง

## รอบ 42 — ผลจริง (ปิดรอบ 2026-11-24 → release v0.3.1)

ย้ายจาก `docs/ROADMAP.md` ตอนปิดรอบ 42 (develop `599009b6`) · ฉบับเสนอ (19 task) อยู่หัวข้อ "รอบ 42" ด้านบน · เลขกฎ/AC อยู่ในหัวข้อ "Follow-up รอบ 42" ของแต่ละ spec

| คลื่น | Task | spec | งาน (สั้น) | Depends | สถานะ |
|---|---|---|---|---|---|
| A | CORE-89 | 01 | สรุปขั้น payment ไม่ตัดคำที่ 375px | — | ☑ #524 |
| A | CORE-90 | 01 | a11y ปุ่มสลับ login/register ≥ 44px + testid ไม่ซ้ำ | — | ☑ #525 |
| A | CORE-91 | 01 | dropdown ตะกร้าไม่บอกว่าว่างระหว่างโหลด/ล้ม | — | ☑ #539 |
| A | CORE-92 | 01 | overview/orders hygiene + a11y `SearchPagination` | — | ☑ #535 |
| A | CORE-93 | 01 | chip ป้ายกำกับบน `/store` + หัว `OptionsPicker` ไม่แสดง `(n)` (Q-C17 = ก) | — | ☑ #533 |
| A | CORE-94 | 01 | hygiene storefront (search, `cart.ts`, metadata, `COMPARE`) | — | ☑ #530 |
| A | EV-26 | 02 | toast "Still backordered" + helper e2e/ข้อความ error ร่วม | — | ☑ #527 |
| A | FS-25 | 03 | e2e hygiene flash: helper ร่วม + PDP `?v_id=` | — | ☑ #531 |
| A | GB-31 | 04 | พิสูจน์ lock AC-63b + guard อ่าน link ครั้งเดียว + test | — | ☑ #529 |
| A | GB-32 | 04 | job หมดเวลาชำระ: เพดาน 200 ต่อรอบ (Q26 = ก) | — | ☑ #534 |
| A | AF-27 | 05 | ลบโหมด grouped ของ `summarizeCommissionEntries` | — | ☑ #528 |
| A | PAY-18 | 06 | `/api/payment-return` failed+5xx → `step=payment` + notice ตะกร้า | — | ☑ #532 |
| A | OPS-35 | 07 | redact backtick/JSON escape/`'` + runbook | — | ☑ #536 |
| A | ADM-47 | 08 | focus กลับปุ่ม `…` หลังปิดฟอร์มจากเมนู | — | ☑ #526 |
| B | PAY-16 | 06 | สถานะขั้น payment: notice/guard/timeout/radio | CORE-89 | ☑ #541 |
| B | PAY-17 | 06 | ข้อความไทยของ error Stripe ขั้น review + PromptPay poll | CORE-90 | ☑ #540 |
| B | ADM-48 | 08 | Enter ค้างบน Save ไม่เปิดฟอร์มใหม่ + nit #513 | ADM-47 | ☑ #542 |
| C | CORE-95 | 01 | จ่ายบัตรแล้ว session หมด → notice บนหน้า login แล้วไป orders (Q-C16 = ก) | PAY-17 | ☑ #546 |
| C | PAY-19 | 06 | PromptPay คืนเงินครบ: notice + ลิงก์ตะกร้าแทนปุ่มจ่าย (Q-P13 = ก) | PAY-17, CORE-95 | ☑ #548 |
| D | PAY-20 | 06 | job ตรวจ refund ล้ม/ค้าง → alert `OPS_ALERT_EMAIL` (ADR-029 ก) | ADR-029 | ☑ #550 |
| D | PAY-21 | 06 | webhook `refund.failed`/`refund.updated` → alert (ADR-029 ข) | PAY-20 | ☑ #551 |

- merge train: #537 (CORE-89, CORE-90, ADM-47, EV-26, AF-27, GB-31, CORE-94, PAY-18) · #538 (CORE-93, GB-32, CORE-92, OPS-35) · #543 (FS-25, CORE-91) ·
  #544 (PAY-17, ADM-48) · #545 (PAY-16) · merge ตรง: CORE-95 #546, PAY-19 #548, PAY-20 #550, PAY-21 #551 · เอกสาร: #547 (ROADMAP แบบสั้น + `history.md`), #549 (ADR-029)
- จาก 19 task ที่เสนอ เพิ่ม PAY-20/21 (owner Q-P17 = ทำใน v0.3.1 → ADR-029 accepted ก+ข 2026-11-24)
- คำตัดสิน owner: 2026-11-23 Q-R42 = ก, spec 04 Q26 = ก, spec 01 Q-C16 = ก, spec 06 Q-P12 = ข, spec 08 Q13 = ก ·
  2026-11-24 spec 01 Q-C17 = ก, spec 06 Q-P13 = ก, Q-P14 = ข, Q-P15 (secret `E2E_PROMPTPAY_REFUND_EMAIL`), Q-P16, Q-P17, Q-P18 = ก+ข, Q-P19 = ก, Q-P20 = ไม่เปิด issue
- session หลักตัดสิน 2026-11-24 (PAY-19 D-2): spec 06 กฎข้อ 21(e) มาก่อนกฎข้อ 127 ของ spec 01 เฉพาะกรณี `refundedWithoutSession` (บันทึกในกฎข้อ 127 แล้ว)
- ข้อเท็จจริงที่พบ (Stripe test mode 2026-11-24): refund พร้อมเพย์เป็น `requires_action` + Stripe ส่งอีเมลขอบัญชีรับเงินคืน — บัญชีที่ยังไม่ยื่น account application ส่งได้เฉพาะอีเมลของบัญชี → Go-live ข้อ 16
- ปิดรอบ 42 (PR เอกสารนี้) แก้ถ้อยคำ spec ให้ตรงโค้ด (ไม่ใช่ task): spec 01 กฎข้อ 127 (ข้อยกเว้น D-2), 145 (`sm`), 151e (`PAYMENT_ALREADY_COMPLETED`), ตาราง "What Medusa gives" รอบ 42 (`Button` ไม่ใช่ของ `@medusajs/ui`),
  ~~Q-C17~~; spec 05 แถว/กฎ 49 (flag ลบใน AF-27); spec 06 ~~Q-P17~~, Q1 (account application); spec 07 ข้อ 9 (`OPS_ALERT_EMAIL`), กฎ 17c/17d รอบ 42; spec 08 AC-52 (Mark as paid);
  Status ของหัวข้อรอบ 42 ทุก spec = done; `docs/ops/production.md` Go-live ข้อ 16

**ไม่ทำ/backlog จาก follow-up รอบ 42 (ตรวจบน develop `599009b6` — พร้อมเหตุผล)**:
- (CORE-90 #525) e2e `affiliate-last-click` เกิน 30s ตอนเครื่อง load สูง (ผ่านเดี่ยว 23.4s) · (review #487/#539) `core-50` ที่ 1280 ล้มบน macOS เพราะ font — CI Linux ผ่าน → เฝ้าดู CI
- (qa #526, #542, builder ADM-48) Escape ระหว่าง animation เปิด FocusModal/Drawer, toast "… created" บังปุ่ม Save ที่ 1280, Escape ภายใน ~1s หลังสร้าง — upstream Radix/Medusa (แนวเดียวกับ spec 08 Q11)
- (review #526) e2e `admin-row-menu-return-focus` ไม่ลบข้อมูลที่สร้าง · (re-review #548) รหัสผ่านลูกค้า test เดาได้ — DB ของ CI ใช้ครั้งเดียว (แบบ review #509)
- (review #527) static ev-26 ไม่จับนิยามด้วย `let`, `e2e/support/evoucher.ts` ไม่ตรง prettier (เดิม) — ครอบรูปที่ใช้จริงแล้ว; จัด prettier เมื่อมีงานแตะไฟล์
- (CORE-93 #533) ลบ `OptionsPicker` ที่ไม่มีหน้าไหนแสดง — owner Q-C17 = ก เพิ่งให้แก้ที่ component และคง `hideOptionsPicker`; ทบทวนเมื่อ bump starter หรือ owner สั่ง
- (qa/review #532) ใส่/ลบโค้ดส่วนลดไม่ล้าง `cart-error-notice` — กฎข้อ 20c ของ spec 06 นับเฉพาะการแก้รายการ; ผลกระทบต่ำ
- (review #546) URL ที่มีทั้ง `notice` + `add_variant` ข้าม pending add เงียบ · (qa #546) `?notice=payment_received&notice=x` แสดง notice — ข้อความคงที่ ไม่มีผลความปลอดภัย (ยอมรับ)
- (PAY-19) e2e PAY-11/15 แบบ Stripe จริงหลัง refresh — AC-32 ของ PAY-19 พิสูจน์กลไกเดียวกันด้วย Stripe จริงแล้ว; ข้อความเฉพาะเหตุขึ้นกับ spec 06 Q-P22
- (re-review #548) `CONTACT_SELECTORS` ไม่รวม `billing-email-input`/`shipping-contact-email` — กันไว้แล้วด้วยการซ่อนกล่อง
- (review #528) `affiliate/service.ts` คืน `amount: Number(r.amount)` (เดิม) — ยังไม่มีผู้บวกต่อ; มีเมื่อไรต้องใช้ `MathBN` (CLAUDE.md)
- (PAY-21 #551) ตัวคูณสกุลเงินแบบ Stripe (ISK/HUF) — ร้านรับ THB อย่างเดียว · (review #536) escape ≥ 4 ชั้นไม่ redact — ยอมรับ (OPS-36 ระบุ ≤ 3 ชั้น)
- (review #540) `expired_card` จัดผิดกลุ่ม — ตรวจแล้วอยู่แขนงบัตรถูกปฏิเสธ (`stripe-error.ts:25`) ปิด · (review #549) AC-33a/ขนาด PAY-20 — จัดการใน #550 แล้ว
- (review #534) spec 04 AC-75 ผล red/green ยาวแทรกหน้า AC — คงไว้ (เป็นหลักฐาน)
- บทเรียนกระบวนการ (เช่น `test:integration:http -- <path>` ไม่กรองไฟล์, mock RadioGroup ทั้งก้อน, คิว server action ของ Next 16, retry แถว failure ของ Notification module) → session หลักนำไป `CLAUDE.md` (ไม่ใช่ task)

## รอบ 44–51 (ย้ายจาก ROADMAP ตอนปิดรอบ 51, 2026-11-30 → 🚀 release v0.4.0 #603 `e28133a7` 2026-11-30 — ☑ ในหัวข้อนี้ทั้งหมด = 🚀 v0.4.0)

ย้ายจาก `docs/ROADMAP.md` (develop `eebc0497`) — คัดลอกตรงทุกตัวอักษร (ลดระดับหัวข้อ `##` → `###` เท่านั้น) · สัญลักษณ์ ณ วันย้าย: ทุก task ☑ (ยังไม่ release — v0.4.0 #603 รอ owner) ·
แถว R51-close = PR ปิดรอบนี้ · OPS-42/43 และ CORE-101 (งาน CI ADR-037) ยังทำอยู่ — สถานะปัจจุบันดู ROADMAP หัวข้อ "งาน CI ต่อจากรอบ 51" (ย้ายมาหัวข้อ "รอบ 52–53" ของไฟล์นี้แล้ว 2026-12-01 — 🚀 v0.4.1) ·
backlog ของรอบ 48–51 ที่ยังไม่มี task คัดลอกไว้ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0"

### ปิดรอบ 51 (2026-11-30)
- merge ครบ — ชุดแรก: PAY-26 #640, SFUI-24b #641, SFUI-24a #642, SFUI-24c #643 · ชุด B: ADM-51 #646, FS-27 #647, SFUI-24d #648, SFUI-25b #649, AF-28 #650,
  SFUI-25a #651, PAY-28 #652, PAY-27a #656, PAY-27b #657, FS-28 #658 · SEC-1 #660 · เอกสาร #639 (รอบ 51, ADR-035), #644 (ชุด B, ADR-036), #654 (PAY-27), #661 (ADR-037) · train #653, #655, #659
- qa: ทุก task ที่มี UI มี `docs/evidence/r51/<TASK>/REPORT.md` — ไม่พบ defect; ข้อสังเกตที่ยังจริงอยู่ใน backlog ของ ROADMAP
- PR ปิดรอบแก้: เลข PR ของ AC รอบ 51 ใน spec 01/03/05/06/08/09, Status ของหัวข้อรอบ 51 = done (ยกเว้น spec 01 "รอบ 51 CI" และ spec 07 "รอบ 51 (CI)" ที่ยังทำอยู่),
  แถว SFUI-24b ใน spec 01, ROADMAP go-live ข้อ 1–17 (AF-28 #650), body ของ #603 (session หลัก)

### รอบ 51 — แก้ข้อค้นพบจากทดสอบด้วยมือก่อน v0.4.0 (spec 01 "Follow-up รอบ 51", spec 09 "ส่วนเก็บตกทดสอบด้วยมือ (รอบ 51)", ADR-035 accepted 2026-11-29)

ที่มา: ทดสอบ flow ลูกค้าบน browser จริง (`615b9cde`) — owner 2026-11-29 สั่งแก้ทั้งหมดก่อน release · **#603 พักจนรอบนี้ merge ครบ** · กฎ/AC/คำถามอยู่ใน spec

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| PAY-26 | 01 | (B1) พร้อมเพย์ 500 หลังจ่ายบัตร + แก้ที่อยู่ — provider subclass ใช้ Stripe customer เดียว (ADR-035) | PR เอกสารรอบ 51 | ✓ | ☑ #640 |
| SFUI-24a | 01 | (B2) `CartTotals` ตัวเดียวทุกหน้า (รวม order details) ป้ายใหม่ บวกลงตัว ภาษีเฉพาะที่ต้องบวกเพิ่ม | PR เอกสารรอบ 51 | ✓ | ☑ #642 |
| SFUI-24c | 01 | (B2) แถว = ราคาต่อชิ้น × จำนวน, ขีดฆ่าเฉพาะลดอัตโนมัติ/sale, รายการโค้ดเฉพาะของลูกค้า | SFUI-24a | ✓ | ☑ #643 |
| SFUI-24b | 09 | (B3 + B4) กล่องทักทายที่อยู่ไม่เยื้อง + ตัวกรองไม่มี "Default option" | PR เอกสารรอบ 51 | ✓ | ☑ #641 |
| FS-27 | 03 | (ชุด B #1 เงิน) complete ปฏิเสธ `PROMOTION_ENDED` เมื่อ promotion/campaign ไม่ active (Q-R51-4 = ก) | PR เอกสารชุด B | — |☑ #647 |
| FS-28 | 03 | (ชุด B #1) ข้อความไทย + ให้ Medusa คำนวณ cart ใหม่เมื่อ flash หมด (Q-R51-5 = ก) | FS-27, PAY-28, PAY-27 | ✓ | ☑ #658 |
| AF-28 | 05 | (ชุด B #2) ลิงก์ Profile แบบ `share_url`, Dockerfile ล้มเมื่อไม่ตั้ง `NEXT_PUBLIC_BASE_URL`, production.md + go-live ข้อ 17 | PR เอกสารชุด B | ✓ |☑ #650 |
| PAY-27 | 06 | (ชุด B #3) ยอดเปลี่ยนระหว่างแสดง QR → สร้าง QR พร้อมเพย์ใหม่อัตโนมัติ + ข้อความ (Q-R51-6 = ค); บัตร/อื่นๆ → notice + ลิงก์ | PAY-28 | ✓ | ☑ #656 #657 |
| PAY-28 | 06 | (ชุด B เงิน, ADR-036) guard แก้ cart เมื่อ PI ชำระแล้ว → 409 ไม่ลบ session (กัน orphan ของ FS-28/PAY-27) | PR เอกสารชุด B | ✓ |☑ #652 |
| SFUI-25a | 09 | (ชุด B #4, 11, 12, 14) กล่องมีคำถาม, Enter ค้นหา, จำนวน /g ตาม limit, หัว/เมนู portal ที่ 390 | PR เอกสารชุด B | ✓ |☑ #651 |
| SFUI-25b | 09 | (ชุด B #5, 7) หัว order details ไม่ตัดคำ, ฟอร์มคืนสินค้า, แสดงคำขอคืน (Q-R51-7 = ก) | SFUI-24a | ✓ |☑ #649 |
| SFUI-24d | 01 | (ชุด B #6, 8) หัวข้อโค้ดส่วนลด 14px + หน้าจ่าย order ซื้อกลุ่มใช้แถว/`CartTotals` | SFUI-24c (#643) | ✓ |☑ #648 |
| ADM-51 | 08 | (ชุด B #9) icon sidebar `Gift`/`Link`/`UserGroup` — ไม่ซ้ำเมนู Medusa ไม่ใช่สีเต็ม | PR เอกสารชุด B | ✓ |☑ #646 |
| SEC-1 | — | (ปิดรอบ, owner อนุมัติ 2026-11-29) Stripe secret key ไม่ลง trace/call log ของ e2e — เรียก Stripe ผ่าน `stripeApi` (Node `fetch`) ใน `e2e/support/stripe-api.ts` ที่เดียว + unit guard | — | — | ☑ #660 |
| R51-close | 01, 03, 05, 06, 08, 09 | ปิดรอบ: ติ๊ก AC, ย้ายตารางรอบ 44–51 ไป history, go-live ข้อ 1–17, อัปเดต body #603 | ทุกตัวข้างบน | — | ☐ |
| OPS-42 | 07 | (CI, ADR-037) shard `storefront-e2e` 4 ชุด + job รวมชื่อเดิม + ตรวจ webhook Stripe ที่ job รวม | PR เอกสาร OPS-CI | — | ☐ |
| OPS-43 | 07 | (CI, ADR-037) `retries` 1 เฉพาะ CI + trace `retain-on-failure` + รายชื่อ flaky ใน job summary | OPS-42 | — | ☐ |
| CORE-101 | 01 | (CI) หาสาเหตุ/แก้ flaky `core-14g` AC-120 (cookie cart หายหลัง action) ไม่พึ่ง retry | PR เอกสาร OPS-CI | — | ☐ |

- ลำดับ: PAY-26 ∥ 24a ∥ 24b → 24c (หลัง 24a) → ปิดรอบ · merge: PAY-26 → 24a → 24c → 24b · ทุก task ผ่าน qa (`docs/evidence/r51/<TASK>/`)
- dependency ใหม่: `@medusajs/payment-stripe` 2.22.1 (PAY-26 — ADR-035 ข้อ 4) · ไฟล์ร่วม: e2e totals/แถว + `sfui-baseline.json` 24a → 24c
- ขั้น 0 (ขนาน): qa ลอง flow ที่ยังไม่ทดสอบ (ซื้อกลุ่ม, บัตรกำนัล, ค้นหา, affiliate, admin, พร้อมเพย์ลูกค้าใหม่, คืนสินค้า) — เจอเพิ่มรวมรอบนี้
- **ชุด B** (qa exploratory 2026-11-29 — owner สั่งแก้ก่อน v0.4.0): PAY-28 → PAY-27 → FS-28 (FS-28 รอ FS-27 ด้วย) · 24c → 24d · 24a → 25b · FS-27, PAY-28, AF-28, 25a, ADM-51 ∥ ทุกตัว
- ไฟล์ร่วมชุด B: `payment-button/index.tsx` PAY-27 → FS-28 · `checkout-error.ts` PAY-28 → FS-28 · `discount-code` 24c → 24d (PAY-27/28 ไม่แตะ) · `order-details-template.tsx` 24a → 25b · `sfui-baseline.json` ตัวหลัง sync · ไม่มี dependency ใหม่
- PAY-27 (2026-11-29): redirect review→payment (กฎ 127) ย้ายไป client; #652 เพิ่ม `requires_more` (กฎ 30f) · `digital-checkout.ts`/`payment-session.ts` PAY-28 → PAY-27
- backlog (owner 2026-11-29 ไม่ทำรอบนี้): ข้อ 10 "no limit" ของ dashboard · ข้อ 13 Next prefetch 404
- หลัง merge: restart server ทดสอบของ owner (backend ด้วย) → ลอง flow ซ้ำ → อัปเดต #603 → owner merge/tag v0.4.0
- **CI** (owner 2026-11-29 — ทำทันที ไม่รอ release; ADR-037 accepted): OPS-42 → OPS-43 · CORE-101 ∥ · ไม่อยู่ใน Depends ของ R51-close ไม่บล็อก #603 ·
  `ci.yml` OPS-42 → OPS-43 (→ OPS-37) · CLAUDE.md ข้อ 6/หัวข้อ merge: session หลักแก้หลัง OPS-43 merge (ADR-037)

### รอบ 44 — storefront เป็น shadcn/ui (spec 09, ADR-030) (☑ merge ครบ 2026-11-26: #565 docs → #566…#581)

ที่มา: owner 2026-11-26 — แทนชั้น UI ของ Medusa ใน storefront ทั้ง 4 ชั้น, อัป Tailwind v4 ก่อน, หน้าตาเปลี่ยนได้แต่คงสี brand (ADR-008) ·
ADR-030 accepted 2026-11-26 · **stack** (owner อนุญาต 2026-11-26 — ข้อยกเว้นของ "ห้ามแตก branch จาก PR ที่ยังไม่ merge" เฉพาะชุด SFUI): แต่ละ task แตก branch ต่อจาก branch
ของ Depends (เริ่มจาก `docs/SFUI-shadcn-adr-spec`) ไม่ต้องรอ merge → เปิด PR ทั้งชุดตอนท้าย (base = `develop`) → merge ตามลำดับ · แต่ละไฟล์มี task เจ้าของเดียว (ตาราง Tasks ของ spec 09) · admin ไม่กระทบ

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-1a | 09 | Tailwind v4 (CSS-first `@theme`) + ชั้นเข้ากันได้ `legacy-medusa.css` + ถอด preset/`tailwindcss-radix`/`autoprefixer` + test ฟอนต์/brand ใหม่ + baseline testid/ข้อความไทย + guard `PENDING` + e2e 390px | branch เอกสารรอบ 44 (stack; PR เอกสาร merge ลำดับแรก) | ✓ | ☑ #566 |
| SFUI-1b | 09 | `shadcn init -b radix` (`components.json`, `@/*`, `cn`, token neutral, `--primary`/`--ring` → brand) | SFUI-1a | — | ☑ #567 |
| SFUI-2 | 09 | shadcn button/input/label/badge/table/checkbox/radio-group + shim ส่งต่อ (`isLoading`) | SFUI-1b | ✓ | ☑ #568 |
| SFUI-3a | 09 | modal ที่อยู่ → `Dialog` (ลบ `common/modal`) | SFUI-2 | ✓ | ☑ #569 |
| SFUI-3b | 09 | side menu / search drawer / mobile actions → `Sheet` | SFUI-2 | ✓ | ☑ #571 |
| SFUI-3c | 09 | cart dropdown → `Popover`, country/address select → `Select`, account-info → `Collapsible` | SFUI-2 | ✓ | ☑ #570 |
| SFUI-3d | 09 | ขั้นชำระเงิน → `RadioGroup` + unit 5 ไฟล์เลิก mock headlessui | SFUI-2 | ✓ | ☑ #572 |
| SFUI-3e | 09 | ตัวเลือกจัดส่ง → `RadioGroup` (order-pay ย้ายไป 3d) | SFUI-3d | ✓ | ☑ #573 |
| SFUI-4 | 09 | accordion/slider ของ store + แท็บ PDP → shadcn `Accordion`/`Slider` | SFUI-2 | ✓ | ☑ #574 |
| SFUI-5a | 09 | ย้าย class/icon/import: common + layout + หน้าคงที่ | SFUI-2 | ✓ | ☑ #575 |
| SFUI-5b | 09 | ย้าย class/icon/import: catalog (products/store/home/categories/collections/search) | SFUI-2 | ✓ | ☑ #576 |
| SFUI-5c | 09 | ย้าย class/icon/import: checkout + cart + returns | SFUI-2 | ✓ | ☑ #577 |
| SFUI-5d | 09 | ย้าย class/icon/import: account + order | SFUI-2 | ✓ | ☑ #578 |
| SFUI-5e | 09 | ย้าย class/icon/import: group buy + affiliate + evoucher | SFUI-2 | ✓ | ☑ #579 |
| SFUI-6 | 09 | ลบ shim/radio/ชั้นเข้ากันได้/dependency เก่า, guard ว่าง, CLAUDE.md Stack | SFUI-1a..5e ทั้งหมด | ✓ | ☑ #580 |
| SFUI-7 | 09 | ไฟล์ใน `src/components/ui/` = ผล shadcn CLI ตรงตัว (owner 2026-11-26) — ความสามารถเพิ่มย้ายไป wrapper `src/components/*` + guard hash/`cn` | SFUI-6 | ✓ | ☑ #581 |

- ลำดับตาม Depends: 1a → 1b → 2 → (3a ∥ 3b ∥ 3c ∥ 3d ∥ 4 ∥ 5a..5e; 3e หลัง 3d) → 6 → 7
- ลำดับ merge จริง (stack เรียงเป็นเส้นเดียว, ตามเลข PR): 1a → 1b → 2 → 3a → 3c → 3b → 3d → 3e → 4 → 5a → 5b → 5c → 5d → 5e → 6 → 7
- **ไฟล์ร่วม** (ตัวที่ merge ทีหลัง sync): `e2e/sfui-legacy.unit.spec.ts` (แต่ละ task ลบ key `PENDING` ของตัวเอง) · `package.json`/lockfile แก้เฉพาะ 1a, 1b, 6 · `globals.css` 1a → 1b → 6
- ~~**งด release `develop → main`** ตั้งแต่ SFUI-2 merge จนถึง SFUI-6 merge ยกเว้น hotfix (owner 2026-11-26 — spec 09 Q2)~~ สิ้นสุดแล้ว — SFUI merge ครบ 2026-11-26 · browser ขั้นต่ำของ Tailwind v4 owner ยอมรับ (Q1 — ยังมีผล)

### รอบ 45 — เก็บกวาดหลัง SFUI-7 (spec 09 หัวข้อ "ส่วนเก็บกวาดหลัง SFUI-7", กฎ 22–25, AC-20–AC-25) (☑ merge ครบ 2026-11-26: เอกสาร #583 → #584…#590)

ที่มา: owner 2026-11-26 "เก็บต่อเลย" — (1) เลิกใช้ utility ขนาดฟอนต์ของ starter `text-*-regular/semi` 13 ตัว (~217 จุดใน 81 ไฟล์ของ `src/modules` + `src/app` ณ `b2b27ccc`)
แทนด้วย utility มาตรฐานที่ค่าที่ render เท่าเดิม แล้วลบ `@utility` + `cn` ที่ extend (`createCn`/`FONT_SIZE_UTILITIES`) กลับเป็น `export { cn } from "cn"` ตาม ADR-030 ข้อ 3;
(2) แก้ rule floating label ใน `globals.css` ที่จับ `<label>` อื่น (ป้ายตัวเลือก/จำนวนบน PDP ได้ 10px และเลื่อนขึ้น -12px) — **เปลี่ยนหน้าตา PDP (แก้บั๊ก)** · ไม่มี ADR ใหม่ (อยู่ในกรอบ ADR-030) ·
**stack — วิธีเดียวกับรอบ 44** (owner อนุญาต 2026-11-26): 8 และ 9a–9e แตกจาก branch เอกสาร `docs/SFUI2-font-utilities`, 10 แตกจาก branch ที่รวม 8 + 9a..9e → เปิด PR ทั้งชุดตอนท้าย (base = `develop`) → merge ตามลำดับ ·
แต่ละไฟล์มี task เจ้าของเดียว (ตาราง Tasks รอบ 45 ของ spec 09) · admin ไม่กระทบ · ไม่งด release

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-8 | 09 | floating label ผูกเฉพาะ `common/components/input` (`peer-*` แทน rule `input ~ label`); ป้าย PDP ได้ขนาดตาม className (12px/20px) | PR เอกสารรอบ 45 (stack) | ✓ | ☑ #584 |
| SFUI-9a | 09 | แทน `text-*-regular/semi`: common + layout + หน้าคงที่ (ค่าที่ render เท่าเดิม + e2e วัดก่อน/หลัง) | PR เอกสารรอบ 45 (stack) | ✓ | ☑ #585 |
| SFUI-9b | 09 | แทน `text-*-regular/semi`: catalog (products/store/home/categories/collections/search) | PR เอกสารรอบ 45 (stack) | ✓ | ☑ #586 |
| SFUI-9c | 09 | แทน `text-*-regular/semi`: checkout + cart + returns | PR เอกสารรอบ 45 (stack) | ✓ | ☑ #587 |
| SFUI-9d | 09 | แทน `text-*-regular/semi`: account + order | PR เอกสารรอบ 45 (stack) | ✓ | ☑ #588 |
| SFUI-9e | 09 | แทน `text-*-regular/semi`: group buy + affiliate + evoucher | PR เอกสารรอบ 45 (stack) | ✓ | ☑ #589 |
| SFUI-10 | 09 | ลบ `@utility` 13 ตัว, `cn` = `export { cn } from "cn"`, ปรับ test + guard static กัน token กลับมา | SFUI-8, 9a..9e ทั้งหมด | — | ☑ #590 |

- ลำดับ: (8 ∥ 9a ∥ 9b ∥ 9c ∥ 9d ∥ 9e) → 10
- **ไฟล์ร่วม**: `globals.css` 8 → 10 เท่านั้น · กลุ่มขนานไม่มีไฟล์ร่วม (`option-select.tsx`/`product-actions/index.tsx` เป็นของ 9b; SFUI-8 ไม่แตะ)
- ค่าที่คาดใน e2e ของ 9x/8 วัดที่ commit ที่ branch แตกออกมา (ก่อนแก้) ไม่ใช่คำนวณจากชื่อ class — spec ใหม่ของ 9x ต้องผ่านทั้งก่อนและหลังแก้

### รอบ 46 — หน้า admin ของเราเป็นภาษาไทย (spec 10, ADR-031 accepted 2026-11-26) (☑ merge ครบ 2026-11-27: เอกสาร #593 → #594…#597, #598, AI18N-N1 #599)

ที่มา: owner 2026-11-26 ทาง "ข" — หน้า/widget ใน `src/admin/**` แสดงไทยเมื่อผู้ใช้เลือกไทยใน Settings → Profile ผ่าน i18n ของ Medusa admin ·
"แค่ปรับเพิ่มภาษา" (โหมดอังกฤษเหมือนเดิมทุกตัวอักษร) · task ไม่ย่อยเกินไป (diff เกิน ~400 LOC ได้ — คำแปล/`t()` แบบกลไก) ·
**stack** แบบรอบ 44–45: AI18N-1 แตกจาก `docs/admin-thai-i18n`, AI18N-2..4 แตกจาก branch ของ AI18N-1 → เปิด PR ทั้งชุดตอนท้าย → merge ตามลำดับ · ไม่งด release

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| AI18N-1 | 10 | โครง i18n (4 namespace) + helper `t.ts` + ล็อก `lng=en` ใน e2e admin + guard/parity/unit + prompt ส่วนร่วม + e2e ไทยส่วนร่วม | PR เอกสารรอบ 46 (stack) | ✓ | ☑ #594 |
| AI18N-2 | 10 | แปล group buy + flash sale (`ecom-group-buy`) + e2e ไทย | AI18N-1 (stack) | ✓ | ☑ #595 |
| AI18N-3 | 10 | แปล e-voucher + widget order/variant/refund-blocked (`ecom-evoucher`) + e2e ไทย | AI18N-1 (stack) | ✓ | ☑ #596 |
| AI18N-4 | 10 | แปล affiliate (`ecom-affiliate`) + e2e ไทย; `I18N_PENDING` ว่างทั้งหมด | AI18N-1 (stack) | ✓ | ☑ #597 |

- ลำดับ: 1 → (2 ∥ 3 ∥ 4) · merge จริง 1 → 2 → 3 → 4 (#594 → #597, 2026-11-27) · reviewer APPROVE ทุกตัว, CI เขียว,
  qa ผ่าน AC-1..11 ไม่มี defect (`docs/evidence/admin-i18n/AI18N-{1..4}/REPORT.md`) · nit กฎ 7 แก้ใน PR ปิดรอบ; nit ที่เหลือ (ตัวแปร `t` ซ้อน, camelCase ใน `create-campaign.tsx`, `productStatus.proposed` = "เสนอ", ข้อความ error ของ `evidenceDir`, locator breadcrumb ใน e2e) → AI18N-N1 ☑ #599 (owner สั่ง 2026-11-27; เอกสารบันทึก merge #598)
- **ไฟล์ร่วม**: `src/admin/__tests__/i18n.unit.spec.ts` (แต่ละ task แก้บรรทัด key ของกลุ่มตัวเองใน `I18N_PENDING`) · `medusa-ui.unit.spec.ts` (assertion ของกลุ่มตัวเอง) ·
  `i18n/index.ts`, `e2e/support/admin.ts`, `package.json`/lockfile = AI18N-1 เท่านั้น
- เริ่มได้เมื่อ PR เอกสารรอบ 46 (รวมแก้ CLAUDE.md หัวข้อ Language ตาม ADR-031) พร้อม — stack ไม่ต้องรอ merge · Q1 = ก: ไม่ตั้งไทยเป็นค่าเริ่มต้น (กฎ 15/AC-12 ไม่ทำ)
- จุดเสี่ยงที่ต้องผ่าน (review เอกสาร): ห้ามเรียก `t` ตอนโหลด module (กฎ 4, AC-4c, guard 14f) · jest ใช้ i18next instance แยก ไม่ init instance กลาง (กฎ 16, AC-4b)

### รอบ 47 — แก้ข้อค้นพบจากทดสอบ manual ก่อน release v0.4.0 (☑ merge ครบ 2026-11-27)

ที่มา: owner ทดสอบ manual 2026-11-27 แล้วอนุมัติแก้ · **คำตัดสิน owner 2026-11-27**: ช่องวันที่ใน admin คงเป็น พ.ศ. ตาม Medusa (ไม่แก้ — ไม่มี task)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| AI18N-N2 | 10 | ตัวแบ่งหน้าของ `DataTable` ใน 3 component ของ group buy ยังเป็นอังกฤษ → แปลไทย | — | ✓ | ☑ #600 |
| EV-27 | 02 | กด Create pool แล้วตรวจเงื่อนไข → ไม่ครบแสดงรายการไทย/อังกฤษ + ลิงก์ไปหน้า Medusa แทนฟอร์ม ไม่ยิง POST (กฎข้อ 43, AC-57..59, Q15 = ข) | PR เอกสาร EV-27 (#601) | ✓ | ☑ #602 |

- ∥ ทั้งสองตัว · ไฟล์ร่วมที่อาจชน: `src/admin/i18n/json/{en,th}/*.json` (ตัวหลัง sync เก็บทั้งสองฝั่ง) · backend validation ของ e-voucher คงเดิม
- EV-27 แก้ fixture ของ e2e admin เดิมที่เปิด Create pool (กฎข้อ 43g) — รัน e2e ทุก spec ที่อ้าง widget ก่อน push

### รอบ 48 — ฟอร์ม storefront ใช้หน้าตา default ของ shadcn (spec 09 "ส่วนฟอร์ม", ADR-032 accepted 2026-11-27) (☑ merge ครบ 2026-11-27: เอกสาร #604 → #605…#610)

ที่มา: owner 2026-11-27 ก่อน release v0.4.0 — ทุกฟอร์ม: label เหนือช่อง (เลิก floating label), ข้อความ error, ป้าย `*`, placeholder ตามความเหมาะสม ·
**ตั้งใจเปลี่ยนหน้าตาช่องกรอก** → ยกเว้นกฎ "คง computed style" เฉพาะช่องกรอก (spec 09 กฎ 27) · ~~#603 พักจน merge ครบ~~ เลิกพักแล้ว · ช่องสูง 36px ตาม shadcn ·
จัดวาง (breakpoint มาตรฐาน Tailwind — owner 2026-11-27): < 768px แถวละช่อง, ≥ `md:` 768px คู่ที่สัมพันธ์กันแถวเดียว (กฎ 37, AC-37)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-11a | 09 | `shadcn add field input-group` + `Input`/`NativeSelect`/`Checkbox`/`CountrySelect` เป็น `Field` (label เหนือช่อง, `*`, `useId`) + แก้ e2e ที่ยึด floating label | PR เอกสารรอบ 48 (stack) | ✓ | ☑ #605 |
| SFUI-11b | 09 | error ระดับช่องจาก validation native เป็นไทย (`aria-invalid`/`aria-describedby`, focus ช่องแรก) | SFUI-11a (stack) | ✓ | ☑ #606 |
| SFUI-12a | 09 | ฟอร์ม account (login/register/profile/ที่อยู่): placeholder, label ประเทศ, `tel`, จัดวาง | SFUI-11b (stack) | ✓ | ☑ #607 |
| SFUI-12b | 09 | ฟอร์ม checkout (ที่อยู่จัดส่ง/ใบเสร็จ/อีเมล/โค้ดส่วนลด → `common/components/input`) + จัดวาง | SFUI-11b (stack) | ✓ | ☑ #608 |
| SFUI-12c | 09 | คืนสินค้า + group buy + affiliate login/สมัคร | SFUI-11b (stack) | ✓ | ☑ #609 |
| SFUI-13 | 09 | guard static: ช่องฟอร์มทุกตัวผ่าน component ร่วม (allow-list กฎ 26) | SFUI-12a..12c | — | ☑ #610 |

- merge จริง 11a → 11b → 12a → 12b → 12c → 13 (#605 → #610, 2026-11-27) · reviewer APPROVE ทุกตัว, CI เขียวทุก job,
  qa ผ่าน AC-26..37 ไม่มี defect (`docs/evidence/storefront-forms/SFUI-*/REPORT.md`) · ไม่มี dependency ใหม่ · admin ไม่กระทบ
- **backlog หลัง v0.4.0** (owner ตัดสิน — ยังไม่มี task/AC): การ์ด flash sale แสดงสินค้า · affiliate `product_ids` ·
  error จาก server ราย field (Q4 รอบ 48 — server action คืน `fieldErrors`)
- followup เล็กจาก review (ยังไม่มี task): `tsconfig` `downlevelIteration` → `target` ES2017 เมื่อขึ้น TS 6 · ลบ `common/icons/{eye,eye-off}.tsx` ·
  nit focus/`form.reset` ของ 11b · comment บรรทัด ~251 ของ `e2e/sfui-13-form-guard.unit.spec.ts`
- ข้อสังเกต qa (ไม่ใช่ defect/task): ระยะระหว่างคู่ช่องในหน้าบัญชี ~8px เทียบ checkout ~16px · ข้อความ error ห่าง label ของช่องถัดไป ~8px

### รอบ 49 — select เป็น shadcn (Radix) + ช่องตำบล/ที่อยู่ไทย (spec 09 "ส่วน select + ที่อยู่ไทย", ADR-033 accepted 2026-11-28) (☑ merge ครบ 2026-11-28: #614…#622 + SFUI-14 #612)

ที่มา: owner 2026-11-28 ก่อน release v0.4.0 — "select ให้ใช้ shadcn อย่าใช้ native" (11 control รวมจำนวน PDP/ตะกร้า) และฟอร์มที่อยู่เพิ่มตำบล/แขวง (`address_2`, บังคับกรอก)
เรียงแบบไทย (autocomplete รหัสไปรษณีย์ไม่ทำ) · ใช้ `select`/`field`/`label` ของ shadcn จาก CLI + ประกอบตามตัวอย่าง docs (ไม่มี component กลางใหม่) ·
ปิด JS แล้วจำนวน PDP = 1 · ~~#603 พักจนรอบ 49 + SFUI-14 #612 merge~~ เลิกพักแล้ว · stack · ไม่แตะ `globals.css` (#612), `ui/*`, backend ·
**#612 แก้ spec 09 ด้วย** (กฎ 38/38b, AC-38/39 → รอบ 49 เลื่อนเป็นกฎ 39–57, AC-40–54) — ตัวที่ merge ทีหลัง (PR เอกสารรอบ 49 หรือ #612) sync `origin/develop` แล้วเก็บทั้งสองฝั่ง

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-14 | 09 | (defect owner 2026-11-28) กฎ autofill/keyframe ของ starter ใน `globals.css` ทับ shadcn (กฎ 38/38b) | SFUI-11a | ✓ | ☑ #612 |
| SFUI-15 | 09 | ยืนยัน `select`/`field`/`label` ตรง registry + `useFieldError` รับ select + helper `e2e/support/select.ts` | PR เอกสารรอบ 49 (stack) | — | ☑ #614 |
| SFUI-16a | 09 | คืนสินค้า (2) + group buy (3) → `Field` + `Select` ตาม docs + e2e | SFUI-15 | ✓ | ☑ #615 |
| SFUI-16b | 09 | ประเทศ: `CountrySelect` (กัน reset ทับค่า) checkout/บัญชี + `profile-billing-address` + e2e | SFUI-15 | ✓ | ☑ #616 |
| SFUI-16c | 09 | จำนวนในตะกร้า → `Select` (`aria-label`), ลบ `cart-item-select` + e2e | SFUI-15 | ✓ | ☑ #617 |
| SFUI-16d | 09 | จำนวนบน PDP → `Select` ไม่มี `name` (ปิด JS = 1; แทนถ้อยคำ spec 01 กฎ 59/AC-44/AC-94) + e2e | SFUI-16a, 16c | ✓ | ☑ #618 |
| SFUI-17 | 09 | ลบ `native-select` + guard ไม่มี `<select>`/`selectOption` | SFUI-16b, 16d | — | ☑ #619 |
| SFUI-18a | 09 | ที่อยู่ไทย: `address_2` ไหลครบ (cart action, compare, state) + แสดงผลลำดับไทย | SFUI-16a, 16b | ✓ | ☑ #620 |
| SFUI-18b | 09 | ที่อยู่ไทย: ช่องตำบล (ยังไม่บังคับ) + ลำดับ/label/คู่ช่องใหม่ใน 5 ฟอร์ม + e2e | SFUI-18a | ✓ | ☑ #621 |
| SFUI-18c | 09 | ที่อยู่ไทย: ตำบลบังคับกรอก (UI + server + ข้อความ) + เพิ่มบรรทัดกรอกตำบลใน e2e ~15 ไฟล์ | SFUI-18b | ✓ | ☑ #622 |

- ลำดับ: 15 → (16a ∥ 16b ∥ 16c) → 16d → 17 · 18a (หลัง 16a + 16b) → 18b → 18c · merge: 15 → 16a → 16b → 16c → 16d → 17 → 18a → 18b → 18c
- **ไฟล์ร่วม** (stack ตามลำดับ): `sfui-13-form-guard` 16a → 16b → 16c → 16d → 17 (16a/16b แก้ตัวนับ) · ฟอร์มที่อยู่/`sfui-12a/12b`/`core-52`/`sfui-baseline.json` 16b → 18a → 18b → 18c · `group-join.tsx` 16a → 18a
- e2e ~25 ไฟล์เปลี่ยนวิธีโต้ตอบ select ผ่าน helper (spec 09 กฎ 49) — no-JS ของ core-14b/core-24 คาดจำนวน 1; Stripe `fillCard` คง `selectOption`
- merge จริง 15 → 16a → 16b → 16c → 16d → 17 → 18a → 18b → 18c (#614 → #622, 2026-11-28) + SFUI-14 #612 · ไม่มี dependency ใหม่ · admin/backend ไม่กระทบ
- qa: SFUI-14 ผ่าน AC-38/39 (`docs/evidence/storefront-forms/SFUI-14/REPORT.md`) · ปลาย stack ผ่าน AC-40–54 ไม่พบ defect
  (`docs/evidence/storefront-select/SFUI-18c/REPORT.md`; ภาพของ 16a–18c commit มากับ #622)
- **followup จาก review/qa**: รวมไว้ใน backlog รอบ 50 ด้านล่าง (ตรวจแล้วว่ายังไม่ถูกแก้ในรอบ 50; `hiddenSelectOf` ไม่ต้องทำแล้ว — `checkout/components/country-select` ถูกลบใน SFUI-20b)

### รอบ 50 — ปุ่มขนาดเดียว, ซ่อนประเทศ, จังหวัดบังคับ, consistency (spec 09 "ส่วน consistency + ที่อยู่ (รอบ 50)", ADR-034 accepted 2026-11-28) (☑ merge ครบ 2026-11-28: #625…#638)

ที่มา: owner ทดสอบหลังรอบ 49 (2026-11-28) + audit บน browser จริงของ qa (develop `523056bb`) · ทุกปุ่ม `default` 36px รวมปุ่มจ่ายเงิน (พิสูจน์ Stripe ใน e2e) ·
ซ่อนช่อง/บรรทัดประเทศ (ส่ง `th`) · จังหวัดบังคับ · gap ฟอร์ม 16px · `h1` ขนาดเดียว · `shadcn add pagination toggle-group` · stack · **#603 พักจนรอบ 50 merge ครบ**

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-19a | 09 | ปุ่ม shadcn ที่ override ขนาด → default + guard ใหม่ (แทน `sfui-button-lg`) + Stripe 36px | PR เอกสารรอบ 50 (stack) | ✓ | ☑ #625 |
| SFUI-19b | 09 | ปุ่ม/ลิงก์ไม่ใช่ shadcn (account/checkout/order) → `Button`; ลิงก์ auth 36px (แทน spec 01 กฎ 137/146a) | SFUI-19a | ✓ | ☑ #626 |
| SFUI-19c | 09 | ค้นหา (`Input`+`Button`, `InputGroup`) + `shadcn add pagination` | SFUI-19a | ✓ | ☑ #627 |
| SFUI-19d | 09 | ตัวกรอง store: `shadcn add toggle-group`, `ui/checkbox`, chip `Button`; `AccordionTrigger` default | SFUI-19c | ✓ | ☑ #628 |
| SFUI-20a | 09 | จังหวัดบังคับ (UI + server + ข้อความใหม่) + เพิ่มบรรทัดกรอกจังหวัดใน e2e | SFUI-19b | ✓ | ☑ #629 |
| SFUI-20b | 09 | ซ่อนประเทศ 5 ฟอร์ม (hidden `th`), ลบ `CountrySelect` ของ checkout + e2e ~25 ไฟล์ | SFUI-20a, 19d | ✓ | ☑ #630 |
| SFUI-20c | 09 | สรุปที่อยู่ไม่มีบรรทัดประเทศ + ซ่อนตัวเลือก region เมื่อมีประเทศเดียว | SFUI-20b | ✓ | ☑ #631 |
| SFUI-21b | 09 | `h1` ขนาดเดียว `text-3xl font-semibold tracking-tight` (27 ไฟล์) | SFUI-19b, 20b | ✓ | ☑ #632 |
| SFUI-21a | 09 | gap ฟอร์ม 16px, `SelectTrigger`/ปุ่มปิด overlay default | SFUI-20c, 21b | ✓ | ☑ #633 |
| SFUI-21c | 09 | การ์ดจัดส่ง/ชำระเงิน = Choice Card ของ shadcn (owner Q-R50-1) | SFUI-21a | ✓ | ☑ #634 |
| SFUI-21d | 09 | error ระดับฟอร์ม = `Alert` (`shadcn add alert`), inline ในแถว = `FieldError` (owner Q-R50-2) | SFUI-21c | ✓ | ☑ #635 |
| SFUI-21e | 09 | error ของการกระทำนอก checkout (เพิ่มลงตะกร้า, สร้างทีม, notice ตะกร้า) = `Alert`; ข้อความ flash/แถว = `FieldError` | SFUI-21d | ✓ | ☑ #636 |
| SFUI-22 | 09 | ปิดรอบ: guard `<button>` ดิบ + e2e ทุกปุ่ม 36px + ติ๊ก AC (body #603 = session หลัก) | SFUI-21e | — | ☑ #637 |
| SFUI-23 | 09 | เก็บตก qa: gap ฟอร์ม affiliate 16px, popup ส่งฟรีไม่ล้นจอ + ลิงก์ `Button`, แนวข้อความปุ่ม ghost/link, ประโยคลิงก์สลับ (กฎ 81–85) | SFUI-22 | ✓ | ☑ #638 |

- ลำดับ: 19a → (19b ∥ 19c → 19d) → 20a → 20b (หลัง 20a + 19d) → 20c ∥ 21b → 21a → 21c → 21d → 21e → 22 → 23
- merge: 19a → 19b → 19c → 19d → 20a → 20b → 20c → 21b → 21a → 21c → 21d → 21e → 22 → 23 (SFUI-23 owner สั่ง 2026-11-28 — ก่อน v0.4.0)
- **ไฟล์ร่วม** (stack ตามลำดับ): modal ที่อยู่ 19a → 19b → 20a → 20b → 20c → 21a → 21d · `sfui-13-form-guard` 19c → 19d → 20b · `sfui-baseline.json` 20a → 20b → 20c
- ไม่มี dependency ใหม่ (component ใหม่จาก `shadcn add` 4 ไฟล์) · admin/backend ไม่กระทบ · evidence `docs/evidence/storefront-consistency/<TASK>/`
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

### คำถาม/คำตัดสิน owner รอบ 44–51 (จาก "คำถามที่รอ owner" เดิมของ ROADMAP)

- **รอบ 51** — Q-R51-1..3 ✅ owner ตอบ (ก) 2026-11-29 (spec 01 "Open questions (รอบ 51)"); ชุด B Q-R51-4..7 ✅ ตอบครบ 2026-11-29:
  - Q-R51-1 ✅ owner ตอบ (ก) 2026-11-29: dropdown ตะกร้าแสดงแค่ "รวมค่าสินค้า"
  - Q-R51-2 ✅ owner ตอบ (ก) 2026-11-29: ตัวอย่าง "flash + โค้ด" เกิดไม่ได้ (ADR-009 code ชนะ flash) → คง ADR-009, qa ใช้ sale + โค้ดแทน
  - Q-R51-3 ✅ owner ตอบ (ก) 2026-11-29: ราคาต่อชิ้นที่หารไม่ลงตัว: ยอมรับต่างจาก "รวมค่าสินค้า" ≤ 0.005 × จำนวน
  - Q-R51-4 ✅ owner ตอบ (ก) 2026-11-29: complete หลัง `ends_at` ที่ตัดเงินแล้ว → ปฏิเสธ + คืนเงินอัตโนมัติ (FS-27, spec 03)
  - Q-R51-5 ✅ owner ตอบ (ก) 2026-11-29: cart ที่ flash หมด → storefront ให้ Medusa คำนวณใหม่ตอนโหลดหน้า (FS-28, spec 03)
  - Q-R51-6 ✅ owner ตอบ (ค) 2026-11-29: ยอดเปลี่ยนระหว่างแสดง QR → สร้าง QR พร้อมเพย์ใหม่อัตโนมัติ (PAY-27, spec 06 กฎข้อ 29)
  - Q-R51-7 ✅ (ก) default — owner ไม่ค้าน 2026-11-29: ไม่ seed return reason ซ่อนคำ "เหตุผล" (SFUI-25b, spec 09)
  - SFUI-24c (owner 2026-11-29): dropdown ตะกร้าตัดบรรทัด "จำนวน: n" (คง "฿x × n"), /cart ไม่มี "× n" — builder ของ 24c แก้กฎ 159e ใน #643

- **รอบ 50**: ไม่มีคำถามค้าง — ADR-034 accepted · ~~Q-R50-1~~ = ทำ (Choice Card, SFUI-21c) · ~~Q-R50-2~~ = `Alert` เฉพาะ error ระดับฟอร์ม/การกระทำ (SFUI-21d, 21e) · SFUI-20b ~450 LOC owner รับ (2026-11-28) ·
  SFUI-23 ใช้ default ของ planner (ไม่ block): ลิงก์ popup ส่งฟรี `ghost` + `secondary`, แนวข้อความด้วย margin ติดลบ, ประโยคลิงก์สลับไม่มี "." (spec 09 Open questions รอบ 50)

- **รอบ 49**: ADR-033 accepted, ~~Q-R49-1~~ = ก, ~~Q-R49-2~~ = ข, ~~Q-R49-3~~ = stack ได้, ~~Q-R49-4~~ = บังคับ (owner 2026-11-28) · ยังเปิด (ไม่ block รอบ 49):
  - Q-R49-5 ย้าย component ร่วมของรอบ 48 (`Input`, `Checkbox`, spinner) ไปประกอบตามตัวอย่าง docs ของ shadcn ไหม — เสนอ ไม่ทำตอนนี้ (backlog หลัง v0.4.0)
  - Q-R49-6 ใช้ `form` ของ shadcn (react-hook-form + zod — dependency ใหม่ 3 ตัว) ไหม — เสนอ ไม่ใช้ (server action เดิม)
  - ข้อเสนอจาก review: Select จำนวนในตะกร้า `disabled={updating}` ระหว่างอัปเดต (เปลี่ยนพฤติกรรม) ทำไหม — เสนอ ไม่ทำก่อน v0.4.0 (backlog)

- **รอบ 48**: ไม่มีคำถามค้าง — owner 2026-11-27 "รับตามข้อเสนอ": ADR-032 = accepted, ~~D1–D5~~ = ก (D3 `*` อย่างเดียว ไม่ใส่ "(ไม่บังคับ)"), ช่องสูง 36px,
  ~~Q3~~ = allow-list กฎ 26, ~~Q4~~ = ไม่ทำรอบนี้ (backlog หลัง v0.4.0), ~~Q5~~ = stack ได้; เพิ่มกติกาจัดวาง (spec 09 กฎ 37 — breakpoint มาตรฐาน Tailwind, คู่ช่องตั้งแต่ `md:`)

- **รอบ 47**: ไม่มีคำถามค้าง — ~~Q16~~ = ก (owner 2026-11-27): pool ที่มีแล้วแต่ไม่ผ่านเงื่อนไข import ไม่ทำตอนนี้ ·
  ~~Q15~~ = ข (owner 2026-11-27): ปุ่ม Create pool กดได้เสมอ ไม่ครบ → รายการเงื่อนไขแทนฟอร์ม ไม่ยิง POST

- **รอบ 46**: ไม่มีคำถามค้าง — owner 2026-11-26: ADR-031 = accepted · ~~Q1~~ = ก (ภาษาเริ่มต้นตาม Medusa) · อนุมัติแก้ CLAUDE.md หัวข้อ Language

- **รอบ 45**: ไม่มีคำถามค้าง

- **รอบ 44**: ไม่มีคำถามค้าง — owner 2026-11-26: ADR-030 = accepted · ~~Q1~~ = ยอมรับ browser ขั้นต่ำของ Tailwind v4 · ~~Q2~~ = งด release ระหว่าง SFUI-2..6 (ยกเว้น hotfix — สิ้นสุดแล้ว 2026-11-26) · ทำแบบ stack ได้

## รอบ 52–53 (ย้ายจาก ROADMAP ตอนปิดรอบ 53, 2026-12-01)

ย้ายจาก `docs/ROADMAP.md` (develop `51a03939`) — ลดระดับหัวข้อ `##` → `###` และอัปเดตคอลัมน์สถานะเป็นสถานะ release ณ วันย้าย:
รอบ 52 + งาน CI ADR-037 = 🚀 v0.4.1 · OPS-44/46 = 🚀 v0.4.2 · OPS-45/47 = ☑ (ยังไม่ release — ไป release ถัดไป) ·
backlog ของรอบ 52–53 ที่ยังไม่มี task อยู่ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0"

### ปิดรอบ 52–53 (2026-12-01)
- 🚀 **v0.4.1** (2026-12-01, #683 `80ddd368`, tag `v0.4.1`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.1)):
  รอบ 52 FS-29..FS-40 (#668–#682; train #672, #677, #680) + งาน CI ADR-037 (#664, #665, #666) + เอกสาร #667 · CI ของ `main` เขียว · owner merge + tag เอง
- 🚀 **v0.4.2** (2026-12-01, #686 `73c714c0`, tag `v0.4.2`, [GitHub Release](https://github.com/techpowerdev/medusa-ecom/releases/tag/v0.4.2)):
  ขั้น A ของรอบ 53 — OPS-44 #685 (Medusa 2.22.7) + OPS-46 #684 · CI ของ `main` เขียว (Q-R53-1 = ก: release ขั้น A แยกก่อนขั้น B)
- ☑ ยังไม่ release: OPS-45 #687, OPS-47 #688 (Medusa 2.23.1 + React 19/Express 5 + ภาคผนวก ADR-009 — owner ตัดสินข้อ ก และ (a) 2026-12-01; merge ที่ develop `51a03939`)
- load-nightly dispatch: run 46482102269 (OPS-44 #685), run 46532301101 (OPS-47 #688)
- qa: `docs/evidence/r52/<TASK>/`, `docs/evidence/medusa-upgrade/OPS-44/REPORT.md`, `docs/evidence/medusa-upgrade/OPS-47/REPORT.md` (D1 แก้แล้วใน #688)
- PR ปิดรอบแก้: spec 07 แถว OPS-47 + AC-72/73 (และเลข PR ของ AC-60/64/67–71), Status รอบ 53 = done; spec 03 Status รอบ 52 = done + เลข PR ของ FS-33..FS-40 + แถว R52-close;
  ROADMAP (release, ขั้นต่อไป, backlog ใหม่ 9 ข้อ)

### งาน CI ต่อจากรอบ 51 (ADR-037 accepted 2026-11-29 — spec 07 "Follow-up รอบ 51 (CI)", spec 01 "Follow-up รอบ 51 CI") — 🚀 v0.4.1

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-42 | 07 | (CI, ADR-037) shard `storefront-e2e` (6 ชุด — Q-R51-CI-1) + job รวมชื่อเดิม + ตรวจ webhook Stripe ที่ job รวม | PR เอกสาร OPS-CI | — | 🚀 #666 (v0.4.1) |
| OPS-43 | 07 | (CI, ADR-037) `retries` 1 เฉพาะ CI + trace `retain-on-failure` + รายชื่อ flaky ใน job summary | OPS-42 | — | 🚀 #666 (v0.4.1) |
| CORE-101 | 01 | (CI) หาสาเหตุ/แก้ flaky `core-14g` AC-120 (cookie cart หายหลัง action) ไม่พึ่ง retry | PR เอกสาร OPS-CI | — | 🚀 #666 (v0.4.1) |

- ลำดับ: OPS-42 → OPS-43 · CORE-101 ∥ · `ci.yml` OPS-42 → OPS-43 (→ OPS-37) · CLAUDE.md ข้อ 6/หัวข้อ merge: session หลักแก้หลัง OPS-43 merge (ADR-037)
- AC-206 (d) ของ CORE-101 ตรวจใน PR ที่ merge หลังสุดระหว่าง CORE-101 กับ OPS-43 (spec 01 กฎข้อ 163) · median e2e 16.4 นาที (AC-57c ☑) · PR ของ train: #664, #665, #666

### รอบ 52 — hotfix v0.4.1: flash ใช้สิทธิ์ครบ/สิทธิ์ไม่พอ/cap ครบ → ส่วนที่เกินคิดราคาปกติ (spec 03 "Follow-up รอบ 52", ADR-038 accepted) — 🚀 v0.4.1

ที่มา: owner 2026-11-30 "ลูกค้าซื้อครบสิทธิ์แล้วซื้ออีกไม่ได้เลย ควรซื้อได้แค่ไม่ได้ราคา flash" · กฎข้อ 34–45, AC-36–47 · ADR-038 accepted + Q-R52-1..4 = ก (owner 2026-11-30)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| FS-29 | 03 | model `FlashSaleCartAllocation` + pure `allocateFlashUnits` (ยังไม่เปลี่ยนพฤติกรรม) | PR เอกสารรอบ 52 (ADR-038, Q-R52-1) | — | 🚀 #668 (train #672) |
| FS-30 | 03 | (เงิน) complete จองตามหน่วยราคา flash ของ allocation + fallback เต็มจำนวน | FS-29 | — | 🚀 #670 (train #672) |
| FS-31 | 03 | (เงิน) `setPromotionContext` ให้ Medusa ลดเฉพาะหน่วยที่มีสิทธิ์ + บันทึก allocation + แก้ test เดิม | FS-30 | — | 🚀 #671 (train #672) |
| FS-36 | 03 | handler `setPromotionContext` ไม่ dry run/ไม่เขียน allocation เมื่อไม่มี flash campaign ที่ active (review #671 nit 2, กฎข้อ 41) | FS-31 | — | 🚀 #673 |
| FS-39 | 03 | nit backend จาก review รอบ 52 (units 0, `created_at` NaN, `MathBN` ตรง, order กรอง `cart.items.id`, `listActivePromotions` จำกัด — กฎข้อ 44) | FS-29..FS-36 | — | 🚀 #681 |
| FS-32 | 03 | route `GET /store/customers/me/flash-sales/allocations` (cart/order) + `stale` | FS-29 ∥ FS-30/31 | — | 🚀 #669 (train #672) |
| FS-35 | 03 | `FLASH_*` ตอน complete → ข้อความใหม่ + คำนวณใหม่ทาง manual; `stale` → คำนวณใหม่ครั้งเดียว | FS-31, FS-32 | ✓ | 🚀 #674 |
| FS-34 | 03 | แถว "ราคาแฟลชเซล × k / ราคาปกติ × (n−k)" ใน cart/checkout/order + เลิกปิดปุ่มสั่งซื้อเมื่อเกินสิทธิ์ | FS-35 | ✓ | 🚀 #675 |
| FS-33 | 03 | PDP/การ์ดไม่ปิดปุ่มเพราะสิทธิ์/cap, "สิทธิ์ราคาพิเศษหมดแล้ว", `flash-qty-split` (Q-R52-2) | FS-34 | ✓ | 🚀 #676 |
| FS-37 | 03 | ข้อความ "ราคาปกติ" เฉพาะเมื่อสต็อกยังมี + notice พร้อมเพย์ `FLASH_*` + ป้ายแถวแยกไม่ตัดบรรทัด + สี muted (กฎข้อ 42, review/qa รอบ 52) | FS-33 | ✓ | 🚀 #678 (train #680) |
| FS-38 | 03 | `/cart` หลัง race ทางบัตร: retry การคำนวณใหม่เมื่อผลชั่วคราวจนได้ราคาใหม่ + notice (กฎข้อ 43, qa FS-35 O-1) | FS-37 (stack) | ✓ | 🚀 #679 (train #680) |
| FS-40 | 03 | nit storefront/เอกสารจาก review/qa รอบ 52 (`FLASH_*` คำนวณใหม่ทุกครั้ง, ยกเลิก loop retry, alias, collection ของ e2e FS-13, ถ้อยคำ/เลขบรรทัดใน spec — กฎข้อ 45) | FS-33..FS-38 (∥ FS-39) | ✓ | 🚀 #682 |
| R52-close | 03 | ปิดรอบ: ติ๊ก AC, ROADMAP, body release v0.4.1 | ทุกตัวข้างบน | — | ☑ FS-39 #681 + FS-40 #682 + PR ปิดรอบ 52–53 (body v0.4.1 = #683) |

- ลำดับ: 29 → (30 → 31) ∥ 32 → 35 → 34 → 33 → ปิดรอบ · storefront เรียง 35 → 34 → 33 ให้ develop ใช้ได้ทุกจุดที่ merge (เหตุผลใน spec 03)
- ไฟล์ร่วม: `lib/data/flash-sales.ts`, `lib/util/flash-sale.ts`, `checkout-form/index.tsx`, `sfui-baseline.json`, `sfui-21-consistency.unit` 35 → 34 → 33 · `src/lib/flash-sale-allocation.ts` 31 ↔ 32
- e2e/integration เดิมที่ต้องแก้ระบุในแถว task ของ spec 03 (AC-38 j, FS-33/34/35) · ไม่มี dependency/infra ใหม่ · qa ทั้ง flow หลัง FS-33 (`docs/evidence/r52/`)
- release: ~~Q-R52-4~~ = ก — v0.4.0 release แล้ว 2026-11-30 → v0.4.1 ออกจาก `develop` หลังรอบ 52 ครบ (🚀 2026-12-01 #683)

### รอบ 53 — อัปเดต Medusa 2.22.1 → 2.22.7 → 2.23.1 (spec 07 "รอบ 53", ADR-039 accepted)

ที่มา: owner อนุมัติเมื่อ 2026-11-30 ให้ทำสองขั้นหลัง hotfix v0.4.1 (รอบ 52) · กฎ/AC/เช็กลิสต์ bump ข้อ 19–28 อยู่ใน spec 07 (AC-60–73 ☑)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-44 | 07 | (ขั้น A) bump `@medusajs/*` 2.22.7 + dependency ของ admin ตาม dashboard + แก้ตามกฎ 26 + เช็กลิสต์ bump ทุกข้อ ณ ตอน bump (รวมข้อที่ FS-31 เพิ่มตาม ADR-038) | v0.4.1 release, PR เอกสารรอบ 53 | ✓ | 🚀 #685 (v0.4.2) |
| OPS-45 | 07 | ถอด soft-delete แถว `failure` ใน `ops-alert.ts` (Notification retry ด้วย id เดิมตั้งแต่ 2.22.7) | OPS-44, Q-R53-2 | — | ☑ #687 (ยังไม่ release) |
| OPS-46 | 07 | runbook อัปเกรด/ย้อนกลับข้าม BullMQ 6 + `rediss://` ใน `production.md` | PR เอกสารรอบ 53 | — | 🚀 #684 (v0.4.2) |
| OPS-47 | 07 | (ขั้น B) bump 2.23.1 + React 19/Vite 8/Query/i18next + Express 5 + guard `/taxes` + ภาคผนวก ADR-009 (rule exclusivity `eq "false"` + migration script) | OPS-44 (+ Q-R53-1), OPS-46 | ✓ | ☑ #688 (ยังไม่ release) |

- ลำดับ: OPS-44 ∥ OPS-46 → OPS-45 ∥ OPS-47 · PR bump ทำขั้นละก้อนเดียว เพราะ lockfile และ `@medusajs/*` ต้องเปลี่ยนพร้อมกัน (ADR-039 ข้อ 2)
- ผ่านเมื่อ: CI ทุก job เขียว + load-nightly dispatch (run 46482102269 OPS-44, run 46532301101 OPS-47) + qa flow เงิน/แคมเปญ/admin ทุกหน้า (`docs/evidence/medusa-upgrade/<TASK>/`)
- ไฟล์ร่วม: `production.md` OPS-44 → OPS-46 → OPS-47 (OPS-42 :111) · lockfile OPS-44 → OPS-47 · `middlewares.ts` OPS-47
- ย้อนกลับขั้น B: หยุดทุก instance → restore snapshot → ล้าง Redis (BullMQ 6 downgrade ไม่ได้) · server ทดสอบของ owner ต้องล้าง Redis หลัง merge
- หลัง OPS-45/47: session หลักแก้บทเรียน CLAUDE.md ที่อ้าง 2.22.1 (Notification, log ของ `refundPaymentsStep`, pin) — ทำใน PR ปิดรอบ 52–53 (#689)

### คำถาม/คำตัดสิน owner รอบ 52–53 (จาก "คำถามที่รอ owner" เดิมของ ROADMAP)

- **รอบ 52** ✅ ตอบครบ owner 2026-11-30 (ADR-038 accepted, Q-R52-1..4 = ก) — Q-R52-1 ลำดับชิ้นที่ได้ราคาแฟลชเซล = (ก) เพิ่มลงตะกร้าก่อน ·
  Q-R52-2 PDP สิทธิ์ = 0 แสดงราคาปกติ = (ก) · Q-R52-3 ข้อจำกัด promotion อัตโนมัติที่ซ้อน = (ก) ยอมรับ · Q-R52-4 release = (ก) v0.4.1 หลัง #603
- **v0.4.0**: owner merge `develop → main` + tag `v0.4.0` (#603) 2026-11-30
- **ADR-037** ✅ accepted owner 2026-11-29 · ~~Q-R51-CI-1~~ = 6 shard (owner 2026-11-30) → median 16.4 นาที (AC-57c ☑)
- **รอบ 53** (ADR-039 accepted owner 2026-11-30): ~~Q-R53-1~~ = (ก) release ขั้น A เป็น v0.4.2 ก่อนขั้น B · ~~Q-R53-2~~ = (ก) ถอด soft-delete (OPS-45) ·
  Q-R53-3 (ถามเมื่อเกิด) ไม่เกิด — AC-71 ผ่านบน 2.23.1 · OPS-47 owner 2026-12-01: ข้อ ก (แก้ flash ซ้อน code ใน draft order/order edit ด้วยภาคผนวก ADR-009) และ (a) (order edit ให้ flash แคมเปญอื่นได้ — ยอมรับ ต่างจาก 2.22.7 เคส 4)

## รอบ 54 (ย้ายจาก ROADMAP ตอนปิดรอบ 54, 2026-12-01)

ที่มา: คำถาม owner ใน backlog รอบ 52 — ป้าย `flash-card-sold-out` บนการ์ดสินค้า → owner ตัดสิน 2026-12-01 ให้สี muted เหมือน PDP (FS-37 กฎข้อ 42d) · เลขกฎ/AC ในหัวข้อ "Follow-up รอบ 54" ของ spec 03

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| FS-41 | 03 | ป้าย `flash-card-sold-out` บนการ์ดสินค้าสี `text-muted-foreground` เหมือน PDP (กฎข้อ 46, AC-48) | FS-37 ☑ #678 | ✓ | 🚀 #690 |
| CORE-102 | 01 | JWT ใช้ไม่ได้ (401) → ล้าง cookie + หน้า login พร้อม "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่" ทั้ง `/account` และเพิ่มลงตะกร้า (กฎข้อ 164, AC-207 — หัวข้อ "Follow-up รอบ 54" ของ spec 01; อาการบน server ทดสอบ Medusa 2.23.1) | — | ✓ | 🚀 #691 |
| CORE-103 | 01 | login/สมัครสำเร็จกลับหน้าเดิม (`return_to` = path + query ทุกหน้าในร้าน ยกเว้นหน้า auth `AUTH_RETURN_EXCLUDED`; ลำดับ payment_received → add_variant → return_to — กฎข้อ 165, AC-208) | CORE-102 ☑ #691 | ✓ | 🚀 #692 |
| CORE-104 | 01 | เพิ่มลงตะกร้าหลัง login แล้วกลับหน้าที่กด (`return_to` + `cart-added-notice`; ไม่มี return_to ที่ปลอดภัย/no-JS → `/cart`) — owner 2026-12-01 "ให้ยึดหลักหน้าก่อนหน้า" (กฎข้อ 165a/d/f, AC-209) | CORE-103 ☑ #692 | ✓ | ☑ #694 |

สถานะ ณ วันปิดรอบ: FS-41/CORE-102/CORE-103 🚀 v0.5.0 (#693) · CORE-104 ☑ (release ถัดไป) · backlog ของรอบ 54 อยู่ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0"

### คำตัดสิน owner รอบ 54 (2026-12-01)
- FS-41: ป้ายหมดบนการ์ดสี muted เหมือน PDP ("ตามที่คุณเสนอได้เลย")
- CORE-102: "เปิด task เรื่องหน้าร้านเงียบเมื่อ login"
- CORE-103: "อยากให้ login เสร็จกลับมาหน้าเดิมก่อนหน้าได้ ยกเว้นกรณีหน้าที่เกี่ยวกับ auth เช่น login, register และอื่นๆถ้ามี"
- CORE-104: เพิ่มลงตะกร้าหลัง login → "ให้ยึดหลักหน้าก่อนหน้า"; ยืนยัน ("ตามที่แนะนำ") 3 ข้อยกเว้น: no-JS คงไป `/cart`, `add-variant-confirm` (กฎข้อ 58a) คงไป `/cart`,
  `cart-added-notice` ไม่มีปุ่มปิด/ไม่หายเอง (หายเมื่อเปลี่ยนหน้า) — dropdown ตะกร้าที่เปิดเอง 5 วินาที (qa O-4) เสนอ owner ว่าแก้ได้ owner ไม่ขอเปลี่ยน จึงคงไว้
- release v0.5.0: owner สั่งให้ session หลัก merge + tag ("merge + tag และ release ให้หน่อย") — CI ของ push ไป `main` (`a80b4cf6`, run 46607677751) เขียวครบ 15 job (check ของ PR #693 16 ตัวรวม `release-source-check`)
- server ทดสอบของ owner อัปเกรดเป็น 2.23.1 ตาม runbook แล้ว (ก่อน release — session หลักทำตามที่ owner อนุมัติ "ตามที่คุณเสนอได้เลย"; ไม่มี evidence ใน repo)

## รอบ 55 — ก่อนเปิดร้าน (ย้ายจาก ROADMAP ตอนปิดรอบ 55, 2026-12-02)

ตรวจกับ develop `790c93bd` · Depends "—" = เฉพาะ PR เอกสารรอบ 55 · ทุกตัว ∥ เว้น SEC-2b หลัง SEC-2a · เลข AC ของ SEC-2 = AC-210–214 (spec 07)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SEC-2a | 07 | (secret) admin login ใน e2e ผ่าน Node `fetch` + cookie session (ไม่ `fill` รหัส) + static guard + e2e trace on | — | — | ☑ #699 |
| SEC-2b | 07 | (secret) สแกน secret ใน artifact e2e ทุก shard + ไม่อัปโหลดเมื่อพบ | SEC-2a | — | ☑ #705 |
| PAY-22 | 06 | `/api/payment-return`: `FAILED`, failed+401 → `step=payment`, notice เมื่อ `succeeded`, 401 ล้าง JWT (กฎ 25d) | — | — | ☑ #702 |
| PAY-25 | 06 | ข้อความไทยของ error Stripe ตอนเปิด QR + หน้าจ่าย order | — | ✓ | ☑ #701 |
| CORE-96 | 01 | สรุปขั้น payment ไม่ตัดคำทุกความกว้าง + บัตรของขวัญ + `renewedFrom` | — | ✓ | ☑ #700 |
| CORE-97 | 01 | nav ตะกร้า: ป้ายไม่ค้างหลัง logout, backend ล่มไม่บอก (0), ล็อก Tab 1 ครั้ง (ลิงก์อยู่ใน `PopoverAnchor` แล้ว — SFUI-3c) | — | ✓ | ☑ #703 |
| CORE-98 | 01 | overview GB-8 ล้ม/`<ul>` ว่าง + focus หลังเปลี่ยนหน้า `SearchPagination` + จำนวน toggle ลดราคา | — | ✓ | ☑ #698 |

- **ไฟล์ร่วม**: `lib/data/cart.ts` CORE-97 เท่านั้น · static AC-194 อ้าง `PopoverAnchor` (ไม่ใช่ `PopoverButton`) · `e2e/support/{medusa,admin}.ts` SEC-2a เท่านั้น
  (task อื่นเรียกใช้ได้ ไม่แก้) · `ci.yml` + `ci-workflow.unit.spec.ts` SEC-2b เท่านั้น · `payment/index.tsx` CORE-96 เท่านั้น ·
  `lib/util/login-notice.ts`/`lib/data/session.ts` PAY-22 ใช้อย่างเดียว
- e2e ที่ต้องรันก่อน push (CLAUDE.md): CORE-97 ทุก spec ที่อ้าง `nav-cart-*`; CORE-98 spec ของ `/account` + `/store`; SEC-2a ทุก spec ที่เรียก `loginAdmin`/`adminHeaders` ให้ CI รัน
- ไม่มี integration หนัก · ADR-040 accepted (แก้ ADR-037 ข้อ "อัปโหลด artifact เสมอ")
- คำตัดสิน owner 2026-12-01: ~~Q-R55-1~~ = ก (ADR-040 accepted — SEC-2a ไม่ถูก block แล้ว) · ~~Q-R55-2~~ = ก (ไม่ครอบ JWT/cookie session ใน trace — นอกขอบเขตที่ owner ยืนยัน) ·
  PAY-22 กฎข้อ 25d (401 → `expireSession` + `notice=session_expired` แบบ CORE-102) owner ยืนยันให้ทำ · release v0.5.1 (#696)

สถานะ ณ วันปิดรอบ: ทั้ง 7 task ☑ (ยังไม่ release — เสนอ v0.5.2) · PR: เอกสารเปิดรอบ #697 · CORE-98 #698 · train #704 (SEC-2a #699, CORE-96 #700, PAY-25 #701, PAY-22 #702) ·
CORE-97 #703 · SEC-2b #705 (develop `ab0914ed`) · evidence: `docs/evidence/{r55,core,payments}/` · backlog ของรอบ 55 อยู่ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0"

- AC-214 ส่วน CI ยืนยันใน CI ของ #705 [run 46695833072](https://github.com/techpowerdev/medusa-ecom/actions/runs/46695833072): step `secret-scan` `success` ทุก 6 shard
  ด้วย 4/4 env "ไม่พบ secret" และ shard 6 มีบรรทัด `สแกน zip apps/storefront/test-results/sec-2-admin-auth-…/trace.zip: 37 entry`
- สิ่งที่ scanner พบระหว่างทำ SEC-2b (แก้ใน #705 ก่อน merge):
  1. trace "on" ของ `sec-2-admin-auth` เก็บรายการ order ของหน้าแรก dashboard ที่มีอีเมลลูกค้า (ของ spec อื่นใน DB เดียวกัน) → spec abort admin API ทุกตัวยกเว้น `/admin/users/me` (`page.route`) และ assert ว่ามีแค่ตัวนี้
  2. HTML report ของทุก run มีอีเมล `E2E_PROMPTPAY_REFUND_EMAIL` ใน title ของ step — ข้อความ `expect(x, msg)` ของ `ok()`/`completeCart` ใส่ body ของ response/JSON ของ order เสมอ →
     ใส่ body เฉพาะเมื่อล้ม + static guard กฎข้อ 30d4 (ไฟล์ที่ pay-19 ส่ง customer ผ่าน) + mutation; CLAUDE.md เพิ่มบทเรียนใน PR ปิดรอบ 55

### คำตัดสิน owner รอบ 55 (2026-12-01)
- ~~Q-R55-1~~ = ก (ADR-040 accepted — สแกนและไม่อัปโหลดเมื่อพบ แก้ ADR-037 ข้อ "อัปโหลด artifact เสมอ")
- ~~Q-R55-2~~ = ก (ไม่ครอบ JWT/cookie session ใน trace — Out of scope)
- PAY-22 กฎข้อ 25d (401 → `expireSession` + `notice=session_expired` แบบ CORE-102) ให้ทำ
- artifact e2e ที่อัปโหลดก่อนมี scanner: **ลบทั้งหมด (640 ตัว — ลบแล้ว)** และ **ไม่ rotate** `SEED_ADMIN_PASSWORD`
- release v0.5.1 (#696 `c7fd49b0`, tag `v0.5.1`) ก่อนเริ่มรอบ — session หลัก merge + tag ตามที่ owner สั่ง

## รอบ 56 — การ์ด flash แสดงสินค้า + บั๊ก UX ลูกค้า (ย้ายจาก ROADMAP ตอนปิดรอบ 56, 2026-12-02)

owner สั่ง 2026-12-02 · ตรวจกับ develop `759da22b`

ที่มา: backlog รอบ 48–55 (ข้อที่รับไปขีดฆ่าใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0") · เลขกฎ/AC อยู่ในหัวข้อ "Follow-up รอบ 56" ของแต่ละ spec:
spec 03 กฎข้อ 47–52 (AC-215–223, ADR-041 accepted 2026-12-02) · spec 06 กฎข้อ 31–33 (AC-230–233) · spec 04 กฎข้อ 60 (AC-234) · spec 01 กฎข้อ 166–175 (AC-235–246) ·
CORE-99 = spec 01 กฎข้อ 155 (AC-196 — ย้ายจากรอบ 43) · "เอกสาร R56" = PR เอกสารเปิดรอบ 56 · ∥ ทุกตัว เว้นที่ระบุ

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| PAY-29 | 06 | (ชำระเงิน) `placeOrder` 401 ล้าง JWT + notice; PromptPay จ่ายแล้ว/poll 401 → `payment_received` | เอกสาร R56 | ✓ | ☑ #715 (train #718) |
| PAY-30 | 06 | (ชำระเงิน) ข้อความ "จ่ายแล้ว แก้ตะกร้าไม่ได้" ทุก action แก้ตะกร้า (จำนวน/ลบ/วิธีส่ง/ที่อยู่) | เอกสาร R56 | ✓ | ☑ #716 (train #718) |
| PAY-31 | 06 | (ชำระเงิน) หน้าจ่าย order: ปุ่มบัตรกดได้หลัง decline, `validation_error` พร้อมเพย์, constant ซ้ำ | เอกสาร R56 | ✓ | ☑ #713 (train #718) |
| CORE-112 | 01 | (ชำระเงิน) radio ขั้น payment disabled ระหว่าง renew/รอ refresh + ไม่เด้งกลับ | เอกสาร R56 | ✓ | ☑ #717 (train #726) |
| CORE-113 | 01 | (ชำระเงิน/session) nav หน้า dynamic อ่าน cart สด (token ค้างไม่แสดงจำนวนเก่า) | เอกสาร R56 | ✓ | ☑ #714 (train #718) |
| CORE-114 | 01 | (ชำระเงิน — qa #717) Continue ขั้น payment ครั้งเดียวไป review แม้สลับ บัตร/พร้อมเพย์ ↔ manual (`Payment` remount) | CORE-112 (#717) | ✓ | ☑ #731 |
| FS-42 | 03 | (backend) route สินค้าของแคมเปญ `GET /store/flash-sales/:campaign_id/products` จาก target rule | เอกสาร R56 (ADR-041 accepted) | — | ☑ #712 |
| FS-43 | 03 | (storefront) หน้า "ดูทั้งหมด" `/<cc>/flash-sales/<id>` | FS-42 | ✓ | ☑ #719 (train #726) |
| FS-44 | 03, 04 | (storefront) การ์ดหน้าแรก: แถวสินค้า ≤ 4 + ลิงก์ "ดูทั้งหมด" + ป้าย sold out "สิทธิ์ราคาพิเศษหมดแล้ว" สี muted (+ แก้ spec 04 กฎข้อ 29a เอง) | FS-42; merge หลัง FS-43 | ✓ | ☑ #729 (train #730) |
| CORE-105 | 01 | ชื่อสินค้ายาวใน checkout ไม่ดันราคา + Select จำนวน disabled ระหว่างอัปเดต | เอกสาร R56 | ✓ | ☑ #725 (train #728) |
| CORE-106 | 01 | "ค่าจัดส่ง: คำนวณในขั้นถัดไป" ก่อนเลือกวิธีจัดส่ง | เอกสาร R56 | ✓ | ☑ #723 (train #728) |
| CORE-107 | 01 | อีเมลยาวไม่ล้น (order) / ไม่ตัดกลางโดเมน (checkout 1024) | เอกสาร R56 | ✓ | ☑ #720 (train #728) |
| CORE-108 | 01 | chip "Default option" ไทย + ctrl/cmd-click เลขหน้า + vouchers ใช้ Pagination ของ shadcn | เอกสาร R56 | ✓ | ☑ #724 (train #728) |
| CORE-109 | 01 | ป้าย `flash-card-sold-out` บรรทัดเดียวบนมือถือ (owner 2026-12-02: แยก task เอง ทำได้ทันที) | เอกสาร R56 | ✓ | ☑ #711 (train #718) |
| CORE-110 | 01 | overview: `listOrders`/GB-8 ล้ม → ข้อความ error ไม่ใช่ "ยังไม่มีคำสั่งซื้อ"/ว่าง | เอกสาร R56 | ✓ | ☑ #722 (train #730) |
| GB-34 | 04 | หน้ารายละเอียด draft order กลุ่ม → redirect หน้าจ่ายเงินของ order | เอกสาร R56 | ✓ | ☑ #721 (train #726) |
| CORE-111 | 01 | จำนวนบน PDP คงค่าหลัง login แล้วกลับหน้าสินค้า | เอกสาร R56 | ✓ | ☑ #727 (train #728) |
| CORE-99 | 01 | a11y ลิงก์/ปุ่ม: static ครอบทุกรูป, ~~"." ปุ่มสลับ~~ (→ SFUI-23), testid `cart-sign-in-link` (owner สั่ง 2026-12-02 — ย้ายจากรอบ 43) | — | ✓ | ☑ #708 |

- **ลำดับ** (owner 2026-12-02 — ขนาน): กลุ่มชำระเงิน PAY-29, PAY-30, PAY-31, CORE-112 (→ CORE-114), CORE-113 นำ · FS-42 → FS-43 ∥ FS-44 (build) ขนานไป (merge FS-43 ก่อน FS-44) ·
  ที่เหลือ (CORE-105..111, GB-34) ตามมา · CORE-99 ☑ #708
- **ไฟล์ร่วม** (ตัวที่ merge ทีหลัง sync): `lib/data/cart.ts` PAY-29 ↔ PAY-30 · `promptpay-payment/index.tsx` PAY-29 ↔ PAY-31 · `lib/data/flash-sales.ts` FS-43 ↔ FS-44 ·
  `flash-sale/index.tsx` (`CardFlashView`)/`product-preview` CORE-109 ↔ FS-43/FS-44 (CORE-109 ทำได้ทันที — FS-43/FS-44 ที่ชนไฟล์ sync ตามหลัง) ·
  `checkout/components/payment/index.tsx` + `payment-wrapper/payment-choice.ts` CORE-112 → CORE-114 (ต่อกัน ไม่ขนาน; ถ้า PAY-29 เปลี่ยน signature `usePlaceOrder` CORE-112 sync) · static ของ CORE-99 พบจุดใน nav → CORE-99 แก้เอง (CORE-97 ☑ #703)
- FS-43/FS-44 รัน e2e หน้าแรก/การ์ดสินค้าเดิมก่อน push (AC-223) · e2e Stripe (CI `storefront-e2e`; ในเครื่องเมื่อมี key): PAY-29, PAY-30, PAY-31, CORE-114 · integration หนัก: FS-42 (1 ไฟล์)
- ปิดโดยไม่มี task: backlog รอบ 51 "JWT ใช้ไม่ได้หลัง restart" ส่วน `/account` แสดงชื่อ, `/cart` ว่าง, เพิ่มลงตะกร้าเงียบ → CORE-102 ☑ #691 (AC-207); เหลือเฉพาะ nav หน้า dynamic = CORE-113

สถานะ ณ วันปิดรอบ: ทั้ง 18 task ☑ (ยังไม่ release) · PR: เอกสารเปิดรอบ #709 (+ เปิดรอบ 57 #710) · CORE-99 #708 · FS-42 #712 ·
train #718 (CORE-109 #711, PAY-31 #713, CORE-113 #714, PAY-29 #715, PAY-30 #716) · train #726 (FS-43 #719, CORE-112 #717, GB-34 #721) ·
train #728 (CORE-107 #720, CORE-106 #723, CORE-108 #724, CORE-111 #727, CORE-105 #725) · train #730 (CORE-110 #722, FS-44 #729) · CORE-114 #731 (develop `759da22b`) ·
evidence: `docs/evidence/{r56,core,payments,group-buying}/` · backlog ของรอบ 56 อยู่ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0"

- CORE-114 เพิ่มระหว่างรอบจาก qa #717 D1 (บั๊กลูกค้าจริงบน develop: เลือก manual หลังมี session Stripe แล้วต้องกด "ไปขั้นตอนตรวจสอบคำสั่งซื้อ" สองครั้ง) — spec 01 กฎข้อ 175, AC-246
- flaky ที่เห็นใน CI รอบนี้: `e2e/sfui-25a-manual-findings.spec.ts:57` AC-79 (#708; ซ้ำรอบ 51) — นอกนั้นไม่มี
- PR ปิดรอบ 56 แก้ถ้อยคำตาม review: spec 01 กฎข้อ 164a + spec 06 กฎข้อ 31a (`placeOrder`/`getPromptPayState` ไม่แยก "ไม่มี JWT แล้วได้ 401"; จุดที่ตรวจ `authorization` ก่อนยิงและ `/api/payment-return` แยก — #715), กฎข้อ 168c (โดเมนเป็นก้อน `inline-block max-w-full` — #720),
  AC-238 (ข) (นับบรรทัดจาก `top` ไม่ซ้ำ — #720), กฎข้อ 175a (remount ก่อน action คืนผลนับเวลาจากก่อนเรียก action — #731), spec 04 กฎข้อ 29a (ที่ไม่อ่านสด = `sold_out`/`progress_*` — #729)

### คำตัดสิน owner รอบ 56 (2026-12-02)
- ~~Q-R56-1~~ = ก (ADR-041 accepted — ทาง A + หน้า "ดูทั้งหมด" (i)) · ~~Q-R56-2~~ = ก (ใหม่ก่อน `created_at`) ·
  ~~Q-R56-3~~ = ก (ป้าย sold out ระดับแคมเปญ "สิทธิ์ราคาพิเศษหมดแล้ว" สี muted) — spec 03 "Open questions (รอบ 56)"
- บั๊ก UX: ข้อ 12 draft order กลุ่ม → หน้าจ่ายเงิน (GB-34), ข้อ 15 "คำนวณในขั้นถัดไป" (CORE-106), ข้อ 16 Select จำนวน disabled ระหว่างอัปเดต (CORE-105) ·
  CORE-109 แยกเป็น task เอง · CORE-99 สั่งทำ (ย้ายจากรอบ 43) · ลำดับขนาน กลุ่มชำระเงินนำ
- release v0.5.2 (#707 `d2032fa0`) ก่อนเริ่มรอบ — session หลัก merge + tag ตามที่ owner สั่ง

## รอบ 57 — ฟอร์ม react-hook-form + error รายช่อง, affiliate เลือกรายสินค้า (ย้ายจาก ROADMAP ตอนปิดรอบ 57, 2026-12-02)

owner สั่ง 2026-12-02 · ตรวจกับ develop `334ac4e3`

ที่มา: Q4 รอบ 48 + Q-R49-5/6 (spec 09 กฎ 94–110, AC-260–272 + AC-279–290, ADR-043 + ภาคผนวก ก/ข) · backlog affiliate `product_ids` owner 2026-11-27 (spec 05 กฎ 53–55, AC-273–278, ADR-044) ·
Depends "เอกสาร" = PR เอกสารรอบ 57 (#710; 26m เพิ่มโดย #750, 26n/26o เพิ่มโดย #752)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-26a | 09 | ฐาน: dependency 3 ตัว, `lib/forms`, `useActionForm`, `PasswordInput`/`RequiredMark` | เอกสาร | — | ☑ #734 (train R57-a #737) |
| SFUI-26b | 09 | login + สมัคร (no-JS คงได้) | 26a, CORE-99 | ✓ | ☑ #746 (train R57-c #748) |
| SFUI-26c | 09 | profile ชื่อ/เบอร์/รหัสผ่าน | 26a | ✓ | ☑ #745 (train R57-c #748) |
| SFUI-26d | 09 | ที่อยู่ในบัญชี (เพิ่ม/แก้) + schema ที่อยู่ | 26a | ✓ | ☑ #744 (train R57-c #748) |
| SFUI-26e | 09 | ที่อยู่ใบเสร็จในโปรไฟล์ | 26d | ✓ | ☑ #749 (train R57-d #753) |
| SFUI-26f | 09 | checkout ที่อยู่ทั้งฟอร์ม + `same_as_billing` | 26d, PAY-29, PAY-30, CORE-106, CORE-107 | ✓ | ☑ #751 (train R57-d #753) |
| SFUI-26g | 09 | โค้ดส่วนลด (error ใต้ช่อง) | 26a, PAY-29, PAY-30, CORE-106 | ✓ | ☑ #742 (train R57-c #748) |
| SFUI-26h | 09 | ฟอร์มคืนสินค้า | 26a | ✓ | ☑ #739 (train R57-b #747) |
| SFUI-26i | 09 | affiliate login/สมัคร | 26a | ✓ | ☑ #743 (train R57-b #747) |
| SFUI-26j | 09 | spinner ของ shadcn | เอกสาร, CORE-105, CORE-106, PAY-30, CORE-112 | ✓ | ☑ #736 (train R57-a #737) |
| SFUI-26l | 09 | ชุดช่องเข้าร่วมกลุ่ม (`group-join`) → RHF (owner Q-R57-5) | 26a | ✓ | ☑ #741 (train R57-c #748) |
| SFUI-26m | 09 | ลด JS ของฟอร์ม — จบขั้น 2 `zod/mini` (Q-R57-6 = ง) | 26e, 26f, เอกสาร #750 | — | ☑ #756 (train R57-e #758) |
| SFUI-26n | 09 | ฟอร์มที่ต้องมี JS ส่ง POST — ค่าไม่ลง URL (qa #743) | เอกสาร #752 | ✓ | ☑ #754 (train R57-e #758) |
| SFUI-26o | 09 | login/สมัคร affiliate ส่งได้แบบไม่มี JS (Q-R57-7 = ข) | เอกสาร #752 | ✓ | ☑ #755 (train R57-e #758) |
| SFUI-26k | 09 | ปิดงาน: ลบ component ร่วมเดิม + guard (AC-271) + guard zero-width | 26b–26j, 26l | — | ☑ #757 (train R57-e #758) |
| AF-29 | 05 | backend `scope.product_ids` + validation (ไม่จำกัดจำนวน — query เป็นชุด) | เอกสาร | — | ☑ #735 (train R57-a #737) |
| AF-30 | 05 | ย้าย product picker เป็น common | เอกสาร | ✓ | ☑ #733 (train R57-a #737) |
| AF-31 | 05 | ฟอร์มโปรแกรมเลือก/ลบสินค้า (รายการที่เลือกแบ่งหน้า) | AF-29, AF-30 | ✓ | ☑ #740 (train R57-c #748) |

- **ไฟล์ร่วม** (ตัวหลัง sync): `lib/data/customer.ts` 26b → 26c → 26d · `lib/data/cart.ts` 26f ↔ 26g ↔ PAY-29/PAY-30 · `e2e/sfui-26-forms.unit.spec.ts` 26a → 26j/26l/26m/26k ·
  `use-action-form.{ts,test.tsx}` 26m ↔ 26n · `account/components/{login,register}` 26b ↔ CORE-99 · `src/api/admin/affiliate/middlewares.ts` AF-29 (`bodyParser.sizeLimit`)
- release: train R57-a (AF-29, AF-30, SFUI-26a, SFUI-26j) อยู่ใน **v0.6.0** (#738 → main `b1cdffaa`, tag `v0.6.0` = รอบ 56 + train R57-a) · ที่เหลือ 14 task ☑ ยังไม่ release

สถานะ ณ วันปิดรอบ: ทั้ง 18 task ☑ (4 ตัว 🚀 v0.6.0) · PR: เอกสาร #710, #750 (26m), #752 (26n/26o) · train R57-a #737 · train R57-b #747 · train R57-c #748 · train R57-d #753 ·
train R57-e #758 (develop `334ac4e3`) · evidence: `docs/evidence/{storefront-forms-r57,affiliate}/` · backlog ของรอบ 57 อยู่ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0"

- เพิ่มระหว่างรอบ: SFUI-26m (bundle `/th/account` โต ~+105 KB gzip หลัง 26b–26d — review #746), SFUI-26n (qa #743: ฟอร์มที่ต้องมี JS ส่ง GET ค่าลง query string — security), SFUI-26o (owner Q-R57-7 = ข)
- session หลักตัดสินระหว่างรอบ: #744 ทาง (ก) map `fieldErrors` ของ `profile-billing-address` เป็นข้อความระดับฟอร์มชั่วคราวจน 26e · #755 แก้ open redirect ของ `countryCode` ใน `portalPath` ใน PR เดียวกัน ·
  AC-281 ข้อตรวจ ≤ 5% ไม่นับ `<script noModule>` polyfill (reviewer #756 ต่าง 0.000% เมื่อตัด) · 26k เพิ่ม guard zero-width/BOM ดิบใน `sfui-26-forms.unit.spec.ts` (review #751 N1)
- flaky ที่เห็นใน CI รอบนี้ (retry ผ่าน, PR ไม่แตะ — แจ้ง owner ตอน merge): `e2e/pay-19-promptpay-refunded-reload.spec.ts:118` (#745), `e2e/pay-15-promptpay-go-to-cart.spec.ts:21` (#754), `e2e/core-30-login-return.spec.ts:61` (#746) ·
  ในเครื่อง: `sfui-16` 16d AC-46 (workers=2 — qa #736)
- PR ปิดรอบ 57 แก้ถ้อยคำตาม review: spec 05 AC-273 `assignAttribution` → `planAttribution` (#735), AC-277 (4) หน้าละ 20 ของ multiple (#740) · spec 09 AC-268 (2) `AFFILIATE_RESERVED_CODES` → `RESERVED_CODES` (#743),
  AC-286 ยอมรับ auth identity ค้างจาก e2e สมัครรหัสสงวน (#752/#755), AC-271 (b) ตรวจทีละฟอร์ม (#757 N2), แถว 26m เรื่อง `sfui-26-forms.unit.spec.ts` (#757 N4), กฎ 108a/AC-281 `noModule`; `CLAUDE.md` หัวข้อ Stack บรรทัดฟอร์ม storefront

### บทเรียนรอบ 57
- tool เขียนไฟล์ของ agent แปลง escape zero-width (`​`) ใน test เป็นอักขระดิบ (#744, #745, #746, #751 + อีก 4 ไฟล์บน develop) → guard static ใน `sfui-26-forms.unit.spec.ts` (26k) + prompt ของ builder เตือน "escape เท่านั้น";
  guard static ใหม่ต้องให้ reviewer ลอง mutation (M1–M3 แบบ #745)
- train ที่รวม PR ซึ่ง import ซ้ำในไฟล์เดียวกัน (26b × 26c `lib/data/customer.ts`) resolve conflict แล้ว typecheck/vitest ล้ม → หลัง resolve ทุกครั้งรัน typecheck + vitest ทั้งชุดก่อน push
- e2e ที่ screenshot ทันทีหลังกด submit แบบ document navigation (ปิด JS) ได้ภาพ/ผลของหน้าก่อนโหลดเสร็จ (26b) → รอ `framenavigated` + `waitForLoadState` ก่อนตรวจ/ถ่าย

### คำตัดสิน owner รอบ 57 (2026-12-02)
- ADR-043 accepted (D1–D6 = ก) · ~~Q-R57-1~~ = รับ · ~~Q-R57-2~~ = `Controller` + `Field` (ไม่ add `form.tsx`) · ~~Q-R57-3~~ = คงกล่อง `register-email-exists` + ผูกช่อง ·
  ~~Q-R57-4~~ = stack ได้ · ~~Q-R57-5~~ = ย้าย `group-join` ด้วย → SFUI-26l
- ~~Q-R57-6~~ = ง (ขั้น 1 → วัด → ขั้น 2 `zod/mini`) + รับเกณฑ์ AC-281 → ADR-043 ภาคผนวก ก accepted · ~~Q-R57-7~~ = ข (affiliate login/สมัคร progressive) → ADR-043 ภาคผนวก ข
- ADR-044 accepted — ~~Q-R57-A1~~ = ไม่จำกัดจำนวนสินค้า
- release v0.6.0 (#738 `b1cdffaa`) = รอบ 56 + train R57-a ระหว่างรอบ · บรรทัด `CLAUDE.md` "ฟอร์ม storefront: react-hook-form + zod" อนุมัติ (ทำใน PR ปิดรอบ 57)

## รอบ 58 — บั๊กลูกค้าเห็นจาก backlog (ย้ายจาก ROADMAP ตอนปิดรอบ 58, 2026-12-08)

owner สั่ง 2026-12-07 (เดิม 4 ข้อจาก backlog ปิดรอบ 56/57 — หัวข้อเดิมใน ROADMAP "รอบ 58 — บั๊กลูกค้าเห็น 4 ข้อจาก backlog") · ตรวจกับ develop `6c90b197`

ที่มา: spec 06 กฎ 34–35, AC-291/292/296/297 (ADR-045 + ภาคผนวก ก/ข) · spec 01 กฎ 176–178, AC-293/298/299 · spec 09 กฎ 111–112, AC-294/295 ·
Depends "PR เอกสาร" = PR เอกสารรอบ 58 (#762, #763, #768, #772 — task ที่เพิ่มระหว่างรอบมาพร้อม PR เอกสารของตัวเอง)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| PAY-32 | 06 | (เงิน) cart ที่ complete แล้วไม่ใช่ตะกร้าอีก (`/cart`, nav, checkout, เพิ่มสินค้า) (กฎ 34a–f) | PR เอกสาร | ✓ | ☑ #767 |
| PAY-33 | 06 | (เงิน) ปุ่ม "ดูคำสั่งซื้อ" ลบ cookie cart ที่ complete แล้ว เมื่อยืนยันสด + พบ order (กฎ 34g, AC-296 — owner 2026-12-07 "ใส่") | PAY-32 | ✓ | ☑ #769 |
| PAY-34 | 06 | (เงิน) route no-JS `cart/add` ไม่สร้าง cart ใหม่ทับ cookie เมื่อ cart เดิมล้มชั่วคราว (กฎ 35, AC-297, ADR-045 ภาคผนวก ข — owner 2026-12-07) | PAY-32 ☑ | ✓ (qa no-JS) | ☑ #770 |
| CORE-116 | 01 | checkout: ช่อง shipping/อีเมลตาม cart ที่บันทึกล่าสุดเมื่อเปลี่ยนจากอีกแท็บ (กฎ 177, AC-298 — owner 2026-12-07, review #766) | SFUI-28 ☑ | ✓ | ☑ #771 |
| CORE-117 | 01 | checkout: checkbox `same_as_billing` ตามสถานะที่บันทึกใน cart เมื่อเปลี่ยนจากอีกแท็บ (กฎ 178, AC-299 — owner 2026-12-07, qa #771 O-1) | CORE-116 ☑ | ✓ | ☑ #773 |
| CORE-115 | 01 | `/cart`: error ของปุ่มลบไม่ดันคอลัมน์ราคา | PR เอกสาร | ✓ | ☑ #764 |
| SFUI-27 | 09 | label ของช่องที่ focus ไม่ถูก header บัง (ฟอร์ม `useActionForm`) | PR เอกสาร | ✓ | ☑ #765 |
| SFUI-28 | 09 | checkout: ช่อง billing ตาม `cart.billing_address` ที่บันทึกล่าสุด | PR เอกสาร | ✓ | ☑ #766 |

- **ไฟล์ร่วม** (ตัวหลัง sync): `lib/data/cart.ts` + notice + `e2e/pay-32-completed-cart-cookie.spec.ts` PAY-32 → PAY-33 · `modules/checkout/components/addresses/index.tsx` +
  `e2e/sfui-26f-checkout-field-errors.spec.ts` SFUI-28 → CORE-116 → CORE-117 · PAY-34 ไม่แตะ `cart.ts` (ใช้ `getOrSetCart` ตรง)
- release: owner ตัดสิน 2026-12-07 ว่า release ถัดไป = **v0.7.1** (รอบ 58 ทั้งหมด) — 🚀 2026-12-08 #775 (`e9689fed`), tag `v0.7.1` (owner merge, session หลักติด tag ตามที่ owner สั่ง)

สถานะ ณ วันปิดรอบ: ทั้ง 8 task ☑ · PR เอกสาร #762, #763, #768, #772 · evidence: `docs/evidence/r58/<TASK>/` (CORE-116: screenshot ของ qa อยู่ที่ `docs/evidence/r58/CORE-116/ac298-*.png`; e2e AC-298 บันทึกภาพเฉพาะเมื่อ `E2E_SAVE_EVIDENCE=1`
ไปที่ `docs/evidence/storefront-forms-r57/SFUI-26f/` ตาม `evidenceTarget` ระดับไฟล์ — ไม่ได้ commit) · backlog ของรอบ 58 อยู่ใน ROADMAP หัวข้อ "Backlog follow-up หลัง v0.4.0" (กลุ่ม "ปิดรอบ 58")

- เพิ่มระหว่างรอบ: PAY-33 (Q-R58-2 = ใส่ — ADR-045 ภาคผนวก ก), PAY-34 (qa/review #767 D-1 — ภาคผนวก ข), CORE-116 (review #766), CORE-117 (qa #771 O-1)
- flaky ที่เห็นใน CI รอบนี้ (retry ผ่าน, PR ไม่แตะ): `e2e/pay-27-promptpay-amount-changed.spec.ts:300` (d) (#766)
- PR ปิดรอบ 58 (#774) แก้ถ้อยคำตาม review: spec 06 แถว PAY-32 (ไฟล์ร่วม PAY-29/30 ที่ไม่จริงแล้ว) + ลบข้อสังเกตซ้ำใน Open questions (#762), AC-296 (ข) อ่าน cart ล้มแต่พบ order → หน้า confirmed
  และ AC-292 (ก) ปุ่มเป็นฟอร์มตั้งแต่ PAY-33 (#769), แถว PAY-34 ไฟล์จริง (#770), evidence PAY-33 (#763) · spec 01 กฎ 178 `savedSameAsBilling`, test plan/แถว CORE-117
  (`e2e/support/promotion.ts`, unit `src/core-117-same-as-billing-sync.test.ts`, evidence `r58/CORE-117`) (#772), evidence AC-298 ของ CORE-116 (#771)

### คำตัดสิน owner รอบ 58 (2026-12-07)
- ~~Q-R58-1~~ = ก: `/cart` ที่ตะกร้าถูกสั่งซื้อไปแล้ว = ว่าง + ข้อความ + ลิงก์คำสั่งซื้อ → ADR-045 accepted
- ~~Q-R58-2~~ = ใส่: ปุ่ม "ดูคำสั่งซื้อ" ลบ cookie เมื่อยืนยันสด + พบ order → PAY-33 (ADR-045 ภาคผนวก ก) · PAY-34 สั่งทำ (ภาคผนวก ข)
- CORE-116 (review #766) และ CORE-117 (qa #771 O-1) สั่งทำในรอบเดียวกัน · release ถัดไป = v0.7.1

## รอบ 59 — รหัสผ่าน/เบอร์ + บั๊กลูกค้าเห็น + ตะกร้าผสม + ตรวจสต็อกก่อนตัดเงิน (ย้ายจาก ROADMAP ตอนปิดรอบ 59, 2026-12-09)

เปิด 2026-12-08 (owner อนุมัติ: คำตัดสิน Q-R57-C1..C3 + บั๊กลูกค้าเห็นจาก backlog) · ตรวจกับ develop `7a03a758` (ชุดที่ 2–3 ตรวจกับ `a0814cf7`)

ที่มา: spec 09 กฎ 113–114, AC-300–302 · spec 01 กฎ 179–181, AC-303–305 · spec 06 กฎ 36–38, AC-306–307 + AC-313–320 (ADR-047 + ภาคผนวก) ·
spec 02 กฎ 44–46, AC-308–310 · spec 07 กฎ 31, AC-311–312 (ไม่มีเลขว่าง) · evidence `docs/evidence/r59/<TASK>/` (ผล test `r59/<TASK>-tests.txt`) ·
Depends "เอกสาร" = #777 + #778, "เอกสาร 2" = #790 (SEC-3, PAY-37, PAY-38), "เอกสาร 3" = #794 (PAY-38c)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| SFUI-29 | 09 | รหัสผ่านสมาชิกขั้นต่ำ 8 ตัว: สมัคร (client+server) + เปลี่ยนรหัส (client) — กฎ 113 (Q-R57-C1) | เอกสาร | ✓ | ☑ #785 (train #789) |
| SFUI-30 | 09 | ทุกที่อยู่ในบัญชีต้องมีเบอร์; checkout shipping บังคับ/billing ไม่บังคับ — กฎ 114 (Q-R57-C2) | เอกสาร | ✓ | ☑ #783 (train #789) |
| CORE-118 | 01 | notice หน้า login ไม่ถูก header บังหลัง redirect จากขั้น review — กฎข้อ 179 | เอกสาร | ✓ | ☑ #784 (train #789) |
| CORE-119 | 01 | `/cart` 1024–1279: ราคาหลักแสน + error ปุ่มลบไม่ล้นตาราง — กฎข้อ 180 | เอกสาร | ✓ | ☑ #779 (train #787) |
| CORE-120 | 01 | vouchers `?page=` เกินหน้าสุดท้าย → หน้าสุดท้าย — กฎข้อ 181 | เอกสาร | ✓ | ☑ #781 (train #787) |
| PAY-36 | 06 | เพิ่มลงตะกร้าล้มเพราะระบบ → "ลองใหม่" ไม่ใช่ "สินค้าหมด"/"ไม่พบสินค้า" — กฎข้อ 36 | เอกสาร | ✓ | ☑ #786 (train #789) |
| EV-29a | 02 | e2e ตะกร้าผสม flow หลัก + `data-line-id`/`data-requires-shipping` — กฎข้อ 44 | เอกสาร | — | ☑ #780 |
| EV-29b | 02 | e2e ตะกร้าผสม edge/ยกเลิก/คืนเงิน + D2 ค่าส่ง method Digital ค้าง — กฎข้อ 45 | EV-29a | ✓ | ☑ #788 (train #795) |
| EV-30 | 02 | cart เปลี่ยนเป็นต้องจัดส่ง → ยืนยันที่อยู่จัดส่ง (marker `billing_copy`) — กฎข้อ 46 | เอกสาร | ✓ | ☑ #782 (train #789) |
| SEC-3 | 07 | open redirect จาก `params.countryCode`: middleware ข้ามเฉพาะไฟล์ root — กฎข้อ 31 | เอกสาร 2 | — | ☑ #791 (train #795) |
| PAY-37 | 06 | session หมดตอนเพิ่มลงตะกร้า: `expireSession` ล้าง cookie cart พร้อม JWT — กฎข้อ 37 | เอกสาร 2 | ✓ | ☑ #793 (train #795) |
| PAY-38a1 | 06 | (backend) `GET /store/carts/:id/inventory-availability` → `confirmVariantInventoryWorkflow` — กฎข้อ 38a | เอกสาร 2 | — | ☑ #792 |
| PAY-38a2 | 06 | route เดียวกัน: `PROMOTION_ENDED` + cap/สิทธิ์ flash แบบ dry-run — กฎข้อ 38a2 | PAY-38a1 | — | ☑ #796 |
| PAY-38b1 | 06 | storefront ตรวจก่อน `confirmPayment`/ก่อนเปิด QR + `holdStockCheck` — กฎข้อ 38b–h | PAY-38a2 | — | ☑ #797 |
| PAY-38b2 | 06 | e2e สต็อก/flash cap/สิทธิ์หมดระหว่าง review (บัตร+พร้อมเพย์) — AC-317 | PAY-38b1 | ✓ | ☑ #799 (train #800) |
| PAY-38c | 06 | ตรวจซ้ำทุก 15 วิระหว่างแสดง QR พร้อมเพย์ → ซ่อน QR + ยกเลิก PI — กฎข้อ 38i | เอกสาร 3, PAY-38b1 | ✓ | ☑ #798 (train #800) |
| ~~PAY-35a/35b~~ | 06 | cart ซ้อนเมื่อเพิ่มพร้อมกันตอนยังไม่มี cart | — | — | ✕ owner ไม่แก้ (Q-R59-1) |
| ~~FS-45~~ | 03 | การ์ด group buy ของสินค้าที่อยู่ใน flash | — | — | ✕ owner ไม่แก้ (Q-R59-2) |

- merge: train R59-a #787 (CORE-119, CORE-120) · R59-b #789 (EV-30, SFUI-30, CORE-118, SFUI-29, PAY-36) · R59-c #795 (EV-29b, SEC-3, PAY-37) ·
  R59-d #800 (PAY-38b2, PAY-38c + evidence) · ตรง: EV-29a #780, PAY-38a1 #792, PAY-38a2 #796, PAY-38b1 #797 · เอกสาร #777, #778, #790, #794 + PR ปิดรอบ 59
- C3 (Q-R57-C3 = ข) ไม่มี task — แก้ถ้อยคำกฎ 101 spec 09 ใน #778
- **ไฟล์ร่วม** (ตัวหลัง sync): `lib/data/cart.ts` PAY-36 ↔ EV-30 · `modules/cart/components/item/index.tsx` CORE-119 ↔ EV-29a · e2e ที่กรอกที่อยู่/สมัคร SFUI-29 ↔ SFUI-30 ·
  `e2e/support/mixed-cart.ts` EV-29a → EV-29b · unit AC-313 (2) ของ PAY-37 เรียก `addToCart` ที่ PAY-36 เปลี่ยน · PAY-38a1 → a2 → b1 → {b2 ∥ c} (`promptpay-payment/index.tsx`)
- release: ยังไม่ release ณ วันปิดรอบ (develop = v0.7.1 + รอบ 59) · owner ตัดสิน 2026-12-09 Q-R59-C1 = **v0.8.0** (รอบ 59 ทั้งหมด) — 🚀 2026-12-10 #802 (`75ccd5a9`), tag `v0.8.0`
  (owner merge, session หลักติด tag + GitHub Release ตามที่ owner สั่ง) · Q-R59-C2 (backlog "ปิดรอบ 59" เป็นรอบ 60) = พักไว้ก่อน
- flaky ที่เห็นใน CI รอบนี้ (retry ผ่าน, PR ไม่แตะ — แจ้ง owner ตอน merge): `e2e/pay-19-promptpay-refunded-reload.spec.ts:118` AC-32 (train #787 — ล้มทั้ง 2 attempt
  ใน shard 6, rerun failed jobs 1 ครั้ง; ซ้ำรอบ 57 #745) · `e2e/pay-27-promptpay-amount-changed.spec.ts:240` (b) (#779) ·
  `e2e/payments-promptpay-already-paid.spec.ts:69` Stripe 429 `lock_timeout` ใน `support/promptpay-race.ts:101` (#782) ·
  train #789 (head `8ed38ace`) ล้ม 2 เรื่อง แก้บน train (`50a386a3`, re-review APPROVE): (1) `ev-29a` ทั้ง 4 ชุดค้างที่ `step=address` — semantic conflict: SFUI-30 #783 บังคับเบอร์จัดส่ง แต่ `fillShippingAddress` ของ EV-29a (`e2e/support/mixed-cart.ts`, merge ก่อน) ไม่กรอกเบอร์; (2) pay-26/pay-27 (a)375/(b) ล้มที่ `waitUntilHittable` (`e2e/support/stripe.ts`) `scrollIntoViewIfNeeded: Element is not attached` — ปุ่มถูก render ใหม่ระหว่างรอ → ย้าย scroll เข้ารอบ retry (อาการเดียวกับ pay-19 train #787)
- แก้ในรอบแล้ว (ไม่ลง backlog): ESC (0x1B) ใน `docs/evidence/r59/SEC-3-tests.txt` → train #795 · open redirect review #781 → SEC-3 · cookie cart หลัง 401 (qa #786 O-1) → PAY-37
- PR ปิดรอบ 59 แก้ถ้อยคำตาม review/qa: spec 06 กฎ 38c2 พร้อมเพย์ก่อนแสดง QR ได้ `review-payment-reset-notice` ไม่สร้าง QR อัตโนมัติ (#797, #799) และ AC-320 (ข)
  `stocked_quantity` = 2 (#798) · spec 01 AC-304 ฿999,999.99 + ancestor ที่ไม่ใช่ `display: contents` (#779) · spec 07 กฎ 31a หมายเหตุ `/.well-known/*` ต่อ AC-42 (#791) +
  checklist bump ข้อ 29 · ADR-047 "ผลที่ตามมา" อ้าง `requiredVariantFieldsForInventoryConfirmation` (#792) · เลข PR ในแถว task/AC ของ spec 01, 02, 06, 07, 09

### ข้อสังเกต qa ตะกร้าผสม บน `7a03a758` (owner 2026-12-08: เก็บ backlog / สั่งทำ)
- (D1) แท็บ A อยู่ review, แท็บ B ลบสินค้า → กด "ยืนยัน" ใน A ยังแสดงยอดเก่า + "ชำระเงินด้วยบัตรไม่สำเร็จ" ทั้งที่ PI ถูก cancel (ไม่ตัดเงิน) ต้อง reload เอง →
  backlog "ปิดรอบ 59" ใน ROADMAP
- (D2) ค่าส่งของ method Digital ค้าง = "฿0" → EV-29b · (O1) cart เปลี่ยนเป็นต้องจัดส่งแล้วข้ามการยืนยันที่อยู่ → EV-30
- (O2) voucher หมดตอนจ่ายบัตร → Stripe ตัดแล้วคืนอัตโนมัติ ลูกค้าเห็นสองรายการ → PAY-38 (race สั้นที่เหลือยังคืนเงินอัตโนมัติ)

### คำตัดสิน owner รอบ 59 (2026-12-08)
- ~~Q-R57-C1~~ = ก: รหัสผ่านสมาชิกขั้นต่ำ 8 ตัว + ข้อความไทย — สมัคร (`signupSchema` client/server) และเปลี่ยนรหัส (`profilePasswordSchema` ฝั่ง client) ไม่ใช้กับ login;
  middleware backend กันยิง `/auth/customer/emailpass/register` ตรง ไม่อยู่ในคำตัดสิน → SFUI-29
- ~~Q-R57-C2~~ = ค (ทางใหม่ — owner: "เบอร์ต้องใช้ในที่อยู่จัดส่ง") → SFUI-30 — เดิมที่อยู่ใบเสร็จในโปรไฟล์บังคับเบอร์ฝั่ง client อย่างเดียว (ค่าเดิมของ starter
  `bbbb7a73`) ส่วนที่อยู่จัดส่งไม่บังคับ · review #777: ที่อยู่ใบเสร็จของโปรไฟล์เป็นแถวหนึ่งใน `customer.addresses` (`is_default_billing`) ที่โผล่ในสมุดที่อยู่,
  ตัวเลือกที่อยู่ของ checkout และ `group-address-select` ของ group buy และใช้ server action ร่วม → owner เลือก (2026-12-08) **ทุกที่อยู่ที่บันทึกในบัญชีต้องมีเบอร์**:
  - บังคับเบอร์ทั้ง client และ server (schema เดียวกัน กฎ 96) ที่ `addressSchema` ของที่อยู่ในบัญชี: สมุดที่อยู่ (`add-address`/`edit-address-modal`), ที่อยู่ใบเสร็จในโปรไฟล์
    (`profile-billing-address`) และ server action ร่วม `addCustomerAddress`/`updateCustomerAddress` (`invalidAddress` ใน `lib/data/customer.ts`) —
    `billingAddressSchema` ไม่ต้องแยกอีก
  - checkout: ที่อยู่จัดส่ง (`shipping_address` ของ `checkoutAddressSchema`, `shipping-phone-input`) **บังคับ** · ที่อยู่ใบเสร็จของ cart (ไม่ติ๊ก `same_as_billing`
    และ cart digital-only — EV-7c) **ไม่บังคับ** (ไม่ได้บันทึกลงบัญชี) — planner แยก schema ของ shipping/billing ใน checkout
  - group buy ไม่แก้: เลือกจาก `customer.addresses` ซึ่งมีเบอร์ทุกแถวหลังแก้; ที่อยู่เก่าไม่มีเบอร์ไม่ต้องจัดการเพราะยังไม่ go-live (มีแต่ข้อมูลทดสอบ)
  - `updateCustomerAddress` ใส่ `phone` เฉพาะเมื่อมีค่า → spec 09 กฎ 114a/114d (ว่าง = `fieldErrors.phone`)
  - e2e ที่กรอกที่อยู่จัดส่ง/สมุดที่อยู่โดยไม่ใส่ `shipping-phone-input`/`phone-input` ต้องเพิ่มเบอร์ (builder grep ใน `e2e/` และ helper ใน `e2e/support/`)
- ~~Q-R57-C3~~ = ข: แก้กฎ 101 spec 09 ให้ checkout เป็นข้อยกเว้น "ค่าที่กรอกยังอยู่" เมื่อปิด JS — ไม่แก้โค้ด
- ~~Q-R59-1~~ = ไม่แก้ → PAY-35a/35b ✕ (cart 2 ใบเมื่อเพิ่มพร้อมกันตอนยังไม่มี cart — ยอมรับ); ADR-046 (proposed: route `POST /store/customers/me/active-cart`
  + `acquireLockStep` ต่อ customer) ถูกลบเพราะไม่ใช้ — ถ้ากลับมาทำต้องเขียน ADR ใหม่ (review #778: ส่ง `sales_channel_id` จาก publishable key ด้วย)
- ~~Q-R59-2~~ = ไม่แก้ → FS-45 ✕ ราคาการ์ด flash (฿800) และ group buy (฿900) ถูกตามจริง (spec 03 กฎข้อ 6c)
- ~~Q-R59-3~~ = ก ปิด ไม่แก้ — `edit-address-button` เลยขอบ 16px เป็นผลของ spec 09 กฎ 84 (`-mr-4`); CORE-119 เหลือเฉพาะราคาใน `/cart`
- owner สั่งเพิ่มจากผล qa ตะกร้าผสม: EV-29 แยก a/b (รวม D2) · O1 → EV-30 · D1, O2 → backlog (O2 ปิดโดย PAY-38 ภายหลัง)
- ชุดที่ 2 (PAY-38): ~~Q-R59-4~~ = ก → ADR-047 accepted (route เรียก `confirmVariantInventoryWorkflow`) · ~~Q-R59-5~~ = ข → ตรวจ cap/สิทธิ์ flash
  + `PROMOTION_ENDED` แบบ dry-run → PAY-38a2 · ตรวจไม่ได้ (backend ล่ม) = ไม่ตัดเงิน ให้ลองใหม่ · SEC-3 (review #781), PAY-37 (qa #786 O-1) สั่งเข้ารอบ
- ชุดที่ 3: PAY-38c ตรวจซ้ำระหว่างแสดง QR (ADR-047 ภาคผนวก — ถ้อยคำ "race ที่ owner ยอมรับ" ของ QR ที่เปิดอยู่ยกเลิก) · ~~Q-R59-6~~ = ก ตรวจไม่ได้ติดกัน 3 ครั้ง (~45 วิ)
  → ซ่อน QR + พยายามยกเลิก PI + `STOCK_CHECK_QR_FAILED_MESSAGE` (spec 06 กฎข้อ 38i(6))
- session หลักตัดสิน (แจ้ง owner): ถ้อยคำกฎ 38c2 ตามพฤติกรรมจริง (พร้อมเพย์ก่อน QR → reset notice ไม่สร้าง QR ใหม่ — ตรงกฎ 38i(4)) แก้ใน PR ปิดรอบ

## รอบ 60 — LINE Login ผ่าน LIFF SDK (browser + LINE app) (ย้ายจาก ROADMAP ตอนปิดรอบ 60, 2026-12-13)

เปิด 2026-12-12 (owner สั่ง; ไม่แตะแอดมิน) · ปิด 2026-12-13 ที่ develop `e6ca1239` · spec 11, ADR-048 accepted 2026-12-12 · AC-321–AC-357 ·
Depends "spec" = #804 (spec 11 + ADR-048) · LIFF app ตัวเดียว (endpoint `/th`), npm `@line/liff` 2.32.0, OTP 6 หลัก, Add friend option = On (aggressive) + บันทึกสถานะเพื่อน

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| LINE-1 | 11 | provider `line` (id_token → verify, lock กฎ 4a, สถานะเพื่อน) | spec | — | ☑ #805 |
| LINE-2 | 11 | ลงทะเบียน + `authMethodsPerActor` + boot guard + verify จำลอง + guard `POST /store/customers` | LINE-1 | — | ☑ #806 |
| LINE-3a | 11 | verification provider `line_otp` (OTP 6 หลัก, HMAC กุญแจย่อย, จำกัดผิด, กรอบ 24 ชม.) | LINE-2 | — | ☑ #807 |
| LINE-3b | 11 | ขอ OTP: route + เพดานต่อ identity/ต่ออีเมล + subscriber + ปิด request ของ Medusa | LINE-3a | — | ☑ #811 |
| LINE-3c | 11 | ยืนยัน OTP + ปิด confirm ของ Medusa (+ AC-357 ตั้งอีเมลหลัง verify — review #813) | LINE-3b | — | ☑ #813 |
| LINE-4 | 11, 05 | affiliate: แหล่งอีเมล + ยืนยัน + ตรวจซ้ำ | LINE-3c | — | ☑ #816 |
| LINE-5a | 11 | เชื่อม LINE + สถานะ (customer + affiliate) | LINE-2 | — | ☑ #808 |
| LINE-5b | 11 | ยกเลิกเชื่อม (customer + affiliate) | LINE-5a | — | ☑ #810 |
| LINE-6a | 11 | `@line/liff` + หน้า LINE ร้าน + ปุ่ม + login + ทางล้ม + CI | LINE-2 | ✓ | ☑ #809 |
| LINE-6c | 11 | `liff.state` บน `/th` + เครื่องใช้ร่วม + `getFriendship` + SDK โหลดเฉพาะหน้า LINE | LINE-6a | ✓ | ☑ #812 |
| LINE-6b | 11 | สมัครด้วย LINE: สร้างทันที/ยืนยัน OTP/บัญชีซ้ำ | LINE-3c, LINE-6c | ✓ | ☑ #817 |
| LINE-7 | 11 | โปรไฟล์ customer: เชื่อม/ยกเลิก | LINE-5b, LINE-6b | ✓ | ☑ #818 |
| LINE-8a | 11 | portal: หน้า LINE + หน้ากรอกข้อมูลสมัคร | LINE-4, LINE-6b | ✓ | ☑ #819 |
| LINE-8b | 11 | portal: เชื่อม/ยกเลิกใน Profile + รวมปุ่ม LINE เป็น component เดียว | LINE-5b, LINE-8a | ✓ | ☑ #821 |
| LINE-11 | 11 | `production.md`: ค่า LINE console, smoke test, go-live + `check:go-live` | LINE-2, LINE-6a | — | ☑ #815 |
| LINE-N1 | 11 | follow-up #805/#808/#810/#811: compensation link ลบ key จริง, lock แยก step, `LINE_AUTH_BUSY` → `LINE_LINK_BUSY` | LINE-5b | — | ☑ #814 |
| LINE-N2 | 11 | follow-up: e2e AC-342 flaky (redirect ของ stub ใน step ถัดไป) + provider create identity ชนกัน | LINE-6c, LINE-N1 | — | ☑ #820 |
| LINE-N3 | 11 | follow-up Q-R60-C1: cookie pending ของการสมัครด้วย LINE 1800 → 600 วิ | LINE-6b, LINE-8a | — | ☑ #822 (merge หลังเปิด PR ปิดรอบ) |

- merge: ทุกตัวตรง ไม่มี train — ลำดับ #805 → #806 → #807 → #808 → #809 → #810 → #811 → #812 → #813 → #814 → #815 → #816 → #817 → #818 → #819 → #820 → #821 → #822 (LINE-N3) · เอกสาร #804 + PR ปิดรอบ 60 #823
- ไฟล์ร่วม: `src/api/middlewares.ts` LINE-2/3b/3c/4/5a/5b · `medusa-config.ts` LINE-2 → 3a · `lib/data/line-auth.ts` LINE-6a → 6c → 6b → 8a · `ci.yml` LINE-6a · `production.md` LINE-11
- evidence: `docs/evidence/line-login/<TASK>/` (task ที่มี UI)
- flaky ใน CI รอบนี้ (retry ผ่าน): `e2e/line-6c-liff-state.spec.ts:85` (ต้นเหตุ: screenshot ท้าย step ของ fixture `step` ถ่ายพร้อม `location.replace` ของ stub — แก้ใน LINE-N2) ·
  `e2e/flash-sale-fs14.spec.ts:203` AC-20 375px ราคา flash ในกรอบการ์ด (CI #819 — ยังไม่แก้, ลง backlog "ปิดรอบ 60")
- PR ปิดรอบ 60 แก้ถ้อยคำตามโค้ด: spec 11 Non-functional (provider ใช้ `locking.execute` ไม่ใช่ `acquireLockStep` — #805), กฎ 2/AC-321 (`flow: "redirect"` จาก `validateCallback` — #805),
  กฎ 4a (create ชน — N2), กฎ 17 asset `public/images/line/` (#809, #818), workflow unlink lock สอง step (#810), แถว LINE-7 path `modules/line/components/line-link` (#821),
  รายการ error เพิ่ม `LINE_AUTH_BUSY` (401 ไม่มี code), ตาราง "What Medusa gives" (`setAuthAppMetadataStep`) · ADR-048: รายการ test ตอน bump (AC-357 + compensation `updateAuthVerifications`)
  + ข้อเท็จจริง Medusa 2.23.1 ที่พบระหว่างทำ (#810/#811/#813/#814/#816/N2)
- บทเรียนรอบ 60 → `CLAUDE.md` หัวข้อ "บทเรียนที่ต้องไม่ทำผิดซ้ำ" (task id follow-up `<PREFIX>-N<เลข>`, ตรวจ develop ขยับก่อน merge, merge JSON ของ `updateAuthIdentities`,
  ตรวจก่อนเขียน, `acquireLockStep` แบบ array, log ผ่าน stdout ใน jest worker, cookie pending)

### คำตัดสิน owner รอบ 60
- 2026-12-12: Q-R60-1..4, Q-R60-5 = (ก) identity เดียว, Q-R60-6 = ยืนยันอีเมลในรอบนี้ (OTP 6 หลัก ไม่มีลิงก์), Q-R60-7 = backlog, Q-R60-8 = ไม่ได้,
  Q-R60-9/D8 = Add friend option On (aggressive) + บันทึกสถานะเพื่อน, Q-R60-10 = (ก), D4 = LIFF app ตัวเดียว, D5 = npm `@line/liff`, ออกแบบใหม่ = LIFF SDK อย่างเดียว (ตัด OAuth redirect),
  ADR-048 accepted (spec 11 หัวข้อ "คำตัดสิน owner")
- 2026-12-13 (ระหว่างรอบ, review #811): OTP ใน `notification.data` เป็น ciphertext แบบ EV-4 (spec 11 กฎ 7c)
- 2026-12-13 ปิดรอบ: ~~Q-R60-C1~~ = ลดอายุ cookie pending เหลือ 10 นาที → LINE-N3 · ~~Q-R60-C2~~ = **ยังไม่ release** (รอ smoke test กับ LINE จริง หรือรวมรอบถัดไป)
- backlog ที่ owner ตัดสินแล้วว่าไม่ทำรอบ 60: ปุ่มชวนเพิ่มเพื่อน OA ซ้ำ (`liff.requestFriendship`), webhook `follow`/`unfollow`, แจ้งเตือนทาง LINE (voucher/ผลซื้อกลุ่ม/แจ้งชำระ),
  ตั้งรหัสผ่านให้บัญชี LINE อย่างเดียว (Q-R60-7)

## รอบ 61 — CI นิ่ง + LINE hygiene (ย้ายจาก ROADMAP ตอนปิดรอบ 61, 2026-12-14)

เปิด 2026-12-14 (owner อนุมัติ — จาก backlog "ปิดรอบ 60" กลุ่ม A, B, D + E ข้อ OTP) · ปิด 2026-12-14 ที่ develop `b94be70d` · spec 03 (FS-N1), 07 (OPS-N1), 11 (LINE-N4..N8) ·
ADR-049 accepted 2026-12-14 · AC-358–366 · Depends "PR เอกสาร" = #824 · ยังไม่ release (รวมกับรอบ 60 — รอ smoke test LINE จริง, เสนอ v0.9.0)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| OPS-N1 | 07 | fixture `step`: screenshot timeout 5 วิ + ไม่บัง error ของ body + unit ด้วย page ปลอม (กฎข้อ 32) | PR เอกสาร | — | ☑ #825 |
| FS-N1 | 03 | ยืนยันสาเหตุ #819 → `/store` คงราคา flash ระหว่างรอชุดใหม่ + test fs14 วัดแบบ retry (กฎข้อ 53) | PR เอกสาร | ✓ | ☑ #829 (train #832) |
| LINE-N4 | 11 | `create-affiliate-account` ถือ `auth-link:<identity>` + `setAuthAppMetadataKeyStep` | PR เอกสาร | — | ☑ #827 |
| LINE-N5 | 11 | `POST /store/customers` ถือ `auth-link:<identity>` (middleware — ADR-049) | LINE-N4 | — | ☑ #831 (train #832) |
| LINE-N6 | 11 | integration `POST /auth/<actor>/line` ยิงพร้อมกัน (test อย่างเดียว) | PR เอกสาร | — | ☑ #826 (train #832) |
| LINE-N7 | 11 | storefront hygiene (review #818/#821) + ชื่อแท็บ `intent=link` | PR เอกสาร | — | ☑ #828 (train #832) |
| LINE-N8 | 11 | OTP แล้วสร้าง customer ล้ม → ยืนยันซ้ำกู้ต่อด้วย refresh pending token (Q-R61-3 = ข, Q-R61-5 = ก) | PR เอกสาร | ✓ | ☑ #830 (train #832) |

- merge: #824 (spec + ADR-049) → #825 (OPS-N1) → #827 (LINE-N4) → train #832 (LINE-N6 #826, LINE-N7 #828, FS-N1 #829, LINE-N8 #830, LINE-N5 #831) · PR ปิดรอบ 61
- evidence: `docs/evidence/line-login/LINE-N4..N8-tests.txt` + `LINE-N8/` (qa), `docs/evidence/flash-sale/FS-N1-tests.txt` + `FS-N1/` (qa)
- ระหว่างรอบ: LINE-N8 หยุดถาม owner (Q-R61-5) เพราะ spec สมมติว่ากดยืนยันซ้ำได้ `LINE_EMAIL_NOT_ALLOWED` แต่ backend จริงตอบ `LINE_EMAIL_VERIFICATION_INVALID` (กฎ 7c)
- CI: `gh run rerun` run เก่าของ #829 ทำให้ run ของ head ใหม่ถูก cancel (concurrency group) · job ล้มที่ `playwright install-deps` เพราะ apt `packages.microsoft.com` ตอบ 403 (infra) →
  rerun เฉพาะ job ของ head ปัจจุบัน · shell ของ agent เริ่มที่ Node 20 (pnpm 12 ต้อง Node 22) · builder FS-N1 เปิด container `medusa-ecom-redis-1` ไว้
- PR ปิดรอบ 61 แก้: evidence `LINE-N5-tests.txt` (AC-360 ล้มเมื่อไม่มี middleware — reviewer #831 ยืนยัน red; ฉบับเดิมอ้างว่าผ่านก่อนแก้),
  `LINE-N4-tests.txt` (AC-358 (2) ผ่านบน develop อยู่แล้ว — test กันถอยหลัง), เลข PR ในแถว AC/Task ของ spec 03/07/11
- บทเรียนรอบ 61 → `CLAUDE.md` หัวข้อ "บทเรียนที่ต้องไม่ทำผิดซ้ำ" (rerun run เก่าแล้ว cancel head ใหม่, apt 403, Node 22 ใน PATH, ถ้อยคำ fixture `step` ตามกฎ 32e spec 07,
  planner ตรวจพฤติกรรม backend กับโค้ด/test จริงก่อนเขียน spec)
- follow-up → ROADMAP backlog "ปิดรอบ 61" (รวม LINE-N9, FS-N2, กลุ่ม C, portal ทางเดียวกับ LINE-N8)

### คำตัดสิน owner รอบ 61 (2026-12-14)
- ~~Q-R61-1~~ = (ก) แก้หน้า `/store` + test → FS-N1 · ~~Q-R61-2~~ = (ก) ไม่แก้ สมัคร LINE สองแท็บ (คงใน backlog "ปิดรอบ 60") ·
  ~~Q-R61-3~~ = (ข) storefront สร้าง customer ต่อ → LINE-N8 · ~~Q-R61-4~~ = (ก) ADR-049 accepted → LINE-N5 ·
  ~~Q-R61-5~~ = (ก) LINE-N8 กู้ทั้งเมื่อ confirm ได้ `LINE_EMAIL_VERIFICATION_INVALID` (เริ่มกู้เมื่อได้ INVALID) และ `LINE_EMAIL_NOT_ALLOWED`
- release: ยังไม่ release (ต่อจาก Q-R60-C2 — รอ smoke test LINE จริง)

## รอบ 62 — portal กู้ต่อ LINE + hygiene (ย้ายจาก ROADMAP ตอนปิดรอบ 62, 2026-12-15)

เปิด 2026-12-15 (owner อนุมัติ — จาก backlog "ปิดรอบ 61") · ปิด 2026-12-15 ที่ develop `c73f5fd2` · spec 03 (FS-N2), 11 (LINE-N9..N11) ·
ไม่มี ADR ใหม่ · AC-367–372 · Depends "—" = เฉพาะ PR เอกสาร #835 · ยังไม่ release (รวมกับรอบ 60–61 — รอ smoke test LINE จริง, เสนอ v0.9.0)

| Task | spec | งาน (สั้น) | Depends | UI/qa | สถานะ |
|---|---|---|---|---|---|
| LINE-N9 | 11 | unit middleware lock สมัคร customer (กฎ 22c/22d, map busy) — test อย่างเดียว | — | — | ☑ #836 |
| LINE-N10 | 11 | portal: กดยืนยัน OTP/สมัครซ้ำหลังสำเร็จแต่ response หาย → กู้ต่อ (กฎ 25) | — | ✓ | ☑ #838 (train #840) |
| LINE-N11 | 11 | `account/line/complete` วางฟอร์มแนวเดียวกับฟอร์ม login (กฎ 26) | — | ✓ | ☑ #837 (train #840) |
| FS-N2 | 03 | `/store` action flash ล้ม → ไม่มี unhandled rejection + ราคาปกติ + deps `idsKey` (กฎข้อ 54) | — | ✓ | ☑ #839 (train #840) |

- merge: #835 (spec) → #836 (LINE-N9, merge ตรง) → train #840 (LINE-N11 #837, LINE-N10 #838, FS-N2 #839) · PR ปิดรอบ 62 · ไม่มี PR ย่อยค้าง/CANCELLED
- evidence: `docs/evidence/line-login/LINE-N9..N11-tests.txt` + `LINE-N10/`, `LINE-N11/` (qa), `docs/evidence/flash-sale/FS-N2-tests.txt` + `FS-N2/` (qa) — qa ไม่พบ defect
- ตัดสินโดย planner (owner ไม่เปลี่ยนก่อน merge): กฎ 25b กู้ขั้นสมัครด้วย · กฎ 26 แนวเดียวกับฟอร์ม login · กฎข้อ 54b ราคาปกติเมื่อ action ล้ม
- PR ปิดรอบ 62 แก้: เลข PR ในแถว AC/Task ของ spec 03/11 · Out of scope ของ spec 11 รอบ 62 ระบุว่า reload แล้ว "ขอรหัสใหม่" ได้ `LINE_EMAIL_NOT_ALLOWED`
  ไม่อยู่ในทางกู้ของกฎ 25 (review #835 nit 1, สอดคล้อง Q-R61-5)
- ไม่มีเหตุการณ์ผิดพลาด → ไม่มีบทเรียนใหม่ใน `CLAUDE.md`
- follow-up → ROADMAP backlog "ปิดรอบ 62"

### คำตัดสิน owner รอบ 62 (2026-12-15)
- อนุมัติรอบ 62 (4 task จาก backlog "ปิดรอบ 61") · ไม่มีคำถามค้าง · release: ยังไม่ release (ต่อจาก Q-R60-C2 — v0.9.0 รวมรอบ 60–62 รอ smoke test LINE จริง)
