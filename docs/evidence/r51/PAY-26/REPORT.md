# QA PAY-26 — Stripe customer เดียวต่อลูกค้า (PR #640)

spec: `docs/spec/01-core-medusa.md` กฎข้อ 157, AC-198, AC-199 · ADR-035
commit ที่ตรวจ: `93b10c38` (`feat/PAY-26-stripe-shared-customer`) · ตรวจวันที่ 2026-11-29 · node v22.23.3
สภาพแวดล้อม: backend build แบบ prod (`NODE_ENV=production`, `medusa start` จาก `.medusa/server`) :9591, storefront `next build` + `next start` :8591,
DB ของ qa เอง, Redis db 10, Stripe **test mode** จริง + `stripe listen` (ชุด event เดียวกับ CI) ไปที่ `/hooks/payment/stripe_stripe`
report/trace ฉบับเต็ม: CI artifact `e2e-evidence` ของ PR #640 (14 วัน)

## ตาราง AC

| AC | Result | Evidence |
|----|--------|----------|
| AC-157a (provider id/webhook เดิม) | pass | admin API `payment-providers` = `pp_stripe_stripe`, `pp_stripe-promptpay_stripe`, `pp_system_default`; region Thailand ผูกครบ 3 ตัว; webhook 286 ครั้งตอบ 200 ทั้งหมด (`check-stripe-webhooks.sh` ok) |
| AC-157c / AC-199 flow 1 — บัตร 4242 จ่ายสำเร็จ → เพิ่มที่อยู่ในบัญชี → ตะกร้าใหม่ → พร้อมเพย์ QR ไม่มี error → จ่ายสำเร็จ (1280 + 390 touch) | pass | 01-card-paid-then-address-promptpay-qr-1280.png, 02-card-paid-then-address-promptpay-qr-390.png, 03-promptpay-order-confirmed-1280.png |
| AC-157c flow 2 — พร้อมเพย์จ่ายก่อน → แก้ชื่อ + เบอร์ในโปรไฟล์ → ตะกร้าใหม่ → บัตร 4242 สำเร็จ (1280 + 390 touch) | pass | 04-promptpay-first-edit-profile-card-confirmed-1280.png, 05-promptpay-first-edit-profile-card-confirmed-390.png |
| AC-157c — Stripe มี customer 1 ตัวต่อลูกค้า, PaymentIntent ทั้งสองวิธีชี้ customer เดียวกัน | pass | ลูกค้า qa 4 คน: `customers.list({email})` = 1 ตัวทุกคน, PI บัตร + PI พร้อมเพย์ `customer` เท่ากันและ `succeeded`; DB: account holder 2 แถว (`pp_stripe_stripe` + `pp_stripe-promptpay_stripe`) `external_id` เดียวกันทุกคน |
| AC-198 (integration + unit) | pass | unit `stripe-shared-customer` 9/9 ในเครื่อง; integration `pay-26-shared-stripe-customer.spec.ts` RED/GREEN ใน `docs/evidence/r51/PAY-26-tests.txt` และ CI `backend (http *)` |
| AC-199 (e2e ของ PR) | pass | `e2e/pay-26-shared-stripe-customer.spec.ts` 1/1 (รันเดี่ยว + ในชุด regression) |
| regression flow จ่ายเงิน | pass | 51/51 (ดูด้านล่าง) |

order ทุกตัวใน flow 1/2 ตรวจผ่าน admin API ว่า `payment_status = captured` (พร้อมเพย์ผ่าน webhook จริง)

