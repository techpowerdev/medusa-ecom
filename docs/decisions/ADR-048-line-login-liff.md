# ADR-048 LINE Login ผ่าน LIFF SDK + Auth Module Provider `line` ของเรา

Status: proposed (2026-12-12, รอบ 60) — spec `docs/spec/11-line-login.md`

## Context
- owner สั่ง (2026-12-12) ให้ customer และ affiliate สมัคร/ล็อกอินด้วย LINE ทั้งบน browser และใน LINE app (LIFF) โดยไม่แตะแอดมิน; คำตัดสิน Q-R60-1..10 + การออกแบบ "LIFF SDK อย่างเดียว" อยู่ใน spec 11
- Medusa 2.23.1 (ADR-039): Auth Module Provider; `POST /auth/{actor}/{provider}` ออก JWT เมื่อ provider คืน `authIdentity`; `http.authMethodsPerActor` (`defineConfig` ตั้ง `user: ["emailpass"]`
  ให้เองเมื่อไม่กำหนด — `utils/dist/common/define-config.js:514-517`); Auth verification (`POST /auth/verification/request` → provider `token` → event `auth.verification_requested`;
  `confirmAuthVerification`); `validateCustomerAccountCreation` ใน `createCustomerAccountWorkflow` (อีเมลต้องตรง `user_metadata.email` ของ identity, ซ้ำ `has_account` → `duplicate_error`;
  ข้ามการเทียบเมื่อ identity ไม่มีอีเมล)
- `http.authVerificationsPerActor` gate ด้วย verification ที่ `entity_id` = ของ provider identity (`api/auth/utils/validate-verification.js`) — ของ LINE คือ `sub` จึงใช้ยืนยันอีเมลที่กรอกเองไม่ได้
- Auth module ใช้ Cache module เฉพาะใน `setState`/`getState` (OAuth state) และ MFA challenge (`auth/dist/services/auth-module.js:453, 528-544` — throw เฉพาะเมื่อเรียกโดยไม่มี cache)
  provider ที่ไม่ใช้ state จึงไม่ต้องมี Cache module แบบ Redis
- ไม่มี LINE provider ทางการ; npm/medusajs.com/integrations (2026-12-12) ไม่พบ LINE provider สำหรับ v2 — มีแต่ plugin ที่แทน engine auth (`@nualt/medusa-plugin-better-auth`) หรือพึ่ง service ภายนอก (`@patiparnne/medusa-supertokens`)
- `@medusajs/auth-oidc` 2.23.1 มากับ `@medusajs/medusa` — ตรวจ `dist/services/oidc.js`, `dist/engine/engine.js`
- LINE: id_token ของ LIFF เซ็น ES256 (ของ web login HS256) และ `POST /oauth2/v2.1/verify` ตรวจได้ทุกแบบ พร้อมเช็ก `aud` กับ `client_id`; ไม่มี claim `email_verified`; อีเมลได้เมื่อ channel มี
  Email address permission; LIFF app ใน LINE Login channel (≤ 30 แอป/channel) เปิดได้ทั้งใน LINE และ browser ภายนอก — บน browser ภายนอกต้องเรียก `liff.login({ redirectUri })` ซึ่ง `redirectUri`
  ต้องอยู่ใต้ endpoint URL ของ LIFF app; deep link `https://liff.line.me/<id>/<path>` เปิด endpoint พร้อม `?liff.state=` แล้ว `liff.init` พาไป `<endpoint>/<path>`; SDK เก็บ token ของ LINE ใน
  localStorage จนกว่าจะ `liff.logout()`; LIFF app มี "Add friend option" (Off / On (normal) / On (aggressive)) แสดงตอนผู้ใช้ยินยอม (consent) ให้ LIFF app ต้องผูก LINE OA กับ channel
  (หน้า docs ของ LINE เปิดตรงจากเครื่อง planner ไม่ได้ — พฤติกรรม Add friend option บน browser ภายนอกและเมื่อเคยยินยอมแล้ว ต้องยืนยันใน smoke test ของ LINE-11)

## Options
- **D1 วิธีเชื่อม LINE**: (ก) `@medusajs/auth-oidc` — README ระบุ Medusa Enterprise Edition License, alg ตาม discovery (ES256) ไม่ตรง id_token เว็บ (HS256), ต้องปิด `require_verified_email`,
  ต้องมี OAuth state (Cache module) · (ข) plugin community — แทน engine auth/เพิ่ม service (ขัดข้อห้าม 1, 3) · (ค) **provider `line` ของเรา รับ id_token อย่างเดียว**
- **D2 ตรวจ id_token**: (ก) **endpoint verify ของ LINE** — ไม่เพิ่ม dependency, ตรวจ `aud`/`exp` ให้, จำลองใน CI ง่าย · (ข) `jose` + JWKS
- **D3 identity ข้าม actor**: (ก) **identity เดียว ผูก `customer_id`/`affiliate_id`** · (ข) provider สองตัวให้คนละ identity
- **D4 channel/LIFF**: (ก) **channel เดียว + LIFF 2 แอป** (ร้าน endpoint `/th/line`, portal `/th/affiliate/line`) · (ข) channel ต่อ actor
- **D5 โหลด SDK**: (ก) **CDN เฉพาะหน้า LINE (`/[cc]/line/**`, `/[cc]/affiliate/line/**`)** — ปุ่มบนหน้าอื่นเป็นลิงก์ ไม่โหลด SDK; e2e stub ด้วย `page.route` · (ข) npm `@line/liff` + `@line/liff-mock`
- **D7 วิธีล็อกอินบน browser**: (ก) **LIFF SDK อย่างเดียว** (`liff.login` บน browser ภายนอก, อัตโนมัติใน LINE app) แล้วส่ง id_token ไป `POST /auth/<actor>/line` ·
  (ข) OAuth redirect ของ Medusa (`authenticate` → `location` → `/auth/<actor>/line/callback` + state/PKCE ฝั่ง server) — ไม่เลือก: มีสอง flow ให้ดูแล/ทดสอบ, ต้องมี OAuth state บน
  Cache module แบบ Redis (`@medusajs/medusa/cache-redis` ที่ deprecated ตั้งแต่ 2.11) เพราะ self-host ของเรายังเป็น in-memory, ต้องมี callback route + cookie กัน login CSRF + hook ตรวจ actor;
  ทาง (ก) ยังเป็น Auth Module Provider ของ Medusa และใช้ route auth ของ Medusa เหมือนเดิม
