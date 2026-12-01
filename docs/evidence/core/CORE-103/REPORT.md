# QA CORE-103 (PR #692) — login/สมัครสำเร็จกลับหน้าเดิม ยกเว้นหน้า auth
Spec: `docs/spec/01-core-medusa.md` กฎข้อ 165, AC-208 · prod build (backend `NODE_ENV=production` + `medusa start`, storefront `next build`/`next start`) · Stripe test mode
ทดสอบที่ 4bb25386 (commit 39acb34c หลังจากนั้นแก้ nit ของ review — มี unit/e2e ครอบ + CI ชุดเต็ม) · มุมมองผู้ใช้ 1280 และ 390 (390 ใช้ `account-link` ในเมนูข้าง)
CI artifact: `e2e-evidence-<i>` (report ทุก test, trace เฉพาะ test ที่ล้ม)

| AC | Result | Evidence |
|----|--------|----------|
| AC-208 (ก) ไม่ล็อกอิน กดลิงก์บัญชี (1280 `nav-account-link` / 390 `account-link`) → `return_to` = path + query → login → กลับ URL เดิม: PDP ที่เลือก variant (`?ref=qa&v_id=<ตัวที่เลือก>` คงขนาด M), collection `featured?sortBy=price_asc&page=1`, store `?sortBy=…&page=2`, search `?q=เสื้อ shirt`, `/th/cart` (CORE-29 กู้ตะกร้า 1 แถว) | pass | ac208a-pdp-variant-after-login-1280.png; `e2e/core-103-login-return-to.spec.ts` (ก) 3/3 + QA 1280/390 |
| AC-208 (ข) token ค้าง (401) บนหน้าย่อยบัญชี → `?return_to=<หน้าย่อย>&notice=session_expired` → login → กลับหน้าย่อยพร้อม query — สถานการณ์จริง: restart backend ด้วย JWT_SECRET ใหม่ (ยืนยันว่า token เดิมได้ 401): 1280 `/th/account/addresses?from=qa`, 390 `/th/account/orders?page=1` | pass | ac208b-restart-orders-after-login-390.png; e2e (ข) |
| AC-208 (ค) หน้ากลุ่ม `/th/g/<token>?ref=…` กด `group-join-button` (e2e) และกดลิงก์บัญชี (QA `?ref=qa&utm_source=line`, 1280/390) → login → กลับหน้ากลุ่มพร้อม query | pass | e2e (ค) + ผล QA |
| AC-208 (ง) ลิงก์บัญชีบน `/th/verify-account`, `/th/account`, `/th/account?return_to=…`, `/th/affiliate/login` มี href `/th/account` (ไม่พก `return_to`) | pass | e2e (ง) + ผล QA |
| AC-208 (จ) `return_to` เป็นหน้า auth หรือค่าที่ไม่ปลอดภัย → login แล้วอยู่ `/th/account` บน host เดิม: 9 ค่าใน e2e + 21 ค่าจาก QA (ดู Negative) | pass | e2e (จ) 9/9 + ผล QA |
| unit `login-return.test.ts`, `core-103-login-return-to.test.ts`, side-menu, `core-102`/`core-76`/`core-95` | pass | 99/99 |

## Negative / edge
| กรณี | ผล |
|---|---|
| checkout ขั้น `?step=delivery` + token ค้าง (1280/390) | pass: `?return_to=%2Fth%2Fcheckout%3Fstep%3Ddelivery&notice=session_expired` → login → `/th/checkout?step=delivery` ตะกร้าเดิมกลับมา (แสดงขั้นที่อยู่เพราะ cart ยังไม่มีที่อยู่ — logic เดิมของ checkout) — qa-checkout-step-after-login-1280.png |
| หน้าย่อยบัญชีขณะไม่ล็อกอิน login ในฟอร์มบนหน้านั้นเลย | อยู่ URL เดิมพร้อม query |
| สมัครจากหน้า login ที่มี `return_to` = PDP | สมัครเสร็จกลับไป PDP ตรงตัว |
| login จาก `/th/verify-account?token=abc` / logout จากหน้าย่อย | ไป `/th/account` |
| `notice=payment_received` + `return_to=/th/store` | ไป `/th/account/orders` (payment_received มาก่อน) |
| เพิ่มลงตะกร้าขณะไม่ล็อกอิน (1280/390) | `/th/account?add_variant=<v>` → login → `/th/cart` 1 แถว reload ยัง 1 แถว (ไม่กลับ PDP — ทางที่ builder เลือกตามกฎ 26/AC-6) |
| security: `https://evil.com`, `//evil.com`, `/\evil.com`, `%2F%2Fevil.com`, `/%2F%2Fevil.com`, `%252F%252Fevil.com`, `/th/../..//evil`, `/th/..%2F..%2Fevil`, `/th/./store`, ยาว 603 ตัว, `/th/account/login`, `/th/account`, `/th/account/register?x=1`, `/TH/store`, `#frag`, `?token=`, `?payment_intent_client_secret=`, `?password=`, `javascript:`, tab, ช่องว่างนำหน้า | ทุกค่าไป `/th/account` บน host เดิม |
| หน้าที่มี query ลับ (`?token=`, `?password=`, `?client_secret=`) | ลิงก์บัญชีเป็น `/th/account` — ตัด `return_to` ทั้งค่า ตามกฎ 165c |
| ล็อกอินอยู่แล้วกดลิงก์บัญชี (URL มี `?return_to=`) | แสดง overview ไม่วน |
| กดเข้าสู่ระบบสองครั้ง / Back หลัง login / รหัสผ่านผิด | กลับหน้าเดิมครั้งเดียว / ไม่วน / คง `return_to` |

## Regression (prod build, path เต็ม)
`core-103-login-return-to`, `core-102-stale-jwt-401`, `core-14g-action-stale-jwt`, `core-76-place-order-outcome`, `core-77-cart-label-error`, `core-95-payment-received-notice`, `core-29-restore-cart`, `thai-ui-account`, `core-store` (รวม AC-6), `group-buy-join` → 50/50 pass

## ข้อสังเกต (backlog — ไม่ block)
- O1 `safeReturnTo` ไม่ปฏิเสธค่าที่ encode ซ้ำใน path (`/th/%252F%252Fevil.com`) → login แล้วไปหน้า 404 บน host เดิม (ไม่ใช่ open redirect)
- O2 query ที่มี `%2F`/`//` ในค่า (เช่น `/th/search?q=a%2Fb`) ถูกปฏิเสธทั้ง `return_to` → ไป `/th/account` (เข้มเกินแต่ปลอดภัย — กฎ 165c)
