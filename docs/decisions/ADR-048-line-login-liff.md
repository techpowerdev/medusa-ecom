# ADR-048 LINE Login ผ่าน LIFF SDK + Auth Module Provider `line` ของเรา

Status: accepted (owner 2026-12-12, รอบ 60) — spec `docs/spec/11-line-login.md`

## Context
- owner สั่ง (2026-12-12) ให้ customer และ affiliate สมัคร/ล็อกอินด้วย LINE ทั้งบน browser และใน LINE app (LIFF) โดยไม่แตะแอดมิน; คำตัดสิน Q-R60-1..10 + การออกแบบ "LIFF SDK อย่างเดียว" อยู่ใน spec 11
- Medusa 2.23.1 (ADR-039): Auth Module Provider; `POST /auth/{actor}/{provider}` ออก JWT เมื่อ provider คืน `authIdentity`; `http.authMethodsPerActor` (`defineConfig` ตั้ง `user: ["emailpass"]`
  ให้เองเมื่อไม่กำหนด — `utils/dist/common/define-config.js:514-517`); Auth verification (`requestVerificationWorkflow` → event `auth.verification_requested`; `confirmAuthVerification`);
  `validateCustomerAccountCreation` ใน `createCustomerAccountWorkflow` (อีเมลต้องตรง `user_metadata.email` ของ identity, ซ้ำ `has_account` → `duplicate_error`; ข้ามการเทียบเมื่อ identity ไม่มีอีเมล)
- verification provider แบบ custom รองรับใน 2.23.1: `options.verification.providers[{ resolve, id, options }]` → `moduleProviderLoader` + `verificationRegistrationFn` (class ต้องมี static `identifier`,
  สร้างด้วย `(cradle, options)` จาก container ของ Auth module ที่มี `authVerificationService`); `validateVerificationProviderConfigs` บังคับ `resolve` ยกเว้น id `token` (`auth/dist/loaders/providers.js:46-58, 76-84, 106-115`);
  `AuthVerificationProviderService` เรียก `request`/`confirm` ของ provider ตาม `code_provider` (`services/verification-provider.js:41-46`); ต้นแบบคือ `providers/verification/token.js`
- provider `token` ในตัว: รหัส base64url 43 ตัว; `confirm` หาแถวจาก `provider_metadata.token_hash` อย่างเดียว ไม่ใช้ `auth_identity_id` และตั้ง `verified_at` ทันที; `POST /auth/verification/confirm`
  เปิดแบบ `allowUnauthenticated` (`api/auth/middlewares.js:153-160`); `POST /auth/verification/request` รับ `entity_id`/`code_provider` อะไรก็ได้
- `http.authVerificationsPerActor` gate ด้วย verification ที่ `entity_id` = ของ provider identity (`api/auth/utils/validate-verification.js`) — ของ LINE คือ `sub` จึงใช้ยืนยันอีเมลที่กรอกเองไม่ได้
- Auth module ใช้ Cache module เฉพาะใน `setState`/`getState` (OAuth state) และ MFA challenge (`auth/dist/services/auth-module.js:453, 528-544`) — provider ที่ไม่ใช้ state จึงไม่ต้องมี Cache module แบบ Redis
- ไม่มี LINE provider ทางการ; npm/medusajs.com/integrations (2026-12-12) ไม่พบ LINE provider สำหรับ v2 — มีแต่ plugin ที่แทน engine auth (`@nualt/medusa-plugin-better-auth`) หรือพึ่ง service ภายนอก (`@patiparnne/medusa-supertokens`)
- `@medusajs/auth-oidc` 2.23.1 มากับ `@medusajs/medusa` — ตรวจ `dist/services/oidc.js`, `dist/engine/engine.js`
- LINE: id_token ของ LIFF เซ็น ES256 และ `POST /oauth2/v2.1/verify` ตรวจได้ทุกแบบ พร้อมเช็ก `aud` กับ `client_id`; ไม่มี claim `email_verified`; อีเมลได้เมื่อ channel มี Email address permission;
  LIFF app ใน LINE Login channel เปิดได้ทั้งใน LINE และ browser ภายนอก — บน browser ภายนอกต้อง `liff.login({ redirectUri })` ซึ่งต้องอยู่ใต้ endpoint URL; หน้าที่เรียก `liff.init` ต้องอยู่ที่ endpoint
  หรือใต้ endpoint; deep link `https://liff.line.me/<id>/<path>` เปิด endpoint พร้อม `?liff.state=` แล้ว `liff.init` พาไป `<endpoint>/<path>`; SDK เก็บ token ใน localStorage จนกว่าจะ `liff.logout()`
