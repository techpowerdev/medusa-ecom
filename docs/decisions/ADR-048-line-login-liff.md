# ADR-048 LINE Login (เว็บ) + auto login ใน LIFF ด้วย Auth Module Provider ของเรา

Status: proposed (2026-12-12, รอบ 60) — spec `docs/spec/11-line-login.md`

## Context
- owner สั่ง (2026-12-12) ให้ customer และ affiliate สมัคร/ล็อกอินด้วย LINE ทั้งบนเว็บและ auto login ใน LIFF (เปิดจาก LINE OA) โดยไม่แตะแอดมิน (Q-R60-1..4 ใน spec 11)
- Medusa 2.23.1 ที่ pin (ADR-039) มีกลไก third-party auth ครบ: Auth Module Provider (`AbstractAuthModuleProvider`), route `/auth/{actor}/{provider}[/callback]`,
  `validateAuthCallbackWorkflow` + hook `authCallbackValidated`, `http.authMethodsPerActor`, `setState`/`getState` แบบใช้ครั้งเดียว, `POST /auth/token/refresh`
- ไม่มี LINE provider ทางการ; ตรวจ npm/medusajs.com/integrations (2026-12-12) ไม่พบ LINE provider สำหรับ Medusa v2 — มีแต่ plugin ที่แทน engine auth
  (`@nualt/medusa-plugin-better-auth`) หรือพึ่ง service ภายนอก (`@patiparnne/medusa-supertokens` ต้องมี SuperTokens core)
- `@medusajs/auth-oidc` 2.23.1 มากับ `@medusajs/medusa` (provider OIDC ทั่วไป) — ตรวจ source แล้ว (`dist/services/oidc.js`, `dist/engine/engine.js`)
- ข้อเท็จจริงของ LINE (LINE Developers docs): id_token จากเว็บเซ็น **HS256** ด้วย channel secret แต่จาก LIFF/SDK เซ็น **ES256** (JWKS) ขณะที่ discovery document
  ประกาศแค่ ES256; มี endpoint `POST https://api.line.me/oauth2/v2.1/verify` ตรวจได้ทั้งสองแบบ; ไม่มี claim `email_verified`; อีเมลได้เฉพาะเมื่อ channel ได้รับ
  "Email address permission" และขอ scope `email`; หนึ่ง LINE Login channel มี LIFF app ได้สูงสุด 30 ตัว และ LIFF ใน LINE Login channel เปิดได้ทั้งใน LINE และ browser ภายนอก
- Auth module ของ Medusa: `provider_identity` unique `(entity_id, provider)`; actor ผูกผ่าน `auth_identity.app_metadata.<actor>_id`; `setState` ใช้ **Cache module แบบเดิม** (container key `cache`)
  ซึ่งโปรเจกต์ยังเป็น in-memory (ค่าเริ่มต้นของ `defineConfig`) แม้ production — `buildInfraModules` ลงทะเบียน Caching module ใหม่ ไม่ใช่ Cache module เดิม
- route `/auth/:auth_provider/user` ของ 2.23.1 สร้าง/ผูกแอดมินจากอีเมลของ identity third-party ได้ถ้า `authMethodsPerActor.user` ไม่จำกัด

## Options
- **D1 วิธีเชื่อม LINE**
  - (ก) `@medusajs/auth-oidc` — ข้อดี: ของทางการ, PKCE/nonce/state ครบ; ข้อเสีย: README ระบุ "Medusa Enterprise Edition License" (ต้องตรวจสิทธิ์ใช้งาน),
    oauth4webapi ตรวจ `alg` ตาม discovery (ES256) แต่ id_token เว็บของ LINE เป็น HS256 (เสี่ยงล้มทุกครั้ง), ต้องปิด `require_verified_email`,
    `authenticate` redirect เสมอ (ไม่มีทางรับ id_token ของ LIFF — ต้องเขียน provider เพิ่มอยู่ดี), `callback_url` รับจาก body ถ้าไม่ตั้ง allowlist
  - (ข) plugin community (better-auth / supertokens) — แทน engine auth ของ Medusa หรือเพิ่ม service ใหม่ (ขัดข้อห้าม 1 และ 3 ของ CLAUDE.md), ไม่ยืนยันว่ารองรับ 2.23.1
  - (ค) **Auth Module Provider ของเรา `line`** (`src/modules/line-auth`) ตาม convention ของ Medusa (แบบ `auth-google`/`auth-github`) ที่รองรับทั้ง OAuth เว็บและ id_token ของ LIFF
- **D2 ตรวจ id_token**: (ก) **endpoint verify ของ LINE** — ทางเดียวรองรับ HS256/ES256, ตรวจ `aud`/`exp`/`nonce` ให้, ไม่เพิ่ม dependency, จำลองใน CI ง่าย; เสีย 1 HTTP call ต่อ login ·
  (ข) ตรวจ JWT เอง (`jose` + JWKS + channel secret) — ไม่พึ่ง LINE ตอนตรวจ แต่เพิ่ม dependency, ต้องแยก alg, cache JWKS