- **D8 ชวนเพิ่มเพื่อน OA** (Q-R60-9): (ก) **Add friend option = On (normal)** ของ LIFF app — checkbox บนหน้ายินยอม ไม่เพิ่มขั้น · (ข) On (aggressive) — แทรกหน้าเพิ่มเพื่อนแยก ·
  (`bot_prompt` ของ OAuth เว็บไม่ใช้แล้วเพราะไม่มี flow นั้น)
- **D9 ยืนยันอีเมลที่กรอกเอง** (Q-R60-6): (ก) **Auth verification ของ Medusa (`entity_type: "line_email"`) + subscriber ส่งอีเมล + route ของเรายืนยันรหัสใน session ของ identity เดียวกันแล้วตั้ง
  `user_metadata.email`** — `validateCustomerAccountCreation` ตรวจต่อเอง · (ข) `authVerificationsPerActor` — gate ด้วย `sub` · (ค) ระบบรหัสของเราเอง — ซ้ำของ Medusa

## Decision
- D1 = (ค), D2 = (ก), D3 = (ก) — owner ตัดสิน Q-R60-5 = (ก) วันที่ 2026-12-12 หลังได้รับแจ้งว่า unique `(entity_id, provider)` ทำให้ "คนละ auth identity" ตามคำตัดสินเดิมทำตรงตัวไม่ได้,
  D4 = (ก), D5 = (ก), D7 = (ก) (owner 2026-12-12 รอบสอง), D8 = (ก), D9 = (ก)
- ใช้การตรวจของ Medusa ที่ `POST /store/customers` ตามเดิม เพิ่มแค่ guard "identity LINE ไม่มีอีเมล"; affiliate ตรวจใน workflow ของเรา
- แอดมินคงค่าเริ่มต้น `authMethodsPerActor.user = ["emailpass"]` ของ Medusa (มี integration regression)
- `LINE_API_BASE_URL` override ได้เฉพาะนอก production หรือ `ALLOW_TEST_PROVIDERS=true` (ADR-010) เพื่อชี้ CI ไป verify จำลอง; staging/prod ที่ใช้ LINE จริงห้ามตั้ง; smoke test LINE จริงเป็นขั้น manual

## Consequences
- ไม่มี dependency npm ใหม่, ไม่มี service/module infra ใหม่ (ไม่ต้องมี `cache-redis`), ไม่ต้องใช้ channel secret ฝั่ง backend (verify ใช้แค่ `client_id`)
- **ปุ่ม LINE ต้องมี JavaScript** (หน้า LINE แสดง `line-js-required`); ล็อกอินด้วยอีเมล/รหัสผ่านยังทำงานได้โดยไม่ต้องมี JS
- LIFF endpoint กำหนด path: หน้าที่เรียก `liff.init` ต้องอยู่ใต้ `/th/line` หรือ `/th/affiliate/line` — เพิ่มประเทศ/เปลี่ยน path ต้องแก้ console ด้วย
- ชวนเพิ่มเพื่อน OA ขึ้นกับหน้ายินยอมของ LINE — ผู้ที่ยินยอมไปแล้วจะไม่เห็นอีก; ถ้า smoke test พบว่า browser ภายนอกไม่แสดง ถือเป็นช่องว่างที่ยอมรับ (บันทึกใน `production.md`)
- **ต้องยืนยันอีเมลที่กรอกเอง (Q-R60-6)** เพราะ (1) บัญชี LINE อย่างเดียวไม่มี identity emailpass จึงรีเซ็ตรหัสผ่านไม่ได้ — ถ้าไม่ยืนยัน ผู้โจมตีกรอกอีเมลของเหยื่อแล้วจองอีเมลนั้นได้ถาวร
  (unique `email`+`has_account`, `Affiliate.email` unique) เจ้าของจริงสมัคร/กู้คืนไม่ได้; (2) spec 05 กฎ 13 ให้ `Affiliate.email` มาจาก identity เพื่อให้กฎ 12 (ไม่ให้ค่าคอมจากการซื้อเอง) เทียบกับอีเมล
  ที่เป็นของ affiliate จริง — อีเมลที่ไม่ยืนยันทำให้ใส่อีเมลคนอื่นแล้วซื้อด้วยอีเมลตัวเองรับค่าคอมได้
- `validateCustomerAccountCreation` ข้ามการเทียบเมื่อ identity ไม่มีอีเมล → guard ของเรา (spec 11 กฎ 7c) ต้องอยู่ตราบที่ Medusa ยังทำแบบนี้ (ตรวจตอน bump)
- `setAuthAppMetadataStep({ value: null })` ไม่ลบ key → step ลบ key ของเรา (spec 11 กฎ 11)
- login ขึ้นกับ uptime ของ `api.line.me` (timeout 10 วิ); ถ้าภายหลังใช้ `@medusajs/auth-oidc` กับ IdP อื่น ต้องตรวจ license และ alg ก่อน