- npm `@line/liff` เป็น package ทางการ ล่าสุด 2.32.0 (release notes ของ LINE 2026-11-09); `@line/liff-mock` ทางการ (Apache-2.0, ใช้ได้ตั้งแต่ LIFF 2.19) แต่ repo push ล่าสุด ต.ค. 2023 และต้องเปิดใน
  โค้ดจริงด้วย `liff.use(new LiffMockPlugin())` + `liff.init({ mock: true })`
- เพิ่มเพื่อน OA (ข้อมูลสำหรับ D8 — จาก docs ของ LINE ที่ค้นได้): Add friend option ของ LIFF app (Off / On (normal) = ตัวเลือกบนหน้ายินยอม / On (aggressive)) ต้องมี Linked OA;
  `liff.getFriendship()` ต้องใช้ scope `profile`; `liff.requestFriendship()` (ปรับปรุงใน LIFF 2.30.0 ให้มี template) ชวนเพิ่มเพื่อนภายหลังได้โดยไม่ต้องรอหน้ายินยอม;
  สถานะเพื่อนฝั่ง server ได้จาก webhook `follow`/`unfollow` ของ Messaging API (userId ตรงกับ `sub` ของ LINE Login เมื่อ channel อยู่ใต้ provider เดียวกัน — ยืนยันใน smoke test);
  พฤติกรรมบน browser ภายนอกยังไม่ยืนยัน (หน้า docs เปิดตรงจากเครื่อง planner ไม่ได้)

## Options
- **D1 วิธีเชื่อม LINE**: (ก) `@medusajs/auth-oidc` — README ระบุ Medusa Enterprise Edition License, alg ตาม discovery (ES256) ไม่ตรง id_token เว็บ (HS256), ต้องปิด `require_verified_email`,
  ต้องมี OAuth state (Cache module) · (ข) plugin community — แทน engine auth/เพิ่ม service (ขัดข้อห้าม 1, 3) · (ค) **provider `line` ของเรา รับ id_token อย่างเดียว**
- **D2 ตรวจ id_token**: (ก) **endpoint verify ของ LINE** — ไม่เพิ่ม dependency, ตรวจ `aud`/`exp` ให้, จำลองใน CI ง่าย · (ข) `jose` + JWKS
- **D3 identity ข้าม actor**: (ก) **identity เดียว ผูก `customer_id`/`affiliate_id`** · (ข) provider สองตัวให้คนละ identity
- **D4 LIFF app**: (ก) LIFF 2 แอป (ร้าน endpoint `/th/line`, portal `/th/affiliate/line`) · (ข) **LIFF app ตัวเดียว endpoint `/th`** — deep link `/line` (ลูกค้า), `/affiliate/line` (affiliate); env ตัวเดียว
- **D5 โหลด SDK**: (ก) CDN `static.line-scdn.net` เฉพาะหน้า LINE · (ข) **npm `@line/liff` pin 2.32.0 import แบบ dynamic เฉพาะ client component ของหน้า LINE (+ component รับ `liff.state` บน `/[cc]`)** ·
  e2e: (ข1) `@line/liff-mock` · (ข2) **stub ของเรา** (`lib/line/liff-stub.ts`, เลือกตอน build ด้วย `NEXT_PUBLIC_LIFF_STUB`)
