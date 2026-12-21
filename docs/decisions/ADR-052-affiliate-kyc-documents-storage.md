# ADR-052 เก็บเอกสารยืนยันตัวตนของ affiliate ใน R2 bucket ส่วนตัว ผ่าน File Module Provider ของเราเองที่ใช้สอง bucket (public / private) + การปกป้อง PII

สถานะ: **accepted** (owner อนุมัติ 2026-12-20 หลังอ่าน PR #902) · ประวัติ: (planner 2026-12-20; แก้ตาม review #898 + owner Q-KYC-7 = ก; รอบสอง: owner ให้เก็บใน Cloudflare R2 bucket แยก;
**รอบสาม 2026-12-20**: owner ให้ใช้ custom File Module Provider — session หลักยืนยันกับ source 2.23.1 → ปิด Q-KYC-14, D1 เขียนใหม่)
เกี่ยวข้อง: spec 13 (กฎ 6, 13, 14, 17), ADR-051, spec 07 / `docs/ops/production.md` หัวข้อ "ไฟล์ (S3) และ CDN", spec 12 กฎ 17, spec 05 กฎ 17

## บริบท
- ฟอร์มของ owner ให้อัปโหลดรูปบัตรประชาชนและรูปสมุดบัญชี (JPG, PNG, PDF ≤ 10 MB) — PII อ่อนไหวสูง ต้องไม่เป็น URL สาธารณะ; production เก็บใน **Cloudflare R2** (owner)
- **R2 ไม่รองรับ object ACL** — public เปิดระดับ bucket (r2.dev / custom domain) → เอกสารที่อยู่ bucket เดียวกับรูปสินค้าเปิดได้ถ้ารู้ key → ต้องอยู่ **bucket ส่วนตัวแยก**
- File Module ของ Medusa 2.23.1 (ตรวจ source + docs "File Module Provider" https://docs.medusajs.com/resources/references/file-provider-module):
  - **1 instance มี provider ได้ตัวเดียว** (`FileProviderService` throw "File module should be initialized with exactly one provider" — `services/file-provider-service.js:8-10`)
  - provider เขียนเองได้: class `extends AbstractFileProviderService` (`@medusajs/framework/utils`) + `ModuleProvider(Modules.FILE, { services: [...] })` แล้วลงทะเบียนใน `options.providers` ของ `@medusajs/medusa/file`
  - `AbstractFileProviderService` throw "must be overridden" ใน `upload`, `delete`, `getPresignedDownloadUrl`, `getDownloadStream`, `getAsBuffer`, `getUploadStream` (`abstract-file-provider.js:107-234`);
    `getPresignedUploadUrl` ไม่บังคับ (docs)
  - `FileAccessPermission = "public" | "private"` (`@medusajs/types/dist/file/common.d.ts:4`); docs: ไม่ส่ง access = **private**; `access` มาถึงเฉพาะ `upload`/`getPresignedUploadUrl`/`getUploadStream` —
    `delete`/`getPresignedDownloadUrl`/`getAsBuffer`/`getDownloadStream` ได้แค่ `fileKey` → **bucket ต้องตัดสินจาก key ได้เอง**
  - ผู้ใช้ File Module ใน core 2.23.1 และ access ที่ส่ง: `POST /admin/uploads` (รูปสินค้าจาก dashboard) = `"public"` (`api/admin/uploads/route.js:17`);
    `POST /admin/uploads/presigned-urls` (import CSV ของ dashboard) = `access ?? "private"` (`presigned-urls/route.js:21`); export CSV ของ product/order/customer/inventory
    (`getUploadStream` ใน `core-flows/dist/{product,order,customer,inventory}/steps/export-*.js`), `generate-product-csv`, `normalize-products-to-chunks` (import) = **ไม่ส่ง → private**;
    การดาวน์โหลดไฟล์ export ผ่าน `retrieveFile` → `getPresignedDownloadUrl` (`file-module-service.js:36-42`)
  - `file-s3` (ที่ prod ใช้อยู่ตอนนี้ — `src/lib/infra-modules.ts:76-95`): bucket เดียว, private = `ACL: "private"` ราย object, ใช้ `@aws-sdk/client-s3` + `@aws-sdk/lib-storage` + `@aws-sdk/s3-request-presigner`
    (`^3.1156.0` ใน `package.json` ของ `@medusajs/file-s3`) — **ไม่ใช่ dependency ตรงของ backend** (`apps/backend/package.json:29-42`) → pnpm (strict) import จาก `src/` ไม่ได้จนกว่าจะเพิ่มเอง
  - `file-local` (dev/CI): ไฟล์ private ไป `private_upload_dir` (ค่าเริ่มต้นคือ `static` เดียวกับ public); เลือกโฟลเดอร์ด้วย `fileKey.startsWith("private-")` → filename ที่มี `/` อ่าน/ลบผิดโฟลเดอร์ (review #898)
  - route `/admin/uploads` ใช้กับ affiliate ไม่ได้ (actor ต่าง + public); `bodyParser` ทำงาน**ก่อน** `authenticate`
- portal เรียก backend จาก server side ของ Next เท่านั้น (spec 05 กฎ 17); Next 16.3.x: server action จำกัด body 1 MB ค่าเริ่มต้น และ request ที่ผ่าน `src/middleware.ts` ถูกตัดที่ 10 MB

## ทางเลือกและการตัดสินใจ

### D1 ที่เก็บไฟล์ — **provider `r2-file` ตัวเดียวของ File Module ที่ใช้สอง bucket** (owner 2026-12-20 รอบสาม; ปิด Q-KYC-14)
- module provider `src/modules/r2-file/` (`service.ts`: `class R2FileProviderService extends AbstractFileProviderService`, `static identifier = "r2-file"`; `index.ts`: `ModuleProvider(Modules.FILE, { services: [R2FileProviderService] })`)
  ลงทะเบียนใน `options.providers` ของ `@medusajs/medusa/file` **แทน `file-s3`** — ยังเป็น provider เดียวตามข้อบังคับของ Medusa
- **การเลือก bucket**:
  - `upload`/`getUploadStream`/`getPresignedUploadUrl`: `access === "public"` → bucket public (รูปสินค้า); อื่นทั้งหมด (`"private"` และไม่ส่ง — ค่าเริ่มต้นของ Medusa) → bucket private
  - key ของไฟล์ private **ขึ้นต้นด้วย `private/`** เสมอ; key ของไฟล์ public **ไม่ขึ้นต้น** ด้วย `private/` (filename ที่ขึ้นต้นด้วยค่านี้ถูกตัดออกตอน public upload)
  - `delete`/`getPresignedDownloadUrl`/`getDownloadStream`/`getAsBuffer` เลือก bucket จาก prefix ของ `fileKey` (ไม่มี access ให้)
  - key = `<private/ ถ้า private><ชื่อไฟล์ที่ sanitize แล้ว>-<ulid><ext>` (แบบ `file-s3`); path traversal (`..`, `/` นำหน้า) ถูกตัด
- **URL**: public → `<public_file_url>/<key>` (custom domain ของ bucket public); private → **ไม่คืน URL สาธารณะ** — `upload` คืน presigned GET URL อายุสั้น (`download_file_duration`, ค่าเริ่มต้น 1 ชม.)
  และ `getPresignedDownloadUrl` คืน presigned GET ของ bucket private (ทาง export CSV ของ core ใช้ได้เหมือนเดิม); เอกสาร KYC ไม่ใช้ URL เลย (อ่านผ่าน `getDownloadStream` ใน route ของเรา — D1 ข้อท้าย)
- `getPresignedUploadUrl` **implement ด้วย** (ไม่บังคับใน docs) — import CSV ของ dashboard ใช้ presigned upload (`presigned-urls/route.js`) ซึ่ง `file-s3` รองรับอยู่ ไม่ทำ = import สินค้าใน prod พัง;
  ไป bucket private ตาม access → bucket private ต้องตั้ง CORS ให้ origin ของ admin `PUT` ได้ (KYC-8)
- R2: client `@aws-sdk/client-s3` ตั้ง `endpoint` `https://<account_id>.r2.cloudflarestorage.com`, `region: "auto"`, **ไม่ส่ง ACL**; `Cache-Control`: public = `public, max-age=31536000` (เท่า `file-s3` เดิม),
  private = `private, no-store`
- **dependency ใหม่ของ backend**: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@aws-sdk/lib-storage` (สำหรับ `getUploadStream` แบบ multipart เหมือน `file-s3`) — pin เวอร์ชันตรงตัว
  **เดียวกับที่ lockfile resolve ให้ `@medusajs/file-s3` 2.23.1** (ไม่เพิ่มสำเนาที่สองใน lockfile); bump ตาม Medusa (ตอน bump Medusa ให้เทียบเวอร์ชันกับ `file-s3` ใหม่)
- **config ตาม env (เลือกทีละตัวใน `src/lib/infra-modules.ts`)**: ตั้ง `S3_BUCKET` → provider `r2-file` (public = `S3_*` เดิม: `S3_BUCKET`, `S3_FILE_URL`, `S3_ENDPOINT`, `S3_REGION`,
  `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`; private = `KYC_S3_BUCKET` + credential `KYC_S3_ACCESS_KEY_ID`/`KYC_S3_SECRET_ACCESS_KEY` ไม่ตั้ง = ใช้ credential ของ `S3_*` — ops เลือกได้ว่าใช้ token เดียว
  ที่มีสิทธิ์สอง bucket หรือแยก) · ไม่ตั้ง `S3_BUCKET` (dev/CI) → `@medusajs/medusa/file-local` พร้อม `private_upload_dir` นอก `static` (เช่น `<cwd>/private-uploads`, `.gitignore`) —
  ไม่มีการลงทะเบียนสอง provider พร้อมกัน · ตั้ง `S3_BUCKET` แต่ไม่ตั้ง `KYC_S3_BUCKET` → `checkBootEnv` throw (ทุก env); `NODE_ENV=production` ไม่ตั้ง `S3_BUCKET` → `check:go-live` FAIL
- ผลต่อไฟล์เดิม: key เดิมใน bucket public (ไม่มี prefix) ยังอ่าน/ลบได้ตามเดิม; ไฟล์ private เดิมที่ `file-s3` เคยเก็บใน bucket เดียว (ACL private) ถูกมองเป็น public bucket ตาม key — ยังไม่ go-live
  จึงไม่มีข้อมูลจริง (ไม่ย้าย)
- ทางที่ไม่เลือก:
  1. File Module instance ที่สอง (`key: "kyc_file"`) — ไม่มีในเอกสาร Medusa, ชื่อ service `file` ซ้ำใน joiner ต้อง spike, ต้องเขียน step อัป/ลบเองเพราะ `uploadFilesWorkflow` ผูก instance หลัก
  2. module `kyc-file` ที่สร้าง `S3FileService`/`LocalFileService` เอง — พึ่ง export ภายในของ provider (เสี่ยงตอน bump), แยกเส้นทางเอกสารออกจาก File Module
  3. bucket เดียว + กัน path ที่ custom domain/WAF — ขัดคำตัดสิน owner, พลาดตั้งค่า = เปิดได้
  4. เก็บใน Postgres (bytea) / บริการ KYC ภายนอก — DB โต / ข้อมูลออกนอกระบบ
- ผลดีของทางที่เลือก: เอกสาร KYC ใช้ `uploadFilesWorkflow`/`deleteFilesWorkflow` ของ core ได้ตรง (File Module ตัวหลัก, `access: "private"`) ไม่ต้องเขียน step ไฟล์เอง; ไฟล์ private อื่นของ core
  (export/import CSV) ก็ไม่หลุดเป็น public ด้วย
- **ไม่คืน/ไม่เก็บ URL ของเอกสาร KYC** — เก็บเฉพาะ file id (= key) ใน profile; อ่านผ่าน `getDownloadStream` ใน route ที่ authenticate แล้ว; response ของเรา `Cache-Control: no-store`
- ชื่อไฟล์สร้างที่ server และ**ไม่มี `/`**: `affiliate-kyc-<affiliate_id>-<kind>.<ext>` (ext จาก magic bytes; กฎ `private-` ของ `file-local`) — ไม่ใช้ชื่อจากผู้ใช้

### D2 ทางอัปโหลด
1. **[เลือก]** browser → server action ของ Next (ไฟล์ binary ใน FormData, **ทีละไฟล์**) → backend `POST /affiliate/me/payee/documents/:kind` body JSON `{ content_base64 }` — ไม่เพิ่ม dependency
   - เพดานสองช่วง: (ก) browser → Next: `experimental.serverActions.bodySizeLimit = "11mb"` และ `experimental.proxyClientMaxBodySize = "11mb"` (ข) Next → backend: `bodyParser: { sizeLimit: "14mb" }` เฉพาะ route อัปโหลด
   - เพดานจริงของไฟล์ตัดสินที่ backend (10,485,760 ไบต์หลัง decode)
   - หน้าสมัคร: อัปหลังสมัครสำเร็จ (ต้องมี token — ต้องมี JS); หน้าโปรไฟล์: ฟอร์มละไฟล์ทำงานได้แม้ไม่มี JS (spec 13 กฎ 6)
2. multipart ด้วย `multer` — ต้องเพิ่ม dependency ตรง → ไม่เลือก
3. browser อัปตรงไป R2 ด้วย presigned URL — ต้องเปิด CORS ของ bucket private ให้ storefront และตรวจขนาด/ชนิดหลังอัป (ไฟล์อยู่ในที่เก็บก่อนตรวจ) → ไม่เลือก
- backend ตรวจเอง: ขนาด 1–10,485,760 ไบต์หลัง decode, ชนิดจาก magic bytes (`FF D8 FF` JPEG, `89 50 4E 47 0D 0A 1A 0A` PNG, `25 50 44 46 2D` PDF) — ไม่เชื่อ MIME/นามสกุล; ไม่ re-encode
- ความเสี่ยงที่ยอมรับ + การกัน: (1) body 14 MB ถูก parse ก่อน authenticate → reverse proxy หน้า backend จำกัด 1 MB ทุก path ยกเว้น `/affiliate/me/payee/documents/*` (14 MB)
  (2) เพดาน 11 MB ของ Next มีผลทุก action → reverse proxy หน้า storefront จำกัด 1 MB ยกเว้นหน้าสมัคร/โปรไฟล์ของ portal (11 MB) — `production.md` (KYC-8)

### D3 เข้ารหัสข้อมูลในตาราง (`tax_id`, เลขบัญชี) — **owner Q-KYC-7 = ก**
1. **[เลือก]** ไม่เข้ารหัสระดับแอปใน v1 — ป้องกันด้วยสิทธิ์เข้าถึง, mask ใน API, ไม่ลง log (`redactPii`), เอกสารภาพอยู่นอก DB ใน bucket ส่วนตัว; at-rest เป็นหน้าที่ของผู้ให้บริการ DB/R2
2. เข้ารหัสด้วย `encryptSecret` + กุญแจย่อยใหม่ — ไม่เลือก (ค้นไม่ได้, กุญแจหาย = อ่านไม่ได้)

### D4 ใครเห็นอะไร
- affiliate: ข้อมูลของตัวเอง ยกเว้น `tax_id`/เลขบัญชีเหลือ 4 ตัวท้ายหลังบันทึก และไม่เห็น ip/user agent ที่บันทึก; เอกสารเห็นแค่ "อัปโหลดแล้ว + วันที่ + ชนิด"
- แอดมิน: ชื่อ ที่อยู่ เบอร์ อีเมล เต็ม; **เลขบัญชีเต็ม** (โอนเองทาง manual); `tax_id` mask 4 ตัวท้าย (เห็นเต็มบนรูปบัตร); ip/user agent ของการยอมรับข้อตกลง; เปิดเอกสารผ่าน route stream เท่านั้น;
  **แก้ไม่ได้** (owner Q-KYC-11 = ข)
- log/ops alert/error/evidence: ไม่มีค่าใดของ profile และไม่มี base64/file key (spec 13 กฎ 13)

### D5 PDPA ของรูปบัตร และการเก็บ/ลบ — **owner 2026-12-20 Q-KYC-6: รูปเก็บตลอดที่เป็น affiliate + 1 ปีหลังยุติแล้วลบอัตโนมัติ; ข้อมูลภาษี ≥ 5 ปี ไม่ลบอัตโนมัติ** (รอนักบัญชียืนยันตัวเลข — ไม่ block)
- นิยาม "ยุติ", job `affiliate-kyc-retention`, audit log: spec 13 กฎ 26 (KYC-9) — ลบผ่าน `deleteFilesWorkflow` (provider throw เมื่อลบล้ม → ไม่ล้าง key แล้วลองรอบหน้า)
- ผลค้นคว้า (ไม่ใช่คำปรึกษากฎหมาย): ด้านหน้าบัตรประชาชนมีศาสนา = ข้อมูลอ่อนไหวตาม PDPA ม.26 → ฟอร์มแนะนำให้**ปิดทับช่องศาสนาก่อนอัปโหลด** และ**ขอเฉพาะด้านหน้า**
  (ไม่ขอด้านหลังที่มี laser code) — spec 13 กฎ 6
- ข้อมูลภาษี (ชื่อ, `tax_id`, ที่อยู่, ประวัติการจ่าย) เก็บ ≥ 5 ปีหลังปิดบัญชีของปีที่จ่าย (พ.ร.บ.การบัญชี ม.14) — แยกจากระยะเก็บรูปบัตร/สมุดบัญชี
- ลบไฟล์เดิมทันทีเมื่ออัปโหลดแทน (หลัง DB บันทึกไฟล์ใหม่แล้ว); งานลบอัตโนมัติ = KYC-9; provider ของเราต้อง throw เมื่อ R2 ลบล้ม (ไม่กลืน error แบบ `file-s3`) —
  ผู้เรียกตัดสินเอง (การลบไฟล์เดิมหลังอัปแทน log warn ไม่ล้ม request — spec 13 Workflows)

## ผลที่ตามมา
- prod ใช้ provider ของเราแทน `file-s3` ทั้งรูปสินค้าและไฟล์ private ของ core — ต้องมี unit/integration ของ provider (spec 13 AC-434) และ job `docker-worker-mode` บูตผ่าน
- dependency ตรงใหม่สามตัวของ `@aws-sdk/*` (เวอร์ชันเดียวกับ `file-s3`)
- production ต้องมี R2 bucket private + CORS (สำหรับ import CSV) + token ก่อน go-live; ขั้นตอนใน `production.md` (KYC-8)
- ข้อห้าม CDN เสิร์ฟ key `affiliate-kyc-` ของฉบับแรกไม่จำเป็นแล้ว (เอกสารไม่อยู่ใน bucket public)
- storefront `next.config` เพิ่มเพดาน body 11 MB (กันที่ reverse proxy ตาม D2)

## ภาคผนวก (2026-12-20, KYC-8 review #910) — ข้อยกเว้นเพดาน body ของ `POST /admin/uploads`
- D2 ข้อความเสี่ยง (1) เขียนว่า reverse proxy หน้า backend จำกัด 1 MB "ทุก path ยกเว้น `/affiliate/me/payee/documents/*`" — ถ้าทำตามตรงตัว แอดมินอัปรูปสินค้าเกิน 1 MB ไม่ได้
  เพราะ `POST /admin/uploads` ของ Medusa (multipart, `multer` memoryStorage ไม่มีเพดานของตัวเอง) รับไฟล์รูปทั้งก้อนผ่าน backend (`access: "public"` → bucket public)
- **เพิ่มข้อยกเว้น: `POST /admin/uploads` แบบ path ตรงตัว เพดาน 10 MB** (session หลักกำหนด — owner เปลี่ยนค่าได้ภายหลังโดยแก้ `production.md`)
  เหตุผล: route นี้ authorize ของ admin ก่อน แล้ว multer จึงอ่าน body (ต่างจาก route อัปโหลดเอกสารที่ body ถูก parse ก่อน authenticate) — request ที่ไม่มี session ของแอดมินถูกปฏิเสธก่อนอ่าน body
- **ไม่ใช่** `/admin/uploads/*`: `/admin/uploads/presigned-urls` (import CSV ขอ URL — JSON เล็ก) และ path ย่อยอื่นยังเพดาน 1 MB
- ตัวอย่าง config (nginx `location = /admin/uploads`) และข้อตรวจ go-live อยู่ใน `production.md` หัวข้อ "Reverse proxy และ Cloudflare (spec 13)" (KYC-8)

## ภาคผนวก (2026-12-21, KYC-N3 review #928) — ข้อยกเว้นเพดาน body ของหน้า storefront ที่อัปเอกสาร
- D2 + `production.md` (KYC-8) ให้ reverse proxy หน้า storefront จำกัด 1 MB ยกเว้นหน้าสมัคร/โปรไฟล์ แต่ไม่มีตัวอย่าง config และ**ขาดหน้าสมัครด้วย LINE** —
  KYC-6c1 อัปเอกสาร (≤ 10 MB ต่อไฟล์) ผ่าน server action ซึ่ง Next 16 POST ไปที่ URL ของหน้าที่เปิดอยู่ (มี JS: `fetch` + header `Next-Action`; ไม่มี JS: `<form>` ไม่มี `action`)
  → proxy ที่ทำตามแบบไม่ครบตอบ 413 ให้ทุกคนแล้วตกหน้า retry
- **ข้อยกเว้น 11 MB (= `serverActions.bodySizeLimit`) แบบ path ตรงตัว 3 หน้า**: `/<countryCode>/affiliate/register`, `/<countryCode>/affiliate/line/complete`, `/<countryCode>/affiliate/profile`
  (nginx `location ~ ^/[A-Za-z]{2}/affiliate/(register|profile|line/complete)$` — สนตัวพิมพ์ ยกเว้น countryCode) — ไม่เปิด `/<countryCode>/affiliate/*` หรือทั้ง storefront เพราะเพดานของ `next.config` มีผลทุก action
- body ที่หน้าเหล่านี้รับเป็น `multipart/form-data` ไฟล์ดิบ (ไม่ใช่ base64) — base64 ~14 MB เกิดที่ขา storefront → backend ซึ่งใช้ข้อยกเว้นเดิมของ `/affiliate/me/payee/documents/*`
- static test (`xendit-ops-docs.unit.spec.ts`, AC-447) อ่านรายการหน้าที่อัปเอกสารจาก import closure ของ `page.tsx` ใน storefront และตรวจว่า regex ของตัวอย่าง nginx ครอบเฉพาะหน้าเหล่านั้น
  — เพิ่มหน้าที่อัปเอกสารใหม่โดยไม่แก้ `production.md` = test ล้ม; go-live ข้อ 21 ยิงทดสอบ 2 MB ไปทั้ง 3 หน้า (ไม่ได้ 413) และหน้าอื่น (413)
