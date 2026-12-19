# QA XP-N7 — portal: notice เกินเพดานยอดสุทธิแทนปุ่มถอน (PR #872)

spec: `docs/spec/12-affiliate-xendit-payout.md` กฎ 26, AC-397 · ตรวจบน prod build (`medusa start` + `next start`) พร้อม Xendit จำลอง
commit `edabe7113` · ค่าธรรมเนียม ฿15 · เพดานยอดสุทธิ ฿2,000,000

| AC | Result | Evidence |
|----|--------|----------|
| AC-397 | pass | 01-withdraw-above-maximum-375.png (builder), 02-above-maximum-1280.png; e2e `xp-9-portal-withdraw.spec.ts` "AC-397" ผ่าน; Vitest `withdraw-card.test.tsx` 29/29 |

## ตรวจเพิ่มจากมุม affiliate (375 และ 1280)
| เคส | Result | Evidence |
|-----|--------|----------|
| สุทธิ 2,000,000.01 → notice `above_maximum` ภาษาไทย ไม่มีปุ่ม; POST ตรงได้ 400 `AFFILIATE_WITHDRAWAL_ABOVE_MAXIMUM` | pass | 02-above-maximum-1280.png |
| สุทธิ 2,500,000 → notice เกินเพดาน | pass | ผล test QA-2 |
| สุทธิเท่าเพดาน 2,000,000 → มีปุ่ม; dblclick ยืนยัน → backend รับ 1 แถว (เข้าบัญชี ฿2,000,000) → notice คำขอค้าง | pass | 03-at-maximum-requested-1280.png |
| มีคำขอค้างและยอดใหม่เกินเพดาน → `in_progress` (ลำดับเหตุ) | pass | ผล test QA-3 |
| ไม่มีบัญชีรับเงินและยอดเกินเพดาน → `payout_info` (ลำดับเหตุ) | pass | ผล test QA-5 |
| ยอด ฿400 / ฿0 → `below_minimum`, `net_amount` null ไม่พัง, ไม่ render ยอดสุทธิ, ไม่มี "-฿" | pass | 04-below-minimum-375.png |
| ไม่ล้นแนวนอนที่ 375 และ 1280 ทุกเคส, ข้อความไทย | pass | ผล test QA-1–7 |

## Negative / edge case
| เคส | Result | Evidence |
|-----|--------|----------|
| เปิด dialog ที่ยอดเท่าเพดาน แล้วยอดเพิ่ม ฿0.01 → ยืนยัน = "ยอดที่ถอนได้เปลี่ยนไปแล้ว…" ไม่สร้าง payout; reload → notice เกินเพดาน | pass | ผล test QA-6 |
| ต่อจากข้างบน กดยืนยันซ้ำด้วยยอดใหม่ → "ยอดสุทธิเกินเพดานการโอนต่อครั้ง กรุณาติดต่อร้าน" ไม่สร้าง payout | pass | 05-reconfirm-above-maximum-375.png |
| กดยืนยันซ้ำสองครั้ง (dblclick) ที่ยอดเท่าเพดาน → payout 1 แถว | pass | ผล test QA-3 |

## e2e ที่อ้างหน้า portal Payouts (รันในเครื่อง `--workers=1`)
`xp-9-portal-withdraw.spec.ts`, `affiliate-portal-pages.spec.ts`, `affiliate-portal-polish.spec.ts`, `xp-8b-payout-approve.spec.ts` — ผ่าน 11/11

## ข้อสังเกต (ไม่ block)
- N1: หลังยอดเปลี่ยนจนเกินเพดานระหว่างเปิด dialog ปุ่ม "ยืนยันการถอน" ยังกดได้ (backend ปฏิเสธถูกต้อง) — เป็นพฤติกรรมเดิมเหมือน below_minimum
- N2: ส่วนของ AC-397 ที่ว่า "ยอด ฿0 ไม่มี -฿" ไม่ได้ assert ใน test AC-397 (มีแค่ AC-387 ที่ตรวจว่า net ไม่ render) — QA ตรวจแล้วใน QA-4

Playwright HTML report (screenshot ทุก step) และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #872