- **D7 วิธีล็อกอินบน browser**: (ก) **LIFF SDK อย่างเดียว** (`liff.login` บน browser ภายนอก, อัตโนมัติใน LINE app) แล้วส่ง id_token ไป `POST /auth/<actor>/line` ·
  (ข) OAuth redirect ของ Medusa (`authenticate` → `location` → `/auth/<actor>/line/callback` + state/PKCE ฝั่ง server) — ไม่เลือก: มีสอง flow ให้ดูแล/ทดสอบ, ต้องมี OAuth state บน
  Cache module แบบ Redis (`@medusajs/medusa/cache-redis` ที่ deprecated ตั้งแต่ 2.11) เพราะ self-host ของเรายังเป็น in-memory, ต้องมี callback route + cookie กัน login CSRF + hook ตรวจ actor;
  ทาง (ก) ยังเป็น Auth Module Provider ของ Medusa และใช้ route auth ของ Medusa เหมือนเดิม
- **D8 ชวนเพิ่มเพื่อน OA** (Q-R60-9): (ก) Add friend option = On (normal) · (ข) On (aggressive) · (ค) `liff.getFriendship()` + `liff.requestFriendship()` หลังล็อกอิน (ทำงานได้แม้เคยยินยอมแล้ว) ·
  ร่วมกับ (ง) เก็บสถานะเพื่อนจาก webhook `follow`/`unfollow` เมื่อเริ่มงาน messaging
- **D9 ยืนยันอีเมลที่กรอกเอง** (Q-R60-6): (ก) provider `token` + route ของเราตรวจเจ้าของจาก `token_hash` ก่อน confirm (ร่างก่อนหน้า) — รหัส 43 ตัวต้องคัดลอก/วาง ·
  (ข) **verification provider ของเรา `line_otp`** — OTP ตัวเลข 6 หลัก ผูก `auth_identity_id` ใน provider เอง, เก็บ HMAC-SHA256 (กุญแจย่อยจาก `JWT_SECRET`), ผิด 5 ครั้งรหัสนั้นใช้ไม่ได้, อายุ 15 นาที,
  จำกัดคำขอต่อ identity และต่ออีเมลข้าม identity (กรอบ 24 ชม.), `confirm` คืนแถวที่ไม่ verified แทนการ throw (ไม่พึ่งพฤติกรรม transaction — Consequences); เรียกผ่าน `requestVerificationWorkflow`/`confirmAuthVerification` ของ Medusa และ route ของเราเท่านั้น
  (ปิด route request/confirm ของ Medusa สำหรับ `line_otp`/`line_email`) · (ค) `authVerificationsPerActor` — gate ด้วย `sub` · (ง) ระบบ OTP/ตารางของเราเองนอก Auth module — ซ้ำของ Medusa ·
  รูปแบบส่ง: (1) **รหัสอย่างเดียว** · (2) ลิงก์ยืนยันในอีเมล

## Decision
- D1 = (ค), D2 = (ก), D3 = (ก) — owner ตัดสิน Q-R60-5 = (ก) วันที่ 2026-12-12 หลังได้รับแจ้งว่า unique `(entity_id, provider)` ทำให้ "คนละ auth identity" ตามคำตัดสินเดิมทำตรงตัวไม่ได้
- D4 = (ข) LIFF app ตัวเดียว (owner 2026-12-12) — หน้า LINE ร้าน `/th/line` และ portal `/th/affiliate/line` อยู่ใต้ endpoint `/th` ทั้งคู่ จึงใช้ `liff.init` และ `redirectUri` ของ `liff.login` ได้;
  `liff.state` เปิดที่ `/th` ก่อนแล้ว SDK พาไปหน้า LINE
