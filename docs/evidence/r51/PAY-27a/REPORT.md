# QA — PAY-27a (#656) ยอดเปลี่ยนที่ขั้น review → notice + ลิงก์เลือกวิธีชำระใหม่
spec: `docs/spec/06-payments-stripe.md` กฎข้อ 29a–29j (ส่วน 27a ตามข้อ 29j), AC-39 ส่วน 27a, AC-40 (e)
build: ปลาย stack `feat/FS-28-promotion-ended-storefront` @ baddc557 (มี #656 head 9e006aa3 รวมอยู่) — backend NODE_ENV=production build + medusa start, storefront build + start, Stripe test mode จริง + stripe listen (ชุด event ตรงกับ ci.yml), Chromium 1280 + 390/375
CI: report/trace ฉบับเต็มอยู่ใน CI artifact `e2e-evidence` ของ PR (14 วัน)

| AC | Result | Evidence |
|----|--------|----------|
| AC-39 27a unit: render Review + PaymentButton + PaymentWrapper ของจริง (notice + reselect ไม่ replace, Elements ไม่ unmount, render แรกไม่มี session → replace, requires_more/ยอด 0 ไม่ replace, checkoutRedirectStep("review") = null) | pass | Vitest `src/pay-27-review-payment-reset.test.ts`, `src/ev-7c-digital-only-checkout.test.ts` (ไฟล์ที่ PR แตะ 215 tests; ทั้งชุด 2190 ผ่าน) |
| AC-39 e2e (f) manual: ใส่โค้ด → notice → ลิงก์ → เลือกใหม่แล้วชำระได้ | pass | e2e `pay-27-promptpay-amount-changed.spec.ts` (f) |
| AC-39 e2e (g) กฎข้อ 29i: URL ยัง step=review 5 วินาที → reload ไป step=payment ไม่มี notice | pass | e2e (g) |
| AC-39 e2e (h) บัตร: notice (ไทย) ไม่ redirect ไม่มีปุ่มสั่งซื้อ → 4242 → order ยอดใหม่ | pass | e2e (h); มือ M2 บัตร order 546.50 = ยอดใหม่; 01-review-reset-notice-card-1280.png |
| กฎข้อ 29e: บัตร / manual / พร้อมเพย์ที่ยังไม่แสดง QR → notice role=alert + ลิงก์ | pass | มือ M2 ×3 provider; 02-review-reset-notice-promptpay-before-qr-1280.png |
| ถอดโค้ดที่ review (บัตร) → notice ไม่ redirect ใน 5 วินาที | pass | มือ M3 |
| หลังกดลิงก์ ปุ่มขั้น payment ไม่ล็อก ~10 วินาที | pass | unit `src/pay-27-payment-step-unlock.test.ts`; มือ M2: ปุ่ม enabled ภายใน 150 ms (manual), 153 ms (พร้อมเพย์→manual), 2.15 s (บัตร รวมเวลากรอกบัตร) |
| AC-40 (e) requires_more: QR + โค้ดใช้ไม่ได้ → session เดิมเป็น requires_more หน้าไม่เด้ง | pass | มือ M1 (status=requires_more, PI เดิม, reload ยัง review); e2e `pay-28-cart-edit-paid-guard.spec.ts` (เคส QR + โค้ดใช้ไม่ได้) |
| qa U-2: โค้ดใช้ไม่ได้ → กดแก้ไขวิธีชำระ → พร้อมเพย์ยังถูกเลือก | pass | มือ M1 1280/390; 03-u2-promptpay-still-selected-1280.png, 04-u2-promptpay-still-selected-390.png |
| e2e review เดิม (core-69, core-19f, sfui-3d-payment, pay-14, pay-15, payments-promptpay-fallback-cap) | pass | regression ชุด A 73/73; pay-19-* ไม่ได้รันในเครื่อง (ต้องใช้ secret ของ CI) ให้ CI |

## Regression
- ชุด A (27 spec ที่อ้าง checkout/review/payment/flash) ผ่าน 73/73
- ชุด B (68 spec ที่อ้าง /checkout หรือ /cart) ผ่าน 191 ล้ม 1: core-50-nav-narrow:171 (nav-menu-button ต่างจาก baseline 1.27px) — stack ไม่แตะ layout/nav/styles คาดว่าเป็น font ของ macOS ให้ CI ยืนยัน

## Negative / edge
| กรณี | ผล |
|------|----|
| เปลี่ยนจำนวนจากอีก tab ระหว่างอยู่ review → reload | ไป step=payment ไม่มี notice (ตรงข้อ 29e) |
| โค้ดใช้ไม่ได้ระหว่างแสดง QR | QR และ PI เดิมคงอยู่ เป็น requires_more |
| พร้อมเพย์ที่ยังไม่แสดง QR + ใส่โค้ด | ได้ notice (ไม่ renew) → เลือก manual แล้วได้ order ยอดใหม่ |
| defect | ไม่พบ |

## Screenshots
01-review-reset-notice-card-1280.png · 02-review-reset-notice-promptpay-before-qr-1280.png · 03-u2-promptpay-still-selected-1280.png · 04-u2-promptpay-still-selected-390.png
ภาพใน `docs/evidence/r51/PAY-27/` เป็นของ builder (#656/#657 — commit มากับ #657): `01-review-payment-reset-notice.png` = e2e (f)/(h) ของ 27a, `02-promptpay-amount-changed-{1280,375}.png` = e2e (a) ของ 27b
