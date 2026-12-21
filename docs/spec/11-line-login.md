# 11 LINE Login + auto login ใน LIFF — customer และ affiliate
Status: follow-up r63 (2026-12-22 — LINE-N12 ☑ #957, Q-R63-1 = ก (owner 2026-12-22), กฎ 27, AC-459 — หัวข้อ "Follow-up r63" ท้ายไฟล์) · รอบ 62 done (ปิดรอบ 62 2026-12-15 — LINE-N9 ☑ #836, LINE-N10 ☑ #838, LINE-N11 ☑ #837 (N10/N11 ใน train #840), เอกสาร #835 — หัวข้อ "Follow-up รอบ 62" ท้ายไฟล์) · รอบ 61 done (ปิดรอบ 61 2026-12-14 — LINE-N4 ☑ #827, LINE-N5..N8 ☑ #831/#826/#828/#830 ใน train #832, เอกสาร #824 — หัวข้อ "Follow-up รอบ 61" ท้ายไฟล์; ADR-049 accepted 2026-12-14) · รอบ 60 done 2026-12-13 — 18 task ☑ #805–#822, เอกสาร #804, #823; ADR-048 accepted 2026-12-12 · LINE-N3 (follow-up Q-R60-C1) ☑ #822 ·
smoke test กับ LINE จริง (`production.md` — LINE-11) ยังไม่ทำ · ยังไม่ release (owner 2026-12-13 Q-R60-C2)
Goal (owner's words): "เพิ่มการสมัคร/ล็อกอินด้วย LINE Login (เว็บ browser) และ auto login ใน LIFF (เปิดผ่าน LINE OA) สำหรับ customer และ affiliate
ตาม best practice ของ Medusa v2 — ไม่แตะแอดมิน (actor `user` ยังใช้ emailpass อย่างเดียว)"
Out of scope: LINE Messaging API / push / แจ้งเตือนผ่าน OA, webhook `follow`/`unfollow`, ปุ่มชวนเพิ่มเพื่อนซ้ำ (ทำแค่ Add friend option + บันทึกสถานะเพื่อน — กฎ 15), หน้า/ข้อมูล LINE ในแอดมิน,
ตั้งรหัสผ่านให้บัญชีที่สมัครด้วย LINE อย่างเดียว (Q-R60-7 = backlog), LINE MINI App, ล็อกอินด้วย LINE แบบไม่มี JavaScript, rate limit ทั่วไป (OPS-3b ⏸)

## คำตัดสิน owner (2026-12-12)
- **Q-R60-1 อีเมล**: ขอ scope `email`; LINE ไม่ส่งอีเมล → ผู้ใช้กรอกเองครั้งเดียวตอนสมัครครั้งแรก (ทุกบัญชีมีอีเมล) ใช้กฎอีเมลตัวเล็กเดิม (CORE-80, spec 01 กฎ 138)
- **Q-R60-2 บัญชีซ้ำ**: อีเมลตรงบัญชีเดิม → **ไม่ auto-link** แจ้งให้ล็อกอินวิธีเดิมแล้วกด "เชื่อม LINE" ที่หน้าบัญชี; ยกเลิกเชื่อมได้แต่ห้ามถอดวิธีล็อกอินสุดท้าย (กฎ 11)
- **Q-R60-3 affiliate**: ล็อกอินด้วย LINE ทั้งบน browser และใน LINE app; affiliate ไม่ใช่ customer (spec 05)
- **Q-R60-4**: owner มี LINE Login channel, LIFF app, LINE OA แล้ว — ค่าที่ต้องตั้งในหัวข้อ "Env"; e2e ใน CI จำลอง LINE; smoke test กับ LINE จริงแบบ manual ใน `docs/ops/production.md`
- **Q-R60-5 = (ก)** (owner 2026-12-12 หลังได้รับแจ้งว่า Medusa บังคับ unique `(entity_id, provider)` ของ `provider_identity` จึงทำ "คนละ auth identity" ตามถ้อยคำเดิมของ Q-R60-3 ตรงตัวไม่ได้):
  LINE user หนึ่งคน = auth identity เดียว ผูกได้ทั้ง `customer_id` และ `affiliate_id` (actor/token แยกกัน — ADR-048 D3)
- **Q-R60-6 = ทำในรอบ 60**: อีเมลที่กรอกเองต้องยืนยันก่อนสร้าง customer/affiliate (กฎ 7) — เหตุผลใน ADR-048 Consequences
- **ยืนยันอีเมลด้วยรหัสอย่างเดียว ไม่มีลิงก์ในอีเมล** (owner 2026-12-12): บนมือถือลิงก์มักเปิดใน browser อื่นที่ไม่มี session ของ LINE, ระบบสแกนลิงก์ของอีเมลอาจเปิดลิงก์เอง
  และรหัสใน URL อาจหลุดลง log
- **รหัสเป็น OTP ตัวเลข 6 หลัก** (owner 2026-12-12 — D9): verification provider ของเราเอง ผิด 5 ครั้งรหัสนั้นใช้ไม่ได้ อายุ 15 นาที (กฎ 7)
- **LIFF app ตัวเดียว** ใช้ร่วมร้าน + portal (owner 2026-12-12 — D4): endpoint `${STOREFRONT_URL}/th`, deep link `https://liff.line.me/<id>/line` (ลูกค้า) และ `https://liff.line.me/<id>/affiliate/line` (affiliate)
- **LIFF SDK จาก npm `@line/liff`** (owner 2026-12-12 — D5) import แบบ dynamic เฉพาะ client component ของหน้า LINE
- **Q-R60-7 = backlog** · **Q-R60-8 = ไม่ได้** (อีเมลชน → ล็อกอินบัญชีเดิมแล้วเชื่อม LINE เท่านั้น)
- **Q-R60-9 = ทำในรอบ 60 / D8 (owner 2026-12-12)**: Add friend option ของ LIFF app = **On (aggressive)** (ตั้งใน console ไม่มีโค้ด) — ชวนแต่**ไม่บังคับ**เป็นเพื่อน เพราะผู้ใช้บล็อก OA ทีหลังได้
  อยู่ดี และถ้าบังคับร้านจะเสียลูกค้าที่ไม่อยากเป็นเพื่อน; ทุกครั้งที่ล็อกอินด้วย LINE บันทึกสถานะเพื่อนจาก `liff.getFriendship()` ลง `user_metadata` (กฎ 15) ไว้ให้ระบบแจ้งเตือนทาง LINE ในอนาคต
  (อีเมลยังเป็นช่องทางหลักเสมอ); ไม่ทำ messaging · backlog: ปุ่มชวนเพิ่มเพื่อนซ้ำในหน้าบัญชี/หน้าสั่งซื้อสำเร็จ, webhook `follow`/`unfollow`, แจ้งเตือนทาง LINE (voucher, ผลซื้อกลุ่ม, แจ้งชำระเงิน)
- **Q-R60-10 = (ก)**: ปุ่มตาม LINE Login button guideline (asset ทางการ) + `Button` ของ shadcn (กฎ 17)
- **การออกแบบ (owner 2026-12-12 รอบสอง)**: ใช้ **LIFF SDK อย่างเดียว** ทั้งบน browser และใน LINE app — ไม่มี OAuth redirect ฝั่ง server (ADR-048 D1/D7)
- **ปิดรอบ 60 (owner 2026-12-13)**: Q-R60-C1 = ลดอายุ cookie pending ของการสมัครด้วย LINE เหลือ 10 นาที (review #819 — เครื่องใช้ร่วม) → LINE-N3 ·
  Q-R60-C2 = **ยังไม่ release** รอบนี้ (รอ smoke test กับ LINE จริงตาม `production.md` หรือรวม release รอบถัดไป)

## What Medusa already gives us
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ลงทะเบียนวิธีล็อกอินใหม่ | Auth Module Provider (`AbstractAuthModuleProvider`, `authIdentityProviderService.create/update/retrieve`) | **custom provider `line`** (`src/modules/line-auth`) รับ id_token อย่างเดียว — ไม่มี LINE provider ทางการ (ADR-048 D1) |
| OIDC ทั่วไป | `@medusajs/auth-oidc` 2.23.1 | **ไม่ใช้** — ADR-048 D1 |
| แลก id_token เป็น token ของ Medusa | `POST /auth/{actor}/{provider}` (provider คืน `authIdentity` → route ออก JWT), `POST /auth/token/refresh` | use as-is |
| จำกัด provider ต่อ actor | `http.authMethodsPerActor` — `defineConfig` ตั้ง `user: ["emailpass"]` ให้เองเมื่อไม่กำหนด (`utils/dist/common/define-config.js:514-517`) | use as-is — ตั้ง `customer`/`affiliate`; AC-324 เป็น regression |
| ค่าเริ่มต้น MFA | `applyDefaultAuthMfaOptions` เติม `mfa.encryption_key` ให้ config ที่เรากำหนด (`define-config.js:131-150, :423`) | use as-is — ใส่แค่ `emailpass` + `line` ใน `providers` |
| state ของ OAuth / Cache module | Auth module เรียก Cache module เฉพาะใน `setState`/`getState` และ MFA challenge (`auth/dist/services/auth-module.js:453, 528-544`) | **ไม่ใช้** — provider ไม่มี state จึงไม่ต้องเพิ่ม `cache-redis` |
| ผูก identity กับ actor | `app_metadata.<actor>_id`, `setAuthAppMetadataStep` | `createCustomerAccountWorkflow` ของ Medusa ยังใช้ (ถือ lock รอบ route ด้วย middleware — รอบ 61 LINE-N5 กฎ 22, ADR-049); `create-affiliate-account` เปลี่ยนเป็น `setAuthAppMetadataKeyStep` ใต้ lock `auth-link:<identity>` (รอบ 61 LINE-N4 กฎ 21, review #814); **custom step** `steps/auth-app-metadata-key.ts` สำหรับ link (`setAuthAppMetadataKeyStep`) และ unlink (`removeAuthAppMetadataKeyStep`) — `value: null` เหลือ key `null` → link/สมัครครั้งต่อไป throw "already exists" และ compensation ของ `setAuthAppMetadataStep` 2.23.1 ลบ key ไม่ได้เพราะ `updateAuthIdentities` merge JSON (LINE-N1) |
| สร้าง customer + ตรวจอีเมล | `POST /store/customers` → `createCustomerAccountWorkflow` → `validateCustomerAccountCreation` (core-flows `customer/steps/validate-customer-account-creation.js`): ไม่มีอีเมล → `invalid_data`; อีเมล ≠ `user_metadata.email` ของ provider identity (trim + lowercase) → `unauthorized`; ซ้ำ `has_account` → `duplicate_error` — **ข้ามการเทียบเมื่อ identity ไม่มีอีเมล** | use as-is + guard ช่องโหว่ "identity LINE ไม่มีอีเมล" (กฎ 7d) |
| ออก/ยืนยันรหัส | Auth verification: `requestVerificationWorkflow` (event `auth.verification_requested` พร้อม `code`), `confirmAuthVerification`, `listAuthVerifications`/`listAndCountAuthVerifications`; **รองรับ verification provider แบบ custom** — `options.verification.providers[{ resolve, id, options }]` โหลดด้วย `moduleProviderLoader` + `verificationRegistrationFn` (class ต้องมี static `identifier`, สร้างด้วย `(cradle, options)`; `validateVerificationProviderConfigs` บังคับ `resolve` ยกเว้น id `token`) — `auth/dist/loaders/providers.js:46-58, 76-84, 111-115`; ต้นแบบ interface `request`/`confirm` และการใช้ `authVerificationService` คือ `providers/verification/token.js` | **custom verification provider `line_otp`** (OTP 6 หลัก, ผูก identity, จำกัดผิด — กฎ 7c) เรียกผ่าน workflow ของ Medusa · provider `token` เดิม (รหัส 43 ตัว, หาแถวจาก `token_hash` อย่างเดียว) **ไม่ใช้** · **ไม่ใช้** `http.authVerificationsPerActor` (gate ด้วย `entity_id` ของ provider identity = LINE `sub` — `api/auth/utils/validate-verification.js`) |
| สร้าง affiliate | `POST /affiliate/register` + `createAffiliateAccountWorkflow` ของเรา (spec 05) | extend — แหล่งอีเมล + ตรวจซ้ำใน workflow ของเรา (กฎ 9) |
| แปลง error ไม่มี code | `apps/storefront/src/lib/util/medusa-api-error.ts` (ADR-028) | extend — เพิ่มรายการ `duplicate_error` (กฎ 14) |
| login ฝั่ง LINE / ตรวจ id_token | npm `@line/liff` (ทางการ; `init`, `isInClient`, `isLoggedIn`, `login`, `getIDToken`, `logout`) · `POST https://api.line.me/oauth2/v2.1/verify` | use as-is — dependency ใหม่ `@line/liff` pin `2.32.0` (ADR-048 D5) |
| อีเมลถูกรูปแบบ / lock / UI | `isEmail` ของ `@medusajs/framework/utils` + `normalizeEmail` เดิม · Locking module · shadcn + RHF/`zod/mini` (ADR-030/043) | use as-is |

## Env (Q-R60-4 — ชื่อเท่านั้น)
- backend (`apps/backend/.env.example`, `docs/ops/production.md`): `LINE_CHANNEL_ID` · ใช้ของเดิม `JWT_SECRET` (derive กุญแจย่อย HMAC ของ OTP — กฎ 7c; หมุน `JWT_SECRET` แล้ว OTP ที่ค้างใช้ไม่ได้ ≤ 15 นาที) · ทดสอบเท่านั้น: `LINE_API_BASE_URL`
  (กฎ 5 — staging/prod ที่ใช้ LINE จริงห้ามตั้ง แม้ `ALLOW_TEST_PROVIDERS=true`)
- storefront (`apps/storefront/.env.example`, build arg): `NEXT_PUBLIC_LINE_LOGIN_ENABLED`, `NEXT_PUBLIC_LINE_LIFF_ID` · ทดสอบเท่านั้น: `NEXT_PUBLIC_LIFF_STUB` (build ของ CI e2e; image production ห้ามตั้ง — กฎ 12h)
- LINE Developers console (owner): LIFF app **ตัวเดียว** endpoint `${STOREFRONT_URL}/th`, scope `openid` `profile` `email` (`profile` จำเป็นต่อ `liff.getFriendship()`), Add friend option = On (aggressive); Linked LINE Official Account ของ channel = OA ของร้าน;
  Email address permission; channel = Published · rich menu/ลิงก์ของ OA: ลูกค้า `https://liff.line.me/<LIFF ID>/line`, affiliate `https://liff.line.me/<LIFF ID>/affiliate/line`

## Data model (only new/changed)
none — ใช้ `auth_identity`/`provider_identity`/`auth_verification` ของ Auth module: `provider = "line"`, `entity_id` = LINE `sub`,
`user_metadata = { email?, email_source?: "line" | "verified", name, picture?, line_friend?: boolean, line_friend_checked_at?: ISO string }`; verification `entity_type = "line_email"`, `code_provider = "line_otp"`, `entity_id` = อีเมลที่ผ่าน `isEmail` + `normalizeEmail`,
`provider_metadata = { otp_hmac, attempts, request_count, window_started_at, superseded }` (ไม่มี OTP ดิบ)

## Workflows (name, steps, compensation)
- `link-auth-identity` (customer + affiliate): `resolveLineIdentityStep` (`authModule.authenticate("line", { body: { id_token } })` → identity — **ก่อน** ถือ lock ใดๆ, กฎ 4a) →
  `acquireLockStep("auth-link:<actor_type>:<actor_id>")` → `acquireLockStep("auth-link:<auth_identity_id>")` (สอง step เรียงลำดับตายตัว — แบบ array ได้ key แรกแล้วรอ key ที่สองหมดเวลา
  จะค้าง key แรกจน ttl, LINE-N1) → `validateLinkableStep` → `setAuthAppMetadataKeyStep` (custom; compensation ลบ key ด้วย `{ [key]: undefined }` — `setAuthAppMetadataStep` ของ Medusa 2.23.1
  ลบไม่ได้เพราะ `updateAuthIdentities` merge JSON, LINE-N1) → `releaseLockStep` × 2; provider ตอบ `LINE_AUTH_BUSY` (ถือ `auth-link:<auth_identity_id>` ไม่ได้ — รอ lock หมดเวลา log `lock_timeout` หรือ Locking ล่ม log `lock_unavailable`) → 400 `LINE_LINK_BUSY`
- `unlink-line-identity`: `acquireLockStep("auth-link:<actor_type>:<actor_id>")` → `validateLineUnlinkableStep` (คืน `auth_identity_id` ของ identity `line`) → `acquireLockStep("auth-link:<auth_identity_id>")`
  (step แยก ลำดับเดียวกับ link — กันการเชื่อม actor ชนิดอื่นบน identity เดียวกันพร้อมกันทับ `app_metadata`, review #810) → `removeAuthAppMetadataKeyStep` (custom; compensation คืนค่าเดิม) → `releaseLockStep` × 2
- `request-line-email-verification`: normalize อีเมลก่อน (ยาว ≤ 254 + `isEmail`) → `acquireLockStep` **สองครั้งเรียงกัน** `auth-link:<auth_identity_id>` แล้ว `line-email:<HMAC(อีเมลที่ normalize แล้ว)>`
  (กุญแจย่อย `HMAC(JWT_SECRET, "line-email-lock-v1")` — ข้อความ error ของ Locking มีชื่อ key จึงห้ามอีเมลดิบ (กฎ 6) และ hash เปล่าเดากลับจากรายชื่ออีเมลได้; แยก step เพราะ `acquireLockStep` แบบ array ของ 2.23.1
  ที่ได้ key แรกแล้วรอ key ที่สองจนหมดเวลาจะ FAILED โดยไม่ compensate → `auth-link:<identity>` ค้างจน ttl — แยกแล้ว compensation ของ step แรกปล่อยให้ (review #811); ไม่มี workflow ใดถือ `line-email:*` แล้วรอ `auth-link:*` จึงไม่เกิดวงรอ;
  ไม่เรียก provider `line` ภายใน lock — กฎ 4a; รอ lock หมดเวลา → 400 `LINE_LINK_BUSY`) → `validateLineEmailRequestStep` (กฎ 7a–7b — การนับและการสร้างแถวอยู่ใน lock เดียวกัน) → `requestVerificationWorkflow` ของ Medusa (as step;
  `code_provider: "line_otp"`, `entity_type: "line_email"`) → release
- `confirm-line-email` (กฎ 7c; ลำดับแก้ตาม review #813): lock `auth-link:<auth_identity_id>` → `findActiveLineEmailVerificationStep` (แถว `line_otp` ของผู้เรียกที่ยังไม่ verified และไม่ superseded — ไม่มี → throw
  `LINE_EMAIL_VERIFICATION_INVALID`; จากนั้นตรวจกฎ 7a → `LINE_EMAIL_NOT_ALLOWED`) → `confirmLineEmailVerificationStep` (`confirmAuthVerification({ auth_identity_id, code, code_provider: "line_otp" })` — provider ตัดสินผล;
  ผลที่ `verified_at` ว่าง → throw code ตาม `provider_metadata.failure` (`LINE_EMAIL_VERIFICATION_INVALID`/`_LOCKED`/`_EXPIRED`) **ทันทีโดยไม่เขียนอะไร** — แถว locked/expired ก็ไม่เขียน;
  compensation คืน `verified_at = null` ด้วย `updateAuthVerifications` (method ที่ `MedusaService` ของ Auth module 2.23.1 สร้างให้ แม้ `IAuthModuleService` ไม่ประกาศ) → แถวกลับเป็น active และรหัสเดิมยังใช้ได้) →
  `setLineIdentityEmailStep` (**step สุดท้าย** ทำเฉพาะเมื่อ verified: อ่าน `user_metadata` ล่าสุดแล้วตั้งเฉพาะ `email` = `entity_id` ของแถว + `email_source: "verified"`; ล้ม → compensation ของ step ก่อนหน้าคืน `verified_at`
  ผู้ใช้ส่งรหัสเดิมซ้ำได้) → release · เหตุที่ห้ามตั้งอีเมลก่อนตรวจรหัส: `POST /store/customers` (guard 7d + `validateCustomerAccountCreation`) อ่าน DB โดยไม่ถือ lock นี้ — อีเมลที่ตั้งชั่วคราวแล้วถอยคืน
  เปิดช่องให้สมัคร customer ด้วยอีเมลที่ยังไม่ยืนยันได้ (AC-357)
- verification provider `line_otp` (`src/modules/line-email-otp`, ลงทะเบียนที่ `options.verification.providers` ของ Auth module ด้วย `resolve` + `id: "line_otp"` +
  options `{ ttl_seconds: 900, max_attempts: 5, max_requests: 5, request_window_seconds: 86400, hmac_key }` — `hmac_key` = HMAC-SHA256(`JWT_SECRET`, `"line-otp-v1"`) (กุญแจย่อย ไม่ใช้ `JWT_SECRET` ตรง)):
  - `request(data)`: ต้องมี `auth_identity_id`; OTP = `crypto.randomInt(0, 1_000_000)` เติม 0 เป็น 6 หลัก; upsert แถวต่อ `(auth_identity_id, entity_id, entity_type)` ผ่าน `authVerificationService`
    (แบบ `token.js`) ด้วย `otp_hmac` = HMAC-SHA256(`hmac_key`, `"<auth_identity_id>:<entity_id>:<otp>"`), `attempts: 0`, **`superseded: false`**, `request_count` (เริ่มนับใหม่เป็น 1 เมื่อ
    `window_started_at` เก่ากว่า `request_window_seconds` แล้วตั้ง `window_started_at` = ตอนนี้; ไม่งั้น + 1), `requested_at` = ตอนนี้, `verified_at: null`;
    แถว `line_otp` อื่นของ identity เดียวกันที่ยังไม่ verified → `superseded: true`; คืน `{ ...row, code: otp, expires_at }`
  - `confirm(data)`: ไม่มี `auth_identity_id` → throw `NOT_ALLOWED`; หาแถว active ของ identity นั้น (ไม่มี → throw); `attempts ≥ max_attempts` → คืนแถว (ไม่ verified) ระบุ locked;
    `requested_at + ttl_seconds` ผ่านแล้ว → คืนแถว ระบุ expired; เทียบ HMAC ด้วย `crypto.timingSafeEqual` ไม่ตรง → `attempts + 1` แล้ว**คืนแถวโดยไม่ throw**; ตรง → ตั้ง `verified_at`
    (ใน 2.23.1 `confirmAuthVerification` ใช้ `@InjectManager()` และ `update` เปิด transaction เอง — `auth-module.js:695-701`, `medusa-internal-service.js:410+` — throw จึงไม่ rollback ตัวนับ;
    เลือกคืนแถวเพื่อไม่พึ่งพฤติกรรม transaction ของ Medusa และเผื่อถูกเรียกใต้ transaction ของผู้เรียกในอนาคต)
- subscriber `auth.verification_requested` (`src/subscribers/line-email-verification.ts`): เฉพาะ `code_provider = "line_otp"` และมี `code` → อีเมลไทยแสดงเลข 6 หลักตัวใหญ่ความกว้างคงที่
  (ไม่มีลิงก์, ไม่ใส่รหัสในหัวเรื่อง) ผ่าน Notification module channel `email` ไปที่ `entity_id`; อื่นๆ ไม่ทำอะไร; OTP ใน `notification.data` เป็น ciphertext แบบ EV-4 (กฎ 7c)
- สร้าง customer: `createCustomerAccountWorkflow` ของ Medusa ตามเดิม · affiliate: `createAffiliateAccountWorkflow` เดิม (เปลี่ยน `getAuthIdentityEmailStep` + ตรวจซ้ำ)

## API routes (store / admin), auth, request/response shape
- Medusa: `POST /auth/{customer|affiliate}/line` body `{ id_token }` → `{ token }`; `POST /auth/token/refresh`; `POST /store/customers`
- ของเรา:
  - `POST /store/customers/line-email/request` body `{ email }` → `{ requested: true }` · `POST /store/customers/line-email/confirm` body `{ code }` → `{ email }`
    (token customer `allowUnregistered: true`; affiliate คู่กันที่ `/affiliate/line-email/{request,confirm}` — ข้อยกเว้นของ spec 05 กฎ 18)
  - `GET /store/customers/me/line`, `GET /affiliate/me/line` → `{ linked, password_login }` · `POST` body `{ id_token }` → `{ linked: true }` · `DELETE` → `{ linked: false }`
  - middleware: `POST /store/customers` (กฎ 7d), `POST /auth/verification/request` และ `POST /auth/verification/confirm` ของ Medusa (กฎ 7e)
- error ของเรา (ADR-028: 400 `invalid_data` + `code`): `LINE_EMAIL_NOT_VERIFIED`, `LINE_EMAIL_INVALID`, `LINE_EMAIL_VERIFICATION_INVALID`, `LINE_EMAIL_VERIFICATION_LOCKED`, `LINE_EMAIL_VERIFICATION_EXPIRED`,
  `LINE_EMAIL_VERIFICATION_LIMIT`, `LINE_EMAIL_NOT_ALLOWED`, `LINE_EMAIL_ACCOUNT_EXISTS` (affiliate), `LINE_ALREADY_LINKED`, `LINE_ID_TOKEN_INVALID`, `LINE_UNLINK_LAST_METHOD`, `LINE_LINK_BUSY` (รอ lock `auth-link:*` หมดเวลา — ลองใหม่ได้) ·
  ของ Medusa (ไม่มี code): `duplicate_error`/`unauthorized` ของ `validateCustomerAccountCreation` · `POST /auth/<actor>/line` ที่ provider ถือ lock `auth-link:<identity>` ไม่ได้ (กฎ 4a, LINE-N1)
  → 401 `unauthorized` ข้อความของค่าคงที่ `LINE_AUTH_BUSY` (`"LINE authentication is busy, please try again"` — `modules/line-auth/errors.ts`; route ของ Medusa ใส่ code ไม่ได้) — storefront จับด้วย `UNCODED_MEDUSA_ERRORS.LINE_AUTH_BUSY` แสดงให้ลองใหม่ (ไม่ใช่ `failed`)
- admin: none

## Admin UI (widgets/pages) and Storefront pages
- Admin: none
- Storefront: หน้า LINE ร้าน `/[cc]/line/[[...path]]` และ portal `/[cc]/affiliate/line/[[...path]]` (`line-loading`, `line-login-error`, `line-retry-button`, `line-js-required`);
  component รับ `liff.state` บนหน้า `/[cc]` (กฎ 12a); ปุ่ม `line-login-button` / `affiliate-line-login-button` (ลิงก์ไปหน้า LINE); `/[cc]/account/line/complete` (`line-complete-form`),
  `/[cc]/affiliate/line/complete` (`affiliate-line-complete-form`); ส่วน LINE ในโปรไฟล์ (`line-link-section`, `affiliate-line-link-section`, `line-link-scope-note`)

## Business rules (numbered, testable)
1. provider `line` ลงทะเบียนใน Auth module คู่กับ `emailpass` เฉพาะเมื่อตั้ง `LINE_CHANNEL_ID`; `http.authMethodsPerActor` = `{ customer: ["emailpass","line"], affiliate: ["emailpass","line"] }`
   (`user` ปล่อยค่าเริ่มต้น `["emailpass"]` ของ `defineConfig`); ไม่ตั้ง LINE → ไม่มี `line`
2. provider รับเฉพาะ `authenticate` ที่ body มี `id_token` (string 1–4096 ตัว) และ `friend_flag` (boolean, ไม่บังคับ — ค่าอื่นถูกเพิกเฉย) — ไม่มี redirect/state/callback: ไม่มี `id_token` → `success: false`; `validateCallback` → `success: false`;
   `register` และ `update` → throw · ผลข้างเคียงที่ยอมรับ (review #805): Medusa 2.23.1 ตัดสิน `flow` จากการที่ provider มี method `validateCallback` (`auth/dist/services/auth-provider.js` `deriveFlow`)
   จึง `GET /auth/<actor>/providers` รายงาน `line` เป็น `flow: "redirect"` ทั้งที่ไม่มี redirect — storefront ไม่ใช้ route นี้ (ปุ่ม LINE ลิงก์ไปหน้ากฎ 12 ตรง) ห้ามใช้ `flow` ตัดสินวิธีล็อกอิน LINE
3. ตรวจ id_token ด้วย `POST ${LINE_API_BASE_URL}/oauth2/v2.1/verify` (`id_token`, `client_id` = `LINE_CHANNEL_ID`) เท่านั้น — ใช้ `sub`, `email`, `name`, `picture` จาก response;
   non-2xx/timeout 10 วิ → `success: false` ข้อความ `"Authentication failed"`; ไม่ decode id_token เอง
4. identity: LINE user หนึ่งคน = auth identity เดียว (Q-R60-5) `entity_id` = `sub`; ทุก login อัปเดต `name`, `picture`; LINE ส่งอีเมลที่ผ่าน `isEmail` → ตั้ง `email` (`normalizeEmail`) +
   `email_source: "line"`; ไม่ส่ง → คงค่าเดิม (อีเมลที่ยืนยันแล้วไม่หาย); ไม่เก็บ token ใดของ LINE
   - 4a กัน lost update กับ `setLineIdentityEmailStep` (ทั้งคู่เขียน `user_metadata` ทั้งก้อน — การ merge key อย่างเดียวไม่พอเพราะยังเป็น read-modify-write): identity ที่มีอยู่แล้ว provider
     ถือ lock `auth-link:<auth_identity_id>` (key เดียวกับ workflow) ผ่าน Locking module ที่ Auth module inject (`auth-module.js:39` `locking`) → อ่าน `user_metadata` ใหม่ใน lock →
     merge เฉพาะ key ที่ provider เป็นเจ้าของ (`name`, `picture`, `email`/`email_source` เฉพาะเมื่อ LINE ส่งอีเมล, `line_friend`/`line_friend_checked_at` เฉพาะเมื่อมี `friend_flag` — กฎ 15) → เขียน → ปล่อย lock; เลือก lock เพราะเป็นทางเดียวที่ปิด race ได้จริง
     โดยไม่เพิ่ม infra (builder ยืนยันว่า container ของ provider resolve `locking` ได้ — ถ้าไม่ได้ให้หยุดและรายงาน planner); identity ใหม่ (สร้างครั้งแรก) ไม่ต้อง lock — แต่ถ้า create ชน unique `(entity_id, provider)` เพราะคำขออื่นสร้างไปก่อน (id_token เดียวกันพร้อมกัน)
     → อ่าน identity นั้นแล้วอัปเดตใต้ lock แบบ identity เดิม (LINE-N2; ถือ lock ไม่ได้ → `LINE_AUTH_BUSY` ซึ่งเกิดหลัง verify ผ่านเท่านั้น);
     **ห้ามเรียก `authModule.authenticate("line", …)` ขณะถือ lock `auth-link:<auth_identity_id>`** (lock ไม่ reentrant → deadlock จน timeout) — workflow ที่ต้องแลก id_token ทำก่อน acquire lock
5. `LINE_API_BASE_URL` (ค่าเริ่มต้น `https://api.line.me`) override ได้เฉพาะนอก production หรือ `ALLOW_TEST_PROVIDERS=true` (ADR-010); production ที่ override โดยไม่มี flag → บูตไม่ขึ้น
6. log ของ flow นี้มีเฉพาะประเภทเหตุ (`id_token_missing`, `verify_rejected`, `verify_timeout`, `otp_mismatch`, `otp_locked`, …) — ห้ามมี id_token, OTP, อีเมล, ชื่อ (ต่อกฎ PII spec 07)
7. ยืนยันอีเมลที่กรอกเอง (Q-R60-6) ด้วย OTP 6 หลักของ provider `line_otp`:
   - 7a `…/line-email/request` ใช้ได้เฉพาะ identity ที่มี provider `line`, ยังไม่มี `<actor>_id` ของ route นั้น และยังไม่มี `user_metadata.email` ไม่งั้น 400 `LINE_EMAIL_NOT_ALLOWED`;
     อีเมลต้องผ่าน `isEmail` หลัง `normalizeEmail` ไม่งั้น 400 `LINE_EMAIL_INVALID` (ค่าที่ normalize แล้วคือ `entity_id`)
   - 7b เพดาน (ใน `validateLineEmailRequestStep`, นับด้วย `listAndCountAuthVerifications`) — เกินข้อใด → 400 `LINE_EMAIL_VERIFICATION_LIMIT` ไม่ส่งอีเมล:
     (1) ต่อ identity: อีเมลต่างกันได้ไม่เกิน 3 ภายใน 24 ชม. (นับแถวที่ `requested_at` ภายใน 24 ชม. — ทุกเพดานหายเองเมื่อครบ 24 ชม.); ขอซ้ำอีเมลเดิมได้เมื่อ `requested_at` เก่ากว่า 120 วิ; ไม่เกิน `max_requests` = 5 ครั้งต่ออีเมลใน 24 ชม. (`request_count` ของ provider นับใหม่ทุก 24 ชม. — ไม่ล็อกถาวร)
     (2) **ต่ออีเมลข้ามทุก identity** (นับใน lock `line-email:<HMAC(อีเมล)>` ของ workflow — คำขอพร้อมกันของหลาย identity ถูก serialize จึงนับไม่ตก): identity อื่นที่ขอ OTP ให้อีเมลเดียวกันภายใน 24 ชม. (`{ entity_id, entity_type: "line_email", requested_at: { $gte: now − 24h } }` ไม่นับแถวของผู้เรียก) ต้องไม่เกิน 2
     (รวมผู้เรียก ≤ 3 identity) — กันคนมีบัญชี LINE N บัญชีเดา OTP ของอีเมลเหยื่อได้ 25N ครั้ง (builder ยืนยันว่า filter `entity_id` + operator `$gte` บน `requested_at` ใช้ได้กับ
     `listAndCountAuthVerifications` ของ 2.23.1 ด้วย integration — ถ้าไม่ได้ให้หยุดและรายงาน planner)
     ผลรวม: ต่ออีเมลใน 24 ชม. เดาได้ ≤ 3 identity × 5 คำขอ × 5 ครั้งผิด = 75 ครั้ง (โอกาสเดาถูก ≈ 7.5×10⁻⁵ ต่อวัน)
   - 7c `…/line-email/confirm` `{ code }` (ต้องผ่านเงื่อนไข identity ของ 7a): workflow `confirm-line-email` — provider ผูกกับ `auth_identity_id` ของผู้เรียกเอง (OTP ของ identity อื่นไม่มีผล
     และไม่นับผิดให้แถวของเจ้าของ); ผิด → 400 `LINE_EMAIL_VERIFICATION_INVALID` (`attempts + 1`); ผิดครบ 5 → 400 `LINE_EMAIL_VERIFICATION_LOCKED` และรหัสนั้นใช้ไม่ได้แม้ถูก ต้องขอใหม่;
     เกิน 15 นาที (`ttl_seconds` 900) → 400 `LINE_EMAIL_VERIFICATION_EXPIRED`; ใช้แล้ว → `LINE_EMAIL_VERIFICATION_INVALID`; อีเมลตั้งได้ทางนี้ทางเดียว และตั้ง**หลัง** provider ยืนยันรหัสแล้วเท่านั้น (ไม่ verified → ไม่เขียน `user_metadata` เลย);
     เก็บแค่ HMAC-SHA256 ด้วยกุญแจย่อย `HMAC(JWT_SECRET, "line-otp-v1")` (6 หลักมีแค่ 10⁶ ค่า — hash ธรรมดาถูกไล่หาได้ทันทีจากข้อมูล DB ที่หลุด; HMAC ต้องมี secret ด้วย; ใช้กุญแจย่อย
     เพื่อไม่ใช้กุญแจเดียวกับที่เซ็น JWT ตรงๆ และเปลี่ยนรุ่นได้ด้วย label; หมุน `JWT_SECRET` → OTP ที่ค้างใช้ไม่ได้ ผู้ใช้ขอใหม่ — กระทบ ≤ 15 นาที);
     OTP ที่ส่งอีเมลเก็บใน `notification.data.code` เป็น **ciphertext แบบ EV-4** (spec 02 กฎ 16 — `encryptSecret`/`decryptSecret`) ด้วยกุญแจย่อย `HMAC(JWT_SECRET, "line-otp-enc-v1")` (ไม่มี env ใหม่);
     Resend provider ถอดตอน render เท่านั้น — แถว `notification` และ log ของ `notification-local` ไม่มีเลขดิบ (owner 2026-12-13, review #811)
   - 7d `POST /store/customers` ที่ identity (อ่านจาก DB ด้วย `auth_identity_id` — ไม่เชื่อ `user_metadata` ใน JWT ซึ่งเป็นค่า ณ ตอนออก token) มี provider `line`, ไม่มี `emailpass` และไม่มี
     `user_metadata.email` → 400 `LINE_EMAIL_NOT_VERIFIED` (ช่องที่ Medusa ข้ามการเทียบ); นอกนั้น Medusa ตรวจตามเดิม (ไม่ตรง → `unauthorized`, ซ้ำ → `duplicate_error`)
   - 7e route ของ Medusa: `POST /auth/verification/request` ที่ `entity_type = "line_email"` หรือ `code_provider = "line_otp"` → 400 `LINE_EMAIL_NOT_ALLOWED`;
     `POST /auth/verification/confirm` ที่ `code_provider === "line_otp"` (เทียบตรงตัว) → 400 ไม่เรียก provider; confirm ที่ไม่มี `code_provider` ไม่บล็อก (ตกไป `token` ซึ่งหาแถว `line_otp` ไม่เจอ)
   - 7f storefront ส่ง `email` = อีเมลของ identity และ `first_name` = ชื่อ LINE ตัด 100 ตัว ไม่ส่ง `last_name`
8. บัญชีซ้ำ (Q-R60-2/8): customer → `duplicate_error` ของ Medusa (ไม่สร้าง ไม่ auto-link); affiliate → 400 `LINE_EMAIL_ACCOUNT_EXISTS` จาก workflow ของเรา
9. `POST /affiliate/register` (spec 05 กฎ 13 คงเดิม — ไม่รับ `email` ใน body): อีเมลจาก `emailpass.entity_id` → ไม่มีจึงใช้ `user_metadata.email` ของ provider `line` (จาก LINE หรือยืนยันแล้ว — ไม่ว่าจะยืนยัน
   ตอนสมัคร customer หรือ affiliate) → ไม่มี → 400 `LINE_EMAIL_NOT_VERIFIED`; affiliate อีเมลเดียวกันมีแล้ว → 400 `LINE_EMAIL_ACCOUNT_EXISTS`
   (branch `feature/xendit-payout`: body ของ register เปลี่ยนตาม spec 13 กฎ 18 — กฎแหล่งอีเมลข้อนี้คงเดิม)
10. เชื่อม LINE (`POST …/me/line` `{ id_token }`): id_token ไม่ผ่านกฎ 3 → 400 `LINE_ID_TOKEN_INVALID`; identity ผูก actor ชนิดเดียวกันแล้ว หรือ actor มี identity `line` อยู่แล้ว → 400 `LINE_ALREADY_LINKED`;
    ยิงพร้อมกันสำเร็จครั้งเดียว
11. ยกเลิกเชื่อม: actor ต้องมี identity `emailpass` ผูก actor เดียวกัน ไม่งั้น 400 `LINE_UNLINK_LAST_METHOD`; สำเร็จ = **ลบ key** `<actor>_id` (actor ชนิดอื่นบน identity เดียวกันไม่ถูกแตะ)
12. LIFF app ตัวเดียว endpoint `/<cc>` = `/th`; หน้า LINE `/<cc>/line/[[...path]]` (ร้าน) และ `/<cc>/affiliate/line/[[...path]]` (portal) อยู่ใต้ endpoint ทั้งคู่ จึงเรียก `liff.init` และใช้
    `liff.login({ redirectUri })` ที่เป็น URL ของหน้าตัวเองได้; query `intent=login|link`, `return_to`, ค่าหลัง login เดิม:
    - 12a เปิดจาก `https://liff.line.me/<id>/line[/<path>]` หรือ `/affiliate/line[/<path>]` → LINE เปิด endpoint `/th?liff.state=<path ที่ encode>` ก่อน → component บนหน้า `/[cc]` เห็น `liff.state`
      จึง import `@line/liff` แบบ dynamic แสดง `line-loading` แล้วเรียก `liff.init` อย่างเดียว → SDK พาไป `/th/line/<path>` หรือ `/th/affiliate/line/<path>` → หน้านั้น init อีกครั้งแล้วทำ 12b;
      หน้า `/[cc]` ที่ไม่มี `liff.state` ไม่ import SDK
    - 12b `liff.init({ liffId: NEXT_PUBLIC_LINE_LIFF_ID })` → `!liff.isLoggedIn()` (เกิดเฉพาะ browser ภายนอก) → `liff.login({ redirectUri: <URL ปัจจุบันของหน้านี้> })` ครั้งเดียว; กลับมาแล้วยังไม่ login หรือ URL มี `error` → 12g
    - 12c `liff.getIDToken()` + `liff.getFriendship()` (กฎ 15) → server action ส่ง `{ id_token, friend_flag? }`: `intent=login` → `POST /auth/<actor>/line` (actor ตามหน้า); `intent=link` → route กฎ 10 ด้วย session เดิม แล้วกลับโปรไฟล์ (`line=linked` หรือ `line_error=<code>`)
    - 12d แลกสำเร็จ → `liff.logout()` เมื่อ `!liff.isInClient()` (ไม่ทิ้ง token ของ LINE ใน localStorage) ก่อน navigate
    - 12e ปลายทาง: `path` ไม่ว่าง → `/<cc>/<path>` (portal `/<cc>/affiliate/<path>`); ไม่งั้น `return_to`; ทั้งสองผ่าน `readReturnTo` (ไม่ผ่าน → `/<cc>/account` / `/<cc>/affiliate`)
    - 12f ปิด JavaScript → `line-js-required` (ล็อกอินด้วยอีเมลยังใช้ได้โดยไม่ต้องมี JS)
    - 12g ล้ม (ยกเลิก login, id_token `null`, verify ปฏิเสธ/timeout) → `line-login-error` + `line-retry-button`; บน browser ภายนอกเรียก `liff.logout()` ทันที; ไม่เรียก `liff.login` ซ้ำอัตโนมัติ (กันวน);
      `line-retry-button`: ใน LINE app = reload หน้า, บน browser ภายนอก = `liff.logout()` แล้ว `liff.login({ redirectUri })` ใหม่
    - 12h โหลด SDK: `@line/liff` (pin `2.32.0` ใน `apps/storefront/package.json`) import ผ่าน `import()` ที่ไฟล์เดียว `lib/line/liff-client.ts` ซึ่งเรียกได้เฉพาะจาก client component ของหน้า LINE และ
      component ของ 12a; build ที่ตั้ง `NEXT_PUBLIC_LIFF_STUB=true` (CI e2e เท่านั้น) import `lib/line/liff-stub.ts` แทน ซึ่งอ่านพฤติกรรมจาก `window.__LIFF_STUB__` ที่ Playwright ตั้งด้วย `addInitScript`;
      Dockerfile/compose ของ production และ workflow ที่ build image สำหรับ release/deploy ใน `.github/workflows/*` ไม่ตั้งค่านี้ (unit ตรวจ); ถ้า stub หลุดไป production ผลคือ
      LINE login ใช้ไม่ได้ (stub ไม่มี `window.__LIFF_STUB__` → ไม่ได้ id_token ที่ LINE ยอมรับ) — ไม่เปิดทางให้ล็อกอินแทนใคร เพราะ backend ยัง verify กับ LINE เสมอ
13. หลังได้ token (กฎ 12c `intent=login`):
    - 13a เครื่องใช้ร่วม: มี session actor ชนิดเดียวกันอยู่และ id ตรงกับของ LINE → คง session; ไม่ตรงหรือ LINE ยังไม่มี actor → ออกจากระบบแบบ `signout` (ล้าง token + cookie cart) ก่อน
    - 13b มี `actor_id` → ขั้นหลัง login เดิม (`setAuthToken`, revalidate, `transferCart`, `restoreActiveCart`, ลำดับตาม spec 01 กฎ 165d — ฟังก์ชันร่วมกับ `completeLogin`) / affiliate ตั้ง `_affiliate_jwt`
    - 13c ไม่มี actor → token เก็บใน cookie httpOnly `_line_pending` / `_line_affiliate_pending` (600 วิ — owner 2026-12-13 Q-R60-C1, LINE-N3: ลดช่องเสี่ยงหน้าสมัครค้างบนเครื่องใช้ร่วม; OTP อายุ 15 นาทีแต่ pending หมดก่อน → กรอก OTP เกิน 10 นาทีได้ `line_error=expired` แล้วล็อกอิน LINE ใหม่ เป็นพฤติกรรมที่ตั้งใจ; ห้ามใส่ `_medusa_jwt`/`_affiliate_jwt`); customer ที่ identity มีอีเมล → สร้างทันที;
      ไม่มีอีเมล → `line/complete`; affiliate → `line/complete` เสมอ (ข้ามขั้นอีเมลถ้า identity มีแล้ว); สร้างแล้ว → `POST /auth/token/refresh` → cookie session → ลบ pending → 13b
14. error ระหว่างสมัคร: `duplicate_error` (เพิ่ม `CUSTOMER_EMAIL_HAS_ACCOUNT` ใน `UNCODED_MEDUSA_ERRORS` ตาม status/type/ข้อความจริงจาก integration) หรือ `LINE_EMAIL_ACCOUNT_EXISTS` → หน้า login
    `line_error=email_exists` (customer: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน แล้วเชื่อม LINE ที่หน้าบัญชี"; portal: ข้อความเดียวกันที่อ้าง Profile ของ portal);
    `unauthorized` ของ `POST /store/customers` → `line_error=failed` (ไม่เข้า flow session หมดอายุของ CORE-102); ไม่มี/หมดอายุ pending → `line_error=expired`; ข้อความเป็นไทยในโค้ด ค่าที่ไม่รู้จักไม่แสดง
15. เพื่อน OA (D8): Add friend option = On (aggressive) ของ LIFF app (console — ไม่มีโค้ด); หน้า LINE เรียก `liff.getFriendship()` ทุกครั้งก่อนแลก id_token (ทั้ง `intent=login` และ `link`)
    ใน try/catch + timeout 3 วิ — สำเร็จ → ส่ง `friend_flag` = `friendFlag`; ล้ม/timeout/ไม่ใช่ boolean → ไม่ส่ง และ**ล็อกอินต่อตามปกติ**; provider (และ `resolveLineIdentityStep` ของ link)
    ตั้ง `user_metadata.line_friend` = `friend_flag` และ `line_friend_checked_at` = เวลาเซิร์ฟเวอร์ เฉพาะเมื่อได้ boolean (ไม่ส่ง → คงค่าเดิม); ค่านี้**มาจาก client** — ใช้เป็นข้อมูลประกอบเท่านั้น
    ห้ามใช้ให้สิทธิ์/ส่วนลด/ข้ามขั้นใดๆ และระบบส่งข้อความในอนาคตต้องยืนยันกับ LINE เอง (เช่น webhook `follow`/`unfollow`); ไม่ log ค่า; `getFriendship` ต้องใช้ scope `profile`
    (docs ของ LINE) — พฤติกรรมบน browser ภายนอกยืนยันใน smoke test ของ LINE-11
16. ฟอร์ม `line/complete`: ขั้นอีเมล (`line-complete-email-input`, `line-complete-send-code`) → ขั้นรหัส (`line-complete-code-input` แบบ `type="text"`, `inputMode="numeric"`, `maxLength={6}`,
    `autoComplete="one-time-code"`, `pattern="[0-9]{6}"`; schema ตัดช่องว่างแล้วต้องเป็นเลข 6 หลัก; `line-complete-submit`, `line-complete-resend`); RHF + `zod/mini` schema เดียว client/server (ADR-043);
    affiliate เพิ่ม `name` (prefill ชื่อ LINE)/`code` ตาม `lib/forms/affiliate.ts` (branch `feature/xendit-payout`: แทน `name` ด้วยช่อง * ของ spec 13 กฎ 2/18 — KYC-6a; **แก้ 2026-12-20: ตั้งแต่ KYC-6b1 "ชื่อ"/"นามสกุล" ว่างเริ่มต้น ไม่ prefill ชื่อ LINE**
    — ต้องเป็นชื่อตามบัตร spec 13 กฎ 2, หมายเหตุ planner ใต้คำตัดสินข้อ 21, AC-444); disabled + loading ระหว่างส่ง; error ราย field ตาม spec 09 (`LINE_EMAIL_VERIFICATION_LIMIT` ที่ช่องอีเมล;
    `_INVALID`/`_EXPIRED` ที่ช่องรหัส; `_LOCKED` ที่ช่องรหัสพร้อมบอกให้กด `line-complete-resend`)
17. ปุ่ม LINE: `Button` ของ shadcn (`asChild` + `<a>` ไปหน้ากฎ 12) สี/โลโก้ตาม LINE Login button guideline (asset ใน `apps/storefront/public/images/line/` — ต้องอยู่ใต้ `images/` ที่ middleware ข้าม ไม่งั้นถูก redirect เติม `/<cc>`; component เดียว `modules/line/components/line-button`
    ใช้ร่วมร้าน/portal/เชื่อมบัญชี — LINE-8b; review #809, qa #818); แสดงเมื่อ `NEXT_PUBLIC_LINE_LOGIN_ENABLED=true`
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
- AC-321 (LINE-1, กฎ 2) ☑ unit: `authenticate` ไม่มี `id_token` → `success: false` ไม่เรียก `fetch` ไม่มี `location`; `validateCallback` (override เพื่อปฏิเสธ callback — ทำให้ `flow` ของ
  `GET /auth/<actor>/providers` เป็น `"redirect"` ตามกฎ 2 ซึ่งไม่ทดสอบ/ไม่ใช้) → `success: false`; `register`, `update` → throw
- AC-322 (LINE-1, กฎ 3, 4) ☑ unit (mock `fetch`): `{ id_token }` → verify ด้วย `id_token` + `client_id` → identity ใหม่ `entity_id = sub`, `user_metadata.email` ตัวเล็ก + `email_source: "line"`;
  ซ้ำ → `update` identity เดิม; verify 400/timeout → `success: false`, `error = "Authentication failed"`; อีเมลจาก LINE ที่ไม่ผ่าน `isEmail` → ไม่ตั้ง
- AC-323 (LINE-1, กฎ 2, 6) ☑ unit: `id_token` ว่าง/4097 ตัว/ไม่ใช่ string → `success: false` ไม่เรียก LINE; ทุกเคส AC-321–323, 348 ข้อความเข้า logger ไม่มี id_token, อีเมล, ชื่อของ fixture
- AC-324 (LINE-2, กฎ 1 — regression ค่าเริ่มต้น Medusa) ☑ integration: `POST|GET /auth/user/line` → 400 `not_allowed`; token customer จาก LINE เรียก `POST /auth/line/user` → ≥ 400 จำนวน `user` ไม่เปลี่ยน;
  `POST /auth/user/emailpass` แอดมิน seed → 200; `POST /auth/customer/emailpass` → 200
- AC-325 (LINE-2, กฎ 2, 3) ☑ integration (verify จำลอง): `POST /auth/customer/line` `{ id_token }` ที่ mock ยอมรับ → 200 token `actor_id = ""`, `auth_provider = "line"`; mock ตอบ 400 (หมดอายุ/`aud` ไม่ตรง) → 401;
  `POST /auth/customer/line/callback` → 401
- AC-326 (LINE-2, กฎ 1, 5) ☑ unit: production + `LINE_API_BASE_URL` ไม่มี `ALLOW_TEST_PROVIDERS` → throw; ไม่ตั้ง `LINE_CHANNEL_ID` → providers = `emailpass` อย่างเดียว ไม่มี `line` ใน `authMethodsPerActor`;
  ตั้งแล้ว → มีทั้งสอง; ทุกกรณีไม่มี `cache-redis` เพิ่ม
- AC-327 (LINE-3c, กฎ 7f — Medusa ตรวจ) ☑ integration: identity LINE อีเมล `Line.A@Example.com` → `POST /store/customers` `{ email: "LINE.a@example.com" }` → 200 `line.a@example.com`; refresh → `actor_id` = customer,
  `GET /store/customers/me` 200; `{ email: "other@example.com" }` → 401 `unauthorized` ไม่มี customer
- AC-328 (LINE-2, กฎ 7d) ☑ integration: identity LINE ไม่มีอีเมล → `POST /store/customers` `{ email: "typed@example.com" }` → 400 `LINE_EMAIL_NOT_VERIFIED` ไม่มี customer; ตั้ง
  `user_metadata.email` ของ identity นั้นใน DB (fixture) แล้วใช้ token เดิมที่ออกก่อนหน้า → 200 (guard อ่านจาก DB); token emailpass ที่ยังไม่มี customer → 200 (เดิม)
- AC-329 (LINE-3c, กฎ 8) ☑ integration: customer emailpass `a@x.com` + identity LINE อีเมล `a@x.com` → `POST /store/customers` → `duplicate_error` ของ Medusa, customer `a@x.com` = 1 แถวเดิม, identity ไม่มี `customer_id`
- AC-330 (LINE-4, กฎ 8, 9) ☑ integration: LINE มีอีเมล → `/affiliate/register` `{name, code}` → 200 อีเมล LINE; `email` ใน body → 400 (AC-15/AC-55 เดิมผ่าน); ไม่มีอีเมลยังไม่ยืนยัน → 400 `LINE_EMAIL_NOT_VERIFIED`;
  หลังยืนยันผ่าน `/affiliate/line-email/{request,confirm}` → 200 อีเมลที่ยืนยัน; ซ้ำ affiliate เดิม → 400 `LINE_EMAIL_ACCOUNT_EXISTS`
- AC-331 (LINE-4, กฎ 20a, 20d) ☑ integration: identity LINE ไม่มีอีเมลจาก LINE ยืนยันอีเมลตอนสมัคร customer แล้วสมัคร affiliate → 200 ไม่มีการขอรหัสใหม่ (notification ไม่เพิ่ม), `app_metadata` มีทั้งสอง key,
  `provider_identity` `line` = 1 แถว; token customer → `GET /affiliate/me` 401; token affiliate → `GET /store/customers/me` 401; `POST /store/customers/line-email/request` ด้วย identity ที่มีอีเมลแล้ว → 400 `LINE_EMAIL_NOT_ALLOWED`
- AC-332 (LINE-5a, กฎ 10) ☑ integration: customer emailpass `POST /store/customers/me/line` `{ id_token }` → 200 แล้ว `POST /auth/customer/line` ได้ customer นี้, `GET` = `{linked:true, password_login:true}`;
  verify ปฏิเสธ → 400 `LINE_ID_TOKEN_INVALID`; LINE ผูก customer อื่น → 400 `LINE_ALREADY_LINKED`; สอง request พร้อมกัน (LINE สองคน customer เดียว) → 200 หนึ่ง 400 หนึ่ง; เคสเดียวกันที่ `/affiliate/me/line`
- AC-333 (LINE-5b, กฎ 11) ☑ integration: emailpass + LINE → `DELETE` 200, ไม่มี key `customer_id`, `affiliate_id` บน identity เดียวกันยังอยู่, login LINE → `actor_id = ""`, เชื่อมใหม่ 200; LINE อย่างเดียว →
  400 `LINE_UNLINK_LAST_METHOD` ยังเชื่อมอยู่, `password_login = false`; เคสเดียวกันที่ `/affiliate/me/line`
- AC-334 (LINE-6a, กฎ 12b–12e, 17) ☑ e2e (stub LIFF แบบ browser ภายนอก): customer ผูก LINE แล้ว ที่ `/th/account?return_to=/th/store` กด `line-login-button` → หน้า LINE เรียก `liff.login` 1 ครั้งด้วย
  `redirectUri` = URL ของหน้า (ขึ้นต้น `<STOREFRONT_URL>/th/`) → stub login แล้ว → `/th/store` login แล้ว และ `liff.logout` ถูกเรียก; `return_to=//evil.example` → `/th/account`
- AC-335 (LINE-6a, กฎ 12f, 12g, 14) ☑ e2e: กลับจาก `liff.login` ยังไม่ login (ยกเลิก) → `line-login-error` + `line-retry-button`, `liff.login` รวม 1 ครั้ง; verify ปฏิเสธ → `line-login-error` + `liff.logout`
  ถูกเรียก ไม่มี `_medusa_jwt`; กด `line-retry-button` (browser ภายนอก) → `liff.logout` แล้ว `liff.login` อีก 1 ครั้ง; (LINE app) → reload ไม่มี `liff.login`; ปิด JavaScript → `line-js-required` และฟอร์ม
  อีเมล/รหัสผ่านที่ `/th/account` ยังล็อกอินได้
- AC-336 (LINE-6b, กฎ 13c) ☑ e2e: LINE ใหม่มีอีเมล → `/th/account` ไม่มีฟอร์ม โปรไฟล์แสดงอีเมลนั้น; ไม่มี cookie `_line_pending`
- AC-337 (LINE-6b, กฎ 7, 16) ☑ e2e: LINE ใหม่ไม่มีอีเมล → `line-complete-form`; อีเมลว่าง/ผิดรูปแบบ → error ราย field ไทย; ส่งอีเมล → ขั้นรหัส: `line-complete-code-input` มี `inputmode="numeric"`,
  `maxlength="6"`, `autocomplete="one-time-code"`; รหัสผิด → `line-complete-code-input-error`; OTP 6 หลักจาก notification (admin API ด้วย `adminHeaders`) → `/th/account` อีเมลนั้น;
  `/th/account/line/complete` ไม่มี pending → หน้า login + `line-login-error`
- AC-338 (LINE-6b, กฎ 8, 14) ☑ e2e: LINE อีเมลตรง customer emailpass → หน้า login + `line-login-error` ข้อความ `email_exists` (≠ fallback) และ customer อีเมลนั้น = 1
- AC-339 (LINE-7, กฎ 18) ☑ e2e: emailpass เชื่อม (`line-link-button` → หน้า LINE `intent=link`) → `line-link-status` เชื่อมแล้ว และมี `line-link-scope-note` → logout → login LINE ได้บัญชีเดิม →
  `line-unlink-button` + ยืนยัน → ยกเลิกแล้ว; LINE อย่างเดียว → `line-unlink-blocked`, ไม่มีปุ่มยกเลิกและส่วนเปลี่ยนรหัสผ่าน
- AC-340 (LINE-8a, กฎ 13c, 16, 20b) ☑ e2e: portal LINE ใหม่มีอีเมล → `affiliate-line-complete-form` (ชื่อ prefill, ไม่มีขั้นอีเมล) กรอก `code` → portal สถานะ pending; ไม่มีอีเมล → ยืนยัน OTP ก่อน; คำสงวน → error เดิม
  (spec 05 กฎ 45); ผูกแล้ว → portal ทันที; อีเมลตรง affiliate emailpass → หน้า login ของ portal + `affiliate-line-login-error` ข้อความ `email_exists`; ไม่มี `_medusa_jwt`
  · (แก้ 2026-12-20, branch `feature/xendit-payout`) ตั้งแต่ KYC-6b1 ข้อ "ชื่อ prefill" ไม่ใช้แล้ว — ฟอร์มใช้ช่องชุดของ spec 13 และชื่อ/นามสกุลว่างเริ่มต้น (spec 13 AC-444);
    `line-8a-portal.spec.ts` (assertion prefill ที่ `:121`, `:170`) ปรับใน KYC-6b1
- AC-341 (LINE-8b, กฎ 18) ☑ e2e: affiliate emailpass เชื่อม/ยกเลิกที่ Profile (มี `affiliate-line-link-scope-note`); LINE อย่างเดียว → `affiliate-line-unlink-blocked`
- AC-342 (LINE-6c, กฎ 12a–12d) ☑ e2e (stub LIFF แบบใน LINE app — `isInClient = true`, `init` จำลอง secondary redirect): เปิด `/th?liff.state=%2Fline%2Fproducts%2F<handle>` → `line-loading` →
  `/th/line/products/<handle>` → `/th/products/<handle>` login แล้วโดยไม่คลิก; `liff.login` และ `liff.logout` ไม่ถูกเรียก; `liff.init` ได้ `liffId` = `NEXT_PUBLIC_LINE_LIFF_ID`; path `//evil.example` → `/th/account`
- AC-343 (LINE-6c, กฎ 12a, 12h) ☑ e2e + unit: `/th`, `/th/products/<handle>`, `/th/account` (มี `line-login-button`) ไม่โหลด LIFF (`window.__LIFF_LOADED__` ไม่ถูกตั้ง — `liff-client.ts` ตั้งหลัง import);
  `/th?liff.state=…` และ `/th/line` โหลด; unit static: `@line/liff` ถูก import ที่ `lib/line/liff-client.ts` ไฟล์เดียวแบบ `import()`; Dockerfile/compose production และ job ที่ build image
  สำหรับ release/deploy ใน `.github/workflows/*` ไม่มี `NEXT_PUBLIC_LIFF_STUB` (มีได้เฉพาะ job e2e)
- AC-344 (LINE-8a, กฎ 12) ☑ e2e: เปิด `/th?liff.state=%2Faffiliate%2Fline%2Fprograms` + affiliate ผูกแล้ว → `/th/affiliate/line/programs` → `/th/affiliate/programs` login แล้ว (LIFF ID เดียวกับร้าน);
  LINE ใหม่ → `affiliate-line-complete-form`; ไม่มี `_medusa_jwt`
- AC-345 (LINE-11) ☑ unit: ทุกชื่อในหัวข้อ "Env" อยู่ใน `docs/ops/production.md`; ชื่อ backend ใน `apps/backend/.env.example`, storefront ใน `apps/storefront/.env.example`; `production.md` มีค่า LINE console ตามหัวข้อ
  "Env" (endpoint `/th` ตัวเดียว, deep link สองแบบ, scope, Linked OA), คำเตือนว่าหมุน `JWT_SECRET` แล้ว OTP ที่ค้างใช้ไม่ได้ (≤ 15 นาที), ขั้นตรวจว่าอีเมลถูกกันอยู่ (query แถว `auth_verification` ที่ `entity_type = 'line_email'` และ `entity_id` = อีเมล ดู `auth_identity_id`, `requested_at`,
  `provider_metadata->>'request_count'`/`attempts` — แสดงเฉพาะจำนวนและเวลา ไม่คัดลอกอีเมลลง log/ticket) และขั้นกู้คืนเมื่อผู้ใช้ติดเพดาน OTP
  (รอครบ 24 ชม. — ไม่ต้องแก้ DB), smoke test LINE จริง (browser ภายนอก + LINE app iOS/Android, ร้าน + portal), คำเตือนห้ามตั้ง `LINE_API_BASE_URL`/`NEXT_PUBLIC_LIFF_STUB`
  บน staging/prod (และ `check:go-live` ล้มเมื่อ `LINE_API_BASE_URL` หรือ `NEXT_PUBLIC_LIFF_STUB` มีค่า — review #806), แถว go-live
- AC-346 (LINE-3c, กฎ 7c, 7e) ☑ integration: identity A และ B (LINE ไม่มีอีเมล) — A ขอ OTP ของ `typed@example.com`:
  (1) B ส่ง OTP ของ A ที่ `/store/customers/line-email/confirm` → 400 `LINE_EMAIL_VERIFICATION_INVALID`, แถวของ A `attempts`/`verified_at` ไม่เปลี่ยน, `user_metadata` ของ A และ B ไม่เปลี่ยน;
  (2) A ส่ง OTP ถูก → 200 `user_metadata.email = "typed@example.com"`, `email_source = "verified"`; (3) OTP เดิมซ้ำ → 400; (4) `POST /auth/verification/confirm` ของ Medusa ด้วย `code_provider: "line_otp"`
  (ทั้งมีและไม่มี token) → 400 และแถวไม่ verified; (5) ผิด 4 ครั้ง → `_INVALID` ทุกครั้ง, ครั้งที่ 5 → `_LOCKED`, จากนั้น OTP ถูก → `_LOCKED`; ขอใหม่ → OTP ใหม่ยืนยันได้;
  (6) confirm คืนแถวที่ไม่ verified → ไม่มีการเขียน `user_metadata` เลย (`updated_at` ของ provider identity ไม่เปลี่ยน) และ `attempts` ที่เพิ่มยังอยู่ (ไม่ rollback); (7) หลังยืนยัน `POST /store/customers` อีเมลนี้ → 200, อีเมลอื่น → 401;
  (8) เกิน 900 วิ → `_EXPIRED`; (9) `POST /auth/customer/line` ของ A ยิงพร้อมกับ confirm ของ A (หลายรอบ) → `user_metadata.email` = อีเมลที่ยืนยันเสมอ;
  (10) A ขอ OTP อีเมล X แล้วอีเมล Y แล้วกลับมาขอ X ใหม่ (fixture เลื่อน `requested_at`) → OTP ล่าสุดของ X ยืนยันได้ (แถว X ไม่ค้าง `superseded`), OTP ของ Y → `_INVALID`;
  (11) `POST /auth/verification/confirm` ไม่มี `code_provider` ด้วย OTP ของ A → ไม่ใช่ 2xx ที่ verify แถว `line_otp` (แถวยังไม่ verified)
- AC-357 (LINE-3c, กฎ 7c, 7d — review #813) ☑ integration: identity LINE ไม่มีอีเมลขอ OTP ให้ `victim@example.com` แล้วยิง `/store/customers/line-email/confirm` ด้วยรหัสผิดวนซ้ำ 2 สาย (จนแถว locked)
  พร้อม `POST /store/customers` `{ email: "victim@example.com" }` 3 สาย (15 วิ) → ไม่มี customer อีเมลนั้น, `user_metadata` และ `updated_at` ของ identity ไม่เปลี่ยน, แถวไม่ verified `attempts = 5`
- AC-347 (LINE-3b, กฎ 6, 7e ส่วน request) ☑ integration: `POST /auth/verification/request` ของ Medusa ที่ `entity_type: "line_email"` หรือ `code_provider: "line_otp"` → 400 `LINE_EMAIL_NOT_ALLOWED` (ไม่มี token → 401 จาก `authenticate` ของ Medusa) ไม่มีแถว/notification;
  verification ของ provider อื่น → subscriber ไม่ส่ง; log ของ subscriber/route ไม่มีอีเมลหรือ OTP
- AC-348 (LINE-1, กฎ 4, 4a) ☑ unit: identity ที่ `user_metadata.email` ยืนยันแล้ว login ใหม่โดย LINE ไม่ส่งอีเมล → `email`/`email_source` คงเดิม; LINE ส่งอีเมล → แทนค่า + `email_source: "line"`;
  identity เดิม → mock `locking` ถูกเรียก `execute`/acquire ด้วย key `auth-link:<auth_identity_id>` และอ่าน `user_metadata` ใหม่หลังได้ lock; identity ใหม่ → ไม่เรียก lock
- AC-349 (LINE-6c, กฎ 13a) ☑ e2e: มี session customer A แล้วเปิดหน้า LINE ด้วย LINE ของ B (ผูก B) → session เป็น B ไม่มี cookie cart ของ A; LINE ของ A → คง session A; LINE ใหม่ → ไม่มี session A และไม่มี cookie cart ของ A
- AC-350 (LINE-3b, กฎ 7a–7b) ☑ integration: `/store/customers/line-email/request` `{ email: " Typed@Example.COM " }` → 200 แถว `entity_id = "typed@example.com"`, `code_provider = "line_otp"` และ notification
  1 รายการถึงอีเมลนั้นมีเลข 6 หลัก; `{ email: "not-an-email" }` → 400 `LINE_EMAIL_INVALID`; ขอซ้ำภายใน 120 วิ → 400 `LINE_EMAIL_VERIFICATION_LIMIT` notification ไม่เพิ่ม; ขออีเมลเดิมครั้งที่ 6 (fixture
  `requested_at` เก่า แต่ `window_started_at` ภายใน 24 ชม.) → 400 code เดียวกัน; `window_started_at` เก่ากว่า 24 ชม. → 200 และ `request_count` = 1; อีเมลที่ 4 ต่างกัน → 400 code เดียวกัน;
  identity LINE 3 ตัวขออีเมลเดียวกันภายใน 24 ชม. → สำเร็จ, ตัวที่ 4 → 400 `LINE_EMAIL_VERIFICATION_LIMIT` notification ไม่เพิ่ม; identity LINE ที่ไม่เคยขอ 5 ตัวยิง request อีเมลเดียวกัน
  **พร้อมกัน** → สำเร็จ ≤ 3 ที่เหลือ 400 `LINE_EMAIL_VERIFICATION_LIMIT` และ notification ถึงอีเมลนั้น ≤ 3; แถวของ identity อื่นที่ `requested_at` เก่ากว่า 24 ชม. ไม่นับ;
  identity emailpass หรือ identity LINE ที่ผูก customer แล้ว → 400 `LINE_EMAIL_NOT_ALLOWED`
- AC-351 (LINE-8a, กฎ 20c) ☑ e2e: customer emailpass `a@x.com` ที่ไม่มี affiliate → portal ด้วย LINE อีเมล `a@x.com` → สมัคร affiliate สำเร็จ; customer `a@x.com` ยังล็อกอินร้านด้วยรหัสผ่านได้ และ identity LINE ไม่มี `customer_id`
- AC-352 (LINE-6b, กฎ 13a) ☑ e2e: มี session customer A แล้วเปิดหน้า LINE ด้วย LINE ใหม่ → ไปทางสมัคร (`/th/account` บัญชีใหม่ หรือ `line-complete-form`) ไม่ใช่บัญชี A
- AC-353 (LINE-3a, กฎ 7c) ☑ unit (mock `authVerificationService`): `request` ไม่มี `auth_identity_id` → throw; มี → `code` เป็นเลข 6 หลักจาก `crypto.randomInt`, `provider_metadata` ไม่มี OTP ดิบ, `otp_hmac` =
  HMAC-SHA256 ของ `"<identity>:<email>:<otp>"` ด้วย `hmac_key` = HMAC(`JWT_SECRET`, `"line-otp-v1"`) (≠ sha256 ของ OTP และ ≠ HMAC ด้วย `JWT_SECRET` ตรง), `attempts = 0`, `superseded = false`,
  `request_count` เพิ่มภายในกรอบ 24 ชม. และเริ่มใหม่เป็น 1 เมื่อพ้นกรอบ, แถวอื่นของ identity เดียวกันถูก `superseded`; ลำดับ X → Y → X: แถว X กลับเป็น `superseded = false`, แถว Y `superseded = true`;
  `confirm` ไม่มี `auth_identity_id` → throw;
  ของ identity อื่น → ไม่พบแถว; ผิด → `attempts + 1` คืนแถวไม่ verified ไม่ throw; ครบ 5 → locked แม้ถูก; หมดอายุ → expired; ถูก → `verified_at`; เทียบด้วย `timingSafeEqual`;
  integration: config ที่มี `{ resolve, id: "line_otp" }` ใน `verification.providers` บูตได้ และ `requestVerificationWorkflow` ด้วย `code_provider: "line_otp"` สร้างแถวได้
- AC-354 (LINE-1, กฎ 15) ☑ unit: `{ id_token, friend_flag: true }` → `user_metadata.line_friend = true` และ `line_friend_checked_at` = เวลาของ clock ที่ mock; ครั้งต่อมา `friend_flag: false` → `false` + เวลาใหม่;
  ไม่ส่ง/`"yes"`/`null` → สอง key คงค่าเดิม และ login สำเร็จ; key อื่น (`email`, `email_source`) ไม่ถูกแตะ; logger ไม่มีค่า `friend_flag`
- AC-355 (LINE-6c, กฎ 15) ☑ e2e: stub `getFriendship` คืน `{ friendFlag: true }` → login แล้ว identity มี `line_friend = true` (อ่านผ่าน integration helper/admin query); stub `getFriendship` throw หรือค้างเกิน 3 วิ →
  login สำเร็จตามปกติ และ request ไป `/auth/customer/line` ไม่มี `friend_flag`; หน้า portal ส่งค่าเหมือนกัน (ส่วน portal ตรวจใน LINE-8a — หน้า portal ยังไม่มีใน LINE-6c; ☑ LINE-8a)
- AC-356 (LINE-11, กฎ 15) ☑ unit (ต่อ AC-345): `production.md` มี Add friend option = On (aggressive), scope `profile` และขั้น smoke test "`getFriendship` บน browser ภายนอกและใน LINE app (เพื่อน/ไม่เป็นเพื่อน/บล็อก)"

## Non-functional (concurrency, idempotency, scale, observability)
- concurrency: link/unlink/ขอ/ยืนยันอีเมลใช้ lock `auth-link:*` (ลำดับตายตัว); ขอ OTP ถือ `auth-link:<identity>` แล้ว `line-email:<HMAC(อีเมล)>` (`acquireLockStep` สองครั้งเรียงกัน) ทำให้เพดานข้าม identity
  (กฎ 7b(2)) ไม่หลุดเมื่อยิงพร้อมกัน — ลำดับ lock ทั้งระบบ: `auth-link:<actor>:<id>` → `auth-link:<identity>` → `line-email:<HMAC(อีเมล)>`; provider `line` ใช้ lock เดียวกันตอนอัปเดต identity (กฎ 4a — ไม่ซ้อน); ตัวนับ `attempts` ถูก serialize ด้วย lock ของ workflow;
  สร้าง customer ซ้ำกันด้วยการตรวจของ Medusa + unique `email`/`has_account` + `setAuthAppMetadataStep` ที่ throw เมื่อมี key
- lock ทุกจุดของ spec นี้ต้องตั้ง `timeout` (5 วิ) และอายุ lock: workflow (request, confirm, link, unlink) ตั้ง `timeout` + `ttl` ใน `acquireLockStep`; provider `line` (กฎ 4a — ไม่ใช่ workflow)
  ใช้ `locking.execute(key, job, { timeout: 5, expire: 30 })` ของ Locking module (review #805) — ค่าเริ่มต้น `timeout` ของ `acquireLockStep` คือ 0
  (`core-flows/dist/locking/steps/acquire-lock.js`: ชน lock แล้ว throw ทันทีไม่รอ) ซึ่งทำให้คำขอพร้อมกันได้ error ของ lock แทน code ของเรา (AC-350 เคสยิงพร้อมกันจะล้ม/flaky);
  lock ที่หมดเวลารอ map เป็น code ที่ storefront แสดงผลได้ (ลองใหม่) ไม่ใช่ 500 — review #804
- workflow ที่ถือ lock ของ spec นี้ต้องตั้ง `executeOnSubWorkflow: true` ใน `acquireLockStep`/`releaseLockStep` เพราะ `acquireLockStep` คืน `StepResponse.skip()` เมื่อรันเป็น
  sub-workflow (`runAsStep`) — ถ้าไม่ตั้ง lock หายเงียบและ race กลับมา (เช่น LINE-4 เรียกผ่าน workflow ของ affiliate) — review #804
- idempotency: แลก id_token ซ้ำได้ (อัปเดตแค่ `user_metadata`); OTP ใช้ครั้งเดียว และตั้งอีเมลได้ทาง `confirm` ของเราเท่านั้น
- scale: ไม่มี state ฝั่ง server; เรียก LINE verify 1 ครั้งต่อ login, timeout 10 วิ
- abuse: ใครมีบัญชี LINE ก็สั่งให้ร้านส่งอีเมลไปที่อยู่ใดก็ได้ — จำกัดด้วยกฎ 7b และปิด route ของ Medusa (กฎ 7e); เดา OTP ของอีเมลหนึ่งได้ ≤ 75 ครั้งต่อ 24 ชม. ไม่ว่าจะมีบัญชี LINE กี่บัญชี
  (เพดานข้าม identity — โอกาส ≈ 7.5×10⁻⁵ ต่อวัน); ผลข้างเคียง: ผู้โจมตีใช้ 3 identity กันอีเมลเหยื่อไม่ให้ขอ OTP ได้นาน 24 ชม. (DoS ชั่วคราว ยอมรับ — ADR-048) จนกว่าจะมี rate limit ทั่วไป (OPS-3b)
- ความเสี่ยงที่ยอมรับ (ADR-048): id_token ของ LIFF ไม่มี nonce ของเรา ใช้ซ้ำได้จนถึง `exp` และ `aud` (= channel id) ใช้ร่วมกันทุก LIFF app ใน channel — ผู้ที่ได้ id_token ไปจะล็อกอินแทนได้ช่วงนั้น
- security: id_token อยู่ใน POST body; ไม่เก็บ token ของ LINE ใน browser หลังแลก/ล้ม (กฎ 12d, 12g); `return_to`/path ผ่าน helper เดิม; OTP ไม่มีลิงก์และไม่อยู่ในหัวเรื่องอีเมล

## Test plan: unit / integration / e2e, mapped to AC numbers
- unit backend: AC-321–323, 326, 345, 348, 353, 354, 356 · unit storefront (static): AC-343 ส่วน static
- integration http (`integration-tests/http/line-*.spec.ts`, verify จำลอง `tools/line-mock/server.mjs` — `POST /oauth2/v2.1/verify` อย่างเดียว ตรวจ `client_id`, token หมดอายุตาม fixture): AC-324, 325, 327–333, 346, 347, 350, 353 ส่วน integration
- e2e (`apps/storefront/e2e/line-*.spec.ts`; CI build storefront ด้วย `NEXT_PUBLIC_LIFF_STUB=true` และรัน `tools/line-mock`, backend ชี้ `LINE_API_BASE_URL`; stub ของเรา `lib/line/liff-stub.ts` อ่าน
  `window.__LIFF_STUB__` ที่ตั้งด้วย `addInitScript` — โหมด browser ภายนอก (`login` บันทึกการเรียกแล้ว navigate กลับ `redirectUri`, `logout` บันทึกการเรียก) และโหมด LINE app (`isInClient`, `init` จำลอง
  secondary redirect ของ `liff.state`); id_token ของ stub เป็นค่าที่ mock verify รู้จัก; OTP อ่านจาก notification ผ่าน admin API): AC-334–344, 349, 351, 352, 355 ·
  ไม่ใช้ `@line/liff-mock` (ทางการ Apache-2.0 แต่ repo push ล่าสุด ต.ค. 2023, ต้องใส่ `liff.use(new LiffMockPlugin())` + `init({ mock: true })` ในโค้ดจริง และไม่จำลอง `login` redirect/`liff.state` ที่เราต้องทดสอบ —
  stub ของเรา ~80 LOC ง่ายกว่า)
- manual: smoke test LINE จริงใน `production.md` (LINE-11)

## Tasks (each = one PR, ≤ ~400 LOC รวม test, ordered, with dependencies)
| Task | งาน | ไฟล์หลัก | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| LINE-1 | ☑ provider `line` (id_token → verify, merge อีเมล + สถานะเพื่อน, **lock ของกฎ 4a + unit ที่ mock `locking`**, log) | `src/modules/line-auth/{index,service}.ts` + unit | ~400 | AC-321–323, 348, 354 | spec | — |
| LINE-2 | ☑ ลงทะเบียน + `authMethodsPerActor` + boot guard + verify จำลอง + guard 7d (`POST /store/customers`) + `.env.example` backend + integration | `medusa-config.ts`, `src/lib/prod-guards.ts`, `src/api/store/customers/line-signup-guard.ts`, `middlewares.ts`, `tools/line-mock/server.mjs`, integration | ~400 | AC-324–326, 328 | LINE-1 | — |
| LINE-3a | ☑ verification provider `line_otp` (OTP 6 หลัก, HMAC, จำกัดผิด/คำขอ, ผูก identity) + ลงทะเบียนใน `verification.providers` | `src/modules/line-email-otp/{index,service}.ts`, `medusa-config.ts`, unit + integration บูต | ~350 | AC-353 | LINE-2 | — ∥ 5a/6a |
| LINE-3b | ☑ ขอ OTP: route request (customer), เพดาน, subscriber, ปิด `POST /auth/verification/request` ของ Medusa สำหรับ `line_email`/`line_otp` | `src/api/store/customers/line-email/request/*`, `src/workflows/request-line-email-verification.ts`, `src/subscribers/line-email-verification.ts`, `middlewares.ts`, integration | ~350 | AC-347, 350 | LINE-3a | — |
| LINE-3c | ☑ ยืนยัน OTP: route confirm (customer) + workflow `confirm-line-email` + ปิด `POST /auth/verification/confirm` ของ Medusa สำหรับ `line_otp` | `src/api/store/customers/line-email/confirm/*`, `src/workflows/confirm-line-email.ts`, `middlewares.ts`, integration | ~400 | AC-327, 329, 346, 357 | LINE-3b | — |
| LINE-4 | ☑ affiliate: แหล่งอีเมล + ตรวจซ้ำ + `/affiliate/line-email/{request,confirm}` (ใช้ workflow ของ 3b/3c) + regex ข้อยกเว้น | `workflows/steps/get-auth-identity-email.ts`, `api/affiliate/*`, integration | ~300 | AC-330–331 | LINE-3c | — |
| LINE-5a | ☑ เชื่อม + สถานะ (customer + affiliate) | `api/store/customers/me/line/*`, `api/affiliate/me/line/*`, `workflows/link-auth-identity.ts`, integration | ~350 | AC-332 | LINE-2 | — ∥ |
| LINE-5b | ☑ ยกเลิกเชื่อม (customer + affiliate) | `workflows/unlink-line-identity.ts`, route DELETE, integration | ~250 | AC-333 | LINE-5a | — |
| LINE-6a | ☑ `@line/liff` 2.32.0 + `liff-client`/`liff-stub` + หน้า LINE ร้าน + ปุ่ม + login บัญชีที่ผูกแล้ว + ทางล้ม/ลองใหม่ + CI + env storefront | `apps/storefront/package.json`, `lib/line/{liff-client,liff-stub}.ts`, `app/[countryCode]/(main)/line/[[...path]]`, `modules/line/*`, `lib/data/line-auth.ts`, `ci.yml`, e2e | ~350 | AC-334–335 | LINE-2 | ✓ ∥ |
| LINE-6c | ☑ รับ `liff.state` บน `/[cc]` + เครื่องใช้ร่วม (signout เมื่อไม่ตรง) + `getFriendship` → `friend_flag` + ตรวจว่า SDK โหลดเฉพาะหน้า LINE | `app/[countryCode]/(main)/page.tsx` (component), `lib/data/line-auth.ts`, `lib/line/liff-client.ts`, `lib/data/customer.ts`, e2e + unit static | ~400 | AC-342, 343, 349, 355 | LINE-6a | ✓ |
| LINE-6b | ☑ สมัครด้วย LINE: สร้างทันที / ยืนยัน OTP / บัญชีซ้ำ / LINE ใหม่บนเครื่องที่มี session อื่น | `account/line/complete`, `lib/forms/line.ts`, `lib/util/medusa-api-error.ts`, e2e | ~400 | AC-336–338, 352 | LINE-3c, LINE-6c | ✓ |
| LINE-7 | ☑ โปรไฟล์ customer: เชื่อม/ยกเลิก + scope note | `modules/line/components/line-link` (เดิม `modules/account/components/line-link` — ย้ายใน LINE-8b), e2e | ~250 | AC-339 | LINE-5b, LINE-6b | ✓ ∥ |
| LINE-8a | ☑ portal: หน้า LINE (LIFF ID เดียวกัน) + `affiliate/line/complete` + กรณีผสม | `app/[countryCode]/affiliate/line/*`, `lib/data/affiliate-portal.ts`, e2e | ~400 | AC-340, 344, 351, AC-355 (portal) | LINE-4, LINE-6b | ✓ ∥ |
| LINE-8b | ☑ portal: เชื่อม/ยกเลิกใน Profile | หน้า Profile, e2e | ~200 | AC-341 | LINE-5b, LINE-8a | ✓ |
| LINE-N1 | ☑ follow-up review #805/#808/#810/#811: compensation ของ link ลบ key จริง (step ร่วม `steps/auth-app-metadata-key.ts`), lock ของ link แยกสอง step (ไม่ค้าง key แรก), provider `line` แยก lock ไม่ว่าง (`LINE_AUTH_BUSY` → `LINE_LINK_BUSY`, log `lock_timeout`/`lock_unavailable`), unit regex lock กับ provider จริง (ตัดทาง `Timed-out`), `deriveLineSubKey` ตัวเดียว + trim `LINE_CHANNEL_ID` + ข้อความกุญแจ OTP ชี้ `JWT_SECRET` | `workflows/{link-auth-identity,unlink-line-identity,steps/auth-app-metadata-key}.ts`, `modules/line-auth/{service,errors}.ts`, `api/line-link.ts`, `lib/auth-providers.ts`, unit + integration `line-link.spec.ts` | ~350 | กฎ 4a, 6, 10, Non-functional (lock); AC-332 (test เพิ่ม: provider busy, partial lock, compensation ใน DB) | LINE-5b | — |
| LINE-N2 | ☑ follow-up รอบ 60: e2e AC-342 flaky — ปล่อย redirect ของ stub ใน step ถัดไป (screenshot ท้าย step ถ่ายพร้อม `location.replace` แล้วค้างจน timeout; โค้ดแอปไม่ผิด); provider `line` สร้าง identity ใหม่ชนกันเมื่อ id_token เดียวกันยิงพร้อมกัน (unique ของ `provider_identity`) → อ่าน identity ที่อีกคำขอสร้างแล้วอัปเดตใต้ lock แบบ identity เดิม (เชื่อม LINE พร้อมกันได้ `LINE_ALREADY_LINKED`/`LINE_LINK_BUSY` ไม่ใช่ `LINE_ID_TOKEN_INVALID`; busy เกิดหลัง verify ผ่านเท่านั้น) | `apps/storefront/e2e/line-6c-liff-state.spec.ts`, `modules/line-auth/service.ts`, unit + integration `line-link.spec.ts` | ~120 | กฎ 4a, 10, Non-functional (lock); AC-332, AC-342 (test เพิ่ม: token เดียวกันพร้อมกัน 3 ครั้ง) | LINE-6c, LINE-N1 | — |
| LINE-N3 | ☑ follow-up รอบ 60 (owner 2026-12-13 Q-R60-C1): อายุ cookie pending `_line_pending`/`_line_affiliate_pending` 1800 → 600 วิ (ค่าคงที่ตัวเดียว) + คอมเมนต์/กฎ 13c; OTP เกิน 10 นาที → `line_error=expired` (ข้อความเดิมบอกให้ล็อกอิน LINE ใหม่) | `lib/data/cookies.ts`, unit `line-pending-session.test.ts` | ~30 | กฎ 13c, 14 | LINE-6b, LINE-8a | — |
| LINE-11 | ☑ `production.md` (ค่า LINE console, deep link, smoke test, คำเตือน env ทดสอบ, go-live) + `check:go-live` ตรวจ env ทดสอบของ LINE + unit | `docs/ops/production.md`, `src/scripts/check-go-live.ts`, `src/__tests__/line-env-docs.unit.spec.ts` | ~150 | AC-345, 356 | LINE-2, LINE-6a | — ∥ |

- ลำดับ: LINE-1 → LINE-2 → {LINE-3a, LINE-5a, LINE-6a} ∥ → LINE-3b, LINE-5b, LINE-6c, LINE-11 → LINE-3c → LINE-4, LINE-6b → {LINE-7, LINE-8a} → LINE-8b
- dependency ใหม่: `@line/liff` 2.32.0 (storefront, ADR-048 D5) — ก่อน push ตรวจ `npm view @line/liff@2.32.0 time` ว่าเผยแพร่เกิน 24 ชม. (pnpm `minimumReleaseAge`); ตามบันทึก release ของ LINE ออก 2026-11-09
- ไม่มี LINE-9/10/12 (LIFF อยู่ในหน้า LINE ของ 6a/8a; mock เหลือแค่ verify อยู่ใน LINE-2)
- ไฟล์ร่วม (merge ทีหลัง sync): `src/api/middlewares.ts` LINE-2/3b/3c/4/5a/5b · `medusa-config.ts` LINE-2 → 3a · `lib/data/line-auth.ts` LINE-6a → 6c → 6b → 8a · `ci.yml` LINE-6a · `production.md` LINE-11
- integration หนัก: LINE-2/3a/3b/3c/4/5a/5b รันในเครื่องทีละไฟล์ตาม CLAUDE.md

## Open questions
รอบ 60: none — ตัดสินครบแล้ว (ADR-048 accepted 2026-12-12; Q-R60-C1/C2 owner 2026-12-13) · รอบ 61: none — owner ตัดสิน Q-R61-2/3/4/5 แล้ว 2026-12-14 (หัวข้อ "Follow-up รอบ 61" ท้ายไฟล์) · follow-up ที่ยังไม่มี task อยู่ใน ROADMAP backlog "ปิดรอบ 60" และ "ปิดรอบ 61"
- งานของ owner (ไม่ใช่คำถาม): ค่า LINE console ตามหัวข้อ "Env" (LIFF app ตัวเดียว endpoint `/th`, scope, Add friend option = On (aggressive), Linked OA, Email address permission, Published, ลิงก์ rich menu) แล้ว smoke test กับ LINE จริงตาม `production.md` — ยืนยัน Add friend option และ `getFriendship` บน browser ภายนอก
  (ยังไม่ยืนยันในรอบ 60 — ADR-048 Context)

## Follow-up รอบ 61 (owner อนุมัติ 2026-12-14 — backlog "ปิดรอบ 60" กลุ่ม B, D และ E ข้อ OTP)
Status: done (ปิดรอบ 61 2026-12-14 — ☑ LINE-N4 #827, LINE-N5 #831, LINE-N6 #826, LINE-N7 #828, LINE-N8 #830; N5–N8 merge ใน train #832) · ตรวจบน develop `969c53b8` · เลขกฎต่อจากกฎ 20 · AC-358–362, AC-366 · ADR-049 accepted (owner 2026-12-14 Q-R61-4 = ก)
Goal (owner's words — ผ่าน session หลัก 2026-12-14): รอบ 61 จาก backlog "ปิดรอบ 60" — B. backend auth/LINE, D. storefront hygiene (review #821, #818), E. OTP แล้วสร้าง customer 5xx (Q-R61-3 = ข)
— กลุ่ม A (e2e/CI) อยู่ใน spec 07 (OPS-N1) และ spec 03 (FS-N1)
Out of scope: กลุ่ม C — ย้าย helper line-email (`lock-busy.ts`, schema) จาก `api/store/customers/line-email/` ไปที่กลาง + integration ข้อความ `AFFILIATE_EMAIL_EXISTS`
(ทำหลังกลุ่ม B merge เพราะ LINE-N4/N5 เพิ่มผู้ใช้ helper — ROADMAP backlog "ปิดรอบ 60"); สมัคร LINE สองแท็บ (Q-R61-2 = ก ไม่แก้ — คงใน backlog);
ทางเดียวกับกฎ 24 ของ portal (`affiliate/line/complete` — ไม่อยู่ในคำตัดสิน Q-R61-3 และไฟล์ทับ LINE-N7; คงใน backlog); lock ของ identity emailpass ที่เป็นทั้ง customer และ affiliate (ความเสี่ยงเดิม — ADR-049 Decision); storefront แสดง `LINE_LINK_BUSY` ตอนสมัคร (ใช้ข้อความ error ทั่วไปเดิม)

### What Medusa already gives us (รอบ 61)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| ตั้ง key `<actor>_id` ใน `app_metadata` | `setAuthAppMetadataStep` (read-modify-write ทั้งก้อน, compensation ลบ key ไม่ได้ — กฎ 4a/LINE-N1) | **ไม่ใช้** ใน `create-affiliate-account` → `setAuthAppMetadataKeyStep` ของเรา (`workflows/steps/auth-app-metadata-key.ts` — LINE-N1) |
| lock ใน workflow | `acquireLockStep`/`releaseLockStep` (core-flows) | use as-is (`timeout: 5`, `ttl: 30`, `executeOnSubWorkflow: true` — Non-functional เดิม) |
| lock รอบ route ของ Medusa | Locking module `execute(keys, job, { timeout, expire })` (รอ + ต่ออายุระหว่าง job) | use as-is ใน middleware ของเรา (ADR-049) — `createCustomerAccountWorkflow` มีแค่ hook `validate` ก่อนสร้าง จึงถือ lock ใน workflow ของ Medusa ไม่ได้ |
| สร้าง customer | `POST /store/customers` + `createCustomerAccountWorkflow` | use as-is (ไม่ override route — ADR-049 ตัวเลือก 2 ถูกตัด) |
| ข้อมูลหัวแท็บ | Next `generateMetadata` (รับ `searchParams`) | use as-is |
| token ที่มีข้อมูล identity ล่าสุด (LINE-N8) | `POST /auth/token/refresh` (โหลด `provider_identities` ใหม่จาก DB; มี `actor_id` เมื่อผูกแล้ว) | use as-is |

### Data model / API routes / Admin UI
none — ไม่มี model/route ใหม่; error code ใช้ของเดิม (`LINE_LINK_BUSY`, ข้อความ "Request already authenticated as an affiliate." ของ route `/affiliate/register`)

### Workflows (รอบ 61)
- `create-affiliate-account` (แทนของเดิม — LINE-N4): `acquireLockStep("auth-link:<auth_identity_id>")` → `validateAffiliateKeyUnsetStep` (อ่าน identity ใต้ lock; ประกาศในไฟล์ `workflows/create-affiliate-account.ts` เดียวกัน — ผู้ใช้ที่เดียว) → `getAuthIdentityEmailStep`
  → `createAffiliateStep` → `setAuthAppMetadataKeyStep` (step สุดท้ายที่เขียน; compensation ลบ key) → `releaseLockStep` · compensation: ล้มหลัง `createAffiliateStep` → ลบ affiliate (ของเดิม) + key ถูกลบจริง
- `POST /store/customers` (LINE-N5 — ADR-049): middleware ไม่ใช่ workflow — ถือ lock ข้าม workflow ของ Medusa ทั้งตัว ไม่มี compensation เพิ่ม (Medusa compensate ของตัวเอง)

### Business rules (รอบ 61)
21. (LINE-N4) `create-affiliate-account` ถือ `auth-link:<auth_identity_id>` ตั้งแต่ก่อนอ่านอีเมล/ตรวจซ้ำจนตั้ง key เสร็จ (ทุก identity — emailpass และ LINE):
    - 21a ตรวจใต้ lock: identity มี `app_metadata.affiliate_id` อยู่แล้ว → 400 `invalid_data` ข้อความ "Request already authenticated as an affiliate." (เดียวกับ route) ไม่สร้าง affiliate
    - 21b ตั้ง key ด้วย `setAuthAppMetadataKeyStep` (เขียนเฉพาะ key `affiliate_id` — key อื่น เช่น `customer_id` ไม่ถูกแตะ); ไม่มี import `setAuthAppMetadataStep` ในไฟล์
    - 21c รอ lock เกิน 5 วิ/Locking ล่ม → route `/affiliate/register` ตอบ 400 `invalid_data` code `LINE_LINK_BUSY` (map ด้วย `LOCK_FAILURE` จาก `modules/line-auth/errors.ts` แบบตัว map ที่มีอยู่ —
      `acquireLockStep` ส่ง error ผ่าน `locking.acquire`; ไม่ย้าย helper — กลุ่ม C) ไม่มี affiliate ใหม่
22. (LINE-N5 — ADR-049) `POST /store/customers`: middleware ตัวที่สามใน `storeCustomerLineSignupMiddlewares` (ต่อจาก `guardLineSignupEmail`):
    - 22a identity (ที่ guard อ่านจาก DB แล้ว — ส่งต่อทาง `req`/closure ไม่อ่านซ้ำ) มี provider `line` → `locking.execute("auth-link:<auth_identity_id>", job, { timeout: 5, expire: 30 })`;
      `job` เรียก `next()` แล้ว resolve เมื่อ response `finish` หรือ `close` (ตัวใดก่อน — ปล่อยครั้งเดียว); ไม่มี provider `line` หรือไม่มี `auth_identity_id` → `next()` ไม่ lock
    - 22b guard 7d ตอบ `LINE_EMAIL_NOT_VERIFIED` ก่อนถือ lock (ไม่รอ)
    - 22c รอ lock ไม่ได้ก่อน `next()` → `next(error)` 400 `invalid_data` code `LINE_LINK_BUSY` ไม่ถึง route ของ Medusa — map **ทั้งสองแบบ**: timeout ของ `locking.execute`
      (ข้อความ `LOCK_TIMED_OUT` "Timed-out acquiring lock." — `modules/line-auth/errors.ts`) และ Locking ล่ม/acquire ล้ม (`LOCK_FAILURE`);
      error ที่เกิดหลัง `next()` ถูกเรียกแล้ว (เช่น renewal abort — `locking-redis/dist/services/redis-lock.js:150-158`, ปล่อย lock ล้ม) → middleware **catch เองทุกตัว** แล้ว log ประเภทเหตุ
      `signup_lock_lost` อย่างเดียว — ห้ามปล่อยให้ promise ที่ middleware return/await reject ออกไป เพราะ `wrapHandler` ของ Medusa (`@medusajs/framework/dist/http/utils/wrap-handler.js`)
      await middleware แล้วเรียก `next(err)` เมื่อ reject = `next` ซ้ำหลัง response (log ไม่มีอีเมล/token — กฎ 6)
    - 22d ทุกผลของ route (2xx, `duplicate_error`, `unauthorized`, 4xx/5xx อื่น, client ตัดการเชื่อมต่อ) → lock ถูกปล่อยภายใน 1 วิหลัง response จบ
23. (LINE-N7) storefront: header ของ session portal มีตัวอ่านเดียว `getAffiliateAuthHeaders` (`lib/data/cookies.ts`) — `lib/data/affiliate-portal.ts` ไม่มีตัวอ่าน cookie `_affiliate_jwt` สำหรับ header ของตัวเอง
    (คง null-check เดิมด้วย `"authorization" in headers`); `getLineLinkStatus` ใช้ `affiliateHeaders()` ตัวเดียวกับ `linkLineAccount`/`unlinkLineAccount`; ชื่อแท็บ (`generateMetadata`) ของหน้า LINE:
    `intent=link` → ร้าน "เชื่อมบัญชี LINE", portal "เชื่อมบัญชี LINE ของแอฟฟิลิเอต"; ค่าอื่น/ไม่มี → ชื่อเดิม ("เข้าสู่ระบบด้วย LINE", "เข้าสู่ระบบแอฟฟิลิเอตด้วย LINE"); `robots` noindex ทุกกรณี
24. (LINE-N8 — owner 2026-12-14 Q-R61-3 = ข, Q-R61-5 = ก; storefront อย่างเดียว ไม่แตะ backend) ขั้นรหัสของ `account/line/complete` (`confirmLineEmailCode` ใน `lib/data/line-auth.ts`): confirm ตอบ
    400 `invalid_data` code `LINE_EMAIL_VERIFICATION_INVALID` (ยืนยันสำเร็จแต่สร้าง customer ล้มแล้วผู้ใช้กดยืนยันซ้ำ — OTP ใช้แล้ว กฎ 7c: `findActiveLineEmailVerificationStep`
    ไม่พบแถว active จึงตอบ INVALID ก่อนถึงกฎ 7a; รวมรหัสผิดจริงด้วย) หรือ `LINE_EMAIL_NOT_ALLOWED` (identity มีอีเมลแล้วหรือผูก customer แล้ว — กฎ 7a) →
    `POST /auth/token/refresh` ด้วย pending token (route ของ Medusa โหลด `provider_identities` ใหม่จาก DB — `api/auth/token/refresh/route.js:13,48`) แล้ว:
    - 24a token ใหม่มี `actor_id` (สร้าง customer สำเร็จแล้วแต่ response หาย) → ขั้นหลัง login เดิม (กฎ 13b — ตั้ง session, ลบ pending) → ปลายทาง
    - 24b ไม่มี `actor_id` และ `lineIdentityFromToken(token ใหม่).email` มีค่า → `signUpWithLine` ด้วยอีเมลนั้น + token ใหม่ (ไม่ต้องกรอกรหัสใหม่) → สำเร็จ = ลบ pending → ปลายทาง; ล้ม → error เดิม
      `LINE_SIGNUP_RETRY_MESSAGE` (pending คงอยู่ กดซ้ำได้)
    - 24c refresh ล้ม 401 → `line_error=expired` (กฎ 14 เดิม); ไม่มีทั้ง `actor_id` และอีเมลใน token ใหม่ (เช่นรหัสผิดจริง) หรือ refresh ล้มแบบอื่น → แสดงข้อความเดิมของ code ที่ confirm ตอบ
      (`LINE_EMAIL_VERIFICATION_INVALID` ที่ช่องรหัส / `LINE_EMAIL_NOT_ALLOWED` ระดับฟอร์ม — ผ่าน `lineFormErrorOf`) ไม่วน
    - 24d เรียก refresh ครั้งเดียวต่อการกด (เฉพาะสอง code ข้างบน); code อื่นของ confirm (`…_EXPIRED`, `…_LOCKED`, `LINE_LINK_BUSY` ฯลฯ) ทำแบบเดิมไม่ refresh; log มีแค่ประเภทเหตุ (`otp_confirm_recovered`, `otp_confirm_recover_failed`) ไม่มีอีเมล/token (กฎ 6)

### Acceptance criteria (รอบ 61)
- AC-358 (LINE-N4, กฎ 21) ☑ #827 integration `integration-tests/http/affiliate-line.spec.ts`:
  (1) identity LINE มีอีเมล ยิง `POST /affiliate/register` 2 สายพร้อมกันด้วย token เดียวกัน → 200 หนึ่งสาย อีกสาย 400 `invalid_data` (ไม่ใช่ 5xx), affiliate อีเมลนั้น = 1 แถว และ `app_metadata.affiliate_id` = id ของแถวนั้น;
  (2) identity ที่มี `customer_id` แล้ว → register 200 และ `customer_id` ค่าเดิมยังอยู่; (3) test ถือ lock `auth-link:<identity>` เอง (Locking module จาก container) → register 400 code `LINE_LINK_BUSY`
  ใช้เวลา ≥ 4.5 วิ ไม่มี affiliate ใหม่ → ปล่อย lock → token เดิม register 200; (4) unit static `src/__tests__/line-n4-affiliate-key-step.unit.spec.ts`: `workflows/create-affiliate-account.ts` import
  `setAuthAppMetadataKeyStep` และไม่มีคำว่า `setAuthAppMetadataStep`; (5) AC-330/331 และ `affiliate-auth.spec.ts` เดิมผ่านโดยไม่แก้ expectation
- AC-359 (LINE-N5, กฎ 22) ☑ #831 integration ใหม่ `integration-tests/http/line-signup-lock.spec.ts`:
  (1) identity LINE มีอีเมล + test ถือ `auth-link:<identity>` → `POST /store/customers` → 400 code `LINE_LINK_BUSY` ใช้เวลา ≥ 4.5 วิ ไม่มี customer → ปล่อย → 200;
  (2) หลัง response ทุกแบบ — 200, `duplicate_error` (fixture customer emailpass อีเมลเดียวกัน), 401 `unauthorized` (อีเมลไม่ตรง) — test `acquire` key เดียวกันได้ทันที (≤ 1 วิ หลัง response);
  (3) identity LINE ไม่มีอีเมล + test ถือ lock → 400 `LINE_EMAIL_NOT_VERIFIED` ภายใน < 2 วิ (ไม่รอ lock); (4) identity emailpass อย่างเดียว + test ถือ `auth-link:<identity นั้น>` → 200 ภายใน < 2 วิ (ไม่ lock);
  (5) `line-auth.spec.ts`/`line-email-confirm.spec.ts` (AC-327, 328, 346 (7), 357) เดิมผ่านโดยไม่แก้ expectation
- AC-360 (LINE-N5 ต่อจาก LINE-N4, กฎ 21–22, ADR-049) ☑ #831 integration ไฟล์เดียวกัน: 10 รอบ (identity LINE ใหม่ที่มีอีเมลทุกรอบ) ยิง `POST /store/customers` (token customer) พร้อม `POST /affiliate/register` (token affiliate
  ของ identity เดียวกัน) → ทุกรอบทั้งสองสาย 200 และ `app_metadata` มีทั้ง `customer_id` และ `affiliate_id` ตรงกับ actor ที่สร้าง
- AC-361 (LINE-N6, กฎ 4a, 2) ☑ #826 integration `integration-tests/http/line-auth.spec.ts` (test อย่างเดียว — ถ้าพบพฤติกรรมไม่ตรง ให้หยุดและรายงาน planner ไม่แก้โค้ดใน PR นี้):
  (1) LINE `sub` ใหม่ id_token เดียวกันยิง `POST /auth/customer/line` 5 สายพร้อมกัน → ทุกสาย 200 หรือ 401 ที่ `message` = ค่าคงที่ `LINE_AUTH_BUSY` (ไม่มี 5xx/ข้อความอื่น), ≥ 1 สาย 200,
  `provider_identity` (`provider = "line"`, `entity_id = sub`) = 1 แถว, ทุก token ที่ได้ 200 มี `auth_identity_id` เดียวกัน; (2) แบบ (1) แต่ผสม `/auth/customer/line` 3 สาย + `/auth/affiliate/line` 2 สาย → identity เดียว;
  (3) identity เดิมที่ `user_metadata.email` ยืนยันแล้ว (`email_source: "verified"`) + mock LINE ไม่ส่งอีเมล ยิง 5 สาย (`friend_flag` สลับ true/false) → `email`/`email_source` คงเดิม,
  `line_friend` เป็นหนึ่งในค่าที่ส่ง, `line_friend_checked_at` มีค่า, `name` = ชื่อจาก mock (ไม่มี key หาย)
- AC-362 (LINE-N7, กฎ 23) ☑ #828 unit Vitest (storefront):
  (1) static `src/line-n7-affiliate-headers.test.ts`: `lib/data/affiliate-portal.ts` ไม่มีการประกาศ `authHeaders` (`const`/`function`) และเรียก `getAffiliateAuthHeaders` ≥ 1;
  `lib/data/line-link.ts` ใน `getLineLinkStatus` เรียก `affiliateHeaders(` (ไม่เรียก `getAffiliateAuthHeaders` ตรง); `line-link.test.ts` เดิมผ่านโดยไม่แก้ expectation;
  (2) `generateMetadata` ของ `app/[countryCode]/(main)/line/[[...path]]/page.tsx` และ `.../affiliate/line/[[...path]]/page.tsx`: `{ intent: "link" }` → title ตามกฎ 23, `{}`/`{ intent: "login" }`/`{ intent: ["link","x"] }`
  → title เดิม, `robots.index === false` ทุกกรณี; (3) `pnpm --filter storefront exec eslint --report-unused-disable-directives-severity error src/modules/line/components/line-link/index.tsx` exit 0;
  (4) e2e เดิมที่อ้างหน้า LINE/โปรไฟล์/portal ผ่าน: `e2e/line-*.spec.ts`, `e2e/affiliate-portal*.spec.ts`
- AC-366 (LINE-N8, กฎ 24) ☑ #830 unit Vitest ใหม่ `src/lib/data/line-n8-confirm-recover.test.ts` (mock `medusaFetch`, cookies, `redirect` แบบ `line-signup.test.ts`) — **ล้มบน develop** ก่อน:
  (1)–(3) ทำทั้งเมื่อ confirm ได้ `LINE_EMAIL_VERIFICATION_INVALID` และ `LINE_EMAIL_NOT_ALLOWED` (Q-R61-5 = ก):
  (1) confirm → 400 code นั้น, refresh → token ที่ `actor_id = "cus_1"` → ตั้ง session ด้วย token นั้น, ลบ pending, `redirect` ไปปลายทาง, ไม่เรียก `POST /store/customers`;
  (2) refresh → token ไม่มี `actor_id` แต่มี `user_metadata.email` → `POST /store/customers` ด้วยอีเมลนั้นและ `authorization` = token ใหม่ → สำเร็จ = ลบ pending + `redirect`;
  `POST /store/customers` 500 → state `error` = `LINE_SIGNUP_RETRY_MESSAGE` และ pending ไม่ถูกลบ;
  (3) refresh 401 → `redirect` ไป `line_error=expired`; refresh ได้ token ไม่มีอีเมล / refresh 500 / network → ผลเท่ากับที่ develop แสดงเมื่อ confirm ได้ code นั้น
  (ผ่าน `lineFormErrorOf`, `lib/util/line-form-error.ts:12-18`: INVALID = `fieldErrors.code`, NOT_ALLOWED = state `error` ข้อความ `line-login-messages.ts:46`; กฎ 24c) และเรียก refresh 1 ครั้ง;
  (4) รหัสผิดจริง (INVALID + token ใหม่ไม่มีอีเมล/`actor_id`) → `fieldErrors.code` = `LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_INVALID` (refresh 1 ครั้ง);
  confirm ได้ code อื่น (`LINE_EMAIL_VERIFICATION_EXPIRED`, `LINE_EMAIL_VERIFICATION_LOCKED`, `LINE_LINK_BUSY`) → ไม่เรียก refresh และได้ผลเท่ากับ `lineFormErrorOf` ของ code นั้น (พฤติกรรมเดิม);
  (5) ข้อความ log ไม่มีอีเมล/token ของ fixture; (6) `line-auth.test.ts` และ `line-signup.test.ts` เดิมผ่าน**โดยไม่แก้** (รวมเคส confirm สำเร็จแต่ `signUpWithLine` ล้ม → `LINE_SIGNUP_RETRY_MESSAGE` ที่ `:372-374`)
  และ e2e เดิม `e2e/line-6b-signup.spec.ts` (AC-337) ผ่าน;
  (7) e2e ใหม่ `e2e/line-n8-otp-confirm-recover.spec.ts` (stub LIFF + mock verify แบบ `line-6b-signup.spec.ts`; อ่าน cookie `_line_pending` และ OTP จาก notification ด้วยวิธีเดียวกับไฟล์นั้น):
  LINE ใหม่ไม่มีอีเมล → `line-complete-form` ส่งอีเมล → test เรียก `POST /store/customers/line-email/confirm` ตรงด้วย pending token + OTP (จำลอง confirm สำเร็จแต่สร้าง customer ไม่ได้)
  → กรอก OTP เดิมใน `line-complete-code-input` แล้วกด `line-complete-submit` → ถึง `/th/account` โปรไฟล์แสดงอีเมลนั้น, customer อีเมลนั้น = 1, ไม่มี cookie `_line_pending`
  และไม่มีทั้ง `line-complete-code-input-error` และ `line-complete-submit-error` (กฎ 24b — ล้มบน develop: confirm ซ้ำได้ `LINE_EMAIL_VERIFICATION_INVALID`
  แสดงที่ `line-complete-code-input-error` — ยืนยันด้วยการรันจริง LINE-N8); title ของ step/ข้อความ `expect` ไม่มี token/OTP/อีเมล (spec 07 กฎข้อ 30d4)

### Non-functional (รอบ 61)
- ลำดับ lock ทั้งระบบไม่เปลี่ยน: `auth-link:<actor>:<id>` → `auth-link:<identity>` → `line-email:<HMAC>`; ทางสมัคร (customer — กฎ 22, affiliate — กฎ 21) ถือ `auth-link:<identity>` key เดียว
  ไม่ถือ key อื่นต่อ จึงไม่เกิดวงรอ; ห้ามเรียก `authModule.authenticate("line", …)` ใต้ lock นี้ (กฎ 4a เดิม)
- timeout 5 วิ / อายุ 30 วิ เท่าทางอื่น; lock ของกฎ 22 ต่ออายุเองระหว่าง response (Locking `execute`) และปล่อยเมื่อ response จบ (กฎ 22d)
- ไม่เพิ่ม infra/dependency; log มีแค่ประเภทเหตุ

### Test plan (รอบ 61)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| integration http | `affiliate-line.spec.ts` (+ เดิม `affiliate-auth.spec.ts`) | AC-358 |
| unit backend (static) | `src/__tests__/line-n4-affiliate-key-step.unit.spec.ts` | AC-358 (4) |
| integration http | ใหม่ `line-signup-lock.spec.ts` | AC-359, AC-360 |
| integration http | `line-auth.spec.ts` | AC-361 |
| unit Vitest + eslint | `src/line-n7-affiliate-headers.test.ts`, test `generateMetadata` (ไฟล์ใหม่ข้างหน้า หรือรวมใน `src/line-n7-*.test.ts`) | AC-362 |
| unit Vitest | ใหม่ `src/lib/data/line-n8-confirm-recover.test.ts` (+ unit เดิม `line-auth.test.ts`/`line-signup.test.ts` ไม่แก้) | AC-366 (1)–(6) |
| e2e | ใหม่ `e2e/line-n8-otp-confirm-recover.spec.ts` (+ เดิม `line-6b-signup.spec.ts`) | AC-366 (6), (7) |

integration รันในเครื่องทีละไฟล์ (CLAUDE.md) · test ที่ถือ lock เองใช้ Locking module จาก container ของ `medusaIntegrationTestRunner` (provider เดียวกับ backend ใน test) และปล่อยใน `finally`

### Tasks (รอบ 61)
| Task | งาน | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| LINE-N4 | ☑ #827 `create-affiliate-account` ถือ `auth-link:<identity>` + ตรวจ key ใต้ lock + `setAuthAppMetadataKeyStep` + map busy ที่ route (กฎ 21) | `src/workflows/create-affiliate-account.ts` (รวม `validateAffiliateKeyUnsetStep`), `src/api/affiliate/register/route.ts`, `integration-tests/http/affiliate-line.spec.ts`, ใหม่ `src/__tests__/line-n4-affiliate-key-step.unit.spec.ts` | ~60 + ~150 test | AC-358 | PR เอกสารรอบ 61 | — ∥ |
| LINE-N5 | ☑ #831 `POST /store/customers` ถือ `auth-link:<identity>` ของ identity LINE ด้วย middleware (กฎ 22, ADR-049) | `src/api/store/customers/line-signup-guard.ts`, ใหม่ `integration-tests/http/line-signup-lock.spec.ts` | ~60 + ~200 test | AC-359, AC-360 | LINE-N4 | — |
| LINE-N6 | ☑ #826 integration `POST /auth/<actor>/line` ยิงพร้อมกัน (test อย่างเดียว) | `integration-tests/http/line-auth.spec.ts` | ~150 test | AC-361 | PR เอกสารรอบ 61 | — ∥ |
| LINE-N7 | ☑ #828 storefront hygiene: `getAffiliateAuthHeaders` ใน `affiliate-portal.ts`, `getLineLinkStatus` ใช้ `affiliateHeaders()`, ย้ายคอมเมนต์ CORE-102 ใน `cookies.ts` ไปเหนือ `hasSessionCheckMarker`, ลบ `eslint-disable` ที่ไม่ใช้, ชื่อแท็บ `intent=link` (กฎ 23) | `src/lib/data/{affiliate-portal,line-link,cookies}.ts`, `src/modules/line/components/line-link/index.tsx`, `src/app/[countryCode]/(main)/line/[[...path]]/page.tsx`, `src/app/[countryCode]/(main)/affiliate/line/[[...path]]/page.tsx`, ใหม่ `src/line-n7-*.test.ts` | ~60 + ~120 test | AC-362 | PR เอกสารรอบ 61 | — (ชื่อแท็บตรวจด้วย unit; ไม่มีการเปลี่ยนที่เห็นในหน้า) ∥ |
| LINE-N8 | ☑ #830 OTP ยืนยันแล้วแต่สร้าง customer ล้ม → กดยืนยันซ้ำแล้วกู้ต่อด้วย refresh pending token (กฎ 24, Q-R61-3 = ข) | `apps/storefront/src/lib/data/line-auth.ts` (`confirmLineEmailCode`), ใหม่ `src/lib/data/line-n8-confirm-recover.test.ts`, ใหม่ `e2e/line-n8-otp-confirm-recover.spec.ts` | ~50 + ~250 test | AC-366 | PR เอกสารรอบ 61 | ✓ qa (ลูกค้าเห็นผลเปลี่ยน: จากข้อความ error เป็นเข้าบัญชีได้; evidence `docs/evidence/line-login/LINE-N8/`) ∥ |

- ลำดับ: {LINE-N4, LINE-N6, LINE-N7, LINE-N8} ∥ (และ ∥ OPS-N1 spec 07, FS-N1 spec 03) → LINE-N5 (หลัง LINE-N4 merge; ADR-049 accepted แล้ว)
- ไฟล์ไม่ทับกันระหว่าง task ของรอบ 61 (backend: N4 `create-affiliate-account`/`affiliate/register`, N5 `line-signup-guard.ts`, N6 `line-auth.spec.ts`; storefront: N7 `lib/data/{affiliate-portal,line-link,cookies}.ts`, หน้า LINE,
  `line-link/index.tsx`, N8 `lib/data/line-auth.ts` + e2e ไฟล์ใหม่ของตัวเอง (N7 ไม่แตะทั้งสอง และไม่แก้ `line-6b-signup.spec.ts` — ถ้า N7 ต้องแตะ `line-auth.ts` ให้ตัวที่ merge ทีหลัง sync) — OPS-N1 แตะแค่ `e2e/support/fixtures.ts`, FS-N1 แตะ `store-hits` + `flash-sale-fs14.spec.ts`) ยกเว้นการติ๊ก AC/แถวใน spec นี้ (sync เก็บทุกฝั่ง)
- `src/api/middlewares.ts` ไม่ต้องแก้ (N5 เพิ่ม middleware ใน array ของ `line-signup-guard.ts` ที่ลงทะเบียนอยู่แล้ว)
- integration หนัก: N4/N5/N6 รันในเครื่องทีละไฟล์; AC-360 วนรอบ 10 ครั้ง (~30 วิ)
- รอบถัดไป/หลังกลุ่ม B (ไม่ใช่ task รอบนี้): กลุ่ม C ย้าย `lock-busy.ts`/`mapLockFailure`/schema ไปที่กลาง (ผู้ใช้หลัง N4 = 4 ที่) + integration `AFFILIATE_EMAIL_EXISTS`

### Open questions (รอบ 61)
none — คำตัดสิน owner 2026-12-14: ~~Q-R61-2~~ = (ก) ไม่แก้ (คงใน backlog) · ~~Q-R61-3~~ = (ข) → LINE-N8 กฎ 24 · ~~Q-R61-4~~ = (ก) → ADR-049 accepted, LINE-N5 · ~~Q-R61-5~~ = (ก) → กฎ 24 กู้ทั้ง INVALID และ NOT_ALLOWED (คำถามเดิมด้านล่าง)
- ~~**Q-R61-2**~~ (กลุ่ม E — qa #817; ลูกค้าเห็น) สมัครด้วย LINE เปิดสองแท็บพร้อมกัน แท็บที่สองได้ `line_error=failed` (ข้อมูลถูก ไม่มีบัญชีซ้ำ):
  (ก) **[แนะนำ]** ไม่แก้ — เกิดเฉพาะเปิดสองแท็บพร้อมกันตอนสมัครครั้งแรก, ข้อมูลถูก, ลูกค้ากด "ลองใหม่"/ล็อกอิน LINE อีกครั้งแล้วเข้าบัญชีได้;
  (ข) แท็บที่สองเมื่อสร้างไม่สำเร็จ ให้ refresh token ของ pending ก่อน — ถ้า identity มี customer แล้วเข้า session ต่อเลย (storefront `lib/data/line-auth.ts` + e2e; ~150 LOC);
  (ค) คงพฤติกรรมแต่เปลี่ยนข้อความเป็น "บัญชีถูกสร้างแล้วในอีกหน้าต่าง กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง" (ต้องแยก error ของกรณีนี้ออกจาก `failed` — builder ยืนยัน status/ข้อความจริงก่อน)
- ~~**Q-R61-3**~~ (กลุ่ม E; ลูกค้าเห็น) ยืนยัน OTP แล้วสร้าง customer ล้ม 5xx → กดยืนยันซ้ำได้ `LINE_EMAIL_NOT_ALLOWED` (ทางกู้ตอนนี้ = ล็อกอิน LINE ใหม่ ข้อความแก้แล้ว):
  (ก) ไม่แก้ (5xx ตอนสร้าง customer เกิดยาก);
  (ข) **[แนะนำ]** storefront: ขั้นรหัสของ `line/complete` เมื่อ confirm ได้ `LINE_EMAIL_NOT_ALLOWED` ให้ลองสร้าง customer ด้วย pending token ต่อ (identity มีอีเมลที่ยืนยันแล้ว — ไม่ต้องกรอกรหัสใหม่) — ไม่แตะ backend;
  (ค) backend: confirm idempotent — แถวที่ verified แล้วของผู้เรียกเดียวกันภายในอายุ OTP ตอบ 200 `{ email }` ซ้ำได้ (แก้กฎ 7a/7c + AC-346 (3))
- ~~**Q-R61-4**~~ (block LINE-N5) ยอมรับ ADR-049 ไหม: (ก) **[แนะนำ]** ตัวเลือก 1 — middleware ถือ lock รอบ route ของ Medusa เฉพาะ identity LINE; (ข) ตัวเลือก 2 — override route `POST /store/customers`; (ค) ตัวเลือก 4 — ไม่ทำ (ตัด LINE-N5)
  (ตัวเลือก 3 ใช้ไม่ได้ — ADR-049)
- ~~**Q-R61-5**~~ (LINE-N8 พบระหว่าง build 2026-12-14) กฎ 24 สันนิษฐานว่ากดยืนยันซ้ำได้ `LINE_EMAIL_NOT_ALLOWED` แต่ backend จริงตอบ `LINE_EMAIL_VERIFICATION_INVALID` (กฎ 7c "ใช้แล้ว → INVALID",
  AC-346 (3); `findActiveLineEmailVerificationStep` ตอบ INVALID ก่อนถึงกฎ 7a): (ก) storefront อย่างเดียว — กู้เมื่อได้ INVALID ด้วย (refresh เพิ่ม 1 ครั้งต่อการกรอกรหัสผิด) แก้กฎ 24/24d + AC-366;
  (ข) backend ตรวจกฎ 7a ก่อนหาแถว OTP (ขัดกฎ 7c/AC-346 (3)); (ค) กู้ที่ `requestLineEmailCode` ด้วย — owner 2026-12-14 = **(ก)**

## Follow-up รอบ 62 (owner อนุมัติ 2026-12-15 — backlog "ปิดรอบ 61")
Status: done (ปิดรอบ 62 2026-12-15 — ☑ LINE-N9 #836, LINE-N10 #838, LINE-N11 #837; N10/N11 merge ใน train #840; เอกสาร #835) · ตรวจบน develop `0fc0b9dc` · เลขกฎต่อจากกฎ 24 · AC-367–370 · ไม่มี ADR ใหม่ (ไม่มีทางเลือกเชิงสถาปัตยกรรม — ทำตามแบบกฎ 24/ADR-049 เดิม)
Goal (owner's words — ผ่าน session หลัก 2026-12-15): รอบ 62 จาก backlog "ปิดรอบ 61" — A. portal ทางเดียวกับ LINE-N8, C. LINE-N9 unit ของ middleware lock สมัคร customer,
D(2) ฟอร์ม `line/complete` ที่ 1280px เยื้องขวา — D(1) FS-N2 อยู่ใน spec 03 หัวข้อ "Follow-up รอบ 62"
Out of scope: กลุ่ม C (ย้าย helper line-email, `mapLockFailure` ซ้ำ, integration `AFFILIATE_EMAIL_EXISTS`, รวม decode JWT `actorIdFromToken`/`lineIdentityFromToken`) — owner ให้ทำหลัง smoke test LINE;
backend ทุกไฟล์ (LINE-N9 เป็น test อย่างเดียว); portal: refresh หลังยืนยัน OTP **สำเร็จ**แล้วล้ม (`token_refresh_failed` → `line_error=failed` คงเดิม — ล็อกอิน LINE ใหม่ได้ identity ที่มีอีเมลแล้วไปขั้นชื่อ + รหัสแนะนำ);
กดยืนยัน OTP พร้อมกันสองครั้ง (review #830 — คงใน backlog); ตำแหน่งฟอร์มของ portal (ตรงกลางหน้าอยู่แล้ว — LINE-N11 แค่กันถอย);
portal reload ที่ขั้นอีเมลแล้วกด "ขอรหัสใหม่" ได้ `LINE_EMAIL_NOT_ALLOWED` (กฎ 7a) — **ไม่อยู่ในทางกู้ของกฎ 25** (25a กู้เฉพาะตอนกดยืนยัน OTP; ทางออก = ล็อกอิน LINE ใหม่ — สอดคล้อง Q-R61-5 ที่กู้เฉพาะ confirm; review #835 nit 1)

### สิ่งที่พบจากโค้ด (planner — develop `0fc0b9dc`)
- portal **ไม่ได้**สร้าง affiliate ตอนยืนยัน OTP (ต่างจากร้าน): `confirmAffiliateLineEmailCode` (`lib/data/affiliate-portal.ts:407-432`) ยืนยัน → refresh → pending ใหม่ → กลับ `affiliate/line/complete`
  ซึ่งเลือกขั้นจากอีเมลใน pending token (`app/.../affiliate/line/complete/page.tsx:38-46`) → ขั้นชื่อ + รหัสแนะนำ (`registerAffiliateWithLine` `:435-469`) จึงมีสองจุดที่ "สำเร็จแล้วแต่ response หาย" ทำให้ค้าง:
  - (P1) ขั้นรหัส: confirm สำเร็จฝั่ง backend แต่ storefront ได้ error (network/timeout) → กดยืนยันซ้ำได้ 400 `LINE_EMAIL_VERIFICATION_INVALID` (OTP ใช้แล้ว — กฎ 7c) ที่ช่องรหัส;
    reload ยังเป็นขั้นอีเมล (pending token เดิมไม่มีอีเมล) และขอรหัสใหม่ได้ `LINE_EMAIL_NOT_ALLOWED` (กฎ 7a) — ทางออกเดียวคือล็อกอิน LINE ใหม่
  - (P2) ขั้นชื่อ + รหัสแนะนำ: `/affiliate/register` สำเร็จแต่ response หาย → กดซ้ำได้ 400 `invalid_data` **ไม่มี code** ข้อความ "Request already authenticated as an affiliate."
    (`validateAffiliateKeyUnsetStep` — กฎ 21a; route guard `:14-19` ไม่ทำงานเพราะ pending token ไม่มี `actor_id`) → storefront ตกกิ่ง generic `:453-455`
    "สมัครไม่สำเร็จ รหัสแนะนำนี้อาจถูกใช้แล้ว…" (ผิดความจริง — สมัครแล้ว)
  - `/affiliate/register` ที่ล้ม 5xx ก่อนสร้าง (ไม่สำเร็จจริง) กดซ้ำได้อยู่แล้ว — backend อ่านอีเมลจาก DB (กฎ 9)
- token ที่ refresh ของ actor `affiliate` มี `actor_id` เมื่อ identity มี `app_metadata.affiliate_id` (route refresh ของ Medusa ออก token จาก identity ใน DB — แบบกฎ 24); portal ตรวจ affiliate ด้วย
  `GET /affiliate/me` อยู่แล้ว (`loginAffiliateWithLine` `:346-358`) จึง**ไม่ต้อง decode JWT เพิ่ม** (การรวม decode เป็นกลุ่ม C)
- unit เดิม `affiliate-line.test.ts` mock `medusaFetch` แบบ `mockRejectedValueOnce` → call ถัดไป (refresh ใหม่) ได้ `undefined` → ผลของ refresh ที่ไม่มี `token` เป็น string ต้องนับเป็น "refresh ล้ม" (กฎ 25c)
- ร้าน `account/line/complete` อยู่ใน slot `@login` ของ `account/layout.tsx` → `AccountLayout` (`modules/account/templates/account-layout.tsx:20`) เป็น grid `small:grid-cols-[240px_1fr]`
  ที่คอลัมน์ซ้ายว่างเมื่อไม่มี session; หน้า complete ใช้ `w-full flex justify-center px-8 py-12` → ฟอร์มอยู่กลางคอลัมน์ขวา (ที่ 1280 กลางฟอร์ม ≈ x 760 vs กลางจอ 640 — ภาพ
  `docs/evidence/line-login/LINE-N8/03-ac366-code-step-desktop1280.png`) ส่วนหน้า login ใน slot เดียวกัน (`login-template.tsx:63` `w-full flex flex-col items-start px-8 py-8`) วางฟอร์มชิดซ้ายของคอลัมน์ขวา
  (กลางฟอร์ม ≈ 616 ใกล้กลางจอ) · portal `affiliate/line/complete` อยู่ใต้ `affiliate/layout.tsx` ที่ไม่มี grid → ฟอร์มอยู่กลางจอ (ไม่เยื้อง — อ่านจากโค้ด; LINE-N11 วัดยืนยัน)
- `lockLineSignup` (`api/store/customers/line-signup-guard.ts:53-87`) ตรงกับกฎ 22 ตามที่อ่าน — ยังไม่มี unit (LINE-N9)
- คอมเมนต์ที่ backlog ระบุว่าอ้าง `LINE_EMAIL_NOT_ALLOWED` ผิด (`line-login-messages.ts:64`, `line-auth.test.ts:372`) **แก้แล้วบน develop** (อ้าง `LINE_EMAIL_VERIFICATION_INVALID`) — ไม่มี task

### What Medusa already gives us (รอบ 62)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| token ที่มีข้อมูล identity ล่าสุด (portal) | `POST /auth/token/refresh` (actor `affiliate`) | use as-is — แบบกฎ 24 |
| ตรวจว่า token เป็น affiliate แล้ว | — (route ของเรา `GET /affiliate/me` — spec 05) | use as-is (ทางเดียวกับ `loginAffiliateWithLine`) |
| layout หน้า login/บัญชี | `AccountLayout`/`LoginTemplate` ของ Next.js Starter | use as-is — หน้า complete ใช้ class ราก**เดียวกับ** `LoginTemplate` (ไม่แก้ layout ที่ใช้ร่วม) |
| ทดสอบ middleware | jest + mock (ไม่มีของ Medusa สำหรับ unit middleware) | custom test เท่านั้น |

### Data model / Workflows / API routes / Admin UI
none — storefront + test อย่างเดียว; error/route เดิมทั้งหมด

### Business rules (รอบ 62)
25. (LINE-N10 — portal ทางเดียวกับกฎ 24; storefront อย่างเดียว `lib/data/affiliate-portal.ts`)
    - 25a ขั้นรหัส (`confirmAffiliateLineEmailCode`): confirm ตอบ 400 `invalid_data` code `LINE_EMAIL_VERIFICATION_INVALID` หรือ `LINE_EMAIL_NOT_ALLOWED` → `POST /auth/token/refresh`
      ด้วย pending token ของ affiliate **ครั้งเดียว** แล้วตัดสินตาม 25c ข้อ (1) → (2) → (3)
    - 25b ขั้นชื่อ + รหัสแนะนำ (`registerAffiliateWithLine`): `/affiliate/register` ล้มด้วย 400 `invalid_data` ที่ `lineErrorCode` = null และไม่ใช่คำสงวน (`isAffiliateReservedCodeError`) หรืออีเมลซ้ำ
      (`isAffiliateEmailExistsError`) — คือกิ่งที่ develop แสดงข้อความ generic (รวม P2) → refresh ครั้งเดียว แล้วตัดสินตาม 25c ข้อ (1) และ (3) เท่านั้น (ไม่ใช้ข้อ 2 — อยู่ขั้นชื่อแล้ว);
      ไม่เทียบข้อความ "Request already authenticated…" (เป็น error ของเราที่ไม่มี code — ไม่เพิ่มรายการ `UNCODED_MEDUSA_ERRORS` ซึ่งไว้สำหรับ Medusa core ตาม ADR-028)
    - 25c ตัดสินผลจาก token ใหม่: (1) `GET /affiliate/me` ด้วย token ใหม่ 200 → `setSession(token ใหม่)` → ลบ pending ของ affiliate → redirect ปลายทาง (`lineLoginDestination` + `return_to` ของฟอร์ม);
      (2) `/affiliate/me` ตอบ 401 และ `lineIdentityFromToken(token ใหม่).email` มีค่า → `setLinePendingToken(token ใหม่, "affiliate")` → redirect `completePath` (ขั้นชื่อ + รหัสแนะนำ — เท่ากับทางสำเร็จเดิม;
      ไม่ตั้ง session); (3) refresh ตอบ 401 → `expireLineSignup(cc)` (`line_error=expired`); refresh ล้มแบบอื่น/network/ผลไม่มี `token` เป็น string ไม่ว่าง, `/affiliate/me` ล้มที่ไม่ใช่ 401,
      หรือไม่ผ่าน (1)/(2) → ผลเดิมของ error ต้นทาง (25a: `lineFormError` ของ code นั้น — INVALID ที่ช่องรหัส, NOT_ALLOWED ระดับฟอร์ม; 25b: `{ error: <ข้อความ generic เดิม>, values }`) ไม่วน
      — หมายเหตุ 2026-12-22 (หลัง KYC-6c2 ของ spec 13 บน `feature/xendit-payout`): ข้อ (1) redirect ปลายทาง portal แล้ว guard กฎ 19 ของ spec 13 พาไป `/affiliate/profile?payee=required`
      (notice `affiliate-payee-required`) เพราะยังไม่มีเอกสาร — ไฟล์ที่ผู้ใช้เลือกไว้ในฟอร์มสมัครหาย ต้องเลือกใหม่ที่หน้าโปรไฟล์ (พฤติกรรมปัจจุบันของ e2e `line-n10-portal-otp-recover.spec.ts`);
      — **ตั้งแต่ LINE-N12 (#957, กฎ 27, Q-R63-1 = ก):** ข้อ (1) ของกิ่ง 25b ไม่ redirect แล้ว — ตั้ง session แล้วคืน `{ registered: true }` ให้ฟอร์มอัปเอกสารที่เลือกไว้ต่อ (ถึง portal เหมือนสมัครสำเร็จรอบแรก); ข้อ (1) ของกิ่ง 25a ยัง redirect ปลายทางเดิม
    - 25d error อื่นทำแบบเดิมไม่ refresh: confirm code อื่น (`…_EXPIRED`, `…_LOCKED`, `LINE_LINK_BUSY`, 401) · register 401, คำสงวน, อีเมลซ้ำ, error ที่มี code ของ LINE, status อื่นที่ไม่ใช่ 400;
      log เฉพาะประเภทเหตุ `otp_confirm_recovered`/`otp_confirm_recover_failed` (25a) และ `affiliate_register_recovered`/`affiliate_register_recover_failed` (25b) — ไม่มีอีเมล/token (กฎ 6)
    - 25e helper กู้ต่อเป็นฟังก์ชันที่ไม่ export ในไฟล์เดียวกัน (ผู้ใช้ 2 ที่ในไฟล์นี้); ไม่ decode JWT เพื่อหา `actor_id` (ใช้ `/affiliate/me`); ไม่แตะ `lib/data/line-auth.ts`
26. (LINE-N11 — qa #830) หน้า `account/line/complete` ของร้าน (`app/[countryCode]/(main)/account/@login/line/complete/page.tsx`) ใช้ class รากเดียวกับ `LoginTemplate`
    (`w-full flex flex-col items-start px-8 py-8`) → ฟอร์ม `line-complete-form` อยู่ตำแหน่งเดียวกับฟอร์ม login (`login-page`) ทุกความกว้าง — ผู้ใช้มาจากหน้า login/หน้า LINE จึงไม่กระโดดซ้ายขวา;
    ไม่แก้ `AccountLayout`/`LoginTemplate` (ใช้ร่วมกับหน้าบัญชี/หน้า login — กระทบ e2e layout หลายไฟล์) และไม่สร้าง component ใหม่ (ผู้ใช้ที่เดียว) · portal ไม่เปลี่ยน
    (เหตุผลที่ไม่เลือก "กลางจอ": ต้องดึงหน้าออกจาก grid ของ `AccountLayout` — แก้ layout ร่วมหรือใช้ margin ติดลบผูกกับ 240px)

### Acceptance criteria (รอบ 62)
- AC-367 (LINE-N9, กฎ 22) ☑ #836 unit backend ใหม่ `apps/backend/src/api/store/customers/__tests__/line-signup-guard.unit.spec.ts` (test อย่างเดียว — ถ้าพบพฤติกรรมไม่ตรงกฎ 22 ให้หยุดและรายงาน planner
  ไม่แก้ `line-signup-guard.ts` ใน PR นี้) · `req.scope.resolve` mock คืน Auth (`retrieveAuthIdentity`), Locking (`execute` ที่ test คุมเอง), logger; `res` = `EventEmitter` ที่มี `destroyed`/`writableFinished`;
  ผ่าน `guardLineSignupEmail` ของจริงก่อน `lockLineSignup` (WeakMap เดียวกัน):
  (1) identity emailpass อย่างเดียว / ไม่มี `auth_identity_id` → `next()` 1 ครั้งไม่มีอาร์กิวเมนต์ และไม่เรียก `execute`;
  (2) identity LINE มีอีเมล → `execute` ถูกเรียกด้วย key `auth-link:<id>` และ `{ timeout: 5, expire: 30 }`; job เรียก `next()` 1 ครั้ง; promise ของ job ยังไม่ settle จนกว่า `res` emit `finish` — และกรณีแยก emit `close` ก่อน
    `finish` (client ตัดหลังส่งต่อ) → settle ครั้งเดียว ไม่ throw; promise ที่ middleware คืน resolve;
  (3) (กฎ 22c ก่อน `next()`) `execute` reject โดยไม่เรียก job ด้วย `Error("Timed-out acquiring lock.")` → `next` 1 ครั้งด้วย error `type` `invalid_data` code `LINE_LINK_BUSY` + logger.warn `[line-signup] lock_timeout`;
    ด้วย `Error("Failed to acquire lock for key auth-link:x")` → เหมือนกันแต่ log `lock_unavailable`; ด้วย `Error("boom")` → `next` 1 ครั้งด้วย error object เดิม (ทาง 500 ตามกฎ 22c);
  (4) (กฎ 22c หลัง `next()`) `execute` เรียก job (job เรียก `next()`) แล้ว reject (จำลอง renewal abort) → promise ที่ middleware คืน **resolve** (ไม่ reject), `next` ถูกเรียกรวม 1 ครั้ง (จาก job, ไม่มีอาร์กิวเมนต์),
    logger.warn `[line-signup] signup_lock_lost` และไม่มี log ที่มีอีเมล/token ของ fixture;
  (5) (กฎ 22d) client ตัดระหว่างรอ lock: `res.destroyed = true` (และกรณีแยก `writableFinished = true`) ก่อน `execute` เรียก job → job resolve ทันที, **ไม่เรียก `next`**, middleware resolve;
  (6) guard 7d: identity LINE ไม่มีอีเมล → `next` ด้วย code `LINE_EMAIL_NOT_VERIFIED` และ `lockLineSignup` ต่อจากนั้นไม่เรียก `execute` (กฎ 22b)
- AC-368 (LINE-N10, กฎ 25) ☑ #838 unit Vitest ใหม่ `apps/storefront/src/lib/data/line-n10-portal-recover.test.ts` (mock แบบ `affiliate-line.test.ts`: `medusaFetch`, `sdk.client.fetch` ของ `/affiliate/me`, cookies, `redirect`) — **ล้มบน develop** ก่อน:
  (1) ทั้ง confirm ได้ `LINE_EMAIL_VERIFICATION_INVALID` และ `LINE_EMAIL_NOT_ALLOWED`: refresh → `{ token: fresh }` + `/affiliate/me` 200 → `_affiliate_jwt` = fresh, ลบ pending (`"affiliate"`), `redirect` `/th/affiliate`
    (และปลายทางตาม `return_to` ที่ปลอดภัยเมื่อส่งมา), ไม่เรียก `/affiliate/register`;
  (2) refresh → fresh ที่ `user_metadata.email` มีค่า + `/affiliate/me` 401 → `setLinePendingToken(fresh, "affiliate")`, `redirect` `/th/affiliate/line/complete` (คง `return_to`), ไม่ตั้ง `_affiliate_jwt`, ไม่ลบ pending;
  (3) refresh 401 → `redirect` `/th/affiliate/login?line_error=expired` + ลบ pending; refresh 500 / network / resolve เป็น `undefined` / fresh ไม่มีอีเมลและ `/affiliate/me` 401 / `/affiliate/me` 500 →
    ผลเท่ากับ develop ของ code นั้น (INVALID = `{ state: "invalid", fieldErrors: { code: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_VERIFICATION_INVALID } }`, NOT_ALLOWED = `{ state: "error", error: LINE_EMAIL_ERROR_MESSAGES.LINE_EMAIL_NOT_ALLOWED }`)
    และ refresh ถูกเรียก 1 ครั้ง;
  (4) confirm ได้ `LINE_EMAIL_VERIFICATION_EXPIRED`/`_LOCKED`/`LINE_LINK_BUSY` → ไม่เรียก refresh ผลเท่า develop;
  (5) register: `/affiliate/register` 400 `invalid_data` ไม่มี code ข้อความ "Request already authenticated as an affiliate." → refresh → `/affiliate/me` 200 → `_affiliate_jwt` = fresh, ลบ pending, `redirect` ปลายทาง;
    `/affiliate/me` 401 หรือ refresh ล้ม → `{ error: <ข้อความ generic เดิม>, values }` และ refresh 1 ครั้ง; "Affiliate with code: …" (รหัสซ้ำ) + `/affiliate/me` 401 → ข้อความ generic เดิม;
    register 401 / `AFFILIATE_CODE_RESERVED` / อีเมลซ้ำทั้งสองแบบ / `LINE_EMAIL_NOT_VERIFIED` → ไม่เรียก refresh ผลเท่า develop;
  (6) `console.warn` ทุกครั้งไม่มีอีเมล/token ของ fixture; (7) `affiliate-line.test.ts` และ `line-n8-confirm-recover.test.ts` เดิมผ่าน**โดยไม่แก้**
- AC-369 (LINE-N10, กฎ 25) ☑ #838 e2e ใหม่ `apps/storefront/e2e/line-n10-portal-otp-recover.spec.ts` (stub LIFF + mock verify แบบ `line-8a-portal.spec.ts`; อ่าน cookie `_line_affiliate_pending` และ OTP จาก notification
  ด้วยวิธีเดียวกับ `line-n8-otp-confirm-recover.spec.ts`):
  (a) LINE ใหม่ไม่มีอีเมล → `/th/affiliate/line` → `affiliate-line-complete-form` ส่งอีเมล → test เรียก `POST /affiliate/line-email/confirm` ตรงด้วย pending token + OTP (จำลอง response หาย)
  → กรอก OTP เดิมใน `line-complete-code-input` แล้วกด `line-complete-submit` → เห็น `affiliate-line-register-form` และ `affiliate-line-complete-email` = อีเมลนั้น ไม่มี `line-complete-code-input-error`/`line-complete-submit-error`
  (ล้มบน develop: ได้ `line-complete-code-input-error`);
  (b) ต่อจาก (a): test เรียก `POST /affiliate/register` ตรงด้วย pending token ปัจจุบัน (อ่าน cookie ใหม่) + ชื่อ/รหัส → 200 (จำลอง response หาย) → กรอก `affiliate-line-complete-name`/`affiliate-line-complete-code`
  แล้วกด `affiliate-line-complete-submit` → ถึง `/th/affiliate` เห็น `affiliate-header-name`, ไม่มี `affiliate-line-complete-error`, affiliate อีเมลนั้น = 1 แถว (admin API ผ่าน `adminHeaders`), ไม่มี cookie `_line_affiliate_pending`
  (ล้มบน develop: `affiliate-line-complete-error`); 375px และ 1280px; title ของ step/ข้อความ `expect` ไม่มี token/OTP/อีเมล (spec 07 กฎข้อ 30d4);
  (หมายเหตุ 2026-12-22: หลัง KYC-6c2 ของ spec 13 ปลายทางของ (b) คือ `/th/affiliate/profile?payee=required` + `affiliate-payee-required` + `affiliate-header-name` แทน `/th/affiliate`
  — e2e ปรับแล้วใน KYC-6c2; **ตั้งแต่ LINE-N12 (#957) ปลายทางกลับเป็น `/th/affiliate` (`affiliate-portal-page`) และเอกสารที่เลือกไว้ถูกอัป — ดู AC-459**)
  (c) e2e เดิม `e2e/line-8a-portal.spec.ts` ผ่าน
- AC-370 (LINE-N11, กฎ 26) ☑ #837 e2e ใหม่ `apps/storefront/e2e/line-n11-complete-layout.spec.ts` (ตั้ง cookie `_line_pending`/`_line_affiliate_pending` ค่าใดก็ได้ด้วย `context.addCookies` — หน้าเช็กแค่มี cookie
  และเลือกขั้นจากอีเมลใน token: ค่าที่ไม่ใช่ JWT = ขั้นอีเมล) ที่ 1280px และ 375px:
  (1) `boundingBox().x` ของ `line-complete-form` บน `/th/account/line/complete` ต่างจาก `login-page` บน `/th/account` (ไม่มี session) ≤ 1px และความกว้างเท่ากัน ≤ 1px (ล้มบน develop ที่ 1280);
  (2) `/th/affiliate/line/complete`: กลางของ `affiliate-line-complete-form` ห่างจากกลาง `document.documentElement.clientWidth` ≤ 1px ที่ 1280 (กันถอย — ผ่านบน develop);
  (3) ทั้งสองหน้าไม่มี scroll แนวนอน (`scrollWidth ≤ clientWidth`); (4) e2e เดิมที่อ้างหน้านี้ผ่าน: `e2e/line-6b-signup.spec.ts`, `e2e/line-n8-otp-confirm-recover.spec.ts`, `e2e/line-6c-liff-state.spec.ts`

### Non-functional (รอบ 62)
- LINE-N10 เพิ่ม request ต่อการกดที่ล้มในกิ่ง 25a/25b สูงสุด 2 ครั้ง (refresh + `/affiliate/me`) — ไม่วนซ้ำ; ไม่มี lock/infra ใหม่; backend ยังตัดสินสิทธิ์เอง (`/affiliate/register` อ่าน identity ใต้ lock — กฎ 21)
- log มีแค่ประเภทเหตุ (กฎ 6)

### Test plan (รอบ 62)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit backend | ใหม่ `src/api/store/customers/__tests__/line-signup-guard.unit.spec.ts` | AC-367 |
| unit Vitest | ใหม่ `src/lib/data/line-n10-portal-recover.test.ts` (+ เดิม `affiliate-line.test.ts`, `line-n8-confirm-recover.test.ts` ไม่แก้) | AC-368 |
| e2e | ใหม่ `e2e/line-n10-portal-otp-recover.spec.ts` (+ เดิม `line-8a-portal.spec.ts`) | AC-369 |
| e2e | ใหม่ `e2e/line-n11-complete-layout.spec.ts` (+ เดิม `line-6b-signup`, `line-n8-otp-confirm-recover`, `line-6c-liff-state`) | AC-370 |

### Tasks (รอบ 62)
| Task | งาน | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| LINE-N9 | ☑ #836 unit ของ `lockLineSignup`/`guardLineSignupEmail` (test อย่างเดียว — กฎ 22) | ใหม่ `apps/backend/src/api/store/customers/__tests__/line-signup-guard.unit.spec.ts` | ~200 test | AC-367 | PR เอกสารรอบ 62 | — ∥ |
| LINE-N10 | ☑ #838 portal กู้ต่อเมื่อกดยืนยัน OTP/สมัครซ้ำหลังสำเร็จแต่ response หาย (กฎ 25) | `apps/storefront/src/lib/data/affiliate-portal.ts` (`confirmAffiliateLineEmailCode`, `registerAffiliateWithLine` + helper ในไฟล์), ใหม่ `src/lib/data/line-n10-portal-recover.test.ts`, ใหม่ `e2e/line-n10-portal-otp-recover.spec.ts` | ~70 + ~320 test | AC-368, AC-369 | PR เอกสารรอบ 62 | ✓ qa (ลูกค้าเห็นผลเปลี่ยน: จาก error เป็นเข้าขั้นถัดไป/เข้า portal; evidence `docs/evidence/line-login/LINE-N10/`) ∥ |
| LINE-N11 | ☑ #837 หน้า `account/line/complete` วางฟอร์มตำแหน่งเดียวกับฟอร์ม login (กฎ 26) | `apps/storefront/src/app/[countryCode]/(main)/account/@login/line/complete/page.tsx`, ใหม่ `e2e/line-n11-complete-layout.spec.ts` | ~5 + ~90 test | AC-370 | PR เอกสารรอบ 62 | ✓ qa (375/1280 ร้าน + portal; evidence `docs/evidence/line-login/LINE-N11/`) ∥ |

- ลำดับ: ทั้งสามตัว ∥ กัน และ ∥ FS-N2 (spec 03) — ไฟล์โค้ด/test ไม่ทับกัน (N9 backend test ไฟล์ใหม่; N10 `affiliate-portal.ts` + ไฟล์ใหม่; N11 `account/@login/line/complete/page.tsx` + ไฟล์ใหม่;
  FS-N2 `store-hits/index.tsx` + ไฟล์ใหม่); ไฟล์ร่วมมีแค่การติ๊ก AC/แถวใน spec นี้ (AC-367–370 ติดกัน — sync เก็บทุกฝั่ง)
- N10 ไม่แก้ `line-8a-portal.spec.ts`/`affiliate-line.test.ts`; N11 ไม่แก้ `line-6b-signup.spec.ts` (ถ้าต้องแก้ ให้ระบุใน PR และตัวที่ merge ทีหลัง sync)
- ก่อน push: N10 รัน `e2e/line-8a-portal.spec.ts`, `e2e/line-8b-portal-profile-link.spec.ts` + ไฟล์ใหม่; N11 รัน spec ที่อ้าง `/account/line/complete` และ `login-page` ที่ 1280 (grep `e2e/`)

### Open questions (รอบ 62)
none — ตัดสินโดย planner (owner เปลี่ยนได้ก่อน merge): กฎ 25b กู้ขั้นสมัครด้วย (จุด P2 คือ "สมัคร affiliate ล้มแล้วกดซ้ำ" ตามถ้อยคำ backlog); กฎ 26 ตำแหน่ง = แนวเดียวกับฟอร์ม login

## Follow-up r63 (owner อนุมัติรายการ 2026-12-22 — บน `feature/xendit-payout`)
Status: done (LINE-N12 ☑ #957 — Q-R63-1 = ก owner 2026-12-22) · base `feature/xendit-payout` (ไม่ใช่ develop — ขึ้นกับ KYC-6b1/6c1/6c2 ของ spec 13 ที่ยังไม่อยู่ใน develop) · ไม่ใช่ประตูก่อน merge develop/go-live · เลขกฎต่อจากกฎ 26 · AC-459
Goal (owner's words — ผ่าน session หลัก 2026-12-22): ทางกู้ต่อการสมัคร affiliate ด้วย LINE เมื่อ response หาย ตอนนี้พาไปอัปเอกสารซ้ำที่หน้าโปรไฟล์ → ให้อัปต่อด้วยไฟล์ที่เลือกไว้ หรืออย่างน้อยแสดง notice `affiliate-payee-document-retry`
Out of scope: ทางกู้ 25a (ขั้นรหัส — ผู้ใช้ยังไม่เห็นฟอร์มสมัคร จึงไม่มีไฟล์ที่เลือกไว้; คงเดิม: portal → guard → โปรไฟล์); หน้าสมัคร emailpass (ไม่มีทางกู้แบบ 25); backend ทุกไฟล์

### สิ่งที่พบจากโค้ด (planner — `feature/xendit-payout` 99f1303f)
- `registerAffiliateWithLine` (`lib/data/affiliate-portal.ts:726-768`) สำเร็จ → `setSession` + ลบ pending + `markDocumentsPending()` → คืน `{ registered: true }` → `register-upload.tsx` (KYC-6c1)
  อัปไฟล์ที่เลือกไว้ทีละใบ → `finishAffiliateRegistration` (ครบ = ปลายทาง, ใบใดล้ม = `/affiliate/profile?documents=retry`)
- กิ่ง 25b (`:750-752`) เรียก `recoverAffiliateLineSignup(..., "affiliate_register")` ซึ่งข้อ (1) `setSession` แล้ว `redirect(destination)` (`:819-821`) → ข้ามขั้นอัปเอกสาร → guard กฎ 19 ของ spec 13 พาไป
  `/affiliate/profile?payee=required` → ผู้ใช้ต้องเลือกไฟล์ใหม่ (e2e `line-n10-portal-otp-recover.spec.ts:115-131` ล็อกพฤติกรรมนี้)
- response ที่หายทำให้ browser ไม่ได้ Set-Cookie ของรอบแรก → pending ยังอยู่ กดซ้ำจึงเข้ากิ่ง 25b ได้; รอบแรกที่ response หายยังไม่ได้อัปเอกสาร (อัปหลังได้ `{ registered: true }` เท่านั้น)

### What Medusa already gives us (r63)
| Need | Medusa provides | Use as-is / extend / custom |
|---|---|---|
| token ใหม่จาก identity | `POST /auth/token/refresh` | use as-is (เดิมกฎ 25) |
| อัปเอกสารหลังสมัคร | — (ของเรา: `register-upload.tsx` + `uploadAffiliatePayeeDocument` — KYC-6c1) | use as-is — ใช้ทางเดิมของการสมัครสำเร็จ |

### Data model / Workflows / API routes / Admin UI
none — storefront อย่างเดียว (`lib/data/affiliate-portal.ts`)

### Business rules (r63)
27. (LINE-N12 — Q-R63-1 = ก, owner 2026-12-22) กิ่ง 25b ที่กู้สำเร็จตาม 25c ข้อ (1) **ไม่ redirect** แต่ทำเหมือนสมัครสำเร็จรอบแรก:
    `setSession(token ใหม่)` → ลบ pending ของ affiliate → `markDocumentsPending()` → คืน `{ registered: true }` ให้ `register-upload.tsx` อัปไฟล์ที่ผู้ใช้เลือกไว้แล้วปิดขั้นด้วย `finishAffiliateRegistration`
    (ครบ = ปลายทาง `return_to` เดิม; ใบใดล้ม = `/affiliate/profile?documents=retry`); log `affiliate_register_recovered` เดิม · 25a ข้อ (1) และ 25c ข้อ (2)(3) ไม่เปลี่ยน;
    helper ยังเป็นฟังก์ชันไม่ export ในไฟล์เดียวกัน (25e) — คืนผลให้ผู้เรียกตัดสินแทนการ redirect เฉพาะ step `affiliate_register`

### Acceptance criteria (r63)
- AC-459 (LINE-N12, กฎ 27 — ถ้อยคำตาม Q-R63-1 = ก) ☑ #957: (1) Vitest `src/lib/data/line-n10-portal-recover.test.ts` (แก้ข้อ AC-368 (5) กรณี `/affiliate/me` 200): `registerAffiliateWithLine` คืน `{ registered: true }`,
  `_affiliate_jwt` = fresh, ลบ pending (`"affiliate"`), cookie ขั้นอัปเอกสารถูกตั้ง และ**ไม่เรียก** `redirect`; ข้ออื่นของ AC-368 ผ่านโดยไม่แก้;
  (2) e2e `line-n10-portal-otp-recover.spec.ts` (แก้ AC-369 (b)): ฟอร์มสมัคร LINE เลือกเอกสารสังเคราะห์สองใบแล้ว test เรียก `POST /affiliate/register` ตรง (จำลอง response หาย) → กด `affiliate-line-complete-submit`
  → ถึง `/th/affiliate` (ไม่ใช่ `/affiliate/profile`) เห็น `affiliate-header-name`, ไม่มี `affiliate-payee-required`/`affiliate-payee-document-retry`, `GET /admin/affiliate/affiliates/:id/payee` มีเอกสารสองใบ,
  ไม่มี cookie `_line_affiliate_pending`; เคสแยก: `page.route` ให้ server action อัปเอกสารใบที่สองตอบ 500 → `/th/affiliate/profile?documents=retry` + `affiliate-payee-document-retry`;
  375px และ 1280px; title ของ step/`expect` ไม่มี token/OTP/อีเมล; (3) e2e เดิม `line-8a-portal.spec.ts`, `kyc-6c-payee-profile.spec.ts` ผ่าน

### Test plan (r63)
| ระดับ | ไฟล์ | AC |
|---|---|---|
| unit Vitest | `src/lib/data/line-n10-portal-recover.test.ts` (แก้เคส 25b ข้อ 1) | AC-459 (1) |
| e2e + qa | `e2e/line-n10-portal-otp-recover.spec.ts` (+ เดิม `line-8a-portal`, `kyc-6c-payee-profile`) | AC-459 (2)(3) |

### Tasks (r63)
| Task | งาน | ไฟล์ที่แตะ | ขนาด | AC | Depends | UI/qa |
|---|---|---|---|---|---|---|
| LINE-N12 | ☑ #957 กู้สมัคร affiliate ด้วย LINE (25b) แล้วอัปเอกสารที่เลือกไว้ต่อ แทนการพาไปหน้าโปรไฟล์ (กฎ 27) — base `feature/xendit-payout` | `apps/storefront/src/lib/data/affiliate-portal.ts` (`registerAffiliateWithLine`, `recoverAffiliateLineSignup`), `src/lib/data/line-n10-portal-recover.test.ts`, `e2e/line-n10-portal-otp-recover.spec.ts` | ~20 + ~120 test | AC-459 | **Q-R63-1** (owner) · ∥ ทุกแถว r63 ของ spec 12/13 (ไม่มีไฟล์ร่วม) | ✓ qa (ผู้ใช้เห็นผลเปลี่ยน: จากหน้าโปรไฟล์เป็นเข้า portal; evidence `docs/evidence/line-login/LINE-N12/`) |

- ก่อน push: รัน e2e ทุกไฟล์ที่อ้าง `affiliate/line/complete` หรือ `affiliate-line-register-form` (grep `apps/storefront/e2e/`) + `kyc-6c-payee-profile.spec.ts`

### Open questions (r63)
1. **Q-R63-1 สมัคร affiliate ด้วย LINE แล้ว response หาย กดซ้ำ — ทำอย่างไรกับเอกสารที่เลือกไว้** (block LINE-N12):
   (ก) กู้แล้วอัปไฟล์ที่เลือกไว้ต่อทันที (กฎ 27) — ผู้ใช้ไม่ต้องเลือกไฟล์ใหม่ ถึง portal เลย; ไฟล์ยังอยู่ใน state ของฟอร์มฝั่ง browser (ฟอร์ม LINE ต้องมี JS อยู่แล้ว)
   (ข) กู้แล้วพาไป `/affiliate/profile?documents=retry` (notice เดียวกับอัปล้ม — บอกชัดว่าต้องอัปเอกสาร) — ผู้ใช้ต้องเลือกไฟล์ใหม่; แก้น้อยกว่า (เปลี่ยนปลายทางของ redirect)
   (ค) คงเดิม (portal → guard → `?payee=required`) — ไม่มี task; แค่หมายเหตุใน 25c/AC-369 (ทำแล้วใน PR นี้)
   — **owner ตอบ (ก) 2026-12-22** (ตามคำแนะนำ): เหตุการณ์นี้เกิดตอนเน็ตไม่ดี การให้เลือกไฟล์ใหม่บนมือถือ (ถ่ายรูปบัตรซ้ำ) เสี่ยงให้ผู้ใช้ทิ้งกลางทาง; ใช้ทางเดิมของการสมัครสำเร็จ ไม่มีกลไกใหม่