- D5 = (ข) npm `@line/liff` 2.32.0 (owner 2026-12-12) + e2e = (ข2) stub ของเรา — ง่ายกว่า `@line/liff-mock` เพราะไม่ต้องใส่ plugin/`mock: true` ในโค้ดจริง และจำลอง `login` redirect + `liff.state`
  ที่ต้องทดสอบได้ตรง; stub ถูกเลือกตอน build เฉพาะเมื่อ `NEXT_PUBLIC_LIFF_STUB=true` (CI e2e) — image production และ job build สำหรับ release/deploy ใน
  `.github/workflows/*` ไม่ตั้ง (unit ตรวจ); ถ้าหลุดไป production ผลคือ LINE login ใช้ไม่ได้ (ไม่เปิดทางล็อกอินแทนใคร — backend verify กับ LINE เสมอ)
- D7 = (ก) (owner 2026-12-12 รอบสอง)
- D8 = (ข) Add friend option = On (aggressive) (owner 2026-12-12) — ชวนแต่ไม่บังคับเป็นเพื่อน (ผู้ใช้บล็อกทีหลังได้ และบังคับจะเสียลูกค้า) + บันทึกสถานะเพื่อนจาก `liff.getFriendship()`
  ทุกครั้งที่ล็อกอิน (`friend_flag` ส่งคู่ id_token → `user_metadata.line_friend` + `line_friend_checked_at`); เรียกไม่สำเร็จไม่ทำให้ล็อกอินล้ม; ค่ามาจาก client — ข้อมูลประกอบเท่านั้น
  ห้ามใช้ให้สิทธิ์ใด และระบบส่งข้อความในอนาคตต้องยืนยันกับ LINE เอง (webhook `follow`/`unfollow`) · (ค)/(ง) และการแจ้งเตือนทาง LINE → backlog
- D9 = (ข) OTP 6 หลัก (owner 2026-12-12) + รูปแบบ (1) รหัสอย่างเดียว (owner 2026-12-12) — ไม่ใช้ลิงก์เพราะบนมือถือลิงก์มักเปิดใน browser อื่นที่ไม่มี session ของ LINE
  (ยืนยันใน session ของเจ้าของไม่ได้), ระบบสแกนลิงก์ของอีเมลอาจเปิดลิงก์เอง และรหัสใน URL อาจหลุดลง log; ช่องกรอก `inputMode="numeric"`, `maxLength=6`, `autoComplete="one-time-code"` และอีเมลแสดงเลข 6 หลักชัดเจน
- ใช้การตรวจของ Medusa ที่ `POST /store/customers` ตามเดิม เพิ่มแค่ guard "identity LINE ไม่มีอีเมล"; affiliate ตรวจใน workflow ของเรา
- แอดมินคงค่าเริ่มต้น `authMethodsPerActor.user = ["emailpass"]` ของ Medusa (มี integration regression)
- `LINE_API_BASE_URL` override ได้เฉพาะนอก production หรือ `ALLOW_TEST_PROVIDERS=true` (ADR-010) เพื่อชี้ CI ไป verify จำลอง; staging/prod ที่ใช้ LINE จริงห้ามตั้ง; smoke test LINE จริงเป็นขั้น manual

## Consequences
- **dependency npm ใหม่ 1 ตัว**: `@line/liff` 2.32.0 ใน `apps/storefront` (ข้อห้าม 1 — เพิ่มผ่าน spec/ADR นี้); ตรวจเวลา publish ≥ 24 ชม. ก่อน push (pnpm `minimumReleaseAge`); bump ผ่าน PR ที่รัน e2e LINE;
  import แบบ dynamic ที่ไฟล์เดียว จึงไม่เข้า bundle ของหน้าอื่น · backend ไม่มี dependency ใหม่; ไม่มี service/module infra ใหม่ (ไม่ต้องมี `cache-redis`); ไม่ต้องใช้ channel secret (verify ใช้แค่ `client_id`)