## ผลรัน test (Playwright chromium, workers 1)
- qa flow 1/2 × viewport 1280 และ 390 (`hasTouch`, `isMobile`) — 4/4 pass (2.1 นาที) — spec ของ qa ไม่ commit
- regression 17 ไฟล์ — **51 passed, 0 failed** (10.9 นาที): `core-19f-switch-payment-method`, `sfui-3d-payment`, `payments` (AC-1 บัตร 4242, AC-2 บัตร 3DS, AC-3 บัตรถูกปฏิเสธ, AC-4 พร้อมเพย์ + webhook, AC-5 หมดเวลา, AC-9), `payments-order-pay`, `payments-promptpay-already-paid`, `payments-promptpay-fallback-cap`, `payments-promptpay-race`, `payments-refund` (AC-6 คืนเงินบัตรจาก admin → Stripe refund จริง), `pay-9`, `pay-10`, `pay-11`, `pay-12`, `pay-14`, `pay-15`, `pay-17`, `pay-18`, `pay-26`
- ไม่รัน `pay-19` (ใช้ secret อีเมลคืนเงินพร้อมเพย์ — รอ CI)
- backend unit `src/modules/stripe-shared-customer` — 9/9 pass

## negative / edge case (API ตรง backend :9591)

| เคส | ผล |
|-----|----|
| E1 ลูกค้าใหม่ สร้าง session บัตร + พร้อมเพย์**พร้อมกัน**ครั้งแรก (สอง tab) | 200 / 200 ไม่ error; ได้ Stripe customer 2 ตัว — ตรงกับที่ ADR-035 และ spec ยอมรับไว้ |
| E2 กดซ้ำ: session บัตร 2 request พร้อมกันบน payment collection เดียว (ลูกค้าใหม่) | 200 / **400** `Account holder with provider_id: pp_stripe_stripe, external_id: cus_… already exists.`; Stripe customer 1 ตัว — พฤติกรรมเดิมของ Medusa (ทั้งสอง request ได้ key เดียวกันเหมือน develop) ไม่ใช่ regression; UI ไม่เจอเพราะ Next ส่ง server action ทีละตัว |
| E3 มี holder ครบ 2 ตัวแล้ว → แก้ชื่อ/เบอร์ + เพิ่มที่อยู่ → สลับ พร้อมเพย์/บัตร 4 รอบในตะกร้าใหม่ | 200 ทุกครั้ง, customer 1 ตัว |
| E4 มีที่อยู่ตั้งแต่แรก → พร้อมเพย์ → ลบที่อยู่ → บัตร | 200 / 200, customer 1 ตัว |
| E5 ไม่มี token สร้าง session พร้อมเพย์ | 401 (ไม่มี guest) |
| webhook replay: `payment_intent.succeeded` จริงของ PI บัตร + พร้อมเพย์ เซ็นใหม่แล้วส่งซ้ำ 2 ครั้งต่อ event (ส่งตรงไป backend ของ qa เท่านั้น) | ตอบ 200; order ยัง 2 ตัว payment ตัวละ 1 แถว `captured_at` เดิม — ไม่ซ้ำ |
| webhook ลายเซ็นผิด | route ตอบ 200 (Medusa ack ก่อนแล้วประมวลผลแบบ async) แต่ประมวลผลล้มที่ `constructWebhookEvent` ไม่มีผลกับข้อมูล — พฤติกรรมเดิมของ Medusa |

## defect
ไม่พบ defect ของ PR นี้

ข้อสังเกต (ไม่ใช่ defect ของ PR):
- O-1 (E2) ยิงสร้าง session ของ provider เดียวกันพร้อมกันได้ 400 จาก unique `(provider_id, external_id)` ของ account holder — เป็นของ Medusa 2.22.1 เหมือนบน develop; ใน storefront ไม่เกิดเพราะ server action ทำงานตามคิว
- O-2 ใน backend log มี `PaymentSession … was not found` จาก event ของ PaymentIntent ที่ไม่ได้อยู่ใน DB ของ qa (บัญชี Stripe test ใช้ร่วมกันหลายเครื่อง/agent — `stripe listen` ส่ง event ทุกตัวมา) ไม่กระทบผล
- O-3 หน้า order confirmed ไม่แสดงวิธีชำระเงิน — ยืนยันวิธีจ่ายจาก Stripe API/admin แทน (ภาพ 03–05 แสดงเฉพาะหน้า confirmed)
