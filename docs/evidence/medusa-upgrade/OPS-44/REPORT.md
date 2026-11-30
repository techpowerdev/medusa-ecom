# QA OPS-44 — Medusa 2.22.1 → 2.22.7 (PR #685, commit 7ee5aaf6) — spec 07 AC-63

สภาพแวดล้อม: `NODE_ENV=production pnpm --filter backend build` → `medusa start` (.medusa/server), storefront `next build`/`start`,
Stripe **test mode**, `stripe listen --events <ชุดเดียวกับ CI>` → `/hooks/payment/stripe_stripe`, DB/Redis ของ qa แยก
เทียบกับ develop ก่อน bump: `f691d839` (2.22.1) บน stack แบบเดียวกัน
Playwright report/trace ฉบับเต็ม: CI artifact `e2e-evidence-<shard>` ของ PR #685 (14 วัน)

หมายเหตุ: qa ทดสอบที่ 7ee5aaf6 (ก่อนแก้ตาม review) — commit หลังจากนั้น (d950974f fix ซื้อกลุ่ม `max_quantity`, e0eeb55d test `loadOra`, 44d56494 merge develop + SQL ใน runbook) มี integration/unit ครอบ และ CI ชุดเต็มของ PR

| Flow | ผล | หลักฐาน |
|------|----|---------|
| 1. ลูกค้าสมัคร/login/logout + JWT ค้าง CORE-14g (กฎ 26f) | ผ่าน | core-14g, core-4f, core-4h, core-73, core-14-buy-login, core-30, thai-ui-account ผ่านครบ; qa: สมัครผ่าน UI (ดับเบิลคลิก → customer 1 ราย) → logout (ไม่มี `_medusa_jwt`) → login ผ่าน UI |
| 2. สมัคร affiliate (`/auth/affiliate/emailpass/register` → `POST /affiliate/register`) + login portal | ผ่าน | affiliate-portal (AF-8a สมัคร/login/ระงับ, AF-21/22), affiliate-portal-pages, affiliate-tracking, affiliate-last-click ผ่านครบ |
| 3. cart → checkout → บัตร 4242 → order; พร้อมเพย์ QR → webhook → order | ผ่าน | payments AC-1/2/3/4/5/9, payments-order-pay (บัตร + พร้อมเพย์ของกลุ่ม) — `01-card-order-confirmed.png` |
| 4. flash: เกินสิทธิ์ได้ราคาปกติ (แถวแยก) PDP/cart/checkout/order, หมดเวลา, limit + ซื้อกลุ่ม join | ผ่าน | fs-33, fs-34, fs-21, fs-28, flash-sale-storefront, fs-24 (คืนเงินอัตโนมัติ), group-buy-join ผ่านครบ; qa: แถวแยกบน /cart, review, order details — `02-flash-split-cart.png` |
| 5. admin คืนเงินบัตร (บางส่วน/เต็มจำนวน) | ผ่าน | payments-refund AC-6 (฿100 → partially_refunded) — `03-admin-refund.png`; qa: คืนส่วนที่เหลือ ฿500 → `refunded`, Stripe refund 2 รายการ succeeded |
| 6a. admin production build ไม่มี error CSP ใน console (26g, #17763) | ผ่าน | qa สแกน 11 หน้า (orders, promotions, campaigns + flash widget, order detail, group-buying + detail, evouchers + pool, affiliate, variant + pool widget) ทั้ง `lng=en`/`th`: console error 0, `securitypolicyviolation` 0, HTTP ≥400 0; header ใหม่ `content-security-policy: frame-ancestors 'self'`, `x-frame-options: SAMEORIGIN`, `x-content-type-options: nosniff` |
| 6b. promotions/campaigns + สร้าง/แก้ `each`/`once` ที่มี `max_quantity` (26a0) | ผ่าน | ไม่มี `max_quantity` → 400 "application_method.max_quantity is required…" (each และ once); มี → 200; `across` ไม่มี → 200; แก้ผ่าน drawer ของ admin 2 → 5 บันทึกจริง; ล้างค่าใน UI → ฟอร์มกันไว้ (ค่าคง 5) — `04-admin-promotion-max-quantity.png`; core-64, flash-sale-admin-save/widget ผ่าน |
| 6c. หน้า group-buy/affiliate/e-voucher ของ admin (en/th) | ผ่าน | admin-i18n-{common,affiliate,group-buy,evoucher}, group-buy-admin-pages/form, affiliate-admin-programs, evoucher-admin-resend, pay-10 widget ผ่านครบ — `05-admin-th-group-buying.png` |
| 7. storefront ไม่ได้ 400 จาก `fields` (26h) | ผ่าน | backend http log ทั้งรอบ: 1,171 request มี `fields=` (รวมแบบมีจุด เช่น `category_children.id`, `*variants.calculated_price`) ไม่มี 400 เลย; 400 ทั้ง 7 รายการเป็นเคสที่ test ตั้งใจ; qa: network ของ browser บน PDP → cart → review → order details ไม่มี HTTP ≥400 |
| 8. เนื้อหาหลายภาษา CORE-7 (Translation module เป็นค่าเริ่มต้น) | ผ่าน | `/store/locales` = th-TH, en-US; `POST /admin/translations/batch` 200; `x-medusa-locale: en-US` ได้ชื่ออังกฤษ, ค่าเริ่มต้น/th-TH ได้ชื่อไทย; PDP storefront ยังแสดงชื่อไทย |
| 9. log บูต server + worker | ผ่าน | โหมด shared/worker/server ไม่มี warn/error เกี่ยวกับ translation/ora/module ซ้ำ (มีแค่ 3 บรรทัด `[medusa-config]` เดิมที่ develop ก็มี); lint ตอน build มี 4 warnings เท่ากับ develop; seed error "Search index … no active version" 14 บรรทัดเท่ากับ develop |

## Negative / edge case
| เคส | ผล |
|-----|----|
| webhook replay: ส่ง `payment_intent.succeeded` ของ order ที่ captured แล้วซ้ำ 2 ครั้ง (ลายเซ็นใหม่ถูกต้อง) | ผ่าน — 200/200, จำนวน order คงเดิม 33 → 33, capture 1 รายการ |
| webhook ลายเซ็นผิด | ตอบ 200 แล้ว subscriber ปฏิเสธ (`No signatures found…`) ไม่ประมวลผล — **เหมือน develop** |
| คืนเงินเกินยอดที่จ่าย (501 จาก 500) | ผ่าน — 400 "not allowed to refund more than the captured amount" |
| ยิงคืนเงินเต็มจำนวนพร้อมกัน 2 ครั้ง | ผ่าน — 200 + 400, Stripe มี refund เดียว 60000:succeeded |
| แคมเปญ flash หมดเวลา / เกิน limit / sold out | ผ่าน — fs-28 (`PROMOTION_ENDED`), fs-21, fs-24 (คืนอัตโนมัติ; บรรทัด "…trying to refund payment…" ตามหลัง `CART_COMPLETION_FAILED_AFTER_PAYMENT` ตาม runbook 26b) |
| กดสมัคร / save ซ้ำ | ผ่าน — สมัครด้วยดับเบิลคลิกได้ customer 1 ราย; flash-sale-admin-save, affiliate-portal AF-22 ส่ง POST ครั้งเดียว |
| ซื้อกลุ่ม: กลุ่มหมดเวลา / เกิน `max_units_per_person` | ผ่าน — group-buy-join |

## ข้อสังเกต (ไม่ใช่ defect ใหม่)
- `pay-11-promptpay-refund-reason.spec.ts:67` ล้มเป็นบางครั้งด้วย `apiResponse.text: Response has been disposed` ที่ `support/promptpay-race.ts:182` (`route.fetch` ใน mock ของ test)
  - PR: ผ่าน 8/10 (ล้มเฉพาะใน stack แรกช่วงโหลดหนัก; หลัง build ใหม่ผ่าน 6/6)
  - develop f691d839: ผ่าน 8/8
  - ความล้มอยู่ในชั้น harness ของ test ไม่มีอาการฝั่งแอป ให้ใช้สรุป flaky ของ CI (OPS-43) ยืนยัน
- `PAYMENT_WEBHOOK_SESSION_NOT_FOUND` ใน log เกิดจาก event ของบัญชี Stripe test ที่ใช้ร่วมกับ stack อื่น (`stripe listen` ได้ event ทั้งบัญชี)

ไม่ได้ทดสอบ: สร้าง promotion ผ่าน wizard ของ admin UI (สร้างผ่าน API แล้วแก้ผ่าน UI); คืนเงินพร้อมเพย์จริง (ไม่ได้ตั้ง `E2E_PROMPTPAY_REFUND_EMAIL` → pay-19 รอ CI)