- สถานะเพื่อน OA ใน `user_metadata` เชื่อถือได้แค่ระดับ "ผู้ใช้บอก ณ ตอนล็อกอิน" (client ปลอมได้, บล็อกทีหลังไม่อัปเดตจนกว่าจะล็อกอินใหม่) — งานแจ้งเตือนทาง LINE ต้องมี webhook ของตัวเอง;
  หน้ายินยอมแบบ aggressive แทรกหน้าเพิ่มเพื่อนในการยินยอมครั้งแรก — ผู้ที่ยินยอมแล้วไม่เห็นอีก (ปุ่มชวนซ้ำ → backlog)
- **ปุ่ม LINE ต้องมี JavaScript** (หน้า LINE แสดง `line-js-required`); ล็อกอินด้วยอีเมล/รหัสผ่านยังทำงานได้โดยไม่ต้องมี JS
- LIFF endpoint `/th` ผูก path: หน้า `/[cc]` ต้องมี component รับ `liff.state`; หน้าที่เรียก `liff.init` ต้องอยู่ใต้ `/th` — เพิ่มประเทศต้องแก้ console ด้วย; ลิงก์ rich menu ของ OA ใช้ deep link สองแบบ
- **ต้องยืนยันอีเมลที่กรอกเอง (Q-R60-6)** เพราะ (1) บัญชี LINE อย่างเดียวไม่มี identity emailpass จึงรีเซ็ตรหัสผ่านไม่ได้ — ถ้าไม่ยืนยัน ผู้โจมตีกรอกอีเมลของเหยื่อแล้วจองอีเมลนั้นได้ถาวร
  (unique `email`+`has_account`, `Affiliate.email` unique) เจ้าของจริงสมัคร/กู้คืนไม่ได้; (2) spec 05 กฎ 13 ให้ `Affiliate.email` มาจาก identity เพื่อให้กฎ 12 (ไม่ให้ค่าคอมจากการซื้อเอง) เทียบกับอีเมล
  ที่เป็นของ affiliate จริง — อีเมลที่ไม่ยืนยันทำให้ใส่อีเมลคนอื่นแล้วซื้อด้วยอีเมลตัวเองรับค่าคอมได้
- กลไก OTP (D9 ข): provider ผูก identity เอง จึงไม่ต้องค้นแถวจาก hash; OTP ของ identity อื่นไม่มีผลกับแถวของเจ้าของ; route ของ Medusa ปิดสำหรับ `line_otp` และ provider ปฏิเสธ `confirm` ที่ไม่มี
  `auth_identity_id`; ขอใหม่ตั้ง `superseded: false` ให้แถวนั้นและ supersede แถวอื่น (ลำดับ X → Y → X ใช้ได้)
- ตัวเลขการเดา OTP 6 หลัก (10⁶ ค่า): ต่อ identity ต่ออีเมล ≤ 5 คำขอ/24 ชม. × ผิดได้ 5 ครั้ง = 25 ครั้ง; ถ้าจำกัดแค่ต่อ identity ผู้มีบัญชี LINE N บัญชีจะเดาได้ 25N ครั้ง จึงเพิ่มเพดานต่ออีเมล
  ข้าม identity (≤ 3 identity ต่ออีเมลใน 24 ชม.) นับและสร้างแถวภายใน lock `auth-link:<identity>` แล้ว `line-email:<HMAC(อีเมล)>` ที่ acquire ด้วย `acquireLockStep` สองครั้งเรียงกัน
  (แบบ array ครั้งเดียวของ 2.23.1 ถ้าได้ key แรกแล้วรอ key ที่สองหมดเวลา step FAILED ไม่ compensate → key แรกค้างจน ttl; ชื่อ key ใช้ HMAC กุญแจย่อยจาก `JWT_SECRET` ไม่ใช่อีเมลดิบ — review #811;
  ไม่มีงานใดถือ `line-email:*` แล้วรอ `auth-link:*` จึงไม่เกิดวงรอ); OTP ที่ส่งอีเมลเก็บใน `notification.data` เป็น ciphertext แบบ EV-4 (กุญแจย่อย `HMAC(JWT_SECRET, "line-otp-enc-v1")`) — DB ที่หลุดอ่าน OTP จากแถว notification ไม่ได้ · ถ้าไม่มี lock ต่ออีเมล คำขอพร้อมกันจาก N identity
  จะอ่านค่านับก่อนแถวของกันและกันถูกสร้างและผ่านหมด (กลับไปเป็น 25N) — มี lock แล้วจึง ≤ 75 ครั้งต่ออีเมลต่อวัน = โอกาสเดาถูก ≈ 7.5×10⁻⁵ ต่อวัน ไม่ขึ้นกับจำนวนบัญชีของผู้โจมตี; ผลข้างเคียงที่ยอมรับ: ผู้โจมตี 3 identity
  กันอีเมลเหยื่อไม่ให้ขอ OTP ได้ 24 ชม. (DoS ชั่วคราว — เจ้าของยังสมัครด้วยอีเมล/รหัสผ่านได้); `request_count` นับในกรอบ 24 ชม. จึงไม่ล็อกถาวร
