# QA CORE-102 (PR #691) — JWT ใช้ไม่ได้ (401) → ล้าง cookie + หน้า login พร้อม notice
Spec: `docs/spec/01-core-medusa.md` กฎข้อ 164, AC-207 · prod build (backend `NODE_ENV=production`, storefront `next build`/`next start`) · สถานการณ์จริง: login (JWT_SECRET A) → restart backend ด้วย JWT_SECRET B (ยืนยันว่า token เดิมได้ 401)
ทดสอบรอบ 1 ที่ d80bab79
CI artifact: `e2e-evidence-<i>` (report ทุก test, trace เฉพาะ test ที่ล้ม)

| AC | Result | Evidence |
|----|--------|----------|
| AC-207 (ก) เปิด `/th/account` ตรง (1280, 390) และจาก `nav-account-link` → `?notice=session_expired`, ข้อความ "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่", ไม่มี `account-nav`/overview, cookie `_medusa_jwt` ถูกล้าง; login ใหม่ → overview | pass | ac207a-account-session-expired-1280.png; QA e2e restart จริง 3/3 + `e2e/core-102-stale-jwt-401.spec.ts` 4/4 |
| AC-207 (ข) PDP (JS) `add-product-button` (1280) / `mobile-cart-button` (390) → `?add_variant=<v>&notice=session_expired` + notice + cookie ถูกล้าง; login ใหม่ → `/th/cart` มี t-shirt qty 1 (DB: 1 แถว) และ sweatshirt จาก cart เดิมยังอยู่ (CORE-29) ไม่ซ้ำ | pass | ac207b-pdp-session-expired-390.png, ac207b-cart-after-login-1280.png |
| AC-207 (ค) ปิด JS: POST `/th/cart/add` → 303 ไปหน้า login + notice + cookie ถูกล้าง; login แบบไม่มี JS → cart มี t-shirt qty 1 | pass | ผล test QA (ค) |
| AC-207 (ง) token ใช้ได้: `/th/account` และเพิ่มลงตะกร้าทำงานเดิม ไม่มี redirect หลอก ไม่มี notice, token ไม่เปลี่ยน | pass | ผล test QA (ง) |
| AC-207 (จ) ไม่ล็อกอิน (1280/390): หน้าแรก/store/PDP ได้ 200, `/th/account` เป็นหน้า login ไม่มี notice, กดเพิ่มลงตะกร้า → `?add_variant=` ไม่มี notice | pass | ผล test QA (จ) |
| unit `core-102-session-expired.test.ts` + `cart-add-route.test.ts` | pass | 19/19 |

## Negative / edge
| กรณี | ผล |
|---|---|
| เปิด `/api/session-expired?country_code=th` ตรงขณะ token ใช้ได้ | ไม่หลุด: 303 ไป `/th/account` แสดง overview และ cookie เดิมยังอยู่ |
| `/th/account?notice=session_expired` ขณะล็อกอินอยู่ | แสดง dashboard ไม่ล้าง cookie |
| `country_code=//evil.com`, `https://evil.com`, `TH` | 303 ไป `/account?notice=session_expired` บน host เดิม ไม่ออกนอก host |
| `?notice=//evil.com`, `?return_to=https://evil.com` | ไม่ redirect ออกนอก host |
| POST `/api/session-expired` | 405 |
| request ที่มี header `rsc: 1` | ไม่ยิง backend ไม่ล้าง cookie; client nav ทำงานถูก |
| redirect loop | ไม่มี: client nav 7 request แล้วจบ; curl ใช้ 2 redirect |
| backend ล่ม (มี cookie) | `/th/account` ตอบ 200 เป็นหน้า login ไม่ redirect ไม่ล้าง cookie |
| กดเพิ่มลงตะกร้า 2 ครั้งติดกันขณะ token ค้าง | ไปหน้า login + notice ครั้งเดียว; หลัง login t-shirt qty 1 |
| Back หลัง login ใหม่ | กลับไปหน้าก่อนหน้า ยังล็อกอินอยู่ ไม่วนกลับหน้า login |
| join กลุ่ม (`/th/g/<token>`) ขณะ token ค้าง | ไปหน้า login + notice และ cookie ถูกล้าง แต่ `return_to` หาย (O2) |
| `/th/cart` ขณะ token ค้าง | เงียบ (O1): แสดง "ยังไม่มีสินค้าในตะกร้า" ทั้งที่ cart มีสินค้า, cookie ไม่ถูกล้าง |
| `/th/checkout` ขณะ token ค้าง | เงียบ (O1): หน้า 404, cookie ไม่ถูกล้าง |
| X-Forwarded-Host: evil.example (ไม่ตั้ง `NEXT_PUBLIC_BASE_URL`) | Location เป็น host ที่ส่งมา (O3 — มีก่อน PR นี้; prod บังคับตั้ง `NEXT_PUBLIC_BASE_URL`) |