- **D3 identity ข้าม actor**: (ก) **provider เดียว `line` → identity เดียวต่อ LINE user, ผูก `customer_id`/`affiliate_id` คนละ key** (โมเดลของ Medusa — แบบเดียวกับ emailpass ที่โปรเจกต์ใช้อยู่) ·
  (ข) ลงทะเบียน provider สองตัว (`line`, `line-affiliate`) ให้ได้คนละ identity — config/route/callback ซ้ำ ไม่ได้ความปลอดภัยเพิ่ม (actor/token แยกกันอยู่แล้ว)
- **D4 channel/LIFF**: (ก) **LINE Login channel เดียว + LIFF app 2 ตัว (ร้าน, portal)** — `aud` เดียว = provider เดียว, LINE `sub` เดียวกันทั้งสองแอป · (ข) แยก channel ต่อ actor — `sub` ต่างกันเมื่อคนละ provider ของ LINE, config ซ้ำ
- **D5 LIFF SDK**: (ก) **โหลด CDN `https://static.line-scdn.net/liff/edge/2/sdk.js` เฉพาะหน้า `/[cc]/liff/**` และ `/[cc]/affiliate/liff/**`** — ไม่มี bundle เพิ่มหน้าอื่น, e2e แทนด้วย stub ผ่าน `page.route` ·
  (ข) npm `@line/liff` — dependency ใหม่, ทดสอบต้องใช้ `@line/liff-mock` ใน bundle
- **D6 ที่เก็บ state ใน production**: (ก) **ลงทะเบียน `@medusajs/medusa/cache-redis` (Cache module เดิม) บน Redis ที่มีอยู่** — ทางที่ Auth module ต้องการ ("Cache module dependency is required when using
  OAuth providers that require state"); Cache module เดิมถูกประกาศ deprecated ตั้งแต่ 2.11 · (ข) sticky session ที่ load balancer — ผูก infra · (ค) state แบบเซ็นเอง (ไม่เก็บ) — crypto ของเราเอง ไม่ใช้ครั้งเดียว
- **D7 ปลายทาง callback**: (ก) **route handler ของ storefront `/api/auth/line/<actor>/callback`** เทียบ `state` กับ cookie httpOnly แล้วเรียก backend ด้วย POST body · (ข) callback ไป backend ตรง — ต้องส่ง token กลับ storefront ผ่าน URL

## Decision
- D1 = (ค), D2 = (ก), D3 = (ก) (owner ยืนยันที่ Q-R60-5), D4 = (ก), D5 = (ก), D6 = (ก), D7 = (ก)
- `http.authMethodsPerActor.user = ["emailpass"]` เสมอ — ปิดทั้ง `/auth/user/line*` และ `/auth/line/user`
- base URL ของ LINE override ได้เฉพาะนอก production หรือเมื่อ `ALLOW_TEST_PROVIDERS=true` (แบบ ADR-010) เพื่อชี้ CI ไป LINE จำลอง `tools/line-mock`; e2e ไม่เรียก LINE จริง; smoke test กับ LINE จริงเป็นขั้น manual ใน `docs/ops/production.md`
- อีเมล: ตาม Q-R60-1/2 — ไม่ auto-link, บัญชีซ้ำตอบ `LINE_EMAIL_ACCOUNT_EXISTS`, เชื่อม/ยกเลิกเชื่อมจากหน้าบัญชี ห้ามถอดวิธีล็อกอินสุดท้าย (spec 11 กฎ 9–13)

## Consequences
- ไม่มี dependency npm ใหม่ทั้ง backend และ storefront; ไม่มี service ใหม่ — production เพิ่ม module `cache-redis` บน Redis เดิม (ตรวจตอน bump Medusa ว่า Auth module ยังใช้ Cache module เดิมหรือย้ายไป Caching module แล้ว)
- เราดูแลโค้ด OAuth/PKCE/verify เอง (~250 LOC) — ต้องตามการเปลี่ยนแปลงของ LINE API (endpoint v2.1); login ขึ้นกับ uptime ของ `api.line.me` (timeout 10 วิ)
- `setAuthAppMetadataStep` ของ Medusa ตั้ง `null` แทนการลบ key → เราต้องมี step ลบ key เองสำหรับ unlink (spec 11 กฎ 13)
- customer ที่สมัครด้วย LINE อย่างเดียวไม่มีรหัสผ่าน (Q-R60-7) และอีเมลที่กรอกเองยังไม่ยืนยัน (Q-R60-6) — backlog ตามคำตอบ owner
- ถ้าภายหลังต้องการ `@medusajs/auth-oidc` (เช่น provider อื่น) ต้องตรวจ license และพฤติกรรม alg ของ IdP นั้นก่อน