- กุญแจ HMAC = กุญแจย่อย `HMAC(JWT_SECRET, "line-otp-v1")` — hash ธรรมดาของ 10⁶ ค่าถูกไล่หาได้ทันทีจากข้อมูล DB ที่หลุด; ใช้กุญแจย่อยเพื่อไม่ใช้กุญแจเดียวกับที่เซ็น JWT ตรงๆ และเปลี่ยนรุ่นได้ด้วย label;
  ไม่เพิ่ม secret ใหม่ (ถ้า `JWT_SECRET` หลุด token ทั้งระบบก็ปลอมได้อยู่แล้ว); หมุน `JWT_SECRET` → OTP ที่ค้างใช้ไม่ได้ ≤ 15 นาที (บันทึกใน `production.md`)
- `confirm` คืนแถวที่ไม่ verified แทนการ throw: ใน 2.23.1 `confirmAuthVerification` ใช้ `@InjectManager()` และ `update` เปิด transaction เอง (`auth-module.js:695-701`, `medusa-internal-service.js:410+`)
  การ throw จึงไม่ rollback ตัวนับอยู่แล้ว — เลือกคืนแถวเพื่อไม่พึ่งพฤติกรรม transaction ของ Medusa และเผื่อถูกเรียกใต้ transaction ของผู้เรียกในอนาคต
