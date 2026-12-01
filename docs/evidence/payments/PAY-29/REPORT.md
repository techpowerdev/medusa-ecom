# QA — PAY-29 (PR #715) session หมดอายุตอนสั่งซื้อ / จ่ายพร้อมเพย์

- spec: `docs/spec/06-payments-stripe.md` กฎข้อ 31, AC-230/231
- production build (backend `NODE_ENV=production` + `next build`/`start`), Stripe test mode + `stripe listen` ชุด event เดียวกับ CI
- e2e: spec ของ PR + `e2e/core-102-stale-jwt-401.spec.ts` 10/10; regression (`core-76`, `core-95`, `core-103`, `payments`, `pay-27`, `core-19f`) 40/40; edge spec ของ qa (ไม่ commit) 7/7

| AC | ข้อ | Result | Evidence |
|----|-----|--------|----------|
| AC-230 | manual + JWT เซ็นผิด → กดยืนยัน → หน้า login มี `notice=session_expired`, `return_to=/th/checkout?step=review`, notice ไทย, ไม่มี `_medusa_jwt` → login → กลับ review | pass | 01-place-order-session-expired.png, `e2e/pay-29-place-order-session-expired.spec.ts` |
| AC-230 | ครบวง: login แล้วกลับ review ตะกร้าเดิม (cart id เดิม) → สั่งซื้อสำเร็จ order เดียว | pass | qa E1 |
| AC-230 | บัตร 4242 ตัดเงินแล้วแต่ complete ได้ 401 → `/th/account?notice=payment_received` อย่างเดียว ไม่มี session_expired ไม่มีปุ่มจ่ายซ้ำ → login → orders มี 1 order | pass | 03-card-paid-401-payment-received.png (qa E6) |
| AC-231 | QR แสดง → JWT เสีย → จ่าย QR (test) → `notice=payment_received` ภายใน 30 วิ, cookie ถูกล้าง → login → 1 order ยอดตรง cart | pass | 02-promptpay-payment-received.png, `e2e/pay-29-promptpay-session-expired.spec.ts` |
| AC-231 | QR + JWT เสีย + ไม่จ่าย → `session_expired` + `return_to` review → login → review ตะกร้าเดิม | pass | 05-promptpay-unpaid-session-expired.png (qa E7) |
| AC-231 | poll หยุดหลัง 401: หลัง JWT เสียมี server action 1 ครั้ง, redirect ~3 วิ, หลัง redirect รอ 12 วิ (4 รอบ poll) ไม่มี action เพิ่ม | pass | qa E7 (log) |

## Edge case
| กรณี | ผล |
|------|----|
| E2 กดยืนยันรัว 3 ครั้งตอน JWT เสีย | pass — ไปหน้า login ครั้งเดียว notice ตัวเดียว ไม่เกิด order |
| E3 ลบ cookie JWT ทิ้ง (แทนเซ็นผิด) | pass — `return_to` review + `notice=session_expired` |
| E4 มือถือ 375 | pass — notice เต็มบรรทัด ไม่มี scroll แนวนอน (04-mobile-375-session-expired.png) |
| E5 `return_to` ไม่ปลอดภัย (`https://evil.example/th`, `//evil.example/th`, `/\evil.example`) + `notice=session_expired` | pass — login แล้วอยู่ `/th/account` host เดิม |
| restart backend ด้วย `JWT_SECRET` ใหม่ | ไม่ได้ทดสอบตรง — JWT ที่เซ็นด้วย secret อื่นให้ 401 แบบเดียวกัน |

## Defects / nit
- N1 (UX nit ไม่ทำให้ AC ล้ม — backlog): desktop 1280 ตำแหน่ง scroll ของขั้น review (scrollY=158) ติดไปหน้า login หลัง redirect → กล่อง notice ถูก sticky header บังครึ่งบน (notice top 34px, header bottom 64px) ซ้ำ 2/2 (ภาพ 01) — น่าจะมาจาก `router.push` ของ redirect 401 เดิม (CORE-103); 375 และ flow พร้อมเพย์ไม่เจอ

## Screenshot
`01-place-order-session-expired.png`, `02-promptpay-payment-received.png`, `03-card-paid-401-payment-received.png`, `04-mobile-375-session-expired.png`, `05-promptpay-unpaid-session-expired.png` — หน้า login ช่องอีเมลว่าง ไม่มีข้อมูลลูกค้า

Playwright HTML report และ trace ของ test ที่ล้ม: CI artifact `e2e-evidence-<i>` ของ PR #715
