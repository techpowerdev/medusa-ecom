# ADR-052 เก็บเอกสารยืนยันตัวตนของ affiliate (บัตรประชาชน/สมุดบัญชี) ใน R2 bucket ส่วนตัวแยกจากรูปสินค้า ผ่าน provider ของ Medusa + การปกป้อง PII

สถานะ: proposed (planner 2026-12-20; แก้ตาม review #898 + owner Q-KYC-7 = ก; **รอบสอง 2026-12-20**: owner ให้เก็บใน Cloudflare R2 → bucket ส่วนตัวแยก — D1 เขียนใหม่)
เกี่ยวข้อง: spec 13 (กฎ 6, 13, 14, 17), ADR-051, spec 07 / `docs/ops/production.md` หัวข้อ "ไฟล์ (S3) และ CDN", spec 12 กฎ 17, spec 05 กฎ 17

## บริบท
- ฟอร์มของ owner ให้อัปโหลดรูปบัตรประชาชนและรูปสมุดบัญชี (JPG, PNG, PDF ≤ 10 MB) — PII อ่อนไหวสูง ต้องไม่เป็น URL สาธารณะ
- owner (2026-12-20): production เก็บเอกสารใน **Cloudflare R2**
- ของ Medusa ที่มี (ตรวจ source 2.23.1 ใน `node_modules`):
  - File Module (`@medusajs/file`): `createFiles`/`deleteFiles`/`retrieveFile`/`getDownloadStream`/`getAsBuffer`; core-flows `uploadFilesWorkflow`/`deleteFilesWorkflow` ผูก `Modules.FILE` (instance หลัก);
    **`FileProviderService` throw "File module should be initialized with exactly one provider"** ถ้า provider ≠ 1 ตัว (`services/file-provider-service.js:8-10`); joiner config ประกาศ service `file`
    + model `File` (`joiner-config.js`); **ไม่ตรวจ MIME/ขนาดเอง**
  - `file-s3`: bucket เดียวสำหรับทั้ง public/private — private อาศัย `ACL: "private"` ราย object (`resolveAcl`) และมี comment "probably also want to support a separate bucket altogether for private files";
    รองรับ `endpoint`, `region`, `acl: false` (ละ header ACL), `cache_control` (ค่าเริ่มต้น `public, max-age=31536000` ทุก object), `prefix`; key = `<prefix><dir>/<name>-<ulid><ext>`;
    `delete` กลืน error (log อย่างเดียว)
  - `file-local` (dev/CI): ไฟล์ private ไป `private_upload_dir` ซึ่งค่าเริ่มต้นคือ `static` เดียวกับ public; เลือกโฟลเดอร์ด้วย `fileKey.startsWith("private-")` → filename ที่มี `/` อ่าน/ลบผิดโฟลเดอร์ (review #898)
  - loader ของ module ที่ `key` ไม่อยู่ใน `ModulesDefinition` ถูกโหลดเป็น custom module จาก `resolve` ที่ให้ (`modules-sdk/dist/loaders/register-modules.js:20-22`) → ลงทะเบียน File Module ชุดที่สองด้วย key ใหม่
    ได้ในทางโค้ด แต่**ไม่มีในเอกสาร Medusa** และชื่อ service `file` ซ้ำใน joiner ยังไม่รู้ผล
  - route `/admin/uploads` ของ Medusa = upload ของแอดมิน (public) ใช้กับ affiliate ไม่ได้; `bodyParser` ทำงาน**ก่อน** `authenticate`
- **R2 ไม่รองรับ object ACL** — public เปิดระดับ bucket (r2.dev / custom domain) → ถ้าเอกสารอยู่ bucket เดียวกับรูปสินค้าที่ public จะเปิดได้จาก URL ถ้ารู้ key
- portal เรียก backend จาก server side ของ Next เท่านั้น (spec 05 กฎ 17); Next 16.3.x: server action จำกัด body 1 MB ค่าเริ่มต้น และ request ที่ผ่าน `src/middleware.ts` ถูกตัดที่ 10 MB (`proxyClientMaxBodySize`)
- `payout_info` เดิมเก็บเลขบัญชีแบบ plaintext (ADR-050) — ย้ายไป profile แบบ plaintext เช่นเดิม (ADR-051)

## ทางเลือกและการตัดสินใจ

### D1 ที่เก็บไฟล์ — R2 bucket ส่วนตัวแยก (owner) ผ่าน provider ของ Medusa
- **ข้อบังคับ (ทุกทาง)**: production = R2 bucket ที่ใช้กับเอกสาร KYC เท่านั้น ปิด public ทั้งหมด (ไม่เปิด r2.dev/custom domain), API token ของ bucket นี้สิทธิ์เฉพาะ bucket นี้ ไม่ใช้ร่วมกับ bucket รูปสินค้า;
  provider `file-s3` ตั้ง `endpoint` ของ R2, `region: "auto"`, `acl: false`, `cache_control: "private, no-store"`; dev/CI = `file-local` ที่โฟลเดอร์นอก `static` (`.gitignore`);
  File Module ตัวหลัก (รูปสินค้า) **ไม่เปลี่ยน**; env `KYC_S3_*` (spec 13 กฎ 17)
- ทางเชื่อม (owner เลือก — spec 13 Q-KYC-14):
  1. **[แนะนำถ้า spike ผ่าน] File Module instance ที่สอง** (`key: "kyc_file"`, `resolve: "@medusajs/medusa/file"`, provider ตาม env) — ใช้โค้ดของ Medusa ทั้งหมด; step อัปโหลด/ลบของเราเรียก
     `container.resolve("kyc_file")` (ใช้ `uploadFilesWorkflow` ไม่ได้เพราะผูก instance หลัก); ความเสี่ยง: ไม่มีในเอกสาร, ชื่อ service `file` ซ้ำใน joiner → spike ใน KYC-4a (spec 13 AC-434) ก่อน
  2. **module เล็กของเรา `kyc-file`** ที่สร้าง provider class ของ Medusa เอง (`S3FileService`/`LocalFileService` จาก `ModuleProvider(...).services` ของ `@medusajs/file-s3`/`@medusajs/file-local`)
     ด้วย option ของ KYC — ไม่เขียน S3 client เอง ไม่ชน joiner; ความเสี่ยง: พึ่งโครงภายในของ export (ตรวจตอน bump Medusa — เพิ่ม unit ที่ล้มถ้าโครงเปลี่ยน)
  3. bucket เดียว + กัน path ที่ custom domain/WAF — ขัดคำตัดสิน owner และ R2 ไม่มี object ACL (พลาดตั้งค่า = เปิดได้) → ไม่เลือก
  4. เขียน S3 client เอง (`@aws-sdk/client-s3`) — ซ้ำกับ `file-s3` (CLAUDE.md ข้อห้าม 1) → ไม่เลือก
  5. เก็บใน Postgres (bytea) / บริการ KYC ภายนอก — DB โต / ข้อมูลออกนอกระบบ → ไม่เลือก
- **ไม่คืน/ไม่เก็บ URL** — เก็บเฉพาะ file id (= key) ใน profile; อ่านผ่าน `getDownloadStream` ใน route ที่ authenticate แล้ว; ไม่ใช้ presigned URL; response ของเรา `Cache-Control: no-store`
- ชื่อไฟล์สร้างที่ server และ**ไม่มี `/`**: `affiliate-kyc-<affiliate_id>-<kind>.<ext>` (ext จาก magic bytes) — ไม่ใช้ชื่อจากผู้ใช้ (S3 เก็บใน metadata `original-filename`)

### D2 ทางอัปโหลด
1. **[เลือก]** browser → server action ของ Next (ไฟล์ binary ใน FormData, **ทีละไฟล์**) → backend `POST /affiliate/me/payee/documents/:kind` body JSON `{ content_base64 }` — ไม่เพิ่ม dependency
   - เพดานสองช่วง: (ก) browser → Next: `experimental.serverActions.bodySizeLimit = "11mb"` และ `experimental.proxyClientMaxBodySize = "11mb"` (ข) Next → backend: `bodyParser: { sizeLimit: "14mb" }` เฉพาะ route อัปโหลด
   - เพดานจริงของไฟล์ตัดสินที่ backend (10,485,760 ไบต์หลัง decode)
   - หน้าสมัคร: อัปหลังสมัครสำเร็จ (ต้องมี token — ต้องมี JS); หน้าโปรไฟล์: ฟอร์มละไฟล์ทำงานได้แม้ไม่มี JS (spec 13 กฎ 6)
2. multipart ด้วย `multer` — ต้องเพิ่ม dependency ตรง → ไม่เลือก
3. browser อัปตรงไป backend/presigned URL — ต้องเปิด CORS ของ `/affiliate/*` (spec 05 กฎ 17) → ไม่เลือก
- backend ตรวจเอง: ขนาด 1–10,485,760 ไบต์หลัง decode, ชนิดจาก magic bytes (`FF D8 FF` JPEG, `89 50 4E 47 0D 0A 1A 0A` PNG, `25 50 44 46 2D` PDF) — ไม่เชื่อ MIME/นามสกุล; ไม่ re-encode
- ความเสี่ยงที่ยอมรับ + การกัน: (1) body 14 MB ถูก parse ก่อน authenticate → reverse proxy หน้า backend จำกัด 1 MB ทุก path ยกเว้น `/affiliate/me/payee/documents/*` (14 MB)
  (2) เพดาน 11 MB ของ Next มีผลทุก action → reverse proxy หน้า storefront จำกัด 1 MB ยกเว้นหน้าสมัคร/โปรไฟล์ของ portal (11 MB) — `production.md` (KYC-8)

### D3 เข้ารหัสข้อมูลในตาราง (`tax_id`, เลขบัญชี) — **owner Q-KYC-7 = ก**
1. **[เลือก]** ไม่เข้ารหัสระดับแอปใน v1 — ป้องกันด้วยสิทธิ์เข้าถึง, mask ใน API, ไม่ลง log (`redactPii`), เอกสารภาพอยู่นอก DB ใน bucket ส่วนตัว; at-rest เป็นหน้าที่ของผู้ให้บริการ DB/R2
2. เข้ารหัสด้วย `encryptSecret` + กุญแจย่อยใหม่ — ไม่เลือก (ค้นไม่ได้, กุญแจหาย = อ่านไม่ได้)

### D4 ใครเห็นอะไร
- affiliate: ข้อมูลของตัวเอง ยกเว้น `tax_id`/เลขบัญชีเหลือ 4 ตัวท้ายหลังบันทึก และไม่เห็น ip/user agent ที่บันทึก; เอกสารเห็นแค่ "อัปโหลดแล้ว + วันที่ + ชนิด"
- แอดมิน: ชื่อ ที่อยู่ เบอร์ อีเมล เต็ม; **เลขบัญชีเต็ม** (โอนเองทาง manual — ข้อมูลเดิมของ `payout_info` ที่แอดมินเห็นอยู่แล้ว); `tax_id` mask 4 ตัวท้าย (เห็นเต็มบนรูปบัตร); ip/user agent ของการยอมรับข้อตกลง;
  เปิดเอกสารผ่าน route stream เท่านั้น; **แก้ไม่ได้** (owner Q-KYC-11 = ข)
- log/ops alert/error/evidence: ไม่มีค่าใดของ profile และไม่มี base64/file key (spec 13 กฎ 13)

### D5 การเก็บ/ลบ (PDPA) — **ยังถาม owner (Q-KYC-6)**
- ลบไฟล์เดิมทันทีเมื่ออัปโหลดแทน (หลัง DB บันทึกไฟล์ใหม่แล้ว); ระยะเวลาเก็บและงานลบอัตโนมัติรอคำตอบ (KYC-9)
- `file-s3` กลืน error ตอนลบ → งานลบต้องตรวจซ้ำว่า `getAsBuffer` หาไม่เจอแล้ว

## ผลที่ตามมา
- production ต้องมี R2 bucket + token ใหม่ (owner) ก่อน go-live; ไม่ตั้ง `KYC_S3_BUCKET` ใน production → บูตไม่ขึ้น + `check:go-live` FAIL
- ข้อห้าม CDN เสิร์ฟ key `affiliate-kyc-` ของฉบับแรก**ไม่จำเป็นแล้ว** (เอกสารไม่อยู่ใน bucket รูปสินค้า) — `production.md` เขียนข้อบังคับของ bucket KYC แทน
- storefront `next.config` เพิ่มเพดาน body 11 MB (กันที่ reverse proxy ตาม D2)
- ทาง 1 ของ D1 ถ้า spike ไม่ผ่าน → ใช้ทาง 2 โดยไม่ต้องเปลี่ยน spec (step ของเราเรียก service ของที่เก็บ KYC เหมือนกัน)
