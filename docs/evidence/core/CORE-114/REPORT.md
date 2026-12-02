# QA — CORE-114 (PR #731) เลือก manual หลังมี session Stripe → continue ครั้งเดียวถึง review

- spec: `docs/spec/01-core-medusa.md` กฎข้อ 175, AC-246
- production build, Stripe test mode + `stripe listen` ของ qa, 1280 + 375
- e2e: `core-114-continue-after-remount` (3), `core-19f-switch-payment-method` (1), `pay-14-stale-session` (6) — 10/10; edge spec ของ qa 23/23 (ไม่ commit)

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-246 | (ก) บัตร → manual → คลิกครั้งเดียว → review "ชำระเงินแบบแมนนวล" → สั่งซื้อได้ order provider `pp_system_default` | pass | 01-card-to-manual-review-1280.png |
| AC-246 | (ข) พร้อมเพย์ → manual → คลิกครั้งเดียว → review → order manual | pass | 02-promptpay-to-manual-review-1280.png |
| AC-246 | (ค) manual → review → แก้ไข → บัตร 4242 → review "บัตรเครดิต/เดบิต" → payment `captured` provider `pp_stripe_stripe` | pass | 03-manual-to-card-review-1280.png |
| regression | `core-19f-switch-payment-method`, `pay-14-stale-session` | pass | Playwright ในเครื่อง |

## Edge case (1280 และ 375)
| กรณี | ผล |
|------|----|
| คลิกถึง review 1.2–2.3 วินาที (action 1 ครั้ง → push review 1 ครั้ง) ไม่ต้องรอ refresh ที่ 5 วินาที | pass |
| สลับวิธีเร็ว 6 ครั้งแล้ว continue → review ด้วยวิธีล่าสุด (manual), cart มี session เดียว `[pp_system_default]` | pass |
| เลือกบัตรแล้วเปลี่ยนเป็น manual ทันทีก่อน session บัตรมา → review ด้วย manual | pass |
| กด continue รัว (3+1 คลิก) → server action 1 ครั้ง review 1 ครั้ง; "ยืนยันคำสั่งซื้อ" 2 ครั้ง → order เดียว | pass |
| network ช้า (CDP หน่วง 2 วินาที 400kbps) → review ใน 4.6 วินาที ไม่ค้างเงียบ | pass (04-throttle-review-375.png) |
| หน่วงผล action 7 วินาที → review ใน 8.3–8.5 วินาที | pass |
| ออกจากขั้น payment ระหว่างรอผล action ("แก้ไข" การจัดส่ง/ย้อนกลับ) รอ 12 วินาที → ไม่เด้งไป review เอง | pass |
| ออกแล้วกลับเข้า payment ใหม่ รอ 12 วินาที → ยัง `step=payment` ไม่มี `payment-session-pending-error` (ค่าที่รอถูกล้างจริง) | pass (05-leave-then-return-payment-375.png) |
| ไม่ได้จำลองใน e2e: action สำเร็จแต่ cart ไม่ได้ session จนขึ้น error ที่ 10 วินาทีหลัง remount (กฎ 71) — ครอบด้วย unit (2) ของ PR | — |

## ข้อสังเกต (ไม่ใช่ defect)
- หน้า review เมื่อเลือก manual ช่อง "รายละเอียดการชำระเงิน" ยังแสดง "จะมีขั้นตอนเพิ่มเติมปรากฏขึ้น" — พฤติกรรมเดิม

## Defects
ไม่พบ

## Screenshot
`01-card-to-manual-review-1280.png`, `02-promptpay-to-manual-review-1280.png`, `03-manual-to-card-review-1280.png`, `04-throttle-review-375.png`, `05-leave-then-return-payment-375.png` — อีเมลถูก mask

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #731