## Regression (prod build)
`core-14g-action-stale-jwt`, `core-4e/4f/4g/4h/4j`, `core-73-register-existing-email`, `core-14-buy-login`, `thai-ui-account`, `core-29-restore-cart`, `core-store` (CORE-6), `core-102-stale-jwt-401` → 25/25 pass

## ข้อสังเกต
- O1 cart/checkout เงียบเมื่อ token ค้าง — แก้ใน 3fc662e0 (recheck ด้านล่าง)
- O2 gate ของ `/account` ทิ้ง query (`return_to`, `notice=payment_received`, `add_variant`) — แก้ใน 3fc662e0 (recheck ด้านล่าง)
- O3 `getRequestOrigin` ใช้ `X-Forwarded-Host` เมื่อไม่ตั้ง `NEXT_PUBLIC_BASE_URL` — มีมาก่อน PR นี้ (backlog)

## Recheck 3fc662e0 (O1/O2 + review)
prod build ที่ 3fc662e0 · สถานการณ์จริงเดิม (JWT_SECRET A → restart ด้วย B, ยืนยัน 401 ก่อนตรวจ)

| กรณี | Result | Evidence |
|---|---|---|
| O1 `/th/cart` ที่ cart มีสินค้า (1280, 390) | pass: `/th/account?notice=session_expired` + notice + ล้าง `_medusa_jwt`; login แล้ว `/th/cart` ยังเป็นสินค้าเดิม (DB: cart id เดิม 1 แถว qty 1) | recheck-o1-cart-after-relogin-390.png |
| O1 `/th/checkout` (1280, 390) | pass: ผลแบบเดียวกัน (ไม่เป็น 404) หลัง login เข้า checkout ได้ | ผล QA spec |
| O2 `/th/account?notice=payment_received` | pass: คง `notice=payment_received` แสดงข้อความ "ได้รับชำระเงินแล้ว…" ไม่มี session_expired, cookie ถูกล้าง; login แล้วไป `/th/account/orders` (กฎ 151c) | recheck-o2-payment-received-1280.png |
| O2 PDP เพิ่มลงตะกร้า (token ค้าง) | pass: `?add_variant=<v>&notice=session_expired`; login แล้ว cart 1 แถว qty 1, reload ไม่เพิ่มซ้ำ | ผล QA spec |
| O2 join กลุ่ม `/th/g/<token>` | e2e AC-207 (ฉ) pass; สถานการณ์จริงดู O4 | regression |
| Security: `return_to=https://evil.com`, `//evil.com`, `%2F%2Fevil.com`, `/\evil.com`, `notice=//evil.com`, `foo=bar` | pass: ไม่ออกนอก host ค่าไม่ปลอดภัยถูกทิ้ง; `return_to=/th/g/abc` ยังอยู่ | ผล QA spec |
| Security: `add_variant` ยาว 128 / `<script>` / `add_quantity` -5, 99999, abc | pass: ยาวเกิน 100 ถูกทิ้ง, `<script>` encode, clamp -5→1, 99999→100, abc→1 | ผล QA spec |
| `/api/session-expired` ขณะ token ใช้ได้ | pass: 303 `/th/account` overview token ไม่เปลี่ยน | ผล QA spec |
| redirect loop | pass: ทุกกรณีจบใน 3 hop | ผล QA spec |
| backend ล่ม + มี token | pass: ไม่ redirect ไม่ล้าง cookie | ผล QA spec |
| ล็อกอินปกติ: account/PDP/cart/checkout | pass: ไม่มี redirect token ไม่เปลี่ยน | ผล QA spec |
| review: gate ไม่ join orders | pass: `/store/customers/me?fields=id,first_name,last_name,email` no-store ไม่มี `*orders` | backend log |
| Regression 9 spec (path เต็ม) | pass 41/41 | ผล test |

### ข้อสังเกต (recheck)
- O4 (backlog — out of scope ตาม spec 01 กฎ 164): หน้า `/th/g/<token>` ใช้สถานะ login จาก cache — ลูกค้าที่ไม่มีที่อยู่กด "เพิ่มที่อยู่" → login + notice แต่ไม่มี `return_to`; ลูกค้าที่มีที่อยู่กด "เลือกวิธีจัดส่ง" → "กรุณาเข้าสู่ระบบอีกครั้ง" ไม่ redirect ไม่ล้าง cookie — ไม่เงียบ แต่ไม่กลับหน้ากลุ่มหลัง login
- หลัง login ใหม่ URL ยังคง `?notice=session_expired` แต่แสดง dashboard ปกติ (ความสวยงาม)