- พึ่ง interface ของ verification provider ใน 2.23.1 (`request`/`confirm`, `authVerificationService`), filter `entity_id` + `$gte` ของ `listAndCountAuthVerifications` และ method
  `updateAuthVerifications` (`MedusaService` ของ Auth module สร้างให้ แต่ `IAuthModuleService` ไม่ประกาศ — compensation ของ `confirm-line-email` ใช้คืน `verified_at = null`) —
  ตอน bump Medusa ต้องรัน AC-346/350/353/357 + integration "ตั้งอีเมลล้มหลัง verify → compensation คืน `verified_at = null`" (`integration-tests/http/line-email-confirm.spec.ts`)
  และ compensation ของ link ใน DB (`line-link.spec.ts` — LINE-N1) (review #813)
- provider `line` กับ `confirm-line-email` เขียน `user_metadata` ทั้งก้อนทั้งคู่ — provider ถือ lock `auth-link:<auth_identity_id>` เดียวกันตอนอัปเดต identity เดิม และ merge เฉพาะ key ของตัวเอง
  (spec 11 กฎ 4a; ห้ามเรียก `authenticate("line")` ขณะถือ lock นี้ — ไม่ reentrant); `confirm-line-email` ตั้ง `email`/`email_source` **หลัง** provider ยืนยันรหัสแล้วเท่านั้น (step สุดท้าย; ล้ม → compensation คืน `verified_at = null`) — ห้ามตั้งก่อนแล้วถอยคืน เพราะ `POST /store/customers` อ่าน DB โดยไม่ถือ lock จึงเห็นอีเมลที่ยังไม่ยืนยัน (review #813, spec 11 AC-357)
- การขอรหัสทำให้ผู้มีบัญชี LINE สั่งให้ร้านส่งอีเมลไปที่อยู่ใดก็ได้ (ไม่เหมือน reset-password ที่ส่งเฉพาะอีเมลที่มีบัญชี) — จำกัด ≤ 3 ที่อยู่ต่อ identity, ห่าง ≥ 120 วิ, ≤ 5 ครั้งต่อที่อยู่ใน 24 ชม.,
  ≤ 3 identity ต่อที่อยู่ใน 24 ชม. (spec 11 กฎ 7b); ผู้มีบัญชี LINE หลายบัญชียังส่งอีเมลไปหลายที่อยู่ได้ — ความเสี่ยงที่เหลือจนมี rate limit ทั่วไป (OPS-3b)
- ความเสี่ยงที่ยอมรับ: id_token ของ LIFF ไม่มี nonce ของเรา ใช้ซ้ำได้จนถึง `exp` และ `aud` (= channel id) ใช้ร่วมทุก LIFF app ใน channel — ผู้ที่ได้ id_token ไปล็อกอินแทนได้ช่วงนั้น
  (บรรเทา: ส่งใน POST body, `liff.logout()` บน browser ภายนอกหลังแลก/ล้ม, ไม่ log)
- `validateCustomerAccountCreation` ข้ามการเทียบเมื่อ identity ไม่มีอีเมล → guard ของเรา (spec 11 กฎ 7d) ต้องอยู่ตราบที่ Medusa ยังทำแบบนี้ (ตรวจตอน bump)
- `setAuthAppMetadataStep({ value: null })` ไม่ลบ key → step ลบ key ของเรา (spec 11 กฎ 11)
- ข้อเท็จจริงของ Medusa 2.23.1 ที่พบระหว่างทำ (ตรวจซ้ำตอน bump):
  - `updateAuthIdentities` **merge** JSON ของ `app_metadata` — ลบ key ต้องส่ง `{ [key]: undefined }`; `delete obj[key]` แล้ว update ทั้งก้อนได้ key เดิมกลับมา
  - ผลคือ compensation ของ `setAuthAppMetadataStep` ลบ key ไม่ได้ → link ใช้ step ของเรา `setAuthAppMetadataKeyStep` (`workflows/steps/auth-app-metadata-key.ts`, LINE-N1 review #810);
    `create-affiliate-account` ยังใช้ของ Medusa เพราะเป็น step สุดท้าย — เพิ่ม step ต่อท้ายเมื่อไรต้องเปลี่ยน (review #814)
  - `setAuthAppMetadataStep` เป็น read-modify-write ไม่มี lock — สมัคร customer + affiliate พร้อมกันบน identity LINE เดียวอาจ lost update (ทดสอบแล้วไม่เกิด; backlog — review #816)
  - `acquireLockStep` แบบ array ที่ได้ key แรกแล้วรอ key ถัดไปหมดเวลา step FAILED โดยไม่ compensate → key แรกค้างจน ttl — ทุก workflow ของเราแยก acquire ทีละ key (review #811, LINE-N1)
  - provider `create` identity ชน unique `(entity_id, provider)` เมื่อ id_token เดียวกันยิงพร้อมกัน → provider อ่าน identity ที่อีกคำขอสร้างแล้วอัปเดตใต้ lock (LINE-N2)
  - provider ที่มี method `validateCallback` ถูก `deriveFlow` นับเป็น `flow: "redirect"` ใน `GET /auth/<actor>/providers` — ไม่ใช้ (spec 11 กฎ 2, review #805)
- login ขึ้นกับ uptime ของ `api.line.me` (timeout 10 วิ); ถ้าภายหลังใช้ `@medusajs/auth-oidc` กับ IdP อื่น ต้องตรวจ license และ alg ก่อน
