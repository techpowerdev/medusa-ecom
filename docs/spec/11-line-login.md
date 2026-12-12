# 11 LINE Login + auto login ใน LIFF — customer และ affiliate
Status: draft (รอบ 60 — owner สั่ง 2026-12-12; ADR-048 proposed)
Goal (owner's words): "เพิ่มการสมัคร/ล็อกอินด้วย LINE Login (เว็บ browser) และ auto login ใน LIFF (เปิดผ่าน LINE OA) สำหรับ customer และ affiliate
ตาม best practice ของ Medusa v2 — ไม่แตะแอดมิน (actor `user` ยังใช้ emailpass อย่างเดียว)"
Out of scope: LINE Messaging API / push / แจ้งเตือนผ่าน OA (ทำแค่ชวนเพิ่มเพื่อน — กฎ 15), หน้า/ข้อมูล LINE ในแอดมิน,
ตั้งรหัสผ่านให้บัญชีที่สมัครด้วย LINE อย่างเดียว (Q-R60-7 = backlog), LINE MINI App, ล็อกอินด้วย LINE แบบไม่มี JavaScript, rate limit ทั่วไป (OPS-3b ⏸)

## คำตัดสิน owner (2026-12-12)
- **Q-R60-1 อีเมล**: ขอ scope `email`; LINE ไม่ส่งอีเมล → ผู้ใช้กรอกเองครั้งเดียวตอนสมัครครั้งแรก (ทุกบัญชีมีอีเมล) ใช้กฎอีเมลตัวเล็กเดิม (CORE-80, spec 01 กฎ 138)
- **Q-R60-2 บัญชีซ้ำ**: อีเมลตรงบัญชีเดิม → **ไม่ auto-link** แจ้งให้ล็อกอินวิธีเดิมแล้วกด "เชื่อม LINE" ที่หน้าบัญชี; ยกเลิกเชื่อมได้แต่ห้ามถอดวิธีล็อกอินสุดท้าย (กฎ 11)
- **Q-R60-3 affiliate**: ล็อกอินด้วย LINE ทั้งบน browser และใน LINE app ผ่าน LIFF app ของ portal (แยกจากของร้าน, LINE Login channel เดียวกัน — ADR-048 D4); affiliate ไม่ใช่ customer (spec 05)
- **Q-R60-4**: owner มี LINE Login channel, LIFF app, LINE OA แล้ว — ค่าที่ต้องตั้งในหัวข้อ "Env"; e2e ใน CI จำลอง LINE; smoke test กับ LINE จริงแบบ manual ใน `docs/ops/production.md`
- **Q-R60-5 = (ก)** (owner 2026-12-12 หลังได้รับแจ้งว่า Medusa บังคับ unique `(entity_id, provider)` ของ `provider_identity` จึงทำ "คนละ auth identity" ตามถ้อยคำเดิมของ Q-R60-3 ตรงตัวไม่ได้):
  LINE user หนึ่งคน = auth identity เดียว ผูกได้ทั้ง `customer_id` และ `affiliate_id` (actor/token แยกกัน — ADR-048 D3)
- **Q-R60-6 = ทำในรอบ 60**: อีเมลที่กรอกเองต้องยืนยันก่อนสร้าง customer/affiliate (กฎ 7) — เหตุผลใน ADR-048 Consequences
- **ยืนยันอีเมลด้วยรหัสอย่างเดียว ไม่มีลิงก์ในอีเมล** (owner 2026-12-12): บนมือถือลิงก์มักเปิดใน browser อื่นที่ไม่มี session ของ LINE, ระบบสแกนลิงก์ของอีเมลอาจเปิดลิงก์เอง
  และรหัสใน URL อาจหลุดลง log — ช่องกรอกรับการวางรหัส 43 ตัว และอีเมลแสดงรหัสให้คัดลอกง่าย (กฎ 16, Workflows; ADR-048 D9)
- **Q-R60-7 = backlog** · **Q-R60-8 = ไม่ได้** (อีเมลชน → ล็อกอินบัญชีเดิมแล้วเชื่อม LINE เท่านั้น)
- **Q-R60-9 = ทำในรอบ 60**: ชวนเพิ่มเพื่อน OA ด้วย "Add friend option" ของ LIFF app (ADR-048 D8) — ไม่ทำ messaging
- **Q-R60-10 = (ก)**: ปุ่มตาม LINE Login button guideline (asset ทางการ) + `Button` ของ shadcn (กฎ 17)
- **การออกแบบ (owner 2026-12-12 รอบสอง)**: ใช้ **LIFF SDK อย่างเดียว** ทั้งบน browser และใน LINE app — ไม่มี OAuth redirect ฝั่ง server (ADR-048 D1/D7)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลงทะเบียนวิธีล็อกอินใหม่ | Auth Module Provider (`AbstractAuthModuleProvider`, `authIdentityProviderService.create/update/retrieve`) | **custom provider `line`** (`src/modules/line-auth`) รับ id_token อย่างเดียว — ไม่มี LINE provider ทางการ (ADR-048 D1) |
| OIDC ทั่วไป | `@medusajs/auth-oidc` 2.23.1 | **ไม่ใช้** — ADR-048 D1 |
| แลก id_token เป็น token ของ Medusa | `POST /auth/{actor}/{provider}` (provider คืน `authIdentity` → route ออก JWT), `POST /auth/token/refresh` | use as-is |
| จำกัด provider ต่อ actor | `http.authMethodsPerActor` — `defineConfig` ตั้ง `user: ["emailpass"]` ให้เองเมื่อไม่กำหนด (`utils/dist/common/define-config.js:514-517`) | use as-is — ตั้ง `customer`/`affiliate`; AC-324 เป็น regression |
| ค่าเริ่มต้น MFA | `applyDefaultAuthMfaOptions` เติม `mfa.encryption_key` ให้ config ที่เรากำหนด (`define-config.js:131-150, :423`) | use as-is — ใส่แค่ `emailpass` + `line` ใน `providers` |
| state ของ OAuth / Cache module | Auth module เรียก Cache module เฉพาะใน `setState`/`getState` และ MFA challenge (`auth/dist/services/auth-module.js:453, 528-544`) | **ไม่ใช้** — provider ไม่มี state จึงไม่ต้องเพิ่ม `cache-redis` |
| ผูก identity กับ actor | `app_metadata.<actor>_id`, `setAuthAppMetadataStep` | use as-is สำหรับ link; **custom step ลบ key** สำหรับ unlink (`value: null` เหลือ key `null` → link/สมัครครั้งต่อไป throw "already exists") |
| สร้าง customer + ตรวจอีเมล | `POST /store/customers` → `createCustomerAccountWorkflow` → `validateCustomerAccountCreation` (core-flows `customer/steps/validate-customer-account-creation.js`): ไม่มีอีเมล → `invalid_data`; อีเมล ≠ `user_metadata.email` ของ provider identity (trim + lowercase) → `unauthorized`; ซ้ำ `has_account` → `duplicate_error` — **ข้ามการเทียบเมื่อ identity ไม่มีอีเมล** | use as-is + guard ช่องโหว่ "identity LINE ไม่มีอีเมล" (กฎ 7d) |
| ออก/ยืนยันรหัส | `requestVerificationWorkflow` (provider `token` ในตัว: รหัส `randomBytes(32).toString("base64url")` 43 ตัว, เก็บ `sha256` hex ใน `provider_metadata.token_hash`, upsert แถวต่อ `(auth_identity_id, entity_id, entity_type)`, ตั้ง `requested_at`; event `auth.verification_requested` พร้อม `code`), `confirmAuthVerification`, `listAuthVerifications`/`listAndCountAuthVerifications` | use as-is **ผ่าน route ของเราเท่านั้น** — `TokenVerificationProvider.confirm` หาแถวจาก `token_hash` อย่างเดียว (ไม่ใช้ `auth_identity_id`) และ Medusa เปิด `POST /auth/verification/confirm` แบบ `allowUnauthenticated` (`api/auth/middlewares.js:153-160`) จึงต้องตรวจเจ้าของก่อน confirm เอง (กฎ 7c) และปิด route ของ Medusa สำหรับ `line_email` (กฎ 7e) · **ไม่ใช้** `http.authVerificationsPerActor` (gate ด้วย `entity_id` ของ provider identity = LINE `sub` — `api/auth/utils/validate-verification.js`) |
| สร้าง affiliate | `POST /affiliate/register` + `createAffiliateAccountWorkflow` ของเรา (spec 05) | extend — แหล่งอีเมล + ตรวจซ้ำใน workflow ของเรา (กฎ 9) |
| แปลง error ไม่มี code | `apps/storefront/src/lib/util/medusa-api-error.ts` (ADR-028) | extend — เพิ่มรายการ `duplicate_error` (กฎ 14) |
| login ฝั่ง LINE / ตรวจ id_token | LIFF SDK (CDN `https://static.line-scdn.net/liff/edge/2/sdk.js`: `init`, `isInClient`, `isLoggedIn`, `login`, `getIDToken`, `logout`) · `POST https://api.line.me/oauth2/v2.1/verify` | use as-is (ADR-048 D2, D5) — ไม่เพิ่ม dependency |
| อีเมลถูกรูปแบบ / lock / UI | `isEmail` ของ `@medusajs/framework/utils` + `normalizeEmail` เดิม · Locking module · shadcn + RHF/`zod/mini` (ADR-030/043) | use as-is |

## Env (Q-R60-4 — ชื่อเท่านั้น)
- backend (`apps/backend/.env.example`, `docs/ops/production.md`): `LINE_CHANNEL_ID` · ทดสอบเท่านั้น: `LINE_API_BASE_URL` (กฎ 5 — staging/prod ที่ใช้ LINE จริงห้ามตั้ง แม้ `ALLOW_TEST_PROVIDERS=true`)
- storefront (`apps/storefront/.env.example`, build arg): `NEXT_PUBLIC_LINE_LOGIN_ENABLED`, `NEXT_PUBLIC_LINE_LIFF_ID` (ร้าน), `NEXT_PUBLIC_LINE_AFFILIATE_LIFF_ID` (portal)
- LINE Developers console (owner): LIFF app ร้าน endpoint `${STOREFRONT_URL}/th/line`, LIFF app portal endpoint `${STOREFRONT_URL}/th/affiliate/line` (ทั้งคู่ scope `openid` `profile` `email`,
  Add friend option = On (normal)); Linked LINE Official Account ของ channel = OA ของร้าน; Email address permission; channel = Published

## Data model (only new/changed)
none — ใช้ `auth_identity`/`provider_identity`/`auth_verification` ของ Auth module: `provider = "line"`, `entity_id` = LINE `sub`,
`user_metadata = { email?, email_source?: "line" | "verified", name, picture? }`; verification `entity_type = "line_email"`, `entity_id` = อีเมลที่ผ่าน `isEmail` + `normalizeEmail`

## Workflows (name, steps, compensation)
- `link-auth-identity` (customer + affiliate): `resolveLineIdentityStep` (`authModule.authenticate("line", { body: { id_token } })` → identity) →
  `acquireLockStep(["auth-link:<actor_type>:<actor_id>", "auth-link:<auth_identity_id>"])` (ลำดับตายตัว) → `validateLinkableStep` → `setAuthAppMetadataStep` (compensation ลบ key) → `releaseLockStep`
- `unlink-line-identity`: lock `auth-link:<actor_type>:<actor_id>` → `validateUnlinkableStep` → `removeAuthAppMetadataKeyStep` (custom; compensation คืนค่าเดิม) → release
- `request-line-email-verification`: lock `auth-link:<auth_identity_id>` → `validateLineEmailRequestStep` (กฎ 7a–7b) → `requestVerificationWorkflow` ของ Medusa (as step) → release
- `confirm-line-email` (กฎ 7c): lock `auth-link:<auth_identity_id>` → `findVerificationByCodeStep` (`listAuthVerifications({ provider_metadata: { token_hash: sha256hex(code) } })` — ฟังก์ชัน hash
  เดียวกับ `auth/dist/utils/verification-token.js`; เขียนเป็น helper ของเราพร้อม test ที่เทียบกับแถวจริง) → `assertOwnVerificationStep` (แถวมีอยู่, `auth_identity_id` = ผู้เรียก,
  `entity_type = "line_email"`, `verified_at` ว่าง, `requested_at + LINE_EMAIL_VERIFICATION_TTL_SECONDS` ยังไม่ถึง — ไม่ผ่าน → throw **ก่อน** เรียก confirm) → `setLineIdentityEmailStep`
  (อ่าน `user_metadata` ล่าสุดแล้วตั้งเฉพาะ `email` + `email_source: "verified"`; compensation คืน**เฉพาะสอง key นี้**เป็นค่าเดิม ไม่คืนทั้งก้อน) → `confirmVerificationStep`
  (`confirmAuthVerification({ code })` — **step สุดท้าย** ไม่มี compensation; error ใดๆ map เป็น `LINE_EMAIL_VERIFICATION_INVALID` และถอยอีเมลกลับ) → release
- ค่าคงที่ `LINE_EMAIL_VERIFICATION_TTL_SECONDS = 900` ตัวเดียว ส่งเป็น option `ttl_seconds` ของ verification provider `token` ใน config ของ Auth module
  (`options.verification.providers[{ id: "token", options }]` — `auth/dist/loaders/providers.js:64, 106`; ค่าเริ่มต้นของ Medusa ก็ 900) และใช้ใน `assertOwnVerificationStep`
- subscriber `auth.verification_requested` (`src/subscribers/line-email-verification.ts`): เฉพาะ `entity_type = "line_email"` และมี `code` → อีเมลไทยแสดงรหัสในกล่องตัวอักษรความกว้างคงที่
  (คัดลอกง่าย, ไม่มีลิงก์ยืนยัน) ผ่าน Notification module channel `email` ไปที่ `entity_id`; อื่นๆ ไม่ทำอะไร
- สร้าง customer: `createCustomerAccountWorkflow` ของ Medusa ตามเดิม · affiliate: `createAffiliateAccountWorkflow` เดิม (เปลี่ยน `getAuthIdentityEmailStep` + ตรวจซ้ำ)

## API routes (store / admin), auth, request/response shape
- Medusa: `POST /auth/{customer|affiliate}/line` body `{ id_token }` → `{ token }`; `POST /auth/token/refresh`; `POST /store/customers`
- ของเรา:
  - `POST /store/customers/line-email/request` body `{ email }` → `{ requested: true }` · `POST /store/customers/line-email/confirm` body `{ code }` → `{ email }`
    (token customer `allowUnregistered: true`; affiliate คู่กันที่ `/affiliate/line-email/{request,confirm}` เพิ่มใน regex ข้อยกเว้นของ spec 05 กฎ 18)
  - `GET /store/customers/me/line`, `GET /affiliate/me/line` → `{ linked, password_login }` · `POST` body `{ id_token }` → `{ linked: true }` · `DELETE` → `{ linked: false }`
  - middleware: `POST /store/customers` (กฎ 7d), `POST /auth/verification/request` และ `POST /auth/verification/confirm` ของ Medusa (กฎ 7e)
- error ของเรา (ADR-028: 400 `invalid_data` + `code`): `LINE_EMAIL_NOT_VERIFIED`, `LINE_EMAIL_INVALID`, `LINE_EMAIL_VERIFICATION_INVALID`, `LINE_EMAIL_VERIFICATION_LIMIT`, `LINE_EMAIL_NOT_ALLOWED`,
  `LINE_EMAIL_ACCOUNT_EXISTS` (affiliate), `LINE_ALREADY_LINKED`, `LINE_ID_TOKEN_INVALID`, `LINE_UNLINK_LAST_METHOD` · ของ Medusa (ไม่มี code): `duplicate_error`/`unauthorized` ของ `validateCustomerAccountCreation`
- admin: none

## Admin UI (widgets/pages) and Storefront pages
- Admin: none
- Storefront: หน้า LINE ร้าน `/[cc]/line/[[...path]]` และ portal `/[cc]/affiliate/line/[[...path]]` (`line-loading`, `line-login-error`, `line-retry-button`, `line-js-required`);
  ปุ่ม `line-login-button` / `affiliate-line-login-button` (ลิงก์ไปหน้า LINE); `/[cc]/account/line/complete` (`line-complete-form`), `/[cc]/affiliate/line/complete` (`affiliate-line-complete-form`);
  ส่วน LINE ในโปรไฟล์ (`line-link-section`, `affiliate-line-link-section`, `line-link-scope-note`)

## Business rules (numbered, testable)
1. provider `line` ลงทะเบียนใน Auth module คู่กับ `emailpass` เฉพาะเมื่อตั้ง `LINE_CHANNEL_ID`; `http.authMethodsPerActor` = `{ customer: ["emailpass","line"], affiliate: ["emailpass","line"] }`
   (`user` ปล่อยค่าเริ่มต้น `["emailpass"]` ของ `defineConfig`); ไม่ตั้ง LINE → ไม่มี `line`
2. provider รับเฉพาะ `authenticate` ที่ body มี `id_token` (string 1–4096 ตัว) — ไม่มี redirect/state/callback: ไม่มี `id_token` → `success: false`; `validateCallback` → `success: false`;
   `register` และ `update` → throw
3. ตรวจ id_token ด้วย `POST ${LINE_API_BASE_URL}/oauth2/v2.1/verify` (`id_token`, `client_id` = `LINE_CHANNEL_ID`) เท่านั้น — ใช้ `sub`, `email`, `name`, `picture` จาก response;
   non-2xx/timeout 10 วิ → `success: false` ข้อความ `"Authentication failed"`; ไม่ decode id_token เอง
4. identity: LINE user หนึ่งคน = auth identity เดียว (Q-R60-5) `entity_id` = `sub`; ทุก login อัปเดต `name`, `picture`; LINE ส่งอีเมลที่ผ่าน `isEmail` → ตั้ง `email` (`normalizeEmail`) +
   `email_source: "line"`; ไม่ส่ง → คงค่าเดิม (อีเมลที่ยืนยันแล้วไม่หาย); ไม่เก็บ token ใดของ LINE
   - 4a กัน lost update กับ `setLineIdentityEmailStep` (ทั้งคู่เขียน `user_metadata` ทั้งก้อน — การ merge key อย่างเดียวไม่พอเพราะยังเป็น read-modify-write): identity ที่มีอยู่แล้ว provider
     ถือ lock `auth-link:<auth_identity_id>` (key เดียวกับ workflow) ผ่าน Locking module ที่ Auth module inject (`auth-module.js:39` `locking`) → อ่าน `user_metadata` ใหม่ใน lock →
     merge เฉพาะ key ที่ provider เป็นเจ้าของ (`name`, `picture`, และ `email`/`email_source` เฉพาะเมื่อ LINE ส่งอีเมล) → เขียน → ปล่อย lock; เลือก lock เพราะเป็นทางเดียวที่ปิด race ได้จริง
     โดยไม่เพิ่ม infra (builder ยืนยันว่า container ของ provider resolve `locking` ได้ — ถ้าไม่ได้ให้หยุดและรายงาน planner); identity ใหม่ (สร้างครั้งแรก) ไม่ต้อง lock
5. `LINE_API_BASE_URL` (ค่าเริ่มต้น `https://api.line.me`) override ได้เฉพาะนอก production หรือ `ALLOW_TEST_PROVIDERS=true` (ADR-010); production ที่ override โดยไม่มี flag → บูตไม่ขึ้น
6. log ของ flow นี้มีเฉพาะประเภทเหตุ (`id_token_missing`, `verify_rejected`, `verify_timeout`, `verification_not_owned`, …) — ห้ามมี id_token, รหัสยืนยัน, อีเมล, ชื่อ (ต่อกฎ PII spec 07)
7. ยืนยันอีเมลที่กรอกเอง (Q-R60-6):
   - 7a `…/line-email/request` ใช้ได้เฉพาะ identity ที่มี provider `line`, ยังไม่มี `<actor>_id` ของ route นั้น และยังไม่มี `user_metadata.email` ไม่งั้น 400 `LINE_EMAIL_NOT_ALLOWED`;
     อีเมลต้องผ่าน `isEmail` หลัง `normalizeEmail` ไม่งั้น 400 `LINE_EMAIL_INVALID` (ค่าที่ normalize แล้วคือ `entity_id`)
   - 7b เพดาน (นับจากแถว `auth_verification` ของ identity + `entity_type = "line_email"` ด้วย `listAndCountAuthVerifications`): อีเมลต่างกันได้ไม่เกิน 3 ต่อ identity และขอซ้ำอีเมลเดิมได้เมื่อ
     `requested_at` เก่ากว่า 120 วิ — เกิน → 400 `LINE_EMAIL_VERIFICATION_LIMIT` ไม่ส่งอีเมล
   - 7c `…/line-email/confirm` `{ code }` (ต้องผ่านเงื่อนไข identity ของ 7a): workflow `confirm-line-email` — ตรวจเจ้าของจาก `token_hash` **ก่อน** เรียก `confirmAuthVerification`;
     รหัสไม่พบ/ของ identity อื่น/`entity_type` อื่น/ยืนยันแล้ว/หมดอายุ → 400 `LINE_EMAIL_VERIFICATION_INVALID` และแถวนั้น**ไม่ถูกแตะ** (ยังยืนยันโดยเจ้าของได้ภายหลัง);
     อีเมลตั้งได้ทางนี้ทางเดียว (ไม่มีทางตั้งจากแถวที่ `verified_at` แล้ว); confirm เป็น step สุดท้าย ล้ม → อีเมลถูกถอยคืน แถวยังไม่ verified จึงลองรหัสเดิมซ้ำได้ — ไม่ต้องมีทางกู้อื่น
   - 7d `POST /store/customers` ที่ identity (อ่านจาก DB ด้วย `auth_identity_id` — ไม่เชื่อ `user_metadata` ใน JWT ซึ่งเป็นค่า ณ ตอนออก token) มี provider `line`, ไม่มี `emailpass` และไม่มี
     `user_metadata.email` → 400 `LINE_EMAIL_NOT_VERIFIED` (ช่องที่ Medusa ข้ามการเทียบ); นอกนั้น Medusa ตรวจตามเดิม (ไม่ตรง → `unauthorized`, ซ้ำ → `duplicate_error`)
   - 7e route ของ Medusa: `POST /auth/verification/request` ที่ `entity_type = "line_email"` → 400 `LINE_EMAIL_NOT_ALLOWED`; `POST /auth/verification/confirm` ที่รหัสเป็นของแถว `line_email` → 400 ไม่ยืนยัน
   - 7f storefront ส่ง `email` = อีเมลของ identity และ `first_name` = ชื่อ LINE ตัด 100 ตัว ไม่ส่ง `last_name`
8. บัญชีซ้ำ (Q-R60-2/8): customer → `duplicate_error` ของ Medusa (ไม่สร้าง ไม่ auto-link); affiliate → 400 `LINE_EMAIL_ACCOUNT_EXISTS` จาก workflow ของเรา
9. `POST /affiliate/register` (spec 05 กฎ 13 คงเดิม — ไม่รับ `email` ใน body): อีเมลจาก `emailpass.entity_id` → ไม่มีจึงใช้ `user_metadata.email` ของ provider `line` (จาก LINE หรือยืนยันแล้ว — ไม่ว่าจะยืนยัน
   ตอนสมัคร customer หรือ affiliate) → ไม่มี → 400 `LINE_EMAIL_NOT_VERIFIED`; affiliate อีเมลเดียวกันมีแล้ว → 400 `LINE_EMAIL_ACCOUNT_EXISTS`
10. เชื่อม LINE (`POST …/me/line` `{ id_token }`): id_token ไม่ผ่านกฎ 3 → 400 `LINE_ID_TOKEN_INVALID`; identity ผูก actor ชนิดเดียวกันแล้ว หรือ actor มี identity `line` อยู่แล้ว → 400 `LINE_ALREADY_LINKED`;
    ยิงพร้อมกันสำเร็จครั้งเดียว
11. ยกเลิกเชื่อม: actor ต้องมี identity `emailpass` ผูก actor เดียวกัน ไม่งั้น 400 `LINE_UNLINK_LAST_METHOD`; สำเร็จ = **ลบ key** `<actor>_id` (actor ชนิดอื่นบน identity เดียวกันไม่ถูกแตะ)
12. หน้า LINE (`/<cc>/line/[[...path]]`, portal `/<cc>/affiliate/line/[[...path]]` — LIFF endpoint ของแต่ละแอป; **ที่เดียวที่โหลด SDK**) query `intent=login|link`, `return_to`, ค่าหลัง login เดิม:
    - 12a URL มี `liff.state` (เปิดจาก LINE/LIFF URL) → แสดง `line-loading` เรียก `liff.init` อย่างเดียว; SDK พาไป `/<cc>/line/<path>` เอง แล้วหน้านั้นทำ 12b
    - 12b `liff.init({ liffId })` → `!liff.isLoggedIn()` (เกิดเฉพาะ browser ภายนอก) → `liff.login({ redirectUri: <URL ปัจจุบันของหน้านี้> })` ครั้งเดียว; กลับมาแล้วยังไม่ login หรือ URL มี `error` → 12g
    - 12c `liff.getIDToken()` → server action: `intent=login` → `POST /auth/<actor>/line`; `intent=link` → route กฎ 10 ด้วย session เดิม แล้วกลับโปรไฟล์ (`line=linked` หรือ `line_error=<code>`)
    - 12d แลกสำเร็จ → `liff.logout()` เมื่อ `!liff.isInClient()` (ไม่ทิ้ง token ของ LINE ใน localStorage) ก่อน navigate
    - 12e ปลายทาง: `path` ไม่ว่าง → `/<cc>/<path>` (portal `/<cc>/affiliate/<path>`); ไม่งั้น `return_to`; ทั้งสองผ่าน `readReturnTo` (ไม่ผ่าน → `/<cc>/account` / `/<cc>/affiliate`)
    - 12f ปิด JavaScript → `line-js-required` (ล็อกอินด้วยอีเมลยังใช้ได้โดยไม่ต้องมี JS)
    - 12g ล้ม (ยกเลิก login, id_token `null`, verify ปฏิเสธ/timeout) → `line-login-error` + `line-retry-button`; บน browser ภายนอกเรียก `liff.logout()` ทันที; ไม่เรียก `liff.login` ซ้ำอัตโนมัติ (กันวน);
      `line-retry-button`: ใน LINE app = reload หน้า, บน browser ภายนอก = `liff.logout()` แล้ว `liff.login({ redirectUri })` ใหม่
13. หลังได้ token (กฎ 12c `intent=login`):
    - 13a เครื่องใช้ร่วม: มี session actor ชนิดเดียวกันอยู่และ id ตรงกับของ LINE → คง session; ไม่ตรงหรือ LINE ยังไม่มี actor → ออกจากระบบแบบ `signout` (ล้าง token + cookie cart) ก่อน
    - 13b มี `actor_id` → ขั้นหลัง login เดิม (`setAuthToken`, revalidate, `transferCart`, `restoreActiveCart`, ลำดับตาม spec 01 กฎ 165d — ฟังก์ชันร่วมกับ `completeLogin`) / affiliate ตั้ง `_affiliate_jwt`
    - 13c ไม่มี actor → token เก็บใน cookie httpOnly `_line_pending` / `_line_affiliate_pending` (1800 วิ, ห้ามใส่ `_medusa_jwt`/`_affiliate_jwt`); customer ที่ identity มีอีเมล → สร้างทันที;
      ไม่มีอีเมล → `line/complete`; affiliate → `line/complete` เสมอ (ข้ามขั้นอีเมลถ้า identity มีแล้ว); สร้างแล้ว → `POST /auth/token/refresh` → cookie session → ลบ pending → 13b
14. error ระหว่างสมัคร: `duplicate_error` (เพิ่ม `CUSTOMER_EMAIL_HAS_ACCOUNT` ใน `UNCODED_MEDUSA_ERRORS` ตาม status/type/ข้อความจริงจาก integration) หรือ `LINE_EMAIL_ACCOUNT_EXISTS` → หน้า login
    `line_error=email_exists` (customer: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน แล้วเชื่อม LINE ที่หน้าบัญชี"; portal: ข้อความเดียวกันที่อ้าง Profile ของ portal);
    `unauthorized` ของ `POST /store/customers` → `line_error=failed` (ไม่เข้า flow session หมดอายุของ CORE-102); ไม่มี/หมดอายุ pending → `line_error=expired`; ข้อความเป็นไทยในโค้ด ค่าที่ไม่รู้จักไม่แสดง
15. เพิ่มเพื่อน OA: "Add friend option" = On (normal) ของ LIFF app ทั้งสองตัว (ตั้งใน console — ไม่มีโค้ด); ไม่อ่าน/เก็บสถานะเพื่อน
16. ฟอร์ม `line/complete`: ขั้นอีเมล (`line-complete-email-input`, `line-complete-send-code`) → ขั้นรหัส (`line-complete-code-input` แบบ `type="text"`, `autoComplete="one-time-code"`,
    ไม่มี `inputMode="numeric"`, ไม่จำกัด `maxLength` 6 (รับรหัส base64url 43 ตัว, ยาว ≤ 64), รับการวาง, ตัดช่องว่างหัวท้าย; `line-complete-submit`, `line-complete-resend`); RHF + `zod/mini` schema เดียว client/server (ADR-043);
    affiliate เพิ่ม `name` (prefill ชื่อ LINE)/`code` ตาม `lib/forms/affiliate.ts`; disabled + loading ระหว่างส่ง; error ราย field ตาม spec 09 (`LINE_EMAIL_VERIFICATION_LIMIT` แสดงที่ช่องอีเมล)
17. ปุ่ม LINE: `Button` ของ shadcn (`asChild` + `<a>` ไปหน้ากฎ 12) สี/โลโก้ตาม LINE Login button guideline (asset ใน `apps/storefront/public/line/`); แสดงเมื่อ `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`
18. ส่วน LINE ในโปรไฟล์: ไม่ผูก → `line-link-button` (หน้า LINE `intent=link`); ผูกแล้ว + `password_login` → `line-unlink-button` + `AlertDialog`; ผูกแล้วไม่มีรหัสผ่าน → `line-unlink-blocked`;
    `password_login = false` → ซ่อนส่วนเปลี่ยนรหัสผ่าน; `line-link-scope-note` อธิบายว่าการเชื่อมมีผลกับบัญชีนี้เท่านั้น (ร้านกับ portal เชื่อมแยกกัน) (affiliate prefix `affiliate-`)
19. ไม่มี guest: LINE login ไม่สร้าง cart และไม่เปลี่ยน authenticate ของ store route ใด
20. กรณีผสม emailpass/LINE ข้าม actor (ไม่มี auto-link ทุกกรณี — Q-R60-2):
    - 20a customer ด้วย LINE แล้วเข้า portal ด้วย LINE เดียวกัน → identity เดิม; อีเมลที่ identity มีอยู่ (จาก LINE หรือยืนยันแล้ว) ใช้สมัคร affiliate ได้ทันทีไม่ต้องยืนยันซ้ำ
    - 20b identity LINE ผูก customer อยู่ แต่ portal มี affiliate emailpass อีเมลเดียวกัน → สมัคร affiliate ด้วย LINE ได้ `LINE_EMAIL_ACCOUNT_EXISTS` → ต้องล็อกอิน portal ด้วยอีเมล/รหัสผ่านแล้วเชื่อมที่ Profile
      (กลับกัน: identity ผูก affiliate อยู่ + customer emailpass อีเมลเดียวกัน → `duplicate_error` → ล็อกอินร้านแล้วเชื่อม)
    - 20c customer emailpass ที่ไม่มี affiliate เข้า portal ด้วย LINE → สร้าง affiliate ใหม่บน identity LINE (actor คนละชนิด อีเมลซ้ำกับ customer ได้); บัญชี customer ไม่เปลี่ยน
    - 20d token ของ customer ใช้ `/affiliate/*` ไม่ได้ และกลับกัน แม้ identity LINE ผูกทั้งคู่ (actor_type ใน token แยก — spec 05 กฎ 18)

## Acceptance criteria (Given/When/Then, numbered AC-1..n)
- AC-321 (LINE-1, กฎ 2) unit: `authenticate` ไม่มี `id_token` → `success: false` ไม่เรียก `fetch` ไม่มี `location`; `validateCallback` → `success: false`; `register`, `update` → throw
- AC-322 (LINE-1, กฎ 3, 4) unit (mock `fetch`): `{ id_token }` → verify ด้วย `id_token` + `client_id` → identity ใหม่ `entity_id = sub`, `user_metadata.email` ตัวเล็ก + `email_source: "line"`;
  ซ้ำ → `update` identity เดิม; verify 400/timeout → `success: false`, `error = "Authentication failed"`; อีเมลจาก LINE ที่ไม่ผ่าน `isEmail` → ไม่ตั้ง
- AC-323 (LINE-1, กฎ 2, 6) unit: `id_token` ว่าง/4097 ตัว/ไม่ใช่ string → `success: false` ไม่เรียก LINE; ทุกเคส AC-321–323, 348 ข้อความเข้า logger ไม่มี id_token, อีเมล, ชื่อของ fixture
- AC-324 (LINE-2, กฎ 1 — regression ค่าเริ่มต้น Medusa) integration: `POST|GET /auth/user/line` → 400 `not_allowed`; token customer จาก LINE เรียก `POST /auth/line/user` → ≥ 400 จำนวน `user` ไม่เปลี่ยน;
  `POST /auth/user/emailpass` แอดมิน seed → 200; `POST /auth/customer/emailpass` → 200
- AC-325 (LINE-2, กฎ 2, 3) integration (verify จำลอง): `POST /auth/customer/line` `{ id_token }` ที่ mock ยอมรับ → 200 token `actor_id = ""`, `auth_provider = "line"`; mock ตอบ 400 (หมดอายุ/`aud` ไม่ตรง) → 401;
  `POST /auth/customer/line/callback` → 401
- AC-326 (LINE-2, กฎ 1, 5) unit: production + `LINE_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS` → throw; ไม่ตั้ง `LINE_CHANNEL_ID` → providers = `emailpass` อย่างเดียว ไม่มี `line` ใน `authMethodsPerActor`;
  ตั้งแล้ว → มีทั้งสอง; ทุกกรณีไม่มี `cache-redis` เพิ่ม
- AC-327 (LINE-3b, กฎ 7f — Medusa ตรวจ) integration: identity LINE อีเมล `Line.A@Example.com` → `POST /store/customers` `{ email: "LINE.a@example.com" }` → 200 `line.a@example.com`; refresh → `actor_id` = customer,
  `GET /store/customers/me` 200; `{ email: "other@example.com" }` → 401 `unauthorized` ไม่มี customer
- AC-328 (LINE-2, กฎ 7d) integration: identity LINE ไม่มีอีเมล → `POST /store/customers` `{ email: "typed@example.com" }` → 400 `LINE_EMAIL_NOT_VERIFIED` ไม่มี customer; ตั้ง
  `user_metadata.email` ของ identity นั้นใน DB (fixture) แล้วใช้ token เดิมที่ออกก่อนหน้า → 200 (guard อ่านจาก DB); token emailpass ที่ยังไม่มี customer → 200 (เดิม)
- AC-329 (LINE-3b, กฎ 8) integration: customer emailpass `a@x.com` + identity LINE อีเมล `a@x.com` → `POST /store/customers` → `duplicate_error` ของ Medusa, customer `a@x.com` = 1 แถวเดิม, identity ไม่มี `customer_id`
- AC-330 (LINE-4, กฎ 8, 9) integration: LINE มีอีเมล → `/affiliate/register` `{name, code}` → 200 อีเมล LINE; `email` ใน body → 400 (AC-15/AC-55 เดิมผ่าน); ไม่มีอีเมลยังไม่ยืนยัน → 400 `LINE_EMAIL_NOT_VERIFIED`;
  หลังยืนยันผ่าน `/affiliate/line-email/{request,confirm}` → 200 อีเมลที่ยืนยัน; ซ้ำ affiliate เดิม → 400 `LINE_EMAIL_ACCOUNT_EXISTS`
- AC-331 (LINE-4, กฎ 20a, 20d) integration: identity LINE ไม่มีอีเมลจาก LINE ยืนยันอีเมลตอนสมัคร customer แล้วสมัคร affiliate → 200 ไม่มีการขอรหัสใหม่ (notification ไม่เพิ่ม), `app_metadata` มีทั้งสอง key,
  `provider_identity` `line` = 1 แถว; token customer → `GET /affiliate/me` 401; token affiliate → `GET /store/customers/me` 401; `POST /store/customers/line-email/request` ด้วย identity ที่มีอีเมลแล้ว → 400 `LINE_EMAIL_NOT_ALLOWED`
- AC-332 (LINE-5a, กฎ 10) integration: customer emailpass `POST /store/customers/me/line` `{ id_token }` → 200 แล้ว `POST /auth/customer/line` ได้ customer นี้, `GET` = `{linked:true, password_login:true}`;
  verify ปฏิเสธ → 400 `LINE_ID_TOKEN_INVALID`; LINE ผูก customer อื่น → 400 `LINE_ALREADY_LINKED`; สอง request พร้อมกัน (LINE สองคน customer เดียว) → 200 หนึ่ง 400 หนึ่ง; เคสเดียวกันที่ `/affiliate/me/line`
- AC-333 (LINE-5b, กฎ 11) integration: emailpass + LINE → `DELETE` 200, ไม่มี key `customer_id`, `affiliate_id` บน identity เดียวกันยังอยู่, login LINE → `actor_id = ""`, เชื่อมใหม่ 200; LINE อย่างเดียว →
  400 `LINE_UNLINK_LAST_METHOD` ยังเชื่อมอยู่, `password_login = false`; เคสเดียวกันที่ `/affiliate/me/line`
- AC-334 (LINE-6a, กฎ 12b–12e, 17) e2e (stub LIFF แบบ browser ภายนอก): customer ผูก LINE แล้ว ที่ `/th/account?return_to=/th/store` กด `line-login-button` → หน้า LINE เรียก `liff.login` 1 ครั้งด้วย
  `redirectUri` = URL ของหน้า → stub login แล้ว → `/th/store` login แล้ว และ `liff.logout` ถูกเรียก; `return_to=//evil.example` → `/th/account`
- AC-335 (LINE-6a, กฎ 12f, 12g, 14) e2e: กลับจาก `liff.login` ยังไม่ login (ยกเลิก) → `line-login-error` + `line-retry-button`, `liff.login` รวม 1 ครั้ง; verify ปฏิเสธ → `line-login-error` + `liff.logout`
  ถูกเรียก ไม่มี `_medusa_jwt`; กด `line-retry-button` (browser ภายนอก) → `liff.logout` แล้ว `liff.login` อีก 1 ครั้ง; (LINE app) → reload ไม่มี `liff.login`; ปิด JavaScript → `line-js-required` และฟอร์ม
  อีเมล/รหัสผ่านที่ `/th/account` ยังล็อกอินได้
- AC-336 (LINE-6b, กฎ 13c) e2e: LINE ใหม่มีอีเมล → `/th/account` ไม่มีฟอร์ม โปรไฟล์แสดงอีเมลนั้น; ไม่มี cookie `_line_pending`
- AC-337 (LINE-6b, กฎ 7, 16) e2e: LINE ใหม่ไม่มีอีเมล → `line-complete-form`; อีเมลว่าง/ผิดรูปแบบ → error ราย field ไทย; ส่งอีเมล → ขั้นรหัส; รหัสผิด → `line-complete-code-input-error`; วางรหัส 43 ตัวจาก
  notification (admin API ด้วย `adminHeaders`) พร้อมช่องว่างหัวท้าย → `/th/account` อีเมลนั้น; `/th/account/line/complete` ไม่มี pending → หน้า login + `line-login-error`
- AC-338 (LINE-6b, กฎ 8, 14) e2e: LINE อีเมลตรง customer emailpass → หน้า login + `line-login-error` ข้อความ `email_exists` (≠ fallback) และ customer อีเมลนั้น = 1
- AC-339 (LINE-7, กฎ 18) e2e: emailpass เชื่อม (`line-link-button` → หน้า LINE `intent=link`) → `line-link-status` เชื่อมแล้ว และมี `line-link-scope-note` → logout → login LINE ได้บัญชีเดิม →
  `line-unlink-button` + ยืนยัน → ยกเลิกแล้ว; LINE อย่างเดียว → `line-unlink-blocked`, ไม่มีปุ่มยกเลิกและส่วนเปลี่ยนรหัสผ่าน
- AC-340 (LINE-8a, กฎ 13c, 16, 20b) e2e: portal LINE ใหม่มีอีเมล → `affiliate-line-complete-form` (ชื่อ prefill, ไม่มีขั้นอีเมล) กรอก `code` → portal สถานะ pending; ไม่มีอีเมล → ยืนยันรหัสก่อน; คำสงวน → error เดิม
  (spec 05 กฎ 45); ผูกแล้ว → portal ทันที; อีเมลตรง affiliate emailpass → หน้า login ของ portal + `affiliate-line-login-error` ข้อความ `email_exists`; ไม่มี `_medusa_jwt`
- AC-341 (LINE-8b, กฎ 18) e2e: affiliate emailpass เชื่อม/ยกเลิกที่ Profile (มี `affiliate-line-link-scope-note`); LINE อย่างเดียว → `affiliate-line-unlink-blocked`
- AC-342 (LINE-6a, กฎ 12a–12d) e2e (stub LIFF แบบใน LINE app — `isInClient = true`, จำลอง secondary redirect): เปิด `/th/line?liff.state=%2Fproducts%2F<handle>` → `line-loading` → `/th/line/products/<handle>`
  → `/th/products/<handle>` login แล้วโดยไม่คลิก; `liff.login` และ `liff.logout` ไม่ถูกเรียก; path `//evil.example` → `/th/account`
- AC-343 (LINE-6c, กฎ 12) e2e: `/th`, `/th/products/<handle>`, `/th/account` (มี `line-login-button`) ไม่มี request ไป `static.line-scdn.net`; หน้า `/th/line` มี
- AC-344 (LINE-8a, กฎ 12) e2e: LIFF portal `/th/affiliate/line?liff.state=%2Fproducts` + affiliate ผูกแล้ว → `/th/affiliate/products` login แล้ว; LINE ใหม่ → `affiliate-line-complete-form`; ไม่มี `_medusa_jwt`
- AC-345 (LINE-11) unit: ทุกชื่อในหัวข้อ "Env" อยู่ใน `docs/ops/production.md`; ชื่อ backend ใน `apps/backend/.env.example`, storefront ใน `apps/storefront/.env.example`; `production.md` มีค่า LINE console ตามหัวข้อ
  "Env" (endpoint, scope, Add friend option, Linked OA), smoke test LINE จริง (browser ภายนอก + LINE app iOS/Android, ร้าน + portal), คำเตือนห้ามตั้ง `LINE_API_BASE_URL` บน staging/prod, แถว go-live
- AC-346 (LINE-3b, กฎ 7c, 7e) integration: identity A และ B (LINE ไม่มีอีเมล) — A ขอรหัส `typed@example.com`:
  (1) B ส่งรหัสของ A ที่ `/store/customers/line-email/confirm` → 400 `LINE_EMAIL_VERIFICATION_INVALID`, แถวของ A `verified_at` ว่าง, `user_metadata` ของ A และ B ไม่เปลี่ยน;
  (2) จากนั้น A ส่งรหัสเดิม → 200 `user_metadata.email = "typed@example.com"`, `email_source = "verified"`; (3) รหัสเดิมซ้ำ → 400;
  (4) รหัสใหม่ของ A ที่ส่งไป `POST /auth/verification/confirm` ของ Medusa → 400 และแถวยังไม่ verified; (5) แถว `line_email` ที่ถูกตั้ง `verified_at` ด้วย `confirmAuthVerification` ตรง (fixture)
  แล้ว A ส่งรหัสนั้น → 400 อีเมลไม่ถูกตั้ง; (6) confirm ล้ม (mock `confirmAuthVerification` throw) → `user_metadata` คืนค่าเดิม แถวไม่ verified แล้วรหัสเดิมยืนยันได้;
  (7) หลังยืนยัน `POST /store/customers` อีเมลนี้ → 200, อีเมลอื่น → 401; (8) แถวที่ `requested_at` เก่ากว่า `LINE_EMAIL_VERIFICATION_TTL_SECONDS` → 400 `LINE_EMAIL_VERIFICATION_INVALID`;
  (9) `POST /auth/customer/line` ของ identity A ยิงพร้อมกับ confirm ของ A (หลายรอบ) → หลังจบทุกครั้ง `user_metadata.email` = อีเมลที่ยืนยัน (ไม่ถูกทับ)
- AC-347 (LINE-3a, กฎ 6, 7e ส่วน request) integration: `POST /auth/verification/request` ของ Medusa ที่ `entity_type: "line_email"` → 400 ไม่มี notification; verification `entity_type` อื่น → ไม่มี notification จาก subscriber;
  log ของ subscriber/route ไม่มีอีเมลหรือรหัส
- AC-348 (LINE-1, กฎ 4) unit: identity ที่ `user_metadata.email` ยืนยันแล้ว login ใหม่โดย LINE ไม่ส่งอีเมล → `email`/`email_source` คงเดิม; LINE ส่งอีเมล → แทนค่า + `email_source: "line"`
- AC-349 (LINE-6c, กฎ 13a) e2e: มี session customer A แล้วเปิดหน้า LINE ด้วย LINE ของ B (ผูก B) → session เป็น B ไม่มี cookie cart ของ A; LINE ของ A → คง session A; LINE ใหม่ → ไม่มี session A และไม่มี cookie cart ของ A
- AC-350 (LINE-3a, กฎ 7a–7b) integration: `/store/customers/line-email/request` `{ email: " Typed@Example.COM " }` → 200 แถว `entity_id = "typed@example.com"` และ notification 1 รายการถึงอีเมลนั้นมีรหัส 43 ตัว;
  `{ email: "not-an-email" }` → 400 `LINE_EMAIL_INVALID`; ขอซ้ำภายใน 120 วิ → 400 `LINE_EMAIL_VERIFICATION_LIMIT` notification ไม่เพิ่ม; อีเมลที่ 4 ต่างกัน → 400 code เดียวกัน; identity emailpass หรือ identity LINE
  ที่ผูก customer แล้ว → 400 `LINE_EMAIL_NOT_ALLOWED`
- AC-351 (LINE-8a, กฎ 20c) e2e: customer emailpass `a@x.com` ที่ไม่มี affiliate → portal ด้วย LINE อีเมล `a@x.com` → สมัคร affiliate สำเร็จ; customer `a@x.com` ยังล็อกอินร้านด้วยรหัสผ่านได้ และ identity LINE ไม่มี `customer_id`
- AC-352 (LINE-6b, กฎ 13a) e2e: มี session customer A แล้วเปิดหน้า LINE ด้วย LINE ใหม่ → ไปทางสมัคร (`/th/account` บัญชีใหม่ หรือ `line-complete-form`) ไม่ใช่บัญชี A

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: link/unlink/ขอ/ยืนยันอีเมลใช้ lock `auth-link:*` (ลำดับตายตัว); สร้าง customer ซ้ำกันด้วยการตรวจของ Medusa + unique `email`/`has_account` + `setAuthAppMetadataStep` ที่ throw เมื่อมี key
- idempotency: แลก id_token ซ้ำได้ (อัปเดตแค่ `user_metadata`); รหัสยืนยันใช้ครั้งเดียว และตั้งอีเมลได้ทาง `confirm` ของเราเท่านั้น
- scale: ไม่มี state ฝั่ง server; เรียก LINE verify 1 ครั้งต่อ login, timeout 10 วิ
- abuse: ใครมีบัญชี LINE ก็สั่งให้ร้านส่งอีเมลไปที่อยู่ใดก็ได้ — จำกัดด้วยกฎ 7b (≤ 3 ที่อยู่ต่อ identity, ห่าง ≥ 120 วิต่อที่อยู่) และปิด route ของ Medusa (กฎ 7e); สร้างบัญชี LINE ใหม่เพื่อเลี่ยงเพดาน
  ยังทำได้ — ความเสี่ยงที่เหลือ (ADR-048) จนกว่าจะมี rate limit ทั่วไป (OPS-3b)
- ความเสี่ยงที่ยอมรับ (ADR-048): id_token ของ LIFF ไม่มี nonce ของเรา ใช้ซ้ำได้จนถึง `exp` และ `aud` (= channel id) ใช้ร่วมกันทุก LIFF app ใน channel — ผู้ที่ได้ id_token ไปจะล็อกอินแทนได้ช่วงนั้น
- security: id_token อยู่ใน POST body; ไม่เก็บ token ของ LINE ใน browser หลังแลก/ล้ม (กฎ 12d, 12g); `return_to`/path ผ่าน helper เดิม; รหัสยืนยันไม่มีลิงก์

## Test plan: unit / integration / e2e, mapped to AC numbers
- unit backend: AC-321–323, 326, 345, 348
- integration http (`integration-tests/http/line-*.spec.ts`, verify จำลอง `tools/line-mock/server.mjs` — `POST /oauth2/v2.1/verify` อย่างเดียว ตรวจ `client_id`, token หมดอายุตาม fixture): AC-324, 325, 327–333, 346, 347, 350
- e2e (`apps/storefront/e2e/line-*.spec.ts`; CI รัน `tools/line-mock`, backend ชี้ `LINE_API_BASE_URL`; LIFF SDK แทนด้วย `e2e/support/liff-stub.ts` ผ่าน `page.route` — โหมด browser ภายนอก
  (`login` บันทึกการเรียกแล้ว navigate กลับ `redirectUri`, `logout` บันทึกการเรียก) และโหมด LINE app (`isInClient`, จำลอง `liff.state`); id_token ของ stub เป็นค่าที่ mock verify รู้จัก;
  รหัสยืนยันอ่านจาก notification ผ่าน admin API): AC-334–344, 349, 351, 352
- manual: smoke test LINE จริงใน `production.md` (LINE-11)

## Tasks (each = one PR, ≤ ~400 LOC รวม test, ordered, with dependencies)
| Task | งาน | ไฟล์หลัก | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| LINE-1 | ☐ provider `line` (id_token → verify, merge อีเมล, log) | `src/modules/line-auth/{index,service}.ts` + unit | ~300 | AC-321–323, 348 | spec | — |
| LINE-2 | ☐ ลงทะเบียน + `authMethodsPerActor` + TTL ของ verification + boot guard + verify จำลอง + guard 7d (`POST /store/customers`) + `.env.example` backend + integration | `medusa-config.ts`, `src/lib/prod-guards.ts`, `src/api/store/customers/line-signup-guard.ts`, `middlewares.ts`, `tools/line-mock/server.mjs`, integration | ~400 | AC-324–326, 328 | LINE-1 | — |
| LINE-3a | ☐ ขอรหัส: route request (customer), เพดาน, subscriber, ปิด `POST /auth/verification/request` ของ Medusa สำหรับ `line_email` (กฎ 7e ครึ่งแรก) | `src/api/store/customers/line-email/request/*`, `src/workflows/request-line-email-verification.ts`, `src/subscribers/line-email-verification.ts`, `middlewares.ts`, integration | ~350 | AC-347, 350 | LINE-2 | — ∥ 5a/6a |
| LINE-3b | ☐ ยืนยันรหัส: route confirm (customer) + workflow `confirm-line-email` + ปิด `POST /auth/verification/confirm` ของ Medusa สำหรับรหัสของแถว `line_email` (กฎ 7e ครึ่งหลัง, AC-346 (4)) | `src/api/store/customers/line-email/confirm/*`, `src/workflows/confirm-line-email.ts`, `middlewares.ts`, integration | ~400 | AC-327, 329, 346 | LINE-3a | — |
| LINE-4 | ☐ affiliate: แหล่งอีเมล + ตรวจซ้ำ + `/affiliate/line-email/{request,confirm}` (ใช้ workflow ของ 3a/3b) + regex ข้อยกเว้น | `workflows/steps/get-auth-identity-email.ts`, `api/affiliate/*`, integration | ~300 | AC-330–331 | LINE-3b | — |
| LINE-5a | ☐ เชื่อม + สถานะ (customer + affiliate) | `api/store/customers/me/line/*`, `api/affiliate/me/line/*`, `workflows/link-auth-identity.ts`, integration | ~350 | AC-332 | LINE-2 | — ∥ |
| LINE-5b | ☐ ยกเลิกเชื่อม (customer + affiliate) | `workflows/unlink-line-identity.ts`, route DELETE, integration | ~250 | AC-333 | LINE-5a | — |
| LINE-6a | ☐ หน้า LINE ร้าน + ปุ่ม + login บัญชีที่ผูกแล้ว + ทางล้ม/ลองใหม่ + LIFF stub + CI + env storefront | `app/[countryCode]/(main)/line/[[...path]]`, `modules/line/*`, `lib/data/line-auth.ts`, `e2e/support/liff-stub.ts`, `ci.yml`, e2e | ~400 | AC-334–335, 342 | LINE-2 | ✓ ∥ |
| LINE-6c | ☐ เครื่องใช้ร่วม (signout เมื่อไม่ตรง) + ตรวจว่า SDK โหลดเฉพาะหน้า LINE | `lib/data/line-auth.ts`, `lib/data/customer.ts`, e2e | ~200 | AC-343, 349 | LINE-6a | ✓ |
| LINE-6b | ☐ สมัครด้วย LINE: สร้างทันที / ยืนยันอีเมล / บัญชีซ้ำ / LINE ใหม่บนเครื่องที่มี session อื่น | `account/line/complete`, `lib/forms/line.ts`, `lib/util/medusa-api-error.ts`, e2e | ~400 | AC-336–338, 352 | LINE-3b, LINE-6c | ✓ |
| LINE-7 | ☐ โปรไฟล์ customer: เชื่อม/ยกเลิก + scope note | `modules/account/components/line-link`, e2e | ~250 | AC-339 | LINE-5b, LINE-6b | ✓ ∥ |
| LINE-8a | ☐ portal: หน้า LINE + `affiliate/line/complete` + กรณีผสม | `app/[countryCode]/affiliate/line/*`, `lib/data/affiliate-portal.ts`, e2e | ~400 | AC-340, 344, 351 | LINE-4, LINE-6b | ✓ ∥ |
| LINE-8b | ☐ portal: เชื่อม/ยกเลิกใน Profile | หน้า Profile, e2e | ~200 | AC-341 | LINE-5b, LINE-8a | ✓ |
| LINE-11 | ☐ `production.md` (ค่า LINE console, smoke test, คำเตือน base URL, go-live) + unit | `docs/ops/production.md`, `src/__tests__/line-env-docs.unit.spec.ts` | ~150 | AC-345 | LINE-2, LINE-6a | — ∥ |

- ลำดับ: LINE-1 → LINE-2 → {LINE-3a, LINE-5a, LINE-6a} ∥ → LINE-3b, LINE-5b, LINE-6c, LINE-11 → LINE-4, LINE-6b → {LINE-7, LINE-8a} → LINE-8b
- ไม่มี LINE-9/10/12 (LIFF อยู่ในหน้า LINE ของ 6a/8a; mock เหลือแค่ verify อยู่ใน LINE-2)
- ไฟล์ร่วม (merge ทีหลัง sync): `src/api/middlewares.ts` LINE-2/3a/3b/4/5a/5b · `lib/data/line-auth.ts` LINE-6a → 6c → 6b → 8a · `ci.yml` LINE-6a · `medusa-config.ts` LINE-2 · `production.md` LINE-11
- integration หนัก: LINE-2/3a/3b/4/5a/5b รันในเครื่องทีละไฟล์ตาม CLAUDE.md

## Open questions
none — ตัดสินครบแล้ว เหลือ owner accept ADR-048
- งานของ owner (ไม่ใช่คำถาม): ค่า LINE console ตามหัวข้อ "Env" (LIFF endpoint 2 แอป, scope, Add friend option, Linked OA, Email address permission, Published)
