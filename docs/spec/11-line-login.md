# 11 LINE Login (เว็บ) + auto login ใน LIFF — customer และ affiliate
Status: draft (รอบ 60 — owner สั่ง 2026-12-12; ADR-048 proposed)
Goal (owner's words): "เพิ่มการสมัคร/ล็อกอินด้วย LINE Login (เว็บ browser) และ auto login ใน LIFF (เปิดผ่าน LINE OA) สำหรับ customer และ affiliate
ตาม best practice ของ Medusa v2 — ไม่แตะแอดมิน (actor `user` ยังใช้ emailpass อย่างเดียว)"
Out of scope: LINE Messaging API / push / แจ้งเตือนผ่าน OA, `bot_prompt` (เพิ่มเพื่อน OA ตอน login — Q-R60-9), หน้า/ข้อมูล LINE ในแอดมิน,
ตั้งรหัสผ่านให้บัญชีที่สมัครด้วย LINE อย่างเดียว (Q-R60-7), ยืนยันอีเมลที่ผู้ใช้กรอกเอง (Q-R60-6), LINE MINI App, rate limit (OPS-3b ⏸ — ไม่มีกลไกเดิมให้ต่อ)

## คำตัดสิน owner (2026-12-12)
- **Q-R60-1 อีเมล**: ขอ scope `email` จาก LINE; LINE ไม่ส่งอีเมล → บังคับกรอกอีเมลเองครั้งเดียวตอนสมัครครั้งแรก ก่อนใช้งาน (ทุกบัญชีมีอีเมลเสมอ) ใช้กฎอีเมลตัวเล็กเดิม (CORE-80, spec 01 กฎ 138)
- **Q-R60-2 บัญชีซ้ำ**: อีเมลจาก LINE (หรือที่กรอก) ตรงกับบัญชีเดิม → **ไม่ auto-link**; แจ้งว่ามีบัญชีแล้ว ให้ล็อกอินด้วยวิธีเดิมก่อนแล้วกด "เชื่อม LINE" จากหน้าบัญชี;
  มียกเลิกเชื่อม แต่ห้ามถอดวิธีล็อกอินสุดท้าย (กฎ 13)
- **Q-R60-3 affiliate**: ทั้ง LINE Login บนเว็บ และ auto login ใน LIFF app ของ portal (LIFF app แยกจากของร้าน ใช้ LINE Login channel เดียวกัน — ADR-048 D4);
  affiliate ไม่ใช่ customer (actor `affiliate` — spec 05); LINE userId เดียวเป็นได้ทั้ง customer และ affiliate (ออกแบบตาม Medusa — กฎ 2, Q-R60-5)
- **Q-R60-4**: owner มี LINE Login channel, LIFF app, LINE OA แล้ว — ชื่อ env ในหัวข้อ "Env" ด้านล่าง; e2e ใน CI ใช้ LINE จำลอง (ไม่เรียก LINE จริง);
  smoke test กับ LINE จริงแบบ manual อยู่ใน `docs/ops/production.md` (LINE-11)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลงทะเบียนวิธีล็อกอินใหม่ | Auth Module Provider (`AbstractAuthModuleProvider` — `authenticate`, `validateCallback`, `authIdentityProviderService.setState/getState/create/update/retrieve`) | **custom provider `line`** (`src/modules/line-auth`) — ไม่มี LINE provider ทางการ; ตัวเลือกอื่นตรวจแล้วใน ADR-048 |
| OIDC ทั่วไป | `@medusajs/auth-oidc` 2.23.1 (มากับ `@medusajs/medusa`) | **ไม่ใช้** — ADR-048 D1: README ระบุ Enterprise Edition License, LINE เว็บเซ็น id_token HS256 ขณะ discovery ประกาศ ES256, ไม่มี claim `email_verified`, ไม่มีทางรับ id_token ของ LIFF |
| route เริ่ม/callback ของ OAuth | `POST|GET /auth/{actor}/{provider}`, `POST|GET /auth/{actor}/{provider}/callback` (ใช้ `validateAuthCallbackWorkflow`), `POST /auth/token/refresh` | use as-is (ไม่เขียน route auth เอง) |
| จำกัด provider ต่อ actor | `projectConfig.http.authMethodsPerActor` (middleware `validateScopeProviderAssociation` ของทุก `/auth/:actor/:provider*` และ `/auth/:provider/user`) | use as-is — `user: ["emailpass"]` (กฎ 1) |
| state ของ OAuth แบบใช้ครั้งเดียว | `setState`/`getState` ของ Auth module (เก็บใน **Cache module แบบเดิม** — `getState` ลบหลังอ่าน) | use as-is + production ต้องลงทะเบียน `@medusajs/medusa/cache-redis` (กฎ 8, ADR-048 D6) |
| ตรวจ actor_type ของ state ตอน callback | hook `validateAuthCallbackWorkflow.hooks.authCallbackValidated` (2.23.1) | extend — handler เดียวของเรา (กฎ 4) |
| ผูก identity กับ actor | `app_metadata.{actor}_id` + `setAuthAppMetadataStep` (compensation ในตัว), JWT มี `actor_id`, `auth_provider`, `user_metadata` | use as-is สำหรับ link; **custom step ลบ key** สำหรับ unlink (กฎ 13 — `value: null` ของ Medusa เหลือ key ค่า `null` ทำให้ link/สมัครครั้งต่อไป throw "already exists") |
| สร้าง customer จาก identity ที่ยังไม่มี actor | `POST /store/customers` (`createCustomerAccountWorkflow`) | use as-is + middleware ตรวจอีเมลของ identity LINE (กฎ 9–10) |
| สร้าง affiliate | `POST /affiliate/register` + `createAffiliateAccountWorkflow` ของเรา (spec 05) | extend — แหล่งอีเมลของ LINE (กฎ 11) |
| อีเมลตัวเล็ก | ไม่มี (CORE-80 ทำ middleware เอง) | ใช้ `normalizeEmail` เดิม |
| lock กันยิงพร้อมกัน | Locking module (`acquireLockStep`/`releaseLockStep`) | use as-is |
| LIFF SDK | ไม่มีใน Medusa — LINE ให้ CDN `https://static.line-scdn.net/liff/edge/2/sdk.js` | ใช้ CDN เฉพาะหน้า LIFF (ADR-048 D5) — ไม่เพิ่ม dependency |
| ตรวจ id_token | ไม่มีใน Medusa — LINE ให้ `POST /oauth2/v2.1/verify` (รองรับทั้ง HS256 ของเว็บและ ES256 ของ LIFF) | ใช้ endpoint ของ LINE (ADR-048 D2) — ไม่เพิ่ม lib JWT |
| ปุ่ม/ฟอร์ม storefront | shadcn `Button`/`Field`/`AlertDialog` (ADR-030), RHF + `zod/mini` (ADR-043) | use as-is |
| plugin/integration ของ community | ไม่พบ LINE provider สำหรับ Medusa v2; `@nualt/medusa-plugin-better-auth` / `@patiparnne/medusa-supertokens` แทน engine auth หรือเพิ่ม service | ไม่ใช้ (ADR-048 D1) |

## Env (Q-R60-4 — ชื่อเท่านั้น)
- backend (`apps/backend/.env.example`, `docs/ops/production.md`): `LINE_CHANNEL_ID`, `LINE_CHANNEL_SECRET` (secret) · ใช้ของเดิม `STOREFRONT_URL` (สร้าง callback URL), `REDIS_URL` ·
  ทดสอบเท่านั้น: `LINE_ACCESS_BASE_URL`, `LINE_API_BASE_URL` (กฎ 7)
- storefront (`apps/storefront/.env.example`, build arg ใน Dockerfile/compose): `NEXT_PUBLIC_LINE_LOGIN_ENABLED`, `NEXT_PUBLIC_LINE_LIFF_ID` (LIFF ร้าน),
  `NEXT_PUBLIC_LINE_AFFILIATE_LIFF_ID` (LIFF portal)
- ตั้งใน LINE Developers console (owner): callback URL `${STOREFRONT_URL}/api/auth/line/customer/callback` และ `${STOREFRONT_URL}/api/auth/line/affiliate/callback`;
  LIFF endpoint `${STOREFRONT_URL}/th/liff` (ร้าน) และ `${STOREFRONT_URL}/th/affiliate/liff` (portal), scope `openid` `profile` `email`;
  ขอสิทธิ์ "Email address permission" ของ channel (ไม่ได้รับ → ทุกคนต้องกรอกอีเมลเอง); channel สถานะ Published

## Data model (only new/changed)
none — ไม่มีตารางใหม่ ใช้ `auth_identity`/`provider_identity` ของ Auth module: แถว `provider = "line"`, `entity_id` = LINE `sub`,
`user_metadata = { email?, name, picture? }`; actor ผูกผ่าน `auth_identity.app_metadata.customer_id` / `affiliate_id`

## Workflows (name, steps, compensation)
- `link-auth-identity` (ใช้ 2 ที่: customer + affiliate): `acquireLockStep(["auth-link:<actor_type>:<actor_id>", "auth-link:<auth_identity_id>"])` (ลำดับตายตัว) → `validateLinkableStep` (identity เป็น `line`, ไม่มี `<actor>_id`,
  actor ยังไม่มี identity `line` อื่น) → `setAuthAppMetadataStep` ของ Medusa (compensation ลบ key) → `releaseLockStep`
- `unlink-line-identity`: lock เดียวกัน → `validateUnlinkableStep` (actor มี identity `emailpass` ที่ผูก actor เดียวกันอยู่) → `removeAuthAppMetadataKeyStep` (custom; ลบ key ทิ้ง;
  compensation คืนค่าเดิม) → release
- hook `validateAuthCallbackWorkflow.hooks.authCallbackValidated` (handler เดียวในโปรเจกต์ — `createHook` มี handler ได้ตัวเดียว): `auth_provider = "line"` และ
  `provider_data.actor_type ≠ actor_type` → throw (login ล้ม)
- สร้าง customer: `createCustomerAccountWorkflow` ของ Medusa ตามเดิม · สร้าง affiliate: `createAffiliateAccountWorkflow` เดิม (เปลี่ยน `getAuthIdentityEmailStep` — กฎ 11)

## API routes (store / admin), auth, request/response shape
- Medusa (ไม่เขียนเอง): `POST /auth/{customer|affiliate}/line` — body ว่าง → `{ location }`; body `{ id_token }` (LIFF) → `{ token }` ·
  `POST /auth/{customer|affiliate}/line/callback` body `{ code, state }` → `{ token }` · `POST /auth/token/refresh` · `POST /store/customers` (+ middleware กฎ 9–10)
- ของเรา (customer: `authenticate("customer", ["session","bearer"])`; affiliate: `authenticate("affiliate", ["session","bearer"])` ภายใต้ matcher เดิมของ spec 05 กฎ 18):
  - `GET /store/customers/me/line`, `GET /affiliate/me/line` → `{ linked: boolean, password_login: boolean }` (ไม่ส่ง LINE `sub`/อีเมลของ LINE)
  - `POST /store/customers/me/line`, `POST /affiliate/me/line` body `{ token }` (JWT จาก callback ของ LINE — กฎ 12) → `{ linked: true }`
  - `DELETE /store/customers/me/line`, `DELETE /affiliate/me/line` → `{ linked: false }`
- error (ADR-028: 400 `invalid_data` + `code`): `LINE_EMAIL_MISMATCH`, `LINE_EMAIL_ACCOUNT_EXISTS`, `LINE_ALREADY_LINKED`, `LINE_LINK_TOKEN_INVALID`, `LINE_UNLINK_LAST_METHOD`
- admin: none

## Admin UI (widgets/pages) and Storefront pages
- Admin: none (แอดมินไม่เปลี่ยน — `/app/login` ยังเป็นอีเมล/รหัสผ่าน)
- Storefront (ข้อความไทยในโค้ด ADR-014; testid ทุก element; shadcn ตาม spec 09):
  - route handler: `GET /api/auth/line/{customer|affiliate}/start`, `GET /api/auth/line/{customer|affiliate}/callback`
  - ปุ่ม `line-login-button` (หน้า login + สมัครของ customer), `affiliate-line-login-button` (login + สมัครของ portal) · notice `line-login-error` / `affiliate-line-login-error`
  - `/[countryCode]/account/line/complete` (`line-complete-form`), `/[countryCode]/affiliate/line/complete` (`affiliate-line-complete-form`)
  - ส่วน LINE ในหน้าโปรไฟล์บัญชี (`line-link-section`) และ Profile ของ portal (`affiliate-line-link-section`)
  - LIFF: `/[countryCode]/liff/[[...path]]` และ `/[countryCode]/affiliate/liff/[[...path]]` (`liff-loading`, `liff-fallback`)

## Business rules (numbered, testable)
1. provider id `line` ลงทะเบียนใน Auth module (`medusa-config.ts`) **คู่กับ** `emailpass` (การส่ง `providers` แทนค่าเริ่มต้นของ Medusa — ต้องใส่ `emailpass` และ `mfa.encryption_key`
   เดิมจาก `AUTH_MFA_ENCRYPTION_KEY` ตามค่าเริ่มต้นของ `defineConfig`) เฉพาะเมื่อตั้ง `LINE_CHANNEL_ID`; `http.authMethodsPerActor` =
   `{ user: ["emailpass"], customer: ["emailpass","line"], affiliate: ["emailpass","line"] }` (ไม่ตั้ง LINE → `customer`/`affiliate` = `["emailpass"]`); actor `user` ห้ามมี `line` เสมอ
2. identity: LINE user หนึ่งคน = auth identity เดียว (unique `(entity_id, provider)` ของ `provider_identity`) `entity_id` = `sub`; `user_metadata` = `email` (ผ่าน `normalizeEmail`;
   ไม่มีก็ไม่ใส่ key), `name`, `picture` อัปเดตทุกครั้งที่ login; **ไม่เก็บ** access/refresh/id token ของ LINE; actor ผูกด้วย `app_metadata.customer_id`/`affiliate_id`
   (identity เดียวมีได้ทั้งคู่ — แบบเดียวกับ identity `emailpass` ที่ใช้ร่วม customer/affiliate อยู่แล้ว; Q-R60-5)
3. เริ่ม OAuth (body ไม่มี `id_token`): `location` = `${LINE_ACCESS_BASE_URL}/oauth2/v2.1/authorize` พร้อม `response_type=code`, `client_id`, `redirect_uri` =
   `${STOREFRONT_URL}/api/auth/line/<actor_type>/callback`, `scope=openid profile email`, `state` (สุ่ม 32 byte hex), `nonce`, PKCE `code_challenge` (S256);
   `setState(state, { actor_type, nonce, code_verifier, redirect_uri }, 600)`; **ไม่รับ** `callback_url` จาก body; `actor_type` ที่ไม่ใช่ customer/affiliate → `success: false`
4. callback: storefront เรียก `POST /auth/<actor>/line/callback` ด้วย body `{ code, state }` (ไม่ใส่ใน query — code ไม่ลง access log); provider `getState` (Medusa ลบหลังอ่าน = ใช้ครั้งเดียว)
   → token endpoint `${LINE_API_BASE_URL}/oauth2/v2.1/token` (`authorization_code`, `code`, `redirect_uri`, `client_id`, `client_secret`, `code_verifier`) → verify กฎ 6 พร้อม `nonce` →
   สร้าง/อัปเดต identity; `providerData = { actor_type }` เท่านั้น; hook ปฏิเสธเมื่อ `actor_type` ของ state ≠ ของ route; query `error` (ผู้ใช้ยกเลิก) → `success: false`
5. LIFF: `POST /auth/<actor>/line` body `{ id_token }` (string 1–4096 ตัว) → verify กฎ 6 (ไม่มี nonce) → identity → Medusa ออก token ของ actor นั้น
6. ตรวจ id_token ด้วย `POST ${LINE_API_BASE_URL}/oauth2/v2.1/verify` (`id_token`, `client_id` = `LINE_CHANNEL_ID`, `nonce` เมื่อมี) เท่านั้น — ใช้ `sub`, `email`, `name`, `picture`
   จาก response; non-2xx/timeout 10 วิ → `success: false`; ไม่ decode id_token เองเพื่อเชื่อ claim
7. base URL ค่าเริ่มต้น `https://access.line.me` / `https://api.line.me`; `LINE_ACCESS_BASE_URL`/`LINE_API_BASE_URL` ใช้ได้เฉพาะนอก production หรือเมื่อ `ALLOW_TEST_PROVIDERS=true`
   (แบบ ADR-010) — production ที่ตั้งค่า override โดยไม่มี flag → บูตไม่ขึ้น; production ที่ตั้ง `LINE_CHANNEL_ID` แต่ไม่มี `LINE_CHANNEL_SECRET` → บูตไม่ขึ้น
8. state ต้องใช้ร่วมกันทุก server instance: production (`REDIS_URL`) ลงทะเบียน `@medusajs/medusa/cache-redis` (Cache module แบบเดิมที่ Auth module ใช้ — ไม่ใช่ Caching module)
   ใน `buildInfraModules`; dev/test ใช้ in-memory ของค่าเริ่มต้น
9. สร้าง customer จาก identity LINE (identity ของ token มี provider `line` และไม่มี `emailpass` — ตรวจด้วย `query.graph` ของ `auth_identity` ไม่เชื่อ claim อย่างเดียว):
   (a) LINE มีอีเมล → `email` ใน body ต้องเท่ากับอีเมลของ LINE หลัง normalize ไม่งั้น 400 `LINE_EMAIL_MISMATCH`; (b) LINE ไม่มีอีเมล → body ต้องมี `email` (ไม่มี → 400 ของ validator เดิม);
   `first_name` = ชื่อที่แสดงของ LINE ตัด 100 ตัวแรก, `last_name` ไม่ส่ง; identity `emailpass` ไม่ถูกแตะ
10. บัญชีซ้ำ (Q-R60-2): มี customer `has_account = true` อีเมลเดียวกัน → 400 `LINE_EMAIL_ACCOUNT_EXISTS` ก่อนถึง workflow — ไม่สร้าง customer, `app_metadata` ของ identity LINE ไม่เปลี่ยน
    (ไม่ auto-link); affiliate อีเมลซ้ำ (`Affiliate.email` unique) ได้ code เดียวกัน
11. `POST /affiliate/register` (spec 05 กฎ 13 ขยาย): อีเมลมาจาก `emailpass.entity_id` → ไม่มีจึงใช้อีเมลของ LINE → ไม่มีจึงใช้ body `email`; body `email` รับเฉพาะ identity LINE ที่ไม่มีอีเมลจาก LINE
    (กรณีอื่นคง 400 `Unrecognized fields: 'email'` ตาม AC-15/AC-55 เดิม); อีเมลผ่าน `normalizeEmail`
12. เชื่อม LINE (`POST …/me/line`): body `token` ต้องเป็น JWT ที่ backend เซ็นเอง (`http.jwtSecret`), `auth_provider = "line"`, `actor_type` ตรงกับ route, `iat` ไม่เกิน 10 นาที
    ไม่งั้น 400 `LINE_LINK_TOKEN_INVALID`; identity นั้นผูก actor ชนิดเดียวกันแล้ว (รายอื่นหรือตัวเอง) หรือ actor มี identity `line` อยู่แล้ว → 400 `LINE_ALREADY_LINKED`;
    ยิงพร้อมกันสำเร็จได้ครั้งเดียว (lock กฎ Workflows)
13. ยกเลิกเชื่อม (`DELETE …/me/line`): actor ต้องมี identity `emailpass` ที่ผูก actor เดียวกัน ไม่งั้น 400 `LINE_UNLINK_LAST_METHOD` (สถานะไม่เปลี่ยน); สำเร็จ = **ลบ key** `<actor>_id`
    (ไม่ใช่ตั้ง `null`) — login LINE ครั้งต่อไปได้ token ไม่มี actor และเชื่อม/สมัครใหม่ได้
14. storefront เริ่ม flow: ลิงก์ `GET /api/auth/line/<actor>/start?intent=login|link&country_code&return_to&add_variant&quantity&notice` (ทำงานได้แม้ปิด JS) → เรียก backend
    → ตั้ง cookie httpOnly `_line_oauth` (`state`, `actor`, `intent`, `country_code` ที่ผ่านการตรวจ region, ค่าหลัง login ที่ผ่าน `readReturnTo`/`readPendingAddToCart` เดิม;
    `sameSite=lax`, `secure` ใน production, อายุ 600 วิ) → 302 ไป `location`; backend ล้ม → หน้า login พร้อม `line_error=unavailable`
15. callback ของ storefront: ล้าง `_line_oauth` ทุกกรณี; มี `error` → `line_error=cancelled`; ไม่มี cookie หรือ `state` ≠ cookie → `line_error=state` **โดยไม่เรียก backend** (กัน login CSRF);
    backend 401 → `line_error=failed`; สำเร็จ: (ก) `intent=link` → เรียก route กฎ 12 ด้วย session เดิมแล้วกลับหน้าโปรไฟล์ (`line=linked` หรือ `line_error=<code>`);
    (ข) token มี `actor_id` → ขั้นหลัง login เดิมของ customer (`setAuthToken`, revalidate, `transferCart`, `restoreActiveCart`, ลำดับ notice/add_variant/return_to ตาม spec 01 กฎ 165d —
    แยกเป็นฟังก์ชันร่วมกับ `completeLogin`) / affiliate ตั้ง `_affiliate_jwt` แล้วเข้า portal; (ค) ไม่มี actor → กฎ 16
16. สมัครใหม่: token ที่ไม่มี actor เก็บใน cookie httpOnly `_line_pending` (customer) / `_line_affiliate_pending` (affiliate) อายุ 900 วิ — ห้ามใส่ใน `_medusa_jwt`/`_affiliate_jwt`;
    customer ที่ LINE มีอีเมล → สร้างทันทีใน callback (ไม่มีฟอร์ม) ; ไม่มีอีเมล → หน้า `line/complete`; affiliate ไปหน้า `line/complete` เสมอ (ต้องมี `name`, `code`);
    สร้างสำเร็จ → `POST /auth/token/refresh` ด้วย pending token → ตั้ง cookie session → ลบ pending → ขั้นหลัง login เดิม; `LINE_EMAIL_ACCOUNT_EXISTS` → หน้า login
    พร้อม `line_error=email_exists`; ไม่มี/หมดอายุ pending → หน้า login พร้อม `line_error=expired`
17. ข้อความ `line-login-error` ตาม `line_error` (ไทย, เขียนในโค้ด): `cancelled`, `state`, `failed`, `expired`, `unavailable`, `email_exists` ("อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน
    แล้วเชื่อม LINE ที่หน้าบัญชี"), `LINE_ALREADY_LINKED`, `LINE_LINK_TOKEN_INVALID`; ค่าอื่นไม่แสดงอะไร
18. ฟอร์ม `line/complete`: RHF + `zod/mini` schema เดียวทั้ง client/server action (ADR-043), อีเมล `type="email"` ใช้ schema อีเมลเดิมของ `lib/forms/auth.ts`;
    affiliate ใช้กฎ `name`/`code` เดิมของ `lib/forms/affiliate.ts` (ไม่มีรหัสผ่าน) และ prefill `name` ด้วยชื่อ LINE; ปุ่ม disabled + loading ระหว่างส่ง; error ราย field ตาม spec 09
19. ปุ่ม LINE ใช้ `Button` ของ shadcn (`asChild` + `<a>`) สีและโลโก้ตาม LINE Login button guideline (asset ทางการใน `apps/storefront/public/line/`; Q-R60-10); แสดงเมื่อ
    `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true` เท่านั้น
20. ส่วน LINE ในโปรไฟล์ (customer/affiliate) อ่าน `GET …/me/line`: ไม่ผูก → `line-link-button` (start `intent=link`); ผูกแล้วและ `password_login` → `line-unlink-button` + ยืนยันด้วย
    `AlertDialog` แล้ว `DELETE`; ผูกแล้วแต่ไม่มีรหัสผ่าน → ไม่มีปุ่มยกเลิก แสดง `line-unlink-blocked`; `password_login = false` → ซ่อนส่วนเปลี่ยนรหัสผ่านของหน้าบัญชี
21. LIFF: โหลด SDK จาก CDN (กฎตาราง) **เฉพาะ** หน้า LIFF; `liff.init({ liffId })` → ถ้ามี session ของ actor นั้นแล้ว → redirect ทันที; ไม่งั้นถ้า `liff.isInClient() || liff.isLoggedIn()`
    → `liff.getIDToken()` → server action ส่งกฎ 5 แล้วแตกทางเหมือนกฎ 15 (ข)/(ค) โดยไม่ต้องคลิก; ปลายทาง = `/<cc>/<path>` (หน้า portal: `/<cc>/affiliate/<path>`) ที่ผ่าน `readReturnTo`
    (ไม่ผ่าน → `/<cc>` / `/<cc>/affiliate`); ไม่อยู่ใน LINE และยังไม่ login, id_token เป็น `null` หรือ backend ปฏิเสธ (หมดอายุ) → `liff-fallback` พร้อมปุ่มกฎ 19 (ทาง OAuth เว็บ —
    ไม่เรียก `liff.login()`); `?logged_out=1` → ไม่ auto login
22. ไม่มี guest: LINE login ไม่สร้าง cart และไม่เปลี่ยนกฎ authenticate ของ store route ใด
23. log ฝั่ง backend/storefront ของ flow นี้มีเฉพาะประเภทเหตุ (`state_missing`, `token_exchange_failed`, `verify_rejected`, …) — ห้ามมี id_token, access token, `code`, `state`, อีเมล, ชื่อ
    (ต่อกฎ PII spec 07); provider ตอบ error ทั่วไป `"Authentication failed"`

## Acceptance criteria (Given/When/Then, numbered AC-1..n)
- AC-321 (LINE-1, กฎ 3) unit: Given provider ตั้ง channel `C1` When `authenticate` ของ actor `customer` ที่ body มี `callback_url: "https://evil.example"` Then `location` ขึ้นต้น
  `${access}/oauth2/v2.1/authorize?` มี `response_type=code`, `client_id=C1`, `redirect_uri=<STOREFRONT_URL>/api/auth/line/customer/callback`, `scope=openid profile email`, `state` 64 hex,
  `nonce`, `code_challenge_method=S256`; `setState` ถูกเรียกครั้งเดียวด้วย key = `state` และค่า `{actor_type:"customer", nonce, code_verifier, redirect_uri}` ttl 600; actor `user`/`vendor` → `success: false`
- AC-322 (LINE-1, กฎ 2, 4, 6) unit (mock `fetch`): `validateCallback` ด้วย code/state ที่ตั้งไว้ → token request มี `code_verifier` และ `client_secret`, verify request มี `nonce` ของ state →
  identity ใหม่ `entity_id = sub`, `user_metadata.email` เป็นตัวเล็ก; login ซ้ำ → `update` identity เดิม (ไม่สร้างใหม่); state ไม่มี/ไม่รู้จัก, verify 400, token 400, query `error=access_denied`
  → `success: false` และ `error = "Authentication failed"`
- AC-323 (LINE-1, กฎ 5, 23) unit: `authenticate` ด้วย `{ id_token }` → verify ถูกเรียกโดยไม่มี `nonce` → `success: true` พร้อม identity; `id_token` ว่าง/ยาว 4097/ไม่ใช่ string → `success: false`
  ไม่เรียก LINE; ทุกเคสของ AC-321–323 ข้อความที่ส่งเข้า logger ไม่มีค่า id_token, access token, code, state, อีเมล, ชื่อ ของ fixture
- AC-324 (LINE-2, กฎ 1) integration http: `POST /auth/user/line`, `GET /auth/user/line`, `POST /auth/user/line/callback` → 400 `not_allowed`; token ของ customer ที่ได้จาก LINE เรียก
  `POST /auth/line/user` → ≥ 400 และจำนวน `user` ไม่เปลี่ยน; `POST /auth/user/emailpass` ของแอดมิน seed → 200; `POST /auth/customer/emailpass` → 200
- AC-325 (LINE-2, กฎ 4, 8) integration http (LINE จำลอง `tools/line-mock`): start `POST /auth/customer/line` → `location` → ขอ code จาก mock → `POST /auth/customer/line/callback` `{code,state}`
  → 200 token ที่ `actor_id = ""`, `auth_provider = "line"`; ส่ง `{code,state}` เดิมซ้ำ → 401; state จาก `POST /auth/affiliate/line` ใช้ที่ `/auth/customer/line/callback` → 401
- AC-326 (LINE-2, กฎ 1, 7, 8) unit: `checkBootEnv` — production + `LINE_CHANNEL_ID` ไม่มี secret → throw; production + `LINE_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS` → throw; config ที่ไม่ตั้ง
  `LINE_CHANNEL_ID` → providers ของ Auth = `emailpass` อย่างเดียว และ `authMethodsPerActor.customer = ["emailpass"]`; `buildInfraModules` ของ production มี `@medusajs/medusa/cache-redis`;
  ทุกกรณี `authMethodsPerActor.user = ["emailpass"]`
- AC-327 (LINE-3, กฎ 9) integration: Given token ของ LINE ที่มีอีเมล `Line.A@Example.com` (ไม่มี actor) When `POST /store/customers` `{ email: "LINE.a@example.com" }` Then 200, `email = "line.a@example.com"`,
  `first_name` = ชื่อ LINE; `POST /auth/token/refresh` → token ที่ `actor_id` = id ของ customer และ `GET /store/customers/me` 200; body `{ email: "other@example.com" }` → 400 `LINE_EMAIL_MISMATCH` ไม่มี customer
- AC-328 (LINE-3, กฎ 9) integration: LINE ไม่มีอีเมล → `POST /store/customers` `{ email: " Typed@Example.com " }` → 200 `typed@example.com`; ไม่มี `email` → 400 ไม่มี customer
- AC-329 (LINE-3, กฎ 10) integration: Given customer emailpass `a@x.com` When identity LINE ที่มีอีเมล `a@x.com` เรียก `POST /store/customers` `{ email: "a@x.com" }` Then 400 `LINE_EMAIL_ACCOUNT_EXISTS`,
  customer `a@x.com` มี 1 แถวและข้อมูลเดิม, `app_metadata.customer_id` ของ identity LINE ไม่มี; LINE ไม่มีอีเมลแล้วกรอก `a@x.com` → code เดียวกัน
- AC-330 (LINE-4, กฎ 10, 11) integration `affiliate-auth.spec.ts`: LINE มีอีเมล → `POST /affiliate/register` `{name, code}` → 200 `email` = อีเมล LINE; มี `email` ใน body → 400; LINE ไม่มีอีเมล →
  `{name, code, email}` → 200 อีเมลตัวเล็ก, ไม่มี `email` → 400; token emailpass + `email` → 400 (AC-15/AC-55 เดิมผ่าน); อีเมลซ้ำ affiliate เดิม → 400 `LINE_EMAIL_ACCOUNT_EXISTS`
- AC-331 (LINE-4, กฎ 2) integration: identity LINE เดียวสมัครทั้ง customer และ affiliate → `app_metadata` มีทั้ง `customer_id` และ `affiliate_id`, `provider_identity` ของ `line` = 1 แถว;
  login `/auth/customer/line` (id_token) → `actor_type = customer`; `/auth/affiliate/line` → `affiliate`; token customer เรียก `GET /affiliate/me` → 401; token affiliate เรียก `GET /store/customers/me` → 401
- AC-332 (LINE-5, กฎ 12) integration: customer emailpass + token LINE ไม่มี actor (≤ 10 นาที) → `POST /store/customers/me/line` 200 แล้ว login LINE ได้ `actor_id` ของ customer นี้, `GET …/me/line` =
  `{linked:true, password_login:true}`; token ของ emailpass / เซ็นด้วย secret อื่น / `iat` เกิน 10 นาที → 400 `LINE_LINK_TOKEN_INVALID`; identity LINE ผูก customer อื่นแล้ว → 400 `LINE_ALREADY_LINKED`;
  ยิง 2 request พร้อมกันด้วย identity LINE สองตัวของ customer เดียว → 200 หนึ่ง 400 หนึ่ง; เคสเดียวกันที่ `/affiliate/me/line`
- AC-333 (LINE-5, กฎ 13) integration: customer ที่มี emailpass + LINE → `DELETE /store/customers/me/line` 200, `app_metadata` ของ identity LINE **ไม่มี key** `customer_id`, login LINE → `actor_id = ""`,
  แล้วเชื่อมใหม่ → 200; customer ที่สมัครด้วย LINE อย่างเดียว → `DELETE` → 400 `LINE_UNLINK_LAST_METHOD` และยังเชื่อมอยู่, `password_login = false`; เคสเดียวกันที่ `/affiliate/me/line`
- AC-334 (LINE-6a, กฎ 14, 15 ข) e2e (LINE จำลอง): Given customer ที่ผูก LINE แล้ว When เปิด `/th/account?return_to=/th/store` กด `line-login-button` แล้วยืนยันในหน้า mock Then อยู่ `/th/store` และ nav
  แสดงสถานะ login; `return_to=//evil.example` → อยู่ `/th/account`; ทำซ้ำโดยปิด JavaScript → ผลเดียวกัน
- AC-335 (LINE-6a, กฎ 15, 17) e2e: เปิด callback ด้วย `state` ที่ไม่ตรง cookie → `line-login-error` มีอักษรไทย, ไม่มี cookie `_medusa_jwt`, mock ไม่ได้รับ request token; mock ตอบ `error=access_denied`
  → `line-login-error` (ข้อความยกเลิก ≠ ข้อความ state)
- AC-336 (LINE-6b, กฎ 16) e2e: LINE user ใหม่ที่มีอีเมล → หลังยืนยันใน mock อยู่ `/th/account` ไม่มีฟอร์ม และหน้าโปรไฟล์แสดงอีเมลนั้น; ไม่มี cookie `_line_pending` เหลือ
- AC-337 (LINE-6b, กฎ 16, 18) e2e: LINE user ใหม่ไม่มีอีเมล → `line-complete-form`; ส่งว่าง → `line-complete-email-input-error` ไทย; กรอกอีเมลแล้วส่ง → `/th/account`; เปิด `/th/account/line/complete`
  โดยไม่มี pending cookie → หน้า login พร้อม `line-login-error`
- AC-338 (LINE-6b, กฎ 10, 17) e2e: LINE ที่อีเมลตรงกับ customer emailpass → หน้า login + `line-login-error` (ข้อความ `email_exists` จาก code จริง ≠ fallback) และ API นับ customer อีเมลนั้น = 1
- AC-339 (LINE-7, กฎ 20) e2e: customer emailpass เห็น `line-link-button` → เชื่อม → `line-link-status` เป็นเชื่อมแล้ว → logout → login ด้วย LINE ได้บัญชีเดิม → `line-unlink-button` → ยืนยัน →
  ยกเลิกแล้ว; customer ที่สมัครด้วย LINE อย่างเดียวเห็น `line-unlink-blocked`, ไม่มี `line-unlink-button` และไม่มีส่วนเปลี่ยนรหัสผ่าน
- AC-340 (LINE-8a, กฎ 16, 18) e2e: portal — LINE ใหม่ → `affiliate-line-complete-form` (ชื่อ prefill) กรอก `code` → เข้า portal สถานะ pending; รหัสคำสงวน → error ราย field เดิม (spec 05 กฎ 45);
  affiliate ที่ผูกแล้ว → เข้า portal ทันที; cookie `_medusa_jwt` ไม่ถูกตั้ง
- AC-341 (LINE-8b, กฎ 20) e2e: affiliate emailpass เชื่อม/ยกเลิก LINE ที่ Profile ด้วย `affiliate-line-link-button`/`affiliate-line-unlink-button`; สมัครด้วย LINE อย่างเดียว → `affiliate-line-unlink-blocked`
- AC-342 (LINE-9, กฎ 21) e2e (stub LIFF SDK): `isInClient = true` + id_token ของ customer ที่ผูกแล้ว → เปิด `/th/liff/products/<handle>` → อยู่ `/th/products/<handle>` login แล้วโดยไม่คลิก;
  LINE ใหม่มีอีเมล → `/th` พร้อมบัญชีใหม่; ไม่มีอีเมล → `line-complete-form`; `isInClient = false` และ `isLoggedIn = false` → `liff-fallback` ที่มี `line-login-button` และไม่มี request ไป auth backend;
  id_token หมดอายุ (mock verify 400) → `liff-fallback` + `line-login-error`; path `//evil.example` → `/th`; `?logged_out=1` → `liff-fallback`
- AC-343 (LINE-9, กฎ 21) e2e: หน้า `/th` และ `/th/products/<handle>` ไม่มี request ไป `static.line-scdn.net`
- AC-344 (LINE-10, กฎ 21) e2e: LIFF portal `/th/affiliate/liff/products` + affiliate ที่ผูกแล้ว → `/th/affiliate/products` login แล้ว; LINE ใหม่ → `affiliate-line-complete-form`; cookie `_medusa_jwt` ไม่ถูกตั้ง
- AC-345 (LINE-11) unit (backend): ทุกชื่อในหัวข้อ "Env" ปรากฏใน `docs/ops/production.md`; ชื่อ backend ปรากฏใน `apps/backend/.env.example`, ชื่อ storefront ใน `apps/storefront/.env.example`;
  `production.md` มีหัวข้อ smoke test LINE จริงและแถว go-live ของ LINE

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: link/unlink ใช้ lock `auth-link:<actor_type>:<actor_id>` + `auth-link:<auth_identity_id>` (Locking module, ลำดับตายตัว); สร้าง customer ซ้ำพร้อมกันกันด้วย unique ของ Medusa (`email` + `has_account`) + `setAuthAppMetadataStep` ที่ throw เมื่อมี key แล้ว
- idempotency: state ใช้ครั้งเดียว (Medusa ลบตอนอ่าน); callback ซ้ำ → 401; LIFF login ซ้ำได้ token ใหม่ (ไม่มีผลข้างเคียงนอกจากอัปเดต `user_metadata`)
- scale: state บน Redis (กฎ 8) ทุก server instance ใช้ร่วม; route auth อยู่บน server mode (worker ไม่เกี่ยว); เรียก LINE 2 ครั้งต่อ login เว็บ, 1 ครั้งต่อ LIFF; timeout 10 วิ
- observability: log ประเภทเหตุตามกฎ 23 ระดับ `warn`; audit login ของ Medusa (`auth.authenticate`) ทำงานตามเดิม
- security: PKCE + nonce + state + cookie ผูก browser (กฎ 15), redirect_uri ไม่รับจาก client, `return_to` ผ่าน helper เดิม (SEC-3/CORE-103), secret อยู่ backend เท่านั้น (LIFF ID สาธารณะ)

## Test plan: unit / integration / e2e, mapped to AC numbers
- unit backend: provider (AC-321–323), boot guard/config/infra (AC-326), เอกสาร env (AC-345)
- integration http (`integration-tests/http/line-*.spec.ts`, LINE จำลอง `tools/line-mock/server.mjs` start ใน test): AC-324, 325, 327–333
- e2e storefront (`apps/storefront/e2e/line-*.spec.ts`; CI รัน `tools/line-mock` + backend ชี้ base URL ไป mock, storefront build ด้วย env LINE; LIFF SDK ถูก `page.route` แทนด้วย stub
  `e2e/support/liff-stub.ts`): AC-334–344 · mock: `GET /oauth2/v2.1/authorize` = หน้า HTML ฟอร์ม (`line-mock-sub`, `line-mock-name`, `line-mock-email`, `line-mock-approve`, `line-mock-cancel`)
  แล้ว 302 ไป `redirect_uri` พร้อม `code`/`state`; `POST /oauth2/v2.1/token` และ `POST /oauth2/v2.1/verify` ตรวจ `client_id`, `client_secret`, `code_verifier` (S256), `nonce`, token หมดอายุตาม fixture
- manual: smoke test กับ LINE จริงใน `docs/ops/production.md` (LINE-11) — เว็บ (มี/ไม่มีอีเมล), LIFF ร้าน + portal ใน LINE app (iOS/Android), เปิด LIFF URL นอก LINE, ยกเลิกเชื่อม

## Tasks (each = one PR, ≤ ~400 LOC, ordered, with dependencies)
| Task | งาน | ไฟล์หลัก | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| LINE-1 | ☐ provider `line` (เว็บ + LIFF id_token, verify ผ่าน LINE, log ปลอดภัย) | `src/modules/line-auth/{index,service}.ts` + unit | ~250 + ~300 test | AC-321–323 | PR spec นี้ (ADR-048 accepted) | — |
| LINE-2 | ☐ ลงทะเบียนใน `medusa-config.ts` + `authMethodsPerActor` + boot guard + `cache-redis` production + hook actor_type + LINE จำลอง + `.env.example` backend | `medusa-config.ts`, `src/lib/{prod-guards,infra-modules}.ts`, `src/workflows/hooks/line-auth-callback.ts`, `tools/line-mock/server.mjs`, integration | ~250 + ~250 test | AC-324–326 | LINE-1 | — |
| LINE-3 | ☐ middleware `POST /store/customers` สำหรับ identity LINE (อีเมล/ซ้ำ) | `src/api/store/customers/line-signup.ts`, `middlewares.ts`, integration | ~120 + ~250 test | AC-327–329 | LINE-2 | — ∥ LINE-4/5/6a/11 |
| LINE-4 | ☐ affiliate register ด้วย LINE (แหล่งอีเมล, validator, matcher อีเมลตัวเล็ก) | `workflows/steps/get-auth-identity-email.ts`, `api/affiliate/{validators,middlewares,register}`, `api/normalize-email.ts`, integration | ~120 + ~250 test | AC-330–331 | LINE-2 | — ∥ |
| LINE-5 | ☐ route + workflow เชื่อม/ยกเลิก/สถานะ (customer + affiliate) | `api/store/customers/me/line/route.ts`, `api/affiliate/me/line/route.ts`, `workflows/{link-auth-identity,unlink-line-identity}.ts`, integration | ~250 + ~300 test | AC-332–333 | LINE-2 | — ∥ |
| LINE-6a | ☐ storefront login เว็บ customer: start/callback, ปุ่ม, notice, แยกขั้นหลัง login ร่วม, CI mock + env storefront | `app/api/auth/line/[actor]/{start,callback}/route.ts`, `lib/data/line-auth.ts`, `lib/data/customer.ts`, `modules/account/components/{login,register}`, `.github/workflows/ci.yml`, e2e | ~350 | AC-334–335 | LINE-2 | ✓ |
| LINE-6b | ☐ สมัครด้วย LINE: สร้างทันทีเมื่อมีอีเมล, หน้า `line/complete`, บัญชีซ้ำ | `app/[countryCode]/(main)/account/line/complete/page.tsx`, `lib/forms/line.ts`, `lib/data/line-auth.ts`, e2e | ~300 | AC-336–338 | LINE-3, LINE-6a | ✓ |
| LINE-7 | ☐ ส่วนเชื่อม/ยกเลิก LINE ในโปรไฟล์ customer + ซ่อนเปลี่ยนรหัสผ่าน | `modules/account/components/line-link`, หน้าโปรไฟล์, e2e | ~250 | AC-339 | LINE-5, LINE-6b | ✓ |
| LINE-8a | ☐ portal: login เว็บ + หน้า `affiliate/line/complete` | `lib/data/affiliate-portal.ts`, หน้า login/register ของ portal, e2e | ~350 | AC-340 | LINE-4, LINE-6a | ✓ |
| LINE-8b | ☐ portal: เชื่อม/ยกเลิก LINE ใน Profile | หน้า Profile ของ portal, e2e | ~200 | AC-341 | LINE-5, LINE-8a | ✓ ∥ LINE-9 |
| LINE-9 | ☐ LIFF ร้าน (`/[cc]/liff/[[...path]]`, bootstrap + stub e2e) | `app/[countryCode]/(main)/liff/[[...path]]/page.tsx`, `modules/liff/*`, `e2e/support/liff-stub.ts`, e2e | ~300 | AC-342–343 | LINE-6b | ✓ |
| LINE-10 | ☐ LIFF portal (`/[cc]/affiliate/liff/[[...path]]` ใช้ bootstrap ร่วม) | หน้า LIFF ของ portal, e2e | ~150 | AC-344 | LINE-8a, LINE-9 | ✓ |
| LINE-11 | ☐ `docs/ops/production.md`: env, ตั้งค่า LINE console, smoke test LINE จริง, แถว go-live + unit | `docs/ops/production.md`, `apps/backend/src/__tests__/line-env-docs.unit.spec.ts` | ~150 | AC-345 | LINE-2 (ชื่อ env); แก้ `.env.example` storefront หลัง LINE-6a | — ∥ |

- ลำดับ: LINE-1 → LINE-2 → {LINE-3, LINE-4, LINE-5, LINE-6a, LINE-11} ∥ → LINE-6b → {LINE-7, LINE-9} ∥ ; LINE-8a (หลัง LINE-4 + 6a) → {LINE-8b, LINE-10 (หลัง LINE-9)}
- ไฟล์ร่วม (ตัวที่ merge ทีหลัง sync): `src/api/middlewares.ts` LINE-3/4/5 · `lib/data/line-auth.ts` LINE-6a → 6b → 8a · `ci.yml` LINE-6a เท่านั้น ·
  `medusa-config.ts` LINE-2 เท่านั้น · `production.md` LINE-11 (OPS-37 ของรอบ 43 ยังไม่เริ่ม)
- integration หนัก: LINE-3/4/5 รันในเครื่องทีละไฟล์ตาม CLAUDE.md

## Open questions
- **Q-R60-5** identity ข้าม actor: Medusa บังคับ unique `(entity_id, provider)` → LINE user เดียวได้ auth identity เดียว แล้วผูก customer/affiliate ผ่าน `app_metadata` คนละ key
  (actor/บัญชี/token แยกกันครบ — แบบเดียวกับอีเมล emailpass ที่ใช้ทั้ง customer และ affiliate ในปัจจุบัน) ต่างจากถ้อยคำ "คนละ auth identity" ใน Q-R60-3 —
  (ก) identity เดียว สอง actor **(แนะนำ — ตามโมเดลของ Medusa, ยกเลิกเชื่อมฝั่งหนึ่งไม่กระทบอีกฝั่ง)** · (ข) ลงทะเบียน provider สองตัว `line`/`line-affiliate` ให้ได้คนละ identity (config ซ้ำ, ต้องแยก callback/สถานะ)
- **Q-R60-6** อีเมลที่กรอกเอง (LINE ไม่ส่ง) ยังไม่ยืนยันความเป็นเจ้าของ (เท่ากับสมัคร emailpass ตอนนี้) — (ก) ไม่ยืนยันรอบนี้ ใส่ backlog **(แนะนำ)** ·
  (ข) ใช้ email verification ของ Medusa 2.23 (`authVerificationsPerActor`) เพิ่ม task ~2 PR
- **Q-R60-7** customer ที่สมัครด้วย LINE อย่างเดียวจะตั้งรหัสผ่าน/ใช้ "ลืมรหัสผ่าน" ไม่ได้ (ไม่มี identity emailpass) — (ก) backlog **(แนะนำ)** · (ข) เพิ่ม task "ตั้งรหัสผ่าน" รอบนี้
- **Q-R60-8** อีเมลจาก LINE ชนบัญชีเดิม: (ก) ให้ไปล็อกอินแล้วเชื่อมเท่านั้น **(แนะนำ — ตาม Q-R60-2)** · (ข) ให้เลือกใช้อีเมลอื่นสมัครบัญชีใหม่ได้
- **Q-R60-9** `bot_prompt` (ชวนเพิ่มเพื่อน LINE OA ตอน login — ต้องผูก OA กับ channel): (ก) ไม่ทำ รวมกับงาน messaging ภายหลัง **(แนะนำ)** · (ข) `normal`/`aggressive` รอบนี้
- **Q-R60-10** ปุ่ม: (ก) ทำตาม LINE Login button guideline ด้วย asset ทางการ + `Button` ของ shadcn **(แนะนำ)** · (ข) ใช้รูปปุ่มสำเร็จของ LINE ทั้งภาพ
- งานของ owner (ไม่ใช่คำถาม): ขอ Email address permission ใน LINE console, ลงทะเบียน callback/LIFF endpoint ตามหัวข้อ Env, ตั้ง LIFF scope `openid profile email`, channel = Published
